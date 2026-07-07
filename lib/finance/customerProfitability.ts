/**
 * Customer profitability engine. Computes true, return-adjusted contribution
 * per customer and buckets them into a profitability/risk matrix.
 */

import type { Customer, RiskLevel } from "@/lib/types";
import {
  calculateCustomerContribution,
  calculateCustomerProfitabilityScore,
} from "@/lib/finance/calculations";
import { riskLevelFromScore } from "@/lib/finance/riskScoring";
import { safeDivide, round, nonNegative } from "@/lib/utils/validators";

export type ProfitabilityQuadrant =
  | "champion" // high profit, low risk
  | "growth" // high profit, higher risk
  | "watch" // low profit, low risk
  | "drain"; // low profit, high risk

export interface CustomerProfitabilitySummary {
  customerId: string;
  name: string;
  contribution: number;
  contributionMargin: number; // fraction
  profitabilityScore: number; // 0..100
  riskLevel: RiskLevel;
  quadrant: ProfitabilityQuadrant;
  flaggedForReview: boolean;
  headline: string;
}

/** Estimate per-customer cost inputs from summary fields. */
export function summarizeCustomerProfitability(
  customer: Customer,
  opts: { supportCostPerTicket?: number; averageMargin?: number } = {},
): CustomerProfitabilitySummary {
  const supportCostPerTicket = opts.supportCostPerTicket ?? 6;
  const averageMargin = opts.averageMargin ?? 0.45;

  const costOfGoods = customer.totalRevenue * (1 - averageMargin);
  const returnShippingCosts = customer.totalReturns * 9; // modeled per-return handling
  const supportCosts = customer.supportTicketCount * supportCostPerTicket;
  const chargebackLosses = customer.totalChargebacks * customer.averageOrderValue;

  const contribution = calculateCustomerContribution({
    totalRevenue: customer.totalRevenue,
    costOfGoods,
    refunds: customer.totalRefunds,
    returnShippingCosts,
    supportCosts,
    chargebackLosses,
  }).value;

  const contributionMargin = safeDivide(contribution, customer.totalRevenue, 0);

  const profitabilityScore = calculateCustomerProfitabilityScore({
    contribution,
    totalRevenue: customer.totalRevenue,
    returnRate: customer.returnRate,
    chargebackCount: customer.totalChargebacks,
  }).value;

  const riskLevel = riskLevelFromScore(customer.riskScore);
  const highProfit = profitabilityScore >= 55;
  const lowRisk = customer.riskScore <= 45;

  let quadrant: ProfitabilityQuadrant;
  if (highProfit && lowRisk) quadrant = "champion";
  else if (highProfit && !lowRisk) quadrant = "growth";
  else if (!highProfit && lowRisk) quadrant = "watch";
  else quadrant = "drain";

  const flaggedForReview =
    customer.riskScore >= 56 ||
    customer.totalChargebacks > 0 ||
    (customer.returnRate > 0.4 && customer.totalRevenue > 300);

  const headline = buildHeadline(quadrant, contribution, customer);

  return {
    customerId: customer.id,
    name: customer.name,
    contribution: round(contribution),
    contributionMargin: round(contributionMargin, 4),
    profitabilityScore: round(profitabilityScore, 1),
    riskLevel,
    quadrant,
    flaggedForReview,
    headline,
  };
}

function buildHeadline(
  quadrant: ProfitabilityQuadrant,
  contribution: number,
  customer: Customer,
): string {
  switch (quadrant) {
    case "champion":
      return "High-value, low-friction customer — protect with premium service and instant refunds.";
    case "growth":
      return "Profitable but elevated return/chargeback signals — grow while monitoring refund behavior.";
    case "watch":
      return contribution < 0
        ? "Currently unprofitable but low risk — likely thin margins or heavy discounting."
        : "Low contribution, low risk — upsell opportunity.";
    case "drain":
      return "Low contribution with elevated risk — manual review recommended before instant refunds.";
  }
}

/** Roll up an entire customer base into matrix buckets + totals. */
export function summarizeCustomerBase(
  customers: Customer[],
  opts: { supportCostPerTicket?: number; averageMargin?: number } = {},
) {
  const summaries = customers.map((c) => summarizeCustomerProfitability(c, opts));
  const buckets: Record<ProfitabilityQuadrant, CustomerProfitabilitySummary[]> = {
    champion: [],
    growth: [],
    watch: [],
    drain: [],
  };
  let totalContribution = 0;
  let flaggedCount = 0;
  for (const s of summaries) {
    buckets[s.quadrant].push(s);
    totalContribution += s.contribution;
    if (s.flaggedForReview) flaggedCount += 1;
  }
  return {
    summaries: summaries.sort((a, b) => b.contribution - a.contribution),
    buckets,
    totalContribution: round(totalContribution),
    flaggedCount,
    negativeContributionCount: summaries.filter((s) => s.contribution < 0).length,
    positiveContribution: round(
      nonNegative(summaries.filter((s) => s.contribution > 0).reduce((a, s) => a + s.contribution, 0)),
    ),
  };
}
