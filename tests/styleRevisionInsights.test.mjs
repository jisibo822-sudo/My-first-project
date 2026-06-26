import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import { runMockReplySafetyCheck } from "../src/domain/replySafety.js";
import { recordReplyDraftReviewDecision, reviewDecisionTypes } from "../src/domain/reviewDecision.js";
import {
  buildStyleRevisionInsights,
  readTenantStyleRevisionInsights,
} from "../src/domain/styleRevisionInsights.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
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

const seedAlphaReviewDecisions = ({ store, session }) => {
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-03T10:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Human made the reply warmer and verification-first.",
    editedContent:
      "Thanks for your patience. I will first verify the after-sales record, then carefully confirm the next step with you.",
    createdAt: "2026-01-03T10:01:00.000Z",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    comment: "Avoid sounding like refund is guaranteed.",
    createdAt: "2026-01-03T10:02:00.000Z",
    audit: auditToStore(store),
  });

  return suggestion;
};

test("style revision insights summarize human edit style differences with traceable evidence", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAlphaReviewDecisions({ store, session });

  const boundary = readTenantStyleRevisionInsights({
    context: session,
    store,
    audit: auditToStore(store),
  });
  const insights = boundary.style_revision_insights;

  assert.equal(boundary.tenant_id, "tenant_alpha");
  assert.equal(insights.summary_status, "style_revision_insights_available");
  assert.equal(insights.source_review_decision_count, 2);
  assert.equal(insights.edited_decision_count, 1);
  assert.equal(insights.rejected_or_rewrite_count, 1);
  assert.ok(insights.common_replaced_expressions.length > 0);
  assert.equal(
    insights.common_replaced_expressions[0].evidence_refs[0].resource_type,
    "review_decisions",
  );
  assert.equal(
    insights.adopted_opening_patterns[0].value,
    "Thanks for your patience I will",
  );
  assert.equal(
    insights.rejection_rewrite_reason_summary[0].value,
    "Avoid sounding like refund is guaranteed.",
  );
  assert.deepEqual(
    insights.edit_length_and_tone_deltas[0].human_final_tone_labels,
    ["polite", "staff_confirmed", "careful"],
  );
  assert.equal(boundary.style_learning_candidates.length, 2);
  assert.equal(
    boundary.style_learning_candidates.every(
      (candidate) =>
        candidate.status === "needs_human_review" &&
        candidate.source_decision_ids.length === 1 &&
        candidate.evidence_refs[0].resource_type === "review_decisions",
    ),
    true,
  );
});

test("style revision insights are tenant-scoped and never mix merchants", () => {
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
  seedAlphaReviewDecisions({ store, session: alphaSession });
  const betaSuggestion = createMockAiSuggestionDraft({
    context: betaSession,
    store,
    conversationId: "conversation_beta_booking",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: betaSession,
    store,
    draftId: betaSuggestion.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Beta-only wording issue.",
    audit: auditToStore(store),
  });

  const alphaBoundary = readTenantStyleRevisionInsights({
    context: alphaSession,
    store,
  });
  const betaBoundary = readTenantStyleRevisionInsights({
    context: betaSession,
    store,
  });

  assert.equal(
    alphaBoundary.style_revision_insights.evidence_refs.some((ref) =>
      ref.resource_id.includes("beta"),
    ),
    false,
  );
  assert.equal(betaBoundary.style_revision_insights.source_review_decision_count, 1);
  assert.equal(
    betaBoundary.style_revision_insights.rejection_rewrite_reason_summary[0].value,
    "Beta-only wording issue.",
  );
});

test("missing review decision read permission blocks style revision insights", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_revision_read",
    tenant_id: "tenant_alpha",
    name: "No Revision Read",
    permissions: [permissions.READ_CONVERSATIONS],
  });
  store.users.push({
    id: "user_alpha_no_revision_read",
    tenant_id: "tenant_alpha",
    name: "Alpha No Revision Read",
    email: "alpha-no-revision-read@example.test",
    phone: "",
    role_ids: ["role_alpha_no_revision_read"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_revision_read",
    roleIds: ["role_alpha_no_revision_read"],
  });

  assert.throws(
    () =>
      readTenantStyleRevisionInsights({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: review_decisions:read/,
  );
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "style_revision_insights.read.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("style revision insight builder has a safe empty state and only needs review decisions", () => {
  const result = buildStyleRevisionInsights({
    tenantId: "tenant_alpha",
    reviewDecisions: [],
  });

  assert.equal(
    result.style_revision_insights.summary_status,
    "no_review_decisions",
  );
  assert.deepEqual(result.style_revision_insights.common_replaced_expressions, []);
  assert.deepEqual(result.style_learning_candidates, []);
  assert.equal(result.style_revision_insights.fact_source_allowed, false);
  assert.equal(result.style_revision_insights.training_used, false);
  assert.equal(result.style_revision_insights.automatic_send_allowed, false);
});

test("style revision insights are read-only and do not alter drafts, facts, hooks, samples, or sends", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const suggestion = seedAlphaReviewDecisions({ store, session });
  const originalDraftContent = suggestion.draft.content;
  const originalPromptContext = suggestion.draft.prompt_context;
  const before = {
    reviewDecisions: store.review_decisions.length,
    knowledgeItems: store.knowledge_items.length,
    speechSamples: store.speech_samples.length,
    toneProfiles: store.merchant_tone_profiles.length,
    messages: store.messages.length,
    hookResults: store.hook_results.length,
    sentReplies: store.sent_replies,
  };

  const boundary = readTenantStyleRevisionInsights({
    context: session,
    store,
    audit: auditToStore(store),
  });
  const safety = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: suggestion.draft.id,
    checkedAt: "2026-01-03T10:03:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(suggestion.draft.content, originalDraftContent);
  assert.equal(suggestion.draft.prompt_context, originalPromptContext);
  assert.equal("style_application_context" in suggestion.draft.prompt_context, true);
  assert.equal("style_revision_insights" in suggestion.draft.prompt_context, false);
  assert.equal("style_learning_candidates" in suggestion.draft.prompt_context, false);
  assert.equal(store.review_decisions.length, before.reviewDecisions);
  assert.equal(store.knowledge_items.length, before.knowledgeItems);
  assert.equal(store.speech_samples.length, before.speechSamples);
  assert.equal(store.merchant_tone_profiles.length, before.toneProfiles);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.hook_results.length, before.hookResults + 1);
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(boundary.fact_source_allowed, false);
  assert.equal(boundary.training_used, false);
  assert.equal(boundary.vector_store_used, false);
  assert.equal(boundary.real_model_network_called, false);
  assert.equal(boundary.automatic_send_allowed, false);
  assert.equal(boundary.sent_replies_written, false);
  assert.equal(boundary.applied_to_speech_samples, false);
  assert.equal(safety.result.requires_human_review, true);
  assert.equal(safety.result.automatic_send_allowed, false);
});

test("workbench exposes Phase 6.3 boundary without changing existing style reference", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedAlphaReviewDecisions({ store, session });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(
    detail.style_revision_learning_boundary.style_revision_insights
      .summary_status,
    "style_revision_insights_available",
  );
  assert.equal(
    detail.style_revision_learning_boundary.style_reference_only,
    true,
  );
  assert.equal(
    detail.style_revision_learning_boundary.applied_to_speech_samples,
    false,
  );
  assert.equal(detail.style_reference.style_feature_summary.training_used, false);
  assert.equal(detail.human_handling.requires_human_review, true);
  assert.equal(detail.human_handling.automatic_send_allowed, false);
});

test("style revision insight module has no real AI, learning writer, hooks, vector, or platform calls", () => {
  const source = readFileSync("src/domain/styleRevisionInsights.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|sent_replies\.push/);
  assert.doesNotMatch(
    source,
    /knowledge_items\.push|speech_samples\.push|merchant_tone_profiles\.push/,
  );
  assert.doesNotMatch(
    source,
    /learning_proposals\.push|rules\.push|enqueue|workerStarted/,
  );
});
