import * as React from "react";
import { AlertTriangle, Inbox, Loader2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export function EmptyState({
  title = "Nothing here yet",
  message = "Data will appear once available.",
  icon: Icon = Inbox,
  action,
  className,
}: {
  title?: string;
  message?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-surface-border bg-surface-card/50 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-hover">
        <Icon className="h-5 w-5 text-ink-muted" />
      </div>
      <div>
        <p className="text-sm font-medium text-ink-primary">{title}</p>
        <p className="mt-1 max-w-sm text-xs text-ink-secondary">{message}</p>
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message = "Please try again.",
  className,
}: {
  title?: string;
  message?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/30 bg-danger/5 px-6 py-12 text-center",
        className,
      )}
    >
      <AlertTriangle className="h-6 w-6 text-danger" />
      <div>
        <p className="text-sm font-medium text-ink-primary">{title}</p>
        <p className="mt-1 text-xs text-ink-secondary">{message}</p>
      </div>
    </div>
  );
}

export function LoadingState({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-2 py-12 text-ink-secondary", className)}>
      <Loader2 className="h-4 w-4 animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function DisclaimerBox({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border border-surface-border bg-surface-raised/60 px-3 py-2 text-[11px] leading-relaxed text-ink-muted",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" />
      <span>{children}</span>
    </div>
  );
}

/** Neutral status pill for lifecycle states. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const map: Record<string, string> = {
    delivered: "border-emerald/30 bg-emerald/10 text-emerald",
    recovered: "border-emerald/30 bg-emerald/10 text-emerald",
    won: "border-emerald/30 bg-emerald/10 text-emerald",
    inspected: "border-electric/30 bg-electric/10 text-electric",
    in_progress: "border-electric/30 bg-electric/10 text-electric",
    evidence_submitted: "border-electric/30 bg-electric/10 text-electric",
    pending: "border-amber/30 bg-amber/10 text-amber",
    received: "border-amber/30 bg-amber/10 text-amber",
    requested: "border-amber/30 bg-amber/10 text-amber",
    open: "border-amber/30 bg-amber/10 text-amber",
    manual_review: "border-danger/30 bg-danger/10 text-danger",
    rejected: "border-danger/30 bg-danger/10 text-danger",
    lost: "border-danger/30 bg-danger/10 text-danger",
    written_off: "border-danger/30 bg-danger/10 text-danger",
  };
  const cls = map[status] ?? "border-surface-border bg-surface-hover text-ink-secondary";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize",
        cls,
        className,
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
