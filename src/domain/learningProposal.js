import { readTenantFeedbackSamples } from "./feedbackAnalysis.js";
import { createScopedId } from "./mockRecordIds.js";
import { reviewDecisionTypes } from "./reviewDecision.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const learningProposalTypes = Object.freeze({
  STYLE_TIP: "style_tip",
  KNOWLEDGE_GAP: "knowledge_gap",
  RULE_SUGGESTION: "rule_suggestion",
});

export const learningProposalStatuses = Object.freeze({
  PENDING_REVIEW: "pending_review",
});

export const learningProposalReviewDecisions = Object.freeze({
  APPROVE_FOR_LATER: "approve_for_later",
  REJECT: "reject",
  NEEDS_MORE_EVIDENCE: "needs_more_evidence",
});

export const learningProposalReviewStatuses = Object.freeze({
  PENDING_REVIEW: "pending_review",
  APPROVED_FOR_LATER: "approved_for_later",
  REJECTED: "rejected",
  NEEDS_MORE_EVIDENCE: "needs_more_evidence",
});

const proposalReviewReadModel = Object.freeze({
  [learningProposalReviewDecisions.APPROVE_FOR_LATER]: Object.freeze({
    review_status: learningProposalReviewStatuses.APPROVED_FOR_LATER,
    review_status_label:
      "Approved for a later manual application phase; not applied now.",
  }),
  [learningProposalReviewDecisions.REJECT]: Object.freeze({
    review_status: learningProposalReviewStatuses.REJECTED,
    review_status_label: "Rejected by human review; original proposal remains recorded.",
  }),
  [learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE]: Object.freeze({
    review_status: learningProposalReviewStatuses.NEEDS_MORE_EVIDENCE,
    review_status_label:
      "Needs more evidence; no automatic generation or application is triggered.",
  }),
});

const writableProposalReviewDecisions = Object.freeze(
  Object.values(learningProposalReviewDecisions),
);

const minimumSourceSamples = 2;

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

const requireProposalReviewDecision = (decision) => {
  const normalizedDecision = requireString(decision, "decision");

  if (!writableProposalReviewDecisions.includes(normalizedDecision)) {
    throw new Error("learning proposal review decision is not supported.");
  }

  return normalizedDecision;
};

const requireProposalReviewFields = ({ decision, comment }) => {
  if (
    [
      learningProposalReviewDecisions.REJECT,
      learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE,
    ].includes(decision) &&
    comment === ""
  ) {
    throw new Error("comment is required for this learning proposal review decision.");
  }
};

const normalizeSourceKey = (sourceDecisionIds) =>
  [...sourceDecisionIds].sort().join("|");

const hasExistingProposal = ({ proposals, tenantId, proposalType, sourceDecisionIds }) => {
  const sourceKey = normalizeSourceKey(sourceDecisionIds);

  return proposals.some(
    (proposal) =>
      proposal.tenant_id === tenantId &&
      proposal.proposal_type === proposalType &&
      normalizeSourceKey(proposal.source_decision_ids) === sourceKey,
  );
};

const buildProposalRecord = ({
  context,
  proposals,
  proposalType,
  title,
  summary,
  reason,
  sourceSamples,
  createdAt,
}) => {
  const sourceDecisionIds = sourceSamples.map(
    (sample) => sample.review_decision_id,
  );
  const proposalId = createScopedId(
    "proposal",
    [context.tenant_id, proposalType, ...sourceDecisionIds],
    proposals,
  );

  return {
    id: proposalId,
    learning_proposal_id: proposalId,
    tenant_id: context.tenant_id,
    proposal_type: proposalType,
    title,
    summary,
    reason,
    source_decision_ids: sourceDecisionIds,
    source_sample_count: sourceDecisionIds.length,
    status: learningProposalStatuses.PENDING_REVIEW,
    review_status: learningProposalReviewStatuses.PENDING_REVIEW,
    last_proposal_review_id: "",
    review_comment: "",
    reviewed_by_user_id: "",
    reviewed_at: "",
    created_by_user_id: context.user_id,
    created_at: createdAt,
    boundary_label:
      "Draft proposal only; not approved, not applied, and requires human review.",
    knowledge_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    merchant_config_updated: false,
    model_settings_updated: false,
    platform_message_sent: false,
  };
};

const createProposalCandidate = ({
  context,
  proposals,
  proposalType,
  title,
  summary,
  reason,
  sourceSamples,
  createdAt,
}) => {
  if (sourceSamples.length < minimumSourceSamples) {
    return null;
  }

  const sourceDecisionIds = sourceSamples.map(
    (sample) => sample.review_decision_id,
  );

  if (
    hasExistingProposal({
      proposals,
      tenantId: context.tenant_id,
      proposalType,
      sourceDecisionIds,
    })
  ) {
    return null;
  }

  return buildProposalRecord({
    context,
    proposals,
    proposalType,
    title,
    summary,
    reason,
    sourceSamples,
    createdAt,
  });
};

const buildProposalCandidates = ({ context, feedbackSamples, proposals, createdAt }) => {
  const edits = feedbackSamples.filter(
    (sample) => sample.decision === reviewDecisionTypes.EDIT,
  );
  const rejects = feedbackSamples.filter(
    (sample) => sample.decision === reviewDecisionTypes.REJECT,
  );
  const rewrites = feedbackSamples.filter(
    (sample) => sample.decision === reviewDecisionTypes.REQUEST_REWRITE,
  );
  const rejectionOrRewriteSamples = [...rejects, ...rewrites].sort(sortByCreatedAtDesc);

  return [
    createProposalCandidate({
      context,
      proposals,
      proposalType: learningProposalTypes.STYLE_TIP,
      title: "Review repeated human edits before changing style guidance",
      summary:
        "Multiple review decisions edited draft wording. This can be reviewed as a possible merchant style tip, but it must not update style settings automatically.",
      reason: "Detected at least two edit feedback samples for the current tenant.",
      sourceSamples: edits,
      createdAt,
    }),
    createProposalCandidate({
      context,
      proposals,
      proposalType: learningProposalTypes.KNOWLEDGE_GAP,
      title: "Review repeated rejected or rewrite-requested drafts for missing context",
      summary:
        "Multiple rejected or rewrite-requested drafts may point to a knowledge gap. This proposal only records the source decisions and cannot update knowledge items.",
      reason:
        "Detected at least two reject/request_rewrite feedback samples for the current tenant.",
      sourceSamples: rejectionOrRewriteSamples,
      createdAt,
    }),
    createProposalCandidate({
      context,
      proposals,
      proposalType: learningProposalTypes.RULE_SUGGESTION,
      title: "Review repeated rewrite requests before changing reply rules",
      summary:
        "Multiple rewrite requests may suggest a rule clarification. This proposal remains pending human review and cannot update merchant rules.",
      reason: "Detected at least two request_rewrite feedback samples for the current tenant.",
      sourceSamples: rewrites,
      createdAt,
    }),
  ].filter(Boolean);
};

const requireLearningProposalReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSALS,
    action: "learning_proposals.read",
    resourceType: "learning_proposals",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "learning_proposals"),
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSALS,
    resourceType: "learning_proposals",
  });
};

const requireLearningProposalReviewReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSAL_REVIEWS,
    action: "learning_proposal_reviews.read",
    resourceType: "learning_proposal_reviews",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "learning_proposal_reviews"),
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_PROPOSAL_REVIEWS,
    resourceType: "learning_proposal_reviews",
  });
};

const getLatestProposalReview = ({ reviews, learningProposalId }) =>
  reviews
    .filter((review) => review.learning_proposal_id === learningProposalId)
    .sort(sortByCreatedAtDesc)[0] ?? null;

const indexFeedbackSamplesByDecisionId = (samples) =>
  Object.fromEntries(samples.map((sample) => [sample.review_decision_id, sample]));

const attachSourceSamples = ({ proposal, samplesByDecisionId, latestReview }) => ({
  ...proposal,
  source_samples: proposal.source_decision_ids.map(
    (decisionId) => samplesByDecisionId[decisionId],
  ).filter(Boolean),
  human_review_required: true,
  approved: false,
  applied: false,
  apply_action_available: false,
  review_status:
    latestReview?.review_status ??
    proposal.review_status ??
    learningProposalReviewStatuses.PENDING_REVIEW,
  proposal_review_id: latestReview?.proposal_review_id ?? "",
  latest_review_decision: latestReview?.decision ?? "",
  latest_review_comment: latestReview?.comment ?? proposal.review_comment ?? "",
  latest_reviewed_by_user_id:
    latestReview?.reviewed_by_user_id ?? proposal.reviewed_by_user_id ?? "",
  latest_reviewed_at: latestReview?.created_at ?? proposal.reviewed_at ?? "",
  review_status_label:
    latestReview?.review_status_label ??
    "Pending human review; not approved, not applied, and no apply action exists.",
});

const attachReviewToProposal = ({ proposal, reviewRecord }) => {
  proposal.review_status = reviewRecord.review_status;
  proposal.last_proposal_review_id = reviewRecord.id;
  proposal.review_comment = reviewRecord.comment;
  proposal.reviewed_by_user_id = reviewRecord.reviewed_by_user_id;
  proposal.reviewed_at = reviewRecord.created_at;
  proposal.applied = false;
  proposal.apply_action_available = false;
  proposal.knowledge_updated = false;
  proposal.speech_samples_updated = false;
  proposal.rules_updated = false;
  proposal.merchant_config_updated = false;
  proposal.model_settings_updated = false;
  proposal.platform_message_sent = false;
};

const auditProposalReview = ({ audit, context, reviewRecord, proposal }) => {
  audit?.({
    tenant_id: context.tenant_id,
    user_id: context.user_id,
    action: "learning_proposal_reviews.recorded",
    resource_type: "learning_proposal_reviews",
    resource_id: reviewRecord.id,
    detail: {
      learning_proposal_id: proposal.id,
      decision: reviewRecord.decision,
      review_status: reviewRecord.review_status,
      proposal_preserved: true,
      approved_for_later_only:
        reviewRecord.decision === learningProposalReviewDecisions.APPROVE_FOR_LATER,
      applied: false,
      apply_action_available: false,
      knowledge_updated: false,
      merchant_config_updated: false,
      speech_samples_updated: false,
      rules_updated: false,
      model_settings_updated: false,
      platform_message_sent: false,
      real_model_network_called: false,
      real_training_started: false,
    },
  });
};

export const generatePendingLearningProposalDrafts = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const feedbackSamples = readTenantFeedbackSamples({
    context: authenticatedContext,
    store,
    audit,
  }).samples;
  const proposals = recordsFor(store, "learning_proposals");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_LEARNING_PROPOSALS,
    action: "learning_proposals.generate_drafts",
    resourceType: "learning_proposals",
    resourceId: "system_operation",
    audit,
  });

  const newProposals = buildProposalCandidates({
    context: authenticatedContext,
    feedbackSamples,
    proposals,
    createdAt,
  });

  proposals.push(...newProposals);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "learning_proposals.generated_drafts",
    resource_type: "learning_proposals",
    resource_id: "system_operation",
    detail: {
      generated_count: newProposals.length,
      source_feedback_sample_count: feedbackSamples.length,
      status: learningProposalStatuses.PENDING_REVIEW,
      approved: false,
      applied: false,
      knowledge_updated: false,
      merchant_config_updated: false,
      speech_samples_updated: false,
      rules_updated: false,
      model_settings_updated: false,
      platform_message_sent: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    generated_count: newProposals.length,
    proposals: newProposals,
    approved: false,
    applied: false,
    knowledge_updated: false,
    merchant_config_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    model_settings_updated: false,
    platform_message_sent: false,
  };
};

export const readTenantLearningProposalDrafts = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const proposals = requireLearningProposalReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const reviews = requireLearningProposalReviewReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const feedbackSamples = readTenantFeedbackSamples({
    context: authenticatedContext,
    store,
    audit,
  }).samples;
  const samplesByDecisionId = indexFeedbackSamplesByDecisionId(feedbackSamples);

  return {
    tenant_id: authenticatedContext.tenant_id,
    proposals: proposals
      .map((proposal) =>
        attachSourceSamples({
          proposal,
          samplesByDecisionId,
          latestReview: getLatestProposalReview({
            reviews,
            learningProposalId: proposal.id,
          }),
        }),
      )
      .sort(sortByCreatedAtDesc),
  };
};

export const readTenantLearningProposalReviews = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const reviews = requireLearningProposalReviewReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    reviews: reviews.sort(sortByCreatedAtDesc),
  };
};

export const recordLearningProposalReviewDecision = ({
  context,
  store,
  learningProposalId,
  decision,
  comment = "",
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedLearningProposalId = requireString(
    learningProposalId,
    "learningProposalId",
  );
  const normalizedDecision = requireProposalReviewDecision(decision);
  const normalizedComment = normalizeOptionalString(comment);
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  requireProposalReviewFields({
    decision: normalizedDecision,
    comment: normalizedComment,
  });

  const proposal = requireLearningProposalReadAccess({
    context: authenticatedContext,
    store,
    audit,
  }).find((record) => record.id === normalizedLearningProposalId);

  if (!proposal) {
    throw new Error("learning proposal was not found for the current tenant.");
  }

  const reviews = recordsFor(store, "learning_proposal_reviews");
  const reviewId = createScopedId(
    "proposal_review",
    [
      authenticatedContext.tenant_id,
      normalizedLearningProposalId,
      normalizedDecision,
      reviews.length + 1,
    ],
    reviews,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_LEARNING_PROPOSAL_REVIEWS,
    action: "learning_proposal_reviews.record",
    resourceType: "learning_proposal_reviews",
    resourceId: reviewId,
    audit,
  });

  const readModel = proposalReviewReadModel[normalizedDecision];
  const reviewRecord = {
    id: reviewId,
    proposal_review_id: reviewId,
    tenant_id: authenticatedContext.tenant_id,
    learning_proposal_id: proposal.id,
    decision: normalizedDecision,
    comment: normalizedComment,
    review_status: readModel.review_status,
    review_status_label: readModel.review_status_label,
    reviewed_by_user_id: authenticatedContext.user_id,
    created_at: normalizedCreatedAt,
    original_proposal_status: proposal.status,
    original_review_status:
      proposal.review_status ?? learningProposalReviewStatuses.PENDING_REVIEW,
    proposal_preserved: true,
    applied: false,
    apply_action_available: false,
    knowledge_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    merchant_config_updated: false,
    model_settings_updated: false,
    platform_message_sent: false,
    real_model_network_called: false,
    real_training_started: false,
  };

  reviews.push(reviewRecord);
  attachReviewToProposal({ proposal, reviewRecord });
  auditProposalReview({
    audit,
    context: authenticatedContext,
    reviewRecord,
    proposal,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    review: reviewRecord,
    proposal,
    approved_for_later:
      normalizedDecision === learningProposalReviewDecisions.APPROVE_FOR_LATER,
    applied: false,
    apply_action_available: false,
    knowledge_updated: false,
    merchant_config_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    model_settings_updated: false,
    platform_message_sent: false,
    real_model_network_called: false,
    real_training_started: false,
  };
};
