"use client";

import * as React from "react";
import { Users, PiggyBank, Trophy, TrendingDown, Flag } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { CustomerProfitabilityMatrix } from "@/components/charts/CustomerProfitabilityMatrix";
import { CustomerProfitabilityTable } from "@/components/finance/CustomerProfitabilityTable";
import { AIInsightPanel } from "@/components/ai/AIInsightPanel";
import { buildContextForTask } from "@/lib/ai/actions";
import { useDataset } from "@/lib/data/store";
import { computePortfolioMetrics } from "@/lib/finance/portfolio";
import {
  summarizeCustomerBase,
  type CustomerProfitabilitySummary,
  type ProfitabilityQuadrant,
} from "@/lib/finance/customerProfitability";
import type { Customer } from "@/lib/types";
import { formatCompactCurrency, formatCurrency, formatNumber } from "@/lib/utils/formatters";

type FilterKey =
  | "all"
  | "champion"
  | "growth"
  | "watch"
  | "drain"
  | "serial"
  | "instant"
  | "inspection";

const FILTER_TABS: { value: FilterKey; label: string }[] = [
  { value: "all", label: "All" },
  { value: "champion", label: "Champions" },
  { value: "growth", label: "Growth" },
  { value: "watch", label: "Watch" },
  { value: "drain", label: "Drain" },
  { value: "serial", label: "Serial returners" },
  { value: "instant", label: "Instant-refund-eligible" },
  { value: "inspection", label: "Inspection-first" },
];

const QUADRANT_META: Record<ProfitabilityQuadrant, { label: string; color: string }> = {
  champion: { label: "Champions", color: "text-emerald" },
  growth: { label: "Growth", color: "text-electric" },
  watch: { label: "Watch", color: "text-amber" },
  drain: { label: "Margin drain", color: "text-danger" },
};

export default function CustomerProfitabilityPage() {
  const { data } = useDataset();

  const grossMargin = React.useMemo(() => computePortfolioMetrics(data).grossMargin, [data]);

  const summary = React.useMemo(
    () => summarizeCustomerBase(data.customers, { averageMargin: grossMargin }),
    [data.customers, grossMargin],
  );

  const customerById = React.useMemo(() => {
    const map = new Map<string, Customer>();
    for (const c of data.customers) map.set(c.id, c);
    return map;
  }, [data.customers]);

  const riskByCustomer = React.useMemo(
    () => Object.fromEntries(data.customers.map((c) => [c.id, c.riskScore])),
    [data.customers],
  );

  const [filter, setFilter] = React.useState<FilterKey>("all");

  const filtered = React.useMemo<CustomerProfitabilitySummary[]>(() => {
    const isQuadrant = (q: ProfitabilityQuadrant) => summary.summaries.filter((s) => s.quadrant === q);
    switch (filter) {
      case "champion":
        return isQuadrant("champion");
      case "growth":
        return isQuadrant("growth");
      case "watch":
        return isQuadrant("watch");
      case "drain":
        return isQuadrant("drain");
      case "serial":
        return summary.summaries.filter(
          (s) => customerById.get(s.customerId)?.segment === "serial_returner",
        );
      case "instant":
        return summary.summaries.filter(
          (s) =>
            (riskByCustomer[s.customerId] ?? 100) <= 45 &&
            (s.quadrant === "champion" || s.quadrant === "growth"),
        );
      case "inspection":
        return summary.summaries.filter((s) => s.flaggedForReview);
      default:
        return summary.summaries;
    }
  }, [filter, summary.summaries, customerById, riskByCustomer]);

  return (
    <AppShell>
      <PageHeader
        title="Customer Profitability Engine"
        description="True return-adjusted contribution per customer, and which accounts quietly destroy margin after refunds, discounts, support, and refund shipping."
        icon={Users}
      />

      {/* Metric cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Total contribution"
          value={formatCompactCurrency(summary.totalContribution)}
          icon={PiggyBank}
          accent="emerald"
        />
        <MetricCard
          label="Champions"
          value={formatNumber(summary.buckets.champion.length)}
          icon={Trophy}
          accent="emerald"
        />
        <MetricCard
          label="Margin drain"
          value={formatNumber(summary.buckets.drain.length)}
          icon={TrendingDown}
          accent="danger"
        />
        <MetricCard
          label="Flagged for review"
          value={formatNumber(summary.flaggedCount)}
          icon={Flag}
          accent="amber"
        />
      </div>

      {/* Matrix + segment breakdown */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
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
            <CardDescription>Count and contribution by quadrant.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(Object.keys(summary.buckets) as ProfitabilityQuadrant[]).map((key) => {
              const list = summary.buckets[key];
              const contribution = list.reduce((a, s) => a + s.contribution, 0);
              return (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/40 px-3 py-2"
                >
                  <span className={`text-sm font-medium ${QUADRANT_META[key].color}`}>
                    {QUADRANT_META[key].label}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="tabular text-xs text-ink-muted">{formatCurrency(contribution)}</span>
                    <span className="tabular text-sm font-semibold text-ink-primary">{list.length}</span>
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Filter tabs + table */}
      <div className="mt-6 space-y-3">
        <Tabs
          tabs={FILTER_TABS}
          value={filter}
          onValueChange={(v) => setFilter(v as FilterKey)}
        />
        <CustomerProfitabilityTable summaries={filtered} riskByCustomer={riskByCustomer} />
      </div>

      <div className="mt-6">
        <AIInsightPanel
          task="customer_profitability_summary"
          title="AI Customer Profitability Summary"
          context={buildContextForTask("customer_profitability_summary", data)}
        />
      </div>
    </AppShell>
  );
}
