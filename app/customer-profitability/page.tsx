import { Users } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CustomerProfitabilityMatrix } from "@/components/charts/CustomerProfitabilityMatrix";
import { getDemoDataset } from "@/lib/data/demoData";
import { summarizeCustomerBase } from "@/lib/finance/customerProfitability";
import { formatCompactCurrency, formatNumber } from "@/lib/utils/formatters";

const quadrantLabels: Record<string, { label: string; color: string }> = {
  champion: { label: "Champions", color: "text-emerald" },
  growth: { label: "Growth", color: "text-electric" },
  watch: { label: "Watch", color: "text-amber" },
  drain: { label: "Margin drain", color: "text-danger" },
};

export default function CustomerProfitabilityPage() {
  const data = getDemoDataset();
  const summary = summarizeCustomerBase(data.customers, { averageMargin: 0.45 });
  const riskByCustomer = Object.fromEntries(data.customers.map((c) => [c.id, c.riskScore]));

  return (
    <ModuleShell
      title="Customer Profitability Engine"
      description="See true return-adjusted contribution per customer, and which accounts quietly destroy margin."
      icon={Users}
      metrics={[
        { label: "Total contribution", value: formatCompactCurrency(summary.totalContribution), accent: "emerald" },
        { label: "Flagged for review", value: formatNumber(summary.flaggedCount), accent: "danger" },
        { label: "Negative-contribution", value: formatNumber(summary.negativeContributionCount), accent: "amber" },
        { label: "Champions", value: formatNumber(summary.buckets.champion.length), accent: "emerald" },
      ]}
      capabilities={[
        { title: "Return-adjusted contribution", description: "Nets refunds, return shipping, support, and chargeback losses." },
        { title: "Profitability × risk matrix", description: "Buckets customers into champions, growth, watch, and drain." },
        { title: "Refund posture", description: "Recommends instant vs reviewed refunds by customer value." },
        { title: "CLV protection", description: "Protects high-value accounts while gating risky ones." },
      ]}
      disclaimer="Profitability scores are estimates from demo history. Not eligibility or credit decisions."
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profitability × Risk matrix</CardTitle>
            <CardDescription>Bubble size ≈ contribution magnitude.</CardDescription>
          </CardHeader>
          <CardContent>
            <CustomerProfitabilityMatrix summaries={summary.summaries} riskByCustomer={riskByCustomer} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Segment breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(summary.buckets).map(([key, list]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2"
              >
                <span className={`text-sm font-medium ${quadrantLabels[key].color}`}>
                  {quadrantLabels[key].label}
                </span>
                <span className="tabular text-sm text-ink-primary">{list.length}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </ModuleShell>
  );
}
