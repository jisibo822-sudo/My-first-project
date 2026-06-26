import {
  customerDeliveryMethodEvidencePackageStatuses,
  readTenantCustomerDeliveryMethodEvidencePackages,
} from "./customerDeliveryMethodEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const preSendReviewConfirmationDecisions = Object.freeze({
  CONFIRM_FOR_FUTURE_PRESEND_REVIEW:
    "confirm_for_future_presend_review",
  RETURN_FOR_MISSING_EVIDENCE: "return_for_missing_evidence",
  BLOCK_PRESEND_REVIEW: "block_presend_review",
  CANCEL_PRESEND_REVIEW: "cancel_presend_review",
});

export const preSendReviewConfirmationStatuses = Object.freeze({
  CONFIRMED_FOR_FUTURE_PRESEND_REVIEW:
    "confirmed_for_future_presend_review",
  RETURNED_FOR_MISSING_EVIDENCE: "returned_for_missing_evidence",
  BLOCKED_FOR_PRESEND_REVIEW: "blocked_for_presend_review",
  CANCELLED_FOR_PRESEND_REVIEW: "cancelled_for_presend_review",
});

const decisionToStatus = Object.freeze({
  [preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW]:
    preSendReviewConfirmationStatuses.CONFIRMED_FOR_FUTURE_PRESEND_REVIEW,
  [preSendReviewConfirmationDecisions.RETURN_FOR_MISSING_EVIDENCE]:
    preSendReviewConfirmationStatuses.RETURNED_FOR_MISSING_EVIDENCE,
  [preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW]:
    preSendReviewConfirmationStatuses.BLOCKED_FOR_PRESEND_REVIEW,
  [preSendReviewConfirmationDecisions.CANCEL_PRESEND_REVIEW]:
    preSendReviewConfirmationStatuses.CANCELLED_FOR_PRESEND_REVIEW,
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

  if (!Object.values(preSendReviewConfirmationDecisions).includes(
    normalizedDecision,
  )) {
    throw new Error("pre-send review confirmation decision is not supported.");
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
          `pre-send review confirmation must not expose ${fieldName}.`,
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

const requireConfirmationReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_PRE_SEND_REVIEW_CONFIRMATIONS,
    action: "pre_send_review_confirmations.read",
    resourceType: "pre_send_review_confirmations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "pre_send_review_confirmations"),
    context: authenticatedContext,
    permission: permissions.READ_PRE_SEND_REVIEW_CONFIRMATIONS,
    resourceType: "pre_send_review_confirmations",
  });
};

const findVisibleEvidencePackage = ({
  context,
  store,
  evidencePackageId,
  createdAt,
  overviewCreatedAt,
  audit,
  redactionTextSamples,
}) =>
  readTenantCustomerDeliveryMethodEvidencePackages({
    context,
    store,
    createdAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).evidence_packages.find(
    (evidencePackage) =>
      evidencePackage.customer_delivery_method_evidence_package_id ===
      evidencePackageId,
  );

const packageHasSatisfiedPreSendChecks = (evidencePackage) =>
  evidencePackage.missing_steps.length === 0 &&
  evidencePackage.risk_items.length === 0 &&
  evidencePackage.pre_send_checks.every((check) =>
    ["ready", "protected"].includes(check.check_status),
  );

const buildLockState = ({
  decision,
  evidencePackage,
  riskAcknowledged,
  lockAcknowledged,
  blockingReasons,
}) =>
  lockAcknowledged === true
    ? {
        locked: true,
        status: "locked_until_future_presend_review_recheck",
        decision,
        source_package_status: evidencePackage.package_status,
        risk_acknowledged: riskAcknowledged,
        blocking_reason_count: blockingReasons.length,
        requires_tenant_package_risk_and_send_boundary_recheck: true,
        label:
          "Pre-send review confirmation is only a gate record. Any future real customer-facing phase must re-check tenant, evidence package, risk acknowledgement, locks, and non-sendable boundary before doing anything.",
      }
    : null;

const getBlockingReasons = ({
  evidencePackage,
  decision,
  riskAcknowledged,
  lockAcknowledged,
}) => {
  const reasons = [];

  if (
    evidencePackage.package_status !==
    customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW
  ) {
    reasons.push(
      createReason({
        reasonKey: `evidence_package_status:${evidencePackage.package_status}`,
        severity:
          evidencePackage.package_status ===
          customerDeliveryMethodEvidencePackageStatuses
            .WAITING_FOR_DELIVERY_METHOD
            ? "medium"
            : "high",
        detail:
          "Only a ready-for-presend-review evidence package can be confirmed for future pre-send review.",
        sourceStep: "customer_delivery_method_evidence_package",
      }),
    );
  }

  if (packageHasSatisfiedPreSendChecks(evidencePackage) !== true) {
    reasons.push(
      createReason({
        reasonKey: "pre_send_evidence_chain:incomplete_or_blocked",
        severity: "high",
        detail:
          "Missing steps, risk items, or non-ready pre-send checks prevent confirmation.",
        sourceStep: "pre_send_checks",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before confirming future pre-send review.",
        sourceStep: "pre_send_review_confirmation_gate",
      }),
    );
  }

  if (lockAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "pre_send_review_lock:missing",
        severity: "high",
        detail:
          "A pre-send review lock is required and only states that future real sending must re-check the full chain.",
        sourceStep: "pre_send_review_confirmation_gate",
      }),
    );
  }

  if (
    decision !==
    preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW &&
    evidencePackage.package_status ===
      customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW
  ) {
    reasons.push(
      createReason({
        reasonKey: `manual_gate_decision:${decision}`,
        severity: "medium",
        detail:
          "The reviewer chose to return, block, or cancel instead of confirming the ready package.",
        sourceStep: "pre_send_review_confirmation_gate",
      }),
    );
  }

  return reasons;
};

const validateDecision = ({ decision, evidencePackage, blockingReasons }) => {
  if (
    decision ===
      preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW &&
    blockingReasons.length > 0
  ) {
    throw new Error(
      "pre-send review cannot be confirmed until the evidence package is ready, risk is acknowledged, the lock exists, and required checks are satisfied.",
    );
  }

  if (
    decision ===
      preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW &&
    evidencePackage.package_status !==
      customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW
  ) {
    throw new Error(
      "only ready_for_presend_review evidence packages can be confirmed.",
    );
  }
};

const toSourcePackageSummary = (evidencePackage) => ({
  customer_delivery_method_evidence_package_id:
    evidencePackage.customer_delivery_method_evidence_package_id,
  customer_delivery_method_confirmation_id:
    evidencePackage.customer_delivery_method_confirmation_id,
  package_status: evidencePackage.package_status,
  missing_step_count: evidencePackage.missing_steps.length,
  risk_item_count: evidencePackage.risk_items.length,
  pre_send_check_count: evidencePackage.pre_send_checks.length,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachConfirmationReadModel = ({ confirmation, sourcePackage }) => {
  const sourceMatches =
    sourcePackage?.customer_delivery_method_evidence_package_id ===
    confirmation.customer_delivery_method_evidence_package_id;

  return {
    ...confirmation,
    source_evidence_package_visible: sourceMatches,
    source_evidence_package_summary: sourceMatches
      ? toSourcePackageSummary(sourcePackage)
      : null,
    non_sendable_review: {
      decision: confirmation.decision,
      status: confirmation.status,
      lock_status: confirmation.lock_state?.status ?? "missing",
      blocking_reason_count: confirmation.blocking_reasons.length,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      label:
        "This is a pre-send review gate record only. It cannot send, deliver, execute, generate files, create links, or contact customers.",
    },
    gate_record_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
    no_real_export_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordPreSendReviewConfirmation = ({
  context,
  store,
  customerDeliveryMethodEvidencePackageId,
  decision,
  reason,
  riskAcknowledged = false,
  lockAcknowledged = true,
  createdAt = new Date().toISOString(),
  overviewCreatedAt = createdAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedPackageId = requireString(
    customerDeliveryMethodEvidencePackageId,
    "customerDeliveryMethodEvidencePackageId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedReason = requireString(reason, "reason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_PRE_SEND_REVIEW_CONFIRMATIONS,
    action: "pre_send_review_confirmations.record",
    resourceType: "pre_send_review_confirmations",
    resourceId: normalizedPackageId,
    audit,
  });

  const sourcePackage = findVisibleEvidencePackage({
    context: authenticatedContext,
    store,
    evidencePackageId: normalizedPackageId,
    createdAt: normalizedCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  });

  if (!sourcePackage) {
    throw new Error(
      "customer delivery method evidence package was not found for the current tenant.",
    );
  }

  const blockingReasons = getBlockingReasons({
    evidencePackage: sourcePackage,
    decision: normalizedDecision,
    riskAcknowledged,
    lockAcknowledged,
  });

  validateDecision({
    decision: normalizedDecision,
    evidencePackage: sourcePackage,
    blockingReasons,
  });

  const confirmations = recordsFor(store, "pre_send_review_confirmations");
  const confirmationId = createScopedId(
    "pre_send_review_confirmation",
    [
      authenticatedContext.tenant_id,
      normalizedPackageId,
      normalizedDecision,
      confirmations.length + 1,
    ],
    confirmations,
  );
  const lockState = buildLockState({
    decision: normalizedDecision,
    evidencePackage: sourcePackage,
    riskAcknowledged,
    lockAcknowledged,
    blockingReasons,
  });
  const confirmationRecord = {
    id: confirmationId,
    pre_send_review_confirmation_id: confirmationId,
    tenant_id: authenticatedContext.tenant_id,
    customer_delivery_method_evidence_package_id: normalizedPackageId,
    decision: normalizedDecision,
    status: decisionToStatus[normalizedDecision],
    reviewer_user_id: authenticatedContext.user_id,
    reason: normalizedReason,
    risk_acknowledged: riskAcknowledged,
    lock_state: lockState,
    blocking_reasons: blockingReasons,
    source_package_status: sourcePackage.package_status,
    source_missing_step_count: sourcePackage.missing_steps.length,
    source_risk_item_count: sourcePackage.risk_items.length,
    created_at: normalizedCreatedAt,
    gate_record_only: true,
    pre_send_review_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This pre-send review confirmation is a non-sendable gate record only. It does not send, deliver, export, download, sync, queue, generate files, or write customer-facing artifacts.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(confirmationRecord);
  confirmations.push(confirmationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "pre_send_review_confirmations.recorded",
    resource_type: "pre_send_review_confirmations",
    resource_id: confirmationId,
    detail: {
      customer_delivery_method_evidence_package_id: normalizedPackageId,
      decision: normalizedDecision,
      status: confirmationRecord.status,
      risk_acknowledged: riskAcknowledged,
      lock_recorded: Boolean(lockState),
      gate_record_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      file_generation_started: false,
      export_job_created: false,
      queue_record_created: false,
      worker_started: false,
      customer_delivery_task_created: false,
      customer_attachment_created: false,
      access_link_created: false,
      real_file_created: false,
      disk_report_written: false,
      platform_write_performed: false,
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
    gate_record_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
  };
};

export const readTenantPreSendReviewConfirmations = ({
  context,
  store,
  packageCreatedAt = new Date().toISOString(),
  overviewCreatedAt = packageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const confirmations = requireConfirmationReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const sourcePackages = readTenantCustomerDeliveryMethodEvidencePackages({
    context: authenticatedContext,
    store,
    createdAt: packageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).evidence_packages;

  return {
    tenant_id: authenticatedContext.tenant_id,
    confirmations: confirmations
      .map((confirmation) =>
        attachConfirmationReadModel({
          confirmation,
          sourcePackage: sourcePackages.find(
            (sourcePackage) =>
              sourcePackage.customer_delivery_method_evidence_package_id ===
              confirmation.customer_delivery_method_evidence_package_id,
          ),
        }),
      )
      .sort(sortByCreatedAtDesc),
    gate_record_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
  };
};
