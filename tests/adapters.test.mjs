import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  assertSupportedChannelType,
  forbiddenAdapterResponsibilities,
} from "../src/adapters/channelAdapter.js";
import {
  transformWeComInboundMessage,
  transformWeComMockInboundEvent,
  weComMockChannelAdapter,
} from "../src/adapters/wecomMockAdapter.js";
import { createLoginSession } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readTenantChannels,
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

const createWeComTextPayload = () => ({
  ToUserName: "corp_alpha_mock",
  FromUserName: "external_alpha_chen",
  CreateTime: "2026-01-01T08:05:00.000Z",
  MsgType: "text",
  Content: "Can I book a service this afternoon?",
  MsgId: "wecom_msg_alpha_001",
});

test("channel adapter validates supported channel types", () => {
  assert.equal(assertSupportedChannelType("wecom"), "wecom");
  assert.throws(
    () => assertSupportedChannelType("meituan"),
    /unsupported channel_type: meituan/,
  );
});

test("WeCom mock inbound message converts platform payload to internal message", () => {
  const store = createMockDataStore();
  const channel = findById(store.channels, "channel_alpha_wecom");
  const rawPayload = createWeComTextPayload();

  const internalMessage = transformWeComInboundMessage({ channel, rawPayload });

  assert.deepEqual(internalMessage, {
    tenant_id: "tenant_alpha",
    channel_type: "wecom",
    channel_id: "channel_alpha_wecom",
    external_customer_id: "external_alpha_chen",
    message_type: "text",
    content: "Can I book a service this afternoon?",
    received_at: "2026-01-01T08:05:00.000Z",
    raw_payload: rawPayload,
  });
  assert.notEqual(internalMessage.raw_payload, rawPayload);
});

test("WeCom mock inbound conversion resolves channel inside tenant boundary", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const internalMessage = transformWeComMockInboundEvent({
    context: session,
    store,
    channelId: "channel_alpha_wecom",
    rawPayload: createWeComTextPayload(),
    audit: (event) => appendAuditEvent(store, event),
  });

  assert.equal(internalMessage.tenant_id, "tenant_alpha");
  assert.equal(internalMessage.channel_id, "channel_alpha_wecom");
  assert.ok(
    store.audit_logs.some(
      (log) => log.tenant_id === "tenant_alpha" && log.action === "channels.read",
    ),
  );
});

test("channel fixtures cannot be resolved across merchants", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const visibleChannels = readTenantChannels({ context: session, store });

  assert.deepEqual(
    visibleChannels.map((channel) => channel.id),
    ["channel_alpha_wecom"],
  );
  assert.throws(
    () =>
      transformWeComMockInboundEvent({
        context: session,
        store,
        channelId: "channel_beta_wecom",
        rawPayload: {
          ...createWeComTextPayload(),
          ToUserName: "corp_beta_mock",
          FromUserName: "external_beta_wu",
        },
      }),
    /channel was not found for the current tenant/,
  );
});

test("adapter boundary does not expose AI, Hooks, or model responsibilities", () => {
  assert.equal(weComMockChannelAdapter.channel_type, "wecom");

  for (const forbiddenResponsibility of forbiddenAdapterResponsibilities) {
    assert.equal(
      Object.hasOwn(weComMockChannelAdapter, forbiddenResponsibility),
      false,
    );
  }

  for (const file of [
    "src/adapters/channelAdapter.js",
    "src/adapters/wecomMockAdapter.js",
  ]) {
    const content = readFileSync(file, "utf8");

    assert.doesNotMatch(content, /from "\.\.\/hooks\//);
    assert.doesNotMatch(content, /from "\.\.\/harness\//);
    assert.doesNotMatch(content, /ModelProvider|modelProvider/);
    assert.doesNotMatch(content, /generateReply|generateAi|aiSuggestion/);
  }
});
