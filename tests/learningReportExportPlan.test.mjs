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
  reportExportRequestStatuses,
} from "../src/domain/learningReportExportRequest.js";
import {
  readTenantReportExportPlans,
  reportExportPlanStatuses,
} from "../src/domain/learningReportExportPlan.js";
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
    createdAt: "2026-01-01T21:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T21:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T21:05:00.000Z",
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
    createdAt: "2026-01-01T21:10:00.000Z",
    audit: auditToStore(store),
  });

  return proposal;
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T21:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T21:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T21:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-01T21:14:00.000Z",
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
    createdAt: "2026-01-01T21:15:00.000Z",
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
    decidedAt: "2026-01-01T21:16:00.000Z",
    audit: auditToStore(store),
  }).request;

const seedApprovedReportExportRequest = ({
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

  return request;
};

const assertNoForbiddenFields = (record) => {
  const forbiddenFields = [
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

test("report export plan statuses are plan-only values", () => {
  assert.deepEqual(Object.values(reportExportPlanStatuses).sort(), [
    "blocked_by_risk",
    "incomplete",
    "plan_ready",
    "waiting_for_approval",
  ]);
  assert.equal(
    Object.values(reportExportPlanStatuses).some((status) =>
      ["exported", "downloaded", "sent", "delivered", "synced", "live", "applied"].includes(
        status,
      ),
    ),
    false,
  );
});

test("report export plans are tenant-scoped and hidden across tenants", () => {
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

  seedApprovedReportExportRequest({ store, session: alphaSession });
  seedApprovedReportExportRequest({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  const alphaPlans = readTenantReportExportPlans({
    context: alphaSession,
    store,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(store),
  }).plans;
  const betaPlans = readTenantReportExportPlans({
    context: betaSession,
    store,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(store),
  }).plans;

  assert.deepEqual(alphaPlans.map((plan) => plan.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaPlans.map((plan) => plan.tenant_id), ["tenant_beta"]);
  assert.equal(
    alphaPlans[0].report_export_request_id.includes("tenant_alpha"),
    true,
  );
  assert.equal(
    betaPlans[0].report_export_request_id.includes("tenant_beta"),
    true,
  );
});

test("missing permission blocks reading report export plans", () => {
  const store = createMockDataStore();

  store.roles.push({
    id: "role_alpha_without_report_export_plans",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Report Export Plans",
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
      permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
      permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
      permissions.READ_REPORT_EXPORT_REQUESTS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_report_export_plans",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Report Export Plans",
    email: "alpha-without-report-export-plans@example.test",
    phone: "",
    role_ids: ["role_alpha_without_report_export_plans"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_report_export_plans",
    roleIds: ["role_alpha_without_report_export_plans"],
  });

  assert.throws(
    () =>
      readTenantReportExportPlans({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_plans:read/,
  );
});

test("only approved-for-later export requests produce plan_ready", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const request = seedApprovedReportExportRequest({ store, session });
  const [plan] = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(store),
  }).plans;

  assert.equal(request.request_status, "approved_for_later_export");
  assert.equal(plan.plan_status, "plan_ready");
  assert.equal(plan.planned_format, "pdf_candidate");
  assert.match(plan.planned_filename, /pdf_candidate_candidate_name$/);
  assert.equal(plan.artifact_manifest_preview[0].manifest_preview_only, true);
  assert.equal(plan.artifact_manifest_preview[0].redaction_required, false);
});

test("pending rejected and blocked requests map to waiting or blocked plan states", () => {
  const pendingStore = createMockDataStore();
  const pendingSession = login({
    store: pendingStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const pendingPreview = seedCompleteReportPreview({
    store: pendingStore,
    session: pendingSession,
    conversationId: "conversation_alpha_booking",
  });
  createRequestFromPreview({
    store: pendingStore,
    session: pendingSession,
    preview: pendingPreview,
  });
  const [pendingPlan] = readTenantReportExportPlans({
    context: pendingSession,
    store: pendingStore,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(pendingStore),
  }).plans;

  assert.equal(pendingPlan.plan_status, "waiting_for_approval");

  for (const decision of [
    reportExportApprovalDecisions.REJECT,
    reportExportApprovalDecisions.BLOCK,
  ]) {
    const store = createMockDataStore();
    const session = login({
      store,
      tenantId: "tenant_alpha",
      userId: "user_alpha_admin",
      roleIds: ["role_alpha_admin"],
    });
    const preview = seedCompleteReportPreview({
      store,
      session,
      conversationId: "conversation_alpha_booking",
    });
    const request = createRequestFromPreview({ store, session, preview });

    recordReportExportApprovalDecision({
      context: session,
      store,
      reportExportRequestId: request.id,
      decision,
      approvalReason: `Human ${decision} reason.`,
      riskAcknowledged: decision === reportExportApprovalDecisions.BLOCK,
      decidedAt: "2026-01-01T21:16:00.000Z",
      audit: auditToStore(store),
    });

    const [plan] = readTenantReportExportPlans({
      context: session,
      store,
      generatedAt: "2026-01-01T21:17:00.000Z",
      audit: auditToStore(store),
    }).plans;

    assert.equal(plan.plan_status, "blocked_by_risk");
  }
});

test("missing request preview approval or redaction safety reports incomplete or blocked without repairing data", () => {
  const noRequestStore = createMockDataStore();
  const noRequestSession = login({
    store: noRequestStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const beforeNoRequestPlans = noRequestStore.report_export_plans.length;
  const [missingRequestPlan] = readTenantReportExportPlans({
    context: noRequestSession,
    store: noRequestStore,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(noRequestStore),
  }).plans;

  assert.equal(missingRequestPlan.plan_status, "incomplete");
  assert.equal(missingRequestPlan.report_export_request_id, "");
  assert.equal(noRequestStore.report_export_plans.length, beforeNoRequestPlans);

  const missingPreviewStore = createMockDataStore();
  const missingPreviewSession = login({
    store: missingPreviewStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const missingPreviewRequest = seedApprovedReportExportRequest({
    store: missingPreviewStore,
    session: missingPreviewSession,
  });
  missingPreviewRequest.delivery_report_preview_id =
    "delivery_report_preview_missing";
  const [missingPreviewPlan] = readTenantReportExportPlans({
    context: missingPreviewSession,
    store: missingPreviewStore,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(missingPreviewStore),
  }).plans;

  assert.equal(missingPreviewPlan.plan_status, "incomplete");
  assert.equal(
    missingPreviewPlan.risk_items.some(
      (risk) => risk.risk_key === "missing_delivery_report_preview",
    ),
    true,
  );

  const missingApprovalStore = createMockDataStore();
  const missingApprovalSession = login({
    store: missingApprovalStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const missingApprovalPreview = seedCompleteReportPreview({
    store: missingApprovalStore,
    session: missingApprovalSession,
    conversationId: "conversation_alpha_booking",
  });
  const missingApprovalRequest = createRequestFromPreview({
    store: missingApprovalStore,
    session: missingApprovalSession,
    preview: missingApprovalPreview,
  });
  missingApprovalRequest.request_status =
    reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT;
  const [missingApprovalPlan] = readTenantReportExportPlans({
    context: missingApprovalSession,
    store: missingApprovalStore,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(missingApprovalStore),
  }).plans;

  assert.equal(missingApprovalPlan.plan_status, "incomplete");
  assert.equal(
    missingApprovalPlan.risk_items.some(
      (risk) => risk.risk_key === "missing_approval_decision",
    ),
    true,
  );

  const redactionStore = createMockDataStore();
  const redactionSession = login({
    store: redactionStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedApprovedReportExportRequest({ store: redactionStore, session: redactionSession });
  const [redactionPlan] = readTenantReportExportPlans({
    context: redactionSession,
    store: redactionStore,
    generatedAt: "2026-01-01T21:17:00.000Z",
    redactionTextSamples: ["api_key=secretvalue123"],
    audit: auditToStore(redactionStore),
  }).plans;

  assert.equal(redactionPlan.plan_status, "blocked_by_risk");
  assert.equal(redactionPlan.redaction_check_summary.status, "redaction_required");
});

test("report export plan read model does not write files create records or expose delivery fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedApprovedReportExportRequest({ store, session });
  const before = {
    messages: store.messages.length,
    knowledge: store.knowledge_items.length,
    plans: store.report_export_plans.length,
    requests: store.report_export_requests.length,
    proposals: store.learning_proposals.length,
    previews: store.change_previews.length,
    applyRequests: store.learning_proposal_apply_requests.length,
    confirmations: store.learning_proposal_confirmation_decisions.length,
  };
  const [plan] = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-01T21:17:00.000Z",
    audit: auditToStore(store),
  }).plans;
  const planJson = JSON.stringify(plan);

  assertNoForbiddenFields(plan);
  assert.doesNotMatch(
    planJson,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path/,
  );
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.knowledge_items.length, before.knowledge);
  assert.equal(store.report_export_plans.length, before.plans);
  assert.equal(store.report_export_requests.length, before.requests);
  assert.equal(store.learning_proposals.length, before.proposals);
  assert.equal(store.change_previews.length, before.previews);
  assert.equal(store.learning_proposal_apply_requests.length, before.applyRequests);
  assert.equal(
    store.learning_proposal_confirmation_decisions.length,
    before.confirmations,
  );
  assert.equal(plan.real_file_created, false);
  assert.equal(plan.disk_report_written, false);
  assert.equal(plan.real_model_network_called, false);
  assert.equal(plan.real_training_started, false);
  assert.equal(plan.vector_store_written, false);
  assert.equal(plan.external_hooks_called, false);
});

test("report export plan module has no real AI training vector hook file or platform side effects", () => {
  const source = readFileSync("src/domain/learningReportExportPlan.js", "utf8");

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
