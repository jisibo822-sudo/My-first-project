import {
  customerSendExecutionOverviewConfirmationEvidencePackageStatuses,
  readTenantCustomerSendExecutionOverviewConfirmationEvidencePackages,
} from "./customerSendExecutionOverviewConfirmationEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewPreflightStatuses =
  Object.freeze({
    READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT:
      "ready_for_future_customer_send_execution_review_preflight",
    WAITING_FOR_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW:
      "waiting_for_customer_send_execution_non_executable_review",
    INCOMPLETE_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW:
      "incomplete_customer_send_execution_non_executable_review",
    BLOCKED_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT:
      "blocked_customer_send_execution_review_preflight",
  });

const forbiddenOutputFieldNames = Object.freeze([
  "message_id",
  "job_id",
  "task_id",
  "queue_id",
  "platform_request_id",
  "download_url",
  "attachment_url",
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
          `customer send execution final review preflight must not expose ${fieldName}.`,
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
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_PREFLIGHTS,
    action: "customer_send_execution_final_review_preflights.read",
    resourceType: "customer_send_execution_final_review_preflights",
    resourceId: "system_query",
    audit,
  });

  selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_preflights",
    ),
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_PREFLIGHTS,
    resourceType: "customer_send_execution_final_review_preflights",
  });

  return authenticatedContext;
};

const createFailureReason = ({
  reasonKey,
  severity,
  detail,
  sourceStep,
}) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createRiskItem = ({ riskKey, severity, detail, sourceStep }) => ({
  risk_key: riskKey,
  severity,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createEvidenceStep = ({
  stepKey,
  status,
  referenceId,
  detail,
  ready,
  riskAcknowledged = false,
}) => ({
  step_key: stepKey,
  status,
  reference_id: referenceId,
  detail,
  ready,
  risk_acknowledged: riskAcknowledged,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createFinalReviewCheck = ({ checkKey, checkStatus, detail }) => ({
  check_key: checkKey,
  check_status: checkStatus,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const copyRiskItem = (risk) =>
  createRiskItem({
    riskKey: risk.risk_key ?? risk.reason_key,
    severity: risk.severity,
    detail: risk.detail,
    sourceStep: risk.source_step,
  });

const isReadyPackage = (sourcePackage) =>
  sourcePackage?.package_status ===
  customerSendExecutionOverviewConfirmationEvidencePackageStatuses
    .READY_FOR_FINAL_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW;

const isWaitingPackage = (sourcePackage) =>
  !sourcePackage ||
  sourcePackage.package_status ===
    customerSendExecutionOverviewConfirmationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_CHAIN;

const isIncompletePackage = (sourcePackage) =>
  sourcePackage?.package_status ===
  customerSendExecutionOverviewConfirmationEvidencePackageStatuses
    .INCOMPLETE_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_CHAIN;

const isBlockedPackage = (sourcePackage) =>
  sourcePackage?.package_status ===
  customerSendExecutionOverviewConfirmationEvidencePackageStatuses
    .BLOCKED_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_CHAIN;

const hasLockedReviewChain = (sourcePackage) =>
  sourcePackage?.audit_lock?.locked === true &&
  sourcePackage?.execution_lock?.locked === true &&
  sourcePackage?.send_lock?.locked === true;

const checkNeedsReview = (check) =>
  ["blocked", "missing", "needs_review"].includes(check.check_status);

const buildMissingSteps = (sourcePackage) => [
  ...(!sourcePackage
    ? ["customer_send_execution_overview_confirmation_evidence_package"]
    : []),
  ...(sourcePackage?.missing_steps ?? []),
  ...(sourcePackage && !isReadyPackage(sourcePackage)
    ? [
        "ready_customer_send_execution_overview_confirmation_evidence_package",
      ]
    : []),
  ...(sourcePackage && sourcePackage.audit_lock.locked !== true
    ? ["customer_send_execution_final_review_audit_lock"]
    : []),
  ...(sourcePackage && sourcePackage.execution_lock.locked !== true
    ? ["customer_send_execution_final_review_execution_lock"]
    : []),
  ...(sourcePackage && sourcePackage.send_lock.locked !== true
    ? ["customer_send_execution_final_review_send_lock"]
    : []),
];

const buildFailureReasons = ({ sourcePackage, missingSteps }) => {
  const reasons = [];

  if (!sourcePackage) {
    reasons.push(
      createFailureReason({
        reasonKey:
          "customer_send_execution_overview_confirmation_evidence_package_missing",
        severity: "high",
        detail:
          "No Phase 2.46 overview-confirmation-chain evidence package is visible to this tenant-scoped preflight.",
        sourceStep:
          "customer_send_execution_overview_confirmation_evidence_package",
      }),
    );
  }

  if (sourcePackage && isWaitingPackage(sourcePackage)) {
    reasons.push(
      createFailureReason({
        reasonKey:
          "customer_send_execution_overview_confirmation_evidence_package_waiting",
        severity: "medium",
        detail:
          "The Phase 2.46 package is still waiting for non-executable review evidence.",
        sourceStep:
          "customer_send_execution_overview_confirmation_evidence_package",
      }),
    );
  }

  if (sourcePackage && isIncompletePackage(sourcePackage)) {
    reasons.push(
      createFailureReason({
        reasonKey:
          "customer_send_execution_overview_confirmation_evidence_package_incomplete",
        severity: "medium",
        detail:
          "The Phase 2.46 package still has missing steps and cannot satisfy final review preflight.",
        sourceStep:
          "customer_send_execution_overview_confirmation_evidence_package",
      }),
    );
  }

  if (sourcePackage && isBlockedPackage(sourcePackage)) {
    reasons.push(
      createFailureReason({
        reasonKey:
          "customer_send_execution_overview_confirmation_evidence_package_blocked",
        severity: "high",
        detail:
          "The Phase 2.46 package is blocked or risky and remains non-executable.",
        sourceStep:
          "customer_send_execution_overview_confirmation_evidence_package",
      }),
    );
  }

  for (const check of sourcePackage?.final_non_executable_checks ?? []) {
    if (checkNeedsReview(check)) {
      reasons.push(
        createFailureReason({
          reasonKey: `final_non_executable_check:${check.check_key}`,
          severity: check.check_status === "blocked" ? "high" : "medium",
          detail: check.detail,
          sourceStep: "final_non_executable_checks",
        }),
      );
    }
  }

  if (sourcePackage && !hasLockedReviewChain(sourcePackage)) {
    reasons.push(
      createFailureReason({
        reasonKey: "customer_send_execution_final_review_locks_missing",
        severity: "high",
        detail:
          "Audit lock, execution lock, and send lock must all remain visible before future human discussion.",
        sourceStep: "audit_execution_send_locks",
      }),
    );
  }

  for (const missingStep of missingSteps) {
    reasons.push(
      createFailureReason({
        reasonKey: `missing_step:${missingStep}`,
        severity: "medium",
        detail:
          "The missing step remains visible; this preflight does not write a substitute record.",
        sourceStep: missingStep,
      }),
    );
  }

  return [
    ...new Map(reasons.map((reason) => [reason.reason_key, reason])).values(),
  ];
};

const buildRiskItems = (sourcePackage) => {
  const risks = (sourcePackage?.risk_items ?? []).map(copyRiskItem);

  if (sourcePackage && sourcePackage.audit_lock.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_final_review_audit_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.46 package audit lock is missing from final review preflight.",
        sourceStep: "audit_lock",
      }),
    );
  }

  if (sourcePackage && sourcePackage.execution_lock.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_execution_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.46 package execution lock is missing from final review preflight.",
        sourceStep: "execution_lock",
      }),
    );
  }

  if (sourcePackage && sourcePackage.send_lock.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_final_review_send_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.46 package send lock is missing from final review preflight.",
        sourceStep: "send_lock",
      }),
    );
  }

  return risks;
};

const mapPreflightStatus = ({
  sourcePackage,
  missingSteps,
  failureReasons,
  riskItems,
}) => {
  if (isWaitingPackage(sourcePackage)) {
    return customerSendExecutionFinalReviewPreflightStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW;
  }

  if (isIncompletePackage(sourcePackage)) {
    return customerSendExecutionFinalReviewPreflightStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW;
  }

  if (
    riskItems.some((risk) => risk.severity === "high") ||
    failureReasons.some((reason) => reason.severity === "high") ||
    isBlockedPackage(sourcePackage)
  ) {
    return customerSendExecutionFinalReviewPreflightStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT;
  }

  if (
    isReadyPackage(sourcePackage) &&
    missingSteps.length === 0 &&
    failureReasons.length === 0 &&
    riskItems.length === 0 &&
    hasLockedReviewChain(sourcePackage)
  ) {
    return customerSendExecutionFinalReviewPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT;
  }

  return customerSendExecutionFinalReviewPreflightStatuses
    .INCOMPLETE_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW;
};

const buildEvidenceSteps = (sourcePackage) => [
  createEvidenceStep({
    stepKey:
      "customer_send_execution_overview_confirmation_evidence_package",
    status: sourcePackage?.package_status ?? "missing",
    referenceId:
      sourcePackage
        ?.customer_send_execution_overview_confirmation_evidence_package_id ??
      "",
    detail:
      "Phase 2.46 package is read as the only source for final review preflight.",
    ready: isReadyPackage(sourcePackage),
  }),
  ...(sourcePackage?.evidence_steps ?? []).map((step) =>
    createEvidenceStep({
      stepKey: step.step_key,
      status: step.status,
      referenceId: step.reference_id,
      detail: step.detail,
      ready: step.ready === true,
      riskAcknowledged: step.risk_acknowledged === true,
    }),
  ),
  createEvidenceStep({
    stepKey: "final_review_preflight_boundary",
    status: "protected",
    referenceId:
      sourcePackage
        ?.customer_send_execution_overview_confirmation_evidence_package_id ??
      "",
    detail:
      "This Phase 2.47 preflight is read-only and cannot trigger send, delivery, execution, downloads, queues, platform calls, AI, training, vector writes, or Hooks.",
    ready: true,
  }),
];

const checkStatusFor = ({ ready, missing, blocked, waiting = false }) => {
  if (blocked) {
    return "blocked";
  }

  if (missing) {
    return "missing";
  }

  if (waiting) {
    return "waiting";
  }

  return ready ? "ready" : "needs_review";
};

const buildFinalReviewChecks = ({
  sourcePackage,
  missingSteps,
  failureReasons,
  riskItems,
}) => [
  createFinalReviewCheck({
    checkKey: "phase_2_46_package_visible",
    checkStatus: checkStatusFor({
      ready: Boolean(sourcePackage),
      missing: !sourcePackage,
    }),
    detail:
      "Final review preflight reads Phase 2.46 package only and does not create or repair it.",
  }),
  createFinalReviewCheck({
    checkKey: "phase_2_46_package_ready",
    checkStatus: checkStatusFor({
      ready: isReadyPackage(sourcePackage),
      missing: !sourcePackage,
      blocked: isBlockedPackage(sourcePackage),
      waiting: isWaitingPackage(sourcePackage),
    }),
    detail:
      "Phase 2.46 must be ready for final non-executable review before this preflight can be ready.",
  }),
  createFinalReviewCheck({
    checkKey: "failure_reasons_clear",
    checkStatus:
      failureReasons.length === 0
        ? "ready"
        : failureReasons.some((reason) => reason.severity === "high")
          ? "blocked"
          : "needs_review",
    detail:
      "Failure reasons remain visible for internal review and cannot be auto-fixed by this view.",
  }),
  createFinalReviewCheck({
    checkKey: "missing_steps_clear",
    checkStatus: missingSteps.length === 0 ? "ready" : "needs_review",
    detail:
      "Missing steps from Phase 2.46 remain visible and are never backfilled by Phase 2.47.",
  }),
  createFinalReviewCheck({
    checkKey: "risk_items_clear",
    checkStatus: riskItems.some((risk) => risk.severity === "high")
      ? "blocked"
      : riskItems.length > 0
        ? "needs_review"
        : "ready",
    detail:
      "Risk items explain why real send, delivery, and execution remain unavailable.",
  }),
  createFinalReviewCheck({
    checkKey: "audit_execution_send_locks_visible",
    checkStatus: hasLockedReviewChain(sourcePackage) ? "ready" : "blocked",
    detail:
      "Audit, execution, and send locks must stay visible as future re-check requirements only.",
  }),
  createFinalReviewCheck({
    checkKey: "no_real_execution_fields_or_actions",
    checkStatus: "protected",
    detail:
      "This preflight exposes no real execution identifiers, sends, deliveries, downloads, platform requests, files, tasks, queues, AI calls, training, vector writes, or Hooks calls.",
  }),
  createFinalReviewCheck({
    checkKey: "sendable_deliverable_executable_flags",
    checkStatus: "protected",
    detail:
      "sendable_now=false, deliverable_now=false, and executable_now=false are fixed even when the preflight is ready.",
  }),
];

const buildLockSummary = (sourceLock) => ({
  locked: sourceLock?.locked === true,
  status: sourceLock?.status ?? "missing",
  acknowledged: sourceLock?.acknowledged === true,
  requires_future_real_customer_send_execution_recheck: true,
  label:
    sourceLock?.label ??
    "Missing lock summary. Future real customer-send execution must stay blocked until the full tenant-scoped review chain is rechecked.",
});

const buildPreflight = ({ context, sourcePackage, generatedAt }) => {
  const missingSteps = buildMissingSteps(sourcePackage);
  const failureReasons = buildFailureReasons({ sourcePackage, missingSteps });
  const riskItems = buildRiskItems(sourcePackage);
  const preflightStatus = mapPreflightStatus({
    sourcePackage,
    missingSteps,
    failureReasons,
    riskItems,
  });
  const preflightId = createScopedId(
    "customer_send_execution_final_review_preflight",
    [
      context.tenant_id,
      sourcePackage
        ?.customer_send_execution_overview_confirmation_evidence_package_id ??
        "missing_overview_confirmation_evidence_package",
      preflightStatus,
    ],
    [],
  );
  const record = {
    customer_send_execution_final_review_preflight_id: preflightId,
    tenant_id: context.tenant_id,
    customer_send_execution_overview_confirmation_evidence_package_id:
      sourcePackage
        ?.customer_send_execution_overview_confirmation_evidence_package_id ??
      "",
    preflight_status: preflightStatus,
    failure_reasons: failureReasons,
    evidence_steps: buildEvidenceSteps(sourcePackage),
    missing_steps: [...new Set(missingSteps)],
    risk_items: riskItems,
    final_review_checks: buildFinalReviewChecks({
      sourcePackage,
      missingSteps,
      failureReasons,
      riskItems,
    }),
    audit_lock: buildLockSummary(sourcePackage?.audit_lock),
    execution_lock: buildLockSummary(sourcePackage?.execution_lock),
    send_lock: buildLockSummary(sourcePackage?.send_lock),
    generated_at: generatedAt,
    read_model_only: true,
    customer_send_execution_final_review_preflight_only: true,
    failure_reason_view_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    non_executable_explanation:
      "This Phase 2.47 customer-send execution final review preflight and failure reason view is read-only. It cannot send, deliver, execute, download, sync, create files, create platform requests, create jobs, create queues, call AI, train, write vectors, call Hooks, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendExecutionFinalReviewPreflights = ({
  context,
  store,
  generatedAt = new Date().toISOString(),
  packageGeneratedAt = generatedAt,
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
  const authenticatedContext = requirePreflightReadAccess({
    context,
    store,
    audit,
  });
  const normalizedGeneratedAt = requireString(generatedAt, "generatedAt");
  const sourcePackage =
    readTenantCustomerSendExecutionOverviewConfirmationEvidencePackages({
      context: authenticatedContext,
      store,
      generatedAt: packageGeneratedAt,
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
    }).evidence_packages[0] ?? null;
  const preflight = buildPreflight({
    context: authenticatedContext,
    sourcePackage,
    generatedAt: normalizedGeneratedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    preflights: [preflight],
    read_model_only: true,
    customer_send_execution_final_review_preflight_only: true,
    failure_reason_view_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};
