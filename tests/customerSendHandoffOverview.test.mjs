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
} from "../src/domain/customerSendRequest.js";
import {
  customerSendAuthorizationDecisions,
  recordCustomerSendAuthorizationDecision,
} from "../src/domain/customerSendAuthorizationDecision.js";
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

const OVERVIEW_TIME = "2026-01-10T00:35:00.000Z";
const METHOD_PACKAGE_TIME = "2026-01-10T00:38:00.000Z";
const PRESEND_PACKAGE_TIME = "2026-01-10T00:40:00.000Z";
const SNAPSHOT_TIME = "2026-01-10T00:43:00.000Z";
const HANDOFF_TIME = "2026-01-10T00:44:00.000Z";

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
    requestReason: "Human records a customer send request placeholder only.",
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
    customerSendAuthorizationDecisions.AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND,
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
  }).authorization_decision;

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

  return { store, session, request, preSendEvidencePackage };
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

test("customer send handoff overview statuses stay read-only handoff values", () => {
  assert.deepEqual(
    Object.values(customerSendHandoffOverviewStatuses).sort(),
    [
      "blocked_by_customer_send_risk",
      "incomplete_customer_send_handoff",
      "ready_for_internal_customer_send_handoff",
      "waiting_for_customer_send_snapshot",
    ],
  );
});

test("customer send handoff overview is tenant-scoped and hidden across tenants", () => {
  const alpha = seedPendingRequest();
  const beta = seedPendingRequest({
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    conversationId: "conversation_beta_booking",
  });

  recordDecision({ store: alpha.store, session: alpha.session, request: alpha.request });
  recordDecision({
    store: beta.store,
    session: beta.session,
    request: beta.request,
    decision: customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
    riskAcknowledged: false,
  });

  const alphaOverview = readOverview({ store: alpha.store, session: alpha.session });
  const betaOverview = readOverview({ store: beta.store, session: beta.session });

  assert.equal(alphaOverview.tenant_id, "tenant_alpha");
  assert.equal(betaOverview.tenant_id, "tenant_beta");
  assert.match(alphaOverview.customer_send_handoff_overview_id, /tenant_alpha/);
  assert.match(betaOverview.customer_send_handoff_overview_id, /tenant_beta/);
  assert.equal(
    alphaOverview.handoff_sections
      .flatMap((section) => section.items)
      .every(
        (item) =>
          !item.reference_id || item.reference_id.includes("tenant_alpha"),
      ),
    true,
  );
});

test("missing permission blocks reading customer send handoff overview", () => {
  const { store, session } = seedPendingRequest();

  store.roles.push({
    id: "role_alpha_without_customer_send_handoff_overview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Handoff Overview",
    permissions: [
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
    id: "user_alpha_without_customer_send_handoff_overview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Customer Send Handoff Overview",
    email: "alpha-without-customer-send-handoff@example.test",
    phone: "",
    role_ids: ["role_alpha_without_customer_send_handoff_overview"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noHandoffSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_customer_send_handoff_overview",
    roleIds: ["role_alpha_without_customer_send_handoff_overview"],
  });

  assert.throws(
    () => readOverview({ store, session: noHandoffSession }),
    /missing permission: customer_send_handoff_overviews:read/,
  );
  assert.equal(session.tenant_id, "tenant_alpha");
});

test("complete Phase 2.36 snapshot returns ready handoff but remains non-sendable", () => {
  const { store, session, request } = seedPendingRequest();

  recordDecision({ store, session, request });
  const overview = readOverview({ store, session });

  assert.equal(
    overview.overview_status,
    customerSendHandoffOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF,
  );
  assert.equal(overview.sendable_now, false);
  assert.equal(overview.deliverable_now, false);
  assert.equal(overview.executable_now, false);
  assert.equal(overview.final_send_readiness.audit_lock_ready, true);
  assert.equal(overview.final_send_readiness.send_lock_ready, true);
  assert.equal(
    overview.handoff_sections.every(
      (section) =>
        section.can_trigger_send === false &&
        section.can_trigger_delivery === false &&
        section.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing waiting or incomplete Phase 2.36 snapshot stays read-only without substitutes", () => {
  const waiting = seedPendingRequest();
  const waitingOverview = readOverview({
    store: waiting.store,
    session: waiting.session,
  });

  assert.equal(
    waitingOverview.overview_status,
    customerSendHandoffOverviewStatuses.WAITING_FOR_CUSTOMER_SEND_SNAPSHOT,
  );
  assert.equal(waiting.store.customer_send_authorization_decisions.length, 0);
  assert.equal(waiting.store.customer_send_handoff_overviews.length, 0);
  assert.equal(
    waitingOverview.internal_followup_actions.some((action) =>
      action.action_key.includes("customer_send_authorization_decision"),
    ),
    true,
  );

  const noRequestStore = createMockDataStore();
  const noRequestSession = login({
    store: noRequestStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedReadyPreSendEvidencePackage({
    store: noRequestStore,
    session: noRequestSession,
  });
  const incompleteOverview = readOverview({
    store: noRequestStore,
    session: noRequestSession,
  });

  assert.equal(
    incompleteOverview.overview_status,
    customerSendHandoffOverviewStatuses.INCOMPLETE_CUSTOMER_SEND_HANDOFF,
  );
  assert.equal(noRequestStore.customer_send_requests.length, 0);
  assert.equal(noRequestStore.customer_send_handoff_overviews.length, 0);
  assert.equal(
    incompleteOverview.risk_summary.missing_step_count > 0,
    true,
  );
});

test("blocked snapshot unacknowledged risk and missing locks return blocked risk", () => {
  const cases = [
    {
      label: "blocked-decision",
      decision: customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
      riskAcknowledged: false,
      expectedRisk: "customer_send_authorization:block_customer_send_request",
    },
    {
      label: "risk-not-acknowledged",
      decision: customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
      riskAcknowledged: false,
      expectedRisk: "customer_send_authorization_risk_not_acknowledged",
    },
    {
      label: "audit-lock-missing",
      decision: customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
      riskAcknowledged: false,
      auditLockAcknowledged: false,
      expectedRisk: "customer_send_authorization_audit_lock:missing",
    },
  ];

  for (const item of cases) {
    const { store, session, request } = seedPendingRequest();

    recordDecision({
      store,
      session,
      request,
      decision: item.decision,
      riskAcknowledged: item.riskAcknowledged,
      auditLockAcknowledged: item.auditLockAcknowledged ?? true,
    });
    const overview = readOverview({ store, session });

    assert.equal(
      overview.overview_status,
      customerSendHandoffOverviewStatuses.BLOCKED_BY_CUSTOMER_SEND_RISK,
      item.label,
    );
    assert.equal(
      overview.risk_summary.items.some(
        (risk) => risk.risk_key === item.expectedRisk,
      ),
      true,
      item.label,
    );
  }

  const missingSendLock = seedPendingRequest();
  missingSendLock.request.send_lock = null;
  recordDecision({
    store: missingSendLock.store,
    session: missingSendLock.session,
    request: missingSendLock.request,
    decision: customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
  });
  const missingLockOverview = readOverview({
    store: missingSendLock.store,
    session: missingSendLock.session,
  });

  assert.equal(
    missingLockOverview.risk_summary.items.some(
      (risk) =>
        risk.risk_key === "customer_send_authorization_send_lock:missing",
    ),
    true,
  );
});

test("customer send handoff overview exposes no effective timestamp action or execution id fields", () => {
  const { store, session, request } = seedPendingRequest();

  recordDecision({ store, session, request });
  const before = {
    messages: store.messages.length,
    requests: store.customer_send_requests.length,
    decisions: store.customer_send_authorization_decisions.length,
    overviews: store.customer_send_handoff_overviews.length,
  };
  const overview = readOverview({ store, session });
  const json = JSON.stringify(overview);

  assert.equal(store.messages.length, before.messages);
  assert.equal(store.customer_send_requests.length, before.requests);
  assert.equal(
    store.customer_send_authorization_decisions.length,
    before.decisions,
  );
  assert.equal(store.customer_send_handoff_overviews.length, before.overviews);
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
  assert.doesNotMatch(
    json,
    /message_id|job_id|task_id|queue_id|platform_request_id|sent_at|delivered_at|synced_at|queued_at|started_at|completed_at/,
  );
  assertNoForbiddenFields(overview);
});

test("customer send handoff overview module has no real AI training vector hook file platform send or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendHandoffOverview.js",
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
  assert.equal(customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION, "pending_final_send_authorization");
});
