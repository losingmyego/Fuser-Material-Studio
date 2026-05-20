import type { JsonValue } from "@/schemas/json";

import { effectMix } from "@/rendering/effects/paramUtils";
import {
  PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS,
  type Phase4dReliefEffectType,
} from "@/rendering/effects/requiredRecipeEffectParams";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";

/** Shader `uReliefOp` in {@link reliefEmbossMaterial.ts}. */
export const RELIEF_OP_HEIGHT_PREP = 0;
export const RELIEF_OP_DIRECTIONAL = 1;
export const RELIEF_OP_HIGHLIGHT = 2;
export const RELIEF_OP_CONTOUR_SHADOW = 3;
export const RELIEF_OP_SOFT_CONTOUR = 4;
export const RELIEF_OP_EDGE_BEVEL = 5;
export const RELIEF_OP_AO = 6;
export const RELIEF_OP_AMBIENT_SHADOW = 7;
export const RELIEF_OP_SURFACE_NOISE = 8;

export type ReliefPassParams = {
  op: number;
  mix: number;
  lightAngleRad: number;
  reliefStrength: number;
  deboss: boolean;
  heightMapBlur: number;
  surfaceNoise: number;
  highlightAmount: number;
  shadowAmount: number;
  bevelWidthPx: number;
  shadowSoftness: number;
  ambient: number;
};

function baseUniforms(
  mix: number,
  partial: Partial<Omit<ReliefPassParams, "op" | "mix">>,
  op: number,
): ReliefPassParams {
  return {
    op,
    mix,
    lightAngleRad: partial.lightAngleRad ?? 0,
    reliefStrength: partial.reliefStrength ?? 0,
    deboss: partial.deboss ?? false,
    heightMapBlur: partial.heightMapBlur ?? 0,
    surfaceNoise: partial.surfaceNoise ?? 0,
    highlightAmount: partial.highlightAmount ?? 0,
    shadowAmount: partial.shadowAmount ?? 0,
    bevelWidthPx: partial.bevelWidthPx ?? 1,
    shadowSoftness: partial.shadowSoftness ?? 0,
    ambient: partial.ambient ?? 0,
  };
}

function readStrictReliefFiniteMap(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): Record<string, number> | null {
  return readImplementedStrictFiniteMap(effectType, merged);
}

type ReliefHandler = (
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
) => ReliefPassParams | null;

function handleHeightPrepBoth(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const heightMapBlur = finites.heightMapBlur;
  const surfaceNoise = finites.surfaceNoise;
  if (heightMapBlur < 0.05 && surfaceNoise < 0.002) return null;
  return baseUniforms(mix, { heightMapBlur, surfaceNoise }, RELIEF_OP_HEIGHT_PREP);
}

function handleDirectionalEmboss(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { lightAngle, embossIntensity } = finites;
  if (embossIntensity < 0.0005) return null;
  return baseUniforms(
    mix,
    {
      lightAngleRad: (lightAngle * Math.PI) / 180,
      reliefStrength: embossIntensity,
      deboss: false,
      bevelWidthPx: 1,
    },
    RELIEF_OP_DIRECTIONAL,
  );
}

function handleReversedDeboss(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { lightAngle, debossIntensity } = finites;
  if (debossIntensity < 0.0005) return null;
  return baseUniforms(
    mix,
    {
      lightAngleRad: (lightAngle * Math.PI) / 180,
      reliefStrength: debossIntensity,
      deboss: true,
      bevelWidthPx: 1,
    },
    RELIEF_OP_DIRECTIONAL,
  );
}

function handleRaisedHighlight(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { highlightAmount, bevelWidth } = finites;
  if (highlightAmount < 0.0005) return null;
  return baseUniforms(
    mix,
    { highlightAmount, bevelWidthPx: Math.max(0.2, bevelWidth) },
    RELIEF_OP_HIGHLIGHT,
  );
}

function handleContourShadow(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { shadowAmount, bevelWidth } = finites;
  if (shadowAmount < 0.0005) return null;
  return baseUniforms(
    mix,
    { shadowAmount, bevelWidthPx: Math.max(0.2, bevelWidth) },
    RELIEF_OP_CONTOUR_SHADOW,
  );
}

function handleSoftenedContour(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { shadowSoftness } = finites;
  if (shadowSoftness < 0.002) return null;
  return baseUniforms(
    mix,
    { shadowSoftness, bevelWidthPx: 1 },
    RELIEF_OP_SOFT_CONTOUR,
  );
}

function handleEdgeBevel(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { bevelWidth } = finites;
  if (bevelWidth < 0.05) return null;
  return baseUniforms(mix, { bevelWidthPx: bevelWidth }, RELIEF_OP_EDGE_BEVEL);
}

function handleAmbientOcclusion(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { ambientOcclusion } = finites;
  if (ambientOcclusion < 0.002) return null;
  return baseUniforms(mix, { ambient: ambientOcclusion }, RELIEF_OP_AO);
}

function handleAmbientShadowing(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { ambientShadow } = finites;
  if (ambientShadow < 0.002) return null;
  return baseUniforms(mix, { ambient: ambientShadow }, RELIEF_OP_AMBIENT_SHADOW);
}

function handleSurfaceNoise(
  effectType: Phase4dReliefEffectType,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  const mix = effectMix(merged);
  const finites = readStrictReliefFiniteMap(effectType, merged);
  if (!finites) return null;
  const { surfaceNoise } = finites;
  if (surfaceNoise < 0.002) return null;
  return baseUniforms(mix, { surfaceNoise }, RELIEF_OP_SURFACE_NOISE);
}

/**
 * Every {@link Phase4dReliefEffectType} maps to exactly one handler (parity with
 * {@link PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS}, mirroring `PHASE_4C_HANDLERS`).
 */
export const PHASE_4D_RELIEF_HANDLERS: Record<Phase4dReliefEffectType, ReliefHandler> = {
  "height-map": handleHeightPrepBoth,
  "recessed-height-map": handleHeightPrepBoth,
  "directional-lighting": handleDirectionalEmboss,
  "reversed-lighting": handleReversedDeboss,
  "raised-highlight": handleRaisedHighlight,
  "contour-shadow": handleContourShadow,
  "softened-contour": handleSoftenedContour,
  "edge-beveling": handleEdgeBevel,
  "ambient-occlusion-pass": handleAmbientOcclusion,
  "ambient-shadowing": handleAmbientShadowing,
  "surface-noise-pass": handleSurfaceNoise,
};

function isPhase4dReliefEffectType(t: string): t is Phase4dReliefEffectType {
  return Object.prototype.hasOwnProperty.call(PHASE_4D_RELIEF_HANDLERS, t);
}

function assertPhase4dReliefHandlersCoverStrictRegistry(): void {
  const regKeys = Object.keys(PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS).sort();
  const hKeys = Object.keys(PHASE_4D_RELIEF_HANDLERS).sort();
  if (regKeys.length !== hKeys.length || regKeys.some((k, i) => k !== hKeys[i])) {
    throw new Error(
      `Phase 4D relief: handler map keys out of sync with PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS.\n` +
        `registry (${regKeys.length}): ${regKeys.join(", ")}\n` +
        `handlers (${hKeys.length}): ${hKeys.join(", ")}`,
    );
  }
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertPhase4dReliefHandlersCoverStrictRegistry();
}

/**
 * Phase 4D relief / emboss / deboss fullscreen passes.
 * Dispatches via {@link PHASE_4D_RELIEF_HANDLERS}; strict numerics from the shared registry only.
 */
export function resolveReliefPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): ReliefPassParams | null {
  if (!isPhase4dReliefEffectType(effectType)) return null;
  return PHASE_4D_RELIEF_HANDLERS[effectType](effectType, merged);
}
