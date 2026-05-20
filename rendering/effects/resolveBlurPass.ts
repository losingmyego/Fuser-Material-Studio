import type { JsonValue } from "@/schemas/json";

import { effectMix } from "@/rendering/effects/paramUtils";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";

export type BlurPassParams = { radiusPx: number; mix: number };

/** Separable Gaussian-ish blur, two internal passes. */
export function resolveBlurPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): BlurPassParams | null {
  if (effectType !== "soft-blur" && effectType !== "blur-pass") return null;
  const finites = readImplementedStrictFiniteMap(effectType, merged);
  if (!finites) return null;
  const r = finites.blurRadius;
  if (r < 0.2) return null;
  return {
    radiusPx: Math.min(Math.max(r, 0.2), 32),
    mix: effectMix(merged),
  };
}
