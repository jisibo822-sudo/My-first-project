import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

const targetTypes = Object.freeze({
  CUSTOMER: "customer",
  CONVERSATION: "conversation",
});

const markStatuses = Object.freeze({
  ACTIVE: "active",
  RESOLVED: "resolved",
});

const neverSendFlags = Object.freeze({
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

const normalizeTargetType = (value) => {
  const targetType = requireString(value, "targetType");

  if (!Object.values(targetTypes).includes(targetType)) {
    throw new Error("targetType is not supported.");
  }

  return targetType;
};

const normalizeLevel = (value) => {
  const level = normalizeOptionalString(value) || "medium";

  if (!["low", "medium", "high"].includes(level)) {
    throw new Error("level must be low, medium, or high.");
  }

  return level;
};

const targetResourceTypeFor = (targetType) =>
  targetType === targetTypes.CUSTOMER ? "customers" : "conversations";

const targetReadPermissionFor = (targetType) =>
  targetType === targetTypes.CUSTOMER
    ? permissions.READ_CUSTOMERS
    : permissions.READ_CONVERSATIONS;

const ensureVisibleTarget = ({ context, store, targetType, targetId, audit }) => {
  const records = protectedTenantSelect({
    context,
    store,
    permission: targetReadPermissionFor(targetType),
    resourceType: targetResourceTypeFor(targetType),
    action: `${targetResourceTypeFor(targetType)}.read_manual_priority_target`,
    audit,
  });

  const target = records.find((record) => record.id === targetId);

  if (!target) {
    throw new Error("manual priority target was not found for the current tenant.");
  }

  return target;
};

const normalizeMark = (mark) => ({
  ...mark,
  phase: "Phase 7.3",
  status: mark.status ?? markStatuses.ACTIVE,
  target_type: mark.target_type,
  target_id: mark.target_id,
  level: mark.level ?? "medium",
  source: mark.source ?? "workbench_manual_mark",
  reason: mark.reason ?? "",
  operator_user_id: mark.operator_user_id ?? "",
  block_status: "manual_priority_blocks_auto_reply",
  manual_priority_required: (mark.status ?? markStatuses.ACTIVE) === markStatuses.ACTIVE,
  read_model_only: true,
  ...neverSendFlags,
});

export const readTenantManualPriorityMarks = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_MANUAL_PRIORITY_MARKS,
    resourceType: "manual_priority_marks",
    action: "manual_priority_marks.read",
    audit,
  }).map(normalizeMark);

export const readActiveManualPriorityMarksForContext = ({
  context,
  store,
  customerId = "",
  conversationId = "",
  audit,
}) =>
  readTenantManualPriorityMarks({ context, store, audit }).filter(
    (mark) =>
      mark.status === markStatuses.ACTIVE &&
      ((mark.target_type === targetTypes.CUSTOMER &&
        mark.target_id === customerId) ||
        (mark.target_type === targetTypes.CONVERSATION &&
          mark.target_id === conversationId)),
  );

export const createManualPriorityMark = ({
  context,
  store,
  targetType,
  targetId,
  reason,
  level = "medium",
  source = "workbench_manual_mark",
  status = markStatuses.ACTIVE,
  createdAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedTargetType = normalizeTargetType(targetType);
  const normalizedTargetId = requireString(targetId, "targetId");
  const normalizedStatus = requireString(status, "status");

  if (!Object.values(markStatuses).includes(normalizedStatus)) {
    throw new Error("status is not supported.");
  }

  ensureVisibleTarget({
    context: authenticatedContext,
    store,
    targetType: normalizedTargetType,
    targetId: normalizedTargetId,
    audit,
  });

  const marks = recordsFor(store, "manual_priority_marks");
  const markId = createScopedId(
    "manualpriority",
    [authenticatedContext.tenant_id, normalizedTargetType, marks.length + 1],
    marks,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_MANUAL_PRIORITY_MARKS,
    action: "manual_priority_marks.create",
    resourceType: "manual_priority_marks",
    resourceId: markId,
    audit,
  });

  const mark = {
    id: markId,
    tenant_id: authenticatedContext.tenant_id,
    target_type: normalizedTargetType,
    target_id: normalizedTargetId,
    reason: requireString(reason, "reason"),
    level: normalizeLevel(level),
    source: normalizeOptionalString(source) || "workbench_manual_mark",
    operator_user_id: authenticatedContext.user_id,
    status: normalizedStatus,
    created_at: requireString(createdAt, "createdAt"),
  };
  marks.push(mark);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "manual_priority_marks.created",
    resource_type: "manual_priority_marks",
    resource_id: mark.id,
    detail: {
      target_type: mark.target_type,
      target_id: mark.target_id,
      level: mark.level,
      status: mark.status,
      automatic_send_allowed: false,
      real_platform_send_allowed: false,
      sent_replies_written: false,
      messages_written: false,
      platform_message_sent: false,
    },
  });

  return normalizeMark(mark);
};
