import type { CanvasSettings } from "@/schemas/canvas";
import type { Layer } from "@/schemas/layer";
import type { OriginalRecipe } from "@/schemas/recipe";
import type { SavedStyle } from "@/schemas/style";
import type { UIState } from "@/schemas/ui";

/** Serializable application state stored in Zustand (no WebGL / Three.js objects). */
export interface MaterialLabState {
  canvas: CanvasSettings;
  layers: Layer[];
  selectedLayerId: string | null;
  originalRecipes: OriginalRecipe[];
  savedStyles: SavedStyle[];
  ui: UIState;
}
