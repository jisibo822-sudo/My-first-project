import {
  customerSendHandoffOverviewStatuses,
  readTenantCustomerSendHandoffOverview,
} from "./customerSendHandoffOverview.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendHandoffConfirmationDecisions = Object.freeze({
  CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW:
    "confirm_for_future_customer_send_review",
  RETURN_CUSTOMER_SEND_HANDOFF: "return_customer_send_handoff",
  BLOCK_CUSTOMER_SEND_HANDOFF: "block_customer_send_handoff",
  CANCEL_CUSTOMER_SEND_HANDOFF: "cancel_customer_send_handoff",
});

export const customerSendHandoffConfirmationStatuses = Object.freeze({
  CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_REVIEW:
    "confirmed_for_future_customer_send_review",
  RETURNED_FOR_CUSTOMER_SEND_HANDOFF: "returned_for_customer_send_handoff",
  BLOCKED_FOR_CUSTOMER_SEND_HANDOFF: "blocked_for_customer_send_handoff",
  CANCELLED_FOR_CUSTOMER_SEND_HANDOFF: "cancelled_for_customer_send_handoff",
});

const decisionToStatus = Object.freeze({
  [customerSendHandoffConfirmationDecisions
    .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW]:
    customerSendHandoffConfirmationStatuses
      .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
  [customerSendHandoffConfirmationDecisions.RETURN_CUSTOMER_SEND_HANDOFF]:
    customerSendHandoffConfirmationStatuses.RETURNED_FOR_CUSTOMER_SEND_HANDOFF,
  [customerSendHandoffConfirmationDecisions.BLOCK_CUSTOMER_SEND_HANDOFF]:
    customerSendHandoffConfirmationStatuses.BLOCKED_FOR_CUSTOMER_SEND_HANDOFF,
  [customerSendHandoffConfirmationDecisions.CANCEL_CUSTOMER_SEND_HANDOFF]:
    customerSendHandoffConfirmationStatuses.CANCELLED_FOR_CUSTOMER_SEND_HANDOFF,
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

  if (
    !Object.values(customerSendHandoffConfirmationDecisions).includes(
      normalizedDecision,
    )
  ) {
    throw new Error(
      "customer send handoff confirmation decision is not supported.",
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
          `customer send handoff confirmation must not expose ${fieldName}.`,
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

const isConfirmDecision = (decision) =>
  decision ===
  customerSendHandoffConfirmationDecisions
    .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW;

const hasIncompleteHandoffChain = (overview) => {
  const hasUnreadySection = overview.handoff_sections.some((section) =>
    ["missing", "waiting", "blocked"].includes(section.section_status),
  );
  const hasActionBeyondBoundary = overview.internal_followup_actions.some(
    (action) => action.action_key !== "preserve_non_send_boundary",
  );

  return hasUnreadySection || hasActionBeyondBoundary;
};

const buildBlockingReasons = ({
  overview,
  decision,
  riskAcknowledged,
  handoffLockAcknowledged,
  sendLockAcknowledged,
}) => {
  const reasons = [];

  if (
    overview.overview_status !==
    customerSendHandoffOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF
  ) {
    reasons.push(
      createReason({
        reasonKey: `customer_send_handoff_overview_status:${overview.overview_status}`,
        severity:
          overview.overview_status ===
          customerSendHandoffOverviewStatuses
            .WAITING_FOR_CUSTOMER_SEND_SNAPSHOT
            ? "medium"
            : "high",
        detail:
          "Only a ready internal customer-send handoff overview can be confirmed for future customer-send review.",
        sourceStep: "customer_send_handoff_overview",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before recording future customer-send review confirmation.",
        sourceStep: "customer_send_handoff_confirmation_gate",
      }),
    );
  }

  if (handoffLockAcknowledged !== true) {
    reasons.push(
      createReason({
        reasonKey: "handoff_lock:missing",
        severity: "high",
        detail:
          "A handoff lock is required and only states that any future real customer-send phase must re-check the full handoff chain.",
        sourceStep: "customer_send_handoff_confirmation_gate",
      }),
    );
  }

  if (
    sendLockAcknowledged !== true ||
    overview.final_send_readiness.send_lock_ready !== true
  ) {
    reasons.push(
      createReason({
        reasonKey: "send_lock:missing",
        severity: "high",
        detail:
          "The source overview must still report a valid send lock before future customer-send review confirmation can be recorded.",
        sourceStep: "final_send_readiness",
      }),
    );
  }

  if (overview.final_send_readiness.audit_lock_ready !== true) {
    reasons.push(
      createReason({
        reasonKey: "audit_lock:missing",
        severity: "high",
        detail:
          "The source overview must still report the upstream audit lock before confirmation can be recorded.",
        sourceStep: "final_send_readiness",
      }),
    );
  }

  if (hasIncompleteHandoffChain(overview)) {
    reasons.push(
      createReason({
        reasonKey: "customer_send_handoff_chain:incomplete",
        severity: "high",
        detail:
          "The source handoff overview still reports missing, waiting, blocked, or manual-review evidence.",
        sourceStep: "customer_send_handoff_overview",
      }),
    );
  }

  if (overview.risk_summary.risk_count > 0) {
    reasons.push(
      createReason({
        reasonKey: "risk_summary:not_clear",
        severity:
          overview.risk_summary.high_risk_count > 0 ? "high" : "medium",
        detail:
          "The source handoff overview still reports risk items, so future customer-send review confirmation must remain blocked.",
        sourceStep: "risk_summary",
      }),
    );
  }

  if (!isConfirmDecision(decision)) {
    reasons.push(
      createReason({
        reasonKey: `manual_handoff_decision:${decision}`,
        severity: "medium",
        detail:
          "The operator chose to return, block, or cancel instead of confirming future customer-send review.",
        sourceStep: "customer_send_handoff_confirmation_gate",
      }),
    );
  }

  return reasons;
};

const validateDecision = ({ decision, blockingReasons }) => {
  if (isConfirmDecision(decision) && blockingReasons.length > 0) {
    throw new Error(
      "customer send handoff cannot be confirmed until the overview is ready, risk is acknowledged, handoff lock and send lock exist, and the upstream evidence chain is complete.",
    );
  }
};

const buildHandoffLock = ({
  overview,
  decision,
  status,
  riskAcknowledged,
  handoffLockAcknowledged,
  sendLockAcknowledged,
  blockingReasons,
}) =>
  handoffLockAcknowledged === true
    ? {
        locked: true,
        status:
          "locked_until_future_customer_send_review_handoff_chain_recheck",
        decision,
        confirmation_status: status,
        source_overview_status: overview.overview_status,
        risk_acknowledged: riskAcknowledged,
        send_lock_acknowledged: sendLockAcknowledged,
        blocking_reason_count: blockingReasons.length,
        requires_tenant_overview_snapshot_risk_handoff_recheck: true,
        label:
          "Customer send handoff confirmation is a gate record only. Any future real customer-send phase must re-check tenant, handoff overview, authorization snapshot, risk acknowledgement, handoff lock, send lock, and execution environment before doing anything.",
      }
    : null;

const buildSendLock = ({ overview, decision, status }) => ({
  locked: overview.final_send_readiness.send_lock_ready === true,
  status:
    overview.final_send_readiness.send_lock_ready === true
      ? "source_customer_send_handoff_send_lock_ready_for_future_recheck"
      : "missing_source_customer_send_handoff_send_lock",
  decision,
  confirmation_status: status,
  source_overview_status: overview.overview_status,
  requires_future_real_send_recheck: true,
  label:
    "This send lock snapshot cannot send, queue, deliver, sync, download, create files, or create a platform request.",
});

const requireConfirmationReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS,
    action: "customer_send_handoff_confirmations.read",
    resourceType: "customer_send_handoff_confirmations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "customer_send_handoff_confirmations"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS,
    resourceType: "customer_send_handoff_confirmations",
  });
};

const toOverviewSummary = (overview) => ({
  customer_send_handoff_overview_id:
    overview.customer_send_handoff_overview_id,
  customer_send_authorization_snapshot_id:
    overview.customer_send_authorization_snapshot_id,
  overview_status: overview.overview_status,
  merchant_summary_text: overview.merchant_visible_summary.summary_text,
  risk_count: overview.risk_summary.risk_count,
  high_risk_count: overview.risk_summary.high_risk_count,
  audit_lock_ready: overview.final_send_readiness.audit_lock_ready,
  send_lock_ready: overview.final_send_readiness.send_lock_ready,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const attachConfirmationReadModel = ({ confirmation, overview }) => {
  const overviewMatches =
    overview.customer_send_handoff_overview_id ===
    confirmation.customer_send_handoff_overview_id;

  return {
    ...confirmation,
    source_handoff_overview_visible: overviewMatches,
    source_handoff_overview_summary: overviewMatches
      ? toOverviewSummary(overview)
      : null,
    non_sendable_protection: {
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      confirmation_does_not_send_customer: true,
      confirmation_does_not_create_task: true,
      confirmation_does_not_create_platform_request: true,
      handoff_lock_status: confirmation.handoff_lock?.status ?? "missing",
      send_lock_status: confirmation.send_lock?.status ?? "missing",
      blocking_or_return_reason_count:
        confirmation.blocking_or_return_reasons.length,
      label:
        "This is a customer-send handoff confirmation gate record only. It cannot send, deliver, execute, download, sync, create files, create links, create jobs, create queues, or contact customers.",
    },
    confirmation_gate_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordCustomerSendHandoffConfirmation = ({
  context,
  store,
  customerSendHandoffOverviewId,
  decision,
  confirmationReason,
  riskAcknowledged = false,
  handoffLockAcknowledged = true,
  sendLockAcknowledged = true,
  createdAt = new Date().toISOString(),
  handoffCreatedAt = createdAt,
  snapshotCreatedAt = handoffCreatedAt,
  packageCreatedAt = snapshotCreatedAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedOverviewId = requireString(
    customerSendHandoffOverviewId,
    "customerSendHandoffOverviewId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedReason = requireString(
    confirmationReason,
    "confirmationReason",
  );
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS,
    action: "customer_send_handoff_confirmations.record",
    resourceType: "customer_send_handoff_confirmations",
    resourceId: normalizedOverviewId,
    audit,
  });

  const overview = readTenantCustomerSendHandoffOverview({
    context: authenticatedContext,
    store,
    createdAt: handoffCreatedAt,
    snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).overview;

  if (overview.customer_send_handoff_overview_id !== normalizedOverviewId) {
    throw new Error(
      "customer send handoff overview was not found for the current tenant.",
    );
  }

  const blockingReasons = buildBlockingReasons({
    overview,
    decision: normalizedDecision,
    riskAcknowledged,
    handoffLockAcknowledged,
    sendLockAcknowledged,
  });

  validateDecision({
    decision: normalizedDecision,
    blockingReasons,
  });

  const confirmations = recordsFor(
    store,
    "customer_send_handoff_confirmations",
  );
  const confirmationStatus = decisionToStatus[normalizedDecision];
  const confirmationId = createScopedId(
    "customer_send_handoff_confirmation",
    [
      authenticatedContext.tenant_id,
      normalizedOverviewId,
      normalizedDecision,
      confirmations.length + 1,
    ],
    confirmations,
  );
  const handoffLock = buildHandoffLock({
    overview,
    decision: normalizedDecision,
    status: confirmationStatus,
    riskAcknowledged,
    handoffLockAcknowledged,
    sendLockAcknowledged,
    blockingReasons,
  });
  const sendLock = buildSendLock({
    overview,
    decision: normalizedDecision,
    status: confirmationStatus,
  });
  const confirmationRecord = {
    id: confirmationId,
    customer_send_handoff_confirmation_id: confirmationId,
    tenant_id: authenticatedContext.tenant_id,
    customer_send_handoff_overview_id:
      overview.customer_send_handoff_overview_id,
    customer_send_authorization_snapshot_id:
      overview.customer_send_authorization_snapshot_id,
    decision: normalizedDecision,
    confirmation_status: confirmationStatus,
    confirmed_by: authenticatedContext.user_id,
    confirmation_reason: normalizedReason,
    risk_acknowledged: riskAcknowledged === true,
    handoff_lock: handoffLock,
    send_lock: sendLock,
    blocking_or_return_reasons: blockingReasons,
    overview_status_at_decision: overview.overview_status,
    source_snapshot_status_at_decision:
      overview.final_send_readiness.source_snapshot_status,
    source_overview_risk_count: overview.risk_summary.risk_count,
    created_at: normalizedCreatedAt,
    confirmation_gate_only: true,
    customer_send_handoff_confirmation_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send handoff confirmation only records a gate decision and non-sendable locks. It does not send customer messages, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(confirmationRecord);
  confirmations.push(confirmationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "customer_send_handoff_confirmations.recorded",
    resource_type: "customer_send_handoff_confirmations",
    resource_id: confirmationId,
    detail: {
      customer_send_handoff_overview_id:
        overview.customer_send_handoff_overview_id,
      decision: normalizedDecision,
      confirmation_status: confirmationStatus,
      risk_acknowledged: riskAcknowledged === true,
      handoff_lock_recorded: Boolean(handoffLock),
      send_lock_recorded: sendLock.locked,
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
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
  };
};

export const readTenantCustomerSendHandoffConfirmations = ({
  context,
  store,
  handoffCreatedAt = new Date().toISOString(),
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
  const overview = readTenantCustomerSendHandoffOverview({
    context: authenticatedContext,
    store,
    createdAt: handoffCreatedAt,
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
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
  };
};
