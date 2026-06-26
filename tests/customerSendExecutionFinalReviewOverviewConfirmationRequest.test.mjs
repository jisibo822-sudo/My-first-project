import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses,
} from "../src/domain/customerSendExecutionFinalReviewOverviewConfirmationPreflight.js";
import {
  customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions,
  customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses,
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationRequests,
  recordCustomerSendExecutionFinalReviewOverviewConfirmationRequest,
} from "../src/domain/customerSendExecutionFinalReviewOverviewConfirmationRequest.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
} from "../src/domain/mockDataStore.js";

const CREATED_AT = "2026-01-18T02:00:00.000Z";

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

const readyStatus =
  customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
    .READY_FOR_FUTURE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT;

const createPreflightFixture = ({
  tenantId = "tenant_alpha",
  idSuffix = "ready",
  preflightStatus = readyStatus,
  failureReasons = [],
  riskItems = [],
  manualActions = [],
  auditLocked = true,
  executionLocked = true,
  sendLocked = true,
  checkStatus = "ready",
} = {}) => ({
  id: `customer_send_execution_final_review_overview_confirmation_preflight_${tenantId}_${idSuffix}`,
  customer_send_execution_final_review_overview_confirmation_preflight_id:
    `customer_send_execution_final_review_overview_confirmation_preflight_${tenantId}_${idSuffix}`,
  tenant_id: tenantId,
  customer_send_execution_final_review_overview_confirmation_evidence_package_id:
    `customer_send_execution_final_review_overview_confirmation_evidence_package_${tenantId}_${idSuffix}`,
  preflight_status: preflightStatus,
  failure_reasons: failureReasons,
  manual_actions_required: manualActions,
  evidence_steps: [],
  missing_steps: [],
  risk_items: riskItems,
  final_review_overview_confirmation_checks: [
    {
      check_key: "phase_2_54_fixture_check",
      check_status: checkStatus,
      detail: "Fixture check for Phase 2.55 request gate.",
      can_trigger_send: false,
      can_trigger_delivery: false,
      can_trigger_execution: false,
    },
  ],
  audit_lock: {
    locked: auditLocked,
    status: auditLocked
      ? "fixture_audit_locked"
      : "fixture_audit_lock_missing",
    acknowledged: auditLocked,
    label: "Fixture audit lock.",
  },
  execution_lock: {
    locked: executionLocked,
    status: executionLocked
      ? "fixture_execution_locked"
      : "fixture_execution_lock_missing",
    acknowledged: executionLocked,
    label: "Fixture execution lock.",
  },
  send_lock: {
    locked: sendLocked,
    status: sendLocked ? "fixture_send_locked" : "fixture_send_lock_missing",
    acknowledged: sendLocked,
    label: "Fixture send lock.",
  },
  generated_at: "2026-01-18T01:50:00.000Z",
  read_model_only: true,
  customer_send_execution_final_review_overview_confirmation_preflight_only:
    true,
  sendable_now: false,
  deliverable_now: false,
  executable_now: false,
});

const pushPreflightFixture = (store, options = {}) => {
  const preflight = createPreflightFixture(options);

  store.customer_send_execution_final_review_overview_confirmation_preflights.push(
    preflight,
  );

  return preflight;
};

const createSession = (store, tenantId = "tenant_alpha") =>
  login({
    store,
    tenantId,
    userId: tenantId === "tenant_alpha" ? "user_alpha_admin" : "user_beta_admin",
    roleIds: [tenantId === "tenant_alpha" ? "role_alpha_admin" : "role_beta_admin"],
  });

const recordRequest = ({
  store,
  session,
  preflight,
  decision =
    customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
      .REQUEST_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
  riskAcknowledged = true,
  decisionReason = "Fixture gate decision for Phase 2.55 only.",
} = {}) =>
  recordCustomerSendExecutionFinalReviewOverviewConfirmationRequest({
    context: session,
    store,
    customerSendExecutionFinalReviewOverviewConfirmationPreflightId:
      preflight
        .customer_send_execution_final_review_overview_confirmation_preflight_id,
    decision,
    decisionReason,
    riskAcknowledged,
    auditLockAcknowledged: true,
    executionLockAcknowledged: true,
    sendLockAcknowledged: true,
    createdAt: CREATED_AT,
    audit: auditToStore(store),
  }).request;

const readRequests = ({ store, session }) =>
  readTenantCustomerSendExecutionFinalReviewOverviewConfirmationRequests({
    context: session,
    store,
    finalReviewOverviewConfirmationPreflightGeneratedAt: CREATED_AT,
    audit: auditToStore(store),
  }).requests;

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

test("final review overview confirmation request decisions and statuses are gate-only", () => {
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions,
    ).sort(),
    [
      "block_customer_send_execution_final_review_overview_confirmation_preflight",
      "cancel_customer_send_execution_final_review_overview_confirmation_preflight",
      "request_customer_send_execution_final_review_overview_confirmation_authorization",
      "return_customer_send_execution_final_review_overview_confirmation_preflight",
    ],
  );
  assert.deepEqual(
    Object.values(
      customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses,
    ).sort(),
    [
      "blocked_before_customer_send_execution_final_review_overview_confirmation_authorization",
      "cancelled_before_customer_send_execution_final_review_overview_confirmation_authorization",
      "pending_customer_send_execution_final_review_overview_confirmation_authorization",
      "returned_before_customer_send_execution_final_review_overview_confirmation_authorization",
    ],
  );
});

test("final review overview confirmation requests are tenant-scoped for read and write", () => {
  const store = createMockDataStore();
  const alphaSession = createSession(store, "tenant_alpha");
  const betaSession = createSession(store, "tenant_beta");
  const alphaPreflight = pushPreflightFixture(store, {
    tenantId: "tenant_alpha",
    idSuffix: "alpha",
  });
  const betaPreflight = pushPreflightFixture(store, {
    tenantId: "tenant_beta",
    idSuffix: "beta",
  });

  const alphaRequest = recordRequest({
    store,
    session: alphaSession,
    preflight: alphaPreflight,
  });
  const betaRequest = recordRequest({
    store,
    session: betaSession,
    preflight: betaPreflight,
  });

  assert.equal(alphaRequest.tenant_id, "tenant_alpha");
  assert.equal(betaRequest.tenant_id, "tenant_beta");
  assert.deepEqual(
    readRequests({ store, session: alphaSession }).map(
      (request) =>
        request
          .customer_send_execution_final_review_overview_confirmation_request_id,
    ),
    [
      alphaRequest
        .customer_send_execution_final_review_overview_confirmation_request_id,
    ],
  );
  assert.equal(
    JSON.stringify(readRequests({ store, session: alphaSession })).includes(
      "tenant_beta",
    ),
    false,
  );
  assert.throws(
    () =>
      recordCustomerSendExecutionFinalReviewOverviewConfirmationRequest({
        context: alphaSession,
        store,
        customerSendExecutionFinalReviewOverviewConfirmationPreflightId:
          betaPreflight
            .customer_send_execution_final_review_overview_confirmation_preflight_id,
        decision:
          customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
            .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
        decisionReason: "Cross tenant write should be blocked.",
        createdAt: CREATED_AT,
        audit: auditToStore(store),
      }),
    /preflight was not found for the current tenant/,
  );
});

test("missing create or read permission is rejected", () => {
  const store = createMockDataStore();
  const preflight = pushPreflightFixture(store);
  const noWritePermissions = findById(
    store.roles,
    "role_alpha_admin",
  ).permissions.filter(
    (permission) =>
      permission !==
      permissions
        .WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
  );

  store.roles.push({
    id: "role_alpha_without_final_review_overview_confirmation_request_write",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Request Write",
    permissions: noWritePermissions,
  });
  store.users.push({
    id: "user_alpha_without_final_review_overview_confirmation_request_write",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Request Write",
    email:
      "alpha-without-final-review-overview-confirmation-request-write@example.test",
    phone: "",
    role_ids: [
      "role_alpha_without_final_review_overview_confirmation_request_write",
    ],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noWriteSession = login({
    store,
    tenantId: "tenant_alpha",
    userId:
      "user_alpha_without_final_review_overview_confirmation_request_write",
    roleIds: [
      "role_alpha_without_final_review_overview_confirmation_request_write",
    ],
  });

  assert.throws(
    () =>
      recordRequest({
        store,
        session: noWriteSession,
        preflight,
      }),
    /missing permission: customer_send_execution_final_review_overview_confirmation_requests:write/,
  );

  const session = createSession(store);
  recordRequest({ store, session, preflight });
  const noReadPermissions = findById(
    store.roles,
    "role_alpha_admin",
  ).permissions.filter(
    (permission) =>
      permission !==
      permissions
        .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
  );

  store.roles.push({
    id: "role_alpha_without_final_review_overview_confirmation_request_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Request Read",
    permissions: noReadPermissions,
  });
  store.users.push({
    id: "user_alpha_without_final_review_overview_confirmation_request_read",
    tenant_id: "tenant_alpha",
    name: "Alpha Without Final Review Overview Confirmation Request Read",
    email:
      "alpha-without-final-review-overview-confirmation-request-read@example.test",
    phone: "",
    role_ids: [
      "role_alpha_without_final_review_overview_confirmation_request_read",
    ],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const noReadSession = login({
    store,
    tenantId: "tenant_alpha",
    userId:
      "user_alpha_without_final_review_overview_confirmation_request_read",
    roleIds: [
      "role_alpha_without_final_review_overview_confirmation_request_read",
    ],
  });

  assert.throws(
    () => readRequests({ store, session: noReadSession }),
    /missing permission: customer_send_execution_final_review_overview_confirmation_requests:read/,
  );
});

test("ready Phase 2.54 preflight can create pending authorization request but remains non-sendable", () => {
  const store = createMockDataStore();
  const session = createSession(store);
  const preflight = pushPreflightFixture(store);
  const request = recordRequest({ store, session, preflight });

  assert.equal(
    request.request_status,
    customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
      .PENDING_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
  );
  assert.equal(request.failure_reasons.length, 0);
  assert.equal(request.risk_items.length, 0);
  assert.equal(request.manual_actions_required.length, 0);
  assert.equal(request.audit_lock.locked, true);
  assert.equal(request.execution_lock.locked, true);
  assert.equal(request.send_lock.locked, true);
  assert.equal(request.sendable_now, false);
  assert.equal(request.deliverable_now, false);
  assert.equal(request.executable_now, false);
  assert.equal(request.customer_message_sent, false);
  assert.equal(request.platform_write_performed, false);
  assert.equal(request.queue_record_created, false);
});

test("waiting incomplete blocked and risk preflights cannot pending but can return block or cancel", () => {
  const cases = [
    {
      label: "waiting",
      preflightStatus:
        customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
          .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REVIEW,
      decision:
        customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
          .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
      status:
        customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
          .RETURNED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
    },
    {
      label: "incomplete",
      preflightStatus:
        customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
          .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
      decision:
        customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
          .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
      status:
        customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
          .CANCELLED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
    },
    {
      label: "blocked",
      preflightStatus:
        customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
          .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
      decision:
        customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
      status:
        customerSendExecutionFinalReviewOverviewConfirmationRequestStatuses
          .BLOCKED_BEFORE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_AUTHORIZATION,
    },
  ];

  for (const item of cases) {
    const store = createMockDataStore();
    const session = createSession(store);
    const preflight = pushPreflightFixture(store, {
      idSuffix: item.label,
      preflightStatus: item.preflightStatus,
      riskItems:
        item.label === "blocked"
          ? [
              {
                risk_key: "fixture_blocked_risk",
                severity: "high",
                detail: "Fixture blocked risk.",
                source_step:
                  "customer_send_execution_final_review_overview_confirmation_preflight",
                can_trigger_send: false,
                can_trigger_delivery: false,
                can_trigger_execution: false,
              },
            ]
          : [],
    });

    assert.throws(
      () => recordRequest({ store, session, preflight }),
      /cannot request authorization until it is ready/,
      item.label,
    );

    const request = recordRequest({
      store,
      session,
      preflight,
      decision: item.decision,
    });

    assert.equal(request.request_status, item.status, item.label);
    assert.equal(request.sendable_now, false, item.label);
    assert.equal(request.deliverable_now, false, item.label);
    assert.equal(request.executable_now, false, item.label);
    assert.ok(request.blocking_or_return_reasons.length > 0, item.label);
  }
});

test("risk acknowledgement locks failure reasons risks manual actions and checks block pending", () => {
  const cases = [
    {
      label: "risk not acknowledged",
      options: {},
      riskAcknowledged: false,
      expectedReason: "risk_acknowledgement:missing",
    },
    {
      label: "audit lock missing",
      options: { auditLocked: false },
      expectedReason:
        "customer_send_execution_final_review_overview_confirmation_preflight_locks_missing",
    },
    {
      label: "execution lock missing",
      options: { executionLocked: false },
      expectedReason:
        "customer_send_execution_final_review_overview_confirmation_preflight_locks_missing",
    },
    {
      label: "send lock missing",
      options: { sendLocked: false },
      expectedReason:
        "customer_send_execution_final_review_overview_confirmation_preflight_locks_missing",
    },
    {
      label: "failure reasons present",
      options: {
        failureReasons: [
          {
            reason_key: "fixture_failure",
            severity: "high",
            detail: "Fixture failure.",
            source_step:
              "customer_send_execution_final_review_overview_confirmation_preflight",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ],
      },
      expectedReason:
        "customer_send_execution_final_review_overview_confirmation_preflight_failure_reasons_present",
    },
    {
      label: "risk items present",
      options: {
        riskItems: [
          {
            risk_key: "fixture_risk",
            severity: "high",
            detail: "Fixture risk.",
            source_step:
              "customer_send_execution_final_review_overview_confirmation_preflight",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ],
      },
      expectedReason:
        "customer_send_execution_final_review_overview_confirmation_preflight_risk_items_present",
    },
    {
      label: "manual actions present",
      options: {
        manualActions: [
          {
            action_key: "fixture_manual_action",
            action_status: "manual_review_required",
            detail: "Fixture manual action.",
            source_step:
              "customer_send_execution_final_review_overview_confirmation_preflight",
            can_trigger_send: false,
            can_trigger_delivery: false,
            can_trigger_execution: false,
          },
        ],
      },
      expectedReason:
        "customer_send_execution_final_review_overview_confirmation_preflight_manual_actions_present",
    },
    {
      label: "checks not satisfied",
      options: { checkStatus: "blocked" },
      expectedReason:
        "customer_send_execution_final_review_overview_confirmation_preflight_checks_not_satisfied",
    },
  ];

  for (const item of cases) {
    const store = createMockDataStore();
    const session = createSession(store);
    const preflight = pushPreflightFixture(store, {
      idSuffix: item.label.replaceAll(" ", "_"),
      ...item.options,
    });

    assert.throws(
      () =>
        recordRequest({
          store,
          session,
          preflight,
          riskAcknowledged: item.riskAcknowledged ?? true,
        }),
      /cannot request authorization until it is ready/,
      item.label,
    );

    const blocked = recordRequest({
      store,
      session,
      preflight,
      decision:
        customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
          .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
      riskAcknowledged: item.riskAcknowledged ?? true,
    });

    assert.equal(
      blocked.blocking_or_return_reasons.some(
        (reason) => reason.reason_key === item.expectedReason,
      ),
      true,
      item.label,
    );
    assert.equal(blocked.request_status.includes("blocked"), true, item.label);
  }
});

test("request return block and cancel write only gate records and audit without side effects", () => {
  const store = createMockDataStore();
  const session = createSession(store);
  const preflights = [
    pushPreflightFixture(store, { idSuffix: "pending" }),
    pushPreflightFixture(store, {
      idSuffix: "return",
      preflightStatus:
        customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
          .WAITING_FOR_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REVIEW,
    }),
    pushPreflightFixture(store, {
      idSuffix: "block",
      preflightStatus:
        customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
          .BLOCKED_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
    }),
    pushPreflightFixture(store, {
      idSuffix: "cancel",
      preflightStatus:
        customerSendExecutionFinalReviewOverviewConfirmationPreflightStatuses
          .INCOMPLETE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
    }),
  ];
  const before = {
    messages: store.messages.length,
    knowledge: JSON.stringify(store.knowledge_items),
    tenantConfigs: JSON.stringify(store.tenant_configs),
    finalReviewRequests:
      store.customer_send_execution_final_review_requests.length,
    finalReviewAuthorizations:
      store.customer_send_execution_final_review_authorizations.length,
    overviewConfirmationPreflights:
      store
        .customer_send_execution_final_review_overview_confirmation_preflights
        .length,
    sentReplies: store.sent_replies,
  };

  recordRequest({ store, session, preflight: preflights[0] });
  recordRequest({
    store,
    session,
    preflight: preflights[1],
    decision:
      customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
        .RETURN_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
  });
  recordRequest({
    store,
    session,
    preflight: preflights[2],
    decision:
      customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
        .BLOCK_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
  });
  recordRequest({
    store,
    session,
    preflight: preflights[3],
    decision:
      customerSendExecutionFinalReviewOverviewConfirmationRequestDecisions
        .CANCEL_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHT,
  });

  assert.equal(
    store.customer_send_execution_final_review_overview_confirmation_requests
      .length,
    4,
  );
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
      .customer_send_execution_final_review_overview_confirmation_preflights
      .length,
    before.overviewConfirmationPreflights,
  );
  assert.equal(store.sent_replies, before.sentReplies);
  assert.equal(
    store.audit_logs.some(
      (log) =>
        log.action ===
        "customer_send_execution_final_review_overview_confirmation_requests.recorded",
    ),
    true,
  );
});

test("final review overview confirmation requests expose no forbidden execution fields", () => {
  const store = createMockDataStore();
  const session = createSession(store);
  const preflight = pushPreflightFixture(store);
  const request = recordRequest({ store, session, preflight });
  const json = JSON.stringify(request);

  assert.doesNotMatch(
    json,
    /message_id|platform_message_id|delivery_id|queue_job_id|job_id|task_id|queue_id|platform_request_id|download_url|attachment_url|file_path|external_request_id|sent_at|delivered_at|queued_at|started_at|completed_at|effective_timestamp|effective_at/,
  );
  assertNoForbiddenFields(request);
});

test("final review overview confirmation request module has no real AI training vector hook file platform send or queue code", () => {
  const source = readFileSync(
    "src/domain/customerSendExecutionFinalReviewOverviewConfirmationRequest.js",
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
