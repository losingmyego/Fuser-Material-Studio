/**
 * **Stack-local spatial mask** for Phase 4E: established by an enabled `luminance-spatial-mask`
 * step and consumed by later `spatial4e` passes in the same `runRecipeEffectStack` invocation.
 *
 * This is **mask configuration propagation**, not a persistent mask texture: each pass still
 * samples mask weights from the **current** stack input (`uTexture`) using these thresholds.
 *
 * @see `rendering/effects/PHASE_4E_SPATIAL_DRIFT.md`
 */
import type { JsonValue } from "@/schemas/json";

import { readOwnFiniteNumber, readOwnString } from "@/rendering/effects/paramUtils";

export type SpatialMaskStackState =
  | { readonly active: false }
  | {
      readonly active: true;
      readonly maskMode: number;
      readonly maskTargetMode: number;
      readonly maskThresholdLow: number;
      readonly maskThresholdHigh: number;
      readonly maskFeatherPx: number;
    };

export const INACTIVE_SPATIAL_MASK_STACK_STATE: SpatialMaskStackState = { active: false };

function maskModeFromString(raw: string): number {
  const s = raw.toLowerCase();
  if (s === "none") return 0;
  if (s === "luminance") return 1;
  if (s === "alpha") return 2;
  if (s === "radial") return 3;
  if (s === "linear") return 4;
  if (s === "noise") return 5;
  return 0;
}

function maskTargetFromString(raw: string): number {
  const s = raw.toLowerCase();
  if (s === "highlights" || s === "lights") return 0;
  if (s === "shadows" || s === "darks") return 1;
  if (s === "midtones") return 2;
  if (s === "custom") return 3;
  return 0;
}

/**
 * Derives stack mask state from merged params of a `luminance-spatial-mask` step (or any caller
 * that carries the same keys). Missing / `"none"` mask type → inactive.
 */
export function spatialMaskStackStateFromLuminanceStepMerged(
  merged: Record<string, JsonValue>,
): SpatialMaskStackState {
  const mt = readOwnString(merged, "maskType");
  if (mt === null || mt.toLowerCase() === "none") {
    return INACTIVE_SPATIAL_MASK_STACK_STATE;
  }
  const tgt = readOwnString(merged, "maskTarget");
  const low = readOwnFiniteNumber(merged, "maskThresholdLow");
  const high = readOwnFiniteNumber(merged, "maskThresholdHigh");
  const feather = readOwnFiniteNumber(merged, "maskFeather");
  if (tgt === null || low === null || high === null || feather === null) {
    return INACTIVE_SPATIAL_MASK_STACK_STATE;
  }
  const maskMode = maskModeFromString(mt);
  if (maskMode === 0) {
    return INACTIVE_SPATIAL_MASK_STACK_STATE;
  }
  return {
    active: true,
    maskMode,
    maskTargetMode: maskTargetFromString(tgt),
    maskThresholdLow: low,
    maskThresholdHigh: high,
    maskFeatherPx: feather,
  };
}
