import { readTenantLearningEvidencePackages } from "./learningProposalEvidencePackage.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const learningAcceptanceSnapshotStatuses = Object.freeze({
  READY_FOR_INTERNAL_REVIEW: "ready_for_internal_review",
  NEEDS_MORE_EVIDENCE: "needs_more_evidence",
  BLOCKED_BY_RISK: "blocked_by_risk",
  INCOMPLETE: "incomplete",
});

const effectiveFieldNames = Object.freeze([
  "applied_at",
  "applied_by",
  "activated_at",
  "activated_by",
  "synced_at",
  "synced_by",
  "live_at",
]);

const requireAcceptanceSnapshotReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
    action: "learning_acceptance_snapshots.read",
    resourceType: "learning_acceptance_snapshots",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const countBy = (records, getKey) =>
  records.reduce((counts, record) => {
    const key = getKey(record);
    counts[key] = (counts[key] ?? 0) + 1;

    return counts;
  }, {});

const countMissingStep = (packages, stepName) =>
  packages.filter((item) => item.missing_steps.includes(stepName)).length;

const countStepCoverage = (packages, stepName) =>
  packages.filter(
    (item) =>
      item.chain_steps.find((step) => step.step_key === stepName)?.status ===
      "present",
  ).length;

const hasNoEffectiveWrite = (packages) =>
  packages.every(
    (item) =>
      item.effective_change_created === false &&
      item.knowledge_updated === false &&
      item.speech_samples_updated === false &&
      item.rules_updated === false &&
      item.merchant_config_updated === false &&
      item.model_settings_updated === false &&
      item.messages_written === false &&
      item.platform_message_sent === false &&
      item.real_model_network_called === false &&
      item.real_training_started === false &&
      item.vector_store_written === false &&
      item.external_hooks_called === false,
  );

const buildSummaryCounts = (packages) => {
  const total = packages.length;

  return {
    evidence_package_count: total,
    evidence_package_status_counts: countBy(packages, (item) => item.chain_status),
    complete_learning_chain_count: packages.filter(
      (item) => item.missing_steps.length === 0,
    ).length,
    missing_original_feedback_source_count: countMissingStep(
      packages,
      "original_feedback_source",
    ),
    missing_human_review_count: countMissingStep(packages, "human_review"),
    missing_preview_count: countMissingStep(packages, "change_preview"),
    missing_apply_request_count: countMissingStep(packages, "apply_request"),
    missing_confirmation_decision_count: countMissingStep(
      packages,
      "confirmation_decision",
    ),
    missing_audit_lock_count: countMissingStep(packages, "audit_lock"),
    blocked_count: packages.filter((item) => item.risk_summary.blocked).length,
    cancelled_count: packages.filter((item) => item.risk_summary.cancelled).length,
    high_risk_count: packages.filter(
      (item) => item.risk_summary.risk_flags.length > 0,
    ).length,
    risk_not_acknowledged_count: packages.filter(
      (item) => item.risk_summary.has_unconfirmed_risk,
    ).length,
    feedback_source_coverage_count: countStepCoverage(
      packages,
      "feedback_samples",
    ),
    human_review_coverage_count: countStepCoverage(
      packages,
      "human_proposal_review",
    ),
    preview_coverage_count: countStepCoverage(packages, "change_preview"),
    final_confirmation_gate_coverage_count: countStepCoverage(
      packages,
      "apply_request_gate",
    ),
    confirmation_decision_coverage_count: countStepCoverage(
      packages,
      "confirmation_decision",
    ),
    audit_lock_coverage_count: countStepCoverage(packages, "audit_lock"),
    no_effective_write_package_count: packages.filter((item) =>
      hasNoEffectiveWrite([item]),
    ).length,
  };
};

const buildChecklistItem = ({ key, label, passed, detail }) => ({
  key,
  label,
  status: passed ? "passed" : "failed",
  passed,
  detail,
});

const buildChecklistItems = ({ packages, counts }) => [
  buildChecklistItem({
    key: "traceable_feedback_source",
    label: "存在可追溯反馈来源",
    passed:
      packages.length > 0 && counts.missing_original_feedback_source_count === 0,
    detail: `${counts.feedback_source_coverage_count}/${packages.length} evidence packages have feedback source references.`,
  }),
  buildChecklistItem({
    key: "human_review_recorded",
    label: "存在人工审核记录",
    passed: packages.length > 0 && counts.missing_human_review_count === 0,
    detail: `${counts.human_review_coverage_count}/${packages.length} packages include human proposal review evidence.`,
  }),
  buildChecklistItem({
    key: "change_preview_recorded",
    label: "存在应用前预览",
    passed: packages.length > 0 && counts.missing_preview_count === 0,
    detail: `${counts.preview_coverage_count}/${packages.length} packages include change preview evidence.`,
  }),
  buildChecklistItem({
    key: "final_confirmation_gate_recorded",
    label: "存在最终确认闸门",
    passed: packages.length > 0 && counts.missing_apply_request_count === 0,
    detail: `${counts.final_confirmation_gate_coverage_count}/${packages.length} packages include final-confirmation gate evidence.`,
  }),
  buildChecklistItem({
    key: "audit_lock_recorded",
    label: "存在审计锁",
    passed: packages.length > 0 && counts.missing_audit_lock_count === 0,
    detail: `${counts.audit_lock_coverage_count}/${packages.length} packages include audit lock evidence.`,
  }),
  buildChecklistItem({
    key: "no_blocked_cancelled_or_missing_evidence",
    label: "无阻断、取消或缺失证据",
    passed:
      packages.length > 0 &&
      counts.blocked_count === 0 &&
      counts.cancelled_count === 0 &&
      counts.missing_original_feedback_source_count === 0 &&
      counts.missing_human_review_count === 0 &&
      counts.missing_preview_count === 0 &&
      counts.missing_apply_request_count === 0 &&
      counts.missing_confirmation_decision_count === 0 &&
      counts.missing_audit_lock_count === 0,
    detail: `blocked=${counts.blocked_count}, cancelled=${counts.cancelled_count}, missing preview/request/decision/audit lock=${counts.missing_preview_count}/${counts.missing_apply_request_count}/${counts.missing_confirmation_decision_count}/${counts.missing_audit_lock_count}.`,
  }),
  buildChecklistItem({
    key: "read_only_no_effective_delivery",
    label: "明确无真实生效、无平台发送",
    passed: packages.length > 0 && hasNoEffectiveWrite(packages),
    detail:
      "Snapshot and evidence packages report no knowledge/style/rule/config/model/message/training/vector/hooks/platform writes.",
  }),
];

const appendRiskItemsForMissingSteps = ({ riskItems, counts }) => {
  for (const [stepName, count] of [
    ["original_feedback_source", counts.missing_original_feedback_source_count],
    ["human_review", counts.missing_human_review_count],
    ["change_preview", counts.missing_preview_count],
    ["apply_request", counts.missing_apply_request_count],
    ["confirmation_decision", counts.missing_confirmation_decision_count],
    ["audit_lock", counts.missing_audit_lock_count],
  ]) {
    if (count > 0) {
      riskItems.push({
        risk_key: `missing_${stepName}`,
        severity: "medium",
        count,
        detail: `${count} evidence packages are missing ${stepName}; Phase 2.18 only reports this and does not create missing records.`,
      });
    }
  }
};

const buildRiskItems = ({ packages, counts }) => {
  const riskItems = [];

  if (packages.length === 0) {
    riskItems.push({
      risk_key: "no_evidence_packages",
      severity: "high",
      count: 0,
      detail: "No learning evidence packages are visible for this tenant.",
    });
  }

  appendRiskItemsForMissingSteps({ riskItems, counts });

  for (const [riskKey, count, severity] of [
    ["blocked_chain", counts.blocked_count, "high"],
    ["cancelled_chain", counts.cancelled_count, "medium"],
    ["high_risk_flags", counts.high_risk_count, "medium"],
    ["risk_not_acknowledged", counts.risk_not_acknowledged_count, "high"],
  ]) {
    if (count > 0) {
      riskItems.push({
        risk_key: riskKey,
        severity,
        count,
        detail: `${count} evidence packages require handoff attention for ${riskKey}.`,
      });
    }
  }

  return riskItems;
};

const buildSnapshotStatus = ({ packages, counts }) => {
  if (packages.length === 0) {
    return learningAcceptanceSnapshotStatuses.INCOMPLETE;
  }

  if (
    counts.blocked_count > 0 ||
    counts.cancelled_count > 0 ||
    counts.risk_not_acknowledged_count > 0
  ) {
    return learningAcceptanceSnapshotStatuses.BLOCKED_BY_RISK;
  }

  if (
    counts.missing_original_feedback_source_count > 0 ||
    counts.missing_human_review_count > 0 ||
    counts.missing_preview_count > 0 ||
    counts.missing_apply_request_count > 0 ||
    counts.missing_confirmation_decision_count > 0 ||
    counts.missing_audit_lock_count > 0
  ) {
    return learningAcceptanceSnapshotStatuses.NEEDS_MORE_EVIDENCE;
  }

  return learningAcceptanceSnapshotStatuses.READY_FOR_INTERNAL_REVIEW;
};

const buildHandoffNotes = ({ status, counts }) => [
  "这是只读验收快照，不代表已应用，不会写入知识库、话术、规则或模型配置。",
  "本快照只聚合当前 tenant 可见 evidence packages，不创建、补全或修复缺失链路。",
  "不存在真实 AI 调用、真实训练、向量库写入、外部 Hooks 调用或平台发送。",
  `Current handoff status: ${status}; complete chains: ${counts.complete_learning_chain_count}/${counts.evidence_package_count}.`,
];

const assertNoEffectiveFields = (record) => {
  for (const fieldName of effectiveFieldNames) {
    if (Object.hasOwn(record, fieldName)) {
      throw new Error(`acceptance snapshot must not expose ${fieldName}.`);
    }
  }
};

export const readTenantLearningAcceptanceSnapshot = ({
  context,
  store,
  generatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAcceptanceSnapshotReadAccess({
    context,
    audit,
  });
  const evidenceReadModel = readTenantLearningEvidencePackages({
    context: authenticatedContext,
    store,
    generatedAt,
    audit,
  });
  const packages = evidenceReadModel.evidence_packages;
  const summaryCounts = buildSummaryCounts(packages);
  const snapshotStatus = buildSnapshotStatus({
    packages,
    counts: summaryCounts,
  });
  const snapshot = {
    acceptance_snapshot_id: `acceptance_snapshot_${authenticatedContext.tenant_id}`,
    tenant_id: authenticatedContext.tenant_id,
    snapshot_status: snapshotStatus,
    checklist_items: buildChecklistItems({
      packages,
      counts: summaryCounts,
    }),
    summary_counts: summaryCounts,
    risk_items: buildRiskItems({
      packages,
      counts: summaryCounts,
    }),
    handoff_notes: buildHandoffNotes({
      status: snapshotStatus,
      counts: summaryCounts,
    }),
    generated_at: generatedAt,
    read_model_only: true,
    effective_change_created: false,
    knowledge_updated: false,
    speech_samples_updated: false,
    rules_updated: false,
    merchant_config_updated: false,
    model_settings_updated: false,
    messages_written: false,
    platform_message_sent: false,
    real_model_network_called: false,
    real_training_started: false,
    vector_store_written: false,
    external_hooks_called: false,
  };

  assertNoEffectiveFields(snapshot);

  return snapshot;
};
