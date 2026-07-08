/**
 * Deterministic report generation. Produces structured, board-ready report
 * objects from a dataset. Used by the Reports page and the Automation Center.
 * No AI — every number comes from lib/finance.
 */

import type { ReturnIQDataset } from "@/lib/types";
import type { ReportMetric } from "@/components/reports/ReportMetricGrid";
import {
  computePortfolioMetrics,
  buildProductLossRanking,
  buildCategoryProfitability,
  buildFraudQueue,
  buildRecoveryQueue,
} from "@/lib/finance/portfolio";
import { summarizeCustomerBase } from "@/lib/finance/customerProfitability";
import { summarizeChargebacks } from "@/lib/finance/chargebackScoring";
import { rankPolicyScenarios, scenarioToLevers, type PolicyBaseline } from "@/lib/finance/policySimulator";
import { formatCurrency, formatCompactCurrency, formatPercent, formatNumber, humanize } from "@/lib/utils/formatters";

export type ReportType =
  | "cfo_return_loss"
  | "return_adjusted_margin"
  | "fraud_abuse_risk"
  | "product_page_fix"
  | "inventory_recovery"
  | "policy_simulation"
  | "customer_profitability"
  | "chargeback_defense"
  | "warehouse_queue"
  | "executive_brief";

export interface ReportTable {
  title: string;
  headers: string[];
  rows: Record<string, unknown>[];
}

export interface GeneratedReport {
  type: ReportType;
  title: string;
  period: string;
  confidence: string;
  metrics: ReportMetric[];
  narrative: { title: string; body: string }[];
  actions: string[];
  assumptions: string[];
  disclaimer: string;
  table?: ReportTable;
}

export const REPORT_CATALOG: { type: ReportType; title: string; blurb: string }[] = [
  { type: "cfo_return_loss", title: "Weekly Return Loss CFO Report", blurb: "Net retained revenue and where gross leaks after the sale." },
  { type: "return_adjusted_margin", title: "Return-Adjusted Margin Report", blurb: "Gross vs return- vs fraud-adjusted margin by category." },
  { type: "fraud_abuse_risk", title: "Fraud & Abuse Risk Report", blurb: "Highest-risk returns and estimated exposure." },
  { type: "product_page_fix", title: "Product Page Fix Report", blurb: "SKUs with avoidable returns and suggested fixes." },
  { type: "inventory_recovery", title: "Inventory Recovery Report", blurb: "Returned-inventory routing and recovered value." },
  { type: "policy_simulation", title: "Refund Policy Simulation Report", blurb: "Profit impact of candidate return policies." },
  { type: "customer_profitability", title: "Customer Profitability Report", blurb: "True return-adjusted contribution by customer." },
  { type: "chargeback_defense", title: "Chargeback Defense Packet", blurb: "Dispute exposure and representment posture." },
  { type: "warehouse_queue", title: "Warehouse Queue Report", blurb: "Aging returns and recovery-at-risk from delay." },
  { type: "executive_brief", title: "Executive Reverse-Logistics Brief", blurb: "One-page leadership summary across modules." },
];

const STD_DISCLAIMER =
  "Informational analysis generated from demo data. Not audited financials, legal advice, or a final fraud determination. Review against your own policies and professional judgment.";

const PERIOD = "Trailing period";

export function generateReport(type: ReportType, data: ReturnIQDataset): GeneratedReport {
  const m = computePortfolioMetrics(data);

  switch (type) {
    case "cfo_return_loss": {
      const retention = m.totalSales > 0 ? m.netRetainedRevenue / m.totalSales : 0;
      return {
        type,
        title: "Weekly Return Loss CFO Report",
        period: PERIOD,
        confidence: "High (deterministic)",
        metrics: [
          { label: "Gross sales", value: formatCompactCurrency(m.totalSales) },
          { label: "Net retained", value: formatCompactCurrency(m.netRetainedRevenue), hint: `${formatPercent(retention)} retained` },
          { label: "Refunds issued", value: formatCompactCurrency(m.refundsIssued) },
          { label: "Fraud exposure", value: formatCompactCurrency(m.fraudExposure) },
        ],
        narrative: [
          {
            title: "Executive summary",
            body: `Of ${formatCurrency(m.totalSales)} in gross sales, an estimated ${formatCurrency(
              m.netRetainedRevenue,
            )} is truly retained after refunds, return handling, fraud exposure, and resale recovery — a ${formatPercent(
              1 - retention,
            )} erosion. Refunds (${formatCurrency(m.refundsIssued)}) are the largest single leak.`,
          },
          {
            title: "Where the money goes",
            body: `Return shipping ${formatCurrency(m.returnShippingCost)}, restocking labor ${formatCurrency(
              m.restockingCost,
            )}, and fraud/abuse exposure ${formatCurrency(m.fraudExposure)} compound the refund cost, partly offset by ${formatCurrency(
              m.recoveredResaleValue,
            )} of resale recovery.`,
          },
        ],
        actions: [
          "Prioritize the highest return-loss SKUs for product-page and policy fixes.",
          "Gate instant refunds for flagged high-risk customers.",
          "Accelerate open-box recovery within the warehouse SLA.",
        ],
        assumptions: ["Historical return rates apply forward.", "Recovery values are estimates."],
        disclaimer: STD_DISCLAIMER,
      };
    }

    case "return_adjusted_margin": {
      const cats = buildCategoryProfitability(data);
      return {
        type,
        title: "Return-Adjusted Margin Report",
        period: PERIOD,
        confidence: "High (deterministic)",
        metrics: [
          { label: "Gross margin", value: formatPercent(m.grossMargin) },
          { label: "Return-adj. margin", value: formatPercent(m.returnAdjustedMargin) },
          { label: "Categories", value: formatNumber(cats.length) },
          { label: "Return rate", value: formatPercent(m.returnRate) },
        ],
        narrative: [
          {
            title: "Margin compression",
            body: `Blended gross margin of ${formatPercent(m.grossMargin)} falls to ${formatPercent(
              m.returnAdjustedMargin,
            )} once returns are absorbed. The gap is concentrated in high-return categories.`,
          },
        ],
        actions: [
          "Reserve return-handling budget in high-return categories.",
          "Consider category-specific policies where return-adjusted margin is weakest.",
        ],
        assumptions: ["Category returns attributed by product line."],
        disclaimer: STD_DISCLAIMER,
        table: {
          title: "Margin by category",
          headers: ["Category", "Sales", "Gross margin", "Return-adjusted", "Fraud-adjusted", "Return rate"],
          rows: cats.map((c) => ({
            Category: c.category,
            Sales: formatCurrency(c.sales),
            "Gross margin": formatPercent(c.grossMargin),
            "Return-adjusted": formatPercent(c.returnAdjustedMargin),
            "Fraud-adjusted": formatPercent(c.fraudAdjustedMargin),
            "Return rate": formatPercent(c.returnRate),
          })),
        },
      };
    }

    case "fraud_abuse_risk": {
      const queue = buildFraudQueue(data, 10);
      const critical = data.returnRequests.filter((r) => r.fraudRiskScore >= 76).length;
      return {
        type,
        title: "Fraud & Abuse Risk Report",
        period: PERIOD,
        confidence: "Medium (indicators, not determinations)",
        metrics: [
          { label: "Est. exposure", value: formatCompactCurrency(m.fraudExposure) },
          { label: "Critical-risk", value: formatNumber(critical) },
          { label: "Flagged customers", value: formatNumber(m.customersFlagged) },
          { label: "Open chargebacks", value: formatNumber(data.chargebacks.filter((c) => c.status === "open").length) },
        ],
        narrative: [
          {
            title: "Risk posture",
            body: `${critical} returns carry critical composite risk indicators and ${m.customersFlagged} customers warrant manual review before instant refunds. These are risk indicators, not fraud determinations.`,
          },
        ],
        actions: [
          "Hold instant refunds for critical-risk returns pending inspection.",
          "Review flagged customers under store policy before adverse action.",
          "Request delivery evidence on not-received claims that contradict proof of delivery.",
        ],
        assumptions: ["Scores are composite indicators.", "Human review required before any action."],
        disclaimer: STD_DISCLAIMER,
        table: {
          title: "Highest-risk returns",
          headers: ["Return", "Customer", "Product", "Reason", "Risk", "Recommended"],
          rows: queue.map((q) => ({
            Return: q.returnNumber,
            Customer: q.customerName,
            Product: q.productName,
            Reason: q.reason,
            Risk: q.riskScore,
            Recommended: q.recommendedAction,
          })),
        },
      };
    }

    case "product_page_fix": {
      const losses = buildProductLossRanking(data).slice(0, 10);
      return {
        type,
        title: "Product Page Fix Report",
        period: PERIOD,
        confidence: "Medium",
        metrics: [
          { label: "SKUs tracked", value: formatNumber(data.products.length) },
          { label: "Pages < 62 quality", value: formatNumber(data.products.filter((p) => p.productPageQualityScore < 62).length) },
          { label: "Top SKU loss", value: formatCompactCurrency(losses[0]?.estimatedLoss ?? 0) },
          { label: "Avoidable focus", value: formatNumber(Math.min(3, losses.length)) },
        ],
        narrative: [
          {
            title: "Avoidable returns",
            body: `${losses[0]?.name ?? "The top SKU"} drives the largest return loss at ${formatCurrency(
              losses[0]?.estimatedLoss ?? 0,
            )}. Return-reason clusters point to sizing and description gaps that product-page fixes can reduce.`,
          },
        ],
        actions: [
          "Add model measurements and true-to-size guidance to top sizing-return SKUs.",
          "Refresh imagery where image-accuracy scores are low.",
          "Add dimensions/compatibility to description-mismatch SKUs.",
        ],
        assumptions: ["Return-reason clusters approximate avoidable share."],
        disclaimer: STD_DISCLAIMER,
        table: {
          title: "Return-loss leaderboard",
          headers: ["Product", "Category", "Return rate", "Returns", "Est. loss"],
          rows: losses.map((l) => ({
            Product: l.name,
            Category: l.category,
            "Return rate": formatPercent(l.returnRate),
            Returns: l.returnCount,
            "Est. loss": formatCurrency(l.estimatedLoss),
          })),
        },
      };
    }

    case "inventory_recovery": {
      const queue = buildRecoveryQueue(data, 10);
      const totalExpected = data.inventoryRecoveries.reduce((a, r) => a + r.expectedRecoveryValue, 0);
      return {
        type,
        title: "Inventory Recovery Report",
        period: PERIOD,
        confidence: "High (deterministic)",
        metrics: [
          { label: "Items in queue", value: formatNumber(data.inventoryRecoveries.length) },
          { label: "Expected recovery", value: formatCompactCurrency(totalExpected) },
          { label: "Recovered", value: formatNumber(data.inventoryRecoveries.filter((r) => r.status === "recovered").length) },
          { label: "Resale recovered", value: formatCompactCurrency(m.recoveredResaleValue) },
        ],
        narrative: [
          {
            title: "Recovery opportunity",
            body: `An estimated ${formatCurrency(
              totalExpected,
            )} is recoverable across returned inventory. Open-box and refurbish routes capture the most value when processed within SLA.`,
          },
        ],
        actions: [
          "Route resellable-condition items to open-box first.",
          "Liquidate low-recovery items promptly to reduce storage drag.",
        ],
        assumptions: ["Recovery values estimated from condition grade and resale rates."],
        disclaimer: STD_DISCLAIMER,
        table: {
          title: "Recovery queue",
          headers: ["Product", "Route", "Condition", "Expected recovery", "Status"],
          rows: queue.map((q) => ({
            Product: q.productName,
            Route: humanize(q.route),
            Condition: q.conditionGrade,
            "Expected recovery": formatCurrency(q.expectedRecovery),
            Status: q.status,
          })),
        },
      };
    }

    case "policy_simulation": {
      const baseline: PolicyBaseline = {
        annualRevenue: m.totalSales * 2,
        averageMargin: m.grossMargin,
        annualReturnCost: (m.refundsIssued + m.returnShippingCost + m.restockingCost) * 2,
        baselineReturnRate: m.returnRate,
      };
      const ranked = rankPolicyScenarios(baseline, data.policyScenarios.map(scenarioToLevers));
      const best = ranked[0];
      return {
        type,
        title: "Refund Policy Simulation Report",
        period: PERIOD,
        confidence: "Medium (modeled)",
        metrics: [
          { label: "Scenarios", value: formatNumber(ranked.length) },
          { label: "Best impact", value: formatCompactCurrency(best?.netProfitImpact ?? 0) },
          { label: "Baseline return rate", value: formatPercent(baseline.baselineReturnRate) },
          { label: "Annual return cost", value: formatCompactCurrency(baseline.annualReturnCost) },
        ],
        narrative: [
          { title: "Recommended policy", body: best?.summary ?? "No scenarios available." },
        ],
        actions: [
          `Adopt: ${best?.scenarioName ?? "current policy"}.`,
          "Apply stricter terms to high-return categories only.",
        ],
        assumptions: ["Response model uses documented elasticity assumptions.", "Directional, not guaranteed."],
        disclaimer: STD_DISCLAIMER,
        table: {
          title: "Scenario ranking",
          headers: ["Scenario", "Conversion", "Return rate", "Net profit impact"],
          rows: ranked.map((r) => ({
            Scenario: r.scenarioName,
            Conversion: formatPercent(r.conversionImpact, { signed: true }),
            "Return rate": formatPercent(r.returnRateImpact, { signed: true }),
            "Net profit impact": formatCurrency(r.netProfitImpact),
          })),
        },
      };
    }

    case "customer_profitability": {
      const summary = summarizeCustomerBase(data.customers, { averageMargin: m.grossMargin });
      return {
        type,
        title: "Customer Profitability Report",
        period: PERIOD,
        confidence: "High (deterministic)",
        metrics: [
          { label: "Total contribution", value: formatCompactCurrency(summary.totalContribution) },
          { label: "Champions", value: formatNumber(summary.buckets.champion.length) },
          { label: "Margin drain", value: formatNumber(summary.buckets.drain.length) },
          { label: "Flagged", value: formatNumber(summary.flaggedCount) },
        ],
        narrative: [
          {
            title: "Contribution concentration",
            body: `${summary.buckets.champion.length} champion customers drive outsized net contribution, while ${summary.negativeContributionCount} customers are net-negative after returns, support, and chargebacks.`,
          },
        ],
        actions: [
          "Offer instant refunds and premium service to champions.",
          "Apply exchange-first and inspection-first workflows to margin-drain accounts.",
        ],
        assumptions: ["Support and return-handling costs modeled per event."],
        disclaimer: STD_DISCLAIMER,
        table: {
          title: "Top & bottom customers",
          headers: ["Customer", "Contribution", "Profitability", "Segment"],
          rows: summary.summaries
            .slice(0, 8)
            .concat(summary.summaries.slice(-4))
            .map((s) => ({
              Customer: s.name,
              Contribution: formatCurrency(s.contribution),
              Profitability: `${s.profitabilityScore}/100`,
              Segment: humanize(s.quadrant),
            })),
        },
      };
    }

    case "chargeback_defense": {
      const summary = summarizeChargebacks(data.chargebacks);
      return {
        type,
        title: "Chargeback Defense Packet",
        period: PERIOD,
        confidence: "Medium (organizational support only)",
        metrics: [
          { label: "Open disputes", value: formatNumber(summary.open) },
          { label: "Total disputed", value: formatCompactCurrency(summary.totalAmount) },
          { label: "Est. exposure", value: formatCompactCurrency(summary.totalExposure) },
          { label: "Likely winnable", value: formatNumber(summary.winnable) },
        ],
        narrative: [
          {
            title: "Representment posture",
            body: `${summary.winnable} of ${data.chargebacks.length} disputes appear contestable based on available evidence. Prioritize disputes with delivery proof and policy acceptance.`,
          },
        ],
        actions: [
          "Contest disputes with delivery proof and accepted policy.",
          "Accept low-evidence disputes where fighting costs more than the amount.",
        ],
        assumptions: ["Win probability estimated from evidence flags."],
        disclaimer:
          "ReturnIQ AI provides organizational support only and does not guarantee chargeback outcomes or provide legal advice.",
        table: {
          title: "Dispute queue",
          headers: ["Chargeback", "Amount", "Reason", "Win prob.", "Recommendation"],
          rows: summary.results.map((r) => ({
            Chargeback: r.chargeback.chargebackNumber,
            Amount: formatCurrency(r.chargeback.amount),
            Reason: humanize(r.chargeback.reasonCode),
            "Win prob.": formatPercent(r.defense.winProbability),
            Recommendation: humanize(r.defense.recommendation),
          })),
        },
      };
    }

    case "warehouse_queue": {
      const sla = data.company.warehouseSLADays;
      const aging = data.inventoryRecoveries.filter((r) => r.timeToRecoveryDays > sla);
      const agingValue = aging.reduce((a, r) => a + r.expectedRecoveryValue, 0);
      return {
        type,
        title: "Warehouse Queue Report",
        period: PERIOD,
        confidence: "High (deterministic)",
        metrics: [
          { label: "In queue", value: formatNumber(data.inventoryRecoveries.length) },
          { label: "Breaching SLA", value: formatNumber(aging.length) },
          { label: "Recovery at risk", value: formatCompactCurrency(agingValue) },
          { label: "SLA", value: `${sla} days` },
        ],
        narrative: [
          {
            title: "Bottleneck",
            body: `${aging.length} returned items have exceeded the ${sla}-day SLA, putting an estimated ${formatCurrency(
              agingValue,
            )} of recovery value at risk from delay-driven condition decay.`,
          },
        ],
        actions: [
          "Escalate high-value aging items for immediate inspection.",
          "Batch-route clearly-graded items to clear the queue.",
        ],
        assumptions: ["Recovery decays with time-in-queue."],
        disclaimer: STD_DISCLAIMER,
      };
    }

    case "executive_brief":
    default: {
      const losses = buildProductLossRanking(data);
      return {
        type: "executive_brief",
        title: "Executive Reverse-Logistics Brief",
        period: PERIOD,
        confidence: "High (deterministic)",
        metrics: [
          { label: "Net retained", value: formatCompactCurrency(m.netRetainedRevenue) },
          { label: "Return rate", value: formatPercent(m.returnRate) },
          { label: "Fraud exposure", value: formatCompactCurrency(m.fraudExposure) },
          { label: "Flagged customers", value: formatNumber(m.customersFlagged) },
        ],
        narrative: [
          {
            title: "The number that matters",
            body: `Net retained revenue is ${formatCurrency(m.netRetainedRevenue)} of ${formatCurrency(
              m.totalSales,
            )} gross. The biggest levers are the top return-loss SKUs (led by ${losses[0]?.name ?? "—"}), instant-refund gating for ${m.customersFlagged} flagged customers, and open-box recovery.`,
          },
        ],
        actions: [
          "Fix the top 3 return-loss product pages.",
          "Gate instant refunds for flagged customers.",
          "Clear the open-box recovery backlog within SLA.",
        ],
        assumptions: ["Cross-module rollup of deterministic figures."],
        disclaimer: STD_DISCLAIMER,
      };
    }
  }
}

/** Flatten a report into copyable plain text. */
export function reportToText(r: GeneratedReport): string {
  const lines: string[] = [r.title, r.period, "", "KEY METRICS"];
  r.metrics.forEach((mm) => lines.push(`  ${mm.label}: ${mm.value}${mm.hint ? ` (${mm.hint})` : ""}`));
  r.narrative.forEach((n) => lines.push("", n.title.toUpperCase(), n.body));
  lines.push("", "RECOMMENDED ACTIONS");
  r.actions.forEach((a, i) => lines.push(`  ${i + 1}. ${a}`));
  if (r.table) {
    lines.push("", r.table.title.toUpperCase(), r.table.headers.join(" | "));
    r.table.rows.forEach((row) => lines.push("  " + r.table!.headers.map((h) => String(row[h])).join(" | ")));
  }
  lines.push("", "ASSUMPTIONS: " + r.assumptions.join("; "), "", r.disclaimer);
  return lines.join("\n");
}
