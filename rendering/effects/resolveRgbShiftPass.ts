import type { JsonValue } from "@/schemas/json";

import { effectMix } from "@/rendering/effects/paramUtils";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";

export type RgbShiftPassParams = {
  rgbShift: number;
  chromaticAberration: number;
  mix: number;
};

export function resolveRgbShiftPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): RgbShiftPassParams | null {
  const mix = effectMix(merged);
  switch (effectType) {
    case "rgb-shift":
    case "rgb-offset":
    case "rgb-drift": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      const s = Math.min(0.08, Math.max(0, finites.rgbShift));
      if (s < 0.0005) return null;
      return {
        rgbShift: s,
        chromaticAberration: 0,
        mix,
      };
    }
    case "chromatic-haze": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      const ca = Math.min(0.06, Math.max(0, finites.chromaticAberration));
      if (ca < 0.0005) return null;
      return {
        rgbShift: 0,
        chromaticAberration: ca,
        mix,
      };
    }
    default:
      return null;
  }
}
