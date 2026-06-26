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

const OVERVIEW_TIME = "2026-01-05T00:35:00.000Z";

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
    createdAt: "2026-01-05T00:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    createdAt: "2026-01-05T00:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-05T00:05:00.000Z",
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
    createdAt: "2026-01-05T00:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-05T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-05T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-05T00:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-05T00:14:00.000Z",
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
    createdAt: "2026-01-05T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later export plan preview only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-05T00:16:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-05T00:17:00.000Z",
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
    createdAt: "2026-01-05T00:18:00.000Z",
    planGeneratedAt: "2026-01-05T00:17:00.000Z",
    audit: auditToStore(store),
  });
};

const seedExecutionRequest = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  secondAuthorizationRequired = true,
  planDecision =
    reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
}) => {
  seedConfirmedPlan({ store, session, conversationId, decision: planDecision });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-05T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];

  return createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future execution request placeholder only.",
    secondAuthorizationRequired,
    createdAt: "2026-01-05T00:20:00.000Z",
    preflightCreatedAt: "2026-01-05T00:19:00.000Z",
    audit: auditToStore(store),
  }).request;
};

const seedAuthorizedChain = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  secondAuthorizationRequired = true,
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
    secondAuthorizationRequired,
    planDecision,
  });

  recordReportExportExecutionAuthorizationDecision({
    context: session,
    store,
    exportExecutionRequestId: request.export_execution_request_id,
    authorizationDecision,
    authorizationReason: `Human ${authorizationDecision} reason.`,
    riskAcknowledged,
    createdAt: "2026-01-05T00:22:00.000Z",
    preflightCreatedAt: "2026-01-05T00:19:00.000Z",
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

test("handoff overview statuses stay read-only handoff values", () => {
  assert.deepEqual(
    Object.values(reportExportHandoffOverviewStatuses).sort(),
    [
      "blocked_by_risk",
      "incomplete_handoff_evidence",
      "ready_for_internal_handoff_review",
      "waiting_for_final_snapshot",
    ],
  );
  assert.equal(
    Object.values(reportExportHandoffOverviewStatuses).some((status) =>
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
      ].includes(status),
    ),
    false,
  );
});

test("handoff overview is tenant-scoped and hidden across tenants", () => {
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
    authorizationDecision:
      reportExportExecutionAuthorizationDecisions.REJECT_FUTURE_EXECUTION,
    riskAcknowledged: false,
  });

  const alphaOverview = readOverview({ store, session: alphaSession });
  const betaOverview = readOverview({ store, session: betaSession });

  assert.equal(alphaOverview.tenant_id, "tenant_alpha");
  assert.equal(betaOverview.tenant_id, "tenant_beta");
  assert.equal(
    alphaOverview.export_handoff_overview_id.includes("tenant_alpha"),
    true,
  );
  assert.equal(
    betaOverview.export_handoff_overview_id.includes("tenant_beta"),
    true,
  );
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

test("missing handoff overview permission blocks reads", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session: adminSession });
  store.roles.push({
    id: "role_alpha_without_handoff_overview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Handoff Overview",
    permissions: [
      permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
      permissions.READ_REPORT_EXPORT_REQUESTS,
      permissions.READ_REPORT_EXPORT_PLANS,
      permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
      permissions.READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES,
      permissions.READ_REPORT_EXPORT_EXECUTION_PREFLIGHTS,
      permissions.READ_REPORT_EXPORT_EXECUTION_REQUESTS,
      permissions.READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
      permissions.READ_REPORT_EXPORT_AUTHORIZATION_EVIDENCE_SNAPSHOTS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_handoff_overview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Handoff Overview",
    email: "alpha-without-handoff@example.test",
    phone: "",
    role_ids: ["role_alpha_without_handoff_overview"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noHandoffSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_handoff_overview",
    roleIds: ["role_alpha_without_handoff_overview"],
  });

  assert.throws(
    () => readOverview({ store, session: noHandoffSession }),
    /missing permission: report_export_handoff_overviews:read/,
  );
});

test("ready final snapshot becomes internal handoff review ready but remains non-executable", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session });
  const overview = readOverview({ store, session });

  assert.equal(
    overview.handoff_status,
    reportExportHandoffOverviewStatuses.READY_FOR_INTERNAL_HANDOFF_REVIEW,
  );
  assert.equal(overview.executable_now, false);
  assert.equal(overview.file_generation_started, false);
  assert.equal(overview.export_job_created, false);
  assert.equal(overview.queue_record_created, false);
  assert.equal(overview.worker_started, false);
  assert.equal(overview.no_real_export_actions_available, true);
  assert.equal(
    overview.handoff_sections.every(
      (section) => section.can_trigger_execution === false,
    ),
    true,
  );
  assert.equal(
    overview.handoff_sections
      .flatMap((section) => section.items)
      .every((item) => item.can_trigger_execution === false),
    true,
  );
  assertNoForbiddenFields(overview);
});

test("missing final snapshot evidence stays incomplete or waiting without writing replacement records", () => {
  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const before = {
    reportRequests: incompleteStore.report_export_requests.length,
    reportPlans: incompleteStore.report_export_plans.length,
    planConfirmations:
      incompleteStore.report_export_plan_confirmations.length,
    executionRequests:
      incompleteStore.report_export_execution_requests.length,
    executionAuthorizations:
      incompleteStore.report_export_execution_authorizations.length,
  };
  const incompleteOverview = readOverview({
    store: incompleteStore,
    session: incompleteSession,
  });

  assert.equal(
    incompleteOverview.handoff_status,
    reportExportHandoffOverviewStatuses.INCOMPLETE_HANDOFF_EVIDENCE,
  );
  assert.equal(
    incompleteOverview.internal_actions_required.some((action) =>
      action.action_key.includes("inspect_missing_delivery_report_preview"),
    ),
    true,
  );
  assert.equal(
    incompleteStore.report_export_requests.length,
    before.reportRequests,
  );
  assert.equal(incompleteStore.report_export_plans.length, before.reportPlans);
  assert.equal(
    incompleteStore.report_export_plan_confirmations.length,
    before.planConfirmations,
  );
  assert.equal(
    incompleteStore.report_export_execution_requests.length,
    before.executionRequests,
  );
  assert.equal(
    incompleteStore.report_export_execution_authorizations.length,
    before.executionAuthorizations,
  );

  const waitingStore = createMockDataStore();
  const waitingSession = login({
    store: waitingStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedExecutionRequest({ store: waitingStore, session: waitingSession });
  const waitingOverview = readOverview({
    store: waitingStore,
    session: waitingSession,
  });

  assert.equal(
    waitingOverview.handoff_status,
    reportExportHandoffOverviewStatuses.WAITING_FOR_FINAL_SNAPSHOT,
  );
  assert.equal(
    waitingOverview.internal_actions_required.some((action) =>
      action.action_key.includes("second_authorization_ready"),
    ),
    true,
  );
});

test("reject block revoke cancelled unacknowledged risk or missing lock blocks handoff overview", () => {
  const cases = [
    {
      label: "reject",
      mutate: ({ store, session }) =>
        seedAuthorizedChain({
          store,
          session,
          authorizationDecision:
            reportExportExecutionAuthorizationDecisions.REJECT_FUTURE_EXECUTION,
          riskAcknowledged: false,
        }),
      expectedRisk: "export_execution_authorization:reject_future_execution",
    },
    {
      label: "block",
      mutate: ({ store, session }) =>
        seedAuthorizedChain({
          store,
          session,
          authorizationDecision:
            reportExportExecutionAuthorizationDecisions.BLOCK_BEFORE_EXECUTION,
          riskAcknowledged: false,
        }),
      expectedRisk: "export_execution_authorization:block_before_execution",
    },
    {
      label: "revoke",
      mutate: ({ store, session }) =>
        seedAuthorizedChain({
          store,
          session,
          authorizationDecision:
            reportExportExecutionAuthorizationDecisions
              .REVOKE_FUTURE_EXECUTION_AUTHORIZATION,
          riskAcknowledged: false,
        }),
      expectedRisk:
        "export_execution_authorization:revoke_future_execution_authorization",
    },
    {
      label: "cancelled",
      mutate: ({ store, session }) =>
        seedAuthorizedChain({
          store,
          session,
          authorizationDecision:
            reportExportExecutionAuthorizationDecisions.BLOCK_BEFORE_EXECUTION,
          riskAcknowledged: false,
          planDecision: reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
        }),
      expectedRisk: "export_plan_confirmation:cancel_generation",
    },
    {
      label: "missing-lock",
      mutate: ({ store, session }) => {
        seedAuthorizedChain({ store, session });
        store.report_export_execution_authorizations[0].execution_lock.locked =
          false;
      },
      expectedRisk: "export_execution_authorization_execution_lock_missing",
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

    item.mutate({ store, session });
    const overview = readOverview({ store, session });

    assert.equal(
      overview.handoff_status,
      reportExportHandoffOverviewStatuses.BLOCKED_BY_RISK,
      item.label,
    );
    assert.equal(
      overview.risk_summary.items.some(
        (risk) => risk.risk_key === item.expectedRisk,
      ),
      true,
      item.label,
    );
    assert.equal(overview.executable_now, false);
  }
});

test("handoff overview exposes no effective timestamp fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedAuthorizedChain({ store, session });
  const overview = readOverview({ store, session });

  assertNoForbiddenFields(overview);
});

test("handoff overview has no AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/learningReportExportHandoffOverview.js",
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
