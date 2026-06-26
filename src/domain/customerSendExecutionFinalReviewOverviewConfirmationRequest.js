import {
  customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationPreflights,
} from "./customerSendExecutionFinalReviewOverviewConfirmationPreflight.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions =
  Object.freeze({
    REQUEST_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION:
      "request_customer_send_execution_final_review_overview_confirmation_authorization",
    RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT:
      "return_customer_send_execution_final_review_overview_confirmation_preflight",
    BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT:
      "block_customer_send_execution_final_review_overview_confirmation_preflight",
    CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT:
      "cancel_customer_send_execution_final_review_overview_confirmation_preflight",
  });

export const customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses =
  Object.freeze({
    PENDING_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION:
      "pending_customer_send_execution_final_review_overview_confirmation_authorization",
    RETURNED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION:
      "returned_before_customer_send_execution_final_review_overview_confirmation_authorization",
    BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION:
      "blocked_before_customer_send_execution_final_review_overview_confirmation_authorization",
    CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION:
      "cancelled_before_customer_send_execution_final_review_overview_confirmation_authorization",
  });

const decisionToStatus = Object.freeze({
  [customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
    .REQUEST_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION]:
    customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
      .PENDING_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
  [customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
    .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT]:
    customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
      .RETURNED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
  [customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
    .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT]:
    customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
      .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
  [customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
    .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT]:
    customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
      .CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
});

const forbiddenOutputFieldNames = Object.freeze([
  "effective_timestamp",
  "effective_at",
  "platform_message_id",
  "delivery_id",
  "queue_job_id",
  "message_id",
  "job_id",
  "task_id",
  "queue_id",
  "platform_request_id",
  "download_url",
  "attachment_url",
  "file_path",
  "external_request_id",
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

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `customer send execution final review overview confirmation request must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (
    !Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions,
    ).includes(normalizedDecision)
  ) {
    throw new Error(
      "customer send execution final review overview confirmation request decision is not supported.",
    );
  }

  return normalizedDecision;
};

const isRequestDecision = (decision) =>
  decision ===
  customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
    .REQUEST_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION;

const createReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const copyReason = (reason) =>
  createReason({
    reasonKey: reason.reason_key ?? reason.risk_key ?? reason.action_key,
    severity: reason.severity ?? "medium",
    detail: reason.detail,
    sourceStep: reason.source_step,
  });

const copyRiskItem = (risk) => ({
  risk_key: risk.risk_key ?? risk.reason_key,
  severity: risk.severity ?? "medium",
  detail: risk.detail,
  source_step: risk.source_step,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const copyManualAction = (action) => ({
  action_key: action.action_key,
  action_status: action.action_status,
  detail: action.detail,
  source_step: action.source_step,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const uniqueByKey = (records, key) => [
  ...new Map(records.map((record) => [record[key], record])).values(),
];

const hasReadyPreflightStatus = (preflight) =>
  preflight.preflight_status ===
  customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
    .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT;

const hasLocks = (preflight) =>
  preflight.audit_lock?.locked === true &&
  preflight.execution_lock?.locked === true &&
  preflight.send_lock?.locked === true;

const checksSatisfied = (preflight) =>
  (preflight.final_review_overview_confirmation_checks ?? []).every((check) =>
    ["ready", "protected"].includes(check.check_status),
  );

const buildBlockingReasons = ({
  preflight,
  decision,
  riskAcknowledged,
  auditLockAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (!hasReadyPreflightStatus(preflight)) {
    reasons.push(
      createReason({
        reasonKey: `preflight_status:${preflight.preflight_status}`,
        severity:
          preflight.preflight_status ===
          customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
            .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT
            ? "high"
            : "medium",
        detail:
          "Only a ready Phase 2.54 preflight can create a pending authorization request.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_preflight",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before a pending authorization request can be recorded.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_request_gate",
      }),
    );
  }

  if (preflight.failure_reasons.length > 0) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_final_review_overview_confirmation_preflight_failure_reasons_present",
        severity: preflight.failure_reasons.some(
          (reason) => reason.severity === "high",
        )
          ? "high"
          : "medium",
        detail:
          "The source Phase 2.54 preflight still has failure reasons and cannot enter pending authorization.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_preflight",
      }),
    );
  }

  if (preflight.risk_items.length > 0) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_final_review_overview_confirmation_preflight_risk_items_present",
        severity: preflight.risk_items.some((risk) => risk.severity === "high")
          ? "high"
          : "medium",
        detail:
          "The source Phase 2.54 preflight still has risk items and cannot enter pending authorization.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_preflight",
      }),
    );
  }

  if (preflight.manual_actions_required.length > 0) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_final_review_overview_confirmation_preflight_manual_actions_present",
        severity: "medium",
        detail:
          "The source Phase 2.54 preflight still has manual actions required and cannot enter pending authorization.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_preflight",
      }),
    );
  }

  if (!hasLocks(preflight)) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_final_review_overview_confirmation_preflight_locks_missing",
        severity: "high",
        detail:
          "Audit lock, execution lock, and send lock must all be visible before pending authorization.",
        sourceStep: "audit_execution_send_locks",
      }),
    );
  }

  if (
    auditLockAcknowledged !== true ||
    executionLockAcknowledged !== true ||
    sendLockAcknowledged !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "lock_acknowledgement:missing",
        severity: "high",
        detail:
          "The operator must acknowledge audit, execution, and send locks before pending authorization.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_request_gate",
      }),
    );
  }

  if (!checksSatisfied(preflight)) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_final_review_overview_confirmation_preflight_checks_not_satisfied",
        severity: "high",
        detail:
          "All Phase 2.54 final review overview confirmation checks must be ready or protected before pending authorization.",
        sourceStep: "final_review_overview_confirmation_checks",
      }),
    );
  }

  if (!isRequestDecision(decision)) {
    reasons.push(
      createReason({
        reasonKey: `manual_final_review_overview_confirmation_request_decision:${decision}`,
        severity: "medium",
        detail:
          "The operator chose to return, block, or cancel the preflight before authorization.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_request_gate",
      }),
    );
  }

  return uniqueByKey(
    [
      ...reasons,
      ...preflight.failure_reasons.map(copyReason),
      ...preflight.risk_items.map(copyRiskItem).map(copyReason),
    ],
    "reason_key",
  );
};

const validateDecision = ({ decision, blockingReasons }) => {
  if (isRequestDecision(decision) && blockingReasons.length > 0) {
    throw new Error(
      "customer send execution final review overview confirmation preflight cannot request authorization until it is ready, risk is acknowledged, audit lock, execution lock, and send lock exist and are acknowledged, failure reasons, risk items, and manual actions are empty, and all checks are satisfied.",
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
    "The source lock is missing. Future real customer-send execution must stay blocked until the tenant-scoped overview-confirmation preflight request chain is rechecked.",
});

const requireRequestReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
    action:
      "customer_send_execution_final_review_overview_confirmation_requests.read",
    resourceType:
      "customer_send_execution_final_review_overview_confirmation_requests",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_overview_confirmation_requests",
    ),
    context: authenticatedContext,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
    resourceType:
      "customer_send_execution_final_review_overview_confirmation_requests",
  });
};

const readVisiblePreflights = ({
  context,
  store,
  generatedAt,
  finalReviewOverviewConfirmationPackageGeneratedAt,
  finalReviewAcceptanceGeneratedAt,
  finalReviewOverviewGeneratedAt,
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
}) => {
  const storedPreflights = selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_overview_confirmation_preflights",
    ),
    context,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHTS,
    resourceType:
      "customer_send_execution_final_review_overview_confirmation_preflights",
    audit,
  });

  if (storedPreflights.length > 0) {
    return storedPreflights;
  }

  return readTenantCustomerSendExecutionFinalReviewOverviewConfirmationPreflights(
    {
      context,
      store,
      generatedAt,
      finalReviewOverviewConfirmationPackageGeneratedAt,
      finalReviewAcceptanceGeneratedAt,
      finalReviewOverviewGeneratedAt,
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
    },
  ).preflights;
};

const toPreflightSummary = (preflight) => ({
  customer_send_execution_final_review_overview_confirmation_preflight_id:
    preflight
      .customer_send_execution_final_review_overview_confirmation_preflight_id,
  customer_send_execution_final_review_overview_confirmation_evidence_package_id:
    preflight
      .customer_send_execution_final_review_overview_confirmation_evidence_package_id,
  preflight_status: preflight.preflight_status,
  failure_reason_count: preflight.failure_reasons.length,
  risk_item_count: preflight.risk_items.length,
  manual_action_count: preflight.manual_actions_required.length,
  audit_lock_locked: preflight.audit_lock.locked === true,
  execution_lock_locked: preflight.execution_lock.locked === true,
  send_lock_locked: preflight.send_lock.locked === true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachRequestReadModel = ({ request, preflightsById }) => {
  const preflight =
    preflightsById[
      request
        .customer_send_execution_final_review_overview_confirmation_preflight_id
    ] ?? null;

  return {
    ...request,
    source_preflight_visible: Boolean(preflight),
    source_preflight_summary: preflight ? toPreflightSummary(preflight) : null,
    non_executable_protection: {
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      request_does_not_send_customer: true,
      request_does_not_deliver_customer: true,
      request_does_not_execute: true,
      request_does_not_create_authorization_decision: true,
      request_does_not_create_task: true,
      request_does_not_create_platform_request: true,
      label:
        "This is a customer-send execution final review overview-confirmation request gate record only. It cannot send, deliver, execute, export, download, sync, create files, create links, create authorization decisions, jobs, queues, or contact customers.",
    },
    request_placeholder_only: true,
    authorization_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

export const recordCustomerSendExecutionFinalReviewOverviewConfirmationRequest =
  ({
    context,
    store,
    customerSendExecutionFinalReviewOverviewConfirmationPreflightId,
    decision,
    decisionReason,
    riskAcknowledged = false,
    auditLockAcknowledged = true,
    executionLockAcknowledged = true,
    sendLockAcknowledged = true,
    createdAt = new Date().toISOString(),
    finalReviewOverviewConfirmationPreflightGeneratedAt = createdAt,
    finalReviewOverviewConfirmationPackageGeneratedAt =
      finalReviewOverviewConfirmationPreflightGeneratedAt,
    finalReviewAcceptanceGeneratedAt =
      finalReviewOverviewConfirmationPackageGeneratedAt,
    finalReviewOverviewGeneratedAt =
      finalReviewOverviewConfirmationPackageGeneratedAt,
    packageGeneratedAt = finalReviewAcceptanceGeneratedAt,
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
      customerSendExecutionFinalReviewOverviewConfirmationPreflightId,
      "customerSendExecutionFinalReviewOverviewConfirmationPreflightId",
    );
    const normalizedDecision = requireDecision(decision);
    const normalizedReason = requireString(decisionReason, "decisionReason");
    const normalizedCreatedAt = requireString(createdAt, "createdAt");

    authorizeProtectedOperation({
      context: authenticatedContext,
      permission:
        permissions
          .WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
      action:
        "customer_send_execution_final_review_overview_confirmation_requests.record",
      resourceType:
        "customer_send_execution_final_review_overview_confirmation_requests",
      resourceId: normalizedPreflightId,
      audit,
    });

    const preflight = readVisiblePreflights({
      context: authenticatedContext,
      store,
      generatedAt: finalReviewOverviewConfirmationPreflightGeneratedAt,
      finalReviewOverviewConfirmationPackageGeneratedAt,
      finalReviewAcceptanceGeneratedAt,
      finalReviewOverviewGeneratedAt,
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
    }).find(
      (record) =>
        record
          .customer_send_execution_final_review_overview_confirmation_preflight_id ===
        normalizedPreflightId,
    );

    if (!preflight) {
      throw new Error(
        "customer send execution final review overview confirmation preflight was not found for the current tenant.",
      );
    }

    const requests = recordsFor(
      store,
      "customer_send_execution_final_review_overview_confirmation_requests",
    );
    const blockingReasons = buildBlockingReasons({
      preflight,
      decision: normalizedDecision,
      riskAcknowledged,
      auditLockAcknowledged,
      executionLockAcknowledged,
      sendLockAcknowledged,
    });

    validateDecision({
      decision: normalizedDecision,
      blockingReasons,
    });

    const requestStatus = decisionToStatus[normalizedDecision];
    const requestId = createScopedId(
      "customer_send_execution_final_review_overview_confirmation_request",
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
      customer_send_execution_final_review_overview_confirmation_request_id:
        requestId,
      tenant_id: authenticatedContext.tenant_id,
      customer_send_execution_final_review_overview_confirmation_preflight_id:
        preflight
          .customer_send_execution_final_review_overview_confirmation_preflight_id,
      customer_send_execution_final_review_overview_confirmation_evidence_package_id:
        preflight
          .customer_send_execution_final_review_overview_confirmation_evidence_package_id,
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
        fallbackStatus:
          "missing_customer_send_execution_final_review_overview_confirmation_preflight_audit_lock",
      }),
      execution_lock: buildLockSnapshot({
        sourceLock: preflight.execution_lock,
        acknowledged: executionLockAcknowledged,
        decision: normalizedDecision,
        requestStatus,
        fallbackStatus:
          "missing_customer_send_execution_final_review_overview_confirmation_preflight_execution_lock",
      }),
      send_lock: buildLockSnapshot({
        sourceLock: preflight.send_lock,
        acknowledged: sendLockAcknowledged,
        decision: normalizedDecision,
        requestStatus,
        fallbackStatus:
          "missing_customer_send_execution_final_review_overview_confirmation_preflight_send_lock",
      }),
      failure_reasons: preflight.failure_reasons.map(copyReason),
      risk_items: preflight.risk_items.map(copyRiskItem),
      manual_actions_required:
        preflight.manual_actions_required.map(copyManualAction),
      blocking_or_return_reasons: blockingReasons,
      preflight_status_at_request: preflight.preflight_status,
      source_check_count:
        preflight.final_review_overview_confirmation_checks.length,
      source_checks_satisfied: checksSatisfied(preflight),
      created_at: normalizedCreatedAt,
      request_placeholder_only: true,
      authorization_gate_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      no_real_customer_send_actions_available: true,
      no_real_customer_delivery_actions_available: true,
      boundary_label:
        "This customer-send execution final review overview-confirmation request only records a gate decision and manual authorization placeholder. It does not send customer messages, deliver anything, execute, export, download, sync, create authorization decisions, create tasks, create platform requests, create jobs or queues, generate files, create links, call AI, run Hooks, train, write vectors, or contact customers.",
      ...sideEffectFlags,
    };

    assertNoForbiddenFields(requestRecord);
    requests.push(requestRecord);

    audit?.({
      tenant_id: authenticatedContext.tenant_id,
      user_id: authenticatedContext.user_id,
      action:
        "customer_send_execution_final_review_overview_confirmation_requests.recorded",
      resource_type:
        "customer_send_execution_final_review_overview_confirmation_requests",
      resource_id: requestId,
      detail: {
        customer_send_execution_final_review_overview_confirmation_preflight_id:
          preflight
            .customer_send_execution_final_review_overview_confirmation_preflight_id,
        decision: normalizedDecision,
        request_status: requestStatus,
        risk_acknowledged: riskAcknowledged === true,
        audit_lock_recorded: requestRecord.audit_lock.locked,
        execution_lock_recorded: requestRecord.execution_lock.locked,
        send_lock_recorded: requestRecord.send_lock.locked,
        request_placeholder_only: true,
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
      request: requestRecord,
      request_placeholder_only: true,
      authorization_gate_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      no_real_customer_send_actions_available: true,
      no_real_customer_delivery_actions_available: true,
    };
  };

export const readTenantCustomerSendExecutionFinalReviewOverviewConfirmationRequests =
  ({
    context,
    store,
    finalReviewOverviewConfirmationPreflightGeneratedAt =
      new Date().toISOString(),
    finalReviewOverviewConfirmationPackageGeneratedAt =
      finalReviewOverviewConfirmationPreflightGeneratedAt,
    finalReviewAcceptanceGeneratedAt =
      finalReviewOverviewConfirmationPackageGeneratedAt,
    finalReviewOverviewGeneratedAt =
      finalReviewOverviewConfirmationPackageGeneratedAt,
    packageGeneratedAt = finalReviewAcceptanceGeneratedAt,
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
    const preflights = readVisiblePreflights({
      context: authenticatedContext,
      store,
      generatedAt: finalReviewOverviewConfirmationPreflightGeneratedAt,
      finalReviewOverviewConfirmationPackageGeneratedAt,
      finalReviewAcceptanceGeneratedAt,
      finalReviewOverviewGeneratedAt,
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
    });
    const preflightsById = Object.fromEntries(
      preflights.map((preflight) => [
        preflight
          .customer_send_execution_final_review_overview_confirmation_preflight_id,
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
      request_placeholder_only: true,
      authorization_gate_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      no_real_customer_send_actions_available: true,
      no_real_customer_delivery_actions_available: true,
    };
  };
