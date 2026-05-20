import type { JsonValue } from "@/schemas/json";

import { effectMix } from "@/rendering/effects/paramUtils";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";
import {
  neutralTonalUniforms,
  type TonalUniformSet,
} from "@/rendering/effects/tonal/tonalShaderMaterial";

/**
 * Build one tonal pass for this stack step. `null` = no Phase 4A tonal contribution (pass-through).
 * Texture/optical steps (blur, grain pass, etc.) are resolved separately in {@link resolveRecipeEffectPass}.
 */
export function tonalUniformsForEffectStep(
  effectType: string,
  merged: Record<string, JsonValue>,
): TonalUniformSet | null {
  const mix = effectMix(merged);
  const u = neutralTonalUniforms();
  u.uMix = mix;

  switch (effectType) {
    case "contrast-compression": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uContrast = Math.max(0.05, finites.contrast);
      u.uWhiteCompression = Math.max(0, Math.min(1, finites.whiteCompression));
      return u;
    }
    case "saturation-reduction": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uSaturation = Math.max(0, finites.saturation);
      return u;
    }
    case "lifted-blacks": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uBlackLift = Math.max(0, Math.min(1, finites.blackLift));
      return u;
    }
    case "monochrome-grain": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      const g = finites.grainAmount;
      u.uGrayscale = Math.max(0, Math.min(1, g * 1.8));
      u.uSaturation = Math.max(0, 1 - g * 0.9);
      u.uFilmGrain = g;
      u.uFilmGrainScale = Math.max(0.15, finites.grainScale);
      return u;
    }
    case "contrast-sharpening":
    case "low-contrast-tonal":
    case "midtone-contrast":
    case "balanced-contrast": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uContrast = Math.max(0.05, finites.contrast);
      return u;
    }
    case "low-detail-soft": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uContrast = Math.max(0.05, finites.contrast);
      u.uSaturation = Math.max(0, finites.saturation);
      return u;
    }
    case "compressed-highlights": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uHighlightCompression = Math.max(
        0,
        Math.min(1, finites.highlightCompression),
      );
      return u;
    }
    case "midtone-crushing": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uContrast = Math.max(0.05, finites.contrast);
      u.uBlackCrush = Math.max(0, Math.min(1, finites.blackCrush));
      return u;
    }
    case "soft-threshold": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uThresholdCenter = Math.max(
        0.02,
        Math.min(0.98, finites.thresholdSoft),
      );
      u.uThresholdMix = 1;
      return u;
    }
    case "overexposed-whites": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uWhiteClip = Math.max(0, Math.min(1, finites.whiteClip));
      return u;
    }
    case "tonal-brightness": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uBrightness = finites.brightness;
      return u;
    }
    case "tonal-exposure": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uExposure = finites.exposure;
      return u;
    }
    case "xerox-tonal-map": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      u.uXeroShadowCrush = Math.max(0, Math.min(1, finites.shadowCrush));
      u.uXeroMidtoneCrush = Math.max(0, Math.min(1, finites.midtoneCrush));
      u.uXeroHighlightPreserve = Math.max(
        0,
        Math.min(1, finites.highlightPreserve),
      );
      u.uXeroThresholdMix = Math.max(0, Math.min(1, finites.thresholdMix));
      u.uXeroThresholdFeather = Math.max(
        0,
        Math.min(1, finites.thresholdFeather),
      );
      u.uXeroThresholdCenter = Math.max(
        0.02,
        Math.min(0.98, finites.thresholdCenter),
      );
      u.uTonerSaturation = Math.max(0, Math.min(1, finites.tonerSaturation));
      return u;
    }
    default:
      return null;
  }
}
