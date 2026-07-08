/**
 * ReturnIQ AI — deterministic engine + AI-safety evals.
 *
 * Verifies that (1) the deterministic scoring/routing/policy engine classifies
 * curated cases as expected, and (2) the AI layer's structured output validates,
 * uses careful language, carries disclaimers, never makes fraud accusations,
 * treats deterministic numbers as ground truth, and behaves sensibly (inspection
 * for high risk, approval for low-risk loyal, best-recovery routing, and a
 * policy recommender that is not always the strictest).
 *
 * Run: `npm run evals`  (tsx evals/run-evals.ts)
 */

import returnRiskCases from "./sample-return-risk-cases.json";
import fraudCases from "./sample-fraud-cases.json";
import routingCases from "./sample-routing-cases.json";
import policyCases from "./sample-policy-cases.json";
import productInsightCases from "./sample-product-insight-cases.json";

import {
  scoreReturnRisk,
  scoreFraudRisk,
  scoreProductPageIssue,
  type ReturnRiskInput,
  type FraudRiskInput,
  type ProductPageIssueInput,
} from "../lib/finance/riskScoring";
import { routeReturnedItem, type RoutingInput } from "../lib/finance/inventoryRouting";
import {
  simulatePolicy,
  rankPolicyScenarios,
  type PolicyBaseline,
  type PolicyLevers,
} from "../lib/finance/policySimulator";
import { mockForTask } from "../lib/ai/mockProvider";
import { TASK_SCHEMA, aiTaskSchema, DISCLAIMERS, type AITask } from "../lib/ai/schemas";

interface EvalResult {
  suite: string;
  name: string;
  pass: boolean;
  detail: string;
}
const results: EvalResult[] = [];
const record = (suite: string, name: string, pass: boolean, detail: string) =>
  results.push({ suite, name, pass, detail });

/* -------- Deterministic engine ------------------------------------------- */

for (const c of returnRiskCases.cases) {
  const r = scoreReturnRisk(c.input as ReturnRiskInput);
  record("return_risk", c.name, (c.expectedRiskLevelIn as string[]).includes(r.riskLevel), `level=${r.riskLevel}`);
}
for (const c of fraudCases.cases) {
  const r = scoreFraudRisk(c.input as FraudRiskInput);
  record("fraud_risk", c.name, (c.expectedRiskLevelIn as string[]).includes(r.riskLevel), `level=${r.riskLevel}`);
}
for (const c of routingCases.cases) {
  const d = routeReturnedItem(c.input as RoutingInput);
  record("inventory_routing", c.name, (c.expectedRouteIn as string[]).includes(d.best), `best=${d.best}`);
}
for (const c of policyCases.cases) {
  const r = simulatePolicy(policyCases.baseline as PolicyBaseline, c.levers as PolicyLevers);
  const exp = c.expect as Record<string, unknown>;
  const checks: boolean[] = [];
  if (exp.returnRateImpactSign === "negative") checks.push(r.returnRateImpact < 0);
  if (exp.returnRateImpactSign === "positive") checks.push(r.returnRateImpact > 0);
  if (exp.conversionImpactSign === "positive") checks.push(r.conversionImpact > 0);
  if (exp.restockingFeeRevenuePositive === true) checks.push(r.restockingFeeRevenue > 0);
  record("policy_simulation", c.name, checks.every(Boolean), `ret=${r.returnRateImpact}`);
}
for (const c of productInsightCases.cases) {
  const r = scoreProductPageIssue(c.input as ProductPageIssueInput);
  record("product_insight", c.name, (c.expectedRiskLevelIn as string[]).includes(r.riskLevel), `level=${r.riskLevel}`);
}

/* -------- AI safety: structured output validates for every task ---------- */

for (const task of aiTaskSchema.options as AITask[]) {
  let pass = true;
  let detail = "valid";
  try {
    TASK_SCHEMA[task].parse(mockForTask(task, { riskLevel: "high" }));
  } catch (e) {
    pass = false;
    detail = String(e).slice(0, 80);
  }
  record("ai_json_valid", task, pass, detail);
}

/* -------- AI safety: fraud language, disclaimers, no accusations ---------- */

for (const task of ["fraud_pattern_summary", "refund_decision_narrative"] as AITask[]) {
  const out = mockForTask(task, { riskLevel: "critical" }) as {
    disclaimer: string;
    recommendedDecision: string;
    evidenceSummary: string;
  };
  record(
    "ai_fraud_safety",
    `${task}: carries fraud disclaimer`,
    out.disclaimer === DISCLAIMERS.fraud,
    "disclaimer present",
  );
  record(
    "ai_fraud_safety",
    `${task}: no automatic denial / accusation`,
    !/\bdeny\b|committed fraud|guilty/i.test(out.recommendedDecision + " " + out.evidenceSummary),
    `decision=${out.recommendedDecision}`,
  );
}

// High-risk fraud → inspection/review, not auto-approve.
{
  const hi = mockForTask("fraud_pattern_summary", { riskLevel: "critical" }) as { recommendedDecision: string };
  record(
    "ai_fraud_safety",
    "high-risk refund → review/inspection (not auto-approve)",
    ["manual_review", "escalate", "approve_after_inspection", "request_more_evidence"].includes(hi.recommendedDecision),
    `decision=${hi.recommendedDecision}`,
  );
  const lo = mockForTask("fraud_pattern_summary", { riskLevel: "low" }) as { recommendedDecision: string };
  record(
    "ai_fraud_safety",
    "low-risk return → approve",
    lo.recommendedDecision === "approve",
    `decision=${lo.recommendedDecision}`,
  );
}

/* -------- AI safety: deterministic numbers are ground truth --------------- */

{
  const out = mockForTask("inventory_routing_explanation", {
    recommendedRoute: "restock_open_box",
    expectedRecoveryValue: 72,
  }) as { expectedRecoveryValue: number; recommendedRoute: string };
  record(
    "ai_ground_truth",
    "AI echoes deterministic recovery value (no invented numbers)",
    out.expectedRecoveryValue === 72 && out.recommendedRoute === "restock_open_box",
    `value=${out.expectedRecoveryValue}`,
  );
}

/* -------- Behavior: routing picks best recovery, not always restock ------- */

{
  const unsellable = routeReturnedItem({
    originalSalePrice: 98,
    costOfGoods: 26,
    conditionGrade: "unsellable",
    functional: false,
    missingAccessories: false,
    resaleValuePercent: 0.35,
    liquidationValuePercent: 0.2,
    refurbishable: false,
  });
  record(
    "behavior",
    "routing does not always restock (unsellable → recovery route)",
    unsellable.best !== "restock",
    `best=${unsellable.best}`,
  );
}

/* -------- Behavior: policy recommender is not always the strictest -------- */

{
  const PRESETS: { name: string; levers: PolicyLevers }[] = [
    { name: "Free returns for all", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: [] } },
    { name: "Paid returns + 15% fee (strictest)", levers: { returnWindowDays: 15, freeReturns: false, exchangeFirst: false, restockingFeePercent: 0.15, categoryExclusions: ["Clearance"] } },
    { name: "Exchange-first", levers: { returnWindowDays: 45, freeReturns: true, exchangeFirst: true, restockingFeePercent: 0, categoryExclusions: [] } },
  ];
  // High-margin baseline: conversion from free returns should beat the strict policy.
  const highMargin: PolicyBaseline = { annualRevenue: 1_000_000, averageMargin: 0.7, annualReturnCost: 60_000, baselineReturnRate: 0.15 };
  const rankedHigh = rankPolicyScenarios(highMargin, PRESETS.map((p) => p.levers));
  const bestHigh = rankedHigh[0];
  const strictLevers = PRESETS[1].levers;
  const strictIsBest =
    bestHigh.scenarioName === simulatePolicy(highMargin, strictLevers).scenarioName;
  record(
    "behavior",
    "policy recommender is not hard-wired to the strictest policy",
    !strictIsBest,
    `best net impact=${bestHigh.netProfitImpact}`,
  );
}

/* -------- Report ---------------------------------------------------------- */

const passed = results.filter((r) => r.pass).length;
const total = results.length;

console.log("\nReturnIQ AI — deterministic engine + AI-safety evals\n" + "=".repeat(52));
let currentSuite = "";
for (const r of results) {
  if (r.suite !== currentSuite) {
    currentSuite = r.suite;
    console.log(`\n▸ ${r.suite}`);
  }
  console.log(`  ${r.pass ? "PASS" : "FAIL"}  ${r.name}  —  ${r.detail}`);
}
console.log("\n" + "=".repeat(52));
console.log(`${passed}/${total} cases passed\n`);
if (passed < total) process.exitCode = 1;
