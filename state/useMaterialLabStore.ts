import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";

import { getCanvasPreset } from "@/data/canvas-presets";
import {
  validateCanvasSettings,
  validateMergedCanvasSettings,
} from "@/lib/canvas-settings-validation";
import { deriveRenderDescription } from "@/lib/derive-render-description";
import { validateExportScaleValue } from "@/lib/export-scale";
import {
  createBackgroundColorLayer,
  defaultTransform,
  createGlobalLayer,
  createRasterLayer,
  createSvgLayer,
  createTextLayer,
  nextOrder,
  reindexLayerOrders,
} from "@/lib/layer-factory";
import {
  centerLayerTransformPatch,
  fillLayerTransformPatch,
  fitLayerTransformPatch,
  getLayerIntrinsicSize,
  isResizableVisualLayer,
  isVisualTransformLayer,
  layoutIntentPatchForLayer,
  resizeLayerFromHandleTransformPatch,
  supportsFitFillLayout,
  type LayerIntrinsicSize,
  type LayerResizeHandle,
  type VisualTransformLayer,
} from "@/lib/layer-layout-actions";
import {
  mergeMissingRecipeParamsFromOriginal,
  originalRecipeToApplied,
  savedStyleToApplied,
} from "@/lib/recipe-clone";
import { assertRecipeValidForPersistence } from "@/lib/recipe-effect-validation";
import { evaluateSavedStyleGate } from "@/lib/saved-style-gate";
import {
  savedStyleDuplicate,
  savedStyleFromAppliedRecipe,
} from "@/lib/saved-style-factory";
import {
  createSavedStylesPersistEnvelope,
  migrateLegacyPersistedSlice,
  normalizePersistedEnvelopeToStyles,
  type PersistPartial,
} from "@/lib/saved-styles-storage";
import {
  isPngMime,
  isRasterImageMime,
  readFileAsDataUrl,
  readFileAsText,
} from "@/lib/file-upload";
import type { CanvasSettings } from "@/schemas/canvas";
import type { MaterialLabState } from "@/schemas/app-state";
import type { JsonValue } from "@/schemas/json";
import type { Layer, LayerContent, LayerTransform } from "@/schemas/layer";
import type { RenderDescription } from "@/schemas/render-description";
import type { SavedStyle } from "@/schemas/style";
import { initialMaterialLabState } from "@/state/initialState";

export type MoveLayerDirection = "towardTop" | "towardBottom";

type MaterialLabActions = {
  setLastError: (message: string | null) => void;
  selectLayer: (layerId: string | null) => void;
  addBackgroundColorLayer: () => void;
  addTextLayer: () => void;
  addGlobalLayer: () => void;
  addImageLayerFromFile: (file: File) => Promise<void>;
  addPngShapeFromFile: (file: File) => Promise<void>;
  addSvgLayerFromFile: (file: File) => Promise<void>;
  removeLayer: (layerId: string) => void;
  renameLayer: (layerId: string, name: string) => void;
  setLayerVisible: (layerId: string, visible: boolean) => void;
  setLayerLocked: (layerId: string, locked: boolean) => void;
  moveLayerInStack: (layerId: string, direction: MoveLayerDirection) => void;
  patchLayerTransform: (
    layerId: string,
    patch: Partial<LayerTransform>,
  ) => void;
  moveSelectedLayerBy: (deltaX: number, deltaY: number) => boolean;
  resizeSelectedLayerFromHandle: (
    handle: LayerResizeHandle,
    initialTransform: LayerTransform,
    intrinsic: LayerIntrinsicSize,
    deltaX: number,
    deltaY: number,
    resizeFromCenter: boolean,
  ) => boolean;
  fitSelectedLayerToCanvas: () => Promise<boolean>;
  fillSelectedLayerToCanvas: () => Promise<boolean>;
  centerSelectedLayerOnCanvas: () => Promise<boolean>;
  resetSelectedLayerTransform: () => boolean;
  setLayerContent: (layerId: string, content: LayerContent) => void;
  replaceRasterLayerFile: (layerId: string, file: File) => Promise<void>;
  replaceSvgLayerFile: (layerId: string, file: File) => Promise<void>;
  applyOriginalRecipeToLayer: (layerId: string, recipeId: string) => void;
  clearAppliedRecipe: (layerId: string) => void;
  resetAppliedRecipeFromOriginal: (layerId: string) => void;
  patchAppliedRecipeParam: (
    layerId: string,
    key: string,
    value: JsonValue,
  ) => void;
  setAppliedEffectEnabled: (
    layerId: string,
    effectInstanceId: string,
    enabled: boolean,
  ) => void;
  saveAppliedRecipeAsNewStyle: (layerId: string, name?: string) => boolean;
  applySavedStyleToLayer: (layerId: string, savedStyleId: string) => void;
  duplicateSavedStyle: (savedStyleId: string) => void;
  deleteSavedStyle: (savedStyleId: string) => void;
  renameSavedStyle: (savedStyleId: string, name: string) => void;
  /** Append validated imported styles (caller runs `importSavedStylesFromJsonText`). */
  mergeImportedSavedStyles: (incoming: SavedStyle[]) => void;
  /**
   * Update canvas fields. Merged snapshot must pass `validateCanvasSettings` /
   * `validateMergedCanvasSettings` (`lib/canvas-settings-validation.ts`) — width, height,
   * `backgroundPreviewColor`, `exportScale`, and optional preset metadata. Keys set to `undefined` are
   * omitted before merge (they do not clear optional preset fields). Use `clearCanvasPreset` to drop
   * preset metadata. Invalid patches are rejected (`ui.lastError`); prior `canvas` is preserved.
   */
  patchCanvasSettings: (patch: Partial<CanvasSettings>) => boolean;
  /** Applies an approved preset's logical size and label metadata. Does not modify `exportScale`. */
  setCanvasPreset: (presetId: string) => Promise<boolean>;
  /** Validates `scale` with `validateExportScaleValue`, then applies via `patchCanvasSettings`. */
  setExportScale: (scale: number) => boolean;
  /** Removes `presetId` / `presetLabel` after validation — explicit alternative to patch `{ presetId: undefined }`. */
  clearCanvasPreset: () => boolean;
};

export type MaterialLabStore = MaterialLabState & MaterialLabActions;

function toState(store: MaterialLabStore): MaterialLabState {
  return {
    canvas: store.canvas,
    layers: store.layers,
    selectedLayerId: store.selectedLayerId,
    originalRecipes: store.originalRecipes,
    savedStyles: store.savedStyles,
    ui: store.ui,
  };
}

function withGlobalGuard(
  state: MaterialLabState,
): { ok: true } | { ok: false; error: string } {
  if (state.layers.some((l) => l.type === "global")) {
    return { ok: false, error: "A global composition layer already exists." };
  }
  return { ok: true };
}

function selectedVisualLayerForLayout(
  state: MaterialLabStore,
  action: string,
): { ok: true; layer: VisualTransformLayer } | { ok: false; error: string } {
  if (!state.selectedLayerId) {
    return {
      ok: false,
      error: `Select an image, PNG shape, SVG, or text layer before using ${action}.`,
    };
  }
  const layer = state.layers.find((l) => l.id === state.selectedLayerId);
  if (!layer) {
    return {
      ok: false,
      error: `Selected layer is missing; choose another layer before using ${action}.`,
    };
  }
  if (!isVisualTransformLayer(layer)) {
    return {
      ok: false,
      error: `${action} is available for image, PNG shape, SVG, and text layers only.`,
    };
  }
  if (layer.locked) {
    return {
      ok: false,
      error: `Layer is locked — unlock before using ${action}.`,
    };
  }
  return { ok: true, layer };
}

const storage = createJSONStorage(() => {
  if (typeof window === "undefined") {
    return {
      getItem: (): string | null => null,
      setItem: () => {},
      removeItem: () => {},
    };
  }
  return localStorage;
});

export const useMaterialLabStore = create<MaterialLabStore>()(
  persist(
    (set, get) => ({
      ...initialMaterialLabState,

      setLastError: (lastError) =>
        set((s) => ({ ui: { ...s.ui, lastError } })),

      selectLayer: (layerId) => set({ selectedLayerId: layerId }),

  addBackgroundColorLayer: () => {
    set((state) => {
      const order = nextOrder(state.layers);
      const layer = createBackgroundColorLayer(order);
      return {
        layers: [...state.layers, layer],
        selectedLayerId: layer.id,
        ui: { lastError: null },
      };
    });
  },

  addTextLayer: () => {
    set((state) => {
      const order = nextOrder(state.layers);
      const layer = createTextLayer(order);
      return {
        layers: [...state.layers, layer],
        selectedLayerId: layer.id,
        ui: { lastError: null },
      };
    });
  },

  addGlobalLayer: () => {
    const state = get();
    const guard = withGlobalGuard(state);
    if (!guard.ok) {
      set({ ui: { ...state.ui, lastError: guard.error } });
      return;
    }
    set((s) => {
      const order = nextOrder(s.layers);
      const layer = createGlobalLayer(order);
      return {
        layers: [...s.layers, layer],
        selectedLayerId: layer.id,
        ui: { lastError: null },
      };
    });
  },

  addImageLayerFromFile: async (file) => {
    if (!isRasterImageMime(file.type)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: `Image layer: unsupported type "${file.type}". Use JPG, PNG, or WebP.`,
        },
      }));
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      set((state) => {
        const order = nextOrder(state.layers);
        const layer = createRasterLayer(
          order,
          "image",
          file.name,
          dataUrl,
          file.type,
        );
        return {
          layers: [...state.layers, layer],
          selectedLayerId: layer.id,
          ui: { lastError: null },
        };
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to read image file.";
      set((s) => ({ ui: { ...s.ui, lastError: message } }));
    }
  },

  addPngShapeFromFile: async (file) => {
    if (!isPngMime(file.type)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: `PNG shape layer: expected PNG file, got "${file.type}".`,
        },
      }));
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      set((state) => {
        const order = nextOrder(state.layers);
        const layer = createRasterLayer(
          order,
          "png-shape",
          file.name,
          dataUrl,
          file.type,
        );
        return {
          layers: [...state.layers, layer],
          selectedLayerId: layer.id,
          ui: { lastError: null },
        };
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to read PNG file.";
      set((s) => ({ ui: { ...s.ui, lastError: message } }));
    }
  },

  addSvgLayerFromFile: async (file) => {
    const isSvg =
      file.type === "image/svg+xml" ||
      file.name.toLowerCase().endsWith(".svg");
    if (!isSvg) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "SVG layer: file must be .svg or image/svg+xml.",
        },
      }));
      return;
    }
    try {
      const svgText = await readFileAsText(file);
      set((state) => {
        const order = nextOrder(state.layers);
        const layer = createSvgLayer(order, file.name, svgText);
        return {
          layers: [...state.layers, layer],
          selectedLayerId: layer.id,
          ui: { lastError: null },
        };
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to read SVG file.";
      set((s) => ({ ui: { ...s.ui, lastError: message } }));
    }
  },

  removeLayer: (layerId) => {
    set((state) => {
      const sorted = [...state.layers].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((l) => l.id === layerId);
      const remaining = state.layers.filter((l) => l.id !== layerId);
      const reindexed = reindexLayerOrders(remaining);
      let selectedLayerId: string | null = state.selectedLayerId;
      if (selectedLayerId === layerId) {
        if (idx >= 0) {
          if (idx < sorted.length - 1) {
            selectedLayerId = sorted[idx + 1]!.id;
          } else if (idx > 0) {
            selectedLayerId = sorted[idx - 1]!.id;
          } else {
            selectedLayerId = null;
          }
        } else {
          selectedLayerId = null;
        }
      }
      return {
        layers: reindexed,
        selectedLayerId,
      };
    });
  },

  renameLayer: (layerId, name) => {
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id !== layerId ? l : l.locked ? l : { ...l, name },
      ),
    }));
  },

  setLayerVisible: (layerId, visible) => {
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, visible } : l,
      ),
    }));
  },

  setLayerLocked: (layerId, locked) => {
    set((state) => ({
      layers: state.layers.map((l) => (l.id === layerId ? { ...l, locked } : l)),
    }));
  },

  moveLayerInStack: (layerId, direction) => {
    set((state) => {
      const sorted = [...state.layers].sort((a, b) => a.order - b.order);
      const i = sorted.findIndex((l) => l.id === layerId);
      if (i < 0) return state;
      const j = direction === "towardTop" ? i + 1 : i - 1;
      if (j < 0 || j >= sorted.length) return state;
      const next = [...sorted];
      [next[i], next[j]] = [next[j]!, next[i]!];
      const withOrder = next.map((layer, index) => ({
        ...layer,
        order: index,
      }));
      return { layers: withOrder };
    });
  },

  patchLayerTransform: (layerId, patch) => {
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id !== layerId
          ? l
          : l.locked
            ? l
            : {
                ...l,
                transform: { ...l.transform, ...patch },
                layoutMode: "free",
              },
      ),
    }));
  },

  moveSelectedLayerBy: (deltaX, deltaY) => {
    const selected = selectedVisualLayerForLayout(get(), "Move layer");
    if (!selected.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: selected.error } }));
      return false;
    }
    if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "Move layer failed: pointer delta was not finite.",
        },
      }));
      return false;
    }
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id === selected.layer.id
          ? {
              ...l,
              layoutMode: "free",
              transform: {
                ...l.transform,
                x: l.transform.x + deltaX,
                y: l.transform.y + deltaY,
              },
            }
          : l,
      ),
      ui: { ...state.ui, lastError: null },
    }));
    return true;
  },

  resizeSelectedLayerFromHandle: (
    handle,
    initialTransform,
    intrinsic,
    deltaX,
    deltaY,
    resizeFromCenter,
  ) => {
    const state = get();
    if (!state.selectedLayerId) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "Select an image, PNG shape, or SVG layer before resizing.",
        },
      }));
      return false;
    }
    const layer = state.layers.find((l) => l.id === state.selectedLayerId);
    if (!layer) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "Selected layer is missing; choose another layer before resizing.",
        },
      }));
      return false;
    }
    if (!isResizableVisualLayer(layer)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "Resize handles are available for image, PNG shape, and SVG layers only.",
        },
      }));
      return false;
    }
    if (layer.locked) {
      set((s) => ({
        ui: { ...s.ui, lastError: "Layer is locked — unlock before resizing." },
      }));
      return false;
    }
    if (
      !Number.isFinite(deltaX) ||
      !Number.isFinite(deltaY) ||
      !Number.isFinite(intrinsic.width) ||
      !Number.isFinite(intrinsic.height)
    ) {
      set((s) => ({
        ui: { ...s.ui, lastError: "Resize failed: pointer delta was not finite." },
      }));
      return false;
    }

    const patch = resizeLayerFromHandleTransformPatch(
      handle,
      initialTransform,
      intrinsic,
      deltaX,
      deltaY,
      resizeFromCenter,
    );
    set((s) => ({
      layers: s.layers.map((l) =>
        l.id === layer.id
          ? {
              ...l,
              layoutMode: "free",
              transform: { ...l.transform, ...patch },
            }
          : l,
      ),
      ui: { ...s.ui, lastError: null },
    }));
    return true;
  },

  fitSelectedLayerToCanvas: async () => {
    const selected = selectedVisualLayerForLayout(get(), "Fit to canvas");
    if (!selected.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: selected.error } }));
      return false;
    }
    if (!supportsFitFillLayout(selected.layer)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            "Fit to canvas is not available for text layers yet. Use Center, Reset, or text size controls.",
        },
      }));
      return false;
    }
    try {
      const intrinsic = await getLayerIntrinsicSize(selected.layer);
      const canvas = get().canvas;
      const patch = fitLayerTransformPatch(intrinsic, canvas);
      const current = get().layers.find((l) => l.id === selected.layer.id);
      if (!current || current.locked) {
        set((s) => ({
          ui: {
            ...s.ui,
            lastError: current
              ? "Layer is locked — unlock before using Fit to canvas."
              : "Selected layer is missing; choose another layer before using Fit to canvas.",
          },
        }));
        return false;
      }
      set((state) => ({
        layers: state.layers.map((l) =>
          l.id === selected.layer.id
            ? {
                ...l,
                layoutMode: "fit",
                transform: { ...l.transform, ...patch },
              }
            : l,
        ),
        ui: { ...state.ui, lastError: null },
      }));
      return true;
    } catch (e) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            e instanceof Error
              ? `Fit to canvas failed: ${e.message}`
              : "Fit to canvas failed.",
        },
      }));
      return false;
    }
  },

  fillSelectedLayerToCanvas: async () => {
    const selected = selectedVisualLayerForLayout(get(), "Fill canvas");
    if (!selected.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: selected.error } }));
      return false;
    }
    if (!supportsFitFillLayout(selected.layer)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            "Fill canvas is not available for text layers yet. Use Center, Reset, or text size controls.",
        },
      }));
      return false;
    }
    try {
      const intrinsic = await getLayerIntrinsicSize(selected.layer);
      const canvas = get().canvas;
      const patch = fillLayerTransformPatch(intrinsic, canvas);
      const current = get().layers.find((l) => l.id === selected.layer.id);
      if (!current || current.locked) {
        set((s) => ({
          ui: {
            ...s.ui,
            lastError: current
              ? "Layer is locked — unlock before using Fill canvas."
              : "Selected layer is missing; choose another layer before using Fill canvas.",
          },
        }));
        return false;
      }
      set((state) => ({
        layers: state.layers.map((l) =>
          l.id === selected.layer.id
            ? {
                ...l,
                layoutMode: "fill",
                transform: { ...l.transform, ...patch },
              }
            : l,
        ),
        ui: { ...state.ui, lastError: null },
      }));
      return true;
    } catch (e) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            e instanceof Error
              ? `Fill canvas failed: ${e.message}`
              : "Fill canvas failed.",
        },
      }));
      return false;
    }
  },

  centerSelectedLayerOnCanvas: async () => {
    const selected = selectedVisualLayerForLayout(get(), "Center");
    if (!selected.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: selected.error } }));
      return false;
    }
    try {
      const intrinsic = await getLayerIntrinsicSize(selected.layer);
      const canvas = get().canvas;
      const current = get().layers.find((l) => l.id === selected.layer.id);
      if (!current || current.locked) {
        set((s) => ({
          ui: {
            ...s.ui,
            lastError: current
              ? "Layer is locked — unlock before using Center."
              : "Selected layer is missing; choose another layer before using Center.",
          },
        }));
        return false;
      }
      const patch = centerLayerTransformPatch(
        current.transform,
        intrinsic,
        canvas,
      );
      set((state) => ({
        layers: state.layers.map((l) =>
          l.id === selected.layer.id
            ? {
                ...l,
                layoutMode: "center",
                transform: { ...l.transform, ...patch },
              }
            : l,
        ),
        ui: { ...state.ui, lastError: null },
      }));
      return true;
    } catch (e) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            e instanceof Error ? `Center failed: ${e.message}` : "Center failed.",
        },
      }));
      return false;
    }
  },

  resetSelectedLayerTransform: () => {
    const selected = selectedVisualLayerForLayout(get(), "Reset transform");
    if (!selected.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: selected.error } }));
      return false;
    }
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id === selected.layer.id
          ? { ...l, layoutMode: "free", transform: defaultTransform() }
          : l,
      ),
      ui: { ...state.ui, lastError: null },
    }));
    return true;
  },

  setLayerContent: (layerId, content) => {
    set((state) => ({
      layers: state.layers.map((l) =>
        l.id !== layerId ? l : l.locked ? l : { ...l, content },
      ),
    }));
  },

  replaceRasterLayerFile: async (layerId, file) => {
    const layer = get().layers.find((l) => l.id === layerId);
    if (!layer || layer.content.kind !== "raster") {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "Replace asset: layer is not a raster layer.",
        },
      }));
      return;
    }
    if (layer.locked) {
      set((s) => ({
        ui: { ...s.ui, lastError: "Layer is locked; unlock to replace asset." },
      }));
      return;
    }
    const wantPng = layer.content.variant === "png-shape";
    if (wantPng && !isPngMime(file.type)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "PNG shape layer requires a PNG file.",
        },
      }));
      return;
    }
    if (!wantPng && !isRasterImageMime(file.type)) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: `Image layer: unsupported type "${file.type}".`,
        },
      }));
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      set((state) => ({
        layers: state.layers.map((l) =>
          l.id !== layerId || l.content.kind !== "raster"
            ? l
            : {
                ...l,
                content: {
                  ...l.content,
                  fileName: file.name,
                  dataUrl,
                  mimeType: file.type,
                },
              },
        ),
        ui: { ...state.ui, lastError: null },
      }));
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to read image file.";
      set((s) => ({ ui: { ...s.ui, lastError: message } }));
    }
  },

  replaceSvgLayerFile: async (layerId, file) => {
    const layer = get().layers.find((l) => l.id === layerId);
    if (!layer || layer.type !== "svg" || layer.content.kind !== "svg") {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "Replace asset: layer is not an SVG layer.",
        },
      }));
      return;
    }
    if (layer.locked) {
      set((s) => ({
        ui: { ...s.ui, lastError: "Layer is locked; unlock to replace asset." },
      }));
      return;
    }
    const isSvg =
      file.type === "image/svg+xml" ||
      file.name.toLowerCase().endsWith(".svg");
    if (!isSvg) {
      set((s) => ({
        ui: { ...s.ui, lastError: "SVG replace: invalid file type." },
      }));
      return;
    }
    try {
      const svgText = await readFileAsText(file);
      set((state) => ({
        layers: state.layers.map((l) =>
          l.id !== layerId || l.content.kind !== "svg"
            ? l
            : {
                ...l,
                content: {
                  ...l.content,
                  fileName: file.name,
                  svgText,
                },
              },
        ),
        ui: { ...state.ui, lastError: null },
      }));
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to read SVG file.";
      set((s) => ({ ui: { ...s.ui, lastError: message } }));
    }
  },

  applyOriginalRecipeToLayer: (layerId, recipeId) => {
    const original = get().originalRecipes.find((r) => r.id === recipeId);
    if (!original) {
      set((s) => ({
        ui: { ...s.ui, lastError: `Unknown recipe id "${recipeId}".` },
      }));
      return;
    }
    const layer = get().layers.find((l) => l.id === layerId);
    if (!layer) {
      set((s) => ({
        ui: { ...s.ui, lastError: "No layer selected for this action." },
      }));
      return;
    }
    if (layer.locked) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "Layer is locked — unlock in the Inspector or layer row to apply a recipe.",
        },
      }));
      return;
    }
    set((state) => ({
      layers: state.layers.map((l) => {
        if (l.id !== layerId) return l;
        return { ...l, appliedRecipe: originalRecipeToApplied(original) };
      }),
      ui: { ...state.ui, lastError: null },
    }));
  },

  clearAppliedRecipe: (layerId) => {
    const layer = get().layers.find((l) => l.id === layerId);
    if (layer?.locked) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            "Layer is locked — unlock before removing the recipe.",
        },
      }));
      return;
    }
    set((state) => ({
      layers: state.layers.map((l) => {
        if (l.id !== layerId) return l;
        return { ...l, appliedRecipe: null };
      }),
      ui: { ...state.ui, lastError: null },
    }));
  },

  resetAppliedRecipeFromOriginal: (layerId) => {
    const state = get();
    const layer = state.layers.find((l) => l.id === layerId);
    const applied = layer?.appliedRecipe;
    if (!layer || !applied) {
      return;
    }
    if (layer.locked) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            "Layer is locked — unlock before resetting recipe parameters.",
        },
      }));
      return;
    }
    const original = get().originalRecipes.find(
      (r) => r.id === applied.sourceRecipeId,
    );
    if (!original) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            "Source recipe missing from catalog — cannot reset. Re-apply an original from the list.",
        },
      }));
      return;
    }
    set((s) => ({
      layers: s.layers.map((l) =>
        l.id !== layerId
          ? l
          : { ...l, appliedRecipe: originalRecipeToApplied(original) },
      ),
      ui: { ...s.ui, lastError: null },
    }));
  },

  patchAppliedRecipeParam: (layerId, key, value) => {
    set((state) => ({
      layers: state.layers.map((l) => {
        if (l.id !== layerId || !l.appliedRecipe || l.locked) return l;
        const orig = state.originalRecipes.find(
          (r) => r.id === l.appliedRecipe!.sourceRecipeId,
        );
        const baseParams = orig
          ? mergeMissingRecipeParamsFromOriginal(l.appliedRecipe.params, orig)
          : l.appliedRecipe.params;
        const nextParams = { ...baseParams, [key]: value };
        const nextStack = l.appliedRecipe.effectStack.map((fx) => {
          if (!Object.prototype.hasOwnProperty.call(fx.params, key)) {
            return fx;
          }
          return {
            ...fx,
            params: { ...fx.params, [key]: value },
          };
        });
        return {
          ...l,
          appliedRecipe: {
            ...l.appliedRecipe,
            params: nextParams,
            effectStack: nextStack,
          },
        };
      }),
    }));
  },

  setAppliedEffectEnabled: (layerId, effectInstanceId, enabled) => {
    set((state) => ({
      layers: state.layers.map((l) => {
        if (l.id !== layerId || !l.appliedRecipe || l.locked) return l;
        return {
          ...l,
          appliedRecipe: {
            ...l.appliedRecipe,
            effectStack: l.appliedRecipe.effectStack.map((fx) =>
              fx.id !== effectInstanceId ? fx : { ...fx, enabled },
            ),
          },
        };
      }),
    }));
  },

  saveAppliedRecipeAsNewStyle: (layerId, name) => {
    const state = get();
    const layer = state.layers.find((l) => l.id === layerId);
    const applied = layer?.appliedRecipe;
    if (!layer || !applied) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: "No applied recipe on this layer to save.",
        },
      }));
      return false;
    }
    if (layer.locked) {
      set((s) => ({
        ui: { ...s.ui, lastError: "Layer is locked; unlock to save a style." },
      }));
      return false;
    }
    const original = get().originalRecipes.find(
      (r) => r.id === applied.sourceRecipeId,
    );
    if (!original) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            "Cannot save style: source recipe is missing from the catalog. Re-apply a catalog recipe first.",
        },
      }));
      return false;
    }
    try {
      const params = mergeMissingRecipeParamsFromOriginal(
        applied.params,
        original,
      );
      assertRecipeValidForPersistence(
        {
          sourceRecipeId: applied.sourceRecipeId,
          sourceRecipeName: applied.sourceRecipeName,
          params,
          effectStack: applied.effectStack,
        },
        original,
      );
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Recipe failed persistence validation.";
      set((s) => ({ ui: { ...s.ui, lastError: message } }));
      return false;
    }
    const style = savedStyleFromAppliedRecipe(applied, name?.trim() ?? "");
    set((s) => ({
      savedStyles: [...s.savedStyles, style],
      ui: { ...s.ui, lastError: null },
    }));
    return true;
  },

  applySavedStyleToLayer: (layerId, savedStyleId) => {
    const layer = get().layers.find((l) => l.id === layerId);
    if (!layer) {
      set((s) => ({
        ui: { ...s.ui, lastError: "Select a layer before applying a saved style." },
      }));
      return;
    }
    if (layer.locked) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            "Layer is locked — unlock before applying a saved style.",
        },
      }));
      return;
    }
    const style = get().savedStyles.find((s) => s.id === savedStyleId);
    if (!style) {
      set((s) => ({
        ui: { ...s.ui, lastError: `Unknown saved style id "${savedStyleId}".` },
      }));
      return;
    }
    const gate = evaluateSavedStyleGate(style, get().originalRecipes);
    if (!gate.canApply) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            gate.summaryLines.join("\n") ||
            "Apply blocked: fix validation issues or choose another style.",
        },
      }));
      return;
    }
    set((state) => ({
      layers: state.layers.map((l) => {
        if (l.id !== layerId) return l;
        return { ...l, appliedRecipe: savedStyleToApplied(style) };
      }),
      ui: { ...state.ui, lastError: null },
    }));
  },

  duplicateSavedStyle: (savedStyleId) => {
    const style = get().savedStyles.find((s) => s.id === savedStyleId);
    if (!style) return;
    const gate = evaluateSavedStyleGate(style, get().originalRecipes);
    if (!gate.canDuplicate) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            gate.summaryLines.join("\n") ||
            "Duplicate blocked: fix validation issues first.",
        },
      }));
      return;
    }
    const copy = savedStyleDuplicate(style);
    set((s) => ({
      savedStyles: [...s.savedStyles, copy],
      ui: { ...s.ui, lastError: null },
    }));
  },

  deleteSavedStyle: (savedStyleId) => {
    set((s) => ({
      savedStyles: s.savedStyles.filter((st) => st.id !== savedStyleId),
      ui: { ...s.ui, lastError: null },
    }));
  },

  renameSavedStyle: (savedStyleId, name) => {
    const trimmed = name.trim();
    if (!trimmed) {
      set((s) => ({
        ui: { ...s.ui, lastError: "Style name cannot be empty." },
      }));
      return;
    }
    const now = new Date().toISOString();
    set((s) => ({
      savedStyles: s.savedStyles.map((st) =>
        st.id !== savedStyleId
          ? st
          : { ...st, name: trimmed, updatedAt: now },
      ),
      ui: { ...s.ui, lastError: null },
    }));
  },

  mergeImportedSavedStyles: (incoming) => {
    set((s) => ({
      savedStyles: [...s.savedStyles, ...incoming],
      ui: { ...s.ui, lastError: null },
    }));
  },

  patchCanvasSettings: (patch) => {
    const current = get().canvas;
    const result = validateMergedCanvasSettings(current, patch);
    if (!result.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: result.message } }));
      return false;
    }
    set((s) => ({
      canvas: result.merged,
      ui: { ...s.ui, lastError: null },
    }));
    return true;
  },

  setCanvasPreset: async (presetId) => {
    const preset = getCanvasPreset(presetId);
    if (!preset) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError: `Unknown canvas preset "${presetId}".`,
        },
      }));
      return false;
    }
    const canvasResult = validateMergedCanvasSettings(get().canvas, {
      width: preset.width,
      height: preset.height,
      presetId: preset.id,
      presetLabel: preset.title,
    });
    if (!canvasResult.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: canvasResult.message } }));
      return false;
    }
    try {
      const layoutPatches = new Map<
        string,
        { transform: Partial<LayerTransform>; layoutMode: Layer["layoutMode"] }
      >();
      for (const layer of get().layers) {
        if (!isVisualTransformLayer(layer) || layer.layoutMode === "free") {
          continue;
        }
        const patch = await layoutIntentPatchForLayer(layer, canvasResult.merged);
        if (patch) {
          layoutPatches.set(layer.id, patch);
        }
      }
      set((state) => ({
        canvas: canvasResult.merged,
        layers: state.layers.map((layer) => {
          const patch = layoutPatches.get(layer.id);
          if (!patch || layer.layoutMode !== patch.layoutMode) {
            return layer;
          }
          return {
            ...layer,
            transform: { ...layer.transform, ...patch.transform },
          };
        }),
        ui: { ...state.ui, lastError: null },
      }));
      return true;
    } catch (e) {
      set((s) => ({
        ui: {
          ...s.ui,
          lastError:
            e instanceof Error
              ? `Canvas preset layout update failed: ${e.message}`
              : "Canvas preset layout update failed.",
        },
      }));
      return false;
    }
  },

  setExportScale: (scale) => {
    const v = validateExportScaleValue(scale);
    if (!v.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: v.message } }));
      return false;
    }
    return get().patchCanvasSettings({ exportScale: v.scale });
  },

  clearCanvasPreset: () => {
    const c = get().canvas;
    const withoutPreset: CanvasSettings = {
      width: c.width,
      height: c.height,
      backgroundPreviewColor: c.backgroundPreviewColor,
      exportScale: c.exportScale,
    };
    const result = validateCanvasSettings(withoutPreset);
    if (!result.ok) {
      set((s) => ({ ui: { ...s.ui, lastError: result.message } }));
      return false;
    }
    set((s) => ({
      canvas: result.merged,
      ui: { ...s.ui, lastError: null },
    }));
    return true;
  },
    }),
    {
      name: "fuser-material-lab-phase5-saved-styles",
      storage,
      version: 2,
      partialize: (s) => ({
        savedStylesPersist: createSavedStylesPersistEnvelope(s.savedStyles),
      }),
      migrate: (persisted, fromVersion) => {
        try {
          if (fromVersion < 2) {
            return migrateLegacyPersistedSlice(persisted);
          }
          if (persisted != null && typeof persisted === "object") {
            const o = persisted as Record<string, unknown>;
            if (o.savedStylesPersist != null) {
              const styles = normalizePersistedEnvelopeToStyles(
                o.savedStylesPersist,
              );
              return {
                savedStylesPersist: createSavedStylesPersistEnvelope(styles),
              };
            }
          }
        } catch {
          /* safe empty */
        }
        return migrateLegacyPersistedSlice(persisted);
      },
      merge: (persisted, current) => {
        try {
          const p = persisted as Partial<PersistPartial> | null;
          if (p?.savedStylesPersist != null) {
            const styles = normalizePersistedEnvelopeToStyles(
              p.savedStylesPersist,
            );
            return { ...current, savedStyles: styles };
          }
        } catch {
          /* keep current.savedStyles */
        }
        return { ...current };
      },
    },
  ),
);

export function selectRenderDescription(
  store: MaterialLabStore,
): RenderDescription {
  return deriveRenderDescription(toState(store));
}

/** Subscribe to serializable slice with shallow stability, then derive — avoids new snapshot refs every tick (React useSyncExternalStore / getServerSnapshot). */
export function useRenderDescription(): RenderDescription {
  const state = useMaterialLabStore(useShallow(toState));
  return useMemo(() => deriveRenderDescription(state), [state]);
}

/** Top-of-stack first (highest order). Sort is memoized so the Zustand selector does not return a new array every snapshot. */
export function useLayersForList(): Layer[] {
  const layers = useMaterialLabStore((s) => s.layers);
  return useMemo(
    () => [...layers].sort((a, b) => b.order - a.order),
    [layers],
  );
}
