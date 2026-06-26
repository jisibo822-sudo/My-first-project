import { createMockManualReply } from "./manualReply.js";
import { readTenantReplyDrafts } from "./mockDataStore.js";
import { createUsageRecord, permissions, authorizeProtectedOperation, requireAuthenticatedContext } from "./security.js";

export const aiDraftManualSendDecision = "mock_manual_send_confirmed";
export const aiDraftManualSendMessageSource = "mock_workbench_ai_draft_manual_send";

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

const findVisibleDraft = ({ context, store, draftId, audit }) =>
  readTenantReplyDrafts({ context, store, audit }).find(
    (draft) => draft.id === draftId,
  );

const requireAiSuggestionDraft = (draft) => {
  if ((draft.source ?? "") !== "mock_ai_suggestion") {
    throw new Error("only mock AI suggestion drafts can be manually mock sent.");
  }
};

const appendAiDraftManualSendUsage = ({ store, tenantId, occurredAt }) => {
  const usageRecord = createUsageRecord({
    tenant_id: tenantId,
    usage_type: "mock_ai_draft_manual_send_confirmed",
    amount: 1,
    model_cost: 0,
    occurred_at: occurredAt,
  });

  recordsFor(store, "usage_records").push(usageRecord);
  return usageRecord;
};

const attachManualSendToDraft = ({
  draft,
  message,
  context,
  finalContent,
  originalAiText,
  sentAt,
}) => {
  const humanEdited = finalContent !== originalAiText;

  draft.human_manual_send_status = "mock_sent";
  draft.human_manual_send_decision = aiDraftManualSendDecision;
  draft.human_final_reply_text = finalContent;
  draft.human_edited_text = finalContent;
  draft.human_edited = humanEdited;
  draft.human_edited_by_user_id = context.user_id;
  draft.source_draft_id = draft.id;
  draft.source_candidate_id = draft.candidate_id ?? "";
  draft.original_ai_text = originalAiText;
  draft.mock_sent_message_id = message.id;
  draft.mock_sent_at = sentAt;
  draft.platform_delivery_status = "not_sent";
  draft.automatic_send_allowed = false;
  draft.requires_human_review = true;
  draft.updated_by_user_id = context.user_id;
  draft.updated_at = sentAt;
};

const attachDraftSourceToMessage = ({
  message,
  draft,
  finalContent,
  originalAiText,
}) => {
  message.raw_payload = {
    ...message.raw_payload,
    source: aiDraftManualSendMessageSource,
    delivery_mode: "manual_mock",
    manual_action: true,
    source_draft_id: draft.id,
    source_candidate_id: draft.candidate_id ?? "",
    original_ai_text: originalAiText,
    human_edited_text: finalContent,
    human_edited: finalContent !== originalAiText,
    platform_message_sent: false,
    sent_reply_created: false,
    channel_adapter_called: false,
  };
};

const auditAiDraftManualSend = ({
  audit,
  context,
  draft,
  message,
  finalContent,
  originalAiText,
}) => {
  audit?.({
    tenant_id: context.tenant_id,
    user_id: context.user_id,
    action: "reply_drafts.ai_draft_manual_mock_send_confirmed",
    resource_type: "reply_drafts",
    resource_id: draft.id,
    detail: {
      conversation_id: draft.conversation_id,
      message_id: message.id,
      decision: aiDraftManualSendDecision,
      source_draft_id: draft.id,
      source_candidate_id: draft.candidate_id ?? "",
      original_ai_text: originalAiText,
      human_edited_text: finalContent,
      human_edited: finalContent !== originalAiText,
      edited_by: context.user_id,
      mock_sent_at: message.created_at,
      generated_ai_reply: false,
      message_created: true,
      sent_by_ai: false,
      platform_message_sent: false,
      platform_delivery_status: "not_sent",
      sent_reply_created: false,
      channel_adapter_called: false,
      queue_created: false,
      worker_started: false,
      real_model_network_called: false,
      real_hooks_service_called: false,
      automatic_send_allowed: false,
    },
  });
};

export const confirmAiDraftManualMockSend = ({
  context,
  store,
  draftId,
  finalContent,
  sentAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedDraftId = requireString(draftId, "draftId");
  const normalizedFinalContent = requireString(finalContent, "finalContent");
  const normalizedSentAt = requireString(sentAt, "sentAt");
  const draft = findVisibleDraft({
    context: authenticatedContext,
    store,
    draftId: normalizedDraftId,
    audit,
  });

  if (!draft) {
    throw new Error("reply draft was not found for the current tenant.");
  }

  requireAiSuggestionDraft(draft);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPLY_DRAFTS,
    action: "reply_drafts.confirm_ai_draft_manual_mock_send",
    resourceType: "reply_drafts",
    resourceId: draft.id,
    record: draft,
    audit,
  });

  const originalAiText = requireString(
    draft.reply_text ?? draft.content,
    "draft.reply_text",
  );
  const manualReply = createMockManualReply({
    context: authenticatedContext,
    store,
    conversationId: draft.conversation_id,
    content: normalizedFinalContent,
    sentAt: normalizedSentAt,
    audit,
  });

  attachDraftSourceToMessage({
    message: manualReply.message,
    draft,
    finalContent: normalizedFinalContent,
    originalAiText,
  });
  attachManualSendToDraft({
    draft,
    message: manualReply.message,
    context: authenticatedContext,
    finalContent: normalizedFinalContent,
    originalAiText,
    sentAt: normalizedSentAt,
  });

  const draftUsageRecord = appendAiDraftManualSendUsage({
    store,
    tenantId: authenticatedContext.tenant_id,
    occurredAt: normalizedSentAt,
  });

  auditAiDraftManualSend({
    audit,
    context: authenticatedContext,
    draft,
    message: manualReply.message,
    finalContent: normalizedFinalContent,
    originalAiText,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    draft,
    message: manualReply.message,
    conversation: manualReply.conversation,
    usageRecord: manualReply.usageRecord,
    draftUsageRecord,
    decision: aiDraftManualSendDecision,
    source_draft_id: draft.id,
    source_candidate_id: draft.candidate_id ?? "",
    original_ai_text: originalAiText,
    human_edited_text: normalizedFinalContent,
    human_edited: normalizedFinalContent !== originalAiText,
    ai_reply_generated: false,
    message_created: true,
    sent_by_ai: false,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    sent_reply_created: false,
    channel_adapter_called: false,
    queue_created: false,
    worker_started: false,
    real_model_network_called: false,
    real_hooks_service_called: false,
    automatic_send_allowed: false,
  };
};
