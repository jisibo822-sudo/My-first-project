import {
  customerSendAuthorizationSnapshotStatuses,
  readTenantCustomerSendAuthorizationSnapshots,
} from "./customerSendAuthorizationSnapshot.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const customerSendHandoffOverviewStatuses = Object.freeze({
  READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF:
    "ready_for_internal_customer_send_handoff",
  WAITING_FOR_CUSTOMER_SEND_SNAPSHOT: "waiting_for_customer_send_snapshot",
  BLOCKED_BY_CUSTOMER_SEND_RISK: "blocked_by_customer_send_risk",
  INCOMPLETE_CUSTOMER_SEND_HANDOFF: "incomplete_customer_send_handoff",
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
  "message_id",
  "job_id",
  "task_id",
  "queue_id",
  "platform_request_id",
  "download_url",
  "attachment_url",
]);

const sideEffectFlags = Object.freeze({
  real_file_created: false,
  disk_report_written: false,
  export_job_created: false,
  queue_record_created: false,
  worker_started: false,
  customer_delivery_task_created: false,
  customer_attachment_created: false,
  access_link_created: false,
  platform_write_performed: false,
  customer_message_sent: false,
  platform_sync_performed: false,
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
          `customer send handoff overview must not expose ${fieldName}.`,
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
    permission: permissions.READ_CUSTOMER_SEND_HANDOFF_OVERVIEWS,
    action: "customer_send_handoff_overviews.read",
    resourceType: "customer_send_handoff_overviews",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const statusFromSnapshot = (snapshot) => {
  if (!snapshot) {
    return customerSendHandoffOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_SNAPSHOT;
  }

  if (
    snapshot.snapshot_status ===
    customerSendAuthorizationSnapshotStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_REVIEW
  ) {
    return customerSendHandoffOverviewStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF;
  }

  if (
    snapshot.snapshot_status ===
    customerSendAuthorizationSnapshotStatuses
      .WAITING_FOR_CUSTOMER_SEND_AUTHORIZATION
  ) {
    return customerSendHandoffOverviewStatuses
      .WAITING_FOR_CUSTOMER_SEND_SNAPSHOT;
  }

  if (
    snapshot.snapshot_status ===
    customerSendAuthorizationSnapshotStatuses
      .BLOCKED_BY_CUSTOMER_SEND_RISK
  ) {
    return customerSendHandoffOverviewStatuses.BLOCKED_BY_CUSTOMER_SEND_RISK;
  }

  return customerSendHandoffOverviewStatuses.INCOMPLETE_CUSTOMER_SEND_HANDOFF;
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
  sectionKey,
  title,
  sectionStatus,
  summary,
  items = [],
}) => ({
  section_key: sectionKey,
  title,
  section_status: sectionStatus,
  summary,
  items,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const toEvidenceItem = (step) => ({
  item_key: step.step_key,
  status: step.status,
  reference_id: step.reference_id,
  actor: step.actor,
  detail: step.detail,
  ready: step.ready,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const toMissingItem = (step) => ({
  item_key: step,
  status: "missing",
  detail:
    "This handoff overview reports missing customer-send evidence only and does not create replacement records.",
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const toRiskItem = (risk) => ({
  item_key: risk.risk_key,
  status: risk.severity,
  source_step: risk.source_step,
  detail: risk.detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const toFinalCheckItem = (check) => ({
  item_key: check.check_key,
  status: check.check_status,
  detail: check.detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const buildHandoffSections = ({ snapshot, overviewStatus }) => {
  if (!snapshot) {
    return [
      createSection({
        sectionKey: "customer_send_authorization_snapshot",
        title: "Customer send authorization snapshot",
        sectionStatus: "waiting",
        summary:
          "No Phase 2.36 final read-only customer-send authorization snapshot is visible for this tenant.",
      }),
    ];
  }

  const highRiskCount = snapshot.risk_items.filter(
    (risk) => risk.severity === "high",
  ).length;
  const nonReadyCheckCount = snapshot.final_send_checks.filter(
    (check) => !["ready", "protected"].includes(check.check_status),
  ).length;

  return [
    createSection({
      sectionKey: "overview_status",
      title: "Overview status",
      sectionStatus: sectionStatusFor({
        ready:
          overviewStatus ===
          customerSendHandoffOverviewStatuses
            .READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF,
        missing: false,
        blocked:
          overviewStatus ===
          customerSendHandoffOverviewStatuses.BLOCKED_BY_CUSTOMER_SEND_RISK,
        waiting:
          overviewStatus ===
          customerSendHandoffOverviewStatuses
            .WAITING_FOR_CUSTOMER_SEND_SNAPSHOT,
      }),
      summary: `Customer-send snapshot status is ${snapshot.snapshot_status}; handoff overview status is ${overviewStatus}.`,
      items: [
        {
          item_key: "customer_send_authorization_snapshot_id",
          status: snapshot.snapshot_status,
          reference_id: snapshot.customer_send_authorization_snapshot_id,
          detail:
            "Source snapshot is read-only and remains non-sendable in this handoff overview.",
          can_trigger_send: false,
          can_trigger_delivery: false,
          can_trigger_execution: false,
        },
      ],
    }),
    createSection({
      sectionKey: "send_evidence",
      title: "Send evidence",
      sectionStatus: sectionStatusFor({
        ready: snapshot.missing_steps.length === 0,
        missing: snapshot.missing_steps.length > 0,
        blocked: false,
      }),
      summary: `${snapshot.evidence_steps.length} customer-send authorization evidence steps are available for internal handoff.`,
      items: snapshot.evidence_steps.map(toEvidenceItem),
    }),
    createSection({
      sectionKey: "missing_evidence",
      title: "Missing evidence",
      sectionStatus: sectionStatusFor({
        ready: snapshot.missing_steps.length === 0,
        missing: snapshot.missing_steps.length > 0,
        blocked: false,
      }),
      summary:
        snapshot.missing_steps.length === 0
          ? "No missing customer-send evidence is reported."
          : `${snapshot.missing_steps.length} missing customer-send evidence steps require internal follow-up.`,
      items:
        snapshot.missing_steps.length === 0
          ? [
              {
                item_key: "no_missing_steps",
                status: "ready",
                detail:
                  "No missing evidence is reported; this still does not unlock customer sending.",
                can_trigger_send: false,
                can_trigger_delivery: false,
                can_trigger_execution: false,
              },
            ]
          : snapshot.missing_steps.map(toMissingItem),
    }),
    createSection({
      sectionKey: "risk_summary",
      title: "Risk summary",
      sectionStatus: sectionStatusFor({
        ready: snapshot.risk_items.length === 0,
        missing: false,
        blocked: highRiskCount > 0,
      }),
      summary:
        snapshot.risk_items.length === 0
          ? "No customer-send risk item is reported; sending remains unavailable."
          : `${snapshot.risk_items.length} customer-send risk items are visible, including ${highRiskCount} high risk items.`,
      items:
        snapshot.risk_items.length === 0
          ? [
              {
                item_key: "no_customer_send_risk_items",
                status: "ready",
                detail:
                  "No risk item is reported by the snapshot; this overview still cannot send, deliver, or execute.",
                can_trigger_send: false,
                can_trigger_delivery: false,
                can_trigger_execution: false,
              },
            ]
          : snapshot.risk_items.map(toRiskItem),
    }),
    createSection({
      sectionKey: "final_send_readiness",
      title: "Final send readiness",
      sectionStatus: sectionStatusFor({
        ready: nonReadyCheckCount === 0,
        missing: false,
        blocked: snapshot.final_send_checks.some(
          (check) => check.check_status === "blocked",
        ),
        waiting: snapshot.final_send_checks.some(
          (check) => check.check_status === "waiting",
        ),
      }),
      summary: `${snapshot.final_send_checks.length} final send readiness checks are included; ${nonReadyCheckCount} need internal review.`,
      items: snapshot.final_send_checks.map(toFinalCheckItem),
    }),
    createSection({
      sectionKey: "non_send_boundary",
      title: "Non-send boundary",
      sectionStatus: "ready",
      summary:
        "This is a customer-send handoff overview and internal note view, not a customer message or platform send.",
      items: [
        {
          item_key: "sendable_now",
          status: "false",
          detail:
            "Even a ready overview cannot create messages, platform requests, jobs, queues, files, downloads, deliveries, or syncs.",
          can_trigger_send: false,
          can_trigger_delivery: false,
          can_trigger_execution: false,
        },
      ],
    }),
  ];
};

const buildInternalFollowupActions = ({ snapshot, overviewStatus }) => {
  const actions = [];

  if (!snapshot) {
    actions.push({
      action_key: "review_customer_send_snapshot_availability",
      action_status: "waiting",
      detail:
        "Review Phase 2.36 customer-send authorization snapshot availability before internal handoff.",
      source_step: "customer_send_authorization_snapshot",
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    });

    return actions;
  }

  if (
    overviewStatus !==
    customerSendHandoffOverviewStatuses.READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF
  ) {
    actions.push({
      action_key: `review_customer_send_snapshot_status_${snapshot.snapshot_status}`,
      action_status: "needs_manual_review",
      detail:
        "The Phase 2.36 customer-send authorization snapshot is not ready for internal handoff.",
      source_step: "customer_send_authorization_snapshot",
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    });
  }

  for (const step of snapshot.missing_steps) {
    actions.push({
      action_key: `inspect_missing_${step}`,
      action_status: "needs_manual_review",
      detail:
        "Inspect the missing source-chain step; this overview does not backfill records.",
      source_step: step,
      can_trigger_send: false,
      can_trigger_delivery: false,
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
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    });
  }

  for (const check of snapshot.final_send_checks) {
    if (!["ready", "protected"].includes(check.check_status)) {
      actions.push({
        action_key: `resolve_check_${check.check_key}`,
        action_status: check.check_status,
        detail: check.detail,
        source_step: check.check_key,
        can_trigger_send: false,
        can_trigger_delivery: false,
        can_trigger_execution: false,
      });
    }
  }

  actions.push({
    action_key: "preserve_non_send_boundary",
    action_status: "required",
    detail:
      "Do not treat this overview as approval to send, deliver, download, sync, queue, generate files, or contact customers.",
    source_step: "non_send_boundary",
    can_trigger_send: false,
    can_trigger_delivery: false,
    can_trigger_execution: false,
  });

  return actions;
};

const buildRiskSummary = ({ snapshot, overviewStatus }) => {
  const riskItems = snapshot?.risk_items ?? [];
  const highRiskCount = riskItems.filter((risk) => risk.severity === "high")
    .length;

  return {
    status:
      overviewStatus ===
      customerSendHandoffOverviewStatuses.BLOCKED_BY_CUSTOMER_SEND_RISK
        ? "blocked_by_risk"
        : "visible_for_review",
    risk_count: riskItems.length,
    high_risk_count: highRiskCount,
    missing_step_count: snapshot?.missing_steps.length ?? 0,
    items: riskItems.map((risk) => ({
      risk_key: risk.risk_key,
      severity: risk.severity,
      detail: risk.detail,
      source_step: risk.source_step,
    })),
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};

const buildFinalSendReadiness = ({ snapshot, overviewStatus }) => ({
  status:
    overviewStatus ===
    customerSendHandoffOverviewStatuses.READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF
      ? "ready_for_internal_review_only"
      : "not_ready_for_internal_review",
  source_snapshot_status: snapshot?.snapshot_status ?? "missing",
  check_count: snapshot?.final_send_checks.length ?? 0,
  non_ready_check_count:
    snapshot?.final_send_checks.filter(
      (check) => !["ready", "protected"].includes(check.check_status),
    ).length ?? 0,
  audit_lock_ready: snapshot?.audit_lock_summary.locked === true,
  send_lock_ready: snapshot?.send_lock_summary.locked === true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
  detail:
    "Final readiness is an internal handoff signal only; it cannot trigger sending, delivery, execution, downloads, queues, files, or platform sync.",
});

const buildMerchantVisibleSummary = ({ snapshot, overviewStatus }) => ({
  summary_text:
    overviewStatus ===
    customerSendHandoffOverviewStatuses.READY_FOR_INTERNAL_CUSTOMER_SEND_HANDOFF
      ? "Customer-send evidence is complete for internal handoff review. This overview is informational only and no customer message will be sent."
      : "Customer-send evidence still needs internal follow-up before handoff review. This overview is informational only and no customer message will be sent.",
  customer_send_authorization_snapshot_status:
    snapshot?.snapshot_status ?? "missing",
  overview_status: overviewStatus,
  evidence_step_count: snapshot?.evidence_steps.length ?? 0,
  missing_step_count: snapshot?.missing_steps.length ?? 0,
  risk_item_count: snapshot?.risk_items.length ?? 0,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const buildOverview = ({ context, snapshot, createdAt }) => {
  const overviewStatus = statusFromSnapshot(snapshot);
  const overviewId = createScopedId(
    "customer_send_handoff_overview",
    [
      context.tenant_id,
      snapshot?.customer_send_authorization_snapshot_id ??
        "missing_customer_send_snapshot",
      overviewStatus,
    ],
    [],
  );
  const record = {
    customer_send_handoff_overview_id: overviewId,
    tenant_id: context.tenant_id,
    customer_send_authorization_snapshot_id:
      snapshot?.customer_send_authorization_snapshot_id ?? "",
    overview_status: overviewStatus,
    merchant_visible_summary: buildMerchantVisibleSummary({
      snapshot,
      overviewStatus,
    }),
    handoff_sections: buildHandoffSections({ snapshot, overviewStatus }),
    internal_followup_actions: buildInternalFollowupActions({
      snapshot,
      overviewStatus,
    }),
    risk_summary: buildRiskSummary({ snapshot, overviewStatus }),
    final_send_readiness: buildFinalSendReadiness({
      snapshot,
      overviewStatus,
    }),
    created_at: createdAt,
    read_model_only: true,
    handoff_overview_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This customer send handoff overview is a read-only merchant summary and internal handoff note. It does not send messages, deliver files, create platform requests, create jobs or queues, download, sync, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerSendHandoffOverview = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  snapshotCreatedAt = createdAt,
  packageCreatedAt = snapshotCreatedAt,
  customerDeliveryPackageCreatedAt = packageCreatedAt,
  overviewCreatedAt = customerDeliveryPackageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireHandoffReadAccess({ context, audit });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const { snapshots } = readTenantCustomerSendAuthorizationSnapshots({
    context: authenticatedContext,
    store,
    createdAt: snapshotCreatedAt,
    packageCreatedAt,
    customerDeliveryPackageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  });
  const snapshot = snapshots[0] ?? null;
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
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_send_actions_available: true,
  };
};
