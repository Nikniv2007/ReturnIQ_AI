/**
 * The 15 AI use-case actions. Each assembles DETERMINISTIC ground truth from the
 * engine and hands it to the provider (live or mock) to explain. The engine owns
 * every number; the AI only frames it.
 *
 * `buildContextForTask` is pure and client-safe (used to build the payload a page
 * POSTs to /api/ai). `runAction` builds context then runs the provider (used
 * server-side). The dashboard command briefing stays synchronous + deterministic.
 */

import type { ReturnIQDataset, RiskLevel } from "@/lib/types";
import type { AITask } from "@/lib/ai/schemas";
import { DISCLAIMERS, briefingSchema, type BriefingPayload } from "@/lib/ai/schemas";
import { runAITask, type AITaskResult } from "@/lib/ai/provider";
import { mockBriefing, MOCK_UNAVAILABLE_NOTICE } from "@/lib/ai/mockProvider";
import {
  computePortfolioMetrics,
  buildProductLossRanking,
  buildFraudQueue,
  buildRecoveryQueue,
} from "@/lib/finance/portfolio";
import { summarizeCustomerBase } from "@/lib/finance/customerProfitability";
import { formatCurrency, formatCompactCurrency, formatPercent, humanize } from "@/lib/utils/formatters";

type Ctx = Record<string, unknown>;

/** Portfolio-derived contexts (self-sufficient from the dataset). */
function portfolioBriefingContext(data: ReturnIQDataset): Ctx {
  const m = computePortfolioMetrics(data);
  const losses = buildProductLossRanking(data);
  const retention = m.totalSales > 0 ? m.netRetainedRevenue / m.totalSales : 0;
  return {
    title: "Return Command Briefing",
    riskLevel: (retention < 0.6 ? "high" : retention < 0.75 ? "medium" : "low") as RiskLevel,
    summary: `Net retained revenue is ${formatCurrency(m.netRetainedRevenue)} of ${formatCurrency(
      m.totalSales,
    )} gross (${formatPercent(retention)} retained). The top return-loss SKU is ${losses[0]?.name ?? "—"}.`,
    topRisks: [
      `Return-loss concentration in ${losses[0]?.name ?? "top SKUs"}`,
      `${m.customersFlagged} customers flagged for pre-refund review`,
      `Estimated ${formatCurrency(m.fraudExposure)} fraud/abuse exposure`,
    ],
    decisions: [
      "Fix the top 3 return-loss product pages",
      "Gate instant refunds for flagged customers",
      "Clear the open-box recovery backlog within SLA",
    ],
  };
}

function cfoReportContext(data: ReturnIQDataset): Ctx {
  const m = computePortfolioMetrics(data);
  return {
    title: "Weekly CFO Return-Loss Report",
    riskLevel: "medium" as RiskLevel,
    summary: `Gross ${formatCurrency(m.totalSales)} → net retained ${formatCurrency(
      m.netRetainedRevenue,
    )}. Refunds ${formatCurrency(m.refundsIssued)} are the largest single leak; resale recovery ${formatCurrency(
      m.recoveredResaleValue,
    )} partly offsets it.`,
    topRisks: ["Refund leakage", "Return-handling cost", "Fraud/abuse exposure"],
    decisions: ["Prioritize top return-loss SKUs", "Gate high-risk instant refunds", "Accelerate recovery within SLA"],
  };
}

function customerProfitabilityContext(data: ReturnIQDataset): Ctx {
  const m = computePortfolioMetrics(data);
  const s = summarizeCustomerBase(data.customers, { averageMargin: m.grossMargin });
  return {
    riskLevel: (s.negativeContributionCount > s.summaries.length * 0.3 ? "high" : "medium") as RiskLevel,
    confidence: 0.68,
    summary: `Total return-adjusted contribution is ${formatCurrency(s.totalContribution)} across ${
      data.customers.length
    } customers. ${s.buckets.champion.length} champions drive outsized value; ${s.negativeContributionCount} accounts are net-negative after returns, support, and chargebacks.`,
    drivers: [
      `${s.buckets.champion.length} champion customers`,
      `${s.buckets.drain.length} margin-drain customers`,
      `${s.flaggedCount} flagged for review`,
    ],
    actions: [
      "Offer instant refunds and premium service to champions",
      "Apply exchange-first and inspection-first workflows to margin-drain accounts",
    ],
    risksIfIgnored: ["Subsidizing unprofitable accounts", "Rising refund-abuse exposure"],
  };
}

function warehouseQueueContext(data: ReturnIQDataset): Ctx {
  const sla = data.company.warehouseSLADays;
  const aging = data.inventoryRecoveries.filter((r) => r.timeToRecoveryDays > sla);
  const atRisk = aging.reduce((a, r) => a + r.expectedRecoveryValue, 0);
  const queue = buildRecoveryQueue(data, 5);
  return {
    riskLevel: (aging.length > 5 ? "high" : "medium") as RiskLevel,
    confidence: 0.7,
    summary: `${data.inventoryRecoveries.length} items in the reverse-logistics queue; ${aging.length} exceed the ${sla}-day SLA, putting ~${formatCurrency(
      atRisk,
    )} of recovery value at risk from delay.`,
    drivers: queue.map((q) => `${q.productName}: ${humanize(q.route)} · ${formatCompactCurrency(q.expectedRecovery)}`),
    actions: ["Escalate high-value aging items for immediate inspection", "Batch-route clearly-graded items to clear the queue"],
    risksIfIgnored: ["Recovery value decays with time in queue", "SLA breaches compound warehouse backlog"],
  };
}

/**
 * Build deterministic ground-truth context for a task. Entity-specific tasks
 * accept a `selection` the page already computed from the engine.
 */
export function buildContextForTask(task: AITask, data: ReturnIQDataset, selection: Ctx = {}): Ctx {
  switch (task) {
    case "return_command_briefing":
    case "executive_report_summary":
      return { ...portfolioBriefingContext(data), ...selection };
    case "weekly_cfo_return_report":
      return { ...cfoReportContext(data), ...selection };
    case "customer_profitability_summary":
      return { ...customerProfitabilityContext(data), ...selection };
    case "warehouse_queue_summary":
      return { ...warehouseQueueContext(data), ...selection };
    // Entity-specific: the page passes its deterministic result via `selection`.
    default:
      return { ...selection };
  }
}

/** Server-runnable: build context then run the provider (live or mock). */
export async function runAction(task: AITask, data: ReturnIQDataset, selection: Ctx = {}): Promise<AITaskResult> {
  return runAITask(task, buildContextForTask(task, data, selection));
}

/* -------------------------------------------------------------------------- */
/* Dashboard command briefing (synchronous, deterministic)                    */
/* -------------------------------------------------------------------------- */

export interface BriefingResult {
  payload: BriefingPayload;
  usedFallback: boolean;
  notice?: string;
}

export function getCommandBriefing(data: ReturnIQDataset): BriefingResult {
  const usingRealAi =
    (process.env.AI_PROVIDER ?? "").toLowerCase() !== "mock" &&
    (!!process.env.ANTHROPIC_API_KEY || !!process.env.OPENAI_API_KEY);
  return {
    payload: briefingSchema.parse(mockBriefing(data)),
    usedFallback: !usingRealAi,
    notice: usingRealAi ? undefined : MOCK_UNAVAILABLE_NOTICE,
  };
}

void DISCLAIMERS;
