import {
  customerSendExecutionAuthorizationDecisions,
  customerSendExecutionAuthorizationStatuses,
  readTenantCustomerSendExecutionAuthorizationDecisions,
} from "./customerSendExecutionAuthorizationDecision.js";
import {
  customerSendExecutionPreflightStatuses,
  readTenantCustomerSendExecutionPreflights,
} from "./customerSendExecutionPreflight.js";
import {
  customerSendExecutionRequestStatuses,
  readTenantCustomerSendExecutionRequests,
} from "./customerSendExecutionRequest.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerSendExecutionAuthorizationEvidencePackageStatuses =
  Object.freeze({
    READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_ACCEPTANCE:
      "ready_for_internal_customer_send_execution_acceptance",
    WAITING_FOR_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN:
      "waiting_for_customer_send_execution_authorization_chain",
    INCOMPLETE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN:
      "incomplete_customer_send_execution_authorization_chain",
    BLOCKED_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN:
      "blocked_customer_send_execution_authorization_chain",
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
          `customer send execution authorization evidence package must not expose ${fieldName}.`,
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
      permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_EVIDENCE_PACKAGES,
    action: "customer_send_execution_authorization_evidence_packages.read",
    resourceType: "customer_send_execution_authorization_evidence_packages",
    resourceId: "system_query",
    audit,
  });

  selectTenantRecords({
    records: recordsFor(
      store,
      "customer_send_execution_authorization_evidence_packages",
    ),
    context: authenticatedContext,
    permission:
      permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_EVIDENCE_PACKAGES,
    resourceType: "customer_send_execution_authorization_evidence_packages",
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

const createFinalExecutionCheck = ({ checkKey, checkStatus, detail }) => ({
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
  customerSendExecutionPreflightStatuses
    .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION;

const isPendingRequest = (request) =>
  request?.request_status ===
  customerSendExecutionRequestStatuses.PENDING_SECOND_SEND_AUTHORIZATION;

const isAuthorizedDecision = (authorization) =>
  authorization?.decision ===
    customerSendExecutionAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION &&
  authorization?.authorization_status ===
    customerSendExecutionAuthorizationStatuses
      .AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND_EXECUTION;

const hasLockedExecution = (record) => record?.execution_lock?.locked === true;

const hasLockedSend = (record) => record?.send_lock?.locked === true;

const selectPrimaryPreflight = ({ preflights, request }) =>
  preflights.find(
    (preflight) =>
      preflight.customer_send_execution_preflight_id ===
      request?.customer_send_execution_preflight_id,
  ) ??
  preflights.find(isReadyPreflight) ??
  first(preflights);

const selectPrimaryRequest = ({ requests, preflight, authorization }) =>
  requests.find(
    (request) =>
      request.customer_send_execution_request_id ===
      authorization?.customer_send_execution_request_id,
  ) ??
  requests.find(
    (request) =>
      request.customer_send_execution_preflight_id ===
      preflight?.customer_send_execution_preflight_id,
  ) ??
  requests.find(isPendingRequest) ??
  first(requests);

const selectPrimaryAuthorization = ({ authorizations, request }) =>
  authorizations.find(isAuthorizedDecision) ??
  authorizations.find(
    (authorization) =>
      authorization.customer_send_execution_request_id ===
      request?.customer_send_execution_request_id,
  ) ??
  first(authorizations);

const buildMissingSteps = ({ preflight, request, authorization }) => {
  const missingSteps = [];

  if (!preflight) {
    missingSteps.push("customer_send_execution_preflight");
  }

  if (preflight && !isReadyPreflight(preflight)) {
    missingSteps.push("ready_customer_send_execution_preflight");
  }

  if (!request) {
    missingSteps.push("customer_send_execution_request");
  }

  if (request?.source_customer_send_execution_preflight_visible !== true) {
    missingSteps.push("visible_customer_send_execution_request_source_preflight");
  }

  if (!authorization) {
    missingSteps.push("customer_send_execution_authorization_decision");
  }

  if (
    authorization &&
    authorization.source_customer_send_execution_request_visible !== true
  ) {
    missingSteps.push(
      "visible_customer_send_execution_authorization_source_request",
    );
  }

  if (authorization && !hasLockedExecution(authorization)) {
    missingSteps.push("customer_send_execution_authorization_execution_lock");
  }

  if (
    authorization &&
    (!hasLockedSend(authorization) || !hasLockedSend(request))
  ) {
    missingSteps.push("customer_send_execution_authorization_send_lock");
  }

  return [...new Set(missingSteps)];
};

const addStatusRisks = ({ risks, preflight, request, authorization }) => {
  if (preflight && !isReadyPreflight(preflight)) {
    risks.push(
      createRiskItem({
        riskKey: `customer_send_execution_preflight:${preflight.preflight_status}`,
        severity:
          preflight.preflight_status ===
          customerSendExecutionPreflightStatuses
            .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION
            ? "high"
            : "medium",
        detail:
          "The Phase 2.40 customer-send execution preflight is not ready.",
        sourceStep: "customer_send_execution_preflight",
      }),
    );
  }

  if (request && !isPendingRequest(request)) {
    risks.push(
      createRiskItem({
        riskKey: `customer_send_execution_request:${request.request_status}`,
        severity: "high",
        detail:
          "The Phase 2.41 execution request is returned, blocked, or cancelled.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  if (request && request.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_request_risk_not_acknowledged",
        severity: "high",
        detail:
          "The Phase 2.41 execution request is missing risk acknowledgement.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  if (request && !hasLockedExecution(request)) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_request_execution_lock_missing",
        severity: "high",
        detail: "The Phase 2.41 execution request execution lock is missing.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  if (request && !hasLockedSend(request)) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_request_send_lock_missing",
        severity: "high",
        detail: "The Phase 2.41 execution request send lock is missing.",
        sourceStep: "customer_send_execution_request",
      }),
    );
  }

  if (authorization && !isAuthorizedDecision(authorization)) {
    risks.push(
      createRiskItem({
        riskKey: `customer_send_execution_authorization:${authorization.decision}`,
        severity: "high",
        detail:
          "The Phase 2.42 second authorization rejected, blocked, or revoked future customer-send execution.",
        sourceStep: "customer_send_execution_authorization_decision",
      }),
    );
  }

  if (authorization && authorization.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_authorization_risk_not_acknowledged",
        severity: "high",
        detail:
          "The Phase 2.42 second authorization decision is missing risk acknowledgement.",
        sourceStep: "customer_send_execution_authorization_decision",
      }),
    );
  }

  if (authorization && !hasLockedExecution(authorization)) {
    risks.push(
      createRiskItem({
        riskKey:
          "customer_send_execution_authorization_execution_lock_missing",
        severity: "high",
        detail:
          "The Phase 2.42 second authorization execution lock is missing.",
        sourceStep: "customer_send_execution_authorization_decision",
      }),
    );
  }

  if (authorization && !hasLockedSend(authorization)) {
    risks.push(
      createRiskItem({
        riskKey: "customer_send_execution_authorization_send_lock_missing",
        severity: "high",
        detail: "The Phase 2.42 second authorization send lock is missing.",
        sourceStep: "customer_send_execution_authorization_decision",
      }),
    );
  }
};

const buildRiskItems = ({ preflight, request, authorization }) => {
  const risks = [
    ...(preflight?.failure_reasons ?? []).map(copyRisk),
    ...(preflight?.risk_items ?? []).map(copyRisk),
    ...(request?.blocking_reasons ?? []).map(copyRisk),
    ...(authorization?.blocking_reasons ?? []).map(copyRisk),
  ];

  addStatusRisks({ risks, preflight, request, authorization });

  return risks;
};

const buildEvidenceSteps = ({ preflight, request, authorization }) => [
  createEvidenceStep({
    stepKey: "customer_send_execution_preflight",
    status: preflight?.preflight_status ?? "missing",
    referenceId: preflight?.customer_send_execution_preflight_id ?? "",
    actor: "system_read_model",
    detail:
      preflight?.boundary_label ??
      "No Phase 2.40 customer-send execution preflight is visible.",
    ready: isReadyPreflight(preflight),
  }),
  createEvidenceStep({
    stepKey: "customer_send_execution_request",
    status: request?.request_status ?? "missing",
    referenceId: request?.customer_send_execution_request_id ?? "",
    actor: request?.requested_by ?? "",
    detail:
      request?.request_reason ??
      "No Phase 2.41 customer-send execution request placeholder is visible.",
    ready: isPendingRequest(request),
    riskAcknowledged: request?.risk_acknowledged === true,
  }),
  createEvidenceStep({
    stepKey: "customer_send_execution_authorization_decision",
    status: authorization?.authorization_status ?? "missing",
    referenceId:
      authorization?.customer_send_execution_authorization_id ?? "",
    actor: authorization?.authorized_by ?? "",
    detail:
      authorization?.decision_reason ??
      "No Phase 2.42 second authorization decision is visible.",
    ready: isAuthorizedDecision(authorization),
    riskAcknowledged: authorization?.risk_acknowledged === true,
  }),
  createEvidenceStep({
    stepKey: "audit_lock",
    status: authorization
      ? "authorization_gate_audit_recorded"
      : "missing",
    referenceId:
      authorization?.customer_send_execution_authorization_id ??
      request?.customer_send_execution_request_id ??
      "",
    actor: authorization?.authorized_by ?? request?.requested_by ?? "",
    detail:
      "The Phase 2.43 audit lock is a read-only summary of the authorization gate and execution/send locks; it does not unlock sending.",
    ready:
      authorization?.authorization_gate_only === true &&
      hasLockedExecution(authorization) &&
      hasLockedSend(authorization),
  }),
  createEvidenceStep({
    stepKey: "execution_lock",
    status:
      authorization?.execution_lock?.status ??
      request?.execution_lock?.status ??
      "missing",
    referenceId:
      authorization?.customer_send_execution_authorization_id ??
      request?.customer_send_execution_request_id ??
      "",
    actor: authorization?.authorized_by ?? request?.requested_by ?? "",
    detail:
      authorization?.execution_lock?.label ??
      request?.execution_lock?.label ??
      "The execution lock is missing.",
    ready: hasLockedExecution(authorization) && hasLockedExecution(request),
  }),
  createEvidenceStep({
    stepKey: "send_lock",
    status:
      authorization?.send_lock?.status ??
      request?.send_lock?.status ??
      "missing",
    referenceId:
      authorization?.customer_send_execution_authorization_id ??
      request?.customer_send_execution_request_id ??
      "",
    actor: authorization?.authorized_by ?? request?.requested_by ?? "",
    detail:
      authorization?.send_lock?.label ??
      request?.send_lock?.label ??
      "The send lock is missing.",
    ready: hasLockedSend(authorization) && hasLockedSend(request),
  }),
  createEvidenceStep({
    stepKey: "non_executable_acceptance_boundary",
    status: "protected",
    referenceId:
      authorization?.customer_send_execution_authorization_id ??
      request?.customer_send_execution_request_id ??
      preflight?.customer_send_execution_preflight_id ??
      "",
    actor: "system_read_model",
    detail:
      "This Phase 2.43 package is final read-only acceptance evidence. It cannot send, deliver, execute, download, sync, queue, create files, create platform requests, or contact customers.",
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
  const missingWithoutAuthorization = missingSteps.filter(
    (step) => step !== "customer_send_execution_authorization_decision",
  );

  if (!preflight || !request) {
    return customerSendExecutionAuthorizationEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN;
  }

  if (riskItems.some((risk) => risk.severity === "high")) {
    return customerSendExecutionAuthorizationEvidencePackageStatuses
      .BLOCKED_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN;
  }

  if (missingWithoutAuthorization.length > 0) {
    return customerSendExecutionAuthorizationEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN;
  }

  if (!authorization && request) {
    return customerSendExecutionAuthorizationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN;
  }

  if (!authorization || !isAuthorizedDecision(authorization)) {
    return customerSendExecutionAuthorizationEvidencePackageStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_CHAIN;
  }

  return customerSendExecutionAuthorizationEvidencePackageStatuses
    .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_ACCEPTANCE;
};

const buildFinalExecutionChecks = ({
  preflight,
  request,
  authorization,
  riskItems,
}) => [
  createFinalExecutionCheck({
    checkKey: "tenant_permission_scope",
    checkStatus: "ready",
    detail:
      "This evidence package was built only after tenant-scoped authentication and read-permission checks.",
  }),
  createFinalExecutionCheck({
    checkKey: "customer_send_execution_preflight_ready",
    checkStatus: statusForReady({
      ready: isReadyPreflight(preflight),
      missing: !preflight,
      blocked:
        preflight?.preflight_status ===
        customerSendExecutionPreflightStatuses
          .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION,
      waiting:
        preflight?.preflight_status ===
        customerSendExecutionPreflightStatuses
          .WAITING_FOR_FINAL_CUSTOMER_SEND_REVIEW,
    }),
    detail:
      "The Phase 2.40 execution preflight must be visible and ready; this read model does not create one.",
  }),
  createFinalExecutionCheck({
    checkKey: "customer_send_execution_request_gate",
    checkStatus: statusForReady({
      ready:
        isPendingRequest(request) &&
        request?.risk_acknowledged === true &&
        hasLockedExecution(request) &&
        hasLockedSend(request),
      missing: !request,
      blocked:
        request &&
        !isPendingRequest(request),
    }),
    detail:
      "The Phase 2.41 execution request must remain pending second authorization with risk, execution lock, and send lock.",
  }),
  createFinalExecutionCheck({
    checkKey: "customer_send_execution_authorization_gate",
    checkStatus: statusForReady({
      ready:
        isAuthorizedDecision(authorization) &&
        authorization?.risk_acknowledged === true,
      missing: !authorization,
      blocked:
        authorization &&
        !isAuthorizedDecision(authorization),
      waiting: !authorization && Boolean(request),
    }),
    detail:
      "The Phase 2.42 second authorization must be authorized for future customer-send execution and risk-acknowledged.",
  }),
  createFinalExecutionCheck({
    checkKey: "audit_execution_send_locks",
    checkStatus:
      authorization?.authorization_gate_only === true &&
      hasLockedExecution(authorization) &&
      hasLockedExecution(request) &&
      hasLockedSend(authorization) &&
      hasLockedSend(request)
        ? "ready"
        : "blocked",
    detail:
      "Audit, execution, and send locks preserve future re-check requirements only; they do not unlock execution.",
  }),
  createFinalExecutionCheck({
    checkKey: "risk_and_missing_evidence_review",
    checkStatus: riskItems.some((risk) => risk.severity === "high")
      ? "blocked"
      : riskItems.length > 0
        ? "needs_review"
        : "ready",
    detail:
      "Rejected, blocked, revoked, returned, cancelled, unacknowledged risk, missing locks, and upstream gaps keep the chain blocked or incomplete.",
  }),
  createFinalExecutionCheck({
    checkKey: "non_sendable_non_executable_boundary",
    checkStatus: "protected",
    detail:
      "Even a ready Phase 2.43 acceptance snapshot remains sendable_now=false, deliverable_now=false, and executable_now=false.",
  }),
];

const buildAuditLock = ({ authorization }) => ({
  locked:
    authorization?.authorization_gate_only === true &&
    hasLockedExecution(authorization) &&
    hasLockedSend(authorization),
  status: authorization
    ? "authorization_gate_audit_recorded_for_future_recheck"
    : "missing_customer_send_execution_authorization_audit",
  authorization_status: authorization?.authorization_status ?? "missing",
  requires_future_real_customer_send_execution_recheck: true,
  label:
    "Audit lock is a Phase 2.43 read-only acceptance summary. It does not create messages, deliveries, platform requests, jobs, queues, files, downloads, syncs, or customer contact.",
});

const buildLockSummary = ({ lock, fallbackStatus }) => ({
  locked: lock?.locked === true,
  status: lock?.status ?? fallbackStatus,
  requires_future_real_customer_send_execution_recheck: true,
  label:
    lock?.label ??
    "Missing lock summary. A future real execution phase would have to re-check the full tenant-scoped authorization chain.",
});

const buildPackage = ({
  context,
  preflight,
  request,
  authorization,
  createdAt,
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
    "customer_send_execution_authorization_evidence_package",
    [
      context.tenant_id,
      preflight?.customer_send_execution_preflight_id ?? "missing_preflight",
      request?.customer_send_execution_request_id ?? "missing_request",
      authorization?.customer_send_execution_authorization_id ??
        "missing_authorization",
      snapshotStatus,
    ],
    [],
  );
  const record = {
    customer_send_execution_authorization_evidence_package_id: packageId,
    tenant_id: context.tenant_id,
    customer_send_execution_preflight_id:
      preflight?.customer_send_execution_preflight_id ?? "",
    customer_send_execution_request_id:
      request?.customer_send_execution_request_id ?? "",
    customer_send_execution_authorization_id:
      authorization?.customer_send_execution_authorization_id ?? "",
    snapshot_status: snapshotStatus,
    evidence_steps: buildEvidenceSteps({ preflight, request, authorization }),
    missing_steps: missingSteps,
    risk_items: riskItems,
    final_execution_checks: buildFinalExecutionChecks({
      preflight,
      request,
      authorization,
      riskItems,
    }),
    audit_lock: buildAuditLock({ authorization }),
    execution_lock: buildLockSummary({
      lock: authorization?.execution_lock ?? request?.execution_lock,
      fallbackStatus: "missing_customer_send_execution_lock",
    }),
    send_lock: buildLockSummary({
      lock: authorization?.send_lock ?? request?.send_lock,
      fallbackStatus: "missing_customer_send_execution_send_lock",
    }),
    created_at: createdAt,
    read_model_only: true,
    final_read_only_acceptance_only: true,
    customer_send_execution_authorization_evidence_package_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This Phase 2.43 customer-send execution authorization evidence package and final acceptance snapshot is read-only. It cannot send customer messages, deliver anything, create platform requests, create jobs or queues, generate files, create links, download, sync, execute, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendExecutionAuthorizationEvidencePackages = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  preflightCreatedAt = createdAt,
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
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const preflights = readTenantCustomerSendExecutionPreflights({
    context: authenticatedContext,
    store,
    createdAt: preflightCreatedAt,
    confirmationCreatedAt,
    handoffCreatedAt,
    snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).preflights;
  const requests = readTenantCustomerSendExecutionRequests({
    context: authenticatedContext,
    store,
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
  const authorizations = readTenantCustomerSendExecutionAuthorizationDecisions({
    context: authenticatedContext,
    store,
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
    createdAt: normalizedCreatedAt,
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
