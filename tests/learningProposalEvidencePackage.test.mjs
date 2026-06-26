import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  learningEvidenceChainStatuses,
  readTenantLearningEvidencePackages,
} from "../src/domain/learningProposalEvidencePackage.js";
import {
  confirmationDecisionTypes,
  recordLearningProposalConfirmationDecision,
} from "../src/domain/learningProposalConfirmationDecision.js";
import {
  createLearningProposalApplyRequests,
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
};

const seedProposalInputs = ({ store, session, conversationId }) => {
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit one.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T19:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T19:01:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Knowledge rejection.",
    decision: reviewDecisionTypes.REJECT,
    createdAt: "2026-01-01T19:02:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite one.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T19:03:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Rule rewrite two.",
    decision: reviewDecisionTypes.REQUEST_REWRITE,
    createdAt: "2026-01-01T19:04:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T19:05:00.000Z",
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
    comment: "Approved for later review only; no effective write.",
    createdAt,
    audit: auditToStore(store),
  });

const proposalByType = (proposals, proposalType) =>
  proposals.find((proposal) => proposal.proposal_type === proposalType);

const packageByProposal = (packages, proposal) =>
  packages.find((item) => item.learning_proposal_id === proposal.id);

const assertNoEffectiveFields = (record) => {
  const forbiddenFields = [
    "applied_at",
    "applied_by",
    "activated_at",
    "synced_at",
    "live_at",
  ];

  assert.equal(
    Object.keys(record).some((key) => forbiddenFields.includes(key)),
    false,
  );
};

test("evidence package chain statuses use audit-only values", () => {
  assert.deepEqual(Object.values(learningEvidenceChainStatuses).sort(), [
    "blocked",
    "cancelled",
    "confirmed_for_later_execution",
    "draft_only",
    "incomplete",
    "previewed",
    "requested",
    "reviewed",
  ]);
  assert.equal(
    Object.values(learningEvidenceChainStatuses).some((status) =>
      ["applied", "active", "synced", "live"].includes(status),
    ),
    false,
  );
});

test("evidence packages are tenant-scoped and hidden across tenants", () => {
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

  seedProposalInputs({
    store,
    session: alphaSession,
    conversationId: "conversation_alpha_booking",
  });
  seedProposalInputs({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  const alphaPackages = readTenantLearningEvidencePackages({
    context: alphaSession,
    store,
    generatedAt: "2026-01-01T19:30:00.000Z",
  });
  const betaPackages = readTenantLearningEvidencePackages({
    context: betaSession,
    store,
    generatedAt: "2026-01-01T19:30:00.000Z",
  });

  assert.equal(alphaPackages.tenant_id, "tenant_alpha");
  assert.equal(betaPackages.tenant_id, "tenant_beta");
  assert.equal(
    alphaPackages.evidence_packages.every(
      (item) => item.tenant_id === "tenant_alpha",
    ),
    true,
  );
  assert.equal(
    betaPackages.evidence_packages.every(
      (item) => item.tenant_id === "tenant_beta",
    ),
    true,
  );
  assert.equal(
    alphaPackages.evidence_packages.some(
      (item) => item.tenant_id === "tenant_beta",
    ),
    false,
  );
});

test("missing evidence package permission blocks reads", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedProposalInputs({
    store,
    session: adminSession,
    conversationId: "conversation_alpha_booking",
  });
  store.roles.push({
    id: "role_alpha_without_evidence_packages",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Evidence Packages",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
      permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_evidence_packages",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Evidence Packages",
    email: "alpha-without-evidence-packages@example.test",
    phone: "",
    role_ids: ["role_alpha_without_evidence_packages"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noEvidenceSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_evidence_packages",
    roleIds: ["role_alpha_without_evidence_packages"],
  });

  assert.throws(
    () =>
      readTenantLearningEvidencePackages({
        context: noEvidenceSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_evidence_packages:read/,
  );
});

test("complete evidence package shows feedback, proposal, review, preview, request, decision, and audit lock", () => {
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

  approveProposal({
    store,
    session,
    proposal: styleProposal,
    createdAt: "2026-01-01T19:10:00.000Z",
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T19:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T19:12:00.000Z",
    audit: auditToStore(store),
  }).requests;
  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later execution review only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T19:13:00.000Z",
    audit: auditToStore(store),
  });

  const packages = readTenantLearningEvidencePackages({
    context: session,
    store,
    generatedAt: "2026-01-01T19:30:00.000Z",
  }).evidence_packages;
  const evidencePackage = packageByProposal(packages, styleProposal);

  assert.equal(
    evidencePackage.chain_status,
    learningEvidenceChainStatuses.CONFIRMED_FOR_LATER_EXECUTION,
  );
  assert.deepEqual(evidencePackage.missing_steps, []);
  assert.deepEqual(
    evidencePackage.chain_steps.map((step) => step.step_key),
    [
      "feedback_samples",
      "learning_proposal",
      "human_proposal_review",
      "change_preview",
      "apply_request_gate",
      "confirmation_decision",
      "audit_lock",
    ],
  );
  assert.equal(
    evidencePackage.chain_steps.every((step) => step.status === "present"),
    true,
  );
  assert.equal(evidencePackage.audit_lock_summary.has_audit_lock, true);
  assert.equal(evidencePackage.risk_summary.risk_acknowledged, true);
});

test("missing preview, request, and decision are reported without writing data", () => {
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

  approveProposal({
    store,
    session,
    proposal: styleProposal,
    createdAt: "2026-01-01T19:10:00.000Z",
  });
  const before = {
    previews: store.change_previews.length,
    requests: store.learning_proposal_apply_requests.length,
    decisions: store.learning_proposal_confirmation_decisions.length,
  };

  const evidencePackage = packageByProposal(
    readTenantLearningEvidencePackages({
      context: session,
      store,
      generatedAt: "2026-01-01T19:30:00.000Z",
    }).evidence_packages,
    styleProposal,
  );

  assert.equal(evidencePackage.chain_status, learningEvidenceChainStatuses.REVIEWED);
  assert.deepEqual(evidencePackage.missing_steps, [
    "change_preview",
    "apply_request",
    "confirmation_decision",
    "audit_lock",
  ]);
  assert.equal(store.change_previews.length, before.previews);
  assert.equal(store.learning_proposal_apply_requests.length, before.requests);
  assert.equal(
    store.learning_proposal_confirmation_decisions.length,
    before.decisions,
  );
});

test("requested, confirmed, cancelled, and blocked statuses stay read-model-only", () => {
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

  for (const [index, proposalType] of [
    learningProposalTypes.STYLE_TIP,
    learningProposalTypes.KNOWLEDGE_GAP,
    learningProposalTypes.RULE_SUGGESTION,
  ].entries()) {
    approveProposal({
      store,
      session,
      proposal: proposalByType(proposals, proposalType),
      createdAt: `2026-01-01T19:1${index}:00.000Z`,
    });
  }

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T19:20:00.000Z",
  });
  const requests = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T19:21:00.000Z",
  }).requests;
  const requestedStore = structuredClone(store);
  const requestedSession = login({
    store: requestedStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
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
    decisionReason: "Confirm gate only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T19:22:00.000Z",
  });
  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: requests[1].id,
    decision: confirmationDecisionTypes.CANCEL_REQUEST,
    decisionReason: "Cancel gate only.",
    createdAt: "2026-01-01T19:23:00.000Z",
  });
  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: requests[2].id,
    decision: confirmationDecisionTypes.BLOCK_REQUEST,
    decisionReason: "Block gate only.",
    createdAt: "2026-01-01T19:24:00.000Z",
  });
  const requestRows = readTenantLearningProposalApplyRequests({
    context: requestedSession,
    store: requestedStore,
  });

  const statusSet = new Set(
    readTenantLearningEvidencePackages({
      context: session,
      store,
      generatedAt: "2026-01-01T19:30:00.000Z",
    }).evidence_packages.map((item) => item.chain_status),
  );
  const requestedStatusSet = new Set(
    readTenantLearningEvidencePackages({
      context: requestedSession,
      store: requestedStore,
      generatedAt: "2026-01-01T19:30:00.000Z",
    }).evidence_packages.map((item) => item.chain_status),
  );

  assert.equal(requestRows.requests.length > 0, true);
  assert.equal(requestedStatusSet.has(learningEvidenceChainStatuses.REQUESTED), true);
  assert.equal(
    statusSet.has(learningEvidenceChainStatuses.CONFIRMED_FOR_LATER_EXECUTION),
    true,
  );
  assert.equal(statusSet.has(learningEvidenceChainStatuses.CANCELLED), true);
  assert.equal(statusSet.has(learningEvidenceChainStatuses.BLOCKED), true);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledgeItems);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.speech_samples, before.speechSamples);
  assert.equal(store.style_rules, before.styleRules);
  assert.equal(store.model_settings, before.modelSettings);
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.sent_replies, before.sentReplies);
});

test("evidence packages expose no effective timestamp fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedProposalInputs({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });
  const evidencePackages = readTenantLearningEvidencePackages({
    context: session,
    store,
    generatedAt: "2026-01-01T19:30:00.000Z",
  }).evidence_packages;

  for (const evidencePackage of evidencePackages) {
    assertNoEffectiveFields(evidencePackage);
    assertNoEffectiveFields(evidencePackage.evidence_refs);
    assertNoEffectiveFields(evidencePackage.risk_summary);
    assertNoEffectiveFields(evidencePackage.audit_lock_summary);
  }
});

test("evidence package module has no real AI, training, vector, hook, or platform side effects", () => {
  const source = readFileSync(
    "src/domain/learningProposalEvidencePackage.js",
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
