import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  generateLearningProposalChangePreviews,
  readTenantLearningProposalChangePreviews,
} from "../src/domain/learningProposalChangePreview.js";
import {
  generatePendingLearningProposalDrafts,
  learningProposalReviewDecisions,
  learningProposalTypes,
  readTenantLearningProposalDrafts,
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

const createReviewedDraft = ({
  store,
  session,
  conversationId,
  content,
  decision,
  createdAt,
}) => {
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId,
    content,
    createdAt,
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision,
    comment: `Feedback for ${decision}.`,
    editedContent:
      decision === reviewDecisionTypes.EDIT
        ? `Human-edited content for ${content}`
        : "",
    createdAt,
    audit: auditToStore(store),
  });

  return draft;
};

const seedProposalInputs = ({ store, session, conversationId }) => {
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit one.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T16:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T16:01:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Knowledge rejection.",
    decision: reviewDecisionTypes.REJECT,
    createdAt: "2026-01-01T16:02:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite one.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T16:03:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite two.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T16:04:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T16:05:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals;
};

const approveProposal = ({ store, session, proposal, createdAt }) =>
  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved only for an application-before preview.",
    createdAt,
    audit: auditToStore(store),
  });

const proposalByType = (proposals, proposalType) =>
  proposals.find((proposal) => proposal.proposal_type === proposalType);

test("only approve-for-later learning proposals generate change previews", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposals = seedProposalInputs({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });
  const styleProposal = proposalByType(proposals, learningProposalTypes.STYLE_TIP);
  const knowledgeProposal = proposalByType(
    proposals,
    learningProposalTypes.KNOWLEDGE_GAP,
  );
  const ruleProposal = proposalByType(
    proposals,
    learningProposalTypes.RULE_SUGGESTION,
  );

  approveProposal({
    store,
    session,
    proposal: styleProposal,
    createdAt: "2026-01-01T16:06:00.000Z",
  });
  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: knowledgeProposal.id,
    decision: learningProposalReviewDecisions.REJECT,
    comment: "Rejected and must not preview.",
    createdAt: "2026-01-01T16:07:00.000Z",
    audit: auditToStore(store),
  });
  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: ruleProposal.id,
    decision: learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE,
    comment: "Needs more evidence and must not preview.",
    createdAt: "2026-01-01T16:08:00.000Z",
    audit: auditToStore(store),
  });

  const result = generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T16:09:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(result.generated_count, 1);
  assert.equal(result.previews[0].learning_proposal_id, styleProposal.id);
  assert.equal(result.previews[0].target_type, "style_rule");
  assert.equal(store.change_previews.length, 1);
  assert.equal(result.preview_only, true);
});

test("approved proposal previews map deterministic target types and impact checks", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposals = seedProposalInputs({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });

  for (const [index, proposal] of proposals.entries()) {
    approveProposal({
      store,
      session,
      proposal,
      createdAt: `2026-01-01T16:1${index}:00.000Z`,
    });
  }

  const result = generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T16:20:00.000Z",
  });
  const byProposalType = Object.fromEntries(
    result.previews.map((preview) => [preview.proposal_type, preview]),
  );

  assert.equal(byProposalType.style_tip.target_type, "style_rule");
  assert.equal(
    byProposalType.style_tip.impact_checks.affects_fact_knowledge,
    false,
  );
  assert.equal(byProposalType.knowledge_gap.target_type, "knowledge_item");
  assert.equal(
    byProposalType.knowledge_gap.impact_checks.affects_fact_knowledge,
    true,
  );
  assert.equal(byProposalType.rule_suggestion.target_type, "merchant_rule");
  assert.equal(
    byProposalType.rule_suggestion.impact_checks.may_affect_auto_reply_scope,
    true,
  );
  assert.equal(
    result.previews.every(
      (preview) => preview.impact_checks.requires_second_review === true,
    ),
    true,
  );
  assert.ok(
    byProposalType.style_tip.risk_flags.includes("insufficient_source_samples"),
  );
});

test("change previews are tenant-scoped and hidden across tenants", () => {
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
  const alphaStyleProposal = proposalByType(
    seedProposalInputs({
      store,
      session: alphaSession,
      conversationId: "conversation_alpha_booking",
    }),
    learningProposalTypes.STYLE_TIP,
  );
  const betaKnowledgeProposal = proposalByType(
    seedProposalInputs({
      store,
      session: betaSession,
      conversationId: "conversation_beta_booking",
    }),
    learningProposalTypes.KNOWLEDGE_GAP,
  );

  approveProposal({
    store,
    session: alphaSession,
    proposal: alphaStyleProposal,
    createdAt: "2026-01-01T16:06:00.000Z",
  });
  approveProposal({
    store,
    session: betaSession,
    proposal: betaKnowledgeProposal,
    createdAt: "2026-01-01T16:07:00.000Z",
  });

  generateLearningProposalChangePreviews({
    context: alphaSession,
    store,
    createdAt: "2026-01-01T16:08:00.000Z",
  });
  generateLearningProposalChangePreviews({
    context: betaSession,
    store,
    createdAt: "2026-01-01T16:09:00.000Z",
  });

  const alphaRows = readTenantLearningProposalChangePreviews({
    context: alphaSession,
    store,
  });
  const betaRows = readTenantLearningProposalChangePreviews({
    context: betaSession,
    store,
  });

  assert.equal(alphaRows.tenant_id, "tenant_alpha");
  assert.equal(betaRows.tenant_id, "tenant_beta");
  assert.equal(
    alphaRows.previews.every((preview) => preview.tenant_id === "tenant_alpha"),
    true,
  );
  assert.equal(
    betaRows.previews.every((preview) => preview.tenant_id === "tenant_beta"),
    true,
  );
  assert.equal(
    alphaRows.previews.some((preview) => preview.tenant_id === "tenant_beta"),
    false,
  );
});

test("missing change preview permissions block generation and reads", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const styleProposal = proposalByType(
    seedProposalInputs({
      store,
      session: adminSession,
      conversationId: "conversation_alpha_booking",
    }),
    learningProposalTypes.STYLE_TIP,
  );

  approveProposal({
    store,
    session: adminSession,
    proposal: styleProposal,
    createdAt: "2026-01-01T16:06:00.000Z",
  });
  store.roles.push({
    id: "role_alpha_without_preview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Preview",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_preview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Preview",
    email: "alpha-without-preview@example.test",
    phone: "",
    role_ids: ["role_alpha_without_preview"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noPreviewSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_preview",
    roleIds: ["role_alpha_without_preview"],
  });

  assert.throws(
    () =>
      generateLearningProposalChangePreviews({
        context: noPreviewSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: change_previews:write/,
  );
  assert.throws(
    () =>
      readTenantLearningProposalChangePreviews({
        context: noPreviewSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: change_previews:read/,
  );
  assert.equal(store.change_previews.length, 0);
});

test("change preview generation does not write apply targets or expose apply fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const styleProposal = proposalByType(
    seedProposalInputs({
      store,
      session,
      conversationId: "conversation_alpha_booking",
    }),
    learningProposalTypes.STYLE_TIP,
  );
  const before = {
    knowledgeItems: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    speechSamples: store.speech_samples,
    styleRules: store.style_rules,
    modelSettings: store.model_settings,
    messages: store.messages.length,
    sentReplies: store.sent_replies,
  };

  approveProposal({
    store,
    session,
    proposal: styleProposal,
    createdAt: "2026-01-01T16:06:00.000Z",
  });
  const result = generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T16:07:00.000Z",
  });
  const previewKeys = Object.keys(result.previews[0]);

  assert.equal(JSON.stringify(store.knowledge_items), before.knowledgeItems);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.speech_samples, before.speechSamples);
  assert.equal(store.style_rules, before.styleRules);
  assert.equal(store.model_settings, before.modelSettings);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(
    previewKeys.some((key) =>
      ["apply", "apply_at", "applied_by", "applied"].includes(key),
    ),
    false,
  );
  assert.equal(result.knowledge_updated, false);
  assert.equal(result.merchant_config_updated, false);
  assert.equal(result.speech_samples_updated, false);
  assert.equal(result.rules_updated, false);
  assert.equal(result.model_settings_updated, false);
  assert.equal(result.platform_message_sent, false);
});

test("change preview module has no real AI, training, vector, hook, or platform side effects", () => {
  const source = readFileSync("src/domain/learningProposalChangePreview.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|sent_replies\.push/);
  assert.doesNotMatch(source, /knowledge_items\.push|speech_samples\.push/);
  assert.doesNotMatch(source, /tenant_configs\.push|model_settings\.push/);
  assert.doesNotMatch(source, /real_training_started:\s*true/);
});
