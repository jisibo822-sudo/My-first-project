import {
  learningDeliveryReportPreviewStatuses,
  readTenantLearningDeliveryReportPreview,
} from "./learningDeliveryReportPreview.js";
import {
  reportExportPlanConfirmationDecisions,
  readTenantReportExportPlanConfirmations,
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

export const reportExportAuditEvidencePackageStatuses = Object.freeze({
  READY_FOR_PRE_EXECUTION_REVIEW: "ready_for_pre_execution_review",
  WAITING_FOR_CONFIRMATION: "waiting_for_confirmation",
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
          `report export audit evidence package must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireAuditEvidencePackageReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES,
    action: "report_export_audit_evidence_packages.read",
    resourceType: "report_export_audit_evidence_packages",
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

const createChecklistItem = ({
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

const findConfirmationForPlan = ({ confirmations, plan }) =>
  confirmations.find(
    (confirmation) => confirmation.export_plan_id === plan?.export_plan_id,
  ) ?? null;

const findRequestForPlan = ({ requests, plan }) =>
  requests.find(
    (request) =>
      request.report_export_request_id === plan?.report_export_request_id,
  ) ?? null;

const selectPrimaryPlan = (plans) =>
  plans.find((plan) => plan.report_export_request_id !== "") ?? plans[0] ?? null;

const buildEvidenceStep = ({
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

const summarizePreviewReason = (preview) =>
  preview.report_status === learningDeliveryReportPreviewStatuses.PREVIEW_READY
    ? "Delivery report preview is visible and ready for review."
    : "Delivery report preview is missing ready evidence or reports risk.";

const buildEvidenceSteps = ({ preview, request, plan, confirmation }) => [
  buildEvidenceStep({
    step_key: "delivery_report_preview",
    status: preview?.report_status ?? "missing",
    actor: "system_read_model",
    reason: preview ? summarizePreviewReason(preview) : "No preview is visible.",
    reference_id: preview?.delivery_report_preview_id ?? "",
  }),
  buildEvidenceStep({
    step_key: "report_export_request",
    status: request?.request_status ?? "missing",
    actor: request?.requested_by ?? "",
    reason:
      request?.request_reason ||
      request?.risk_summary?.label ||
      "No export request is visible.",
    reference_id: request?.report_export_request_id ?? "",
    risk_acknowledged: request?.risk_acknowledged === true,
  }),
  buildEvidenceStep({
    step_key: "export_plan",
    status: plan?.plan_status ?? "missing",
    actor: "system_read_model",
    reason:
      plan?.risk_items?.map((risk) => risk.risk_key).join(", ") ||
      "Export plan read model is visible.",
    reference_id: plan?.export_plan_id ?? "",
  }),
  buildEvidenceStep({
    step_key: "export_plan_confirmation",
    status: confirmation?.decision ?? "missing",
    actor: confirmation?.decided_by ?? "",
    reason:
      confirmation?.decision_reason ||
      "Final confirmation gate has not been recorded.",
    reference_id: confirmation?.export_plan_confirmation_id ?? "",
    risk_acknowledged: confirmation?.risk_acknowledged === true,
    execution_lock: confirmation?.execution_lock ?? null,
  }),
];

const buildMissingSteps = ({ preview, request, plan, confirmation }) => {
  const missingSteps = [];

  if (
    !preview ||
    preview.report_status === learningDeliveryReportPreviewStatuses.INCOMPLETE
  ) {
    missingSteps.push("delivery_report_preview");
  }

  if (!request) {
    missingSteps.push("report_export_request");
  }

  if (!plan || plan.report_export_request_id === "") {
    missingSteps.push("export_plan");
  }

  if (!confirmation) {
    missingSteps.push("export_plan_confirmation");
  }

  return missingSteps;
};

const buildRiskItems = ({ preview, request, plan, confirmation }) => {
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
          "The delivery report preview is not ready; staff must review evidence before any future export phase.",
        source_step: "delivery_report_preview",
      }),
    );
  }

  if (!request) {
    risks.push(
      createRiskItem({
        risk_key: "missing_report_export_request",
        severity: "medium",
        detail:
          "No report export request is visible; this read model reports the gap without creating one.",
        source_step: "report_export_request",
      }),
    );
  } else {
    if (
      [
        reportExportRequestStatuses.REJECTED,
        reportExportRequestStatuses.BLOCKED_BY_RISK,
      ].includes(request.request_status)
    ) {
      risks.push(
        createRiskItem({
          risk_key: `report_export_request:${request.request_status}`,
          severity: "high",
          detail:
            "The report export request is rejected or blocked and cannot move toward future execution.",
          source_step: "report_export_request",
        }),
      );
    }

    if (
      request.request_status ===
      reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT &&
      request.risk_acknowledged !== true
    ) {
      risks.push(
        createRiskItem({
          risk_key: "request_risk_not_acknowledged",
          severity: "high",
          detail:
            "The approved-for-later export request is missing risk acknowledgement.",
          source_step: "report_export_request",
        }),
      );
    }
  }

  for (const risk of plan?.risk_items ?? []) {
    risks.push(
      createRiskItem({
        risk_key: risk.risk_key,
        severity: risk.severity,
        detail: risk.detail,
        source_step: "export_plan",
      }),
    );
  }

  if (
    plan &&
    [
      reportExportPlanStatuses.BLOCKED_BY_RISK,
      reportExportPlanStatuses.INCOMPLETE,
      reportExportPlanStatuses.WAITING_FOR_APPROVAL,
    ].includes(plan.plan_status)
  ) {
    risks.push(
      createRiskItem({
        risk_key: `export_plan:${plan.plan_status}`,
        severity:
          plan.plan_status === reportExportPlanStatuses.BLOCKED_BY_RISK
            ? "high"
            : "medium",
        detail:
          "The export plan is not ready; the package can only report the plan state.",
        source_step: "export_plan",
      }),
    );
  }

  if (confirmation) {
    if (
      [
        reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
        reportExportPlanConfirmationDecisions.BLOCK_GENERATION,
      ].includes(confirmation.decision)
    ) {
      risks.push(
        createRiskItem({
          risk_key: `export_plan_confirmation:${confirmation.decision}`,
          severity: "high",
          detail:
            "The final gate decision cancelled or blocked future report generation review.",
          source_step: "export_plan_confirmation",
        }),
      );
    }

    if (confirmation.risk_acknowledged !== true) {
      risks.push(
        createRiskItem({
          risk_key: "confirmation_risk_not_acknowledged",
          severity: "high",
          detail:
            "The final gate record is missing risk acknowledgement.",
          source_step: "export_plan_confirmation",
        }),
      );
    }
  }

  return risks;
};

const statusForBoolean = (ready, missingStatus = "needs_review") =>
  ready ? "ready" : missingStatus;

const buildPreExecutionChecklist = ({
  preview,
  request,
  plan,
  confirmation,
  riskItems,
}) => {
  const hasHighRisk = riskItems.some((risk) => risk.severity === "high");
  const manifestReady =
    Array.isArray(plan?.artifact_manifest_preview) &&
    plan.artifact_manifest_preview.length > 0 &&
    plan.artifact_manifest_preview.every(
      (item) => item.manifest_preview_only === true,
    );
  const redactionStatus = plan?.redaction_check_summary?.status ?? "missing";

  return [
    createChecklistItem({
      check_key: "tenant_permission_scope",
      label: "Tenant and permission scope",
      check_status: "ready",
      detail:
        "The package was built after authenticated tenant and read-permission checks.",
    }),
    createChecklistItem({
      check_key: "delivery_report_preview_review",
      label: "Delivery report preview review",
      check_status: statusForBoolean(
        preview?.report_status ===
          learningDeliveryReportPreviewStatuses.PREVIEW_READY,
        preview ? "needs_review" : "missing",
      ),
      detail:
        "Staff must verify the report preview, redaction summary, and handoff summary before any future export phase.",
    }),
    createChecklistItem({
      check_key: "export_request_approval",
      label: "Export request approval gate",
      check_status: statusForBoolean(
        request?.request_status ===
          reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT &&
          request?.approval_decision === "approve" &&
          request?.risk_acknowledged === true,
        request ? "needs_review" : "missing",
      ),
      detail:
        "A human approval gate must be visible and risk-acknowledged; approval still does not create a file.",
    }),
    createChecklistItem({
      check_key: "artifact_manifest_preview_review",
      label: "Artifact manifest preview review",
      check_status: statusForBoolean(manifestReady, plan ? "needs_review" : "missing"),
      detail:
        "Manifest preview must be reviewed as candidate metadata only; it is not a real file manifest.",
    }),
    createChecklistItem({
      check_key: "redaction_review",
      label: "Redaction review",
      check_status:
        redactionStatus === "clear"
          ? "ready"
          : redactionStatus === "missing"
            ? "missing"
            : "blocked",
      detail:
        "Redaction must remain clear before any future report generation attempt.",
    }),
    createChecklistItem({
      check_key: "risk_acknowledgement",
      label: "Risk acknowledgement",
      check_status:
        hasHighRisk
          ? "blocked"
          : statusForBoolean(
              request?.risk_acknowledged === true &&
                confirmation?.risk_acknowledged === true,
              "needs_review",
            ),
      detail:
        "Request and final gate risk acknowledgements must be checked again before future execution.",
    }),
    createChecklistItem({
      check_key: "final_confirmation_gate",
      label: "Final confirmation gate",
      check_status: statusForBoolean(
        confirmation?.decision ===
          reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
        confirmation ? "blocked" : "missing",
      ),
      detail:
        "Final confirmation is an audit gate only and cannot start report generation.",
    }),
    createChecklistItem({
      check_key: "customer_delivery_method_review",
      label: "Customer delivery method review",
      check_status: "needs_review",
      detail:
        "Future staff must choose and approve a customer handoff method; this phase sends nothing.",
    }),
    createChecklistItem({
      check_key: "future_execution_recheck",
      label: "Future execution chain recheck",
      check_status: "needs_review",
      detail:
        "Any later real export phase must re-check tenant, preview, request, plan, manifest, redaction, confirmation, and risk.",
    }),
  ];
};

const mapPackageStatus = ({ missingSteps, riskItems, request, plan, confirmation }) => {
  const missingWithoutConfirmation = missingSteps.filter(
    (step) => step !== "export_plan_confirmation",
  );

  if (missingWithoutConfirmation.length > 0) {
    return reportExportAuditEvidencePackageStatuses.INCOMPLETE_EVIDENCE;
  }

  if (riskItems.some((risk) => risk.severity === "high")) {
    return reportExportAuditEvidencePackageStatuses.BLOCKED_BY_RISK;
  }

  if (
    !confirmation ||
    request?.request_status === reportExportRequestStatuses.PENDING_APPROVAL ||
    plan?.plan_status === reportExportPlanStatuses.WAITING_FOR_APPROVAL
  ) {
    return reportExportAuditEvidencePackageStatuses.WAITING_FOR_CONFIRMATION;
  }

  return reportExportAuditEvidencePackageStatuses.READY_FOR_PRE_EXECUTION_REVIEW;
};

const buildPackage = ({
  context,
  preview,
  request,
  plan,
  confirmation,
  createdAt,
}) => {
  const missingSteps = buildMissingSteps({ preview, request, plan, confirmation });
  const riskItems = buildRiskItems({ preview, request, plan, confirmation });
  const evidenceSteps = buildEvidenceSteps({ preview, request, plan, confirmation });
  const preExecutionChecklist = buildPreExecutionChecklist({
    preview,
    request,
    plan,
    confirmation,
    riskItems,
  });
  const packageStatus = mapPackageStatus({
    missingSteps,
    riskItems,
    request,
    plan,
    confirmation,
  });
  const packageId = createScopedId(
    "export_audit_evidence_package",
    [
      context.tenant_id,
      preview?.delivery_report_preview_id ?? "missing_preview",
      request?.report_export_request_id ?? "missing_request",
      plan?.export_plan_id ?? "missing_plan",
      confirmation?.export_plan_confirmation_id ?? "missing_confirmation",
    ],
    [],
  );
  const record = {
    export_audit_evidence_package_id: packageId,
    tenant_id: context.tenant_id,
    report_preview_id: preview?.delivery_report_preview_id ?? "",
    report_export_request_id: request?.report_export_request_id ?? "",
    export_plan_id: plan?.export_plan_id ?? "",
    export_plan_confirmation_id:
      confirmation?.export_plan_confirmation_id ?? "",
    package_status: packageStatus,
    evidence_steps: evidenceSteps,
    missing_steps: missingSteps,
    risk_items: riskItems,
    pre_execution_checklist: preExecutionChecklist,
    created_at: createdAt,
    read_model_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    boundary_label:
      "This is a pre-execution review package, not a generated report file, and it will not be sent to customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantReportExportAuditEvidencePackages = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuditEvidencePackageReadAccess({
    context,
    audit,
  });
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
  const primaryPlan = selectPrimaryPlan(planRows);
  const primaryRequest =
    findRequestForPlan({ requests: requestRows, plan: primaryPlan }) ??
    requestRows[0] ??
    null;
  const primaryConfirmation = findConfirmationForPlan({
    confirmations: confirmationRows,
    plan: primaryPlan,
  });
  const evidencePackage = buildPackage({
    context: authenticatedContext,
    preview,
    request: primaryRequest,
    plan: primaryPlan,
    confirmation: primaryConfirmation,
    createdAt: normalizedCreatedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    evidence_packages: [evidencePackage],
    read_model_only: true,
    executable_now: false,
    pre_execution_review_only: true,
  };
};
