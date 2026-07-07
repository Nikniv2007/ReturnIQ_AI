import { Gavel } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { StatusBadge } from "@/components/ui/states";
import { getDemoDataset } from "@/lib/data/demoData";
import { summarizeChargebacks } from "@/lib/finance/chargebackScoring";
import { formatCompactCurrency, formatCurrency, formatPercent, humanize } from "@/lib/utils/formatters";

export default function ChargebackDefensePage() {
  const data = getDemoDataset();
  const summary = summarizeChargebacks(data.chargebacks);

  return (
    <ModuleShell
      title="Chargeback Defense Builder"
      description="Estimate representment win probability, quantify exposure, and assemble the evidence to fight or accept each dispute."
      icon={Gavel}
      metrics={[
        { label: "Open disputes", value: String(summary.open), accent: "danger" },
        { label: "Total disputed", value: formatCompactCurrency(summary.totalAmount), accent: "amber" },
        { label: "Est. exposure", value: formatCompactCurrency(summary.totalExposure), accent: "danger" },
        { label: "Likely winnable", value: String(summary.winnable), accent: "emerald" },
      ]}
      capabilities={[
        { title: "Win-probability model", description: "Weights delivery proof, messages, policy acceptance, and evidence strength." },
        { title: "Exposure math", description: "Expected loss = amount × loss probability, per dispute." },
        { title: "Representment posture", description: "Fight, gather more evidence, or accept — with rationale." },
        { title: "Evidence checklist", description: "Assembles the records most likely to win representment." },
      ]}
      disclaimer="Estimates only — not legal advice or a payment-network guarantee. Follow your processor's rules."
    >
      <Card>
        <CardHeader>
          <CardTitle>Dispute queue</CardTitle>
          <CardDescription>Ranked by estimated exposure.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {summary.results.map(({ chargeback: cb, defense }) => {
            const customer = data.customers.find((c) => c.id === cb.customerId);
            return (
              <div
                key={cb.id}
                className="flex items-center gap-4 rounded-lg border border-surface-border bg-surface-raised/40 p-3"
              >
                <div className="w-40 shrink-0">
                  <p className="truncate text-sm font-medium text-ink-primary">{cb.chargebackNumber}</p>
                  <p className="text-xs text-ink-muted">{customer?.name}</p>
                </div>
                <span className="w-32 text-xs text-ink-secondary">{humanize(cb.reasonCode)}</span>
                <span className="w-24 text-right text-sm font-semibold text-ink-primary tabular">
                  {formatCurrency(cb.amount)}
                </span>
                <span className="w-24 text-right text-xs text-emerald">
                  {formatPercent(defense.winProbability)} win
                </span>
                <StatusBadge status={cb.status} />
                <RiskBadge level={defense.riskLevel} />
              </div>
            );
          })}
        </CardContent>
      </Card>
    </ModuleShell>
  );
}
