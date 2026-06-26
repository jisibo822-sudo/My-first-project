import test from "node:test";
import assert from "node:assert/strict";

import {
  authorizeProtectedOperation,
  canPerformProtectedOperation,
  createAuditLog,
  createLoginSession,
  createRole,
  createSessionContext,
  createTenant,
  createUsageRecord,
  createUser,
  permissions,
  roleTemplates,
  selectTenantRecords,
  tenantScopedResources,
} from "../src/domain/security.js";

const alphaAdminRole = createRole({
  id: "role_alpha_admin",
  tenant_id: "tenant_alpha",
  name: "Tenant Alpha Admin",
  permissions: roleTemplates.tenant_admin,
});

const alphaStaffRole = createRole({
  id: "role_alpha_staff",
  tenant_id: "tenant_alpha",
  name: "Tenant Alpha Staff",
  permissions: roleTemplates.staff,
});

const betaAdminRole = createRole({
  id: "role_beta_admin",
  tenant_id: "tenant_beta",
  name: "Tenant Beta Admin",
  permissions: roleTemplates.tenant_admin,
});

const alphaTenant = createTenant({
  id: "tenant_alpha",
  name: "Alpha Local Service",
});

const alphaAdminUser = createUser({
  id: "user_alpha_admin",
  tenant_id: "tenant_alpha",
  name: "Alpha Admin",
  role_ids: [alphaAdminRole.id],
});

const alphaStaffUser = createUser({
  id: "user_alpha_staff",
  tenant_id: "tenant_alpha",
  name: "Alpha Staff",
  role_ids: [alphaStaffRole.id],
});

const betaAdminUser = createUser({
  id: "user_beta_admin",
  tenant_id: "tenant_beta",
  name: "Beta Admin",
  role_ids: [betaAdminRole.id],
});

test("tenant-scoped resource list includes audit and usage foundations", () => {
  assert.ok(tenantScopedResources.includes("audit_logs"));
  assert.ok(tenantScopedResources.includes("usage_records"));
  assert.ok(tenantScopedResources.includes("users"));
  assert.ok(tenantScopedResources.includes("roles"));
  assert.ok(tenantScopedResources.includes("tenant_configs"));
  assert.ok(tenantScopedResources.includes("knowledge_items"));
  assert.ok(tenantScopedResources.includes("hook_results"));
  assert.ok(tenantScopedResources.includes("review_decisions"));
  assert.ok(tenantScopedResources.includes("learning_proposals"));
  assert.ok(tenantScopedResources.includes("learning_proposal_reviews"));
  assert.ok(tenantScopedResources.includes("change_previews"));
  assert.ok(tenantScopedResources.includes("learning_proposal_apply_requests"));
  assert.ok(
    tenantScopedResources.includes("learning_proposal_confirmation_decisions"),
  );
  assert.ok(tenantScopedResources.includes("learning_acceptance_snapshots"));
  assert.ok(tenantScopedResources.includes("learning_delivery_report_previews"));
  assert.ok(tenantScopedResources.includes("report_export_plans"));
  assert.ok(tenantScopedResources.includes("report_export_audit_evidence_packages"));
  assert.ok(tenantScopedResources.includes("report_export_execution_preflights"));
  assert.ok(tenantScopedResources.includes("report_export_execution_requests"));
  assert.ok(
    tenantScopedResources.includes(
      "report_export_authorization_evidence_snapshots",
    ),
  );
  assert.ok(tenantScopedResources.includes("report_export_handoff_overviews"));
  assert.ok(tenantScopedResources.includes("report_export_handoff_confirmations"));
  assert.ok(
    tenantScopedResources.includes("customer_delivery_method_confirmations"),
  );
  assert.ok(tenantScopedResources.includes("pre_send_review_confirmations"));
  assert.ok(tenantScopedResources.includes("customer_send_requests"));
  assert.ok(
    tenantScopedResources.includes("customer_send_authorization_decisions"),
  );
  assert.ok(
    tenantScopedResources.includes("customer_send_authorization_snapshots"),
  );
  assert.ok(tenantScopedResources.includes("customer_send_handoff_overviews"));
  assert.ok(
    tenantScopedResources.includes("customer_send_handoff_confirmations"),
  );
  assert.ok(
    tenantScopedResources.includes("customer_send_handoff_evidence_packages"),
  );
  assert.ok(tenantScopedResources.includes("customer_send_execution_preflights"));
  assert.ok(tenantScopedResources.includes("customer_send_execution_requests"));
  assert.ok(
    tenantScopedResources.includes(
      "customer_send_execution_final_review_authorization_evidence_packages",
    ),
  );
  assert.ok(
    tenantScopedResources.includes(
      "customer_send_execution_final_review_overview_confirmations",
    ),
  );
  assert.ok(
    tenantScopedResources.includes(
      "customer_send_execution_final_review_overview_confirmation_requests",
    ),
  );
});

test("session context rejects roles from another tenant", () => {
  assert.throws(
    () =>
      createSessionContext({
        tenant_id: "tenant_alpha",
        user_id: "user_alpha_admin",
        roles: [alphaAdminRole, betaAdminRole],
      }),
    /cannot cross tenant boundary/,
  );
});

test("login session creates authenticated current user and tenant context with audit entry", () => {
  const auditEvents = [];
  const session = createLoginSession({
    tenant: alphaTenant,
    user: alphaAdminUser,
    roles: [alphaAdminRole],
    session_id: "session_alpha_admin",
    audit: (event) => auditEvents.push(createAuditLog(event)),
  });

  assert.equal(session.authenticated, true);
  assert.equal(session.tenant_id, "tenant_alpha");
  assert.equal(session.user_id, "user_alpha_admin");
  assert.equal(session.tenant.name, "Alpha Local Service");
  assert.ok(session.permissions.includes(permissions.MANAGE_USERS));
  assert.ok(session.permissions.includes(permissions.WRITE_TENANT_CONFIGS));
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].action, "auth.login");
  assert.equal(auditEvents[0].resource_type, "users");
});

test("login session rejects users from another tenant", () => {
  assert.throws(
    () =>
      createLoginSession({
        tenant: alphaTenant,
        user: betaAdminUser,
        roles: [betaAdminRole],
      }),
    /cannot cross tenant boundary/,
  );
});

test("tenant record selection filters out other merchants and writes audit log", () => {
  const auditEvents = [];
  const session = createLoginSession({
    tenant: alphaTenant,
    user: alphaAdminUser,
    roles: [alphaAdminRole],
    session_id: "session_alpha_admin",
  });

  const records = [
    createUser({
      id: "user_alpha_admin",
      tenant_id: "tenant_alpha",
      name: "Alpha Admin",
      role_ids: [alphaAdminRole.id],
    }),
    createUser({
      id: "user_beta_admin",
      tenant_id: "tenant_beta",
      name: "Beta Admin",
      role_ids: [betaAdminRole.id],
    }),
  ];

  const visibleRecords = selectTenantRecords({
    records,
    context: session,
    permission: permissions.MANAGE_USERS,
    resourceType: "users",
    audit: (event) => auditEvents.push(createAuditLog(event)),
  });

  assert.deepEqual(
    visibleRecords.map((record) => record.id),
    ["user_alpha_admin"],
  );
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].tenant_id, "tenant_alpha");
  assert.equal(auditEvents[0].resource_type, "users");
});

test("tenant record selection requires an authenticated session", () => {
  const context = createSessionContext({
    tenant_id: "tenant_alpha",
    user_id: "user_alpha_admin",
    roles: [alphaAdminRole],
  });

  assert.throws(
    () =>
      selectTenantRecords({
        records: [],
        context,
        permission: permissions.MANAGE_USERS,
        resourceType: "users",
      }),
    /authenticated session is required/,
  );
});

test("protected operation allows admin and writes audit record", () => {
  const auditEvents = [];
  const session = createLoginSession({
    tenant: alphaTenant,
    user: alphaAdminUser,
    roles: [alphaAdminRole],
  });

  const result = authorizeProtectedOperation({
    context: session,
    permission: permissions.MANAGE_USERS,
    action: "users.invite",
    resourceType: "users",
    resourceId: "user_alpha_staff",
    record: alphaStaffUser,
    audit: (event) => auditEvents.push(createAuditLog(event)),
  });

  assert.equal(result.allowed, true);
  assert.equal(result.tenant_id, "tenant_alpha");
  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].action, "users.invite");
  assert.equal(auditEvents[0].tenant_id, "tenant_alpha");
});

test("protected operation denies missing permission and records denial audit", () => {
  const auditEvents = [];
  const session = createLoginSession({
    tenant: alphaTenant,
    user: alphaStaffUser,
    roles: [alphaStaffRole],
  });

  assert.equal(
    canPerformProtectedOperation({
      context: session,
      permission: permissions.MANAGE_USERS,
      resourceType: "users",
      record: alphaStaffUser,
    }),
    false,
  );

  assert.throws(
    () =>
      authorizeProtectedOperation({
        context: session,
        permission: permissions.MANAGE_USERS,
        action: "users.invite",
        resourceType: "users",
        resourceId: "user_alpha_staff",
        record: alphaStaffUser,
        audit: (event) => auditEvents.push(createAuditLog(event)),
      }),
    /missing permission: users:manage/,
  );

  assert.equal(auditEvents.length, 1);
  assert.equal(auditEvents[0].action, "users.invite.denied");
  assert.equal(auditEvents[0].detail.allowed, false);
});

test("staff role cannot read tenant usage without permission", () => {
  const session = createLoginSession({
    tenant: alphaTenant,
    user: alphaStaffUser,
    roles: [alphaStaffRole],
    session_id: "session_alpha_staff",
  });

  assert.throws(
    () =>
      selectTenantRecords({
        records: [],
        context: session,
        permission: permissions.READ_USAGE,
        resourceType: "usage_records",
      }),
    /missing permission: usage:read/,
  );
});

test("usage records require tenant_id and positive amount", () => {
  const usageRecord = createUsageRecord({
    tenant_id: "tenant_alpha",
    usage_type: "message_received",
    amount: 1,
  });

  assert.equal(usageRecord.tenant_id, "tenant_alpha");
  assert.equal(usageRecord.usage_type, "message_received");

  assert.throws(
    () =>
      createUsageRecord({
        tenant_id: "tenant_alpha",
        usage_type: "message_received",
        amount: 0,
      }),
    /positive number/,
  );
});
