/**
 * Automation runners. Each produces a real, deterministic output from the
 * dataset (no fake buttons). Used by the Automation Center.
 */

import type { ReturnIQDataset } from "@/lib/types";
import {
  computePortfolioMetrics,
  buildProductLossRanking,
  buildFraudQueue,
  buildRecoveryQueue,
} from "@/lib/finance/portfolio";
import { summarizeCustomerBase } from "@/lib/finance/customerProfitability";
import { summarizeChargebacks } from "@/lib/finance/chargebackScoring";
import { generateReport, type ReportTable } from "@/lib/reports/generate";
import { rankPolicyScenarios, scenarioToLevers, type PolicyBaseline } from "@/lib/finance/policySimulator";
import { routeReturnedItem, routingInputFromProduct } from "@/lib/finance/inventoryRouting";
import { formatCurrency, formatCompactCurrency, formatPercent, humanize } from "@/lib/utils/formatters";

export interface AutomationOutput {
  headline: string;
  timeSavedMinutes: number;
  lines: string[];
  table?: ReportTable;
  exportJson: unknown;
}

export interface AutomationDef {
  id: string;
  label: string;
  description: string;
  run: (data: ReturnIQDataset) => AutomationOutput;
}

export const automations: AutomationDef[] = [
  {
    id: "weekly_return_loss",
    label: "Generate Weekly Return Loss Report",
    description: "Compile the CFO return-loss report for the period.",
    run: (data) => {
      const r = generateReport("cfo_return_loss", data);
      return {
        headline: r.narrative[0].body,
        timeSavedMinutes: 45,
        lines: r.metrics.map((mm) => `${mm.label}: ${mm.value}`),
        exportJson: r,
      };
    },
  },
  {
    id: "scan_high_risk_refunds",
    label: "Scan High-Risk Refund Requests",
    description: "Surface returns with critical/high abuse indicators.",
    run: (data) => {
      const queue = buildFraudQueue(data, 20).filter((q) => q.riskScore >= 56);
      return {
        headline: `${queue.length} refund requests carry high or critical risk indicators and warrant manual review.`,
        timeSavedMinutes: 30,
        lines: queue.slice(0, 6).map((q) => `${q.returnNumber} · ${q.customerName} · risk ${q.riskScore} · ${q.recommendedAction}`),
        table: {
          title: "High-risk refunds",
          headers: ["Return", "Customer", "Risk", "Action"],
          rows: queue.map((q) => ({ Return: q.returnNumber, Customer: q.customerName, Risk: q.riskScore, Action: q.recommendedAction })),
        },
        exportJson: queue,
      };
    },
  },
  {
    id: "products_above_threshold",
    label: "Find Products Above Return Threshold",
    description: "Identify SKUs exceeding their target return rate.",
    run: (data) => {
      const over = data.products
        .filter((p) => p.historicalReturnRate > p.targetReturnRate * 1.2)
        .sort((a, b) => b.historicalReturnRate - a.historicalReturnRate);
      return {
        headline: `${over.length} SKUs exceed their target return rate by more than 20%.`,
        timeSavedMinutes: 20,
        lines: over.slice(0, 6).map((p) => `${p.name}: ${formatPercent(p.historicalReturnRate)} vs target ${formatPercent(p.targetReturnRate)}`),
        table: {
          title: "SKUs above threshold",
          headers: ["Product", "Category", "Return rate", "Target"],
          rows: over.map((p) => ({ Product: p.name, Category: p.category, "Return rate": formatPercent(p.historicalReturnRate), Target: formatPercent(p.targetReturnRate) })),
        },
        exportJson: over.map((p) => ({ sku: p.sku, name: p.name, returnRate: p.historicalReturnRate })),
      };
    },
  },
  {
    id: "product_page_fix_plan",
    label: "Create Product Page Fix Plan",
    description: "Prioritize product-page changes to cut avoidable returns.",
    run: (data) => {
      const weak = data.products
        .filter((p) => p.productPageQualityScore < 65 || p.imageAccuracyScore < 62 || (!p.sizeGuideAvailable && p.sizeComplexity !== "none"))
        .sort((a, b) => a.productPageQualityScore - b.productPageQualityScore);
      return {
        headline: `${weak.length} product pages have fixable gaps driving avoidable returns.`,
        timeSavedMinutes: 40,
        lines: weak.slice(0, 6).map((p) => `${p.name}: ${!p.sizeGuideAvailable && p.sizeComplexity !== "none" ? "add size guide; " : ""}${p.imageAccuracyScore < 62 ? "refresh imagery; " : ""}${p.descriptionQualityScore < 62 ? "expand description" : "review page"}`),
        exportJson: weak.map((p) => ({ sku: p.sku, name: p.name, pageQuality: p.productPageQualityScore })),
      };
    },
  },
  {
    id: "route_warehouse_returns",
    label: "Route Warehouse Returns",
    description: "Compute the best disposition route for pending returns.",
    run: (data) => {
      const pending = data.inventoryRecoveries.filter((r) => r.status === "pending" || r.status === "in_progress");
      const routed = pending.map((rec) => {
        const product = data.products.find((p) => p.id === rec.productId);
        const insp = data.inspections.find((i) => i.returnRequestId === rec.returnRequestId);
        const decision = product
          ? routeReturnedItem(
              routingInputFromProduct(product, {
                conditionGrade: insp?.conditionGrade ?? "open_box",
                functional: insp?.functional ?? true,
              }),
            )
          : null;
        return { product: product?.name ?? "Unknown", route: decision?.best ?? rec.route, recovery: decision?.bestNetRecovery ?? rec.expectedRecoveryValue };
      });
      const total = routed.reduce((a, r) => a + r.recovery, 0);
      return {
        headline: `${routed.length} pending returns routed for an estimated ${formatCurrency(total)} recovery.`,
        timeSavedMinutes: 35,
        lines: routed.slice(0, 6).map((r) => `${r.product} → ${humanize(r.route)} (${formatCurrency(r.recovery)})`),
        exportJson: routed,
      };
    },
  },
  {
    id: "detect_serial_returners",
    label: "Detect Serial Returners",
    description: "Flag customers with abnormal return-to-purchase ratios.",
    run: (data) => {
      const serial = data.customers
        .filter((c) => c.returnRate > 0.4 && c.totalOrders >= 5)
        .sort((a, b) => b.returnRate - a.returnRate);
      return {
        headline: `${serial.length} customers show serial-return patterns. Risk indicators only — review under policy.`,
        timeSavedMinutes: 25,
        lines: serial.slice(0, 6).map((c) => `${c.name}: ${c.totalReturns}/${c.totalOrders} returned (${formatPercent(c.returnRate)})`),
        table: {
          title: "Possible serial returners",
          headers: ["Customer", "Returns", "Orders", "Return rate", "Chargebacks"],
          rows: serial.map((c) => ({ Customer: c.name, Returns: c.totalReturns, Orders: c.totalOrders, "Return rate": formatPercent(c.returnRate), Chargebacks: c.totalChargebacks })),
        },
        exportJson: serial.map((c) => ({ id: c.id, name: c.name, returnRate: c.returnRate })),
      };
    },
  },
  {
    id: "chargeback_evidence_packet",
    label: "Build Chargeback Evidence Packet",
    description: "Assemble representment posture for open disputes.",
    run: (data) => {
      const s = summarizeChargebacks(data.chargebacks);
      return {
        headline: `${s.winnable} of ${data.chargebacks.length} disputes appear contestable; est. exposure ${formatCurrency(s.totalExposure)}.`,
        timeSavedMinutes: 50,
        lines: s.results.slice(0, 6).map((r) => `${r.chargeback.chargebackNumber}: ${formatPercent(r.defense.winProbability)} win · ${humanize(r.defense.recommendation)}`),
        exportJson: s.results.map((r) => ({ id: r.chargeback.chargebackNumber, winProbability: r.defense.winProbability, recommendation: r.defense.recommendation })),
      };
    },
  },
  {
    id: "simulate_policy",
    label: "Simulate Return Policy Change",
    description: "Rank candidate return policies by profit impact.",
    run: (data) => {
      const m = computePortfolioMetrics(data);
      const baseline: PolicyBaseline = {
        annualRevenue: m.totalSales * 2,
        averageMargin: m.grossMargin,
        annualReturnCost: (m.refundsIssued + m.returnShippingCost + m.restockingCost) * 2,
        baselineReturnRate: m.returnRate,
      };
      const ranked = rankPolicyScenarios(baseline, data.policyScenarios.map(scenarioToLevers));
      return {
        headline: `Best modeled policy: ${ranked[0]?.scenarioName} → ${formatCurrency(ranked[0]?.netProfitImpact ?? 0)} net impact.`,
        timeSavedMinutes: 30,
        lines: ranked.map((r) => `${r.scenarioName}: ${formatCurrency(r.netProfitImpact)}`),
        exportJson: ranked,
      };
    },
  },
  {
    id: "draft_refund_replies",
    label: "Draft Customer Refund Replies",
    description: "Generate policy-safe reply drafts for pending returns.",
    run: (data) => {
      const pending = data.returnRequests.filter((r) => r.status === "requested" || r.status === "manual_review").slice(0, 6);
      const drafts = pending.map((r) => {
        const customer = data.customers.find((c) => c.id === r.customerId);
        return `To ${customer?.name ?? "customer"} (${r.returnNumber}): Thanks for reaching out. Your return for ${humanize(r.reason)} is ${r.recommendedDecision === "manual_review" ? "under review; we'll confirm next steps shortly" : "approved per policy"}.`;
      });
      return {
        headline: `${drafts.length} refund reply drafts generated for review before sending.`,
        timeSavedMinutes: 35,
        lines: drafts,
        exportJson: drafts,
      };
    },
  },
  {
    id: "cfo_margin_brief",
    label: "Create CFO Margin Brief",
    description: "One-page executive reverse-logistics brief.",
    run: (data) => {
      const r = generateReport("executive_brief", data);
      return {
        headline: r.narrative[0].body,
        timeSavedMinutes: 40,
        lines: r.actions,
        exportJson: r,
      };
    },
  },
  {
    id: "open_box_opportunities",
    label: "Identify Open-Box Recovery Opportunities",
    description: "Find returned items best routed to open-box resale.",
    run: (data) => {
      const openBox = buildRecoveryQueue(data, 50).filter((q) => q.route === "open_box" || q.route === "refurbish");
      const total = openBox.reduce((a, q) => a + q.expectedRecovery, 0);
      return {
        headline: `${openBox.length} items are open-box/refurbish candidates worth ${formatCompactCurrency(total)}.`,
        timeSavedMinutes: 20,
        lines: openBox.slice(0, 6).map((q) => `${q.productName} → ${humanize(q.route)} (${formatCurrency(q.expectedRecovery)})`),
        exportJson: openBox,
      };
    },
  },
  {
    id: "aging_refunds",
    label: "Find Refunds Waiting Too Long",
    description: "Detect received returns awaiting refund beyond SLA.",
    run: (data) => {
      const sla = data.company.warehouseSLADays;
      const aging = data.inventoryRecoveries.filter((r) => r.timeToRecoveryDays > sla);
      const atRisk = aging.reduce((a, r) => a + r.expectedRecoveryValue, 0);
      return {
        headline: `${aging.length} returned items exceed the ${sla}-day SLA — est. ${formatCurrency(atRisk)} recovery at risk.`,
        timeSavedMinutes: 15,
        lines: aging.slice(0, 6).map((r) => {
          const product = data.products.find((p) => p.id === r.productId);
          return `${product?.name ?? "Item"}: ${r.timeToRecoveryDays}d in queue · ${formatCurrency(r.expectedRecoveryValue)}`;
        }),
        exportJson: aging.map((r) => ({ id: r.id, days: r.timeToRecoveryDays, recovery: r.expectedRecoveryValue })),
      };
    },
  },
];
