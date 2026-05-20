import { deepFreeze } from "@/lib/deep-freeze";
import type { OriginalRecipe } from "@/schemas/recipe";

import { debossedFieldRecipe } from "@/data/original-recipes/debossed-field";
import { embossedFieldRecipe } from "@/data/original-recipes/embossed-field";
import { pixelDriftSpatialMaskRecipe } from "@/data/original-recipes/pixel-drift-spatial-mask";
import { pixelDriftRecipe } from "@/data/original-recipes/pixel-drift";
import { signalGrainRecipe } from "@/data/original-recipes/signal-grain";
import { softScanRecipe } from "@/data/original-recipes/soft-scan";
import { syntheticBloomRecipe } from "@/data/original-recipes/synthetic-bloom";
import { xeroxFade2Recipe } from "@/data/original-recipes/xerox-fade-2";
import { xeroxFadeRecipe } from "@/data/original-recipes/xerox-fade";

/** Nine immutable originals — see `data/original-recipes/` and `fuser_material_lab_specs_v3/04_ORIGINAL_TREATMENT_RECIPES.md`. */
export const ORIGINAL_RECIPES = deepFreeze([
  softScanRecipe,
  signalGrainRecipe,
  embossedFieldRecipe,
  debossedFieldRecipe,
  pixelDriftRecipe,
  pixelDriftSpatialMaskRecipe,
  syntheticBloomRecipe,
  xeroxFadeRecipe,
  xeroxFade2Recipe,
]) as unknown as readonly OriginalRecipe[];

export function getOriginalRecipeById(
  id: string,
): OriginalRecipe | undefined {
  return ORIGINAL_RECIPES.find((r) => r.id === id);
}

export { softScanRecipe } from "@/data/original-recipes/soft-scan";
export { signalGrainRecipe } from "@/data/original-recipes/signal-grain";
export { embossedFieldRecipe } from "@/data/original-recipes/embossed-field";
export { debossedFieldRecipe } from "@/data/original-recipes/debossed-field";
export { pixelDriftRecipe } from "@/data/original-recipes/pixel-drift";
export { pixelDriftSpatialMaskRecipe } from "@/data/original-recipes/pixel-drift-spatial-mask";
export { syntheticBloomRecipe } from "@/data/original-recipes/synthetic-bloom";
export { xeroxFadeRecipe } from "@/data/original-recipes/xerox-fade";
export { xeroxFade2Recipe } from "@/data/original-recipes/xerox-fade-2";
