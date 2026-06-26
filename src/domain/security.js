const TENANT_ID_PATTERN = /^tenant_[a-z0-9_-]+$/;
const RESOURCE_ID_PATTERN = /^[a-z]+_[a-z0-9_-]+$/;

export const permissions = Object.freeze({
  MANAGE_USERS: "users:manage",
  READ_CHANNELS: "channels:read",
  READ_CUSTOMERS: "customers:read",
  READ_CONVERSATIONS: "conversations:read",
  READ_MESSAGES: "messages:read",
  WRITE_MESSAGES: "messages:write",
  READ_REPLY_DRAFTS: "reply_drafts:read",
  WRITE_REPLY_DRAFTS: "reply_drafts:write",
  READ_REVIEW_DECISIONS: "review_decisions:read",
  WRITE_REVIEW_DECISIONS: "review_decisions:write",
  READ_LEARNING_PROPOSALS: "learning_proposals:read",
  WRITE_LEARNING_PROPOSALS: "learning_proposals:write",
  READ_LEARNING_PROPOSAL_REVIEWS: "learning_proposal_reviews:read",
  WRITE_LEARNING_PROPOSAL_REVIEWS: "learning_proposal_reviews:write",
  READ_CHANGE_PREVIEWS: "change_previews:read",
  WRITE_CHANGE_PREVIEWS: "change_previews:write",
  READ_LEARNING_PROPOSAL_APPLY_REQUESTS:
    "learning_proposal_apply_requests:read",
  WRITE_LEARNING_PROPOSAL_APPLY_REQUESTS:
    "learning_proposal_apply_requests:write",
  READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS:
    "learning_proposal_confirmation_decisions:read",
  WRITE_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS:
    "learning_proposal_confirmation_decisions:write",
  READ_LEARNING_EVIDENCE_PACKAGES: "learning_evidence_packages:read",
  READ_LEARNING_ACCEPTANCE_SNAPSHOTS: "learning_acceptance_snapshots:read",
  READ_LEARNING_DELIVERY_REPORT_PREVIEWS:
    "learning_delivery_report_previews:read",
  READ_REPORT_EXPORT_REQUESTS: "report_export_requests:read",
  WRITE_REPORT_EXPORT_REQUESTS: "report_export_requests:write",
  READ_REPORT_EXPORT_PLANS: "report_export_plans:read",
  READ_REPORT_EXPORT_PLAN_CONFIRMATIONS:
    "report_export_plan_confirmations:read",
  WRITE_REPORT_EXPORT_PLAN_CONFIRMATIONS:
    "report_export_plan_confirmations:write",
  READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES:
    "report_export_audit_evidence_packages:read",
  READ_REPORT_EXPORT_EXECUTION_PREFLIGHTS:
    "report_export_execution_preflights:read",
  READ_REPORT_EXPORT_EXECUTION_REQUESTS:
    "report_export_execution_requests:read",
  WRITE_REPORT_EXPORT_EXECUTION_REQUESTS:
    "report_export_execution_requests:write",
  READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS:
    "report_export_execution_authorizations:read",
  WRITE_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS:
    "report_export_execution_authorizations:write",
  READ_REPORT_EXPORT_AUTHORIZATION_EVIDENCE_SNAPSHOTS:
    "report_export_authorization_evidence_snapshots:read",
  READ_REPORT_EXPORT_HANDOFF_OVERVIEWS:
    "report_export_handoff_overviews:read",
  READ_REPORT_EXPORT_HANDOFF_CONFIRMATIONS:
    "report_export_handoff_confirmations:read",
  WRITE_REPORT_EXPORT_HANDOFF_CONFIRMATIONS:
    "report_export_handoff_confirmations:write",
  READ_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS:
    "customer_delivery_method_confirmations:read",
  WRITE_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS:
    "customer_delivery_method_confirmations:write",
  READ_CUSTOMER_DELIVERY_METHOD_EVIDENCE_PACKAGES:
    "customer_delivery_method_evidence_packages:read",
  READ_PRE_SEND_REVIEW_CONFIRMATIONS:
    "pre_send_review_confirmations:read",
  WRITE_PRE_SEND_REVIEW_CONFIRMATIONS:
    "pre_send_review_confirmations:write",
  READ_PRE_SEND_REVIEW_EVIDENCE_PACKAGES:
    "pre_send_review_evidence_packages:read",
  READ_CUSTOMER_SEND_REQUESTS: "customer_send_requests:read",
  WRITE_CUSTOMER_SEND_REQUESTS: "customer_send_requests:write",
  READ_CUSTOMER_SEND_AUTHORIZATION_DECISIONS:
    "customer_send_authorization_decisions:read",
  WRITE_CUSTOMER_SEND_AUTHORIZATION_DECISIONS:
    "customer_send_authorization_decisions:write",
  READ_CUSTOMER_SEND_AUTHORIZATION_SNAPSHOTS:
    "customer_send_authorization_snapshots:read",
  READ_CUSTOMER_SEND_HANDOFF_OVERVIEWS:
    "customer_send_handoff_overviews:read",
  READ_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS:
    "customer_send_handoff_confirmations:read",
  WRITE_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS:
    "customer_send_handoff_confirmations:write",
  READ_CUSTOMER_SEND_HANDOFF_EVIDENCE_PACKAGES:
    "customer_send_handoff_evidence_packages:read",
  READ_CUSTOMER_SEND_EXECUTION_PREFLIGHTS:
    "customer_send_execution_preflights:read",
  READ_CUSTOMER_SEND_EXECUTION_REQUESTS:
    "customer_send_execution_requests:read",
  WRITE_CUSTOMER_SEND_EXECUTION_REQUESTS:
    "customer_send_execution_requests:write",
  READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS:
    "customer_send_execution_authorization_decisions:read",
  WRITE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS:
    "customer_send_execution_authorization_decisions:write",
  READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_EVIDENCE_PACKAGES:
    "customer_send_execution_authorization_evidence_packages:read",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_OVERVIEWS:
    "customer_send_execution_final_overviews:read",
  READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATIONS:
    "customer_send_execution_overview_confirmations:read",
  WRITE_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATIONS:
    "customer_send_execution_overview_confirmations:write",
  READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES:
    "customer_send_execution_overview_confirmation_evidence_packages:read",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_PREFLIGHTS:
    "customer_send_execution_final_review_preflights:read",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS:
    "customer_send_execution_final_review_requests:read",
  WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS:
    "customer_send_execution_final_review_requests:write",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS:
    "customer_send_execution_final_review_authorizations:read",
  WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS:
    "customer_send_execution_final_review_authorizations:write",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_EVIDENCE_PACKAGES:
    "customer_send_execution_final_review_authorization_evidence_packages:read",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEWS:
    "customer_send_execution_final_review_overviews:read",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS:
    "customer_send_execution_final_review_overview_confirmations:read",
  WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS:
    "customer_send_execution_final_review_overview_confirmations:write",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES:
    "customer_send_execution_final_review_overview_confirmation_evidence_packages:read",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHTS:
    "customer_send_execution_final_review_overview_confirmation_preflights:read",
  READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS:
    "customer_send_execution_final_review_overview_confirmation_requests:read",
  WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS:
    "customer_send_execution_final_review_overview_confirmation_requests:write",
  READ_HOOK_RESULTS: "hook_results:read",
  WRITE_HOOK_RESULTS: "hook_results:write",
  READ_LOW_RISK_INTENT_ALLOWLISTS: "low_risk_intent_allowlists:read",
  WRITE_LOW_RISK_INTENT_ALLOWLISTS: "low_risk_intent_allowlists:write",
  READ_AUTO_REPLY_SWITCH_REQUESTS: "auto_reply_switch_requests:read",
  WRITE_AUTO_REPLY_SWITCH_REQUESTS: "auto_reply_switch_requests:write",
  READ_MANUAL_PRIORITY_MARKS: "manual_priority_marks:read",
  WRITE_MANUAL_PRIORITY_MARKS: "manual_priority_marks:write",
  READ_AUTO_REPLY_AUDIT_SNAPSHOTS: "auto_reply_audit_snapshots:read",
  READ_KNOWLEDGE_ITEMS: "knowledge_items:read",
  WRITE_KNOWLEDGE_ITEMS: "knowledge_items:write",
  READ_SPEECH_SAMPLES: "speech_samples:read",
  WRITE_SPEECH_SAMPLES: "speech_samples:write",
  READ_MERCHANT_TONE_PROFILES: "merchant_tone_profiles:read",
  WRITE_MERCHANT_TONE_PROFILES: "merchant_tone_profiles:write",
  READ_TENANT_CONFIGS: "tenant_configs:read",
  WRITE_TENANT_CONFIGS: "tenant_configs:write",
  READ_AUDIT_LOGS: "audit_logs:read",
  READ_USAGE: "usage:read",
  WRITE_USAGE: "usage:write",
});

export const tenantScopedResources = Object.freeze([
  "users",
  "roles",
  "staff_profiles",
  "channels",
  "customers",
  "conversations",
  "messages",
  "reply_drafts",
  "review_decisions",
  "learning_proposals",
  "learning_proposal_reviews",
  "change_previews",
  "learning_proposal_apply_requests",
  "learning_proposal_confirmation_decisions",
  "learning_evidence_packages",
  "learning_acceptance_snapshots",
  "learning_delivery_report_previews",
  "report_export_requests",
  "report_export_plans",
  "report_export_plan_confirmations",
  "report_export_audit_evidence_packages",
  "report_export_execution_preflights",
  "report_export_execution_requests",
  "report_export_execution_authorizations",
  "report_export_authorization_evidence_snapshots",
  "report_export_handoff_overviews",
  "report_export_handoff_confirmations",
  "customer_delivery_method_confirmations",
  "customer_delivery_method_evidence_packages",
  "pre_send_review_confirmations",
  "pre_send_review_evidence_packages",
  "customer_send_requests",
  "customer_send_authorization_decisions",
  "customer_send_authorization_snapshots",
  "customer_send_handoff_overviews",
  "customer_send_handoff_confirmations",
  "customer_send_handoff_evidence_packages",
  "customer_send_execution_preflights",
  "customer_send_execution_requests",
  "customer_send_execution_authorization_decisions",
  "customer_send_execution_authorization_evidence_packages",
  "customer_send_execution_final_overviews",
  "customer_send_execution_overview_confirmations",
  "customer_send_execution_overview_confirmation_evidence_packages",
  "customer_send_execution_final_review_preflights",
  "customer_send_execution_final_review_requests",
  "customer_send_execution_final_review_authorizations",
  "customer_send_execution_final_review_authorization_evidence_packages",
  "customer_send_execution_final_review_overviews",
  "customer_send_execution_final_review_overview_confirmations",
  "customer_send_execution_final_review_overview_confirmation_evidence_packages",
  "customer_send_execution_final_review_overview_confirmation_preflights",
  "customer_send_execution_final_review_overview_confirmation_requests",
  "tenant_configs",
  "knowledge_items",
  "speech_samples",
  "merchant_tone_profiles",
  "ai_suggestions",
  "ai_reply_references",
  "hook_results",
  "low_risk_intent_allowlists",
  "auto_reply_switch_requests",
  "manual_priority_marks",
  "auto_reply_audit_snapshots",
  "sent_replies",
  "audit_logs",
  "usage_records",
]);

export const roleTemplates = Object.freeze({
  tenant_admin: Object.freeze([
    permissions.MANAGE_USERS,
    permissions.READ_CHANNELS,
    permissions.READ_CUSTOMERS,
    permissions.READ_CONVERSATIONS,
    permissions.READ_MESSAGES,
    permissions.WRITE_MESSAGES,
    permissions.READ_REPLY_DRAFTS,
    permissions.WRITE_REPLY_DRAFTS,
    permissions.READ_REVIEW_DECISIONS,
    permissions.WRITE_REVIEW_DECISIONS,
    permissions.READ_LEARNING_PROPOSALS,
    permissions.WRITE_LEARNING_PROPOSALS,
    permissions.READ_LEARNING_PROPOSAL_REVIEWS,
    permissions.WRITE_LEARNING_PROPOSAL_REVIEWS,
    permissions.READ_CHANGE_PREVIEWS,
    permissions.WRITE_CHANGE_PREVIEWS,
    permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
    permissions.WRITE_LEARNING_PROPOSAL_APPLY_REQUESTS,
    permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
    permissions.WRITE_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
    permissions.READ_LEARNING_EVIDENCE_PACKAGES,
    permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
    permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
    permissions.READ_REPORT_EXPORT_REQUESTS,
    permissions.WRITE_REPORT_EXPORT_REQUESTS,
    permissions.READ_REPORT_EXPORT_PLANS,
    permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
    permissions.WRITE_REPORT_EXPORT_PLAN_CONFIRMATIONS,
    permissions.READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES,
    permissions.READ_REPORT_EXPORT_EXECUTION_PREFLIGHTS,
    permissions.READ_REPORT_EXPORT_EXECUTION_REQUESTS,
    permissions.WRITE_REPORT_EXPORT_EXECUTION_REQUESTS,
    permissions.READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
    permissions.WRITE_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
    permissions.READ_REPORT_EXPORT_AUTHORIZATION_EVIDENCE_SNAPSHOTS,
    permissions.READ_REPORT_EXPORT_HANDOFF_OVERVIEWS,
    permissions.READ_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
    permissions.WRITE_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
    permissions.READ_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS,
    permissions.WRITE_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS,
    permissions.READ_CUSTOMER_DELIVERY_METHOD_EVIDENCE_PACKAGES,
    permissions.READ_PRE_SEND_REVIEW_CONFIRMATIONS,
    permissions.WRITE_PRE_SEND_REVIEW_CONFIRMATIONS,
    permissions.READ_PRE_SEND_REVIEW_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_REQUESTS,
    permissions.WRITE_CUSTOMER_SEND_REQUESTS,
    permissions.READ_CUSTOMER_SEND_AUTHORIZATION_DECISIONS,
    permissions.WRITE_CUSTOMER_SEND_AUTHORIZATION_DECISIONS,
    permissions.READ_CUSTOMER_SEND_AUTHORIZATION_SNAPSHOTS,
    permissions.READ_CUSTOMER_SEND_HANDOFF_OVERVIEWS,
    permissions.READ_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS,
    permissions.WRITE_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS,
    permissions.READ_CUSTOMER_SEND_HANDOFF_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_PREFLIGHTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_REQUESTS,
    permissions.WRITE_CUSTOMER_SEND_EXECUTION_REQUESTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS,
    permissions.WRITE_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_OVERVIEWS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATIONS,
    permissions.WRITE_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATIONS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_PREFLIGHTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    permissions.WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    permissions.WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEWS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS,
    permissions
      .WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHTS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
    permissions
      .WRITE_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
    permissions.READ_HOOK_RESULTS,
    permissions.WRITE_HOOK_RESULTS,
    permissions.READ_LOW_RISK_INTENT_ALLOWLISTS,
    permissions.WRITE_LOW_RISK_INTENT_ALLOWLISTS,
    permissions.READ_AUTO_REPLY_SWITCH_REQUESTS,
    permissions.WRITE_AUTO_REPLY_SWITCH_REQUESTS,
    permissions.READ_MANUAL_PRIORITY_MARKS,
    permissions.READ_AUTO_REPLY_AUDIT_SNAPSHOTS,
    permissions.WRITE_MANUAL_PRIORITY_MARKS,
    permissions.READ_KNOWLEDGE_ITEMS,
    permissions.WRITE_KNOWLEDGE_ITEMS,
    permissions.READ_SPEECH_SAMPLES,
    permissions.WRITE_SPEECH_SAMPLES,
    permissions.READ_MERCHANT_TONE_PROFILES,
    permissions.WRITE_MERCHANT_TONE_PROFILES,
    permissions.READ_TENANT_CONFIGS,
    permissions.WRITE_TENANT_CONFIGS,
    permissions.READ_AUDIT_LOGS,
    permissions.READ_USAGE,
    permissions.WRITE_USAGE,
  ]),
  staff: Object.freeze([
    permissions.READ_CHANNELS,
    permissions.READ_CUSTOMERS,
    permissions.READ_CONVERSATIONS,
    permissions.READ_MESSAGES,
    permissions.WRITE_MESSAGES,
    permissions.READ_REPLY_DRAFTS,
    permissions.WRITE_REPLY_DRAFTS,
    permissions.READ_REVIEW_DECISIONS,
    permissions.WRITE_REVIEW_DECISIONS,
    permissions.READ_LEARNING_PROPOSALS,
    permissions.READ_LEARNING_PROPOSAL_REVIEWS,
    permissions.READ_CHANGE_PREVIEWS,
    permissions.READ_LEARNING_PROPOSAL_APPLY_REQUESTS,
    permissions.READ_LEARNING_PROPOSAL_CONFIRMATION_DECISIONS,
    permissions.READ_LEARNING_EVIDENCE_PACKAGES,
    permissions.READ_LEARNING_ACCEPTANCE_SNAPSHOTS,
    permissions.READ_LEARNING_DELIVERY_REPORT_PREVIEWS,
    permissions.READ_REPORT_EXPORT_REQUESTS,
    permissions.READ_REPORT_EXPORT_PLANS,
    permissions.READ_REPORT_EXPORT_PLAN_CONFIRMATIONS,
    permissions.READ_REPORT_EXPORT_AUDIT_EVIDENCE_PACKAGES,
    permissions.READ_REPORT_EXPORT_EXECUTION_PREFLIGHTS,
    permissions.READ_REPORT_EXPORT_EXECUTION_REQUESTS,
    permissions.READ_REPORT_EXPORT_EXECUTION_AUTHORIZATIONS,
    permissions.READ_REPORT_EXPORT_AUTHORIZATION_EVIDENCE_SNAPSHOTS,
    permissions.READ_REPORT_EXPORT_HANDOFF_OVERVIEWS,
    permissions.READ_REPORT_EXPORT_HANDOFF_CONFIRMATIONS,
    permissions.READ_CUSTOMER_DELIVERY_METHOD_CONFIRMATIONS,
    permissions.READ_CUSTOMER_DELIVERY_METHOD_EVIDENCE_PACKAGES,
    permissions.READ_PRE_SEND_REVIEW_CONFIRMATIONS,
    permissions.READ_PRE_SEND_REVIEW_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_REQUESTS,
    permissions.READ_CUSTOMER_SEND_AUTHORIZATION_DECISIONS,
    permissions.READ_CUSTOMER_SEND_AUTHORIZATION_SNAPSHOTS,
    permissions.READ_CUSTOMER_SEND_HANDOFF_OVERVIEWS,
    permissions.READ_CUSTOMER_SEND_HANDOFF_CONFIRMATIONS,
    permissions.READ_CUSTOMER_SEND_HANDOFF_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_PREFLIGHTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_REQUESTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_DECISIONS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_AUTHORIZATION_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_OVERVIEWS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATIONS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_PREFLIGHTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_REQUESTS,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATIONS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_AUTHORIZATION_EVIDENCE_PACKAGES,
    permissions.READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEWS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATIONS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_EVIDENCE_PACKAGES,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_PREFLIGHTS,
    permissions
      .READ_CUSTOMER_SEND_EXECUTION_FINAL_REVIEW_OVERVIEW_CONFIRMATION_REQUESTS,
    permissions.READ_HOOK_RESULTS,
    permissions.WRITE_HOOK_RESULTS,
    permissions.READ_LOW_RISK_INTENT_ALLOWLISTS,
    permissions.READ_AUTO_REPLY_SWITCH_REQUESTS,
    permissions.READ_MANUAL_PRIORITY_MARKS,
    permissions.READ_AUTO_REPLY_AUDIT_SNAPSHOTS,
    permissions.WRITE_MANUAL_PRIORITY_MARKS,
    permissions.READ_KNOWLEDGE_ITEMS,
    permissions.WRITE_KNOWLEDGE_ITEMS,
    permissions.READ_SPEECH_SAMPLES,
    permissions.READ_MERCHANT_TONE_PROFILES,
    permissions.READ_TENANT_CONFIGS,
  ]),
});

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const ensureTenantId = (tenantId) => {
  const normalizedTenantId = requireString(tenantId, "tenant_id");

  if (!TENANT_ID_PATTERN.test(normalizedTenantId)) {
    throw new Error("tenant_id must use the tenant_<slug> format.");
  }

  return normalizedTenantId;
};

const ensureResourceId = (id, fieldName = "id") => {
  const normalizedId = requireString(id, fieldName);

  if (!RESOURCE_ID_PATTERN.test(normalizedId)) {
    throw new Error(`${fieldName} must use a typed slug format.`);
  }

  return normalizedId;
};

const ensureTenantResource = (resourceType) => {
  const normalizedResourceType = requireString(resourceType, "resource_type");

  if (!tenantScopedResources.includes(normalizedResourceType)) {
    throw new Error(`${normalizedResourceType} is not a tenant-scoped resource.`);
  }

  return normalizedResourceType;
};

const unique = (values) => [...new Set(values)];

export const createTenant = ({ id, name, industry = "", status = "active" }) => ({
  id: ensureTenantId(id),
  name: requireString(name, "name"),
  industry,
  status,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

export const createRole = ({ id, tenant_id, name, permissions: rolePermissions }) => ({
  id: ensureResourceId(id),
  tenant_id: ensureTenantId(tenant_id),
  name: requireString(name, "name"),
  permissions: unique(rolePermissions ?? []),
});

export const createUser = ({
  id,
  tenant_id,
  name,
  email = "",
  phone = "",
  role_ids = [],
  status = "active",
}) => ({
  id: ensureResourceId(id),
  tenant_id: ensureTenantId(tenant_id),
  name: requireString(name, "name"),
  email,
  phone,
  role_ids: unique(role_ids),
  status,
  created_at: new Date().toISOString(),
});

const createAuditEvent = ({
  context,
  action,
  resource_type,
  resource_id,
  detail = {},
}) => ({
  tenant_id: context.tenant_id,
  user_id: context.user_id,
  action,
  resource_type,
  resource_id,
  detail,
});

export const createSessionContext = ({ tenant_id, user_id, roles }) => {
  const normalizedRoles = roles ?? [];

  if (normalizedRoles.length === 0) {
    throw new Error("at least one role is required.");
  }

  for (const role of normalizedRoles) {
    assertTenantMatch(role, tenant_id, "roles");
  }

  return {
    tenant_id: ensureTenantId(tenant_id),
    user_id: ensureResourceId(user_id, "user_id"),
    permissions: unique(normalizedRoles.flatMap((role) => role.permissions)),
    role_ids: normalizedRoles.map((role) => role.id),
  };
};

export const createLoginSession = ({
  tenant,
  user,
  roles,
  session_id = `session_${crypto.randomUUID()}`,
  authenticated_at = new Date().toISOString(),
  ip = "",
  user_agent = "",
  audit,
}) => {
  if (!tenant || typeof tenant !== "object") {
    throw new Error("tenant is required.");
  }

  if (!user || typeof user !== "object") {
    throw new Error("user is required.");
  }

  const tenantId = ensureTenantId(tenant.id);
  assertTenantMatch(user, tenantId, "users");

  if (user.status !== "active") {
    throw new Error("only active users can log in.");
  }

  const context = createSessionContext({
    tenant_id: tenantId,
    user_id: user.id,
    roles,
  });

  const userRoleIds = new Set(user.role_ids ?? []);

  for (const roleId of context.role_ids) {
    if (!userRoleIds.has(roleId)) {
      throw new Error("login roles must be assigned to the user.");
    }
  }

  const session = {
    ...context,
    authenticated: true,
    authenticated_at,
    session_id: ensureResourceId(session_id, "session_id"),
    ip,
    user_agent,
    tenant: {
      id: tenantId,
      name: requireString(tenant.name, "tenant.name"),
      status: tenant.status ?? "active",
    },
    user: {
      id: context.user_id,
      name: requireString(user.name, "user.name"),
      status: user.status,
    },
  };

  audit?.(
    createAuditEvent({
      context: session,
      action: "auth.login",
      resource_type: "users",
      resource_id: session.user_id,
      detail: {
        session_id: session.session_id,
        role_ids: session.role_ids,
      },
    }),
  );

  return session;
};

export const requireAuthenticatedContext = (context) => {
  if (!context || context.authenticated !== true) {
    throw new Error("authenticated session is required.");
  }

  return {
    ...context,
    tenant_id: ensureTenantId(context.tenant_id),
    user_id: ensureResourceId(context.user_id, "user_id"),
    session_id: ensureResourceId(context.session_id, "session_id"),
    permissions: unique(context.permissions ?? []),
    role_ids: unique(context.role_ids ?? []),
  };
};

export const hasPermission = (context, permission) =>
  context.permissions.includes(requireString(permission, "permission"));

export const requirePermission = (context, permission) => {
  if (!hasPermission(context, permission)) {
    throw new Error(`missing permission: ${permission}`);
  }
};

export const assertTenantMatch = (record, tenantId, resourceType) => {
  ensureTenantResource(resourceType);

  if (!record || typeof record !== "object") {
    throw new Error("record is required.");
  }

  const expectedTenantId = ensureTenantId(tenantId);
  const actualTenantId = ensureTenantId(record.tenant_id);

  if (actualTenantId !== expectedTenantId) {
    throw new Error(`${resourceType} cannot cross tenant boundary.`);
  }
};

export const canPerformProtectedOperation = ({
  context,
  permission,
  resourceType,
  record,
}) => {
  try {
    const authenticatedContext = requireAuthenticatedContext(context);

    ensureTenantResource(resourceType);

    if (record) {
      assertTenantMatch(record, authenticatedContext.tenant_id, resourceType);
    }

    return hasPermission(authenticatedContext, permission);
  } catch {
    return false;
  }
};

export const authorizeProtectedOperation = ({
  context,
  permission,
  action,
  resourceType,
  resourceId,
  record,
  audit,
}) => {
  const normalizedAction = requireString(action, "action");
  const normalizedResourceType = ensureTenantResource(resourceType);
  const normalizedResourceId = ensureResourceId(
    resourceId ?? record?.id ?? "system_operation",
    "resource_id",
  );
  const authenticatedContext = requireAuthenticatedContext(context);

  const auditAttempt = (allowed, reason = "") => {
    audit?.(
      createAuditEvent({
        context: authenticatedContext,
        action: allowed ? normalizedAction : `${normalizedAction}.denied`,
        resource_type: normalizedResourceType,
        resource_id: normalizedResourceId,
        detail: {
          allowed,
          permission,
          reason,
        },
      }),
    );
  };

  try {
    if (record) {
      assertTenantMatch(record, authenticatedContext.tenant_id, normalizedResourceType);
    }

    requirePermission(authenticatedContext, permission);
  } catch (error) {
    auditAttempt(false, error.message);
    throw error;
  }

  auditAttempt(true);

  return {
    allowed: true,
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: normalizedAction,
    resource_type: normalizedResourceType,
    resource_id: normalizedResourceId,
  };
};

export const selectTenantRecords = ({
  records,
  context,
  permission,
  resourceType,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedResourceType = ensureTenantResource(resourceType);

  requirePermission(authenticatedContext, permission);

  const visibleRecords = records.filter((record) => {
    assertTenantMatch(record, record.tenant_id, normalizedResourceType);
    return record.tenant_id === authenticatedContext.tenant_id;
  });

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: `${normalizedResourceType}.select`,
    resource_type: normalizedResourceType,
    resource_id: "system_query",
    detail: { count: visibleRecords.length },
  });

  return visibleRecords;
};

export const createAuditLog = ({
  tenant_id,
  user_id,
  action,
  resource_type,
  resource_id,
  detail = {},
  ip = "",
}) => ({
  id: `audit_${crypto.randomUUID()}`,
  tenant_id: ensureTenantId(tenant_id),
  user_id: ensureResourceId(user_id, "user_id"),
  action: requireString(action, "action"),
  resource_type: ensureTenantResource(resource_type),
  resource_id: ensureResourceId(resource_id, "resource_id"),
  detail,
  ip,
  created_at: new Date().toISOString(),
});

export const createUsageRecord = ({
  tenant_id,
  usage_type,
  amount,
  model_cost = 0,
  occurred_at = new Date().toISOString(),
}) => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("amount must be a positive number.");
  }

  if (!Number.isFinite(model_cost) || model_cost < 0) {
    throw new Error("model_cost must be zero or greater.");
  }

  return {
    id: `usage_${crypto.randomUUID()}`,
    tenant_id: ensureTenantId(tenant_id),
    usage_type: requireString(usage_type, "usage_type"),
    amount,
    model_cost,
    occurred_at,
  };
};
