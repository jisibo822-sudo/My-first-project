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
  customerSendRequestStatuses,
  createCustomerSendRequest,
} from "../src/domain/customerSendRequest.js";
import {
  customerSendAuthorizationDecisions,
  customerSendAuthorizationStatuses,
  readTenantCustomerSendAuthorizationDecisions,
  recordCustomerSendAuthorizationDecision,
} from "../src/domain/customerSendAuthorizationDecision.js";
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
  const exportRequest = createReportExportRequest({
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
    reportExportRequestId: exportRequest.id,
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
  const methodPackage =
    readTenantCustomerDeliveryMethodEvidencePackages({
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

  return readTenantPreSendReviewEvidencePackages({
    context: session,
    store,
    createdAt: PRESEND_PACKAGE_TIME,
    packageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];
};

const createPendingRequest = ({ store, session, preSendEvidencePackage }) =>
  createCustomerSendRequest({
    context: session,
    store,
    preSendReviewEvidencePackageId:
      preSendEvidencePackage.pre_send_review_evidence_package_id,
    requestReason:
      "Human records a customer send request placeholder only.",
    recipientReviewed: true,
    messagePreviewReviewed: true,
    riskAcknowledged: true,
    createdAt: "2026-01-10T00:41:00.000Z",
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).request;

const recordDecision = ({
  store,
  session,
  request,
  decision =
    customerSendAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND,
  riskAcknowledged = true,
  auditLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendAuthorizationDecision({
    context: session,
    store,
    customerSendRequestId: request.customer_send_request_id,
    decision,
    decisionReason: `Human records ${decision} as a gate only.`,
    riskAcknowledged,
    auditLockAcknowledged,
    sendLockAcknowledged,
    createdAt: "2026-01-10T00:42:00.000Z",
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

const seedPendingRequest = ({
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
  const request = createPendingRequest({
    store,
    session,
    preSendEvidencePackage,
  });

  return { store, session, request };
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

test("customer send authorization decisions stay gate-only values", () => {
  assert.deepEqual(
    Object.values(customerSendAuthorizationDecisions).sort(),
    [
      "authorize_for_future_customer_send",
      "block_customer_send_request",
      "reject_customer_send_request",
      "revoke_customer_send_authorization",
    ],
  );
  assert.deepEqual(
    Object.values(customerSendAuthorizationStatuses).sort(),
    [
      "authorized_for_future_customer_send",
      "blocked_before_customer_send",
      "rejected_before_customer_send",
      "revoked_before_customer_send",
    ],
  );
});

test("customer send authorization decisions are tenant-scoped", () => {
  const alpha = seedPendingRequest();
  const beta = seedPendingRequest({
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  recordDecision({
    store: alpha.store,
    session: alpha.session,
    request: alpha.request,
  });
  recordDecision({
    store: beta.store,
    session: beta.session,
    request: beta.request,
    decision:
      customerSendAuthorizationDecisions.REJECT_CUSTOMER_SEND_REQUEST,
    riskAcknowledged: false,
  });

  const alphaRows = readTenantCustomerSendAuthorizationDecisions({
    context: alpha.session,
    store: alpha.store,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(alpha.store),
  }).authorization_decisions;
  const betaRows = readTenantCustomerSendAuthorizationDecisions({
    context: beta.session,
    store: beta.store,
    packageCreatedAt: PRESEND_PACKAGE_TIME,
    customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(beta.store),
  }).authorization_decisions;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.match(
    alphaRows[0].customer_send_authorization_decision_id,
    /tenant_alpha/,
  );
  assert.match(
    betaRows[0].customer_send_authorization_decision_id,
    /tenant_beta/,
  );
  assert.throws(
    () =>
      recordCustomerSendAuthorizationDecision({
        context: beta.session,
        store: alpha.store,
        customerSendRequestId: alpha.request.customer_send_request_id,
        decision:
          customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
        decisionReason: "Cross tenant must fail.",
        packageCreatedAt: PRESEND_PACKAGE_TIME,
        customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(alpha.store),
      }),
    /customer send request was not found for the current tenant/,
  );
});

test("missing permissions block creating and reading authorization decisions", () => {
  const { store, session, request } = seedPendingRequest();

  store.roles.push({
    id: "role_alpha_without_customer_send_authorization_decisions",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Authorization Decisions",
    permissions: [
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
    id: "user_alpha_without_customer_send_authorization_decisions",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Authorization Decisions",
    email: "alpha-without-customer-send-authorization@example.test",
    phone: "",
    role_ids: ["role_alpha_without_customer_send_authorization_decisions"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noDecisionSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_customer_send_authorization_decisions",
    roleIds: ["role_alpha_without_customer_send_authorization_decisions"],
  });

  assert.throws(
    () =>
      recordCustomerSendAuthorizationDecision({
        context: noDecisionSession,
        store,
        customerSendRequestId: request.customer_send_request_id,
        decision:
          customerSendAuthorizationDecisions
            .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND,
        decisionReason: "Missing permission.",
        riskAcknowledged: true,
        packageCreatedAt: PRESEND_PACKAGE_TIME,
        customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /missing permission: customer_send_authorization_decisions:write/,
  );
  assert.throws(
    () =>
      readTenantCustomerSendAuthorizationDecisions({
        context: noDecisionSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: customer_send_authorization_decisions:read/,
  );
  assert.equal(store.customer_send_authorization_decisions.length, 0);
  assert.equal(session.tenant_id, "tenant_alpha");
});

test("only pending final send authorization requests can authorize", () => {
  const { store, session, request } = seedPendingRequest();
  const result = recordDecision({ store, session, request });

  assert.equal(
    request.request_status,
    customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION,
  );
  assert.equal(
    result.authorization_decision.decision,
    "authorize_for_future_customer_send",
  );
  assert.equal(
    result.authorization_decision.authorization_status,
    "authorized_for_future_customer_send",
  );
  assert.equal(result.authorization_decision.audit_lock.locked, true);
  assert.equal(result.authorization_decision.send_lock.locked, true);
  assert.equal(result.authorization_decision.sendable_now, false);
  assert.equal(result.authorization_decision.deliverable_now, false);
  assert.equal(result.authorization_decision.executable_now, false);
});

test("returned blocked and cancelled requests cannot authorize but can reject block or revoke", () => {
  const cases = [
    {
      status: customerSendRequestStatuses.RETURNED_FOR_PRESEND_EVIDENCE,
      decision:
        customerSendAuthorizationDecisions.REJECT_CUSTOMER_SEND_REQUEST,
    },
    {
      status: customerSendRequestStatuses.BLOCKED_BEFORE_CUSTOMER_SEND,
      decision:
        customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
    },
    {
      status: customerSendRequestStatuses.CANCELLED_BEFORE_CUSTOMER_SEND,
      decision:
        customerSendAuthorizationDecisions
          .REVOKE_CUSTOMER_SEND_AUTHORIZATION,
    },
  ];

  for (const item of cases) {
    const { store, session, request } = seedPendingRequest();
    request.request_status = item.status;

    assert.throws(
      () =>
        recordDecision({
          store,
          session,
          request,
          decision:
            customerSendAuthorizationDecisions
              .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND,
        }),
      /cannot authorize/,
      item.status,
    );

    const result = recordDecision({
      store,
      session,
      request,
      decision: item.decision,
      riskAcknowledged: false,
    });

    assert.equal(result.authorization_decision.decision, item.decision);
    assert.equal(
      result.authorization_decision.blocking_reasons.some((reason) =>
        reason.reason_key.startsWith("customer_send_request_status:"),
      ),
      true,
    );
    assert.equal(result.authorization_decision.sendable_now, false);
  }
});

test("risk audit lock send lock recipient preview and upstream gaps block authorization", () => {
  const cases = [
    {
      label: "risk",
      mutate: () => {},
      options: { riskAcknowledged: false },
      reasonKey: "risk_acknowledgement:missing",
    },
    {
      label: "audit lock",
      mutate: () => {},
      options: { auditLockAcknowledged: false },
      reasonKey: "audit_lock:missing",
    },
    {
      label: "send lock",
      mutate: (request) => {
        request.send_lock = null;
      },
      options: {},
      reasonKey: "send_lock:missing",
    },
    {
      label: "recipient",
      mutate: (request) => {
        request.recipient_reviewed = false;
      },
      options: {},
      reasonKey: "recipient_review:missing",
    },
    {
      label: "message preview",
      mutate: (request) => {
        request.message_preview_reviewed = false;
      },
      options: {},
      reasonKey: "message_preview_review:missing",
    },
    {
      label: "upstream evidence",
      mutate: (_request, store) => {
        store.pre_send_review_confirmations.splice(0);
      },
      options: {},
      reasonKey: "pre_send_evidence_package_status:",
    },
  ];

  for (const item of cases) {
    const { store, session, request } = seedPendingRequest();
    item.mutate(request, store);

    assert.throws(
      () =>
        recordDecision({
          store,
          session,
          request,
          ...item.options,
        }),
      /cannot authorize/,
      item.label,
    );

    const blocked = recordDecision({
      store,
      session,
      request,
      decision:
        customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
      ...item.options,
    }).authorization_decision;

    assert.equal(
      blocked.blocking_reasons.some((reason) =>
        reason.reason_key.startsWith(item.reasonKey),
      ),
      true,
      item.label,
    );
    assert.equal(blocked.sendable_now, false);
  }
});

test("authorize reject block and revoke only write gate records without send side effects", () => {
  const decisions = [
    {
      decision:
        customerSendAuthorizationDecisions
          .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND,
      riskAcknowledged: true,
    },
    {
      decision:
        customerSendAuthorizationDecisions.REJECT_CUSTOMER_SEND_REQUEST,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
      riskAcknowledged: false,
    },
    {
      decision:
        customerSendAuthorizationDecisions
          .REVOKE_CUSTOMER_SEND_AUTHORIZATION,
      riskAcknowledged: false,
    },
  ];

  for (const item of decisions) {
    const { store, session, request } = seedPendingRequest();
    const before = {
      messages: store.messages.length,
      knowledge: JSON.stringify(store.knowledge_items),
      tenantConfigs: JSON.stringify(store.tenant_configs),
      customerSendRequests: store.customer_send_requests.length,
      preSendConfirmations: store.pre_send_review_confirmations.length,
    };

    const result = recordDecision({
      store,
      session,
      request,
      decision: item.decision,
      riskAcknowledged: item.riskAcknowledged,
    });
    const [readModel] = readTenantCustomerSendAuthorizationDecisions({
      context: session,
      store,
      packageCreatedAt: PRESEND_PACKAGE_TIME,
      customerDeliveryPackageCreatedAt: METHOD_PACKAGE_TIME,
      overviewCreatedAt: OVERVIEW_TIME,
      audit: auditToStore(store),
    }).authorization_decisions;
    const decisionJson = JSON.stringify(readModel);

    assert.equal(store.messages.length, before.messages);
    assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
    assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
    assert.equal(store.customer_send_requests.length, before.customerSendRequests);
    assert.equal(
      store.pre_send_review_confirmations.length,
      before.preSendConfirmations,
    );
    assert.equal(store.customer_send_authorization_decisions.length, 1);
    assert.equal(result.authorization_decision.customer_message_sent, false);
    assert.equal(result.authorization_decision.platform_write_performed, false);
    assert.equal(result.authorization_decision.platform_sync_performed, false);
    assert.equal(
      result.authorization_decision.customer_delivery_task_created,
      false,
    );
    assert.equal(result.authorization_decision.customer_attachment_created, false);
    assert.equal(result.authorization_decision.access_link_created, false);
    assert.equal(result.authorization_decision.export_job_created, false);
    assert.equal(result.authorization_decision.queue_record_created, false);
    assert.equal(result.authorization_decision.worker_started, false);
    assert.equal(result.authorization_decision.real_model_network_called, false);
    assert.equal(result.authorization_decision.real_training_started, false);
    assert.equal(result.authorization_decision.vector_store_written, false);
    assert.equal(result.authorization_decision.external_hooks_called, false);
    assert.equal(readModel.sendable_now, false);
    assert.equal(readModel.deliverable_now, false);
    assert.equal(readModel.executable_now, false);
    assert.doesNotMatch(
      decisionJson,
      /message_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|sent_at|delivered_at|synced_at|queued_at|started_at|completed_at/,
    );
    assertNoForbiddenFields(readModel);
  }
});

test("customer send authorization module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendAuthorizationDecision.js",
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
