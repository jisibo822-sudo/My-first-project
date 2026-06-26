import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  learningAcceptanceSnapshotStatuses,
  readTenantLearningAcceptanceSnapshot,
} from "../src/domain/learningAcceptanceSnapshot.js";
import {
  confirmationDecisionTypes,
  recordLearningProposalConfirmationDecision,
} from "../src/domain/learningProposalConfirmationDecision.js";
import { createLearningProposalApplyRequests } from "../src/domain/learningProposalApplyRequest.js";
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
    createdAt: "2026-01-01T20:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T20:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T20:05:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals;
};

const proposalByType = (proposals, proposalType) =>
  proposals.find((proposal) => proposal.proposal_type === proposalType);

const approveProposal = ({ store, session, proposal, createdAt }) =>
  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved for later manual review only; still not effective.",
    createdAt,
    audit: auditToStore(store),
  });

const seedReviewedProposal = ({ store, session, conversationId, proposalType }) => {
  const proposals = seedProposalInputs({ store, session, conversationId });
  const proposal = proposalByType(proposals, proposalType);

  approveProposal({
    store,
    session,
    proposal,
    createdAt: "2026-01-01T20:10:00.000Z",
  });

  return proposal;
};

const seedCompleteChain = ({ store, session, conversationId }) => {
  const proposal = seedReviewedProposal({
    store,
    session,
    conversationId,
    proposalType: learningProposalTypes.STYLE_TIP,
  });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T20:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T20:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for internal review of a future execution only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T20:13:00.000Z",
    audit: auditToStore(store),
  });

  return { proposal, request };
};

const assertNoEffectiveFields = (record) => {
  const forbiddenFields = [
    "applied_at",
    "applied_by",
    "activated_at",
    "activated_by",
    "synced_at",
    "synced_by",
    "live_at",
  ];

  assert.equal(
    Object.keys(record).some((key) => forbiddenFields.includes(key)),
    false,
  );
};

test("acceptance snapshot statuses use delivery-check-only values", () => {
  assert.deepEqual(Object.values(learningAcceptanceSnapshotStatuses).sort(), [
    "blocked_by_risk",
    "incomplete",
    "needs_more_evidence",
    "ready_for_internal_review",
  ]);
  assert.equal(
    Object.values(learningAcceptanceSnapshotStatuses).some((status) =>
      ["applied", "active", "synced", "live"].includes(status),
    ),
    false,
  );
});

test("acceptance snapshots are tenant-scoped and hidden across tenants", () => {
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

  seedCompleteChain({
    store,
    session: alphaSession,
    conversationId: "conversation_alpha_booking",
  });
  seedCompleteChain({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  const alphaSnapshot = readTenantLearningAcceptanceSnapshot({
    context: alphaSession,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });
  const betaSnapshot = readTenantLearningAcceptanceSnapshot({
    context: betaSession,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(alphaSnapshot.tenant_id, "tenant_alpha");
  assert.equal(betaSnapshot.tenant_id, "tenant_beta");
  assert.equal(alphaSnapshot.acceptance_snapshot_id.includes("tenant_alpha"), true);
  assert.equal(betaSnapshot.acceptance_snapshot_id.includes("tenant_beta"), true);
  assert.equal(
    alphaSnapshot.summary_counts.evidence_package_count,
    betaSnapshot.summary_counts.evidence_package_count,
  );
});

test("missing acceptance snapshot permission blocks reads", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedCompleteChain({
    store,
    session: adminSession,
    conversationId: "conversation_alpha_booking",
  });
  store.roles.push({
    id: "role_alpha_without_acceptance_snapshots",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Acceptance Snapshots",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
      permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
      permissions.READ_LEARNING_EVIDENCE_PACKAGES,
    ],
  });
  store.users.push({
    id: "user_alpha_without_acceptance_snapshots",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Acceptance Snapshots",
    email: "alpha-without-acceptance-snapshots@example.test",
    phone: "",
    role_ids: ["role_alpha_without_acceptance_snapshots"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noSnapshotSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_acceptance_snapshots",
    roleIds: ["role_alpha_without_acceptance_snapshots"],
  });

  assert.throws(
    () =>
      readTenantLearningAcceptanceSnapshot({
        context: noSnapshotSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_acceptance_snapshots:read/,
  );
});

test("complete learning chain can become ready for internal review", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedCompleteChain({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });

  const snapshot = readTenantLearningAcceptanceSnapshot({
    context: session,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(
    snapshot.snapshot_status,
    learningAcceptanceSnapshotStatuses.READY_FOR_INTERNAL_REVIEW,
  );
  assert.equal(snapshot.summary_counts.complete_learning_chain_count, 1);
  assert.equal(snapshot.summary_counts.missing_preview_count, 0);
  assert.equal(snapshot.summary_counts.missing_apply_request_count, 0);
  assert.equal(snapshot.summary_counts.missing_confirmation_decision_count, 0);
  assert.equal(snapshot.summary_counts.missing_audit_lock_count, 0);
  assert.equal(
    snapshot.checklist_items.every((item) => item.passed),
    true,
  );
  assert.equal(
    snapshot.risk_items.some((item) => item.risk_key === "high_risk_flags"),
    true,
  );
});

test("missing evidence steps are reported without writing missing records", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedReviewedProposal({
    store,
    session,
    conversationId: "conversation_alpha_booking",
    proposalType: learningProposalTypes.STYLE_TIP,
  });
  const before = {
    previews: store.change_previews.length,
    requests: store.learning_proposal_apply_requests.length,
    decisions: store.learning_proposal_confirmation_decisions.length,
  };

  const snapshot = readTenantLearningAcceptanceSnapshot({
    context: session,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(
    snapshot.snapshot_status,
    learningAcceptanceSnapshotStatuses.NEEDS_MORE_EVIDENCE,
  );
  assert.equal(snapshot.summary_counts.missing_preview_count, 1);
  assert.equal(snapshot.summary_counts.missing_apply_request_count, 1);
  assert.equal(snapshot.summary_counts.missing_confirmation_decision_count, 1);
  assert.equal(snapshot.summary_counts.missing_audit_lock_count, 1);
  assert.equal(store.change_previews.length, before.previews);
  assert.equal(store.learning_proposal_apply_requests.length, before.requests);
  assert.equal(
    store.learning_proposal_confirmation_decisions.length,
    before.decisions,
  );
});

test("blocked and unacknowledged risk chains produce risk items or blocked status", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedReviewedProposal({
    store,
    session,
    conversationId: "conversation_alpha_booking",
    proposalType: learningProposalTypes.STYLE_TIP,
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T20:11:00.000Z",
    audit: auditToStore(store),
  });
  createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T20:12:00.000Z",
    audit: auditToStore(store),
  });

  const snapshot = readTenantLearningAcceptanceSnapshot({
    context: session,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(
    snapshot.snapshot_status,
    learningAcceptanceSnapshotStatuses.BLOCKED_BY_RISK,
  );
  assert.equal(snapshot.summary_counts.high_risk_count, 1);
  assert.equal(snapshot.summary_counts.risk_not_acknowledged_count, 1);
  assert.equal(
    snapshot.risk_items.some(
      (item) => item.risk_key === "risk_not_acknowledged",
    ),
    true,
  );
});

test("acceptance snapshot exposes no effective timestamp fields or write flags", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedCompleteChain({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });

  const snapshot = readTenantLearningAcceptanceSnapshot({
    context: session,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assertNoEffectiveFields(snapshot);
  assertNoEffectiveFields(snapshot.summary_counts);
  assert.equal(snapshot.effective_change_created, false);
  assert.equal(snapshot.knowledge_updated, false);
  assert.equal(snapshot.speech_samples_updated, false);
  assert.equal(snapshot.rules_updated, false);
  assert.equal(snapshot.merchant_config_updated, false);
  assert.equal(snapshot.model_settings_updated, false);
  assert.equal(snapshot.messages_written, false);
  assert.equal(snapshot.platform_message_sent, false);
  assert.equal(snapshot.real_model_network_called, false);
  assert.equal(snapshot.real_training_started, false);
  assert.equal(snapshot.vector_store_written, false);
  assert.equal(snapshot.external_hooks_called, false);
});

test("acceptance snapshot module has no real AI, training, vector, hook, export, or platform side effects", () => {
  const source = readFileSync(
    "src/domain/learningAcceptanceSnapshot.js",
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
  assert.doesNotMatch(source, /exportPackage|download|syncToPlatform/);
});
