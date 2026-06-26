import {
  customerSendExecutionFinalReviewRequestStatuses,
  readTenantCustomerSendExecutionFinalReviewRequests,
} from "./customerSendExecutionFinalReviewRequest.js";
import { customerSendExecutionFinalReviewPreflightStatuses } from "./customerSendExecutionFinalReviewPreflight.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewAuthorizationDecisions =
  Object.freeze({
    AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "authorize_for_future_customer_send_execution_final_review",
    REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST:
      "reject_customer_send_execution_final_review_request",
    BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST:
      "block_customer_send_execution_final_review_request",
    REVOKE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION:
      "revoke_customer_send_execution_final_review_authorization",
  });

export const customerSendExecutionFinalReviewAuthorizationStatuses =
  Object.freeze({
    AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "authorized_for_future_customer_send_execution_final_review",
    REJECTED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "rejected_before_customer_send_execution_final_review",
    BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "blocked_before_customer_send_execution_final_review",
    REVOKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "revoked_before_customer_send_execution_final_review",
  });

const decisionToStatus = Object.freeze({
  [customerSendExecutionFinalReviewAuthorizationDecisions
    .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW]:
    customerSendExecutionFinalReviewAuthorizationStatuses
      .AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  [customerSendExecutionFinalReviewAuthorizationDecisions
    .REJECT_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST]:
    customerSendExecutionFinalReviewAuthorizationStatuses
      .REJECTED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  [customerSendExecutionFinalReviewAuthorizationDecisions
    .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUEST]:
    customerSendExecutionFinalReviewAuthorizationStatuses
      .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  [customerSendExecutionFinalReviewAuthorizationDecisions
    .REVOKE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION]:
    customerSendExecutionFinalReviewAuthorizationStatuses
      .REVOKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
});

const forbiddenOutputFieldNames = Object.freeze([
  "message_id",
  "job_id",
  "task_id",
  "queue_id",
  "platform_request_id",
  "download_url",
  "attachment_url",
  "sent_at",
  "delivered_at",
  "queued_at",
  "started_at",
  "completed_at",
]);

const sideEffectFlags = Object.freeze({
  real_file_created: false,
  disk_report_written: false,
  export_job_created: false,
  queue_record_created: false,
  worker_started: false,
  customer_delivery_task_created: false,
  customer_attachment_created: false,
  access_link_created: false,
  platform_write_performed: false,
  customer_message_sent: false,
  platform_sync_performed: false,
  knowledge_updated: false,
  speech_samples_updated: false,
  rules_updated: false,
  merchant_config_updated: false,
  model_settings_updated: false,
  messages_written: false,
  real_model_network_called: false,
  real_training_started: false,
  vector_store_written: false,
  external_hooks_called: false,
});

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const requireDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (
    !Object.values(
      customerSendExecutionFinalReviewAuthorizationDecisions,
    ).includes(normalizedDecision)
  ) {
    throw new Error(
      "customer send execution final review authorization decision is not supported.",
    );
  }

  return normalizedDecision;
};

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `customer send execution final review authorization must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const createReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createRiskItem = ({ riskKey, severity, detail, sourceStep }) => ({
  risk_key: riskKey,
  severity,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const copyReason = (reason) =>
  createReason({
    reasonKey: reason.reason_key ?? reason.risk_key,
    severity: reason.severity,
    detail: reason.detail,
    sourceStep: reason.source_step,
  });

const copyRiskItem = (risk) =>
  createRiskItem({
    riskKey: risk.risk_key ?? risk.reason_key,
    severity: risk.severity,
    detail: risk.detail,
    sourceStep: risk.source_step,
  });

const isAuthorizeDecision = (decision) =>
  decision ===
  customerSendExecutionFinalReviewAuthorizationDecisions
    .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW;

const hasPendingFinalAuthorizationRequest = (request) =>
  request.request_status ===
  customerSendExecutionFinalReviewRequestStatuses
    .PENDING_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION;

const hasReadySourcePreflight = (request) =>
  request.source_final_review_preflight_visible === true &&
  request.source_final_review_preflight_summary?.preflight_status ===
    customerSendExecutionFinalReviewPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT &&
  request.source_final_review_preflight_summary?.failure_reason_count === 0 &&
  request.source_final_review_preflight_summary?.risk_item_count === 0;

const hasCleanRequestEvidence = (request) =>
  request.failure_reasons.length === 0 &&
  request.risk_items.length === 0 &&
  request.gate_reasons.length === 0 &&
  request.final_review_checks_satisfied === true &&
  request.audit_lock?.locked === true &&
  request.execution_lock?.locked === true &&
  request.send_lock?.locked === true;

const buildAuthorizationReasons = ({
  request,
  decision,
  riskAcknowledged,
  auditLockAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (!hasPendingFinalAuthorizationRequest(request)) {
    reasons.push(
      createReason({
        reasonKey:
          `customer_send_execution_final_review_request_status:${request.request_status}`,
        severity: "high",
        detail:
          "Only a pending Phase 2.48 final customer-send execution authorization request can be authorized.",
        sourceStep: "customer_send_execution_final_review_request",
      }),
    );
  }

  if (riskAcknowledged !== true || request.risk_acknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement on both the Phase 2.48 request and Phase 2.49 authorization decision is required.",
        sourceStep:
          "customer_send_execution_final_review_authorization_gate",
      }),
    );
  }

  if (auditLockAcknowledged !== true || request.audit_lock?.locked !== true) {
    reasons.push(
      createReason({
        reasonKey: "audit_lock:missing",
        severity: "high",
        detail:
          "The Phase 2.48 request must expose an audit lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_request",
      }),
    );
  }

  if (
    executionLockAcknowledged !== true ||
    request.execution_lock?.locked !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "execution_lock:missing",
        severity: "high",
        detail:
          "The Phase 2.48 request must expose an execution lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_request",
      }),
    );
  }

  if (sendLockAcknowledged !== true || request.send_lock?.locked !== true) {
    reasons.push(
      createReason({
        reasonKey: "send_lock:missing",
        severity: "high",
        detail:
          "The Phase 2.48 request must expose a send lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_request",
      }),
    );
  }

  if (!hasReadySourcePreflight(request)) {
    reasons.push(
      createReason({
        reasonKey: `customer_send_execution_final_review_preflight_status:${
          request.source_final_review_preflight_summary?.preflight_status ??
          "missing"
        }`,
        severity: "high",
        detail:
          "The upstream Phase 2.47 final review preflight must still be visible, ready, and clear before authorization can be recorded.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (!hasCleanRequestEvidence(request)) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_final_review_request_chain:incomplete_or_blocked",
        severity: "high",
        detail:
          "Failure reasons, risk items, gate reasons, unsatisfied checks, or missing locks keep the final review request non-authorizable.",
        sourceStep: "customer_send_execution_final_review_request",
      }),
    );
  }

  for (const reason of request.failure_reasons) {
    reasons.push(copyReason(reason));
  }

  for (const reason of request.gate_reasons) {
    reasons.push(copyReason(reason));
  }

  if (!isAuthorizeDecision(decision)) {
    reasons.push(
      createReason({
        reasonKey: `manual_final_review_authorization_decision:${decision}`,
        severity: "medium",
        detail:
          "The operator chose to reject, block, or revoke instead of authorizing future final customer-send execution review.",
        sourceStep:
          "customer_send_execution_final_review_authorization_gate",
      }),
    );
  }

  return [
    ...new Map(reasons.map((reason) => [reason.reason_key, reason])).values(),
  ];
};

const buildAuthorizationRiskItems = ({
  request,
  auditLockAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const risks = request.risk_items.map(copyRiskItem);

  if (auditLockAcknowledged !== true || request.audit_lock?.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_final_review_audit_lock_missing",
        severity: "high",
        detail:
          "The audit lock is missing or not acknowledged for Phase 2.49 authorization audit.",
        sourceStep: "audit_lock",
      }),
    );
  }

  if (
    executionLockAcknowledged !== true ||
    request.execution_lock?.locked !== true
  ) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_execution_lock_missing",
        severity: "high",
        detail:
          "The execution lock is missing or not acknowledged for Phase 2.49 authorization audit.",
        sourceStep: "execution_lock",
      }),
    );
  }

  if (sendLockAcknowledged !== true || request.send_lock?.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_final_review_send_lock_missing",
        severity: "high",
        detail:
          "The send lock is missing or not acknowledged for Phase 2.49 authorization audit.",
        sourceStep: "send_lock",
      }),
    );
  }

  return [
    ...new Map(risks.map((risk) => [risk.risk_key, risk])).values(),
  ];
};

const validateDecision = ({ decision, authorizationReasons, riskItems }) => {
  if (
    isAuthorizeDecision(decision) &&
    (authorizationReasons.length > 0 || riskItems.length > 0)
  ) {
    throw new Error(
      "customer send execution final review authorization cannot authorize until the Phase 2.48 request is pending final authorization, risk is acknowledged, audit/execution/send locks exist, failure reasons and risk items are empty, and the upstream Phase 2.47 preflight is still ready.",
    );
  }
};

const buildLockSnapshot = ({
  sourceLock,
  acknowledged,
  decision,
  status,
  request,
  authorizationReasons,
  fallbackStatus,
}) =>
  acknowledged === true
    ? {
        locked: sourceLock?.locked === true,
        status: sourceLock?.status ?? fallbackStatus,
        decision,
        authorization_status: status,
        source_request_status: request.request_status,
        acknowledged: true,
        authorization_reason_count: authorizationReasons.length,
        requires_future_real_customer_send_execution_recheck: true,
        label:
          sourceLock?.label ??
          "This lock is missing from the source request. Future real customer-send execution must remain blocked until the full tenant-scoped final review authorization chain is rechecked.",
      }
    : {
        locked: false,
        status: fallbackStatus,
        decision,
        authorization_status: status,
        source_request_status: request.request_status,
        acknowledged: false,
        authorization_reason_count: authorizationReasons.length,
        requires_future_real_customer_send_execution_recheck: true,
        label:
          "The operator did not acknowledge this lock. This Phase 2.49 record remains a gate-only audit record and cannot trigger send, delivery, or execution.",
      };

const requireAuthorizationReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    action: "customer_send_execution_final_review_authorizations.read",
    resourceType: "customer_send_execution_final_review_authorizations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_authorizations",
    ),
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    resourceType: "customer_send_execution_final_review_authorizations",
  });
};

const toRequestSummary = (request) => ({
  customer_send_execution_final_review_request_id:
    request.customer_send_execution_final_review_request_id,
  customer_send_execution_final_review_preflight_id:
    request.customer_send_execution_final_review_preflight_id,
  request_status: request.request_status,
  decision: request.decision,
  risk_acknowledged: request.risk_acknowledged,
  failure_reason_count: request.failure_reasons.length,
  risk_item_count: request.risk_items.length,
  gate_reason_count: request.gate_reasons.length,
  final_review_checks_satisfied: request.final_review_checks_satisfied,
  source_final_review_preflight_visible:
    request.source_final_review_preflight_visible,
  source_final_review_preflight_status:
    request.source_final_review_preflight_summary?.preflight_status ??
    "missing",
  audit_lock_recorded: request.audit_lock?.locked === true,
  execution_lock_recorded: request.execution_lock?.locked === true,
  send_lock_recorded: request.send_lock?.locked === true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachAuthorizationReadModel = ({ authorization, requestsById }) => {
  const request =
    requestsById[
      authorization.customer_send_execution_final_review_request_id
    ] ?? null;

  return {
    ...authorization,
    source_final_review_request_visible: Boolean(request),
    source_final_review_request_summary: request
      ? toRequestSummary(request)
      : null,
    final_review_authorization_decision_only: true,
    execution_lock_audit_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordCustomerSendExecutionFinalReviewAuthorizationDecision = ({
  context,
  store,
  customerSendExecutionFinalReviewRequestId,
  decision =
    customerSendExecutionFinalReviewAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
  decisionReason,
  riskAcknowledged = false,
  auditLockAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
  createdAt = new Date().toISOString(),
  packageGeneratedAt = createdAt,
  finalOverviewGeneratedAt = packageGeneratedAt,
  acceptanceSnapshotCreatedAt = packageGeneratedAt,
  preflightCreatedAt = acceptanceSnapshotCreatedAt,
  confirmationCreatedAt = preflightCreatedAt,
  handoffCreatedAt = confirmationCreatedAt,
  snapshotCreatedAt = handoffCreatedAt,
  packageCreatedAt = snapshotCreatedAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedRequestId = requireString(
    customerSendExecutionFinalReviewRequestId,
    "customerSendExecutionFinalReviewRequestId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedReason = requireString(decisionReason, "decisionReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions.WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    action: "customer_send_execution_final_review_authorizations.record",
    resourceType: "customer_send_execution_final_review_authorizations",
    resourceId: normalizedRequestId,
    audit,
  });

  const visibleRequests = readTenantCustomerSendExecutionFinalReviewRequests({
    context: authenticatedContext,
    store,
    createdAt: normalizedCreatedAt,
    packageGeneratedAt,
    finalOverviewGeneratedAt,
    acceptanceSnapshotCreatedAt,
    preflightCreatedAt,
    confirmationCreatedAt,
    handoffCreatedAt,
    snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).requests;
  const request = visibleRequests.find(
    (record) =>
      record.customer_send_execution_final_review_request_id ===
      normalizedRequestId,
  );

  if (!request) {
    throw new Error(
      "customer send execution final review request was not found for the current tenant.",
    );
  }

  const authorizationStatus = decisionToStatus[normalizedDecision];
  const authorizationReasons = buildAuthorizationReasons({
    request,
    decision: normalizedDecision,
    riskAcknowledged,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
  });
  const riskItems = buildAuthorizationRiskItems({
    request,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
  });

  validateDecision({
    decision: normalizedDecision,
    authorizationReasons,
    riskItems,
  });

  const authorizations = recordsFor(
    store,
    "customer_send_execution_final_review_authorizations",
  );
  const authorizationId = createScopedId(
    "customer_send_execution_final_review_authorization",
    [
      authenticatedContext.tenant_id,
      normalizedRequestId,
      normalizedDecision,
      authorizations.length + 1,
    ],
    authorizations,
  );
  const authorizationRecord = {
    id: authorizationId,
    customer_send_execution_final_review_authorization_id:
      authorizationId,
    tenant_id: authenticatedContext.tenant_id,
    customer_send_execution_final_review_request_id:
      request.customer_send_execution_final_review_request_id,
    decision: normalizedDecision,
    authorization_status: authorizationStatus,
    authorized_by: authenticatedContext.user_id,
    decision_reason: normalizedReason,
    risk_acknowledged: riskAcknowledged === true,
    audit_lock: buildLockSnapshot({
      sourceLock: request.audit_lock,
      acknowledged: auditLockAcknowledged,
      decision: normalizedDecision,
      status: authorizationStatus,
      request,
      authorizationReasons,
      fallbackStatus:
        "missing_customer_send_execution_final_review_authorization_audit_lock",
    }),
    execution_lock: buildLockSnapshot({
      sourceLock: request.execution_lock,
      acknowledged: executionLockAcknowledged,
      decision: normalizedDecision,
      status: authorizationStatus,
      request,
      authorizationReasons,
      fallbackStatus:
        "missing_customer_send_execution_final_review_authorization_execution_lock",
    }),
    send_lock: buildLockSnapshot({
      sourceLock: request.send_lock,
      acknowledged: sendLockAcknowledged,
      decision: normalizedDecision,
      status: authorizationStatus,
      request,
      authorizationReasons,
      fallbackStatus:
        "missing_customer_send_execution_final_review_authorization_send_lock",
    }),
    failure_reasons: authorizationReasons,
    risk_items: riskItems,
    request_status_at_decision: request.request_status,
    source_final_review_preflight_id:
      request.customer_send_execution_final_review_preflight_id,
    source_final_review_preflight_status:
      request.source_final_review_preflight_summary?.preflight_status ??
      "missing",
    source_request_risk_acknowledged: request.risk_acknowledged,
    source_request_audit_lock_recorded: request.audit_lock?.locked === true,
    source_request_execution_lock_recorded:
      request.execution_lock?.locked === true,
    source_request_send_lock_recorded: request.send_lock?.locked === true,
    created_at: normalizedCreatedAt,
    authorization_gate_only: true,
    final_review_authorization_decision_only: true,
    execution_lock_audit_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer-send execution final review authorization decision only records a human gate and audit/execution/send lock audit. It does not send customer messages, create real execution requests, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, execute, call AI, run Hooks, train, write vectors, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(authorizationRecord);
  authorizations.push(authorizationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action:
      "customer_send_execution_final_review_authorizations.recorded",
    resource_type: "customer_send_execution_final_review_authorizations",
    resource_id: authorizationId,
    detail: {
      customer_send_execution_final_review_request_id:
        request.customer_send_execution_final_review_request_id,
      decision: normalizedDecision,
      authorization_status: authorizationStatus,
      risk_acknowledged: riskAcknowledged === true,
      audit_lock_recorded: authorizationRecord.audit_lock.locked,
      execution_lock_recorded: authorizationRecord.execution_lock.locked,
      send_lock_recorded: authorizationRecord.send_lock.locked,
      authorization_gate_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      customer_message_sent: false,
      platform_write_performed: false,
      platform_sync_performed: false,
      customer_delivery_task_created: false,
      customer_attachment_created: false,
      access_link_created: false,
      real_file_created: false,
      disk_report_written: false,
      export_job_created: false,
      queue_record_created: false,
      worker_started: false,
      knowledge_updated: false,
      speech_samples_updated: false,
      rules_updated: false,
      merchant_config_updated: false,
      model_settings_updated: false,
      messages_written: false,
      real_model_network_called: false,
      real_training_started: false,
      vector_store_written: false,
      external_hooks_called: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    authorization_decision: authorizationRecord,
    authorization_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};

export const readTenantCustomerSendExecutionFinalReviewAuthorizationDecisions =
  ({
    context,
    store,
    createdAt = new Date().toISOString(),
    packageGeneratedAt = createdAt,
    finalOverviewGeneratedAt = packageGeneratedAt,
    acceptanceSnapshotCreatedAt = packageGeneratedAt,
    preflightCreatedAt = acceptanceSnapshotCreatedAt,
    confirmationCreatedAt = preflightCreatedAt,
    handoffCreatedAt = confirmationCreatedAt,
    snapshotCreatedAt = handoffCreatedAt,
    packageCreatedAt = snapshotCreatedAt,
    customerDeliveryPackageCreatedAt = packageCreatedAt,
    overviewCreatedAt = customerDeliveryPackageCreatedAt,
    audit,
    redactionTextSamples = [],
  }) => {
    const authenticatedContext = requireAuthenticatedContext(context);
    const authorizations = requireAuthorizationReadAccess({
      context: authenticatedContext,
      store,
      audit,
    });
    const requests = readTenantCustomerSendExecutionFinalReviewRequests({
      context: authenticatedContext,
      store,
      createdAt,
      packageGeneratedAt,
      finalOverviewGeneratedAt,
      acceptanceSnapshotCreatedAt,
      preflightCreatedAt,
      confirmationCreatedAt,
      handoffCreatedAt,
      snapshotCreatedAt,
      packageCreatedAt,
      customerDeliveryPackageCreatedAt,
      overviewCreatedAt,
      audit,
      redactionTextSamples,
    }).requests;
    const requestsById = Object.fromEntries(
      requests.map((request) => [
        request.customer_send_execution_final_review_request_id,
        request,
      ]),
    );

    return {
      tenant_id: authenticatedContext.tenant_id,
      authorization_decisions: authorizations
        .map((authorization) =>
          attachAuthorizationReadModel({ authorization, requestsById }),
        )
        .sort(sortByCreatedAtDesc),
      authorization_gate_only: true,
      final_review_authorization_decision_only: true,
      execution_lock_audit_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      no_real_customer_send_actions_available: true,
      no_real_customer_delivery_actions_available: true,
    };
  };
