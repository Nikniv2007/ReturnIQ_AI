import { Workflow, Zap } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getDemoDataset } from "@/lib/data/demoData";
import { computePortfolioMetrics } from "@/lib/finance/portfolio";
import { formatNumber } from "@/lib/utils/formatters";

const rules = [
  { name: "Auto-approve instant refunds", condition: "Order ≤ $120, fraud score < 31, within policy", action: "Issue instant refund", enabled: true },
  { name: "Hold high-value refunds", condition: "Refund > $150 or condition-sensitive SKU", action: "Route to inspection", enabled: true },
  { name: "Manual review on abuse signals", condition: "Fraud score ≥ 56 or empty-box / not-received claim", action: "Send to manual review", enabled: true },
  { name: "Exchange-first for apparel", condition: "Category = Apparel/Footwear, reason = sizing", action: "Offer exchange before refund", enabled: false },
  { name: "Liquidate low-recovery returns", condition: "Best route recovery < $5", action: "Route to liquidation", enabled: false },
];

export default function AutomationPage() {
  const data = getDemoDataset();
  const m = computePortfolioMetrics(data);
  const autoEligible = data.returnRequests.filter((r) => r.recommendedDecision === "instant_refund").length;

  return (
    <ModuleShell
      title="Automation Rules"
      description="Codify refund and inventory decisions into rules that run on the deterministic engine — with humans in the loop on risky actions."
      icon={Workflow}
      metrics={[
        { label: "Active rules", value: String(rules.filter((r) => r.enabled).length), accent: "emerald" },
        { label: "Auto-refund eligible", value: formatNumber(autoEligible), accent: "electric" },
        { label: "Manual-review gated", value: formatNumber(m.customersFlagged), accent: "danger" },
        { label: "Draft rules", value: String(rules.filter((r) => !r.enabled).length), accent: "amber" },
      ]}
      capabilities={[
        { title: "Deterministic triggers", description: "Rules fire on engine scores, not model guesses." },
        { title: "Human-in-the-loop", description: "Risky actions always require review before executing." },
        { title: "Route inventory", description: "Auto-route clearly-graded returns to their best disposition." },
        { title: "Audit trail", description: "Every automated action is logged with its drivers." },
      ]}
      disclaimer="Automation executes your configured policy. You remain responsible for outcomes and compliance."
    >
      <Card>
        <CardHeader>
          <CardTitle>Rule library</CardTitle>
          <CardDescription>Preview of the rules engine shipping in Part 2.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {rules.map((rule) => (
            <div
              key={rule.name}
              className="flex items-center gap-4 rounded-lg border border-surface-border bg-surface-raised/40 p-3"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric/10 text-electric">
                <Zap className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink-primary">{rule.name}</p>
                <p className="text-xs text-ink-muted">
                  <span className="text-ink-secondary">If</span> {rule.condition} →{" "}
                  <span className="text-ink-secondary">then</span> {rule.action}
                </p>
              </div>
              <Badge variant={rule.enabled ? "emerald" : "neutral"}>
                {rule.enabled ? "Active" : "Draft"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </ModuleShell>
  );
}
