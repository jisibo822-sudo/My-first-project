import {
  readTenantReportExportAuthorizationEvidenceSnapshot,
  reportExportAuthorizationEvidenceSnapshotStatuses,
} from "./learningReportExportAuthorizationEvidenceSnapshot.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const reportExportHandoffOverviewStatuses = Object.freeze({
  READY_FOR_INTERNAL_HANDOFF_REVIEW: "ready_for_internal_handoff_review",
  WAITING_FOR_FINAL_SNAPSHOT: "waiting_for_final_snapshot",
  BLOCKED_BY_RISK: "blocked_by_risk",
  INCOMPLETE_HANDOFF_EVIDENCE: "incomplete_handoff_evidence",
});

const forbiddenOutputFieldNames = Object.freeze([
  "generated_at",
  "exported_at",
  "downloaded_at",
  "sent_at",
  "delivered_at",
  "synced_at",
  "live_at",
  "applied_at",
  "queued_at",
  "started_at",
  "completed_at",
]);

const sideEffectFlags = Object.freeze({
  real_file_created: false,
  disk_report_written: false,
  export_job_created: false,
  queue_record_created: false,
  worker_started: false,
  platform_write_performed: false,
  knowledge_updated: false,
  speech_samples_updated: false,
  rules_updated: false,
  merchant_config_updated: false,
  model_settings_updated: false,
  messages_written: false,
  real_model_network_called: false,
  real_training_started: false,
  vector_store_written: false,
  external_hooks_called: false,
});

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `report export handoff overview must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireHandoffReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_REPORT_EXPORT_HANDOFF_OVERVIEWS,
    action: "report_export_handoff_overviews.read",
    resourceType: "report_export_handoff_overviews",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const statusFromSnapshot = (snapshot) => {
  if (!snapshot) {
    return reportExportHandoffOverviewStatuses.WAITING_FOR_FINAL_SNAPSHOT;
  }

  if (
    snapshot.snapshot_status ===
    reportExportAuthorizationEvidenceSnapshotStatuses
      .READY_FOR_INTERNAL_FINAL_REVIEW
  ) {
    return reportExportHandoffOverviewStatuses
      .READY_FOR_INTERNAL_HANDOFF_REVIEW;
  }

  if (
    snapshot.snapshot_status ===
    reportExportAuthorizationEvidenceSnapshotStatuses.BLOCKED_BY_RISK
  ) {
    return reportExportHandoffOverviewStatuses.BLOCKED_BY_RISK;
  }

  if (
    snapshot.snapshot_status ===
    reportExportAuthorizationEvidenceSnapshotStatuses.WAITING_FOR_AUTHORIZATION
  ) {
    return reportExportHandoffOverviewStatuses.WAITING_FOR_FINAL_SNAPSHOT;
  }

  return reportExportHandoffOverviewStatuses.INCOMPLETE_HANDOFF_EVIDENCE;
};

const sectionStatusFor = ({ ready, missing, blocked, waiting = false }) => {
  if (blocked) {
    return "blocked";
  }

  if (missing) {
    return "missing";
  }

  if (waiting) {
    return "waiting";
  }

  return ready ? "ready" : "needs_review";
};

const createSection = ({
  section_key,
  title,
  section_status,
  summary,
  items = [],
}) => ({
  section_key,
  title,
  section_status,
  summary,
  items,
  can_trigger_execution: false,
});

const toStepItem = (step) => ({
  item_key: step.step_key,
  status: step.status,
  reference_id: step.reference_id,
  actor: step.actor,
  detail: step.reason,
  risk_acknowledged: step.risk_acknowledged,
  execution_lock_status: step.execution_lock?.status ?? "none",
  can_trigger_execution: false,
});

const toMissingStepItem = (step) => ({
  item_key: step,
  status: "missing",
  detail:
    "This handoff overview only reports the missing evidence step and does not create replacement records.",
  can_trigger_execution: false,
});

const toRiskItem = (risk) => ({
  item_key: risk.risk_key,
  status: risk.severity,
  source_step: risk.source_step,
  detail: risk.detail,
  can_trigger_execution: false,
});

const toFinalCheckItem = (check) => ({
  item_key: check.check_key,
  status: check.check_status,
  detail: check.detail,
  can_trigger_execution: false,
});

const buildHandoffSections = ({ snapshot, handoffStatus }) => {
  if (!snapshot) {
    return [
      createSection({
        section_key: "final_snapshot",
        title: "Final authorization snapshot",
        section_status: "waiting",
        summary:
          "No final read-only authorization snapshot is available for this tenant handoff overview.",
      }),
    ];
  }

  const highRiskCount = snapshot.risk_items.filter(
    (risk) => risk.severity === "high",
  ).length;
  const incompleteCheckCount = snapshot.final_readiness_checks.filter(
    (check) => check.check_status !== "ready",
  ).length;

  return [
    createSection({
      section_key: "snapshot_summary",
      title: "Snapshot summary",
      section_status: sectionStatusFor({
        ready:
          handoffStatus ===
          reportExportHandoffOverviewStatuses
            .READY_FOR_INTERNAL_HANDOFF_REVIEW,
        missing: false,
        blocked:
          handoffStatus === reportExportHandoffOverviewStatuses.BLOCKED_BY_RISK,
        waiting:
          handoffStatus ===
          reportExportHandoffOverviewStatuses.WAITING_FOR_FINAL_SNAPSHOT,
      }),
      summary: `Final snapshot status is ${snapshot.snapshot_status}; handoff status is ${handoffStatus}.`,
      items: [
        {
          item_key: "export_authorization_evidence_snapshot_id",
          status: snapshot.snapshot_status,
          reference_id: snapshot.export_authorization_evidence_snapshot_id,
          detail:
            "Source snapshot is read-only and remains non-executable in this overview.",
          can_trigger_execution: false,
        },
      ],
    }),
    createSection({
      section_key: "evidence_steps",
      title: "Evidence steps",
      section_status: sectionStatusFor({
        ready: snapshot.missing_steps.length === 0,
        missing: snapshot.missing_steps.length > 0,
        blocked: false,
      }),
      summary: `${snapshot.evidence_steps.length} final snapshot evidence steps are shown for internal handoff review.`,
      items: snapshot.evidence_steps.map(toStepItem),
    }),
    createSection({
      section_key: "missing_steps",
      title: "Missing steps",
      section_status: sectionStatusFor({
        ready: snapshot.missing_steps.length === 0,
        missing: snapshot.missing_steps.length > 0,
        blocked: false,
      }),
      summary:
        snapshot.missing_steps.length === 0
          ? "No missing final snapshot steps are reported."
          : `${snapshot.missing_steps.length} missing final snapshot steps require manual follow-up.`,
      items:
        snapshot.missing_steps.length === 0
          ? [
              {
                item_key: "no_missing_steps",
                status: "ready",
                detail: "No missing final snapshot step is reported.",
                can_trigger_execution: false,
              },
            ]
          : snapshot.missing_steps.map(toMissingStepItem),
    }),
    createSection({
      section_key: "risk_items",
      title: "Risk summary",
      section_status: sectionStatusFor({
        ready: snapshot.risk_items.length === 0,
        missing: false,
        blocked: highRiskCount > 0,
      }),
      summary:
        snapshot.risk_items.length === 0
          ? "No risk item is reported by the final snapshot; execution remains unavailable."
          : `${snapshot.risk_items.length} risk items are visible, including ${highRiskCount} high risk items.`,
      items:
        snapshot.risk_items.length === 0
          ? [
              {
                item_key: "no_snapshot_risk_items",
                status: "ready",
                detail:
                  "No final snapshot risk item is reported; this overview still cannot execute export actions.",
                can_trigger_execution: false,
              },
            ]
          : snapshot.risk_items.map(toRiskItem),
    }),
    createSection({
      section_key: "final_readiness_checks",
      title: "Final readiness checks",
      section_status: sectionStatusFor({
        ready: incompleteCheckCount === 0,
        missing: false,
        blocked: snapshot.final_readiness_checks.some(
          (check) => check.check_status === "blocked",
        ),
        waiting: snapshot.final_readiness_checks.some(
          (check) => check.check_status === "waiting",
        ),
      }),
      summary: `${snapshot.final_readiness_checks.length} final readiness checks are included; ${incompleteCheckCount} need manual review.`,
      items: snapshot.final_readiness_checks.map(toFinalCheckItem),
    }),
    createSection({
      section_key: "non_execution_boundary",
      title: "Non-execution boundary",
      section_status: "ready",
      summary:
        "This is a handoff overview and internal note view, not a report file or customer-facing send action.",
      items: [
        {
          item_key: "executable_now",
          status: "false",
          detail:
            "Even a ready handoff overview cannot create jobs, files, paths, downloads, platform sends, syncs, or applied learning.",
          can_trigger_execution: false,
        },
      ],
    }),
  ];
};

const buildInternalActionsRequired = ({ snapshot, handoffStatus }) => {
  const actions = [];

  if (!snapshot) {
    actions.push({
      action_key: "review_final_snapshot_availability",
      action_status: "waiting",
      detail:
        "Create or review the final read-only authorization snapshot in a future phase before handoff review.",
      source_step: "final_snapshot",
      can_trigger_execution: false,
    });

    return actions;
  }

  if (
    handoffStatus !==
    reportExportHandoffOverviewStatuses.READY_FOR_INTERNAL_HANDOFF_REVIEW
  ) {
    actions.push({
      action_key: `review_final_snapshot_status_${snapshot.snapshot_status}`,
      action_status: "needs_manual_review",
      detail:
        "The final authorization snapshot is not ready for internal handoff review.",
      source_step: "final_snapshot",
      can_trigger_execution: false,
    });
  }

  for (const step of snapshot.missing_steps) {
    actions.push({
      action_key: `inspect_missing_${step}`,
      action_status: "needs_manual_review",
      detail:
        "Inspect the missing step in the source authorization chain; this overview does not backfill records.",
      source_step: step,
      can_trigger_execution: false,
    });
  }

  for (const risk of snapshot.risk_items) {
    actions.push({
      action_key: `review_risk_${risk.risk_key}`,
      action_status:
        risk.severity === "high" ? "blocked_by_risk" : "needs_manual_review",
      detail: risk.detail,
      source_step: risk.source_step,
      can_trigger_execution: false,
    });
  }

  for (const check of snapshot.final_readiness_checks) {
    if (check.check_status !== "ready") {
      actions.push({
        action_key: `resolve_check_${check.check_key}`,
        action_status: check.check_status,
        detail: check.detail,
        source_step: check.check_key,
        can_trigger_execution: false,
      });
    }
  }

  actions.push({
    action_key: "preserve_non_execution_boundary",
    action_status: "required",
    detail:
      "Do not treat this handoff overview as a generated report, download, customer send, platform sync, queue, worker, or learning application.",
    source_step: "non_execution_boundary",
    can_trigger_execution: false,
  });

  return actions;
};

const buildRiskSummary = ({ snapshot, handoffStatus }) => {
  const riskItems = snapshot?.risk_items ?? [];
  const highRiskCount = riskItems.filter((risk) => risk.severity === "high")
    .length;

  return {
    status:
      handoffStatus === reportExportHandoffOverviewStatuses.BLOCKED_BY_RISK
        ? "blocked_by_risk"
        : "visible_for_review",
    risk_count: riskItems.length,
    high_risk_count: highRiskCount,
    items: riskItems.map((risk) => ({
      risk_key: risk.risk_key,
      severity: risk.severity,
      detail: risk.detail,
      source_step: risk.source_step,
    })),
    executable_now: false,
  };
};

const buildOperatorNotes = ({ handoffStatus }) => [
  {
    note_key: "handoff_scope",
    detail:
      "Use this overview for merchant-facing summary and internal handoff notes only.",
    can_trigger_execution: false,
  },
  {
    note_key: "handoff_status",
    detail: `Current handoff status is ${handoffStatus}; no real delivery action is available.`,
    can_trigger_execution: false,
  },
  {
    note_key: "non_execution_notice",
    detail:
      "This is not an exported report file, not a background task, and not a customer send.",
    can_trigger_execution: false,
  },
];

const buildMerchantVisibleSummary = ({ snapshot, handoffStatus }) => ({
  summary_text:
    handoffStatus ===
    reportExportHandoffOverviewStatuses.READY_FOR_INTERNAL_HANDOFF_REVIEW
      ? "The final authorization evidence is ready for internal handoff review. This overview is informational only and is not a generated delivery file."
      : "The final authorization evidence still needs internal review before handoff. This overview is informational only and does not send anything to customers.",
  snapshot_status: snapshot?.snapshot_status ?? "missing",
  handoff_status: handoffStatus,
  evidence_step_count: snapshot?.evidence_steps.length ?? 0,
  missing_step_count: snapshot?.missing_steps.length ?? 0,
  risk_item_count: snapshot?.risk_items.length ?? 0,
  executable_now: false,
});

const buildOverview = ({ context, snapshot, createdAt }) => {
  const handoffStatus = statusFromSnapshot(snapshot);
  const overviewId = createScopedId(
    "export_handoff_overview",
    [
      context.tenant_id,
      snapshot?.export_authorization_evidence_snapshot_id ??
        "missing_final_snapshot",
      handoffStatus,
    ],
    [],
  );
  const record = {
    export_handoff_overview_id: overviewId,
    tenant_id: context.tenant_id,
    export_authorization_evidence_snapshot_id:
      snapshot?.export_authorization_evidence_snapshot_id ?? "",
    handoff_status: handoffStatus,
    handoff_sections: buildHandoffSections({ snapshot, handoffStatus }),
    operator_notes: buildOperatorNotes({ handoffStatus }),
    merchant_visible_summary: buildMerchantVisibleSummary({
      snapshot,
      handoffStatus,
    }),
    internal_actions_required: buildInternalActionsRequired({
      snapshot,
      handoffStatus,
    }),
    risk_summary: buildRiskSummary({ snapshot, handoffStatus }),
    created_at: createdAt,
    read_model_only: true,
    handoff_overview_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    boundary_label:
      "This is a final acceptance snapshot handoff overview and internal handoff note view. It is not a generated delivery file and will not be sent to customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantReportExportHandoffOverview = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireHandoffReadAccess({ context, audit });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const { snapshot } = readTenantReportExportAuthorizationEvidenceSnapshot({
    context: authenticatedContext,
    store,
    createdAt: normalizedCreatedAt,
    audit,
    redactionTextSamples,
  });
  const overview = buildOverview({
    context: authenticatedContext,
    snapshot,
    createdAt: normalizedCreatedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    overview,
    read_model_only: true,
    handoff_overview_only: true,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
  };
};
