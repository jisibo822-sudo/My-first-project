import {
  customerSendExecutionAuthorizationEvidencePackageStatuses,
  readTenantCustomerSendExecutionAuthorizationEvidencePackages,
} from "./customerSendExecutionAuthorizationEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalOverviewStatuses = Object.freeze({
  READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_HANDOFF:
    "ready_for_internal_customer_send_execution_handoff",
  WAITING_FOR_CUSTOMER_SEND_EXECUTION_ACCEPTANCE_SNAPSHOT:
    "waiting_for_customer_send_execution_acceptance_snapshot",
  INCOMPLETE_CUSTOMER_SEND_EXECUTION_ACCEPTANCE_SNAPSHOT:
    "incomplete_customer_send_execution_acceptance_snapshot",
  BLOCKED_CUSTOMER_SEND_EXECUTION_HANDOFF:
    "blocked_customer_send_execution_handoff",
});

export const customerSendExecutionInternalHandoffStatuses = Object.freeze({
  READY_FOR_INTERNAL_HANDOFF_DISCUSSION:
    "ready_for_internal_handoff_discussion",
  WAITING_FOR_ACCEPTANCE_SNAPSHOT_REVIEW:
    "waiting_for_acceptance_snapshot_review",
  INCOMPLETE_ACCEPTANCE_SNAPSHOT_REVIEW:
    "incomplete_acceptance_snapshot_review",
  BLOCKED_BY_EXECUTION_RISK: "blocked_by_execution_risk",
});

const forbiddenOutputFieldNames = Object.freeze([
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
          `customer send execution final overview must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireFinalOverviewReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_OVERVIEWS,
    action: "customer_send_execution_final_overviews.read",
    resourceType: "customer_send_execution_final_overviews",
    resourceId: "system_query",
    audit,
  });

  selectTenantRecords({
    records: recordsFor(store, "customer_send_execution_final_overviews"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_OVERVIEWS,
    resourceType: "customer_send_execution_final_overviews",
  });

  return authenticatedContext;
};

const statusFromEvidencePackage = (evidencePackage) => {
  if (!evidencePackage) {
    return customerSendExecutionFinalOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_ACCEPTANCE_SNAPSHOT;
  }

  if (
    evidencePackage.snapshot_status ===
    customerSendExecutionAuthorizationEvidencePackageStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_ACCEPTANCE
  ) {
    return customerSendExecutionFinalOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_HANDOFF;
  }

  if (
    evidencePackage.snapshot_status ===
    customerSendExecutionAuthorizationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN
  ) {
    return customerSendExecutionFinalOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_ACCEPTANCE_SNAPSHOT;
  }

  if (
    evidencePackage.snapshot_status ===
    customerSendExecutionAuthorizationEvidencePackageStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN
  ) {
    return customerSendExecutionFinalOverviewStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_HANDOFF;
  }

  return customerSendExecutionFinalOverviewStatuses
    .INCOMPLETE_CUSTOMER_SEND_EXECUTION_ACCEPTANCE_SNAPSHOT;
};

const handoffStatusFromOverviewStatus = (overviewStatus) => {
  if (
    overviewStatus ===
    customerSendExecutionFinalOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_HANDOFF
  ) {
    return customerSendExecutionInternalHandoffStatuses
      .READY_FOR_INTERNAL_HANDOFF_DISCUSSION;
  }

  if (
    overviewStatus ===
    customerSendExecutionFinalOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_ACCEPTANCE_SNAPSHOT
  ) {
    return customerSendExecutionInternalHandoffStatuses
      .WAITING_FOR_ACCEPTANCE_SNAPSHOT_REVIEW;
  }

  if (
    overviewStatus ===
    customerSendExecutionFinalOverviewStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_HANDOFF
  ) {
    return customerSendExecutionInternalHandoffStatuses
      .BLOCKED_BY_EXECUTION_RISK;
  }

  return customerSendExecutionInternalHandoffStatuses
    .INCOMPLETE_ACCEPTANCE_SNAPSHOT_REVIEW;
};

const sectionStatusFor = ({ ready, missing, blocked, waiting = false }) => {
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

const copyRiskItem = (risk) => ({
  risk_key: risk.risk_key ?? risk.reason_key,
  severity: risk.severity,
  detail: risk.detail,
  source_step: risk.source_step,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createMissingSnapshotNote = () =>
  createHandoffNote({
    noteKey: "review_phase_2_43_acceptance_snapshot_availability",
    noteStatus: "waiting",
    detail:
      "No Phase 2.43 customer-send execution acceptance snapshot is available to this overview; this read model does not create one.",
    sourceStep: "customer_send_execution_authorization_evidence_package",
  });

const buildExecutionChainSummary = ({ evidencePackage, overviewStatus }) => ({
  source_snapshot_status: evidencePackage?.snapshot_status ?? "missing",
  overview_status: overviewStatus,
  customer_send_execution_preflight_id:
    evidencePackage?.customer_send_execution_preflight_id ?? "",
  customer_send_execution_request_id:
    evidencePackage?.customer_send_execution_request_id ?? "",
  customer_send_execution_authorization_id:
    evidencePackage?.customer_send_execution_authorization_id ?? "",
  evidence_step_count: evidencePackage?.evidence_steps.length ?? 0,
  final_execution_check_count:
    evidencePackage?.final_execution_checks.length ?? 0,
  audit_lock_locked: evidencePackage?.audit_lock.locked === true,
  execution_lock_locked: evidencePackage?.execution_lock.locked === true,
  send_lock_locked: evidencePackage?.send_lock.locked === true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
  summary_text:
    overviewStatus ===
    customerSendExecutionFinalOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_HANDOFF
      ? "Phase 2.43 evidence is complete for internal customer-send execution handoff discussion only."
      : "Phase 2.43 evidence needs internal review before customer-send execution handoff discussion.",
});

const buildEvidenceSummary = ({ evidencePackage }) => ({
  source_package_visible: Boolean(evidencePackage),
  source_package_status: evidencePackage?.snapshot_status ?? "missing",
  missing_step_count: evidencePackage?.missing_steps.length ?? 0,
  risk_item_count: evidencePackage?.risk_items.length ?? 0,
  high_risk_count:
    evidencePackage?.risk_items.filter((risk) => risk.severity === "high")
      .length ?? 0,
  ready_step_count:
    evidencePackage?.evidence_steps.filter((step) => step.ready === true)
      .length ?? 0,
  evidence_step_count: evidencePackage?.evidence_steps.length ?? 0,
  final_check_count: evidencePackage?.final_execution_checks.length ?? 0,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const buildFinalReadinessChecks = ({ evidencePackage, overviewStatus }) => {
  if (!evidencePackage) {
    return [
      createReadinessCheck({
        checkKey: "phase_2_43_acceptance_snapshot_visible",
        checkStatus: "waiting",
        detail:
          "The final overview can only read a visible Phase 2.43 acceptance snapshot; it does not create or repair one.",
      }),
      createReadinessCheck({
        checkKey: "non_sendable_non_executable_boundary",
        checkStatus: "protected",
        detail:
          "No real customer-send execution can start from this overview.",
      }),
    ];
  }

  const sourceChecks = evidencePackage.final_execution_checks.map((check) =>
    createReadinessCheck({
      checkKey: `source_${check.check_key}`,
      checkStatus: check.check_status,
      detail: check.detail,
    }),
  );

  return [
    createReadinessCheck({
      checkKey: "phase_2_43_acceptance_snapshot_status",
      checkStatus: sectionStatusFor({
        ready:
          overviewStatus ===
          customerSendExecutionFinalOverviewStatuses
            .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_HANDOFF,
        missing: false,
        blocked:
          overviewStatus ===
          customerSendExecutionFinalOverviewStatuses
            .BLOCKED_CUSTOMER_SEND_EXECUTION_HANDOFF,
        waiting:
          overviewStatus ===
          customerSendExecutionFinalOverviewStatuses
            .WAITING_FOR_CUSTOMER_SEND_EXECUTION_ACCEPTANCE_SNAPSHOT,
      }),
      detail:
        "The Phase 2.43 acceptance snapshot status is copied into this overview without write-back.",
    }),
    ...sourceChecks,
    createReadinessCheck({
      checkKey: "internal_handoff_only_boundary",
      checkStatus: "protected",
      detail:
        "A ready internal handoff overview is still not sendable, deliverable, executable, queued, synced, downloaded, or file-backed.",
    }),
  ];
};

const buildInternalHandoffNotes = ({
  evidencePackage,
  overviewStatus,
  handoffStatus,
}) => {
  const notes = [
    createHandoffNote({
      noteKey: "handoff_scope",
      noteStatus: "read_only",
      detail:
        "Use this view only for internal handoff and delivery-team discussion of the customer-send execution chain.",
      sourceStep: "customer_send_execution_final_overview",
    }),
    createHandoffNote({
      noteKey: "handoff_status",
      noteStatus: handoffStatus,
      detail: `Current customer-send execution handoff status is ${handoffStatus}.`,
      sourceStep: "customer_send_execution_final_overview",
    }),
  ];

  if (!evidencePackage) {
    notes.push(createMissingSnapshotNote());
    return notes;
  }

  if (
    overviewStatus !==
    customerSendExecutionFinalOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_HANDOFF
  ) {
    notes.push(
      createHandoffNote({
        noteKey: `review_source_snapshot_${evidencePackage.snapshot_status}`,
        noteStatus: "needs_internal_review",
        detail:
          "The Phase 2.43 acceptance snapshot is not ready for handoff discussion.",
        sourceStep: "customer_send_execution_authorization_evidence_package",
      }),
    );
  }

  for (const step of evidencePackage.missing_steps) {
    notes.push(
      createHandoffNote({
        noteKey: `inspect_missing_${step}`,
        noteStatus: "needs_internal_review",
        detail:
          "Inspect the missing Phase 2.43 source-chain step; this overview does not backfill records.",
        sourceStep: step,
      }),
    );
  }

  for (const risk of evidencePackage.risk_items) {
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
      noteKey: "preserve_non_execution_boundary",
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
    "Missing lock summary. Internal handoff must keep future real sending blocked until a later phase re-checks the full chain.",
});

const buildExecutionLock = ({ evidencePackage }) =>
  buildLockSummary({
    lock: evidencePackage?.execution_lock,
    fallbackStatus: "missing_customer_send_execution_lock",
  });

const buildSendLock = ({ evidencePackage }) =>
  buildLockSummary({
    lock: evidencePackage?.send_lock,
    fallbackStatus: "missing_customer_send_execution_send_lock",
  });

const buildAuditLock = ({ evidencePackage }) => ({
  locked: evidencePackage?.audit_lock.locked === true,
  status:
    evidencePackage?.audit_lock.status ??
    "missing_customer_send_execution_audit_lock",
  source_snapshot_status: evidencePackage?.snapshot_status ?? "missing",
  requires_future_real_customer_send_execution_recheck: true,
  label:
    evidencePackage?.audit_lock.label ??
    "Audit lock is not visible in the Phase 2.43 source snapshot.",
});

const buildNonExecutableExplanation = ({ overviewStatus }) => ({
  status: "protected",
  overview_status: overviewStatus,
  detail:
    "This final overview is read-only internal handoff evidence. It cannot send customer messages, deliver anything, execute, create platform requests, create jobs or queues, generate files, create links, download, sync, call AI, train, write vectors, call Hooks, or contact customers.",
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const buildOverview = ({ context, evidencePackage, generatedAt }) => {
  const overviewStatus = statusFromEvidencePackage(evidencePackage);
  const handoffStatus = handoffStatusFromOverviewStatus(overviewStatus);
  const overviewId = createScopedId(
    "customer_send_execution_final_overview",
    [
      context.tenant_id,
      evidencePackage
        ?.customer_send_execution_authorization_evidence_package_id ??
        "missing_acceptance_snapshot",
      overviewStatus,
    ],
    [],
  );
  const record = {
    customer_send_execution_final_overview_id: overviewId,
    tenant_id: context.tenant_id,
    customer_send_execution_authorization_evidence_package_id:
      evidencePackage
        ?.customer_send_execution_authorization_evidence_package_id ?? "",
    overview_status: overviewStatus,
    handoff_status: handoffStatus,
    execution_chain_summary: buildExecutionChainSummary({
      evidencePackage,
      overviewStatus,
    }),
    evidence_summary: buildEvidenceSummary({ evidencePackage }),
    missing_steps: evidencePackage?.missing_steps ?? [
      "customer_send_execution_authorization_evidence_package",
    ],
    risk_items: (evidencePackage?.risk_items ?? []).map(copyRiskItem),
    internal_handoff_notes: buildInternalHandoffNotes({
      evidencePackage,
      overviewStatus,
      handoffStatus,
    }),
    final_readiness_checks: buildFinalReadinessChecks({
      evidencePackage,
      overviewStatus,
    }),
    audit_lock: buildAuditLock({ evidencePackage }),
    execution_lock: buildExecutionLock({ evidencePackage }),
    send_lock: buildSendLock({ evidencePackage }),
    non_executable_explanation: buildNonExecutableExplanation({
      overviewStatus,
    }),
    generated_at: generatedAt,
    read_model_only: true,
    customer_send_execution_final_overview_only: true,
    internal_handoff_view_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This Phase 2.44 customer-send execution final overview and internal handoff note view is read-only. It cannot send customer messages, deliver anything, create platform requests, create jobs or queues, generate files, create links, download, sync, execute, call AI, run Hooks, train, write vectors, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendExecutionFinalOverview = ({
  context,
  store,
  generatedAt = new Date().toISOString(),
  preflightCreatedAt = generatedAt,
  confirmationCreatedAt = preflightCreatedAt,
  handoffCreatedAt = confirmationCreatedAt,
  snapshotCreatedAt = handoffCreatedAt,
  packageCreatedAt = snapshotCreatedAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  acceptanceSnapshotCreatedAt = generatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireFinalOverviewReadAccess({
    context,
    store,
    audit,
  });
  const normalizedGeneratedAt = requireString(generatedAt, "generatedAt");
  const evidencePackage =
    readTenantCustomerSendExecutionAuthorizationEvidencePackages({
      context: authenticatedContext,
      store,
      createdAt: acceptanceSnapshotCreatedAt,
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
  const overview = buildOverview({
    context: authenticatedContext,
    evidencePackage,
    generatedAt: normalizedGeneratedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    overview,
    read_model_only: true,
    customer_send_execution_final_overview_only: true,
    internal_handoff_view_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};
