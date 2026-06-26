import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerDeliveryMethodStatuses,
  customerDeliveryMethodTypes,
  recordCustomerDeliveryMethodConfirmation,
} from "../src/domain/customerDeliveryMethodConfirmation.js";
import { readTenantCustomerDeliveryMethodEvidencePackages } from "../src/domain/customerDeliveryMethodEvidencePackage.js";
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
  customerSendHandoffEvidencePackageStatuses,
  readTenantCustomerSendHandoffEvidencePackages,
} from "../src/domain/customerSendHandoffEvidencePackage.js";
import {
  customerSendExecutionPreflightStatuses,
  readTenantCustomerSendExecutionPreflights,
} from "../src/domain/customerSendExecutionPreflight.js";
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

const OVERVIEW_TIME = "2026-01-12T00:35:00.000Z";
const METHOD_PACKAGE_TIME = "2026-01-12T00:38:00.000Z";
const PRESEND_PACKAGE_TIME = "2026-01-12T00:40:00.000Z";
const SNAPSHOT_TIME = "2026-01-12T00:43:00.000Z";
const HANDOFF_TIME = "2026-01-12T00:44:00.000Z";
const CONFIRMATION_TIME = "2026-01-12T00:45:00.000Z";
const PACKAGE_TIME = "2026-01-12T00:46:00.000Z";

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
    createdAt: "2026-01-12T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-12T00:01:00.000Z",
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
    createdAt: "2026-01-12T00:05:00.000Z",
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
    createdAt: "2026-01-12T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-12T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-12T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-12T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-12T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const exportRequest = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-12T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: exportRequest.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-12T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-12T00:17:00.000Z",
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
    createdAt: "2026-01-12T00:18:00.000Z",
    planGeneratedAt: "2026-01-12T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-12T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-12T00:20:00.000Z",
    preflightCreatedAt: "2026-01-12T00:19:00.000Z",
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
    createdAt: "2026-01-12T00:22:00.000Z",
    preflightCreatedAt: "2026-01-12T00:19:00.000Z",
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
    confirmationReason: "Human confirms handoff for future delivery review.",
    merchantSummaryAcknowledged: true,
    riskAcknowledged: true,
    createdAt: "2026-01-12T00:36:00.000Z",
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
    createdAt: "2026-01-12T00:37:00.000Z",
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
    createdAt: "2026-01-12T00:39:00.000Z",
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

const seedReadyHandoffOverview = ({
  tenantId = "tenant_alpha",
  userId = "user_alpha_admin",
  roleIds = ["role_alpha_admin"],
  conversationId = "conversation_alpha_booking",
} = {}) => {
  const store = createMockDataStore();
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
    createdAt: "2026-01-12T00:41:00.000Z",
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
    createdAt: "2026-01-12T00:42:00.000Z",
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

  return { store, session, overview: readOverview({ store, session }) };
};

const readOverview = ({ store, session }) =>
  readTenantCustomerSendHandoffOverview({
    context: session,
    store,
    createdAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).overview;

const recordConfirmation = ({
  store,
  session,
  overview = readOverview({ store, session }),
  decision =
    customerSendHandoffConfirmationDecisions
      .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
  riskAcknowledged = true,
  handoffLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendHandoffConfirmation({
    context: session,
    store,
    customerSendHandoffOverviewId:
      overview.customer_send_handoff_overview_id,
    decision,
    confirmationReason: `Human records ${decision} as a gate only.`,
    riskAcknowledged,
    handoffLockAcknowledged,
    sendLockAcknowledged,
    createdAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const readPackage = ({ store, session }) =>
  readTenantCustomerSendHandoffEvidencePackages({
    context: session,
    store,
    createdAt: PACKAGE_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];

const readPreflight = ({ store, session }) =>
  readTenantCustomerSendExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-12T00:47:00.000Z",
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).preflights[0];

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
    "message_id",
    "job_id",
    "task_id",
    "queue_id",
    "platform_request_id",
    "download_url",
    "attachment_url",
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

test("customer send handoff evidence package statuses stay final review values", () => {
  assert.deepEqual(
    Object.values(customerSendHandoffEvidencePackageStatuses).sort(),
    [
      "blocked_by_final_customer_send_risk",
      "incomplete_customer_send_handoff_evidence",
      "ready_for_final_customer_send_review",
      "waiting_for_customer_send_handoff_confirmation",
    ],
  );
});

test("customer send handoff evidence packages are tenant-scoped and hidden across tenants", () => {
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
  const alpha = seedReadyHandoffOverview();
  const beta = seedReadyHandoffOverview({
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  store.customer_send_handoff_confirmations.push(
    recordConfirmation({ store: alpha.store, session: alpha.session }),
    recordConfirmation({ store: beta.store, session: beta.session }),
  );

  const alphaPackage = readPackage({ store, session: alphaSession });
  const betaPackage = readPackage({ store, session: betaSession });

  assert.equal(alphaPackage.tenant_id, "tenant_alpha");
  assert.equal(betaPackage.tenant_id, "tenant_beta");
  assert.match(
    alphaPackage.customer_send_handoff_evidence_package_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPackage.customer_send_handoff_evidence_package_id,
    /tenant_beta/,
  );
});

test("missing permission blocks reading customer send handoff evidence packages", () => {
  const { store, session, overview } = seedReadyHandoffOverview();
  recordConfirmation({ store, session, overview });

  store.roles.push({
    id: "role_alpha_without_customer_send_handoff_evidence",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Handoff Evidence",
    permissions: [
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
    id: "user_alpha_without_customer_send_handoff_evidence",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Handoff Evidence",
    email: "alpha-without-customer-send-handoff-evidence@example.test",
    phone: "",
    role_ids: ["role_alpha_without_customer_send_handoff_evidence"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noEvidenceSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_customer_send_handoff_evidence",
    roleIds: ["role_alpha_without_customer_send_handoff_evidence"],
  });

  assert.throws(
    () => readPackage({ store, session: noEvidenceSession }),
    /missing permission: customer_send_handoff_evidence_packages:read/,
  );
  assert.equal(session.tenant_id, "tenant_alpha");
});

test("complete Phase 2.36 2.37 and 2.38 confirmation chain is ready but cannot send", () => {
  const { store, session, overview } = seedReadyHandoffOverview();
  recordConfirmation({ store, session, overview });
  const evidencePackage = readPackage({ store, session });

  assert.equal(
    evidencePackage.package_status,
    customerSendHandoffEvidencePackageStatuses
      .READY_FOR_FINAL_CUSTOMER_SEND_REVIEW,
  );
  assert.equal(evidencePackage.sendable_now, false);
  assert.equal(evidencePackage.deliverable_now, false);
  assert.equal(evidencePackage.executable_now, false);
  assert.equal(evidencePackage.audit_lock_summary.handoff_lock_locked, true);
  assert.equal(evidencePackage.audit_lock_summary.send_lock_locked, true);
  assert.equal(
    evidencePackage.final_no_send_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing confirmation overview or snapshot returns waiting or incomplete without substitutes", () => {
  const missingConfirmation = seedReadyHandoffOverview();
  const waitingPackage = readPackage({
    store: missingConfirmation.store,
    session: missingConfirmation.session,
  });

  assert.equal(
    waitingPackage.package_status,
    customerSendHandoffEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_HANDOFF_CONFIRMATION,
  );
  assert.equal(missingConfirmation.store.customer_send_handoff_confirmations.length, 0);
  assert.equal(missingConfirmation.store.customer_send_handoff_evidence_packages.length, 0);
  assert.equal(
    waitingPackage.missing_steps.includes("customer_send_handoff_confirmation"),
    true,
  );

  const missingOverviewStore = createMockDataStore();
  const missingOverviewSession = login({
    store: missingOverviewStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const missingOverviewPackage = readPackage({
    store: missingOverviewStore,
    session: missingOverviewSession,
  });

  assert.equal(
    missingOverviewPackage.package_status,
    customerSendHandoffEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_HANDOFF_EVIDENCE,
  );
  assert.equal(
    missingOverviewPackage.missing_steps.includes(
      "ready_customer_send_handoff_overview",
    ),
    true,
  );
  assert.equal(missingOverviewStore.customer_send_handoff_overviews.length, 0);

  const missingSnapshotStore = createMockDataStore();
  const missingSnapshotSession = login({
    store: missingSnapshotStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedReadyPreSendEvidencePackage({
    store: missingSnapshotStore,
    session: missingSnapshotSession,
  });
  const missingSnapshotPackage = readPackage({
    store: missingSnapshotStore,
    session: missingSnapshotSession,
  });

  assert.equal(
    missingSnapshotPackage.missing_steps.includes(
      "ready_customer_send_authorization_snapshot",
    ),
    true,
  );
  assert.equal(missingSnapshotStore.customer_send_authorization_snapshots.length, 0);
});

test("return block cancel risk and missing locks return blocked final risk", () => {
  const cases = [
    {
      label: "return",
      decision:
        customerSendHandoffConfirmationDecisions.RETURN_CUSTOMER_SEND_HANDOFF,
      riskAcknowledged: false,
      expectedRisk:
        "customer_send_handoff_confirmation_status:returned_for_customer_send_handoff",
    },
    {
      label: "block",
      decision:
        customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
      riskAcknowledged: false,
      expectedRisk:
        "customer_send_handoff_confirmation_status:blocked_for_customer_send_handoff",
    },
    {
      label: "cancel",
      decision:
        customerSendHandoffConfirmationDecisions.CANCEL_CUSTOMER_SEND_HANDOFF,
      riskAcknowledged: false,
      expectedRisk:
        "customer_send_handoff_confirmation_status:cancelled_for_customer_send_handoff",
    },
  ];

  for (const item of cases) {
    const { store, session, overview } = seedReadyHandoffOverview();
    recordConfirmation({
      store,
      session,
      overview,
      decision: item.decision,
      riskAcknowledged: item.riskAcknowledged,
    });
    const evidencePackage = readPackage({ store, session });

    assert.equal(
      evidencePackage.package_status,
      customerSendHandoffEvidencePackageStatuses
        .BLOCKED_BY_FINAL_CUSTOMER_SEND_RISK,
      item.label,
    );
    assert.equal(
      evidencePackage.risk_items.some(
        (risk) => risk.risk_key === item.expectedRisk,
      ),
      true,
      item.label,
    );
  }

  const handoffLock = seedReadyHandoffOverview();
  recordConfirmation({
    store: handoffLock.store,
    session: handoffLock.session,
    overview: handoffLock.overview,
    decision:
      customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
    handoffLockAcknowledged: false,
  });
  const handoffLockPackage = readPackage({
    store: handoffLock.store,
    session: handoffLock.session,
  });

  assert.equal(
    handoffLockPackage.risk_items.some(
      (risk) => risk.risk_key === "customer_send_handoff_lock:missing",
    ),
    true,
  );

  const sendLock = seedReadyHandoffOverview();
  recordConfirmation({
    store: sendLock.store,
    session: sendLock.session,
    overview: sendLock.overview,
    decision:
      customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
    sendLockAcknowledged: false,
  });
  const sendLockPackage = readPackage({
    store: sendLock.store,
    session: sendLock.session,
  });

  assert.equal(
    sendLockPackage.risk_items.some(
      (risk) => risk.risk_key === "send_lock:missing",
    ),
    true,
  );
});

test("customer send handoff evidence package exposes no effective timestamp action or execution id fields", () => {
  const { store, session, overview } = seedReadyHandoffOverview();
  recordConfirmation({ store, session, overview });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    confirmations: store.customer_send_handoff_confirmations.length,
    packages: store.customer_send_handoff_evidence_packages.length,
  };
  const evidencePackage = readPackage({ store, session });
  const json = JSON.stringify(evidencePackage);

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.customer_send_handoff_confirmations.length, before.confirmations);
  assert.equal(store.customer_send_handoff_evidence_packages.length, before.packages);
  assert.equal(evidencePackage.customer_message_sent, false);
  assert.equal(evidencePackage.platform_write_performed, false);
  assert.equal(evidencePackage.platform_sync_performed, false);
  assert.equal(evidencePackage.customer_delivery_task_created, false);
  assert.equal(evidencePackage.customer_attachment_created, false);
  assert.equal(evidencePackage.access_link_created, false);
  assert.equal(evidencePackage.export_job_created, false);
  assert.equal(evidencePackage.queue_record_created, false);
  assert.equal(evidencePackage.worker_started, false);
  assert.equal(evidencePackage.real_model_network_called, false);
  assert.equal(evidencePackage.real_training_started, false);
  assert.equal(evidencePackage.vector_store_written, false);
  assert.equal(evidencePackage.external_hooks_called, false);
  assert.doesNotMatch(
    json,
    /generated_at|exported_at|downloaded_at|message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|synced_at|live_at|applied_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(evidencePackage);
});

test("customer send handoff evidence package module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendHandoffEvidencePackage.js",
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

test("customer send execution preflight statuses stay future execution precheck values", () => {
  assert.deepEqual(
    Object.values(customerSendExecutionPreflightStatuses).sort(),
    [
      "blocked_before_customer_send_execution",
      "incomplete_customer_send_preflight",
      "ready_for_future_customer_send_execution",
      "waiting_for_final_customer_send_review",
    ],
  );
});

test("customer send execution preflights are tenant-scoped and hidden across tenants", () => {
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
  const alpha = seedReadyHandoffOverview();
  const beta = seedReadyHandoffOverview({
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  store.customer_send_handoff_confirmations.push(
    recordConfirmation({ store: alpha.store, session: alpha.session }),
    recordConfirmation({ store: beta.store, session: beta.session }),
  );

  const alphaPreflight = readPreflight({ store, session: alphaSession });
  const betaPreflight = readPreflight({ store, session: betaSession });

  assert.equal(alphaPreflight.tenant_id, "tenant_alpha");
  assert.equal(betaPreflight.tenant_id, "tenant_beta");
  assert.match(
    alphaPreflight.customer_send_execution_preflight_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPreflight.customer_send_execution_preflight_id,
    /tenant_beta/,
  );
});

test("missing permission blocks reading customer send execution preflights", () => {
  const { store, session, overview } = seedReadyHandoffOverview();
  recordConfirmation({ store, session, overview });

  store.roles.push({
    id: "role_alpha_without_customer_send_preflight",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Preflight",
    permissions: [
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
    id: "user_alpha_without_customer_send_preflight",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Preflight",
    email: "alpha-without-customer-send-preflight@example.test",
    phone: "",
    role_ids: ["role_alpha_without_customer_send_preflight"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noPreflightSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_customer_send_preflight",
    roleIds: ["role_alpha_without_customer_send_preflight"],
  });

  assert.throws(
    () => readPreflight({ store, session: noPreflightSession }),
    /missing permission: customer_send_execution_preflights:read/,
  );
});

test("complete Phase 2.39 package is ready for future execution but never sendable deliverable or executable", () => {
  const { store, session, overview } = seedReadyHandoffOverview();
  recordConfirmation({ store, session, overview });
  const preflight = readPreflight({ store, session });

  assert.equal(
    preflight.preflight_status,
    customerSendExecutionPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION,
  );
  assert.equal(preflight.sendable_now, false);
  assert.equal(preflight.deliverable_now, false);
  assert.equal(preflight.executable_now, false);
  assert.equal(preflight.customer_message_sent, false);
  assert.equal(preflight.platform_write_performed, false);
  assert.equal(preflight.send_lock_summary.send_lock_locked, true);
  assert.equal(
    preflight.preflight_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing or waiting Phase 2.39 evidence returns waiting or incomplete without substitute records", () => {
  const waiting = seedReadyHandoffOverview();
  const beforeWaiting = {
    confirmations: waiting.store.customer_send_handoff_confirmations.length,
    packages: waiting.store.customer_send_handoff_evidence_packages.length,
    preflights: waiting.store.customer_send_execution_preflights.length,
  };
  const waitingPreflight = readPreflight({
    store: waiting.store,
    session: waiting.session,
  });

  assert.equal(
    waitingPreflight.preflight_status,
    customerSendExecutionPreflightStatuses
      .WAITING_FOR_FINAL_CUSTOMER_SEND_REVIEW,
  );
  assert.equal(
    waitingPreflight.failure_reasons.some(
      (reason) =>
        reason.reason_key === "missing_customer_send_handoff_confirmation",
    ),
    true,
  );
  assert.equal(
    waiting.store.customer_send_handoff_confirmations.length,
    beforeWaiting.confirmations,
  );
  assert.equal(
    waiting.store.customer_send_handoff_evidence_packages.length,
    beforeWaiting.packages,
  );
  assert.equal(
    waiting.store.customer_send_execution_preflights.length,
    beforeWaiting.preflights,
  );

  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompletePreflight = readPreflight({
    store: incompleteStore,
    session: incompleteSession,
  });

  assert.equal(
    incompletePreflight.preflight_status,
    customerSendExecutionPreflightStatuses.INCOMPLETE_CUSTOMER_SEND_PREFLIGHT,
  );
  assert.equal(incompleteStore.customer_send_handoff_evidence_packages.length, 0);
  assert.equal(incompleteStore.customer_send_execution_preflights.length, 0);
});

test("blocked package risk gaps handoff lock gaps and send lock gaps block customer send preflight", () => {
  const blocked = seedReadyHandoffOverview();
  recordConfirmation({
    store: blocked.store,
    session: blocked.session,
    overview: blocked.overview,
    decision:
      customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
    riskAcknowledged: false,
  });
  const blockedPreflight = readPreflight({
    store: blocked.store,
    session: blocked.session,
  });

  assert.equal(
    blockedPreflight.preflight_status,
    customerSendExecutionPreflightStatuses
      .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION,
  );
  assert.equal(
    blockedPreflight.failure_reasons.some((reason) =>
      reason.reason_key.includes("blocked_for_customer_send_handoff"),
    ),
    true,
  );

  const handoffLock = seedReadyHandoffOverview();
  recordConfirmation({
    store: handoffLock.store,
    session: handoffLock.session,
    overview: handoffLock.overview,
    decision:
      customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
    handoffLockAcknowledged: false,
  });
  const handoffLockPreflight = readPreflight({
    store: handoffLock.store,
    session: handoffLock.session,
  });

  assert.equal(
    handoffLockPreflight.risk_items.some(
      (risk) =>
        (risk.risk_key ?? risk.reason_key) === "handoff_lock_not_satisfied",
    ),
    true,
  );

  const sendLock = seedReadyHandoffOverview();
  recordConfirmation({
    store: sendLock.store,
    session: sendLock.session,
    overview: sendLock.overview,
    decision:
      customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
    sendLockAcknowledged: false,
  });
  const sendLockPreflight = readPreflight({
    store: sendLock.store,
    session: sendLock.session,
  });

  assert.equal(
    sendLockPreflight.risk_items.some(
      (risk) => (risk.risk_key ?? risk.reason_key).includes("send_lock"),
    ),
    true,
  );
});

test("customer send execution preflight exposes no real effective timestamps or execution ids", () => {
  const { store, session, overview } = seedReadyHandoffOverview();
  recordConfirmation({ store, session, overview });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    confirmations: store.customer_send_handoff_confirmations.length,
    packages: store.customer_send_handoff_evidence_packages.length,
    preflights: store.customer_send_execution_preflights.length,
  };
  const preflight = readPreflight({ store, session });
  const json = JSON.stringify(preflight);

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.customer_send_handoff_confirmations.length, before.confirmations);
  assert.equal(store.customer_send_handoff_evidence_packages.length, before.packages);
  assert.equal(store.customer_send_execution_preflights.length, before.preflights);
  assert.equal(preflight.customer_message_sent, false);
  assert.equal(preflight.platform_sync_performed, false);
  assert.equal(preflight.queue_record_created, false);
  assert.equal(preflight.worker_started, false);
  assert.equal(preflight.real_model_network_called, false);
  assert.equal(preflight.real_training_started, false);
  assert.equal(preflight.vector_store_written, false);
  assert.equal(preflight.external_hooks_called, false);
  assert.doesNotMatch(
    json,
    /generated_at|exported_at|downloaded_at|message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|synced_at|live_at|applied_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(preflight);
});

test("customer send execution preflight module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionPreflight.js",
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
