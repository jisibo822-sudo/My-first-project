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
import {
  createReportExportExecutionRequest,
  reportExportExecutionRequestStatuses,
} from "../src/domain/learningReportExportExecutionRequest.js";
import {
  readTenantReportExportExecutionAuthorizations,
  recordReportExportExecutionAuthorizationDecision,
  reportExportExecutionAuthorizationDecisions,
} from "../src/domain/learningReportExportExecutionAuthorization.js";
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
  decision,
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
    decision,
    comment: `Feedback for ${decision}.`,
    editedContent:
      decision === reviewDecisionTypes.EDIT
        ? `Human-edited content for ${content}`
        : "",
    createdAt,
    audit: auditToStore(store),
  });
};

const seedProposalInputs = ({ store, session, conversationId }) => {
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit one.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-04T00:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-04T00:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-04T00:05:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals;
};

const seedReviewedProposal = ({ store, session, conversationId }) => {
  const proposals = seedProposalInputs({ store, session, conversationId });
  const proposal = proposals.find(
    (item) => item.proposal_type === learningProposalTypes.STYLE_TIP,
  );

  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved for later manual review only; still not effective.",
    createdAt: "2026-01-04T00:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-04T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-04T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-04T00:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-04T00:14:00.000Z",
    audit: auditToStore(store),
  });
};

const seedPlan = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  approvalDecision = reportExportApprovalDecisions.APPROVE,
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
    createdAt: "2026-01-04T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: approvalDecision,
    approvalReason: `Human ${approvalDecision} reason.`,
    riskAcknowledged:
      approvalDecision === reportExportApprovalDecisions.APPROVE,
    decidedAt: "2026-01-04T00:16:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-04T00:17:00.000Z",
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
    createdAt: "2026-01-04T00:18:00.000Z",
    planGeneratedAt: "2026-01-04T00:17:00.000Z",
    audit: auditToStore(store),
  });

  return plan;
};

const readFirstPreflight = ({ store, session }) =>
  readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];

const seedExecutionRequest = ({
  store,
  session,
  secondAuthorizationRequired = true,
  planDecision =
    reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
}) => {
  seedConfirmedPlan({ store, session, decision: planDecision });
  const preflight = readFirstPreflight({ store, session });

  return createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future execution request placeholder only.",
    secondAuthorizationRequired,
    createdAt: "2026-01-04T00:20:00.000Z",
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  }).request;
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

test("report export execution authorization decisions stay gate-only values", () => {
  assert.deepEqual(
    Object.values(reportExportExecutionAuthorizationDecisions).sort(),
    [
      "authorize_for_future_execution",
      "block_before_execution",
      "reject_future_execution",
      "revoke_future_execution_authorization",
    ],
  );
  assert.equal(
    Object.values(reportExportExecutionAuthorizationDecisions).some((decision) =>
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

test("execution authorization decisions are tenant-scoped and hidden across tenants", () => {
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
  const alphaRequest = seedExecutionRequest({
    store,
    session: alphaSession,
    secondAuthorizationRequired: true,
  });
  seedConfirmedPlan({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });
  const betaPreflight = readFirstPreflight({ store, session: betaSession });
  const betaRequest = createReportExportExecutionRequest({
    context: betaSession,
    store,
    exportExecutionPreflightId: betaPreflight.export_execution_preflight_id,
    requestReason: "Beta future execution request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-04T00:21:00.000Z",
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportExecutionAuthorizationDecision({
    context: alphaSession,
    store,
    exportExecutionRequestId: alphaRequest.export_execution_request_id,
    authorizationDecision:
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION,
    authorizationReason: "Alpha authorizes the future gate only.",
    riskAcknowledged: true,
    createdAt: "2026-01-04T00:22:00.000Z",
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  });
  recordReportExportExecutionAuthorizationDecision({
    context: betaSession,
    store,
    exportExecutionRequestId: betaRequest.export_execution_request_id,
    authorizationDecision:
      reportExportExecutionAuthorizationDecisions.REJECT_FUTURE_EXECUTION,
    authorizationReason: "Beta rejects the future gate.",
    createdAt: "2026-01-04T00:23:00.000Z",
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  });

  const alphaRows = readTenantReportExportExecutionAuthorizations({
    context: alphaSession,
    store,
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  }).authorizations;
  const betaRows = readTenantReportExportExecutionAuthorizations({
    context: betaSession,
    store,
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  }).authorizations;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.equal(alphaRows[0].authorized_by, "user_alpha_admin");
  assert.equal(betaRows[0].authorized_by, "user_beta_admin");
  assert.throws(
    () =>
      recordReportExportExecutionAuthorizationDecision({
        context: betaSession,
        store,
        exportExecutionRequestId: alphaRequest.export_execution_request_id,
        authorizationDecision:
          reportExportExecutionAuthorizationDecisions
            .BLOCK_BEFORE_EXECUTION,
        authorizationReason: "Cross-tenant write must fail.",
        preflightCreatedAt: "2026-01-04T00:19:00.000Z",
        audit: auditToStore(store),
      }),
    /report export execution request was not found for the current tenant/,
  );
});

test("missing permissions block creating and reading execution authorizations", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const request = seedExecutionRequest({ store, session: adminSession });

  store.roles.push({
    id: "role_alpha_without_execution_authorizations",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Execution Authorizations",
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
    ],
  });
  store.users.push({
    id: "user_alpha_without_execution_authorizations",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Execution Authorizations",
    email: "alpha-without-execution-authorizations@example.test",
    phone: "",
    role_ids: ["role_alpha_without_execution_authorizations"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noAuthorizationSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_execution_authorizations",
    roleIds: ["role_alpha_without_execution_authorizations"],
  });

  assert.throws(
    () =>
      recordReportExportExecutionAuthorizationDecision({
        context: noAuthorizationSession,
        store,
        exportExecutionRequestId: request.export_execution_request_id,
        authorizationDecision:
          reportExportExecutionAuthorizationDecisions
            .AUTHORIZE_FOR_FUTURE_EXECUTION,
        authorizationReason: "Missing permission.",
        riskAcknowledged: true,
        preflightCreatedAt: "2026-01-04T00:19:00.000Z",
        audit: auditToStore(store),
      }),
    /missing permission: report_export_execution_authorizations:write/,
  );
  assert.throws(
    () =>
      readTenantReportExportExecutionAuthorizations({
        context: noAuthorizationSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_execution_authorizations:read/,
  );
  assert.equal(store.report_export_execution_authorizations.length, 0);
});

test("only authorizable execution requests can record authorize-for-future-execution", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const request = seedExecutionRequest({
    store,
    session,
    secondAuthorizationRequired: true,
  });
  const result = recordReportExportExecutionAuthorizationDecision({
    context: session,
    store,
    exportExecutionRequestId: request.export_execution_request_id,
    authorizationDecision:
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION,
    authorizationReason:
      "Second human authorizes future execution review only.",
    riskAcknowledged: true,
    createdAt: "2026-01-04T00:22:00.000Z",
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(
    request.request_status,
    reportExportExecutionRequestStatuses.WAITING_FOR_SECOND_AUTHORIZATION,
  );
  assert.equal(
    result.authorization.authorization_decision,
    "authorize_for_future_execution",
  );
  assert.equal(result.authorization.risk_acknowledged, true);
  assert.equal(result.authorization.execution_lock.locked, true);
  assert.equal(result.authorization.executable_now, false);
  assert.equal(result.authorization.export_job_created, false);
  assert.equal(result.authorization.queue_record_created, false);
});

test("blocked and cancelled execution requests cannot authorize but can reject block or revoke", () => {
  const cases = [
    {
      label: "blocked",
      mutate: () => {},
      allowedDecision:
        reportExportExecutionAuthorizationDecisions.BLOCK_BEFORE_EXECUTION,
    },
    {
      label: "cancelled",
      mutate: (request) => {
        request.request_status =
          reportExportExecutionRequestStatuses.CANCELLED_BEFORE_EXECUTION;
        request.authorization_status = "cancelled_before_authorization";
      },
      allowedDecision:
        reportExportExecutionAuthorizationDecisions
          .REVOKE_FUTURE_EXECUTION_AUTHORIZATION,
    },
    {
      label: "rejected",
      mutate: (request) => {
        request.request_status =
          reportExportExecutionRequestStatuses.BLOCKED_BEFORE_EXECUTION;
      },
      allowedDecision:
        reportExportExecutionAuthorizationDecisions.REJECT_FUTURE_EXECUTION,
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
    const request = seedExecutionRequest({
      store,
      session,
      planDecision: reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
    });

    item.mutate(request);
    assert.throws(
      () =>
        recordReportExportExecutionAuthorizationDecision({
          context: session,
          store,
          exportExecutionRequestId: request.export_execution_request_id,
          authorizationDecision:
            reportExportExecutionAuthorizationDecisions
              .AUTHORIZE_FOR_FUTURE_EXECUTION,
          authorizationReason: `Invalid authorize for ${item.label}.`,
          riskAcknowledged: true,
          preflightCreatedAt: "2026-01-04T00:19:00.000Z",
          audit: auditToStore(store),
        }),
      /cannot authorize/,
    );

    const result = recordReportExportExecutionAuthorizationDecision({
      context: session,
      store,
      exportExecutionRequestId: request.export_execution_request_id,
      authorizationDecision: item.allowedDecision,
      authorizationReason: `Human ${item.allowedDecision} reason.`,
      preflightCreatedAt: "2026-01-04T00:19:00.000Z",
      audit: auditToStore(store),
    });

    assert.equal(result.authorization.authorization_decision, item.allowedDecision);
    assert.equal(result.authorization.blocking_reasons.length > 0, true);
    assert.equal(result.authorization.executable_now, false);
  }
});

test("missing risk acknowledgement lock or evidence chain blocks authorization", () => {
  const noRiskStore = createMockDataStore();
  const noRiskSession = login({
    store: noRiskStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const noRiskRequest = seedExecutionRequest({
    store: noRiskStore,
    session: noRiskSession,
  });

  assert.throws(
    () =>
      recordReportExportExecutionAuthorizationDecision({
        context: noRiskSession,
        store: noRiskStore,
        exportExecutionRequestId: noRiskRequest.export_execution_request_id,
        authorizationDecision:
          reportExportExecutionAuthorizationDecisions
            .AUTHORIZE_FOR_FUTURE_EXECUTION,
        authorizationReason: "Risk not acknowledged.",
        preflightCreatedAt: "2026-01-04T00:19:00.000Z",
        audit: auditToStore(noRiskStore),
      }),
    /cannot authorize/,
  );

  const missingLockStore = createMockDataStore();
  const missingLockSession = login({
    store: missingLockStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const missingLockRequest = seedExecutionRequest({
    store: missingLockStore,
    session: missingLockSession,
  });
  missingLockRequest.execution_lock = null;

  assert.throws(
    () =>
      recordReportExportExecutionAuthorizationDecision({
        context: missingLockSession,
        store: missingLockStore,
        exportExecutionRequestId: missingLockRequest.export_execution_request_id,
        authorizationDecision:
          reportExportExecutionAuthorizationDecisions
            .AUTHORIZE_FOR_FUTURE_EXECUTION,
        authorizationReason: "Execution lock missing.",
        riskAcknowledged: true,
        preflightCreatedAt: "2026-01-04T00:19:00.000Z",
        audit: auditToStore(missingLockStore),
      }),
    /cannot authorize/,
  );

  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompleteRequest = seedExecutionRequest({
    store: incompleteStore,
    session: incompleteSession,
  });
  incompleteStore.report_export_plan_confirmations.length = 0;

  assert.throws(
    () =>
      recordReportExportExecutionAuthorizationDecision({
        context: incompleteSession,
        store: incompleteStore,
        exportExecutionRequestId: incompleteRequest.export_execution_request_id,
        authorizationDecision:
          reportExportExecutionAuthorizationDecisions
            .AUTHORIZE_FOR_FUTURE_EXECUTION,
        authorizationReason: "Evidence chain became incomplete.",
        riskAcknowledged: true,
        preflightCreatedAt: "2026-01-04T00:19:00.000Z",
        audit: auditToStore(incompleteStore),
      }),
    /cannot authorize/,
  );
});

test("authorize reject block and revoke only write gate records without side effects", () => {
  const decisions = [
    {
      decision:
        reportExportExecutionAuthorizationDecisions
          .AUTHORIZE_FOR_FUTURE_EXECUTION,
      riskAcknowledged: true,
    },
    {
      decision:
        reportExportExecutionAuthorizationDecisions.REJECT_FUTURE_EXECUTION,
      riskAcknowledged: false,
    },
    {
      decision:
        reportExportExecutionAuthorizationDecisions.BLOCK_BEFORE_EXECUTION,
      riskAcknowledged: false,
    },
    {
      decision:
        reportExportExecutionAuthorizationDecisions
          .REVOKE_FUTURE_EXECUTION_AUTHORIZATION,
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
    const request = seedExecutionRequest({ store, session });
    const before = {
      messages: store.messages.length,
      knowledge: JSON.stringify(store.knowledge_items),
      tenantConfigs: JSON.stringify(store.tenant_configs),
      reportRequests: store.report_export_requests.length,
      reportPlans: store.report_export_plans.length,
      executionRequests: store.report_export_execution_requests.length,
      sentReplies: store.sent_replies,
    };

    const result = recordReportExportExecutionAuthorizationDecision({
      context: session,
      store,
      exportExecutionRequestId: request.export_execution_request_id,
      authorizationDecision: item.decision,
      authorizationReason: `Human ${item.decision} reason.`,
      riskAcknowledged: item.riskAcknowledged,
      createdAt: "2026-01-04T00:22:00.000Z",
      preflightCreatedAt: "2026-01-04T00:19:00.000Z",
      audit: auditToStore(store),
    });
    const [authorization] = readTenantReportExportExecutionAuthorizations({
      context: session,
      store,
      preflightCreatedAt: "2026-01-04T00:19:00.000Z",
      audit: auditToStore(store),
    }).authorizations;
    const authorizationJson = JSON.stringify(authorization);

    assert.equal(store.messages.length, before.messages);
    assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
    assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
    assert.equal(store.report_export_requests.length, before.reportRequests);
    assert.equal(store.report_export_plans.length, before.reportPlans);
    assert.equal(
      store.report_export_execution_requests.length,
      before.executionRequests,
    );
    assert.equal(store.sent_replies, before.sentReplies);
    assert.equal(store.report_export_execution_authorizations.length, 1);
    assert.equal(result.authorization.real_file_created, false);
    assert.equal(result.authorization.disk_report_written, false);
    assert.equal(result.authorization.export_job_created, false);
    assert.equal(result.authorization.queue_record_created, false);
    assert.equal(result.authorization.worker_started, false);
    assert.equal(result.authorization.platform_write_performed, false);
    assert.equal(result.authorization.real_model_network_called, false);
    assert.equal(result.authorization.real_training_started, false);
    assert.equal(result.authorization.vector_store_written, false);
    assert.equal(result.authorization.external_hooks_called, false);
    assert.equal(authorization.executable_now, false);
    assert.equal(authorization.file_generation_started, false);
    assert.doesNotMatch(
      authorizationJson,
      /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path|job_id/,
    );
    assertNoForbiddenFields(authorization);
  }
});

test("execution authorizations do not expose effective timestamp fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const request = seedExecutionRequest({ store, session });
  const { authorization } = recordReportExportExecutionAuthorizationDecision({
    context: session,
    store,
    exportExecutionRequestId: request.export_execution_request_id,
    authorizationDecision:
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION,
    authorizationReason: "Timestamp field guard.",
    riskAcknowledged: true,
    createdAt: "2026-01-04T00:22:00.000Z",
    preflightCreatedAt: "2026-01-04T00:19:00.000Z",
    audit: auditToStore(store),
  });

  assertNoForbiddenFields(authorization);
});

test("execution authorization module has no real AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/learningReportExportExecutionAuthorization.js",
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
