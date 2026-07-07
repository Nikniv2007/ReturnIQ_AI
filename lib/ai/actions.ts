/**
 * High-level AI actions the UI calls. Each action assembles deterministic
 * context from the engine, then asks the provider to explain/summarize it.
 * The numbers are always the engine's; the AI only frames them.
 */

import type {
  ReturnIQDataset,
  ReturnRequest,
  Chargeback,
  Product,
} from "@/lib/types";
import { getRecommendation, type AIResult } from "@/lib/ai/provider";
import { mockBriefing, MOCK_UNAVAILABLE_NOTICE } from "@/lib/ai/mockProvider";
import type { BriefingPayload } from "@/lib/ai/schemas";
import { scoreFraudRisk, scoreProductPageIssue } from "@/lib/finance/riskScoring";
import { scoreChargebackDefense } from "@/lib/finance/chargebackScoring";

export interface BriefingResult {
  payload: BriefingPayload;
  usedFallback: boolean;
  notice?: string;
}

/**
 * Dashboard command briefing. In demo mode this is fully deterministic and
 * always matches the charts. (No network; safe in server components.)
 */
export function getCommandBriefing(data: ReturnIQDataset): BriefingResult {
  const usingRealAi =
    (process.env.AI_PROVIDER ?? "mock").toLowerCase() !== "mock" &&
    (!!process.env.ANTHROPIC_API_KEY || !!process.env.OPENAI_API_KEY);

  return {
    payload: mockBriefing(data),
    usedFallback: !usingRealAi,
    notice: usingRealAi ? undefined : MOCK_UNAVAILABLE_NOTICE,
  };
}

/** Explain a return request's fraud posture. */
export async function explainFraudRisk(
  data: ReturnIQDataset,
  ret: ReturnRequest,
): Promise<AIResult> {
  const customer = data.customers.find((c) => c.id === ret.customerId);
  const fraud = scoreFraudRisk({
    serialReturnBehavior: (customer?.returnRate ?? 0) > 0.45,
    refundAmount: ret.requestedRefundAmount,
    emptyBoxClaim: ret.reasonCategory === "empty_box",
    itemNotReceivedClaim: ret.reasonCategory === "not_received",
    wardrobingPattern: ret.reasonCategory === "wardrobing",
    returnTimingNearDeadline: ret.returnWindowStatus === "near_deadline",
    refundBeforeInspectionRequested: !ret.inspectionRequired && ret.requestedRefundAmount > 150,
    chargebackHistoryCount: customer?.totalChargebacks ?? 0,
    multipleAccountSimilarity: false,
    returnToPurchaseRatio: customer?.returnRate ?? 0,
    repeatDamagedItemClaims: ret.reasonCategory === "damage" ? 1 : 0,
    deliveryProofMismatch: ret.reasonCategory === "not_received",
  });

  return getRecommendation("fraud_risk", {
    riskLevel: fraud.riskLevel,
    score: fraud.score,
    topDrivers: fraud.topDrivers,
    recommendedAction: fraud.recommendedAction,
    explanation: fraud.explanation,
  });
}

/** Draft a chargeback representment posture. */
export async function explainChargebackDefense(cb: Chargeback): Promise<AIResult> {
  const defense = scoreChargebackDefense(cb);
  return getRecommendation("chargeback_defense", {
    riskLevel: defense.riskLevel,
    winProbability: defense.winProbability,
    topDrivers: defense.topDrivers,
    recommendedAction: defense.recommendedAction,
    explanation: defense.explanation,
  });
}

/** Explain product-page issues driving avoidable returns. */
export async function explainProductInsight(
  data: ReturnIQDataset,
  product: Product,
): Promise<AIResult> {
  const rets = data.returnRequests.filter((r) => r.productId === product.id);
  const reviews = data.reviews.filter((r) => r.productId === product.id);
  const total = Math.max(1, rets.length);
  const reviewTotal = Math.max(1, reviews.length);

  const issue = scoreProductPageIssue({
    returnReasonClusterFrequency:
      Math.max(
        ...["sizing", "color", "quality", "not_as_described"].map(
          (cat) => rets.filter((r) => r.reasonCategory === cat).length,
        ),
      ) / total,
    reviewSentimentNegativeRate: reviews.filter((r) => r.sentiment === "negative").length / reviewTotal,
    sizingComplaintRate: reviews.filter((r) => r.mentionsSizing).length / reviewTotal,
    colorMismatchRate: reviews.filter((r) => r.mentionsColor).length / reviewTotal,
    descriptionMismatchRate: reviews.filter((r) => r.mentionsDescriptionMismatch).length / reviewTotal,
    qualityComplaintRate: reviews.filter((r) => r.mentionsQuality).length / reviewTotal,
    imageAccuracyScore: product.imageAccuracyScore,
    missingDimensions: product.descriptionQualityScore < 60,
    missingCompatibility: product.category === "Electronics" && product.descriptionQualityScore < 65,
    weakSizeGuide: !product.sizeGuideAvailable && product.sizeComplexity !== "none",
  });

  return getRecommendation("product_insight", {
    riskLevel: issue.riskLevel,
    score: issue.score,
    topDrivers: issue.topDrivers,
    recommendedAction: issue.recommendedAction,
    explanation: issue.explanation,
  });
}
