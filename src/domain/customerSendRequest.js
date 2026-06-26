import {
  preSendReviewEvidencePackageStatuses,
  readTenantPreSendReviewEvidencePackages,
} from "./preSendReviewEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendRequestStatuses = Object.freeze({
  PENDING_FINAL_SEND_AUTHORIZATION: "pending_final_send_authorization",
  RETURNED_FOR_PRESEND_EVIDENCE: "returned_for_presend_evidence",
  BLOCKED_BEFORE_CUSTOMER_SEND: "blocked_before_customer_send",
  CANCELLED_BEFORE_CUSTOMER_SEND: "cancelled_before_customer_send",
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

const requireStatus = (status) => {
  const normalizedStatus = requireString(status, "requestStatus");

  if (!Object.values(customerSendRequestStatuses).includes(normalizedStatus)) {
    throw new Error("customer send request status is not supported.");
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
          `customer send request must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const requireRequestReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_REQUESTS,
    action: "customer_send_requests.read",
    resourceType: "customer_send_requests",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "customer_send_requests"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_REQUESTS,
    resourceType: "customer_send_requests",
  });
};

const createReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
});

const packageHasSatisfiedPreflight = (evidencePackage) =>
  evidencePackage.package_status ===
    preSendReviewEvidencePackageStatuses
      .READY_FOR_INTERNAL_PRESEND_REVIEW &&
  evidencePackage.missing_steps.length === 0 &&
  evidencePackage.risk_items.length === 0 &&
  evidencePackage.pre_send_preflight_checks.every((check) =>
    ["ready", "protected"].includes(check.check_status),
  );

const buildBlockingReasons = ({
  evidencePackage,
  requestStatus,
  recipientReviewed,
  messagePreviewReviewed,
  riskAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (
    evidencePackage.package_status !==
    preSendReviewEvidencePackageStatuses.READY_FOR_INTERNAL_PRESEND_REVIEW
  ) {
    reasons.push(
      createReason({
        reasonKey: `pre_send_review_evidence_status:${evidencePackage.package_status}`,
        severity:
          evidencePackage.package_status ===
          preSendReviewEvidencePackageStatuses.WAITING_FOR_PRESEND_CONFIRMATION
            ? "medium"
            : "high",
        detail:
          "Only a ready internal pre-send review evidence package can enter pending final send authorization.",
        sourceStep: "pre_send_review_evidence_package",
      }),
    );
  }

  if (packageHasSatisfiedPreflight(evidencePackage) !== true) {
    reasons.push(
      createReason({
        reasonKey: "pre_send_evidence_chain:incomplete_or_blocked",
        severity: "high",
        detail:
          "Missing evidence, risk items, or non-ready preflight checks prevent pending final send authorization.",
        sourceStep: "pre_send_preflight_checks",
      }),
    );
  }

  if (recipientReviewed !== true) {
    reasons.push(
      createReason({
        reasonKey: "recipient_review:missing",
        severity: "high",
        detail:
          "Recipient review is required before creating a pending final send authorization placeholder.",
        sourceStep: "customer_send_request_gate",
      }),
    );
  }

  if (messagePreviewReviewed !== true) {
    reasons.push(
      createReason({
        reasonKey: "message_preview_review:missing",
        severity: "high",
        detail:
          "Message preview review is required before creating a pending final send authorization placeholder.",
        sourceStep: "customer_send_request_gate",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before creating a pending final send authorization placeholder.",
        sourceStep: "customer_send_request_gate",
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
        sourceStep: "customer_send_request_gate",
      }),
    );
  }

  if (
    requestStatus !==
      customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION &&
    evidencePackage.package_status ===
      preSendReviewEvidencePackageStatuses.READY_FOR_INTERNAL_PRESEND_REVIEW
  ) {
    reasons.push(
      createReason({
        reasonKey: `manual_gate_status:${requestStatus}`,
        severity: "medium",
        detail:
          "The operator chose to return, block, or cancel instead of requesting final send authorization.",
        sourceStep: "customer_send_request_gate",
      }),
    );
  }

  return reasons;
};

const validateRequest = ({ requestStatus, blockingReasons }) => {
  if (
    requestStatus ===
      customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION &&
    blockingReasons.length > 0
  ) {
    throw new Error(
      "customer send request cannot enter pending final authorization until the pre-send evidence package is ready, recipient and preview are reviewed, risk is acknowledged, the send lock exists, and required checks are satisfied.",
    );
  }
};

const buildSendLock = ({
  requestStatus,
  evidencePackage,
  riskAcknowledged,
  sendLockAcknowledged,
  blockingReasons,
}) =>
  sendLockAcknowledged === true
    ? {
        locked: true,
        status: "locked_until_final_human_send_authorization_recheck",
        request_status: requestStatus,
        source_package_status: evidencePackage.package_status,
        risk_acknowledged: riskAcknowledged,
        blocking_reason_count: blockingReasons.length,
        requires_tenant_presend_request_final_authorization_recheck: true,
        label:
          "Customer send request is a placeholder gate only. Any future real send phase must re-check tenant, pre-send evidence, recipient review, message preview, risk acknowledgement, send lock, and final human authorization before doing anything.",
      }
    : null;

const toSourcePackageSummary = (evidencePackage) => ({
  pre_send_review_evidence_package_id:
    evidencePackage.pre_send_review_evidence_package_id,
  pre_send_review_confirmation_id:
    evidencePackage.pre_send_review_confirmation_id,
  package_status: evidencePackage.package_status,
  missing_step_count: evidencePackage.missing_steps.length,
  risk_item_count: evidencePackage.risk_items.length,
  pre_send_preflight_check_count:
    evidencePackage.pre_send_preflight_checks.length,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachRequestReadModel = ({ request, packagesById }) => {
  const evidencePackage =
    packagesById[request.pre_send_review_evidence_package_id] ?? null;

  return {
    ...request,
    source_pre_send_review_evidence_package_visible:
      Boolean(evidencePackage),
    source_pre_send_review_evidence_package_summary: evidencePackage
      ? toSourcePackageSummary(evidencePackage)
      : null,
    customer_send_request_placeholder_only: true,
    final_human_authorization_required: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
  };
};

export const createCustomerSendRequest = ({
  context,
  store,
  preSendReviewEvidencePackageId,
  requestStatus =
    customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION,
  requestReason,
  recipientReviewed = false,
  messagePreviewReviewed = false,
  riskAcknowledged = false,
  sendLockAcknowledged = true,
  createdAt = new Date().toISOString(),
  packageCreatedAt = createdAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedPackageId = requireString(
    preSendReviewEvidencePackageId,
    "preSendReviewEvidencePackageId",
  );
  const normalizedStatus = requireStatus(requestStatus);
  const normalizedReason = requireString(requestReason, "requestReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_CUSTOMER_SEND_REQUESTS,
    action: "customer_send_requests.create",
    resourceType: "customer_send_requests",
    resourceId: normalizedPackageId,
    audit,
  });

  const evidencePackages = readTenantPreSendReviewEvidencePackages({
    context: authenticatedContext,
    store,
    createdAt: packageCreatedAt,
    packageCreatedAt: customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).evidence_packages;
  const evidencePackage = evidencePackages.find(
    (record) =>
      record.pre_send_review_evidence_package_id === normalizedPackageId,
  );

  if (!evidencePackage) {
    throw new Error(
      "pre-send review evidence package was not found for the current tenant.",
    );
  }

  const blockingReasons = buildBlockingReasons({
    evidencePackage,
    requestStatus: normalizedStatus,
    recipientReviewed,
    messagePreviewReviewed,
    riskAcknowledged,
    sendLockAcknowledged,
  });

  validateRequest({
    requestStatus: normalizedStatus,
    blockingReasons,
  });

  const requests = recordsFor(store, "customer_send_requests");
  const existingRequest = requests.find(
    (record) =>
      record.tenant_id === authenticatedContext.tenant_id &&
      record.pre_send_review_evidence_package_id === normalizedPackageId,
  );

  if (existingRequest) {
    throw new Error("pre-send review evidence package already has a customer send request.");
  }

  const requestId = createScopedId(
    "customer_send_request",
    [
      authenticatedContext.tenant_id,
      normalizedPackageId,
      normalizedStatus,
      requests.length + 1,
    ],
    requests,
  );
  const sendLock = buildSendLock({
    requestStatus: normalizedStatus,
    evidencePackage,
    riskAcknowledged,
    sendLockAcknowledged,
    blockingReasons,
  });
  const requestRecord = {
    id: requestId,
    customer_send_request_id: requestId,
    tenant_id: authenticatedContext.tenant_id,
    pre_send_review_evidence_package_id:
      evidencePackage.pre_send_review_evidence_package_id,
    request_status: normalizedStatus,
    requested_by: authenticatedContext.user_id,
    request_reason: normalizedReason,
    recipient_reviewed: recipientReviewed === true,
    message_preview_reviewed: messagePreviewReviewed === true,
    risk_acknowledged: riskAcknowledged === true,
    send_lock: sendLock,
    blocking_reasons: blockingReasons,
    source_package_status: evidencePackage.package_status,
    source_missing_step_count: evidencePackage.missing_steps.length,
    source_risk_item_count: evidencePackage.risk_items.length,
    source_preflight_check_count:
      evidencePackage.pre_send_preflight_checks.length,
    created_at: normalizedCreatedAt,
    customer_send_request_placeholder_only: true,
    final_human_authorization_required: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send request is only a final human authorization gate placeholder. It does not send customer messages, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(requestRecord);
  requests.push(requestRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "customer_send_requests.created",
    resource_type: "customer_send_requests",
    resource_id: requestId,
    detail: {
      pre_send_review_evidence_package_id:
        evidencePackage.pre_send_review_evidence_package_id,
      source_package_status: evidencePackage.package_status,
      request_status: normalizedStatus,
      recipient_reviewed: recipientReviewed === true,
      message_preview_reviewed: messagePreviewReviewed === true,
      risk_acknowledged: riskAcknowledged === true,
      send_lock_recorded: Boolean(sendLock),
      customer_send_request_placeholder_only: true,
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
    customer_send_request_placeholder_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};

export const readTenantCustomerSendRequests = ({
  context,
  store,
  packageCreatedAt = new Date().toISOString(),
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
  const evidencePackages = readTenantPreSendReviewEvidencePackages({
    context: authenticatedContext,
    store,
    createdAt: packageCreatedAt,
    packageCreatedAt: customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).evidence_packages;
  const packagesById = Object.fromEntries(
    evidencePackages.map((evidencePackage) => [
      evidencePackage.pre_send_review_evidence_package_id,
      evidencePackage,
    ]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    requests: requests
      .map((request) => attachRequestReadModel({ request, packagesById }))
      .sort(sortByCreatedAtDesc),
    customer_send_request_placeholder_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};
