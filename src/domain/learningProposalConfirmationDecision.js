import {
  learningProposalApplyRequestStatuses,
  readTenantLearningProposalApplyRequests,
} from "./learningProposalApplyRequest.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const confirmationDecisionTypes = Object.freeze({
  CONFIRM_FOR_LATER_EXECUTION: "confirm_for_later_execution",
  CANCEL_REQUEST: "cancel_request",
  BLOCK_REQUEST: "block_request",
});

const decisionStatusMap = Object.freeze({
  [confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION]:
    learningProposalApplyRequestStatuses.CONFIRMED_FOR_LATER_EXECUTION,
  [confirmationDecisionTypes.CANCEL_REQUEST]:
    learningProposalApplyRequestStatuses.CANCELLED,
  [confirmationDecisionTypes.BLOCK_REQUEST]:
    learningProposalApplyRequestStatuses.BLOCKED,
});

const writableDecisionTypes = Object.freeze(
  Object.values(confirmationDecisionTypes),
);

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
    throw new Error("confirmation decision is not supported.");
  }

  return normalizedDecision;
};

const hasHighRiskPreview = (request) =>
  (request.impact_check_summary?.risk_flags?.length ?? 0) > 0 ||
  Boolean(request.risk_acknowledgement?.required);

const requireConfirmationDecisionFields = ({
  request,
  decision,
  decisionReason,
  riskAcknowledged,
}) => {
  if (
    request.request_status !==
    learningProposalApplyRequestStatuses.PENDING_FINAL_CONFIRMATION
  ) {
    throw new Error("only pending final-confirmation requests can be decided.");
  }

  if (
    decision === confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION &&
    hasHighRiskPreview(request) &&
    riskAcknowledged !== true
  ) {
    throw new Error("risk acknowledgement is required before confirmation.");
  }

  if (
    [
      confirmationDecisionTypes.CANCEL_REQUEST,
      confirmationDecisionTypes.BLOCK_REQUEST,
    ].includes(decision) &&
    decisionReason === ""
  ) {
    throw new Error("decision_reason is required for cancel or block decisions.");
  }
};

const buildAuditLock = ({ decision, riskAcknowledged }) => ({
  locked: true,
  status: "locked_for_future_execution_review",
  decision,
  risk_acknowledged: riskAcknowledged,
  requires_chain_verification: true,
  label:
    "Future execution must re-check tenant, proposal, preview, apply request, decision, and risk acknowledgement; this lock does not write effective changes.",
});

const requireDecisionReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
    action: "learning_proposal_confirmation_decisions.read",
    resourceType: "learning_proposal_confirmation_decisions",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "learning_proposal_confirmation_decisions"),
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
    resourceType: "learning_proposal_confirmation_decisions",
  });
};

const readVisibleApplyRequests = ({ context, store, audit }) =>
  selectTenantRecords({
    records: recordsFor(store, "learning_proposal_apply_requests"),
    context,
    permission: permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
    resourceType: "learning_proposal_apply_requests",
    audit,
  });

const attachDecisionReadModel = ({ decision, requestsById }) => ({
  ...decision,
  apply_request: requestsById[decision.apply_request_id] ?? null,
  audit_lock_recorded: true,
  final_confirmation_decision_only: true,
  effective_change_created: false,
  knowledge_updated: false,
  speech_samples_updated: false,
  rules_updated: false,
  merchant_config_updated: false,
  model_settings_updated: false,
  messages_written: false,
  platform_message_sent: false,
  real_model_network_called: false,
  real_training_started: false,
});

export const recordLearningProposalConfirmationDecision = ({
  context,
  store,
  applyRequestId,
  decision,
  decisionReason = "",
  riskAcknowledged = false,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedApplyRequestId = requireString(
    applyRequestId,
    "applyRequestId",
  );
  const normalizedDecision = requireDecision(decision);
  const normalizedDecisionReason = normalizeOptionalString(decisionReason);
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const visibleRequests = readVisibleApplyRequests({
    context: authenticatedContext,
    store,
    audit,
  });
  const request = visibleRequests.find(
    (record) => record.id === normalizedApplyRequestId,
  );

  if (!request) {
    throw new Error("apply request was not found for the current tenant.");
  }

  requireConfirmationDecisionFields({
    request,
    decision: normalizedDecision,
    decisionReason: normalizedDecisionReason,
    riskAcknowledged,
  });

  const decisions = recordsFor(store, "learning_proposal_confirmation_decisions");
  const decisionId = createScopedId(
    "confirmation_decision",
    [
      authenticatedContext.tenant_id,
      normalizedApplyRequestId,
      normalizedDecision,
      decisions.length + 1,
    ],
    decisions,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
    action: "learning_proposal_confirmation_decisions.record",
    resourceType: "learning_proposal_confirmation_decisions",
    resourceId: decisionId,
    audit,
  });

  const auditLock = buildAuditLock({
    decision: normalizedDecision,
    riskAcknowledged,
  });
  const decisionRecord = {
    id: decisionId,
    confirmation_decision_id: decisionId,
    tenant_id: authenticatedContext.tenant_id,
    apply_request_id: request.id,
    learning_proposal_id: request.learning_proposal_id,
    change_preview_id: request.change_preview_id,
    decision: normalizedDecision,
    decided_by: authenticatedContext.user_id,
    decision_reason: normalizedDecisionReason,
    risk_acknowledged: riskAcknowledged,
    audit_lock: auditLock,
    created_at: normalizedCreatedAt,
    final_confirmation_decision_only: true,
    effective_change_created: false,
    knowledge_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    merchant_config_updated: false,
    model_settings_updated: false,
    messages_written: false,
    platform_message_sent: false,
    real_model_network_called: false,
    real_training_started: false,
  };

  decisions.push(decisionRecord);
  request.request_status = decisionStatusMap[normalizedDecision];
  request.final_confirmation_decision_id = decisionId;
  request.confirmation_decision_recorded = true;
  request.risk_acknowledgement = {
    ...request.risk_acknowledgement,
    acknowledged: riskAcknowledged,
    label: riskAcknowledged
      ? "Risk acknowledgement recorded for audit; no effective change is written."
      : request.risk_acknowledgement.label,
  };
  request.audit_lock = auditLock;
  request.updated_at = normalizedCreatedAt;

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "learning_proposal_confirmation_decisions.recorded",
    resource_type: "learning_proposal_confirmation_decisions",
    resource_id: decisionId,
    detail: {
      apply_request_id: request.id,
      learning_proposal_id: request.learning_proposal_id,
      change_preview_id: request.change_preview_id,
      decision: normalizedDecision,
      request_status: request.request_status,
      risk_acknowledged: riskAcknowledged,
      audit_lock_recorded: true,
      final_confirmation_decision_only: true,
      effective_change_created: false,
      knowledge_updated: false,
      speech_samples_updated: false,
      rules_updated: false,
      merchant_config_updated: false,
      model_settings_updated: false,
      messages_written: false,
      platform_message_sent: false,
      real_model_network_called: false,
      real_training_started: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    decision: decisionRecord,
    request,
    audit_lock_recorded: true,
    final_confirmation_decision_only: true,
    effective_change_created: false,
    knowledge_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    merchant_config_updated: false,
    model_settings_updated: false,
    messages_written: false,
    platform_message_sent: false,
    real_model_network_called: false,
    real_training_started: false,
  };
};

export const readTenantLearningProposalConfirmationDecisions = ({
  context,
  store,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const decisions = requireDecisionReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const requests = readTenantLearningProposalApplyRequests({
    context: authenticatedContext,
    store,
    audit,
  }).requests;
  const requestsById = Object.fromEntries(
    requests.map((request) => [request.id, request]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    decisions: decisions
      .map((decision) =>
        attachDecisionReadModel({
          decision,
          requestsById,
        }),
      )
      .sort(sortByCreatedAtDesc),
    final_confirmation_decision_only: true,
  };
};
