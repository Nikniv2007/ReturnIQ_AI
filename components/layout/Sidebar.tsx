"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";
import { navGroups, navItems } from "@/components/layout/nav";

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "flex h-full w-64 shrink-0 flex-col border-r border-surface-border bg-surface-raised/70",
        className,
      )}
    >
      <div className="flex h-16 items-center gap-2.5 border-b border-surface-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric/15 ring-1 ring-electric/30">
          <Boxes className="h-4.5 w-4.5 text-electric" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-ink-primary">ReturnIQ AI</p>
          <p className="text-[10px] uppercase tracking-wider text-ink-faint">Profit Engine</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => {
          const items = navItems.filter((n) => n.group === group);
          return (
            <div key={group} className="mb-4">
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
                {group}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                          active
                            ? "bg-electric/10 text-ink-primary ring-1 ring-inset ring-electric/25"
                            : "text-ink-secondary hover:bg-surface-hover hover:text-ink-primary",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-electric" : "text-ink-muted group-hover:text-ink-secondary",
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-surface-border px-4 py-3">
        <div className="flex items-center gap-2 rounded-lg bg-surface-hover px-2.5 py-2">
          <span className="h-2 w-2 rounded-full bg-emerald" />
          <span className="text-xs text-ink-secondary">Demo mode · local data</span>
        </div>
      </div>
    </aside>
  );
}
