"use client";

import * as React from "react";
import { Trophy } from "lucide-react";
import type { PolicySimulationResult } from "@/lib/finance/policySimulator";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatCurrency, formatPercent } from "@/lib/utils/formatters";

export interface PolicySimulatorPanelProps {
  results: PolicySimulationResult[];
  baselineReturnRate: number; // fraction
}

function signedClass(value: number): string {
  if (value > 0) return "text-emerald";
  if (value < 0) return "text-danger";
  return "text-ink-secondary";
}

export function PolicySimulatorPanel({ results, baselineReturnRate }: PolicySimulatorPanelProps) {
  const bestProfit = results.reduce(
    (best, r) => Math.max(best, r.netProfitImpact),
    Number.NEGATIVE_INFINITY,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Policy scenario comparison</CardTitle>
        <CardDescription>
          Deterministic what-if versus a baseline return rate of {formatPercent(baselineReturnRate)}.
          Best net-profit scenario highlighted.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border border-surface-border">
          <Table>
            <THead>
              <TR>
                <TH>Scenario</TH>
                <TH className="text-right">Conversion</TH>
                <TH className="text-right">Return rate</TH>
                <TH className="text-right">Restocking fee rev.</TH>
                <TH className="text-right">Net profit impact</TH>
              </TR>
            </THead>
            <TBody>
              {results.map((r) => {
                const isBest =
                  r.netProfitImpact === bestProfit && Number.isFinite(bestProfit);
                return (
                  <TR key={r.scenarioName} className={cn(isBest && "bg-emerald/5")}>
                    <TD className="font-medium text-ink-primary">
                      <span className="inline-flex items-center gap-1.5">
                        {isBest && <Trophy className="h-3.5 w-3.5 text-emerald" />}
                        {r.scenarioName}
                        {isBest && <Badge variant="emerald">Best</Badge>}
                      </span>
                    </TD>
                    <TD className={cn("tabular text-right", signedClass(r.conversionImpact))}>
                      {formatPercent(r.conversionImpact, { signed: true })}
                    </TD>
                    <TD
                      className={cn(
                        "tabular text-right",
                        // lower return rate is good → invert the color signal
                        signedClass(-r.returnRateImpact),
                      )}
                    >
                      {formatPercent(r.returnRateImpact, { signed: true })}
                    </TD>
                    <TD className="tabular text-right text-ink-secondary">
                      {formatCurrency(r.restockingFeeRevenue)}
                    </TD>
                    <TD
                      className={cn(
                        "tabular text-right font-semibold",
                        signedClass(r.netProfitImpact),
                      )}
                    >
                      {formatCurrency(r.netProfitImpact)}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
