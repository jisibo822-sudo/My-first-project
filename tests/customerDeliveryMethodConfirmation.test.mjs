import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerDeliveryMethodStatuses,
  customerDeliveryMethodTypes,
  readTenantCustomerDeliveryMethodConfirmations,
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

const OVERVIEW_TIME = "2026-01-07T00:35:00.000Z";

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
    createdAt: "2026-01-07T00:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    createdAt: "2026-01-07T00:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-07T00:05:00.000Z",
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
    createdAt: "2026-01-07T00:10:00.000Z",
    audit: auditToStore(store),
  });
};

const seedCompleteReportPreview = ({ store, session, conversationId }) => {
  seedReviewedProposal({ store, session, conversationId });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-07T00:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-07T00:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed only for future execution review.",
    riskAcknowledged: true,
    createdAt: "2026-01-07T00:13:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-07T00:14:00.000Z",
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
    createdAt: "2026-01-07T00:15:00.000Z",
    audit: auditToStore(store),
  }).request;

  recordReportExportApprovalDecision({
    context: session,
    store,
    reportExportRequestId: request.id,
    decision: reportExportApprovalDecisions.APPROVE,
    approvalReason: "Approved for later export plan preview only.",
    riskAcknowledged: true,
    decidedAt: "2026-01-07T00:16:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantReportExportPlans({
    context: session,
    store,
    generatedAt: "2026-01-07T00:17:00.000Z",
    audit: auditToStore(store),
  }).plans[0];
};

const seedConfirmedPlan = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  const plan = seedPlan({ store, session, conversationId });

  recordReportExportPlanConfirmation({
    context: session,
    store,
    exportPlanId: plan.export_plan_id,
    decision:
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    decisionReason: "Human plan confirmation reason.",
    riskAcknowledged: true,
    createdAt: "2026-01-07T00:18:00.000Z",
    planGeneratedAt: "2026-01-07T00:17:00.000Z",
    audit: auditToStore(store),
  });
};

const seedExecutionRequest = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  seedConfirmedPlan({ store, session, conversationId });
  const preflight = readTenantReportExportExecutionPreflights({
    context: session,
    store,
    createdAt: "2026-01-07T00:19:00.000Z",
    audit: auditToStore(store),
  }).preflights[0];

  return createReportExportExecutionRequest({
    context: session,
    store,
    exportExecutionPreflightId: preflight.export_execution_preflight_id,
    requestReason: "Future execution request placeholder only.",
    secondAuthorizationRequired: true,
    createdAt: "2026-01-07T00:20:00.000Z",
    preflightCreatedAt: "2026-01-07T00:19:00.000Z",
    audit: auditToStore(store),
  }).request;
};

const seedAuthorizedChain = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  const request = seedExecutionRequest({
    store,
    session,
    conversationId,
  });

  recordReportExportExecutionAuthorizationDecision({
    context: session,
    store,
    exportExecutionRequestId: request.export_execution_request_id,
    authorizationDecision:
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION,
    authorizationReason: "Human authorization reason.",
    riskAcknowledged: true,
    createdAt: "2026-01-07T00:22:00.000Z",
    preflightCreatedAt: "2026-01-07T00:19:00.000Z",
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
    createdAt: "2026-01-07T00:36:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmation;

const recordMethodConfirmation = ({
  store,
  session,
  handoffConfirmation,
  deliveryMethodStatus =
    customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
  deliveryMethodType = customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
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
    deliveryMethodType,
    confirmationReason: `Human ${deliveryMethodStatus} reason.`,
    customerContactReviewed,
    deliveryInstructionsReviewed,
    deliveryLockAcknowledged,
    createdAt: "2026-01-07T00:37:00.000Z",
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  });

const seedConfirmedHandoff = ({
  store,
  session,
  conversationId = "conversation_alpha_booking",
}) => {
  seedAuthorizedChain({ store, session, conversationId });
  return recordHandoffConfirmation({
    store,
    session,
    overview: readOverview({ store, session }),
  });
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

test("customer delivery method status and type values stay placeholder-only", () => {
  assert.deepEqual(
    Object.values(customerDeliveryMethodStatuses).sort(),
    [
      "blocked_before_customer_delivery",
      "cancelled_before_customer_delivery",
      "method_confirmed_for_future_review",
      "waiting_for_customer_method_review",
    ],
  );
  assert.deepEqual(
    Object.values(customerDeliveryMethodTypes).sort(),
    [
      "manual_review_required",
      "offline_customer_contact",
      "platform_delivery_later",
    ],
  );

  const forbiddenValues = [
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
  ];

  assert.equal(
    Object.values(customerDeliveryMethodStatuses).some((status) =>
      forbiddenValues.includes(status),
    ),
    false,
  );
});

test("customer delivery method confirmations are tenant-scoped and hidden across tenants", () => {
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

  const alphaHandoff = seedConfirmedHandoff({
    store,
    session: alphaSession,
  });
  const betaHandoff = seedConfirmedHandoff({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  recordMethodConfirmation({
    store,
    session: alphaSession,
    handoffConfirmation: alphaHandoff,
  });
  recordMethodConfirmation({
    store,
    session: betaSession,
    handoffConfirmation: betaHandoff,
    deliveryMethodStatus:
      customerDeliveryMethodStatuses.WAITING_FOR_CUSTOMER_METHOD_REVIEW,
  });

  const alphaRows = readTenantCustomerDeliveryMethodConfirmations({
    context: alphaSession,
    store,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;
  const betaRows = readTenantCustomerDeliveryMethodConfirmations({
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
      recordCustomerDeliveryMethodConfirmation({
        context: betaSession,
        store,
        exportHandoffConfirmationId:
          alphaHandoff.export_handoff_confirmation_id,
        deliveryMethodStatus:
          customerDeliveryMethodStatuses.BLOCKED_BEFORE_CUSTOMER_DELIVERY,
        deliveryMethodType:
          customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
        confirmationReason: "Cross-tenant write must fail.",
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /export handoff confirmation was not found for the current tenant/,
  );
});

test("missing permissions block creating and reading customer delivery method confirmations", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const handoffConfirmation = seedConfirmedHandoff({
    store,
    session: adminSession,
  });

  store.roles.push({
    id: "role_alpha_without_delivery_method",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Delivery Method",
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
      permissions.READ_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
      permissions.WRITE_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_delivery_method",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Delivery Method",
    email: "alpha-without-delivery-method@example.test",
    phone: "",
    role_ids: ["role_alpha_without_delivery_method"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noMethodSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_delivery_method",
    roleIds: ["role_alpha_without_delivery_method"],
  });

  assert.throws(
    () =>
      recordCustomerDeliveryMethodConfirmation({
        context: noMethodSession,
        store,
        exportHandoffConfirmationId:
          handoffConfirmation.export_handoff_confirmation_id,
        deliveryMethodStatus:
          customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
        deliveryMethodType:
          customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
        confirmationReason: "Missing permission.",
        customerContactReviewed: true,
        deliveryInstructionsReviewed: true,
        overviewCreatedAt: OVERVIEW_TIME,
        audit: auditToStore(store),
      }),
    /missing permission: customer_delivery_method_confirmations:write/,
  );
  assert.throws(
    () =>
      readTenantCustomerDeliveryMethodConfirmations({
        context: noMethodSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: customer_delivery_method_confirmations:read/,
  );
  assert.equal(store.customer_delivery_method_confirmations.length, 0);
});

test("only confirm-for-future-delivery-review handoff confirmations can confirm customer delivery method", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const handoffConfirmation = seedConfirmedHandoff({ store, session });
  const result = recordMethodConfirmation({
    store,
    session,
    handoffConfirmation,
    deliveryMethodType:
      customerDeliveryMethodTypes.OFFLINE_CUSTOMER_CONTACT,
  });

  assert.equal(
    result.confirmation.delivery_method_status,
    "method_confirmed_for_future_review",
  );
  assert.equal(result.confirmation.customer_contact_reviewed, true);
  assert.equal(result.confirmation.delivery_instructions_reviewed, true);
  assert.equal(result.confirmation.delivery_lock.locked, true);
  assert.equal(result.confirmation.deliverable_now, false);
  assert.equal(result.confirmation.executable_now, false);
  assert.equal(result.customer_delivery_task_created, false);
});

test("return block and cancel handoff confirmations cannot confirm method but can wait block or cancel", () => {
  const cases = [
    {
      sourceDecision:
        reportExportHandoffConfirmationDecisions.RETURN_FOR_REVISION,
      allowedStatus:
        customerDeliveryMethodStatuses.WAITING_FOR_CUSTOMER_METHOD_REVIEW,
    },
    {
      sourceDecision:
        reportExportHandoffConfirmationDecisions.BLOCK_BEFORE_DELIVERY,
      allowedStatus:
        customerDeliveryMethodStatuses.BLOCKED_BEFORE_CUSTOMER_DELIVERY,
    },
    {
      sourceDecision:
        reportExportHandoffConfirmationDecisions.CANCEL_BEFORE_DELIVERY,
      allowedStatus:
        customerDeliveryMethodStatuses.CANCELLED_BEFORE_CUSTOMER_DELIVERY,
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
      overview: readOverview({ store, session }),
      decision: item.sourceDecision,
      merchantSummaryAcknowledged: false,
      riskAcknowledged: false,
    });

    assert.throws(
      () => recordMethodConfirmation({ store, session, handoffConfirmation }),
      /customer delivery method cannot be confirmed/,
      item.sourceDecision,
    );

    const result = recordMethodConfirmation({
      store,
      session,
      handoffConfirmation,
      deliveryMethodStatus: item.allowedStatus,
      customerContactReviewed: false,
      deliveryInstructionsReviewed: false,
    }).confirmation;

    assert.equal(result.delivery_method_status, item.allowedStatus);
    assert.equal(result.waiting_or_blocking_reasons.length > 0, true);
    assert.equal(result.deliverable_now, false);
  }
});

test("missing customer contact instructions delivery lock or complete chain blocks method confirmation", () => {
  const cases = [
    {
      label: "customer-contact",
      params: { customerContactReviewed: false },
      reason: "customer_contact_review:missing",
    },
    {
      label: "delivery-instructions",
      params: { deliveryInstructionsReviewed: false },
      reason: "delivery_instructions_review:missing",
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
    const handoffConfirmation = seedConfirmedHandoff({ store, session });

    assert.throws(
      () =>
        recordMethodConfirmation({
          store,
          session,
          handoffConfirmation,
          ...item.params,
        }),
      /customer delivery method cannot be confirmed/,
      item.label,
    );

    const blocked = recordMethodConfirmation({
      store,
      session,
      handoffConfirmation,
      deliveryMethodStatus:
        customerDeliveryMethodStatuses.BLOCKED_BEFORE_CUSTOMER_DELIVERY,
      ...item.params,
    }).confirmation;

    assert.equal(
      blocked.waiting_or_blocking_reasons.some(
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
  const incompleteHandoff = seedConfirmedHandoff({
    store: incompleteStore,
    session: incompleteSession,
  });
  incompleteStore.report_export_handoff_confirmations[0]
    .blocking_or_return_reasons.push({
      reason_key: "manual_incomplete_chain",
      severity: "high",
      detail: "Injected incomplete chain for deterministic boundary test.",
      source_step: "test_boundary",
    });

  assert.throws(
    () =>
      recordMethodConfirmation({
        store: incompleteStore,
        session: incompleteSession,
        handoffConfirmation: incompleteHandoff,
      }),
    /customer delivery method cannot be confirmed/,
  );
});

test("method confirm wait block and cancel only write placeholder read models without side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const handoffConfirmation = seedConfirmedHandoff({ store, session });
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

  for (const status of Object.values(customerDeliveryMethodStatuses)) {
    recordMethodConfirmation({
      store,
      session,
      handoffConfirmation,
      deliveryMethodStatus: status,
      deliveryMethodType:
        customerDeliveryMethodTypes.PLATFORM_DELIVERY_LATER,
    });
  }

  const rows = readTenantCustomerDeliveryMethodConfirmations({
    context: session,
    store,
    overviewCreatedAt: OVERVIEW_TIME,
    audit: auditToStore(store),
  }).confirmations;
  const rowsJson = JSON.stringify(rows);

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
  assert.equal(store.customer_delivery_method_confirmations.length, 4);

  for (const row of rows) {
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
    rowsJson,
    /export_url|download_url|send_url|file_path|pdf_path|docx_path|html_path|job_id|attachment_url|customer_link/,
  );
});

test("customer delivery method confirmations do not expose effective timestamp fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const handoffConfirmation = seedConfirmedHandoff({ store, session });
  const confirmation = recordMethodConfirmation({
    store,
    session,
    handoffConfirmation,
  }).confirmation;

  assertNoForbiddenFields(confirmation);
});

test("customer delivery method module has no real AI training vector hook file platform or queue execution code", () => {
  const source = readFileSync(
    "src/domain/customerDeliveryMethodConfirmation.js",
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
