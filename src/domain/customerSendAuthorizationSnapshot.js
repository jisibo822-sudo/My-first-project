import {
  customerSendAuthorizationDecisions,
  customerSendAuthorizationStatuses,
  readTenantCustomerSendAuthorizationDecisions,
} from "./customerSendAuthorizationDecision.js";
import {
  customerSendRequestStatuses,
  readTenantCustomerSendRequests,
} from "./customerSendRequest.js";
import {
  preSendReviewEvidencePackageStatuses,
  readTenantPreSendReviewEvidencePackages,
} from "./preSendReviewEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const customerSendAuthorizationSnapshotStatuses = Object.freeze({
  READY_FOR_INTERNAL_CUSTOMER_SEND_REVIEW:
    "ready_for_internal_customer_send_review",
  WAITING_FOR_CUSTOMER_SEND_AUTHORIZATION:
    "waiting_for_customer_send_authorization",
  BLOCKED_BY_CUSTOMER_SEND_RISK: "blocked_by_customer_send_risk",
  INCOMPLETE_CUSTOMER_SEND_EVIDENCE: "incomplete_customer_send_evidence",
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
          `customer send authorization snapshot must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireSnapshotReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_SEND_AUTHORIZATION_SNAPSHOTS,
    action: "customer_send_authorization_snapshots.read",
    resourceType: "customer_send_authorization_snapshots",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const createRiskItem = ({ riskKey, severity, detail, sourceStep }) => ({
  risk_key: riskKey,
  severity,
  detail,
  source_step: sourceStep,
});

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

const createFinalSendCheck = ({ checkKey, checkStatus, detail }) => ({
  check_key: checkKey,
  check_status: checkStatus,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const selectPrimaryPreSendPackage = (packages) =>
  packages.find(
    (item) =>
      item.package_status ===
      preSendReviewEvidencePackageStatuses.READY_FOR_INTERNAL_PRESEND_REVIEW,
  ) ??
  packages[0] ??
  null;

const selectPrimaryRequest = ({ requests, decision, preSendPackage }) =>
  requests.find(
    (request) =>
      request.customer_send_request_id === decision?.customer_send_request_id,
  ) ??
  requests.find(
    (request) =>
      request.pre_send_review_evidence_package_id ===
      preSendPackage?.pre_send_review_evidence_package_id,
  ) ??
  requests.find(
    (request) =>
      request.request_status ===
      customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION,
  ) ??
  requests[0] ??
  null;

const selectPrimaryDecision = ({ decisions, request }) =>
  decisions.find(
    (decision) =>
      decision.authorization_status ===
      customerSendAuthorizationStatuses.AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND,
  ) ??
  decisions.find(
    (decision) =>
      decision.customer_send_request_id === request?.customer_send_request_id,
  ) ??
  decisions[0] ??
  null;

const isAuthorizedDecision = (decision) =>
  decision?.decision ===
    customerSendAuthorizationDecisions.AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND &&
  decision?.authorization_status ===
    customerSendAuthorizationStatuses.AUTHORIZED_FOR_FUTURE_CUSTOMER_SEND;

const decisionIsBlocking = (decision) =>
  [
    customerSendAuthorizationDecisions.REJECT_CUSTOMER_SEND_REQUEST,
    customerSendAuthorizationDecisions.BLOCK_CUSTOMER_SEND_REQUEST,
    customerSendAuthorizationDecisions.REVOKE_CUSTOMER_SEND_AUTHORIZATION,
  ].includes(decision?.decision);

const buildMissingSteps = ({ preSendPackage, request, decision }) => {
  const missingSteps = [];

  if (
    !preSendPackage ||
    !preSendPackage.pre_send_review_evidence_package_id
  ) {
    missingSteps.push("pre_send_review_evidence_package");
  }

  if (
    preSendPackage &&
    preSendPackage.package_status !==
      preSendReviewEvidencePackageStatuses.READY_FOR_INTERNAL_PRESEND_REVIEW
  ) {
    missingSteps.push("ready_pre_send_review_evidence_package");
  }

  if (preSendPackage) {
    for (const step of preSendPackage.missing_steps) {
      missingSteps.push(`source_pre_send_package:${step}`);
    }
  }

  if (!request) {
    missingSteps.push("customer_send_request");
  }

  if (request?.source_pre_send_review_evidence_package_visible !== true) {
    missingSteps.push("visible_customer_send_request_source_package");
  }

  if (!decision) {
    missingSteps.push("customer_send_authorization_decision");
  }

  if (decision?.source_customer_send_request_visible !== true) {
    missingSteps.push("visible_customer_send_authorization_source_request");
  }

  if (decision && decision.audit_lock?.locked !== true) {
    missingSteps.push("customer_send_authorization_audit_lock");
  }

  if (
    decision &&
    (decision.send_lock?.locked !== true || request?.send_lock?.locked !== true)
  ) {
    missingSteps.push("customer_send_send_lock");
  }

  return missingSteps;
};

const buildRiskItems = ({ preSendPackage, request, decision }) => {
  const risks = [];

  if (preSendPackage) {
    for (const risk of preSendPackage.risk_items) {
      risks.push(
        createRiskItem({
          riskKey: `source_pre_send_package:${risk.risk_key}`,
          severity: risk.severity,
          detail: risk.detail,
          sourceStep: risk.source_step,
        }),
      );
    }

    for (const check of preSendPackage.pre_send_preflight_checks) {
      if (!["ready", "protected"].includes(check.check_status)) {
        risks.push(
          createRiskItem({
            riskKey: `source_pre_send_check:${check.check_key}`,
            severity: check.check_status === "blocked" ? "high" : "medium",
            detail: check.detail,
            sourceStep: "pre_send_review_evidence_package",
          }),
        );
      }
    }
  }

  if (request) {
    if (
      request.request_status !==
      customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION
    ) {
      risks.push(
        createRiskItem({
          riskKey: `customer_send_request_status:${request.request_status}`,
          severity: "high",
          detail:
            "The customer send request is returned, blocked, or cancelled before final authorization.",
          sourceStep: "customer_send_request",
        }),
      );
    }

    if (request.risk_acknowledged !== true) {
      risks.push(
        createRiskItem({
          riskKey: "customer_send_request_risk_not_acknowledged",
          severity: "high",
          detail: "The customer send request did not acknowledge risk.",
          sourceStep: "customer_send_request",
        }),
      );
    }

    if (request.send_lock?.locked !== true) {
      risks.push(
        createRiskItem({
          riskKey: "customer_send_request_send_lock:missing",
          severity: "high",
          detail: "The customer send request send lock is missing.",
          sourceStep: "customer_send_request",
        }),
      );
    }

    for (const reason of request.blocking_reasons) {
      risks.push(
        createRiskItem({
          riskKey: reason.reason_key,
          severity: reason.severity,
          detail: reason.detail,
          sourceStep: reason.source_step,
        }),
      );
    }
  }

  if (decision) {
    if (decisionIsBlocking(decision)) {
      risks.push(
        createRiskItem({
          riskKey: `customer_send_authorization:${decision.decision}`,
          severity: "high",
          detail:
            "The final customer-send authorization gate was rejected, blocked, or revoked.",
          sourceStep: "customer_send_authorization_decision",
        }),
      );
    }

    if (decision.risk_acknowledged !== true) {
      risks.push(
        createRiskItem({
          riskKey: "customer_send_authorization_risk_not_acknowledged",
          severity: "high",
          detail:
            "The final customer-send authorization decision did not acknowledge risk.",
          sourceStep: "customer_send_authorization_decision",
        }),
      );
    }

    if (decision.audit_lock?.locked !== true) {
      risks.push(
        createRiskItem({
          riskKey: "customer_send_authorization_audit_lock:missing",
          severity: "high",
          detail:
            "The authorization audit lock must be present before final internal review can be ready.",
          sourceStep: "customer_send_authorization_decision",
        }),
      );
    }

    if (decision.send_lock?.locked !== true) {
      risks.push(
        createRiskItem({
          riskKey: "customer_send_authorization_send_lock:missing",
          severity: "high",
          detail:
            "The authorization send lock snapshot must remain present and locked.",
          sourceStep: "customer_send_authorization_decision",
        }),
      );
    }

    for (const reason of decision.blocking_reasons) {
      risks.push(
        createRiskItem({
          riskKey: reason.reason_key,
          severity: reason.severity,
          detail: reason.detail,
          sourceStep: reason.source_step,
        }),
      );
    }
  }

  return risks;
};

const buildEvidenceSteps = ({ preSendPackage, request, decision }) => [
  createEvidenceStep({
    stepKey: "pre_send_review_evidence_package",
    status: preSendPackage?.package_status ?? "missing",
    referenceId: preSendPackage?.pre_send_review_evidence_package_id ?? "",
    actor: "system_read_model",
    detail:
      "Phase 2.33 pre-send review evidence must be visible and internally ready.",
    ready:
      preSendPackage?.package_status ===
      preSendReviewEvidencePackageStatuses.READY_FOR_INTERNAL_PRESEND_REVIEW,
  }),
  createEvidenceStep({
    stepKey: "customer_send_request",
    status: request?.request_status ?? "missing",
    referenceId: request?.customer_send_request_id ?? "",
    actor: request?.requested_by ?? "",
    detail:
      request?.request_reason ??
      "No Phase 2.34 customer send request is visible.",
    ready:
      request?.request_status ===
      customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION,
  }),
  createEvidenceStep({
    stepKey: "customer_send_authorization_decision",
    status: decision?.authorization_status ?? "missing",
    referenceId: decision?.customer_send_authorization_decision_id ?? "",
    actor: decision?.authorized_by ?? "",
    detail:
      decision?.decision_reason ??
      "No Phase 2.35 customer send authorization decision is visible.",
    ready: isAuthorizedDecision(decision),
  }),
  createEvidenceStep({
    stepKey: "audit_lock",
    status: decision?.audit_lock?.status ?? "missing",
    referenceId: decision?.customer_send_authorization_decision_id ?? "",
    actor: decision?.authorized_by ?? "",
    detail:
      decision?.audit_lock?.label ??
      "The final authorization audit lock is missing.",
    ready: decision?.audit_lock?.locked === true,
  }),
  createEvidenceStep({
    stepKey: "send_lock",
    status: decision?.send_lock?.status ?? request?.send_lock?.status ?? "missing",
    referenceId:
      decision?.customer_send_authorization_decision_id ??
      request?.customer_send_request_id ??
      "",
    actor: decision?.authorized_by ?? request?.requested_by ?? "",
    detail:
      decision?.send_lock?.label ??
      request?.send_lock?.label ??
      "The send lock is missing.",
    ready:
      decision?.send_lock?.locked === true &&
      request?.send_lock?.locked === true,
  }),
  createEvidenceStep({
    stepKey: "non_sendable_final_snapshot_boundary",
    status: "protected",
    referenceId:
      decision?.customer_send_authorization_decision_id ??
      request?.customer_send_request_id ??
      preSendPackage?.pre_send_review_evidence_package_id ??
      "",
    actor: "system_read_model",
    detail:
      "This snapshot is final read-only acceptance evidence. It cannot send, deliver, execute, download, sync, queue, create files, create links, create platform requests, or contact customers.",
    ready: true,
  }),
];

const statusForSnapshot = ({ request, decision, missingSteps, riskItems }) => {
  if (
    riskItems.some((risk) => risk.severity === "high") ||
    decisionIsBlocking(decision)
  ) {
    return customerSendAuthorizationSnapshotStatuses
      .BLOCKED_BY_CUSTOMER_SEND_RISK;
  }

  if (request && !decision) {
    return customerSendAuthorizationSnapshotStatuses
      .WAITING_FOR_CUSTOMER_SEND_AUTHORIZATION;
  }

  if (missingSteps.length > 0) {
    return customerSendAuthorizationSnapshotStatuses
      .INCOMPLETE_CUSTOMER_SEND_EVIDENCE;
  }

  if (!isAuthorizedDecision(decision) || riskItems.length > 0) {
    return customerSendAuthorizationSnapshotStatuses
      .BLOCKED_BY_CUSTOMER_SEND_RISK;
  }

  return customerSendAuthorizationSnapshotStatuses
    .READY_FOR_INTERNAL_CUSTOMER_SEND_REVIEW;
};

const buildFinalSendChecks = ({
  snapshotStatus,
  missingSteps,
  riskItems,
  preSendPackage,
  request,
  decision,
}) => [
  createFinalSendCheck({
    checkKey: "tenant_permission_scope",
    checkStatus: "ready",
    detail:
      "This final snapshot was built only after tenant-scoped authentication and read-permission checks.",
  }),
  createFinalSendCheck({
    checkKey: "pre_send_review_evidence_package",
    checkStatus:
      preSendPackage?.package_status ===
      preSendReviewEvidencePackageStatuses.READY_FOR_INTERNAL_PRESEND_REVIEW
        ? "ready"
        : "missing_or_incomplete",
    detail:
      "The Phase 2.33 pre-send review evidence package must remain visible and ready; this snapshot does not create one.",
  }),
  createFinalSendCheck({
    checkKey: "customer_send_request_gate",
    checkStatus:
      request?.request_status ===
      customerSendRequestStatuses.PENDING_FINAL_SEND_AUTHORIZATION
        ? "ready"
        : request
          ? "blocked"
          : "missing",
    detail:
      "The Phase 2.34 customer send request must remain pending final authorization with reviewed recipient, preview, risk, and send lock.",
  }),
  createFinalSendCheck({
    checkKey: "customer_send_authorization_gate",
    checkStatus:
      snapshotStatus ===
      customerSendAuthorizationSnapshotStatuses
        .WAITING_FOR_CUSTOMER_SEND_AUTHORIZATION
        ? "waiting"
        : isAuthorizedDecision(decision)
          ? "ready"
          : decision
            ? "blocked"
            : "missing",
    detail:
      "The Phase 2.35 final authorization decision must be visible and authorized for future customer-send review.",
  }),
  createFinalSendCheck({
    checkKey: "audit_and_send_locks",
    checkStatus:
      decision?.audit_lock?.locked === true &&
      decision?.send_lock?.locked === true &&
      request?.send_lock?.locked === true
        ? "ready"
        : "blocked",
    detail:
      "Audit lock and send lock only preserve future re-check requirements; they do not unlock sending.",
  }),
  createFinalSendCheck({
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
      "Reject, block, revoke, unacknowledged risk, missing locks, and missing evidence keep the chain non-sendable.",
  }),
  createFinalSendCheck({
    checkKey: "non_sendable_final_acceptance_boundary",
    checkStatus: "protected",
    detail:
      "Even a ready final customer-send review snapshot remains sendable_now=false, deliverable_now=false, and executable_now=false.",
  }),
];

const buildLockSummary = ({ lock, fallbackStatus }) => ({
  locked: lock?.locked === true,
  status: lock?.status ?? fallbackStatus,
  requires_future_real_send_recheck: true,
  label:
    lock?.label ??
    "Missing lock summary. Future real sending would have to re-check the full chain in a later explicitly scoped phase.",
});

const buildSnapshot = ({
  context,
  preSendPackage,
  request,
  decision,
  createdAt,
}) => {
  const missingSteps = buildMissingSteps({ preSendPackage, request, decision });
  const riskItems = buildRiskItems({ preSendPackage, request, decision });
  const snapshotStatus = statusForSnapshot({
    request,
    decision,
    missingSteps,
    riskItems,
  });
  const snapshotId = createScopedId(
    "customer_send_authorization_snapshot",
    [
      context.tenant_id,
      decision?.customer_send_authorization_decision_id ??
        "missing_authorization_decision",
      request?.customer_send_request_id ?? "missing_customer_send_request",
      preSendPackage?.pre_send_review_evidence_package_id ??
        "missing_pre_send_evidence_package",
    ],
    [],
  );
  const record = {
    customer_send_authorization_snapshot_id: snapshotId,
    tenant_id: context.tenant_id,
    customer_send_authorization_decision_id:
      decision?.customer_send_authorization_decision_id ?? "",
    customer_send_request_id: request?.customer_send_request_id ?? "",
    pre_send_review_evidence_package_id:
      preSendPackage?.pre_send_review_evidence_package_id ?? "",
    snapshot_status: snapshotStatus,
    evidence_steps: buildEvidenceSteps({ preSendPackage, request, decision }),
    missing_steps: missingSteps,
    risk_items: riskItems,
    final_send_checks: buildFinalSendChecks({
      snapshotStatus,
      missingSteps,
      riskItems,
      preSendPackage,
      request,
      decision,
    }),
    audit_lock_summary: buildLockSummary({
      lock: decision?.audit_lock,
      fallbackStatus: "missing_customer_send_authorization_audit_lock",
    }),
    send_lock_summary: buildLockSummary({
      lock: decision?.send_lock ?? request?.send_lock,
      fallbackStatus: "missing_customer_send_lock",
    }),
    created_at: createdAt,
    read_model_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send authorization snapshot is a final read-only acceptance view. It does not send customer messages, create platform requests, create jobs or queues, generate files, create links, download, deliver, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendAuthorizationSnapshots = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  packageCreatedAt = createdAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireSnapshotReadAccess({ context, audit });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const preSendPackages = readTenantPreSendReviewEvidencePackages({
    context: authenticatedContext,
    store,
    createdAt: packageCreatedAt,
    packageCreatedAt: customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).evidence_packages;
  const decisions = readTenantCustomerSendAuthorizationDecisions({
    context: authenticatedContext,
    store,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).authorization_decisions;
  const preliminaryPackage = selectPrimaryPreSendPackage(preSendPackages);
  const preliminaryDecision = selectPrimaryDecision({
    decisions,
    request: null,
  });
  const requests = readTenantCustomerSendRequests({
    context: authenticatedContext,
    store,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).requests;
  const request = selectPrimaryRequest({
    requests,
    decision: preliminaryDecision,
    preSendPackage: preliminaryPackage,
  });
  const decision = selectPrimaryDecision({ decisions, request });
  const preSendPackage =
    preSendPackages.find(
      (item) =>
        item.pre_send_review_evidence_package_id ===
        request?.pre_send_review_evidence_package_id,
    ) ??
    preliminaryPackage;
  const snapshot = buildSnapshot({
    context: authenticatedContext,
    preSendPackage,
    request,
    decision,
    createdAt: normalizedCreatedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    snapshots: [snapshot],
    read_model_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};
