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
  readTenantReportExportPlans,
} from "../src/domain/learningReportExportPlan.js";
import {
  createReportExportRequest,
  recordReportExportApprovalDecision,
  reportExportApprovalDecisions,
  reportExportRequestFormats,
} from "../src/domain/learningReportExportRequest.js";
import {
  readTenantReportExportPlanConfirmations,
  recordReportExportPlanConfirmation,
  reportExportPlanConfirmationDecisions,
} from "../src/domain/learningReportExportPlanConfirmation.js";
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
    createdAt: "2026-01-01T22:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T22:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T22:05:00.000Z",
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
    createdAt: "2026-01-01T22:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T22:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T22:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T22:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-01T22:14:00.000Z",
    audit: auditToStore(store),
  });
};

const createRequestFromPreview = ({ store, session, preview }) =>
  createReportExportRequest({
    context: session,
    store,
    deliveryReportPreviewId: preview.delivery_report_preview_id,
    requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
    requestReason: "Future report candidate for human approval only.",
    createdAt: "2026-01-01T22:15:00.000Z",
    audit: auditToStore(store),
  }).request;

const approveRequest = ({ store, session, request, riskAcknowledged = true }) =>
  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later export plan preview only.",
    riskAcknowledged,
    decidedAt: "2026-01-01T22:16:00.000Z",
    audit: auditToStore(store),
  }).request;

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
  const request = createRequestFromPreview({ store, session, preview });

  if (approve) {
    if (approvalDecision === reportExportApprovalDecisions.APPROVE) {
      approveRequest({ store, session, request });
    } else {
      recordReportExportApprovalDecision({
        context: session,
        store,
        reportExportRequestId: request.id,
        decision: approvalDecision,
        approvalReason: `Human ${approvalDecision} reason.`,
        riskAcknowledged:
          approvalDecision === reportExportApprovalDecisions.BLOCK,
        decidedAt: "2026-01-01T22:16:00.000Z",
        audit: auditToStore(store),
      });
    }
  }

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  }).plans[0];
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

test("report export plan confirmation decisions stay gate-only", () => {
  assert.deepEqual(
    Object.values(reportExportPlanConfirmationDecisions).sort(),
    ["block_generation", "cancel_generation", "confirm_for_later_generation"],
  );
  assert.equal(
    Object.values(reportExportPlanConfirmationDecisions).some((decision) =>
      [
        "generated",
        "exported",
        "downloaded",
        "sent",
        "delivered",
        "synced",
        "live",
        "applied",
      ].includes(decision),
    ),
    false,
  );
});

test("export plan confirmations are tenant-scoped and hidden across tenants", () => {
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
  const alphaPlan = seedPlan({ store, session: alphaSession });
  const betaPlan = seedPlan({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  recordReportExportPlanConfirmation({
    context: alphaSession,
    store,
    exportPlanId: alphaPlan.export_plan_id,
    decision:
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    decisionReason: "Alpha confirms the future-generation gate only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T22:18:00.000Z",
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  });
  recordReportExportPlanConfirmation({
    context: betaSession,
    store,
    exportPlanId: betaPlan.export_plan_id,
    decision: reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
    decisionReason: "Beta cancels its future-generation gate.",
    createdAt: "2026-01-01T22:19:00.000Z",
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  });

  const alphaRows = readTenantReportExportPlanConfirmations({
    context: alphaSession,
    store,
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  }).confirmations;
  const betaRows = readTenantReportExportPlanConfirmations({
    context: betaSession,
    store,
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  }).confirmations;

  assert.deepEqual(alphaRows.map((row) => row.tenant_id), ["tenant_alpha"]);
  assert.deepEqual(betaRows.map((row) => row.tenant_id), ["tenant_beta"]);
  assert.equal(alphaRows[0].export_plan_id, alphaPlan.export_plan_id);
  assert.equal(betaRows[0].export_plan_id, betaPlan.export_plan_id);
  assert.throws(
    () =>
      recordReportExportPlanConfirmation({
        context: betaSession,
        store,
        exportPlanId: alphaPlan.export_plan_id,
        decision: reportExportPlanConfirmationDecisions.BLOCK_GENERATION,
        decisionReason: "Cross-tenant write must fail.",
        planGeneratedAt: "2026-01-01T22:17:00.000Z",
        audit: auditToStore(store),
      }),
    /report export plan was not found for the current tenant/,
  );
});

test("missing permissions block creating and reading export plan confirmations", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const plan = seedPlan({ store, session: adminSession });

  store.roles.push({
    id: "role_alpha_without_export_plan_confirmations",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Export Plan Confirmations",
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
    ],
  });
  store.users.push({
    id: "user_alpha_without_export_plan_confirmations",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Export Plan Confirmations",
    email: "alpha-without-export-plan-confirmations@example.test",
    phone: "",
    role_ids: ["role_alpha_without_export_plan_confirmations"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noConfirmationSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_export_plan_confirmations",
    roleIds: ["role_alpha_without_export_plan_confirmations"],
  });

  assert.throws(
    () =>
      recordReportExportPlanConfirmation({
        context: noConfirmationSession,
        store,
        exportPlanId: plan.export_plan_id,
        decision:
          reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
        decisionReason: "Missing permission.",
        riskAcknowledged: true,
        planGeneratedAt: "2026-01-01T22:17:00.000Z",
        audit: auditToStore(store),
      }),
    /missing permission: report_export_plan_confirmations:write/,
  );
  assert.throws(
    () =>
      readTenantReportExportPlanConfirmations({
        context: noConfirmationSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_plan_confirmations:read/,
  );
  assert.equal(store.report_export_plan_confirmations.length, 0);
});

test("only plan_ready export plans can be confirmed", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const plan = seedPlan({ store, session });
  const result = recordReportExportPlanConfirmation({
    context: session,
    store,
    exportPlanId: plan.export_plan_id,
    decision:
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    decisionReason: "Confirm for later generation gate only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T22:18:00.000Z",
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(plan.plan_status, "plan_ready");
  assert.equal(result.confirmation.decision, "confirm_for_later_generation");
  assert.equal(result.confirmation.execution_lock.locked, true);
  assert.equal(result.confirmation.executable_now, false);
  assert.equal(result.confirmation.file_generation_started, false);
});

test("waiting incomplete and blocked plans cannot be confirmed but can cancel or block", () => {
  const cases = [
    {
      label: "waiting",
      planFactory: ({ store, session }) =>
        seedPlan({ store, session, approve: false }),
      expectedStatus: "waiting_for_approval",
      allowedDecision: reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
    },
    {
      label: "blocked",
      planFactory: ({ store, session }) =>
        seedPlan({
          store,
          session,
          approvalDecision: reportExportApprovalDecisions.BLOCK,
        }),
      expectedStatus: "blocked_by_risk",
      allowedDecision: reportExportPlanConfirmationDecisions.BLOCK_GENERATION,
    },
    {
      label: "incomplete",
      planFactory: ({ store, session }) =>
        readTenantReportExportPlans({
          context: session,
          store,
          generatedAt: "2026-01-01T22:17:00.000Z",
          audit: auditToStore(store),
        }).plans[0],
      expectedStatus: "incomplete",
      allowedDecision: reportExportPlanConfirmationDecisions.BLOCK_GENERATION,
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
    const plan = item.planFactory({ store, session });

    assert.equal(plan.plan_status, item.expectedStatus);
    assert.throws(
      () =>
        recordReportExportPlanConfirmation({
          context: session,
          store,
          exportPlanId: plan.export_plan_id,
          decision:
            reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
          decisionReason: `Invalid confirm for ${item.label}.`,
          riskAcknowledged: true,
          planGeneratedAt: "2026-01-01T22:17:00.000Z",
          audit: auditToStore(store),
        }),
      /only plan_ready export plans can be confirmed/,
    );

    const result = recordReportExportPlanConfirmation({
      context: session,
      store,
      exportPlanId: plan.export_plan_id,
      decision: item.allowedDecision,
      decisionReason: `Human ${item.allowedDecision} reason.`,
      planGeneratedAt: "2026-01-01T22:17:00.000Z",
      audit: auditToStore(store),
    });

    assert.equal(result.confirmation.decision, item.allowedDecision);
    assert.equal(
      result.confirmation.blocking_reasons_at_decision.includes(
        `plan_status:${item.expectedStatus}`,
      ),
      true,
    );
  }
});

test("unacknowledged risk redaction risk and incomplete manifest remain not executable", () => {
  const noAckStore = createMockDataStore();
  const noAckSession = login({
    store: noAckStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const noAckPlan = seedPlan({ store: noAckStore, session: noAckSession });

  assert.throws(
    () =>
      recordReportExportPlanConfirmation({
        context: noAckSession,
        store: noAckStore,
        exportPlanId: noAckPlan.export_plan_id,
        decision:
          reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
        decisionReason: "Missing final risk acknowledgement.",
        planGeneratedAt: "2026-01-01T22:17:00.000Z",
        audit: auditToStore(noAckStore),
      }),
    /risk acknowledgement is required/,
  );

  const redactionStore = createMockDataStore();
  const redactionSession = login({
    store: redactionStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const redactionPlan = seedPlan({
    store: redactionStore,
    session: redactionSession,
  });

  assert.throws(
    () =>
      recordReportExportPlanConfirmation({
        context: redactionSession,
        store: redactionStore,
        exportPlanId: redactionPlan.export_plan_id,
        decision:
          reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
        decisionReason: "Redaction is unsafe.",
        riskAcknowledged: true,
        planGeneratedAt: "2026-01-01T22:17:00.000Z",
        redactionTextSamples: ["api_key=secretvalue123"],
        audit: auditToStore(redactionStore),
      }),
    /only plan_ready export plans can be confirmed/,
  );

  const blocked = recordReportExportPlanConfirmation({
    context: redactionSession,
    store: redactionStore,
    exportPlanId: redactionPlan.export_plan_id,
    decision: reportExportPlanConfirmationDecisions.BLOCK_GENERATION,
    decisionReason: "Redaction check requires future manual review.",
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    redactionTextSamples: ["api_key=secretvalue123"],
    audit: auditToStore(redactionStore),
  });

  assert.equal(
    blocked.confirmation.blocking_reasons_at_decision.includes(
      "redaction_check:redaction_required",
    ),
    true,
  );

  const incompleteManifestStore = createMockDataStore();
  const incompleteManifestSession = login({
    store: incompleteManifestStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompleteManifestPlan = seedPlan({
    store: incompleteManifestStore,
    session: incompleteManifestSession,
  });
  const [sourceRequest] = incompleteManifestStore.report_export_requests;
  sourceRequest.delivery_report_preview_id = "delivery_report_preview_missing";

  assert.throws(
    () =>
      recordReportExportPlanConfirmation({
        context: incompleteManifestSession,
        store: incompleteManifestStore,
        exportPlanId: incompleteManifestPlan.export_plan_id,
        decision:
          reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
        decisionReason: "Manifest was tampered in memory.",
        riskAcknowledged: true,
        planGeneratedAt: "2026-01-01T22:17:00.000Z",
        audit: auditToStore(incompleteManifestStore),
      }),
    /only plan_ready export plans can be confirmed/,
  );
});

test("confirm cancel and block only change gate records without file or platform side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const plan = seedPlan({ store, session });
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    reportRequests: store.report_export_requests.length,
    reportPlans: store.report_export_plans.length,
    sentReplies: store.sent_replies,
  };

  const result = recordReportExportPlanConfirmation({
    context: session,
    store,
    exportPlanId: plan.export_plan_id,
    decision:
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    decisionReason: "Confirm for later generation gate only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T22:18:00.000Z",
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  });
  const [confirmation] = readTenantReportExportPlanConfirmations({
    context: session,
    store,
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  }).confirmations;
  const confirmationJson = JSON.stringify(confirmation);

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(store.report_export_requests.length, before.reportRequests);
  assert.equal(store.report_export_plans.length, before.reportPlans);
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(store.report_export_plan_confirmations.length, 1);
  assert.equal(result.confirmation.real_file_created, false);
  assert.equal(result.confirmation.disk_report_written, false);
  assert.equal(result.confirmation.platform_write_performed, false);
  assert.equal(result.confirmation.real_model_network_called, false);
  assert.equal(result.confirmation.real_training_started, false);
  assert.equal(result.confirmation.vector_store_written, false);
  assert.equal(result.confirmation.external_hooks_called, false);
  assert.equal(confirmation.executable_now, false);
  assert.equal(confirmation.file_generation_started, false);
  assert.doesNotMatch(
    confirmationJson,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path/,
  );
  assertNoForbiddenFields(confirmation);
});

test("confirmation records do not expose effective timestamp fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const plan = seedPlan({ store, session });
  const { confirmation } = recordReportExportPlanConfirmation({
    context: session,
    store,
    exportPlanId: plan.export_plan_id,
    decision:
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    decisionReason: "Confirm for later generation gate only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T22:18:00.000Z",
    planGeneratedAt: "2026-01-01T22:17:00.000Z",
    audit: auditToStore(store),
  });

  assertNoForbiddenFields(confirmation);
});

test("export plan confirmation module has no real AI training vector hook file or platform side effects", () => {
  const source = readFileSync(
    "src/domain/learningReportExportPlanConfirmation.js",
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
  assert.doesNotMatch(source, /real_training_started:\s*true/);
});
