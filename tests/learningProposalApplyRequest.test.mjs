import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createLearningProposalApplyRequests,
  learningProposalApplyRequestStatuses,
  readTenantLearningProposalApplyRequests,
} from "../src/domain/learningProposalApplyRequest.js";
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
    createdAt: "2026-01-01T17:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T17:01:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Knowledge rejection.",
    decision: reviewDecisionTypes.REJECT,
    createdAt: "2026-01-01T17:02:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite one.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T17:03:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite two.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T17:04:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T17:05:00.000Z",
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
    comment: "Approved for later manual application request review only.",
    createdAt,
    audit: auditToStore(store),
  });

const proposalByType = (proposals, proposalType) =>
  proposals.find((proposal) => proposal.proposal_type === proposalType);

test("apply request statuses express only final-confirmation gate states", () => {
  assert.deepEqual(
    Object.values(learningProposalApplyRequestStatuses).sort(),
    [
      "blocked",
      "cancelled",
      "confirmed_for_later_execution",
      "pending_final_confirmation",
    ],
  );
  assert.equal(
    Object.values(learningProposalApplyRequestStatuses).some((status) =>
      ["applied", "active", "synced", "live"].includes(status),
    ),
    false,
  );
});

test("apply requests require approve-for-later proposal and existing change preview", () => {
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

  approveProposal({
    store,
    session,
    proposal: styleProposal,
    createdAt: "2026-01-01T17:06:00.000Z",
  });
  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: knowledgeProposal.id,
    decision: learningProposalReviewDecisions.REJECT,
    comment: "Rejected and must not create an application request.",
    createdAt: "2026-01-01T17:07:00.000Z",
    audit: auditToStore(store),
  });

  const beforePreview = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T17:08:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(beforePreview.created_count, 0);
  assert.equal(store.learning_proposal_apply_requests.length, 0);

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T17:09:00.000Z",
    audit: auditToStore(store),
  });
  const afterPreview = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T17:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(afterPreview.created_count, 1);
  assert.equal(afterPreview.requests[0].learning_proposal_id, styleProposal.id);
  assert.equal(
    afterPreview.requests[0].request_status,
    learningProposalApplyRequestStatuses.PENDING_FINAL_CONFIRMATION,
  );
  assert.equal(afterPreview.requests[0].confirmation_required, true);
  assert.match(
    afterPreview.requests[0].confirmation_summary,
    /Final human confirmation is required/,
  );
  assert.equal(afterPreview.effective_change_created, false);
});

test("apply request read model is tenant-scoped and shows proposal plus preview context", () => {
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
  const alphaProposal = proposalByType(
    seedProposalInputs({
      store,
      session: alphaSession,
      conversationId: "conversation_alpha_booking",
    }),
    learningProposalTypes.STYLE_TIP,
  );
  const betaProposal = proposalByType(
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
    proposal: alphaProposal,
    createdAt: "2026-01-01T17:06:00.000Z",
  });
  approveProposal({
    store,
    session: betaSession,
    proposal: betaProposal,
    createdAt: "2026-01-01T17:07:00.000Z",
  });
  generateLearningProposalChangePreviews({
    context: alphaSession,
    store,
    createdAt: "2026-01-01T17:08:00.000Z",
  });
  generateLearningProposalChangePreviews({
    context: betaSession,
    store,
    createdAt: "2026-01-01T17:09:00.000Z",
  });
  createLearningProposalApplyRequests({
    context: alphaSession,
    store,
    createdAt: "2026-01-01T17:10:00.000Z",
  });
  createLearningProposalApplyRequests({
    context: betaSession,
    store,
    createdAt: "2026-01-01T17:11:00.000Z",
  });

  const alphaRows = readTenantLearningProposalApplyRequests({
    context: alphaSession,
    store,
  });
  const betaRows = readTenantLearningProposalApplyRequests({
    context: betaSession,
    store,
  });

  assert.equal(alphaRows.tenant_id, "tenant_alpha");
  assert.equal(betaRows.tenant_id, "tenant_beta");
  assert.equal(alphaRows.requests.length, 1);
  assert.equal(betaRows.requests.length, 1);
  assert.equal(alphaRows.requests[0].tenant_id, "tenant_alpha");
  assert.equal(betaRows.requests[0].tenant_id, "tenant_beta");
  assert.equal(alphaRows.requests[0].source_proposal.title, alphaProposal.title);
  assert.equal(
    alphaRows.requests[0].change_preview.target_type,
    "style_rule",
  );
  assert.equal(
    betaRows.requests[0].change_preview.target_type,
    "knowledge_item",
  );
  assert.equal(alphaRows.requests[0].risk_acknowledgement.acknowledged, false);
});

test("missing apply request permissions block creation and reads", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposal = proposalByType(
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
    proposal,
    createdAt: "2026-01-01T17:06:00.000Z",
  });
  generateLearningProposalChangePreviews({
    context: adminSession,
    store,
    createdAt: "2026-01-01T17:07:00.000Z",
  });

  store.roles.push({
    id: "role_alpha_without_apply_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Apply Requests",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_apply_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Apply Requests",
    email: "alpha-without-apply-requests@example.test",
    phone: "",
    role_ids: ["role_alpha_without_apply_requests"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noApplyRequestSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_apply_requests",
    roleIds: ["role_alpha_without_apply_requests"],
  });

  assert.throws(
    () =>
      createLearningProposalApplyRequests({
        context: noApplyRequestSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposal_apply_requests:write/,
  );
  assert.throws(
    () =>
      readTenantLearningProposalApplyRequests({
        context: noApplyRequestSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposal_apply_requests:read/,
  );
  assert.equal(store.learning_proposal_apply_requests.length, 0);
});

test("apply requests do not write effective targets or expose effective fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const proposal = proposalByType(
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
    proposal,
    createdAt: "2026-01-01T17:06:00.000Z",
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T17:07:00.000Z",
  });
  const result = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T17:08:00.000Z",
  });
  const requestKeys = Object.keys(result.requests[0]);

  assert.equal(JSON.stringify(store.knowledge_items), before.knowledgeItems);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.speech_samples, before.speechSamples);
  assert.equal(store.style_rules, before.styleRules);
  assert.equal(store.model_settings, before.modelSettings);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(
    requestKeys.some((key) =>
      [
        "applied_at",
        "applied_by",
        "activated_at",
        "activated_by",
        "synced_at",
        "synced_by",
        "live_at",
      ].includes(key),
    ),
    false,
  );
  assert.equal(
    ["applied", "active", "synced", "live"].includes(
      result.requests[0].request_status,
    ),
    false,
  );
  assert.equal(result.knowledge_updated, false);
  assert.equal(result.merchant_config_updated, false);
  assert.equal(result.speech_samples_updated, false);
  assert.equal(result.rules_updated, false);
  assert.equal(result.model_settings_updated, false);
  assert.equal(result.messages_written, false);
  assert.equal(result.platform_message_sent, false);
});

test("apply request module has no real AI, training, vector, hook, or platform side effects", () => {
  const source = readFileSync("src/domain/learningProposalApplyRequest.js", "utf8");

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
