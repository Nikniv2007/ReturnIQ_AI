import type { PortfolioMetrics } from "@/lib/finance/portfolio";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskMeter } from "@/components/dashboard/RiskMeter";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

/**
 * Executive status summary: how much gross revenue survives as net retained,
 * plus the erosion drivers as a single glanceable card.
 */
export function PortfolioStatusCard({ metrics }: { metrics: PortfolioMetrics }) {
  const retentionPct = metrics.totalSales > 0 ? metrics.netRetainedRevenue / metrics.totalSales : 0;
  const erosion = 1 - retentionPct;

  const rows = [
    { label: "Refunds issued", value: metrics.refundsIssued },
    { label: "Return shipping", value: metrics.returnShippingCost },
    { label: "Restocking labor", value: metrics.restockingCost },
    { label: "Fraud / abuse exposure", value: metrics.fraudExposure },
    { label: "Resale recovery", value: -metrics.recoveredResaleValue },
  ];

  return (
    <Card raised>
      <CardHeader>
        <CardTitle>Portfolio Retention</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="tabular text-3xl font-semibold tracking-tight text-emerald">
            {formatCurrency(metrics.netRetainedRevenue, "USD", { compact: true })}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Net retained of {formatCurrency(metrics.totalSales, "USD", { compact: true })} gross ·{" "}
            {formatPercent(retentionPct)} retained
          </p>
        </div>

        <RiskMeter score={erosion * 100} label="Revenue erosion after returns" />

        <div className="space-y-1.5 border-t border-surface-border pt-3">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between text-xs">
              <span className="text-ink-secondary">{r.label}</span>
              <span
                className={`tabular font-medium ${r.value < 0 ? "text-emerald" : "text-ink-primary"}`}
              >
                {r.value < 0 ? "+" : "−"}
                {formatCurrency(Math.abs(r.value))}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
