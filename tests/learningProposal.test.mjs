import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import {
  generatePendingLearningProposalDrafts,
  learningProposalReviewDecisions,
  learningProposalReviewStatuses,
  learningProposalStatuses,
  learningProposalTypes,
  readTenantLearningProposalDrafts,
  readTenantLearningProposalReviews,
  recordLearningProposalReviewDecision,
} from "../src/domain/learningProposal.js";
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

const generateAlphaProposals = ({ store, session }) => {
  seedAlphaProposalInputs({ store, session });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T15:10:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals;
};

const seedAlphaProposalInputs = ({ store, session }) => {
  const suggestion = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    createdAt: "2026-01-01T15:00:00.000Z",
    audit: auditToStore(store),
  });
  const manualDraft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Manual wording that will be edited for style analysis.",
    createdAt: "2026-01-01T15:01:00.000Z",
    audit: auditToStore(store),
  });
  const blockedDraft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    content: "Refund and compensation wording needs a staff check.",
    createdAt: "2026-01-01T15:02:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Make the after-sales wording warmer.",
    editedContent: "Warmer human edit kept as feedback only.",
    createdAt: "2026-01-01T15:03:00.000Z",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: manualDraft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: "Shorten the manual wording.",
    editedContent: "Shorter human edit kept as feedback only.",
    createdAt: "2026-01-01T15:04:00.000Z",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: blockedDraft.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Reject because staff must verify refund context.",
    createdAt: "2026-01-01T15:05:00.000Z",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: suggestion.draft.id,
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    comment: "Request rewrite as feedback only.",
    createdAt: "2026-01-01T15:06:00.000Z",
    audit: auditToStore(store),
  });
};

const seedBetaProposalInputs = ({ store, session }) => {
  const firstDraft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_beta_booking",
    content: "Beta rejected draft one.",
    audit: auditToStore(store),
  });
  const secondDraft = createManualReplyDraft({
    context: session,
    store,
    conversationId: "conversation_beta_booking",
    content: "Beta rejected draft two.",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: firstDraft.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Beta-only rejection one.",
    audit: auditToStore(store),
  });
  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: secondDraft.draft.id,
    decision: reviewDecisionTypes.REJECT,
    comment: "Beta-only rejection two.",
    audit: auditToStore(store),
  });
};

test("learning proposal drafts are tenant-scoped and do not mix feedback samples", () => {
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

  seedAlphaProposalInputs({ store, session: alphaSession });
  seedBetaProposalInputs({ store, session: betaSession });

  generatePendingLearningProposalDrafts({
    context: alphaSession,
    store,
    createdAt: "2026-01-01T15:10:00.000Z",
    audit: auditToStore(store),
  });
  generatePendingLearningProposalDrafts({
    context: betaSession,
    store,
    createdAt: "2026-01-01T15:11:00.000Z",
    audit: auditToStore(store),
  });

  const alphaProposals = readTenantLearningProposalDrafts({
    context: alphaSession,
    store,
  });
  const betaProposals = readTenantLearningProposalDrafts({
    context: betaSession,
    store,
  });

  assert.equal(alphaProposals.tenant_id, "tenant_alpha");
  assert.equal(betaProposals.tenant_id, "tenant_beta");
  assert.deepEqual(
    alphaProposals.proposals.map((proposal) => proposal.proposal_type).sort(),
    [learningProposalTypes.KNOWLEDGE_GAP, learningProposalTypes.STYLE_TIP],
  );
  assert.deepEqual(
    betaProposals.proposals.map((proposal) => proposal.proposal_type),
    [learningProposalTypes.KNOWLEDGE_GAP],
  );
  assert.equal(
    alphaProposals.proposals.every((proposal) => proposal.tenant_id === "tenant_alpha"),
    true,
  );
  assert.equal(
    alphaProposals.proposals.every((proposal) =>
      proposal.source_samples.every((sample) => sample.tenant_id === "tenant_alpha"),
    ),
    true,
  );
  assert.equal(
    betaProposals.proposals.every((proposal) =>
      proposal.source_samples.every((sample) => sample.tenant_id === "tenant_beta"),
    ),
    true,
  );
});

test("proposal source_decision_ids can be traced back to review_decisions", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedAlphaProposalInputs({ store, session });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T15:10:00.000Z",
  });

  const tenantDecisionIds = new Set(
    store.review_decisions
      .filter((decision) => decision.tenant_id === "tenant_alpha")
      .map((decision) => decision.review_decision_id),
  );
  const proposals = readTenantLearningProposalDrafts({ context: session, store });

  for (const proposal of proposals.proposals) {
    assert.equal(proposal.source_decision_ids.length, proposal.source_sample_count);
    assert.equal(proposal.source_samples.length, proposal.source_decision_ids.length);
    assert.equal(
      proposal.source_decision_ids.every((decisionId) =>
        tenantDecisionIds.has(decisionId),
      ),
      true,
    );
  }
});

test("proposal drafts default to pending review and are never approved or applied", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedAlphaProposalInputs({ store, session });

  const result = generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T15:10:00.000Z",
  });
  const proposals = readTenantLearningProposalDrafts({ context: session, store });

  assert.equal(result.approved, false);
  assert.equal(result.applied, false);
  assert.equal(
    proposals.proposals.every(
      (proposal) =>
        proposal.status === learningProposalStatuses.PENDING_REVIEW &&
        proposal.approved === false &&
        proposal.applied === false &&
        proposal.apply_action_available === false,
    ),
    true,
  );
  assert.equal(
    proposals.proposals.some((proposal) =>
      ["approved", "applied"].includes(proposal.status),
    ),
    false,
  );
});

test("learning proposal reviews record approve, reject, and needs-more-evidence states without applying", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposals = generateAlphaProposals({ store, session });
  const styleProposal = proposals.find(
    (proposal) => proposal.proposal_type === learningProposalTypes.STYLE_TIP,
  );
  const knowledgeProposal = proposals.find(
    (proposal) => proposal.proposal_type === learningProposalTypes.KNOWLEDGE_GAP,
  );

  const approved = recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: styleProposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Looks useful, but keep it for a later manual application stage.",
    createdAt: "2026-01-01T15:20:00.000Z",
    audit: auditToStore(store),
  });
  const rejected = recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: knowledgeProposal.id,
    decision: learningProposalReviewDecisions.REJECT,
    comment: "The source samples are not enough to justify a knowledge change.",
    createdAt: "2026-01-01T15:21:00.000Z",
    audit: auditToStore(store),
  });
  const needsMoreEvidence = recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: styleProposal.id,
    decision: learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE,
    comment: "Collect more staff edits before reviewing this again.",
    createdAt: "2026-01-01T15:22:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(approved.review.review_status, "approved_for_later");
  assert.equal(rejected.review.review_status, "rejected");
  assert.equal(needsMoreEvidence.review.review_status, "needs_more_evidence");
  assert.equal(approved.applied, false);
  assert.equal(approved.apply_action_available, false);
  assert.equal(approved.knowledge_updated, false);
  assert.equal(approved.model_settings_updated, false);
  assert.equal(needsMoreEvidence.real_training_started, false);
  assert.deepEqual(
    store.learning_proposal_reviews.map((review) => review.decision),
    [
      learningProposalReviewDecisions.APPROVE_FOR_LATER,
      learningProposalReviewDecisions.REJECT,
      learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE,
    ],
  );
});

test("learning proposal review records are tenant-scoped and hidden across tenants", () => {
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
  const alphaProposal = generateAlphaProposals({ store, session: alphaSession })[0];
  seedBetaProposalInputs({ store, session: betaSession });
  generatePendingLearningProposalDrafts({
    context: betaSession,
    store,
    createdAt: "2026-01-01T15:11:00.000Z",
    audit: auditToStore(store),
  });
  const betaProposal = readTenantLearningProposalDrafts({
    context: betaSession,
    store,
  }).proposals[0];

  recordLearningProposalReviewDecision({
    context: alphaSession,
    store,
    learningProposalId: alphaProposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Alpha-only proposal review.",
    audit: auditToStore(store),
  });
  recordLearningProposalReviewDecision({
    context: betaSession,
    store,
    learningProposalId: betaProposal.id,
    decision: learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE,
    comment: "Beta-only proposal review.",
    audit: auditToStore(store),
  });

  const alphaReviews = readTenantLearningProposalReviews({
    context: alphaSession,
    store,
  });
  const betaReviews = readTenantLearningProposalReviews({
    context: betaSession,
    store,
  });

  assert.equal(alphaReviews.tenant_id, "tenant_alpha");
  assert.equal(betaReviews.tenant_id, "tenant_beta");
  assert.equal(alphaReviews.reviews.length, 1);
  assert.equal(betaReviews.reviews.length, 1);
  assert.equal(alphaReviews.reviews[0].tenant_id, "tenant_alpha");
  assert.equal(betaReviews.reviews[0].tenant_id, "tenant_beta");
  assert.throws(
    () =>
      recordLearningProposalReviewDecision({
        context: betaSession,
        store,
        learningProposalId: alphaProposal.id,
        decision: learningProposalReviewDecisions.REJECT,
        comment: "Cross-tenant review must fail.",
      }),
    /learning proposal was not found for the current tenant/,
  );
});

test("missing learning proposal review permissions block reviewing and reading review status", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposal = generateAlphaProposals({ store, session: adminSession })[0];

  store.roles.push({
    id: "role_alpha_proposal_without_reviews",
    tenant_id: "tenant_alpha",
    name: "Proposal Without Reviews",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.WRITE_LEARNING_PROPOSALS,
    ],
  });
  store.users.push({
    id: "user_alpha_proposal_without_reviews",
    tenant_id: "tenant_alpha",
    name: "Alpha Proposal Without Reviews",
    email: "alpha-proposal-without-reviews@example.test",
    phone: "",
    role_ids: ["role_alpha_proposal_without_reviews"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReviewSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_proposal_without_reviews",
    roleIds: ["role_alpha_proposal_without_reviews"],
  });

  assert.throws(
    () =>
      recordLearningProposalReviewDecision({
        context: noReviewSession,
        store,
        learningProposalId: proposal.id,
        decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
        comment: "Should not be allowed.",
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposal_reviews:write/,
  );
  assert.throws(
    () =>
      readTenantLearningProposalReviews({
        context: noReviewSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposal_reviews:read/,
  );
  assert.throws(
    () =>
      readTenantLearningProposalDrafts({
        context: noReviewSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposal_reviews:read/,
  );
  assert.equal(store.learning_proposal_reviews.length, 0);
});

test("approve-for-later review updates only proposal read model and never writes apply targets", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposal = generateAlphaProposals({ store, session })[0];
  const before = {
    knowledgeItems: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    speechSamples: store.speech_samples,
    styleRules: store.style_rules,
    modelSettings: store.model_settings,
    messages: store.messages.length,
    sentReplies: store.sent_replies,
  };

  const result = recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved only for a later manual application stage.",
    createdAt: "2026-01-01T15:20:00.000Z",
    audit: auditToStore(store),
  });
  const reviewedProposal = readTenantLearningProposalDrafts({
    context: session,
    store,
  }).proposals.find((row) => row.id === proposal.id);

  assert.equal(reviewedProposal.review_status, "approved_for_later");
  assert.equal(reviewedProposal.latest_review_decision, "approve_for_later");
  assert.match(reviewedProposal.review_status_label, /not applied now/);
  assert.equal(result.proposal.status, learningProposalStatuses.PENDING_REVIEW);
  assert.equal(result.proposal.applied, false);
  assert.equal(result.proposal.apply_action_available, false);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledgeItems);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.speech_samples, before.speechSamples);
  assert.equal(store.style_rules, before.styleRules);
  assert.equal(store.model_settings, before.modelSettings);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.sent_replies, before.sentReplies);
});

test("reject review keeps the original learning proposal draft", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposal = generateAlphaProposals({ store, session })[0];
  const beforeProposalCount = store.learning_proposals.length;

  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.REJECT,
    comment: "Rejected as too weak, but keep the source proposal for audit.",
    createdAt: "2026-01-01T15:20:00.000Z",
    audit: auditToStore(store),
  });

  const originalProposal = findById(store.learning_proposals, proposal.id);

  assert.equal(store.learning_proposals.length, beforeProposalCount);
  assert.ok(originalProposal);
  assert.equal(originalProposal.id, proposal.id);
  assert.equal(originalProposal.review_status, learningProposalReviewStatuses.REJECTED);
  assert.equal(originalProposal.status, learningProposalStatuses.PENDING_REVIEW);
  assert.equal(originalProposal.applied, false);
});

test("missing learning proposal permissions block reads and draft generation", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedAlphaProposalInputs({ store, session: adminSession });
  store.roles.push({
    id: "role_alpha_feedback_only",
    tenant_id: "tenant_alpha",
    name: "Feedback Only",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
    ],
  });
  store.users.push({
    id: "user_alpha_feedback_only",
    tenant_id: "tenant_alpha",
    name: "Alpha Feedback Only",
    email: "alpha-feedback-only@example.test",
    phone: "",
    role_ids: ["role_alpha_feedback_only"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const feedbackOnlySession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_feedback_only",
    roleIds: ["role_alpha_feedback_only"],
  });

  assert.throws(
    () =>
      readTenantLearningProposalDrafts({
        context: feedbackOnlySession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposals:read/,
  );
  assert.throws(
    () =>
      generatePendingLearningProposalDrafts({
        context: feedbackOnlySession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposals:write/,
  );
  assert.equal(store.learning_proposals.length, 0);
});

test("draft generation does not modify knowledge, merchant config, style, model, messages, or delivery records", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedAlphaProposalInputs({ store, session });
  const before = {
    knowledgeItems: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    speechSamples: store.speech_samples,
    styleRules: store.style_rules,
    modelSettings: store.model_settings,
    messages: store.messages.length,
    sentReplies: store.sent_replies,
  };

  const result = generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T15:10:00.000Z",
  });

  assert.equal(JSON.stringify(store.knowledge_items), before.knowledgeItems);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.speech_samples, before.speechSamples);
  assert.equal(store.style_rules, before.styleRules);
  assert.equal(store.model_settings, before.modelSettings);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(result.knowledge_updated, false);
  assert.equal(result.merchant_config_updated, false);
  assert.equal(result.speech_samples_updated, false);
  assert.equal(result.rules_updated, false);
  assert.equal(result.model_settings_updated, false);
  assert.equal(result.platform_message_sent, false);
});

test("learning proposal module has no real AI calls, training, hooks, vector, or platform send", () => {
  const source = readFileSync("src/domain/learningProposal.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|sent_replies\.push/);
  assert.doesNotMatch(source, /knowledge_items\.push|speech_samples\.push/);
  assert.doesNotMatch(source, /applied:\s*true|real_training_started:\s*true/);
});
