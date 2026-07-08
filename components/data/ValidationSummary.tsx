import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { ImportResult } from "@/lib/data/importers";
import { Badge } from "@/components/ui/badge";

/** Import validation + data-quality result summary. */
export function ValidationSummary({ result }: { result: ImportResult }) {
  const errors = result.issues.filter((i) => i.severity === "error");
  const warnings = result.issues.filter((i) => i.severity === "warning");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Badge variant="emerald">
          <CheckCircle2 className="h-3 w-3" /> {result.successCount} valid
        </Badge>
        {result.failedCount > 0 && (
          <Badge variant="danger">
            <XCircle className="h-3 w-3" /> {result.failedCount} failed
          </Badge>
        )}
        {result.warningCount > 0 && (
          <Badge variant="amber">
            <AlertTriangle className="h-3 w-3" /> {result.warningCount} warnings
          </Badge>
        )}
      </div>

      {result.missingColumns.length > 0 && (
        <div className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-xs text-danger">
          Missing required columns: {result.missingColumns.join(", ")}. Import is blocked until these are present.
        </div>
      )}

      {(errors.length > 0 || warnings.length > 0) && (
        <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-surface-border bg-surface-raised/40 p-2">
          {[...errors, ...warnings].slice(0, 40).map((issue, i) => (
            <div key={i} className="flex items-start gap-2 text-xs">
              {issue.severity === "error" ? (
                <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-danger" />
              ) : (
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber" />
              )}
              <span className="text-ink-secondary">
                Row {issue.row}
                {issue.column ? ` · ${issue.column}` : ""}: {issue.message}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
