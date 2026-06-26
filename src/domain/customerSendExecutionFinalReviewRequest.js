import {
  customerSendExecutionFinalReviewPreflightStatuses,
  readTenantCustomerSendExecutionFinalReviewPreflights,
} from "./customerSendExecutionFinalReviewPreflight.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewRequestDecisions =
  Object.freeze({
    REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION:
      "request_final_customer_send_execution_authorization",
    RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "return_customer_send_execution_final_review",
    BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "block_customer_send_execution_final_review",
    CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW:
      "cancel_customer_send_execution_final_review",
  });

export const customerSendExecutionFinalReviewRequestStatuses =
  Object.freeze({
    PENDING_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION:
      "pending_final_customer_send_execution_authorization",
    RETURNED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION:
      "returned_before_final_customer_send_execution_authorization",
    BLOCKED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION:
      "blocked_before_final_customer_send_execution_authorization",
    CANCELLED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION:
      "cancelled_before_final_customer_send_execution_authorization",
  });

const decisionToStatus = Object.freeze({
  [customerSendExecutionFinalReviewRequestDecisions
    .REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION]:
    customerSendExecutionFinalReviewRequestStatuses
      .PENDING_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  [customerSendExecutionFinalReviewRequestDecisions
    .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW]:
    customerSendExecutionFinalReviewRequestStatuses
      .RETURNED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  [customerSendExecutionFinalReviewRequestDecisions
    .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW]:
    customerSendExecutionFinalReviewRequestStatuses
      .BLOCKED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
  [customerSendExecutionFinalReviewRequestDecisions
    .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW]:
    customerSendExecutionFinalReviewRequestStatuses
      .CANCELLED_BEFORE_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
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
      customerSendExecutionFinalReviewRequestDecisions,
    ).includes(normalizedDecision)
  ) {
    throw new Error(
      "customer send execution final review request decision is not supported.",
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
          `customer send execution final review request must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const isAuthorizationRequestDecision = (decision) =>
  decision ===
  customerSendExecutionFinalReviewRequestDecisions
    .REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION;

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

const finalReviewChecksSatisfied = (preflight) =>
  preflight.final_review_checks.every((check) =>
    ["ready", "protected"].includes(check.check_status) ||
    check.check_status.startsWith("ready_for_"),
  );

const preflightCanRequestAuthorization = (preflight) =>
  preflight.preflight_status ===
    customerSendExecutionFinalReviewPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT &&
  preflight.failure_reasons.length === 0 &&
  preflight.risk_items.length === 0 &&
  preflight.audit_lock?.locked === true &&
  preflight.execution_lock?.locked === true &&
  preflight.send_lock?.locked === true &&
  finalReviewChecksSatisfied(preflight);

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

const buildGateReasons = ({
  preflight,
  decision,
  riskAcknowledged,
  auditLockAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (
    preflight.preflight_status !==
    customerSendExecutionFinalReviewPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT
  ) {
    reasons.push(
      createReason({
        reasonKey:
          `customer_send_execution_final_review_preflight_status:${preflight.preflight_status}`,
        severity:
          preflight.preflight_status ===
          customerSendExecutionFinalReviewPreflightStatuses
            .BLOCKED_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT
            ? "high"
            : "medium",
        detail:
          "Only a ready Phase 2.47 final review preflight can request final customer-send execution authorization.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (preflight.failure_reasons.length > 0) {
    reasons.push(
      createReason({
        reasonKey: "customer_send_execution_final_review_failure_reasons",
        severity: preflight.failure_reasons.some(
          (reason) => reason.severity === "high",
        )
          ? "high"
          : "medium",
        detail:
          "The Phase 2.47 preflight still has failure reasons; this gate records the issue without repairing evidence.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (preflight.risk_items.length > 0) {
    reasons.push(
      createReason({
        reasonKey: "customer_send_execution_final_review_risk_items",
        severity: preflight.risk_items.some((risk) => risk.severity === "high")
          ? "high"
          : "medium",
        detail:
          "The Phase 2.47 preflight still has risk items; authorization request must remain blocked.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (finalReviewChecksSatisfied(preflight) !== true) {
    reasons.push(
      createReason({
        reasonKey: "customer_send_execution_final_review_checks_unsatisfied",
        severity: "high",
        detail:
          "All Phase 2.47 final review checks must be ready or protected before authorization can be requested.",
        sourceStep: "final_review_checks",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before recording a pending final customer-send execution authorization request.",
        sourceStep: "customer_send_execution_final_review_authorization_gate",
      }),
    );
  }

  if (
    auditLockAcknowledged !== true ||
    preflight.audit_lock?.locked !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "audit_lock:missing",
        severity: "high",
        detail:
          "The Phase 2.47 preflight must expose an audit lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (
    executionLockAcknowledged !== true ||
    preflight.execution_lock?.locked !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "execution_lock:missing",
        severity: "high",
        detail:
          "The Phase 2.47 preflight must expose an execution lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (
    sendLockAcknowledged !== true ||
    preflight.send_lock?.locked !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "send_lock:missing",
        severity: "high",
        detail:
          "The Phase 2.47 preflight must expose a send lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (!isAuthorizationRequestDecision(decision)) {
    reasons.push(
      createReason({
        reasonKey: `manual_final_review_gate_decision:${decision}`,
        severity: "medium",
        detail:
          "The operator chose to return, block, or cancel instead of requesting final customer-send execution authorization.",
        sourceStep: "customer_send_execution_final_review_authorization_gate",
      }),
    );
  }

  return reasons;
};

const validateDecision = ({ decision, gateReasons }) => {
  if (isAuthorizationRequestDecision(decision) && gateReasons.length > 0) {
    throw new Error(
      "customer send execution final review request cannot enter pending authorization until the Phase 2.47 preflight is ready, failure reasons and risk items are empty, risk is acknowledged, audit/execution/send locks exist, and final review checks are satisfied.",
    );
  }
};

const buildLockSnapshot = ({
  sourceLock,
  acknowledged,
  decision,
  requestStatus,
  fallbackStatus,
}) => ({
  locked: sourceLock?.locked === true && acknowledged === true,
  status:
    sourceLock?.locked === true && acknowledged === true
      ? sourceLock.status
      : fallbackStatus,
  decision,
  request_status: requestStatus,
  acknowledged: acknowledged === true,
  requires_future_real_customer_send_execution_recheck: true,
  label:
    sourceLock?.label ??
    "The source lock is missing. Future real customer-send execution must remain blocked until the full tenant-scoped final review chain is rechecked.",
});

const requireRequestReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    action: "customer_send_execution_final_review_requests.read",
    resourceType: "customer_send_execution_final_review_requests",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_requests",
    ),
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    resourceType: "customer_send_execution_final_review_requests",
  });
};

const toPreflightSummary = (preflight) => ({
  customer_send_execution_final_review_preflight_id:
    preflight.customer_send_execution_final_review_preflight_id,
  customer_send_execution_overview_confirmation_evidence_package_id:
    preflight.customer_send_execution_overview_confirmation_evidence_package_id,
  preflight_status: preflight.preflight_status,
  failure_reason_count: preflight.failure_reasons.length,
  risk_item_count: preflight.risk_items.length,
  final_review_check_count: preflight.final_review_checks.length,
  audit_lock_locked: preflight.audit_lock?.locked === true,
  execution_lock_locked: preflight.execution_lock?.locked === true,
  send_lock_locked: preflight.send_lock?.locked === true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachRequestReadModel = ({ request, preflightsById }) => {
  const preflight =
    preflightsById[
      request.customer_send_execution_final_review_preflight_id
    ] ?? null;

  return {
    ...request,
    source_final_review_preflight_visible: Boolean(preflight),
    source_final_review_preflight_summary: preflight
      ? toPreflightSummary(preflight)
      : null,
    final_review_authorization_gate_only: true,
    customer_send_execution_final_review_request_placeholder_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordCustomerSendExecutionFinalReviewRequest = ({
  context,
  store,
  customerSendExecutionFinalReviewPreflightId,
  decision =
    customerSendExecutionFinalReviewRequestDecisions
      .REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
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
  const normalizedPreflightId = requireString(
    customerSendExecutionFinalReviewPreflightId,
    "customerSendExecutionFinalReviewPreflightId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedReason = requireString(decisionReason, "decisionReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions.WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    action: "customer_send_execution_final_review_requests.record",
    resourceType: "customer_send_execution_final_review_requests",
    resourceId: normalizedPreflightId,
    audit,
  });

  const preflight = readTenantCustomerSendExecutionFinalReviewPreflights({
    context: authenticatedContext,
    store,
    generatedAt: normalizedCreatedAt,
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
  }).preflights.find(
    (record) =>
      record.customer_send_execution_final_review_preflight_id ===
      normalizedPreflightId,
  );

  if (!preflight) {
    throw new Error(
      "customer send execution final review preflight was not found for the current tenant.",
    );
  }

  const gateReasons = buildGateReasons({
    preflight,
    decision: normalizedDecision,
    riskAcknowledged,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
  });

  validateDecision({
    decision: normalizedDecision,
    gateReasons,
  });

  const requests = recordsFor(
    store,
    "customer_send_execution_final_review_requests",
  );
  const existingRequest = requests.find(
    (record) =>
      record.tenant_id === authenticatedContext.tenant_id &&
      record.customer_send_execution_final_review_preflight_id ===
        normalizedPreflightId,
  );

  if (existingRequest) {
    throw new Error(
      "customer send execution final review preflight already has a gate request record.",
    );
  }

  const requestStatus = decisionToStatus[normalizedDecision];
  const requestId = createScopedId(
    "customer_send_execution_final_review_request",
    [
      authenticatedContext.tenant_id,
      normalizedPreflightId,
      normalizedDecision,
      requests.length + 1,
    ],
    requests,
  );
  const requestRecord = {
    id: requestId,
    customer_send_execution_final_review_request_id: requestId,
    tenant_id: authenticatedContext.tenant_id,
    customer_send_execution_final_review_preflight_id:
      preflight.customer_send_execution_final_review_preflight_id,
    decision: normalizedDecision,
    request_status: requestStatus,
    requested_by: authenticatedContext.user_id,
    decision_reason: normalizedReason,
    risk_acknowledged: riskAcknowledged === true,
    audit_lock: buildLockSnapshot({
      sourceLock: preflight.audit_lock,
      acknowledged: auditLockAcknowledged,
      decision: normalizedDecision,
      requestStatus,
      fallbackStatus: "missing_customer_send_execution_final_review_audit_lock",
    }),
    execution_lock: buildLockSnapshot({
      sourceLock: preflight.execution_lock,
      acknowledged: executionLockAcknowledged,
      decision: normalizedDecision,
      requestStatus,
      fallbackStatus:
        "missing_customer_send_execution_final_review_execution_lock",
    }),
    send_lock: buildLockSnapshot({
      sourceLock: preflight.send_lock,
      acknowledged: sendLockAcknowledged,
      decision: normalizedDecision,
      requestStatus,
      fallbackStatus: "missing_customer_send_execution_final_review_send_lock",
    }),
    failure_reasons: preflight.failure_reasons.map(copyReason),
    risk_items: preflight.risk_items.map(copyRiskItem),
    gate_reasons: gateReasons,
    preflight_status_at_decision: preflight.preflight_status,
    final_review_checks_satisfied: finalReviewChecksSatisfied(preflight),
    source_final_review_check_count: preflight.final_review_checks.length,
    created_at: normalizedCreatedAt,
    final_review_authorization_gate_only: true,
    customer_send_execution_final_review_request_placeholder_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer-send execution final review request only records a placeholder and manual authorization gate. It does not send customer messages, create execution tasks, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, execute, call AI, run Hooks, train, write vectors, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(requestRecord);
  requests.push(requestRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "customer_send_execution_final_review_requests.recorded",
    resource_type: "customer_send_execution_final_review_requests",
    resource_id: requestId,
    detail: {
      customer_send_execution_final_review_preflight_id:
        preflight.customer_send_execution_final_review_preflight_id,
      decision: normalizedDecision,
      request_status: requestStatus,
      risk_acknowledged: riskAcknowledged === true,
      audit_lock_recorded: requestRecord.audit_lock.locked,
      execution_lock_recorded: requestRecord.execution_lock.locked,
      send_lock_recorded: requestRecord.send_lock.locked,
      final_review_authorization_gate_only: true,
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
    request: requestRecord,
    final_review_authorization_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};

export const readTenantCustomerSendExecutionFinalReviewRequests = ({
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
  const requests = requireRequestReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const preflights = readTenantCustomerSendExecutionFinalReviewPreflights({
    context: authenticatedContext,
    store,
    generatedAt: createdAt,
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
  }).preflights;
  const preflightsById = Object.fromEntries(
    preflights.map((preflight) => [
      preflight.customer_send_execution_final_review_preflight_id,
      preflight,
    ]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    requests: requests
      .map((request) =>
        attachRequestReadModel({ request, preflightsById }),
      )
      .sort(sortByCreatedAtDesc),
    final_review_authorization_gate_only: true,
    customer_send_execution_final_review_request_placeholder_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};
