/**
 * ReturnIQ AI — Deterministic financial calculation engine.
 *
 * This module owns ALL financial math. It never calls AI. Every function is
 * pure, typed, guards against divide-by-zero, and returns raw values (and a
 * labeled `CalcResult` where a display string is useful).
 *
 * Formula conventions:
 *   - margins & rates are fractions in [0,1]
 *   - currency values are absolute in the company's default currency
 */

import type { CalcResult, InventoryRoute } from "@/lib/types";
import {
  safeDivide,
  nonNegative,
  round,
  fraction,
  num,
} from "@/lib/utils/validators";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function currencyResult(label: string, value: number, note?: string): CalcResult {
  return { label, value: round(value), display: formatCurrency(value), unit: "currency", note };
}

function percentResult(label: string, value: number, note?: string): CalcResult {
  return { label, value: round(value, 4), display: formatPercent(value), unit: "percent", note };
}

/* -------------------------------------------------------------------------- */
/* Margin basics                                                              */
/* -------------------------------------------------------------------------- */

/** grossMargin = (sellingPrice - costOfGoods) / sellingPrice */
export function calculateGrossMargin(
  sellingPrice: number,
  costOfGoods: number,
): CalcResult {
  const sp = nonNegative(sellingPrice);
  const value = safeDivide(sp - nonNegative(costOfGoods), sp, 0);
  return percentResult("Gross margin", value);
}

/**
 * expectedReturnCost =
 *   returnProbability * (expectedRefund + returnShipping + restocking - expectedRecovery)
 */
export function calculateExpectedReturnCost(input: {
  returnProbability: number;
  expectedRefundAmount: number;
  returnShippingCost: number;
  restockingCost: number;
  expectedRecoveryValue: number;
}): CalcResult {
  const p = fraction(input.returnProbability);
  const perReturnLoss =
    nonNegative(input.expectedRefundAmount) +
    nonNegative(input.returnShippingCost) +
    nonNegative(input.restockingCost) -
    nonNegative(input.expectedRecoveryValue);
  const value = p * perReturnLoss;
  return currencyResult(
    "Expected return cost",
    value,
    `${formatPercent(p)} return probability`,
  );
}

/**
 * returnAdjustedMargin = (grossProfit - expectedReturnCost) / sellingPrice
 */
export function calculateReturnAdjustedMargin(input: {
  grossProfit: number;
  expectedReturnCost: number;
  sellingPrice: number;
}): CalcResult {
  const value = safeDivide(
    num(input.grossProfit) - num(input.expectedReturnCost),
    nonNegative(input.sellingPrice),
    0,
  );
  return percentResult("Return-adjusted margin", value);
}

export function calculateExpectedRefundLoss(
  refundAmount: number,
  returnProbability: number,
): CalcResult {
  const value = nonNegative(refundAmount) * fraction(returnProbability);
  return currencyResult("Expected refund loss", value);
}

export function calculateExpectedReturnShippingCost(
  returnShippingCost: number,
  returnProbability: number,
): CalcResult {
  const value = nonNegative(returnShippingCost) * fraction(returnProbability);
  return currencyResult("Expected return shipping", value);
}

export function calculateRestockingCost(
  baseRestockingCost: number,
  returnProbability: number,
): CalcResult {
  const value = nonNegative(baseRestockingCost) * fraction(returnProbability);
  return currencyResult("Expected restocking cost", value);
}

/* -------------------------------------------------------------------------- */
/* Recovery routes                                                            */
/* -------------------------------------------------------------------------- */

/** openBoxRecovery = originalSalePrice * (1 - openBoxDiscountPercent) - handlingCost */
export function calculateOpenBoxRecovery(input: {
  originalSalePrice: number;
  openBoxDiscountPercent: number;
  handlingCost: number;
}): CalcResult {
  const value = nonNegative(
    nonNegative(input.originalSalePrice) * (1 - fraction(input.openBoxDiscountPercent)) -
      nonNegative(input.handlingCost),
  );
  return currencyResult("Open-box recovery", value);
}

/**
 * refurbishRecovery =
 *   originalSalePrice * (1 - resaleDiscountPercent) - refurbishCost - handlingCost
 */
export function calculateRefurbishRecovery(input: {
  originalSalePrice: number;
  resaleDiscountPercent: number;
  refurbishCost: number;
  handlingCost: number;
}): CalcResult {
  const value = nonNegative(
    nonNegative(input.originalSalePrice) * (1 - fraction(input.resaleDiscountPercent)) -
      nonNegative(input.refurbishCost) -
      nonNegative(input.handlingCost),
  );
  return currencyResult("Refurbish recovery", value);
}

/** liquidationRecovery = costOfGoods * liquidationValuePercent */
export function calculateLiquidationRecovery(input: {
  costOfGoods: number;
  liquidationValuePercent: number;
}): CalcResult {
  const value = nonNegative(input.costOfGoods) * fraction(input.liquidationValuePercent);
  return currencyResult("Liquidation recovery", value);
}

/** Donation value = tax-deductible basis (cost) * deductionRate, net of handling. */
export function calculateDonationValue(input: {
  costOfGoods: number;
  deductionRate?: number;
  handlingCost?: number;
}): CalcResult {
  const rate = fraction(input.deductionRate ?? 0.3);
  const value = nonNegative(
    nonNegative(input.costOfGoods) * rate - nonNegative(input.handlingCost ?? 0),
  );
  return currencyResult("Donation tax value", value, "Estimated deductible value");
}

/** Disposal is a pure cost (recycling fee + handling). Returned as a positive cost. */
export function calculateDisposalCost(input: {
  disposalFee: number;
  handlingCost?: number;
}): CalcResult {
  const value = nonNegative(input.disposalFee) + nonNegative(input.handlingCost ?? 0);
  return currencyResult("Disposal cost", value, "Net cost, no recovery");
}

export interface RouteRecovery {
  route: InventoryRoute;
  netRecovery: number; // net of processing/handling; disposal is negative
  label: string;
}

/**
 * calculateExpectedRecoveryValue — best expected recovery given feasible routes.
 * Returns the max net recovery across the provided candidate routes.
 */
export function calculateExpectedRecoveryValue(routes: RouteRecovery[]): CalcResult {
  if (!routes.length) return currencyResult("Expected recovery value", 0);
  const best = routes.reduce((a, b) => (b.netRecovery > a.netRecovery ? b : a));
  return currencyResult(
    "Expected recovery value",
    best.netRecovery,
    `Best route: ${best.label}`,
  );
}

/**
 * calculateBestInventoryRoute — pick the highest net-recovery route.
 */
export function calculateBestInventoryRoute(routes: RouteRecovery[]): {
  best: RouteRecovery | null;
  ranked: RouteRecovery[];
} {
  const ranked = [...routes].sort((a, b) => b.netRecovery - a.netRecovery);
  return { best: ranked[0] ?? null, ranked };
}

/* -------------------------------------------------------------------------- */
/* Revenue roll-ups                                                           */
/* -------------------------------------------------------------------------- */

/**
 * netRetainedRevenue =
 *   grossSales - refunds - returnShipping - restocking - fraudLosses + recoveredResale
 */
export function calculateNetRetainedRevenue(input: {
  grossSales: number;
  refundsIssued: number;
  returnShippingCosts: number;
  restockingCosts: number;
  fraudLosses: number;
  recoveredResaleValue: number;
}): CalcResult {
  const value =
    num(input.grossSales) -
    nonNegative(input.refundsIssued) -
    nonNegative(input.returnShippingCosts) -
    nonNegative(input.restockingCosts) -
    nonNegative(input.fraudLosses) +
    nonNegative(input.recoveredResaleValue);
  return currencyResult("Net retained revenue", value);
}

/** returnAdjustedRevenue = grossSales - expectedRefunds - expectedReturnHandling */
export function calculateReturnAdjustedRevenue(input: {
  grossSales: number;
  expectedRefunds: number;
  expectedReturnHandling: number;
}): CalcResult {
  const value =
    num(input.grossSales) -
    nonNegative(input.expectedRefunds) -
    nonNegative(input.expectedReturnHandling);
  return currencyResult("Return-adjusted revenue", value);
}

/** fraudAdjustedMargin = (grossProfit - expectedFraudLoss) / grossSales */
export function calculateFraudAdjustedMargin(input: {
  grossProfit: number;
  expectedFraudLoss: number;
  grossSales: number;
}): CalcResult {
  const value = safeDivide(
    num(input.grossProfit) - nonNegative(input.expectedFraudLoss),
    nonNegative(input.grossSales),
    0,
  );
  return percentResult("Fraud-adjusted margin", value);
}

/**
 * expectedTrueMargin — margin after returns AND fraud exposure.
 * (grossProfit - expectedReturnCost - expectedFraudLoss) / grossSales
 */
export function calculateExpectedTrueMargin(input: {
  grossProfit: number;
  expectedReturnCost: number;
  expectedFraudLoss: number;
  grossSales: number;
}): CalcResult {
  const value = safeDivide(
    num(input.grossProfit) -
      nonNegative(input.expectedReturnCost) -
      nonNegative(input.expectedFraudLoss),
    nonNegative(input.grossSales),
    0,
  );
  return percentResult("Expected true margin", value);
}

/* -------------------------------------------------------------------------- */
/* Customer economics                                                         */
/* -------------------------------------------------------------------------- */

/**
 * customerContribution =
 *   totalRevenue - costOfGoods - refunds - returnShipping - supportCosts - chargebackLosses
 */
export function calculateCustomerContribution(input: {
  totalRevenue: number;
  costOfGoods: number;
  refunds: number;
  returnShippingCosts: number;
  supportCosts: number;
  chargebackLosses: number;
}): CalcResult {
  const value =
    num(input.totalRevenue) -
    nonNegative(input.costOfGoods) -
    nonNegative(input.refunds) -
    nonNegative(input.returnShippingCosts) -
    nonNegative(input.supportCosts) -
    nonNegative(input.chargebackLosses);
  return currencyResult("Customer contribution", value);
}

/**
 * customerProfitabilityScore — 0..100. Contribution margin relative to revenue,
 * penalized for return rate and chargeback exposure. Deterministic, bounded.
 */
export function calculateCustomerProfitabilityScore(input: {
  contribution: number;
  totalRevenue: number;
  returnRate: number; // fraction
  chargebackCount: number;
}): CalcResult {
  const contributionMargin = safeDivide(input.contribution, input.totalRevenue, 0);
  // Base: map contribution margin [-0.2 .. 0.6] onto [0..100]
  const base = ((contributionMargin + 0.2) / 0.8) * 100;
  const returnPenalty = fraction(input.returnRate) * 40; // up to -40
  const chargebackPenalty = Math.min(30, nonNegative(input.chargebackCount) * 15);
  const score = Math.max(0, Math.min(100, base - returnPenalty - chargebackPenalty));
  return { label: "Profitability score", value: round(score, 1), display: `${round(score, 0)}/100`, unit: "number" };
}

/* -------------------------------------------------------------------------- */
/* Rates & product losses                                                     */
/* -------------------------------------------------------------------------- */

/** returnRate = returns / orders */
export function calculateReturnRate(returns: number, orders: number): CalcResult {
  return percentResult("Return rate", safeDivide(returns, orders, 0));
}

/** categoryReturnRate = category returns / category orders */
export function calculateCategoryReturnRate(
  categoryReturns: number,
  categoryOrders: number,
): CalcResult {
  return percentResult("Category return rate", safeDivide(categoryReturns, categoryOrders, 0));
}

/**
 * productReturnLoss — total margin destroyed by returns of a product.
 * unitsReturned * (unitRefund + returnShipping + restocking - recoveryPerUnit)
 */
export function calculateProductReturnLoss(input: {
  unitsReturned: number;
  unitRefund: number;
  returnShippingPerUnit: number;
  restockingPerUnit: number;
  recoveryPerUnit: number;
}): CalcResult {
  const perUnit =
    nonNegative(input.unitRefund) +
    nonNegative(input.returnShippingPerUnit) +
    nonNegative(input.restockingPerUnit) -
    nonNegative(input.recoveryPerUnit);
  const value = nonNegative(input.unitsReturned) * perUnit;
  return currencyResult("Product return loss", value);
}

/* -------------------------------------------------------------------------- */
/* Policy impact                                                              */
/* -------------------------------------------------------------------------- */

/**
 * policyProfitImpact — signed profit delta of a policy change.
 * conversionUpliftRevenue*margin - additionalReturnCost + restockingFeeRevenue
 */
export function calculatePolicyProfitImpact(input: {
  baselineRevenue: number;
  conversionImpact: number; // signed fraction
  averageMargin: number; // fraction
  baselineReturnCost: number;
  returnRateImpact: number; // signed fraction
  restockingFeeRevenue: number;
}): CalcResult {
  const conversionRevenue = num(input.baselineRevenue) * num(input.conversionImpact);
  const conversionProfit = conversionRevenue * fraction(input.averageMargin);
  const additionalReturnCost =
    num(input.baselineReturnCost) * num(input.returnRateImpact);
  const value = conversionProfit - additionalReturnCost + nonNegative(input.restockingFeeRevenue);
  return currencyResult("Policy profit impact", value, "Estimated, signed");
}

/* -------------------------------------------------------------------------- */
/* Chargebacks                                                                */
/* -------------------------------------------------------------------------- */

/**
 * chargebackExposure — expected loss from an open chargeback.
 * amount * lossProbability (+ processor fee if lost).
 */
export function calculateChargebackExposure(input: {
  amount: number;
  lossProbability: number; // fraction
  processorFee?: number;
}): CalcResult {
  const p = fraction(input.lossProbability);
  const value = nonNegative(input.amount) * p + nonNegative(input.processorFee ?? 0) * p;
  return currencyResult("Chargeback exposure", value, `${formatPercent(p)} est. loss probability`);
}
