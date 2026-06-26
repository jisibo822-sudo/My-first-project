# AI Customer Service SaaS

Current stage: **Phase 7 closure audit passed: automatic-reply safety boundary
is closed at Phase 7.4; do not auto-create Phase 7.5**.

Phase 7 closure audit confirms the MVP safety loop is complete for the current
scope: Phase 7.1 keeps low-risk intent allowlists read-only and still blocked
from execution; Phase 7.2 records switch requests as pending-review read models
that cannot enable automatic sending; Phase 7.3 makes customer/conversation
manual-priority marks conservative blocking inputs; Phase 7.4 exposes
not-sendable audit snapshots explaining why AI can suggest a reply but cannot
send it automatically. Phase 7 should stop here unless a new main-thread
decision explicitly opens a later stage. The current MVP remains: AI generates
reply suggestions, a human confirms/edits them, and the system only performs
mock/manual handling. Real platform sending, unattended automatic customer
service, effective `tenant_configs.auto_reply_enabled`, queues/workers,
`sent_replies`, real model/network/vector/training, Doubao/OpenAI/API, and
commercial multi-platform rollout remain outside Phase 7.

Phase 7.4 adds a tenant-scoped `auto_reply_audit_snapshots` read model through
`domain/autoReplyAuditSnapshot`. It aggregates the current candidate draft,
conversation/customer context, Phase 7.1 `autoReplyPreflight`, Phase 7.2
`autoReplySwitchPolicy`, Phase 7.3 `manual_priority_marks`, Phase 5 local Mock
Hooks, Phase 4 fact-basis state, and Phase 3/6 draft/style metadata into a
workbench snapshot explaining why the reply cannot be automatically sent. The
snapshot is audit/display only and always fixes
`automatic_send_allowed=false`, `real_platform_send_allowed=false`,
`sent_replies_written=false`, `platform_delivery_status=not_sent`,
`delivered_or_sent=false`, `queue_created=false`, `worker_created=false`,
`execution_blocked=true`, and `human_review_required=true`. It does not write
`messages` or `sent_replies`, does not create queues/workers, does not call
platforms, external Hooks, real models, network, vectors, or training, and it
must not be treated as a sending basis.

Phase 7.3 adds tenant-scoped `manual_priority_marks` for customer or
conversation manual-priority handling. Admins and staff can record local mock
marks with reason, level, source, operator, and status. The marks are read back
through the workbench and are fed into Phase 7.1 `autoReplyPreflight` plus
Phase 7.2 `autoReplySwitchPolicy` only as conservative blocking signals:
`manual_priority_required=true`, automatic reply remains unavailable, switch
enable requests stay blocked, and the UI shows source, reason, level, linked
customer/conversation, and blocking state. Phase 7.3 keeps
`automatic_send_allowed=false`, `real_platform_send_allowed=false`,
`sent_replies_written=false`, `human_review_required=true`, and
`execution_blocked=true`; it does not write `messages` or `sent_replies`, does
not set delivered/sent, does not call platform send, queues, workers, external
Hooks, real models, network, vectors, or training.

Phase 7.2 adds a tenant-scoped `auto_reply_switch_requests` request/read
boundary and `domain/autoReplySwitchPolicy` read model on top of the Phase 7.1
low-risk allowlist and `autoReplyPreflight`. Admins can record local intent to
request enable, request disable, or keep disabled, with risk acknowledgement and
an optional linked Phase 7.1 preflight. The effective state is still hard-locked:
`effective_auto_reply_enabled=false`, `automatic_send_allowed=false`,
`real_platform_send_allowed=false`, `sent_replies_written=false`,
`human_review_required=true`, and `execution_blocked=true`. The workbench shows
the latest request, linked preflight status, risk confirmation requirement,
blocking reason codes, and why the switch cannot currently enable automatic
sending. Phase 7.2 does not write `messages` or `sent_replies`, does not change
`tenant_configs.auto_reply_enabled` into an effective send switch, and does not
call platform send, queues, workers, external Hooks, real models, network,
vectors, or training.

Phase 7.1 adds a conservative tenant-scoped
`low_risk_intent_allowlists` configuration/read boundary and
`domain/autoReplyPreflight` read model. The preflight reads only the current
tenant's allowlist, visible draft, Phase 4 context sources, latest Phase 5
Mock Hooks result, tenant auto-reply config, conversation, and customer
manual-priority context. It reports whether the intent is allowlisted, whether
Phase 4 fact basis exists, whether Phase 5 Hooks fully passed, whether the
tenant switch is only read/closed, and why human review is still required.
Even when a booking/address/service-scope low-risk intent matches and Hooks
pass, the read model fixes `automatic_send_allowed=false`,
`real_platform_send_allowed=false`, `sent_replies_written=false`,
`human_review_required=true`, and `execution_blocked=true`. It never writes
`messages` or `sent_replies`, never sets delivered/sent, never calls a real
platform, queue, worker, external Hooks service, real model, vector store, or
training path.

Phase 6.4 closes the minimum Phase 6 acceptance gap for local deterministic
Mock AI drafts: the same customer question can now produce different
pre-review wording for different merchants. `domain/speechStyle` exposes a
tenant-scoped `style_application_context` built from visible
`merchant_tone_profiles`, `speech_samples`, `style_feature_summary`, and
read-only `style_revision_insights`. `domain/aiSuggestion` passes that context
only to the local Mock ModelProvider, which applies style to greeting,
confirmation phrasing, sentence shape, and review notes while leaving facts in
Phase 4 `context_sources` and merchant variables. Draft and workbench read
models show applied and unused style references plus the reason human review
is still required. The boundary remains
`human_review_required=true`, `automatic_send_allowed=false`,
`sent_replies_written=false`, `training_used=false`,
`vector_store_used=false`, `real_model_network_called=false`, and
`fact_source_allowed=false` for style references.

Phase 6.3 adds a deterministic local `style_revision_insights` read model and
`style_learning_candidates` list derived only from current-tenant
`review_decisions`. It summarizes human edit traces such as replaced
expressions, adopted openings and closings, reject/rewrite reason summaries,
and edit length or tone-label deltas. Every candidate remains
`needs_human_review` with source decision ids and `evidence_refs`, and it is
explicitly `style_reference_only=true`, `fact_source_allowed=false`,
`training_used=false`, `vector_store_used=false`,
`real_model_network_called=false`, `automatic_send_allowed=false`,
`sent_replies_written=false`, and `applied_to_speech_samples=false`.

Phase 6.2 builds on the `speech_samples` and `merchant_tone_profiles`
boundary by adding a deterministic local `style_feature_summary` read model.
The summary shows sample/status counts, common address style, sentence
patterns, sentence length buckets, tone tag statistics, recommended expression
statistics, forbidden expression reminders, applicable scene coverage, source
coverage, sample type coverage, and traceable `evidence_refs` back to the
current tenant's sample or tone-profile fields. It is exposed in the
workbench for human inspection only with `style_reference_only=true`,
`fact_source_allowed=false`, `training_used=false`,
`vector_store_used=false`, `real_model_network_called=false`,
`automatic_send_allowed=false`, and `sent_replies_written=false`.

Phase 6.1 adds `speech_samples` and `merchant_tone_profiles` as protected
tenant-scoped style-reference resources. They can be read by staff and managed
by tenant admins in the local mock store, and the workbench shows what future
style guidance may reference. These records are explicitly
`style_only_not_fact`: they do not act as factual knowledge, do not override the
knowledge base or Hooks, do not enter the Phase 3 AI draft generation prompt,
do not train, do not write vectors or embeddings, do not call real models or
external Hooks, and do not enable automatic sending.

Phase 5.6 keeps the Phase 3/4/5.1/5.2/5.3/5.4/5.5 suggestion, knowledge,
high-risk, fact-check, prohibited-rule, risk-scene, and auto-reply permission
boundaries closed while extending the same local deterministic safety gate
before any customer-facing send boundary. Mock
AI suggestion drafts are still written only to `reply_drafts`, but they now
immediately receive a tenant-scoped `hook_results` safety record from
`domain/replySafety`. The result exposes
`safety_status`, `risk_level`, `requires_human_review=true`,
`auto_send_allowed=false`, `automatic_send_allowed=false`, `block_reasons`,
`risk_reasons`, `risk_categories`, `fact_check_status`,
`fact_check_reasons`, `unsupported_claims`, `conflicting_claims`,
`missing_basis_reasons`, `prohibited_rule_status`,
`prohibited_rule_reasons`, `matched_prohibited_rules`, `matched_rule_ids`,
`prohibited_rule_categories`, `risk_scene_status`, `risk_scene_level`,
`risk_scene_reasons`, `matched_risk_scenes`, `risk_scene_categories`,
`auto_reply_permission_status`, `auto_reply_permission_reasons`,
`auto_reply_permission_sources`, `auto_reply_policy_snapshot`,
`manual_priority_required`, `mock_permission_checked_at`,
`handoff_required`, `handoff_reason_summary`, `handoff_reason_codes`,
`handoff_reason_details`, `handoff_basis_context_source_ids`,
`handoff_audit_snapshot`, `mock_handoff_recorded_at`,
`mock_fact_checked_at`, `mock_prohibited_rule_checked_at`,
`mock_risk_scene_checked_at`, `mock_checked_at`, and basis `context_source` ids
for workbench display. Drafts that mention price, address/business hours,
promotions, or after-sales policy without matching tenant context sources are
still blocked for human review. Deterministic conflicts against matched
pricing, location-hours, promotion, or after-sales policy sources are still
blocked. Merchant-configured forbidden promises and attention notes still
deterministically block configured forbidden commitments. Phase 5.4 adds
deterministic risk-scene classification for refund/return/exchange/
compensation, complaint/bad-review/exposure threats, amount or price disputes,
sensitive credentials/account security, off-platform transactions, and
high-emotion or repeated unresolved follow-ups. These scenes are shown with a
level, category, reason, and staff handoff prompt. Phase 5.5 then reads only
the current tenant auto-reply config plus current conversation/customer manual
priority and safety status to show whether future auto-reply preconditions are
blocked or pass. Phase 5.6 then summarizes baseline safety, fact-check,
prohibited-rule, risk-scene, and auto-reply permission reasons into a readable
handoff record and audit snapshot for staff and merchant workbench display,
without replacing the original fields. Even when that permission status passes,
Phase 5.6 keeps
`auto_send_allowed=false` and `automatic_send_allowed=false` and records that
Phase 7 is required before any automatic sending.

Phase 5 closeout audit found the implemented Hooks safety scope acceptable for
moving to Phase 6.1. Phase 6.1, Phase 6.2, Phase 6.3, and Phase 6.4 are
implemented as conservative boundaries only: tenant-scoped speech samples and
merchant tone profiles are visible as style references, Phase 6.2 summarizes
them with read-only match basis, Phase 6.3 summarizes human revision style
signals from `review_decisions` as read-only candidates, and Phase 6.4 applies
only style wording to local Mock AI drafts while factual answers continue to
depend on merchant variables and knowledge items plus Phase 5 safety checks.

Phase 2.20-2.55 export, delivery, pre-send review, multi-authorization,
evidence package, preflight, and request-placeholder chains are frozen for
later safety reuse. Phase 2.56 is not started. Phase 5.6 does not call
Doubao, OpenAI, or any real model API; train; embed; use a vector database;
write files; create queues; run external Hooks; write `sent_replies`; send
platform messages; generate a replacement AI reply; apply feedback as learning;
modify speech samples or rules; enable effective automatic replies; or perform
real platform sending. Phase 7.1 and 7.2 remain conservative read/request
boundaries only.

This project is building a multi-tenant AI customer-service SaaS in small,
auditable phases. Earlier Phase 2 work added the mock inbound, manual reply,
human queue, manual draft loop, deterministic mock AI suggestion provider,
local mock retrieval context, local Mock Hooks checks, tenant-scoped human
review decision records, feedback sample summaries, pending learning proposal
drafts, proposal review records, application-before change previews, and
tenant-scoped apply request records for proposals whose latest review state is
`approve_for_later` and whose change preview already exists. Phase 2.16 then
added tenant-scoped final confirmation decision records and audit locks for
those pending requests. A decision can only confirm for later execution review,
cancel the request, or block the request. Phase 2.17 aggregates that whole
learning chain into tenant-scoped
read-only evidence packages and deterministic audit timelines. Each package
shows the feedback samples, proposal, proposal review, change preview, apply
request gate, final confirmation decision, audit lock, missing steps, and risk
summary for one learning proposal. Phase 2.18 adds a tenant-scoped acceptance
snapshot and delivery checklist over those evidence packages. The snapshot
reports delivery-check status, checklist items, summary counts, risk items, and
handoff notes for merchant/internal acceptance. It is still only a read model:
there is no apply button, no export button, no effective application logic, and
no `applied_at`/`applied_by`, `activated_at`, `synced_at`, or `live_at` field on
evidence packages, acceptance snapshots, request records, or decision records.
Phase 2.19 adds a tenant-scoped delivery report preview over the acceptance
snapshot. The preview contains report sections, risk disclaimer, handoff
summary, and a local deterministic redaction summary. It does not create a real
PDF/Word/Excel file, does not write a report to disk, does not add download or
send actions, and does not expose effective `exported_at`, `sent_at`,
`delivered_at`, `applied_at`, `activated_at`, `synced_at`, or `live_at` fields.
Phase 2.20 adds a tenant-scoped report export request and human approval gate
over that preview. A request records the source preview, candidate format,
request reason, gate status, approval decision, approval reason, and risk
acknowledgement. Approval only changes the gate to
`approved_for_later_export`; it still does not create files, write disk output,
download, send, sync, deliver, or apply learning.
Phase 2.21 adds a tenant-scoped read-only export execution plan and artifact
manifest preview for those request records. The plan reports plan status,
candidate format, candidate filename, manifest preview items, redaction check
summary, and risk items. It is not a completed export, does not write files,
does not create PDF/Word/Excel/HTML output, and does not provide download,
send, sync, delivery, or apply actions.
Phase 2.22 adds tenant-scoped final confirmation records and non-executable
protection for export plans. A decision can only
`confirm_for_later_generation`, `cancel_generation`, or `block_generation`.
Confirmation records show the confirmer, reason, risk acknowledgement, and an
execution lock that requires future re-check before any real export phase. They
do not create files, write disk output, download, send, sync, deliver, or apply
learning.
Phase 2.23 adds a tenant-scoped read-only export audit evidence package and
pre-execution checklist over the delivery report preview, export request,
export plan, and final confirmation gate. The package reports evidence steps,
missing steps, risk items, and checklist items for future review only. Even
when the package is `ready_for_pre_execution_review`, it still returns
`executable_now=false`; it is not a generated report file, does not download or
send anything, does not sync platforms, and does not apply learning.
Phase 2.24 adds a tenant-scoped read-only export execution preflight and
failure reason view over the export audit evidence package. The preflight
reports checked steps, deterministic failure reasons, manual actions required,
and blocking risk items. Even when the preflight is
`preflight_ready_for_future_execution`, it still returns
`executable_now=false`; it is not a generated report file, does not create a
download, does not send to customers, does not sync platforms, and does not
apply learning.
Phase 2.25 adds a tenant-scoped export execution request placeholder and
second-authorization gate over that preflight. A request records the source
preflight, requester, reason, placeholder status, second-authorization
requirement, authorization status, blocking reasons, and execution lock. A
ready preflight may only create `requested_for_future_execution` or
`waiting_for_second_authorization`; waiting, incomplete, or blocked preflights
can only create a blocked-before-execution gate placeholder. It never creates a
job id, queue entry, worker, file path, download, send, sync, delivery, or
learning-apply output, and it still returns `executable_now=false`.
Phase 2.26 adds tenant-scoped second human authorization decision records and
execution-lock audit over those execution request placeholders. Decisions can
only be `authorize_for_future_execution`, `reject_future_execution`,
`block_before_execution`, or `revoke_future_execution_authorization`.
Authorization requires a visible authorizable request, risk acknowledgement, a
valid execution lock, and a complete visible preflight/request chain. Even an
authorization approval only records the audit gate and keeps
`executable_now=false`; it never creates a job id, queue entry, worker, file
path, download, send, sync, delivery, or learning-apply output.
Phase 2.27 adds a tenant-scoped final read-only export authorization evidence
snapshot over the report preview, export request, export plan, plan
confirmation, audit evidence package, execution preflight, execution request
placeholder, and second authorization decision. The snapshot reports evidence
steps, missing steps, risk items, and final readiness checks. A complete
authorized chain can become `ready_for_internal_final_review`, but it still
keeps `executable_now=false`; it does not create jobs, queues, workers, report
files, file paths, downloads, sends, syncs, deliveries, or learning-apply
outputs.
Phase 2.28 adds a tenant-scoped final handoff overview over that authorization
evidence snapshot. The overview reports handoff status, merchant-visible
summary, handoff sections, operator notes, internal actions required, and risk
summary. A complete ready snapshot can become
`ready_for_internal_handoff_review`, but the overview still keeps
`executable_now=false`; it is not a report export, not a task queue, not file
generation, not a download, not a customer send, not platform sync, and not
learning application.
Phase 2.29 adds tenant-scoped handoff overview confirmation records and
non-delivery protection over that Phase 2.28 overview. Decisions can only be
`confirm_for_future_delivery_review`, `return_for_revision`,
`block_before_delivery`, or `cancel_before_delivery`. A confirmation requires a
visible ready handoff overview, merchant-summary acknowledgement, risk
acknowledgement, a delivery lock, and a complete upstream chain. Even a
confirmation approval keeps `deliverable_now=false` and
`executable_now=false`; it does not generate delivery files, create background
tasks, create queues, download, send to customers, sync platforms, or apply
learning.
Phase 2.30 adds tenant-scoped customer delivery method confirmation
placeholders and pre-delivery review notes over that Phase 2.29 handoff
confirmation. Method statuses can only be
`method_confirmed_for_future_review`, `waiting_for_customer_method_review`,
`blocked_before_customer_delivery`, or
`cancelled_before_customer_delivery`. Method types are future-review labels
only: `manual_review_required`, `offline_customer_contact`, and
`platform_delivery_later`. Even a confirmed method placeholder keeps
`deliverable_now=false` and `executable_now=false`; it does not generate
attachments, create customer links, create tasks or queues, download, send to
customers, sync platforms, or apply learning.
Phase 2.31 adds a tenant-scoped read-only customer delivery method evidence
package and non-sendable pre-send checks over the Phase 2.30 method
placeholder. The package reports whether the customer delivery method is
confirmed, whether upstream handoff evidence is complete, which steps are
missing, and which risks prevent customer-facing action. Even a
`ready_for_presend_review` package keeps `sendable_now=false`,
`deliverable_now=false`, and `executable_now=false`; it does not generate
files, create attachments or links, create tasks or queues, download, send,
sync platforms, or apply learning.
Phase 2.32 adds tenant-scoped pre-send review confirmation gate records over
that evidence package. Decisions can only be
`confirm_for_future_presend_review`, `return_for_missing_evidence`,
`block_presend_review`, or `cancel_presend_review`, and confirmation requires
a visible `ready_for_presend_review` package, no missing evidence or risk
items, risk acknowledgement, and a non-sendable lock. Even a confirmed gate
keeps `sendable_now=false`, `deliverable_now=false`, and
`executable_now=false`; it does not create messages, files, tasks, queues,
downloads, platform requests, deliveries, syncs, or customer-facing actions.
Phase 2.33 adds a tenant-scoped read-only pre-send review evidence package and
non-sendable preflight view over the Phase 2.31 evidence package and Phase
2.32 confirmation gate. The view reports `package_status`, evidence steps,
missing steps, risk items, and `pre_send_preflight_checks`. A complete chain
can become `ready_for_internal_presend_review`, but it still keeps
`sendable_now=false`, `deliverable_now=false`, and `executable_now=false`; it
does not create messages, files, tasks, queues, downloads, platform requests,
deliveries, syncs, or customer-facing actions.
Phase 2.34 adds tenant-scoped customer send request placeholders and the final
human authorization gate after the Phase 2.33 pre-send evidence package.
Statuses can only be `pending_final_send_authorization`,
`returned_for_presend_evidence`, `blocked_before_customer_send`, or
`cancelled_before_customer_send`. Pending authorization requires a visible
`ready_for_internal_presend_review` package, reviewed recipient, reviewed
message preview, risk acknowledgement, send lock, and satisfied upstream
preflight checks. Even pending requests keep `sendable_now=false`,
`deliverable_now=false`, and `executable_now=false`; they do not create
messages, jobs, queues, platform requests, links, attachments, files,
downloads, deliveries, syncs, or customer-facing actions.
Phase 2.35 adds tenant-scoped customer send final authorization decision
records and non-sendable audit locks over those Phase 2.34 request
placeholders. Decisions can only be
`authorize_for_future_customer_send`, `reject_customer_send_request`,
`block_customer_send_request`, or `revoke_customer_send_authorization`, with
statuses such as `authorized_for_future_customer_send`,
`rejected_before_customer_send`, `blocked_before_customer_send`, and
`revoked_before_customer_send`. Authorization requires a visible
`pending_final_send_authorization` request, reviewed recipient, reviewed
message preview, risk acknowledgement, audit lock, send lock, and complete
visible upstream pre-send evidence. Even an authorization approval keeps
`sendable_now=false`, `deliverable_now=false`, and `executable_now=false`; it
does not create messages, jobs, queues, platform requests, links, attachments,
files, downloads, deliveries, syncs, or customer-facing actions.
Phase 2.36 adds a tenant-scoped final read-only customer-send authorization
snapshot over the Phase 2.33 pre-send evidence package, Phase 2.34 customer
send request, and Phase 2.35 authorization decision. The snapshot reports
evidence steps, missing steps, risk items, final send checks, audit lock
summary, and send lock summary. A complete authorized chain can become
`ready_for_internal_customer_send_review`, but it still keeps
`sendable_now=false`, `deliverable_now=false`, and `executable_now=false`; it
does not create messages, jobs, queues, platform requests, links, attachments,
files, downloads, deliveries, syncs, or customer-facing actions.
Phase 2.37 adds a tenant-scoped read-only customer-send handoff overview over
that Phase 2.36 snapshot. The overview reports handoff status,
merchant-visible summary, handoff sections, internal follow-up actions, risk
summary, and final send readiness. A complete ready snapshot can become
`ready_for_internal_customer_send_handoff`, but the overview still keeps
`sendable_now=false`, `deliverable_now=false`, and `executable_now=false`; it
does not create messages, jobs, queues, platform requests, links, attachments,
files, downloads, deliveries, syncs, or customer-facing actions.
Phase 2.38 adds tenant-scoped customer-send handoff confirmation gate records
over that Phase 2.37 overview. Decisions can only be
`confirm_for_future_customer_send_review`, `return_customer_send_handoff`,
`block_customer_send_handoff`, or `cancel_customer_send_handoff`. Confirmation
requires a visible `ready_for_internal_customer_send_handoff` overview, risk
acknowledgement, handoff lock, send lock, and complete upstream evidence.
Even a confirmed gate keeps `sendable_now=false`, `deliverable_now=false`, and
`executable_now=false`; it does not create messages, jobs, queues, platform
requests, links, attachments, files, downloads, deliveries, syncs, or
customer-facing actions.
Phase 2.39 adds a tenant-scoped read-only customer-send handoff evidence
package and final no-send checklist over the Phase 2.36 snapshot, Phase 2.37
handoff overview, and Phase 2.38 handoff confirmation. A complete chain can
become `ready_for_final_customer_send_review`, but it still keeps
`sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
Missing snapshot, overview, or confirmation records, return/block/cancel
decisions, unacknowledged risk, missing handoff lock, missing audit lock, or
missing send lock are reported only in `missing_steps`, `risk_items`, and
`final_no_send_checks`; the package does not backfill source records and does
not create messages, jobs, queues, platform requests, links, attachments,
files, downloads, deliveries, syncs, or customer-facing actions.
Phase 2.40 adds a tenant-scoped read-only customer-send execution preflight
and failure-reason view over that Phase 2.39 package. A complete source
package can become `ready_for_future_customer_send_execution`, but the
preflight still keeps `sendable_now=false`, `deliverable_now=false`, and
`executable_now=false`; waiting, incomplete, blocked, risk, handoff-lock, and
send-lock gaps are reported only as failure reasons, manual follow-up actions,
risk items, preflight checks, and send-lock summary.
Phase 2.41 adds tenant-scoped customer-send execution request placeholders
and a second human authorization gate over that Phase 2.40 preflight. A ready
preflight with risk acknowledgement, execution lock, send lock, no failure
reasons, no risks, and satisfied checks can create
`pending_second_send_authorization`. Waiting, incomplete, or blocked
preflights can only be returned, blocked, or cancelled as gate placeholders.
Even a pending second authorization keeps `sendable_now=false`,
`deliverable_now=false`, and `executable_now=false`; it does not create
messages, jobs, queues, platform requests, links, attachments, files,
downloads, deliveries, syncs, or customer-facing actions.
Phase 2.42 adds tenant-scoped customer-send execution second human
authorization decisions and execution-lock/send-lock audit over the Phase 2.41
request placeholder. Only `pending_second_send_authorization` can record
`authorize_for_future_customer_send_execution`, and authorization requires risk
acknowledgement, execution lock, send lock, and a complete upstream evidence
chain. Returned, blocked, cancelled, waiting, or incomplete sources can only
record reject, block, or revoke gate decisions. Even an authorized decision
keeps `sendable_now=false`, `deliverable_now=false`, and
`executable_now=false`; it does not create messages, jobs, queues, platform
requests, links, attachments, files, downloads, deliveries, syncs, or
customer-facing actions.
Phase 2.43 adds a tenant-scoped customer-send execution authorization
evidence package and final read-only execution acceptance snapshot over the
Phase 2.40 preflight, Phase 2.41 execution request placeholder, and Phase
2.42 second authorization decision. A complete authorized chain can become
`ready_for_internal_customer_send_execution_acceptance`, but it still keeps
`sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
Missing preflight, request, or authorization evidence returns waiting or
incomplete status with `missing_steps`; rejected, blocked, revoked, returned,
cancelled, unacknowledged risk, missing locks, or upstream gaps return blocked
risk evidence. The snapshot does not create messages, jobs, queues, platform
requests, links, attachments, files, downloads, deliveries, syncs, or
customer-facing execution.
Phase 2.44 adds a tenant-scoped customer-send execution final read-only
overview and internal handoff note view over the Phase 2.43 acceptance
snapshot. A complete ready snapshot can become
`ready_for_internal_customer_send_execution_handoff`, but the overview still
keeps `sendable_now=false`, `deliverable_now=false`, and
`executable_now=false`. Missing, waiting, incomplete, blocked, rejected,
revoked, cancelled, unacknowledged-risk, missing-lock, or upstream-gap
snapshots are reported as waiting, incomplete, or blocked handoff evidence with
`missing_steps`, `risk_items`, `internal_handoff_notes`, and
`final_readiness_checks`; the overview does not create or repair source
records and does not start customer-send execution.
Phase 2.45 adds a tenant-scoped customer-send execution overview confirmation
record and non-executable protection read model over the Phase 2.44 overview.
A ready overview can be confirmed only for future internal review discussion;
waiting, incomplete, blocked, risky, missing-lock, missing-step, or
unacknowledged-risk overviews can only be returned, blocked, or cancelled.
Every confirmation record remains gate-only and keeps `sendable_now=false`,
`deliverable_now=false`, and `executable_now=false`; it never creates an
execution request, customer message, task, queue, platform request, download,
file, AI call, Hooks call, or customer-facing execution.
Phase 2.46 adds a tenant-scoped customer-send execution overview confirmation
chain evidence package and final non-executable checklist over the Phase 2.43
authorization evidence package, Phase 2.44 final overview, and Phase 2.45
overview confirmation. A complete confirmed chain can become
`ready_for_final_customer_send_execution_non_executable_review`, but it still
keeps `sendable_now=false`, `deliverable_now=false`, and
`executable_now=false`. Missing Phase 2.43, Phase 2.44, or Phase 2.45 evidence
is reported as waiting or incomplete with `missing_steps`; blocked or risky
source packages, returned/blocked/cancelled confirmations, unacknowledged risk,
missing locks, and upstream gaps remain visible in `risk_items` and final
non-executable checks. The package is read-only and does not create
confirmation records, execution requests, messages, tasks, queues, platform
requests, downloads, files, AI calls, Hooks calls, or customer-facing
execution.
Phase 2.47 adds a tenant-scoped customer-send execution final review preflight
and failure reason view over the Phase 2.46 package. A ready Phase 2.46 package
can become `ready_for_future_customer_send_execution_review_preflight`, but the
preflight still keeps `sendable_now=false`, `deliverable_now=false`, and
`executable_now=false`. Waiting, incomplete, blocked, risky, missing-lock,
missing-step, or failed final-check states are reported only in
`failure_reasons`, `missing_steps`, `risk_items`, and `final_review_checks`.
The view is read-only and does not create execution requests, confirmations,
messages, tasks, queues, platform requests, downloads, files, AI calls, Hooks
calls, or customer-facing execution.
The system
still never writes AI suggestions or accepted drafts to customer/staff
messages, never creates sent reply records, never calls Doubao or another real
model API, never uses embeddings or a vector database, never calls a real
external Hooks service, never applies autonomous learning, never modifies
merchant knowledge/config/style/model settings, and never sends anything to a
platform.

## Scope In This Phase

- Keeps the minimal `ChannelAdapter` boundary for receiving messages,
  translating platform events, syncing customer/conversation state, and future
  message sending.
- Keeps tenant-scoped mock `channels` fixtures for WeCom accounts.
- Converts mock WeCom inbound text payloads into the internal message shape with
  `tenant_id`, `channel_type`, `channel_id`, `external_customer_id`,
  `message_type`, `content`, `received_at`, and `raw_payload`.
- Ingests the transformed mock inbound message into the current in-memory mock
  store by finding or creating the tenant customer and conversation.
- Writes a customer inbound `messages` row, preserves `raw_payload`, updates the
  conversation preview/status timestamps, and records `message_received` usage
  plus an audit event.
- Lets an authenticated tenant user create a mock staff reply for a visible
  conversation.
- Writes the manual reply as a `messages` row with `sender_type=staff`,
  `sent_by_ai=false`, and `sent_by_user_id` set to the current user.
- Updates conversation preview, timestamp, and handling state after the manual
  mock reply.
- Records tenant-bound `message_sent_manual_mock` usage and
  `messages.manual_reply_created` audit.
- Lets the existing protected workbench reads show the newly ingested
  conversation, customer message, and staff mock reply.
- Adds workbench message display fields such as `origin_label`,
  `display_sender`, and `delivery_label` while preserving `sender_type`,
  `message_type`, `sent_by_ai`, `sent_by_user_id`, and `created_at`.
- Exposes conversation handling state for the UI, including
  `handling_status`, `priority`, `assigned_user_id`, `manual_priority`,
  `manual_priority_level`, `last_reply_mode`, `ai_suggestion_status`, and
  `platform_delivery_status`.
- Filters the tenant-scoped workbench conversation list by human handling
  status, priority, assigned user, manual-priority level, and last reply mode.
- Uses stable `last_reply_mode` display/filter values:
  `customer`, `manual`, `none`, and `reserved_ai`.
- Adds tenant-scoped `reply_drafts` mock records for manual reply drafts with
  `draft`, `pending_approval`, `approved`, and `rejected` approval statuses.
- Lets authenticated tenant users create manual drafts, update draft content,
  submit drafts for approval, and change approval status.
- Adds a minimal `domain/aiSuggestion` boundary with a deterministic local mock
  provider.
- Adds tenant-scoped `knowledge_items` fixtures for merchant talking points and
  knowledge material with `knowledge_item_id`, `tenant_id`, `title`, `content`,
  `tags`, `enabled`, `created_by_user_id`, and `updated_at`.
- Adds a minimal `domain/knowledge` boundary for creating, reading, and
  deterministically retrieving enabled merchant materials from the in-memory
  mock store.
- Builds local mock retrieval context from conversation text, customer tags,
  conversation intent, and simple keyword/tag matching. Returned context sources
  include source type, source id, knowledge item id, tenant id, title, tags,
  matched terms, relevance score, and excerpt.
- Lets an authenticated tenant user generate one mock AI suggestion for a
  visible conversation using tenant config placeholders, recent conversation
  context, and local mock retrieval context sources.
- Stores mock AI suggestions in `reply_drafts` with
  `source=mock_ai_suggestion`, `approval_status=pending_approval`, and
  `platform_delivery_status=not_sent`.
- Stores mock AI suggestion `context_sources` and retrieval metadata on the
  draft for UI and test verification.
- Exposes mock AI suggestion draft source, provider metadata, pending human
  review state, and "not sent" delivery state in the workbench read model and
  static UI.
- Records mock AI suggestion usage and audit while explicitly marking no real
  model network call, no Doubao API call, no vector store, no platform message
  send, and Phase 5.2 local Mock Hooks preflight status attached before any
  send boundary.
- Adds `domain/replySafety` for local deterministic Mock Hooks checks on
  visible tenant reply drafts.
- Stores Mock Hooks results in tenant-scoped `hook_results` with pass/block
  status, risk level, block reasons, risk reasons, risk categories, basis
  context source ids, fact-check status, unsupported/conflicting claims,
  checked time, checked user, tenant id, and draft id.
- Stores human review decisions in tenant-scoped `review_decisions` with
  `review_decision_id`, `tenant_id`, `draft_id`, `conversation_id`, `decision`,
  `candidate_id`, `original_ai_text`, `human_final_text`, rejection/rewrite
  reason fields, optional `mock_manual_message_id`, `operator_user_id`,
  `comment`, `edited_content`, `reviewed_by_user_id`, and `created_at`.
- Supports stable human decision values: `accept`, `edit`, `reject`, and
  `request_rewrite`.
- Records accept decisions as feedback only; they do not send platform
  messages.
- Records edit decisions with human-edited content while preserving the
  original draft content, provider metadata, prompt context, and audit trace.
- Records reject decisions with a comment and keeps the original draft instead
  of deleting it.
- Records request-rewrite decisions without triggering a real model call or
  automatic rewrite generation.
- Updates draft read-model fields such as `review_status` and
  `feedback_status` so the workbench can show the latest human feedback state.
- Exposes reviewer, review comment, edited flag, edited content, original AI
  text, human final text, difference summary, optional mock staff message
  linkage, and feedback learning label in the workbench detail.
- Makes clear in the workbench read model and static demo that accepted,
  edited, rejected, and rewrite-requested drafts are still not sent platform
  messages.
- Marks review feedback as future learning input only; Phase 2.17 does not
  automatically update merchant knowledge, speech samples, rules, or model
  configuration.
- Adds `domain/feedbackAnalysis` as a tenant-scoped read model over
  `review_decisions`.
- Summarizes accept, edit, reject, and request-rewrite feedback counts for the
  current tenant only.
- Breaks feedback counts down by original draft source, including manual drafts
  and `mock_ai_suggestion` drafts.
- Calculates basic quality indicators such as edit rate, reject rate, and
  request-rewrite rate from review decisions only.
- Lists feedback samples with decision, original draft body, human-edited
  content, review comment, reviewer, conversation id, draft id, and draft
  source.
- Preserves the relationship between the original mock AI draft and the human
  edit as an audit trail for future learning proposals.
- Updates the static workbench demo with feedback summary cards, quality
  metrics, source breakdown, and auditable sample rows.
- Keeps feedback analysis as the source read model for proposal drafts; the
  generated proposals remain pending review and do not update knowledge,
  speech samples, rules, or model configuration.
- Adds `domain/learningProposal` as a tenant-scoped draft generator over
  `review_decisions` / feedback samples.
- Generates only pending learning proposal drafts with stable
  `proposal_type` values such as `style_tip`, `knowledge_gap`, and
  `rule_suggestion`.
- Records `learning_proposal_id`, `tenant_id`, `proposal_type`, `title`,
  `summary`, `reason`, `source_decision_ids`, `status`, and `created_at` for
  each proposal draft.
- Requires authenticated tenant context plus learning-proposal permissions to
  read or generate proposal drafts.
- Shows pending learning proposal drafts in the static workbench with source
  samples, reasons, source decision ids, and status.
- Makes clear that proposal drafts are not approved, not applied, and this
  phase has no apply action or apply logic.
- Keeps `knowledge_items`, tenant config, speech samples, style/rule data,
  model settings, messages, sent replies, and platform delivery unchanged when
  proposal drafts are generated.
- Adds tenant-scoped `learning_proposal_reviews` records with
  `proposal_review_id`, `tenant_id`, `learning_proposal_id`, `decision`,
  `comment`, `reviewed_by_user_id`, and `created_at`.
- Supports proposal review decisions `approve_for_later`, `reject`, and
  `needs_more_evidence`.
- Updates proposal read-model fields such as `review_status`, latest reviewer,
  latest review comment, and latest review time without changing proposal
  source samples or deleting the proposal.
- Requires authenticated tenant context plus `learning_proposal_reviews`
  permissions to read or write proposal review records.
- Shows proposal review status, comments, and reviewer in the static workbench,
  and explicitly says approved-for-later proposals are still not applied.
- Keeps `knowledge_items`, tenant config, speech samples, style/rule data,
  model settings, messages, sent replies, and platform delivery unchanged when
  proposal reviews are recorded.
- Adds tenant-scoped `change_previews` records for application-before preview
  of proposals whose latest review state is `approve_for_later`.
- Maps proposal types deterministically: `style_tip` previews a `style_rule`
  candidate, `knowledge_gap` previews a `knowledge_item` candidate, and
  `rule_suggestion` previews a `merchant_rule` candidate.
- Records preview fields such as `change_preview_id`, `tenant_id`,
  `learning_proposal_id`, `target_type`, `target_label`, `proposed_change`,
  `impact_summary`, `impact_checks`, `risk_flags`, and `created_at`.
- Adds local deterministic impact checks for whether the preview affects fact
  knowledge, may affect auto-reply scope, requires second review, or lacks
  enough source samples.
- Requires authenticated tenant context plus `change_previews:read/write`
  permissions to read or generate previews.
- Shows change previews, impact checks, and risk flags in the static
  workbench while explicitly marking them as not effective and not applicable.
- Keeps preview generation read-model-only: it does not write knowledge items,
  tenant config, speech samples, style rules, merchant rules, model settings,
  messages, sent replies, training jobs, real AI calls, Hooks calls, or
  platform messages.
- Keeps preview records free of `apply`, `apply_at`, and `applied_by` fields.
- Adds tenant-scoped `learning_proposal_apply_requests` records for final
  confirmation before any future application phase.
- Creates apply requests only when the current tenant has both an
  `approve_for_later` learning proposal and an existing change preview for that
  proposal.
- Records `apply_request_id`, `tenant_id`, `learning_proposal_id`,
  `change_preview_id`, `requested_by`, `request_status`,
  `confirmation_required`, `confirmation_summary`, `risk_acknowledgement`,
  `created_at`, and `updated_at`.
- Uses only gate statuses for requests, such as
  `pending_final_confirmation`, `confirmed_for_later_execution`, `cancelled`,
  and `blocked`; request records do not use effective statuses such as applied,
  active, synced, or live.
- Keeps requests pending final confirmation when preview risk flags or impact
  checks require second review, and exposes those reasons in the confirmation
  and risk acknowledgement fields.
- Requires authenticated tenant context plus
  `learning_proposal_apply_requests:read/write` permissions to read or create
  apply requests.
- Shows final-confirmation apply requests in the static workbench with source
  proposal, preview target, impact checks, and risk acknowledgement status.
- Keeps apply requests as a non-effective gate: they do not write knowledge
  items, tenant config, speech samples, style rules, merchant rules, model
  settings, messages, sent replies, training jobs, real AI calls, Hooks calls,
  or platform messages.
- Keeps request records free of `applied_at`, `applied_by`, `activated_at`,
  `activated_by`, `synced_at`, and `synced_by` fields.
- Adds tenant-scoped `learning_proposal_confirmation_decisions` records for
  final confirmation decisions and audit locks.
- Records `confirmation_decision_id`, `tenant_id`, `apply_request_id`,
  `learning_proposal_id`, `change_preview_id`, `decision`, `decided_by`,
  `decision_reason`, `risk_acknowledged`, `audit_lock`, and `created_at`.
- Supports only gate/audit decision values:
  `confirm_for_later_execution`, `cancel_request`, and `block_request`.
- Creates decisions only for current-tenant apply requests whose status is
  `pending_final_confirmation`.
- Requires explicit risk acknowledgement before confirming a risky preview for
  later execution review; unacknowledged risk may be blocked while retaining
  the audit lock.
- Requires authenticated tenant context plus
  `learning_proposal_confirmation_decisions:read/write` permissions to read or
  record decisions.
- Shows final confirmation decisions and audit locks in the static workbench,
  including decision maker, reason, risk acknowledgement, request status, and
  the chain-verification lock.
- Keeps confirmation decisions as non-effective audit records: they do not
  write knowledge items, tenant config, speech samples, style rules, merchant
  rules, model settings, messages, sent replies, training jobs, real AI calls,
  Hooks calls, or platform messages.
- Keeps decision and request records free of `applied_at`, `applied_by`,
  `activated_at`, `activated_by`, `synced_at`, `synced_by`, and `live_at`
  fields.
- Adds `domain/learningProposalEvidencePackage` as a tenant-scoped read model
  over the existing feedback -> proposal -> review -> preview -> request ->
  decision/audit-lock chain.
- Produces one `evidence_package_id` per visible learning proposal with
  `chain_status`, `chain_steps`, `evidence_refs`, `missing_steps`,
  `risk_summary`, `audit_lock_summary`, and deterministic `generated_at`.
- Uses only audit/read-model chain statuses:
  `draft_only`, `reviewed`, `previewed`, `requested`,
  `confirmed_for_later_execution`, `blocked`, `cancelled`, and `incomplete`.
- Reports missing preview, apply request, confirmation decision, audit lock, or
  original feedback source in `missing_steps` without creating replacement
  records.
- Requires authenticated tenant context plus `learning_evidence_packages:read`
  and the underlying chain read permissions to read evidence packages.
- Shows learning evidence packages and audit timelines in the static workbench,
  including chain steps, missing steps, evidence references, risk summaries,
  and audit-lock summaries.
- Keeps evidence packages as non-effective read models: they do not write
  knowledge items, tenant config, speech samples, style rules, merchant rules,
  model settings, messages, sent replies, training jobs, real AI calls, Hooks
  calls, vector stores, or platform messages.
- Keeps evidence packages free of `applied_at`, `applied_by`, `activated_at`,
  `synced_at`, and `live_at` fields.
- Adds `domain/learningAcceptanceSnapshot` as a tenant-scoped acceptance
  snapshot read model over existing evidence packages.
- Produces one `acceptance_snapshot_id` per current tenant with
  `snapshot_status`, `checklist_items`, `summary_counts`, `risk_items`,
  `handoff_notes`, and deterministic `generated_at`.
- Uses only delivery-check statuses:
  `ready_for_internal_review`, `needs_more_evidence`, `blocked_by_risk`, and
  `incomplete`; no status means applied, active, synced, or live.
- Summarizes evidence package status distribution, complete chain counts,
  missing preview/request/confirmation/audit-lock counts, blocked/cancelled
  counts, risk acknowledgement coverage, and no-effective-write coverage.
- Reports missing evidence and risk items without creating previews, requests,
  decisions, audit locks, knowledge updates, exports, platform sends, model
  calls, training jobs, vector writes, or external Hooks calls.
- Shows the acceptance snapshot in the static workbench with checklist pass/fail
  state, summary counts, risk items, and handoff notes.
- Keeps acceptance snapshots free of `applied_at`, `applied_by`,
  `activated_at`, `synced_at`, and `live_at` fields.
- Adds `domain/learningDeliveryReportPreview` as a tenant-scoped report draft
  read model over the current acceptance snapshot.
- Produces one `delivery_report_preview_id` per current tenant with
  `report_status`, `source_snapshot_id`, `report_sections`,
  `redaction_summary`, `risk_disclaimer`, `handoff_summary`, and
  deterministic `generated_at`.
- Uses only preview/check statuses: `preview_ready`, `needs_more_evidence`,
  `blocked_by_risk`, and `incomplete`; no status means exported, sent,
  delivered, applied, active, synced, or live.
- Runs local deterministic redaction checks for token/password/cookie/key-like
  values, phone numbers, ID-card-like values, and bank-card-like values, then
  exposes categories and counts instead of raw sensitive fragments.
- Shows the delivery report draft and redaction preview in the static
  workbench, with explicit copy that it is not a generated file, not customer
  messaging, and not a write to knowledge, speech samples, rules, or model
  configuration.
- Keeps delivery report previews free of `exported_at`, `sent_at`,
  `delivered_at`, `applied_at`, `applied_by`, `activated_at`, `synced_at`, and
  `live_at` fields and does not expose export/download/send action fields.
- Adds `domain/learningReportExportRequest` as a tenant-scoped report export
  request and human approval gate model over the current delivery report
  preview.
- Produces `report_export_request_id`, `tenant_id`,
  `delivery_report_preview_id`, `requested_by`, `request_status`,
  `requested_format`, `request_reason`, `approval_required`,
  `approval_decision`, `approved_by`, `approval_reason`,
  `risk_acknowledged`, `source_report_status`, `risk_summary`, `created_at`,
  and `updated_at`.
- Uses only gate statuses: `pending_approval`,
  `approved_for_later_export`, `rejected`, and `blocked_by_risk`.
- Uses only candidate format labels: `pdf_candidate`, `docx_candidate`, and
  `html_candidate`; no real PDF/Word/Excel/HTML file is generated.
- Creates requests only from the current tenant's visible delivery report
  preview. Cross-tenant preview ids are not visible and cannot create requests.
- Keeps `preview_ready` reports in `pending_approval` first; blocked,
  incomplete, or needs-more-evidence previews cannot be directly approved.
- Records approve/reject/block manual decisions with audit. Approval only marks
  `approved_for_later_export`; reject/block record the reason and risk flag.
- Shows the report export request and human approval gate in the static
  workbench, explicitly stating that approval is not a completed export and no
  report file is sent to customers.
- Keeps report export requests free of `exported_at`, `downloaded_at`,
  `sent_at`, `delivered_at`, `synced_at`, `live_at`, and `applied_at` fields
  and does not expose real export/download/send/sync/apply action fields.
- Adds `domain/learningReportExportPlan` as a tenant-scoped read-only export
  execution plan and artifact manifest preview over visible report export
  requests.
- Produces `export_plan_id`, `tenant_id`, `report_export_request_id`,
  `delivery_report_preview_id`, `plan_status`, `planned_format`,
  `planned_filename`, `artifact_manifest_preview`,
  `redaction_check_summary`, `risk_items`, and `generated_at`.
- Uses only plan statuses: `plan_ready`, `waiting_for_approval`,
  `blocked_by_risk`, and `incomplete`.
- Uses only candidate format labels inherited from the request:
  `pdf_candidate`, `docx_candidate`, and `html_candidate`.
- Maps `approved_for_later_export` requests to `plan_ready` only when the
  current tenant can still see the source report preview, the approval record
  and risk acknowledgement are present, and redaction checks are clear.
- Maps pending requests to `waiting_for_approval`; rejected or blocked requests
  to `blocked_by_risk`; missing request/preview/approval evidence to
  `incomplete`; and redaction risk to `blocked_by_risk`.
- Shows the export execution plan and artifact manifest preview in the static
  workbench, explicitly stating this is not an exported file, no report file is
  generated, and nothing is sent to customers.
- Keeps export plans free of `exported_at`, `downloaded_at`, `sent_at`,
  `delivered_at`, `synced_at`, `live_at`, and `applied_at` fields and does not
  expose real export/download/send/sync/apply action fields.
- Adds `domain/learningReportExportPlanConfirmation` as a tenant-scoped final
  confirmation and non-executable protection model over visible export plans.
- Records `export_plan_confirmation_id`, `tenant_id`, `export_plan_id`,
  `report_export_request_id`, `decision`, `decided_by`, `decision_reason`,
  `risk_acknowledged`, `execution_lock`, and `created_at`.
- Supports only gate/audit decision values:
  `confirm_for_later_generation`, `cancel_generation`, and
  `block_generation`.
- Allows `confirm_for_later_generation` only when the current tenant can see a
  `plan_ready` export plan with clear redaction status, complete manifest
  preview, and explicit risk acknowledgement.
- Keeps waiting, incomplete, or blocked plans non-executable; they can only be
  cancelled or blocked.
- Shows final confirmation state and execution lock in the static workbench,
  explicitly stating that confirmation is not file generation and still does
  not provide PDF/Word/Excel/HTML output, download, customer send, platform
  sync, or apply logic.
- Keeps export plan confirmation records free of `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, and `applied_at` fields.
- Blocks drafts with missing context sources from any automatic-send path and
  records a reason that staff must add or verify evidence.
- Marks refund, complaint, bad-review, compensation, and amount-dispute
  keywords as high-risk reasons that require human handling.
- Keeps `automatic_send_allowed=false`, `requires_human_review=true`, and
  `platform_delivery_status=not_sent` even when the local Mock Hooks status is
  `pass`.
- Exposes the current conversation draft and approval state in the workbench
  detail read model.
- Records manual draft create/update/approval actions in audit and usage without
  generating AI replies, running Hooks, sending platform messages, or creating
  final sent reply records.
- Updates the static workbench demo with queue entries for waiting-human,
  manually replied, high-priority, and all conversations. Each row shows the
  mock handling status, priority, assignee, manual-priority level, and last
  reply mode.
- Updates the static workbench demo with reply draft status cards and detail
  state that clearly marks approved drafts as still not sent to the platform.
- Keeps customer messages and staff manual mock replies visibly distinct, and
  marks staff replies as not AI generated and not actually sent to WeCom.
- Keeps adapter code outside AI generation, Hooks decisions, model providers,
  database access, and live platform callbacks.

## Explicitly Out Of Scope

- No real database.
- No real registration or production login flow.
- No real WeCom integration or callback HTTP service.
- No platform message sending.
- No real AI reply generation or real model-provider network call.
- No Doubao or Volcengine API integration.
- No vector database or embedding retrieval.
- No real knowledge database beyond tenant-scoped in-memory mock material.
- No real vector database, embedding service, or retrieval provider.
- No real external Hooks or risk-control service.
- No autonomous learning applied from review feedback.
- No applied learning proposals or proposal activation.
- No automatic knowledge base, speech sample, rule, or model configuration
  changes from accept/edit/reject/request-rewrite decisions.
- No automatic knowledge base, speech sample, rule, or model configuration
  changes from proposal review decisions, including `approve_for_later`.
- No real application of learning proposal previews.
- No real application of learning proposal apply requests.
- No real application from final confirmation decisions, audit locks, or
  learning evidence packages.
- No real application, export package, platform synchronization, or autonomous
  delivery from acceptance snapshots.
- No real report file, report disk write, customer handoff send, download
  action, export action, platform synchronization, or autonomous delivery from
  delivery report previews.
- No real report file, report disk write, customer handoff send, download
  action, export action, platform synchronization, or autonomous delivery from
  report export requests or their approval decisions.
- No real report file, report disk write, customer handoff send, download
  action, export action, platform synchronization, or autonomous delivery from
  export execution plans or artifact manifest previews.
- No real report file, report disk write, customer handoff send, download
  action, export action, platform synchronization, or autonomous delivery from
  export plan final confirmation records or execution locks.
- No real report file, report disk write, customer handoff send, download
  action, export action, platform synchronization, or autonomous delivery from
  export audit evidence packages or pre-execution checklists.
- No real report file, report disk write, customer handoff send, download
  action, export action, platform synchronization, queue task, worker, file
  path, or autonomous delivery from export execution preflights and failure
  reason views.
- No learning evidence package status that means applied, active, synced, or
  live.
- No acceptance snapshot status that means applied, active, synced, or live.
- No delivery report preview status that means exported, sent, delivered,
  applied, active, synced, or live.
- No report export request status that means exported, downloaded, sent,
  delivered, synced, live, or applied.
- No report export plan status that means exported, downloaded, sent,
  delivered, synced, live, or applied.
- No export audit evidence package status that means generated, exported,
  downloaded, sent, delivered, synced, live, or applied.
- No export execution preflight status that means generated, exported,
  downloaded, sent, delivered, synced, live, or applied.
- No apply button, apply endpoint, apply status, `apply_at`, or `applied_by`
  preview fields.
- No `applied_at`, `applied_by`, `activated_at`, `activated_by`, `synced_at`,
  or `synced_by` apply request fields.
- No full production Hooks rules.
- No automatic replies.
- No Meituan, Dianping, Douyin, or personal WeChat automation.
- No hard-coded platform, model-provider, or secret configuration.
- No complete customer-service business loop.

## Technical Choices

- Native ESM, HTML, and CSS for the current shell.
- Node.js scripts for dev server, lint, syntax check, build, and tests.
- `node:test` for focused tenant and security behavior tests.
- pnpm as the package manager for future framework and tooling expansion.

Phase 2.36 still avoids adding Next.js, a real database, an auth framework, a
model SDK, a vector database, embeddings, or real platform delivery until the
product boundary is ready for those pieces.

## Directory Boundaries

```text
public/          Static page entry and styles
src/app/         Web app shell and page assembly
src/domain/      Tenant, auth, roles, protected reads, mock data, audit, usage, manual replies, knowledge mock retrieval, local Mock Hooks safety, human review decisions, learning proposal drafts, proposal reviews, change previews, final-confirmation apply requests, confirmation decision audit locks, learning evidence package read models, learning acceptance snapshot read models, learning delivery report preview read models, report export request approval gates, export execution plan read models, export plan final confirmation gate records, export audit evidence package read models, export execution preflight read models, export execution request placeholder gate records, export execution authorization audit records, final export authorization evidence snapshot read models, final handoff overview read models, handoff confirmation gate records, customer delivery method confirmation placeholders, customer delivery method evidence package read models, pre-send review confirmation gates, pre-send review evidence package read models, customer send request placeholder gates, customer-send handoff confirmation gates, customer-send final evidence packages, customer-send execution preflight views, customer-send execution request placeholder gates, customer-send execution second authorization decisions, customer-send execution authorization evidence package read models, customer-send execution overview confirmation chain evidence packages, customer-send execution final review preflight failure views, customer-send execution final review request authorization gates, customer-send execution final review authorization decision audit records, customer-send execution final review authorization evidence package read models, customer-send execution final review overview read models, customer-send execution final review overview confirmation gate records, and customer-send execution final review overview confirmation evidence package read models
src/adapters/    ChannelAdapter contract and WeCom mock inbound conversion
src/harness/     Reserved AI Harness pipeline boundary
src/hooks/       Reserved pre-send safety checks
src/billing/     Reserved usage and billing boundary
scripts/         Local dev, lint, syntax check, test, and build scripts
tests/           Current phase security and workbench boundary tests
```

## Local Commands

```bash
pnpm run dev
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run build
pnpm run check
```

`pnpm run dev` starts the static dev server at `http://localhost:4173`.

## Phase 2.55 Behavior

- Adds
  `domain/customerSendExecutionFinalReviewOverviewConfirmationRequest`
  as a tenant-scoped request placeholder and manual authorization gate over the
  Phase 2.54 final review overview-confirmation preflight.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmation_requests:read`
  or
  `customer_send_execution_final_review_overview_confirmation_requests:write`.
  Source preflight reads still require
  `customer_send_execution_final_review_overview_confirmation_preflights:read`.
- Decisions are gate values only:
  `request_customer_send_execution_final_review_overview_confirmation_authorization`,
  `return_customer_send_execution_final_review_overview_confirmation_preflight`,
  `block_customer_send_execution_final_review_overview_confirmation_preflight`,
  and
  `cancel_customer_send_execution_final_review_overview_confirmation_preflight`.
- Request statuses are authorization-placeholder values:
  `pending_customer_send_execution_final_review_overview_confirmation_authorization`,
  `returned_before_customer_send_execution_final_review_overview_confirmation_authorization`,
  `blocked_before_customer_send_execution_final_review_overview_confirmation_authorization`,
  and
  `cancelled_before_customer_send_execution_final_review_overview_confirmation_authorization`.
- Only a ready Phase 2.54 preflight with empty failure reasons, risk items, and
  manual actions required, acknowledged risk, visible acknowledged
  audit/execution/send locks, and satisfied checks can create a pending
  authorization request.
- Waiting, incomplete, blocked, or risk Phase 2.54 preflights cannot create a
  pending authorization request; they can only be recorded as return, block, or
  cancel gate decisions.
- Request records copy source failure reasons, manual actions required, risk
  items, audit/execution/send lock snapshots, decision reason, and
  blocking/return reasons without writing back to Phase 2.54 or repairing
  missing evidence.
- The static workbench shows request status, source Phase 2.54 preflight,
  decision, decision reason, risk acknowledgement, failure reasons, manual
  actions required, risk items, audit/execution/send locks, and explicit
  non-sendable, non-deliverable, non-executable protection. It has no send,
  delivery, execution, export, download, platform sync, queue, AI, Hooks, or
  real action controls.
- Phase 2.55 only records gate placeholders and does not start Phase 2.56.

## Phase 2.54 Behavior

- Adds
  `domain/customerSendExecutionFinalReviewOverviewConfirmationPreflight`
  as a tenant-scoped read-only preflight and failure reason view over the
  Phase 2.53 final review overview-confirmation evidence package and final
  non-executable checklist.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmation_preflights:read`.
  Source reads still require
  `customer_send_execution_final_review_overview_confirmation_evidence_packages:read`.
- Preflight statuses are read-only review values:
  `ready_for_future_customer_send_execution_final_review_overview_confirmation_preflight`,
  `waiting_for_customer_send_execution_final_review_overview_confirmation_review`,
  `incomplete_customer_send_execution_final_review_overview_confirmation_preflight`,
  and
  `blocked_customer_send_execution_final_review_overview_confirmation_preflight`.
- A complete ready Phase 2.53 package can become ready for future manual
  discussion, but the preflight still keeps `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Missing, waiting, or incomplete Phase 2.53 evidence returns waiting or
  incomplete status with `missing_steps`, `failure_reasons`, and
  `manual_actions_required`; the read model does not write replacement records
  or repair upstream evidence.
- Blocked/risky Phase 2.53 evidence, unacknowledged risk, missing
  audit/execution/send locks, and unsatisfied final non-executable checks
  remain visible in `risk_items`, `failure_reasons`, and
  `final_review_overview_confirmation_checks`.
- The static workbench shows the preflight status, failure reasons, manual
  actions required, evidence steps, missing steps, risk items, final review
  overview-confirmation checks, audit/execution/send locks, source Phase 2.53
  id, and explicit non-sendable, non-deliverable, non-executable protection.
  It has no send, delivery, execution, export, download, platform sync, queue,
  AI, Hooks, or real action controls.
- Phase 2.54 is read-only and is now only the source preflight for Phase 2.55.

## Phase 2.53 Behavior

- Adds
  `domain/customerSendExecutionFinalReviewOverviewConfirmationEvidencePackage`
  as a tenant-scoped read-only evidence package over Phase 2.50 final review
  authorization evidence, Phase 2.51 final review overview, and Phase 2.52
  final review overview confirmation.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmation_evidence_packages:read`.
  Source reads still require the Phase 2.50, Phase 2.51, and Phase 2.52 read
  permissions.
- Package statuses are read-only review values:
  `ready_for_final_customer_send_execution_final_review_non_executable_review`,
  `waiting_for_customer_send_execution_final_review_overview_confirmation_chain`,
  `incomplete_customer_send_execution_final_review_overview_confirmation_chain`,
  and
  `blocked_customer_send_execution_final_review_overview_confirmation_chain`.
- Complete confirmed Phase 2.50/2.51/2.52 chains can become ready, but the
  package still keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.50, Phase 2.51, or Phase 2.52 evidence returns waiting or
  incomplete status with `missing_steps`; the read model does not write
  replacement records or repair upstream evidence.
- Blocked/risky Phase 2.50 or 2.51 evidence, returned/blocked/cancelled Phase
  2.52 confirmations, unacknowledged risk, missing audit/execution/send locks,
  and upstream gaps remain visible in `risk_items` and
  `final_non_executable_checks`.
- The static workbench shows the package status, evidence steps, missing
  steps, risk items, final non-executable checks, audit/execution/send locks,
  source Phase 2.50/2.51/2.52 ids, and explicit non-sendable,
  non-deliverable, non-executable protection. It has no send, delivery,
  execution, export, download, platform sync, queue, AI, Hooks, or real action
  controls.
- Phase 2.53 is read-only and is now only the source package for Phase 2.54.

## Phase 2.52 Behavior

- Adds `domain/customerSendExecutionFinalReviewOverviewConfirmation` as a
  tenant-scoped gate-only confirmation record over the Phase 2.51 final review
  overview.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmations:read/write`.
  Source overview reads still require
  `customer_send_execution_final_review_overviews:read`.
- Decisions are gate values only:
  `confirm_for_future_customer_send_execution_final_review_handoff`,
  `return_customer_send_execution_final_review_overview`,
  `block_customer_send_execution_final_review_overview`, and
  `cancel_customer_send_execution_final_review_overview`.
- Confirmation statuses are gate values only:
  `confirmed_for_future_customer_send_execution_final_review_handoff`,
  `returned_before_customer_send_execution_final_review_handoff`,
  `blocked_before_customer_send_execution_final_review_handoff`, and
  `cancelled_before_customer_send_execution_final_review_handoff`.
- Only a visible ready Phase 2.51 overview with acknowledged risk, locked
  audit/execution/send locks, empty `missing_steps`, and empty `risk_items`
  can record the confirm decision. Waiting, incomplete, blocked, or risk
  overviews can only record return, block, or cancel decisions.
- Records contain `created_at` as gate record creation time only. They do not
  expose effective timestamps, platform message ids, delivery ids, queue/job
  ids, file paths, download URLs, external request ids, or sent/delivered/
  queued/started/completed fields.
- The static workbench shows "客户发送执行最终复核总览确认 / 不可执行保护" with
  confirmation status, source Phase 2.51 overview, decision reason, risk
  acknowledgement, audit/execution/send locks, return/block/cancel reasons,
  and explicit non-sendable, non-deliverable, non-executable protection. It has
  no send, delivery, execution, export, download, platform sync, queue, AI,
  Hooks, or real action controls.
- Phase 2.52 only writes gate confirmation records and audit events. It is now
  the source confirmation gate for Phase 2.53.

## Phase 2.51 Behavior

- Adds `domain/customerSendExecutionFinalReviewOverview` as a tenant-scoped
  read-only overview and internal handoff note view over the Phase 2.50 final
  review authorization evidence package and final acceptance snapshot.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_overviews:read`. Source reads still
  require the Phase 2.50 read permission. It has no write permission and does
  not create upstream evidence, authorization, request, sending, delivery,
  execution, platform, file, queue, AI, training, vector, or Hooks records.
- Produces `customer_send_execution_final_review_overview_id`, `tenant_id`,
  `customer_send_execution_final_review_authorization_evidence_package_id`,
  `overview_status`, `handoff_status`, `execution_chain_summary`,
  `evidence_summary`, `missing_steps`, `risk_items`,
  `internal_handoff_notes`, `final_readiness_checks`, `audit_lock`,
  `execution_lock`, `send_lock`, `sendable_now`, `deliverable_now`,
  `executable_now`, and `generated_at` as read-model generation time only.
- A ready Phase 2.50 snapshot can become
  `ready_for_internal_customer_send_execution_final_review_handoff`, but still
  keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing, waiting, or incomplete Phase 2.50 evidence returns waiting or
  incomplete overview statuses with `missing_steps`; the read model never
  writes replacement records.
- Blocked/risky/rejected/revoked/cancelled Phase 2.50 evidence, risk items, or
  audit/execution/send lock gaps returns
  `blocked_customer_send_execution_final_review_handoff` and preserves risk and
  lock reasons.
- The static workbench shows "客户发送执行最终复核总览 / 内部移交说明" with overview
  status, handoff status, evidence summary, missing steps, risk items, internal
  handoff notes, readiness checks, audit lock, execution lock, send lock, and
  explicit non-sendable, non-deliverable, non-executable messaging. It has no
  send, delivery, execution, export, download, platform sync, confirmation,
  authorization, queue, AI, Hooks, or real action controls.
- Phase 2.51 is not customer-send execution and is now only the source overview
  for Phase 2.52.

## Phase 2.50 Behavior

- Adds `domain/customerSendExecutionFinalReviewAuthorizationEvidencePackage`
  as a tenant-scoped read-only evidence package and final acceptance snapshot
  over Phase 2.47 final review preflight, Phase 2.48 final review request, and
  Phase 2.49 final review authorization decision evidence.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_authorization_evidence_packages:read`.
  It has no write permission and does not create authorization, request,
  sending, delivery, execution, platform, file, queue, AI, training, vector, or
  Hooks records.
- Produces
  `customer_send_execution_final_review_authorization_evidence_package_id`,
  source Phase 2.47/2.48/2.49 ids, `snapshot_status`, `evidence_steps`,
  `missing_steps`, `risk_items`, `final_acceptance_checks`, `audit_lock`,
  `execution_lock`, `send_lock`, and `generated_at` as read-model generation
  time only.
- A complete authorized chain can become
  `ready_for_internal_customer_send_execution_final_acceptance`, but still
  keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.47, Phase 2.48, or Phase 2.49 evidence returns waiting or
  incomplete statuses with `missing_steps`; the read model never writes
  replacement records.
- Blocked/risky Phase 2.47 preflight, returned/blocked/cancelled Phase 2.48
  request, rejected/blocked/revoked Phase 2.49 authorization, unacknowledged
  risk, missing audit/execution/send lock, or invalid upstream readiness
  returns a blocked/risk snapshot and preserves the risk items.
- The static workbench shows "Customer send execution final review
  authorization evidence package and final read-only acceptance snapshot" with
  snapshot status, evidence steps, missing steps, risk items, final acceptance
  checks, audit lock, execution lock, send lock, and explicit non-sendable,
  non-deliverable, non-executable messaging. It has no send, delivery,
  execution, download, platform sync, confirmation, authorization, queue, AI,
  Hooks, or real action controls.
- Phase 2.50 is not customer-send execution and is now only the source
  snapshot for Phase 2.51.

## Phase 2.49 Behavior

- Adds `domain/customerSendExecutionFinalReviewAuthorizationDecision` as a
  tenant-scoped final review authorization decision and execution-lock audit
  over the Phase 2.48 final review request.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_authorizations:read` to view records
  and `customer_send_execution_final_review_authorizations:write` to record a
  gate decision. Source request reads still require the Phase 2.48 read
  permission and the Phase 2.47 preflight read chain.
- Produces `customer_send_execution_final_review_authorization_id`,
  `tenant_id`, source Phase 2.48 request id, `decision`,
  `authorization_status`, `authorized_by`, `decision_reason`,
  `risk_acknowledged`, `audit_lock`, `execution_lock`, `send_lock`,
  `failure_reasons`, `risk_items`, and `created_at`.
- Only a current-tenant Phase 2.48 request with
  `pending_final_customer_send_execution_authorization`, acknowledged risk,
  visible audit/execution/send locks, empty failure reasons, empty risk items,
  empty gate reasons, and a still-ready Phase 2.47 preflight can record
  `authorize_for_future_customer_send_execution_final_review`.
- Returned, blocked, cancelled, waiting, incomplete, risky, or upstream-not-ready
  requests cannot authorize. They can only record reject, block, or revoke gate
  decisions.
- Every authorization remains `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`. Authorization is not
  customer-send execution and cannot create real execution requests, messages,
  delivery tasks, attachments, links, files, platform requests, jobs, queues,
  AI calls, training, vectors, external Hooks, downloads, deliveries, syncs,
  or any real execution.
- The static workbench shows "Customer send execution final review
  authorization decision and execution lock audit" with authorization status,
  source final review request, decision, decision reason, risk acknowledgement,
  failure reasons, risk items, audit lock, execution lock, send lock, and
  explicit non-sendable, non-deliverable, non-executable messaging. It has no
  send, delivery, execution, download, platform sync, queue, AI, Hooks, or real
  authorization controls.
- Phase 2.49 does not start Phase 2.50.

## Phase 2.48 Behavior

- Adds `domain/customerSendExecutionFinalReviewRequest` as a tenant-scoped
  final review request placeholder and manual authorization gate over the
  Phase 2.47 final review preflight.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_requests:read` to view records and
  `customer_send_execution_final_review_requests:write` to record a gate
  decision. Source preflight reads still require the Phase 2.47 read
  permission.
- Produces `customer_send_execution_final_review_request_id`, `tenant_id`,
  source Phase 2.47 preflight id, `decision`, `request_status`,
  `requested_by`, `decision_reason`, `risk_acknowledged`, `audit_lock`,
  `execution_lock`, `send_lock`, `failure_reasons`, `risk_items`, and
  `created_at`.
- Only a current-tenant preflight with
  `ready_for_future_customer_send_execution_review_preflight`, empty failure
  reasons, empty risk items, acknowledged risk, visible audit/execution/send
  locks, and satisfied final review checks can become
  `pending_final_customer_send_execution_authorization`.
- Waiting, incomplete, blocked, or risk Phase 2.47 preflights cannot request
  authorization. They can only record return, block, or cancel gate decisions.
- Every request remains `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`. It is not a customer-send execution request and
  cannot create messages, delivery tasks, attachments, links, files, platform
  requests, jobs, queues, AI calls, training, vectors, external Hooks,
  downloads, deliveries, syncs, or any real execution.
- The static workbench shows "Customer send execution final review request and
  manual authorization gate" with request status, source final review preflight,
  decision, decision reason, risk acknowledgement, failure reasons, risk items,
  audit lock, execution lock, send lock, and explicit non-sendable,
  non-deliverable, non-executable messaging. It has no send, delivery,
  execution, download, platform sync, queue, AI, Hooks, or real authorization
  controls.
- Phase 2.48 does not start Phase 2.49.

## Phase 2.47 Behavior

- Adds `domain/customerSendExecutionFinalReviewPreflight` as a tenant-scoped
  read-only final review preflight and failure reason view over the Phase 2.46
  overview-confirmation-chain evidence package.
- Requires authenticated tenant context plus
  `customer_send_execution_final_review_preflights:read` and the underlying
  Phase 2.46 package read permission.
- Produces `customer_send_execution_final_review_preflight_id`, `tenant_id`,
  source Phase 2.46 package id, `preflight_status`, `failure_reasons`,
  `evidence_steps`, `missing_steps`, `risk_items`, `final_review_checks`,
  `audit_lock`, `execution_lock`, `send_lock`, and `generated_at`.
- A complete ready Phase 2.46 package can become
  `ready_for_future_customer_send_execution_review_preflight`, but still
  returns `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing, waiting, or incomplete Phase 2.46 evidence returns waiting or
  incomplete status and lists `missing_steps` plus `failure_reasons` without
  writing substitute records.
- Blocked/risk Phase 2.46 evidence, unacknowledged risk, missing audit,
  execution, or send locks, and failed final non-executable checks become
  blocked/risk preflight evidence.
- The static workbench shows "Customer send execution final review preflight
  and failure reason view" with preflight status, failure reasons, evidence
  steps, missing steps, risk items, final review checks, audit lock, execution
  lock, send lock, and explicit non-sendable/non-deliverable/non-executable
  messaging. It has no send, delivery, execution, download, platform sync,
  queue, AI, Hooks, confirmation, authorization, or execution-request controls.
- The preflight does not expose `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, `sent_at`,
  `delivered_at`, `queued_at`, `started_at`, or `completed_at`, and does not
  create messages, delivery tasks, attachments, links, files, execution
  requests, jobs, queues, platform writes, AI calls, training, vectors,
  external Hooks, downloads, deliveries, or syncs.
- Phase 2.47 does not start Phase 2.48.

## Phase 2.46 Behavior

- Adds `domain/customerSendExecutionOverviewConfirmationEvidencePackage` as a
  tenant-scoped read-only evidence package and final non-executable checklist
  over Phase 2.43, Phase 2.44, and Phase 2.45.
- Requires authenticated tenant context plus
  `customer_send_execution_overview_confirmation_evidence_packages:read` and
  the underlying Phase 2.43 evidence package, Phase 2.44 final overview, and
  Phase 2.45 overview confirmation read permissions.
- Produces
  `customer_send_execution_overview_confirmation_evidence_package_id`,
  `tenant_id`, source Phase 2.43/2.44/2.45 ids, `package_status`,
  `evidence_steps`, `missing_steps`, `risk_items`,
  `final_non_executable_checks`, `audit_lock`, `execution_lock`, `send_lock`,
  and `generated_at`.
- A complete confirmed chain can become
  `ready_for_final_customer_send_execution_non_executable_review`, but still
  returns `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.43, Phase 2.44, or Phase 2.45 evidence returns waiting or
  incomplete status and lists `missing_steps` without writing substitute
  records.
- Blocked/risk Phase 2.43 or Phase 2.44 evidence, or returned, blocked,
  cancelled, risk-not-acknowledged, missing-lock, or upstream-gap Phase 2.45
  confirmations become blocked/risk package evidence.
- The static workbench shows "Customer send execution overview confirmation
  chain evidence package and final non-executable checklist" with package
  status, evidence steps, missing steps, risk items, final non-executable
  checks, audit lock, execution lock, send lock, and explicit
  non-sendable/non-deliverable/non-executable messaging. It has no send,
  delivery, execution, download, platform sync, queue, AI, Hooks, confirmation,
  authorization, or execution-request controls.
- The package does not expose `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, `sent_at`,
  `delivered_at`, `queued_at`, `started_at`, or `completed_at`, and does not
  create messages, delivery tasks, attachments, links, files, execution
  requests, jobs, queues, platform writes, AI calls, training, vectors,
  external Hooks, downloads, deliveries, or syncs.
- Phase 2.46 does not start Phase 2.47.

## Phase 2.45 Behavior

- Adds `domain/customerSendExecutionOverviewConfirmation` as a tenant-scoped
  gate-only confirmation record and read model over the Phase 2.44
  customer-send execution final overview.
- Requires authenticated tenant context plus
  `customer_send_execution_overview_confirmations:read/write` and the
  underlying Phase 2.44 final overview read permissions.
- Produces `customer_send_execution_overview_confirmation_id`, `tenant_id`,
  `customer_send_execution_final_overview_id`, `decision`,
  `confirmation_status`, `confirmed_by`, `decision_reason`,
  `risk_acknowledged`, `audit_lock`, `execution_lock`, `send_lock`, and
  `created_at`.
- `created_at` is only the confirmation-record time; it is not a send,
  delivery, queue, job, platform, start, completion, or execution timestamp.
- Only a current-tenant Phase 2.44 overview with
  `ready_for_internal_customer_send_execution_handoff`,
  `ready_for_internal_handoff_discussion`, acknowledged risk, locked audit,
  locked execution, locked send, no missing steps, and no risk items can record
  `confirm_for_future_customer_send_execution_review`.
- Waiting, incomplete, blocked, or risk Phase 2.44 overviews cannot confirm;
  they can only record `return_customer_send_execution_overview`,
  `block_customer_send_execution_overview`, or
  `cancel_customer_send_execution_overview` gate decisions.
- Missing risk acknowledgement, missing audit lock, missing execution lock,
  missing send lock, missing steps, or risk items block confirmation.
- Confirmed, returned, blocked, and cancelled records still keep
  `sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
- The static workbench shows "Customer send execution overview confirmation
  and non-executable protection" with confirmation status, source final
  overview, decision, decision reason, risk acknowledgement, audit lock,
  execution lock, send lock, return/block/cancel reasons, and explicit
  non-sendable/non-deliverable/non-executable messaging. It has no real send,
  execution, download, platform sync, queue, or execution request controls.
- The confirmation read model does not expose `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `attachment_url`, `sent_at`, `delivered_at`, `queued_at`, `started_at`, or
  `completed_at`, and does not create messages, delivery tasks, attachments,
  links, files, execution requests, jobs, queues, platform writes, AI calls,
  training, vectors, external Hooks, downloads, deliveries, or syncs.
- Phase 2.45 does not start Phase 2.46.

## Phase 2.44 Behavior

- Adds `domain/customerSendExecutionFinalOverview` as a tenant-scoped final
  overview and internal handoff note read model over the Phase 2.43
  customer-send execution authorization evidence package and acceptance
  snapshot.
- Requires authenticated tenant context plus
  `customer_send_execution_final_overviews:read` and the underlying Phase 2.43
  evidence package read permissions.
- Produces `customer_send_execution_final_overview_id`, `tenant_id`,
  `customer_send_execution_authorization_evidence_package_id`,
  `overview_status`, `handoff_status`, `execution_chain_summary`,
  `evidence_summary`, `missing_steps`, `risk_items`,
  `internal_handoff_notes`, `final_readiness_checks`, `audit_lock`,
  `execution_lock`, `send_lock`, and `generated_at`.
- `generated_at` is only the read-model generation time; it is not a send,
  delivery, queue, job, platform, or execution timestamp.
- Ready Phase 2.43 evidence becomes
  `ready_for_internal_customer_send_execution_handoff` and
  `ready_for_internal_handoff_discussion`, while still keeping
  `sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
- Waiting or incomplete Phase 2.43 evidence returns waiting/incomplete handoff
  status and lists `missing_steps` without writing replacement records.
- Rejected, blocked, revoked, returned, cancelled, risk-not-acknowledged,
  missing-lock, or upstream-gap chains become blocked/risk overview evidence
  with visible `risk_items` and handoff notes.
- The static workbench shows "Customer send execution final read-only overview
  and internal handoff notes" with overview status, handoff status, chain
  summary, evidence summary, missing steps, risk items, internal handoff notes,
  readiness checks, audit lock, execution lock, send lock, and explicit
  non-sendable/non-executable messaging. It has no send, delivery, download,
  sync, queue, platform request, confirmation, authorization, or file controls.
- The overview does not expose `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, `sent_at`,
  `delivered_at`, `queued_at`, `started_at`, or `completed_at`, and does not
  create messages, delivery tasks, attachments, links, files, jobs, queues,
  platform writes, AI calls, training, vectors, external Hooks, downloads,
  deliveries, or syncs.
- Phase 2.44 does not start Phase 2.45.

## Phase 2.43 Behavior

- Adds `domain/customerSendExecutionAuthorizationEvidencePackage` as a
  tenant-scoped read-only evidence package and final execution acceptance
  snapshot over Phase 2.40, Phase 2.41, and Phase 2.42.
- Requires authenticated tenant context plus
  `customer_send_execution_authorization_evidence_packages:read` and the
  underlying execution preflight, execution request, and authorization
  decision read permissions.
- Produces
  `customer_send_execution_authorization_evidence_package_id`, `tenant_id`,
  `customer_send_execution_preflight_id`,
  `customer_send_execution_request_id`,
  `customer_send_execution_authorization_id`, `snapshot_status`,
  `evidence_steps`, `missing_steps`, `risk_items`,
  `final_execution_checks`, `audit_lock`, `execution_lock`, `send_lock`, and
  `created_at`.
- Complete authorized chains can become
  `ready_for_internal_customer_send_execution_acceptance`, but still return
  `sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
- Missing preflight, request, or authorization evidence returns waiting or
  incomplete status with `missing_steps`; the read model never creates
  replacement records.
- Rejected, blocked, revoked, returned, cancelled, risk-not-acknowledged,
  missing-lock, and upstream-gap chains become blocked/risk evidence with
  visible `risk_items`.
- The static workbench shows "客户发送执行授权链路证据包 / 最终只读执行验收快照"
  with snapshot status, evidence steps, missing steps, risk items, final
  execution checks, audit lock, execution lock, send lock, and explicit
  non-sendable/non-executable messaging. It has no send, delivery, download,
  sync, queue, platform request, or file controls.
- The package does not expose `generated_at`, `exported_at`, `downloaded_at`,
  `sent_at`, `delivered_at`, `synced_at`, `live_at`, `applied_at`,
  `queued_at`, `started_at`, `completed_at`, `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`, or
  `attachment_url`, and it does not call real AI, training, vector stores,
  Hooks, platform sending, file writes, queues, workers, or external networks.

## Phase 2.42 Behavior

- Adds `domain/customerSendExecutionAuthorizationDecision` as a tenant-scoped
  customer-send execution second human authorization decision and execution
  lock audit over the Phase 2.41 customer-send execution request placeholder.
- Requires authenticated tenant context plus
  `customer_send_execution_authorization_decisions:read/write` and the
  underlying Phase 2.41 request/preflight read permissions.
- Produces `customer_send_execution_authorization_id`, `tenant_id`,
  `customer_send_execution_request_id`, `decision`,
  `authorization_status`, `authorized_by`, `decision_reason`,
  `risk_acknowledged`, `execution_lock`, `send_lock`, and `created_at`.
- Decision values are gate/audit values only:
  `authorize_for_future_customer_send_execution`,
  `reject_customer_send_execution_request`,
  `block_customer_send_execution_request`, and
  `revoke_customer_send_execution_authorization`.
- Only `pending_second_send_authorization` requests with risk acknowledgement,
  execution lock, send lock, visible ready source preflight, no blocking
  reasons, and complete upstream evidence can authorize for future customer-send
  execution.
- Returned, blocked, cancelled, waiting, or incomplete sources cannot
  authorize; they can only record reject, block, or revoke audit decisions.
- Even an authorized decision keeps `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- The static workbench shows "客户发送执行二次授权决策 / 执行锁审计" with
  authorization status, source execution request, decision reason, risk
  acknowledgement, execution lock, send lock, blocking reasons, and explicit
  non-sendable/non-executable messaging. It has no send, delivery, download,
  sync, queue, platform request, or file controls.
- Customer-send execution authorization decisions do not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, `applied_at`, `queued_at`, `started_at`, `completed_at`,
  `message_id`, `job_id`, `task_id`, `queue_id`, `platform_request_id`,
  `download_url`, or `attachment_url`, and they do not call real AI, training,
  vector stores, Hooks, platform sending, file writes, queues, workers, or
  external networks.

## Phase 2.41 Behavior

- Adds `domain/customerSendExecutionRequest` as a tenant-scoped customer-send
  execution request placeholder and second human authorization gate over the
  Phase 2.40 customer-send execution preflight.
- Requires authenticated tenant context plus
  `customer_send_execution_requests:read/write` and the underlying Phase 2.40
  preflight read permissions.
- Produces `customer_send_execution_request_id`, `tenant_id`,
  `customer_send_execution_preflight_id`, `request_status`, `requested_by`,
  `request_reason`, `second_authorization_required`, `risk_acknowledged`,
  `execution_lock`, `send_lock`, `blocking_reasons`, and `created_at`.
- Request statuses are future gate values only:
  `pending_second_send_authorization`,
  `returned_for_customer_send_preflight`,
  `blocked_before_customer_send_execution`, and
  `cancelled_before_customer_send_execution`.
- Only `ready_for_future_customer_send_execution` preflights with no failure
  reasons, no risks, satisfied checks, risk acknowledgement, execution lock,
  and send lock can create `pending_second_send_authorization`.
- Waiting, incomplete, or blocked preflights cannot enter pending second
  authorization; they can only record return, block, or cancel gate
  placeholders.
- Even a pending second authorization keeps `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- The static workbench shows "客户发送执行申请占位/二次人工授权闸门" with
  request status, source preflight, request reason, risk acknowledgement,
  execution lock, send lock, blocking reasons, and an explicit non-sendable
  explanation. It has no send, delivery, download, sync, queue, platform
  request, or file controls.
- Customer-send execution requests do not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, `applied_at`, `queued_at`, `started_at`, `completed_at`,
  `message_id`, `job_id`, `task_id`, `queue_id`, `platform_request_id`,
  `download_url`, or `attachment_url`, and they do not call real AI, training,
  vector stores, Hooks, platform sending, file writes, queues, workers, or
  external networks.

## Phase 2.40 Behavior

- Adds `domain/customerSendExecutionPreflight` as a tenant-scoped read-only
  preflight and failure-reason view over the Phase 2.39 customer-send handoff
  evidence package.
- Requires authenticated tenant context plus
  `customer_send_execution_preflights:read` and the underlying Phase 2.39
  evidence package read permissions.
- Produces `customer_send_execution_preflight_id`, `tenant_id`,
  `customer_send_handoff_evidence_package_id`, `preflight_status`,
  `failure_reasons`, `manual_actions`, `risk_items`, `preflight_checks`,
  `send_lock_summary`, and `created_at`.
- Preflight statuses are future execution precheck values only:
  `ready_for_future_customer_send_execution`,
  `waiting_for_final_customer_send_review`,
  `blocked_before_customer_send_execution`, and
  `incomplete_customer_send_preflight`.
- A complete Phase 2.39 package can become
  `ready_for_future_customer_send_execution`, but the preflight still keeps
  `sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
- Waiting, incomplete, or blocked Phase 2.39 evidence, unacknowledged risk,
  missing handoff lock, and missing send lock are reported as deterministic
  `failure_reasons`, `manual_actions`, `risk_items`, and `preflight_checks`.
  The view does not create substitute evidence records.
- The static workbench shows "客户发送最终执行预检/失败原因视图" with preflight
  status, failure reasons, manual follow-up actions, risk items, preflight
  checks, send-lock summary, and an explicit non-sendable explanation. It has
  no send, delivery, download, sync, queue, platform request, or file controls.
- Customer-send execution preflights do not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, `applied_at`, `queued_at`, `started_at`, `completed_at`,
  `message_id`, `job_id`, `task_id`, `queue_id`, `platform_request_id`,
  `download_url`, or `attachment_url`, and they do not call real AI, training,
  vector stores, Hooks, platform sending, file writes, queues, workers, or
  external networks.

## Phase 2.39 Behavior

- Adds `domain/customerSendHandoffEvidencePackage` as a tenant-scoped
  read-only final evidence package over Phase 2.36 customer-send authorization
  snapshots, Phase 2.37 handoff overviews, and Phase 2.38 handoff
  confirmations.
- Requires authenticated tenant context plus
  `customer_send_handoff_evidence_packages:read` and the underlying
  snapshot/overview/confirmation read permissions.
- Produces `customer_send_handoff_evidence_package_id`, `tenant_id`,
  `customer_send_handoff_confirmation_id`,
  `customer_send_handoff_overview_id`,
  `customer_send_authorization_snapshot_id`, `package_status`,
  `evidence_steps`, `missing_steps`, `risk_items`,
  `final_no_send_checks`, `audit_lock_summary`, and `created_at`.
- Package statuses are review values only:
  `ready_for_final_customer_send_review`,
  `waiting_for_customer_send_handoff_confirmation`,
  `blocked_by_final_customer_send_risk`, and
  `incomplete_customer_send_handoff_evidence`.
- Complete Phase 2.36 + Phase 2.37 + Phase 2.38 confirmation chains can become
  `ready_for_final_customer_send_review`, but still keep
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing snapshot, overview, or confirmation records, return/block/cancel
  confirmations, unacknowledged risk, missing handoff lock, missing audit lock,
  and missing send lock are reported only as missing steps, risk items, and
  final no-send checks. The package does not create substitute records.
- The static workbench shows a "Customer send handoff confirmation-chain
  evidence package and final no-send checklist" section with status, evidence
  steps, missing items, risk items, final no-send checks, audit/handoff/send
  lock summary, and no send/download/delivery controls.
- Evidence packages do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, `completed_at`, `message_id`,
  `job_id`, `task_id`, `queue_id`, `platform_request_id`, `download_url`, or
  `attachment_url`.

## Phase 2.38 Behavior

- Adds `domain/customerSendHandoffConfirmation` as a tenant-scoped customer
  send handoff confirmation gate over the Phase 2.37 handoff overview.
- Requires authenticated tenant context plus
  `customer_send_handoff_confirmations:read/write` and the underlying
  handoff-overview read permissions before creating or reading confirmation
  records.
- Produces `customer_send_handoff_confirmation_id`, `tenant_id`,
  `customer_send_handoff_overview_id`, `decision`, `confirmation_status`,
  `confirmed_by`, `confirmation_reason`, `risk_acknowledged`,
  `handoff_lock`, `send_lock`, `blocking_or_return_reasons`, and
  `created_at`.
- Decisions and statuses are gate values only:
  `confirm_for_future_customer_send_review`,
  `return_customer_send_handoff`, `block_customer_send_handoff`,
  `cancel_customer_send_handoff`,
  `confirmed_for_future_customer_send_review`,
  `returned_for_customer_send_handoff`,
  `blocked_for_customer_send_handoff`, and
  `cancelled_for_customer_send_handoff`.
- Only a visible `ready_for_internal_customer_send_handoff` overview with risk
  acknowledgement, handoff lock, send lock, upstream audit lock, no risk
  items, and complete source evidence can be confirmed. Waiting, incomplete,
  or blocked overviews can only be returned, blocked, or cancelled.
- Even confirmed records keep `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- The static workbench shows a "客户发送总览确认记录 / 不可发送保护" section
  with status, source overview, confirmation reason, risk acknowledgement,
  handoff lock, send lock, blocking reasons, and an explicit non-sendable
  explanation.
- Confirmation records do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, `completed_at`, `message_id`,
  `job_id`, `task_id`, `queue_id`, `platform_request_id`, `download_url`, or
  `attachment_url`.

## Phase 2.37 Behavior

- Adds `domain/customerSendHandoffOverview` as a tenant-scoped final read-only
  overview and internal handoff note over the Phase 2.36 customer-send
  authorization snapshot.
- Requires authenticated tenant context plus
  `customer_send_handoff_overviews:read` and the underlying snapshot-chain read
  permissions before returning overview data.
- Produces `customer_send_handoff_overview_id`, `tenant_id`,
  `customer_send_authorization_snapshot_id`, `overview_status`,
  `merchant_visible_summary`, `handoff_sections`,
  `internal_followup_actions`, `risk_summary`, `final_send_readiness`, and
  `created_at`.
- Overview statuses are handoff/read-model values only:
  `ready_for_internal_customer_send_handoff`,
  `waiting_for_customer_send_snapshot`, `blocked_by_customer_send_risk`, and
  `incomplete_customer_send_handoff`.
- A complete Phase 2.36 snapshot can become
  `ready_for_internal_customer_send_handoff`, but it still sets
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing, waiting, incomplete, or blocked Phase 2.36 snapshots,
  unacknowledged risk, missing audit lock, and missing send lock are reported
  through the risk summary, follow-up actions, handoff sections, and final send
  readiness without creating replacement records.
- The static workbench shows a "Customer send final read-only overview and
  internal handoff note" section with status, merchant summary, handoff
  sections, internal follow-up actions, risk summary, final send readiness, and
  an explicit non-sendable explanation.
- The overview does not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, `completed_at`, `message_id`,
  `job_id`, `task_id`, `queue_id`, or `platform_request_id`.

## Phase 2.36 Behavior

- Adds `domain/customerSendAuthorizationSnapshot` as a tenant-scoped final
  read-only acceptance snapshot over the Phase 2.33 pre-send evidence package,
  Phase 2.34 customer send request, and Phase 2.35 final authorization
  decision.
- Requires authenticated tenant context plus
  `customer_send_authorization_snapshots:read` and the underlying chain read
  permissions before returning snapshot data.
- Produces `customer_send_authorization_snapshot_id`, `tenant_id`,
  source chain ids, `snapshot_status`, `evidence_steps`, `missing_steps`,
  `risk_items`, `final_send_checks`, `audit_lock_summary`,
  `send_lock_summary`, and `created_at`.
- Snapshot statuses are final read-only review values only:
  `ready_for_internal_customer_send_review`,
  `waiting_for_customer_send_authorization`,
  `blocked_by_customer_send_risk`, and
  `incomplete_customer_send_evidence`.
- A complete Phase 2.33 + Phase 2.34 + Phase 2.35 authorized chain can become
  `ready_for_internal_customer_send_review`, but it still sets
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing authorization, missing request, missing or incomplete pre-send
  evidence, rejected/blocked/revoked decisions, unacknowledged risk, missing
  audit lock, and missing send lock are reported without creating replacement
  records.
- The static workbench shows a "客户发送授权链路证据包 / 最终只读发送验收快照"
  section with status, evidence steps, missing steps, risk items, final send
  checks, audit lock, send lock, and an explicit non-sendable explanation.
- The snapshot does not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, `completed_at`, `message_id`,
  `job_id`, `task_id`, `queue_id`, or `platform_request_id`.

## Phase 2.35 Behavior

- Adds `domain/customerSendAuthorizationDecision` as a tenant-scoped customer
  send final authorization decision and non-sendable audit-lock record over
  Phase 2.34 customer send request placeholders.
- Requires authenticated tenant context plus
  `customer_send_authorization_decisions:read/write`, the source
  `customer_send_requests:read`, and the underlying Phase 2.33 read
  permissions.
- Produces `customer_send_authorization_decision_id`, `tenant_id`,
  `customer_send_request_id`, `decision`, `authorization_status`,
  `authorized_by`, `decision_reason`, `risk_acknowledged`, `audit_lock`,
  `send_lock`, `blocking_reasons`, and `created_at`.
- Only visible `pending_final_send_authorization` requests with reviewed
  recipient, reviewed message preview, acknowledged risk, audit lock, send
  lock, no request blocking reasons, and a complete visible upstream pre-send
  evidence chain can record `authorize_for_future_customer_send`.
- Returned, blocked, or cancelled customer send requests cannot authorize; they
  can only be rejected, blocked, or revoked as gate records.
- All records keep `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false` and never create messages, platform requests, jobs,
  queues, attachments, links, files, downloads, deliveries, syncs, AI/training,
  vectors, or external Hooks calls.

## Phase 2.34 Behavior

- Adds `domain/customerSendRequest` as a tenant-scoped customer send request
  placeholder and final human authorization gate over the Phase 2.33 pre-send
  review evidence package.
- Requires authenticated tenant context plus `customer_send_requests:read/write`
  and the underlying Phase 2.33 read permissions.
- Produces `customer_send_request_id`, `tenant_id`,
  `pre_send_review_evidence_package_id`, `request_status`, `requested_by`,
  `request_reason`, `recipient_reviewed`, `message_preview_reviewed`,
  `risk_acknowledged`, `send_lock`, `blocking_reasons`, and `created_at`.
- Only `ready_for_internal_presend_review` evidence packages with reviewed
  recipient, reviewed message preview, acknowledged risk, send lock, no missing
  evidence, no risk items, and satisfied preflight checks can enter
  `pending_final_send_authorization`.
- Waiting, incomplete, or blocked pre-send evidence packages cannot enter
  pending authorization; they can only be returned, blocked, or cancelled as
  gate placeholders.
- All records keep `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false` and never create messages, platform requests, jobs,
  queues, attachments, links, files, downloads, deliveries, syncs, AI/training,
  vectors, or external Hooks calls.

## Phase 2.33 Behavior

- Adds `domain/preSendReviewEvidencePackage` as a tenant-scoped read-only
  pre-send review confirmation chain evidence package and non-sendable
  preflight view.
- Requires authenticated tenant context plus
  `pre_send_review_evidence_packages:read` and the underlying Phase 2.31
  evidence package and Phase 2.32 confirmation read permissions.
- Produces `pre_send_review_evidence_package_id`, `tenant_id`,
  `pre_send_review_confirmation_id`,
  `customer_delivery_method_evidence_package_id`, `package_status`,
  `evidence_steps`, `missing_steps`, `risk_items`,
  `pre_send_preflight_checks`, and `created_at`.
- Package statuses are preflight/review values only:
  `ready_for_internal_presend_review`,
  `waiting_for_presend_confirmation`, `blocked_by_presend_risk`, and
  `incomplete_presend_evidence`.
- A complete Phase 2.31 package plus confirmed Phase 2.32 gate can return
  `ready_for_internal_presend_review`, but the view always keeps
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing confirmation, missing upstream evidence, returned/blocked/cancelled
  confirmation, unacknowledged risk, missing locks, and upstream risk are only
  reported in `missing_steps`, `risk_items`, and preflight checks. The read
  model does not create replacement records.
- Preflight packages do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`, and do not write
  messages, files, attachments, customer links, tasks, queues, downloads,
  sends, platform syncs, deliveries, AI calls, training, vector writes, or
  external Hooks calls.

## Phase 2.32 Behavior

- Adds `domain/preSendReviewConfirmation` as a tenant-scoped pre-send review
  gate record over the Phase 2.31 customer delivery method evidence package.
- Requires authenticated tenant context plus
  `pre_send_review_confirmations:read/write` and the underlying evidence
  package read permissions.
- Produces `pre_send_review_confirmation_id`, `tenant_id`,
  `customer_delivery_method_evidence_package_id`, `decision`, `status`,
  `reviewer_user_id`, `reason`, `risk_acknowledged`, `lock_state`,
  `blocking_reasons`, and `created_at`.
- Decisions are gate values only:
  `confirm_for_future_presend_review`, `return_for_missing_evidence`,
  `block_presend_review`, and `cancel_presend_review`.
- Only `ready_for_presend_review` evidence packages with no missing steps, no
  risk items, satisfied pre-send checks, risk acknowledgement, and a lock can
  be confirmed for future pre-send review.
- Waiting, incomplete, and blocked evidence packages cannot be confirmed; they
  can only be returned, blocked, or cancelled as gate records.
- Confirmation records always keep `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Confirmation records do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`, and do not write
  messages, files, attachments, customer links, tasks, queues, downloads,
  sends, platform syncs, deliveries, AI calls, training, vector writes, or
  external Hooks calls.

## Phase 2.31 Behavior

- Adds `domain/customerDeliveryMethodEvidencePackage` as a tenant-scoped
  read-only pre-send review package over customer delivery method
  confirmations and upstream handoff confirmations.
- Requires authenticated tenant context plus
  `customer_delivery_method_evidence_packages:read` and the underlying
  customer delivery method and handoff confirmation read permissions.
- Produces `customer_delivery_method_evidence_package_id`, `tenant_id`,
  `customer_delivery_method_confirmation_id`, `package_status`,
  `evidence_steps`, `missing_steps`, `risk_items`, `pre_send_checks`, and
  `created_at`.
- Package statuses are review/check values only:
  `ready_for_presend_review`, `waiting_for_delivery_method`,
  `blocked_by_risk`, and `incomplete_evidence`.
- A complete confirmed method chain can return
  `ready_for_presend_review`, but packages always keep
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing delivery method confirmation or upstream evidence is only reported in
  `missing_steps` and checks; the read model does not create replacement
  confirmations, locks, tasks, files, links, sends, downloads, or syncs.
- Return, block, cancel, unacknowledged-risk, missing-lock, and unreviewed
  customer contact/instruction states appear as `risk_items` or blocked
  checks.
- Evidence packages do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`, and do not
  write files, generate attachments, create customer links, create tasks,
  download, send, sync, or deliver anything.

## Phase 2.30 Behavior

- Adds `domain/customerDeliveryMethodConfirmation` as a tenant-scoped customer
  delivery method placeholder over the Phase 2.29 handoff confirmation gate.
- Requires authenticated tenant context plus
  `customer_delivery_method_confirmations:read/write` and the underlying
  handoff confirmation read permissions before creating or reading records.
- Produces `customer_delivery_method_confirmation_id`, `tenant_id`,
  `export_handoff_confirmation_id`, `delivery_method_status`,
  `delivery_method_type`, `confirmed_by`, `confirmation_reason`,
  `customer_contact_reviewed`, `delivery_instructions_reviewed`,
  `delivery_lock`, `waiting_or_blocking_reasons`, and `created_at`.
- Method statuses are placeholder/gate values only:
  `method_confirmed_for_future_review`,
  `waiting_for_customer_method_review`,
  `blocked_before_customer_delivery`, and
  `cancelled_before_customer_delivery`.
- Method types are future-review labels only: `manual_review_required`,
  `offline_customer_contact`, and `platform_delivery_later`.
- Only a current-tenant handoff confirmation with
  `confirm_for_future_delivery_review`, customer contact review, delivery
  instructions review, a delivery lock, and a complete visible source chain can
  record `method_confirmed_for_future_review`.
- Return, block, or cancel handoff confirmations cannot confirm the customer
  delivery method; they can only produce waiting, blocked, or cancelled method
  placeholder records.
- Method records always keep `deliverable_now=false`,
  `executable_now=false`, `file_generation_started=false`,
  `export_job_created=false`, `queue_record_created=false`,
  `worker_started=false`, and `customer_delivery_task_created=false`.
- Method records do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`, and they do not
  write files, generate attachments, create customer links, create tasks,
  download, send, sync, or deliver anything.

## Phase 2.29 Behavior

- Adds `domain/learningReportExportHandoffConfirmation` as a tenant-scoped
  confirmation gate over the Phase 2.28 handoff overview.
- Requires authenticated tenant context plus
  `report_export_handoff_confirmations:read/write` and the underlying handoff
  overview read permissions before creating or reading confirmation records.
- Produces `export_handoff_confirmation_id`, `tenant_id`,
  `export_handoff_overview_id`, `confirmation_decision`, `confirmed_by`,
  `confirmation_reason`, `merchant_summary_acknowledged`, `risk_acknowledged`,
  `delivery_lock`, `blocking_or_return_reasons`, and `created_at`.
- Confirmation decisions are gate/audit values only:
  `confirm_for_future_delivery_review`, `return_for_revision`,
  `block_before_delivery`, and `cancel_before_delivery`.
- Only `ready_for_internal_handoff_review` overviews with merchant-summary
  acknowledgement, risk acknowledgement, delivery lock, and complete source
  chain can record `confirm_for_future_delivery_review`.
- Waiting, incomplete, and blocked handoff overviews cannot be confirmed; they
  can only record return, block, or cancel gate decisions with reasons.
- Confirmation records always keep `deliverable_now=false`,
  `executable_now=false`, `file_generation_started=false`,
  `export_job_created=false`, `queue_record_created=false`, and
  `worker_started=false`.
- Confirmation records do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`, and they do not
  write files or generate report output.

## Phase 2.28 Behavior

- Adds `domain/learningReportExportHandoffOverview` as a tenant-scoped final
  handoff overview over the Phase 2.27 authorization evidence snapshot.
- Requires authenticated tenant context plus
  `report_export_handoff_overviews:read` and the underlying final snapshot read
  permissions before returning the overview.
- Produces `export_handoff_overview_id`, `tenant_id`,
  `export_authorization_evidence_snapshot_id`, `handoff_status`,
  `handoff_sections`, `operator_notes`, `merchant_visible_summary`,
  `internal_actions_required`, `risk_summary`, and `created_at`.
- Handoff statuses are read-only handoff values only:
  `ready_for_internal_handoff_review`, `waiting_for_final_snapshot`,
  `blocked_by_risk`, and `incomplete_handoff_evidence`.
- A complete ready snapshot can become `ready_for_internal_handoff_review`, but
  it still sets `executable_now=false`, `file_generation_started=false`,
  `export_job_created=false`, `queue_record_created=false`, and
  `worker_started=false`.
- Missing snapshot evidence and not-ready checks are reported in
  `internal_actions_required` and `risk_summary` without creating report
  previews, export requests, plans, confirmations, preflights, execution
  requests, authorization records, jobs, queues, workers, files, paths, or
  download URLs.
- Rejected, blocked, revoked, cancelled, unacknowledged-risk, and missing-lock
  states become deterministic risk/action rows and keep the overview blocked,
  waiting, or incomplete.
- The handoff overview does not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`, and it does not
  write files or generate report output.

## Phase 2.27 Behavior

- Adds `domain/learningReportExportAuthorizationEvidenceSnapshot` as a
  tenant-scoped final read-only acceptance snapshot over delivery report
  preview, report export request, export plan, plan confirmation, export audit
  evidence package, execution preflight, execution request placeholder, and
  second authorization decision.
- Requires authenticated tenant context plus
  `report_export_authorization_evidence_snapshots:read` and the underlying
  chain read permissions before returning the snapshot.
- Produces `export_authorization_evidence_snapshot_id`, `tenant_id`,
  source chain ids, `snapshot_status`, `evidence_steps`, `missing_steps`,
  `risk_items`, `final_readiness_checks`, and `created_at`.
- Snapshot statuses are final read-only review values only:
  `ready_for_internal_final_review`, `waiting_for_authorization`,
  `blocked_by_risk`, and `incomplete_evidence`.
- A complete chain with `authorize_for_future_execution` can become
  `ready_for_internal_final_review`, but it still sets
  `executable_now=false`, `file_generation_started=false`,
  `export_job_created=false`, `queue_record_created=false`, and
  `worker_started=false`.
- Missing source steps are reported in `missing_steps` and final readiness
  checks without creating report previews, export requests, plans,
  confirmations, preflights, execution requests, authorization records, jobs,
  queues, workers, file paths, or download URLs.
- Rejected, blocked, revoked, cancelled, unacknowledged-risk, and missing-lock
  states become deterministic `risk_items` and keep the snapshot blocked or
  waiting.
- The snapshot does not expose `generated_at`, `exported_at`, `downloaded_at`,
  `sent_at`, `delivered_at`, `synced_at`, `live_at`, `applied_at`,
  `queued_at`, `started_at`, or `completed_at`.
- The static workbench shows an "Export authorization evidence package and
  final read-only acceptance snapshot" section with snapshot status, evidence
  steps, missing steps, risk items, final readiness checks, and an explicit
  note that this is not a queued task, will not generate files, and will not
  send anything to customers.

## Phase 2.26 Behavior

- Adds `domain/learningReportExportExecutionAuthorization` as a tenant-scoped
  second human authorization decision and execution-lock audit layer over
  export execution request placeholders.
- Requires authenticated tenant context plus
  `report_export_execution_authorizations:read/write` and the underlying
  execution request/preflight read permissions before recording or reading
  authorization decisions.
- Produces `export_execution_authorization_id`, `tenant_id`,
  `export_execution_request_id`, `authorization_decision`, `authorized_by`,
  `authorization_reason`, `risk_acknowledged`, `execution_lock`,
  `blocking_reasons`, and `created_at`.
- Authorization decisions are gate/audit values only:
  `authorize_for_future_execution`, `reject_future_execution`,
  `block_before_execution`, and
  `revoke_future_execution_authorization`.
- Only current-tenant visible requests with status
  `waiting_for_second_authorization` or `requested_for_future_execution` can
  record `authorize_for_future_execution`.
- `blocked_before_execution` and `cancelled_before_execution` requests cannot
  be authorized; they can only record reject, block, or revoke audit decisions.
- Missing risk acknowledgement, missing execution lock, invisible source
  preflight, incomplete evidence chain, or source request blocking reasons keep
  authorization blocked or non-executable.
- Authorization decisions always set `executable_now=false`,
  `file_generation_started=false`, `export_job_created=false`,
  `queue_record_created=false`, and `worker_started=false`.
- Authorization decisions do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`.
- The static workbench shows a "Second human authorization decision and
  execution-lock audit" section with authorization decision, authorized user,
  reason, risk acknowledgement, execution lock, blocking reasons, and an
  explicit note that authorization is not a queued task, does not generate
  files, and does not send anything to customers.

## Phase 2.25 Behavior

- Adds `domain/learningReportExportExecutionRequest` as a tenant-scoped
  execution request placeholder and second-authorization gate over the current
  export execution preflight.
- Requires authenticated tenant context plus
  `report_export_execution_requests:read/write` and the underlying preflight
  read permissions before creating or reading request placeholders.
- Produces `export_execution_request_id`, `tenant_id`,
  `export_execution_preflight_id`, `request_status`, `requested_by`,
  `request_reason`, `second_authorization_required`, `authorization_status`,
  `execution_lock`, `blocking_reasons`, and `created_at`.
- Request statuses are placeholder/gate states only:
  `requested_for_future_execution`, `waiting_for_second_authorization`,
  `blocked_before_execution`, and `cancelled_before_execution`.
- A `preflight_ready_for_future_execution` preflight can create a future
  request placeholder, but when second authorization is required it must remain
  `waiting_for_second_authorization` and cannot become authorized, queued,
  running, completed, exported, delivered, synced, live, or applied.
- Waiting, incomplete, and blocked preflights can only create
  `blocked_before_execution` placeholders with deterministic blocking reasons.
- Execution locks only mean a future real export phase must re-check tenant,
  preflight, request, second authorization, execution lock, and risk. They do
  not trigger export execution.
- The request placeholder always sets `executable_now=false`,
  `file_generation_started=false`, `export_job_created=false`,
  `queue_record_created=false`, and `worker_started=false`.
- Request placeholders do not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`.
- The static workbench shows a "导出执行申请占位与二次授权闸门" section with
  request status, requester, reason, second authorization, execution lock, and
  blocking reasons, and explicitly says this is not a queued task, will not
  generate files, and will not send anything to customers.

## Phase 2.24 Behavior

- Adds `domain/learningReportExportExecutionPreflight` as a tenant-scoped
  read-only preflight over the current export audit evidence package.
- Requires authenticated tenant context plus
  `report_export_execution_preflights:read` and the underlying export audit
  evidence package read permissions before returning preflight data.
- Produces `export_execution_preflight_id`, `tenant_id`,
  `export_audit_evidence_package_id`, `preflight_status`, `checked_steps`,
  `failure_reasons`, `manual_actions_required`, `blocking_risk_items`, and
  `created_at`.
- Preflight statuses are future-execution review states only:
  `preflight_ready_for_future_execution`,
  `waiting_for_pre_execution_review`, `blocked_by_risk`, and
  `incomplete_evidence`.
- Complete ready evidence can become
  `preflight_ready_for_future_execution`, but the preflight still sets
  `executable_now=false`, `file_generation_started=false`, and
  `no_real_export_actions_available=true`.
- Missing evidence, missing final confirmation, checklist gaps,
  unacknowledged risk, and unsatisfied execution locks are surfaced in
  `failure_reasons`, `manual_actions_required`, and `blocking_risk_items`
  without creating replacement business records.
- The preflight does not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`, or
  `applied_at`.
- The static workbench shows a "导出执行预检与失败原因视图" section with
  preflight status, checked steps, failure reasons, manual actions, blocking
  risks, and the explicit boundary that this is future preflight only, not a
  generated file and not customer delivery.

## Phase 2.23 Behavior

- Adds `domain/learningReportExportAuditEvidencePackage` as a tenant-scoped
  read-only package over the current delivery report preview, report export
  request, export plan, and export plan final confirmation.
- Requires authenticated tenant context plus
  `report_export_audit_evidence_packages:read` and the underlying chain read
  permissions before returning package data.
- Produces `export_audit_evidence_package_id`, `tenant_id`,
  `report_preview_id`, `report_export_request_id`, `export_plan_id`,
  `export_plan_confirmation_id`, `package_status`, `evidence_steps`,
  `missing_steps`, `risk_items`, `pre_execution_checklist`, and `created_at`.
- Package statuses are review states only:
  `ready_for_pre_execution_review`, `waiting_for_confirmation`,
  `blocked_by_risk`, and `incomplete_evidence`.
- Missing preview, request, plan, or final confirmation evidence is reported in
  `missing_steps` and checklist items without creating replacement records.
- Blocked, cancelled, redaction-risk, and unacknowledged-risk states are
  surfaced as risk items and non-executable checklist states.
- The checklist covers tenant permission scope, report preview review, export
  request approval, manifest preview review, redaction review, risk
  acknowledgement, final confirmation gate, customer delivery method review,
  and future execution chain re-check.
- All checklist items set `can_trigger_execution=false`; the package also sets
  `executable_now=false`, `file_generation_started=false`, and
  `no_real_export_actions_available=true`.
- The package does not expose `generated_at`, `exported_at`, `downloaded_at`,
  `sent_at`, `delivered_at`, `synced_at`, `live_at`, or `applied_at`.
- The static workbench shows an "Export audit evidence package and
  pre-execution checklist" section with evidence steps, missing steps, risk
  items, and the explicit boundary that this is not a generated file and will
  not be sent to customers.

- The demo admin logs into `tenant_alpha` through a simulated session.
- Workbench data is read from the in-memory mock store only.
- WeCom channels exist only as tenant-scoped fixtures.
- The WeCom mock adapter converts a fixture-style inbound text payload into the
  internal message structure.
- The mock inbound ingest service persists that internal message into
  tenant-scoped in-memory customers, conversations, messages, usage records, and
  audit logs.
- New external customers create new tenant-bound customer and conversation rows.
- Existing external customers append messages to their existing tenant
  conversation and refresh the conversation list preview.
- The mock manual reply service accepts the authenticated session, store,
  conversation id, and reply content.
- Manual replies can be written only to conversations visible to the current
  tenant.
- Manual replies are persisted as staff messages with `sent_by_ai=false`,
  `sent_by_user_id` equal to the current user, and mock workbench raw payload
  metadata.
- Manual replies update conversation `last_message_preview`,
  `last_message_at`, and `handling_status`.
- Manual replies record tenant-bound usage and audit, but they do not create
  `sent_replies` records or call a platform delivery boundary.
- Channel lookup for mock inbound conversion is limited to the authenticated
  tenant's visible channel records.
- Cross-tenant channels and tenant mismatches are rejected before message
  records are written.
- Conversation list rows combine current-tenant conversation and customer data
  into a frontend-safe read model.
- Conversation list rows can be filtered by `handling_status`, `priority`,
  `assigned_user_id`, `manual_priority`, `manual_priority_level`, and
  `last_reply_mode`.
- Conversation detail returns customer summary, messages, and human handling
  state for the current tenant only.
- Conversation detail enriches each message with display labels for customer
  inbound messages, staff manual mock replies, and future AI placeholders.
- Manual staff replies keep `sent_by_ai=false` and are labeled as manual mock
  replies, not AI output.
- The read model exposes `ai_suggestion_status` and
  `platform_delivery_status=not_sent`; Phase 3.1 mock AI suggestion drafts show
  `phase_3_mock_suggestion_pending_human_review` while manual-only
  conversations remain `not_generated`.
- Manual reply drafts are stored in `reply_drafts`, not `messages`, so they do
  not appear as customer or staff chat messages and cannot be mistaken for sent
  platform replies.
- Draft operations require authenticated tenant context and
  `reply_drafts:read/write` permissions.
- Draft reads and writes are filtered by `tenant_id`; cross-tenant draft ids are
  not visible or mutable from another tenant session.
- Updating draft content resets the approval status to `draft` when the previous
  state was already submitted, approved, or rejected.
- Submitting a draft sets `approval_status=pending_approval`.
- Changing approval status can set `draft`, `pending_approval`, `approved`, or
  `rejected`, but all states keep `platform_delivery_status=not_sent`.
- Mock AI candidate drafts are created by `domain/aiSuggestion` through the
  `domain/modelProvider` Mock ModelProvider boundary. They use current tenant
  conversation context, tenant-scoped merchant AI variables, and local mock
  retrieval context only.
- Phase 3.2 adds `domain/tenantConfig` for tenant-scoped merchant AI basic
  variables. It reads and updates shop name, industry/category, business
  hours, address, service scope, tone style, forbidden promises, and attention
  notes through authenticated `tenant_configs:read/write` operations.
- Missing merchant AI facts are represented as `not_configured` with explicit
  do-not-invent warnings in `merchant_ai_context`; they are not replaced by
  fabricated addresses, hours, prices, service scope, refunds, or discounts.
- Even if a config patch requests `auto_reply_enabled=true`, Phase 3.2 stores
  and injects `auto_reply_enabled=false` for AI suggestions and keeps
  `automatic_send_allowed=false`.
- Merchant materials are stored in in-memory `knowledge_items` fixtures and
  created/read through tenant-scoped protected operations.
- Phase 4.1 extends `domain/knowledge` with explicit categories (`faq`,
  `service_item`, `location_hours`, `pricing`, `promotion`,
  `after_sales_policy`), `source_title`, `status`, `updated_by_user_id`, and
  tenant-scoped edit support.
- Phase 4.2 refines only `category/type=faq` items with `question`, `answer`,
  `aliases`, and `keywords` while preserving legacy `title`, `content`, and
  `tags` compatibility.
- Phase 4.3 refines only `category/type=service_item` items with
  `service_name`, `service_aliases`, `keywords`, `service_description`,
  `applicable_scope`, and optional `duration_or_process` while preserving
  legacy `title`, `content`, and `tags` compatibility.
- Phase 4.4 refines only `category/type=location_hours` items with
  `location_name`, `address`, `business_hours`, `address_aliases`, `keywords`,
  and optional `holiday_hours_note`, `exception_note`, and `contact_hint`
  while preserving legacy `title`, `content`, and `tags` compatibility.
- Phase 4.5 refines only `category/type=pricing` items with
  `price_item_name`, `price_aliases`, `price_amount_text`, `price_scope`,
  optional `included_items`, `excluded_items`, `price_note`, and `keywords`
  while preserving legacy `title`, `content`, and `tags` compatibility.
- Phase 4.6 refines only `category/type=promotion` items with
  `promotion_name`, `promotion_aliases`, `promotion_summary`,
  `promotion_terms`, `validity_text`, `applicable_scope`, optional
  `promotion_note`, and `keywords` while preserving legacy `title`, `content`,
  and `tags` compatibility.
- Phase 4.7 refines only `category/type=after_sales_policy` items with
  `after_sales_policy_name`, `after_sales_aliases`, `policy_summary`,
  `policy_scope`, `required_materials`, `time_limit_text`,
  `handling_process`, `contact_hint`, optional `policy_note`, and `keywords`
  while preserving legacy `title`, `content`, and `tags` compatibility.
- `readTenantKnowledgeBase` exposes category/source/status metadata for the
  current tenant plus FAQ question/answer summaries and service item
  name/description/scope summaries, address/hours summaries, and pricing
  summaries, promotion evidence summaries, and after-sales policy summaries,
  while
  `readTenantAiAvailableContext` combines active knowledge items and merchant
  variables into an AI-basis read model.
- Merchant variables are displayed alongside knowledge, but they are not a
  replacement for factual knowledge. Missing knowledge keeps the do-not-invent
  and human-supplement prompts visible.
- The local mock retrieval context builder filters enabled materials to the
  current tenant before deterministic keyword/tag scoring.
- Mock retrieval returns explicit `context_sources` for UI and tests, including
  the merchant material source id, category, source title, status, excerpt,
  and, for FAQ matches, `matched_question`, `matched_answer`, `match_reason`,
  aliases, and keywords. For service item matches it includes
  `matched_service_name`, `matched_service_description`, `matched_scope`,
  `match_reason`, aliases, keywords, source title, and status. For
  address/hours matches it includes `matched_location_name`,
  `matched_address`, `matched_business_hours`, `match_reason`, aliases,
  keywords, source title, and status. For pricing matches it includes
  `matched_price_item_name`, `matched_price_amount_text`,
  `matched_price_scope`, `match_reason`, aliases, keywords, source title, and
  status. For promotion matches it includes `matched_promotion_name`,
  `matched_promotion_summary`, `matched_promotion_terms`,
  `matched_validity_text`, `applicable_scope`, `match_reason`, aliases,
  keywords, source title, and status. For after-sales policy matches it
  includes `matched_policy_name`, `matched_policy_summary`,
  `matched_policy_scope`, `matched_required_materials`,
  `matched_handling_process`, `match_reason`, aliases, keywords, source title,
  and status. It does not call
  a network, embedding model, vector database, Doubao API, external Hooks
  service, or platform adapter.
- Mock AI candidate drafts are written to `reply_drafts` with
  `source=mock_ai_suggestion`, provider metadata, a mock disclaimer,
  `approval_status=pending_approval`, `merchant_ai_context`,
  `prompt_context`, `context_sources`, retrieval metadata,
  `requires_human_review=true`, `automatic_send_allowed=false`, and
  `platform_delivery_status=not_sent`.
- Phase 3.3 candidate audit fields include `candidate_id`, `reply_text`,
  `candidate_intent`, `candidate_strategy`, `candidate_reason`,
  `candidate_result`, `confidence`, `safety_notes`, and
  `context_sources_used`.
- Candidate safety notes record human-review requirements, automatic-send
  blocking, missing knowledge-source cautions, missing after-sales policy
  cautions, missing merchant facts, and forbidden-promise reminders without
  inventing sensitive merchant facts, refunds, exchanges, compensation,
  responsibility decisions, or platform handling.
- Mock AI suggestions are never written to `messages`, `sent_replies`, or a
  separate persisted `ai_suggestions` table in this phase.
- Phase 5.5 Mock AI suggestion creation immediately writes a tenant-scoped
  local Mock Hooks preflight result for the visible draft; manual drafts can
  still call `runMockReplySafetyCheck` explicitly.
- Local Mock Hooks now include deterministic fact consistency checks for
  unsupported or conflicting claims about pricing, address/business hours,
  promotions, and after-sales policy. Missing required context sources or
  obvious conflicts block the draft and keep it in human review.
- Local Mock Hooks also read current-tenant merchant forbidden promises and
  attention notes to run deterministic prohibited-rule checks. Configured
  rules can block unauthorized refund/compensation/return/exchange promises,
  sensitive credential requests, off-platform transactions/private transfers,
  and legal/medical/financial professional commitments.
- Local Mock Hooks also classify risk scenes from the latest customer message,
  reply draft, conversation context, and customer tags. The read model exposes
  `risk_scene_status`, `risk_scene_level`, `risk_scene_reasons`,
  `matched_risk_scenes`, and `risk_scene_categories` for staff handoff.
- Local Mock Hooks also run a read-only auto-reply permission preflight from
  current-tenant `tenant_configs.auto_reply_enabled`, customer/conversation
  manual-priority state, and the existing fact/prohibited/risk-scene results.
  The read model exposes `auto_reply_permission_status`,
  `auto_reply_permission_reasons`, `auto_reply_permission_sources`,
  `auto_reply_policy_snapshot`, `manual_priority_required`, and
  `mock_permission_checked_at`. Passing this permission preflight never enables
  automatic sending in Phase 5.6.
- Local Mock Hooks also record a read-only handoff summary over baseline
  safety, fact-check, prohibited-rule, risk-scene, and auto-reply permission
  results. The read model exposes `handoff_required`,
  `handoff_reason_summary`, `handoff_reason_codes`,
  `handoff_reason_details`, `handoff_basis_context_source_ids`,
  `handoff_audit_snapshot`, and `mock_handoff_recorded_at`.
- Handoff summaries are tenant-scoped `hook_results` and visible draft
  read-model fields only. They do not create customer-service tickets, assign
  staff, enqueue work, notify humans, send platform messages, or write
  `sent_replies`.
- Human review decisions are written to tenant-scoped `review_decisions` only
  after `recordReplyDraftReviewDecision` executes for a visible reply draft.
- Review decision writes require `review_decisions:write`; decision reads
  require `review_decisions:read`.
- Cross-tenant review decision reads return only the current tenant's feedback,
  and cross-tenant draft ids cannot receive review decisions.
- Accept and edit decisions can update draft review/feedback read-model status,
  but they do not append `messages`, create `sent_replies`, or call a channel
  adapter.
- Edit decisions store `edited_content` on the decision record while preserving
  the original draft body and mock AI prompt/retrieval audit trail.
- Reject decisions keep the original draft and record the rejection comment.
- Request-rewrite decisions record feedback only and do not call a real model or
  create a replacement draft.
- Review feedback records explicitly mark no platform send, no sent reply, no
  ChannelAdapter call, no real model network call, no real Hooks service, no
  autonomous learning, and no knowledge update.
- Workbench detail shows latest Mock Hooks status, risk level, block reasons,
  risk reasons, risk categories, fact-check status, fact-check reasons,
  unsupported claims, conflicting claims, missing-basis reasons, prohibited
  rule status, matched rule ids, prohibited rule categories, risk-scene status,
  risk-scene level, matched risk scenes, risk-scene categories, basis context
  source ids, auto-reply permission status, permission reasons, permission
  sources, policy snapshot, checked time, checked user,
  `requires_human_review`, `auto_send_allowed=false`, and
  `automatic_send_allowed=false`.
- Missing `hook_results:write` blocks running Mock Hooks, missing
  `hook_results:read` blocks reading Mock Hooks results, and tenant filtering
  prevents cross-merchant safety result visibility.
- Missing `reply_drafts:write` blocks mock AI suggestion generation, missing
  `reply_drafts:read` blocks reading suggestion drafts, and tenant filtering
  prevents cross-merchant draft visibility.
- Mock AI suggestion audit and usage records explicitly mark no real model
  network call, no Doubao API call, no vector store, and no platform message
  send. Mock Hooks audit records explicitly mark no real external Hooks service.
- Approved drafts remain manual review artifacts only. They do not create
  `sent_replies`, do not call a channel adapter send method, and do not mark any
  message as `sent_by_ai`.
- Phase 3.4 adds `domain/aiDraftManualSend` as the explicit human-confirmation
  bridge from a current-tenant `source=mock_ai_suggestion` draft to an internal
  staff manual mock message.
- AI draft manual mock send requires authenticated tenant context,
  `reply_drafts:read/write`, and `messages:write`; cross-tenant draft ids are
  not visible and cannot create messages.
- The confirmation records source linkage on the draft and message raw payload:
  `source_draft_id`, `source_candidate_id`, `original_ai_text`,
  `human_edited_text`, `human_edited`, `human_edited_by_user_id`,
  `human_manual_send_decision`, `mock_sent_message_id`, and `mock_sent_at`.
- The resulting message is `sender_type=staff`, `sent_by_ai=false`, and
  `raw_payload.source=mock_workbench_ai_draft_manual_send`; it is a workbench
  manual mock message only, not platform delivery.
- Phase 3.4 records tenant-bound audit and usage for the human confirmation,
  keeps `platform_delivery_status=not_sent`, and still does not create
  `sent_replies`, call channel adapters, create queues/workers, run Hooks, call
  real model APIs, train, use vectors, or touch the frozen Phase 2.20-2.55 send
  placeholder chain.
- Workbench read models expose manual mock send status, source draft/candidate,
  original AI text, human final text, whether staff changed it, sender, message
  id, and safety/review context while keeping AI drafts distinct from staff
  messages.
- Phase 3.5 extends `domain/reviewDecision` so accept/edit/reject/rewrite
  feedback is tenant-scoped and tied to the draft id, candidate id, original AI
  text, human final text or reason, operator, timestamp, and optional Phase 3.4
  mock staff message id.
- Accept/edit feedback can record the adopted human text, but recording
  feedback alone does not append messages, create sent replies, call channel
  adapters, or automatically send anything.
- Reject/request-rewrite feedback records only the reason and audit metadata.
  It does not generate a replacement AI draft, call a real model, train, write
  vectors, update knowledge, or change merchant configuration.
- Workbench read models expose `feedback_tracking`, `feedback_original_ai_text`,
  `feedback_human_final_text`, `feedback_diff_summary`,
  `feedback_mock_manual_message_id`, and human-handling feedback summary fields.
- Queue filters are applied after tenant-scoped protected reads, so they cannot
  expose other merchants.
- Manual staff replies set `last_reply_mode=manual` in the read model and do
  not become AI replies.
- Missing role permissions deny protected reads and write denial audit events
  through the existing audit entry point.
- Shared tenant record selection now rejects unauthenticated contexts before
  permission checks.
- Dynamic workbench text is escaped before entering the current template-based
  UI shell.
- Adapter tests assert that this layer does not import Hooks, Harness, or model
  provider code and does not expose AI reply responsibilities.
- Ingest tests assert that mock inbound logging does not generate AI replies,
  send platform messages, or run Hooks.
- Manual reply, reply draft, mock AI suggestion, Mock Hooks, and workbench tests
  assert that staff replies are readable by the workbench, queue filters remain
  tenant-scoped, manually replied conversations are not misclassified as AI
  replies, draft approval and safety results are tenant-scoped, cross-tenant
  conversations, drafts, or safety results cannot be modified, approved drafts
  do not become sent replies, mock AI suggestions stay pending human review,
  and no real model API, vector store, external Hooks service, or live platform
  delivery occurs.
- Export plan confirmation tests assert that final confirmation records are
  tenant-scoped, require permissions, allow confirmation only for `plan_ready`
  plans, keep waiting/incomplete/blocked plans non-executable, expose no
  `generated_at`/exported/downloaded/sent/delivered/synced/live/applied fields,
  and do not write files, call models, write vectors, call external Hooks, sync
  platforms, or apply learning.

## Reserved Provider Boundaries

- Phase 3.3 keeps `domain/modelProvider` as the smallest local ModelProvider
  boundary. Its only implementation is deterministic mock candidate output
  with metadata marking no network, no real model call, no training, no vector
  store, no Hooks call, and no platform side effect.
- Future Doubao 2.1, OpenAI, or other model calls must go through
  `ModelProvider`.
- Future vector retrieval must go through `VectorStoreProvider`.
- Vector records, embeddings, speech samples, knowledge references, feedback,
  and learning data must always bind to `tenant_id`.
- Autonomous learning must create human-reviewable proposals with version
  records and rollback support. AI must not silently rewrite merchant rules,
  knowledge, or style settings.

## Current Phase Stop

Phase 6.4 stops after tenant-scoped style references are applied to local
deterministic Mock AI draft wording and shown in the workbench as applied or
unused references. It does not implement training, autonomous learning, vector
storage, embedding generation, real model calls, external Hooks, low-risk
allowlists, real sends, `sent_replies`, delivered states, tickets,
assignments, notifications, automatic replies, or automatic writes to
`speech_samples`, `merchant_tone_profiles`, knowledge, rules, merchant
configuration, or model settings. Style references, feature summaries,
revision insights, and candidates remain subordinate to facts, knowledge,
merchant rules, and safety gates. Every business record, query, cache, and log
must keep the `tenant_id` boundary and go through the appropriate
authenticated context, RBAC, and audit checks. Phase 6.5 and Phase 7 are not
started.
