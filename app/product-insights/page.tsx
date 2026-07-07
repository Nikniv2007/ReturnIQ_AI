import { PackageSearch } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { getDemoDataset } from "@/lib/data/demoData";
import { buildProductLossRanking } from "@/lib/finance/portfolio";
import { riskLevelFromScore } from "@/lib/finance/riskScoring";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

export default function ProductInsightsPage() {
  const data = getDemoDataset();
  const losses = buildProductLossRanking(data).slice(0, 8);
  const pageIssues = data.products.filter((p) => p.productPageQualityScore < 62).length;
  const topLoss = losses[0];

  return (
    <ModuleShell
      title="Product Page Fixer & Insights"
      description="Find the product-page issues driving avoidable returns and the SKUs quietly destroying margin."
      icon={PackageSearch}
      metrics={[
        { label: "Top loss SKU", value: topLoss?.name ?? "—", accent: "danger" },
        { label: "Top SKU loss", value: formatCurrency(topLoss?.estimatedLoss ?? 0), accent: "danger" },
        { label: "Pages needing fixes", value: String(pageIssues), accent: "amber" },
        { label: "SKUs tracked", value: String(data.products.length), accent: "electric" },
      ]}
      capabilities={[
        { title: "Return-reason clusters", description: "Detects sizing, color, description, and quality clusters per SKU." },
        { title: "Review sentiment", description: "Blends negative-review signals with return reasons." },
        { title: "Page-quality scoring", description: "Flags weak imagery, missing specs, and absent size guides." },
        { title: "Fix recommendations", description: "Prioritizes the changes most likely to cut avoidable returns." },
      ]}
      disclaimer="Estimates of avoidable-return potential. Validate with A/B tests before large catalog changes."
    >
      <Card>
        <CardHeader>
          <CardTitle>Return-loss leaderboard</CardTitle>
          <CardDescription>Products ranked by estimated return-driven margin loss.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {losses.map((l) => (
            <div
              key={l.productId}
              className="flex items-center gap-4 rounded-lg border border-surface-border bg-surface-raised/40 p-3"
            >
              <div className="w-44 shrink-0">
                <p className="truncate text-sm font-medium text-ink-primary">{l.name}</p>
                <p className="text-xs text-ink-muted">{l.category}</p>
              </div>
              <span className="w-24 text-right text-xs text-ink-secondary">
                {formatPercent(l.returnRate)} return
              </span>
              <span className="w-20 text-right text-xs text-ink-secondary">{l.returnCount} returns</span>
              <span className="flex-1 text-right text-sm font-semibold text-danger tabular">
                −{formatCurrency(l.estimatedLoss)}
              </span>
              <RiskBadge level={riskLevelFromScore(Math.min(100, l.returnRate * 220))} />
            </div>
          ))}
        </CardContent>
      </Card>
    </ModuleShell>
  );
}
