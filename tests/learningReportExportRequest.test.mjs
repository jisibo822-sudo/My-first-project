import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createReportExportRequest,
  readTenantReportExportRequests,
  recordReportExportApprovalDecision,
  reportExportApprovalDecisions,
  reportExportRequestFormats,
  reportExportRequestStatuses,
} from "../src/domain/learningReportExportRequest.js";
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

const login = ({ store, tenantId, userId, roleIds }) => {
  const tenant = findById(store.tenants, tenantId);
  const user = findById(store.users, userId);
  const roles = roleIds.map((roleId) => findById(store.roles, roleId));

  return createLoginSession({
    tenant,
    user,
    roles,
    session_id: `session_${userId}`,
    audit: (event) => appendAuditEvent(store, event),
  });
};

const auditToStore = (store) => (event) => appendAuditEvent(store, event);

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
    createdAt: "2026-01-01T21:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T21:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T21:05:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals;
};

const proposalByType = (proposals, proposalType) =>
  proposals.find((proposal) => proposal.proposal_type === proposalType);

const seedReviewedProposal = ({ store, session, conversationId }) => {
  const proposals = seedProposalInputs({ store, session, conversationId });
  const proposal = proposalByType(proposals, learningProposalTypes.STYLE_TIP);

  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved for later manual review only; still not effective.",
    createdAt: "2026-01-01T21:10:00.000Z",
    audit: auditToStore(store),
  });

  return proposal;
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T21:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T21:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T21:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-01T21:14:00.000Z",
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
    createdAt: "2026-01-01T21:15:00.000Z",
    audit: auditToStore(store),
  }).request;

const assertNoForbiddenFields = (record) => {
  const forbiddenFields = [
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

test("report export request statuses and formats are gate-only values", () => {
  assert.deepEqual(Object.values(reportExportRequestStatuses).sort(), [
    "approved_for_later_export",
    "blocked_by_risk",
    "pending_approval",
    "rejected",
  ]);
  assert.deepEqual(Object.values(reportExportRequestFormats).sort(), [
    "docx_candidate",
    "html_candidate",
    "pdf_candidate",
  ]);
  assert.equal(
    Object.values(reportExportRequestStatuses).some((status) =>
      ["exported", "downloaded", "sent", "delivered", "synced", "live", "applied"].includes(
        status,
      ),
    ),
    false,
  );
});

test("report export requests are tenant-scoped and hidden across tenants", () => {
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
  const alphaPreview = seedCompleteReportPreview({
    store,
    session: alphaSession,
    conversationId: "conversation_alpha_booking",
  });
  const betaPreview = seedCompleteReportPreview({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  const alphaRequest = createRequestFromPreview({
    store,
    session: alphaSession,
    preview: alphaPreview,
  });
  const betaRequest = createRequestFromPreview({
    store,
    session: betaSession,
    preview: betaPreview,
  });
  const alphaRows = readTenantReportExportRequests({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  }).requests;
  const betaRows = readTenantReportExportRequests({
    context: betaSession,
    store,
    audit: auditToStore(store),
  }).requests;

  assert.equal(alphaRequest.tenant_id, "tenant_alpha");
  assert.equal(betaRequest.tenant_id, "tenant_beta");
  assert.deepEqual(alphaRows.map((request) => request.tenant_id), [
    "tenant_alpha",
  ]);
  assert.deepEqual(betaRows.map((request) => request.tenant_id), [
    "tenant_beta",
  ]);
  assert.throws(
    () =>
      createReportExportRequest({
        context: betaSession,
        store,
        deliveryReportPreviewId: alphaPreview.delivery_report_preview_id,
        requestedFormat: reportExportRequestFormats.HTML_CANDIDATE,
        audit: auditToStore(store),
      }),
    /delivery report preview was not found for the current tenant/,
  );
});

test("missing permissions block create read and approval", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const staffSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const preview = seedCompleteReportPreview({
    store,
    session: adminSession,
    conversationId: "conversation_alpha_booking",
  });

  assert.throws(
    () =>
      createReportExportRequest({
        context: staffSession,
        store,
        deliveryReportPreviewId: preview.delivery_report_preview_id,
        requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_requests:write/,
  );

  const request = createRequestFromPreview({
    store,
    session: adminSession,
    preview,
  });

  assert.throws(
    () =>
      recordReportExportApprovalDecision({
        context: staffSession,
        store,
        reportExportRequestId: request.id,
        decision: reportExportApprovalDecisions.APPROVE,
        riskAcknowledged: true,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_requests:write/,
  );

  store.roles.push({
    id: "role_alpha_without_report_export_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Report Export Requests",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
      permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
      permissions.READ_LEARNING_EVIDENCE_PACKAGES,
      permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
      permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_report_export_requests",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Report Export Requests",
    email: "alpha-without-report-export-requests@example.test",
    phone: "",
    role_ids: ["role_alpha_without_report_export_requests"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noRequestSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_report_export_requests",
    roleIds: ["role_alpha_without_report_export_requests"],
  });

  assert.throws(
    () =>
      readTenantReportExportRequests({
        context: noRequestSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: report_export_requests:read/,
  );
});

test("only the current visible report preview can create an export request", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  assert.throws(
    () =>
      createReportExportRequest({
        context: session,
        store,
        deliveryReportPreviewId: "delivery_report_preview_missing",
        requestedFormat: reportExportRequestFormats.DOCX_CANDIDATE,
        audit: auditToStore(store),
      }),
    /delivery report preview was not found for the current tenant/,
  );
  assert.equal(store.report_export_requests.length, 0);
});

test("preview-ready reports still enter pending approval before later approval", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const preview = seedCompleteReportPreview({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });

  const request = createRequestFromPreview({ store, session, preview });

  assert.equal(request.request_status, "pending_approval");
  assert.equal(request.approval_decision, "");
  assert.equal(request.real_file_created, false);

  const approval = recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for a later export phase only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-01T21:16:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(
    approval.request.request_status,
    "approved_for_later_export",
  );
  assert.equal(approval.request.real_file_created, false);
  assert.equal(
    store.audit_logs.some(
      (log) => log.action === "report_export_requests.approval_recorded",
    ),
    true,
  );
});

test("blocked and incomplete report previews can only remain pending or blocked", () => {
  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompletePreview = readTenantLearningDeliveryReportPreview({
    context: incompleteSession,
    store: incompleteStore,
    generatedAt: "2026-01-01T21:14:00.000Z",
    audit: auditToStore(incompleteStore),
  });
  const incompleteRequest = createRequestFromPreview({
    store: incompleteStore,
    session: incompleteSession,
    preview: incompletePreview,
  });

  assert.equal(incompleteRequest.request_status, "pending_approval");
  assert.equal(
    incompleteRequest.risk_summary.reasons.includes("report_status:incomplete"),
    true,
  );
  assert.throws(
    () =>
      recordReportExportApprovalDecision({
        context: incompleteSession,
        store: incompleteStore,
        reportExportRequestId: incompleteRequest.id,
        decision: reportExportApprovalDecisions.APPROVE,
        riskAcknowledged: true,
        audit: auditToStore(incompleteStore),
      }),
    /only preview-ready report requests can be approved/,
  );

  const blockedStore = createMockDataStore();
  const blockedSession = login({
    store: blockedStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedReviewedProposal({
    store: blockedStore,
    session: blockedSession,
    conversationId: "conversation_alpha_booking",
  });
  generateLearningProposalChangePreviews({
    context: blockedSession,
    store: blockedStore,
    createdAt: "2026-01-01T21:11:00.000Z",
    audit: auditToStore(blockedStore),
  });
  createLearningProposalApplyRequests({
    context: blockedSession,
    store: blockedStore,
    createdAt: "2026-01-01T21:12:00.000Z",
    audit: auditToStore(blockedStore),
  });
  const blockedPreview = readTenantLearningDeliveryReportPreview({
    context: blockedSession,
    store: blockedStore,
    generatedAt: "2026-01-01T21:14:00.000Z",
    audit: auditToStore(blockedStore),
  });
  const blockedRequest = createRequestFromPreview({
    store: blockedStore,
    session: blockedSession,
    preview: blockedPreview,
  });

  assert.equal(blockedRequest.request_status, "blocked_by_risk");
  assert.equal(blockedRequest.risk_summary.reasons[0], "report_status:blocked_by_risk");
});

test("reject and block decisions record reasons without creating real output", () => {
  for (const decision of [
    reportExportApprovalDecisions.REJECT,
    reportExportApprovalDecisions.BLOCK,
  ]) {
    const store = createMockDataStore();
    const session = login({
      store,
      tenantId: "tenant_alpha",
      userId: "user_alpha_admin",
      roleIds: ["role_alpha_admin"],
    });
    const preview = seedCompleteReportPreview({
      store,
      session,
      conversationId: "conversation_alpha_booking",
    });
    const request = createRequestFromPreview({ store, session, preview });
    const result = recordReportExportApprovalDecision({
      context: session,
      store,
      reportExportRequestId: request.id,
      decision,
      approvalReason: `Human ${decision} reason.`,
      riskAcknowledged: decision === reportExportApprovalDecisions.BLOCK,
      decidedAt: "2026-01-01T21:16:00.000Z",
      audit: auditToStore(store),
    });

    assert.equal(result.request.approval_decision, decision);
    assert.equal(result.request.approval_reason, `Human ${decision} reason.`);
    assert.equal(result.request.real_file_created, false);
    assert.equal(result.request.platform_write_performed, false);
    assert.equal(result.request.messages_written, false);
  }
});

test("request and approval records expose no effective timestamps or side-effect fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const preview = seedCompleteReportPreview({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });
  const before = {
    messages: store.messages.length,
    knowledge: store.knowledge_items.length,
    proposals: store.learning_proposals.length,
    previews: store.change_previews.length,
    applyRequests: store.learning_proposal_apply_requests.length,
    confirmations: store.learning_proposal_confirmation_decisions.length,
  };
  const request = createRequestFromPreview({ store, session, preview });
  const approval = recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later export only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-01T21:16:00.000Z",
    audit: auditToStore(store),
  });
  const requestJson = JSON.stringify(approval.request);

  assertNoForbiddenFields(approval.request);
  assert.doesNotMatch(
    requestJson,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path/,
  );
  assert.equal(store.messages.length, before.messages);
  assert.equal(store.knowledge_items.length, before.knowledge);
  assert.equal(store.learning_proposals.length, before.proposals);
  assert.equal(store.change_previews.length, before.previews);
  assert.equal(store.learning_proposal_apply_requests.length, before.applyRequests);
  assert.equal(
    store.learning_proposal_confirmation_decisions.length,
    before.confirmations,
  );
});

test("report export request module has no real AI training vector hook file or platform side effects", () => {
  const source = readFileSync(
    "src/domain/learningReportExportRequest.js",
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
