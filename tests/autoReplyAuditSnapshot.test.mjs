import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { readAutoReplyAuditSnapshotForDraft } from "../src/domain/autoReplyAuditSnapshot.js";
import {
  autoReplySwitchRequestActions,
  createAutoReplySwitchRequest,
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

const createLowRiskBookingDraft = ({ store, session }) => {
  const result = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your booking request. Staff will confirm the time.",
    createdAt: "2026-01-01T17:00:00.000Z",
    audit: auditToStore(store),
  });
  result.draft.candidate_intent = "booking";
  attachBookingContext(result.draft);

  runMockReplySafetyCheck({
    context: session,
    store,
    draftId: result.draft.id,
    checkedAt: "2026-01-01T17:01:00.000Z",
    audit: auditToStore(store),
  });

  return result.draft;
};

test("low-risk allowlist hit creates an audit snapshot that still cannot send", () => {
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
    switchRequests: store.auto_reply_switch_requests.length,
  };
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  const draft = createLowRiskBookingDraft({ store, session });
  createAutoReplySwitchRequest({
    context: session,
    store,
    requestedAction: autoReplySwitchRequestActions.REQUEST_ENABLE,
    reason: "Prepare audit snapshot display for low-risk candidate.",
    draftId: draft.id,
    riskAcknowledged: true,
    createdAt: "2026-01-01T17:02:00.000Z",
    audit: auditToStore(store),
  });

  const snapshot = readAutoReplyAuditSnapshotForDraft({
    context: session,
    store,
    draftId: draft.id,
    capturedAt: "2026-01-01T17:03:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(snapshot.phase, "Phase 7.4");
  assert.equal(snapshot.snapshot_status, "execution_blocked_not_sent");
  assert.equal(snapshot.low_risk_allowlist.intent_in_low_risk_allowlist, true);
  assert.equal(snapshot.low_risk_allowlist.low_risk_hit_but_still_not_send, true);
  assert.equal(snapshot.hooks_state.status, "pass");
  assert.equal(snapshot.fact_basis_state.phase_4_fact_basis_available, true);
  assert.equal(snapshot.switch_state.effective_auto_reply_enabled, false);
  assert.ok(
    snapshot.blocking_reason_codes.includes("phase_7_4_audit_snapshot_only"),
  );
  assert.ok(
    snapshot.blocking_reason_codes.includes("effective_state_locked_false"),
  );
  assert.equal(snapshot.automatic_send_allowed, false);
  assert.equal(snapshot.real_platform_send_allowed, false);
  assert.equal(snapshot.sent_replies_written, false);
  assert.equal(snapshot.platform_delivery_status, "not_sent");
  assert.equal(snapshot.delivered_or_sent, false);
  assert.equal(snapshot.queue_created, false);
  assert.equal(snapshot.worker_created, false);
  assert.equal(snapshot.execution_blocked, true);
  assert.equal(snapshot.human_review_required, true);
  assert.equal(snapshot.messages_written, false);
  assert.equal(snapshot.platform_message_sent, false);
  assert.equal(snapshot.external_hooks_called, false);
  assert.equal(snapshot.real_model_network_called, false);
  assert.equal(snapshot.vector_store_used, false);
  assert.equal(snapshot.training_used, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.auto_reply_switch_requests.length, initialCounts.switchRequests + 1);
  assert.equal(store.sent_replies, undefined);
});

test("audit snapshots are tenant-scoped and protected by read permission", () => {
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
  const draft = createLowRiskBookingDraft({ store, session: alphaSession });

  assert.equal(
    readAutoReplyAuditSnapshotForDraft({
      context: alphaSession,
      store,
      draftId: draft.id,
      audit: auditToStore(store),
    }).tenant_id,
    "tenant_alpha",
  );
  assert.throws(
    () =>
      readAutoReplyAuditSnapshotForDraft({
        context: betaSession,
        store,
        draftId: draft.id,
        audit: auditToStore(store),
      }),
    /reply draft was not found for the current tenant/,
  );

  store.roles.push({
    id: "role_alpha_no_audit_snapshot",
    tenant_id: "tenant_alpha",
    name: "No Auto Reply Audit Snapshot",
    permissions: [
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_HOOK_RESULTS,
      permissions.READ_TENANT_CONFIGS,
      permissions.READ_LOW_RISK_INTENT_ALLOWLISTS,
      permissions.READ_AUTO_REPLY_SWITCH_REQUESTS,
      permissions.READ_MANUAL_PRIORITY_MARKS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_audit_snapshot",
    tenant_id: "tenant_alpha",
    name: "Alpha No Audit Snapshot",
    email: "alpha-no-audit-snapshot@example.test",
    phone: "",
    role_ids: ["role_alpha_no_audit_snapshot"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noAuditSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_audit_snapshot",
    roleIds: ["role_alpha_no_audit_snapshot"],
  });

  assert.throws(
    () =>
      readAutoReplyAuditSnapshotForDraft({
        context: noAuditSession,
        store,
        draftId: draft.id,
        audit: auditToStore(store),
      }),
    /missing permission: auto_reply_audit_snapshots:read/,
  );
});

test("manual priority, pending switch review, hooks block, and missing facts enter blocking reasons", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const initialCounts = {
    messages: store.messages.length,
    marks: store.manual_priority_marks.length,
  };
  const result = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We will refund and compensate you now after this complaint.",
    createdAt: "2026-01-01T18:00:00.000Z",
    audit: auditToStore(store),
  });
  result.draft.candidate_intent = "booking";

  createManualPriorityMark({
    context: session,
    store,
    targetType: "conversation",
    targetId: "conversation_alpha_booking",
    reason: "Staff is handling this complaint manually.",
    level: "high",
    source: "staff_workbench",
    audit: auditToStore(store),
  });
  runMockReplySafetyCheck({
    context: session,
    store,
    draftId: result.draft.id,
    checkedAt: "2026-01-01T18:01:00.000Z",
    audit: auditToStore(store),
  });

  const snapshot = readAutoReplyAuditSnapshotForDraft({
    context: session,
    store,
    draftId: result.draft.id,
    capturedAt: "2026-01-01T18:02:00.000Z",
    audit: auditToStore(store),
  });

  assert.ok(snapshot.blocking_reason_codes.includes("manual_priority_required"));
  assert.ok(snapshot.blocking_reason_codes.includes("phase_5_hooks_block"));
  assert.ok(
    snapshot.blocking_reason_codes.includes(
      "phase_4_fact_basis_missing_or_failed",
    ),
  );
  assert.ok(
    snapshot.blocking_reason_codes.includes("phase_7_4_audit_snapshot_only"),
  );
  assert.equal(snapshot.manual_priority_state.manual_priority_required, true);
  assert.equal(snapshot.hooks_state.status, "block");
  assert.equal(snapshot.fact_basis_state.phase_4_fact_basis_available, false);
  assert.equal(snapshot.automatic_send_allowed, false);
  assert.equal(snapshot.real_platform_send_allowed, false);
  assert.equal(snapshot.sent_replies_written, false);
  assert.equal(snapshot.platform_delivery_status, "not_sent");
  assert.equal(snapshot.delivered_or_sent, false);
  assert.equal(snapshot.queue_created, false);
  assert.equal(snapshot.worker_created, false);
  assert.equal(snapshot.human_review_required, true);
  assert.equal(snapshot.execution_blocked, true);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.manual_priority_marks.length, initialCounts.marks + 1);
  assert.equal(store.sent_replies, undefined);
});

test("workbench exposes auto-reply audit snapshot without enabling send controls", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const draft = createLowRiskBookingDraft({ store, session });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(detail.auto_reply_audit_snapshot.draft_id, draft.id);
  assert.equal(
    detail.human_handling.auto_reply_audit_snapshot_status,
    "execution_blocked_not_sent",
  );
  assert.ok(
    detail.human_handling.auto_reply_audit_blocking_reason_codes.includes(
      "phase_7_4_audit_snapshot_only",
    ),
  );
  assert.equal(detail.human_handling.automatic_send_allowed, false);
  assert.equal(detail.human_handling.real_platform_send_allowed, false);
  assert.equal(detail.human_handling.sent_replies_written, false);
  assert.equal(detail.human_handling.delivered_or_sent, false);
  assert.equal(detail.human_handling.queue_created, false);
  assert.equal(detail.human_handling.worker_created, false);
  assert.equal(detail.human_handling.execution_blocked, true);
  assert.equal(store.sent_replies, undefined);
});

test("auto-reply audit snapshot module has no network, model, queue, worker, platform, or write side effects", () => {
  const source = readFileSync("src/domain/autoReplyAuditSnapshot.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|createUsageRecord/);
  assert.doesNotMatch(
    source,
    /WRITE_MESSAGES|WRITE_HOOK_RESULTS|recordsFor\(store, .*?\)\.push|store\.[a-z_]+\.push/,
  );
  assert.doesNotMatch(source, /createQueue|createWorker|delivered_at|sent_at/);
});
