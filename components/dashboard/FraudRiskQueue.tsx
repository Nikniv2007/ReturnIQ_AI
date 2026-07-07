import { ArrowRight } from "lucide-react";
import type { FraudQueueItem } from "@/lib/finance/portfolio";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { formatCurrency } from "@/lib/utils/formatters";
import { DisclaimerBox } from "@/components/ui/states";

export function FraudRiskQueue({ items }: { items: FraudQueueItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fraud &amp; Abuse Risk Queue</CardTitle>
        <CardDescription>
          Prioritized returns with possible abuse indicators. Risk indicators only — not fraud
          determinations.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((item) => (
          <div
            key={item.returnId}
            className="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-raised/40 p-3 transition-colors hover:bg-surface-hover"
          >
            <div className="flex w-14 shrink-0 flex-col items-center">
              <span className="tabular text-lg font-semibold text-ink-primary">{item.riskScore}</span>
              <RiskBadge level={item.riskLevel} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium text-ink-primary">{item.customerName}</p>
                <span className="text-xs text-ink-faint">·</span>
                <span className="truncate text-xs text-ink-muted">{item.productName}</span>
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {item.reason} — <span className="text-ink-muted">{item.signalSummary}</span>
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular text-sm font-semibold text-ink-primary">
                {formatCurrency(item.orderValue)}
              </p>
              <p className="flex items-center justify-end gap-0.5 text-[11px] text-amber">
                {item.recommendedAction} <ArrowRight className="h-3 w-3" />
              </p>
            </div>
          </div>
        ))}
        <DisclaimerBox>
          Recommendations require human review before action. Not a final fraud determination.
        </DisclaimerBox>
      </CardContent>
    </Card>
  );
}
