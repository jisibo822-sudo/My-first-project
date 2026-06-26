import {
  readTenantReportExportExecutionRequests,
  reportExportExecutionRequestStatuses,
} from "./learningReportExportExecutionRequest.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const reportExportExecutionAuthorizationDecisions = Object.freeze({
  AUTHORIZE_FOR_FUTURE_EXECUTION: "authorize_for_future_execution",
  REJECT_FUTURE_EXECUTION: "reject_future_execution",
  BLOCK_BEFORE_EXECUTION: "block_before_execution",
  REVOKE_FUTURE_EXECUTION_AUTHORIZATION:
    "revoke_future_execution_authorization",
});

const writableAuthorizationDecisions = Object.freeze(
  Object.values(reportExportExecutionAuthorizationDecisions),
);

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

const requireAuthorizationDecision = (authorizationDecision) => {
  const normalizedDecision = requireString(
    authorizationDecision,
    "authorizationDecision",
  );

  if (!writableAuthorizationDecisions.includes(normalizedDecision)) {
    throw new Error(
      "report export execution authorization decision is not supported.",
    );
  }

  return normalizedDecision;
};

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `report export execution authorization must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const buildExecutionLock = ({
  authorizationDecision,
  request,
  riskAcknowledged,
  blockingReasons,
}) => ({
  locked: true,
  status:
    "locked_until_future_export_recheck_and_execution_environment_confirmation",
  authorization_decision: authorizationDecision,
  request_status: request.request_status,
  risk_acknowledged: riskAcknowledged,
  blocking_reason_count: blockingReasons.length,
  source_request_execution_lock_status: request.execution_lock?.status ?? "",
  requires_tenant_preflight_request_authorization_environment_recheck: true,
  label:
    "Second authorization is an audit gate only. Any future real export phase must re-check tenant, preflight, request, second authorization, execution lock, risk, and execution environment before any file generation attempt.",
});

const isAuthorizableRequestStatus = (requestStatus) =>
  [
    reportExportExecutionRequestStatuses.REQUESTED_FOR_FUTURE_EXECUTION,
    reportExportExecutionRequestStatuses.WAITING_FOR_SECOND_AUTHORIZATION,
  ].includes(requestStatus);

const createBlockingReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
});

const getAuthorizationBlockingReasons = ({ request, riskAcknowledged }) => {
  const reasons = [];

  if (!isAuthorizableRequestStatus(request.request_status)) {
    reasons.push(
      createBlockingReason({
        reasonKey: `request_status:${request.request_status}`,
        severity: "high",
        detail:
          "The execution request is blocked or cancelled before execution and cannot be authorized.",
        sourceStep: "export_execution_request",
      }),
    );
  }

  if (riskAcknowledged !== true) {
    reasons.push(
      createBlockingReason({
        reasonKey: "risk_acknowledgement:missing",
        severity: "high",
        detail:
          "Risk acknowledgement is required before recording authorize-for-future-execution.",
        sourceStep: "second_authorization_gate",
      }),
    );
  }

  if (request.execution_lock?.locked !== true) {
    reasons.push(
      createBlockingReason({
        reasonKey: "execution_lock:missing",
        severity: "high",
        detail:
          "The source execution request does not have a valid execution lock for future recheck.",
        sourceStep: "export_execution_request",
      }),
    );
  }

  if (request.source_preflight_visible !== true) {
    reasons.push(
      createBlockingReason({
        reasonKey: "preflight_link:incomplete",
        severity: "high",
        detail:
          "The source preflight is not visible in the current tenant read model; authorization must remain blocked.",
        sourceStep: "export_execution_preflight",
      }),
    );
  }

  if (
    request.source_preflight_summary?.preflight_status !==
    "preflight_ready_for_future_execution"
  ) {
    reasons.push(
      createBlockingReason({
        reasonKey: `preflight_status:${
          request.source_preflight_summary?.preflight_status ?? "missing"
        }`,
        severity: "high",
        detail:
          "The source preflight is not ready for future execution; authorization cannot proceed.",
        sourceStep: "export_execution_preflight",
      }),
    );
  }

  for (const reason of request.blocking_reasons ?? []) {
    reasons.push(
      createBlockingReason({
        reasonKey: reason.reason_key,
        severity: reason.severity,
        detail: reason.detail,
        sourceStep: reason.source_step,
      }),
    );
  }

  return reasons;
};

const validateAuthorizationDecision = ({
  request,
  authorizationDecision,
  riskAcknowledged,
  blockingReasons,
}) => {
  if (
    authorizationDecision ===
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION &&
    blockingReasons.length > 0
  ) {
    throw new Error(
      "export execution authorization cannot authorize until risk, lock, and evidence chain are complete.",
    );
  }

  if (
    authorizationDecision ===
      reportExportExecutionAuthorizationDecisions
        .AUTHORIZE_FOR_FUTURE_EXECUTION &&
    riskAcknowledged !== true
  ) {
    throw new Error(
      "risk acknowledgement is required before future execution authorization.",
    );
  }

  if (
    !isAuthorizableRequestStatus(request.request_status) &&
    authorizationDecision ===
      reportExportExecutionAuthorizationDecisions.AUTHORIZE_FOR_FUTURE_EXECUTION
  ) {
    throw new Error("blocked or cancelled execution requests cannot be authorized.");
  }
};

const requireAuthorizationReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
    action: "report_export_execution_authorizations.read",
    resourceType: "report_export_execution_authorizations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "report_export_execution_authorizations"),
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
    resourceType: "report_export_execution_authorizations",
  });
};

const toRequestSummary = (request) => ({
  export_execution_request_id: request.export_execution_request_id,
  export_execution_preflight_id: request.export_execution_preflight_id,
  request_status: request.request_status,
  authorization_status: request.authorization_status,
  second_authorization_required: request.second_authorization_required,
  blocking_reason_count: request.blocking_reasons.length,
  source_preflight_visible: request.source_preflight_visible,
  executable_now: false,
});

const attachAuthorizationReadModel = ({ authorization, requestsById }) => {
  const request = requestsById[authorization.export_execution_request_id] ?? null;

  return {
    ...authorization,
    source_request_visible: Boolean(request),
    source_request_summary: request ? toRequestSummary(request) : null,
    authorization_gate_only: true,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    no_real_export_actions_available: true,
  };
};

export const recordReportExportExecutionAuthorizationDecision = ({
  context,
  store,
  exportExecutionRequestId,
  authorizationDecision,
  authorizationReason,
  riskAcknowledged = false,
  createdAt = new Date().toISOString(),
  preflightCreatedAt = createdAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedRequestId = requireString(
    exportExecutionRequestId,
    "exportExecutionRequestId",
  );
  const normalizedDecision = requireAuthorizationDecision(
    authorizationDecision,
  );
  const normalizedReason = requireString(
    authorizationReason,
    "authorizationReason",
  );
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
    action: "report_export_execution_authorizations.record",
    resourceType: "report_export_execution_authorizations",
    resourceId: normalizedRequestId,
    audit,
  });

  const visibleRequests = readTenantReportExportExecutionRequests({
    context: authenticatedContext,
    store,
    preflightCreatedAt,
    audit,
    redactionTextSamples,
  }).requests;
  const request = visibleRequests.find(
    (record) => record.export_execution_request_id === normalizedRequestId,
  );

  if (!request) {
    throw new Error(
      "report export execution request was not found for the current tenant.",
    );
  }

  const blockingReasons = getAuthorizationBlockingReasons({
    request,
    riskAcknowledged,
  });

  validateAuthorizationDecision({
    request,
    authorizationDecision: normalizedDecision,
    riskAcknowledged,
    blockingReasons,
  });

  const authorizations = recordsFor(
    store,
    "report_export_execution_authorizations",
  );
  const authorizationId = createScopedId(
    "export_execution_authorization",
    [
      authenticatedContext.tenant_id,
      normalizedRequestId,
      normalizedDecision,
      authorizations.length + 1,
    ],
    authorizations,
  );
  const executionLock = buildExecutionLock({
    authorizationDecision: normalizedDecision,
    request,
    riskAcknowledged,
    blockingReasons,
  });
  const authorizationRecord = {
    id: authorizationId,
    export_execution_authorization_id: authorizationId,
    tenant_id: authenticatedContext.tenant_id,
    export_execution_request_id: request.export_execution_request_id,
    authorization_decision: normalizedDecision,
    authorized_by: authenticatedContext.user_id,
    authorization_reason: normalizedReason,
    risk_acknowledged: riskAcknowledged,
    execution_lock: executionLock,
    blocking_reasons: blockingReasons,
    request_status_at_decision: request.request_status,
    authorization_status_at_decision: request.authorization_status,
    created_at: normalizedCreatedAt,
    authorization_gate_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    boundary_label:
      "This is a second human authorization decision and execution-lock audit only. Authorization does not create a queued task, generate a file, or send anything to customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(authorizationRecord);
  authorizations.push(authorizationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "report_export_execution_authorizations.recorded",
    resource_type: "report_export_execution_authorizations",
    resource_id: authorizationId,
    detail: {
      export_execution_request_id: request.export_execution_request_id,
      authorization_decision: normalizedDecision,
      risk_acknowledged: riskAcknowledged,
      execution_lock_recorded: true,
      authorization_gate_only: true,
      executable_now: false,
      file_generation_started: false,
      export_job_created: false,
      queue_record_created: false,
      worker_started: false,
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
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    authorization: authorizationRecord,
    authorization_gate_only: true,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
  };
};

export const readTenantReportExportExecutionAuthorizations = ({
  context,
  store,
  preflightCreatedAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const authorizations = requireAuthorizationReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const requests = readTenantReportExportExecutionRequests({
    context: authenticatedContext,
    store,
    preflightCreatedAt,
    audit,
    redactionTextSamples,
  }).requests;
  const requestsById = Object.fromEntries(
    requests.map((request) => [request.export_execution_request_id, request]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    authorizations: authorizations
      .map((authorization) =>
        attachAuthorizationReadModel({ authorization, requestsById }),
      )
      .sort(sortByCreatedAtDesc),
    authorization_gate_only: true,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
  };
};
