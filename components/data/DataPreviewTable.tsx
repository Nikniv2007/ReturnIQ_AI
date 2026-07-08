import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";

/** Renders the first N rows of a raw or parsed CSV import. */
export function DataPreviewTable({
  headers,
  rows,
  limit = 6,
}: {
  headers: string[];
  rows: Record<string, unknown>[];
  limit?: number;
}) {
  const shown = rows.slice(0, limit);
  if (!headers.length) return null;
  return (
    <div className="rounded-lg border border-surface-border">
      <Table>
        <THead>
          <TR>
            {headers.map((h) => (
              <TH key={h}>{h}</TH>
            ))}
          </TR>
        </THead>
        <TBody>
          {shown.map((row, i) => (
            <TR key={i}>
              {headers.map((h) => (
                <TD key={h} className="whitespace-nowrap text-xs text-ink-secondary">
                  {String(row[h] ?? "—")}
                </TD>
              ))}
            </TR>
          ))}
        </TBody>
      </Table>
      {rows.length > limit && (
        <p className="border-t border-surface-border px-3 py-1.5 text-[11px] text-ink-muted">
          Showing {limit} of {rows.length} rows
        </p>
      )}
    </div>
  );
}
