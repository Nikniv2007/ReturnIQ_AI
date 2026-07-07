import * as React from "react";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export interface MetricCardProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  sublabel?: string;
  delta?: { value: string; direction: "up" | "down"; good?: boolean };
  accent?: "electric" | "emerald" | "amber" | "danger" | "violet" | "neutral";
  className?: string;
}

const accentRing: Record<NonNullable<MetricCardProps["accent"]>, string> = {
  electric: "text-electric",
  emerald: "text-emerald",
  amber: "text-amber",
  danger: "text-danger",
  violet: "text-violet",
  neutral: "text-ink-secondary",
};

export function MetricCard({
  label,
  value,
  icon: Icon,
  sublabel,
  delta,
  accent = "neutral",
  className,
}: MetricCardProps) {
  const deltaGood = delta?.good ?? delta?.direction === "up";
  return (
    <Card className={cn("p-4", className)}>
      <div className="flex items-start justify-between">
        <span className="stat-label">{label}</span>
        {Icon && <Icon className={cn("h-4 w-4", accentRing[accent])} />}
      </div>
      <div className="mt-2 flex items-end gap-2">
        <span className="tabular text-2xl font-semibold tracking-tight text-ink-primary">
          {value}
        </span>
        {delta && (
          <span
            className={cn(
              "mb-1 inline-flex items-center gap-0.5 text-xs font-medium",
              deltaGood ? "text-emerald" : "text-danger",
            )}
          >
            {delta.direction === "up" ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {delta.value}
          </span>
        )}
      </div>
      {sublabel && <p className="mt-1 text-xs text-ink-muted">{sublabel}</p>}
    </Card>
  );
}
