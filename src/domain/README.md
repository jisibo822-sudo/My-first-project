# domain

Core domain boundary for tenants, users, roles, permissions, channels,
authenticated session context, protected reads, audit entries, usage records,
read-only mock workbench view models, mock inbound message ingest, and mock
manual reply persistence, manual reply draft approval state, and local mock AI
suggestion drafts with local mock retrieval context, plus local Mock Hooks
safety results, human review decision feedback, feedback quality read models,
pending learning proposal drafts, proposal review records, learning proposal
change previews, final-confirmation apply request gates, and final confirmation
decision audit locks, learning evidence packages, learning acceptance
snapshots, learning delivery report previews, report export request approval
gates, export execution plan previews, export plan final confirmation gate
records, export audit evidence package read models, export execution
preflight read models, export execution request placeholders, second human
authorization decisions with execution-lock audit, and final export
authorization evidence snapshot read models, plus final handoff overview read
models, internal handoff notes, and handoff confirmation gate records with
non-delivery protection, plus customer delivery method confirmation
placeholders and pre-delivery review notes, customer delivery method evidence
package read models with non-sendable pre-send checks, pre-send review
confirmation gate records with non-sendable locks, and pre-send review
evidence package read models with non-sendable preflight checks, plus customer
send request placeholders with final human authorization gates, customer send
final authorization decisions with non-sendable audit locks, and customer send
authorization evidence snapshots with final read-only acceptance checks, plus
customer send handoff overview read models with merchant summaries and
internal follow-up notes, and customer send handoff confirmation gate records
with handoff/send locks and non-sendable protection, plus customer send
handoff evidence package read models with final no-send checklists, plus
customer send execution preflight read models with failure reasons and manual
follow-up actions, plus customer send execution request placeholders with
second human authorization gates, execution locks, send locks, and
non-sendable protection, plus customer send execution second authorization
decision audit records with execution locks, send locks, and non-executable
protection, plus customer send execution authorization evidence package read
models with final read-only execution acceptance snapshots, plus customer send
execution final overview read models with internal handoff notes, plus
customer send execution overview confirmation gate records with audit,
execution, and send locks plus non-executable protection, and final read-only
overview-confirmation-chain evidence packages with non-executable checklists,
plus customer send execution final review preflight read models with failure
reason views, plus customer send execution final review request placeholders
with manual authorization gates, plus customer send execution final review
authorization decisions with execution-lock audit, plus customer send
execution final review authorization evidence package read models with final
read-only acceptance snapshots, plus customer send execution final review
overview read models with internal handoff notes, plus customer send execution
final review overview confirmation gate records with audit/execution/send locks
and non-executable protection, plus final review overview confirmation chain
evidence package read models with final non-executable checklists, plus final
review overview-confirmation preflight read models with failure reasons and
manual actions required, plus final review overview-confirmation request
placeholders and manual authorization gates, plus Phase 3.4 AI draft manual
mock send confirmation records on visible drafts and staff messages, Phase 3.5
AI draft feedback tracking for accept, edit, reject, and request-rewrite
  decisions, Phase 4.1 tenant-scoped knowledge base plus merchant-variable
  basis read models, Phase 4.2 FAQ question-answer evidence display, Phase 4.3
  service item evidence display, Phase 4.4 address/hours evidence display,
  Phase 4.5 pricing evidence display, Phase 4.6 promotion evidence display,
  Phase 4.7 after-sales policy evidence display, Phase 5.1 local Mock
  Hooks safety preflight/read-model fields, Phase 5.2 fact consistency checks
  for unsupported or conflicting factual claims, Phase 5.3 merchant
  prohibited-rule checks, and Phase 5.4 risk-scene classification with
  workbench human-handoff display. Phase 5.5 adds read-only auto-reply
  permission preflight fields while keeping automatic sending disabled. Phase
  5.6 adds read-only handoff reason summaries and audit snapshots over the
  Phase 5 local Mock Hooks result.

## Phase 5.6 scope

- Reuses `domain/replySafety`, tenant-scoped `reply_drafts`, `hook_results`,
  context sources, workbench read models, RBAC, and audit. It does not
  introduce an external Hooks service, queue, worker, callback, platform send,
  sent reply, ticketing service, staff assignment, or notification.
- Handoff summaries are computed from the existing local deterministic safety
  result only: baseline safety block/risk reasons, Phase 5.2 fact check,
  Phase 5.3 prohibited rule, Phase 5.4 risk scene, and Phase 5.5 auto-reply
  permission.
- Results are stored on the same tenant-scoped `hook_results` record and
  mirrored to visible `reply_drafts` with `handoff_required`,
  `handoff_reason_summary`, `handoff_reason_codes`,
  `handoff_reason_details`, `handoff_basis_context_source_ids`,
  `handoff_audit_snapshot`, `handoff_recorded_at`, and
  `mock_handoff_recorded_at`.
- Workbench read models expose the unified handoff summary and grouped source
  details while preserving the original safety, fact-check, prohibited-rule,
  risk-scene, and auto-reply permission fields.
- `auto_send_allowed=false` and `automatic_send_allowed=false` remain fixed
  even when no blocking handoff source is found. Phase 5.6 records the reason
  a staff review is still required; it does not send or queue anything.
- Phase 5.6 covers the Phase 5 main checklist and waits for main-thread
  closeout audit before any Phase 6 decision. It does not start Phase 6 or
  Phase 7, create low-risk allowlists, automatic reply switches, real Hooks
  callbacks, queues, workers, `sent_replies`, delivered states, platform sends,
  model calls, vectors, training, or autonomous knowledge/rule updates.

## Phase 5.5 scope

- Reuses `domain/replySafety`, tenant-scoped `reply_drafts`, `hook_results`,
  context sources, workbench read models, RBAC, and audit. It does not
  introduce an external Hooks service, queue, worker, callback, platform send,
  sent reply, or real auto-reply switch.
- Auto-reply permission checks are local deterministic read-only rules over
  current-tenant `tenant_configs.auto_reply_enabled`, current conversation and
  customer manual-priority/risk context, and the already computed fact-check,
  prohibited-rule, and risk-scene results.
- Results are stored on the same tenant-scoped `hook_results` record and
  mirrored to visible `reply_drafts` with
  `auto_reply_permission_status`, `auto_reply_permission_reasons`,
  `auto_reply_permission_sources`, `auto_reply_policy_snapshot`,
  `manual_priority_required`, `permission_checked_at`, and
  `mock_permission_checked_at`.
- Disabled or missing tenant auto-reply config blocks permission. Manual
  priority, elevated conversation/customer risk, risk-scene blocks, fact-check
  blocks, and prohibited-rule blocks also block permission.
- Passing permission only means future auto-reply preconditions look clear.
  Phase 5.5 still records `auto_send_allowed=false` and
  `automatic_send_allowed=false` plus a Phase 7 required reason.
- Phase 5.5 does not start Phase 5.6, Phase 6, or Phase 7. It does not create
  low-risk allowlists, automatic reply switches, real Hooks callbacks, queues,
  workers, `sent_replies`, delivered states, platform sends, model calls,
  vectors, training, or autonomous knowledge/rule updates.

## Phase 5.4 scope

- Reuses `domain/replySafety`, tenant-scoped `reply_drafts`, `hook_results`,
  context sources, workbench read models, RBAC, and audit. It does not
  introduce an external Hooks service, queue, worker, callback, platform send,
  or sent reply.
- Risk-scene checks are local deterministic rules over the latest customer
  message, AI/manual draft text, conversation context, and customer tags.
- Results are stored on the same tenant-scoped `hook_results` record and
  mirrored to visible `reply_drafts` with `risk_scene_status`,
  `risk_scene_level`, `risk_scene_reasons`, `matched_risk_scenes`,
  `risk_scene_categories`, `risk_scene_basis`, `risk_scene_checked_at`, and
  `mock_risk_scene_checked_at`.
- The local deterministic categories cover refund/return/exchange/
  compensation, complaint/bad-review/exposure threats, amount or price
  disputes, sensitive credentials/account security, off-platform transactions,
  and high-emotion or repeated unresolved follow-ups.
- Workbench read models expose risk-scene status, level, matched scenes,
  categories, reasons, and human-review prompts while preserving Phase 5.2
  fact-check fields, Phase 5.3 prohibited-rule fields,
  `requires_human_review=true`, `auto_send_allowed=false`, and
  `automatic_send_allowed=false`.
- Phase 5.4 does not start Phase 5.5, Phase 6, or Phase 7. It does not create
  real Hooks callbacks, low-risk allowlists, automatic reply switches, queues,
  workers, `sent_replies`, delivered states, platform sends, model calls,
  vectors, training, or autonomous knowledge/rule updates.

## Phase 5.3 scope

- Reuses `domain/replySafety`, tenant-scoped `reply_drafts`, `hook_results`,
  context sources, workbench read models, RBAC, and audit. It does not
  introduce an external Hooks service, queue, worker, callback, platform send,
  or sent reply.
- Prohibited-rule checks read the current tenant's `forbidden_promises` and
  `attention_notes` from `tenant_configs`. Missing `tenant_configs:read` blocks
  this preflight instead of falling back to cross-tenant or hard-coded merchant
  state.
- Results are stored on the same tenant-scoped `hook_results` record and
  mirrored to visible `reply_drafts` with `prohibited_rule_status`,
  `prohibited_rule_reasons`, `matched_prohibited_rules`, `matched_rule_ids`,
  `prohibited_rule_categories`, `prohibited_rule_checked_at`, and
  `mock_prohibited_rule_checked_at`.
- The local deterministic categories cover configured unauthorized
  refund/compensation/return/exchange commitments, account/password/
  verification-code credential requests, off-platform transactions/private
  transfers/platform bypass, and legal/medical/financial professional
  commitments.
- Workbench read models expose prohibited-rule status, matched rule ids,
  matched rule categories, and human-review prompts while preserving Phase 5.2
  fact-check fields, `requires_human_review=true`, `auto_send_allowed=false`,
  and `automatic_send_allowed=false`.
- Phase 5.3 does not start Phase 5.4, Phase 6, or Phase 7. It does not create
  real Hooks callbacks, low-risk allowlists, automatic reply switches, queues,
  workers, `sent_replies`, delivered states, platform sends, model calls,
  vectors, training, or autonomous knowledge/rule updates.

## Phase 5.2 scope

- Reuses `domain/replySafety` and the Phase 5.1 local deterministic Mock Hooks
  preflight. It does not introduce an external Hooks service, queue, worker,
  callback, platform send, or sent reply.
- Fact check results are stored on tenant-scoped `hook_results` and mirrored to
  visible `reply_drafts` with `fact_check_status`, `fact_check_reasons`,
  `fact_risk_categories`, `unsupported_claims`, `conflicting_claims`,
  `missing_basis_reasons`, `fact_basis_context_source_ids`,
  `fact_checked_at`, and `mock_fact_checked_at`.
- Drafts mentioning prices without `pricing` context, address/business hours
  without `location_hours` context, promotions without `promotion` context, or
  after-sales/refund/return/exchange/compensation policy without
  `after_sales_policy` context are blocked for human review.
- Deterministic conflicts against matched pricing amounts, business hours,
  cautious promotion sources, or cautious after-sales policy sources emit
  `fact_conflict` reasons and stay blocked for human review.
- Workbench read models expose fact-check status, reasons, unsupported claims,
  conflicting claims, missing-basis reasons, and fact basis source ids while
  preserving `requires_human_review=true`, `auto_send_allowed=false`, and
  `automatic_send_allowed=false`.
- Phase 5.2 does not start Phase 5.3, Phase 6, or Phase 7. It does not create
  real Hooks callbacks, low-risk allowlists, automatic reply switches, queues,
  workers, `sent_replies`, delivered states, platform sends, model calls,
  vectors, training, or autonomous knowledge/rule updates.

## Phase 5.1 scope

- Reuses `domain/replySafety` as the local deterministic Mock Hooks baseline
  for visible tenant reply drafts; it does not introduce an external Hooks
  service, queue, worker, callback, platform send, or sent reply.
- Mock AI suggestion drafts now receive a tenant-scoped safety result
  immediately after the draft is created and before any customer-facing send
  boundary can inspect it.
- Safety results expose `safety_status`, `risk_level`, `requires_human_review`,
  `auto_send_allowed=false`, `automatic_send_allowed=false`, `block_reasons`,
  `risk_reasons`, `risk_categories`, `mock_checked_at`, and basis
  `context_source` ids.
- Refund, complaint, bad-review, compensation, and amount-dispute keyword
  matches are high-risk reasons. They block automatic sending and require
  human confirmation without promising refunds, compensation, platform action,
  or responsibility decisions.
- Workbench read models expose the latest local Mock Hooks status, risk
  categories, reason lists, basis source ids, and human-review prompt while
  keeping AI drafts and staff messages distinct.
- Phase 5.1 did not start Phase 5.2, Phase 6, or Phase 7. It did not create
  real Hooks callbacks, low-risk allowlists, automatic reply switches, queues,
  workers, `sent_replies`, delivered states, platform sends, model calls,
  vectors, training, or autonomous knowledge/rule updates.

## Phase 4.7 scope

- Refines only `category/type=after_sales_policy` records inside the existing
  tenant-scoped `knowledge_items` boundary.
- After-sales policy records expose `after_sales_policy_name`,
  `after_sales_aliases`, `policy_summary`, `policy_scope`,
  `required_materials`, `time_limit_text`, `handling_process`,
  `contact_hint`, optional `policy_note`, and `keywords` while preserving
  `title`, `content`, and `tags` compatibility for older mock data.
- Reads require `knowledge_items:read`; creates and edits require
  `knowledge_items:write`; cross-tenant records remain invisible and cannot be
  edited.
- Local deterministic mock retrieval scores after-sales policy fields plus
  English and Chinese after-sales, refund, return, exchange, warranty, repair,
  complaint, compensation, and handling intent terms without embeddings,
  vectors, real RAG, network calls, or model APIs.
- Matched after-sales policy sources in `context_sources` include
  `knowledge_category=after_sales_policy`, `matched_policy_name`,
  `matched_policy_summary`, `matched_policy_scope`,
  `matched_required_materials`, `matched_handling_process`, `match_reason`,
  `source_title`, and `status`.
- AI suggestion drafts and workbench read models display policy name, summary,
  scope, required materials, handling process, time limit, match reason, source
  title, status, and a missing-after-sales-policy prompt when no policy basis
  is matched.
- After-sales policies are merchant-configured explanation basis only. Phase
  4.7 does not create tickets, refunds, returns, exchanges, compensation,
  responsibility decisions, platform after-sales sync, automatic review, or
  customer-facing sends.
- Phase 4.7 does not implement Phase 4.8 or any Phase 5 capability. It does
  not connect real models, embeddings, vector stores, training, external
  Hooks, queues, workers, platform sending, file import, OCR, rich text, or
  frozen Phase 2.20-2.55 chains.

## Phase 4.6 scope

- Refines only `category/type=promotion` records inside the existing
  tenant-scoped `knowledge_items` boundary.
- Promotion records expose `promotion_name`, `promotion_aliases`,
  `promotion_summary`, `promotion_terms`, `validity_text`,
  `applicable_scope`, optional `promotion_note`, and `keywords` while
  preserving `title`, `content`, and `tags` compatibility for older mock data.
- Reads require `knowledge_items:read`; creates and edits require
  `knowledge_items:write`; cross-tenant records remain invisible and cannot be
  edited.
- Local deterministic mock retrieval scores promotion fields plus English and
  Chinese promotion, activity, discount, coupon, voucher, deal, and offer
  intent terms without embeddings, vectors, real RAG, network calls, or model
  APIs.
- Matched promotion sources in `context_sources` include
  `knowledge_category=promotion`, `matched_promotion_name`,
  `matched_promotion_summary`, `matched_promotion_terms`,
  `matched_validity_text`, `applicable_scope`, `match_reason`,
  `source_title`, and `status`.
- AI suggestion drafts and workbench read models display promotion name,
  summary, terms, applicable scope, validity, match reason, source title,
  status, and a missing-promotion prompt when no promotion basis is matched.
- Promotions are merchant-configured explanation basis only. Phase 4.6 does
  not generate coupons, redeem coupons, calculate discounts, promise automatic
  discounts, connect order/payment/inventory/member-price systems, sync
  platform promotions, or make promotions automatically effective.
- Phase 4.6 does not implement after-sales or any later Phase 4.7/Phase 5
  capability. It does not connect real models, embeddings, vector stores,
  training, external Hooks, queues, workers, platform sending, file import,
  OCR, rich text, or frozen Phase 2.20-2.55 chains.

## Phase 4.5 scope

- Refines only `category/type=pricing` records inside the existing
  tenant-scoped `knowledge_items` boundary.
- Pricing records expose `price_item_name`, `price_aliases`,
  `price_amount_text`, `price_scope`, optional `included_items`,
  `excluded_items`, and `price_note` while preserving `title`, `content`, and
  `tags` compatibility for older mock data.
- Reads require `knowledge_items:read`; creates and edits require
  `knowledge_items:write`; cross-tenant records remain invisible and cannot be
  edited.
- Local deterministic mock retrieval scores pricing fields plus English and
  Chinese price, cost, fee, charge, package price, and "how much" intent terms
  without embeddings, vectors, real RAG, network calls, or model APIs.
- Matched pricing sources in `context_sources` include
  `knowledge_category=pricing`, `matched_price_item_name`,
  `matched_price_amount_text`, `matched_price_scope`, `match_reason`,
  `source_title`, and `status`.
- AI suggestion drafts and workbench read models display price item, amount
  explanation, applicable scope, match reason, source title, status, and a
  missing-pricing prompt when no pricing basis is matched.
- Prices are merchant-configured explanation basis only. Phase 4.5 does not
  calculate quotes, promise discounts, connect payment/order/coupon/inventory
  systems, sync platform prices, or make prices automatically effective.
- Phase 4.5 does not implement promotion, after-sales, or any later Phase
  4.6/Phase 5 capability. It does not connect real models, embeddings, vector
  stores, training, external Hooks, queues, workers, platform sending, file
  import, OCR, rich text, or frozen Phase 2.20-2.55 chains.

## Phase 4.4 scope

- Refines only `category/type=location_hours` records inside the existing
  tenant-scoped `knowledge_items` boundary.
- Address/hours records expose `location_name`, `address`, `business_hours`,
  `address_aliases`, `keywords`, optional `holiday_hours_note`,
  `exception_note`, and `contact_hint` while preserving `title`, `content`,
  and `tags` compatibility for older mock data.
- Reads require `knowledge_items:read`; creates and edits require
  `knowledge_items:write`; cross-tenant records remain invisible and cannot be
  edited.
- Local deterministic mock retrieval scores address/hours fields plus
  English and Chinese address, store-location, opening, closing, and business
  hours intent terms without embeddings, vectors, real RAG, network calls, or
  model APIs.
- Matched address/hours sources in `context_sources` include
  `knowledge_category=location_hours`, `matched_location_name`,
  `matched_address`, `matched_business_hours`, `match_reason`, `source_title`,
  and `status`.
- AI suggestion drafts and workbench read models display address, business
  hours, match reason, source title, status, and a missing-address/hours prompt
  when no address/hours basis is matched.
- Phase 4.4 does not implement pricing, promotion, after-sales, or any later
  Phase 4.5/Phase 5 capability. It does not connect real models, embeddings,
  vector stores, training, external Hooks, queues, workers, platform sending,
  file import, OCR, rich text, or frozen Phase 2.20-2.55 chains.

## Phase 4.3 scope

- Refines only `category/type=service_item` records inside the existing
  tenant-scoped `knowledge_items` boundary.
- Service item records expose `service_name`, `service_aliases`, `keywords`,
  `service_description`, `applicable_scope`, and optional
  `duration_or_process` while preserving `title`, `content`, and `tags`
  compatibility for older mock data.
- Reads require `knowledge_items:read`; creates and edits require
  `knowledge_items:write`; cross-tenant records remain invisible and cannot be
  edited.
- Local deterministic mock retrieval scores service name, aliases, keywords,
  description, scope, process, content, and source metadata without embeddings,
  vectors, real RAG, network calls, or model APIs.
- Matched service item sources in `context_sources` include
  `knowledge_category=service_item`, `matched_service_name`,
  `matched_service_description`, `matched_scope`, `match_reason`,
  `source_title`, and `status`.
- AI suggestion drafts and workbench read models display service name,
  description, applicable scope, match reason, source title, status, and a
  missing-service-item prompt when no service basis is matched.
- Phase 4.3 does not implement address/hours, pricing, promotion, after-sales,
  or any Phase 5 capability.

## Phase 4.2 scope

- Refines only `category/type=faq` records inside the existing
  tenant-scoped `knowledge_items` boundary.
- FAQ records expose `question`, `answer`, `aliases`, and `keywords` while
  preserving `title`, `content`, and `tags` compatibility for older mock data.
- Reads require `knowledge_items:read`; creates and edits require
  `knowledge_items:write`; cross-tenant records remain invisible and cannot be
  edited.
- Local deterministic mock retrieval scores FAQ question, aliases, keywords,
  answer, content, and source metadata without embeddings, vectors, real RAG,
  network calls, or model APIs.
- Matched FAQ sources in `context_sources` include `knowledge_category=faq`,
  `matched_question`, `matched_answer`, `match_reason`, `source_title`, and
  `status`.
- AI suggestion drafts and workbench read models display FAQ question, answer
  summary, match reason, source title, status, and a missing-FAQ prompt when no
  FAQ basis is matched.
- Phase 4.2 does not implement service item, address/hours, pricing,
  promotion, or after-sales special capabilities. It does not start Phase 4.3
  or Phase 5.
- Phase 4.2 does not connect real models, embeddings, vector stores, training,
  external Hooks, queues, workers, platform sending, or frozen Phase 2.20-2.55
  safety/export/send chains.

## Phase 4.1 scope

- Extends `domain/knowledge` as the tenant-scoped knowledge base boundary for
  FAQ, service item, location/hours, pricing, promotion, and after-sales policy
  entries.
- Knowledge records keep `category`, `type`, `source_title`, `content`,
  `status`, `updated_by_user_id`, and `updated_at` while preserving existing
  `title`, `tags`, and `enabled` compatibility.
- Reads require `knowledge_items:read`; creates and edits require
  `knowledge_items:write`; cross-tenant records remain invisible and cannot be
  edited.
- `readTenantKnowledgeBase` exposes normalized category/source/status fields
  for UI read models.
- `readTenantAiAvailableContext` combines active tenant knowledge items with
  the Phase 3.2 merchant AI variable context, while explicitly stating that
  variables do not override knowledge facts.
- Mock retrieval and Mock ModelProvider candidates carry category/source/status
  metadata in `context_sources` and `context_sources_used`.
- Missing knowledge still produces do-not-invent and staff-supplement prompts;
  AI suggestions remain pending human review and not sent.
- Phase 4.1 does not connect real models, embeddings, vector stores, training,
  external Hooks, queues, workers, platform sending, or frozen Phase 2.20-2.55
  safety/export/send chains. It does not start Phase 4.2 or Phase 5.

## Phase 3.5 scope

- Extends `domain/reviewDecision` as the tenant-scoped feedback boundary for
  visible AI drafts and existing manual drafts.
- Review decisions support `accept`, `edit`, `reject`, and `request_rewrite`
  and record `draft_id`, `candidate_id`, `original_ai_text`,
  `human_final_text` for accept/edit, rejection or rewrite reason for blocked
  outcomes, operator, timestamp, and optional `mock_manual_message_id`.
- Accept/edit feedback can record the adopted human text, but it never
  auto-sends or creates messages by itself.
- Reject/request-rewrite feedback records only the reason and does not generate
  a replacement AI reply, train, update knowledge, change tenant config, write
  vectors, or call a real model.
- Workbench read models expose feedback status, action, reason, original AI
  text, human final text, difference summary, and optional Phase 3.4 mock staff
  message linkage.
- Reads and writes require authenticated tenant context plus
  `review_decisions:read/write`; cross-tenant draft ids and feedback records
  remain invisible.
- Phase 3.5 does not start Phase 3.6 or Phase 4 and does not touch the frozen
  Phase 2.20-2.55 export/send placeholder chains.

## Phase 3.4 scope

- Adds `domain/aiDraftManualSend` as the explicit human confirmation boundary
  from a current-tenant mock AI suggestion draft to an internal manual mock
  staff message.
- The source draft must be visible through `reply_drafts:read`, scoped to the
  authenticated tenant, and have `source=mock_ai_suggestion`.
- Confirming the final text requires `reply_drafts:write`; creating the staff
  message still goes through `domain/manualReply` and requires
  `messages:write`.
- The source draft keeps `platform_delivery_status=not_sent`,
  `automatic_send_allowed=false`, and `requires_human_review=true` while adding
  source linkage: `source_draft_id`, `source_candidate_id`,
  `original_ai_text`, `human_final_reply_text`, `human_edited_text`,
  `human_edited`, `human_edited_by_user_id`, `mock_sent_message_id`, and
  `mock_sent_at`.
- The created message is tenant-scoped, `sender_type=staff`,
  `sent_by_ai=false`, and carries
  `raw_payload.source=mock_workbench_ai_draft_manual_send` plus source
  draft/candidate and edited text metadata.
- The flow records tenant-bound audit and usage, but does not create
  `sent_replies`, call channel adapters, create queues/workers, run real Hooks,
  call real model APIs, train, write vectors, or use the frozen Phase 2.20-2.55
  send placeholder chain.
- Workbench read models expose the manual mock send status, source
  draft/candidate, original AI text, human final text, modification flag,
  message id, sender, review status, and safety notes.
- Phase 3.4 does not implement real platform
  delivery.

## Phase 3.3 scope

- Keeps `domain/modelProvider` as the smallest explicit Mock ModelProvider
  boundary for AI reply candidates.
- The only provider is local deterministic mock output with metadata showing
  no network access, no real model call, no training, no vector store, no Hooks
  call, and no platform side effect.
- Reuses `domain/tenantConfig` as the tenant-scoped merchant AI basic variable
  boundary over `tenant_configs`.
- Merchant AI variables include shop name, industry/category, business hours,
  address, service scope, tone style, forbidden promises, and attention notes.
- Reads require `tenant_configs:read`; updates require
  `tenant_configs:write`; updates remain scoped to the authenticated tenant.
- `domain/aiSuggestion` uses the Mock ModelProvider to produce a structured
  reply candidate from merchant AI variables, conversation context, and local
  mock retrieval context, then writes it into tenant-scoped `reply_drafts`.
- Candidate draft fields include `candidate_id`, `reply_text`,
  `candidate_intent`, `candidate_strategy`, `candidate_reason`,
  `candidate_result`, `confidence`, `safety_notes`, and
  `context_sources_used`.
- AI suggestion drafts keep `source=mock_ai_suggestion`,
  `approval_status=pending_approval`, `platform_delivery_status=not_sent`,
  `requires_human_review=true`, and `automatic_send_allowed=false`.
- Tenant context, merchant AI context, knowledge context, usage records, audit
  details, provider metadata, prompt context, and context sources remain
  preserved.
- Missing merchant facts remain explicit `not_configured` values with
  do-not-invent warnings; the provider must not fabricate addresses, hours,
  service scope, prices, refunds, discounts, or platform facts.
- Missing `reply_drafts` or `knowledge_items` permissions still reject the
  flow before any draft is written.
- Phase 2.20-2.55 export, delivery, pre-send review, authorization, evidence
  package, preflight, and request-placeholder chains are frozen as later safety
  references. Phase 2.56 is not started.
- Phase 3.3 does not start Phase 3.4 and does not call Doubao/OpenAI/API,
  train, use embeddings or vectors, run real Hooks, write files, create
  queues, send platform messages, or enable automatic replies.

## Phase 2.55 scope

- `domain/customerSendExecutionFinalReviewOverviewConfirmationRequest`
  records the current tenant's visible Phase 2.54 final review
  overview-confirmation preflight into a request, return, block, or cancel gate
  record.
- Records require authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmation_requests:read/write`.
  Source preflight reads still require
  `customer_send_execution_final_review_overview_confirmation_preflights:read`.
- Decisions are gate values only:
  `request_customer_send_execution_final_review_overview_confirmation_authorization`,
  `return_customer_send_execution_final_review_overview_confirmation_preflight`,
  `block_customer_send_execution_final_review_overview_confirmation_preflight`,
  and
  `cancel_customer_send_execution_final_review_overview_confirmation_preflight`.
- Only ready Phase 2.54 preflights with acknowledged risk, audit lock,
  execution lock, send lock, no failure reasons, no risk items, no manual
  actions required, and satisfied checks can record a pending authorization
  request. Waiting, incomplete, blocked, or risk preflights can only record
  return, block, or cancel decisions.
- Records keep `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`; requests do not create authorization decisions,
  platform requests, messages, files, paths, jobs, queues, execution requests,
  AI calls, training, vectors, Hooks calls, or customer contact.
- The module must not expose real execution fields such as
  `effective_timestamp`, `effective_at`, `platform_message_id`, `delivery_id`,
  `queue_job_id`, `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `file_path`, `external_request_id`,
  `sent_at`, `delivered_at`, `queued_at`, `started_at`, or `completed_at`.
- Phase 2.55 does not start Phase 2.56.

## Phase 2.54 scope

- `domain/customerSendExecutionFinalReviewOverviewConfirmationPreflight`
  reads the current tenant's visible Phase 2.53 final review
  overview-confirmation evidence package and returns one read-only preflight
  and failure reason view.
- Preflights require authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmation_preflights:read`.
  Source package reads still require
  `customer_send_execution_final_review_overview_confirmation_evidence_packages:read`.
- Preflight statuses are review-only values:
  `ready_for_future_customer_send_execution_final_review_overview_confirmation_preflight`,
  `waiting_for_customer_send_execution_final_review_overview_confirmation_review`,
  `incomplete_customer_send_execution_final_review_overview_confirmation_preflight`,
  and
  `blocked_customer_send_execution_final_review_overview_confirmation_preflight`.
- Ready Phase 2.53 evidence can become ready for future manual discussion, but
  still keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing, waiting, incomplete, blocked, risky, lock-missing, or unsatisfied
  final-check states are reported through `missing_steps`, `failure_reasons`,
  `manual_actions_required`, `risk_items`, and
  `final_review_overview_confirmation_checks`; Phase 2.54 never writes
  substitute records.
- The module must not expose real execution fields such as
  `effective_timestamp`, `effective_at`, `platform_message_id`, `delivery_id`,
  `queue_job_id`, `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `file_path`, `external_request_id`,
  `sent_at`, `delivered_at`, `queued_at`, `started_at`, or `completed_at`.
- Phase 2.54 is now only the source preflight for Phase 2.55.

## Phase 2.53 scope

- `domain/customerSendExecutionFinalReviewOverviewConfirmationEvidencePackage`
  aggregates the current tenant's visible Phase 2.50 final review
  authorization evidence package, Phase 2.51 final review overview, and Phase
  2.52 final review overview confirmation into one read-only evidence package
  and final non-executable checklist.
- Evidence packages require authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmation_evidence_packages:read`.
  Source reads still require the Phase 2.50, 2.51, and 2.52 read permissions.
- Package statuses are review-only values:
  `ready_for_final_customer_send_execution_final_review_non_executable_review`,
  `waiting_for_customer_send_execution_final_review_overview_confirmation_chain`,
  `incomplete_customer_send_execution_final_review_overview_confirmation_chain`,
  and
  `blocked_customer_send_execution_final_review_overview_confirmation_chain`.
- Complete confirmed chains can become ready, but still keep
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.50, Phase 2.51, or Phase 2.52 evidence is reported in
  `missing_steps` without writing replacement records. Blocked/risky sources,
  returned/blocked/cancelled confirmations, unacknowledged risk, missing
  locks, and upstream gaps remain visible in `risk_items` and
  `final_non_executable_checks`.
- The module must not expose real execution fields such as
  `effective_timestamp`, `effective_at`, `platform_message_id`, `delivery_id`,
  `queue_job_id`, `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `file_path`, `external_request_id`,
  `sent_at`, `delivered_at`, `queued_at`, `started_at`, or `completed_at`.
- Phase 2.53 is now only the source package for Phase 2.54.

## Phase 2.52 scope

- `domain/customerSendExecutionFinalReviewOverviewConfirmation` records the
  current tenant's visible Phase 2.51 final review overview into a confirm,
  return, block, or cancel gate record.
- Records require authenticated tenant context plus
  `customer_send_execution_final_review_overview_confirmations:read/write`.
  Source overview reads still require
  `customer_send_execution_final_review_overviews:read`.
- Decisions are gate values only:
  `confirm_for_future_customer_send_execution_final_review_handoff`,
  `return_customer_send_execution_final_review_overview`,
  `block_customer_send_execution_final_review_overview`, and
  `cancel_customer_send_execution_final_review_overview`.
- Only ready Phase 2.51 overviews with acknowledged risk, audit lock,
  execution lock, send lock, no missing steps, and no risk items can record the
  confirm decision. Waiting, incomplete, blocked, or risk overviews can only
  record return, block, or cancel decisions.
- Records keep `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`; confirmation does not create platform requests,
  messages, files, paths, jobs, queues, execution requests, AI calls, training,
  vectors, Hooks calls, or customer contact.
- The module must not expose real execution fields such as
  `effective_timestamp`, `effective_at`, `platform_message_id`, `delivery_id`,
  `queue_job_id`, `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `file_path`, `external_request_id`,
  `sent_at`, `delivered_at`, `queued_at`, `started_at`, or `completed_at`.
- Phase 2.52 is now only the source confirmation gate for Phase 2.53.

## Phase 2.51 scope

- `domain/customerSendExecutionFinalReviewOverview` reads the current tenant's
  visible Phase 2.50 customer-send execution final review authorization
  evidence package and final acceptance snapshot into one read-only overview
  and internal handoff note view.
- Overviews require authenticated tenant context plus
  `customer_send_execution_final_review_overviews:read`. Source reads still
  require `customer_send_execution_final_review_authorization_evidence_packages:read`.
- Overview statuses are internal handoff values only:
  `ready_for_internal_customer_send_execution_final_review_handoff`,
  `waiting_for_customer_send_execution_final_acceptance_snapshot`,
  `incomplete_customer_send_execution_final_acceptance_snapshot`, and
  `blocked_customer_send_execution_final_review_handoff`.
- Ready Phase 2.50 evidence can become ready for internal final review handoff,
  but the overview keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing, waiting, or incomplete Phase 2.50 evidence is reported in
  `missing_steps` without writing replacement records. Blocked/risky/rejected,
  revoked, cancelled, unacknowledged-risk, or lock-gap evidence remains visible
  in `risk_items`.
- The module must not expose real execution fields such as
  `platform_message_id`, `delivery_id`, `queue_job_id`, `message_id`,
  `job_id`, `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `file_path`, `external_request_id`, `sent_at`, `delivered_at`, `queued_at`,
  `started_at`, or `completed_at`.
- Phase 2.51 is not customer-send execution and is now only the source overview
  for Phase 2.52.

## Phase 2.50 scope

- `domain/customerSendExecutionFinalReviewAuthorizationEvidencePackage`
  aggregates the current tenant's visible Phase 2.47 final review preflight,
  Phase 2.48 final review request, and Phase 2.49 final review authorization
  decision into one read-only evidence package and final acceptance snapshot.
- Evidence packages require authenticated tenant context plus
  `customer_send_execution_final_review_authorization_evidence_packages:read`.
  Source reads still require the Phase 2.47, 2.48, and 2.49 read permissions.
- Snapshot statuses are final acceptance values only:
  `ready_for_internal_customer_send_execution_final_acceptance`,
  `waiting_for_customer_send_execution_final_review_authorization_chain`,
  `incomplete_customer_send_execution_final_review_authorization_chain`, and
  `blocked_customer_send_execution_final_review_authorization_chain`.
- Complete authorized evidence can become ready for internal final acceptance,
  but the snapshot keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.47, Phase 2.48, or Phase 2.49 evidence is reported in
  `missing_steps` as waiting or incomplete without writing replacement
  records. Blocked/risky preflights, returned/blocked/cancelled requests,
  rejected/blocked/revoked authorizations, unacknowledged risk, missing
  audit/execution/send locks, or invalid upstream readiness stay visible in
  `risk_items`.
- The module must not expose real execution ids or timestamps such as
  `message_id`, `job_id`, `task_id`, `queue_id`, `platform_request_id`,
  `download_url`, `attachment_url`, `sent_at`, `delivered_at`, `queued_at`,
  `started_at`, or `completed_at`.
- Phase 2.50 is not customer-send execution and is now only the source
  snapshot for Phase 2.51.

## Phase 2.49 scope

- `domain/customerSendExecutionFinalReviewAuthorizationDecision` records the
  current tenant's visible Phase 2.48 customer-send execution final review
  request into one final review authorization, rejection, blocking, or
  revocation audit decision.
- Records require authenticated tenant context plus
  `customer_send_execution_final_review_authorizations:read` for read model
  access and `customer_send_execution_final_review_authorizations:write` for
  gate decisions. Source request reads still require Phase 2.48 read
  permission and the Phase 2.47 preflight read chain.
- Decisions are gate values only:
  `authorize_for_future_customer_send_execution_final_review`,
  `reject_customer_send_execution_final_review_request`,
  `block_customer_send_execution_final_review_request`, and
  `revoke_customer_send_execution_final_review_authorization`.
- Authorization statuses are gate values only:
  `authorized_for_future_customer_send_execution_final_review`,
  `rejected_before_customer_send_execution_final_review`,
  `blocked_before_customer_send_execution_final_review`, and
  `revoked_before_customer_send_execution_final_review`.
- Only a pending Phase 2.48 request with acknowledged risk, visible
  audit/execution/send locks, empty failure reasons, empty risk items, empty
  gate reasons, satisfied source checks, and a still-ready Phase 2.47 preflight
  can be authorized for future final review.
- Returned, blocked, cancelled, waiting, incomplete, risky, or
  upstream-not-ready requests can only record reject, block, or revoke
  decisions; the module does not repair source evidence or write back to Phase
  2.48.
- The authorization keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`, and must not expose real execution ids or timestamps
  such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, `sent_at`,
  `delivered_at`, `queued_at`, `started_at`, or `completed_at`.
- Phase 2.49 does not start Phase 2.50.

## Phase 2.48 scope

- `domain/customerSendExecutionFinalReviewRequest` records the current
  tenant's visible Phase 2.47 customer-send execution final review preflight
  into one final review request placeholder and manual authorization gate.
- Records require authenticated tenant context plus
  `customer_send_execution_final_review_requests:read` for read model access
  and `customer_send_execution_final_review_requests:write` for gate decisions.
  Source preflight reads still require Phase 2.47 read permission.
- Decisions are gate values only:
  `request_final_customer_send_execution_authorization`,
  `return_customer_send_execution_final_review`,
  `block_customer_send_execution_final_review`, and
  `cancel_customer_send_execution_final_review`.
- Request statuses are gate values only:
  `pending_final_customer_send_execution_authorization`,
  `returned_before_final_customer_send_execution_authorization`,
  `blocked_before_final_customer_send_execution_authorization`, and
  `cancelled_before_final_customer_send_execution_authorization`.
- Only a ready Phase 2.47 preflight with empty failure reasons, empty risk
  items, acknowledged risk, visible audit/execution/send locks, and satisfied
  final review checks can become pending authorization.
- Waiting, incomplete, blocked, or risky preflights can only record return,
  block, or cancel decisions; the module does not repair source evidence.
- The gate keeps `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`, and must not expose real execution ids or timestamps
  such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, `sent_at`,
  `delivered_at`, `queued_at`, `started_at`, or `completed_at`.
- Phase 2.48 does not start Phase 2.49.

## Phase 2.47 scope

- `domain/customerSendExecutionFinalReviewPreflight` reads the current
  tenant's visible Phase 2.46 customer-send execution overview confirmation
  evidence package into one final review preflight and failure reason view.
- Customer send execution final review preflights require authenticated tenant
  context plus `customer_send_execution_final_review_preflights:read` and the
  underlying Phase 2.46 package read permissions.
- Preflight statuses are final review preflight values only:
  `ready_for_future_customer_send_execution_review_preflight`,
  `waiting_for_customer_send_execution_non_executable_review`,
  `incomplete_customer_send_execution_non_executable_review`, and
  `blocked_customer_send_execution_review_preflight`.
- A complete ready Phase 2.46 package can become ready for future human
  discussion, but the preflight still keeps `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Missing, waiting, or incomplete Phase 2.46 evidence is reported with
  `missing_steps` and `failure_reasons` without writing substitute records.
- Blocked/risk Phase 2.46 evidence, failed final checks, unacknowledged risk,
  missing audit lock, missing execution lock, missing send lock, and upstream
  gaps are reported in `failure_reasons`, `risk_items`, and
  `final_review_checks`.
- `generated_at` only records read-model generation time and never means sent,
  delivered, queued, started, completed, or executed.
- Customer send execution final review preflights must not expose real
  execution ids or timestamps such as `message_id`, `job_id`, `task_id`,
  `queue_id`, `platform_request_id`, `download_url`, `attachment_url`,
  `sent_at`, `delivered_at`, `queued_at`, `started_at`, or `completed_at`, and
  must not create messages, files, links, execution requests, tasks, queues,
  platform writes, AI calls, training, vectors, external Hooks, downloads,
  deliveries, or syncs.
- Phase 2.47 does not start Phase 2.48.

## Phase 2.46 scope

- `domain/customerSendExecutionOverviewConfirmationEvidencePackage` reads the
  current tenant's visible Phase 2.43 customer-send execution authorization
  evidence package, Phase 2.44 final overview, and Phase 2.45 overview
  confirmation into one read-only evidence package and final non-executable
  checklist.
- Customer send execution overview confirmation evidence packages require
  authenticated tenant context plus
  `customer_send_execution_overview_confirmation_evidence_packages:read` and
  the underlying Phase 2.43, Phase 2.44, and Phase 2.45 read permissions.
- Package statuses are final review evidence values only:
  `ready_for_final_customer_send_execution_non_executable_review`,
  `waiting_for_customer_send_execution_overview_confirmation_chain`,
  `incomplete_customer_send_execution_overview_confirmation_chain`, and
  `blocked_customer_send_execution_overview_confirmation_chain`.
- A complete Phase 2.43 + Phase 2.44 + confirmed Phase 2.45 chain can become
  ready for final non-executable review, but the package still keeps
  `sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
- Missing Phase 2.43, Phase 2.44, or Phase 2.45 evidence is reported with
  `missing_steps` and waiting/incomplete status without writing substitute
  records.
- Blocked/risk Phase 2.43 or Phase 2.44 evidence, returned/blocked/cancelled
  Phase 2.45 confirmations, unacknowledged risk, missing locks, and upstream
  gaps are reported in `risk_items` and `final_non_executable_checks`.
- `generated_at` only records read-model generation time and never means sent,
  delivered, queued, started, completed, or executed.
- Customer send execution overview confirmation evidence packages must not
  expose real execution ids or timestamps such as `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `attachment_url`, `sent_at`, `delivered_at`, `queued_at`, `started_at`, or
  `completed_at`, and must not create messages, files, links, execution
  requests, tasks, queues, platform writes, AI calls, training, vectors,
  external Hooks, downloads, deliveries, or syncs.
- Phase 2.46 does not start Phase 2.47.

## Phase 2.45 scope

- `domain/customerSendExecutionOverviewConfirmation` records tenant-scoped
  confirmation, return, block, or cancel gate decisions over the current
  Phase 2.44 customer-send execution final overview.
- Customer send execution overview confirmations require authenticated tenant
  context plus `customer_send_execution_overview_confirmations:read/write`
  and the underlying Phase 2.44 final overview read permissions.
- Decisions are gate values only:
  `confirm_for_future_customer_send_execution_review`,
  `return_customer_send_execution_overview`,
  `block_customer_send_execution_overview`, and
  `cancel_customer_send_execution_overview`.
- Confirmation statuses are future-review values only:
  `confirmed_for_future_customer_send_execution_review`,
  `returned_before_customer_send_execution_review`,
  `blocked_before_customer_send_execution_review`, and
  `cancelled_before_customer_send_execution_review`.
- Only a current-tenant ready Phase 2.44 overview with acknowledged risk,
  locked audit, locked execution, locked send, no missing steps, and no risk
  items can be confirmed for future customer-send execution review.
- Waiting, incomplete, blocked, or risk Phase 2.44 overviews cannot confirm;
  they can only be returned, blocked, or cancelled as gate records.
- Confirmed, returned, blocked, and cancelled records keep
  `sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
- `created_at` only records the confirmation record time and never means sent,
  delivered, queued, started, completed, or executed.
- Customer send execution overview confirmations must not expose real
  execution ids or timestamps such as `message_id`, `job_id`, `task_id`,
  `queue_id`, `platform_request_id`, `download_url`, `attachment_url`,
  `sent_at`, `delivered_at`, `queued_at`, `started_at`, or `completed_at`, and
  must not create messages, files, links, execution requests, tasks, queues,
  platform writes, AI calls, training, vectors, external Hooks, downloads,
  deliveries, or syncs.
- Phase 2.45 does not start Phase 2.46.

## Phase 2.44 scope

- `domain/customerSendExecutionFinalOverview` reads the current tenant's
  visible Phase 2.43 customer-send execution authorization evidence package and
  final acceptance snapshot into one final read-only overview and internal
  handoff note view.
- Customer send execution final overviews require authenticated tenant context
  plus `customer_send_execution_final_overviews:read` and the underlying
  Phase 2.43 evidence package read permissions.
- Overview statuses are internal handoff values only:
  `ready_for_internal_customer_send_execution_handoff`,
  `waiting_for_customer_send_execution_acceptance_snapshot`,
  `incomplete_customer_send_execution_acceptance_snapshot`, and
  `blocked_customer_send_execution_handoff`.
- Handoff statuses are internal discussion values only:
  `ready_for_internal_handoff_discussion`,
  `waiting_for_acceptance_snapshot_review`,
  `incomplete_acceptance_snapshot_review`, and
  `blocked_by_execution_risk`.
- A ready Phase 2.43 snapshot can become ready for internal handoff discussion,
  but the overview still keeps `sendable_now=false`, `deliverable_now=false`,
  and `executable_now=false`.
- Waiting or incomplete Phase 2.43 evidence is reported with `missing_steps`
  and handoff notes without writing replacement records.
- Rejected, blocked, revoked, returned, cancelled, unacknowledged risk,
  missing locks, and upstream gaps are reported in `risk_items` and
  `final_readiness_checks`.
- `generated_at` only records read-model generation time and never means sent,
  delivered, queued, started, completed, or executed.
- Customer send execution final overviews must not expose real execution ids or
  timestamps such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, `sent_at`,
  `delivered_at`, `queued_at`, `started_at`, or `completed_at`, and must not
  create messages, files, links, tasks, queues, platform writes, AI calls,
  training, vectors, external Hooks, downloads, deliveries, or syncs.
- Phase 2.44 does not start Phase 2.45.

## Phase 2.43 scope

- `domain/customerSendExecutionAuthorizationEvidencePackage` aggregates the
  current tenant's visible Phase 2.40 customer-send execution preflight, Phase
  2.41 execution request placeholder, and Phase 2.42 second authorization
  decision into one read-only evidence package and final execution acceptance
  snapshot.
- Customer send execution authorization evidence packages require
  authenticated tenant context plus
  `customer_send_execution_authorization_evidence_packages:read` and the
  underlying execution preflight, execution request, and authorization decision
  read permissions.
- Snapshot statuses are final read-only evidence values only:
  `ready_for_internal_customer_send_execution_acceptance`,
  `waiting_for_customer_send_execution_authorization_chain`,
  `incomplete_customer_send_execution_authorization_chain`, and
  `blocked_customer_send_execution_authorization_chain`.
- Complete authorized chains can become
  `ready_for_internal_customer_send_execution_acceptance`, but packages always
  keep `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.40 preflight, Phase 2.41 request, or Phase 2.42
  authorization is reported in `missing_steps` as waiting or incomplete
  evidence without creating replacement records.
- Rejected, blocked, revoked, returned, cancelled, unacknowledged risk,
  missing locks, and upstream gaps are reported in `risk_items` and
  `final_execution_checks`.
- Evidence packages must not expose effective send/download/execution fields
  or ids such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, or `sent_at`, and
  must not create messages, files, links, tasks, queues, platform writes, AI
  calls, training, vectors, external Hooks, downloads, deliveries, or syncs.

## Phase 2.42 scope

- `domain/customerSendExecutionAuthorizationDecision` records tenant-scoped
  customer-send execution second human authorization, rejection, blocking, or
  revocation decisions from the current tenant's visible Phase 2.41 execution
  request placeholder.
- Customer send execution authorization decisions require authenticated tenant
  context plus `customer_send_execution_authorization_decisions:read/write`
  and the underlying Phase 2.41 request and Phase 2.40 preflight read
  permissions.
- Decision values are gate/audit values only:
  `authorize_for_future_customer_send_execution`,
  `reject_customer_send_execution_request`,
  `block_customer_send_execution_request`, and
  `revoke_customer_send_execution_authorization`.
- Only `pending_second_send_authorization` requests with risk acknowledgement,
  execution lock, send lock, visible ready source preflight, no blocking
  reasons, and complete upstream evidence can record
  `authorized_for_future_customer_send_execution`.
- Returned, blocked, cancelled, waiting, or incomplete sources cannot
  authorize; they can only be rejected, blocked, or revoked as audit records.
- Even authorized customer-send execution decisions keep
  `sendable_now=false`, `deliverable_now=false`, and `executable_now=false`.
- Customer send execution authorization decisions must not expose effective
  send/download/execution fields or ids such as `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `attachment_url`, or `sent_at`, and must not create messages, files, links,
  tasks, queues, platform writes, AI calls, training, vectors, external Hooks,
  downloads, deliveries, or syncs.

## Phase 2.41 scope

- `domain/customerSendExecutionRequest` records tenant-scoped future
  customer-send execution request placeholders from the current tenant's
  visible Phase 2.40 execution preflight.
- Customer send execution requests require authenticated tenant context plus
  `customer_send_execution_requests:read/write` and the underlying Phase 2.40
  preflight read permission.
- Request statuses are gate/placeholder values only:
  `pending_second_send_authorization`,
  `returned_for_customer_send_preflight`,
  `blocked_before_customer_send_execution`, and
  `cancelled_before_customer_send_execution`.
- Only `ready_for_future_customer_send_execution` preflights with no failure
  reasons, no risks, satisfied checks, risk acknowledgement, execution lock,
  and send lock can create `pending_second_send_authorization`.
- Waiting, incomplete, or blocked preflights cannot create pending second send
  authorization; they can only be returned, blocked, or cancelled as
  placeholder records.
- Even pending second authorization keeps `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Customer send execution requests must not expose effective
  send/download/execution fields or ids such as `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `attachment_url`, or `sent_at`, and must not create messages, files, links,
  tasks, queues, platform writes, AI calls, training, vectors, external Hooks,
  downloads, deliveries, or syncs.

## Phase 2.40 scope

- `domain/customerSendExecutionPreflight` derives the current tenant's future
  customer-send execution preflight view from the Phase 2.39 handoff evidence
  package.
- Customer send execution preflights require authenticated tenant context plus
  `customer_send_execution_preflights:read` and the underlying Phase 2.39
  evidence package read permission.
- Preflight statuses are future-check values only:
  `ready_for_future_customer_send_execution`,
  `waiting_for_final_customer_send_review`,
  `blocked_before_customer_send_execution`, and
  `incomplete_customer_send_preflight`.
- Complete Phase 2.39 packages can become
  `ready_for_future_customer_send_execution`, but preflights always keep
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Waiting, incomplete, blocked, unacknowledged risk, missing handoff lock, and
  missing send lock states are reported in `failure_reasons`,
  `manual_actions`, `risk_items`, `preflight_checks`, and
  `send_lock_summary` without creating replacement records.
- Customer send execution preflights must not expose effective
  send/download/execution fields or ids such as `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `attachment_url`, or `sent_at`, and must not create messages, files, links,
  tasks, queues, platform writes, AI calls, training, vectors, external Hooks,
  downloads, deliveries, or syncs.

## Phase 2.39 scope

- `domain/customerSendHandoffEvidencePackage` aggregates the current tenant's
  visible Phase 2.36 customer-send authorization snapshot, Phase 2.37
  customer-send handoff overview, and Phase 2.38 customer-send handoff
  confirmation into a read-only final evidence package.
- Customer send handoff evidence packages require authenticated tenant context
  plus `customer_send_handoff_evidence_packages:read` and the underlying
  snapshot, overview, and confirmation read permissions.
- Package statuses are review values only:
  `ready_for_final_customer_send_review`,
  `waiting_for_customer_send_handoff_confirmation`,
  `blocked_by_final_customer_send_risk`, and
  `incomplete_customer_send_handoff_evidence`.
- Complete confirmation chains can become
  `ready_for_final_customer_send_review`, but packages always keep
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.36 snapshots, Phase 2.37 overviews, Phase 2.38
  confirmations, return/block/cancel decisions, unacknowledged risk, missing
  audit lock, missing handoff lock, and missing send lock are reported in
  `missing_steps`, `risk_items`, and `final_no_send_checks` without creating
  replacement records.
- Evidence packages must not expose effective send/download/execution fields
  or ids such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, or `sent_at`, and
  must not create messages, files, links, tasks, queues, platform writes, AI
  calls, training, vectors, external Hooks, downloads, deliveries, or syncs.

## Phase 2.38 scope

- `domain/customerSendHandoffConfirmation` records tenant-scoped confirmation,
  return, block, or cancellation gate decisions from the current tenant's
  visible Phase 2.37 customer-send handoff overview.
- Customer send handoff confirmations require authenticated tenant context plus
  `customer_send_handoff_confirmations:read/write` permissions and the
  underlying handoff overview read permission.
- Decisions are gate values only:
  `confirm_for_future_customer_send_review`,
  `return_customer_send_handoff`, `block_customer_send_handoff`, and
  `cancel_customer_send_handoff`.
- Confirmation statuses are gate values only:
  `confirmed_for_future_customer_send_review`,
  `returned_for_customer_send_handoff`,
  `blocked_for_customer_send_handoff`, and
  `cancelled_for_customer_send_handoff`.
- Only `ready_for_internal_customer_send_handoff` overviews with risk
  acknowledgement, handoff lock, send lock, upstream audit lock, no risk
  items, and complete visible source evidence can record
  `confirm_for_future_customer_send_review`.
- Waiting, incomplete, or blocked overviews cannot be confirmed; they can only
  receive return, block, or cancel gate records.
- Even confirmed records keep `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Customer send handoff confirmations must not expose effective
  send/download/execution fields or ids such as `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `attachment_url`, or `sent_at`, and must not create messages, files, links,
  tasks, queues, platform writes, AI calls, training, vectors, external Hooks,
  downloads, deliveries, or syncs.

## Phase 2.37 scope

- `domain/customerSendHandoffOverview` aggregates the current tenant's Phase
  2.36 customer-send authorization snapshot into a read-only merchant summary
  and internal handoff note view.
- Customer send handoff overviews require
  `customer_send_handoff_overviews:read` plus the underlying snapshot,
  authorization decision, request, and pre-send evidence read permissions.
- Overview statuses are handoff values only:
  `ready_for_internal_customer_send_handoff`,
  `waiting_for_customer_send_snapshot`,
  `blocked_by_customer_send_risk`, and
  `incomplete_customer_send_handoff`.
- Complete ready snapshots can become
  `ready_for_internal_customer_send_handoff`, but handoff overviews always keep
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing, waiting, incomplete, or blocked snapshots, unacknowledged risk,
  missing audit lock, missing send lock, and missing source evidence are
  reported in `handoff_sections`, `internal_followup_actions`,
  `risk_summary`, and `final_send_readiness` without creating replacement
  records.
- Handoff overviews must not expose effective send/download/execution fields
  or ids such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, or `sent_at`, and
  must not create messages, files, links, tasks, queues, platform writes, AI
  calls, training, vectors, external Hooks, downloads, deliveries, or syncs.

## Phase 2.36 scope

- `domain/customerSendAuthorizationSnapshot` aggregates tenant-scoped Phase
  2.33 pre-send evidence packages, Phase 2.34 customer send request
  placeholders, and Phase 2.35 customer send authorization decisions into one
  final read-only acceptance snapshot.
- Customer send authorization snapshots require
  `customer_send_authorization_snapshots:read` plus the underlying
  authorization decision, request, and pre-send evidence read permissions.
- Snapshot statuses are review values only:
  `ready_for_internal_customer_send_review`,
  `waiting_for_customer_send_authorization`,
  `blocked_by_customer_send_risk`, and
  `incomplete_customer_send_evidence`.
- Complete authorized chains can become
  `ready_for_internal_customer_send_review`, but snapshots always keep
  `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.35 authorization, missing Phase 2.34 request, missing or
  incomplete Phase 2.33 evidence, rejected/blocked/revoked decisions,
  unacknowledged risk, missing audit lock, and missing send lock are reported
  in `missing_steps`, `risk_items`, `final_send_checks`, and lock summaries
  without creating replacement records.
- Snapshots must not expose effective send/download/execution fields or ids
  such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, or `sent_at`, and
  must not create messages, files, links, tasks, queues, platform writes, AI
  calls, training, vectors, external Hooks, downloads, deliveries, or syncs.

## Phase 2.35 scope

- `domain/customerSendAuthorizationDecision` records tenant-scoped customer
  send final authorization decisions from the current tenant's visible Phase
  2.34 customer send request placeholders.
- Customer send authorization decisions require
  `customer_send_authorization_decisions:read/write`, source
  `customer_send_requests:read`, and the underlying pre-send evidence package
  read permissions.
- Decisions are gate values only:
  `authorize_for_future_customer_send`, `reject_customer_send_request`,
  `block_customer_send_request`, and
  `revoke_customer_send_authorization`.
- Authorization statuses are audit values only:
  `authorized_for_future_customer_send`, `rejected_before_customer_send`,
  `blocked_before_customer_send`, and `revoked_before_customer_send`.
- Only `pending_final_send_authorization` requests with recipient review,
  message preview review, risk acknowledgement, audit lock, send lock, no
  request blocking reasons, and a visible complete upstream pre-send evidence
  chain can record `authorize_for_future_customer_send`.
- Returned, blocked, and cancelled requests cannot authorize; they can only be
  rejected, blocked, or revoked as gate records.
- Even authorized decisions keep `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Customer send authorization decisions must not expose effective
  send/download/execution fields or ids such as `message_id`, `job_id`,
  `task_id`, `queue_id`, `platform_request_id`, `download_url`,
  `attachment_url`, or `sent_at`, and must not create messages, files, links,
  tasks, queues, platform writes, AI calls, training, vectors, external Hooks,
  downloads, deliveries, or syncs.

## Phase 2.34 scope

- `domain/customerSendRequest` records tenant-scoped customer send request
  placeholders from the current tenant's visible Phase 2.33 pre-send review
  evidence package.
- Customer send requests require `customer_send_requests:read/write`
  permissions plus the underlying pre-send evidence package read permission.
- Request statuses are gate/placeholder values only:
  `pending_final_send_authorization`, `returned_for_presend_evidence`,
  `blocked_before_customer_send`, and `cancelled_before_customer_send`.
- Only `ready_for_internal_presend_review` packages with no missing steps, no
  risk items, satisfied preflight checks, recipient review, message preview
  review, risk acknowledgement, and a send lock can create
  `pending_final_send_authorization`.
- Waiting, incomplete, and blocked packages cannot enter pending authorization;
  they can only be returned, blocked, or cancelled as placeholder records.
- Even pending authorization keeps `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Customer send requests must not expose effective send/download/execution
  fields or ids such as `message_id`, `job_id`, `task_id`, `queue_id`,
  `platform_request_id`, `download_url`, `attachment_url`, or `sent_at`, and
  must not create messages, files, links, tasks, queues, platform writes, AI
  calls, training, vectors, external Hooks, downloads, deliveries, or syncs.

## Phase 2.33 scope

- `domain/preSendReviewEvidencePackage` aggregates the current tenant's Phase
  2.31 customer delivery method evidence package and Phase 2.32 pre-send
  review confirmation into a read-only pre-send review evidence package.
- Pre-send review evidence packages require
  `pre_send_review_evidence_packages:read` permission plus the underlying
  customer delivery method evidence package and pre-send confirmation read
  permissions.
- Package statuses are preflight/check values only:
  `ready_for_internal_presend_review`,
  `waiting_for_presend_confirmation`, `blocked_by_presend_risk`, and
  `incomplete_presend_evidence`.
- Complete confirmed chains can become `ready_for_internal_presend_review`,
  but packages always keep `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing Phase 2.32 confirmation, missing Phase 2.31 evidence, return, block,
  cancel, unacknowledged risk, and missing lock states are reported in
  `missing_steps`, `risk_items`, and `pre_send_preflight_checks` without
  creating or repairing records.
- Preflight checks expose `can_trigger_send=false`,
  `can_trigger_delivery=false`, and `can_trigger_execution=false`.
- Pre-send review evidence packages must not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, `applied_at`, `queued_at`, `started_at`, or `completed_at`, must
  not provide attachments, customer links, file paths, export/download/send
  actions, queues, workers, job ids, platform requests, or customer contact.

## Phase 2.32 scope

- Tenant-scoped resources must carry `tenant_id`.
- Business data reads must require an authenticated session and permission
  checks before returning tenant data.
- Channel fixtures are tenant-scoped and can be read only through protected
  channel selection.
- Transformed mock inbound messages may be written only through the current
  authenticated tenant's visible channel.
- Mock inbound ingest finds or creates tenant-bound customer and conversation
  records, appends customer messages, preserves `raw_payload`, and records
  `message_received` usage plus audit.
- Mock manual replies may be written only for conversations visible to the
  authenticated tenant.
- Mock manual replies append `sender_type=staff` messages with
  `sent_by_ai=false` and `sent_by_user_id` set to the current user.
- Mock manual replies update conversation preview, timestamp, and handling
  status, then record tenant-bound usage and audit.
- Manual reply drafts are stored separately from `messages` in tenant-scoped
  `reply_drafts` records.
- Manual reply drafts support create, content update, submit for approval, and
  approval status changes across `draft`, `pending_approval`, `approved`, and
  `rejected`.
- Mock AI suggestions are generated only through the deterministic local
  `domain/modelProvider` boundary.
- Merchant talking points and knowledge material are stored as tenant-scoped
  in-memory `knowledge_items` records.
- `domain/knowledge` creates, reads, and retrieves enabled merchant materials
  with deterministic keyword/tag matching only.
- Mock AI suggestions are stored as `reply_drafts` with
  `source=mock_ai_suggestion`, `approval_status=pending_approval`,
  `context_sources`, `requires_human_review=true`,
  `automatic_send_allowed=false`, and `platform_delivery_status=not_sent`.
- Mock AI suggestion generation reads tenant-scoped conversation messages and
  tenant config placeholders, attaches local mock retrieval context sources,
  runs the Phase 5.1 local Mock Hooks preflight, then records usage and audit
  without network, real model credentials, vector retrieval, embeddings,
  external Hooks execution, or platform delivery.
- `domain/replySafety` runs deterministic local Mock Hooks checks on visible
  tenant reply drafts.
- Mock Hooks results are stored in tenant-scoped `hook_results` records with
  `status`, `safety_status`, `risk_level`, `reasons`, `block_reasons`,
  `risk_reasons`, `risk_categories`, `basis_context_source_ids`,
  `mock_checked_at`, `checked_at`, `checked_by`, `tenant_id`, and `draft_id`.
- `domain/reviewDecision` records tenant-scoped human decisions for visible
  reply drafts.
- Review decisions support `accept`, `edit`, `reject`, and `request_rewrite`
  values with reviewer, comment, edited content, candidate id, original AI
  text, human final text or rejection/rewrite reason, optional mock manual
  message id, original draft trace, and created time.
- Review decisions are stored in `review_decisions` and require
  `review_decisions:read/write` permissions.
- Edit feedback preserves the original draft content and mock AI audit
  metadata instead of overwriting the draft.
- Accept and edit decisions update review/feedback read-model status only; they
  do not create `messages`, create `sent_replies`, or call platform delivery.
- Request-rewrite feedback does not call a real model or create a replacement
  draft in this phase.
- Review feedback is future learning input only; it does not automatically
  modify merchant knowledge, speech samples, rules, or model configuration.
- `domain/feedbackAnalysis` summarizes tenant-scoped feedback samples from
  `review_decisions` only.
- Feedback summary counts `accept`, `edit`, `reject`, and `request_rewrite`
  decisions for the current tenant and breaks them down by original draft
  source.
- Feedback quality metrics include edit rate, reject rate, and
  request-rewrite rate calculated from review decisions only.
- Feedback sample lists expose decision, original draft content, human-edited
  content, human final text, review comment, reviewer, conversation id, draft
  id, candidate id, optional mock manual message id, and draft source.
- Edit samples preserve the relationship between the original mock AI draft and
  the human edit as an audit trail for future learning proposals.
- `domain/learningProposal` can generate tenant-scoped pending proposal drafts
  from feedback samples when local deterministic thresholds are met.
- Learning proposal drafts record source review decision ids and source samples
  for human audit.
- Learning proposal drafts require `learning_proposals:read/write`
  permissions, remain `pending_review`, and do not expose apply logic.
- Proposal draft generation does not update knowledge, speech samples, rules,
  merchant config, model settings, sent replies, or platform messages.
- Learning proposal review records are stored in `learning_proposal_reviews`
  with `proposal_review_id`, `tenant_id`, `learning_proposal_id`, `decision`,
  `comment`, `reviewed_by_user_id`, and `created_at`.
- Proposal reviews support `approve_for_later`, `reject`, and
  `needs_more_evidence`.
- Proposal review records require `learning_proposal_reviews:read/write`
  permissions and stay tenant-scoped.
- Proposal reviews can update proposal read-model fields such as
  `review_status`, reviewer, comment, and review time, but they do not delete
  source proposals or apply changes.
- `approve_for_later` only marks a proposal as eligible for a future manual
  application phase; it does not create an applied proposal, apply button,
  knowledge item, speech sample, rule, merchant config change, model setting,
  training job, platform message, or real AI call.
- `domain/learningProposalChangePreview` generates tenant-scoped
  application-before previews only for proposals whose latest review state is
  `approve_for_later`.
- Change previews record target type, target label, proposed change, impact
  summary, impact checks, risk flags, source sample count, source decision ids,
  created user, and created time.
- Change preview target types are deterministic: `style_tip` maps to
  `style_rule`, `knowledge_gap` maps to `knowledge_item`, and
  `rule_suggestion` maps to `merchant_rule`.
- Impact checks are local deterministic flags for fact knowledge impact,
  possible auto-reply scope impact, required second review, and insufficient
  source samples.
- Change preview reads and generation require authenticated tenant context and
  `change_previews:read/write` permissions.
- Change previews are read-model-only and must not create apply fields,
  knowledge items, speech samples, merchant rules, tenant config changes, model
  settings, training jobs, platform messages, real AI calls, or external Hooks
  calls.
- `domain/learningProposalApplyRequest` creates tenant-scoped final
  confirmation gate records only for approved-for-later proposals with existing
  change previews.
- Apply requests record request status, source proposal, preview target,
  confirmation summary, risk acknowledgement, and impact check summary.
- Apply request reads and creation require authenticated tenant context and
  `learning_proposal_apply_requests:read/write` permissions.
- Apply requests remain gate records such as `pending_final_confirmation`; they
  must not expose effective fields such as `applied_at`, `applied_by`,
  `activated_at`, `activated_by`, `synced_at`, or `synced_by`.
- Apply requests must not create knowledge items, speech samples, merchant
  rules, tenant config changes, model settings, training jobs, messages, sent
  replies, platform messages, real AI calls, or external Hooks calls.
- `domain/learningProposalConfirmationDecision` records tenant-scoped final
  confirmation decisions only for apply requests visible to the current tenant.
- Confirmation decisions support only gate/audit values:
  `confirm_for_later_execution`, `cancel_request`, and `block_request`.
- Only `pending_final_confirmation` apply requests can receive a confirmation
  decision.
- Risky previews require explicit risk acknowledgement before
  `confirm_for_later_execution`; unacknowledged risk can be blocked while the
  audit lock remains recorded.
- Confirmation decisions require authenticated tenant context and
  `learning_proposal_confirmation_decisions:read/write` permissions.
- Confirmation decisions update request read-model status only, such as
  `confirmed_for_later_execution`, `cancelled`, or `blocked`.
- Audit locks only mean future execution must re-check tenant, proposal,
  preview, request, decision, and risk acknowledgement; they do not trigger any
  write to knowledge, speech samples, rules, merchant config, model settings,
  messages, training, real model calls, external Hooks, or platform delivery.
- Confirmation decisions must not expose effective fields such as `applied_at`,
  `applied_by`, `activated_at`, `activated_by`, `synced_at`, `synced_by`, or
  `live_at`.
- `domain/learningProposalEvidencePackage` aggregates tenant-scoped feedback,
  proposal, review, preview, request, confirmation decision, risk, and audit
  lock evidence into read-only packages and timelines.
- Evidence packages report missing feedback source, preview, request,
  confirmation decision, or audit lock steps without creating replacement
  records.
- Evidence package chain statuses are audit/read-model states only and must not
  mean applied, active, synced, or live.
- `domain/learningAcceptanceSnapshot` aggregates tenant-scoped evidence
  packages into one read-only acceptance snapshot for merchant/internal
  delivery checks.
- Acceptance snapshots report `snapshot_status`, checklist pass/fail items,
  summary counts, risk items, and handoff notes without repairing missing
  chain records.
- Acceptance snapshot statuses are delivery-check states only:
  `ready_for_internal_review`, `needs_more_evidence`, `blocked_by_risk`, and
  `incomplete`.
- Acceptance snapshots must not expose effective fields such as `applied_at`,
  `applied_by`, `activated_at`, `synced_at`, or `live_at`, and must not create
  real exports, knowledge updates, rule changes, model settings, training jobs,
  vector writes, external Hooks calls, platform messages, or sent replies.
- `domain/learningDeliveryReportPreview` builds a tenant-scoped read-only
  report draft from the current acceptance snapshot.
- Delivery report previews report `delivery_report_preview_id`, `tenant_id`,
  `report_status`, `source_snapshot_id`, `report_sections`,
  `redaction_summary`, `risk_disclaimer`, `handoff_summary`, and
  `generated_at`.
- Delivery report preview statuses are preview/check states only:
  `preview_ready`, `needs_more_evidence`, `blocked_by_risk`, and `incomplete`.
- Delivery report previews run local deterministic redaction checks and only
  expose redacted/category summaries for token/password/cookie/key-like values,
  phone numbers, ID-card-like values, and bank-card-like values.
- Delivery report previews must not expose `exported_at`, `sent_at`,
  `delivered_at`, `applied_at`, `applied_by`, `activated_at`, `synced_at`, or
  `live_at` fields, must not provide export/download/send actions, and must not
  write files or generate PDF/Word/Excel output.
- `domain/learningReportExportRequest` records tenant-scoped delivery report
  export requests and human approval gate state from the current tenant's
  visible delivery report preview.
- Report export requests require authenticated tenant context and
  `report_export_requests:read/write` permissions.
- Report export request statuses are gate states only:
  `pending_approval`, `approved_for_later_export`, `rejected`, and
  `blocked_by_risk`.
- Candidate formats are labels only: `pdf_candidate`, `docx_candidate`, and
  `html_candidate`. They do not generate real files.
- A `preview_ready` report still enters `pending_approval` first; blocked,
  incomplete, or needs-more-evidence previews cannot be directly approved.
- Approval decisions support only `approve`, `reject`, and `block`.
  `approve` only marks `approved_for_later_export` and does not create a file,
  send a customer handoff, sync a platform, or apply learning.
- Report export requests must not expose `exported_at`, `downloaded_at`,
  `sent_at`, `delivered_at`, `synced_at`, `live_at`, or `applied_at` fields.
- `domain/learningReportExportPlan` builds tenant-scoped read-only export
  execution plans and artifact manifest previews from the current tenant's
  visible report export requests.
- Report export plans require authenticated tenant context and
  `report_export_plans:read` permission.
- Export plan statuses are read-model states only: `plan_ready`,
  `waiting_for_approval`, `blocked_by_risk`, and `incomplete`.
- Planned formats are inherited candidate labels only: `pdf_candidate`,
  `docx_candidate`, and `html_candidate`.
- `approved_for_later_export` requests become `plan_ready` only when the
  source preview is visible, approval fields and risk acknowledgement are
  present, and the redaction summary is clear.
- Pending requests become `waiting_for_approval`; rejected or blocked requests
  become `blocked_by_risk`; missing request, source preview, or approval
  evidence is reported as `incomplete`; redaction risk is reported as
  `blocked_by_risk`.
- Artifact manifests are preview objects only. They list candidate names,
  source preview ids, redaction requirements, and section keys, but do not
  create real PDF/Word/Excel/HTML output.
- Export plans must not expose `exported_at`, `downloaded_at`, `sent_at`,
  `delivered_at`, `synced_at`, `live_at`, or `applied_at` fields, must not
  provide export/download/send/sync/apply actions, and must not write files or
  generate report output.
- `domain/learningReportExportPlanConfirmation` records tenant-scoped final
  confirmation, cancellation, or blocking decisions for visible export plans.
- Export plan confirmation decisions support only gate/audit values:
  `confirm_for_later_generation`, `cancel_generation`, and
  `block_generation`.
- Only `plan_ready` export plans with clear redaction checks, complete manifest
  preview, and risk acknowledgement can be confirmed for later generation.
- `waiting_for_approval`, `incomplete`, and `blocked_by_risk` plans remain
  non-executable and can only receive cancel or block decisions.
- Export plan confirmation records expose decision maker, reason, risk
  acknowledgement, execution lock, plan status at decision, redaction status at
  decision, manifest preview count, and blocking reasons.
- Execution locks only mean a future real export phase must re-check tenant,
  plan, request, redaction, manifest, decision, and risk acknowledgement before
  any file generation attempt.
- Export plan confirmations must not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`, or
  `applied_at` fields, must not provide export/download/send/sync/apply
  actions, and must not write files or generate report output.
- `domain/learningReportExportAuditEvidencePackage` aggregates the current
  tenant's delivery report preview, report export request, export plan, and
  export plan final confirmation gate into a read-only pre-execution evidence
  package.
- Export audit evidence packages require
  `report_export_audit_evidence_packages:read` permission and the underlying
  chain read permissions.
- Package statuses are review-only states:
  `ready_for_pre_execution_review`, `waiting_for_confirmation`,
  `blocked_by_risk`, and `incomplete_evidence`.
- Missing preview, request, plan, or final confirmation evidence is reported in
  `missing_steps` and checklist entries without creating or repairing records.
- Risk items include blocked, cancelled, redaction-risk, and
  unacknowledged-risk states from the export chain.
- Pre-execution checklist items expose review status but set
  `can_trigger_execution=false`; packages also set `executable_now=false` and
  `file_generation_started=false`.
- Export audit evidence packages must not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, or `applied_at`, must not provide export/download/send/sync/apply
  actions, and must not write files or generate report output.
- `domain/learningReportExportExecutionPreflight` derives the current tenant's
  export execution preflight status, checked steps, deterministic failure
  reasons, manual actions, and blocking risk items from export audit evidence
  packages.
- Export execution preflights require
  `report_export_execution_preflights:read` permission plus the underlying
  export audit evidence package read permissions.
- Preflight statuses are future-preflight states:
  `preflight_ready_for_future_execution`,
  `waiting_for_pre_execution_review`, `blocked_by_risk`, and
  `incomplete_evidence`.
- Missing evidence, missing final confirmation, checklist gaps,
  unacknowledged risk, and unsatisfied execution locks are reported without
  creating or repairing records.
- Export execution preflights must keep `executable_now=false`, must not expose
  `generated_at`, `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`,
  `synced_at`, `live_at`, or `applied_at`, must not provide
  export/download/send/sync/apply actions, and must not write files, create
  workers, queues, file paths, or generate report output.
- `domain/learningReportExportExecutionRequest` records tenant-scoped export
  execution request placeholders only from visible export execution
  preflights.
- Export execution request placeholders require authenticated tenant context
  plus `report_export_execution_requests:read/write` permissions and the
  underlying preflight read permissions.
- Request statuses are gate-only values:
  `requested_for_future_execution`, `waiting_for_second_authorization`,
  `blocked_before_execution`, and `cancelled_before_execution`.
- Only `preflight_ready_for_future_execution` preflights can create a future
  execution request placeholder. If second authorization is required, the
  request must remain `waiting_for_second_authorization`.
- Waiting, incomplete, and blocked preflights create only
  `blocked_before_execution` gate placeholders with deterministic blocking
  reasons; they do not create future execution requests.
- Authorization status is a gate state such as
  `second_authorization_pending` or `blocked_before_authorization`; it must not
  express authorized, queued, running, completed, exported, delivered, synced,
  live, or applied behavior.
- Execution locks only mean a future real export phase must re-check tenant,
  preflight, request, second authorization, execution lock, and risk before any
  file generation attempt.
- Export execution request placeholders must keep `executable_now=false`, must
  not expose `generated_at`, `exported_at`, `downloaded_at`, `sent_at`,
  `delivered_at`, `synced_at`, `live_at`, `applied_at`, `queued_at`,
  `started_at`, or `completed_at`, must not provide job ids, queues, workers,
  file paths, export/download/send/sync/apply actions, and must not write files
  or generate report output.
- `domain/learningReportExportExecutionAuthorization` records tenant-scoped
  second human authorization decisions only from visible export execution
  request placeholders.
- Export execution authorization decisions require authenticated tenant context
  plus `report_export_execution_authorizations:read/write` permissions and the
  underlying execution request and preflight read permissions.
- Authorization decisions are gate/audit values only:
  `authorize_for_future_execution`, `reject_future_execution`,
  `block_before_execution`, and
  `revoke_future_execution_authorization`.
- Only visible requests with `waiting_for_second_authorization` or
  `requested_for_future_execution` can record
  `authorize_for_future_execution`.
- Blocked or cancelled requests cannot be authorized; they can only record
  reject, block, or revoke decisions.
- Missing risk acknowledgement, missing execution lock, invisible preflight, or
  incomplete evidence chain blocks authorization and keeps the record
  non-executable.
- Authorization execution locks only mean a future real export phase must
  re-check tenant, preflight, request, authorization, risk, and execution
  environment before any file generation attempt.
- Export execution authorizations must keep `executable_now=false`, must not
  expose `generated_at`, `exported_at`, `downloaded_at`, `sent_at`,
  `delivered_at`, `synced_at`, `live_at`, `applied_at`, `queued_at`,
  `started_at`, or `completed_at`, must not provide job ids, queues, workers,
  file paths, export/download/send/sync/apply actions, and must not write files
  or generate report output.
- `domain/learningReportExportAuthorizationEvidenceSnapshot` aggregates the
  current tenant's report preview, export request, export plan, plan
  confirmation, export audit evidence package, execution preflight, execution
  request placeholder, and second authorization decision into a final read-only
  acceptance snapshot.
- Export authorization evidence snapshots require
  `report_export_authorization_evidence_snapshots:read` permission plus the
  underlying chain read permissions.
- Snapshot statuses are final review states only:
  `ready_for_internal_final_review`, `waiting_for_authorization`,
  `blocked_by_risk`, and `incomplete_evidence`.
- Missing steps are reported in `missing_steps` and final readiness checks
  without creating replacement records.
- Complete and authorized chains can become
  `ready_for_internal_final_review`, but snapshots always keep
  `executable_now=false`, `file_generation_started=false`,
  `export_job_created=false`, `queue_record_created=false`, and
  `worker_started=false`.
- Snapshots must not expose `generated_at`, `exported_at`, `downloaded_at`,
  `sent_at`, `delivered_at`, `synced_at`, `live_at`, `applied_at`,
  `queued_at`, `started_at`, or `completed_at`, must not provide job ids,
  queues, workers, file paths, export/download/send/sync/apply actions, and
  must not write files or generate report output.
- `domain/learningReportExportHandoffOverview` aggregates the current tenant's
  final authorization evidence snapshot into a delivery overview and internal
  handoff note view.
- Handoff overviews require `report_export_handoff_overviews:read` permission
  plus the underlying snapshot-chain read permissions.
- Handoff statuses are read-only review states only:
  `ready_for_internal_handoff_review`, `waiting_for_final_snapshot`,
  `blocked_by_risk`, and `incomplete_handoff_evidence`.
- Complete ready snapshots can become `ready_for_internal_handoff_review`, but
  handoff overviews always keep `executable_now=false`,
  `file_generation_started=false`, `export_job_created=false`,
  `queue_record_created=false`, and `worker_started=false`.
- Handoff overviews report merchant summary, sections, operator notes, internal
  actions, and risk summary without creating missing records, files, jobs,
  queues, workers, downloads, platform sends, syncs, or applied learning.
- `domain/learningReportExportHandoffConfirmation` records tenant-scoped
  confirmation, return, block, or cancellation decisions only from the current
  tenant's visible handoff overview.
- Handoff confirmations require authenticated tenant context plus
  `report_export_handoff_confirmations:read/write` permissions and the
  underlying handoff overview read permissions.
- Handoff confirmation decisions are gate/audit values only:
  `confirm_for_future_delivery_review`, `return_for_revision`,
  `block_before_delivery`, and `cancel_before_delivery`.
- Only `ready_for_internal_handoff_review` overviews with merchant-summary
  acknowledgement, risk acknowledgement, delivery lock, and complete visible
  source chain can record `confirm_for_future_delivery_review`.
- Waiting, incomplete, or blocked handoff overviews cannot be confirmed and can
  only record return, block, or cancel gate decisions with deterministic
  blocking or return reasons.
- Delivery locks only mean a future real delivery phase must re-check tenant,
  handoff overview, final snapshot chain, merchant summary, risks, and customer
  delivery method before any real delivery artifact or customer-facing action.
- Handoff confirmations always keep `deliverable_now=false`,
  `executable_now=false`, `file_generation_started=false`,
  `export_job_created=false`, `queue_record_created=false`, and
  `worker_started=false`.
- Handoff confirmations must not expose `generated_at`, `exported_at`,
  `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`, `live_at`,
  `applied_at`, `queued_at`, `started_at`, or `completed_at`, must not provide
  job ids, queues, workers, file paths, export/download/send/sync/apply
  actions, and must not write files or generate report output.
- `domain/customerDeliveryMethodConfirmation` records tenant-scoped customer
  delivery method placeholders and pre-delivery review notes from the current
  tenant's visible handoff confirmation.
- Customer delivery method confirmations require authenticated tenant context
  plus `customer_delivery_method_confirmations:read/write` permissions and the
  underlying handoff confirmation read permissions.
- Delivery method statuses are placeholder/gate values only:
  `method_confirmed_for_future_review`,
  `waiting_for_customer_method_review`,
  `blocked_before_customer_delivery`, and
  `cancelled_before_customer_delivery`; method types are only
  `manual_review_required`, `offline_customer_contact`, and
  `platform_delivery_later`.
- Only `confirm_for_future_delivery_review` handoff confirmations with customer
  contact review, delivery instructions review, delivery lock, and a complete
  visible source chain can record `method_confirmed_for_future_review`.
- Return, block, and cancel handoff confirmations can only produce waiting,
  blocked, or cancelled customer delivery method placeholders.
- Customer delivery method records always keep `deliverable_now=false`,
  `executable_now=false`, `file_generation_started=false`,
  `export_job_created=false`, `queue_record_created=false`,
  `worker_started=false`, and `customer_delivery_task_created=false`.
- Customer delivery method records must not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, `applied_at`, `queued_at`, `started_at`, or `completed_at`, must
  not provide attachments, customer links, file paths, export/download/send
  actions, queues, workers, or job ids, and must not contact customers.
- `domain/customerDeliveryMethodEvidencePackage` aggregates the current
  tenant's customer delivery method confirmation and upstream handoff
  confirmation into a read-only pre-send review package.
- Customer delivery method evidence packages require
  `customer_delivery_method_evidence_packages:read` permission plus the
  underlying customer delivery method and handoff confirmation read
  permissions.
- Package statuses are review/check values only:
  `ready_for_presend_review`, `waiting_for_delivery_method`,
  `blocked_by_risk`, and `incomplete_evidence`.
- Complete confirmed method chains can become `ready_for_presend_review`, but
  packages always keep `sendable_now=false`, `deliverable_now=false`, and
  `executable_now=false`.
- Missing method confirmation, missing upstream handoff evidence, missing
  delivery lock, unreviewed customer contact, and unreviewed delivery
  instructions are reported in `missing_steps`, `risk_items`, and
  `pre_send_checks` without creating or repairing records.
- Return, block, cancel, risk-not-acknowledged, and missing-lock states block
  the package or keep it waiting/incomplete; checks expose
  `can_trigger_send=false`, `can_trigger_delivery=false`, and
  `can_trigger_execution=false`.
- Customer delivery method evidence packages must not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, `applied_at`, `queued_at`, `started_at`, or `completed_at`, must
  not provide attachments, customer links, file paths, export/download/send
  actions, queues, workers, or job ids, and must not contact customers.
- `domain/preSendReviewConfirmation` records tenant-scoped pre-send review
  confirmation, return, block, or cancellation decisions from the current
  tenant's visible customer delivery method evidence package.
- Pre-send review confirmations require authenticated tenant context plus
  `pre_send_review_confirmations:read/write` permissions and the underlying
  evidence package read permission.
- Decisions are gate/audit values only:
  `confirm_for_future_presend_review`, `return_for_missing_evidence`,
  `block_presend_review`, and `cancel_presend_review`.
- Only `ready_for_presend_review` packages with no missing steps, no risk
  items, satisfied pre-send checks, risk acknowledgement, and a non-sendable
  lock can record `confirm_for_future_presend_review`.
- Waiting, incomplete, and blocked evidence packages cannot be confirmed and
  can only receive return, block, or cancel gate decisions.
- Pre-send review locks only mean a future real customer-facing phase must
  re-check tenant, evidence package, risks, locks, and send boundaries before
  any action.
- Pre-send review confirmations always keep `sendable_now=false`,
  `deliverable_now=false`, `executable_now=false`,
  `file_generation_started=false`, `export_job_created=false`,
  `queue_record_created=false`, and `worker_started=false`.
- Pre-send review confirmations must not expose `generated_at`,
  `exported_at`, `downloaded_at`, `sent_at`, `delivered_at`, `synced_at`,
  `live_at`, `applied_at`, `queued_at`, `started_at`, or `completed_at`, must
  not provide attachments, customer links, file paths, export/download/send
  actions, queues, workers, job ids, platform requests, or customer contact.
- `domain/preSendReviewEvidencePackage` aggregates Phase 2.31 evidence and
  Phase 2.32 confirmation into a tenant-scoped read-only preflight package.
- Pre-send review evidence packages require
  `pre_send_review_evidence_packages:read` plus the underlying evidence package
  and confirmation read permissions.
- Package statuses are preflight-only:
  `ready_for_internal_presend_review`,
  `waiting_for_presend_confirmation`, `blocked_by_presend_risk`, and
  `incomplete_presend_evidence`.
- Even a ready internal pre-send review package keeps `sendable_now=false`,
  `deliverable_now=false`, and `executable_now=false`.
- Missing confirmation, missing upstream evidence, return/block/cancel
  decisions, unacknowledged risks, and missing locks are reported in
  `missing_steps`, `risk_items`, and `pre_send_preflight_checks`; this read
  model never creates replacement confirmations, locks, messages, files,
  queues, sends, downloads, or platform syncs.
- Missing context sources block the draft from any automatic-send path and
  require staff to add or verify evidence.
- Refund, complaint, bad-review, compensation, and amount-dispute keywords are
  high-risk reasons that keep the draft in human review and block automation.
- Even `pass` results set `automatic_send_allowed=false`,
  `requires_human_review=true`, and `platform_delivery_status=not_sent`.
- Workbench detail exposes latest local Mock Hooks status, risk level,
  block/risk reasons, risk categories, risk-scene status, risk-scene level,
  matched risk scenes, basis context source ids, checked time, checked user,
  and the human-review-only boundary.
- Workbench read models expose draft source labels so merchants can distinguish
  manual drafts from mock AI suggestion drafts.
- Approved drafts remain unsent review artifacts; they must not create
  `sent_replies`, call platform delivery, or set `sent_by_ai`.
- Workbench detail messages expose display fields such as `origin_label`,
  `display_sender`, and `delivery_label` without hiding the underlying
  `sender_type`, `message_type`, `sent_by_ai`, `sent_by_user_id`, and
  `created_at` fields.
- Workbench conversation detail exposes human handling state and reserved
  `not_generated`/`not_sent` placeholders for future AI suggestions and
  platform delivery.
- Workbench conversation list filters support `handling_status`, `priority`,
  `assigned_user_id`, `manual_priority`, `manual_priority_level`, and
  `last_reply_mode` only after tenant-scoped protected reads.
- Manual staff replies are exposed as `last_reply_mode=manual` and must not be
  treated as AI replies or platform deliveries.
- Session context must not mix roles or users from another tenant.
- Audit logs and usage records must stay bound to `tenant_id`.
- The domain layer must not directly call platform SDKs, model SDKs, database
  drivers, vector-store SDKs, or external services.
