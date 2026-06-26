import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerDeliveryMethodEvidencePackageStatuses,
  readTenantCustomerDeliveryMethodEvidencePackages,
} from "../src/domain/customerDeliveryMethodEvidencePackage.js";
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

const OVERVIEW_TIME = "2026-01-08T00:35:00.000Z";
const PACKAGE_TIME = "2026-01-08T00:38:00.000Z";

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
    createdAt: "2026-01-08T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-08T00:01:00.000Z",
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
    createdAt: "2026-01-08T00:05:00.000Z",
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
    createdAt: "2026-01-08T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-08T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-08T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-08T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-08T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const request = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-08T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-08T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-08T00:17:00.000Z",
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
    createdAt: "2026-01-08T00:18:00.000Z",
    planGeneratedAt: "2026-01-08T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-08T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-08T00:20:00.000Z",
    preflightCreatedAt: "2026-01-08T00:19:00.000Z",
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
    createdAt: "2026-01-08T00:22:00.000Z",
    preflightCreatedAt: "2026-01-08T00:19:00.000Z",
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
  deliveryLockAcknowledged = true,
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
    deliveryLockAcknowledged,
    createdAt: "2026-01-08T00:36:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const recordMethodConfirmation = ({
  store,
  session,
  handoffConfirmation,
  deliveryMethodStatus =
    customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
  customerContactReviewed = true,
  deliveryInstructionsReviewed = true,
  deliveryLockAcknowledged = true,
}) =>
  recordCustomerDeliveryMethodConfirmation({
    context: session,
    store,
    exportHandoffConfirmationId:
      handoffConfirmation.export_handoff_confirmation_id,
    deliveryMethodStatus,
    deliveryMethodType: customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
    confirmationReason: `Human ${deliveryMethodStatus} reason.`,
    customerContactReviewed,
    deliveryInstructionsReviewed,
    deliveryLockAcknowledged,
    createdAt: "2026-01-08T00:37:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const readPackage = ({ store, session }) =>
  readTenantCustomerDeliveryMethodEvidencePackages({
    context: session,
    store,
    createdAt: PACKAGE_TIME,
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

test("customer delivery method evidence package statuses stay review-only", () => {
  assert.deepEqual(
    Object.values(customerDeliveryMethodEvidencePackageStatuses).sort(),
    [
      "blocked_by_risk",
      "incomplete_evidence",
      "ready_for_presend_review",
      "waiting_for_delivery_method",
    ],
  );
});

test("customer delivery method evidence packages are tenant-scoped", () => {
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

  seedAuthorizedChain({ store, session: alphaSession });
  seedAuthorizedChain({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });
  recordMethodConfirmation({
    store,
    session: alphaSession,
    handoffConfirmation: recordHandoffConfirmation({
      store,
      session: alphaSession,
    }),
  });
  recordMethodConfirmation({
    store,
    session: betaSession,
    handoffConfirmation: recordHandoffConfirmation({
      store,
      session: betaSession,
    }),
  });

  const alphaPackage = readPackage({ store, session: alphaSession });
  const betaPackage = readPackage({ store, session: betaSession });

  assert.equal(alphaPackage.tenant_id, "tenant_alpha");
  assert.equal(betaPackage.tenant_id, "tenant_beta");
  assert.match(
    alphaPackage.customer_delivery_method_confirmation_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPackage.customer_delivery_method_confirmation_id,
    /tenant_beta/,
  );
});

test("missing permission blocks reading customer delivery method evidence packages", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session: adminSession });
  recordMethodConfirmation({
    store,
    session: adminSession,
    handoffConfirmation: recordHandoffConfirmation({
      store,
      session: adminSession,
    }),
  });
  store.roles.push({
    id: "role_alpha_without_method_evidence",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Method Evidence",
    permissions: [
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
    id: "user_alpha_without_method_evidence",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Method Evidence",
    email: "alpha-without-method-evidence@example.test",
    phone: "",
    role_ids: ["role_alpha_without_method_evidence"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noEvidenceSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_method_evidence",
    roleIds: ["role_alpha_without_method_evidence"],
  });

  assert.throws(
    () => readPackage({ store, session: noEvidenceSession }),
    /missing permission: customer_delivery_method_evidence_packages:read/,
  );
});

test("complete method confirmation chain is ready for pre-send review but cannot send deliver or execute", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session });
  recordMethodConfirmation({
    store,
    session,
    handoffConfirmation: recordHandoffConfirmation({ store, session }),
  });
  const evidencePackage = readPackage({ store, session });

  assert.equal(
    evidencePackage.package_status,
    customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW,
  );
  assert.equal(evidencePackage.sendable_now, false);
  assert.equal(evidencePackage.deliverable_now, false);
  assert.equal(evidencePackage.executable_now, false);
  assert.equal(evidencePackage.customer_delivery_task_created, false);
  assert.equal(evidencePackage.evidence_steps.every((step) => step.ready), true);
  assert.equal(
    evidencePackage.pre_send_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing delivery method or upstream chain returns waiting or incomplete without writing substitutes", () => {
  const waitingStore = createMockDataStore();
  const waitingSession = login({
    store: waitingStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store: waitingStore, session: waitingSession });
  recordHandoffConfirmation({ store: waitingStore, session: waitingSession });
  const waitingPackage = readPackage({
    store: waitingStore,
    session: waitingSession,
  });

  assert.equal(
    waitingPackage.package_status,
    customerDeliveryMethodEvidencePackageStatuses.WAITING_FOR_DELIVERY_METHOD,
  );
  assert.deepEqual(waitingStore.customer_delivery_method_confirmations, []);
  assert.equal(
    waitingPackage.missing_steps.includes(
      "customer_delivery_method_confirmation",
    ),
    true,
  );

  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompletePackage = readPackage({
    store: incompleteStore,
    session: incompleteSession,
  });

  assert.equal(
    incompletePackage.package_status,
    customerDeliveryMethodEvidencePackageStatuses.INCOMPLETE_EVIDENCE,
  );
  assert.equal(incompleteStore.report_export_handoff_confirmations.length, 0);
  assert.equal(incompleteStore.customer_delivery_method_confirmations.length, 0);
});

test("return block cancel risk-not-acknowledged and missing locks become blocked risk evidence", () => {
  const cases = [
    {
      label: "return",
      handoffDecision:
        reportExportHandoffConfirmationDecisions.RETURN_FOR_REVISION,
      methodStatus:
        customerDeliveryMethodStatuses.WAITING_FOR_CUSTOMER_METHOD_REVIEW,
      expectedRisk: "handoff_confirmation:return_for_revision",
    },
    {
      label: "block",
      handoffDecision:
        reportExportHandoffConfirmationDecisions.BLOCK_BEFORE_DELIVERY,
      methodStatus:
        customerDeliveryMethodStatuses.BLOCKED_BEFORE_CUSTOMER_DELIVERY,
      expectedRisk: "customer_delivery_method:blocked_before_customer_delivery",
    },
    {
      label: "cancel",
      handoffDecision:
        reportExportHandoffConfirmationDecisions.CANCEL_BEFORE_DELIVERY,
      methodStatus:
        customerDeliveryMethodStatuses.CANCELLED_BEFORE_CUSTOMER_DELIVERY,
      expectedRisk:
        "customer_delivery_method:cancelled_before_customer_delivery",
    },
    {
      label: "method-lock-missing",
      handoffDecision:
        reportExportHandoffConfirmationDecisions
          .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
      methodStatus:
        customerDeliveryMethodStatuses.BLOCKED_BEFORE_CUSTOMER_DELIVERY,
      methodLock: false,
      expectedRisk: "delivery_lock:missing",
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

    seedAuthorizedChain({ store, session });
    const handoffConfirmation = recordHandoffConfirmation({
      store,
      session,
      decision: item.handoffDecision,
      riskAcknowledged:
        item.handoffDecision ===
        reportExportHandoffConfirmationDecisions
          .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
    });
    recordMethodConfirmation({
      store,
      session,
      handoffConfirmation,
      deliveryMethodStatus: item.methodStatus,
      customerContactReviewed: item.methodLock !== false,
      deliveryInstructionsReviewed: item.methodLock !== false,
      deliveryLockAcknowledged: item.methodLock !== false,
    });
    const evidencePackage = readPackage({ store, session });

    assert.equal(
      evidencePackage.package_status,
      customerDeliveryMethodEvidencePackageStatuses.BLOCKED_BY_RISK,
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
});

test("customer delivery method evidence package output has no effective timestamp or action fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session });
  recordMethodConfirmation({
    store,
    session,
    handoffConfirmation: recordHandoffConfirmation({ store, session }),
  });
  const evidencePackage = readPackage({ store, session });
  const json = JSON.stringify(evidencePackage);

  assertNoForbiddenFields(evidencePackage);
  assert.doesNotMatch(
    json,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path|job_id|attachment_url|customer_link/,
  );
});

test("customer delivery method evidence package module has no real AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerDeliveryMethodEvidencePackage.js",
    "utf8",
  );

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sent_replies\.push/);
  assert.doesNotMatch(source, /knowledge_items\.push|speech_samples\.push/);
  assert.doesNotMatch(source, /tenant_configs\.push|model_settings\.push/);
  assert.doesNotMatch(source, /writeFile|createWriteStream|mkdir|PDFDocument/);
  assert.doesNotMatch(source, /setTimeout|setInterval|Worker|queueMicrotask/);
  assert.doesNotMatch(source, /real_training_started:\s*true/);
});
