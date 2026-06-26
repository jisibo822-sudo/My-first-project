import {
  learningProposalReviewDecisions,
  learningProposalReviewStatuses,
  readTenantLearningProposalDrafts,
} from "./learningProposal.js";
import { readTenantLearningProposalChangePreviews } from "./learningProposalChangePreview.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const learningProposalApplyRequestStatuses = Object.freeze({
  PENDING_FINAL_CONFIRMATION: "pending_final_confirmation",
  CONFIRMED_FOR_LATER_EXECUTION: "confirmed_for_later_execution",
  CANCELLED: "cancelled",
  BLOCKED: "blocked",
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

const isApprovedForLaterProposal = (proposal) =>
  proposal.review_status ===
    learningProposalReviewStatuses.APPROVED_FOR_LATER &&
  proposal.latest_review_decision ===
    learningProposalReviewDecisions.APPROVE_FOR_LATER;

const hasApplyRequestForPreview = ({ requests, tenantId, changePreviewId }) =>
  requests.some(
    (request) =>
      request.tenant_id === tenantId &&
      request.change_preview_id === changePreviewId,
  );

const formatImpactReasons = (impactChecks) =>
  Object.entries(impactChecks)
    .filter(([, enabled]) => enabled)
    .map(([key]) => key);

const buildConfirmationSummary = ({ preview, riskReasons }) => {
  const reasons = [...preview.risk_flags, ...riskReasons];

  if (reasons.length === 0) {
    return "Final human confirmation is still required before any future application stage.";
  }

  return `Final human confirmation is required before any future application stage because: ${reasons.join(", ")}.`;
};

const buildApplyRequest = ({ context, proposal, preview, requests, createdAt }) => {
  const riskReasons = formatImpactReasons(preview.impact_checks);
  const confirmationRequired =
    preview.risk_flags.length > 0 || riskReasons.length > 0;
  const requestId = createScopedId(
    "apply_request",
    [context.tenant_id, proposal.id, preview.id],
    requests,
  );

  return {
    id: requestId,
    apply_request_id: requestId,
    tenant_id: context.tenant_id,
    learning_proposal_id: proposal.id,
    change_preview_id: preview.id,
    requested_by: context.user_id,
    request_status:
      learningProposalApplyRequestStatuses.PENDING_FINAL_CONFIRMATION,
    confirmation_required: confirmationRequired,
    confirmation_summary: buildConfirmationSummary({ preview, riskReasons }),
    risk_acknowledgement: {
      acknowledged: false,
      required: confirmationRequired,
      required_reasons: [...preview.risk_flags, ...riskReasons],
      label:
        "Risk acknowledgement is pending; this request is not an effective change.",
    },
    source_proposal_title: proposal.title,
    preview_target_type: preview.target_type,
    preview_target_label: preview.target_label,
    impact_check_summary: {
      ...preview.impact_checks,
      risk_flags: preview.risk_flags,
    },
    final_confirmation_boundary_label:
      "Apply request gate only; no knowledge, style, rule, merchant config, model setting, training, platform message, or effective application operation is created.",
    created_at: createdAt,
    updated_at: createdAt,
  };
};

const requireApplyRequestReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
    action: "learning_proposal_apply_requests.read",
    resourceType: "learning_proposal_apply_requests",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "learning_proposal_apply_requests"),
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
    resourceType: "learning_proposal_apply_requests",
  });
};

const attachApplyRequestReadModel = ({ request, proposalsById, previewsById }) => {
  const proposal = proposalsById[request.learning_proposal_id] ?? null;
  const preview = previewsById[request.change_preview_id] ?? null;

  return {
    ...request,
    source_proposal: proposal
      ? {
          learning_proposal_id: proposal.id,
          proposal_type: proposal.proposal_type,
          title: proposal.title,
          review_status: proposal.review_status,
          latest_review_decision: proposal.latest_review_decision,
        }
      : null,
    change_preview: preview
      ? {
          change_preview_id: preview.id,
          target_type: preview.target_type,
          target_label: preview.target_label,
          impact_summary: preview.impact_summary,
          impact_checks: preview.impact_checks,
          risk_flags: preview.risk_flags,
          preview_status: preview.preview_status,
        }
      : null,
    final_confirmation_only: true,
    confirmation_decision_recorded:
      Boolean(request.final_confirmation_decision_id) ||
      Boolean(request.confirmation_decision_recorded),
    confirmation_decision_id: request.final_confirmation_decision_id ?? "",
    audit_lock: request.audit_lock ?? {
      locked: false,
      status: "not_locked",
      requires_chain_verification: false,
      label: "No final confirmation decision has been recorded yet.",
    },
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

export const createLearningProposalApplyRequests = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const requests = recordsFor(store, "learning_proposal_apply_requests");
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

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_LEARNING_PROPOSAL_APPLY_REQUESTS,
    action: "learning_proposal_apply_requests.create",
    resourceType: "learning_proposal_apply_requests",
    resourceId: "system_operation",
    audit,
  });

  const proposalsById = Object.fromEntries(
    proposals.map((proposal) => [proposal.id, proposal]),
  );
  const newRequests = previews
    .filter((preview) => {
      const proposal = proposalsById[preview.learning_proposal_id];

      return proposal && isApprovedForLaterProposal(proposal);
    })
    .filter(
      (preview) =>
        !hasApplyRequestForPreview({
          requests,
          tenantId: authenticatedContext.tenant_id,
          changePreviewId: preview.id,
        }),
    )
    .map((preview) =>
      buildApplyRequest({
        context: authenticatedContext,
        proposal: proposalsById[preview.learning_proposal_id],
        preview,
        requests,
        createdAt,
      }),
    );

  requests.push(...newRequests);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "learning_proposal_apply_requests.created",
    resource_type: "learning_proposal_apply_requests",
    resource_id: "system_operation",
    detail: {
      created_count: newRequests.length,
      requires_existing_preview: true,
      approved_for_later_only: true,
      final_confirmation_only: true,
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
    created_count: newRequests.length,
    requests: newRequests,
    final_confirmation_only: true,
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

export const readTenantLearningProposalApplyRequests = ({
  context,
  store,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const requests = requireApplyRequestReadAccess({
    context: authenticatedContext,
    store,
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
  const proposalsById = Object.fromEntries(
    proposals.map((proposal) => [proposal.id, proposal]),
  );
  const previewsById = Object.fromEntries(
    previews.map((preview) => [preview.id, preview]),
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    requests: requests
      .map((request) =>
        attachApplyRequestReadModel({ request, proposalsById, previewsById }),
      )
      .sort(sortByCreatedAtDesc),
    final_confirmation_only: true,
  };
};
