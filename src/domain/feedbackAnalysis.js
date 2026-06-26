import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";
import { reviewDecisionTypes } from "./reviewDecision.js";

const decisionTypes = Object.freeze(Object.values(reviewDecisionTypes));
const draftSources = Object.freeze(["manual", "mock_ai_suggestion"]);

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const createDecisionCounts = () =>
  Object.fromEntries(decisionTypes.map((decision) => [decision, 0]));

const createSourceBreakdown = () =>
  Object.fromEntries(
    draftSources.map((source) => [
      source,
      {
        total: 0,
        decision_counts: createDecisionCounts(),
        quality_metrics: createQualityMetrics(createDecisionCounts(), 0),
      },
    ]),
  );

const normalizeDraftSource = (source) =>
  draftSources.includes(source) ? source : "manual";

const ratio = (value, total) =>
  total === 0 ? 0 : Number((value / total).toFixed(4));

const createQualityMetrics = (decisionCounts, total) => ({
  accept_rate: ratio(decisionCounts[reviewDecisionTypes.ACCEPT], total),
  edit_rate: ratio(decisionCounts[reviewDecisionTypes.EDIT], total),
  reject_rate: ratio(decisionCounts[reviewDecisionTypes.REJECT], total),
  request_rewrite_rate: ratio(
    decisionCounts[reviewDecisionTypes.REQUEST_REWRITE],
    total,
  ),
});

const requireFeedbackReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REVIEW_DECISIONS,
    action: "feedback_analysis.read",
    resourceType: "review_decisions",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "review_decisions"),
    context: authenticatedContext,
    permission: permissions.READ_REVIEW_DECISIONS,
    resourceType: "review_decisions",
  });
};

const toFeedbackSample = (decision) => {
  const draftSource = normalizeDraftSource(decision.original_draft_source);

  return {
    sample_id: decision.id,
    review_decision_id: decision.review_decision_id ?? decision.id,
    tenant_id: decision.tenant_id,
    draft_id: decision.draft_id,
    candidate_id: decision.candidate_id ?? "",
    conversation_id: decision.conversation_id,
    draft_source: draftSource,
    decision: decision.decision,
    review_status: decision.review_status,
    feedback_status: decision.feedback_status,
    original_ai_text:
      decision.original_ai_text ?? decision.original_draft_content ?? "",
    human_final_text: decision.human_final_text ?? "",
    feedback_reason: decision.feedback_reason ?? decision.comment ?? "",
    rejection_reason: decision.rejection_reason ?? "",
    rewrite_reason: decision.rewrite_reason ?? "",
    mock_manual_message_id: decision.mock_manual_message_id ?? "",
    operator_user_id:
      decision.operator_user_id ?? decision.reviewed_by_user_id ?? "",
    original_draft_content: decision.original_draft_content ?? "",
    human_edited_content: decision.edited_content ?? "",
    review_comment: decision.comment ?? "",
    reviewed_by_user_id: decision.reviewed_by_user_id,
    created_at: decision.created_at,
    original_approval_status: decision.original_approval_status ?? "",
    preserves_original_draft: (decision.original_draft_content ?? "") !== "",
    editable_feedback_pair:
      decision.decision === reviewDecisionTypes.EDIT
        ? {
            original_draft_content: decision.original_draft_content ?? "",
            human_edited_content: decision.edited_content ?? "",
          }
        : null,
    future_learning_input: true,
    learning_applied: decision.learning_applied ?? false,
    knowledge_updated: decision.knowledge_updated ?? false,
    speech_samples_updated: false,
    rules_updated: false,
    model_config_updated: false,
    platform_message_sent: decision.platform_message_sent ?? false,
    sent_reply_created: decision.sent_reply_created ?? false,
    channel_adapter_called: decision.channel_adapter_called ?? false,
    real_model_network_called: decision.real_model_network_called ?? false,
    real_hooks_service_called: decision.real_hooks_service_called ?? false,
  };
};

export const readTenantFeedbackQualitySummary = ({
  context,
  store,
  audit,
}) => {
  const decisions = requireFeedbackReadAccess({ context, store, audit });
  const decision_counts = createDecisionCounts();
  const source_counts = Object.fromEntries(
    draftSources.map((source) => [source, 0]),
  );
  const source_breakdown = createSourceBreakdown();

  for (const decision of decisions) {
    if (!decisionTypes.includes(decision.decision)) {
      continue;
    }

    const draftSource = normalizeDraftSource(decision.original_draft_source);

    decision_counts[decision.decision] += 1;
    source_counts[draftSource] += 1;
    source_breakdown[draftSource].total += 1;
    source_breakdown[draftSource].decision_counts[decision.decision] += 1;
  }

  for (const source of draftSources) {
    source_breakdown[source].quality_metrics = createQualityMetrics(
      source_breakdown[source].decision_counts,
      source_breakdown[source].total,
    );
  }

  return {
    tenant_id: requireAuthenticatedContext(context).tenant_id,
    total_samples: decisions.length,
    decision_counts,
    source_counts,
    source_breakdown,
    quality_metrics: createQualityMetrics(decision_counts, decisions.length),
    learning_boundary: {
      future_learning_proposal_input: true,
      autonomous_learning_applied: false,
      knowledge_updated: false,
      speech_samples_updated: false,
      rules_updated: false,
      model_config_updated: false,
      platform_messages_sent: false,
    },
  };
};

export const readTenantFeedbackSamples = ({ context, store, audit }) => ({
  tenant_id: requireAuthenticatedContext(context).tenant_id,
  samples: requireFeedbackReadAccess({ context, store, audit })
    .map(toFeedbackSample)
    .sort((left, right) => right.created_at.localeCompare(left.created_at)),
});
