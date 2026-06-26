import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerDeliveryMethodStatuses,
  customerDeliveryMethodTypes,
  recordCustomerDeliveryMethodConfirmation,
} from "../src/domain/customerDeliveryMethodConfirmation.js";
import { readTenantCustomerDeliveryMethodEvidencePackages } from "../src/domain/customerDeliveryMethodEvidencePackage.js";
import {
  customerSendExecutionAuthorizationDecisions,
  recordCustomerSendExecutionAuthorizationDecision,
} from "../src/domain/customerSendExecutionAuthorizationDecision.js";
import {
  customerSendExecutionOverviewConfirmationDecisions,
  customerSendExecutionOverviewConfirmationStatuses,
  readTenantCustomerSendExecutionOverviewConfirmations,
  recordCustomerSendExecutionOverviewConfirmation,
} from "../src/domain/customerSendExecutionOverviewConfirmation.js";
import {
  createCustomerSendExecutionRequest,
  customerSendExecutionRequestStatuses,
} from "../src/domain/customerSendExecutionRequest.js";
import { readTenantCustomerSendExecutionPreflights } from "../src/domain/customerSendExecutionPreflight.js";
import { createCustomerSendRequest } from "../src/domain/customerSendRequest.js";
import {
  customerSendAuthorizationDecisions,
  recordCustomerSendAuthorizationDecision,
} from "../src/domain/customerSendAuthorizationDecision.js";
import {
  customerSendHandoffConfirmationDecisions,
  recordCustomerSendHandoffConfirmation,
} from "../src/domain/customerSendHandoffConfirmation.js";
import { readTenantCustomerSendHandoffOverview } from "../src/domain/customerSendHandoffOverview.js";
import {
  customerSendExecutionFinalOverviewStatuses,
  readTenantCustomerSendExecutionFinalOverview,
} from "../src/domain/customerSendExecutionFinalOverview.js";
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
  preSendReviewConfirmationDecisions,
  recordPreSendReviewConfirmation,
} from "../src/domain/preSendReviewConfirmation.js";
import { readTenantPreSendReviewEvidencePackages } from "../src/domain/preSendReviewEvidencePackage.js";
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

const OVERVIEW_TIME = "2026-01-16T00:35:00.000Z";
const METHOD_PACKAGE_TIME = "2026-01-16T00:38:00.000Z";
const PRESEND_PACKAGE_TIME = "2026-01-16T00:40:00.000Z";
const SNAPSHOT_TIME = "2026-01-16T00:43:00.000Z";
const HANDOFF_TIME = "2026-01-16T00:44:00.000Z";
const CONFIRMATION_TIME = "2026-01-16T00:45:00.000Z";
const PREFLIGHT_TIME = "2026-01-16T00:47:00.000Z";
const REQUEST_TIME = "2026-01-16T00:48:00.000Z";
const DECISION_TIME = "2026-01-16T00:49:00.000Z";
const ACCEPTANCE_TIME = "2026-01-16T00:50:00.000Z";
const FINAL_OVERVIEW_TIME = "2026-01-16T00:51:00.000Z";
const OVERVIEW_CONFIRMATION_TIME = "2026-01-16T00:52:00.000Z";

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
    createdAt: "2026-01-16T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-16T00:01:00.000Z",
    audit: auditToStore(store),
  });
};

const seedAuthorizedExportChain = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  createReviewedDraft({ store, session, conversationId, content: "Style one" });
  createReviewedDraft({ store, session, conversationId, content: "Style two" });
  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-16T00:05:00.000Z",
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
    createdAt: "2026-01-16T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-16T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-16T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-16T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-16T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const exportRequest = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-16T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: exportRequest.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-16T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-16T00:17:00.000Z",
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
    createdAt: "2026-01-16T00:18:00.000Z",
    planGeneratedAt: "2026-01-16T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-16T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-16T00:20:00.000Z",
    preflightCreatedAt: "2026-01-16T00:19:00.000Z",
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
    createdAt: "2026-01-16T00:22:00.000Z",
    preflightCreatedAt: "2026-01-16T00:19:00.000Z",
    audit: auditToStore(store),
  });
};

const seedReadyPreSendEvidencePackage = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  seedAuthorizedExportChain({ store, session, conversationId });
  const overview = readTenantReportExportHandoffOverview({
    context: session,
    store,
    createdAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).overview;
  const handoffConfirmation = recordReportExportHandoffConfirmation({
    context: session,
    store,
    exportHandoffOverviewId: overview.export_handoff_overview_id,
    confirmationDecision:
      reportExportHandoffConfirmationDecisions
        .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
    confirmationReason: "Human confirms future delivery review.",
    merchantSummaryAcknowledged: true,
    riskAcknowledged: true,
    createdAt: "2026-01-16T00:36:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

  recordCustomerDeliveryMethodConfirmation({
    context: session,
    store,
    exportHandoffConfirmationId:
      handoffConfirmation.export_handoff_confirmation_id,
    deliveryMethodStatus:
      customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
    deliveryMethodType: customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
    confirmationReason: "Human confirms future method review only.",
    customerContactReviewed: true,
    deliveryInstructionsReviewed: true,
    createdAt: "2026-01-16T00:37:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });
  const methodPackage = readTenantCustomerDeliveryMethodEvidencePackages({
    context: session,
    store,
    createdAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];

  recordPreSendReviewConfirmation({
    context: session,
    store,
    customerDeliveryMethodEvidencePackageId:
      methodPackage.customer_delivery_method_evidence_package_id,
    decision:
      preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW,
    reason: "Human confirms pre-send review gate only.",
    riskAcknowledged: true,
    lockAcknowledged: true,
    createdAt: "2026-01-16T00:39:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

  return readTenantPreSendReviewEvidencePackages({
    context: session,
    store,
    createdAt: PRESEND_PACKAGE_TIME,
    packageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];
};

const readPreflight = ({ store, session }) =>
  readTenantCustomerSendExecutionPreflights({
    context: session,
    store,
    createdAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).preflights[0];

const seedReadyPreflight = ({
  store = createMockDataStore(),
  tenantId = "tenant_alpha",
  userId = "user_alpha_admin",
  roleIds = ["role_alpha_admin"],
  conversationId = "conversation_alpha_booking",
} = {}) => {
  const session = login({ store, tenantId, userId, roleIds });
  const preSendEvidencePackage = seedReadyPreSendEvidencePackage({
    store,
    session,
    conversationId,
  });
  const request = createCustomerSendRequest({
    context: session,
    store,
    preSendReviewEvidencePackageId:
      preSendEvidencePackage.pre_send_review_evidence_package_id,
    requestReason: "Human records a customer send request placeholder only.",
    recipientReviewed: true,
    messagePreviewReviewed: true,
    riskAcknowledged: true,
    createdAt: "2026-01-16T00:41:00.000Z",
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).request;

  recordCustomerSendAuthorizationDecision({
    context: session,
    store,
    customerSendRequestId: request.customer_send_request_id,
    decision:
      customerSendAuthorizationDecisions.AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND,
    decisionReason: "Human records authorization gate only.",
    riskAcknowledged: true,
    auditLockAcknowledged: true,
    sendLockAcknowledged: true,
    createdAt: "2026-01-16T00:42:00.000Z",
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });
  const handoffOverview = readTenantCustomerSendHandoffOverview({
    context: session,
    store,
    createdAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).overview;

  recordCustomerSendHandoffConfirmation({
    context: session,
    store,
    customerSendHandoffOverviewId:
      handoffOverview.customer_send_handoff_overview_id,
    decision:
      customerSendHandoffConfirmationDecisions
        .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
    confirmationReason: "Human records handoff confirmation gate only.",
    riskAcknowledged: true,
    handoffLockAcknowledged: true,
    sendLockAcknowledged: true,
    createdAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

  return { store, session, preflight: readPreflight({ store, session }) };
};

const createExecutionRequest = ({
  store,
  session,
  preflight = readPreflight({ store, session }),
  requestStatus =
    customerSendExecutionRequestStatuses.PENDING_SECOND_SEND_AUTHORIZATION,
  riskAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  createCustomerSendExecutionRequest({
    context: session,
    store,
    customerSendExecutionPreflightId:
      preflight.customer_send_execution_preflight_id,
    requestStatus,
    requestReason: `Human records ${requestStatus} as a gate placeholder.`,
    secondAuthorizationRequired: true,
    riskAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    createdAt: REQUEST_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).request;

const seedExecutionRequest = (options = {}) => {
  const seeded = seedReadyPreflight(options);
  const request = createExecutionRequest({
    store: seeded.store,
    session: seeded.session,
    preflight: seeded.preflight,
  });

  return { ...seeded, request };
};

const recordDecision = ({
  store,
  session,
  request,
  decision =
    customerSendExecutionAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION,
  riskAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendExecutionAuthorizationDecision({
    context: session,
    store,
    customerSendExecutionRequestId:
      request.customer_send_execution_request_id,
    decision,
    decisionReason: `Human records ${decision} as audit only.`,
    riskAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    createdAt: DECISION_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).authorization_decision;

const readOverview = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalOverview({
    context: session,
    store,
    generatedAt: FINAL_OVERVIEW_TIME,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).overview;

const recordOverviewConfirmation = ({
  store,
  session,
  overview = readOverview({ store, session }),
  decision =
    customerSendExecutionOverviewConfirmationDecisions
      .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW,
  riskAcknowledged = true,
  auditLockAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendExecutionOverviewConfirmation({
    context: session,
    store,
    customerSendExecutionFinalOverviewId:
      overview.customer_send_execution_final_overview_id,
    decision,
    decisionReason: `Human records ${decision} as a gate only.`,
    riskAcknowledged,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    createdAt: OVERVIEW_CONFIRMATION_TIME,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

const readConfirmations = ({ store, session }) =>
  readTenantCustomerSendExecutionOverviewConfirmations({
    context: session,
    store,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;

const assertNoForbiddenFields = (record) => {
  const forbiddenFields = [
    "message_id",
    "job_id",
    "task_id",
    "queue_id",
    "platform_request_id",
    "download_url",
    "attachment_url",
    "sent_at",
    "delivered_at",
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

test("customer send execution overview confirmation decisions stay gate-only", () => {
  assert.deepEqual(
    Object.values(customerSendExecutionOverviewConfirmationDecisions).sort(),
    [
      "block_customer_send_execution_overview",
      "cancel_customer_send_execution_overview",
      "confirm_for_future_customer_send_execution_review",
      "return_customer_send_execution_overview",
    ],
  );
  assert.deepEqual(
    Object.values(customerSendExecutionOverviewConfirmationStatuses).sort(),
    [
      "blocked_before_customer_send_execution_review",
      "cancelled_before_customer_send_execution_review",
      "confirmed_for_future_customer_send_execution_review",
      "returned_before_customer_send_execution_review",
    ],
  );
});

test("customer send execution overview confirmations are tenant-scoped", () => {
  const store = createMockDataStore();
  const alpha = seedExecutionRequest({ store });
  const beta = seedExecutionRequest({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  recordDecision({ store, session: alpha.session, request: alpha.request });
  recordDecision({
    store,
    session: beta.session,
    request: beta.request,
    decision:
      customerSendExecutionAuthorizationDecisions
        .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST,
    riskAcknowledged: false,
  });

  const alphaOverview = readOverview({ store, session: alpha.session });
  const betaOverview = readOverview({ store, session: beta.session });

  recordOverviewConfirmation({
    store,
    session: alpha.session,
    overview: alphaOverview,
  });
  recordOverviewConfirmation({
    store,
    session: beta.session,
    overview: betaOverview,
    decision:
      customerSendExecutionOverviewConfirmationDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
    riskAcknowledged: false,
  });

  const alphaRows = readConfirmations({ store, session: alpha.session });
  const betaRows = readConfirmations({ store, session: beta.session });

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.match(
    alphaRows[0].customer_send_execution_overview_confirmation_id,
    /tenant_alpha/,
  );
  assert.match(
    betaRows[0].customer_send_execution_overview_confirmation_id,
    /tenant_beta/,
  );
  assert.throws(
    () =>
      recordCustomerSendExecutionOverviewConfirmation({
        context: alpha.session,
        store,
        customerSendExecutionFinalOverviewId:
          betaOverview.customer_send_execution_final_overview_id,
        decision:
          customerSendExecutionOverviewConfirmationDecisions
            .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
        decisionReason: "Cross tenant attempt.",
        createdAt: OVERVIEW_CONFIRMATION_TIME,
        audit: auditToStore(store),
      }),
    /was not found for the current tenant/,
  );
});

test("missing permissions block creating and reading execution overview confirmations", () => {
  const { store, session, request } = seedExecutionRequest();
  recordDecision({ store, session, request });
  const overview = readOverview({ store, session });
  const staffSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  assert.throws(
    () =>
      recordCustomerSendExecutionOverviewConfirmation({
        context: staffSession,
        store,
        customerSendExecutionFinalOverviewId:
          overview.customer_send_execution_final_overview_id,
        decision:
          customerSendExecutionOverviewConfirmationDecisions
            .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW,
        decisionReason: "Missing write permission.",
        riskAcknowledged: true,
        createdAt: OVERVIEW_CONFIRMATION_TIME,
        acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
        preflightCreatedAt: PREFLIGHT_TIME,
        confirmationCreatedAt: CONFIRMATION_TIME,
        handoffCreatedAt: HANDOFF_TIME,
        snapshotCreatedAt: SNAPSHOT_TIME,
        packageCreatedAt: PRESEND_PACKAGE_TIME,
        customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /missing permission: customer_send_execution_overview_confirmations:write/,
  );

  const noReadPermissions = findById(
    store.roles,
    "role_alpha_admin",
  ).permissions.filter(
    (permission) =>
      permission !==
      permissions.READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATIONS,
  );

  store.roles.push({
    id: "role_alpha_without_execution_overview_confirmation_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Execution Overview Confirmation Read",
    permissions: noReadPermissions,
  });
  store.users.push({
    id: "user_alpha_without_execution_overview_confirmation_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Execution Overview Confirmation Read",
    email: "alpha-without-execution-overview-confirmation-read@example.test",
    phone: "",
    role_ids: ["role_alpha_without_execution_overview_confirmation_read"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_execution_overview_confirmation_read",
    roleIds: ["role_alpha_without_execution_overview_confirmation_read"],
  });

  assert.throws(
    () => readConfirmations({ store, session: noReadSession }),
    /missing permission: customer_send_execution_overview_confirmations:read/,
  );
  assert.equal(store.customer_send_execution_overview_confirmations.length, 0);
});

test("ready Phase 2.44 overview can confirm but remains non-executable", () => {
  const { store, session, request } = seedExecutionRequest();
  recordDecision({ store, session, request });
  const overview = readOverview({ store, session });
  const result = recordOverviewConfirmation({ store, session, overview });
  const readModel = readConfirmations({ store, session })[0];

  assert.equal(
    overview.overview_status,
    customerSendExecutionFinalOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_HANDOFF,
  );
  assert.equal(
    result.confirmation.confirmation_status,
    customerSendExecutionOverviewConfirmationStatuses
      .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW,
  );
  assert.equal(result.confirmation.audit_lock.locked, true);
  assert.equal(result.confirmation.execution_lock.locked, true);
  assert.equal(result.confirmation.send_lock.locked, true);
  assert.equal(result.confirmation.sendable_now, false);
  assert.equal(result.confirmation.deliverable_now, false);
  assert.equal(result.confirmation.executable_now, false);
  assert.equal(readModel.source_final_overview_visible, true);
  assert.equal(readModel.non_executable_protection.executable_now, false);
});

test("waiting incomplete and blocked Phase 2.44 overviews cannot confirm", () => {
  const cases = [
    {
      label: "waiting",
      create: () => seedExecutionRequest(),
      expectedStatus:
        "waiting_for_customer_send_execution_acceptance_snapshot",
    },
    {
      label: "incomplete",
      create: () => {
        const store = createMockDataStore();
        const session = login({
          store,
          tenantId: "tenant_alpha",
          userId: "user_alpha_admin",
          roleIds: ["role_alpha_admin"],
        });
        return { store, session };
      },
      expectedStatus:
        "incomplete_customer_send_execution_acceptance_snapshot",
    },
    {
      label: "blocked",
      create: () => {
        const seeded = seedExecutionRequest();
        recordDecision({
          store: seeded.store,
          session: seeded.session,
          request: seeded.request,
          decision:
            customerSendExecutionAuthorizationDecisions
              .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST,
          riskAcknowledged: false,
        });
        return seeded;
      },
      expectedStatus: "blocked_customer_send_execution_handoff",
    },
  ];

  for (const item of cases) {
    const { store, session } = item.create();
    const overview = readOverview({ store, session });

    assert.equal(overview.overview_status, item.expectedStatus, item.label);
    assert.throws(
      () => recordOverviewConfirmation({ store, session, overview }),
      /customer send execution overview cannot be confirmed/,
      item.label,
    );

    for (const decision of [
      customerSendExecutionOverviewConfirmationDecisions
        .RETURN_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      customerSendExecutionOverviewConfirmationDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      customerSendExecutionOverviewConfirmationDecisions
        .CANCEL_CUSTOMER_SEND_EXECUTION_OVERVIEW,
    ]) {
      const result = recordOverviewConfirmation({
        store,
        session,
        overview,
        decision,
        riskAcknowledged: false,
      }).confirmation;

      assert.notEqual(
        result.confirmation_status,
        customerSendExecutionOverviewConfirmationStatuses
          .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW,
      );
      assert.equal(result.blocking_or_return_reasons.length > 0, true);
      assert.equal(result.sendable_now, false);
      assert.equal(result.deliverable_now, false);
      assert.equal(result.executable_now, false);
    }
  }
});

test("risk missing locks missing steps and risk items block confirm", () => {
  const cases = [
    {
      label: "risk acknowledgement",
      mutate: () => ({}),
      params: { riskAcknowledged: false },
      reason: "risk_acknowledgement:missing",
    },
    {
      label: "audit lock acknowledgement",
      mutate: () => ({}),
      params: { auditLockAcknowledged: false },
      reason: "audit_lock:missing",
    },
    {
      label: "execution lock acknowledgement",
      mutate: () => ({}),
      params: { executionLockAcknowledged: false },
      reason: "execution_lock:missing",
    },
    {
      label: "send lock acknowledgement",
      mutate: () => ({}),
      params: { sendLockAcknowledged: false },
      reason: "send_lock:missing",
    },
    {
      label: "missing steps",
      mutate: ({ store }) => {
        store.customer_send_execution_authorization_decisions.splice(0);
      },
      params: {},
      reason:
        "customer_send_execution_final_overview_missing_steps",
    },
    {
      label: "risk items",
      mutate: ({ request }) => {
        request.risk_acknowledged = false;
      },
      params: {},
      reason: "customer_send_execution_final_overview_risk_items",
    },
  ];

  for (const item of cases) {
    const { store, session, request } = seedExecutionRequest();
    recordDecision({ store, session, request });
    item.mutate({ store, session, request });
    const overview = readOverview({ store, session });

    assert.throws(
      () =>
        recordOverviewConfirmation({
          store,
          session,
          overview,
          ...item.params,
        }),
      /customer send execution overview cannot be confirmed/,
      item.label,
    );

    const blocked = recordOverviewConfirmation({
      store,
      session,
      overview,
      decision:
        customerSendExecutionOverviewConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      ...item.params,
    }).confirmation;

    assert.equal(
      blocked.blocking_or_return_reasons.some(
        (reason) => reason.reason_key === item.reason,
      ),
      true,
      item.label,
    );
  }
});

test("confirm return block and cancel only write gate records", () => {
  const decisions = [
    {
      decision:
        customerSendExecutionOverviewConfirmationDecisions
          .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW,
      riskAcknowledged: true,
    },
    {
      decision:
        customerSendExecutionOverviewConfirmationDecisions
          .RETURN_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendExecutionOverviewConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendExecutionOverviewConfirmationDecisions
          .CANCEL_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      riskAcknowledged: false,
    },
  ];

  for (const item of decisions) {
    const { store, session, request } = seedExecutionRequest();
    recordDecision({ store, session, request });
    const overview = readOverview({ store, session });
    const before = {
      messages: store.messages.length,
      knowledge: JSON.stringify(store.knowledge_items),
      tenantConfigs: JSON.stringify(store.tenant_configs),
      executionRequests: store.customer_send_execution_requests.length,
      authorizations:
        store.customer_send_execution_authorization_decisions.length,
      finalOverviews: store.customer_send_execution_final_overviews.length,
      sentReplies: store.sent_replies,
    };

    const result = recordOverviewConfirmation({
      store,
      session,
      overview,
      decision: item.decision,
      riskAcknowledged: item.riskAcknowledged,
    }).confirmation;
    const readModel = readConfirmations({ store, session })[0];
    const json = JSON.stringify(readModel);

    assert.equal(store.messages.length, before.messages);
    assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
    assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
    assert.equal(
      store.customer_send_execution_requests.length,
      before.executionRequests,
    );
    assert.equal(
      store.customer_send_execution_authorization_decisions.length,
      before.authorizations,
    );
    assert.equal(
      store.customer_send_execution_final_overviews.length,
      before.finalOverviews,
    );
    assert.equal(store.sent_replies, before.sentReplies);
    assert.equal(
      store.customer_send_execution_overview_confirmations.length,
      1,
    );
    assert.equal(result.customer_message_sent, false);
    assert.equal(result.platform_write_performed, false);
    assert.equal(result.platform_sync_performed, false);
    assert.equal(result.customer_delivery_task_created, false);
    assert.equal(result.customer_attachment_created, false);
    assert.equal(result.access_link_created, false);
    assert.equal(result.export_job_created, false);
    assert.equal(result.queue_record_created, false);
    assert.equal(result.worker_started, false);
    assert.equal(result.real_model_network_called, false);
    assert.equal(result.real_training_started, false);
    assert.equal(result.vector_store_written, false);
    assert.equal(result.external_hooks_called, false);
    assert.equal(readModel.sendable_now, false);
    assert.equal(readModel.deliverable_now, false);
    assert.equal(readModel.executable_now, false);
    assert.doesNotMatch(
      json,
      /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|queued_at|started_at|completed_at/,
    );
    assertNoForbiddenFields(readModel);
  }
});

test("customer send execution overview confirmation module has no real execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionOverviewConfirmation.js",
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
