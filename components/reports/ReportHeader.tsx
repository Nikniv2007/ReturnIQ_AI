import { Boxes } from "lucide-react";
import { formatDate } from "@/lib/utils/formatters";

export function ReportHeader({
  title,
  company,
  period,
  confidence,
}: {
  title: string;
  company: string;
  period?: string;
  confidence?: string;
}) {
  return (
    <div className="flex items-start justify-between border-b border-surface-border pb-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-electric/15 ring-1 ring-electric/30 print:bg-transparent">
          <Boxes className="h-5 w-5 text-electric" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-ink-primary">{title}</h2>
          <p className="text-xs text-ink-muted">
            {company}
            {period ? ` · ${period}` : ""} · Generated {formatDate(new Date())}
          </p>
        </div>
      </div>
      {confidence && (
        <span className="rounded-full border border-surface-border px-2.5 py-1 text-[11px] text-ink-secondary">
          Confidence: {confidence}
        </span>
      )}
    </div>
  );
}
