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
  createCustomerSendExecutionRequest,
  customerSendExecutionRequestStatuses,
  readTenantCustomerSendExecutionRequests,
} from "../src/domain/customerSendExecutionRequest.js";
import {
  customerSendExecutionPreflightStatuses,
  readTenantCustomerSendExecutionPreflights,
} from "../src/domain/customerSendExecutionPreflight.js";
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

const OVERVIEW_TIME = "2026-01-13T00:35:00.000Z";
const METHOD_PACKAGE_TIME = "2026-01-13T00:38:00.000Z";
const PRESEND_PACKAGE_TIME = "2026-01-13T00:40:00.000Z";
const SNAPSHOT_TIME = "2026-01-13T00:43:00.000Z";
const HANDOFF_TIME = "2026-01-13T00:44:00.000Z";
const CONFIRMATION_TIME = "2026-01-13T00:45:00.000Z";
const PREFLIGHT_TIME = "2026-01-13T00:47:00.000Z";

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
    createdAt: "2026-01-13T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-13T00:01:00.000Z",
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
    createdAt: "2026-01-13T00:05:00.000Z",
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
    createdAt: "2026-01-13T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-13T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-13T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-13T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-13T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const exportRequest = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-13T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: exportRequest.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-13T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-13T00:17:00.000Z",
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
    createdAt: "2026-01-13T00:18:00.000Z",
    planGeneratedAt: "2026-01-13T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-13T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-13T00:20:00.000Z",
    preflightCreatedAt: "2026-01-13T00:19:00.000Z",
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
    createdAt: "2026-01-13T00:22:00.000Z",
    preflightCreatedAt: "2026-01-13T00:19:00.000Z",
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
    createdAt: "2026-01-13T00:36:00.000Z",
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
    createdAt: "2026-01-13T00:37:00.000Z",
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
    createdAt: "2026-01-13T00:39:00.000Z",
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

const seedReadyPreflight = ({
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
    createdAt: "2026-01-13T00:41:00.000Z",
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
    createdAt: "2026-01-13T00:42:00.000Z",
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
    createdAt: "2026-01-13T00:48:00.000Z",
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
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

test("customer send execution request statuses stay second-authorization gate values", () => {
  assert.deepEqual(
    Object.values(customerSendExecutionRequestStatuses).sort(),
    [
      "blocked_before_customer_send_execution",
      "cancelled_before_customer_send_execution",
      "pending_second_send_authorization",
      "returned_for_customer_send_preflight",
    ],
  );
});

test("customer send execution requests are tenant-scoped and hidden across merchants", () => {
  const alpha = seedReadyPreflight();
  const beta = seedReadyPreflight({
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  createExecutionRequest({
    store: alpha.store,
    session: alpha.session,
    preflight: alpha.preflight,
  });
  createExecutionRequest({
    store: beta.store,
    session: beta.session,
    preflight: beta.preflight,
  });

  alpha.store.customer_send_execution_requests.push(
    ...beta.store.customer_send_execution_requests,
  );
  const betaSession = login({
    store: alpha.store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const alphaRows = readTenantCustomerSendExecutionRequests({
    context: alpha.session,
    store: alpha.store,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(alpha.store),
  }).requests;
  const betaRows = readTenantCustomerSendExecutionRequests({
    context: betaSession,
    store: alpha.store,
    preflightCreatedAt: PREFLIGHT_TIME,
    confirmationCreatedAt: CONFIRMATION_TIME,
    handoffCreatedAt: HANDOFF_TIME,
    snapshotCreatedAt: SNAPSHOT_TIME,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(alpha.store),
  }).requests;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.match(alphaRows[0].customer_send_execution_request_id, /tenant_alpha/);
  assert.match(betaRows[0].customer_send_execution_request_id, /tenant_beta/);
});

test("missing permissions block creating and reading customer send execution requests", () => {
  const { store, session, preflight } = seedReadyPreflight();

  store.roles.push({
    id: "role_alpha_without_customer_send_execution_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Execution Requests",
    permissions: [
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
    id: "user_alpha_without_customer_send_execution_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Execution Requests",
    email: "alpha-without-customer-send-execution-requests@example.test",
    phone: "",
    role_ids: ["role_alpha_without_customer_send_execution_requests"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noRequestSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_customer_send_execution_requests",
    roleIds: ["role_alpha_without_customer_send_execution_requests"],
  });

  assert.throws(
    () =>
      createExecutionRequest({
        store,
        session: noRequestSession,
        preflight,
      }),
    /missing permission: customer_send_execution_requests:write/,
  );
  assert.throws(
    () =>
      readTenantCustomerSendExecutionRequests({
        context: noRequestSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: customer_send_execution_requests:read/,
  );
  assert.equal(store.customer_send_execution_requests.length, 0);
});

test("only ready Phase 2.40 preflight can create pending second authorization", () => {
  const { store, session, preflight } = seedReadyPreflight();
  const result = createExecutionRequest({ store, session, preflight });

  assert.equal(
    preflight.preflight_status,
    customerSendExecutionPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION,
  );
  assert.equal(
    result.request.request_status,
    customerSendExecutionRequestStatuses.PENDING_SECOND_SEND_AUTHORIZATION,
  );
  assert.equal(result.request.second_authorization_required, true);
  assert.equal(result.request.execution_lock.locked, true);
  assert.equal(result.request.send_lock.locked, true);
  assert.equal(result.request.sendable_now, false);
  assert.equal(result.request.deliverable_now, false);
  assert.equal(result.request.executable_now, false);
});

test("waiting incomplete and blocked preflights cannot create pending authorization", () => {
  const cases = [
    {
      label: "waiting",
      seed: () => {
        const seeded = seedReadyPreflight();
        seeded.store.customer_send_handoff_confirmations.splice(0);
        return {
          ...seeded,
          preflight: readPreflight({
            store: seeded.store,
            session: seeded.session,
          }),
        };
      },
      expectedStatus:
        customerSendExecutionPreflightStatuses
          .WAITING_FOR_FINAL_CUSTOMER_SEND_REVIEW,
      fallbackStatus:
        customerSendExecutionRequestStatuses
          .RETURNED_FOR_CUSTOMER_SEND_PREFLIGHT,
    },
    {
      label: "incomplete",
      seed: () => {
        const store = createMockDataStore();
        const session = login({
          store,
          tenantId: "tenant_alpha",
          userId: "user_alpha_admin",
          roleIds: ["role_alpha_admin"],
        });
        return { store, session, preflight: readPreflight({ store, session }) };
      },
      expectedStatus:
        customerSendExecutionPreflightStatuses
          .INCOMPLETE_CUSTOMER_SEND_PREFLIGHT,
      fallbackStatus:
        customerSendExecutionRequestStatuses
          .CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION,
    },
    {
      label: "blocked",
      seed: () => {
        const seeded = seedReadyPreflight();
        seeded.store.customer_send_handoff_confirmations.splice(0);
        const overview = readTenantCustomerSendHandoffOverview({
          context: seeded.session,
          store: seeded.store,
          createdAt: HANDOFF_TIME,
          snapshotCreatedAt: SNAPSHOT_TIME,
          packageCreatedAt: PRESEND_PACKAGE_TIME,
          customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
          overviewCreatedAt: OVERVIEW_TIME,
          audit: auditToStore(seeded.store),
        }).overview;

        recordCustomerSendHandoffConfirmation({
          context: seeded.session,
          store: seeded.store,
          customerSendHandoffOverviewId:
            overview.customer_send_handoff_overview_id,
          decision:
            customerSendHandoffConfirmationDecisions
              .BLOCK_CUSTOMER_SEND_HANDOFF,
          confirmationReason: "Blocked before execution.",
          riskAcknowledged: false,
          handoffLockAcknowledged: true,
          sendLockAcknowledged: true,
          createdAt: CONFIRMATION_TIME,
          handoffCreatedAt: HANDOFF_TIME,
          snapshotCreatedAt: SNAPSHOT_TIME,
          packageCreatedAt: PRESEND_PACKAGE_TIME,
          customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
          overviewCreatedAt: OVERVIEW_TIME,
          audit: auditToStore(seeded.store),
        });

        return {
          ...seeded,
          preflight: readPreflight({
            store: seeded.store,
            session: seeded.session,
          }),
        };
      },
      expectedStatus:
        customerSendExecutionPreflightStatuses
          .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION,
      fallbackStatus:
        customerSendExecutionRequestStatuses
          .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION,
    },
  ];

  for (const item of cases) {
    const { store, session, preflight } = item.seed();

    assert.equal(preflight.preflight_status, item.expectedStatus, item.label);
    assert.throws(
      () => createExecutionRequest({ store, session, preflight }),
      /cannot enter pending second authorization/,
      item.label,
    );

    const fallback = createExecutionRequest({
      store,
      session,
      preflight,
      requestStatus: item.fallbackStatus,
      riskAcknowledged: false,
    }).request;

    assert.equal(fallback.request_status, item.fallbackStatus, item.label);
    assert.equal(fallback.blocking_reasons.length > 0, true, item.label);
    assert.equal(fallback.sendable_now, false, item.label);
  }
});

test("risk execution lock send lock and upstream evidence gaps block pending second authorization", () => {
  const cases = [
    {
      label: "risk",
      overrides: { riskAcknowledged: false },
      reasonKey: "risk_acknowledgement:missing",
    },
    {
      label: "execution lock",
      overrides: { executionLockAcknowledged: false },
      reasonKey: "execution_lock:missing",
    },
    {
      label: "send lock",
      overrides: { sendLockAcknowledged: false },
      reasonKey: "send_lock:missing",
    },
  ];

  for (const item of cases) {
    const { store, session, preflight } = seedReadyPreflight();

    assert.throws(
      () =>
        createExecutionRequest({
          store,
          session,
          preflight,
          ...item.overrides,
        }),
      /cannot enter pending second authorization/,
      item.label,
    );

    const fallback = createExecutionRequest({
      store,
      session,
      preflight,
      requestStatus:
        customerSendExecutionRequestStatuses
          .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION,
      ...item.overrides,
    }).request;

    assert.equal(
      fallback.blocking_reasons.some(
        (reason) => reason.reason_key === item.reasonKey,
      ),
      true,
      item.label,
    );
  }

  const upstreamGap = seedReadyPreflight();
  upstreamGap.store.customer_send_handoff_confirmations.splice(0);
  const gapPreflight = readPreflight({
    store: upstreamGap.store,
    session: upstreamGap.session,
  });

  assert.throws(
    () =>
      createExecutionRequest({
        store: upstreamGap.store,
        session: upstreamGap.session,
        preflight: gapPreflight,
      }),
    /cannot enter pending second authorization/,
  );
});

test("request return block and cancel write only gate placeholders without send delivery queue platform file or AI side effects", () => {
  const { store, session, preflight } = seedReadyPreflight();
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    handoffConfirmations: store.customer_send_handoff_confirmations.length,
    sentReplies: store.sent_replies,
  };
  const records = [
    createExecutionRequest({ store, session, preflight }).request,
  ];

  for (const status of [
    customerSendExecutionRequestStatuses.RETURNED_FOR_CUSTOMER_SEND_PREFLIGHT,
    customerSendExecutionRequestStatuses.BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION,
    customerSendExecutionRequestStatuses.CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION,
  ]) {
    const next = seedReadyPreflight();
    records.push(
      createExecutionRequest({
        store: next.store,
        session: next.session,
        preflight: next.preflight,
        requestStatus: status,
      }).request,
    );
  }

  const request = records[0];
  const json = JSON.stringify(request);

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(
    store.customer_send_handoff_confirmations.length,
    before.handoffConfirmations,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(store.customer_send_execution_requests.length, 1);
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
  assert.equal(request.sendable_now, false);
  assert.equal(request.deliverable_now, false);
  assert.equal(request.executable_now, false);
  assert.doesNotMatch(
    json,
    /generated_at|exported_at|downloaded_at|message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|synced_at|live_at|applied_at|queued_at|started_at|completed_at/,
  );
  for (const record of records) {
    assertNoForbiddenFields(record);
  }
});

test("customer send execution request module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionRequest.js",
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
