# harness

Reserved AI Harness orchestration boundary.

Future AI suggestions must follow the full flow:

customer message -> channel adapter -> tenant identification -> conversation
identification -> preprocessing -> intent detection -> risk classification ->
context assembly -> knowledge retrieval -> merchant variables -> style
injection -> AI candidate reply -> Hooks checks -> human review or approved
automation path -> audit logging -> feedback learning.

Phase 2.10 does not implement real model calls, automatic sending, external
Hooks execution, vector retrieval, or active feedback learning. It logs mock inbound
messages, mock manual staff replies, manual reply draft approval status,
tenant-scoped merchant materials, local deterministic mock retrieval context,
deterministic local mock AI suggestions, and local Mock Hooks results for
visible reply drafts. Mock suggestions enter the human-reviewed `reply_drafts`
pool with `source=mock_ai_suggestion`, `approval_status=pending_approval`,
`context_sources`, and `platform_delivery_status=not_sent`; Mock Hooks results
enter tenant-scoped `hook_results` with pass/block status, risk level, reasons,
checked time, and checked user. Human accept, edit, reject, and request-rewrite
feedback enters tenant-scoped `review_decisions`; it can update draft
review/feedback read-model fields but cannot become platform messages, trigger
real AI rewrites, or modify merchant knowledge/rules in this phase. These
artifacts are not Doubao API output and not external risk-control output.
