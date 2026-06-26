# hooks

Reserved pre-send safety boundary for future AI replies. Phase 5.6 keeps the
local deterministic Mock Hooks implementation in `src/domain/replySafety.js`
for draft-level safety preflight status, fact consistency status, high-risk
categories, merchant prohibited-rule status, risk-scene status, risk-scene
level, auto-reply permission status, handoff reason summaries, basis source
ids, and block reasons.

Future Hooks must check whether a reply invents unsupported facts, makes unsafe
promises about prices, discounts, refunds, or compensation, lacks knowledge
evidence, touches complaints or disputes, violates merchant forbidden-answer
rules, or enters a scene where the merchant has not allowed automation.

Hooks failures must block automatic sending and provide a human-review reason.
Phase 5.6 also keeps `auto_send_allowed=false` and
`automatic_send_allowed=false` even when the local preflight passes. It does
not call a real external Hooks service, does not send messages, and does not
approve drafts automatically. Human review decisions are tenant-scoped feedback
artifacts only; they do not bypass Hooks, trigger platform delivery, or apply
autonomous learning. Mock manual replies are recorded as staff-authored
messages, and reply drafts remain review artifacts only. Mock Hooks results
are tenant-scoped `hook_results` records plus read-model summary fields for
workbench display.

Phase 5.2 fact checks remain local deterministic rules only. Drafts that mention
prices, address/business hours, promotions, or after-sales policy without the
matching tenant context source are blocked. Obvious conflicts against matched
pricing, location-hours, promotion, or after-sales policy sources are also
blocked and shown in workbench fact-check fields.

Phase 5.3 adds only local deterministic prohibited-rule checks from the current
tenant's `forbidden_promises` and `attention_notes`. Configured rules can block
unauthorized refund/compensation/return/exchange promises, account/password/
verification-code credential requests, off-platform transactions/private
transfers/platform bypass, and legal/medical/financial professional
commitments. The result is shown in `hook_results`, draft read models, and the
workbench as prohibited-rule status, matched rules, rule ids, and categories.
Phase 5.3 did not start Phase 5.4, Phase 6, or Phase 7.

Phase 5.4 adds only local deterministic risk-scene classification on the latest
customer message, reply draft, conversation context, and customer tags. It
covers refund/return/exchange/compensation, complaint/bad-review/exposure
threats, amount or price disputes, sensitive credentials/account security,
off-platform transactions, and high-emotion or repeated unresolved follow-ups.
The result is shown in `hook_results`, draft read models, and the workbench as
`risk_scene_status`, `risk_scene_level`, `risk_scene_reasons`,
`matched_risk_scenes`, `risk_scene_categories`, and a staff handoff prompt.
This does not start Phase 5.5, Phase 6, or Phase 7.

Phase 5.5 adds only local deterministic read-only auto-reply permission
preflight. It reads the current tenant config `auto_reply_enabled`, current
conversation/customer manual-priority and risk context, and the existing
fact-check, prohibited-rule, and risk-scene results. The result is shown in
`hook_results`, draft read models, and the workbench as
`auto_reply_permission_status`, `auto_reply_permission_reasons`,
`auto_reply_permission_sources`, `auto_reply_policy_snapshot`,
`manual_priority_required`, and `mock_permission_checked_at`. A passing
permission status is only a future precondition signal; Phase 5.5 still keeps
automatic sending disabled until Phase 7 and does not create switches, queues,
workers, external Hooks calls, `sent_replies`, or platform sends. This does
not start Phase 5.6, Phase 6, or Phase 7.

Phase 5.6 adds only read-only handoff reason records and audit display. It
groups existing baseline safety, fact-check, prohibited-rule, risk-scene, and
auto-reply permission reasons into `handoff_reason_summary`,
`handoff_reason_codes`, `handoff_reason_details`,
`handoff_basis_context_source_ids`, `handoff_audit_snapshot`, and
`mock_handoff_recorded_at` on the same tenant-scoped `hook_results` record and
visible draft read model. This does not create tickets, staff assignments,
queues, workers, notifications, external Hooks calls, `sent_replies`, platform
sends, automatic reply switches, low-risk allowlists, model calls, vectors,
training, or autonomous knowledge/rule updates. Phase 5.6 covers the Phase 5
main checklist and waits for main-thread closeout audit before any Phase 6
decision.
