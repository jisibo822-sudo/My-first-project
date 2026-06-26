import {
  readTenantReportExportHandoffConfirmations,
  reportExportHandoffConfirmationDecisions,
} from "./learningReportExportHandoffConfirmation.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";

export const customerDeliveryMethodStatuses = Object.freeze({
  METHOD_CONFIRMED_FOR_FUTURE_REVIEW:
    "method_confirmed_for_future_review",
  WAITING_FOR_CUSTOMER_METHOD_REVIEW:
    "waiting_for_customer_method_review",
  BLOCKED_BEFORE_CUSTOMER_DELIVERY: "blocked_before_customer_delivery",
  CANCELLED_BEFORE_CUSTOMER_DELIVERY: "cancelled_before_customer_delivery",
});

export const customerDeliveryMethodTypes = Object.freeze({
  MANUAL_REVIEW_REQUIRED: "manual_review_required",
  OFFLINE_CUSTOMER_CONTACT: "offline_customer_contact",
  PLATFORM_DELIVERY_LATER: "platform_delivery_later",
});

const writableMethodStatuses = Object.freeze(
  Object.values(customerDeliveryMethodStatuses),
);
const writableMethodTypes = Object.freeze(
  Object.values(customerDeliveryMethodTypes),
);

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

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const sortByCreatedAtDesc = (left, right) =>
  right.created_at.localeCompare(left.created_at);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const requireMethodStatus = (status) => {
  const normalizedStatus = requireString(status, "deliveryMethodStatus");

  if (!writableMethodStatuses.includes(normalizedStatus)) {
    throw new Error("customer delivery method status is not supported.");
  }

  return normalizedStatus;
};

const requireMethodType = (type) => {
  const normalizedType = requireString(type, "deliveryMethodType");

  if (!writableMethodTypes.includes(normalizedType)) {
    throw new Error("customer delivery method type is not supported.");
  }

  return normalizedType;
};

const assertNoForbiddenFields = (record) => {
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [fieldName, child] of Object.entries(value)) {
      if (forbiddenOutputFieldNames.includes(fieldName)) {
        throw new Error(
          `customer delivery method confirmation must not expose ${fieldName}.`,
        );
      }

      visit(child);
    }
  };

  visit(record);
};

const createReviewReason = ({ reasonKey, severity, detail, sourceStep }) => ({
  reason_key: reasonKey,
  severity,
  detail,
  source_step: sourceStep,
});

const requireMethodReadAccess = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS,
    action: "customer_delivery_method_confirmations.read",
    resourceType: "customer_delivery_method_confirmations",
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, "customer_delivery_method_confirmations"),
    context: authenticatedContext,
    permission: permissions.READ_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS,
    resourceType: "customer_delivery_method_confirmations",
  });
};

const findVisibleHandoffConfirmation = ({
  context,
  store,
  exportHandoffConfirmationId,
  overviewCreatedAt,
  audit,
  redactionTextSamples,
}) =>
  readTenantReportExportHandoffConfirmations({
    context,
    store,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).confirmations.find(
    (confirmation) =>
      confirmation.export_handoff_confirmation_id ===
      exportHandoffConfirmationId,
  );

const buildDeliveryLock = ({
  deliveryMethodStatus,
  deliveryMethodType,
  sourceConfirmation,
  customerContactReviewed,
  deliveryInstructionsReviewed,
  deliveryLockAcknowledged,
  reviewReasons,
}) =>
  deliveryLockAcknowledged === true
    ? {
        locked: true,
        status:
          "locked_until_future_customer_method_and_delivery_channel_recheck",
        source_confirmation_decision:
          sourceConfirmation.confirmation_decision,
        delivery_method_status: deliveryMethodStatus,
        delivery_method_type: deliveryMethodType,
        customer_contact_reviewed: customerContactReviewed,
        delivery_instructions_reviewed: deliveryInstructionsReviewed,
        review_reason_count: reviewReasons.length,
        requires_customer_method_recheck_before_real_delivery: true,
        label:
          "Customer delivery method confirmation is a placeholder only. Any future real delivery phase must re-check tenant, handoff confirmation, customer contact, delivery instructions, delivery method, risk, and delivery lock before creating artifacts or taking customer-facing action.",
      }
    : null;

const sourceConfirmationIsComplete = (confirmation) =>
  confirmation.confirmation_decision ===
    reportExportHandoffConfirmationDecisions
      .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW &&
  confirmation.source_handoff_overview_visible === true &&
  confirmation.source_handoff_overview_summary?.handoff_status ===
    "ready_for_internal_handoff_review" &&
  confirmation.delivery_lock?.locked === true &&
  confirmation.blocking_or_return_reasons.length === 0 &&
  confirmation.deliverable_now === false &&
  confirmation.executable_now === false;

const getMethodReviewReasons = ({
  sourceConfirmation,
  customerContactReviewed,
  deliveryInstructionsReviewed,
  deliveryLockAcknowledged,
}) => {
  const reasons = [];

  if (
    sourceConfirmation.confirmation_decision !==
    reportExportHandoffConfirmationDecisions
      .CONFIRM_FOR_FUTURE_DELIVERY_REVIEW
  ) {
    reasons.push(
      createReviewReason({
        reasonKey: `handoff_confirmation_decision:${sourceConfirmation.confirmation_decision}`,
        severity: "high",
        detail:
          "Only a handoff confirmation already confirmed for future delivery review can confirm a customer delivery method placeholder.",
        sourceStep: "export_handoff_confirmation",
      }),
    );
  }

  if (sourceConfirmation.delivery_lock?.locked !== true) {
    reasons.push(
      createReviewReason({
        reasonKey: "source_delivery_lock:missing",
        severity: "high",
        detail:
          "The source handoff confirmation must include a delivery lock before customer delivery method review can be confirmed.",
        sourceStep: "export_handoff_confirmation",
      }),
    );
  }

  if (sourceConfirmationIsComplete(sourceConfirmation) !== true) {
    reasons.push(
      createReviewReason({
        reasonKey: "handoff_confirmation_chain:incomplete",
        severity: "high",
        detail:
          "The handoff confirmation chain must be visible, ready, locked, and free of blocking reasons before method confirmation.",
        sourceStep: "handoff_confirmation_read_model",
      }),
    );
  }

  if (customerContactReviewed !== true) {
    reasons.push(
      createReviewReason({
        reasonKey: "customer_contact_review:missing",
        severity: "high",
        detail:
          "Customer contact must be manually reviewed before recording a confirmed future delivery method placeholder.",
        sourceStep: "customer_contact_review",
      }),
    );
  }

  if (deliveryInstructionsReviewed !== true) {
    reasons.push(
      createReviewReason({
        reasonKey: "delivery_instructions_review:missing",
        severity: "high",
        detail:
          "Delivery instructions must be manually reviewed before recording a confirmed future delivery method placeholder.",
        sourceStep: "delivery_instructions_review",
      }),
    );
  }

  if (deliveryLockAcknowledged !== true) {
    reasons.push(
      createReviewReason({
        reasonKey: "delivery_lock:missing",
        severity: "high",
        detail:
          "A delivery lock is required and only states that future real delivery must recheck the customer delivery method.",
        sourceStep: "customer_delivery_method_gate",
      }),
    );
  }

  return reasons;
};

const validateMethodStatus = ({ deliveryMethodStatus, reviewReasons }) => {
  if (
    deliveryMethodStatus ===
      customerDeliveryMethodStatuses.METHOD_CONFIRMED_FOR_FUTURE_REVIEW &&
    reviewReasons.length > 0
  ) {
    throw new Error(
      "customer delivery method cannot be confirmed until the handoff confirmation, customer contact review, delivery instructions review, and delivery lock are complete.",
    );
  }
};

const toSourceConfirmationSummary = (confirmation) => ({
  export_handoff_confirmation_id:
    confirmation.export_handoff_confirmation_id,
  export_handoff_overview_id: confirmation.export_handoff_overview_id,
  confirmation_decision: confirmation.confirmation_decision,
  confirmed_by: confirmation.confirmed_by,
  confirmation_reason: confirmation.confirmation_reason,
  delivery_lock_status: confirmation.delivery_lock?.status ?? "missing",
  source_handoff_overview_visible:
    confirmation.source_handoff_overview_visible,
  source_handoff_status:
    confirmation.source_handoff_overview_summary?.handoff_status ??
    confirmation.handoff_status_at_decision,
  blocking_or_return_reason_count:
    confirmation.blocking_or_return_reasons.length,
  deliverable_now: false,
  executable_now: false,
});

const attachMethodReadModel = ({ confirmation, sourceConfirmation }) => {
  const sourceMatches =
    sourceConfirmation?.export_handoff_confirmation_id ===
    confirmation.export_handoff_confirmation_id;

  return {
    ...confirmation,
    source_handoff_confirmation_visible: sourceMatches,
    source_handoff_confirmation_summary: sourceMatches
      ? toSourceConfirmationSummary(sourceConfirmation)
      : null,
    pre_delivery_review: {
      delivery_method_status: confirmation.delivery_method_status,
      delivery_method_type: confirmation.delivery_method_type,
      customer_contact_reviewed: confirmation.customer_contact_reviewed,
      delivery_instructions_reviewed:
        confirmation.delivery_instructions_reviewed,
      delivery_lock_status: confirmation.delivery_lock?.status ?? "missing",
      waiting_or_blocking_reason_count:
        confirmation.waiting_or_blocking_reasons.length,
      deliverable_now: false,
      executable_now: false,
      label:
        "This is a customer delivery method placeholder and pre-delivery review note. It cannot generate attachments, create links, start tasks, or contact customers.",
    },
    confirmation_placeholder_only: true,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
    no_real_export_actions_available: true,
    no_real_customer_delivery_actions_available: true,
  };
};

export const recordCustomerDeliveryMethodConfirmation = ({
  context,
  store,
  exportHandoffConfirmationId,
  deliveryMethodStatus,
  deliveryMethodType,
  confirmationReason,
  customerContactReviewed = false,
  deliveryInstructionsReviewed = false,
  deliveryLockAcknowledged = true,
  createdAt = new Date().toISOString(),
  overviewCreatedAt = createdAt,
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedHandoffConfirmationId = requireString(
    exportHandoffConfirmationId,
    "exportHandoffConfirmationId",
  );
  const normalizedStatus = requireMethodStatus(deliveryMethodStatus);
  const normalizedType = requireMethodType(deliveryMethodType);
  const normalizedReason = requireString(
    confirmationReason,
    "confirmationReason",
  );
  const normalizedCreatedAt = requireString(createdAt, "createdAt");

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS,
    action: "customer_delivery_method_confirmations.record",
    resourceType: "customer_delivery_method_confirmations",
    resourceId: normalizedHandoffConfirmationId,
    audit,
  });

  const sourceConfirmation = findVisibleHandoffConfirmation({
    context: authenticatedContext,
    store,
    exportHandoffConfirmationId: normalizedHandoffConfirmationId,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  });

  if (!sourceConfirmation) {
    throw new Error(
      "export handoff confirmation was not found for the current tenant.",
    );
  }

  const reviewReasons = getMethodReviewReasons({
    sourceConfirmation,
    customerContactReviewed,
    deliveryInstructionsReviewed,
    deliveryLockAcknowledged,
  });

  validateMethodStatus({
    deliveryMethodStatus: normalizedStatus,
    reviewReasons,
  });

  const confirmations = recordsFor(
    store,
    "customer_delivery_method_confirmations",
  );
  const confirmationId = createScopedId(
    "customer_delivery_method_confirmation",
    [
      authenticatedContext.tenant_id,
      normalizedHandoffConfirmationId,
      normalizedStatus,
      confirmations.length + 1,
    ],
    confirmations,
  );
  const deliveryLock = buildDeliveryLock({
    deliveryMethodStatus: normalizedStatus,
    deliveryMethodType: normalizedType,
    sourceConfirmation,
    customerContactReviewed,
    deliveryInstructionsReviewed,
    deliveryLockAcknowledged,
    reviewReasons,
  });
  const confirmationRecord = {
    id: confirmationId,
    customer_delivery_method_confirmation_id: confirmationId,
    tenant_id: authenticatedContext.tenant_id,
    export_handoff_confirmation_id:
      sourceConfirmation.export_handoff_confirmation_id,
    delivery_method_status: normalizedStatus,
    delivery_method_type: normalizedType,
    confirmed_by: authenticatedContext.user_id,
    confirmation_reason: normalizedReason,
    customer_contact_reviewed: customerContactReviewed,
    delivery_instructions_reviewed: deliveryInstructionsReviewed,
    delivery_lock: deliveryLock,
    waiting_or_blocking_reasons: reviewReasons,
    source_handoff_confirmation_decision:
      sourceConfirmation.confirmation_decision,
    source_handoff_overview_id: sourceConfirmation.export_handoff_overview_id,
    created_at: normalizedCreatedAt,
    confirmation_placeholder_only: true,
    customer_delivery_method_placeholder_only: true,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    no_real_export_actions_available: true,
    no_real_customer_delivery_actions_available: true,
    boundary_label:
      "This is a customer delivery method placeholder for future manual review. It does not generate attachments, create customer links, start background tasks, or contact customers.",
    ...sideEffectFlags,
  };

  assertNoForbiddenFields(confirmationRecord);
  confirmations.push(confirmationRecord);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "customer_delivery_method_confirmations.recorded",
    resource_type: "customer_delivery_method_confirmations",
    resource_id: confirmationId,
    detail: {
      export_handoff_confirmation_id:
        sourceConfirmation.export_handoff_confirmation_id,
      delivery_method_status: normalizedStatus,
      delivery_method_type: normalizedType,
      customer_contact_reviewed: customerContactReviewed,
      delivery_instructions_reviewed: deliveryInstructionsReviewed,
      delivery_lock_recorded: Boolean(deliveryLock),
      confirmation_placeholder_only: true,
      deliverable_now: false,
      executable_now: false,
      file_generation_started: false,
      export_job_created: false,
      queue_record_created: false,
      worker_started: false,
      customer_delivery_task_created: false,
      customer_attachment_created: false,
      access_link_created: false,
      real_file_created: false,
      disk_report_written: false,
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
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    confirmation: confirmationRecord,
    confirmation_placeholder_only: true,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
  };
};

export const readTenantCustomerDeliveryMethodConfirmations = ({
  context,
  store,
  overviewCreatedAt = new Date().toISOString(),
  audit,
  redactionTextSamples = [],
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const confirmations = requireMethodReadAccess({
    context: authenticatedContext,
    store,
    audit,
  });
  const sourceConfirmations = readTenantReportExportHandoffConfirmations({
    context: authenticatedContext,
    store,
    overviewCreatedAt,
    audit,
    redactionTextSamples,
  }).confirmations;

  return {
    tenant_id: authenticatedContext.tenant_id,
    confirmations: confirmations
      .map((confirmation) =>
        attachMethodReadModel({
          confirmation,
          sourceConfirmation: sourceConfirmations.find(
            (sourceConfirmation) =>
              sourceConfirmation.export_handoff_confirmation_id ===
              confirmation.export_handoff_confirmation_id,
          ),
        }),
      )
      .sort(sortByCreatedAtDesc),
    confirmation_placeholder_only: true,
    deliverable_now: false,
    executable_now: false,
    file_generation_started: false,
    export_job_created: false,
    queue_record_created: false,
    worker_started: false,
    customer_delivery_task_created: false,
  };
};
