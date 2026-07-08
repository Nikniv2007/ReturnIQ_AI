"use client";

import * as React from "react";
import { SlidersHorizontal, TrendingUp, RotateCcw, Percent, Wallet } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/tabs";
import { PolicyImpactChart } from "@/components/charts/PolicyImpactChart";
import { PolicySimulatorPanel } from "@/components/finance/PolicySimulatorPanel";
import { AIRecommendationPanel } from "@/components/ai/AIRecommendationPanel";
import { EditableDraftBox } from "@/components/ai/EditableDraftBox";
import { useDataset } from "@/lib/data/store";
import { computePortfolioMetrics } from "@/lib/finance/portfolio";
import {
  simulatePolicy,
  type PolicyBaseline,
  type PolicyLevers,
  type PolicySimulationResult,
} from "@/lib/finance/policySimulator";
import { clamp, num } from "@/lib/utils/validators";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

interface Preset {
  name: string;
  levers: PolicyLevers;
}

/** The 14 preset policy ideas, expressed as concrete levers. */
const PRESETS: Preset[] = [
  { name: "Free returns for all", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: [] } },
  { name: "Paid returns for all", levers: { returnWindowDays: 30, freeReturns: false, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: [] } },
  { name: "Free returns, loyal-only", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: ["Clearance", "Formalwear"] } },
  { name: "Exchange-first", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: true, restockingFeePercent: 0, categoryExclusions: [] } },
  { name: "Store-credit", levers: { returnWindowDays: 30, freeReturns: false, exchangeFirst: true, restockingFeePercent: 0, categoryExclusions: [] } },
  { name: "Restocking fee", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0.15, categoryExclusions: [] } },
  { name: "Shorter window", levers: { returnWindowDays: 15, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: [] } },
  { name: "Longer window", levers: { returnWindowDays: 45, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: [] } },
  { name: "No free returns, clearance", levers: { returnWindowDays: 30, freeReturns: false, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: ["Clearance"] } },
  { name: "No free returns, high-risk cats", levers: { returnWindowDays: 30, freeReturns: false, exchangeFirst: true, restockingFeePercent: 0.05, categoryExclusions: ["Formalwear", "Footwear"] } },
  { name: "Refund after inspection", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0.05, categoryExclusions: [] } },
  { name: "Instant refund, low-risk only", levers: { returnWindowDays: 21, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: [] } },
  { name: "Marketplace-compliant", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: false, restockingFeePercent: 0, categoryExclusions: ["Marketplace"] } },
  { name: "Category-specific", levers: { returnWindowDays: 30, freeReturns: true, exchangeFirst: true, restockingFeePercent: 0.1, categoryExclusions: ["Formalwear"] } },
];

function draftPolicyText(result: PolicySimulationResult, baseline: PolicyBaseline): string {
  return [
    `RETURN POLICY — ${result.scenarioName}`,
    "",
    `Baseline return rate: ${formatPercent(baseline.baselineReturnRate)}.`,
    `Estimated conversion impact: ${formatPercent(result.conversionImpact, { signed: true })}.`,
    `Estimated return-rate impact: ${formatPercent(result.returnRateImpact, { signed: true })}.`,
    `Estimated restocking-fee revenue: ${formatCurrency(result.restockingFeeRevenue)}.`,
    `Estimated net profit impact: ${formatCurrency(result.netProfitImpact)}.`,
    "",
    "Customer-facing summary:",
    result.summary,
    "",
    "Recommendation: offer free exchanges to protect conversion, apply paid refunds and inspection-before-refund on high-return categories (e.g. formalwear), and reserve instant refunds for low-risk, low-value orders.",
  ].join("\n");
}

export default function PolicySimulatorPage() {
  const { data } = useDataset();

  const baseline = React.useMemo<PolicyBaseline>(() => {
    const m = computePortfolioMetrics(data);
    return {
      annualRevenue: m.totalSales * 2, // annualize the demo window
      averageMargin: m.grossMargin,
      annualReturnCost: (m.refundsIssued + m.returnShippingCost + m.restockingCost) * 2,
      baselineReturnRate: m.returnRate,
    };
  }, [data]);

  const [levers, setLevers] = React.useState<PolicyLevers>({
    returnWindowDays: 30,
    freeReturns: true,
    exchangeFirst: false,
    restockingFeePercent: 0,
    categoryExclusions: [],
  });

  const custom = React.useMemo(() => simulatePolicy(baseline, levers), [baseline, levers]);

  // Simulate every preset, name the results, and rank by net profit impact.
  const rankedPresets = React.useMemo<PolicySimulationResult[]>(
    () =>
      PRESETS.map((p) => ({ ...simulatePolicy(baseline, p.levers), scenarioName: p.name })).sort(
        (a, b) => b.netProfitImpact - a.netProfitImpact,
      ),
    [baseline],
  );

  const best = rankedPresets[0];
  const chartData = rankedPresets.map((r) => ({ name: r.scenarioName, profitImpact: r.netProfitImpact }));

  return (
    <AppShell>
      <PageHeader
        title="Return Policy Simulator"
        description="Model the profit impact of return-policy changes before you ship them. Deterministic what-if across levers and preset strategies."
        icon={SlidersHorizontal}
      />

      {/* Live custom-scenario metrics */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Conversion impact"
          value={formatPercent(custom.conversionImpact, { signed: true })}
          icon={TrendingUp}
          accent={custom.conversionImpact >= 0 ? "emerald" : "danger"}
        />
        <MetricCard
          label="Return-rate impact"
          value={formatPercent(custom.returnRateImpact, { signed: true })}
          icon={RotateCcw}
          accent={custom.returnRateImpact <= 0 ? "emerald" : "danger"}
        />
        <MetricCard
          label="Restocking fee revenue"
          value={formatCurrency(custom.restockingFeeRevenue)}
          icon={Percent}
          accent="electric"
        />
        <MetricCard
          label="Net profit impact"
          value={formatCurrency(custom.netProfitImpact)}
          icon={Wallet}
          accent={custom.netProfitImpact >= 0 ? "emerald" : "danger"}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Scenario builder */}
        <Card>
          <CardHeader>
            <CardTitle>Scenario builder</CardTitle>
            <CardDescription>Adjust levers to live-simulate a custom policy.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label htmlFor="window">Return window — {levers.returnWindowDays} days</Label>
              <div className="flex items-center gap-3">
                <input
                  id="window"
                  type="range"
                  min={7}
                  max={90}
                  step={1}
                  value={levers.returnWindowDays}
                  onChange={(e) =>
                    setLevers((l) => ({ ...l, returnWindowDays: clamp(num(e.target.value), 7, 90) }))
                  }
                  className="h-2 flex-1 cursor-pointer accent-electric"
                />
                <Input
                  type="number"
                  min={7}
                  max={90}
                  value={levers.returnWindowDays}
                  onChange={(e) =>
                    setLevers((l) => ({ ...l, returnWindowDays: clamp(num(e.target.value), 7, 90) }))
                  }
                  className="w-20"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="fee">
                Restocking fee — {Math.round(levers.restockingFeePercent * 100)}%
              </Label>
              <div className="flex items-center gap-3">
                <input
                  id="fee"
                  type="range"
                  min={0}
                  max={0.3}
                  step={0.01}
                  value={levers.restockingFeePercent}
                  onChange={(e) =>
                    setLevers((l) => ({ ...l, restockingFeePercent: clamp(num(e.target.value), 0, 0.3) }))
                  }
                  className="h-2 flex-1 cursor-pointer accent-electric"
                />
                <Input
                  type="number"
                  min={0}
                  max={0.3}
                  step={0.01}
                  value={levers.restockingFeePercent}
                  onChange={(e) =>
                    setLevers((l) => ({ ...l, restockingFeePercent: clamp(num(e.target.value), 0, 0.3) }))
                  }
                  className="w-20"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <Switch
                id="free"
                label="Free returns"
                checked={levers.freeReturns}
                onCheckedChange={(v) => setLevers((l) => ({ ...l, freeReturns: v }))}
              />
              <Switch
                id="exchange"
                label="Exchange-first"
                checked={levers.exchangeFirst}
                onCheckedChange={(v) => setLevers((l) => ({ ...l, exchangeFirst: v }))}
              />
            </div>

            <div>
              <Label>Load a preset strategy</Label>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <Button
                    key={p.name}
                    variant="secondary"
                    size="sm"
                    onClick={() => setLevers(p.levers)}
                  >
                    {p.name}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Preset impact chart */}
        <Card>
          <CardHeader>
            <CardTitle>Preset net-profit impact</CardTitle>
            <CardDescription>Estimated annual net profit impact per preset strategy.</CardDescription>
          </CardHeader>
          <CardContent>
            <PolicyImpactChart data={chartData} />
          </CardContent>
        </Card>
      </div>

      {/* Ranked comparison table */}
      <div className="mt-4">
        <PolicySimulatorPanel results={rankedPresets} baselineReturnRate={baseline.baselineReturnRate} />
      </div>

      {/* AI recommendation + draft policy */}
      {best && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <AIRecommendationPanel
            rec={{
              title: "Policy recommendation",
              riskLevel: best.netProfitImpact >= 0 ? "low" : "high",
              confidence: 0.66,
              summary: `Best modeled strategy: ${best.scenarioName} at ${formatCurrency(
                best.netProfitImpact,
              )} net profit impact. Free returns improve conversion but raise return rate; exchange-first and inspection-before-refund protect margin in high-return categories.`,
              findings: rankedPresets.slice(0, 4).map(
                (r) =>
                  `${r.scenarioName}: ${formatPercent(r.conversionImpact, { signed: true })} conv, ${formatCurrency(
                    r.netProfitImpact,
                  )} profit`,
              ),
              actions: [
                `Adopt "${best.scenarioName}" as the default policy baseline.`,
                "Offer free exchanges to protect conversion on accessories and apparel.",
                "Apply paid refunds and inspection-before-refund on high-return categories such as formalwear.",
                "Reserve instant refunds for low-risk, low-value orders only.",
              ],
              assumptions: [
                "Annualized from the demo window (×2).",
                "Heuristic response model: free returns lift conversion and returns; restocking fees suppress returns and add fee revenue; exchange-first reduces net refunds.",
              ],
              disclaimer:
                "Deterministic what-if estimates, not a forecast. Pilot policy changes on a segment before a full rollout.",
            }}
          />
          <Card>
            <CardHeader>
              <CardTitle>Draft policy — {best.scenarioName}</CardTitle>
              <CardDescription>Editable starting point for the best modeled scenario.</CardDescription>
            </CardHeader>
            <CardContent>
              <EditableDraftBox title="Draft return policy" value={draftPolicyText(best, baseline)} rows={12} />
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
