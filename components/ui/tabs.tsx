"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** Minimal controlled/uncontrolled tab strip. */
export function Tabs({
  tabs,
  value,
  onValueChange,
  defaultValue,
  className,
}: {
  tabs: { value: string; label: string; icon?: React.ComponentType<{ className?: string }> }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  className?: string;
}) {
  const [internal, setInternal] = React.useState(defaultValue ?? tabs[0]?.value);
  const active = value ?? internal;

  const select = (v: string) => {
    setInternal(v);
    onValueChange?.(v);
  };

  return (
    <div className={cn("flex flex-wrap gap-1 rounded-lg border border-surface-border bg-surface-raised/50 p-1", className)}>
      {tabs.map((t) => {
        const Icon = t.icon;
        const on = active === t.value;
        return (
          <button
            key={t.value}
            type="button"
            onClick={() => select(t.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              on ? "bg-electric/15 text-ink-primary ring-1 ring-inset ring-electric/25" : "text-ink-secondary hover:bg-surface-hover hover:text-ink-primary",
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  id,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label?: string;
  id?: string;
}) {
  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-electric" : "bg-surface-border",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
            checked ? "translate-x-4" : "translate-x-0.5",
          )}
        />
      </button>
      {label && <span className="text-sm text-ink-secondary">{label}</span>}
    </label>
  );
}
