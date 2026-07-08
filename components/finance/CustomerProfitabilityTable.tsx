"use client";

import * as React from "react";
import type { CustomerProfitabilitySummary, ProfitabilityQuadrant } from "@/lib/finance/customerProfitability";
import type { BadgeProps } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RiskMeter } from "@/components/dashboard/RiskMeter";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { formatCurrency, formatPercent, humanize } from "@/lib/utils/formatters";

export interface CustomerProfitabilityTableProps {
  summaries: CustomerProfitabilitySummary[];
  riskByCustomer: Record<string, number>;
}

const quadrantVariant: Record<ProfitabilityQuadrant, NonNullable<BadgeProps["variant"]>> = {
  champion: "emerald",
  growth: "electric",
  watch: "amber",
  drain: "danger",
};

export function CustomerProfitabilityTable({
  summaries,
  riskByCustomer,
}: CustomerProfitabilityTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Return-adjusted customer contribution</CardTitle>
        <CardDescription>
          True per-customer contribution after refunds, discounts, support, and refund shipping.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {summaries.length === 0 ? (
          <EmptyState title="No customers in this segment" message="Switch filters to see other cohorts." />
        ) : (
          <div className="rounded-lg border border-surface-border">
            <Table>
              <THead>
                <TR>
                  <TH>Customer</TH>
                  <TH className="text-right">Contribution</TH>
                  <TH className="text-right">Margin</TH>
                  <TH className="w-40">Profitability</TH>
                  <TH>Quadrant</TH>
                  <TH>Flagged</TH>
                  <TH>Headline</TH>
                </TR>
              </THead>
              <TBody>
                {summaries.map((s) => {
                  const risk = riskByCustomer[s.customerId] ?? 0;
                  return (
                  <TR key={s.customerId}>
                    <TD className="font-medium text-ink-primary">
                      {s.name}
                      <span className="tabular ml-2 text-[11px] font-normal text-ink-muted">
                        risk {Math.round(risk)}
                      </span>
                    </TD>
                    <TD
                      className={cn(
                        "tabular text-right font-semibold",
                        s.contribution >= 0 ? "text-emerald" : "text-danger",
                      )}
                    >
                      {formatCurrency(s.contribution)}
                    </TD>
                    <TD className="tabular text-right text-ink-secondary">
                      {formatPercent(s.contributionMargin)}
                    </TD>
                    <TD>
                      <RiskMeter score={s.profitabilityScore} compact />
                    </TD>
                    <TD>
                      <Badge variant={quadrantVariant[s.quadrant]}>{humanize(s.quadrant)}</Badge>
                    </TD>
                    <TD>
                      {s.flaggedForReview ? (
                        <Badge variant="danger">Review</Badge>
                      ) : (
                        <Badge variant="neutral">Clear</Badge>
                      )}
                    </TD>
                    <TD className="max-w-[280px] text-xs text-ink-muted">{s.headline}</TD>
                  </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
