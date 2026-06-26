# adapters

Platform adapter boundary for `ChannelAdapter`.

Platform adapters may receive messages, translate platform events, sync
customers, sync conversation state, and reserve a future message-sending method.
They must not contain core AI business logic, model-provider calls, Hooks
decisions, auto-reply decisions, or tenant authorization shortcuts.

## Phase 2.6 scope

- `channelAdapter.js` defines the minimum adapter contract and supported
  `channel_type` validation.
- `wecomMockAdapter.js` converts mock WeCom inbound text payloads into the
  internal message structure.
- Mock conversion preserves `raw_payload` and includes `tenant_id`,
  `channel_type`, `channel_id`, `external_customer_id`, `message_type`,
  `content`, and `received_at`.
- Channel lookup is limited to the current tenant's fixture channels.
- Persistence is handled outside the adapter by the domain mock inbound ingest
  and manual reply services, which keep the adapter free of customer-service
  business logic.
- Manual reply drafts and approval status are also handled outside the adapter.
  Approved drafts still do not call adapter delivery.

Phase 2.6 does not connect live WeCom, register callback HTTP routes, store real
platform secrets, send messages, generate AI replies, run Hooks, or call a
model provider. The adapter still exposes only a reserved future delivery
boundary.
