"use client";

import * as React from "react";
import { ArrowRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDays } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

export type QueuePriority = "high" | "medium" | "low";

export interface QueueCard {
  id: string;
  returnNumber: string;
  product: string;
  condition: string;
  daysInQueue: number;
  slaBreached: boolean;
  expectedRecovery: number;
  recommendedAction: string;
  priority: QueuePriority;
}

export interface QueueColumn {
  key: string;
  title: string;
  items: QueueCard[];
}

const priorityVariant: Record<QueuePriority, React.ComponentProps<typeof Badge>["variant"]> = {
  high: "danger",
  medium: "amber",
  low: "neutral",
};

function Card({ card, onAdvance }: { card: QueueCard; onAdvance?: (itemId: string) => void }) {
  return (
    <div className="rounded-lg border border-surface-border bg-surface-card p-3 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-medium text-ink-primary">{card.product}</p>
        <Badge variant={priorityVariant[card.priority]} className="shrink-0 capitalize">
          {card.priority}
        </Badge>
      </div>
      <p className="mt-0.5 text-[11px] uppercase tracking-wider text-ink-muted">
        {card.returnNumber} · {card.condition}
      </p>

      <div className="mt-2 flex items-center justify-between text-xs">
        <span
          className={cn(
            "inline-flex items-center gap-1",
            card.slaBreached ? "text-danger" : "text-ink-secondary",
          )}
        >
          <Clock className="h-3 w-3" />
          {formatDays(card.daysInQueue)}
          {card.slaBreached && " · SLA"}
        </span>
        <span className="tabular font-medium text-emerald">
          {formatCurrency(card.expectedRecovery)}
        </span>
      </div>

      <p className="mt-2 text-xs text-ink-secondary">{card.recommendedAction}</p>

      {onAdvance && (
        <button
          type="button"
          onClick={() => onAdvance(card.id)}
          className="mt-2 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-electric transition-colors hover:bg-electric/10"
        >
          Advance <ArrowRight className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

/**
 * Horizontal reverse-logistics kanban. Columns are supplied by the page (which
 * owns stage derivation + local advancement state); this component only renders.
 */
export function WarehouseQueueBoard({
  columns,
  onAdvance,
}: {
  columns: QueueColumn[];
  onAdvance?: (itemId: string) => void;
}) {
  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex gap-3" style={{ minWidth: `${columns.length * 220}px` }}>
        {columns.map((col) => (
          <div key={col.key} className="flex w-56 shrink-0 flex-col">
            <div className="mb-2 flex items-center justify-between rounded-lg border border-surface-border bg-surface-raised/50 px-3 py-2">
              <span className="text-xs font-semibold text-ink-primary">{col.title}</span>
              <span className="tabular text-[11px] text-ink-muted">{col.items.length}</span>
            </div>
            <div className="flex flex-col gap-2">
              {col.items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-surface-border px-3 py-4 text-center text-[11px] text-ink-faint">
                  Empty
                </p>
              ) : (
                col.items.map((card) => (
                  <Card key={card.id} card={card} onAdvance={onAdvance} />
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
