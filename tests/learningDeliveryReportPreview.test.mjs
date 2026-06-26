import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  learningDeliveryReportPreviewStatuses,
  readTenantLearningDeliveryReportPreview,
  redactSensitiveText,
} from "../src/domain/learningDeliveryReportPreview.js";
import {
  confirmationDecisionTypes,
  recordLearningProposalConfirmationDecision,
} from "../src/domain/learningProposalConfirmationDecision.js";
import { createLearningProposalApplyRequests } from "../src/domain/learningProposalApplyRequest.js";
import { generateLearningProposalChangePreviews } from "../src/domain/learningProposalChangePreview.js";
import {
  generatePendingLearningProposalDrafts,
  learningProposalReviewDecisions,
  learningProposalTypes,
  readTenantLearningProposalDrafts,
  recordLearningProposalReviewDecision,
} from "../src/domain/learningProposal.js";
import { createManualReplyDraft } from "../src/domain/replyDraft.js";
import {
  recordReplyDraftReviewDecision,
  reviewDecisionTypes,
} from "../src/domain/reviewDecision.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
} from "../src/domain/mockDataStore.js";

const findById = (records, id) => records.find((record) => record.id === id);

const login = ({ store, tenantId, userId, roleIds }) => {
  const tenant = findById(store.tenants, tenantId);
  const user = findById(store.users, userId);
  const roles = roleIds.map((roleId) => findById(store.roles, roleId));

  return createLoginSession({
    tenant,
    user,
    roles,
    session_id: `session_${userId}`,
    audit: (event) => appendAuditEvent(store, event),
  });
};

const auditToStore = (store) => (event) => appendAuditEvent(store, event);

const createReviewedDraft = ({
  store,
  session,
  conversationId,
  content,
  decision,
  createdAt,
}) => {
  const draft = createManualReplyDraft({
    context: session,
    store,
    conversationId,
    content,
    createdAt,
    audit: auditToStore(store),
  });

  recordReplyDraftReviewDecision({
    context: session,
    store,
    draftId: draft.draft.id,
    decision,
    comment: `Feedback for ${decision}.`,
    editedContent:
      decision === reviewDecisionTypes.EDIT
        ? `Human-edited content for ${content}`
        : "",
    createdAt,
    audit: auditToStore(store),
  });
};

const seedProposalInputs = ({ store, session, conversationId }) => {
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit one.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T20:00:00.000Z",
  });
  createReviewedDraft({
    store,
    session,
    conversationId,
    content: "Style edit two.",
    decision: reviewDecisionTypes.EDIT,
    createdAt: "2026-01-01T20:01:00.000Z",
  });

  generatePendingLearningProposalDrafts({
    context: session,
    store,
    createdAt: "2026-01-01T20:05:00.000Z",
    audit: auditToStore(store),
  });

  return readTenantLearningProposalDrafts({
    context: session,
    store,
    audit: auditToStore(store),
  }).proposals;
};

const proposalByType = (proposals, proposalType) =>
  proposals.find((proposal) => proposal.proposal_type === proposalType);

const seedReviewedProposal = ({ store, session, conversationId, proposalType }) => {
  const proposals = seedProposalInputs({ store, session, conversationId });
  const proposal = proposalByType(proposals, proposalType);

  recordLearningProposalReviewDecision({
    context: session,
    store,
    learningProposalId: proposal.id,
    decision: learningProposalReviewDecisions.APPROVE_FOR_LATER,
    comment: "Approved for later manual review only; still not effective.",
    createdAt: "2026-01-01T20:10:00.000Z",
    audit: auditToStore(store),
  });

  return proposal;
};

const seedCompleteChain = ({ store, session, conversationId }) => {
  seedReviewedProposal({
    store,
    session,
    conversationId,
    proposalType: learningProposalTypes.STYLE_TIP,
  });

  generateLearningProposalChangePreviews({
    context: session,
    store,
    createdAt: "2026-01-01T20:11:00.000Z",
    audit: auditToStore(store),
  });
  const [request] = createLearningProposalApplyRequests({
    context: session,
    store,
    createdAt: "2026-01-01T20:12:00.000Z",
    audit: auditToStore(store),
  }).requests;

  recordLearningProposalConfirmationDecision({
    context: session,
    store,
    applyRequestId: request.id,
    decision: confirmationDecisionTypes.CONFIRM_FOR_LATER_EXECUTION,
    decisionReason: "Confirmed for internal review of a future execution only.",
    riskAcknowledged: true,
    createdAt: "2026-01-01T20:13:00.000Z",
    audit: auditToStore(store),
  });
};

const assertNoForbiddenFields = (record) => {
  const forbiddenFields = [
    "exported_at",
    "sent_at",
    "delivered_at",
    "applied_at",
    "applied_by",
    "activated_at",
    "synced_at",
    "live_at",
  ];

  assert.equal(
    Object.keys(record).some((key) => forbiddenFields.includes(key)),
    false,
  );
};

test("delivery report preview statuses use preview-only values", () => {
  assert.deepEqual(Object.values(learningDeliveryReportPreviewStatuses).sort(), [
    "blocked_by_risk",
    "incomplete",
    "needs_more_evidence",
    "preview_ready",
  ]);
  assert.equal(
    Object.values(learningDeliveryReportPreviewStatuses).some((status) =>
      ["exported", "sent", "delivered", "applied", "active", "synced", "live"].includes(
        status,
      ),
    ),
    false,
  );
});

test("delivery report previews are tenant-scoped and hidden across tenants", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  seedCompleteChain({
    store,
    session: alphaSession,
    conversationId: "conversation_alpha_booking",
  });
  seedCompleteChain({
    store,
    session: betaSession,
    conversationId: "conversation_beta_booking",
  });

  const alphaPreview = readTenantLearningDeliveryReportPreview({
    context: alphaSession,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });
  const betaPreview = readTenantLearningDeliveryReportPreview({
    context: betaSession,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(alphaPreview.tenant_id, "tenant_alpha");
  assert.equal(betaPreview.tenant_id, "tenant_beta");
  assert.equal(
    alphaPreview.delivery_report_preview_id.includes("tenant_alpha"),
    true,
  );
  assert.equal(
    betaPreview.delivery_report_preview_id.includes("tenant_beta"),
    true,
  );
  assert.equal(alphaPreview.source_snapshot_id.includes("tenant_alpha"), true);
  assert.equal(betaPreview.source_snapshot_id.includes("tenant_beta"), true);
});

test("missing delivery report preview permission blocks reads", () => {
  const store = createMockDataStore();
  const adminSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedCompleteChain({
    store,
    session: adminSession,
    conversationId: "conversation_alpha_booking",
  });
  store.roles.push({
    id: "role_alpha_without_report_preview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Report Preview",
    permissions: [
      permissions.READ_REVIEW_DECISIONS,
      permissions.READ_REPLY_DRAFTS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_LEARNING_PROPOSALS,
      permissions.READ_LEARNING_PROPOSAL_REVIEWS,
      permissions.READ_CHANGE_PREVIEWS,
      permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
      permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
      permissions.READ_LEARNING_EVIDENCE_PACKAGES,
      permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
    ],
  });
  store.users.push({
    id: "user_alpha_without_report_preview",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Report Preview",
    email: "alpha-without-report-preview@example.test",
    phone: "",
    role_ids: ["role_alpha_without_report_preview"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReportSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_without_report_preview",
    roleIds: ["role_alpha_without_report_preview"],
  });

  assert.throws(
    () =>
      readTenantLearningDeliveryReportPreview({
        context: noReportSession,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: learning_delivery_report_previews:read/,
  );
});

test("ready acceptance snapshot generates a preview-ready report draft", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedCompleteChain({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });

  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(
    preview.report_status,
    learningDeliveryReportPreviewStatuses.PREVIEW_READY,
  );
  assert.equal(preview.report_sections.length >= 6, true);
  assert.equal(preview.read_model_only, true);
  assert.match(preview.risk_disclaimer, /not a real report file/);
});

test("incomplete, missing-evidence, and blocked snapshots map to report status and risk notes", () => {
  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const incompletePreview = readTenantLearningDeliveryReportPreview({
    context: incompleteSession,
    store: incompleteStore,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(incompletePreview.report_status, "incomplete");
  assert.equal(
    incompletePreview.report_sections
      .flatMap((section) => section.items)
      .some((item) => item.includes("no_evidence_packages")),
    true,
  );

  const needsStore = createMockDataStore();
  const needsSession = login({
    store: needsStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedReviewedProposal({
    store: needsStore,
    session: needsSession,
    conversationId: "conversation_alpha_booking",
    proposalType: learningProposalTypes.STYLE_TIP,
  });
  const needsPreview = readTenantLearningDeliveryReportPreview({
    context: needsSession,
    store: needsStore,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(needsPreview.report_status, "needs_more_evidence");
  assert.match(JSON.stringify(needsPreview.report_sections), /missing_change_preview/);

  const blockedStore = createMockDataStore();
  const blockedSession = login({
    store: blockedStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  seedReviewedProposal({
    store: blockedStore,
    session: blockedSession,
    conversationId: "conversation_alpha_booking",
    proposalType: learningProposalTypes.STYLE_TIP,
  });
  generateLearningProposalChangePreviews({
    context: blockedSession,
    store: blockedStore,
    createdAt: "2026-01-01T20:11:00.000Z",
    audit: auditToStore(blockedStore),
  });
  createLearningProposalApplyRequests({
    context: blockedSession,
    store: blockedStore,
    createdAt: "2026-01-01T20:12:00.000Z",
    audit: auditToStore(blockedStore),
  });
  const blockedPreview = readTenantLearningDeliveryReportPreview({
    context: blockedSession,
    store: blockedStore,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });

  assert.equal(blockedPreview.report_status, "blocked_by_risk");
  assert.match(JSON.stringify(blockedPreview.report_sections), /risk_not_acknowledged/);
});

test("report draft does not write disk files or expose export/download/send fields", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  seedCompleteChain({
    store,
    session,
    conversationId: "conversation_alpha_booking",
  });
  const beforeRecords = {
    previews: store.change_previews.length,
    requests: store.learning_proposal_apply_requests.length,
    decisions: store.learning_proposal_confirmation_decisions.length,
    knowledge: store.knowledge_items.length,
    messages: store.messages.length,
  };
  const beforeReportJson = JSON.stringify(store);
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
  });
  const keys = Object.keys(preview);

  assert.equal(preview.disk_report_written, false);
  assert.equal(preview.real_file_created, false);
  assert.equal(keys.some((key) => /export|download|send/i.test(key)), false);
  assertNoForbiddenFields(preview);
  assert.equal(store.change_previews.length, beforeRecords.previews);
  assert.equal(store.learning_proposal_apply_requests.length, beforeRecords.requests);
  assert.equal(
    store.learning_proposal_confirmation_decisions.length,
    beforeRecords.decisions,
  );
  assert.equal(store.knowledge_items.length, beforeRecords.knowledge);
  assert.equal(store.messages.length, beforeRecords.messages);
  assert.equal(JSON.stringify(store), beforeReportJson);
});

test("redaction preview masks token password phone id card and bank card content", () => {
  const sample =
    "access_token=abc123SECRET password=hunter2 phone 13800138000 id 110105199001011234 card 6222020202020202020 cookie=sessionSECRET";
  const redacted = redactSensitiveText(sample);

  assert.match(redacted.redacted, /\[redacted:token\]/);
  assert.match(redacted.redacted, /\[redacted:password\]/);
  assert.match(redacted.redacted, /\[redacted:phone\]/);
  assert.match(redacted.redacted, /\[redacted:id_card\]/);
  assert.match(redacted.redacted, /\[redacted:bank_card\]/);
  assert.doesNotMatch(redacted.redacted, /abc123SECRET|hunter2|13800138000/);

  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const preview = readTenantLearningDeliveryReportPreview({
    context: session,
    store,
    generatedAt: "2026-01-01T20:30:00.000Z",
    redactionTextSamples: [sample],
  });
  const previewJson = JSON.stringify(preview);

  assert.deepEqual(preview.redaction_summary.unsafe_terms_found.sort(), [
    "bank_card",
    "id_card",
    "password",
    "phone",
    "token",
  ]);
  assert.equal(
    preview.redaction_summary.redaction_checks.every(
      (check) => check.status === "redacted" && check.matches > 0,
    ),
    true,
  );
  assert.doesNotMatch(previewJson, /abc123SECRET|hunter2|13800138000/);
  assert.doesNotMatch(previewJson, /110105199001011234|6222020202020202020/);
});

test("delivery report preview has no real AI, training, vector, hook, file, or platform side effects", () => {
  const source = readFileSync(
    "src/domain/learningDeliveryReportPreview.js",
    "utf8",
  );

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /ModelProvider|sendMessage|sent_replies\.push/);
  assert.doesNotMatch(source, /knowledge_items\.push|speech_samples\.push/);
  assert.doesNotMatch(source, /tenant_configs\.push|model_settings\.push/);
  assert.doesNotMatch(source, /writeFile|createWriteStream|mkdir|PDFDocument/);
  assert.doesNotMatch(source, /real_training_started:\s*true/);
  assert.doesNotMatch(source, /exportPackage|download|syncToPlatform/);
});
