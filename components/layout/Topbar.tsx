"use client";

import { Search, Bell, Command } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Topbar() {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-surface-border bg-surface-base/80 px-6 backdrop-blur">
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-lg border border-surface-border bg-surface-card px-3 py-1.5 text-sm text-ink-muted md:flex">
          <Search className="h-3.5 w-3.5" />
          <span>Search orders, returns, customers…</span>
          <kbd className="ml-6 flex items-center gap-0.5 rounded border border-surface-border bg-surface-hover px-1 text-[10px] text-ink-faint">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden rounded-full border border-emerald/30 bg-emerald/10 px-2.5 py-1 text-[11px] font-medium text-emerald sm:inline">
          Northwind Apparel &amp; Home
        </span>
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </Button>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet/20 text-xs font-semibold text-violet ring-1 ring-violet/30">
          NA
        </div>
      </div>
    </header>
  );
}
