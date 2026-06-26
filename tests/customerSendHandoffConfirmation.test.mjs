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
  createCustomerSendRequest,
} from "../src/domain/customerSendRequest.js";
import {
  customerSendAuthorizationDecisions,
  recordCustomerSendAuthorizationDecision,
} from "../src/domain/customerSendAuthorizationDecision.js";
import {
  customerSendHandoffConfirmationDecisions,
  customerSendHandoffConfirmationStatuses,
  readTenantCustomerSendHandoffConfirmations,
  recordCustomerSendHandoffConfirmation,
} from "../src/domain/customerSendHandoffConfirmation.js";
import {
  customerSendHandoffOverviewStatuses,
  readTenantCustomerSendHandoffOverview,
} from "../src/domain/customerSendHandoffOverview.js";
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

const OVERVIEW_TIME = "2026-01-11T00:35:00.000Z";
const METHOD_PACKAGE_TIME = "2026-01-11T00:38:00.000Z";
const PRESEND_PACKAGE_TIME = "2026-01-11T00:40:00.000Z";
const SNAPSHOT_TIME = "2026-01-11T00:43:00.000Z";
const HANDOFF_TIME = "2026-01-11T00:44:00.000Z";
const CONFIRMATION_TIME = "2026-01-11T00:45:00.000Z";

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
    createdAt: "2026-01-11T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-11T00:01:00.000Z",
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
    createdAt: "2026-01-11T00:05:00.000Z",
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
    createdAt: "2026-01-11T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-11T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-11T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-11T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-11T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const exportRequest = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-11T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: exportRequest.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-11T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-11T00:17:00.000Z",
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
    createdAt: "2026-01-11T00:18:00.000Z",
    planGeneratedAt: "2026-01-11T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-11T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-11T00:20:00.000Z",
    preflightCreatedAt: "2026-01-11T00:19:00.000Z",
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
    createdAt: "2026-01-11T00:22:00.000Z",
    preflightCreatedAt: "2026-01-11T00:19:00.000Z",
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
    createdAt: "2026-01-11T00:36:00.000Z",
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
    createdAt: "2026-01-11T00:37:00.000Z",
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
    createdAt: "2026-01-11T00:39:00.000Z",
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
    createdAt: "2026-01-11T00:41:00.000Z",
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
    createdAt: "2026-01-11T00:42:00.000Z",
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

  const overview = readOverview({ store, session });
  return { store, session, overview, request };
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
  });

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

test("customer send handoff confirmation decisions and statuses stay gate-only", () => {
  assert.deepEqual(
    Object.values(customerSendHandoffConfirmationDecisions).sort(),
    [
      "block_customer_send_handoff",
      "cancel_customer_send_handoff",
      "confirm_for_future_customer_send_review",
      "return_customer_send_handoff",
    ],
  );
  assert.deepEqual(
    Object.values(customerSendHandoffConfirmationStatuses).sort(),
    [
      "blocked_for_customer_send_handoff",
      "cancelled_for_customer_send_handoff",
      "confirmed_for_future_customer_send_review",
      "returned_for_customer_send_handoff",
    ],
  );
});

test("customer send handoff confirmations are tenant-scoped and hidden across tenants", () => {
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
    recordConfirmation({
      store: alpha.store,
      session: alpha.session,
      overview: alpha.overview,
    }).confirmation,
    recordConfirmation({
      store: beta.store,
      session: beta.session,
      overview: beta.overview,
      decision:
        customerSendHandoffConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_HANDOFF,
      riskAcknowledged: false,
    }).confirmation,
  );

  const alphaRows = readTenantCustomerSendHandoffConfirmations({
    context: alphaSession,
    store,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;
  const betaRows = readTenantCustomerSendHandoffConfirmations({
    context: betaSession,
    store,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.match(
    alphaRows[0].customer_send_handoff_confirmation_id,
    /tenant_alpha/,
  );
  assert.match(
    betaRows[0].customer_send_handoff_confirmation_id,
    /tenant_beta/,
  );
});

test("missing permissions block creating and reading handoff confirmations", () => {
  const { store, session, overview } = seedReadyHandoffOverview();

  store.roles.push({
    id: "role_alpha_without_customer_send_handoff_confirmation",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Handoff Confirmation",
    permissions: [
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
    id: "user_alpha_without_customer_send_handoff_confirmation",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Handoff Confirmation",
    email: "alpha-without-customer-send-handoff-confirmation@example.test",
    phone: "",
    role_ids: ["role_alpha_without_customer_send_handoff_confirmation"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noConfirmationSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_customer_send_handoff_confirmation",
    roleIds: ["role_alpha_without_customer_send_handoff_confirmation"],
  });

  assert.throws(
    () =>
      recordCustomerSendHandoffConfirmation({
        context: noConfirmationSession,
        store,
        customerSendHandoffOverviewId:
          overview.customer_send_handoff_overview_id,
        decision:
          customerSendHandoffConfirmationDecisions
            .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
        confirmationReason: "Missing write permission.",
        riskAcknowledged: true,
        handoffCreatedAt: HANDOFF_TIME,
        snapshotCreatedAt: SNAPSHOT_TIME,
        packageCreatedAt: PRESEND_PACKAGE_TIME,
        customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /missing permission: customer_send_handoff_confirmations:write/,
  );
  assert.throws(
    () =>
      readTenantCustomerSendHandoffConfirmations({
        context: noConfirmationSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: customer_send_handoff_confirmations:read/,
  );
  assert.equal(store.customer_send_handoff_confirmations.length, 0);
  assert.equal(session.tenant_id, "tenant_alpha");
});

test("only ready customer send handoff overview can confirm future review", () => {
  const { store, session, overview } = seedReadyHandoffOverview();
  const result = recordConfirmation({ store, session, overview });

  assert.equal(
    overview.overview_status,
    customerSendHandoffOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF,
  );
  assert.equal(
    result.confirmation.confirmation_status,
    customerSendHandoffConfirmationStatuses
      .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
  );
  assert.equal(result.confirmation.handoff_lock.locked, true);
  assert.equal(result.confirmation.send_lock.locked, true);
  assert.equal(result.confirmation.sendable_now, false);
  assert.equal(result.confirmation.deliverable_now, false);
  assert.equal(result.confirmation.executable_now, false);
});

test("waiting incomplete and blocked handoff overviews cannot confirm but can return block or cancel", () => {
  const cases = [
    {
      label: "waiting",
      create: () => {
        const store = createMockDataStore();
        const session = login({
          store,
          tenantId: "tenant_alpha",
          userId: "user_alpha_admin",
          roleIds: ["role_alpha_admin"],
        });
        seedReadyPreSendEvidencePackage({ store, session });
        const preSendEvidencePackage = readTenantPreSendReviewEvidencePackages({
          context: session,
          store,
          createdAt: PRESEND_PACKAGE_TIME,
          packageCreatedAt: METHOD_PACKAGE_TIME,
          overviewCreatedAt: OVERVIEW_TIME,
          audit: auditToStore(store),
        }).evidence_packages[0];

        createCustomerSendRequest({
          context: session,
          store,
          preSendReviewEvidencePackageId:
            preSendEvidencePackage.pre_send_review_evidence_package_id,
          requestReason: "Placeholder only.",
          recipientReviewed: true,
          messagePreviewReviewed: true,
          riskAcknowledged: true,
          createdAt: "2026-01-11T00:41:00.000Z",
          packageCreatedAt: PRESEND_PACKAGE_TIME,
          customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
          overviewCreatedAt: OVERVIEW_TIME,
          audit: auditToStore(store),
        });

        return { store, session, overview: readOverview({ store, session }) };
      },
      status:
        customerSendHandoffOverviewStatuses
          .WAITING_FOR_CUSTOMER_SEND_SNAPSHOT,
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
        return { store, session, overview: readOverview({ store, session }) };
      },
      status:
        customerSendHandoffOverviewStatuses
          .INCOMPLETE_CUSTOMER_SEND_HANDOFF,
    },
    {
      label: "blocked",
      create: () => {
        const seeded = seedReadyHandoffOverview();
        seeded.store.customer_send_authorization_decisions[0].decision =
          customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST;
        seeded.store.customer_send_authorization_decisions[0]
          .authorization_status = "blocked_before_customer_send";
        seeded.store.customer_send_authorization_decisions[0]
          .risk_acknowledged = false;
        return {
          store: seeded.store,
          session: seeded.session,
          overview: readOverview({
            store: seeded.store,
            session: seeded.session,
          }),
        };
      },
      status:
        customerSendHandoffOverviewStatuses.BLOCKED_BY_CUSTOMER_SEND_RISK,
    },
  ];

  for (const item of cases) {
    const { store, session, overview } = item.create();

    assert.equal(overview.overview_status, item.status, item.label);
    assert.throws(
      () => recordConfirmation({ store, session, overview }),
      /customer send handoff cannot be confirmed/,
      item.label,
    );

    for (const decision of [
      customerSendHandoffConfirmationDecisions
        .RETURN_CUSTOMER_SEND_HANDOFF,
      customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
      customerSendHandoffConfirmationDecisions.CANCEL_CUSTOMER_SEND_HANDOFF,
    ]) {
      const result = recordConfirmation({
        store,
        session,
        overview,
        decision,
        riskAcknowledged: false,
      }).confirmation;

      assert.notEqual(
        result.confirmation_status,
        customerSendHandoffConfirmationStatuses
          .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
      );
      assert.equal(result.blocking_or_return_reasons.length > 0, true);
      assert.equal(result.sendable_now, false);
    }
  }
});

test("risk handoff lock send lock and upstream evidence gaps block confirm", () => {
  const cases = [
    {
      label: "risk",
      params: { riskAcknowledged: false },
      reason: "risk_acknowledgement:missing",
    },
    {
      label: "handoff lock",
      params: { handoffLockAcknowledged: false },
      reason: "handoff_lock:missing",
    },
    {
      label: "send lock",
      params: { sendLockAcknowledged: false },
      reason: "send_lock:missing",
    },
  ];

  for (const item of cases) {
    const { store, session, overview } = seedReadyHandoffOverview();

    assert.throws(
      () =>
        recordConfirmation({
          store,
          session,
          overview,
          ...item.params,
        }),
      /customer send handoff cannot be confirmed/,
      item.label,
    );

    const blocked = recordConfirmation({
      store,
      session,
      overview,
      decision:
        customerSendHandoffConfirmationDecisions
          .BLOCK_CUSTOMER_SEND_HANDOFF,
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

  const upstreamGap = seedReadyHandoffOverview();
  upstreamGap.store.pre_send_review_confirmations.splice(0);
  const gapOverview = readOverview({
    store: upstreamGap.store,
    session: upstreamGap.session,
  });

  assert.notEqual(
    gapOverview.overview_status,
    customerSendHandoffOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF,
  );
  assert.throws(
    () =>
      recordConfirmation({
        store: upstreamGap.store,
        session: upstreamGap.session,
        overview: gapOverview,
      }),
    /customer send handoff cannot be confirmed/,
  );
});

test("confirm return block and cancel only write gate records without send side effects", () => {
  const decisions = [
    {
      decision:
        customerSendHandoffConfirmationDecisions
          .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
      riskAcknowledged: true,
    },
    {
      decision:
        customerSendHandoffConfirmationDecisions
          .RETURN_CUSTOMER_SEND_HANDOFF,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendHandoffConfirmationDecisions.CANCEL_CUSTOMER_SEND_HANDOFF,
      riskAcknowledged: false,
    },
  ];

  for (const item of decisions) {
    const { store, session, overview } = seedReadyHandoffOverview();
    const before = {
      messages: store.messages.length,
      knowledge: JSON.stringify(store.knowledge_items),
      tenantConfigs: JSON.stringify(store.tenant_configs),
      customerSendRequests: store.customer_send_requests.length,
      customerSendDecisions: store.customer_send_authorization_decisions.length,
      customerSendSnapshots: store.customer_send_authorization_snapshots.length,
      handoffOverviews: store.customer_send_handoff_overviews.length,
    };

    const result = recordConfirmation({
      store,
      session,
      overview,
      decision: item.decision,
      riskAcknowledged: item.riskAcknowledged,
    });
    const [readModel] = readTenantCustomerSendHandoffConfirmations({
      context: session,
      store,
      handoffCreatedAt: HANDOFF_TIME,
      snapshotCreatedAt: SNAPSHOT_TIME,
      packageCreatedAt: PRESEND_PACKAGE_TIME,
      customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
      overviewCreatedAt: OVERVIEW_TIME,
      audit: auditToStore(store),
    }).confirmations;
    const json = JSON.stringify(readModel);

    assert.equal(store.messages.length, before.messages);
    assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
    assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
    assert.equal(store.customer_send_requests.length, before.customerSendRequests);
    assert.equal(
      store.customer_send_authorization_decisions.length,
      before.customerSendDecisions,
    );
    assert.equal(
      store.customer_send_authorization_snapshots.length,
      before.customerSendSnapshots,
    );
    assert.equal(
      store.customer_send_handoff_overviews.length,
      before.handoffOverviews,
    );
    assert.equal(store.customer_send_handoff_confirmations.length, 1);
    assert.equal(result.confirmation.customer_message_sent, false);
    assert.equal(result.confirmation.platform_write_performed, false);
    assert.equal(result.confirmation.platform_sync_performed, false);
    assert.equal(result.confirmation.customer_delivery_task_created, false);
    assert.equal(result.confirmation.customer_attachment_created, false);
    assert.equal(result.confirmation.access_link_created, false);
    assert.equal(result.confirmation.export_job_created, false);
    assert.equal(result.confirmation.queue_record_created, false);
    assert.equal(result.confirmation.worker_started, false);
    assert.equal(result.confirmation.real_model_network_called, false);
    assert.equal(result.confirmation.real_training_started, false);
    assert.equal(result.confirmation.vector_store_written, false);
    assert.equal(result.confirmation.external_hooks_called, false);
    assert.equal(readModel.sendable_now, false);
    assert.equal(readModel.deliverable_now, false);
    assert.equal(readModel.executable_now, false);
    assert.doesNotMatch(
      json,
      /generated_at|exported_at|downloaded_at|message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|synced_at|live_at|applied_at|queued_at|started_at|completed_at/,
    );
    assertNoForbiddenFields(readModel);
  }
});

test("customer send handoff confirmation module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendHandoffConfirmation.js",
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
