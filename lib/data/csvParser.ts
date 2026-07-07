/**
 * Lightweight, dependency-free CSV utilities. Prepared for Part 2 data import.
 * Handles quoted fields, escaped quotes, and CRLF. Zod validation is layered on
 * top by callers via `lib/utils/validators` or entity schemas.
 */

export interface ParsedCsv<T = Record<string, string>> {
  headers: string[];
  rows: T[];
  rowCount: number;
  errors: string[];
}

/** Parse a raw CSV string into header + row-object records. */
export function parseCsv(input: string): ParsedCsv {
  const errors: string[] = [];
  const text = input.replace(/^﻿/, ""); // strip BOM
  const records = tokenizeCsv(text);
  if (records.length === 0) {
    return { headers: [], rows: [], rowCount: 0, errors: ["Empty CSV"] };
  }
  const headers = records[0].map((h) => h.trim());
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < records.length; i++) {
    const cells = records[i];
    if (cells.length === 1 && cells[0] === "") continue; // blank line
    if (cells.length !== headers.length) {
      errors.push(
        `Row ${i + 1}: expected ${headers.length} columns, found ${cells.length}`,
      );
    }
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = (cells[idx] ?? "").trim();
    });
    rows.push(row);
  }

  return { headers, rows, rowCount: rows.length, errors };
}

/** RFC-4180-ish tokenizer supporting quotes and escaped quotes. */
function tokenizeCsv(text: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && next === "\n") i++;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else {
      field += char;
    }
  }
  // flush last field/record
  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records;
}

/** Serialize rows back to CSV (used by report/template exports). */
export function toCsv(headers: string[], rows: Record<string, unknown>[]): string {
  const escape = (v: unknown): string => {
    const s = v == null ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(","));
  }
  return lines.join("\r\n");
}

/** Coerce a parsed string map into typed values by a field spec. */
export function coerceRow<T extends Record<string, unknown>>(
  row: Record<string, string>,
  spec: { [K in keyof T]: "string" | "number" | "boolean" | "date" },
): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(spec)) {
    const raw = row[key];
    switch (spec[key as keyof T]) {
      case "number":
        out[key] = raw === "" || raw == null ? null : Number(raw);
        break;
      case "boolean":
        out[key] = /^(true|1|yes|y)$/i.test(raw ?? "");
        break;
      case "date":
        out[key] = raw ? new Date(raw).toISOString() : null;
        break;
      default:
        out[key] = raw ?? "";
    }
  }
  return out as Partial<T>;
}
