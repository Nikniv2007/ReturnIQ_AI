/**
 * Numeric guards used across the deterministic engine. Keeping these here means
 * every calculation and score shares the same divide-by-zero / NaN discipline.
 */

/** Coerce to a finite number, falling back to `fallback` (default 0). */
export function num(value: unknown, fallback = 0): number {
  const n = typeof value === "string" ? Number(value) : (value as number);
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
}

/** Clamp a value into [min, max]. */
export function clamp(value: number, min = 0, max = 100): number {
  const n = num(value);
  return Math.min(max, Math.max(min, n));
}

/** Safe division that never returns NaN/Infinity. */
export function safeDivide(
  numerator: number,
  denominator: number,
  fallback = 0,
): number {
  const d = num(denominator);
  if (d === 0) return fallback;
  const result = num(numerator) / d;
  return Number.isFinite(result) ? result : fallback;
}

/** Round to `decimals` places without floating drift. */
export function round(value: number, decimals = 2): number {
  const f = Math.pow(10, decimals);
  return Math.round((num(value) + Number.EPSILON) * f) / f;
}

/** Constrain a fraction to [0,1]. */
export function fraction(value: number): number {
  return clamp(value, 0, 1);
}

/** Ensure a value is non-negative (costs, recoveries never go below zero). */
export function nonNegative(value: number): number {
  return Math.max(0, num(value));
}

/** True when `value` is a positive finite number. */
export function isPositive(value: unknown): boolean {
  return num(value, -1) > 0;
}
