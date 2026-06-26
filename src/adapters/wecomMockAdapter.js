import { readTenantChannels } from "../domain/mockDataStore.js";
import {
  assertSupportedChannelType,
  createChannelAdapterBoundary,
} from "./channelAdapter.js";

const WECOM_CHANNEL_TYPE = "wecom";

const requireObject = (value, fieldName) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${fieldName} must be an object.`);
  }

  return value;
};

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const normalizeReceivedAt = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    const milliseconds = value > 9999999999 ? value : value * 1000;
    return new Date(milliseconds).toISOString();
  }

  const receivedAt = requireString(value, "CreateTime");
  const parsed = new Date(receivedAt);

  if (Number.isNaN(parsed.getTime())) {
    throw new Error("CreateTime must be a valid timestamp.");
  }

  return parsed.toISOString();
};

const extractTextContent = (rawPayload) => {
  const messageType = requireString(rawPayload.MsgType, "MsgType");

  if (messageType === "text") {
    return requireString(rawPayload.Content, "Content");
  }

  return String(rawPayload.Content ?? "");
};

const assertWeComChannel = (channel) => {
  const normalizedChannel = requireObject(channel, "channel");
  const channelType = assertSupportedChannelType(normalizedChannel.channel_type);

  if (channelType !== WECOM_CHANNEL_TYPE) {
    throw new Error("WeCom adapter requires a wecom channel.");
  }

  return normalizedChannel;
};

const assertPlatformAccountMatches = ({ channel, rawPayload }) => {
  const platformAccountId = rawPayload.ToUserName ?? rawPayload.CorpID;

  if (
    typeof platformAccountId === "string" &&
    platformAccountId.trim() !== "" &&
    platformAccountId.trim() !== channel.external_account_id
  ) {
    throw new Error("WeCom inbound event does not match the channel account.");
  }
};

export const transformWeComInboundMessage = ({ channel, rawPayload }) => {
  const weComChannel = assertWeComChannel(channel);
  const payload = requireObject(rawPayload, "rawPayload");

  assertPlatformAccountMatches({ channel: weComChannel, rawPayload: payload });

  return Object.freeze({
    tenant_id: requireString(weComChannel.tenant_id, "channel.tenant_id"),
    channel_type: WECOM_CHANNEL_TYPE,
    channel_id: requireString(weComChannel.id, "channel.id"),
    external_customer_id: requireString(payload.FromUserName, "FromUserName"),
    message_type: requireString(payload.MsgType, "MsgType"),
    content: extractTextContent(payload),
    received_at: normalizeReceivedAt(payload.CreateTime),
    raw_payload: Object.freeze(structuredClone(payload)),
  });
};

export const transformWeComMockInboundEvent = ({
  context,
  store,
  channelId,
  rawPayload,
  audit,
}) => {
  const channels = readTenantChannels({ context, store, audit });
  const channel = channels.find((candidate) => candidate.id === channelId);

  if (!channel) {
    throw new Error("channel was not found for the current tenant.");
  }

  return transformWeComInboundMessage({ channel, rawPayload });
};

export const weComMockChannelAdapter = createChannelAdapterBoundary({
  channel_type: WECOM_CHANNEL_TYPE,
  receiveMessage: transformWeComMockInboundEvent,
  transformInboundEvent: transformWeComInboundMessage,
});
