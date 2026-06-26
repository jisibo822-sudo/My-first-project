import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerDeliveryMethodStatuses,
  customerDeliveryMethodTypes,
  recordCustomerDeliveryMethodConfirmation,
} from "../src/domain/customerDeliveryMethodConfirmation.js";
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
import { readTenantReportExportExecutionPreflights } from "../src/domain/learningReportExportExecutionPreflight.js";
import { createReportExportExecutionRequest } from "../src/domain/learningReportExportExecutionRequest.js";
import {
  recordReportExportExecutionAuthorizationDecision,
  reportExportExecutionAuthorizationDecisions,
} from "../src/domain/learningReportExportExecutionAuthorization.js";
import {
  recordReportExportHandoffConfirmation,
  reportExportHandoffConfirmationDecisions,
} from "../src/domain/learningReportExportHandoffConfirmation.js";
import { readTenantReportExportHandoffOverview } from "../src/domain/learningReportExportHandoffOverview.js";
import {
  readTenantCustomerDeliveryMethodEvidencePackages,
} from "../src/domain/customerDeliveryMethodEvidencePackage.js";
import {
  preSendReviewConfirmationDecisions,
  recordPreSendReviewConfirmation,
} from "../src/domain/preSendReviewConfirmation.js";
import {
  preSendReviewEvidencePackageStatuses,
  readTenantPreSendReviewEvidencePackages,
} from "../src/domain/preSendReviewEvidencePackage.js";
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

const OVERVIEW_TIME = "2026-01-10T00:35:00.000Z";
const PACKAGE_TIME = "2026-01-10T00:38:00.000Z";
const CONFIRMATION_TIME = "2026-01-10T00:39:00.000Z";
const PREFLIGHT_PACKAGE_TIME = "2026-01-10T00:40:00.000Z";

const findById = (records, id) => records.find((record) => record.id === id);
const auditToStore = (store) => (event) => appendAuditEvent(store, event);

const login = ({ store, tenantId, userId, roleIds }) =>
  createLoginSession({
    tenant: findById(store.tenants, tenantId),
    user: findById(store.users, userId),
    roles: roleIds.map((roleId) => findById(store.roles, roleId)),
    session_id: `session_${userId}`,
    audit: auditToStore(store),
  });

const createReviewedDraft = ({ store, session, conversationId, content }) => {
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId,
    content,
    createdAt: "2026-01-10T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-10T00:01:00.000Z",
    audit: auditToStore(store),
  });
};

const seedAuthorizedChain = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  createReviewedDraft({ store, session, conversationId, content: "Style one" });
  createReviewedDraft({ store, session, conversationId, content: "Style two" });
  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-10T00:05:00.000Z",
    audit: auditToStore(store),
  });
  const proposal = readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals.find(
    (item) => item.proposal_type === learningProposalTypes.STYLE_TIP,
  );

  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved for later only.",
    createdAt: "2026-01-10T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-10T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-10T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-10T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-10T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const request = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-10T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-10T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-10T00:17:00.000Z",
    audit: auditToStore(store),
  }).plans[0];

  recordReportExportPlanConfirmation({
    context: session,
    store,
    exportPlanId: plan.export_plan_id,
    decision:
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    decisionReason: "Confirmed plan gate only.",
    riskAcknowledged: true,
    createdAt: "2026-01-10T00:18:00.000Z",
    planGeneratedAt: "2026-01-10T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-10T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-10T00:20:00.000Z",
    preflightCreatedAt: "2026-01-10T00:19:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportExecutionAuthorizationDecision({
    context: session,
    store,
    exportExecutionRequestId: executionRequest.export_execution_request_id,
    authorizationDecision:
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION,
    authorizationReason: "Authorized for future review only.",
    riskAcknowledged: true,
    createdAt: "2026-01-10T00:22:00.000Z",
    preflightCreatedAt: "2026-01-10T00:19:00.000Z",
    audit: auditToStore(store),
  });
};

const readOverview = ({ store, session }) =>
  readTenantReportExportHandoffOverview({
    context: session,
    store,
    createdAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).overview;

const recordHandoffConfirmation = ({
  store,
  session,
  decision =
    reportExportHandoffConfirmationDecisions
      .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
  riskAcknowledged = true,
}) =>
  recordReportExportHandoffConfirmation({
    context: session,
    store,
    exportHandoffOverviewId: readOverview({ store, session })
      .export_handoff_overview_id,
    confirmationDecision: decision,
    confirmationReason: `Human ${decision} reason.`,
    merchantSummaryAcknowledged: riskAcknowledged,
    riskAcknowledged,
    createdAt: "2026-01-10T00:36:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const recordMethodConfirmation = ({
  store,
  session,
  handoffConfirmation,
  deliveryMethodStatus =
    customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
}) =>
  recordCustomerDeliveryMethodConfirmation({
    context: session,
    store,
    exportHandoffConfirmationId:
      handoffConfirmation.export_handoff_confirmation_id,
    deliveryMethodStatus,
    deliveryMethodType: customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
    confirmationReason: `Human ${deliveryMethodStatus} reason.`,
    customerContactReviewed:
      deliveryMethodStatus ===
      customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
    deliveryInstructionsReviewed:
      deliveryMethodStatus ===
      customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
    createdAt: "2026-01-10T00:37:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const readCustomerDeliveryMethodEvidencePackage = ({ store, session }) =>
  readTenantCustomerDeliveryMethodEvidencePackages({
    context: session,
    store,
    createdAt: PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];

const seedReadyPackage = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  seedAuthorizedChain({ store, session, conversationId });
  recordMethodConfirmation({
    store,
    session,
    handoffConfirmation: recordHandoffConfirmation({ store, session }),
  });

  return readCustomerDeliveryMethodEvidencePackage({ store, session });
};

const recordConfirmation = ({
  store,
  session,
  evidencePackage,
  decision =
    preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW,
  riskAcknowledged = true,
  lockAcknowledged = true,
}) =>
  recordPreSendReviewConfirmation({
    context: session,
    store,
    customerDeliveryMethodEvidencePackageId:
      evidencePackage.customer_delivery_method_evidence_package_id,
    decision,
    reason: `Human ${decision} reason.`,
    riskAcknowledged,
    lockAcknowledged,
    createdAt: CONFIRMATION_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const readPreflightPackage = ({ store, session }) =>
  readTenantPreSendReviewEvidencePackages({
    context: session,
    store,
    createdAt: PREFLIGHT_PACKAGE_TIME,
    packageCreatedAt: PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];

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
    "queued_at",
    "started_at",
    "completed_at",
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

test("pre-send review evidence package statuses stay preflight-only", () => {
  assert.deepEqual(
    Object.values(preSendReviewEvidencePackageStatuses).sort(),
    [
      "blocked_by_presend_risk",
      "incomplete_presend_evidence",
      "ready_for_internal_presend_review",
      "waiting_for_presend_confirmation",
    ],
  );
});

test("pre-send review evidence packages are tenant-scoped", () => {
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
  const alphaPackage = seedReadyPackage({ store, session: alphaSession });
  const betaPackage = seedReadyPackage({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  recordConfirmation({
    store,
    session: alphaSession,
    evidencePackage: alphaPackage,
  });
  recordConfirmation({
    store,
    session: betaSession,
    evidencePackage: betaPackage,
  });

  const alphaPreflight = readPreflightPackage({
    store,
    session: alphaSession,
  });
  const betaPreflight = readPreflightPackage({ store, session: betaSession });

  assert.equal(alphaPreflight.tenant_id, "tenant_alpha");
  assert.equal(betaPreflight.tenant_id, "tenant_beta");
  assert.match(alphaPreflight.pre_send_review_confirmation_id, /tenant_alpha/);
  assert.match(betaPreflight.pre_send_review_confirmation_id, /tenant_beta/);
});

test("missing permission blocks reading pre-send review evidence packages", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const evidencePackage = seedReadyPackage({ store, session: adminSession });

  recordConfirmation({ store, session: adminSession, evidencePackage });
  store.roles.push({
    id: "role_alpha_without_presend_evidence_package",
    tenant_id: "tenant_alpha",
    name: "Alpha Without PreSend Evidence Package",
    permissions: [
      permissions.READ_PRE_SEND_REVIEW_CONFIRMATIONS,
      permissions.READ_CUSTOMER_DELIVERY_METHOD_EVIDENCE_PACKAGES,
      permissions.READ_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS,
      permissions.READ_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
      permissions.READ_REPORT_EXPORT_HANDOFF_OVERVIEWS,
      permissions.READ_REPORT_EXPORT_AUTHORIZATION_EVIDENCE_SNAPSHOTS,
      permissions.READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
      permissions.READ_REPORT_EXPORT_EXECUTION_REQUESTS,
      permissions.READ_REPORT_EXPORT_EXECUTION_PREFLIGHTS,
      permissions.READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES,
      permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
      permissions.READ_REPORT_EXPORT_PLANS,
      permissions.READ_REPORT_EXPORT_REQUESTS,
      permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
      permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
      permissions.READ_LEARNING_EVIDENCE_PACKAGES,
    ],
  });
  store.users.push({
    id: "user_alpha_without_presend_evidence_package",
    tenant_id: "tenant_alpha",
    name: "Alpha Without PreSend Evidence Package",
    email: "alpha-without-presend-evidence-package@example.test",
    phone: "",
    role_ids: ["role_alpha_without_presend_evidence_package"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noPackageSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_presend_evidence_package",
    roleIds: ["role_alpha_without_presend_evidence_package"],
  });

  assert.throws(
    () => readPreflightPackage({ store, session: noPackageSession }),
    /missing permission: pre_send_review_evidence_packages:read/,
  );
});

test("complete evidence and confirmation chain is ready but cannot send deliver or execute", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const evidencePackage = seedReadyPackage({ store, session });

  recordConfirmation({ store, session, evidencePackage });
  const preflightPackage = readPreflightPackage({ store, session });

  assert.equal(
    preflightPackage.package_status,
    preSendReviewEvidencePackageStatuses
      .READY_FOR_INTERNAL_PRESEND_REVIEW,
  );
  assert.equal(preflightPackage.sendable_now, false);
  assert.equal(preflightPackage.deliverable_now, false);
  assert.equal(preflightPackage.executable_now, false);
  assert.equal(preflightPackage.customer_delivery_task_created, false);
  assert.equal(
    preflightPackage.pre_send_preflight_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing confirmation or upstream evidence returns waiting or incomplete without substitute records", () => {
  const waitingStore = createMockDataStore();
  const waitingSession = login({
    store: waitingStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedReadyPackage({ store: waitingStore, session: waitingSession });
  const waitingPackage = readPreflightPackage({
    store: waitingStore,
    session: waitingSession,
  });

  assert.equal(
    waitingPackage.package_status,
    preSendReviewEvidencePackageStatuses.WAITING_FOR_PRESEND_CONFIRMATION,
  );
  assert.deepEqual(waitingStore.pre_send_review_confirmations, []);
  assert.equal(
    waitingPackage.missing_steps.includes("pre_send_review_confirmation"),
    true,
  );

  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompletePackage = readPreflightPackage({
    store: incompleteStore,
    session: incompleteSession,
  });

  assert.equal(
    incompletePackage.package_status,
    preSendReviewEvidencePackageStatuses.INCOMPLETE_PRESEND_EVIDENCE,
  );
  assert.equal(incompleteStore.customer_delivery_method_confirmations.length, 0);
  assert.equal(incompleteStore.pre_send_review_confirmations.length, 0);
});

test("return block cancel unacknowledged risk and missing lock become blocked pre-send risk", () => {
  const cases = [
    {
      label: "return",
      decision:
        preSendReviewConfirmationDecisions.RETURN_FOR_MISSING_EVIDENCE,
      expectedRisk:
        "pre_send_confirmation:return_for_missing_evidence",
    },
    {
      label: "block",
      decision: preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
      expectedRisk: "pre_send_confirmation:block_presend_review",
    },
    {
      label: "cancel",
      decision: preSendReviewConfirmationDecisions.CANCEL_PRESEND_REVIEW,
      expectedRisk: "pre_send_confirmation:cancel_presend_review",
    },
    {
      label: "risk",
      decision: preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
      riskAcknowledged: false,
      expectedRisk: "pre_send_confirmation_risk_not_acknowledged",
    },
    {
      label: "lock",
      decision: preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
      lockAcknowledged: false,
      expectedRisk: "pre_send_review_lock:missing",
    },
  ];

  for (const item of cases) {
    const store = createMockDataStore();
    const session = login({
      store,
      tenantId: "tenant_alpha",
      userId: "user_alpha_admin",
      roleIds: ["role_alpha_admin"],
    });
    const evidencePackage = seedReadyPackage({ store, session });

    recordConfirmation({
      store,
      session,
      evidencePackage,
      decision: item.decision,
      riskAcknowledged: item.riskAcknowledged ?? true,
      lockAcknowledged: item.lockAcknowledged ?? true,
    });
    const preflightPackage = readPreflightPackage({ store, session });

    assert.equal(
      preflightPackage.package_status,
      preSendReviewEvidencePackageStatuses.BLOCKED_BY_PRESEND_RISK,
      item.label,
    );
    assert.equal(
      preflightPackage.risk_items.some(
        (risk) => risk.risk_key === item.expectedRisk,
      ),
      true,
      item.label,
    );
  }
});

test("pre-send review evidence package output has no effective timestamp or action fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const evidencePackage = seedReadyPackage({ store, session });

  recordConfirmation({ store, session, evidencePackage });
  const preflightPackage = readPreflightPackage({ store, session });
  const json = JSON.stringify(preflightPackage);

  assertNoForbiddenFields(preflightPackage);
  assert.doesNotMatch(
    json,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path|job_id|attachment_url|customer_link/,
  );
});

test("pre-send review evidence package module has no real AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/preSendReviewEvidencePackage.js",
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
  assert.doesNotMatch(source, /setTimeout|setInterval|Worker|queueMicrotask/);
  assert.doesNotMatch(source, /real_training_started:\s*true/);
});
