import { readAutomaticReplyPreflightForDraft } from "./autoReplyPreflight.js";
import { readTenantAutoReplySwitchPolicy } from "./autoReplySwitchPolicy.js";
import { readActiveManualPriorityMarksForContext } from "./manualPriorityMarks.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

const neverSendFlags = Object.freeze({
  automatic_send_allowed: false,
  real_platform_send_allowed: false,
  sent_replies_written: false,
  platform_delivery_status: "not_sent",
  delivered_or_sent: false,
  queue_created: false,
  worker_created: false,
  execution_blocked: true,
  human_review_required: true,
  platform_message_sent: false,
  messages_written: false,
  external_hooks_called: false,
  real_model_network_called: false,
  doubao_api_called: false,
  openai_api_called: false,
  vector_store_used: false,
  training_used: false,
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

const latestByCreatedAt = (records) =>
  [...records].sort((left, right) =>
    (right.checked_at ?? right.created_at ?? "").localeCompare(
      left.checked_at ?? left.created_at ?? "",
    ),
  )[0] ?? null;

const sourceId = (source) =>
  source.source_id ?? source.knowledge_item_id ?? source.id ?? "";

const reason = ({ code, source, message, severity = "block" }) => ({
  code,
  source,
  message,
  severity,
});

const reasonsFromPreflight = (preflight) =>
  (preflight?.failure_reasons ?? []).map((item) =>
    reason({
      code: item.code,
      source: item.source ?? "auto_reply_preflight",
      message: item.message,
      severity: item.severity ?? "block",
    }),
  );

const reasonsFromSwitchPolicy = (switchPolicy) =>
  (switchPolicy?.latest_request?.enable_blocking_reasons ?? []).map((item) =>
    reason({
      code: item.code,
      source: item.source ?? "auto_reply_switch_policy",
      message: item.message,
      severity: item.severity ?? "block",
    }),
  );

const reasonsFromHooks = (hookResult) => {
  if (!hookResult) {
    return [
      reason({
        code: "phase_5_hooks_missing",
        source: "hook_results",
        message:
          "No Phase 5 local Mock Hooks result is available for this draft, so the audit snapshot blocks automatic sending.",
      }),
    ];
  }

  const reasons = [];

  if (hookResult.status !== "pass") {
    reasons.push(
      reason({
        code: "phase_5_hooks_block",
        source: "hook_results.status",
        message:
          "Phase 5 local Mock Hooks did not pass; the draft cannot be automatically sent.",
      }),
    );
  }

  if (hookResult.fact_check_status !== "pass") {
    reasons.push(
      reason({
        code: "phase_4_fact_basis_missing_or_failed",
        source: "hook_results.fact_check_status",
        message:
          "Fact-basis validation is missing or failed, so human review remains required.",
      }),
    );
  }

  if (hookResult.prohibited_rule_status === "block") {
    reasons.push(
      reason({
        code: "phase_5_prohibited_rule_block",
        source: "hook_results.prohibited_rule_status",
        message:
          "Merchant prohibited-rule checks blocked this draft before any automatic-send path.",
      }),
    );
  }

  if (hookResult.risk_scene_status === "block") {
    reasons.push(
      reason({
        code: "phase_5_risk_scene_block",
        source: "hook_results.risk_scene_status",
        message:
          "Risk-scene checks blocked this draft before any automatic-send path.",
      }),
    );
  }

  return reasons;
};

const reasonsFromManualPriority = (manualPriorityMarks, conversation, customer) => {
  if (
    manualPriorityMarks.length === 0 &&
    !conversation?.manual_priority &&
    !customer?.manual_priority
  ) {
    return [];
  }

  return [
    reason({
      code: "manual_priority_required",
      source: "manual_priority_marks",
      message:
        "Current customer or conversation is marked manual-priority; the audit snapshot can only explain the block and cannot send.",
    }),
  ];
};

const uniqueReasons = (reasons) => {
  const seen = new Set();

  return reasons.filter((item) => {
    const key = `${item.code}:${item.source}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};

export const readAutoReplyAuditSnapshotForDraft = ({
  context,
  store,
  draftId,
  capturedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedDraftId = requireString(draftId, "draftId");
  const normalizedCapturedAt = requireString(capturedAt, "capturedAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_AUTO_REPLY_AUDIT_SNAPSHOTS,
    action: "auto_reply_audit_snapshots.read",
    resourceType: "auto_reply_audit_snapshots",
    resourceId: "system_query",
    audit,
  });

  const drafts = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_REPLY_DRAFTS,
    resourceType: "reply_drafts",
    action: "reply_drafts.read_auto_reply_audit_snapshot_source",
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
    action: "conversations.read_auto_reply_audit_snapshot_source",
    audit,
  });
  const customers = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_CUSTOMERS,
    resourceType: "customers",
    action: "customers.read_auto_reply_audit_snapshot_source",
    audit,
  });
  const hookResults = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_HOOK_RESULTS,
    resourceType: "hook_results",
    action: "hook_results.read_auto_reply_audit_snapshot_source",
    audit,
  });
  const conversation =
    conversations.find((record) => record.id === draft.conversation_id) ?? null;
  const customer =
    customers.find((record) => record.id === conversation?.customer_id) ?? null;
  const hookResult = latestByCreatedAt(
    hookResults.filter((record) => record.draft_id === draft.id),
  );
  const preflight = readAutomaticReplyPreflightForDraft({
    context: authenticatedContext,
    store,
    draftId: draft.id,
    checkedAt: normalizedCapturedAt,
    audit,
  });
  const switchPolicy = readTenantAutoReplySwitchPolicy({
    context: authenticatedContext,
    store,
    draftId: draft.id,
    audit,
  });
  const manualPriorityMarks = readActiveManualPriorityMarksForContext({
    context: authenticatedContext,
    store,
    customerId: customer?.id ?? "",
    conversationId: conversation?.id ?? "",
    audit,
  });
  const blockingReasons = uniqueReasons([
    ...reasonsFromHooks(hookResult),
    ...reasonsFromPreflight(preflight),
    ...reasonsFromSwitchPolicy(switchPolicy),
    ...reasonsFromManualPriority(manualPriorityMarks, conversation, customer),
    reason({
      code: "phase_7_4_audit_snapshot_only",
      source: "auto_reply_audit_snapshots",
      message:
        "Phase 7.4 records an audit placeholder and cannot create real automatic sending, queues, workers, sent replies, or platform delivery.",
      severity: "info",
    }),
  ]);

  return {
    snapshot_id: `auto_reply_audit_snapshot_${authenticatedContext.tenant_id}_${draft.id}`,
    tenant_id: authenticatedContext.tenant_id,
    phase: "Phase 7.4",
    read_model_only: true,
    audit_placeholder_only: true,
    snapshot_status: "execution_blocked_not_sent",
    draft_id: draft.id,
    conversation_id: draft.conversation_id,
    customer_id: customer?.id ?? "",
    candidate_draft: {
      id: draft.id,
      content: draft.content,
      candidate_intent: draft.candidate_intent ?? "",
      risk_level: draft.risk_level ?? hookResult?.risk_level ?? "not_checked",
      context_source_ids: (draft.context_sources ?? []).map(sourceId),
      style_references_applied: draft.style_references_applied ?? [],
      style_references_unused: draft.style_references_unused ?? [],
      style_only_not_fact: true,
    },
    conversation_snapshot: conversation
      ? {
          id: conversation.id,
          status: conversation.status,
          intent: conversation.intent,
          risk_level: conversation.risk_level,
          manual_priority: conversation.manual_priority,
        }
      : null,
    customer_snapshot: customer
      ? {
          id: customer.id,
          nickname: customer.nickname,
          risk_level: customer.risk_level,
          manual_priority: customer.manual_priority,
        }
      : null,
    blocking_reasons: blockingReasons,
    blocking_reason_codes: blockingReasons.map((item) => item.code),
    human_review_reason:
      "Human review is required because Phase 7.4 only explains why automatic sending is blocked.",
    low_risk_allowlist: {
      intent_in_low_risk_allowlist: preflight.intent_in_low_risk_allowlist,
      matched_allowlist_id: preflight.matched_allowlist_id,
      low_risk_hit_but_still_not_send:
        preflight.intent_in_low_risk_allowlist === true,
    },
    switch_state: {
      policy_status: switchPolicy.policy_status,
      latest_request_id: switchPolicy.latest_request_id,
      effective_auto_reply_enabled: false,
      enable_blocking_reason_codes:
        switchPolicy.latest_request?.enable_blocking_reason_codes ?? [],
    },
    manual_priority_state: {
      manual_priority_required: preflight.manual_priority_required,
      manual_priority_mark_sources: manualPriorityMarks,
      manual_priority_mark_reason_codes:
        preflight.manual_priority_mark_reason_codes,
      manual_priority_mark_reasons: preflight.manual_priority_mark_reasons,
      manual_priority_mark_levels: preflight.manual_priority_mark_levels,
    },
    hooks_state: {
      hook_result_id: hookResult?.id ?? "",
      status: hookResult?.status ?? "missing",
      fact_check_status: hookResult?.fact_check_status ?? "missing",
      prohibited_rule_status:
        hookResult?.prohibited_rule_status ?? "missing",
      risk_scene_status: hookResult?.risk_scene_status ?? "missing",
      risk_level: hookResult?.risk_level ?? "not_checked",
    },
    fact_basis_state: {
      phase_4_fact_basis_available: preflight.phase_4_fact_basis_available,
      phase_4_fact_basis_context_source_ids:
        preflight.phase_4_fact_basis_context_source_ids,
    },
    preflight_snapshot: preflight,
    switch_policy_snapshot: switchPolicy,
    captured_at: normalizedCapturedAt,
    ...neverSendFlags,
  };
};
