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
  customerSendExecutionFinalReviewPreflightStatuses,
  readTenantCustomerSendExecutionFinalReviewPreflights,
} from "../src/domain/customerSendExecutionFinalReviewPreflight.js";
import {
  customerSendExecutionFinalReviewRequestDecisions,
  customerSendExecutionFinalReviewRequestStatuses,
  readTenantCustomerSendExecutionFinalReviewRequests,
  recordCustomerSendExecutionFinalReviewRequest,
} from "../src/domain/customerSendExecutionFinalReviewRequest.js";
import {
  customerSendExecutionFinalReviewAuthorizationDecisions,
  customerSendExecutionFinalReviewAuthorizationStatuses,
  readTenantCustomerSendExecutionFinalReviewAuthorizationDecisions,
  recordCustomerSendExecutionFinalReviewAuthorizationDecision,
} from "../src/domain/customerSendExecutionFinalReviewAuthorizationDecision.js";
import {
  customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses,
  readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages,
} from "../src/domain/customerSendExecutionFinalReviewAuthorizationEvidencePackage.js";
import {
  customerSendExecutionFinalReviewOverviewStatuses,
  readTenantCustomerSendExecutionFinalReviewOverview,
} from "../src/domain/customerSendExecutionFinalReviewOverview.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationDecisions,
  customerSendExecutionFinalReviewOverviewConfirmationStatuses,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmations,
  recordCustomerSendExecutionFinalReviewOverviewConfirmation,
} from "../src/domain/customerSendExecutionFinalReviewOverviewConfirmation.js";
import {
  customerSendExecutionOverviewConfirmationDecisions,
  recordCustomerSendExecutionOverviewConfirmation,
} from "../src/domain/customerSendExecutionOverviewConfirmation.js";
import { readTenantCustomerSendExecutionFinalOverview } from "../src/domain/customerSendExecutionFinalOverview.js";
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

const OVERVIEW_TIME = "2026-01-17T00:35:00.000Z";
const METHOD_PACKAGE_TIME = "2026-01-17T00:38:00.000Z";
const PRESEND_PACKAGE_TIME = "2026-01-17T00:40:00.000Z";
const SNAPSHOT_TIME = "2026-01-17T00:43:00.000Z";
const HANDOFF_TIME = "2026-01-17T00:44:00.000Z";
const CONFIRMATION_TIME = "2026-01-17T00:45:00.000Z";
const PREFLIGHT_TIME = "2026-01-17T00:47:00.000Z";
const REQUEST_TIME = "2026-01-17T00:48:00.000Z";
const DECISION_TIME = "2026-01-17T00:49:00.000Z";
const ACCEPTANCE_TIME = "2026-01-17T00:50:00.000Z";
const FINAL_OVERVIEW_TIME = "2026-01-17T00:51:00.000Z";
const OVERVIEW_CONFIRMATION_TIME = "2026-01-17T00:52:00.000Z";
const PACKAGE_TIME = "2026-01-17T00:53:00.000Z";
const FINAL_REVIEW_PREFLIGHT_TIME = "2026-01-17T00:54:00.000Z";
const FINAL_REVIEW_REQUEST_TIME = "2026-01-17T00:55:00.000Z";
const FINAL_REVIEW_AUTHORIZATION_TIME = "2026-01-17T00:56:00.000Z";
const FINAL_REVIEW_ACCEPTANCE_TIME = "2026-01-17T00:57:00.000Z";
const FINAL_REVIEW_OVERVIEW_TIME = "2026-01-17T00:58:00.000Z";
const FINAL_REVIEW_OVERVIEW_CONFIRMATION_TIME =
  "2026-01-17T00:59:00.000Z";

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
    createdAt: "2026-01-17T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-17T00:01:00.000Z",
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
    createdAt: "2026-01-17T00:05:00.000Z",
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
    createdAt: "2026-01-17T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-17T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-17T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-17T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-17T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const exportRequest = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-17T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: exportRequest.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-17T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-17T00:17:00.000Z",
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
    createdAt: "2026-01-17T00:18:00.000Z",
    planGeneratedAt: "2026-01-17T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-17T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-17T00:20:00.000Z",
    preflightCreatedAt: "2026-01-17T00:19:00.000Z",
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
    createdAt: "2026-01-17T00:22:00.000Z",
    preflightCreatedAt: "2026-01-17T00:19:00.000Z",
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
    createdAt: "2026-01-17T00:36:00.000Z",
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
    createdAt: "2026-01-17T00:37:00.000Z",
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
    createdAt: "2026-01-17T00:39:00.000Z",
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

const readExecutionPreflight = ({ store, session }) =>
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

const seedReadyExecutionPreflight = ({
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
    createdAt: "2026-01-17T00:41:00.000Z",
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
    createdAt: "2026-01-17T00:42:00.000Z",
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

  return {
    store,
    session,
    preflight: readExecutionPreflight({ store, session }),
  };
};

const createExecutionRequest = ({
  store,
  session,
  preflight = readExecutionPreflight({ store, session }),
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
  const seeded = seedReadyExecutionPreflight(options);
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

const readFinalReviewPreflight = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewPreflights({
    context: session,
    store,
    generatedAt: FINAL_REVIEW_PREFLIGHT_TIME,
    packageGeneratedAt: PACKAGE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).preflights[0];

const recordFinalReviewRequest = ({
  store,
  session,
  preflight = readFinalReviewPreflight({ store, session }),
  decision =
    customerSendExecutionFinalReviewRequestDecisions
      .REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  riskAcknowledged = true,
  auditLockAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendExecutionFinalReviewRequest({
    context: session,
    store,
    customerSendExecutionFinalReviewPreflightId:
      preflight.customer_send_execution_final_review_preflight_id,
    decision,
    decisionReason: `Human records ${decision} as final review gate only.`,
    riskAcknowledged,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    createdAt: FINAL_REVIEW_REQUEST_TIME,
    packageGeneratedAt: PACKAGE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).request;

const readFinalReviewRequests = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewRequests({
    context: session,
    store,
    createdAt: FINAL_REVIEW_REQUEST_TIME,
    packageGeneratedAt: PACKAGE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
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

const recordFinalReviewAuthorization = ({
  store,
  session,
  request,
  decision =
    customerSendExecutionFinalReviewAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  riskAcknowledged = true,
  auditLockAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendExecutionFinalReviewAuthorizationDecision({
    context: session,
    store,
    customerSendExecutionFinalReviewRequestId:
      request.customer_send_execution_final_review_request_id,
    decision,
    decisionReason: `Human records ${decision} as final review authorization audit only.`,
    riskAcknowledged,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    createdAt: FINAL_REVIEW_AUTHORIZATION_TIME,
    packageGeneratedAt: PACKAGE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).authorization_decision;

const readFinalReviewAuthorizations = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewAuthorizationDecisions({
    context: session,
    store,
    createdAt: FINAL_REVIEW_AUTHORIZATION_TIME,
    packageGeneratedAt: PACKAGE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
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

const readFinalReviewEvidencePackage = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages({
    context: session,
    store,
    generatedAt: FINAL_REVIEW_ACCEPTANCE_TIME,
    packageGeneratedAt: PACKAGE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];

const readFinalReviewOverview = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewOverview({
    context: session,
    store,
    generatedAt: FINAL_REVIEW_OVERVIEW_TIME,
    packageGeneratedAt: FINAL_REVIEW_ACCEPTANCE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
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

const recordFinalReviewOverviewConfirmation = ({
  store,
  session,
  overview = readFinalReviewOverview({ store, session }),
  decision =
    customerSendExecutionFinalReviewOverviewConfirmationDecisions
      .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  riskAcknowledged = true,
  auditLockAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendExecutionFinalReviewOverviewConfirmation({
    context: session,
    store,
    customerSendExecutionFinalReviewOverviewId:
      overview.customer_send_execution_final_review_overview_id,
    decision,
    decisionReason: `Human records ${decision} for final review overview only.`,
    riskAcknowledged,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    createdAt: FINAL_REVIEW_OVERVIEW_CONFIRMATION_TIME,
    packageGeneratedAt: FINAL_REVIEW_ACCEPTANCE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
    acceptanceSnapshotCreatedAt: ACCEPTANCE_TIME,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const readFinalReviewOverviewConfirmations = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmations({
    context: session,
    store,
    packageGeneratedAt: FINAL_REVIEW_ACCEPTANCE_TIME,
    finalOverviewGeneratedAt: FINAL_OVERVIEW_TIME,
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

const createFinalReviewAcceptancePackageFixture = ({
  tenantId = "tenant_alpha",
  idSuffix = "ready",
  snapshotStatus =
    customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE,
  missingSteps = [],
  riskItems = [],
  auditLocked = true,
  executionLocked = true,
  sendLocked = true,
}) => ({
  customer_send_execution_final_review_authorization_evidence_package_id:
    `customer_send_execution_final_review_authorization_evidence_package_${tenantId}_${idSuffix}`,
  tenant_id: tenantId,
  customer_send_execution_final_review_preflight_id:
    `customer_send_execution_final_review_preflight_${tenantId}_${idSuffix}`,
  customer_send_execution_final_review_request_id:
    `customer_send_execution_final_review_request_${tenantId}_${idSuffix}`,
  customer_send_execution_final_review_authorization_id:
    `customer_send_execution_final_review_authorization_${tenantId}_${idSuffix}`,
  snapshot_status: snapshotStatus,
  evidence_steps: [
    {
      step_key: "customer_send_execution_final_review_authorization_decision",
      status: "authorized_for_future_customer_send_execution_final_review",
      reference_id:
        `customer_send_execution_final_review_authorization_${tenantId}_${idSuffix}`,
      actor: `user_${tenantId.replace("tenant_", "")}_admin`,
      detail: "Fixture Phase 2.50 authorization evidence.",
      ready:
        snapshotStatus ===
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE,
      risk_acknowledged: riskItems.length === 0,
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    },
  ],
  missing_steps: missingSteps,
  risk_items: riskItems,
  final_acceptance_checks: [
    {
      check_key: "non_sendable_non_deliverable_non_executable_boundary",
      check_status: "protected",
      detail: "Fixture Phase 2.50 boundary remains protected.",
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    },
  ],
  audit_lock: {
    locked: auditLocked,
    status: auditLocked
      ? "customer_send_execution_final_review_audit_locked"
      : "missing_customer_send_execution_final_review_audit_lock",
    label: "Fixture Phase 2.50 audit lock.",
  },
  execution_lock: {
    locked: executionLocked,
    status: executionLocked
      ? "customer_send_execution_final_review_execution_locked"
      : "missing_customer_send_execution_final_review_execution_lock",
    label: "Fixture Phase 2.50 execution lock.",
  },
  send_lock: {
    locked: sendLocked,
    status: sendLocked
      ? "customer_send_execution_final_review_send_locked"
      : "missing_customer_send_execution_final_review_send_lock",
    label: "Fixture Phase 2.50 send lock.",
  },
  generated_at: FINAL_REVIEW_ACCEPTANCE_TIME,
  read_model_only: true,
  final_read_only_acceptance_only: true,
  customer_send_execution_final_review_authorization_evidence_package_only:
    true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const pushFinalReviewPackageFixture = (store, options = {}) => {
  const packageRecord = createFinalReviewAcceptancePackageFixture(options);

  store.customer_send_execution_final_review_authorization_evidence_packages.push(
    packageRecord,
  );

  return packageRecord;
};

const seedConfirmedOverview = (options = {}) => {
  const seeded = seedExecutionRequest(options);
  recordDecision({
    store: seeded.store,
    session: seeded.session,
    request: seeded.request,
  });
  const overview = readOverview({
    store: seeded.store,
    session: seeded.session,
  });
  recordOverviewConfirmation({
    store: seeded.store,
    session: seeded.session,
    overview,
  });

  return { ...seeded, overview };
};

const assertNoForbiddenFields = (record) => {
  const forbiddenFields = [
    "message_id",
    "platform_message_id",
    "delivery_id",
    "queue_job_id",
    "job_id",
    "task_id",
    "queue_id",
    "platform_request_id",
    "download_url",
    "attachment_url",
    "file_path",
    "external_request_id",
    "effective_timestamp",
    "effective_at",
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

test("customer send execution final review preflight statuses stay read-only", () => {
  assert.deepEqual(
    Object.values(customerSendExecutionFinalReviewPreflightStatuses).sort(),
    [
      "blocked_customer_send_execution_review_preflight",
      "incomplete_customer_send_execution_non_executable_review",
      "ready_for_future_customer_send_execution_review_preflight",
      "waiting_for_customer_send_execution_non_executable_review",
    ],
  );
});

test("final review preflights are tenant-scoped", () => {
  const store = createMockDataStore();
  const alpha = seedConfirmedOverview({ store });
  const beta = seedExecutionRequest({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  recordDecision({
    store,
    session: beta.session,
    request: beta.request,
    decision:
      customerSendExecutionAuthorizationDecisions
        .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST,
    riskAcknowledged: false,
  });
  recordOverviewConfirmation({
    store,
    session: beta.session,
    overview: readOverview({ store, session: beta.session }),
    decision:
      customerSendExecutionOverviewConfirmationDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
    riskAcknowledged: false,
  });

  const alphaPreflight = readFinalReviewPreflight({
    store,
    session: alpha.session,
  });
  const betaPreflight = readFinalReviewPreflight({
    store,
    session: beta.session,
  });

  assert.equal(alphaPreflight.tenant_id, "tenant_alpha");
  assert.equal(betaPreflight.tenant_id, "tenant_beta");
  assert.match(
    alphaPreflight.customer_send_execution_final_review_preflight_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPreflight.customer_send_execution_final_review_preflight_id,
    /tenant_beta/,
  );
  assert.equal(JSON.stringify(alphaPreflight).includes("tenant_beta"), false);
});

test("missing read permission blocks final review preflights", () => {
  const { store, session } = seedConfirmedOverview();
  const noReadPermissions = findById(
    store.roles,
    "role_alpha_admin",
  ).permissions.filter(
    (permission) =>
      permission !==
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_PREFLIGHTS,
  );

  store.roles.push({
    id: "role_alpha_without_final_review_preflight_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Preflight Read",
    permissions: noReadPermissions,
  });
  store.users.push({
    id: "user_alpha_without_final_review_preflight_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Preflight Read",
    email: "alpha-without-final-review-preflight-read@example.test",
    phone: "",
    role_ids: ["role_alpha_without_final_review_preflight_read"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_preflight_read",
    roleIds: ["role_alpha_without_final_review_preflight_read"],
  });

  assert.throws(
    () => readFinalReviewPreflight({ store, session: noReadSession }),
    /missing permission: customer_send_execution_final_review_preflights:read/,
  );
  assert.equal(readFinalReviewPreflight({ store, session }).sendable_now, false);
});

test("ready Phase 2.46 package creates ready final review preflight but remains non-executable", () => {
  const { store, session } = seedConfirmedOverview();
  const preflight = readFinalReviewPreflight({ store, session });

  assert.equal(
    preflight.preflight_status,
    customerSendExecutionFinalReviewPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT,
  );
  assert.equal(preflight.failure_reasons.length, 0);
  assert.equal(preflight.missing_steps.length, 0);
  assert.equal(preflight.risk_items.length, 0);
  assert.equal(preflight.audit_lock.locked, true);
  assert.equal(preflight.execution_lock.locked, true);
  assert.equal(preflight.send_lock.locked, true);
  assert.equal(preflight.sendable_now, false);
  assert.equal(preflight.deliverable_now, false);
  assert.equal(preflight.executable_now, false);
  assert.equal(
    preflight.final_review_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing or waiting Phase 2.46 package returns waiting or incomplete without substitute writes", () => {
  const emptyStore = createMockDataStore();
  const emptySession = login({
    store: emptyStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const before = {
    confirmations:
      emptyStore.customer_send_execution_overview_confirmations.length,
    packages:
      emptyStore
        .customer_send_execution_overview_confirmation_evidence_packages
        .length,
    preflights:
      emptyStore.customer_send_execution_final_review_preflights.length,
  };
  const missingAll = readFinalReviewPreflight({
    store: emptyStore,
    session: emptySession,
  });

  assert.equal(
    [
      customerSendExecutionFinalReviewPreflightStatuses
        .WAITING_FOR_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW,
      customerSendExecutionFinalReviewPreflightStatuses
        .INCOMPLETE_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW,
    ].includes(missingAll.preflight_status),
    true,
  );
  assert.equal(missingAll.missing_steps.length > 0, true);
  assert.equal(missingAll.failure_reasons.length > 0, true);
  assert.equal(
    emptyStore.customer_send_execution_overview_confirmations.length,
    before.confirmations,
  );
  assert.equal(
    emptyStore
      .customer_send_execution_overview_confirmation_evidence_packages.length,
    before.packages,
  );
  assert.equal(
    emptyStore.customer_send_execution_final_review_preflights.length,
    before.preflights,
  );

  const waiting = seedExecutionRequest();
  const waitingPreflight = readFinalReviewPreflight({
    store: waiting.store,
    session: waiting.session,
  });

  assert.equal(
    waitingPreflight.preflight_status,
    customerSendExecutionFinalReviewPreflightStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW,
  );
  assert.equal(waitingPreflight.missing_steps.length > 0, true);
  assert.equal(waitingPreflight.failure_reasons.length > 0, true);
});

test("blocked risk missing locks and upstream gaps remain visible as failure reasons", () => {
  const cases = [
    {
      label: "rejected authorization",
      mutate: ({ store, session, request }) =>
        recordDecision({
          store,
          session,
          request,
          decision:
            customerSendExecutionAuthorizationDecisions
              .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST,
          riskAcknowledged: false,
        }),
      confirmationDecision:
        customerSendExecutionOverviewConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      expectedRisk:
        "customer_send_execution_authorization_evidence_package_blocked",
    },
    {
      label: "returned confirmation",
      mutate: ({ store, session, request }) =>
        recordDecision({ store, session, request }),
      confirmationDecision:
        customerSendExecutionOverviewConfirmationDecisions
          .RETURN_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      expectedFailure:
        "customer_send_execution_overview_confirmation_evidence_package_blocked",
    },
    {
      label: "missing locks",
      mutate: ({ store, session, request }) =>
        recordDecision({ store, session, request }),
      confirmationDecision:
        customerSendExecutionOverviewConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      confirmationOptions: {
        auditLockAcknowledged: false,
        executionLockAcknowledged: false,
        sendLockAcknowledged: false,
      },
      expectedRisk: "customer_send_execution_final_review_audit_lock_missing",
    },
    {
      label: "upstream gap",
      mutate: ({ store, session, request }) => {
        recordDecision({ store, session, request });
        store.customer_send_handoff_confirmations.splice(0);
      },
      confirmationDecision:
        customerSendExecutionOverviewConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
      expectedRisk: "customer_send_execution_final_overview_blocked",
    },
  ];

  for (const item of cases) {
    const { store, session, request } = seedExecutionRequest();

    item.mutate({ store, session, request });
    recordOverviewConfirmation({
      store,
      session,
      overview: readOverview({ store, session }),
      decision: item.confirmationDecision,
      riskAcknowledged: false,
      ...(item.confirmationOptions ?? {}),
    });
    const preflight = readFinalReviewPreflight({ store, session });

    assert.equal(
      preflight.preflight_status,
      customerSendExecutionFinalReviewPreflightStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT,
      item.label,
    );
    assert.equal(
      preflight.risk_items.some(
        (risk) => risk.risk_key === item.expectedRisk,
      ) ||
        preflight.failure_reasons.some(
          (reason) => reason.reason_key === item.expectedFailure,
        ),
      true,
      item.label,
    );
    assert.equal(preflight.failure_reasons.length > 0, true, item.label);
    assert.equal(preflight.sendable_now, false, item.label);
    assert.equal(preflight.deliverable_now, false, item.label);
    assert.equal(preflight.executable_now, false, item.label);
  }
});

test("final review preflight exposes no real execution fields", () => {
  const { store, session } = seedConfirmedOverview();
  const preflight = readFinalReviewPreflight({ store, session });
  const json = JSON.stringify(preflight);

  assert.doesNotMatch(
    json,
    /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(preflight);
});

test("final review preflight has no side effects", () => {
  const { store, session } = seedConfirmedOverview();
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    requests: store.customer_send_execution_requests.length,
    authorizations:
      store.customer_send_execution_authorization_decisions.length,
    confirmations:
      store.customer_send_execution_overview_confirmations.length,
    generatedPackages:
      store.customer_send_execution_overview_confirmation_evidence_packages
        .length,
    generatedPreflights:
      store.customer_send_execution_final_review_preflights.length,
    sentReplies: store.sent_replies,
  };
  const preflight = readFinalReviewPreflight({ store, session });

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.customer_send_execution_requests.length, before.requests);
  assert.equal(
    store.customer_send_execution_authorization_decisions.length,
    before.authorizations,
  );
  assert.equal(
    store.customer_send_execution_overview_confirmations.length,
    before.confirmations,
  );
  assert.equal(
    store.customer_send_execution_overview_confirmation_evidence_packages
      .length,
    before.generatedPackages,
  );
  assert.equal(
    store.customer_send_execution_final_review_preflights.length,
    before.generatedPreflights,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(preflight.customer_message_sent, false);
  assert.equal(preflight.platform_write_performed, false);
  assert.equal(preflight.platform_sync_performed, false);
  assert.equal(preflight.customer_delivery_task_created, false);
  assert.equal(preflight.customer_attachment_created, false);
  assert.equal(preflight.access_link_created, false);
  assert.equal(preflight.queue_record_created, false);
  assert.equal(preflight.worker_started, false);
  assert.equal(preflight.real_model_network_called, false);
  assert.equal(preflight.real_training_started, false);
  assert.equal(preflight.vector_store_written, false);
  assert.equal(preflight.external_hooks_called, false);
});

test("final review preflight module has no real execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewPreflight.js",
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

test("customer send execution final review request decisions stay gate-only", () => {
  assert.deepEqual(
    Object.values(customerSendExecutionFinalReviewRequestDecisions).sort(),
    [
      "block_customer_send_execution_final_review",
      "cancel_customer_send_execution_final_review",
      "request_final_customer_send_execution_authorization",
      "return_customer_send_execution_final_review",
    ],
  );
  assert.deepEqual(
    Object.values(customerSendExecutionFinalReviewRequestStatuses).sort(),
    [
      "blocked_before_final_customer_send_execution_authorization",
      "cancelled_before_final_customer_send_execution_authorization",
      "pending_final_customer_send_execution_authorization",
      "returned_before_final_customer_send_execution_authorization",
    ],
  );
});

test("final review authorization gate requests are tenant-scoped", () => {
  const store = createMockDataStore();
  const alpha = seedConfirmedOverview({ store });
  const beta = seedConfirmedOverview({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  recordFinalReviewRequest({ store, session: alpha.session });
  recordFinalReviewRequest({
    store,
    session: beta.session,
    decision:
      customerSendExecutionFinalReviewRequestDecisions
        .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  });
  const alphaRows = readFinalReviewRequests({ store, session: alpha.session });
  const betaRows = readFinalReviewRequests({ store, session: beta.session });

  assert.equal(alphaRows.requests.length, 1);
  assert.equal(betaRows.requests.length, 1);
  assert.equal(alphaRows.requests[0].tenant_id, "tenant_alpha");
  assert.equal(betaRows.requests[0].tenant_id, "tenant_beta");
  assert.match(
    alphaRows.requests[0].customer_send_execution_final_review_request_id,
    /tenant_alpha/,
  );
  assert.match(
    betaRows.requests[0].customer_send_execution_final_review_request_id,
    /tenant_beta/,
  );
  assert.equal(JSON.stringify(alphaRows).includes("tenant_beta"), false);
});

test("missing create or read permission blocks final review authorization gates", () => {
  const { store, session } = seedConfirmedOverview();
  const preflight = readFinalReviewPreflight({ store, session });
  const adminPermissions = findById(store.roles, "role_alpha_admin").permissions;

  store.roles.push({
    id: "role_alpha_without_final_review_request_write",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Request Write",
    permissions: adminPermissions.filter(
      (permission) =>
        permission !==
        permissions.WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    ),
  });
  store.users.push({
    id: "user_alpha_without_final_review_request_write",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Request Write",
    email: "alpha-without-final-review-request-write@example.test",
    phone: "",
    role_ids: ["role_alpha_without_final_review_request_write"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noWriteSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_request_write",
    roleIds: ["role_alpha_without_final_review_request_write"],
  });

  assert.throws(
    () =>
      recordFinalReviewRequest({
        store,
        session: noWriteSession,
        preflight,
      }),
    /missing permission: customer_send_execution_final_review_requests:write/,
  );

  const request = recordFinalReviewRequest({ store, session, preflight });

  store.roles.push({
    id: "role_alpha_without_final_review_request_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Request Read",
    permissions: adminPermissions.filter(
      (permission) =>
        permission !==
        permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    ),
  });
  store.users.push({
    id: "user_alpha_without_final_review_request_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Request Read",
    email: "alpha-without-final-review-request-read@example.test",
    phone: "",
    role_ids: ["role_alpha_without_final_review_request_read"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_request_read",
    roleIds: ["role_alpha_without_final_review_request_read"],
  });

  assert.equal(request.sendable_now, false);
  assert.throws(
    () => readFinalReviewRequests({ store, session: noReadSession }),
    /missing permission: customer_send_execution_final_review_requests:read/,
  );
});

test("ready Phase 2.47 preflight can create pending final authorization but remains non-executable", () => {
  const { store, session } = seedConfirmedOverview();
  const preflight = readFinalReviewPreflight({ store, session });
  const request = recordFinalReviewRequest({ store, session, preflight });
  const rows = readFinalReviewRequests({ store, session });

  assert.equal(
    preflight.preflight_status,
    customerSendExecutionFinalReviewPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT,
  );
  assert.equal(
    request.request_status,
    customerSendExecutionFinalReviewRequestStatuses
      .PENDING_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  );
  assert.equal(request.failure_reasons.length, 0);
  assert.equal(request.risk_items.length, 0);
  assert.equal(request.gate_reasons.length, 0);
  assert.equal(request.audit_lock.locked, true);
  assert.equal(request.execution_lock.locked, true);
  assert.equal(request.send_lock.locked, true);
  assert.equal(request.sendable_now, false);
  assert.equal(request.deliverable_now, false);
  assert.equal(request.executable_now, false);
  assert.equal(rows.requests[0].source_final_review_preflight_visible, true);
  assert.equal(
    rows.requests[0].source_final_review_preflight_summary.preflight_status,
    preflight.preflight_status,
  );
});

test("waiting incomplete blocked or risk final review preflights cannot request authorization", () => {
  const waiting = seedExecutionRequest();
  const waitingPreflight = readFinalReviewPreflight({
    store: waiting.store,
    session: waiting.session,
  });

  assert.equal(
    waitingPreflight.preflight_status,
    customerSendExecutionFinalReviewPreflightStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW,
  );
  assert.throws(
    () =>
      recordFinalReviewRequest({
        store: waiting.store,
        session: waiting.session,
        preflight: waitingPreflight,
      }),
    /cannot enter pending authorization/,
  );
  const returned = recordFinalReviewRequest({
    store: waiting.store,
    session: waiting.session,
    preflight: waitingPreflight,
    decision:
      customerSendExecutionFinalReviewRequestDecisions
        .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
    riskAcknowledged: false,
  });

  assert.equal(
    returned.request_status,
    customerSendExecutionFinalReviewRequestStatuses
      .RETURNED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  );
  assert.equal(returned.gate_reasons.length > 0, true);
  assert.equal(returned.sendable_now, false);

  const blocked = seedExecutionRequest();
  recordDecision({
    store: blocked.store,
    session: blocked.session,
    request: blocked.request,
    decision:
      customerSendExecutionAuthorizationDecisions
        .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST,
    riskAcknowledged: false,
  });
  recordOverviewConfirmation({
    store: blocked.store,
    session: blocked.session,
    overview: readOverview({ store: blocked.store, session: blocked.session }),
    decision:
      customerSendExecutionOverviewConfirmationDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
    riskAcknowledged: false,
  });
  const blockedPreflight = readFinalReviewPreflight({
    store: blocked.store,
    session: blocked.session,
  });

  assert.equal(
    blockedPreflight.preflight_status,
    customerSendExecutionFinalReviewPreflightStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT,
  );
  assert.throws(
    () =>
      recordFinalReviewRequest({
        store: blocked.store,
        session: blocked.session,
        preflight: blockedPreflight,
      }),
    /cannot enter pending authorization/,
  );
  const gateBlock = recordFinalReviewRequest({
    store: blocked.store,
    session: blocked.session,
    preflight: blockedPreflight,
    decision:
      customerSendExecutionFinalReviewRequestDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
    riskAcknowledged: false,
  });

  assert.equal(
    gateBlock.request_status,
    customerSendExecutionFinalReviewRequestStatuses
      .BLOCKED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  );
  assert.equal(gateBlock.failure_reasons.length > 0, true);
  assert.equal(gateBlock.risk_items.length > 0, true);
  assert.equal(gateBlock.executable_now, false);
});

test("risk acknowledgement locks failure reasons risks and checks block pending final authorization", () => {
  const { store, session } = seedConfirmedOverview();
  const preflight = readFinalReviewPreflight({ store, session });

  for (const options of [
    { riskAcknowledged: false },
    { auditLockAcknowledged: false },
    { executionLockAcknowledged: false },
    { sendLockAcknowledged: false },
  ]) {
    assert.throws(
      () =>
        recordFinalReviewRequest({
          store,
          session,
          preflight,
          ...options,
        }),
      /cannot enter pending authorization/,
      JSON.stringify(options),
    );
  }

  const cancelled = recordFinalReviewRequest({
    store,
    session,
    preflight,
    decision:
      customerSendExecutionFinalReviewRequestDecisions
        .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
    riskAcknowledged: false,
    auditLockAcknowledged: false,
    executionLockAcknowledged: false,
    sendLockAcknowledged: false,
  });

  assert.equal(
    cancelled.request_status,
    customerSendExecutionFinalReviewRequestStatuses
      .CANCELLED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  );
  assert.equal(cancelled.gate_reasons.length >= 4, true);
  assert.equal(cancelled.audit_lock.locked, false);
  assert.equal(cancelled.execution_lock.locked, false);
  assert.equal(cancelled.send_lock.locked, false);
});

test("final review request gate has no real execution fields or side effects", () => {
  const { store, session } = seedConfirmedOverview();
  const preflight = readFinalReviewPreflight({ store, session });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    executionRequests: store.customer_send_execution_requests.length,
    finalReviewPreflights:
      store.customer_send_execution_final_review_preflights.length,
    sentReplies: store.sent_replies,
  };
  const request = recordFinalReviewRequest({ store, session, preflight });
  const json = JSON.stringify(request);

  assert.doesNotMatch(
    json,
    /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(request);
  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(
    store.customer_send_execution_requests.length,
    before.executionRequests,
  );
  assert.equal(
    store.customer_send_execution_final_review_preflights.length,
    before.finalReviewPreflights,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(store.customer_send_execution_final_review_requests.length, 1);
  assert.equal(request.customer_message_sent, false);
  assert.equal(request.platform_write_performed, false);
  assert.equal(request.platform_sync_performed, false);
  assert.equal(request.customer_delivery_task_created, false);
  assert.equal(request.customer_attachment_created, false);
  assert.equal(request.access_link_created, false);
  assert.equal(request.queue_record_created, false);
  assert.equal(request.worker_started, false);
  assert.equal(request.real_model_network_called, false);
  assert.equal(request.real_training_started, false);
  assert.equal(request.vector_store_written, false);
  assert.equal(request.external_hooks_called, false);
});

test("final review request gate module has no real execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewRequest.js",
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

test("customer send execution final review authorization decisions stay gate-only", () => {
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewAuthorizationDecisions,
    ).sort(),
    [
      "authorize_for_future_customer_send_execution_final_review",
      "block_customer_send_execution_final_review_request",
      "reject_customer_send_execution_final_review_request",
      "revoke_customer_send_execution_final_review_authorization",
    ],
  );
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewAuthorizationStatuses,
    ).sort(),
    [
      "authorized_for_future_customer_send_execution_final_review",
      "blocked_before_customer_send_execution_final_review",
      "rejected_before_customer_send_execution_final_review",
      "revoked_before_customer_send_execution_final_review",
    ],
  );
});

test("final review authorization decisions are tenant-scoped and hidden across merchants", () => {
  const store = createMockDataStore();
  const alpha = seedConfirmedOverview({ store });
  const beta = seedConfirmedOverview({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });
  const alphaRequest = recordFinalReviewRequest({
    store,
    session: alpha.session,
  });
  const betaRequest = recordFinalReviewRequest({
    store,
    session: beta.session,
  });

  recordFinalReviewAuthorization({
    store,
    session: alpha.session,
    request: alphaRequest,
  });
  recordFinalReviewAuthorization({
    store,
    session: beta.session,
    request: betaRequest,
    decision:
      customerSendExecutionFinalReviewAuthorizationDecisions
        .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
    riskAcknowledged: false,
  });
  const alphaRows = readFinalReviewAuthorizations({
    store,
    session: alpha.session,
  });
  const betaRows = readFinalReviewAuthorizations({
    store,
    session: beta.session,
  });

  assert.deepEqual(
    alphaRows.authorization_decisions.map((row) => row.tenant_id),
    ["tenant_alpha"],
  );
  assert.deepEqual(
    betaRows.authorization_decisions.map((row) => row.tenant_id),
    ["tenant_beta"],
  );
  assert.match(
    alphaRows.authorization_decisions[0]
      .customer_send_execution_final_review_authorization_id,
    /tenant_alpha/,
  );
  assert.match(
    betaRows.authorization_decisions[0]
      .customer_send_execution_final_review_authorization_id,
    /tenant_beta/,
  );
  assert.equal(JSON.stringify(alphaRows).includes("tenant_beta"), false);
  assert.throws(
    () =>
      recordFinalReviewAuthorization({
        store,
        session: beta.session,
        request: alphaRequest,
        decision:
          customerSendExecutionFinalReviewAuthorizationDecisions
            .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      }),
    /customer send execution final review request was not found for the current tenant/,
  );
});

test("missing create or read permission blocks final review authorization decisions", () => {
  const { store, session } = seedConfirmedOverview();
  const request = recordFinalReviewRequest({ store, session });
  const adminPermissions = findById(store.roles, "role_alpha_admin").permissions;

  store.roles.push({
    id: "role_alpha_without_final_review_authorization_write",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Authorization Write",
    permissions: adminPermissions.filter(
      (permission) =>
        permission !==
        permissions
          .WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    ),
  });
  store.users.push({
    id: "user_alpha_without_final_review_authorization_write",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Authorization Write",
    email: "alpha-without-final-review-authorization-write@example.test",
    phone: "",
    role_ids: ["role_alpha_without_final_review_authorization_write"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noWriteSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_authorization_write",
    roleIds: ["role_alpha_without_final_review_authorization_write"],
  });

  assert.throws(
    () =>
      recordFinalReviewAuthorization({
        store,
        session: noWriteSession,
        request,
      }),
    /missing permission: customer_send_execution_final_review_authorizations:write/,
  );

  const authorization = recordFinalReviewAuthorization({
    store,
    session,
    request,
  });

  store.roles.push({
    id: "role_alpha_without_final_review_authorization_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Authorization Read",
    permissions: adminPermissions.filter(
      (permission) =>
        permission !==
        permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    ),
  });
  store.users.push({
    id: "user_alpha_without_final_review_authorization_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Authorization Read",
    email: "alpha-without-final-review-authorization-read@example.test",
    phone: "",
    role_ids: ["role_alpha_without_final_review_authorization_read"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_authorization_read",
    roleIds: ["role_alpha_without_final_review_authorization_read"],
  });

  assert.equal(authorization.sendable_now, false);
  assert.throws(
    () => readFinalReviewAuthorizations({ store, session: noReadSession }),
    /missing permission: customer_send_execution_final_review_authorizations:read/,
  );
});

test("pending Phase 2.48 request can authorize but remains non-sendable non-deliverable non-executable", () => {
  const { store, session } = seedConfirmedOverview();
  const request = recordFinalReviewRequest({ store, session });
  const authorization = recordFinalReviewAuthorization({
    store,
    session,
    request,
  });
  const rows = readFinalReviewAuthorizations({ store, session });

  assert.equal(
    request.request_status,
    customerSendExecutionFinalReviewRequestStatuses
      .PENDING_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  );
  assert.equal(
    authorization.decision,
    customerSendExecutionFinalReviewAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  );
  assert.equal(
    authorization.authorization_status,
    customerSendExecutionFinalReviewAuthorizationStatuses
      .AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  );
  assert.equal(authorization.failure_reasons.length, 0);
  assert.equal(authorization.risk_items.length, 0);
  assert.equal(authorization.audit_lock.locked, true);
  assert.equal(authorization.execution_lock.locked, true);
  assert.equal(authorization.send_lock.locked, true);
  assert.equal(authorization.sendable_now, false);
  assert.equal(authorization.deliverable_now, false);
  assert.equal(authorization.executable_now, false);
  assert.equal(rows.authorization_decisions.length, 1);
  assert.equal(
    rows.authorization_decisions[0].source_final_review_request_visible,
    true,
  );
  assert.equal(
    rows.authorization_decisions[0].source_final_review_request_summary
      .source_final_review_preflight_status,
    customerSendExecutionFinalReviewPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT,
  );
});

test("returned blocked cancelled waiting and incomplete final review requests cannot authorize but can reject block or revoke", () => {
  const cases = [
    {
      label: "returned",
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      allowedDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
    },
    {
      label: "blocked",
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      allowedDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
    },
    {
      label: "cancelled",
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      allowedDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REVOKE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION,
    },
    {
      label: "waiting",
      mutate: ({ store }) => {
        store.customer_send_execution_overview_confirmations.splice(0);
      },
      allowedDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
    },
    {
      label: "incomplete",
      mutate: ({ store }) => {
        store.customer_send_execution_authorization_decisions.splice(0);
      },
      allowedDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
    },
  ];

  for (const item of cases) {
    const { store, session } = seedConfirmedOverview();
    const request = recordFinalReviewRequest({
      store,
      session,
      decision:
        item.requestDecision ??
        customerSendExecutionFinalReviewRequestDecisions
          .REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
      riskAcknowledged: item.requestDecision ? false : true,
    });

    item.mutate?.({ store });

    assert.throws(
      () => recordFinalReviewAuthorization({ store, session, request }),
      /cannot authorize/,
      item.label,
    );

    const fallback = recordFinalReviewAuthorization({
      store,
      session,
      request,
      decision: item.allowedDecision,
      riskAcknowledged: false,
    });

    assert.equal(fallback.decision, item.allowedDecision, item.label);
    assert.equal(fallback.failure_reasons.length > 0, true, item.label);
    assert.equal(fallback.sendable_now, false, item.label);
    assert.equal(fallback.deliverable_now, false, item.label);
    assert.equal(fallback.executable_now, false, item.label);
  }
});

test("risk locks failure reasons risk items and upstream Phase 2.47 readiness block final review authorization", () => {
  const cases = [
    {
      label: "risk acknowledgement",
      overrides: { riskAcknowledged: false },
      reasonKey: "risk_acknowledgement:missing",
    },
    {
      label: "audit lock acknowledgement",
      overrides: { auditLockAcknowledged: false },
      reasonKey: "audit_lock:missing",
    },
    {
      label: "execution lock acknowledgement",
      overrides: { executionLockAcknowledged: false },
      reasonKey: "execution_lock:missing",
    },
    {
      label: "send lock acknowledgement",
      overrides: { sendLockAcknowledged: false },
      reasonKey: "send_lock:missing",
    },
    {
      label: "source audit lock",
      mutate: ({ request }) => {
        request.audit_lock = null;
      },
      reasonKey: "audit_lock:missing",
    },
    {
      label: "source execution lock",
      mutate: ({ request }) => {
        request.execution_lock = null;
      },
      reasonKey: "execution_lock:missing",
    },
    {
      label: "source send lock",
      mutate: ({ request }) => {
        request.send_lock = null;
      },
      reasonKey: "send_lock:missing",
    },
    {
      label: "failure reasons and risk items",
      build: () => {
        const { store, session, request } = seedExecutionRequest();
        recordDecision({
          store,
          session,
          request,
          decision:
            customerSendExecutionAuthorizationDecisions
              .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST,
          riskAcknowledged: false,
        });
        recordOverviewConfirmation({
          store,
          session,
          overview: readOverview({ store, session }),
          decision:
            customerSendExecutionOverviewConfirmationDecisions
              .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
          riskAcknowledged: false,
        });
        const blockedPreflight = readFinalReviewPreflight({ store, session });
        const finalReviewRequest = recordFinalReviewRequest({
          store,
          session,
          preflight: blockedPreflight,
          decision:
            customerSendExecutionFinalReviewRequestDecisions
              .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
          riskAcknowledged: false,
        });

        return { store, session, request: finalReviewRequest };
      },
      reasonKey:
        "customer_send_execution_final_review_request_chain:incomplete_or_blocked",
    },
    {
      label: "upstream Phase 2.47 no longer ready",
      mutate: ({ store }) => {
        store.customer_send_execution_overview_confirmations.splice(0);
      },
      reasonPrefix:
        "customer_send_execution_final_review_preflight_status:",
    },
  ];

  for (const item of cases) {
    const seeded = item.build?.() ?? seedConfirmedOverview();
    const request =
      seeded.request.customer_send_execution_final_review_request_id
        ? seeded.request
        : recordFinalReviewRequest({
            store: seeded.store,
            session: seeded.session,
          });

    item.mutate?.({ store: seeded.store, request });

    assert.throws(
      () =>
        recordFinalReviewAuthorization({
          store: seeded.store,
          session: seeded.session,
          request,
          ...(item.overrides ?? {}),
        }),
      /cannot authorize/,
      item.label,
    );

    const fallback = recordFinalReviewAuthorization({
      store: seeded.store,
      session: seeded.session,
      request,
      decision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      riskAcknowledged: false,
      ...(item.overrides ?? {}),
    });

    const hasExpectedReason = fallback.failure_reasons.some((reason) =>
      item.reasonPrefix
        ? reason.reason_key.startsWith(item.reasonPrefix)
        : reason.reason_key === item.reasonKey,
    );

    assert.equal(hasExpectedReason, true, item.label);
  }
});

test("authorize reject block and revoke final review authorization only write gate audit records without side effects", () => {
  const decisions = [
    {
      decision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      riskAcknowledged: true,
    },
    {
      decision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REVOKE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION,
      riskAcknowledged: false,
    },
  ];

  for (const item of decisions) {
    const { store, session } = seedConfirmedOverview();
    const request = recordFinalReviewRequest({ store, session });
    const before = {
      messages: store.messages.length,
      knowledge: JSON.stringify(store.knowledge_items),
      tenantConfigs: JSON.stringify(store.tenant_configs),
      finalReviewRequests:
        store.customer_send_execution_final_review_requests.length,
      finalReviewPreflights:
        store.customer_send_execution_final_review_preflights.length,
      executionRequests: store.customer_send_execution_requests.length,
      sentReplies: store.sent_replies,
    };
    const authorization = recordFinalReviewAuthorization({
      store,
      session,
      request,
      decision: item.decision,
      riskAcknowledged: item.riskAcknowledged,
    });
    const [decision] = readFinalReviewAuthorizations({
      store,
      session,
    }).authorization_decisions;
    const json = JSON.stringify(decision);

    assert.equal(store.messages.length, before.messages);
    assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
    assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
    assert.equal(
      store.customer_send_execution_final_review_requests.length,
      before.finalReviewRequests,
    );
    assert.equal(
      store.customer_send_execution_final_review_preflights.length,
      before.finalReviewPreflights,
    );
    assert.equal(
      store.customer_send_execution_requests.length,
      before.executionRequests,
    );
    assert.equal(store.sent_replies, before.sentReplies);
    assert.equal(
      store.customer_send_execution_final_review_authorizations.length,
      1,
    );
    assert.equal(authorization.customer_message_sent, false);
    assert.equal(authorization.platform_write_performed, false);
    assert.equal(authorization.platform_sync_performed, false);
    assert.equal(authorization.customer_delivery_task_created, false);
    assert.equal(authorization.customer_attachment_created, false);
    assert.equal(authorization.access_link_created, false);
    assert.equal(authorization.queue_record_created, false);
    assert.equal(authorization.worker_started, false);
    assert.equal(authorization.real_model_network_called, false);
    assert.equal(authorization.real_training_started, false);
    assert.equal(authorization.vector_store_written, false);
    assert.equal(authorization.external_hooks_called, false);
    assert.equal(decision.sendable_now, false);
    assert.equal(decision.deliverable_now, false);
    assert.equal(decision.executable_now, false);
    assert.doesNotMatch(
      json,
      /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|queued_at|started_at|completed_at/,
    );
    assertNoForbiddenFields(authorization);
    assertNoForbiddenFields(decision);
  }
});

test("final review authorization evidence package statuses stay read-only acceptance values", () => {
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses,
    ).sort(),
    [
      "blocked_customer_send_execution_final_review_authorization_chain",
      "incomplete_customer_send_execution_final_review_authorization_chain",
      "ready_for_internal_customer_send_execution_final_acceptance",
      "waiting_for_customer_send_execution_final_review_authorization_chain",
    ],
  );
});

test("final review authorization evidence packages are tenant-scoped", () => {
  const store = createMockDataStore();
  const alpha = seedConfirmedOverview({ store });
  const alphaRequest = recordFinalReviewRequest({
    store,
    session: alpha.session,
  });
  const beta = seedConfirmedOverview({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });
  const betaRequest = recordFinalReviewRequest({
    store,
    session: beta.session,
  });

  recordFinalReviewAuthorization({
    store,
    session: alpha.session,
    request: alphaRequest,
  });
  recordFinalReviewAuthorization({
    store,
    session: beta.session,
    request: betaRequest,
    decision:
      customerSendExecutionFinalReviewAuthorizationDecisions
        .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
    riskAcknowledged: false,
  });

  const alphaPackage = readFinalReviewEvidencePackage({
    store,
    session: alpha.session,
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });
  const betaPackage = readFinalReviewEvidencePackage({
    store,
    session: betaSession,
  });

  assert.equal(alphaPackage.tenant_id, "tenant_alpha");
  assert.equal(betaPackage.tenant_id, "tenant_beta");
  assert.match(
    alphaPackage
      .customer_send_execution_final_review_authorization_evidence_package_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPackage
      .customer_send_execution_final_review_authorization_evidence_package_id,
    /tenant_beta/,
  );
});

test("missing read permission blocks final review authorization evidence package", () => {
  const { store, session } = seedConfirmedOverview();
  const request = recordFinalReviewRequest({ store, session });

  recordFinalReviewAuthorization({ store, session, request });
  store.roles.push({
    id: "role_alpha_without_final_review_evidence_package",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Evidence Package",
    permissions: [
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_PREFLIGHTS,
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
      permissions.READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATIONS,
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_OVERVIEWS,
      permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_EVIDENCE_PACKAGES,
      permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS,
      permissions.READ_CUSTOMER_SEND_EXECUTION_REQUESTS,
      permissions.READ_CUSTOMER_SEND_EXECUTION_PREFLIGHTS,
      permissions.READ_CUSTOMER_SEND_HANDOFF_EVIDENCE_PACKAGES,
      permissions.READ_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS,
      permissions.READ_CUSTOMER_SEND_HANDOFF_OVERVIEWS,
      permissions.READ_CUSTOMER_SEND_AUTHORIZATION_SNAPSHOTS,
      permissions.READ_CUSTOMER_SEND_AUTHORIZATION_DECISIONS,
      permissions.READ_CUSTOMER_SEND_REQUESTS,
      permissions.READ_PRE_SEND_REVIEW_EVIDENCE_PACKAGES,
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
    id: "user_alpha_without_final_review_evidence_package",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Evidence Package",
    email: "alpha-without-final-review-evidence@example.test",
    phone: "",
    role_ids: ["role_alpha_without_final_review_evidence_package"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noPackageSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_evidence_package",
    roleIds: ["role_alpha_without_final_review_evidence_package"],
  });

  assert.throws(
    () => readFinalReviewEvidencePackage({ store, session: noPackageSession }),
    /missing permission: customer_send_execution_final_review_authorization_evidence_packages:read/,
  );
});

test("complete Phase 2.47 2.48 and 2.49 chain becomes ready but remains non-executable", () => {
  const { store, session } = seedConfirmedOverview();
  const request = recordFinalReviewRequest({ store, session });

  recordFinalReviewAuthorization({ store, session, request });
  const evidencePackage = readFinalReviewEvidencePackage({ store, session });

  assert.equal(
    evidencePackage.snapshot_status,
    customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE,
  );
  assert.equal(evidencePackage.missing_steps.length, 0);
  assert.equal(evidencePackage.risk_items.length, 0);
  assert.equal(evidencePackage.audit_lock.locked, true);
  assert.equal(evidencePackage.execution_lock.locked, true);
  assert.equal(evidencePackage.send_lock.locked, true);
  assert.equal(evidencePackage.sendable_now, false);
  assert.equal(evidencePackage.deliverable_now, false);
  assert.equal(evidencePackage.executable_now, false);
  assert.equal(evidencePackage.generated_at, FINAL_REVIEW_ACCEPTANCE_TIME);
  assert.equal(
    evidencePackage.final_acceptance_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing final review preflight request or authorization returns waiting or incomplete without replacement writes", () => {
  const emptyStore = createMockDataStore();
  const emptySession = login({
    store: emptyStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const beforeEmpty = {
    requests:
      emptyStore.customer_send_execution_final_review_requests.length,
    authorizations:
      emptyStore.customer_send_execution_final_review_authorizations.length,
  };
  const incompletePackage = readFinalReviewEvidencePackage({
    store: emptyStore,
    session: emptySession,
  });

  assert.equal(
    incompletePackage.snapshot_status,
    customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
  );
  assert.equal(
    incompletePackage.missing_steps.includes(
      "ready_customer_send_execution_final_review_preflight",
    ),
    true,
  );
  assert.equal(
    incompletePackage.missing_steps.includes(
      "customer_send_execution_final_review_request",
    ),
    true,
  );
  assert.equal(
    incompletePackage.missing_steps.includes(
      "customer_send_execution_final_review_authorization_decision",
    ),
    true,
  );
  assert.equal(
    emptyStore.customer_send_execution_final_review_requests.length,
    beforeEmpty.requests,
  );
  assert.equal(
    emptyStore.customer_send_execution_final_review_authorizations.length,
    beforeEmpty.authorizations,
  );

  const waiting = seedConfirmedOverview();
  recordFinalReviewRequest({ store: waiting.store, session: waiting.session });
  const waitingPackage = readFinalReviewEvidencePackage({
    store: waiting.store,
    session: waiting.session,
  });

  assert.equal(
    waitingPackage.snapshot_status,
    customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
  );
  assert.deepEqual(waitingPackage.missing_steps, [
    "customer_send_execution_final_review_authorization_decision",
    "customer_send_execution_final_review_authorization_audit_lock",
    "customer_send_execution_final_review_authorization_execution_lock",
    "customer_send_execution_final_review_authorization_send_lock",
  ]);
});

test("blocked risk revoked returned cancelled lock gaps and upstream readiness block final review evidence package", () => {
  const cases = [
    {
      label: "preflight blocked",
      build: () => {
        const { store, session, request } = seedExecutionRequest();
        recordDecision({
          store,
          session,
          request,
          decision:
            customerSendExecutionAuthorizationDecisions
              .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST,
          riskAcknowledged: false,
        });
        recordOverviewConfirmation({
          store,
          session,
          overview: readOverview({ store, session }),
          decision:
            customerSendExecutionOverviewConfirmationDecisions
              .BLOCK_CUSTOMER_SEND_EXECUTION_OVERVIEW,
          riskAcknowledged: false,
        });
        return { store, session };
      },
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      expectedRiskPrefix:
        "customer_send_execution_final_review_preflight:",
    },
    {
      label: "request returned",
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      expectedRisk:
        "customer_send_execution_final_review_request:returned_before_final_customer_send_execution_authorization",
    },
    {
      label: "request blocked",
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      expectedRisk:
        "customer_send_execution_final_review_request:blocked_before_final_customer_send_execution_authorization",
    },
    {
      label: "request cancelled",
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      expectedRisk:
        "customer_send_execution_final_review_request:cancelled_before_final_customer_send_execution_authorization",
    },
    {
      label: "authorization rejected",
      authorizationDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      expectedRisk:
        "customer_send_execution_final_review_authorization:reject_customer_send_execution_final_review_request",
    },
    {
      label: "authorization blocked",
      authorizationDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      expectedRisk:
        "customer_send_execution_final_review_authorization:block_customer_send_execution_final_review_request",
    },
    {
      label: "authorization revoked",
      authorizationDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REVOKE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION,
      expectedRisk:
        "customer_send_execution_final_review_authorization:revoke_customer_send_execution_final_review_authorization",
    },
    {
      label: "risk not acknowledged",
      mutate: ({ request }) => {
        request.risk_acknowledged = false;
      },
      expectedRisk:
        "customer_send_execution_final_review_request_risk_not_acknowledged",
    },
    {
      label: "audit lock missing",
      mutate: ({ request }) => {
        request.audit_lock.locked = false;
      },
      expectedRisk:
        "customer_send_execution_final_review_request_audit_lock_missing",
    },
    {
      label: "execution lock missing",
      mutate: ({ authorization }) => {
        authorization.execution_lock.locked = false;
      },
      expectedRisk:
        "customer_send_execution_final_review_authorization_execution_lock_missing",
    },
    {
      label: "send lock missing",
      mutate: ({ authorization }) => {
        authorization.send_lock.locked = false;
      },
      expectedRisk:
        "customer_send_execution_final_review_authorization_send_lock_missing",
    },
    {
      label: "upstream ready invalid",
      mutate: ({ store }) => {
        store.customer_send_execution_overview_confirmations.splice(0);
      },
      expectedRiskPrefix:
        "customer_send_execution_final_review_preflight:",
    },
  ];

  for (const item of cases) {
    const seeded = item.build?.() ?? seedConfirmedOverview();
    const request = recordFinalReviewRequest({
      store: seeded.store,
      session: seeded.session,
      decision:
        item.requestDecision ??
        customerSendExecutionFinalReviewRequestDecisions
          .REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
      riskAcknowledged: !item.requestDecision,
    });
    const authorization = item.authorizationDecision
      ? recordFinalReviewAuthorization({
          store: seeded.store,
          session: seeded.session,
          request,
          decision: item.authorizationDecision,
          riskAcknowledged: false,
        })
      : item.requestDecision
        ? null
        : recordFinalReviewAuthorization({
            store: seeded.store,
            session: seeded.session,
            request,
          });

    item.mutate?.({ store: seeded.store, request, authorization });
    const evidencePackage = readFinalReviewEvidencePackage({
      store: seeded.store,
      session: seeded.session,
    });
    const hasExpectedRisk = evidencePackage.risk_items.some((risk) =>
      item.expectedRiskPrefix
        ? risk.risk_key.startsWith(item.expectedRiskPrefix)
        : risk.risk_key === item.expectedRisk,
    );

    assert.equal(
      evidencePackage.snapshot_status,
      customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
      item.label,
    );
    assert.equal(hasExpectedRisk, true, item.label);
    assert.equal(evidencePackage.sendable_now, false, item.label);
    assert.equal(evidencePackage.deliverable_now, false, item.label);
    assert.equal(evidencePackage.executable_now, false, item.label);
  }
});

test("final review authorization evidence package exposes no real execution fields", () => {
  const { store, session } = seedConfirmedOverview();
  const request = recordFinalReviewRequest({ store, session });

  recordFinalReviewAuthorization({ store, session, request });
  const evidencePackage = readFinalReviewEvidencePackage({ store, session });
  const json = JSON.stringify(evidencePackage);

  assert.doesNotMatch(
    json,
    /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(evidencePackage);
});

test("final review authorization evidence package has no side effects", () => {
  const { store, session } = seedConfirmedOverview();
  const request = recordFinalReviewRequest({ store, session });
  recordFinalReviewAuthorization({ store, session, request });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    finalReviewRequests:
      store.customer_send_execution_final_review_requests.length,
    finalReviewAuthorizations:
      store.customer_send_execution_final_review_authorizations.length,
    evidencePackages:
      store
        .customer_send_execution_final_review_authorization_evidence_packages
        .length,
    sentReplies: store.sent_replies,
  };
  const evidencePackage = readFinalReviewEvidencePackage({ store, session });

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(
    store.customer_send_execution_final_review_requests.length,
    before.finalReviewRequests,
  );
  assert.equal(
    store.customer_send_execution_final_review_authorizations.length,
    before.finalReviewAuthorizations,
  );
  assert.equal(
    store
      .customer_send_execution_final_review_authorization_evidence_packages
      .length,
    before.evidencePackages,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(evidencePackage.customer_message_sent, false);
  assert.equal(evidencePackage.platform_write_performed, false);
  assert.equal(evidencePackage.platform_sync_performed, false);
  assert.equal(evidencePackage.customer_delivery_task_created, false);
  assert.equal(evidencePackage.customer_attachment_created, false);
  assert.equal(evidencePackage.access_link_created, false);
  assert.equal(evidencePackage.queue_record_created, false);
  assert.equal(evidencePackage.worker_started, false);
  assert.equal(evidencePackage.real_model_network_called, false);
  assert.equal(evidencePackage.real_training_started, false);
  assert.equal(evidencePackage.vector_store_written, false);
  assert.equal(evidencePackage.external_hooks_called, false);
});

test("final review authorization evidence package module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewAuthorizationEvidencePackage.js",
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

test("final review overview statuses stay read-only", () => {
  assert.deepEqual(
    Object.values(customerSendExecutionFinalReviewOverviewStatuses).sort(),
    [
      "blocked_customer_send_execution_final_review_handoff",
      "incomplete_customer_send_execution_final_acceptance_snapshot",
      "ready_for_internal_customer_send_execution_final_review_handoff",
      "waiting_for_customer_send_execution_final_acceptance_snapshot",
    ],
  );
});

test("final review overview is tenant-scoped", () => {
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
  pushFinalReviewPackageFixture(store, {
    tenantId: "tenant_alpha",
    idSuffix: "ready",
  });
  pushFinalReviewPackageFixture(store, {
    tenantId: "tenant_beta",
    idSuffix: "blocked",
    snapshotStatus:
      customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
    riskItems: [
      {
        risk_key:
          "customer_send_execution_final_review_authorization:reject_customer_send_execution_final_review_request",
        severity: "high",
        detail: "Fixture rejected Phase 2.50 authorization.",
        source_step:
          "customer_send_execution_final_review_authorization_decision",
        can_trigger_send: false,
        can_trigger_delivery: false,
        can_trigger_execution: false,
      },
    ],
  });

  const alphaOverview = readFinalReviewOverview({
    store,
    session: alphaSession,
  });
  const betaOverview = readFinalReviewOverview({ store, session: betaSession });

  assert.equal(alphaOverview.tenant_id, "tenant_alpha");
  assert.equal(betaOverview.tenant_id, "tenant_beta");
  assert.match(
    alphaOverview.customer_send_execution_final_review_overview_id,
    /tenant_alpha/,
  );
  assert.match(
    betaOverview.customer_send_execution_final_review_overview_id,
    /tenant_beta/,
  );
  assert.equal(
    alphaOverview.overview_status,
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  );
  assert.equal(
    betaOverview.overview_status,
    customerSendExecutionFinalReviewOverviewStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  );
});

test("missing read permission blocks final review overview", () => {
  const store = createMockDataStore();
  pushFinalReviewPackageFixture(store);
  const adminPermissions = findById(store.roles, "role_alpha_admin").permissions;

  store.roles.push({
    id: "role_alpha_without_final_review_overview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview",
    permissions: adminPermissions.filter(
      (permission) =>
        permission !==
        permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEWS,
    ),
  });
  store.users.push({
    id: "user_alpha_without_final_review_overview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview",
    email: "alpha-without-final-review-overview@example.test",
    phone: "",
    role_ids: ["role_alpha_without_final_review_overview"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noOverviewSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_overview",
    roleIds: ["role_alpha_without_final_review_overview"],
  });

  assert.throws(
    () => readFinalReviewOverview({ store, session: noOverviewSession }),
    /missing permission: customer_send_execution_final_review_overviews:read/,
  );
});

test("ready Phase 2.50 final acceptance becomes ready handoff overview but remains non-sendable", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  pushFinalReviewPackageFixture(store);
  const overview = readFinalReviewOverview({ store, session });

  assert.equal(
    overview.overview_status,
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  );
  assert.equal(
    overview.handoff_status,
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  );
  assert.equal(overview.missing_steps.length, 0);
  assert.equal(overview.risk_items.length, 0);
  assert.equal(overview.audit_lock.locked, true);
  assert.equal(overview.execution_lock.locked, true);
  assert.equal(overview.send_lock.locked, true);
  assert.equal(overview.sendable_now, false);
  assert.equal(overview.deliverable_now, false);
  assert.equal(overview.executable_now, false);
  assert.equal(overview.generated_at, FINAL_REVIEW_OVERVIEW_TIME);
  assert.equal(
    overview.final_readiness_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing waiting or incomplete Phase 2.50 returns waiting or incomplete without replacement writes", () => {
  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  pushFinalReviewPackageFixture(incompleteStore, {
    idSuffix: "incomplete",
    snapshotStatus:
      customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
        .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
    missingSteps: [
      "customer_send_execution_final_review_request",
      "customer_send_execution_final_review_authorization_decision",
    ],
  });
  const beforeIncomplete = {
    requests:
      incompleteStore.customer_send_execution_final_review_requests.length,
    authorizations:
      incompleteStore.customer_send_execution_final_review_authorizations.length,
    overviews:
      incompleteStore.customer_send_execution_final_review_overviews.length,
  };
  const incompleteOverview = readFinalReviewOverview({
    store: incompleteStore,
    session: incompleteSession,
  });

  assert.equal(
    incompleteOverview.overview_status,
    customerSendExecutionFinalReviewOverviewStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT,
  );
  assert.equal(
    incompleteOverview.missing_steps.includes(
      "customer_send_execution_final_review_request",
    ),
    true,
  );
  assert.equal(
    incompleteOverview.missing_steps.includes(
      "customer_send_execution_final_review_authorization_decision",
    ),
    true,
  );
  assert.equal(
    incompleteStore.customer_send_execution_final_review_requests.length,
    beforeIncomplete.requests,
  );
  assert.equal(
    incompleteStore.customer_send_execution_final_review_authorizations.length,
    beforeIncomplete.authorizations,
  );
  assert.equal(
    incompleteStore.customer_send_execution_final_review_overviews.length,
    beforeIncomplete.overviews,
  );

  const waitingStore = createMockDataStore();
  const waitingSession = login({
    store: waitingStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  pushFinalReviewPackageFixture(waitingStore, {
    idSuffix: "waiting",
    snapshotStatus:
      customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
        .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
    missingSteps: [
      "customer_send_execution_final_review_authorization_decision",
    ],
  });
  const waitingOverview = readFinalReviewOverview({
    store: waitingStore,
    session: waitingSession,
  });

  assert.equal(
    waitingOverview.overview_status,
    customerSendExecutionFinalReviewOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT,
  );
  assert.equal(
    waitingOverview.missing_steps.includes(
      "customer_send_execution_final_review_authorization_decision",
    ),
    true,
  );
});

test("blocked risk rejected revoked cancelled and lock gaps block final review overview", () => {
  const cases = [
    {
      label: "authorization rejected",
      authorizationDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      expectedRisk:
        "customer_send_execution_final_review_authorization:reject_customer_send_execution_final_review_request",
    },
    {
      label: "authorization blocked",
      authorizationDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST,
      expectedRisk:
        "customer_send_execution_final_review_authorization:block_customer_send_execution_final_review_request",
    },
    {
      label: "authorization revoked",
      authorizationDecision:
        customerSendExecutionFinalReviewAuthorizationDecisions
          .REVOKE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION,
      expectedRisk:
        "customer_send_execution_final_review_authorization:revoke_customer_send_execution_final_review_authorization",
    },
    {
      label: "request cancelled",
      requestDecision:
        customerSendExecutionFinalReviewRequestDecisions
          .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
      expectedRisk:
        "customer_send_execution_final_review_request:cancelled_before_final_customer_send_execution_authorization",
    },
    {
      label: "source risk not acknowledged",
      expectedRisk:
        "customer_send_execution_final_review_request_risk_not_acknowledged",
    },
    {
      label: "audit lock gap",
      mutate: ({ packageRecord }) => {
        packageRecord.audit_lock.locked = false;
      },
      expectedRisk:
        "customer_send_execution_final_review_acceptance_audit_lock_missing",
    },
    {
      label: "execution lock gap",
      mutate: ({ packageRecord }) => {
        packageRecord.execution_lock.locked = false;
      },
      expectedRisk:
        "customer_send_execution_final_review_acceptance_execution_lock_missing",
    },
    {
      label: "send lock gap",
      mutate: ({ packageRecord }) => {
        packageRecord.send_lock.locked = false;
      },
      expectedRisk:
        "customer_send_execution_final_review_acceptance_send_lock_missing",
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
    const riskItems = item.expectedRisk.includes("_lock_missing")
      ? []
      : [
          {
            risk_key: item.expectedRisk,
            severity: "high",
            detail: `Fixture risk for ${item.label}.`,
            source_step: "customer_send_execution_final_review_authorization",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ];
    const packageRecord = pushFinalReviewPackageFixture(store, {
      idSuffix: item.label.replaceAll(" ", "_"),
      snapshotStatus: riskItems.length
        ? customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
            .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN
        : customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
            .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE,
      riskItems,
    });

    item.mutate?.({ packageRecord });
    const overview = readFinalReviewOverview({
      store,
      session,
    });

    assert.equal(
      overview.overview_status,
      customerSendExecutionFinalReviewOverviewStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
      item.label,
    );
    assert.equal(
      overview.risk_items.some((risk) => risk.risk_key === item.expectedRisk),
      true,
      item.label,
    );
    assert.equal(overview.sendable_now, false, item.label);
    assert.equal(overview.deliverable_now, false, item.label);
    assert.equal(overview.executable_now, false, item.label);
  }
});

test("final review overview exposes no real execution fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  pushFinalReviewPackageFixture(store);
  const overview = readFinalReviewOverview({ store, session });
  const json = JSON.stringify(overview);

  assert.doesNotMatch(
    json,
    /message_id|platform_message_id|delivery_id|queue_job_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|file_path|external_request_id|sent_at|delivered_at|queued_at|started_at|completed_at|effective_timestamp|effective_at/,
  );
  assertNoForbiddenFields(overview);
});

test("final review overview has no side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  pushFinalReviewPackageFixture(store);
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    finalReviewRequests:
      store.customer_send_execution_final_review_requests.length,
    finalReviewAuthorizations:
      store.customer_send_execution_final_review_authorizations.length,
    evidencePackages:
      store
        .customer_send_execution_final_review_authorization_evidence_packages
        .length,
    overviews:
      store.customer_send_execution_final_review_overviews.length,
    sentReplies: store.sent_replies,
  };
  const overview = readFinalReviewOverview({ store, session });

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(
    store.customer_send_execution_final_review_requests.length,
    before.finalReviewRequests,
  );
  assert.equal(
    store.customer_send_execution_final_review_authorizations.length,
    before.finalReviewAuthorizations,
  );
  assert.equal(
    store
      .customer_send_execution_final_review_authorization_evidence_packages
      .length,
    before.evidencePackages,
  );
  assert.equal(
    store.customer_send_execution_final_review_overviews.length,
    before.overviews,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(overview.customer_message_sent, false);
  assert.equal(overview.platform_write_performed, false);
  assert.equal(overview.platform_sync_performed, false);
  assert.equal(overview.customer_delivery_task_created, false);
  assert.equal(overview.customer_attachment_created, false);
  assert.equal(overview.access_link_created, false);
  assert.equal(overview.queue_record_created, false);
  assert.equal(overview.worker_started, false);
  assert.equal(overview.real_model_network_called, false);
  assert.equal(overview.real_training_started, false);
  assert.equal(overview.vector_store_written, false);
  assert.equal(overview.external_hooks_called, false);
});

test("final review overview module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewOverview.js",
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

test("final review overview confirmation decisions and statuses stay gate-only", () => {
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationDecisions,
    ).sort(),
    [
      "block_customer_send_execution_final_review_overview",
      "cancel_customer_send_execution_final_review_overview",
      "confirm_for_future_customer_send_execution_final_review_handoff",
      "return_customer_send_execution_final_review_overview",
    ],
  );
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationStatuses,
    ).sort(),
    [
      "blocked_before_customer_send_execution_final_review_handoff",
      "cancelled_before_customer_send_execution_final_review_handoff",
      "confirmed_for_future_customer_send_execution_final_review_handoff",
      "returned_before_customer_send_execution_final_review_handoff",
    ],
  );
});

test("final review overview confirmation is tenant-scoped and cross-tenant writes are rejected", () => {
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
  pushFinalReviewPackageFixture(store, {
    tenantId: "tenant_alpha",
    idSuffix: "ready",
  });
  pushFinalReviewPackageFixture(store, {
    tenantId: "tenant_beta",
    idSuffix: "ready",
  });
  const alphaOverview = readFinalReviewOverview({
    store,
    session: alphaSession,
  });
  const betaOverview = readFinalReviewOverview({ store, session: betaSession });

  recordFinalReviewOverviewConfirmation({
    store,
    session: alphaSession,
    overview: alphaOverview,
  });
  recordFinalReviewOverviewConfirmation({
    store,
    session: betaSession,
    overview: betaOverview,
    decision:
      customerSendExecutionFinalReviewOverviewConfirmationDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
  });
  assert.throws(
    () =>
      recordCustomerSendExecutionFinalReviewOverviewConfirmation({
        context: alphaSession,
        store,
        customerSendExecutionFinalReviewOverviewId:
          betaOverview.customer_send_execution_final_review_overview_id,
        decision:
          customerSendExecutionFinalReviewOverviewConfirmationDecisions
            .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
        decisionReason: "Cross-tenant write should be rejected.",
        createdAt: FINAL_REVIEW_OVERVIEW_CONFIRMATION_TIME,
        audit: auditToStore(store),
      }),
    /customer send execution final review overview was not found for the current tenant/,
  );

  const alphaRows = readFinalReviewOverviewConfirmations({
    store,
    session: alphaSession,
  });
  const betaRows = readFinalReviewOverviewConfirmations({
    store,
    session: betaSession,
  });

  assert.equal(alphaRows.confirmations.length, 1);
  assert.equal(betaRows.confirmations.length, 1);
  assert.equal(alphaRows.confirmations[0].tenant_id, "tenant_alpha");
  assert.equal(betaRows.confirmations[0].tenant_id, "tenant_beta");
  assert.equal(
    JSON.stringify(alphaRows.confirmations).includes("tenant_beta"),
    false,
  );
});

test("missing final review overview confirmation permissions are rejected", () => {
  const store = createMockDataStore();
  pushFinalReviewPackageFixture(store);
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const overview = readFinalReviewOverview({ store, session: adminSession });
  const adminPermissions = findById(store.roles, "role_alpha_admin").permissions;

  store.roles.push({
    id: "role_alpha_without_final_review_overview_confirmation_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Read",
    permissions: adminPermissions.filter(
      (permission) =>
        permission !==
        permissions
          .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS,
    ),
  });
  store.users.push({
    id: "user_alpha_without_final_review_overview_confirmation_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Read",
    email: "alpha-without-final-review-overview-confirmation-read@example.test",
    phone: "",
    role_ids: [
      "role_alpha_without_final_review_overview_confirmation_read",
    ],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_final_review_overview_confirmation_read",
    roleIds: ["role_alpha_without_final_review_overview_confirmation_read"],
  });

  recordFinalReviewOverviewConfirmation({
    store,
    session: adminSession,
    overview,
  });

  assert.throws(
    () => readFinalReviewOverviewConfirmations({ store, session: noReadSession }),
    /missing permission: customer_send_execution_final_review_overview_confirmations:read/,
  );

  const staffSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  assert.throws(
    () =>
      recordFinalReviewOverviewConfirmation({
        store,
        session: staffSession,
        overview,
        decision:
          customerSendExecutionFinalReviewOverviewConfirmationDecisions
            .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
      }),
    /missing permission: customer_send_execution_final_review_overview_confirmations:write/,
  );
});

test("ready Phase 2.51 overview can confirm but remains non-sendable non-deliverable non-executable", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  pushFinalReviewPackageFixture(store);
  const overview = readFinalReviewOverview({ store, session });
  const confirmation = recordFinalReviewOverviewConfirmation({
    store,
    session,
    overview,
  });

  assert.equal(
    confirmation.confirmation_status,
    customerSendExecutionFinalReviewOverviewConfirmationStatuses
      .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  );
  assert.equal(confirmation.risk_acknowledged, true);
  assert.equal(confirmation.audit_lock.locked, true);
  assert.equal(confirmation.execution_lock.locked, true);
  assert.equal(confirmation.send_lock.locked, true);
  assert.equal(confirmation.blocking_or_return_reasons.length, 0);
  assert.equal(confirmation.sendable_now, false);
  assert.equal(confirmation.deliverable_now, false);
  assert.equal(confirmation.executable_now, false);
  assert.equal(confirmation.created_at, FINAL_REVIEW_OVERVIEW_CONFIRMATION_TIME);

  const rows = readFinalReviewOverviewConfirmations({ store, session });

  assert.equal(rows.confirmations.length, 1);
  assert.equal(
    rows.confirmations[0].source_final_review_overview_visible,
    true,
  );
  assert.equal(
    rows.confirmations[0].non_executable_protection.sendable_now,
    false,
  );
  assert.equal(
    rows.confirmations[0].non_executable_protection.deliverable_now,
    false,
  );
  assert.equal(
    rows.confirmations[0].non_executable_protection.executable_now,
    false,
  );
});

test("waiting incomplete blocked and risk final review overviews cannot confirm but can return block or cancel", () => {
  const cases = [
    {
      label: "waiting",
      snapshotStatus:
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
      missingSteps: [
        "customer_send_execution_final_review_authorization_decision",
      ],
    },
    {
      label: "incomplete",
      snapshotStatus:
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
      missingSteps: [
        "customer_send_execution_final_review_request",
      ],
    },
    {
      label: "blocked",
      snapshotStatus:
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
      riskItems: [
        {
          risk_key: "fixture_blocked_final_review_authorization",
          severity: "high",
          detail: "Fixture blocked source.",
          source_step: "customer_send_execution_final_review_authorization",
          can_trigger_send: false,
          can_trigger_delivery: false,
          can_trigger_execution: false,
        },
      ],
    },
    {
      label: "risk",
      snapshotStatus:
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE,
      riskItems: [
        {
          risk_key: "fixture_final_review_overview_risk",
          severity: "high",
          detail: "Fixture ready source still carries risk.",
          source_step: "customer_send_execution_final_review_overview",
          can_trigger_send: false,
          can_trigger_delivery: false,
          can_trigger_execution: false,
        },
      ],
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
    pushFinalReviewPackageFixture(store, {
      idSuffix: item.label,
      snapshotStatus: item.snapshotStatus,
      missingSteps: item.missingSteps ?? [],
      riskItems: item.riskItems ?? [],
    });
    const overview = readFinalReviewOverview({ store, session });

    assert.throws(
      () =>
        recordFinalReviewOverviewConfirmation({
          store,
          session,
          overview,
        }),
      /customer send execution final review overview cannot be confirmed/,
      item.label,
    );

    for (const decision of [
      customerSendExecutionFinalReviewOverviewConfirmationDecisions
        .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
      customerSendExecutionFinalReviewOverviewConfirmationDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
      customerSendExecutionFinalReviewOverviewConfirmationDecisions
        .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
    ]) {
      const confirmation = recordFinalReviewOverviewConfirmation({
        store,
        session,
        overview,
        decision,
        riskAcknowledged: false,
      });

      assert.notEqual(
        confirmation.confirmation_status,
        customerSendExecutionFinalReviewOverviewConfirmationStatuses
          .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
        item.label,
      );
      assert.ok(
        confirmation.blocking_or_return_reasons.length > 0,
        item.label,
      );
      assert.equal(confirmation.sendable_now, false, item.label);
      assert.equal(confirmation.deliverable_now, false, item.label);
      assert.equal(confirmation.executable_now, false, item.label);
    }
  }
});

test("risk acknowledgement lock gaps missing steps and risk items block final review overview confirmation", () => {
  const cases = [
    {
      label: "risk not acknowledged",
      options: {},
      overrides: { riskAcknowledged: false },
      expectedReason: "risk_acknowledgement:missing",
    },
    {
      label: "audit lock missing",
      options: { auditLocked: false },
      expectedReason: "audit_lock:missing",
    },
    {
      label: "execution lock missing",
      options: { executionLocked: false },
      expectedReason: "execution_lock:missing",
    },
    {
      label: "send lock missing",
      options: { sendLocked: false },
      expectedReason: "send_lock:missing",
    },
    {
      label: "missing steps",
      options: {
        snapshotStatus:
          customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
            .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
        missingSteps: [
          "customer_send_execution_final_review_authorization_decision",
        ],
      },
      expectedReason:
        "customer_send_execution_final_review_overview_missing_steps",
    },
    {
      label: "risk items",
      options: {
        riskItems: [
          {
            risk_key: "fixture_final_review_overview_risk",
            severity: "high",
            detail: "Fixture risk item.",
            source_step: "customer_send_execution_final_review_overview",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ],
      },
      expectedReason:
        "customer_send_execution_final_review_overview_risk_items",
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
    pushFinalReviewPackageFixture(store, {
      idSuffix: item.label.replaceAll(" ", "_"),
      ...item.options,
    });
    const overview = readFinalReviewOverview({ store, session });

    assert.throws(
      () =>
        recordFinalReviewOverviewConfirmation({
          store,
          session,
          overview,
          ...(item.overrides ?? {}),
        }),
      /customer send execution final review overview cannot be confirmed/,
      item.label,
    );

    const blocked = recordFinalReviewOverviewConfirmation({
      store,
      session,
      overview,
      decision:
        customerSendExecutionFinalReviewOverviewConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
      ...(item.overrides ?? {}),
    });

    assert.equal(
      blocked.blocking_or_return_reasons.some(
        (reason) => reason.reason_key === item.expectedReason,
      ),
      true,
      item.label,
    );
    assert.equal(blocked.sendable_now, false, item.label);
    assert.equal(blocked.deliverable_now, false, item.label);
    assert.equal(blocked.executable_now, false, item.label);
  }
});

test("final review overview confirmation only writes gate records and audit", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  pushFinalReviewPackageFixture(store);
  const overview = readFinalReviewOverview({ store, session });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    finalReviewRequests:
      store.customer_send_execution_final_review_requests.length,
    finalReviewAuthorizations:
      store.customer_send_execution_final_review_authorizations.length,
    evidencePackages:
      store
        .customer_send_execution_final_review_authorization_evidence_packages
        .length,
    overviews:
      store.customer_send_execution_final_review_overviews.length,
    confirmations:
      store.customer_send_execution_final_review_overview_confirmations.length,
    sentReplies: store.sent_replies,
  };
  const confirmation = recordFinalReviewOverviewConfirmation({
    store,
    session,
    overview,
  });

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(
    store.customer_send_execution_final_review_requests.length,
    before.finalReviewRequests,
  );
  assert.equal(
    store.customer_send_execution_final_review_authorizations.length,
    before.finalReviewAuthorizations,
  );
  assert.equal(
    store
      .customer_send_execution_final_review_authorization_evidence_packages
      .length,
    before.evidencePackages,
  );
  assert.equal(
    store.customer_send_execution_final_review_overviews.length,
    before.overviews,
  );
  assert.equal(
    store.customer_send_execution_final_review_overview_confirmations.length,
    before.confirmations + 1,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(
    store.audit_logs.some(
      (event) =>
        event.action ===
        "customer_send_execution_final_review_overview_confirmations.recorded",
    ),
    true,
  );
  assert.equal(confirmation.customer_message_sent, false);
  assert.equal(confirmation.platform_write_performed, false);
  assert.equal(confirmation.platform_sync_performed, false);
  assert.equal(confirmation.customer_delivery_task_created, false);
  assert.equal(confirmation.customer_attachment_created, false);
  assert.equal(confirmation.access_link_created, false);
  assert.equal(confirmation.queue_record_created, false);
  assert.equal(confirmation.worker_started, false);
  assert.equal(confirmation.real_model_network_called, false);
  assert.equal(confirmation.real_training_started, false);
  assert.equal(confirmation.vector_store_written, false);
  assert.equal(confirmation.external_hooks_called, false);
});

test("final review overview confirmation exposes no real execution fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  pushFinalReviewPackageFixture(store);
  const confirmation = recordFinalReviewOverviewConfirmation({
    store,
    session,
  });
  const json = JSON.stringify(confirmation);

  assert.doesNotMatch(
    json,
    /message_id|platform_message_id|delivery_id|queue_job_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|file_path|external_request_id|sent_at|delivered_at|queued_at|started_at|completed_at|effective_timestamp|effective_at/,
  );
  assertNoForbiddenFields(confirmation);
});

test("final review overview confirmation module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewOverviewConfirmation.js",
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

test("final review authorization decision module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewAuthorizationDecision.js",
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
