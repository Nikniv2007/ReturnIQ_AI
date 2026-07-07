/**
 * Portfolio roll-ups. Turns a full ReturnIQDataset into the aggregate metrics,
 * chart series, and queues the dashboard (and future pages) render. Pure and
 * deterministic — the single computation layer every page plugs into.
 */

import type {
  ReturnIQDataset,
  Product,
  ReturnRequest,
  Customer,
  RiskLevel,
  InventoryRoute,
} from "@/lib/types";
import {
  calculateNetRetainedRevenue,
  calculateReturnRate,
  calculateGrossMargin,
  calculateReturnAdjustedMargin,
  calculateExpectedReturnCost,
  calculateFraudAdjustedMargin,
} from "@/lib/finance/calculations";
import { riskLevelFromScore } from "@/lib/finance/riskScoring";
import { round, safeDivide } from "@/lib/utils/validators";
import { humanize } from "@/lib/utils/formatters";

/* -------------------------------------------------------------------------- */
/* Headline metrics                                                           */
/* -------------------------------------------------------------------------- */

export interface PortfolioMetrics {
  totalOrders: number;
  totalSales: number;
  predictedReturns: number;
  actualReturns: number;
  returnRate: number; // fraction
  returnAdjustedRevenue: number;
  refundsIssued: number;
  fraudExposure: number;
  returnShippingCost: number;
  restockingCost: number;
  recoveredResaleValue: number;
  productsAboveThreshold: number;
  customersFlagged: number;
  netRetainedRevenue: number;
  grossMargin: number; // fraction
  returnAdjustedMargin: number; // fraction
}

export function computePortfolioMetrics(data: ReturnIQDataset): PortfolioMetrics {
  const totalSales = round(data.orders.reduce((a, o) => a + o.grossRevenue, 0));
  const totalCogs = round(data.orders.reduce((a, o) => a + o.totalCostOfGoods, 0));
  const grossProfit = totalSales - totalCogs;

  const actualReturns = data.returnRequests.length;

  // Predicted returns from product historical rates across order lines.
  const predictedReturns = Math.round(
    data.orderLines.reduce((a, l) => {
      const p = data.products.find((pr) => pr.id === l.productId);
      return a + (p ? p.historicalReturnRate * l.quantity : 0);
    }, 0),
  );

  const refundsIssued = round(
    data.returnRequests.reduce(
      (a, r) => a + (r.approvedRefundAmount ?? r.requestedRefundAmount * 0.85),
      0,
    ),
  );
  const returnShippingCost = round(
    data.returnRequests.reduce((a, r) => a + r.returnShippingCost, 0),
  );
  const restockingCost = round(
    data.returnRequests.reduce((a, r) => a + r.restockingCost, 0),
  );
  const recoveredResaleValue = round(
    data.inventoryRecoveries.reduce(
      (a, r) => a + (r.actualRecoveryValue ?? r.expectedRecoveryValue),
      0,
    ),
  );

  // Fraud exposure: refund amounts on high fraud-score returns + open chargebacks.
  const fraudExposure = round(
    data.returnRequests
      .filter((r) => r.fraudRiskScore >= 56)
      .reduce((a, r) => a + r.requestedRefundAmount * (r.fraudRiskScore / 100), 0) +
      data.chargebacks
        .filter((c) => c.status === "open" || c.status === "evidence_submitted")
        .reduce((a, c) => a + c.amount * 0.5, 0),
  );

  const netRetained = calculateNetRetainedRevenue({
    grossSales: totalSales,
    refundsIssued,
    returnShippingCosts: returnShippingCost,
    restockingCosts: restockingCost,
    fraudLosses: fraudExposure,
    recoveredResaleValue,
  }).value;

  const returnAdjustedRevenue = round(totalSales - refundsIssued - returnShippingCost - restockingCost);

  const returnRate = calculateReturnRate(actualReturns, data.orders.length).value;
  const grossMargin = calculateGrossMargin(totalSales, totalCogs).value;
  const returnAdjustedMargin = calculateReturnAdjustedMargin({
    grossProfit,
    expectedReturnCost: refundsIssued + returnShippingCost + restockingCost - recoveredResaleValue,
    sellingPrice: totalSales,
  }).value;

  const productsAboveThreshold = data.products.filter(
    (p) => p.historicalReturnRate > p.targetReturnRate * 1.2,
  ).length;
  const customersFlagged = data.customers.filter(
    (c) => c.riskScore >= 56 || c.totalChargebacks > 0,
  ).length;

  return {
    totalOrders: data.orders.length,
    totalSales,
    predictedReturns,
    actualReturns,
    returnRate,
    returnAdjustedRevenue,
    refundsIssued,
    fraudExposure,
    returnShippingCost,
    restockingCost,
    recoveredResaleValue,
    productsAboveThreshold,
    customersFlagged,
    netRetainedRevenue: netRetained,
    grossMargin,
    returnAdjustedMargin,
  };
}

/* -------------------------------------------------------------------------- */
/* Revenue waterfall                                                          */
/* -------------------------------------------------------------------------- */

export interface WaterfallStep {
  label: string;
  value: number; // signed delta
  cumulative: number;
  kind: "start" | "add" | "subtract" | "total";
}

export function buildRevenueWaterfall(m: PortfolioMetrics): WaterfallStep[] {
  const steps: { label: string; value: number; kind: WaterfallStep["kind"] }[] = [
    { label: "Gross sales", value: m.totalSales, kind: "start" },
    { label: "Refunds", value: -m.refundsIssued, kind: "subtract" },
    { label: "Return shipping", value: -m.returnShippingCost, kind: "subtract" },
    { label: "Restocking labor", value: -m.restockingCost, kind: "subtract" },
    { label: "Fraud / abuse loss", value: -m.fraudExposure, kind: "subtract" },
    { label: "Resale recovery", value: m.recoveredResaleValue, kind: "add" },
  ];
  let cumulative = 0;
  const out: WaterfallStep[] = steps.map((s) => {
    cumulative = round(cumulative + s.value);
    return { ...s, cumulative };
  });
  out.push({
    label: "Net retained revenue",
    value: cumulative,
    cumulative,
    kind: "total",
  });
  return out;
}

/* -------------------------------------------------------------------------- */
/* Category profitability                                                     */
/* -------------------------------------------------------------------------- */

export interface CategoryProfitability {
  category: string;
  grossMargin: number; // fraction
  returnAdjustedMargin: number; // fraction
  fraudAdjustedMargin: number; // fraction
  resaleRecoveryImpact: number; // currency
  returnRate: number; // fraction
  sales: number;
}

export function buildCategoryProfitability(data: ReturnIQDataset): CategoryProfitability[] {
  const byCategory = new Map<string, Product[]>();
  for (const p of data.products) {
    const arr = byCategory.get(p.category) ?? [];
    arr.push(p);
    byCategory.set(p.category, arr);
  }

  const linesByProduct = groupBy(data.orderLines, (l) => l.productId);
  const returnsByProduct = groupBy(data.returnRequests, (r) => r.productId);
  const recoveriesByProduct = groupBy(data.inventoryRecoveries, (r) => r.productId);

  const rows: CategoryProfitability[] = [];
  for (const [category, products] of byCategory) {
    let sales = 0;
    let cogs = 0;
    let units = 0;
    let returns = 0;
    let returnCost = 0;
    let fraudLoss = 0;
    let recovery = 0;

    for (const p of products) {
      const lines = linesByProduct.get(p.id) ?? [];
      for (const l of lines) {
        sales += l.unitPrice * l.quantity - l.discountAmount;
        cogs += l.unitCost * l.quantity;
        units += l.quantity;
      }
      const rets = returnsByProduct.get(p.id) ?? [];
      returns += rets.length;
      for (const r of rets) {
        returnCost += r.requestedRefundAmount + r.returnShippingCost + r.restockingCost;
        if (r.fraudRiskScore >= 56) fraudLoss += r.requestedRefundAmount * (r.fraudRiskScore / 100);
      }
      const recs = recoveriesByProduct.get(p.id) ?? [];
      recovery += recs.reduce((a, x) => a + (x.actualRecoveryValue ?? x.expectedRecoveryValue), 0);
    }

    const grossProfit = sales - cogs;
    rows.push({
      category,
      grossMargin: safeDivide(grossProfit, sales, 0),
      returnAdjustedMargin: safeDivide(grossProfit - (returnCost - recovery), sales, 0),
      fraudAdjustedMargin: calculateFraudAdjustedMargin({
        grossProfit,
        expectedFraudLoss: fraudLoss,
        grossSales: sales,
      }).value,
      resaleRecoveryImpact: round(recovery),
      returnRate: safeDivide(returns, Math.max(1, units), 0),
      sales: round(sales),
    });
  }
  return rows.sort((a, b) => b.sales - a.sales);
}

/* -------------------------------------------------------------------------- */
/* Product return heatmap                                                     */
/* -------------------------------------------------------------------------- */

export interface HeatmapCell {
  category: string; // reason category
  count: number;
  intensity: number; // 0..1
}
export interface HeatmapRow {
  productId: string;
  product: string;
  total: number;
  cells: HeatmapCell[];
}

export const HEATMAP_REASON_COLUMNS = [
  "sizing",
  "color",
  "damage",
  "quality",
  "not_as_described",
  "changed_mind",
  "wardrobing",
] as const;

export function buildReturnHeatmap(data: ReturnIQDataset, topN = 10): HeatmapRow[] {
  const returnsByProduct = groupBy(data.returnRequests, (r) => r.productId);
  const rows: HeatmapRow[] = [];

  for (const p of data.products) {
    const rets = returnsByProduct.get(p.id) ?? [];
    if (rets.length === 0) continue;
    const cells: HeatmapCell[] = HEATMAP_REASON_COLUMNS.map((col) => {
      const count = rets.filter((r) => r.reasonCategory === col).length;
      return { category: col, count, intensity: 0 };
    });
    const max = Math.max(1, ...cells.map((c) => c.count));
    cells.forEach((c) => (c.intensity = c.count / max));
    rows.push({ productId: p.id, product: p.name, total: rets.length, cells });
  }
  return rows.sort((a, b) => b.total - a.total).slice(0, topN);
}

/* -------------------------------------------------------------------------- */
/* Fraud risk queue                                                           */
/* -------------------------------------------------------------------------- */

export interface FraudQueueItem {
  returnId: string;
  returnNumber: string;
  customerName: string;
  productName: string;
  orderValue: number;
  reason: string;
  riskScore: number;
  riskLevel: RiskLevel;
  signalSummary: string;
  recommendedAction: string;
}

export function buildFraudQueue(data: ReturnIQDataset, limit = 8): FraudQueueItem[] {
  return [...data.returnRequests]
    .sort((a, b) => b.fraudRiskScore - a.fraudRiskScore)
    .slice(0, limit)
    .map((r) => {
      const customer = data.customers.find((c) => c.id === r.customerId);
      const product = data.products.find((p) => p.id === r.productId);
      const level = riskLevelFromScore(r.fraudRiskScore);
      return {
        returnId: r.id,
        returnNumber: r.returnNumber,
        customerName: customer?.name ?? "Unknown",
        productName: product?.name ?? "Unknown",
        orderValue: r.requestedRefundAmount,
        reason: humanize(r.reason),
        riskScore: r.fraudRiskScore,
        riskLevel: level,
        signalSummary: fraudSignalSummary(r, customer),
        recommendedAction: refundActionLabel(r),
      };
    });
}

function fraudSignalSummary(r: ReturnRequest, customer?: Customer): string {
  const signals: string[] = [];
  if (r.reasonCategory === "empty_box") signals.push("empty-box claim");
  if (r.reasonCategory === "not_received") signals.push("not-received claim");
  if (r.reasonCategory === "wardrobing") signals.push("possible wardrobing");
  if (customer && customer.returnRate > 0.4) signals.push("high personal return rate");
  if (customer && customer.totalChargebacks > 0) signals.push("chargeback history");
  if (r.returnWindowStatus === "near_deadline") signals.push("timed near deadline");
  return signals.length ? signals.join(", ") : "elevated composite risk signals";
}

function refundActionLabel(r: ReturnRequest): string {
  switch (r.recommendedDecision) {
    case "manual_review":
      return "Manual review before refund";
    case "refund_after_inspection":
      return "Hold for inspection";
    case "refund_after_carrier_scan":
      return "Refund after carrier scan";
    case "instant_refund":
      return "Instant refund eligible";
    default:
      return "Review";
  }
}

/* -------------------------------------------------------------------------- */
/* Inventory recovery queue                                                   */
/* -------------------------------------------------------------------------- */

export interface RecoveryQueueItem {
  recoveryId: string;
  productName: string;
  route: InventoryRoute;
  conditionGrade: string;
  expectedRecovery: number;
  status: string;
  ageDays: number;
}

export function buildRecoveryQueue(data: ReturnIQDataset, limit = 8): RecoveryQueueItem[] {
  return [...data.inventoryRecoveries]
    .sort((a, b) => b.expectedRecoveryValue - a.expectedRecoveryValue)
    .slice(0, limit)
    .map((rec) => {
      const product = data.products.find((p) => p.id === rec.productId);
      const inspection = data.inspections.find((i) => i.returnRequestId === rec.returnRequestId);
      return {
        recoveryId: rec.id,
        productName: product?.name ?? "Unknown",
        route: rec.route,
        conditionGrade: inspection ? humanize(inspection.conditionGrade) : "Pending",
        expectedRecovery: rec.expectedRecoveryValue,
        status: humanize(rec.status),
        ageDays: rec.timeToRecoveryDays,
      };
    });
}

/* -------------------------------------------------------------------------- */
/* Product-level loss ranking (for product insights preview)                  */
/* -------------------------------------------------------------------------- */

export interface ProductLossRow {
  productId: string;
  name: string;
  category: string;
  returnRate: number;
  returnCount: number;
  estimatedLoss: number;
  grossMargin: number;
}

export function buildProductLossRanking(data: ReturnIQDataset): ProductLossRow[] {
  const returnsByProduct = groupBy(data.returnRequests, (r) => r.productId);
  return data.products
    .map((p) => {
      const rets = returnsByProduct.get(p.id) ?? [];
      const recovery = data.inventoryRecoveries
        .filter((r) => r.productId === p.id)
        .reduce((a, r) => a + (r.actualRecoveryValue ?? r.expectedRecoveryValue), 0);
      const estimatedLoss = round(
        rets.reduce(
          (a, r) => a + r.requestedRefundAmount + r.returnShippingCost + r.restockingCost,
          0,
        ) - recovery,
      );
      return {
        productId: p.id,
        name: p.name,
        category: p.category,
        returnRate: p.historicalReturnRate,
        returnCount: rets.length,
        estimatedLoss,
        grossMargin: p.grossMargin,
      };
    })
    .sort((a, b) => b.estimatedLoss - a.estimatedLoss);
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function groupBy<T, K>(items: T[], key: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const arr = map.get(k) ?? [];
    arr.push(item);
    map.set(k, arr);
  }
  return map;
}
