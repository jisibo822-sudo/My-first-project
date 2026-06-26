import {
  customerSendRequestStatuses,
  readTenantCustomerSendRequests,
} from "./customerSendRequest.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendAuthorizationDecisions = Object.freeze({
  AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND:
    "authorize_for_future_customer_send",
  REJECT_CUSTOMER_SEND_REQUEST: "reject_customer_send_request",
  BLOCK_CUSTOMER_SEND_REQUEST: "block_customer_send_request",
  REVOKE_CUSTOMER_SEND_AUTHORIZATION:
    "revoke_customer_send_authorization",
});

export const customerSendAuthorizationStatuses = Object.freeze({
  AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND:
    "authorized_for_future_customer_send",
  REJECTED_BEFORE_CUSTOMER_SEND: "rejected_before_customer_send",
  BLOCKED_BEFORE_CUSTOMER_SEND: "blocked_before_customer_send",
  REVOKED_BEFORE_CUSTOMER_SEND: "revoked_before_customer_send",
});

const decisionToStatus = Object.freeze({
  [customerSendAuthorizationDecisions.AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND]:
    customerSendAuthorizationStatuses.AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND,
  [customerSendAuthorizationDecisions.REJECT_CUSTOMER_SEND_REQUEST]:
    customerSendAuthorizationStatuses.REJECTED_BEFORE_CUSTOMER_SEND,
  [customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST]:
    customerSendAuthorizationStatuses.BLOCKED_BEFORE_CUSTOMER_SEND,
  [customerSendAuthorizationDecisions.REVOKE_CUSTOMER_SEND_AUTHORIZATION]:
    customerSendAuthorizationStatuses.REVOKED_BEFORE_CUSTOMER_SEND,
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

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const requireDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (!Object.values(customerSendAuthorizationDecisions).includes(normalizedDecision)) {
    throw new Error(
      "customer send authorization decision is not supported.",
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
          `customer send authorization decision must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const createReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
});

const isAuthorizeDecision = (decision) =>
  decision ===
  customerSendAuthorizationDecisions.AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND;

const buildBlockingReasons = ({
  request,
  decision,
  riskAcknowledged,
  auditLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (
    request.request_status !==
    customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION
  ) {
    reasons.push(
      createReason({
        reasonKey: `customer_send_request_status:${request.request_status}`,
        severity: "high",
        detail:
          "Only a pending final send authorization request can be authorized for future customer send.",
        sourceStep: "customer_send_request",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before recording a future customer-send authorization.",
        sourceStep: "customer_send_authorization_gate",
      }),
    );
  }

  if (auditLockAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "audit_lock:missing",
        severity: "high",
        detail:
          "An audit lock is required and only states that any future real send must re-check the full authorization chain.",
        sourceStep: "customer_send_authorization_gate",
      }),
    );
  }

  if (sendLockAcknowledged !== true || request.send_lock?.locked !== true) {
    reasons.push(
      createReason({
        reasonKey: "send_lock:missing",
        severity: "high",
        detail:
          "The source request must keep a valid send lock before future customer-send authorization can be recorded.",
        sourceStep: "customer_send_request",
      }),
    );
  }

  if (request.recipient_reviewed !== true) {
    reasons.push(
      createReason({
        reasonKey: "recipient_review:missing",
        severity: "high",
        detail:
          "Recipient review must be present on the source customer send request.",
        sourceStep: "customer_send_request",
      }),
    );
  }

  if (request.message_preview_reviewed !== true) {
    reasons.push(
      createReason({
        reasonKey: "message_preview_review:missing",
        severity: "high",
        detail:
          "Message preview review must be present on the source customer send request.",
        sourceStep: "customer_send_request",
      }),
    );
  }

  if (request.source_pre_send_review_evidence_package_visible !== true) {
    reasons.push(
      createReason({
        reasonKey: "pre_send_evidence_package:missing",
        severity: "high",
        detail:
          "The source pre-send review evidence package is not visible for the current tenant.",
        sourceStep: "pre_send_review_evidence_package",
      }),
    );
  }

  if (
    request.source_pre_send_review_evidence_package_summary
      ?.package_status !== "ready_for_internal_presend_review"
  ) {
    reasons.push(
      createReason({
        reasonKey: `pre_send_evidence_package_status:${
          request.source_pre_send_review_evidence_package_summary
            ?.package_status ?? "missing"
        }`,
        severity: "high",
        detail:
          "The source pre-send review evidence package must still be ready before authorization can be recorded.",
        sourceStep: "pre_send_review_evidence_package",
      }),
    );
  }

  if ((request.blocking_reasons ?? []).length > 0) {
    for (const reason of request.blocking_reasons) {
      reasons.push(
        createReason({
          reasonKey: reason.reason_key,
          severity: reason.severity,
          detail: reason.detail,
          sourceStep: reason.source_step,
        }),
      );
    }
  }

  if (!isAuthorizeDecision(decision)) {
    reasons.push(
      createReason({
        reasonKey: `manual_authorization_decision:${decision}`,
        severity: "medium",
        detail:
          "The operator chose to reject, block, or revoke instead of authorizing future customer send.",
        sourceStep: "customer_send_authorization_gate",
      }),
    );
  }

  return reasons;
};

const validateDecision = ({ decision, blockingReasons }) => {
  if (isAuthorizeDecision(decision) && blockingReasons.length > 0) {
    throw new Error(
      "customer send authorization cannot authorize until the source request is pending, risk is acknowledged, audit lock and send lock exist, recipient and message preview are reviewed, and the pre-send evidence chain is complete.",
    );
  }
};

const buildAuditLock = ({
  request,
  decision,
  status,
  riskAcknowledged,
  auditLockAcknowledged,
  sendLockAcknowledged,
  blockingReasons,
}) =>
  auditLockAcknowledged === true
    ? {
        locked: true,
        status:
          "locked_until_future_customer_send_authorization_chain_recheck",
        decision,
        authorization_status: status,
        source_request_status: request.request_status,
        risk_acknowledged: riskAcknowledged,
        send_lock_acknowledged: sendLockAcknowledged,
        blocking_reason_count: blockingReasons.length,
        requires_tenant_request_presend_authorization_recheck: true,
        label:
          "Customer send authorization is an audit gate only. Any future real send phase must re-check tenant, customer send request, pre-send evidence, recipient review, message preview, risk acknowledgement, audit lock, send lock, and execution environment before doing anything.",
      }
    : null;

const buildSendLockSnapshot = ({ request, decision, status }) => ({
  locked: request.send_lock?.locked === true,
  status:
    request.send_lock?.status ??
    "missing_source_customer_send_request_send_lock",
  decision,
  authorization_status: status,
  source_request_status: request.request_status,
  requires_future_real_send_recheck: true,
  label:
    "This send lock snapshot does not send, queue, deliver, sync, download, or create a platform request.",
});

const requireDecisionReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_AUTHORIZATION_DECISIONS,
    action: "customer_send_authorization_decisions.read",
    resourceType: "customer_send_authorization_decisions",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "customer_send_authorization_decisions"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_AUTHORIZATION_DECISIONS,
    resourceType: "customer_send_authorization_decisions",
  });
};

const toRequestSummary = (request) => ({
  customer_send_request_id: request.customer_send_request_id,
  pre_send_review_evidence_package_id:
    request.pre_send_review_evidence_package_id,
  request_status: request.request_status,
  recipient_reviewed: request.recipient_reviewed,
  message_preview_reviewed: request.message_preview_reviewed,
  risk_acknowledged: request.risk_acknowledged,
  send_lock_recorded: request.send_lock?.locked === true,
  blocking_reason_count: request.blocking_reasons.length,
  source_pre_send_review_evidence_package_visible:
    request.source_pre_send_review_evidence_package_visible,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachDecisionReadModel = ({ decision, requestsById }) => {
  const request = requestsById[decision.customer_send_request_id] ?? null;

  return {
    ...decision,
    source_customer_send_request_visible: Boolean(request),
    source_customer_send_request_summary: request
      ? toRequestSummary(request)
      : null,
    authorization_gate_only: true,
    audit_lock_recorded: decision.audit_lock?.locked === true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordCustomerSendAuthorizationDecision = ({
  context,
  store,
  customerSendRequestId,
  decision,
  decisionReason,
  riskAcknowledged = false,
  auditLockAcknowledged = true,
  sendLockAcknowledged = true,
  createdAt = new Date().toISOString(),
  packageCreatedAt = createdAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedRequestId = requireString(
    customerSendRequestId,
    "customerSendRequestId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedReason = requireString(decisionReason, "decisionReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_CUSTOMER_SEND_AUTHORIZATION_DECISIONS,
    action: "customer_send_authorization_decisions.record",
    resourceType: "customer_send_authorization_decisions",
    resourceId: normalizedRequestId,
    audit,
  });

  const visibleRequests = readTenantCustomerSendRequests({
    context: authenticatedContext,
    store,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).requests;
  const request = visibleRequests.find(
    (record) => record.customer_send_request_id === normalizedRequestId,
  );

  if (!request) {
    throw new Error(
      "customer send request was not found for the current tenant.",
    );
  }

  const authorizationStatus = decisionToStatus[normalizedDecision];
  const blockingReasons = buildBlockingReasons({
    request,
    decision: normalizedDecision,
    riskAcknowledged,
    auditLockAcknowledged,
    sendLockAcknowledged,
  });

  validateDecision({
    decision: normalizedDecision,
    blockingReasons,
  });

  const decisions = recordsFor(
    store,
    "customer_send_authorization_decisions",
  );
  const decisionId = createScopedId(
    "customer_send_authorization_decision",
    [
      authenticatedContext.tenant_id,
      normalizedRequestId,
      normalizedDecision,
      decisions.length + 1,
    ],
    decisions,
  );
  const auditLock = buildAuditLock({
    request,
    decision: normalizedDecision,
    status: authorizationStatus,
    riskAcknowledged,
    auditLockAcknowledged,
    sendLockAcknowledged,
    blockingReasons,
  });
  const sendLock = buildSendLockSnapshot({
    request,
    decision: normalizedDecision,
    status: authorizationStatus,
  });
  const decisionRecord = {
    id: decisionId,
    customer_send_authorization_decision_id: decisionId,
    tenant_id: authenticatedContext.tenant_id,
    customer_send_request_id: request.customer_send_request_id,
    decision: normalizedDecision,
    authorization_status: authorizationStatus,
    authorized_by: authenticatedContext.user_id,
    decision_reason: normalizedReason,
    risk_acknowledged: riskAcknowledged === true,
    audit_lock: auditLock,
    send_lock: sendLock,
    blocking_reasons: blockingReasons,
    request_status_at_decision: request.request_status,
    source_pre_send_review_evidence_package_id:
      request.pre_send_review_evidence_package_id,
    source_request_recipient_reviewed: request.recipient_reviewed,
    source_request_message_preview_reviewed:
      request.message_preview_reviewed,
    source_request_risk_acknowledged: request.risk_acknowledged,
    created_at: normalizedCreatedAt,
    authorization_gate_only: true,
    customer_send_authorization_decision_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send authorization decision only records a final human gate and non-sendable audit lock. It does not send customer messages, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(decisionRecord);
  decisions.push(decisionRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "customer_send_authorization_decisions.recorded",
    resource_type: "customer_send_authorization_decisions",
    resource_id: decisionId,
    detail: {
      customer_send_request_id: request.customer_send_request_id,
      decision: normalizedDecision,
      authorization_status: authorizationStatus,
      risk_acknowledged: riskAcknowledged === true,
      audit_lock_recorded: Boolean(auditLock),
      send_lock_recorded: sendLock.locked,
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

export const readTenantCustomerSendAuthorizationDecisions = ({
  context,
  store,
  packageCreatedAt = new Date().toISOString(),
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
  const requests = readTenantCustomerSendRequests({
    context: authenticatedContext,
    store,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).requests;
  const requestsById = Object.fromEntries(
    requests.map((request) => [request.customer_send_request_id, request]),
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
