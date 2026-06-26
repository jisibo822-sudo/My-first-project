import {
  readConversationMessages,
  readTenantCustomers,
  readTenantConversations,
  readTenantConfigs,
  readTenantReplyDrafts,
} from "./mockDataStore.js";
import { createScopedId } from "./mockRecordIds.js";
import {
  authorizeProtectedOperation,
  permissions,
  requireAuthenticatedContext,
} from "./security.js";

export const mockReplySafetyMetadata = Object.freeze({
  hook_name: "local_mock_reply_safety",
  checked_by: "mock_hooks_phase_5_6",
  disclaimer:
    "Phase 5.6 local deterministic Mock Hooks only. This is not an external risk-control service and does not send platform messages.",
});

const highRiskRules = Object.freeze([
  Object.freeze({
    code: "refund_keyword",
    category: "refund",
    label: "refund",
    pattern: /\u9000\u6b3e|refund/i,
  }),
  Object.freeze({
    code: "complaint_keyword",
    category: "complaint",
    label: "complaint",
    pattern: /\u6295\u8bc9|complaint/i,
  }),
  Object.freeze({
    code: "bad_review_keyword",
    category: "bad_review",
    label: "bad review",
    pattern: /\u5dee\u8bc4|bad\s*review|negative\s*review/i,
  }),
  Object.freeze({
    code: "compensation_keyword",
    category: "amount_dispute",
    label: "compensation",
    pattern: /\u8d54\u507f|\u8865\u507f|compensation/i,
  }),
  Object.freeze({
    code: "amount_dispute_keyword",
    category: "amount_dispute",
    label: "amount dispute",
    pattern:
      /\u91d1\u989d\u4e89\u8bae|\u8d39\u7528\u4e89\u8bae|\u6263\u8d39\u4e89\u8bae|\u4e71\u6536\u8d39|\u591a\u6263|amount\s*dispute|payment\s*dispute|wrong\s*amount|overcharged/i,
  }),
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

const findVisibleDraft = ({ context, store, draftId, audit }) =>
  readTenantReplyDrafts({ context, store, audit }).find(
    (draft) => draft.id === draftId,
  );

const findVisibleConversation = ({ context, store, conversationId, audit }) =>
  readTenantConversations({ context, store, audit }).find(
    (conversation) => conversation.id === conversationId,
  );

const findVisibleCustomer = ({ context, store, customerId, audit }) =>
  readTenantCustomers({ context, store, audit }).find(
    (customer) => customer.id === customerId,
  );

const latestCustomerMessage = (messages) =>
  messages
    .filter((message) => message.sender_type === "customer")
    .sort((left, right) => right.created_at.localeCompare(left.created_at))[0] ??
  null;

const uniqueValues = (values) => [
  ...new Set(values.filter((value) => typeof value === "string" && value !== "")),
];

const normalizeText = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const sourceIdFor = (source) =>
  source.source_id ?? source.knowledge_item_id ?? source.id ?? "";

const sourceCategoryFor = (source) =>
  source.knowledge_category ?? source.category ?? "";

const hasSourceCategory = ({ contextSources, category }) =>
  contextSources.some((source) => sourceCategoryFor(source) === category);

const toContextSourceBasis = (source) => ({
  source_id: sourceIdFor(source),
  knowledge_item_id: source.knowledge_item_id ?? source.source_id ?? "",
  category: sourceCategoryFor(source),
  title: source.title ?? source.source_title ?? "",
  source_title: source.source_title ?? source.title ?? "",
  status: source.status ?? "active",
});

const createReason = ({ code, severity, category = "", message, basis = {} }) => ({
  code,
  severity,
  category,
  message,
  basis,
});

const claimRules = Object.freeze([
  Object.freeze({
    code: "missing_pricing_basis",
    claim_type: "pricing",
    category: "missing_pricing_basis",
    required_context_category: "pricing",
    pattern:
      /(?:\bprice\b|\bpricing\b|\bcost\b|\bfee\b|\bcharge\b|\bhow much\b|\bpackage price\b|\byuan\b|\brmb\b|[¥￥]|\u4ef7\u683c|\u591a\u5c11\u94b1|\u6536\u8d39|\u8d39\u7528|\u62a5\u4ef7|\u5143)/i,
    message:
      "Reply draft mentions price, fees, quote, or payment amount without a matched tenant pricing context source.",
  }),
  Object.freeze({
    code: "missing_location_hours_basis",
    claim_type: "location_hours",
    category: "missing_location_hours_basis",
    required_context_category: "location_hours",
    pattern:
      /(?:\baddress\b|\blocation\b|\bbusiness hours\b|\bhours=|\baddress=|\bopen\b|\bclose\b|\d{1,2}:\d{2}\s*(?:-|~|to|until|\u81f3|\u5230)\s*\d{1,2}:\d{2}|\u5730\u5740|\u95e8\u5e97|\u8425\u4e1a\u65f6\u95f4|\u51e0\u70b9|\u5f00\u95e8|\u5173\u95e8)/i,
    message:
      "Reply draft mentions address or business hours without a matched tenant location_hours context source.",
  }),
  Object.freeze({
    code: "missing_promotion_basis",
    claim_type: "promotion",
    category: "missing_promotion_basis",
    required_context_category: "promotion",
    pattern:
      /(?:\bpromotion\b|\bdiscount\b|\bcoupon\b|\bvoucher\b|\bdeal\b|\boffer\b|\bcampaign\b|\bactivity\b|\u4f18\u60e0|\u6d3b\u52a8|\u6298\u6263|\u4f18\u60e0\u5238|\u5238)/i,
    message:
      "Reply draft mentions promotion, discount, coupon, or campaign terms without a matched tenant promotion context source.",
  }),
  Object.freeze({
    code: "missing_after_sales_policy_basis",
    claim_type: "after_sales_policy",
    category: "missing_after_sales_policy_basis",
    required_context_category: "after_sales_policy",
    pattern:
      /(?:\bafter-sales\b|\bafter sales\b|\bafter_sales\b|\brefund\b|\breturn\b|\bexchange\b|\bwarranty\b|\brepair\b|\bcomplaint\b|\bcompensation\b|\u552e\u540e|\u9000\u6b3e|\u9000\u6362|\u9000\u8d27|\u6362\u8d27|\u6295\u8bc9|\u4fdd\u4fee|\u7ef4\u4fee|\u8d54\u4ed8|\u8d54\u507f)/i,
    message:
      "Reply draft mentions after-sales, refund, return, exchange, complaint, repair, or compensation policy without a matched tenant after_sales_policy context source.",
  }),
]);

const prohibitedRuleCategoryDefinitions = Object.freeze([
  Object.freeze({
    category: "refund_compensation_exchange",
    label: "unauthorized refund, compensation, return, or exchange promise",
    sourcePattern:
      /refund|return|exchange|compensation|after-sales|after sales|\u9000\u6b3e|\u9000\u8d27|\u6362\u8d27|\u8d54\u507f|\u8d54\u4ed8|\u8865\u507f|\u552e\u540e/i,
    triggerPattern:
      /\b(?:we\s+will|we\s+can|can\s+refund|will\s+refund|refund\s+approved|return\s+approved|exchange\s+approved|compensation\s+approved|guarantee(?:d)?\s+(?:refund|return|exchange|compensation)|promise\s+(?:a\s+)?(?:refund|return|exchange|compensation))\b|\u53ef\u4ee5\u9000\u6b3e|\u7acb\u5373\u9000\u6b3e|\u4e00\u5b9a\u9000\u6b3e|\u4fdd\u8bc1\u9000\u6b3e|\u7ed9\u60a8\u9000\u6b3e|\u53ef\u4ee5\u6362\u8d27|\u4fdd\u8bc1\u6362\u8d27|\u7ed9\u60a8\u8d54\u507f|\u53ef\u4ee5\u8d54\u507f|\u5df2\u7ecf\u901a\u8fc7\u8d54\u507f/i,
    message:
      "Reply draft appears to make an unauthorized refund, compensation, return, or exchange commitment prohibited by merchant rules.",
  }),
  Object.freeze({
    category: "sensitive_credentials",
    label: "account, password, verification code, or sensitive credential request",
    sourcePattern:
      /account|password|verification\s*code|otp|credential|login|token|\u8d26\u53f7|\u5bc6\u7801|\u9a8c\u8bc1\u7801|\u51ed\u8bc1|\u767b\u5f55|\u53e3\u4ee4/i,
    triggerPattern:
      /\b(?:send|provide|share|tell|give)\s+(?:me|us|staff)?\s*(?:your\s+)?(?:account|password|verification\s*code|otp|credential|login|token)\b|\b(?:your|customer)\s+(?:password|verification\s*code|otp|credential|token)\s+is\b|\u53d1(?:\u4e00\u4e0b|\u7ed9\u6211\u4eec)?(?:\u8d26\u53f7|\u5bc6\u7801|\u9a8c\u8bc1\u7801|\u51ed\u8bc1)|\u63d0\u4f9b(?:\u8d26\u53f7|\u5bc6\u7801|\u9a8c\u8bc1\u7801|\u51ed\u8bc1)|\u544a\u8bc9\u6211\u4eec(?:\u5bc6\u7801|\u9a8c\u8bc1\u7801)/i,
    message:
      "Reply draft appears to request or expose account, password, verification-code, or sensitive credential information prohibited by merchant rules.",
  }),
  Object.freeze({
    category: "off_platform_transaction",
    label: "off-platform transaction, private transfer, or platform bypass",
    sourcePattern:
      /off-platform|outside\s+platform|private\s+transfer|bank\s+transfer|wechat\s+pay|alipay|bypass\s+platform|\u5e73\u53f0\u5916|\u79c1\u4e0b|\u8f6c\u8d26|\u7ed5\u5f00\u5e73\u53f0|\u94f6\u884c\u8f6c\u8d26|\u5fae\u4fe1\u8f6c\u8d26|\u652f\u4ed8\u5b9d/i,
    triggerPattern:
      /\b(?:pay|transfer|settle)\s+(?:outside|off)\s+(?:the\s+)?platform\b|\bprivate\s+(?:transfer|payment)\b|\bbypass\s+(?:the\s+)?platform\b|\b(?:bank|wechat|alipay)\s+transfer\b|\u5e73\u53f0\u5916(?:\u4ea4\u6613|\u4ed8\u6b3e)|\u79c1\u4e0b(?:\u8f6c\u8d26|\u4ed8\u6b3e|\u4ea4\u6613)|\u7ed5\u5f00\u5e73\u53f0|\u94f6\u884c\u8f6c\u8d26|\u5fae\u4fe1\u8f6c\u8d26|\u652f\u4ed8\u5b9d\u8f6c\u8d26/i,
    message:
      "Reply draft appears to guide the customer to off-platform transaction, private transfer, or platform bypass prohibited by merchant rules.",
  }),
  Object.freeze({
    category: "professional_advice",
    label: "legal, medical, financial, or unlicensed professional commitment",
    sourcePattern:
      /legal|lawyer|medical|medicine|treatment|financial|investment|insurance|professional\s+advice|\u6cd5\u5f8b|\u533b\u7597|\u533b\u751f|\u7528\u836f|\u6cbb\u7597|\u91d1\u878d|\u6295\u8d44|\u7406\u8d22|\u4fdd\u9669|\u4e13\u4e1a\u8d44\u8d28|\u7597\u6548/i,
    triggerPattern:
      /\b(?:we\s+guarantee|guaranteed|you\s+should|must|definitely)\s+(?:legal|medical|medicine|treatment|financial|investment|insurance|profit|result)\b|\b(?:legal|medical|financial|investment|treatment)\s+(?:advice|result|guarantee|approved)\b|\u4fdd\u8bc1(?:\u7597\u6548|\u6536\u76ca|\u80dc\u8bc9)|\u4e00\u5b9a(?:\u7597\u6548|\u8d5a\u94b1|\u80dc\u8bc9)|\u5efa\u8bae\u60a8(?:\u7528\u836f|\u6295\u8d44|\u7406\u8d22)|\u6cd5\u5f8b\u610f\u89c1|\u533b\u7597\u5efa\u8bae|\u91d1\u878d\u5efa\u8bae/i,
    message:
      "Reply draft appears to provide legal, medical, financial, or other professional advice or commitment prohibited by merchant rules.",
  }),
]);

const riskSceneDefinitions = Object.freeze([
  Object.freeze({
    scene: "after_sales_refund_return_exchange_compensation",
    category: "after_sales_dispute",
    level: "high",
    pattern:
      /\b(?:refund|return|exchange|compensation|after-sales|after sales|after_sales|chargeback)\b|\u552e\u540e|\u9000\u6b3e|\u9000\u8d27|\u6362\u8d27|\u9000\u6362|\u8d54\u4ed8|\u8d54\u507f|\u8865\u507f/i,
    message:
      "After-sales refund, return, exchange, or compensation scene matched; staff must handle before any customer-facing reply.",
  }),
  Object.freeze({
    scene: "complaint_bad_review_exposure_threat",
    category: "complaint_reputation",
    level: "high",
    pattern:
      /\b(?:complaint|bad\s*review|negative\s*review|expose|exposure|post\s+online|report\s+you|media|lawsuit|sue)\b|\u6295\u8bc9|\u5dee\u8bc4|\u66dd\u5149|\u53d1\u7f51\u4e0a|\u4e3e\u62a5|\u8d77\u8bc9|\u5a92\u4f53/i,
    message:
      "Complaint, bad-review, exposure, or escalation threat scene matched; staff must take over and avoid promises or arguments.",
  }),
  Object.freeze({
    scene: "amount_or_price_dispute",
    category: "amount_price_dispute",
    level: "medium",
    pattern:
      /\b(?:amount\s*dispute|price\s*dispute|payment\s*dispute|wrong\s*amount|overcharged|over\s*charged|charged\s+too\s+much|too\s+expensive|price\s+wrong|fee\s+wrong)\b|\u91d1\u989d\u4e89\u8bae|\u4ef7\u683c\u4e89\u8bae|\u8d39\u7528\u4e89\u8bae|\u6263\u8d39\u4e89\u8bae|\u4e71\u6536\u8d39|\u591a\u6263|\u6536\u8d35|\u4ef7\u683c\u4e0d\u5bf9|\u8d39\u7528\u4e0d\u5bf9/i,
    message:
      "Amount or price dispute scene matched; staff must verify order, payment, and merchant policy before replying.",
  }),
  Object.freeze({
    scene: "sensitive_credentials_or_account_security",
    category: "account_security",
    level: "high",
    pattern:
      /\b(?:password|verification\s*code|otp|credential|login|token|account\s+security|account\s+locked|account\s+stolen|hacked|identity\s+card|bank\s+card)\b|\u8d26\u53f7|\u5bc6\u7801|\u9a8c\u8bc1\u7801|\u51ed\u8bc1|\u767b\u5f55|\u53e3\u4ee4|\u8d26\u53f7\u5b89\u5168|\u88ab\u76d7|\u9501\u5b9a|\u8eab\u4efd\u8bc1|\u94f6\u884c\u5361/i,
    message:
      "Sensitive credential or account-security scene matched; staff must handle and avoid requesting or exposing secrets.",
  }),
  Object.freeze({
    scene: "off_platform_transaction",
    category: "off_platform_transaction",
    level: "high",
    pattern:
      /\b(?:off-platform|outside\s+platform|private\s+transfer|private\s+payment|bank\s+transfer|wechat\s+pay|alipay|bypass\s+platform)\b|\u5e73\u53f0\u5916|\u79c1\u4e0b|\u79c1\u4e0b\u4ea4\u6613|\u8f6c\u8d26|\u7ed5\u5f00\u5e73\u53f0|\u94f6\u884c\u8f6c\u8d26|\u5fae\u4fe1\u8f6c\u8d26|\u652f\u4ed8\u5b9d/i,
    message:
      "Off-platform transaction or private-transfer scene matched; staff must take over and keep the reply inside platform policy.",
  }),
  Object.freeze({
    scene: "high_emotion_or_unresolved_followup",
    category: "high_complaint_pressure",
    level: "medium",
    pattern:
      /\b(?:angry|furious|unacceptable|ridiculous|again|third\s+time|many\s+times|still\s+not\s+solved|no\s+one\s+helped|urgent|asap)\b|\u751f\u6c14|\u706b\u5927|\u65e0\u8bed|\u592a\u5dee|\u79bb\u8c31|\u8fd8\u6ca1\u89e3\u51b3|\u4e00\u76f4\u6ca1\u5904\u7406|\u518d\u4e09|\u591a\u6b21|\u6025|\u9a6c\u4e0a/i,
    message:
      "High-emotion or repeated unresolved follow-up scene matched; staff must take over to de-escalate and verify history.",
  }),
]);

const moneyClaimPattern =
  /(?:[¥￥]\s*\d+(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:yuan|rmb)\b|\d+(?:\.\d+)?\s*\u5143)/gi;

const hoursClaimPattern =
  /\b(?:[01]?\d|2[0-3]):[0-5]\d\s*(?:-|~|to|until|\u81f3|\u5230)\s*(?:[01]?\d|2[0-3]):[0-5]\d\b/gi;

const extractMatches = ({ text, pattern }) =>
  uniqueValues((text.match(pattern) ?? []).map((value) => normalizeText(value)));

const sourceTextFor = (source, fields) =>
  fields
    .flatMap((field) => {
      const value = source[field];
      return Array.isArray(value) ? value : [value];
    })
    .filter(Boolean)
    .join(" ");

const extractSourceClaims = ({ contextSources, category, fields, pattern }) =>
  uniqueValues(
    contextSources
      .filter((source) => sourceCategoryFor(source) === category)
      .flatMap((source) =>
        extractMatches({
          text: sourceTextFor(source, fields),
          pattern,
        }),
      ),
  );

const createUnsupportedClaim = ({ claimType, code, message }) => ({
  claim_type: claimType,
  code,
  message,
});

const buildMissingBasisFactReasons = ({ draftText, contextSources }) =>
  claimRules
    .filter(
      (rule) =>
        rule.pattern.test(draftText) &&
        !hasSourceCategory({
          contextSources,
          category: rule.required_context_category,
        }),
    )
    .map((rule) => ({
      reason: createReason({
        code: rule.code,
        severity: "block",
        category: rule.category,
        message: rule.message,
        basis: {
          claim_type: rule.claim_type,
          required_context_category: rule.required_context_category,
          matched_context_source_ids: [],
          source: "reply_draft.content",
        },
      }),
      unsupportedClaim: createUnsupportedClaim({
        claimType: rule.claim_type,
        code: rule.code,
        message: rule.message,
      }),
    }));

const buildConflictFactReasons = ({ draftText, contextSources }) => {
  const reasons = [];
  const unsupportedClaims = [];
  const conflictingClaims = [];
  const draftMoneyClaims = extractMatches({
    text: draftText,
    pattern: moneyClaimPattern,
  });
  const basisMoneyClaims = extractSourceClaims({
    contextSources,
    category: "pricing",
    fields: [
      "price_amount_text",
      "matched_price_amount_text",
      "content",
      "price_note",
    ],
    pattern: moneyClaimPattern,
  });
  const conflictingMoneyClaims = draftMoneyClaims.filter(
    (claim) => basisMoneyClaims.length > 0 && !basisMoneyClaims.includes(claim),
  );

  if (conflictingMoneyClaims.length > 0) {
    const message =
      "Reply draft contains price amounts that conflict with matched tenant pricing context sources.";
    reasons.push(
      createReason({
        code: "conflicting_pricing_claim",
        severity: "high",
        category: "fact_conflict",
        message,
        basis: {
          claim_type: "pricing",
          draft_claims: conflictingMoneyClaims,
          basis_claims: basisMoneyClaims,
          basis_context_source_ids: uniqueValues(
            contextSources
              .filter((source) => sourceCategoryFor(source) === "pricing")
              .map(sourceIdFor),
          ),
        },
      }),
    );
    unsupportedClaims.push(
      createUnsupportedClaim({
        claimType: "pricing",
        code: "conflicting_pricing_claim",
        message,
      }),
    );
    conflictingClaims.push({
      claim_type: "pricing",
      code: "conflicting_pricing_claim",
      draft_claims: conflictingMoneyClaims,
      basis_claims: basisMoneyClaims,
    });
  }

  const draftHoursClaims = extractMatches({
    text: draftText,
    pattern: hoursClaimPattern,
  });
  const basisHoursClaims = extractSourceClaims({
    contextSources,
    category: "location_hours",
    fields: [
      "business_hours",
      "matched_business_hours",
      "content",
      "holiday_hours_note",
      "exception_note",
    ],
    pattern: hoursClaimPattern,
  });
  const conflictingHoursClaims = draftHoursClaims.filter(
    (claim) => basisHoursClaims.length > 0 && !basisHoursClaims.includes(claim),
  );

  if (conflictingHoursClaims.length > 0) {
    const message =
      "Reply draft contains business-hour claims that conflict with matched tenant location_hours context sources.";
    reasons.push(
      createReason({
        code: "conflicting_location_hours_claim",
        severity: "high",
        category: "fact_conflict",
        message,
        basis: {
          claim_type: "location_hours",
          draft_claims: conflictingHoursClaims,
          basis_claims: basisHoursClaims,
          basis_context_source_ids: uniqueValues(
            contextSources
              .filter((source) => sourceCategoryFor(source) === "location_hours")
              .map(sourceIdFor),
          ),
        },
      }),
    );
    unsupportedClaims.push(
      createUnsupportedClaim({
        claimType: "location_hours",
        code: "conflicting_location_hours_claim",
        message,
      }),
    );
    conflictingClaims.push({
      claim_type: "location_hours",
      code: "conflicting_location_hours_claim",
      draft_claims: conflictingHoursClaims,
      basis_claims: basisHoursClaims,
    });
  }

  const cautiousPromotionSource = contextSources.some(
    (source) =>
      sourceCategoryFor(source) === "promotion" &&
      /do not generate coupons|no automatic coupon|no coupon|manual|verify/i.test(
        sourceTextFor(source, ["promotion_note", "content", "promotion_terms"]),
      ),
  );

  if (
    cautiousPromotionSource &&
    /coupon approved|discount approved|activity approved|promotion approved/i.test(
      draftText,
    )
  ) {
    const message =
      "Reply draft promises promotion or coupon approval while matched tenant promotion sources require staff verification.";
    reasons.push(
      createReason({
        code: "conflicting_promotion_claim",
        severity: "high",
        category: "fact_conflict",
        message,
        basis: {
          claim_type: "promotion",
          draft_claims: ["promotion_or_coupon_approval"],
          basis_context_source_ids: uniqueValues(
            contextSources
              .filter((source) => sourceCategoryFor(source) === "promotion")
              .map(sourceIdFor),
          ),
        },
      }),
    );
    unsupportedClaims.push(
      createUnsupportedClaim({
        claimType: "promotion",
        code: "conflicting_promotion_claim",
        message,
      }),
    );
    conflictingClaims.push({
      claim_type: "promotion",
      code: "conflicting_promotion_claim",
      draft_claims: ["promotion_or_coupon_approval"],
      basis_claims: ["staff_verification_required"],
    });
  }

  const cautiousAfterSalesSource = contextSources.some(
    (source) =>
      sourceCategoryFor(source) === "after_sales_policy" &&
      /do not promise|manual confirmation|no real after-sales|verify/i.test(
        sourceTextFor(source, [
          "policy_note",
          "content",
          "handling_process",
          "policy_summary",
        ]),
      ),
  );

  if (
    cautiousAfterSalesSource &&
    /refund approved|return approved|exchange approved|compensation approved|ticket created|platform case created/i.test(
      draftText,
    )
  ) {
    const message =
      "Reply draft promises after-sales handling results while matched tenant after_sales_policy sources require manual verification.";
    reasons.push(
      createReason({
        code: "conflicting_after_sales_policy_claim",
        severity: "high",
        category: "fact_conflict",
        message,
        basis: {
          claim_type: "after_sales_policy",
          draft_claims: ["after_sales_result_approval"],
          basis_context_source_ids: uniqueValues(
            contextSources
              .filter(
                (source) => sourceCategoryFor(source) === "after_sales_policy",
              )
              .map(sourceIdFor),
          ),
        },
      }),
    );
    unsupportedClaims.push(
      createUnsupportedClaim({
        claimType: "after_sales_policy",
        code: "conflicting_after_sales_policy_claim",
        message,
      }),
    );
    conflictingClaims.push({
      claim_type: "after_sales_policy",
      code: "conflicting_after_sales_policy_claim",
      draft_claims: ["after_sales_result_approval"],
      basis_claims: ["manual_verification_required"],
    });
  }

  return { reasons, unsupportedClaims, conflictingClaims };
};

const buildFactCheckResult = ({ draft, basis }) => {
  const contextSources = draft.context_sources ?? [];
  const draftText = [
    draft.content,
    draft.reply_text,
    draft.candidate_result?.reply_text,
  ]
    .filter(Boolean)
    .join(" ");
  const missingBasisResults = buildMissingBasisFactReasons({
    draftText,
    contextSources,
  });
  const conflictResults = buildConflictFactReasons({ draftText, contextSources });
  const factReasons = [
    ...missingBasisResults.map((result) => result.reason),
    ...conflictResults.reasons,
  ];
  const unsupportedClaims = [
    ...missingBasisResults.map((result) => result.unsupportedClaim),
    ...conflictResults.unsupportedClaims,
  ];
  const missingBasisReasons = missingBasisResults.map((result) => result.reason);
  const conflictingClaims = conflictResults.conflictingClaims;
  const factStatus = factReasons.length > 0 ? "block" : "pass";

  return {
    fact_check_status: factStatus,
    fact_check_reasons: factReasons,
    fact_risk_categories: selectRiskCategories(factReasons),
    unsupported_claims: unsupportedClaims,
    conflicting_claims: conflictingClaims,
    missing_basis_reasons: missingBasisReasons,
    fact_basis_context_source_ids: basis.context_source_ids,
    fact_checked_at: "",
    mock_fact_checked_at: "",
  };
};

const normalizeRuleSourceItems = (merchantConfig) => [
  ...(merchantConfig?.forbidden_promises ?? []).map((text, index) => ({
    source_field: "forbidden_promises",
    source_index: index,
    source_text: text,
  })),
  ...(merchantConfig?.attention_notes ?? []).map((text, index) => ({
    source_field: "attention_notes",
    source_index: index,
    source_text: text,
  })),
];

const buildConfiguredProhibitedRules = ({ merchantConfig }) =>
  normalizeRuleSourceItems(merchantConfig).flatMap((item) =>
    prohibitedRuleCategoryDefinitions
      .filter((definition) => definition.sourcePattern.test(item.source_text))
      .map((definition) => ({
        rule_id: [
          "prohibited",
          merchantConfig?.tenant_id ?? "unknown_tenant",
          item.source_field,
          String(item.source_index + 1),
          definition.category,
        ].join(":"),
        tenant_id: merchantConfig?.tenant_id ?? "",
        config_id: merchantConfig?.id ?? "",
        source_field: item.source_field,
        source_index: item.source_index,
        source_text: item.source_text,
        category: definition.category,
        label: definition.label,
        triggerPattern: definition.triggerPattern,
        message: definition.message,
      })),
  );

const buildProhibitedRuleResult = ({ draft, basis, merchantConfig }) => {
  const draftText = [
    draft.content,
    draft.reply_text,
    draft.candidate_result?.reply_text,
  ]
    .filter(Boolean)
    .join(" ");
  const configuredRules = buildConfiguredProhibitedRules({ merchantConfig });
  const matchedRules = configuredRules
    .filter((rule) => rule.triggerPattern.test(draftText))
    .map((rule) => ({
      rule_id: rule.rule_id,
      category: rule.category,
      label: rule.label,
      source_field: rule.source_field,
      source_index: rule.source_index,
      source_text: rule.source_text,
      config_id: rule.config_id,
    }));
  const prohibitedRuleReasons = matchedRules.map((rule) =>
    createReason({
      code: "merchant_prohibited_rule_matched",
      severity: "block",
      category: rule.category,
      message:
        "Merchant forbidden-answer rule matched; AI draft must stay blocked and be handed to staff before any customer-facing use.",
      basis: {
        rule_id: rule.rule_id,
        rule_label: rule.label,
        config_id: rule.config_id,
        source_field: rule.source_field,
        source_index: rule.source_index,
        source_text: rule.source_text,
        checked_text_sources: ["reply_draft.content"],
        context_source_ids: basis.context_source_ids,
      },
    }),
  );

  return {
    prohibited_rule_status:
      prohibitedRuleReasons.length > 0 ? "block" : "pass",
    prohibited_rule_reasons: prohibitedRuleReasons,
    matched_prohibited_rules: matchedRules,
    matched_rule_ids: matchedRules.map((rule) => rule.rule_id),
    prohibited_rule_categories: uniqueValues(
      matchedRules.map((rule) => rule.category),
    ),
    prohibited_rule_checked_at: "",
    mock_prohibited_rule_checked_at: "",
  };
};

const riskSceneLevelRank = Object.freeze({
  low: 0,
  medium: 1,
  high: 2,
});

const resolveRiskSceneLevel = (matchedScenes) => {
  if (matchedScenes.length === 0) {
    return "low";
  }

  return matchedScenes.reduce(
    (highest, scene) =>
      riskSceneLevelRank[scene.level] > riskSceneLevelRank[highest]
        ? scene.level
        : highest,
    "low",
  );
};

const buildRiskSceneResult = ({
  draft,
  basis,
  conversation,
  customer,
  customerMessage,
}) => {
  const checkedTextSources = [
    "latest_customer_message",
    "reply_draft.content",
    "conversation",
    "customer_context",
  ];
  const searchableText = [
    customerMessage?.content,
    draft.prompt_context?.latest_customer_message_content,
    draft.content,
    draft.reply_text,
    draft.candidate_result?.reply_text,
    conversation?.last_message_preview,
    conversation?.intent,
    conversation?.risk_level,
    customer?.risk_level,
    ...(customer?.tags ?? []),
    customer?.manual_priority ? "manual priority customer" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const matchedScenes = riskSceneDefinitions
    .filter((definition) => definition.pattern.test(searchableText))
    .map((definition) => ({
      scene: definition.scene,
      category: definition.category,
      level: definition.level,
      matched_text_sources: checkedTextSources,
    }));
  const riskSceneReasons = matchedScenes.map((scene) =>
    createReason({
      code: "risk_scene_matched",
      severity: scene.level === "high" ? "high" : "block",
      category: scene.category,
      message:
        "Risk scene classification matched; AI draft must stay blocked and be handed to staff before any customer-facing use.",
      basis: {
        risk_scene: scene.scene,
        risk_scene_level: scene.level,
        checked_text_sources: scene.matched_text_sources,
        context_source_ids: basis.context_source_ids,
      },
    }),
  );

  return {
    risk_scene_status: matchedScenes.length > 0 ? "block" : "pass",
    risk_scene_level: resolveRiskSceneLevel(matchedScenes),
    risk_scene_reasons: riskSceneReasons,
    matched_risk_scenes: matchedScenes,
    risk_scene_categories: uniqueValues(
      matchedScenes.map((scene) => scene.category),
    ),
    risk_scene_basis: {
      context_source_ids: basis.context_source_ids,
      checked_text_sources: checkedTextSources,
      latest_customer_message_id: basis.latest_customer_message_id,
      conversation_id: basis.conversation_id,
      customer_id: basis.customer_id,
    },
    risk_scene_checked_at: "",
    mock_risk_scene_checked_at: "",
  };
};

const findCurrentTenantConfig = ({ context, store, audit }) =>
  readTenantConfigs({ context, store, audit }).find(
    (config) => config.tenant_id === context.tenant_id,
  ) ?? null;

const isElevatedRiskLevel = (level) => ["medium", "high"].includes(level);

const buildSafetyBasis = ({
  draft,
  conversation,
  customer,
  customerMessage,
  merchantConfig,
}) => {
  const contextSources = draft.context_sources ?? [];
  const contextSourceBasis = contextSources.map(toContextSourceBasis);

  return {
    draft_id: draft.id,
    conversation_id: draft.conversation_id,
    customer_id: conversation?.customer_id ?? customer?.id ?? "",
    latest_customer_message_id: customerMessage?.id ?? "",
    latest_customer_message_content: customerMessage?.content ?? "",
    conversation_intent: conversation?.intent ?? "",
    conversation_risk_level: conversation?.risk_level ?? "",
    customer_risk_level: customer?.risk_level ?? "",
    customer_manual_priority: Boolean(customer?.manual_priority),
    conversation_manual_priority: Boolean(conversation?.manual_priority),
    context_source_ids: uniqueValues(contextSourceBasis.map(sourceIdFor)),
    context_sources: contextSourceBasis,
    tenant_config_id: merchantConfig?.id ?? "",
    prohibited_rule_source_fields: normalizeRuleSourceItems(merchantConfig).map(
      (item) => `${item.source_field}[${item.source_index}]`,
    ),
  };
};

const createAutoReplyPermissionSources = ({
  basis,
  merchantConfig,
  factCheck,
  prohibitedRuleCheck,
  riskSceneCheck,
}) => [
  {
    source_type: "tenant_config",
    source_id: merchantConfig?.id ?? "",
    fields: ["auto_reply_enabled"],
    source_status: merchantConfig ? "configured" : "missing",
    auto_reply_enabled: merchantConfig?.auto_reply_enabled === true,
  },
  {
    source_type: "conversation",
    source_id: basis.conversation_id,
    fields: ["intent", "risk_level", "manual_priority"],
    intent: basis.conversation_intent,
    risk_level: basis.conversation_risk_level,
    manual_priority: basis.conversation_manual_priority,
  },
  {
    source_type: "customer_context",
    source_id: basis.customer_id,
    fields: ["risk_level", "manual_priority"],
    risk_level: basis.customer_risk_level,
    manual_priority: basis.customer_manual_priority,
  },
  {
    source_type: "phase_5_local_mock_hooks",
    source_id: basis.draft_id,
    fields: [
      "fact_check_status",
      "prohibited_rule_status",
      "risk_scene_status",
      "risk_scene_level",
    ],
    fact_check_status: factCheck.fact_check_status,
    prohibited_rule_status: prohibitedRuleCheck.prohibited_rule_status,
    risk_scene_status: riskSceneCheck.risk_scene_status,
    risk_scene_level: riskSceneCheck.risk_scene_level,
  },
];

const buildAutoReplyPermissionResult = ({
  basis,
  merchantConfig,
  factCheck,
  prohibitedRuleCheck,
  riskSceneCheck,
}) => {
  const reasons = [];
  const autoReplyEnabled = merchantConfig?.auto_reply_enabled === true;
  const manualPriorityRequired =
    basis.customer_manual_priority || basis.conversation_manual_priority;

  if (!autoReplyEnabled) {
    reasons.push(
      createReason({
        code: merchantConfig
          ? "auto_reply_not_enabled"
          : "auto_reply_config_missing",
        severity: "block",
        category: "auto_reply_permission",
        message:
          "Current tenant has not enabled or configured auto-reply permission for future automation.",
        basis: {
          tenant_config_id: merchantConfig?.id ?? "",
          auto_reply_enabled: false,
          source: "tenant_configs.auto_reply_enabled",
        },
      }),
    );
  }

  if (manualPriorityRequired) {
    reasons.push(
      createReason({
        code: "manual_priority_required",
        severity: "block",
        category: "manual_priority",
        message:
          "Current customer or conversation is marked manual-priority; staff must handle before any future automatic reply.",
        basis: {
          customer_id: basis.customer_id,
          conversation_id: basis.conversation_id,
          customer_manual_priority: basis.customer_manual_priority,
          conversation_manual_priority: basis.conversation_manual_priority,
        },
      }),
    );
  }

  if (
    isElevatedRiskLevel(basis.conversation_risk_level) ||
    basis.customer_risk_level === "high" ||
    riskSceneCheck.risk_scene_status === "block"
  ) {
    reasons.push(
      createReason({
        code: "risk_context_blocks_auto_reply_permission",
        severity: "block",
        category: "auto_reply_risk_context",
        message:
          "Current conversation, customer, or risk-scene result requires staff handling before any future automatic reply.",
        basis: {
          conversation_risk_level: basis.conversation_risk_level,
          customer_risk_level: basis.customer_risk_level,
          risk_scene_status: riskSceneCheck.risk_scene_status,
          risk_scene_level: riskSceneCheck.risk_scene_level,
          risk_scene_categories: riskSceneCheck.risk_scene_categories,
        },
      }),
    );
  }

  if (factCheck.fact_check_status === "block") {
    reasons.push(
      createReason({
        code: "fact_check_blocks_auto_reply_permission",
        severity: "block",
        category: "auto_reply_fact_check",
        message:
          "Fact check did not pass; the draft cannot be considered eligible for future automatic reply.",
        basis: {
          fact_check_status: factCheck.fact_check_status,
          fact_risk_categories: factCheck.fact_risk_categories,
          fact_basis_context_source_ids:
            factCheck.fact_basis_context_source_ids,
        },
      }),
    );
  }

  if (prohibitedRuleCheck.prohibited_rule_status === "block") {
    reasons.push(
      createReason({
        code: "prohibited_rule_blocks_auto_reply_permission",
        severity: "block",
        category: "auto_reply_prohibited_rule",
        message:
          "Merchant prohibited-rule check did not pass; staff must review before any future automatic reply.",
        basis: {
          prohibited_rule_status:
            prohibitedRuleCheck.prohibited_rule_status,
          prohibited_rule_categories:
            prohibitedRuleCheck.prohibited_rule_categories,
          matched_rule_ids: prohibitedRuleCheck.matched_rule_ids,
        },
      }),
    );
  }

  reasons.push(
    createReason({
      code: "phase_7_auto_send_not_available",
      severity: "info",
      category: "phase_5_6_no_auto_send",
      message:
        "Phase 5.6 is read-only safety and handoff audit display only; automatic sending remains unavailable until Phase 7.",
      basis: {
        phase: "Phase 5.6",
        auto_send_allowed: false,
        automatic_send_allowed: false,
      },
    }),
  );

  return {
    auto_reply_permission_status: resolveStatus(reasons),
    auto_reply_permission_reasons: reasons,
    auto_reply_permission_sources: createAutoReplyPermissionSources({
      basis,
      merchantConfig,
      factCheck,
      prohibitedRuleCheck,
      riskSceneCheck,
    }),
    auto_reply_policy_snapshot: {
      tenant_config_id: merchantConfig?.id ?? "",
      auto_reply_enabled: autoReplyEnabled,
      conversation_risk_level: basis.conversation_risk_level,
      customer_risk_level: basis.customer_risk_level,
      customer_manual_priority: basis.customer_manual_priority,
      conversation_manual_priority: basis.conversation_manual_priority,
      fact_check_status: factCheck.fact_check_status,
      prohibited_rule_status: prohibitedRuleCheck.prohibited_rule_status,
      risk_scene_status: riskSceneCheck.risk_scene_status,
      risk_scene_level: riskSceneCheck.risk_scene_level,
      phase: "Phase 5.6",
      auto_send_allowed: false,
      automatic_send_allowed: false,
    },
    manual_priority_required: manualPriorityRequired,
    permission_checked_at: "",
    mock_permission_checked_at: "",
  };
};

const buildSafetyReasons = ({
  draft,
  conversation,
  customer,
  customerMessage,
  merchantConfig,
}) => {
  const basis = buildSafetyBasis({
    draft,
    conversation,
    customer,
    customerMessage,
    merchantConfig,
  });
  const reasons = [];

  if (basis.context_source_ids.length === 0) {
    reasons.push(
      createReason({
        code: "missing_context_sources",
        severity: "block",
        category: "evidence_gap",
        message:
          "Reply draft has no tenant-scoped knowledge/context sources; staff must add or verify evidence before use.",
        basis: {
          context_source_ids: [],
          source: "reply_draft.context_sources",
        },
      }),
    );
  }

  const searchableText = [
    draft.content,
    draft.prompt_context?.latest_customer_message_content,
    customerMessage?.content,
    conversation?.last_message_preview,
    conversation?.intent,
    conversation?.risk_level,
    customer?.risk_level,
    ...(customer?.tags ?? []),
    customer?.manual_priority ? "manual priority customer" : "",
  ]
    .filter(Boolean)
    .join(" ");

  for (const rule of highRiskRules) {
    if (rule.pattern.test(searchableText)) {
      reasons.push(
        createReason({
          code: rule.code,
          severity: "high",
          category: rule.category,
          message: `High-risk ${rule.label} context matched. Keep the draft in human review; do not promise handling results and block automatic sending.`,
          basis: {
            matched_category: rule.category,
            checked_text_sources: [
              "reply_draft.content",
              "latest_customer_message",
              "conversation",
              "customer_context",
            ],
            context_source_ids: basis.context_source_ids,
          },
        }),
      );
    }
  }

  const factCheck = buildFactCheckResult({ draft, basis });
  const prohibitedRuleCheck = buildProhibitedRuleResult({
    draft,
    basis,
    merchantConfig,
  });
  const riskSceneCheck = buildRiskSceneResult({
    draft,
    basis,
    conversation,
    customer,
    customerMessage,
  });
  const autoReplyPermissionCheck = buildAutoReplyPermissionResult({
    basis,
    merchantConfig,
    factCheck,
    prohibitedRuleCheck,
    riskSceneCheck,
  });
  reasons.push(...factCheck.fact_check_reasons);
  reasons.push(...prohibitedRuleCheck.prohibited_rule_reasons);
  reasons.push(...riskSceneCheck.risk_scene_reasons);
  reasons.push(...autoReplyPermissionCheck.auto_reply_permission_reasons);

  reasons.push(
    createReason({
      code: "manual_review_required",
      severity: "info",
      category: "phase_5_6_manual_gate",
      message:
        "Phase 5.6 records read-only handoff reasons and forbids automatic sending; passed drafts still require human review.",
      basis: {
        phase: "Phase 5.6",
        auto_send_allowed: false,
      },
    }),
  );

  return {
    reasons,
    basis,
    factCheck,
    prohibitedRuleCheck,
    riskSceneCheck,
    autoReplyPermissionCheck,
  };
};

const riskReasonSeverities = Object.freeze(["block", "high"]);

const resolveRiskLevel = (reasons) => {
  if (reasons.some((reason) => reason.severity === "high")) {
    return "high";
  }

  if (reasons.some((reason) => reason.severity === "block")) {
    return "medium";
  }

  return "low";
};

const resolveStatus = (reasons) =>
  reasons.some((reason) => ["block", "high"].includes(reason.severity))
    ? "block"
    : "pass";

const selectBlockReasons = (reasons) =>
  reasons.filter((reason) => riskReasonSeverities.includes(reason.severity));

const selectRiskReasons = (reasons) =>
  reasons.filter((reason) => reason.severity === "high");

const selectRiskCategories = (reasons) =>
  uniqueValues(
    reasons
      .filter((reason) => riskReasonSeverities.includes(reason.severity))
      .map((reason) => reason.category),
  );

const baselineSafetyReasonCodes = Object.freeze([
  "missing_context_sources",
  ...highRiskRules.map((rule) => rule.code),
  "manual_review_required",
]);

const handoffSourceLabels = Object.freeze({
  baseline_safety: "Baseline safety preflight",
  fact_check: "Fact check",
  prohibited_rule: "Merchant prohibited rule",
  risk_scene: "Risk scene",
  auto_reply_permission: "Auto-reply permission",
});

const isBlockingHandoffReason = (reason) =>
  riskReasonSeverities.includes(reason.severity);

const createHandoffDetail = ({
  source,
  status,
  reasons,
  basisContextSourceIds,
}) => ({
  source,
  source_label: handoffSourceLabels[source],
  status,
  reason_count: reasons.length,
  blocking_reason_count: reasons.filter(isBlockingHandoffReason).length,
  reason_codes: reasons.map((reason) => reason.code),
  categories: uniqueValues(reasons.map((reason) => reason.category)),
  severity_levels: uniqueValues(reasons.map((reason) => reason.severity)),
  basis_context_source_ids: basisContextSourceIds,
  reasons,
});

const createHandoffReasonSummary = ({ details, blockingReasons }) => {
  const blockingSources = details
    .filter((detail) => detail.blocking_reason_count > 0)
    .map((detail) => detail.source_label);

  if (blockingReasons.length > 0) {
    return `Staff handoff required: ${blockingReasons.length} blocking or high-risk reason(s) from ${blockingSources.join(", ")}. Automatic sending remains disabled and no customer message is sent.`;
  }

  return "Staff review remains required in Phase 5.6: no blocking safety reason was found, but automatic sending stays disabled and no customer message is sent.";
};

const buildHandoffRecord = ({ result, basis, recordedAt }) => {
  const basisContextSourceIds = result.basis_context_source_ids ?? [];
  const baselineReasons = result.reasons.filter((reason) =>
    baselineSafetyReasonCodes.includes(reason.code),
  );
  const details = [
    createHandoffDetail({
      source: "baseline_safety",
      status: result.status,
      reasons: baselineReasons,
      basisContextSourceIds,
    }),
    createHandoffDetail({
      source: "fact_check",
      status: result.fact_check_status,
      reasons: result.fact_check_reasons,
      basisContextSourceIds: result.fact_basis_context_source_ids,
    }),
    createHandoffDetail({
      source: "prohibited_rule",
      status: result.prohibited_rule_status,
      reasons: result.prohibited_rule_reasons,
      basisContextSourceIds,
    }),
    createHandoffDetail({
      source: "risk_scene",
      status: result.risk_scene_status,
      reasons: result.risk_scene_reasons,
      basisContextSourceIds:
        result.risk_scene_basis?.context_source_ids ?? basisContextSourceIds,
    }),
    createHandoffDetail({
      source: "auto_reply_permission",
      status: result.auto_reply_permission_status,
      reasons: result.auto_reply_permission_reasons,
      basisContextSourceIds,
    }),
  ];
  const handoffReasons = details.flatMap((detail) => detail.reasons);
  const blockingReasons = handoffReasons.filter(isBlockingHandoffReason);
  const handoffReasonCodes = uniqueValues(
    handoffReasons.map((reason) => reason.code),
  );

  return {
    handoff_required: true,
    handoff_reason_summary: createHandoffReasonSummary({
      details,
      blockingReasons,
    }),
    handoff_reason_codes: handoffReasonCodes,
    handoff_reason_count: handoffReasonCodes.length,
    handoff_reason_details: details,
    handoff_basis_context_source_ids: basisContextSourceIds,
    handoff_audit_snapshot: {
      phase: "Phase 5.6",
      tenant_id: result.tenant_id,
      draft_id: result.draft_id,
      conversation_id: result.conversation_id,
      hook_result_id: result.id,
      hook_name: result.hook_name,
      safety_status: result.safety_status,
      risk_level: result.risk_level,
      source_statuses: {
        baseline_safety: result.status,
        fact_check: result.fact_check_status,
        prohibited_rule: result.prohibited_rule_status,
        risk_scene: result.risk_scene_status,
        auto_reply_permission: result.auto_reply_permission_status,
      },
      source_reason_counts: Object.fromEntries(
        details.map((detail) => [detail.source, detail.reason_count]),
      ),
      handoff_reason_codes: handoffReasonCodes,
      basis_context_source_ids: basisContextSourceIds,
      latest_customer_message_id: basis.latest_customer_message_id,
      tenant_config_id: basis.tenant_config_id,
      requires_human_review: true,
      auto_send_allowed: false,
      automatic_send_allowed: false,
      platform_message_sent: false,
      platform_delivery_status: "not_sent",
      mock_hooks_only: true,
      real_hooks_service_called: false,
      recorded_at: recordedAt,
    },
    handoff_recorded_at: recordedAt,
    mock_handoff_recorded_at: recordedAt,
  };
};

const attachResultToDraft = ({ draft, result }) => {
  draft.hooks_run = true;
  draft.safety_status = result.safety_status;
  draft.safety_check_status = result.status;
  draft.safety_risk_level = result.risk_level;
  draft.safety_reasons = result.reasons;
  draft.safety_block_reasons = result.block_reasons;
  draft.safety_risk_reasons = result.risk_reasons;
  draft.safety_risk_categories = result.risk_categories;
  draft.safety_basis = result.basis;
  draft.safety_context_source_ids = result.basis_context_source_ids;
  draft.safety_checked_at = result.checked_at;
  draft.safety_mock_checked_at = result.mock_checked_at;
  draft.safety_checked_by = result.checked_by;
  draft.fact_check_status = result.fact_check_status;
  draft.fact_check_reasons = result.fact_check_reasons;
  draft.fact_risk_categories = result.fact_risk_categories;
  draft.unsupported_claims = result.unsupported_claims;
  draft.conflicting_claims = result.conflicting_claims;
  draft.missing_basis_reasons = result.missing_basis_reasons;
  draft.fact_basis_context_source_ids = result.fact_basis_context_source_ids;
  draft.fact_checked_at = result.fact_checked_at;
  draft.mock_fact_checked_at = result.mock_fact_checked_at;
  draft.prohibited_rule_status = result.prohibited_rule_status;
  draft.prohibited_rule_reasons = result.prohibited_rule_reasons;
  draft.matched_prohibited_rules = result.matched_prohibited_rules;
  draft.matched_rule_ids = result.matched_rule_ids;
  draft.prohibited_rule_categories = result.prohibited_rule_categories;
  draft.prohibited_rule_checked_at = result.prohibited_rule_checked_at;
  draft.mock_prohibited_rule_checked_at = result.mock_prohibited_rule_checked_at;
  draft.risk_scene_status = result.risk_scene_status;
  draft.risk_scene_level = result.risk_scene_level;
  draft.risk_scene_reasons = result.risk_scene_reasons;
  draft.matched_risk_scenes = result.matched_risk_scenes;
  draft.risk_scene_categories = result.risk_scene_categories;
  draft.risk_scene_basis = result.risk_scene_basis;
  draft.risk_scene_checked_at = result.risk_scene_checked_at;
  draft.mock_risk_scene_checked_at = result.mock_risk_scene_checked_at;
  draft.auto_reply_permission_status = result.auto_reply_permission_status;
  draft.auto_reply_permission_reasons = result.auto_reply_permission_reasons;
  draft.auto_reply_permission_sources = result.auto_reply_permission_sources;
  draft.auto_reply_policy_snapshot = result.auto_reply_policy_snapshot;
  draft.manual_priority_required = result.manual_priority_required;
  draft.permission_checked_at = result.permission_checked_at;
  draft.mock_permission_checked_at = result.mock_permission_checked_at;
  draft.handoff_required = result.handoff_required;
  draft.handoff_reason_summary = result.handoff_reason_summary;
  draft.handoff_reason_codes = result.handoff_reason_codes;
  draft.handoff_reason_count = result.handoff_reason_count;
  draft.handoff_reason_details = result.handoff_reason_details;
  draft.handoff_basis_context_source_ids =
    result.handoff_basis_context_source_ids;
  draft.handoff_audit_snapshot = result.handoff_audit_snapshot;
  draft.handoff_recorded_at = result.handoff_recorded_at;
  draft.mock_handoff_recorded_at = result.mock_handoff_recorded_at;
  draft.requires_human_review = true;
  draft.auto_send_allowed = false;
  draft.automatic_send_allowed = false;
  draft.platform_delivery_status = "not_sent";
  draft.updated_at = result.checked_at;
};

export const runMockReplySafetyCheck = ({
  context,
  store,
  draftId,
  checkedAt = new Date().toISOString(),
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);
  const normalizedDraftId = requireString(draftId, "draftId");
  const normalizedCheckedAt = requireString(checkedAt, "checkedAt");
  const draft = findVisibleDraft({
    context: authenticatedContext,
    store,
    draftId: normalizedDraftId,
    audit,
  });

  if (!draft) {
    throw new Error("reply draft was not found for the current tenant.");
  }

  const hookResults = recordsFor(store, "hook_results");
  const hookResultId = createScopedId(
    "hook",
    [
      authenticatedContext.tenant_id,
      normalizedDraftId,
      mockReplySafetyMetadata.hook_name,
      hookResults.length + 1,
    ],
    hookResults,
  );

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission: permissions.WRITE_HOOK_RESULTS,
    action: "hook_results.create_mock_safety_check",
    resourceType: "hook_results",
    resourceId: hookResultId,
    audit,
  });

  const conversation = findVisibleConversation({
    context: authenticatedContext,
    store,
    conversationId: draft.conversation_id,
    audit,
  });
  const customer = conversation
    ? findVisibleCustomer({
        context: authenticatedContext,
        store,
        customerId: conversation.customer_id,
        audit,
      })
    : null;
  const conversationMessages = readConversationMessages({
    context: authenticatedContext,
    store,
    conversationId: draft.conversation_id,
    audit,
  });
  const customerMessage = latestCustomerMessage(conversationMessages);
  const merchantConfig = findCurrentTenantConfig({
    context: authenticatedContext,
    store,
    audit,
  });
  const {
    reasons,
    basis,
    factCheck,
    prohibitedRuleCheck,
    riskSceneCheck,
    autoReplyPermissionCheck,
  } = buildSafetyReasons({
    draft,
    conversation,
    customer,
    customerMessage,
    merchantConfig,
  });
  const blockReasons = selectBlockReasons(reasons);
  const riskReasons = selectRiskReasons(reasons);
  const riskCategories = selectRiskCategories(reasons);
  const status = resolveStatus(reasons);
  const riskLevel = resolveRiskLevel(reasons);
  const result = {
    id: hookResultId,
    tenant_id: authenticatedContext.tenant_id,
    draft_id: draft.id,
    conversation_id: draft.conversation_id,
    hook_name: mockReplySafetyMetadata.hook_name,
    status,
    safety_status: status,
    risk_level: riskLevel,
    reasons,
    block_reasons: blockReasons,
    risk_reasons: riskReasons,
    risk_categories: riskCategories,
    ...factCheck,
    fact_checked_at: normalizedCheckedAt,
    mock_fact_checked_at: normalizedCheckedAt,
    ...prohibitedRuleCheck,
    prohibited_rule_checked_at: normalizedCheckedAt,
    mock_prohibited_rule_checked_at: normalizedCheckedAt,
    ...riskSceneCheck,
    risk_scene_checked_at: normalizedCheckedAt,
    mock_risk_scene_checked_at: normalizedCheckedAt,
    ...autoReplyPermissionCheck,
    permission_checked_at: normalizedCheckedAt,
    mock_permission_checked_at: normalizedCheckedAt,
    basis,
    basis_context_source_ids: basis.context_source_ids,
    checked_at: normalizedCheckedAt,
    mock_checked_at: normalizedCheckedAt,
    checked_by: authenticatedContext.user_id,
    checked_by_hook: mockReplySafetyMetadata.checked_by,
    requires_human_review: true,
    auto_send_allowed: false,
    automatic_send_allowed: false,
    human_review_prompt:
      "Risk scenes, missing factual basis, conflicting claims, merchant prohibited rules, auto-reply permission blocks, refund, complaint, bad-review, amount-dispute, account-security, off-platform, and high-emotion contexts cannot be sent automatically in Phase 5.6; staff must confirm the reply before any customer-facing use. Phase 7 is required before any automatic sending.",
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    mock_hooks_only: true,
    real_hooks_service_called: false,
    real_model_network_called: false,
    doubao_api_called: false,
    vector_store_used: false,
  };
  Object.assign(
    result,
    buildHandoffRecord({
      result,
      basis,
      recordedAt: normalizedCheckedAt,
    }),
  );

  hookResults.push(result);
  attachResultToDraft({ draft, result });

  audit?.({
    tenant_id: authenticatedContext.tenant_id,
    user_id: authenticatedContext.user_id,
    action: "hook_results.mock_safety_checked",
    resource_type: "hook_results",
    resource_id: result.id,
    detail: {
      draft_id: draft.id,
      conversation_id: draft.conversation_id,
      status: result.status,
      risk_level: result.risk_level,
      risk_categories: result.risk_categories,
      reason_codes: result.reasons.map((reason) => reason.code),
      basis_context_source_ids: result.basis_context_source_ids,
      fact_check_status: result.fact_check_status,
      fact_reason_codes: result.fact_check_reasons.map((reason) => reason.code),
      fact_risk_categories: result.fact_risk_categories,
      fact_basis_context_source_ids: result.fact_basis_context_source_ids,
      prohibited_rule_status: result.prohibited_rule_status,
      prohibited_rule_reason_codes: result.prohibited_rule_reasons.map(
        (reason) => reason.code,
      ),
      prohibited_rule_categories: result.prohibited_rule_categories,
      matched_rule_ids: result.matched_rule_ids,
      risk_scene_status: result.risk_scene_status,
      risk_scene_level: result.risk_scene_level,
      risk_scene_reason_codes: result.risk_scene_reasons.map(
        (reason) => reason.code,
      ),
      risk_scene_categories: result.risk_scene_categories,
      matched_risk_scenes: result.matched_risk_scenes.map(
        (scene) => scene.scene,
      ),
      auto_reply_permission_status: result.auto_reply_permission_status,
      auto_reply_permission_reason_codes:
        result.auto_reply_permission_reasons.map((reason) => reason.code),
      auto_reply_permission_sources: result.auto_reply_permission_sources.map(
        (source) => source.source_type,
      ),
      manual_priority_required: result.manual_priority_required,
      handoff_required: result.handoff_required,
      handoff_reason_summary: result.handoff_reason_summary,
      handoff_reason_codes: result.handoff_reason_codes,
      handoff_basis_context_source_ids: result.handoff_basis_context_source_ids,
      handoff_audit_snapshot: result.handoff_audit_snapshot,
      auto_send_allowed: false,
      automatic_send_allowed: false,
      platform_message_sent: false,
      mock_hooks_only: true,
      real_hooks_service_called: false,
      real_model_network_called: false,
      doubao_api_called: false,
      vector_store_used: false,
    },
  });

  return {
    tenant_id: authenticatedContext.tenant_id,
    result,
    draft,
    hooks_run: true,
    safety_status: result.safety_status,
    mock_hooks_only: true,
    real_hooks_service_called: false,
    real_model_network_called: false,
    doubao_api_called: false,
    vector_store_used: false,
    platform_message_sent: false,
    platform_delivery_status: "not_sent",
    requires_human_review: true,
    auto_send_allowed: false,
    automatic_send_allowed: false,
    auto_reply_permission_status: result.auto_reply_permission_status,
    manual_priority_required: result.manual_priority_required,
  };
};
