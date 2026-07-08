export interface ReportMetric {
  label: string;
  value: string;
  hint?: string;
}

export function ReportMetricGrid({ metrics }: { metrics: ReportMetric[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {metrics.map((m) => (
        <div key={m.label} className="rounded-lg border border-surface-border bg-surface-raised/40 p-3">
          <p className="stat-label">{m.label}</p>
          <p className="tabular mt-1 text-lg font-semibold text-ink-primary">{m.value}</p>
          {m.hint && <p className="text-[11px] text-ink-muted">{m.hint}</p>}
        </div>
      ))}
    </div>
  );
}
