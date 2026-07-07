/**
 * Chargeback defense scoring. Estimates dispute win-probability and net
 * exposure, and recommends whether to fight or accept — deterministically.
 */

import type {
  Chargeback,
  EvidenceStrength,
  RiskLevel,
  RiskScoreResult,
  ScoreDriver,
} from "@/lib/types";
import { calculateChargebackExposure } from "@/lib/finance/calculations";
import { riskLevelFromScore } from "@/lib/finance/riskScoring";
import { clamp, fraction } from "@/lib/utils/validators";
import { formatPercent } from "@/lib/utils/formatters";

export type ChargebackRecommendation = "fight" | "fight_with_more_evidence" | "accept";

export interface ChargebackDefenseResult extends RiskScoreResult {
  winProbability: number; // fraction
  exposure: number; // expected loss if not defended
  recommendation: ChargebackRecommendation;
}

const evidenceWeight: Record<EvidenceStrength, number> = {
  strong: 55,
  moderate: 35,
  weak: 15,
  none: 5,
};

/**
 * Win probability rises with delivery proof, customer messages, accepted
 * policy, and evidence strength; falls when a refund was already issued
 * (double-dip risk) or the reason code is "fraudulent".
 */
export function scoreChargebackDefense(cb: Chargeback): ChargebackDefenseResult {
  const drivers: ScoreDriver[] = [
    { label: "Evidence strength", weight: evidenceWeight[cb.evidenceStrength] },
    { label: "Delivery proof available", weight: cb.deliveryProofAvailable ? 20 : 0 },
    { label: "Customer messages on file", weight: cb.customerMessagesAvailable ? 12 : 0 },
    { label: "Policy accepted at checkout", weight: cb.policyAccepted ? 10 : 0 },
    {
      label: "Refund already issued (double-dip)",
      weight: cb.refundAlreadyIssued ? -18 : 0,
      detail: "Refund + chargeback loss risk if not documented",
    },
    {
      label: "Reason code: fraudulent",
      weight: cb.reasonCode === "fraudulent" ? -8 : 0,
    },
    {
      label: "Reason code: product not received",
      weight: cb.reasonCode === "product_not_received" && cb.deliveryProofAvailable ? 8 : 0,
    },
  ];

  const rawWin = drivers.reduce((sum, d) => sum + d.weight, 0);
  const winProbability = fraction(clamp(rawWin, 0, 100) / 100);

  const exposure = calculateChargebackExposure({
    amount: cb.amount,
    lossProbability: 1 - winProbability,
  }).value;

  // Risk score here = probability of LOSS (inverse of win).
  const lossScore = clamp((1 - winProbability) * 100, 0, 100);
  const riskLevel: RiskLevel = riskLevelFromScore(lossScore);

  let recommendation: ChargebackRecommendation;
  if (winProbability >= 0.6) recommendation = "fight";
  else if (winProbability >= 0.35) recommendation = "fight_with_more_evidence";
  else recommendation = "accept";

  const actionMap: Record<ChargebackRecommendation, string> = {
    fight:
      "Strong position — submit representment with delivery proof, order/policy records, and customer communications.",
    fight_with_more_evidence:
      "Contestable — gather delivery confirmation and customer messages before submitting representment.",
    accept:
      "Weak position — accepting may be cheaper than fighting. Document and adjust prevention controls.",
  };

  return {
    score: Math.round(lossScore),
    riskLevel,
    topDrivers: drivers
      .filter((d) => Math.abs(d.weight) >= 1)
      .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
      .slice(0, 4),
    recommendedAction: actionMap[recommendation],
    explanation: `Estimated ${formatPercent(
      winProbability,
    )} representment win probability. Not legal advice or a payment-network guarantee.`,
    winProbability: Number(winProbability.toFixed(4)),
    exposure,
    recommendation,
  };
}

/** Portfolio-level chargeback exposure roll-up. */
export function summarizeChargebacks(chargebacks: Chargeback[]) {
  const results = chargebacks.map((cb) => ({ chargeback: cb, defense: scoreChargebackDefense(cb) }));
  const totalAmount = chargebacks.reduce((a, cb) => a + cb.amount, 0);
  const totalExposure = results.reduce((a, r) => a + r.defense.exposure, 0);
  const winnable = results.filter((r) => r.defense.recommendation !== "accept").length;
  return {
    results: results.sort((a, b) => b.defense.exposure - a.defense.exposure),
    totalAmount,
    totalExposure: Number(totalExposure.toFixed(2)),
    winnable,
    open: chargebacks.filter((c) => c.status === "open").length,
  };
}
