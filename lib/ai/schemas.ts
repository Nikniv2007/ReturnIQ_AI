/**
 * Zod schemas for AI request/response contracts.
 *
 * Every AI output is structured JSON validated against one of these schemas.
 * The app validates each response and falls back to deterministic mock content
 * on any mismatch. AI never returns the financial numbers the app depends on —
 * those come from lib/finance. AI explains, classifies, summarizes, and drafts.
 */

import { z } from "zod";

/* -------------------------------------------------------------------------- */
/* Shared enums                                                               */
/* -------------------------------------------------------------------------- */

export const riskLevelSchema = z.enum(["low", "medium", "high", "critical"]);
export const prioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const effortSchema = z.enum(["low", "medium", "high"]);
export const ownerSchema = z.enum([
  "support",
  "warehouse",
  "finance",
  "fraud",
  "operations",
  "product",
  "executive",
]);

/* -------------------------------------------------------------------------- */
/* 1. Risk Recommendation                                                     */
/* -------------------------------------------------------------------------- */

export const RiskRecommendationSchema = z.object({
  riskLevel: riskLevelSchema,
  confidence: z.number().min(0).max(1),
  executiveSummary: z.string(),
  keyFindings: z.array(z.string()),
  recommendedActions: z.array(
    z.object({
      action: z.string(),
      priority: prioritySchema,
      expectedImpact: z.string(),
      effort: effortSchema,
      owner: ownerSchema,
    }),
  ),
  assumptions: z.array(z.string()),
  risksIfIgnored: z.array(z.string()),
  disclaimer: z.string(),
});
export type RiskRecommendation = z.infer<typeof RiskRecommendationSchema>;

/* -------------------------------------------------------------------------- */
/* 2. Fraud Review                                                            */
/* -------------------------------------------------------------------------- */

export const FraudReviewSchema = z.object({
  riskLevel: riskLevelSchema,
  confidence: z.number().min(0).max(1),
  riskIndicators: z.array(z.string()),
  evidenceSummary: z.string(),
  recommendedDecision: z.enum([
    "approve",
    "approve_after_scan",
    "approve_after_inspection",
    "manual_review",
    "request_more_evidence",
    "store_credit",
    "partial_refund",
    "escalate",
  ]),
  customerSafeLanguage: z.string(),
  internalReviewChecklist: z.array(z.string()),
  disclaimer: z.string(),
});
export type FraudReview = z.infer<typeof FraudReviewSchema>;

/* -------------------------------------------------------------------------- */
/* 3. Inventory Routing                                                       */
/* -------------------------------------------------------------------------- */

export const InventoryRoutingSchema = z.object({
  recommendedRoute: z.enum([
    "restock_new",
    "restock_open_box",
    "refurbish",
    "repair",
    "bundle",
    "discount_resale",
    "liquidate",
    "donate",
    "recycle",
    "dispose",
    "return_to_supplier",
  ]),
  confidence: z.number().min(0).max(1),
  expectedRecoveryValue: z.number(),
  reasoningSummary: z.string(),
  inspectionChecklist: z.array(z.string()),
  operationalNotes: z.array(z.string()),
  risks: z.array(z.string()),
});
export type InventoryRoutingRec = z.infer<typeof InventoryRoutingSchema>;

/* -------------------------------------------------------------------------- */
/* 4. Product Insight                                                         */
/* -------------------------------------------------------------------------- */

export const ProductInsightSchema = z.object({
  productIssueScore: z.number().min(0).max(100),
  mainReturnDrivers: z.array(z.string()),
  productPageGaps: z.array(z.string()),
  recommendedPageUpdates: z.array(z.string()),
  suggestedFAQ: z.array(
    z.object({
      question: z.string(),
      answer: z.string(),
    }),
  ),
  suggestedDescriptionRewrite: z.string(),
  qualityControlNotes: z.array(z.string()),
  confidence: z.number().min(0).max(1),
});
export type ProductInsight = z.infer<typeof ProductInsightSchema>;

/* -------------------------------------------------------------------------- */
/* 5. Policy Recommendation                                                   */
/* -------------------------------------------------------------------------- */

export const PolicyRecommendationSchema = z.object({
  recommendedPolicy: z.string(),
  summary: z.string(),
  expectedProfitImpact: z.string(),
  expectedCustomerImpact: z.string(),
  fraudExposureChange: z.string(),
  categorySpecificRules: z.array(z.string()),
  implementationSteps: z.array(z.string()),
  risks: z.array(z.string()),
  disclaimer: z.string(),
});
export type PolicyRecommendation = z.infer<typeof PolicyRecommendationSchema>;

/* -------------------------------------------------------------------------- */
/* 6. Executive Brief                                                         */
/* -------------------------------------------------------------------------- */

export const ExecutiveBriefSchema = z.object({
  title: z.string(),
  summary: z.string(),
  portfolioStatus: riskLevelSchema,
  topRisks: z.array(
    z.object({
      risk: z.string(),
      financialImpact: z.string(),
      urgency: prioritySchema,
    }),
  ),
  recommendedDecisions: z.array(z.string()),
  nextSevenDays: z.array(z.string()),
  questionsForLeadership: z.array(z.string()),
  disclaimer: z.string(),
});
export type ExecutiveBrief = z.infer<typeof ExecutiveBriefSchema>;

/* -------------------------------------------------------------------------- */
/* 7. Chargeback packet + 8. Draft (cover remaining use cases)                */
/* -------------------------------------------------------------------------- */

export const ChargebackPacketSchema = z.object({
  evidenceStrength: z.enum(["strong", "moderate", "weak", "none"]),
  confidence: z.number().min(0).max(1),
  winProbabilitySummary: z.string(),
  evidenceChecklist: z.array(z.string()),
  missingEvidence: z.array(z.string()),
  disputeNarrative: z.string(),
  recommendation: z.enum(["contest", "contest_with_more_evidence", "accept", "escalate"]),
  disclaimer: z.string(),
});
export type ChargebackPacket = z.infer<typeof ChargebackPacketSchema>;

export const DraftSchema = z.object({
  draft: z.string(),
  tone: z.enum(["professional", "empathetic", "concise", "formal"]),
  confidence: z.number().min(0).max(1),
  notes: z.array(z.string()),
  disclaimer: z.string(),
});
export type Draft = z.infer<typeof DraftSchema>;

/* -------------------------------------------------------------------------- */
/* Legacy schemas (still used by the dashboard briefing + recommendation API) */
/* -------------------------------------------------------------------------- */

export const recommendationTypeSchema = z.enum([
  "return_risk",
  "fraud_risk",
  "refund_decision",
  "inventory_routing",
  "product_insight",
  "policy_simulation",
  "customer_profitability",
  "chargeback_defense",
  "executive_briefing",
]);

export const aiRecommendationSchema = z.object({
  recommendationType: recommendationTypeSchema,
  riskLevel: riskLevelSchema,
  confidence: z.number().min(0).max(1),
  executiveSummary: z.string().min(1).max(600),
  keyFindings: z.array(z.string()).min(1).max(8),
  recommendedActions: z.array(z.string()).min(1).max(6),
  assumptions: z.array(z.string()).max(6).default([]),
  disclaimer: z.string().min(1),
});
export type AIRecommendationPayload = z.infer<typeof aiRecommendationSchema>;

export const briefingSchema = z.object({
  headline: z.string().min(1).max(240),
  findings: z
    .array(
      z.object({
        title: z.string().min(1),
        detail: z.string().min(1),
        severity: riskLevelSchema,
        metric: z.string().optional(),
      }),
    )
    .min(3)
    .max(8),
  disclaimer: z.string().min(1),
});
export type BriefingPayload = z.infer<typeof briefingSchema>;

/* -------------------------------------------------------------------------- */
/* Task registry — maps each of the 15 AI use cases to its output schema      */
/* -------------------------------------------------------------------------- */

export const aiTaskSchema = z.enum([
  "return_command_briefing",
  "return_risk_explanation",
  "fraud_pattern_summary",
  "refund_decision_narrative",
  "inventory_routing_explanation",
  "product_page_fix",
  "policy_simulation_explanation",
  "customer_profitability_summary",
  "chargeback_evidence_packet",
  "warehouse_queue_summary",
  "weekly_cfo_return_report",
  "customer_refund_reply_draft",
  "internal_support_note",
  "product_listing_rewrite",
  "executive_report_summary",
]);
export type AITask = z.infer<typeof aiTaskSchema>;

export const TASK_SCHEMA: Record<AITask, z.ZodTypeAny> = {
  return_command_briefing: ExecutiveBriefSchema,
  return_risk_explanation: RiskRecommendationSchema,
  fraud_pattern_summary: FraudReviewSchema,
  refund_decision_narrative: FraudReviewSchema,
  inventory_routing_explanation: InventoryRoutingSchema,
  product_page_fix: ProductInsightSchema,
  policy_simulation_explanation: PolicyRecommendationSchema,
  customer_profitability_summary: RiskRecommendationSchema,
  chargeback_evidence_packet: ChargebackPacketSchema,
  warehouse_queue_summary: RiskRecommendationSchema,
  weekly_cfo_return_report: ExecutiveBriefSchema,
  customer_refund_reply_draft: DraftSchema,
  internal_support_note: DraftSchema,
  product_listing_rewrite: DraftSchema,
  executive_report_summary: ExecutiveBriefSchema,
};

/** Request envelope accepted by POST /api/ai. */
export const aiRequestSchema = z.object({
  task: aiTaskSchema,
  entityId: z.string().optional(),
  context: z.record(z.unknown()).default({}),
});
export type AIRequest = z.infer<typeof aiRequestSchema>;

/* -------------------------------------------------------------------------- */
/* Disclaimers + careful-language vocabulary                                  */
/* -------------------------------------------------------------------------- */

export const DISCLAIMERS = {
  global:
    "ReturnIQ AI provides informational business analysis only. It does not provide legal, financial, tax, compliance, or customer eligibility advice. Recommendations should be reviewed using company policy, payment processor rules, marketplace requirements, applicable law, and professional judgment.",
  fraud:
    "ReturnIQ AI identifies possible risk indicators and abuse patterns. It does not determine that any customer committed fraud. Do not deny refunds, close accounts, or take adverse action solely based on AI output.",
  chargeback:
    "Chargeback tools organize evidence and generate draft narratives only. They do not guarantee dispute outcomes or provide legal advice.",
  financial:
    "Forecasts, return probabilities, recovery values, and margin estimates are assumption-based and not guarantees of future outcomes.",
  demoData: "All demo data is fictional and for demonstration purposes only.",
  privacy:
    "In demo mode all data stays in your browser. Only necessary context is ever sent to an AI provider. Do not upload real customer data without appropriate consent and safeguards.",
} as const;

/** Back-compat alias used by earlier code. */
export const STANDARD_DISCLAIMER = DISCLAIMERS.global;

/** Careful-language phrases the fraud/risk copy must prefer. */
export const CAREFUL_LANGUAGE = [
  "possible",
  "likely",
  "recommended review",
  "risk indicator",
  "manual review recommended",
] as const;
