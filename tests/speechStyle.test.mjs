import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { createMockAiSuggestionDraft } from "../src/domain/aiSuggestion.js";
import { runMockReplySafetyCheck } from "../src/domain/replySafety.js";
import {
  readTenantStyleFeatureSummary,
  createSpeechSample,
  merchantToneProfileStatuses,
  readTenantMerchantToneProfiles,
  readTenantStyleApplicationContext,
  readTenantSpeechSamples,
  readTenantStyleReferenceBoundary,
  speechSampleStatuses,
  speechSampleTypes,
  updateSpeechSample,
  upsertMerchantToneProfile,
} from "../src/domain/speechStyle.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readWorkbenchConversationDetail,
} from "../src/domain/mockDataStore.js";

const findById = (records, id) => records.find((record) => record.id === id);

const login = ({ store, tenantId, userId, roleIds }) => {
  const tenant = findById(store.tenants, tenantId);
  const user = findById(store.users, userId);
  const roles = roleIds.map((roleId) => findById(store.roles, roleId));

  return createLoginSession({
    tenant,
    user,
    roles,
    session_id: `session_${userId}`,
    audit: (event) => appendAuditEvent(store, event),
  });
};

const auditToStore = (store) => (event) => appendAuditEvent(store, event);

test("speech samples and tone profiles read through tenant-scoped boundaries", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const alphaSamples = readTenantSpeechSamples({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const betaSamples = readTenantSpeechSamples({
    context: betaSession,
    store,
    audit: auditToStore(store),
  });
  const alphaProfiles = readTenantMerchantToneProfiles({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });

  assert.deepEqual(
    alphaSamples.map((sample) => sample.tenant_id),
    ["tenant_alpha"],
  );
  assert.deepEqual(
    betaSamples.map((sample) => sample.tenant_id),
    ["tenant_beta"],
  );
  assert.equal(alphaSamples[0].fact_source_allowed, false);
  assert.equal(alphaSamples[0].training_used, false);
  assert.equal(alphaSamples[0].vector_store_used, false);
  assert.equal(alphaProfiles[0].tenant_id, "tenant_alpha");
  assert.equal(alphaProfiles[0].style_only_not_fact, true);
  assert.equal(alphaProfiles[0].platform_message_sent, false);
});

test("admin can create and update speech samples without training or sending", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const sample = createSpeechSample({
    context: session,
    store,
    sampleText:
      "Thanks for waiting. I will ask staff to verify the record before confirming.",
    sourceLabel: "merchant style note",
    applicableScene: "record_check",
    sampleType: speechSampleTypes.APPROVED_REPLY,
    toneTags: ["patient", "careful"],
    recommendedPhrases: ["verify the record"],
    forbiddenPhrases: ["guaranteed"],
    status: speechSampleStatuses.DRAFT,
    createdAt: "2026-01-02T12:00:00.000Z",
    audit: auditToStore(store),
  });
  const updated = updateSpeechSample({
    context: session,
    store,
    speechSampleId: sample.id,
    patch: {
      status: speechSampleStatuses.ACTIVE,
      tone_tags: ["patient", "staff_confirmed"],
      style_only_not_fact: false,
    },
    updatedAt: "2026-01-02T12:05:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(updated.status, speechSampleStatuses.ACTIVE);
  assert.equal(updated.style_only_not_fact, true);
  assert.equal(updated.fact_source_allowed, false);
  assert.equal(updated.training_used, false);
  assert.equal(updated.platform_message_sent, false);
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "speech_samples.mock_updated" &&
        log.detail.fact_source_allowed === false &&
        log.detail.training_used === false &&
        log.detail.platform_message_sent === false,
    ),
  );
});

test("staff can read but cannot write speech samples or tone profiles", () => {
  const store = createMockDataStore();
  const staffSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  assert.equal(
    readTenantStyleReferenceBoundary({
      context: staffSession,
      store,
      audit: auditToStore(store),
    }).sample_count,
    1,
  );
  assert.throws(
    () =>
      createSpeechSample({
        context: staffSession,
        store,
        sampleText: "Not allowed",
        audit: auditToStore(store),
      }),
    /missing permission: speech_samples:write/,
  );
  assert.throws(
    () =>
      upsertMerchantToneProfile({
        context: staffSession,
        store,
        patch: { default_tone: "not allowed" },
        audit: auditToStore(store),
      }),
    /missing permission: merchant_tone_profiles:write/,
  );
});

test("tone profile upsert stays style-only and tenant-local", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const profile = upsertMerchantToneProfile({
    context: alphaSession,
    store,
    patch: {
      default_tone: "clear, warm, and verification-first",
      persona_notes: "Never turn style examples into facts.",
      recommended_expressions: ["I will verify first"],
      forbidden_expressions: ["guaranteed"],
      status: merchantToneProfileStatuses.ACTIVE,
      style_only_not_fact: false,
    },
    updatedAt: "2026-01-02T13:00:00.000Z",
    audit: auditToStore(store),
  });
  const betaProfile = readTenantStyleReferenceBoundary({
    context: betaSession,
    store,
    audit: auditToStore(store),
  }).merchant_tone_profile;

  assert.equal(profile.tenant_id, "tenant_alpha");
  assert.equal(profile.style_only_not_fact, true);
  assert.equal(profile.fact_source_allowed, false);
  assert.equal(profile.training_used, false);
  assert.equal(betaProfile.default_tone, "polite, friendly, and appointment-focused");
});

test("style reference boundary is visible in workbench but cannot override safety or facts", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const detail = readWorkbenchConversationDetail({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });

  assert.equal(detail.style_reference.tenant_id, "tenant_alpha");
  assert.equal(detail.style_reference.style_reference_only, true);
  assert.equal(detail.style_reference.fact_source_allowed, false);
  assert.equal(detail.style_reference.overrides_knowledge, false);
  assert.equal(detail.style_reference.overrides_safety_hooks, false);
  assert.equal(detail.style_reference.triggers_training, false);
  assert.equal(detail.style_reference.automatic_send_allowed, false);
  assert.equal(detail.style_reference.sent_replies_written, false);
  assert.equal(
    detail.style_reference.style_feature_summary.summary_status,
    "style_summary_available",
  );
  assert.equal(
    detail.style_reference.style_feature_summary.fact_source_allowed,
    false,
  );
  assert.equal(
    detail.style_reference.style_feature_summary.training_used,
    false,
  );
  assert.equal(detail.human_handling.requires_human_review, true);
  assert.equal(detail.human_handling.automatic_send_allowed, false);
});

test("style feature summary is tenant-scoped and evidence is traceable", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const alphaSummary = readTenantStyleFeatureSummary({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const betaSummary = readTenantStyleFeatureSummary({
    context: betaSession,
    store,
    audit: auditToStore(store),
  });

  assert.equal(alphaSummary.tenant_id, "tenant_alpha");
  assert.equal(alphaSummary.summary_status, "style_summary_available");
  assert.deepEqual(alphaSummary.sample_status_counts, { active: 1 });
  assert.deepEqual(
    alphaSummary.tone_tag_stats.map((stat) => stat.value),
    ["careful", "staff_confirmed", "warm"],
  );
  assert.equal(
    alphaSummary.tone_tag_stats[0].evidence_refs[0].resource_type,
    "speech_samples",
  );
  assert.equal(
    alphaSummary.tone_tag_stats[0].evidence_refs[0].resource_id,
    "speechsample_alpha_after_sales_warm",
  );
  assert.ok(
    alphaSummary.recommended_expression_stats.some(
      (stat) =>
        stat.value === "staff will confirm" &&
        stat.evidence_refs[0].resource_type === "merchant_tone_profiles",
    ),
  );
  assert.ok(
    alphaSummary.forbidden_expression_reminders.some(
      (stat) => stat.value === "refund immediately" && stat.count === 2,
    ),
  );
  assert.equal(
    alphaSummary.applicable_scene_coverage[0].value,
    "after_sales_record_triage",
  );
  assert.equal(alphaSummary.style_reference_only, true);
  assert.equal(alphaSummary.fact_source_allowed, false);
  assert.equal(alphaSummary.vector_store_used, false);
  assert.equal(alphaSummary.real_model_network_called, false);
  assert.equal(alphaSummary.automatic_send_allowed, false);
  assert.equal(alphaSummary.sent_replies_written, false);

  assert.equal(betaSummary.tenant_id, "tenant_beta");
  assert.equal(
    betaSummary.evidence_refs.some((ref) =>
      ref.resource_id.includes("alpha"),
    ),
    false,
  );
});

test("style feature summary returns safe empty state without samples or profile", () => {
  const store = createMockDataStore();
  store.speech_samples = store.speech_samples.filter(
    (sample) => sample.tenant_id !== "tenant_alpha",
  );
  store.merchant_tone_profiles = store.merchant_tone_profiles.filter(
    (profile) => profile.tenant_id !== "tenant_alpha",
  );
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const summary = readTenantStyleFeatureSummary({
    context: session,
    store,
    audit: auditToStore(store),
  });

  assert.equal(summary.summary_status, "no_active_style_samples");
  assert.equal(summary.sample_count, 0);
  assert.equal(summary.tone_profile_status, "none");
  assert.deepEqual(summary.tone_tag_stats, []);
  assert.deepEqual(summary.recommended_expression_stats, []);
  assert.deepEqual(summary.evidence_refs, []);
  assert.equal(summary.fact_source_allowed, false);
  assert.equal(summary.training_used, false);
  assert.equal(summary.automatic_send_allowed, false);
});

test("Phase 6.4 style data enters only the mock draft style context without side effects", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  upsertMerchantToneProfile({
    context: session,
    store,
    patch: {
      default_tone: "very playful",
      recommended_expressions: ["use this exact phrase"],
      status: merchantToneProfileStatuses.ACTIVE,
    },
    audit: auditToStore(store),
  });
  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.equal("style_reference_boundary" in result.draft.prompt_context, false);
  assert.equal("style_application_context" in result.draft.prompt_context, true);
  assert.equal("speech_samples" in result.draft.prompt_context, false);
  assert.equal("merchant_tone_profile" in result.draft.prompt_context, false);
  assert.equal(result.draft.style_application_context.fact_source_allowed, false);
  assert.equal(result.draft.style_application_context.training_used, false);
  assert.equal(result.draft.requires_human_review, true);
  assert.equal(result.draft.automatic_send_allowed, false);
  assert.equal(result.platform_message_sent, false);
  assert.equal(result.real_model_network_called, false);
  assert.equal(store.sent_replies, undefined);
});

test("Phase 6.4 style application context does not change facts, hooks, models, vectors, or sends", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const summary = readTenantStyleFeatureSummary({
    context: session,
    store,
    audit: auditToStore(store),
  });
  const result = createMockAiSuggestionDraft({
    context: session,
    store,
    conversationId: "conversation_alpha_after_sales",
    audit: auditToStore(store),
  });
  const safety = runMockReplySafetyCheck({
    context: session,
    store,
    draftId: result.draft.id,
    checkedAt: "2026-01-02T14:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(summary.style_reference_only, true);
  assert.equal(summary.fact_source_allowed, false);
  assert.equal("style_application_context" in result.draft.prompt_context, true);
  assert.equal("style_feature_summary" in result.draft.prompt_context, false);
  assert.equal("speech_samples" in result.draft.prompt_context, false);
  assert.equal("merchant_tone_profile" in result.draft.prompt_context, false);
  assert.equal(result.draft.style_application_context.overrides_knowledge, false);
  assert.equal(result.draft.style_application_context.overrides_safety_hooks, false);
  assert.equal(result.draft.context_sources_used[0].source_type, "knowledge_item");
  assert.equal(safety.result.requires_human_review, true);
  assert.equal(safety.result.automatic_send_allowed, false);
  assert.equal(safety.result.platform_message_sent, false);
  assert.equal(store.sent_replies, undefined);
  assert.equal(store.vector_store, undefined);
  assert.equal(store.training_jobs, undefined);

  const source = readFileSync("src/domain/speechStyle.js", "utf8");
  assert.doesNotMatch(source, /ModelProvider|VectorStore|fetch\(|sendMessage/);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
});

test("style application context summarizes applied and unused references safely", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const context = readTenantStyleApplicationContext({
    context: session,
    store,
    audit: auditToStore(store),
  });

  assert.equal(context.context_status, "style_references_applied_to_mock_draft");
  assert.ok(context.applied_style_references.length > 0);
  assert.ok(context.unused_style_references.length > 0);
  assert.equal(context.fact_source_allowed, false);
  assert.equal(context.human_review_required, true);
  assert.equal(context.automatic_send_allowed, false);
  assert.equal(context.sent_replies_written, false);
  assert.equal(context.training_used, false);
  assert.equal(context.vector_store_used, false);
  assert.equal(context.real_model_network_called, false);
});

test("speech style permissions are explicit", () => {
  assert.equal(permissions.READ_SPEECH_SAMPLES, "speech_samples:read");
  assert.equal(permissions.WRITE_SPEECH_SAMPLES, "speech_samples:write");
  assert.equal(
    permissions.READ_MERCHANT_TONE_PROFILES,
    "merchant_tone_profiles:read",
  );
  assert.equal(
    permissions.WRITE_MERCHANT_TONE_PROFILES,
    "merchant_tone_profiles:write",
  );
});
