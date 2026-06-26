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
import {
  readTenantReportExportExecutionPreflights,
} from "../src/domain/learningReportExportExecutionPreflight.js";
import {
  createReportExportExecutionRequest,
  readTenantReportExportExecutionRequests,
  reportExportExecutionAuthorizationStatuses,
  reportExportExecutionRequestStatuses,
} from "../src/domain/learningReportExportExecutionRequest.js";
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
    createdAt: "2026-01-03T00:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-03T00:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-03T00:05:00.000Z",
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
    createdAt: "2026-01-03T00:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-03T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-03T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-03T00:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-03T00:14:00.000Z",
    audit: auditToStore(store),
  });
};

const seedPlan = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
  approve = true,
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
    createdAt: "2026-01-03T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  if (approve) {
    recordReportExportApprovalDecision({
      context: session,
      store,
      reportExportRequestId: request.id,
      decision: approvalDecision,
      approvalReason: `Human ${approvalDecision} reason.`,
      riskAcknowledged:
        approvalDecision === reportExportApprovalDecisions.APPROVE,
      decidedAt: "2026-01-03T00:16:00.000Z",
      audit: auditToStore(store),
    });
  }

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-03T00:17:00.000Z",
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
    createdAt: "2026-01-03T00:18:00.000Z",
    planGeneratedAt: "2026-01-03T00:17:00.000Z",
    audit: auditToStore(store),
  });

  return plan;
};

const readFirstPreflight = ({ store, session }) =>
  readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];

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

test("report export execution request statuses stay placeholder gate values", () => {
  assert.deepEqual(
    Object.values(reportExportExecutionRequestStatuses).sort(),
    [
      "blocked_before_execution",
      "cancelled_before_execution",
      "requested_for_future_execution",
      "waiting_for_second_authorization",
    ],
  );
  assert.equal(
    Object.values(reportExportExecutionRequestStatuses).some((status) =>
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

test("execution requests are tenant-scoped and hidden across tenants", () => {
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

  seedConfirmedPlan({ store, session: alphaSession });
  seedConfirmedPlan({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });
  const alphaPreflight = readFirstPreflight({
    store,
    session: alphaSession,
  });
  const betaPreflight = readFirstPreflight({ store, session: betaSession });

  createReportExportExecutionRequest({
    context: alphaSession,
    store,
    exportExecutionPreflightId: alphaPreflight.export_execution_preflight_id,
    requestReason: "Alpha requests a future execution placeholder.",
    secondAuthorizationRequired: false,
    createdAt: "2026-01-03T00:20:00.000Z",
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  });
  createReportExportExecutionRequest({
    context: betaSession,
    store,
    exportExecutionPreflightId: betaPreflight.export_execution_preflight_id,
    requestReason: "Beta requests a future execution placeholder.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-03T00:21:00.000Z",
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  });

  const alphaRows = readTenantReportExportExecutionRequests({
    context: alphaSession,
    store,
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  }).requests;
  const betaRows = readTenantReportExportExecutionRequests({
    context: betaSession,
    store,
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  }).requests;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.equal(alphaRows[0].requested_by, "user_alpha_admin");
  assert.equal(betaRows[0].requested_by, "user_beta_admin");
  assert.equal(
    alphaRows[0].export_execution_request_id.includes("tenant_alpha"),
    true,
  );
});

test("missing permissions block creating and reading execution requests", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session: adminSession });
  const preflight = readFirstPreflight({ store, session: adminSession });

  store.roles.push({
    id: "role_alpha_without_execution_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Execution Requests",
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
    ],
  });
  store.users.push({
    id: "user_alpha_without_execution_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Execution Requests",
    email: "alpha-without-execution-requests@example.test",
    phone: "",
    role_ids: ["role_alpha_without_execution_requests"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noRequestSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_execution_requests",
    roleIds: ["role_alpha_without_execution_requests"],
  });

  assert.throws(
    () =>
      createReportExportExecutionRequest({
        context: noRequestSession,
        store,
        exportExecutionPreflightId: preflight.export_execution_preflight_id,
        requestReason: "Missing permission.",
        preflightCreatedAt: "2026-01-03T00:19:00.000Z",
        audit: auditToStore(store),
      }),
    /missing permission: report_export_execution_requests:write/,
  );
  assert.throws(
    () =>
      readTenantReportExportExecutionRequests({
        context: noRequestSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_execution_requests:read/,
  );
  assert.equal(store.report_export_execution_requests.length, 0);
});

test("only ready preflight can create a future execution request placeholder", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session });
  const preflight = readFirstPreflight({ store, session });
  const result = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future execution placeholder only.",
    secondAuthorizationRequired: false,
    createdAt: "2026-01-03T00:20:00.000Z",
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(
    preflight.preflight_status,
    "preflight_ready_for_future_execution",
  );
  assert.equal(
    result.request.request_status,
    "requested_for_future_execution",
  );
  assert.equal(
    result.request.authorization_status,
    "second_authorization_not_required_yet_future_recheck_required",
  );
  assert.equal(result.request.executable_now, false);
  assert.equal(result.request.file_generation_started, false);
  assert.equal(result.request.export_job_created, false);
  assert.equal(result.request.queue_record_created, false);
});

test("waiting incomplete and blocked preflights create blocked gate placeholders only", () => {
  const cases = [
    {
      label: "waiting",
      seed: ({ store, session }) => seedPlan({ store, session }),
      expectedStatus: "waiting_for_pre_execution_review",
    },
    {
      label: "incomplete",
      seed: () => {},
      expectedStatus: "incomplete_evidence",
    },
    {
      label: "blocked",
      seed: ({ store, session }) =>
        seedConfirmedPlan({
          store,
          session,
          decision: reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
        }),
      expectedStatus: "blocked_by_risk",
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
    const preflight = readFirstPreflight({ store, session });
    const result = createReportExportExecutionRequest({
      context: session,
      store,
      exportExecutionPreflightId: preflight.export_execution_preflight_id,
      requestReason: `${item.label} preflight must be blocked before execution.`,
      secondAuthorizationRequired: true,
      createdAt: "2026-01-03T00:20:00.000Z",
      preflightCreatedAt: "2026-01-03T00:19:00.000Z",
      audit: auditToStore(store),
    });

    assert.equal(preflight.preflight_status, item.expectedStatus);
    assert.equal(result.request.request_status, "blocked_before_execution");
    assert.equal(
      result.request.authorization_status,
      "blocked_before_authorization",
    );
    assert.equal(result.request.blocking_reasons.length > 0, true);
    assert.equal(result.request.executable_now, false);
  }
});

test("second authorization required can only wait and never becomes an execution state", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session });
  const preflight = readFirstPreflight({ store, session });
  const { request } = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Requires a second human authorization before any future export.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-03T00:20:00.000Z",
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(
    request.request_status,
    reportExportExecutionRequestStatuses.WAITING_FOR_SECOND_AUTHORIZATION,
  );
  assert.equal(
    request.authorization_status,
    reportExportExecutionAuthorizationStatuses.SECOND_AUTHORIZATION_PENDING,
  );
  assert.equal(request.second_authorization_required, true);
  assert.equal(request.execution_lock.locked, true);
  assert.doesNotMatch(request.request_status, /queued|running|completed/);
  assert.doesNotMatch(request.authorization_status, /authorized/);
  assert.doesNotMatch(JSON.stringify(request), /job_id|file_path|download_url/);
});

test("execution request changes only placeholder records without queue file platform or learning side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session });
  const preflight = readFirstPreflight({ store, session });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    reportRequests: store.report_export_requests.length,
    reportPlans: store.report_export_plans.length,
    planConfirmations: store.report_export_plan_confirmations.length,
    sentReplies: store.sent_replies,
  };

  const { request } = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Placeholder only; no real queue or export output.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-03T00:20:00.000Z",
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  });
  const requestJson = JSON.stringify(request);

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.report_export_requests.length, before.reportRequests);
  assert.equal(store.report_export_plans.length, before.reportPlans);
  assert.equal(
    store.report_export_plan_confirmations.length,
    before.planConfirmations,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(store.report_export_execution_requests.length, 1);
  assert.equal(request.real_file_created, false);
  assert.equal(request.disk_report_written, false);
  assert.equal(request.export_job_created, false);
  assert.equal(request.queue_record_created, false);
  assert.equal(request.worker_started, false);
  assert.equal(request.platform_write_performed, false);
  assert.equal(request.real_model_network_called, false);
  assert.equal(request.real_training_started, false);
  assert.equal(request.vector_store_written, false);
  assert.equal(request.external_hooks_called, false);
  assert.equal(request.executable_now, false);
  assert.doesNotMatch(
    requestJson,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path|job_id/,
  );
  assertNoForbiddenFields(request);
});

test("execution request records do not expose effective timestamp fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedConfirmedPlan({ store, session });
  const preflight = readFirstPreflight({ store, session });
  const { request } = createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Timestamp field guard.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-03T00:20:00.000Z",
    preflightCreatedAt: "2026-01-03T00:19:00.000Z",
    audit: auditToStore(store),
  });

  assertNoForbiddenFields(request);
});

test("execution request module has no real AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/learningReportExportExecutionRequest.js",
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
