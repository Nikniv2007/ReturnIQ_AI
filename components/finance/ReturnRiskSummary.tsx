"use client";

import * as React from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { RiskScoreResult } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { RiskMeter } from "@/components/dashboard/RiskMeter";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

export interface ReturnRiskSummaryProps {
  result: RiskScoreResult;
  expectedProfitAfterReturn: number;
  returnAdjustedMargin: number; // fraction
  baselineMargin: number; // fraction
  expected: {
    refundCost: number;
    returnShipping: number;
    restocking: number;
    resaleRecovery: number;
    trueMargin: number; // fraction
  };
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "danger" | "emerald" | "neutral";
}) {
  return (
    <div className="rounded-lg border border-surface-border bg-surface-raised/40 p-3">
      <p className="stat-label">{label}</p>
      <p
        className={cn(
          "mt-1 tabular text-sm font-semibold",
          accent === "danger" && "text-danger",
          accent === "emerald" && "text-emerald",
          (!accent || accent === "neutral") && "text-ink-primary",
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function ReturnRiskSummary({
  result,
  expectedProfitAfterReturn,
  returnAdjustedMargin,
  baselineMargin,
  expected,
}: ReturnRiskSummaryProps) {
  const marginDrop = baselineMargin - returnAdjustedMargin;
  const profitPositive = expectedProfitAfterReturn >= 0;

  return (
    <Card raised>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CardTitle>Return Risk Score</CardTitle>
          <RiskBadge level={result.riskLevel} score={result.score} showScore />
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Headline score */}
        <div className="flex items-end gap-4">
          <div>
            <span className="tabular text-4xl font-semibold tracking-tight text-ink-primary">
              {result.score}
            </span>
            <span className="text-lg text-ink-muted">/100</span>
          </div>
          <div className="flex-1 pb-1">
            <RiskMeter score={result.score} label="Return likelihood" />
          </div>
        </div>

        {/* Profit + margin impact */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-surface-border bg-surface-raised/40 p-3">
            <p className="stat-label">Expected profit after returns</p>
            <p
              className={cn(
                "mt-1 flex items-center gap-1 tabular text-lg font-semibold",
                profitPositive ? "text-emerald" : "text-danger",
              )}
            >
              {profitPositive ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              {formatCurrency(expectedProfitAfterReturn)}
            </p>
          </div>
          <div className="rounded-lg border border-surface-border bg-surface-raised/40 p-3">
            <p className="stat-label">Return-adjusted margin</p>
            <p className="mt-1 flex items-baseline gap-1.5 text-lg font-semibold text-ink-primary">
              <span className="tabular text-ink-muted line-through decoration-ink-faint">
                {formatPercent(baselineMargin)}
              </span>
              <span className="tabular">→</span>
              <span className={cn("tabular", marginDrop > 0.001 ? "text-danger" : "text-emerald")}>
                {formatPercent(returnAdjustedMargin)}
              </span>
            </p>
          </div>
        </div>

        {/* Expected cost breakdown */}
        <div>
          <p className="stat-label mb-2">Expected cost breakdown (probability-weighted)</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Refund" value={formatCurrency(expected.refundCost)} accent="danger" />
            <Stat
              label="Return shipping"
              value={formatCurrency(expected.returnShipping)}
              accent="danger"
            />
            <Stat label="Restocking" value={formatCurrency(expected.restocking)} accent="danger" />
            <Stat
              label="Resale recovery"
              value={formatCurrency(expected.resaleRecovery)}
              accent="emerald"
            />
            <Stat label="True margin" value={formatPercent(expected.trueMargin)} />
          </div>
        </div>

        {/* Drivers */}
        {result.topDrivers.length > 0 && (
          <div>
            <p className="stat-label mb-2">Main risk drivers</p>
            <ul className="space-y-1.5">
              {result.topDrivers.map((d, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-ink-secondary">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-amber" />
                    {d.label}
                    {d.detail && <span className="text-xs text-ink-muted">· {d.detail}</span>}
                  </span>
                  <span className="tabular text-xs font-semibold text-ink-muted">
                    +{Math.round(d.weight)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommended action */}
        <div className="rounded-lg border border-electric/25 bg-electric/5 p-3">
          <p className="stat-label mb-1 text-electric">Recommended action</p>
          <p className="text-sm text-ink-secondary">{result.recommendedAction}</p>
        </div>
      </CardContent>
    </Card>
  );
}
