import { TrendingDown } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { RiskMeter } from "@/components/dashboard/RiskMeter";
import { getDemoDataset } from "@/lib/data/demoData";
import { computePortfolioMetrics } from "@/lib/finance/portfolio";
import { riskLevelFromScore } from "@/lib/finance/riskScoring";
import { formatPercent, formatNumber, formatCurrency, humanize } from "@/lib/utils/formatters";

export default function ReturnRiskPage() {
  const data = getDemoDataset();
  const m = computePortfolioMetrics(data);

  const scored = [...data.returnRequests]
    .sort((a, b) => b.returnRiskScore - a.returnRiskScore)
    .slice(0, 8)
    .map((r) => ({
      r,
      product: data.products.find((p) => p.id === r.productId),
      customer: data.customers.find((c) => c.id === r.customerId),
    }));

  return (
    <ModuleShell
      title="Return Risk Predictor"
      description="Estimate which orders and products are most likely to be returned, and why."
      icon={TrendingDown}
      metrics={[
        { label: "Predicted returns", value: formatNumber(m.predictedReturns), accent: "amber" },
        { label: "Portfolio return rate", value: formatPercent(m.returnRate), accent: "amber" },
        { label: "SKUs above threshold", value: formatNumber(m.productsAboveThreshold), accent: "danger" },
        { label: "High-risk categories", value: "Formalwear, Footwear", accent: "danger" },
      ]}
      capabilities={[
        { title: "Order-level scoring", description: "Category, customer, page-quality, fit and discount signals combined into a 0–100 score." },
        { title: "Driver explanations", description: "Every score exposes its top contributing drivers." },
        { title: "Exchange-first nudges", description: "Recommend sizing guidance and exchange messaging on high-risk orders." },
        { title: "Variant heat", description: "Isolate return risk down to size/color variants." },
      ]}
      disclaimer="Return-risk scores are estimates from historical patterns. Not a guarantee of outcome."
    >
      <Card>
        <CardHeader>
          <CardTitle>Highest return-risk returns in flight</CardTitle>
          <CardDescription>Ranked by deterministic return-risk score.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {scored.map(({ r, product, customer }) => (
            <div
              key={r.id}
              className="flex items-center gap-4 rounded-lg border border-surface-border bg-surface-raised/40 p-3"
            >
              <div className="w-40 shrink-0">
                <p className="truncate text-sm font-medium text-ink-primary">{product?.name}</p>
                <p className="text-xs text-ink-muted">{customer?.name}</p>
              </div>
              <div className="flex-1">
                <RiskMeter score={r.returnRiskScore} compact />
              </div>
              <span className="w-28 text-right text-xs text-ink-secondary">{humanize(r.reason)}</span>
              <span className="w-20 text-right text-xs font-semibold text-ink-primary tabular">
                {formatCurrency(r.requestedRefundAmount)}
              </span>
              <RiskBadge level={riskLevelFromScore(r.returnRiskScore)} />
            </div>
          ))}
        </CardContent>
      </Card>
    </ModuleShell>
  );
}
