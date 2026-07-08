"use client";

import * as React from "react";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RiskBadge } from "@/components/dashboard/RiskBadge";
import { RiskMeter } from "@/components/dashboard/RiskMeter";
import type { RiskLevel } from "@/lib/types";
import { formatCurrency } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

export interface FraudRow {
  returnId: string;
  returnNumber: string;
  customerName: string;
  productName: string;
  orderValue: number;
  reason: string;
  riskScore: number;
  riskLevel: RiskLevel;
  signals: string[];
}

/**
 * Review table for possible refund-abuse indicators. Rows are selectable; the
 * selected row is highlighted and drives the review panel alongside it.
 *
 * Language discipline: everything here is a RISK INDICATOR, not a determination.
 */
export function FraudMonitorTable({
  items,
  selectedId,
  onSelect,
}: {
  items: FraudRow[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <Table>
      <THead>
        <TR>
          <TH>Return</TH>
          <TH>Customer</TH>
          <TH>Product</TH>
          <TH>Reason</TH>
          <TH className="text-right">Value</TH>
          <TH className="w-52">Risk</TH>
          <TH>Signals</TH>
        </TR>
      </THead>
      <TBody>
        {items.length === 0 && (
          <TR>
            <TD colSpan={7} className="py-6 text-center text-ink-muted">
              No returns to review.
            </TD>
          </TR>
        )}
        {items.map((row) => {
          const selected = row.returnId === selectedId;
          const shown = row.signals.slice(0, 2);
          const extra = row.signals.length - shown.length;
          return (
            <TR
              key={row.returnId}
              onClick={() => onSelect(row.returnId)}
              aria-selected={selected}
              className={cn(
                "cursor-pointer",
                selected && "bg-electric/5 ring-1 ring-inset ring-electric/30",
              )}
            >
              <TD className="font-medium text-ink-primary">{row.returnNumber}</TD>
              <TD>{row.customerName}</TD>
              <TD className="max-w-[160px] truncate">{row.productName}</TD>
              <TD className="text-ink-secondary">{row.reason}</TD>
              <TD className="text-right font-semibold text-ink-primary tabular">
                {formatCurrency(row.orderValue)}
              </TD>
              <TD>
                <div className="flex items-center gap-2">
                  <div className="w-24">
                    <RiskMeter score={row.riskScore} compact />
                  </div>
                  <RiskBadge level={row.riskLevel} score={row.riskScore} showScore />
                </div>
              </TD>
              <TD>
                <div className="flex flex-wrap gap-1">
                  {shown.map((s) => (
                    <Badge key={s} variant="amber">
                      {s}
                    </Badge>
                  ))}
                  {extra > 0 && <Badge variant="neutral">+{extra}</Badge>}
                  {row.signals.length === 0 && (
                    <span className="text-xs text-ink-muted">—</span>
                  )}
                </div>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}
