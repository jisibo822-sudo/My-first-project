import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

const reviewDecisionTypes = Object.freeze({
  ACCEPT: "accept",
  EDIT: "edit",
  REJECT: "reject",
  REQUEST_REWRITE: "request_rewrite",
});

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const normalizeText = (value) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";

const tokenize = (text) =>
  normalizeText(text)
    .split(/[\s,.;:!?，。！？；：、]+/)
    .map((token) => token.trim())
    .filter(Boolean);

const getWordCount = (text) => tokenize(text).length;

const getLengthBucket = (text) => {
  const count = getWordCount(text);

  if (count <= 10) {
    return "short";
  }

  if (count <= 22) {
    return "medium";
  }

  return "long";
};

const getPhrase = ({ text, fromEnd = false }) => {
  const tokens = tokenize(text);
  const selected = fromEnd ? tokens.slice(-6) : tokens.slice(0, 6);

  return selected.join(" ");
};

const countMatches = (text, pattern) => normalizeText(text).match(pattern)?.length ?? 0;

const getToneLabels = (text) => {
  const normalized = normalizeText(text).toLowerCase();
  const labels = [];

  if (countMatches(normalized, /thank|thanks|appreciate|please/g) > 0) {
    labels.push("polite");
  }

  if (countMatches(normalized, /verify|confirm|check|staff|review/g) > 0) {
    labels.push("staff_confirmed");
  }

  if (countMatches(normalized, /careful|first|before|later|next step/g) > 0) {
    labels.push("careful");
  }

  if (countMatches(normalized, /!|！/g) > 0) {
    labels.push("excited_punctuation");
  }

  if (labels.length === 0) {
    labels.push("plain");
  }

  return labels;
};

const createEvidenceRef = ({ decision, fieldName, label = "" }) => ({
  resource_type: "review_decisions",
  resource_id: decision.review_decision_id ?? decision.id,
  field_name: fieldName,
  label,
});

const pushCountedValue = (summary, value, evidenceRef) => {
  if (!value) {
    return;
  }

  const existing = summary.get(value) ?? {
    value,
    count: 0,
    evidence_refs: [],
  };

  existing.count += 1;
  existing.evidence_refs.push(evidenceRef);
  summary.set(value, existing);
};

const toSortedStats = (summary) =>
  [...summary.values()].sort(
    (left, right) =>
      right.count - left.count || left.value.localeCompare(right.value),
  );

const createReplacementSummary = (decision) => {
  const originalTokens = tokenize(decision.original_ai_text);
  const finalTokens = tokenize(decision.human_final_text || decision.edited_content);
  const maxLength = Math.max(originalTokens.length, finalTokens.length);
  const replacements = [];

  for (let index = 0; index < maxLength; index += 1) {
    const original = originalTokens[index] ?? "";
    const replacement = finalTokens[index] ?? "";

    if (
      original === "" ||
      replacement === "" ||
      original.toLowerCase() === replacement.toLowerCase()
    ) {
      continue;
    }

    replacements.push({
      from: original,
      to: replacement,
      index,
    });
  }

  return replacements.slice(0, 8);
};

const createToneDelta = (decision) => {
  const originalText = normalizeText(decision.original_ai_text);
  const finalText = normalizeText(decision.human_final_text || decision.edited_content);

  return {
    review_decision_id: decision.review_decision_id ?? decision.id,
    source_decision_id: decision.review_decision_id ?? decision.id,
    decision: decision.decision,
    original_length: originalText.length,
    human_final_length: finalText.length,
    character_delta: finalText.length - originalText.length,
    original_length_bucket: getLengthBucket(originalText),
    human_final_length_bucket: getLengthBucket(finalText),
    original_tone_labels: getToneLabels(originalText),
    human_final_tone_labels: getToneLabels(finalText),
    evidence_refs: [
      createEvidenceRef({
        decision,
        fieldName: "original_ai_text",
        label: "original AI wording",
      }),
      createEvidenceRef({
        decision,
        fieldName: "human_final_text",
        label: "human final wording",
      }),
    ],
  };
};

const createLearningCandidate = ({ decision, candidateType, candidateText }) => ({
  candidate_id: `stylecandidate_${decision.review_decision_id ?? decision.id}`,
  tenant_id: decision.tenant_id,
  candidate_type: candidateType,
  candidate_text: candidateText,
  source_decision_ids: [decision.review_decision_id ?? decision.id],
  evidence_refs: [
    createEvidenceRef({
      decision,
      fieldName:
        candidateType === "avoidance_note_candidate"
          ? "feedback_reason"
          : "human_final_text",
      label: decision.decision,
    }),
  ],
  status: "needs_human_review",
  style_reference_only: true,
  fact_source_allowed: false,
  training_used: false,
  vector_store_used: false,
  real_model_network_called: false,
  automatic_send_allowed: false,
  sent_replies_written: false,
  applied_to_speech_samples: false,
});

const createEmptyInsights = (tenantId) => ({
  tenant_id: tenantId,
  summary_status: "no_review_decisions",
  source_review_decision_count: 0,
  edited_decision_count: 0,
  accepted_decision_count: 0,
  rejected_or_rewrite_count: 0,
  common_replaced_expressions: [],
  adopted_opening_patterns: [],
  adopted_closing_patterns: [],
  rejection_rewrite_reason_summary: [],
  edit_length_and_tone_deltas: [],
  evidence_refs: [],
  evidence_notes: [
    "No current-tenant review decisions are available for style revision insight.",
    "This read model is a human-inspection boundary only and does not apply learning.",
  ],
  style_reference_only: true,
  fact_source_allowed: false,
  training_used: false,
  vector_store_used: false,
  real_model_network_called: false,
  automatic_send_allowed: false,
  sent_replies_written: false,
  applied_to_speech_samples: false,
  overrides_knowledge: false,
  overrides_safety_hooks: false,
});

export const buildStyleRevisionInsights = ({ tenantId, reviewDecisions }) => {
  if (reviewDecisions.length === 0) {
    return {
      style_revision_insights: createEmptyInsights(tenantId),
      style_learning_candidates: [],
    };
  }

  const replacements = new Map();
  const openings = new Map();
  const closings = new Map();
  const reasons = new Map();
  const evidenceRefs = [];
  const toneDeltas = [];
  const candidates = [];

  for (const decision of reviewDecisions) {
    evidenceRefs.push(
      createEvidenceRef({
        decision,
        fieldName: "decision",
        label: decision.decision,
      }),
    );

    if (
      [reviewDecisionTypes.ACCEPT, reviewDecisionTypes.EDIT].includes(
        decision.decision,
      ) &&
      normalizeText(decision.human_final_text || decision.edited_content) !== ""
    ) {
      const finalText = normalizeText(
        decision.human_final_text || decision.edited_content,
      );

      pushCountedValue(
        openings,
        getPhrase({ text: finalText }),
        createEvidenceRef({
          decision,
          fieldName: "human_final_text",
          label: "opening",
        }),
      );
      pushCountedValue(
        closings,
        getPhrase({ text: finalText, fromEnd: true }),
        createEvidenceRef({
          decision,
          fieldName: "human_final_text",
          label: "closing",
        }),
      );
      candidates.push(
        createLearningCandidate({
          decision,
          candidateType: "style_sample_candidate",
          candidateText: finalText,
        }),
      );
    }

    if (decision.decision === reviewDecisionTypes.EDIT) {
      for (const replacement of createReplacementSummary(decision)) {
        pushCountedValue(
          replacements,
          `${replacement.from} -> ${replacement.to}`,
          createEvidenceRef({
            decision,
            fieldName: "edited_content",
            label: `token_index_${replacement.index}`,
          }),
        );
      }

      toneDeltas.push(createToneDelta(decision));
    }

    if (
      [reviewDecisionTypes.REJECT, reviewDecisionTypes.REQUEST_REWRITE].includes(
        decision.decision,
      )
    ) {
      const reason = normalizeText(
        decision.feedback_reason ||
          decision.rejection_reason ||
          decision.rewrite_reason ||
          decision.comment,
      );

      pushCountedValue(
        reasons,
        reason,
        createEvidenceRef({
          decision,
          fieldName: "feedback_reason",
          label: decision.decision,
        }),
      );

      if (reason !== "") {
        candidates.push(
          createLearningCandidate({
            decision,
            candidateType: "avoidance_note_candidate",
            candidateText: reason,
          }),
        );
      }
    }
  }

  return {
    style_revision_insights: {
      tenant_id: tenantId,
      summary_status: "style_revision_insights_available",
      source_review_decision_count: reviewDecisions.length,
      edited_decision_count: reviewDecisions.filter(
        (decision) => decision.decision === reviewDecisionTypes.EDIT,
      ).length,
      accepted_decision_count: reviewDecisions.filter(
        (decision) => decision.decision === reviewDecisionTypes.ACCEPT,
      ).length,
      rejected_or_rewrite_count: reviewDecisions.filter((decision) =>
        [
          reviewDecisionTypes.REJECT,
          reviewDecisionTypes.REQUEST_REWRITE,
        ].includes(decision.decision),
      ).length,
      common_replaced_expressions: toSortedStats(replacements),
      adopted_opening_patterns: toSortedStats(openings),
      adopted_closing_patterns: toSortedStats(closings),
      rejection_rewrite_reason_summary: toSortedStats(reasons),
      edit_length_and_tone_deltas: toneDeltas,
      evidence_refs: evidenceRefs,
      evidence_notes: [
        "All insight items come from current-tenant review_decisions only.",
        "Candidates are read-only and require human review before any future use.",
        "Review decisions remain style references only and are not factual sources.",
      ],
      style_reference_only: true,
      fact_source_allowed: false,
      training_used: false,
      vector_store_used: false,
      real_model_network_called: false,
      automatic_send_allowed: false,
      sent_replies_written: false,
      applied_to_speech_samples: false,
      overrides_knowledge: false,
      overrides_safety_hooks: false,
    },
    style_learning_candidates: candidates,
  };
};

export const readTenantStyleRevisionInsights = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REVIEW_DECISIONS,
    action: "style_revision_insights.read",
    resourceType: "review_decisions",
    resourceId: "system_query",
    audit,
  });

  const reviewDecisions = selectTenantRecords({
    records: recordsFor(store, "review_decisions"),
    context: authenticatedContext,
    permission: permissions.READ_REVIEW_DECISIONS,
    resourceType: "review_decisions",
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    ...buildStyleRevisionInsights({
      tenantId: authenticatedContext.tenant_id,
      reviewDecisions,
    }),
    boundary_notes: [
      "Phase 6.3 reads review_decisions only.",
      "The output is a read-only candidate boundary and does not write speech samples, tone profiles, knowledge, rules, model settings, messages, or sent replies.",
    ],
    style_reference_only: true,
    fact_source_allowed: false,
    training_used: false,
    vector_store_used: false,
    real_model_network_called: false,
    automatic_send_allowed: false,
    sent_replies_written: false,
    applied_to_speech_samples: false,
    mock_read_model_only: true,
  };
};
