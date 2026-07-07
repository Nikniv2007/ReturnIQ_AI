import { Info } from "lucide-react";

export function DemoModeBanner({ notice }: { notice?: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-amber/20 bg-amber/5 px-6 py-1.5 text-[11px] text-amber">
      <Info className="h-3.5 w-3.5 shrink-0" />
      <span>
        {notice ??
          "Running in demo mode with deterministic local data. No API keys required. Figures are illustrative."}
      </span>
    </div>
  );
}
