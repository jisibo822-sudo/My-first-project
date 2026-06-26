import {
  learningProposalReviewDecisions,
  learningProposalReviewStatuses,
  learningProposalTypes,
  readTenantLearningProposalDrafts,
} from "./learningProposal.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const changePreviewTargetTypes = Object.freeze({
  KNOWLEDGE_ITEM: "knowledge_item",
  STYLE_RULE: "style_rule",
  MERCHANT_RULE: "merchant_rule",
});

const targetPreviewTemplates = Object.freeze({
  [learningProposalTypes.STYLE_TIP]: Object.freeze({
    target_type: changePreviewTargetTypes.STYLE_RULE,
    target_label: "Speech style guidance candidate",
    proposed_change:
      "Preview a candidate wording-style guidance update from repeated human edits.",
    impact_summary:
      "May affect future draft wording only after a separate manual application phase.",
  }),
  [learningProposalTypes.KNOWLEDGE_GAP]: Object.freeze({
    target_type: changePreviewTargetTypes.KNOWLEDGE_ITEM,
    target_label: "Knowledge gap candidate",
    proposed_change:
      "Preview a candidate knowledge item gap from rejected or rewrite-requested drafts.",
    impact_summary:
      "May affect factual knowledge coverage only after a separate manual application phase.",
  }),
  [learningProposalTypes.RULE_SUGGESTION]: Object.freeze({
    target_type: changePreviewTargetTypes.MERCHANT_RULE,
    target_label: "Merchant reply rule candidate",
    proposed_change:
      "Preview a candidate merchant reply rule clarification from repeated rewrite requests.",
    impact_summary:
      "May affect future reply boundaries only after a separate manual application phase.",
  }),
});

const sufficientSourceSampleCount = 3;

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const hasPreviewForProposal = ({ previews, tenantId, learningProposalId }) =>
  previews.some(
    (preview) =>
      preview.tenant_id === tenantId &&
      preview.learning_proposal_id === learningProposalId,
  );

const buildImpactChecks = (proposal) => ({
  affects_fact_knowledge:
    proposal.proposal_type === learningProposalTypes.KNOWLEDGE_GAP,
  may_affect_auto_reply_scope:
    proposal.proposal_type === learningProposalTypes.RULE_SUGGESTION,
  requires_second_review: true,
  insufficient_source_samples:
    proposal.source_sample_count < sufficientSourceSampleCount,
});

const buildRiskFlags = (impactChecks) =>
  [
    impactChecks.affects_fact_knowledge ? "fact_knowledge_candidate" : "",
    impactChecks.may_affect_auto_reply_scope ? "auto_reply_scope_review" : "",
    impactChecks.requires_second_review ? "second_review_required" : "",
    impactChecks.insufficient_source_samples ? "insufficient_source_samples" : "",
  ].filter(Boolean);

const buildChangePreview = ({ context, proposal, previews, createdAt }) => {
  const template = targetPreviewTemplates[proposal.proposal_type];

  if (!template) {
    throw new Error("learning proposal type cannot be previewed.");
  }

  const impact_checks = buildImpactChecks(proposal);
  const previewId = createScopedId(
    "change_preview",
    [context.tenant_id, proposal.id, template.target_type],
    previews,
  );

  return {
    id: previewId,
    change_preview_id: previewId,
    tenant_id: context.tenant_id,
    learning_proposal_id: proposal.id,
    proposal_type: proposal.proposal_type,
    target_type: template.target_type,
    target_label: template.target_label,
    proposed_change: `${template.proposed_change} Source proposal: ${proposal.title}`,
    impact_summary: template.impact_summary,
    impact_checks,
    risk_flags: buildRiskFlags(impact_checks),
    source_sample_count: proposal.source_sample_count,
    source_decision_ids: proposal.source_decision_ids,
    source_review_decision: proposal.latest_review_decision,
    preview_status: "ready_for_manual_impact_review",
    preview_boundary_label:
      "Application-before preview only; no knowledge, style, rule, merchant config, model setting, training, platform message, or application operation is created.",
    created_by_user_id: context.user_id,
    created_at: createdAt,
  };
};

const isApprovedForLaterProposal = (proposal) =>
  proposal.review_status ===
    learningProposalReviewStatuses.APPROVED_FOR_LATER &&
  proposal.latest_review_decision ===
    learningProposalReviewDecisions.APPROVE_FOR_LATER;

const requireChangePreviewReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CHANGE_PREVIEWS,
    action: "change_previews.read",
    resourceType: "change_previews",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "change_previews"),
    context: authenticatedContext,
    permission: permissions.READ_CHANGE_PREVIEWS,
    resourceType: "change_previews",
  });
};

export const generateLearningProposalChangePreviews = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const previewRecords = recordsFor(store, "change_previews");
  const proposals = readTenantLearningProposalDrafts({
    context: authenticatedContext,
    store,
    audit,
  }).proposals;

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_CHANGE_PREVIEWS,
    action: "change_previews.generate",
    resourceType: "change_previews",
    resourceId: "system_operation",
    audit,
  });

  const newPreviews = proposals
    .filter(isApprovedForLaterProposal)
    .filter(
      (proposal) =>
        !hasPreviewForProposal({
          previews: previewRecords,
          tenantId: authenticatedContext.tenant_id,
          learningProposalId: proposal.id,
        }),
    )
    .map((proposal) =>
      buildChangePreview({
        context: authenticatedContext,
        proposal,
        previews: previewRecords,
        createdAt,
      }),
    );

  previewRecords.push(...newPreviews);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "change_previews.generated",
    resource_type: "change_previews",
    resource_id: "system_operation",
    detail: {
      generated_count: newPreviews.length,
      approved_for_later_only: true,
      preview_only: true,
      knowledge_updated: false,
      speech_samples_updated: false,
      rules_updated: false,
      merchant_config_updated: false,
      model_settings_updated: false,
      platform_message_sent: false,
      real_model_network_called: false,
      real_training_started: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    generated_count: newPreviews.length,
    previews: newPreviews,
    preview_only: true,
    knowledge_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    merchant_config_updated: false,
    model_settings_updated: false,
    platform_message_sent: false,
    real_model_network_called: false,
    real_training_started: false,
  };
};

export const readTenantLearningProposalChangePreviews = ({
  context,
  store,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const previews = requireChangePreviewReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    previews: previews.sort(sortByCreatedAtDesc),
    preview_only: true,
  };
};
