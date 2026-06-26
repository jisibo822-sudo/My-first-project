export const phaseStatus = [
  {
    label: "Current phase",
    value:
      "Phase 7 closed at 7.4 with merchant-facing workbench preview and non-send safety boundary",
  },
  {
    label: "Login state",
    value: "Simulated authenticated tenant user; no production auth service",
  },
  {
    label: "Read boundary",
    value: "Tenant record and channel fixture reads must require authenticated session, tenant_id, RBAC, and audit checks",
  },
  {
    label: "Adapter boundary",
    value: "Phase 7.1-7.4 records read-only low-risk allowlists, switch requests, manual-priority marks, and non-send audit snapshots as conservative blocking signals only. It keeps effective_auto_reply_enabled=false, automatic_send_allowed=false, real_platform_send_allowed=false, sent_replies_written=false, human_review_required=true, and execution_blocked=true. Phase 2.20-2.55 export, delivery, pre-send review, authorization, evidence package, preflight, and request placeholder chains stay frozen.",
  },
];

export const moduleBoundaries = [
  {
    name: "app",
    description:
      "Assembles the page shell and read-only workbench view without owning core business rules.",
    tags: ["UI Shell", "Workbench"],
  },
  {
    name: "domain/security",
    description:
      "Owns tenant, account, role, permission, authenticated context, and audit boundaries.",
    tags: ["tenant_id", "RBAC", "Audit"],
  },
  {
    name: "domain/mockDataStore",
    description:
      "Provides in-memory fixtures, protected reads, and read-only workbench view models for current tenant data.",
    tags: ["Fixtures", "Protected Reads", "View Models"],
  },
  {
    name: "domain/inboundMessageIngest",
    description:
      "Persists transformed mock inbound messages into tenant-scoped in-memory customers, conversations, messages, audit, and usage records.",
    tags: ["Mock Inbound", "Messages", "Usage"],
  },
  {
    name: "domain/manualReply",
    description:
      "Writes tenant-scoped mock staff replies, updates conversation preview state, and records audit plus usage without platform delivery.",
    tags: ["Manual Mock", "Messages", "Audit"],
  },
  {
    name: "domain/aiDraftManualSend",
    description:
      "Confirms a visible tenant mock AI draft as a human-edited manual mock staff message, preserving source draft/candidate linkage and audit without AI auto-send, sent_replies, queues, or platform delivery.",
    tags: ["Human Edit", "Manual Mock", "Phase 3.4"],
  },
  {
    name: "domain/modelProvider",
    description:
      "Defines the deterministic local Mock ModelProvider structured candidate contract, including Phase 6.4 style-only wording application, without SDKs, network, training, vectors, Hooks, or platform side effects.",
    tags: ["ModelProvider", "Mock Deterministic", "Phase 6.4"],
  },
  {
    name: "domain/aiSuggestion",
    description:
      "Creates tenant-scoped AI candidate drafts through the Mock ModelProvider boundary with local mock retrieval context, Phase 6.4 style application context, candidate audit fields, and without network, secrets, external Hooks, or platform delivery.",
    tags: ["Mock AI", "ModelProvider", "Draft Pool", "Phase 6.4"],
  },
  {
    name: "domain/replySafety",
    description:
      "Runs deterministic local Mock Hooks checks on visible tenant reply drafts, records pass/block status, risk level, reasons, and the human-review-only delivery boundary.",
    tags: ["Mock Hooks", "Safety", "Block Reasons"],
  },
  {
    name: "domain/autoReplyPreflight",
    description:
      "Builds a tenant-scoped Phase 7.1 read-only auto-reply eligibility preflight from low-risk intent allowlists, Phase 4 context sources, Phase 5 Hooks results, tenant config, and manual-priority context while keeping all automatic, real platform, queue, worker, sent_replies, model, vector, and training side effects disabled.",
    tags: ["Phase 7.1", "Low Risk Allowlist", "Non-send Gate"],
  },
  {
    name: "domain/autoReplySwitchPolicy",
    description:
      "Records tenant-scoped Phase 7.2 auto-reply switch requests and builds a read-only policy snapshot with effective_auto_reply_enabled=false, no tenant-config activation, no sent_replies, no queues, no workers, no platform send, and no model, vector, or training side effects.",
    tags: ["Phase 7.2", "Switch Request", "Non-enable Gate"],
  },
  {
    name: "domain/manualPriorityMarks",
    description:
      "Records tenant-scoped customer or conversation manual-priority marks with reason, level, source, operator, and status, and exposes only conservative read-model blocking flags without messages, sent_replies, queues, workers, platform sends, real models, vectors, or training.",
    tags: ["Phase 7.3", "Manual Priority", "Non-send Gate"],
  },
  {
    name: "domain/reviewDecision",
    description:
      "Records tenant-scoped human accept, edit, reject, and rewrite-request decisions for reply drafts as feedback artifacts without sending messages or applying learning.",
    tags: ["Human Review", "Feedback", "Audit"],
  },
  {
    name: "domain/feedbackAnalysis",
    description:
      "Builds tenant-scoped feedback sample summaries, draft-source breakdowns, quality metrics, and auditable sample lists from review decisions without writing learning outputs.",
    tags: ["Read Model", "Quality Metrics", "tenant_id"],
  },
  {
    name: "domain/learningProposal",
    description:
      "Generates tenant-scoped pending learning proposal drafts and records human review states without applying changes to knowledge, style rules, merchant config, model settings, or platform delivery.",
    tags: ["Proposal Drafts", "Proposal Reviews", "tenant_id"],
  },
  {
    name: "domain/learningProposalApplyRequest",
    description:
      "Creates tenant-scoped final-confirmation request records only from approved-for-later proposals with existing change previews, without executing application or writing effective targets.",
    tags: ["Final Confirmation", "Apply Requests", "tenant_id"],
  },
  {
    name: "domain/learningProposalConfirmationDecision",
    description:
      "Records tenant-scoped final confirmation, cancellation, or blocking decisions plus audit locks without executing application or writing effective targets.",
    tags: ["Audit Lock", "Decision", "tenant_id"],
  },
  {
    name: "domain/learningProposalEvidencePackage",
    description:
      "Aggregates tenant-scoped feedback, proposal, review, preview, request, decision, risk, and audit-lock evidence into read-only packages and timelines without writing effective targets.",
    tags: ["Evidence Package", "Timeline", "Read Model"],
  },
  {
    name: "domain/learningAcceptanceSnapshot",
    description:
      "Aggregates tenant-scoped evidence packages into read-only acceptance snapshots, delivery checklist items, summary counts, risk items, and handoff notes without writing effective targets or exports.",
    tags: ["Acceptance", "Delivery Check", "Read Model"],
  },
  {
    name: "domain/learningDeliveryReportPreview",
    description:
      "Builds tenant-scoped read-only delivery report drafts from acceptance snapshots with local deterministic redaction checks, without writing files or exposing delivery actions.",
    tags: ["Report Preview", "Redaction", "Read Model"],
  },
  {
    name: "domain/learningReportExportRequest",
    description:
      "Records tenant-scoped delivery report export requests and human approval gate states without generating files, downloads, platform sends, syncs, or effective learning changes.",
    tags: ["Export Request", "Approval Gate", "tenant_id"],
  },
  {
    name: "domain/learningReportExportPlan",
    description:
      "Builds tenant-scoped read-only export execution plans, candidate filenames, manifest previews, redaction summaries, and risk items without generating real report files.",
    tags: ["Export Plan", "Manifest Preview", "Read Model"],
  },
  {
    name: "domain/learningReportExportPlanConfirmation",
    description:
      "Records tenant-scoped export plan final confirmation, cancellation, or blocking decisions with execution locks while keeping every plan non-executable.",
    tags: ["Final Gate", "Execution Lock", "tenant_id"],
  },
  {
    name: "domain/learningReportExportAuditEvidencePackage",
    description:
      "Aggregates tenant-scoped report preview, export request, export plan, final gate, missing steps, risks, and pre-execution checklist items without generating files or enabling export.",
    tags: ["Audit Evidence", "Checklist", "Read Model"],
  },
  {
    name: "domain/learningReportExportExecutionPreflight",
    description:
      "Derives tenant-scoped export preflight status, checked steps, deterministic failure reasons, manual actions, and blocking risks from export audit evidence packages while keeping execution unavailable.",
    tags: ["Preflight", "Failure Reasons", "Read Model"],
  },
  {
    name: "domain/learningReportExportExecutionRequest",
    description:
      "Records tenant-scoped export execution request placeholders, requester reasons, second-authorization status, blocking reasons, and execution locks without creating jobs, queues, workers, files, or delivery actions.",
    tags: ["Request Placeholder", "Second Authorization", "Execution Lock"],
  },
  {
    name: "domain/learningReportExportExecutionAuthorization",
    description:
      "Records tenant-scoped second human authorization, rejection, blocking, or revocation decisions plus execution-lock audit while keeping every request non-executable.",
    tags: ["Authorization Gate", "Execution Lock", "tenant_id"],
  },
  {
    name: "domain/learningReportExportAuthorizationEvidenceSnapshot",
    description:
      "Aggregates tenant-scoped export preview, request, plan, confirmation, audit package, preflight, execution request, and second authorization into a final read-only acceptance snapshot without enabling execution.",
    tags: ["Final Snapshot", "Read Model", "tenant_id"],
  },
  {
    name: "domain/learningReportExportHandoffOverview",
    description:
      "Aggregates the tenant-scoped final authorization snapshot into merchant-visible handoff summary, internal notes, required manual actions, and risk summary without creating files, jobs, delivery, or effective changes.",
    tags: ["Handoff Overview", "Read Model", "tenant_id"],
  },
  {
    name: "domain/learningReportExportHandoffConfirmation",
    description:
      "Records tenant-scoped handoff overview confirmation, return, block, or cancellation gate decisions with delivery locks while keeping every handoff non-deliverable and non-executable.",
    tags: ["Confirmation Gate", "Delivery Lock", "tenant_id"],
  },
  {
    name: "domain/customerDeliveryMethodConfirmation",
    description:
      "Records tenant-scoped customer delivery method placeholders and pre-delivery review notes from handoff confirmations while keeping every customer-facing delivery action unavailable.",
    tags: ["Method Placeholder", "Pre-Delivery Review", "tenant_id"],
  },
  {
    name: "domain/customerDeliveryMethodEvidencePackage",
    description:
      "Builds tenant-scoped read-only customer delivery method evidence packages, missing-step lists, risk items, and pre-send checks while keeping send, delivery, and execution unavailable.",
    tags: ["Evidence Package", "Pre-Send Checks", "Read Model"],
  },
  {
    name: "domain/preSendReviewConfirmation",
    description:
      "Records tenant-scoped pre-send review confirmation, return, block, or cancellation gate decisions with non-sendable locks while keeping every customer-facing action unavailable.",
    tags: ["Pre-Send Gate", "Non-Sendable Lock", "tenant_id"],
  },
  {
    name: "domain/customerSendAuthorizationSnapshot",
    description:
      "Aggregates tenant-scoped pre-send evidence, customer send request, final authorization decision, locks, missing steps, risks, and final checks into a read-only non-sendable acceptance snapshot.",
    tags: ["Final Snapshot", "Read Model", "tenant_id"],
  },
  {
    name: "domain/customerSendHandoffOverview",
    description:
      "Aggregates the tenant-scoped final customer-send authorization snapshot into merchant-visible summary, internal handoff sections, follow-up actions, risk summary, and final readiness while keeping send, delivery, and execution unavailable.",
    tags: ["Handoff Overview", "Read Model", "tenant_id"],
  },
  {
    name: "domain/customerSendHandoffConfirmation",
    description:
      "Records tenant-scoped customer-send handoff confirmation, return, block, or cancellation gate decisions with handoff and send locks while keeping every customer-facing action unavailable.",
    tags: ["Confirmation Gate", "Send Lock", "tenant_id"],
  },
  {
    name: "domain/customerSendHandoffEvidencePackage",
    description:
      "Aggregates tenant-scoped customer-send authorization snapshot, handoff overview, handoff confirmation, missing steps, risks, locks, and final no-send checks into a read-only evidence package.",
    tags: ["Evidence Package", "No-Send Checklist", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionPreflight",
    description:
      "Derives tenant-scoped future customer-send execution preflight status, failure reasons, manual follow-up actions, risks, preflight checks, and send-lock summary from the Phase 2.39 final no-send evidence package.",
    tags: ["Execution Preflight", "Failure Reasons", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionRequest",
    description:
      "Records tenant-scoped future customer-send execution request placeholders, second human authorization requirements, risk acknowledgement, execution locks, send locks, and blocking reasons without enabling send, delivery, queues, files, or platform actions.",
    tags: ["Request Placeholder", "Second Authorization", "Send Lock"],
  },
  {
    name: "domain/customerSendExecutionAuthorizationDecision",
    description:
      "Records tenant-scoped customer-send execution second human authorization, rejection, blocking, or revocation decisions plus execution-lock and send-lock audit while keeping every request non-sendable and non-executable.",
    tags: ["Authorization Gate", "Execution Lock", "tenant_id"],
  },
  {
    name: "domain/customerSendExecutionFinalOverview",
    description:
      "Builds tenant-scoped customer-send execution final overview and internal handoff notes from the final read-only acceptance snapshot without enabling send, delivery, or execution.",
    tags: ["Final Overview", "Read Model", "tenant_id"],
  },
  {
    name: "domain/customerSendExecutionOverviewConfirmation",
    description:
      "Records tenant-scoped customer-send execution overview confirmation, return, block, or cancellation gate decisions with audit, execution, and send locks while keeping every overview non-executable.",
    tags: ["Confirmation Gate", "Execution Lock", "tenant_id"],
  },
  {
    name: "domain/customerSendExecutionOverviewConfirmationEvidencePackage",
    description:
      "Builds tenant-scoped read-only customer-send execution overview confirmation chain evidence packages and final non-executable checklists from Phase 2.43, 2.44, and 2.45 evidence without enabling send, delivery, or execution.",
    tags: ["Evidence Package", "Final Checklist", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewPreflight",
    description:
      "Builds tenant-scoped read-only customer-send execution final review preflight and failure reason views from the Phase 2.46 package without enabling send, delivery, execution, queues, downloads, platform calls, AI calls, or Hooks.",
    tags: ["Preflight", "Failure Reasons", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewRequest",
    description:
      "Records tenant-scoped customer-send execution final review request placeholders, return/block/cancel gate decisions, audit locks, execution locks, and send locks from the Phase 2.47 preflight without enabling send, delivery, execution, queues, downloads, platform calls, AI calls, or Hooks.",
    tags: ["Request Placeholder", "Authorization Gate", "tenant_id"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewAuthorizationDecision",
    description:
      "Records tenant-scoped customer-send execution final review authorization, rejection, blocking, or revocation decisions plus audit, execution, and send lock audit from the Phase 2.48 request without enabling send, delivery, execution, queues, downloads, platform calls, AI calls, or Hooks.",
    tags: ["Authorization Gate", "Execution Lock", "tenant_id"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewAuthorizationEvidencePackage",
    description:
      "Aggregates tenant-scoped Phase 2.47 final review preflight, Phase 2.48 request, and Phase 2.49 authorization evidence into a final read-only acceptance snapshot without enabling send, delivery, execution, queues, downloads, platform calls, AI calls, or Hooks.",
    tags: ["Evidence Package", "Final Acceptance", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewOverview",
    description:
      "Builds tenant-scoped customer-send execution final review overview and internal handoff notes from the Phase 2.50 final acceptance snapshot without enabling send, delivery, execution, queues, downloads, platform calls, AI calls, or Hooks.",
    tags: ["Final Review Overview", "Handoff Notes", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewOverviewConfirmation",
    description:
      "Records tenant-scoped final review overview confirmation, return, block, or cancellation gate decisions with audit, execution, and send locks while keeping every overview non-executable.",
    tags: ["Confirmation Gate", "Execution Lock", "tenant_id"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewOverviewConfirmationEvidencePackage",
    description:
      "Aggregates tenant-scoped final review overview confirmation chain evidence and final non-executable checklists from Phase 2.50, 2.51, and 2.52 sources without enabling send, delivery, or execution.",
    tags: ["Evidence Package", "Final Checklist", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewOverviewConfirmationPreflight",
    description:
      "Builds tenant-scoped final review overview-confirmation preflight and failure reason views from the Phase 2.53 package while keeping customer send, delivery, and execution unavailable.",
    tags: ["Preflight", "Failure Reasons", "Read Model"],
  },
  {
    name: "domain/customerSendExecutionFinalReviewOverviewConfirmationRequest",
    description:
      "Records tenant-scoped final review overview-confirmation request placeholders, return/block/cancel gate decisions, audit locks, execution locks, and send locks from the Phase 2.54 preflight without enabling send, delivery, execution, queues, platform calls, AI calls, or Hooks.",
    tags: ["Request Placeholder", "Authorization Gate", "tenant_id"],
  },
  {
    name: "domain/speechStyle",
    description:
      "Reads and manages tenant-scoped speech samples and merchant tone profiles as style references only, summarizes deterministic style features, and builds Phase 6.4 style application context for local Mock AI draft wording while keeping explicit no-fact-source, no-training, no-vector, no-model, no-Hooks, and no-send boundary flags.",
    tags: ["Speech Samples", "Tone Profile", "Style Summary", "Phase 6.4"],
  },
  {
    name: "domain/styleRevisionInsights",
    description:
      "Builds tenant-scoped human revision style insights and read-only learning candidates from review_decisions only, with traceable evidence and explicit no-fact-source, no-training, no-vector, no-model, no-Hooks, no-send, and no-speech-sample-apply boundary flags.",
    tags: ["Review Decisions", "Revision Insights", "Phase 6.3"],
  },
  {
    name: "domain/knowledge",
    description:
      "Creates, edits, reads, and displays tenant-scoped knowledge items with FAQ question-answer structure, category, source, status, and AI available-basis read models while keeping retrieval deterministic and local without embeddings or a vector database.",
    tags: ["Knowledge Base", "Mock Retrieval", "Phase 4.2"],
  },
  {
    name: "domain/replyDraft",
    description:
      "Creates and updates tenant-scoped reply drafts plus approval status without converting them to platform messages.",
    tags: ["Draft", "Approval", "Audit"],
  },
  {
    name: "adapters",
    description:
      "Defines ChannelAdapter responsibilities and WeCom mock inbound message conversion without AI logic.",
    tags: ["WeCom Mock", "ChannelAdapter"],
  },
  {
    name: "harness",
    description:
      "Reserved AI reply pipeline boundary. Customer messages must not directly produce final replies.",
    tags: ["Pipeline", "Audit"],
  },
  {
    name: "hooks",
    description:
      "Reserved pre-send safety boundary for risk, evidence, and forbidden-promise checks.",
    tags: ["Safety", "Review"],
  },
  {
    name: "billing",
    description:
      "Reserved usage and billing boundary. Phase 1 keeps only mock usage summaries.",
    tags: ["Usage", "Plans"],
  },
];

export const harnessStages = [
  "Channel adapter",
  "Tenant identification",
  "Conversation identification",
  "Risk classification",
  "Knowledge retrieval",
  "Hooks checks",
  "Human review",
  "Audit logging",
  "Feedback learning",
];

export const guardrails = [
  {
    level: "warn",
    title: "No personal WeChat automation",
    description:
      "The first product path is official enterprise-channel capability only.",
  },
  {
    level: "danger",
    title: "No fully automatic AI replies",
    description:
      "AI may later generate suggestions, but default delivery requires human confirmation.",
  },
  {
    level: "warn",
    title: "No live WeCom integration yet",
    description:
      "This phase only uses mock WeCom inbound events, mock manual reply writes, manual drafts, and mock AI suggestion drafts.",
  },
  {
    level: "warn",
    title: "No hard-coded model provider",
    description:
      "Future model calls must go through a ModelProvider boundary, not scattered SDK calls.",
  },
  {
    level: "warn",
    title: "No direct vector-store coupling",
    description:
      "Future retrieval and learning data must go through VectorStoreProvider and remain tenant-scoped.",
  },
];
