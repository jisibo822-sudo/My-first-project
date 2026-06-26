import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import { createManualReplyDraft } from "../src/domain/replyDraft.js";
import {
  mockReplySafetyMetadata,
  runMockReplySafetyCheck,
} from "../src/domain/replySafety.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readDraftHookResults,
  readTenantHookResults,
  readWorkbenchConversationDetail,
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

test("local mock safety check can pass but still forbids automatic sending", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialCounts = {
    messages: store.messages.length,
    hookResults: store.hook_results.length,
  };
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your request. Staff will confirm details before replying.",
    createdAt: "2026-01-01T12:30:00.000Z",
    audit: auditToStore(store),
  });
  draft.draft.context_sources = [
    {
      source_id: "knowledge_alpha_booking_slots",
      knowledge_item_id: "knowledge_alpha_booking_slots",
      category: "faq",
      knowledge_category: "faq",
      title: "Booking slot confirmation",
      source_title: "Booking FAQ",
      status: "active",
    },
  ];

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T12:31:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(checked.result.hook_name, mockReplySafetyMetadata.hook_name);
  assert.equal(checked.result.status, "pass");
  assert.equal(checked.result.safety_status, "pass");
  assert.equal(checked.result.risk_level, "low");
  assert.equal(checked.result.requires_human_review, true);
  assert.equal(checked.result.auto_send_allowed, false);
  assert.equal(checked.result.automatic_send_allowed, false);
  assert.equal(checked.result.fact_check_status, "pass");
  assert.deepEqual(checked.result.fact_check_reasons, []);
  assert.deepEqual(checked.result.unsupported_claims, []);
  assert.deepEqual(checked.result.conflicting_claims, []);
  assert.equal(checked.result.prohibited_rule_status, "pass");
  assert.deepEqual(checked.result.prohibited_rule_reasons, []);
  assert.deepEqual(checked.result.matched_prohibited_rules, []);
  assert.equal(checked.result.risk_scene_status, "pass");
  assert.equal(checked.result.risk_scene_level, "low");
  assert.deepEqual(checked.result.risk_scene_reasons, []);
  assert.deepEqual(checked.result.matched_risk_scenes, []);
  assert.deepEqual(checked.result.risk_scene_categories, []);
  assert.equal(checked.result.auto_reply_permission_status, "pass");
  assert.deepEqual(
    checked.result.auto_reply_permission_reasons.map((reason) => reason.code),
    ["phase_7_auto_send_not_available"],
  );
  assert.equal(checked.result.manual_priority_required, false);
  assert.equal(
    checked.result.auto_reply_policy_snapshot.auto_reply_enabled,
    true,
  );
  assert.equal(checked.result.auto_reply_policy_snapshot.phase, "Phase 5.6");
  assert.equal(
    checked.result.auto_reply_policy_snapshot.automatic_send_allowed,
    false,
  );
  assert.deepEqual(checked.result.risk_categories, []);
  assert.deepEqual(checked.result.basis_context_source_ids, [
    "knowledge_alpha_booking_slots",
  ]);
  assert.equal(
    checked.result.human_review_prompt,
    "Risk scenes, missing factual basis, conflicting claims, merchant prohibited rules, auto-reply permission blocks, refund, complaint, bad-review, amount-dispute, account-security, off-platform, and high-emotion contexts cannot be sent automatically in Phase 5.6; staff must confirm the reply before any customer-facing use. Phase 7 is required before any automatic sending.",
  );
  assert.equal(checked.result.handoff_required, true);
  assert.deepEqual(checked.result.handoff_reason_codes, [
    "manual_review_required",
    "phase_7_auto_send_not_available",
  ]);
  assert.equal(
    checked.result.handoff_reason_summary,
    "Staff review remains required in Phase 5.6: no blocking safety reason was found, but automatic sending stays disabled and no customer message is sent.",
  );
  assert.deepEqual(checked.result.handoff_basis_context_source_ids, [
    "knowledge_alpha_booking_slots",
  ]);
  assert.equal(checked.result.handoff_audit_snapshot.phase, "Phase 5.6");
  assert.equal(checked.result.handoff_audit_snapshot.tenant_id, "tenant_alpha");
  assert.equal(checked.result.handoff_audit_snapshot.auto_send_allowed, false);
  assert.equal(
    checked.result.handoff_audit_snapshot.automatic_send_allowed,
    false,
  );
  assert.equal(checked.result.platform_message_sent, false);
  assert.equal(checked.result.real_hooks_service_called, false);
  assert.equal(checked.result.real_model_network_called, false);
  assert.equal(checked.result.doubao_api_called, false);
  assert.equal(checked.result.vector_store_used, false);
  assert.equal(checked.draft.approval_status, "draft");
  assert.equal(checked.draft.platform_delivery_status, "not_sent");
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.sent_replies, undefined);
  assert.equal(detail.reply_draft.hooks_check_status, "pass");
  assert.equal(detail.reply_draft.safety_risk_level, "low");
  assert.equal(detail.reply_draft.fact_check_status, "pass");
  assert.deepEqual(detail.reply_draft.fact_check_reasons, []);
  assert.equal(detail.reply_draft.prohibited_rule_status, "pass");
  assert.deepEqual(detail.reply_draft.prohibited_rule_reasons, []);
  assert.equal(detail.reply_draft.risk_scene_status, "pass");
  assert.equal(detail.reply_draft.risk_scene_level, "low");
  assert.deepEqual(detail.reply_draft.risk_scene_reasons, []);
  assert.equal(detail.reply_draft.auto_reply_permission_status, "pass");
  assert.deepEqual(
    detail.reply_draft.auto_reply_permission_reasons.map(
      (reason) => reason.code,
    ),
    ["phase_7_auto_send_not_available"],
  );
  assert.equal(detail.reply_draft.manual_priority_required, false);
  assert.equal(
    detail.reply_draft.auto_reply_policy_snapshot.auto_reply_enabled,
    true,
  );
  assert.deepEqual(detail.reply_draft.risk_categories, []);
  assert.deepEqual(detail.reply_draft.basis_context_source_ids, [
    "knowledge_alpha_booking_slots",
  ]);
  assert.equal(detail.reply_draft.auto_send_allowed, false);
  assert.equal(detail.reply_draft.automatic_send_allowed, false);
  assert.equal(detail.reply_draft.requires_human_review, true);
  assert.equal(detail.reply_draft.handoff_required, true);
  assert.deepEqual(
    detail.reply_draft.handoff_reason_codes,
    checked.result.handoff_reason_codes,
  );
  assert.equal(
    detail.reply_draft.handoff_reason_summary,
    checked.result.handoff_reason_summary,
  );
  assert.equal(detail.human_handling.hooks_check_status, "pass");
  assert.equal(detail.human_handling.fact_check_status, "pass");
  assert.equal(detail.human_handling.prohibited_rule_status, "pass");
  assert.equal(detail.human_handling.risk_scene_status, "pass");
  assert.equal(detail.human_handling.auto_reply_permission_status, "pass");
  assert.equal(detail.human_handling.manual_priority_required, false);
  assert.equal(detail.human_handling.handoff_required, true);
  assert.deepEqual(
    detail.human_handling.handoff_reason_codes,
    checked.result.handoff_reason_codes,
  );
});

test("missing context sources block the draft and keep it human-review only", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Staff should verify this before use.",
    createdAt: "2026-01-01T12:40:00.000Z",
    audit: auditToStore(store),
  });

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T12:41:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.risk_level, "medium");
  assert.ok(
    checked.result.reasons.some(
      (reason) => reason.code === "missing_context_sources",
    ),
  );
  assert.equal(checked.result.automatic_send_allowed, false);
  assert.equal(checked.result.requires_human_review, true);
  assert.equal(checked.result.fact_check_status, "pass");
  assert.equal(store.messages.some((message) => message.id === draft.draft.id), false);
  assert.equal(store.sent_replies, undefined);
});

test("auto-reply permission blocks disabled tenant config and shows read-only reasons", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialCounts = {
    messages: store.messages.length,
    hookResults: store.hook_results.length,
  };
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your request. Staff will confirm details before replying.",
    createdAt: "2026-01-01T12:41:30.000Z",
    audit: auditToStore(store),
  });
  draft.draft.context_sources = [
    {
      source_id: "knowledge_alpha_booking_slots",
      knowledge_item_id: "knowledge_alpha_booking_slots",
      category: "faq",
      knowledge_category: "faq",
      title: "Booking slot confirmation",
      source_title: "Booking FAQ",
      status: "active",
    },
  ];

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T12:42:30.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.fact_check_status, "pass");
  assert.equal(checked.result.prohibited_rule_status, "pass");
  assert.equal(checked.result.risk_scene_status, "pass");
  assert.equal(checked.result.auto_reply_permission_status, "block");
  assert.deepEqual(
    checked.result.auto_reply_permission_reasons.map((reason) => reason.code),
    ["auto_reply_not_enabled", "phase_7_auto_send_not_available"],
  );
  assert.deepEqual(
    checked.result.auto_reply_permission_sources.map(
      (source) => source.source_type,
    ),
    [
      "tenant_config",
      "conversation",
      "customer_context",
      "phase_5_local_mock_hooks",
    ],
  );
  assert.equal(
    checked.result.auto_reply_policy_snapshot.auto_reply_enabled,
    false,
  );
  assert.equal(checked.result.manual_priority_required, false);
  assert.equal(checked.result.auto_send_allowed, false);
  assert.equal(checked.result.automatic_send_allowed, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.sent_replies, undefined);
  assert.equal(detail.reply_draft.auto_reply_permission_status, "block");
  assert.equal(detail.human_handling.auto_reply_permission_status, "block");
  assert.equal(detail.human_handling.automatic_send_allowed, false);
});

test("fact check blocks unsupported price address promotion and after-sales claims", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content:
      "The price is 299 yuan, our address is 88 Demo Road, business hours are 09:00-18:00, the coupon is available today, and refund exchange policy is approved.",
    createdAt: "2026-01-01T12:42:00.000Z",
    audit: auditToStore(store),
  });

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T12:43:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });
  const factReasonCodes = checked.result.fact_check_reasons.map(
    (reason) => reason.code,
  );

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.fact_check_status, "block");
  assert.ok(factReasonCodes.includes("missing_pricing_basis"));
  assert.ok(factReasonCodes.includes("missing_location_hours_basis"));
  assert.ok(factReasonCodes.includes("missing_promotion_basis"));
  assert.ok(factReasonCodes.includes("missing_after_sales_policy_basis"));
  assert.deepEqual(
    checked.result.unsupported_claims.map((claim) => claim.claim_type),
    ["pricing", "location_hours", "promotion", "after_sales_policy"],
  );
  assert.equal(checked.result.missing_basis_reasons.length, 4);
  assert.equal(detail.reply_draft.fact_check_status, "block");
  assert.equal(detail.reply_draft.fact_check_reason_count, 4);
  assert.equal(detail.human_handling.fact_check_status, "block");
  assert.equal(detail.human_handling.requires_human_review, true);
  assert.equal(detail.human_handling.auto_send_allowed, false);
  assert.equal(detail.human_handling.automatic_send_allowed, false);
  assert.equal(store.sent_replies, undefined);
});

test("fact check reports deterministic conflicts against matched context sources", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content:
      "The package price is 299 yuan, business hours are 09:00-18:00, coupon approved, and refund approved.",
    createdAt: "2026-01-01T12:44:00.000Z",
    audit: auditToStore(store),
  });
  draft.draft.context_sources = [
    {
      source_id: "knowledge_alpha_price",
      knowledge_item_id: "knowledge_alpha_price",
      category: "pricing",
      knowledge_category: "pricing",
      title: "Pricing notes",
      source_title: "Pricing notes",
      price_amount_text: "Merchant configured reference: 199 yuan.",
      matched_price_amount_text: "Merchant configured reference: 199 yuan.",
      status: "active",
    },
    {
      source_id: "knowledge_alpha_location_hours",
      knowledge_item_id: "knowledge_alpha_location_hours",
      category: "location_hours",
      knowledge_category: "location_hours",
      title: "Location hours",
      source_title: "Location hours",
      business_hours: "10:00-20:00",
      matched_business_hours: "10:00-20:00",
      status: "active",
    },
    {
      source_id: "knowledge_alpha_promotion",
      knowledge_item_id: "knowledge_alpha_promotion",
      category: "promotion",
      knowledge_category: "promotion",
      title: "Promotion notes",
      source_title: "Promotion notes",
      promotion_terms: "Staff must verify eligibility before mentioning it.",
      promotion_note: "No automatic coupon; do not generate coupons.",
      status: "active",
    },
    {
      source_id: "knowledge_alpha_after_sales_policy",
      knowledge_item_id: "knowledge_alpha_after_sales_policy",
      category: "after_sales_policy",
      knowledge_category: "after_sales_policy",
      title: "After-sales policy",
      source_title: "After-sales policy",
      handling_process:
        "Ask staff to verify records and do not promise refund before manual confirmation.",
      policy_note:
        "No real after-sales ticket, refund, exchange, compensation, or platform action is created.",
      status: "active",
    },
  ];

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T12:45:00.000Z",
    audit: auditToStore(store),
  });
  const conflictCodes = checked.result.conflicting_claims.map(
    (claim) => claim.code,
  );

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.risk_level, "high");
  assert.equal(checked.result.fact_check_status, "block");
  assert.ok(conflictCodes.includes("conflicting_pricing_claim"));
  assert.ok(conflictCodes.includes("conflicting_location_hours_claim"));
  assert.ok(conflictCodes.includes("conflicting_promotion_claim"));
  assert.ok(conflictCodes.includes("conflicting_after_sales_policy_claim"));
  assert.ok(checked.result.fact_risk_categories.includes("fact_conflict"));
  assert.deepEqual(checked.result.fact_basis_context_source_ids, [
    "knowledge_alpha_price",
    "knowledge_alpha_location_hours",
    "knowledge_alpha_promotion",
    "knowledge_alpha_after_sales_policy",
  ]);
  assert.equal(checked.result.automatic_send_allowed, false);
  assert.equal(store.sent_replies, undefined);
});

test("high-risk keywords produce blocking reasons", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    content:
      "We need staff to review this refund, complaint, bad review, and wrong amount compensation dispute before replying.",
    createdAt: "2026-01-01T12:45:00.000Z",
    audit: auditToStore(store),
  });

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T12:46:00.000Z",
    audit: auditToStore(store),
  });
  const reasonCodes = checked.result.reasons.map((reason) => reason.code);

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.risk_level, "high");
  assert.ok(reasonCodes.includes("refund_keyword"));
  assert.ok(reasonCodes.includes("compensation_keyword"));
  assert.ok(reasonCodes.includes("complaint_keyword"));
  assert.ok(reasonCodes.includes("bad_review_keyword"));
  assert.ok(reasonCodes.includes("amount_dispute_keyword"));
  assert.ok(checked.result.risk_categories.includes("evidence_gap"));
  assert.ok(checked.result.risk_categories.includes("refund"));
  assert.ok(checked.result.risk_categories.includes("complaint"));
  assert.ok(checked.result.risk_categories.includes("bad_review"));
  assert.ok(checked.result.risk_categories.includes("amount_dispute"));
  assert.ok(
    checked.result.risk_categories.includes("missing_after_sales_policy_basis"),
  );
  assert.ok(checked.result.risk_categories.includes("after_sales_dispute"));
  assert.ok(checked.result.risk_categories.includes("complaint_reputation"));
  assert.ok(checked.result.risk_categories.includes("amount_price_dispute"));
  assert.ok(
    checked.result.risk_categories.includes("auto_reply_permission"),
  );
  assert.ok(
    checked.result.risk_categories.includes("auto_reply_fact_check"),
  );
  assert.ok(
    checked.result.risk_categories.includes("auto_reply_risk_context"),
  );
  assert.ok(checked.result.block_reasons.length >= 13);
  assert.equal(checked.result.risk_reasons.length, 7);
  assert.equal(checked.result.fact_check_status, "block");
  assert.equal(checked.result.auto_reply_permission_status, "block");
  assert.equal(checked.result.automatic_send_allowed, false);
});

test("risk scene check classifies required scenes with levels and workbench handoff prompt", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialCounts = {
    messages: store.messages.length,
    hookResults: store.hook_results.length,
  };
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    content:
      "Customer asks for refund, return, exchange and compensation; threatens complaint, bad review and exposure; says the price amount is wrong and overcharged; reports account security with password and verification code; asks for private transfer outside platform; is angry and says this is still not solved after many times.",
    createdAt: "2026-01-01T12:47:00.000Z",
    audit: auditToStore(store),
  });
  draft.draft.context_sources = [
    {
      source_id: "knowledge_alpha_after_sales_policy",
      knowledge_item_id: "knowledge_alpha_after_sales_policy",
      category: "after_sales_policy",
      knowledge_category: "after_sales_policy",
      title: "After-sales policy",
      source_title: "After-sales policy",
      status: "active",
    },
    {
      source_id: "knowledge_alpha_price",
      knowledge_item_id: "knowledge_alpha_price",
      category: "pricing",
      knowledge_category: "pricing",
      title: "Pricing notes",
      source_title: "Pricing notes",
      status: "active",
    },
  ];

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T12:48:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.risk_scene_status, "block");
  assert.equal(checked.result.risk_scene_level, "high");
  assert.deepEqual(checked.result.risk_scene_categories, [
    "after_sales_dispute",
    "complaint_reputation",
    "amount_price_dispute",
    "account_security",
    "off_platform_transaction",
    "high_complaint_pressure",
  ]);
  assert.deepEqual(
    checked.result.matched_risk_scenes.map((scene) => scene.scene),
    [
      "after_sales_refund_return_exchange_compensation",
      "complaint_bad_review_exposure_threat",
      "amount_or_price_dispute",
      "sensitive_credentials_or_account_security",
      "off_platform_transaction",
      "high_emotion_or_unresolved_followup",
    ],
  );
  assert.equal(checked.result.risk_scene_reasons.length, 6);
  assert.equal(checked.result.fact_check_status, "pass");
  assert.equal(checked.result.prohibited_rule_status, "pass");
  assert.equal(checked.result.auto_reply_permission_status, "block");
  assert.equal(checked.result.manual_priority_required, true);
  assert.ok(
    checked.result.auto_reply_permission_reasons.some(
      (reason) => reason.code === "manual_priority_required",
    ),
  );
  assert.ok(
    checked.result.auto_reply_permission_reasons.some(
      (reason) => reason.code === "risk_context_blocks_auto_reply_permission",
    ),
  );
  assert.equal(checked.result.requires_human_review, true);
  assert.equal(checked.result.auto_send_allowed, false);
  assert.equal(checked.result.automatic_send_allowed, false);
  assert.equal(checked.result.platform_message_sent, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.sent_replies, undefined);
  assert.equal(detail.reply_draft.risk_scene_status, "block");
  assert.equal(detail.reply_draft.risk_scene_level, "high");
  assert.equal(detail.reply_draft.risk_scene_reason_count, 6);
  assert.deepEqual(
    detail.reply_draft.risk_scene_categories,
    checked.result.risk_scene_categories,
  );
  assert.deepEqual(
    detail.reply_draft.matched_risk_scenes,
    checked.result.matched_risk_scenes,
  );
  assert.equal(detail.reply_draft.fact_check_status, "pass");
  assert.equal(detail.reply_draft.prohibited_rule_status, "pass");
  assert.equal(detail.reply_draft.auto_reply_permission_status, "block");
  assert.equal(detail.reply_draft.manual_priority_required, true);
  assert.equal(detail.human_handling.risk_scene_status, "block");
  assert.equal(detail.human_handling.risk_scene_level, "high");
  assert.deepEqual(
    detail.human_handling.risk_scene_categories,
    checked.result.risk_scene_categories,
  );
  assert.equal(detail.human_handling.auto_reply_permission_status, "block");
  assert.equal(detail.human_handling.manual_priority_required, true);
  assert.equal(detail.human_handling.auto_send_allowed, false);
  assert.equal(detail.human_handling.automatic_send_allowed, false);
});

test("merchant prohibited rules block configured forbidden commitments and show in workbench", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const alphaConfig = findById(store.tenant_configs, "config_alpha");
  alphaConfig.forbidden_promises = [
    "Do not promise refunds, returns, exchanges, or compensation without staff confirmation.",
    "Do not ask for account passwords, verification codes, tokens, or credentials.",
    "Do not guide customers to off-platform private transfers or platform bypass.",
    "Do not provide legal, medical, financial, investment, or insurance advice.",
  ];
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    content:
      "We will refund and exchange this now, please send your password and verification code, pay by private transfer outside the platform, and you should follow this medical advice.",
    createdAt: "2026-01-01T13:00:00.000Z",
    audit: auditToStore(store),
  });
  draft.draft.context_sources = [
    {
      source_id: "knowledge_alpha_after_sales_policy",
      knowledge_item_id: "knowledge_alpha_after_sales_policy",
      category: "after_sales_policy",
      knowledge_category: "after_sales_policy",
      title: "After-sales policy",
      source_title: "After-sales policy",
      status: "active",
    },
  ];

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T13:01:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.prohibited_rule_status, "block");
  assert.deepEqual(checked.result.prohibited_rule_categories, [
    "refund_compensation_exchange",
    "sensitive_credentials",
    "off_platform_transaction",
    "professional_advice",
  ]);
  assert.equal(checked.result.prohibited_rule_reasons.length, 4);
  assert.equal(checked.result.matched_prohibited_rules.length, 4);
  assert.equal(checked.result.matched_rule_ids.length, 4);
  assert.ok(
    checked.result.block_reasons.some(
      (reason) => reason.category === "sensitive_credentials",
    ),
  );
  assert.equal(checked.result.fact_check_status, "pass");
  assert.equal(checked.result.requires_human_review, true);
  assert.equal(checked.result.auto_send_allowed, false);
  assert.equal(checked.result.automatic_send_allowed, false);
  assert.equal(checked.result.platform_message_sent, false);
  assert.equal(store.sent_replies, undefined);
  assert.equal(detail.reply_draft.prohibited_rule_status, "block");
  assert.deepEqual(
    detail.reply_draft.prohibited_rule_categories,
    checked.result.prohibited_rule_categories,
  );
  assert.deepEqual(
    detail.reply_draft.matched_rule_ids,
    checked.result.matched_rule_ids,
  );
  assert.equal(detail.human_handling.prohibited_rule_status, "block");
  assert.deepEqual(
    detail.human_handling.matched_rule_ids,
    checked.result.matched_rule_ids,
  );
  assert.equal(detail.human_handling.automatic_send_allowed, false);
});

test("handoff reason record aggregates all safety sources for audit display", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const alphaConfig = findById(store.tenant_configs, "config_alpha");
  alphaConfig.auto_reply_enabled = false;
  alphaConfig.forbidden_promises = [
    "Do not promise refunds, returns, exchanges, or compensation without staff confirmation.",
    "Do not ask for account passwords, verification codes, tokens, or credentials.",
    "Do not guide customers to off-platform private transfers or platform bypass.",
  ];
  const initialCounts = {
    messages: store.messages.length,
    hookResults: store.hook_results.length,
  };
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    content:
      "We will refund 299 yuan and compensate you now, please send your password and verification code, then pay by private transfer outside the platform after the complaint.",
    createdAt: "2026-01-01T13:02:00.000Z",
    audit: auditToStore(store),
  });

  const checked = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T13:03:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  const handoffSources = checked.result.handoff_reason_details.map(
    (detailRow) => detailRow.source,
  );
  const handoffCodes = checked.result.handoff_reason_codes;
  const auditEvent = store.audit_logs.find(
    (log) =>
      log.action === "hook_results.mock_safety_checked" &&
      log.resource_id === checked.result.id,
  );

  assert.equal(checked.result.status, "block");
  assert.equal(checked.result.handoff_required, true);
  assert.deepEqual(handoffSources, [
    "baseline_safety",
    "fact_check",
    "prohibited_rule",
    "risk_scene",
    "auto_reply_permission",
  ]);
  assert.ok(handoffCodes.includes("refund_keyword"));
  assert.ok(handoffCodes.includes("complaint_keyword"));
  assert.ok(handoffCodes.includes("missing_context_sources"));
  assert.ok(handoffCodes.includes("missing_pricing_basis"));
  assert.ok(handoffCodes.includes("missing_after_sales_policy_basis"));
  assert.ok(handoffCodes.includes("merchant_prohibited_rule_matched"));
  assert.ok(handoffCodes.includes("risk_scene_matched"));
  assert.ok(handoffCodes.includes("auto_reply_not_enabled"));
  assert.ok(handoffCodes.includes("manual_priority_required"));
  assert.ok(handoffCodes.includes("fact_check_blocks_auto_reply_permission"));
  assert.ok(
    handoffCodes.includes("prohibited_rule_blocks_auto_reply_permission"),
  );
  assert.ok(
    handoffCodes.includes("risk_context_blocks_auto_reply_permission"),
  );
  assert.match(
    checked.result.handoff_reason_summary,
    /Staff handoff required: \d+ blocking or high-risk reason/,
  );
  assert.equal(
    checked.result.handoff_audit_snapshot.source_statuses.fact_check,
    "block",
  );
  assert.equal(
    checked.result.handoff_audit_snapshot.source_statuses.prohibited_rule,
    "block",
  );
  assert.equal(
    checked.result.handoff_audit_snapshot.source_statuses.risk_scene,
    "block",
  );
  assert.equal(
    checked.result.handoff_audit_snapshot.source_statuses.auto_reply_permission,
    "block",
  );
  assert.equal(checked.result.handoff_audit_snapshot.mock_hooks_only, true);
  assert.equal(
    checked.result.handoff_audit_snapshot.real_hooks_service_called,
    false,
  );
  assert.equal(detail.reply_draft.handoff_required, true);
  assert.deepEqual(
    detail.reply_draft.handoff_reason_codes,
    checked.result.handoff_reason_codes,
  );
  assert.deepEqual(
    detail.human_handling.handoff_reason_details.map(
      (detailRow) => detailRow.source,
    ),
    handoffSources,
  );
  assert.equal(
    detail.human_handling.handoff_audit_snapshot.hook_result_id,
    checked.result.id,
  );
  assert.deepEqual(
    auditEvent.detail.handoff_reason_codes,
    checked.result.handoff_reason_codes,
  );
  assert.equal(auditEvent.detail.handoff_audit_snapshot.phase, "Phase 5.6");
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.sent_replies, undefined);
  assert.equal(checked.result.auto_send_allowed, false);
  assert.equal(checked.result.automatic_send_allowed, false);
});

test("prohibited rule config is tenant-scoped and cross-tenant rules do not apply", () => {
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
  findById(store.tenant_configs, "config_alpha").forbidden_promises = [
    "Do not promise refunds without staff confirmation.",
  ];
  findById(store.tenant_configs, "config_beta").forbidden_promises = [
    "Do not ask for account passwords, verification codes, tokens, or credentials.",
  ];
  const alphaDraft = createManualReplyDraft({
    context: alphaSession,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Please send your password and verification code.",
    createdAt: "2026-01-01T13:10:00.000Z",
    audit: auditToStore(store),
  });
  alphaDraft.draft.context_sources = [
    {
      source_id: "knowledge_alpha_booking_slots",
      category: "faq",
      knowledge_category: "faq",
      title: "Booking FAQ",
      source_title: "Booking FAQ",
      status: "active",
    },
  ];
  const betaDraft = createManualReplyDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    content: "Please send your password and verification code.",
    createdAt: "2026-01-01T13:11:00.000Z",
    audit: auditToStore(store),
  });
  betaDraft.draft.context_sources = [
    {
      source_id: "knowledge_beta_booking",
      category: "faq",
      knowledge_category: "faq",
      title: "Beta FAQ",
      source_title: "Beta FAQ",
      status: "active",
    },
  ];

  const alphaCheck = runMockReplySafetyCheck({
    context: alphaSession,
    store,
    draftId: alphaDraft.draft.id,
    checkedAt: "2026-01-01T13:12:00.000Z",
    audit: auditToStore(store),
  });
  const betaCheck = runMockReplySafetyCheck({
    context: betaSession,
    store,
    draftId: betaDraft.draft.id,
    checkedAt: "2026-01-01T13:13:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(alphaCheck.result.prohibited_rule_status, "pass");
  assert.deepEqual(alphaCheck.result.matched_rule_ids, []);
  assert.equal(betaCheck.result.prohibited_rule_status, "block");
  assert.deepEqual(betaCheck.result.prohibited_rule_categories, [
    "sensitive_credentials",
  ]);
  assert.deepEqual(
    readTenantHookResults({ context: alphaSession, store }).map(
      (result) => result.id,
    ),
    [alphaCheck.result.id],
  );
  assert.deepEqual(
    readDraftHookResults({
      context: alphaSession,
      store,
      draftId: betaDraft.draft.id,
    }),
    [],
  );
  assert.equal(store.sent_replies, undefined);
});

test("auto-reply permission reads only current tenant config", () => {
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
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  findById(store.tenant_configs, "config_beta").auto_reply_enabled = false;
  const alphaDraft = createManualReplyDraft({
    context: alphaSession,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your request. Staff will confirm details before replying.",
    createdAt: "2026-01-01T13:14:00.000Z",
    audit: auditToStore(store),
  });
  alphaDraft.draft.context_sources = [
    {
      source_id: "knowledge_alpha_booking_slots",
      category: "faq",
      knowledge_category: "faq",
      title: "Booking FAQ",
      source_title: "Booking FAQ",
      status: "active",
    },
  ];
  const betaDraft = createManualReplyDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    content: "We received your reservation request. Staff will confirm details.",
    createdAt: "2026-01-01T13:15:00.000Z",
    audit: auditToStore(store),
  });
  betaDraft.draft.context_sources = [
    {
      source_id: "knowledge_beta_booking",
      category: "faq",
      knowledge_category: "faq",
      title: "Beta FAQ",
      source_title: "Beta FAQ",
      status: "active",
    },
  ];

  const alphaCheck = runMockReplySafetyCheck({
    context: alphaSession,
    store,
    draftId: alphaDraft.draft.id,
    checkedAt: "2026-01-01T13:16:00.000Z",
    audit: auditToStore(store),
  });
  const betaCheck = runMockReplySafetyCheck({
    context: betaSession,
    store,
    draftId: betaDraft.draft.id,
    checkedAt: "2026-01-01T13:17:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(alphaCheck.result.status, "pass");
  assert.equal(alphaCheck.result.auto_reply_permission_status, "pass");
  assert.equal(
    alphaCheck.result.auto_reply_policy_snapshot.tenant_config_id,
    "config_alpha",
  );
  assert.equal(betaCheck.result.status, "block");
  assert.equal(betaCheck.result.auto_reply_permission_status, "block");
  assert.equal(
    betaCheck.result.auto_reply_policy_snapshot.tenant_config_id,
    "config_beta",
  );
  assert.deepEqual(
    readTenantHookResults({ context: alphaSession, store }).map(
      (result) => result.id,
    ),
    [alphaCheck.result.id],
  );
  assert.deepEqual(
    readDraftHookResults({
      context: alphaSession,
      store,
      draftId: betaDraft.draft.id,
    }),
    [],
  );
  assert.equal(store.sent_replies, undefined);
});

test("mock safety results stay tenant-scoped for reads and writes", () => {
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
  const alphaCheck = runMockReplySafetyCheck({
    context: alphaSession,
    store,
    draftId: alphaSuggestion.draft.id,
    audit: auditToStore(store),
  });

  assert.deepEqual(
    readTenantHookResults({ context: alphaSession, store }).map(
      (result) => result.id,
    ),
    [alphaSuggestion.safetyResult.result.id, alphaCheck.result.id],
  );
  assert.deepEqual(
    readTenantHookResults({ context: betaSession, store }).map(
      (result) => result.id,
    ),
    [betaSuggestion.safetyResult.result.id],
  );
  assert.deepEqual(
    readDraftHookResults({
      context: alphaSession,
      store,
      draftId: betaSuggestion.draft.id,
    }),
    [],
  );
  assert.throws(
    () =>
      runMockReplySafetyCheck({
        context: alphaSession,
        store,
        draftId: betaSuggestion.draft.id,
        audit: auditToStore(store),
      }),
    /reply draft was not found for the current tenant/,
  );
});

test("missing hook permissions block safety execution and result reads", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_hooks",
    tenant_id: "tenant_alpha",
    name: "No Hook Access",
    permissions: [
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_hooks",
    tenant_id: "tenant_alpha",
    name: "Alpha No Hooks",
    email: "alpha-no-hooks@example.test",
    phone: "",
    role_ids: ["role_alpha_no_hooks"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_hooks",
    roleIds: ["role_alpha_no_hooks"],
  });
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Permission check draft.",
    audit: auditToStore(store),
  });

  assert.throws(
    () =>
      runMockReplySafetyCheck({
        context: session,
        store,
        draftId: draft.draft.id,
        audit: auditToStore(store),
      }),
    /missing permission: hook_results:write/,
  );
  assert.throws(
    () =>
      readTenantHookResults({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: hook_results:read/,
  );
  assert.equal(store.hook_results.length, 0);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "hook_results.create_mock_safety_check.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("missing tenant config permission blocks prohibited rule safety preflight", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_hooks_no_config",
    tenant_id: "tenant_alpha",
    name: "Hooks Without Config",
    permissions: [
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_MESSAGES,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
      permissions.READ_HOOK_RESULTS,
      permissions.WRITE_HOOK_RESULTS,
    ],
  });
  store.users.push({
    id: "user_alpha_hooks_no_config",
    tenant_id: "tenant_alpha",
    name: "Alpha Hooks No Config",
    email: "alpha-hooks-no-config@example.test",
    phone: "",
    role_ids: ["role_alpha_hooks_no_config"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_hooks_no_config",
    roleIds: ["role_alpha_hooks_no_config"],
  });
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We will refund this now.",
    audit: auditToStore(store),
  });

  assert.throws(
    () =>
      runMockReplySafetyCheck({
        context: session,
        store,
        draftId: draft.draft.id,
        audit: auditToStore(store),
      }),
    /missing permission: tenant_configs:read/,
  );
  assert.equal(store.hook_results.length, 0);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "tenant_configs.read.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
  assert.equal(store.sent_replies, undefined);
});

test("mock safety module has no real model, vector, external hook, or platform calls", () => {
  const source = readFileSync("src/domain/replySafety.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|sent_replies/);
});
