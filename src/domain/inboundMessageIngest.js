import { readTenantChannels } from "./mockDataStore.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  createUsageRecord,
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

const findCustomer = ({ customers, tenantId, channelId, externalCustomerId }) =>
  customers.find(
    (customer) =>
      customer.tenant_id === tenantId &&
      customer.channel_id === channelId &&
      customer.external_customer_id === externalCustomerId,
  );

const findConversation = ({ conversations, tenantId, channelId, customerId }) =>
  conversations.find(
    (conversation) =>
      conversation.tenant_id === tenantId &&
      conversation.channel_id === channelId &&
      conversation.customer_id === customerId,
  );

const createCustomer = ({ store, internalMessage }) => {
  const customers = recordsFor(store, "customers");
  const customer = {
    id: createScopedId(
      "customer",
      [
        internalMessage.tenant_id,
        internalMessage.channel_id,
        internalMessage.external_customer_id,
      ],
      customers,
    ),
    tenant_id: internalMessage.tenant_id,
    channel_id: internalMessage.channel_id,
    external_customer_id: internalMessage.external_customer_id,
    nickname: internalMessage.external_customer_id,
    phone: "",
    tags: [],
    risk_level: "low",
    manual_priority: false,
    created_at: internalMessage.received_at,
  };

  customers.push(customer);
  return customer;
};

const createConversation = ({ store, internalMessage, customer }) => {
  const conversations = recordsFor(store, "conversations");
  const conversation = {
    id: createScopedId(
      "conversation",
      [internalMessage.tenant_id, internalMessage.channel_id, customer.id],
      conversations,
    ),
    tenant_id: internalMessage.tenant_id,
    channel_id: internalMessage.channel_id,
    customer_id: customer.id,
    status: "open",
    intent: "unknown",
    risk_level: customer.risk_level,
    assigned_user_id: "",
    handling_status: "waiting_human",
    priority: "normal",
    last_message_preview: "",
    last_message_at: internalMessage.received_at,
  };

  conversations.push(conversation);
  return conversation;
};

const updateConversationFromInboundMessage = ({ conversation, internalMessage }) => {
  conversation.status = "open";
  conversation.handling_status = "waiting_human";
  conversation.last_message_preview = internalMessage.content;
  conversation.last_message_at = internalMessage.received_at;
};

const createCustomerInboundMessage = ({ store, internalMessage, customer, conversation }) => {
  const messages = recordsFor(store, "messages");
  const message = {
    id: createScopedId(
      "message",
      [
        internalMessage.tenant_id,
        internalMessage.channel_id,
        internalMessage.external_customer_id,
        messages.length + 1,
      ],
      messages,
    ),
    tenant_id: internalMessage.tenant_id,
    conversation_id: conversation.id,
    channel_id: internalMessage.channel_id,
    customer_id: customer.id,
    sender_type: "customer",
    sender_id: customer.id,
    message_type: internalMessage.message_type,
    content: internalMessage.content,
    raw_payload: structuredClone(internalMessage.raw_payload),
    sent_by_ai: false,
    sent_by_user_id: "",
    created_at: internalMessage.received_at,
  };

  messages.push(message);
  return message;
};

const appendMessageReceivedUsage = ({ store, tenantId, occurredAt }) => {
  const usageRecord = createUsageRecord({
    tenant_id: tenantId,
    usage_type: "message_received",
    amount: 1,
    model_cost: 0,
    occurred_at: occurredAt,
  });

  recordsFor(store, "usage_records").push(usageRecord);
  return usageRecord;
};

const auditInboundIngest = ({ audit, context, channel, customer, conversation, message }) => {
  audit?.({
    tenant_id: context.tenant_id,
    user_id: context.user_id,
    action: "messages.ingest_mock_inbound",
    resource_type: "messages",
    resource_id: message.id,
    detail: {
      channel_id: channel.id,
      customer_id: customer.id,
      conversation_id: conversation.id,
      message_type: message.message_type,
      usage_type: "message_received",
      generated_ai_reply: false,
      platform_message_sent: false,
      hooks_run: false,
    },
  });
};

export const ingestMockInboundMessage = ({
  context,
  store,
  internalMessage,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedMessage = {
    tenant_id: requireString(internalMessage?.tenant_id, "internalMessage.tenant_id"),
    channel_id: requireString(internalMessage?.channel_id, "internalMessage.channel_id"),
    external_customer_id: requireString(
      internalMessage?.external_customer_id,
      "internalMessage.external_customer_id",
    ),
    message_type: requireString(internalMessage?.message_type, "internalMessage.message_type"),
    content: requireString(internalMessage?.content, "internalMessage.content"),
    received_at: requireString(internalMessage?.received_at, "internalMessage.received_at"),
    raw_payload: internalMessage?.raw_payload ?? {},
  };

  if (normalizedMessage.tenant_id !== authenticatedContext.tenant_id) {
    throw new Error("inbound message cannot cross tenant boundary.");
  }

  const channel = readTenantChannels({
    context: authenticatedContext,
    store,
    audit,
  }).find((candidate) => candidate.id === normalizedMessage.channel_id);

  if (!channel) {
    throw new Error("channel was not found for the current tenant.");
  }

  const customers = recordsFor(store, "customers");
  const conversations = recordsFor(store, "conversations");
  const customer =
    findCustomer({
      customers,
      tenantId: authenticatedContext.tenant_id,
      channelId: channel.id,
      externalCustomerId: normalizedMessage.external_customer_id,
    }) ?? createCustomer({ store, internalMessage: normalizedMessage });
  const conversation =
    findConversation({
      conversations,
      tenantId: authenticatedContext.tenant_id,
      channelId: channel.id,
      customerId: customer.id,
    }) ?? createConversation({ store, internalMessage: normalizedMessage, customer });

  updateConversationFromInboundMessage({
    conversation,
    internalMessage: normalizedMessage,
  });

  const message = createCustomerInboundMessage({
    store,
    internalMessage: normalizedMessage,
    customer,
    conversation,
  });
  const usageRecord = appendMessageReceivedUsage({
    store,
    tenantId: authenticatedContext.tenant_id,
    occurredAt: normalizedMessage.received_at,
  });

  auditInboundIngest({
    audit,
    context: authenticatedContext,
    channel,
    customer,
    conversation,
    message,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    channel,
    customer,
    conversation,
    message,
    usageRecord,
    ai_reply_generated: false,
    platform_message_sent: false,
    hooks_run: false,
  };
};
