export const supportedChannelTypes = Object.freeze(["wecom"]);

export const channelAdapterResponsibilities = Object.freeze([
  "receive_message",
  "transform_platform_event",
  "sync_customer_state",
  "sync_conversation_state",
  "send_message_future",
]);

export const forbiddenAdapterResponsibilities = Object.freeze([
  "generate_ai_reply",
  "call_model_provider",
  "run_hooks",
  "decide_auto_reply",
]);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const requireFunction = (value, fieldName) => {
  if (typeof value !== "function") {
    throw new Error(`${fieldName} must be a function.`);
  }

  return value;
};

export const assertSupportedChannelType = (channelType) => {
  const normalizedChannelType = requireString(channelType, "channel_type");

  if (!supportedChannelTypes.includes(normalizedChannelType)) {
    throw new Error(`unsupported channel_type: ${normalizedChannelType}`);
  }

  return normalizedChannelType;
};

const phaseNotImplemented = (methodName) => () => {
  throw new Error(`${methodName} is reserved by ChannelAdapter and is not implemented in Phase 2.6.`);
};

export const createChannelAdapterBoundary = ({
  channel_type,
  receiveMessage,
  transformInboundEvent,
  syncCustomerState = phaseNotImplemented("syncCustomerState"),
  syncConversationState = phaseNotImplemented("syncConversationState"),
  sendMessage = phaseNotImplemented("sendMessage"),
}) =>
  Object.freeze({
    channel_type: assertSupportedChannelType(channel_type),
    receiveMessage: requireFunction(receiveMessage, "receiveMessage"),
    transformInboundEvent: requireFunction(
      transformInboundEvent,
      "transformInboundEvent",
    ),
    syncCustomerState: requireFunction(syncCustomerState, "syncCustomerState"),
    syncConversationState: requireFunction(
      syncConversationState,
      "syncConversationState",
    ),
    sendMessage: requireFunction(sendMessage, "sendMessage"),
  });
