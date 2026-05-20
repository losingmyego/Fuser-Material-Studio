import type { EffectParamMeta, OriginalRecipe } from "@/schemas/recipe";

/** Resolve UI metadata for a parameter key defined on an original recipe. */
export function lookupParamMeta(
  original: OriginalRecipe,
  key: string,
): EffectParamMeta | undefined {
  for (const def of original.effectStack) {
    const hit = def.params[key];
    if (hit) return hit;
  }
  return undefined;
}

/** Ordered param keys as defined on the original (stable inspector ordering). */
export function paramKeysInOriginalOrder(
  original: OriginalRecipe,
): string[] {
  return Object.keys(original.defaultParams);
}
