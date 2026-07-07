"use client";

import type { HeatmapRow } from "@/lib/finance/portfolio";
import { HEATMAP_REASON_COLUMNS } from "@/lib/finance/portfolio";
import { humanize } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils";

/**
 * Product × return-reason heatmap. Cell intensity encodes relative return
 * frequency for that product. Pure CSS grid — no chart lib needed.
 */
export function ProductReturnHeatmap({ rows }: { rows: HeatmapRow[] }) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[640px]">
        <div
          className="grid items-center gap-1 pb-2 text-[10px] uppercase tracking-wider text-ink-faint"
          style={{ gridTemplateColumns: `minmax(140px,1.4fr) repeat(${HEATMAP_REASON_COLUMNS.length}, 1fr) 56px` }}
        >
          <span>Product</span>
          {HEATMAP_REASON_COLUMNS.map((c) => (
            <span key={c} className="text-center">
              {humanize(c)}
            </span>
          ))}
          <span className="text-right">Total</span>
        </div>

        <div className="space-y-1">
          {rows.map((row) => (
            <div
              key={row.productId}
              className="grid items-center gap-1"
              style={{ gridTemplateColumns: `minmax(140px,1.4fr) repeat(${HEATMAP_REASON_COLUMNS.length}, 1fr) 56px` }}
            >
              <span className="truncate text-xs text-ink-secondary">{row.product}</span>
              {row.cells.map((cell) => (
                <div
                  key={cell.category}
                  title={`${humanize(cell.category)}: ${cell.count}`}
                  className={cn(
                    "flex h-8 items-center justify-center rounded text-[11px] font-medium tabular",
                    cell.count === 0 ? "text-ink-faint" : "text-white",
                  )}
                  style={{
                    backgroundColor:
                      cell.count === 0
                        ? "rgba(255,255,255,0.02)"
                        : `rgba(239,68,68,${0.18 + cell.intensity * 0.6})`,
                  }}
                >
                  {cell.count || ""}
                </div>
              ))}
              <span className="text-right text-xs font-semibold text-ink-primary tabular">
                {row.total}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
