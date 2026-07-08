"use client";

import * as React from "react";
import { Printer, Copy, Check, FileJson, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadText, downloadJson, copyToClipboard } from "@/lib/utils/download";
import { toCsv } from "@/lib/data/csvParser";

export function PrintButton() {
  return (
    <Button variant="secondary" size="sm" onClick={() => window.print()}>
      <Printer className="h-3.5 w-3.5" /> Print
    </Button>
  );
}

export function CopyReportButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={async () => {
        if (await copyToClipboard(text)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

export function ExportButton({
  fileName,
  json,
  csv,
}: {
  fileName: string;
  json?: unknown;
  csv?: { headers: string[]; rows: Record<string, unknown>[] };
}) {
  return (
    <div className="flex gap-1">
      {json !== undefined && (
        <Button variant="secondary" size="sm" onClick={() => downloadJson(`${fileName}.json`, json)}>
          <FileJson className="h-3.5 w-3.5" /> JSON
        </Button>
      )}
      {csv && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => downloadText(`${fileName}.csv`, toCsv(csv.headers, csv.rows), "text/csv")}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
        </Button>
      )}
    </div>
  );
}
