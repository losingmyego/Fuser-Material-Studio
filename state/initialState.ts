import { ORIGINAL_RECIPES } from "@/data/original-recipes";
import { DEFAULT_CANVAS_PRESET } from "@/data/canvas-presets";
import { validateCanvasSettings } from "@/lib/canvas-settings-validation";
import { assertOriginalRecipesCatalogValid } from "@/lib/recipe-effect-validation";
import type { CanvasSettings } from "@/schemas/canvas";
import type { MaterialLabState } from "@/schemas/app-state";

if (process.env.NODE_ENV !== "production") {
  // Dev-only catalog authoring (`ok` / errors only). Save/export: assertRecipeValidForPersistence in all envs.
  assertOriginalRecipesCatalogValid(ORIGINAL_RECIPES);
}

export const defaultCanvas: CanvasSettings = {
  width: DEFAULT_CANVAS_PRESET.width,
  height: DEFAULT_CANVAS_PRESET.height,
  backgroundPreviewColor: "#d4d4d4",
  exportScale: 1,
  presetId: DEFAULT_CANVAS_PRESET.id,
  presetLabel: DEFAULT_CANVAS_PRESET.title,
};

const defaultCanvasValidated = validateCanvasSettings(defaultCanvas);
if (!defaultCanvasValidated.ok) {
  throw new Error(`defaultCanvas: ${defaultCanvasValidated.message}`);
}

export const initialMaterialLabState: MaterialLabState = {
  canvas: defaultCanvasValidated.merged,
  layers: [],
  selectedLayerId: null,
  originalRecipes: [...ORIGINAL_RECIPES],
  savedStyles: [],
  ui: { lastError: null },
};
