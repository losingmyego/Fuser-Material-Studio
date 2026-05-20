import { deepFreeze } from "@/lib/deep-freeze";
import type { OriginalRecipe } from "@/schemas/recipe";

/**
 * Freezes an original recipe graph at runtime. Typed input; exported references
 * stay {@link OriginalRecipe} for app state compatibility while data is frozen.
 *
 * @see `rendering/ARCHITECTURE_NOTES.md` § Recipe immutability
 */
export function freezeOriginalRecipe<T extends OriginalRecipe>(
  recipe: T,
): OriginalRecipe {
  return deepFreeze(recipe) as unknown as OriginalRecipe;
}
