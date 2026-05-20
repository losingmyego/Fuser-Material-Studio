import { newId } from "@/lib/ids";
import type { AppliedRecipe } from "@/schemas/layer";
import type { JsonValue } from "@/schemas/json";
import type { EffectInstance, OriginalRecipe } from "@/schemas/recipe";
import type { SavedStyle } from "@/schemas/style";

function cloneParams(
  source: Record<string, JsonValue>,
): Record<string, JsonValue> {
  return structuredClone(source) as Record<string, JsonValue>;
}

/** Fills in missing top-level param keys from catalog defaults (persisted layers / old saves). */
export function mergeMissingRecipeParamsFromOriginal(
  params: Record<string, JsonValue>,
  original: OriginalRecipe,
): Record<string, JsonValue> {
  const next = { ...params };
  for (const k of Object.keys(original.defaultParams)) {
    if (!Object.prototype.hasOwnProperty.call(next, k)) {
      next[k] = original.defaultParams[k];
    }
  }
  return next;
}

/**
 * Clones an immutable {@link OriginalRecipe} into a layer-owned {@link AppliedRecipe}.
 * Effect instance ids are regenerated so multiple layers never share ids.
 * Uses `structuredClone` so nested data is mutable on the layer even when the
 * catalog recipe is {@link Object.freeze}d (see `freezeOriginalRecipe`).
 *
 * @see `rendering/ARCHITECTURE_NOTES.md` § Recipe immutability
 */
export function originalRecipeToApplied(
  original: OriginalRecipe,
): AppliedRecipe {
  const params = cloneParams(original.defaultParams);
  const effectStack: EffectInstance[] = original.effectStack.map((def) => ({
    id: newId("fx"),
    type: def.type,
    label: def.label,
    enabled: def.enabled,
    params: Object.fromEntries(
      Object.entries(def.params).map(([key, meta]) => [
        key,
        (params[key] ?? meta.value) as JsonValue,
      ]),
    ),
  }));

  return {
    sourceRecipeId: original.id,
    sourceRecipeName: original.name,
    params,
    effectStack,
  };
}

/**
 * Clones a persisted {@link SavedStyle} into a layer-owned {@link AppliedRecipe}.
 * Regenerates effect instance ids so layers never share stack ids.
 * Does not mutate the saved style.
 */
export function savedStyleToApplied(style: SavedStyle): AppliedRecipe {
  return {
    sourceRecipeId: style.sourceRecipeId,
    sourceRecipeName: style.sourceRecipeName,
    styleId: style.id,
    styleName: style.name,
    params: structuredClone(style.params) as Record<string, JsonValue>,
    effectStack: style.effectStack.map((fx) => ({
      id: newId("fx"),
      type: fx.type,
      label: fx.label,
      enabled: fx.enabled,
      params: structuredClone(fx.params) as Record<string, JsonValue>,
    })),
  };
}
