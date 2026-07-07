import * as React from "react";
import type { RiskLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

const config: Record<RiskLevel, { label: string; cls: string; dot: string }> = {
  low: { label: "Low", cls: "border-emerald/30 bg-emerald/10 text-emerald", dot: "bg-emerald" },
  medium: { label: "Medium", cls: "border-amber/30 bg-amber/10 text-amber", dot: "bg-amber" },
  high: { label: "High", cls: "border-risk-high/30 bg-risk-high/10 text-risk-high", dot: "bg-risk-high" },
  critical: { label: "Critical", cls: "border-danger/40 bg-danger/15 text-danger", dot: "bg-danger" },
};

export function RiskBadge({
  level,
  score,
  showScore = false,
  className,
}: {
  level: RiskLevel;
  score?: number;
  showScore?: boolean;
  className?: string;
}) {
  const c = config[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        c.cls,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", c.dot)} />
      {c.label}
      {showScore && score != null && <span className="tabular opacity-80">· {Math.round(score)}</span>}
    </span>
  );
}
