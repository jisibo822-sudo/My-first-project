import {
  customerSendExecutionPreflightStatuses,
  readTenantCustomerSendExecutionPreflights,
} from "./customerSendExecutionPreflight.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionRequestStatuses = Object.freeze({
  PENDING_SECOND_SEND_AUTHORIZATION:
    "pending_second_send_authorization",
  RETURNED_FOR_CUSTOMER_SEND_PREFLIGHT:
    "returned_for_customer_send_preflight",
  BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION:
    "blocked_before_customer_send_execution",
  CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION:
    "cancelled_before_customer_send_execution",
});

const forbiddenOutputFieldNames = Object.freeze([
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
  "message_id",
  "job_id",
  "task_id",
  "queue_id",
  "platform_request_id",
  "download_url",
  "attachment_url",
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

const requireStatus = (status) => {
  const normalizedStatus = requireString(status, "requestStatus");

  if (!Object.values(customerSendExecutionRequestStatuses).includes(normalizedStatus)) {
    throw new Error("customer send execution request status is not supported.");
  }

  return normalizedStatus;
};

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `customer send execution request must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireRequestReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_EXECUTION_REQUESTS,
    action: "customer_send_execution_requests.read",
    resourceType: "customer_send_execution_requests",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "customer_send_execution_requests"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_EXECUTION_REQUESTS,
    resourceType: "customer_send_execution_requests",
  });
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

const preflightHasSatisfiedChain = (preflight) =>
  preflight.preflight_status ===
    customerSendExecutionPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION &&
  preflight.failure_reasons.length === 0 &&
  preflight.risk_items.length === 0 &&
  preflight.preflight_checks.every((check) =>
    ["ready", "protected"].includes(check.check_status) ||
    check.check_status.startsWith("ready_for_"),
  ) &&
  preflight.send_lock_summary.upstream_audit_lock_locked === true &&
  preflight.send_lock_summary.handoff_lock_locked === true &&
  preflight.send_lock_summary.send_lock_locked === true;

const buildBlockingReasons = ({
  preflight,
  requestStatus,
  riskAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (
    preflight.preflight_status !==
    customerSendExecutionPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION
  ) {
    reasons.push(
      createReason({
        reasonKey: `customer_send_execution_preflight_status:${preflight.preflight_status}`,
        severity:
          preflight.preflight_status ===
          customerSendExecutionPreflightStatuses
            .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION
            ? "high"
            : "medium",
        detail:
          "Only a ready future customer-send execution preflight can enter pending second send authorization.",
        sourceStep: "customer_send_execution_preflight",
      }),
    );
  }

  if (preflightHasSatisfiedChain(preflight) !== true) {
    reasons.push(
      createReason({
        reasonKey: "customer_send_execution_preflight_chain:incomplete_or_blocked",
        severity: "high",
        detail:
          "Failure reasons, risk items, non-ready checks, or missing upstream locks prevent pending second send authorization.",
        sourceStep: "customer_send_execution_preflight",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before creating a pending second send authorization placeholder.",
        sourceStep: "customer_send_execution_request_gate",
      }),
    );
  }

  if (executionLockAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "execution_lock:missing",
        severity: "high",
        detail:
          "An execution lock is required and only states that future real sending must re-check the full chain.",
        sourceStep: "customer_send_execution_request_gate",
      }),
    );
  }

  if (sendLockAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "send_lock:missing",
        severity: "high",
        detail:
          "A send lock is required and only states that future real sending must re-check the full chain.",
        sourceStep: "customer_send_execution_request_gate",
      }),
    );
  }

  if (
    requestStatus !==
      customerSendExecutionRequestStatuses
        .PENDING_SECOND_SEND_AUTHORIZATION &&
    preflight.preflight_status ===
      customerSendExecutionPreflightStatuses
        .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION
  ) {
    reasons.push(
      createReason({
        reasonKey: `manual_gate_status:${requestStatus}`,
        severity: "medium",
        detail:
          "The operator chose to return, block, or cancel instead of requesting second send authorization.",
        sourceStep: "customer_send_execution_request_gate",
      }),
    );
  }

  return reasons;
};

const validateRequest = ({ requestStatus, blockingReasons }) => {
  if (
    requestStatus ===
      customerSendExecutionRequestStatuses
        .PENDING_SECOND_SEND_AUTHORIZATION &&
    blockingReasons.length > 0
  ) {
    throw new Error(
      "customer send execution request cannot enter pending second authorization until the source preflight is ready, risk is acknowledged, execution lock and send lock exist, and required upstream checks are satisfied.",
    );
  }
};

const buildExecutionLock = ({
  requestStatus,
  preflight,
  riskAcknowledged,
  executionLockAcknowledged,
  blockingReasons,
}) =>
  executionLockAcknowledged === true
    ? {
        locked: true,
        status: "locked_until_second_human_send_authorization_recheck",
        request_status: requestStatus,
        source_preflight_status: preflight.preflight_status,
        risk_acknowledged: riskAcknowledged,
        blocking_reason_count: blockingReasons.length,
        requires_tenant_preflight_request_second_authorization_risk_recheck:
          true,
        label:
          "Customer send execution request is a placeholder gate only. Any future real send phase must re-check tenant, preflight, request, second human authorization, risk acknowledgement, execution lock, and send lock before doing anything.",
      }
    : null;

const buildSendLock = ({
  requestStatus,
  preflight,
  sendLockAcknowledged,
  blockingReasons,
}) =>
  sendLockAcknowledged === true
    ? {
        locked: true,
        status: "locked_until_future_customer_send_execution_recheck",
        request_status: requestStatus,
        source_preflight_status: preflight.preflight_status,
        upstream_send_lock_locked:
          preflight.send_lock_summary.send_lock_locked === true,
        blocking_reason_count: blockingReasons.length,
        requires_tenant_preflight_request_authorization_send_recheck: true,
        label:
          "Send lock is a guardrail only. It does not create messages, deliveries, platform requests, jobs, queues, files, downloads, syncs, or customer contact.",
      }
    : null;

const toSourcePreflightSummary = (preflight) => ({
  customer_send_execution_preflight_id:
    preflight.customer_send_execution_preflight_id,
  customer_send_handoff_evidence_package_id:
    preflight.customer_send_handoff_evidence_package_id,
  preflight_status: preflight.preflight_status,
  failure_reason_count: preflight.failure_reasons.length,
  risk_item_count: preflight.risk_items.length,
  preflight_check_count: preflight.preflight_checks.length,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachRequestReadModel = ({ request, preflightsById }) => {
  const preflight =
    preflightsById[request.customer_send_execution_preflight_id] ?? null;

  return {
    ...request,
    source_customer_send_execution_preflight_visible: Boolean(preflight),
    source_customer_send_execution_preflight_summary: preflight
      ? toSourcePreflightSummary(preflight)
      : null,
    customer_send_execution_request_placeholder_only: true,
    second_human_send_authorization_required: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const createCustomerSendExecutionRequest = ({
  context,
  store,
  customerSendExecutionPreflightId,
  requestStatus =
    customerSendExecutionRequestStatuses.PENDING_SECOND_SEND_AUTHORIZATION,
  requestReason,
  secondAuthorizationRequired = true,
  riskAcknowledged = false,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
  createdAt = new Date().toISOString(),
  preflightCreatedAt = createdAt,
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
    customerSendExecutionPreflightId,
    "customerSendExecutionPreflightId",
  );
  const normalizedStatus = requireStatus(requestStatus);
  const normalizedReason = requireString(requestReason, "requestReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_CUSTOMER_SEND_EXECUTION_REQUESTS,
    action: "customer_send_execution_requests.create",
    resourceType: "customer_send_execution_requests",
    resourceId: normalizedPreflightId,
    audit,
  });

  const preflights = readTenantCustomerSendExecutionPreflights({
    context: authenticatedContext,
    store,
    createdAt: preflightCreatedAt,
    confirmationCreatedAt,
    handoffCreatedAt,
    snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).preflights;
  const preflight = preflights.find(
    (record) =>
      record.customer_send_execution_preflight_id === normalizedPreflightId,
  );

  if (!preflight) {
    throw new Error(
      "customer send execution preflight was not found for the current tenant.",
    );
  }

  const blockingReasons = buildBlockingReasons({
    preflight,
    requestStatus: normalizedStatus,
    riskAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
  });

  validateRequest({
    requestStatus: normalizedStatus,
    blockingReasons,
  });

  const requests = recordsFor(store, "customer_send_execution_requests");
  const existingRequest = requests.find(
    (record) =>
      record.tenant_id === authenticatedContext.tenant_id &&
      record.customer_send_execution_preflight_id === normalizedPreflightId,
  );

  if (existingRequest) {
    throw new Error(
      "customer send execution preflight already has an execution request.",
    );
  }

  const requestId = createScopedId(
    "customer_send_execution_request",
    [
      authenticatedContext.tenant_id,
      normalizedPreflightId,
      normalizedStatus,
      requests.length + 1,
    ],
    requests,
  );
  const executionLock = buildExecutionLock({
    requestStatus: normalizedStatus,
    preflight,
    riskAcknowledged,
    executionLockAcknowledged,
    blockingReasons,
  });
  const sendLock = buildSendLock({
    requestStatus: normalizedStatus,
    preflight,
    sendLockAcknowledged,
    blockingReasons,
  });
  const requestRecord = {
    id: requestId,
    customer_send_execution_request_id: requestId,
    tenant_id: authenticatedContext.tenant_id,
    customer_send_execution_preflight_id:
      preflight.customer_send_execution_preflight_id,
    request_status: normalizedStatus,
    requested_by: authenticatedContext.user_id,
    request_reason: normalizedReason,
    second_authorization_required: secondAuthorizationRequired === true,
    risk_acknowledged: riskAcknowledged === true,
    execution_lock: executionLock,
    send_lock: sendLock,
    blocking_reasons: blockingReasons,
    preflight_status_at_request: preflight.preflight_status,
    source_failure_reason_count: preflight.failure_reasons.length,
    source_risk_item_count: preflight.risk_items.length,
    source_preflight_check_count: preflight.preflight_checks.length,
    created_at: normalizedCreatedAt,
    customer_send_execution_request_placeholder_only: true,
    second_human_send_authorization_required: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send execution request is only a placeholder and second human authorization gate. It does not send customer messages, deliver anything, create platform requests, create jobs or queues, generate files, create links, download, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(requestRecord);
  requests.push(requestRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "customer_send_execution_requests.created",
    resource_type: "customer_send_execution_requests",
    resource_id: requestId,
    detail: {
      customer_send_execution_preflight_id:
        preflight.customer_send_execution_preflight_id,
      preflight_status_at_request: preflight.preflight_status,
      request_status: normalizedStatus,
      second_authorization_required: secondAuthorizationRequired === true,
      risk_acknowledged: riskAcknowledged === true,
      execution_lock_recorded: Boolean(executionLock),
      send_lock_recorded: Boolean(sendLock),
      customer_send_execution_request_placeholder_only: true,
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
    customer_send_execution_request_placeholder_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};

export const readTenantCustomerSendExecutionRequests = ({
  context,
  store,
  preflightCreatedAt = new Date().toISOString(),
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
  const preflights = readTenantCustomerSendExecutionPreflights({
    context: authenticatedContext,
    store,
    createdAt: preflightCreatedAt,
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
      preflight.customer_send_execution_preflight_id,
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
    customer_send_execution_request_placeholder_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};
