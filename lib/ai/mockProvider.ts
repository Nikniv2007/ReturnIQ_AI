/**
 * Deterministic mock AI provider. Used whenever no AI key is configured (the
 * default) or a live call fails. It produces schema-valid, context-aware output
 * from the deterministic engine's own numbers — so the app is fully functional
 * offline and the "AI" content always matches the charts.
 *
 * When this provider is used, the UI surfaces:
 *   "AI provider unavailable. Showing deterministic demo recommendation."
 */

import type { AITask } from "@/lib/ai/schemas";
import {
  DISCLAIMERS,
  type RiskRecommendation,
  type FraudReview,
  type InventoryRoutingRec,
  type ProductInsight,
  type PolicyRecommendation,
  type ExecutiveBrief,
  type ChargebackPacket,
  type Draft,
  TASK_SCHEMA,
} from "@/lib/ai/schemas";
import type { ReturnIQDataset, RiskLevel } from "@/lib/types";
import {
  computePortfolioMetrics,
  buildProductLossRanking,
  buildCategoryProfitability,
} from "@/lib/finance/portfolio";
import { formatCurrency, formatPercent, humanize } from "@/lib/utils/formatters";

export const MOCK_UNAVAILABLE_NOTICE =
  "AI provider unavailable. Showing deterministic demo recommendation.";

type Ctx = Record<string, unknown>;
const str = (c: Ctx, k: string, d = "") => (typeof c[k] === "string" ? (c[k] as string) : d);
const nOf = (c: Ctx, k: string, d = 0) => (typeof c[k] === "number" ? (c[k] as number) : d);
const arr = (c: Ctx, k: string): string[] =>
  Array.isArray(c[k]) ? (c[k] as unknown[]).filter((x): x is string => typeof x === "string") : [];
const level = (c: Ctx): RiskLevel => {
  const v = c.riskLevel;
  return v === "low" || v === "medium" || v === "high" || v === "critical" ? v : "medium";
};

/* -------------------------------------------------------------------------- */
/* Per-schema deterministic builders                                          */
/* -------------------------------------------------------------------------- */

function riskRecommendation(ctx: Ctx): RiskRecommendation {
  const lvl = level(ctx);
  const drivers = arr(ctx, "drivers");
  const actions = arr(ctx, "actions");
  const ownerByLevel = { low: "operations", medium: "operations", high: "fraud", critical: "fraud" } as const;
  return {
    riskLevel: lvl,
    confidence: nOf(ctx, "confidence", 0.62),
    executiveSummary: str(ctx, "summary", "Deterministic assessment based on the provided signals."),
    keyFindings: drivers.length ? drivers.slice(0, 6) : ["Composite signals are within the expected range."],
    recommendedActions: (actions.length ? actions : ["Review against store policy before acting."]).slice(0, 5).map((a, i) => ({
      action: a,
      priority: (i === 0 ? (lvl === "critical" ? "urgent" : "high") : "medium") as RiskRecommendation["recommendedActions"][number]["priority"],
      expectedImpact: str(ctx, "impact", "Reduces avoidable return/refund loss."),
      effort: (i === 0 ? "medium" : "low") as "low" | "medium" | "high",
      owner: ownerByLevel[lvl],
    })),
    assumptions: arr(ctx, "assumptions").length
      ? arr(ctx, "assumptions")
      : ["Based on demo dataset and historical rates.", "Numbers are deterministic; this text is explanatory only."],
    risksIfIgnored: arr(ctx, "risksIfIgnored").length
      ? arr(ctx, "risksIfIgnored")
      : ["Continued margin erosion from avoidable returns.", "Higher exposure to refund abuse."],
    disclaimer: DISCLAIMERS.global,
  };
}

function fraudReview(ctx: Ctx): FraudReview {
  const lvl = level(ctx);
  const decisionByLevel: Record<RiskLevel, FraudReview["recommendedDecision"]> = {
    low: "approve",
    medium: "approve_after_scan",
    high: "approve_after_inspection",
    critical: "manual_review",
  };
  return {
    riskLevel: lvl,
    confidence: nOf(ctx, "confidence", 0.6),
    riskIndicators: arr(ctx, "drivers").length ? arr(ctx, "drivers") : ["No strong abuse indicators detected."],
    evidenceSummary: str(
      ctx,
      "summary",
      "Possible abuse pattern indicator based on return behavior signals. This is not a final fraud determination.",
    ),
    recommendedDecision: (str(ctx, "recommendedDecision") as FraudReview["recommendedDecision"]) || decisionByLevel[lvl],
    customerSafeLanguage:
      "Thanks for reaching out — your return is going through our standard review and we'll follow up shortly.",
    internalReviewChecklist: arr(ctx, "checklist").length
      ? arr(ctx, "checklist")
      : ["Confirm delivery proof", "Verify return window", "Check prior return history", "Complete inspection before refund"],
    disclaimer: DISCLAIMERS.fraud,
  };
}

function inventoryRouting(ctx: Ctx): InventoryRoutingRec {
  const route = (str(ctx, "recommendedRoute") as InventoryRoutingRec["recommendedRoute"]) || "restock_open_box";
  return {
    recommendedRoute: route,
    confidence: nOf(ctx, "confidence", 0.72),
    expectedRecoveryValue: nOf(ctx, "expectedRecoveryValue", 0),
    reasoningSummary: str(ctx, "summary", "Route selected to maximize net recovery given condition and demand."),
    inspectionChecklist: arr(ctx, "checklist").length
      ? arr(ctx, "checklist")
      : ["Confirm condition grade", "Verify functionality", "Check for missing accessories", "Photograph packaging"],
    operationalNotes: arr(ctx, "notes").length ? arr(ctx, "notes") : ["Process within the warehouse SLA to protect recovery value."],
    risks: arr(ctx, "risks").length ? arr(ctx, "risks") : ["Recovery value decays with time in queue."],
  };
}

function productInsight(ctx: Ctx): ProductInsight {
  return {
    productIssueScore: Math.round(nOf(ctx, "score", 40)),
    mainReturnDrivers: arr(ctx, "drivers").length ? arr(ctx, "drivers") : ["Sizing/fit", "Description mismatch"],
    productPageGaps: arr(ctx, "gaps").length ? arr(ctx, "gaps") : ["Missing size guide", "Low image accuracy"],
    recommendedPageUpdates: arr(ctx, "updates").length
      ? arr(ctx, "updates")
      : ["Add model measurements and size comparison photos", "Refresh primary imagery to match true color"],
    suggestedFAQ: (arr(ctx, "faqs").length ? arr(ctx, "faqs") : ["How does the sizing run?"]).map((q) => ({
      question: q,
      answer: "Add a concise, accurate answer based on product specs to set correct expectations.",
    })),
    suggestedDescriptionRewrite: str(
      ctx,
      "rewrite",
      "Rewrite the description with accurate sizing, materials, dimensions, and clear expectations to reduce avoidable returns.",
    ),
    qualityControlNotes: arr(ctx, "qc").length ? arr(ctx, "qc") : ["Monitor for recurring quality complaints in reviews."],
    confidence: nOf(ctx, "confidence", 0.66),
  };
}

function policyRecommendation(ctx: Ctx): PolicyRecommendation {
  return {
    recommendedPolicy: str(ctx, "recommendedPolicy", "Free exchanges, paid refunds, inspection before refund on high-return categories."),
    summary: str(ctx, "summary", "Balances conversion with return-cost control by category."),
    expectedProfitImpact: str(ctx, "profitImpact", "Estimated net-positive profit impact vs baseline."),
    expectedCustomerImpact: str(ctx, "customerImpact", "Minimal friction for low-risk shoppers; more scrutiny on high-return categories."),
    fraudExposureChange: str(ctx, "fraudExposure", "Lower expected abuse exposure via inspection-before-refund."),
    categorySpecificRules: arr(ctx, "categoryRules").length
      ? arr(ctx, "categoryRules")
      : ["Formalwear: inspection before refund", "Accessories: keep free returns"],
    implementationSteps: arr(ctx, "steps").length
      ? arr(ctx, "steps")
      : ["Update policy copy", "Configure category rules", "Brief support and warehouse teams"],
    risks: arr(ctx, "risks").length ? arr(ctx, "risks") : ["Stricter terms may modestly reduce conversion."],
    disclaimer: DISCLAIMERS.financial,
  };
}

function executiveBrief(ctx: Ctx): ExecutiveBrief {
  return {
    title: str(ctx, "title", "Executive Reverse-Logistics Brief"),
    summary: str(ctx, "summary", "Net retained revenue is materially below gross sales after returns."),
    portfolioStatus: level(ctx),
    topRisks: (arr(ctx, "topRisks").length ? arr(ctx, "topRisks") : ["Return-loss concentration in top SKUs", "Refund-abuse exposure"]).map((r, i) => ({
      risk: r,
      financialImpact: str(ctx, `impact${i}`, "Material to retained margin"),
      urgency: (i === 0 ? "high" : "medium") as ExecutiveBrief["topRisks"][number]["urgency"],
    })),
    recommendedDecisions: arr(ctx, "decisions").length
      ? arr(ctx, "decisions")
      : ["Fix top return-loss product pages", "Gate instant refunds for flagged customers", "Clear open-box recovery backlog"],
    nextSevenDays: arr(ctx, "next7").length
      ? arr(ctx, "next7")
      : ["Review flagged returns", "Ship product-page fixes for top 3 SKUs", "Process aging warehouse items"],
    questionsForLeadership: arr(ctx, "questions").length
      ? arr(ctx, "questions")
      : ["Which categories can adopt stricter return terms without hurting conversion?"],
    disclaimer: DISCLAIMERS.global,
  };
}

function chargebackPacket(ctx: Ctx): ChargebackPacket {
  const strength = (str(ctx, "evidenceStrength") as ChargebackPacket["evidenceStrength"]) || "moderate";
  const rec = (str(ctx, "recommendation") as ChargebackPacket["recommendation"]) || "contest_with_more_evidence";
  return {
    evidenceStrength: strength,
    confidence: nOf(ctx, "confidence", 0.6),
    winProbabilitySummary: str(ctx, "summary", "Contestable depending on delivery proof and policy acceptance."),
    evidenceChecklist: arr(ctx, "checklist").length
      ? arr(ctx, "checklist")
      : ["Order confirmation", "Delivery proof", "Policy acceptance", "Customer communications"],
    missingEvidence: arr(ctx, "missing"),
    disputeNarrative: str(
      ctx,
      "narrative",
      "This representment presents the order confirmation, delivery evidence, and accepted return policy on file. The transaction was fulfilled and delivered as described.",
    ),
    recommendation: rec,
    disclaimer: DISCLAIMERS.chargeback,
  };
}

function draft(ctx: Ctx): Draft {
  return {
    draft: str(ctx, "draft", "Thank you for reaching out. We've received your request and will follow up shortly."),
    tone: (str(ctx, "tone") as Draft["tone"]) || "professional",
    confidence: nOf(ctx, "confidence", 0.7),
    notes: arr(ctx, "notes").length ? arr(ctx, "notes") : ["Review and personalize before sending."],
    disclaimer: DISCLAIMERS.global,
  };
}

/* -------------------------------------------------------------------------- */
/* Dispatch                                                                   */
/* -------------------------------------------------------------------------- */

const BUILDERS: Record<AITask, (ctx: Ctx) => unknown> = {
  return_command_briefing: executiveBrief,
  return_risk_explanation: riskRecommendation,
  fraud_pattern_summary: fraudReview,
  refund_decision_narrative: fraudReview,
  inventory_routing_explanation: inventoryRouting,
  product_page_fix: productInsight,
  policy_simulation_explanation: policyRecommendation,
  customer_profitability_summary: riskRecommendation,
  chargeback_evidence_packet: chargebackPacket,
  warehouse_queue_summary: riskRecommendation,
  weekly_cfo_return_report: executiveBrief,
  customer_refund_reply_draft: draft,
  internal_support_note: draft,
  product_listing_rewrite: draft,
  executive_report_summary: executiveBrief,
};

/** Produce schema-valid mock output for a task; validated before returning. */
export function mockForTask(task: AITask, context: Ctx): unknown {
  const built = BUILDERS[task](context);
  // Validate so mock output is guaranteed to satisfy the same contract as live.
  return TASK_SCHEMA[task].parse(built);
}

/* -------------------------------------------------------------------------- */
/* Legacy briefing used by the dashboard command briefing                     */
/* -------------------------------------------------------------------------- */

import { briefingSchema, aiRecommendationSchema, type BriefingPayload, type AIRecommendationPayload } from "@/lib/ai/schemas";
import type { RecommendationType } from "@/lib/types";

export function mockRecommendation(task: RecommendationType, context: Ctx): AIRecommendationPayload {
  const lvl = level(context);
  const drivers = arr(context, "topDrivers").length
    ? arr(context, "topDrivers")
    : (Array.isArray(context.topDrivers)
        ? (context.topDrivers as { label: string; detail?: string }[]).map((d) => (d.detail ? `${d.label}: ${d.detail}` : d.label))
        : []);
  const actions = typeof context.recommendedAction === "string" ? [context.recommendedAction as string] : ["Review against your policy before acting."];
  return aiRecommendationSchema.parse({
    recommendationType: task,
    riskLevel: lvl,
    confidence: 0.62,
    executiveSummary: str(context, "explanation", "Deterministic risk assessment based on the provided signals."),
    keyFindings: (drivers.length ? drivers : ["Composite risk signals are within the expected range."]).slice(0, 8),
    recommendedActions: actions.slice(0, 6),
    assumptions: ["Based on demo dataset and historical rates.", "Numbers are deterministic; this text is explanatory only."],
    disclaimer: DISCLAIMERS.global,
  });
}

export function mockBriefing(data: ReturnIQDataset): BriefingPayload {
  const m = computePortfolioMetrics(data);
  const losses = buildProductLossRanking(data);
  const categories = buildCategoryProfitability(data);
  const worstCategory = [...categories].sort((a, b) => a.returnAdjustedMargin - b.returnAdjustedMargin)[0];
  const topLoss = losses[0];
  const flaggedCustomers = data.customers.filter((c) => c.riskScore >= 56 || c.totalChargebacks > 0).length;
  const sizingProduct = losses.find((l) => data.returnRequests.some((r) => r.productId === l.productId && r.reasonCategory === "sizing"));
  const sizingShare = sizingProduct ? sizingCluster(data, sizingProduct.productId) : 0;
  const openBoxRecoverable = data.inventoryRecoveries.filter((r) => r.route === "open_box").reduce((a, r) => a + r.expectedRecoveryValue, 0);
  const pageIssueSkus = data.products.filter((p) => p.productPageQualityScore < 62 || p.imageAccuracyScore < 60).length;

  return briefingSchema.parse({
    headline: `Net retained revenue is ${formatCurrency(m.netRetainedRevenue)} of ${formatCurrency(m.totalSales)} gross — ${formatPercent(
      1 - m.netRetainedRevenue / Math.max(1, m.totalSales),
    )} eroded after returns.`,
    findings: [
      {
        title: `${worstCategory?.category ?? "Formalwear"} carries the worst return-adjusted margin`,
        detail: `Despite strong volume, ${worstCategory?.category ?? "Formalwear"} return-adjusted margin is ${formatPercent(
          worstCategory?.returnAdjustedMargin ?? 0,
        )} vs ${formatPercent(worstCategory?.grossMargin ?? 0)} gross.`,
        severity: "critical",
        metric: formatPercent(worstCategory?.returnAdjustedMargin ?? 0),
      },
      {
        title: `${flaggedCustomers} customers show repeated high-value return behavior`,
        detail: "These accounts should be reviewed before instant refunds. This is a risk indicator, not a fraud determination.",
        severity: "high",
        metric: `${flaggedCustomers} flagged`,
      },
      {
        title: sizingProduct ? `${Math.round(sizingShare * 100)}% of ${sizingProduct.name} returns mention sizing` : "Sizing is the dominant apparel return reason",
        detail: "A product-page sizing fix (size guide + true-to-size guidance) is likely to reduce avoidable returns.",
        severity: "medium",
        metric: sizingProduct ? `${Math.round(sizingShare * 100)}%` : undefined,
      },
      {
        title: `Open-box routing could recover an estimated ${formatCurrency(openBoxRecoverable)}`,
        detail: "Returned items in resellable condition are the fastest recovery lever if processed within SLA.",
        severity: "medium",
        metric: formatCurrency(openBoxRecoverable),
      },
      {
        title: `${topLoss?.name ?? "A top SKU"} is the single largest return-loss driver`,
        detail: `Estimated ${formatCurrency(topLoss?.estimatedLoss ?? 0)} in return losses concentrated on this SKU.`,
        severity: "high",
        metric: formatCurrency(topLoss?.estimatedLoss ?? 0),
      },
      {
        title: `${pageIssueSkus} SKUs need product-page updates to reduce avoidable returns`,
        detail: "Low page-quality or image-accuracy scores correlate with 'not as described' and color-mismatch returns.",
        severity: "medium",
        metric: `${pageIssueSkus} SKUs`,
      },
    ],
    disclaimer: DISCLAIMERS.global,
  });
}

function sizingCluster(data: ReturnIQDataset, productId: string): number {
  const rets = data.returnRequests.filter((r) => r.productId === productId);
  if (rets.length === 0) return 0;
  return rets.filter((r) => r.reasonCategory === "sizing").length / rets.length;
}

void humanize; // reserved for future label formatting
