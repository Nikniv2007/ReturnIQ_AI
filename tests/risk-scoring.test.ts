import { describe, it, expect } from "vitest";
import {
  riskLevelFromScore,
  scoreReturnRisk,
  scoreFraudRisk,
  scoreRefundDecision,
  scoreInventoryRoutingRisk,
  scoreProductPageIssue,
} from "@/lib/finance/riskScoring";

describe("risk banding", () => {
  it("bands 0-30 low, 31-55 medium, 56-75 high, 76-100 critical", () => {
    expect(riskLevelFromScore(0)).toBe("low");
    expect(riskLevelFromScore(30)).toBe("low");
    expect(riskLevelFromScore(31)).toBe("medium");
    expect(riskLevelFromScore(55)).toBe("medium");
    expect(riskLevelFromScore(56)).toBe("high");
    expect(riskLevelFromScore(75)).toBe("high");
    expect(riskLevelFromScore(76)).toBe("critical");
    expect(riskLevelFromScore(100)).toBe("critical");
  });
});

describe("return risk", () => {
  it("scores within [0,100] and exposes drivers", () => {
    const r = scoreReturnRisk({
      categoryReturnRate: 0.4,
      customerReturnRate: 0.5,
      productPageQualityScore: 50,
      sizeComplexity: "high",
      discountDepth: 0.3,
      deliveryDelayDays: 3,
      averageReviewRating: 2,
      variantReturnRate: 0.3,
      firstTimeCustomer: true,
      orderValue: 300,
      seasonalEventTiming: true,
      supportTicketCount: 2,
    });
    expect(r.score).toBeGreaterThan(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.topDrivers.length).toBeGreaterThan(0);
    expect(r.recommendedAction).toBeTruthy();
  });

  it("low-signal order yields low risk", () => {
    const r = scoreReturnRisk({
      categoryReturnRate: 0.05,
      customerReturnRate: 0.02,
      productPageQualityScore: 90,
      sizeComplexity: "none",
      discountDepth: 0,
      deliveryDelayDays: 0,
      averageReviewRating: 5,
      variantReturnRate: 0.02,
      firstTimeCustomer: false,
      orderValue: 40,
      seasonalEventTiming: false,
      supportTicketCount: 0,
    });
    expect(r.riskLevel).toBe("low");
  });
});

describe("fraud risk", () => {
  it("empty-box + chargeback history + serial returns => elevated", () => {
    const r = scoreFraudRisk({
      serialReturnBehavior: true,
      refundAmount: 400,
      emptyBoxClaim: true,
      itemNotReceivedClaim: false,
      wardrobingPattern: false,
      returnTimingNearDeadline: true,
      refundBeforeInspectionRequested: true,
      chargebackHistoryCount: 2,
      multipleAccountSimilarity: false,
      returnToPurchaseRatio: 0.6,
      repeatDamagedItemClaims: 0,
      deliveryProofMismatch: false,
    });
    expect(r.score).toBeGreaterThanOrEqual(56);
    expect(["high", "critical"]).toContain(r.riskLevel);
    // language discipline: no accusation
    expect(r.explanation.toLowerCase()).toContain("not a final fraud determination");
  });

  it("clean return => low", () => {
    const r = scoreFraudRisk({
      serialReturnBehavior: false,
      refundAmount: 50,
      emptyBoxClaim: false,
      itemNotReceivedClaim: false,
      wardrobingPattern: false,
      returnTimingNearDeadline: false,
      refundBeforeInspectionRequested: false,
      chargebackHistoryCount: 0,
      multipleAccountSimilarity: false,
      returnToPurchaseRatio: 0.05,
      repeatDamagedItemClaims: 0,
      deliveryProofMismatch: false,
    });
    expect(r.riskLevel).toBe("low");
  });
});

describe("refund decision", () => {
  it("high fraud routes to manual review", () => {
    const r = scoreRefundDecision({
      fraudScore: 90,
      customerLifetimeValue: 100,
      productResaleValuePercent: 0.3,
      returnReasonCredibility: 20,
      deliveryProofAvailable: false,
      policyEligible: false,
      chargebackRisk: 80,
      productSubstitutionRisk: 50,
      inspectionRequired: true,
      orderValue: 400,
      instantRefundThreshold: 120,
    });
    expect(r.decision).toBe("manual_review");
  });

  it("clean low-value order qualifies for instant refund", () => {
    const r = scoreRefundDecision({
      fraudScore: 5,
      customerLifetimeValue: 2000,
      productResaleValuePercent: 0.8,
      returnReasonCredibility: 95,
      deliveryProofAvailable: true,
      policyEligible: true,
      chargebackRisk: 5,
      productSubstitutionRisk: 5,
      inspectionRequired: false,
      orderValue: 60,
      instantRefundThreshold: 120,
    });
    expect(r.decision).toBe("instant_refund");
  });
});

describe("inventory routing risk & product page", () => {
  it("unsellable condition => critical", () => {
    const r = scoreInventoryRoutingRisk({
      conditionGrade: "unsellable",
      packagingDamaged: true,
      missingAccessories: true,
      functional: false,
      demandForecast: 10,
      resaleValuePercent: 0.1,
      refurbishmentCost: 100,
      timeSensitive: true,
      storageCostPerDay: 1,
      liquidationValuePercent: 0.1,
    });
    expect(r.riskLevel).toBe("critical");
  });

  it("product page issue returns action + drivers", () => {
    const r = scoreProductPageIssue({
      returnReasonClusterFrequency: 0.6,
      reviewSentimentNegativeRate: 0.5,
      sizingComplaintRate: 0.4,
      colorMismatchRate: 0.1,
      descriptionMismatchRate: 0.2,
      qualityComplaintRate: 0.1,
      imageAccuracyScore: 50,
      missingDimensions: true,
      missingCompatibility: false,
      weakSizeGuide: true,
    });
    expect(r.score).toBeGreaterThan(0);
    expect(r.recommendedAction).toBeTruthy();
  });
});
