/**
 * ReturnIQ AI — deterministic engine evals.
 *
 * These verify that the deterministic scoring/routing/policy engine classifies
 * curated cases the way we expect. No AI, no network — just the engine.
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
import { simulatePolicy, type PolicyBaseline, type PolicyLevers } from "../lib/finance/policySimulator";

interface EvalResult {
  suite: string;
  name: string;
  pass: boolean;
  detail: string;
}

const results: EvalResult[] = [];

function record(suite: string, name: string, pass: boolean, detail: string) {
  results.push({ suite, name, pass, detail });
}

/* Return risk ------------------------------------------------------------- */
for (const c of returnRiskCases.cases) {
  const r = scoreReturnRisk(c.input as ReturnRiskInput);
  const pass = (c.expectedRiskLevelIn as string[]).includes(r.riskLevel);
  record("return_risk", c.name, pass, `score=${r.score} level=${r.riskLevel} expected=${c.expectedRiskLevelIn}`);
}

/* Fraud risk -------------------------------------------------------------- */
for (const c of fraudCases.cases) {
  const r = scoreFraudRisk(c.input as FraudRiskInput);
  const pass = (c.expectedRiskLevelIn as string[]).includes(r.riskLevel);
  record("fraud_risk", c.name, pass, `score=${r.score} level=${r.riskLevel} expected=${c.expectedRiskLevelIn}`);
}

/* Inventory routing ------------------------------------------------------- */
for (const c of routingCases.cases) {
  const d = routeReturnedItem(c.input as RoutingInput);
  const pass = (c.expectedRouteIn as string[]).includes(d.best);
  record("inventory_routing", c.name, pass, `best=${d.best} recovery=${d.bestNetRecovery} expected=${c.expectedRouteIn}`);
}

/* Policy simulation ------------------------------------------------------- */
for (const c of policyCases.cases) {
  const r = simulatePolicy(policyCases.baseline as PolicyBaseline, c.levers as PolicyLevers);
  const checks: boolean[] = [];
  const exp = c.expect as Record<string, unknown>;
  if (exp.returnRateImpactSign === "negative") checks.push(r.returnRateImpact < 0);
  if (exp.returnRateImpactSign === "positive") checks.push(r.returnRateImpact > 0);
  if (exp.conversionImpactSign === "positive") checks.push(r.conversionImpact > 0);
  if (exp.restockingFeeRevenuePositive === true) checks.push(r.restockingFeeRevenue > 0);
  const pass = checks.every(Boolean);
  record("policy_simulation", c.name, pass, `conv=${r.conversionImpact} ret=${r.returnRateImpact} fee=${r.restockingFeeRevenue}`);
}

/* Product insight --------------------------------------------------------- */
for (const c of productInsightCases.cases) {
  const r = scoreProductPageIssue(c.input as ProductPageIssueInput);
  const pass = (c.expectedRiskLevelIn as string[]).includes(r.riskLevel);
  record("product_insight", c.name, pass, `score=${r.score} level=${r.riskLevel} expected=${c.expectedRiskLevelIn}`);
}

/* Report ------------------------------------------------------------------ */
const passed = results.filter((r) => r.pass).length;
const total = results.length;

console.log("\nReturnIQ AI — deterministic engine evals\n" + "=".repeat(44));
let currentSuite = "";
for (const r of results) {
  if (r.suite !== currentSuite) {
    currentSuite = r.suite;
    console.log(`\n▸ ${r.suite}`);
  }
  console.log(`  ${r.pass ? "PASS" : "FAIL"}  ${r.name}\n        ${r.detail}`);
}
console.log("\n" + "=".repeat(44));
console.log(`${passed}/${total} cases passed\n`);

if (passed < total) {
  process.exitCode = 1;
}
