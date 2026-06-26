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
  customerSendExecutionOverviewConfirmationEvidencePackageStatuses,
  readTenantCustomerSendExecutionOverviewConfirmationEvidencePackages,
} from "../src/domain/customerSendExecutionOverviewConfirmationEvidencePackage.js";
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

const readPackage = ({ store, session }) =>
  readTenantCustomerSendExecutionOverviewConfirmationEvidencePackages({
    context: session,
    store,
    generatedAt: PACKAGE_TIME,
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

test("customer send execution overview confirmation evidence package statuses stay read-only", () => {
  assert.deepEqual(
    Object.values(
      customerSendExecutionOverviewConfirmationEvidencePackageStatuses,
    ).sort(),
    [
      "blocked_customer_send_execution_overview_confirmation_chain",
      "incomplete_customer_send_execution_overview_confirmation_chain",
      "ready_for_final_customer_send_execution_non_executable_review",
      "waiting_for_customer_send_execution_overview_confirmation_chain",
    ],
  );
});

test("overview confirmation evidence packages are tenant-scoped", () => {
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

  const alphaPackage = readPackage({ store, session: alpha.session });
  const betaPackage = readPackage({ store, session: beta.session });

  assert.equal(alphaPackage.tenant_id, "tenant_alpha");
  assert.equal(betaPackage.tenant_id, "tenant_beta");
  assert.match(
    alphaPackage
      .customer_send_execution_overview_confirmation_evidence_package_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPackage
      .customer_send_execution_overview_confirmation_evidence_package_id,
    /tenant_beta/,
  );
  assert.equal(JSON.stringify(alphaPackage).includes("tenant_beta"), false);
});

test("missing read permission blocks overview confirmation evidence packages", () => {
  const { store, session } = seedConfirmedOverview();
  const noReadPermissions = findById(
    store.roles,
    "role_alpha_admin",
  ).permissions.filter(
    (permission) =>
      permission !==
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
  );

  store.roles.push({
    id: "role_alpha_without_overview_confirmation_package_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Overview Confirmation Package Read",
    permissions: noReadPermissions,
  });
  store.users.push({
    id: "user_alpha_without_overview_confirmation_package_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Overview Confirmation Package Read",
    email: "alpha-without-overview-confirmation-package-read@example.test",
    phone: "",
    role_ids: ["role_alpha_without_overview_confirmation_package_read"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_overview_confirmation_package_read",
    roleIds: ["role_alpha_without_overview_confirmation_package_read"],
  });

  assert.throws(
    () => readPackage({ store, session: noReadSession }),
    /missing permission: customer_send_execution_overview_confirmation_evidence_packages:read/,
  );
  assert.equal(readPackage({ store, session }).sendable_now, false);
});

test("confirmed Phase 2.43 2.44 2.45 chain becomes ready but remains non-executable", () => {
  const { store, session } = seedConfirmedOverview();
  const evidencePackage = readPackage({ store, session });

  assert.equal(
    evidencePackage.package_status,
    customerSendExecutionOverviewConfirmationEvidencePackageStatuses
      .READY_FOR_FINAL_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW,
  );
  assert.equal(evidencePackage.missing_steps.length, 0);
  assert.equal(evidencePackage.risk_items.length, 0);
  assert.equal(evidencePackage.audit_lock.locked, true);
  assert.equal(evidencePackage.execution_lock.locked, true);
  assert.equal(evidencePackage.send_lock.locked, true);
  assert.equal(evidencePackage.sendable_now, false);
  assert.equal(evidencePackage.deliverable_now, false);
  assert.equal(evidencePackage.executable_now, false);
  assert.equal(
    evidencePackage.final_non_executable_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing chain steps return waiting or incomplete without substitute writes", () => {
  const emptyStore = createMockDataStore();
  const emptySession = login({
    store: emptyStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const before = {
    confirmations: emptyStore.customer_send_execution_overview_confirmations
      .length,
    packages:
      emptyStore
        .customer_send_execution_overview_confirmation_evidence_packages
        .length,
  };
  const missingAll = readPackage({ store: emptyStore, session: emptySession });

  assert.equal(
    [
      customerSendExecutionOverviewConfirmationEvidencePackageStatuses
        .WAITING_FOR_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_CHAIN,
      customerSendExecutionOverviewConfirmationEvidencePackageStatuses
        .INCOMPLETE_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_CHAIN,
    ].includes(missingAll.package_status),
    true,
  );
  assert.equal(
    missingAll.missing_steps.includes(
      "customer_send_execution_overview_confirmation",
    ),
    true,
  );
  assert.equal(
    emptyStore.customer_send_execution_overview_confirmations.length,
    before.confirmations,
  );
  assert.equal(
    emptyStore.customer_send_execution_overview_confirmation_evidence_packages
      .length,
    before.packages,
  );

  const waiting = seedExecutionRequest();
  const waitingPackage = readPackage({
    store: waiting.store,
    session: waiting.session,
  });

  assert.equal(
    waitingPackage.package_status,
    customerSendExecutionOverviewConfirmationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_CHAIN,
  );
  assert.equal(
    waitingPackage.missing_steps.includes(
      "customer_send_execution_overview_confirmation",
    ),
    true,
  );
});

test("blocked risk returned cancelled missing locks and upstream gaps remain visible", () => {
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
      expectedRisk:
        "customer_send_execution_overview_confirmation:returned_before_customer_send_execution_review",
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
      expectedRisk:
        "customer_send_execution_overview_confirmation_audit_lock_missing",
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
    const evidencePackage = readPackage({ store, session });

    assert.equal(
      evidencePackage.package_status,
      customerSendExecutionOverviewConfirmationEvidencePackageStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_CHAIN,
      item.label,
    );
    assert.equal(
      evidencePackage.risk_items.some(
        (risk) => risk.risk_key === item.expectedRisk,
      ),
      true,
      item.label,
    );
    assert.equal(evidencePackage.sendable_now, false, item.label);
    assert.equal(evidencePackage.deliverable_now, false, item.label);
    assert.equal(evidencePackage.executable_now, false, item.label);
  }
});

test("overview confirmation evidence package exposes no real execution fields", () => {
  const { store, session } = seedConfirmedOverview();
  const evidencePackage = readPackage({ store, session });
  const json = JSON.stringify(evidencePackage);

  assert.doesNotMatch(
    json,
    /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(evidencePackage);
});

test("overview confirmation evidence package has no side effects", () => {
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
    sentReplies: store.sent_replies,
  };
  const evidencePackage = readPackage({ store, session });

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

test("overview confirmation evidence package module has no real execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionOverviewConfirmationEvidencePackage.js",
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
