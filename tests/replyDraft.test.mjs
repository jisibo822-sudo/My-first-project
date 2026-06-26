import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  changeManualReplyDraftApprovalStatus,
  createManualReplyDraft,
  replyDraftApprovalStatuses,
  submitManualReplyDraftForApproval,
  updateManualReplyDraftContent,
} from "../src/domain/replyDraft.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readConversationReplyDrafts,
  readTenantReplyDrafts,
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

test("manual reply draft can be created, updated, submitted, and approved", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const initialMessageCount = store.messages.length;

  const created = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    content: "I will check this manually.",
    createdAt: "2026-01-01T11:00:00.000Z",
    audit: auditToStore(store),
  });
  const updated = updateManualReplyDraftContent({
    context: session,
    store,
    draftId: created.draft.id,
    content: "I will check the after-sales details manually.",
    updatedAt: "2026-01-01T11:01:00.000Z",
    audit: auditToStore(store),
  });
  const submitted = submitManualReplyDraftForApproval({
    context: session,
    store,
    draftId: created.draft.id,
    submittedAt: "2026-01-01T11:02:00.000Z",
    audit: auditToStore(store),
  });
  const submittedApprovalStatus = submitted.draft.approval_status;
  const approved = changeManualReplyDraftApprovalStatus({
    context: session,
    store,
    draftId: created.draft.id,
    approvalStatus: replyDraftApprovalStatuses.APPROVED,
    updatedAt: "2026-01-01T11:03:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(created.tenant_id, "tenant_alpha");
  assert.equal(created.draft.created_by_user_id, "user_alpha_staff");
  assert.equal(updated.draft.updated_by_user_id, "user_alpha_staff");
  assert.equal(submittedApprovalStatus, "pending_approval");
  assert.equal(approved.draft.approval_status, "approved");
  assert.equal(approved.platform_message_sent, false);
  assert.equal(approved.platform_delivery_status, "not_sent");
  assert.equal(approved.ai_reply_generated, false);
  assert.equal(approved.hooks_run, false);
  assert.equal(store.messages.length, initialMessageCount);
  assert.equal(store.sent_replies, undefined);
  assert.equal(store.ai_suggestions, undefined);
  assert.equal(store.hook_results.length, 0);
});

test("workbench detail exposes current draft approval state without message delivery", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const result = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "This is a manual draft, not a sent reply.",
    createdAt: "2026-01-01T11:10:00.000Z",
    audit: auditToStore(store),
  });

  changeManualReplyDraftApprovalStatus({
    context: session,
    store,
    draftId: result.draft.id,
    approvalStatus: replyDraftApprovalStatuses.APPROVED,
    updatedAt: "2026-01-01T11:11:00.000Z",
    audit: auditToStore(store),
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal(detail.reply_draft.draft_id, result.draft.id);
  assert.equal(detail.reply_draft.approval_status, "approved");
  assert.equal(detail.reply_draft.ai_generated, false);
  assert.equal(detail.reply_draft.platform_delivery_status, "not_sent");
  assert.equal(
    detail.reply_draft.delivery_label,
    "Manual reply draft only; not sent to platform",
  );
  assert.equal(detail.human_handling.reply_draft_status, "approved");
  assert.equal(detail.human_handling.platform_delivery_status, "not_sent");
  assert.equal(
    detail.messages.some((message) => message.id === result.draft.id),
    false,
  );
});

test("reply drafts stay tenant-scoped for reads and writes", () => {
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
    content: "Alpha tenant draft.",
    audit: auditToStore(store),
  });
  const betaDraft = createManualReplyDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    content: "Beta tenant draft.",
    audit: auditToStore(store),
  });

  assert.deepEqual(
    readTenantReplyDrafts({ context: alphaSession, store }).map((draft) => draft.id),
    [alphaDraft.draft.id],
  );
  assert.deepEqual(
    readConversationReplyDrafts({
      context: alphaSession,
      store,
      conversationId: "conversation_beta_booking",
    }),
    [],
  );
  assert.throws(
    () =>
      updateManualReplyDraftContent({
        context: alphaSession,
        store,
        draftId: betaDraft.draft.id,
        content: "Cross-tenant update must fail.",
        audit: auditToStore(store),
      }),
    /reply draft was not found for the current tenant/,
  );
  assert.equal(
    findById(store.reply_drafts, betaDraft.draft.id).content,
    "Beta tenant draft.",
  );
});

test("missing draft permission blocks draft reads and writes", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_drafts",
    tenant_id: "tenant_alpha",
    name: "No Draft Access",
    permissions: [
      permissions.READ_CHANNELS,
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_MESSAGES,
      permissions.WRITE_MESSAGES,
    ],
  });
  store.users.push({
    id: "user_alpha_no_drafts",
    tenant_id: "tenant_alpha",
    name: "Alpha No Drafts",
    email: "alpha-no-drafts@example.test",
    phone: "",
    role_ids: ["role_alpha_no_drafts"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_drafts",
    roleIds: ["role_alpha_no_drafts"],
  });

  assert.throws(
    () =>
      readTenantReplyDrafts({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: reply_drafts:read/,
  );
  assert.throws(
    () =>
      createManualReplyDraft({
        context: session,
        store,
        conversationId: "conversation_alpha_booking",
        content: "No permission.",
        audit: auditToStore(store),
      }),
    /missing permission: reply_drafts:write/,
  );
  assert.equal(store.reply_drafts.length, 0);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "reply_drafts.create_manual.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("reply draft module does not introduce AI generation, Hooks, vector store, or platform sending", () => {
  const source = readFileSync("src/domain/replyDraft.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(
    source,
    /ModelProvider|VectorStoreProvider|generateReply|generateAi|runHooks|sendMessage/,
  );
});
