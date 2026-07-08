import * as React from "react";
import { Sparkles } from "lucide-react";
import type { RiskLevel, ScoreDriver } from "@/lib/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { DisclaimerBox } from "@/components/ui/states";
import { AIConfidenceBadge } from "@/components/ai/AIConfidenceBadge";
import { ActionPlanList } from "@/components/ai/ActionPlanList";
import { AssumptionsList } from "@/components/ai/AssumptionsList";

export interface AIRecommendationView {
  title: string;
  riskLevel: RiskLevel;
  confidence: number; // 0..1
  summary: string;
  drivers?: ScoreDriver[];
  findings?: string[];
  actions: string[];
  assumptions?: string[];
  disclaimer: string;
  notice?: string;
}

/**
 * Deterministic recommendation panel. In Part 2 the content is produced by the
 * deterministic engine; live AI narration plugs in at Part 3 behind the same
 * view contract.
 */
export function AIRecommendationPanel({ rec }: { rec: AIRecommendationView }) {
  const findings = rec.findings ?? rec.drivers?.map((d) => (d.detail ? `${d.label}: ${d.detail}` : d.label)) ?? [];
  return (
    <Card raised>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet/15 ring-1 ring-violet/30">
              <Sparkles className="h-4 w-4 text-violet" />
            </div>
            <p className="text-sm font-semibold text-ink-primary">{rec.title}</p>
          </div>
          <div className="flex items-center gap-2">
            <AIConfidenceBadge confidence={rec.confidence} />
            <RiskBadge level={rec.riskLevel} />
          </div>
        </div>
        <p className="mt-2 text-sm text-ink-secondary">{rec.summary}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {findings.length > 0 && (
          <div>
            <p className="stat-label mb-2">Key findings</p>
            <ul className="space-y-1.5">
              {findings.map((f, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink-secondary">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}
        <ActionPlanList actions={rec.actions} />
        {rec.assumptions && rec.assumptions.length > 0 && <AssumptionsList assumptions={rec.assumptions} />}
        <DisclaimerBox>
          {rec.notice ? `${rec.notice} ` : ""}
          {rec.disclaimer}
        </DisclaimerBox>
      </CardContent>
    </Card>
  );
}
