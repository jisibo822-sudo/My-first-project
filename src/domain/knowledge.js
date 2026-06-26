import {
  readConversationMessages,
  readTenantConversations,
  readTenantCustomers,
  readTenantKnowledgeItems,
} from "./mockDataStore.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";
import { readTenantMerchantAiContext } from "./tenantConfig.js";

export const mockRetrievalMetadata = Object.freeze({
  provider: "mock_local_keyword_retrieval",
  disclaimer:
    "Local mock retrieval only. This does not use embeddings, a vector database, Doubao, or network access.",
});

export const knowledgeItemCategories = Object.freeze({
  FAQ: "faq",
  SERVICE_ITEM: "service_item",
  LOCATION_HOURS: "location_hours",
  PRICING: "pricing",
  PROMOTION: "promotion",
  AFTER_SALES_POLICY: "after_sales_policy",
});

export const knowledgeItemStatuses = Object.freeze({
  ACTIVE: "active",
  DRAFT: "draft",
  ARCHIVED: "archived",
});

const editableKnowledgeFields = Object.freeze([
  "category",
  "title",
  "source_title",
  "content",
  "question",
  "answer",
  "aliases",
  "keywords",
  "service_name",
  "service_aliases",
  "service_description",
  "applicable_scope",
  "duration_or_process",
  "location_name",
  "address",
  "business_hours",
  "address_aliases",
  "holiday_hours_note",
  "exception_note",
  "contact_hint",
  "price_item_name",
  "price_aliases",
  "price_amount_text",
  "price_scope",
  "included_items",
  "excluded_items",
  "price_note",
  "promotion_name",
  "promotion_aliases",
  "promotion_summary",
  "promotion_terms",
  "validity_text",
  "promotion_note",
  "after_sales_policy_name",
  "after_sales_aliases",
  "policy_summary",
  "policy_scope",
  "required_materials",
  "time_limit_text",
  "handling_process",
  "policy_note",
  "status",
  "tags",
]);

const requireString = (value, fieldName) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
};

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const normalizeTags = (tags) =>
  [...new Set((tags ?? []).map((tag) => requireString(tag, "tag")))];

const normalizeTextList = (values, fieldName) =>
  [...new Set((values ?? []).map((value) => requireString(value, fieldName)))];

const nonEmptyStringOrFallback = (value, fallback) =>
  typeof value === "string" && value.trim() !== "" ? value : fallback;

const isFaqCategory = (category) => category === knowledgeItemCategories.FAQ;
const isServiceItemCategory = (category) =>
  category === knowledgeItemCategories.SERVICE_ITEM;
const isLocationHoursCategory = (category) =>
  category === knowledgeItemCategories.LOCATION_HOURS;
const isPricingCategory = (category) => category === knowledgeItemCategories.PRICING;
const isPromotionCategory = (category) =>
  category === knowledgeItemCategories.PROMOTION;
const isAfterSalesPolicyCategory = (category) =>
  category === knowledgeItemCategories.AFTER_SALES_POLICY;

const normalizeEnum = ({ value, fieldName, allowedValues, fallback }) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const normalized = requireString(value, fieldName);

  if (!allowedValues.includes(normalized)) {
    throw new Error(`${fieldName} is not supported.`);
  }

  return normalized;
};

const normalizeKnowledgeStatus = ({ status, enabled }) => {
  if (status !== undefined) {
    return normalizeEnum({
      value: status,
      fieldName: "status",
      allowedValues: Object.values(knowledgeItemStatuses),
      fallback: knowledgeItemStatuses.ACTIVE,
    });
  }

  return enabled === false
    ? knowledgeItemStatuses.ARCHIVED
    : knowledgeItemStatuses.ACTIVE;
};

const normalizeKnowledgeItem = (item) => {
  const status = normalizeKnowledgeStatus({
    status: item.status,
    enabled: item.enabled,
  });
  const category = normalizeEnum({
    value: item.category,
    fieldName: "category",
    allowedValues: Object.values(knowledgeItemCategories),
    fallback: knowledgeItemCategories.FAQ,
  });
  const title = requireString(
    item.title ??
      (isFaqCategory(category) ? item.question : undefined) ??
      (isServiceItemCategory(category) ? item.service_name : undefined) ??
      (isLocationHoursCategory(category) ? item.location_name : undefined) ??
      (isPricingCategory(category) ? item.price_item_name : undefined) ??
      (isPromotionCategory(category) ? item.promotion_name : undefined) ??
      (isAfterSalesPolicyCategory(category)
        ? item.after_sales_policy_name
        : undefined),
    "title",
  );
  const content = requireString(
    item.content ??
      (isFaqCategory(category) ? item.answer : undefined) ??
      (isServiceItemCategory(category) ? item.service_description : undefined) ??
      (isLocationHoursCategory(category)
        ? [item.address, item.business_hours].filter(Boolean).join(" ")
        : undefined) ??
      (isPricingCategory(category)
        ? [item.price_amount_text, item.price_scope, item.price_note]
            .filter(Boolean)
            .join(" ")
        : undefined) ??
      (isPromotionCategory(category)
        ? [
            item.promotion_summary,
            item.promotion_terms,
            item.validity_text,
            item.applicable_scope,
            item.promotion_note,
          ]
            .filter(Boolean)
            .join(" ")
        : undefined) ??
      (isAfterSalesPolicyCategory(category)
        ? [
            item.policy_summary,
            item.policy_scope,
            ...(item.required_materials ?? []),
            item.time_limit_text,
            item.handling_process,
            item.contact_hint,
            item.policy_note,
          ]
            .filter(Boolean)
            .join(" ")
        : undefined),
    "content",
  );
  const tags = normalizeTags(item.tags);
  const question = isFaqCategory(category)
    ? requireString(item.question ?? title, "question")
    : "";
  const answer = isFaqCategory(category)
    ? requireString(item.answer ?? content, "answer")
    : "";
  const aliases = isFaqCategory(category)
    ? normalizeTextList(item.aliases, "alias")
    : [];
  const keywords = isFaqCategory(category)
    ? normalizeTextList(item.keywords ?? tags, "keyword")
    : isServiceItemCategory(category)
      ? normalizeTextList(item.keywords ?? tags, "keyword")
    : isLocationHoursCategory(category)
        ? normalizeTextList(item.keywords ?? tags, "keyword")
        : isPricingCategory(category)
          ? normalizeTextList(item.keywords ?? tags, "keyword")
          : isPromotionCategory(category)
            ? normalizeTextList(item.keywords ?? tags, "keyword")
            : isAfterSalesPolicyCategory(category)
              ? normalizeTextList(item.keywords ?? tags, "keyword")
              : [];
  const serviceName = isServiceItemCategory(category)
    ? requireString(item.service_name ?? title, "service_name")
    : "";
  const serviceDescription = isServiceItemCategory(category)
    ? requireString(
        item.service_description ?? content,
        "service_description",
      )
    : "";
  const serviceAliases = isServiceItemCategory(category)
    ? normalizeTextList(item.service_aliases ?? item.aliases, "service_alias")
    : [];
  const applicableScope = isServiceItemCategory(category)
    ? requireString(
        item.applicable_scope ?? "Staff must verify applicability.",
        "applicable_scope",
      )
    : isPromotionCategory(category)
      ? requireString(
          nonEmptyStringOrFallback(
            item.applicable_scope,
            "Staff must verify promotion applicability.",
          ),
          "applicable_scope",
        )
    : "";
  const durationOrProcess = isServiceItemCategory(category)
    ? typeof item.duration_or_process === "string"
      ? item.duration_or_process.trim()
      : ""
    : "";
  const locationName = isLocationHoursCategory(category)
    ? requireString(item.location_name ?? title, "location_name")
    : "";
  const address = isLocationHoursCategory(category)
    ? requireString(item.address ?? content, "address")
    : "";
  const businessHours = isLocationHoursCategory(category)
    ? requireString(
        item.business_hours ?? "Staff must verify current business hours.",
        "business_hours",
      )
    : "";
  const addressAliases = isLocationHoursCategory(category)
    ? normalizeTextList(item.address_aliases ?? item.aliases, "address_alias")
    : [];
  const holidayHoursNote = isLocationHoursCategory(category)
    ? typeof item.holiday_hours_note === "string"
      ? item.holiday_hours_note.trim()
      : ""
    : "";
  const exceptionNote = isLocationHoursCategory(category)
    ? typeof item.exception_note === "string"
      ? item.exception_note.trim()
      : ""
    : "";
  const contactHint = isLocationHoursCategory(category)
    ? typeof item.contact_hint === "string"
      ? item.contact_hint.trim()
      : ""
    : "";
  const priceItemName = isPricingCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(item.price_item_name, title),
        "price_item_name",
      )
    : "";
  const priceAliases = isPricingCategory(category)
    ? normalizeTextList(item.price_aliases ?? item.aliases, "price_alias")
    : [];
  const priceAmountText = isPricingCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(item.price_amount_text, content),
        "price_amount_text",
      )
    : "";
  const priceScope = isPricingCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(
          item.price_scope,
          "Staff must verify applicable price scope.",
        ),
        "price_scope",
      )
    : "";
  const includedItems = isPricingCategory(category)
    ? normalizeTextList(item.included_items, "included_item")
    : [];
  const excludedItems = isPricingCategory(category)
    ? normalizeTextList(item.excluded_items, "excluded_item")
    : [];
  const priceNote = isPricingCategory(category)
    ? typeof item.price_note === "string"
      ? item.price_note.trim()
      : ""
    : "";
  const promotionName = isPromotionCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(item.promotion_name, title),
        "promotion_name",
      )
    : "";
  const promotionAliases = isPromotionCategory(category)
    ? normalizeTextList(
        item.promotion_aliases ?? item.aliases,
        "promotion_alias",
      )
    : [];
  const promotionSummary = isPromotionCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(item.promotion_summary, content),
        "promotion_summary",
      )
    : "";
  const promotionTerms = isPromotionCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(
          item.promotion_terms,
          "Staff must verify promotion terms before replying.",
        ),
        "promotion_terms",
      )
    : "";
  const validityText = isPromotionCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(
          item.validity_text,
          "Staff must verify promotion validity before replying.",
        ),
        "validity_text",
      )
    : "";
  const promotionNote = isPromotionCategory(category)
    ? typeof item.promotion_note === "string"
      ? item.promotion_note.trim()
      : ""
    : "";
  const afterSalesPolicyName = isAfterSalesPolicyCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(item.after_sales_policy_name, title),
        "after_sales_policy_name",
      )
    : "";
  const afterSalesAliases = isAfterSalesPolicyCategory(category)
    ? normalizeTextList(
        item.after_sales_aliases ?? item.aliases,
        "after_sales_alias",
      )
    : [];
  const policySummary = isAfterSalesPolicyCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(item.policy_summary, content),
        "policy_summary",
      )
    : "";
  const policyScope = isAfterSalesPolicyCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(
          item.policy_scope,
          "Staff must verify whether this after-sales policy applies.",
        ),
        "policy_scope",
      )
    : "";
  const requiredMaterials = isAfterSalesPolicyCategory(category)
    ? normalizeTextList(item.required_materials, "required_material")
    : [];
  const timeLimitText = isAfterSalesPolicyCategory(category)
    ? typeof item.time_limit_text === "string"
      ? item.time_limit_text.trim()
      : ""
    : "";
  const handlingProcess = isAfterSalesPolicyCategory(category)
    ? requireString(
        nonEmptyStringOrFallback(
          item.handling_process,
          "Staff must verify the order or service record before explaining handling steps.",
        ),
        "handling_process",
      )
    : "";
  const afterSalesContactHint = isAfterSalesPolicyCategory(category)
    ? typeof item.contact_hint === "string"
      ? item.contact_hint.trim()
      : ""
    : "";
  const policyNote = isAfterSalesPolicyCategory(category)
    ? typeof item.policy_note === "string"
      ? item.policy_note.trim()
      : ""
    : "";

  return {
    ...item,
    id: item.knowledge_item_id ?? item.id,
    knowledge_item_id: item.knowledge_item_id ?? item.id,
    category,
    type: item.type ?? category,
    title,
    source_title:
      typeof item.source_title === "string" && item.source_title.trim() !== ""
        ? item.source_title.trim()
        : title,
    content,
    question,
    answer,
    aliases,
    keywords,
    service_name: serviceName,
    service_aliases: serviceAliases,
    service_description: serviceDescription,
    applicable_scope: applicableScope,
    duration_or_process: durationOrProcess,
    location_name: locationName,
    address,
    business_hours: businessHours,
    address_aliases: addressAliases,
    holiday_hours_note: holidayHoursNote,
    exception_note: exceptionNote,
    contact_hint: isAfterSalesPolicyCategory(category)
      ? afterSalesContactHint
      : contactHint,
    price_item_name: priceItemName,
    price_aliases: priceAliases,
    price_amount_text: priceAmountText,
    price_scope: priceScope,
    included_items: includedItems,
    excluded_items: excludedItems,
    price_note: priceNote,
    promotion_name: promotionName,
    promotion_aliases: promotionAliases,
    promotion_summary: promotionSummary,
    promotion_terms: promotionTerms,
    validity_text: validityText,
    promotion_note: promotionNote,
    after_sales_policy_name: afterSalesPolicyName,
    after_sales_aliases: afterSalesAliases,
    policy_summary: policySummary,
    policy_scope: policyScope,
    required_materials: requiredMaterials,
    time_limit_text: timeLimitText,
    handling_process: handlingProcess,
    policy_note: policyNote,
    tags,
    status,
    enabled: status === knowledgeItemStatuses.ACTIVE,
    updated_by_user_id: item.updated_by_user_id ?? item.created_by_user_id ?? "",
    updated_at: item.updated_at ?? "",
  };
};

const normalizeSearchText = (value) => String(value ?? "").toLowerCase();

const tokenize = (value) =>
  normalizeSearchText(value)
    .split(/[^a-z0-9_]+/)
    .filter((token) => token.length >= 3);

const unique = (values) => [...new Set(values)];

const tokensFromList = (values) => values.flatMap((value) => tokenize(value));

const textMatchesAnyPhrase = ({ queryText, values }) => {
  const normalizedQueryText = normalizeSearchText(queryText);

  return values.some((value) => {
    const normalizedValue = normalizeSearchText(value).trim();

    return (
      normalizedValue.length > 0 &&
      (normalizedQueryText.includes(normalizedValue) ||
        normalizedValue.includes(normalizedQueryText))
    );
  });
};

const hasAddressHoursIntent = (queryText) => {
  const normalizedQueryText = normalizeSearchText(queryText);
  const intentTerms = [
    "address",
    "location",
    "where are you",
    "where is your store",
    "business hour",
    "business hours",
    "opening time",
    "closing time",
    "open",
    "close",
    "地址",
    "门店",
    "位置",
    "在哪",
    "哪里",
    "营业时间",
    "几点开门",
    "几点关门",
    "开门",
    "关门",
  ];

  return intentTerms.some((term) => normalizedQueryText.includes(term));
};

const hasPricingIntent = (queryText) => {
  const normalizedQueryText = normalizeSearchText(queryText);
  const intentTerms = [
    "price",
    "pricing",
    "cost",
    "fee",
    "fees",
    "charge",
    "charges",
    "how much",
    "amount",
    "rate",
    "package price",
    "\u4ef7\u683c",
    "\u591a\u5c11\u94b1",
    "\u6536\u8d39",
    "\u8d39\u7528",
    "\u5957\u9910\u4ef7",
    "\u4ef7\u4f4d",
    "\u62a5\u4ef7",
  ];

  return intentTerms.some((term) => normalizedQueryText.includes(term));
};

const hasPromotionIntent = (queryText) => {
  const normalizedQueryText = normalizeSearchText(queryText);
  const intentTerms = [
    "promotion",
    "promotions",
    "discount",
    "discounts",
    "coupon",
    "coupons",
    "voucher",
    "deal",
    "deals",
    "offer",
    "offers",
    "campaign",
    "activity",
    "special",
    "package discount",
    "package deal",
    "\u4f18\u60e0",
    "\u6d3b\u52a8",
    "\u6298\u6263",
    "\u5238",
    "\u4f18\u60e0\u5238",
    "\u5957\u9910\u4f18\u60e0",
    "\u6709\u6ca1\u6709\u6d3b\u52a8",
    "\u6ee1\u51cf",
  ];

  return intentTerms.some((term) => normalizedQueryText.includes(term));
};

const hasAfterSalesPolicyIntent = (queryText) => {
  const normalizedQueryText = normalizeSearchText(queryText);
  const intentTerms = [
    "after-sales",
    "after sales",
    "after_sales",
    "refund",
    "refunds",
    "return",
    "returns",
    "exchange",
    "warranty",
    "repair",
    "maintenance",
    "complaint",
    "complaints",
    "compensation",
    "claim",
    "claims",
    "how to handle",
    "handling",
    "\u552e\u540e",
    "\u9000\u6b3e",
    "\u9000\u6362",
    "\u9000\u8d27",
    "\u6362\u8d27",
    "\u6295\u8bc9",
    "\u4fdd\u4fee",
    "\u7ef4\u4fee",
    "\u8d54\u4ed8",
    "\u600e\u4e48\u5904\u7406",
    "\u600e\u6837\u5904\u7406",
  ];

  return intentTerms.some((term) => normalizedQueryText.includes(term));
};

const summarizeText = (value, limit = 140) => {
  const normalized = String(value ?? "").trim();

  return normalized.length > limit
    ? `${normalized.slice(0, limit - 3)}...`
    : normalized;
};

const buildPricingContent = (item) =>
  [item.price_amount_text, item.price_scope, item.price_note]
    .filter(Boolean)
    .join(" ");

const buildPromotionContent = (item) =>
  [
    item.promotion_summary,
    item.promotion_terms,
    item.validity_text,
    item.applicable_scope,
    item.promotion_note,
  ]
    .filter(Boolean)
    .join(" ");

const buildAfterSalesPolicyContent = (item) =>
  [
    item.policy_summary,
    item.policy_scope,
    ...(item.required_materials ?? []),
    item.time_limit_text,
    item.handling_process,
    item.contact_hint,
    item.policy_note,
  ]
    .filter(Boolean)
    .join(" ");

const findVisibleConversation = ({ context, store, conversationId, audit }) =>
  readTenantConversations({ context, store, audit }).find(
    (conversation) => conversation.id === conversationId,
  );

const getConversationText = ({ messages, conversation }) => {
  const customerMessages = messages
    .filter((message) => message.sender_type === "customer")
    .sort((left, right) => left.created_at.localeCompare(right.created_at))
    .slice(-4)
    .map((message) => message.content);

  return customerMessages.length > 0
    ? customerMessages.join(" ")
    : conversation.last_message_preview;
};

const scoreKnowledgeItem = ({ item, queryText, queryTokens, queryTags }) => {
  const normalizedItem = normalizeKnowledgeItem(item);
  const itemTags = normalizedItem.tags ?? [];
  const normalizedItemTags = itemTags.map((tag) => tag.toLowerCase());
  const normalizedKeywords = (normalizedItem.keywords ?? []).map((keyword) =>
    keyword.toLowerCase(),
  );
  const titleTokens = tokenize(normalizedItem.title);
  const sourceTitleTokens = tokenize(normalizedItem.source_title);
  const categoryTokens = tokenize(normalizedItem.category);
  const contentTokens = tokenize(normalizedItem.content);
  const questionTokens = tokenize(normalizedItem.question);
  const answerTokens = tokenize(normalizedItem.answer);
  const aliasTokens = tokensFromList(normalizedItem.aliases ?? []);
  const keywordTokens = tokensFromList(normalizedItem.keywords ?? []);
  const serviceNameTokens = tokenize(normalizedItem.service_name);
  const serviceDescriptionTokens = tokenize(normalizedItem.service_description);
  const serviceScopeTokens = tokenize(normalizedItem.applicable_scope);
  const serviceProcessTokens = tokenize(normalizedItem.duration_or_process);
  const serviceAliasTokens = tokensFromList(normalizedItem.service_aliases ?? []);
  const locationNameTokens = tokenize(normalizedItem.location_name);
  const addressTokens = tokenize(normalizedItem.address);
  const businessHoursTokens = tokenize(normalizedItem.business_hours);
  const addressAliasTokens = tokensFromList(normalizedItem.address_aliases ?? []);
  const holidayHoursTokens = tokenize(normalizedItem.holiday_hours_note);
  const exceptionNoteTokens = tokenize(normalizedItem.exception_note);
  const contactHintTokens = tokenize(normalizedItem.contact_hint);
  const priceItemNameTokens = tokenize(normalizedItem.price_item_name);
  const priceAmountTokens = tokenize(normalizedItem.price_amount_text);
  const priceScopeTokens = tokenize(normalizedItem.price_scope);
  const priceAliasTokens = tokensFromList(normalizedItem.price_aliases ?? []);
  const includedItemTokens = tokensFromList(normalizedItem.included_items ?? []);
  const excludedItemTokens = tokensFromList(normalizedItem.excluded_items ?? []);
  const priceNoteTokens = tokenize(normalizedItem.price_note);
  const promotionNameTokens = tokenize(normalizedItem.promotion_name);
  const promotionAliasTokens = tokensFromList(
    normalizedItem.promotion_aliases ?? [],
  );
  const promotionSummaryTokens = tokenize(normalizedItem.promotion_summary);
  const promotionTermsTokens = tokenize(normalizedItem.promotion_terms);
  const promotionValidityTokens = tokenize(normalizedItem.validity_text);
  const promotionNoteTokens = tokenize(normalizedItem.promotion_note);
  const afterSalesPolicyNameTokens = tokenize(
    normalizedItem.after_sales_policy_name,
  );
  const afterSalesAliasTokens = tokensFromList(
    normalizedItem.after_sales_aliases ?? [],
  );
  const policySummaryTokens = tokenize(normalizedItem.policy_summary);
  const policyScopeTokens = tokenize(normalizedItem.policy_scope);
  const timeLimitTokens = tokenize(normalizedItem.time_limit_text);
  const handlingProcessTokens = tokenize(normalizedItem.handling_process);
  const policyNoteTokens = tokenize(normalizedItem.policy_note);
  const matchedTerms = [];
  const matchedFields = [];
  let score = 0;

  for (const tag of queryTags.map((value) => value.toLowerCase())) {
    if (normalizedItemTags.includes(tag) || normalizedKeywords.includes(tag)) {
      score += 3;
      matchedTerms.push(tag);
      matchedFields.push("tag_or_keyword");
    } else if (
      isServiceItemCategory(normalizedItem.category) &&
      tokensFromList(normalizedItem.service_aliases ?? []).includes(tag)
    ) {
      score += 3;
      matchedTerms.push(tag);
      matchedFields.push("service_alias_or_keyword");
    } else if (
      isLocationHoursCategory(normalizedItem.category) &&
      (normalizedItem.address_aliases ?? [])
        .map((alias) => alias.toLowerCase())
        .includes(tag)
    ) {
      score += 3;
      matchedTerms.push(tag);
      matchedFields.push("address_alias_or_keyword");
    } else if (
      isPricingCategory(normalizedItem.category) &&
      tokensFromList(normalizedItem.price_aliases ?? []).includes(tag)
    ) {
      score += 3;
      matchedTerms.push(tag);
      matchedFields.push("price_alias_or_keyword");
    } else if (
      isPromotionCategory(normalizedItem.category) &&
      tokensFromList(normalizedItem.promotion_aliases ?? []).includes(tag)
    ) {
      score += 3;
      matchedTerms.push(tag);
      matchedFields.push("promotion_alias_or_keyword");
    } else if (
      isAfterSalesPolicyCategory(normalizedItem.category) &&
      tokensFromList(normalizedItem.after_sales_aliases ?? []).includes(tag)
    ) {
      score += 3;
      matchedTerms.push(tag);
      matchedFields.push("after_sales_alias_or_keyword");
    }
  }

  if (
    isLocationHoursCategory(normalizedItem.category) &&
    hasAddressHoursIntent(queryText)
  ) {
    score += 2;
    matchedTerms.push("address_hours_intent");
    matchedFields.push("address_hours_intent");
  }

  if (
    isLocationHoursCategory(normalizedItem.category) &&
    textMatchesAnyPhrase({
      queryText,
      values: [
        normalizedItem.location_name,
        normalizedItem.address,
        normalizedItem.business_hours,
        normalizedItem.holiday_hours_note,
        normalizedItem.exception_note,
        normalizedItem.contact_hint,
        ...(normalizedItem.address_aliases ?? []),
        ...(normalizedItem.keywords ?? []),
        ...(normalizedItem.tags ?? []),
      ],
    })
  ) {
    score += 3;
    matchedTerms.push("address_hours_phrase");
    matchedFields.push("address_hours_phrase");
  }

  if (isPricingCategory(normalizedItem.category) && hasPricingIntent(queryText)) {
    score += 2;
    matchedTerms.push("pricing_intent");
    matchedFields.push("pricing_intent");
  }

  if (
    isPricingCategory(normalizedItem.category) &&
    textMatchesAnyPhrase({
      queryText,
      values: [
        normalizedItem.price_item_name,
        normalizedItem.price_amount_text,
        normalizedItem.price_scope,
        normalizedItem.price_note,
        ...(normalizedItem.price_aliases ?? []),
        ...(normalizedItem.keywords ?? []),
        ...(normalizedItem.tags ?? []),
      ],
    })
  ) {
    score += 3;
    matchedTerms.push("pricing_phrase");
    matchedFields.push("pricing_phrase");
  }

  if (
    isPromotionCategory(normalizedItem.category) &&
    hasPromotionIntent(queryText)
  ) {
    score += 2;
    matchedTerms.push("promotion_intent");
    matchedFields.push("promotion_intent");
  }

  if (
    isPromotionCategory(normalizedItem.category) &&
    textMatchesAnyPhrase({
      queryText,
      values: [
        normalizedItem.promotion_name,
        normalizedItem.promotion_summary,
        normalizedItem.promotion_terms,
        normalizedItem.validity_text,
        normalizedItem.applicable_scope,
        normalizedItem.promotion_note,
        ...(normalizedItem.promotion_aliases ?? []),
        ...(normalizedItem.keywords ?? []),
        ...(normalizedItem.tags ?? []),
      ],
    })
  ) {
    score += 3;
    matchedTerms.push("promotion_phrase");
    matchedFields.push("promotion_phrase");
  }

  if (
    isAfterSalesPolicyCategory(normalizedItem.category) &&
    hasAfterSalesPolicyIntent(queryText)
  ) {
    score += 2;
    matchedTerms.push("after_sales_policy_intent");
    matchedFields.push("after_sales_policy_intent");
  }

  if (
    isAfterSalesPolicyCategory(normalizedItem.category) &&
    textMatchesAnyPhrase({
      queryText,
      values: [
        normalizedItem.after_sales_policy_name,
        normalizedItem.policy_summary,
        normalizedItem.policy_scope,
        normalizedItem.time_limit_text,
        normalizedItem.handling_process,
        normalizedItem.contact_hint,
        normalizedItem.policy_note,
        ...(normalizedItem.required_materials ?? []),
        ...(normalizedItem.after_sales_aliases ?? []),
        ...(normalizedItem.keywords ?? []),
        ...(normalizedItem.tags ?? []),
      ],
    })
  ) {
    score += 3;
    matchedTerms.push("after_sales_policy_phrase");
    matchedFields.push("after_sales_policy_phrase");
  }

  for (const token of queryTokens) {
    if (isFaqCategory(normalizedItem.category) && questionTokens.includes(token)) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("question");
    } else if (
      isFaqCategory(normalizedItem.category) &&
      (aliasTokens.includes(token) || keywordTokens.includes(token))
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("alias_or_keyword");
    } else if (
      isServiceItemCategory(normalizedItem.category) &&
      serviceNameTokens.includes(token)
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("service_name");
    } else if (
      isServiceItemCategory(normalizedItem.category) &&
      (serviceAliasTokens.includes(token) || keywordTokens.includes(token))
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("service_alias_or_keyword");
    } else if (
      isLocationHoursCategory(normalizedItem.category) &&
      locationNameTokens.includes(token)
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("location_name");
    } else if (
      isLocationHoursCategory(normalizedItem.category) &&
      (addressAliasTokens.includes(token) || keywordTokens.includes(token))
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("address_alias_or_keyword");
    } else if (
      isPricingCategory(normalizedItem.category) &&
      priceItemNameTokens.includes(token)
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("price_item_name");
    } else if (
      isPricingCategory(normalizedItem.category) &&
      (priceAliasTokens.includes(token) || keywordTokens.includes(token))
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("price_alias_or_keyword");
    } else if (
      isPromotionCategory(normalizedItem.category) &&
      promotionNameTokens.includes(token)
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("promotion_name");
    } else if (
      isPromotionCategory(normalizedItem.category) &&
      (promotionAliasTokens.includes(token) || keywordTokens.includes(token))
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("promotion_alias_or_keyword");
    } else if (
      isAfterSalesPolicyCategory(normalizedItem.category) &&
      afterSalesPolicyNameTokens.includes(token)
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("after_sales_policy_name");
    } else if (
      isAfterSalesPolicyCategory(normalizedItem.category) &&
      (afterSalesAliasTokens.includes(token) || keywordTokens.includes(token))
    ) {
      score += 3;
      matchedTerms.push(token);
      matchedFields.push("after_sales_alias_or_keyword");
    } else if (titleTokens.includes(token)) {
      score += 2;
      matchedTerms.push(token);
      matchedFields.push("title");
    } else if (
      sourceTitleTokens.includes(token) ||
      categoryTokens.includes(token) ||
      answerTokens.includes(token) ||
      serviceDescriptionTokens.includes(token) ||
      serviceScopeTokens.includes(token) ||
      serviceProcessTokens.includes(token) ||
      addressTokens.includes(token) ||
      businessHoursTokens.includes(token) ||
      holidayHoursTokens.includes(token) ||
      exceptionNoteTokens.includes(token) ||
      contactHintTokens.includes(token) ||
      priceAmountTokens.includes(token) ||
      priceScopeTokens.includes(token) ||
      includedItemTokens.includes(token) ||
      excludedItemTokens.includes(token) ||
      priceNoteTokens.includes(token) ||
      promotionSummaryTokens.includes(token) ||
      promotionTermsTokens.includes(token) ||
      promotionValidityTokens.includes(token) ||
      promotionNoteTokens.includes(token) ||
      policySummaryTokens.includes(token) ||
      policyScopeTokens.includes(token) ||
      timeLimitTokens.includes(token) ||
      handlingProcessTokens.includes(token) ||
      policyNoteTokens.includes(token) ||
      contentTokens.includes(token) ||
      normalizedItemTags.includes(token)
    ) {
      score += 1;
      matchedTerms.push(token);
      matchedFields.push(
        isFaqCategory(normalizedItem.category) && answerTokens.includes(token)
          ? "answer"
          : isServiceItemCategory(normalizedItem.category) &&
              serviceDescriptionTokens.includes(token)
            ? "service_description"
            : isServiceItemCategory(normalizedItem.category) &&
                serviceScopeTokens.includes(token)
              ? "service_scope"
              : isServiceItemCategory(normalizedItem.category) &&
                  serviceProcessTokens.includes(token)
                ? "service_process"
                : isLocationHoursCategory(normalizedItem.category) &&
                    addressTokens.includes(token)
                  ? "address"
                  : isLocationHoursCategory(normalizedItem.category) &&
                      businessHoursTokens.includes(token)
                    ? "business_hours"
                    : isLocationHoursCategory(normalizedItem.category) &&
                        holidayHoursTokens.includes(token)
                      ? "holiday_hours_note"
                      : isLocationHoursCategory(normalizedItem.category) &&
                          exceptionNoteTokens.includes(token)
                        ? "exception_note"
                        : isLocationHoursCategory(normalizedItem.category) &&
                            contactHintTokens.includes(token)
                          ? "contact_hint"
                          : isPricingCategory(normalizedItem.category) &&
                              priceAmountTokens.includes(token)
                            ? "price_amount_text"
                            : isPricingCategory(normalizedItem.category) &&
                                priceScopeTokens.includes(token)
                              ? "price_scope"
                              : isPricingCategory(normalizedItem.category) &&
                                  includedItemTokens.includes(token)
                                ? "included_items"
                                : isPricingCategory(normalizedItem.category) &&
                                    excludedItemTokens.includes(token)
                                  ? "excluded_items"
                                  : isPricingCategory(normalizedItem.category) &&
                                      priceNoteTokens.includes(token)
                                    ? "price_note"
                                    : isPromotionCategory(
                                          normalizedItem.category,
                                        ) &&
                                        promotionSummaryTokens.includes(token)
                                      ? "promotion_summary"
                                      : isPromotionCategory(
                                            normalizedItem.category,
                                          ) &&
                                          promotionTermsTokens.includes(token)
                                        ? "promotion_terms"
                                        : isPromotionCategory(
                                              normalizedItem.category,
                                            ) &&
                                            promotionValidityTokens.includes(token)
                                          ? "validity_text"
                                          : isPromotionCategory(
                                                normalizedItem.category,
                                              ) &&
                                              promotionNoteTokens.includes(token)
                                            ? "promotion_note"
                                            : isAfterSalesPolicyCategory(
                                                  normalizedItem.category,
                                                ) &&
                                                policySummaryTokens.includes(
                                                  token,
                                                )
                                              ? "policy_summary"
                                              : isAfterSalesPolicyCategory(
                                                    normalizedItem.category,
                                                  ) &&
                                                  policyScopeTokens.includes(
                                                    token,
                                                  )
                                                ? "policy_scope"
                                                : isAfterSalesPolicyCategory(
                                                      normalizedItem.category,
                                                    ) &&
                                                    timeLimitTokens.includes(
                                                      token,
                                                    )
                                                    ? "time_limit_text"
                                                    : isAfterSalesPolicyCategory(
                                                          normalizedItem.category,
                                                        ) &&
                                                        handlingProcessTokens.includes(
                                                          token,
                                                        )
                                                      ? "handling_process"
                                                      : isAfterSalesPolicyCategory(
                                                            normalizedItem.category,
                                                          ) &&
                                                          policyNoteTokens.includes(
                                                            token,
                                                          )
                                                        ? "policy_note"
                          : "content_or_metadata",
      );
    }
  }

  return {
    item: normalizedItem,
    score,
    matchedTerms: unique(matchedTerms),
    matchedFields: unique(matchedFields),
  };
};

const getMatchReason = ({ item, matchedFields }) => {
  if (isLocationHoursCategory(item.category)) {
    if (matchedFields.includes("location_name")) {
      return "matched location name";
    }

    if (matchedFields.includes("address_alias_or_keyword")) {
      return "matched address or business-hours alias or keyword";
    }

    if (matchedFields.includes("address")) {
      return "matched address";
    }

    if (matchedFields.includes("business_hours")) {
      return "matched business hours";
    }

    if (matchedFields.includes("address_hours_phrase")) {
      return "matched address or business-hours phrase";
    }

    if (matchedFields.includes("address_hours_intent")) {
      return "matched address or business-hours intent";
    }

    return matchedFields.length > 0
      ? "matched address/hours title, source, tag, note, or content"
      : "matched address/hours knowledge item";
  }

  if (isServiceItemCategory(item.category)) {
    if (matchedFields.includes("service_name")) {
      return "matched service item name";
    }

    if (matchedFields.includes("service_alias_or_keyword")) {
      return "matched service item alias or keyword";
    }

    if (matchedFields.includes("service_description")) {
      return "matched service item description";
    }

    if (matchedFields.includes("service_scope")) {
      return "matched service item applicable scope";
    }

    return matchedFields.length > 0
      ? "matched service item title, source, tag, process, or content"
      : "matched service item";
  }

  if (isPricingCategory(item.category)) {
    if (matchedFields.includes("price_item_name")) {
      return "matched pricing item name";
    }

    if (matchedFields.includes("price_alias_or_keyword")) {
      return "matched pricing alias or keyword";
    }

    if (matchedFields.includes("price_amount_text")) {
      return "matched merchant-configured price amount text";
    }

    if (matchedFields.includes("price_scope")) {
      return "matched pricing applicable scope";
    }

    if (matchedFields.includes("pricing_phrase")) {
      return "matched pricing phrase";
    }

    if (matchedFields.includes("pricing_intent")) {
      return "matched pricing intent";
    }

    return matchedFields.length > 0
      ? "matched pricing title, source, tag, note, inclusion, exclusion, or content"
      : "matched pricing knowledge item";
  }

  if (isPromotionCategory(item.category)) {
    if (matchedFields.includes("promotion_name")) {
      return "matched promotion name";
    }

    if (matchedFields.includes("promotion_alias_or_keyword")) {
      return "matched promotion alias or keyword";
    }

    if (matchedFields.includes("promotion_summary")) {
      return "matched promotion summary";
    }

    if (matchedFields.includes("promotion_terms")) {
      return "matched promotion terms";
    }

    if (matchedFields.includes("validity_text")) {
      return "matched promotion validity";
    }

    if (matchedFields.includes("promotion_phrase")) {
      return "matched promotion phrase";
    }

    if (matchedFields.includes("promotion_intent")) {
      return "matched promotion intent";
    }

    return matchedFields.length > 0
      ? "matched promotion title, source, tag, scope, note, or content"
      : "matched promotion knowledge item";
  }

  if (isAfterSalesPolicyCategory(item.category)) {
    if (matchedFields.includes("after_sales_policy_name")) {
      return "matched after-sales policy name";
    }

    if (matchedFields.includes("after_sales_alias_or_keyword")) {
      return "matched after-sales policy alias or keyword";
    }

    if (matchedFields.includes("policy_summary")) {
      return "matched after-sales policy summary";
    }

    if (matchedFields.includes("policy_scope")) {
      return "matched after-sales policy scope";
    }

    if (matchedFields.includes("required_materials")) {
      return "matched after-sales required materials";
    }

    if (matchedFields.includes("handling_process")) {
      return "matched after-sales handling process";
    }

    if (matchedFields.includes("after_sales_policy_phrase")) {
      return "matched after-sales policy phrase";
    }

    if (matchedFields.includes("after_sales_policy_intent")) {
      return "matched after-sales policy intent";
    }

    return matchedFields.length > 0
      ? "matched after-sales policy title, source, tag, time limit, note, or content"
      : "matched after-sales policy knowledge item";
  }

  if (!isFaqCategory(item.category)) {
    return matchedFields.length > 0
      ? "matched knowledge title, tag, source, category, or content"
      : "matched knowledge item";
  }

  if (matchedFields.includes("question")) {
    return "matched FAQ question";
  }

  if (matchedFields.includes("alias_or_keyword")) {
    return "matched FAQ alias or keyword";
  }

  if (matchedFields.includes("answer")) {
    return "matched FAQ answer";
  }

  return "matched FAQ title, source, tag, or content";
};

const toContextSource = ({ item, score, matchedTerms, matchedFields }) => {
  const normalizedItem = normalizeKnowledgeItem(item);
  const matchReason = getMatchReason({
    item: normalizedItem,
    matchedFields,
  });

  return {
    source_type: "knowledge_item",
    source_id: normalizedItem.knowledge_item_id,
    knowledge_item_id: normalizedItem.knowledge_item_id,
    tenant_id: normalizedItem.tenant_id,
    knowledge_category: normalizedItem.category,
    category: normalizedItem.category,
    type: normalizedItem.type,
    title: normalizedItem.title,
    source_title: normalizedItem.source_title,
    status: normalizedItem.status,
    question: normalizedItem.question,
    answer: normalizedItem.answer,
    aliases: normalizedItem.aliases,
    keywords: normalizedItem.keywords,
    service_name: normalizedItem.service_name,
    service_aliases: normalizedItem.service_aliases,
    service_description: normalizedItem.service_description,
    applicable_scope: normalizedItem.applicable_scope,
    duration_or_process: normalizedItem.duration_or_process,
    location_name: normalizedItem.location_name,
    address: normalizedItem.address,
    business_hours: normalizedItem.business_hours,
    address_aliases: normalizedItem.address_aliases,
    holiday_hours_note: normalizedItem.holiday_hours_note,
    exception_note: normalizedItem.exception_note,
    contact_hint: normalizedItem.contact_hint,
    price_item_name: normalizedItem.price_item_name,
    price_aliases: normalizedItem.price_aliases,
    price_amount_text: normalizedItem.price_amount_text,
    price_scope: normalizedItem.price_scope,
    included_items: normalizedItem.included_items,
    excluded_items: normalizedItem.excluded_items,
    price_note: normalizedItem.price_note,
    promotion_name: normalizedItem.promotion_name,
    promotion_aliases: normalizedItem.promotion_aliases,
    promotion_summary: normalizedItem.promotion_summary,
    promotion_terms: normalizedItem.promotion_terms,
    validity_text: normalizedItem.validity_text,
    promotion_note: normalizedItem.promotion_note,
    after_sales_policy_name: normalizedItem.after_sales_policy_name,
    after_sales_aliases: normalizedItem.after_sales_aliases,
    policy_summary: normalizedItem.policy_summary,
    policy_scope: normalizedItem.policy_scope,
    required_materials: normalizedItem.required_materials,
    time_limit_text: normalizedItem.time_limit_text,
    handling_process: normalizedItem.handling_process,
    policy_note: normalizedItem.policy_note,
    matched_question: isFaqCategory(normalizedItem.category)
      ? normalizedItem.question
      : "",
    matched_answer: isFaqCategory(normalizedItem.category)
      ? normalizedItem.answer
      : "",
    matched_service_name: isServiceItemCategory(normalizedItem.category)
      ? normalizedItem.service_name
      : "",
    matched_service_description: isServiceItemCategory(normalizedItem.category)
      ? normalizedItem.service_description
      : "",
    matched_scope: isServiceItemCategory(normalizedItem.category)
      ? normalizedItem.applicable_scope
      : "",
    matched_location_name: isLocationHoursCategory(normalizedItem.category)
      ? normalizedItem.location_name
      : "",
    matched_address: isLocationHoursCategory(normalizedItem.category)
      ? normalizedItem.address
      : "",
    matched_business_hours: isLocationHoursCategory(normalizedItem.category)
      ? normalizedItem.business_hours
      : "",
    matched_price_item_name: isPricingCategory(normalizedItem.category)
      ? normalizedItem.price_item_name
      : "",
    matched_price_amount_text: isPricingCategory(normalizedItem.category)
      ? normalizedItem.price_amount_text
      : "",
    matched_price_scope: isPricingCategory(normalizedItem.category)
      ? normalizedItem.price_scope
      : "",
    matched_promotion_name: isPromotionCategory(normalizedItem.category)
      ? normalizedItem.promotion_name
      : "",
    matched_promotion_summary: isPromotionCategory(normalizedItem.category)
      ? normalizedItem.promotion_summary
      : "",
    matched_promotion_terms: isPromotionCategory(normalizedItem.category)
      ? normalizedItem.promotion_terms
      : "",
    matched_validity_text: isPromotionCategory(normalizedItem.category)
      ? normalizedItem.validity_text
      : "",
    matched_policy_name: isAfterSalesPolicyCategory(normalizedItem.category)
      ? normalizedItem.after_sales_policy_name
      : "",
    matched_policy_summary: isAfterSalesPolicyCategory(normalizedItem.category)
      ? normalizedItem.policy_summary
      : "",
    matched_policy_scope: isAfterSalesPolicyCategory(normalizedItem.category)
      ? normalizedItem.policy_scope
      : "",
    matched_required_materials: isAfterSalesPolicyCategory(
      normalizedItem.category,
    )
      ? normalizedItem.required_materials
      : [],
    matched_handling_process: isAfterSalesPolicyCategory(normalizedItem.category)
      ? normalizedItem.handling_process
      : "",
    match_reason: matchReason,
    tags: normalizedItem.tags,
    matched_terms: matchedTerms,
    matched_fields: matchedFields,
    relevance_score: score,
    content_excerpt: isFaqCategory(normalizedItem.category)
      ? summarizeText(normalizedItem.answer)
      : isServiceItemCategory(normalizedItem.category)
        ? summarizeText(normalizedItem.service_description)
        : isLocationHoursCategory(normalizedItem.category)
          ? summarizeText(
              `${normalizedItem.location_name}: ${normalizedItem.address}; ${normalizedItem.business_hours}`,
            )
          : isPricingCategory(normalizedItem.category)
            ? summarizeText(
                `${normalizedItem.price_item_name}: ${normalizedItem.price_amount_text}; ${normalizedItem.price_scope}; ${normalizedItem.price_note}`,
              )
            : isPromotionCategory(normalizedItem.category)
              ? summarizeText(
                  `${normalizedItem.promotion_name}: ${normalizedItem.promotion_summary}; ${normalizedItem.promotion_terms}; ${normalizedItem.validity_text}`,
                )
              : isAfterSalesPolicyCategory(normalizedItem.category)
                ? summarizeText(
                    `${normalizedItem.after_sales_policy_name}: ${normalizedItem.policy_summary}; ${normalizedItem.policy_scope}; ${normalizedItem.handling_process}`,
                  )
          : normalizedItem.content,
  };
};

const toKnowledgeReadModelItem = (item) => {
  const normalizedItem = normalizeKnowledgeItem(item);

  return {
    knowledge_item_id: normalizedItem.knowledge_item_id,
    tenant_id: normalizedItem.tenant_id,
    category: normalizedItem.category,
    type: normalizedItem.type,
    title: normalizedItem.title,
    source_title: normalizedItem.source_title,
    content: normalizedItem.content,
    question: normalizedItem.question,
    answer: normalizedItem.answer,
    answer_summary: summarizeText(normalizedItem.answer),
    aliases: normalizedItem.aliases,
    keywords: normalizedItem.keywords,
    service_name: normalizedItem.service_name,
    service_aliases: normalizedItem.service_aliases,
    service_description: normalizedItem.service_description,
    service_description_summary: summarizeText(normalizedItem.service_description),
    applicable_scope: normalizedItem.applicable_scope,
    duration_or_process: normalizedItem.duration_or_process,
    location_name: normalizedItem.location_name,
    address: normalizedItem.address,
    business_hours: normalizedItem.business_hours,
    address_aliases: normalizedItem.address_aliases,
    holiday_hours_note: normalizedItem.holiday_hours_note,
    exception_note: normalizedItem.exception_note,
    contact_hint: normalizedItem.contact_hint,
    address_hours_summary: summarizeText(
      [normalizedItem.address, normalizedItem.business_hours]
        .filter(Boolean)
        .join(" "),
    ),
    price_item_name: normalizedItem.price_item_name,
    price_aliases: normalizedItem.price_aliases,
    price_amount_text: normalizedItem.price_amount_text,
    price_scope: normalizedItem.price_scope,
    included_items: normalizedItem.included_items,
    excluded_items: normalizedItem.excluded_items,
    price_note: normalizedItem.price_note,
    price_summary: summarizeText(
      [
        normalizedItem.price_item_name,
        normalizedItem.price_amount_text,
        normalizedItem.price_scope,
        normalizedItem.price_note,
      ]
        .filter(Boolean)
        .join(" "),
    ),
    promotion_name: normalizedItem.promotion_name,
    promotion_aliases: normalizedItem.promotion_aliases,
    promotion_summary: normalizedItem.promotion_summary,
    promotion_terms: normalizedItem.promotion_terms,
    validity_text: normalizedItem.validity_text,
    promotion_note: normalizedItem.promotion_note,
    promotion_evidence_summary: summarizeText(
      [
        normalizedItem.promotion_name,
        normalizedItem.promotion_summary,
        normalizedItem.promotion_terms,
        normalizedItem.validity_text,
        normalizedItem.applicable_scope,
        normalizedItem.promotion_note,
      ]
        .filter(Boolean)
        .join(" "),
    ),
    after_sales_policy_name: normalizedItem.after_sales_policy_name,
    after_sales_aliases: normalizedItem.after_sales_aliases,
    policy_summary: normalizedItem.policy_summary,
    policy_scope: normalizedItem.policy_scope,
    required_materials: normalizedItem.required_materials,
    time_limit_text: normalizedItem.time_limit_text,
    handling_process: normalizedItem.handling_process,
    policy_note: normalizedItem.policy_note,
    after_sales_policy_evidence_summary: summarizeText(
      [
        normalizedItem.after_sales_policy_name,
        normalizedItem.policy_summary,
        normalizedItem.policy_scope,
        ...(normalizedItem.required_materials ?? []),
        normalizedItem.time_limit_text,
        normalizedItem.handling_process,
        normalizedItem.contact_hint,
        normalizedItem.policy_note,
      ]
        .filter(Boolean)
        .join(" "),
    ),
    status: normalizedItem.status,
    tags: normalizedItem.tags,
    updated_by_user_id: normalizedItem.updated_by_user_id,
    updated_at: normalizedItem.updated_at,
    usable_for_ai: normalizedItem.status === knowledgeItemStatuses.ACTIVE,
  };
};

export const createKnowledgeItem = ({
  context,
  store,
  category = knowledgeItemCategories.FAQ,
  title,
  sourceTitle,
  content,
  question,
  answer,
  aliases = [],
  keywords,
  serviceName,
  service_name: serviceNameSnake,
  serviceAliases = [],
  service_aliases: serviceAliasesSnake,
  serviceDescription,
  service_description: serviceDescriptionSnake,
  applicableScope,
  applicable_scope: applicableScopeSnake,
  durationOrProcess = "",
  duration_or_process: durationOrProcessSnake,
  locationName,
  location_name: locationNameSnake,
  address,
  businessHours,
  business_hours: businessHoursSnake,
  addressAliases = [],
  address_aliases: addressAliasesSnake,
  holidayHoursNote = "",
  holiday_hours_note: holidayHoursNoteSnake,
  exceptionNote = "",
  exception_note: exceptionNoteSnake,
  contactHint = "",
  contact_hint: contactHintSnake,
  priceItemName,
  price_item_name: priceItemNameSnake,
  priceAliases = [],
  price_aliases: priceAliasesSnake,
  priceAmountText,
  price_amount_text: priceAmountTextSnake,
  priceScope,
  price_scope: priceScopeSnake,
  includedItems = [],
  included_items: includedItemsSnake,
  excludedItems = [],
  excluded_items: excludedItemsSnake,
  priceNote = "",
  price_note: priceNoteSnake,
  promotionName,
  promotion_name: promotionNameSnake,
  promotionAliases = [],
  promotion_aliases: promotionAliasesSnake,
  promotionSummary,
  promotion_summary: promotionSummarySnake,
  promotionTerms,
  promotion_terms: promotionTermsSnake,
  validityText,
  validity_text: validityTextSnake,
  promotionNote = "",
  promotion_note: promotionNoteSnake,
  afterSalesPolicyName,
  after_sales_policy_name: afterSalesPolicyNameSnake,
  afterSalesAliases = [],
  after_sales_aliases: afterSalesAliasesSnake,
  policySummary,
  policy_summary: policySummarySnake,
  policyScope,
  policy_scope: policyScopeSnake,
  requiredMaterials = [],
  required_materials: requiredMaterialsSnake,
  timeLimitText = "",
  time_limit_text: timeLimitTextSnake,
  handlingProcess,
  handling_process: handlingProcessSnake,
  policyNote = "",
  policy_note: policyNoteSnake,
  status,
  tags = [],
  enabled = true,
  updatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedUpdatedAt = requireString(updatedAt, "updatedAt");
  const normalizedCategory = normalizeEnum({
    value: category,
    fieldName: "category",
    allowedValues: Object.values(knowledgeItemCategories),
    fallback: knowledgeItemCategories.FAQ,
  });
  const effectiveServiceName = serviceName ?? serviceNameSnake;
  const effectiveServiceAliases = serviceAliasesSnake ?? serviceAliases;
  const effectiveServiceDescription =
    serviceDescription ?? serviceDescriptionSnake;
  const effectiveApplicableScope = applicableScope ?? applicableScopeSnake;
  const effectiveDurationOrProcess =
    durationOrProcessSnake ?? durationOrProcess;
  const effectiveLocationName = locationName ?? locationNameSnake;
  const effectiveBusinessHours = businessHours ?? businessHoursSnake;
  const effectiveAddressAliases = addressAliasesSnake ?? addressAliases;
  const effectiveHolidayHoursNote =
    holidayHoursNoteSnake ?? holidayHoursNote;
  const effectiveExceptionNote = exceptionNoteSnake ?? exceptionNote;
  const effectiveContactHint = contactHintSnake ?? contactHint;
  const effectivePriceItemName = priceItemName ?? priceItemNameSnake;
  const effectivePriceAliases = priceAliasesSnake ?? priceAliases;
  const effectivePriceAmountText = priceAmountText ?? priceAmountTextSnake;
  const effectivePriceScope = priceScope ?? priceScopeSnake;
  const effectiveIncludedItems = includedItemsSnake ?? includedItems;
  const effectiveExcludedItems = excludedItemsSnake ?? excludedItems;
  const effectivePriceNote = priceNoteSnake ?? priceNote;
  const effectivePromotionName = promotionName ?? promotionNameSnake;
  const effectivePromotionAliases =
    promotionAliasesSnake ?? promotionAliases;
  const effectivePromotionSummary = promotionSummary ?? promotionSummarySnake;
  const effectivePromotionTerms = promotionTerms ?? promotionTermsSnake;
  const effectiveValidityText = validityText ?? validityTextSnake;
  const effectivePromotionNote = promotionNoteSnake ?? promotionNote;
  const effectiveAfterSalesPolicyName =
    afterSalesPolicyName ?? afterSalesPolicyNameSnake;
  const effectiveAfterSalesAliases =
    afterSalesAliasesSnake ?? afterSalesAliases;
  const effectivePolicySummary = policySummary ?? policySummarySnake;
  const effectivePolicyScope = policyScope ?? policyScopeSnake;
  const effectiveRequiredMaterials =
    requiredMaterialsSnake ?? requiredMaterials;
  const effectiveTimeLimitText = timeLimitTextSnake ?? timeLimitText;
  const effectiveHandlingProcess = handlingProcess ?? handlingProcessSnake;
  const effectivePolicyNote = policyNoteSnake ?? policyNote;
  const normalizedTitle = requireString(
    title ??
      (isFaqCategory(normalizedCategory) ? question : undefined) ??
      (isServiceItemCategory(normalizedCategory)
        ? effectiveServiceName
        : undefined) ??
      (isLocationHoursCategory(normalizedCategory)
        ? effectiveLocationName
        : undefined) ??
      (isPricingCategory(normalizedCategory)
        ? effectivePriceItemName
        : undefined) ??
      (isPromotionCategory(normalizedCategory)
        ? effectivePromotionName
        : undefined) ??
      (isAfterSalesPolicyCategory(normalizedCategory)
        ? effectiveAfterSalesPolicyName
        : undefined),
    "title",
  );
  const normalizedContent = requireString(
    content ??
      (isFaqCategory(normalizedCategory) ? answer : undefined) ??
      (isServiceItemCategory(normalizedCategory)
        ? effectiveServiceDescription
        : undefined) ??
      (isLocationHoursCategory(normalizedCategory)
        ? [address, effectiveBusinessHours].filter(Boolean).join(" ")
        : undefined) ??
      (isPricingCategory(normalizedCategory)
        ? [
            effectivePriceAmountText,
            effectivePriceScope,
            effectivePriceNote,
          ]
            .filter(Boolean)
            .join(" ")
        : undefined) ??
      (isPromotionCategory(normalizedCategory)
        ? [
            effectivePromotionSummary,
            effectivePromotionTerms,
            effectiveValidityText,
            effectiveApplicableScope,
            effectivePromotionNote,
          ]
            .filter(Boolean)
            .join(" ")
        : undefined) ??
      (isAfterSalesPolicyCategory(normalizedCategory)
        ? [
            effectivePolicySummary,
            effectivePolicyScope,
            ...(effectiveRequiredMaterials ?? []),
            effectiveTimeLimitText,
            effectiveHandlingProcess,
            effectiveContactHint,
            effectivePolicyNote,
          ]
            .filter(Boolean)
            .join(" ")
        : undefined),
    "content",
  );
  const normalizedStatus = normalizeKnowledgeStatus({ status, enabled });
  const knowledgeItems = recordsFor(store, "knowledge_items");
  const knowledgeItemId = createScopedId(
    "knowledge",
    [authenticatedContext.tenant_id, normalizedTitle],
    knowledgeItems,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_KNOWLEDGE_ITEMS,
    action: "knowledge_items.create",
    resourceType: "knowledge_items",
    resourceId: knowledgeItemId,
    audit,
  });

  const item = {
    id: knowledgeItemId,
    knowledge_item_id: knowledgeItemId,
    tenant_id: authenticatedContext.tenant_id,
    category: normalizedCategory,
    type: normalizedCategory,
    title: normalizedTitle,
    source_title:
      typeof sourceTitle === "string" && sourceTitle.trim() !== ""
        ? sourceTitle.trim()
        : normalizedTitle,
    content: normalizedContent,
    question: isFaqCategory(normalizedCategory)
      ? requireString(question ?? normalizedTitle, "question")
      : "",
    answer: isFaqCategory(normalizedCategory)
      ? requireString(answer ?? normalizedContent, "answer")
      : "",
    aliases: isFaqCategory(normalizedCategory)
      ? normalizeTextList(aliases, "alias")
      : [],
    keywords:
      isFaqCategory(normalizedCategory) ||
      isServiceItemCategory(normalizedCategory) ||
      isLocationHoursCategory(normalizedCategory) ||
      isPricingCategory(normalizedCategory) ||
      isPromotionCategory(normalizedCategory) ||
      isAfterSalesPolicyCategory(normalizedCategory)
        ? normalizeTextList(keywords ?? tags, "keyword")
        : [],
    service_name: isServiceItemCategory(normalizedCategory)
      ? requireString(effectiveServiceName ?? normalizedTitle, "serviceName")
      : "",
    service_aliases: isServiceItemCategory(normalizedCategory)
      ? normalizeTextList(effectiveServiceAliases, "serviceAlias")
      : [],
    service_description: isServiceItemCategory(normalizedCategory)
      ? requireString(
          effectiveServiceDescription ?? normalizedContent,
          "serviceDescription",
        )
      : "",
    applicable_scope:
      isServiceItemCategory(normalizedCategory) ||
      isPromotionCategory(normalizedCategory)
        ? requireString(
            effectiveApplicableScope ??
              (isPromotionCategory(normalizedCategory)
                ? "Staff must verify promotion applicability."
                : undefined),
            "applicableScope",
          )
        : "",
    duration_or_process: isServiceItemCategory(normalizedCategory)
      ? typeof effectiveDurationOrProcess === "string"
        ? effectiveDurationOrProcess.trim()
        : ""
      : "",
    location_name: isLocationHoursCategory(normalizedCategory)
      ? requireString(effectiveLocationName ?? normalizedTitle, "locationName")
      : "",
    address: isLocationHoursCategory(normalizedCategory)
      ? requireString(address ?? normalizedContent, "address")
      : "",
    business_hours: isLocationHoursCategory(normalizedCategory)
      ? requireString(
          effectiveBusinessHours ?? "Staff must verify current business hours.",
          "businessHours",
        )
      : "",
    address_aliases: isLocationHoursCategory(normalizedCategory)
      ? normalizeTextList(effectiveAddressAliases ?? aliases, "addressAlias")
      : [],
    holiday_hours_note: isLocationHoursCategory(normalizedCategory)
      ? typeof effectiveHolidayHoursNote === "string"
        ? effectiveHolidayHoursNote.trim()
        : ""
      : "",
    exception_note: isLocationHoursCategory(normalizedCategory)
      ? typeof effectiveExceptionNote === "string"
        ? effectiveExceptionNote.trim()
        : ""
      : "",
    contact_hint:
      isLocationHoursCategory(normalizedCategory) ||
      isAfterSalesPolicyCategory(normalizedCategory)
        ? typeof effectiveContactHint === "string"
          ? effectiveContactHint.trim()
          : ""
        : "",
    price_item_name: isPricingCategory(normalizedCategory)
      ? requireString(
          effectivePriceItemName ?? normalizedTitle,
          "priceItemName",
        )
      : "",
    price_aliases: isPricingCategory(normalizedCategory)
      ? normalizeTextList(effectivePriceAliases ?? aliases, "priceAlias")
      : [],
    price_amount_text: isPricingCategory(normalizedCategory)
      ? requireString(
          effectivePriceAmountText ?? normalizedContent,
          "priceAmountText",
        )
      : "",
    price_scope: isPricingCategory(normalizedCategory)
      ? requireString(
          effectivePriceScope ?? "Staff must verify applicable price scope.",
          "priceScope",
        )
      : "",
    included_items: isPricingCategory(normalizedCategory)
      ? normalizeTextList(effectiveIncludedItems, "includedItem")
      : [],
    excluded_items: isPricingCategory(normalizedCategory)
      ? normalizeTextList(effectiveExcludedItems, "excludedItem")
      : [],
    price_note: isPricingCategory(normalizedCategory)
      ? typeof effectivePriceNote === "string"
        ? effectivePriceNote.trim()
        : ""
      : "",
    promotion_name: isPromotionCategory(normalizedCategory)
      ? requireString(
          effectivePromotionName ?? normalizedTitle,
          "promotionName",
        )
      : "",
    promotion_aliases: isPromotionCategory(normalizedCategory)
      ? normalizeTextList(effectivePromotionAliases ?? aliases, "promotionAlias")
      : [],
    promotion_summary: isPromotionCategory(normalizedCategory)
      ? requireString(
          effectivePromotionSummary ?? normalizedContent,
          "promotionSummary",
        )
      : "",
    promotion_terms: isPromotionCategory(normalizedCategory)
      ? requireString(
          effectivePromotionTerms ??
            "Staff must verify promotion terms before replying.",
          "promotionTerms",
        )
      : "",
    validity_text: isPromotionCategory(normalizedCategory)
      ? requireString(
          effectiveValidityText ??
            "Staff must verify promotion validity before replying.",
          "validityText",
        )
      : "",
    promotion_note: isPromotionCategory(normalizedCategory)
      ? typeof effectivePromotionNote === "string"
        ? effectivePromotionNote.trim()
        : ""
      : "",
    after_sales_policy_name: isAfterSalesPolicyCategory(normalizedCategory)
      ? requireString(
          effectiveAfterSalesPolicyName ?? normalizedTitle,
          "afterSalesPolicyName",
        )
      : "",
    after_sales_aliases: isAfterSalesPolicyCategory(normalizedCategory)
      ? normalizeTextList(
          effectiveAfterSalesAliases ?? aliases,
          "afterSalesAlias",
        )
      : [],
    policy_summary: isAfterSalesPolicyCategory(normalizedCategory)
      ? requireString(
          effectivePolicySummary ?? normalizedContent,
          "policySummary",
        )
      : "",
    policy_scope: isAfterSalesPolicyCategory(normalizedCategory)
      ? requireString(
          effectivePolicyScope ??
            "Staff must verify whether this after-sales policy applies.",
          "policyScope",
        )
      : "",
    required_materials: isAfterSalesPolicyCategory(normalizedCategory)
      ? normalizeTextList(effectiveRequiredMaterials, "requiredMaterial")
      : [],
    time_limit_text: isAfterSalesPolicyCategory(normalizedCategory)
      ? typeof effectiveTimeLimitText === "string"
        ? effectiveTimeLimitText.trim()
        : ""
      : "",
    handling_process: isAfterSalesPolicyCategory(normalizedCategory)
      ? requireString(
          effectiveHandlingProcess ??
            "Staff must verify the order or service record before explaining handling steps.",
          "handlingProcess",
        )
      : "",
    policy_note: isAfterSalesPolicyCategory(normalizedCategory)
      ? typeof effectivePolicyNote === "string"
        ? effectivePolicyNote.trim()
        : ""
      : "",
    tags: normalizeTags(tags),
    status: normalizedStatus,
    enabled: normalizedStatus === knowledgeItemStatuses.ACTIVE,
    created_by_user_id: authenticatedContext.user_id,
    updated_by_user_id: authenticatedContext.user_id,
    updated_at: normalizedUpdatedAt,
  };

  knowledgeItems.push(item);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "knowledge_items.mock_created",
    resource_type: "knowledge_items",
    resource_id: item.id,
    detail: {
      category: item.category,
      status: item.status,
      faq_question_recorded: isFaqCategory(item.category),
      faq_answer_recorded: isFaqCategory(item.category),
      service_item_recorded: isServiceItemCategory(item.category),
      service_name_recorded: Boolean(item.service_name),
      address_hours_recorded: isLocationHoursCategory(item.category),
      location_name_recorded: Boolean(item.location_name),
      address_recorded: Boolean(item.address),
      business_hours_recorded: Boolean(item.business_hours),
      pricing_recorded: isPricingCategory(item.category),
      price_item_name_recorded: Boolean(item.price_item_name),
      price_amount_text_recorded: Boolean(item.price_amount_text),
      promotion_recorded: isPromotionCategory(item.category),
      promotion_name_recorded: Boolean(item.promotion_name),
      promotion_terms_recorded: Boolean(item.promotion_terms),
      after_sales_policy_recorded: isAfterSalesPolicyCategory(item.category),
      after_sales_policy_name_recorded: Boolean(
        item.after_sales_policy_name,
      ),
      after_sales_handling_process_recorded: Boolean(item.handling_process),
      tags: item.tags,
      enabled: item.enabled,
      mock_store_only: true,
      vector_store_used: false,
      real_model_network_called: false,
      doubao_api_called: false,
    },
  });

  return item;
};

export const updateKnowledgeItem = ({
  context,
  store,
  knowledgeItemId,
  patch,
  updatedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedKnowledgeItemId = requireString(
    knowledgeItemId,
    "knowledgeItemId",
  );
  const normalizedUpdatedAt = requireString(updatedAt, "updatedAt");

  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new Error("patch is required.");
  }

  const visibleItem = readTenantKnowledgeItems({
    context: authenticatedContext,
    store,
    audit,
  }).find((item) => (item.knowledge_item_id ?? item.id) === normalizedKnowledgeItemId);

  if (!visibleItem) {
    throw new Error("knowledge item was not found for the current tenant.");
  }

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_KNOWLEDGE_ITEMS,
    action: "knowledge_items.update",
    resourceType: "knowledge_items",
    resourceId: normalizedKnowledgeItemId,
    record: visibleItem,
    audit,
  });

  const nextItem = normalizeKnowledgeItem(visibleItem);

  for (const field of editableKnowledgeFields) {
    if (!(field in patch)) {
      continue;
    }

    if (field === "category") {
      nextItem.category = normalizeEnum({
        value: patch.category,
        fieldName: "category",
        allowedValues: Object.values(knowledgeItemCategories),
        fallback: knowledgeItemCategories.FAQ,
      });
      nextItem.type = nextItem.category;
    } else if (field === "title") {
      nextItem.title = requireString(patch.title, "title");
    } else if (field === "source_title") {
      nextItem.source_title = requireString(patch.source_title, "source_title");
    } else if (field === "content") {
      nextItem.content = requireString(patch.content, "content");
    } else if (field === "question") {
      nextItem.question = requireString(patch.question, "question");
    } else if (field === "answer") {
      nextItem.answer = requireString(patch.answer, "answer");
    } else if (field === "aliases") {
      nextItem.aliases = normalizeTextList(patch.aliases, "alias");
    } else if (field === "keywords") {
      nextItem.keywords = normalizeTextList(patch.keywords, "keyword");
    } else if (field === "service_name") {
      nextItem.service_name = requireString(patch.service_name, "service_name");
      if (isServiceItemCategory(nextItem.category)) {
        nextItem.title = nextItem.service_name;
      }
    } else if (field === "service_aliases") {
      nextItem.service_aliases = normalizeTextList(
        patch.service_aliases,
        "service_alias",
      );
    } else if (field === "service_description") {
      nextItem.service_description = requireString(
        patch.service_description,
        "service_description",
      );
      if (isServiceItemCategory(nextItem.category)) {
        nextItem.content = nextItem.service_description;
      }
    } else if (field === "applicable_scope") {
      nextItem.applicable_scope = requireString(
        patch.applicable_scope,
        "applicable_scope",
      );
      if (isPromotionCategory(nextItem.category)) {
        nextItem.content = buildPromotionContent(nextItem);
      }
    } else if (field === "duration_or_process") {
      nextItem.duration_or_process =
        typeof patch.duration_or_process === "string"
          ? patch.duration_or_process.trim()
          : "";
    } else if (field === "location_name") {
      nextItem.location_name = requireString(
        patch.location_name,
        "location_name",
      );
      if (isLocationHoursCategory(nextItem.category)) {
        nextItem.title = nextItem.location_name;
      }
    } else if (field === "address") {
      nextItem.address = requireString(patch.address, "address");
      if (isLocationHoursCategory(nextItem.category)) {
        nextItem.content = [nextItem.address, nextItem.business_hours]
          .filter(Boolean)
          .join(" ");
      }
    } else if (field === "business_hours") {
      nextItem.business_hours = requireString(
        patch.business_hours,
        "business_hours",
      );
      if (isLocationHoursCategory(nextItem.category)) {
        nextItem.content = [nextItem.address, nextItem.business_hours]
          .filter(Boolean)
          .join(" ");
      }
    } else if (field === "address_aliases") {
      nextItem.address_aliases = normalizeTextList(
        patch.address_aliases,
        "address_alias",
      );
    } else if (field === "holiday_hours_note") {
      nextItem.holiday_hours_note =
        typeof patch.holiday_hours_note === "string"
          ? patch.holiday_hours_note.trim()
          : "";
    } else if (field === "exception_note") {
      nextItem.exception_note =
        typeof patch.exception_note === "string"
          ? patch.exception_note.trim()
          : "";
    } else if (field === "contact_hint") {
      nextItem.contact_hint =
        typeof patch.contact_hint === "string" ? patch.contact_hint.trim() : "";
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.content = buildAfterSalesPolicyContent(nextItem);
      }
    } else if (field === "price_item_name") {
      nextItem.price_item_name = requireString(
        patch.price_item_name,
        "price_item_name",
      );
      if (isPricingCategory(nextItem.category)) {
        nextItem.title = nextItem.price_item_name;
      }
    } else if (field === "price_aliases") {
      nextItem.price_aliases = normalizeTextList(
        patch.price_aliases,
        "price_alias",
      );
    } else if (field === "price_amount_text") {
      nextItem.price_amount_text = requireString(
        patch.price_amount_text,
        "price_amount_text",
      );
      if (isPricingCategory(nextItem.category)) {
        nextItem.content = buildPricingContent(nextItem);
      }
    } else if (field === "price_scope") {
      nextItem.price_scope = requireString(patch.price_scope, "price_scope");
      if (isPricingCategory(nextItem.category)) {
        nextItem.content = buildPricingContent(nextItem);
      }
    } else if (field === "included_items") {
      nextItem.included_items = normalizeTextList(
        patch.included_items,
        "included_item",
      );
    } else if (field === "excluded_items") {
      nextItem.excluded_items = normalizeTextList(
        patch.excluded_items,
        "excluded_item",
      );
    } else if (field === "price_note") {
      nextItem.price_note =
        typeof patch.price_note === "string" ? patch.price_note.trim() : "";
      if (isPricingCategory(nextItem.category)) {
        nextItem.content = buildPricingContent(nextItem);
      }
    } else if (field === "promotion_name") {
      nextItem.promotion_name = requireString(
        patch.promotion_name,
        "promotion_name",
      );
      if (isPromotionCategory(nextItem.category)) {
        nextItem.title = nextItem.promotion_name;
      }
    } else if (field === "promotion_aliases") {
      nextItem.promotion_aliases = normalizeTextList(
        patch.promotion_aliases,
        "promotion_alias",
      );
    } else if (field === "promotion_summary") {
      nextItem.promotion_summary = requireString(
        patch.promotion_summary,
        "promotion_summary",
      );
      if (isPromotionCategory(nextItem.category)) {
        nextItem.content = buildPromotionContent(nextItem);
      }
    } else if (field === "promotion_terms") {
      nextItem.promotion_terms = requireString(
        patch.promotion_terms,
        "promotion_terms",
      );
      if (isPromotionCategory(nextItem.category)) {
        nextItem.content = buildPromotionContent(nextItem);
      }
    } else if (field === "validity_text") {
      nextItem.validity_text = requireString(
        patch.validity_text,
        "validity_text",
      );
      if (isPromotionCategory(nextItem.category)) {
        nextItem.content = buildPromotionContent(nextItem);
      }
    } else if (field === "promotion_note") {
      nextItem.promotion_note =
        typeof patch.promotion_note === "string"
          ? patch.promotion_note.trim()
          : "";
      if (isPromotionCategory(nextItem.category)) {
        nextItem.content = buildPromotionContent(nextItem);
      }
    } else if (field === "after_sales_policy_name") {
      nextItem.after_sales_policy_name = requireString(
        patch.after_sales_policy_name,
        "after_sales_policy_name",
      );
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.title = nextItem.after_sales_policy_name;
      }
    } else if (field === "after_sales_aliases") {
      nextItem.after_sales_aliases = normalizeTextList(
        patch.after_sales_aliases,
        "after_sales_alias",
      );
    } else if (field === "policy_summary") {
      nextItem.policy_summary = requireString(
        patch.policy_summary,
        "policy_summary",
      );
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.content = buildAfterSalesPolicyContent(nextItem);
      }
    } else if (field === "policy_scope") {
      nextItem.policy_scope = requireString(
        patch.policy_scope,
        "policy_scope",
      );
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.content = buildAfterSalesPolicyContent(nextItem);
      }
    } else if (field === "required_materials") {
      nextItem.required_materials = normalizeTextList(
        patch.required_materials,
        "required_material",
      );
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.content = buildAfterSalesPolicyContent(nextItem);
      }
    } else if (field === "time_limit_text") {
      nextItem.time_limit_text =
        typeof patch.time_limit_text === "string"
          ? patch.time_limit_text.trim()
          : "";
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.content = buildAfterSalesPolicyContent(nextItem);
      }
    } else if (field === "handling_process") {
      nextItem.handling_process = requireString(
        patch.handling_process,
        "handling_process",
      );
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.content = buildAfterSalesPolicyContent(nextItem);
      }
    } else if (field === "policy_note") {
      nextItem.policy_note =
        typeof patch.policy_note === "string" ? patch.policy_note.trim() : "";
      if (isAfterSalesPolicyCategory(nextItem.category)) {
        nextItem.content = buildAfterSalesPolicyContent(nextItem);
      }
    } else if (field === "status") {
      nextItem.status = normalizeKnowledgeStatus({ status: patch.status });
      nextItem.enabled = nextItem.status === knowledgeItemStatuses.ACTIVE;
    } else if (field === "tags") {
      nextItem.tags = normalizeTags(patch.tags);
    }
  }

  nextItem.updated_by_user_id = authenticatedContext.user_id;
  nextItem.updated_at = normalizedUpdatedAt;

  Object.assign(visibleItem, normalizeKnowledgeItem(nextItem));

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "knowledge_items.mock_updated",
    resource_type: "knowledge_items",
    resource_id: visibleItem.id,
    detail: {
      updated_fields: editableKnowledgeFields.filter((field) => field in patch),
      category: visibleItem.category,
      status: visibleItem.status,
      mock_store_only: true,
      vector_store_used: false,
      real_model_network_called: false,
      doubao_api_called: false,
      training_used: false,
      platform_message_sent: false,
    },
  });

  return visibleItem;
};

export const readTenantKnowledgeBase = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const items = readTenantKnowledgeItems({
    context: authenticatedContext,
    store,
    audit,
  }).map(toKnowledgeReadModelItem);

  return {
    tenant_id: authenticatedContext.tenant_id,
    items,
    categories: Object.values(knowledgeItemCategories),
    statuses: Object.values(knowledgeItemStatuses),
    active_count: items.filter((item) => item.status === knowledgeItemStatuses.ACTIVE)
      .length,
    mock_store_only: true,
    vector_store_used: false,
    training_used: false,
    real_model_network_called: false,
    platform_message_sent: false,
  };
};

export const readTenantAiAvailableContext = ({ context, store, audit }) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const knowledgeBase = readTenantKnowledgeBase({
    context: authenticatedContext,
    store,
    audit,
  });
  const merchantAiContext = readTenantMerchantAiContext({
    context: authenticatedContext,
    store,
    audit,
  });
  const activeKnowledgeItems = knowledgeBase.items.filter(
    (item) => item.usable_for_ai,
  );

  return {
    tenant_id: authenticatedContext.tenant_id,
    knowledge_items: activeKnowledgeItems,
    knowledge_categories: Object.values(knowledgeItemCategories),
    merchant_variables: {
      tenant_id: merchantAiContext.tenant_id,
      shop_name: merchantAiContext.shop_name,
      industry: merchantAiContext.industry,
      category: merchantAiContext.category,
      business_hours: merchantAiContext.business_hours,
      address: merchantAiContext.address,
      service_scope: merchantAiContext.service_scope,
      tone_style: merchantAiContext.tone_style,
      forbidden_promises: merchantAiContext.forbidden_promises,
      attention_notes: merchantAiContext.attention_notes,
      missing_facts: merchantAiContext.missing_facts,
      context_warnings: merchantAiContext.context_warnings,
      source_status: merchantAiContext.source_status,
    },
    boundary_notes: [
      "Merchant variables provide tenant-scoped context but do not override knowledge facts.",
      "When no active knowledge item supports a fact, the AI candidate must not invent it and must keep human review required.",
    ],
    missing_knowledge_prompt:
      activeKnowledgeItems.length === 0
        ? "No active tenant knowledge item is available; staff must add or verify facts before customer-facing use."
        : "",
    mock_read_model_only: true,
    vector_store_used: false,
    training_used: false,
    real_model_network_called: false,
    hooks_called: false,
    platform_message_sent: false,
  };
};

export const buildMockRetrievalContext = ({
  context,
  store,
  conversationText,
  tags = [],
  limit = 3,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedText = requireString(conversationText, "conversationText");
  const normalizedTags = normalizeTags(tags);
  const queryTokens = unique([
    ...tokenize(normalizedText),
    ...normalizedTags.flatMap((tag) => tokenize(tag)),
  ]);
  const enabledItems = readTenantKnowledgeItems({
    context: authenticatedContext,
    store,
    audit,
  })
    .map(normalizeKnowledgeItem)
    .filter((item) => item.status === knowledgeItemStatuses.ACTIVE);

  const contextSources = enabledItems
    .map((item) =>
      scoreKnowledgeItem({
        item,
        queryText: normalizedText,
        queryTokens,
        queryTags: normalizedTags,
      }),
    )
    .filter((result) => result.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        right.item.updated_at.localeCompare(left.item.updated_at) ||
        left.item.id.localeCompare(right.item.id),
    )
    .slice(0, limit)
    .map(toContextSource);

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "knowledge_items.mock_retrieved",
    resource_type: "knowledge_items",
    resource_id: "system_query",
    detail: {
      query_tags: normalizedTags,
      query_token_count: queryTokens.length,
      source_count: contextSources.length,
      mock_retrieval_only: true,
      embedding_used: false,
      vector_store_used: false,
      real_model_network_called: false,
      doubao_api_called: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    provider: mockRetrievalMetadata.provider,
    disclaimer: mockRetrievalMetadata.disclaimer,
    query_text: normalizedText,
    query_tags: normalizedTags,
    context_sources: contextSources,
    embedding_used: false,
    vector_store_used: false,
    real_model_network_called: false,
    doubao_api_called: false,
  };
};

export const buildMockRetrievalContextForConversation = ({
  context,
  store,
  conversationId,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedConversationId = requireString(conversationId, "conversationId");
  const conversation = findVisibleConversation({
    context: authenticatedContext,
    store,
    conversationId: normalizedConversationId,
    audit,
  });

  if (!conversation) {
    throw new Error("conversation was not found for the current tenant.");
  }

  const messages = readConversationMessages({
    context: authenticatedContext,
    store,
    conversationId: conversation.id,
    audit,
  });
  const customer = readTenantCustomers({ context: authenticatedContext, store, audit }).find(
    (record) => record.id === conversation.customer_id,
  );
  const conversationText = getConversationText({ messages, conversation });
  const tags = unique([
    conversation.intent,
    conversation.risk_level,
    ...(customer?.tags ?? []),
  ]);

  return buildMockRetrievalContext({
    context: authenticatedContext,
    store,
    conversationText,
    tags,
    audit,
  });
};
