"use client";

import * as React from "react";
import { Check, X, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChecklistItem {
  label: string;
  status: "present" | "missing" | "optional";
  detail?: string;
}

/** Interactive evidence / inspection checklist with running completeness. */
export function EvidenceChecklist({
  title,
  items,
}: {
  title: string;
  items: ChecklistItem[];
}) {
  const [checked, setChecked] = React.useState<Record<number, boolean>>(() =>
    Object.fromEntries(items.map((it, i) => [i, it.status === "present"])),
  );

  const toggle = (i: number) => setChecked((prev) => ({ ...prev, [i]: !prev[i] }));
  const done = Object.values(checked).filter(Boolean).length;

  return (
    <div className="rounded-lg border border-surface-border bg-surface-raised/50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="stat-label">{title}</p>
        <span className="text-xs text-ink-muted tabular">
          {done}/{items.length} complete
        </span>
      </div>
      <ul className="space-y-1.5">
        {items.map((item, i) => {
          const on = checked[i];
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggle(i)}
                className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-surface-hover"
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    on
                      ? "border-emerald bg-emerald/20 text-emerald"
                      : item.status === "missing"
                        ? "border-danger/40 text-danger"
                        : "border-surface-border text-ink-faint",
                  )}
                >
                  {on ? <Check className="h-3 w-3" /> : item.status === "missing" ? <X className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                </span>
                <span className="min-w-0">
                  <span className={cn("text-sm", on ? "text-ink-primary" : "text-ink-secondary")}>{item.label}</span>
                  {item.detail && <span className="block text-xs text-ink-muted">{item.detail}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
