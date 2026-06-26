import {
  customerSendExecutionRequestStatuses,
  readTenantCustomerSendExecutionRequests,
} from "./customerSendExecutionRequest.js";
import { customerSendExecutionPreflightStatuses } from "./customerSendExecutionPreflight.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionAuthorizationDecisions = Object.freeze({
  AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION:
    "authorize_for_future_customer_send_execution",
  REJECT_CUSTOMER_SEND_EXECUTION_REQUEST:
    "reject_customer_send_execution_request",
  BLOCK_CUSTOMER_SEND_EXECUTION_REQUEST:
    "block_customer_send_execution_request",
  REVOKE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION:
    "revoke_customer_send_execution_authorization",
});

export const customerSendExecutionAuthorizationStatuses = Object.freeze({
  AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION:
    "authorized_for_future_customer_send_execution",
  REJECTED_BEFORE_CUSTOMER_SEND_EXECUTION:
    "rejected_before_customer_send_execution",
  BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION:
    "blocked_before_customer_send_execution",
  REVOKED_BEFORE_CUSTOMER_SEND_EXECUTION:
    "revoked_before_customer_send_execution",
});

const decisionToStatus = Object.freeze({
  [customerSendExecutionAuthorizationDecisions
    .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION]:
    customerSendExecutionAuthorizationStatuses
      .AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION,
  [customerSendExecutionAuthorizationDecisions
    .REJECT_CUSTOMER_SEND_EXECUTION_REQUEST]:
    customerSendExecutionAuthorizationStatuses
      .REJECTED_BEFORE_CUSTOMER_SEND_EXECUTION,
  [customerSendExecutionAuthorizationDecisions
    .BLOCK_CUSTOMER_SEND_EXECUTION_REQUEST]:
    customerSendExecutionAuthorizationStatuses
      .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION,
  [customerSendExecutionAuthorizationDecisions
    .REVOKE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION]:
    customerSendExecutionAuthorizationStatuses
      .REVOKED_BEFORE_CUSTOMER_SEND_EXECUTION,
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

const requireDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (
    !Object.values(customerSendExecutionAuthorizationDecisions).includes(
      normalizedDecision,
    )
  ) {
    throw new Error(
      "customer send execution authorization decision is not supported.",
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
          `customer send execution authorization decision must not expose ${fieldName}.`,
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

const isAuthorizeDecision = (decision) =>
  decision ===
  customerSendExecutionAuthorizationDecisions
    .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION;

const isPendingSecondAuthorizationRequest = (request) =>
  request.request_status ===
  customerSendExecutionRequestStatuses.PENDING_SECOND_SEND_AUTHORIZATION;

const hasReadySourcePreflight = (request) =>
  request.source_customer_send_execution_preflight_visible === true &&
  request.source_customer_send_execution_preflight_summary?.preflight_status ===
    customerSendExecutionPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION;

const hasCompleteSourceEvidence = (request) =>
  hasReadySourcePreflight(request) &&
  request.source_customer_send_execution_preflight_summary
    ?.failure_reason_count === 0 &&
  request.source_customer_send_execution_preflight_summary?.risk_item_count ===
    0 &&
  (request.blocking_reasons ?? []).length === 0;

const buildBlockingReasons = ({
  request,
  decision,
  riskAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (!isPendingSecondAuthorizationRequest(request)) {
    reasons.push(
      createReason({
        reasonKey: `customer_send_execution_request_status:${request.request_status}`,
        severity: "high",
        detail:
          "Only a pending second customer-send authorization request can be authorized for future customer-send execution.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  if (riskAcknowledged !== true || request.risk_acknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement on both the source request and second authorization decision is required before future customer-send execution authorization.",
        sourceStep: "customer_send_execution_authorization_gate",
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
          "The source request and second authorization decision must keep an execution lock that only requires future recheck.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  if (sendLockAcknowledged !== true || request.send_lock?.locked !== true) {
    reasons.push(
      createReason({
        reasonKey: "send_lock:missing",
        severity: "high",
        detail:
          "The source request and second authorization decision must keep a send lock that only requires future recheck.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  if (!hasReadySourcePreflight(request)) {
    reasons.push(
      createReason({
        reasonKey: `customer_send_execution_preflight_status:${
          request.source_customer_send_execution_preflight_summary
            ?.preflight_status ?? "missing"
        }`,
        severity: "high",
        detail:
          "The source Phase 2.40 preflight must still be visible and ready before authorization can be recorded.",
        sourceStep: "customer_send_execution_preflight",
      }),
    );
  }

  if (!hasCompleteSourceEvidence(request)) {
    reasons.push(
      createReason({
        reasonKey:
          "customer_send_execution_request_chain:incomplete_or_blocked",
        severity: "high",
        detail:
          "Failure reasons, risk items, blocking reasons, missing source visibility, or non-ready upstream evidence block authorization.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  for (const reason of request.blocking_reasons ?? []) {
    reasons.push(
      createReason({
        reasonKey: reason.reason_key,
        severity: reason.severity,
        detail: reason.detail,
        sourceStep: reason.source_step,
      }),
    );
  }

  if (!isAuthorizeDecision(decision)) {
    reasons.push(
      createReason({
        reasonKey: `manual_authorization_decision:${decision}`,
        severity: "medium",
        detail:
          "The operator chose to reject, block, or revoke instead of authorizing future customer-send execution.",
        sourceStep: "customer_send_execution_authorization_gate",
      }),
    );
  }

  return reasons;
};

const validateDecision = ({ decision, blockingReasons }) => {
  if (isAuthorizeDecision(decision) && blockingReasons.length > 0) {
    throw new Error(
      "customer send execution authorization cannot authorize until the source request is pending second authorization, risk is acknowledged, execution lock and send lock exist, and the upstream evidence chain is complete.",
    );
  }
};

const buildExecutionLock = ({
  request,
  decision,
  status,
  riskAcknowledged,
  executionLockAcknowledged,
  sendLockAcknowledged,
  blockingReasons,
}) =>
  executionLockAcknowledged === true
    ? {
        locked: true,
        status:
          "locked_until_future_customer_send_execution_recheck",
        decision,
        authorization_status: status,
        source_request_status: request.request_status,
        risk_acknowledged: riskAcknowledged,
        send_lock_acknowledged: sendLockAcknowledged,
        source_request_execution_lock_status:
          request.execution_lock?.status ?? "missing_source_execution_lock",
        blocking_reason_count: blockingReasons.length,
        requires_tenant_preflight_request_authorization_risk_execution_recheck:
          true,
        label:
          "Customer send execution authorization is an audit lock only. Any future real customer-send execution phase must re-check tenant, preflight, request, second authorization, risk acknowledgement, execution lock, send lock, and execution boundary before doing anything.",
      }
    : null;

const buildSendLock = ({
  request,
  decision,
  status,
  sendLockAcknowledged,
  blockingReasons,
}) =>
  sendLockAcknowledged === true
    ? {
        locked: request.send_lock?.locked === true,
        status:
          request.send_lock?.status ??
          "missing_source_customer_send_execution_request_send_lock",
        decision,
        authorization_status: status,
        source_request_status: request.request_status,
        blocking_reason_count: blockingReasons.length,
        requires_future_real_send_recheck: true,
        label:
          "This send lock is a second authorization audit snapshot only. It does not send, deliver, queue, sync, download, create platform requests, or contact customers.",
      }
    : null;

const requireDecisionReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS,
    action: "customer_send_execution_authorization_decisions.read",
    resourceType: "customer_send_execution_authorization_decisions",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_authorization_decisions",
    ),
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS,
    resourceType: "customer_send_execution_authorization_decisions",
  });
};

const toRequestSummary = (request) => ({
  customer_send_execution_request_id:
    request.customer_send_execution_request_id,
  customer_send_execution_preflight_id:
    request.customer_send_execution_preflight_id,
  request_status: request.request_status,
  risk_acknowledged: request.risk_acknowledged,
  execution_lock_recorded: request.execution_lock?.locked === true,
  send_lock_recorded: request.send_lock?.locked === true,
  blocking_reason_count: request.blocking_reasons.length,
  source_customer_send_execution_preflight_visible:
    request.source_customer_send_execution_preflight_visible,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachDecisionReadModel = ({ decision, requestsById }) => {
  const request =
    requestsById[decision.customer_send_execution_request_id] ?? null;

  return {
    ...decision,
    source_customer_send_execution_request_visible: Boolean(request),
    source_customer_send_execution_request_summary: request
      ? toRequestSummary(request)
      : null,
    customer_send_execution_authorization_decision_only: true,
    authorization_gate_only: true,
    audit_lock_recorded: decision.execution_lock?.locked === true,
    send_lock_recorded: decision.send_lock?.locked === true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordCustomerSendExecutionAuthorizationDecision = ({
  context,
  store,
  customerSendExecutionRequestId,
  decision,
  decisionReason,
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
  const normalizedRequestId = requireString(
    customerSendExecutionRequestId,
    "customerSendExecutionRequestId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedReason = requireString(decisionReason, "decisionReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions.WRITE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS,
    action: "customer_send_execution_authorization_decisions.record",
    resourceType: "customer_send_execution_authorization_decisions",
    resourceId: normalizedRequestId,
    audit,
  });

  const visibleRequests = readTenantCustomerSendExecutionRequests({
    context: authenticatedContext,
    store,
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
      record.customer_send_execution_request_id === normalizedRequestId,
  );

  if (!request) {
    throw new Error(
      "customer send execution request was not found for the current tenant.",
    );
  }

  const authorizationStatus = decisionToStatus[normalizedDecision];
  const blockingReasons = buildBlockingReasons({
    request,
    decision: normalizedDecision,
    riskAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
  });

  validateDecision({
    decision: normalizedDecision,
    blockingReasons,
  });

  const decisions = recordsFor(
    store,
    "customer_send_execution_authorization_decisions",
  );
  const decisionId = createScopedId(
    "customer_send_execution_authorization",
    [
      authenticatedContext.tenant_id,
      normalizedRequestId,
      normalizedDecision,
      decisions.length + 1,
    ],
    decisions,
  );
  const executionLock = buildExecutionLock({
    request,
    decision: normalizedDecision,
    status: authorizationStatus,
    riskAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    blockingReasons,
  });
  const sendLock = buildSendLock({
    request,
    decision: normalizedDecision,
    status: authorizationStatus,
    sendLockAcknowledged,
    blockingReasons,
  });
  const decisionRecord = {
    id: decisionId,
    customer_send_execution_authorization_id: decisionId,
    tenant_id: authenticatedContext.tenant_id,
    customer_send_execution_request_id:
      request.customer_send_execution_request_id,
    decision: normalizedDecision,
    authorization_status: authorizationStatus,
    authorized_by: authenticatedContext.user_id,
    decision_reason: normalizedReason,
    risk_acknowledged: riskAcknowledged === true,
    execution_lock: executionLock,
    send_lock: sendLock,
    blocking_reasons: blockingReasons,
    request_status_at_decision: request.request_status,
    source_customer_send_execution_preflight_id:
      request.customer_send_execution_preflight_id,
    source_request_risk_acknowledged: request.risk_acknowledged,
    source_request_execution_lock_recorded:
      request.execution_lock?.locked === true,
    source_request_send_lock_recorded: request.send_lock?.locked === true,
    created_at: normalizedCreatedAt,
    authorization_gate_only: true,
    customer_send_execution_authorization_decision_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send execution authorization decision only records a second human gate and execution-lock audit. It does not send customer messages, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(decisionRecord);
  decisions.push(decisionRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "customer_send_execution_authorization_decisions.recorded",
    resource_type: "customer_send_execution_authorization_decisions",
    resource_id: decisionId,
    detail: {
      customer_send_execution_request_id:
        request.customer_send_execution_request_id,
      decision: normalizedDecision,
      authorization_status: authorizationStatus,
      risk_acknowledged: riskAcknowledged === true,
      execution_lock_recorded: Boolean(executionLock),
      send_lock_recorded: sendLock?.locked === true,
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
    authorization_decision: decisionRecord,
    authorization_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};

export const readTenantCustomerSendExecutionAuthorizationDecisions = ({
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
  const decisions = requireDecisionReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const requests = readTenantCustomerSendExecutionRequests({
    context: authenticatedContext,
    store,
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
      request.customer_send_execution_request_id,
      request,
    ]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    authorization_decisions: decisions
      .map((decisionRecord) =>
        attachDecisionReadModel({ decision: decisionRecord, requestsById }),
      )
      .sort(sortByCreatedAtDesc),
    authorization_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};
