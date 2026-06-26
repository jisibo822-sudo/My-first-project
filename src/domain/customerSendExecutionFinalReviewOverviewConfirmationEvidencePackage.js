import {
  customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses,
  readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages,
} from "./customerSendExecutionFinalReviewAuthorizationEvidencePackage.js";
import {
  customerSendExecutionFinalReviewOverviewStatuses,
  readTenantCustomerSendExecutionFinalReviewOverview,
} from "./customerSendExecutionFinalReviewOverview.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationStatuses,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmations,
} from "./customerSendExecutionFinalReviewOverviewConfirmation.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses =
  Object.freeze({
    READY_FOR_FINAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_NON_EXECUTABLE_REVIEW:
      "ready_for_final_customer_send_execution_final_review_non_executable_review",
    WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN:
      "waiting_for_customer_send_execution_final_review_overview_confirmation_chain",
    INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN:
      "incomplete_customer_send_execution_final_review_overview_confirmation_chain",
    BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN:
      "blocked_customer_send_execution_final_review_overview_confirmation_chain",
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

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `customer send execution final review overview confirmation evidence package must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requirePackageReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
    action:
      "customer_send_execution_final_review_overview_confirmation_evidence_packages.read",
    resourceType:
      "customer_send_execution_final_review_overview_confirmation_evidence_packages",
    resourceId: "system_query",
    audit,
  });

  selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_overview_confirmation_evidence_packages",
    ),
    context: authenticatedContext,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
    resourceType:
      "customer_send_execution_final_review_overview_confirmation_evidence_packages",
  });

  return authenticatedContext;
};

const selectStoredAuthorizationPackages = ({ context, store, audit }) =>
  selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_authorization_evidence_packages",
    ),
    context,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_EVIDENCE_PACKAGES,
    resourceType:
      "customer_send_execution_final_review_authorization_evidence_packages",
    audit,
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

const createFinalCheck = ({ checkKey, checkStatus, detail }) => ({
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

const uniqueRisks = (risks) => [
  ...new Map(risks.map((risk) => [risk.risk_key, risk])).values(),
];

const isReadyAuthorizationPackage = (authorizationPackage) =>
  authorizationPackage?.snapshot_status ===
  customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
    .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE;

const hasConcreteAuthorizationPackageChain = (authorizationPackage) =>
  Boolean(
    authorizationPackage?.customer_send_execution_final_review_preflight_id &&
      authorizationPackage?.customer_send_execution_final_review_request_id &&
      authorizationPackage?.customer_send_execution_final_review_authorization_id,
  );

const isReadyOverview = (overview) =>
  overview?.overview_status ===
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF &&
  overview?.handoff_status ===
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF;

const isConfirmedOverview = (confirmation) =>
  confirmation?.confirmation_status ===
    customerSendExecutionFinalReviewOverviewConfirmationStatuses
      .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF &&
  confirmation?.risk_acknowledged === true &&
  confirmation?.audit_lock?.locked === true &&
  confirmation?.execution_lock?.locked === true &&
  confirmation?.send_lock?.locked === true &&
  confirmation?.source_final_review_overview_visible === true &&
  confirmation?.blocking_or_return_reasons.length === 0;

const selectRelevantConfirmation = ({ confirmations, overview }) =>
  confirmations.find(
    (confirmation) =>
      confirmation.customer_send_execution_final_review_overview_id ===
      overview?.customer_send_execution_final_review_overview_id,
  ) ??
  confirmations[0] ??
  null;

const buildMissingSteps = ({
  authorizationPackage,
  overview,
  confirmation,
}) => {
  const missingSteps = [];

  if (
    !authorizationPackage ||
    !hasConcreteAuthorizationPackageChain(authorizationPackage)
  ) {
    missingSteps.push(
      "customer_send_execution_final_review_authorization_evidence_package",
    );
  }

  if (authorizationPackage && !isReadyAuthorizationPackage(authorizationPackage)) {
    missingSteps.push(
      "ready_customer_send_execution_final_review_authorization_evidence_package",
    );
    missingSteps.push(...authorizationPackage.missing_steps);
  }

  if (!overview) {
    missingSteps.push("customer_send_execution_final_review_overview");
  }

  if (overview && !isReadyOverview(overview)) {
    missingSteps.push("ready_customer_send_execution_final_review_overview");
    missingSteps.push(...overview.missing_steps);
  }

  if (!confirmation) {
    missingSteps.push(
      "customer_send_execution_final_review_overview_confirmation",
    );
  }

  if (confirmation && confirmation.source_final_review_overview_visible !== true) {
    missingSteps.push(
      "visible_customer_send_execution_final_review_overview_confirmation_source_overview",
    );
  }

  if (confirmation && !isConfirmedOverview(confirmation)) {
    missingSteps.push(
      "confirmed_customer_send_execution_final_review_overview_confirmation",
    );
  }

  if (confirmation && confirmation.audit_lock.locked !== true) {
    missingSteps.push(
      "customer_send_execution_final_review_overview_confirmation_audit_lock",
    );
  }

  if (confirmation && confirmation.execution_lock.locked !== true) {
    missingSteps.push(
      "customer_send_execution_final_review_overview_confirmation_execution_lock",
    );
  }

  if (confirmation && confirmation.send_lock.locked !== true) {
    missingSteps.push(
      "customer_send_execution_final_review_overview_confirmation_send_lock",
    );
  }

  return [...new Set(missingSteps)];
};

const buildRiskItems = ({
  authorizationPackage,
  overview,
  confirmation,
}) => {
  const risks = [
    ...(hasConcreteAuthorizationPackageChain(authorizationPackage)
      ? (authorizationPackage?.risk_items ?? []).map(copyRiskItem)
      : []),
    ...(hasConcreteAuthorizationPackageChain(authorizationPackage)
      ? (overview?.risk_items ?? []).map(copyRiskItem)
      : []),
    ...(confirmation?.blocking_or_return_reasons ?? []).map(copyRiskItem),
  ];

  if (
    authorizationPackage &&
    hasConcreteAuthorizationPackageChain(authorizationPackage) &&
    authorizationPackage.snapshot_status ===
      customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN
  ) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_authorization_evidence_package_blocked",
        severity: "high",
        detail:
          "The Phase 2.50 final review authorization evidence package is blocked or risky.",
        sourceStep:
          "customer_send_execution_final_review_authorization_evidence_package",
      }),
    );
  }

  if (
    overview &&
    hasConcreteAuthorizationPackageChain(authorizationPackage) &&
    overview.overview_status ===
      customerSendExecutionFinalReviewOverviewStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF
  ) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_final_review_overview_blocked",
        severity: "high",
        detail:
          "The Phase 2.51 final review overview is blocked by risk, lock gaps, or incomplete evidence.",
        sourceStep: "customer_send_execution_final_review_overview",
      }),
    );
  }

  if (
    confirmation &&
    confirmation.confirmation_status !==
      customerSendExecutionFinalReviewOverviewConfirmationStatuses
        .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF
  ) {
    risks.push(
      createRiskItem({
        riskKey:
          `customer_send_execution_final_review_overview_confirmation:${confirmation.confirmation_status}`,
        severity: "high",
        detail:
          "The Phase 2.52 final review overview confirmation was returned, blocked, or cancelled.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_overview_confirmation_risk_not_acknowledged",
        severity: "high",
        detail:
          "The Phase 2.52 final review overview confirmation is missing risk acknowledgement.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.audit_lock.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_overview_confirmation_audit_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.52 final review overview confirmation audit lock is missing.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.execution_lock.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_overview_confirmation_execution_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.52 final review overview confirmation execution lock is missing.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.send_lock.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_overview_confirmation_send_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.52 final review overview confirmation send lock is missing.",
        sourceStep:
          "customer_send_execution_final_review_overview_confirmation",
      }),
    );
  }

  return uniqueRisks(risks);
};

const hasWaitingSource = ({ authorizationPackage, overview }) =>
  authorizationPackage?.snapshot_status ===
    customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN ||
  overview?.overview_status ===
    customerSendExecutionFinalReviewOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT;

const mapPackageStatus = ({
  authorizationPackage,
  overview,
  confirmation,
  missingSteps,
  riskItems,
}) => {
  if (riskItems.some((risk) => risk.severity === "high")) {
    return customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN;
  }

  if (!confirmation) {
    return customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN;
  }

  if (
    isReadyAuthorizationPackage(authorizationPackage) &&
    isReadyOverview(overview) &&
    isConfirmedOverview(confirmation) &&
    missingSteps.length === 0
  ) {
    return customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
      .READY_FOR_FINAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_NON_EXECUTABLE_REVIEW;
  }

  if (hasWaitingSource({ authorizationPackage, overview })) {
    return customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN;
  }

  return customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
    .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN;
};

const buildEvidenceSteps = ({
  authorizationPackage,
  overview,
  confirmation,
}) => [
  createEvidenceStep({
    stepKey:
      "customer_send_execution_final_review_authorization_evidence_package",
    status: authorizationPackage?.snapshot_status ?? "missing",
    referenceId:
      authorizationPackage
        ?.customer_send_execution_final_review_authorization_evidence_package_id ??
      "",
    detail:
      "Phase 2.50 final review authorization evidence package is read without write-back or repair.",
    ready: isReadyAuthorizationPackage(authorizationPackage),
  }),
  createEvidenceStep({
    stepKey: "customer_send_execution_final_review_overview",
    status: overview?.overview_status ?? "missing",
    referenceId:
      overview?.customer_send_execution_final_review_overview_id ?? "",
    detail:
      "Phase 2.51 final review overview is read only as internal handoff evidence.",
    ready: isReadyOverview(overview),
  }),
  createEvidenceStep({
    stepKey: "customer_send_execution_final_review_overview_confirmation",
    status: confirmation?.confirmation_status ?? "missing",
    referenceId:
      confirmation
        ?.customer_send_execution_final_review_overview_confirmation_id ?? "",
    detail:
      confirmation?.decision_reason ??
      "No Phase 2.52 final review overview confirmation gate record is visible.",
    ready: isConfirmedOverview(confirmation),
    riskAcknowledged: confirmation?.risk_acknowledged === true,
  }),
  createEvidenceStep({
    stepKey: "audit_lock",
    status:
      confirmation?.audit_lock.status ??
      overview?.audit_lock.status ??
      authorizationPackage?.audit_lock.status ??
      "missing",
    referenceId:
      confirmation
        ?.customer_send_execution_final_review_overview_confirmation_id ??
      overview?.customer_send_execution_final_review_overview_id ??
      "",
    detail:
      "Audit lock is visible only as future re-check evidence; it does not unlock execution.",
    ready: confirmation?.audit_lock.locked === true,
  }),
  createEvidenceStep({
    stepKey: "execution_lock",
    status:
      confirmation?.execution_lock.status ??
      overview?.execution_lock.status ??
      authorizationPackage?.execution_lock.status ??
      "missing",
    referenceId:
      confirmation
        ?.customer_send_execution_final_review_overview_confirmation_id ??
      overview?.customer_send_execution_final_review_overview_id ??
      "",
    detail:
      "Execution lock preserves a future real-execution re-check requirement only.",
    ready: confirmation?.execution_lock.locked === true,
  }),
  createEvidenceStep({
    stepKey: "send_lock",
    status:
      confirmation?.send_lock.status ??
      overview?.send_lock.status ??
      authorizationPackage?.send_lock.status ??
      "missing",
    referenceId:
      confirmation
        ?.customer_send_execution_final_review_overview_confirmation_id ??
      overview?.customer_send_execution_final_review_overview_id ??
      "",
    detail:
      "Send lock preserves a future real-send re-check requirement only.",
    ready: confirmation?.send_lock.locked === true,
  }),
  createEvidenceStep({
    stepKey: "final_non_executable_boundary",
    status: "protected",
    referenceId:
      confirmation
        ?.customer_send_execution_final_review_overview_confirmation_id ??
      overview?.customer_send_execution_final_review_overview_id ??
      authorizationPackage
        ?.customer_send_execution_final_review_authorization_evidence_package_id ??
      "",
    detail:
      "This Phase 2.53 package is only a final non-executable review checklist.",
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

const buildFinalNonExecutableChecks = ({
  authorizationPackage,
  overview,
  confirmation,
  riskItems,
}) => [
  createFinalCheck({
    checkKey: "phase_2_50_final_review_authorization_evidence_package",
    checkStatus: checkStatusFor({
      ready: isReadyAuthorizationPackage(authorizationPackage),
      missing: !authorizationPackage,
      blocked:
        authorizationPackage?.snapshot_status ===
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
      waiting:
        authorizationPackage?.snapshot_status ===
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
    }),
    detail:
      "Phase 2.50 evidence must be complete and ready; this package does not create or repair it.",
  }),
  createFinalCheck({
    checkKey: "phase_2_51_final_review_overview",
    checkStatus: checkStatusFor({
      ready: isReadyOverview(overview),
      missing: !overview,
      blocked:
        overview?.overview_status ===
        customerSendExecutionFinalReviewOverviewStatuses
          .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
      waiting:
        overview?.overview_status ===
        customerSendExecutionFinalReviewOverviewStatuses
          .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT,
    }),
    detail:
      "Phase 2.51 final review overview must be ready for internal discussion only.",
  }),
  createFinalCheck({
    checkKey: "phase_2_52_final_review_overview_confirmation",
    checkStatus: checkStatusFor({
      ready: isConfirmedOverview(confirmation),
      missing: !confirmation,
      blocked:
        confirmation &&
        confirmation.confirmation_status !==
          customerSendExecutionFinalReviewOverviewConfirmationStatuses
            .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
      waiting: !confirmation,
    }),
    detail:
      "Phase 2.52 confirmation must be confirmed, risk-acknowledged, locked, and source-visible.",
  }),
  createFinalCheck({
    checkKey: "audit_execution_send_locks_visible",
    checkStatus:
      confirmation?.audit_lock.locked === true &&
      confirmation?.execution_lock.locked === true &&
      confirmation?.send_lock.locked === true
        ? "ready"
        : "blocked",
    detail:
      "Audit, execution, and send locks are review evidence only and never unlock customer sending.",
  }),
  createFinalCheck({
    checkKey: "risk_and_missing_chain_review",
    checkStatus: riskItems.some((risk) => risk.severity === "high")
      ? "blocked"
      : riskItems.length > 0
        ? "needs_review"
        : "ready",
    detail:
      "Returned, blocked, cancelled, unacknowledged risk, missing locks, and upstream gaps stay visible for internal review.",
  }),
  createFinalCheck({
    checkKey: "no_real_execution_fields_or_actions",
    checkStatus: "protected",
    detail:
      "This package exposes no real execution identifiers, sends, deliveries, downloads, platform requests, files, tasks, queues, AI calls, training, vector writes, or Hooks calls.",
  }),
  createFinalCheck({
    checkKey: "sendable_deliverable_executable_flags",
    checkStatus: "protected",
    detail:
      "sendable_now=false, deliverable_now=false, and executable_now=false are fixed even when the chain is ready.",
  }),
];

const buildLockSummary = ({ confirmationLock, overviewLock, sourceLock }) => ({
  locked: confirmationLock?.locked === true,
  status:
    confirmationLock?.status ??
    overviewLock?.status ??
    sourceLock?.status ??
    "missing",
  acknowledged: confirmationLock?.acknowledged === true,
  requires_future_real_customer_send_execution_recheck: true,
  label:
    confirmationLock?.label ??
    overviewLock?.label ??
    sourceLock?.label ??
    "Missing lock summary. Future real customer-send execution must stay blocked until the full tenant-scoped final review chain is rechecked.",
});

const buildPackage = ({
  context,
  authorizationPackage,
  overview,
  confirmation,
  generatedAt,
}) => {
  const missingSteps = buildMissingSteps({
    authorizationPackage,
    overview,
    confirmation,
  });
  const riskItems = buildRiskItems({
    authorizationPackage,
    overview,
    confirmation,
  });
  const packageStatus = mapPackageStatus({
    authorizationPackage,
    overview,
    confirmation,
    missingSteps,
    riskItems,
  });
  const packageId = createScopedId(
    "customer_send_execution_final_review_overview_confirmation_evidence_package",
    [
      context.tenant_id,
      authorizationPackage
        ?.customer_send_execution_final_review_authorization_evidence_package_id ??
        "missing_final_review_authorization_evidence",
      overview?.customer_send_execution_final_review_overview_id ??
        "missing_final_review_overview",
      confirmation
        ?.customer_send_execution_final_review_overview_confirmation_id ??
        "missing_final_review_overview_confirmation",
      packageStatus,
    ],
    [],
  );
  const record = {
    customer_send_execution_final_review_overview_confirmation_evidence_package_id:
      packageId,
    tenant_id: context.tenant_id,
    customer_send_execution_final_review_authorization_evidence_package_id:
      authorizationPackage
        ?.customer_send_execution_final_review_authorization_evidence_package_id ??
      "",
    customer_send_execution_final_review_overview_id:
      overview?.customer_send_execution_final_review_overview_id ?? "",
    customer_send_execution_final_review_overview_confirmation_id:
      confirmation
        ?.customer_send_execution_final_review_overview_confirmation_id ?? "",
    package_status: packageStatus,
    evidence_steps: buildEvidenceSteps({
      authorizationPackage,
      overview,
      confirmation,
    }),
    missing_steps: missingSteps,
    risk_items: riskItems,
    final_non_executable_checks: buildFinalNonExecutableChecks({
      authorizationPackage,
      overview,
      confirmation,
      riskItems,
    }),
    audit_lock: buildLockSummary({
      confirmationLock: confirmation?.audit_lock,
      overviewLock: overview?.audit_lock,
      sourceLock: authorizationPackage?.audit_lock,
    }),
    execution_lock: buildLockSummary({
      confirmationLock: confirmation?.execution_lock,
      overviewLock: overview?.execution_lock,
      sourceLock: authorizationPackage?.execution_lock,
    }),
    send_lock: buildLockSummary({
      confirmationLock: confirmation?.send_lock,
      overviewLock: overview?.send_lock,
      sourceLock: authorizationPackage?.send_lock,
    }),
    generated_at: generatedAt,
    read_model_only: true,
    customer_send_execution_final_review_overview_confirmation_evidence_package_only:
      true,
    final_non_executable_review_checklist_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    non_executable_explanation:
      "This Phase 2.53 package is a read-only final review overview-confirmation-chain evidence package and final non-executable checklist. It cannot send, deliver, execute, download, sync, create files, create platform requests, create jobs, create queues, call AI, train, write vectors, call Hooks, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendExecutionFinalReviewOverviewConfirmationEvidencePackages =
  ({
    context,
    store,
    generatedAt = new Date().toISOString(),
    finalReviewAcceptanceGeneratedAt = generatedAt,
    finalReviewOverviewGeneratedAt = generatedAt,
    packageGeneratedAt = finalReviewAcceptanceGeneratedAt,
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
    const authenticatedContext = requirePackageReadAccess({
      context,
      store,
      audit,
    });
    const normalizedGeneratedAt = requireString(generatedAt, "generatedAt");
    const authorizationPackage =
      selectStoredAuthorizationPackages({
        context: authenticatedContext,
        store,
        audit,
      })[0] ??
      readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages({
        context: authenticatedContext,
        store,
        generatedAt: finalReviewAcceptanceGeneratedAt,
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
      }).evidence_packages[0] ?? null;
    const overview = readTenantCustomerSendExecutionFinalReviewOverview({
      context: authenticatedContext,
      store,
      generatedAt: finalReviewOverviewGeneratedAt,
      packageGeneratedAt: finalReviewAcceptanceGeneratedAt,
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
    const confirmations =
      readTenantCustomerSendExecutionFinalReviewOverviewConfirmations({
        context: authenticatedContext,
        store,
        packageGeneratedAt: finalReviewOverviewGeneratedAt,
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
      }).confirmations;
    const confirmation = selectRelevantConfirmation({
      confirmations,
      overview,
    });
    const evidencePackage = buildPackage({
      context: authenticatedContext,
      authorizationPackage,
      overview,
      confirmation,
      generatedAt: normalizedGeneratedAt,
    });

    return {
      tenant_id: authenticatedContext.tenant_id,
      evidence_packages: [evidencePackage],
      read_model_only: true,
      customer_send_execution_final_review_overview_confirmation_evidence_package_only:
        true,
      final_non_executable_review_checklist_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      no_real_customer_send_actions_available: true,
      no_real_customer_delivery_actions_available: true,
    };
  };
