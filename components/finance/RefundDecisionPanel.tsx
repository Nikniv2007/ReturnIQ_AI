"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import type { RefundDecisionResult } from "@/lib/finance/riskScoring";
import { formatCurrency, formatNumber } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Refund-path vocabulary (the 10 options the engine can be mapped onto)      */
/* -------------------------------------------------------------------------- */

export type RefundPath =
  | "Instant refund"
  | "Refund after carrier scan"
  | "Refund after warehouse inspection"
  | "Exchange-first offer"
  | "Store credit"
  | "Partial refund"
  | "Replacement shipment"
  | "Repair/refurbish option"
  | "Manual review"
  | "Deny or escalate under policy";

export const REFUND_PATHS: readonly RefundPath[] = [
  "Instant refund",
  "Refund after carrier scan",
  "Refund after warehouse inspection",
  "Exchange-first offer",
  "Store credit",
  "Partial refund",
  "Replacement shipment",
  "Repair/refurbish option",
  "Manual review",
  "Deny or escalate under policy",
];

interface PathMeta {
  blurb: string;
  accent: "emerald" | "electric" | "amber" | "danger" | "violet";
  customerNote: string;
}

const PATH_META: Record<RefundPath, PathMeta> = {
  "Instant refund": {
    blurb: "Release the refund immediately — low risk, within policy and threshold.",
    accent: "emerald",
    customerNote: "Fastest resolution. Best experience for trusted, low-risk customers.",
  },
  "Refund after carrier scan": {
    blurb: "Release once the carrier scans the item into transit.",
    accent: "electric",
    customerNote: "Near-instant feel with a light verification step; minimal friction.",
  },
  "Refund after warehouse inspection": {
    blurb: "Hold the refund until inspection confirms condition and completeness.",
    accent: "amber",
    customerNote: "Adds a short wait; set expectations clearly to protect satisfaction.",
  },
  "Exchange-first offer": {
    blurb: "Offer a size/variant exchange before a cash refund to retain the sale.",
    accent: "violet",
    customerNote: "Keeps the customer in the product; frame as a helpful upgrade, not a barrier.",
  },
  "Store credit": {
    blurb: "Offer store credit to retain revenue while limiting cash-out risk.",
    accent: "violet",
    customerNote: "Reasonable for mid-risk cases; pair with a small goodwill sweetener.",
  },
  "Partial refund": {
    blurb: "Refund a portion reflecting reduced resale value or missing components.",
    accent: "amber",
    customerNote: "Explain the deduction transparently to avoid disputes.",
  },
  "Replacement shipment": {
    blurb: "Ship a replacement for damaged, defective, or wrong-item cases.",
    accent: "electric",
    customerNote: "Strong recovery experience when the issue is clearly our fault.",
  },
  "Repair/refurbish option": {
    blurb: "Route to repair/refurbish where recovery beats a full refund.",
    accent: "amber",
    customerNote: "Offer as a faster or value-add alternative where appropriate.",
  },
  "Manual review": {
    blurb: "Route to manual review — verify evidence and policy before releasing funds.",
    accent: "danger",
    customerNote: "Communicate a standard review timeline; avoid any accusatory language.",
  },
  "Deny or escalate under policy": {
    blurb: "Recommend denial or escalation under policy; document the rationale.",
    accent: "danger",
    customerNote: "Provide a clear reason and an appeal path to keep the interaction fair.",
  },
};

const FALLBACK_META: PathMeta = {
  blurb: "Recommended refund-release path.",
  accent: "electric",
  customerNote: "Review against your policy before communicating to the customer.",
};

const accentText: Record<PathMeta["accent"], string> = {
  emerald: "text-emerald",
  electric: "text-electric",
  amber: "text-amber",
  danger: "text-danger",
  violet: "text-violet",
};

/* -------------------------------------------------------------------------- */

export interface RefundFinancials {
  refundLoss: number;
  goodwillValue: number;
  fraudExposure: number;
  resaleRecovery: number;
  netOutcome: number;
  chargebackRisk: number; // 0..100
}

/**
 * Deterministic refund-decision summary. Shows the recommended release path,
 * the financial impact of that path, a customer-experience note, and the risk
 * rationale. Copy stays advisory — this is not a final eligibility decision.
 */
export function RefundDecisionPanel({
  result,
  financial,
  decisionLabel,
}: {
  result: RefundDecisionResult;
  financial: RefundFinancials;
  decisionLabel: string;
}) {
  const meta =
    (PATH_META as Record<string, PathMeta>)[decisionLabel] ?? FALLBACK_META;

  const stats: { label: string; value: string; tone?: "good" | "bad" }[] = [
    { label: "Expected refund loss", value: formatCurrency(financial.refundLoss), tone: "bad" },
    { label: "Fraud / abuse exposure", value: formatCurrency(financial.fraudExposure), tone: "bad" },
    { label: "Resale recovery", value: formatCurrency(financial.resaleRecovery), tone: "good" },
    { label: "Goodwill retained", value: formatCurrency(financial.goodwillValue), tone: "good" },
    { label: "Chargeback risk", value: `${formatNumber(financial.chargebackRisk)}/100` },
    {
      label: "Net outcome",
      value: formatCurrency(financial.netOutcome),
      tone: financial.netOutcome >= 0 ? "good" : "bad",
    },
  ];

  return (
    <Card raised>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CardTitle>Recommended refund path</CardTitle>
          <RiskBadge level={result.riskLevel} score={result.score} showScore />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border border-surface-border bg-surface-base/60 p-3">
          <p className={cn("text-lg font-semibold tracking-tight", accentText[meta.accent])}>
            {decisionLabel}
          </p>
          <p className="mt-1 text-sm text-ink-secondary">{meta.blurb}</p>
        </div>

        <div>
          <p className="stat-label mb-2">Financial impact</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-surface-border bg-surface-raised/40 p-2.5"
              >
                <p className="stat-label">{s.label}</p>
                <p
                  className={cn(
                    "mt-1 tabular text-sm font-semibold",
                    s.tone === "good"
                      ? "text-emerald"
                      : s.tone === "bad"
                        ? "text-danger"
                        : "text-ink-primary",
                  )}
                >
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-surface-border bg-surface-raised/40 p-3">
          <p className="stat-label mb-1">Customer experience</p>
          <p className="text-sm text-ink-secondary">{meta.customerNote}</p>
        </div>

        <div>
          <p className="stat-label mb-1">Why this path</p>
          <p className="text-sm text-ink-secondary">{result.explanation}</p>
        </div>

        <div>
          <p className="stat-label mb-1">Policy notes</p>
          <ul className="space-y-1.5">
            <li className="flex gap-2 text-sm text-ink-secondary">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-faint" />
              {result.recommendedAction}
            </li>
            <li className="flex gap-2 text-sm text-ink-secondary">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-faint" />
              Recommended release timing only — confirm eligibility against your written policy.
            </li>
            <li className="flex gap-2 text-sm text-ink-secondary">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-faint" />
              Log the decision drivers for auditability and dispute defense.
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
