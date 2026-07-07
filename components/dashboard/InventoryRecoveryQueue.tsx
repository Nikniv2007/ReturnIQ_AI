import {
  RotateCcw,
  PackageOpen,
  Wrench,
  Tag,
  HeartHandshake,
  Recycle,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { RecoveryQueueItem } from "@/lib/finance/portfolio";
import type { InventoryRoute } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/states";
import { formatCurrency, humanize, formatDays } from "@/lib/utils/formatters";

const routeIcon: Record<InventoryRoute, LucideIcon> = {
  restock: RotateCcw,
  open_box: PackageOpen,
  refurbish: Wrench,
  liquidate: Tag,
  donate: HeartHandshake,
  recycle: Recycle,
  dispose: Trash2,
};

const routeColor: Record<InventoryRoute, string> = {
  restock: "text-emerald",
  open_box: "text-electric",
  refurbish: "text-violet",
  liquidate: "text-amber",
  donate: "text-emerald",
  recycle: "text-ink-secondary",
  dispose: "text-danger",
};

export function InventoryRecoveryQueue({ items }: { items: RecoveryQueueItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Inventory Recovery Queue</CardTitle>
        <CardDescription>Returned items awaiting disposition decisions.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((item) => {
          const Icon = routeIcon[item.route];
          return (
            <div
              key={item.recoveryId}
              className="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-raised/40 p-3 transition-colors hover:bg-surface-hover"
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-hover ${routeColor[item.route]}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink-primary">{item.productName}</p>
                <p className="text-xs text-ink-secondary">
                  {humanize(item.route)} · {item.conditionGrade}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="tabular text-sm font-semibold text-emerald">
                  {formatCurrency(item.expectedRecovery)}
                </p>
                <p className="text-[11px] text-ink-muted">{formatDays(item.ageDays)} to recover</p>
              </div>
              <StatusBadge status={item.status.toLowerCase().replace(/ /g, "_")} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
