import {
  learningAcceptanceSnapshotStatuses,
  readTenantLearningAcceptanceSnapshot,
} from "./learningAcceptanceSnapshot.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const learningDeliveryReportPreviewStatuses = Object.freeze({
  PREVIEW_READY: "preview_ready",
  NEEDS_MORE_EVIDENCE: "needs_more_evidence",
  BLOCKED_BY_RISK: "blocked_by_risk",
  INCOMPLETE: "incomplete",
});

const effectiveFieldNames = Object.freeze([
  "exported_at",
  "sent_at",
  "delivered_at",
  "applied_at",
  "applied_by",
  "activated_at",
  "synced_at",
  "live_at",
]);

const sensitiveChecks = Object.freeze([
  Object.freeze({
    key: "token",
    pattern:
      /\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|secret|cookie|authorization)\b\s*[:=]\s*["']?[A-Za-z0-9._~+/=-]{6,}/gi,
  }),
  Object.freeze({
    key: "password",
    pattern:
      /\b(?:password|passwd|pwd)\b\s*[:=]\s*["']?[^"'\s,;]{4,}/gi,
  }),
  Object.freeze({
    key: "phone",
    pattern:
      /(?:\+?86[-\s]?)?1[3-9]\d[-\s]?\d{4}[-\s]?\d{4}\b|\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
  }),
  Object.freeze({
    key: "id_card",
    pattern: /\b\d{6}(?:19|20)\d{2}(?:0\d|1[0-2])(?:[0-2]\d|3[01])\d{3}[\dXx]\b/g,
  }),
  Object.freeze({
    key: "bank_card",
    pattern: /\b(?:\d[ -]?){13,19}\b/g,
  }),
]);

const requireDeliveryReportPreviewReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
    action: "learning_delivery_report_previews.read",
    resourceType: "learning_delivery_report_previews",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const mapReportStatus = (snapshotStatus) => {
  if (
    snapshotStatus ===
    learningAcceptanceSnapshotStatuses.READY_FOR_INTERNAL_REVIEW
  ) {
    return learningDeliveryReportPreviewStatuses.PREVIEW_READY;
  }

  if (snapshotStatus === learningAcceptanceSnapshotStatuses.BLOCKED_BY_RISK) {
    return learningDeliveryReportPreviewStatuses.BLOCKED_BY_RISK;
  }

  if (snapshotStatus === learningAcceptanceSnapshotStatuses.NEEDS_MORE_EVIDENCE) {
    return learningDeliveryReportPreviewStatuses.NEEDS_MORE_EVIDENCE;
  }

  return learningDeliveryReportPreviewStatuses.INCOMPLETE;
};

export const redactSensitiveText = (value) => {
  let redacted = String(value ?? "");
  const findings = [];

  for (const check of sensitiveChecks) {
    const matches = [...redacted.matchAll(check.pattern)];

    if (matches.length > 0) {
      findings.push({
        check: check.key,
        matches: matches.length,
      });
      redacted = redacted.replace(check.pattern, `[redacted:${check.key}]`);
    }
  }

  return {
    redacted,
    findings,
  };
};

const redactReportValue = ({ fieldName, value, redaction }) => {
  const result = redactSensitiveText(value);

  if (result.findings.length > 0) {
    redaction.redacted_fields.add(fieldName);

    for (const finding of result.findings) {
      redaction.unsafe_terms_found.add(finding.check);
      redaction.match_counts[finding.check] =
        (redaction.match_counts[finding.check] ?? 0) + finding.matches;
    }
  }

  return result.redacted;
};

const buildRedactionTracker = () => ({
  redacted_fields: new Set(),
  unsafe_terms_found: new Set(),
  match_counts: {},
  checked_field_count: 0,
});

const buildSection = ({ key, title, status, summary, items = [] }) => ({
  key,
  title,
  status,
  summary,
  items,
});

const summarizeChecklist = (snapshot, passed) =>
  snapshot.checklist_items
    .filter((item) => item.passed === passed)
    .map((item) => `${item.label}: ${item.detail}`);

const summarizeRisks = (snapshot) =>
  snapshot.risk_items.length > 0
    ? snapshot.risk_items.map(
        (item) =>
          `${item.risk_key} (${item.severity}) count=${item.count}: ${item.detail}`,
      )
    : ["No blocking or missing-evidence risk item is currently reported."];

const buildRawReportSections = ({ snapshot, reportStatus }) => [
  buildSection({
    key: "project_stage_summary",
    title: "项目阶段摘要",
    status: reportStatus,
    summary:
      "Phase 2.19 report preview is generated from the current acceptance snapshot for merchant/internal handoff review only.",
    items: [
      `Source snapshot: ${snapshot.acceptance_snapshot_id}`,
      `Snapshot status: ${snapshot.snapshot_status}`,
      "Scope: not applied, not sent, not written to disk, not connected to live platforms.",
    ],
  }),
  buildSection({
    key: "learning_chain_integrity_summary",
    title: "学习链路完整性摘要",
    status: snapshot.snapshot_status,
    summary: `Complete chains ${snapshot.summary_counts.complete_learning_chain_count}/${snapshot.summary_counts.evidence_package_count}; missing preview/request/decision/audit lock ${snapshot.summary_counts.missing_preview_count}/${snapshot.summary_counts.missing_apply_request_count}/${snapshot.summary_counts.missing_confirmation_decision_count}/${snapshot.summary_counts.missing_audit_lock_count}.`,
    items: [
      `Evidence packages: ${snapshot.summary_counts.evidence_package_count}`,
      `Feedback source coverage: ${snapshot.summary_counts.feedback_source_coverage_count}`,
      `Human review coverage: ${snapshot.summary_counts.human_review_coverage_count}`,
      `Audit lock coverage: ${snapshot.summary_counts.audit_lock_coverage_count}`,
    ],
  }),
  buildSection({
    key: "passed_checks_summary",
    title: "通过检查项摘要",
    status: "summary",
    summary: "Passed acceptance checks are listed as handoff evidence only.",
    items: summarizeChecklist(snapshot, true),
  }),
  buildSection({
    key: "failed_checks_summary",
    title: "未通过检查项摘要",
    status: "summary",
    summary: "Failed checks require staff handoff attention and are not repaired by this report preview.",
    items: summarizeChecklist(snapshot, false),
  }),
  buildSection({
    key: "risk_items_summary",
    title: "风险项摘要",
    status: reportStatus,
    summary:
      "Risk items are summarized for review only; no automated learning application or platform action is performed.",
    items: summarizeRisks(snapshot),
  }),
  buildSection({
    key: "audit_lock_and_human_gate",
    title: "审计锁与人工门禁说明",
    status: "read_only_gate",
    summary:
      "Human gate and audit lock evidence must be checked before any future execution phase.",
    items: snapshot.handoff_notes,
  }),
  buildSection({
    key: "non_effective_boundary",
    title: "未生效边界说明",
    status: "read_only_boundary",
    summary:
      "This is a read-only report draft. It is not a generated file and will not send customer messages or update merchant configuration.",
    items: [
      "未应用学习提案。",
      "未发送给客户或平台。",
      "未导出真实文件。",
      "未接入真实企业微信、真实模型、真实训练、向量库或外部 Hooks。",
      "未写入知识库、话术、规则或模型配置。",
    ],
  }),
];

const redactSection = ({ section, redaction }) => {
  redaction.checked_field_count += 2 + section.items.length;

  return {
    ...section,
    summary: redactReportValue({
      fieldName: `report_sections.${section.key}.summary`,
      value: section.summary,
      redaction,
    }),
    items: section.items.map((item, index) =>
      redactReportValue({
        fieldName: `report_sections.${section.key}.items.${index}`,
        value: item,
        redaction,
      }),
    ),
  };
};

const buildRiskDisclaimer = ({ reportStatus, redaction }) => {
  redaction.checked_field_count += 1;

  return redactReportValue({
    fieldName: "risk_disclaimer",
    redaction,
    value: [
      `Report preview status is ${reportStatus}.`,
      "This draft may support merchant/internal acceptance discussion only.",
      "It is not a real report file, not a customer-facing message, and not an effective learning result.",
      "Staff must re-check tenant, proposal, preview, request, decision, risk acknowledgement, and audit lock evidence before any future execution phase.",
    ].join(" "),
  });
};

const buildHandoffSummary = ({ snapshot, reportStatus, redaction }) => {
  const lines = [
    `Tenant ${snapshot.tenant_id} has report preview status ${reportStatus}.`,
    `Source acceptance snapshot ${snapshot.acceptance_snapshot_id} reports ${snapshot.summary_counts.evidence_package_count} evidence packages and ${snapshot.risk_items.length} risk items.`,
    "交付说明：这是只读报告草案，不是已导出文件，不会发送给客户，不会写入知识库、话术、规则或模型配置。",
  ];

  redaction.checked_field_count += lines.length;

  return lines.map((line, index) =>
    redactReportValue({
      fieldName: `handoff_summary.${index}`,
      value: line,
      redaction,
    }),
  );
};

const scanAdditionalSamples = ({ samples, redaction }) => {
  for (const [index, sample] of samples.entries()) {
    redaction.checked_field_count += 1;
    redactReportValue({
      fieldName: `redaction_preview_source.${index}`,
      value: sample,
      redaction,
    });
  }
};

const buildRedactionSummary = (redaction) => ({
  redacted_fields: [...redaction.redacted_fields].sort(),
  redaction_checks: sensitiveChecks.map((check) => ({
    check: check.key,
    status: redaction.match_counts[check.key] > 0 ? "redacted" : "clear",
    matches: redaction.match_counts[check.key] ?? 0,
  })),
  unsafe_terms_found: [...redaction.unsafe_terms_found].sort(),
  checked_field_count: redaction.checked_field_count,
  local_deterministic_only: true,
});

const assertNoEffectiveFields = (record) => {
  for (const fieldName of effectiveFieldNames) {
    if (Object.hasOwn(record, fieldName)) {
      throw new Error(`delivery report preview must not expose ${fieldName}.`);
    }
  }
};

export const readTenantLearningDeliveryReportPreview = ({
  context,
  store,
  generatedAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireDeliveryReportPreviewReadAccess({
    context,
    audit,
  });
  const snapshot = readTenantLearningAcceptanceSnapshot({
    context: authenticatedContext,
    store,
    generatedAt,
    audit,
  });
  const reportStatus = mapReportStatus(snapshot.snapshot_status);
  const redaction = buildRedactionTracker();
  const reportSections = buildRawReportSections({
    snapshot,
    reportStatus,
  }).map((section) => redactSection({ section, redaction }));
  const riskDisclaimer = buildRiskDisclaimer({
    reportStatus,
    redaction,
  });
  const handoffSummary = buildHandoffSummary({
    snapshot,
    reportStatus,
    redaction,
  });

  scanAdditionalSamples({
    samples: redactionTextSamples,
    redaction,
  });

  const preview = {
    delivery_report_preview_id: `delivery_report_preview_${authenticatedContext.tenant_id}`,
    tenant_id: authenticatedContext.tenant_id,
    report_status: reportStatus,
    source_snapshot_id: snapshot.acceptance_snapshot_id,
    report_sections: reportSections,
    redaction_summary: buildRedactionSummary(redaction),
    risk_disclaimer: riskDisclaimer,
    handoff_summary: handoffSummary,
    generated_at: generatedAt,
    read_model_only: true,
    disk_report_written: false,
    real_file_created: false,
    customer_notification_performed: false,
    knowledge_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    merchant_config_updated: false,
    model_settings_updated: false,
    messages_written: false,
    platform_write_performed: false,
    real_model_network_called: false,
    real_training_started: false,
    vector_store_written: false,
    external_hooks_called: false,
  };

  assertNoEffectiveFields(preview);

  return preview;
};
