import type { JsonValue } from "@/schemas/json";
import type { LayerType } from "@/schemas/layer";
import type { BlendMode } from "@/schemas/blend-mode";

/**
 * Formal boundary between app state and the WebGL renderer.
 * Must remain JSON-serializable; the renderer consumes this object only.
 *
 * Invariants: `rendering/ARCHITECTURE_NOTES.md` (render boundary, no GPU handles in Zustand).
 */
export const RENDER_DESCRIPTION_SCHEMA_VERSION = "0.1.0" as const;

export type RenderSource =
  | { kind: "none" }
  | { kind: "solid"; color: string }
  | {
      kind: "raster-data-url";
      dataUrl: string;
      mimeType: string;
      /** Optional; for debugging, inspector, export/import readability. Not authoritative for rendering. */
      fileName?: string;
      /** Optional; for debugging, inspector, export/import readability. Not authoritative for rendering. */
      variant?: "image" | "png-shape" | string;
    }
  | { kind: "svg-text"; svg: string }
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
    };

export interface RenderEffectInstance {
  id: string;
  type: string;
  label: string;
  enabled: boolean;
  params: Record<string, JsonValue>;
}

export interface RenderAppliedRecipe {
  sourceRecipeId: string;
  sourceRecipeName: string;
  styleId?: string;
  styleName?: string;
  params: Record<string, JsonValue>;
  effectStack: RenderEffectInstance[];
}

export interface RenderLayerItem {
  id: string;
  layerType: LayerType;
  name: string;
  visible: boolean;
  order: number;
  locked: boolean;
  transform: {
    x: number;
    y: number;
    scaleX: number;
    scaleY: number;
    rotation: number;
    opacity: number;
    blendMode: BlendMode;
  };
  /** Key into `sources`, or null when there is nothing to rasterize yet. */
  sourceId: string | null;
  appliedRecipe: RenderAppliedRecipe | null;
}

export interface RenderGlobalPass {
  layerId: string;
  name: string;
  visible: boolean;
  locked: boolean;
  appliedRecipe: RenderAppliedRecipe | null;
}

export interface RenderDescription {
  schemaVersion: typeof RENDER_DESCRIPTION_SCHEMA_VERSION;
  updatedAt: string;
  /**
   * **Logical composition** for layout, recipe semantics, and procedural scale (`uLogicalSize`).
   * Preview may scale the GL canvas with CSS/DPR; `width`/`height` here remain the authoring source of truth.
   * `exportScale` multiplies output resolution only — it does not change procedural behavior
   * (see `rendering/effects/PROCEDURAL_SCALE_MODEL.md`).
   */
  canvas: {
    /** Logical width in composition pixels — preset-driven or custom; validated in `patchCanvasSettings`. */
    width: number;
    /** Logical height in composition pixels — preset-driven or custom; validated in `patchCanvasSettings`. */
    height: number;
    /** Canvas chrome behind the preview; not part of blend/export math. */
    backgroundPreviewColor: string;
    /**
     * Export/output resolution multiplier only — **not** folded into procedural uniforms; must not change aspect or recipe intent.
     * Validated with dimensions in `lib/canvas-settings-validation.ts` at store write and again before PNG export.
     */
    exportScale: number;
    /** Echo of app `CanvasSettings.presetId` when an approved preset is active; not consumed by GL math. */
    presetId?: string;
    /** Echo of app `CanvasSettings.presetLabel` (aspect-ratio title, e.g. "4:5") when set. */
    presetLabel?: string;
  };
  sources: Record<string, RenderSource>;
  /** Composition layers, not including global (bottom → top). */
  layers: RenderLayerItem[];
  global: RenderGlobalPass | null;
}
