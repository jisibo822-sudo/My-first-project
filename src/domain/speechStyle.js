import { createScopedId } from "./mockRecordIds.js";
import { readTenantStyleRevisionInsights } from "./styleRevisionInsights.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const speechSampleStatuses = Object.freeze({
  ACTIVE: "active",
  DRAFT: "draft",
  ARCHIVED: "archived",
});

export const speechSampleTypes = Object.freeze({
  MERCHANT_EXAMPLE: "merchant_example",
  APPROVED_REPLY: "approved_reply",
  OPENING: "opening",
  CLOSING: "closing",
  PROHIBITED_EXAMPLE: "prohibited_example",
});

export const merchantToneProfileStatuses = Object.freeze({
  ACTIVE: "active",
  DRAFT: "draft",
  ARCHIVED: "archived",
});

const editableSpeechSampleFields = Object.freeze([
  "sample_text",
  "source_label",
  "applicable_scene",
  "sample_type",
  "tone_tags",
  "recommended_phrases",
  "forbidden_phrases",
  "style_only_not_fact",
  "status",
]);

const editableToneProfileFields = Object.freeze([
  "default_tone",
  "persona_notes",
  "address_style",
  "emoji_policy",
  "punctuation_policy",
  "recommended_expressions",
  "forbidden_expressions",
  "style_only_not_fact",
  "status",
]);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const optionalString = (value) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : "";

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const normalizeTextList = (values, fieldName) => {
  if (values === undefined) {
    return [];
  }

  if (!Array.isArray(values)) {
    throw new Error(`${fieldName} must be an array.`);
  }

  return [...new Set(values.map((value) => requireString(value, fieldName)))];
};

const normalizeEnum = ({ value, fieldName, allowedValues, fallback }) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const normalized = requireString(value, fieldName);

  if (!allowedValues.includes(normalized)) {
    throw new Error(`${fieldName} is not supported.`);
  }

  return normalized;
};

const normalizeSpeechSample = (sample) => {
  const sampleType = normalizeEnum({
    value: sample.sample_type,
    fieldName: "sample_type",
    allowedValues: Object.values(speechSampleTypes),
    fallback: speechSampleTypes.MERCHANT_EXAMPLE,
  });
  const status = normalizeEnum({
    value: sample.status,
    fieldName: "status",
    allowedValues: Object.values(speechSampleStatuses),
    fallback: speechSampleStatuses.DRAFT,
  });

  return {
    ...sample,
    id: sample.speech_sample_id ?? sample.id,
    speech_sample_id: sample.speech_sample_id ?? sample.id,
    sample_text: requireString(sample.sample_text, "sample_text"),
    source_label: optionalString(sample.source_label),
    applicable_scene: optionalString(sample.applicable_scene),
    sample_type: sampleType,
    tone_tags: normalizeTextList(sample.tone_tags, "tone_tag"),
    recommended_phrases: normalizeTextList(
      sample.recommended_phrases,
      "recommended_phrase",
    ),
    forbidden_phrases: normalizeTextList(
      sample.forbidden_phrases,
      "forbidden_phrase",
    ),
    style_only_not_fact: sample.style_only_not_fact !== false,
    status,
    created_by_user_id: sample.created_by_user_id ?? "",
    updated_by_user_id: sample.updated_by_user_id ?? sample.created_by_user_id ?? "",
    created_at: sample.created_at ?? "",
    updated_at: sample.updated_at ?? sample.created_at ?? "",
    usable_for_style_reference:
      status === speechSampleStatuses.ACTIVE && sample.style_only_not_fact !== false,
    fact_source_allowed: false,
    training_used: false,
    vector_store_used: false,
    real_model_network_called: false,
    platform_message_sent: false,
  };
};

const normalizeToneProfile = (profile, tenantId) => {
  const status = normalizeEnum({
    value: profile.status,
    fieldName: "status",
    allowedValues: Object.values(merchantToneProfileStatuses),
    fallback: merchantToneProfileStatuses.DRAFT,
  });

  return {
    ...profile,
    id: profile.merchant_tone_profile_id ?? profile.id ?? "",
    merchant_tone_profile_id:
      profile.merchant_tone_profile_id ?? profile.id ?? "",
    tenant_id: profile.tenant_id ?? tenantId,
    default_tone: requireString(
      profile.default_tone ?? "careful and staff-confirmed",
      "default_tone",
    ),
    persona_notes: optionalString(profile.persona_notes),
    address_style: optionalString(profile.address_style),
    emoji_policy: optionalString(profile.emoji_policy),
    punctuation_policy: optionalString(profile.punctuation_policy),
    recommended_expressions: normalizeTextList(
      profile.recommended_expressions,
      "recommended_expression",
    ),
    forbidden_expressions: normalizeTextList(
      profile.forbidden_expressions,
      "forbidden_expression",
    ),
    style_only_not_fact: profile.style_only_not_fact !== false,
    status,
    created_by_user_id: profile.created_by_user_id ?? "",
    updated_by_user_id: profile.updated_by_user_id ?? profile.created_by_user_id ?? "",
    created_at: profile.created_at ?? "",
    updated_at: profile.updated_at ?? profile.created_at ?? "",
    usable_for_style_reference:
      status === merchantToneProfileStatuses.ACTIVE &&
      profile.style_only_not_fact !== false,
    fact_source_allowed: false,
    training_used: false,
    vector_store_used: false,
    real_model_network_called: false,
    platform_message_sent: false,
  };
};

const findCurrentTenantRawSpeechSample = ({ context, store, speechSampleId }) =>
  recordsFor(store, "speech_samples").find(
    (sample) =>
      sample.tenant_id === context.tenant_id &&
      (sample.speech_sample_id ?? sample.id) === speechSampleId,
  ) ?? null;

const findCurrentTenantRawToneProfile = ({ context, store }) => {
  const profiles = recordsFor(store, "merchant_tone_profiles").filter(
    (profile) => profile.tenant_id === context.tenant_id,
  );

  return (
    profiles.find((profile) => profile.status === merchantToneProfileStatuses.ACTIVE) ??
    profiles[0] ??
    null
  );
};

const findCurrentTenantToneProfile = ({ context, store, audit }) =>
  readTenantMerchantToneProfiles({ context, store, audit }).find(
    (profile) => profile.status === merchantToneProfileStatuses.ACTIVE,
  ) ??
  readTenantMerchantToneProfiles({ context, store, audit })[0] ??
  null;

const createEvidenceRef = ({ resourceType, resourceId, fieldName, label = "" }) => ({
  resource_type: resourceType,
  resource_id: resourceId,
  field_name: fieldName,
  label,
});

const createSampleEvidenceRef = (sample, fieldName) =>
  createEvidenceRef({
    resourceType: "speech_samples",
    resourceId: sample.id,
    fieldName,
    label: sample.source_label || sample.sample_type,
  });

const createToneProfileEvidenceRef = (profile, fieldName) =>
  createEvidenceRef({
    resourceType: "merchant_tone_profiles",
    resourceId: profile.id,
    fieldName,
    label: profile.status,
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

const countValuesWithEvidence = (records, getValues, getEvidenceRef) => {
  const summary = new Map();

  for (const record of records) {
    for (const value of getValues(record)) {
      pushCountedValue(summary, value, getEvidenceRef(record));
    }
  }

  return toSortedStats(summary);
};

const countScalarWithEvidence = (records, getValue, getEvidenceRef) =>
  countValuesWithEvidence(
    records,
    (record) => [getValue(record)].filter(Boolean),
    getEvidenceRef,
  );

const countStatuses = (records) =>
  records.reduce((summary, record) => {
    summary[record.status] = (summary[record.status] ?? 0) + 1;
    return summary;
  }, {});

const getSentencePattern = (sampleText) =>
  sampleText
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .join(" ");

const getSentenceLengthBucket = (sampleText) => {
  const wordCount = sampleText.split(/\s+/).filter(Boolean).length;

  if (wordCount <= 10) {
    return "short";
  }

  if (wordCount <= 22) {
    return "medium";
  }

  return "long";
};

const createEmptyStyleFeatureSummary = ({
  tenantId,
  speechSamples,
  toneProfile,
}) => ({
  tenant_id: tenantId,
  summary_status: "no_active_style_samples",
  sample_count: 0,
  total_sample_count: speechSamples.length,
  active_sample_count: 0,
  draft_sample_count: speechSamples.filter(
    (sample) => sample.status === speechSampleStatuses.DRAFT,
  ).length,
  archived_sample_count: speechSamples.filter(
    (sample) => sample.status === speechSampleStatuses.ARCHIVED,
  ).length,
  sample_status_counts: countStatuses(speechSamples),
  tone_profile_status: toneProfile?.status ?? "none",
  common_address_styles: [],
  common_sentence_patterns: [],
  sentence_length_buckets: [],
  tone_tag_stats: [],
  recommended_expression_stats: [],
  forbidden_expression_reminders: [],
  applicable_scene_coverage: [],
  sample_source_coverage: [],
  sample_type_coverage: [],
  evidence_refs: [],
  evidence_notes: [
    "No active speech samples are available for style summary.",
    "This read model is for human inspection only and is not injected into AI drafts.",
  ],
  style_reference_only: true,
  fact_source_allowed: false,
  training_used: false,
  vector_store_used: false,
  real_model_network_called: false,
  automatic_send_allowed: false,
  sent_replies_written: false,
  overrides_knowledge: false,
  overrides_safety_hooks: false,
});

const combineExpressionStats = ({ sampleStats, profileStats }) =>
  toSortedStats(
    [...sampleStats, ...profileStats].reduce((summary, stat) => {
      const existing = summary.get(stat.value) ?? {
        value: stat.value,
        count: 0,
        evidence_refs: [],
      };

      existing.count += stat.count;
      existing.evidence_refs.push(...stat.evidence_refs);
      summary.set(stat.value, existing);
      return summary;
    }, new Map()),
  );

const firstStatValue = (stats) => stats[0]?.value ?? "";

const createStyleContextReference = ({ ref, usageStatus, usageReason }) => ({
  resource_type: ref.resource_type,
  resource_id: ref.resource_id,
  field_name: ref.field_name,
  label: ref.label,
  usage_status: usageStatus,
  usage_reason: usageReason,
  fact_source_allowed: false,
});

export const buildStyleFeatureSummary = ({
  tenantId,
  speechSamples,
  toneProfile,
}) => {
  const activeSamples = speechSamples.filter(
    (sample) => sample.usable_for_style_reference,
  );
  const activeToneProfiles =
    toneProfile?.usable_for_style_reference ? [toneProfile] : [];

  if (activeSamples.length === 0 && activeToneProfiles.length === 0) {
    return createEmptyStyleFeatureSummary({
      tenantId,
      speechSamples,
      toneProfile,
    });
  }

  const recommendedSampleStats = countValuesWithEvidence(
    activeSamples,
    (sample) => sample.recommended_phrases,
    (sample) => createSampleEvidenceRef(sample, "recommended_phrases"),
  );
  const recommendedProfileStats = countValuesWithEvidence(
    activeToneProfiles,
    (profile) => profile.recommended_expressions,
    (profile) =>
      createToneProfileEvidenceRef(profile, "recommended_expressions"),
  );
  const forbiddenSampleStats = countValuesWithEvidence(
    activeSamples,
    (sample) => sample.forbidden_phrases,
    (sample) => createSampleEvidenceRef(sample, "forbidden_phrases"),
  );
  const forbiddenProfileStats = countValuesWithEvidence(
    activeToneProfiles,
    (profile) => profile.forbidden_expressions,
    (profile) => createToneProfileEvidenceRef(profile, "forbidden_expressions"),
  );
  const commonAddressStyles = countScalarWithEvidence(
    activeToneProfiles,
    (profile) => profile.address_style,
    (profile) => createToneProfileEvidenceRef(profile, "address_style"),
  );
  const evidenceRefs = [
    ...activeSamples.map((sample) => createSampleEvidenceRef(sample, "sample_text")),
    ...activeToneProfiles.map((profile) =>
      createToneProfileEvidenceRef(profile, "default_tone"),
    ),
  ];

  return {
    tenant_id: tenantId,
    summary_status: "style_summary_available",
    sample_count: activeSamples.length,
    total_sample_count: speechSamples.length,
    active_sample_count: activeSamples.length,
    draft_sample_count: speechSamples.filter(
      (sample) => sample.status === speechSampleStatuses.DRAFT,
    ).length,
    archived_sample_count: speechSamples.filter(
      (sample) => sample.status === speechSampleStatuses.ARCHIVED,
    ).length,
    sample_status_counts: countStatuses(speechSamples),
    tone_profile_status: toneProfile?.status ?? "none",
    common_address_styles: commonAddressStyles,
    common_sentence_patterns: countScalarWithEvidence(
      activeSamples,
      (sample) => getSentencePattern(sample.sample_text),
      (sample) => createSampleEvidenceRef(sample, "sample_text"),
    ),
    sentence_length_buckets: countScalarWithEvidence(
      activeSamples,
      (sample) => getSentenceLengthBucket(sample.sample_text),
      (sample) => createSampleEvidenceRef(sample, "sample_text"),
    ),
    tone_tag_stats: countValuesWithEvidence(
      activeSamples,
      (sample) => sample.tone_tags,
      (sample) => createSampleEvidenceRef(sample, "tone_tags"),
    ),
    recommended_expression_stats: combineExpressionStats({
      sampleStats: recommendedSampleStats,
      profileStats: recommendedProfileStats,
    }),
    forbidden_expression_reminders: combineExpressionStats({
      sampleStats: forbiddenSampleStats,
      profileStats: forbiddenProfileStats,
    }),
    applicable_scene_coverage: countScalarWithEvidence(
      activeSamples,
      (sample) => sample.applicable_scene || sample.sample_type,
      (sample) => createSampleEvidenceRef(sample, "applicable_scene"),
    ),
    sample_source_coverage: countScalarWithEvidence(
      activeSamples,
      (sample) => sample.source_label || "source not configured",
      (sample) => createSampleEvidenceRef(sample, "source_label"),
    ),
    sample_type_coverage: countScalarWithEvidence(
      activeSamples,
      (sample) => sample.sample_type,
      (sample) => createSampleEvidenceRef(sample, "sample_type"),
    ),
    evidence_refs: evidenceRefs,
    evidence_notes: [
      "All summary items come from current-tenant active speech samples or active merchant tone profile fields.",
      "Forbidden expression reminders are style reminders only and do not replace merchant prohibited rules or Hooks.",
      "This read model is for human inspection only and is not injected into AI drafts.",
    ],
    style_reference_only: true,
    fact_source_allowed: false,
    training_used: false,
    vector_store_used: false,
    real_model_network_called: false,
    automatic_send_allowed: false,
    sent_replies_written: false,
    overrides_knowledge: false,
    overrides_safety_hooks: false,
  };
};

export const readTenantSpeechSamples = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  return selectTenantRecords({
    records: recordsFor(store, "speech_samples"),
    context: authenticatedContext,
    permission: permissions.READ_SPEECH_SAMPLES,
    resourceType: "speech_samples",
    audit,
  }).map(normalizeSpeechSample);
};

export const readTenantMerchantToneProfiles = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  return selectTenantRecords({
    records: recordsFor(store, "merchant_tone_profiles"),
    context: authenticatedContext,
    permission: permissions.READ_MERCHANT_TONE_PROFILES,
    resourceType: "merchant_tone_profiles",
    audit,
  }).map((profile) =>
    normalizeToneProfile(profile, authenticatedContext.tenant_id),
  );
};

export const createSpeechSample = ({
  context,
  store,
  sampleText,
  sourceLabel = "",
  applicableScene = "",
  sampleType = speechSampleTypes.MERCHANT_EXAMPLE,
  toneTags = [],
  recommendedPhrases = [],
  forbiddenPhrases = [],
  status = speechSampleStatuses.DRAFT,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const samples = recordsFor(store, "speech_samples");
  const id = createScopedId(
    "speechsample",
    [authenticatedContext.tenant_id, samples.length + 1],
    samples,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_SPEECH_SAMPLES,
    action: "speech_samples.create",
    resourceType: "speech_samples",
    resourceId: id,
    audit,
  });

  const sample = normalizeSpeechSample({
    id,
    speech_sample_id: id,
    tenant_id: authenticatedContext.tenant_id,
    sample_text: sampleText,
    source_label: sourceLabel,
    applicable_scene: applicableScene,
    sample_type: sampleType,
    tone_tags: toneTags,
    recommended_phrases: recommendedPhrases,
    forbidden_phrases: forbiddenPhrases,
    style_only_not_fact: true,
    status,
    created_by_user_id: authenticatedContext.user_id,
    updated_by_user_id: authenticatedContext.user_id,
    created_at: requireString(createdAt, "createdAt"),
    updated_at: requireString(createdAt, "createdAt"),
  });

  samples.push(sample);
  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "speech_samples.mock_created",
    resource_type: "speech_samples",
    resource_id: sample.id,
    detail: {
      status: sample.status,
      sample_type: sample.sample_type,
      style_only_not_fact: true,
      fact_source_allowed: false,
      training_used: false,
      vector_store_used: false,
      real_model_network_called: false,
      platform_message_sent: false,
    },
  });

  return sample;
};

export const updateSpeechSample = ({
  context,
  store,
  speechSampleId,
  patch,
  updatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedSpeechSampleId = requireString(speechSampleId, "speechSampleId");
  const rawSample = findCurrentTenantRawSpeechSample({
    context: authenticatedContext,
    store,
    speechSampleId: normalizedSpeechSampleId,
  });

  if (!rawSample) {
    throw new Error("speech sample was not found for the current tenant.");
  }

  const visibleSample = normalizeSpeechSample(rawSample);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_SPEECH_SAMPLES,
    action: "speech_samples.update",
    resourceType: "speech_samples",
    resourceId: normalizedSpeechSampleId,
    record: visibleSample,
    audit,
  });

  const nextSample = { ...visibleSample };

  for (const field of editableSpeechSampleFields) {
    if (!(field in patch)) {
      continue;
    }

    nextSample[field] = patch[field];
  }

  nextSample.style_only_not_fact = true;
  nextSample.updated_by_user_id = authenticatedContext.user_id;
  nextSample.updated_at = requireString(updatedAt, "updatedAt");

  Object.assign(rawSample, normalizeSpeechSample(nextSample));
  const updatedSample = normalizeSpeechSample(rawSample);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "speech_samples.mock_updated",
    resource_type: "speech_samples",
    resource_id: updatedSample.id,
    detail: {
      updated_fields: editableSpeechSampleFields.filter((field) => field in patch),
      style_only_not_fact: true,
      fact_source_allowed: false,
      training_used: false,
      vector_store_used: false,
      real_model_network_called: false,
      platform_message_sent: false,
    },
  });

  return updatedSample;
};

export const upsertMerchantToneProfile = ({
  context,
  store,
  patch,
  updatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new Error("patch is required.");
  }

  const profiles = recordsFor(store, "merchant_tone_profiles");
  const existingProfile = findCurrentTenantRawToneProfile({
    context: authenticatedContext,
    store,
  });
  const id =
    existingProfile?.id ??
    createScopedId(
      "toneprofile",
      [authenticatedContext.tenant_id, profiles.length + 1],
      profiles,
    );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_MERCHANT_TONE_PROFILES,
    action: "merchant_tone_profiles.upsert",
    resourceType: "merchant_tone_profiles",
    resourceId: id,
    record: existingProfile ?? undefined,
    audit,
  });

  const nextProfile = {
    ...(existingProfile ?? {
      id,
      merchant_tone_profile_id: id,
      tenant_id: authenticatedContext.tenant_id,
      default_tone: "careful and staff-confirmed",
      status: merchantToneProfileStatuses.DRAFT,
      created_by_user_id: authenticatedContext.user_id,
      created_at: requireString(updatedAt, "updatedAt"),
    }),
  };

  for (const field of editableToneProfileFields) {
    if (!(field in patch)) {
      continue;
    }

    nextProfile[field] = patch[field];
  }

  nextProfile.style_only_not_fact = true;
  nextProfile.updated_by_user_id = authenticatedContext.user_id;
  nextProfile.updated_at = requireString(updatedAt, "updatedAt");

  const normalizedProfile = normalizeToneProfile(
    nextProfile,
    authenticatedContext.tenant_id,
  );

  if (existingProfile) {
    Object.assign(existingProfile, normalizedProfile);
  } else {
    profiles.push(normalizedProfile);
  }

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "merchant_tone_profiles.mock_upserted",
    resource_type: "merchant_tone_profiles",
    resource_id: normalizedProfile.id,
    detail: {
      updated_fields: editableToneProfileFields.filter((field) => field in patch),
      style_only_not_fact: true,
      fact_source_allowed: false,
      training_used: false,
      vector_store_used: false,
      real_model_network_called: false,
      platform_message_sent: false,
    },
  });

  return normalizedProfile;
};

export const readTenantStyleFeatureSummary = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const speechSamples = readTenantSpeechSamples({
    context: authenticatedContext,
    store,
    audit,
  });
  const toneProfile = findCurrentTenantToneProfile({
    context: authenticatedContext,
    store,
    audit,
  });

  return buildStyleFeatureSummary({
    tenantId: authenticatedContext.tenant_id,
    speechSamples,
    toneProfile,
  });
};

export const readTenantStyleReferenceBoundary = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const speechSamples = readTenantSpeechSamples({
    context: authenticatedContext,
    store,
    audit,
  });
  const toneProfile = findCurrentTenantToneProfile({
    context: authenticatedContext,
    store,
    audit,
  });
  const activeSamples = speechSamples.filter(
    (sample) => sample.usable_for_style_reference,
  );
  const featureSummary = buildStyleFeatureSummary({
    tenantId: authenticatedContext.tenant_id,
    speechSamples,
    toneProfile,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    speech_samples: activeSamples,
    merchant_tone_profile: toneProfile,
    sample_count: activeSamples.length,
    style_feature_summary: featureSummary,
    boundary_notes: [
      "Speech samples and merchant tone profiles are style references only.",
      "They must not be treated as factual knowledge, safety overrides, training data, vectors, embeddings, or sending permission.",
    ],
    future_extension_slots: [
      "future_style_prompt_context",
      "future_human_reviewed_learning_proposal",
    ],
    style_reference_only: true,
    fact_source_allowed: false,
    overrides_knowledge: false,
    overrides_safety_hooks: false,
    triggers_training: false,
    training_used: false,
    embedding_used: false,
    vector_store_used: false,
    real_model_network_called: false,
    external_hooks_called: false,
    platform_message_sent: false,
    automatic_send_allowed: false,
    sent_replies_written: false,
    mock_read_model_only: true,
  };
};

export const readTenantStyleApplicationContext = ({
  context,
  store,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const styleBoundary = readTenantStyleReferenceBoundary({
    context: authenticatedContext,
    store,
    audit,
  });
  const revisionBoundary = readTenantStyleRevisionInsights({
    context: authenticatedContext,
    store,
    audit,
  });
  const summary = styleBoundary.style_feature_summary;
  const toneProfile = styleBoundary.merchant_tone_profile;
  const appliedRefs = [
    ...(summary.common_address_styles[0]?.evidence_refs ?? []),
    ...(summary.recommended_expression_stats[0]?.evidence_refs ?? []),
    ...(summary.common_sentence_patterns[0]?.evidence_refs ?? []),
    ...(toneProfile
      ? [
          createToneProfileEvidenceRef(toneProfile, "default_tone"),
          createToneProfileEvidenceRef(toneProfile, "punctuation_policy"),
        ]
      : []),
  ].map((ref) =>
    createStyleContextReference({
      ref,
      usageStatus: "applied_to_mock_draft_wording",
      usageReason:
        "Used only for local deterministic wording style; not a factual source and not a safety override.",
    }),
  );
  const unusedForbiddenRefs = summary.forbidden_expression_reminders.flatMap((stat) =>
    stat.evidence_refs.map((ref) =>
      createStyleContextReference({
        ref,
        usageStatus: "not_applied_to_mock_draft",
        usageReason:
          "Forbidden style reminders are displayed for human review and do not replace merchant prohibited rules or Hooks.",
      }),
    ),
  );
  const unusedRevisionRefs =
    revisionBoundary.style_revision_insights.evidence_refs.map((ref) =>
      createStyleContextReference({
        ref,
        usageStatus: "not_applied_to_mock_draft",
        usageReason:
          "Human revision insights remain read-only learning candidates and require human review before future application.",
      }),
    );
  const hasAppliedStyle = appliedRefs.length > 0;

  return {
    tenant_id: authenticatedContext.tenant_id,
    context_status: hasAppliedStyle
      ? "style_references_applied_to_mock_draft"
      : "no_style_references_available",
    applied_opening:
      firstStatValue(summary.recommended_expression_stats) ||
      (toneProfile?.default_tone ? "We have received your message" : ""),
    address_style: firstStatValue(summary.common_address_styles),
    sentence_pattern: firstStatValue(summary.common_sentence_patterns),
    default_tone: toneProfile?.default_tone ?? "",
    persona_notes: toneProfile?.persona_notes ?? "",
    punctuation_policy: toneProfile?.punctuation_policy ?? "",
    emoji_policy: toneProfile?.emoji_policy ?? "",
    applied_style_references: appliedRefs,
    unused_style_references: [...unusedForbiddenRefs, ...unusedRevisionRefs],
    style_reference_summary: {
      style_feature_summary_status: summary.summary_status,
      style_revision_insights_status:
        revisionBoundary.style_revision_insights.summary_status,
      active_speech_sample_count: summary.active_sample_count,
      applied_reference_count: appliedRefs.length,
      unused_reference_count: unusedForbiddenRefs.length + unusedRevisionRefs.length,
    },
    human_review_required: true,
    automatic_send_allowed: false,
    sent_replies_written: false,
    training_used: false,
    vector_store_used: false,
    real_model_network_called: false,
    fact_source_allowed: false,
    overrides_knowledge: false,
    overrides_safety_hooks: false,
    style_reference_only: true,
    application_notes: hasAppliedStyle
      ? [
          "Style references are applied only to the local deterministic Mock AI draft wording.",
          "Facts still come from tenant knowledge/context sources and merchant variables.",
          "Staff must confirm the draft before any customer-facing use.",
        ]
      : [
          "No active tenant style references were available; the Mock AI draft used the safe default wording.",
          "Staff must confirm the draft before any customer-facing use.",
        ],
  };
};
