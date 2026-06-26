import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createLoginSession } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readAuditSummary,
  readConversationMessages,
  readCustomerSummary,
  readProtectedWorkbenchSummary,
  readTenantCustomers,
  readTenantConversations,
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

test("protected workbench summary is tenant-scoped and writes audit events", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialAuditCount = store.audit_logs.length;

  const summary = readProtectedWorkbenchSummary({
    context: session,
    store,
    audit: (event) => appendAuditEvent(store, event),
  });

  assert.equal(summary.tenant_id, "tenant_alpha");
  assert.equal(summary.customers_count, 2);
  assert.equal(summary.conversations_count, 2);
  assert.equal(summary.messages_count, 3);
  assert.equal(summary.usage.by_type.message_received, 3);
  assert.ok(store.audit_logs.length > initialAuditCount);
  assert.ok(
    store.audit_logs.some(
      (log) => log.tenant_id === "tenant_alpha" && log.action === "usage.read",
    ),
  );
});

test("cross-tenant customers and conversations are not visible", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const customers = readTenantCustomers({ context: session, store });
  const conversations = readTenantConversations({ context: session, store });

  assert.deepEqual(
    customers.map((customer) => customer.id).sort(),
    ["customer_alpha_chen", "customer_alpha_lin"],
  );
  assert.deepEqual(
    conversations.map((conversation) => conversation.id).sort(),
    ["conversation_alpha_after_sales", "conversation_alpha_booking"],
  );
  assert.equal(
    customers.some((customer) => customer.tenant_id === "tenant_beta"),
    false,
  );
  assert.equal(
    conversations.some(
      (conversation) => conversation.id === "conversation_beta_booking",
    ),
    false,
  );
});

test("cross-tenant conversation messages remain invisible", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const ownMessages = readConversationMessages({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
  });
  const otherTenantMessages = readConversationMessages({
    context: session,
    store,
    conversationId: "conversation_beta_booking",
  });

  assert.deepEqual(
    ownMessages.map((message) => message.id),
    ["message_alpha_001", "message_alpha_002"],
  );
  assert.deepEqual(otherTenantMessages, []);
});

test("staff without usage and audit permissions cannot read protected summaries", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  assert.throws(
    () =>
      readUsageSummary({
        context: session,
        store,
        audit: (event) => appendAuditEvent(store, event),
      }),
    /missing permission: usage:read/,
  );
  assert.throws(
    () =>
      readAuditSummary({
        context: session,
        store,
        audit: (event) => appendAuditEvent(store, event),
      }),
    /missing permission: audit_logs:read/,
  );
  assert.ok(
    store.audit_logs.some(
      (log) => log.action === "usage.read.denied" && log.tenant_id === "tenant_alpha",
    ),
  );
});

test("usage summary is isolated by tenant", () => {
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

  const alphaUsage = readUsageSummary({ context: alphaSession, store });
  const betaUsage = readUsageSummary({ context: betaSession, store });

  assert.equal(alphaUsage.tenant_id, "tenant_alpha");
  assert.equal(alphaUsage.by_type.message_received, 3);
  assert.equal(alphaUsage.by_type.staff_seat, 2);
  assert.equal(betaUsage.tenant_id, "tenant_beta");
  assert.equal(betaUsage.by_type.message_received, 1);
  assert.equal(betaUsage.by_type.staff_seat, undefined);
});

test("workbench reads require an authenticated session", () => {
  const store = createMockDataStore();

  assert.throws(
    () =>
      readTenantCustomers({
        context: {
          tenant_id: "tenant_alpha",
          user_id: "user_alpha_admin",
          permissions: [],
          role_ids: [],
        },
        store,
      }),
    /authenticated session is required/,
  );
});

test("staff can read tenant-scoped workbench conversation list rows", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const rows = readWorkbenchConversationList({
    context: session,
    store,
    audit: (event) => appendAuditEvent(store, event),
  });

  assert.deepEqual(
    rows.map((row) => row.id),
    ["conversation_alpha_after_sales", "conversation_alpha_booking"],
  );
  assert.equal(rows[0].customer_nickname, "Lin");
  assert.equal(rows[0].manual_priority, true);
  assert.equal(rows[0].manual_priority_level, "high");
  assert.equal(rows[0].handling_status, "waiting_human");
  assert.equal(rows[0].last_message_preview, "I want to ask about after-sales handling.");
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.tenant_id === "tenant_alpha" && log.action === "conversations.read",
    ),
  );
});

test("cross-tenant workbench conversation detail is not visible", () => {
  const store = createMockDataStore();
  const initialBetaAuditCount = store.audit_logs.filter(
    (log) => log.tenant_id === "tenant_beta",
  ).length;
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_beta_booking",
    audit: (event) => appendAuditEvent(store, event),
  });

  assert.equal(detail, null);
  assert.equal(
    store.audit_logs.filter((log) => log.tenant_id === "tenant_beta").length,
    initialBetaAuditCount,
  );
});

test("workbench filters stay inside the current tenant", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const manualPriorityRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { manual_priority: true },
  });
  const assignedRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { assigned_user_id: "user_beta_admin" },
  });
  const mediumRiskRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { risk_level: "medium", status: "open" },
  });
  const highPriorityRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { priority: "high", manual_priority_level: "high" },
  });
  const waitingRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { handling_status: "waiting_human" },
  });
  const manualReplyRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { last_reply_mode: "manual" },
  });

  assert.deepEqual(
    manualPriorityRows.map((row) => row.id),
    ["conversation_alpha_after_sales"],
  );
  assert.deepEqual(assignedRows, []);
  assert.deepEqual(
    mediumRiskRows.map((row) => row.id),
    ["conversation_alpha_after_sales"],
  );
  assert.deepEqual(
    highPriorityRows.map((row) => row.id),
    ["conversation_alpha_after_sales"],
  );
  assert.deepEqual(
    waitingRows.map((row) => row.id),
    ["conversation_alpha_after_sales"],
  );
  assert.deepEqual(
    manualReplyRows.map((row) => row.id),
    ["conversation_alpha_booking"],
  );
  assert.equal(
    manualReplyRows.every((row) => row.tenant_id === "tenant_alpha"),
    true,
  );
});

test("workbench detail includes customer summary, messages, and human handling state", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: (event) => appendAuditEvent(store, event),
  });

  assert.equal(detail.conversation.id, "conversation_alpha_after_sales");
  assert.equal(detail.customer.id, "customer_alpha_lin");
  assert.equal(detail.customer.manual_priority, true);
  assert.deepEqual(
    detail.messages.map((message) => message.id),
    ["message_alpha_003"],
  );
  const {
    auto_reply_switch_policy: switchPolicy,
    auto_reply_audit_snapshot: auditSnapshot,
    manual_priority_sources: manualPrioritySources,
    manual_priority_reasons: manualPriorityReasons,
    ...humanHandling
  } = detail.human_handling;

  assert.equal(switchPolicy.effective_auto_reply_enabled, false);
  assert.equal(switchPolicy.automatic_send_allowed, false);
  assert.equal(switchPolicy.real_platform_send_allowed, false);
  assert.equal(switchPolicy.sent_replies_written, false);
  assert.equal(switchPolicy.execution_blocked, true);
  assert.equal(auditSnapshot, null);
  assert.deepEqual(
    manualPrioritySources.map((source) => source.id),
    [
      "manualpriority_alpha_customer_lin",
      "customer_alpha_lin_legacy_manual_priority",
    ],
  );
  assert.deepEqual(manualPriorityReasons, [
    "After-sales customer needs staff handling before any AI reply.",
    "Legacy customer manual_priority field is true.",
  ]);
  assert.deepEqual(humanHandling, {
    status: "waiting_human",
    priority: "high",
    assigned_user_id: "user_alpha_admin",
    manual_priority: true,
    manual_priority_level: "high",
    manual_priority_block_status: "manual_priority_blocks_auto_reply",
    last_reply_mode: "customer",
    ai_suggestion_status: "not_generated",
    platform_delivery_status: "not_sent",
    reply_draft_status: "none",
    review_status: "not_reviewed",
    feedback_status: "not_recorded",
    human_manual_send_status: "not_mock_sent",
    mock_sent_message_id: "",
    mock_sent_at: "",
    reviewed_by_user_id: "",
    review_decision: "",
    feedback_action: "",
    feedback_reason: "",
    feedback_original_ai_text: "",
    feedback_human_final_text: "",
    feedback_diff_summary: "",
    feedback_mock_manual_message_id: "",
    hooks_check_status: "not_checked",
    safety_risk_level: "not_checked",
    safety_status: "not_checked",
    block_reasons: [],
    risk_reasons: [],
    risk_categories: [],
    basis_context_source_ids: [],
    fact_check_status: "not_checked",
    fact_check_reasons: [],
    fact_risk_categories: [],
    unsupported_claims: [],
    conflicting_claims: [],
    missing_basis_reasons: [],
    fact_basis_context_source_ids: [],
    prohibited_rule_status: "not_checked",
    prohibited_rule_reasons: [],
    matched_prohibited_rules: [],
    matched_rule_ids: [],
    prohibited_rule_categories: [],
    risk_scene_status: "not_checked",
    risk_scene_level: "not_checked",
    risk_scene_reasons: [],
    matched_risk_scenes: [],
    risk_scene_categories: [],
    risk_scene_basis: null,
    auto_reply_permission_status: "not_checked",
    auto_reply_permission_reasons: [],
    auto_reply_permission_sources: [],
    auto_reply_policy_snapshot: null,
    manual_priority_required: true,
    permission_checked_at: "",
    mock_permission_checked_at: "",
    human_review_prompt:
      "Risk scenes, missing factual basis, conflicting claims, merchant prohibited rules, auto-reply permission blocks, refund, complaint, bad-review, amount-dispute, account-security, off-platform, and high-emotion contexts cannot be sent automatically in Phase 5.6; staff must confirm the reply before any customer-facing use. Phase 7 is required before any automatic sending.",
    handoff_required: true,
    handoff_reason_summary:
      "Staff review remains required; no Phase 5.6 handoff summary has been recorded yet.",
    handoff_reason_codes: [],
    handoff_reason_count: 0,
    handoff_reason_details: [],
    handoff_basis_context_source_ids: [],
    handoff_audit_snapshot: null,
    handoff_recorded_at: "",
    mock_handoff_recorded_at: "",
    requires_human_review: true,
    auto_send_allowed: false,
    automatic_send_allowed: false,
    auto_reply_preflight: null,
    auto_reply_preflight_status: "not_checked",
    auto_reply_preflight_failure_reasons: [],
    auto_reply_preflight_failure_reason_codes: [],
    auto_reply_preflight_intent_in_allowlist: false,
    auto_reply_switch_policy_status:
      "request_recorded_effective_state_blocked",
    auto_reply_switch_latest_request_id: "autoswitch_alpha_keep_disabled",
    auto_reply_switch_enable_blocking_reason_codes: [
      "phase_7_2_pending_review_only",
      "effective_state_locked_false",
      "phase_7_1_preflight_missing",
    ],
    auto_reply_audit_snapshot_status: "not_checked",
    auto_reply_audit_blocking_reason_codes: [],
    effective_auto_reply_enabled: false,
    real_platform_send_allowed: false,
    sent_replies_written: false,
    delivered_or_sent: false,
    queue_created: false,
    worker_created: false,
    execution_blocked: true,
  });
});

test("workbench detail exposes message source labels without AI behavior", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: (event) => appendAuditEvent(store, event),
  });
  const customerMessage = detail.messages.find(
    (message) => message.id === "message_alpha_001",
  );
  const staffReply = detail.messages.find(
    (message) => message.id === "message_alpha_002",
  );

  assert.equal(customerMessage.origin_label, "Customer message");
  assert.equal(customerMessage.display_sender, "Chen");
  assert.equal(customerMessage.delivery_label, "Inbound mock WeCom customer message");
  assert.equal(customerMessage.sent_by_ai, false);
  assert.equal(customerMessage.sender_type, "customer");
  assert.equal(customerMessage.message_type, "text");
  assert.equal(customerMessage.created_at, "2026-01-01T08:00:00.000Z");

  assert.equal(staffReply.origin_label, "Staff manual reply");
  assert.equal(staffReply.display_sender, "user_alpha_staff");
  assert.equal(staffReply.delivery_label, "Manual mock reply; not sent to platform");
  assert.equal(staffReply.sent_by_ai, false);
  assert.equal(staffReply.sent_by_user_id, "user_alpha_staff");
  assert.equal(staffReply.ai_generation_status, "not_generated");
  assert.equal(staffReply.platform_delivery_status, "not_sent");
  assert.equal(staffReply.future_ai_reserved, true);
  assert.equal(staffReply.future_auto_send_reserved, true);
  assert.equal(detail.conversation.last_reply_mode, "manual");
  assert.equal(detail.human_handling.ai_suggestion_status, "not_generated");
  assert.equal(detail.human_handling.platform_delivery_status, "not_sent");
  assert.equal(detail.human_handling.reply_draft_status, "none");
  assert.equal(store.ai_suggestions, undefined);
  assert.equal(store.sent_replies, undefined);
});

test("workbench queue filters do not introduce AI generation or delivery boundaries", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const waitingRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { handling_status: "waiting_human", last_reply_mode: "customer" },
  });
  const manuallyRepliedRows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { handling_status: "staff_replied", last_reply_mode: "manual" },
  });

  assert.deepEqual(
    waitingRows.map((row) => row.id),
    ["conversation_alpha_after_sales"],
  );
  assert.deepEqual(
    manuallyRepliedRows.map((row) => row.id),
    ["conversation_alpha_booking"],
  );
  assert.equal(manuallyRepliedRows[0].ai_suggestion_status, "not_generated");
  assert.equal(manuallyRepliedRows[0].platform_delivery_status, "not_sent");
  assert.equal(store.sent_replies, undefined);
  assert.equal(store.ai_suggestions, undefined);
  assert.equal(store.hook_results.length, 0);

  const source = readFileSync("src/domain/mockDataStore.js", "utf8");
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /ModelProvider|generateReply|generateAi|runHooks|sendMessage/);
});

test("customer summary respects tenant visibility", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  assert.equal(
    readCustomerSummary({
      context: session,
      store,
      customerId: "customer_beta_wu",
    }),
    null,
  );
});

test("missing message permission blocks workbench detail reads and writes denial audit", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_customer_reader",
    tenant_id: "tenant_alpha",
    name: "Customer Reader",
    permissions: [
      "customers:read",
      "conversations:read",
      "reply_drafts:read",
      "reply_drafts:write",
    ],
  });
  store.users.push({
    id: "user_alpha_reader",
    tenant_id: "tenant_alpha",
    name: "Alpha Reader",
    email: "alpha-reader@example.test",
    phone: "",
    role_ids: ["role_alpha_customer_reader"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_reader",
    roleIds: ["role_alpha_customer_reader"],
  });

  assert.throws(
    () =>
      readWorkbenchConversationDetail({
        context: session,
        store,
        conversationId: "conversation_alpha_booking",
        audit: (event) => appendAuditEvent(store, event),
      }),
    /missing permission: messages:read/,
  );
  assert.ok(
    store.audit_logs.some(
      (log) => log.action === "messages.read.denied" && log.tenant_id === "tenant_alpha",
    ),
  );
});
