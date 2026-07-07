/**
 * Return-policy simulator. Deterministic what-if engine that estimates the
 * profit impact of a candidate return policy versus a baseline.
 */

import type { PolicyScenario, CalcResult } from "@/lib/types";
import { calculatePolicyProfitImpact } from "@/lib/finance/calculations";
import { fraction, num, round } from "@/lib/utils/validators";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

export interface PolicyBaseline {
  annualRevenue: number;
  averageMargin: number; // fraction
  annualReturnCost: number;
  baselineReturnRate: number; // fraction
}

export interface PolicyLevers {
  returnWindowDays: number;
  freeReturns: boolean;
  exchangeFirst: boolean;
  restockingFeePercent: number; // fraction
  categoryExclusions: string[];
}

export interface PolicySimulationResult {
  scenarioName: string;
  conversionImpact: number; // signed fraction
  returnRateImpact: number; // signed fraction
  restockingFeeRevenue: number;
  profitImpact: CalcResult;
  netProfitImpact: number;
  summary: string;
}

/**
 * Heuristic response model (deterministic, documented assumptions):
 *  - Free returns lift conversion but raise return rate.
 *  - Restocking fees suppress returns slightly and add fee revenue, small
 *    conversion drag.
 *  - Exchange-first reduces net refunds (modeled as reduced return cost).
 *  - Longer windows modestly lift conversion and returns.
 */
export function simulatePolicy(
  baseline: PolicyBaseline,
  levers: PolicyLevers,
): PolicySimulationResult {
  let conversionImpact = 0;
  let returnRateImpact = 0;

  // Free returns
  if (levers.freeReturns) {
    conversionImpact += 0.04;
    returnRateImpact += 0.06;
  } else {
    conversionImpact -= 0.02;
    returnRateImpact -= 0.03;
  }

  // Window length relative to a 30-day norm
  const windowDelta = (num(levers.returnWindowDays) - 30) / 30;
  conversionImpact += windowDelta * 0.02;
  returnRateImpact += windowDelta * 0.03;

  // Restocking fee suppresses returns, adds fee revenue, slight conversion drag
  const fee = fraction(levers.restockingFeePercent);
  returnRateImpact -= fee * 0.25;
  conversionImpact -= fee * 0.05;

  // Exchange-first reduces net refund cost (approximated via negative return-rate impact)
  if (levers.exchangeFirst) {
    returnRateImpact -= 0.03;
  }

  const restockingFeeRevenue =
    baseline.annualRevenue *
    baseline.baselineReturnRate *
    (1 + returnRateImpact) *
    fee;

  const profitImpact = calculatePolicyProfitImpact({
    baselineRevenue: baseline.annualRevenue,
    conversionImpact,
    averageMargin: baseline.averageMargin,
    baselineReturnCost: baseline.annualReturnCost,
    returnRateImpact,
    restockingFeeRevenue,
  });

  const scenarioName = describePolicy(levers);
  const summary = `${scenarioName}: est. ${formatPercent(conversionImpact, {
    signed: true,
  })} conversion, ${formatPercent(returnRateImpact, {
    signed: true,
  })} return rate, ${formatCurrency(profitImpact.value)} net profit impact.`;

  return {
    scenarioName,
    conversionImpact: round(conversionImpact, 4),
    returnRateImpact: round(returnRateImpact, 4),
    restockingFeeRevenue: round(restockingFeeRevenue),
    profitImpact,
    netProfitImpact: profitImpact.value,
    summary,
  };
}

function describePolicy(levers: PolicyLevers): string {
  const parts: string[] = [`${levers.returnWindowDays}-day window`];
  parts.push(levers.freeReturns ? "free returns" : "paid returns");
  if (levers.exchangeFirst) parts.push("exchange-first");
  if (levers.restockingFeePercent > 0)
    parts.push(`${Math.round(levers.restockingFeePercent * 100)}% restocking fee`);
  if (levers.categoryExclusions.length)
    parts.push(`${levers.categoryExclusions.length} excluded categories`);
  return parts.join(", ");
}

/** Rank multiple scenarios by net profit impact (best first). */
export function rankPolicyScenarios(
  baseline: PolicyBaseline,
  scenarios: PolicyLevers[],
): PolicySimulationResult[] {
  return scenarios
    .map((s) => simulatePolicy(baseline, s))
    .sort((a, b) => b.netProfitImpact - a.netProfitImpact);
}

/** Convert a stored PolicyScenario into levers for simulation. */
export function scenarioToLevers(scenario: PolicyScenario): PolicyLevers {
  return {
    returnWindowDays: scenario.returnWindowDays,
    freeReturns: scenario.freeReturns,
    exchangeFirst: scenario.exchangeFirst,
    restockingFeePercent: scenario.restockingFeePercent,
    categoryExclusions: scenario.categoryExclusions,
  };
}
