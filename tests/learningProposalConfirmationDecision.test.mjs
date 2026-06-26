import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  confirmationDecisionTypes,
  readTenantLearningProposalConfirmationDecisions,
  recordLearningProposalConfirmationDecision,
} from "../src/domain/learningProposalConfirmationDecision.js";
import {
  createLearningProposalApplyRequests,
  learningProposalApplyRequestStatuses,
  readTenantLearningProposalApplyRequests,
} from "../src/domain/learningProposalApplyRequest.js";
import { generateLearningProposalChangePreviews } from "../src/domain/learningProposalChangePreview.js";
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
    createdAt: "2026-01-01T18:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T18:01:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Knowledge rejection.",
    decision: reviewDecisionTypes.REJECT,
    createdAt: "2026-01-01T18:02:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite one.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T18:03:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite two.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T18:04:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T18:05:00.000Z",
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
    comment: "Approved for later manual confirmation only.",
    createdAt,
    audit: auditToStore(store),
  });

const proposalByType = (proposals, proposalType) =>
  proposals.find((proposal) => proposal.proposal_type === proposalType);

const seedApplyRequests = ({
  store,
  session,
  conversationId,
  proposalTypes = [learningProposalTypes.STYLE_TIP],
}) => {
  const proposals = seedProposalInputs({ store, session, conversationId });

  for (const [index, proposalType] of proposalTypes.entries()) {
    approveProposal({
      store,
      session,
      proposal: proposalByType(proposals, proposalType),
      createdAt: `2026-01-01T18:1${index}:00.000Z`,
    });
  }

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T18:20:00.000Z",
    audit: auditToStore(store),
  });

  return createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T18:21:00.000Z",
    audit: auditToStore(store),
  }).requests;
};

const assertNoEffectiveFields = (record) => {
  assert.equal(
    Object.keys(record).some((key) =>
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
};

test("confirmation decision values and request statuses stay gate-only", () => {
  assert.deepEqual(Object.values(confirmationDecisionTypes).sort(), [
    "block_request",
    "cancel_request",
    "confirm_for_later_execution",
  ]);
  assert.equal(
    Object.values(confirmationDecisionTypes).some((decision) =>
      ["applied", "activated", "synced", "live"].includes(decision),
    ),
    false,
  );
  assert.ok(
    Object.values(learningProposalApplyRequestStatuses).includes(
      "confirmed_for_later_execution",
    ),
  );
});

test("only pending apply requests can record a final confirmation decision", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const [request] = seedApplyRequests({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });

  const confirmed = recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Human confirmed only for a later execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T18:22:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(
    confirmed.request.request_status,
    learningProposalApplyRequestStatuses.CONFIRMED_FOR_LATER_EXECUTION,
  );
  assert.equal(confirmed.decision.audit_lock.locked, true);
  assert.throws(
    () =>
      recordLearningProposalConfirmationDecision({
        context: session,
        store,
        applyRequestId: request.id,
        decision: confirmationDecisionTypes.BLOCK_REQUEST,
        decisionReason: "Second decision must be rejected.",
        createdAt: "2026-01-01T18:23:00.000Z",
        audit: auditToStore(store),
      }),
    /only pending final-confirmation requests can be decided/,
  );
  assert.equal(store.learning_proposal_confirmation_decisions.length, 1);
});

test("risk acknowledgement is required before confirming risky previews", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const [request] = seedApplyRequests({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });

  assert.throws(
    () =>
      recordLearningProposalConfirmationDecision({
        context: session,
        store,
        applyRequestId: request.id,
        decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
        decisionReason: "Missing risk acknowledgement.",
        createdAt: "2026-01-01T18:22:00.000Z",
        audit: auditToStore(store),
      }),
    /risk acknowledgement is required/,
  );

  const blocked = recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.BLOCK_REQUEST,
    decisionReason: "Risk remains unacknowledged, so keep the chain blocked.",
    createdAt: "2026-01-01T18:23:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(blocked.request.request_status, "blocked");
  assert.equal(blocked.decision.risk_acknowledged, false);
  assert.equal(blocked.decision.audit_lock.locked, true);
});

test("confirmation decisions are tenant-scoped and hidden across tenants", () => {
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
  const [alphaRequest] = seedApplyRequests({
    store,
    session: alphaSession,
    conversationId: "conversation_alpha_booking",
  });
  const [betaRequest] = seedApplyRequests({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
    proposalTypes: [learningProposalTypes.KNOWLEDGE_GAP],
  });

  recordLearningProposalConfirmationDecision({
    context: alphaSession,
    store,
    applyRequestId: alphaRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Alpha confirms for later review only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T18:22:00.000Z",
  });
  recordLearningProposalConfirmationDecision({
    context: betaSession,
    store,
    applyRequestId: betaRequest.id,
    decision: confirmationDecisionTypes.CANCEL_REQUEST,
    decisionReason: "Beta cancels this request.",
    createdAt: "2026-01-01T18:23:00.000Z",
  });

  const alphaRows = readTenantLearningProposalConfirmationDecisions({
    context: alphaSession,
    store,
  });
  const betaRows = readTenantLearningProposalConfirmationDecisions({
    context: betaSession,
    store,
  });

  assert.equal(alphaRows.tenant_id, "tenant_alpha");
  assert.equal(betaRows.tenant_id, "tenant_beta");
  assert.equal(alphaRows.decisions.length, 1);
  assert.equal(betaRows.decisions.length, 1);
  assert.equal(alphaRows.decisions[0].tenant_id, "tenant_alpha");
  assert.equal(betaRows.decisions[0].tenant_id, "tenant_beta");
  assert.equal(alphaRows.decisions[0].apply_request_id, alphaRequest.id);
  assert.equal(betaRows.decisions[0].apply_request_id, betaRequest.id);
  assert.throws(
    () =>
      recordLearningProposalConfirmationDecision({
        context: betaSession,
        store,
        applyRequestId: alphaRequest.id,
        decision: confirmationDecisionTypes.BLOCK_REQUEST,
        decisionReason: "Cross-tenant write must fail.",
        createdAt: "2026-01-01T18:24:00.000Z",
      }),
    /apply request was not found for the current tenant/,
  );
});

test("missing confirmation decision permissions block creation and reads", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const [request] = seedApplyRequests({
    store,
    session: adminSession,
    conversationId: "conversation_alpha_booking",
  });

  store.roles.push({
    id: "role_alpha_without_confirmation_decisions",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Confirmation Decisions",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
      permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_confirmation_decisions",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Confirmation Decisions",
    email: "alpha-without-confirmation-decisions@example.test",
    phone: "",
    role_ids: ["role_alpha_without_confirmation_decisions"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noDecisionSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_confirmation_decisions",
    roleIds: ["role_alpha_without_confirmation_decisions"],
  });

  assert.throws(
    () =>
      recordLearningProposalConfirmationDecision({
        context: noDecisionSession,
        store,
        applyRequestId: request.id,
        decision: confirmationDecisionTypes.BLOCK_REQUEST,
        decisionReason: "Missing permission.",
        createdAt: "2026-01-01T18:22:00.000Z",
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposal_confirmation_decisions:write/,
  );
  assert.throws(
    () =>
      readTenantLearningProposalConfirmationDecisions({
        context: noDecisionSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_proposal_confirmation_decisions:read/,
  );
  assert.equal(store.learning_proposal_confirmation_decisions.length, 0);
});

test("confirmation decisions update only gate and audit read models", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const requests = seedApplyRequests({
    store,
    session,
    conversationId: "conversation_alpha_booking",
    proposalTypes: [
      learningProposalTypes.STYLE_TIP,
      learningProposalTypes.KNOWLEDGE_GAP,
      learningProposalTypes.RULE_SUGGESTION,
    ],
  });
  const before = {
    knowledgeItems: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    speechSamples: store.speech_samples,
    styleRules: store.style_rules,
    modelSettings: store.model_settings,
    messages: store.messages.length,
    sentReplies: store.sent_replies,
  };

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: requests[0].id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirm gate only after risk acknowledgement.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T18:22:00.000Z",
  });
  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: requests[1].id,
    decision: confirmationDecisionTypes.CANCEL_REQUEST,
    decisionReason: "Cancel gate request before any future execution.",
    createdAt: "2026-01-01T18:23:00.000Z",
  });
  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: requests[2].id,
    decision: confirmationDecisionTypes.BLOCK_REQUEST,
    decisionReason: "Block high-risk request for future review.",
    createdAt: "2026-01-01T18:24:00.000Z",
  });

  const decisions = readTenantLearningProposalConfirmationDecisions({
    context: session,
    store,
  }).decisions;
  const requestRows = readTenantLearningProposalApplyRequests({
    context: session,
    store,
  }).requests;

  assert.equal(JSON.stringify(store.knowledge_items), before.knowledgeItems);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.speech_samples, before.speechSamples);
  assert.equal(store.style_rules, before.styleRules);
  assert.equal(store.model_settings, before.modelSettings);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(decisions.length, 3);
  assert.equal(
    requestRows.every((request) => request.confirmation_decision_recorded),
    true,
  );
  assert.equal(
    requestRows.every((request) => request.audit_lock.locked),
    true,
  );
  assert.equal(
    decisions.every((decision) => decision.effective_change_created === false),
    true,
  );
  assert.equal(
    decisions.every((decision) => decision.platform_message_sent === false),
    true,
  );

  for (const decision of decisions) {
    assertNoEffectiveFields(decision);
  }

  for (const request of requestRows) {
    assertNoEffectiveFields(request);
  }
});

test("confirmation decision module has no real AI, training, vector, hook, or platform side effects", () => {
  const source = readFileSync(
    "src/domain/learningProposalConfirmationDecision.js",
    "utf8",
  );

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
