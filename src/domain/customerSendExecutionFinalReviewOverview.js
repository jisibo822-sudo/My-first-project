import {
  customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses,
  readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages,
} from "./customerSendExecutionFinalReviewAuthorizationEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewOverviewStatuses = Object.freeze({
  READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF:
    "ready_for_internal_customer_send_execution_final_review_handoff",
  WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT:
    "waiting_for_customer_send_execution_final_acceptance_snapshot",
  INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT:
    "incomplete_customer_send_execution_final_acceptance_snapshot",
  BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF:
    "blocked_customer_send_execution_final_review_handoff",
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
          `customer send execution final review overview must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireOverviewReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEWS,
    action: "customer_send_execution_final_review_overviews.read",
    resourceType: "customer_send_execution_final_review_overviews",
    resourceId: "system_query",
    audit,
  });

  selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_overviews",
    ),
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEWS,
    resourceType: "customer_send_execution_final_review_overviews",
  });

  return authenticatedContext;
};

const selectStoredEvidencePackages = ({ context, store, audit }) =>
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

const hasLockedAudit = (packageRecord) =>
  packageRecord?.audit_lock?.locked === true;
const hasLockedExecution = (packageRecord) =>
  packageRecord?.execution_lock?.locked === true;
const hasLockedSend = (packageRecord) =>
  packageRecord?.send_lock?.locked === true;

const hasLockGap = (packageRecord) =>
  !hasLockedAudit(packageRecord) ||
  !hasLockedExecution(packageRecord) ||
  !hasLockedSend(packageRecord);

const isReadySourceSnapshot = (packageRecord) =>
  packageRecord?.snapshot_status ===
  customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
    .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE;

const hasBlockingRisk = (packageRecord) =>
  (packageRecord?.risk_items ?? []).length > 0 ||
  (isReadySourceSnapshot(packageRecord) && hasLockGap(packageRecord));

const statusFromEvidencePackage = (packageRecord) => {
  if (!packageRecord) {
    return customerSendExecutionFinalReviewOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT;
  }

  if (
    packageRecord.snapshot_status ===
      customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
        .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE &&
    !hasBlockingRisk(packageRecord)
  ) {
    return customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF;
  }

  if (hasBlockingRisk(packageRecord)) {
    return customerSendExecutionFinalReviewOverviewStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF;
  }

  if (
    packageRecord.snapshot_status ===
    customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN
  ) {
    return customerSendExecutionFinalReviewOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT;
  }

  return customerSendExecutionFinalReviewOverviewStatuses
    .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT;
};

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

const createRiskItem = ({ riskKey, severity, detail, sourceStep }) => ({
  risk_key: riskKey,
  severity,
  detail,
  source_step: sourceStep,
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

const buildLockRiskItems = (packageRecord) => {
  if (!isReadySourceSnapshot(packageRecord)) {
    return [];
  }

  const risks = [];

  if (!hasLockedAudit(packageRecord)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_acceptance_audit_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.50 final acceptance snapshot audit lock is missing.",
        sourceStep: "audit_lock",
      }),
    );
  }

  if (!hasLockedExecution(packageRecord)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_acceptance_execution_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.50 final acceptance snapshot execution lock is missing.",
        sourceStep: "execution_lock",
      }),
    );
  }

  if (!hasLockedSend(packageRecord)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_acceptance_send_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.50 final acceptance snapshot send lock is missing.",
        sourceStep: "send_lock",
      }),
    );
  }

  return risks;
};

const buildRiskItems = (packageRecord) => [
  ...new Map(
    [
      ...(packageRecord?.risk_items ?? []).map(copyRiskItem),
      ...buildLockRiskItems(packageRecord),
    ].map((risk) => [risk.risk_key, risk]),
  ).values(),
];

const createHandoffNote = ({ noteKey, noteStatus, detail, sourceStep }) => ({
  note_key: noteKey,
  note_status: noteStatus,
  detail,
  source_step: sourceStep,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createReadinessCheck = ({ checkKey, checkStatus, detail }) => ({
  check_key: checkKey,
  check_status: checkStatus,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const buildExecutionChainSummary = ({ packageRecord, overviewStatus }) => ({
  source_snapshot_status: packageRecord?.snapshot_status ?? "missing",
  overview_status: overviewStatus,
  handoff_status: overviewStatus,
  customer_send_execution_final_review_preflight_id:
    packageRecord?.customer_send_execution_final_review_preflight_id ?? "",
  customer_send_execution_final_review_request_id:
    packageRecord?.customer_send_execution_final_review_request_id ?? "",
  customer_send_execution_final_review_authorization_id:
    packageRecord?.customer_send_execution_final_review_authorization_id ?? "",
  evidence_step_count: packageRecord?.evidence_steps.length ?? 0,
  final_acceptance_check_count:
    packageRecord?.final_acceptance_checks.length ?? 0,
  missing_step_count: packageRecord?.missing_steps.length ?? 0,
  risk_item_count: packageRecord?.risk_items.length ?? 0,
  audit_lock_locked: hasLockedAudit(packageRecord),
  execution_lock_locked: hasLockedExecution(packageRecord),
  send_lock_locked: hasLockedSend(packageRecord),
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
  summary_text:
    overviewStatus ===
    customerSendExecutionFinalReviewOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF
      ? "Phase 2.50 final acceptance evidence is ready for internal final review handoff discussion only."
      : "Phase 2.50 final acceptance evidence still needs internal review before final review handoff discussion.",
});

const buildEvidenceSummary = ({ packageRecord, riskItems }) => ({
  source_package_visible: Boolean(packageRecord),
  source_package_status: packageRecord?.snapshot_status ?? "missing",
  source_package_id:
    packageRecord
      ?.customer_send_execution_final_review_authorization_evidence_package_id ??
    "",
  missing_step_count: packageRecord?.missing_steps.length ?? 0,
  risk_item_count: riskItems.length,
  high_risk_count: riskItems.filter((risk) => risk.severity === "high").length,
  ready_step_count:
    packageRecord?.evidence_steps.filter((step) => step.ready === true)
      .length ?? 0,
  evidence_step_count: packageRecord?.evidence_steps.length ?? 0,
  final_acceptance_check_count:
    packageRecord?.final_acceptance_checks.length ?? 0,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const buildFinalReadinessChecks = ({
  packageRecord,
  overviewStatus,
  riskItems,
}) => {
  if (!packageRecord) {
    return [
      createReadinessCheck({
        checkKey: "phase_2_50_final_acceptance_snapshot_visible",
        checkStatus: "waiting",
        detail:
          "The final review overview can only read a visible Phase 2.50 evidence package and final acceptance snapshot; it does not create or repair one.",
      }),
      createReadinessCheck({
        checkKey: "non_sendable_non_deliverable_non_executable_boundary",
        checkStatus: "protected",
        detail:
          "No real customer send, delivery, or execution can start from this overview.",
      }),
    ];
  }

  return [
    createReadinessCheck({
      checkKey: "phase_2_50_final_acceptance_snapshot_status",
      checkStatus: checkStatusFor({
        ready:
          overviewStatus ===
          customerSendExecutionFinalReviewOverviewStatuses
            .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
        missing: false,
        blocked:
          overviewStatus ===
          customerSendExecutionFinalReviewOverviewStatuses
            .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
        waiting:
          overviewStatus ===
          customerSendExecutionFinalReviewOverviewStatuses
            .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE_SNAPSHOT,
      }),
      detail:
        "The Phase 2.50 final acceptance snapshot status is copied into this overview without write-back.",
    }),
    ...packageRecord.final_acceptance_checks.map((check) =>
      createReadinessCheck({
        checkKey: `source_${check.check_key}`,
        checkStatus: check.check_status,
        detail: check.detail,
      }),
    ),
    createReadinessCheck({
      checkKey: "risk_and_lock_review",
      checkStatus: riskItems.length > 0 ? "blocked" : "ready",
      detail:
        "Any source risk, rejected/revoked/cancelled/blocked state, missing evidence, or audit/execution/send lock gap blocks internal handoff readiness.",
    }),
    createReadinessCheck({
      checkKey: "non_sendable_non_deliverable_non_executable_boundary",
      checkStatus: "protected",
      detail:
        "Even a ready Phase 2.51 overview remains sendable_now=false, deliverable_now=false, and executable_now=false.",
    }),
  ];
};

const buildInternalHandoffNotes = ({
  packageRecord,
  overviewStatus,
  riskItems,
}) => {
  const notes = [
    createHandoffNote({
      noteKey: "handoff_scope",
      noteStatus: "read_only",
      detail:
        "Use this view only for internal discussion of whether the Phase 2.50 final acceptance chain can enter handoff review.",
      sourceStep:
        "customer_send_execution_final_review_authorization_evidence_package",
    }),
    createHandoffNote({
      noteKey: "handoff_status",
      noteStatus: overviewStatus,
      detail: `Current customer-send execution final review handoff status is ${overviewStatus}.`,
      sourceStep:
        "customer_send_execution_final_review_authorization_evidence_package",
    }),
  ];

  if (!packageRecord) {
    notes.push(
      createHandoffNote({
        noteKey: "review_phase_2_50_final_acceptance_snapshot_availability",
        noteStatus: "waiting",
        detail:
          "No Phase 2.50 final acceptance snapshot is visible; this overview does not create a replacement record.",
        sourceStep:
          "customer_send_execution_final_review_authorization_evidence_package",
      }),
    );

    return notes;
  }

  for (const step of packageRecord.missing_steps) {
    notes.push(
      createHandoffNote({
        noteKey: `inspect_missing_${step}`,
        noteStatus: "needs_internal_review",
        detail:
          "Inspect the missing Phase 2.50 source step; this overview does not backfill records.",
        sourceStep: step,
      }),
    );
  }

  for (const risk of riskItems) {
    notes.push(
      createHandoffNote({
        noteKey: `review_risk_${risk.risk_key}`,
        noteStatus:
          risk.severity === "high" ? "blocked_by_risk" : "needs_review",
        detail: risk.detail,
        sourceStep: risk.source_step,
      }),
    );
  }

  notes.push(
    createHandoffNote({
      noteKey: "preserve_non_send_delivery_execution_boundary",
      noteStatus: "required",
      detail:
        "Do not add send, delivery, download, platform sync, queue, worker, file generation, AI, Hooks, or customer-contact actions to this overview.",
      sourceStep: "non_execution_boundary",
    }),
  );

  return notes;
};

const buildLockSummary = ({ lock, fallbackStatus }) => ({
  locked: lock?.locked === true,
  status: lock?.status ?? fallbackStatus,
  requires_future_real_customer_send_execution_recheck: true,
  label:
    lock?.label ??
    "Missing lock summary. Internal handoff discussion must stay blocked until a later phase re-checks the full customer-send execution final review chain.",
});

const buildAuditLock = (packageRecord) => ({
  locked: packageRecord?.audit_lock?.locked === true,
  status:
    packageRecord?.audit_lock?.status ??
    "missing_customer_send_execution_final_review_audit_lock",
  source_snapshot_status: packageRecord?.snapshot_status ?? "missing",
  requires_future_real_customer_send_execution_recheck: true,
  label:
    packageRecord?.audit_lock?.label ??
    "Audit lock is not visible in the Phase 2.50 final acceptance snapshot.",
});

const buildNonExecutableExplanation = ({ overviewStatus }) => ({
  status: "protected",
  overview_status: overviewStatus,
  detail:
    "This final review overview is read-only internal handoff evidence. It cannot send customer messages, deliver anything, execute, create platform requests, create jobs or queues, generate files, create links, download, sync, call AI, train, write vectors, call Hooks, or contact customers.",
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const buildOverview = ({ context, packageRecord, generatedAt }) => {
  const riskItems = buildRiskItems(packageRecord);
  const overviewStatus = statusFromEvidencePackage(packageRecord);
  const overviewId = createScopedId(
    "customer_send_execution_final_review_overview",
    [
      context.tenant_id,
      packageRecord
        ?.customer_send_execution_final_review_authorization_evidence_package_id ??
        "missing_final_acceptance_snapshot",
      overviewStatus,
    ],
    [],
  );
  const record = {
    customer_send_execution_final_review_overview_id: overviewId,
    tenant_id: context.tenant_id,
    customer_send_execution_final_review_authorization_evidence_package_id:
      packageRecord
        ?.customer_send_execution_final_review_authorization_evidence_package_id ??
      "",
    overview_status: overviewStatus,
    handoff_status: overviewStatus,
    execution_chain_summary: buildExecutionChainSummary({
      packageRecord,
      overviewStatus,
    }),
    evidence_summary: buildEvidenceSummary({ packageRecord, riskItems }),
    missing_steps: packageRecord?.missing_steps ?? [
      "customer_send_execution_final_review_authorization_evidence_package",
    ],
    risk_items: riskItems,
    internal_handoff_notes: buildInternalHandoffNotes({
      packageRecord,
      overviewStatus,
      riskItems,
    }),
    final_readiness_checks: buildFinalReadinessChecks({
      packageRecord,
      overviewStatus,
      riskItems,
    }),
    audit_lock: buildAuditLock(packageRecord),
    execution_lock: buildLockSummary({
      lock: packageRecord?.execution_lock,
      fallbackStatus:
        "missing_customer_send_execution_final_review_execution_lock",
    }),
    send_lock: buildLockSummary({
      lock: packageRecord?.send_lock,
      fallbackStatus:
        "missing_customer_send_execution_final_review_send_lock",
    }),
    non_executable_explanation: buildNonExecutableExplanation({
      overviewStatus,
    }),
    generated_at: generatedAt,
    read_model_only: true,
    customer_send_execution_final_review_overview_only: true,
    internal_handoff_view_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This Phase 2.51 customer-send execution final review overview and internal handoff note view is read-only. It cannot send customer messages, deliver anything, create platform requests, create jobs or queues, generate files, create links, download, sync, execute, call AI, run Hooks, train, write vectors, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendExecutionFinalReviewOverview = ({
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
  const authenticatedContext = requireOverviewReadAccess({
    context,
    store,
    audit,
  });
  const normalizedGeneratedAt = requireString(generatedAt, "generatedAt");
  const packageRecord =
    selectStoredEvidencePackages({
      context: authenticatedContext,
      store,
      audit,
    })[0] ??
    readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages({
      context: authenticatedContext,
      store,
      generatedAt: packageGeneratedAt,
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
    }).evidence_packages[0] ??
    null;
  const overview = buildOverview({
    context: authenticatedContext,
    packageRecord,
    generatedAt: normalizedGeneratedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    overview,
    read_model_only: true,
    customer_send_execution_final_review_overview_only: true,
    internal_handoff_view_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};
