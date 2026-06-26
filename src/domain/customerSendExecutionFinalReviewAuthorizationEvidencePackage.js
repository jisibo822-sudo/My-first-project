import {
  customerSendExecutionFinalReviewAuthorizationDecisions,
  customerSendExecutionFinalReviewAuthorizationStatuses,
  readTenantCustomerSendExecutionFinalReviewAuthorizationDecisions,
} from "./customerSendExecutionFinalReviewAuthorizationDecision.js";
import {
  customerSendExecutionFinalReviewPreflightStatuses,
  readTenantCustomerSendExecutionFinalReviewPreflights,
} from "./customerSendExecutionFinalReviewPreflight.js";
import {
  customerSendExecutionFinalReviewRequestStatuses,
  readTenantCustomerSendExecutionFinalReviewRequests,
} from "./customerSendExecutionFinalReviewRequest.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses =
  Object.freeze({
    READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE:
      "ready_for_internal_customer_send_execution_final_acceptance",
    WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN:
      "waiting_for_customer_send_execution_final_review_authorization_chain",
    INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN:
      "incomplete_customer_send_execution_final_review_authorization_chain",
    BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN:
      "blocked_customer_send_execution_final_review_authorization_chain",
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
          `customer send execution final review authorization evidence package must not expose ${fieldName}.`,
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
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_EVIDENCE_PACKAGES,
    action:
      "customer_send_execution_final_review_authorization_evidence_packages.read",
    resourceType:
      "customer_send_execution_final_review_authorization_evidence_packages",
    resourceId: "system_query",
    audit,
  });

  selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_final_review_authorization_evidence_packages",
    ),
    context: authenticatedContext,
    permission:
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_EVIDENCE_PACKAGES,
    resourceType:
      "customer_send_execution_final_review_authorization_evidence_packages",
  });

  return authenticatedContext;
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

const copyRisk = (risk) =>
  createRiskItem({
    riskKey: risk.risk_key ?? risk.reason_key,
    severity: risk.severity,
    detail: risk.detail,
    sourceStep: risk.source_step,
  });

const createEvidenceStep = ({
  stepKey,
  status,
  referenceId,
  actor,
  detail,
  ready,
  riskAcknowledged = false,
}) => ({
  step_key: stepKey,
  status,
  reference_id: referenceId,
  actor,
  detail,
  ready,
  risk_acknowledged: riskAcknowledged,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createFinalAcceptanceCheck = ({ checkKey, checkStatus, detail }) => ({
  check_key: checkKey,
  check_status: checkStatus,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const first = (records) => records[0] ?? null;

const isReadyPreflight = (preflight) =>
  preflight?.preflight_status ===
  customerSendExecutionFinalReviewPreflightStatuses
    .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT;

const isPendingRequest = (request) =>
  request?.request_status ===
  customerSendExecutionFinalReviewRequestStatuses
    .PENDING_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION;

const isAuthorizedDecision = (authorization) =>
  authorization?.decision ===
    customerSendExecutionFinalReviewAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW &&
  authorization?.authorization_status ===
    customerSendExecutionFinalReviewAuthorizationStatuses
      .AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW;

const hasLockedAudit = (record) => record?.audit_lock?.locked === true;
const hasLockedExecution = (record) => record?.execution_lock?.locked === true;
const hasLockedSend = (record) => record?.send_lock?.locked === true;

const selectPrimaryPreflight = ({ preflights, request, authorization }) =>
  preflights.find(
    (preflight) =>
      preflight.customer_send_execution_final_review_preflight_id ===
        request?.customer_send_execution_final_review_preflight_id ||
      preflight.customer_send_execution_final_review_preflight_id ===
        authorization?.source_final_review_preflight_id,
  ) ??
  preflights.find(isReadyPreflight) ??
  first(preflights);

const selectPrimaryRequest = ({ requests, preflight, authorization }) =>
  requests.find(
    (request) =>
      request.customer_send_execution_final_review_request_id ===
      authorization?.customer_send_execution_final_review_request_id,
  ) ??
  requests.find(
    (request) =>
      request.customer_send_execution_final_review_preflight_id ===
      preflight?.customer_send_execution_final_review_preflight_id,
  ) ??
  requests.find(isPendingRequest) ??
  first(requests);

const selectPrimaryAuthorization = ({ authorizations, request }) =>
  authorizations.find(isAuthorizedDecision) ??
  authorizations.find(
    (authorization) =>
      authorization.customer_send_execution_final_review_request_id ===
      request?.customer_send_execution_final_review_request_id,
  ) ??
  first(authorizations);

const buildMissingSteps = ({ preflight, request, authorization }) => {
  const missingSteps = [];

  if (!preflight) {
    missingSteps.push("customer_send_execution_final_review_preflight");
  }

  if (preflight && !isReadyPreflight(preflight)) {
    missingSteps.push(
      "ready_customer_send_execution_final_review_preflight",
    );
  }

  if (!request) {
    missingSteps.push("customer_send_execution_final_review_request");
  }

  if (request?.source_final_review_preflight_visible !== true) {
    missingSteps.push(
      "visible_customer_send_execution_final_review_request_source_preflight",
    );
  }

  if (!authorization) {
    missingSteps.push(
      "customer_send_execution_final_review_authorization_decision",
    );
  }

  if (
    authorization &&
    authorization.source_final_review_request_visible !== true
  ) {
    missingSteps.push(
      "visible_customer_send_execution_final_review_authorization_source_request",
    );
  }

  if (
    preflight &&
    (!hasLockedAudit(preflight) ||
      !hasLockedAudit(request) ||
      !hasLockedAudit(authorization))
  ) {
    missingSteps.push(
      "customer_send_execution_final_review_authorization_audit_lock",
    );
  }

  if (
    preflight &&
    (!hasLockedExecution(preflight) ||
      !hasLockedExecution(request) ||
      !hasLockedExecution(authorization))
  ) {
    missingSteps.push(
      "customer_send_execution_final_review_authorization_execution_lock",
    );
  }

  if (
    preflight &&
    (!hasLockedSend(preflight) ||
      !hasLockedSend(request) ||
      !hasLockedSend(authorization))
  ) {
    missingSteps.push(
      "customer_send_execution_final_review_authorization_send_lock",
    );
  }

  return [...new Set(missingSteps)];
};

const addStatusRisks = ({ risks, preflight, request, authorization }) => {
  if (preflight && !isReadyPreflight(preflight)) {
    risks.push(
      createRiskItem({
        riskKey: `customer_send_execution_final_review_preflight:${preflight.preflight_status}`,
        severity:
          preflight.preflight_status ===
          customerSendExecutionFinalReviewPreflightStatuses
            .BLOCKED_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT
            ? "high"
            : "medium",
        detail:
          "The Phase 2.47 final review preflight is not ready or its upstream chain is no longer ready.",
        sourceStep: "customer_send_execution_final_review_preflight",
      }),
    );
  }

  if (request && !isPendingRequest(request)) {
    risks.push(
      createRiskItem({
        riskKey: `customer_send_execution_final_review_request:${request.request_status}`,
        severity: "high",
        detail:
          "The Phase 2.48 final review request is returned, blocked, or cancelled.",
        sourceStep: "customer_send_execution_final_review_request",
      }),
    );
  }

  if (request && request.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_request_risk_not_acknowledged",
        severity: "high",
        detail:
          "The Phase 2.48 final review request is missing risk acknowledgement.",
        sourceStep: "customer_send_execution_final_review_request",
      }),
    );
  }

  if (request && !hasLockedAudit(request)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_request_audit_lock_missing",
        severity: "high",
        detail: "The Phase 2.48 final review request audit lock is missing.",
        sourceStep: "audit_lock",
      }),
    );
  }

  if (request && !hasLockedExecution(request)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_request_execution_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.48 final review request execution lock is missing.",
        sourceStep: "execution_lock",
      }),
    );
  }

  if (request && !hasLockedSend(request)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_request_send_lock_missing",
        severity: "high",
        detail: "The Phase 2.48 final review request send lock is missing.",
        sourceStep: "send_lock",
      }),
    );
  }

  if (authorization && !isAuthorizedDecision(authorization)) {
    risks.push(
      createRiskItem({
        riskKey: `customer_send_execution_final_review_authorization:${authorization.decision}`,
        severity: "high",
        detail:
          "The Phase 2.49 final review authorization rejected, blocked, or revoked the future final review chain.",
        sourceStep:
          "customer_send_execution_final_review_authorization_decision",
      }),
    );
  }

  if (authorization && authorization.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_authorization_risk_not_acknowledged",
        severity: "high",
        detail:
          "The Phase 2.49 final review authorization decision is missing risk acknowledgement.",
        sourceStep:
          "customer_send_execution_final_review_authorization_decision",
      }),
    );
  }

  if (authorization && !hasLockedAudit(authorization)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_authorization_audit_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.49 final review authorization audit lock is missing.",
        sourceStep: "audit_lock",
      }),
    );
  }

  if (authorization && !hasLockedExecution(authorization)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_authorization_execution_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.49 final review authorization execution lock is missing.",
        sourceStep: "execution_lock",
      }),
    );
  }

  if (authorization && !hasLockedSend(authorization)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_final_review_authorization_send_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.49 final review authorization send lock is missing.",
        sourceStep: "send_lock",
      }),
    );
  }
};

const buildRiskItems = ({ preflight, request, authorization }) => {
  const risks = [
    ...(preflight?.failure_reasons ?? []).map(copyRisk),
    ...(preflight?.risk_items ?? []).map(copyRisk),
    ...(request?.failure_reasons ?? []).map(copyRisk),
    ...(request?.risk_items ?? []).map(copyRisk),
    ...(request?.gate_reasons ?? []).map(copyRisk),
    ...(authorization?.failure_reasons ?? []).map(copyRisk),
    ...(authorization?.risk_items ?? []).map(copyRisk),
  ];

  addStatusRisks({ risks, preflight, request, authorization });

  return [
    ...new Map(risks.map((risk) => [risk.risk_key, risk])).values(),
  ];
};

const buildEvidenceSteps = ({ preflight, request, authorization }) => [
  createEvidenceStep({
    stepKey: "customer_send_execution_final_review_preflight",
    status: preflight?.preflight_status ?? "missing",
    referenceId:
      preflight?.customer_send_execution_final_review_preflight_id ?? "",
    actor: "system_read_model",
    detail:
      preflight?.non_executable_explanation ??
      "No Phase 2.47 final review preflight is visible.",
    ready: isReadyPreflight(preflight),
  }),
  createEvidenceStep({
    stepKey: "customer_send_execution_final_review_request",
    status: request?.request_status ?? "missing",
    referenceId:
      request?.customer_send_execution_final_review_request_id ?? "",
    actor: request?.requested_by ?? "",
    detail:
      request?.decision_reason ??
      "No Phase 2.48 final review request placeholder is visible.",
    ready: isPendingRequest(request),
    riskAcknowledged: request?.risk_acknowledged === true,
  }),
  createEvidenceStep({
    stepKey: "customer_send_execution_final_review_authorization_decision",
    status: authorization?.authorization_status ?? "missing",
    referenceId:
      authorization
        ?.customer_send_execution_final_review_authorization_id ?? "",
    actor: authorization?.authorized_by ?? "",
    detail:
      authorization?.decision_reason ??
      "No Phase 2.49 final review authorization decision is visible.",
    ready: isAuthorizedDecision(authorization),
    riskAcknowledged: authorization?.risk_acknowledged === true,
  }),
  createEvidenceStep({
    stepKey: "audit_lock",
    status:
      authorization?.audit_lock?.status ??
      request?.audit_lock?.status ??
      preflight?.audit_lock?.status ??
      "missing",
    referenceId:
      authorization
        ?.customer_send_execution_final_review_authorization_id ??
      request?.customer_send_execution_final_review_request_id ??
      preflight?.customer_send_execution_final_review_preflight_id ??
      "",
    actor: authorization?.authorized_by ?? request?.requested_by ?? "",
    detail:
      authorization?.audit_lock?.label ??
      request?.audit_lock?.label ??
      preflight?.audit_lock?.label ??
      "The audit lock is missing.",
    ready:
      hasLockedAudit(preflight) &&
      hasLockedAudit(request) &&
      hasLockedAudit(authorization),
  }),
  createEvidenceStep({
    stepKey: "execution_lock",
    status:
      authorization?.execution_lock?.status ??
      request?.execution_lock?.status ??
      preflight?.execution_lock?.status ??
      "missing",
    referenceId:
      authorization
        ?.customer_send_execution_final_review_authorization_id ??
      request?.customer_send_execution_final_review_request_id ??
      preflight?.customer_send_execution_final_review_preflight_id ??
      "",
    actor: authorization?.authorized_by ?? request?.requested_by ?? "",
    detail:
      authorization?.execution_lock?.label ??
      request?.execution_lock?.label ??
      preflight?.execution_lock?.label ??
      "The execution lock is missing.",
    ready:
      hasLockedExecution(preflight) &&
      hasLockedExecution(request) &&
      hasLockedExecution(authorization),
  }),
  createEvidenceStep({
    stepKey: "send_lock",
    status:
      authorization?.send_lock?.status ??
      request?.send_lock?.status ??
      preflight?.send_lock?.status ??
      "missing",
    referenceId:
      authorization
        ?.customer_send_execution_final_review_authorization_id ??
      request?.customer_send_execution_final_review_request_id ??
      preflight?.customer_send_execution_final_review_preflight_id ??
      "",
    actor: authorization?.authorized_by ?? request?.requested_by ?? "",
    detail:
      authorization?.send_lock?.label ??
      request?.send_lock?.label ??
      preflight?.send_lock?.label ??
      "The send lock is missing.",
    ready:
      hasLockedSend(preflight) &&
      hasLockedSend(request) &&
      hasLockedSend(authorization),
  }),
  createEvidenceStep({
    stepKey: "non_executable_final_acceptance_boundary",
    status: "protected",
    referenceId:
      authorization
        ?.customer_send_execution_final_review_authorization_id ??
      request?.customer_send_execution_final_review_request_id ??
      preflight?.customer_send_execution_final_review_preflight_id ??
      "",
    actor: "system_read_model",
    detail:
      "This Phase 2.50 package is final read-only acceptance evidence. It cannot send, deliver, execute, download, sync, queue, create files, create platform requests, call AI, run Hooks, train, write vectors, or contact customers.",
    ready: true,
  }),
];

const statusForReady = ({ ready, missing, blocked, waiting = false }) => {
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

const mapSnapshotStatus = ({
  missingSteps,
  riskItems,
  preflight,
  request,
  authorization,
}) => {
  if (!preflight || !request) {
    return customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN;
  }

  if (riskItems.some((risk) => risk.severity === "high")) {
    return customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN;
  }

  if (!authorization && request) {
    return customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN;
  }

  if (
    missingSteps.length > 0 ||
    !authorization ||
    !isAuthorizedDecision(authorization)
  ) {
    return customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN;
  }

  return customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
    .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE;
};

const buildFinalAcceptanceChecks = ({
  preflight,
  request,
  authorization,
  riskItems,
}) => [
  createFinalAcceptanceCheck({
    checkKey: "tenant_permission_scope",
    checkStatus: "ready",
    detail:
      "This evidence package was built only after tenant-scoped authentication and read-permission checks.",
  }),
  createFinalAcceptanceCheck({
    checkKey: "phase_2_47_final_review_preflight_ready",
    checkStatus: statusForReady({
      ready: isReadyPreflight(preflight),
      missing: !preflight,
      blocked:
        preflight?.preflight_status ===
        customerSendExecutionFinalReviewPreflightStatuses
          .BLOCKED_CUSTOMER_SEND_EXECUTION_REVIEW_PREFLIGHT,
      waiting:
        preflight?.preflight_status ===
        customerSendExecutionFinalReviewPreflightStatuses
          .WAITING_FOR_CUSTOMER_SEND_EXECUTION_NON_EXECUTABLE_REVIEW,
    }),
    detail:
      "Phase 2.47 final review preflight must be visible and ready; this read model does not create one.",
  }),
  createFinalAcceptanceCheck({
    checkKey: "phase_2_48_final_review_request_gate",
    checkStatus: statusForReady({
      ready:
        isPendingRequest(request) &&
        request?.risk_acknowledged === true &&
        hasLockedAudit(request) &&
        hasLockedExecution(request) &&
        hasLockedSend(request),
      missing: !request,
      blocked: request && !isPendingRequest(request),
    }),
    detail:
      "Phase 2.48 final review request must remain pending with acknowledged risk and audit/execution/send locks.",
  }),
  createFinalAcceptanceCheck({
    checkKey: "phase_2_49_final_review_authorization_gate",
    checkStatus: statusForReady({
      ready:
        isAuthorizedDecision(authorization) &&
        authorization?.risk_acknowledged === true,
      missing: !authorization,
      blocked: authorization && !isAuthorizedDecision(authorization),
      waiting: !authorization && Boolean(request),
    }),
    detail:
      "Phase 2.49 final review authorization must be authorized, risk-acknowledged, and audit-only.",
  }),
  createFinalAcceptanceCheck({
    checkKey: "audit_execution_send_locks_visible",
    checkStatus:
      hasLockedAudit(preflight) &&
      hasLockedAudit(request) &&
      hasLockedAudit(authorization) &&
      hasLockedExecution(preflight) &&
      hasLockedExecution(request) &&
      hasLockedExecution(authorization) &&
      hasLockedSend(preflight) &&
      hasLockedSend(request) &&
      hasLockedSend(authorization)
        ? "ready"
        : "blocked",
    detail:
      "Audit, execution, and send locks preserve future re-check requirements only; they do not unlock sending or execution.",
  }),
  createFinalAcceptanceCheck({
    checkKey: "risk_and_missing_evidence_review",
    checkStatus: riskItems.some((risk) => risk.severity === "high")
      ? "blocked"
      : riskItems.length > 0
        ? "needs_review"
        : "ready",
    detail:
      "Blocked/risky preflights, returned requests, rejected/blocked/revoked authorizations, unacknowledged risk, missing locks, and upstream gaps keep the snapshot blocked or incomplete.",
  }),
  createFinalAcceptanceCheck({
    checkKey: "non_sendable_non_deliverable_non_executable_boundary",
    checkStatus: "protected",
    detail:
      "Even a ready Phase 2.50 final acceptance snapshot remains sendable_now=false, deliverable_now=false, and executable_now=false.",
  }),
];

const buildAuditLock = ({ preflight, request, authorization }) => ({
  locked:
    hasLockedAudit(preflight) &&
    hasLockedAudit(request) &&
    hasLockedAudit(authorization),
  status:
    authorization?.audit_lock?.status ??
    request?.audit_lock?.status ??
    preflight?.audit_lock?.status ??
    "missing_customer_send_execution_final_review_audit_lock",
  authorization_status: authorization?.authorization_status ?? "missing",
  requires_future_real_customer_send_execution_recheck: true,
  label:
    authorization?.audit_lock?.label ??
    request?.audit_lock?.label ??
    preflight?.audit_lock?.label ??
    "Audit lock is not visible across the full Phase 2.47-2.49 chain.",
});

const buildLockSummary = ({ locks, fallbackStatus }) => {
  const visibleLock = locks.find(Boolean);

  return {
    locked: locks.every((lock) => lock?.locked === true),
    status: visibleLock?.status ?? fallbackStatus,
    requires_future_real_customer_send_execution_recheck: true,
    label:
      visibleLock?.label ??
      "Missing lock summary. Future real customer-send execution must stay blocked until the full tenant-scoped final review authorization chain is rechecked.",
  };
};

const buildPackage = ({
  context,
  preflight,
  request,
  authorization,
  generatedAt,
}) => {
  const missingSteps = buildMissingSteps({
    preflight,
    request,
    authorization,
  });
  const riskItems = buildRiskItems({ preflight, request, authorization });
  const snapshotStatus = mapSnapshotStatus({
    missingSteps,
    riskItems,
    preflight,
    request,
    authorization,
  });
  const packageId = createScopedId(
    "customer_send_execution_final_review_authorization_evidence_package",
    [
      context.tenant_id,
      preflight?.customer_send_execution_final_review_preflight_id ??
        "missing_preflight",
      request?.customer_send_execution_final_review_request_id ??
        "missing_request",
      authorization
        ?.customer_send_execution_final_review_authorization_id ??
        "missing_authorization",
      snapshotStatus,
    ],
    [],
  );
  const record = {
    customer_send_execution_final_review_authorization_evidence_package_id:
      packageId,
    tenant_id: context.tenant_id,
    customer_send_execution_final_review_preflight_id:
      preflight?.customer_send_execution_final_review_preflight_id ?? "",
    customer_send_execution_final_review_request_id:
      request?.customer_send_execution_final_review_request_id ?? "",
    customer_send_execution_final_review_authorization_id:
      authorization
        ?.customer_send_execution_final_review_authorization_id ?? "",
    snapshot_status: snapshotStatus,
    evidence_steps: buildEvidenceSteps({ preflight, request, authorization }),
    missing_steps: missingSteps,
    risk_items: riskItems,
    final_acceptance_checks: buildFinalAcceptanceChecks({
      preflight,
      request,
      authorization,
      riskItems,
    }),
    audit_lock: buildAuditLock({ preflight, request, authorization }),
    execution_lock: buildLockSummary({
      locks: [
        preflight?.execution_lock,
        request?.execution_lock,
        authorization?.execution_lock,
      ],
      fallbackStatus:
        "missing_customer_send_execution_final_review_execution_lock",
    }),
    send_lock: buildLockSummary({
      locks: [preflight?.send_lock, request?.send_lock, authorization?.send_lock],
      fallbackStatus: "missing_customer_send_execution_final_review_send_lock",
    }),
    generated_at: generatedAt,
    read_model_only: true,
    final_read_only_acceptance_only: true,
    customer_send_execution_final_review_authorization_evidence_package_only:
      true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This Phase 2.50 customer-send execution final review authorization evidence package and final read-only acceptance snapshot is read-only. It cannot send customer messages, deliver anything, create platform requests, create jobs or queues, generate files, create links, download, sync, execute, call AI, run Hooks, train, write vectors, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages =
  ({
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
    const authenticatedContext = requirePackageReadAccess({
      context,
      store,
      audit,
    });
    const normalizedGeneratedAt = requireString(generatedAt, "generatedAt");
    const preflights = readTenantCustomerSendExecutionFinalReviewPreflights({
      context: authenticatedContext,
      store,
      generatedAt,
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
    }).preflights;
    const requests = readTenantCustomerSendExecutionFinalReviewRequests({
      context: authenticatedContext,
      store,
      createdAt: generatedAt,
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
    }).requests;
    const authorizations =
      readTenantCustomerSendExecutionFinalReviewAuthorizationDecisions({
        context: authenticatedContext,
        store,
        createdAt: generatedAt,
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
      }).authorization_decisions;
    const preliminaryAuthorization = selectPrimaryAuthorization({
      authorizations,
      request: null,
    });
    const preliminaryRequest = selectPrimaryRequest({
      requests,
      preflight: null,
      authorization: preliminaryAuthorization,
    });
    const preflight = selectPrimaryPreflight({
      preflights,
      request: preliminaryRequest,
      authorization: preliminaryAuthorization,
    });
    const request = selectPrimaryRequest({
      requests,
      preflight,
      authorization: preliminaryAuthorization,
    });
    const authorization = selectPrimaryAuthorization({
      authorizations,
      request,
    });
    const evidencePackage = buildPackage({
      context: authenticatedContext,
      preflight,
      request,
      authorization,
      generatedAt: normalizedGeneratedAt,
    });

    return {
      tenant_id: authenticatedContext.tenant_id,
      evidence_packages: [evidencePackage],
      read_model_only: true,
      final_read_only_acceptance_only: true,
      sendable_now: false,
      deliverable_now: false,
      executable_now: false,
      no_real_customer_send_actions_available: true,
      no_real_customer_delivery_actions_available: true,
    };
  };
