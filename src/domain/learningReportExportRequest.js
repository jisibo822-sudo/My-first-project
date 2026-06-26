import {
  learningDeliveryReportPreviewStatuses,
  readTenantLearningDeliveryReportPreview,
} from "./learningDeliveryReportPreview.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const reportExportRequestStatuses = Object.freeze({
  PENDING_APPROVAL: "pending_approval",
  APPROVED_FOR_LATER_EXPORT: "approved_for_later_export",
  REJECTED: "rejected",
  BLOCKED_BY_RISK: "blocked_by_risk",
});

export const reportExportRequestFormats = Object.freeze({
  PDF_CANDIDATE: "pdf_candidate",
  DOCX_CANDIDATE: "docx_candidate",
  HTML_CANDIDATE: "html_candidate",
});

export const reportExportApprovalDecisions = Object.freeze({
  APPROVE: "approve",
  REJECT: "reject",
  BLOCK: "block",
});

const decisionStatusMap = Object.freeze({
  [reportExportApprovalDecisions.APPROVE]:
    reportExportRequestStatuses.APPROVED_FOR_LATER_EXPORT,
  [reportExportApprovalDecisions.REJECT]: reportExportRequestStatuses.REJECTED,
  [reportExportApprovalDecisions.BLOCK]:
    reportExportRequestStatuses.BLOCKED_BY_RISK,
});

const forbiddenEffectiveFieldNames = Object.freeze([
  "exported_at",
  "downloaded_at",
  "sent_at",
  "delivered_at",
  "synced_at",
  "live_at",
  "applied_at",
]);

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const sortByUpdatedAtDesc = (left, right) =>
  right.updated_at.localeCompare(left.updated_at);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const normalizeOptionalString = (value) =>
  typeof value === "string" ? value.trim() : "";

const requireRequestedFormat = (requestedFormat) => {
  const normalizedFormat = requireString(requestedFormat, "requestedFormat");

  if (!Object.values(reportExportRequestFormats).includes(normalizedFormat)) {
    throw new Error("requested format is not supported.");
  }

  return normalizedFormat;
};

const requireApprovalDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (!Object.values(reportExportApprovalDecisions).includes(normalizedDecision)) {
    throw new Error("report export approval decision is not supported.");
  }

  return normalizedDecision;
};

const assertNoEffectiveFields = (record) => {
  for (const fieldName of forbiddenEffectiveFieldNames) {
    if (Object.hasOwn(record, fieldName)) {
      throw new Error(`report export request must not expose ${fieldName}.`);
    }
  }
};

const buildRiskReasons = (preview) => {
  if (
    preview.report_status ===
    learningDeliveryReportPreviewStatuses.PREVIEW_READY
  ) {
    return [];
  }

  return [
    `report_status:${preview.report_status}`,
    ...preview.report_sections
      .filter((section) =>
        [
          learningDeliveryReportPreviewStatuses.NEEDS_MORE_EVIDENCE,
          learningDeliveryReportPreviewStatuses.BLOCKED_BY_RISK,
          learningDeliveryReportPreviewStatuses.INCOMPLETE,
        ].includes(section.status),
      )
      .map((section) => section.key),
  ];
};

const mapInitialRequestStatus = (preview) =>
  preview.report_status ===
  learningDeliveryReportPreviewStatuses.BLOCKED_BY_RISK
    ? reportExportRequestStatuses.BLOCKED_BY_RISK
    : reportExportRequestStatuses.PENDING_APPROVAL;

const buildRequestBoundaryLabel = (requestStatus) =>
  requestStatus === reportExportRequestStatuses.BLOCKED_BY_RISK
    ? "Report export request is blocked by preview risk. No file, customer delivery, platform sync, or learning application is created."
    : "Report export request waits for human approval. Approval only permits a future export phase and does not create files or customer delivery.";

const buildReportExportRequest = ({
  context,
  preview,
  requestedFormat,
  requestReason,
  requests,
  createdAt,
}) => {
  const requestId = createScopedId(
    "report_export_request",
    [context.tenant_id, preview.delivery_report_preview_id],
    requests,
  );
  const requestStatus = mapInitialRequestStatus(preview);
  const riskReasons = buildRiskReasons(preview);
  const request = {
    id: requestId,
    report_export_request_id: requestId,
    tenant_id: context.tenant_id,
    delivery_report_preview_id: preview.delivery_report_preview_id,
    requested_by: context.user_id,
    request_status: requestStatus,
    requested_format: requestedFormat,
    request_reason: requestReason,
    approval_required: true,
    approval_decision: "",
    approved_by: "",
    approval_reason: "",
    risk_acknowledged: false,
    source_report_status: preview.report_status,
    risk_summary: {
      required: riskReasons.length > 0,
      reasons: riskReasons,
      label:
        riskReasons.length > 0
          ? "Report preview needs more evidence, is incomplete, or is blocked; approval cannot bypass the gate."
          : "Report preview is ready, but human approval is still required before any future export phase.",
    },
    gate_boundary_label: buildRequestBoundaryLabel(requestStatus),
    real_file_created: false,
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
    created_at: createdAt,
    updated_at: createdAt,
  };

  assertNoEffectiveFields(request);

  return request;
};

const requireReportExportRequestReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_REQUESTS,
    action: "report_export_requests.read",
    resourceType: "report_export_requests",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "report_export_requests"),
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_REQUESTS,
    resourceType: "report_export_requests",
  });
};

const readCurrentTenantPreview = ({
  context,
  store,
  generatedAt,
  audit,
}) =>
  readTenantLearningDeliveryReportPreview({
    context,
    store,
    generatedAt,
    audit,
  });

const findExistingRequest = ({ requests, tenantId, deliveryReportPreviewId }) =>
  requests.find(
    (request) =>
      request.tenant_id === tenantId &&
      request.delivery_report_preview_id === deliveryReportPreviewId,
  );

const requireVisibleRequest = ({ context, store, requestId, audit }) => {
  const visibleRequests = selectTenantRecords({
    records: recordsFor(store, "report_export_requests"),
    context,
    permission: permissions.READ_REPORT_EXPORT_REQUESTS,
    resourceType: "report_export_requests",
    audit,
  });
  const request = visibleRequests.find((record) => record.id === requestId);

  if (!request) {
    throw new Error("report export request was not found for the current tenant.");
  }

  return request;
};

const requireDecisionFields = ({
  request,
  decision,
  approvalReason,
  riskAcknowledged,
}) => {
  if (request.request_status !== reportExportRequestStatuses.PENDING_APPROVAL) {
    throw new Error("only pending report export requests can be approved.");
  }

  if (
    decision === reportExportApprovalDecisions.APPROVE &&
    request.source_report_status !==
      learningDeliveryReportPreviewStatuses.PREVIEW_READY
  ) {
    throw new Error("only preview-ready report requests can be approved.");
  }

  if (
    decision === reportExportApprovalDecisions.APPROVE &&
    riskAcknowledged !== true
  ) {
    throw new Error("risk acknowledgement is required before approval.");
  }

  if (
    [
      reportExportApprovalDecisions.REJECT,
      reportExportApprovalDecisions.BLOCK,
    ].includes(decision) &&
    approvalReason === ""
  ) {
    throw new Error("approvalReason is required for reject or block decisions.");
  }
};

export const createReportExportRequest = ({
  context,
  store,
  deliveryReportPreviewId,
  requestedFormat,
  requestReason = "",
  createdAt = new Date().toISOString(),
  previewGeneratedAt = createdAt,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedPreviewId = requireString(
    deliveryReportPreviewId,
    "deliveryReportPreviewId",
  );
  const normalizedFormat = requireRequestedFormat(requestedFormat);
  const normalizedReason = normalizeOptionalString(requestReason);
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPORT_EXPORT_REQUESTS,
    action: "report_export_requests.create",
    resourceType: "report_export_requests",
    resourceId: "system_operation",
    audit,
  });

  const preview = readCurrentTenantPreview({
    context: authenticatedContext,
    store,
    generatedAt: previewGeneratedAt,
    audit,
  });

  if (preview.delivery_report_preview_id !== normalizedPreviewId) {
    throw new Error("delivery report preview was not found for the current tenant.");
  }

  const requests = recordsFor(store, "report_export_requests");
  const existingRequest = findExistingRequest({
    requests,
    tenantId: authenticatedContext.tenant_id,
    deliveryReportPreviewId: normalizedPreviewId,
  });

  if (existingRequest) {
    return {
      tenant_id: authenticatedContext.tenant_id,
      created: false,
      request: existingRequest,
      approval_gate_only: true,
    };
  }

  const request = buildReportExportRequest({
    context: authenticatedContext,
    preview,
    requestedFormat: normalizedFormat,
    requestReason: normalizedReason,
    requests,
    createdAt: normalizedCreatedAt,
  });

  requests.push(request);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "report_export_requests.created",
    resource_type: "report_export_requests",
    resource_id: request.id,
    detail: {
      delivery_report_preview_id: preview.delivery_report_preview_id,
      request_status: request.request_status,
      requested_format: request.requested_format,
      approval_required: true,
      approval_gate_only: true,
      real_file_created: false,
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
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    created: true,
    request,
    approval_gate_only: true,
  };
};

export const recordReportExportApprovalDecision = ({
  context,
  store,
  reportExportRequestId,
  decision,
  approvalReason = "",
  riskAcknowledged = false,
  decidedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedRequestId = requireString(
    reportExportRequestId,
    "reportExportRequestId",
  );
  const normalizedDecision = requireApprovalDecision(decision);
  const normalizedReason = normalizeOptionalString(approvalReason);
  const normalizedDecidedAt = requireString(decidedAt, "decidedAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPORT_EXPORT_REQUESTS,
    action: "report_export_requests.approval_record",
    resourceType: "report_export_requests",
    resourceId: normalizedRequestId,
    audit,
  });

  const request = requireVisibleRequest({
    context: authenticatedContext,
    store,
    requestId: normalizedRequestId,
    audit,
  });

  requireDecisionFields({
    request,
    decision: normalizedDecision,
    approvalReason: normalizedReason,
    riskAcknowledged,
  });

  request.request_status = decisionStatusMap[normalizedDecision];
  request.approval_decision = normalizedDecision;
  request.approved_by = authenticatedContext.user_id;
  request.approval_reason = normalizedReason;
  request.risk_acknowledged = riskAcknowledged;
  request.gate_boundary_label =
    normalizedDecision === reportExportApprovalDecisions.APPROVE
      ? "Approved only for a later export phase. No file is generated, downloaded, delivered to customers, synced to platforms, or applied."
      : buildRequestBoundaryLabel(request.request_status);
  request.updated_at = normalizedDecidedAt;

  assertNoEffectiveFields(request);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "report_export_requests.approval_recorded",
    resource_type: "report_export_requests",
    resource_id: request.id,
    detail: {
      delivery_report_preview_id: request.delivery_report_preview_id,
      approval_decision: normalizedDecision,
      request_status: request.request_status,
      risk_acknowledged: riskAcknowledged,
      approval_gate_only: true,
      real_file_created: false,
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
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    request,
    approval_gate_only: true,
  };
};

export const readTenantReportExportRequests = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const requests = requireReportExportRequestReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    requests: requests.sort(sortByUpdatedAtDesc),
    approval_gate_only: true,
  };
};
