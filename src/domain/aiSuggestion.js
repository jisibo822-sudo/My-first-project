import {
  readConversationMessages,
  readTenantConversations,
} from "./mockDataStore.js";
import { buildMockRetrievalContextForConversation } from "./knowledge.js";
import { readTenantStyleApplicationContext } from "./speechStyle.js";
import { readTenantMerchantAiContext } from "./tenantConfig.js";
import {
  createMockModelProvider,
  mockModelProviderMetadata,
} from "./modelProvider.js";
import { createScopedId } from "./mockRecordIds.js";
import { replyDraftApprovalStatuses } from "./replyDraft.js";
import { runMockReplySafetyCheck } from "./replySafety.js";
import {
  authorizeProtectedOperation,
  createUsageRecord,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const mockAiSuggestionDraftSource = "mock_ai_suggestion";

export const mockAiSuggestionProviderMetadata = mockModelProviderMetadata;
export const createMockAiSuggestionProvider = createMockModelProvider;

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const findVisibleConversation = ({ context, store, conversationId, audit }) =>
  readTenantConversations({ context, store, audit }).find(
    (conversation) => conversation.id === conversationId,
  );

const latestCustomerMessage = (messages) =>
  messages
    .filter((message) => message.sender_type === "customer")
    .sort((left, right) => right.created_at.localeCompare(left.created_at))[0] ??
  null;

const appendAiSuggestionUsage = ({ store, tenantId, occurredAt }) => {
  const usageRecord = createUsageRecord({
    tenant_id: tenantId,
    usage_type: "mock_ai_suggestion_draft_created",
    amount: 1,
    model_cost: 0,
    occurred_at: occurredAt,
  });

  recordsFor(store, "usage_records").push(usageRecord);
  return usageRecord;
};

const auditAiSuggestionDraft = ({
  audit,
  context,
  draft,
  provider,
  suggestion,
}) => {
  audit?.({
    tenant_id: context.tenant_id,
    user_id: context.user_id,
    action: "reply_drafts.mock_ai_suggestion_created",
    resource_type: "reply_drafts",
    resource_id: draft.id,
    detail: {
      conversation_id: draft.conversation_id,
      source: draft.source,
      approval_status: draft.approval_status,
      model_provider: provider.provider,
      model_name: provider.model_name,
      candidate_id: suggestion.candidate.candidate_id,
      candidate_intent: suggestion.candidate.intent,
      candidate_strategy: suggestion.candidate.strategy,
      candidate_reason: suggestion.candidate.reason,
      safety_notes: suggestion.candidate.safety_notes,
      confidence: suggestion.confidence,
      risk_level: suggestion.risk_level,
      generated_ai_reply: true,
      mock_provider_only: true,
      model_provider_type: provider.provider_type,
      model_provider_deterministic: provider.deterministic,
      real_model_network_called: false,
      doubao_api_called: false,
      vector_store_used: false,
      context_source_count: suggestion.context_sources.length,
      merchant_ai_context_source_status:
        suggestion.merchant_ai_context.source_status,
      merchant_ai_context_missing_facts:
        suggestion.merchant_ai_context.missing_facts,
      context_sources: suggestion.context_sources.map((source) => ({
        source_type: source.source_type,
        source_id: source.source_id,
        title: source.title,
      })),
      context_sources_used: suggestion.candidate.context_sources_used,
      style_application_status:
        draft.style_application_context?.context_status ?? "not_recorded",
      style_reference_count:
        draft.style_application_context?.applied_style_references?.length ?? 0,
      unused_style_reference_count:
        draft.style_application_context?.unused_style_references?.length ?? 0,
      style_fact_source_allowed:
        draft.style_application_context?.fact_source_allowed ?? false,
      style_training_used:
        draft.style_application_context?.training_used ?? false,
      hooks_run: Boolean(draft.hooks_run),
      safety_status: draft.safety_status ?? "not_checked",
      fact_check_status: draft.fact_check_status ?? "not_checked",
      safety_risk_level: draft.safety_risk_level ?? "not_checked",
      safety_reason_codes:
        draft.safety_reasons?.map((reason) => reason.code) ?? [],
      fact_reason_codes:
        draft.fact_check_reasons?.map((reason) => reason.code) ?? [],
      prohibited_rule_status: draft.prohibited_rule_status ?? "not_checked",
      prohibited_rule_reason_codes:
        draft.prohibited_rule_reasons?.map((reason) => reason.code) ?? [],
      matched_rule_ids: draft.matched_rule_ids ?? [],
      prohibited_rule_categories: draft.prohibited_rule_categories ?? [],
      safety_risk_categories: draft.safety_risk_categories ?? [],
      fact_risk_categories: draft.fact_risk_categories ?? [],
      platform_message_sent: false,
      platform_delivery_status: "not_sent",
      requires_human_review: true,
      automatic_send_allowed: false,
    },
  });
};

export const createMockAiSuggestionDraft = ({
  context,
  store,
  conversationId,
  createdAt = new Date().toISOString(),
  provider = createMockAiSuggestionProvider(),
  runSafetyPreflight = true,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedConversationId = requireString(conversationId, "conversationId");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const conversation = findVisibleConversation({
    context: authenticatedContext,
    store,
    conversationId: normalizedConversationId,
    audit,
  });

  if (!conversation) {
    throw new Error("conversation was not found for the current tenant.");
  }

  const merchantAiContext = readTenantMerchantAiContext({
    context: authenticatedContext,
    store,
    audit,
  });

  const conversationMessages = readConversationMessages({
    context: authenticatedContext,
    store,
    conversationId: conversation.id,
    audit,
  });
  const customerMessage = latestCustomerMessage(conversationMessages);
  const drafts = recordsFor(store, "reply_drafts");
  const draftId = createScopedId(
    "draft",
    [
      authenticatedContext.tenant_id,
      conversation.id,
      mockAiSuggestionDraftSource,
      drafts.length + 1,
    ],
    drafts,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPLY_DRAFTS,
    action: "reply_drafts.create_mock_ai_suggestion",
    resourceType: "reply_drafts",
    resourceId: draftId,
    audit,
  });

  const retrievalContext = buildMockRetrievalContextForConversation({
    context: authenticatedContext,
    store,
    conversationId: conversation.id,
    audit,
  });
  const styleApplicationContext = readTenantStyleApplicationContext({
    context: authenticatedContext,
    store,
    audit,
  });
  const suggestion = provider.generateReplyCandidate({
    merchantAiContext,
    conversation,
    customerMessage,
    retrievalContext,
    styleApplicationContext,
  });
  if (runSafetyPreflight) {
    authorizeProtectedOperation({
      context: authenticatedContext,
      permission: permissions.WRITE_HOOK_RESULTS,
      action: "hook_results.prepare_mock_safety_check",
      resourceType: "hook_results",
      resourceId: draftId,
      audit,
    });
  }
  const draft = {
    id: draftId,
    tenant_id: authenticatedContext.tenant_id,
    conversation_id: conversation.id,
    content: requireString(suggestion.candidate.reply_text, "suggestion.candidate.reply_text"),
    reply_text: suggestion.candidate.reply_text,
    source: mockAiSuggestionDraftSource,
    created_by_user_id: authenticatedContext.user_id,
    updated_by_user_id: authenticatedContext.user_id,
    approval_status: replyDraftApprovalStatuses.PENDING_APPROVAL,
    model_provider: provider.provider,
    model_name: provider.model_name,
    provider_type: provider.provider_type,
    mock_disclaimer: provider.disclaimer,
    candidate_id: suggestion.candidate.candidate_id,
    candidate_intent: suggestion.candidate.intent,
    candidate_strategy: suggestion.candidate.strategy,
    candidate_reason: suggestion.candidate.reason,
    candidate_result: suggestion.candidate,
    prompt_context: suggestion.prompt_context,
    merchant_ai_context: suggestion.merchant_ai_context,
    context_sources: suggestion.context_sources,
    context_sources_used: suggestion.candidate.context_sources_used,
    style_application_context: styleApplicationContext,
    style_references_applied:
      styleApplicationContext.applied_style_references,
    style_references_unused:
      styleApplicationContext.unused_style_references,
    retrieval_context: suggestion.retrieval_context,
    confidence: suggestion.confidence,
    safety_notes: suggestion.candidate.safety_notes,
    risk_level: suggestion.risk_level,
    requires_human_review: true,
    automatic_send_allowed: false,
    platform_delivery_status: "not_sent",
    hooks_run: false,
    created_at: normalizedCreatedAt,
    updated_at: normalizedCreatedAt,
  };

  drafts.push(draft);
  const safetyResult = runSafetyPreflight
    ? runMockReplySafetyCheck({
        context: authenticatedContext,
        store,
        draftId: draft.id,
        checkedAt: normalizedCreatedAt,
        audit,
      })
    : null;
  const usageRecord = appendAiSuggestionUsage({
    store,
    tenantId: authenticatedContext.tenant_id,
    occurredAt: normalizedCreatedAt,
  });

  auditAiSuggestionDraft({
    audit,
    context: authenticatedContext,
    draft,
    provider,
    suggestion,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    draft,
    usageRecord,
    ai_reply_generated: true,
    mock_provider_only: true,
    model_provider_type: provider.provider_type,
    model_provider_deterministic: provider.deterministic,
    real_model_network_called: false,
    doubao_api_called: false,
    vector_store_used: false,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    hooks_run: Boolean(safetyResult),
    safetyResult,
    requires_human_review: true,
    auto_send_allowed: false,
    automatic_send_allowed: false,
  };
};
