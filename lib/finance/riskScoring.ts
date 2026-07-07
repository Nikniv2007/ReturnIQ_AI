/**
 * ReturnIQ AI — Deterministic risk scoring.
 *
 * Every function returns a `RiskScoreResult` { score, riskLevel, topDrivers,
 * recommendedAction, explanation }. Scores are additive, bounded to [0,100],
 * and fully explainable via `topDrivers`.
 *
 * Language discipline: these are RISK INDICATORS, not determinations. We never
 * label a customer a confirmed fraudster. Copy uses "possible", "likely",
 * "manual review recommended", "not a final fraud determination".
 */

import type {
  RiskLevel,
  RiskScoreResult,
  ScoreDriver,
  RefundDecision,
  ConditionGrade,
} from "@/lib/types";
import { clamp, fraction, num } from "@/lib/utils/validators";

/* -------------------------------------------------------------------------- */
/* Risk banding                                                               */
/* -------------------------------------------------------------------------- */

export function riskLevelFromScore(score: number): RiskLevel {
  const s = clamp(score, 0, 100);
  if (s <= 30) return "low";
  if (s <= 55) return "medium";
  if (s <= 75) return "high";
  return "critical";
}

/** Build the top N drivers by absolute weight. */
function topDrivers(drivers: ScoreDriver[], n = 4): ScoreDriver[] {
  return [...drivers]
    .filter((d) => Math.abs(d.weight) >= 0.5)
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
    .slice(0, n);
}

function assemble(
  drivers: ScoreDriver[],
  recommendedAction: string,
  explanation: string,
): RiskScoreResult {
  const raw = drivers.reduce((sum, d) => sum + d.weight, 0);
  const score = clamp(raw, 0, 100);
  return {
    score: Math.round(score),
    riskLevel: riskLevelFromScore(score),
    topDrivers: topDrivers(drivers),
    recommendedAction,
    explanation,
  };
}

/* -------------------------------------------------------------------------- */
/* 1. Return risk                                                             */
/* -------------------------------------------------------------------------- */

export interface ReturnRiskInput {
  categoryReturnRate: number; // fraction
  customerReturnRate: number; // fraction
  productPageQualityScore: number; // 0..100 (higher is better)
  sizeComplexity: "none" | "low" | "medium" | "high";
  discountDepth: number; // fraction of price
  deliveryDelayDays: number;
  averageReviewRating: number; // 1..5
  variantReturnRate: number; // fraction
  firstTimeCustomer: boolean;
  orderValue: number;
  highOrderValueThreshold?: number;
  seasonalEventTiming: boolean;
  supportTicketCount: number;
}

export function scoreReturnRisk(input: ReturnRiskInput): RiskScoreResult {
  const sizeMap = { none: 0, low: 4, medium: 9, high: 16 } as const;
  const drivers: ScoreDriver[] = [
    {
      label: "Category return history",
      weight: fraction(input.categoryReturnRate) * 45,
      detail: `${Math.round(fraction(input.categoryReturnRate) * 100)}% category return rate`,
    },
    {
      label: "Customer return history",
      weight: fraction(input.customerReturnRate) * 30,
      detail: `${Math.round(fraction(input.customerReturnRate) * 100)}% personal return rate`,
    },
    {
      label: "Product-page quality gap",
      weight: ((100 - clamp(input.productPageQualityScore)) / 100) * 12,
      detail: "Lower page quality drives avoidable returns",
    },
    { label: "Size/fit complexity", weight: sizeMap[input.sizeComplexity] },
    {
      label: "Discount depth",
      weight: fraction(input.discountDepth) * 8,
      detail: "Deep discounts correlate with wardrobing",
    },
    {
      label: "Delivery delay",
      weight: Math.min(8, num(input.deliveryDelayDays) * 1.5),
    },
    {
      label: "Review sentiment",
      weight: Math.max(0, (4 - clamp(input.averageReviewRating, 0, 5)) * 4),
    },
    {
      label: "Variant-specific returns",
      weight: fraction(input.variantReturnRate) * 15,
    },
    { label: "First-time customer", weight: input.firstTimeCustomer ? 5 : 0 },
    {
      label: "High order value",
      weight:
        num(input.orderValue) > num(input.highOrderValueThreshold ?? 250) ? 4 : 0,
    },
    { label: "Seasonal / event timing", weight: input.seasonalEventTiming ? 5 : 0 },
    {
      label: "Support ticket history",
      weight: Math.min(6, num(input.supportTicketCount) * 2),
    },
  ];

  const result = assemble(
    drivers,
    "",
    "Estimated likelihood this order results in a return, based on product, customer, and page-quality signals.",
  );

  const action =
    result.riskLevel === "critical" || result.riskLevel === "high"
      ? "High return likelihood — consider exchange-first messaging, sizing guidance, and reserving margin for return handling."
      : result.riskLevel === "medium"
        ? "Moderate return likelihood — monitor and surface fit/size guidance at checkout."
        : "Low return likelihood — standard fulfillment.";

  return { ...result, recommendedAction: action };
}

/* -------------------------------------------------------------------------- */
/* 2. Fraud / abuse risk                                                      */
/* -------------------------------------------------------------------------- */

export interface FraudRiskInput {
  serialReturnBehavior: boolean; // very high personal return rate
  refundAmount: number;
  highValueRefundThreshold?: number;
  emptyBoxClaim: boolean;
  itemNotReceivedClaim: boolean;
  wardrobingPattern: boolean; // used-for-event, near deadline
  returnTimingNearDeadline: boolean;
  refundBeforeInspectionRequested: boolean;
  chargebackHistoryCount: number;
  multipleAccountSimilarity: boolean;
  returnToPurchaseRatio: number; // fraction
  repeatDamagedItemClaims: number;
  deliveryProofMismatch: boolean; // claims not-received but delivery proof exists
}

export function scoreFraudRisk(input: FraudRiskInput): RiskScoreResult {
  const drivers: ScoreDriver[] = [
    { label: "Serial return behavior", weight: input.serialReturnBehavior ? 18 : 0 },
    {
      label: "High-value refund request",
      weight:
        num(input.refundAmount) > num(input.highValueRefundThreshold ?? 300) ? 10 : 0,
    },
    { label: "Empty-box claim", weight: input.emptyBoxClaim ? 16 : 0 },
    {
      label: "Item-not-received claim",
      weight: input.itemNotReceivedClaim ? 12 : 0,
    },
    { label: "Possible wardrobing pattern", weight: input.wardrobingPattern ? 12 : 0 },
    {
      label: "Return timed near deadline",
      weight: input.returnTimingNearDeadline ? 6 : 0,
    },
    {
      label: "Refund-before-inspection requested",
      weight: input.refundBeforeInspectionRequested ? 8 : 0,
    },
    {
      label: "Chargeback history",
      weight: Math.min(20, num(input.chargebackHistoryCount) * 10),
    },
    {
      label: "Multiple-account similarity",
      weight: input.multipleAccountSimilarity ? 10 : 0,
    },
    {
      label: "High return-to-purchase ratio",
      weight: fraction(input.returnToPurchaseRatio) * 18,
    },
    {
      label: "Repeat damaged-item claims",
      weight: Math.min(14, num(input.repeatDamagedItemClaims) * 5),
    },
    {
      label: "Delivery-proof vs claim mismatch",
      weight: input.deliveryProofMismatch ? 16 : 0,
    },
  ];

  const result = assemble(
    drivers,
    "",
    "Possible abuse pattern indicator based on return behavior signals. This is NOT a final fraud determination.",
  );

  const action =
    result.riskLevel === "critical"
      ? "Manual review recommended before any refund. Request inspection and delivery evidence; do not auto-approve."
      : result.riskLevel === "high"
        ? "Manual review recommended. Hold instant refund pending carrier scan or inspection."
        : result.riskLevel === "medium"
          ? "Refund after carrier scan recommended. Monitor for repeat patterns."
          : "No strong abuse indicators. Standard processing acceptable.";

  return { ...result, recommendedAction: action };
}

/* -------------------------------------------------------------------------- */
/* 3. Refund decision risk                                                    */
/* -------------------------------------------------------------------------- */

export interface RefundDecisionInput {
  fraudScore: number; // 0..100
  customerLifetimeValue: number;
  productResaleValuePercent: number; // fraction
  returnReasonCredibility: number; // 0..100 (higher = more credible)
  deliveryProofAvailable: boolean;
  policyEligible: boolean;
  chargebackRisk: number; // 0..100
  productSubstitutionRisk: number; // 0..100
  inspectionRequired: boolean;
  orderValue: number;
  instantRefundThreshold: number;
}

export interface RefundDecisionResult extends RiskScoreResult {
  decision: RefundDecision;
}

export function scoreRefundDecision(input: RefundDecisionInput): RefundDecisionResult {
  const drivers: ScoreDriver[] = [
    { label: "Fraud risk score", weight: clamp(input.fraudScore) * 0.4 },
    {
      label: "Low return-reason credibility",
      weight: ((100 - clamp(input.returnReasonCredibility)) / 100) * 15,
    },
    { label: "No delivery proof", weight: input.deliveryProofAvailable ? 0 : 10 },
    { label: "Outside policy", weight: input.policyEligible ? 0 : 12 },
    { label: "Chargeback risk", weight: clamp(input.chargebackRisk) * 0.15 },
    {
      label: "Product substitution risk",
      weight: clamp(input.productSubstitutionRisk) * 0.1,
    },
    {
      label: "High order value vs instant threshold",
      weight:
        num(input.orderValue) > num(input.instantRefundThreshold) ? 8 : 0,
    },
    {
      label: "Loyal high-CLV customer (mitigating)",
      weight: input.customerLifetimeValue > 1500 ? -10 : 0,
      detail: "High lifetime value reduces recommended friction",
    },
    {
      label: "High resale value (mitigating)",
      weight: fraction(input.productResaleValuePercent) > 0.6 ? -4 : 0,
    },
  ];

  const result = assemble(drivers, "", "");
  const s = result.score;

  let decision: RefundDecision;
  if (s >= 76) decision = "manual_review";
  else if (s >= 56) decision = "refund_after_inspection";
  else if (s >= 31 || input.inspectionRequired) decision = "refund_after_carrier_scan";
  else if (num(input.orderValue) <= num(input.instantRefundThreshold) && input.policyEligible)
    decision = "instant_refund";
  else decision = "refund_after_carrier_scan";

  const actionMap: Record<RefundDecision, string> = {
    instant_refund:
      "Issue instant refund. Low risk, within policy and instant-refund threshold.",
    refund_after_carrier_scan:
      "Release refund once the carrier scans the return into transit.",
    refund_after_inspection:
      "Hold refund until warehouse inspection confirms condition and completeness.",
    manual_review:
      "Route to manual review. Do not auto-refund; verify evidence and policy eligibility.",
    deny: "Recommend denial under policy; document rationale and offer appeal path.",
  };

  return {
    ...result,
    explanation:
      "Recommended refund-release timing balancing fraud exposure, policy eligibility, and customer value. Not a final eligibility decision.",
    recommendedAction: actionMap[decision],
    decision,
  };
}

/* -------------------------------------------------------------------------- */
/* 4. Inventory routing risk                                                  */
/* -------------------------------------------------------------------------- */

export interface InventoryRoutingInput {
  conditionGrade: ConditionGrade;
  packagingDamaged: boolean;
  missingAccessories: boolean;
  functional: boolean;
  demandForecast: number; // 0..100
  resaleValuePercent: number; // fraction
  refurbishmentCost: number;
  timeSensitive: boolean;
  storageCostPerDay: number;
  liquidationValuePercent: number; // fraction
}

export function scoreInventoryRoutingRisk(input: InventoryRoutingInput): RiskScoreResult {
  const gradePenalty: Record<ConditionGrade, number> = {
    new: 0,
    like_new: 6,
    open_box: 18,
    minor_damage: 34,
    major_damage: 62,
    missing_parts: 70,
    unsellable: 90,
  };
  const drivers: ScoreDriver[] = [
    { label: "Condition grade", weight: gradePenalty[input.conditionGrade] },
    { label: "Packaging damage", weight: input.packagingDamaged ? 8 : 0 },
    { label: "Missing accessories", weight: input.missingAccessories ? 12 : 0 },
    { label: "Non-functional", weight: input.functional ? 0 : 20 },
    {
      label: "Weak demand forecast",
      weight: ((100 - clamp(input.demandForecast)) / 100) * 8,
    },
    {
      label: "Low resale value",
      weight: (1 - fraction(input.resaleValuePercent)) * 8,
    },
    {
      label: "High refurbishment cost",
      weight: Math.min(8, num(input.refurbishmentCost) / 25),
    },
    { label: "Time sensitivity", weight: input.timeSensitive ? 4 : 0 },
  ];

  const result = assemble(drivers, "", "");
  const action =
    result.riskLevel === "critical"
      ? "Low recovery potential — evaluate liquidation, donation, or recycling to minimize storage drag."
      : result.riskLevel === "high"
        ? "Refurbish or open-box only if net recovery beats liquidation; otherwise route to liquidation."
        : result.riskLevel === "medium"
          ? "Open-box resale likely optimal; confirm with recovery-value comparison."
          : "Restock to primary inventory — condition supports full resale.";

  return {
    ...result,
    explanation:
      "Routing risk reflects how much resale value is realistically recoverable versus handling and storage drag.",
    recommendedAction: action,
  };
}

/* -------------------------------------------------------------------------- */
/* 5. Product page issue score                                               */
/* -------------------------------------------------------------------------- */

export interface ProductPageIssueInput {
  returnReasonClusterFrequency: number; // fraction of returns from a single reason
  reviewSentimentNegativeRate: number; // fraction
  sizingComplaintRate: number; // fraction
  colorMismatchRate: number; // fraction
  descriptionMismatchRate: number; // fraction
  qualityComplaintRate: number; // fraction
  imageAccuracyScore: number; // 0..100
  missingDimensions: boolean;
  missingCompatibility: boolean;
  weakSizeGuide: boolean;
}

export function scoreProductPageIssue(input: ProductPageIssueInput): RiskScoreResult {
  const drivers: ScoreDriver[] = [
    {
      label: "Dominant return-reason cluster",
      weight: fraction(input.returnReasonClusterFrequency) * 22,
    },
    {
      label: "Negative review sentiment",
      weight: fraction(input.reviewSentimentNegativeRate) * 14,
    },
    { label: "Sizing complaints", weight: fraction(input.sizingComplaintRate) * 16 },
    { label: "Color-mismatch complaints", weight: fraction(input.colorMismatchRate) * 12 },
    {
      label: "Description-mismatch complaints",
      weight: fraction(input.descriptionMismatchRate) * 14,
    },
    { label: "Quality complaints", weight: fraction(input.qualityComplaintRate) * 12 },
    {
      label: "Low image accuracy",
      weight: ((100 - clamp(input.imageAccuracyScore)) / 100) * 10,
    },
    { label: "Missing dimensions", weight: input.missingDimensions ? 6 : 0 },
    { label: "Missing compatibility details", weight: input.missingCompatibility ? 6 : 0 },
    { label: "Weak size guide", weight: input.weakSizeGuide ? 6 : 0 },
  ];

  const result = assemble(drivers, "", "");
  const action =
    result.riskLevel === "critical" || result.riskLevel === "high"
      ? "Prioritize product-page fixes — update sizing guidance, imagery, and specs to reduce avoidable returns."
      : result.riskLevel === "medium"
        ? "Refresh sizing/imagery where complaint clusters appear."
        : "Product page is performing well; no urgent changes.";

  return {
    ...result,
    explanation:
      "Estimates how much of this product's return volume is likely avoidable through product-page improvements.",
    recommendedAction: action,
  };
}
