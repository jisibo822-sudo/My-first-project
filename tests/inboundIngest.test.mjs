import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { transformWeComMockInboundEvent } from "../src/adapters/wecomMockAdapter.js";
import { ingestMockInboundMessage } from "../src/domain/inboundMessageIngest.js";
import { createLoginSession } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readConversationMessages,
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

const createWeComTextPayload = ({
  toUserName = "corp_alpha_mock",
  fromUserName = "external_alpha_chen",
  createTime = "2026-01-01T10:30:00.000Z",
  content = "Can I book a service this afternoon?",
  msgId = "wecom_msg_alpha_ingest_001",
} = {}) => ({
  ToUserName: toUserName,
  FromUserName: fromUserName,
  CreateTime: createTime,
  MsgType: "text",
  Content: content,
  MsgId: msgId,
});

const receiveAndIngest = ({ store, session, channelId, rawPayload }) => {
  const audit = auditToStore(store);
  const internalMessage = transformWeComMockInboundEvent({
    context: session,
    store,
    channelId,
    rawPayload,
    audit,
  });

  return ingestMockInboundMessage({
    context: session,
    store,
    internalMessage,
    audit,
  });
};

test("mock WeCom inbound message enters tenant messages and usage log", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialMessageCount = store.messages.length;

  const result = receiveAndIngest({
    store,
    session,
    channelId: "channel_alpha_wecom",
    rawPayload: createWeComTextPayload(),
  });

  assert.equal(store.messages.length, initialMessageCount + 1);
  assert.equal(result.message.tenant_id, "tenant_alpha");
  assert.equal(result.message.customer_id, "customer_alpha_chen");
  assert.equal(result.message.sender_type, "customer");
  assert.equal(result.message.content, "Can I book a service this afternoon?");
  assert.equal(result.message.sent_by_ai, false);
  assert.equal(result.message.sent_by_user_id, "");
  assert.deepEqual(result.message.raw_payload, createWeComTextPayload());
  assert.notEqual(result.message.raw_payload, createWeComTextPayload());

  const messages = readConversationMessages({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
  });

  assert.equal(messages.at(-1).id, result.message.id);
  assert.equal(result.conversation.last_message_preview, result.message.content);
  assert.equal(result.conversation.last_message_at, result.message.created_at);

  const usage = readUsageSummary({ context: session, store });
  assert.equal(usage.by_type.message_received, 4);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.tenant_id === "tenant_alpha" &&
        log.action === "messages.ingest_mock_inbound" &&
        log.resource_id === result.message.id,
    ),
  );
});

test("new inbound customer creates tenant-bound customer and conversation", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = receiveAndIngest({
    store,
    session,
    channelId: "channel_alpha_wecom",
    rawPayload: createWeComTextPayload({
      fromUserName: "external_alpha_new_customer",
      createTime: "2026-01-01T11:00:00.000Z",
      content: "Hello, I want to ask about today's service.",
      msgId: "wecom_msg_alpha_ingest_002",
    }),
  });

  assert.equal(result.customer.tenant_id, "tenant_alpha");
  assert.equal(result.customer.channel_id, "channel_alpha_wecom");
  assert.equal(result.customer.external_customer_id, "external_alpha_new_customer");
  assert.equal(result.conversation.tenant_id, "tenant_alpha");
  assert.equal(result.conversation.channel_id, "channel_alpha_wecom");
  assert.equal(result.conversation.customer_id, result.customer.id);
  assert.equal(result.conversation.status, "open");
  assert.equal(result.conversation.handling_status, "waiting_human");
  assert.equal(result.message.conversation_id, result.conversation.id);
});

test("cross-tenant channel cannot ingest or mutate mock store", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialCounts = {
    customers: store.customers.length,
    conversations: store.conversations.length,
    messages: store.messages.length,
    usageRecords: store.usage_records.length,
  };

  assert.throws(
    () =>
      receiveAndIngest({
        store,
        session,
        channelId: "channel_beta_wecom",
        rawPayload: createWeComTextPayload({
          toUserName: "corp_beta_mock",
          fromUserName: "external_beta_wu",
        }),
      }),
    /channel was not found for the current tenant/,
  );
  assert.equal(store.customers.length, initialCounts.customers);
  assert.equal(store.conversations.length, initialCounts.conversations);
  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.usage_records.length, initialCounts.usageRecords);

  assert.throws(
    () =>
      ingestMockInboundMessage({
        context: session,
        store,
        internalMessage: {
          tenant_id: "tenant_beta",
          channel_id: "channel_beta_wecom",
          external_customer_id: "external_beta_wu",
          message_type: "text",
          content: "This should not write.",
          received_at: "2026-01-01T11:30:00.000Z",
          raw_payload: {},
        },
      }),
    /cannot cross tenant boundary/,
  );
  assert.equal(store.messages.length, initialCounts.messages);
});

test("workbench can read newly ingested conversation and message", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const result = receiveAndIngest({
    store,
    session,
    channelId: "channel_alpha_wecom",
    rawPayload: createWeComTextPayload({
      fromUserName: "external_alpha_walk_in",
      createTime: "2026-01-01T12:00:00.000Z",
      content: "Are you open this evening?",
      msgId: "wecom_msg_alpha_ingest_003",
    }),
  });

  const rows = readWorkbenchConversationList({
    context: session,
    store,
    audit: auditToStore(store),
  });
  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: result.conversation.id,
    audit: auditToStore(store),
  });

  assert.equal(rows[0].id, result.conversation.id);
  assert.equal(rows[0].last_message_preview, "Are you open this evening?");
  assert.equal(detail.customer.id, result.customer.id);
  assert.deepEqual(
    detail.messages.map((message) => message.id),
    [result.message.id],
  );
  assert.equal(detail.messages[0].origin_label, "Customer message");
  assert.equal(detail.messages[0].sent_by_ai, false);
  assert.equal(detail.messages[0].ai_generation_status, "not_generated");
  assert.equal(detail.messages[0].platform_delivery_status, "not_sent");
  assert.equal(detail.conversation.last_reply_mode, "customer");
});

test("mock inbound ingest does not generate AI replies, send messages, or run Hooks", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const result = receiveAndIngest({
    store,
    session,
    channelId: "channel_alpha_wecom",
    rawPayload: createWeComTextPayload(),
  });

  assert.equal(result.ai_reply_generated, false);
  assert.equal(result.platform_message_sent, false);
  assert.equal(result.hooks_run, false);
  assert.equal(store.sent_replies, undefined);
  assert.equal(store.ai_suggestions, undefined);
  assert.equal(store.hook_results.length, 0);

  const source = readFileSync("src/domain/inboundMessageIngest.js", "utf8");
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /sendMessage|generateReply|generateAi|runHooks/);
});
