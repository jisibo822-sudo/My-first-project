import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses,
} from "../src/domain/customerSendExecutionFinalReviewAuthorizationEvidencePackage.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationDecisions,
  recordCustomerSendExecutionFinalReviewOverviewConfirmation,
} from "../src/domain/customerSendExecutionFinalReviewOverviewConfirmation.js";
import {
  readTenantCustomerSendExecutionFinalReviewOverview,
} from "../src/domain/customerSendExecutionFinalReviewOverview.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationEvidencePackages,
} from "../src/domain/customerSendExecutionFinalReviewOverviewConfirmationEvidencePackage.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
} from "../src/domain/mockDataStore.js";

const FINAL_REVIEW_ACCEPTANCE_TIME = "2026-01-18T00:57:00.000Z";
const FINAL_REVIEW_OVERVIEW_TIME = "2026-01-18T00:58:00.000Z";
const FINAL_REVIEW_OVERVIEW_CONFIRMATION_TIME =
  "2026-01-18T00:59:00.000Z";
const FINAL_REVIEW_PACKAGE_TIME = "2026-01-18T01:00:00.000Z";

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

const createFinalReviewAcceptancePackageFixture = ({
  tenantId = "tenant_alpha",
  idSuffix = "ready",
  snapshotStatus =
    customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
      .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE,
  missingSteps = [],
  riskItems = [],
  auditLocked = true,
  executionLocked = true,
  sendLocked = true,
} = {}) => ({
  customer_send_execution_final_review_authorization_evidence_package_id:
    `customer_send_execution_final_review_authorization_evidence_package_${tenantId}_${idSuffix}`,
  tenant_id: tenantId,
  customer_send_execution_final_review_preflight_id:
    `customer_send_execution_final_review_preflight_${tenantId}_${idSuffix}`,
  customer_send_execution_final_review_request_id:
    `customer_send_execution_final_review_request_${tenantId}_${idSuffix}`,
  customer_send_execution_final_review_authorization_id:
    `customer_send_execution_final_review_authorization_${tenantId}_${idSuffix}`,
  snapshot_status: snapshotStatus,
  evidence_steps: [
    {
      step_key: "customer_send_execution_final_review_authorization_decision",
      status: "authorized_for_future_customer_send_execution_final_review",
      reference_id:
        `customer_send_execution_final_review_authorization_${tenantId}_${idSuffix}`,
      actor: `user_${tenantId.replace("tenant_", "")}_admin`,
      detail: "Fixture Phase 2.50 authorization evidence.",
      ready:
        snapshotStatus ===
        customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
          .READY_FOR_INTERNAL_CUSTOMER_SEND_EXECUTION_FINAL_ACCEPTANCE,
      risk_acknowledged: riskItems.length === 0,
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    },
  ],
  missing_steps: missingSteps,
  risk_items: riskItems,
  final_acceptance_checks: [
    {
      check_key: "non_sendable_non_deliverable_non_executable_boundary",
      check_status: "protected",
      detail: "Fixture Phase 2.50 boundary remains protected.",
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    },
  ],
  audit_lock: {
    locked: auditLocked,
    status: auditLocked
      ? "customer_send_execution_final_review_audit_locked"
      : "missing_customer_send_execution_final_review_audit_lock",
    label: "Fixture Phase 2.50 audit lock.",
  },
  execution_lock: {
    locked: executionLocked,
    status: executionLocked
      ? "customer_send_execution_final_review_execution_locked"
      : "missing_customer_send_execution_final_review_execution_lock",
    label: "Fixture Phase 2.50 execution lock.",
  },
  send_lock: {
    locked: sendLocked,
    status: sendLocked
      ? "customer_send_execution_final_review_send_locked"
      : "missing_customer_send_execution_final_review_send_lock",
    label: "Fixture Phase 2.50 send lock.",
  },
  generated_at: FINAL_REVIEW_ACCEPTANCE_TIME,
  read_model_only: true,
  final_read_only_acceptance_only: true,
  customer_send_execution_final_review_authorization_evidence_package_only:
    true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const pushFinalReviewPackageFixture = (store, options = {}) => {
  const packageRecord = createFinalReviewAcceptancePackageFixture(options);

  store.customer_send_execution_final_review_authorization_evidence_packages.push(
    packageRecord,
  );

  return packageRecord;
};

const readFinalReviewOverview = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewOverview({
    context: session,
    store,
    generatedAt: FINAL_REVIEW_OVERVIEW_TIME,
    packageGeneratedAt: FINAL_REVIEW_ACCEPTANCE_TIME,
    audit: auditToStore(store),
  }).overview;

const recordFinalReviewOverviewConfirmation = ({
  store,
  session,
  overview = readFinalReviewOverview({ store, session }),
  decision =
    customerSendExecutionFinalReviewOverviewConfirmationDecisions
      .CONFIRM_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_HANDOFF,
  riskAcknowledged = true,
  auditLockAcknowledged = true,
  executionLockAcknowledged = true,
  sendLockAcknowledged = true,
}) =>
  recordCustomerSendExecutionFinalReviewOverviewConfirmation({
    context: session,
    store,
    customerSendExecutionFinalReviewOverviewId:
      overview.customer_send_execution_final_review_overview_id,
    decision,
    decisionReason: `Human records ${decision} as a final review gate only.`,
    riskAcknowledged,
    auditLockAcknowledged,
    executionLockAcknowledged,
    sendLockAcknowledged,
    createdAt: FINAL_REVIEW_OVERVIEW_CONFIRMATION_TIME,
    packageGeneratedAt: FINAL_REVIEW_ACCEPTANCE_TIME,
    audit: auditToStore(store),
  }).confirmation;

const readPackage = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationEvidencePackages({
    context: session,
    store,
    generatedAt: FINAL_REVIEW_PACKAGE_TIME,
    finalReviewAcceptanceGeneratedAt: FINAL_REVIEW_ACCEPTANCE_TIME,
    finalReviewOverviewGeneratedAt: FINAL_REVIEW_OVERVIEW_TIME,
    audit: auditToStore(store),
  }).evidence_packages[0];

const seedConfirmedFinalReviewOverview = (options = {}) => {
  const store = options.store ?? createMockDataStore();
  const session = login({
    store,
    tenantId: options.tenantId ?? "tenant_alpha",
    userId: options.userId ?? "user_alpha_admin",
    roleIds: options.roleIds ?? ["role_alpha_admin"],
  });

  pushFinalReviewPackageFixture(store, {
    tenantId: options.tenantId ?? "tenant_alpha",
    idSuffix: options.idSuffix ?? "ready",
    ...(options.packageOptions ?? {}),
  });
  recordFinalReviewOverviewConfirmation({ store, session });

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

test("final review overview confirmation evidence package statuses stay read-only", () => {
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses,
    ).sort(),
    [
      "blocked_customer_send_execution_final_review_overview_confirmation_chain",
      "incomplete_customer_send_execution_final_review_overview_confirmation_chain",
      "ready_for_final_customer_send_execution_final_review_non_executable_review",
      "waiting_for_customer_send_execution_final_review_overview_confirmation_chain",
    ],
  );
});

test("final review overview confirmation evidence packages are tenant-scoped", () => {
  const store = createMockDataStore();
  const alpha = seedConfirmedFinalReviewOverview({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
    idSuffix: "alpha",
  });
  const beta = seedConfirmedFinalReviewOverview({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
    idSuffix: "beta",
  });

  const alphaPackage = readPackage({ store, session: alpha.session });
  const betaPackage = readPackage({ store, session: beta.session });

  assert.equal(alphaPackage.tenant_id, "tenant_alpha");
  assert.equal(betaPackage.tenant_id, "tenant_beta");
  assert.match(
    alphaPackage
      .customer_send_execution_final_review_overview_confirmation_evidence_package_id,
    /tenant_alpha/,
  );
  assert.match(
    betaPackage
      .customer_send_execution_final_review_overview_confirmation_evidence_package_id,
    /tenant_beta/,
  );
  assert.equal(JSON.stringify(alphaPackage).includes("tenant_beta"), false);
});

test("missing read permission blocks final review overview confirmation evidence packages", () => {
  const { store, session } = seedConfirmedFinalReviewOverview();
  const noReadPermissions = findById(
    store.roles,
    "role_alpha_admin",
  ).permissions.filter(
    (permission) =>
      permission !==
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
  );

  store.roles.push({
    id: "role_alpha_without_final_review_overview_confirmation_package_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Package Read",
    permissions: noReadPermissions,
  });
  store.users.push({
    id: "user_alpha_without_final_review_overview_confirmation_package_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Package Read",
    email:
      "alpha-without-final-review-overview-confirmation-package-read@example.test",
    phone: "",
    role_ids: [
      "role_alpha_without_final_review_overview_confirmation_package_read",
    ],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId:
      "user_alpha_without_final_review_overview_confirmation_package_read",
    roleIds: [
      "role_alpha_without_final_review_overview_confirmation_package_read",
    ],
  });

  assert.throws(
    () => readPackage({ store, session: noReadSession }),
    /missing permission: customer_send_execution_final_review_overview_confirmation_evidence_packages:read/,
  );
  assert.equal(readPackage({ store, session }).sendable_now, false);
});

test("confirmed Phase 2.50 2.51 and 2.52 chain becomes ready but remains non-executable", () => {
  const { store, session } = seedConfirmedFinalReviewOverview();
  const evidencePackage = readPackage({ store, session });

  assert.equal(
    evidencePackage.package_status,
    customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
      .READY_FOR_FINAL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_NON_EXECUTABLE_REVIEW,
  );
  assert.equal(evidencePackage.missing_steps.length, 0);
  assert.equal(evidencePackage.risk_items.length, 0);
  assert.equal(evidencePackage.audit_lock.locked, true);
  assert.equal(evidencePackage.execution_lock.locked, true);
  assert.equal(evidencePackage.send_lock.locked, true);
  assert.equal(evidencePackage.sendable_now, false);
  assert.equal(evidencePackage.deliverable_now, false);
  assert.equal(evidencePackage.executable_now, false);
  assert.equal(
    evidencePackage.final_non_executable_checks.every(
      (check) =>
        check.can_trigger_send === false &&
        check.can_trigger_delivery === false &&
        check.can_trigger_execution === false,
    ),
    true,
  );
});

test("missing Phase 2.50 2.51 or 2.52 links return waiting or incomplete without substitute writes", () => {
  const emptyStore = createMockDataStore();
  const emptySession = login({
    store: emptyStore,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const beforeEmpty = {
    confirmations:
      emptyStore.customer_send_execution_final_review_overview_confirmations
        .length,
    packages:
      emptyStore
        .customer_send_execution_final_review_overview_confirmation_evidence_packages
        .length,
  };
  const missingAll = readPackage({
    store: emptyStore,
    session: emptySession,
  });

  assert.equal(
    [
      customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
        .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN,
      customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
        .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN,
    ].includes(missingAll.package_status),
    true,
  );
  assert.equal(
    missingAll.missing_steps.includes(
      "customer_send_execution_final_review_overview_confirmation",
    ),
    true,
  );
  assert.equal(
    emptyStore.customer_send_execution_final_review_overview_confirmations
      .length,
    beforeEmpty.confirmations,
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

  pushFinalReviewPackageFixture(waitingStore);
  const waitingPackage = readPackage({
    store: waitingStore,
    session: waitingSession,
  });

  assert.equal(
    waitingPackage.package_status,
    customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
      .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN,
  );
  assert.equal(
    waitingPackage.missing_steps.includes(
      "customer_send_execution_final_review_overview_confirmation",
    ),
    true,
  );
});

test("blocked risk returned cancelled missing locks and upstream gaps remain visible", () => {
  const cases = [
    {
      label: "blocked Phase 2.50 package",
      setup: ({ store, session }) => {
        pushFinalReviewPackageFixture(store, {
          idSuffix: "blocked",
          snapshotStatus:
            customerSendExecutionFinalReviewAuthorizationEvidencePackageStatuses
              .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_CHAIN,
          riskItems: [
            {
              risk_key: "fixture_final_review_authorization_blocked",
              severity: "high",
              detail: "Fixture blocked source.",
              source_step:
                "customer_send_execution_final_review_authorization",
              can_trigger_send: false,
              can_trigger_delivery: false,
              can_trigger_execution: false,
            },
          ],
        });
        recordFinalReviewOverviewConfirmation({
          store,
          session,
          decision:
            customerSendExecutionFinalReviewOverviewConfirmationDecisions
              .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
          riskAcknowledged: false,
        });
      },
      expectedRisk:
        "customer_send_execution_final_review_authorization_evidence_package_blocked",
    },
    {
      label: "returned confirmation",
      setup: ({ store, session }) => {
        pushFinalReviewPackageFixture(store);
        recordFinalReviewOverviewConfirmation({
          store,
          session,
          decision:
            customerSendExecutionFinalReviewOverviewConfirmationDecisions
              .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
          riskAcknowledged: false,
        });
      },
      expectedRisk:
        "customer_send_execution_final_review_overview_confirmation:returned_before_customer_send_execution_final_review_handoff",
    },
    {
      label: "cancelled confirmation",
      setup: ({ store, session }) => {
        pushFinalReviewPackageFixture(store);
        recordFinalReviewOverviewConfirmation({
          store,
          session,
          decision:
            customerSendExecutionFinalReviewOverviewConfirmationDecisions
              .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
          riskAcknowledged: false,
        });
      },
      expectedRisk:
        "customer_send_execution_final_review_overview_confirmation:cancelled_before_customer_send_execution_final_review_handoff",
    },
    {
      label: "missing locks",
      setup: ({ store, session }) => {
        pushFinalReviewPackageFixture(store);
        recordFinalReviewOverviewConfirmation({
          store,
          session,
          decision:
            customerSendExecutionFinalReviewOverviewConfirmationDecisions
              .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW,
          riskAcknowledged: false,
          auditLockAcknowledged: false,
          executionLockAcknowledged: false,
          sendLockAcknowledged: false,
        });
      },
      expectedRisk:
        "customer_send_execution_final_review_overview_confirmation_audit_lock_missing",
    },
    {
      label: "upstream gap",
      setup: ({ store, session }) => {
        pushFinalReviewPackageFixture(store);
        recordFinalReviewOverviewConfirmation({ store, session });
        store.customer_send_execution_final_review_authorization_evidence_packages[0]
          .risk_items.push({
            risk_key: "fixture_upstream_gap_after_confirmation",
            severity: "high",
            detail: "Source evidence changed to risky after confirmation.",
            source_step:
              "customer_send_execution_final_review_authorization_evidence_package",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          });
      },
      expectedRisk: "fixture_upstream_gap_after_confirmation",
    },
  ];

  for (const item of cases) {
    const store = createMockDataStore();
    const session = login({
      store,
      tenantId: "tenant_alpha",
      userId: "user_alpha_admin",
      roleIds: ["role_alpha_admin"],
    });

    item.setup({ store, session });
    const evidencePackage = readPackage({ store, session });

    assert.equal(
      evidencePackage.package_status,
      customerSendExecutionFinalReviewOverviewConfirmationEvidencePackageStatuses
        .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_CHAIN,
      item.label,
    );
    assert.equal(
      evidencePackage.risk_items.some(
        (risk) => risk.risk_key === item.expectedRisk,
      ),
      true,
      item.label,
    );
    assert.equal(evidencePackage.sendable_now, false, item.label);
    assert.equal(evidencePackage.deliverable_now, false, item.label);
    assert.equal(evidencePackage.executable_now, false, item.label);
  }
});

test("final review overview confirmation evidence package exposes no real execution fields", () => {
  const { store, session } = seedConfirmedFinalReviewOverview();
  const evidencePackage = readPackage({ store, session });
  const json = JSON.stringify(evidencePackage);

  assert.doesNotMatch(
    json,
    /message_id|platform_message_id|delivery_id|queue_job_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|file_path|external_request_id|sent_at|delivered_at|queued_at|started_at|completed_at|effective_timestamp|effective_at/,
  );
  assertNoForbiddenFields(evidencePackage);
});

test("final review overview confirmation evidence package has no side effects", () => {
  const { store, session } = seedConfirmedFinalReviewOverview();
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    finalReviewRequests:
      store.customer_send_execution_final_review_requests.length,
    finalReviewAuthorizations:
      store.customer_send_execution_final_review_authorizations.length,
    authorizationEvidencePackages:
      store
        .customer_send_execution_final_review_authorization_evidence_packages
        .length,
    confirmations:
      store.customer_send_execution_final_review_overview_confirmations.length,
    generatedPackages:
      store
        .customer_send_execution_final_review_overview_confirmation_evidence_packages
        .length,
    sentReplies: store.sent_replies,
  };
  const evidencePackage = readPackage({ store, session });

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
    store
      .customer_send_execution_final_review_authorization_evidence_packages
      .length,
    before.authorizationEvidencePackages,
  );
  assert.equal(
    store.customer_send_execution_final_review_overview_confirmations.length,
    before.confirmations,
  );
  assert.equal(
    store
      .customer_send_execution_final_review_overview_confirmation_evidence_packages
      .length,
    before.generatedPackages,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(evidencePackage.customer_message_sent, false);
  assert.equal(evidencePackage.platform_write_performed, false);
  assert.equal(evidencePackage.platform_sync_performed, false);
  assert.equal(evidencePackage.customer_delivery_task_created, false);
  assert.equal(evidencePackage.customer_attachment_created, false);
  assert.equal(evidencePackage.access_link_created, false);
  assert.equal(evidencePackage.queue_record_created, false);
  assert.equal(evidencePackage.worker_started, false);
  assert.equal(evidencePackage.real_model_network_called, false);
  assert.equal(evidencePackage.real_training_started, false);
  assert.equal(evidencePackage.vector_store_written, false);
  assert.equal(evidencePackage.external_hooks_called, false);
});

test("final review overview confirmation evidence package module has no real execution code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewOverviewConfirmationEvidencePackage.js",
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
