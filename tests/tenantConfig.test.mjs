import test from "node:test";
import assert from "node:assert/strict";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import {
  merchantAiConfigDefaults,
  readTenantMerchantAiConfig,
  readTenantMerchantAiContext,
  updateTenantMerchantAiConfig,
} from "../src/domain/tenantConfig.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readTenantReplyDrafts,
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

test("merchant AI config reads stay tenant-scoped", () => {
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

  const alphaConfig = readTenantMerchantAiConfig({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const betaConfig = readTenantMerchantAiConfig({
    context: betaSession,
    store,
    audit: auditToStore(store),
  });

  assert.equal(alphaConfig.tenant_id, "tenant_alpha");
  assert.equal(alphaConfig.shop_name, "Alpha Local Service");
  assert.equal(alphaConfig.category, "booking_and_after_sales");
  assert.equal(betaConfig.tenant_id, "tenant_beta");
  assert.equal(betaConfig.shop_name, "Beta Beauty Studio");
  assert.equal(betaConfig.category, "beauty_reservation");
});

test("admin can update merchant AI config without affecting another tenant", () => {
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

  const result = updateTenantMerchantAiConfig({
    context: alphaSession,
    store,
    patch: {
      shop_name: "Alpha Updated Shop",
      industry: "home_service",
      category: "repair_booking",
      business_hours: "08:30-19:00",
      address: "99 Tenant Alpha Lane",
      service_scope: "repair consultation and booking",
      tone_style: "patient and concise",
      forbidden_promises: ["Do not promise same-day repairs."],
      attention_notes: ["Confirm repair category before quoting any plan."],
      auto_reply_enabled: true,
    },
    updatedAt: "2026-01-02T09:00:00.000Z",
    audit: auditToStore(store),
  });
  const betaConfig = readTenantMerchantAiConfig({
    context: betaSession,
    store,
    audit: auditToStore(store),
  });

  assert.equal(result.config.shop_name, "Alpha Updated Shop");
  assert.equal(result.config.auto_reply_enabled, false);
  assert.equal(result.merchant_ai_context.auto_reply_enabled, false);
  assert.equal(result.automatic_send_allowed, false);
  assert.equal(result.platform_message_sent, false);
  assert.equal(betaConfig.shop_name, "Beta Beauty Studio");
  assert.equal(betaConfig.address, "21 Sample Street");
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "tenant_configs.merchant_ai_config_updated" &&
        log.tenant_id === "tenant_alpha" &&
        log.detail.auto_reply_enabled === false &&
        log.detail.platform_message_sent === false,
    ),
  );
});

test("staff without write permission cannot update merchant AI config", () => {
  const store = createMockDataStore();
  const staffSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  assert.throws(
    () =>
      updateTenantMerchantAiConfig({
        context: staffSession,
        store,
        patch: { shop_name: "Not Allowed" },
        audit: auditToStore(store),
      }),
    /missing permission: tenant_configs:write/,
  );
  assert.equal(
    readTenantMerchantAiConfig({
      context: staffSession,
      store,
      audit: auditToStore(store),
    }).shop_name,
    "Alpha Local Service",
  );
});

test("missing merchant variables fall back without inventing sensitive facts", () => {
  const store = createMockDataStore();
  store.tenant_configs = store.tenant_configs.filter(
    (config) => config.tenant_id !== "tenant_alpha",
  );
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const context = readTenantMerchantAiContext({
    context: session,
    store,
    audit: auditToStore(store),
  });

  assert.equal(context.shop_name, "Alpha Local Service");
  assert.equal(context.business_hours, merchantAiConfigDefaults.business_hours);
  assert.equal(context.address, merchantAiConfigDefaults.address);
  assert.equal(context.service_scope, merchantAiConfigDefaults.service_scope);
  assert.deepEqual(context.missing_facts, [
    "business hours",
    "store address",
    "service scope",
  ]);
  assert.ok(
    context.context_warnings.every((warning) =>
      warning.includes("do not invent it"),
    ),
  );
});

test("AI suggestion receives merchant variables and remains an unsent review draft", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  updateTenantMerchantAiConfig({
    context: session,
    store,
    patch: {
      shop_name: "Alpha Context Shop",
      industry: "education",
      category: "course_booking",
      business_hours: "11:00-21:00",
      address: "7 Course Road",
      service_scope: "course consultation",
      tone_style: "friendly but conservative",
      forbidden_promises: ["Do not promise learning outcomes."],
      attention_notes: ["Confirm class availability with staff."],
    },
    updatedAt: "2026-01-02T10:00:00.000Z",
    audit: auditToStore(store),
  });

  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    createdAt: "2026-01-02T10:05:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(result.draft.prompt_context.shop_name, "Alpha Context Shop");
  assert.equal(result.draft.prompt_context.industry, "education");
  assert.equal(result.draft.prompt_context.category, "course_booking");
  assert.equal(result.draft.prompt_context.business_hours, "11:00-21:00");
  assert.equal(result.draft.prompt_context.address, "7 Course Road");
  assert.match(result.draft.content, /Alpha Context Shop/);
  assert.match(result.draft.content, /course consultation/);
  assert.equal(result.draft.approval_status, "pending_approval");
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(store.messages.some((message) => message.id === result.draft.id), false);
  assert.equal(store.sent_replies, undefined);
  assert.deepEqual(
    readTenantReplyDrafts({ context: session, store }).map((draft) => draft.id),
    [result.draft.id],
  );
});

test("AI suggestion with missing variables records do-not-invent warnings", () => {
  const store = createMockDataStore();
  store.tenant_configs = store.tenant_configs.filter(
    (config) => config.tenant_id !== "tenant_alpha",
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

  assert.equal(result.draft.prompt_context.address, "not_configured");
  assert.deepEqual(result.draft.prompt_context.merchant_ai_context_missing_facts, [
    "business hours",
    "store address",
    "service scope",
  ]);
  assert.match(result.draft.content, /do not invent missing merchant facts/);
  assert.equal(result.draft.approval_status, "pending_approval");
  assert.equal(result.draft.platform_delivery_status, "not_sent");
  assert.equal(result.platform_message_sent, false);
  assert.equal(result.automatic_send_allowed, false);
});

test("merchant config permissions are explicit", () => {
  assert.equal(permissions.READ_TENANT_CONFIGS, "tenant_configs:read");
  assert.equal(permissions.WRITE_TENANT_CONFIGS, "tenant_configs:write");
});
