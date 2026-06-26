# billing

Usage and future billing boundary.

Phase 2.6 keeps the usage-record domain shape through
`src/domain/security.js#createUsageRecord` and appends one `message_received`
record for each ingested mock inbound message plus one
`message_sent_manual_mock` record for each mock manual reply. Manual draft
create, update, and approval-status changes also append zero-cost usage records
so the later billing boundary can distinguish review activity from AI or
platform delivery.

This phase does not implement payments, plan enforcement, invoice generation,
or provider cost settlement.
