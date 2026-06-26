import { readTenantConversations } from "./mockDataStore.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  createUsageRecord,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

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

const findVisibleConversation = ({ context, store, conversationId, audit }) =>
  readTenantConversations({ context, store, audit }).find(
    (conversation) => conversation.id === conversationId,
  );

const updateConversationFromManualReply = ({ conversation, message }) => {
  conversation.status = "open";
  conversation.handling_status = "staff_replied";
  conversation.assigned_user_id =
    conversation.assigned_user_id || message.sent_by_user_id;
  conversation.last_message_preview = message.content;
  conversation.last_message_at = message.created_at;
};

const createStaffManualReplyMessage = ({
  store,
  context,
  conversation,
  messageId,
  content,
  sentAt,
}) => {
  const messages = recordsFor(store, "messages");
  const message = {
    id: messageId,
    tenant_id: context.tenant_id,
    conversation_id: conversation.id,
    channel_id: conversation.channel_id,
    customer_id: conversation.customer_id,
    sender_type: "staff",
    sender_id: context.user_id,
    message_type: "text",
    content,
    raw_payload: {
      source: "mock_workbench_manual_reply",
      delivery_mode: "manual_mock",
    },
    sent_by_ai: false,
    sent_by_user_id: context.user_id,
    created_at: sentAt,
  };

  messages.push(message);
  return message;
};

const appendManualReplyUsage = ({ store, tenantId, occurredAt }) => {
  const usageRecord = createUsageRecord({
    tenant_id: tenantId,
    usage_type: "message_sent_manual_mock",
    amount: 1,
    model_cost: 0,
    occurred_at: occurredAt,
  });

  recordsFor(store, "usage_records").push(usageRecord);
  return usageRecord;
};

const auditManualReply = ({ audit, context, conversation, message }) => {
  audit?.({
    tenant_id: context.tenant_id,
    user_id: context.user_id,
    action: "messages.manual_reply_created",
    resource_type: "messages",
    resource_id: message.id,
    detail: {
      conversation_id: conversation.id,
      channel_id: conversation.channel_id,
      customer_id: conversation.customer_id,
      usage_type: "message_sent_manual_mock",
      generated_ai_reply: false,
      platform_message_sent: false,
      delivery_boundary_reserved: true,
      hooks_run: false,
    },
  });
};

export const createMockManualReply = ({
  context,
  store,
  conversationId,
  content,
  sentAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedConversationId = requireString(conversationId, "conversationId");
  const normalizedContent = requireString(content, "content");
  const normalizedSentAt = requireString(sentAt, "sentAt");
  const conversation = findVisibleConversation({
    context: authenticatedContext,
    store,
    conversationId: normalizedConversationId,
    audit,
  });

  if (!conversation) {
    throw new Error("conversation was not found for the current tenant.");
  }

  const messages = recordsFor(store, "messages");
  const messageId = createScopedId(
    "message",
    [authenticatedContext.tenant_id, conversation.id, "manual", messages.length + 1],
    messages,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_MESSAGES,
    action: "messages.create_manual_mock",
    resourceType: "messages",
    resourceId: messageId,
    audit,
  });

  const message = createStaffManualReplyMessage({
    store,
    context: authenticatedContext,
    conversation,
    messageId,
    content: normalizedContent,
    sentAt: normalizedSentAt,
  });
  const usageRecord = appendManualReplyUsage({
    store,
    tenantId: authenticatedContext.tenant_id,
    occurredAt: normalizedSentAt,
  });

  updateConversationFromManualReply({ conversation, message });
  auditManualReply({
    audit,
    context: authenticatedContext,
    conversation,
    message,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    conversation,
    message,
    usageRecord,
    ai_reply_generated: false,
    platform_message_sent: false,
    delivery_boundary_reserved: true,
    hooks_run: false,
  };
};
