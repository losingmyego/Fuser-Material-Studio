import type { JsonValue } from "@/schemas/json";

export function numParam(
  merged: Record<string, JsonValue>,
  key: string,
  fallback: number,
): number {
  const v = merged[key];
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return fallback;
}

/**
 * Requires `key` on `merged` (own property) and a finite number.
 * Use for artistic params so missing keys do not fall back to visible invented defaults.
 */
export function readOwnFiniteNumber(
  merged: Record<string, JsonValue>,
  key: string,
): number | null {
  if (!Object.prototype.hasOwnProperty.call(merged, key)) return null;
  const v = merged[key];
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return v;
}

/** Own string param (missing or non-string → `null`). */
export function readOwnString(
  merged: Record<string, JsonValue>,
  key: string,
): string | null {
  if (!Object.prototype.hasOwnProperty.call(merged, key)) return null;
  const v = merged[key];
  if (typeof v !== "string") return null;
  return v;
}

export function strParam(
  merged: Record<string, JsonValue>,
  key: string,
  fallback: string,
): string {
  const v = merged[key];
  if (typeof v === "string") return v;
  return fallback;
}

export function effectMix(merged: Record<string, JsonValue>): number {
  const o = merged.opacity;
  if (typeof o === "number" && Number.isFinite(o)) {
    return Math.max(0, Math.min(1, o));
  }
  return 1;
}
