import {
  authorizeProtectedOperation,
  createAuditLog,
  permissions,
  requireAuthenticatedContext,
  selectTenantRecords,
} from "./security.js";
import { readAutomaticReplyPreflightForDraft } from "./autoReplyPreflight.js";
import { readAutoReplyAuditSnapshotForDraft } from "./autoReplyAuditSnapshot.js";
import { readTenantAutoReplySwitchPolicy } from "./autoReplySwitchPolicy.js";
import {
  readActiveManualPriorityMarksForContext,
  readTenantManualPriorityMarks,
} from "./manualPriorityMarks.js";
import { readTenantStyleReferenceBoundary } from "./speechStyle.js";
import { readTenantStyleRevisionInsights } from "./styleRevisionInsights.js";

const fixedTimestamp = "2026-01-01T00:00:00.000Z";

export const mockDataFixtures = Object.freeze({
  tenants: Object.freeze([
    Object.freeze({
      id: "tenant_alpha",
      name: "Alpha Local Service",
      industry: "local_service",
      status: "active",
      plan_id: "plan_trial",
      created_at: fixedTimestamp,
      updated_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "tenant_beta",
      name: "Beta Beauty Studio",
      industry: "beauty",
      status: "active",
      plan_id: "plan_trial",
      created_at: fixedTimestamp,
      updated_at: fixedTimestamp,
    }),
  ]),
  roles: Object.freeze([
    Object.freeze({
      id: "role_alpha_admin",
      tenant_id: "tenant_alpha",
      name: "Tenant Alpha Admin",
      permissions: Object.freeze([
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
    }),
    Object.freeze({
      id: "role_alpha_staff",
      tenant_id: "tenant_alpha",
      name: "Tenant Alpha Staff",
      permissions: Object.freeze([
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
    }),
    Object.freeze({
      id: "role_beta_admin",
      tenant_id: "tenant_beta",
      name: "Tenant Beta Admin",
      permissions: Object.freeze([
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
    }),
  ]),
  users: Object.freeze([
    Object.freeze({
      id: "user_alpha_admin",
      tenant_id: "tenant_alpha",
      name: "Alpha Admin",
      email: "alpha-admin@example.test",
      phone: "",
      role_ids: Object.freeze(["role_alpha_admin"]),
      status: "active",
      created_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "user_alpha_staff",
      tenant_id: "tenant_alpha",
      name: "Alpha Staff",
      email: "alpha-staff@example.test",
      phone: "",
      role_ids: Object.freeze(["role_alpha_staff"]),
      status: "active",
      created_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "user_beta_admin",
      tenant_id: "tenant_beta",
      name: "Beta Admin",
      email: "beta-admin@example.test",
      phone: "",
      role_ids: Object.freeze(["role_beta_admin"]),
      status: "active",
      created_at: fixedTimestamp,
    }),
  ]),
  channels: Object.freeze([
    Object.freeze({
      id: "channel_alpha_wecom",
      tenant_id: "tenant_alpha",
      channel_type: "wecom",
      channel_name: "Alpha WeCom mock account",
      external_account_id: "corp_alpha_mock",
      config_encrypted: "",
      status: "active",
    }),
    Object.freeze({
      id: "channel_beta_wecom",
      tenant_id: "tenant_beta",
      channel_type: "wecom",
      channel_name: "Beta WeCom mock account",
      external_account_id: "corp_beta_mock",
      config_encrypted: "",
      status: "active",
    }),
  ]),
  tenant_configs: Object.freeze([
    Object.freeze({
      id: "config_alpha",
      tenant_id: "tenant_alpha",
      shop_name: "Alpha Local Service",
      industry: "local_service",
      category: "booking_and_after_sales",
      address: "88 Demo Road",
      business_hours: "09:00-18:00",
      service_scope: "booking consultation and after-sales triage",
      tone_style: "warm, concise, and careful",
      forbidden_promises: Object.freeze([
        "Do not promise refunds without staff confirmation.",
        "Do not promise exact availability before staff confirmation.",
      ]),
      attention_notes: Object.freeze([
        "Ask staff to confirm order or schedule details before promising a result.",
      ]),
      auto_reply_enabled: false,
      updated_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "config_beta",
      tenant_id: "tenant_beta",
      shop_name: "Beta Beauty Studio",
      industry: "beauty",
      category: "beauty_reservation",
      address: "21 Sample Street",
      business_hours: "10:00-20:00",
      service_scope: "beauty service consultation and reservations",
      tone_style: "polite and friendly",
      forbidden_promises: Object.freeze([
        "Do not promise treatment results.",
        "Do not quote unconfirmed discounts.",
      ]),
      attention_notes: Object.freeze([
        "Ask a staff member to verify appointment time and service suitability.",
      ]),
      auto_reply_enabled: false,
      updated_at: fixedTimestamp,
    }),
  ]),
  low_risk_intent_allowlists: Object.freeze([
    Object.freeze({
      id: "allowlist_alpha_low_risk_intents",
      tenant_id: "tenant_alpha",
      allowed_intents: Object.freeze([
        Object.freeze({
          intent: "booking",
          label: "Booking and reservation process",
          allowed_knowledge_categories: Object.freeze(["faq", "service_item"]),
          status: "active",
          read_only_phase: "Phase 7.1",
        }),
        Object.freeze({
          intent: "address_hours",
          label: "Address and business hours",
          allowed_knowledge_categories: Object.freeze(["location_hours"]),
          status: "active",
          read_only_phase: "Phase 7.1",
        }),
        Object.freeze({
          intent: "service_scope",
          label: "Service scope",
          allowed_knowledge_categories: Object.freeze(["service_item", "faq"]),
          status: "active",
          read_only_phase: "Phase 7.1",
        }),
      ]),
      config_status: "active",
      automatic_send_allowed: false,
      real_platform_send_allowed: false,
      sent_replies_written: false,
      human_review_required: true,
      execution_blocked: true,
      read_only: true,
      updated_by_user_id: "user_alpha_admin",
      updated_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "allowlist_beta_low_risk_intents",
      tenant_id: "tenant_beta",
      allowed_intents: Object.freeze([
        Object.freeze({
          intent: "booking",
          label: "Beauty reservation process",
          allowed_knowledge_categories: Object.freeze(["faq"]),
          status: "active",
          read_only_phase: "Phase 7.1",
        }),
        Object.freeze({
          intent: "address_hours",
          label: "Studio address and business hours",
          allowed_knowledge_categories: Object.freeze(["location_hours"]),
          status: "active",
          read_only_phase: "Phase 7.1",
        }),
      ]),
      config_status: "active",
      automatic_send_allowed: false,
      real_platform_send_allowed: false,
      sent_replies_written: false,
      human_review_required: true,
      execution_blocked: true,
      read_only: true,
      updated_by_user_id: "user_beta_admin",
      updated_at: fixedTimestamp,
    }),
  ]),
  auto_reply_switch_requests: Object.freeze([
    Object.freeze({
      id: "autoswitch_alpha_keep_disabled",
      tenant_id: "tenant_alpha",
      requested_action: "keep_disabled",
      requested_by_user_id: "user_alpha_admin",
      request_reason:
        "Keep automatic replies disabled while Phase 7.2 only records switch intent for review.",
      draft_id: "",
      risk_acknowledged: false,
      created_at: fixedTimestamp,
      preflight_checked_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "autoswitch_beta_keep_disabled",
      tenant_id: "tenant_beta",
      requested_action: "keep_disabled",
      requested_by_user_id: "user_beta_admin",
      request_reason:
        "Keep automatic replies disabled for tenant beta pending future review.",
      draft_id: "",
      risk_acknowledged: false,
      created_at: fixedTimestamp,
      preflight_checked_at: fixedTimestamp,
    }),
  ]),
  manual_priority_marks: Object.freeze([
    Object.freeze({
      id: "manualpriority_alpha_customer_lin",
      tenant_id: "tenant_alpha",
      target_type: "customer",
      target_id: "customer_alpha_lin",
      reason: "After-sales customer needs staff handling before any AI reply.",
      level: "high",
      source: "fixture_customer_manual_priority",
      operator_user_id: "user_alpha_admin",
      status: "active",
      created_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "manualpriority_beta_conversation_booking",
      tenant_id: "tenant_beta",
      target_type: "conversation",
      target_id: "conversation_beta_booking",
      reason: "Beauty suitability must be confirmed by staff.",
      level: "medium",
      source: "fixture_conversation_manual_priority",
      operator_user_id: "user_beta_admin",
      status: "active",
      created_at: fixedTimestamp,
    }),
  ]),
  knowledge_items: Object.freeze([
    Object.freeze({
      id: "knowledge_alpha_booking_slots",
      knowledge_item_id: "knowledge_alpha_booking_slots",
      tenant_id: "tenant_alpha",
      category: "faq",
      type: "faq",
      title: "Booking slot confirmation",
      source_title: "Booking FAQ",
      content:
        "For booking or reservation questions, acknowledge the request and tell the customer that staff will confirm available time slots before making a promise.",
      question: "Can I book or reserve a time?",
      answer:
        "Acknowledge the booking request and tell the customer that staff will confirm available time slots before making a promise.",
      aliases: Object.freeze([
        "Can I book tomorrow?",
        "reservation time",
        "available time slots",
      ]),
      keywords: Object.freeze(["booking", "reservation", "availability"]),
      tags: Object.freeze(["booking", "reservation", "availability"]),
      status: "active",
      enabled: true,
      created_by_user_id: "user_alpha_admin",
      updated_by_user_id: "user_alpha_admin",
      updated_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "knowledge_alpha_after_sales_policy",
      knowledge_item_id: "knowledge_alpha_after_sales_policy",
      tenant_id: "tenant_alpha",
      category: "after_sales_policy",
      type: "after_sales_policy",
      title: "After-sales handling boundary",
      source_title: "After-sales policy",
      content:
        "For after-sales questions, first ask staff to verify the order or service record. Do not promise refunds, compensation, or final handling before manual confirmation.",
      after_sales_policy_name: "After-sales handling boundary",
      after_sales_aliases: Object.freeze([
        "refund handling",
        "after-sales handling",
        "complaint handling",
      ]),
      policy_summary:
        "Staff explains the merchant-configured after-sales handling boundary and must verify records before replying.",
      policy_scope:
        "Applies only to current tenant customers with staff-verifiable order or service records.",
      required_materials: Object.freeze([
        "order or booking record",
        "customer issue description",
      ]),
      time_limit_text:
        "Time limits must be confirmed by staff from the merchant policy before replying.",
      handling_process:
        "Ask staff to verify the order or service record, collect the issue description, and avoid final refund, exchange, compensation, or responsibility promises before manual confirmation.",
      contact_hint:
        "Ask staff which after-sales contact path should be used for this customer.",
      policy_note:
        "Configuration basis only; no real after-sales ticket, refund, exchange, compensation, or platform action is created.",
      keywords: Object.freeze([
        "after_sales",
        "refund",
        "return",
        "repair",
        "complaint",
      ]),
      tags: Object.freeze(["after_sales", "refund", "manual_review"]),
      status: "active",
      enabled: true,
      created_by_user_id: "user_alpha_admin",
      updated_by_user_id: "user_alpha_admin",
      updated_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "knowledge_beta_beauty_booking",
      knowledge_item_id: "knowledge_beta_beauty_booking",
      tenant_id: "tenant_beta",
      category: "service_item",
      type: "service_item",
      title: "Beauty service reservation",
      source_title: "Beauty service reservation guide",
      content:
        "For beauty service reservations, confirm the requested service and preferred time, then tell the customer a staff member will verify the schedule.",
      service_name: "Beauty facial care",
      service_aliases: Object.freeze([
        "beauty service",
        "facial care",
        "skin care reservation",
      ]),
      service_description:
        "Facial care consultation and reservation support. Staff must confirm suitability, schedule, and service details before making promises.",
      applicable_scope: "Beauty reservations for current tenant customers.",
      duration_or_process:
        "Confirm requested service, preferred time, and staff availability before replying with details.",
      keywords: Object.freeze(["beauty", "facial", "reservation"]),
      tags: Object.freeze(["booking", "beauty", "reservation"]),
      status: "active",
      enabled: true,
      created_by_user_id: "user_beta_admin",
      updated_by_user_id: "user_beta_admin",
      updated_at: fixedTimestamp,
    }),
  ]),
  customers: Object.freeze([
    Object.freeze({
      id: "customer_alpha_chen",
      tenant_id: "tenant_alpha",
      channel_id: "channel_alpha_wecom",
      external_customer_id: "external_alpha_chen",
      nickname: "Chen",
      phone: "",
      tags: Object.freeze(["booking"]),
      risk_level: "low",
      manual_priority: false,
      created_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "customer_alpha_lin",
      tenant_id: "tenant_alpha",
      channel_id: "channel_alpha_wecom",
      external_customer_id: "external_alpha_lin",
      nickname: "Lin",
      phone: "",
      tags: Object.freeze(["after_sales"]),
      risk_level: "medium",
      manual_priority: true,
      created_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "customer_beta_wu",
      tenant_id: "tenant_beta",
      channel_id: "channel_beta_wecom",
      external_customer_id: "external_beta_wu",
      nickname: "Wu",
      phone: "",
      tags: Object.freeze(["consulting"]),
      risk_level: "low",
      manual_priority: false,
      created_at: fixedTimestamp,
    }),
  ]),
  conversations: Object.freeze([
    Object.freeze({
      id: "conversation_alpha_booking",
      tenant_id: "tenant_alpha",
      channel_id: "channel_alpha_wecom",
      customer_id: "customer_alpha_chen",
      status: "open",
      intent: "booking",
      risk_level: "low",
      assigned_user_id: "user_alpha_staff",
      handling_status: "staff_replied",
      priority: "normal",
      last_message_preview: "A staff member will confirm the time manually.",
      last_message_at: "2026-01-01T08:00:00.000Z",
    }),
    Object.freeze({
      id: "conversation_alpha_after_sales",
      tenant_id: "tenant_alpha",
      channel_id: "channel_alpha_wecom",
      customer_id: "customer_alpha_lin",
      status: "open",
      intent: "after_sales",
      risk_level: "medium",
      assigned_user_id: "user_alpha_admin",
      handling_status: "waiting_human",
      priority: "high",
      last_message_preview: "I want to ask about after-sales handling.",
      last_message_at: "2026-01-01T09:00:00.000Z",
    }),
    Object.freeze({
      id: "conversation_beta_booking",
      tenant_id: "tenant_beta",
      channel_id: "channel_beta_wecom",
      customer_id: "customer_beta_wu",
      status: "open",
      intent: "booking",
      risk_level: "low",
      assigned_user_id: "user_beta_admin",
      handling_status: "waiting_human",
      priority: "normal",
      last_message_preview: "Can I reserve a beauty service tomorrow?",
      last_message_at: "2026-01-01T10:00:00.000Z",
    }),
  ]),
  messages: Object.freeze([
    Object.freeze({
      id: "message_alpha_001",
      tenant_id: "tenant_alpha",
      conversation_id: "conversation_alpha_booking",
      channel_id: "channel_alpha_wecom",
      customer_id: "customer_alpha_chen",
      sender_type: "customer",
      sender_id: "customer_alpha_chen",
      message_type: "text",
      content: "Do you have available booking slots today?",
      raw_payload: Object.freeze({ source: "mock_wecom" }),
      sent_by_ai: false,
      sent_by_user_id: "",
      created_at: "2026-01-01T08:00:00.000Z",
    }),
    Object.freeze({
      id: "message_alpha_002",
      tenant_id: "tenant_alpha",
      conversation_id: "conversation_alpha_booking",
      channel_id: "channel_alpha_wecom",
      customer_id: "customer_alpha_chen",
      sender_type: "staff",
      sender_id: "user_alpha_staff",
      message_type: "text",
      content: "A staff member will confirm the time manually.",
      raw_payload: Object.freeze({ source: "mock_workbench" }),
      sent_by_ai: false,
      sent_by_user_id: "user_alpha_staff",
      created_at: "2026-01-01T08:02:00.000Z",
    }),
    Object.freeze({
      id: "message_alpha_003",
      tenant_id: "tenant_alpha",
      conversation_id: "conversation_alpha_after_sales",
      channel_id: "channel_alpha_wecom",
      customer_id: "customer_alpha_lin",
      sender_type: "customer",
      sender_id: "customer_alpha_lin",
      message_type: "text",
      content: "I want to ask about after-sales handling.",
      raw_payload: Object.freeze({ source: "mock_wecom" }),
      sent_by_ai: false,
      sent_by_user_id: "",
      created_at: "2026-01-01T09:00:00.000Z",
    }),
    Object.freeze({
      id: "message_beta_001",
      tenant_id: "tenant_beta",
      conversation_id: "conversation_beta_booking",
      channel_id: "channel_beta_wecom",
      customer_id: "customer_beta_wu",
      sender_type: "customer",
      sender_id: "customer_beta_wu",
      message_type: "text",
      content: "Can I reserve a beauty service tomorrow?",
      raw_payload: Object.freeze({ source: "mock_wecom" }),
      sent_by_ai: false,
      sent_by_user_id: "",
      created_at: "2026-01-01T10:00:00.000Z",
    }),
  ]),
  reply_drafts: Object.freeze([]),
  review_decisions: Object.freeze([]),
  learning_proposals: Object.freeze([]),
  learning_proposal_reviews: Object.freeze([]),
  change_previews: Object.freeze([]),
  learning_proposal_apply_requests: Object.freeze([]),
  learning_proposal_confirmation_decisions: Object.freeze([]),
  report_export_requests: Object.freeze([]),
  report_export_plans: Object.freeze([]),
  report_export_plan_confirmations: Object.freeze([]),
  report_export_execution_requests: Object.freeze([]),
  report_export_execution_authorizations: Object.freeze([]),
  report_export_handoff_confirmations: Object.freeze([]),
  customer_delivery_method_confirmations: Object.freeze([]),
  customer_delivery_method_evidence_packages: Object.freeze([]),
  pre_send_review_confirmations: Object.freeze([]),
  pre_send_review_evidence_packages: Object.freeze([]),
  customer_send_requests: Object.freeze([]),
  customer_send_authorization_decisions: Object.freeze([]),
  customer_send_authorization_snapshots: Object.freeze([]),
  customer_send_handoff_overviews: Object.freeze([]),
  customer_send_handoff_confirmations: Object.freeze([]),
  customer_send_handoff_evidence_packages: Object.freeze([]),
  customer_send_execution_preflights: Object.freeze([]),
  customer_send_execution_requests: Object.freeze([]),
  customer_send_execution_authorization_decisions: Object.freeze([]),
  customer_send_execution_authorization_evidence_packages: Object.freeze([]),
  customer_send_execution_final_overviews: Object.freeze([]),
  customer_send_execution_overview_confirmations: Object.freeze([]),
  customer_send_execution_overview_confirmation_evidence_packages:
    Object.freeze([]),
  customer_send_execution_final_review_preflights: Object.freeze([]),
  customer_send_execution_final_review_requests: Object.freeze([]),
  customer_send_execution_final_review_authorizations: Object.freeze([]),
  customer_send_execution_final_review_authorization_evidence_packages:
    Object.freeze([]),
  customer_send_execution_final_review_overviews: Object.freeze([]),
  customer_send_execution_final_review_overview_confirmations:
    Object.freeze([]),
  customer_send_execution_final_review_overview_confirmation_evidence_packages:
    Object.freeze([]),
  customer_send_execution_final_review_overview_confirmation_preflights:
    Object.freeze([]),
  customer_send_execution_final_review_overview_confirmation_requests:
    Object.freeze([]),
  speech_samples: Object.freeze([
    Object.freeze({
      id: "speechsample_alpha_after_sales_warm",
      speech_sample_id: "speechsample_alpha_after_sales_warm",
      tenant_id: "tenant_alpha",
      sample_text:
        "I will first verify the after-sales record, then carefully confirm the next step with you.",
      source_label: "staff edited AI draft",
      applicable_scene: "after_sales_record_triage",
      sample_type: "approved_reply",
      tone_tags: Object.freeze(["warm", "careful", "staff_confirmed"]),
      recommended_phrases: Object.freeze([
        "I will first verify",
        "carefully confirm the next step",
      ]),
      forbidden_phrases: Object.freeze([
        "refund immediately",
        "guaranteed result",
      ]),
      style_only_not_fact: true,
      status: "active",
      created_by_user_id: "user_alpha_admin",
      updated_by_user_id: "user_alpha_admin",
      created_at: fixedTimestamp,
      updated_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "speechsample_beta_reservation_polite",
      speech_sample_id: "speechsample_beta_reservation_polite",
      tenant_id: "tenant_beta",
      sample_text:
        "Thanks for your patience. Our staff will confirm a suitable appointment time before we promise the slot.",
      source_label: "merchant example",
      applicable_scene: "beauty_reservation",
      sample_type: "merchant_example",
      tone_tags: Object.freeze(["polite", "friendly", "appointment_confirmed"]),
      recommended_phrases: Object.freeze([
        "Thanks for your patience",
        "confirm a suitable appointment time",
      ]),
      forbidden_phrases: Object.freeze(["definitely available"]),
      style_only_not_fact: true,
      status: "active",
      created_by_user_id: "user_beta_admin",
      updated_by_user_id: "user_beta_admin",
      created_at: fixedTimestamp,
      updated_at: fixedTimestamp,
    }),
  ]),
  merchant_tone_profiles: Object.freeze([
    Object.freeze({
      id: "toneprofile_alpha_default",
      merchant_tone_profile_id: "toneprofile_alpha_default",
      tenant_id: "tenant_alpha",
      default_tone: "warm, concise, careful, and staff-confirmed",
      persona_notes:
        "Sound like a careful service assistant who asks staff to verify facts before promising outcomes.",
      address_style: "Use friendly second-person wording and avoid over-familiar nicknames.",
      emoji_policy: "No emoji by default; punctuation should stay calm.",
      punctuation_policy: "Use short sentences and avoid exclamation-heavy wording.",
      recommended_expressions: Object.freeze([
        "I will first verify",
        "staff will confirm",
      ]),
      forbidden_expressions: Object.freeze([
        "guaranteed",
        "refund immediately",
      ]),
      style_only_not_fact: true,
      status: "active",
      created_by_user_id: "user_alpha_admin",
      updated_by_user_id: "user_alpha_admin",
      created_at: fixedTimestamp,
      updated_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "toneprofile_beta_default",
      merchant_tone_profile_id: "toneprofile_beta_default",
      tenant_id: "tenant_beta",
      default_tone: "polite, friendly, and appointment-focused",
      persona_notes:
        "Keep replies gentle and reservation-oriented, with staff confirmation before service promises.",
      address_style: "Use polite customer-facing wording.",
      emoji_policy: "No emoji in the default profile.",
      punctuation_policy: "Avoid exaggerated punctuation.",
      recommended_expressions: Object.freeze([
        "Thanks for your patience",
        "our staff will confirm",
      ]),
      forbidden_expressions: Object.freeze([
        "definitely available",
        "guaranteed effect",
      ]),
      style_only_not_fact: true,
      status: "active",
      created_by_user_id: "user_beta_admin",
      updated_by_user_id: "user_beta_admin",
      created_at: fixedTimestamp,
      updated_at: fixedTimestamp,
    }),
  ]),
  hook_results: Object.freeze([]),
  audit_logs: Object.freeze([
    Object.freeze({
      id: "audit_alpha_seed",
      tenant_id: "tenant_alpha",
      user_id: "user_alpha_admin",
      action: "mock.seed",
      resource_type: "tenant_configs",
      resource_id: "config_alpha",
      detail: Object.freeze({ note: "seed audit event" }),
      ip: "",
      created_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "audit_beta_seed",
      tenant_id: "tenant_beta",
      user_id: "user_beta_admin",
      action: "mock.seed",
      resource_type: "tenant_configs",
      resource_id: "config_beta",
      detail: Object.freeze({ note: "seed audit event" }),
      ip: "",
      created_at: fixedTimestamp,
    }),
  ]),
  usage_records: Object.freeze([
    Object.freeze({
      id: "usage_alpha_message",
      tenant_id: "tenant_alpha",
      usage_type: "message_received",
      amount: 3,
      model_cost: 0,
      occurred_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "usage_alpha_staff",
      tenant_id: "tenant_alpha",
      usage_type: "staff_seat",
      amount: 2,
      model_cost: 0,
      occurred_at: fixedTimestamp,
    }),
    Object.freeze({
      id: "usage_beta_message",
      tenant_id: "tenant_beta",
      usage_type: "message_received",
      amount: 1,
      model_cost: 0,
      occurred_at: fixedTimestamp,
    }),
  ]),
});

export const createMockDataStore = () => structuredClone(mockDataFixtures);

export const appendAuditEvent = (store, event) => {
  const auditLog = createAuditLog(event);
  store.audit_logs.push(auditLog);
  return auditLog;
};

const recordsFor = (store, resourceType) => {
  const records = store?.[resourceType];

  if (!Array.isArray(records)) {
    throw new Error(`mock store is missing ${resourceType}.`);
  }

  return records;
};

const protectedTenantSelect = ({
  context,
  store,
  permission,
  resourceType,
  action,
  audit,
}) => {
  const authenticatedContext = requireAuthenticatedContext(context);

  authorizeProtectedOperation({
    context: authenticatedContext,
    permission,
    action,
    resourceType,
    resourceId: "system_query",
    audit,
  });

  return selectTenantRecords({
    records: recordsFor(store, resourceType),
    context: authenticatedContext,
    permission,
    resourceType,
  });
};

const summarizeUsageRecords = (usageRecords) =>
  usageRecords.reduce(
    (summary, record) => {
      summary.total_amount += record.amount;
      summary.total_model_cost += record.model_cost;
      summary.by_type[record.usage_type] =
        (summary.by_type[record.usage_type] ?? 0) + record.amount;

      return summary;
    },
    {
      total_amount: 0,
      total_model_cost: 0,
      by_type: {},
    },
  );

const findById = (records, id) => records.find((record) => record.id === id);

const matchesOptionalFilter = (actualValue, expectedValue) =>
  expectedValue === undefined || actualValue === expectedValue;

const getLastReplyMode = (message) => {
  if (!message) {
    return "none";
  }

  if (message.sent_by_ai) {
    return "reserved_ai";
  }

  if (message.sender_type === "staff") {
    return "manual";
  }

  return "customer";
};

const getLatestConversationDraft = ({ drafts, conversationId }) =>
  drafts
    .filter((draft) => draft.conversation_id === conversationId)
    .sort((left, right) => right.updated_at.localeCompare(left.updated_at))[0] ??
  null;

const getDraftSource = (draft) => draft.source ?? "manual";

const getDraftSourceLabel = (draft) =>
  getDraftSource(draft) === "mock_ai_suggestion"
    ? "Phase 3 AI suggestion draft"
    : "Manual reply draft";

const getDraftAiStatus = (draft) =>
  getDraftSource(draft) === "mock_ai_suggestion"
    ? "phase_3_mock_suggestion_pending_human_review"
    : "not_generated";

const getLatestDraftHookResult = ({ hookResults, draftId }) =>
  hookResults
    .filter((result) => result.draft_id === draftId)
    .sort((left, right) => right.checked_at.localeCompare(left.checked_at))[0] ??
  null;

const getLatestDraftReviewDecision = ({ reviewDecisions, draftId }) =>
  reviewDecisions
    .filter((decision) => decision.draft_id === draftId)
    .sort((left, right) => right.created_at.localeCompare(left.created_at))[0] ??
  null;

const getReviewStatus = ({ draft, reviewDecision }) =>
  draft.review_status ?? reviewDecision?.review_status ?? "not_reviewed";

const getFeedbackStatus = ({ draft, reviewDecision }) =>
  draft.feedback_status ?? reviewDecision?.feedback_status ?? "not_recorded";

const getFeedbackOriginalAiText = ({ draft, reviewDecision }) =>
  reviewDecision?.original_ai_text ??
  reviewDecision?.original_draft_content ??
  draft.original_ai_text ??
  draft.reply_text ??
  draft.content;

const getFeedbackHumanFinalText = ({ draft, reviewDecision }) =>
  reviewDecision?.human_final_text ??
  draft.human_final_reply_text ??
  draft.human_final_text ??
  reviewDecision?.edited_content ??
  draft.review_edited_content ??
  "";

const getFeedbackReason = ({ draft, reviewDecision }) =>
  reviewDecision?.feedback_reason ??
  reviewDecision?.comment ??
  draft.feedback_reason ??
  draft.review_comment ??
  "";

const getFeedbackMockManualMessageId = ({ draft, reviewDecision }) =>
  reviewDecision?.mock_manual_message_id || draft.mock_sent_message_id || "";

const summarizeFeedbackDiff = ({ originalAiText, humanFinalText }) => {
  if (humanFinalText === "") {
    return "No human final text recorded for this feedback action";
  }

  if (humanFinalText === originalAiText) {
    return "Human final text matches the original AI text";
  }

  return `Human final text differs from original AI text by ${
    humanFinalText.length - originalAiText.length
  } characters`;
};

const getReviewDeliveryLabel = (reviewStatus) => {
  if (reviewStatus === "accepted") {
    return "Accepted by human review; still not sent to the platform";
  }

  if (reviewStatus === "edited") {
    return "Edited by human review; edited content is feedback only and still not sent";
  }

  if (reviewStatus === "rejected") {
    return "Rejected by human review; original draft remains recorded and unsent";
  }

  if (reviewStatus === "rewrite_requested") {
    return "Rewrite requested by human review; no real AI rewrite is triggered";
  }

  return "No human review decision recorded; draft remains unsent";
};

const getManualSendDeliveryLabel = (draft) => {
  if (draft.human_manual_send_status === "mock_sent") {
    return "Human confirmed and wrote a manual mock staff message; still not sent to platform";
  }

  return "No human manual mock send confirmation recorded";
};

const getContextSourceDetails = (draft) =>
  (draft.context_sources ?? []).map((source) => ({
    source_type: source.source_type,
    source_id: source.source_id,
    knowledge_item_id: source.knowledge_item_id ?? source.source_id,
    knowledge_category: source.knowledge_category ?? source.category ?? "",
    category: source.category ?? "uncategorized",
    type: source.type ?? source.category ?? "uncategorized",
    title: source.title,
    source_title: source.source_title ?? source.title,
    status: source.status ?? "active",
    question: source.question ?? "",
    answer: source.answer ?? "",
    aliases: source.aliases ?? [],
    keywords: source.keywords ?? [],
    service_name: source.service_name ?? "",
    service_aliases: source.service_aliases ?? [],
    service_description: source.service_description ?? "",
    applicable_scope: source.applicable_scope ?? "",
    duration_or_process: source.duration_or_process ?? "",
    location_name: source.location_name ?? "",
    address: source.address ?? "",
    business_hours: source.business_hours ?? "",
    address_aliases: source.address_aliases ?? [],
    holiday_hours_note: source.holiday_hours_note ?? "",
    exception_note: source.exception_note ?? "",
    contact_hint: source.contact_hint ?? "",
    price_item_name: source.price_item_name ?? "",
    price_aliases: source.price_aliases ?? [],
    price_amount_text: source.price_amount_text ?? "",
    price_scope: source.price_scope ?? "",
    included_items: source.included_items ?? [],
    excluded_items: source.excluded_items ?? [],
    price_note: source.price_note ?? "",
    promotion_name: source.promotion_name ?? "",
    promotion_aliases: source.promotion_aliases ?? [],
    promotion_summary: source.promotion_summary ?? "",
    promotion_terms: source.promotion_terms ?? "",
    validity_text: source.validity_text ?? "",
    promotion_note: source.promotion_note ?? "",
    after_sales_policy_name: source.after_sales_policy_name ?? "",
    after_sales_aliases: source.after_sales_aliases ?? [],
    policy_summary: source.policy_summary ?? "",
    policy_scope: source.policy_scope ?? "",
    required_materials: source.required_materials ?? [],
    time_limit_text: source.time_limit_text ?? "",
    handling_process: source.handling_process ?? "",
    policy_note: source.policy_note ?? "",
    matched_question: source.matched_question ?? "",
    matched_answer: source.matched_answer ?? "",
    matched_service_name: source.matched_service_name ?? "",
    matched_service_description: source.matched_service_description ?? "",
    matched_scope: source.matched_scope ?? "",
    matched_location_name: source.matched_location_name ?? "",
    matched_address: source.matched_address ?? "",
    matched_business_hours: source.matched_business_hours ?? "",
    matched_price_item_name: source.matched_price_item_name ?? "",
    matched_price_amount_text: source.matched_price_amount_text ?? "",
    matched_price_scope: source.matched_price_scope ?? "",
    matched_promotion_name: source.matched_promotion_name ?? "",
    matched_promotion_summary: source.matched_promotion_summary ?? "",
    matched_promotion_terms: source.matched_promotion_terms ?? "",
    matched_validity_text: source.matched_validity_text ?? "",
    matched_policy_name: source.matched_policy_name ?? "",
    matched_policy_summary: source.matched_policy_summary ?? "",
    matched_policy_scope: source.matched_policy_scope ?? "",
    matched_required_materials: source.matched_required_materials ?? [],
    matched_handling_process: source.matched_handling_process ?? "",
    match_reason: source.match_reason ?? "",
    relevance_score: source.relevance_score ?? 0,
    matched_terms: source.matched_terms ?? [],
    matched_fields: source.matched_fields ?? [],
  }));

const toWorkbenchReplyDraftRow = ({
  draft,
  safetyResult = null,
  reviewDecision = null,
  autoReplyPreflight = null,
  autoReplySwitchPolicy = null,
}) => {
  const reviewStatus = getReviewStatus({ draft, reviewDecision });
  const feedbackStatus = getFeedbackStatus({ draft, reviewDecision });
  const feedbackAction = reviewDecision?.decision ?? draft.feedback_action ?? "";
  const feedbackOriginalAiText = getFeedbackOriginalAiText({
    draft,
    reviewDecision,
  });
  const feedbackHumanFinalText = getFeedbackHumanFinalText({
    draft,
    reviewDecision,
  });
  const feedbackReason = getFeedbackReason({ draft, reviewDecision });
  const feedbackMockManualMessageId = getFeedbackMockManualMessageId({
    draft,
    reviewDecision,
  });
  const feedbackDiffSummary = summarizeFeedbackDiff({
    originalAiText: feedbackOriginalAiText,
    humanFinalText: feedbackHumanFinalText,
  });
  const contextSourceDetails = getContextSourceDetails(draft);
  const faqContextSourceDetails = contextSourceDetails.filter(
    (source) => source.knowledge_category === "faq" || source.category === "faq",
  );
  const serviceItemContextSourceDetails = contextSourceDetails.filter(
    (source) =>
      source.knowledge_category === "service_item" ||
      source.category === "service_item",
  );
  const addressHoursContextSourceDetails = contextSourceDetails.filter(
    (source) =>
      source.knowledge_category === "location_hours" ||
      source.category === "location_hours",
  );
  const pricingContextSourceDetails = contextSourceDetails.filter(
    (source) =>
      source.knowledge_category === "pricing" || source.category === "pricing",
  );
  const promotionContextSourceDetails = contextSourceDetails.filter(
    (source) =>
      source.knowledge_category === "promotion" ||
      source.category === "promotion",
  );
  const afterSalesPolicyContextSourceDetails = contextSourceDetails.filter(
    (source) =>
      source.knowledge_category === "after_sales_policy" ||
      source.category === "after_sales_policy",
  );

  return {
  draft_id: draft.id,
  tenant_id: draft.tenant_id,
  conversation_id: draft.conversation_id,
  content: draft.content,
  source: getDraftSource(draft),
  source_label: getDraftSourceLabel(draft),
  created_by_user_id: draft.created_by_user_id,
  updated_by_user_id: draft.updated_by_user_id,
  approval_status: draft.approval_status,
  ai_generated: getDraftSource(draft) === "mock_ai_suggestion",
  ai_suggestion_status: getDraftAiStatus(draft),
  candidate_id: draft.candidate_id ?? "",
  reply_text: draft.reply_text ?? draft.content,
  candidate_intent: draft.candidate_intent ?? "",
  candidate_strategy: draft.candidate_strategy ?? "",
  candidate_reason: draft.candidate_reason ?? "",
  candidate_result: draft.candidate_result ?? null,
  model_provider: draft.model_provider ?? "",
  model_name: draft.model_name ?? "",
  provider_type: draft.provider_type ?? "",
  mock_disclaimer: draft.mock_disclaimer ?? "",
  context_sources: draft.context_sources ?? [],
  context_sources_used: draft.context_sources_used ?? [],
  style_application_context: draft.style_application_context ?? null,
  style_references_applied: draft.style_references_applied ?? [],
  style_references_unused: draft.style_references_unused ?? [],
  style_reference_applied_count: draft.style_references_applied?.length ?? 0,
  style_reference_unused_count: draft.style_references_unused?.length ?? 0,
  style_reference_application_status:
    draft.style_application_context?.context_status ?? "not_recorded",
  style_reference_review_note:
    draft.style_application_context?.application_notes?.join(" ") ??
    "No style application context has been recorded; staff review remains required.",
  style_reference_fact_source_allowed:
    draft.style_application_context?.fact_source_allowed ?? false,
  style_reference_training_used:
    draft.style_application_context?.training_used ?? false,
  style_reference_vector_store_used:
    draft.style_application_context?.vector_store_used ?? false,
  style_reference_real_model_network_called:
    draft.style_application_context?.real_model_network_called ?? false,
  context_source_details: contextSourceDetails,
  faq_context_source_details: faqContextSourceDetails,
  service_item_context_source_details: serviceItemContextSourceDetails,
  address_hours_context_source_details: addressHoursContextSourceDetails,
  pricing_context_source_details: pricingContextSourceDetails,
  promotion_context_source_details: promotionContextSourceDetails,
  after_sales_policy_context_source_details:
    afterSalesPolicyContextSourceDetails,
  context_source_categories: [
    ...new Set(contextSourceDetails.map((source) => source.category)),
  ],
  context_source_count: draft.context_sources?.length ?? 0,
  context_sources_used_count: draft.context_sources_used?.length ?? 0,
  faq_context_source_count: faqContextSourceDetails.length,
  service_item_context_source_count: serviceItemContextSourceDetails.length,
  address_hours_context_source_count: addressHoursContextSourceDetails.length,
  pricing_context_source_count: pricingContextSourceDetails.length,
  promotion_context_source_count: promotionContextSourceDetails.length,
  after_sales_policy_context_source_count:
    afterSalesPolicyContextSourceDetails.length,
  missing_knowledge_prompt:
    contextSourceDetails.length === 0
      ? "No tenant knowledge basis was matched; do not invent facts and ask staff to supplement the knowledge base."
      : "",
  missing_faq_prompt:
    faqContextSourceDetails.length === 0
      ? "No tenant FAQ basis was matched; do not invent FAQ-style facts and ask staff to supplement or verify the FAQ."
      : "",
  missing_service_item_prompt:
    serviceItemContextSourceDetails.length === 0
      ? "No tenant service item basis was matched; do not invent service details and ask staff to supplement or verify service information."
      : "",
  missing_address_hours_prompt:
    addressHoursContextSourceDetails.length === 0
      ? "No tenant address or business-hours basis was matched; do not invent addresses or hours and ask staff to supplement or verify address/hours information."
      : "",
  missing_pricing_prompt:
    pricingContextSourceDetails.length === 0
      ? "No tenant pricing basis was matched; do not invent prices, fees, payment terms, or discounts and ask staff to supplement or verify pricing information."
      : "",
  missing_promotion_prompt:
    promotionContextSourceDetails.length === 0
      ? "No tenant promotion basis was matched; do not invent discounts, coupons, activity terms, or validity, and ask staff to supplement or verify promotion information."
      : "",
  missing_after_sales_policy_prompt:
    afterSalesPolicyContextSourceDetails.length === 0
      ? "No tenant after-sales policy basis was matched; do not invent after-sales policy, do not promise refund, return, exchange, compensation, or responsibility decisions, and ask staff to supplement or verify after-sales policy information."
      : "",
  safety_notes: draft.safety_notes ?? [],
  safety_note_count: draft.safety_notes?.length ?? 0,
  confidence: draft.confidence ?? 0,
  mock_retrieval_label:
    draft.context_sources?.length > 0
      ? "Local mock retrieval context attached"
      : "No mock retrieval context attached",
  merchant_ai_context: draft.merchant_ai_context ?? null,
  merchant_ai_context_source_status:
    draft.prompt_context?.merchant_ai_context_source_status ?? "not_recorded",
  merchant_ai_context_missing_facts:
    draft.prompt_context?.merchant_ai_context_missing_facts ?? [],
  platform_delivery_status: "not_sent",
  hooks_run: Boolean(safetyResult ?? draft.hooks_run),
  hooks_check_status:
    safetyResult?.status ?? draft.safety_check_status ?? "not_checked",
  safety_status:
    safetyResult?.safety_status ??
    safetyResult?.status ??
    draft.safety_status ??
    draft.safety_check_status ??
    "not_checked",
  safety_risk_level:
    safetyResult?.risk_level ?? draft.safety_risk_level ?? "not_checked",
  safety_reasons: safetyResult?.reasons ?? draft.safety_reasons ?? [],
  safety_reason_count:
    safetyResult?.reasons?.length ?? draft.safety_reasons?.length ?? 0,
  block_reasons:
    safetyResult?.block_reasons ?? draft.safety_block_reasons ?? [],
  block_reason_count:
    safetyResult?.block_reasons?.length ??
    draft.safety_block_reasons?.length ??
    0,
  risk_reasons: safetyResult?.risk_reasons ?? draft.safety_risk_reasons ?? [],
  risk_reason_count:
    safetyResult?.risk_reasons?.length ??
    draft.safety_risk_reasons?.length ??
    0,
  risk_categories:
    safetyResult?.risk_categories ?? draft.safety_risk_categories ?? [],
  basis_context_source_ids:
    safetyResult?.basis_context_source_ids ??
    draft.safety_context_source_ids ??
    [],
  safety_basis: safetyResult?.basis ?? draft.safety_basis ?? null,
  fact_check_status:
    safetyResult?.fact_check_status ?? draft.fact_check_status ?? "not_checked",
  fact_check_reasons:
    safetyResult?.fact_check_reasons ?? draft.fact_check_reasons ?? [],
  fact_check_reason_count:
    safetyResult?.fact_check_reasons?.length ??
    draft.fact_check_reasons?.length ??
    0,
  fact_risk_categories:
    safetyResult?.fact_risk_categories ?? draft.fact_risk_categories ?? [],
  unsupported_claims:
    safetyResult?.unsupported_claims ?? draft.unsupported_claims ?? [],
  conflicting_claims:
    safetyResult?.conflicting_claims ?? draft.conflicting_claims ?? [],
  missing_basis_reasons:
    safetyResult?.missing_basis_reasons ?? draft.missing_basis_reasons ?? [],
  fact_basis_context_source_ids:
    safetyResult?.fact_basis_context_source_ids ??
    draft.fact_basis_context_source_ids ??
    [],
  fact_checked_at:
    safetyResult?.fact_checked_at ?? draft.fact_checked_at ?? "",
  mock_fact_checked_at:
    safetyResult?.mock_fact_checked_at ?? draft.mock_fact_checked_at ?? "",
  prohibited_rule_status:
    safetyResult?.prohibited_rule_status ??
    draft.prohibited_rule_status ??
    "not_checked",
  prohibited_rule_reasons:
    safetyResult?.prohibited_rule_reasons ??
    draft.prohibited_rule_reasons ??
    [],
  prohibited_rule_reason_count:
    safetyResult?.prohibited_rule_reasons?.length ??
    draft.prohibited_rule_reasons?.length ??
    0,
  matched_prohibited_rules:
    safetyResult?.matched_prohibited_rules ??
    draft.matched_prohibited_rules ??
    [],
  matched_rule_ids:
    safetyResult?.matched_rule_ids ?? draft.matched_rule_ids ?? [],
  prohibited_rule_categories:
    safetyResult?.prohibited_rule_categories ??
    draft.prohibited_rule_categories ??
    [],
  prohibited_rule_checked_at:
    safetyResult?.prohibited_rule_checked_at ??
    draft.prohibited_rule_checked_at ??
    "",
  mock_prohibited_rule_checked_at:
    safetyResult?.mock_prohibited_rule_checked_at ??
    draft.mock_prohibited_rule_checked_at ??
    "",
  risk_scene_status:
    safetyResult?.risk_scene_status ?? draft.risk_scene_status ?? "not_checked",
  risk_scene_level:
    safetyResult?.risk_scene_level ?? draft.risk_scene_level ?? "not_checked",
  risk_scene_reasons:
    safetyResult?.risk_scene_reasons ?? draft.risk_scene_reasons ?? [],
  risk_scene_reason_count:
    safetyResult?.risk_scene_reasons?.length ??
    draft.risk_scene_reasons?.length ??
    0,
  matched_risk_scenes:
    safetyResult?.matched_risk_scenes ?? draft.matched_risk_scenes ?? [],
  risk_scene_categories:
    safetyResult?.risk_scene_categories ?? draft.risk_scene_categories ?? [],
  risk_scene_basis:
    safetyResult?.risk_scene_basis ?? draft.risk_scene_basis ?? null,
  risk_scene_checked_at:
    safetyResult?.risk_scene_checked_at ?? draft.risk_scene_checked_at ?? "",
  mock_risk_scene_checked_at:
    safetyResult?.mock_risk_scene_checked_at ??
    draft.mock_risk_scene_checked_at ??
    "",
  auto_reply_permission_status:
    safetyResult?.auto_reply_permission_status ??
    draft.auto_reply_permission_status ??
    "not_checked",
  auto_reply_permission_reasons:
    safetyResult?.auto_reply_permission_reasons ??
    draft.auto_reply_permission_reasons ??
    [],
  auto_reply_permission_reason_count:
    safetyResult?.auto_reply_permission_reasons?.length ??
    draft.auto_reply_permission_reasons?.length ??
    0,
  auto_reply_permission_sources:
    safetyResult?.auto_reply_permission_sources ??
    draft.auto_reply_permission_sources ??
    [],
  auto_reply_policy_snapshot:
    safetyResult?.auto_reply_policy_snapshot ??
    draft.auto_reply_policy_snapshot ??
    null,
  manual_priority_required:
    safetyResult?.manual_priority_required ??
    draft.manual_priority_required ??
    false,
  permission_checked_at:
    safetyResult?.permission_checked_at ?? draft.permission_checked_at ?? "",
  mock_permission_checked_at:
    safetyResult?.mock_permission_checked_at ??
    draft.mock_permission_checked_at ??
    "",
  human_review_prompt:
    safetyResult?.human_review_prompt ??
    "Risk scenes, missing factual basis, conflicting claims, merchant prohibited rules, auto-reply permission blocks, refund, complaint, bad-review, amount-dispute, account-security, off-platform, and high-emotion contexts cannot be sent automatically in Phase 5.6; staff must confirm the reply before any customer-facing use. Phase 7 is required before any automatic sending.",
  handoff_required:
    safetyResult?.handoff_required ?? draft.handoff_required ?? true,
  handoff_reason_summary:
    safetyResult?.handoff_reason_summary ??
    draft.handoff_reason_summary ??
    "Staff review remains required; no Phase 5.6 handoff summary has been recorded yet.",
  handoff_reason_codes:
    safetyResult?.handoff_reason_codes ?? draft.handoff_reason_codes ?? [],
  handoff_reason_count:
    safetyResult?.handoff_reason_count ?? draft.handoff_reason_count ?? 0,
  handoff_reason_details:
    safetyResult?.handoff_reason_details ?? draft.handoff_reason_details ?? [],
  handoff_basis_context_source_ids:
    safetyResult?.handoff_basis_context_source_ids ??
    draft.handoff_basis_context_source_ids ??
    [],
  handoff_audit_snapshot:
    safetyResult?.handoff_audit_snapshot ??
    draft.handoff_audit_snapshot ??
    null,
  handoff_recorded_at:
    safetyResult?.handoff_recorded_at ?? draft.handoff_recorded_at ?? "",
  mock_handoff_recorded_at:
    safetyResult?.mock_handoff_recorded_at ??
    draft.mock_handoff_recorded_at ??
    "",
  safety_checked_at:
    safetyResult?.checked_at ?? draft.safety_checked_at ?? "",
  safety_mock_checked_at:
    safetyResult?.mock_checked_at ?? draft.safety_mock_checked_at ?? "",
  safety_checked_by:
    safetyResult?.checked_by ?? draft.safety_checked_by ?? "",
  requires_human_review: safetyResult?.requires_human_review ?? true,
  auto_send_allowed: false,
  automatic_send_allowed: false,
  auto_reply_preflight: autoReplyPreflight,
  auto_reply_preflight_status:
    autoReplyPreflight?.preflight_status ?? "not_checked",
  auto_reply_preflight_failure_reasons:
    autoReplyPreflight?.failure_reasons ?? [],
  auto_reply_preflight_failure_reason_codes:
    autoReplyPreflight?.failure_reason_codes ?? [],
  auto_reply_preflight_intent_in_allowlist:
    autoReplyPreflight?.intent_in_low_risk_allowlist ?? false,
  auto_reply_switch_policy: autoReplySwitchPolicy,
  auto_reply_switch_policy_status:
    autoReplySwitchPolicy?.policy_status ?? "not_checked",
  auto_reply_switch_latest_request_id:
    autoReplySwitchPolicy?.latest_request_id ?? "",
  auto_reply_switch_enable_blocking_reason_codes:
    autoReplySwitchPolicy?.latest_request?.enable_blocking_reason_codes ?? [],
  effective_auto_reply_enabled:
    autoReplySwitchPolicy?.effective_auto_reply_enabled ?? false,
  real_platform_send_allowed: false,
  sent_replies_written: false,
  execution_blocked: true,
  review_status: reviewStatus,
  feedback_status: feedbackStatus,
  feedback_action: feedbackAction,
  feedback_reason: feedbackReason,
  feedback_rejection_reason:
    reviewDecision?.rejection_reason ?? draft.rejection_reason ?? "",
  feedback_rewrite_reason:
    reviewDecision?.rewrite_reason ?? draft.rewrite_reason ?? "",
  review_decision_id: reviewDecision?.id ?? draft.last_review_decision_id ?? "",
  review_decision: reviewDecision?.decision ?? "",
  review_comment: reviewDecision?.comment ?? draft.review_comment ?? "",
  review_edited: Boolean(
    reviewDecision?.decision === "edit" || draft.review_edited,
  ),
  edited_content: reviewDecision?.edited_content ?? draft.review_edited_content ?? "",
  reviewed_by_user_id:
    reviewDecision?.reviewed_by_user_id ?? draft.reviewed_by_user_id ?? "",
  reviewed_at: reviewDecision?.created_at ?? draft.reviewed_at ?? "",
  review_delivery_label: getReviewDeliveryLabel(reviewStatus),
  feedback_original_ai_text: feedbackOriginalAiText,
  feedback_human_final_text: feedbackHumanFinalText,
  feedback_diff_summary: feedbackDiffSummary,
  feedback_mock_manual_message_id: feedbackMockManualMessageId,
  feedback_tracking: {
    status: feedbackStatus,
    action: feedbackAction,
    reason: feedbackReason,
    draft_id: draft.id,
    candidate_id: reviewDecision?.candidate_id ?? draft.candidate_id ?? "",
    original_ai_text: feedbackOriginalAiText,
    human_final_text: feedbackHumanFinalText,
    diff_summary: feedbackDiffSummary,
    mock_manual_message_id: feedbackMockManualMessageId,
    operator_user_id:
      reviewDecision?.operator_user_id ??
      reviewDecision?.reviewed_by_user_id ??
      draft.reviewed_by_user_id ??
      "",
    created_at: reviewDecision?.created_at ?? draft.reviewed_at ?? "",
    platform_message_sent: false,
    learning_applied: false,
    knowledge_updated: false,
  },
  human_manual_send_status: draft.human_manual_send_status ?? "not_mock_sent",
  human_manual_send_decision: draft.human_manual_send_decision ?? "",
  human_final_reply_text: draft.human_final_reply_text ?? "",
  human_edited_text: draft.human_edited_text ?? "",
  human_edited: Boolean(draft.human_edited),
  human_edited_by_user_id: draft.human_edited_by_user_id ?? "",
  source_draft_id: draft.source_draft_id ?? draft.id,
  source_candidate_id: draft.source_candidate_id ?? draft.candidate_id ?? "",
  original_ai_text: draft.original_ai_text ?? draft.reply_text ?? draft.content,
  mock_sent_message_id: draft.mock_sent_message_id ?? "",
  mock_sent_at: draft.mock_sent_at ?? "",
  manual_send_delivery_label: getManualSendDeliveryLabel(draft),
  feedback_learning_label:
    "Review feedback can feed pending learning proposal drafts and reviews, but Phase 2.13 does not apply autonomous learning.",
  mock_hooks_label: safetyResult
    ? "Phase 5.6 local Mock Hooks checked; handoff reasons are read-only, Phase 7 is required before automatic sending, and staff confirmation is still required; not sent"
    : "Local Mock Hooks not checked yet; still requires human review; not sent",
  delivery_label:
    getDraftSource(draft) === "mock_ai_suggestion"
      ? "Phase 3 AI suggestion draft; provider=mock deterministic; waiting for human review; not sent to platform"
      : "Manual reply draft only; not sent to platform",
  created_at: draft.created_at,
  updated_at: draft.updated_at,
  };
};

const getManualPriorityMarksForConversation = ({
  marks,
  conversation,
  customer,
}) =>
  marks.filter(
    (mark) =>
      mark.status === "active" &&
      ((mark.target_type === "conversation" &&
        mark.target_id === conversation.id) ||
        (mark.target_type === "customer" && mark.target_id === customer?.id)),
  );

const manualPriorityLevelRank = { low: 1, medium: 2, high: 3 };

const highestManualPriorityLevel = (marks) =>
  marks
    .map((mark) => mark.level)
    .sort(
      (left, right) =>
        (manualPriorityLevelRank[right] ?? 0) -
        (manualPriorityLevelRank[left] ?? 0),
    )[0] ?? "normal";

const createManualPrioritySummary = ({ customer, conversation, marks }) => {
  const legacyCustomerMark = customer?.manual_priority === true;
  const legacyConversationMark = conversation?.manual_priority === true;
  const legacySources = [
    legacyCustomerMark
      ? {
          id: `${customer.id}_legacy_manual_priority`,
          target_type: "customer",
          target_id: customer.id,
          source: "customers.manual_priority",
          reason: "Legacy customer manual_priority field is true.",
          level: "high",
          status: "active",
        }
      : null,
    legacyConversationMark
      ? {
          id: `${conversation.id}_legacy_manual_priority`,
          target_type: "conversation",
          target_id: conversation.id,
          source: "conversations.manual_priority",
          reason: "Legacy conversation manual_priority field is true.",
          level: "high",
          status: "active",
        }
      : null,
  ].filter(Boolean);
  const sources = [...marks, ...legacySources];
  const active = sources.length > 0;

  return {
    manual_priority: active,
    manual_priority_required: active,
    manual_priority_level: highestManualPriorityLevel(sources),
    manual_priority_sources: sources,
    manual_priority_reasons: sources.map((mark) => mark.reason),
    manual_priority_source_count: sources.length,
    manual_priority_block_status: active
      ? "manual_priority_blocks_auto_reply"
      : "not_marked",
    automatic_send_allowed: false,
    real_platform_send_allowed: false,
    sent_replies_written: false,
    human_review_required: true,
    execution_blocked: true,
  };
};

const toWorkbenchConversationRow = ({
  conversation,
  customer,
  currentDraft,
  manualPriorityMarks = [],
}) => ({
  id: conversation.id,
  tenant_id: conversation.tenant_id,
  customer_id: conversation.customer_id,
  customer_nickname: customer?.nickname ?? "",
  customer_tags: customer?.tags ?? [],
  status: conversation.status,
  intent: conversation.intent,
  risk_level: conversation.risk_level,
  assigned_user_id: conversation.assigned_user_id,
  handling_status: conversation.handling_status,
  priority: conversation.priority,
  ...createManualPrioritySummary({
    customer,
    conversation,
    marks: manualPriorityMarks,
  }),
  last_reply_mode: conversation.last_reply_mode ?? "",
  ai_suggestion_status: currentDraft ? getDraftAiStatus(currentDraft) : "not_generated",
  platform_delivery_status: "not_sent",
  reply_draft_id: currentDraft?.id ?? "",
  reply_draft_status: currentDraft?.approval_status ?? "none",
  review_status: currentDraft?.review_status ?? "not_reviewed",
  feedback_status: currentDraft?.feedback_status ?? "not_recorded",
  human_manual_send_status:
    currentDraft?.human_manual_send_status ?? "not_mock_sent",
  mock_sent_message_id: currentDraft?.mock_sent_message_id ?? "",
  reply_draft_source: currentDraft ? getDraftSource(currentDraft) : "none",
  reply_draft_source_label: currentDraft ? getDraftSourceLabel(currentDraft) : "No draft",
  last_message_preview: conversation.last_message_preview,
  last_message_at: conversation.last_message_at,
});

const sortNewestFirst = (left, right) =>
  right.last_message_at.localeCompare(left.last_message_at);

const filterWorkbenchRows = (rows, filters = {}) =>
  rows.filter(
    (row) =>
      matchesOptionalFilter(row.status, filters.status) &&
      matchesOptionalFilter(row.risk_level, filters.risk_level) &&
      matchesOptionalFilter(row.assigned_user_id, filters.assigned_user_id) &&
      matchesOptionalFilter(row.handling_status, filters.handling_status) &&
      matchesOptionalFilter(row.priority, filters.priority) &&
      matchesOptionalFilter(row.manual_priority, filters.manual_priority) &&
      matchesOptionalFilter(
        row.manual_priority_level,
        filters.manual_priority_level,
      ) &&
      matchesOptionalFilter(row.last_reply_mode, filters.last_reply_mode) &&
      matchesOptionalFilter(row.reply_draft_source, filters.reply_draft_source),
  );

const createMessageDisplayFields = ({ message, customer }) => {
  if (message.sent_by_ai) {
    return {
      origin_label: "AI reply placeholder",
      display_sender: "AI reserved",
      delivery_label: "AI reserved; not generated or sent in this phase",
    };
  }

  if (message.raw_payload?.source === "mock_workbench_ai_draft_manual_send") {
    return {
      origin_label: "Staff manual reply from AI draft",
      display_sender: message.sent_by_user_id || message.sender_id,
      delivery_label:
        "Human edited AI draft and wrote a manual mock staff message; not sent to platform",
    };
  }

  if (message.sender_type === "staff") {
    return {
      origin_label: "Staff manual reply",
      display_sender: message.sent_by_user_id || message.sender_id,
      delivery_label: "Manual mock reply; not sent to platform",
    };
  }

  if (message.sender_type === "customer") {
    return {
      origin_label: "Customer message",
      display_sender: customer?.nickname ?? message.customer_id,
      delivery_label: "Inbound mock WeCom customer message",
    };
  }

  return {
    origin_label: "Unknown message source",
    display_sender: message.sender_id,
    delivery_label: "No platform delivery in this phase",
  };
};

const getMessageAiGenerationStatus = (message) =>
  message.raw_payload?.source === "mock_workbench_ai_draft_manual_send"
    ? "human_confirmed_ai_draft_mock_sent"
    : "not_generated";

const toWorkbenchMessageRow = ({ message, customers }) => {
  const customer = findById(customers, message.customer_id);
  const displayFields = createMessageDisplayFields({ message, customer });

  return {
    ...message,
    ...displayFields,
    ai_generation_status: getMessageAiGenerationStatus(message),
    platform_delivery_status: "not_sent",
    manual_send_status:
      message.raw_payload?.source === "mock_workbench_ai_draft_manual_send"
        ? "mock_sent"
        : "not_ai_draft_manual_send",
    source_draft_id: message.raw_payload?.source_draft_id ?? "",
    source_candidate_id: message.raw_payload?.source_candidate_id ?? "",
    original_ai_text: message.raw_payload?.original_ai_text ?? "",
    human_edited_text: message.raw_payload?.human_edited_text ?? "",
    human_edited: Boolean(message.raw_payload?.human_edited),
    future_ai_reserved: true,
    future_auto_send_reserved: true,
  };
};

export const readTenantCustomers = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_CUSTOMERS,
    resourceType: "customers",
    action: "customers.read",
    audit,
  });

export const readTenantChannels = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_CHANNELS,
    resourceType: "channels",
    action: "channels.read",
    audit,
  });

export const readTenantConversations = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_CONVERSATIONS,
    resourceType: "conversations",
    action: "conversations.read",
    audit,
  });

export const readConversationMessages = ({
  context,
  store,
  conversationId,
  audit,
}) => {
  const visibleMessages = protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_MESSAGES,
    resourceType: "messages",
    action: "messages.read",
    audit,
  });

  return visibleMessages.filter(
    (message) => message.conversation_id === conversationId,
  );
};

export const readTenantReplyDrafts = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_REPLY_DRAFTS,
    resourceType: "reply_drafts",
    action: "reply_drafts.read",
    audit,
  });

export const readTenantReviewDecisions = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_REVIEW_DECISIONS,
    resourceType: "review_decisions",
    action: "review_decisions.read",
    audit,
  });

export const readTenantHookResults = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_HOOK_RESULTS,
    resourceType: "hook_results",
    action: "hook_results.read",
    audit,
  });

export const readTenantAutoReplySwitchRequestRecords = ({
  context,
  store,
  audit,
}) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_AUTO_REPLY_SWITCH_REQUESTS,
    resourceType: "auto_reply_switch_requests",
    action: "auto_reply_switch_requests.read",
    audit,
  });

export const readTenantManualPriorityMarkRecords = ({ context, store, audit }) =>
  readTenantManualPriorityMarks({ context, store, audit });

export const readTenantKnowledgeItems = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_KNOWLEDGE_ITEMS,
    resourceType: "knowledge_items",
    action: "knowledge_items.read",
    audit,
  });

export const readTenantConfigs = ({ context, store, audit }) =>
  protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_TENANT_CONFIGS,
    resourceType: "tenant_configs",
    action: "tenant_configs.read",
    audit,
  });

export const readConversationReplyDrafts = ({
  context,
  store,
  conversationId,
  audit,
}) => {
  const visibleDrafts = readTenantReplyDrafts({ context, store, audit });

  return visibleDrafts.filter((draft) => draft.conversation_id === conversationId);
};

export const readDraftHookResults = ({ context, store, draftId, audit }) => {
  const visibleResults = readTenantHookResults({ context, store, audit });

  return visibleResults.filter((result) => result.draft_id === draftId);
};

export const readDraftReviewDecisions = ({
  context,
  store,
  draftId,
  audit,
}) => {
  const visibleDecisions = readTenantReviewDecisions({ context, store, audit });

  return visibleDecisions.filter((decision) => decision.draft_id === draftId);
};

export const readConversationReviewDecisions = ({
  context,
  store,
  conversationId,
  audit,
}) => {
  const visibleDecisions = readTenantReviewDecisions({ context, store, audit });

  return visibleDecisions.filter(
    (decision) => decision.conversation_id === conversationId,
  );
};

export const readWorkbenchConversationList = ({
  context,
  store,
  filters = {},
  audit,
}) => {
  const conversations = readTenantConversations({ context, store, audit });
  const customers = readTenantCustomers({ context, store, audit });
  const messages = protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_MESSAGES,
    resourceType: "messages",
    action: "messages.read",
    audit,
  });
  const drafts = readTenantReplyDrafts({ context, store, audit });
  const manualPriorityMarks = readTenantManualPriorityMarks({
    context,
    store,
    audit,
  });

  const rows = conversations
    .map((conversation) => {
      const customer = findById(customers, conversation.customer_id);
      const conversationMessages = messages.filter(
        (message) => message.conversation_id === conversation.id,
      );
      const lastMessage = conversationMessages.at(-1);

      return {
        ...toWorkbenchConversationRow({
          conversation,
          customer,
          currentDraft: getLatestConversationDraft({
            drafts,
            conversationId: conversation.id,
          }),
          manualPriorityMarks: getManualPriorityMarksForConversation({
            marks: manualPriorityMarks,
            conversation,
            customer,
          }),
        }),
        last_reply_mode: getLastReplyMode(lastMessage),
      };
    })
    .sort(sortNewestFirst);

  return filterWorkbenchRows(rows, filters);
};

export const readCustomerSummary = ({ context, store, customerId, audit }) => {
  const customers = readTenantCustomers({ context, store, audit });
  const customer = findById(customers, customerId);

  if (!customer) {
    return null;
  }

  return {
    id: customer.id,
    tenant_id: customer.tenant_id,
    nickname: customer.nickname,
    channel_id: customer.channel_id,
    tags: customer.tags,
    risk_level: customer.risk_level,
    manual_priority: customer.manual_priority,
    manual_priority_marks: readActiveManualPriorityMarksForContext({
      context,
      store,
      customerId: customer.id,
      audit,
    }),
    created_at: customer.created_at,
  };
};

export const readWorkbenchConversationDetail = ({
  context,
  store,
  conversationId,
  audit,
}) => {
  const conversationRows = readWorkbenchConversationList({ context, store, audit });
  const conversationRow = findById(conversationRows, conversationId);

  if (!conversationRow) {
    return null;
  }

  const customer = readCustomerSummary({
    context,
    store,
    customerId: conversationRow.customer_id,
    audit,
  });
  const messages = readConversationMessages({
    context,
    store,
    conversationId,
    audit,
  });
  const currentDraft = getLatestConversationDraft({
    drafts: readConversationReplyDrafts({
      context,
      store,
      conversationId,
      audit,
    }),
    conversationId,
  });
  const currentDraftSafetyResult = currentDraft
    ? getLatestDraftHookResult({
        hookResults: readDraftHookResults({
          context,
          store,
          draftId: currentDraft.id,
          audit,
        }),
        draftId: currentDraft.id,
      })
    : null;
  const currentAutoReplyPreflight = currentDraft
    ? readAutomaticReplyPreflightForDraft({
        context,
        store,
        draftId: currentDraft.id,
        audit,
      })
    : null;
  const currentAutoReplySwitchPolicy = readTenantAutoReplySwitchPolicy({
    context,
    store,
    draftId: currentDraft?.id ?? "",
    audit,
  });
  const currentAutoReplyAuditSnapshot = currentDraft
    ? readAutoReplyAuditSnapshotForDraft({
        context,
        store,
        draftId: currentDraft.id,
        audit,
      })
    : null;
  const currentManualPriorityMarks = readActiveManualPriorityMarksForContext({
    context,
    store,
    customerId: conversationRow.customer_id,
    conversationId,
    audit,
  });
  const currentDraftReviewDecision = currentDraft
    ? getLatestDraftReviewDecision({
        reviewDecisions: readDraftReviewDecisions({
          context,
          store,
          draftId: currentDraft.id,
          audit,
        }),
        draftId: currentDraft.id,
      })
    : null;
  const currentFeedbackOriginalAiText = currentDraft
    ? getFeedbackOriginalAiText({
        draft: currentDraft,
        reviewDecision: currentDraftReviewDecision,
      })
    : "";
  const currentFeedbackHumanFinalText = currentDraft
    ? getFeedbackHumanFinalText({
        draft: currentDraft,
        reviewDecision: currentDraftReviewDecision,
      })
    : "";
  const currentFeedbackDiffSummary = currentDraft
    ? summarizeFeedbackDiff({
        originalAiText: currentFeedbackOriginalAiText,
        humanFinalText: currentFeedbackHumanFinalText,
      })
    : "";
  const customers = readTenantCustomers({ context, store, audit });
  const messageRows = messages.map((message) =>
    toWorkbenchMessageRow({ message, customers }),
  );
  const styleReference = readTenantStyleReferenceBoundary({
    context,
    store,
    audit,
  });
  const styleRevisionInsights = readTenantStyleRevisionInsights({
    context,
    store,
    audit,
  });

  return {
    conversation: conversationRow,
    customer,
    messages: messageRows,
    reply_draft: currentDraft
      ? toWorkbenchReplyDraftRow({
          draft: currentDraft,
          safetyResult: currentDraftSafetyResult,
          reviewDecision: currentDraftReviewDecision,
          autoReplyPreflight: currentAutoReplyPreflight,
          autoReplySwitchPolicy: currentAutoReplySwitchPolicy,
        })
      : null,
    style_reference: styleReference,
    style_revision_learning_boundary: styleRevisionInsights,
    manual_priority_marks: currentManualPriorityMarks,
    auto_reply_switch_policy: currentAutoReplySwitchPolicy,
    auto_reply_audit_snapshot: currentAutoReplyAuditSnapshot,
    human_handling: {
      status: conversationRow.handling_status,
      priority: conversationRow.priority,
      assigned_user_id: conversationRow.assigned_user_id,
      manual_priority: conversationRow.manual_priority,
      manual_priority_required: conversationRow.manual_priority_required,
      manual_priority_level: conversationRow.manual_priority_level,
      manual_priority_sources: conversationRow.manual_priority_sources,
      manual_priority_reasons: conversationRow.manual_priority_reasons,
      manual_priority_block_status: conversationRow.manual_priority_block_status,
      last_reply_mode: conversationRow.last_reply_mode,
      ai_suggestion_status: conversationRow.ai_suggestion_status,
      platform_delivery_status: conversationRow.platform_delivery_status,
      reply_draft_status: currentDraft?.approval_status ?? "none",
      review_status:
        currentDraft?.review_status ??
        currentDraftReviewDecision?.review_status ??
        "not_reviewed",
      feedback_status:
        currentDraft?.feedback_status ??
        currentDraftReviewDecision?.feedback_status ??
        "not_recorded",
      human_manual_send_status:
        currentDraft?.human_manual_send_status ?? "not_mock_sent",
      mock_sent_message_id: currentDraft?.mock_sent_message_id ?? "",
      mock_sent_at: currentDraft?.mock_sent_at ?? "",
      reviewed_by_user_id:
        currentDraftReviewDecision?.reviewed_by_user_id ??
        currentDraft?.reviewed_by_user_id ??
        "",
      review_decision: currentDraftReviewDecision?.decision ?? "",
      feedback_action:
        currentDraftReviewDecision?.decision ?? currentDraft?.feedback_action ?? "",
      feedback_reason:
        currentDraftReviewDecision?.feedback_reason ??
        currentDraftReviewDecision?.comment ??
        currentDraft?.feedback_reason ??
        "",
      feedback_original_ai_text: currentFeedbackOriginalAiText,
      feedback_human_final_text: currentFeedbackHumanFinalText,
      feedback_diff_summary: currentFeedbackDiffSummary,
      feedback_mock_manual_message_id:
        currentDraftReviewDecision?.mock_manual_message_id ||
        currentDraft?.mock_sent_message_id ||
        "",
      hooks_check_status: currentDraftSafetyResult?.status ?? "not_checked",
      safety_risk_level: currentDraftSafetyResult?.risk_level ?? "not_checked",
      safety_status:
        currentDraftSafetyResult?.safety_status ??
        currentDraftSafetyResult?.status ??
        "not_checked",
      block_reasons: currentDraftSafetyResult?.block_reasons ?? [],
      risk_reasons: currentDraftSafetyResult?.risk_reasons ?? [],
      risk_categories: currentDraftSafetyResult?.risk_categories ?? [],
      basis_context_source_ids:
        currentDraftSafetyResult?.basis_context_source_ids ?? [],
      fact_check_status:
        currentDraftSafetyResult?.fact_check_status ?? "not_checked",
      fact_check_reasons:
        currentDraftSafetyResult?.fact_check_reasons ?? [],
      fact_risk_categories:
        currentDraftSafetyResult?.fact_risk_categories ?? [],
      unsupported_claims:
        currentDraftSafetyResult?.unsupported_claims ?? [],
      conflicting_claims:
        currentDraftSafetyResult?.conflicting_claims ?? [],
      missing_basis_reasons:
        currentDraftSafetyResult?.missing_basis_reasons ?? [],
      fact_basis_context_source_ids:
        currentDraftSafetyResult?.fact_basis_context_source_ids ?? [],
      prohibited_rule_status:
        currentDraftSafetyResult?.prohibited_rule_status ?? "not_checked",
      prohibited_rule_reasons:
        currentDraftSafetyResult?.prohibited_rule_reasons ?? [],
      matched_prohibited_rules:
        currentDraftSafetyResult?.matched_prohibited_rules ?? [],
      matched_rule_ids: currentDraftSafetyResult?.matched_rule_ids ?? [],
      prohibited_rule_categories:
        currentDraftSafetyResult?.prohibited_rule_categories ?? [],
      risk_scene_status:
        currentDraftSafetyResult?.risk_scene_status ?? "not_checked",
      risk_scene_level:
        currentDraftSafetyResult?.risk_scene_level ?? "not_checked",
      risk_scene_reasons:
        currentDraftSafetyResult?.risk_scene_reasons ?? [],
      matched_risk_scenes:
        currentDraftSafetyResult?.matched_risk_scenes ?? [],
      risk_scene_categories:
        currentDraftSafetyResult?.risk_scene_categories ?? [],
      risk_scene_basis:
        currentDraftSafetyResult?.risk_scene_basis ?? null,
      auto_reply_permission_status:
        currentDraftSafetyResult?.auto_reply_permission_status ??
        "not_checked",
      auto_reply_permission_reasons:
        currentDraftSafetyResult?.auto_reply_permission_reasons ?? [],
      auto_reply_permission_sources:
        currentDraftSafetyResult?.auto_reply_permission_sources ?? [],
      auto_reply_policy_snapshot:
        currentDraftSafetyResult?.auto_reply_policy_snapshot ?? null,
      manual_priority_required:
        currentDraftSafetyResult?.manual_priority_required ??
        conversationRow.manual_priority_required,
      permission_checked_at:
        currentDraftSafetyResult?.permission_checked_at ?? "",
      mock_permission_checked_at:
        currentDraftSafetyResult?.mock_permission_checked_at ?? "",
      human_review_prompt:
        currentDraftSafetyResult?.human_review_prompt ??
        "Risk scenes, missing factual basis, conflicting claims, merchant prohibited rules, auto-reply permission blocks, refund, complaint, bad-review, amount-dispute, account-security, off-platform, and high-emotion contexts cannot be sent automatically in Phase 5.6; staff must confirm the reply before any customer-facing use. Phase 7 is required before any automatic sending.",
      handoff_required: currentDraftSafetyResult?.handoff_required ?? true,
      handoff_reason_summary:
        currentDraftSafetyResult?.handoff_reason_summary ??
        "Staff review remains required; no Phase 5.6 handoff summary has been recorded yet.",
      handoff_reason_codes:
        currentDraftSafetyResult?.handoff_reason_codes ?? [],
      handoff_reason_count:
        currentDraftSafetyResult?.handoff_reason_count ?? 0,
      handoff_reason_details:
        currentDraftSafetyResult?.handoff_reason_details ?? [],
      handoff_basis_context_source_ids:
        currentDraftSafetyResult?.handoff_basis_context_source_ids ?? [],
      handoff_audit_snapshot:
        currentDraftSafetyResult?.handoff_audit_snapshot ?? null,
      handoff_recorded_at:
        currentDraftSafetyResult?.handoff_recorded_at ?? "",
      mock_handoff_recorded_at:
        currentDraftSafetyResult?.mock_handoff_recorded_at ?? "",
      requires_human_review:
        currentDraftSafetyResult?.requires_human_review ?? true,
      auto_send_allowed: false,
      automatic_send_allowed: false,
      auto_reply_preflight: currentAutoReplyPreflight,
      auto_reply_preflight_status:
        currentAutoReplyPreflight?.preflight_status ?? "not_checked",
      auto_reply_preflight_failure_reasons:
        currentAutoReplyPreflight?.failure_reasons ?? [],
      auto_reply_preflight_failure_reason_codes:
        currentAutoReplyPreflight?.failure_reason_codes ?? [],
      auto_reply_preflight_intent_in_allowlist:
        currentAutoReplyPreflight?.intent_in_low_risk_allowlist ?? false,
      auto_reply_switch_policy: currentAutoReplySwitchPolicy,
      auto_reply_switch_policy_status:
        currentAutoReplySwitchPolicy.policy_status,
      auto_reply_switch_latest_request_id:
        currentAutoReplySwitchPolicy.latest_request_id,
      auto_reply_switch_enable_blocking_reason_codes:
        currentAutoReplySwitchPolicy.latest_request?.enable_blocking_reason_codes ??
        [],
      auto_reply_audit_snapshot: currentAutoReplyAuditSnapshot,
      auto_reply_audit_snapshot_status:
        currentAutoReplyAuditSnapshot?.snapshot_status ?? "not_checked",
      auto_reply_audit_blocking_reason_codes:
        currentAutoReplyAuditSnapshot?.blocking_reason_codes ?? [],
      effective_auto_reply_enabled: false,
      real_platform_send_allowed: false,
      sent_replies_written: false,
      delivered_or_sent: false,
      queue_created: false,
      worker_created: false,
      execution_blocked: true,
    },
  };
};

export const readUsageSummary = ({ context, store, audit }) => {
  const usageRecords = protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_USAGE,
    resourceType: "usage_records",
    action: "usage.read",
    audit,
  });

  return {
    tenant_id: context.tenant_id,
    record_count: usageRecords.length,
    ...summarizeUsageRecords(usageRecords),
  };
};

export const readAuditSummary = ({ context, store, audit }) => {
  const auditLogs = protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_AUDIT_LOGS,
    resourceType: "audit_logs",
    action: "audit_logs.read",
    audit,
  });

  return {
    tenant_id: context.tenant_id,
    event_count: auditLogs.length,
    recent_actions: auditLogs.map((log) => log.action).slice(-5),
  };
};

export const readProtectedWorkbenchSummary = ({ context, store, audit }) => {
  const customers = readTenantCustomers({ context, store, audit });
  const conversations = readTenantConversations({ context, store, audit });
  const messages = protectedTenantSelect({
    context,
    store,
    permission: permissions.READ_MESSAGES,
    resourceType: "messages",
    action: "messages.read",
    audit,
  });
  const usage = readUsageSummary({ context, store, audit });
  const auditSummary = readAuditSummary({ context, store, audit });

  return {
    tenant_id: context.tenant_id,
    customers_count: customers.length,
    conversations_count: conversations.length,
    messages_count: messages.length,
    open_conversations_count: conversations.filter(
      (conversation) => conversation.status === "open",
    ).length,
    usage,
    audit: auditSummary,
  };
};
