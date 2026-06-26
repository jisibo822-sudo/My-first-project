import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  buildMockRetrievalContext,
  buildMockRetrievalContextForConversation,
  createKnowledgeItem,
  knowledgeItemCategories,
  knowledgeItemStatuses,
  mockRetrievalMetadata,
  readTenantAiAvailableContext,
  readTenantKnowledgeBase,
  updateKnowledgeItem,
} from "../src/domain/knowledge.js";
import { createLoginSession, permissions } from "../src/domain/security.js";
import {
  appendAuditEvent,
  createMockDataStore,
  readTenantKnowledgeItems,
} from "../src/domain/mockDataStore.js";

const findById = (records, id) => records.find((record) => record.id === id);

const login = ({ store, tenantId, userId, roleIds }) => {
  const tenant = findById(store.tenants, tenantId);
  const user = findById(store.users, userId);
  const roles = roleIds.map((roleId) => findById(store.roles, roleId));

  return createLoginSession({
    tenant,
    user,
    roles,
    session_id: `session_${userId}`,
    audit: (event) => appendAuditEvent(store, event),
  });
};

const auditToStore = (store) => (event) => appendAuditEvent(store, event);

test("knowledge item reads are tenant-scoped", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const alphaItems = readTenantKnowledgeItems({ context: alphaSession, store });
  const betaItems = readTenantKnowledgeItems({ context: betaSession, store });

  assert.deepEqual(
    alphaItems.map((item) => item.id).sort(),
    ["knowledge_alpha_after_sales_policy", "knowledge_alpha_booking_slots"],
  );
  assert.deepEqual(
    betaItems.map((item) => item.id),
    ["knowledge_beta_beauty_booking"],
  );
  assert.equal(
    alphaItems.some((item) => item.tenant_id === "tenant_beta"),
    false,
  );
});

test("knowledge item creation writes only to the current tenant mock store", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const item = createKnowledgeItem({
    context: alphaSession,
    store,
    category: knowledgeItemCategories.LOCATION_HOURS,
    title: "Parking reminder",
    sourceTitle: "Store visit FAQ",
    content: "Tell customers that parking availability must be confirmed by staff.",
    status: knowledgeItemStatuses.ACTIVE,
    tags: ["parking", "booking"],
    updatedAt: "2026-01-01T13:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(item.tenant_id, "tenant_alpha");
  assert.equal(item.category, "location_hours");
  assert.equal(item.type, "location_hours");
  assert.equal(item.source_title, "Store visit FAQ");
  assert.equal(item.status, "active");
  assert.equal(item.created_by_user_id, "user_alpha_admin");
  assert.equal(item.updated_by_user_id, "user_alpha_admin");
  assert.deepEqual(item.tags, ["parking", "booking"]);
  assert.equal(
    readTenantKnowledgeItems({ context: alphaSession, store }).some(
      (record) => record.id === item.id,
    ),
    true,
  );
  assert.equal(
    readTenantKnowledgeItems({ context: betaSession, store }).some(
      (record) => record.id === item.id,
    ),
    false,
  );
});

test("knowledge item edit is tenant-scoped and preserves Phase 4.1 fields", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const updated = updateKnowledgeItem({
    context: alphaSession,
    store,
    knowledgeItemId: "knowledge_alpha_booking_slots",
    patch: {
      category: knowledgeItemCategories.PRICING,
      title: "Booking price boundary",
      source_title: "Pricing notes",
      content: "Staff must confirm booking prices before quoting them.",
      status: knowledgeItemStatuses.DRAFT,
      tags: ["booking", "pricing"],
    },
    updatedAt: "2026-01-01T14:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(updated.tenant_id, "tenant_alpha");
  assert.equal(updated.category, "pricing");
  assert.equal(updated.type, "pricing");
  assert.equal(updated.title, "Booking price boundary");
  assert.equal(updated.source_title, "Pricing notes");
  assert.equal(updated.status, "draft");
  assert.equal(updated.enabled, false);
  assert.equal(updated.updated_by_user_id, "user_alpha_admin");
  assert.deepEqual(updated.tags, ["booking", "pricing"]);
  assert.throws(
    () =>
      updateKnowledgeItem({
        context: betaSession,
        store,
        knowledgeItemId: "knowledge_alpha_booking_slots",
        patch: { title: "Cross tenant edit" },
        audit: auditToStore(store),
      }),
    /knowledge item was not found for the current tenant/,
  );
  assert.equal(
    readTenantKnowledgeItems({ context: betaSession, store })[0].title,
    "Beauty service reservation",
  );
});

test("FAQ knowledge item create edit and read expose question answer aliases and keywords", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const created = createKnowledgeItem({
    context: alphaSession,
    store,
    category: knowledgeItemCategories.FAQ,
    question: "Can customers change a booking time?",
    answer:
      "Tell customers that staff will check the schedule before confirming a changed booking time.",
    aliases: ["reschedule booking", "change appointment"],
    keywords: ["booking", "reschedule"],
    sourceTitle: "Booking FAQ",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T15:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(created.title, "Can customers change a booking time?");
  assert.equal(
    created.content,
    "Tell customers that staff will check the schedule before confirming a changed booking time.",
  );
  assert.equal(created.question, "Can customers change a booking time?");
  assert.match(created.answer, /staff will check the schedule/);
  assert.deepEqual(created.aliases, ["reschedule booking", "change appointment"]);
  assert.deepEqual(created.keywords, ["booking", "reschedule"]);

  const edited = updateKnowledgeItem({
    context: alphaSession,
    store,
    knowledgeItemId: created.id,
    patch: {
      question: "Can customers reschedule?",
      answer: "Staff must verify schedule capacity before confirming a reschedule.",
      aliases: ["move my booking"],
      keywords: ["reschedule", "availability"],
      status: knowledgeItemStatuses.DRAFT,
    },
    updatedAt: "2026-01-01T15:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(edited.question, "Can customers reschedule?");
  assert.equal(
    edited.answer,
    "Staff must verify schedule capacity before confirming a reschedule.",
  );
  assert.deepEqual(edited.aliases, ["move my booking"]);
  assert.deepEqual(edited.keywords, ["reschedule", "availability"]);
  assert.equal(edited.status, "draft");
  assert.equal(edited.updated_by_user_id, "user_alpha_admin");

  const readModel = readTenantKnowledgeBase({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const modelItem = readModel.items.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.equal(modelItem.question, "Can customers reschedule?");
  assert.match(modelItem.answer_summary, /Staff must verify schedule capacity/);
  assert.deepEqual(modelItem.aliases, ["move my booking"]);
  assert.deepEqual(modelItem.keywords, ["reschedule", "availability"]);
  assert.equal(modelItem.usable_for_ai, false);
});

test("service item create edit and read expose service structure tenant-scoped", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const created = createKnowledgeItem({
    context: alphaSession,
    store,
    category: knowledgeItemCategories.SERVICE_ITEM,
    serviceName: "Home appliance cleaning",
    serviceAliases: ["appliance clean", "deep clean service"],
    keywords: ["cleaning", "appliance"],
    serviceDescription:
      "Staff can explain the cleaning service scope, then confirm availability.",
    applicableScope: "Local bookings within the merchant service area.",
    durationOrProcess:
      "Staff confirms the appliance type, schedule, and process before promising details.",
    sourceTitle: "Service catalog",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T16:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(created.tenant_id, "tenant_alpha");
  assert.equal(created.category, "service_item");
  assert.equal(created.title, "Home appliance cleaning");
  assert.equal(created.service_name, "Home appliance cleaning");
  assert.deepEqual(created.service_aliases, [
    "appliance clean",
    "deep clean service",
  ]);
  assert.deepEqual(created.keywords, ["cleaning", "appliance"]);
  assert.match(created.service_description, /cleaning service scope/);
  assert.equal(
    created.applicable_scope,
    "Local bookings within the merchant service area.",
  );
  assert.match(created.duration_or_process, /Staff confirms/);
  assert.equal(created.source_title, "Service catalog");

  const edited = updateKnowledgeItem({
    context: alphaSession,
    store,
    knowledgeItemId: created.id,
    patch: {
      service_name: "Home appliance deep cleaning",
      service_aliases: ["appliance deep clean"],
      keywords: ["deep-cleaning", "booking"],
      service_description:
        "Explain the deep cleaning service only from merchant-provided details.",
      applicable_scope: "Only staff-confirmed local service addresses.",
      duration_or_process: "Staff confirms item count before scheduling.",
      status: knowledgeItemStatuses.DRAFT,
    },
    updatedAt: "2026-01-01T16:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(edited.title, "Home appliance deep cleaning");
  assert.equal(edited.service_name, "Home appliance deep cleaning");
  assert.deepEqual(edited.service_aliases, ["appliance deep clean"]);
  assert.deepEqual(edited.keywords, ["deep-cleaning", "booking"]);
  assert.match(edited.service_description, /merchant-provided details/);
  assert.equal(edited.applicable_scope, "Only staff-confirmed local service addresses.");
  assert.equal(edited.duration_or_process, "Staff confirms item count before scheduling.");
  assert.equal(edited.status, "draft");
  assert.equal(edited.updated_by_user_id, "user_alpha_admin");

  const readModel = readTenantKnowledgeBase({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const modelItem = readModel.items.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.equal(modelItem.service_name, "Home appliance deep cleaning");
  assert.deepEqual(modelItem.service_aliases, ["appliance deep clean"]);
  assert.match(modelItem.service_description_summary, /merchant-provided details/);
  assert.equal(modelItem.applicable_scope, "Only staff-confirmed local service addresses.");
  assert.equal(modelItem.duration_or_process, "Staff confirms item count before scheduling.");
  assert.equal(modelItem.usable_for_ai, false);
  assert.equal(
    readTenantKnowledgeItems({ context: betaSession, store }).some(
      (record) => record.id === created.id,
    ),
    false,
  );
  assert.throws(
    () =>
      updateKnowledgeItem({
        context: betaSession,
        store,
        knowledgeItemId: created.id,
        patch: { service_name: "Cross tenant service edit" },
        audit: auditToStore(store),
      }),
    /knowledge item was not found for the current tenant/,
  );
});

test("address hours create edit and read expose location structure tenant-scoped", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const created = createKnowledgeItem({
    context: alphaSession,
    store,
    category: knowledgeItemCategories.LOCATION_HOURS,
    locationName: "Alpha Main Store",
    address: "88 Demo Road, 2F",
    businessHours: "09:00-18:00 Monday-Friday",
    addressAliases: ["main store", "demo road shop"],
    keywords: ["address", "hours", "opening"],
    holidayHoursNote: "Holiday hours must be confirmed by staff.",
    exceptionNote: "Temporary closures must be verified before replying.",
    contactHint: "Ask staff if the customer needs route details.",
    sourceTitle: "Store address and hours",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T17:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(created.tenant_id, "tenant_alpha");
  assert.equal(created.category, "location_hours");
  assert.equal(created.title, "Alpha Main Store");
  assert.equal(created.content, "88 Demo Road, 2F 09:00-18:00 Monday-Friday");
  assert.equal(created.location_name, "Alpha Main Store");
  assert.equal(created.address, "88 Demo Road, 2F");
  assert.equal(created.business_hours, "09:00-18:00 Monday-Friday");
  assert.deepEqual(created.address_aliases, ["main store", "demo road shop"]);
  assert.deepEqual(created.keywords, ["address", "hours", "opening"]);
  assert.match(created.holiday_hours_note, /Holiday hours/);
  assert.match(created.exception_note, /Temporary closures/);
  assert.match(created.contact_hint, /route details/);

  const edited = updateKnowledgeItem({
    context: alphaSession,
    store,
    knowledgeItemId: created.id,
    patch: {
      location_name: "Alpha Demo Road Store",
      address: "88 Demo Road, Floor 3",
      business_hours: "10:00-19:00 daily",
      address_aliases: ["demo road", "alpha address"],
      keywords: ["address", "business-hours"],
      holiday_hours_note: "Holiday hours require manual confirmation.",
      exception_note: "Weather closures require staff verification.",
      contact_hint: "Staff can share route guidance after confirming.",
      status: knowledgeItemStatuses.DRAFT,
    },
    updatedAt: "2026-01-01T17:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(edited.title, "Alpha Demo Road Store");
  assert.equal(edited.location_name, "Alpha Demo Road Store");
  assert.equal(edited.address, "88 Demo Road, Floor 3");
  assert.equal(edited.business_hours, "10:00-19:00 daily");
  assert.equal(edited.content, "88 Demo Road, Floor 3 10:00-19:00 daily");
  assert.deepEqual(edited.address_aliases, ["demo road", "alpha address"]);
  assert.deepEqual(edited.keywords, ["address", "business-hours"]);
  assert.equal(edited.status, "draft");
  assert.equal(edited.updated_by_user_id, "user_alpha_admin");

  const readModel = readTenantKnowledgeBase({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const modelItem = readModel.items.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.equal(modelItem.location_name, "Alpha Demo Road Store");
  assert.equal(modelItem.address, "88 Demo Road, Floor 3");
  assert.equal(modelItem.business_hours, "10:00-19:00 daily");
  assert.deepEqual(modelItem.address_aliases, ["demo road", "alpha address"]);
  assert.match(modelItem.address_hours_summary, /88 Demo Road/);
  assert.equal(modelItem.usable_for_ai, false);
  assert.equal(
    readTenantKnowledgeItems({ context: betaSession, store }).some(
      (record) => record.id === created.id,
    ),
    false,
  );
  assert.throws(
    () =>
      updateKnowledgeItem({
        context: betaSession,
        store,
        knowledgeItemId: created.id,
        patch: { address: "Cross tenant address edit" },
        audit: auditToStore(store),
      }),
    /knowledge item was not found for the current tenant/,
  );
});

test("pricing create edit and read expose merchant-configured price structure tenant-scoped", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const created = createKnowledgeItem({
    context: alphaSession,
    store,
    category: knowledgeItemCategories.PRICING,
    priceItemName: "Standard cleaning package",
    priceAliases: ["cleaning package", "standard package price"],
    priceAmountText: "Merchant configured reference: from 199 yuan.",
    priceScope: "Applies only to staff-confirmed local standard cleaning orders.",
    includedItems: ["basic cleaning", "staff confirmation"],
    excludedItems: ["extra parts", "non-standard service"],
    priceNote:
      "This is a merchant-provided explanation only; staff must confirm before quoting.",
    keywords: ["price", "package", "cleaning"],
    sourceTitle: "Pricing notes",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T18:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(created.tenant_id, "tenant_alpha");
  assert.equal(created.category, "pricing");
  assert.equal(created.title, "Standard cleaning package");
  assert.equal(created.price_item_name, "Standard cleaning package");
  assert.deepEqual(created.price_aliases, [
    "cleaning package",
    "standard package price",
  ]);
  assert.equal(
    created.price_amount_text,
    "Merchant configured reference: from 199 yuan.",
  );
  assert.match(created.price_scope, /staff-confirmed local/);
  assert.deepEqual(created.included_items, ["basic cleaning", "staff confirmation"]);
  assert.deepEqual(created.excluded_items, ["extra parts", "non-standard service"]);
  assert.match(created.price_note, /merchant-provided explanation/);

  const edited = updateKnowledgeItem({
    context: alphaSession,
    store,
    knowledgeItemId: created.id,
    patch: {
      price_item_name: "Standard cleaning package price",
      price_aliases: ["standard fee"],
      price_amount_text: "Merchant configured reference: 199-299 yuan.",
      price_scope: "Only applies after staff confirms service scope.",
      included_items: ["standard cleaning"],
      excluded_items: ["extra travel fee"],
      price_note: "Do not promise discounts or final totals without staff review.",
      keywords: ["price", "fee"],
      status: knowledgeItemStatuses.DRAFT,
    },
    updatedAt: "2026-01-01T18:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(edited.title, "Standard cleaning package price");
  assert.equal(edited.price_item_name, "Standard cleaning package price");
  assert.deepEqual(edited.price_aliases, ["standard fee"]);
  assert.equal(
    edited.price_amount_text,
    "Merchant configured reference: 199-299 yuan.",
  );
  assert.equal(edited.price_scope, "Only applies after staff confirms service scope.");
  assert.deepEqual(edited.included_items, ["standard cleaning"]);
  assert.deepEqual(edited.excluded_items, ["extra travel fee"]);
  assert.match(edited.price_note, /Do not promise discounts/);
  assert.equal(edited.status, "draft");
  assert.equal(edited.updated_by_user_id, "user_alpha_admin");

  const readModel = readTenantKnowledgeBase({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const modelItem = readModel.items.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.equal(modelItem.price_item_name, "Standard cleaning package price");
  assert.deepEqual(modelItem.price_aliases, ["standard fee"]);
  assert.equal(
    modelItem.price_amount_text,
    "Merchant configured reference: 199-299 yuan.",
  );
  assert.equal(modelItem.price_scope, "Only applies after staff confirms service scope.");
  assert.match(modelItem.price_summary, /199-299 yuan/);
  assert.equal(modelItem.usable_for_ai, false);
  assert.equal(
    readTenantKnowledgeItems({ context: betaSession, store }).some(
      (record) => record.id === created.id,
    ),
    false,
  );
  assert.throws(
    () =>
      updateKnowledgeItem({
        context: betaSession,
        store,
        knowledgeItemId: created.id,
        patch: { price_amount_text: "Cross tenant price edit" },
        audit: auditToStore(store),
      }),
    /knowledge item was not found for the current tenant/,
  );
});

test("promotion create edit and read expose merchant-configured promotion structure tenant-scoped", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const created = createKnowledgeItem({
    context: alphaSession,
    store,
    category: knowledgeItemCategories.PROMOTION,
    promotionName: "Spring cleaning promotion",
    promotionAliases: ["spring deal", "cleaning coupon"],
    promotionSummary:
      "Merchant configured promotion: staff may mention the spring cleaning offer after checking eligibility.",
    promotionTerms:
      "Only staff-confirmed standard cleaning bookings can use this promotion.",
    validityText: "Valid while the merchant keeps this knowledge item active.",
    applicableScope: "Local standard cleaning customers after staff verification.",
    promotionNote:
      "Explanation basis only; do not generate coupons or promise automatic discounts.",
    keywords: ["promotion", "discount", "cleaning"],
    sourceTitle: "Promotion notes",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T19:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(created.tenant_id, "tenant_alpha");
  assert.equal(created.category, "promotion");
  assert.equal(created.title, "Spring cleaning promotion");
  assert.equal(created.promotion_name, "Spring cleaning promotion");
  assert.deepEqual(created.promotion_aliases, [
    "spring deal",
    "cleaning coupon",
  ]);
  assert.match(created.promotion_summary, /spring cleaning offer/);
  assert.match(created.promotion_terms, /staff-confirmed standard cleaning/);
  assert.match(created.validity_text, /knowledge item active/);
  assert.match(created.applicable_scope, /staff verification/);
  assert.match(created.promotion_note, /do not generate coupons/);

  const edited = updateKnowledgeItem({
    context: alphaSession,
    store,
    knowledgeItemId: created.id,
    patch: {
      promotion_name: "Spring cleaning activity",
      promotion_aliases: ["spring activity"],
      promotion_summary:
        "Merchant configured promotion explanation for staff-verified bookings.",
      promotion_terms: "Applies only after staff confirms activity conditions.",
      validity_text: "Validity must be confirmed by staff before replying.",
      applicable_scope: "Only local standard bookings after manual verification.",
      promotion_note: "No automatic coupon, discount, or activity activation.",
      keywords: ["activity", "coupon"],
      status: knowledgeItemStatuses.DRAFT,
    },
    updatedAt: "2026-01-01T19:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(edited.title, "Spring cleaning activity");
  assert.equal(edited.promotion_name, "Spring cleaning activity");
  assert.deepEqual(edited.promotion_aliases, ["spring activity"]);
  assert.match(edited.promotion_summary, /staff-verified bookings/);
  assert.match(edited.promotion_terms, /activity conditions/);
  assert.match(edited.validity_text, /confirmed by staff/);
  assert.equal(
    edited.applicable_scope,
    "Only local standard bookings after manual verification.",
  );
  assert.match(edited.promotion_note, /No automatic coupon/);
  assert.equal(edited.status, "draft");
  assert.equal(edited.updated_by_user_id, "user_alpha_admin");

  const readModel = readTenantKnowledgeBase({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const modelItem = readModel.items.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.equal(modelItem.promotion_name, "Spring cleaning activity");
  assert.deepEqual(modelItem.promotion_aliases, ["spring activity"]);
  assert.match(modelItem.promotion_terms, /activity conditions/);
  assert.match(modelItem.promotion_evidence_summary, /staff-verified/);
  assert.equal(modelItem.usable_for_ai, false);
  assert.equal(
    readTenantKnowledgeItems({ context: betaSession, store }).some(
      (record) => record.id === created.id,
    ),
    false,
  );
  assert.throws(
    () =>
      updateKnowledgeItem({
        context: betaSession,
        store,
        knowledgeItemId: created.id,
        patch: { promotion_summary: "Cross tenant promotion edit" },
        audit: auditToStore(store),
      }),
    /knowledge item was not found for the current tenant/,
  );
});

test("after-sales policy create edit and read expose merchant-configured policy structure tenant-scoped", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const betaSession = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const created = createKnowledgeItem({
    context: alphaSession,
    store,
    category: knowledgeItemCategories.AFTER_SALES_POLICY,
    afterSalesPolicyName: "Repair and refund handling policy",
    afterSalesAliases: ["repair handling", "refund process"],
    policySummary:
      "Merchant configured policy: staff explains only the after-sales handling boundary after checking records.",
    policyScope:
      "Applies only to staff-verifiable current tenant service records.",
    requiredMaterials: ["order record", "issue description"],
    timeLimitText: "Time limits must be verified by staff before replying.",
    handlingProcess:
      "Staff verifies the order record and issue description before explaining next handling steps.",
    contactHint: "Staff confirms the proper after-sales contact path.",
    policyNote:
      "Explanation basis only; do not promise refunds, exchanges, compensation, responsibility, or platform actions.",
    keywords: ["after_sales", "refund", "repair"],
    sourceTitle: "After-sales policy notes",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T20:00:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(created.tenant_id, "tenant_alpha");
  assert.equal(created.category, "after_sales_policy");
  assert.equal(created.title, "Repair and refund handling policy");
  assert.equal(
    created.after_sales_policy_name,
    "Repair and refund handling policy",
  );
  assert.deepEqual(created.after_sales_aliases, [
    "repair handling",
    "refund process",
  ]);
  assert.match(created.policy_summary, /after-sales handling boundary/);
  assert.match(created.policy_scope, /staff-verifiable/);
  assert.deepEqual(created.required_materials, [
    "order record",
    "issue description",
  ]);
  assert.match(created.time_limit_text, /verified by staff/);
  assert.match(created.handling_process, /Staff verifies/);
  assert.match(created.contact_hint, /contact path/);
  assert.match(created.policy_note, /Explanation basis only/);

  const edited = updateKnowledgeItem({
    context: alphaSession,
    store,
    knowledgeItemId: created.id,
    patch: {
      after_sales_policy_name: "Manual after-sales verification policy",
      after_sales_aliases: ["manual after-sales"],
      policy_summary:
        "Merchant configured policy explanation for manually verified after-sales questions.",
      policy_scope: "Only applies after staff confirms current tenant records.",
      required_materials: ["booking record"],
      time_limit_text: "Current time limits require staff confirmation.",
      handling_process:
        "Staff checks records, confirms materials, and then drafts a cautious handling explanation.",
      contact_hint: "Use staff-confirmed after-sales contact guidance.",
      policy_note:
        "No refund, exchange, compensation, responsibility decision, ticket, or platform action is promised.",
      keywords: ["after_sales", "manual"],
      status: knowledgeItemStatuses.DRAFT,
    },
    updatedAt: "2026-01-01T20:10:00.000Z",
    audit: auditToStore(store),
  });

  assert.equal(edited.title, "Manual after-sales verification policy");
  assert.equal(
    edited.after_sales_policy_name,
    "Manual after-sales verification policy",
  );
  assert.deepEqual(edited.after_sales_aliases, ["manual after-sales"]);
  assert.match(edited.policy_summary, /manually verified/);
  assert.equal(
    edited.policy_scope,
    "Only applies after staff confirms current tenant records.",
  );
  assert.deepEqual(edited.required_materials, ["booking record"]);
  assert.match(edited.handling_process, /cautious handling explanation/);
  assert.equal(edited.status, "draft");
  assert.equal(edited.updated_by_user_id, "user_alpha_admin");

  const readModel = readTenantKnowledgeBase({
    context: alphaSession,
    store,
    audit: auditToStore(store),
  });
  const modelItem = readModel.items.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.equal(
    modelItem.after_sales_policy_name,
    "Manual after-sales verification policy",
  );
  assert.deepEqual(modelItem.after_sales_aliases, ["manual after-sales"]);
  assert.match(modelItem.policy_summary, /manually verified/);
  assert.match(
    modelItem.after_sales_policy_evidence_summary,
    /manually verified/,
  );
  assert.equal(modelItem.usable_for_ai, false);
  assert.equal(
    readTenantKnowledgeItems({ context: betaSession, store }).some(
      (record) => record.id === created.id,
    ),
    false,
  );
  assert.throws(
    () =>
      updateKnowledgeItem({
        context: betaSession,
        store,
        knowledgeItemId: created.id,
        patch: { policy_summary: "Cross tenant after-sales edit" },
        audit: auditToStore(store),
      }),
    /knowledge item was not found for the current tenant/,
  );
});

test("knowledge read model exposes category source status and AI available basis", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const knowledgeBase = readTenantKnowledgeBase({
    context: session,
    store,
    audit: auditToStore(store),
  });
  const aiAvailableContext = readTenantAiAvailableContext({
    context: session,
    store,
    audit: auditToStore(store),
  });

  assert.equal(knowledgeBase.tenant_id, "tenant_alpha");
  assert.deepEqual(knowledgeBase.categories, [
    "faq",
    "service_item",
    "location_hours",
    "pricing",
    "promotion",
    "after_sales_policy",
  ]);
  assert.equal(knowledgeBase.items[0].category, "faq");
  assert.equal(knowledgeBase.items[0].source_title, "Booking FAQ");
  assert.equal(knowledgeBase.items[0].status, "active");
  assert.equal(
    knowledgeBase.items[0].question,
    "Can I book or reserve a time?",
  );
  assert.match(knowledgeBase.items[0].answer_summary, /Acknowledge the booking/);
  assert.deepEqual(knowledgeBase.items[0].aliases, [
    "Can I book tomorrow?",
    "reservation time",
    "available time slots",
  ]);
  assert.deepEqual(knowledgeBase.items[0].keywords, [
    "booking",
    "reservation",
    "availability",
  ]);
  assert.equal(knowledgeBase.items[0].usable_for_ai, true);
  assert.equal(aiAvailableContext.tenant_id, "tenant_alpha");
  assert.equal(aiAvailableContext.knowledge_items.length, 2);
  assert.equal(aiAvailableContext.merchant_variables.shop_name, "Alpha Local Service");
  assert.ok(
    aiAvailableContext.boundary_notes.some((note) =>
      note.includes("do not override knowledge facts"),
    ),
  );
  assert.equal(aiAvailableContext.mock_read_model_only, true);
  assert.equal(aiAvailableContext.vector_store_used, false);
  assert.equal(aiAvailableContext.training_used, false);
  assert.equal(aiAvailableContext.real_model_network_called, false);
  assert.equal(aiAvailableContext.hooks_called, false);
  assert.equal(aiAvailableContext.platform_message_sent, false);
});

test("mock retrieval returns deterministic context sources with source metadata", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });

  const context = buildMockRetrievalContext({
    context: session,
    store,
    conversationText: "Customer wants to ask about after-sales and refund handling.",
    tags: ["after_sales"],
    audit: auditToStore(store),
  });

  assert.equal(context.tenant_id, "tenant_alpha");
  assert.equal(context.provider, mockRetrievalMetadata.provider);
  assert.equal(context.embedding_used, false);
  assert.equal(context.vector_store_used, false);
  assert.equal(context.real_model_network_called, false);
  assert.equal(context.doubao_api_called, false);
  const afterSalesSource = context.context_sources.find(
    (source) => source.knowledge_item_id === "knowledge_alpha_after_sales_policy",
  );

  assert.ok(context.context_sources.length > 0);
  assert.ok(afterSalesSource);
  assert.equal(afterSalesSource.source_type, "knowledge_item");
  assert.equal(
    afterSalesSource.knowledge_item_id,
    "knowledge_alpha_after_sales_policy",
  );
  assert.equal(afterSalesSource.tenant_id, "tenant_alpha");
  assert.equal(afterSalesSource.title, "After-sales handling boundary");
  assert.equal(afterSalesSource.category, "after_sales_policy");
  assert.equal(
    afterSalesSource.knowledge_category,
    "after_sales_policy",
  );
  assert.equal(
    afterSalesSource.matched_policy_name,
    "After-sales handling boundary",
  );
  assert.match(afterSalesSource.matched_policy_summary, /merchant-configured/);
  assert.match(afterSalesSource.matched_policy_scope, /current tenant/);
  assert.deepEqual(afterSalesSource.matched_required_materials, [
    "order or booking record",
    "customer issue description",
  ]);
  assert.match(afterSalesSource.matched_handling_process, /verify the order/);
  assert.match(afterSalesSource.match_reason, /after-sales/);
  assert.equal(afterSalesSource.source_title, "After-sales policy");
  assert.equal(afterSalesSource.status, "active");
  assert.ok(afterSalesSource.tags.includes("after_sales"));
  assert.ok(
    afterSalesSource.matched_terms.includes("after_sales") ||
      afterSalesSource.matched_terms.includes("after_sales_policy_intent"),
  );
  assert.ok(afterSalesSource.relevance_score > 0);
  assert.match(afterSalesSource.content_excerpt, /verify|after-sales/i);
});

test("mock retrieval returns service item context source evidence", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_beta",
    userId: "user_beta_admin",
    roleIds: ["role_beta_admin"],
  });

  const context = buildMockRetrievalContext({
    context: session,
    store,
    conversationText: "Customer wants a beauty facial care service reservation.",
    tags: ["beauty"],
    audit: auditToStore(store),
  });
  const source = context.context_sources.find(
    (item) => item.knowledge_item_id === "knowledge_beta_beauty_booking",
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "service_item");
  assert.equal(source.matched_service_name, "Beauty facial care");
  assert.match(source.matched_service_description, /Facial care consultation/);
  assert.equal(source.matched_scope, "Beauty reservations for current tenant customers.");
  assert.match(source.match_reason, /service item/);
  assert.equal(source.source_title, "Beauty service reservation guide");
  assert.equal(source.status, "active");
  assert.deepEqual(source.service_aliases, [
    "beauty service",
    "facial care",
    "skin care reservation",
  ]);
  assert.ok(source.relevance_score > 0);
});

test("mock retrieval returns address hours context source evidence", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const created = createKnowledgeItem({
    context: session,
    store,
    category: knowledgeItemCategories.LOCATION_HOURS,
    locationName: "Alpha Main Store",
    address: "88 Demo Road, 2F",
    businessHours: "09:00-18:00 Monday-Friday",
    addressAliases: ["main store", "demo road shop"],
    keywords: ["address", "business-hours"],
    sourceTitle: "Store address and hours",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T17:20:00.000Z",
    audit: auditToStore(store),
  });

  const context = buildMockRetrievalContext({
    context: session,
    store,
    conversationText: "客户问门店地址在哪里，几点开门？",
    tags: ["address"],
    audit: auditToStore(store),
  });
  const source = context.context_sources.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "location_hours");
  assert.equal(source.matched_location_name, "Alpha Main Store");
  assert.equal(source.matched_address, "88 Demo Road, 2F");
  assert.equal(source.matched_business_hours, "09:00-18:00 Monday-Friday");
  assert.match(source.match_reason, /address|business-hours/);
  assert.equal(source.source_title, "Store address and hours");
  assert.equal(source.status, "active");
  assert.deepEqual(source.address_aliases, ["main store", "demo road shop"]);
  assert.ok(source.matched_terms.includes("address_hours_intent"));
  assert.ok(source.relevance_score > 0);
  assert.equal(
    context.context_sources.some((item) => item.tenant_id === "tenant_beta"),
    false,
  );
});

test("mock retrieval returns pricing context source evidence without calculating prices", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const created = createKnowledgeItem({
    context: session,
    store,
    category: knowledgeItemCategories.PRICING,
    priceItemName: "Standard cleaning package",
    priceAliases: ["cleaning package", "standard package price"],
    priceAmountText: "Merchant configured reference: from 199 yuan.",
    priceScope: "Applies only to staff-confirmed local standard cleaning orders.",
    includedItems: ["basic cleaning"],
    excludedItems: ["extra parts"],
    priceNote:
      "Merchant explanation only; staff must confirm before quoting final price.",
    keywords: ["price", "package", "cleaning"],
    sourceTitle: "Pricing notes",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T18:20:00.000Z",
    audit: auditToStore(store),
  });

  const context = buildMockRetrievalContext({
    context: session,
    store,
    conversationText: "How much is the standard cleaning package price?",
    tags: ["price"],
    audit: auditToStore(store),
  });
  const source = context.context_sources.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "pricing");
  assert.equal(source.matched_price_item_name, "Standard cleaning package");
  assert.equal(
    source.matched_price_amount_text,
    "Merchant configured reference: from 199 yuan.",
  );
  assert.equal(
    source.matched_price_scope,
    "Applies only to staff-confirmed local standard cleaning orders.",
  );
  assert.match(source.match_reason, /pricing|price/);
  assert.equal(source.source_title, "Pricing notes");
  assert.equal(source.status, "active");
  assert.deepEqual(source.price_aliases, [
    "cleaning package",
    "standard package price",
  ]);
  assert.deepEqual(source.included_items, ["basic cleaning"]);
  assert.deepEqual(source.excluded_items, ["extra parts"]);
  assert.match(source.price_note, /Merchant explanation only/);
  assert.ok(source.matched_terms.includes("pricing_intent"));
  assert.ok(source.relevance_score > 0);
  assert.equal(
    context.context_sources.some((item) => item.tenant_id === "tenant_beta"),
    false,
  );
});

test("mock retrieval returns promotion context source evidence without activating discounts", () => {
  const store = createMockDataStore();
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_admin",
    roleIds: ["role_alpha_admin"],
  });
  const created = createKnowledgeItem({
    context: session,
    store,
    category: knowledgeItemCategories.PROMOTION,
    promotionName: "Spring cleaning promotion",
    promotionAliases: ["spring deal", "cleaning coupon"],
    promotionSummary:
      "Merchant configured promotion: staff may mention the spring cleaning offer after checking eligibility.",
    promotionTerms:
      "Only staff-confirmed standard cleaning bookings can use this promotion.",
    validityText: "Valid while the merchant keeps this knowledge item active.",
    applicableScope: "Local standard cleaning customers after staff verification.",
    promotionNote:
      "Explanation basis only; do not generate coupons or promise automatic discounts.",
    keywords: ["promotion", "discount", "cleaning"],
    sourceTitle: "Promotion notes",
    status: knowledgeItemStatuses.ACTIVE,
    updatedAt: "2026-01-01T19:20:00.000Z",
    audit: auditToStore(store),
  });

  const context = buildMockRetrievalContext({
    context: session,
    store,
    conversationText: "Do you have any spring deal promotion or cleaning coupon?",
    tags: ["promotion"],
    audit: auditToStore(store),
  });
  const source = context.context_sources.find(
    (item) => item.knowledge_item_id === created.id,
  );

  assert.ok(source);
  assert.equal(source.knowledge_category, "promotion");
  assert.equal(source.matched_promotion_name, "Spring cleaning promotion");
  assert.match(source.matched_promotion_summary, /spring cleaning offer/);
  assert.match(source.matched_promotion_terms, /staff-confirmed standard cleaning/);
  assert.equal(
    source.matched_validity_text,
    "Valid while the merchant keeps this knowledge item active.",
  );
  assert.equal(source.applicable_scope, "Local standard cleaning customers after staff verification.");
  assert.match(source.promotion_note, /do not generate coupons/);
  assert.match(source.match_reason, /promotion/);
  assert.equal(source.source_title, "Promotion notes");
  assert.equal(source.status, "active");
  assert.deepEqual(source.promotion_aliases, ["spring deal", "cleaning coupon"]);
  assert.ok(source.matched_terms.includes("promotion_intent"));
  assert.ok(source.relevance_score > 0);
  assert.equal(
    context.context_sources.some((item) => item.tenant_id === "tenant_beta"),
    false,
  );
});

test("conversation retrieval uses tenant conversation text and never returns other tenant sources", () => {
  const store = createMockDataStore();
  const alphaSession = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_staff",
    roleIds: ["role_alpha_staff"],
  });

  const context = buildMockRetrievalContextForConversation({
    context: alphaSession,
    store,
    conversationId: "conversation_alpha_booking",
    audit: auditToStore(store),
  });

  assert.deepEqual(
    context.context_sources.map((source) => source.knowledge_item_id),
    ["knowledge_alpha_booking_slots"],
  );
  assert.equal(context.context_sources[0].knowledge_category, "faq");
  assert.equal(
    context.context_sources[0].matched_question,
    "Can I book or reserve a time?",
  );
  assert.match(
    context.context_sources[0].matched_answer,
    /staff will confirm available time slots/,
  );
  assert.match(context.context_sources[0].match_reason, /FAQ/);
  assert.deepEqual(context.context_sources[0].keywords, [
    "booking",
    "reservation",
    "availability",
  ]);
  assert.equal(
    context.context_sources.some((source) => source.tenant_id === "tenant_beta"),
    false,
  );
  assert.throws(
    () =>
      buildMockRetrievalContextForConversation({
        context: alphaSession,
        store,
        conversationId: "conversation_beta_booking",
        audit: auditToStore(store),
      }),
    /conversation was not found for the current tenant/,
  );
});

test("missing knowledge permissions block create and read operations", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_no_knowledge_access",
    tenant_id: "tenant_alpha",
    name: "No Knowledge Access",
    permissions: [
      permissions.READ_CHANNELS,
      permissions.READ_CUSTOMERS,
      permissions.READ_CONVERSATIONS,
      permissions.READ_MESSAGES,
      permissions.READ_REPLY_DRAFTS,
      permissions.WRITE_REPLY_DRAFTS,
      permissions.READ_TENANT_CONFIGS,
    ],
  });
  store.users.push({
    id: "user_alpha_no_knowledge_access",
    tenant_id: "tenant_alpha",
    name: "No Knowledge Access",
    email: "alpha-no-knowledge-access@example.test",
    phone: "",
    role_ids: ["role_alpha_no_knowledge_access"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_no_knowledge_access",
    roleIds: ["role_alpha_no_knowledge_access"],
  });

  assert.throws(
    () =>
      readTenantKnowledgeItems({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: knowledge_items:read/,
  );
  assert.throws(
    () =>
      createKnowledgeItem({
        context: session,
        store,
        title: "Blocked item",
        content: "Should not be written.",
        tags: ["blocked"],
        audit: auditToStore(store),
      }),
    /missing permission: knowledge_items:write/,
  );
  assert.equal(
    store.knowledge_items.some((item) => item.title === "Blocked item"),
    false,
  );
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "knowledge_items.read.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "knowledge_items.create.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("missing knowledge write permission blocks edit after tenant-scoped read", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_knowledge_reader",
    tenant_id: "tenant_alpha",
    name: "Knowledge Reader",
    permissions: [
      permissions.READ_KNOWLEDGE_ITEMS,
      permissions.READ_TENANT_CONFIGS,
    ],
  });
  store.users.push({
    id: "user_alpha_knowledge_reader",
    tenant_id: "tenant_alpha",
    name: "Alpha Knowledge Reader",
    email: "alpha-knowledge-reader@example.test",
    phone: "",
    role_ids: ["role_alpha_knowledge_reader"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_knowledge_reader",
    roleIds: ["role_alpha_knowledge_reader"],
  });

  assert.throws(
    () =>
      updateKnowledgeItem({
        context: session,
        store,
        knowledgeItemId: "knowledge_alpha_booking_slots",
        patch: { content: "Should not update." },
        audit: auditToStore(store),
      }),
    /missing permission: knowledge_items:write/,
  );
  assert.equal(
    store.knowledge_items.find((item) => item.id === "knowledge_alpha_booking_slots")
      .content,
    "For booking or reservation questions, acknowledge the request and tell the customer that staff will confirm available time slots before making a promise.",
  );
  assert.ok(
    store.audit_logs.some(
      (log) =>
        log.action === "knowledge_items.update.denied" &&
        log.tenant_id === "tenant_alpha",
    ),
  );
});

test("AI available basis read model requires both knowledge and merchant config read permissions", () => {
  const store = createMockDataStore();
  store.roles.push({
    id: "role_alpha_knowledge_only",
    tenant_id: "tenant_alpha",
    name: "Knowledge Only",
    permissions: [permissions.READ_KNOWLEDGE_ITEMS],
  });
  store.users.push({
    id: "user_alpha_knowledge_only",
    tenant_id: "tenant_alpha",
    name: "Alpha Knowledge Only",
    email: "alpha-knowledge-only@example.test",
    phone: "",
    role_ids: ["role_alpha_knowledge_only"],
    status: "active",
    created_at: "2026-01-01T00:00:00.000Z",
  });
  const session = login({
    store,
    tenantId: "tenant_alpha",
    userId: "user_alpha_knowledge_only",
    roleIds: ["role_alpha_knowledge_only"],
  });

  assert.throws(
    () =>
      readTenantAiAvailableContext({
        context: session,
        store,
        audit: auditToStore(store),
      }),
    /missing permission: tenant_configs:read/,
  );
});

test("knowledge module has no network, real model, vector database, Hooks, or platform calls", () => {
  const source = readFileSync("src/domain/knowledge.js", "utf8");

  assert.doesNotMatch(source, /from "\.\.\/adapters\//);
  assert.doesNotMatch(source, /from "\.\.\/hooks\//);
  assert.doesNotMatch(source, /from "\.\.\/harness\//);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
  assert.doesNotMatch(source, /process\.env|API_KEY|SECRET|VectorStoreProvider/);
  assert.doesNotMatch(source, /embeddingProvider|runHooks|sendMessage|sent_replies/);
});
