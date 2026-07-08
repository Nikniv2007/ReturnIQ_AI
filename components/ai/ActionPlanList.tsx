import { CheckCircle2 } from "lucide-react";

export function ActionPlanList({ actions, title = "Recommended actions" }: { actions: string[]; title?: string }) {
  if (!actions.length) return null;
  return (
    <div>
      <p className="stat-label mb-2">{title}</p>
      <ul className="space-y-1.5">
        {actions.map((a, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-ink-primary">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
            <span>{a}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
