import {
  readTenantReportExportPlans,
  reportExportPlanStatuses,
} from "./learningReportExportPlan.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const reportExportPlanConfirmationDecisions = Object.freeze({
  CONFIRM_FOR_LATER_GENERATION: "confirm_for_later_generation",
  CANCEL_GENERATION: "cancel_generation",
  BLOCK_GENERATION: "block_generation",
});

const writableDecisionTypes = Object.freeze(
  Object.values(reportExportPlanConfirmationDecisions),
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

const requireDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (!writableDecisionTypes.includes(normalizedDecision)) {
    throw new Error("report export plan confirmation decision is not supported.");
  }

  return normalizedDecision;
};

const assertNoForbiddenFields = (record) => {
  for (const fieldName of forbiddenOutputFieldNames) {
    if (Object.hasOwn(record, fieldName)) {
      throw new Error(
        `report export plan confirmation must not expose ${fieldName}.`,
      );
    }
  }
};

const buildExecutionLock = ({ decision, riskAcknowledged }) => ({
  locked: true,
  status: "locked_until_future_export_recheck",
  decision,
  risk_acknowledged: riskAcknowledged,
  requires_tenant_plan_request_redaction_manifest_verification: true,
  label:
    "Final confirmation is an audit gate only. Any future real export phase must re-check tenant, plan, request, redaction, manifest, decision, and risk acknowledgement before creating a file.",
});

const hasCompleteManifestPreview = (plan) =>
  Array.isArray(plan.artifact_manifest_preview) &&
  plan.artifact_manifest_preview.length > 0 &&
  plan.artifact_manifest_preview.every(
    (item) =>
      item &&
      item.manifest_preview_only === true &&
      item.candidate_name === plan.planned_filename &&
      item.not_generated_reason ===
        "manifest_preview_only_no_report_file_generated",
  );

const getPlanBlockingReasons = (plan) => {
  const reasons = [];

  if (plan.plan_status !== reportExportPlanStatuses.PLAN_READY) {
    reasons.push(`plan_status:${plan.plan_status}`);
  }

  if (plan.redaction_check_summary?.status !== "clear") {
    reasons.push(
      `redaction_check:${plan.redaction_check_summary?.status ?? "missing"}`,
    );
  }

  if (!hasCompleteManifestPreview(plan)) {
    reasons.push("manifest_preview:incomplete");
  }

  if (plan.risk_items.some((risk) => risk.severity === "high")) {
    reasons.push("risk_items:high");
  }

  return reasons;
};

const requireConfirmationFields = ({
  plan,
  decision,
  decisionReason,
  riskAcknowledged,
}) => {
  const blockingReasons = getPlanBlockingReasons(plan);

  if (
    decision ===
    reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION
  ) {
    if (blockingReasons.length > 0) {
      throw new Error("only plan_ready export plans can be confirmed.");
    }

    if (riskAcknowledged !== true) {
      throw new Error(
        "risk acknowledgement is required before final export plan confirmation.",
      );
    }
  }

  if (
    [
      reportExportPlanConfirmationDecisions.CANCEL_GENERATION,
      reportExportPlanConfirmationDecisions.BLOCK_GENERATION,
    ].includes(decision) &&
    decisionReason === ""
  ) {
    throw new Error("decision_reason is required for cancel or block decisions.");
  }

  return blockingReasons;
};

const readVisiblePlans = ({
  context,
  store,
  planGeneratedAt,
  audit,
  redactionTextSamples,
}) =>
  readTenantReportExportPlans({
    context,
    store,
    generatedAt: planGeneratedAt,
    audit,
    redactionTextSamples,
  }).plans;

const requireConfirmationReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
    action: "report_export_plan_confirmations.read",
    resourceType: "report_export_plan_confirmations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "report_export_plan_confirmations"),
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
    resourceType: "report_export_plan_confirmations",
  });
};

const toPlanSummary = (plan) => ({
  export_plan_id: plan.export_plan_id,
  report_export_request_id: plan.report_export_request_id,
  delivery_report_preview_id: plan.delivery_report_preview_id,
  plan_status: plan.plan_status,
  planned_format: plan.planned_format,
  planned_filename: plan.planned_filename,
  redaction_check_status: plan.redaction_check_summary.status,
  manifest_preview_item_count: plan.artifact_manifest_preview.length,
  risk_item_count: plan.risk_items.length,
});

const attachConfirmationReadModel = ({ confirmation, plansById }) => {
  const plan = plansById[confirmation.export_plan_id] ?? null;

  return {
    ...confirmation,
    has_final_confirmation:
      confirmation.decision ===
      reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
    source_plan_visible: Boolean(plan),
    source_plan_summary: plan ? toPlanSummary(plan) : null,
    final_confirmation_gate_only: true,
    executable_now: false,
    file_generation_started: false,
  };
};

export const recordReportExportPlanConfirmation = ({
  context,
  store,
  exportPlanId,
  decision,
  decisionReason = "",
  riskAcknowledged = false,
  createdAt = new Date().toISOString(),
  planGeneratedAt = createdAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedExportPlanId = requireString(exportPlanId, "exportPlanId");
  const normalizedDecision = requireDecision(decision);
  const normalizedDecisionReason = normalizeOptionalString(decisionReason);
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_REPORT_EXPORT_PLAN_CONFIRMATIONS,
    action: "report_export_plan_confirmations.record",
    resourceType: "report_export_plan_confirmations",
    resourceId: normalizedExportPlanId,
    audit,
  });

  const visiblePlans = readVisiblePlans({
    context: authenticatedContext,
    store,
    planGeneratedAt,
    audit,
    redactionTextSamples,
  });
  const plan = visiblePlans.find(
    (record) => record.export_plan_id === normalizedExportPlanId,
  );

  if (!plan) {
    throw new Error("report export plan was not found for the current tenant.");
  }

  const confirmations = recordsFor(store, "report_export_plan_confirmations");
  const existingConfirmation = confirmations.find(
    (record) =>
      record.tenant_id === authenticatedContext.tenant_id &&
      record.export_plan_id === normalizedExportPlanId,
  );

  if (existingConfirmation) {
    throw new Error("report export plan already has a final gate decision.");
  }

  const blockingReasons = requireConfirmationFields({
    plan,
    decision: normalizedDecision,
    decisionReason: normalizedDecisionReason,
    riskAcknowledged,
  });
  const confirmationId = createScopedId(
    "export_plan_confirmation",
    [
      authenticatedContext.tenant_id,
      normalizedExportPlanId,
      normalizedDecision,
      confirmations.length + 1,
    ],
    confirmations,
  );
  const executionLock = buildExecutionLock({
    decision: normalizedDecision,
    riskAcknowledged,
  });
  const confirmationRecord = {
    id: confirmationId,
    export_plan_confirmation_id: confirmationId,
    tenant_id: authenticatedContext.tenant_id,
    export_plan_id: plan.export_plan_id,
    report_export_request_id: plan.report_export_request_id,
    decision: normalizedDecision,
    decided_by: authenticatedContext.user_id,
    decision_reason: normalizedDecisionReason,
    risk_acknowledged: riskAcknowledged,
    execution_lock: executionLock,
    plan_status_at_decision: plan.plan_status,
    redaction_check_status_at_decision: plan.redaction_check_summary.status,
    manifest_preview_item_count: plan.artifact_manifest_preview.length,
    blocking_reasons_at_decision: blockingReasons,
    created_at: normalizedCreatedAt,
    final_confirmation_gate_only: true,
    executable_now: false,
    file_generation_started: false,
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(confirmationRecord);
  confirmations.push(confirmationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "report_export_plan_confirmations.recorded",
    resource_type: "report_export_plan_confirmations",
    resource_id: confirmationId,
    detail: {
      export_plan_id: plan.export_plan_id,
      report_export_request_id: plan.report_export_request_id,
      decision: normalizedDecision,
      plan_status_at_decision: plan.plan_status,
      risk_acknowledged: riskAcknowledged,
      execution_lock_recorded: true,
      final_confirmation_gate_only: true,
      executable_now: false,
      file_generation_started: false,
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
    confirmation: confirmationRecord,
    final_confirmation_gate_only: true,
    execution_lock_recorded: true,
    executable_now: false,
    file_generation_started: false,
  };
};

export const readTenantReportExportPlanConfirmations = ({
  context,
  store,
  planGeneratedAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const confirmations = requireConfirmationReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const visiblePlans = readVisiblePlans({
    context: authenticatedContext,
    store,
    planGeneratedAt,
    audit,
    redactionTextSamples,
  });
  const plansById = Object.fromEntries(
    visiblePlans.map((plan) => [plan.export_plan_id, plan]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    confirmations: confirmations
      .map((confirmation) =>
        attachConfirmationReadModel({ confirmation, plansById }),
      )
      .sort(sortByCreatedAtDesc),
    final_confirmation_gate_only: true,
    executable_now: false,
  };
};
