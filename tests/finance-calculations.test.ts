import { describe, it, expect } from "vitest";
import {
  calculateGrossMargin,
  calculateExpectedReturnCost,
  calculateReturnAdjustedMargin,
  calculateNetRetainedRevenue,
  calculateOpenBoxRecovery,
  calculateRefurbishRecovery,
  calculateLiquidationRecovery,
  calculateCustomerContribution,
  calculateReturnRate,
  calculateChargebackExposure,
  calculateCustomerProfitabilityScore,
} from "@/lib/finance/calculations";
import { summarizeCustomerProfitability } from "@/lib/finance/customerProfitability";
import type { Customer } from "@/lib/types";

describe("gross margin", () => {
  it("computes (price - cost) / price", () => {
    expect(calculateGrossMargin(100, 40).value).toBeCloseTo(0.6, 4);
  });
  it("guards divide-by-zero", () => {
    expect(calculateGrossMargin(0, 40).value).toBe(0);
  });
});

describe("expected return cost", () => {
  it("applies return probability to net per-return loss", () => {
    const r = calculateExpectedReturnCost({
      returnProbability: 0.5,
      expectedRefundAmount: 100,
      returnShippingCost: 10,
      restockingCost: 5,
      expectedRecoveryValue: 15,
    });
    // 0.5 * (100 + 10 + 5 - 15) = 50
    expect(r.value).toBeCloseTo(50, 4);
  });
  it("clamps probability to [0,1]", () => {
    const r = calculateExpectedReturnCost({
      returnProbability: 5,
      expectedRefundAmount: 100,
      returnShippingCost: 0,
      restockingCost: 0,
      expectedRecoveryValue: 0,
    });
    expect(r.value).toBeCloseTo(100, 4);
  });
});

describe("return-adjusted margin", () => {
  it("nets expected return cost from gross profit", () => {
    const r = calculateReturnAdjustedMargin({
      grossProfit: 60,
      expectedReturnCost: 20,
      sellingPrice: 100,
    });
    expect(r.value).toBeCloseTo(0.4, 4);
  });
});

describe("net retained revenue", () => {
  it("adds recovery and subtracts all leakage", () => {
    const r = calculateNetRetainedRevenue({
      grossSales: 1000,
      refundsIssued: 100,
      returnShippingCosts: 20,
      restockingCosts: 10,
      fraudLosses: 30,
      recoveredResaleValue: 40,
    });
    // 1000 - 100 - 20 - 10 - 30 + 40 = 880
    expect(r.value).toBeCloseTo(880, 4);
  });
});

describe("recovery routes", () => {
  it("open-box nets discount and handling", () => {
    const r = calculateOpenBoxRecovery({
      originalSalePrice: 100,
      openBoxDiscountPercent: 0.2,
      handlingCost: 5,
    });
    expect(r.value).toBeCloseTo(75, 4); // 100*0.8 - 5
  });
  it("refurbish subtracts refurbish + handling", () => {
    const r = calculateRefurbishRecovery({
      originalSalePrice: 100,
      resaleDiscountPercent: 0.3,
      refurbishCost: 15,
      handlingCost: 5,
    });
    expect(r.value).toBeCloseTo(50, 4); // 70 - 15 - 5
  });
  it("liquidation is cost * percent", () => {
    expect(calculateLiquidationRecovery({ costOfGoods: 40, liquidationValuePercent: 0.3 }).value).toBeCloseTo(12, 4);
  });
  it("recovery never goes negative", () => {
    const r = calculateOpenBoxRecovery({ originalSalePrice: 10, openBoxDiscountPercent: 0.9, handlingCost: 5 });
    expect(r.value).toBeGreaterThanOrEqual(0);
  });
});

describe("customer contribution", () => {
  it("nets all customer-level costs", () => {
    const r = calculateCustomerContribution({
      totalRevenue: 1000,
      costOfGoods: 500,
      refunds: 100,
      returnShippingCosts: 20,
      supportCosts: 30,
      chargebackLosses: 50,
    });
    expect(r.value).toBeCloseTo(300, 4);
  });
});

describe("rates & exposure", () => {
  it("return rate guards zero orders", () => {
    expect(calculateReturnRate(5, 0).value).toBe(0);
  });
  it("chargeback exposure scales by loss probability", () => {
    expect(calculateChargebackExposure({ amount: 200, lossProbability: 0.25 }).value).toBeCloseTo(50, 4);
  });
});

describe("customer profitability", () => {
  it("profitability score stays within [0,100] and penalizes returns/chargebacks", () => {
    const clean = calculateCustomerProfitabilityScore({
      contribution: 500,
      totalRevenue: 1000,
      returnRate: 0.05,
      chargebackCount: 0,
    }).value;
    const risky = calculateCustomerProfitabilityScore({
      contribution: 500,
      totalRevenue: 1000,
      returnRate: 0.6,
      chargebackCount: 2,
    }).value;
    expect(clean).toBeGreaterThanOrEqual(0);
    expect(clean).toBeLessThanOrEqual(100);
    expect(risky).toBeLessThan(clean);
  });

  it("summarizes a customer into a quadrant with a headline", () => {
    const customer: Customer = {
      id: "c1",
      companyId: "co",
      name: "Test",
      email: "t@example.com",
      segment: "serial_returner",
      accountAgeDays: 200,
      totalOrders: 10,
      totalRevenue: 2000,
      totalReturns: 7,
      totalRefunds: 1200,
      totalChargebacks: 1,
      supportTicketCount: 4,
      averageOrderValue: 200,
      returnRate: 0.7,
      customerLifetimeValue: 2600,
      loyaltyTier: "bronze",
      riskScore: 82,
      profitabilityScore: 20,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const s = summarizeCustomerProfitability(customer, { averageMargin: 0.45 });
    expect(["champion", "growth", "watch", "drain"]).toContain(s.quadrant);
    expect(s.quadrant).toBe("drain"); // high risk + low profit
    expect(s.flaggedForReview).toBe(true);
    expect(s.headline.length).toBeGreaterThan(0);
  });
});
