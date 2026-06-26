export const mockModelProviderMetadata = Object.freeze({
  provider: "mock_local_deterministic",
  model_name: "mock-model-provider-phase-3-3",
  provider_type: "local_mock",
  deterministic: true,
  network_access: false,
  real_model_call: false,
  training_used: false,
  vector_store_used: false,
  hooks_called: false,
  platform_side_effects: false,
  disclaimer:
    "Phase 3.3 Mock ModelProvider only. This is local deterministic candidate output, not Doubao/OpenAI/API output, and it will not be sent automatically.",
});

const normalizeForbiddenPromises = (forbiddenPromises) =>
  Array.isArray(forbiddenPromises) && forbiddenPromises.length > 0
    ? forbiddenPromises.join("; ")
    : "No merchant-specific forbidden promises configured.";

const normalizeAttentionNotes = (attentionNotes) =>
  Array.isArray(attentionNotes) && attentionNotes.length > 0
    ? attentionNotes.join("; ")
    : "No merchant-specific attention notes configured.";

const normalizeMissingFacts = (missingFacts) =>
  Array.isArray(missingFacts) && missingFacts.length > 0
    ? missingFacts.join(", ")
    : "none";

const hasAppliedStyleContext = (styleApplicationContext) =>
  styleApplicationContext?.context_status ===
    "style_references_applied_to_mock_draft" &&
  Array.isArray(styleApplicationContext.applied_style_references) &&
  styleApplicationContext.applied_style_references.length > 0;

const buildStyledAcknowledgement = ({
  aiContext,
  styleApplicationContext,
}) => {
  if (!hasAppliedStyleContext(styleApplicationContext)) {
    return `We have received your message. Based on ${aiContext.shop_name}'s current merchant AI variables, a staff member should confirm details before making availability, factual detail, or final handling promises.`;
  }

  const opening = styleApplicationContext.applied_opening;
  const tone = styleApplicationContext.default_tone.toLowerCase();

  if (tone.includes("appointment") || tone.includes("friendly")) {
    return `${opening}. Our staff will confirm a suitable appointment or service detail before we promise the next step for ${aiContext.shop_name}.`;
  }

  if (tone.includes("careful") || tone.includes("staff-confirmed")) {
    return `${opening} the relevant record first, then staff will carefully confirm the next step for ${aiContext.shop_name} before making any final promise.`;
  }

  return `${opening}. Staff will confirm details for ${aiContext.shop_name} before making availability, factual detail, or final handling promises.`;
};

const hasPricingIntent = ({ conversation, customerMessage }) => {
  const text = `${conversation.intent ?? ""} ${conversation.last_message_preview ?? ""} ${
    customerMessage?.content ?? ""
  }`.toLowerCase();
  const terms = [
    "price",
    "pricing",
    "cost",
    "fee",
    "charge",
    "how much",
    "package price",
    "\u4ef7\u683c",
    "\u591a\u5c11\u94b1",
    "\u6536\u8d39",
    "\u8d39\u7528",
    "\u5957\u9910\u4ef7",
    "\u4ef7\u4f4d",
    "\u62a5\u4ef7",
  ];

  return terms.some((term) => text.includes(term));
};

const hasPromotionIntent = ({ conversation, customerMessage }) => {
  const text = `${conversation.intent ?? ""} ${conversation.last_message_preview ?? ""} ${
    customerMessage?.content ?? ""
  }`.toLowerCase();
  const terms = [
    "promotion",
    "discount",
    "coupon",
    "voucher",
    "deal",
    "offer",
    "campaign",
    "activity",
    "package discount",
    "\u4f18\u60e0",
    "\u6d3b\u52a8",
    "\u6298\u6263",
    "\u5238",
    "\u4f18\u60e0\u5238",
    "\u5957\u9910\u4f18\u60e0",
    "\u6709\u6ca1\u6709\u6d3b\u52a8",
  ];

  return terms.some((term) => text.includes(term));
};

const hasAfterSalesPolicyIntent = ({ conversation, customerMessage }) => {
  const text = `${conversation.intent ?? ""} ${conversation.last_message_preview ?? ""} ${
    customerMessage?.content ?? ""
  }`.toLowerCase();
  const terms = [
    "after-sales",
    "after sales",
    "after_sales",
    "refund",
    "return",
    "exchange",
    "warranty",
    "repair",
    "complaint",
    "compensation",
    "how to handle",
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
  ];

  return terms.some((term) => text.includes(term));
};

export const createMockModelProvider = () => ({
  ...mockModelProviderMetadata,
  generateReplyCandidate({
    merchantAiContext,
    tenantConfig,
    conversation,
    customerMessage,
    retrievalContext,
    styleApplicationContext,
  }) {
    const aiContext = merchantAiContext ?? tenantConfig;
    const contextTitles = retrievalContext.context_sources
      .map((source) => source.title)
      .join(", ");
    const forbiddenPromises = normalizeForbiddenPromises(
      aiContext.forbidden_promises,
    );
    const attentionNotes = normalizeAttentionNotes(aiContext.attention_notes);
    const missingFacts = normalizeMissingFacts(aiContext.missing_facts);
    const contextSourcesUsed = retrievalContext.context_sources.map((source) => {
      const usedSource = {
        source_type: source.source_type,
        source_id: source.source_id,
        knowledge_item_id: source.knowledge_item_id ?? source.source_id,
        title: source.title,
        relevance_score: source.relevance_score ?? 0,
      };

      if (source.category) {
        usedSource.category = source.category;
      }

      if (source.source_title) {
        usedSource.source_title = source.source_title;
      }

      if (source.status) {
        usedSource.status = source.status;
      }

      if (source.knowledge_category) {
        usedSource.knowledge_category = source.knowledge_category;
      }

      if (source.matched_question) {
        usedSource.matched_question = source.matched_question;
      }

      if (source.matched_answer) {
        usedSource.matched_answer = source.matched_answer;
      }

      if (source.match_reason) {
        usedSource.match_reason = source.match_reason;
      }

      if (source.matched_service_name) {
        usedSource.matched_service_name = source.matched_service_name;
      }

      if (source.matched_service_description) {
        usedSource.matched_service_description =
          source.matched_service_description;
      }

      if (source.matched_scope) {
        usedSource.matched_scope = source.matched_scope;
      }

      if (source.service_aliases) {
        usedSource.service_aliases = source.service_aliases;
      }

      if (source.matched_location_name) {
        usedSource.matched_location_name = source.matched_location_name;
      }

      if (source.matched_address) {
        usedSource.matched_address = source.matched_address;
      }

      if (source.matched_business_hours) {
        usedSource.matched_business_hours = source.matched_business_hours;
      }

      if (source.address_aliases) {
        usedSource.address_aliases = source.address_aliases;
      }

      if (source.holiday_hours_note) {
        usedSource.holiday_hours_note = source.holiday_hours_note;
      }

      if (source.exception_note) {
        usedSource.exception_note = source.exception_note;
      }

      if (source.contact_hint) {
        usedSource.contact_hint = source.contact_hint;
      }

      if (source.matched_price_item_name) {
        usedSource.matched_price_item_name = source.matched_price_item_name;
      }

      if (source.matched_price_amount_text) {
        usedSource.matched_price_amount_text = source.matched_price_amount_text;
      }

      if (source.matched_price_scope) {
        usedSource.matched_price_scope = source.matched_price_scope;
      }

      if (source.price_aliases) {
        usedSource.price_aliases = source.price_aliases;
      }

      if (source.included_items) {
        usedSource.included_items = source.included_items;
      }

      if (source.excluded_items) {
        usedSource.excluded_items = source.excluded_items;
      }

      if (source.price_note) {
        usedSource.price_note = source.price_note;
      }

      if (source.matched_promotion_name) {
        usedSource.matched_promotion_name = source.matched_promotion_name;
      }

      if (source.matched_promotion_summary) {
        usedSource.matched_promotion_summary =
          source.matched_promotion_summary;
      }

      if (source.matched_promotion_terms) {
        usedSource.matched_promotion_terms = source.matched_promotion_terms;
      }

      if (source.matched_validity_text) {
        usedSource.matched_validity_text = source.matched_validity_text;
      }

      if (source.promotion_aliases) {
        usedSource.promotion_aliases = source.promotion_aliases;
      }

      if (source.applicable_scope) {
        usedSource.applicable_scope = source.applicable_scope;
      }

      if (source.promotion_note) {
        usedSource.promotion_note = source.promotion_note;
      }

      if (source.matched_policy_name) {
        usedSource.matched_policy_name = source.matched_policy_name;
      }

      if (source.matched_policy_summary) {
        usedSource.matched_policy_summary = source.matched_policy_summary;
      }

      if (source.matched_policy_scope) {
        usedSource.matched_policy_scope = source.matched_policy_scope;
      }

      if (source.matched_required_materials) {
        usedSource.matched_required_materials =
          source.matched_required_materials;
      }

      if (source.matched_handling_process) {
        usedSource.matched_handling_process =
          source.matched_handling_process;
      }

      if (source.after_sales_aliases) {
        usedSource.after_sales_aliases = source.after_sales_aliases;
      }

      if (source.time_limit_text) {
        usedSource.time_limit_text = source.time_limit_text;
      }

      if (source.policy_note) {
        usedSource.policy_note = source.policy_note;
      }

      return usedSource;
    });
    const hasMatchedPricingSource = contextSourcesUsed.some(
      (source) =>
        source.knowledge_category === "pricing" || source.category === "pricing",
    );
    const hasMatchedPromotionSource = contextSourcesUsed.some(
      (source) =>
        source.knowledge_category === "promotion" ||
        source.category === "promotion",
    );
    const hasMatchedAfterSalesPolicySource = contextSourcesUsed.some(
      (source) =>
        source.knowledge_category === "after_sales_policy" ||
        source.category === "after_sales_policy",
    );
    const pricingIntentWithoutBasis =
      hasPricingIntent({ conversation, customerMessage }) &&
      !hasMatchedPricingSource;
    const promotionIntentWithoutBasis =
      hasPromotionIntent({ conversation, customerMessage }) &&
      !hasMatchedPromotionSource;
    const afterSalesPolicyIntentWithoutBasis =
      hasAfterSalesPolicyIntent({ conversation, customerMessage }) &&
      !hasMatchedAfterSalesPolicySource;
    const safetyNotes = [
      "Human review is required before any customer-facing use.",
      "Automatic sending is disabled for this mock candidate.",
      ...(contextSourcesUsed.length === 0
        ? ["No matched tenant knowledge source; staff must verify factual details."]
        : [
            "Knowledge sources are the factual basis; merchant variables provide context and must not override them.",
          ]),
      ...(pricingIntentWithoutBasis
        ? [
            "No matched tenant pricing basis; staff must supplement pricing before quoting prices, and do not promise discounts.",
          ]
        : []),
      ...(hasMatchedPromotionSource
        ? [
            "Matched promotion sources are merchant-configured explanation only; staff must verify terms and validity before mentioning them, and no coupon, discount, or activity is automatically created or promised.",
          ]
        : []),
      ...(promotionIntentWithoutBasis
        ? [
            "No matched tenant promotion basis; staff must supplement promotion details and must not invent discounts, coupons, activity terms, or validity.",
          ]
        : []),
      ...(hasMatchedAfterSalesPolicySource
        ? [
            "Matched after-sales policy sources are merchant-configured explanation only; staff must verify applicability, materials, process, and time limits before replying, and no ticket, refund, return, exchange, compensation, responsibility decision, or platform action is created or promised.",
          ]
        : []),
      ...(afterSalesPolicyIntentWithoutBasis
        ? [
            "No matched tenant after-sales policy basis; staff must supplement after-sales policy details and must not invent policy, promise refund, return, exchange, compensation, responsibility decisions, or platform handling.",
          ]
        : []),
      ...(aiContext.missing_facts?.length > 0
        ? [`Missing merchant facts: ${missingFacts}; do not invent them.`]
        : []),
      ...(aiContext.forbidden_promises?.length > 0
        ? [`Respect forbidden promises: ${forbiddenPromises}.`]
        : []),
      ...(hasAppliedStyleContext(styleApplicationContext)
        ? [
            "Tenant style references changed wording only; fact_source_allowed=false and staff review is still required.",
          ]
        : [
            "No tenant style reference was applied; staff can adjust tone during human review.",
          ]),
    ];
    const styledAcknowledgement = buildStyledAcknowledgement({
      aiContext,
      styleApplicationContext,
    });
    const replyText = [
      `[Phase 3.3 mock AI candidate - ${aiContext.shop_name}]`,
      `Customer asked: "${customerMessage?.content ?? conversation.last_message_preview}"`,
      contextTitles
        ? `Mock matched merchant material: ${contextTitles}.`
        : "No mock merchant material was matched.",
      `Merchant context: industry=${aiContext.industry}, category=${aiContext.category}, hours=${aiContext.business_hours}, address=${aiContext.address}, scope=${aiContext.service_scope}.`,
      `Suggested reply: ${styledAcknowledgement}`,
      `Tone: ${aiContext.tone_style}.`,
      hasAppliedStyleContext(styleApplicationContext)
        ? `Applied style reference: ${styleApplicationContext.default_tone}; ${styleApplicationContext.application_notes.join(" ")}`
        : "Applied style reference: none; safe fallback wording used.",
      `Restricted promise rules configured: ${aiContext.forbidden_promises?.length ?? 0}.`,
      `Attention notes: ${attentionNotes}.`,
      `Missing facts: ${missingFacts}; do not invent missing merchant facts.`,
    ].join(" ");
    const candidate = {
      candidate_id: `${conversation.id}_mock_candidate_primary`,
      reply_text: replyText,
      intent: conversation.intent ?? "unknown",
      strategy: "acknowledge_with_staff_confirmation",
      confidence: 0.62,
      reason:
        "Deterministic local mock candidate based on the latest customer message, tenant merchant AI variables, and matched tenant knowledge context.",
      safety_notes: safetyNotes,
      context_sources_used: contextSourcesUsed,
    };

    return {
      candidate,
      candidates: [candidate],
      content: candidate.reply_text,
      prompt_context: {
        tenant_id: aiContext.tenant_id,
        shop_name: aiContext.shop_name,
        industry: aiContext.industry,
        category: aiContext.category,
        business_hours: aiContext.business_hours,
        address: aiContext.address,
        service_scope: aiContext.service_scope,
        tone_style: aiContext.tone_style,
        forbidden_promises: forbiddenPromises,
        attention_notes: attentionNotes,
        auto_reply_enabled: false,
        merchant_ai_context_source_status: aiContext.source_status,
        merchant_ai_context_missing_facts: aiContext.missing_facts ?? [],
        merchant_ai_context_warnings: aiContext.context_warnings ?? [],
        conversation_id: conversation.id,
        latest_customer_message_id: customerMessage?.id ?? "",
        latest_customer_message_content: customerMessage?.content ?? "",
        mock_retrieval_provider: retrievalContext.provider,
        model_provider: mockModelProviderMetadata.provider,
        model_name: mockModelProviderMetadata.model_name,
        model_provider_type: mockModelProviderMetadata.provider_type,
        model_provider_deterministic: true,
        real_model_call: false,
        context_sources: retrievalContext.context_sources,
        context_source_count: retrievalContext.context_sources.length,
        candidate_count: 1,
        primary_candidate_id: candidate.candidate_id,
        candidate_strategy: candidate.strategy,
        safety_notes: candidate.safety_notes,
        context_sources_used: candidate.context_sources_used,
        style_application_context: styleApplicationContext ?? null,
      },
      merchant_ai_context: aiContext,
      context_sources: retrievalContext.context_sources,
      retrieval_context: retrievalContext,
      confidence: candidate.confidence,
      risk_level: conversation.risk_level,
      requires_human_review: true,
      automatic_send_allowed: false,
    };
  },
});
