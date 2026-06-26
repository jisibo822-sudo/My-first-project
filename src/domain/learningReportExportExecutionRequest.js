import {
  readTenantReportExportExecutionPreflights,
  reportExportExecutionPreflightStatuses,
} from "./learningReportExportExecutionPreflight.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const reportExportExecutionRequestStatuses = Object.freeze({
  REQUESTED_FOR_FUTURE_EXECUTION: "requested_for_future_execution",
  WAITING_FOR_SECOND_AUTHORIZATION: "waiting_for_second_authorization",
  BLOCKED_BEFORE_EXECUTION: "blocked_before_execution",
  CANCELLED_BEFORE_EXECUTION: "cancelled_before_execution",
});

export const reportExportExecutionAuthorizationStatuses = Object.freeze({
  SECOND_AUTHORIZATION_PENDING: "second_authorization_pending",
  SECOND_AUTHORIZATION_NOT_REQUIRED_YET_FUTURE_RECHECK_REQUIRED:
    "second_authorization_not_required_yet_future_recheck_required",
  BLOCKED_BEFORE_AUTHORIZATION: "blocked_before_authorization",
  CANCELLED_BEFORE_AUTHORIZATION: "cancelled_before_authorization",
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

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const normalizeOptionalString = (value) =>
  typeof value === "string" ? value.trim() : "";

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `report export execution request must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireRequestReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_EXECUTION_REQUESTS,
    action: "report_export_execution_requests.read",
    resourceType: "report_export_execution_requests",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "report_export_execution_requests"),
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_EXECUTION_REQUESTS,
    resourceType: "report_export_execution_requests",
  });
};

const buildExecutionLock = ({
  requestStatus,
  authorizationStatus,
  secondAuthorizationRequired,
  blockingReasons,
}) => ({
  locked: true,
  status: "locked_until_second_authorization_and_future_export_recheck",
  request_status: requestStatus,
  authorization_status: authorizationStatus,
  second_authorization_required: secondAuthorizationRequired,
  blocking_reason_count: blockingReasons.length,
  requires_tenant_preflight_request_authorization_risk_recheck: true,
  label:
    "This execution request is a placeholder only. Any future real export phase must re-check tenant, preflight, request, second authorization, execution lock, and risk before any file generation attempt.",
});

const buildBlockingReasons = (preflight) => [
  {
    reason_key: `preflight_status:${preflight.preflight_status}`,
    severity:
      preflight.preflight_status ===
      reportExportExecutionPreflightStatuses.BLOCKED_BY_RISK
        ? "high"
        : "medium",
    detail:
      "The source preflight is not ready for future execution; this request can only record a blocked gate placeholder.",
    source_step: "export_execution_preflight",
  },
  ...preflight.failure_reasons.map((reason) => ({
    reason_key: reason.reason_key,
    severity: reason.severity,
    detail: reason.detail,
    source_step: reason.source_step,
  })),
  ...preflight.blocking_risk_items.map((risk) => ({
    reason_key: risk.risk_key,
    severity: risk.severity,
    detail: risk.detail,
    source_step: risk.source_step,
  })),
];

const deriveGateState = ({ preflight, secondAuthorizationRequired }) => {
  if (
    preflight.preflight_status !==
    reportExportExecutionPreflightStatuses.READY_FOR_FUTURE_EXECUTION
  ) {
    return {
      requestStatus:
        reportExportExecutionRequestStatuses.BLOCKED_BEFORE_EXECUTION,
      authorizationStatus:
        reportExportExecutionAuthorizationStatuses.BLOCKED_BEFORE_AUTHORIZATION,
      blockingReasons: buildBlockingReasons(preflight),
    };
  }

  if (secondAuthorizationRequired) {
    return {
      requestStatus:
        reportExportExecutionRequestStatuses.WAITING_FOR_SECOND_AUTHORIZATION,
      authorizationStatus:
        reportExportExecutionAuthorizationStatuses.SECOND_AUTHORIZATION_PENDING,
      blockingReasons: [],
    };
  }

  return {
    requestStatus:
      reportExportExecutionRequestStatuses.REQUESTED_FOR_FUTURE_EXECUTION,
    authorizationStatus:
      reportExportExecutionAuthorizationStatuses
        .SECOND_AUTHORIZATION_NOT_REQUIRED_YET_FUTURE_RECHECK_REQUIRED,
    blockingReasons: [],
  };
};

const toPreflightSummary = (preflight) => ({
  export_execution_preflight_id: preflight.export_execution_preflight_id,
  export_audit_evidence_package_id:
    preflight.export_audit_evidence_package_id,
  preflight_status: preflight.preflight_status,
  failure_reason_count: preflight.failure_reasons.length,
  manual_action_count: preflight.manual_actions_required.length,
  blocking_risk_count: preflight.blocking_risk_items.length,
  executable_now: false,
});

const attachRequestReadModel = ({ request, preflightsById }) => {
  const preflight = preflightsById[request.export_execution_preflight_id] ?? null;

  return {
    ...request,
    source_preflight_visible: Boolean(preflight),
    source_preflight_summary: preflight ? toPreflightSummary(preflight) : null,
    execution_request_placeholder_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
  };
};

export const createReportExportExecutionRequest = ({
  context,
  store,
  exportExecutionPreflightId,
  requestReason,
  secondAuthorizationRequired = true,
  createdAt = new Date().toISOString(),
  preflightCreatedAt = createdAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedPreflightId = requireString(
    exportExecutionPreflightId,
    "exportExecutionPreflightId",
  );
  const normalizedReason = requireString(requestReason, "requestReason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPORT_EXPORT_EXECUTION_REQUESTS,
    action: "report_export_execution_requests.create",
    resourceType: "report_export_execution_requests",
    resourceId: normalizedPreflightId,
    audit,
  });

  const preflights = readTenantReportExportExecutionPreflights({
    context: authenticatedContext,
    store,
    createdAt: preflightCreatedAt,
    audit,
    redactionTextSamples,
  }).preflights;
  const preflight = preflights.find(
    (record) => record.export_execution_preflight_id === normalizedPreflightId,
  );

  if (!preflight) {
    throw new Error(
      "report export execution preflight was not found for the current tenant.",
    );
  }

  const requests = recordsFor(store, "report_export_execution_requests");
  const existingRequest = requests.find(
    (record) =>
      record.tenant_id === authenticatedContext.tenant_id &&
      record.export_execution_preflight_id === normalizedPreflightId,
  );

  if (existingRequest) {
    throw new Error("report export execution preflight already has a request.");
  }

  const { requestStatus, authorizationStatus, blockingReasons } =
    deriveGateState({
      preflight,
      secondAuthorizationRequired: secondAuthorizationRequired === true,
    });
  const requestId = createScopedId(
    "export_execution_request",
    [
      authenticatedContext.tenant_id,
      normalizedPreflightId,
      requestStatus,
      requests.length + 1,
    ],
    requests,
  );
  const executionLock = buildExecutionLock({
    requestStatus,
    authorizationStatus,
    secondAuthorizationRequired: secondAuthorizationRequired === true,
    blockingReasons,
  });
  const requestRecord = {
    id: requestId,
    export_execution_request_id: requestId,
    tenant_id: authenticatedContext.tenant_id,
    export_execution_preflight_id: preflight.export_execution_preflight_id,
    request_status: requestStatus,
    requested_by: authenticatedContext.user_id,
    request_reason: normalizedReason,
    second_authorization_required: secondAuthorizationRequired === true,
    authorization_status: authorizationStatus,
    execution_lock: executionLock,
    blocking_reasons: blockingReasons,
    preflight_status_at_request: preflight.preflight_status,
    created_at: normalizedCreatedAt,
    execution_request_placeholder_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    boundary_label:
      "This is an export execution request placeholder and second-authorization gate only. It is not a queued job, does not generate files, and is not sent to customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(requestRecord);
  requests.push(requestRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "report_export_execution_requests.created",
    resource_type: "report_export_execution_requests",
    resource_id: requestId,
    detail: {
      export_execution_preflight_id: preflight.export_execution_preflight_id,
      preflight_status_at_request: preflight.preflight_status,
      request_status: requestStatus,
      second_authorization_required: secondAuthorizationRequired === true,
      authorization_status: authorizationStatus,
      execution_lock_recorded: true,
      executable_now: false,
      file_generation_started: false,
      export_job_created: false,
      queue_record_created: false,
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
    request: requestRecord,
    execution_request_placeholder_only: true,
    executable_now: false,
    file_generation_started: false,
  };
};

export const readTenantReportExportExecutionRequests = ({
  context,
  store,
  preflightCreatedAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const requests = requireRequestReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const preflights = readTenantReportExportExecutionPreflights({
    context: authenticatedContext,
    store,
    createdAt: preflightCreatedAt,
    audit,
    redactionTextSamples,
  }).preflights;
  const preflightsById = Object.fromEntries(
    preflights.map((preflight) => [
      preflight.export_execution_preflight_id,
      preflight,
    ]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    requests: requests
      .map((request) =>
        attachRequestReadModel({ request, preflightsById }),
      )
      .sort(sortByCreatedAtDesc),
    execution_request_placeholder_only: true,
    executable_now: false,
    file_generation_started: false,
  };
};
