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
  customerSendRequestStatuses,
  readTenantCustomerSendRequests,
} from "../src/domain/customerSendRequest.js";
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
const METHOD_PACKAGE_TIME = "2026-01-10T00:38:00.000Z";
const PRESEND_PACKAGE_TIME = "2026-01-10T00:40:00.000Z";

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

const seedReadyPreSendEvidencePackage = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  seedAuthorizedChain({ store, session, conversationId });
  const overview = readOverview({ store, session });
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
    createdAt: "2026-01-10T00:36:00.000Z",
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
    createdAt: "2026-01-10T00:37:00.000Z",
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
    createdAt: "2026-01-10T00:39:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

  return readPreSendEvidencePackage({ store, session });
};

const readPreSendEvidencePackage = ({ store, session }) =>
  readTenantPreSendReviewEvidencePackages({
    context: session,
    store,
    createdAt: PRESEND_PACKAGE_TIME,
    packageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];

const createPendingRequest = ({
  store,
  session,
  preSendEvidencePackage,
  requestStatus =
    customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION,
  recipientReviewed = true,
  messagePreviewReviewed = true,
  riskAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  createCustomerSendRequest({
    context: session,
    store,
    preSendReviewEvidencePackageId:
      preSendEvidencePackage.pre_send_review_evidence_package_id,
    requestStatus,
    requestReason: `Human ${requestStatus} placeholder reason.`,
    recipientReviewed,
    messagePreviewReviewed,
    riskAcknowledged,
    sendLockAcknowledged,
    createdAt: "2026-01-10T00:41:00.000Z",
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

test("customer send request statuses stay final-authorization gate values", () => {
  assert.deepEqual(
    Object.values(customerSendRequestStatuses).sort(),
    [
      "blocked_before_customer_send",
      "cancelled_before_customer_send",
      "pending_final_send_authorization",
      "returned_for_presend_evidence",
    ],
  );
});

test("customer send requests are tenant-scoped and hidden across merchants", () => {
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
  const alphaPackage = seedReadyPreSendEvidencePackage({
    store,
    session: alphaSession,
  });
  const betaPackage = seedReadyPreSendEvidencePackage({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  createPendingRequest({
    store,
    session: alphaSession,
    preSendEvidencePackage: alphaPackage,
  });
  createPendingRequest({
    store,
    session: betaSession,
    preSendEvidencePackage: betaPackage,
  });

  const alphaRows = readTenantCustomerSendRequests({
    context: alphaSession,
    store,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).requests;
  const betaRows = readTenantCustomerSendRequests({
    context: betaSession,
    store,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).requests;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.match(alphaRows[0].customer_send_request_id, /tenant_alpha/);
  assert.match(betaRows[0].customer_send_request_id, /tenant_beta/);
});

test("missing permissions block creating and reading customer send requests", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const preSendEvidencePackage = seedReadyPreSendEvidencePackage({
    store,
    session: adminSession,
  });

  store.roles.push({
    id: "role_alpha_without_customer_send_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Requests",
    permissions: [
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
    id: "user_alpha_without_customer_send_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Requests",
    email: "alpha-without-customer-send-requests@example.test",
    phone: "",
    role_ids: ["role_alpha_without_customer_send_requests"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noRequestSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_customer_send_requests",
    roleIds: ["role_alpha_without_customer_send_requests"],
  });

  assert.throws(
    () =>
      createPendingRequest({
        store,
        session: noRequestSession,
        preSendEvidencePackage,
      }),
    /missing permission: customer_send_requests:write/,
  );
  assert.throws(
    () =>
      readTenantCustomerSendRequests({
        context: noRequestSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: customer_send_requests:read/,
  );
  assert.equal(store.customer_send_requests.length, 0);
});

test("only ready pre-send evidence can create pending final send authorization", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const preSendEvidencePackage = seedReadyPreSendEvidencePackage({
    store,
    session,
  });
  const result = createPendingRequest({
    store,
    session,
    preSendEvidencePackage,
  });

  assert.equal(
    preSendEvidencePackage.package_status,
    preSendReviewEvidencePackageStatuses
      .READY_FOR_INTERNAL_PRESEND_REVIEW,
  );
  assert.equal(
    result.request.request_status,
    customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION,
  );
  assert.equal(result.request.send_lock.locked, true);
  assert.equal(result.request.sendable_now, false);
  assert.equal(result.request.deliverable_now, false);
  assert.equal(result.request.executable_now, false);
});

test("waiting incomplete and blocked pre-send evidence cannot create pending authorization", () => {
  const cases = [
    {
      label: "waiting",
      seed: ({ store, session }) => {
        seedAuthorizedChain({ store, session });
        const overview = readOverview({ store, session });
        const handoffConfirmation = recordReportExportHandoffConfirmation({
          context: session,
          store,
          exportHandoffOverviewId: overview.export_handoff_overview_id,
          confirmationDecision:
            reportExportHandoffConfirmationDecisions
              .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
          confirmationReason: "Future handoff only.",
          merchantSummaryAcknowledged: true,
          riskAcknowledged: true,
          createdAt: "2026-01-10T00:36:00.000Z",
          overviewCreatedAt: OVERVIEW_TIME,
          audit: auditToStore(store),
        }).confirmation;

        recordCustomerDeliveryMethodConfirmation({
          context: session,
          store,
          exportHandoffConfirmationId:
            handoffConfirmation.export_handoff_confirmation_id,
          deliveryMethodStatus:
            customerDeliveryMethodStatuses
              .METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
          deliveryMethodType:
            customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
          confirmationReason: "Future method only.",
          customerContactReviewed: true,
          deliveryInstructionsReviewed: true,
          createdAt: "2026-01-10T00:37:00.000Z",
          overviewCreatedAt: OVERVIEW_TIME,
          audit: auditToStore(store),
        });
      },
      expectedStatus:
        preSendReviewEvidencePackageStatuses
          .WAITING_FOR_PRESEND_CONFIRMATION,
      fallbackStatus:
        customerSendRequestStatuses.RETURNED_FOR_PRESEND_EVIDENCE,
    },
    {
      label: "incomplete",
      seed: () => {},
      expectedStatus:
        preSendReviewEvidencePackageStatuses.INCOMPLETE_PRESEND_EVIDENCE,
      fallbackStatus:
        customerSendRequestStatuses.CANCELLED_BEFORE_CUSTOMER_SEND,
    },
    {
      label: "blocked",
      seed: ({ store, session }) => {
        const packageRecord = seedReadyPreSendEvidencePackage({
          store,
          session,
        });

        store.pre_send_review_confirmations.splice(0);
        recordPreSendReviewConfirmation({
          context: session,
          store,
          customerDeliveryMethodEvidencePackageId:
            packageRecord.customer_delivery_method_evidence_package_id,
          decision: preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
          reason: "Blocked before pre-send.",
          riskAcknowledged: true,
          lockAcknowledged: true,
          createdAt: "2026-01-10T00:39:00.000Z",
          overviewCreatedAt: OVERVIEW_TIME,
          audit: auditToStore(store),
        });
      },
      expectedStatus:
        preSendReviewEvidencePackageStatuses.BLOCKED_BY_PRESEND_RISK,
      fallbackStatus:
        customerSendRequestStatuses.BLOCKED_BEFORE_CUSTOMER_SEND,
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

    item.seed({ store, session });
    const preSendEvidencePackage = readPreSendEvidencePackage({
      store,
      session,
    });

    assert.equal(preSendEvidencePackage.package_status, item.expectedStatus);
    assert.throws(
      () =>
        createPendingRequest({
          store,
          session,
          preSendEvidencePackage,
        }),
      /cannot enter pending final authorization/,
      item.label,
    );

    const result = createPendingRequest({
      store,
      session,
      preSendEvidencePackage,
      requestStatus: item.fallbackStatus,
    });

    assert.equal(result.request.request_status, item.fallbackStatus);
    assert.equal(result.request.blocking_reasons.length > 0, true);
    assert.equal(result.request.sendable_now, false);
  }
});

test("risk recipient preview lock and upstream gaps block pending authorization", () => {
  const cases = [
    {
      label: "risk",
      overrides: { riskAcknowledged: false },
      reasonKey: "risk_acknowledgement:missing",
    },
    {
      label: "recipient",
      overrides: { recipientReviewed: false },
      reasonKey: "recipient_review:missing",
    },
    {
      label: "preview",
      overrides: { messagePreviewReviewed: false },
      reasonKey: "message_preview_review:missing",
    },
    {
      label: "lock",
      overrides: { sendLockAcknowledged: false },
      reasonKey: "send_lock:missing",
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
    const preSendEvidencePackage = seedReadyPreSendEvidencePackage({
      store,
      session,
    });

    assert.throws(
      () =>
        createPendingRequest({
          store,
          session,
          preSendEvidencePackage,
          ...item.overrides,
        }),
      /cannot enter pending final authorization/,
      item.label,
    );

    const fallback = createPendingRequest({
      store,
      session,
      preSendEvidencePackage,
      requestStatus:
        customerSendRequestStatuses.BLOCKED_BEFORE_CUSTOMER_SEND,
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
});

test("customer send requests only write gate placeholders without customer-send side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const preSendEvidencePackage = seedReadyPreSendEvidencePackage({
    store,
    session,
  });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    preSendConfirmations: store.pre_send_review_confirmations.length,
    methodConfirmations: store.customer_delivery_method_confirmations.length,
  };

  const { request } = createPendingRequest({
    store,
    session,
    preSendEvidencePackage,
  });
  const json = JSON.stringify(request);

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(
    store.pre_send_review_confirmations.length,
    before.preSendConfirmations,
  );
  assert.equal(
    store.customer_delivery_method_confirmations.length,
    before.methodConfirmations,
  );
  assert.equal(store.customer_send_requests.length, 1);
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
    /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|synced_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(request);
});

test("customer send request module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync("src/domain/customerSendRequest.js", "utf8");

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
