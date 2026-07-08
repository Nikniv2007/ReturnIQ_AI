"use client";

import * as React from "react";
import { Sparkles, Loader2 } from "lucide-react";
import type { RiskLevel } from "@/lib/types";
import type { AITask } from "@/lib/ai/schemas";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { AIConfidenceBadge } from "@/components/ai/AIConfidenceBadge";
import { ActionPlanList } from "@/components/ai/ActionPlanList";
import { AssumptionsList } from "@/components/ai/AssumptionsList";
import { DisclaimerBox } from "@/components/ui/states";

interface AITaskResponse {
  data: Record<string, unknown>;
  provider: string;
  usedFallback: boolean;
  notice?: string;
}

/** Fetch an AI task from /api/ai. Always resolves (fallback on any failure). */
function useAIAction(task: AITask, context: Record<string, unknown>) {
  const [state, setState] = React.useState<{ loading: boolean; result: AITaskResponse | null; error: boolean }>({
    loading: true,
    result: null,
    error: false,
  });
  const contextKey = React.useMemo(() => JSON.stringify(context), [context]);

  React.useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: false }));
    fetch("/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ task, context: JSON.parse(contextKey) }),
    })
      .then((r) => r.json())
      .then((json: AITaskResponse) => {
        if (alive) setState({ loading: false, result: json, error: false });
      })
      .catch(() => {
        if (alive) setState({ loading: false, result: null, error: true });
      });
    return () => {
      alive = false;
    };
  }, [task, contextKey]);

  return state;
}

const asArray = (v: unknown): string[] => (Array.isArray(v) ? (v.filter((x) => typeof x === "string") as string[]) : []);
const asLevel = (v: unknown): RiskLevel =>
  v === "low" || v === "medium" || v === "high" || v === "critical" ? v : "medium";

/**
 * Versatile AI insight panel. Calls the API for `task` with deterministic
 * `context`, shows a loading state, then renders the structured result. Handles
 * RiskRecommendation and ExecutiveBrief shapes; always shows confidence,
 * assumptions, actions, disclaimer, and a fallback notice when AI is unavailable.
 */
export function AIInsightPanel({
  task,
  context,
  title = "AI Insight",
}: {
  task: AITask;
  context: Record<string, unknown>;
  title?: string;
}) {
  const { loading, result } = useAIAction(task, context);

  return (
    <Card raised>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet/15 ring-1 ring-violet/30">
              <Sparkles className="h-4 w-4 text-violet" />
            </div>
            <p className="text-sm font-semibold text-ink-primary">{title}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {result?.usedFallback && <Badge variant="amber">Demo recommendation</Badge>}
            {result && typeof result.data.confidence === "number" && (
              <AIConfidenceBadge confidence={result.data.confidence as number} />
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading || !result ? (
          <div className="flex items-center gap-2 py-6 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin" /> Generating analysis…
          </div>
        ) : (
          <PanelBody data={result.data} notice={result.usedFallback ? result.notice : undefined} />
        )}
      </CardContent>
    </Card>
  );
}

function PanelBody({ data, notice }: { data: Record<string, unknown>; notice?: string }) {
  const disclaimer = typeof data.disclaimer === "string" ? data.disclaimer : undefined;

  // ExecutiveBrief shape
  if (Array.isArray(data.topRisks)) {
    const risks = data.topRisks as { risk: string; financialImpact: string; urgency: string }[];
    return (
      <div className="space-y-4">
        {typeof data.summary === "string" && <p className="text-sm text-ink-secondary">{data.summary}</p>}
        <div>
          <p className="stat-label mb-2">Top risks</p>
          <ul className="space-y-1.5">
            {risks.map((r, i) => (
              <li key={i} className="flex items-start justify-between gap-2 text-sm">
                <span className="text-ink-secondary">
                  <span className="mr-1.5 inline-block"><RiskBadge level={urgencyToLevel(r.urgency)} /></span>
                  {r.risk}
                </span>
                <span className="shrink-0 text-xs text-ink-muted">{r.financialImpact}</span>
              </li>
            ))}
          </ul>
        </div>
        <ActionPlanList actions={asArray(data.recommendedDecisions)} title="Recommended decisions" />
        {asArray(data.nextSevenDays).length > 0 && <ActionPlanList actions={asArray(data.nextSevenDays)} title="Next 7 days" />}
        {disclaimer && <DisclaimerBox>{notice ? `${notice} ` : ""}{disclaimer}</DisclaimerBox>}
      </div>
    );
  }

  // RiskRecommendation shape
  const actions = Array.isArray(data.recommendedActions)
    ? (data.recommendedActions as { action: string }[]).map((a) => (typeof a === "string" ? a : a.action))
    : [];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <RiskBadge level={asLevel(data.riskLevel)} />
      </div>
      {typeof data.executiveSummary === "string" && <p className="text-sm text-ink-secondary">{data.executiveSummary}</p>}
      {asArray(data.keyFindings).length > 0 && (
        <div>
          <p className="stat-label mb-2">Key findings</p>
          <ul className="space-y-1.5">
            {asArray(data.keyFindings).map((f, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-secondary">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}
      <ActionPlanList actions={actions} />
      <AssumptionsList assumptions={asArray(data.assumptions)} />
      {asArray(data.risksIfIgnored).length > 0 && (
        <div>
          <p className="stat-label mb-2">Risks if ignored</p>
          <ul className="space-y-1">
            {asArray(data.risksIfIgnored).map((r, i) => (
              <li key={i} className="text-xs text-ink-muted">• {r}</li>
            ))}
          </ul>
        </div>
      )}
      {disclaimer && <DisclaimerBox>{notice ? `${notice} ` : ""}{disclaimer}</DisclaimerBox>}
    </div>
  );
}

function urgencyToLevel(urgency: string): RiskLevel {
  switch (urgency) {
    case "urgent":
      return "critical";
    case "high":
      return "high";
    case "low":
      return "low";
    default:
      return "medium";
  }
}
