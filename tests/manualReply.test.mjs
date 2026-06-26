import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockManualReply } from "../src/domain/manualReply.js";
import { createLoginSession } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readConversationMessages,
  readUsageSummary,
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

test("mock manual reply writes a staff message and updates the conversation", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const result = createMockManualReply({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "I can help confirm the booking time for you.",
    sentAt: "2026-01-01T10:35:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(result.tenant_id, "tenant_alpha");
  assert.equal(result.message.sender_type, "staff");
  assert.equal(result.message.sender_id, "user_alpha_staff");
  assert.equal(result.message.sent_by_ai, false);
  assert.equal(result.message.sent_by_user_id, "user_alpha_staff");
  assert.equal(result.message.raw_payload.source, "mock_workbench_manual_reply");
  assert.equal(result.conversation.last_message_preview, result.message.content);
  assert.equal(result.conversation.last_message_at, result.message.created_at);
  assert.equal(result.conversation.handling_status, "staff_replied");

  const messages = readConversationMessages({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
  });

  assert.equal(messages.at(-1).id, result.message.id);
});

test("cross-tenant conversation cannot receive a mock manual reply", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const initialCounts = {
    messages: store.messages.length,
    usageRecords: store.usage_records.length,
  };

  assert.throws(
    () =>
      createMockManualReply({
        context: session,
        store,
        conversationId: "conversation_beta_booking",
        content: "This should not cross tenants.",
        audit: auditToStore(store),
      }),
    /conversation was not found for the current tenant/,
  );
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.usage_records.length, initialCounts.usageRecords);
  assert.equal(
    store.audit_logs.some(
      (log) =>
        log.tenant_id === "tenant_beta" &&
        log.action === "messages.manual_reply_created",
    ),
    false,
  );
});

test("workbench detail reads staff manual reply without AI markings", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const result = createMockManualReply({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    content: "I have received this and will handle it manually.",
    sentAt: "2026-01-01T10:45:00.000Z",
    audit: auditToStore(store),
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  const reply = detail.messages.find((message) => message.id === result.message.id);

  assert.equal(reply.sender_type, "staff");
  assert.equal(reply.origin_label, "Staff manual reply");
  assert.equal(reply.delivery_label, "Manual mock reply; not sent to platform");
  assert.equal(reply.sent_by_ai, false);
  assert.equal(reply.sent_by_user_id, "user_alpha_staff");
  assert.equal(reply.ai_generation_status, "not_generated");
  assert.equal(reply.platform_delivery_status, "not_sent");
  assert.equal(detail.conversation.last_message_preview, reply.content);
  assert.equal(detail.conversation.last_reply_mode, "manual");
});

test("mock manual reply records tenant-bound audit and usage", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockManualReply({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    content: "We will check the after-sales details manually.",
    sentAt: "2026-01-01T10:50:00.000Z",
    audit: auditToStore(store),
  });

  const usage = readUsageSummary({ context: session, store });

  assert.equal(result.usageRecord.tenant_id, "tenant_alpha");
  assert.equal(usage.by_type.message_sent_manual_mock, 1);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.tenant_id === "tenant_alpha" &&
        log.user_id === "user_alpha_admin" &&
        log.action === "messages.manual_reply_created" &&
        log.resource_id === result.message.id,
    ),
  );
});

test("mock manual reply does not generate AI, send platform messages, or run Hooks", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = createMockManualReply({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Manual mock reply only.",
    audit: auditToStore(store),
  });

  assert.equal(result.ai_reply_generated, false);
  assert.equal(result.platform_message_sent, false);
  assert.equal(result.delivery_boundary_reserved, true);
  assert.equal(result.hooks_run, false);
  assert.equal(store.sent_replies, undefined);
  assert.equal(store.ai_suggestions, undefined);
  assert.equal(store.hook_results.length, 0);

  const source = readFileSync("src/domain/manualReply.js", "utf8");
  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /generateReply|generateAi|runHooks/);
});
