import type { JsonValue } from "@/schemas/json";

import { effectMix, readOwnString } from "@/rendering/effects/paramUtils";
import {
  PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS,
  type Phase4eSpatialEffectType,
} from "@/rendering/effects/requiredRecipeEffectParams";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";
import { spatialMaskStackStateFromLuminanceStepMerged } from "@/rendering/effects/spatialMaskStackState";
import {
  SPATIAL_4E_OP_DIR_NOISE,
  SPATIAL_4E_OP_DISPLACE,
  SPATIAL_4E_OP_FEATHER_BLEND,
  SPATIAL_4E_OP_MASK_CONFIGURE,
  SPATIAL_4E_OP_MIDTONE_PROT,
  SPATIAL_4E_OP_MISREG,
  SPATIAL_4E_OP_PIXEL_SORT,
  SPATIAL_4E_OP_PIXEL_STRETCH,
  SPATIAL_4E_OP_TEAR,
} from "@/rendering/effects/spatialDriftTypes";
import type { Spatial4ePassParams } from "@/rendering/effects/spatialDriftTypes";

export type { Spatial4ePassParams } from "@/rendering/effects/spatialDriftTypes";

function noiseDirFromString(raw: string): number {
  const s = raw.toLowerCase();
  if (s === "none") return 0;
  if (s === "horizontal") return 1;
  if (s === "vertical") return 2;
  if (s === "radial") return 3;
  return 0;
}

/**
 * Neutral numeric tail for spatial passes. **Regional masking** comes only from
 * {@link spatialMaskStackStateFromLuminanceStepMerged} applied in the runner — not from merged recipe params.
 */
function neutralMaskPadding(
  partial: Partial<Spatial4ePassParams>,
): Pick<
  Spatial4ePassParams,
  | "displacementAmount"
  | "displacementScale"
  | "horizontalTear"
  | "pixelSortAmount"
  | "pixelStretchAmount"
  | "directionalNoiseAmount"
  | "misregistrationX"
  | "misregistrationY"
  | "midtoneProtection"
  | "featherBlendRadiusPx"
  | "featherBlendMix"
> {
  return {
    displacementAmount: partial.displacementAmount ?? 0,
    displacementScale: partial.displacementScale ?? 1,
    horizontalTear: partial.horizontalTear ?? 0,
    pixelSortAmount: partial.pixelSortAmount ?? 0,
    pixelStretchAmount: partial.pixelStretchAmount ?? 0,
    directionalNoiseAmount: partial.directionalNoiseAmount ?? 0,
    misregistrationX: partial.misregistrationX ?? 0,
    misregistrationY: partial.misregistrationY ?? 0,
    midtoneProtection: partial.midtoneProtection ?? 1,
    featherBlendRadiusPx: partial.featherBlendRadiusPx ?? 1,
    featherBlendMix: partial.featherBlendMix ?? 0,
  };
}

function buildParams(
  mix: number,
  op: number,
  active: Partial<Spatial4ePassParams>,
): Spatial4ePassParams {
  const pad = neutralMaskPadding(active);
  return {
    op,
    mix,
    ...pad,
    noiseDir: active.noiseDir ?? 0,
    maskMode: 0,
    maskTargetMode: 0,
    maskThresholdLow: 0,
    maskThresholdHigh: 1,
    maskFeatherPx: 0,
  };
}

function buildConfigureMaskParams(mix: number): Spatial4ePassParams {
  return {
    op: SPATIAL_4E_OP_MASK_CONFIGURE,
    mix,
    displacementAmount: 0,
    displacementScale: 1,
    horizontalTear: 0,
    pixelSortAmount: 0,
    pixelStretchAmount: 0,
    directionalNoiseAmount: 0,
    noiseDir: 0,
    misregistrationX: 0,
    misregistrationY: 0,
    midtoneProtection: 1,
    maskMode: 0,
    maskTargetMode: 0,
    maskThresholdLow: 0,
    maskThresholdHigh: 1,
    maskFeatherPx: 0,
    featherBlendRadiusPx: 1,
    featherBlendMix: 0,
  };
}

type SpatialHandler = (
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
) => Spatial4ePassParams | null;

function readStrict4e(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Record<string, number> | null {
  return readImplementedStrictFiniteMap(effectType, merged);
}

function handleDisplace(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const amt = finites.displacementAmount;
  const sc = finites.displacementScale;
  if (amt < 0.002) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_DISPLACE, {
    displacementAmount: amt,
    displacementScale: sc,
  });
}

function handlePixelSort(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const s = finites.pixelSortAmount;
  if (s < 0.002) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_PIXEL_SORT, {
    pixelSortAmount: s,
  });
}

function handlePixelStretch(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const s = finites.pixelStretchAmount;
  if (s < 0.002) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_PIXEL_STRETCH, {
    pixelStretchAmount: s,
  });
}

function handleTear(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const t = finites.horizontalTear;
  if (t < 0.002) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_TEAR, {
    horizontalTear: t,
  });
}

function handleDirNoise(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const a = finites.directionalNoiseAmount;
  if (a < 0.002) return null;
  const dir = readOwnString(merged, "noiseDirection");
  if (dir === null) return null;
  const nd = noiseDirFromString(dir);
  if (nd === 0) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_DIR_NOISE, {
    directionalNoiseAmount: a,
    noiseDir: nd,
  });
}

function handleMisreg(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const x = finites.misregistrationX;
  const y = finites.misregistrationY;
  if (Math.abs(x) < 0.02 && Math.abs(y) < 0.02) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_MISREG, {
    misregistrationX: x,
    misregistrationY: y,
  });
}

function handleMidtoneProt(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const mp = finites.midtoneProtection;
  if (mp > 0.998) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_MIDTONE_PROT, {
    midtoneProtection: mp,
  });
}

function handleLumMask(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  if (!spatialMaskStackStateFromLuminanceStepMerged(merged).active) return null;
  return buildConfigureMaskParams(effectMix(merged));
}

function handleFeatherBlend(
  effectType: Phase4eSpatialEffectType,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  const finites = readStrict4e(effectType, merged);
  if (!finites) return null;
  const r = finites.featherBlendRadiusPx;
  const mx = finites.featherBlendMix;
  if (mx < 0.002 || r < 0.2) return null;
  return buildParams(effectMix(merged), SPATIAL_4E_OP_FEATHER_BLEND, {
    featherBlendRadiusPx: r,
    featherBlendMix: mx,
  });
}

export const PHASE_4E_SPATIAL_HANDLERS: Record<Phase4eSpatialEffectType, SpatialHandler> = {
  "displacement-warp": handleDisplace,
  "raster-displacement": handleDisplace,
  "pixel-sort": handlePixelSort,
  "pixel-stretch": handlePixelStretch,
  "raster-tear": handleTear,
  "horizontal-tearing": handleTear,
  "directional-noise": handleDirNoise,
  "misregistration-drift": handleMisreg,
  "midtone-protection": handleMidtoneProt,
  "luminance-spatial-mask": handleLumMask,
  "feathered-mask-blend": handleFeatherBlend,
};

function isPhase4eSpatialEffectType(t: string): t is Phase4eSpatialEffectType {
  return Object.prototype.hasOwnProperty.call(PHASE_4E_SPATIAL_HANDLERS, t);
}

function assertPhase4eSpatialHandlersCoverStrictRegistry(): void {
  const regKeys = Object.keys(PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS).sort();
  const hKeys = Object.keys(PHASE_4E_SPATIAL_HANDLERS).sort();
  if (regKeys.length !== hKeys.length || regKeys.some((k, i) => k !== hKeys[i])) {
    throw new Error(
      `Phase 4E spatial: handler map keys out of sync with PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS.\n` +
        `registry (${regKeys.length}): ${regKeys.join(", ")}\n` +
        `handlers (${hKeys.length}): ${hKeys.join(", ")}`,
    );
  }
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertPhase4eSpatialHandlersCoverStrictRegistry();
}

export function resolveSpatialDriftPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): Spatial4ePassParams | null {
  if (!isPhase4eSpatialEffectType(effectType)) return null;
  return PHASE_4E_SPATIAL_HANDLERS[effectType](effectType, merged);
}
