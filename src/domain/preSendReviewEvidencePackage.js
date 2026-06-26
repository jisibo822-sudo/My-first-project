import {
  customerDeliveryMethodEvidencePackageStatuses,
  readTenantCustomerDeliveryMethodEvidencePackages,
} from "./customerDeliveryMethodEvidencePackage.js";
import {
  preSendReviewConfirmationDecisions,
  preSendReviewConfirmationStatuses,
  readTenantPreSendReviewConfirmations,
} from "./preSendReviewConfirmation.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const preSendReviewEvidencePackageStatuses = Object.freeze({
  READY_FOR_INTERNAL_PRESEND_REVIEW:
    "ready_for_internal_presend_review",
  WAITING_FOR_PRESEND_CONFIRMATION:
    "waiting_for_presend_confirmation",
  BLOCKED_BY_PRESEND_RISK: "blocked_by_presend_risk",
  INCOMPLETE_PRESEND_EVIDENCE: "incomplete_presend_evidence",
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
  customer_delivery_task_created: false,
  customer_attachment_created: false,
  access_link_created: false,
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
          `pre-send review evidence package must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requirePackageReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_PRE_SEND_REVIEW_EVIDENCE_PACKAGES,
    action: "pre_send_review_evidence_packages.read",
    resourceType: "pre_send_review_evidence_packages",
    resourceId: "system_query",
    audit,
  });

  return authenticatedContext;
};

const createRiskItem = ({ riskKey, severity, detail, sourceStep }) => ({
  risk_key: riskKey,
  severity,
  detail,
  source_step: sourceStep,
});

const createPreflightCheck = ({ checkKey, checkStatus, detail }) => ({
  check_key: checkKey,
  check_status: checkStatus,
  detail,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const createEvidenceStep = ({
  stepKey,
  status,
  referenceId,
  actor,
  detail,
  ready,
}) => ({
  step_key: stepKey,
  status,
  reference_id: referenceId,
  actor,
  detail,
  ready,
  can_trigger_send: false,
  can_trigger_delivery: false,
  can_trigger_execution: false,
});

const selectPrimaryEvidencePackage = (evidencePackages) =>
  evidencePackages.find(
    (evidencePackage) =>
      evidencePackage.package_status ===
      customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW,
  ) ??
  evidencePackages[0] ??
  null;

const selectPrimaryConfirmation = ({ confirmations, evidencePackage }) =>
  confirmations.find(
    (confirmation) =>
      confirmation.customer_delivery_method_evidence_package_id ===
      evidencePackage?.customer_delivery_method_evidence_package_id,
  ) ??
  confirmations.find(
    (confirmation) =>
      confirmation.status ===
      preSendReviewConfirmationStatuses.CONFIRMED_FOR_FUTURE_PRESEND_REVIEW,
  ) ??
  confirmations[0] ??
  null;

const confirmationIsReady = (confirmation) =>
  confirmation?.decision ===
    preSendReviewConfirmationDecisions.CONFIRM_FOR_FUTURE_PRESEND_REVIEW &&
  confirmation?.status ===
    preSendReviewConfirmationStatuses.CONFIRMED_FOR_FUTURE_PRESEND_REVIEW;

const confirmationIsBlockedDecision = (confirmation) =>
  [
    preSendReviewConfirmationDecisions.RETURN_FOR_MISSING_EVIDENCE,
    preSendReviewConfirmationDecisions.BLOCK_PRESEND_REVIEW,
    preSendReviewConfirmationDecisions.CANCEL_PRESEND_REVIEW,
  ].includes(confirmation?.decision);

const buildMissingSteps = ({ evidencePackage, confirmation }) => {
  const missingSteps = [];

  if (!evidencePackage) {
    missingSteps.push("customer_delivery_method_evidence_package");
  }

  if (
    evidencePackage &&
    evidencePackage.package_status !==
      customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW
  ) {
    missingSteps.push("ready_customer_delivery_method_evidence_package");
  }

  if (evidencePackage) {
    for (const step of evidencePackage.missing_steps) {
      missingSteps.push(`source_package:${step}`);
    }
  }

  if (!confirmation) {
    missingSteps.push("pre_send_review_confirmation");
  }

  if (
    confirmation &&
    confirmation.source_evidence_package_visible !== true
  ) {
    missingSteps.push("visible_pre_send_confirmation_source_package");
  }

  if (confirmation && confirmation.lock_state?.locked !== true) {
    missingSteps.push("pre_send_review_lock");
  }

  return missingSteps;
};

const buildRiskItems = ({ evidencePackage, confirmation }) => {
  const risks = [];

  if (evidencePackage) {
    for (const risk of evidencePackage.risk_items) {
      risks.push(
        createRiskItem({
          riskKey: `source_package:${risk.risk_key}`,
          severity: risk.severity,
          detail: risk.detail,
          sourceStep: risk.source_step,
        }),
      );
    }

    for (const check of evidencePackage.pre_send_checks) {
      if (!["ready", "protected"].includes(check.check_status)) {
        risks.push(
          createRiskItem({
            riskKey: `source_pre_send_check:${check.check_key}`,
            severity: check.check_status === "blocked" ? "high" : "medium",
            detail: check.detail,
            sourceStep: "customer_delivery_method_evidence_package",
          }),
        );
      }
    }
  }

  if (confirmation) {
    if (confirmationIsBlockedDecision(confirmation)) {
      risks.push(
        createRiskItem({
          riskKey: `pre_send_confirmation:${confirmation.decision}`,
          severity:
            confirmation.decision ===
            preSendReviewConfirmationDecisions.RETURN_FOR_MISSING_EVIDENCE
              ? "medium"
              : "high",
          detail:
            "The pre-send review confirmation gate was returned, blocked, or cancelled.",
          sourceStep: "pre_send_review_confirmation",
        }),
      );
    }

    if (confirmation.risk_acknowledged !== true) {
      risks.push(
        createRiskItem({
          riskKey: "pre_send_confirmation_risk_not_acknowledged",
          severity: "high",
          detail:
            "The pre-send review confirmation is missing risk acknowledgement.",
          sourceStep: "pre_send_review_confirmation",
        }),
      );
    }

    if (confirmation.lock_state?.locked !== true) {
      risks.push(
        createRiskItem({
          riskKey: "pre_send_review_lock:missing",
          severity: "high",
          detail:
            "The pre-send review lock must exist before any future customer-facing phase can be considered.",
          sourceStep: "pre_send_review_confirmation",
        }),
      );
    }

    for (const reason of confirmation.blocking_reasons) {
      risks.push(
        createRiskItem({
          riskKey: reason.reason_key,
          severity: reason.severity,
          detail: reason.detail,
          sourceStep: reason.source_step,
        }),
      );
    }
  }

  return risks;
};

const buildEvidenceSteps = ({ evidencePackage, confirmation }) => [
  createEvidenceStep({
    stepKey: "customer_delivery_method_evidence_package",
    status: evidencePackage?.package_status ?? "missing",
    referenceId:
      evidencePackage?.customer_delivery_method_evidence_package_id ?? "",
    actor: "system_read_model",
    detail:
      evidencePackage?.boundary_label ??
      "No customer delivery method evidence package is visible for this tenant.",
    ready:
      evidencePackage?.package_status ===
      customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW,
  }),
  createEvidenceStep({
    stepKey: "pre_send_review_confirmation",
    status: confirmation?.status ?? "missing",
    referenceId: confirmation?.pre_send_review_confirmation_id ?? "",
    actor: confirmation?.reviewer_user_id ?? "",
    detail:
      confirmation?.reason ??
      "No pre-send review confirmation gate has been recorded.",
    ready: confirmationIsReady(confirmation),
  }),
  createEvidenceStep({
    stepKey: "pre_send_review_risk_acknowledgement",
    status:
      confirmation?.risk_acknowledged === true ? "acknowledged" : "missing",
    referenceId: confirmation?.pre_send_review_confirmation_id ?? "",
    actor: confirmation?.reviewer_user_id ?? "",
    detail:
      "The pre-send confirmation must explicitly acknowledge risks before internal review can be ready.",
    ready: confirmation?.risk_acknowledged === true,
  }),
  createEvidenceStep({
    stepKey: "pre_send_review_lock",
    status: confirmation?.lock_state?.status ?? "missing",
    referenceId: confirmation?.pre_send_review_confirmation_id ?? "",
    actor: confirmation?.reviewer_user_id ?? "",
    detail:
      confirmation?.lock_state?.label ??
      "The pre-send review lock is missing.",
    ready: confirmation?.lock_state?.locked === true,
  }),
  createEvidenceStep({
    stepKey: "non_sendable_preflight_boundary",
    status: "protected",
    referenceId:
      confirmation?.pre_send_review_confirmation_id ??
      evidencePackage?.customer_delivery_method_evidence_package_id ??
      "",
    actor: "system_read_model",
    detail:
      "This evidence package is a read-only preflight view. It cannot send, deliver, execute, export, download, sync, queue, create files, or contact customers.",
    ready: true,
  }),
];

const statusForPackage = ({
  evidencePackage,
  confirmation,
  missingSteps,
  riskItems,
}) => {
  if (
    riskItems.some((risk) => risk.severity === "high") ||
    confirmationIsBlockedDecision(confirmation)
  ) {
    return preSendReviewEvidencePackageStatuses.BLOCKED_BY_PRESEND_RISK;
  }

  if (
    evidencePackage &&
    !confirmation &&
    evidencePackage.package_status ===
      customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW
  ) {
    return preSendReviewEvidencePackageStatuses
      .WAITING_FOR_PRESEND_CONFIRMATION;
  }

  if (missingSteps.length > 0) {
    return preSendReviewEvidencePackageStatuses.INCOMPLETE_PRESEND_EVIDENCE;
  }

  if (!confirmationIsReady(confirmation) || riskItems.length > 0) {
    return preSendReviewEvidencePackageStatuses.BLOCKED_BY_PRESEND_RISK;
  }

  return preSendReviewEvidencePackageStatuses
    .READY_FOR_INTERNAL_PRESEND_REVIEW;
};

const buildPreflightChecks = ({ packageStatus, missingSteps, riskItems }) => [
  createPreflightCheck({
    checkKey: "tenant_permission_scope",
    checkStatus: "ready",
    detail:
      "This read model was built only after tenant-scoped authentication and read-permission checks.",
  }),
  createPreflightCheck({
    checkKey: "customer_delivery_method_evidence_package",
    checkStatus: missingSteps.some((step) =>
      step.includes("customer_delivery_method_evidence_package"),
    )
      ? "missing"
      : "ready",
    detail:
      "The Phase 2.31 evidence package must remain visible; this preflight view does not create one.",
  }),
  createPreflightCheck({
    checkKey: "pre_send_review_confirmation_gate",
    checkStatus:
      packageStatus ===
      preSendReviewEvidencePackageStatuses.WAITING_FOR_PRESEND_CONFIRMATION
        ? "waiting"
        : missingSteps.includes("pre_send_review_confirmation")
          ? "missing"
          : "ready",
    detail:
      "The Phase 2.32 human confirmation gate must be visible and confirmed for future pre-send review.",
  }),
  createPreflightCheck({
    checkKey: "risk_and_lock_review",
    checkStatus:
      riskItems.some((risk) => risk.severity === "high")
        ? "blocked"
        : riskItems.length > 0
          ? "needs_review"
          : "ready",
    detail:
      "Return, block, cancel, unacknowledged risk, missing lock, and upstream risk states keep the chain non-sendable.",
  }),
  createPreflightCheck({
    checkKey: "non_sendable_boundary",
    checkStatus: "protected",
    detail:
      "Even a ready internal pre-send review package cannot send, deliver, execute, export, download, sync, queue, create files, or contact customers.",
  }),
];

const buildPackage = ({ context, evidencePackage, confirmation, createdAt }) => {
  const missingSteps = buildMissingSteps({ evidencePackage, confirmation });
  const riskItems = buildRiskItems({ evidencePackage, confirmation });
  const packageStatus = statusForPackage({
    evidencePackage,
    confirmation,
    missingSteps,
    riskItems,
  });
  const packageId = createScopedId(
    "pre_send_review_evidence_package",
    [
      context.tenant_id,
      confirmation?.pre_send_review_confirmation_id ??
        "missing_confirmation",
      evidencePackage?.customer_delivery_method_evidence_package_id ??
        "missing_method_evidence",
    ],
    [],
  );
  const record = {
    pre_send_review_evidence_package_id: packageId,
    tenant_id: context.tenant_id,
    pre_send_review_confirmation_id:
      confirmation?.pre_send_review_confirmation_id ?? "",
    customer_delivery_method_evidence_package_id:
      evidencePackage?.customer_delivery_method_evidence_package_id ?? "",
    package_status: packageStatus,
    evidence_steps: buildEvidenceSteps({ evidencePackage, confirmation }),
    missing_steps: missingSteps,
    risk_items: riskItems,
    pre_send_preflight_checks: buildPreflightChecks({
      packageStatus,
      missingSteps,
      riskItems,
    }),
    created_at: createdAt,
    read_model_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This pre-send review evidence package is a read-only non-sendable preflight view. It does not send, deliver, export, download, sync, queue, generate files, or write customer-facing artifacts.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantPreSendReviewEvidencePackages = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  packageCreatedAt = createdAt,
  overviewCreatedAt = packageCreatedAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requirePackageReadAccess({ context, audit });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const evidencePackages = readTenantCustomerDeliveryMethodEvidencePackages({
    context: authenticatedContext,
    store,
    createdAt: packageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).evidence_packages;
  const confirmations = readTenantPreSendReviewConfirmations({
    context: authenticatedContext,
    store,
    packageCreatedAt,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).confirmations;
  const evidencePackage = selectPrimaryEvidencePackage(evidencePackages);
  const confirmation = selectPrimaryConfirmation({
    confirmations,
    evidencePackage,
  });
  const preflightPackage = buildPackage({
    context: authenticatedContext,
    evidencePackage,
    confirmation,
    createdAt: normalizedCreatedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    evidence_packages: [preflightPackage],
    read_model_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};
