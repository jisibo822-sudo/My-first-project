import { readTenantLearningDeliveryReportPreview } from "./learningDeliveryReportPreview.js";
import {
  readTenantReportExportRequests,
  reportExportRequestFormats,
  reportExportRequestStatuses,
} from "./learningReportExportRequest.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const reportExportPlanStatuses = Object.freeze({
  PLAN_READY: "plan_ready",
  WAITING_FOR_APPROVAL: "waiting_for_approval",
  BLOCKED_BY_RISK: "blocked_by_risk",
  INCOMPLETE: "incomplete",
});

const forbiddenOutputFieldNames = Object.freeze([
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
  for (const fieldName of forbiddenOutputFieldNames) {
    if (Object.hasOwn(record, fieldName)) {
      throw new Error(`report export plan must not expose ${fieldName}.`);
    }
  }
};

const requireReportExportPlanReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_PLANS,
    action: "report_export_plans.read",
    resourceType: "report_export_plans",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const normalizeFormat = (requestedFormat) =>
  Object.values(reportExportRequestFormats).includes(requestedFormat)
    ? requestedFormat
    : "";

const buildCandidateFilename = ({ tenantId, previewId, requestedFormat }) => {
  const format = normalizeFormat(requestedFormat);

  if (format === "") {
    return "";
  }

  return `${tenantId}_${previewId}_${format}_candidate_name`;
};

const buildRedactionCheckSummary = (preview) => {
  const summary = preview?.redaction_summary;

  if (!summary || typeof summary !== "object") {
    return {
      status: "not_checked",
      checked_field_count: 0,
      redacted_fields: [],
      unsafe_terms_found: ["missing_redaction_summary"],
      local_deterministic_only: false,
    };
  }

  const unsafeTerms = Array.isArray(summary.unsafe_terms_found)
    ? summary.unsafe_terms_found
    : ["invalid_unsafe_terms_summary"];
  const redactedFields = Array.isArray(summary.redacted_fields)
    ? summary.redacted_fields
    : ["invalid_redacted_fields_summary"];
  const checkedFieldCount = Number.isFinite(summary.checked_field_count)
    ? summary.checked_field_count
    : 0;
  const localDeterministicOnly = summary.local_deterministic_only === true;
  const status =
    unsafeTerms.length > 0 || redactedFields.length > 0
      ? "redaction_required"
      : "clear";

  return {
    status:
      checkedFieldCount > 0 && localDeterministicOnly ? status : "abnormal",
    checked_field_count: checkedFieldCount,
    redacted_fields: redactedFields,
    unsafe_terms_found: unsafeTerms,
    local_deterministic_only: localDeterministicOnly,
  };
};

const createRiskItem = ({ risk_key, severity, detail }) => ({
  risk_key,
  severity,
  detail,
});

const getRequestRiskItems = (request) =>
  request?.risk_summary?.reasons?.map((reason) =>
    createRiskItem({
      risk_key: `request_risk:${reason}`,
      severity: "medium",
      detail: `The export request reports ${reason}; Phase 2.21 only reports it and does not repair or bypass the gate.`,
    }),
  ) ?? [];

const getApprovalRiskItems = (request) => {
  if (!request) {
    return [
      createRiskItem({
        risk_key: "missing_report_export_request",
        severity: "high",
        detail:
          "No report export request is visible for the current tenant; no execution plan can be prepared.",
      }),
    ];
  }

  if (
    request.request_status !==
    reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT
  ) {
    return [];
  }

  const risks = [];

  if (request.approval_decision !== "approve") {
    risks.push(
      createRiskItem({
        risk_key: "missing_approval_decision",
        severity: "high",
        detail:
          "The request has an approved-for-later status but no approve decision record.",
      }),
    );
  }

  if (request.approved_by === "") {
    risks.push(
      createRiskItem({
        risk_key: "missing_approver",
        severity: "high",
        detail:
          "The request has an approved-for-later status but no approver identity.",
      }),
    );
  }

  if (request.risk_acknowledged !== true) {
    risks.push(
      createRiskItem({
        risk_key: "risk_not_acknowledged",
        severity: "high",
        detail:
          "Risk acknowledgement is missing, so the plan cannot become ready.",
      }),
    );
  }

  return risks;
};

const getPreviewRiskItems = ({ request, preview }) => {
  if (!request) {
    return [];
  }

  if (!preview) {
    return [
      createRiskItem({
        risk_key: "missing_delivery_report_preview",
        severity: "high",
        detail:
          "The source delivery report preview is not visible for the current tenant.",
      }),
    ];
  }

  if (
    preview.delivery_report_preview_id !== request.delivery_report_preview_id
  ) {
    return [
      createRiskItem({
        risk_key: "source_preview_mismatch",
        severity: "high",
        detail:
          "The visible delivery report preview does not match the report export request source.",
      }),
    ];
  }

  return [];
};

const getRedactionRiskItems = (redactionCheckSummary) => {
  if (redactionCheckSummary.status === "clear") {
    return [];
  }

  return [
    createRiskItem({
      risk_key: `redaction_check:${redactionCheckSummary.status}`,
      severity:
        redactionCheckSummary.status === "redaction_required"
          ? "high"
          : "medium",
      detail:
        "The redaction summary requires staff review before any future export phase; Phase 2.21 does not generate a file.",
    }),
  ];
};

const mapPlanStatus = ({ request, preview, redactionCheckSummary, riskItems }) => {
  if (!request || !preview) {
    return reportExportPlanStatuses.INCOMPLETE;
  }

  if (
    request.request_status === reportExportRequestStatuses.PENDING_APPROVAL
  ) {
    return reportExportPlanStatuses.WAITING_FOR_APPROVAL;
  }

  if (
    [
      reportExportRequestStatuses.REJECTED,
      reportExportRequestStatuses.BLOCKED_BY_RISK,
    ].includes(request.request_status)
  ) {
    return reportExportPlanStatuses.BLOCKED_BY_RISK;
  }

  if (
    request.request_status !==
    reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT
  ) {
    return reportExportPlanStatuses.INCOMPLETE;
  }

  if (redactionCheckSummary.status !== "clear") {
    return reportExportPlanStatuses.BLOCKED_BY_RISK;
  }

  const hasHighRisk = riskItems.some((risk) => risk.severity === "high");

  return hasHighRisk
    ? reportExportPlanStatuses.INCOMPLETE
    : reportExportPlanStatuses.PLAN_READY;
};

const buildArtifactManifestPreview = ({
  request,
  preview,
  plannedFilename,
  redactionCheckSummary,
  riskItems,
  planStatus,
}) => {
  const notGeneratedReason =
    planStatus === reportExportPlanStatuses.PLAN_READY
      ? "manifest_preview_only_no_report_file_generated"
      : riskItems.map((risk) => risk.risk_key).join(", ") ||
        "plan_not_ready";

  return [
    {
      artifact_type: "delivery_report_candidate",
      candidate_name: plannedFilename,
      source_report_preview_id: preview?.delivery_report_preview_id ?? "",
      redaction_required: redactionCheckSummary.status !== "clear",
      would_include_sections:
        preview?.report_sections?.map((section) => section.key) ?? [],
      not_generated_reason: notGeneratedReason,
      manifest_preview_only: true,
      source_request_status: request?.request_status ?? "missing_request",
    },
  ];
};

const buildIncompletePlanForMissingRequest = ({
  context,
  preview,
  generatedAt,
}) => {
  const redactionCheckSummary = buildRedactionCheckSummary(preview);
  const riskItems = [
    ...getApprovalRiskItems(null),
    ...getRedactionRiskItems(redactionCheckSummary),
  ];
  const planId = createScopedId(
    "report_export_plan",
    [context.tenant_id, "missing_request"],
    [],
  );
  const plan = {
    export_plan_id: planId,
    tenant_id: context.tenant_id,
    report_export_request_id: "",
    delivery_report_preview_id: preview?.delivery_report_preview_id ?? "",
    plan_status: reportExportPlanStatuses.INCOMPLETE,
    planned_format: "",
    planned_filename: "",
    artifact_manifest_preview: buildArtifactManifestPreview({
      request: null,
      preview,
      plannedFilename: "",
      redactionCheckSummary,
      riskItems,
      planStatus: reportExportPlanStatuses.INCOMPLETE,
    }),
    redaction_check_summary: redactionCheckSummary,
    risk_items: riskItems,
    generated_at: generatedAt,
    read_model_only: true,
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(plan);

  return plan;
};

const buildPlanFromRequest = ({ context, request, preview, generatedAt }) => {
  const plannedFormat = normalizeFormat(request.requested_format);
  const plannedFilename = buildCandidateFilename({
    tenantId: context.tenant_id,
    previewId: request.delivery_report_preview_id,
    requestedFormat: plannedFormat,
  });
  const redactionCheckSummary = buildRedactionCheckSummary(preview);
  const riskItems = [
    ...getRequestRiskItems(request),
    ...getApprovalRiskItems(request),
    ...getPreviewRiskItems({ request, preview }),
    ...getRedactionRiskItems(redactionCheckSummary),
  ];
  const planStatus = mapPlanStatus({
    request,
    preview,
    redactionCheckSummary,
    riskItems,
  });
  const planId = createScopedId(
    "report_export_plan",
    [context.tenant_id, request.report_export_request_id],
    [],
  );
  const plan = {
    export_plan_id: planId,
    tenant_id: context.tenant_id,
    report_export_request_id: request.report_export_request_id,
    delivery_report_preview_id: request.delivery_report_preview_id,
    plan_status: planStatus,
    planned_format: plannedFormat,
    planned_filename: plannedFilename,
    artifact_manifest_preview: buildArtifactManifestPreview({
      request,
      preview,
      plannedFilename,
      redactionCheckSummary,
      riskItems,
      planStatus,
    }),
    redaction_check_summary: redactionCheckSummary,
    risk_items: riskItems,
    generated_at: generatedAt,
    read_model_only: true,
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(plan);

  return plan;
};

const sortPlans = (left, right) =>
  right.generated_at.localeCompare(left.generated_at) ||
  left.export_plan_id.localeCompare(right.export_plan_id);

export const readTenantReportExportPlans = ({
  context,
  store,
  generatedAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireReportExportPlanReadAccess({
    context,
    audit,
  });
  const normalizedGeneratedAt = requireString(generatedAt, "generatedAt");
  const requestRows = readTenantReportExportRequests({
    context: authenticatedContext,
    store,
    audit,
  }).requests;
  const preview = readTenantLearningDeliveryReportPreview({
    context: authenticatedContext,
    store,
    generatedAt: normalizedGeneratedAt,
    audit,
    redactionTextSamples,
  });
  const plans =
    requestRows.length === 0
      ? [
          buildIncompletePlanForMissingRequest({
            context: authenticatedContext,
            preview,
            generatedAt: normalizedGeneratedAt,
          }),
        ]
      : requestRows.map((request) =>
          buildPlanFromRequest({
            context: authenticatedContext,
            request,
            preview:
              preview.delivery_report_preview_id ===
              request.delivery_report_preview_id
                ? preview
                : null,
            generatedAt: normalizedGeneratedAt,
          }),
        );

  return {
    tenant_id: authenticatedContext.tenant_id,
    plans: plans.sort(sortPlans),
    read_model_only: true,
    manifest_preview_only: true,
  };
};
