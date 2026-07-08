import { ArrowRight } from "lucide-react";

export function ReportActionPlan({ actions }: { actions: string[] }) {
  return (
    <div>
      <p className="stat-label mb-2">Recommended actions</p>
      <ol className="space-y-2">
        {actions.map((a, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-ink-secondary">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-electric/15 text-[11px] font-semibold text-electric">
              {i + 1}
            </span>
            <span>{a}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ReportNarrativeBlock({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <p className="stat-label mb-1 flex items-center gap-1">
        <ArrowRight className="h-3 w-3" /> {title}
      </p>
      <p className="text-sm leading-relaxed text-ink-secondary">{body}</p>
    </div>
  );
}
