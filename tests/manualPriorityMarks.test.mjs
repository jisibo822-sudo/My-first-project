import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createManualPriorityMark,
  readActiveManualPriorityMarksForContext,
  readTenantManualPriorityMarks,
} from "../src/domain/manualPriorityMarks.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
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

test("manual priority marks are tenant-scoped read models with no send side effects", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });
  const initialCounts = {
    marks: store.manual_priority_marks.length,
    messages: store.messages.length,
    hookResults: store.hook_results.length,
  };

  const mark = createManualPriorityMark({
    context: alphaSession,
    store,
    targetType: "conversation",
    targetId: "conversation_alpha_booking",
    reason: "Customer asked for staff-only handling today.",
    level: "high",
    source: "staff_workbench",
    createdAt: "2026-01-01T16:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(store.manual_priority_marks.length, initialCounts.marks + 1);
  assert.equal(mark.tenant_id, "tenant_alpha");
  assert.equal(mark.target_type, "conversation");
  assert.equal(mark.manual_priority_required, true);
  assert.equal(mark.automatic_send_allowed, false);
  assert.equal(mark.real_platform_send_allowed, false);
  assert.equal(mark.sent_replies_written, false);
  assert.equal(mark.human_review_required, true);
  assert.equal(mark.execution_blocked, true);
  assert.equal(mark.messages_written, false);
  assert.equal(mark.platform_message_sent, false);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.hook_results.length, initialCounts.hookResults);
  assert.equal(store.sent_replies, undefined);

  assert.ok(
    readTenantManualPriorityMarks({
      context: alphaSession,
      store,
      audit: auditToStore(store),
    }).some((record) => record.id === mark.id),
  );
  assert.equal(
    readTenantManualPriorityMarks({
      context: betaSession,
      store,
      audit: auditToStore(store),
    }).some((record) => record.id === mark.id),
    false,
  );
  assert.throws(
    () =>
      createManualPriorityMark({
        context: betaSession,
        store,
        targetType: "conversation",
        targetId: "conversation_alpha_booking",
        reason: "Cross tenant should fail.",
        audit: auditToStore(store),
      }),
    /manual priority target was not found for the current tenant/,
  );
});

test("manual priority mark permissions are enforced for read and write", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_manual_priority",
    tenant_id: "tenant_alpha",
    name: "No Manual Priority Marks",
    permissions: [
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_MESSAGES,
    ],
  });
  store.users.push({
    id: "user_alpha_no_manual_priority",
    tenant_id: "tenant_alpha",
    name: "Alpha No Manual Priority",
    email: "alpha-no-manual-priority@example.test",
    phone: "",
    role_ids: ["role_alpha_no_manual_priority"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_manual_priority",
    roleIds: ["role_alpha_no_manual_priority"],
  });

  assert.throws(
    () =>
      readTenantManualPriorityMarks({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: manual_priority_marks:read/,
  );
  assert.throws(
    () =>
      createManualPriorityMark({
        context: session,
        store,
        targetType: "customer",
        targetId: "customer_alpha_chen",
        reason: "No permission.",
        audit: auditToStore(store),
      }),
    /missing permission: manual_priority_marks:write/,
  );
});

test("workbench exposes manual priority source, reason, level, and blocking status", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const mark = createManualPriorityMark({
    context: session,
    store,
    targetType: "conversation",
    targetId: "conversation_alpha_booking",
    reason: "Staff promised to call back before any AI suggestion is used.",
    level: "medium",
    source: "staff_workbench",
    audit: auditToStore(store),
  });
  const rows = readWorkbenchConversationList({
    context: session,
    store,
    filters: { manual_priority: true },
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.ok(rows.map((row) => row.id).includes("conversation_alpha_booking"));
  assert.equal(detail.human_handling.manual_priority_required, true);
  assert.equal(
    detail.human_handling.manual_priority_block_status,
    "manual_priority_blocks_auto_reply",
  );
  assert.ok(
    detail.human_handling.manual_priority_sources.some(
      (source) => source.id === mark.id,
    ),
  );
  assert.ok(
    detail.human_handling.manual_priority_reasons.includes(
      "Staff promised to call back before any AI suggestion is used.",
    ),
  );
  assert.equal(detail.human_handling.automatic_send_allowed, false);
  assert.equal(detail.human_handling.real_platform_send_allowed, false);
  assert.equal(detail.human_handling.sent_replies_written, false);
  assert.equal(detail.human_handling.execution_blocked, true);
});

test("active manual priority lookup only returns the current tenant context", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const marks = readActiveManualPriorityMarksForContext({
    context: alphaSession,
    store,
    customerId: "customer_alpha_lin",
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.deepEqual(
    marks.map((mark) => mark.id),
    ["manualpriority_alpha_customer_lin"],
  );
  assert.equal(marks[0].automatic_send_allowed, false);
  assert.equal(marks[0].real_platform_send_allowed, false);
});

test("manual priority marks module has no network, model, queue, worker, platform, or message side effects", () => {
  const source = readFileSync("src/domain/manualPriorityMarks.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|createUsageRecord/);
  assert.doesNotMatch(source, /WRITE_MESSAGES|recordsFor\(store, "sent_replies"\)/);
  assert.doesNotMatch(source, /createQueue|createWorker|delivered_at|sent_at/);
});
