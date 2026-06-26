import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import { confirmAiDraftManualMockSend } from "../src/domain/aiDraftManualSend.js";
import { createManualReplyDraft } from "../src/domain/replyDraft.js";
import {
  recordReplyDraftReviewDecision,
  reviewDecisionTypes,
} from "../src/domain/reviewDecision.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readDraftReviewDecisions,
  readTenantReviewDecisions,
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

test("accept, edit, reject, and request_rewrite decisions are recorded as tenant feedback", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const manualDraft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Manual draft for review.",
    createdAt: "2026-01-01T13:00:00.000Z",
    audit: auditToStore(store),
  });
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T13:01:00.000Z",
    audit: auditToStore(store),
  });

  const accepted = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: manualDraft.draft.id,
    decision: reviewDecisionTypes.ACCEPT,
    comment: "Accept this draft for later manual handling.",
    createdAt: "2026-01-01T13:02:00.000Z",
    audit: auditToStore(store),
  });
  const edited = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Make the wording softer.",
    editedContent: "Edited reply that stays in feedback only.",
    createdAt: "2026-01-01T13:03:00.000Z",
    audit: auditToStore(store),
  });
  const rejected = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: manualDraft.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Reject this wording.",
    createdAt: "2026-01-01T13:04:00.000Z",
    audit: auditToStore(store),
  });
  const rewrite = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    comment: "Needs a safer rewrite later.",
    createdAt: "2026-01-01T13:05:00.000Z",
    audit: auditToStore(store),
  });

  assert.deepEqual(
    store.review_decisions.map((decision) => decision.decision),
    ["accept", "edit", "reject", "request_rewrite"],
  );
  assert.equal(accepted.decision.review_status, "accepted");
  assert.equal(accepted.decision.human_final_text, manualDraft.draft.content);
  assert.equal(accepted.decision.original_ai_text, manualDraft.draft.content);
  assert.equal(accepted.decision.candidate_id, "");
  assert.equal(edited.decision.review_status, "edited");
  assert.equal(edited.decision.candidate_id, suggestion.draft.candidate_id);
  assert.equal(edited.decision.original_ai_text, suggestion.draft.reply_text);
  assert.equal(
    edited.decision.human_final_text,
    "Edited reply that stays in feedback only.",
  );
  assert.equal(edited.decision.edited_content, "Edited reply that stays in feedback only.");
  assert.equal(rejected.decision.review_status, "rejected");
  assert.equal(rejected.decision.human_final_text, "");
  assert.equal(rejected.decision.rejection_reason, "Reject this wording.");
  assert.equal(rewrite.decision.review_status, "rewrite_requested");
  assert.equal(rewrite.decision.rewrite_reason, "Needs a safer rewrite later.");
  assert.equal(rewrite.draft.feedback_status, "rewrite_requested");
  assert.equal(rewrite.decision.operator_user_id, "user_alpha_admin");
  assert.equal(rewrite.decision.platform_message_sent, false);
  assert.equal(rewrite.real_model_network_called, false);
  assert.equal(rewrite.learning_applied, false);
  assert.equal(rewrite.knowledge_updated, false);
});

test("review decisions stay tenant-scoped for reads and writes", () => {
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
    content: "Alpha review draft.",
    audit: auditToStore(store),
  });
  const betaDraft = createManualReplyDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    content: "Beta review draft.",
    audit: auditToStore(store),
  });
  const alphaDecision = recordReplyDraftReviewDecision({
    context: alphaSession,
    store,
    draftId: alphaDraft.draft.id,
    decision: reviewDecisionTypes.ACCEPT,
    audit: auditToStore(store),
  });

  assert.deepEqual(
    readTenantReviewDecisions({ context: alphaSession, store }).map(
      (decision) => decision.id,
    ),
    [alphaDecision.decision.id],
  );
  assert.deepEqual(readTenantReviewDecisions({ context: betaSession, store }), []);
  assert.deepEqual(
    readDraftReviewDecisions({
      context: alphaSession,
      store,
      draftId: betaDraft.draft.id,
    }),
    [],
  );
  assert.throws(
    () =>
      recordReplyDraftReviewDecision({
        context: alphaSession,
        store,
        draftId: betaDraft.draft.id,
        decision: reviewDecisionTypes.REJECT,
        comment: "Cross-tenant reject must fail.",
        audit: auditToStore(store),
      }),
    /reply draft was not found for the current tenant/,
  );
});

test("missing review permissions block recording and reading decisions", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_review",
    tenant_id: "tenant_alpha",
    name: "No Review Decision Access",
    permissions: [
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_review",
    tenant_id: "tenant_alpha",
    name: "Alpha No Review",
    email: "alpha-no-review@example.test",
    phone: "",
    role_ids: ["role_alpha_no_review"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_review",
    roleIds: ["role_alpha_no_review"],
  });
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Review permission draft.",
    audit: auditToStore(store),
  });

  assert.throws(
    () =>
      recordReplyDraftReviewDecision({
        context: session,
        store,
        draftId: draft.draft.id,
        decision: reviewDecisionTypes.ACCEPT,
        audit: auditToStore(store),
      }),
    /missing permission: review_decisions:write/,
  );
  assert.throws(
    () =>
      readTenantReviewDecisions({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: review_decisions:read/,
  );
  assert.equal(store.review_decisions.length, 0);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "review_decisions.record.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("edit decisions preserve the original AI draft audit trail", () => {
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
    createdAt: "2026-01-01T13:20:00.000Z",
    audit: auditToStore(store),
  });
  const originalContent = suggestion.draft.content;
  const originalPromptContext = suggestion.draft.prompt_context;

  const edited = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Human edited without overwriting original suggestion.",
    editedContent: "A human-edited alternative kept only as feedback.",
    createdAt: "2026-01-01T13:21:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(edited.draft.content, originalContent);
  assert.equal(edited.draft.prompt_context, originalPromptContext);
  assert.equal(
    edited.decision.original_draft_content,
    originalContent,
  );
  assert.equal(edited.decision.original_ai_text, originalContent);
  assert.equal(
    edited.decision.human_final_text,
    "A human-edited alternative kept only as feedback.",
  );
  assert.equal(edited.decision.edited_content, "A human-edited alternative kept only as feedback.");
  assert.equal(edited.decision.original_draft_source, "mock_ai_suggestion");
  assert.equal(edited.draft.review_edited_content, "A human-edited alternative kept only as feedback.");
  assert.equal(edited.draft.human_final_text, "A human-edited alternative kept only as feedback.");
});

test("accept and edit decisions do not write messages, sent replies, or call delivery boundaries", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialCounts = {
    messages: store.messages.length,
    reviewDecisions: store.review_decisions.length,
  };
  const draft = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  const accepted = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.ACCEPT,
    audit: auditToStore(store),
  });
  const edited = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    editedContent: "Accepted after a human edit, but still not sent.",
    audit: auditToStore(store),
  });

  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.review_decisions.length, initialCounts.reviewDecisions + 2);
  assert.equal(store.sent_replies, undefined);
  assert.equal(accepted.platform_message_sent, false);
  assert.equal(accepted.sent_reply_created, false);
  assert.equal(accepted.channel_adapter_called, false);
  assert.equal(edited.platform_message_sent, false);
  assert.equal(edited.message_created, false);
  assert.equal(edited.sent_reply_created, false);
  assert.equal(edited.channel_adapter_called, false);
});

test("reject and request_rewrite only record reasons and do not trigger side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const initialCounts = {
    messages: store.messages.length,
    knowledgeItems: store.knowledge_items.length,
    tenantConfigs: store.tenant_configs.length,
    learningProposals: store.learning_proposals.length,
  };
  const draft = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  const rejected = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Unsafe tone for this customer.",
    audit: auditToStore(store),
  });
  const rewrite = recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    comment: "Ask a human to rewrite later.",
    audit: auditToStore(store),
  });

  assert.equal(store.messages.length, initialCounts.messages);
  assert.equal(store.knowledge_items.length, initialCounts.knowledgeItems);
  assert.equal(store.tenant_configs.length, initialCounts.tenantConfigs);
  assert.equal(store.learning_proposals.length, initialCounts.learningProposals);
  assert.equal(rejected.decision.rejection_reason, "Unsafe tone for this customer.");
  assert.equal(rejected.decision.human_final_text, "");
  assert.equal(rewrite.decision.rewrite_reason, "Ask a human to rewrite later.");
  assert.equal(rewrite.decision.human_final_text, "");
  assert.equal(rewrite.message_created, false);
  assert.equal(rewrite.platform_message_sent, false);
  assert.equal(rewrite.learning_applied, false);
  assert.equal(rewrite.knowledge_updated, false);
  assert.equal(store.sent_replies, undefined);
});

test("workbench read model exposes review decision feedback without sent status", () => {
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

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Visible review comment.",
    editedContent: "Visible edited feedback.",
    createdAt: "2026-01-01T13:30:00.000Z",
    audit: auditToStore(store),
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(detail.reply_draft.review_status, "edited");
  assert.equal(detail.reply_draft.feedback_status, "edited");
  assert.equal(detail.reply_draft.review_decision, "edit");
  assert.equal(detail.reply_draft.review_comment, "Visible review comment.");
  assert.equal(detail.reply_draft.review_edited, true);
  assert.equal(detail.reply_draft.edited_content, "Visible edited feedback.");
  assert.equal(detail.reply_draft.feedback_action, "edit");
  assert.equal(detail.reply_draft.feedback_reason, "Visible review comment.");
  assert.equal(detail.reply_draft.feedback_original_ai_text, suggestion.draft.reply_text);
  assert.equal(detail.reply_draft.feedback_human_final_text, "Visible edited feedback.");
  assert.match(detail.reply_draft.feedback_diff_summary, /differs from original AI text/);
  assert.deepEqual(detail.reply_draft.feedback_tracking, {
    status: "edited",
    action: "edit",
    reason: "Visible review comment.",
    draft_id: suggestion.draft.id,
    candidate_id: suggestion.draft.candidate_id,
    original_ai_text: suggestion.draft.reply_text,
    human_final_text: "Visible edited feedback.",
    diff_summary: detail.reply_draft.feedback_diff_summary,
    mock_manual_message_id: "",
    operator_user_id: "user_alpha_admin",
    created_at: "2026-01-01T13:30:00.000Z",
    platform_message_sent: false,
    learning_applied: false,
    knowledge_updated: false,
  });
  assert.equal(detail.reply_draft.platform_delivery_status, "not_sent");
  assert.match(detail.reply_draft.review_delivery_label, /not sent/);
  assert.match(detail.reply_draft.feedback_learning_label, /does not apply autonomous learning/);
  assert.equal(detail.human_handling.review_status, "edited");
  assert.equal(detail.human_handling.feedback_action, "edit");
  assert.equal(detail.human_handling.feedback_human_final_text, "Visible edited feedback.");
  assert.equal(detail.human_handling.reviewed_by_user_id, "user_alpha_admin");
});

test("workbench feedback read model links later mock staff message without sending platform messages", () => {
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

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Adopt after human edit.",
    editedContent: "Human final text for mock send.",
    createdAt: "2026-01-01T13:40:00.000Z",
    audit: auditToStore(store),
  });
  const manualSend = confirmAiDraftManualMockSend({
    context: session,
    store,
    draftId: suggestion.draft.id,
    finalContent: "Human final text for mock send.",
    sentAt: "2026-01-01T13:41:00.000Z",
    audit: auditToStore(store),
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(
    detail.reply_draft.feedback_mock_manual_message_id,
    manualSend.message.id,
  );
  assert.equal(
    detail.reply_draft.feedback_tracking.mock_manual_message_id,
    manualSend.message.id,
  );
  assert.equal(
    detail.human_handling.feedback_mock_manual_message_id,
    manualSend.message.id,
  );
  assert.equal(detail.reply_draft.feedback_tracking.platform_message_sent, false);
  assert.equal(manualSend.message.sent_by_ai, false);
  assert.equal(manualSend.message.raw_payload.platform_message_sent, false);
  assert.equal(
    detail.messages.find((message) => message.id === manualSend.message.id)
      .platform_delivery_status,
    "not_sent",
  );
  assert.equal(store.sent_replies, undefined);
});

test("review decision module has no real AI, learning, hooks, vector, or platform calls", () => {
  const source = readFileSync("src/domain/reviewDecision.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|enqueue|workerStarted/);
  assert.doesNotMatch(source, /knowledge_items\.push|speech_samples\.push/);
  assert.doesNotMatch(source, /tenant_configs\.push|learning_proposals\.push/);
});
