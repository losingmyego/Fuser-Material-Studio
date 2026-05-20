import type { JsonValue } from "@/schemas/json";

import { SCAN_LINE_PROFILE_OPTIONS } from "@/rendering/effects/requiredRecipeEffectParams";
import { effectMix, readOwnString } from "@/rendering/effects/paramUtils";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";

export type ScanlinesPassParams = {
  opacity: number;
  frequency: number;
  thicknessNorm: number;
  mix: number;
  /** 0 = solid bands; higher drops more horizontal bands (broken copier). */
  breakup: number;
  /** Phase wobble along scan axis. */
  wobble: number;
  /** Slow vertical phase drift vs x. */
  drift: number;
};

function thicknessNormFromCatalog(finites: Record<string, number>): number {
  return Math.max(
    0.02,
    Math.min(0.5, finites.scanLineThickness / 10),
  );
}

function resolveCommon(
  finites: Record<string, number>,
  mix: number,
  extras: { breakup: number; wobble: number; drift: number },
): ScanlinesPassParams | null {
  const op = finites.scanLineOpacity;
  if (op < 0.005) return null;
  return {
    opacity: Math.min(1, Math.max(0, op)),
    frequency: Math.max(0.5, Math.min(24, finites.scanLineFrequency)),
    thicknessNorm: thicknessNormFromCatalog(finites),
    mix,
    breakup: Math.max(0, Math.min(1, extras.breakup)),
    wobble: Math.max(0, Math.min(1, extras.wobble)),
    drift: Math.max(0, Math.min(1, extras.drift)),
  };
}

export function resolveScanlinesPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): ScanlinesPassParams | null {
  const mix = effectMix(merged);
  if (effectType === "scan-lines") {
    const finites = readImplementedStrictFiniteMap(effectType, merged);
    if (!finites) return null;
    return resolveCommon(finites, mix, { breakup: 0, wobble: 0, drift: 0 });
  }
  if (effectType === "broken-scan-lines") {
    const finites = readImplementedStrictFiniteMap(effectType, merged);
    if (!finites) return null;
    const rawProfile = readOwnString(merged, "scanLineProfile");
    const profile =
      rawProfile &&
      (SCAN_LINE_PROFILE_OPTIONS as readonly string[]).includes(rawProfile)
        ? rawProfile
        : "straight";
    let breakup = finites.scanLineBreakup;
    let wobble = finites.scanLineWobble;
    let drift = finites.scanLineDrift;
    if (profile === "straight") {
      breakup = 0;
      wobble = 0;
      drift = 0;
    } else if (profile === "broken") {
      wobble = 0;
      drift = 0;
    }
    return resolveCommon(finites, mix, { breakup, wobble, drift });
  }
  return null;
}
