import {
  customerSendExecutionFinalReviewOverviewStatuses,
  readTenantCustomerSendExecutionFinalReviewOverview,
} from "./customerSendExecutionFinalReviewOverview.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewOverviewConfirmationDecisions =
  Object.freeze({
    CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF:
      "confirm_for_future_customer_send_execution_final_review_handoff",
    RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW:
      "return_customer_send_execution_final_review_overview",
    BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW:
      "block_customer_send_execution_final_review_overview",
    CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW:
      "cancel_customer_send_execution_final_review_overview",
  });

export const customerSendExecutionFinalReviewOverviewConfirmationStatuses =
  Object.freeze({
    CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF:
      "confirmed_for_future_customer_send_execution_final_review_handoff",
    RETURNED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF:
      "returned_before_customer_send_execution_final_review_handoff",
    BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF:
      "blocked_before_customer_send_execution_final_review_handoff",
    CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF:
      "cancelled_before_customer_send_execution_final_review_handoff",
  });

const decisionToStatus = Object.freeze({
  [customerSendExecutionFinalReviewOverviewConfirmationDecisions
    .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF]:
    customerSendExecutionFinalReviewOverviewConfirmationStatuses
      .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  [customerSendExecutionFinalReviewOverviewConfirmationDecisions
    .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW]:
    customerSendExecutionFinalReviewOverviewConfirmationStatuses
      .RETURNED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  [customerSendExecutionFinalReviewOverviewConfirmationDecisions
    .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW]:
    customerSendExecutionFinalReviewOverviewConfirmationStatuses
      .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  [customerSendExecutionFinalReviewOverviewConfirmationDecisions
    .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW]:
    customerSendExecutionFinalReviewOverviewConfirmationStatuses
      .CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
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

const requireDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (
    !Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationDecisions,
    ).includes(normalizedDecision)
  ) {
    throw new Error(
      "customer send execution final review overview confirmation decision is not supported.",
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
          `customer send execution final review overview confirmation must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const isConfirmDecision = (decision) =>
  decision ===
  customerSendExecutionFinalReviewOverviewConfirmationDecisions
    .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF;

const createReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const hasReadySourceStatus = (overview) =>
  overview.overview_status ===
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF &&
  overview.handoff_status ===
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF;

const buildBlockingReasons = ({
  overview,
  decision,
  riskAcknowledged,
  auditLockAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (!hasReadySourceStatus(overview)) {
    reasons.push(
      createReason({
        reasonKey:
          `customer_send_execution_final_review_overview_status:${overview.overview_status}`,
        severity:
          overview.overview_status ===
          customerSendExecutionFinalReviewOverviewStatuses
            .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT
            ? "medium"
            : "high",
        detail:
          "Only a ready Phase 2.51 final review overview can be confirmed for future internal handoff discussion.",
        sourceStep: "customer_send_execution_final_review_overview",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before recording a future final review handoff confirmation.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_gate",
      }),
    );
  }

  if (
    auditLockAcknowledged !== true ||
    overview.audit_lock.locked !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "audit_lock:missing",
        severity: "high",
        detail:
          "The source Phase 2.51 overview must expose an audit lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_overview",
      }),
    );
  }

  if (
    executionLockAcknowledged !== true ||
    overview.execution_lock.locked !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "execution_lock:missing",
        severity: "high",
        detail:
          "The source Phase 2.51 overview must expose an execution lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_overview",
      }),
    );
  }

  if (
    sendLockAcknowledged !== true ||
    overview.send_lock.locked !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "send_lock:missing",
        severity: "high",
        detail:
          "The source Phase 2.51 overview must expose a send lock and the operator must acknowledge it.",
        sourceStep: "customer_send_execution_final_review_overview",
      }),
    );
  }

  if (overview.missing_steps.length > 0) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_final_review_overview_missing_steps",
        severity: "high",
        detail:
          "The Phase 2.51 overview still has missing steps; this gate records the issue without backfilling evidence.",
        sourceStep: "customer_send_execution_final_review_overview",
      }),
    );
  }

  if (overview.risk_items.length > 0) {
    reasons.push(
      createReason({
        reasonKey: "customer_send_execution_final_review_overview_risk_items",
        severity: overview.risk_items.some((risk) => risk.severity === "high")
          ? "high"
          : "medium",
        detail:
          "The Phase 2.51 overview still has risk items; confirmation must remain blocked.",
        sourceStep: "customer_send_execution_final_review_overview",
      }),
    );
  }

  if (!isConfirmDecision(decision)) {
    reasons.push(
      createReason({
        reasonKey: `manual_final_review_overview_decision:${decision}`,
        severity: "medium",
        detail:
          "The operator chose to return, block, or cancel instead of confirming future internal final review handoff discussion.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation_gate",
      }),
    );
  }

  return reasons;
};

const validateDecision = ({ decision, blockingReasons }) => {
  if (isConfirmDecision(decision) && blockingReasons.length > 0) {
    throw new Error(
      "customer send execution final review overview cannot be confirmed until the overview is ready, risk is acknowledged, audit lock, execution lock, and send lock exist, and missing steps and risk items are empty.",
    );
  }
};

const buildLockSnapshot = ({
  sourceLock,
  acknowledged,
  decision,
  status,
  fallbackStatus,
}) => ({
  locked: sourceLock?.locked === true && acknowledged === true,
  status:
    sourceLock?.locked === true && acknowledged === true
      ? sourceLock.status
      : fallbackStatus,
  decision,
  confirmation_status: status,
  acknowledged: acknowledged === true,
  requires_future_real_customer_send_execution_recheck: true,
  label:
    sourceLock?.label ??
    "The source lock is missing. Future real customer-send execution must remain blocked until the full tenant-scoped final review overview chain is rechecked.",
});

const requireConfirmationReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS,
    action:
      "customer_send_execution_final_review_overview_confirmations.read",
    resourceType:
      "customer_send_execution_final_review_overview_confirmations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_overview_confirmations",
    ),
    context: authenticatedContext,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS,
    resourceType:
      "customer_send_execution_final_review_overview_confirmations",
  });
};

const toOverviewSummary = (overview) => ({
  customer_send_execution_final_review_overview_id:
    overview.customer_send_execution_final_review_overview_id,
  customer_send_execution_final_review_authorization_evidence_package_id:
    overview
      .customer_send_execution_final_review_authorization_evidence_package_id,
  overview_status: overview.overview_status,
  handoff_status: overview.handoff_status,
  source_snapshot_status:
    overview.execution_chain_summary.source_snapshot_status,
  missing_step_count: overview.missing_steps.length,
  risk_item_count: overview.risk_items.length,
  audit_lock_locked: overview.audit_lock.locked === true,
  execution_lock_locked: overview.execution_lock.locked === true,
  send_lock_locked: overview.send_lock.locked === true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachConfirmationReadModel = ({ confirmation, overview }) => {
  const overviewMatches =
    overview.customer_send_execution_final_review_overview_id ===
    confirmation.customer_send_execution_final_review_overview_id;

  return {
    ...confirmation,
    source_final_review_overview_visible: overviewMatches,
    source_final_review_overview_summary: overviewMatches
      ? toOverviewSummary(overview)
      : null,
    non_executable_protection: {
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      confirmation_does_not_send_customer: true,
      confirmation_does_not_deliver_customer: true,
      confirmation_does_not_create_execution_request: true,
      confirmation_does_not_create_task: true,
      confirmation_does_not_create_platform_request: true,
      audit_lock_status: confirmation.audit_lock.status,
      execution_lock_status: confirmation.execution_lock.status,
      send_lock_status: confirmation.send_lock.status,
      blocking_or_return_reason_count:
        confirmation.blocking_or_return_reasons.length,
      label:
        "This is a customer-send execution final review overview confirmation gate record only. It cannot send, deliver, execute, export, download, sync, create files, create links, create execution requests, create jobs, create queues, or contact customers.",
    },
    confirmation_gate_only: true,
    customer_send_execution_final_review_overview_confirmation_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordCustomerSendExecutionFinalReviewOverviewConfirmation = ({
  context,
  store,
  customerSendExecutionFinalReviewOverviewId,
  decision,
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
  const normalizedOverviewId = requireString(
    customerSendExecutionFinalReviewOverviewId,
    "customerSendExecutionFinalReviewOverviewId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedReason = requireString(decisionReason, "decisionReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions
        .WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS,
    action:
      "customer_send_execution_final_review_overview_confirmations.record",
    resourceType:
      "customer_send_execution_final_review_overview_confirmations",
    resourceId: normalizedOverviewId,
    audit,
  });

  const overview = readTenantCustomerSendExecutionFinalReviewOverview({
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
  }).overview;

  if (
    overview.customer_send_execution_final_review_overview_id !==
    normalizedOverviewId
  ) {
    throw new Error(
      "customer send execution final review overview was not found for the current tenant.",
    );
  }

  const blockingReasons = buildBlockingReasons({
    overview,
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

  const confirmations = recordsFor(
    store,
    "customer_send_execution_final_review_overview_confirmations",
  );
  const confirmationStatus = decisionToStatus[normalizedDecision];
  const confirmationId = createScopedId(
    "customer_send_execution_final_review_overview_confirmation",
    [
      authenticatedContext.tenant_id,
      normalizedOverviewId,
      normalizedDecision,
      confirmations.length + 1,
    ],
    confirmations,
  );
  const confirmationRecord = {
    id: confirmationId,
    customer_send_execution_final_review_overview_confirmation_id:
      confirmationId,
    tenant_id: authenticatedContext.tenant_id,
    customer_send_execution_final_review_overview_id:
      overview.customer_send_execution_final_review_overview_id,
    customer_send_execution_final_review_authorization_evidence_package_id:
      overview
        .customer_send_execution_final_review_authorization_evidence_package_id,
    decision: normalizedDecision,
    confirmation_status: confirmationStatus,
    confirmed_by: authenticatedContext.user_id,
    decision_reason: normalizedReason,
    risk_acknowledged: riskAcknowledged === true,
    audit_lock: buildLockSnapshot({
      sourceLock: overview.audit_lock,
      acknowledged: auditLockAcknowledged,
      decision: normalizedDecision,
      status: confirmationStatus,
      fallbackStatus:
        "missing_customer_send_execution_final_review_overview_audit_lock",
    }),
    execution_lock: buildLockSnapshot({
      sourceLock: overview.execution_lock,
      acknowledged: executionLockAcknowledged,
      decision: normalizedDecision,
      status: confirmationStatus,
      fallbackStatus:
        "missing_customer_send_execution_final_review_overview_execution_lock",
    }),
    send_lock: buildLockSnapshot({
      sourceLock: overview.send_lock,
      acknowledged: sendLockAcknowledged,
      decision: normalizedDecision,
      status: confirmationStatus,
      fallbackStatus:
        "missing_customer_send_execution_final_review_overview_send_lock",
    }),
    blocking_or_return_reasons: blockingReasons,
    overview_status_at_decision: overview.overview_status,
    handoff_status_at_decision: overview.handoff_status,
    source_missing_step_count: overview.missing_steps.length,
    source_risk_item_count: overview.risk_items.length,
    created_at: normalizedCreatedAt,
    confirmation_gate_only: true,
    customer_send_execution_final_review_overview_confirmation_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer-send execution final review overview confirmation only records a gate decision and non-executable locks. It does not send customer messages, deliver anything, create execution requests, create platform requests, create jobs or queues, generate files, create links, export, download, sync, execute, call AI, run Hooks, train, write vectors, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(confirmationRecord);
  confirmations.push(confirmationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action:
      "customer_send_execution_final_review_overview_confirmations.recorded",
    resource_type:
      "customer_send_execution_final_review_overview_confirmations",
    resource_id: confirmationId,
    detail: {
      customer_send_execution_final_review_overview_id:
        overview.customer_send_execution_final_review_overview_id,
      decision: normalizedDecision,
      confirmation_status: confirmationStatus,
      risk_acknowledged: riskAcknowledged === true,
      audit_lock_recorded: confirmationRecord.audit_lock.locked,
      execution_lock_recorded: confirmationRecord.execution_lock.locked,
      send_lock_recorded: confirmationRecord.send_lock.locked,
      confirmation_gate_only: true,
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
    confirmation: confirmationRecord,
    confirmation_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const readTenantCustomerSendExecutionFinalReviewOverviewConfirmations =
  ({
    context,
    store,
    packageGeneratedAt = new Date().toISOString(),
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
    const confirmations = requireConfirmationReadAccess({
      context: authenticatedContext,
      store,
      audit,
    });
    const overview = readTenantCustomerSendExecutionFinalReviewOverview({
      context: authenticatedContext,
      store,
      generatedAt: packageGeneratedAt,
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
    }).overview;

    return {
      tenant_id: authenticatedContext.tenant_id,
      confirmations: confirmations
        .map((confirmation) =>
          attachConfirmationReadModel({ confirmation, overview }),
        )
        .sort(sortByCreatedAtDesc),
      confirmation_gate_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      no_real_customer_send_actions_available: true,
      no_real_customer_delivery_actions_available: true,
    };
  };
