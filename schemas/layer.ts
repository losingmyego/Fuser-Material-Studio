import type { BlendMode } from "@/schemas/blend-mode";
import type { JsonValue } from "@/schemas/json";
import type { EffectInstance } from "@/schemas/recipe";

export type LayerType =
  | "background-color"
  | "image"
  | "png-shape"
  | "svg"
  | "text"
  | "global";

export type LayerLayoutMode = "free" | "fit" | "fill" | "center";

export interface LayerTransform {
  /** Top-left x in logical canvas pixels before rotation. */
  x: number;
  /** Top-left y in logical canvas pixels before rotation. */
  y: number;
  /** Multiplier on the renderer's intrinsic source width. */
  scaleX: number;
  /** Multiplier on the renderer's intrinsic source height. */
  scaleY: number;
  rotation: number;
  opacity: number;
  blendMode: BlendMode;
}

export interface AppliedRecipe {
  sourceRecipeId: string;
  sourceRecipeName: string;
  styleId?: string;
  styleName?: string;
  params: Record<string, JsonValue>;
  effectStack: EffectInstance[];
}

export type LayerContent =
  | { kind: "background-color"; backgroundColor: string }
  | {
      kind: "raster";
      variant: "image" | "png-shape";
      fileName: string;
      /** Data URL for raster bytes (MVP: in-memory only). */
      dataUrl: string;
      mimeType: string;
    }
  | {
      kind: "svg";
      fileName: string;
      svgText: string;
    }
  | {
      kind: "text";
      text: string;
      fontFamily: string;
      fontSize: number;
      fontWeight: number;
      lineHeight: number;
      letterSpacing: number;
      fill: string;
      align: "left" | "center" | "right";
    }
  | { kind: "global" };

export interface Layer {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  locked: boolean;
  order: number;
  transform: LayerTransform;
  /**
   * Lightweight layout intent reapplied on canvas preset changes.
   * Manual transform edits / drag return this to "free"; not a full constraints system.
   */
  layoutMode: LayerLayoutMode;
  content: LayerContent;
  appliedRecipe: AppliedRecipe | null;
}
