import {
  readAutomaticReplyPreflightForDraft,
} from "./autoReplyPreflight.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const autoReplySwitchRequestActions = Object.freeze({
  REQUEST_ENABLE: "request_enable",
  REQUEST_DISABLE: "request_disable",
  KEEP_DISABLED: "keep_disabled",
});

const neverEnableFlags = Object.freeze({
  effective_auto_reply_enabled: false,
  automatic_send_allowed: false,
  real_platform_send_allowed: false,
  sent_replies_written: false,
  human_review_required: true,
  execution_blocked: true,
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
});

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const normalizeOptionalString = (value) =>
  typeof value === "string" ? value.trim() : "";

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

const normalizeAction = (value) => {
  const action = requireString(value, "requestedAction");

  if (!Object.values(autoReplySwitchRequestActions).includes(action)) {
    throw new Error("requestedAction is not supported.");
  }

  return action;
};

const latestByCreatedAt = (records) =>
  [...records].sort((left, right) =>
    (right.created_at ?? "").localeCompare(left.created_at ?? ""),
  )[0] ?? null;

const blockingReason = ({ code, message, source, severity = "block" }) => ({
  code,
  message,
  source,
  severity,
});

const normalizeRequest = ({ request, preflight = null }) => {
  const riskConfirmationRequired =
    request.requested_action === autoReplySwitchRequestActions.REQUEST_ENABLE;
  const preflightBlockingCodes =
    preflight?.failure_reason_codes?.filter(
      (code) => code !== "phase_7_1_read_only_execution_gate",
    ) ?? [];
  const blockingReasons = [
    blockingReason({
      code: "phase_7_2_pending_review_only",
      message:
        "Phase 7.2 records switch intent for review only; the effective auto-reply switch cannot be enabled.",
      source: "auto_reply_switch_requests",
    }),
    blockingReason({
      code: "effective_state_locked_false",
      message:
        "The effective state remains false regardless of request action or tenant config input.",
      source: "phase_7_2_gate",
    }),
  ];

  if (riskConfirmationRequired && !request.risk_acknowledged) {
    blockingReasons.push(
      blockingReason({
        code: "risk_confirmation_required",
        message:
          "Requesting enable requires explicit risk acknowledgement before any later-stage review can consider it.",
        source: "request.risk_acknowledged",
      }),
    );
  }

  if (!preflight) {
    blockingReasons.push(
      blockingReason({
        code: "phase_7_1_preflight_missing",
        message:
          "No Phase 7.1 preflight is linked to this switch request, so enable intent remains blocked.",
        source: "auto_reply_preflight",
      }),
    );
  } else if (preflight.manual_priority_required) {
    blockingReasons.push(
      blockingReason({
        code: "manual_priority_required",
        message:
          "The linked Phase 7.1 preflight has an active customer or conversation manual-priority mark, so enable intent remains blocked.",
        source: "auto_reply_preflight.manual_priority_required",
      }),
    );
  } else if (preflightBlockingCodes.length > 0) {
    blockingReasons.push(
      blockingReason({
        code: "phase_7_1_preflight_not_qualified",
        message:
          "The linked Phase 7.1 preflight has blocking reasons and cannot support an enable request.",
        source: "auto_reply_preflight.failure_reason_codes",
      }),
    );
  }

  return {
    ...request,
    phase: "Phase 7.2",
    request_status:
      request.requested_action === autoReplySwitchRequestActions.REQUEST_ENABLE
        ? "pending_enable_review_execution_blocked"
        : "closed_or_disable_intent_recorded",
    request_read_model_only: true,
    switch_change_applied: false,
    tenant_config_written: false,
    requested_auto_reply_enabled:
      request.requested_action === autoReplySwitchRequestActions.REQUEST_ENABLE,
    risk_confirmation_required: riskConfirmationRequired,
    phase_7_1_preflight: preflight,
    phase_7_1_preflight_status: preflight?.preflight_status ?? "not_linked",
    phase_7_1_preflight_failure_reason_codes:
      preflight?.failure_reason_codes ?? [],
    manual_priority_required: preflight?.manual_priority_required ?? false,
    manual_priority_mark_sources: preflight?.manual_priority_mark_sources ?? [],
    enable_blocking_reasons: blockingReasons,
    enable_blocking_reason_codes: blockingReasons.map((reason) => reason.code),
    human_review_reason:
      "Human review remains required and Phase 7.2 cannot enable real automatic sending.",
    ...neverEnableFlags,
  };
};

const preflightForRequest = ({ context, store, request, audit }) => {
  if (!request.draft_id) {
    return null;
  }

  return readAutomaticReplyPreflightForDraft({
    context,
    store,
    draftId: request.draft_id,
    checkedAt: request.preflight_checked_at || request.created_at,
    audit,
  });
};

export const readTenantAutoReplySwitchRequests = ({
  context,
  store,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const requests = protectedTenantSelect({
    context: authenticatedContext,
    store,
    permission: permissions.READ_AUTO_REPLY_SWITCH_REQUESTS,
    resourceType: "auto_reply_switch_requests",
    action: "auto_reply_switch_requests.read",
    audit,
  });

  return requests.map((request) =>
    normalizeRequest({
      request,
      preflight: preflightForRequest({
        context: authenticatedContext,
        store,
        request,
        audit,
      }),
    }),
  );
};

export const readTenantAutoReplySwitchPolicy = ({
  context,
  store,
  draftId = "",
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const requests = readTenantAutoReplySwitchRequests({
    context: authenticatedContext,
    store,
    audit,
  });
  const linkedRequests = draftId
    ? requests.filter((request) => request.draft_id === draftId)
    : requests;
  const latestRequest = latestByCreatedAt(linkedRequests);

  return {
    policy_id: `auto_reply_switch_policy_${authenticatedContext.tenant_id}`,
    tenant_id: authenticatedContext.tenant_id,
    phase: "Phase 7.2",
    policy_status: latestRequest
      ? "request_recorded_effective_state_blocked"
      : "no_request_effective_state_blocked",
    latest_request_id: latestRequest?.id ?? "",
    latest_request: latestRequest,
    request_count: linkedRequests.length,
    reason:
      "Auto-reply switch requests are pending-review read models only; effective automatic sending remains locked off.",
    ...neverEnableFlags,
  };
};

export const createAutoReplySwitchRequest = ({
  context,
  store,
  requestedAction,
  reason,
  draftId = "",
  riskAcknowledged = false,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const action = normalizeAction(requestedAction);
  const normalizedReason = requireString(reason, "reason");
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const requests = recordsFor(store, "auto_reply_switch_requests");
  const requestId = createScopedId(
    "autoswitch",
    [authenticatedContext.tenant_id, action, requests.length + 1],
    requests,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_AUTO_REPLY_SWITCH_REQUESTS,
    action: "auto_reply_switch_requests.create",
    resourceType: "auto_reply_switch_requests",
    resourceId: requestId,
    audit,
  });

  const request = {
    id: requestId,
    tenant_id: authenticatedContext.tenant_id,
    requested_action: action,
    requested_by_user_id: authenticatedContext.user_id,
    request_reason: normalizedReason,
    draft_id: normalizeOptionalString(draftId),
    risk_acknowledged: riskAcknowledged === true,
    created_at: normalizedCreatedAt,
    preflight_checked_at: normalizedCreatedAt,
  };
  requests.push(request);

  const normalizedRequest = normalizeRequest({
    request,
    preflight: preflightForRequest({
      context: authenticatedContext,
      store,
      request,
      audit,
    }),
  });

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "auto_reply_switch_requests.created",
    resource_type: "auto_reply_switch_requests",
    resource_id: request.id,
    detail: {
      requested_action: action,
      draft_id: request.draft_id,
      risk_acknowledged: request.risk_acknowledged,
      effective_auto_reply_enabled: false,
      automatic_send_allowed: false,
      real_platform_send_allowed: false,
      sent_replies_written: false,
      messages_written: false,
      platform_message_sent: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    request: normalizedRequest,
    policy: readTenantAutoReplySwitchPolicy({
      context: authenticatedContext,
      store,
      draftId: request.draft_id,
      audit,
    }),
    ...neverEnableFlags,
  };
};
