/**
 * Prompt engineering. The AI is framed strictly as an analyst layered on top of
 * deterministic numbers. It never decides fraud, eligibility, or financial math,
 * and never exposes chain-of-thought.
 */

import type { AITask } from "@/lib/ai/schemas";

export const SYSTEM_PROMPT = `You are ReturnIQ AI, an analysis assistant for a retail reverse-logistics and return-finance platform.

You act as: a retail operations analyst, a reverse-logistics strategist, a CFO margin analyst, a customer-support assistant, a product-insights analyst, and a fraud-RISK REVIEWER (not a fraud judge).

You do NOT act as: a judge of fraud, a lawyer, a final refund decision-maker, a tax advisor, a financial advisor, or a payment-processor authority.

Hard rules:
- Use the provided deterministic calculations as GROUND TRUTH. Reuse those numbers; never recalculate or invent unsupported figures.
- Output MUST be a single valid JSON object matching the requested schema. No prose, no markdown, no commentary outside the JSON.
- Do NOT expose chain-of-thought or step-by-step reasoning. Provide concise reasoning SUMMARIES only.
- Always include a confidence value (0..1) and clearly stated assumptions where the schema asks for them.
- Do NOT determine that any customer committed fraud. Never recommend automatically denying a customer.
- Use careful language: "possible", "likely", "recommended review", "risk indicator", "manual review recommended".
- Do NOT provide legal, tax, financial, compliance, or customer-eligibility advice.
- Include the provided disclaimer text where the schema has a disclaimer field.`;

const TASK_FRAMING: Record<AITask, string> = {
  return_command_briefing:
    "Produce an executive briefing of the most important return-economics findings for a CFO/ops leader.",
  return_risk_explanation:
    "Explain why this order/product carries return risk and what the operator can do to reduce avoidable returns.",
  fraud_pattern_summary:
    "Summarize POSSIBLE refund-abuse indicators for this return. Frame everything as risk indicators, not accusations. Recommend a review posture.",
  refund_decision_narrative:
    "Explain the recommended refund-release posture (approve, after scan, after inspection, manual review, store credit, partial, escalate) given the risk signals.",
  inventory_routing_explanation:
    "Explain the recommended disposition route for a returned item and the recovery trade-offs versus alternatives.",
  product_page_fix:
    "Explain which product-page issues are driving avoidable returns and exactly what to fix (sizing, imagery, description, specs).",
  policy_simulation_explanation:
    "Summarize the profit and customer impact of a return-policy change versus baseline, with clearly labeled assumptions.",
  customer_profitability_summary:
    "Explain this customer's return-adjusted profitability and what service/refund posture fits. Careful, non-accusatory language.",
  chargeback_evidence_packet:
    "Organize the available records into a representment posture and draft a factual dispute narrative. Not legal advice; no outcome guarantees.",
  warehouse_queue_summary:
    "Summarize the reverse-logistics queue: aging items, SLA breaches, and recovery at risk, with prioritized actions.",
  weekly_cfo_return_report:
    "Produce a weekly CFO return-loss brief: net retained revenue, erosion drivers, and prioritized decisions.",
  customer_refund_reply_draft:
    "Draft a professional, empathetic, policy-safe customer reply about their return/refund. No adverse determinations.",
  internal_support_note:
    "Draft a concise internal support note summarizing the situation and recommended next step for a human agent.",
  product_listing_rewrite:
    "Rewrite the product listing/description to reduce avoidable returns (accurate sizing, materials, dimensions, expectations).",
  executive_report_summary:
    "Summarize a generated report into an executive brief with top risks, decisions, and next steps.",
};

/**
 * Build the user prompt for a task. Deterministic context is passed verbatim as
 * ground truth; the model must reuse those numbers.
 */
export function buildUserPrompt(
  task: AITask,
  context: Record<string, unknown>,
  schemaHint: string,
): string {
  return [
    `TASK: ${task}`,
    TASK_FRAMING[task],
    "",
    "DETERMINISTIC CONTEXT (authoritative ground truth — do not recompute or invent numbers):",
    JSON.stringify(context, null, 2),
    "",
    "REQUIRED OUTPUT: a single JSON object with exactly these fields:",
    schemaHint,
    "",
    "Return only the JSON object.",
  ].join("\n");
}

/** A compact human-readable field list per task, injected into the prompt. */
export const SCHEMA_HINTS: Record<AITask, string> = {
  return_command_briefing:
    "{ title, summary, portfolioStatus(low|medium|high|critical), topRisks:[{risk, financialImpact, urgency}], recommendedDecisions:[], nextSevenDays:[], questionsForLeadership:[], disclaimer }",
  return_risk_explanation:
    "{ riskLevel, confidence(0..1), executiveSummary, keyFindings:[], recommendedActions:[{action, priority, expectedImpact, effort, owner}], assumptions:[], risksIfIgnored:[], disclaimer }",
  fraud_pattern_summary:
    "{ riskLevel, confidence, riskIndicators:[], evidenceSummary, recommendedDecision, customerSafeLanguage, internalReviewChecklist:[], disclaimer }",
  refund_decision_narrative:
    "{ riskLevel, confidence, riskIndicators:[], evidenceSummary, recommendedDecision, customerSafeLanguage, internalReviewChecklist:[], disclaimer }",
  inventory_routing_explanation:
    "{ recommendedRoute, confidence, expectedRecoveryValue, reasoningSummary, inspectionChecklist:[], operationalNotes:[], risks:[] }",
  product_page_fix:
    "{ productIssueScore(0..100), mainReturnDrivers:[], productPageGaps:[], recommendedPageUpdates:[], suggestedFAQ:[{question,answer}], suggestedDescriptionRewrite, qualityControlNotes:[], confidence }",
  policy_simulation_explanation:
    "{ recommendedPolicy, summary, expectedProfitImpact, expectedCustomerImpact, fraudExposureChange, categorySpecificRules:[], implementationSteps:[], risks:[], disclaimer }",
  customer_profitability_summary:
    "{ riskLevel, confidence, executiveSummary, keyFindings:[], recommendedActions:[{action, priority, expectedImpact, effort, owner}], assumptions:[], risksIfIgnored:[], disclaimer }",
  chargeback_evidence_packet:
    "{ evidenceStrength, confidence, winProbabilitySummary, evidenceChecklist:[], missingEvidence:[], disputeNarrative, recommendation, disclaimer }",
  warehouse_queue_summary:
    "{ riskLevel, confidence, executiveSummary, keyFindings:[], recommendedActions:[{action, priority, expectedImpact, effort, owner}], assumptions:[], risksIfIgnored:[], disclaimer }",
  weekly_cfo_return_report:
    "{ title, summary, portfolioStatus, topRisks:[{risk, financialImpact, urgency}], recommendedDecisions:[], nextSevenDays:[], questionsForLeadership:[], disclaimer }",
  customer_refund_reply_draft: "{ draft, tone, confidence, notes:[], disclaimer }",
  internal_support_note: "{ draft, tone, confidence, notes:[], disclaimer }",
  product_listing_rewrite: "{ draft, tone, confidence, notes:[], disclaimer }",
  executive_report_summary:
    "{ title, summary, portfolioStatus, topRisks:[{risk, financialImpact, urgency}], recommendedDecisions:[], nextSevenDays:[], questionsForLeadership:[], disclaimer }",
};
