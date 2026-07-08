"use client";

import * as React from "react";
import { Copy, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { copyToClipboard } from "@/lib/utils/download";

/**
 * Editable draft (customer replies, dispute narratives, support notes). The
 * operator can edit before sending; deterministic text is the starting point.
 */
export function EditableDraftBox({
  title,
  value,
  rows = 6,
}: {
  title: string;
  value: string;
  rows?: number;
}) {
  const [text, setText] = React.useState(value);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => setText(value), [value]);

  const onCopy = async () => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="rounded-lg border border-surface-border bg-surface-raised/50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="stat-label">{title}</p>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setText(value)} aria-label="Reset draft">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button variant="secondary" size="sm" onClick={onCopy}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
      <Textarea value={text} rows={rows} onChange={(e) => setText(e.target.value)} className="font-mono text-xs" />
    </div>
  );
}
