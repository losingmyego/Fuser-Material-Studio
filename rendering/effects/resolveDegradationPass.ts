import type { JsonValue } from "@/schemas/json";

import { effectMix } from "@/rendering/effects/paramUtils";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";
import {
  PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS,
} from "@/rendering/effects/requiredRecipeEffectParams";

export { PHASE_4C_DEGRADATION_EFFECT_TYPES } from "@/rendering/effects/requiredRecipeEffectParams";

/** Every strict Phase 4C catalog entry must have exactly one handler below (enforced by `Record<Strict4cType, …>` + dev key check). */
export type Strict4cEffectType = keyof typeof PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS;

/**
 * Phase 4C degradation pass resolvers.
 * Strict param names come only from `PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS` via {@link readStrict4cFiniteMap}.
 */

/** Phase 4C strict keys are a subset of {@link readImplementedStrictFiniteMap}. */
function readStrict4cFiniteMap(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Record<string, number> | null {
  return readImplementedStrictFiniteMap(effectType, merged);
}

export type PixelatePassParams = {
  /** Logical pixels per block side (≥ 1). */
  pixelSize: number;
  mix: number;
};

export type QuantizePassParams = {
  colorLevels: number;
  mix: number;
};

export type OrderedDitherPassParams = {
  /** 0–1 scales Bayer strength. */
  strength: number;
  /** Posterization levels before dither (2–64 typical). */
  levels: number;
  mix: number;
};

export type UnsharpPassParams = {
  amount: number;
  mix: number;
};

export type JpegArtifactPassParams = {
  amount: number;
  mix: number;
};

export type EdgeInstabilityPassParams = {
  amount: number;
  mix: number;
};

export type PhotocopyStreaksPassParams = {
  opacity: number;
  mix: number;
};

export type UnevenContrastPassParams = {
  amount: number;
  mix: number;
};

export type ScratchDustPassParams = {
  amount: number;
  mix: number;
};

export type Phase4cResolved =
  | { kind: "pixelate"; params: PixelatePassParams }
  | { kind: "quantize"; params: QuantizePassParams }
  | { kind: "orderedDither"; params: OrderedDitherPassParams }
  | { kind: "unsharp"; params: UnsharpPassParams }
  | { kind: "jpegArtifact"; params: JpegArtifactPassParams }
  | { kind: "edgeInstability"; params: EdgeInstabilityPassParams }
  | { kind: "photocopyStreaks"; params: PhotocopyStreaksPassParams }
  | { kind: "unevenContrast"; params: UnevenContrastPassParams }
  | { kind: "scratchDust"; params: ScratchDustPassParams };

type Phase4cHandler = (
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
) => Phase4cResolved | null;

function pixelateHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const raw = finites.pixelationSize;
  const sz = Math.max(1, Math.min(256, raw));
  if (sz < 1.01) return null;
  return { kind: "pixelate", params: { pixelSize: sz, mix: effectMix(merged) } };
}

function quantizeHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const levels = Math.round(Math.max(2, Math.min(256, finites.quantizeColors)));
  return { kind: "quantize", params: { colorLevels: levels, mix: effectMix(merged) } };
}

function orderedDitherHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const dRaw = finites.ditherAmount;
  if (dRaw < 0.01) return null;
  const levels = Math.round(Math.max(2, Math.min(64, finites.ditherLevels)));
  return {
    kind: "orderedDither",
    params: {
      strength: Math.min(1, dRaw),
      levels,
      mix: effectMix(merged),
    },
  };
}

function unsharpHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const s = finites.sharpen;
  if (s < 0.001) return null;
  return { kind: "unsharp", params: { amount: Math.min(1, Math.max(0, s)), mix: effectMix(merged) } };
}

function jpegHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const a = finites.jpegArtifacts;
  if (a < 0.01) return null;
  return { kind: "jpegArtifact", params: { amount: Math.min(1, a), mix: effectMix(merged) } };
}

function edgeInstabilityHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const a = finites.edgeInstability;
  if (a < 0.001) return null;
  return { kind: "edgeInstability", params: { amount: Math.min(1, a), mix: effectMix(merged) } };
}

function photocopyStreaksHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const o = finites.streakOpacity;
  if (o < 0.005) return null;
  return {
    kind: "photocopyStreaks",
    params: { opacity: Math.min(1, Math.max(0, o)), mix: effectMix(merged) },
  };
}

function unevenContrastHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const a = finites.unevenContrast;
  if (a < 0.01) return null;
  return { kind: "unevenContrast", params: { amount: Math.min(1, Math.max(0, a)), mix: effectMix(merged) } };
}

function scratchDustHandler(
  effectType: Strict4cEffectType,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  const finites = readStrict4cFiniteMap(effectType, merged);
  if (!finites) return null;
  const a = finites.scratchAmount;
  if (a < 0.005) return null;
  return { kind: "scratchDust", params: { amount: Math.min(1, Math.max(0, a)), mix: effectMix(merged) } };
}

const PHASE_4C_HANDLERS: Record<Strict4cEffectType, Phase4cHandler> = {
  "reduced-fidelity": pixelateHandler,
  "pixelation-pass": pixelateHandler,
  "color-quantize": quantizeHandler,
  "quantize-pass": quantizeHandler,
  "dither-pass": orderedDitherHandler,
  "localized-dither": orderedDitherHandler,
  "edge-sharpen": unsharpHandler,
  "jpeg-artifacts": jpegHandler,
  "edge-instability": edgeInstabilityHandler,
  "photocopy-streaks": photocopyStreaksHandler,
  "uneven-contrast": unevenContrastHandler,
  "scratches-dust": scratchDustHandler,
};

function isStrict4cEffectType(t: string): t is Strict4cEffectType {
  return Object.prototype.hasOwnProperty.call(PHASE_4C_HANDLERS, t);
}

function assertPhase4cHandlersCoverStrictRegistry(): void {
  const strictKeys = Object.keys(PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS).sort();
  const handlerKeys = Object.keys(PHASE_4C_HANDLERS).sort();
  if (strictKeys.length !== handlerKeys.length || strictKeys.some((k, i) => k !== handlerKeys[i])) {
    throw new Error(
      `Phase 4C: handler map keys out of sync with PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS.\n` +
        `registry (${strictKeys.length}): ${strictKeys.join(", ")}\n` +
        `handlers (${handlerKeys.length}): ${handlerKeys.join(", ")}`,
    );
  }
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertPhase4cHandlersCoverStrictRegistry();
}

/**
 * Resolve a strict Phase 4C stack step. Unknown `effectType` → `null`.
 */
export function resolvePhase4cPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): Phase4cResolved | null {
  if (!isStrict4cEffectType(effectType)) return null;
  return PHASE_4C_HANDLERS[effectType](effectType, merged);
}
