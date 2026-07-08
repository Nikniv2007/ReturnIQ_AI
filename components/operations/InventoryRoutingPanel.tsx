"use client";

import * as React from "react";
import { PackageCheck, Trophy } from "lucide-react";
import type { ConditionGrade, InventoryRoute } from "@/lib/types";
import type { RoutingDecision } from "@/lib/finance/inventoryRouting";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EvidenceChecklist, type ChecklistItem } from "@/components/ai/EvidenceChecklist";
import { formatCurrency, humanize } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

/**
 * Canonical, business-friendly labels for each disposition route. The engine's
 * `humanize()` output ("Restock", "Open Box") is fine, but these read the way an
 * operator would describe the action on the floor.
 */
export const ROUTE_LABELS: Record<InventoryRoute, string> = {
  restock: "Restock as new",
  open_box: "Restock as open-box",
  refurbish: "Refurbish",
  liquidate: "Liquidate",
  donate: "Donate",
  recycle: "Recycle",
  dispose: "Dispose",
};

export function routeLabel(route: InventoryRoute): string {
  return ROUTE_LABELS[route] ?? humanize(route);
}

/** Warehouse handling checklist derived from the chosen route + grade. */
function handlingChecklist(best: InventoryRoute, grade: ConditionGrade): ChecklistItem[] {
  const resaleRoute = best === "restock" || best === "open_box" || best === "refurbish";
  return [
    { label: "Condition graded and logged", status: "present", detail: humanize(grade) },
    {
      label: "Accessories & packaging verified",
      status: grade === "missing_parts" ? "missing" : "present",
    },
    {
      label: `Cleaned / repackaged for ${routeLabel(best).toLowerCase()}`,
      status: resaleRoute ? "present" : "optional",
    },
    {
      label: "Resale listing photos captured",
      status: resaleRoute ? "present" : "optional",
    },
    { label: `Moved to ${routeLabel(best).toLowerCase()} staging bin`, status: "present" },
    { label: "Recovery value recorded in WMS", status: "present" },
  ];
}

export function InventoryRoutingPanel({
  decision,
  conditionGrade,
}: {
  decision: RoutingDecision;
  conditionGrade: ConditionGrade;
}) {
  // Sorted copy of the feasible routes (highest net recovery first).
  const rows = [...decision.feasibleRoutes].sort((a, b) => b.netRecovery - a.netRecovery);
  const positive = decision.bestNetRecovery > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recommended disposition</CardTitle>
        <CardDescription>
          Net-recovery-maximizing route for a {humanize(conditionGrade).toLowerCase()} item.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Best route hero */}
        <div className="flex items-center justify-between rounded-lg border border-emerald/30 bg-emerald/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald/15 ring-1 ring-emerald/30">
              <Trophy className="h-4.5 w-4.5 text-emerald" />
            </div>
            <div>
              <p className="stat-label">Best route</p>
              <p className="text-base font-semibold text-ink-primary">
                {routeLabel(decision.best)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="stat-label">Expected recovery</p>
            <p
              className={cn(
                "tabular text-xl font-semibold",
                positive ? "text-emerald" : "text-danger",
              )}
            >
              {formatCurrency(decision.bestNetRecovery)}
            </p>
          </div>
        </div>

        {/* Recovery-value comparison table */}
        <div>
          <p className="stat-label mb-2">Recovery value by route</p>
          <Table>
            <THead>
              <TR>
                <TH>Route</TH>
                <TH className="text-right">Net recovery</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((r) => {
                const isBest = r.route === decision.best;
                return (
                  <TR key={r.route} className={cn(isBest && "bg-emerald/5")}>
                    <TD className="text-ink-primary">
                      <span className="inline-flex items-center gap-2">
                        {routeLabel(r.route)}
                        {isBest && <Badge variant="emerald">Best</Badge>}
                      </span>
                    </TD>
                    <TD
                      className={cn(
                        "text-right tabular font-medium",
                        r.netRecovery >= 0 ? "text-emerald" : "text-danger",
                      )}
                    >
                      {formatCurrency(r.netRecovery)}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </div>

        {/* Warehouse handling checklist */}
        <EvidenceChecklist
          title="Warehouse handling checklist"
          items={handlingChecklist(decision.best, conditionGrade)}
        />

        {/* Rationale */}
        <div className="flex items-start gap-2 rounded-lg border border-surface-border bg-surface-raised/50 px-3 py-2">
          <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
          <p className="text-sm text-ink-secondary">{decision.rationale}</p>
        </div>
      </CardContent>
    </Card>
  );
}
