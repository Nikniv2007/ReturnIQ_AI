import { Info } from "lucide-react";

export function AssumptionsList({ assumptions }: { assumptions: string[] }) {
  if (!assumptions.length) return null;
  return (
    <div>
      <p className="stat-label mb-2">Assumptions</p>
      <ul className="space-y-1">
        {assumptions.map((a, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-ink-muted">
            <Info className="mt-0.5 h-3 w-3 shrink-0 text-ink-faint" />
            <span>{a}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
