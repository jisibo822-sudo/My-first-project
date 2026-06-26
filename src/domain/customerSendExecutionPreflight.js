import {
  customerSendHandoffEvidencePackageStatuses,
  readTenantCustomerSendHandoffEvidencePackages,
} from "./customerSendHandoffEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionPreflightStatuses = Object.freeze({
  READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION:
    "ready_for_future_customer_send_execution",
  WAITING_FOR_FINAL_CUSTOMER_SEND_REVIEW:
    "waiting_for_final_customer_send_review",
  BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION:
    "blocked_before_customer_send_execution",
  INCOMPLETE_CUSTOMER_SEND_PREFLIGHT: "incomplete_customer_send_preflight",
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

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `customer send execution preflight must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requirePreflightReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_EXECUTION_PREFLIGHTS,
    action: "customer_send_execution_preflights.read",
    resourceType: "customer_send_execution_preflights",
    resourceId: "system_query",
    audit,
  });

  selectTenantRecords({
    records: recordsFor(store, "customer_send_execution_preflights"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_EXECUTION_PREFLIGHTS,
    resourceType: "customer_send_execution_preflights",
  });

  return authenticatedContext;
};

const createPreflightCheck = ({
  checkKey,
  checkStatus,
  sourceStatus,
  referenceId,
  detail,
}) => ({
  check_key: checkKey,
  check_status: checkStatus,
  source_status: sourceStatus,
  reference_id: referenceId,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createManualAction = ({ actionKey, actionStatus, detail }) => ({
  action_key: actionKey,
  action_status: actionStatus,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const checkStatusForEvidenceStep = (step) => {
  if (step.status === "missing") {
    return "missing";
  }

  return step.ready === true ? "ready" : "blocked";
};

const buildPreflightChecks = (evidencePackage) => [
  createPreflightCheck({
    checkKey: "customer_send_handoff_evidence_package",
    checkStatus: evidencePackage.package_status,
    sourceStatus: evidencePackage.package_status,
    referenceId: evidencePackage.customer_send_handoff_evidence_package_id,
    detail:
      "Phase 2.39 final no-send evidence package is read as source evidence only.",
  }),
  ...evidencePackage.evidence_steps.map((step) =>
    createPreflightCheck({
      checkKey: step.step_key,
      checkStatus: checkStatusForEvidenceStep(step),
      sourceStatus: step.status,
      referenceId: step.reference_id,
      detail: step.detail,
    }),
  ),
  ...evidencePackage.final_no_send_checks.map((check) =>
    createPreflightCheck({
      checkKey: check.check_key,
      checkStatus: check.check_status,
      sourceStatus: check.check_status,
      referenceId: evidencePackage.customer_send_handoff_evidence_package_id,
      detail: check.detail,
    }),
  ),
];

const buildFailureReasons = (evidencePackage) => [
  ...evidencePackage.missing_steps.map((step) =>
    createReason({
      reasonKey: `missing_${step}`,
      severity:
        step === "customer_send_handoff_confirmation" ? "medium" : "high",
      detail:
        "Required customer-send handoff evidence is missing; the preflight view reports the gap without creating replacement records.",
      sourceStep: step,
    }),
  ),
  ...evidencePackage.risk_items.map((risk) =>
    createReason({
      reasonKey: risk.risk_key,
      severity: risk.severity,
      detail: risk.detail,
      sourceStep: risk.source_step,
    }),
  ),
  ...evidencePackage.final_no_send_checks
    .filter((check) => !["ready", "protected"].includes(check.check_status))
    .map((check) =>
      createReason({
        reasonKey: `preflight_${check.check_key}_${check.check_status}`,
        severity: check.check_status === "blocked" ? "high" : "medium",
        detail: check.detail,
        sourceStep: check.check_key,
      }),
    ),
];

const buildManualActions = (evidencePackage) =>
  evidencePackage.final_no_send_checks
    .filter((check) => check.check_status !== "ready")
    .map((check) =>
      createManualAction({
        actionKey: check.check_key,
        actionStatus: check.check_status,
        detail: check.detail,
      }),
    );

const buildRiskItems = (evidencePackage, preflightChecks) => {
  const risks = evidencePackage.risk_items.map((risk) => ({
    ...risk,
    can_trigger_send: false,
    can_trigger_delivery: false,
    can_trigger_execution: false,
  }));
  const handoffLock = preflightChecks.find(
    (check) => check.check_key === "handoff_lock",
  );
  const sendLock = preflightChecks.find(
    (check) => check.check_key === "send_lock",
  );

  if (
    handoffLock &&
    handoffLock.reference_id !== "" &&
    handoffLock.check_status !== "ready"
  ) {
    risks.push(
      createReason({
        reasonKey: "handoff_lock_not_satisfied",
        severity: "high",
        detail:
          "The handoff lock must be visible before any future customer-send execution preflight can be considered ready.",
        sourceStep: "handoff_lock",
      }),
    );
  }

  if (
    sendLock &&
    sendLock.reference_id !== "" &&
    sendLock.check_status !== "ready"
  ) {
    risks.push(
      createReason({
        reasonKey: "send_lock_not_satisfied",
        severity: "high",
        detail:
          "The send lock must be visible before any future customer-send execution preflight can be considered ready.",
        sourceStep: "send_lock",
      }),
    );
  }

  return risks;
};

const mapPreflightStatus = ({ evidencePackage, riskItems, failureReasons }) => {
  if (
    evidencePackage.package_status ===
    customerSendHandoffEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_HANDOFF_EVIDENCE
  ) {
    return customerSendExecutionPreflightStatuses
      .INCOMPLETE_CUSTOMER_SEND_PREFLIGHT;
  }

  if (
    evidencePackage.package_status ===
    customerSendHandoffEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_HANDOFF_CONFIRMATION
  ) {
    return customerSendExecutionPreflightStatuses
      .WAITING_FOR_FINAL_CUSTOMER_SEND_REVIEW;
  }

  if (
    evidencePackage.package_status ===
      customerSendHandoffEvidencePackageStatuses
      .BLOCKED_BY_FINAL_CUSTOMER_SEND_RISK ||
    riskItems.some((risk) => risk.severity === "high")
  ) {
    return customerSendExecutionPreflightStatuses
      .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION;
  }

  if (failureReasons.length > 0) {
    return customerSendExecutionPreflightStatuses
      .WAITING_FOR_FINAL_CUSTOMER_SEND_REVIEW;
  }

  return customerSendExecutionPreflightStatuses
    .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION;
};

const buildSendLockSummary = (evidencePackage) => ({
  upstream_audit_lock_locked:
    evidencePackage.audit_lock_summary.upstream_audit_lock_locked === true,
  handoff_lock_locked:
    evidencePackage.audit_lock_summary.handoff_lock_locked === true,
  send_lock_locked:
    evidencePackage.audit_lock_summary.send_lock_locked === true,
  confirmation_status: evidencePackage.audit_lock_summary.confirmation_status,
  requires_future_real_send_recheck: true,
  label:
    "Send, handoff, and audit locks are preflight evidence only; they do not create messages, platform requests, jobs, queues, files, downloads, deliveries, syncs, or customer contact.",
});

const buildPreflight = ({ context, evidencePackage, createdAt }) => {
  const preflightChecks = buildPreflightChecks(evidencePackage);
  const failureReasons = buildFailureReasons(evidencePackage);
  const riskItems = buildRiskItems(evidencePackage, preflightChecks);
  const preflightStatus = mapPreflightStatus({
    evidencePackage,
    riskItems,
    failureReasons,
  });
  const preflightId = createScopedId(
    "customer_send_execution_preflight",
    [
      context.tenant_id,
      evidencePackage.customer_send_handoff_evidence_package_id,
      preflightStatus,
    ],
    [],
  );
  const record = {
    customer_send_execution_preflight_id: preflightId,
    tenant_id: context.tenant_id,
    customer_send_handoff_evidence_package_id:
      evidencePackage.customer_send_handoff_evidence_package_id,
    preflight_status: preflightStatus,
    failure_reasons: failureReasons,
    manual_actions: buildManualActions(evidencePackage),
    risk_items: riskItems,
    preflight_checks: preflightChecks,
    send_lock_summary: buildSendLockSummary(evidencePackage),
    created_at: createdAt,
    read_model_only: true,
    customer_send_execution_preflight_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This is a read-only future customer-send execution preflight and failure-reason view. It cannot send, deliver, execute, download, sync, queue, create files, create platform requests, generate messages, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendExecutionPreflights = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  confirmationCreatedAt = createdAt,
  handoffCreatedAt = confirmationCreatedAt,
  snapshotCreatedAt = handoffCreatedAt,
  packageCreatedAt = snapshotCreatedAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requirePreflightReadAccess({
    context,
    store,
    audit,
  });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const evidencePackages = readTenantCustomerSendHandoffEvidencePackages({
    context: authenticatedContext,
    store,
    createdAt: normalizedCreatedAt,
    confirmationCreatedAt,
    handoffCreatedAt,
    snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).evidence_packages;

  return {
    tenant_id: authenticatedContext.tenant_id,
    preflights: evidencePackages.map((evidencePackage) =>
      buildPreflight({
        context: authenticatedContext,
        evidencePackage,
        createdAt: normalizedCreatedAt,
      }),
    ),
    read_model_only: true,
    customer_send_execution_preflight_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
  };
};
