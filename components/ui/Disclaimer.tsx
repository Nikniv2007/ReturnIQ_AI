import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { DISCLAIMERS } from "@/lib/ai/schemas";

export type DisclaimerKind = keyof typeof DISCLAIMERS;

/**
 * Renders one of the app's canonical safety disclaimers by kind. Single source
 * of truth for disclaimer copy (shared with the AI layer via DISCLAIMERS).
 */
export function Disclaimer({ kind, className }: { kind: DisclaimerKind; className?: string }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border border-surface-border bg-surface-raised/60 px-3 py-2 text-[11px] leading-relaxed text-ink-muted",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" />
      <span>{DISCLAIMERS[kind]}</span>
    </div>
  );
}

/** Compact footer stack of the global + demo-data disclaimers. */
export function GlobalDisclaimerFooter({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <Disclaimer kind="global" />
      <Disclaimer kind="demoData" />
    </div>
  );
}
