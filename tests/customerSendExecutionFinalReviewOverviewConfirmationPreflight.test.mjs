import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses,
} from "../src/domain/customerSendExecutionFinalReviewOverviewConfirmationEvidencePackage.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationPreflights,
} from "../src/domain/customerSendExecutionFinalReviewOverviewConfirmationPreflight.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
} from "../src/domain/mockDataStore.js";

const PREFLIGHT_TIME = "2026-01-18T01:01:00.000Z";
const PACKAGE_TIME = "2026-01-18T01:00:00.000Z";

const findById = (records, id) => records.find((record) => record.id === id);
const auditToStore = (store) => (event) => appendAuditEvent(store, event);

const login = ({ store, tenantId, userId, roleIds }) =>
  createLoginSession({
    tenant: findById(store.tenants, tenantId),
    user: findById(store.users, userId),
    roles: roleIds.map((roleId) => findById(store.roles, roleId)),
    session_id: `session_${userId}`,
    audit: auditToStore(store),
  });

const createFinalReviewOverviewConfirmationPackageFixture = ({
  tenantId = "tenant_alpha",
  idSuffix = "ready",
  packageStatus =
    customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
      .READY_FOR_FINAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_NON_EXECUTABLE_REVIEW,
  missingSteps = [],
  riskItems = [],
  finalChecks = [],
  auditLocked = true,
  executionLocked = true,
  sendLocked = true,
} = {}) => ({
  customer_send_execution_final_review_overview_confirmation_evidence_package_id:
    `customer_send_execution_final_review_overview_confirmation_evidence_package_${tenantId}_${idSuffix}`,
  tenant_id: tenantId,
  customer_send_execution_final_review_authorization_evidence_package_id:
    `customer_send_execution_final_review_authorization_evidence_package_${tenantId}_${idSuffix}`,
  customer_send_execution_final_review_overview_id:
    `customer_send_execution_final_review_overview_${tenantId}_${idSuffix}`,
  customer_send_execution_final_review_overview_confirmation_id:
    `customer_send_execution_final_review_overview_confirmation_${tenantId}_${idSuffix}`,
  package_status: packageStatus,
  evidence_steps: [
    {
      step_key:
        "customer_send_execution_final_review_overview_confirmation",
      status: "confirmed_for_future_customer_send_execution_final_review_handoff",
      reference_id:
        `customer_send_execution_final_review_overview_confirmation_${tenantId}_${idSuffix}`,
      detail: "Fixture Phase 2.53 confirmation evidence.",
      ready:
        packageStatus ===
        customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
          .READY_FOR_FINAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_NON_EXECUTABLE_REVIEW,
      risk_acknowledged: riskItems.length === 0,
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    },
  ],
  missing_steps: missingSteps,
  risk_items: riskItems,
  final_non_executable_checks:
    finalChecks.length > 0
      ? finalChecks
      : [
          {
            check_key: "sendable_deliverable_executable_flags",
            check_status: "protected",
            detail: "Fixture Phase 2.53 boundary remains protected.",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ],
  audit_lock: {
    locked: auditLocked,
    status: auditLocked
      ? "customer_send_execution_final_review_overview_confirmation_audit_locked"
      : "missing_customer_send_execution_final_review_overview_confirmation_audit_lock",
    acknowledged: auditLocked,
    label: "Fixture Phase 2.53 audit lock.",
  },
  execution_lock: {
    locked: executionLocked,
    status: executionLocked
      ? "customer_send_execution_final_review_overview_confirmation_execution_locked"
      : "missing_customer_send_execution_final_review_overview_confirmation_execution_lock",
    acknowledged: executionLocked,
    label: "Fixture Phase 2.53 execution lock.",
  },
  send_lock: {
    locked: sendLocked,
    status: sendLocked
      ? "customer_send_execution_final_review_overview_confirmation_send_locked"
      : "missing_customer_send_execution_final_review_overview_confirmation_send_lock",
    acknowledged: sendLocked,
    label: "Fixture Phase 2.53 send lock.",
  },
  generated_at: PACKAGE_TIME,
  read_model_only: true,
  customer_send_execution_final_review_overview_confirmation_evidence_package_only:
    true,
  final_non_executable_review_checklist_only: true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const pushPackageFixture = (store, options = {}) => {
  const packageRecord =
    createFinalReviewOverviewConfirmationPackageFixture(options);

  store.customer_send_execution_final_review_overview_confirmation_evidence_packages.push(
    packageRecord,
  );

  return packageRecord;
};

const readPreflight = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationPreflights({
    context: session,
    store,
    generatedAt: PREFLIGHT_TIME,
    finalReviewOverviewConfirmationPackageGeneratedAt: PACKAGE_TIME,
    audit: auditToStore(store),
  }).preflights[0];

const seedReadyPackage = (options = {}) => {
  const store = options.store ?? createMockDataStore();
  const session = login({
    store,
    tenantId: options.tenantId ?? "tenant_alpha",
    userId: options.userId ?? "user_alpha_admin",
    roleIds: options.roleIds ?? ["role_alpha_admin"],
  });

  pushPackageFixture(store, {
    tenantId: options.tenantId ?? "tenant_alpha",
    idSuffix: options.idSuffix ?? "ready",
    ...(options.packageOptions ?? {}),
  });

  return { store, session };
};

const assertNoForbiddenFields = (record) => {
  const forbiddenFields = [
    "message_id",
    "platform_message_id",
    "delivery_id",
    "queue_job_id",
    "job_id",
    "task_id",
    "queue_id",
    "platform_request_id",
    "download_url",
    "attachment_url",
    "file_path",
    "external_request_id",
    "effective_timestamp",
    "effective_at",
    "sent_at",
    "delivered_at",
    "queued_at",
    "started_at",
    "completed_at",
  ];
  const visit = (value) => {
    if (!value || typeof value !== "object") {
      return;
    }

    for (const [key, child] of Object.entries(value)) {
      assert.equal(
        forbiddenFields.includes(key),
        false,
        `forbidden field exposed: ${key}`,
      );
      visit(child);
    }
  };

  visit(record);
};

test("final review overview confirmation preflight statuses stay read-only", () => {
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses,
    ).sort(),
    [
      "blocked_customer_send_execution_final_review_overview_confirmation_preflight",
      "incomplete_customer_send_execution_final_review_overview_confirmation_preflight",
      "ready_for_future_customer_send_execution_final_review_overview_confirmation_preflight",
      "waiting_for_customer_send_execution_final_review_overview_confirmation_review",
    ],
  );
});

test("final review overview confirmation preflights are tenant-scoped", () => {
  const store = createMockDataStore();
  const alpha = seedReadyPackage({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
    idSuffix: "alpha",
  });
  const beta = seedReadyPackage({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    idSuffix: "beta",
  });

  const alphaPreflight = readPreflight({ store, session: alpha.session });
  const betaPreflight = readPreflight({ store, session: beta.session });

  assert.equal(alphaPreflight.tenant_id, "tenant_alpha");
  assert.equal(betaPreflight.tenant_id, "tenant_beta");
  assert.match(
    alphaPreflight
      .customer_send_execution_final_review_overview_confirmation_preflight_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPreflight
      .customer_send_execution_final_review_overview_confirmation_preflight_id,
    /tenant_beta/,
  );
  assert.equal(JSON.stringify(alphaPreflight).includes("tenant_beta"), false);
});

test("missing read permission blocks final review overview confirmation preflights", () => {
  const { store, session } = seedReadyPackage();
  const noReadPermissions = findById(
    store.roles,
    "role_alpha_admin",
  ).permissions.filter(
    (permission) =>
      permission !==
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHTS,
  );

  store.roles.push({
    id: "role_alpha_without_final_review_overview_confirmation_preflight_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Preflight Read",
    permissions: noReadPermissions,
  });
  store.users.push({
    id: "user_alpha_without_final_review_overview_confirmation_preflight_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Preflight Read",
    email:
      "alpha-without-final-review-overview-confirmation-preflight-read@example.test",
    phone: "",
    role_ids: [
      "role_alpha_without_final_review_overview_confirmation_preflight_read",
    ],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId:
      "user_alpha_without_final_review_overview_confirmation_preflight_read",
    roleIds: [
      "role_alpha_without_final_review_overview_confirmation_preflight_read",
    ],
  });

  assert.throws(
    () => readPreflight({ store, session: noReadSession }),
    /missing permission: customer_send_execution_final_review_overview_confirmation_preflights:read/,
  );
  assert.equal(readPreflight({ store, session }).sendable_now, false);
});

test("ready Phase 2.53 package becomes ready preflight but remains non-sendable non-deliverable non-executable", () => {
  const { store, session } = seedReadyPackage();
  const preflight = readPreflight({ store, session });

  assert.equal(
    preflight.preflight_status,
    customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
      .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
  );
  assert.equal(preflight.failure_reasons.length, 0);
  assert.equal(preflight.missing_steps.length, 0);
  assert.equal(preflight.risk_items.length, 0);
  assert.equal(preflight.audit_lock.locked, true);
  assert.equal(preflight.execution_lock.locked, true);
  assert.equal(preflight.send_lock.locked, true);
  assert.equal(preflight.sendable_now, false);
  assert.equal(preflight.deliverable_now, false);
  assert.equal(preflight.executable_now, false);
  assert.equal(
    preflight.final_review_overview_confirmation_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing waiting and incomplete Phase 2.53 evidence returns waiting or incomplete without substitute writes", () => {
  const emptyStore = createMockDataStore();
  const emptySession = login({
    store: emptyStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const beforeEmpty = {
    preflights:
      emptyStore
        .customer_send_execution_final_review_overview_confirmation_preflights
        .length,
    packages:
      emptyStore
        .customer_send_execution_final_review_overview_confirmation_evidence_packages
        .length,
  };
  const missingSource = readPreflight({
    store: emptyStore,
    session: emptySession,
  });

  assert.equal(
    [
      customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
        .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REVIEW,
      customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
        .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
    ].includes(missingSource.preflight_status),
    true,
  );
  assert.ok(missingSource.missing_steps.length > 0);
  assert.ok(missingSource.failure_reasons.length > 0);
  assert.ok(missingSource.manual_actions_required.length > 0);
  assert.equal(
    emptyStore
      .customer_send_execution_final_review_overview_confirmation_preflights
      .length,
    beforeEmpty.preflights,
  );
  assert.equal(
    emptyStore
      .customer_send_execution_final_review_overview_confirmation_evidence_packages
      .length,
    beforeEmpty.packages,
  );

  const waitingStore = createMockDataStore();
  const waitingSession = login({
    store: waitingStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  pushPackageFixture(waitingStore, {
    packageStatus:
      customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
        .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN,
    missingSteps: [
      "customer_send_execution_final_review_overview_confirmation",
    ],
  });
  const waitingPreflight = readPreflight({
    store: waitingStore,
    session: waitingSession,
  });

  assert.equal(
    waitingPreflight.preflight_status,
    customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REVIEW,
  );
  assert.equal(
    waitingPreflight.missing_steps.includes(
      "customer_send_execution_final_review_overview_confirmation",
    ),
    true,
  );

  const incompleteStore = createMockDataStore();
  const incompleteSession = login({
    store: incompleteStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  pushPackageFixture(incompleteStore, {
    packageStatus:
      customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
        .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN,
    missingSteps: ["customer_send_execution_final_review_overview"],
  });
  const incompletePreflight = readPreflight({
    store: incompleteStore,
    session: incompleteSession,
  });

  assert.equal(
    incompletePreflight.preflight_status,
    customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
      .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
  );
  assert.equal(incompletePreflight.failure_reasons.length > 0, true);
});

test("blocked risk locks and failed checks become blocked preflight", () => {
  const cases = [
    {
      label: "blocked package",
      packageOptions: {
        packageStatus:
          customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
            .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN,
        riskItems: [
          {
            risk_key: "fixture_phase_2_53_blocked",
            severity: "high",
            detail: "Fixture blocked source.",
            source_step:
              "customer_send_execution_final_review_overview_confirmation_evidence_package",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ],
      },
      expectedRisk: "fixture_phase_2_53_blocked",
    },
    {
      label: "missing audit lock",
      packageOptions: {
        auditLocked: false,
      },
      expectedRisk:
        "customer_send_execution_final_review_overview_confirmation_preflight_audit_lock_missing",
    },
    {
      label: "missing execution lock",
      packageOptions: {
        executionLocked: false,
      },
      expectedRisk:
        "customer_send_execution_final_review_overview_confirmation_preflight_execution_lock_missing",
    },
    {
      label: "missing send lock",
      packageOptions: {
        sendLocked: false,
      },
      expectedRisk:
        "customer_send_execution_final_review_overview_confirmation_preflight_send_lock_missing",
    },
    {
      label: "failed final non-executable check",
      packageOptions: {
        finalChecks: [
          {
            check_key: "phase_2_52_final_review_overview_confirmation",
            check_status: "blocked",
            detail: "Fixture final non-executable check is blocked.",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ],
      },
      expectedFailure:
        "final_review_overview_confirmation_check:phase_2_52_final_review_overview_confirmation",
    },
  ];

  for (const item of cases) {
    const { store, session } = seedReadyPackage({
      packageOptions: {
        idSuffix: item.label.replaceAll(" ", "_"),
        ...item.packageOptions,
      },
    });
    const preflight = readPreflight({ store, session });

    assert.equal(
      preflight.preflight_status,
      customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
      item.label,
    );
    if (item.expectedRisk) {
      assert.equal(
        preflight.risk_items.some(
          (risk) => risk.risk_key === item.expectedRisk,
        ),
        true,
        item.label,
      );
    }
    if (item.expectedFailure) {
      assert.equal(
        preflight.failure_reasons.some(
          (reason) => reason.reason_key === item.expectedFailure,
        ),
        true,
        item.label,
      );
    }
    assert.equal(preflight.sendable_now, false, item.label);
    assert.equal(preflight.deliverable_now, false, item.label);
    assert.equal(preflight.executable_now, false, item.label);
  }
});

test("final review overview confirmation preflight exposes no real execution fields", () => {
  const { store, session } = seedReadyPackage();
  const preflight = readPreflight({ store, session });
  const json = JSON.stringify(preflight);

  assert.doesNotMatch(
    json,
    /message_id|platform_message_id|delivery_id|queue_job_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|file_path|external_request_id|sent_at|delivered_at|queued_at|started_at|completed_at|effective_timestamp|effective_at/,
  );
  assertNoForbiddenFields(preflight);
});

test("final review overview confirmation preflight has no side effects", () => {
  const { store, session } = seedReadyPackage();
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    finalReviewRequests:
      store.customer_send_execution_final_review_requests.length,
    finalReviewAuthorizations:
      store.customer_send_execution_final_review_authorizations.length,
    confirmations:
      store.customer_send_execution_final_review_overview_confirmations.length,
    packages:
      store
        .customer_send_execution_final_review_overview_confirmation_evidence_packages
        .length,
    preflights:
      store
        .customer_send_execution_final_review_overview_confirmation_preflights
        .length,
    sentReplies: store.sent_replies,
  };
  const preflight = readPreflight({ store, session });

  assert.equal(store.messages.length, before.messages);
  assert.equal(JSON.stringify(store.knowledge_items), before.knowledge);
  assert.equal(JSON.stringify(store.tenant_configs), before.tenantConfigs);
  assert.equal(
    store.customer_send_execution_final_review_requests.length,
    before.finalReviewRequests,
  );
  assert.equal(
    store.customer_send_execution_final_review_authorizations.length,
    before.finalReviewAuthorizations,
  );
  assert.equal(
    store.customer_send_execution_final_review_overview_confirmations.length,
    before.confirmations,
  );
  assert.equal(
    store
      .customer_send_execution_final_review_overview_confirmation_evidence_packages
      .length,
    before.packages,
  );
  assert.equal(
    store
      .customer_send_execution_final_review_overview_confirmation_preflights
      .length,
    before.preflights,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(preflight.customer_message_sent, false);
  assert.equal(preflight.platform_write_performed, false);
  assert.equal(preflight.platform_sync_performed, false);
  assert.equal(preflight.customer_delivery_task_created, false);
  assert.equal(preflight.customer_attachment_created, false);
  assert.equal(preflight.access_link_created, false);
  assert.equal(preflight.queue_record_created, false);
  assert.equal(preflight.worker_started, false);
  assert.equal(preflight.real_model_network_called, false);
  assert.equal(preflight.real_training_started, false);
  assert.equal(preflight.vector_store_written, false);
  assert.equal(preflight.external_hooks_called, false);
});

test("final review overview confirmation preflight module has no real AI training vector hook file platform send or queue code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewOverviewConfirmationPreflight.js",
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
  assert.doesNotMatch(source, /setTimeout|setInterval|Worker|queueMicrotask/);
  assert.doesNotMatch(source, /real_training_started:\s*true/);
});
