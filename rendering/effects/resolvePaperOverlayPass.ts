import type { JsonValue } from "@/schemas/json";

import { effectMix, readOwnFiniteNumber, readOwnString } from "@/rendering/effects/paramUtils";
import {
  PAPER_TEXTURE_BLEND_MODE_OPTIONS,
} from "@/rendering/effects/requiredRecipeEffectParams";
import {
  warnInvalidStrictRecipeStringParam,
  warnMissingStrictRecipeParam,
} from "@/rendering/effects/strictRecipeParamWarn";

/** multiply, screen, overlay-ish, technical darkening, normal (straight paper tint). */
export type PaperBlendModeIdx = 0 | 1 | 2 | 3 | 4;

export type PaperOverlayPassParams = {
  opacity: number;
  blendMode: PaperBlendModeIdx;
  mix: number;
};

const BLEND_OPTION_SET = new Set<string>(PAPER_TEXTURE_BLEND_MODE_OPTIONS);

export function paperBlendModeIdxFromCatalogString(
  raw: string,
): PaperBlendModeIdx | null {
  const s = raw.toLowerCase();
  if (!BLEND_OPTION_SET.has(s)) return null;
  if (s === "normal") return 4;
  if (s === "screen") return 1;
  if (s === "overlay" || s === "soft-light") return 2;
  if (s === "multiply") return 0;
  return null;
}

export function resolvePaperOverlayPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): PaperOverlayPassParams | null {
  if (effectType !== "paper-texture" && effectType !== "paper-texture-faint") {
    return null;
  }
  const opRaw = readOwnFiniteNumber(merged, "paperTextureOpacity");
  if (opRaw === null) {
    warnMissingStrictRecipeParam(effectType, "paperTextureOpacity");
    return null;
  }
  if (opRaw < 0.005) return null;

  const modeStr = readOwnString(merged, "paperTextureBlendMode");
  if (modeStr === null) {
    warnMissingStrictRecipeParam(effectType, "paperTextureBlendMode");
    return null;
  }
  const blendMode = paperBlendModeIdxFromCatalogString(modeStr.trim());
  if (blendMode === null) {
    warnInvalidStrictRecipeStringParam(effectType, "paperTextureBlendMode");
    return null;
  }

  return {
    opacity: Math.min(1, Math.max(0, opRaw)),
    blendMode,
    mix: effectMix(merged),
  };
}

export function resolveTechnicalOverlayPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): PaperOverlayPassParams | null {
  if (effectType !== "technical-overlay") return null;
  const opRaw = readOwnFiniteNumber(merged, "overlayOpacity");
  if (opRaw === null) {
    warnMissingStrictRecipeParam("technical-overlay", "overlayOpacity");
    return null;
  }
  if (opRaw < 0.005) return null;
  return {
    opacity: Math.min(1, Math.max(0, opRaw)),
    blendMode: 3,
    mix: effectMix(merged),
  };
}
