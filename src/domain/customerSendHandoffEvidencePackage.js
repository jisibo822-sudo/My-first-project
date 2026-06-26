import {
  customerSendAuthorizationSnapshotStatuses,
  readTenantCustomerSendAuthorizationSnapshots,
} from "./customerSendAuthorizationSnapshot.js";
import {
  customerSendHandoffConfirmationStatuses,
  readTenantCustomerSendHandoffConfirmations,
} from "./customerSendHandoffConfirmation.js";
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

export const customerSendHandoffEvidencePackageStatuses = Object.freeze({
  READY_FOR_FINAL_CUSTOMER_SEND_REVIEW:
    "ready_for_final_customer_send_review",
  WAITING_FOR_CUSTOMER_SEND_HANDOFF_CONFIRMATION:
    "waiting_for_customer_send_handoff_confirmation",
  BLOCKED_BY_FINAL_CUSTOMER_SEND_RISK:
    "blocked_by_final_customer_send_risk",
  INCOMPLETE_CUSTOMER_SEND_HANDOFF_EVIDENCE:
    "incomplete_customer_send_handoff_evidence",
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
          `customer send handoff evidence package must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const createEvidenceStep = ({
  stepKey,
  status,
  referenceId,
  actor,
  detail,
  ready,
}) => ({
  step_key: stepKey,
  status,
  reference_id: referenceId,
  actor,
  detail,
  ready,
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

const createFinalNoSendCheck = ({ checkKey, checkStatus, detail }) => ({
  check_key: checkKey,
  check_status: checkStatus,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const requirePackageReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_HANDOFF_EVIDENCE_PACKAGES,
    action: "customer_send_handoff_evidence_packages.read",
    resourceType: "customer_send_handoff_evidence_packages",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "customer_send_handoff_evidence_packages"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_HANDOFF_EVIDENCE_PACKAGES,
    resourceType: "customer_send_handoff_evidence_packages",
  });
};

const selectPrimaryConfirmation = ({ confirmations, overview }) =>
  confirmations.find(
    (confirmation) =>
      confirmation.customer_send_handoff_overview_id ===
        overview?.customer_send_handoff_overview_id &&
      confirmation.confirmation_status ===
        customerSendHandoffConfirmationStatuses
          .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
  ) ??
  confirmations.find(
    (confirmation) =>
      confirmation.customer_send_handoff_overview_id ===
      overview?.customer_send_handoff_overview_id,
  ) ??
  confirmations[0] ??
  null;

const buildMissingSteps = ({ snapshot, overview, confirmation }) => {
  const missingSteps = [];

  if (!snapshot?.customer_send_authorization_snapshot_id) {
    missingSteps.push("customer_send_authorization_snapshot");
  }

  if (
    snapshot &&
    snapshot.snapshot_status !==
      customerSendAuthorizationSnapshotStatuses
        .READY_FOR_INTERNAL_CUSTOMER_SEND_REVIEW
  ) {
    missingSteps.push("ready_customer_send_authorization_snapshot");
  }

  if (!overview?.customer_send_handoff_overview_id) {
    missingSteps.push("customer_send_handoff_overview");
  }

  if (
    overview &&
    overview.overview_status !==
      customerSendHandoffOverviewStatuses
        .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF
  ) {
    missingSteps.push("ready_customer_send_handoff_overview");
  }

  if (!confirmation?.customer_send_handoff_confirmation_id) {
    missingSteps.push("customer_send_handoff_confirmation");
  }

  if (confirmation && confirmation.source_handoff_overview_visible !== true) {
    missingSteps.push("visible_customer_send_handoff_confirmation_source");
  }

  if (confirmation && confirmation.handoff_lock?.locked !== true) {
    missingSteps.push("customer_send_handoff_lock");
  }

  if (
    confirmation &&
    (confirmation.send_lock?.locked !== true ||
      overview?.final_send_readiness.send_lock_ready !== true)
  ) {
    missingSteps.push("customer_send_handoff_send_lock");
  }

  if (snapshot?.audit_lock_summary.locked !== true) {
    missingSteps.push("customer_send_authorization_audit_lock");
  }

  return missingSteps;
};

const confirmationIsBlocked = (confirmation) =>
  [
    customerSendHandoffConfirmationStatuses
      .RETURNED_FOR_CUSTOMER_SEND_HANDOFF,
    customerSendHandoffConfirmationStatuses.BLOCKED_FOR_CUSTOMER_SEND_HANDOFF,
    customerSendHandoffConfirmationStatuses.CANCELLED_FOR_CUSTOMER_SEND_HANDOFF,
  ].includes(confirmation?.confirmation_status);

const buildRiskItems = ({ snapshot, overview, confirmation }) => {
  const risks = [];

  for (const risk of snapshot?.risk_items ?? []) {
    risks.push(
      createRiskItem({
        riskKey: `source_snapshot:${risk.risk_key}`,
        severity: risk.severity,
        detail: risk.detail,
        sourceStep: risk.source_step,
      }),
    );
  }

  for (const risk of overview?.risk_summary.items ?? []) {
    risks.push(
      createRiskItem({
        riskKey: `source_overview:${risk.risk_key}`,
        severity: risk.severity,
        detail: risk.detail,
        sourceStep: risk.source_step,
      }),
    );
  }

  if (confirmationIsBlocked(confirmation)) {
    risks.push(
      createRiskItem({
        riskKey: `customer_send_handoff_confirmation_status:${confirmation.confirmation_status}`,
        severity: "high",
        detail:
          "The Phase 2.38 handoff confirmation was returned, blocked, or cancelled.",
        sourceStep: "customer_send_handoff_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_handoff_confirmation_risk_not_acknowledged",
        severity: "high",
        detail:
          "The Phase 2.38 handoff confirmation did not acknowledge final customer-send risk.",
        sourceStep: "customer_send_handoff_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.handoff_lock?.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_handoff_lock:missing",
        severity: "high",
        detail:
          "The handoff lock is missing; final customer-send evidence cannot be ready.",
        sourceStep: "customer_send_handoff_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.send_lock?.locked !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_handoff_send_lock:missing",
        severity: "high",
        detail:
          "The send lock is missing; this evidence package must remain non-sendable.",
        sourceStep: "customer_send_handoff_confirmation",
      }),
    );
  }

  for (const reason of confirmation?.blocking_or_return_reasons ?? []) {
    risks.push(
      createRiskItem({
        riskKey: reason.reason_key,
        severity: reason.severity,
        detail: reason.detail,
        sourceStep: reason.source_step,
      }),
    );
  }

  return risks;
};

const buildEvidenceSteps = ({ snapshot, overview, confirmation }) => [
  createEvidenceStep({
    stepKey: "customer_send_authorization_snapshot",
    status: snapshot?.snapshot_status ?? "missing",
    referenceId: snapshot?.customer_send_authorization_snapshot_id ?? "",
    actor: "system_read_model",
    detail:
      "Phase 2.36 final customer-send authorization snapshot must be visible and internally ready.",
    ready:
      snapshot?.snapshot_status ===
      customerSendAuthorizationSnapshotStatuses
        .READY_FOR_INTERNAL_CUSTOMER_SEND_REVIEW,
  }),
  createEvidenceStep({
    stepKey: "customer_send_handoff_overview",
    status: overview?.overview_status ?? "missing",
    referenceId: overview?.customer_send_handoff_overview_id ?? "",
    actor: "system_read_model",
    detail:
      "Phase 2.37 customer-send handoff overview must be visible and ready.",
    ready:
      overview?.overview_status ===
      customerSendHandoffOverviewStatuses
        .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF,
  }),
  createEvidenceStep({
    stepKey: "customer_send_handoff_confirmation",
    status: confirmation?.confirmation_status ?? "missing",
    referenceId: confirmation?.customer_send_handoff_confirmation_id ?? "",
    actor: confirmation?.confirmed_by ?? "",
    detail:
      confirmation?.confirmation_reason ??
      "No Phase 2.38 customer-send handoff confirmation is visible.",
    ready:
      confirmation?.confirmation_status ===
      customerSendHandoffConfirmationStatuses
        .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
  }),
  createEvidenceStep({
    stepKey: "handoff_lock",
    status: confirmation?.handoff_lock?.status ?? "missing",
    referenceId: confirmation?.customer_send_handoff_confirmation_id ?? "",
    actor: confirmation?.confirmed_by ?? "",
    detail:
      confirmation?.handoff_lock?.label ??
      "The Phase 2.38 handoff lock is missing.",
    ready: confirmation?.handoff_lock?.locked === true,
  }),
  createEvidenceStep({
    stepKey: "send_lock",
    status:
      confirmation?.send_lock?.status ??
      overview?.final_send_readiness?.send_lock_ready ??
      "missing",
    referenceId:
      confirmation?.customer_send_handoff_confirmation_id ??
      overview?.customer_send_handoff_overview_id ??
      "",
    actor: confirmation?.confirmed_by ?? "system_read_model",
    detail:
      confirmation?.send_lock?.label ??
      "The customer-send handoff send lock is missing.",
    ready:
      confirmation?.send_lock?.locked === true &&
      overview?.final_send_readiness.send_lock_ready === true,
  }),
  createEvidenceStep({
    stepKey: "non_sendable_final_review_boundary",
    status: "protected",
    referenceId:
      confirmation?.customer_send_handoff_confirmation_id ??
      overview?.customer_send_handoff_overview_id ??
      snapshot?.customer_send_authorization_snapshot_id ??
      "",
    actor: "system_read_model",
    detail:
      "This evidence package is only a final review read model. It cannot send, deliver, execute, download, sync, queue, create files, create platform requests, or contact customers.",
    ready: true,
  }),
];

const statusForPackage = ({ confirmation, missingSteps, riskItems }) => {
  if (
    riskItems.some((risk) => risk.severity === "high") ||
    confirmationIsBlocked(confirmation)
  ) {
    return customerSendHandoffEvidencePackageStatuses
      .BLOCKED_BY_FINAL_CUSTOMER_SEND_RISK;
  }

  if (
    !confirmation &&
    missingSteps.some((step) => step !== "customer_send_handoff_confirmation")
  ) {
    return customerSendHandoffEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_HANDOFF_EVIDENCE;
  }

  if (!confirmation) {
    return customerSendHandoffEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_HANDOFF_CONFIRMATION;
  }

  if (missingSteps.length > 0) {
    return customerSendHandoffEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_HANDOFF_EVIDENCE;
  }

  return customerSendHandoffEvidencePackageStatuses
    .READY_FOR_FINAL_CUSTOMER_SEND_REVIEW;
};

const buildFinalNoSendChecks = ({
  packageStatus,
  missingSteps,
  riskItems,
  snapshot,
  overview,
  confirmation,
}) => [
  createFinalNoSendCheck({
    checkKey: "tenant_permission_scope",
    checkStatus: "ready",
    detail:
      "This package was read only after tenant-scoped authentication and read-permission checks.",
  }),
  createFinalNoSendCheck({
    checkKey: "phase_2_36_snapshot",
    checkStatus:
      snapshot?.snapshot_status ===
      customerSendAuthorizationSnapshotStatuses
        .READY_FOR_INTERNAL_CUSTOMER_SEND_REVIEW
        ? "ready"
        : snapshot
          ? "incomplete"
          : "missing",
    detail:
      "The Phase 2.36 snapshot must be visible and ready; this package does not create one.",
  }),
  createFinalNoSendCheck({
    checkKey: "phase_2_37_handoff_overview",
    checkStatus:
      overview?.overview_status ===
      customerSendHandoffOverviewStatuses
        .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF
        ? "ready"
        : overview
          ? "incomplete"
          : "missing",
    detail:
      "The Phase 2.37 handoff overview must be visible and ready; this package does not backfill it.",
  }),
  createFinalNoSendCheck({
    checkKey: "phase_2_38_handoff_confirmation",
    checkStatus:
      packageStatus ===
      customerSendHandoffEvidencePackageStatuses
        .WAITING_FOR_CUSTOMER_SEND_HANDOFF_CONFIRMATION
        ? "waiting"
        : confirmation?.confirmation_status ===
            customerSendHandoffConfirmationStatuses
              .CONFIRMED_FOR_FUTURE_CUSTOMER_SEND_REVIEW
          ? "ready"
          : confirmation
            ? "blocked"
            : "missing",
    detail:
      "The Phase 2.38 handoff confirmation must be confirmed for future review only.",
  }),
  createFinalNoSendCheck({
    checkKey: "risk_acknowledgement_and_locks",
    checkStatus:
      confirmation?.risk_acknowledged === true &&
      confirmation?.handoff_lock?.locked === true &&
      confirmation?.send_lock?.locked === true &&
      snapshot?.audit_lock_summary.locked === true
        ? "ready"
        : "blocked",
    detail:
      "Risk acknowledgement, handoff lock, upstream audit lock, and send lock must remain visible; none of them enables sending.",
  }),
  createFinalNoSendCheck({
    checkKey: "risk_and_missing_evidence_review",
    checkStatus:
      riskItems.some((risk) => risk.severity === "high")
        ? "blocked"
        : missingSteps.length > 0
          ? "incomplete"
          : riskItems.length > 0
            ? "needs_review"
            : "ready",
    detail:
      "Return, block, cancel, unacknowledged risk, missing locks, and missing source evidence keep final customer sending unavailable.",
  }),
  createFinalNoSendCheck({
    checkKey: "final_non_sendable_boundary",
    checkStatus: "protected",
    detail:
      "Even a ready final review package remains sendable_now=false, deliverable_now=false, and executable_now=false.",
  }),
];

const buildAuditLockSummary = ({ snapshot, overview, confirmation }) => ({
  upstream_audit_lock_locked: snapshot?.audit_lock_summary.locked === true,
  handoff_lock_locked: confirmation?.handoff_lock?.locked === true,
  send_lock_locked:
    confirmation?.send_lock?.locked === true &&
    overview?.final_send_readiness.send_lock_ready === true,
  confirmation_status: confirmation?.confirmation_status ?? "missing",
  requires_future_real_send_recheck: true,
  label:
    "Audit, handoff, and send locks are evidence for future re-check only. They cannot send, deliver, queue, sync, download, generate files, or contact customers.",
});

const buildPackage = ({
  context,
  snapshot,
  overview,
  confirmation,
  createdAt,
}) => {
  const missingSteps = buildMissingSteps({ snapshot, overview, confirmation });
  const riskItems = buildRiskItems({ snapshot, overview, confirmation });
  const packageStatus = statusForPackage({
    confirmation,
    missingSteps,
    riskItems,
  });
  const packageId = createScopedId(
    "customer_send_handoff_evidence_package",
    [
      context.tenant_id,
      confirmation?.customer_send_handoff_confirmation_id ??
        "missing_handoff_confirmation",
      overview?.customer_send_handoff_overview_id ??
        "missing_handoff_overview",
      snapshot?.customer_send_authorization_snapshot_id ??
        "missing_authorization_snapshot",
    ],
    [],
  );
  const record = {
    customer_send_handoff_evidence_package_id: packageId,
    tenant_id: context.tenant_id,
    customer_send_handoff_confirmation_id:
      confirmation?.customer_send_handoff_confirmation_id ?? "",
    customer_send_handoff_overview_id:
      overview?.customer_send_handoff_overview_id ?? "",
    customer_send_authorization_snapshot_id:
      snapshot?.customer_send_authorization_snapshot_id ?? "",
    package_status: packageStatus,
    evidence_steps: buildEvidenceSteps({ snapshot, overview, confirmation }),
    missing_steps: missingSteps,
    risk_items: riskItems,
    final_no_send_checks: buildFinalNoSendChecks({
      packageStatus,
      missingSteps,
      riskItems,
      snapshot,
      overview,
      confirmation,
    }),
    audit_lock_summary: buildAuditLockSummary({
      snapshot,
      overview,
      confirmation,
    }),
    created_at: createdAt,
    read_model_only: true,
    customer_send_handoff_evidence_package_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send handoff evidence package is a read-only final review checklist. It does not send customer messages, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendHandoffEvidencePackages = ({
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
  const authenticatedContext = requireAuthenticatedContext(context);
  requirePackageReadAccess({ context: authenticatedContext, store, audit });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const snapshot = readTenantCustomerSendAuthorizationSnapshots({
    context: authenticatedContext,
    store,
    createdAt: snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).snapshots[0] ?? null;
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
  const confirmations = readTenantCustomerSendHandoffConfirmations({
    context: authenticatedContext,
    store,
    handoffCreatedAt,
    snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).confirmations;
  const confirmation = selectPrimaryConfirmation({ confirmations, overview });
  const evidencePackage = buildPackage({
    context: authenticatedContext,
    snapshot,
    overview,
    confirmation,
    createdAt: normalizedCreatedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    evidence_packages: [evidencePackage],
    read_model_only: true,
    customer_send_handoff_evidence_package_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
  };
};
