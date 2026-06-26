import {
  customerDeliveryMethodStatuses,
  readTenantCustomerDeliveryMethodConfirmations,
} from "./customerDeliveryMethodConfirmation.js";
import {
  readTenantReportExportHandoffConfirmations,
  reportExportHandoffConfirmationDecisions,
} from "./learningReportExportHandoffConfirmation.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const customerDeliveryMethodEvidencePackageStatuses = Object.freeze({
  READY_FOR_PRESEND_REVIEW: "ready_for_presend_review",
  WAITING_FOR_DELIVERY_METHOD: "waiting_for_delivery_method",
  BLOCKED_BY_RISK: "blocked_by_risk",
  INCOMPLETE_EVIDENCE: "incomplete_evidence",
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
          `customer delivery method evidence package must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const requireEvidencePackageReadAccess = ({ context, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_DELIVERY_METHOD_EVIDENCE_PACKAGES,
    action: "customer_delivery_method_evidence_packages.read",
    resourceType: "customer_delivery_method_evidence_packages",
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

const createPreSendCheck = ({ checkKey, checkStatus, detail }) => ({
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

const selectPrimaryMethodConfirmation = (confirmations) =>
  confirmations.find(
    (confirmation) =>
      confirmation.delivery_method_status ===
      customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW,
  ) ??
  confirmations[0] ??
  null;

const selectPrimaryHandoffConfirmation = ({
  handoffConfirmations,
  methodConfirmation,
}) =>
  handoffConfirmations.find(
    (confirmation) =>
      confirmation.export_handoff_confirmation_id ===
      methodConfirmation?.export_handoff_confirmation_id,
  ) ??
  handoffConfirmations.find(
    (confirmation) =>
      confirmation.confirmation_decision ===
      reportExportHandoffConfirmationDecisions
        .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW,
  ) ??
  handoffConfirmations[0] ??
  null;

const methodIsConfirmed = (methodConfirmation) =>
  methodConfirmation?.delivery_method_status ===
  customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW;

const handoffIsConfirmed = (handoffConfirmation) =>
  handoffConfirmation?.confirmation_decision ===
  reportExportHandoffConfirmationDecisions.CONFIRM_FOR_FUTURE_DELIVERY_REVIEW;

const buildMissingSteps = ({ methodConfirmation, handoffConfirmation }) => {
  const missingSteps = [];

  if (!handoffConfirmation) {
    missingSteps.push("export_handoff_confirmation");
  }

  if (!methodConfirmation) {
    missingSteps.push("customer_delivery_method_confirmation");
  }

  if (
    methodConfirmation &&
    methodConfirmation.source_handoff_confirmation_visible !== true
  ) {
    missingSteps.push("visible_handoff_confirmation_link");
  }

  if (
    methodConfirmation &&
    methodConfirmation.source_handoff_confirmation_summary
      ?.source_handoff_status !== "ready_for_internal_handoff_review"
  ) {
    missingSteps.push("ready_handoff_overview_chain");
  }

  if (methodConfirmation && methodConfirmation.delivery_lock?.locked !== true) {
    missingSteps.push("customer_delivery_method_delivery_lock");
  }

  if (
    methodConfirmation &&
    methodConfirmation.customer_contact_reviewed !== true
  ) {
    missingSteps.push("customer_contact_review");
  }

  if (
    methodConfirmation &&
    methodConfirmation.delivery_instructions_reviewed !== true
  ) {
    missingSteps.push("delivery_instructions_review");
  }

  return missingSteps;
};

const buildRiskItems = ({ methodConfirmation, handoffConfirmation }) => {
  const risks = [];

  if (
    handoffConfirmation &&
    !handoffIsConfirmed(handoffConfirmation)
  ) {
    risks.push(
      createRiskItem({
        riskKey: `handoff_confirmation:${handoffConfirmation.confirmation_decision}`,
        severity:
          handoffConfirmation.confirmation_decision ===
          reportExportHandoffConfirmationDecisions.RETURN_FOR_REVISION
            ? "medium"
            : "high",
        detail:
          "The handoff confirmation is returned, blocked, or cancelled, so customer pre-send review cannot be ready.",
        sourceStep: "export_handoff_confirmation",
      }),
    );
  }

  if (
    handoffConfirmation &&
    handoffConfirmation.risk_acknowledged !== true
  ) {
    risks.push(
      createRiskItem({
        riskKey: "handoff_risk_not_acknowledged",
        severity: "high",
        detail:
          "The source handoff confirmation is missing risk acknowledgement.",
        sourceStep: "export_handoff_confirmation",
      }),
    );
  }

  if (
    handoffConfirmation &&
    handoffConfirmation.delivery_lock?.locked !== true
  ) {
    risks.push(
      createRiskItem({
        riskKey: "handoff_delivery_lock:missing",
        severity: "high",
        detail:
          "The source handoff confirmation must keep a delivery lock for future real delivery recheck.",
        sourceStep: "export_handoff_confirmation",
      }),
    );
  }

  if (methodConfirmation) {
    if (
      [
        customerDeliveryMethodStatuses.BLOCKED_BEFORE_CUSTOMER_DELIVERY,
        customerDeliveryMethodStatuses.CANCELLED_BEFORE_CUSTOMER_DELIVERY,
      ].includes(methodConfirmation.delivery_method_status)
    ) {
      risks.push(
        createRiskItem({
          riskKey: `customer_delivery_method:${methodConfirmation.delivery_method_status}`,
          severity: "high",
          detail:
            "The customer delivery method placeholder is blocked or cancelled before customer delivery.",
          sourceStep: "customer_delivery_method_confirmation",
        }),
      );
    }

    if (
      methodConfirmation.delivery_method_status ===
      customerDeliveryMethodStatuses.WAITING_FOR_CUSTOMER_METHOD_REVIEW
    ) {
      risks.push(
        createRiskItem({
          riskKey: "customer_delivery_method:waiting",
          severity: "medium",
          detail:
            "The customer delivery method is still waiting for manual review.",
          sourceStep: "customer_delivery_method_confirmation",
        }),
      );
    }

    for (const reason of methodConfirmation.waiting_or_blocking_reasons) {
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

const buildEvidenceSteps = ({ methodConfirmation, handoffConfirmation }) => [
  createEvidenceStep({
    stepKey: "export_handoff_confirmation",
    status: handoffConfirmation?.confirmation_decision ?? "missing",
    referenceId: handoffConfirmation?.export_handoff_confirmation_id ?? "",
    actor: handoffConfirmation?.confirmed_by ?? "",
    detail:
      handoffConfirmation?.confirmation_reason ??
      "No source handoff confirmation is visible for this tenant.",
    ready: handoffIsConfirmed(handoffConfirmation),
  }),
  createEvidenceStep({
    stepKey: "handoff_delivery_lock",
    status: handoffConfirmation?.delivery_lock?.status ?? "missing",
    referenceId: handoffConfirmation?.export_handoff_confirmation_id ?? "",
    actor: handoffConfirmation?.confirmed_by ?? "",
    detail:
      handoffConfirmation?.delivery_lock?.label ??
      "The source handoff delivery lock is missing.",
    ready: handoffConfirmation?.delivery_lock?.locked === true,
  }),
  createEvidenceStep({
    stepKey: "customer_delivery_method_confirmation",
    status: methodConfirmation?.delivery_method_status ?? "missing",
    referenceId:
      methodConfirmation?.customer_delivery_method_confirmation_id ?? "",
    actor: methodConfirmation?.confirmed_by ?? "",
    detail:
      methodConfirmation?.confirmation_reason ??
      "No customer delivery method placeholder has been recorded.",
    ready: methodIsConfirmed(methodConfirmation),
  }),
  createEvidenceStep({
    stepKey: "customer_contact_and_instructions_review",
    status:
      methodConfirmation?.customer_contact_reviewed === true &&
      methodConfirmation?.delivery_instructions_reviewed === true
        ? "ready"
        : "missing",
    referenceId:
      methodConfirmation?.customer_delivery_method_confirmation_id ?? "",
    actor: methodConfirmation?.confirmed_by ?? "",
    detail:
      "Customer contact and delivery instructions must both be manually reviewed before any future real customer delivery phase.",
    ready:
      methodConfirmation?.customer_contact_reviewed === true &&
      methodConfirmation?.delivery_instructions_reviewed === true,
  }),
  createEvidenceStep({
    stepKey: "non_sendable_boundary",
    status: "protected",
    referenceId:
      methodConfirmation?.customer_delivery_method_confirmation_id ??
      handoffConfirmation?.export_handoff_confirmation_id ??
      "",
    actor: "system_read_model",
    detail:
      "This evidence package is read-only and cannot generate files, create links, start tasks, sync platforms, or contact customers.",
    ready: true,
  }),
];

const statusForReady = ({
  methodConfirmation,
  handoffConfirmation,
  missingSteps,
  riskItems,
}) => {
  const highRisk = riskItems.some((risk) => risk.severity === "high");

  if (highRisk) {
    return customerDeliveryMethodEvidencePackageStatuses.BLOCKED_BY_RISK;
  }

  if (!methodConfirmation && handoffConfirmation) {
    return customerDeliveryMethodEvidencePackageStatuses
      .WAITING_FOR_DELIVERY_METHOD;
  }

  if (missingSteps.length > 0) {
    return customerDeliveryMethodEvidencePackageStatuses.INCOMPLETE_EVIDENCE;
  }

  if (!methodIsConfirmed(methodConfirmation) || riskItems.length > 0) {
    return customerDeliveryMethodEvidencePackageStatuses.BLOCKED_BY_RISK;
  }

  return customerDeliveryMethodEvidencePackageStatuses.READY_FOR_PRESEND_REVIEW;
};

const buildPreSendChecks = ({ packageStatus, missingSteps, riskItems }) => [
  createPreSendCheck({
    checkKey: "tenant_permission_scope",
    checkStatus: "ready",
    detail:
      "The package was built only after tenant-scoped authentication and read-permission checks.",
  }),
  createPreSendCheck({
    checkKey: "delivery_method_confirmation",
    checkStatus:
      packageStatus ===
      customerDeliveryMethodEvidencePackageStatuses
        .WAITING_FOR_DELIVERY_METHOD
        ? "missing"
        : "ready",
    detail:
      "A customer delivery method placeholder must be visible; this check does not create one.",
  }),
  createPreSendCheck({
    checkKey: "upstream_delivery_chain",
    checkStatus: missingSteps.length > 0 ? "needs_review" : "ready",
    detail:
      "The handoff overview, handoff confirmation, contact review, instruction review, and delivery locks must remain visible.",
  }),
  createPreSendCheck({
    checkKey: "risk_review",
    checkStatus:
      riskItems.some((risk) => risk.severity === "high")
        ? "blocked"
        : riskItems.length > 0
          ? "needs_review"
          : "ready",
    detail:
      "Returned, blocked, cancelled, unacknowledged-risk, and missing-lock states must block customer-facing action.",
  }),
  createPreSendCheck({
    checkKey: "non_sendable_boundary",
    checkStatus: "protected",
    detail:
      "Even a ready package is only a pre-send review view. It cannot send, deliver, execute, export, download, sync, queue, or write files.",
  }),
];

const buildPackage = ({
  context,
  methodConfirmation,
  handoffConfirmation,
  createdAt,
}) => {
  const missingSteps = buildMissingSteps({
    methodConfirmation,
    handoffConfirmation,
  });
  const riskItems = buildRiskItems({ methodConfirmation, handoffConfirmation });
  const packageStatus = statusForReady({
    methodConfirmation,
    handoffConfirmation,
    missingSteps,
    riskItems,
  });
  const packageId = createScopedId(
    "customer_delivery_method_evidence_package",
    [
      context.tenant_id,
      methodConfirmation?.customer_delivery_method_confirmation_id ??
        "missing_method",
      handoffConfirmation?.export_handoff_confirmation_id ??
        "missing_handoff",
    ],
    [],
  );
  const record = {
    customer_delivery_method_evidence_package_id: packageId,
    tenant_id: context.tenant_id,
    customer_delivery_method_confirmation_id:
      methodConfirmation?.customer_delivery_method_confirmation_id ?? "",
    export_handoff_confirmation_id:
      handoffConfirmation?.export_handoff_confirmation_id ?? "",
    package_status: packageStatus,
    evidence_steps: buildEvidenceSteps({
      methodConfirmation,
      handoffConfirmation,
    }),
    missing_steps: missingSteps,
    risk_items: riskItems,
    pre_send_checks: buildPreSendChecks({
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
      "This customer delivery method evidence package is a read-only pre-send review view. It does not send, deliver, export, download, sync, queue, generate files, or write customer-facing artifacts.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(record);

  return record;
};

export const readTenantCustomerDeliveryMethodEvidencePackages = ({
  context,
  store,
  createdAt = new Date().toISOString(),
  overviewCreatedAt = createdAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireEvidencePackageReadAccess({
    context,
    audit,
  });
  const normalizedCreatedAt = requireString(createdAt, "createdAt");
  const methodRows = readTenantCustomerDeliveryMethodConfirmations({
    context: authenticatedContext,
    store,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).confirmations;
  const handoffRows = readTenantReportExportHandoffConfirmations({
    context: authenticatedContext,
    store,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).confirmations;
  const methodConfirmation = selectPrimaryMethodConfirmation(methodRows);
  const handoffConfirmation = selectPrimaryHandoffConfirmation({
    handoffConfirmations: handoffRows,
    methodConfirmation,
  });
  const evidencePackage = buildPackage({
    context: authenticatedContext,
    methodConfirmation,
    handoffConfirmation,
    createdAt: normalizedCreatedAt,
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    evidence_packages: [evidencePackage],
    read_model_only: true,
    sendable_now: false,
    deliverable_now: false,
    executable_now: false,
  };
};
