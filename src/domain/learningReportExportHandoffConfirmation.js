import {
  readTenantReportExportHandoffOverview,
  reportExportHandoffOverviewStatuses,
} from "./learningReportExportHandoffOverview.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const reportExportHandoffConfirmationDecisions = Object.freeze({
  CONFIRM_FOR_FUTURE_DELIVERY_REVIEW:
    "confirm_for_future_delivery_review",
  RETURN_FOR_REVISION: "return_for_revision",
  BLOCK_BEFORE_DELIVERY: "block_before_delivery",
  CANCEL_BEFORE_DELIVERY: "cancel_before_delivery",
});

const writableConfirmationDecisions = Object.freeze(
  Object.values(reportExportHandoffConfirmationDecisions),
);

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

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const requireConfirmationDecision = (decision) => {
  const normalizedDecision = requireString(decision, "confirmationDecision");

  if (!writableConfirmationDecisions.includes(normalizedDecision)) {
    throw new Error("report export handoff confirmation decision is not supported.");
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
          `report export handoff confirmation must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const createBlockingReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
});

const buildDeliveryLock = ({
  confirmationDecision,
  overview,
  merchantSummaryAcknowledged,
  riskAcknowledged,
  deliveryLockAcknowledged,
  blockingReasons,
}) =>
  deliveryLockAcknowledged === true
    ? {
        locked: true,
        status:
          "locked_until_future_delivery_recheck_and_customer_method_confirmation",
        confirmation_decision: confirmationDecision,
        handoff_status: overview.handoff_status,
        merchant_summary_acknowledged: merchantSummaryAcknowledged,
        risk_acknowledged: riskAcknowledged,
        blocking_reason_count: blockingReasons.length,
        requires_tenant_handoff_snapshot_risk_customer_method_recheck: true,
        label:
          "Handoff confirmation is a gate record only. Any future real delivery phase must re-check tenant, handoff overview, final snapshot chain, merchant summary, risks, delivery lock, and customer delivery method before any delivery artifact or customer-facing action.",
      }
    : null;

const hasIncompleteHandoffChain = (overview) => {
  const hasUnreadySection = overview.handoff_sections.some((section) =>
    ["missing", "waiting", "blocked"].includes(section.section_status),
  );
  const hasActionBeyondBoundary = overview.internal_actions_required.some(
    (action) => action.action_key !== "preserve_non_execution_boundary",
  );

  return hasUnreadySection || hasActionBeyondBoundary;
};

const getConfirmationBlockingReasons = ({
  overview,
  merchantSummaryAcknowledged,
  riskAcknowledged,
  deliveryLockAcknowledged,
}) => {
  const reasons = [];

  if (
    overview.handoff_status !==
    reportExportHandoffOverviewStatuses.READY_FOR_INTERNAL_HANDOFF_REVIEW
  ) {
    reasons.push(
      createBlockingReason({
        reasonKey: `handoff_status:${overview.handoff_status}`,
        severity: "high",
        detail:
          "Only a ready internal handoff overview can be confirmed for future delivery review.",
        sourceStep: "export_handoff_overview",
      }),
    );
  }

  if (merchantSummaryAcknowledged !== true) {
    reasons.push(
      createBlockingReason({
        reasonKey: "merchant_summary_acknowledgement:missing",
        severity: "high",
        detail:
          "The merchant-visible summary must be acknowledged before recording a future delivery review confirmation.",
        sourceStep: "merchant_visible_summary",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createBlockingReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before recording a future delivery review confirmation.",
        sourceStep: "risk_summary",
      }),
    );
  }

  if (deliveryLockAcknowledged !== true) {
    reasons.push(
      createBlockingReason({
        reasonKey: "delivery_lock:missing",
        severity: "high",
        detail:
          "A delivery lock is required and only states that future real delivery must be rechecked; it cannot trigger delivery.",
        sourceStep: "handoff_confirmation_gate",
      }),
    );
  }

  if (hasIncompleteHandoffChain(overview)) {
    reasons.push(
      createBlockingReason({
        reasonKey: "handoff_chain:incomplete",
        severity: "high",
        detail:
          "The source handoff overview still reports missing, waiting, blocked, or manual-review evidence.",
        sourceStep: "export_handoff_overview",
      }),
    );
  }

  if (overview.risk_summary.risk_count > 0) {
    reasons.push(
      createBlockingReason({
        reasonKey: "risk_summary:not_clear",
        severity:
          overview.risk_summary.high_risk_count > 0 ? "high" : "medium",
        detail:
          "The handoff overview still reports risk items, so future delivery review confirmation must remain blocked.",
        sourceStep: "risk_summary",
      }),
    );
  }

  return reasons;
};

const validateConfirmationDecision = ({
  confirmationDecision,
  blockingReasons,
}) => {
  if (
    confirmationDecision ===
      reportExportHandoffConfirmationDecisions
        .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW &&
    blockingReasons.length > 0
  ) {
    throw new Error(
      "handoff overview cannot be confirmed until summary acknowledgement, risk acknowledgement, delivery lock, and evidence chain are complete.",
    );
  }
};

const requireConfirmationReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
    action: "report_export_handoff_confirmations.read",
    resourceType: "report_export_handoff_confirmations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "report_export_handoff_confirmations"),
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
    resourceType: "report_export_handoff_confirmations",
  });
};

const toOverviewSummary = (overview) => ({
  export_handoff_overview_id: overview.export_handoff_overview_id,
  export_authorization_evidence_snapshot_id:
    overview.export_authorization_evidence_snapshot_id,
  handoff_status: overview.handoff_status,
  merchant_summary_text: overview.merchant_visible_summary.summary_text,
  risk_count: overview.risk_summary.risk_count,
  high_risk_count: overview.risk_summary.high_risk_count,
  executable_now: false,
});

const attachConfirmationReadModel = ({ confirmation, overview }) => {
  const overviewMatches =
    overview.export_handoff_overview_id ===
    confirmation.export_handoff_overview_id;

  return {
    ...confirmation,
    source_handoff_overview_visible: overviewMatches,
    source_handoff_overview_summary: overviewMatches
      ? toOverviewSummary(overview)
      : null,
    non_delivery_protection: {
      deliverable_now: false,
      executable_now: false,
      confirmation_does_not_generate_file: true,
      confirmation_does_not_send_customer: true,
      confirmation_does_not_create_task: true,
      delivery_lock_status: confirmation.delivery_lock?.status ?? "missing",
      blocking_or_return_reason_count:
        confirmation.blocking_or_return_reasons.length,
    },
    confirmation_gate_only: true,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    no_real_export_actions_available: true,
  };
};

export const recordReportExportHandoffConfirmation = ({
  context,
  store,
  exportHandoffOverviewId,
  confirmationDecision,
  confirmationReason,
  merchantSummaryAcknowledged = false,
  riskAcknowledged = false,
  deliveryLockAcknowledged = true,
  createdAt = new Date().toISOString(),
  overviewCreatedAt = createdAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedOverviewId = requireString(
    exportHandoffOverviewId,
    "exportHandoffOverviewId",
  );
  const normalizedDecision = requireConfirmationDecision(confirmationDecision);
  const normalizedReason = requireString(
    confirmationReason,
    "confirmationReason",
  );
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
    action: "report_export_handoff_confirmations.record",
    resourceType: "report_export_handoff_confirmations",
    resourceId: normalizedOverviewId,
    audit,
  });

  const overview = readTenantReportExportHandoffOverview({
    context: authenticatedContext,
    store,
    createdAt: overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).overview;

  if (overview.export_handoff_overview_id !== normalizedOverviewId) {
    throw new Error(
      "report export handoff overview was not found for the current tenant.",
    );
  }

  const blockingReasons = getConfirmationBlockingReasons({
    overview,
    merchantSummaryAcknowledged,
    riskAcknowledged,
    deliveryLockAcknowledged,
  });

  validateConfirmationDecision({
    confirmationDecision: normalizedDecision,
    blockingReasons,
  });

  const confirmations = recordsFor(store, "report_export_handoff_confirmations");
  const confirmationId = createScopedId(
    "export_handoff_confirmation",
    [
      authenticatedContext.tenant_id,
      normalizedOverviewId,
      normalizedDecision,
      confirmations.length + 1,
    ],
    confirmations,
  );
  const deliveryLock = buildDeliveryLock({
    confirmationDecision: normalizedDecision,
    overview,
    merchantSummaryAcknowledged,
    riskAcknowledged,
    deliveryLockAcknowledged,
    blockingReasons,
  });
  const confirmationRecord = {
    id: confirmationId,
    export_handoff_confirmation_id: confirmationId,
    tenant_id: authenticatedContext.tenant_id,
    export_handoff_overview_id: overview.export_handoff_overview_id,
    confirmation_decision: normalizedDecision,
    confirmed_by: authenticatedContext.user_id,
    confirmation_reason: normalizedReason,
    merchant_summary_acknowledged: merchantSummaryAcknowledged,
    risk_acknowledged: riskAcknowledged,
    delivery_lock: deliveryLock,
    blocking_or_return_reasons: blockingReasons,
    handoff_status_at_decision: overview.handoff_status,
    source_snapshot_status_at_decision:
      overview.merchant_visible_summary.snapshot_status,
    created_at: normalizedCreatedAt,
    confirmation_gate_only: true,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    boundary_label:
      "This is a handoff overview confirmation gate record only. Confirmation does not generate delivery files and will not send anything to customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(confirmationRecord);
  confirmations.push(confirmationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "report_export_handoff_confirmations.recorded",
    resource_type: "report_export_handoff_confirmations",
    resource_id: confirmationId,
    detail: {
      export_handoff_overview_id: overview.export_handoff_overview_id,
      confirmation_decision: normalizedDecision,
      merchant_summary_acknowledged: merchantSummaryAcknowledged,
      risk_acknowledged: riskAcknowledged,
      delivery_lock_recorded: Boolean(deliveryLock),
      confirmation_gate_only: true,
      deliverable_now: false,
      executable_now: false,
      file_generation_started: false,
      export_job_created: false,
      queue_record_created: false,
      worker_started: false,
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
    confirmation_gate_only: true,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
  };
};

export const readTenantReportExportHandoffConfirmations = ({
  context,
  store,
  overviewCreatedAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const confirmations = requireConfirmationReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const overview = readTenantReportExportHandoffOverview({
    context: authenticatedContext,
    store,
    createdAt: overviewCreatedAt,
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
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
  };
};
