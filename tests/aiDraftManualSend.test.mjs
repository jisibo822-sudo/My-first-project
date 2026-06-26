import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import {
  aiDraftManualSendDecision,
  aiDraftManualSendMessageSource,
  confirmAiDraftManualMockSend,
} from "../src/domain/aiDraftManualSend.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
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

test("human edited AI draft creates a tenant-scoped manual mock staff message", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T14:00:00.000Z",
    audit: auditToStore(store),
  });
  const initialCounts = {
    messages: store.messages.length,
    drafts: store.reply_drafts.length,
    sentReplies: store.sent_replies,
  };
  const finalContent =
    "I will verify the after-sales record first, then confirm the next step with you manually.";

  const result = confirmAiDraftManualMockSend({
    context: session,
    store,
    draftId: suggestion.draft.id,
    finalContent,
    sentAt: "2026-01-01T14:01:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(result.tenant_id, "tenant_alpha");
  assert.equal(result.decision, aiDraftManualSendDecision);
  assert.equal(result.message.sender_type, "staff");
  assert.equal(result.message.sent_by_ai, false);
  assert.equal(result.message.sent_by_user_id, "user_alpha_admin");
  assert.equal(result.message.content, finalContent);
  assert.equal(result.message.raw_payload.source, aiDraftManualSendMessageSource);
  assert.equal(result.message.raw_payload.source_draft_id, suggestion.draft.id);
  assert.equal(
    result.message.raw_payload.source_candidate_id,
    suggestion.draft.candidate_id,
  );
  assert.equal(result.message.raw_payload.original_ai_text, suggestion.draft.reply_text);
  assert.equal(result.message.raw_payload.human_edited_text, finalContent);
  assert.equal(result.message.raw_payload.human_edited, true);
  assert.equal(result.draft.human_manual_send_status, "mock_sent");
  assert.equal(result.draft.human_final_reply_text, finalContent);
  assert.equal(result.draft.human_edited, true);
  assert.equal(result.draft.human_edited_by_user_id, "user_alpha_admin");
  assert.equal(result.draft.original_ai_text, suggestion.draft.reply_text);
  assert.equal(result.draft.mock_sent_message_id, result.message.id);
  assert.equal(result.draft.mock_sent_at, "2026-01-01T14:01:00.000Z");
  assert.equal(store.messages.length, initialCounts.messages + 1);
  assert.equal(store.reply_drafts.length, initialCounts.drafts);
  assert.equal(store.sent_replies, initialCounts.sentReplies);
  assert.equal(result.ai_reply_generated, false);
  assert.equal(result.platform_message_sent, false);
  assert.equal(result.sent_reply_created, false);
  assert.equal(result.channel_adapter_called, false);
  assert.equal(result.queue_created, false);
  assert.equal(result.worker_started, false);

  const messages = readConversationMessages({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
  });

  assert.equal(messages.at(-1).id, result.message.id);
});

test("unconfirmed AI draft stays out of messages and sent replies", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const initialMessageCount = store.messages.length;

  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(store.messages.length, initialMessageCount);
  assert.equal(store.sent_replies, undefined);
  assert.equal(
    store.messages.some((message) => message.id === suggestion.draft.id),
    false,
  );
  assert.equal(suggestion.draft.human_manual_send_status, undefined);
});

test("manual mock send keeps original AI text, final edited text, usage, and audit linked", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  const result = confirmAiDraftManualMockSend({
    context: session,
    store,
    draftId: suggestion.draft.id,
    finalContent: suggestion.draft.reply_text,
    sentAt: "2026-01-01T14:10:00.000Z",
    audit: auditToStore(store),
  });
  const usage = readUsageSummary({ context: session, store });

  assert.equal(result.human_edited, false);
  assert.equal(result.original_ai_text, suggestion.draft.reply_text);
  assert.equal(result.human_edited_text, suggestion.draft.reply_text);
  assert.equal(usage.by_type.message_sent_manual_mock, 1);
  assert.equal(usage.by_type.mock_ai_draft_manual_send_confirmed, 1);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "reply_drafts.ai_draft_manual_mock_send_confirmed" &&
        log.resource_id === suggestion.draft.id &&
        log.detail.message_id === result.message.id &&
        log.detail.source_candidate_id === suggestion.draft.candidate_id &&
        log.detail.human_edited === false &&
        log.detail.platform_message_sent === false &&
        log.detail.sent_reply_created === false &&
        log.detail.channel_adapter_called === false,
    ),
  );
});

test("cross-tenant sessions cannot manually mock send another tenant AI draft", () => {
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
  const betaSuggestion = createMockAiSuggestionDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    audit: auditToStore(store),
  });
  const initialMessageCount = store.messages.length;

  assert.throws(
    () =>
      confirmAiDraftManualMockSend({
        context: alphaSession,
        store,
        draftId: betaSuggestion.draft.id,
        finalContent: "This must not cross tenants.",
        audit: auditToStore(store),
      }),
    /reply draft was not found for the current tenant/,
  );
  assert.equal(store.messages.length, initialMessageCount);
  assert.equal(betaSuggestion.draft.human_manual_send_status, undefined);
});

test("missing permissions block AI draft manual editing and mock sending", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const suggestion = createMockAiSuggestionDraft({
    context: adminSession,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  store.roles.push({
    id: "role_alpha_no_ai_manual_send",
    tenant_id: "tenant_alpha",
    name: "No AI Manual Send",
    permissions: [
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_MESSAGES,
      permissions.WRITE_MESSAGES,
    ],
  });
  store.users.push({
    id: "user_alpha_no_ai_manual_send",
    tenant_id: "tenant_alpha",
    name: "Alpha No AI Manual Send",
    email: "alpha-no-ai-manual-send@example.test",
    phone: "",
    role_ids: ["role_alpha_no_ai_manual_send"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_ai_manual_send",
    roleIds: ["role_alpha_no_ai_manual_send"],
  });
  const initialMessageCount = store.messages.length;

  assert.throws(
    () =>
      confirmAiDraftManualMockSend({
        context: session,
        store,
        draftId: suggestion.draft.id,
        finalContent: "Missing draft write permission must block this.",
        audit: auditToStore(store),
      }),
    /missing permission: reply_drafts:write/,
  );
  assert.equal(store.messages.length, initialMessageCount);
  assert.equal(suggestion.draft.human_manual_send_status, undefined);
});

test("missing message permission blocks final mock staff message creation", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const suggestion = createMockAiSuggestionDraft({
    context: adminSession,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  store.roles.push({
    id: "role_alpha_no_message_send",
    tenant_id: "tenant_alpha",
    name: "No Message Send",
    permissions: [
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
      permissions.READ_MESSAGES,
    ],
  });
  store.users.push({
    id: "user_alpha_no_message_send",
    tenant_id: "tenant_alpha",
    name: "Alpha No Message Send",
    email: "alpha-no-message-send@example.test",
    phone: "",
    role_ids: ["role_alpha_no_message_send"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_message_send",
    roleIds: ["role_alpha_no_message_send"],
  });
  const initialMessageCount = store.messages.length;

  assert.throws(
    () =>
      confirmAiDraftManualMockSend({
        context: session,
        store,
        draftId: suggestion.draft.id,
        finalContent: "Missing message write permission must block this.",
        audit: auditToStore(store),
      }),
    /missing permission: messages:write/,
  );
  assert.equal(store.messages.length, initialMessageCount);
  assert.equal(suggestion.draft.human_manual_send_status, undefined);
});

test("workbench read model exposes manual edited send status and source linkage", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  const result = confirmAiDraftManualMockSend({
    context: session,
    store,
    draftId: suggestion.draft.id,
    finalContent: "Human final text visible in read model.",
    sentAt: "2026-01-01T14:20:00.000Z",
    audit: auditToStore(store),
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  const message = detail.messages.find((row) => row.id === result.message.id);

  assert.equal(detail.reply_draft.human_manual_send_status, "mock_sent");
  assert.equal(detail.reply_draft.human_manual_send_decision, aiDraftManualSendDecision);
  assert.equal(detail.reply_draft.source_draft_id, suggestion.draft.id);
  assert.equal(detail.reply_draft.source_candidate_id, suggestion.draft.candidate_id);
  assert.equal(detail.reply_draft.original_ai_text, suggestion.draft.reply_text);
  assert.equal(detail.reply_draft.human_final_reply_text, result.message.content);
  assert.equal(detail.reply_draft.human_edited, true);
  assert.equal(detail.reply_draft.mock_sent_message_id, result.message.id);
  assert.equal(detail.reply_draft.platform_delivery_status, "not_sent");
  assert.equal(detail.human_handling.human_manual_send_status, "mock_sent");
  assert.equal(detail.human_handling.mock_sent_message_id, result.message.id);
  assert.equal(message.origin_label, "Staff manual reply from AI draft");
  assert.equal(message.manual_send_status, "mock_sent");
  assert.equal(message.ai_generation_status, "human_confirmed_ai_draft_mock_sent");
  assert.equal(message.source_draft_id, suggestion.draft.id);
  assert.equal(message.source_candidate_id, suggestion.draft.candidate_id);
  assert.equal(message.sent_by_ai, false);
  assert.equal(message.platform_delivery_status, "not_sent");
});

test("AI draft manual mock send does not trigger real platform, queue, model, hooks, or frozen send chain", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  const result = confirmAiDraftManualMockSend({
    context: session,
    store,
    draftId: suggestion.draft.id,
    finalContent: "Manual mock boundary only.",
    audit: auditToStore(store),
  });

  assert.equal(result.platform_message_sent, false);
  assert.equal(result.sent_reply_created, false);
  assert.equal(result.channel_adapter_called, false);
  assert.equal(result.queue_created, false);
  assert.equal(result.worker_started, false);
  assert.equal(result.real_model_network_called, false);
  assert.equal(result.real_hooks_service_called, false);
  assert.equal(store.sent_replies, undefined);

  const source = readFileSync("src/domain/aiDraftManualSend.js", "utf8");
  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(
    source,
    /sent_replies|enqueue|workerStarted|sendMessage|ModelProvider|generateReply|runHooks/,
  );
});
