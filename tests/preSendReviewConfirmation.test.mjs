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
import {
  preSendReviewConfirmationDecisions,
  preSendReviewConfirmationStatuses,
  readTenantPreSendReviewConfirmations,
  recordPreSendReviewConfirmation,
} from "../src/domain/preSendReviewConfirmation.js";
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

const OVERVIEW_TIME = "2026-01-09T00:35:00.000Z";
const PACKAGE_TIME = "2026-01-09T00:38:00.000Z";
const CONFIRMATION_TIME = "2026-01-09T00:39:00.000Z";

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
    createdAt: "2026-01-09T00:00:00.000Z",
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited ${content}`,
    createdAt: "2026-01-09T00:01:00.000Z",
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
    createdAt: "2026-01-09T00:05:00.000Z",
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
    createdAt: "2026-01-09T00:10:00.000Z",
    audit: auditToStore(store),
  });
  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-09T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [applyRequest] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-09T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: applyRequest.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for later only.",
    riskAcknowledged: true,
    createdAt: "2026-01-09T00:13:00.000Z",
    audit: auditToStore(store),
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-09T00:14:00.000Z",
    audit: auditToStore(store),
  });
  const request = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future candidate only.",
    createdAt: "2026-01-09T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-09T00:16:00.000Z",
    audit: auditToStore(store),
  });
  const plan = readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-09T00:17:00.000Z",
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
    createdAt: "2026-01-09T00:18:00.000Z",
    planGeneratedAt: "2026-01-09T00:17:00.000Z",
    audit: auditToStore(store),
  });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-09T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];
  const executionRequest = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-09T00:20:00.000Z",
    preflightCreatedAt: "2026-01-09T00:19:00.000Z",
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
    createdAt: "2026-01-09T00:22:00.000Z",
    preflightCreatedAt: "2026-01-09T00:19:00.000Z",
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
    createdAt: "2026-01-09T00:36:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const recordMethodConfirmation = ({
  store,
  session,
  handoffConfirmation,
  deliveryMethodStatus =
    customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
}) =>
  recordCustomerDeliveryMethodConfirmation({
    context: session,
    store,
    exportHandoffConfirmationId:
      handoffConfirmation.export_handoff_confirmation_id,
    deliveryMethodStatus,
    deliveryMethodType: customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
    confirmationReason: `Human ${deliveryMethodStatus} reason.`,
    customerContactReviewed:
      deliveryMethodStatus ===
      customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
    deliveryInstructionsReviewed:
      deliveryMethodStatus ===
      customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
    createdAt: "2026-01-09T00:37:00.000Z",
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

const seedReadyPackage = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  seedAuthorizedChain({ store, session, conversationId });
  recordMethodConfirmation({
    store,
    session,
    handoffConfirmation: recordHandoffConfirmation({ store, session }),
  });

  return readPackage({ store, session });
};

const recordConfirmation = ({
  store,
  session,
  evidencePackage,
  decision =
    preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW,
  riskAcknowledged = true,
  lockAcknowledged = true,
}) =>
  recordPreSendReviewConfirmation({
    context: session,
    store,
    customerDeliveryMethodEvidencePackageId:
      evidencePackage.customer_delivery_method_evidence_package_id,
    decision,
    reason: `Human ${decision} reason.`,
    riskAcknowledged,
    lockAcknowledged,
    createdAt: CONFIRMATION_TIME,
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

test("pre-send review confirmation decisions and statuses stay gate-only", () => {
  assert.deepEqual(
    Object.values(preSendReviewConfirmationDecisions).sort(),
    [
      "block_presend_review",
      "cancel_presend_review",
      "confirm_for_future_presend_review",
      "return_for_missing_evidence",
    ],
  );
  assert.deepEqual(
    Object.values(preSendReviewConfirmationStatuses).sort(),
    [
      "blocked_for_presend_review",
      "cancelled_for_presend_review",
      "confirmed_for_future_presend_review",
      "returned_for_missing_evidence",
    ],
  );
});

test("pre-send review confirmations are tenant-scoped and hidden across tenants", () => {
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
  const alphaPackage = seedReadyPackage({ store, session: alphaSession });
  const betaPackage = seedReadyPackage({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  recordConfirmation({ store, session: alphaSession, evidencePackage: alphaPackage });
  recordConfirmation({ store, session: betaSession, evidencePackage: betaPackage });

  const alphaRows = readTenantPreSendReviewConfirmations({
    context: alphaSession,
    store,
    packageCreatedAt: PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;
  const betaRows = readTenantPreSendReviewConfirmations({
    context: betaSession,
    store,
    packageCreatedAt: PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.throws(
    () =>
      recordPreSendReviewConfirmation({
        context: betaSession,
        store,
        customerDeliveryMethodEvidencePackageId:
          alphaPackage.customer_delivery_method_evidence_package_id,
        decision:
          preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
        reason: "Cross tenant package must not be visible.",
        riskAcknowledged: true,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /evidence package was not found for the current tenant/,
  );
});

test("missing permissions block creating and reading pre-send review confirmations", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const evidencePackage = seedReadyPackage({ store, session: adminSession });

  store.roles.push({
    id: "role_alpha_without_presend_confirmation",
    tenant_id: "tenant_alpha",
    name: "Alpha Without PreSend Confirmation",
    permissions: [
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
    id: "user_alpha_without_presend_confirmation",
    tenant_id: "tenant_alpha",
    name: "Alpha Without PreSend Confirmation",
    email: "alpha-without-presend-confirmation@example.test",
    phone: "",
    role_ids: ["role_alpha_without_presend_confirmation"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noConfirmationSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_presend_confirmation",
    roleIds: ["role_alpha_without_presend_confirmation"],
  });

  assert.throws(
    () =>
      recordPreSendReviewConfirmation({
        context: noConfirmationSession,
        store,
        customerDeliveryMethodEvidencePackageId:
          evidencePackage.customer_delivery_method_evidence_package_id,
        decision:
          preSendReviewConfirmationDecisions
            .CONFIRM_FOR_FUTURE_PRESEND_REVIEW,
        reason: "Missing write permission.",
        riskAcknowledged: true,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /missing permission: pre_send_review_confirmations:write/,
  );
  assert.throws(
    () =>
      readTenantPreSendReviewConfirmations({
        context: noConfirmationSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: pre_send_review_confirmations:read/,
  );
  assert.equal(store.pre_send_review_confirmations.length, 0);
});

test("only ready evidence packages can confirm future pre-send review", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const evidencePackage = seedReadyPackage({ store, session });
  const result = recordConfirmation({ store, session, evidencePackage });

  assert.equal(
    evidencePackage.package_status,
    customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW,
  );
  assert.equal(
    result.confirmation.status,
    preSendReviewConfirmationStatuses
      .CONFIRMED_FOR_FUTURE_PRESEND_REVIEW,
  );
  assert.equal(result.confirmation.lock_state.locked, true);
  assert.equal(result.confirmation.blocking_reasons.length, 0);
  assert.equal(result.confirmation.sendable_now, false);
  assert.equal(result.confirmation.deliverable_now, false);
  assert.equal(result.confirmation.executable_now, false);
  assert.equal(result.customer_delivery_task_created, false);
});

test("waiting incomplete and blocked evidence packages cannot confirm but can return block or cancel", () => {
  const packageFactories = [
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
        seedAuthorizedChain({ store, session });
        recordHandoffConfirmation({ store, session });
        return { store, session, evidencePackage: readPackage({ store, session }) };
      },
      status:
        customerDeliveryMethodEvidencePackageStatuses
          .WAITING_FOR_DELIVERY_METHOD,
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
        return { store, session, evidencePackage: readPackage({ store, session }) };
      },
      status:
        customerDeliveryMethodEvidencePackageStatuses.INCOMPLETE_EVIDENCE,
    },
    {
      label: "blocked",
      create: () => {
        const store = createMockDataStore();
        const session = login({
          store,
          tenantId: "tenant_alpha",
          userId: "user_alpha_admin",
          roleIds: ["role_alpha_admin"],
        });
        seedAuthorizedChain({ store, session });
        const handoff = recordHandoffConfirmation({
          store,
          session,
          decision:
            reportExportHandoffConfirmationDecisions.RETURN_FOR_REVISION,
          riskAcknowledged: false,
        });
        recordMethodConfirmation({
          store,
          session,
          handoffConfirmation: handoff,
          deliveryMethodStatus:
            customerDeliveryMethodStatuses
              .WAITING_FOR_CUSTOMER_METHOD_REVIEW,
        });
        return { store, session, evidencePackage: readPackage({ store, session }) };
      },
      status: customerDeliveryMethodEvidencePackageStatuses.BLOCKED_BY_RISK,
    },
  ];

  for (const item of packageFactories) {
    const { store, session, evidencePackage } = item.create();

    assert.equal(evidencePackage.package_status, item.status, item.label);
    assert.throws(
      () => recordConfirmation({ store, session, evidencePackage }),
      /pre-send review cannot be confirmed/,
      item.label,
    );

    for (const decision of [
      preSendReviewConfirmationDecisions.RETURN_FOR_MISSING_EVIDENCE,
      preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
      preSendReviewConfirmationDecisions.CANCEL_PRESEND_REVIEW,
    ]) {
      const result = recordConfirmation({
        store,
        session,
        evidencePackage,
        decision,
      }).confirmation;

      assert.notEqual(
        result.status,
        preSendReviewConfirmationStatuses
          .CONFIRMED_FOR_FUTURE_PRESEND_REVIEW,
      );
      assert.equal(result.blocking_reasons.length > 0, true);
      assert.equal(result.sendable_now, false);
    }
  }
});

test("missing risk acknowledgement lock or evidence chain gap blocks confirm", () => {
  const readyCases = [
    {
      label: "risk",
      params: { riskAcknowledged: false },
      reason: "risk_acknowledgement:missing",
    },
    {
      label: "lock",
      params: { lockAcknowledged: false },
      reason: "pre_send_review_lock:missing",
    },
  ];

  for (const item of readyCases) {
    const store = createMockDataStore();
    const session = login({
      store,
      tenantId: "tenant_alpha",
      userId: "user_alpha_admin",
      roleIds: ["role_alpha_admin"],
    });
    const evidencePackage = seedReadyPackage({ store, session });

    assert.throws(
      () =>
        recordConfirmation({
          store,
          session,
          evidencePackage,
          ...item.params,
        }),
      /pre-send review cannot be confirmed/,
      item.label,
    );

    const blocked = recordConfirmation({
      store,
      session,
      evidencePackage,
      decision: preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
      ...item.params,
    }).confirmation;

    assert.equal(
      blocked.blocking_reasons.some(
        (reason) => reason.reason_key === item.reason,
      ),
      true,
    );
  }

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

  assert.throws(
    () =>
      recordConfirmation({
        store: incompleteStore,
        session: incompleteSession,
        evidencePackage: incompletePackage,
      }),
    /pre-send review cannot be confirmed/,
  );
});

test("pre-send review decisions only write gate records without send delivery platform file queue or AI side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const evidencePackage = seedReadyPackage({ store, session });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    reportRequests: store.report_export_requests.length,
    reportPlans: store.report_export_plans.length,
    executionRequests: store.report_export_execution_requests.length,
    authorizations: store.report_export_execution_authorizations.length,
    methodConfirmations: store.customer_delivery_method_confirmations.length,
  };

  for (const decision of Object.values(preSendReviewConfirmationDecisions)) {
    recordConfirmation({
      store,
      session,
      evidencePackage,
      decision,
    });
  }

  const rows = readTenantPreSendReviewConfirmations({
    context: session,
    store,
    packageCreatedAt: PACKAGE_TIME,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;
  const json = JSON.stringify(rows);

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.report_export_requests.length, before.reportRequests);
  assert.equal(store.report_export_plans.length, before.reportPlans);
  assert.equal(
    store.report_export_execution_requests.length,
    before.executionRequests,
  );
  assert.equal(
    store.report_export_execution_authorizations.length,
    before.authorizations,
  );
  assert.equal(
    store.customer_delivery_method_confirmations.length,
    before.methodConfirmations,
  );
  assert.equal(store.pre_send_review_confirmations.length, 4);

  for (const row of rows) {
    assert.equal(row.sendable_now, false);
    assert.equal(row.deliverable_now, false);
    assert.equal(row.executable_now, false);
    assert.equal(row.file_generation_started, false);
    assert.equal(row.export_job_created, false);
    assert.equal(row.queue_record_created, false);
    assert.equal(row.worker_started, false);
    assert.equal(row.customer_delivery_task_created, false);
    assert.equal(row.real_file_created, false);
    assert.equal(row.disk_report_written, false);
    assert.equal(row.platform_write_performed, false);
    assert.equal(row.real_model_network_called, false);
    assert.equal(row.real_training_started, false);
    assert.equal(row.vector_store_written, false);
    assert.equal(row.external_hooks_called, false);
    assertNoForbiddenFields(row);
  }

  assert.doesNotMatch(
    json,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path|job_id|attachment_url|customer_link/,
  );
});

test("pre-send review confirmation module has no real AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/preSendReviewConfirmation.js",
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
