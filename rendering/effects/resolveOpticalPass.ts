import type { JsonValue } from "@/schemas/json";

import { effectMix } from "@/rendering/effects/paramUtils";
import {
  PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS,
  type Phase4fOpticalEffectType,
} from "@/rendering/effects/requiredRecipeEffectParams";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";

export type OpticalBloomPassParams = {
  mix: number;
  threshold: number;
  knee: number;
  blurRadiusPx: number;
  intensity: number;
};

export type OpticalDiffusionPassParams = {
  mix: number;
  diffusion: number;
  blurRadiusPx: number;
};

export type OpticalVignettePassParams = {
  mix: number;
  intensity: number;
  radius: number;
  softness: number;
};

export type Optical4fResolvedPass =
  | { kind: "opticalBloom"; params: OpticalBloomPassParams }
  | { kind: "opticalDiffusion"; params: OpticalDiffusionPassParams }
  | { kind: "opticalVignette"; params: OpticalVignettePassParams };

type OpticalHandler = (
  effectType: Phase4fOpticalEffectType,
  merged: Record<string, JsonValue>,
) => Optical4fResolvedPass | null;

function readStrict(et: Phase4fOpticalEffectType, merged: Record<string, JsonValue>) {
  return readImplementedStrictFiniteMap(et, merged);
}

function handleHighlightBloom(
  effectType: Phase4fOpticalEffectType,
  merged: Record<string, JsonValue>,
): Optical4fResolvedPass | null {
  const f = readStrict(effectType, merged);
  if (!f) return null;
  const intensity = f.bloomAmount;
  const knee = f.highlightGlow;
  const thr = f.bloomThreshold;
  const blur = f.bloomBlurRadiusPx;
  if (intensity < 0.002 || blur < 0.2) return null;
  return {
    kind: "opticalBloom",
    params: {
      mix: effectMix(merged),
      threshold: Math.max(0, Math.min(1, thr)),
      knee: Math.max(0, Math.min(1, knee)),
      blurRadiusPx: Math.max(0.2, blur),
      intensity: Math.max(0, Math.min(4, intensity)),
    },
  };
}

function handleFaintBloom(
  effectType: Phase4fOpticalEffectType,
  merged: Record<string, JsonValue>,
): Optical4fResolvedPass | null {
  const f = readStrict(effectType, merged);
  if (!f) return null;
  const intensity = f.bloomAmount;
  const knee = f.bloomKnee;
  const thr = f.bloomThreshold;
  const blur = f.bloomBlurRadiusPx;
  if (intensity < 0.002 || blur < 0.2) return null;
  return {
    kind: "opticalBloom",
    params: {
      mix: effectMix(merged),
      threshold: Math.max(0, Math.min(1, thr)),
      knee: Math.max(0, Math.min(1, knee)),
      blurRadiusPx: Math.max(0.2, blur),
      intensity: Math.max(0, Math.min(3, intensity)),
    },
  };
}

function handleLensDiffusion(
  effectType: Phase4fOpticalEffectType,
  merged: Record<string, JsonValue>,
): Optical4fResolvedPass | null {
  const f = readStrict(effectType, merged);
  if (!f) return null;
  const d = f.diffusion;
  const blur = f.diffusionRadiusPx;
  if (d < 0.002 || blur < 0.2) return null;
  return {
    kind: "opticalDiffusion",
    params: {
      mix: effectMix(merged),
      diffusion: Math.max(0, Math.min(1, d)),
      blurRadiusPx: Math.max(0.2, blur),
    },
  };
}

function handleVignette(
  effectType: Phase4fOpticalEffectType,
  merged: Record<string, JsonValue>,
): Optical4fResolvedPass | null {
  const f = readStrict(effectType, merged);
  if (!f) return null;
  const inten = f.vignetteIntensity;
  if (inten < 0.002) return null;
  return {
    kind: "opticalVignette",
    params: {
      mix: effectMix(merged),
      intensity: Math.max(0, Math.min(1, inten)),
      radius: Math.max(0, Math.min(1.5, f.vignetteRadius)),
      softness: Math.max(0.02, Math.min(2, f.vignetteSoftness)),
    },
  };
}

export const PHASE_4F_OPTICAL_HANDLERS: Record<Phase4fOpticalEffectType, OpticalHandler> = {
  "highlight-bloom": handleHighlightBloom,
  "faint-bloom": handleFaintBloom,
  "lens-diffusion": handleLensDiffusion,
  "subtle-vignette": handleVignette,
};

function isPhase4fOpticalEffectType(t: string): t is Phase4fOpticalEffectType {
  return Object.prototype.hasOwnProperty.call(PHASE_4F_OPTICAL_HANDLERS, t);
}

function assertPhase4fOpticalHandlersCoverStrictRegistry(): void {
  const regKeys = Object.keys(PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS).sort();
  const hKeys = Object.keys(PHASE_4F_OPTICAL_HANDLERS).sort();
  if (regKeys.length !== hKeys.length || regKeys.some((k, i) => k !== hKeys[i])) {
    throw new Error(
      `Phase 4F optical: handler map keys out of sync with PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS.\n` +
        `registry (${regKeys.length}): ${regKeys.join(", ")}\n` +
        `handlers (${hKeys.length}): ${hKeys.join(", ")}`,
    );
  }
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertPhase4fOpticalHandlersCoverStrictRegistry();
}

export function resolveOpticalPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): Optical4fResolvedPass | null {
  if (!isPhase4fOpticalEffectType(effectType)) return null;
  return PHASE_4F_OPTICAL_HANDLERS[effectType](effectType, merged);
}
