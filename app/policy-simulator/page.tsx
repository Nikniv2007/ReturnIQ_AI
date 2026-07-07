import { SlidersHorizontal } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PolicyImpactChart } from "@/components/charts/PolicyImpactChart";
import { getDemoDataset } from "@/lib/data/demoData";
import { computePortfolioMetrics } from "@/lib/finance/portfolio";
import { rankPolicyScenarios, scenarioToLevers, type PolicyBaseline } from "@/lib/finance/policySimulator";
import { formatCompactCurrency } from "@/lib/utils/formatters";

export default function PolicySimulatorPage() {
  const data = getDemoDataset();
  const m = computePortfolioMetrics(data);

  const baseline: PolicyBaseline = {
    annualRevenue: m.totalSales * 2, // annualize the demo window
    averageMargin: m.grossMargin,
    annualReturnCost: (m.refundsIssued + m.returnShippingCost + m.restockingCost) * 2,
    baselineReturnRate: m.returnRate,
  };

  const results = rankPolicyScenarios(
    baseline,
    data.policyScenarios.map(scenarioToLevers),
  );
  const best = results[0];

  return (
    <ModuleShell
      title="Return Policy Simulator"
      description="Model the profit impact of return-policy changes — windows, free returns, restocking fees, and exchange-first — before you ship them."
      icon={SlidersHorizontal}
      metrics={[
        { label: "Scenarios modeled", value: String(results.length), accent: "electric" },
        { label: "Best scenario impact", value: formatCompactCurrency(best?.netProfitImpact ?? 0), accent: "emerald" },
        { label: "Baseline return rate", value: `${(baseline.baselineReturnRate * 100).toFixed(1)}%`, accent: "amber" },
        { label: "Annualized return cost", value: formatCompactCurrency(baseline.annualReturnCost), accent: "danger" },
      ]}
      capabilities={[
        { title: "What-if levers", description: "Window length, free vs paid returns, restocking fee, exchange-first, exclusions." },
        { title: "Category-aware", description: "Model policies that differ by category to protect fragile margins." },
        { title: "Signed profit impact", description: "Nets conversion uplift against added return cost and fee revenue." },
        { title: "Scenario ranking", description: "Ranks candidate policies by estimated net profit impact." },
      ]}
      disclaimer="Policy impacts use documented response assumptions. Treat as directional, not guaranteed."
    >
      <Card>
        <CardHeader>
          <CardTitle>Scenario profit impact</CardTitle>
          <CardDescription>{best?.summary}</CardDescription>
        </CardHeader>
        <CardContent>
          <PolicyImpactChart
            data={results.map((r) => ({ name: r.scenarioName.split(",")[0], profitImpact: r.netProfitImpact }))}
          />
        </CardContent>
      </Card>
    </ModuleShell>
  );
}
