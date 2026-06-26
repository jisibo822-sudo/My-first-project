import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  readTenantReportExportAuditEvidencePackages,
  reportExportAuditEvidencePackageStatuses,
} from "../src/domain/learningReportExportAuditEvidencePackage.js";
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
  readTenantReportExportPlans,
} from "../src/domain/learningReportExportPlan.js";
import {
  createReportExportRequest,
  recordReportExportApprovalDecision,
  reportExportApprovalDecisions,
  reportExportRequestFormats,
} from "../src/domain/learningReportExportRequest.js";
import {
  recordReportExportPlanConfirmation,
  reportExportPlanConfirmationDecisions,
} from "../src/domain/learningReportExportPlanConfirmation.js";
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
    createdAt: "2026-01-01T23:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T23:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T23:05:00.000Z",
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
    createdAt: "2026-01-01T23:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T23:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T23:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T23:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-01T23:14:00.000Z",
    audit: auditToStore(store),
  });
};

const createRequestFromPreview = ({ store, session, preview }) =>
  createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future report candidate for human approval only.",
    createdAt: "2026-01-01T23:15:00.000Z",
    audit: auditToStore(store),
  }).request;

const approveRequest = ({ store, session, request }) =>
  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later export plan preview only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-01T23:16:00.000Z",
    audit: auditToStore(store),
  }).request;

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
  const request = createRequestFromPreview({ store, session, preview });

  approveRequest({ store, session, request });

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-01T23:17:00.000Z",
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
    createdAt: "2026-01-01T23:18:00.000Z",
    planGeneratedAt: "2026-01-01T23:17:00.000Z",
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

test("report export audit evidence package statuses are pre-execution values", () => {
  assert.deepEqual(
    Object.values(reportExportAuditEvidencePackageStatuses).sort(),
    [
      "blocked_by_risk",
      "incomplete_evidence",
      "ready_for_pre_execution_review",
      "waiting_for_confirmation",
    ],
  );
  assert.equal(
    Object.values(reportExportAuditEvidencePackageStatuses).some((status) =>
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

test("export audit evidence packages are tenant-scoped and hidden across tenants", () => {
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

  const alphaRows = readTenantReportExportAuditEvidencePackages({
    context: alphaSession,
    store,
    createdAt: "2026-01-01T23:19:00.000Z",
    audit: auditToStore(store),
  }).evidence_packages;
  const betaRows = readTenantReportExportAuditEvidencePackages({
    context: betaSession,
    store,
    createdAt: "2026-01-01T23:19:00.000Z",
    audit: auditToStore(store),
  }).evidence_packages;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.equal(
    alphaRows[0].export_audit_evidence_package_id.includes("tenant_alpha"),
    true,
  );
  assert.equal(
    betaRows[0].export_audit_evidence_package_id.includes("tenant_beta"),
    true,
  );
});

test("missing evidence package permission blocks reads", () => {
  const store = createMockDataStore();

  store.roles.push({
    id: "role_alpha_without_export_audit_package",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Export Audit Package",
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
    ],
  });
  store.users.push({
    id: "user_alpha_without_export_audit_package",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Export Audit Package",
    email: "alpha-without-export-audit-package@example.test",
    phone: "",
    role_ids: ["role_alpha_without_export_audit_package"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_export_audit_package",
    roleIds: ["role_alpha_without_export_audit_package"],
  });

  assert.throws(
    () =>
      readTenantReportExportAuditEvidencePackages({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_audit_evidence_packages:read/,
  );
});

test("complete export chain is ready for pre-execution review but remains non-executable", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session });

  const [evidencePackage] = readTenantReportExportAuditEvidencePackages({
    context: session,
    store,
    createdAt: "2026-01-01T23:19:00.000Z",
    audit: auditToStore(store),
  }).evidence_packages;

  assert.equal(
    evidencePackage.package_status,
    "ready_for_pre_execution_review",
  );
  assert.deepEqual(evidencePackage.missing_steps, []);
  assert.equal(evidencePackage.executable_now, false);
  assert.equal(evidencePackage.file_generation_started, false);
  assert.equal(evidencePackage.no_real_export_actions_available, true);
  assert.equal(
    evidencePackage.pre_execution_checklist.every(
      (item) => item.can_trigger_execution === false,
    ),
    true,
  );
  assertNoForbiddenFields(evidencePackage);
});

test("missing preview request plan or confirmation is reported without writing replacement records", () => {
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

  const [missingPackage] = readTenantReportExportAuditEvidencePackages({
    context: session,
    store,
    createdAt: "2026-01-01T23:19:00.000Z",
  }).evidence_packages;

  assert.equal(missingPackage.package_status, "incomplete_evidence");
  assert.deepEqual(missingPackage.missing_steps, [
    "delivery_report_preview",
    "report_export_request",
    "export_plan",
    "export_plan_confirmation",
  ]);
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

  const waitingStore = createMockDataStore();
  const waitingSession = login({
    store: waitingStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedPlan({ store: waitingStore, session: waitingSession });

  const [waitingPackage] = readTenantReportExportAuditEvidencePackages({
    context: waitingSession,
    store: waitingStore,
    createdAt: "2026-01-01T23:19:00.000Z",
    audit: auditToStore(waitingStore),
  }).evidence_packages;

  assert.equal(waitingPackage.package_status, "waiting_for_confirmation");
  assert.deepEqual(waitingPackage.missing_steps, [
    "export_plan_confirmation",
  ]);
});

test("cancelled blocked and unacknowledged risk states become risk items", () => {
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

  const [cancelledPackage] = readTenantReportExportAuditEvidencePackages({
    context: cancelledSession,
    store: cancelledStore,
    createdAt: "2026-01-01T23:19:00.000Z",
    audit: auditToStore(cancelledStore),
  }).evidence_packages;

  assert.equal(cancelledPackage.package_status, "blocked_by_risk");
  assert.equal(
    cancelledPackage.risk_items.some(
      (risk) =>
        risk.risk_key ===
        "export_plan_confirmation:cancel_generation",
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

  const [unacknowledgedPackage] =
    readTenantReportExportAuditEvidencePackages({
      context: unacknowledgedSession,
      store: unacknowledgedStore,
      createdAt: "2026-01-01T23:19:00.000Z",
      audit: auditToStore(unacknowledgedStore),
    }).evidence_packages;

  assert.equal(unacknowledgedPackage.package_status, "blocked_by_risk");
  assert.equal(
    unacknowledgedPackage.risk_items.some(
      (risk) => risk.risk_key === "request_risk_not_acknowledged",
    ),
    true,
  );
  assert.equal(
    unacknowledgedPackage.pre_execution_checklist.some(
      (item) =>
        item.check_key === "risk_acknowledgement" &&
        item.check_status === "blocked",
    ),
    true,
  );
});

test("audit evidence package has no real AI training vector hook file or platform side effects", () => {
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
  const [evidencePackage] = readTenantReportExportAuditEvidencePackages({
    context: session,
    store,
    createdAt: "2026-01-01T23:19:00.000Z",
    audit: auditToStore(store),
  }).evidence_packages;
  const packageJson = JSON.stringify(evidencePackage);

  assertNoForbiddenFields(evidencePackage);
  assert.doesNotMatch(
    packageJson,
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
  assert.equal(evidencePackage.real_file_created, false);
  assert.equal(evidencePackage.disk_report_written, false);
  assert.equal(evidencePackage.platform_write_performed, false);
  assert.equal(evidencePackage.real_model_network_called, false);
  assert.equal(evidencePackage.real_training_started, false);
  assert.equal(evidencePackage.vector_store_written, false);
  assert.equal(evidencePackage.external_hooks_called, false);
});

test("audit evidence package module has no external execution code", () => {
  const source = readFileSync(
    "src/domain/learningReportExportAuditEvidencePackage.js",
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
