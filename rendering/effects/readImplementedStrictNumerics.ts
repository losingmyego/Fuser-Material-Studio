import type { JsonValue } from "@/schemas/json";

import { readOwnFiniteNumber } from "@/rendering/effects/paramUtils";
import { getImplementedStrictNumericKeys } from "@/rendering/effects/requiredRecipeEffectParams";
import { warnMissingStrictRecipeParam } from "@/rendering/effects/strictRecipeParamWarn";

/**
 * Reads every strict numeric key for `effectType` from `merged` (own + finite). Returns `null` if any
 * key is missing or invalid, after a deduped dev warning per key.
 * Covers Phase 4A–4F types in `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS` (relief rows come from
 * `PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS`, spatial rows from
 * `PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS`, Phase 4F optical rows from
 * `PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS`, Phase 4F color/palette rows from
 * `PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS`, each spread in `requiredRecipeEffectParams.ts`).
 */
export function readImplementedStrictFiniteMap(
  effectType: string,
  merged: Record<string, JsonValue>,
): Record<string, number> | null {
  const keyList = getImplementedStrictNumericKeys(effectType);
  if (!keyList?.length) return null;
  const out: Record<string, number> = {};
  for (const key of keyList) {
    const v = readOwnFiniteNumber(merged, key);
    if (v === null) {
      warnMissingStrictRecipeParam(effectType, key);
      return null;
    }
    out[key] = v;
  }
  return out;
}
