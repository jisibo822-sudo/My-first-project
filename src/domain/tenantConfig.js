import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const merchantAiConfigDefaults = Object.freeze({
  shop_name: "Current merchant",
  industry: "not_configured",
  category: "not_configured",
  business_hours: "not_configured",
  address: "not_configured",
  service_scope: "not_configured",
  tone_style: "careful and staff-confirmed",
  forbidden_promises: Object.freeze([]),
  attention_notes: Object.freeze([]),
  auto_reply_enabled: false,
});

const configurableFields = Object.freeze([
  "shop_name",
  "industry",
  "category",
  "business_hours",
  "address",
  "service_scope",
  "tone_style",
  "forbidden_promises",
  "attention_notes",
  "auto_reply_enabled",
]);

const optionalTextFields = new Set([
  "industry",
  "category",
  "business_hours",
  "address",
  "service_scope",
  "tone_style",
]);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const normalizeOptionalString = (value, fallback) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : fallback;

const normalizeStringList = (value, fieldName) => {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new Error(`${fieldName} must be an array.`);
  }

  return value
    .filter((item) => typeof item === "string" && item.trim() !== "")
    .map((item) => item.trim());
};

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const findCurrentTenantRawConfig = ({ context, store }) =>
  recordsFor(store, "tenant_configs").find(
    (config) => config.tenant_id === context.tenant_id,
  ) ?? null;

const findCurrentTenant = ({ context, store }) =>
  recordsFor(store, "tenants").find((tenant) => tenant.id === context.tenant_id) ??
  null;

const normalizeConfigRecord = ({ context, tenant, config }) => {
  const source = config ?? {};
  const shopName = normalizeOptionalString(
    source.shop_name,
    tenant?.name ?? merchantAiConfigDefaults.shop_name,
  );

  return {
    id: source.id ?? "",
    tenant_id: context.tenant_id,
    shop_name: shopName,
    industry: normalizeOptionalString(
      source.industry,
      tenant?.industry ?? merchantAiConfigDefaults.industry,
    ),
    category: normalizeOptionalString(
      source.category,
      merchantAiConfigDefaults.category,
    ),
    business_hours: normalizeOptionalString(
      source.business_hours,
      merchantAiConfigDefaults.business_hours,
    ),
    address: normalizeOptionalString(source.address, merchantAiConfigDefaults.address),
    service_scope: normalizeOptionalString(
      source.service_scope,
      merchantAiConfigDefaults.service_scope,
    ),
    tone_style: normalizeOptionalString(
      source.tone_style,
      merchantAiConfigDefaults.tone_style,
    ),
    forbidden_promises: normalizeStringList(
      source.forbidden_promises,
      "forbidden_promises",
    ),
    attention_notes: normalizeStringList(source.attention_notes, "attention_notes"),
    auto_reply_enabled: source.auto_reply_enabled === true,
    updated_at: source.updated_at ?? "",
    source_status: config ? "configured" : "defaulted",
  };
};

const missingFactsFor = (config) =>
  [
    ["business_hours", "business hours"],
    ["address", "store address"],
    ["service_scope", "service scope"],
  ]
    .filter(([field]) => config[field] === merchantAiConfigDefaults[field])
    .map(([, label]) => label);

export const toMerchantAiContext = (config) => {
  const missing_facts = missingFactsFor(config);

  return {
    tenant_id: config.tenant_id,
    shop_name: config.shop_name,
    industry: config.industry,
    category: config.category,
    business_hours: config.business_hours,
    address: config.address,
    service_scope: config.service_scope,
    tone_style: config.tone_style,
    forbidden_promises: config.forbidden_promises,
    attention_notes: config.attention_notes,
    auto_reply_enabled: false,
    source_status: config.source_status,
    missing_facts,
    context_warnings: missing_facts.map(
      (fact) => `${fact} is not configured; do not invent it.`,
    ),
  };
};

export const readTenantMerchantAiConfig = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.READ_TENANT_CONFIGS,
    action: "tenant_configs.read_merchant_ai_config",
    resourceType: "tenant_configs",
    resourceId: "system_query",
    audit,
  });

  return normalizeConfigRecord({
    context: authenticatedContext,
    tenant: findCurrentTenant({ context: authenticatedContext, store }),
    config: findCurrentTenantRawConfig({ context: authenticatedContext, store }),
  });
};

export const readTenantMerchantAiContext = ({ context, store, audit }) =>
  toMerchantAiContext(readTenantMerchantAiConfig({ context, store, audit }));

export const updateTenantMerchantAiConfig = ({
  context,
  store,
  patch,
  updatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedUpdatedAt = requireString(updatedAt, "updatedAt");

  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new Error("patch is required.");
  }

  const configs = recordsFor(store, "tenant_configs");
  const existingConfig = findCurrentTenantRawConfig({
    context: authenticatedContext,
    store,
  });
  const resourceId =
    existingConfig?.id ??
    createScopedId("config", [authenticatedContext.tenant_id, configs.length + 1], configs);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_TENANT_CONFIGS,
    action: "tenant_configs.update_merchant_ai_config",
    resourceType: "tenant_configs",
    resourceId,
    record: existingConfig ?? undefined,
    audit,
  });

  const currentConfig = normalizeConfigRecord({
    context: authenticatedContext,
    tenant: findCurrentTenant({ context: authenticatedContext, store }),
    config: existingConfig,
  });
  const nextConfig = {
    ...currentConfig,
    id: resourceId,
    tenant_id: authenticatedContext.tenant_id,
    updated_at: normalizedUpdatedAt,
    source_status: "configured",
  };

  for (const field of configurableFields) {
    if (!(field in patch)) {
      continue;
    }

    if (field === "shop_name") {
      nextConfig.shop_name = requireString(patch[field], "shop_name");
    } else if (optionalTextFields.has(field)) {
      nextConfig[field] = normalizeOptionalString(
        patch[field],
        merchantAiConfigDefaults[field],
      );
    } else if (field === "forbidden_promises" || field === "attention_notes") {
      nextConfig[field] = normalizeStringList(patch[field], field);
    } else if (field === "auto_reply_enabled") {
      nextConfig.auto_reply_enabled = patch[field] === true;
    }
  }

  const persistedConfig = {
    id: nextConfig.id,
    tenant_id: nextConfig.tenant_id,
    shop_name: nextConfig.shop_name,
    industry: nextConfig.industry,
    category: nextConfig.category,
    address: nextConfig.address,
    business_hours: nextConfig.business_hours,
    service_scope: nextConfig.service_scope,
    tone_style: nextConfig.tone_style,
    forbidden_promises: nextConfig.forbidden_promises,
    attention_notes: nextConfig.attention_notes,
    auto_reply_enabled: false,
    updated_at: nextConfig.updated_at,
  };

  if (existingConfig) {
    Object.assign(existingConfig, persistedConfig);
  } else {
    configs.push(persistedConfig);
  }

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "tenant_configs.merchant_ai_config_updated",
    resource_type: "tenant_configs",
    resource_id: persistedConfig.id,
    detail: {
      updated_fields: configurableFields.filter((field) => field in patch),
      auto_reply_enabled: false,
      platform_message_sent: false,
      real_model_network_called: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    config: normalizeConfigRecord({
      context: authenticatedContext,
      tenant: findCurrentTenant({ context: authenticatedContext, store }),
      config: persistedConfig,
    }),
    merchant_ai_context: toMerchantAiContext(
      normalizeConfigRecord({
        context: authenticatedContext,
        tenant: findCurrentTenant({ context: authenticatedContext, store }),
        config: persistedConfig,
      }),
    ),
    platform_message_sent: false,
    automatic_send_allowed: false,
    real_model_network_called: false,
  };
};
