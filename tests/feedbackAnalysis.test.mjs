import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import {
  readTenantFeedbackQualitySummary,
  readTenantFeedbackSamples,
} from "../src/domain/feedbackAnalysis.js";
import { createManualReplyDraft } from "../src/domain/replyDraft.js";
import {
  recordReplyDraftReviewDecision,
  reviewDecisionTypes,
} from "../src/domain/reviewDecision.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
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

const seedAlphaFeedback = ({ store, session }) => {
  const manualDraft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Manual draft for quality analysis.",
    createdAt: "2026-01-01T14:00:00.000Z",
    audit: auditToStore(store),
  });
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T14:01:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: manualDraft.draft.id,
    decision: reviewDecisionTypes.ACCEPT,
    createdAt: "2026-01-01T14:02:00.000Z",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Human softened the mock AI wording.",
    editedContent: "Human edit kept as feedback, not sent.",
    createdAt: "2026-01-01T14:03:00.000Z",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Reject this wording for quality analysis.",
    createdAt: "2026-01-01T14:04:00.000Z",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: manualDraft.draft.id,
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    comment: "Rewrite later, but do not trigger a model.",
    createdAt: "2026-01-01T14:05:00.000Z",
    audit: auditToStore(store),
  });

  return { manualDraft, suggestion };
};

test("feedback summary counts decisions and quality metrics from tenant review_decisions", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAlphaFeedback({ store, session });

  const summary = readTenantFeedbackQualitySummary({
    context: session,
    store,
    audit: auditToStore(store),
  });

  assert.equal(summary.tenant_id, "tenant_alpha");
  assert.equal(summary.total_samples, 4);
  assert.deepEqual(summary.decision_counts, {
    accept: 1,
    edit: 1,
    reject: 1,
    request_rewrite: 1,
  });
  assert.deepEqual(summary.source_counts, {
    manual: 2,
    mock_ai_suggestion: 2,
  });
  assert.equal(summary.quality_metrics.accept_rate, 0.25);
  assert.equal(summary.quality_metrics.edit_rate, 0.25);
  assert.equal(summary.quality_metrics.reject_rate, 0.25);
  assert.equal(summary.quality_metrics.request_rewrite_rate, 0.25);
  assert.equal(summary.learning_boundary.autonomous_learning_applied, false);
  assert.equal(summary.learning_boundary.knowledge_updated, false);
  assert.equal(summary.learning_boundary.platform_messages_sent, false);
});

test("feedback summary and samples are tenant-scoped and do not mix merchants", () => {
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
  seedAlphaFeedback({ store, session: alphaSession });
  const betaDraft = createManualReplyDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    content: "Beta quality sample.",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: betaSession,
    store,
    draftId: betaDraft.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Beta-only rejection.",
    audit: auditToStore(store),
  });

  const alphaSummary = readTenantFeedbackQualitySummary({
    context: alphaSession,
    store,
  });
  const betaSummary = readTenantFeedbackQualitySummary({
    context: betaSession,
    store,
  });
  const alphaSamples = readTenantFeedbackSamples({
    context: alphaSession,
    store,
  });
  const betaSamples = readTenantFeedbackSamples({
    context: betaSession,
    store,
  });

  assert.equal(alphaSummary.total_samples, 4);
  assert.equal(alphaSummary.decision_counts.reject, 1);
  assert.equal(betaSummary.total_samples, 1);
  assert.equal(betaSummary.decision_counts.reject, 1);
  assert.equal(alphaSamples.samples.every((sample) => sample.tenant_id === "tenant_alpha"), true);
  assert.equal(betaSamples.samples.every((sample) => sample.tenant_id === "tenant_beta"), true);
});

test("missing feedback read permission blocks summary and sample read models", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_feedback_read",
    tenant_id: "tenant_alpha",
    name: "No Feedback Read",
    permissions: [
      permissions.READ_CONVERSATIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_feedback_read",
    tenant_id: "tenant_alpha",
    name: "Alpha No Feedback Read",
    email: "alpha-no-feedback-read@example.test",
    phone: "",
    role_ids: ["role_alpha_no_feedback_read"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_feedback_read",
    roleIds: ["role_alpha_no_feedback_read"],
  });

  assert.throws(
    () =>
      readTenantFeedbackQualitySummary({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: review_decisions:read/,
  );
  assert.throws(
    () =>
      readTenantFeedbackSamples({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: review_decisions:read/,
  );
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "feedback_analysis.read.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("feedback samples preserve original AI draft and human edit relationship", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const { suggestion } = seedAlphaFeedback({ store, session });

  const samples = readTenantFeedbackSamples({ context: session, store });
  const editSample = samples.samples.find(
    (sample) => sample.decision === reviewDecisionTypes.EDIT,
  );

  assert.equal(editSample.draft_source, "mock_ai_suggestion");
  assert.equal(editSample.draft_id, suggestion.draft.id);
  assert.equal(editSample.conversation_id, suggestion.draft.conversation_id);
  assert.equal(editSample.original_draft_content, suggestion.draft.content);
  assert.equal(editSample.human_edited_content, "Human edit kept as feedback, not sent.");
  assert.deepEqual(editSample.editable_feedback_pair, {
    original_draft_content: suggestion.draft.content,
    human_edited_content: "Human edit kept as feedback, not sent.",
  });
  assert.equal(editSample.preserves_original_draft, true);
});

test("feedback analysis is read-only and does not apply learning or platform send", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedAlphaFeedback({ store, session });
  const before = {
    reviewDecisions: store.review_decisions.length,
    messages: store.messages.length,
    knowledgeItems: store.knowledge_items.length,
    speechSamples: store.speech_samples?.length ?? 0,
    sentReplies: store.sent_replies,
  };

  const samples = readTenantFeedbackSamples({ context: session, store });
  const summary = readTenantFeedbackQualitySummary({ context: session, store });

  assert.equal(store.review_decisions.length, before.reviewDecisions);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.knowledge_items.length, before.knowledgeItems);
  assert.equal(store.speech_samples?.length ?? 0, before.speechSamples);
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(summary.learning_boundary.speech_samples_updated, false);
  assert.equal(summary.learning_boundary.rules_updated, false);
  assert.equal(summary.learning_boundary.model_config_updated, false);
  assert.equal(samples.samples.every((sample) => sample.learning_applied === false), true);
  assert.equal(
    samples.samples.every((sample) => sample.platform_message_sent === false),
    true,
  );
});

test("feedback analysis module has no real AI, learning writer, hooks, vector, or platform calls", () => {
  const source = readFileSync("src/domain/feedbackAnalysis.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|sent_replies\.push/);
  assert.doesNotMatch(source, /knowledge_items\.push|speech_samples\.push/);
});
