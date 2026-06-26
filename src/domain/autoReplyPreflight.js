import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";
import { readActiveManualPriorityMarksForContext } from "./manualPriorityMarks.js";

export const lowRiskIntentCodes = Object.freeze({
  BOOKING: "booking",
  ADDRESS_HOURS: "address_hours",
  SERVICE_SCOPE: "service_scope",
  FAQ: "faq",
});

const neverSendFlags = Object.freeze({
  automatic_send_allowed: false,
  real_platform_send_allowed: false,
  sent_replies_written: false,
  human_review_required: true,
  execution_blocked: true,
});

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const protectedTenantSelect = ({
  context,
  store,
  permission,
  resourceType,
  action,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission,
    action,
    resourceType,
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, resourceType),
    context: authenticatedContext,
    permission,
    resourceType,
  });
};

export const readTenantLowRiskIntentAllowlists = ({
  context,
  store,
  audit,
}) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_LOW_RISK_INTENT_ALLOWLISTS,
    resourceType: "low_risk_intent_allowlists",
    action: "low_risk_intent_allowlists.read",
    audit,
  }).map((allowlist) => ({
    ...allowlist,
    ...neverSendFlags,
    read_only: true,
    phase: "Phase 7.1",
  }));

const latestByCreatedAt = (records) =>
  [...records].sort((left, right) =>
    (right.checked_at ?? right.created_at ?? "").localeCompare(
      left.checked_at ?? left.created_at ?? "",
    ),
  )[0] ?? null;

const normalizeIntent = ({ draft, conversation }) =>
  (draft.candidate_intent || conversation?.intent || "").trim().toLowerCase();

const contextSourceCategory = (source) =>
  source.knowledge_category ?? source.category ?? "";

const sourceId = (source) =>
  source.source_id ?? source.knowledge_item_id ?? source.id ?? "";

const createReason = ({ code, severity = "block", message, source }) => ({
  code,
  severity,
  message,
  source,
});

const allowlistEntryForIntent = ({ allowlists, intent }) =>
  allowlists
    .flatMap((allowlist) =>
      (allowlist.allowed_intents ?? []).map((entry) => ({
        allowlist_id: allowlist.id,
        ...entry,
      })),
    )
    .find((entry) => entry.status === "active" && entry.intent === intent) ??
  null;

const hasAllowedFactBasis = ({ draft, allowlistEntry }) => {
  const categories = new Set(
    allowlistEntry?.allowed_knowledge_categories ?? [],
  );

  if (categories.size === 0) {
    return false;
  }

  return (draft.context_sources ?? []).some((source) =>
    categories.has(contextSourceCategory(source)),
  );
};

const hasHighRiskSignal = ({ draft, hookResult, conversation, customer }) =>
  hookResult?.risk_level === "high" ||
  hookResult?.risk_scene_status === "block" ||
  hookResult?.prohibited_rule_status === "block" ||
  conversation?.risk_level === "high" ||
  customer?.risk_level === "high" ||
  ["refund", "complaint", "bad_review", "amount_dispute"].some((category) =>
    (hookResult?.risk_categories ?? []).includes(category),
  ) ||
  /refund|complaint|bad\s*review|amount dispute|\u9000\u6b3e|\u6295\u8bc9|\u5dee\u8bc4|\u91d1\u989d\u4e89\u8bae/i.test(
    [draft.content, conversation?.last_message_preview].filter(Boolean).join(" "),
  );

const buildFailureReasons = ({
  intent,
  allowlistEntry,
  draft,
  hookResult,
  tenantConfig,
  conversation,
  customer,
  manualPriorityMarks,
}) => {
  const reasons = [];
  const hooksPassed =
    hookResult?.status === "pass" &&
    hookResult?.fact_check_status === "pass" &&
    hookResult?.prohibited_rule_status === "pass" &&
    hookResult?.risk_scene_status === "pass";

  if (!hookResult) {
    reasons.push(
      createReason({
        code: "phase_5_hooks_missing",
        message:
          "Phase 5 local Mock Hooks result is missing; automatic-reply preflight cannot pass.",
        source: "hook_results",
      }),
    );
  } else if (!hooksPassed) {
    reasons.push(
      createReason({
        code: "phase_5_hooks_block",
        message:
          "Phase 5 Hooks did not fully pass; this blocks low-risk automatic-reply eligibility before allowlist checks.",
        source: "hook_results",
      }),
    );
  }

  if (hasHighRiskSignal({ draft, hookResult, conversation, customer })) {
    reasons.push(
      createReason({
        code: "high_risk_or_prohibited_scene",
        message:
          "High-risk, prohibited, complaint, refund, bad-review, or amount-dispute signal cannot enter the low-risk auto-reply path.",
        source: "phase_5_hooks_and_context",
      }),
    );
  }

  if (!allowlistEntry) {
    reasons.push(
      createReason({
        code: "intent_not_in_low_risk_allowlist",
        message:
          "The current intent is not active in this tenant's low-risk intent allowlist.",
        source: "low_risk_intent_allowlists",
      }),
    );
  }

  if (!hasAllowedFactBasis({ draft, allowlistEntry })) {
    reasons.push(
      createReason({
        code: "phase_4_fact_basis_missing",
        message:
          "No Phase 4 tenant knowledge context source matches the allowlisted intent categories.",
        source: "reply_drafts.context_sources",
      }),
    );
  }

  if (tenantConfig?.auto_reply_enabled !== true) {
    reasons.push(
      createReason({
        code: "tenant_auto_reply_switch_readonly_or_off",
        message:
          "Tenant auto-reply switch is missing, read-only, or off for this preflight.",
        source: "tenant_configs.auto_reply_enabled",
      }),
    );
  }

  if (
    conversation?.manual_priority ||
    customer?.manual_priority ||
    manualPriorityMarks.length > 0
  ) {
    reasons.push(
      createReason({
        code: "manual_priority_required",
        message:
          "Current customer or conversation has an active manual-priority mark; human review remains required and automatic reply remains blocked.",
        source: "manual_priority_marks",
      }),
    );
  }

  reasons.push(
    createReason({
      code: "phase_7_1_read_only_execution_gate",
      severity: "info",
      message:
        "Phase 7.1 only displays read-only preflight results. Automatic and real platform sending are explicitly blocked.",
      source: "phase_7_1_gate",
    }),
  );

  return reasons;
};

export const readAutomaticReplyPreflightForDraft = ({
  context,
  store,
  draftId,
  checkedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedDraftId = requireString(draftId, "draftId");
  const normalizedCheckedAt = requireString(checkedAt, "checkedAt");
  const drafts = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_REPLY_DRAFTS,
    resourceType: "reply_drafts",
    action: "reply_drafts.read_auto_reply_preflight_source",
    audit,
  });
  const draft = drafts.find((record) => record.id === normalizedDraftId);

  if (!draft) {
    throw new Error("reply draft was not found for the current tenant.");
  }

  const conversations = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_CONVERSATIONS,
    resourceType: "conversations",
    action: "conversations.read_auto_reply_preflight_source",
    audit,
  });
  const customers = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_CUSTOMERS,
    resourceType: "customers",
    action: "customers.read_auto_reply_preflight_source",
    audit,
  });
  const hookResults = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_HOOK_RESULTS,
    resourceType: "hook_results",
    action: "hook_results.read_auto_reply_preflight_source",
    audit,
  });
  const tenantConfigs = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_TENANT_CONFIGS,
    resourceType: "tenant_configs",
    action: "tenant_configs.read_auto_reply_preflight_source",
    audit,
  });
  const allowlists = readTenantLowRiskIntentAllowlists({
    context: authenticatedContext,
    store,
    audit,
  });
  const conversation =
    conversations.find((record) => record.id === draft.conversation_id) ?? null;
  const customer =
    customers.find((record) => record.id === conversation?.customer_id) ?? null;
  const manualPriorityMarks = readActiveManualPriorityMarksForContext({
    context: authenticatedContext,
    store,
    customerId: customer?.id ?? "",
    conversationId: conversation?.id ?? "",
    audit,
  });
  const hookResult = latestByCreatedAt(
    hookResults.filter((record) => record.draft_id === draft.id),
  );
  const tenantConfig = tenantConfigs[0] ?? null;
  const intent = normalizeIntent({ draft, conversation });
  const allowlistEntry = allowlistEntryForIntent({ allowlists, intent });
  const factBasisAvailable = hasAllowedFactBasis({ draft, allowlistEntry });
  const failureReasons = buildFailureReasons({
    intent,
    allowlistEntry,
    draft,
    hookResult,
    tenantConfig,
    conversation,
    customer,
    manualPriorityMarks,
  });
  const blockingReasons = failureReasons.filter(
    (reason) => reason.severity !== "info",
  );
  const allPreconditionsPassExceptExecutionGate =
    blockingReasons.length === 0 &&
    allowlistEntry !== null &&
    factBasisAvailable &&
    hookResult?.status === "pass";

  return {
    preflight_id: `auto_preflight_${authenticatedContext.tenant_id}_${draft.id}`,
    tenant_id: authenticatedContext.tenant_id,
    draft_id: draft.id,
    conversation_id: draft.conversation_id,
    phase: "Phase 7.1",
    preflight_status: allPreconditionsPassExceptExecutionGate
      ? "qualified_but_execution_blocked"
      : "blocked_before_execution",
    intent,
    intent_in_low_risk_allowlist: allowlistEntry !== null,
    matched_allowlist_id: allowlistEntry?.allowlist_id ?? "",
    matched_allowlist_entry: allowlistEntry,
    allowed_knowledge_categories:
      allowlistEntry?.allowed_knowledge_categories ?? [],
    phase_4_fact_basis_available: factBasisAvailable,
    phase_4_fact_basis_context_source_ids: (draft.context_sources ?? [])
      .filter((source) =>
        (allowlistEntry?.allowed_knowledge_categories ?? []).includes(
          contextSourceCategory(source),
        ),
      )
      .map(sourceId),
    phase_5_hooks_status: hookResult?.status ?? "missing",
    phase_5_hooks_passed: hookResult?.status === "pass",
    phase_5_hooks_result_id: hookResult?.id ?? "",
    phase_5_fact_check_status: hookResult?.fact_check_status ?? "missing",
    phase_5_prohibited_rule_status:
      hookResult?.prohibited_rule_status ?? "missing",
    phase_5_risk_scene_status: hookResult?.risk_scene_status ?? "missing",
    tenant_auto_reply_switch_readonly: true,
    tenant_auto_reply_enabled: tenantConfig?.auto_reply_enabled === true,
    manual_priority_required:
      Boolean(conversation?.manual_priority) ||
      Boolean(customer?.manual_priority) ||
      manualPriorityMarks.length > 0,
    manual_priority_mark_sources: manualPriorityMarks,
    manual_priority_mark_reason_codes: manualPriorityMarks.map(
      (mark) => "manual_priority_required",
    ),
    manual_priority_mark_reasons: manualPriorityMarks.map((mark) => mark.reason),
    manual_priority_mark_levels: manualPriorityMarks.map((mark) => mark.level),
    failure_reasons: failureReasons,
    failure_reason_codes: failureReasons.map((reason) => reason.code),
    human_review_reason:
      "Human review is required in Phase 7.1 even when low-risk preconditions appear to pass.",
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    messages_written: false,
    queue_created: false,
    worker_created: false,
    external_hooks_called: false,
    real_model_network_called: false,
    doubao_api_called: false,
    openai_api_called: false,
    vector_store_used: false,
    training_used: false,
    checked_at: normalizedCheckedAt,
    ...neverSendFlags,
  };
};
