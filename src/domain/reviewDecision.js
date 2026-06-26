import { readTenantReplyDrafts } from "./mockDataStore.js";
import { createScopedId } from "./mockRecordIds.js";
import { replyDraftApprovalStatuses } from "./replyDraft.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const reviewDecisionTypes = Object.freeze({
  ACCEPT: "accept",
  EDIT: "edit",
  REJECT: "reject",
  REQUEST_REWRITE: "request_rewrite",
});

const decisionReadModel = Object.freeze({
  [reviewDecisionTypes.ACCEPT]: Object.freeze({
    review_status: "accepted",
    feedback_status: "accepted",
    approval_status: replyDraftApprovalStatuses.APPROVED,
  }),
  [reviewDecisionTypes.EDIT]: Object.freeze({
    review_status: "edited",
    feedback_status: "edited",
    approval_status: replyDraftApprovalStatuses.APPROVED,
  }),
  [reviewDecisionTypes.REJECT]: Object.freeze({
    review_status: "rejected",
    feedback_status: "rejected",
    approval_status: replyDraftApprovalStatuses.REJECTED,
  }),
  [reviewDecisionTypes.REQUEST_REWRITE]: Object.freeze({
    review_status: "rewrite_requested",
    feedback_status: "rewrite_requested",
    approval_status: replyDraftApprovalStatuses.PENDING_APPROVAL,
  }),
});

const writableDecisions = Object.freeze(Object.values(reviewDecisionTypes));

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const normalizeOptionalString = (value) =>
  typeof value === "string" ? value.trim() : "";

const getOriginalAiText = (draft) => draft.reply_text ?? draft.content;

const getHumanFinalText = ({
  decision,
  originalAiText,
  editedContent,
  humanFinalText,
}) => {
  if (decision === reviewDecisionTypes.ACCEPT) {
    return humanFinalText || originalAiText;
  }

  if (decision === reviewDecisionTypes.EDIT) {
    return humanFinalText || editedContent;
  }

  return "";
};

const requireDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (!writableDecisions.includes(normalizedDecision)) {
    throw new Error("decision is not supported.");
  }

  return normalizedDecision;
};

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const findVisibleDraft = ({ context, store, draftId, audit }) =>
  readTenantReplyDrafts({ context, store, audit }).find(
    (draft) => draft.id === draftId,
  );

const requireDecisionFields = ({ decision, comment, editedContent }) => {
  if (decision === reviewDecisionTypes.EDIT && editedContent === "") {
    throw new Error("edited_content is required for edit decisions.");
  }

  if (
    [reviewDecisionTypes.REJECT, reviewDecisionTypes.REQUEST_REWRITE].includes(
      decision,
    ) &&
    comment === ""
  ) {
    throw new Error("comment is required for reject or rewrite decisions.");
  }
};

const attachDecisionToDraft = ({ draft, decisionRecord }) => {
  draft.review_status = decisionRecord.review_status;
  draft.feedback_status = decisionRecord.feedback_status;
  draft.last_review_decision_id = decisionRecord.id;
  draft.reviewed_by_user_id = decisionRecord.reviewed_by_user_id;
  draft.reviewed_at = decisionRecord.created_at;
  draft.review_comment = decisionRecord.comment;
  draft.review_edited = decisionRecord.decision === reviewDecisionTypes.EDIT;
  draft.review_edited_content = decisionRecord.edited_content;
  draft.feedback_action = decisionRecord.decision;
  draft.feedback_reason = decisionRecord.feedback_reason;
  draft.human_final_text = decisionRecord.human_final_text;
  draft.rejection_reason = decisionRecord.rejection_reason;
  draft.rewrite_reason = decisionRecord.rewrite_reason;
  draft.approval_status = decisionReadModel[decisionRecord.decision].approval_status;
  draft.platform_delivery_status = "not_sent";
  draft.automatic_send_allowed = false;
  draft.requires_human_review = true;
  draft.updated_by_user_id = decisionRecord.reviewed_by_user_id;
  draft.updated_at = decisionRecord.created_at;
};

const auditReviewDecision = ({ audit, context, decisionRecord, draft }) => {
  audit?.({
    tenant_id: context.tenant_id,
    user_id: context.user_id,
    action: "review_decisions.recorded",
    resource_type: "review_decisions",
    resource_id: decisionRecord.id,
    detail: {
      draft_id: draft.id,
      conversation_id: draft.conversation_id,
      decision: decisionRecord.decision,
      review_status: decisionRecord.review_status,
      feedback_status: decisionRecord.feedback_status,
      edited: decisionRecord.decision === reviewDecisionTypes.EDIT,
      candidate_id: decisionRecord.candidate_id,
      human_final_text_recorded: decisionRecord.human_final_text !== "",
      rejection_or_rewrite_reason_recorded:
        decisionRecord.rejection_reason !== "" ||
        decisionRecord.rewrite_reason !== "",
      mock_manual_message_id: decisionRecord.mock_manual_message_id,
      original_draft_preserved: true,
      platform_message_sent: false,
      platform_delivery_status: "not_sent",
      sent_reply_created: false,
      channel_adapter_called: false,
      real_model_network_called: false,
      real_hooks_service_called: false,
      learning_applied: false,
      knowledge_updated: false,
    },
  });
};

export const recordReplyDraftReviewDecision = ({
  context,
  store,
  draftId,
  decision,
  comment = "",
  editedContent = "",
  humanFinalText = "",
  mockManualMessageId = "",
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedDraftId = requireString(draftId, "draftId");
  const normalizedDecision = requireDecision(decision);
  const normalizedComment = normalizeOptionalString(comment);
  const normalizedEditedContent = normalizeOptionalString(editedContent);
  const normalizedHumanFinalText = normalizeOptionalString(humanFinalText);
  const normalizedMockManualMessageId = normalizeOptionalString(
    mockManualMessageId,
  );
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  requireDecisionFields({
    decision: normalizedDecision,
    comment: normalizedComment,
    editedContent: normalizedEditedContent,
  });

  const draft = findVisibleDraft({
    context: authenticatedContext,
    store,
    draftId: normalizedDraftId,
    audit,
  });

  if (!draft) {
    throw new Error("reply draft was not found for the current tenant.");
  }

  const decisions = recordsFor(store, "review_decisions");
  const decisionId = createScopedId(
    "review",
    [
      authenticatedContext.tenant_id,
      normalizedDraftId,
      normalizedDecision,
      decisions.length + 1,
    ],
    decisions,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REVIEW_DECISIONS,
    action: "review_decisions.record",
    resourceType: "review_decisions",
    resourceId: decisionId,
    audit,
  });

  const readModel = decisionReadModel[normalizedDecision];
  const originalAiText = getOriginalAiText(draft);
  const humanFinalTextForDecision = getHumanFinalText({
    decision: normalizedDecision,
    originalAiText,
    editedContent: normalizedEditedContent,
    humanFinalText: normalizedHumanFinalText,
  });
  const decisionRecord = {
    id: decisionId,
    review_decision_id: decisionId,
    tenant_id: authenticatedContext.tenant_id,
    draft_id: draft.id,
    candidate_id: draft.candidate_id ?? "",
    source_candidate_id: draft.candidate_id ?? "",
    conversation_id: draft.conversation_id,
    decision: normalizedDecision,
    review_status: readModel.review_status,
    feedback_status: readModel.feedback_status,
    comment: normalizedComment,
    feedback_reason: normalizedComment,
    rejection_reason:
      normalizedDecision === reviewDecisionTypes.REJECT ? normalizedComment : "",
    rewrite_reason:
      normalizedDecision === reviewDecisionTypes.REQUEST_REWRITE
        ? normalizedComment
        : "",
    edited_content:
      normalizedDecision === reviewDecisionTypes.EDIT ? normalizedEditedContent : "",
    human_final_text: humanFinalTextForDecision,
    mock_manual_message_id:
      normalizedMockManualMessageId || draft.mock_sent_message_id || "",
    reviewed_by_user_id: authenticatedContext.user_id,
    operator_user_id: authenticatedContext.user_id,
    original_ai_text: originalAiText,
    original_draft_content: draft.content,
    original_draft_source: draft.source ?? "manual",
    original_approval_status: draft.approval_status,
    created_at: normalizedCreatedAt,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    sent_reply_created: false,
    channel_adapter_called: false,
    real_model_network_called: false,
    real_hooks_service_called: false,
    learning_applied: false,
    knowledge_updated: false,
  };

  decisions.push(decisionRecord);
  attachDecisionToDraft({ draft, decisionRecord });
  auditReviewDecision({
    audit,
    context: authenticatedContext,
    decisionRecord,
    draft,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    decision: decisionRecord,
    draft,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    message_created: false,
    sent_reply_created: false,
    channel_adapter_called: false,
    real_model_network_called: false,
    real_hooks_service_called: false,
    learning_applied: false,
    knowledge_updated: false,
    automatic_send_allowed: false,
  };
};
