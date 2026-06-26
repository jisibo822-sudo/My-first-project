import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { readTenantLearningDeliveryReportPreview } from "../src/domain/learningDeliveryReportPreview.js";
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
import {
  createReportExportRequest,
  recordReportExportApprovalDecision,
  reportExportApprovalDecisions,
  reportExportRequestFormats,
} from "../src/domain/learningReportExportRequest.js";
import { readTenantReportExportPlans } from "../src/domain/learningReportExportPlan.js";
import {
  recordReportExportPlanConfirmation,
  reportExportPlanConfirmationDecisions,
} from "../src/domain/learningReportExportPlanConfirmation.js";
import {
  readTenantReportExportExecutionPreflights,
  reportExportExecutionPreflightStatuses,
} from "../src/domain/learningReportExportExecutionPreflight.js";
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

const auditToStore = (store) => (event) => appendAuditEvent(store, event);

const login = ({ store, tenantId, userId, roleIds }) => {
  const tenant = findById(store.tenants, tenantId);
  const user = findById(store.users, userId);
  const roles = roleIds.map((roleId) => findById(store.roles, roleId));

  return createLoginSession({
    tenant,
    user,
    roles,
    session_id: `session_${userId}`,
    audit: auditToStore(store),
  });
};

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
    createdAt: "2026-01-02T00:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-02T00:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-02T00:05:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals;
};

const seedReviewedProposal = ({ store, session, conversationId }) => {
  const proposals = seedProposalInputs({ store, session, conversationId });
  const proposal = proposals.find(
    (item) => item.proposal_type === learningProposalTypes.STYLE_TIP,
  );

  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved for later manual review only; still not effective.",
    createdAt: "2026-01-02T00:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-02T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-02T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-02T00:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-02T00:14:00.000Z",
    audit: auditToStore(store),
  });
};

const seedPlan = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  const preview = seedCompleteReportPreview({
    store,
    session,
    conversationId,
  });
  const request = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future report candidate for human approval only.",
    createdAt: "2026-01-02T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later export plan preview only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-02T00:16:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-02T00:17:00.000Z",
    audit: auditToStore(store),
  }).plans[0];
};

const seedConfirmedPlan = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  decision = reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
}) => {
  const plan = seedPlan({ store, session, conversationId });

  recordReportExportPlanConfirmation({
    context: session,
    store,
    exportPlanId: plan.export_plan_id,
    decision,
    decisionReason: `Human ${decision} reason.`,
    riskAcknowledged:
      decision ===
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    createdAt: "2026-01-02T00:18:00.000Z",
    planGeneratedAt: "2026-01-02T00:17:00.000Z",
    audit: auditToStore(store),
  });

  return plan;
};

const assertNoForbiddenFields = (record) => {
  const forbiddenFields = [
    "generated_at",
    "exported_at",
    "downloaded_at",
    "sent_at",
    "delivered_at",
    "synced_at",
    "live_at",
    "applied_at",
  ];
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [key, child] of Object.entries(value)) {
      assert.equal(
        forbiddenFields.includes(key),
        false,
        `forbidden field exposed: ${key}`,
      );
      visit(child);
    }
  };

  visit(record);
};

test("report export execution preflight statuses are future-preflight values", () => {
  assert.deepEqual(
    Object.values(reportExportExecutionPreflightStatuses).sort(),
    [
      "blocked_by_risk",
      "incomplete_evidence",
      "preflight_ready_for_future_execution",
      "waiting_for_pre_execution_review",
    ],
  );
  assert.equal(
    Object.values(reportExportExecutionPreflightStatuses).some((status) =>
      [
        "generated",
        "exported",
        "downloaded",
        "sent",
        "delivered",
        "synced",
        "live",
        "applied",
      ].includes(status),
    ),
    false,
  );
});

test("export execution preflights are tenant-scoped and hidden across tenants", () => {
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

  seedConfirmedPlan({ store, session: alphaSession });
  seedConfirmedPlan({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  const alphaRows = readTenantReportExportExecutionPreflights({
    context: alphaSession,
    store,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights;
  const betaRows = readTenantReportExportExecutionPreflights({
    context: betaSession,
    store,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.equal(
    alphaRows[0].export_execution_preflight_id.includes("tenant_alpha"),
    true,
  );
  assert.equal(
    betaRows[0].export_execution_preflight_id.includes("tenant_beta"),
    true,
  );
});

test("missing preflight permission blocks reads", () => {
  const store = createMockDataStore();

  store.roles.push({
    id: "role_alpha_without_preflight",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Preflight",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.WRITE_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.WRITE_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
      permissions.WRITE_CHANGE_PREVIEWS,
      permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.WRITE_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
      permissions.WRITE_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
      permissions.READ_LEARNING_EVIDENCE_PACKAGES,
      permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
      permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
      permissions.READ_REPORT_EXPORT_REQUESTS,
      permissions.WRITE_REPORT_EXPORT_REQUESTS,
      permissions.READ_REPORT_EXPORT_PLANS,
      permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
      permissions.WRITE_REPORT_EXPORT_PLAN_CONFIRMATIONS,
      permissions.READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES,
    ],
  });
  store.users.push({
    id: "user_alpha_without_preflight",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Preflight",
    email: "alpha-without-preflight@example.test",
    phone: "",
    role_ids: ["role_alpha_without_preflight"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_preflight",
    roleIds: ["role_alpha_without_preflight"],
  });

  assert.throws(
    () =>
      readTenantReportExportExecutionPreflights({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_execution_preflights:read/,
  );
});

test("complete ready evidence package becomes ready for future execution but never executable now", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session });

  const [preflight] = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights;

  assert.equal(
    preflight.preflight_status,
    "preflight_ready_for_future_execution",
  );
  assert.deepEqual(preflight.failure_reasons, []);
  assert.equal(
    preflight.manual_actions_required.some(
      (action) => action.action_key === "future_execution_recheck",
    ),
    true,
  );
  assert.equal(preflight.executable_now, false);
  assert.equal(preflight.file_generation_started, false);
  assert.equal(preflight.no_real_export_actions_available, true);
  assert.equal(
    preflight.checked_steps.every(
      (step) => step.can_trigger_execution === false,
    ),
    true,
  );
  assertNoForbiddenFields(preflight);
});

test("missing export evidence chain becomes incomplete without writing replacement records", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const before = {
    requests: store.report_export_requests.length,
    plans: store.report_export_plans.length,
    confirmations: store.report_export_plan_confirmations.length,
    proposals: store.learning_proposals.length,
    previews: store.change_previews.length,
    applyRequests: store.learning_proposal_apply_requests.length,
  };

  const [preflight] = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights;

  assert.equal(preflight.preflight_status, "incomplete_evidence");
  assert.equal(
    preflight.failure_reasons.some(
      (reason) => reason.reason_key === "missing_delivery_report_preview",
    ),
    true,
  );
  assert.equal(
    preflight.failure_reasons.some(
      (reason) => reason.reason_key === "missing_report_export_request",
    ),
    true,
  );
  assert.equal(store.report_export_requests.length, before.requests);
  assert.equal(store.report_export_plans.length, before.plans);
  assert.equal(
    store.report_export_plan_confirmations.length,
    before.confirmations,
  );
  assert.equal(store.learning_proposals.length, before.proposals);
  assert.equal(store.change_previews.length, before.previews);
  assert.equal(
    store.learning_proposal_apply_requests.length,
    before.applyRequests,
  );
});

test("missing final confirmation waits for pre-execution review and lists failure reasons", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedPlan({ store, session });

  const [preflight] = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights;

  assert.equal(
    preflight.preflight_status,
    "waiting_for_pre_execution_review",
  );
  assert.equal(
    preflight.failure_reasons.some(
      (reason) => reason.reason_key === "missing_export_plan_confirmation",
    ),
    true,
  );
  assert.equal(
    preflight.manual_actions_required.some(
      (action) => action.action_key === "final_confirmation_gate",
    ),
    true,
  );
});

test("blocked cancelled unacknowledged risk and execution lock gaps block preflight", () => {
  const cancelledStore = createMockDataStore();
  const cancelledSession = login({
    store: cancelledStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({
    store: cancelledStore,
    session: cancelledSession,
    decision: reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
  });

  const [cancelledPreflight] = readTenantReportExportExecutionPreflights({
    context: cancelledSession,
    store: cancelledStore,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(cancelledStore),
  }).preflights;

  assert.equal(cancelledPreflight.preflight_status, "blocked_by_risk");
  assert.equal(
    cancelledPreflight.blocking_risk_items.some(
      (risk) =>
        risk.risk_key === "export_plan_confirmation:cancel_generation",
    ),
    true,
  );

  const unacknowledgedStore = createMockDataStore();
  const unacknowledgedSession = login({
    store: unacknowledgedStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedPlan({ store: unacknowledgedStore, session: unacknowledgedSession });
  unacknowledgedStore.report_export_requests[0].risk_acknowledged = false;

  const [unacknowledgedPreflight] =
    readTenantReportExportExecutionPreflights({
      context: unacknowledgedSession,
      store: unacknowledgedStore,
      createdAt: "2026-01-02T00:19:00.000Z",
      audit: auditToStore(unacknowledgedStore),
    }).preflights;

  assert.equal(unacknowledgedPreflight.preflight_status, "blocked_by_risk");
  assert.equal(
    unacknowledgedPreflight.failure_reasons.some(
      (reason) => reason.reason_key === "request_risk_not_acknowledged",
    ),
    true,
  );

  const lockStore = createMockDataStore();
  const lockSession = login({
    store: lockStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store: lockStore, session: lockSession });
  lockStore.report_export_plan_confirmations[0].execution_lock.locked = false;

  const [lockPreflight] = readTenantReportExportExecutionPreflights({
    context: lockSession,
    store: lockStore,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(lockStore),
  }).preflights;

  assert.equal(lockPreflight.preflight_status, "blocked_by_risk");
  assert.equal(
    lockPreflight.blocking_risk_items.some(
      (risk) => risk.risk_key === "execution_lock_not_satisfied",
    ),
    true,
  );
});

test("execution preflight has no real AI training vector hook file or platform side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session });

  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    reportRequests: store.report_export_requests.length,
    reportPlans: store.report_export_plans.length,
    reportConfirmations: store.report_export_plan_confirmations.length,
    sentReplies: store.sent_replies,
  };
  const [preflight] = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-02T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights;
  const preflightJson = JSON.stringify(preflight);

  assertNoForbiddenFields(preflight);
  assert.doesNotMatch(
    preflightJson,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path/,
  );
  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.report_export_requests.length, before.reportRequests);
  assert.equal(store.report_export_plans.length, before.reportPlans);
  assert.equal(
    store.report_export_plan_confirmations.length,
    before.reportConfirmations,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(preflight.real_file_created, false);
  assert.equal(preflight.disk_report_written, false);
  assert.equal(preflight.platform_write_performed, false);
  assert.equal(preflight.real_model_network_called, false);
  assert.equal(preflight.real_training_started, false);
  assert.equal(preflight.vector_store_written, false);
  assert.equal(preflight.external_hooks_called, false);
});

test("execution preflight module has no external execution code", () => {
  const source = readFileSync(
    "src/domain/learningReportExportExecutionPreflight.js",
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
  assert.doesNotMatch(source, /writeFile|createWriteStream|mkdir|PDFDocument/);
  assert.doesNotMatch(source, /real_training_started:\s*true/);
});
