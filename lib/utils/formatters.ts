/**
 * Display formatters. Pure, deterministic, safe against null/NaN.
 */

const SAFE = (n: number | null | undefined): number =>
  typeof n === "number" && Number.isFinite(n) ? n : 0;

export function formatCurrency(
  value: number | null | undefined,
  currency = "USD",
  opts: { compact?: boolean; decimals?: number } = {},
): string {
  const n = SAFE(value);
  const { compact = false, decimals } = opts;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    minimumFractionDigits: decimals ?? (compact ? 0 : 2),
    maximumFractionDigits: decimals ?? (compact ? 1 : 2),
  }).format(n);
}

export function formatCompactCurrency(
  value: number | null | undefined,
  currency = "USD",
): string {
  return formatCurrency(value, currency, { compact: true });
}

export function formatPercent(
  value: number | null | undefined,
  opts: { fromFraction?: boolean; decimals?: number; signed?: boolean } = {},
): string {
  const { fromFraction = true, decimals = 1, signed = false } = opts;
  const raw = SAFE(value) * (fromFraction ? 100 : 1);
  const sign = signed && raw > 0 ? "+" : "";
  return `${sign}${raw.toFixed(decimals)}%`;
}

export function formatNumber(
  value: number | null | undefined,
  decimals = 0,
): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(SAFE(value));
}

export function formatDays(value: number | null | undefined): string {
  const n = SAFE(value);
  return `${formatNumber(n, n % 1 === 0 ? 0 : 1)} ${n === 1 ? "day" : "days"}`;
}

export function formatDate(
  value: string | Date | null | undefined,
  opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", opts).format(d);
}

export function relativeDays(fromIso: string, toIso?: string): number {
  const from = new Date(fromIso).getTime();
  const to = toIso ? new Date(toIso).getTime() : Date.now();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

/** Title-case a snake_case or kebab-case enum for display. */
export function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function truncate(text: string, max = 80): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
