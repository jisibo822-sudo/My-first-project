import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
  readTenantReportExportHandoffConfirmations,
  reportExportHandoffConfirmationDecisions,
} from "../src/domain/learningReportExportHandoffConfirmation.js";
import {
  readTenantReportExportHandoffOverview,
  reportExportHandoffOverviewStatuses,
} from "../src/domain/learningReportExportHandoffOverview.js";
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

const OVERVIEW_TIME = "2026-01-06T00:35:00.000Z";

const findById = (records, id) => records.find((record) => record.id === id);

const auditToStore = (store) => (event) => appendAuditEvent(store, event);

const login = ({ store, tenantId, userId, roleIds }) => {
  const tenant = findById(store.tenants, tenantId);
  const user = findById(store.users, userId);
  const roles = roleIds.map((roleId) => findById(store.roles, roleId));

  return createLoginSession({
    tenant,
    user,
    roles,
    session_id: `session_${userId}`,
    audit: auditToStore(store),
  });
};

const createReviewedDraft = ({
  store,
  session,
  conversationId,
  content,
  createdAt,
}) => {
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId,
    content,
    createdAt,
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision: reviewDecisionTypes.EDIT,
    comment: `Feedback for ${content}.`,
    editedContent: `Human-edited content for ${content}`,
    createdAt,
    audit: auditToStore(store),
  });
};

const seedReviewedProposal = ({ store, session, conversationId }) => {
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit one.",
    createdAt: "2026-01-06T00:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    createdAt: "2026-01-06T00:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-06T00:05:00.000Z",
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
    comment: "Approved for later manual review only; still not effective.",
    createdAt: "2026-01-06T00:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-06T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-06T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-06T00:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-06T00:14:00.000Z",
    audit: auditToStore(store),
  });
};

const seedPlan = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  const preview = seedCompleteReportPreview({
    store,
    session,
    conversationId,
  });
  const request = createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future report candidate for human approval only.",
    createdAt: "2026-01-06T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later export plan preview only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-06T00:16:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-06T00:17:00.000Z",
    audit: auditToStore(store),
  }).plans[0];
};

const seedConfirmedPlan = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  decision = reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
}) => {
  const plan = seedPlan({ store, session, conversationId });

  recordReportExportPlanConfirmation({
    context: session,
    store,
    exportPlanId: plan.export_plan_id,
    decision,
    decisionReason: `Human ${decision} reason.`,
    riskAcknowledged:
      decision ===
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    createdAt: "2026-01-06T00:18:00.000Z",
    planGeneratedAt: "2026-01-06T00:17:00.000Z",
    audit: auditToStore(store),
  });
};

const seedExecutionRequest = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  planDecision =
    reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
}) => {
  seedConfirmedPlan({ store, session, conversationId, decision: planDecision });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-06T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];

  return createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future execution request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-06T00:20:00.000Z",
    preflightCreatedAt: "2026-01-06T00:19:00.000Z",
    audit: auditToStore(store),
  }).request;
};

const seedAuthorizedChain = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  authorizationDecision =
    reportExportExecutionAuthorizationDecisions.AUTHORIZE_FOR_FUTURE_EXECUTION,
  riskAcknowledged = true,
  planDecision =
    reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
}) => {
  const request = seedExecutionRequest({
    store,
    session,
    conversationId,
    planDecision,
  });

  recordReportExportExecutionAuthorizationDecision({
    context: session,
    store,
    exportExecutionRequestId: request.export_execution_request_id,
    authorizationDecision,
    authorizationReason: `Human ${authorizationDecision} reason.`,
    riskAcknowledged,
    createdAt: "2026-01-06T00:22:00.000Z",
    preflightCreatedAt: "2026-01-06T00:19:00.000Z",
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

const confirmOverview = ({
  store,
  session,
  overview,
  decision =
    reportExportHandoffConfirmationDecisions
      .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
  merchantSummaryAcknowledged = true,
  riskAcknowledged = true,
  deliveryLockAcknowledged = true,
}) =>
  recordReportExportHandoffConfirmation({
    context: session,
    store,
    exportHandoffOverviewId: overview.export_handoff_overview_id,
    confirmationDecision: decision,
    confirmationReason: `Human ${decision} reason.`,
    merchantSummaryAcknowledged,
    riskAcknowledged,
    deliveryLockAcknowledged,
    createdAt: "2026-01-06T00:36:00.000Z",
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

test("handoff confirmation decisions stay gate-only values", () => {
  assert.deepEqual(
    Object.values(reportExportHandoffConfirmationDecisions).sort(),
    [
      "block_before_delivery",
      "cancel_before_delivery",
      "confirm_for_future_delivery_review",
      "return_for_revision",
    ],
  );
  assert.equal(
    Object.values(reportExportHandoffConfirmationDecisions).some((decision) =>
      [
        "generated",
        "exported",
        "downloaded",
        "sent",
        "delivered",
        "synced",
        "live",
        "applied",
        "queued",
        "running",
        "completed",
      ].includes(decision),
    ),
    false,
  );
});

test("handoff confirmations are tenant-scoped and hidden across tenants", () => {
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
  const alphaOverview = readOverview({ store, session: alphaSession });
  const betaOverview = readOverview({ store, session: betaSession });

  confirmOverview({ store, session: alphaSession, overview: alphaOverview });
  confirmOverview({
    store,
    session: betaSession,
    overview: betaOverview,
    decision: reportExportHandoffConfirmationDecisions.RETURN_FOR_REVISION,
  });

  const alphaRows = readTenantReportExportHandoffConfirmations({
    context: alphaSession,
    store,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;
  const betaRows = readTenantReportExportHandoffConfirmations({
    context: betaSession,
    store,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.equal(alphaRows[0].confirmed_by, "user_alpha_admin");
  assert.equal(betaRows[0].confirmed_by, "user_beta_admin");
  assert.throws(
    () =>
      recordReportExportHandoffConfirmation({
        context: betaSession,
        store,
        exportHandoffOverviewId: alphaOverview.export_handoff_overview_id,
        confirmationDecision:
          reportExportHandoffConfirmationDecisions.BLOCK_BEFORE_DELIVERY,
        confirmationReason: "Cross-tenant write must fail.",
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /report export handoff overview was not found for the current tenant/,
  );
});

test("missing permissions block creating and reading handoff confirmations", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session: adminSession });
  const overview = readOverview({ store, session: adminSession });

  store.roles.push({
    id: "role_alpha_without_handoff_confirmation",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Handoff Confirmation",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.WRITE_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.WRITE_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
      permissions.WRITE_CHANGE_PREVIEWS,
      permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.WRITE_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
      permissions.WRITE_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
      permissions.READ_LEARNING_EVIDENCE_PACKAGES,
      permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
      permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
      permissions.READ_REPORT_EXPORT_REQUESTS,
      permissions.WRITE_REPORT_EXPORT_REQUESTS,
      permissions.READ_REPORT_EXPORT_PLANS,
      permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
      permissions.WRITE_REPORT_EXPORT_PLAN_CONFIRMATIONS,
      permissions.READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES,
      permissions.READ_REPORT_EXPORT_EXECUTION_PREFLIGHTS,
      permissions.READ_REPORT_EXPORT_EXECUTION_REQUESTS,
      permissions.WRITE_REPORT_EXPORT_EXECUTION_REQUESTS,
      permissions.READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
      permissions.WRITE_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
      permissions.READ_REPORT_EXPORT_AUTHORIZATION_EVIDENCE_SNAPSHOTS,
      permissions.READ_REPORT_EXPORT_HANDOFF_OVERVIEWS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_handoff_confirmation",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Handoff Confirmation",
    email: "alpha-without-handoff-confirmation@example.test",
    phone: "",
    role_ids: ["role_alpha_without_handoff_confirmation"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noConfirmationSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_handoff_confirmation",
    roleIds: ["role_alpha_without_handoff_confirmation"],
  });

  assert.throws(
    () =>
      recordReportExportHandoffConfirmation({
        context: noConfirmationSession,
        store,
        exportHandoffOverviewId: overview.export_handoff_overview_id,
        confirmationDecision:
          reportExportHandoffConfirmationDecisions
            .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
        confirmationReason: "Missing permission.",
        merchantSummaryAcknowledged: true,
        riskAcknowledged: true,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_handoff_confirmations:write/,
  );
  assert.throws(
    () =>
      readTenantReportExportHandoffConfirmations({
        context: noConfirmationSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_handoff_confirmations:read/,
  );
  assert.equal(store.report_export_handoff_confirmations.length, 0);
});

test("only ready handoff overview can confirm for future delivery review", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session });
  const overview = readOverview({ store, session });
  const result = confirmOverview({ store, session, overview });

  assert.equal(
    overview.handoff_status,
    reportExportHandoffOverviewStatuses.READY_FOR_INTERNAL_HANDOFF_REVIEW,
  );
  assert.equal(
    result.confirmation.confirmation_decision,
    "confirm_for_future_delivery_review",
  );
  assert.equal(result.confirmation.merchant_summary_acknowledged, true);
  assert.equal(result.confirmation.risk_acknowledged, true);
  assert.equal(result.confirmation.delivery_lock.locked, true);
  assert.equal(result.confirmation.deliverable_now, false);
  assert.equal(result.confirmation.executable_now, false);
});

test("waiting incomplete and blocked handoff overviews cannot confirm but can return block or cancel", () => {
  const cases = [
    {
      label: "waiting",
      seed: ({ store, session }) => seedExecutionRequest({ store, session }),
      allowedDecision:
        reportExportHandoffConfirmationDecisions.RETURN_FOR_REVISION,
      expectedStatus:
        reportExportHandoffOverviewStatuses.WAITING_FOR_FINAL_SNAPSHOT,
    },
    {
      label: "incomplete",
      seed: () => {},
      allowedDecision:
        reportExportHandoffConfirmationDecisions.CANCEL_BEFORE_DELIVERY,
      expectedStatus:
        reportExportHandoffOverviewStatuses.INCOMPLETE_HANDOFF_EVIDENCE,
    },
    {
      label: "blocked",
      seed: ({ store, session }) =>
        seedAuthorizedChain({
          store,
          session,
          authorizationDecision:
            reportExportExecutionAuthorizationDecisions.BLOCK_BEFORE_EXECUTION,
          riskAcknowledged: false,
        }),
      allowedDecision:
        reportExportHandoffConfirmationDecisions.BLOCK_BEFORE_DELIVERY,
      expectedStatus: reportExportHandoffOverviewStatuses.BLOCKED_BY_RISK,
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
    const overview = readOverview({ store, session });

    assert.equal(overview.handoff_status, item.expectedStatus, item.label);
    assert.throws(
      () => confirmOverview({ store, session, overview }),
      /handoff overview cannot be confirmed/,
      item.label,
    );

    const result = confirmOverview({
      store,
      session,
      overview,
      decision: item.allowedDecision,
      merchantSummaryAcknowledged: false,
      riskAcknowledged: false,
    });

    assert.equal(result.confirmation.confirmation_decision, item.allowedDecision);
    assert.equal(
      result.confirmation.blocking_or_return_reasons.length > 0,
      true,
    );
    assert.equal(result.confirmation.deliverable_now, false);
  }
});

test("missing acknowledgements delivery lock or complete chain blocks confirmation", () => {
  const cases = [
    {
      label: "merchant-summary",
      params: { merchantSummaryAcknowledged: false },
      reason: "merchant_summary_acknowledgement:missing",
    },
    {
      label: "risk",
      params: { riskAcknowledged: false },
      reason: "risk_acknowledgement:missing",
    },
    {
      label: "delivery-lock",
      params: { deliveryLockAcknowledged: false },
      reason: "delivery_lock:missing",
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
    const overview = readOverview({ store, session });

    assert.throws(
      () => confirmOverview({ store, session, overview, ...item.params }),
      /handoff overview cannot be confirmed/,
      item.label,
    );

    const blocked = confirmOverview({
      store,
      session,
      overview,
      decision: reportExportHandoffConfirmationDecisions.BLOCK_BEFORE_DELIVERY,
      ...item.params,
    }).confirmation;

    assert.equal(
      blocked.blocking_or_return_reasons.some(
        (reason) => reason.reason_key === item.reason,
      ),
      true,
    );
    assert.equal(blocked.deliverable_now, false);
  }

  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompleteOverview = readOverview({
    store: incompleteStore,
    session: incompleteSession,
  });

  assert.throws(
    () =>
      confirmOverview({
        store: incompleteStore,
        session: incompleteSession,
        overview: incompleteOverview,
      }),
    /handoff overview cannot be confirmed/,
  );
});

test("confirm return block and cancel only write gate records without side effects", () => {
  const decisions = [
    {
      decision:
        reportExportHandoffConfirmationDecisions
          .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
      merchantSummaryAcknowledged: true,
      riskAcknowledged: true,
    },
    {
      decision: reportExportHandoffConfirmationDecisions.RETURN_FOR_REVISION,
      merchantSummaryAcknowledged: false,
      riskAcknowledged: false,
    },
    {
      decision: reportExportHandoffConfirmationDecisions.BLOCK_BEFORE_DELIVERY,
      merchantSummaryAcknowledged: false,
      riskAcknowledged: false,
    },
    {
      decision: reportExportHandoffConfirmationDecisions.CANCEL_BEFORE_DELIVERY,
      merchantSummaryAcknowledged: false,
      riskAcknowledged: false,
    },
  ];

  for (const item of decisions) {
    const store = createMockDataStore();
    const session = login({
      store,
      tenantId: "tenant_alpha",
      userId: "user_alpha_admin",
      roleIds: ["role_alpha_admin"],
    });

    seedAuthorizedChain({ store, session });
    const overview = readOverview({ store, session });
    const before = {
      messages: store.messages.length,
      knowledge: JSON.stringify(store.knowledge_items),
      tenantConfigs: JSON.stringify(store.tenant_configs),
      reportRequests: store.report_export_requests.length,
      reportPlans: store.report_export_plans.length,
      executionRequests: store.report_export_execution_requests.length,
      authorizations: store.report_export_execution_authorizations.length,
      sentReplies: store.sent_replies,
    };

    const result = confirmOverview({
      store,
      session,
      overview,
      decision: item.decision,
      merchantSummaryAcknowledged: item.merchantSummaryAcknowledged,
      riskAcknowledged: item.riskAcknowledged,
    });
    const [confirmation] = readTenantReportExportHandoffConfirmations({
      context: session,
      store,
      overviewCreatedAt: OVERVIEW_TIME,
      audit: auditToStore(store),
    }).confirmations;
    const confirmationJson = JSON.stringify(confirmation);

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
    assert.equal(store.sent_replies, before.sentReplies);
    assert.equal(store.report_export_handoff_confirmations.length, 1);
    assert.equal(result.confirmation.real_file_created, false);
    assert.equal(result.confirmation.disk_report_written, false);
    assert.equal(result.confirmation.export_job_created, false);
    assert.equal(result.confirmation.queue_record_created, false);
    assert.equal(result.confirmation.worker_started, false);
    assert.equal(result.confirmation.platform_write_performed, false);
    assert.equal(result.confirmation.real_model_network_called, false);
    assert.equal(result.confirmation.real_training_started, false);
    assert.equal(result.confirmation.vector_store_written, false);
    assert.equal(result.confirmation.external_hooks_called, false);
    assert.equal(confirmation.deliverable_now, false);
    assert.equal(confirmation.executable_now, false);
    assert.equal(confirmation.file_generation_started, false);
    assert.doesNotMatch(
      confirmationJson,
      /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path|job_id/,
    );
    assertNoForbiddenFields(confirmation);
  }
});

test("handoff confirmations do not expose effective timestamp fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session });
  const overview = readOverview({ store, session });
  const confirmation = confirmOverview({ store, session, overview }).confirmation;

  assertNoForbiddenFields(confirmation);
});

test("handoff confirmation module has no real AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/learningReportExportHandoffConfirmation.js",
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
