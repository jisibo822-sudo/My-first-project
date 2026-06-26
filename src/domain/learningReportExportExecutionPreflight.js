import {
  readTenantReportExportAuditEvidencePackages,
  reportExportAuditEvidencePackageStatuses,
} from "./learningReportExportAuditEvidencePackage.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const reportExportExecutionPreflightStatuses = Object.freeze({
  READY_FOR_FUTURE_EXECUTION: "preflight_ready_for_future_execution",
  WAITING_FOR_PRE_EXECUTION_REVIEW: "waiting_for_pre_execution_review",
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
]);

const sideEffectFlags = Object.freeze({
  real_file_created: false,
  disk_report_written: false,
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
          `report export execution preflight must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requirePreflightReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_EXECUTION_PREFLIGHTS,
    action: "report_export_execution_preflights.read",
    resourceType: "report_export_execution_preflights",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const createCheckedStep = ({
  step_key,
  check_status,
  source_status,
  reference_id,
  detail,
  can_trigger_execution = false,
}) => ({
  step_key,
  check_status,
  source_status,
  reference_id,
  detail,
  can_trigger_execution,
});

const createReason = ({ reason_key, severity, detail, source_step }) => ({
  reason_key,
  severity,
  detail,
  source_step,
});

const checkedStatusForEvidenceStep = (step) => {
  if (step.status === "missing") {
    return "missing";
  }

  if (step.step_key === "export_plan_confirmation") {
    return step.execution_lock?.locked === true ? "ready" : "needs_review";
  }

  return "checked";
};

const buildEvidenceCheckedSteps = (evidencePackage) =>
  evidencePackage.evidence_steps.map((step) =>
    createCheckedStep({
      step_key: step.step_key,
      check_status: checkedStatusForEvidenceStep(step),
      source_status: step.status,
      reference_id: step.reference_id,
      detail: step.reason,
    }),
  );

const buildChecklistCheckedSteps = (evidencePackage) =>
  evidencePackage.pre_execution_checklist.map((item) =>
    createCheckedStep({
      step_key: item.check_key,
      check_status: item.check_status,
      source_status: item.check_status,
      reference_id: evidencePackage.export_audit_evidence_package_id,
      detail: item.detail,
      can_trigger_execution: item.can_trigger_execution === true,
    }),
  );

const buildCheckedSteps = (evidencePackage) => [
  createCheckedStep({
    step_key: "export_audit_evidence_package",
    check_status: evidencePackage.package_status,
    source_status: evidencePackage.package_status,
    reference_id: evidencePackage.export_audit_evidence_package_id,
    detail:
      "Source export audit evidence package was read for deterministic preflight only.",
  }),
  ...buildEvidenceCheckedSteps(evidencePackage),
  ...buildChecklistCheckedSteps(evidencePackage),
];

const failureReasonsFromMissingSteps = (evidencePackage) =>
  evidencePackage.missing_steps.map((step) =>
    createReason({
      reason_key: `missing_${step}`,
      severity: step === "export_plan_confirmation" ? "medium" : "high",
      detail:
        "Required export audit evidence is missing; preflight reports the gap without creating replacement records.",
      source_step: step,
    }),
  );

const failureReasonsFromChecklist = (evidencePackage) =>
  evidencePackage.pre_execution_checklist
    .filter((item) => ["missing", "blocked"].includes(item.check_status))
    .map((item) =>
      createReason({
        reason_key: `checklist_${item.check_key}_${item.check_status}`,
        severity: item.check_status === "blocked" ? "high" : "medium",
        detail: item.detail,
        source_step: item.check_key,
      }),
    );

const buildFailureReasons = (evidencePackage) => [
  ...failureReasonsFromMissingSteps(evidencePackage),
  ...evidencePackage.risk_items.map((risk) =>
    createReason({
      reason_key: risk.risk_key,
      severity: risk.severity,
      detail: risk.detail,
      source_step: risk.source_step,
    }),
  ),
  ...failureReasonsFromChecklist(evidencePackage),
];

const buildManualActionsRequired = (evidencePackage) =>
  evidencePackage.pre_execution_checklist
    .filter((item) => item.check_status !== "ready")
    .map((item) => ({
      action_key: item.check_key,
      action_status: item.check_status,
      detail: item.detail,
      can_trigger_execution: false,
    }));

const buildBlockingRiskItems = (evidencePackage, checkedSteps) => {
  const blockingRisks = evidencePackage.risk_items.filter(
    (risk) => risk.severity === "high",
  );
  const confirmationStep = checkedSteps.find(
    (step) => step.step_key === "export_plan_confirmation",
  );

  if (
    confirmationStep &&
    confirmationStep.reference_id !== "" &&
    confirmationStep.check_status !== "ready"
  ) {
    blockingRisks.push({
      risk_key: "execution_lock_not_satisfied",
      severity: "high",
      detail:
        "The final confirmation evidence is visible but the execution lock is not satisfied for future recheck.",
      source_step: "export_plan_confirmation",
    });
  }

  return blockingRisks;
};

const mapPreflightStatus = ({
  evidencePackage,
  blockingRiskItems,
  failureReasons,
}) => {
  if (
    evidencePackage.package_status ===
    reportExportAuditEvidencePackageStatuses.INCOMPLETE_EVIDENCE
  ) {
    return reportExportExecutionPreflightStatuses.INCOMPLETE_EVIDENCE;
  }

  if (
    evidencePackage.package_status ===
      reportExportAuditEvidencePackageStatuses.BLOCKED_BY_RISK ||
    blockingRiskItems.length > 0
  ) {
    return reportExportExecutionPreflightStatuses.BLOCKED_BY_RISK;
  }

  if (
    evidencePackage.package_status ===
      reportExportAuditEvidencePackageStatuses.WAITING_FOR_CONFIRMATION ||
    failureReasons.length > 0
  ) {
    return reportExportExecutionPreflightStatuses.WAITING_FOR_PRE_EXECUTION_REVIEW;
  }

  return reportExportExecutionPreflightStatuses.READY_FOR_FUTURE_EXECUTION;
};

const buildPreflight = ({ context, evidencePackage, createdAt }) => {
  const checkedSteps = buildCheckedSteps(evidencePackage);
  const failureReasons = buildFailureReasons(evidencePackage);
  const blockingRiskItems = buildBlockingRiskItems(
    evidencePackage,
    checkedSteps,
  );
  const preflightStatus = mapPreflightStatus({
    evidencePackage,
    blockingRiskItems,
    failureReasons,
  });
  const preflightId = createScopedId(
    "export_execution_preflight",
    [
      context.tenant_id,
      evidencePackage.export_audit_evidence_package_id,
      preflightStatus,
    ],
    [],
  );
  const record = {
    export_execution_preflight_id: preflightId,
    tenant_id: context.tenant_id,
    export_audit_evidence_package_id:
      evidencePackage.export_audit_evidence_package_id,
    preflight_status: preflightStatus,
    checked_steps: checkedSteps,
    failure_reasons: failureReasons,
    manual_actions_required: buildManualActionsRequired(evidencePackage),
    blocking_risk_items: blockingRiskItems,
    created_at: createdAt,
    read_model_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    boundary_label:
      "This is a future export preflight and failure-reason view, not a generated file, and it will not be sent to customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantReportExportExecutionPreflights = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requirePreflightReadAccess({ context, audit });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const evidencePackages = readTenantReportExportAuditEvidencePackages({
    context: authenticatedContext,
    store,
    createdAt: normalizedCreatedAt,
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
    executable_now: false,
    preflight_only: true,
  };
};
