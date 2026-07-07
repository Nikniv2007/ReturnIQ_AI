import * as React from "react";
import type { RiskLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

function levelFor(score: number): RiskLevel {
  if (score <= 30) return "low";
  if (score <= 55) return "medium";
  if (score <= 75) return "high";
  return "critical";
}

const barColor: Record<RiskLevel, string> = {
  low: "bg-emerald",
  medium: "bg-amber",
  high: "bg-risk-high",
  critical: "bg-danger",
};

/**
 * Horizontal risk meter, 0..100, with a segmented low→critical scale and a
 * marker at the current score.
 */
export function RiskMeter({
  score,
  label,
  className,
  compact = false,
}: {
  score: number;
  label?: string;
  className?: string;
  compact?: boolean;
}) {
  const s = Math.max(0, Math.min(100, score));
  const level = levelFor(s);

  return (
    <div className={cn("w-full", className)}>
      {(label || !compact) && (
        <div className="mb-1.5 flex items-center justify-between">
          <span className="stat-label">{label ?? "Risk score"}</span>
          <span className={cn("tabular text-xs font-semibold", `text-risk-${level}`)}>
            {Math.round(s)}/100
          </span>
        </div>
      )}
      <div className="relative h-2 overflow-hidden rounded-full bg-surface-hover">
        {/* segmented backdrop */}
        <div className="absolute inset-0 flex opacity-20">
          <div className="h-full flex-[30] bg-emerald" />
          <div className="h-full flex-[25] bg-amber" />
          <div className="h-full flex-[20] bg-risk-high" />
          <div className="h-full flex-[25] bg-danger" />
        </div>
        <div
          className={cn("relative h-full rounded-full transition-all", barColor[level])}
          style={{ width: `${s}%` }}
        />
      </div>
    </div>
  );
}
