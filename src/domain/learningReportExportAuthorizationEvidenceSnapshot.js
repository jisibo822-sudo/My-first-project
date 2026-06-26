import {
  learningDeliveryReportPreviewStatuses,
  readTenantLearningDeliveryReportPreview,
} from "./learningDeliveryReportPreview.js";
import {
  reportExportAuditEvidencePackageStatuses,
  readTenantReportExportAuditEvidencePackages,
} from "./learningReportExportAuditEvidencePackage.js";
import {
  reportExportExecutionAuthorizationDecisions,
  readTenantReportExportExecutionAuthorizations,
} from "./learningReportExportExecutionAuthorization.js";
import {
  readTenantReportExportExecutionPreflights,
  reportExportExecutionPreflightStatuses,
} from "./learningReportExportExecutionPreflight.js";
import {
  readTenantReportExportExecutionRequests,
  reportExportExecutionRequestStatuses,
} from "./learningReportExportExecutionRequest.js";
import {
  readTenantReportExportPlanConfirmations,
  reportExportPlanConfirmationDecisions,
} from "./learningReportExportPlanConfirmation.js";
import {
  readTenantReportExportPlans,
  reportExportPlanStatuses,
} from "./learningReportExportPlan.js";
import {
  readTenantReportExportRequests,
  reportExportRequestStatuses,
} from "./learningReportExportRequest.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const reportExportAuthorizationEvidenceSnapshotStatuses = Object.freeze({
  READY_FOR_INTERNAL_FINAL_REVIEW: "ready_for_internal_final_review",
  WAITING_FOR_AUTHORIZATION: "waiting_for_authorization",
  BLOCKED_BY_RISK: "blocked_by_risk",
  INCOMPLETE_EVIDENCE: "incomplete_evidence",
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
          `report export authorization evidence snapshot must not expose ${fieldName}.`,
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
    permission:
      permissions.READ_REPORT_EXPORT_AUTHORIZATION_EVIDENCE_SNAPSHOTS,
    action: "report_export_authorization_evidence_snapshots.read",
    resourceType: "report_export_authorization_evidence_snapshots",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const createRiskItem = ({ risk_key, severity, detail, source_step }) => ({
  risk_key,
  severity,
  detail,
  source_step,
});

const createFinalCheck = ({
  check_key,
  label,
  check_status,
  detail,
}) => ({
  check_key,
  label,
  check_status,
  detail,
  can_trigger_execution: false,
});

const createEvidenceStep = ({
  step_key,
  status,
  actor,
  reason,
  reference_id,
  risk_acknowledged = false,
  execution_lock = null,
}) => ({
  step_key,
  status,
  actor,
  reason,
  reference_id,
  risk_acknowledged,
  execution_lock,
});

const first = (records) => records[0] ?? null;

const hasLockedExecution = (record) => record?.execution_lock?.locked === true;

const hasReadyAuthorization = (authorization) =>
  authorization?.authorization_decision ===
    reportExportExecutionAuthorizationDecisions
      .AUTHORIZE_FOR_FUTURE_EXECUTION &&
  authorization.risk_acknowledged === true &&
  hasLockedExecution(authorization) &&
  authorization.blocking_reasons.length === 0 &&
  authorization.source_request_visible === true;

const buildEvidenceSteps = ({
  preview,
  request,
  plan,
  confirmation,
  evidencePackage,
  preflight,
  executionRequest,
  authorization,
}) => [
  createEvidenceStep({
    step_key: "delivery_report_preview",
    status: preview?.report_status ?? "missing",
    actor: "system_read_model",
    reason:
      preview?.report_status ===
      learningDeliveryReportPreviewStatuses.PREVIEW_READY
        ? "Delivery report preview is visible for final read-only review."
        : "Delivery report preview is missing ready evidence or reports risk.",
    reference_id: preview?.delivery_report_preview_id ?? "",
  }),
  createEvidenceStep({
    step_key: "report_export_request",
    status: request?.request_status ?? "missing",
    actor: request?.requested_by ?? "",
    reason:
      request?.approval_reason ||
      request?.request_reason ||
      "No report export request is visible.",
    reference_id: request?.report_export_request_id ?? "",
    risk_acknowledged: request?.risk_acknowledged === true,
  }),
  createEvidenceStep({
    step_key: "export_plan",
    status: plan?.plan_status ?? "missing",
    actor: "system_read_model",
    reason:
      plan?.risk_items?.map((risk) => risk.risk_key).join(", ") ||
      "Export plan preview is visible.",
    reference_id: plan?.export_plan_id ?? "",
  }),
  createEvidenceStep({
    step_key: "export_plan_confirmation",
    status: confirmation?.decision ?? "missing",
    actor: confirmation?.decided_by ?? "",
    reason:
      confirmation?.decision_reason ||
      "Export plan final confirmation gate is not visible.",
    reference_id: confirmation?.export_plan_confirmation_id ?? "",
    risk_acknowledged: confirmation?.risk_acknowledged === true,
    execution_lock: confirmation?.execution_lock ?? null,
  }),
  createEvidenceStep({
    step_key: "export_audit_evidence_package",
    status: evidencePackage?.package_status ?? "missing",
    actor: "system_read_model",
    reason:
      evidencePackage?.boundary_label ||
      "No export audit evidence package is visible.",
    reference_id: evidencePackage?.export_audit_evidence_package_id ?? "",
  }),
  createEvidenceStep({
    step_key: "export_execution_preflight",
    status: preflight?.preflight_status ?? "missing",
    actor: "system_read_model",
    reason:
      preflight?.boundary_label ||
      "No export execution preflight is visible.",
    reference_id: preflight?.export_execution_preflight_id ?? "",
  }),
  createEvidenceStep({
    step_key: "export_execution_request",
    status: executionRequest?.request_status ?? "missing",
    actor: executionRequest?.requested_by ?? "",
    reason:
      executionRequest?.request_reason ||
      "No export execution request placeholder is visible.",
    reference_id: executionRequest?.export_execution_request_id ?? "",
    execution_lock: executionRequest?.execution_lock ?? null,
  }),
  createEvidenceStep({
    step_key: "export_execution_authorization",
    status: authorization?.authorization_decision ?? "missing",
    actor: authorization?.authorized_by ?? "",
    reason:
      authorization?.authorization_reason ||
      "No second human authorization decision is visible.",
    reference_id: authorization?.export_execution_authorization_id ?? "",
    risk_acknowledged: authorization?.risk_acknowledged === true,
    execution_lock: authorization?.execution_lock ?? null,
  }),
];

const buildMissingSteps = ({
  evidencePackage,
  preflight,
  executionRequest,
  authorization,
}) => {
  const missingSteps = [...(evidencePackage?.missing_steps ?? [])];

  if (!evidencePackage) {
    missingSteps.push("export_audit_evidence_package");
  }

  if (!preflight) {
    missingSteps.push("export_execution_preflight");
  }

  if (!executionRequest) {
    missingSteps.push("export_execution_request");
  }

  if (!authorization) {
    missingSteps.push("export_execution_authorization");
  }

  return [...new Set(missingSteps)];
};

const riskItemsFromStatus = ({
  preview,
  request,
  plan,
  confirmation,
  evidencePackage,
  preflight,
  executionRequest,
  authorization,
}) => {
  const risks = [];

  if (
    preview &&
    preview.report_status !== learningDeliveryReportPreviewStatuses.PREVIEW_READY
  ) {
    risks.push(
      createRiskItem({
        risk_key: `report_preview:${preview.report_status}`,
        severity:
          preview.report_status ===
          learningDeliveryReportPreviewStatuses.BLOCKED_BY_RISK
            ? "high"
            : "medium",
        detail:
          "The source report preview is not ready for final internal review.",
        source_step: "delivery_report_preview",
      }),
    );
  }

  if (
    request &&
    request.request_status !==
      reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT
  ) {
    risks.push(
      createRiskItem({
        risk_key: `report_export_request:${request.request_status}`,
        severity:
          request.request_status === reportExportRequestStatuses.PENDING_APPROVAL
            ? "medium"
            : "high",
        detail:
          "The export request gate is not approved-for-later-export.",
        source_step: "report_export_request",
      }),
    );
  }

  if (
    request?.request_status ===
      reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT &&
    request.risk_acknowledged !== true
  ) {
    risks.push(
      createRiskItem({
        risk_key: "report_export_request_risk_not_acknowledged",
        severity: "high",
        detail: "The approved export request is missing risk acknowledgement.",
        source_step: "report_export_request",
      }),
    );
  }

  if (plan && plan.plan_status !== reportExportPlanStatuses.PLAN_READY) {
    risks.push(
      createRiskItem({
        risk_key: `export_plan:${plan.plan_status}`,
        severity:
          plan.plan_status === reportExportPlanStatuses.BLOCKED_BY_RISK
            ? "high"
            : "medium",
        detail: "The export plan preview is not ready.",
        source_step: "export_plan",
      }),
    );
  }

  if (
    confirmation &&
    confirmation.decision !==
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION
  ) {
    risks.push(
      createRiskItem({
        risk_key: `export_plan_confirmation:${confirmation.decision}`,
        severity: "high",
        detail:
          "The export plan final gate is cancelled or blocked.",
        source_step: "export_plan_confirmation",
      }),
    );
  }

  if (confirmation && confirmation.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        risk_key: "export_plan_confirmation_risk_not_acknowledged",
        severity: "high",
        detail:
          "The export plan final gate is missing risk acknowledgement.",
        source_step: "export_plan_confirmation",
      }),
    );
  }

  if (confirmation && !hasLockedExecution(confirmation)) {
    risks.push(
      createRiskItem({
        risk_key: "export_plan_confirmation_execution_lock_missing",
        severity: "high",
        detail:
          "The export plan final gate execution lock is missing or unsatisfied.",
        source_step: "export_plan_confirmation",
      }),
    );
  }

  if (
    evidencePackage &&
    evidencePackage.package_status !==
      reportExportAuditEvidencePackageStatuses.READY_FOR_PRE_EXECUTION_REVIEW
  ) {
    risks.push(
      createRiskItem({
        risk_key: `export_audit_evidence_package:${evidencePackage.package_status}`,
        severity:
          evidencePackage.package_status ===
          reportExportAuditEvidencePackageStatuses.BLOCKED_BY_RISK
            ? "high"
            : "medium",
        detail: "The export audit evidence package is not ready.",
        source_step: "export_audit_evidence_package",
      }),
    );
  }

  if (
    preflight &&
    preflight.preflight_status !==
      reportExportExecutionPreflightStatuses.READY_FOR_FUTURE_EXECUTION
  ) {
    risks.push(
      createRiskItem({
        risk_key: `export_execution_preflight:${preflight.preflight_status}`,
        severity:
          preflight.preflight_status ===
          reportExportExecutionPreflightStatuses.BLOCKED_BY_RISK
            ? "high"
            : "medium",
        detail: "The export execution preflight is not ready.",
        source_step: "export_execution_preflight",
      }),
    );
  }

  if (
    executionRequest &&
    ![
      reportExportExecutionRequestStatuses.REQUESTED_FOR_FUTURE_EXECUTION,
      reportExportExecutionRequestStatuses.WAITING_FOR_SECOND_AUTHORIZATION,
    ].includes(executionRequest.request_status)
  ) {
    risks.push(
      createRiskItem({
        risk_key: `export_execution_request:${executionRequest.request_status}`,
        severity: "high",
        detail:
          "The export execution request placeholder is blocked or cancelled.",
        source_step: "export_execution_request",
      }),
    );
  }

  if (executionRequest && !hasLockedExecution(executionRequest)) {
    risks.push(
      createRiskItem({
        risk_key: "export_execution_request_execution_lock_missing",
        severity: "high",
        detail:
          "The export execution request placeholder execution lock is missing or unsatisfied.",
        source_step: "export_execution_request",
      }),
    );
  }

  if (
    authorization &&
    authorization.authorization_decision !==
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION
  ) {
    risks.push(
      createRiskItem({
        risk_key: `export_execution_authorization:${authorization.authorization_decision}`,
        severity: "high",
        detail:
          "The second human authorization decision rejected, blocked, or revoked future execution.",
        source_step: "export_execution_authorization",
      }),
    );
  }

  if (authorization && authorization.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        risk_key: "export_execution_authorization_risk_not_acknowledged",
        severity: "high",
        detail:
          "The second human authorization decision is missing risk acknowledgement.",
        source_step: "export_execution_authorization",
      }),
    );
  }

  if (authorization && !hasLockedExecution(authorization)) {
    risks.push(
      createRiskItem({
        risk_key: "export_execution_authorization_execution_lock_missing",
        severity: "high",
        detail:
          "The second human authorization execution lock is missing or unsatisfied.",
        source_step: "export_execution_authorization",
      }),
    );
  }

  return risks;
};

const copyRisk = (risk) =>
  createRiskItem({
    risk_key: risk.risk_key ?? risk.reason_key,
    severity: risk.severity,
    detail: risk.detail,
    source_step: risk.source_step,
  });

const buildRiskItems = ({
  preview,
  request,
  plan,
  confirmation,
  evidencePackage,
  preflight,
  executionRequest,
  authorization,
}) => [
  ...(evidencePackage?.risk_items ?? []).map(copyRisk),
  ...(preflight?.failure_reasons ?? []).map(copyRisk),
  ...(preflight?.blocking_risk_items ?? []).map(copyRisk),
  ...(executionRequest?.blocking_reasons ?? []).map(copyRisk),
  ...(authorization?.blocking_reasons ?? []).map(copyRisk),
  ...riskItemsFromStatus({
    preview,
    request,
    plan,
    confirmation,
    evidencePackage,
    preflight,
    executionRequest,
    authorization,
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

const buildFinalReadinessChecks = ({
  preview,
  request,
  plan,
  confirmation,
  evidencePackage,
  preflight,
  executionRequest,
  authorization,
  riskItems,
}) => {
  const hasHighRisk = riskItems.some((risk) => risk.severity === "high");

  return [
    createFinalCheck({
      check_key: "tenant_permission_scope",
      label: "Tenant permission scope",
      check_status: "ready",
      detail:
        "The snapshot was built after authenticated tenant and read-permission checks.",
    }),
    createFinalCheck({
      check_key: "report_preview_ready",
      label: "Report preview ready",
      check_status: statusForReady({
        ready:
          preview?.report_status ===
          learningDeliveryReportPreviewStatuses.PREVIEW_READY,
        missing: !preview,
        blocked:
          preview?.report_status ===
          learningDeliveryReportPreviewStatuses.BLOCKED_BY_RISK,
      }),
      detail:
        "The delivery report preview must be visible and ready before final internal review.",
    }),
    createFinalCheck({
      check_key: "export_request_approved",
      label: "Export request approved",
      check_status: statusForReady({
        ready:
          request?.request_status ===
            reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT &&
          request?.risk_acknowledged === true,
        missing: !request,
        blocked:
          request &&
          [
            reportExportRequestStatuses.REJECTED,
            reportExportRequestStatuses.BLOCKED_BY_RISK,
          ].includes(request.request_status),
        waiting:
          request?.request_status ===
          reportExportRequestStatuses.PENDING_APPROVAL,
      }),
      detail:
        "The export request must be approved and risk-acknowledged; approval still does not create a file.",
    }),
    createFinalCheck({
      check_key: "export_plan_ready",
      label: "Export plan ready",
      check_status: statusForReady({
        ready: plan?.plan_status === reportExportPlanStatuses.PLAN_READY,
        missing: !plan || plan.report_export_request_id === "",
        blocked:
          plan?.plan_status === reportExportPlanStatuses.BLOCKED_BY_RISK,
        waiting:
          plan?.plan_status === reportExportPlanStatuses.WAITING_FOR_APPROVAL,
      }),
      detail:
        "The export plan and artifact manifest preview must be ready as candidate metadata only.",
    }),
    createFinalCheck({
      check_key: "export_plan_confirmation_lock",
      label: "Export plan confirmation lock",
      check_status: statusForReady({
        ready:
          confirmation?.decision ===
            reportExportPlanConfirmationDecisions
              .CONFIRM_FOR_LATER_GENERATION &&
          confirmation?.risk_acknowledged === true &&
          hasLockedExecution(confirmation),
        missing: !confirmation,
        blocked:
          confirmation &&
          confirmation.decision !==
            reportExportPlanConfirmationDecisions
              .CONFIRM_FOR_LATER_GENERATION,
      }),
      detail:
        "The export plan final gate must have risk acknowledgement and an execution lock for future recheck.",
    }),
    createFinalCheck({
      check_key: "export_audit_evidence_package_ready",
      label: "Export audit evidence package ready",
      check_status: statusForReady({
        ready:
          evidencePackage?.package_status ===
          reportExportAuditEvidencePackageStatuses
            .READY_FOR_PRE_EXECUTION_REVIEW,
        missing: !evidencePackage,
        blocked:
          evidencePackage?.package_status ===
          reportExportAuditEvidencePackageStatuses.BLOCKED_BY_RISK,
      }),
      detail:
        "The audit evidence package must be ready for pre-execution review.",
    }),
    createFinalCheck({
      check_key: "export_execution_preflight_ready",
      label: "Export execution preflight ready",
      check_status: statusForReady({
        ready:
          preflight?.preflight_status ===
          reportExportExecutionPreflightStatuses.READY_FOR_FUTURE_EXECUTION,
        missing: !preflight,
        blocked:
          preflight?.preflight_status ===
          reportExportExecutionPreflightStatuses.BLOCKED_BY_RISK,
        waiting:
          preflight?.preflight_status ===
          reportExportExecutionPreflightStatuses.WAITING_FOR_PRE_EXECUTION_REVIEW,
      }),
      detail:
        "The preflight must be ready for future execution review, while still non-executable now.",
    }),
    createFinalCheck({
      check_key: "execution_request_placeholder_lock",
      label: "Execution request placeholder lock",
      check_status: statusForReady({
        ready:
          Boolean(executionRequest) &&
          [
            reportExportExecutionRequestStatuses.REQUESTED_FOR_FUTURE_EXECUTION,
            reportExportExecutionRequestStatuses.WAITING_FOR_SECOND_AUTHORIZATION,
          ].includes(executionRequest.request_status) &&
          hasLockedExecution(executionRequest),
        missing: !executionRequest,
        blocked:
          executionRequest &&
          ![
            reportExportExecutionRequestStatuses.REQUESTED_FOR_FUTURE_EXECUTION,
            reportExportExecutionRequestStatuses.WAITING_FOR_SECOND_AUTHORIZATION,
          ].includes(executionRequest.request_status),
      }),
      detail:
        "The execution request placeholder must be visible and locked; it must not create a job or queue.",
    }),
    createFinalCheck({
      check_key: "second_authorization_ready",
      label: "Second authorization ready",
      check_status: statusForReady({
        ready: hasReadyAuthorization(authorization),
        missing: !authorization,
        blocked:
          authorization &&
          authorization.authorization_decision !==
            reportExportExecutionAuthorizationDecisions
              .AUTHORIZE_FOR_FUTURE_EXECUTION,
        waiting: !authorization && Boolean(executionRequest),
      }),
      detail:
        "The second human authorization must be authorize-for-future-execution with risk acknowledgement and execution lock.",
    }),
    createFinalCheck({
      check_key: "no_real_execution_available",
      label: "No real execution available",
      check_status: "ready",
      detail:
        "Final read-only acceptance never creates jobs, queues, workers, files, paths, downloads, sends, syncs, or applied learning.",
    }),
    createFinalCheck({
      check_key: "blocking_risk_review",
      label: "Blocking risk review",
      check_status: hasHighRisk ? "blocked" : "ready",
      detail:
        "High risk, rejected, revoked, cancelled, unacknowledged risk, or missing lock keeps final review blocked.",
    }),
  ];
};

const mapSnapshotStatus = ({
  missingSteps,
  riskItems,
  executionRequest,
  authorization,
}) => {
  const missingWithoutAuthorization = missingSteps.filter(
    (step) => step !== "export_execution_authorization",
  );

  if (missingWithoutAuthorization.length > 0) {
    return reportExportAuthorizationEvidenceSnapshotStatuses
      .INCOMPLETE_EVIDENCE;
  }

  if (riskItems.some((risk) => risk.severity === "high")) {
    return reportExportAuthorizationEvidenceSnapshotStatuses.BLOCKED_BY_RISK;
  }

  if (!authorization) {
    return reportExportAuthorizationEvidenceSnapshotStatuses
      .WAITING_FOR_AUTHORIZATION;
  }

  if (
    !executionRequest ||
    !hasReadyAuthorization(authorization)
  ) {
    return reportExportAuthorizationEvidenceSnapshotStatuses.BLOCKED_BY_RISK;
  }

  return reportExportAuthorizationEvidenceSnapshotStatuses
    .READY_FOR_INTERNAL_FINAL_REVIEW;
};

const buildSnapshot = ({
  context,
  preview,
  request,
  plan,
  confirmation,
  evidencePackage,
  preflight,
  executionRequest,
  authorization,
  createdAt,
}) => {
  const evidenceSteps = buildEvidenceSteps({
    preview,
    request,
    plan,
    confirmation,
    evidencePackage,
    preflight,
    executionRequest,
    authorization,
  });
  const missingSteps = buildMissingSteps({
    evidencePackage,
    preflight,
    executionRequest,
    authorization,
  });
  const riskItems = buildRiskItems({
    preview,
    request,
    plan,
    confirmation,
    evidencePackage,
    preflight,
    executionRequest,
    authorization,
  });
  const snapshotStatus = mapSnapshotStatus({
    missingSteps,
    riskItems,
    executionRequest,
    authorization,
  });
  const finalReadinessChecks = buildFinalReadinessChecks({
    preview,
    request,
    plan,
    confirmation,
    evidencePackage,
    preflight,
    executionRequest,
    authorization,
    riskItems,
  });
  const snapshotId = createScopedId(
    "export_authorization_evidence_snapshot",
    [
      context.tenant_id,
      preview?.delivery_report_preview_id ?? "missing_preview",
      request?.report_export_request_id ?? "missing_request",
      plan?.export_plan_id ?? "missing_plan",
      confirmation?.export_plan_confirmation_id ?? "missing_confirmation",
      evidencePackage?.export_audit_evidence_package_id ?? "missing_package",
      preflight?.export_execution_preflight_id ?? "missing_preflight",
      executionRequest?.export_execution_request_id ?? "missing_request",
      authorization?.export_execution_authorization_id ??
        "missing_authorization",
    ],
    [],
  );
  const record = {
    export_authorization_evidence_snapshot_id: snapshotId,
    tenant_id: context.tenant_id,
    report_preview_id: preview?.delivery_report_preview_id ?? "",
    report_export_request_id: request?.report_export_request_id ?? "",
    export_plan_id: plan?.export_plan_id ?? "",
    export_plan_confirmation_id:
      confirmation?.export_plan_confirmation_id ?? "",
    export_audit_evidence_package_id:
      evidencePackage?.export_audit_evidence_package_id ?? "",
    export_execution_preflight_id:
      preflight?.export_execution_preflight_id ?? "",
    export_execution_request_id:
      executionRequest?.export_execution_request_id ?? "",
    export_execution_authorization_id:
      authorization?.export_execution_authorization_id ?? "",
    snapshot_status: snapshotStatus,
    evidence_steps: evidenceSteps,
    missing_steps: missingSteps,
    risk_items: riskItems,
    final_readiness_checks: finalReadinessChecks,
    created_at: createdAt,
    read_model_only: true,
    final_read_only_acceptance_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    boundary_label:
      "This is the final read-only export authorization evidence snapshot. It is not a queued task, will not generate files, and will not send anything to customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantReportExportAuthorizationEvidenceSnapshot = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireSnapshotReadAccess({ context, audit });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const preview = readTenantLearningDeliveryReportPreview({
    context: authenticatedContext,
    store,
    generatedAt: normalizedCreatedAt,
    audit,
    redactionTextSamples,
  });
  const requestRows = readTenantReportExportRequests({
    context: authenticatedContext,
    store,
    audit,
  }).requests;
  const planRows = readTenantReportExportPlans({
    context: authenticatedContext,
    store,
    generatedAt: normalizedCreatedAt,
    audit,
    redactionTextSamples,
  }).plans;
  const confirmationRows = readTenantReportExportPlanConfirmations({
    context: authenticatedContext,
    store,
    planGeneratedAt: normalizedCreatedAt,
    audit,
    redactionTextSamples,
  }).confirmations;
  const evidencePackage = first(
    readTenantReportExportAuditEvidencePackages({
      context: authenticatedContext,
      store,
      createdAt: normalizedCreatedAt,
      audit,
      redactionTextSamples,
    }).evidence_packages,
  );
  const preflight = first(
    readTenantReportExportExecutionPreflights({
      context: authenticatedContext,
      store,
      createdAt: normalizedCreatedAt,
      audit,
      redactionTextSamples,
    }).preflights,
  );
  const executionRequestRows = readTenantReportExportExecutionRequests({
    context: authenticatedContext,
    store,
    preflightCreatedAt: normalizedCreatedAt,
    audit,
    redactionTextSamples,
  }).requests;
  const authorizationRows = readTenantReportExportExecutionAuthorizations({
    context: authenticatedContext,
    store,
    preflightCreatedAt: normalizedCreatedAt,
    audit,
    redactionTextSamples,
  }).authorizations;
  const plan =
    planRows.find((row) => row.export_plan_id === evidencePackage?.export_plan_id) ??
    first(planRows);
  const request =
    requestRows.find(
      (row) =>
        row.report_export_request_id === evidencePackage?.report_export_request_id,
    ) ?? first(requestRows);
  const confirmation =
    confirmationRows.find(
      (row) =>
        row.export_plan_confirmation_id ===
        evidencePackage?.export_plan_confirmation_id,
    ) ?? first(confirmationRows);
  const executionRequest =
    executionRequestRows.find(
      (row) =>
        row.export_execution_preflight_id ===
        preflight?.export_execution_preflight_id,
    ) ?? first(executionRequestRows);
  const authorization =
    authorizationRows.find(
      (row) =>
        row.export_execution_request_id ===
        executionRequest?.export_execution_request_id,
    ) ?? first(authorizationRows);
  const snapshot = buildSnapshot({
    context: authenticatedContext,
    preview,
    request,
    plan,
    confirmation,
    evidencePackage,
    preflight,
    executionRequest,
    authorization,
    createdAt: normalizedCreatedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    snapshot,
    read_model_only: true,
    final_read_only_acceptance_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
  };
};
