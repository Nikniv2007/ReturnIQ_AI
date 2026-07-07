/**
 * Deterministic mock AI provider. Used whenever no AI key is configured (the
 * default). It produces schema-valid, context-aware recommendations from the
 * deterministic engine's own numbers — so the app is fully functional offline.
 *
 * When this provider is used, the UI surfaces:
 *   "AI provider unavailable. Showing deterministic demo recommendation."
 */

import type { RecommendationType } from "@/lib/types";
import {
  aiRecommendationSchema,
  briefingSchema,
  STANDARD_DISCLAIMER,
  type AIRecommendationPayload,
  type BriefingPayload,
} from "@/lib/ai/schemas";
import type { ReturnIQDataset } from "@/lib/types";
import {
  computePortfolioMetrics,
  buildProductLossRanking,
  buildCategoryProfitability,
} from "@/lib/finance/portfolio";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

export const MOCK_UNAVAILABLE_NOTICE =
  "AI provider unavailable. Showing deterministic demo recommendation.";

/** Recommendation for a single entity/task. */
export function mockRecommendation(
  task: RecommendationType,
  context: Record<string, unknown>,
): AIRecommendationPayload {
  const level = (context.riskLevel as AIRecommendationPayload["riskLevel"]) ?? "medium";
  const drivers = Array.isArray(context.topDrivers)
    ? (context.topDrivers as { label: string; detail?: string }[])
    : [];

  const findings =
    drivers.length > 0
      ? drivers.map((d) => (d.detail ? `${d.label}: ${d.detail}` : d.label))
      : ["Composite risk signals are within expected range for this entity."];

  const actions =
    typeof context.recommendedAction === "string"
      ? [context.recommendedAction as string]
      : ["Review against your policy before acting."];

  const payload: AIRecommendationPayload = {
    recommendationType: task,
    riskLevel: level,
    confidence: 0.62,
    executiveSummary:
      (context.explanation as string) ??
      "Deterministic risk assessment based on the provided signals.",
    keyFindings: findings.slice(0, 8),
    recommendedActions: actions.slice(0, 6),
    assumptions: [
      "Based on demo dataset and historical rates.",
      "Numbers are deterministic; this text is explanatory only.",
    ],
    disclaimer: STANDARD_DISCLAIMER,
  };

  return aiRecommendationSchema.parse(payload);
}

/**
 * Executive briefing for the dashboard. Deterministically derives 6 findings
 * from the real portfolio numbers so the briefing always matches the charts.
 */
export function mockBriefing(data: ReturnIQDataset): BriefingPayload {
  const m = computePortfolioMetrics(data);
  const losses = buildProductLossRanking(data);
  const categories = buildCategoryProfitability(data);

  const worstCategory = [...categories].sort(
    (a, b) => a.returnAdjustedMargin - b.returnAdjustedMargin,
  )[0];
  const topLoss = losses[0];
  const flaggedCustomers = data.customers.filter(
    (c) => c.riskScore >= 56 || c.totalChargebacks > 0,
  ).length;

  // Denim-jacket-style sizing cluster
  const sizingProduct = losses.find((l) =>
    data.returnRequests.some(
      (r) => r.productId === l.productId && r.reasonCategory === "sizing",
    ),
  );
  const sizingShare = sizingProduct
    ? sizingCluster(data, sizingProduct.productId)
    : 0;

  const openBoxRecoverable = data.inventoryRecoveries
    .filter((r) => r.route === "open_box")
    .reduce((a, r) => a + r.expectedRecoveryValue, 0);

  const pageIssueSkus = data.products.filter(
    (p) => p.productPageQualityScore < 62 || p.imageAccuracyScore < 60,
  ).length;

  const payload: BriefingPayload = {
    headline: `Net retained revenue is ${formatCurrency(m.netRetainedRevenue)} of ${formatCurrency(
      m.totalSales,
    )} gross — ${formatPercent(1 - m.netRetainedRevenue / Math.max(1, m.totalSales))} eroded after returns.`,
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
        detail:
          "These accounts should be reviewed before instant refunds. This is a risk indicator, not a fraud determination.",
        severity: "high",
        metric: `${flaggedCustomers} flagged`,
      },
      {
        title: sizingProduct
          ? `${Math.round(sizingShare * 100)}% of ${sizingProduct.name} returns mention sizing`
          : "Sizing is the dominant apparel return reason",
        detail:
          "A product-page sizing fix (size guide + true-to-size guidance) is likely to reduce avoidable returns.",
        severity: "medium",
        metric: sizingProduct ? `${Math.round(sizingShare * 100)}%` : undefined,
      },
      {
        title: `Open-box routing could recover an estimated ${formatCurrency(openBoxRecoverable)}`,
        detail:
          "Returned items in resellable condition are the fastest recovery lever if processed within SLA.",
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
        detail:
          "Low page-quality or image-accuracy scores correlate with 'not as described' and color-mismatch returns.",
        severity: "medium",
        metric: `${pageIssueSkus} SKUs`,
      },
    ],
    disclaimer: STANDARD_DISCLAIMER,
  };

  return briefingSchema.parse(payload);
}

function sizingCluster(data: ReturnIQDataset, productId: string): number {
  const rets = data.returnRequests.filter((r) => r.productId === productId);
  if (rets.length === 0) return 0;
  const sizing = rets.filter((r) => r.reasonCategory === "sizing").length;
  return sizing / rets.length;
}
