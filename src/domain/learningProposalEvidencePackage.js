import { readTenantFeedbackSamples } from "./feedbackAnalysis.js";
import { readTenantLearningProposalApplyRequests } from "./learningProposalApplyRequest.js";
import { readTenantLearningProposalChangePreviews } from "./learningProposalChangePreview.js";
import { readTenantLearningProposalConfirmationDecisions } from "./learningProposalConfirmationDecision.js";
import { readTenantLearningProposalDrafts } from "./learningProposal.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const learningEvidenceChainStatuses = Object.freeze({
  DRAFT_ONLY: "draft_only",
  REVIEWED: "reviewed",
  PREVIEWED: "previewed",
  REQUESTED: "requested",
  CONFIRMED_FOR_LATER_EXECUTION: "confirmed_for_later_execution",
  BLOCKED: "blocked",
  CANCELLED: "cancelled",
  INCOMPLETE: "incomplete",
});

const effectiveFieldNames = Object.freeze([
  "applied_at",
  "applied_by",
  "activated_at",
  "activated_by",
  "synced_at",
  "synced_by",
  "live_at",
]);

const sortNewestFirst = (left, right) =>
  getEventTime(right).localeCompare(getEventTime(left));

const getEventTime = (record) =>
  record?.created_at ?? record?.updated_at ?? record?.latest_reviewed_at ?? "";

const requireEvidencePackageReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_EVIDENCE_PACKAGES,
    action: "learning_evidence_packages.read",
    resourceType: "learning_evidence_packages",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const latestForProposal = ({ records, learningProposalId }) =>
  records
    .filter((record) => record.learning_proposal_id === learningProposalId)
    .sort(sortNewestFirst)[0] ?? null;

const latestDecisionForRequest = ({ decisions, request }) => {
  if (!request) {
    return null;
  }

  return decisions
    .filter(
      (decision) =>
        decision.apply_request_id === request.id ||
        decision.apply_request_id === request.apply_request_id,
    )
    .sort(sortNewestFirst)[0] ?? null;
};

const buildStep = ({ stepKey, label, record, refId, status = "" }) => ({
  step_key: stepKey,
  label,
  status: status || (record ? "present" : "missing"),
  ref_id: refId ?? record?.id ?? "",
  occurred_at: getEventTime(record),
});

const hasSourceFeedback = (proposal) =>
  proposal.source_decision_ids.length > 0 &&
  proposal.source_samples.length === proposal.source_decision_ids.length;

const hasHumanReview = (proposal) => proposal.latest_review_decision !== "";

const hasAuditLock = ({ request, decision }) =>
  Boolean(decision?.audit_lock?.locked || request?.audit_lock?.locked);

const buildMissingSteps = ({ proposal, preview, request, decision }) =>
  [
    hasSourceFeedback(proposal) ? "" : "original_feedback_source",
    hasHumanReview(proposal) ? "" : "human_review",
    preview ? "" : "change_preview",
    request ? "" : "apply_request",
    decision ? "" : "confirmation_decision",
    hasAuditLock({ request, decision }) ? "" : "audit_lock",
  ].filter(Boolean);

const getDecisionStatus = ({ request, decision }) => {
  if (decision?.decision === "block_request" || request?.request_status === "blocked") {
    return learningEvidenceChainStatuses.BLOCKED;
  }

  if (
    decision?.decision === "cancel_request" ||
    request?.request_status === "cancelled"
  ) {
    return learningEvidenceChainStatuses.CANCELLED;
  }

  if (
    decision?.decision === "confirm_for_later_execution" ||
    request?.request_status === "confirmed_for_later_execution"
  ) {
    return learningEvidenceChainStatuses.CONFIRMED_FOR_LATER_EXECUTION;
  }

  return "";
};

const buildChainStatus = ({ proposal, preview, request, decision }) => {
  if (!hasSourceFeedback(proposal)) {
    return learningEvidenceChainStatuses.INCOMPLETE;
  }

  const decisionStatus = getDecisionStatus({ request, decision });

  if (decisionStatus) {
    return decisionStatus;
  }

  if (request) {
    return learningEvidenceChainStatuses.REQUESTED;
  }

  if (preview) {
    return learningEvidenceChainStatuses.PREVIEWED;
  }

  if (hasHumanReview(proposal)) {
    return learningEvidenceChainStatuses.REVIEWED;
  }

  return learningEvidenceChainStatuses.DRAFT_ONLY;
};

const collectRiskFlags = ({ preview, request }) => [
  ...(preview?.risk_flags ?? []),
  ...(request?.risk_acknowledgement?.required_reasons ?? []),
];

const buildRiskSummary = ({ preview, request, decision }) => {
  const riskFlags = [...new Set(collectRiskFlags({ preview, request }))];
  const acknowledgement = request?.risk_acknowledgement ?? {
    acknowledged: false,
    required: false,
    required_reasons: [],
  };

  return {
    risk_flags: riskFlags,
    impact_checks: preview?.impact_checks ?? null,
    risk_acknowledgement_required: Boolean(acknowledgement.required),
    risk_acknowledged: Boolean(
      acknowledgement.acknowledged || decision?.risk_acknowledged,
    ),
    has_unconfirmed_risk:
      Boolean(acknowledgement.required) &&
      !Boolean(acknowledgement.acknowledged || decision?.risk_acknowledged),
    blocked: decision?.decision === "block_request" || request?.request_status === "blocked",
    cancelled:
      decision?.decision === "cancel_request" ||
      request?.request_status === "cancelled",
    label:
      riskFlags.length > 0
        ? "Risk evidence is recorded for audit review only; no effective change is written."
        : "No preview risk flags are recorded; this is still a read-only evidence package.",
  };
};

const buildAuditLockSummary = ({ request, decision }) => {
  const auditLock = decision?.audit_lock ?? request?.audit_lock ?? null;

  if (!auditLock) {
    return {
      has_audit_lock: false,
      status: "not_locked",
      decision: decision?.decision ?? "",
      requires_chain_verification: false,
      label: "No audit lock is recorded because no final confirmation decision exists.",
    };
  }

  return {
    has_audit_lock: Boolean(auditLock.locked),
    status: auditLock.status,
    decision: auditLock.decision ?? decision?.decision ?? "",
    requires_chain_verification: Boolean(auditLock.requires_chain_verification),
    label: auditLock.label,
  };
};

const buildEvidenceRefs = ({ proposal, preview, request, decision }) => ({
  feedback_sample_ids: proposal.source_samples.map((sample) => sample.sample_id),
  review_decision_ids: proposal.source_decision_ids,
  learning_proposal_id: proposal.id,
  proposal_review_id: proposal.proposal_review_id,
  change_preview_id: preview?.id ?? "",
  apply_request_id: request?.id ?? "",
  confirmation_decision_id: decision?.id ?? "",
});

const buildChainSteps = ({ proposal, preview, request, decision }) => [
  buildStep({
    stepKey: "feedback_samples",
    label: "Feedback samples and source review decisions",
    record: proposal.source_samples[0] ?? null,
    refId: proposal.source_decision_ids.join(","),
    status: hasSourceFeedback(proposal) ? "present" : "missing",
  }),
  buildStep({
    stepKey: "learning_proposal",
    label: "Learning proposal draft",
    record: proposal,
    refId: proposal.id,
  }),
  buildStep({
    stepKey: "human_proposal_review",
    label: "Human proposal review",
    record: hasHumanReview(proposal)
      ? {
          id: proposal.proposal_review_id,
          created_at: proposal.latest_reviewed_at,
        }
      : null,
    refId: proposal.proposal_review_id,
  }),
  buildStep({
    stepKey: "change_preview",
    label: "Change preview and impact checks",
    record: preview,
  }),
  buildStep({
    stepKey: "apply_request_gate",
    label: "Apply request final-confirmation gate",
    record: request,
  }),
  buildStep({
    stepKey: "confirmation_decision",
    label: "Final confirmation decision",
    record: decision,
  }),
  buildStep({
    stepKey: "audit_lock",
    label: "Audit lock for future chain verification",
    record: hasAuditLock({ request, decision })
      ? {
          id: decision?.id ?? request?.id,
          created_at: decision?.created_at ?? request?.updated_at,
        }
      : null,
    refId: decision?.id ?? request?.id ?? "",
  }),
];

const assertNoEffectiveFields = (record) => {
  for (const fieldName of effectiveFieldNames) {
    if (Object.hasOwn(record, fieldName)) {
      throw new Error(`evidence package must not expose ${fieldName}.`);
    }
  }
};

const buildEvidencePackage = ({
  tenantId,
  proposal,
  preview,
  request,
  decision,
  generatedAt,
}) => {
  const missingSteps = buildMissingSteps({ proposal, preview, request, decision });
  const packageRecord = {
    evidence_package_id: `evidence_package_${proposal.id}`,
    tenant_id: tenantId,
    learning_proposal_id: proposal.id,
    chain_status: buildChainStatus({
      proposal,
      preview,
      request,
      decision,
    }),
    chain_steps: buildChainSteps({ proposal, preview, request, decision }),
    evidence_refs: buildEvidenceRefs({ proposal, preview, request, decision }),
    missing_steps: missingSteps,
    risk_summary: buildRiskSummary({ preview, request, decision }),
    audit_lock_summary: buildAuditLockSummary({ request, decision }),
    generated_at: generatedAt,
    read_model_only: true,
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
    vector_store_written: false,
    external_hooks_called: false,
  };

  assertNoEffectiveFields(packageRecord);

  return packageRecord;
};

export const readTenantLearningEvidencePackages = ({
  context,
  store,
  generatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireEvidencePackageReadAccess({
    context,
    audit,
  });
  const proposals = readTenantLearningProposalDrafts({
    context: authenticatedContext,
    store,
    audit,
  }).proposals;
  const previews = readTenantLearningProposalChangePreviews({
    context: authenticatedContext,
    store,
    audit,
  }).previews;
  const requests = readTenantLearningProposalApplyRequests({
    context: authenticatedContext,
    store,
    audit,
  }).requests;
  const decisions = readTenantLearningProposalConfirmationDecisions({
    context: authenticatedContext,
    store,
    audit,
  }).decisions;

  const evidence_packages = proposals.map((proposal) => {
    const preview = latestForProposal({
      records: previews,
      learningProposalId: proposal.id,
    });
    const request = latestForProposal({
      records: requests,
      learningProposalId: proposal.id,
    });
    const decision = latestDecisionForRequest({ decisions, request });

    return buildEvidencePackage({
      tenantId: authenticatedContext.tenant_id,
      proposal,
      preview,
      request,
      decision,
      generatedAt,
    });
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    generated_at: generatedAt,
    evidence_packages: evidence_packages.sort((left, right) =>
      right.generated_at.localeCompare(left.generated_at) ||
      right.learning_proposal_id.localeCompare(left.learning_proposal_id),
    ),
    read_model_only: true,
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
    vector_store_written: false,
    external_hooks_called: false,
  };
};
