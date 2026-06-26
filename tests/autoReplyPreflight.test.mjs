import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  readAutomaticReplyPreflightForDraft,
  readTenantLowRiskIntentAllowlists,
} from "../src/domain/autoReplyPreflight.js";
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

test("low-risk allowlist hit remains read-only and cannot send automatically", () => {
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
    content: "We received your booking request. Staff will confirm the time.",
    createdAt: "2026-01-01T14:00:00.000Z",
    audit: auditToStore(store),
  });
  draft.draft.candidate_intent = "booking";
  attachBookingContext(draft.draft);

  const safety = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T14:01:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readAutomaticReplyPreflightForDraft({
    context: session,
    store,
    draftId: draft.draft.id,
    checkedAt: "2026-01-01T14:02:00.000Z",
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(safety.result.status, "pass");
  assert.equal(preflight.preflight_status, "qualified_but_execution_blocked");
  assert.equal(preflight.intent_in_low_risk_allowlist, true);
  assert.equal(preflight.phase_4_fact_basis_available, true);
  assert.equal(preflight.phase_5_hooks_passed, true);
  assert.equal(preflight.tenant_auto_reply_enabled, true);
  assert.deepEqual(preflight.failure_reason_codes, [
    "phase_7_1_read_only_execution_gate",
  ]);
  assert.equal(preflight.automatic_send_allowed, false);
  assert.equal(preflight.real_platform_send_allowed, false);
  assert.equal(preflight.sent_replies_written, false);
  assert.equal(preflight.human_review_required, true);
  assert.equal(preflight.execution_blocked, true);
  assert.equal(preflight.platform_message_sent, false);
  assert.equal(preflight.messages_written, false);
  assert.equal(preflight.queue_created, false);
  assert.equal(preflight.worker_created, false);
  assert.equal(preflight.real_model_network_called, false);
  assert.equal(preflight.vector_store_used, false);
  assert.equal(preflight.training_used, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.sent_replies, undefined);
  assert.equal(
    detail.reply_draft.auto_reply_preflight_status,
    "qualified_but_execution_blocked",
  );
  assert.equal(detail.reply_draft.real_platform_send_allowed, false);
  assert.equal(detail.reply_draft.sent_replies_written, false);
  assert.equal(detail.reply_draft.execution_blocked, true);
  assert.equal(
    detail.human_handling.auto_reply_preflight_status,
    "qualified_but_execution_blocked",
  );
  assert.equal(detail.human_handling.real_platform_send_allowed, false);
});

test("low-risk allowlists are tenant-scoped and protected by read permission", () => {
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
  const alphaDraft = createManualReplyDraft({
    context: alphaSession,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your booking request. Staff will confirm the time.",
    audit: auditToStore(store),
  });
  alphaDraft.draft.candidate_intent = "booking";
  attachBookingContext(alphaDraft.draft);

  runMockReplySafetyCheck({
    context: alphaSession,
    store,
    draftId: alphaDraft.draft.id,
    audit: auditToStore(store),
  });

  assert.deepEqual(
    readTenantLowRiskIntentAllowlists({
      context: alphaSession,
      store,
      audit: auditToStore(store),
    }).map((allowlist) => allowlist.id),
    ["allowlist_alpha_low_risk_intents"],
  );
  assert.deepEqual(
    readTenantLowRiskIntentAllowlists({
      context: betaSession,
      store,
      audit: auditToStore(store),
    }).map((allowlist) => allowlist.id),
    ["allowlist_beta_low_risk_intents"],
  );
  assert.throws(
    () =>
      readAutomaticReplyPreflightForDraft({
        context: betaSession,
        store,
        draftId: alphaDraft.draft.id,
        audit: auditToStore(store),
      }),
    /reply draft was not found for the current tenant/,
  );

  store.roles.push({
    id: "role_alpha_no_allowlist",
    tenant_id: "tenant_alpha",
    name: "No Low Risk Allowlist Read",
    permissions: [
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_HOOK_RESULTS,
      permissions.READ_TENANT_CONFIGS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_allowlist",
    tenant_id: "tenant_alpha",
    name: "Alpha No Allowlist",
    email: "alpha-no-allowlist@example.test",
    phone: "",
    role_ids: ["role_alpha_no_allowlist"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noAllowlistSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_allowlist",
    roleIds: ["role_alpha_no_allowlist"],
  });

  assert.throws(
    () =>
      readTenantLowRiskIntentAllowlists({
        context: noAllowlistSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: low_risk_intent_allowlists:read/,
  );
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "low_risk_intent_allowlists.read.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("missing Phase 4 fact basis cannot pass preflight", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your booking request.",
    audit: auditToStore(store),
  });
  draft.draft.candidate_intent = "booking";

  runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    audit: auditToStore(store),
  });
  const preflight = readAutomaticReplyPreflightForDraft({
    context: session,
    store,
    draftId: draft.draft.id,
    audit: auditToStore(store),
  });

  assert.equal(preflight.preflight_status, "blocked_before_execution");
  assert.equal(preflight.phase_4_fact_basis_available, false);
  assert.ok(preflight.failure_reason_codes.includes("phase_5_hooks_block"));
  assert.ok(preflight.failure_reason_codes.includes("phase_4_fact_basis_missing"));
  assert.equal(preflight.automatic_send_allowed, false);
  assert.equal(store.sent_replies, undefined);
});

test("Phase 5 Hooks block takes priority over allowlist match", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content:
      "We will refund and compensate you now after this complaint and bad review.",
    audit: auditToStore(store),
  });
  draft.draft.candidate_intent = "booking";
  attachBookingContext(draft.draft);

  const safety = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    audit: auditToStore(store),
  });
  const preflight = readAutomaticReplyPreflightForDraft({
    context: session,
    store,
    draftId: draft.draft.id,
    audit: auditToStore(store),
  });

  assert.equal(safety.result.status, "block");
  assert.equal(preflight.intent_in_low_risk_allowlist, true);
  assert.equal(preflight.phase_5_hooks_status, "block");
  assert.deepEqual(preflight.failure_reason_codes.slice(0, 2), [
    "phase_5_hooks_block",
    "high_risk_or_prohibited_scene",
  ]);
  assert.equal(preflight.preflight_status, "blocked_before_execution");
  assert.equal(preflight.human_review_required, true);
  assert.equal(preflight.real_platform_send_allowed, false);
});

test("manual priority mark blocks low-risk allowlist hit with clear failure reason", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const initialCounts = {
    messages: store.messages.length,
    hookResults: store.hook_results.length,
    marks: store.manual_priority_marks.length,
  };
  findById(store.tenant_configs, "config_alpha").auto_reply_enabled = true;
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "We received your booking request. Staff will confirm the time.",
    audit: auditToStore(store),
  });
  draft.draft.candidate_intent = "booking";
  attachBookingContext(draft.draft);

  createManualPriorityMark({
    context: session,
    store,
    targetType: "conversation",
    targetId: "conversation_alpha_booking",
    reason: "Customer is waiting for a staff callback.",
    level: "high",
    source: "staff_workbench",
    audit: auditToStore(store),
  });
  runMockReplySafetyCheck({
    context: session,
    store,
    draftId: draft.draft.id,
    audit: auditToStore(store),
  });
  const preflight = readAutomaticReplyPreflightForDraft({
    context: session,
    store,
    draftId: draft.draft.id,
    audit: auditToStore(store),
  });

  assert.equal(preflight.intent_in_low_risk_allowlist, true);
  assert.equal(preflight.phase_4_fact_basis_available, true);
  assert.equal(preflight.phase_5_hooks_passed, true);
  assert.equal(preflight.manual_priority_required, true);
  assert.equal(preflight.preflight_status, "blocked_before_execution");
  assert.ok(preflight.failure_reason_codes.includes("manual_priority_required"));
  assert.deepEqual(preflight.manual_priority_mark_reasons, [
    "Customer is waiting for a staff callback.",
  ]);
  assert.deepEqual(preflight.manual_priority_mark_levels, ["high"]);
  assert.equal(preflight.automatic_send_allowed, false);
  assert.equal(preflight.real_platform_send_allowed, false);
  assert.equal(preflight.sent_replies_written, false);
  assert.equal(preflight.human_review_required, true);
  assert.equal(preflight.execution_blocked, true);
  assert.equal(preflight.messages_written, false);
  assert.equal(preflight.platform_message_sent, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults + 1);
  assert.equal(store.manual_priority_marks.length, initialCounts.marks + 1);
  assert.equal(store.sent_replies, undefined);
});

test("auto-reply preflight module has no network, model, queue, worker, or platform side effects", () => {
  const source = readFileSync("src/domain/autoReplyPreflight.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|createUsageRecord/);
  assert.doesNotMatch(
    source,
    /recordsFor\(store, .*?\)\.push|store\.[a-z_]+\.push|WRITE_MESSAGES|WRITE_HOOK_RESULTS/,
  );
});
