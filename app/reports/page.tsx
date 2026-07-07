import { FileBarChart } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ReturnAdjustedRevenueWaterfall } from "@/components/charts/ReturnAdjustedRevenueWaterfall";
import { getDemoDataset } from "@/lib/data/demoData";
import {
  computePortfolioMetrics,
  buildRevenueWaterfall,
  buildProductLossRanking,
} from "@/lib/finance/portfolio";
import { getCommandBriefing } from "@/lib/ai/actions";
import { formatCompactCurrency, formatCurrency, formatPercent } from "@/lib/utils/formatters";

export default function ReportsPage() {
  const data = getDemoDataset();
  const m = computePortfolioMetrics(data);
  const waterfall = buildRevenueWaterfall(m);
  const losses = buildProductLossRanking(data).slice(0, 5);
  const briefing = getCommandBriefing(data);

  return (
    <ModuleShell
      title="Weekly CFO Return Loss Report"
      description="Board-ready return economics: net retained revenue, erosion drivers, and the SKUs and customers moving the number."
      icon={FileBarChart}
      metrics={[
        { label: "Gross sales", value: formatCompactCurrency(m.totalSales), accent: "electric" },
        { label: "Net retained", value: formatCompactCurrency(m.netRetainedRevenue), accent: "emerald" },
        { label: "Return-adj. margin", value: formatPercent(m.returnAdjustedMargin), accent: "amber" },
        { label: "Fraud exposure", value: formatCompactCurrency(m.fraudExposure), accent: "danger" },
      ]}
      capabilities={[
        { title: "Executive summary", description: "The one number leadership cares about: retained revenue." },
        { title: "Erosion waterfall", description: "Where gross revenue leaks between sale and settlement." },
        { title: "Top movers", description: "SKUs and customers driving the loss this period." },
        { title: "Exportable", description: "CSV/PDF export lands in Part 2 for scheduled distribution." },
      ]}
      disclaimer="Illustrative report generated from demo data. Figures are not audited financials."
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Return-adjusted revenue bridge</CardTitle>
            <CardDescription>{briefing.payload.headline}</CardDescription>
          </CardHeader>
          <CardContent>
            <ReturnAdjustedRevenueWaterfall steps={waterfall} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top return-loss SKUs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {losses.map((l) => (
              <div key={l.productId} className="flex items-center justify-between text-sm">
                <span className="truncate text-ink-secondary">{l.name}</span>
                <span className="tabular font-semibold text-danger">−{formatCurrency(l.estimatedLoss)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </ModuleShell>
  );
}
