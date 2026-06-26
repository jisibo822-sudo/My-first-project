import { readTenantConversations, readTenantReplyDrafts } from "./mockDataStore.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  createUsageRecord,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const replyDraftApprovalStatuses = Object.freeze({
  DRAFT: "draft",
  PENDING_APPROVAL: "pending_approval",
  APPROVED: "approved",
  REJECTED: "rejected",
});

const writableApprovalStatuses = Object.freeze(
  Object.values(replyDraftApprovalStatuses),
);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const requireApprovalStatus = (approvalStatus) => {
  const normalizedStatus = requireString(approvalStatus, "approval_status");

  if (!writableApprovalStatuses.includes(normalizedStatus)) {
    throw new Error("approval_status is not supported.");
  }

  return normalizedStatus;
};

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const findVisibleConversation = ({ context, store, conversationId, audit }) =>
  readTenantConversations({ context, store, audit }).find(
    (conversation) => conversation.id === conversationId,
  );

const findVisibleDraft = ({ context, store, draftId, audit }) =>
  readTenantReplyDrafts({ context, store, audit }).find(
    (draft) => draft.id === draftId,
  );

const appendDraftUsage = ({ store, tenantId, usageType, occurredAt }) => {
  const usageRecord = createUsageRecord({
    tenant_id: tenantId,
    usage_type: usageType,
    amount: 1,
    model_cost: 0,
    occurred_at: occurredAt,
  });

  recordsFor(store, "usage_records").push(usageRecord);
  return usageRecord;
};

const auditDraftOperation = ({
  audit,
  context,
  action,
  draft,
  previousApprovalStatus = "",
}) => {
  audit?.({
    tenant_id: context.tenant_id,
    user_id: context.user_id,
    action,
    resource_type: "reply_drafts",
    resource_id: draft.id,
    detail: {
      conversation_id: draft.conversation_id,
      source: draft.source ?? "manual",
      approval_status: draft.approval_status,
      previous_approval_status: previousApprovalStatus,
      generated_ai_reply: false,
      platform_message_sent: false,
      platform_delivery_status: "not_sent",
      hooks_run: false,
    },
  });
};

const authorizeDraftWrite = ({ context, draftId, draft, audit, action }) =>
  authorizeProtectedOperation({
    context,
    permission: permissions.WRITE_REPLY_DRAFTS,
    action,
    resourceType: "reply_drafts",
    resourceId: draftId,
    record: draft,
    audit,
  });

export const createManualReplyDraft = ({
  context,
  store,
  conversationId,
  content,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedConversationId = requireString(conversationId, "conversationId");
  const normalizedContent = requireString(content, "content");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const conversation = findVisibleConversation({
    context: authenticatedContext,
    store,
    conversationId: normalizedConversationId,
    audit,
  });

  if (!conversation) {
    throw new Error("conversation was not found for the current tenant.");
  }

  const drafts = recordsFor(store, "reply_drafts");
  const draftId = createScopedId(
    "draft",
    [authenticatedContext.tenant_id, conversation.id, drafts.length + 1],
    drafts,
  );

  authorizeDraftWrite({
    context: authenticatedContext,
    draftId,
    audit,
    action: "reply_drafts.create_manual",
  });

  const draft = {
    id: draftId,
    tenant_id: authenticatedContext.tenant_id,
    conversation_id: conversation.id,
    content: normalizedContent,
    source: "manual",
    created_by_user_id: authenticatedContext.user_id,
    updated_by_user_id: authenticatedContext.user_id,
    approval_status: replyDraftApprovalStatuses.DRAFT,
    created_at: normalizedCreatedAt,
    updated_at: normalizedCreatedAt,
  };

  drafts.push(draft);
  const usageRecord = appendDraftUsage({
    store,
    tenantId: authenticatedContext.tenant_id,
    usageType: "manual_reply_draft_created",
    occurredAt: normalizedCreatedAt,
  });

  auditDraftOperation({
    audit,
    context: authenticatedContext,
    action: "reply_drafts.manual_created",
    draft,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    draft,
    usageRecord,
    ai_reply_generated: false,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    hooks_run: false,
  };
};

export const updateManualReplyDraftContent = ({
  context,
  store,
  draftId,
  content,
  updatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedDraftId = requireString(draftId, "draftId");
  const normalizedContent = requireString(content, "content");
  const normalizedUpdatedAt = requireString(updatedAt, "updatedAt");
  const draft = findVisibleDraft({
    context: authenticatedContext,
    store,
    draftId: normalizedDraftId,
    audit,
  });

  if (!draft) {
    throw new Error("reply draft was not found for the current tenant.");
  }

  authorizeDraftWrite({
    context: authenticatedContext,
    draftId: normalizedDraftId,
    draft,
    audit,
    action: "reply_drafts.update_manual_content",
  });

  const previousApprovalStatus = draft.approval_status;
  draft.content = normalizedContent;
  draft.updated_by_user_id = authenticatedContext.user_id;
  draft.updated_at = normalizedUpdatedAt;

  if (draft.approval_status !== replyDraftApprovalStatuses.DRAFT) {
    draft.approval_status = replyDraftApprovalStatuses.DRAFT;
  }

  const usageRecord = appendDraftUsage({
    store,
    tenantId: authenticatedContext.tenant_id,
    usageType: "manual_reply_draft_updated",
    occurredAt: normalizedUpdatedAt,
  });

  auditDraftOperation({
    audit,
    context: authenticatedContext,
    action: "reply_drafts.manual_updated",
    draft,
    previousApprovalStatus,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    draft,
    usageRecord,
    ai_reply_generated: false,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    hooks_run: false,
  };
};

export const changeManualReplyDraftApprovalStatus = ({
  context,
  store,
  draftId,
  approvalStatus,
  updatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedDraftId = requireString(draftId, "draftId");
  const normalizedStatus = requireApprovalStatus(approvalStatus);
  const normalizedUpdatedAt = requireString(updatedAt, "updatedAt");
  const draft = findVisibleDraft({
    context: authenticatedContext,
    store,
    draftId: normalizedDraftId,
    audit,
  });

  if (!draft) {
    throw new Error("reply draft was not found for the current tenant.");
  }

  authorizeDraftWrite({
    context: authenticatedContext,
    draftId: normalizedDraftId,
    draft,
    audit,
    action: "reply_drafts.change_approval_status",
  });

  const previousApprovalStatus = draft.approval_status;
  draft.approval_status = normalizedStatus;
  draft.updated_by_user_id = authenticatedContext.user_id;
  draft.updated_at = normalizedUpdatedAt;

  const usageRecord = appendDraftUsage({
    store,
    tenantId: authenticatedContext.tenant_id,
    usageType: "manual_reply_draft_approval_status_changed",
    occurredAt: normalizedUpdatedAt,
  });

  auditDraftOperation({
    audit,
    context: authenticatedContext,
    action: "reply_drafts.approval_status_changed",
    draft,
    previousApprovalStatus,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    draft,
    usageRecord,
    ai_reply_generated: false,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    hooks_run: false,
  };
};

export const submitManualReplyDraftForApproval = ({
  context,
  store,
  draftId,
  submittedAt = new Date().toISOString(),
  audit,
}) =>
  changeManualReplyDraftApprovalStatus({
    context,
    store,
    draftId,
    approvalStatus: replyDraftApprovalStatuses.PENDING_APPROVAL,
    updatedAt: submittedAt,
    audit,
  });
