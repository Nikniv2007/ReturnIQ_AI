import { Banknote } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getDemoDataset } from "@/lib/data/demoData";
import type { RefundDecision } from "@/lib/types";
import { formatNumber, humanize } from "@/lib/utils/formatters";

const DECISION_ORDER: RefundDecision[] = [
  "instant_refund",
  "refund_after_carrier_scan",
  "refund_after_inspection",
  "manual_review",
  "deny",
];

const decisionColor: Record<RefundDecision, string> = {
  instant_refund: "bg-emerald",
  refund_after_carrier_scan: "bg-electric",
  refund_after_inspection: "bg-amber",
  manual_review: "bg-danger",
  deny: "bg-danger",
};

export default function RefundDecisioningPage() {
  const data = getDemoDataset();
  const counts = DECISION_ORDER.map((d) => ({
    decision: d,
    count: data.returnRequests.filter((r) => r.recommendedDecision === d).length,
  }));
  const total = Math.max(1, data.returnRequests.length);

  return (
    <ModuleShell
      title="Instant Refund Decision Engine"
      description="Decide whether each refund should be issued instantly, after carrier scan, after inspection, or sent to manual review."
      icon={Banknote}
      metrics={[
        { label: "Instant-eligible", value: formatNumber(counts[0].count), accent: "emerald" },
        { label: "After carrier scan", value: formatNumber(counts[1].count), accent: "electric" },
        { label: "After inspection", value: formatNumber(counts[2].count), accent: "amber" },
        { label: "Manual review", value: formatNumber(counts[3].count), accent: "danger" },
      ]}
      capabilities={[
        { title: "Fraud-aware routing", description: "Combines fraud score, policy eligibility, resale value, and customer value." },
        { title: "CLV-sensitive", description: "Loyal high-value customers get lower friction within risk limits." },
        { title: "Threshold controls", description: "Instant-refund threshold and fraud tolerance are configurable." },
        { title: "Auditable", description: "Each decision shows the drivers behind it." },
      ]}
      disclaimer="Recommended refund-release timing, not a final eligibility decision. Review against your policy."
    >
      <Card>
        <CardHeader>
          <CardTitle>Recommended decision mix</CardTitle>
          <CardDescription>How current returns route across refund pathways.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {counts.map((c) => {
            const pct = (c.count / total) * 100;
            return (
              <div key={c.decision}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-ink-secondary">{humanize(c.decision)}</span>
                  <span className="tabular text-ink-primary">
                    {c.count} · {pct.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                  <div className={`h-full rounded-full ${decisionColor[c.decision]}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </ModuleShell>
  );
}
