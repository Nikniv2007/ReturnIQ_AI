"use client";

import * as React from "react";
import { UploadCloud, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

/** Drag/drop + file-picker CSV uploader. Emits raw text to the parent. */
export function CSVUploader({
  onFile,
  disabled,
}: {
  onFile: (text: string, fileName: string) => void;
  disabled?: boolean;
}) {
  const [dragging, setDragging] = React.useState(false);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => onFile(String(reader.result ?? ""), file.name);
    reader.readAsText(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file && !disabled) handleFile(file);
      }}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center transition-colors",
        dragging ? "border-electric bg-electric/5" : "border-surface-border bg-surface-raised/40",
        disabled && "opacity-50",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-hover">
        {fileName ? <FileText className="h-5 w-5 text-emerald" /> : <UploadCloud className="h-5 w-5 text-ink-muted" />}
      </div>
      {fileName ? (
        <p className="text-sm text-ink-primary">{fileName}</p>
      ) : (
        <p className="text-sm text-ink-secondary">Drag a CSV here, or</p>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="text-xs font-medium text-electric hover:underline"
      >
        {fileName ? "Choose a different file" : "browse files"}
      </button>
    </div>
  );
}
