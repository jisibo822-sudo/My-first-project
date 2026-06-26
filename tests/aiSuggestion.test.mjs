import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createMockAiSuggestionDraft,
  mockAiSuggestionDraftSource,
  mockAiSuggestionProviderMetadata,
} from "../src/domain/aiSuggestion.js";
import {
  createKnowledgeItem,
  knowledgeItemCategories,
  knowledgeItemStatuses,
} from "../src/domain/knowledge.js";
import { createMockModelProvider } from "../src/domain/modelProvider.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readConversationReplyDrafts,
  readTenantReplyDrafts,
  readUsageSummary,
  readWorkbenchConversationDetail,
  readWorkbenchConversationList,
} from "../src/domain/mockDataStore.js";

const findById = (records, id) => records.find((record) => record.id === id);

const login = ({ store, tenantId, userId, roleIds }) => {
  const tenant = findById(store.tenants, tenantId);
  const user = findById(store.users, userId);
  const roles = roleIds.map((roleId) => findById(store.roles, roleId));

  return createLoginSession({
    tenant,
    user,
    roles,
    session_id: `session_${userId}`,
    audit: (event) => appendAuditEvent(store, event),
  });
};

const auditToStore = (store) => (event) => appendAuditEvent(store, event);

test("mock AI suggestion enters reply drafts without writing messages or sending", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const initialCounts = {
    messages: store.messages.length,
    drafts: store.reply_drafts.length,
    usageRecords: store.usage_records.length,
  };

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T12:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(result.tenant_id, "tenant_alpha");
  assert.equal(result.draft.source, mockAiSuggestionDraftSource);
  assert.equal(result.draft.approval_status, "pending_approval");
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(result.draft.model_provider, "mock_local_deterministic");
  assert.equal(result.draft.model_name, "mock-model-provider-phase-3-3");
  assert.equal(result.draft.provider_type, "local_mock");
  assert.equal(
    result.draft.candidate_id,
    "conversation_alpha_after_sales_mock_candidate_primary",
  );
  assert.equal(result.draft.reply_text, result.draft.content);
  assert.equal(result.draft.candidate_intent, "after_sales");
  assert.equal(
    result.draft.candidate_strategy,
    "acknowledge_with_staff_confirmation",
  );
  assert.match(result.draft.candidate_reason, /Deterministic local mock candidate/);
  assert.equal(result.draft.candidate_result.reply_text, result.draft.content);
  assert.equal(result.draft.prompt_context.model_provider, "mock_local_deterministic");
  assert.equal(result.draft.prompt_context.model_provider_deterministic, true);
  assert.equal(result.draft.prompt_context.primary_candidate_id, result.draft.candidate_id);
  assert.equal(result.draft.prompt_context.candidate_count, 1);
  assert.equal(result.draft.prompt_context.shop_name, "Alpha Local Service");
  assert.equal(result.draft.prompt_context.industry, "local_service");
  assert.equal(result.draft.prompt_context.category, "booking_and_after_sales");
  assert.equal(result.draft.prompt_context.address, "88 Demo Road");
  assert.equal(result.draft.merchant_ai_context.tenant_id, "tenant_alpha");
  assert.equal(result.draft.merchant_ai_context.auto_reply_enabled, false);
  assert.deepEqual(result.draft.merchant_ai_context.missing_facts, []);
  assert.equal(result.draft.context_sources.length, 1);
  assert.equal(result.draft.context_sources_used.length, 1);
  assert.equal(
    result.draft.context_sources[0].knowledge_item_id,
    "knowledge_alpha_after_sales_policy",
  );
  assert.equal(result.draft.context_sources[0].category, "after_sales_policy");
  assert.equal(
    result.draft.context_sources[0].knowledge_category,
    "after_sales_policy",
  );
  assert.equal(
    result.draft.context_sources[0].matched_policy_name,
    "After-sales handling boundary",
  );
  assert.match(
    result.draft.context_sources[0].matched_policy_summary,
    /merchant-configured/,
  );
  assert.match(
    result.draft.context_sources[0].matched_policy_scope,
    /current tenant/,
  );
  assert.deepEqual(result.draft.context_sources[0].matched_required_materials, [
    "order or booking record",
    "customer issue description",
  ]);
  assert.match(
    result.draft.context_sources[0].matched_handling_process,
    /verify the order/,
  );
  assert.equal(result.draft.context_sources[0].source_title, "After-sales policy");
  assert.equal(result.draft.context_sources[0].status, "active");
  assert.equal(
    result.draft.context_sources_used[0].knowledge_item_id,
    "knowledge_alpha_after_sales_policy",
  );
  assert.equal(
    result.draft.context_sources_used[0].category,
    "after_sales_policy",
  );
  assert.equal(
    result.draft.context_sources_used[0].source_title,
    "After-sales policy",
  );
  assert.equal(
    result.draft.context_sources_used[0].matched_policy_name,
    "After-sales handling boundary",
  );
  assert.match(
    result.draft.context_sources_used[0].matched_handling_process,
    /verify the order/,
  );
  assert.equal(result.draft.prompt_context.context_source_count, 1);
  assert.ok(
    result.draft.safety_notes.includes(
      "Human review is required before any customer-facing use.",
    ),
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "Automatic sending is disabled for this mock candidate.",
    ),
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "Knowledge sources are the factual basis; merchant variables provide context and must not override them.",
    ),
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "Matched after-sales policy sources are merchant-configured explanation only; staff must verify applicability, materials, process, and time limits before replying, and no ticket, refund, return, exchange, compensation, responsibility decision, or platform action is created or promised.",
    ),
  );
  assert.equal(result.mock_provider_only, true);
  assert.equal(result.model_provider_type, "local_mock");
  assert.equal(result.model_provider_deterministic, true);
  assert.equal(result.real_model_network_called, false);
  assert.equal(result.doubao_api_called, false);
  assert.equal(result.vector_store_used, false);
  assert.equal(result.requires_human_review, true);
  assert.equal(result.automatic_send_allowed, false);
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.auto_send_allowed, false);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.hooks_run, true);
  assert.equal(result.safetyResult.result.safety_status, "block");
  assert.equal(result.safetyResult.result.fact_check_status, "block");
  assert.equal(result.safetyResult.result.risk_scene_status, "block");
  assert.equal(result.safetyResult.result.risk_scene_level, "high");
  assert.equal(
    result.safetyResult.result.auto_reply_permission_status,
    "block",
  );
  assert.equal(result.safetyResult.result.manual_priority_required, true);
  assert.deepEqual(result.safetyResult.result.risk_scene_categories, [
    "after_sales_dispute",
  ]);
  assert.deepEqual(
    result.safetyResult.result.matched_risk_scenes.map((scene) => scene.scene),
    ["after_sales_refund_return_exchange_compensation"],
  );
  assert.equal(result.safetyResult.result.auto_send_allowed, false);
  assert.equal(result.safetyResult.result.automatic_send_allowed, false);
  assert.ok(
    result.safetyResult.result.fact_check_reasons.some(
      (reason) => reason.code === "missing_location_hours_basis",
    ),
  );
  assert.ok(
    result.safetyResult.result.risk_categories.includes(
      "missing_location_hours_basis",
    ),
  );
  assert.ok(
    result.safetyResult.result.risk_categories.includes(
      "after_sales_dispute",
    ),
  );
  assert.ok(
    result.safetyResult.result.risk_categories.includes(
      "auto_reply_permission",
    ),
  );
  assert.ok(
    result.safetyResult.result.risk_categories.includes(
      "auto_reply_fact_check",
    ),
  );
  assert.ok(
    result.safetyResult.result.risk_categories.includes(
      "auto_reply_risk_context",
    ),
  );
  assert.equal(result.draft.hooks_run, true);
  assert.equal(result.draft.safety_status, "block");
  assert.equal(result.draft.fact_check_status, "block");
  assert.ok(
    result.draft.safety_risk_categories.includes(
      "missing_location_hours_basis",
    ),
  );
  assert.ok(result.draft.safety_risk_categories.includes("after_sales_dispute"));
  assert.equal(result.draft.auto_reply_permission_status, "block");
  assert.equal(result.draft.risk_scene_status, "block");
  assert.equal(result.draft.risk_scene_level, "high");
  assert.equal(result.platform_message_sent, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.reply_drafts.length, initialCounts.drafts + 1);
  assert.equal(store.usage_records.length, initialCounts.usageRecords + 1);
  assert.equal(store.sent_replies, undefined);
  assert.equal(store.ai_suggestions, undefined);
  assert.equal(store.hook_results.length, 1);
});

test("Mock ModelProvider contract is local deterministic and side-effect free", () => {
  const provider = createMockModelProvider();
  const input = {
    merchantAiContext: {
      tenant_id: "tenant_alpha",
      shop_name: "Alpha Local Service",
      industry: "local_service",
      category: "booking",
      business_hours: "09:00-18:00",
      address: "88 Demo Road",
      service_scope: "booking consultation",
      tone_style: "warm and careful",
      forbidden_promises: ["Do not promise refunds."],
      attention_notes: ["Confirm booking slots with staff."],
      auto_reply_enabled: false,
      source_status: "configured",
      missing_facts: [],
      context_warnings: [],
    },
    conversation: {
      id: "conversation_alpha_booking",
      risk_level: "low",
      last_message_preview: "Can I book tomorrow?",
    },
    customerMessage: {
      id: "message_alpha_001",
      content: "Can I book tomorrow?",
    },
    retrievalContext: {
      provider: "mock_local_keyword_retrieval",
      context_sources: [
        {
          title: "Booking slot confirmation",
          source_id: "knowledge_alpha_booking_slots",
        },
      ],
    },
  };

  const first = provider.generateReplyCandidate(input);
  const second = provider.generateReplyCandidate(input);

  assert.equal(provider.provider, "mock_local_deterministic");
  assert.equal(provider.provider_type, "local_mock");
  assert.equal(provider.deterministic, true);
  assert.equal(provider.network_access, false);
  assert.equal(provider.real_model_call, false);
  assert.equal(provider.training_used, false);
  assert.equal(provider.vector_store_used, false);
  assert.equal(provider.hooks_called, false);
  assert.equal(provider.platform_side_effects, false);
  assert.deepEqual(second, first);
  assert.equal(first.requires_human_review, true);
  assert.equal(first.automatic_send_allowed, false);
  assert.equal(first.candidates.length, 1);
  assert.equal(first.candidate.candidate_id, "conversation_alpha_booking_mock_candidate_primary");
  assert.equal(first.candidate.reply_text, first.content);
  assert.equal(first.candidate.intent, "unknown");
  assert.equal(first.candidate.strategy, "acknowledge_with_staff_confirmation");
  assert.match(first.candidate.reason, /latest customer message/);
  assert.deepEqual(first.candidate.context_sources_used, [
    {
      source_type: undefined,
      source_id: "knowledge_alpha_booking_slots",
      knowledge_item_id: "knowledge_alpha_booking_slots",
      title: "Booking slot confirmation",
      relevance_score: 0,
    },
  ]);
  assert.ok(first.candidate.safety_notes.length >= 2);
  assert.equal(first.prompt_context.model_name, "mock-model-provider-phase-3-3");
  assert.equal(first.prompt_context.industry, "local_service");
  assert.equal(first.prompt_context.address, "88 Demo Road");
  assert.equal(first.merchant_ai_context.source_status, "configured");
});

test("workbench read model exposes mock AI suggestion draft review labels", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T12:05:00.000Z",
    audit: auditToStore(store),
  });

  const rows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { reply_draft_source: mockAiSuggestionDraftSource },
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.deepEqual(
    rows.map((row) => row.id),
    ["conversation_alpha_after_sales"],
  );
  assert.equal(rows[0].reply_draft_id, result.draft.id);
  assert.equal(rows[0].reply_draft_source, mockAiSuggestionDraftSource);
  assert.equal(
    rows[0].ai_suggestion_status,
    "phase_3_mock_suggestion_pending_human_review",
  );
  assert.equal(rows[0].platform_delivery_status, "not_sent");
  assert.equal(detail.reply_draft.draft_id, result.draft.id);
  assert.equal(detail.reply_draft.source_label, "Phase 3 AI suggestion draft");
  assert.equal(detail.reply_draft.ai_generated, true);
  assert.equal(
    detail.reply_draft.candidate_id,
    "conversation_alpha_after_sales_mock_candidate_primary",
  );
  assert.equal(detail.reply_draft.reply_text, result.draft.content);
  assert.equal(detail.reply_draft.candidate_intent, "after_sales");
  assert.equal(
    detail.reply_draft.candidate_strategy,
    "acknowledge_with_staff_confirmation",
  );
  assert.match(detail.reply_draft.candidate_reason, /tenant merchant AI variables/);
  assert.equal(detail.reply_draft.provider_type, "local_mock");
  assert.equal(detail.reply_draft.approval_status, "pending_approval");
  assert.equal(
    detail.reply_draft.merchant_ai_context_source_status,
    "configured",
  );
  assert.deepEqual(detail.reply_draft.merchant_ai_context_missing_facts, []);
  assert.equal(detail.reply_draft.context_source_count, 1);
  assert.equal(detail.reply_draft.context_sources_used_count, 1);
  assert.deepEqual(detail.reply_draft.context_source_categories, [
    "after_sales_policy",
  ]);
  assert.equal(detail.reply_draft.after_sales_policy_context_source_count, 1);
  assert.equal(detail.reply_draft.missing_after_sales_policy_prompt, "");
  assert.equal(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .matched_policy_name,
    "After-sales handling boundary",
  );
  assert.match(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .matched_policy_summary,
    /merchant-configured/,
  );
  assert.match(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .matched_policy_scope,
    /current tenant/,
  );
  assert.deepEqual(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .matched_required_materials,
    ["order or booking record", "customer issue description"],
  );
  assert.match(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .matched_handling_process,
    /verify the order/,
  );
  assert.equal(detail.reply_draft.faq_context_source_count, 0);
  assert.match(
    detail.reply_draft.missing_faq_prompt,
    /No tenant FAQ basis was matched/,
  );
  assert.equal(
    detail.reply_draft.context_source_details[0].source_title,
    "After-sales policy",
  );
  assert.equal(detail.reply_draft.missing_knowledge_prompt, "");
  assert.equal(detail.reply_draft.safety_note_count >= 2, true);
  assert.equal(
    detail.reply_draft.context_sources[0].title,
    "After-sales handling boundary",
  );
  assert.equal(detail.reply_draft.platform_delivery_status, "not_sent");
  assert.equal(
    detail.reply_draft.delivery_label,
    "Phase 3 AI suggestion draft; provider=mock deterministic; waiting for human review; not sent to platform",
  );
  assert.equal(
    detail.reply_draft.mock_disclaimer,
    mockAiSuggestionProviderMetadata.disclaimer,
  );
  assert.equal(
    detail.messages.some((message) => message.id === result.draft.id),
    false,
  );
});

test("workbench read model exposes matched FAQ question answer and reason", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    createdAt: "2026-01-01T12:06:00.000Z",
    audit: auditToStore(store),
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(result.draft.context_sources[0].knowledge_category, "faq");
  assert.equal(
    result.draft.context_sources[0].matched_question,
    "Can I book or reserve a time?",
  );
  assert.match(result.draft.context_sources[0].matched_answer, /staff will confirm/);
  assert.match(result.draft.context_sources[0].match_reason, /FAQ/);
  assert.equal(result.draft.context_sources_used[0].knowledge_category, "faq");
  assert.equal(
    result.draft.context_sources_used[0].matched_question,
    "Can I book or reserve a time?",
  );
  assert.equal(detail.reply_draft.faq_context_source_count, 1);
  assert.equal(detail.reply_draft.missing_faq_prompt, "");
  assert.equal(
    detail.reply_draft.faq_context_source_details[0].matched_question,
    "Can I book or reserve a time?",
  );
  assert.match(
    detail.reply_draft.faq_context_source_details[0].matched_answer,
    /staff will confirm available time slots/,
  );
  assert.match(
    detail.reply_draft.faq_context_source_details[0].match_reason,
    /FAQ/,
  );
  assert.equal(detail.reply_draft.faq_context_source_details[0].source_title, "Booking FAQ");
  assert.equal(detail.reply_draft.faq_context_source_details[0].status, "active");
});

test("workbench read model exposes matched service item evidence", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });
  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_beta_booking",
    createdAt: "2026-01-01T12:07:00.000Z",
    audit: auditToStore(store),
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_beta_booking",
    audit: auditToStore(store),
  });

  assert.equal(result.draft.context_sources[0].knowledge_category, "service_item");
  assert.equal(result.draft.context_sources[0].matched_service_name, "Beauty facial care");
  assert.match(
    result.draft.context_sources[0].matched_service_description,
    /Facial care consultation/,
  );
  assert.equal(
    result.draft.context_sources[0].matched_scope,
    "Beauty reservations for current tenant customers.",
  );
  assert.match(result.draft.context_sources[0].match_reason, /service item/);
  assert.equal(
    result.draft.context_sources_used[0].matched_service_name,
    "Beauty facial care",
  );
  assert.equal(detail.reply_draft.service_item_context_source_count, 1);
  assert.equal(detail.reply_draft.missing_service_item_prompt, "");
  assert.equal(
    detail.reply_draft.service_item_context_source_details[0].matched_service_name,
    "Beauty facial care",
  );
  assert.match(
    detail.reply_draft.service_item_context_source_details[0]
      .matched_service_description,
    /Staff must confirm suitability/,
  );
  assert.equal(
    detail.reply_draft.service_item_context_source_details[0].matched_scope,
    "Beauty reservations for current tenant customers.",
  );
  assert.equal(
    detail.reply_draft.service_item_context_source_details[0].source_title,
    "Beauty service reservation guide",
  );
  assert.equal(detail.reply_draft.service_item_context_source_details[0].status, "active");
});

test("workbench read model exposes matched address hours evidence", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const addressHoursItem = createKnowledgeItem({
    context: session,
    store,
    category: knowledgeItemCategories.LOCATION_HOURS,
    locationName: "Alpha Main Store",
    address: "88 Demo Road, 2F",
    businessHours: "09:00-18:00 Monday-Friday",
    addressAliases: ["main store", "demo road shop"],
    keywords: ["address", "hours"],
    holidayHoursNote: "Holiday hours must be confirmed by staff.",
    exceptionNote: "Temporary closures must be verified before replying.",
    contactHint: "Ask staff if the customer needs route details.",
    sourceTitle: "Store address and hours",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T12:20:00.000Z",
    audit: auditToStore(store),
  });
  store.conversations.push({
    id: "conversation_alpha_address_hours",
    tenant_id: "tenant_alpha",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    status: "open",
    intent: "address_hours",
    risk_level: "low",
    assigned_user_id: "user_alpha_admin",
    handling_status: "waiting_human",
    priority: "normal",
    last_message_preview: "Where is your store and what time do you open?",
    last_message_at: "2026-01-01T12:20:00.000Z",
  });
  store.messages.push({
    id: "message_alpha_address_hours_001",
    tenant_id: "tenant_alpha",
    conversation_id: "conversation_alpha_address_hours",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    sender_type: "customer",
    sender_id: "customer_alpha_chen",
    message_type: "text",
    content: "Where is your store and what time do you open?",
    raw_payload: { source: "mock_wecom" },
    sent_by_ai: false,
    sent_by_user_id: "",
    created_at: "2026-01-01T12:20:00.000Z",
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_address_hours",
    createdAt: "2026-01-01T12:21:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_address_hours",
    audit: auditToStore(store),
  });

  const source = result.draft.context_sources.find(
    (item) => item.knowledge_item_id === addressHoursItem.id,
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "location_hours");
  assert.equal(source.matched_location_name, "Alpha Main Store");
  assert.equal(source.matched_address, "88 Demo Road, 2F");
  assert.equal(source.matched_business_hours, "09:00-18:00 Monday-Friday");
  assert.match(source.match_reason, /address|business-hours|location/);
  const usedSource = result.draft.context_sources_used.find(
    (item) => item.knowledge_item_id === addressHoursItem.id,
  );

  assert.ok(usedSource);
  assert.equal(usedSource.knowledge_category, "location_hours");
  assert.equal(
    usedSource.matched_address,
    "88 Demo Road, 2F",
  );
  assert.equal(detail.reply_draft.address_hours_context_source_count, 1);
  assert.equal(detail.reply_draft.missing_address_hours_prompt, "");
  assert.equal(
    detail.reply_draft.address_hours_context_source_details[0]
      .matched_location_name,
    "Alpha Main Store",
  );
  assert.equal(
    detail.reply_draft.address_hours_context_source_details[0].matched_address,
    "88 Demo Road, 2F",
  );
  assert.equal(
    detail.reply_draft.address_hours_context_source_details[0]
      .matched_business_hours,
    "09:00-18:00 Monday-Friday",
  );
  assert.equal(
    detail.reply_draft.address_hours_context_source_details[0].source_title,
    "Store address and hours",
  );
  assert.equal(
    detail.reply_draft.address_hours_context_source_details[0].status,
    "active",
  );
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
});

test("workbench read model exposes matched pricing evidence and keeps draft only", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const pricingItem = createKnowledgeItem({
    context: session,
    store,
    category: knowledgeItemCategories.PRICING,
    priceItemName: "Standard cleaning package",
    priceAliases: ["cleaning package", "standard package price"],
    priceAmountText: "Merchant configured reference: from 199 yuan.",
    priceScope: "Applies only to staff-confirmed local standard cleaning orders.",
    includedItems: ["basic cleaning"],
    excludedItems: ["extra parts"],
    priceNote:
      "Merchant explanation only; staff must confirm before quoting final price.",
    keywords: ["price", "package", "cleaning"],
    sourceTitle: "Pricing notes",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T12:30:00.000Z",
    audit: auditToStore(store),
  });
  store.conversations.push({
    id: "conversation_alpha_pricing",
    tenant_id: "tenant_alpha",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    status: "open",
    intent: "pricing",
    risk_level: "medium",
    assigned_user_id: "user_alpha_admin",
    handling_status: "waiting_human",
    priority: "normal",
    last_message_preview: "How much is the standard cleaning package price?",
    last_message_at: "2026-01-01T12:30:00.000Z",
  });
  store.messages.push({
    id: "message_alpha_pricing_001",
    tenant_id: "tenant_alpha",
    conversation_id: "conversation_alpha_pricing",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    sender_type: "customer",
    sender_id: "customer_alpha_chen",
    message_type: "text",
    content: "How much is the standard cleaning package price?",
    raw_payload: { source: "mock_wecom" },
    sent_by_ai: false,
    sent_by_user_id: "",
    created_at: "2026-01-01T12:30:00.000Z",
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_pricing",
    createdAt: "2026-01-01T12:31:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_pricing",
    audit: auditToStore(store),
  });
  const source = result.draft.context_sources.find(
    (item) => item.knowledge_item_id === pricingItem.id,
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "pricing");
  assert.equal(source.matched_price_item_name, "Standard cleaning package");
  assert.equal(
    source.matched_price_amount_text,
    "Merchant configured reference: from 199 yuan.",
  );
  assert.equal(
    source.matched_price_scope,
    "Applies only to staff-confirmed local standard cleaning orders.",
  );
  assert.match(source.match_reason, /pricing|price/);
  const usedSource = result.draft.context_sources_used.find(
    (item) => item.knowledge_item_id === pricingItem.id,
  );

  assert.ok(usedSource);
  assert.equal(usedSource.knowledge_category, "pricing");
  assert.equal(
    usedSource.matched_price_amount_text,
    "Merchant configured reference: from 199 yuan.",
  );
  assert.equal(detail.reply_draft.pricing_context_source_count, 1);
  assert.equal(detail.reply_draft.missing_pricing_prompt, "");
  assert.equal(
    detail.reply_draft.pricing_context_source_details[0]
      .matched_price_item_name,
    "Standard cleaning package",
  );
  assert.equal(
    detail.reply_draft.pricing_context_source_details[0]
      .matched_price_amount_text,
    "Merchant configured reference: from 199 yuan.",
  );
  assert.equal(
    detail.reply_draft.pricing_context_source_details[0].matched_price_scope,
    "Applies only to staff-confirmed local standard cleaning orders.",
  );
  assert.equal(
    detail.reply_draft.pricing_context_source_details[0].source_title,
    "Pricing notes",
  );
  assert.equal(detail.reply_draft.pricing_context_source_details[0].status, "active");
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
});

test("workbench read model exposes matched promotion evidence and keeps draft only", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const promotionItem = createKnowledgeItem({
    context: session,
    store,
    category: knowledgeItemCategories.PROMOTION,
    promotionName: "Spring cleaning promotion",
    promotionAliases: ["spring deal", "cleaning coupon"],
    promotionSummary:
      "Merchant configured promotion: staff may mention the spring cleaning offer after checking eligibility.",
    promotionTerms:
      "Only staff-confirmed standard cleaning bookings can use this promotion.",
    validityText: "Valid while the merchant keeps this knowledge item active.",
    applicableScope: "Local standard cleaning customers after staff verification.",
    promotionNote:
      "Explanation basis only; do not generate coupons or promise automatic discounts.",
    keywords: ["promotion", "discount", "cleaning"],
    sourceTitle: "Promotion notes",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T12:50:00.000Z",
    audit: auditToStore(store),
  });
  store.conversations.push({
    id: "conversation_alpha_promotion",
    tenant_id: "tenant_alpha",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    status: "open",
    intent: "promotion",
    risk_level: "medium",
    assigned_user_id: "user_alpha_admin",
    handling_status: "waiting_human",
    priority: "normal",
    last_message_preview: "Do you have any spring deal promotion or cleaning coupon?",
    last_message_at: "2026-01-01T12:50:00.000Z",
  });
  store.messages.push({
    id: "message_alpha_promotion_001",
    tenant_id: "tenant_alpha",
    conversation_id: "conversation_alpha_promotion",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    sender_type: "customer",
    sender_id: "customer_alpha_chen",
    message_type: "text",
    content: "Do you have any spring deal promotion or cleaning coupon?",
    raw_payload: { source: "mock_wecom" },
    sent_by_ai: false,
    sent_by_user_id: "",
    created_at: "2026-01-01T12:50:00.000Z",
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_promotion",
    createdAt: "2026-01-01T12:51:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_promotion",
    audit: auditToStore(store),
  });
  const source = result.draft.context_sources.find(
    (item) => item.knowledge_item_id === promotionItem.id,
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "promotion");
  assert.equal(source.matched_promotion_name, "Spring cleaning promotion");
  assert.match(source.matched_promotion_summary, /spring cleaning offer/);
  assert.match(source.matched_promotion_terms, /staff-confirmed standard cleaning/);
  assert.equal(
    source.matched_validity_text,
    "Valid while the merchant keeps this knowledge item active.",
  );
  assert.match(source.match_reason, /promotion/);
  const usedSource = result.draft.context_sources_used.find(
    (item) => item.knowledge_item_id === promotionItem.id,
  );

  assert.ok(usedSource);
  assert.equal(usedSource.knowledge_category, "promotion");
  assert.equal(usedSource.matched_promotion_name, "Spring cleaning promotion");
  assert.match(usedSource.matched_promotion_terms, /staff-confirmed/);
  assert.equal(detail.reply_draft.promotion_context_source_count, 1);
  assert.equal(detail.reply_draft.missing_promotion_prompt, "");
  assert.equal(
    detail.reply_draft.promotion_context_source_details[0]
      .matched_promotion_name,
    "Spring cleaning promotion",
  );
  assert.match(
    detail.reply_draft.promotion_context_source_details[0]
      .matched_promotion_summary,
    /spring cleaning offer/,
  );
  assert.equal(
    detail.reply_draft.promotion_context_source_details[0]
      .matched_validity_text,
    "Valid while the merchant keeps this knowledge item active.",
  );
  assert.equal(
    detail.reply_draft.promotion_context_source_details[0].source_title,
    "Promotion notes",
  );
  assert.equal(detail.reply_draft.promotion_context_source_details[0].status, "active");
  assert.ok(
    result.draft.safety_notes.includes(
      "Matched promotion sources are merchant-configured explanation only; staff must verify terms and validity before mentioning them, and no coupon, discount, or activity is automatically created or promised.",
    ),
  );
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
  assert.equal(store.sent_replies, undefined);
});

test("workbench read model exposes matched after-sales policy evidence and keeps draft only", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T12:56:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  const source = result.draft.context_sources.find(
    (item) => item.knowledge_item_id === "knowledge_alpha_after_sales_policy",
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "after_sales_policy");
  assert.equal(source.matched_policy_name, "After-sales handling boundary");
  assert.match(source.matched_policy_summary, /after-sales handling boundary/);
  assert.match(source.matched_policy_scope, /current tenant/);
  assert.deepEqual(source.matched_required_materials, [
    "order or booking record",
    "customer issue description",
  ]);
  assert.match(source.matched_handling_process, /avoid final refund/);
  assert.match(source.match_reason, /after-sales/);
  const usedSource = result.draft.context_sources_used.find(
    (item) => item.knowledge_item_id === "knowledge_alpha_after_sales_policy",
  );

  assert.ok(usedSource);
  assert.equal(usedSource.knowledge_category, "after_sales_policy");
  assert.equal(usedSource.matched_policy_name, "After-sales handling boundary");
  assert.match(usedSource.matched_handling_process, /avoid final refund/);
  assert.equal(detail.reply_draft.after_sales_policy_context_source_count, 1);
  assert.equal(detail.reply_draft.missing_after_sales_policy_prompt, "");
  assert.equal(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .matched_policy_name,
    "After-sales handling boundary",
  );
  assert.match(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .matched_policy_summary,
    /merchant-configured/,
  );
  assert.equal(
    detail.reply_draft.after_sales_policy_context_source_details[0]
      .source_title,
    "After-sales policy",
  );
  assert.equal(
    detail.reply_draft.after_sales_policy_context_source_details[0].status,
    "active",
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "Matched after-sales policy sources are merchant-configured explanation only; staff must verify applicability, materials, process, and time limits before replying, and no ticket, refund, return, exchange, compensation, responsibility decision, or platform action is created or promised.",
    ),
  );
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
  assert.equal(store.sent_replies, undefined);
});

test("missing service item evidence keeps draft cautious and asks staff to supplement", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T12:08:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(
    result.draft.context_sources.some(
      (source) => source.knowledge_category === "service_item",
    ),
    false,
  );
  assert.equal(detail.reply_draft.service_item_context_source_count, 0);
  assert.match(
    detail.reply_draft.missing_service_item_prompt,
    /No tenant service item basis was matched; do not invent service details/,
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "Knowledge sources are the factual basis; merchant variables provide context and must not override them.",
    ),
  );
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
});

test("missing address hours evidence keeps draft cautious and asks staff to supplement", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T12:09:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(
    result.draft.context_sources.some(
      (source) => source.knowledge_category === "location_hours",
    ),
    false,
  );
  assert.equal(detail.reply_draft.address_hours_context_source_count, 0);
  assert.match(
    detail.reply_draft.missing_address_hours_prompt,
    /No tenant address or business-hours basis was matched; do not invent addresses or hours/,
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "Knowledge sources are the factual basis; merchant variables provide context and must not override them.",
    ),
  );
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.sent_replies, undefined);
});

test("missing pricing evidence does not invent prices or promise discounts", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  store.conversations.push({
    id: "conversation_alpha_unconfigured_pricing",
    tenant_id: "tenant_alpha",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    status: "open",
    intent: "pricing",
    risk_level: "medium",
    assigned_user_id: "user_alpha_admin",
    handling_status: "waiting_human",
    priority: "normal",
    last_message_preview: "How much is the premium package and any discount?",
    last_message_at: "2026-01-01T12:40:00.000Z",
  });
  store.messages.push({
    id: "message_alpha_unconfigured_pricing_001",
    tenant_id: "tenant_alpha",
    conversation_id: "conversation_alpha_unconfigured_pricing",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    sender_type: "customer",
    sender_id: "customer_alpha_chen",
    message_type: "text",
    content: "How much is the premium package and any discount?",
    raw_payload: { source: "mock_wecom" },
    sent_by_ai: false,
    sent_by_user_id: "",
    created_at: "2026-01-01T12:40:00.000Z",
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_unconfigured_pricing",
    createdAt: "2026-01-01T12:41:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_unconfigured_pricing",
    audit: auditToStore(store),
  });

  assert.equal(
    result.draft.context_sources.some(
      (source) => source.knowledge_category === "pricing",
    ),
    false,
  );
  assert.equal(detail.reply_draft.pricing_context_source_count, 0);
  assert.match(
    detail.reply_draft.missing_pricing_prompt,
    /No tenant pricing basis was matched; do not invent prices/,
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "No matched tenant pricing basis; staff must supplement pricing before quoting prices, and do not promise discounts.",
    ),
  );
  assert.doesNotMatch(result.draft.content, /199|299|discount approved/i);
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.sent_replies, undefined);
});

test("missing promotion evidence does not invent discounts coupons or activity promises", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  store.conversations.push({
    id: "conversation_alpha_unconfigured_promotion",
    tenant_id: "tenant_alpha",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    status: "open",
    intent: "promotion",
    risk_level: "medium",
    assigned_user_id: "user_alpha_admin",
    handling_status: "waiting_human",
    priority: "normal",
    last_message_preview: "Do you have any promotion or coupon today?",
    last_message_at: "2026-01-01T12:45:00.000Z",
  });
  store.messages.push({
    id: "message_alpha_unconfigured_promotion_001",
    tenant_id: "tenant_alpha",
    conversation_id: "conversation_alpha_unconfigured_promotion",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    sender_type: "customer",
    sender_id: "customer_alpha_chen",
    message_type: "text",
    content: "Do you have any promotion or coupon today?",
    raw_payload: { source: "mock_wecom" },
    sent_by_ai: false,
    sent_by_user_id: "",
    created_at: "2026-01-01T12:45:00.000Z",
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_unconfigured_promotion",
    createdAt: "2026-01-01T12:46:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_unconfigured_promotion",
    audit: auditToStore(store),
  });

  assert.equal(
    result.draft.context_sources.some(
      (source) => source.knowledge_category === "promotion",
    ),
    false,
  );
  assert.equal(detail.reply_draft.promotion_context_source_count, 0);
  assert.match(
    detail.reply_draft.missing_promotion_prompt,
    /No tenant promotion basis was matched; do not invent discounts/,
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "No matched tenant promotion basis; staff must supplement promotion details and must not invent discounts, coupons, activity terms, or validity.",
    ),
  );
  assert.doesNotMatch(result.draft.content, /coupon approved|discount approved|valid today/i);
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.sent_replies, undefined);
});

test("missing after-sales policy evidence does not invent refunds exchanges compensation or platform handling", () => {
  const store = createMockDataStore();
  store.knowledge_items = store.knowledge_items.filter(
    (item) => item.category !== "after_sales_policy",
  );
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T12:57:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(
    result.draft.context_sources.some(
      (source) => source.knowledge_category === "after_sales_policy",
    ),
    false,
  );
  assert.equal(detail.reply_draft.after_sales_policy_context_source_count, 0);
  assert.match(
    detail.reply_draft.missing_after_sales_policy_prompt,
    /No tenant after-sales policy basis was matched; do not invent after-sales policy/,
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "No matched tenant after-sales policy basis; staff must supplement after-sales policy details and must not invent policy, promise refund, return, exchange, compensation, responsibility decisions, or platform handling.",
    ),
  );
  assert.doesNotMatch(
    result.draft.content,
    /refund approved|return approved|exchange approved|compensation approved|ticket created|platform case created/i,
  );
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.sent_replies, undefined);
});

test("mock AI suggestion drafts stay tenant-scoped for reads and writes", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const alphaSuggestion = createMockAiSuggestionDraft({
    context: alphaSession,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });
  const betaSuggestion = createMockAiSuggestionDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    audit: auditToStore(store),
  });

  assert.deepEqual(
    readTenantReplyDrafts({ context: alphaSession, store }).map(
      (draft) => draft.id,
    ),
    [alphaSuggestion.draft.id],
  );
  assert.deepEqual(
    readConversationReplyDrafts({
      context: alphaSession,
      store,
      conversationId: "conversation_beta_booking",
    }),
    [],
  );
  assert.equal(
    readTenantReplyDrafts({ context: betaSession, store })[0].id,
    betaSuggestion.draft.id,
  );
  assert.throws(
    () =>
      createMockAiSuggestionDraft({
        context: alphaSession,
        store,
        conversationId: "conversation_beta_booking",
        audit: auditToStore(store),
      }),
    /conversation was not found for the current tenant/,
  );
});

test("same customer question gets different local mock draft style for different merchants", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });
  store.conversations.push({
    id: "conversation_alpha_same_style_preview",
    tenant_id: "tenant_alpha",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    status: "open",
    intent: "booking",
    risk_level: "low",
    assigned_user_id: "user_alpha_admin",
    handling_status: "waiting_human",
    priority: "normal",
    last_message_preview: "Can I reserve a beauty service tomorrow?",
    last_message_at: "2026-01-01T13:00:00.000Z",
  });
  store.messages.push({
    id: "message_alpha_same_style_preview_001",
    tenant_id: "tenant_alpha",
    conversation_id: "conversation_alpha_same_style_preview",
    channel_id: "channel_alpha_wecom",
    customer_id: "customer_alpha_chen",
    sender_type: "customer",
    sender_id: "customer_alpha_chen",
    message_type: "text",
    content: "Can I reserve a beauty service tomorrow?",
    raw_payload: { source: "mock_wecom" },
    sent_by_ai: false,
    sent_by_user_id: "",
    created_at: "2026-01-01T13:00:00.000Z",
  });

  const alphaSuggestion = createMockAiSuggestionDraft({
    context: alphaSession,
    store,
    conversationId: "conversation_alpha_same_style_preview",
    createdAt: "2026-01-01T13:01:00.000Z",
    audit: auditToStore(store),
  });
  const betaSuggestion = createMockAiSuggestionDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    createdAt: "2026-01-01T13:02:00.000Z",
    audit: auditToStore(store),
  });

  assert.match(alphaSuggestion.draft.content, /I will first verify/);
  assert.match(betaSuggestion.draft.content, /Thanks for your patience/);
  assert.notEqual(alphaSuggestion.draft.content, betaSuggestion.draft.content);
  assert.equal(
    alphaSuggestion.draft.style_application_context.context_status,
    "style_references_applied_to_mock_draft",
  );
  assert.equal(
    betaSuggestion.draft.style_application_context.context_status,
    "style_references_applied_to_mock_draft",
  );
  assert.equal(
    alphaSuggestion.draft.style_application_context.applied_style_references.some(
      (ref) => ref.resource_id.includes("beta"),
    ),
    false,
  );
  assert.equal(
    betaSuggestion.draft.style_application_context.applied_style_references.some(
      (ref) => ref.resource_id.includes("alpha"),
    ),
    false,
  );
  assert.equal(alphaSuggestion.draft.style_application_context.fact_source_allowed, false);
  assert.equal(betaSuggestion.draft.style_application_context.fact_source_allowed, false);
  assert.equal(
    alphaSuggestion.draft.context_sources_used.every(
      (source) => source.source_type === "knowledge_item",
    ),
    true,
  );
  assert.equal(
    betaSuggestion.draft.context_sources_used.every(
      (source) => source.source_type === "knowledge_item",
    ),
    true,
  );
  assert.equal(alphaSuggestion.draft.requires_human_review, true);
  assert.equal(betaSuggestion.draft.requires_human_review, true);
  assert.equal(alphaSuggestion.draft.automatic_send_allowed, false);
  assert.equal(betaSuggestion.draft.automatic_send_allowed, false);
  assert.equal(store.sent_replies, undefined);
});

test("style references never become factual basis and workbench explains applied and unused references", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T13:05:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(result.draft.style_application_context.fact_source_allowed, false);
  assert.equal(result.draft.style_application_context.training_used, false);
  assert.equal(result.draft.style_application_context.vector_store_used, false);
  assert.equal(result.draft.style_application_context.real_model_network_called, false);
  assert.equal(result.draft.context_sources[0].source_type, "knowledge_item");
  assert.equal(
    result.draft.context_sources.some(
      (source) =>
        source.source_type === "speech_samples" ||
        source.source_type === "merchant_tone_profiles" ||
        source.source_type === "style_feature_summary",
    ),
    false,
  );
  assert.equal(
    detail.reply_draft.style_reference_application_status,
    "style_references_applied_to_mock_draft",
  );
  assert.ok(detail.reply_draft.style_reference_applied_count > 0);
  assert.ok(detail.reply_draft.style_reference_unused_count > 0);
  assert.match(
    detail.reply_draft.style_references_unused[0].usage_reason,
    /human review|Hooks|Forbidden style reminders/i,
  );
  assert.equal(detail.reply_draft.style_reference_fact_source_allowed, false);
  assert.equal(detail.human_handling.requires_human_review, true);
  assert.equal(detail.human_handling.automatic_send_allowed, false);
});

test("mock AI draft safely falls back when no style data exists", () => {
  const store = createMockDataStore();
  store.speech_samples = store.speech_samples.filter(
    (sample) => sample.tenant_id !== "tenant_alpha",
  );
  store.merchant_tone_profiles = store.merchant_tone_profiles.filter(
    (profile) => profile.tenant_id !== "tenant_alpha",
  );
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    createdAt: "2026-01-01T13:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(
    result.draft.style_application_context.context_status,
    "no_style_references_available",
  );
  assert.deepEqual(result.draft.style_references_applied, []);
  assert.match(result.draft.content, /safe fallback wording used/);
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.real_model_network_called, false);
  assert.equal(result.vector_store_used, false);
  assert.equal(store.sent_replies, undefined);
});

test("Hooks safety blocks still take priority after style is applied", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T13:15:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(
    result.draft.style_application_context.context_status,
    "style_references_applied_to_mock_draft",
  );
  assert.equal(result.safetyResult.result.safety_status, "block");
  assert.equal(result.safetyResult.result.fact_check_status, "block");
  assert.equal(result.safetyResult.result.risk_scene_status, "block");
  assert.equal(result.safetyResult.result.requires_human_review, true);
  assert.equal(result.safetyResult.result.automatic_send_allowed, false);
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
  assert.equal(store.sent_replies, undefined);
});

test("missing knowledge and merchant variables create cautious candidate notes", () => {
  const store = createMockDataStore();
  store.tenant_configs = store.tenant_configs.filter(
    (config) => config.tenant_id !== "tenant_alpha",
  );
  store.knowledge_items = store.knowledge_items.filter(
    (item) => item.tenant_id !== "tenant_alpha",
  );
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(result.draft.context_sources.length, 0);
  assert.equal(result.draft.context_sources_used.length, 0);
  assert.equal(result.draft.prompt_context.address, "not_configured");
  assert.deepEqual(result.draft.prompt_context.merchant_ai_context_missing_facts, [
    "business hours",
    "store address",
    "service scope",
  ]);
  assert.match(result.draft.content, /No mock merchant material was matched/);
  assert.match(result.draft.content, /do not invent missing merchant facts/);
  assert.ok(
    result.draft.safety_notes.includes(
      "No matched tenant knowledge source; staff must verify factual details.",
    ),
  );
  assert.equal(
    result.draft.safety_notes.includes(
      "Knowledge sources are the factual basis; merchant variables provide context and must not override them.",
    ),
    false,
  );
  assert.ok(
    result.draft.safety_notes.includes(
      "Missing merchant facts: business hours, store address, service scope; do not invent them.",
    ),
  );
  assert.equal(result.draft.approval_status, "pending_approval");
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
  assert.equal(store.sent_replies, undefined);
});

test("missing permissions block mock AI suggestion generation and draft reads", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_ai_no_drafts",
    tenant_id: "tenant_alpha",
    name: "AI No Draft Access",
    permissions: [
      permissions.READ_CHANNELS,
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_MESSAGES,
      permissions.READ_TENANT_CONFIGS,
    ],
  });
  store.users.push({
    id: "user_alpha_ai_no_drafts",
    tenant_id: "tenant_alpha",
    name: "Alpha AI No Drafts",
    email: "alpha-ai-no-drafts@example.test",
    phone: "",
    role_ids: ["role_alpha_ai_no_drafts"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_ai_no_drafts",
    roleIds: ["role_alpha_ai_no_drafts"],
  });

  assert.throws(
    () =>
      createMockAiSuggestionDraft({
        context: session,
        store,
        conversationId: "conversation_alpha_booking",
        audit: auditToStore(store),
      }),
    /missing permission: reply_drafts:write/,
  );
  assert.throws(
    () =>
      readTenantReplyDrafts({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: reply_drafts:read/,
  );
  assert.equal(store.reply_drafts.length, 0);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "reply_drafts.create_mock_ai_suggestion.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("missing knowledge read permission blocks context-backed mock AI suggestions", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_knowledge",
    tenant_id: "tenant_alpha",
    name: "Alpha No Knowledge",
    permissions: [
      permissions.READ_CHANNELS,
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_MESSAGES,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
      permissions.READ_TENANT_CONFIGS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_knowledge",
    tenant_id: "tenant_alpha",
    name: "Alpha No Knowledge",
    email: "alpha-no-knowledge@example.test",
    phone: "",
    role_ids: ["role_alpha_no_knowledge"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_knowledge",
    roleIds: ["role_alpha_no_knowledge"],
  });

  assert.throws(
    () =>
      createMockAiSuggestionDraft({
        context: session,
        store,
        conversationId: "conversation_alpha_booking",
        audit: auditToStore(store),
      }),
    /missing permission: knowledge_items:read/,
  );
  assert.equal(store.reply_drafts.length, 0);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "knowledge_items.read.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("mock AI suggestion records usage and audit without approving or sending", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    createdAt: "2026-01-01T12:10:00.000Z",
    audit: auditToStore(store),
  });
  const usage = readUsageSummary({ context: session, store });

  assert.equal(result.draft.approval_status, "pending_approval");
  assert.notEqual(result.draft.approval_status, "approved");
  assert.equal(usage.by_type.mock_ai_suggestion_draft_created, 1);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "reply_drafts.mock_ai_suggestion_created" &&
        log.resource_id === result.draft.id &&
        log.detail.mock_provider_only === true &&
        log.detail.context_source_count === 1 &&
        log.detail.merchant_ai_context_source_status === "configured" &&
        log.detail.model_provider_type === "local_mock" &&
        log.detail.model_provider_deterministic === true &&
        log.detail.platform_message_sent === false &&
        log.detail.automatic_send_allowed === false &&
        log.detail.hooks_run === true &&
        log.detail.safety_status === "block" &&
        log.detail.fact_check_status === "block",
    ),
  );
});

test("Phase 3.3 AI candidate modules have no real AI, training, vector, Hooks, platform, file, queue, network, send, or execution side effects", () => {
  const source = readFileSync("src/domain/aiSuggestion.js", "utf8");
  const providerSource = readFileSync("src/domain/modelProvider.js", "utf8");
  const combinedSource = `${source}\n${providerSource}`;

  assert.doesNotMatch(combinedSource, /from "\.\.\/adapters\//);
  assert.doesNotMatch(combinedSource, /from "\.\.\/hooks\//);
  assert.doesNotMatch(combinedSource, /from "\.\.\/harness\//);
  assert.doesNotMatch(combinedSource, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(
    combinedSource,
    /process\.env|API_KEY|SECRET|VectorStoreProvider/,
  );
  assert.doesNotMatch(
    combinedSource,
    /runHooks|sendMessage|sent_replies|writeFile|createWriteStream|enqueue|workerStarted|trainModel|fineTune|createEmbedding|executeDelivery/,
  );
});
