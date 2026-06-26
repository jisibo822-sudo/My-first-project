import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  autoReplySwitchRequestActions,
  createAutoReplySwitchRequest,
  readTenantAutoReplySwitchPolicy,
  readTenantAutoReplySwitchRequests,
} from "../src/domain/autoReplySwitchPolicy.js";
import { createManualPriorityMark } from "../src/domain/manualPriorityMarks.js";
import { createManualReplyDraft } from "../src/domain/replyDraft.js";
import { runMockReplySafetyCheck } from "../src/domain/replySafety.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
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

const attachBookingContext = (draft) => {
  draft.context_sources = [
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
};

const createQualifiedBookingDraft = ({ store, session }) => {
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your booking request. Staff will confirm the time.",
    createdAt: "2026-01-01T15:00:00.000Z",
    audit: auditToStore(store),
  });
  draft.draft.candidate_intent = "booking";
  attachBookingContext(draft.draft);

  runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T15:01:00.000Z",
    audit: auditToStore(store),
  });

  return draft.draft;
};

test("enable switch request is recorded but effective state remains locked off", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialCounts = {
    requests: store.auto_reply_switch_requests.length,
    messages: store.messages.length,
    hookResults: store.hook_results.length,
  };
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  const draft = createQualifiedBookingDraft({ store, session });

  const result = createAutoReplySwitchRequest({
    context: session,
    store,
    requestedAction: autoReplySwitchRequestActions.REQUEST_ENABLE,
    reason: "Merchant wants to prepare low-risk automatic replies for review.",
    draftId: draft.id,
    riskAcknowledged: true,
    createdAt: "2026-01-01T15:02:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(store.auto_reply_switch_requests.length, initialCounts.requests + 1);
  assert.equal(result.request.request_status, "pending_enable_review_execution_blocked");
  assert.equal(result.request.phase_7_1_preflight_status, "qualified_but_execution_blocked");
  assert.equal(result.request.effective_auto_reply_enabled, false);
  assert.equal(result.request.automatic_send_allowed, false);
  assert.equal(result.request.real_platform_send_allowed, false);
  assert.equal(result.request.sent_replies_written, false);
  assert.equal(result.request.human_review_required, true);
  assert.equal(result.request.execution_blocked, true);
  assert.equal(result.request.tenant_config_written, false);
  assert.equal(result.request.switch_change_applied, false);
  assert.ok(
    result.request.enable_blocking_reason_codes.includes(
      "effective_state_locked_false",
    ),
  );
  assert.equal(result.policy.effective_auto_reply_enabled, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.sent_replies, undefined);
  assert.equal(findById(store.tenant_configs, "config_alpha").auto_reply_enabled, true);
});

test("switch requests are tenant-scoped and protected by read and write permissions", () => {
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

  assert.deepEqual(
    readTenantAutoReplySwitchRequests({
      context: alphaSession,
      store,
      audit: auditToStore(store),
    }).map((request) => request.id),
    ["autoswitch_alpha_keep_disabled"],
  );
  assert.deepEqual(
    readTenantAutoReplySwitchRequests({
      context: betaSession,
      store,
      audit: auditToStore(store),
    }).map((request) => request.id),
    ["autoswitch_beta_keep_disabled"],
  );

  store.roles.push({
    id: "role_alpha_no_switch",
    tenant_id: "tenant_alpha",
    name: "No Auto Reply Switch",
    permissions: [
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_HOOK_RESULTS,
      permissions.READ_TENANT_CONFIGS,
      permissions.READ_LOW_RISK_INTENT_ALLOWLISTS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_switch",
    tenant_id: "tenant_alpha",
    name: "Alpha No Switch",
    email: "alpha-no-switch@example.test",
    phone: "",
    role_ids: ["role_alpha_no_switch"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noSwitchSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_switch",
    roleIds: ["role_alpha_no_switch"],
  });

  assert.throws(
    () =>
      readTenantAutoReplySwitchRequests({
        context: noSwitchSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: auto_reply_switch_requests:read/,
  );
  assert.throws(
    () =>
      createAutoReplySwitchRequest({
        context: noSwitchSession,
        store,
        requestedAction: autoReplySwitchRequestActions.KEEP_DISABLED,
        reason: "No permission should block this.",
        audit: auditToStore(store),
      }),
    /missing permission: auto_reply_switch_requests:write/,
  );
});

test("failed Phase 7.1 preflight blocks enable request with explicit reasons", () => {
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
    content: "We will refund and compensate you now after this complaint.",
    audit: auditToStore(store),
  });
  draft.draft.candidate_intent = "booking";
  attachBookingContext(draft.draft);

  runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    audit: auditToStore(store),
  });
  const result = createAutoReplySwitchRequest({
    context: session,
    store,
    requestedAction: autoReplySwitchRequestActions.REQUEST_ENABLE,
    reason: "Try enable even though hooks block.",
    draftId: draft.draft.id,
    riskAcknowledged: false,
    audit: auditToStore(store),
  });

  assert.equal(result.request.effective_auto_reply_enabled, false);
  assert.equal(result.request.phase_7_1_preflight_status, "blocked_before_execution");
  assert.ok(
    result.request.phase_7_1_preflight_failure_reason_codes.includes(
      "phase_5_hooks_block",
    ),
  );
  assert.ok(
    result.request.enable_blocking_reason_codes.includes(
      "phase_7_1_preflight_not_qualified",
    ),
  );
  assert.ok(
    result.request.enable_blocking_reason_codes.includes(
      "risk_confirmation_required",
    ),
  );
  assert.equal(result.request.messages_written, false);
  assert.equal(result.request.platform_message_sent, false);
  assert.equal(store.sent_replies, undefined);
});

test("manual priority mark blocks switch enable request with explicit reason", () => {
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
    marks: store.manual_priority_marks.length,
  };
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  const draft = createQualifiedBookingDraft({ store, session });

  createManualPriorityMark({
    context: session,
    store,
    targetType: "conversation",
    targetId: "conversation_alpha_booking",
    reason: "Staff is already handling this booking manually.",
    level: "medium",
    source: "staff_workbench",
    audit: auditToStore(store),
  });
  const result = createAutoReplySwitchRequest({
    context: session,
    store,
    requestedAction: autoReplySwitchRequestActions.REQUEST_ENABLE,
    reason: "Try enable low-risk reply even though manual priority is active.",
    draftId: draft.id,
    riskAcknowledged: true,
    audit: auditToStore(store),
  });

  assert.equal(result.request.manual_priority_required, true);
  assert.equal(result.request.effective_auto_reply_enabled, false);
  assert.equal(result.request.automatic_send_allowed, false);
  assert.equal(result.request.real_platform_send_allowed, false);
  assert.equal(result.request.sent_replies_written, false);
  assert.equal(result.request.human_review_required, true);
  assert.equal(result.request.execution_blocked, true);
  assert.ok(
    result.request.phase_7_1_preflight_failure_reason_codes.includes(
      "manual_priority_required",
    ),
  );
  assert.ok(
    result.request.enable_blocking_reason_codes.includes(
      "manual_priority_required",
    ),
  );
  assert.equal(result.request.messages_written, false);
  assert.equal(result.request.platform_message_sent, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.manual_priority_marks.length, initialCounts.marks + 1);
  assert.equal(store.sent_replies, undefined);
});

test("workbench exposes switch policy and keeps automatic sending disabled", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const draft = createQualifiedBookingDraft({ store, session });
  createAutoReplySwitchRequest({
    context: session,
    store,
    requestedAction: autoReplySwitchRequestActions.REQUEST_ENABLE,
    reason: "Show pending switch status in workbench.",
    draftId: draft.id,
    riskAcknowledged: true,
    createdAt: "2026-01-01T15:04:00.000Z",
    audit: auditToStore(store),
  });

  const policy = readTenantAutoReplySwitchPolicy({
    context: session,
    store,
    draftId: draft.id,
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(policy.policy_status, "request_recorded_effective_state_blocked");
  assert.equal(policy.effective_auto_reply_enabled, false);
  assert.equal(detail.auto_reply_switch_policy.effective_auto_reply_enabled, false);
  assert.equal(detail.reply_draft.effective_auto_reply_enabled, false);
  assert.equal(
    detail.reply_draft.auto_reply_switch_policy_status,
    "request_recorded_effective_state_blocked",
  );
  assert.equal(detail.human_handling.effective_auto_reply_enabled, false);
  assert.equal(detail.human_handling.real_platform_send_allowed, false);
  assert.equal(detail.human_handling.sent_replies_written, false);
  assert.equal(detail.human_handling.execution_blocked, true);
});

test("auto-reply switch policy module has no network, model, queue, worker, platform, or message side effects", () => {
  const source = readFileSync("src/domain/autoReplySwitchPolicy.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|createUsageRecord/);
  assert.doesNotMatch(
    source,
    /WRITE_MESSAGES|recordsFor\(store, "sent_replies"\)|platform_request/,
  );
  assert.doesNotMatch(source, /createQueue|createWorker|delivered_at|sent_at/);
});
