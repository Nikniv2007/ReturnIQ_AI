import { Sparkles } from "lucide-react";
import type { BriefingPayload } from "@/lib/ai/schemas";
import type { RiskLevel } from "@/lib/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { DisclaimerBox } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";

export function ReturnCommandBriefing({
  briefing,
  notice,
}: {
  briefing: BriefingPayload;
  notice?: string;
}) {
  return (
    <Card raised>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet/15 ring-1 ring-violet/30">
              <Sparkles className="h-4 w-4 text-violet" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink-primary">AI Return Command Briefing</p>
              <p className="text-xs text-ink-muted">Deterministic analysis of this period</p>
            </div>
          </div>
          {notice && <Badge variant="amber">Demo recommendation</Badge>}
        </div>
        <p className="mt-2 text-sm text-ink-secondary">{briefing.headline}</p>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {briefing.findings.map((f, i) => (
          <div
            key={i}
            className="flex items-start gap-3 rounded-lg border border-surface-border bg-surface-card/60 p-3"
          >
            <RiskBadge level={f.severity as RiskLevel} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink-primary">{f.title}</p>
                {f.metric && (
                  <span className="shrink-0 text-xs font-semibold text-ink-secondary tabular">
                    {f.metric}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">{f.detail}</p>
            </div>
          </div>
        ))}
        {notice && <DisclaimerBox>{notice} {briefing.disclaimer}</DisclaimerBox>}
        {!notice && <DisclaimerBox>{briefing.disclaimer}</DisclaimerBox>}
      </CardContent>
    </Card>
  );
}
