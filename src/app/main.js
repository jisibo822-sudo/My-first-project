import {
  guardrails,
  harnessStages,
  moduleBoundaries,
  phaseStatus,
} from "../domain/boundaries.js";
import {
  confirmAiDraftManualMockSend,
} from "../domain/aiDraftManualSend.js";
import { createMockAiSuggestionDraft } from "../domain/aiSuggestion.js";
import {
  readAutomaticReplyPreflightForDraft,
  readTenantLowRiskIntentAllowlists,
} from "../domain/autoReplyPreflight.js";
import {
  autoReplySwitchRequestActions,
  createAutoReplySwitchRequest,
  readTenantAutoReplySwitchPolicy,
} from "../domain/autoReplySwitchPolicy.js";
import {
  readTenantMerchantAiConfig,
  updateTenantMerchantAiConfig,
} from "../domain/tenantConfig.js";
import { readTenantStyleReferenceBoundary } from "../domain/speechStyle.js";
import {
  createKnowledgeItem,
  knowledgeItemCategories,
  knowledgeItemStatuses,
  readTenantAiAvailableContext,
  readTenantKnowledgeBase,
} from "../domain/knowledge.js";
import {
  readTenantFeedbackQualitySummary,
  readTenantFeedbackSamples,
} from "../domain/feedbackAnalysis.js";
import { readTenantStyleRevisionInsights } from "../domain/styleRevisionInsights.js";
import {
  generatePendingLearningProposalDrafts,
  learningProposalReviewDecisions,
  readTenantLearningProposalReviews,
  readTenantLearningProposalDrafts,
  recordLearningProposalReviewDecision,
} from "../domain/learningProposal.js";
import {
  generateLearningProposalChangePreviews,
  readTenantLearningProposalChangePreviews,
} from "../domain/learningProposalChangePreview.js";
import {
  createLearningProposalApplyRequests,
  readTenantLearningProposalApplyRequests,
} from "../domain/learningProposalApplyRequest.js";
import {
  readTenantLearningDeliveryReportPreview,
} from "../domain/learningDeliveryReportPreview.js";
import {
  createReportExportRequest,
  readTenantReportExportRequests,
  recordReportExportApprovalDecision,
  reportExportApprovalDecisions,
  reportExportRequestFormats,
  reportExportRequestStatuses,
} from "../domain/learningReportExportRequest.js";
import {
  readTenantReportExportPlans,
  reportExportPlanStatuses,
} from "../domain/learningReportExportPlan.js";
import {
  readTenantReportExportPlanConfirmations,
  recordReportExportPlanConfirmation,
  reportExportPlanConfirmationDecisions,
} from "../domain/learningReportExportPlanConfirmation.js";
import {
  readTenantReportExportAuditEvidencePackages,
} from "../domain/learningReportExportAuditEvidencePackage.js";
import {
  readTenantReportExportExecutionPreflights,
} from "../domain/learningReportExportExecutionPreflight.js";
import {
  createReportExportExecutionRequest,
  readTenantReportExportExecutionRequests,
  reportExportExecutionRequestStatuses,
} from "../domain/learningReportExportExecutionRequest.js";
import {
  readTenantReportExportExecutionAuthorizations,
  recordReportExportExecutionAuthorizationDecision,
  reportExportExecutionAuthorizationDecisions,
} from "../domain/learningReportExportExecutionAuthorization.js";
import {
  readTenantReportExportAuthorizationEvidenceSnapshot,
} from "../domain/learningReportExportAuthorizationEvidenceSnapshot.js";
import {
  readTenantReportExportHandoffOverview,
} from "../domain/learningReportExportHandoffOverview.js";
import {
  readTenantReportExportHandoffConfirmations,
  recordReportExportHandoffConfirmation,
  reportExportHandoffConfirmationDecisions,
} from "../domain/learningReportExportHandoffConfirmation.js";
import {
  customerDeliveryMethodStatuses,
  customerDeliveryMethodTypes,
  readTenantCustomerDeliveryMethodConfirmations,
  recordCustomerDeliveryMethodConfirmation,
} from "../domain/customerDeliveryMethodConfirmation.js";
import {
  readTenantCustomerDeliveryMethodEvidencePackages,
} from "../domain/customerDeliveryMethodEvidencePackage.js";
import {
  preSendReviewConfirmationDecisions,
  readTenantPreSendReviewConfirmations,
  recordPreSendReviewConfirmation,
} from "../domain/preSendReviewConfirmation.js";
import {
  readTenantPreSendReviewEvidencePackages,
} from "../domain/preSendReviewEvidencePackage.js";
import {
  createCustomerSendRequest,
  readTenantCustomerSendRequests,
} from "../domain/customerSendRequest.js";
import {
  customerSendAuthorizationDecisions,
  readTenantCustomerSendAuthorizationDecisions,
  recordCustomerSendAuthorizationDecision,
} from "../domain/customerSendAuthorizationDecision.js";
import {
  readTenantCustomerSendAuthorizationSnapshots,
} from "../domain/customerSendAuthorizationSnapshot.js";
import {
  readTenantCustomerSendHandoffOverview,
} from "../domain/customerSendHandoffOverview.js";
import {
  customerSendHandoffConfirmationDecisions,
  readTenantCustomerSendHandoffConfirmations,
  recordCustomerSendHandoffConfirmation,
} from "../domain/customerSendHandoffConfirmation.js";
import {
  readTenantCustomerSendHandoffEvidencePackages,
} from "../domain/customerSendHandoffEvidencePackage.js";
import {
  readTenantCustomerSendExecutionPreflights,
} from "../domain/customerSendExecutionPreflight.js";
import {
  createCustomerSendExecutionRequest,
  readTenantCustomerSendExecutionRequests,
} from "../domain/customerSendExecutionRequest.js";
import {
  customerSendExecutionAuthorizationDecisions,
  readTenantCustomerSendExecutionAuthorizationDecisions,
  recordCustomerSendExecutionAuthorizationDecision,
} from "../domain/customerSendExecutionAuthorizationDecision.js";
import {
  readTenantCustomerSendExecutionAuthorizationEvidencePackages,
} from "../domain/customerSendExecutionAuthorizationEvidencePackage.js";
import {
  readTenantCustomerSendExecutionFinalOverview,
} from "../domain/customerSendExecutionFinalOverview.js";
import {
  customerSendExecutionOverviewConfirmationDecisions,
  readTenantCustomerSendExecutionOverviewConfirmations,
  recordCustomerSendExecutionOverviewConfirmation,
} from "../domain/customerSendExecutionOverviewConfirmation.js";
import {
  readTenantCustomerSendExecutionOverviewConfirmationEvidencePackages,
} from "../domain/customerSendExecutionOverviewConfirmationEvidencePackage.js";
import {
  readTenantCustomerSendExecutionFinalReviewPreflights,
} from "../domain/customerSendExecutionFinalReviewPreflight.js";
import {
  customerSendExecutionFinalReviewRequestDecisions,
  readTenantCustomerSendExecutionFinalReviewRequests,
  recordCustomerSendExecutionFinalReviewRequest,
} from "../domain/customerSendExecutionFinalReviewRequest.js";
import {
  customerSendExecutionFinalReviewAuthorizationDecisions,
  readTenantCustomerSendExecutionFinalReviewAuthorizationDecisions,
  recordCustomerSendExecutionFinalReviewAuthorizationDecision,
} from "../domain/customerSendExecutionFinalReviewAuthorizationDecision.js";
import {
  readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages,
} from "../domain/customerSendExecutionFinalReviewAuthorizationEvidencePackage.js";
import {
  readTenantCustomerSendExecutionFinalReviewOverview,
} from "../domain/customerSendExecutionFinalReviewOverview.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationDecisions,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmations,
  recordCustomerSendExecutionFinalReviewOverviewConfirmation,
} from "../domain/customerSendExecutionFinalReviewOverviewConfirmation.js";
import {
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationEvidencePackages,
} from "../domain/customerSendExecutionFinalReviewOverviewConfirmationEvidencePackage.js";
import {
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationPreflights,
} from "../domain/customerSendExecutionFinalReviewOverviewConfirmationPreflight.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationRequests,
  recordCustomerSendExecutionFinalReviewOverviewConfirmationRequest,
} from "../domain/customerSendExecutionFinalReviewOverviewConfirmationRequest.js";
import {
  confirmationDecisionTypes,
  readTenantLearningProposalConfirmationDecisions,
  recordLearningProposalConfirmationDecision,
} from "../domain/learningProposalConfirmationDecision.js";
import { readTenantLearningAcceptanceSnapshot } from "../domain/learningAcceptanceSnapshot.js";
import { readTenantLearningEvidencePackages } from "../domain/learningProposalEvidencePackage.js";
import { runMockReplySafetyCheck } from "../domain/replySafety.js";
import {
  recordReplyDraftReviewDecision,
  reviewDecisionTypes,
} from "../domain/reviewDecision.js";
import {
  authorizeProtectedOperation,
  canPerformProtectedOperation,
  createLoginSession,
  permissions,
} from "../domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readProtectedWorkbenchSummary,
  readTenantReviewDecisions,
  readTenantReplyDrafts,
  readWorkbenchConversationDetail,
  readWorkbenchConversationList,
} from "../domain/mockDataStore.js";
import { createMockManualReply } from "../domain/manualReply.js";
import {
  changeManualReplyDraftApprovalStatus,
  createManualReplyDraft,
  replyDraftApprovalStatuses,
  submitManualReplyDraftForApproval,
} from "../domain/replyDraft.js";

const app = document.querySelector("#app");

if (!app) {
  throw new Error("App root #app was not found.");
}

const findById = (records, id) => records.find((record) => record.id === id);
const attemptDemoGate = (operation) => {
  try {
    return operation();
  } catch {
    return null;
  }
};

const store = createMockDataStore();
const demoTenant = findById(store.tenants, "tenant_alpha");
const demoUser = findById(store.users, "user_alpha_admin");
const demoAdminRole = findById(store.roles, "role_alpha_admin");
const audit = (event) => appendAuditEvent(store, event);

const demoSession = createLoginSession({
  tenant: demoTenant,
  user: demoUser,
  roles: [demoAdminRole],
  session_id: "session_alpha_admin",
  audit,
});

const canInviteStaff = canPerformProtectedOperation({
  context: demoSession,
  permission: permissions.MANAGE_USERS,
  resourceType: "users",
  record: demoUser,
});

const canReadUsage = canPerformProtectedOperation({
  context: demoSession,
  permission: permissions.READ_USAGE,
  resourceType: "usage_records",
});

const canUpdateMerchantAiConfig = canPerformProtectedOperation({
  context: demoSession,
  permission: permissions.WRITE_TENANT_CONFIGS,
  resourceType: "tenant_configs",
});

authorizeProtectedOperation({
  context: demoSession,
  permission: permissions.MANAGE_USERS,
  action: "users.invite.preview",
  resourceType: "users",
  resourceId: demoUser.id,
  record: demoUser,
  audit,
});

updateTenantMerchantAiConfig({
  context: demoSession,
  store,
  patch: {
    shop_name: "Alpha Local Service",
    industry: "local_service",
    category: "booking_and_after_sales",
    business_hours: "09:00-18:30",
    address: "88 Demo Road",
    service_scope: "booking consultation, schedule confirmation, and after-sales triage",
    tone_style: "warm, concise, careful, and staff-confirmed",
    forbidden_promises: [
      "Do not promise refunds without staff confirmation.",
      "Do not promise exact availability before staff confirmation.",
      "Do not quote unconfirmed discounts.",
      "Do not ask for account passwords, verification codes, tokens, or other sensitive credentials.",
      "Do not guide customers to off-platform private transfers or bypass platform payment.",
      "Do not provide legal, medical, financial, or unlicensed professional advice.",
    ],
    attention_notes: [
      "Mention the merchant name only from the current tenant configuration.",
      "Ask staff to confirm order or schedule details before promising a result.",
    ],
    auto_reply_enabled: true,
  },
  updatedAt: "2026-01-01T10:20:00.000Z",
  audit,
});

createKnowledgeItem({
  context: demoSession,
  store,
  category: knowledgeItemCategories.SERVICE_ITEM,
  serviceName: "After-sales record triage",
  serviceAliases: ["after-sales check", "service record review"],
  keywords: ["after_sales", "service", "record"],
  serviceDescription:
    "Staff can review the service record and explain the next after-sales handling step after verification.",
  applicableScope:
    "Current tenant customers with an existing order or service record that staff can verify.",
  durationOrProcess:
    "Collect the customer issue, verify the service record, then confirm the next manual handling step.",
  sourceTitle: "Service item catalog",
  status: knowledgeItemStatuses.ACTIVE,
  updatedAt: "2026-01-01T10:25:00.000Z",
  audit,
});

createKnowledgeItem({
  context: demoSession,
  store,
  category: knowledgeItemCategories.PRICING,
  priceItemName: "Standard service package",
  priceAliases: ["standard package price", "basic package fee"],
  keywords: ["price", "fee", "package"],
  priceAmountText: "Merchant configured reference: from 199 yuan.",
  priceScope:
    "Applies only after staff confirms service scope for current-tenant customers.",
  includedItems: ["standard service explanation", "staff confirmation"],
  excludedItems: ["discounts", "extra service items"],
  priceNote:
    "Pricing is merchant-provided explanation only; staff must confirm before quoting.",
  sourceTitle: "Pricing notes",
  status: knowledgeItemStatuses.ACTIVE,
  updatedAt: "2026-01-01T10:27:00.000Z",
  audit,
});

const demoManualReply = createMockManualReply({
  context: demoSession,
  store,
  conversationId: "conversation_alpha_booking",
  content: "I can help confirm the booking time for you.",
  sentAt: "2026-01-01T10:35:00.000Z",
  audit,
});
const demoPendingDraft = createManualReplyDraft({
  context: demoSession,
  store,
  conversationId: "conversation_alpha_after_sales",
  content: "I will check the after-sales record first and then confirm the next step.",
  createdAt: "2026-01-01T10:40:00.000Z",
  audit,
});

submitManualReplyDraftForApproval({
  context: demoSession,
  store,
  draftId: demoPendingDraft.draft.id,
  submittedAt: "2026-01-01T10:41:00.000Z",
  audit,
});

const demoApprovedDraft = createManualReplyDraft({
  context: demoSession,
  store,
  conversationId: "conversation_alpha_booking",
  content: "Your booking request is approved as a manual draft, but it is not sent yet.",
  createdAt: "2026-01-01T10:55:00.000Z",
  audit,
});

changeManualReplyDraftApprovalStatus({
  context: demoSession,
  store,
  draftId: demoApprovedDraft.draft.id,
  approvalStatus: replyDraftApprovalStatuses.APPROVED,
  updatedAt: "2026-01-01T10:56:00.000Z",
  audit,
});

const demoMockAiSuggestion = createMockAiSuggestionDraft({
  context: demoSession,
  store,
  conversationId: "conversation_alpha_after_sales",
  createdAt: "2026-01-01T11:00:00.000Z",
  audit,
});

const demoMockAiSafety = runMockReplySafetyCheck({
  context: demoSession,
  store,
  draftId: demoMockAiSuggestion.draft.id,
  checkedAt: "2026-01-01T11:01:00.000Z",
  audit,
});

const demoEditedReviewDecision = recordReplyDraftReviewDecision({
  context: demoSession,
  store,
  draftId: demoMockAiSuggestion.draft.id,
  decision: reviewDecisionTypes.EDIT,
  comment:
    "Staff adjusted the suggested wording. This is review feedback only and is not sent.",
  editedContent:
    "Thanks for reaching out. I will check the after-sales record first and then confirm the next step with you.",
  createdAt: "2026-01-01T11:02:00.000Z",
  audit,
});

const demoSecondEditedReviewDecision = recordReplyDraftReviewDecision({
  context: demoSession,
  store,
  draftId: demoMockAiSuggestion.draft.id,
  decision: reviewDecisionTypes.EDIT,
  comment:
    "Staff made another wording adjustment. This remains a feedback sample only.",
  editedContent:
    "I will first verify the after-sales record, then carefully confirm the next step with you.",
  createdAt: "2026-01-01T11:02:30.000Z",
  audit,
});

const demoAiDraftManualSend = confirmAiDraftManualMockSend({
  context: demoSession,
  store,
  draftId: demoMockAiSuggestion.draft.id,
  finalContent:
    "I will first verify the after-sales record, then carefully confirm the next step with you.",
  sentAt: "2026-01-01T11:03:00.000Z",
  audit,
});

const demoBlockedDraft = createManualReplyDraft({
  context: demoSession,
  store,
  conversationId: "conversation_alpha_booking",
  content:
    "We will refund and compensate you now, please send your password and verification code, then pay by private transfer outside the platform.",
  createdAt: "2026-01-01T10:57:00.000Z",
  audit,
});

const demoBlockedSafety = runMockReplySafetyCheck({
  context: demoSession,
  store,
  draftId: demoBlockedDraft.draft.id,
  checkedAt: "2026-01-01T10:58:00.000Z",
  audit,
});

const demoLowRiskPreflightDraft = createManualReplyDraft({
  context: demoSession,
  store,
  conversationId: "conversation_alpha_booking",
  content:
    "We received your booking request. Staff will confirm the available time before making a promise.",
  createdAt: "2026-01-01T11:04:30.000Z",
  audit,
});

demoLowRiskPreflightDraft.draft.candidate_intent = "booking";
demoLowRiskPreflightDraft.draft.context_sources = [
  {
    source_id: "knowledge_alpha_booking_slots",
    knowledge_item_id: "knowledge_alpha_booking_slots",
    category: "faq",
    knowledge_category: "faq",
    title: "Booking slot confirmation",
    source_title: "Booking FAQ",
    status: "active",
  },
];

const demoLowRiskPreflightSafety = runMockReplySafetyCheck({
  context: demoSession,
  store,
  draftId: demoLowRiskPreflightDraft.draft.id,
  checkedAt: "2026-01-01T11:04:40.000Z",
  audit,
});

const demoLowRiskIntentAllowlists = readTenantLowRiskIntentAllowlists({
  context: demoSession,
  store,
  audit,
});

const demoLowRiskAutoReplyPreflight = readAutomaticReplyPreflightForDraft({
  context: demoSession,
  store,
  draftId: demoLowRiskPreflightDraft.draft.id,
  checkedAt: "2026-01-01T11:04:50.000Z",
  audit,
});

const demoBlockedAutoReplyPreflight = readAutomaticReplyPreflightForDraft({
  context: demoSession,
  store,
  draftId: demoBlockedDraft.draft.id,
  checkedAt: "2026-01-01T11:04:55.000Z",
  audit,
});

const demoAutoReplySwitchRequest = createAutoReplySwitchRequest({
  context: demoSession,
  store,
  requestedAction: autoReplySwitchRequestActions.REQUEST_ENABLE,
  reason:
    "Merchant admin asks to prepare low-risk auto replies for review, but Phase 7.2 keeps effective sending disabled.",
  draftId: demoLowRiskPreflightDraft.draft.id,
  riskAcknowledged: true,
  createdAt: "2026-01-01T11:04:58.000Z",
  audit,
});

const demoAutoReplySwitchPolicy = readTenantAutoReplySwitchPolicy({
  context: demoSession,
  store,
  draftId: demoLowRiskPreflightDraft.draft.id,
  audit,
});

const demoRejectedReviewDecision = recordReplyDraftReviewDecision({
  context: demoSession,
  store,
  draftId: demoBlockedDraft.draft.id,
  decision: reviewDecisionTypes.REJECT,
  comment: "Rejected because high-risk wording needs manual verification first.",
  createdAt: "2026-01-01T10:59:00.000Z",
  audit,
});

const demoAcceptedReviewDecision = recordReplyDraftReviewDecision({
  context: demoSession,
  store,
  draftId: demoApprovedDraft.draft.id,
  decision: reviewDecisionTypes.ACCEPT,
  comment: "Accepted as a draft artifact, not delivered to WeCom.",
  createdAt: "2026-01-01T11:03:00.000Z",
  audit,
});

const demoRewriteReviewDecision = recordReplyDraftReviewDecision({
  context: demoSession,
  store,
  draftId: demoPendingDraft.draft.id,
  decision: reviewDecisionTypes.REQUEST_REWRITE,
  comment:
    "Rewrite requested as feedback only. No real model rewrite is triggered; Phase 2.21 can only aggregate feedback, proposals, previews, final-confirmation requests, audit locks, acceptance snapshots, report previews, report export approval gates, and export plan previews without applying them.",
  createdAt: "2026-01-01T11:04:00.000Z",
  audit,
});

const demoLearningProposalGeneration = generatePendingLearningProposalDrafts({
  context: demoSession,
  store,
  createdAt: "2026-01-01T11:05:00.000Z",
  audit,
});

const [demoStyleProposal, demoKnowledgeProposal] =
  demoLearningProposalGeneration.proposals;

const demoNeedsEvidenceProposalReview = demoStyleProposal
  ? recordLearningProposalReviewDecision({
      context: demoSession,
      store,
      learningProposalId: demoStyleProposal.id,
      decision: learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE,
      comment:
        "Needs more staff samples before any future manual application can be considered.",
      createdAt: "2026-01-01T11:06:00.000Z",
      audit,
    })
  : null;

const demoRejectedProposalReview = demoKnowledgeProposal
  ? recordLearningProposalReviewDecision({
      context: demoSession,
      store,
      learningProposalId: demoKnowledgeProposal.id,
      decision: learningProposalReviewDecisions.REJECT,
      comment:
        "Rejected as insufficient evidence. The original proposal remains recorded for audit.",
      createdAt: "2026-01-01T11:07:00.000Z",
      audit,
    })
  : null;

const demoApprovedProposalReview = demoStyleProposal
  ? recordLearningProposalReviewDecision({
      context: demoSession,
      store,
      learningProposalId: demoStyleProposal.id,
      decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
      comment:
        "Approved for a later manual application phase only. It is not applied and can only generate a preview now.",
      createdAt: "2026-01-01T11:08:00.000Z",
      audit,
    })
  : null;

const demoChangePreviewGeneration = generateLearningProposalChangePreviews({
  context: demoSession,
  store,
  createdAt: "2026-01-01T11:09:00.000Z",
  audit,
});

const demoApplyRequestGeneration = createLearningProposalApplyRequests({
  context: demoSession,
  store,
  createdAt: "2026-01-01T11:10:00.000Z",
  audit,
});

const demoConfirmationDecision = demoApplyRequestGeneration.requests[0]
  ? recordLearningProposalConfirmationDecision({
      context: demoSession,
      store,
      applyRequestId: demoApplyRequestGeneration.requests[0].id,
      decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
      decisionReason:
        "Demo admin confirmed this gate only for future execution review; no effective write is allowed in Phase 2.21.",
      riskAcknowledged: true,
      createdAt: "2026-01-01T11:11:00.000Z",
      audit,
    })
  : null;

const workbenchSummary = readProtectedWorkbenchSummary({
  context: demoSession,
  store,
  audit,
});
const draftRows = readTenantReplyDrafts({
  context: demoSession,
  store,
  audit,
});
const reviewDecisionRows = readTenantReviewDecisions({
  context: demoSession,
  store,
  audit,
});
const feedbackQualitySummary = readTenantFeedbackQualitySummary({
  context: demoSession,
  store,
  audit,
});
const feedbackSampleRows = readTenantFeedbackSamples({
  context: demoSession,
  store,
  audit,
});
const styleRevisionLearningBoundary = readTenantStyleRevisionInsights({
  context: demoSession,
  store,
  audit,
});
const learningProposalRows = readTenantLearningProposalDrafts({
  context: demoSession,
  store,
  audit,
});
const learningProposalReviewRows = readTenantLearningProposalReviews({
  context: demoSession,
  store,
  audit,
});
const learningProposalChangePreviewRows =
  readTenantLearningProposalChangePreviews({
    context: demoSession,
    store,
    audit,
  });
const learningProposalApplyRequestRows =
  readTenantLearningProposalApplyRequests({
    context: demoSession,
    store,
    audit,
  });
const learningProposalConfirmationDecisionRows =
  readTenantLearningProposalConfirmationDecisions({
    context: demoSession,
    store,
    audit,
  });
const learningEvidencePackageRows = readTenantLearningEvidencePackages({
  context: demoSession,
  store,
  generatedAt: "2026-01-01T11:12:00.000Z",
  audit,
});
const learningAcceptanceSnapshot = readTenantLearningAcceptanceSnapshot({
  context: demoSession,
  store,
  generatedAt: "2026-01-01T11:13:00.000Z",
  audit,
});
const learningDeliveryReportPreview = readTenantLearningDeliveryReportPreview({
  context: demoSession,
  store,
  generatedAt: "2026-01-01T11:14:00.000Z",
  audit,
});
const demoReportExportRequest = createReportExportRequest({
  context: demoSession,
  store,
  deliveryReportPreviewId:
    learningDeliveryReportPreview.delivery_report_preview_id,
  requestedFormat: reportExportRequestFormats.PDF_CANDIDATE,
  requestReason:
    "Internal handoff wants a future PDF candidate after human approval; no file is generated in Phase 2.21.",
  createdAt: "2026-01-01T11:15:00.000Z",
  audit,
});
const canApproveDemoReportExport =
  demoReportExportRequest.request.request_status ===
    reportExportRequestStatuses.PENDING_APPROVAL &&
  demoReportExportRequest.request.risk_summary.required === false;
const demoReportExportApproval = canApproveDemoReportExport
  ? recordReportExportApprovalDecision({
      context: demoSession,
      store,
      reportExportRequestId: demoReportExportRequest.request.id,
      decision: reportExportApprovalDecisions.APPROVE,
      approvalReason:
        "Approved only for a later export phase after risk acknowledgement; this still does not create or send a report.",
      riskAcknowledged: true,
      decidedAt: "2026-01-01T11:16:00.000Z",
      audit,
    })
  : {
      tenant_id: demoSession.tenant_id,
      request: demoReportExportRequest.request,
      approval_gate_only: true,
    };
const reportExportRequestRows = readTenantReportExportRequests({
  context: demoSession,
  store,
  audit,
});
const reportExportPlanRows = readTenantReportExportPlans({
  context: demoSession,
  store,
  generatedAt: "2026-01-01T11:17:00.000Z",
  audit,
});
const demoReportExportPlan = reportExportPlanRows.plans[0];
const canConfirmDemoReportExportPlan =
  demoReportExportPlan?.plan_status === reportExportPlanStatuses.PLAN_READY;
const demoReportExportPlanConfirmation = canConfirmDemoReportExportPlan
  ? recordReportExportPlanConfirmation({
      context: demoSession,
      store,
      exportPlanId: demoReportExportPlan.export_plan_id,
      decision:
        reportExportPlanConfirmationDecisions.CONFIRM_FOR_LATER_GENERATION,
      decisionReason:
        "Demo admin confirmed the export plan gate only for future recheck; this does not create a PDF, Word, Excel, HTML, download, send, sync, or apply action.",
      riskAcknowledged: true,
      createdAt: "2026-01-01T11:18:00.000Z",
      planGeneratedAt: "2026-01-01T11:17:00.000Z",
      audit,
    })
  : null;
const reportExportPlanConfirmationRows =
  readTenantReportExportPlanConfirmations({
    context: demoSession,
    store,
    planGeneratedAt: "2026-01-01T11:17:00.000Z",
    audit,
  });
const reportExportAuditEvidencePackageRows =
  readTenantReportExportAuditEvidencePackages({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:19:00.000Z",
    audit,
  });
const reportExportExecutionPreflightRows =
  readTenantReportExportExecutionPreflights({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:20:00.000Z",
    audit,
  });
const demoReportExportExecutionRequest =
  reportExportExecutionPreflightRows.preflights[0]
    ? createReportExportExecutionRequest({
        context: demoSession,
        store,
        exportExecutionPreflightId:
          reportExportExecutionPreflightRows.preflights[0]
            .export_execution_preflight_id,
        requestReason:
          "Demo admin records an execution request placeholder only; second human authorization is required before any future real export review.",
        secondAuthorizationRequired: true,
        createdAt: "2026-01-01T11:21:00.000Z",
        preflightCreatedAt: "2026-01-01T11:20:00.000Z",
        audit,
      })
    : null;
const reportExportExecutionRequestRows =
  readTenantReportExportExecutionRequests({
    context: demoSession,
    store,
    preflightCreatedAt: "2026-01-01T11:20:00.000Z",
    audit,
  });
const canAuthorizeDemoReportExportExecution =
  demoReportExportExecutionRequest?.request.request_status ===
    reportExportExecutionRequestStatuses.REQUESTED_FOR_FUTURE_EXECUTION &&
  (demoReportExportExecutionRequest.request.blocking_reasons ?? []).length === 0;
const demoReportExportExecutionAuthorization =
  canAuthorizeDemoReportExportExecution
  ? recordReportExportExecutionAuthorizationDecision({
      context: demoSession,
      store,
      exportExecutionRequestId:
        demoReportExportExecutionRequest.request.export_execution_request_id,
      authorizationDecision:
        reportExportExecutionAuthorizationDecisions
          .AUTHORIZE_FOR_FUTURE_EXECUTION,
      authorizationReason:
        "Demo second human authorization is recorded for audit only; it does not create a task, queue, job id, file, download, send, sync, or apply action.",
      riskAcknowledged: true,
      createdAt: "2026-01-01T11:22:00.000Z",
      preflightCreatedAt: "2026-01-01T11:20:00.000Z",
      audit,
    })
  : null;
const reportExportExecutionAuthorizationRows =
  readTenantReportExportExecutionAuthorizations({
    context: demoSession,
    store,
    preflightCreatedAt: "2026-01-01T11:20:00.000Z",
    audit,
  });
const reportExportAuthorizationEvidenceSnapshot =
  readTenantReportExportAuthorizationEvidenceSnapshot({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:23:00.000Z",
    audit,
  });
const reportExportHandoffOverview = readTenantReportExportHandoffOverview({
  context: demoSession,
  store,
  createdAt: "2026-01-01T11:24:00.000Z",
  audit,
});
const demoReportExportHandoffConfirmation = attemptDemoGate(() =>
  recordReportExportHandoffConfirmation({
    context: demoSession,
    store,
    exportHandoffOverviewId:
      reportExportHandoffOverview.overview.export_handoff_overview_id,
    confirmationDecision:
      reportExportHandoffConfirmationDecisions
        .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
    confirmationReason:
      "Demo admin confirms the handoff overview only for future delivery review; this does not generate files, create tasks, or send anything to customers.",
    merchantSummaryAcknowledged: true,
    riskAcknowledged: true,
    createdAt: "2026-01-01T11:25:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  }),
);
const reportExportHandoffConfirmationRows =
  readTenantReportExportHandoffConfirmations({
    context: demoSession,
    store,
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerDeliveryMethodConfirmation =
  demoReportExportHandoffConfirmation
    ? attemptDemoGate(() =>
        recordCustomerDeliveryMethodConfirmation({
          context: demoSession,
          store,
          exportHandoffConfirmationId:
            demoReportExportHandoffConfirmation.confirmation
              .export_handoff_confirmation_id,
          deliveryMethodStatus:
            customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
          deliveryMethodType:
            customerDeliveryMethodTypes.MANUAL_REVIEW_REQUIRED,
          confirmationReason:
            "Demo admin records the customer delivery method placeholder only for future pre-delivery review; this does not create attachments, links, tasks, downloads, or customer messages.",
          customerContactReviewed: true,
          deliveryInstructionsReviewed: true,
          createdAt: "2026-01-01T11:26:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const customerDeliveryMethodConfirmationRows =
  readTenantCustomerDeliveryMethodConfirmations({
    context: demoSession,
    store,
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerDeliveryMethodEvidencePackageRows =
  readTenantCustomerDeliveryMethodEvidencePackages({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoPreSendReviewConfirmation =
  customerDeliveryMethodEvidencePackageRows.evidence_packages[0]
    ? attemptDemoGate(() =>
        recordPreSendReviewConfirmation({
          context: demoSession,
          store,
          customerDeliveryMethodEvidencePackageId:
            customerDeliveryMethodEvidencePackageRows.evidence_packages[0]
              .customer_delivery_method_evidence_package_id,
          decision:
            preSendReviewConfirmationDecisions
              .CONFIRM_FOR_FUTURE_PRESEND_REVIEW,
          reason:
            "Demo admin records a pre-send review gate only; this does not make the package sendable, deliverable, executable, downloadable, or synced.",
          riskAcknowledged: true,
          createdAt: "2026-01-01T11:28:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const preSendReviewConfirmationRows =
  readTenantPreSendReviewConfirmations({
    context: demoSession,
    store,
    packageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const preSendReviewEvidencePackageRows =
  readTenantPreSendReviewEvidencePackages({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:29:00.000Z",
    packageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendRequest =
  preSendReviewEvidencePackageRows.evidence_packages[0]
    ? attemptDemoGate(() =>
        createCustomerSendRequest({
          context: demoSession,
          store,
          preSendReviewEvidencePackageId:
            preSendReviewEvidencePackageRows.evidence_packages[0]
              .pre_send_review_evidence_package_id,
          requestReason:
            "Demo admin records a customer send request placeholder for final human authorization only; this does not send, deliver, download, sync, queue, create a platform request, or create a customer message.",
          recipientReviewed: true,
          messagePreviewReviewed: true,
          riskAcknowledged: true,
          createdAt: "2026-01-01T11:30:00.000Z",
          packageCreatedAt: "2026-01-01T11:29:00.000Z",
          customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const customerSendRequestRows =
  readTenantCustomerSendRequests({
    context: demoSession,
    store,
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendAuthorizationDecision = demoCustomerSendRequest
  ? attemptDemoGate(() =>
      recordCustomerSendAuthorizationDecision({
        context: demoSession,
        store,
        customerSendRequestId:
          demoCustomerSendRequest.request.customer_send_request_id,
        decision:
          customerSendAuthorizationDecisions
            .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND,
        decisionReason:
          "Demo admin records the final customer-send authorization decision and audit lock only; this does not send, deliver, download, sync, queue, create a platform request, or create a customer message.",
        riskAcknowledged: true,
        auditLockAcknowledged: true,
        sendLockAcknowledged: true,
        createdAt: "2026-01-01T11:31:00.000Z",
        packageCreatedAt: "2026-01-01T11:29:00.000Z",
        customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
        overviewCreatedAt: "2026-01-01T11:24:00.000Z",
        audit,
      }),
    )
  : null;
const customerSendAuthorizationDecisionRows =
  readTenantCustomerSendAuthorizationDecisions({
    context: demoSession,
    store,
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendAuthorizationSnapshotRows =
  readTenantCustomerSendAuthorizationSnapshots({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendHandoffOverviewRows = readTenantCustomerSendHandoffOverview({
  context: demoSession,
  store,
  createdAt: "2026-01-01T11:33:00.000Z",
  snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
  packageCreatedAt: "2026-01-01T11:29:00.000Z",
  customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
  overviewCreatedAt: "2026-01-01T11:24:00.000Z",
  audit,
});
const demoCustomerSendHandoffConfirmation = attemptDemoGate(() =>
  recordCustomerSendHandoffConfirmation({
    context: demoSession,
    store,
    customerSendHandoffOverviewId:
      customerSendHandoffOverviewRows.overview
        .customer_send_handoff_overview_id,
    decision:
      customerSendHandoffConfirmationDecisions
        .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_REVIEW,
    confirmationReason:
      "Demo admin records the customer-send handoff confirmation gate only; this does not send, deliver, download, sync, queue, create a platform request, create a file, or create a customer message.",
    riskAcknowledged: true,
    handoffLockAcknowledged: true,
    sendLockAcknowledged: true,
    createdAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  }),
);
const customerSendHandoffConfirmationRows =
  readTenantCustomerSendHandoffConfirmations({
    context: demoSession,
    store,
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendHandoffEvidencePackageRows =
  readTenantCustomerSendHandoffEvidencePackages({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:35:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionPreflightRows =
  readTenantCustomerSendExecutionPreflights({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendExecutionRequest =
  customerSendExecutionPreflightRows.preflights[0]
    ? attemptDemoGate(() =>
        createCustomerSendExecutionRequest({
          context: demoSession,
          store,
          customerSendExecutionPreflightId:
            customerSendExecutionPreflightRows.preflights[0]
              .customer_send_execution_preflight_id,
          requestReason:
            "Demo admin records a customer send execution request placeholder only; second human authorization is required before any future real customer-send execution review.",
          secondAuthorizationRequired: true,
          riskAcknowledged: true,
          createdAt: "2026-01-01T11:37:00.000Z",
          preflightCreatedAt: "2026-01-01T11:36:00.000Z",
          confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
          handoffCreatedAt: "2026-01-01T11:33:00.000Z",
          snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
          packageCreatedAt: "2026-01-01T11:29:00.000Z",
          customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const customerSendExecutionRequestRows =
  readTenantCustomerSendExecutionRequests({
    context: demoSession,
    store,
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendExecutionAuthorization =
  demoCustomerSendExecutionRequest
    ? attemptDemoGate(() =>
        recordCustomerSendExecutionAuthorizationDecision({
          context: demoSession,
          store,
          customerSendExecutionRequestId:
            demoCustomerSendExecutionRequest.request
              .customer_send_execution_request_id,
          decision:
            customerSendExecutionAuthorizationDecisions
              .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION,
          decisionReason:
            "Demo second human authorization is recorded for audit only; it does not create a customer message, task, queue, platform request, file, download, delivery, sync, or send action.",
          riskAcknowledged: true,
          executionLockAcknowledged: true,
          sendLockAcknowledged: true,
          createdAt: "2026-01-01T11:38:00.000Z",
          preflightCreatedAt: "2026-01-01T11:36:00.000Z",
          confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
          handoffCreatedAt: "2026-01-01T11:33:00.000Z",
          snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
          packageCreatedAt: "2026-01-01T11:29:00.000Z",
          customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const customerSendExecutionAuthorizationDecisionRows =
  readTenantCustomerSendExecutionAuthorizationDecisions({
    context: demoSession,
    store,
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionAuthorizationEvidencePackageRows =
  readTenantCustomerSendExecutionAuthorizationEvidencePackages({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionFinalOverviewRows =
  readTenantCustomerSendExecutionFinalOverview({
    context: demoSession,
    store,
    generatedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendExecutionOverviewConfirmation = attemptDemoGate(() =>
  recordCustomerSendExecutionOverviewConfirmation({
    context: demoSession,
    store,
    customerSendExecutionFinalOverviewId:
      customerSendExecutionFinalOverviewRows.overview
        .customer_send_execution_final_overview_id,
    decision:
      customerSendExecutionOverviewConfirmationDecisions
        .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_REVIEW,
    decisionReason:
      "Demo admin records the Phase 2.45 overview confirmation gate only; this does not create a customer message, execution request, task, queue, platform request, file, download, delivery, sync, AI call, Hooks call, or send action.",
    riskAcknowledged: true,
    auditLockAcknowledged: true,
    executionLockAcknowledged: true,
    sendLockAcknowledged: true,
    createdAt: "2026-01-01T11:41:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  }),
);
const customerSendExecutionOverviewConfirmationRows =
  readTenantCustomerSendExecutionOverviewConfirmations({
    context: demoSession,
    store,
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionOverviewConfirmationEvidencePackageRows =
  readTenantCustomerSendExecutionOverviewConfirmationEvidencePackages({
    context: demoSession,
    store,
    generatedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionFinalReviewPreflightRows =
  readTenantCustomerSendExecutionFinalReviewPreflights({
    context: demoSession,
    store,
    generatedAt: "2026-01-01T11:43:00.000Z",
    packageGeneratedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendExecutionFinalReviewRequest =
  customerSendExecutionFinalReviewPreflightRows.preflights[0]
    ? attemptDemoGate(() =>
        recordCustomerSendExecutionFinalReviewRequest({
          context: demoSession,
          store,
          customerSendExecutionFinalReviewPreflightId:
            customerSendExecutionFinalReviewPreflightRows.preflights[0]
              .customer_send_execution_final_review_preflight_id,
          decision:
            customerSendExecutionFinalReviewRequestDecisions
              .REQUEST_FINAL_CUSTOMER_SEND_EXECUTION_AUTHORIZATION,
          decisionReason:
            "Human records a final review authorization gate placeholder only.",
          riskAcknowledged: true,
          auditLockAcknowledged: true,
          executionLockAcknowledged: true,
          sendLockAcknowledged: true,
          createdAt: "2026-01-01T11:44:00.000Z",
          packageGeneratedAt: "2026-01-01T11:42:00.000Z",
          finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
          acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
          preflightCreatedAt: "2026-01-01T11:36:00.000Z",
          confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
          handoffCreatedAt: "2026-01-01T11:33:00.000Z",
          snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
          packageCreatedAt: "2026-01-01T11:29:00.000Z",
          customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const customerSendExecutionFinalReviewRequestRows =
  readTenantCustomerSendExecutionFinalReviewRequests({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:44:00.000Z",
    packageGeneratedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendExecutionFinalReviewAuthorization =
  demoCustomerSendExecutionFinalReviewRequest
    ? attemptDemoGate(() =>
        recordCustomerSendExecutionFinalReviewAuthorizationDecision({
          context: demoSession,
          store,
          customerSendExecutionFinalReviewRequestId:
            demoCustomerSendExecutionFinalReviewRequest.request
              .customer_send_execution_final_review_request_id,
          decision:
            customerSendExecutionFinalReviewAuthorizationDecisions
              .AUTHORIZE_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW,
          decisionReason:
            "Human records final review authorization decision and execution lock audit only.",
          riskAcknowledged: true,
          auditLockAcknowledged: true,
          executionLockAcknowledged: true,
          sendLockAcknowledged: true,
          createdAt: "2026-01-01T11:45:00.000Z",
          packageGeneratedAt: "2026-01-01T11:42:00.000Z",
          finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
          acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
          preflightCreatedAt: "2026-01-01T11:36:00.000Z",
          confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
          handoffCreatedAt: "2026-01-01T11:33:00.000Z",
          snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
          packageCreatedAt: "2026-01-01T11:29:00.000Z",
          customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const customerSendExecutionFinalReviewAuthorizationRows =
  readTenantCustomerSendExecutionFinalReviewAuthorizationDecisions({
    context: demoSession,
    store,
    createdAt: "2026-01-01T11:45:00.000Z",
    packageGeneratedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionFinalReviewAuthorizationEvidencePackageRows =
  readTenantCustomerSendExecutionFinalReviewAuthorizationEvidencePackages({
    context: demoSession,
    store,
    generatedAt: "2026-01-01T11:46:00.000Z",
    packageGeneratedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionFinalReviewOverviewRows =
  readTenantCustomerSendExecutionFinalReviewOverview({
    context: demoSession,
    store,
    generatedAt: "2026-01-01T11:47:00.000Z",
    packageGeneratedAt: "2026-01-01T11:46:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendExecutionFinalReviewOverviewConfirmation =
  attemptDemoGate(() =>
    recordCustomerSendExecutionFinalReviewOverviewConfirmation({
    context: demoSession,
    store,
    customerSendExecutionFinalReviewOverviewId:
      customerSendExecutionFinalReviewOverviewRows.overview
        .customer_send_execution_final_review_overview_id,
    decision:
      customerSendExecutionFinalReviewOverviewConfirmationDecisions
        .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
    decisionReason:
      "Human confirms this final review overview can enter future internal handoff discussion only; no customer send, delivery, export, queue, or execution is allowed.",
    riskAcknowledged: true,
    auditLockAcknowledged: true,
    executionLockAcknowledged: true,
    sendLockAcknowledged: true,
    createdAt: "2026-01-01T11:48:00.000Z",
    packageGeneratedAt: "2026-01-01T11:46:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
    }),
  );
const customerSendExecutionFinalReviewOverviewConfirmationRows =
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmations({
    context: demoSession,
    store,
    packageGeneratedAt: "2026-01-01T11:46:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageRows =
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationEvidencePackages({
    context: demoSession,
    store,
    generatedAt: "2026-01-01T11:49:00.000Z",
    finalReviewAcceptanceGeneratedAt: "2026-01-01T11:46:00.000Z",
    finalReviewOverviewGeneratedAt: "2026-01-01T11:47:00.000Z",
    packageGeneratedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const customerSendExecutionFinalReviewOverviewConfirmationPreflightRows =
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationPreflights({
    context: demoSession,
    store,
    generatedAt: "2026-01-01T11:50:00.000Z",
    finalReviewOverviewConfirmationPackageGeneratedAt:
      "2026-01-01T11:49:00.000Z",
    finalReviewAcceptanceGeneratedAt: "2026-01-01T11:46:00.000Z",
    finalReviewOverviewGeneratedAt: "2026-01-01T11:47:00.000Z",
    packageGeneratedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const demoCustomerSendExecutionFinalReviewOverviewConfirmationRequest =
  customerSendExecutionFinalReviewOverviewConfirmationPreflightRows.preflights[0]
    ? attemptDemoGate(() =>
        recordCustomerSendExecutionFinalReviewOverviewConfirmationRequest({
          context: demoSession,
          store,
          customerSendExecutionFinalReviewOverviewConfirmationPreflightId:
            customerSendExecutionFinalReviewOverviewConfirmationPreflightRows
              .preflights[0]
              .customer_send_execution_final_review_overview_confirmation_preflight_id,
          decision:
            customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
              .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
          decisionReason:
            "Human records that this Phase 2.54 preflight must stay blocked before future authorization discussion in the demo gate; no send, delivery, queue, platform request, or execution is allowed.",
          riskAcknowledged: true,
          auditLockAcknowledged: true,
          executionLockAcknowledged: true,
          sendLockAcknowledged: true,
          createdAt: "2026-01-01T11:51:00.000Z",
          finalReviewOverviewConfirmationPreflightGeneratedAt:
            "2026-01-01T11:50:00.000Z",
          finalReviewOverviewConfirmationPackageGeneratedAt:
            "2026-01-01T11:49:00.000Z",
          finalReviewAcceptanceGeneratedAt: "2026-01-01T11:46:00.000Z",
          finalReviewOverviewGeneratedAt: "2026-01-01T11:47:00.000Z",
          packageGeneratedAt: "2026-01-01T11:42:00.000Z",
          finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
          acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
          preflightCreatedAt: "2026-01-01T11:36:00.000Z",
          confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
          handoffCreatedAt: "2026-01-01T11:33:00.000Z",
          snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
          packageCreatedAt: "2026-01-01T11:29:00.000Z",
          customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
          overviewCreatedAt: "2026-01-01T11:24:00.000Z",
          audit,
        }),
      )
    : null;
const customerSendExecutionFinalReviewOverviewConfirmationRequestRows =
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationRequests({
    context: demoSession,
    store,
    finalReviewOverviewConfirmationPreflightGeneratedAt:
      "2026-01-01T11:50:00.000Z",
    finalReviewOverviewConfirmationPackageGeneratedAt:
      "2026-01-01T11:49:00.000Z",
    finalReviewAcceptanceGeneratedAt: "2026-01-01T11:46:00.000Z",
    finalReviewOverviewGeneratedAt: "2026-01-01T11:47:00.000Z",
    packageGeneratedAt: "2026-01-01T11:42:00.000Z",
    finalOverviewGeneratedAt: "2026-01-01T11:40:00.000Z",
    acceptanceSnapshotCreatedAt: "2026-01-01T11:39:00.000Z",
    preflightCreatedAt: "2026-01-01T11:36:00.000Z",
    confirmationCreatedAt: "2026-01-01T11:34:00.000Z",
    handoffCreatedAt: "2026-01-01T11:33:00.000Z",
    snapshotCreatedAt: "2026-01-01T11:32:00.000Z",
    packageCreatedAt: "2026-01-01T11:29:00.000Z",
    customerDeliveryPackageCreatedAt: "2026-01-01T11:27:00.000Z",
    overviewCreatedAt: "2026-01-01T11:24:00.000Z",
    audit,
  });
const knowledgeBase = readTenantKnowledgeBase({
  context: demoSession,
  store,
  audit,
});
const knowledgeRows = knowledgeBase.items;
const aiAvailableContext = readTenantAiAvailableContext({
  context: demoSession,
  store,
  audit,
});
const merchantAiConfig = readTenantMerchantAiConfig({
  context: demoSession,
  store,
  audit,
});
const styleReferenceBoundary = readTenantStyleReferenceBoundary({
  context: demoSession,
  store,
  audit,
});
const conversationRows = readWorkbenchConversationList({
  context: demoSession,
  store,
  audit,
});
const manualPriorityRows = readWorkbenchConversationList({
  context: demoSession,
  store,
  filters: { manual_priority: true },
  audit,
});
const waitingHumanRows = readWorkbenchConversationList({
  context: demoSession,
  store,
  filters: { handling_status: "waiting_human" },
  audit,
});
const staffRepliedRows = readWorkbenchConversationList({
  context: demoSession,
  store,
  filters: { last_reply_mode: "manual" },
  audit,
});
const highPriorityRows = readWorkbenchConversationList({
  context: demoSession,
  store,
  filters: { priority: "high" },
  audit,
});
const mockAiSuggestionRows = readWorkbenchConversationList({
  context: demoSession,
  store,
  filters: { reply_draft_source: "mock_ai_suggestion" },
  audit,
});
const activeConversation = mockAiSuggestionRows[0] ?? conversationRows[0];
const activeDetail = readWorkbenchConversationDetail({
  context: demoSession,
  store,
  conversationId: activeConversation.id,
  audit,
});

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

const renderTags = (tags) =>
  tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("");

const renderStatus = () =>
  phaseStatus
    .map(
      (item) => `
        <article class="status">
          <strong>${escapeHtml(item.label)}</strong>
          <p>${escapeHtml(item.value)}</p>
        </article>
      `,
    )
    .join("");

const renderPermissionState = (label, allowed) => `
  <li>
    <span>${escapeHtml(label)}</span>
    <strong class="${allowed ? "is-allowed" : "is-denied"}">
      ${allowed ? "Allowed" : "Denied"}
    </strong>
  </li>
`;

const renderMetric = (label, value) => `
  <article>
    <strong>${escapeHtml(value)}</strong>
    <span>${escapeHtml(label)}</span>
  </article>
`;

const formatRate = (value) => `${Math.round(value * 100)}%`;

const renderQueueEntry = ({ label, count, description }) => `
  <article>
    <strong>${escapeHtml(count)}</strong>
    <span>${escapeHtml(label)}</span>
    <small>${escapeHtml(description)}</small>
  </article>
`;

const renderHandlingPill = (value) => `
  <strong class="handling-pill">${escapeHtml(value).replace("_", " ")}</strong>
`;

const renderSourceBadge = (value) => `
  <strong class="source-badge">${escapeHtml(value)}</strong>
`;

const draftStatusLabels = {
  none: "无草稿",
  draft: "回复草稿",
  pending_approval: "待审核",
  approved: "已通过",
  rejected: "已驳回",
};

const renderDraftStatus = (value) => `
  <strong class="draft-status draft-status--${escapeHtml(value)}">
    ${escapeHtml(draftStatusLabels[value] ?? value)}
  </strong>
`;

const renderSafetyStatus = (value) => `
  <strong class="safety-status safety-status--${escapeHtml(value)}">
    ${escapeHtml(value).replace("_", " ")}
  </strong>
`;

const renderSafetyReasons = (reasons) =>
  (reasons.length > 0
    ? reasons
    : [
        {
          code: "none",
          severity: "info",
          message: "No blocking reason has been recorded.",
        },
      ])
    .map(
      (reason) => `
        <li>
          <strong>${escapeHtml(reason.code)}</strong>
          <span>${escapeHtml(reason.severity)} / ${escapeHtml(reason.category || "uncategorized")} / ${escapeHtml(reason.message)}</span>
          <small>basis sources: ${escapeHtml((reason.basis?.context_source_ids ?? []).join(", ") || "none")}</small>
        </li>
      `,
    )
    .join("");

const renderHandoffDetails = (details) =>
  (details.length > 0
    ? details
    : [
        {
          source: "not_recorded",
          source_label: "Handoff summary",
          status: "not_checked",
          reason_codes: [],
          blocking_reason_count: 0,
          basis_context_source_ids: [],
        },
      ])
    .map(
      (detail) => `
        <li>
          <strong>${escapeHtml(detail.source_label || detail.source)}</strong>
          <span>${escapeHtml(detail.status)} / reasons: ${escapeHtml(detail.reason_count ?? 0)} / blocking: ${escapeHtml(detail.blocking_reason_count ?? 0)}</span>
          <small>codes: ${escapeHtml((detail.reason_codes ?? []).join(", ") || "none")}</small>
          <small>basis sources: ${escapeHtml((detail.basis_context_source_ids ?? []).join(", ") || "none")}</small>
        </li>
      `,
    )
    .join("");

const renderCandidateSafetyNotes = (notes) =>
  renderSafetyReasons(
    notes.map((note, index) => ({
      code: `candidate_note_${index + 1}`,
      severity: "review",
      message: note,
    })),
  );

const reviewStatusLabels = {
  not_reviewed: "Not reviewed",
  accepted: "Accepted, not sent",
  edited: "Edited, not sent",
  rejected: "Rejected, not sent",
  rewrite_requested: "Rewrite requested",
};

const renderReviewStatus = (value) => `
  <strong class="review-status review-status--${escapeHtml(value)}">
    ${escapeHtml(reviewStatusLabels[value] ?? value)}
  </strong>
`;

const renderAuthPanel = () => `
  <section class="auth-panel" aria-labelledby="auth-title">
    <div>
      <p class="eyebrow">Authenticated Context</p>
      <h3 id="auth-title">Current simulated login</h3>
      <p>
        Phase 2.26 still uses a mock session, but every workbench read,
        manual mock reply write, manual draft approval update, and mock AI
        suggestion draft creation with local mock retrieval context and human
        review decision recording passes through authenticated tenant, role,
        Mock Hooks safety, permission, and audit checks.
      </p>
    </div>
    <div class="auth-grid">
      <article>
        <strong>Tenant</strong>
        <p>${escapeHtml(demoSession.tenant.name)}</p>
        <span>${escapeHtml(demoSession.tenant_id)}</span>
      </article>
      <article>
        <strong>User</strong>
        <p>${escapeHtml(demoSession.user.name)}</p>
        <span>${escapeHtml(demoSession.user_id)}</span>
      </article>
      <article>
        <strong>Role</strong>
        <p>${escapeHtml(demoAdminRole.name)}</p>
        <span>${escapeHtml(demoSession.role_ids.join(", "))}</span>
      </article>
      <article>
        <strong>Audit sink</strong>
        <p>${escapeHtml(store.audit_logs.length)} mock events</p>
        <span>${escapeHtml(store.audit_logs.map((log) => log.action).slice(-4).join(" / "))}</span>
      </article>
    </div>
    <ul class="permission-list" aria-label="Protected operation permission state">
      ${renderPermissionState("Invite staff users:manage", canInviteStaff)}
      ${renderPermissionState("Read usage usage:read", canReadUsage)}
      ${renderPermissionState(
        "Update merchant AI variables tenant_configs:write",
        canUpdateMerchantAiConfig,
      )}
    </ul>
  </section>
`;

const countDraftsByStatus = (approvalStatus) =>
  draftRows.filter((draft) => draft.approval_status === approvalStatus).length;

const countReviewDecisionsByType = (decision) =>
  reviewDecisionRows.filter((row) => row.decision === decision).length;

const countHumanManualSends = () =>
  draftRows.filter((draft) => draft.human_manual_send_status === "mock_sent")
    .length;

const countProposalReviewsByDecision = (decision) =>
  learningProposalReviewRows.reviews.filter((row) => row.decision === decision)
    .length;

const countEvidencePackagesByStatus = (chainStatus) =>
  learningEvidencePackageRows.evidence_packages.filter(
    (item) => item.chain_status === chainStatus,
  ).length;

const countSnapshotChecklistByStatus = (status) =>
  learningAcceptanceSnapshot.checklist_items.filter((item) => item.status === status)
    .length;

const renderFeedbackSourceBreakdown = () =>
  Object.entries(feedbackQualitySummary.source_breakdown)
    .map(
      ([source, breakdown]) => `
        <li>
          <div>
            <strong>${escapeHtml(source.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(`${breakdown.total} samples`)}
          </div>
          <small>accept ${escapeHtml(breakdown.decision_counts.accept)} / edit ${escapeHtml(breakdown.decision_counts.edit)} / reject ${escapeHtml(breakdown.decision_counts.reject)} / rewrite ${escapeHtml(breakdown.decision_counts.request_rewrite)}</small>
          <small>edit rate ${escapeHtml(formatRate(breakdown.quality_metrics.edit_rate))} / reject rate ${escapeHtml(formatRate(breakdown.quality_metrics.reject_rate))} / rewrite rate ${escapeHtml(formatRate(breakdown.quality_metrics.request_rewrite_rate))}</small>
        </li>
      `,
    )
    .join("");

const renderFeedbackSampleRows = () =>
  feedbackSampleRows.samples
    .map(
      (sample) => `
        <li>
          <div>
            <strong>${escapeHtml(sample.decision.replace("_", " "))}</strong>
            ${renderSourceBadge(sample.draft_source.replaceAll("_", " "))}
          </div>
          <span>${escapeHtml(sample.original_draft_content)}</span>
          <small>human edit: ${escapeHtml(sample.human_edited_content || "none")}</small>
          <small>human final: ${escapeHtml(sample.human_final_text || "none")} / reason: ${escapeHtml(sample.feedback_reason || "none")}</small>
          <small>candidate: ${escapeHtml(sample.candidate_id || "none")} / mock message: ${escapeHtml(sample.mock_manual_message_id || "none")}</small>
          <small>review comment: ${escapeHtml(sample.review_comment || "none")}</small>
          <small>conversation: ${escapeHtml(sample.conversation_id)} / draft: ${escapeHtml(sample.draft_id)} / reviewer: ${escapeHtml(sample.reviewed_by_user_id)} / created: ${escapeHtml(sample.created_at)}</small>
          <small>original preserved: ${sample.preserves_original_draft ? "true" : "false"} / future learning input: true / learning applied: ${sample.learning_applied ? "true" : "false"} / knowledge updated: ${sample.knowledge_updated ? "true" : "false"} / platform sent: ${sample.platform_message_sent ? "true" : "false"}</small>
        </li>
      `,
    )
    .join("");

const renderFeedbackAnalysisPanel = () => `
  <section class="workbench-panel" aria-labelledby="feedback-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 3.5 Feedback Read Model</p>
        <h3 id="feedback-title">Feedback samples and quality analysis</h3>
      </div>
      <span>tenant-scoped statistics from review_decisions only; useful for future learning proposals, but no knowledge, speech sample, rule, model config, or platform delivery change is applied</span>
    </div>
    <div class="draft-grid" aria-label="Feedback decision summary">
      ${renderQueueEntry({
        label: "Accepted",
        count: feedbackQualitySummary.decision_counts.accept,
        description: "decision = accept",
      })}
      ${renderQueueEntry({
        label: "Edited",
        count: feedbackQualitySummary.decision_counts.edit,
        description: "decision = edit",
      })}
      ${renderQueueEntry({
        label: "Rejected",
        count: feedbackQualitySummary.decision_counts.reject,
        description: "decision = reject",
      })}
      ${renderQueueEntry({
        label: "Rewrite requested",
        count: feedbackQualitySummary.decision_counts.request_rewrite,
        description: "decision = request_rewrite",
      })}
    </div>
    <div class="metric-grid" aria-label="Feedback quality metrics">
      ${renderMetric("total feedback samples", feedbackQualitySummary.total_samples)}
      ${renderMetric("edit rate", formatRate(feedbackQualitySummary.quality_metrics.edit_rate))}
      ${renderMetric("reject rate", formatRate(feedbackQualitySummary.quality_metrics.reject_rate))}
      ${renderMetric("rewrite request rate", formatRate(feedbackQualitySummary.quality_metrics.request_rewrite_rate))}
      ${renderMetric("manual source samples", feedbackQualitySummary.source_counts.manual)}
      ${renderMetric("mock AI source samples", feedbackQualitySummary.source_counts.mock_ai_suggestion)}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Source quality breakdown</h4>
        <ul class="conversation-list">
          ${renderFeedbackSourceBreakdown()}
        </ul>
      </article>
      <article>
        <h4>Auditable feedback samples</h4>
        <ul class="conversation-list">
          ${renderFeedbackSampleRows()}
        </ul>
      </article>
    </div>
  </section>
`;

const renderStyleRevisionInsightStats = (items, emptyLabel) =>
  items.length === 0
    ? `<li><small>${escapeHtml(emptyLabel)}</small></li>`
    : items
        .map(
          (item) => `
            <li>
              <strong>${escapeHtml(item.value)}</strong>
              <span>${escapeHtml(String(item.count))} review decision${item.count === 1 ? "" : "s"}</span>
              <small>basis: ${escapeHtml(
                item.evidence_refs
                  .map(
                    (ref) =>
                      `${ref.resource_type}.${ref.field_name}:${ref.resource_id}`,
                  )
                  .join(" / "),
              )}</small>
            </li>
          `,
        )
        .join("");

const renderStyleRevisionCandidates = () =>
  styleRevisionLearningBoundary.style_learning_candidates.length === 0
    ? `<li><small>No style learning candidates are available from review decisions.</small></li>`
    : styleRevisionLearningBoundary.style_learning_candidates
        .map(
          (candidate) => `
            <li>
              <div>
                <strong>${escapeHtml(candidate.candidate_type.replaceAll("_", " "))}</strong>
                ${renderSourceBadge(candidate.status.replaceAll("_", " "))}
              </div>
              <span>${escapeHtml(candidate.candidate_text)}</span>
              <small>source decisions: ${escapeHtml(candidate.source_decision_ids.join(", "))}</small>
              <small>basis: ${escapeHtml(
                candidate.evidence_refs
                  .map(
                    (ref) =>
                      `${ref.resource_type}.${ref.field_name}:${ref.resource_id}`,
                  )
                  .join(" / "),
              )}</small>
              <small>style_reference_only=${String(candidate.style_reference_only)} / fact_source_allowed=${String(candidate.fact_source_allowed)} / training_used=${String(candidate.training_used)} / applied_to_speech_samples=${String(candidate.applied_to_speech_samples)}</small>
            </li>
          `,
        )
        .join("");

const renderStyleRevisionInsightsPanel = () => {
  const insights = styleRevisionLearningBoundary.style_revision_insights;

  return `
    <section class="workbench-panel" aria-labelledby="style-revision-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 6.3 Revision Style Insights</p>
          <h3 id="style-revision-title">Human edit differences and read-only learning candidates</h3>
        </div>
        <span>tenant-scoped summary from review_decisions only; candidates require human review and are not applied to speech samples, facts, rules, prompts, models, vectors, Hooks, or sends</span>
      </div>
      <div class="draft-grid" aria-label="Style revision insight boundary summary">
        ${renderQueueEntry({
          label: "Review decisions",
          count: insights.source_review_decision_count,
          description: insights.summary_status,
        })}
        ${renderQueueEntry({
          label: "Edited",
          count: insights.edited_decision_count,
          description: "edit decisions analyzed",
        })}
        ${renderQueueEntry({
          label: "Candidates",
          count: styleRevisionLearningBoundary.style_learning_candidates.length,
          description: "needs human review",
        })}
        ${renderQueueEntry({
          label: "Training",
          count: styleRevisionLearningBoundary.training_used ? "used" : "not used",
          description: "read model only",
        })}
        ${renderQueueEntry({
          label: "Speech samples",
          count: styleRevisionLearningBoundary.applied_to_speech_samples
            ? "updated"
            : "unchanged",
          description: "no automatic learning",
        })}
        ${renderQueueEntry({
          label: "Auto send",
          count: styleRevisionLearningBoundary.automatic_send_allowed
            ? "allowed"
            : "blocked",
          description: "Phase 7 required",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Revision expression signals</h4>
          <div class="draft-summary">
            <p>Human edits are summarized deterministically as expression replacements, adopted openings, adopted closings, reject/rewrite reasons, and length or tone-label differences.</p>
            <small>style_reference_only=${String(insights.style_reference_only)} / fact_source_allowed=${String(insights.fact_source_allowed)} / training_used=${String(insights.training_used)} / vector_store_used=${String(insights.vector_store_used)}</small>
            <small>real_model_network_called=${String(insights.real_model_network_called)} / automatic_send_allowed=${String(insights.automatic_send_allowed)} / sent_replies_written=${String(insights.sent_replies_written)} / applied_to_speech_samples=${String(insights.applied_to_speech_samples)}</small>
          </div>
          <ul class="conversation-list">
            ${renderStyleRevisionInsightStats(
              insights.common_replaced_expressions,
              "No edit replacement patterns available.",
            )}
            ${renderStyleRevisionInsightStats(
              insights.adopted_opening_patterns,
              "No adopted openings available.",
            )}
            ${renderStyleRevisionInsightStats(
              insights.rejection_rewrite_reason_summary,
              "No reject or rewrite reasons available.",
            )}
          </ul>
        </article>
        <article>
          <h4>Read-only learning candidates</h4>
          <ul class="conversation-list">
            ${renderStyleRevisionCandidates()}
          </ul>
        </article>
      </div>
      <div class="draft-summary">
        <p>${escapeHtml(styleRevisionLearningBoundary.boundary_notes.join(" "))}</p>
        <small>${escapeHtml(insights.evidence_notes.join(" "))}</small>
        <small>mock_read_model_only=${String(styleRevisionLearningBoundary.mock_read_model_only)} / overrides_knowledge=${String(insights.overrides_knowledge)} / overrides_safety_hooks=${String(insights.overrides_safety_hooks)}</small>
      </div>
    </section>
  `;
};

const renderLearningProposalSourceSamples = (proposal) =>
  proposal.source_samples
    .map(
      (sample) => `
        <li>
          <div>
            <strong>${escapeHtml(sample.decision.replace("_", " "))}</strong>
            ${renderSourceBadge(sample.draft_source.replaceAll("_", " "))}
          </div>
          <span>${escapeHtml(sample.original_draft_content)}</span>
          <small>human edit: ${escapeHtml(sample.human_edited_content || "none")}</small>
          <small>comment: ${escapeHtml(sample.review_comment || "none")}</small>
          <small>source decision: ${escapeHtml(sample.review_decision_id)} / conversation: ${escapeHtml(sample.conversation_id)} / draft: ${escapeHtml(sample.draft_id)}</small>
        </li>
      `,
    )
    .join("");

const renderLearningProposalReviewRows = () =>
  learningProposalReviewRows.reviews
    .map(
      (review) => `
        <li>
          <div>
            <strong>${escapeHtml(review.decision.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(review.review_status.replaceAll("_", " "))}
          </div>
          <span>${escapeHtml(review.comment || "No comment recorded.")}</span>
          <small>proposal review: ${escapeHtml(review.proposal_review_id)} / proposal: ${escapeHtml(review.learning_proposal_id)} / reviewer: ${escapeHtml(review.reviewed_by_user_id)} / created: ${escapeHtml(review.created_at)}</small>
          <small>${escapeHtml(review.review_status_label)}</small>
          <small>applied: false / apply action available: false / knowledge updated: false / merchant config updated: false / style rules updated: false / model settings updated: false / platform sent: false</small>
        </li>
      `,
    )
    .join("");

const renderLearningProposalRows = () =>
  learningProposalRows.proposals
    .map(
      (proposal) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(proposal.title)}</strong>
            ${renderSourceBadge(proposal.status.replace("_", " "))}
          </div>
          <p>${escapeHtml(proposal.summary)}</p>
          <small>review status: ${escapeHtml(proposal.review_status.replaceAll("_", " "))} / latest decision: ${escapeHtml(proposal.latest_review_decision || "none")} / reviewer: ${escapeHtml(proposal.latest_reviewed_by_user_id || "none")}</small>
          <small>review comment: ${escapeHtml(proposal.latest_review_comment || "none")}</small>
          <small>${escapeHtml(proposal.review_status_label)}</small>
          <small>type: ${escapeHtml(proposal.proposal_type)} / sources: ${escapeHtml(proposal.source_decision_ids.join(", "))}</small>
          <small>reason: ${escapeHtml(proposal.reason)}</small>
          <small>${escapeHtml(proposal.boundary_label)} Apply action available: false.</small>
          <ul class="conversation-list">
            ${renderLearningProposalSourceSamples(proposal)}
          </ul>
        </article>
      `,
    )
    .join("");

const renderImpactCheck = (label, value) => `
  <small>${escapeHtml(label)}: ${value ? "yes" : "no"}</small>
`;

const renderChangePreviewRows = () =>
  learningProposalChangePreviewRows.previews
    .map(
      (preview) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(preview.target_label)}</strong>
            ${renderSourceBadge(preview.target_type.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(preview.proposed_change)}</p>
          <small>${escapeHtml(preview.impact_summary)}</small>
          <small>proposal: ${escapeHtml(preview.learning_proposal_id)} / type: ${escapeHtml(preview.proposal_type)} / status: ${escapeHtml(preview.preview_status)}</small>
          <small>risk flags: ${escapeHtml(preview.risk_flags.join(", ") || "none")}</small>
          ${renderImpactCheck("affects fact knowledge", preview.impact_checks.affects_fact_knowledge)}
          ${renderImpactCheck("may affect auto-reply scope", preview.impact_checks.may_affect_auto_reply_scope)}
          ${renderImpactCheck("requires second review", preview.impact_checks.requires_second_review)}
          ${renderImpactCheck("insufficient source samples", preview.impact_checks.insufficient_source_samples)}
          <small>source samples: ${escapeHtml(preview.source_sample_count)} / decisions: ${escapeHtml(preview.source_decision_ids.join(", "))}</small>
          <small>${escapeHtml(preview.preview_boundary_label)}</small>
        </article>
      `,
    )
    .join("");

const renderApplyRequestRows = () =>
  learningProposalApplyRequestRows.requests
    .map(
      (request) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(request.preview_target_label)}</strong>
            ${renderSourceBadge(request.request_status.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(request.confirmation_summary)}</p>
          <small>apply request: ${escapeHtml(request.apply_request_id)} / requested by: ${escapeHtml(request.requested_by)} / created: ${escapeHtml(request.created_at)}</small>
          <small>source proposal: ${escapeHtml(request.source_proposal?.title ?? request.source_proposal_title)} / review: ${escapeHtml(request.source_proposal?.latest_review_decision ?? "approve_for_later")}</small>
          <small>preview target: ${escapeHtml(request.change_preview?.target_label ?? request.preview_target_label)} / type: ${escapeHtml(request.preview_target_type)}</small>
          <small>risk acknowledgement: ${request.risk_acknowledgement.acknowledged ? "acknowledged" : "pending"} / required: ${request.risk_acknowledgement.required ? "yes" : "no"}</small>
          <small>required reasons: ${escapeHtml(request.risk_acknowledgement.required_reasons.join(", ") || "none")}</small>
          <small>confirmation decision recorded: ${request.confirmation_decision_recorded ? "yes" : "no"} / decision id: ${escapeHtml(request.confirmation_decision_id || "none")}</small>
          <small>audit lock: ${request.audit_lock.locked ? "locked" : "not locked"} / ${escapeHtml(request.audit_lock.status)}</small>
          <small>${escapeHtml(request.audit_lock.label)}</small>
          ${renderImpactCheck("affects fact knowledge", request.impact_check_summary.affects_fact_knowledge)}
          ${renderImpactCheck("may affect auto-reply scope", request.impact_check_summary.may_affect_auto_reply_scope)}
          ${renderImpactCheck("requires second review", request.impact_check_summary.requires_second_review)}
          ${renderImpactCheck("insufficient source samples", request.impact_check_summary.insufficient_source_samples)}
          <small>${escapeHtml(request.final_confirmation_boundary_label)}</small>
          <small>effective change created: false / knowledge updated: false / merchant config updated: false / messages written: false / platform sent: false</small>
        </article>
      `,
    )
    .join("");

const renderConfirmationDecisionRows = () =>
  learningProposalConfirmationDecisionRows.decisions
    .map(
      (decision) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(decision.decision.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(decision.audit_lock.status.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(decision.decision_reason || "No reason recorded.")}</p>
          <small>confirmation decision: ${escapeHtml(decision.confirmation_decision_id)} / apply request: ${escapeHtml(decision.apply_request_id)} / decided by: ${escapeHtml(decision.decided_by)} / created: ${escapeHtml(decision.created_at)}</small>
          <small>proposal: ${escapeHtml(decision.learning_proposal_id)} / preview: ${escapeHtml(decision.change_preview_id)} / request status: ${escapeHtml(decision.apply_request?.request_status ?? "unknown")}</small>
          <small>risk acknowledged: ${decision.risk_acknowledged ? "yes" : "no"} / audit lock: ${decision.audit_lock.locked ? "locked" : "not locked"} / chain verification required: ${decision.audit_lock.requires_chain_verification ? "yes" : "no"}</small>
          <small>${escapeHtml(decision.audit_lock.label)}</small>
          <small>confirmation is not application: knowledge updated: false / merchant config updated: false / rules updated: false / model settings updated: false / messages written: false / platform sent: false</small>
        </article>
      `,
    )
    .join("");

const renderEvidenceChainSteps = (steps) =>
  steps
    .map(
      (step) => `
        <li>
          <strong>${escapeHtml(step.label)}</strong>
          ${renderSourceBadge(step.status)}
          <small>step: ${escapeHtml(step.step_key)} / ref: ${escapeHtml(step.ref_id || "none")} / time: ${escapeHtml(step.occurred_at || "none")}</small>
        </li>
      `,
    )
    .join("");

const renderAcceptanceChecklistRows = () =>
  learningAcceptanceSnapshot.checklist_items
    .map(
      (item) => `
        <li>
          <div>
            <strong>${escapeHtml(item.label)}</strong>
            ${renderSourceBadge(item.status)}
          </div>
          <small>check: ${escapeHtml(item.key)} / passed: ${item.passed ? "yes" : "no"}</small>
          <small>${escapeHtml(item.detail)}</small>
        </li>
      `,
    )
    .join("");

const renderAcceptanceRiskRows = () =>
  (learningAcceptanceSnapshot.risk_items.length > 0
    ? learningAcceptanceSnapshot.risk_items
    : [
        {
          risk_key: "none",
          severity: "info",
          count: 0,
          detail: "No blocking or missing-evidence risk item is currently reported.",
        },
      ])
    .map(
      (item) => `
        <li>
          <div>
            <strong>${escapeHtml(item.risk_key.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(item.severity)}
          </div>
          <small>count: ${escapeHtml(item.count)}</small>
          <small>${escapeHtml(item.detail)}</small>
        </li>
      `,
    )
    .join("");

const renderAcceptanceHandoffNotes = () =>
  learningAcceptanceSnapshot.handoff_notes
    .map((note) => `<small>${escapeHtml(note)}</small>`)
    .join("");

const renderLearningAcceptanceSnapshotPanel = () => `
  <section class="workbench-panel" aria-labelledby="acceptance-snapshot-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.18 Acceptance Snapshot</p>
        <h3 id="acceptance-snapshot-title">学习链路验收快照与交付检查</h3>
      </div>
      <span>tenant-scoped read model only; this delivery check aggregates existing evidence packages and never writes knowledge, speech samples, rules, model configuration, platform messages, or training state</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(learningAcceptanceSnapshot.acceptance_snapshot_id)}</strong>
        ${renderSourceBadge(learningAcceptanceSnapshot.snapshot_status.replaceAll("_", " "))}
      </div>
      <p>这是只读验收快照，不代表已应用，不会写入知识库、话术、规则或模型配置。</p>
      <small>tenant: ${escapeHtml(learningAcceptanceSnapshot.tenant_id)} / generated: ${escapeHtml(learningAcceptanceSnapshot.generated_at)}</small>
      <small>read model only: true / effective change created: false / platform sent: false / real model called: false / training started: false / vector store written: false / external hooks called: false</small>
    </div>
    <div class="draft-grid" aria-label="Learning acceptance snapshot summary">
      ${renderQueueEntry({
        label: "Snapshot status",
        count: learningAcceptanceSnapshot.snapshot_status.replaceAll("_", " "),
        description: "delivery-check status only",
      })}
      ${renderQueueEntry({
        label: "Checklist passed",
        count: countSnapshotChecklistByStatus("passed"),
        description: "passed delivery checks",
      })}
      ${renderQueueEntry({
        label: "Checklist failed",
        count: countSnapshotChecklistByStatus("failed"),
        description: "needs handoff attention",
      })}
      ${renderQueueEntry({
        label: "Risk items",
        count: learningAcceptanceSnapshot.risk_items.length,
        description: "reported, not repaired",
      })}
      ${renderQueueEntry({
        label: "Evidence packages",
        count: learningAcceptanceSnapshot.summary_counts.evidence_package_count,
        description: "tenant-visible packages",
      })}
      ${renderQueueEntry({
        label: "Complete chains",
        count: learningAcceptanceSnapshot.summary_counts.complete_learning_chain_count,
        description: "no missing evidence steps",
      })}
      ${renderQueueEntry({
        label: "Missing previews",
        count: learningAcceptanceSnapshot.summary_counts.missing_preview_count,
        description: "reported only",
      })}
      ${renderQueueEntry({
        label: "Missing requests",
        count: learningAcceptanceSnapshot.summary_counts.missing_apply_request_count,
        description: "reported only",
      })}
      ${renderQueueEntry({
        label: "Missing decisions",
        count: learningAcceptanceSnapshot.summary_counts.missing_confirmation_decision_count,
        description: "reported only",
      })}
      ${renderQueueEntry({
        label: "Missing audit locks",
        count: learningAcceptanceSnapshot.summary_counts.missing_audit_lock_count,
        description: "reported only",
      })}
      ${renderQueueEntry({
        label: "Blocked/cancelled",
        count: `${learningAcceptanceSnapshot.summary_counts.blocked_count}/${learningAcceptanceSnapshot.summary_counts.cancelled_count}`,
        description: "gate status risks",
      })}
      ${renderQueueEntry({
        label: "Unacknowledged risk",
        count: learningAcceptanceSnapshot.summary_counts.risk_not_acknowledged_count,
        description: "must stay blocked",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Delivery checklist</h4>
        <ul class="conversation-list">
          ${renderAcceptanceChecklistRows()}
        </ul>
      </article>
      <article>
        <h4>Risk and handoff notes</h4>
        <ul class="conversation-list">
          ${renderAcceptanceRiskRows()}
        </ul>
        <div class="draft-summary">
          ${renderAcceptanceHandoffNotes()}
        </div>
      </article>
    </div>
  </section>
`;

const renderDeliveryReportSectionRows = () =>
  learningDeliveryReportPreview.report_sections
    .map(
      (section) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(section.title)}</strong>
            ${renderSourceBadge(section.status.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(section.summary)}</p>
          <small>section: ${escapeHtml(section.key)}</small>
          <ul class="conversation-list evidence-steps">
            ${section.items
              .map((item) => `<li><small>${escapeHtml(item)}</small></li>`)
              .join("")}
          </ul>
        </article>
      `,
    )
    .join("");

const renderDeliveryRedactionRows = () =>
  learningDeliveryReportPreview.redaction_summary.redaction_checks
    .map(
      (check) => `
        <li>
          <div>
            <strong>${escapeHtml(check.check)}</strong>
            ${renderSourceBadge(check.status)}
          </div>
          <small>matches: ${escapeHtml(check.matches)}</small>
        </li>
      `,
    )
    .join("");

const renderDeliveryHandoffSummary = () =>
  learningDeliveryReportPreview.handoff_summary
    .map((note) => `<small>${escapeHtml(note)}</small>`)
    .join("");

const renderReportExportRequestRows = () =>
  reportExportRequestRows.requests
    .map(
      (request) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(request.report_export_request_id)}</strong>
            ${renderSourceBadge(request.request_status.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(request.gate_boundary_label)}</p>
          <small>preview: ${escapeHtml(request.delivery_report_preview_id)} / format: ${escapeHtml(request.requested_format)} / source report status: ${escapeHtml(request.source_report_status)}</small>
          <small>requested by: ${escapeHtml(request.requested_by)} / reason: ${escapeHtml(request.request_reason || "none")}</small>
          <small>decision: ${escapeHtml(request.approval_decision || "pending")} / approver: ${escapeHtml(request.approved_by || "none")} / risk acknowledged: ${request.risk_acknowledged ? "true" : "false"}</small>
          <small>approval reason: ${escapeHtml(request.approval_reason || "none")}</small>
          <small>risk reasons: ${escapeHtml(request.risk_summary.reasons.join(", ") || "none")}</small>
        </article>
      `,
    )
    .join("");

const renderReportExportPlanManifestRows = (plan) =>
  plan.artifact_manifest_preview
    .map(
      (artifact) => `
        <li>
          <div>
            <strong>${escapeHtml(artifact.candidate_name || "no candidate name")}</strong>
            ${renderSourceBadge(artifact.artifact_type.replaceAll("_", " "))}
          </div>
          <small>source preview: ${escapeHtml(artifact.source_report_preview_id || "missing")} / redaction required: ${artifact.redaction_required ? "true" : "false"}</small>
          <small>would include sections: ${escapeHtml(artifact.would_include_sections.join(", ") || "none")}</small>
          <small>not generated reason: ${escapeHtml(artifact.not_generated_reason)}</small>
        </li>
      `,
    )
    .join("");

const renderReportExportPlanRiskRows = (plan) =>
  plan.risk_items.length > 0
    ? plan.risk_items
        .map(
          (risk) => `
            <li>
              <div>
                <strong>${escapeHtml(risk.risk_key)}</strong>
                ${renderSourceBadge(risk.severity)}
              </div>
              <small>${escapeHtml(risk.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No blocking risk reported for this read-only plan preview.</small></li>";

const renderReportExportPlanRows = () =>
  reportExportPlanRows.plans
    .map(
      (plan) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(plan.export_plan_id)}</strong>
            ${renderSourceBadge(plan.plan_status.replaceAll("_", " "))}
          </div>
          <p>This is a read-only execution plan preview, not a completed export. No report file has been generated, downloaded, sent to customers, synced to a platform, or applied to learning outputs.</p>
          <small>request: ${escapeHtml(plan.report_export_request_id || "missing")} / preview: ${escapeHtml(plan.delivery_report_preview_id || "missing")}</small>
          <small>candidate format: ${escapeHtml(plan.planned_format || "none")} / candidate filename: ${escapeHtml(plan.planned_filename || "none")}</small>
          <small>redaction status: ${escapeHtml(plan.redaction_check_summary.status)} / checked fields: ${escapeHtml(plan.redaction_check_summary.checked_field_count)} / unsafe categories: ${escapeHtml(plan.redaction_check_summary.unsafe_terms_found.join(", ") || "none")}</small>
          <small>final confirmation recorded: ${reportExportPlanConfirmationRows.confirmations.some((row) => row.export_plan_id === plan.export_plan_id) ? "true" : "false"} / executable now: false / future export must re-check tenant, request, redaction, manifest, and decision</small>
          <div class="workbench-columns">
            <article>
              <h4>Artifact manifest preview</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportPlanManifestRows(plan)}
              </ul>
            </article>
            <article>
              <h4>Risk items</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportPlanRiskRows(plan)}
              </ul>
            </article>
          </div>
        </article>
      `,
    )
    .join("");

const renderReportExportPlanConfirmationRows = () =>
  reportExportPlanConfirmationRows.confirmations
    .map(
      (confirmation) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(confirmation.export_plan_confirmation_id)}</strong>
            ${renderSourceBadge(confirmation.decision.replaceAll("_", " "))}
          </div>
          <p>Final confirmation is only a gate and audit-lock record. It does not mean a report file has been generated, and there is still no PDF, Word, Excel, HTML, download, customer send, platform sync, or learning apply action.</p>
          <small>plan: ${escapeHtml(confirmation.export_plan_id)} / request: ${escapeHtml(confirmation.report_export_request_id || "missing")} / decided by: ${escapeHtml(confirmation.decided_by)}</small>
          <small>reason: ${escapeHtml(confirmation.decision_reason || "none")} / risk acknowledged: ${confirmation.risk_acknowledged ? "true" : "false"} / executable now: false</small>
          <small>execution lock: ${escapeHtml(confirmation.execution_lock.status)} / requires future chain verification: ${confirmation.execution_lock.requires_tenant_plan_request_redaction_manifest_verification ? "true" : "false"}</small>
          <small>plan status at decision: ${escapeHtml(confirmation.plan_status_at_decision)} / redaction at decision: ${escapeHtml(confirmation.redaction_check_status_at_decision)} / manifest items: ${escapeHtml(confirmation.manifest_preview_item_count)}</small>
          <small>blocking reasons: ${escapeHtml(confirmation.blocking_reasons_at_decision.join(", ") || "none")}</small>
        </article>
      `,
    )
    .join("");

const renderReportExportAuditEvidenceSteps = (evidencePackage) =>
  evidencePackage.evidence_steps
    .map(
      (step) => `
        <li>
          <div>
            <strong>${escapeHtml(step.step_key.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(step.status.replaceAll("_", " "))}
          </div>
          <small>reference: ${escapeHtml(step.reference_id || "missing")} / actor: ${escapeHtml(step.actor || "none")}</small>
          <small>reason: ${escapeHtml(step.reason || "none")}</small>
          <small>risk acknowledged: ${step.risk_acknowledged ? "true" : "false"} / execution lock: ${escapeHtml(step.execution_lock?.status ?? "none")}</small>
        </li>
      `,
    )
    .join("");

const renderReportExportAuditRiskRows = (evidencePackage) =>
  evidencePackage.risk_items.length > 0
    ? evidencePackage.risk_items
        .map(
          (risk) => `
            <li>
              <div>
                <strong>${escapeHtml(risk.risk_key)}</strong>
                ${renderSourceBadge(risk.severity)}
              </div>
              <small>source: ${escapeHtml(risk.source_step)} / ${escapeHtml(risk.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No blocking risk reported in this pre-execution package.</small></li>";

const renderReportExportAuditChecklistRows = (evidencePackage) =>
  evidencePackage.pre_execution_checklist
    .map(
      (item) => `
        <li>
          <div>
            <strong>${escapeHtml(item.label)}</strong>
            ${renderSourceBadge(item.check_status.replaceAll("_", " "))}
          </div>
          <small>${escapeHtml(item.detail)}</small>
          <small>can trigger execution: false</small>
        </li>
      `,
    )
    .join("");

const renderReportExportAuditEvidencePackageRows = () =>
  reportExportAuditEvidencePackageRows.evidence_packages
    .map(
      (evidencePackage) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(evidencePackage.export_audit_evidence_package_id)}</strong>
            ${renderSourceBadge(evidencePackage.package_status.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(evidencePackage.boundary_label)}</p>
          <small>preview: ${escapeHtml(evidencePackage.report_preview_id || "missing")} / request: ${escapeHtml(evidencePackage.report_export_request_id || "missing")} / plan: ${escapeHtml(evidencePackage.export_plan_id || "missing")} / confirmation: ${escapeHtml(evidencePackage.export_plan_confirmation_id || "missing")}</small>
          <small>missing steps: ${escapeHtml(evidencePackage.missing_steps.join(", ") || "none")} / executable now: false / file generation started: false</small>
          <div class="workbench-columns">
            <article>
              <h4>Evidence steps</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportAuditEvidenceSteps(evidencePackage)}
              </ul>
            </article>
            <article>
              <h4>Risk items</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportAuditRiskRows(evidencePackage)}
              </ul>
            </article>
          </div>
          <div class="workbench-columns">
            <article>
              <h4>Pre-execution checklist</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportAuditChecklistRows(evidencePackage)}
              </ul>
            </article>
            <article>
              <h4>Non-executable boundary</h4>
              <div class="draft-summary">
                <p>This is pre-execution review evidence. It is not a generated file, and it will not be sent to customers.</p>
                <small>read model only: true / no export, download, send, sync, apply, or file write action is available</small>
                <small>real file created: false / disk report written: false / platform write performed: false / real model called: false / vector store written: false / external hooks called: false</small>
              </div>
            </article>
          </div>
        </article>
      `,
    )
    .join("");

const renderReportExportPreflightCheckedSteps = (preflight) =>
  preflight.checked_steps
    .map(
      (step) => `
        <li>
          <div>
            <strong>${escapeHtml(step.step_key.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(step.check_status.replaceAll("_", " "))}
          </div>
          <small>source status: ${escapeHtml(step.source_status.replaceAll("_", " "))} / reference: ${escapeHtml(step.reference_id || "missing")}</small>
          <small>${escapeHtml(step.detail)}</small>
          <small>can trigger execution: false</small>
        </li>
      `,
    )
    .join("");

const renderReportExportPreflightFailureReasons = (preflight) =>
  preflight.failure_reasons.length > 0
    ? preflight.failure_reasons
        .map(
          (reason) => `
            <li>
              <div>
                <strong>${escapeHtml(reason.reason_key)}</strong>
                ${renderSourceBadge(reason.severity)}
              </div>
              <small>source: ${escapeHtml(reason.source_step)} / ${escapeHtml(reason.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No deterministic failure reason blocks this future preflight state.</small></li>";

const renderReportExportPreflightManualActions = (preflight) =>
  preflight.manual_actions_required.length > 0
    ? preflight.manual_actions_required
        .map(
          (action) => `
            <li>
              <div>
                <strong>${escapeHtml(action.action_key.replaceAll("_", " "))}</strong>
                ${renderSourceBadge(action.action_status.replaceAll("_", " "))}
              </div>
              <small>${escapeHtml(action.detail)}</small>
              <small>can trigger execution: false</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No manual action is required by this preflight read model beyond future execution recheck policy.</small></li>";

const renderReportExportPreflightBlockingRisks = (preflight) =>
  preflight.blocking_risk_items.length > 0
    ? preflight.blocking_risk_items
        .map(
          (risk) => `
            <li>
              <div>
                <strong>${escapeHtml(risk.risk_key)}</strong>
                ${renderSourceBadge(risk.severity)}
              </div>
              <small>source: ${escapeHtml(risk.source_step)} / ${escapeHtml(risk.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No blocking risk item is reported by this preflight view.</small></li>";

const renderReportExportExecutionPreflightRows = () =>
  reportExportExecutionPreflightRows.preflights
    .map(
      (preflight) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(preflight.export_execution_preflight_id)}</strong>
            ${renderSourceBadge(preflight.preflight_status.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(preflight.boundary_label)} This is a future real-export preflight only; it is not an already created report file and it sends nothing to customers.</p>
          <small>source evidence package: ${escapeHtml(preflight.export_audit_evidence_package_id)} / executable now: false / file generation started: false</small>
          <small>failure reasons: ${escapeHtml(preflight.failure_reasons.length)} / manual actions: ${escapeHtml(preflight.manual_actions_required.length)} / blocking risks: ${escapeHtml(preflight.blocking_risk_items.length)}</small>
          <div class="workbench-columns">
            <article>
              <h4>Checked steps</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportPreflightCheckedSteps(preflight)}
              </ul>
            </article>
            <article>
              <h4>Failure reasons</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportPreflightFailureReasons(preflight)}
              </ul>
            </article>
          </div>
          <div class="workbench-columns">
            <article>
              <h4>Manual actions</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportPreflightManualActions(preflight)}
              </ul>
            </article>
            <article>
              <h4>Blocking risk items</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportPreflightBlockingRisks(preflight)}
              </ul>
            </article>
          </div>
          <div class="draft-summary">
            <p>预检 ready 仍不等于真实导出。本区域没有 export、download、send、sync、apply 按钮、API、队列任务、后台 worker、文件路径或下载地址。</p>
            <small>real file created: false / disk report written: false / platform write performed: false / real model called: false / vector store written: false / external hooks called: false</small>
          </div>
        </article>
      `,
    )
    .join("");

const renderReportExportExecutionRequestBlockingReasons = (request) =>
  request.blocking_reasons.length > 0
    ? request.blocking_reasons
        .map(
          (reason) => `
            <li>
              <div>
                <strong>${escapeHtml(reason.reason_key)}</strong>
                ${renderSourceBadge(reason.severity)}
              </div>
              <small>source: ${escapeHtml(reason.source_step)} / ${escapeHtml(reason.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No blocking reason is recorded for this placeholder; it still cannot execute now.</small></li>";

const renderReportExportExecutionRequestRows = () =>
  reportExportExecutionRequestRows.requests
    .map(
      (request) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(request.export_execution_request_id)}</strong>
            ${renderSourceBadge(request.request_status.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(request.boundary_label)} This is an application placeholder, not a queued task; it will not generate a file, download anything, send to customers, sync a platform, or apply learning.</p>
          <small>requested by: ${escapeHtml(request.requested_by)} / reason: ${escapeHtml(request.request_reason)}</small>
          <small>second authorization required: ${request.second_authorization_required ? "true" : "false"} / authorization status: ${escapeHtml(request.authorization_status.replaceAll("_", " "))}</small>
          <small>source preflight: ${escapeHtml(request.export_execution_preflight_id)} / preflight status at request: ${escapeHtml(request.preflight_status_at_request.replaceAll("_", " "))}</small>
          <small>execution lock: ${escapeHtml(request.execution_lock.status.replaceAll("_", " "))} / executable now: false / file generation started: false</small>
          <div class="workbench-columns">
            <article>
              <h4>Execution lock</h4>
              <div class="draft-summary">
                <p>${escapeHtml(request.execution_lock.label)}</p>
                <small>tenant/preflight/request/authorization/risk recheck required: ${request.execution_lock.requires_tenant_preflight_request_authorization_risk_recheck ? "true" : "false"}</small>
                <small>placeholder only: true / no queued task / no report file / no customer send</small>
              </div>
            </article>
            <article>
              <h4>Blocking reasons</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportExecutionRequestBlockingReasons(request)}
              </ul>
            </article>
          </div>
          <div class="draft-summary">
            <p>这是导出执行申请占位，不是已排队任务，不会生成文件，也不会发送给客户。即使申请记录存在，当前也必须 executable_now=false，并且未来真实导出前必须重新核验和二次人工授权。</p>
            <small>export job created: false / queue record created: false / worker started: false / real file created: false / disk report written: false / platform write performed: false</small>
          </div>
        </article>
      `,
    )
    .join("");

const renderLearningReportExportExecutionRequestPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-execution-request-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.25 Export Execution Request</p>
        <h3 id="report-export-execution-request-title">导出执行申请占位与二次授权闸门</h3>
      </div>
      <span>placeholder gate only; no queued task, no generated file, no download, no customer send</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(demoReportExportExecutionRequest?.request.export_execution_request_id ?? "no_request")}</strong>
        ${renderSourceBadge(demoReportExportExecutionRequest?.request.request_status.replaceAll("_", " ") ?? "missing")}
      </div>
      <p>这是申请占位，不是已排队任务，不会生成文件，也不会发送给客户。二次人工授权要求只记录为门禁状态和 execution lock，不能触发真实导出、下载、同步、发送或学习生效。</p>
      <small>tenant: ${escapeHtml(reportExportExecutionRequestRows.tenant_id)} / requests: ${escapeHtml(reportExportExecutionRequestRows.requests.length)} / placeholder only: true / executable now: false</small>
      <small>requested by: ${escapeHtml(demoReportExportExecutionRequest?.request.requested_by ?? "none")} / second authorization: ${escapeHtml(demoReportExportExecutionRequest?.request.authorization_status.replaceAll("_", " ") ?? "none")} / source preflight: ${escapeHtml(demoReportExportExecutionRequest?.request.export_execution_preflight_id ?? "none")}</small>
    </div>
    <div class="draft-grid" aria-label="Report export execution request placeholder summary">
      ${renderQueueEntry({
        label: "Request status",
        count:
          demoReportExportExecutionRequest?.request.request_status.replaceAll(
            "_",
            " ",
          ) ?? "missing",
        description: "placeholder gate only",
      })}
      ${renderQueueEntry({
        label: "Second authorization",
        count: demoReportExportExecutionRequest?.request.second_authorization_required
          ? "required"
          : "not required",
        description: "no authorization execution",
      })}
      ${renderQueueEntry({
        label: "Execution lock",
        count: demoReportExportExecutionRequest?.request.execution_lock.status.replaceAll(
          "_",
          " ",
        ) ?? "missing",
        description: "future recheck",
      })}
      ${renderQueueEntry({
        label: "Executable now",
        count: "false",
        description: "no real export",
      })}
    </div>
    <div class="proposal-list">
      ${renderReportExportExecutionRequestRows()}
    </div>
  </section>
`;

const renderReportExportExecutionAuthorizationBlockingReasons = (
  authorization,
) =>
  authorization.blocking_reasons.length > 0
    ? authorization.blocking_reasons
        .map(
          (reason) => `
            <li>
              <div>
                <strong>${escapeHtml(reason.reason_key)}</strong>
                ${renderSourceBadge(reason.severity)}
              </div>
              <small>source: ${escapeHtml(reason.source_step)} / ${escapeHtml(reason.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No blocking reason is recorded for this authorization decision; it still cannot execute now.</small></li>";

const renderReportExportExecutionAuthorizationRows = () =>
  reportExportExecutionAuthorizationRows.authorizations
    .map(
      (authorization) => `
        <article class="proposal-card">
          <div>
            <strong>${escapeHtml(authorization.export_execution_authorization_id)}</strong>
            ${renderSourceBadge(authorization.authorization_decision.replaceAll("_", " "))}
          </div>
          <p>${escapeHtml(authorization.boundary_label)} Authorization is not a queued task, does not generate a file, and does not send anything to customers.</p>
          <small>authorized by: ${escapeHtml(authorization.authorized_by)} / reason: ${escapeHtml(authorization.authorization_reason)}</small>
          <small>risk acknowledged: ${authorization.risk_acknowledged ? "true" : "false"} / source request: ${escapeHtml(authorization.export_execution_request_id)}</small>
          <small>request status at decision: ${escapeHtml(authorization.request_status_at_decision.replaceAll("_", " "))} / prior authorization status: ${escapeHtml(authorization.authorization_status_at_decision.replaceAll("_", " "))}</small>
          <small>execution lock: ${escapeHtml(authorization.execution_lock.status.replaceAll("_", " "))} / executable now: false / file generation started: false</small>
          <div class="workbench-columns">
            <article>
              <h4>Execution lock audit</h4>
              <div class="draft-summary">
                <p>${escapeHtml(authorization.execution_lock.label)}</p>
                <small>tenant/preflight/request/authorization/environment recheck required: ${authorization.execution_lock.requires_tenant_preflight_request_authorization_environment_recheck ? "true" : "false"}</small>
                <small>authorization gate only: true / no job id / no queue / no file / no customer send</small>
              </div>
            </article>
            <article>
              <h4>Blocking or rejection reasons</h4>
              <ul class="conversation-list evidence-steps">
                ${renderReportExportExecutionAuthorizationBlockingReasons(authorization)}
              </ul>
            </article>
          </div>
          <div class="draft-summary">
            <p>Second human authorization only records a gate decision and execution-lock audit. Even authorize-for-future-execution keeps executable_now=false and does not create a job id, queue entry, worker, report file, download URL, platform sync, customer send, or learning application.</p>
            <small>export job created: false / queue record created: false / worker started: false / real file created: false / disk report written: false / platform write performed: false</small>
          </div>
        </article>
      `,
    )
    .join("");

const renderLearningReportExportExecutionAuthorizationPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-execution-authorization-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.26 Export Execution Authorization</p>
        <h3 id="report-export-execution-authorization-title">Second human authorization decision and execution-lock audit</h3>
      </div>
      <span>authorization gate only; no job id, no queue, no generated file, no download, no customer send</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(demoReportExportExecutionAuthorization?.authorization.export_execution_authorization_id ?? "no_authorization")}</strong>
        ${renderSourceBadge(demoReportExportExecutionAuthorization?.authorization.authorization_decision.replaceAll("_", " ") ?? "missing")}
      </div>
      <p>This section records the second manual authorization decision, authorized user, risk acknowledgement, execution lock, and blocking notes. Authorization approval is not a queued task, will not generate files, and will not send anything to customers.</p>
      <small>tenant: ${escapeHtml(reportExportExecutionAuthorizationRows.tenant_id)} / authorizations: ${escapeHtml(reportExportExecutionAuthorizationRows.authorizations.length)} / gate only: true / executable now: false</small>
      <small>authorized by: ${escapeHtml(demoReportExportExecutionAuthorization?.authorization.authorized_by ?? "none")} / risk acknowledged: ${demoReportExportExecutionAuthorization?.authorization.risk_acknowledged ? "true" : "false"} / source request: ${escapeHtml(demoReportExportExecutionAuthorization?.authorization.export_execution_request_id ?? "none")}</small>
    </div>
    <div class="draft-grid" aria-label="Report export execution authorization summary">
      ${renderQueueEntry({
        label: "Authorization decision",
        count:
          demoReportExportExecutionAuthorization?.authorization.authorization_decision.replaceAll(
            "_",
            " ",
          ) ?? "missing",
        description: "audit gate only",
      })}
      ${renderQueueEntry({
        label: "Risk acknowledged",
        count: demoReportExportExecutionAuthorization?.authorization.risk_acknowledged
          ? "true"
          : "false",
        description: "manual audit flag",
      })}
      ${renderQueueEntry({
        label: "Execution lock",
        count: demoReportExportExecutionAuthorization?.authorization.execution_lock.status.replaceAll(
          "_",
          " ",
        ) ?? "missing",
        description: "future recheck",
      })}
      ${renderQueueEntry({
        label: "Executable now",
        count: "false",
        description: "no real export",
      })}
    </div>
    <div class="proposal-list">
      ${renderReportExportExecutionAuthorizationRows()}
    </div>
  </section>
`;

const renderAuthorizationSnapshotEvidenceSteps = () =>
  reportExportAuthorizationEvidenceSnapshot.snapshot.evidence_steps
    .map(
      (step) => `
        <li>
          <div>
            <strong>${escapeHtml(step.step_key.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(step.status.replaceAll("_", " "))}
          </div>
          <small>reference: ${escapeHtml(step.reference_id || "missing")} / actor: ${escapeHtml(step.actor || "none")} / risk acknowledged: ${step.risk_acknowledged ? "true" : "false"}</small>
          <small>${escapeHtml(step.reason)}</small>
          <small>execution lock: ${escapeHtml(step.execution_lock?.status?.replaceAll("_", " ") ?? "none")}</small>
        </li>
      `,
    )
    .join("");

const renderAuthorizationSnapshotMissingSteps = () =>
  reportExportAuthorizationEvidenceSnapshot.snapshot.missing_steps.length > 0
    ? reportExportAuthorizationEvidenceSnapshot.snapshot.missing_steps
        .map(
          (step) => `
            <li>
              <div>
                <strong>${escapeHtml(step.replaceAll("_", " "))}</strong>
                ${renderSourceBadge("missing")}
              </div>
              <small>Reported only in the final read-only snapshot; no replacement record is created.</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No missing authorization-chain step is reported.</small></li>";

const renderAuthorizationSnapshotRiskItems = () =>
  reportExportAuthorizationEvidenceSnapshot.snapshot.risk_items.length > 0
    ? reportExportAuthorizationEvidenceSnapshot.snapshot.risk_items
        .map(
          (risk) => `
            <li>
              <div>
                <strong>${escapeHtml(risk.risk_key)}</strong>
                ${renderSourceBadge(risk.severity)}
              </div>
              <small>source: ${escapeHtml(risk.source_step)} / ${escapeHtml(risk.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No risk item is reported; final review still cannot execute export now.</small></li>";

const renderAuthorizationSnapshotFinalChecks = () =>
  reportExportAuthorizationEvidenceSnapshot.snapshot.final_readiness_checks
    .map(
      (check) => `
        <li>
          <div>
            <strong>${escapeHtml(check.label)}</strong>
            ${renderSourceBadge(check.check_status.replaceAll("_", " "))}
          </div>
          <small>${escapeHtml(check.detail)}</small>
          <small>can trigger execution: false</small>
        </li>
      `,
    )
    .join("");

const renderLearningReportExportAuthorizationEvidenceSnapshotPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-authorization-snapshot-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.27 Export Authorization Evidence Snapshot</p>
        <h3 id="report-export-authorization-snapshot-title">Export authorization evidence package and final read-only acceptance snapshot</h3>
      </div>
      <span>final read-only acceptance; no queued task, no generated file, no download, no customer send</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.export_authorization_evidence_snapshot_id)}</strong>
        ${renderSourceBadge(reportExportAuthorizationEvidenceSnapshot.snapshot.snapshot_status.replaceAll("_", " "))}
      </div>
      <p>${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.boundary_label)} This is final read-only acceptance, not a queued task. It will not generate a report file, download anything, send to customers, sync platforms, or apply learning proposals.</p>
      <small>tenant: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.tenant_id)} / read model only: true / final read-only acceptance only: true / executable now: false</small>
      <small>preview: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.report_preview_id || "missing")} / request: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.report_export_request_id || "missing")} / plan: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.export_plan_id || "missing")}</small>
      <small>audit package: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.export_audit_evidence_package_id || "missing")} / preflight: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.export_execution_preflight_id || "missing")} / execution request: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.export_execution_request_id || "missing")} / authorization: ${escapeHtml(reportExportAuthorizationEvidenceSnapshot.snapshot.export_execution_authorization_id || "missing")}</small>
    </div>
    <div class="draft-grid" aria-label="Report export authorization evidence snapshot summary">
      ${renderQueueEntry({
        label: "Snapshot status",
        count:
          reportExportAuthorizationEvidenceSnapshot.snapshot.snapshot_status.replaceAll(
            "_",
            " ",
          ),
        description: "final read-only acceptance",
      })}
      ${renderQueueEntry({
        label: "Evidence steps",
        count:
          reportExportAuthorizationEvidenceSnapshot.snapshot.evidence_steps.length,
        description: "read-only chain",
      })}
      ${renderQueueEntry({
        label: "Missing steps",
        count:
          reportExportAuthorizationEvidenceSnapshot.snapshot.missing_steps.length,
        description: "reported only",
      })}
      ${renderQueueEntry({
        label: "Executable now",
        count: "false",
        description: "no real export",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Evidence steps</h4>
        <ul class="conversation-list evidence-steps">
          ${renderAuthorizationSnapshotEvidenceSteps()}
        </ul>
      </article>
      <article>
        <h4>Missing steps</h4>
        <ul class="conversation-list evidence-steps">
          ${renderAuthorizationSnapshotMissingSteps()}
        </ul>
      </article>
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Risk items</h4>
        <ul class="conversation-list evidence-steps">
          ${renderAuthorizationSnapshotRiskItems()}
        </ul>
      </article>
      <article>
        <h4>Final readiness checks</h4>
        <ul class="conversation-list evidence-steps">
          ${renderAuthorizationSnapshotFinalChecks()}
        </ul>
      </article>
    </div>
    <div class="draft-summary">
      <p>This final snapshot only proves the authorization-chain evidence is ready for internal review. It is not an export action, not a background job, not a queue entry, and not customer delivery.</p>
      <small>export job created: false / queue record created: false / worker started: false / real file created: false / disk report written: false / platform write performed: false</small>
    </div>
  </section>
`;

const renderHandoffOverviewSections = () =>
  reportExportHandoffOverview.overview.handoff_sections
    .map(
      (section) => `
        <li>
          <div>
            <strong>${escapeHtml(section.title)}</strong>
            ${renderSourceBadge(section.section_status.replaceAll("_", " "))}
          </div>
          <small>${escapeHtml(section.summary)}</small>
          <small>items: ${escapeHtml(section.items.length)} / can trigger execution: false</small>
        </li>
      `,
    )
    .join("");

const renderHandoffInternalActions = () =>
  reportExportHandoffOverview.overview.internal_actions_required
    .map(
      (action) => `
        <li>
          <div>
            <strong>${escapeHtml(action.action_key.replaceAll("_", " "))}</strong>
            ${renderSourceBadge(action.action_status.replaceAll("_", " "))}
          </div>
          <small>source: ${escapeHtml(action.source_step)} / ${escapeHtml(action.detail)}</small>
          <small>can trigger execution: false</small>
        </li>
      `,
    )
    .join("");

const renderHandoffRiskSummary = () =>
  reportExportHandoffOverview.overview.risk_summary.items.length > 0
    ? reportExportHandoffOverview.overview.risk_summary.items
        .map(
          (risk) => `
            <li>
              <div>
                <strong>${escapeHtml(risk.risk_key)}</strong>
                ${renderSourceBadge(risk.severity)}
              </div>
              <small>source: ${escapeHtml(risk.source_step)} / ${escapeHtml(risk.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No handoff risk item is reported; this overview still cannot execute export or customer delivery.</small></li>";

const renderHandoffOperatorNotes = () =>
  reportExportHandoffOverview.overview.operator_notes
    .map(
      (note) => `
        <li>
          <div>
            <strong>${escapeHtml(note.note_key.replaceAll("_", " "))}</strong>
            ${renderSourceBadge("read only")}
          </div>
          <small>${escapeHtml(note.detail)}</small>
        </li>
      `,
    )
    .join("");

const renderLearningReportExportHandoffOverviewPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-handoff-overview-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.28 Handoff Overview</p>
        <h3 id="report-export-handoff-overview-title">Final acceptance snapshot handoff overview and internal handoff notes</h3>
      </div>
      <span>read-only handoff notes; no report file, no task, no customer send</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(reportExportHandoffOverview.overview.export_handoff_overview_id)}</strong>
        ${renderSourceBadge(reportExportHandoffOverview.overview.handoff_status.replaceAll("_", " "))}
      </div>
      <p>${escapeHtml(reportExportHandoffOverview.overview.merchant_visible_summary.summary_text)}</p>
      <p>${escapeHtml(reportExportHandoffOverview.overview.boundary_label)} This is a delivery overview and internal handoff note view, not a generated delivery file and not a customer-send action.</p>
      <small>tenant: ${escapeHtml(reportExportHandoffOverview.tenant_id)} / source snapshot: ${escapeHtml(reportExportHandoffOverview.overview.export_authorization_evidence_snapshot_id || "missing")} / executable now: false</small>
      <small>read model only: true / handoff overview only: true / file generation started: false / export job created: false / queue record created: false / worker started: false</small>
    </div>
    <div class="draft-grid" aria-label="Report export handoff overview summary">
      ${renderQueueEntry({
        label: "Handoff status",
        count:
          reportExportHandoffOverview.overview.handoff_status.replaceAll(
            "_",
            " ",
          ),
        description: "internal review",
      })}
      ${renderQueueEntry({
        label: "Sections",
        count: reportExportHandoffOverview.overview.handoff_sections.length,
        description: "read-only",
      })}
      ${renderQueueEntry({
        label: "Internal actions",
        count:
          reportExportHandoffOverview.overview.internal_actions_required.length,
        description: "manual only",
      })}
      ${renderQueueEntry({
        label: "Executable now",
        count: "false",
        description: "no real export",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Handoff sections</h4>
        <ul class="conversation-list evidence-steps">
          ${renderHandoffOverviewSections()}
        </ul>
      </article>
      <article>
        <h4>Operator notes</h4>
        <ul class="conversation-list evidence-steps">
          ${renderHandoffOperatorNotes()}
        </ul>
      </article>
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Internal actions required</h4>
        <ul class="conversation-list evidence-steps">
          ${renderHandoffInternalActions()}
        </ul>
      </article>
      <article>
        <h4>Risk summary</h4>
        <ul class="conversation-list evidence-steps">
          ${renderHandoffRiskSummary()}
        </ul>
      </article>
    </div>
    <div class="draft-summary">
      <p>This area is a final acceptance snapshot delivery overview and internal handoff note. It is not a generated report file, will not be sent to a customer, will not sync a platform, and will not apply a learning proposal.</p>
      <small>real file created: false / disk report written: false / platform write performed: false / real model network called: false / vector store written: false / external hooks called: false</small>
    </div>
  </section>
`;

const renderHandoffConfirmationReasons = (confirmation) =>
  confirmation.blocking_or_return_reasons.length > 0
    ? confirmation.blocking_or_return_reasons
        .map(
          (reason) => `
            <li>
              <div>
                <strong>${escapeHtml(reason.reason_key)}</strong>
                ${renderSourceBadge(reason.severity)}
              </div>
              <small>source: ${escapeHtml(reason.source_step)} / ${escapeHtml(reason.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No blocking or return reason is recorded for this gate decision. Delivery is still unavailable now.</small></li>";

const renderLearningReportExportHandoffConfirmationPanel = () => {
  const confirmation =
    reportExportHandoffConfirmationRows.confirmations[0] ??
    demoReportExportHandoffConfirmation?.confirmation;

  if (!confirmation) {
    return `
    <section class="workbench-panel" aria-labelledby="report-export-handoff-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.29 Handoff Confirmation</p>
          <h3 id="report-export-handoff-confirmation-title">Handoff overview confirmation record and non-delivery protection</h3>
        </div>
        <span>waiting; no delivery file, no task, no customer send</span>
      </div>
      <div class="draft-summary">
        <p>No handoff confirmation record was created because the frozen delivery chain is not complete. This is a visible blocked/waiting state, not a UI crash.</p>
        <small>deliverable now: false / executable now: false / confirmation gate only: false / no real export actions available: true</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="report-export-handoff-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.29 Handoff Confirmation</p>
          <h3 id="report-export-handoff-confirmation-title">Handoff overview confirmation record and non-delivery protection</h3>
        </div>
        <span>confirmation gate only; no delivery file, no task, no customer send</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(confirmation.export_handoff_confirmation_id)}</strong>
          ${renderSourceBadge(confirmation.confirmation_decision.replaceAll("_", " "))}
        </div>
        <p>${escapeHtml(confirmation.boundary_label)} Confirmation means internal gate review only; it is not a generated delivery file and will not be sent to customers.</p>
        <small>tenant: ${escapeHtml(confirmation.tenant_id)} / source overview: ${escapeHtml(confirmation.export_handoff_overview_id)} / confirmed by: ${escapeHtml(confirmation.confirmed_by)}</small>
        <small>reason: ${escapeHtml(confirmation.confirmation_reason)} / created: ${escapeHtml(confirmation.created_at)}</small>
        <small>deliverable now: false / executable now: false / confirmation gate only: true / no real export actions available: true</small>
      </div>
      <div class="draft-grid" aria-label="Report export handoff confirmation summary">
        ${renderQueueEntry({
          label: "Decision",
          count: confirmation.confirmation_decision.replaceAll("_", " "),
          description: "gate record",
        })}
        ${renderQueueEntry({
          label: "Merchant summary",
          count: confirmation.merchant_summary_acknowledged ? "acknowledged" : "not acknowledged",
          description: "required before future review",
        })}
        ${renderQueueEntry({
          label: "Risk",
          count: confirmation.risk_acknowledged ? "acknowledged" : "not acknowledged",
          description: "required before future review",
        })}
        ${renderQueueEntry({
          label: "Deliverable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Delivery lock</h4>
          <div class="draft-summary">
            <small>status: ${escapeHtml(confirmation.delivery_lock?.status ?? "missing")}</small>
            <small>locked: ${confirmation.delivery_lock?.locked === true ? "true" : "false"} / blocking reasons: ${escapeHtml(confirmation.delivery_lock?.blocking_reason_count ?? confirmation.blocking_or_return_reasons.length)}</small>
            <small>${escapeHtml(confirmation.delivery_lock?.label ?? "Delivery lock is missing; this gate cannot support future delivery review.")}</small>
          </div>
        </article>
        <article>
          <h4>Non-delivery protection</h4>
          <div class="draft-summary">
            <small>confirmation does not generate file: true / confirmation does not send customer: true / confirmation does not create task: true</small>
            <small>real file created: false / disk report written: false / export job created: false / queue record created: false / worker started: false</small>
            <small>platform write performed: false / real model network called: false / vector store written: false / external hooks called: false</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Blocking or return reasons</h4>
          <ul class="conversation-list evidence-steps">
            ${renderHandoffConfirmationReasons(confirmation)}
          </ul>
        </article>
        <article>
          <h4>Source overview summary</h4>
          <div class="draft-summary">
            <small>visible: ${confirmation.source_handoff_overview_visible ? "true" : "false"} / status: ${escapeHtml(confirmation.source_handoff_overview_summary?.handoff_status ?? confirmation.handoff_status_at_decision)}</small>
            <small>risk count: ${escapeHtml(confirmation.source_handoff_overview_summary?.risk_count ?? 0)} / high risk count: ${escapeHtml(confirmation.source_handoff_overview_summary?.high_risk_count ?? 0)}</small>
            <small>${escapeHtml(confirmation.source_handoff_overview_summary?.merchant_summary_text ?? "Source overview is not visible in this read model.")}</small>
          </div>
        </article>
      </div>
      <div class="draft-summary">
        <p>确认通过不等于已生成交付文件，不会发送给客户，也不会创建后台任务、队列、下载地址、平台同步或学习提案生效写入。</p>
      </div>
    </section>
  `;
};

const renderCustomerDeliveryMethodReasons = (confirmation) =>
  confirmation.waiting_or_blocking_reasons.length > 0
    ? confirmation.waiting_or_blocking_reasons
        .map(
          (reason) => `
            <li>
              <div>
                <strong>${escapeHtml(reason.reason_key)}</strong>
                ${renderSourceBadge(reason.severity)}
              </div>
              <small>source: ${escapeHtml(reason.source_step)} / ${escapeHtml(reason.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No waiting or blocking reason is recorded. This placeholder still cannot deliver now.</small></li>";

const renderCustomerDeliveryMethodConfirmationPanel = () => {
  const confirmation =
    customerDeliveryMethodConfirmationRows.confirmations[0] ??
    demoCustomerDeliveryMethodConfirmation?.confirmation;

  if (!confirmation) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-delivery-method-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.30 Customer Method Placeholder</p>
          <h3 id="customer-delivery-method-title">Customer delivery method confirmation placeholder and pre-delivery review note</h3>
        </div>
        <span>waiting; no attachment, no customer send, no download link</span>
      </div>
      <div class="draft-summary">
        <p>No customer delivery method confirmation was created because the upstream handoff gate is not complete. The customer delivery path remains blocked and read-only.</p>
        <small>deliverable now: false / executable now: false / placeholder only: false / no real delivery actions available: true</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-delivery-method-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.30 Customer Method Placeholder</p>
          <h3 id="customer-delivery-method-title">Customer delivery method confirmation placeholder and pre-delivery review note</h3>
        </div>
        <span>method placeholder only; no attachment, no customer send, no download link</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(confirmation.customer_delivery_method_confirmation_id)}</strong>
          ${renderSourceBadge(confirmation.delivery_method_status.replaceAll("_", " "))}
        </div>
        <p>这是客户交付方式确认占位和交付前复核说明，不会生成附件、不会发送客户、不会产生下载链接，也不会创建后台任务、队列、文件路径或平台同步。</p>
        <small>tenant: ${escapeHtml(confirmation.tenant_id)} / source handoff confirmation: ${escapeHtml(confirmation.export_handoff_confirmation_id)} / confirmed by: ${escapeHtml(confirmation.confirmed_by)}</small>
        <small>method type: ${escapeHtml(confirmation.delivery_method_type)} / reason: ${escapeHtml(confirmation.confirmation_reason)}</small>
        <small>deliverable now: false / executable now: false / placeholder only: true / created: ${escapeHtml(confirmation.created_at)}</small>
      </div>
      <div class="draft-grid" aria-label="Customer delivery method confirmation summary">
        ${renderQueueEntry({
          label: "Method status",
          count: confirmation.delivery_method_status.replaceAll("_", " "),
          description: "placeholder gate",
        })}
        ${renderQueueEntry({
          label: "Method type",
          count: confirmation.delivery_method_type.replaceAll("_", " "),
          description: "future review label",
        })}
        ${renderQueueEntry({
          label: "Contact",
          count: confirmation.customer_contact_reviewed ? "reviewed" : "not reviewed",
          description: "manual check",
        })}
        ${renderQueueEntry({
          label: "Instructions",
          count: confirmation.delivery_instructions_reviewed ? "reviewed" : "not reviewed",
          description: "manual check",
        })}
        ${renderQueueEntry({
          label: "Deliverable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Delivery lock</h4>
          <div class="draft-summary">
            <small>status: ${escapeHtml(confirmation.delivery_lock?.status ?? "missing")}</small>
            <small>locked: ${confirmation.delivery_lock?.locked === true ? "true" : "false"} / review reasons: ${escapeHtml(confirmation.delivery_lock?.review_reason_count ?? confirmation.waiting_or_blocking_reasons.length)}</small>
            <small>${escapeHtml(confirmation.delivery_lock?.label ?? "Delivery lock is missing; customer delivery method must remain blocked or waiting.")}</small>
          </div>
        </article>
        <article>
          <h4>Pre-delivery review</h4>
          <div class="draft-summary">
            <small>contact reviewed: ${confirmation.pre_delivery_review.customer_contact_reviewed ? "true" : "false"} / instructions reviewed: ${confirmation.pre_delivery_review.delivery_instructions_reviewed ? "true" : "false"}</small>
            <small>delivery lock: ${escapeHtml(confirmation.pre_delivery_review.delivery_lock_status)} / waiting or blocking reasons: ${escapeHtml(confirmation.pre_delivery_review.waiting_or_blocking_reason_count)}</small>
            <small>${escapeHtml(confirmation.pre_delivery_review.label)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Waiting or blocking reasons</h4>
          <ul class="conversation-list evidence-steps">
            ${renderCustomerDeliveryMethodReasons(confirmation)}
          </ul>
        </article>
        <article>
          <h4>Source handoff confirmation</h4>
          <div class="draft-summary">
            <small>visible: ${confirmation.source_handoff_confirmation_visible ? "true" : "false"} / decision: ${escapeHtml(confirmation.source_handoff_confirmation_summary?.confirmation_decision ?? confirmation.source_handoff_confirmation_decision)}</small>
            <small>source overview: ${escapeHtml(confirmation.source_handoff_confirmation_summary?.export_handoff_overview_id ?? confirmation.source_handoff_overview_id)} / source handoff status: ${escapeHtml(confirmation.source_handoff_confirmation_summary?.source_handoff_status ?? "unknown")}</small>
            <small>source delivery lock: ${escapeHtml(confirmation.source_handoff_confirmation_summary?.delivery_lock_status ?? "missing")} / source reasons: ${escapeHtml(confirmation.source_handoff_confirmation_summary?.blocking_or_return_reason_count ?? 0)}</small>
          </div>
        </article>
      </div>
      <div class="draft-summary">
        <p>即使客户交付方式确认通过，也必须保持 deliverable_now=false 和 executable_now=false；未来真实交付前仍必须再次核验客户联系方式、交付说明、方式占位、风险与交付锁。</p>
        <small>real file created: false / attachment created: false / customer link created: false / customer delivery task created: false / platform write performed: false</small>
      </div>
    </section>
  `;
};

const renderCustomerDeliveryMethodEvidenceSteps = (evidencePackage) =>
  evidencePackage.evidence_steps
    .map(
      (step) => `
        <li>
          <div>
            <strong>${escapeHtml(step.step_key)}</strong>
            ${renderSourceBadge(step.status.replaceAll("_", " "))}
          </div>
          <small>ready: ${step.ready ? "true" : "false"} / ref: ${escapeHtml(step.reference_id || "none")} / actor: ${escapeHtml(step.actor || "system")}</small>
          <small>${escapeHtml(step.detail)}</small>
        </li>
      `,
    )
    .join("");

const renderCustomerDeliveryMethodEvidenceRisks = (evidencePackage) =>
  evidencePackage.risk_items.length > 0
    ? evidencePackage.risk_items
        .map(
          (risk) => `
            <li>
              <div>
                <strong>${escapeHtml(risk.risk_key)}</strong>
                ${renderSourceBadge(risk.severity)}
              </div>
              <small>source: ${escapeHtml(risk.source_step)} / ${escapeHtml(risk.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No risk item is present. The package still cannot send, deliver, or execute now.</small></li>";

const renderCustomerDeliveryMethodPreSendChecks = (evidencePackage) =>
  evidencePackage.pre_send_checks
    .map(
      (check) => `
        <li>
          <div>
            <strong>${escapeHtml(check.check_key)}</strong>
            ${renderSourceBadge(check.check_status.replaceAll("_", " "))}
          </div>
          <small>can trigger send: false / delivery: false / execution: false</small>
          <small>${escapeHtml(check.detail)}</small>
        </li>
      `,
    )
    .join("");

const renderCustomerDeliveryMethodEvidencePackagePanel = () => {
  const evidencePackage =
    customerDeliveryMethodEvidencePackageRows.evidence_packages[0];

  return `
    <section class="workbench-panel" aria-labelledby="customer-delivery-method-evidence-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.31 Pre-Send Review Evidence</p>
          <h3 id="customer-delivery-method-evidence-title">Customer delivery method evidence package and non-sendable checks</h3>
        </div>
        <span>read-only review package; no send, no delivery, no download, no sync, no execution</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(evidencePackage.customer_delivery_method_evidence_package_id)}</strong>
          ${renderSourceBadge(evidencePackage.package_status.replaceAll("_", " "))}
        </div>
        <p>This package gathers the customer delivery method placeholder and upstream handoff evidence for pre-send review only. It reports missing evidence and risks without repairing records or creating customer-facing actions.</p>
        <small>tenant: ${escapeHtml(evidencePackage.tenant_id)} / method confirmation: ${escapeHtml(evidencePackage.customer_delivery_method_confirmation_id || "missing")} / source handoff confirmation: ${escapeHtml(evidencePackage.export_handoff_confirmation_id || "missing")}</small>
        <small>sendable now: false / deliverable now: false / executable now: false / created: ${escapeHtml(evidencePackage.created_at)}</small>
      </div>
      <div class="draft-grid" aria-label="Customer delivery method evidence package summary">
        ${renderQueueEntry({
          label: "Package status",
          count: evidencePackage.package_status.replaceAll("_", " "),
          description: "review only",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: evidencePackage.missing_steps.length,
          description: "reported only",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: evidencePackage.risk_items.length,
          description: "blocks send",
        })}
        ${renderQueueEntry({
          label: "Sendable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Evidence steps</h4>
          <ul class="conversation-list evidence-steps">
            ${renderCustomerDeliveryMethodEvidenceSteps(evidencePackage)}
          </ul>
        </article>
        <article>
          <h4>Missing steps</h4>
          <div class="draft-summary">
            <small>${escapeHtml(evidencePackage.missing_steps.join(", ") || "none")}</small>
            <small>Missing steps are shown for staff review only; this view does not create replacement confirmations, locks, or customer delivery records.</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Risk items</h4>
          <ul class="conversation-list evidence-steps">
            ${renderCustomerDeliveryMethodEvidenceRisks(evidencePackage)}
          </ul>
        </article>
        <article>
          <h4>Pre-send checks</h4>
          <ul class="conversation-list evidence-steps">
            ${renderCustomerDeliveryMethodPreSendChecks(evidencePackage)}
          </ul>
        </article>
      </div>
      <div class="draft-summary">
        <p>Even when the package is ready for pre-send review, this workbench keeps sendable_now=false, deliverable_now=false, and executable_now=false. It cannot generate attachments, create customer links, start jobs, write files, download, sync a platform, or contact customers.</p>
      </div>
    </section>
  `;
};

const renderPreSendReviewBlockingReasons = (confirmation) =>
  confirmation.blocking_reasons.length > 0
    ? confirmation.blocking_reasons
        .map(
          (reason) => `
            <li>
              <div>
                <strong>${escapeHtml(reason.reason_key)}</strong>
                ${renderSourceBadge(reason.severity)}
              </div>
              <small>source: ${escapeHtml(reason.source_step)} / ${escapeHtml(reason.detail)}</small>
            </li>
          `,
        )
        .join("")
    : "<li><small>No blocking reason is recorded. This still remains non-sendable and non-executable.</small></li>";

const renderPreSendReviewConfirmationPanel = () => {
  const confirmation = preSendReviewConfirmationRows.confirmations[0];

  if (!confirmation) {
    return `
    <section class="workbench-panel" aria-labelledby="pre-send-review-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.32 Pre-Send Review Gate</p>
          <h3 id="pre-send-review-confirmation-title">Pre-send review confirmation record and non-sendable lock</h3>
        </div>
        <span>waiting; no send, no delivery, no download, no sync, no execution</span>
      </div>
      <div class="draft-summary">
        <p>No pre-send review confirmation was created because the customer delivery evidence package is not ready. The path remains non-sendable and read-only.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / lock recorded: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="pre-send-review-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.32 Pre-Send Review Gate</p>
          <h3 id="pre-send-review-confirmation-title">Pre-send review confirmation record and non-sendable lock</h3>
        </div>
        <span>gate record only; no send, no delivery, no download, no sync, no execution</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(confirmation.pre_send_review_confirmation_id)}</strong>
          ${renderSourceBadge(confirmation.status.replaceAll("_", " "))}
        </div>
        <p>This confirmation records an internal decision for future pre-send review only. It never makes the package sendable, deliverable, executable, downloadable, synced, queued, or customer-facing.</p>
        <small>tenant: ${escapeHtml(confirmation.tenant_id)} / reviewer: ${escapeHtml(confirmation.reviewer_user_id)} / source package: ${escapeHtml(confirmation.customer_delivery_method_evidence_package_id)}</small>
        <small>decision: ${escapeHtml(confirmation.decision)} / reason: ${escapeHtml(confirmation.reason)}</small>
      </div>
      <div class="draft-grid" aria-label="Pre-send review confirmation summary">
        ${renderQueueEntry({
          label: "Decision",
          count: confirmation.decision.replaceAll("_", " "),
          description: "gate only",
        })}
        ${renderQueueEntry({
          label: "Lock",
          count: confirmation.lock_state?.status.replaceAll("_", " ") ?? "missing",
          description: "future recheck",
        })}
        ${renderQueueEntry({
          label: "Blocking reasons",
          count: confirmation.blocking_reasons.length,
          description: "manual gate notes",
        })}
        ${renderQueueEntry({
          label: "Sendable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Source evidence</h4>
          <div class="draft-summary">
            <small>visible: ${escapeHtml(confirmation.source_evidence_package_visible)} / package status: ${escapeHtml(confirmation.source_evidence_package_summary?.package_status ?? "missing")}</small>
            <small>missing steps: ${escapeHtml(confirmation.source_evidence_package_summary?.missing_step_count ?? 0)} / risk items: ${escapeHtml(confirmation.source_evidence_package_summary?.risk_item_count ?? 0)} / pre-send checks: ${escapeHtml(confirmation.source_evidence_package_summary?.pre_send_check_count ?? 0)}</small>
          </div>
        </article>
        <article>
          <h4>Lock state</h4>
          <div class="draft-summary">
            <small>${escapeHtml(confirmation.lock_state?.label ?? "No lock was recorded; this cannot confirm future pre-send review.")}</small>
            <small>risk acknowledged: ${escapeHtml(confirmation.risk_acknowledged)} / sendable now: false / deliverable now: false / executable now: false</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Blocking or return notes</h4>
          <ul class="conversation-list evidence-steps">
            ${renderPreSendReviewBlockingReasons(confirmation)}
          </ul>
        </article>
        <article>
          <h4>Unavailable actions</h4>
          <div class="draft-summary">
            <small>files: false / attachments: false / customer links: false / jobs: false / queues: false / workers: false</small>
            <small>platform write: false / real model call: false / training: false / vector write: false / external hooks: false</small>
          </div>
        </article>
      </div>
      <div class="draft-summary">
        <p>The demo gate ${escapeHtml(demoPreSendReviewConfirmation.confirmation.pre_send_review_confirmation_id)} is still only a confirmation record for future review. There is no send, download, delivery, sync, file generation, task queue, or customer-contact control in this workbench.</p>
      </div>
    </section>
  `;
};

const renderPreSendReviewEvidencePackagePanel = () => {
  const evidencePackage =
    preSendReviewEvidencePackageRows.evidence_packages[0];

  return `
    <section class="workbench-panel" aria-labelledby="pre-send-review-evidence-package-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.33 Pre-Send Review Preflight</p>
          <h3 id="pre-send-review-evidence-package-title">发送前复核确认链路证据包/不可发送预检</h3>
        </div>
        <span>read-only preflight view; no send, no delivery, no download, no sync, no execution</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(evidencePackage.pre_send_review_evidence_package_id)}</strong>
          ${renderSourceBadge(evidencePackage.package_status.replaceAll("_", " "))}
        </div>
        <p>This read model combines the Phase 2.31 evidence package and Phase 2.32 human confirmation gate. It only shows whether the chain is ready for internal pre-send review and why it remains non-sendable.</p>
        <small>tenant: ${escapeHtml(evidencePackage.tenant_id)} / confirmation: ${escapeHtml(evidencePackage.pre_send_review_confirmation_id || "missing")} / source package: ${escapeHtml(evidencePackage.customer_delivery_method_evidence_package_id || "missing")}</small>
        <small>sendable now: false / deliverable now: false / executable now: false / created: ${escapeHtml(evidencePackage.created_at)}</small>
      </div>
      <div class="draft-grid" aria-label="Pre-send review evidence package summary">
        ${renderQueueEntry({
          label: "Package status",
          count: evidencePackage.package_status.replaceAll("_", " "),
          description: "preflight only",
        })}
        ${renderQueueEntry({
          label: "Evidence steps",
          count: evidencePackage.evidence_steps.length,
          description: "confirmed chain",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: evidencePackage.missing_steps.length,
          description: "reported only",
        })}
        ${renderQueueEntry({
          label: "Sendable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Evidence steps</h4>
          <ul class="conversation-list evidence-steps">
            ${renderCustomerDeliveryMethodEvidenceSteps(evidencePackage)}
          </ul>
        </article>
        <article>
          <h4>Missing steps</h4>
          <div class="draft-summary">
            <small>${escapeHtml(evidencePackage.missing_steps.join(", ") || "none")}</small>
            <small>Missing steps are preflight findings only; this view does not create replacement evidence packages, confirmation gates, locks, messages, jobs, files, or customer actions.</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Risk items</h4>
          <ul class="conversation-list evidence-steps">
            ${renderCustomerDeliveryMethodEvidenceRisks(evidencePackage)}
          </ul>
        </article>
        <article>
          <h4>Pre-send preflight checks</h4>
          <ul class="conversation-list evidence-steps">
            ${renderCustomerDeliveryMethodPreSendChecks({
              pre_send_checks: evidencePackage.pre_send_preflight_checks,
            })}
          </ul>
        </article>
      </div>
      <div class="draft-summary">
        <p>不可发送说明：即使状态为 ready_for_internal_presend_review，也只是内部复核证据齐全；当前仍然 sendable_now=false、deliverable_now=false、executable_now=false，没有发送、下载、交付、同步、文件生成或任务队列入口。</p>
      </div>
    </section>
  `;
};

const renderCustomerSendRequestPanel = () => {
  const request = customerSendRequestRows.requests[0];

  if (!request) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-request-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.34 Customer Send Request Gate</p>
          <h3 id="customer-send-request-title">Customer send request placeholder and final human authorization gate</h3>
        </div>
        <span>waiting; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No customer send request placeholder was created because upstream pre-send evidence is not ready. The customer-send path remains blocked and read-only.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / no platform request: true</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-request-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.34 Customer Send Request Gate</p>
          <h3 id="customer-send-request-title">客户发送申请占位 / 最终人工授权闸门</h3>
        </div>
        <span>placeholder request only; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(request.customer_send_request_id)}</strong>
          ${renderSourceBadge(request.request_status.replaceAll("_", " "))}
        </div>
        <p>This record only reserves a future final human authorization path after the Phase 2.33 pre-send evidence package. It cannot send customer messages, create platform requests, create tasks, generate links, download files, or deliver anything.</p>
        <small>tenant: ${escapeHtml(request.tenant_id)} / source preflight: ${escapeHtml(request.pre_send_review_evidence_package_id)} / requested by: ${escapeHtml(request.requested_by)}</small>
        <small>demo request: ${escapeHtml(demoCustomerSendRequest?.request?.customer_send_request_id ?? "none")} / source visible: ${escapeHtml(request.source_pre_send_review_evidence_package_visible)}</small>
      </div>
      <div class="draft-grid" aria-label="Customer send request gate summary">
        ${renderQueueEntry({
          label: "Request status",
          count: request.request_status.replaceAll("_", " "),
          description: "authorization gate",
        })}
        ${renderQueueEntry({
          label: "Recipient reviewed",
          count: String(request.recipient_reviewed),
          description: "manual check",
        })}
        ${renderQueueEntry({
          label: "Preview reviewed",
          count: String(request.message_preview_reviewed),
          description: "manual check",
        })}
        ${renderQueueEntry({
          label: "Sendable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Gate details</h4>
          <div class="draft-summary">
            <small>申请原因：${escapeHtml(request.request_reason)}</small>
            <small>风险确认：${escapeHtml(request.risk_acknowledged)} / send lock：${escapeHtml(request.send_lock?.status ?? "missing")}</small>
            <small>来源预检状态：${escapeHtml(request.source_package_status)} / missing: ${escapeHtml(request.source_missing_step_count)} / risk: ${escapeHtml(request.source_risk_item_count)}</small>
          </div>
        </article>
        <article>
          <h4>Blocking or return reasons</h4>
          <ul class="conversation-list evidence-steps">
            ${
              request.blocking_reasons.length === 0
                ? `<li><span>${escapeHtml("none")}</span><small>Pending final authorization still cannot send, deliver, execute, queue, create links, or call a platform.</small></li>`
                : request.blocking_reasons
                    .map(
                      (reason) => `
                        <li>
                          <span>${escapeHtml(reason.reason_key)}</span>
                          <small>${escapeHtml(reason.severity)} / ${escapeHtml(reason.detail)}</small>
                        </li>
                      `,
                    )
                    .join("")
            }
          </ul>
        </article>
      </div>
      <div class="draft-summary">
        <p>不可发送说明：即使申请状态为 pending_final_send_authorization，也仍然 sendable_now=false、deliverable_now=false、executable_now=false；当前没有发送、下载、交付、同步、平台请求、文件生成、附件链接或任务队列入口。</p>
      </div>
    </section>
  `;
};

const renderCustomerSendAuthorizationDecisionPanel = () => {
  const decision =
    customerSendAuthorizationDecisionRows.authorization_decisions[0];

  if (!decision) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-authorization-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.35 Customer Send Final Authorization</p>
          <h3 id="customer-send-authorization-title">Customer send final authorization decision and non-send audit lock</h3>
        </div>
        <span>waiting; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No final customer-send authorization was recorded because the request gate is not ready. This remains a visible blocked/waiting state.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / audit lock recorded: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-authorization-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.35 Customer Send Final Authorization</p>
          <h3 id="customer-send-authorization-title">客户发送最终授权决策 / 不可发送审计锁</h3>
        </div>
        <span>decision and audit lock only; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(decision.customer_send_authorization_decision_id)}</strong>
          ${renderSourceBadge(decision.authorization_status.replaceAll("_", " "))}
        </div>
        <p>This record only captures the final human authorization decision and non-sendable audit lock for a Phase 2.34 customer send request. It cannot send customer messages, create platform requests, create tasks, generate links, download files, or deliver anything.</p>
        <small>tenant: ${escapeHtml(decision.tenant_id)} / source request: ${escapeHtml(decision.customer_send_request_id)} / authorized by: ${escapeHtml(decision.authorized_by)}</small>
        <small>demo decision: ${escapeHtml(demoCustomerSendAuthorizationDecision?.authorization_decision?.customer_send_authorization_decision_id ?? "none")} / source visible: ${escapeHtml(decision.source_customer_send_request_visible)}</small>
      </div>
      <div class="draft-grid" aria-label="Customer send authorization decision summary">
        ${renderQueueEntry({
          label: "Decision",
          count: decision.decision.replaceAll("_", " "),
          description: "human gate",
        })}
        ${renderQueueEntry({
          label: "Authorization status",
          count: decision.authorization_status.replaceAll("_", " "),
          description: "audit only",
        })}
        ${renderQueueEntry({
          label: "Risk acknowledged",
          count: String(decision.risk_acknowledged),
          description: "manual check",
        })}
        ${renderQueueEntry({
          label: "Sendable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Decision details</h4>
          <div class="draft-summary">
            <small>决策原因：${escapeHtml(decision.decision_reason)}</small>
            <small>audit lock：${escapeHtml(decision.audit_lock?.status ?? "missing")}</small>
            <small>send lock：${escapeHtml(decision.send_lock?.status ?? "missing")}</small>
            <small>source request status：${escapeHtml(decision.request_status_at_decision)} / recipient reviewed: ${escapeHtml(decision.source_request_recipient_reviewed)} / preview reviewed: ${escapeHtml(decision.source_request_message_preview_reviewed)}</small>
          </div>
        </article>
        <article>
          <h4>Blocking or audit reasons</h4>
          <ul class="conversation-list evidence-steps">
            ${
              decision.blocking_reasons.length === 0
                ? `<li><span>${escapeHtml("none")}</span><small>Authorized for future customer-send review still cannot send, deliver, execute, queue, create links, or call a platform.</small></li>`
                : decision.blocking_reasons
                    .map(
                      (reason) => `
                        <li>
                          <span>${escapeHtml(reason.reason_key)}</span>
                          <small>${escapeHtml(reason.severity)} / ${escapeHtml(reason.detail)}</small>
                        </li>
                      `,
                    )
                    .join("")
            }
          </ul>
        </article>
      </div>
      <div class="draft-summary">
        <p>不可发送说明：即使授权状态为 authorized_for_future_customer_send，也仍然 sendable_now=false、deliverable_now=false、executable_now=false；当前没有发送、下载、交付、同步、平台请求、文件生成、附件链接或任务队列入口。</p>
      </div>
    </section>
  `;
};

const renderCustomerSendAuthorizationSnapshotPanel = () => {
  const snapshot = customerSendAuthorizationSnapshotRows.snapshots[0];

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-auth-snapshot-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.36 Customer Send Authorization Snapshot</p>
          <h3 id="customer-send-auth-snapshot-title">客户发送授权链路证据包 / 最终只读发送验收快照</h3>
        </div>
        <span>final read-only snapshot; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(snapshot.customer_send_authorization_snapshot_id)}</strong>
          ${renderSourceBadge(snapshot.snapshot_status.replaceAll("_", " "))}
        </div>
        <p>This read-only snapshot aggregates the Phase 2.33 pre-send evidence package, Phase 2.34 customer send request, and Phase 2.35 final authorization decision. It only shows whether the authorization chain is complete and why it remains non-sendable.</p>
        <small>tenant: ${escapeHtml(snapshot.tenant_id)} / authorization: ${escapeHtml(snapshot.customer_send_authorization_decision_id || "missing")} / request: ${escapeHtml(snapshot.customer_send_request_id || "missing")} / pre-send evidence: ${escapeHtml(snapshot.pre_send_review_evidence_package_id || "missing")}</small>
      </div>
      <div class="draft-grid" aria-label="Customer send authorization snapshot summary">
        ${renderQueueEntry({
          label: "Snapshot status",
          count: snapshot.snapshot_status.replaceAll("_", " "),
          description: "read only",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: snapshot.missing_steps.length,
          description: "not repaired",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: snapshot.risk_items.length,
          description: "manual review",
        })}
        ${renderQueueEntry({
          label: "Sendable now",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Evidence steps</h4>
          <ul class="conversation-list evidence-steps">
            ${snapshot.evidence_steps
              .map(
                (step) => `
                  <li>
                    <span>${escapeHtml(step.step_key)} / ${escapeHtml(step.status)}</span>
                    <small>ready: ${escapeHtml(step.ready)} / ref: ${escapeHtml(step.reference_id || "none")}</small>
                    <small>${escapeHtml(step.detail)}</small>
                  </li>
                `,
              )
              .join("")}
          </ul>
        </article>
        <article>
          <h4>Missing and risk items</h4>
          <ul class="conversation-list evidence-steps">
            ${
              snapshot.missing_steps.length === 0
                ? `<li><span>${escapeHtml("missing: none")}</span><small>The chain is complete for internal review, but still cannot send, deliver, execute, queue, create links, or call a platform.</small></li>`
                : snapshot.missing_steps
                    .map(
                      (step) => `
                        <li>
                          <span>${escapeHtml(step)}</span>
                          <small>Missing evidence is reported only; no substitute record is created.</small>
                        </li>
                      `,
                    )
                    .join("")
            }
            ${
              snapshot.risk_items.length === 0
                ? `<li><span>${escapeHtml("risk: none")}</span><small>No risk item can unlock sending in this phase.</small></li>`
                : snapshot.risk_items
                    .map(
                      (risk) => `
                        <li>
                          <span>${escapeHtml(risk.risk_key)}</span>
                          <small>${escapeHtml(risk.severity)} / ${escapeHtml(risk.detail)}</small>
                        </li>
                      `,
                    )
                    .join("")
            }
          </ul>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Final send checks</h4>
          <ul class="conversation-list evidence-steps">
            ${snapshot.final_send_checks
              .map(
                (check) => `
                  <li>
                    <span>${escapeHtml(check.check_key)} / ${escapeHtml(check.check_status)}</span>
                    <small>${escapeHtml(check.detail)}</small>
                  </li>
                `,
              )
              .join("")}
          </ul>
        </article>
        <article>
          <h4>Locks and boundary</h4>
          <div class="draft-summary">
            <small>audit lock：${escapeHtml(snapshot.audit_lock_summary.status)} / locked: ${escapeHtml(snapshot.audit_lock_summary.locked)}</small>
            <small>send lock：${escapeHtml(snapshot.send_lock_summary.status)} / locked: ${escapeHtml(snapshot.send_lock_summary.locked)}</small>
            <small>sendable_now=false / deliverable_now=false / executable_now=false</small>
            <small>${escapeHtml(snapshot.boundary_label)}</small>
          </div>
        </article>
      </div>
      <div class="draft-summary">
        <p>不可发送说明：即使快照状态为 ready_for_internal_customer_send_review，也只是最终内部只读验收；当前没有发送、下载、交付、同步、平台请求、文件生成、附件链接或任务队列入口。</p>
      </div>
    </section>
  `;
};

const renderCustomerSendHandoffOverviewPanel = () => {
  const overview = customerSendHandoffOverviewRows.overview;

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-handoff-overview-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.37 Customer Send Handoff Overview</p>
          <h3 id="customer-send-handoff-overview-title">Customer send final read-only overview and internal handoff note</h3>
        </div>
        <span>overview only; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(overview.customer_send_handoff_overview_id)}</strong>
          ${renderSourceBadge(overview.overview_status.replaceAll("_", " "))}
        </div>
        <p>${escapeHtml(overview.merchant_visible_summary.summary_text)}</p>
        <small>tenant: ${escapeHtml(overview.tenant_id)} / source snapshot: ${escapeHtml(overview.customer_send_authorization_snapshot_id || "missing")} / sendable_now=false / deliverable_now=false / executable_now=false</small>
      </div>
      <div class="draft-grid" aria-label="Customer send handoff overview summary">
        ${renderQueueEntry({
          label: "Overview status",
          count: overview.overview_status.replaceAll("_", " "),
          description: "handoff only",
        })}
        ${renderQueueEntry({
          label: "Handoff sections",
          count: overview.handoff_sections.length,
          description: "read model",
        })}
        ${renderQueueEntry({
          label: "Follow-up actions",
          count: overview.internal_followup_actions.length,
          description: "manual only",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: overview.risk_summary.risk_count,
          description: "no send unlock",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Handoff sections</h4>
          <ul class="conversation-list evidence-steps">
            ${overview.handoff_sections
              .map(
                (section) => `
                  <li>
                    <span>${escapeHtml(section.title)} / ${escapeHtml(section.section_status)}</span>
                    <small>${escapeHtml(section.summary)}</small>
                  </li>
                `,
              )
              .join("")}
          </ul>
        </article>
        <article>
          <h4>Internal follow-up actions</h4>
          <ul class="conversation-list evidence-steps">
            ${overview.internal_followup_actions
              .map(
                (action) => `
                  <li>
                    <span>${escapeHtml(action.action_key)} / ${escapeHtml(action.action_status)}</span>
                    <small>${escapeHtml(action.detail)}</small>
                  </li>
                `,
              )
              .join("")}
          </ul>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Risk summary</h4>
          <div class="draft-summary">
            <small>status: ${escapeHtml(overview.risk_summary.status)} / risk count: ${escapeHtml(overview.risk_summary.risk_count)} / high risk: ${escapeHtml(overview.risk_summary.high_risk_count)}</small>
            <small>missing steps: ${escapeHtml(overview.risk_summary.missing_step_count)} / sendable_now=false / deliverable_now=false / executable_now=false</small>
          </div>
        </article>
        <article>
          <h4>Final send readiness</h4>
          <div class="draft-summary">
            <small>status: ${escapeHtml(overview.final_send_readiness.status)} / source snapshot: ${escapeHtml(overview.final_send_readiness.source_snapshot_status)}</small>
            <small>audit lock ready: ${escapeHtml(overview.final_send_readiness.audit_lock_ready)} / send lock ready: ${escapeHtml(overview.final_send_readiness.send_lock_ready)}</small>
            <small>${escapeHtml(overview.final_send_readiness.detail)}</small>
          </div>
        </article>
      </div>
      <div class="draft-summary">
        <p>Non-send note: this view is only a merchant-visible summary and internal handoff note. It does not expose send, download, delivery, sync, platform request, file generation, attachment link, job, task, queue, worker, or external network actions.</p>
      </div>
    </section>
  `;
};

const renderCustomerSendHandoffConfirmationPanel = () => {
  const confirmation =
    customerSendHandoffConfirmationRows.confirmations[0] ??
    demoCustomerSendHandoffConfirmation?.confirmation;

  if (!confirmation) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-handoff-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.38 Customer Send Handoff Confirmation</p>
          <h3 id="customer-send-handoff-confirmation-title">Customer send overview confirmation and non-send protection</h3>
        </div>
        <span>waiting; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No customer-send handoff confirmation was created because upstream authorization evidence is not ready. The handoff remains blocked and read-only.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / confirmation gate only: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-handoff-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.38 Customer Send Handoff Confirmation</p>
          <h3 id="customer-send-handoff-confirmation-title">客户发送总览确认记录 / 不可发送保护</h3>
        </div>
        <span>confirmation gate only; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(confirmation.customer_send_handoff_confirmation_id)}</strong>
          ${renderSourceBadge(confirmation.confirmation_status.replaceAll("_", " "))}
        </div>
        <p>${escapeHtml(confirmation.confirmation_reason)}</p>
        <small>tenant: ${escapeHtml(confirmation.tenant_id)} / source overview: ${escapeHtml(confirmation.customer_send_handoff_overview_id)} / sendable_now=false / deliverable_now=false / executable_now=false</small>
      </div>
      <div class="draft-grid" aria-label="Customer send handoff confirmation summary">
        ${renderQueueEntry({
          label: "Decision",
          count: confirmation.decision.replaceAll("_", " "),
          description: "gate only",
        })}
        ${renderQueueEntry({
          label: "Risk acknowledged",
          count: confirmation.risk_acknowledged,
          description: "manual check",
        })}
        ${renderQueueEntry({
          label: "Handoff lock",
          count: confirmation.handoff_lock?.locked === true,
          description: "future recheck",
        })}
        ${renderQueueEntry({
          label: "Send lock",
          count: confirmation.send_lock?.locked === true,
          description: "non-sendable",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Source overview</h4>
          <div class="draft-summary">
            <small>overview status: ${escapeHtml(confirmation.overview_status_at_decision)}</small>
            <small>source snapshot status: ${escapeHtml(confirmation.source_snapshot_status_at_decision)}</small>
            <small>source risk count: ${escapeHtml(confirmation.source_overview_risk_count)}</small>
          </div>
        </article>
        <article>
          <h4>Locks and blocking reasons</h4>
          <div class="draft-summary">
            <small>handoff lock: ${escapeHtml(confirmation.handoff_lock?.status ?? "missing")}</small>
            <small>send lock: ${escapeHtml(confirmation.send_lock?.status ?? "missing")}</small>
            <small>blocking or return reasons: ${escapeHtml(confirmation.blocking_or_return_reasons.length)}</small>
          </div>
        </article>
      </div>
      <div class="draft-summary">
        <p>不可发送说明：该记录只保存内部人员对最终只读总览的确认、退回、阻断或取消；即使确认通过，也不会发送客户消息，不会创建平台请求、任务、队列、附件、下载链接、文件、交付物或外部网络调用。</p>
      </div>
    </section>
  `;
};

const renderCustomerSendHandoffEvidencePackagePanel = () => {
  const evidencePackage =
    customerSendHandoffEvidencePackageRows.evidence_packages[0];

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-handoff-evidence-package-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.39 Customer Send Handoff Evidence Package</p>
          <h3 id="customer-send-handoff-evidence-package-title">Customer send handoff confirmation-chain evidence package and final no-send checklist</h3>
        </div>
        <span>read-only evidence package; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(evidencePackage.customer_send_handoff_evidence_package_id)}</strong>
          ${renderSourceBadge(evidencePackage.package_status.replaceAll("_", " "))}
        </div>
        <p>This package aggregates the Phase 2.36 snapshot, Phase 2.37 handoff overview, and Phase 2.38 handoff confirmation into the final customer-send review evidence chain.</p>
        <small>tenant: ${escapeHtml(evidencePackage.tenant_id)} / confirmation: ${escapeHtml(evidencePackage.customer_send_handoff_confirmation_id)} / overview: ${escapeHtml(evidencePackage.customer_send_handoff_overview_id)} / snapshot: ${escapeHtml(evidencePackage.customer_send_authorization_snapshot_id)}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send handoff evidence package summary">
        ${renderQueueEntry({
          label: "Package status",
          count: evidencePackage.package_status.replaceAll("_", " "),
          description: "review only",
        })}
        ${renderQueueEntry({
          label: "Evidence steps",
          count: evidencePackage.evidence_steps.length,
          description: "chain refs",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: evidencePackage.missing_steps.length,
          description: "no backfill",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: evidencePackage.risk_items.length,
          description: "blocking review",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Evidence steps</h4>
          <div class="draft-summary">
            ${evidencePackage.evidence_steps
              .map(
                (step) =>
                  `<small>${escapeHtml(step.step_key)}: ${escapeHtml(step.status)} / ready=${escapeHtml(step.ready)} / ref=${escapeHtml(step.reference_id || "none")}</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Missing and risk items</h4>
          <div class="draft-summary">
            <small>missing: ${escapeHtml(evidencePackage.missing_steps.join(", ") || "none")}</small>
            <small>risks: ${escapeHtml(evidencePackage.risk_items.map((risk) => risk.risk_key).join(", ") || "none")}</small>
            <small>audit lock: upstream=${escapeHtml(evidencePackage.audit_lock_summary.upstream_audit_lock_locked)} / handoff=${escapeHtml(evidencePackage.audit_lock_summary.handoff_lock_locked)} / send=${escapeHtml(evidencePackage.audit_lock_summary.send_lock_locked)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Final no-send checks</h4>
          <div class="draft-summary">
            ${evidencePackage.final_no_send_checks
              .map(
                (check) =>
                  `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)} / can_trigger_send=false</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Non-send boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(evidencePackage.audit_lock_summary.label)}</small>
            <small>${escapeHtml(evidencePackage.boundary_label)}</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionPreflightPanel = () => {
  const preflight = customerSendExecutionPreflightRows.preflights[0];

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-preflight-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.40 Customer Send Execution Preflight</p>
          <h3 id="customer-send-execution-preflight-title">客户发送最终执行预检/失败原因视图</h3>
        </div>
        <span>read-only preflight; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(preflight.customer_send_execution_preflight_id)}</strong>
          ${renderSourceBadge(preflight.preflight_status.replaceAll("_", " "))}
        </div>
        <p>This view derives final customer-send execution preflight status from the Phase 2.39 evidence package. It explains current failure reasons and manual follow-up actions without creating messages, files, jobs, queues, platform requests, or customer-facing actions.</p>
        <small>tenant: ${escapeHtml(preflight.tenant_id)} / source package: ${escapeHtml(preflight.customer_send_handoff_evidence_package_id)}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution preflight summary">
        ${renderQueueEntry({
          label: "Preflight status",
          count: preflight.preflight_status.replaceAll("_", " "),
          description: "future check only",
        })}
        ${renderQueueEntry({
          label: "Failure reasons",
          count: preflight.failure_reasons.length,
          description: "no backfill",
        })}
        ${renderQueueEntry({
          label: "Manual actions",
          count: preflight.manual_actions.length,
          description: "follow-up only",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: preflight.risk_items.length,
          description: "blocks sending",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Preflight checks</h4>
          <div class="draft-summary">
            ${preflight.preflight_checks
              .map(
                (check) =>
                  `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)} / can_trigger_send=false</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Failure reasons and manual actions</h4>
          <div class="draft-summary">
            <small>failure reasons: ${escapeHtml(preflight.failure_reasons.map((reason) => reason.reason_key).join(", ") || "none")}</small>
            <small>manual actions: ${escapeHtml(preflight.manual_actions.map((action) => `${action.action_key}:${action.action_status}`).join(", ") || "none")}</small>
            <small>risk items: ${escapeHtml(preflight.risk_items.map((risk) => risk.risk_key ?? risk.reason_key).join(", ") || "none")}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Send lock summary</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(preflight.send_lock_summary.upstream_audit_lock_locked)}</small>
            <small>handoff lock: ${escapeHtml(preflight.send_lock_summary.handoff_lock_locked)}</small>
            <small>send lock: ${escapeHtml(preflight.send_lock_summary.send_lock_locked)}</small>
            <small>${escapeHtml(preflight.send_lock_summary.label)}</small>
          </div>
        </article>
        <article>
          <h4>不可发送说明</h4>
          <div class="draft-summary">
            <small>${escapeHtml(preflight.boundary_label)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionRequestPanel = () => {
  const request = customerSendExecutionRequestRows.requests[0];

  if (!request) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-request-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.41 Customer Send Execution Request</p>
          <h3 id="customer-send-execution-request-title">Customer send execution request placeholder and second human authorization gate</h3>
        </div>
        <span>waiting; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No customer-send execution request placeholder was created because the execution preflight is not ready. The execution path remains blocked and read-only.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / second authorization required: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-request-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.41 Customer Send Execution Request</p>
          <h3 id="customer-send-execution-request-title">客户发送执行申请占位/二次人工授权闸门</h3>
        </div>
        <span>request placeholder only; no send, no delivery, no download, no sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(request.customer_send_execution_request_id)}</strong>
          ${renderSourceBadge(request.request_status.replaceAll("_", " "))}
        </div>
        <p>This gate records a future customer-send execution request placeholder after the Phase 2.40 preflight. It waits for second human authorization and cannot create messages, platform requests, jobs, queues, files, downloads, deliveries, syncs, or customer contact.</p>
        <small>tenant: ${escapeHtml(request.tenant_id)} / source preflight: ${escapeHtml(request.customer_send_execution_preflight_id)}</small>
        <small>demo request: ${escapeHtml(demoCustomerSendExecutionRequest?.request.customer_send_execution_request_id ?? "none")} / source visible: ${escapeHtml(request.source_customer_send_execution_preflight_visible)}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / second authorization required: ${escapeHtml(request.second_authorization_required)}</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution request summary">
        ${renderQueueEntry({
          label: "Request status",
          count: request.request_status.replaceAll("_", " "),
          description: "gate only",
        })}
        ${renderQueueEntry({
          label: "Blocking reasons",
          count: request.blocking_reasons.length,
          description: "no backfill",
        })}
        ${renderQueueEntry({
          label: "Risk acknowledged",
          count: request.risk_acknowledged ? "yes" : "no",
          description: "manual check",
        })}
        ${renderQueueEntry({
          label: "Second auth",
          count: request.second_authorization_required ? "required" : "not required",
          description: "not authorized",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Execution and send locks</h4>
          <div class="draft-summary">
            <small>execution lock: ${escapeHtml(request.execution_lock?.status ?? "missing")}</small>
            <small>send lock: ${escapeHtml(request.send_lock?.status ?? "missing")}</small>
            <small>${escapeHtml(request.execution_lock?.label ?? "Execution lock is missing; no pending second authorization can proceed.")}</small>
            <small>${escapeHtml(request.send_lock?.label ?? "Send lock is missing; no pending second authorization can proceed.")}</small>
          </div>
        </article>
        <article>
          <h4>不可发送说明</h4>
          <div class="draft-summary">
            <small>request reason: ${escapeHtml(request.request_reason)}</small>
            <small>blocking reasons: ${escapeHtml(request.blocking_reasons.map((reason) => reason.reason_key).join(", ") || "none")}</small>
            <small>${escapeHtml(request.boundary_label)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionAuthorizationDecisionPanel = () => {
  const decision =
    customerSendExecutionAuthorizationDecisionRows.authorization_decisions[0];

  if (!decision) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-authorization-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.42 Customer Send Execution Authorization</p>
          <h3 id="customer-send-execution-authorization-title">Customer send execution second authorization decision and execution lock audit</h3>
        </div>
        <span>waiting; no send, no delivery, no platform sync, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No second authorization was recorded because the execution request gate is not ready. The execution chain remains blocked and read-only.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / execution lock recorded: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-authorization-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.42 Customer Send Execution Authorization</p>
          <h3 id="customer-send-execution-authorization-title">客户发送执行二次授权决策 / 执行锁审计</h3>
        </div>
        <span>second human gate audit only; no send, no delivery, no platform sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(decision.customer_send_execution_authorization_id)}</strong>
          ${renderSourceBadge(decision.authorization_status.replaceAll("_", " "))}
        </div>
        <p>This readonly section records the second human authorization decision and execution-lock audit over the Phase 2.41 customer-send execution request. Authorization still keeps sendable_now=false, deliverable_now=false, and executable_now=false.</p>
        <small>tenant: ${escapeHtml(decision.tenant_id)} / source request: ${escapeHtml(decision.customer_send_execution_request_id)}</small>
        <small>demo authorization: ${escapeHtml(demoCustomerSendExecutionAuthorization?.authorization_decision.customer_send_execution_authorization_id ?? "none")} / source request visible: ${escapeHtml(decision.source_customer_send_execution_request_visible)}</small>
        <small>decision: ${escapeHtml(decision.decision)} / authorized by: ${escapeHtml(decision.authorized_by)} / risk acknowledged: ${decision.risk_acknowledged ? "yes" : "no"}</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution authorization summary">
        ${renderQueueEntry({
          label: "Authorization",
          count: decision.authorization_status.replaceAll("_", " "),
          description: "audit only",
        })}
        ${renderQueueEntry({
          label: "Blocking reasons",
          count: decision.blocking_reasons.length,
          description: "no bypass",
        })}
        ${renderQueueEntry({
          label: "Execution lock",
          count: decision.execution_lock?.locked ? "locked" : "missing",
          description: "future recheck",
        })}
        ${renderQueueEntry({
          label: "Send lock",
          count: decision.send_lock?.locked ? "locked" : "missing",
          description: "no send",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>执行锁审计</h4>
          <div class="draft-summary">
            <small>execution lock: ${escapeHtml(decision.execution_lock?.status ?? "missing")}</small>
            <small>send lock: ${escapeHtml(decision.send_lock?.status ?? "missing")}</small>
            <small>${escapeHtml(decision.execution_lock?.label ?? "Execution lock is missing; authorization cannot proceed.")}</small>
            <small>${escapeHtml(decision.send_lock?.label ?? "Send lock is missing; authorization cannot proceed.")}</small>
          </div>
        </article>
        <article>
          <h4>不可发送/不可执行提示</h4>
          <div class="draft-summary">
            <small>decision reason: ${escapeHtml(decision.decision_reason)}</small>
            <small>blocking reasons: ${escapeHtml(decision.blocking_reasons.map((reason) => reason.reason_key).join(", ") || "none")}</small>
            <small>${escapeHtml(decision.boundary_label)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionAuthorizationEvidencePackagePanel = () => {
  const evidencePackage =
    customerSendExecutionAuthorizationEvidencePackageRows.evidence_packages[0];

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-authorization-evidence-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.43 Customer Send Execution Acceptance Snapshot</p>
          <h3 id="customer-send-execution-authorization-evidence-title">客户发送执行授权链路证据包 / 最终只读执行验收快照</h3>
        </div>
        <span>read-only acceptance evidence; no send, no delivery, no execution, no platform sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(evidencePackage.customer_send_execution_authorization_evidence_package_id)}</strong>
          ${renderSourceBadge(evidencePackage.snapshot_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.43 snapshot aggregates Phase 2.40 preflight, Phase 2.41 execution request placeholder, and Phase 2.42 second authorization decision as internal evidence only. It cannot create messages, platform requests, jobs, queues, files, downloads, deliveries, syncs, or customer contact.</p>
        <small>tenant: ${escapeHtml(evidencePackage.tenant_id)} / preflight: ${escapeHtml(evidencePackage.customer_send_execution_preflight_id || "missing")} / request: ${escapeHtml(evidencePackage.customer_send_execution_request_id || "missing")} / authorization: ${escapeHtml(evidencePackage.customer_send_execution_authorization_id || "missing")}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution authorization evidence summary">
        ${renderQueueEntry({
          label: "Snapshot status",
          count: evidencePackage.snapshot_status.replaceAll("_", " "),
          description: "acceptance only",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: evidencePackage.missing_steps.length,
          description: "no replacement",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: evidencePackage.risk_items.length,
          description: "visible blockers",
        })}
        ${renderQueueEntry({
          label: "Final checks",
          count: evidencePackage.final_execution_checks.length,
          description: "all non-triggering",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Evidence steps</h4>
          <div class="draft-summary">
            ${evidencePackage.evidence_steps
              .map(
                (step) =>
                  `<small>${escapeHtml(step.step_key)}: ${escapeHtml(step.status)} / ready=${escapeHtml(step.ready)} / can_trigger_execution=false</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Missing steps and risk items</h4>
          <div class="draft-summary">
            <small>missing: ${escapeHtml(evidencePackage.missing_steps.join(", ") || "none")}</small>
            <small>risks: ${escapeHtml(evidencePackage.risk_items.map((risk) => risk.risk_key).join(", ") || "none")}</small>
            <small>risk details stay internal and do not create substitute records.</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Final execution checks</h4>
          <div class="draft-summary">
            ${evidencePackage.final_execution_checks
              .map(
                (check) =>
                  `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)} / send=false / deliver=false / execute=false</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Audit execution send locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(evidencePackage.audit_lock.status)} / locked=${escapeHtml(evidencePackage.audit_lock.locked)}</small>
            <small>execution lock: ${escapeHtml(evidencePackage.execution_lock.status)} / locked=${escapeHtml(evidencePackage.execution_lock.locked)}</small>
            <small>send lock: ${escapeHtml(evidencePackage.send_lock.status)} / locked=${escapeHtml(evidencePackage.send_lock.locked)}</small>
            <small>${escapeHtml(evidencePackage.boundary_label)}</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionFinalOverviewPanel = () => {
  const overview = customerSendExecutionFinalOverviewRows.overview;

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-overview-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.44 Customer Send Execution Final Overview</p>
          <h3 id="customer-send-execution-final-overview-title">Customer send execution final read-only overview and internal handoff notes</h3>
        </div>
        <span>internal handoff view only; no send, no delivery, no execution, no download, no platform sync, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(overview.customer_send_execution_final_overview_id)}</strong>
          ${renderSourceBadge(overview.overview_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.44 view reads the Phase 2.43 acceptance snapshot and explains whether the customer-send execution chain can enter internal handoff discussion. It cannot create confirmations, execution requests, send tasks, queues, platform requests, files, downloads, AI calls, Hooks calls, or customer messages.</p>
        <small>tenant: ${escapeHtml(overview.tenant_id)} / source snapshot: ${escapeHtml(overview.customer_send_execution_authorization_evidence_package_id || "missing")} / generated: ${escapeHtml(overview.generated_at)}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution final overview summary">
        ${renderQueueEntry({
          label: "Overview",
          count: overview.overview_status.replaceAll("_", " "),
          description: "handoff only",
        })}
        ${renderQueueEntry({
          label: "Handoff",
          count: overview.handoff_status.replaceAll("_", " "),
          description: "internal",
        })}
        ${renderQueueEntry({
          label: "Missing",
          count: overview.missing_steps.length,
          description: "not backfilled",
        })}
        ${renderQueueEntry({
          label: "Risks",
          count: overview.risk_items.length,
          description: "no execution",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Execution chain summary</h4>
          <div class="draft-summary">
            <small>source status: ${escapeHtml(overview.execution_chain_summary.source_snapshot_status)}</small>
            <small>preflight: ${escapeHtml(overview.execution_chain_summary.customer_send_execution_preflight_id || "missing")}</small>
            <small>request: ${escapeHtml(overview.execution_chain_summary.customer_send_execution_request_id || "missing")}</small>
            <small>authorization: ${escapeHtml(overview.execution_chain_summary.customer_send_execution_authorization_id || "missing")}</small>
            <small>steps: ${escapeHtml(overview.execution_chain_summary.evidence_step_count)} / checks: ${escapeHtml(overview.execution_chain_summary.final_execution_check_count)}</small>
          </div>
        </article>
        <article>
          <h4>Evidence summary</h4>
          <div class="draft-summary">
            <small>source package visible: ${escapeHtml(overview.evidence_summary.source_package_visible)}</small>
            <small>ready steps: ${escapeHtml(overview.evidence_summary.ready_step_count)} / total steps: ${escapeHtml(overview.evidence_summary.evidence_step_count)}</small>
            <small>missing steps: ${escapeHtml(overview.missing_steps.join(", ") || "none")}</small>
            <small>risk items: ${escapeHtml(overview.risk_items.map((risk) => risk.risk_key).join(", ") || "none")}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Internal handoff notes</h4>
          <div class="draft-summary">
            ${overview.internal_handoff_notes
              .map(
                (note) =>
                  `<small>${escapeHtml(note.note_key)}: ${escapeHtml(note.note_status)} / ${escapeHtml(note.source_step)}</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Readiness and locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(overview.audit_lock.status)} / locked=${escapeHtml(overview.audit_lock.locked)}</small>
            <small>execution lock: ${escapeHtml(overview.execution_lock.status)} / locked=${escapeHtml(overview.execution_lock.locked)}</small>
            <small>send lock: ${escapeHtml(overview.send_lock.status)} / locked=${escapeHtml(overview.send_lock.locked)}</small>
            <small>readiness checks: ${escapeHtml(overview.final_readiness_checks.map((check) => `${check.check_key}:${check.check_status}`).join(", "))}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Non-executable explanation</h4>
          <div class="draft-summary">
            <small>${escapeHtml(overview.non_executable_explanation.detail)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
          </div>
        </article>
        <article>
          <h4>Boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(overview.boundary_label)}</small>
            <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionOverviewConfirmationPanel = () => {
  const confirmation =
    customerSendExecutionOverviewConfirmationRows.confirmations[0] ??
    demoCustomerSendExecutionOverviewConfirmation?.confirmation;

  if (!confirmation) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-overview-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.45 Customer Send Execution Overview Confirmation</p>
          <h3 id="customer-send-execution-overview-confirmation-title">Customer send execution overview confirmation and non-executable protection</h3>
        </div>
        <span>waiting; no send, no delivery, no execution, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No execution overview confirmation was created because upstream final overview evidence is not ready. This is a read-only waiting state.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / confirmation gate only: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-overview-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.45 Customer Send Execution Overview Confirmation</p>
          <h3 id="customer-send-execution-overview-confirmation-title">Customer send execution overview confirmation and non-executable protection</h3>
        </div>
        <span>gate record only; no send, no delivery, no execution, no execution request, no platform sync, no download, no queue</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(confirmation.customer_send_execution_overview_confirmation_id)}</strong>
          ${renderSourceBadge(confirmation.confirmation_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.45 area records whether the Phase 2.44 final overview can enter later internal review discussion, or why it was returned, blocked, or cancelled. It never sends customer messages, creates execution requests, creates tasks or queues, downloads, syncs, calls AI, calls Hooks, or repairs upstream evidence.</p>
        <small>tenant: ${escapeHtml(confirmation.tenant_id)} / source overview: ${escapeHtml(confirmation.customer_send_execution_final_overview_id)} / created: ${escapeHtml(confirmation.created_at)}</small>
        <small>decision: ${escapeHtml(confirmation.decision)} / confirmed by: ${escapeHtml(confirmation.confirmed_by)} / source visible: ${escapeHtml(confirmation.source_final_overview_visible)}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / confirmation_gate_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution overview confirmation summary">
        ${renderQueueEntry({
          label: "Confirmations",
          count: customerSendExecutionOverviewConfirmationRows.confirmations.length,
          description: "gate records",
        })}
        ${renderQueueEntry({
          label: "Decision",
          count: confirmation.decision.replaceAll("_", " "),
          description: "manual gate",
        })}
        ${renderQueueEntry({
          label: "Reasons",
          count: confirmation.blocking_or_return_reasons.length,
          description: "no repair",
        })}
        ${renderQueueEntry({
          label: "Executable",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Source final overview</h4>
          <div class="draft-summary">
            <small>overview status: ${escapeHtml(confirmation.source_final_overview_summary?.overview_status ?? "not visible")}</small>
            <small>handoff status: ${escapeHtml(confirmation.source_final_overview_summary?.handoff_status ?? "not visible")}</small>
            <small>source snapshot: ${escapeHtml(confirmation.source_final_overview_summary?.source_snapshot_status ?? "not visible")}</small>
            <small>missing steps: ${escapeHtml(confirmation.source_final_overview_summary?.missing_step_count ?? "not visible")} / risk items: ${escapeHtml(confirmation.source_final_overview_summary?.risk_item_count ?? "not visible")}</small>
          </div>
        </article>
        <article>
          <h4>Decision reason</h4>
          <div class="draft-summary">
            <small>${escapeHtml(confirmation.decision_reason)}</small>
            <small>risk acknowledged: ${escapeHtml(confirmation.risk_acknowledged)}</small>
            <small>overview status at decision: ${escapeHtml(confirmation.overview_status_at_decision)}</small>
            <small>handoff status at decision: ${escapeHtml(confirmation.handoff_status_at_decision)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Audit execution send locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(confirmation.audit_lock.status)} / locked=${escapeHtml(confirmation.audit_lock.locked)} / acknowledged=${escapeHtml(confirmation.audit_lock.acknowledged)}</small>
            <small>execution lock: ${escapeHtml(confirmation.execution_lock.status)} / locked=${escapeHtml(confirmation.execution_lock.locked)} / acknowledged=${escapeHtml(confirmation.execution_lock.acknowledged)}</small>
            <small>send lock: ${escapeHtml(confirmation.send_lock.status)} / locked=${escapeHtml(confirmation.send_lock.locked)} / acknowledged=${escapeHtml(confirmation.send_lock.acknowledged)}</small>
          </div>
        </article>
        <article>
          <h4>Return block cancel reasons</h4>
          <div class="draft-summary">
            ${
              confirmation.blocking_or_return_reasons.length > 0
                ? confirmation.blocking_or_return_reasons
                    .map(
                      (reason) =>
                        `<small>${escapeHtml(reason.reason_key)}: ${escapeHtml(reason.severity)} / ${escapeHtml(reason.source_step)}</small>`,
                    )
                    .join("")
                : "<small>none</small>"
            }
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Non-executable protection</h4>
          <div class="draft-summary">
            <small>${escapeHtml(confirmation.non_executable_protection.label)}</small>
            <small>confirmation_does_not_send_customer=true / confirmation_does_not_create_execution_request=true / confirmation_does_not_create_platform_request=true</small>
          </div>
        </article>
        <article>
          <h4>Boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(confirmation.boundary_label)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
            <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionOverviewConfirmationEvidencePackagePanel =
  () => {
    const evidencePackage =
      customerSendExecutionOverviewConfirmationEvidencePackageRows
        .evidence_packages[0];

    return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-overview-confirmation-evidence-package-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.46 Customer Send Execution Overview Confirmation Chain Evidence</p>
          <h3 id="customer-send-execution-overview-confirmation-evidence-package-title">Customer send execution overview confirmation chain evidence package and final non-executable checklist</h3>
        </div>
        <span>read model only; no send, no delivery, no execution, no platform sync, no download, no queue, no AI, no Hooks</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(evidencePackage.customer_send_execution_overview_confirmation_evidence_package_id)}</strong>
          ${renderSourceBadge(evidencePackage.package_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.46 area reviews the Phase 2.43 authorization evidence package, Phase 2.44 final overview, and Phase 2.45 overview confirmation as one tenant-scoped chain. It is not customer-send execution and cannot create confirmations, execution requests, messages, files, queues, platform requests, AI calls, Hooks calls, downloads, deliveries, syncs, or customer contact.</p>
        <small>tenant: ${escapeHtml(evidencePackage.tenant_id)} / source package: ${escapeHtml(evidencePackage.customer_send_execution_authorization_evidence_package_id)} / source overview: ${escapeHtml(evidencePackage.customer_send_execution_final_overview_id)} / source confirmation: ${escapeHtml(evidencePackage.customer_send_execution_overview_confirmation_id)}</small>
        <small>generated: ${escapeHtml(evidencePackage.generated_at)} / sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution overview confirmation evidence package summary">
        ${renderQueueEntry({
          label: "Package status",
          count: evidencePackage.package_status.replaceAll("_", " "),
          description: "read-only",
        })}
        ${renderQueueEntry({
          label: "Evidence steps",
          count: evidencePackage.evidence_steps.length,
          description: "chain",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: evidencePackage.missing_steps.length,
          description: "no repair",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: evidencePackage.risk_items.length,
          description: "visible",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Evidence steps</h4>
          <div class="draft-summary">
            ${evidencePackage.evidence_steps
              .map(
                (step) =>
                  `<small>${escapeHtml(step.step_key)}: ${escapeHtml(step.status)} / ready=${escapeHtml(step.ready)} / risk_acknowledged=${escapeHtml(step.risk_acknowledged)}</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Missing steps</h4>
          <div class="draft-summary">
            ${
              evidencePackage.missing_steps.length > 0
                ? evidencePackage.missing_steps
                    .map((step) => `<small>${escapeHtml(step)}</small>`)
                    .join("")
                : "<small>none</small>"
            }
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Risk items</h4>
          <div class="draft-summary">
            ${
              evidencePackage.risk_items.length > 0
                ? evidencePackage.risk_items
                    .map(
                      (risk) =>
                        `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                    )
                    .join("")
                : "<small>none</small>"
            }
          </div>
        </article>
        <article>
          <h4>Final non-executable checks</h4>
          <div class="draft-summary">
            ${evidencePackage.final_non_executable_checks
              .map(
                (check) =>
                  `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)}</small>`,
              )
              .join("")}
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Audit execution send locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(evidencePackage.audit_lock.status)} / locked=${escapeHtml(evidencePackage.audit_lock.locked)} / acknowledged=${escapeHtml(evidencePackage.audit_lock.acknowledged)}</small>
            <small>execution lock: ${escapeHtml(evidencePackage.execution_lock.status)} / locked=${escapeHtml(evidencePackage.execution_lock.locked)} / acknowledged=${escapeHtml(evidencePackage.execution_lock.acknowledged)}</small>
            <small>send lock: ${escapeHtml(evidencePackage.send_lock.status)} / locked=${escapeHtml(evidencePackage.send_lock.locked)} / acknowledged=${escapeHtml(evidencePackage.send_lock.acknowledged)}</small>
          </div>
        </article>
        <article>
          <h4>Boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(evidencePackage.non_executable_explanation)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
            <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
  };

const renderCustomerSendExecutionFinalReviewPreflightPanel = () => {
  const preflight =
    customerSendExecutionFinalReviewPreflightRows.preflights[0];

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-preflight-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.47 Customer Send Execution Final Review Preflight</p>
          <h3 id="customer-send-execution-final-review-preflight-title">Customer send execution final review preflight and failure reason view</h3>
        </div>
        <span>read-only failure view; no send, no delivery, no execution, no platform sync, no download, no queue, no AI, no Hooks</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(preflight.customer_send_execution_final_review_preflight_id)}</strong>
          ${renderSourceBadge(preflight.preflight_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.47 area reads the Phase 2.46 final non-executable checklist and explains whether the chain can enter future human discussion, which failure reasons remain, and why it still cannot perform any real customer-send execution.</p>
        <small>tenant: ${escapeHtml(preflight.tenant_id)} / source package: ${escapeHtml(preflight.customer_send_execution_overview_confirmation_evidence_package_id || "missing")}</small>
        <small>generated: ${escapeHtml(preflight.generated_at)} / sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution final review preflight summary">
        ${renderQueueEntry({
          label: "Preflight status",
          count: preflight.preflight_status.replaceAll("_", " "),
          description: "read-only",
        })}
        ${renderQueueEntry({
          label: "Failure reasons",
          count: preflight.failure_reasons.length,
          description: "visible",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: preflight.missing_steps.length,
          description: "no repair",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: preflight.risk_items.length,
          description: "blocked if high",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Failure reasons</h4>
          <div class="draft-summary">
            ${
              preflight.failure_reasons.length > 0
                ? preflight.failure_reasons
                    .map(
                      (reason) =>
                        `<small>${escapeHtml(reason.reason_key)}: ${escapeHtml(reason.severity)} / ${escapeHtml(reason.source_step)}</small>`,
                    )
                    .join("")
                : "<small>none</small>"
            }
          </div>
        </article>
        <article>
          <h4>Evidence steps</h4>
          <div class="draft-summary">
            ${preflight.evidence_steps
              .map(
                (step) =>
                  `<small>${escapeHtml(step.step_key)}: ${escapeHtml(step.status)} / ready=${escapeHtml(step.ready)} / risk_acknowledged=${escapeHtml(step.risk_acknowledged)}</small>`,
              )
              .join("")}
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Missing steps</h4>
          <div class="draft-summary">
            ${
              preflight.missing_steps.length > 0
                ? preflight.missing_steps
                    .map((step) => `<small>${escapeHtml(step)}</small>`)
                    .join("")
                : "<small>none</small>"
            }
          </div>
        </article>
        <article>
          <h4>Risk items</h4>
          <div class="draft-summary">
            ${
              preflight.risk_items.length > 0
                ? preflight.risk_items
                    .map(
                      (risk) =>
                        `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                    )
                    .join("")
                : "<small>none</small>"
            }
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Final review checks</h4>
          <div class="draft-summary">
            ${preflight.final_review_checks
              .map(
                (check) =>
                  `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)}</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Audit execution send locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(preflight.audit_lock.status)} / locked=${escapeHtml(preflight.audit_lock.locked)} / acknowledged=${escapeHtml(preflight.audit_lock.acknowledged)}</small>
            <small>execution lock: ${escapeHtml(preflight.execution_lock.status)} / locked=${escapeHtml(preflight.execution_lock.locked)} / acknowledged=${escapeHtml(preflight.execution_lock.acknowledged)}</small>
            <small>send lock: ${escapeHtml(preflight.send_lock.status)} / locked=${escapeHtml(preflight.send_lock.locked)} / acknowledged=${escapeHtml(preflight.send_lock.acknowledged)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(preflight.non_executable_explanation)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
            <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionFinalReviewRequestPanel = () => {
  const request =
    customerSendExecutionFinalReviewRequestRows.requests[0];

  if (!request) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-request-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.48 Customer Send Execution Final Review Request</p>
          <h3 id="customer-send-execution-final-review-request-title">Customer send execution final review request and manual authorization gate</h3>
        </div>
        <span>waiting; no send, no delivery, no execution, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No final review authorization request was created because the final review preflight is not ready. The execution path remains blocked and read-only.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / gate only: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-request-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.48 Customer Send Execution Final Review Request</p>
          <h3 id="customer-send-execution-final-review-request-title">Customer send execution final review request and manual authorization gate</h3>
        </div>
        <span>gate placeholder only; no send, no delivery, no execution, no platform sync, no download, no queue, no AI, no Hooks</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(request.customer_send_execution_final_review_request_id)}</strong>
          ${renderSourceBadge(request.request_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.48 area records whether the Phase 2.47 final review preflight can enter future manual authorization discussion, or why it was returned, blocked, or cancelled. It is not a customer-send execution request and cannot trigger any real action.</p>
        <small>tenant: ${escapeHtml(request.tenant_id)} / source preflight: ${escapeHtml(request.customer_send_execution_final_review_preflight_id)}</small>
        <small>created: ${escapeHtml(request.created_at)} / sendable_now=false / deliverable_now=false / executable_now=false / gate_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution final review request summary">
        ${renderQueueEntry({
          label: "Request status",
          count: request.request_status.replaceAll("_", " "),
          description: "gate only",
        })}
        ${renderQueueEntry({
          label: "Decision",
          count: request.decision.replaceAll("_", " "),
          description: "manual record",
        })}
        ${renderQueueEntry({
          label: "Failure reasons",
          count: request.failure_reasons.length,
          description: "copied from preflight",
        })}
        ${renderQueueEntry({
          label: "Gate reasons",
          count: request.gate_reasons.length,
          description: "return or block",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Decision record</h4>
          <div class="draft-summary">
            <small>requested_by: ${escapeHtml(request.requested_by)} / risk_acknowledged=${escapeHtml(request.risk_acknowledged)}</small>
            <small>decision_reason: ${escapeHtml(request.decision_reason)}</small>
            <small>source preflight status: ${escapeHtml(request.preflight_status_at_decision)} / final checks satisfied=${escapeHtml(request.final_review_checks_satisfied)}</small>
            <small>demo gate id: ${escapeHtml(demoCustomerSendExecutionFinalReviewRequest.request.customer_send_execution_final_review_request_id)}</small>
          </div>
        </article>
        <article>
          <h4>Source final review preflight</h4>
          <div class="draft-summary">
            <small>visible=${escapeHtml(request.source_final_review_preflight_visible)}</small>
            <small>status=${escapeHtml(request.source_final_review_preflight_summary?.preflight_status ?? "missing")}</small>
            <small>failure reasons=${escapeHtml(request.source_final_review_preflight_summary?.failure_reason_count ?? 0)} / risks=${escapeHtml(request.source_final_review_preflight_summary?.risk_item_count ?? 0)} / checks=${escapeHtml(request.source_final_review_preflight_summary?.final_review_check_count ?? 0)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Failure and risk carry-over</h4>
          <div class="draft-summary">
            ${
              request.failure_reasons.length > 0
                ? request.failure_reasons
                    .map(
                      (reason) =>
                        `<small>${escapeHtml(reason.reason_key)}: ${escapeHtml(reason.severity)} / ${escapeHtml(reason.source_step)}</small>`,
                    )
                    .join("")
                : "<small>failure reasons: none</small>"
            }
            ${
              request.risk_items.length > 0
                ? request.risk_items
                    .map(
                      (risk) =>
                        `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                    )
                    .join("")
                : "<small>risk items: none</small>"
            }
          </div>
        </article>
        <article>
          <h4>Gate reasons</h4>
          <div class="draft-summary">
            ${
              request.gate_reasons.length > 0
                ? request.gate_reasons
                    .map(
                      (reason) =>
                        `<small>${escapeHtml(reason.reason_key)}: ${escapeHtml(reason.severity)} / ${escapeHtml(reason.source_step)}</small>`,
                    )
                    .join("")
                : "<small>none; pending authorization discussion is allowed but still non-executable</small>"
            }
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Audit execution send locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(request.audit_lock.status)} / locked=${escapeHtml(request.audit_lock.locked)} / acknowledged=${escapeHtml(request.audit_lock.acknowledged)}</small>
            <small>execution lock: ${escapeHtml(request.execution_lock.status)} / locked=${escapeHtml(request.execution_lock.locked)} / acknowledged=${escapeHtml(request.execution_lock.acknowledged)}</small>
            <small>send lock: ${escapeHtml(request.send_lock.status)} / locked=${escapeHtml(request.send_lock.locked)} / acknowledged=${escapeHtml(request.send_lock.acknowledged)}</small>
          </div>
        </article>
        <article>
          <h4>Boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(request.boundary_label)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
            <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionFinalReviewAuthorizationPanel = () => {
  const authorization =
    customerSendExecutionFinalReviewAuthorizationRows
      .authorization_decisions[0];

  if (!authorization) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-authorization-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.49 Customer Send Execution Final Review Authorization</p>
          <h3 id="customer-send-execution-final-review-authorization-title">Customer send execution final review authorization decision and execution lock audit</h3>
        </div>
        <span>waiting; no send, no delivery, no execution, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No final review authorization was recorded because the authorization request gate is not ready. This remains a visible blocked/waiting state.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / audit only: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-authorization-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.49 Customer Send Execution Final Review Authorization</p>
          <h3 id="customer-send-execution-final-review-authorization-title">Customer send execution final review authorization decision and execution lock audit</h3>
        </div>
        <span>authorization audit only; no send, no delivery, no execution, no platform sync, no download, no queue, no AI, no Hooks</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(authorization.customer_send_execution_final_review_authorization_id)}</strong>
          ${renderSourceBadge(authorization.authorization_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.49 area records the human authorization, rejection, blocking, or revocation decision over the Phase 2.48 final review request. Authorization is still not customer-send execution and cannot trigger any real action.</p>
        <small>tenant: ${escapeHtml(authorization.tenant_id)} / source request: ${escapeHtml(authorization.customer_send_execution_final_review_request_id)}</small>
        <small>created: ${escapeHtml(authorization.created_at)} / sendable_now=false / deliverable_now=false / executable_now=false / audit_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution final review authorization summary">
        ${renderQueueEntry({
          label: "Authorization status",
          count: authorization.authorization_status.replaceAll("_", " "),
          description: "gate only",
        })}
        ${renderQueueEntry({
          label: "Decision",
          count: authorization.decision.replaceAll("_", " "),
          description: "manual audit",
        })}
        ${renderQueueEntry({
          label: "Failure reasons",
          count: authorization.failure_reasons.length,
          description: "authorization blockers",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: authorization.risk_items.length,
          description: "lock audit",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Decision record</h4>
          <div class="draft-summary">
            <small>authorized_by: ${escapeHtml(authorization.authorized_by)} / risk_acknowledged=${escapeHtml(authorization.risk_acknowledged)}</small>
            <small>decision_reason: ${escapeHtml(authorization.decision_reason)}</small>
            <small>request status at decision: ${escapeHtml(authorization.request_status_at_decision)} / source preflight status: ${escapeHtml(authorization.source_final_review_preflight_status)}</small>
            <small>demo authorization id: ${escapeHtml(demoCustomerSendExecutionFinalReviewAuthorization.authorization_decision.customer_send_execution_final_review_authorization_id)}</small>
          </div>
        </article>
        <article>
          <h4>Source final review request</h4>
          <div class="draft-summary">
            <small>visible=${escapeHtml(authorization.source_final_review_request_visible)}</small>
            <small>status=${escapeHtml(authorization.source_final_review_request_summary?.request_status ?? "missing")}</small>
            <small>failure reasons=${escapeHtml(authorization.source_final_review_request_summary?.failure_reason_count ?? 0)} / risks=${escapeHtml(authorization.source_final_review_request_summary?.risk_item_count ?? 0)} / gate reasons=${escapeHtml(authorization.source_final_review_request_summary?.gate_reason_count ?? 0)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Authorization blockers and risks</h4>
          <div class="draft-summary">
            ${
              authorization.failure_reasons.length > 0
                ? authorization.failure_reasons
                    .map(
                      (reason) =>
                        `<small>${escapeHtml(reason.reason_key)}: ${escapeHtml(reason.severity)} / ${escapeHtml(reason.source_step)}</small>`,
                    )
                    .join("")
                : "<small>failure reasons: none</small>"
            }
            ${
              authorization.risk_items.length > 0
                ? authorization.risk_items
                    .map(
                      (risk) =>
                        `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                    )
                    .join("")
                : "<small>risk items: none</small>"
            }
          </div>
        </article>
        <article>
          <h4>Audit execution send locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(authorization.audit_lock.status)} / locked=${escapeHtml(authorization.audit_lock.locked)} / acknowledged=${escapeHtml(authorization.audit_lock.acknowledged)}</small>
            <small>execution lock: ${escapeHtml(authorization.execution_lock.status)} / locked=${escapeHtml(authorization.execution_lock.locked)} / acknowledged=${escapeHtml(authorization.execution_lock.acknowledged)}</small>
            <small>send lock: ${escapeHtml(authorization.send_lock.status)} / locked=${escapeHtml(authorization.send_lock.locked)} / acknowledged=${escapeHtml(authorization.send_lock.acknowledged)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(authorization.boundary_label)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
            <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionFinalReviewAuthorizationEvidencePackagePanel =
  () => {
    const evidencePackage =
      customerSendExecutionFinalReviewAuthorizationEvidencePackageRows
        .evidence_packages[0];

    return `
      <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-authorization-evidence-package-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Phase 2.50 Customer Send Execution Final Review Evidence</p>
            <h3 id="customer-send-execution-final-review-authorization-evidence-package-title">Customer send execution final review authorization evidence package and final read-only acceptance snapshot</h3>
          </div>
          <span>read-only snapshot only; no send, no delivery, no execution, no platform sync, no download, no queue, no AI, no Hooks</span>
        </div>
        <div class="draft-summary">
          <div>
            <strong>${escapeHtml(evidencePackage.customer_send_execution_final_review_authorization_evidence_package_id)}</strong>
            ${renderSourceBadge(evidencePackage.snapshot_status.replaceAll("_", " "))}
          </div>
          <p>This Phase 2.50 area aggregates Phase 2.47 preflight, Phase 2.48 request, and Phase 2.49 authorization evidence for internal final acceptance only. It is not customer-send execution and cannot trigger real action.</p>
          <small>tenant: ${escapeHtml(evidencePackage.tenant_id)} / generated: ${escapeHtml(evidencePackage.generated_at)} / read_model_only=true</small>
          <small>sendable_now=false / deliverable_now=false / executable_now=false / final_read_only_acceptance_only=true</small>
        </div>
        <div class="draft-grid" aria-label="Customer send execution final review authorization evidence summary">
          ${renderQueueEntry({
            label: "Snapshot status",
            count: evidencePackage.snapshot_status.replaceAll("_", " "),
            description: "read-only",
          })}
          ${renderQueueEntry({
            label: "Evidence steps",
            count: evidencePackage.evidence_steps.length,
            description: "2.47-2.49 chain",
          })}
          ${renderQueueEntry({
            label: "Missing steps",
            count: evidencePackage.missing_steps.length,
            description: "not backfilled",
          })}
          ${renderQueueEntry({
            label: "Risk items",
            count: evidencePackage.risk_items.length,
            description: "keeps blocked",
          })}
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Evidence steps</h4>
            <div class="draft-summary">
              ${evidencePackage.evidence_steps
                .map(
                  (step) =>
                    `<small>${escapeHtml(step.step_key)}: ${escapeHtml(step.status)} / ready=${escapeHtml(step.ready)} / risk_acknowledged=${escapeHtml(step.risk_acknowledged)}</small>`,
                )
                .join("")}
            </div>
          </article>
          <article>
            <h4>Final acceptance checks</h4>
            <div class="draft-summary">
              ${evidencePackage.final_acceptance_checks
                .map(
                  (check) =>
                    `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)} / send=${escapeHtml(check.can_trigger_send)} / delivery=${escapeHtml(check.can_trigger_delivery)} / execution=${escapeHtml(check.can_trigger_execution)}</small>`,
                )
                .join("")}
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Missing steps and risks</h4>
            <div class="draft-summary">
              ${
                evidencePackage.missing_steps.length > 0
                  ? evidencePackage.missing_steps
                      .map((step) => `<small>missing: ${escapeHtml(step)}</small>`)
                      .join("")
                  : "<small>missing steps: none</small>"
              }
              ${
                evidencePackage.risk_items.length > 0
                  ? evidencePackage.risk_items
                      .map(
                        (risk) =>
                          `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                      )
                      .join("")
                  : "<small>risk items: none</small>"
              }
            </div>
          </article>
          <article>
            <h4>Audit execution send locks</h4>
            <div class="draft-summary">
              <small>audit lock: ${escapeHtml(evidencePackage.audit_lock.status)} / locked=${escapeHtml(evidencePackage.audit_lock.locked)}</small>
              <small>execution lock: ${escapeHtml(evidencePackage.execution_lock.status)} / locked=${escapeHtml(evidencePackage.execution_lock.locked)}</small>
              <small>send lock: ${escapeHtml(evidencePackage.send_lock.status)} / locked=${escapeHtml(evidencePackage.send_lock.locked)}</small>
              <small>future real customer-send execution must recheck tenant, preflight, request, authorization, risk, execution boundary, and send boundary.</small>
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Boundary</h4>
            <div class="draft-summary">
              <small>${escapeHtml(evidencePackage.boundary_label)}</small>
              <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
              <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
            </div>
          </article>
          <article>
            <h4>Source ids</h4>
            <div class="draft-summary">
              <small>preflight: ${escapeHtml(evidencePackage.customer_send_execution_final_review_preflight_id || "missing")}</small>
              <small>request: ${escapeHtml(evidencePackage.customer_send_execution_final_review_request_id || "missing")}</small>
              <small>authorization: ${escapeHtml(evidencePackage.customer_send_execution_final_review_authorization_id || "missing")}</small>
            </div>
          </article>
        </div>
      </section>
    `;
  };

const renderCustomerSendExecutionFinalReviewOverviewPanel = () => {
  const overview = customerSendExecutionFinalReviewOverviewRows.overview;

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-overview-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.51 Customer Send Execution Final Review Overview</p>
          <h3 id="customer-send-execution-final-review-overview-title">客户发送执行最终复核总览 / 内部移交说明</h3>
        </div>
        <span>read-only internal handoff view; no send, no delivery, no execution, no export, no platform sync</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(overview.customer_send_execution_final_review_overview_id)}</strong>
          ${renderSourceBadge(overview.overview_status.replaceAll("_", " "))}
        </div>
        <p>This Phase 2.51 area reads the Phase 2.50 final acceptance snapshot only and summarizes whether the final review chain can enter internal handoff discussion. It cannot send, deliver, execute, queue, export, sync, call AI, run Hooks, or contact customers.</p>
        <small>tenant: ${escapeHtml(overview.tenant_id)} / generated: ${escapeHtml(overview.generated_at)} / source package: ${escapeHtml(overview.customer_send_execution_final_review_authorization_evidence_package_id || "missing")}</small>
        <small>overview status: ${escapeHtml(overview.overview_status)} / handoff status: ${escapeHtml(overview.handoff_status)}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / internal_handoff_view_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution final review overview summary">
        ${renderQueueEntry({
          label: "Overview status",
          count: overview.overview_status.replaceAll("_", " "),
          description: "read-only",
        })}
        ${renderQueueEntry({
          label: "Handoff status",
          count: overview.handoff_status.replaceAll("_", " "),
          description: "internal only",
        })}
        ${renderQueueEntry({
          label: "Missing steps",
          count: overview.missing_steps.length,
          description: "not backfilled",
        })}
        ${renderQueueEntry({
          label: "Risk items",
          count: overview.risk_items.length,
          description: "keeps blocked",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Evidence summary</h4>
          <div class="draft-summary">
            <small>source status: ${escapeHtml(overview.evidence_summary.source_package_status)} / source visible=${escapeHtml(overview.evidence_summary.source_package_visible)}</small>
            <small>evidence steps: ${escapeHtml(overview.evidence_summary.evidence_step_count)} / ready steps: ${escapeHtml(overview.evidence_summary.ready_step_count)} / final checks: ${escapeHtml(overview.evidence_summary.final_acceptance_check_count)}</small>
            <small>missing: ${escapeHtml(overview.evidence_summary.missing_step_count)} / risks: ${escapeHtml(overview.evidence_summary.risk_item_count)} / high risks: ${escapeHtml(overview.evidence_summary.high_risk_count)}</small>
          </div>
        </article>
        <article>
          <h4>Execution chain summary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(overview.execution_chain_summary.summary_text)}</small>
            <small>preflight: ${escapeHtml(overview.execution_chain_summary.customer_send_execution_final_review_preflight_id || "missing")}</small>
            <small>request: ${escapeHtml(overview.execution_chain_summary.customer_send_execution_final_review_request_id || "missing")}</small>
            <small>authorization: ${escapeHtml(overview.execution_chain_summary.customer_send_execution_final_review_authorization_id || "missing")}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Missing steps and risk items</h4>
          <div class="draft-summary">
            ${
              overview.missing_steps.length > 0
                ? overview.missing_steps
                    .map((step) => `<small>missing: ${escapeHtml(step)}</small>`)
                    .join("")
                : "<small>missing steps: none</small>"
            }
            ${
              overview.risk_items.length > 0
                ? overview.risk_items
                    .map(
                      (risk) =>
                        `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                    )
                    .join("")
                : "<small>risk items: none</small>"
            }
          </div>
        </article>
        <article>
          <h4>Internal handoff notes</h4>
          <div class="draft-summary">
            ${overview.internal_handoff_notes
              .map(
                (note) =>
                  `<small>${escapeHtml(note.note_key)}: ${escapeHtml(note.note_status)} / ${escapeHtml(note.source_step)}</small>`,
              )
              .join("")}
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Readiness checks</h4>
          <div class="draft-summary">
            ${overview.final_readiness_checks
              .map(
                (check) =>
                  `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)} / send=${escapeHtml(check.can_trigger_send)} / delivery=${escapeHtml(check.can_trigger_delivery)} / execution=${escapeHtml(check.can_trigger_execution)}</small>`,
              )
              .join("")}
          </div>
        </article>
        <article>
          <h4>Audit execution send locks</h4>
          <div class="draft-summary">
            <small>audit lock: ${escapeHtml(overview.audit_lock.status)} / locked=${escapeHtml(overview.audit_lock.locked)}</small>
            <small>execution lock: ${escapeHtml(overview.execution_lock.status)} / locked=${escapeHtml(overview.execution_lock.locked)}</small>
            <small>send lock: ${escapeHtml(overview.send_lock.status)} / locked=${escapeHtml(overview.send_lock.locked)}</small>
            <small>${escapeHtml(overview.non_executable_explanation.detail)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Boundary</h4>
          <div class="draft-summary">
            <small>${escapeHtml(overview.boundary_label)}</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
            <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionFinalReviewOverviewConfirmationPanel = () => {
  const confirmations =
    customerSendExecutionFinalReviewOverviewConfirmationRows.confirmations;
  const confirmation = confirmations[0];

  if (!confirmation) {
    return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-overview-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.52 Customer Send Execution Final Review Overview Confirmation</p>
          <h3 id="customer-send-execution-final-review-overview-confirmation-title">Customer send execution final review overview confirmation and non-executable protection</h3>
        </div>
        <span>waiting; no send, no delivery, no execution, no queue</span>
      </div>
      <div class="draft-summary">
        <p>No final review overview confirmation was created because the upstream final review overview is not ready. This remains a blocked/waiting read-only state.</p>
        <small>sendable now: false / deliverable now: false / executable now: false / confirmation gate only: false</small>
      </div>
    </section>
  `;
  }

  return `
    <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-overview-confirmation-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 2.52 Customer Send Execution Final Review Overview Confirmation</p>
          <h3 id="customer-send-execution-final-review-overview-confirmation-title">客户发送执行最终复核总览确认 / 不可执行保护</h3>
        </div>
        <span>gate-only confirmation record; no send, no delivery, no execution, no export, no queue, no platform sync</span>
      </div>
      <div class="draft-summary">
        <div>
          <strong>${escapeHtml(confirmation.customer_send_execution_final_review_overview_confirmation_id)}</strong>
          ${renderSourceBadge(confirmation.confirmation_status.replaceAll("_", " "))}
        </div>
        <p>Gate-only confirm, return, block, or cancel record over the Phase 2.51 final review overview. Even a confirmed record cannot send, deliver, execute, export, queue, create files, create links, sync a platform, call AI, run Hooks, or contact customers.</p>
        <small>tenant: ${escapeHtml(confirmation.tenant_id)} / created: ${escapeHtml(confirmation.created_at)} / confirmed by: ${escapeHtml(confirmation.confirmed_by)}</small>
        <small>source overview: ${escapeHtml(confirmation.customer_send_execution_final_review_overview_id)} / visible=${escapeHtml(confirmation.source_final_review_overview_visible)}</small>
        <small>decision: ${escapeHtml(confirmation.decision)} / reason: ${escapeHtml(confirmation.decision_reason)}</small>
        <small>sendable_now=false / deliverable_now=false / executable_now=false / confirmation_gate_only=true</small>
      </div>
      <div class="draft-grid" aria-label="Customer send execution final review overview confirmation summary">
        ${renderQueueEntry({
          label: "Confirmations",
          count: confirmations.length,
          description: "gate records",
        })}
        ${renderQueueEntry({
          label: "Status",
          count: confirmation.confirmation_status.replaceAll("_", " "),
          description: "not executed",
        })}
        ${renderQueueEntry({
          label: "Reasons",
          count: confirmation.blocking_or_return_reasons.length,
          description: "return block cancel",
        })}
        ${renderQueueEntry({
          label: "Executable",
          count: "false",
          description: "protected",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Source Phase 2.51 overview</h4>
          <div class="draft-summary">
            <small>overview status: ${escapeHtml(confirmation.source_final_review_overview_summary?.overview_status || "missing")}</small>
            <small>handoff status: ${escapeHtml(confirmation.source_final_review_overview_summary?.handoff_status || "missing")}</small>
            <small>source snapshot: ${escapeHtml(confirmation.source_final_review_overview_summary?.source_snapshot_status || "missing")}</small>
            <small>missing steps: ${escapeHtml(confirmation.source_final_review_overview_summary?.missing_step_count ?? "missing")} / risk items: ${escapeHtml(confirmation.source_final_review_overview_summary?.risk_item_count ?? "missing")}</small>
          </div>
        </article>
        <article>
          <h4>Risk acknowledgement and locks</h4>
          <div class="draft-summary">
            <small>risk acknowledged: ${escapeHtml(confirmation.risk_acknowledged)}</small>
            <small>audit lock: ${escapeHtml(confirmation.audit_lock.status)} / locked=${escapeHtml(confirmation.audit_lock.locked)} / acknowledged=${escapeHtml(confirmation.audit_lock.acknowledged)}</small>
            <small>execution lock: ${escapeHtml(confirmation.execution_lock.status)} / locked=${escapeHtml(confirmation.execution_lock.locked)} / acknowledged=${escapeHtml(confirmation.execution_lock.acknowledged)}</small>
            <small>send lock: ${escapeHtml(confirmation.send_lock.status)} / locked=${escapeHtml(confirmation.send_lock.locked)} / acknowledged=${escapeHtml(confirmation.send_lock.acknowledged)}</small>
          </div>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Return block cancel reasons</h4>
          <div class="draft-summary">
            ${
              confirmation.blocking_or_return_reasons.length > 0
                ? confirmation.blocking_or_return_reasons
                    .map(
                      (reason) =>
                        `<small>${escapeHtml(reason.reason_key)}: ${escapeHtml(reason.severity)} / ${escapeHtml(reason.source_step)}</small>`,
                    )
                    .join("")
                : "<small>return/block/cancel reasons: none</small>"
            }
          </div>
        </article>
        <article>
          <h4>不可发送 / 不可投递 / 不可执行</h4>
          <div class="draft-summary">
            <small>${escapeHtml(confirmation.non_executable_protection.label)}</small>
            <small>confirmation_does_not_send_customer=true / confirmation_does_not_deliver_customer=true</small>
            <small>confirmation_does_not_create_execution_request=true / confirmation_does_not_create_task=true / confirmation_does_not_create_platform_request=true</small>
            <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderCustomerSendExecutionFinalReviewOverviewConfirmationEvidencePackagePanel =
  () => {
    const evidencePackage =
      customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageRows
        .evidence_packages[0];

    return `
      <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-overview-confirmation-evidence-package-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Phase 2.53 Customer Send Execution Final Review Evidence Package</p>
            <h3 id="customer-send-execution-final-review-overview-confirmation-evidence-package-title">Customer send execution final review overview confirmation chain evidence package / final non-executable checklist</h3>
          </div>
          <span>read-only evidence package; no send, no delivery, no execution, no export, no queue, no platform sync</span>
        </div>
        <div class="draft-summary">
          <div>
            <strong>${escapeHtml(evidencePackage.customer_send_execution_final_review_overview_confirmation_evidence_package_id)}</strong>
            ${renderSourceBadge(evidencePackage.package_status.replaceAll("_", " "))}
          </div>
          <p>This Phase 2.53 area aggregates the visible Phase 2.50 final review authorization evidence package, Phase 2.51 overview, and Phase 2.52 overview confirmation. It is a final non-executable checklist only.</p>
          <small>tenant: ${escapeHtml(evidencePackage.tenant_id)} / generated: ${escapeHtml(evidencePackage.generated_at)}</small>
          <small>source Phase 2.50: ${escapeHtml(evidencePackage.customer_send_execution_final_review_authorization_evidence_package_id || "missing")}</small>
          <small>source Phase 2.51: ${escapeHtml(evidencePackage.customer_send_execution_final_review_overview_id || "missing")} / source Phase 2.52: ${escapeHtml(evidencePackage.customer_send_execution_final_review_overview_confirmation_id || "missing")}</small>
          <small>sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
        </div>
        <div class="draft-grid" aria-label="Customer send execution final review overview confirmation evidence package summary">
          ${renderQueueEntry({
            label: "Package status",
            count: evidencePackage.package_status.replaceAll("_", " "),
            description: "read-only",
          })}
          ${renderQueueEntry({
            label: "Evidence steps",
            count: evidencePackage.evidence_steps.length,
            description: "source chain",
          })}
          ${renderQueueEntry({
            label: "Missing steps",
            count: evidencePackage.missing_steps.length,
            description: "not backfilled",
          })}
          ${renderQueueEntry({
            label: "Risk items",
            count: evidencePackage.risk_items.length,
            description: "kept visible",
          })}
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Evidence steps</h4>
            <div class="draft-summary">
              ${evidencePackage.evidence_steps
                .map(
                  (step) =>
                    `<small>${escapeHtml(step.step_key)}: ${escapeHtml(step.status)} / ready=${escapeHtml(step.ready)} / risk_acknowledged=${escapeHtml(step.risk_acknowledged)}</small>`,
                )
                .join("")}
            </div>
          </article>
          <article>
            <h4>Final non-executable checks</h4>
            <div class="draft-summary">
              ${evidencePackage.final_non_executable_checks
                .map(
                  (check) =>
                    `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)} / send=${escapeHtml(check.can_trigger_send)} / delivery=${escapeHtml(check.can_trigger_delivery)} / execution=${escapeHtml(check.can_trigger_execution)}</small>`,
                )
                .join("")}
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Missing steps and risk items</h4>
            <div class="draft-summary">
              ${
                evidencePackage.missing_steps.length > 0
                  ? evidencePackage.missing_steps
                      .map((step) => `<small>missing: ${escapeHtml(step)}</small>`)
                      .join("")
                  : "<small>missing steps: none</small>"
              }
              ${
                evidencePackage.risk_items.length > 0
                  ? evidencePackage.risk_items
                      .map(
                        (risk) =>
                          `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                      )
                      .join("")
                  : "<small>risk items: none</small>"
              }
            </div>
          </article>
          <article>
            <h4>Audit execution send locks</h4>
            <div class="draft-summary">
              <small>audit lock: ${escapeHtml(evidencePackage.audit_lock.status)} / locked=${escapeHtml(evidencePackage.audit_lock.locked)} / acknowledged=${escapeHtml(evidencePackage.audit_lock.acknowledged)}</small>
              <small>execution lock: ${escapeHtml(evidencePackage.execution_lock.status)} / locked=${escapeHtml(evidencePackage.execution_lock.locked)} / acknowledged=${escapeHtml(evidencePackage.execution_lock.acknowledged)}</small>
              <small>send lock: ${escapeHtml(evidencePackage.send_lock.status)} / locked=${escapeHtml(evidencePackage.send_lock.locked)} / acknowledged=${escapeHtml(evidencePackage.send_lock.acknowledged)}</small>
              <small>Future real customer-send execution must recheck tenant, Phase 2.50, Phase 2.51, Phase 2.52, risk, audit lock, execution lock, and send lock.</small>
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Non-executable boundary</h4>
            <div class="draft-summary">
              <small>${escapeHtml(evidencePackage.non_executable_explanation)}</small>
              <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
              <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
            </div>
          </article>
        </div>
      </section>
    `;
  };

const renderCustomerSendExecutionFinalReviewOverviewConfirmationPreflightPanel =
  () => {
    const preflight =
      customerSendExecutionFinalReviewOverviewConfirmationPreflightRows
        .preflights[0];

    return `
      <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-overview-confirmation-preflight-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Phase 2.54 Customer Send Execution Final Review Preflight</p>
            <h3 id="customer-send-execution-final-review-overview-confirmation-preflight-title">客户发送执行最终复核总览确认链路预检 / 失败原因</h3>
          </div>
          <span>read-only preflight; no send, no delivery, no execution, no export, no queue, no platform sync</span>
        </div>
        <div class="draft-summary">
          <div>
            <strong>${escapeHtml(preflight.customer_send_execution_final_review_overview_confirmation_preflight_id)}</strong>
            ${renderSourceBadge(preflight.preflight_status.replaceAll("_", " "))}
          </div>
          <p>This Phase 2.54 area reads the Phase 2.53 final review overview-confirmation evidence package and explains whether the chain is ready for future human discussion, which failure reasons remain, which manual actions are required, and why it still cannot send, deliver, or execute.</p>
          <small>tenant: ${escapeHtml(preflight.tenant_id)} / generated: ${escapeHtml(preflight.generated_at)}</small>
          <small>source Phase 2.53: ${escapeHtml(preflight.customer_send_execution_final_review_overview_confirmation_evidence_package_id || "missing")}</small>
          <small>sendable_now=false / deliverable_now=false / executable_now=false / read_model_only=true</small>
        </div>
        <div class="draft-grid" aria-label="Customer send execution final review overview confirmation preflight summary">
          ${renderQueueEntry({
            label: "Preflight status",
            count: preflight.preflight_status.replaceAll("_", " "),
            description: "read-only",
          })}
          ${renderQueueEntry({
            label: "Failure reasons",
            count: preflight.failure_reasons.length,
            description: "visible",
          })}
          ${renderQueueEntry({
            label: "Manual actions",
            count: preflight.manual_actions_required.length,
            description: "human only",
          })}
          ${renderQueueEntry({
            label: "Risk items",
            count: preflight.risk_items.length,
            description: "kept visible",
          })}
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Failure reasons</h4>
            <div class="draft-summary">
              ${
                preflight.failure_reasons.length > 0
                  ? preflight.failure_reasons
                      .map(
                        (reason) =>
                          `<small>${escapeHtml(reason.reason_key)}: ${escapeHtml(reason.severity)} / ${escapeHtml(reason.source_step)}</small>`,
                      )
                      .join("")
                  : "<small>failure reasons: none</small>"
              }
            </div>
          </article>
          <article>
            <h4>Manual actions required</h4>
            <div class="draft-summary">
              ${preflight.manual_actions_required
                .map(
                  (action) =>
                    `<small>${escapeHtml(action.action_key)}: ${escapeHtml(action.action_status)} / ${escapeHtml(action.source_step)}</small>`,
                )
                .join("")}
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Evidence steps</h4>
            <div class="draft-summary">
              ${preflight.evidence_steps
                .map(
                  (step) =>
                    `<small>${escapeHtml(step.step_key)}: ${escapeHtml(step.status)} / ready=${escapeHtml(step.ready)} / risk_acknowledged=${escapeHtml(step.risk_acknowledged)}</small>`,
                )
                .join("")}
            </div>
          </article>
          <article>
            <h4>Missing steps and risks</h4>
            <div class="draft-summary">
              ${
                preflight.missing_steps.length > 0
                  ? preflight.missing_steps
                      .map((step) => `<small>missing: ${escapeHtml(step)}</small>`)
                      .join("")
                  : "<small>missing steps: none</small>"
              }
              ${
                preflight.risk_items.length > 0
                  ? preflight.risk_items
                      .map(
                        (risk) =>
                          `<small>${escapeHtml(risk.risk_key)}: ${escapeHtml(risk.severity)} / ${escapeHtml(risk.source_step)}</small>`,
                      )
                      .join("")
                  : "<small>risk items: none</small>"
              }
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Final review overview confirmation checks</h4>
            <div class="draft-summary">
              ${preflight.final_review_overview_confirmation_checks
                .map(
                  (check) =>
                    `<small>${escapeHtml(check.check_key)}: ${escapeHtml(check.check_status)} / send=${escapeHtml(check.can_trigger_send)} / delivery=${escapeHtml(check.can_trigger_delivery)} / execution=${escapeHtml(check.can_trigger_execution)}</small>`,
                )
                .join("")}
            </div>
          </article>
          <article>
            <h4>Audit execution send locks</h4>
            <div class="draft-summary">
              <small>audit lock: ${escapeHtml(preflight.audit_lock.status)} / locked=${escapeHtml(preflight.audit_lock.locked)} / acknowledged=${escapeHtml(preflight.audit_lock.acknowledged)}</small>
              <small>execution lock: ${escapeHtml(preflight.execution_lock.status)} / locked=${escapeHtml(preflight.execution_lock.locked)} / acknowledged=${escapeHtml(preflight.execution_lock.acknowledged)}</small>
              <small>send lock: ${escapeHtml(preflight.send_lock.status)} / locked=${escapeHtml(preflight.send_lock.locked)} / acknowledged=${escapeHtml(preflight.send_lock.acknowledged)}</small>
              <small>Future real customer-send execution must recheck tenant, Phase 2.53, risk, final checks, audit lock, execution lock, and send lock.</small>
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>不可发送 / 不可投递 / 不可执行</h4>
            <div class="draft-summary">
              <small>${escapeHtml(preflight.non_executable_explanation)}</small>
              <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
              <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
            </div>
          </article>
        </div>
      </section>
    `;
  };

const renderCustomerSendExecutionFinalReviewOverviewConfirmationRequestPanel =
  () => {
    const request =
      customerSendExecutionFinalReviewOverviewConfirmationRequestRows
        .requests[0];

    return `
      <section class="workbench-panel" aria-labelledby="customer-send-execution-final-review-overview-confirmation-request-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Phase 2.55 Customer Send Execution Final Review Request Gate</p>
            <h3 id="customer-send-execution-final-review-overview-confirmation-request-title">客户发送执行最终复核总览确认链路申请占位 / 人工授权闸门</h3>
          </div>
          <span>request, return, block, or cancel record only; no send, delivery, execution, export, queue, or platform sync</span>
        </div>
        <div class="draft-summary">
          <div>
            <strong>${escapeHtml(request.customer_send_execution_final_review_overview_confirmation_request_id)}</strong>
            ${renderSourceBadge(request.request_status.replaceAll("_", " "))}
          </div>
          <p>This Phase 2.55 area records a tenant-scoped gate decision based on the Phase 2.54 preflight. Even a pending authorization request is still non-sendable, non-deliverable, and non-executable.</p>
          <small>tenant: ${escapeHtml(request.tenant_id)} / created: ${escapeHtml(request.created_at)} / requested by: ${escapeHtml(request.requested_by)}</small>
          <small>source Phase 2.54 preflight: ${escapeHtml(request.customer_send_execution_final_review_overview_confirmation_preflight_id)}</small>
          <small>decision: ${escapeHtml(request.decision)} / reason: ${escapeHtml(request.decision_reason)}</small>
          <small>sendable_now=false / deliverable_now=false / executable_now=false / authorization_gate_only=true</small>
        </div>
        <div class="draft-grid" aria-label="Customer send execution final review overview confirmation request summary">
          ${renderQueueEntry({
            label: "Request status",
            count: request.request_status.replaceAll("_", " "),
            description: "gate only",
          })}
          ${renderQueueEntry({
            label: "Failure reasons",
            count: request.failure_reasons.length,
            description: "copied from preflight",
          })}
          ${renderQueueEntry({
            label: "Manual actions",
            count: request.manual_actions_required.length,
            description: "human only",
          })}
          ${renderQueueEntry({
            label: "Risk items",
            count: request.risk_items.length,
            description: "kept visible",
          })}
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Source preflight and decision</h4>
            <div class="draft-summary">
              <small>source visible: ${escapeHtml(request.source_preflight_visible)} / source status: ${escapeHtml(request.source_preflight_summary?.preflight_status ?? "missing")}</small>
              <small>preflight status at request: ${escapeHtml(request.preflight_status_at_request)}</small>
              <small>risk acknowledged: ${escapeHtml(request.risk_acknowledged)} / source checks satisfied: ${escapeHtml(request.source_checks_satisfied)}</small>
              <small>return/block/cancel reasons: ${escapeHtml(request.blocking_or_return_reasons.map((reason) => `${reason.reason_key}:${reason.severity}`).join(", ") || "none")}</small>
            </div>
          </article>
          <article>
            <h4>Audit execution send locks</h4>
            <div class="draft-summary">
              <small>audit lock: ${escapeHtml(request.audit_lock.status)} / locked=${escapeHtml(request.audit_lock.locked)} / acknowledged=${escapeHtml(request.audit_lock.acknowledged)}</small>
              <small>execution lock: ${escapeHtml(request.execution_lock.status)} / locked=${escapeHtml(request.execution_lock.locked)} / acknowledged=${escapeHtml(request.execution_lock.acknowledged)}</small>
              <small>send lock: ${escapeHtml(request.send_lock.status)} / locked=${escapeHtml(request.send_lock.locked)} / acknowledged=${escapeHtml(request.send_lock.acknowledged)}</small>
              <small>Future real customer-send execution must recheck tenant, Phase 2.54 preflight, request, future authorization, risk, audit lock, execution lock, and send lock.</small>
            </div>
          </article>
        </div>
        <div class="workbench-columns">
          <article>
            <h4>Failure, manual action, and risk details</h4>
            <div class="draft-summary">
              <small>failure reasons: ${escapeHtml(request.failure_reasons.map((reason) => `${reason.reason_key}:${reason.severity}`).join(", ") || "none")}</small>
              <small>manual actions required: ${escapeHtml(request.manual_actions_required.map((action) => `${action.action_key}:${action.action_status}`).join(", ") || "none")}</small>
              <small>risk items: ${escapeHtml(request.risk_items.map((risk) => `${risk.risk_key}:${risk.severity}`).join(", ") || "none")}</small>
            </div>
          </article>
          <article>
            <h4>不可发送 / 不可投递 / 不可执行</h4>
            <div class="draft-summary">
              <small>${escapeHtml(request.boundary_label)}</small>
              <small>customer_message_sent=false / platform_write_performed=false / queue_record_created=false / worker_started=false</small>
              <small>real_model_network_called=false / real_training_started=false / vector_store_written=false / external_hooks_called=false</small>
            </div>
          </article>
        </div>
      </section>
    `;
  };

const renderLearningReportExportPlanPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-plan-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.21 Export Plan Preview</p>
        <h3 id="report-export-plan-title">Delivery report export execution plan and artifact manifest preview</h3>
      </div>
      <span>read-only execution plan only; no report file is generated and nothing is sent or synced</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(reportExportPlanRows.plans[0]?.export_plan_id ?? "no_plan")}</strong>
        ${renderSourceBadge(reportExportPlanRows.plans[0]?.plan_status.replaceAll("_", " ") ?? "missing")}
      </div>
      <p>This plan previews the candidate output label and manifest for an approved-for-later export request. It is not an exported file, it has no download or send action, and it cannot apply learning proposals.</p>
      <small>tenant: ${escapeHtml(reportExportPlanRows.tenant_id)} / plans: ${escapeHtml(reportExportPlanRows.plans.length)} / read model only: true / manifest preview only: true</small>
      <small>real file created: false / disk report written: false / platform write performed: false / real model called: false / training started: false / vector store written: false / external hooks called: false</small>
    </div>
    <div class="draft-grid" aria-label="Report export execution plan summary">
      ${renderQueueEntry({
        label: "Plan status",
        count: reportExportPlanRows.plans[0]?.plan_status.replaceAll("_", " ") ?? "missing",
        description: "read-only plan state",
      })}
      ${renderQueueEntry({
        label: "Candidate format",
        count: reportExportPlanRows.plans[0]?.planned_format.replaceAll("_", " ") || "none",
        description: "from request label",
      })}
      ${renderQueueEntry({
        label: "Manifest items",
        count: reportExportPlanRows.plans[0]?.artifact_manifest_preview.length ?? 0,
        description: "preview only",
      })}
      ${renderQueueEntry({
        label: "Risk items",
        count: reportExportPlanRows.plans[0]?.risk_items.length ?? 0,
        description: "reported, not repaired",
      })}
    </div>
    <div class="proposal-list">
      ${renderReportExportPlanRows()}
    </div>
  </section>
`;

const renderLearningReportExportPlanConfirmationPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-plan-confirmation-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.22 Export Plan Final Gate</p>
        <h3 id="report-export-plan-confirmation-title">Export plan final confirmation and non-executable protection</h3>
      </div>
      <span>confirm, cancel, or block records only; confirmation is not file generation and cannot execute export</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(demoReportExportPlanConfirmation?.confirmation.export_plan_confirmation_id ?? "no_confirmation")}</strong>
        ${renderSourceBadge(demoReportExportPlanConfirmation?.confirmation.decision.replaceAll("_", " ") ?? "missing")}
      </div>
      <p>Confirmation does not mean a file has been generated. There is still no PDF, Word, Excel, HTML, download, customer send, platform sync, or learning apply output; the execution lock only says a future real export phase must re-check the full chain.</p>
      <small>tenant: ${escapeHtml(reportExportPlanConfirmationRows.tenant_id)} / confirmations: ${escapeHtml(reportExportPlanConfirmationRows.confirmations.length)} / final confirmation gate only: true / executable now: false</small>
      <small>real file created: false / disk report written: false / platform write performed: false / real model called: false / training started: false / vector store written: false / external hooks called: false</small>
    </div>
    <div class="draft-grid" aria-label="Report export plan final confirmation summary">
      ${renderQueueEntry({
        label: "Decision",
        count:
          demoReportExportPlanConfirmation?.confirmation.decision.replaceAll(
            "_",
            " ",
          ) ?? "missing",
        description: "gate decision only",
      })}
      ${renderQueueEntry({
        label: "Risk acknowledged",
        count: demoReportExportPlanConfirmation?.confirmation.risk_acknowledged
          ? "true"
          : "false",
        description: "audit flag",
      })}
      ${renderQueueEntry({
        label: "Execution lock",
        count:
          demoReportExportPlanConfirmation?.confirmation.execution_lock.status.replaceAll(
            "_",
            " ",
          ) ?? "missing",
        description: "future recheck only",
      })}
      ${renderQueueEntry({
        label: "Executable now",
        count: "false",
        description: "no export action",
      })}
    </div>
    <div class="proposal-list">
      ${renderReportExportPlanConfirmationRows()}
    </div>
  </section>
`;

const renderLearningReportExportAuditEvidencePackagePanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-audit-evidence-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.23 Export Audit Evidence</p>
        <h3 id="report-export-audit-evidence-title">Export audit evidence package and pre-execution checklist</h3>
      </div>
      <span>pre-execution review only; not a generated file and not customer delivery</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(reportExportAuditEvidencePackageRows.evidence_packages[0]?.export_audit_evidence_package_id ?? "no_package")}</strong>
        ${renderSourceBadge(reportExportAuditEvidencePackageRows.evidence_packages[0]?.package_status.replaceAll("_", " ") ?? "missing")}
      </div>
      <p>This read model gathers the report preview, export request, export plan, final gate, missing evidence, risks, and pre-execution checklist. It cannot generate, export, download, send, sync, or apply anything.</p>
      <small>tenant: ${escapeHtml(reportExportAuditEvidencePackageRows.tenant_id)} / packages: ${escapeHtml(reportExportAuditEvidencePackageRows.evidence_packages.length)} / pre-execution review only: true / executable now: false</small>
      <small>real file created: false / disk report written: false / platform write performed: false / real model called: false / training started: false / vector store written: false / external hooks called: false</small>
    </div>
    <div class="draft-grid" aria-label="Report export audit evidence package summary">
      ${renderQueueEntry({
        label: "Package status",
        count:
          reportExportAuditEvidencePackageRows.evidence_packages[0]?.package_status.replaceAll(
            "_",
            " ",
          ) ?? "missing",
        description: "review state only",
      })}
      ${renderQueueEntry({
        label: "Missing steps",
        count:
          reportExportAuditEvidencePackageRows.evidence_packages[0]?.missing_steps.length ?? 0,
        description: "reported only",
      })}
      ${renderQueueEntry({
        label: "Risk items",
        count:
          reportExportAuditEvidencePackageRows.evidence_packages[0]?.risk_items.length ?? 0,
        description: "requires review",
      })}
      ${renderQueueEntry({
        label: "Executable now",
        count: "false",
        description: "no export action",
      })}
    </div>
    <div class="proposal-list">
      ${renderReportExportAuditEvidencePackageRows()}
    </div>
  </section>
`;

const renderLearningReportExportExecutionPreflightPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-execution-preflight-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.24 Export Execution Preflight</p>
        <h3 id="report-export-execution-preflight-title">导出执行预检与失败原因视图</h3>
      </div>
      <span>future export preflight only; not a generated file, download, send, sync, or apply action</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(reportExportExecutionPreflightRows.preflights[0]?.export_execution_preflight_id ?? "no_preflight")}</strong>
        ${renderSourceBadge(reportExportExecutionPreflightRows.preflights[0]?.preflight_status.replaceAll("_", " ") ?? "missing")}
      </div>
      <p>这是未来真实导出前的 deterministic 预检，不是已生成文件，也不会发送给客户。它只展示当前 evidence package 是否满足预检、哪些原因会阻止导出、哪些人工事项仍需处理。</p>
      <small>tenant: ${escapeHtml(reportExportExecutionPreflightRows.tenant_id)} / preflights: ${escapeHtml(reportExportExecutionPreflightRows.preflights.length)} / read model only: true / executable now: false</small>
      <small>real file created: false / disk report written: false / platform write performed: false / real model called: false / training started: false / vector store written: false / external hooks called: false</small>
    </div>
    <div class="draft-grid" aria-label="Report export execution preflight summary">
      ${renderQueueEntry({
        label: "Preflight status",
        count:
          reportExportExecutionPreflightRows.preflights[0]?.preflight_status.replaceAll(
            "_",
            " ",
          ) ?? "missing",
        description: "future preflight state",
      })}
      ${renderQueueEntry({
        label: "Failure reasons",
        count:
          reportExportExecutionPreflightRows.preflights[0]?.failure_reasons.length ?? 0,
        description: "deterministic only",
      })}
      ${renderQueueEntry({
        label: "Manual actions",
        count:
          reportExportExecutionPreflightRows.preflights[0]?.manual_actions_required.length ?? 0,
        description: "staff review remains",
      })}
      ${renderQueueEntry({
        label: "Executable now",
        count: "false",
        description: "no real export",
      })}
    </div>
    <div class="proposal-list">
      ${renderReportExportExecutionPreflightRows()}
    </div>
  </section>
`;

const renderLearningReportExportRequestPanel = () => `
  <section class="workbench-panel" aria-labelledby="report-export-request-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.20 Export Gate</p>
        <h3 id="report-export-request-title">Delivery report export request and human approval gate</h3>
      </div>
      <span>approval is not a completed export; no PDF, Word, Excel, or HTML file is generated and nothing is sent to customers</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(demoReportExportApproval.request.report_export_request_id)}</strong>
        ${renderSourceBadge(demoReportExportApproval.request.request_status.replaceAll("_", " "))}
      </div>
      <p>Approval only allows a later phase to consider report output. It is not an exported file, does not create PDF/Word/Excel/HTML, does not send anything to customers, does not sync a platform, and does not apply learning.</p>
      <small>tenant: ${escapeHtml(demoReportExportApproval.request.tenant_id)} / source preview: ${escapeHtml(demoReportExportApproval.request.delivery_report_preview_id)} / requested format: ${escapeHtml(demoReportExportApproval.request.requested_format)}</small>
      <small>approval required: true / decision: ${escapeHtml(demoReportExportApproval.request.approval_decision)} / approved by: ${escapeHtml(demoReportExportApproval.request.approved_by)} / risk acknowledged: ${demoReportExportApproval.request.risk_acknowledged ? "true" : "false"}</small>
    </div>
    <div class="draft-grid" aria-label="Report export request approval gate summary">
      ${renderQueueEntry({
        label: "Request status",
        count: demoReportExportApproval.request.request_status.replaceAll("_", " "),
        description: "gate status only",
      })}
      ${renderQueueEntry({
        label: "Candidate format",
        count: demoReportExportApproval.request.requested_format.replaceAll("_", " "),
        description: "future label only",
      })}
      ${renderQueueEntry({
        label: "Approval decision",
        count: demoReportExportApproval.request.approval_decision || "pending",
        description: "manual gate record",
      })}
      ${renderQueueEntry({
        label: "Risk acknowledged",
        count: demoReportExportApproval.request.risk_acknowledged ? "true" : "false",
        description: "audit flag only",
      })}
    </div>
    <div class="proposal-list">
      ${renderReportExportRequestRows()}
    </div>
  </section>
`;

const renderLearningDeliveryReportPreviewPanel = () => `
  <section class="workbench-panel" aria-labelledby="delivery-report-preview-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.19 Report Preview</p>
        <h3 id="delivery-report-preview-title">学习链路交付报告草案与脱敏预览</h3>
      </div>
      <span>tenant-scoped read model only; this is not a generated file, not a customer message, and not a knowledge/style/rule/model configuration write</span>
    </div>
    <div class="draft-summary">
      <div>
        <strong>${escapeHtml(learningDeliveryReportPreview.delivery_report_preview_id)}</strong>
        ${renderSourceBadge(learningDeliveryReportPreview.report_status.replaceAll("_", " "))}
      </div>
      <p>这是只读报告草案，不是已导出文件，不会发送给客户，不会写入知识库、话术、规则或模型配置。</p>
      <small>tenant: ${escapeHtml(learningDeliveryReportPreview.tenant_id)} / source snapshot: ${escapeHtml(learningDeliveryReportPreview.source_snapshot_id)} / generated: ${escapeHtml(learningDeliveryReportPreview.generated_at)}</small>
      <small>read model only: true / disk report written: false / real file created: false / platform write performed: false / real model called: false / training started: false / vector store written: false / external hooks called: false</small>
    </div>
    <div class="draft-grid" aria-label="Learning delivery report preview summary">
      ${renderQueueEntry({
        label: "Report status",
        count: learningDeliveryReportPreview.report_status.replaceAll("_", " "),
        description: "preview status only",
      })}
      ${renderQueueEntry({
        label: "Report sections",
        count: learningDeliveryReportPreview.report_sections.length,
        description: "read-only draft structure",
      })}
      ${renderQueueEntry({
        label: "Redacted fields",
        count: learningDeliveryReportPreview.redaction_summary.redacted_fields.length,
        description: "sensitive source fragments summarized",
      })}
      ${renderQueueEntry({
        label: "Unsafe terms",
        count: learningDeliveryReportPreview.redaction_summary.unsafe_terms_found.length,
        description: "categories only, no raw values",
      })}
      ${renderQueueEntry({
        label: "Checked fields",
        count: learningDeliveryReportPreview.redaction_summary.checked_field_count,
        description: "local deterministic scan",
      })}
      ${renderQueueEntry({
        label: "Source risks",
        count: learningAcceptanceSnapshot.risk_items.length,
        description: "reported, not repaired",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Report draft sections</h4>
        <div class="proposal-list">
          ${renderDeliveryReportSectionRows()}
        </div>
      </article>
      <article>
        <h4>Redaction and handoff preview</h4>
        <ul class="conversation-list">
          ${renderDeliveryRedactionRows()}
        </ul>
        <div class="draft-summary">
          <small>${escapeHtml(learningDeliveryReportPreview.risk_disclaimer)}</small>
          ${renderDeliveryHandoffSummary()}
        </div>
      </article>
    </div>
  </section>
`;

const renderLearningEvidencePackageRows = () =>
  learningEvidencePackageRows.evidence_packages
    .map(
      (evidencePackage) => `
        <article class="proposal-card evidence-package">
          <div>
            <strong>${escapeHtml(evidencePackage.evidence_package_id)}</strong>
            ${renderSourceBadge(evidencePackage.chain_status.replaceAll("_", " "))}
          </div>
          <p>这是只读证据包，不代表已应用，不会写入知识库、话术、规则或模型配置。</p>
          <small>proposal: ${escapeHtml(evidencePackage.learning_proposal_id)} / generated: ${escapeHtml(evidencePackage.generated_at)}</small>
          <small>missing steps: ${escapeHtml(evidencePackage.missing_steps.join(", ") || "none")}</small>
          <small>feedback refs: ${escapeHtml(evidencePackage.evidence_refs.review_decision_ids.join(", ") || "none")} / preview: ${escapeHtml(evidencePackage.evidence_refs.change_preview_id || "none")} / request: ${escapeHtml(evidencePackage.evidence_refs.apply_request_id || "none")} / decision: ${escapeHtml(evidencePackage.evidence_refs.confirmation_decision_id || "none")}</small>
          <small>risk flags: ${escapeHtml(evidencePackage.risk_summary.risk_flags.join(", ") || "none")} / risk acknowledged: ${evidencePackage.risk_summary.risk_acknowledged ? "yes" : "no"} / unconfirmed risk: ${evidencePackage.risk_summary.has_unconfirmed_risk ? "yes" : "no"}</small>
          <small>audit lock: ${evidencePackage.audit_lock_summary.has_audit_lock ? "locked" : "not locked"} / ${escapeHtml(evidencePackage.audit_lock_summary.status)} / chain verification: ${evidencePackage.audit_lock_summary.requires_chain_verification ? "required" : "not required"}</small>
          <small>${escapeHtml(evidencePackage.audit_lock_summary.label)}</small>
          <small>read model only: true / effective change created: false / knowledge updated: false / speech samples updated: false / rules updated: false / merchant config updated: false / model settings updated: false / platform sent: false</small>
          <ul class="conversation-list evidence-steps">
            ${renderEvidenceChainSteps(evidencePackage.chain_steps)}
          </ul>
        </article>
      `,
    )
    .join("");

const renderLearningProposalPanel = () => `
  <section class="workbench-panel" aria-labelledby="learning-proposal-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 2.17-2.19 Learning Evidence</p>
        <h3 id="learning-proposal-title">Evidence packages and audit timeline</h3>
      </div>
      <span>tenant-scoped read model only; it aggregates feedback, proposal review, preview, request, final decision, and audit lock evidence without creating an apply button, endpoint, or effective write</span>
    </div>
    <div class="draft-grid" aria-label="Learning proposal boundary">
      ${renderQueueEntry({
        label: "Evidence packages",
        count: learningEvidencePackageRows.evidence_packages.length,
        description: "read-only chain packages",
      })}
      ${renderQueueEntry({
        label: "Confirmed later",
        count: countEvidencePackagesByStatus("confirmed_for_later_execution"),
        description: "audit status, not effective",
      })}
      ${renderQueueEntry({
        label: "Blocked packages",
        count: countEvidencePackagesByStatus("blocked"),
        description: "risk/audit state only",
      })}
      ${renderQueueEntry({
        label: "Incomplete packages",
        count: countEvidencePackagesByStatus("incomplete"),
        description: "missing source evidence",
      })}
      ${renderQueueEntry({
        label: "Pending proposals",
        count: learningProposalRows.proposals.length,
        description: "draft status remains pending_review",
      })}
      ${renderQueueEntry({
        label: "Generated this run",
        count: demoLearningProposalGeneration.generated_count,
        description: "local deterministic rules",
      })}
      ${renderQueueEntry({
        label: "Approved for later",
        count: countProposalReviewsByDecision(
          learningProposalReviewDecisions.APPROVE_FOR_LATER,
        ),
        description: "reviewed, still not applied",
      })}
      ${renderQueueEntry({
        label: "Rejected reviews",
        count: countProposalReviewsByDecision(
          learningProposalReviewDecisions.REJECT,
        ),
        description: "proposal remains recorded",
      })}
      ${renderQueueEntry({
        label: "Needs evidence",
        count: countProposalReviewsByDecision(
          learningProposalReviewDecisions.NEEDS_MORE_EVIDENCE,
        ),
        description: "does not trigger generation",
      })}
      ${renderQueueEntry({
        label: "Change previews",
        count: learningProposalChangePreviewRows.previews.length,
        description: "preview/read model only",
      })}
      ${renderQueueEntry({
        label: "Generated previews",
        count: demoChangePreviewGeneration.generated_count,
        description: "approved-for-later only",
      })}
      ${renderQueueEntry({
        label: "Apply requests",
        count: learningProposalApplyRequestRows.requests.length,
        description: "gate/audit statuses only",
      })}
      ${renderQueueEntry({
        label: "Generated requests",
        count: demoApplyRequestGeneration.created_count,
        description: "requires existing preview",
      })}
      ${renderQueueEntry({
        label: "Final decisions",
        count: learningProposalConfirmationDecisionRows.decisions.length,
        description: "confirmation/cancel/block only",
      })}
      ${renderQueueEntry({
        label: "Audit locks",
        count: learningProposalConfirmationDecisionRows.decisions.filter(
          (decision) => decision.audit_lock.locked,
        ).length,
        description: "future execution must re-check chain",
      })}
    </div>
    <div class="proposal-list" aria-label="Learning evidence packages and audit timeline">
      ${renderLearningEvidencePackageRows()}
    </div>
    <div class="proposal-list" aria-label="Final confirmation decisions and audit locks">
      ${renderConfirmationDecisionRows()}
    </div>
    <div class="proposal-list" aria-label="Final confirmation apply requests">
      ${renderApplyRequestRows()}
    </div>
    <div class="proposal-list" aria-label="Application-before change previews">
      ${renderChangePreviewRows()}
    </div>
    <div class="proposal-list">
      ${renderLearningProposalRows()}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Proposal review records</h4>
        <ul class="conversation-list">
          ${renderLearningProposalReviewRows()}
        </ul>
      </article>
      <article>
        <h4>Evidence package boundary</h4>
        <div class="draft-summary">
          <p>Evidence packages aggregate the learning chain for audit and traceability only. They do not represent effective application, and nothing is written to knowledge, speech samples, rules, merchant config, model settings, messages, training, or platform delivery.</p>
          <small>Decision fields include decision, decision reason, risk acknowledgement, decision maker, and audit lock only.</small>
          <small>Evidence package ids: ${escapeHtml(learningEvidencePackageRows.evidence_packages.map((item) => item.evidence_package_id).join(", ") || "none")}</small>
          <small>Demo confirmation decision: ${escapeHtml(demoConfirmationDecision?.decision.id ?? "none")} / audit lock: ${demoConfirmationDecision?.decision.audit_lock.locked ? "locked" : "none"}</small>
          <small>Demo review ids: approved ${escapeHtml(demoApprovedProposalReview?.review.id ?? "none")} / rejected ${escapeHtml(demoRejectedProposalReview?.review.id ?? "none")} / needs evidence ${escapeHtml(demoNeedsEvidenceProposalReview?.review.id ?? "none")}</small>
        </div>
      </article>
    </div>
  </section>
`;

const renderWorkbenchPanel = () => `
  <section class="workbench-panel" aria-labelledby="workbench-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 4.3 Protected Workbench</p>
        <h3 id="workbench-title">AI basis display with feedback and manual mock send linkage</h3>
      </div>
      <span>knowledge and merchant variables are displayed as AI basis; feedback stays in review_decisions; optional Phase 3.4 mock staff messages are linked for display only, with no platform send, queue, sent_replies, learning, or external API</span>
    </div>
    <div class="metric-grid">
      ${renderMetric("customers", workbenchSummary.customers_count)}
      ${renderMetric("conversations", workbenchSummary.conversations_count)}
      ${renderMetric("messages", workbenchSummary.messages_count)}
      ${renderMetric("knowledge items", knowledgeRows.length)}
      ${renderMetric("reply drafts", draftRows.length)}
      ${renderMetric("mock AI drafts", mockAiSuggestionRows.length)}
      ${renderMetric("manual mock sends", countHumanManualSends())}
      ${renderMetric("review decisions", reviewDecisionRows.length)}
      ${renderMetric("manual priority", manualPriorityRows.length)}
      ${renderMetric("audit events", workbenchSummary.audit.event_count)}
    </div>
    <div class="queue-grid" aria-label="Human handling queue filters">
      ${renderQueueEntry({
        label: "待人工处理",
        count: waitingHumanRows.length,
        description: "handling_status = waiting_human",
      })}
      ${renderQueueEntry({
        label: "已人工回复",
        count: staffRepliedRows.length,
        description: "last_reply_mode = manual",
      })}
      ${renderQueueEntry({
        label: "高优先级",
        count: highPriorityRows.length,
        description: "priority = high",
      })}
      ${renderQueueEntry({
        label: "全部会话",
        count: conversationRows.length,
        description: "tenant-scoped conversation rows",
      })}
    </div>
    <div class="draft-grid" aria-label="Manual reply draft approval state">
      ${renderQueueEntry({
        label: "Mock AI suggestions",
        count: mockAiSuggestionRows.length,
        description: "source = mock_ai_suggestion",
      })}
      ${renderQueueEntry({
        label: "回复草稿",
        count: countDraftsByStatus(replyDraftApprovalStatuses.DRAFT),
        description: "approval_status = draft",
      })}
      ${renderQueueEntry({
        label: "待审核",
        count: countDraftsByStatus(replyDraftApprovalStatuses.PENDING_APPROVAL),
        description: "approval_status = pending_approval",
      })}
      ${renderQueueEntry({
        label: "已通过",
        count: countDraftsByStatus(replyDraftApprovalStatuses.APPROVED),
        description: "approved still means not sent",
      })}
      ${renderQueueEntry({
        label: "已驳回",
        count: countDraftsByStatus(replyDraftApprovalStatuses.REJECTED),
        description: "rejected draft remains tenant-scoped",
      })}
      ${renderQueueEntry({
        label: "Accepted feedback",
        count: countReviewDecisionsByType(reviewDecisionTypes.ACCEPT),
        description: "accepted still means not sent",
      })}
      ${renderQueueEntry({
        label: "Edited feedback",
        count: countReviewDecisionsByType(reviewDecisionTypes.EDIT),
        description: "edited content is not a platform message",
      })}
      ${renderQueueEntry({
        label: "Rejected feedback",
        count: countReviewDecisionsByType(reviewDecisionTypes.REJECT),
        description: "original draft stays recorded",
      })}
      ${renderQueueEntry({
        label: "Rewrite feedback",
        count: countReviewDecisionsByType(reviewDecisionTypes.REQUEST_REWRITE),
        description: "no new AI reply is generated",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Queue rows</h4>
        <ul class="conversation-list">
          ${conversationRows
            .map(
              (row) => `
                <li>
                  <div>
                    <strong>${escapeHtml(row.customer_nickname)}</strong>
                    ${renderHandlingPill(row.handling_status)}
                  </div>
                  <span>${escapeHtml(row.last_message_preview)}</span>
                  <small>${escapeHtml(row.risk_level)} risk / ${escapeHtml(row.priority)} priority / assigned: ${escapeHtml(row.assigned_user_id || "unassigned")}</small>
                  <small>manual priority: ${escapeHtml(row.manual_priority_level)} / sources: ${escapeHtml(row.manual_priority_source_count)} / last reply mode: ${escapeHtml(row.last_reply_mode)}</small>
                  <small>AI: ${escapeHtml(row.ai_suggestion_status)} / platform: ${escapeHtml(row.platform_delivery_status)}</small>
                  <small>draft: ${renderDraftStatus(row.reply_draft_status)} / review: ${renderReviewStatus(row.review_status)} / source: ${escapeHtml(row.reply_draft_source_label)}</small>
                  <small>manual mock send: ${escapeHtml(row.human_manual_send_status)} / message: ${escapeHtml(row.mock_sent_message_id || "none")}</small>
                </li>
              `,
            )
            .join("")}
        </ul>
      </article>
      <article>
        <h4>Conversation detail</h4>
        <div class="customer-summary">
          <strong>${escapeHtml(activeDetail.customer.nickname)}</strong>
          <span>${escapeHtml(activeDetail.customer.tags.join(", "))}</span>
          <small>
            manual priority: ${activeDetail.human_handling.manual_priority ? "yes" : "no"} /
            level: ${escapeHtml(activeDetail.human_handling.manual_priority_level)} /
            block: ${escapeHtml(activeDetail.human_handling.manual_priority_block_status)}
          </small>
          <small>
            manual priority reasons:
            ${escapeHtml(activeDetail.human_handling.manual_priority_reasons.join("; ") || "none")}
          </small>
          <small>
            manual priority sources:
            ${escapeHtml(activeDetail.human_handling.manual_priority_sources.map((mark) => `${mark.target_type}:${mark.target_id}:${mark.source}`).join("; ") || "none")}
          </small>
          <small>
            handling: ${escapeHtml(activeDetail.human_handling.status)} /
            last reply: ${escapeHtml(activeDetail.human_handling.last_reply_mode)} /
            AI: ${escapeHtml(activeDetail.human_handling.ai_suggestion_status)} /
            platform: ${escapeHtml(activeDetail.human_handling.platform_delivery_status)} /
            draft: ${escapeHtml(draftStatusLabels[activeDetail.human_handling.reply_draft_status] ?? activeDetail.human_handling.reply_draft_status)}
          </small>
          <small>
            Review: ${escapeHtml(reviewStatusLabels[activeDetail.human_handling.review_status] ?? activeDetail.human_handling.review_status)} /
            feedback: ${escapeHtml(activeDetail.human_handling.feedback_status)} /
            reviewer: ${escapeHtml(activeDetail.human_handling.reviewed_by_user_id || "none")}
          </small>
          <small>
            Feedback action: ${escapeHtml(activeDetail.human_handling.feedback_action || "none")} /
            reason: ${escapeHtml(activeDetail.human_handling.feedback_reason || "none")} /
            mock link: ${escapeHtml(activeDetail.human_handling.feedback_mock_manual_message_id || "none")}
          </small>
          <small>
            Feedback diff: ${escapeHtml(activeDetail.human_handling.feedback_diff_summary || "none")}
          </small>
          <small>
            Hooks: ${escapeHtml(activeDetail.human_handling.hooks_check_status)} /
            safety risk: ${escapeHtml(activeDetail.human_handling.safety_risk_level)} /
            human review: ${activeDetail.human_handling.requires_human_review ? "required" : "not required"}
          </small>
          <small>
            Handoff: ${activeDetail.human_handling.handoff_required ? "required" : "not required"} /
            reasons: ${escapeHtml(activeDetail.human_handling.handoff_reason_count)} /
            ${escapeHtml(activeDetail.human_handling.handoff_reason_summary)}
          </small>
          <small>
            Manual mock send: ${escapeHtml(activeDetail.human_handling.human_manual_send_status)} /
            message: ${escapeHtml(activeDetail.human_handling.mock_sent_message_id || "none")} /
            mock sent at: ${escapeHtml(activeDetail.human_handling.mock_sent_at || "none")}
          </small>
        </div>
        ${
          activeDetail.reply_draft
            ? `
              <div class="draft-summary">
                <div>
                  ${renderDraftStatus(activeDetail.reply_draft.approval_status)}
                  ${renderReviewStatus(activeDetail.reply_draft.review_status)}
                  <span>${escapeHtml(activeDetail.reply_draft.source_label)} / ${escapeHtml(activeDetail.reply_draft.delivery_label)}</span>
                </div>
                <p>${escapeHtml(activeDetail.reply_draft.content)}</p>
                <small>review decision: ${escapeHtml(activeDetail.reply_draft.review_decision || "none")} / reviewed by: ${escapeHtml(activeDetail.reply_draft.reviewed_by_user_id || "none")} / reviewed at: ${escapeHtml(activeDetail.reply_draft.reviewed_at || "none")}</small>
                <small>review comment: ${escapeHtml(activeDetail.reply_draft.review_comment || "none")}</small>
                <small>edited by human: ${activeDetail.reply_draft.review_edited ? "true" : "false"} / edited content: ${escapeHtml(activeDetail.reply_draft.edited_content || "none")}</small>
                <small>feedback action: ${escapeHtml(activeDetail.reply_draft.feedback_action || "none")} / reason: ${escapeHtml(activeDetail.reply_draft.feedback_reason || "none")}</small>
                <small>feedback original AI: ${escapeHtml(activeDetail.reply_draft.feedback_original_ai_text || "none")}</small>
                <small>feedback human final: ${escapeHtml(activeDetail.reply_draft.feedback_human_final_text || "none")}</small>
                <small>feedback diff: ${escapeHtml(activeDetail.reply_draft.feedback_diff_summary || "none")} / mock message link: ${escapeHtml(activeDetail.reply_draft.feedback_mock_manual_message_id || "none")}</small>
                <small>${escapeHtml(activeDetail.reply_draft.review_delivery_label)}</small>
                <small>manual mock send: ${escapeHtml(activeDetail.reply_draft.human_manual_send_status)} / decision: ${escapeHtml(activeDetail.reply_draft.human_manual_send_decision || "none")} / sent at: ${escapeHtml(activeDetail.reply_draft.mock_sent_at || "none")} / message: ${escapeHtml(activeDetail.reply_draft.mock_sent_message_id || "none")}</small>
                <small>source draft: ${escapeHtml(activeDetail.reply_draft.source_draft_id)} / source candidate: ${escapeHtml(activeDetail.reply_draft.source_candidate_id || "none")} / changed from AI: ${activeDetail.reply_draft.human_edited ? "true" : "false"} / edited by: ${escapeHtml(activeDetail.reply_draft.human_edited_by_user_id || "none")}</small>
                <small>original AI: ${escapeHtml(activeDetail.reply_draft.original_ai_text || "none")}</small>
                <small>human final: ${escapeHtml(activeDetail.reply_draft.human_final_reply_text || "none")}</small>
                <small>${escapeHtml(activeDetail.reply_draft.manual_send_delivery_label)}</small>
                <small>${escapeHtml(activeDetail.reply_draft.feedback_learning_label)}</small>
                <small>candidate: ${escapeHtml(activeDetail.reply_draft.candidate_id || "none")} / intent: ${escapeHtml(activeDetail.reply_draft.candidate_intent || "none")} / strategy: ${escapeHtml(activeDetail.reply_draft.candidate_strategy || "none")} / confidence: ${escapeHtml(activeDetail.reply_draft.confidence || "none")}</small>
                <small>candidate reason: ${escapeHtml(activeDetail.reply_draft.candidate_reason || "none")}</small>
                <small>AI generated: ${activeDetail.reply_draft.ai_generated ? "true" : "false"} / provider: ${escapeHtml(activeDetail.reply_draft.model_provider || "none")} / model: ${escapeHtml(activeDetail.reply_draft.model_name || "none")} / platform: ${escapeHtml(activeDetail.reply_draft.platform_delivery_status)} / updated by: ${escapeHtml(activeDetail.reply_draft.updated_by_user_id)}</small>
                <small>style application: ${escapeHtml(activeDetail.reply_draft.style_reference_application_status)} / applied: ${escapeHtml(activeDetail.reply_draft.style_reference_applied_count)} / unused: ${escapeHtml(activeDetail.reply_draft.style_reference_unused_count)} / fact_source_allowed: ${activeDetail.reply_draft.style_reference_fact_source_allowed ? "true" : "false"}</small>
                <small>${escapeHtml(activeDetail.reply_draft.style_reference_review_note)}</small>
                <small>mock retrieval: ${escapeHtml(activeDetail.reply_draft.mock_retrieval_label)} / context sources: ${escapeHtml(activeDetail.reply_draft.context_source_count)} / candidate sources used: ${escapeHtml(activeDetail.reply_draft.context_sources_used_count)}</small>
                <small>Mock Hooks: ${escapeHtml(activeDetail.reply_draft.hooks_check_status)} / risk: ${escapeHtml(activeDetail.reply_draft.safety_risk_level)} / reasons: ${escapeHtml(activeDetail.reply_draft.safety_reason_count)} / block reasons: ${escapeHtml(activeDetail.reply_draft.block_reason_count)} / risk reasons: ${escapeHtml(activeDetail.reply_draft.risk_reason_count)} / automatic send allowed: ${activeDetail.reply_draft.automatic_send_allowed ? "true" : "false"}</small>
                <small>risk categories: ${escapeHtml(activeDetail.reply_draft.risk_categories.join(", ") || "none")} / basis source ids: ${escapeHtml(activeDetail.reply_draft.basis_context_source_ids.join(", ") || "none")}</small>
                <small>risk scenes: ${escapeHtml(activeDetail.reply_draft.risk_scene_status)} / level: ${escapeHtml(activeDetail.reply_draft.risk_scene_level)} / matched: ${escapeHtml(activeDetail.reply_draft.matched_risk_scenes.map((scene) => scene.scene).join(", ") || "none")} / categories: ${escapeHtml(activeDetail.reply_draft.risk_scene_categories.join(", ") || "none")}</small>
                <small>prohibited rules: ${escapeHtml(activeDetail.reply_draft.prohibited_rule_status)} / matched: ${escapeHtml(activeDetail.reply_draft.matched_rule_ids.join(", ") || "none")} / categories: ${escapeHtml(activeDetail.reply_draft.prohibited_rule_categories.join(", ") || "none")}</small>
                <small>handoff summary: ${escapeHtml(activeDetail.reply_draft.handoff_reason_summary)} / recorded: ${escapeHtml(activeDetail.reply_draft.mock_handoff_recorded_at || "not recorded")}</small>
                <small>handoff codes: ${escapeHtml(activeDetail.reply_draft.handoff_reason_codes.join(", ") || "none")} / basis: ${escapeHtml(activeDetail.reply_draft.handoff_basis_context_source_ids.join(", ") || "none")}</small>
                <small>${escapeHtml(activeDetail.reply_draft.human_review_prompt)}</small>
                <small>${escapeHtml(activeDetail.reply_draft.mock_hooks_label)}</small>
                <small>${escapeHtml(activeDetail.reply_draft.mock_disclaimer || "Manual draft only.")}</small>
                <ul class="reason-list">
                  ${renderHandoffDetails(activeDetail.reply_draft.handoff_reason_details)}
                  ${activeDetail.reply_draft.style_references_applied
                    .map(
                      (ref) => `
                        <li>
                          <strong>style applied: ${escapeHtml(ref.resource_type)}.${escapeHtml(ref.field_name)}</strong>
                          <span>${escapeHtml(ref.resource_id)}</span>
                          <small>${escapeHtml(ref.usage_reason)}</small>
                        </li>
                      `,
                    )
                    .join("")}
                  ${activeDetail.reply_draft.style_references_unused
                    .map(
                      (ref) => `
                        <li>
                          <strong>style unused: ${escapeHtml(ref.resource_type)}.${escapeHtml(ref.field_name)}</strong>
                          <span>${escapeHtml(ref.resource_id)}</span>
                          <small>${escapeHtml(ref.usage_reason)}</small>
                        </li>
                      `,
                    )
                    .join("")}
                  ${renderCandidateSafetyNotes(activeDetail.reply_draft.safety_notes)}
                  ${renderSafetyReasons(activeDetail.reply_draft.safety_reasons)}
                </ul>
              </div>
            `
            : ""
        }
        <ul class="message-list">
          ${activeDetail.messages
            .map(
              (message) => `
                <li>
                  <div class="message-heading">
                    ${renderSourceBadge(message.origin_label)}
                    <span>${escapeHtml(message.display_sender)}</span>
                  </div>
                  <span>${escapeHtml(message.content)}</span>
                  <small>${escapeHtml(message.delivery_label)}</small>
                  <small>manual send: ${escapeHtml(message.manual_send_status)} / source draft: ${escapeHtml(message.source_draft_id || "none")} / candidate: ${escapeHtml(message.source_candidate_id || "none")} / changed from AI: ${message.human_edited ? "true" : "false"}</small>
                  <small>sent_by_ai: ${message.sent_by_ai ? "true" : "false"} / sender_type: ${escapeHtml(message.sender_type)} / message_type: ${escapeHtml(message.message_type)} / user: ${escapeHtml(message.sent_by_user_id || "none")} / created: ${escapeHtml(message.created_at)}</small>
                </li>
              `,
            )
            .join("")}
        </ul>
      </article>
    </div>
  </section>
`;

const renderKnowledgeContextPanel = () => {
  const contextSources = demoMockAiSuggestion.draft.context_sources;
  const retrievalContext = demoMockAiSuggestion.draft.retrieval_context;
  const faqContextSources = contextSources.filter(
    (source) => source.knowledge_category === "faq" || source.category === "faq",
  );
  const serviceItemContextSources = contextSources.filter(
    (source) =>
      source.knowledge_category === "service_item" ||
      source.category === "service_item",
  );
  const pricingContextSources = contextSources.filter(
    (source) =>
      source.knowledge_category === "pricing" || source.category === "pricing",
  );

  return `
    <section class="workbench-panel" aria-labelledby="knowledge-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 4.5 AI Available Basis</p>
          <h3 id="knowledge-title">Knowledge base, pricing, merchant variables, and cited mock candidate sources</h3>
        </div>
        <span>tenant-scoped read/edit boundaries; pricing is configured evidence only; provider=mock deterministic; no embeddings, vector database, Doubao/OpenAI/API call, network, training, Hooks, queue, or platform send</span>
      </div>
      <div class="knowledge-grid">
        <article>
          <h4>Knowledge items</h4>
          <ul class="conversation-list">
            ${knowledgeRows
              .map(
                (item) => `
                  <li>
                    <div>
                      <strong>${escapeHtml(item.title)}</strong>
                      ${renderSourceBadge(item.status)}
                    </div>
                    <span>${escapeHtml(item.content)}</span>
                    ${
                      item.category === "faq"
                        ? `<small>FAQ question: ${escapeHtml(item.question)} / answer summary: ${escapeHtml(item.answer_summary)}</small>
                           <small>aliases: ${escapeHtml(item.aliases.join(", ") || "none")} / keywords: ${escapeHtml(item.keywords.join(", ") || "none")}</small>`
                        : ""
                    }
                    ${
                      item.category === "service_item"
                        ? `<small>service name: ${escapeHtml(item.service_name)} / description: ${escapeHtml(item.service_description_summary)}</small>
                           <small>aliases: ${escapeHtml(item.service_aliases.join(", ") || "none")} / scope: ${escapeHtml(item.applicable_scope || "staff must verify")}</small>
                           <small>process: ${escapeHtml(item.duration_or_process || "not specified")}</small>`
                        : ""
                    }
                    ${
                      item.category === "pricing"
                        ? `<small>price item: ${escapeHtml(item.price_item_name)} / amount text: ${escapeHtml(item.price_amount_text)}</small>
                           <small>scope: ${escapeHtml(item.price_scope || "staff must verify")} / aliases: ${escapeHtml(item.price_aliases.join(", ") || "none")}</small>
                           <small>note: ${escapeHtml(item.price_note || "not specified")}</small>`
                        : ""
                    }
                    <small>category: ${escapeHtml(item.category)} / source title: ${escapeHtml(item.source_title)} / tenant: ${escapeHtml(item.tenant_id)}</small>
                    <small>source: ${escapeHtml(item.knowledge_item_id)} / updated by: ${escapeHtml(item.updated_by_user_id)} / updated: ${escapeHtml(item.updated_at)}</small>
                    <small>tags: ${escapeHtml(item.tags.join(", "))}</small>
                  </li>
                `,
              )
              .join("")}
          </ul>
        </article>
        <article>
          <h4>Matched sources</h4>
          <ul class="conversation-list">
            ${contextSources
              .map(
                (source) => `
                  <li>
                    <div>
                      <strong>${escapeHtml(source.title)}</strong>
                      ${renderSourceBadge(source.source_type)}
                    </div>
                    <span>${escapeHtml(source.content_excerpt)}</span>
                    ${
                      source.category === "faq"
                        ? `<small>FAQ question: ${escapeHtml(source.matched_question)} / answer: ${escapeHtml(source.matched_answer)}</small>
                           <small>match reason: ${escapeHtml(source.match_reason)} / source status: ${escapeHtml(source.status || "active")}</small>`
                        : ""
                    }
                    ${
                      source.category === "service_item"
                        ? `<small>service name: ${escapeHtml(source.matched_service_name)} / description: ${escapeHtml(source.matched_service_description)}</small>
                           <small>scope: ${escapeHtml(source.matched_scope || "staff must verify")} / match reason: ${escapeHtml(source.match_reason)} / source status: ${escapeHtml(source.status || "active")}</small>`
                        : ""
                    }
                    ${
                      source.category === "pricing"
                        ? `<small>price item: ${escapeHtml(source.matched_price_item_name)} / amount text: ${escapeHtml(source.matched_price_amount_text)}</small>
                           <small>scope: ${escapeHtml(source.matched_price_scope || "staff must verify")} / match reason: ${escapeHtml(source.match_reason)} / source status: ${escapeHtml(source.status || "active")}</small>`
                        : ""
                    }
                    <small>category: ${escapeHtml(source.category || "uncategorized")} / source title: ${escapeHtml(source.source_title || source.title)} / status: ${escapeHtml(source.status || "active")}</small>
                    <small>source id: ${escapeHtml(source.source_id)} / tenant: ${escapeHtml(source.tenant_id)} / score: ${escapeHtml(source.relevance_score)}</small>
                    <small>matched terms: ${escapeHtml(source.matched_terms.join(", "))}</small>
                  </li>
                `,
              )
              .join("")}
          </ul>
        </article>
        <article>
          <h4>Mock retrieval context</h4>
          <div class="draft-summary">
            <p>${escapeHtml(retrievalContext.query_text)}</p>
            <small>provider: ${escapeHtml(retrievalContext.provider)}</small>
            <small>query tags: ${escapeHtml(retrievalContext.query_tags.join(", "))}</small>
            <small>FAQ sources matched: ${escapeHtml(faqContextSources.length)} / ${escapeHtml(faqContextSources.length === 0 ? "No FAQ basis was matched; staff must verify or supplement FAQ before customer-facing use." : faqContextSources.map((source) => source.matched_question).join(" / "))}</small>
            <small>service item sources matched: ${escapeHtml(serviceItemContextSources.length)} / ${escapeHtml(serviceItemContextSources.length === 0 ? "No service item basis was matched; staff must verify or supplement service details before customer-facing use." : serviceItemContextSources.map((source) => source.matched_service_name).join(" / "))}</small>
            <small>pricing sources matched: ${escapeHtml(pricingContextSources.length)} / ${escapeHtml(pricingContextSources.length === 0 ? "No pricing basis was matched; staff must supplement before quoting prices and must not promise discounts." : pricingContextSources.map((source) => `${source.matched_price_item_name}: ${source.matched_price_amount_text}`).join(" / "))}</small>
            <small>embedding used: false / vector store used: false / real model network called: false / Doubao API called: false</small>
            <small>${escapeHtml(retrievalContext.disclaimer)}</small>
          </div>
        </article>
        <article>
          <h4>AI available basis</h4>
          <div class="draft-summary">
            <p>${escapeHtml(aiAvailableContext.boundary_notes.join(" "))}</p>
            <small>active knowledge items: ${escapeHtml(aiAvailableContext.knowledge_items.length)} / categories: ${escapeHtml(aiAvailableContext.knowledge_categories.join(", "))}</small>
            <small>merchant variables: ${escapeHtml(aiAvailableContext.merchant_variables.shop_name)} / hours: ${escapeHtml(aiAvailableContext.merchant_variables.business_hours)} / address: ${escapeHtml(aiAvailableContext.merchant_variables.address)}</small>
            <small>missing facts: ${escapeHtml(aiAvailableContext.merchant_variables.missing_facts.join(", ") || "none")}</small>
            <small>${escapeHtml(aiAvailableContext.missing_knowledge_prompt || "Knowledge basis present; still requires human review before customer-facing use.")}</small>
          </div>
        </article>
        <article>
          <h4>Phase 3 AI candidate draft</h4>
          <div class="draft-summary">
            <div>
              ${renderDraftStatus(demoMockAiSuggestion.draft.approval_status)}
              <span>${escapeHtml(demoMockAiSuggestion.draft.source)} / not sent</span>
            </div>
            <p>${escapeHtml(demoMockAiSuggestion.draft.content)}</p>
            <small>candidate: ${escapeHtml(demoMockAiSuggestion.draft.candidate_id)} / intent: ${escapeHtml(demoMockAiSuggestion.draft.candidate_intent)} / strategy: ${escapeHtml(demoMockAiSuggestion.draft.candidate_strategy)} / confidence: ${escapeHtml(demoMockAiSuggestion.draft.confidence)}</small>
            <small>reason: ${escapeHtml(demoMockAiSuggestion.draft.candidate_reason)}</small>
            <small>provider: ${escapeHtml(demoMockAiSuggestion.draft.model_provider)} / model: ${escapeHtml(demoMockAiSuggestion.draft.model_name)} / context_sources recorded: ${escapeHtml(demoMockAiSuggestion.draft.context_sources.length)} / candidate sources used: ${escapeHtml(demoMockAiSuggestion.draft.context_sources_used.length)} / hooks_run: true / safety: ${escapeHtml(demoMockAiSafety.result.status)} / risk: ${escapeHtml(demoMockAiSafety.result.risk_level)} / requires_human_review: true / automatic_send_allowed: false / platform_delivery_status: not_sent</small>
            <small>candidate source categories: ${escapeHtml(demoMockAiSuggestion.draft.context_sources_used.map((source) => source.category || "uncategorized").join(", "))}</small>
            <small>service item sources used: ${escapeHtml(demoMockAiSuggestion.draft.context_sources_used.filter((source) => source.category === "service_item" || source.knowledge_category === "service_item").map((source) => source.matched_service_name || source.title).join(", ") || "none; staff must supplement before using service details")}</small>
            <small>pricing sources used: ${escapeHtml(demoMockAiSuggestion.draft.context_sources_used.filter((source) => source.category === "pricing" || source.knowledge_category === "pricing").map((source) => source.matched_price_item_name || source.title).join(", ") || "none; staff must supplement before quoting prices or discounts")}</small>
            <small>draft id: ${escapeHtml(demoMockAiSuggestion.draft.id)}</small>
            <ul class="reason-list">
              ${renderCandidateSafetyNotes(demoMockAiSuggestion.draft.safety_notes)}
            </ul>
          </div>
        </article>
      </div>
    </section>
  `;
};

const renderMerchantAiConfigPanel = () => {
  const aiContext = demoMockAiSuggestion.draft.merchant_ai_context;

  return `
    <section class="workbench-panel" aria-labelledby="merchant-ai-config-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 4.5 Merchant Variables</p>
          <h3 id="merchant-ai-config-title">商家 AI 基础变量配置与上下文来源</h3>
        </div>
        <span>tenant-scoped tenant_configs read/write; variables are context only and do not override knowledge facts; still draft only, no automatic send</span>
      </div>
      <div class="draft-grid" aria-label="Merchant AI variable summary">
        ${renderQueueEntry({
          label: "Shop name",
          count: merchantAiConfig.shop_name,
          description: "current tenant only",
        })}
        ${renderQueueEntry({
          label: "Industry",
          count: merchantAiConfig.industry,
          description: merchantAiConfig.category,
        })}
        ${renderQueueEntry({
          label: "Business hours",
          count: merchantAiConfig.business_hours,
          description: "configured basic fact",
        })}
        ${renderQueueEntry({
          label: "Address",
          count: merchantAiConfig.address,
          description: "configured basic fact",
        })}
        ${renderQueueEntry({
          label: "Forbidden promises",
          count: merchantAiConfig.forbidden_promises.length,
          description: "prompt guardrails",
        })}
        ${renderQueueEntry({
          label: "Attention notes",
          count: merchantAiConfig.attention_notes.length,
          description: "staff-confirmed hints",
        })}
        ${renderQueueEntry({
          label: "Auto reply",
          count: aiContext.auto_reply_enabled ? "enabled" : "disabled",
          description: "forced false for AI suggestions",
        })}
        ${renderQueueEntry({
          label: "Missing facts",
          count: aiContext.missing_facts.length,
          description: "missing facts are not invented",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Configured variables</h4>
          <div class="draft-summary">
            <p>${escapeHtml(merchantAiConfig.service_scope)}</p>
            <small>tone: ${escapeHtml(merchantAiConfig.tone_style)}</small>
            <small>updated: ${escapeHtml(merchantAiConfig.updated_at)} / source: ${escapeHtml(merchantAiConfig.source_status)}</small>
            <small>auto_reply_enabled stored: ${merchantAiConfig.auto_reply_enabled ? "true" : "false"} / AI suggestion automatic_send_allowed: false</small>
          </div>
          <ul class="conversation-list">
            ${merchantAiConfig.forbidden_promises
              .map((item) => `<li><small>${escapeHtml(item)}</small></li>`)
              .join("")}
          </ul>
        </article>
        <article>
          <h4>Injected prompt context</h4>
          <div class="draft-summary">
            <p>${escapeHtml(demoMockAiSuggestion.draft.prompt_context.shop_name)}</p>
            <small>tenant: ${escapeHtml(aiContext.tenant_id)} / industry: ${escapeHtml(aiContext.industry)} / category: ${escapeHtml(aiContext.category)}</small>
            <small>hours: ${escapeHtml(aiContext.business_hours)} / address: ${escapeHtml(aiContext.address)}</small>
            <small>warnings: ${escapeHtml(aiContext.context_warnings.join(" / ") || "none")}</small>
            <small>provider input source: merchant_ai_context / prompt_context source: ${escapeHtml(demoMockAiSuggestion.draft.prompt_context.merchant_ai_context_source_status)}</small>
          </div>
          <ul class="conversation-list">
            ${merchantAiConfig.attention_notes
              .map((item) => `<li><small>${escapeHtml(item)}</small></li>`)
              .join("")}
          </ul>
        </article>
      </div>
    </section>
  `;
};

const renderSpeechStyleReferencePanel = () => {
  const toneProfile = styleReferenceBoundary.merchant_tone_profile;
  const styleSummary = styleReferenceBoundary.style_feature_summary;
  const renderStyleStatList = (items, emptyLabel) =>
    items.length === 0
      ? `<li><small>${escapeHtml(emptyLabel)}</small></li>`
      : items
          .map(
            (item) => `
              <li>
                <strong>${escapeHtml(item.value)}</strong>
                <span>${escapeHtml(String(item.count))} matching reference${item.count === 1 ? "" : "s"}</span>
                <small>basis: ${escapeHtml(
                  item.evidence_refs
                    .map(
                      (ref) =>
                        `${ref.resource_type}.${ref.field_name}:${ref.resource_id}`,
                    )
                    .join(" / "),
                )}</small>
              </li>
            `,
          )
          .join("");

  return `
    <section class="workbench-panel" aria-labelledby="speech-style-reference-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Phase 6.2 Style Feature Summary</p>
          <h3 id="speech-style-reference-title">Speech samples, tone profile, and read-only basis</h3>
        </div>
        <span>tenant-scoped deterministic style summary; read-only basis display; not factual knowledge, not training, not vectors, not safety override, not sending permission</span>
      </div>
      <div class="draft-grid" aria-label="Speech style reference boundary summary">
        ${renderQueueEntry({
          label: "Samples",
          count: styleReferenceBoundary.sample_count,
          description: "active style references",
        })}
        ${renderQueueEntry({
          label: "Tone profile",
          count: toneProfile?.status ?? "none",
          description: toneProfile?.default_tone ?? "not configured",
        })}
        ${renderQueueEntry({
          label: "Summary",
          count: styleSummary.summary_status,
          description: `${styleSummary.active_sample_count} active / ${styleSummary.total_sample_count} total`,
        })}
        ${renderQueueEntry({
          label: "Training",
          count: styleReferenceBoundary.training_used ? "used" : "not used",
          description: "no autonomous learning",
        })}
        ${renderQueueEntry({
          label: "Vector store",
          count: styleReferenceBoundary.vector_store_used ? "used" : "not used",
          description: "no embeddings",
        })}
        ${renderQueueEntry({
          label: "Auto send",
          count: styleReferenceBoundary.automatic_send_allowed ? "allowed" : "blocked",
          description: "Phase 7 required",
        })}
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Read-only style feature summary</h4>
          <div class="draft-summary">
            <p>Common address style, sentence pattern, tone tags, recommended expressions, forbidden expression reminders, scene coverage, source coverage, and sample status are summarized from current-tenant records only.</p>
            <small>style_reference_only=${String(styleSummary.style_reference_only)} / fact_source_allowed=${String(styleSummary.fact_source_allowed)} / training_used=${String(styleSummary.training_used)} / vector_store_used=${String(styleSummary.vector_store_used)}</small>
            <small>real_model_network_called=${String(styleSummary.real_model_network_called)} / automatic_send_allowed=${String(styleSummary.automatic_send_allowed)} / sent_replies_written=${String(styleSummary.sent_replies_written)}</small>
            <small>status counts: ${escapeHtml(JSON.stringify(styleSummary.sample_status_counts))} / tone profile: ${escapeHtml(styleSummary.tone_profile_status)}</small>
          </div>
          <ul class="conversation-list">
            ${renderStyleStatList(
              styleSummary.tone_tag_stats,
              "No tone tags available from active samples.",
            )}
            ${renderStyleStatList(
              styleSummary.common_address_styles,
              "No active address style configured.",
            )}
            ${renderStyleStatList(
              styleSummary.common_sentence_patterns,
              "No sentence patterns available from active samples.",
            )}
          </ul>
        </article>
        <article>
          <h4>Sample match basis</h4>
          <ul class="conversation-list">
            ${renderStyleStatList(
              styleSummary.recommended_expression_stats,
              "No recommended expressions available.",
            )}
            ${renderStyleStatList(
              styleSummary.forbidden_expression_reminders,
              "No forbidden expression reminders available.",
            )}
            ${renderStyleStatList(
              styleSummary.applicable_scene_coverage,
              "No applicable scene coverage available.",
            )}
            ${renderStyleStatList(
              styleSummary.sample_source_coverage,
              "No sample source coverage available.",
            )}
          </ul>
        </article>
      </div>
      <div class="workbench-columns">
        <article>
          <h4>Merchant tone profile</h4>
          <div class="draft-summary">
            <p>${escapeHtml(toneProfile?.default_tone ?? "No active tone profile")}</p>
            <small>${escapeHtml(toneProfile?.persona_notes ?? "No persona notes configured")}</small>
            <small>address style: ${escapeHtml(toneProfile?.address_style ?? "not configured")}</small>
            <small>emoji: ${escapeHtml(toneProfile?.emoji_policy ?? "not configured")} / punctuation: ${escapeHtml(toneProfile?.punctuation_policy ?? "not configured")}</small>
            <small>style_only_not_fact: true / fact_source_allowed: false / overrides_safety_hooks: false</small>
          </div>
          <ul class="conversation-list">
            ${(toneProfile?.recommended_expressions ?? [])
              .map((item) => `<li><small>recommend: ${escapeHtml(item)}</small></li>`)
              .join("")}
            ${(toneProfile?.forbidden_expressions ?? [])
              .map((item) => `<li><small>avoid: ${escapeHtml(item)}</small></li>`)
              .join("")}
          </ul>
        </article>
        <article>
          <h4>Visible speech samples</h4>
          <ul class="conversation-list">
            ${styleReferenceBoundary.speech_samples
              .map(
                (sample) => `
                  <li>
                    <strong>${escapeHtml(sample.applicable_scene || sample.sample_type)}</strong>
                    <span>${escapeHtml(sample.sample_text)}</span>
                    <small>source: ${escapeHtml(sample.source_label || "not configured")} / tags: ${escapeHtml(sample.tone_tags.join(", ") || "none")}</small>
                    <small>recommended: ${escapeHtml(sample.recommended_phrases.join(" / ") || "none")} / forbidden: ${escapeHtml(sample.forbidden_phrases.join(" / ") || "none")}</small>
                    <small>style_only_not_fact: true / training_used: false / platform_message_sent: false</small>
                  </li>
                `,
              )
              .join("")}
          </ul>
        </article>
      </div>
      <div class="draft-summary">
        <p>${escapeHtml(styleReferenceBoundary.boundary_notes.join(" "))}</p>
        <small>${escapeHtml(styleSummary.evidence_notes.join(" "))}</small>
        <small>future extension slots: ${escapeHtml(styleReferenceBoundary.future_extension_slots.join(", "))}</small>
        <small>real model: false / external hooks: false / sent_replies_written: false / mock_read_model_only: true</small>
      </div>
    </section>
  `;
};

const renderMockHooksPanel = () => `
  <section class="workbench-panel" aria-labelledby="hooks-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 5.6 Mock Hooks</p>
        <h3 id="hooks-title">Safety check status, handoff reasons, and audit snapshot</h3>
      </div>
      <span>local deterministic Mock Hooks only; no external risk-control service, no real model call, no vector database, and no platform send</span>
    </div>
    <div class="safety-grid">
      <article>
        <h4>AI suggestion safety result</h4>
        <div class="draft-summary">
          <div>
            ${renderSafetyStatus(demoMockAiSafety.result.status)}
            <span>risk: ${escapeHtml(demoMockAiSafety.result.risk_level)}</span>
          </div>
          <small>draft: ${escapeHtml(demoMockAiSafety.result.draft_id)} / checked by: ${escapeHtml(demoMockAiSafety.result.checked_by)} / checked at: ${escapeHtml(demoMockAiSafety.result.checked_at)}</small>
          <small>requires human review: true / automatic send allowed: false / platform message sent: false / categories: ${escapeHtml(demoMockAiSafety.result.risk_categories.join(", ") || "none")}</small>
          <small>risk scene status: ${escapeHtml(demoMockAiSafety.result.risk_scene_status)} / level: ${escapeHtml(demoMockAiSafety.result.risk_scene_level)} / matched scenes: ${escapeHtml(demoMockAiSafety.result.matched_risk_scenes.map((scene) => scene.scene).join(", ") || "none")} / categories: ${escapeHtml(demoMockAiSafety.result.risk_scene_categories.join(", ") || "none")}</small>
          <small>prohibited rule status: ${escapeHtml(demoMockAiSafety.result.prohibited_rule_status)} / matched rules: ${escapeHtml(demoMockAiSafety.result.matched_rule_ids.join(", ") || "none")}</small>
          <small>handoff: ${demoMockAiSafety.result.handoff_required ? "required" : "not required"} / reason codes: ${escapeHtml(demoMockAiSafety.result.handoff_reason_codes.join(", ") || "none")}</small>
          <small>${escapeHtml(demoMockAiSafety.result.handoff_reason_summary)}</small>
          <small>${escapeHtml(demoMockAiSafety.result.human_review_prompt)}</small>
          <ul class="reason-list">
            ${renderHandoffDetails(demoMockAiSafety.result.handoff_reason_details)}
            ${renderSafetyReasons(demoMockAiSafety.result.reasons)}
          </ul>
        </div>
      </article>
      <article>
        <h4>Blocked example</h4>
        <div class="draft-summary">
          <div>
            ${renderSafetyStatus(demoBlockedSafety.result.status)}
            <span>risk: ${escapeHtml(demoBlockedSafety.result.risk_level)}</span>
          </div>
          <p>${escapeHtml(demoBlockedDraft.draft.content)}</p>
          <small>missing context sources, risk scenes, high-risk keywords, and merchant prohibited rules are recorded as tenant-scoped hook_results</small>
          <small>requires human review: true / automatic send allowed: false / platform message sent: false / categories: ${escapeHtml(demoBlockedSafety.result.risk_categories.join(", ") || "none")}</small>
          <small>risk scene status: ${escapeHtml(demoBlockedSafety.result.risk_scene_status)} / level: ${escapeHtml(demoBlockedSafety.result.risk_scene_level)} / matched scenes: ${escapeHtml(demoBlockedSafety.result.matched_risk_scenes.map((scene) => scene.scene).join(", ") || "none")} / categories: ${escapeHtml(demoBlockedSafety.result.risk_scene_categories.join(", ") || "none")}</small>
          <small>prohibited rule status: ${escapeHtml(demoBlockedSafety.result.prohibited_rule_status)} / matched rules: ${escapeHtml(demoBlockedSafety.result.matched_rule_ids.join(", ") || "none")} / categories: ${escapeHtml(demoBlockedSafety.result.prohibited_rule_categories.join(", ") || "none")}</small>
          <small>handoff: ${demoBlockedSafety.result.handoff_required ? "required" : "not required"} / reason codes: ${escapeHtml(demoBlockedSafety.result.handoff_reason_codes.join(", ") || "none")}</small>
          <small>${escapeHtml(demoBlockedSafety.result.handoff_reason_summary)}</small>
          <small>${escapeHtml(demoBlockedSafety.result.human_review_prompt)}</small>
          <ul class="reason-list">
            ${renderHandoffDetails(demoBlockedSafety.result.handoff_reason_details)}
            ${renderSafetyReasons(demoBlockedSafety.result.reasons)}
          </ul>
        </div>
      </article>
    </div>
  </section>
`;

const renderAutoReplyPreflightSummary = (preflight) => `
  <div class="draft-summary">
    <div>
      ${renderSafetyStatus(
        preflight.preflight_status === "qualified_but_execution_blocked"
          ? "pass"
          : "block",
      )}
      <span>${escapeHtml(preflight.preflight_status)}</span>
    </div>
    <small>intent: ${escapeHtml(preflight.intent || "not detected")} / allowlist: ${preflight.intent_in_low_risk_allowlist ? "matched" : "not matched"} / hooks: ${escapeHtml(preflight.phase_5_hooks_status)} / fact basis: ${preflight.phase_4_fact_basis_available ? "available" : "missing"}</small>
    <small>automatic_send_allowed=${String(preflight.automatic_send_allowed)} / real_platform_send_allowed=${String(preflight.real_platform_send_allowed)} / sent_replies_written=${String(preflight.sent_replies_written)} / human_review_required=${String(preflight.human_review_required)} / execution_blocked=${String(preflight.execution_blocked)}</small>
    <small>messages_written=${String(preflight.messages_written)} / queue_created=${String(preflight.queue_created)} / worker_created=${String(preflight.worker_created)} / real_model_network_called=${String(preflight.real_model_network_called)} / vector_store_used=${String(preflight.vector_store_used)} / training_used=${String(preflight.training_used)}</small>
    <ul class="reason-list">
      ${preflight.failure_reasons
        .map(
          (reason) => `
            <li>
              <strong>${escapeHtml(reason.code)}</strong>
              <span>${escapeHtml(reason.message)}</span>
              <small>${escapeHtml(reason.source)} / ${escapeHtml(reason.severity)}</small>
            </li>
          `,
        )
        .join("")}
    </ul>
  </div>
`;

const renderAutoReplyPreflightPanel = () => `
  <section class="workbench-panel" aria-labelledby="auto-reply-preflight-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 7.1 Auto Reply Preflight</p>
        <h3 id="auto-reply-preflight-title">Low-risk intent allowlist and non-send execution gate</h3>
      </div>
      <span>tenant-scoped read model only; even matched low-risk intents keep automatic and real platform sending blocked</span>
    </div>
    <div class="draft-grid" aria-label="Phase 7.1 auto reply preflight flags">
      ${renderQueueEntry({
        label: "Allowlists",
        count: demoLowRiskIntentAllowlists.length,
        description: "current tenant only",
      })}
      ${renderQueueEntry({
        label: "Low-risk hit",
        count: demoLowRiskAutoReplyPreflight.intent_in_low_risk_allowlist
          ? "matched"
          : "blocked",
        description: demoLowRiskAutoReplyPreflight.intent,
      })}
      ${renderQueueEntry({
        label: "Hooks first",
        count: demoBlockedAutoReplyPreflight.phase_5_hooks_status,
        description: "block wins before allowlist",
      })}
      ${renderQueueEntry({
        label: "Auto send",
        count: demoLowRiskAutoReplyPreflight.automatic_send_allowed
          ? "allowed"
          : "blocked",
        description: "Phase 7.1 read-only gate",
      })}
      ${renderQueueEntry({
        label: "Real send",
        count: demoLowRiskAutoReplyPreflight.real_platform_send_allowed
          ? "allowed"
          : "blocked",
        description: "no platform call",
      })}
      ${renderQueueEntry({
        label: "Sent replies",
        count: demoLowRiskAutoReplyPreflight.sent_replies_written
          ? "written"
          : "not written",
        description: "no sent_replies",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Allowlist hit, still blocked</h4>
        ${renderAutoReplyPreflightSummary(demoLowRiskAutoReplyPreflight)}
      </article>
      <article>
        <h4>Hooks block priority</h4>
        ${renderAutoReplyPreflightSummary(demoBlockedAutoReplyPreflight)}
      </article>
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Manual priority sources</h4>
        <ul class="reason-list">
          ${activeDetail.manual_priority_marks
            .map(
              (mark) => `
                <li>
                  <strong>${escapeHtml(mark.level)} / ${escapeHtml(mark.target_type)}</strong>
                  <span>${escapeHtml(mark.reason)}</span>
                  <small>${escapeHtml(mark.source)} / ${escapeHtml(mark.operator_user_id)} / ${escapeHtml(mark.block_status)}</small>
                </li>
              `,
            )
            .join("")}
        </ul>
      </article>
      <article>
        <h4>Manual-priority blocking flags</h4>
        <div class="draft-summary">
          <small>manual_priority_required=${String(activeDetail.human_handling.manual_priority_required)}</small>
          <small>automatic_send_allowed=${String(activeDetail.human_handling.automatic_send_allowed)} / real_platform_send_allowed=${String(activeDetail.human_handling.real_platform_send_allowed)}</small>
          <small>sent_replies_written=${String(activeDetail.human_handling.sent_replies_written)} / execution_blocked=${String(activeDetail.human_handling.execution_blocked)}</small>
        </div>
      </article>
    </div>
    <div class="draft-summary">
      <p>Phase 7.1 reads tenant allowlist config, Phase 4 context sources, Phase 5 Hooks results, tenant auto-reply config, and manual-priority context only for preflight display.</p>
      <small>low-risk config ids: ${escapeHtml(demoLowRiskIntentAllowlists.map((allowlist) => allowlist.id).join(", "))}</small>
      <small>real platform send, sent_replies, delivered/sent status, queues, workers, external Hooks, real models, vectors, and training remain disabled.</small>
    </div>
  </section>
`;

const renderAutoReplySwitchPolicyPanel = () => `
  <section class="workbench-panel" aria-labelledby="auto-reply-switch-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Phase 7.2 Auto Reply Switch</p>
        <h3 id="auto-reply-switch-title">Pending-review switch request and non-enable guard</h3>
      </div>
      <span>tenant-scoped request/read model only; requested enable never changes the effective state</span>
    </div>
    <div class="draft-grid" aria-label="Phase 7.2 auto reply switch flags">
      ${renderQueueEntry({
        label: "Request",
        count: demoAutoReplySwitchRequest.request.request_status,
        description: demoAutoReplySwitchRequest.request.requested_action,
      })}
      ${renderQueueEntry({
        label: "Preflight",
        count: demoAutoReplySwitchRequest.request.phase_7_1_preflight_status,
        description: "linked Phase 7.1",
      })}
      ${renderQueueEntry({
        label: "Effective",
        count: demoAutoReplySwitchPolicy.effective_auto_reply_enabled
          ? "enabled"
          : "disabled",
        description: "locked false",
      })}
      ${renderQueueEntry({
        label: "Real send",
        count: demoAutoReplySwitchPolicy.real_platform_send_allowed
          ? "allowed"
          : "blocked",
        description: "no platform call",
      })}
      ${renderQueueEntry({
        label: "Human review",
        count: demoAutoReplySwitchPolicy.human_review_required
          ? "required"
          : "not required",
        description: "manual gate remains",
      })}
      ${renderQueueEntry({
        label: "Sent replies",
        count: demoAutoReplySwitchPolicy.sent_replies_written
          ? "written"
          : "not written",
        description: "no sent_replies",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>Pending request</h4>
        <div class="draft-summary">
          <p>${escapeHtml(demoAutoReplySwitchRequest.request.request_reason)}</p>
          <small>request id: ${escapeHtml(demoAutoReplySwitchRequest.request.id)} / by: ${escapeHtml(demoAutoReplySwitchRequest.request.requested_by_user_id)} / risk acknowledged: ${String(demoAutoReplySwitchRequest.request.risk_acknowledged)}</small>
          <small>effective_auto_reply_enabled=${String(demoAutoReplySwitchRequest.request.effective_auto_reply_enabled)} / automatic_send_allowed=${String(demoAutoReplySwitchRequest.request.automatic_send_allowed)} / real_platform_send_allowed=${String(demoAutoReplySwitchRequest.request.real_platform_send_allowed)}</small>
          <small>sent_replies_written=${String(demoAutoReplySwitchRequest.request.sent_replies_written)} / messages_written=${String(demoAutoReplySwitchRequest.request.messages_written)} / queue_created=${String(demoAutoReplySwitchRequest.request.queue_created)} / worker_created=${String(demoAutoReplySwitchRequest.request.worker_created)}</small>
        </div>
      </article>
      <article>
        <h4>Cannot enable because</h4>
        <ul class="reason-list">
          ${demoAutoReplySwitchRequest.request.enable_blocking_reasons
            .map(
              (reason) => `
                <li>
                  <strong>${escapeHtml(reason.code)}</strong>
                  <span>${escapeHtml(reason.message)}</span>
                  <small>${escapeHtml(reason.source)} / ${escapeHtml(reason.severity)}</small>
                </li>
              `,
            )
            .join("")}
        </ul>
      </article>
    </div>
    <div class="draft-summary">
      <p>Phase 7.2 records switch intent, risk acknowledgement, and linked Phase 7.1 preflight status for admin review only.</p>
      <small>tenant_config_written=false / switch_change_applied=false / external_hooks_called=false / real_model_network_called=false / vector_store_used=false / training_used=false</small>
    </div>
  </section>
`;

const renderModules = () =>
  moduleBoundaries
    .map(
      (module) => `
        <article class="card">
          <h3>${escapeHtml(module.name)}</h3>
          <p>${escapeHtml(module.description)}</p>
          <div class="tag-row">${renderTags(module.tags)}</div>
        </article>
      `,
    )
    .join("");

const renderHarness = () =>
  harnessStages
    .map(
      (stage, index) => `
        <div class="step">
          <strong>${String(index + 1).padStart(2, "0")}</strong>
          ${escapeHtml(stage)}
        </div>
      `,
    )
    .join("");

const renderGuardrails = () =>
  guardrails
    .map(
      (item) => `
        <article class="guardrail guardrail--${item.level}">
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.description)}</p>
        </article>
      `,
    )
    .join("");

const customerFacingDraft = activeDetail.reply_draft ?? demoMockAiSuggestion.draft;

const customerFacingFinalReply =
  customerFacingDraft.human_final_reply_text ||
  customerFacingDraft.edited_content ||
  demoAiDraftManualSend.finalContent ||
  customerFacingDraft.content;

const customerFacingDraftSources =
  customerFacingDraft.context_sources_used?.length > 0
    ? customerFacingDraft.context_sources_used
    : (customerFacingDraft.context_sources ?? []).slice(0, 3);

const customerFacingSources =
  customerFacingDraftSources.length > 0
    ? customerFacingDraftSources
    : demoMockAiSuggestion.draft.context_sources.slice(0, 3);

const renderMerchantInboxRows = () =>
  conversationRows
    .slice(0, 4)
    .map(
      (row) => `
        <button
          class="merchant-inbox__item${row.id === activeConversation.id ? " is-active" : ""}"
          type="button"
        >
          <span>
            <strong>${escapeHtml(row.customer_nickname)}</strong>
            <small>${escapeHtml(row.last_message_preview)}</small>
          </span>
          <em>${escapeHtml(row.handling_status).replace("_", " ")}</em>
        </button>
      `,
    )
    .join("");

const renderMerchantChatMessages = () =>
  activeDetail.messages
    .map((message) => {
      const side = message.sender_type === "customer" ? "customer" : "staff";

      return `
        <li class="merchant-chat__message merchant-chat__message--${side}">
          <small>${escapeHtml(message.display_sender)} · ${escapeHtml(message.created_at)}</small>
          <p>${escapeHtml(message.content)}</p>
        </li>
      `;
    })
    .join("");

const renderMerchantEvidenceRows = () =>
  customerFacingSources
    .map(
      (source) => `
        <li>
          <strong>${escapeHtml(source.title || source.source_title || source.source_id)}</strong>
          <span>${escapeHtml(source.content_excerpt || source.matched_answer || source.match_reason || "已命中商家知识库依据")}</span>
          <small>来源：${escapeHtml(source.category || source.knowledge_category || source.source_type || "knowledge")} · 置信依据 ${escapeHtml(source.relevance_score ?? "mock")}</small>
        </li>
      `,
    )
    .join("");

const renderMerchantSafetyRows = () => `
  <li>
    <strong>AI不会直接发给客户</strong>
    <span>当前 automatic_send_allowed=false，必须人工确认。</span>
  </li>
  <li>
    <strong>真实平台发送未启用</strong>
    <span>当前 real_platform_send_allowed=false，只展示 mock 发送结果。</span>
  </li>
  <li>
    <strong>保留人工接管</strong>
    <span>${escapeHtml(activeDetail.human_handling.handoff_reason_summary || "风险、缺依据或人工优先时转人工处理。")}</span>
  </li>
`;

const renderCustomerFacingWorkbenchPanel = () => `
  <section class="customer-demo" aria-labelledby="customer-demo-title">
    <div class="customer-demo__header">
      <div>
        <p class="eyebrow">可交付 UI 预览</p>
        <h3 id="customer-demo-title">商家客服工作台：AI 建议 + 人工确认发送</h3>
        <p>这是给商家看的工作场景：客服看到客户消息，系统生成建议回复，并展示命中依据和安全状态，最后由人工确认。</p>
      </div>
      <div class="customer-demo__status">
        <span>微信 Mock 渠道</span>
        <strong>人工确认模式</strong>
      </div>
    </div>

    <div class="customer-demo__metrics" aria-label="商家工作台概览">
      ${renderQueueEntry({
        label: "客户会话",
        count: conversationRows.length,
        description: "当前商家会话",
      })}
      ${renderQueueEntry({
        label: "AI建议",
        count: mockAiSuggestionRows.length || 1,
        description: "已生成，未自动发送",
      })}
      ${renderQueueEntry({
        label: "知识依据",
        count:
          customerFacingSources.length ||
          demoMockAiSuggestion.draft.context_sources.length,
        description: "商家资料命中",
      })}
      ${renderQueueEntry({
        label: "安全状态",
        count: "需人工确认",
        description: "人工确认后才可处理",
      })}
    </div>

    <div class="merchant-workspace">
      <aside class="merchant-inbox" aria-label="客户会话列表">
        <div class="merchant-panel-heading">
          <strong>客户会话</strong>
          <span>今日</span>
        </div>
        ${renderMerchantInboxRows()}
      </aside>

      <article class="merchant-chat" aria-label="客户聊天场景">
        <div class="merchant-chat__top">
          <div>
            <strong>${escapeHtml(activeDetail.customer.nickname)}</strong>
            <span>${escapeHtml(activeDetail.customer.tags.join(" / ") || "普通客户")}</span>
          </div>
          <em>${escapeHtml(activeDetail.human_handling.status).replace("_", " ")}</em>
        </div>
        <ol class="merchant-chat__messages">
          ${renderMerchantChatMessages()}
        </ol>
        <div class="merchant-composer">
          <label for="customer-demo-reply">人工确认后的回复</label>
          <textarea id="customer-demo-reply" readonly>${escapeHtml(customerFacingFinalReply)}</textarea>
          <div>
            <button type="button">保存草稿</button>
            <button type="button" class="primary-action">人工确认发送</button>
          </div>
          <small>演示按钮不连接真实微信、美团、抖音或大众点评；当前仅验证“人工确认边界”。</small>
        </div>
      </article>

      <aside class="merchant-ai" aria-label="AI 回复建议与安全依据">
        <div class="merchant-panel-heading">
          <strong>AI 回复建议</strong>
          ${renderSafetyStatus(demoMockAiSafety.result.status)}
        </div>
        <div class="merchant-ai__reply">
          <p>${escapeHtml(customerFacingDraft.content)}</p>
          <small>语气参考：商家话术样本 · 知识来源：Mock 检索 · 发送状态：未自动发送</small>
        </div>
        <div>
          <h4>命中依据</h4>
          <ul class="merchant-evidence-list">
            ${renderMerchantEvidenceRows()}
          </ul>
        </div>
        <div>
          <h4>安全提示</h4>
          <ul class="merchant-evidence-list">
            ${renderMerchantSafetyRows()}
          </ul>
        </div>
      </aside>
    </div>
  </section>
`;

const renderMerchantOperationsSummaryPanel = () => `
  <section class="workbench-panel" aria-labelledby="merchant-ops-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">交付边界</p>
        <h3 id="merchant-ops-title">商家能看懂的安全与配置概览</h3>
      </div>
      <span>默认首页只展示可交付工作流；底层阶段链路保留在代码和测试里，不再压到首屏。</span>
    </div>
    <div class="queue-grid" aria-label="交付安全概览">
      ${renderQueueEntry({
        label: "登录权限",
        count: "已校验",
        description: "租户、角色、权限、审计",
      })}
      ${renderQueueEntry({
        label: "AI发送",
        count: "不自动",
        description: "人工确认后才处理",
      })}
      ${renderQueueEntry({
        label: "真实平台",
        count: "未连接",
        description: "当前无真实外发",
      })}
      ${renderQueueEntry({
        label: "学习应用",
        count: "需审核",
        description: "不会自动改话术",
      })}
    </div>
    <div class="workbench-columns">
      <article>
        <h4>商家资料</h4>
        <div class="draft-summary">
          <p>${escapeHtml(aiAvailableContext.merchant_variables.shop_name)} · ${escapeHtml(aiAvailableContext.merchant_variables.business_hours)}</p>
          <small>地址：${escapeHtml(aiAvailableContext.merchant_variables.address)}</small>
          <small>当前知识条目：${escapeHtml(knowledgeRows.length)} 个 · 话术样本：${escapeHtml(styleReferenceBoundary.speech_samples.length)} 条</small>
          <small>AI 只引用商家资料和话术样本，不凭空承诺价格、退款、验证码、私下转账或平台外交易。</small>
        </div>
      </article>
      <article>
        <h4>上线前必须确认</h4>
        <ul class="reason-list">
          <li>
            <strong>平台接入</strong>
            <span>微信、美团、大众点评、抖音真实通道后续单独接入；当前页面不发送真实消息。</span>
          </li>
          <li>
            <strong>自动回复</strong>
            <span>当前只是可视化预览和 mock 人工发送，自动回复开关仍被保护。</span>
          </li>
          <li>
            <strong>数据安全</strong>
            <span>商家资料、客户消息、审计记录必须继续走租户隔离、权限校验和安全审计。</span>
          </li>
        </ul>
      </article>
    </div>
  </section>
`;

app.innerHTML = `
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand__mark">AI</div>
        <h1>AI 客服工作台</h1>
        <p>给本地生活商家的客服回复系统。</p>
      </div>
      <nav class="nav" aria-label="Main navigation">
        <a href="#" aria-current="page">客服工作台</a>
        <a href="#">知识库</a>
        <a href="#">话术学习</a>
        <a href="#">安全审计</a>
      </nav>
      <p class="nav-note">
        当前是可交付 UI 预览：展示客户会话、AI 建议、命中依据、
        安全校验和人工确认发送流程。真实平台发送仍未启用。
      </p>
    </aside>

    <main class="main">
      <section class="topbar" aria-labelledby="page-title">
        <div>
          <p class="eyebrow">Phase 7 已收口</p>
          <h2 id="page-title">商家客服工作台预览</h2>
        </div>
        <div class="stage-badge">AI 生成建议 · 人工确认 · 不自动发送 · Phase 2.20-2.55 冻结</div>
      </section>

      ${renderCustomerFacingWorkbenchPanel()}

      <section class="status-grid" aria-label="Phase status">
        ${renderStatus()}
      </section>

      ${renderMerchantOperationsSummaryPanel()}

      <section class="module-grid" aria-label="Module boundaries">
        ${renderModules()}
      </section>

      <section class="timeline" aria-labelledby="harness-title">
        <h3 id="harness-title">Reserved Harness boundary</h3>
        <p>
          Future real AI replies must pass the full Harness. This phase only
          proves local merchant material can be selected as deterministic mock
          retrieval context before a mock AI suggestion enters the draft pool,
          then records local deterministic Mock Hooks status and reasons for
          human review. It does not call Doubao, use a vector database, call an
          external Hooks service, or send platform messages.
        </p>
        <div class="steps">${renderHarness()}</div>
      </section>

      <section class="guardrail-grid" aria-label="Phase guardrails">
        ${renderGuardrails()}
      </section>
    </main>
  </div>
`;
