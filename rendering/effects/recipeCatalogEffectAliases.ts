import type { JsonValue } from "@/schemas/json";

/**
 * **Recipe catalog normalization** — legacy or alternate catalog `effectType` strings that resolve through an
 * implemented processor under a different canonical name. Expand **before** dispatch in
 * {@link resolveRecipeEffectPass} so processors stay single-path; validation still uses the **original** type +
 * its strict param row (see {@link IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS}).
 *
 * @see `rendering/effects/RECIPE_CATALOG_ALIASES.md` · `ARCHITECTURE_NOTES.md` (catalog normalization)
 */

export type RecipeCatalogEffectAliasDoc = {
  readonly canonicalType: string;
  /** Why this alias exists; param mapping notes. */
  readonly notes: string;
};

/** Stable documentation order for audits and docs generation. */
export const RECIPE_CATALOG_EFFECT_ALIAS_DOCS: Readonly<
  Record<string, RecipeCatalogEffectAliasDoc>
> = {
  "highlight-glow": {
    canonicalType: "highlight-bloom",
    notes:
      "Compatibility alias only: same Phase 4F highlight bloom as `highlight-bloom` (identity merge; same strict keys). **Not** used by the nine frozen originals — supported for imported JSON / saved styles. Do not infer original-catalog content from this entry.",
  },
  "warped-alignment": {
    canonicalType: "misregistration-drift",
    notes:
      "Maps to misregistration drift: `misalignment` → `misregistrationX` (logical px). Normalized `warpAmount` → `misregistrationY` = `warpAmount * warpToMisregistrationScale` (logical px); **`warpToMisregistrationScale` is strict, recipe-authored** — no implicit constant in alias code.",
  },
} as const;

function readFiniteNumber(merged: Record<string, JsonValue>, key: string): number | null {
  const v = merged[key];
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return v;
}

export type ExpandedRecipeCatalogEffect = {
  effectType: string;
  merged: Record<string, JsonValue>;
};

/**
 * **`warped-alignment`:** `misregistrationY = warpAmount * warpToMisregistrationScale` (both factors from merged
 * params; scale is **strict** — see `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS`). Pure linear mapping, no defaults.
 */
export function expandRecipeCatalogEffectAlias(
  effectType: string,
  merged: Record<string, JsonValue>,
): ExpandedRecipeCatalogEffect {
  if (effectType === "highlight-glow") {
    return { effectType: "highlight-bloom", merged };
  }

  if (effectType === "warped-alignment") {
    const mx = readFiniteNumber(merged, "misalignment");
    const wy = readFiniteNumber(merged, "warpAmount");
    const scale = readFiniteNumber(merged, "warpToMisregistrationScale");
    if (mx === null || wy === null || scale === null) {
      return { effectType, merged };
    }
    return {
      effectType: "misregistration-drift",
      merged: {
        ...merged,
        misregistrationX: mx,
        misregistrationY: wy * scale,
      },
    };
  }

  return { effectType, merged };
}
