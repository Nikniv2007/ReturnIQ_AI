/**
 * Zod schemas for AI request/response contracts. The AI layer is constrained to
 * these shapes so the app can validate every model output and safely fall back
 * to deterministic content on malformed responses.
 *
 * AI never returns financial numbers that the app depends on — it explains,
 * classifies, summarizes, and drafts. Numbers come from lib/finance.
 */

import { z } from "zod";

export const riskLevelSchema = z.enum(["low", "medium", "high", "critical"]);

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

/** Standard recommendation envelope every AI action returns. */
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

/** Executive briefing (dashboard) — a list of findings + a headline. */
export const briefingSchema = z.object({
  headline: z.string().min(1).max(200),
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

/** Request envelope accepted by the /api/ai route. */
export const aiRequestSchema = z.object({
  task: recommendationTypeSchema,
  entityId: z.string().optional(),
  context: z.record(z.unknown()).default({}),
});

export type AIRequest = z.infer<typeof aiRequestSchema>;

export const STANDARD_DISCLAIMER =
  "Informational analysis only. Not a final fraud determination, legal decision, or financial advice. Review against your own policies, payment-processor rules, and professional judgment.";
