import { describe, it, expect } from "vitest";
import { simulatePolicy, rankPolicyScenarios, type PolicyBaseline } from "@/lib/finance/policySimulator";

const baseline: PolicyBaseline = {
  annualRevenue: 1_000_000,
  averageMargin: 0.45,
  annualReturnCost: 120_000,
  baselineReturnRate: 0.25,
};

describe("policy simulator", () => {
  it("restocking fee suppresses returns relative to no fee, and adds fee revenue", () => {
    const common = {
      returnWindowDays: 30,
      freeReturns: true,
      exchangeFirst: false,
      categoryExclusions: [],
    };
    const withFee = simulatePolicy(baseline, { ...common, restockingFeePercent: 0.15 });
    const noFee = simulatePolicy(baseline, { ...common, restockingFeePercent: 0 });
    // The fee lowers the return-rate impact relative to the same policy without it.
    expect(withFee.returnRateImpact).toBeLessThan(noFee.returnRateImpact);
    expect(withFee.restockingFeeRevenue).toBeGreaterThan(0);
    expect(noFee.restockingFeeRevenue).toBe(0);
  });

  it("free returns increase both conversion and return rate", () => {
    const free = simulatePolicy(baseline, {
      returnWindowDays: 30,
      freeReturns: true,
      exchangeFirst: false,
      restockingFeePercent: 0,
      categoryExclusions: [],
    });
    expect(free.conversionImpact).toBeGreaterThan(0);
    expect(free.returnRateImpact).toBeGreaterThan(0);
  });

  it("exchange-first lowers net return impact vs plain free returns", () => {
    const levers = {
      returnWindowDays: 30,
      freeReturns: true,
      restockingFeePercent: 0,
      categoryExclusions: [],
    };
    const withExchange = simulatePolicy(baseline, { ...levers, exchangeFirst: true });
    const without = simulatePolicy(baseline, { ...levers, exchangeFirst: false });
    expect(withExchange.returnRateImpact).toBeLessThan(without.returnRateImpact);
  });

  it("ranks scenarios by net profit impact descending", () => {
    const ranked = rankPolicyScenarios(baseline, [
      { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: [] },
      { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0.15, categoryExclusions: [] },
    ]);
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].netProfitImpact).toBeGreaterThanOrEqual(ranked[i].netProfitImpact);
    }
  });
});
