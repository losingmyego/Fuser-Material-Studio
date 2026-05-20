import { rasterizeSvgToCanvas } from "@/rendering/sources/rasterizeSvgSource";
import { rasterizeTextSource } from "@/rendering/sources/rasterizeTextSource";
import type { Layer, LayerLayoutMode, LayerTransform } from "@/schemas/layer";
import type { RenderSource } from "@/schemas/render-description";

export type VisualTransformLayer = Layer & {
  type: "image" | "png-shape" | "svg" | "text";
};

export type ResizableVisualLayer = Layer & {
  type: "image" | "png-shape" | "svg";
};

export type LayerResizeHandle = "nw" | "ne" | "sw" | "se";

export type LayerIntrinsicSize = {
  width: number;
  height: number;
};

export type LogicalCanvasSize = {
  width: number;
  height: number;
};

export type LayerLayoutIntentPatch = {
  transform: Partial<LayerTransform>;
  layoutMode: LayerLayoutMode;
};

export function isVisualTransformLayer(
  layer: Layer | null | undefined,
): layer is VisualTransformLayer {
  if (!layer) return false;
  return (
    layer.type === "image" ||
    layer.type === "png-shape" ||
    layer.type === "svg" ||
    layer.type === "text"
  );
}

/**
 * Text remains a visual transform layer for Center, Reset, and future drag-to-move.
 * Fit/Fill are intentionally limited to image/png-shape/svg until text sizing is handled
 * by a future typography authoring model instead of scaling authored text textures.
 */
export function supportsFitFillLayout(layer: VisualTransformLayer): boolean {
  return (
    layer.type === "image" || layer.type === "png-shape" || layer.type === "svg"
  );
}

export function isResizableVisualLayer(
  layer: Layer | null | undefined,
): layer is ResizableVisualLayer {
  if (!layer) return false;
  return (
    layer.type === "image" || layer.type === "png-shape" || layer.type === "svg"
  );
}

function normalizeSize(width: number, height: number): LayerIntrinsicSize {
  return {
    width: Math.max(1, Math.floor(width)),
    height: Math.max(1, Math.floor(height)),
  };
}

function loadRasterIntrinsicSize(dataUrl: string): Promise<LayerIntrinsicSize> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () =>
      resolve(
        normalizeSize(img.naturalWidth || img.width, img.naturalHeight || img.height),
      );
    img.onerror = () => reject(new Error("Could not read image dimensions."));
    img.src = dataUrl;
  });
}

/**
 * Returns the same pre-transform source dimensions the renderer uses for layer quads.
 * DOM/canvas/image objects are transient and never stored in Zustand.
 */
export async function getLayerIntrinsicSize(
  layer: VisualTransformLayer,
): Promise<LayerIntrinsicSize> {
  switch (layer.content.kind) {
    case "raster":
      return loadRasterIntrinsicSize(layer.content.dataUrl);
    case "svg": {
      const { width, height } = await rasterizeSvgToCanvas(layer.content.svgText);
      return normalizeSize(width, height);
    }
    case "text": {
      const source = {
        kind: "text",
        text: layer.content.text,
        fontFamily: layer.content.fontFamily,
        fontSize: layer.content.fontSize,
        fontWeight: layer.content.fontWeight,
        lineHeight: layer.content.lineHeight,
        letterSpacing: layer.content.letterSpacing,
        fill: layer.content.fill,
        align: layer.content.align,
      } satisfies Extract<RenderSource, { kind: "text" }>;
      const canvas = rasterizeTextSource(source);
      return normalizeSize(canvas.width, canvas.height);
    }
    default:
      return normalizeSize(1, 1);
  }
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

/**
 * Renderer transform origin is top-left: `x/y` position the unrotated layer bounds
 * in logical canvas pixels. These helpers preserve that model.
 */
export function centerLayerTransformPatch(
  transform: LayerTransform,
  intrinsic: LayerIntrinsicSize,
  canvas: LogicalCanvasSize,
): Partial<LayerTransform> {
  return {
    x: round4((canvas.width - intrinsic.width * transform.scaleX) / 2),
    y: round4((canvas.height - intrinsic.height * transform.scaleY) / 2),
  };
}

export function fitLayerTransformPatch(
  intrinsic: LayerIntrinsicSize,
  canvas: LogicalCanvasSize,
): Partial<LayerTransform> {
  const scale = Math.min(
    canvas.width / intrinsic.width,
    canvas.height / intrinsic.height,
  );
  return {
    x: round4((canvas.width - intrinsic.width * scale) / 2),
    y: round4((canvas.height - intrinsic.height * scale) / 2),
    scaleX: round4(scale),
    scaleY: round4(scale),
  };
}

export function fillLayerTransformPatch(
  intrinsic: LayerIntrinsicSize,
  canvas: LogicalCanvasSize,
): Partial<LayerTransform> {
  const scale = Math.max(
    canvas.width / intrinsic.width,
    canvas.height / intrinsic.height,
  );
  return {
    x: round4((canvas.width - intrinsic.width * scale) / 2),
    y: round4((canvas.height - intrinsic.height * scale) / 2),
    scaleX: round4(scale),
    scaleY: round4(scale),
  };
}

/**
 * Proportional corner resize using the fitted canvas frame's logical deltas.
 * `x/y` stay the top-left of the unrotated layer bounds. Default resize anchors
 * the opposite corner; Shift-resize anchors the visual center.
 */
export function resizeLayerFromHandleTransformPatch(
  handle: LayerResizeHandle,
  initialTransform: LayerTransform,
  intrinsic: LayerIntrinsicSize,
  logicalDeltaX: number,
  logicalDeltaY: number,
  resizeFromCenter = false,
): Partial<LayerTransform> {
  const initialWidth = intrinsic.width * initialTransform.scaleX;
  const initialHeight = intrinsic.height * initialTransform.scaleY;
  const safeWidth = Math.max(1, Math.abs(initialWidth));
  const safeHeight = Math.max(1, Math.abs(initialHeight));
  const anchorMultiplier = resizeFromCenter ? 2 : 1;
  const horizontalDelta =
    (handle.includes("w") ? -logicalDeltaX : logicalDeltaX) * anchorMultiplier;
  const verticalDelta =
    (handle.includes("n") ? -logicalDeltaY : logicalDeltaY) * anchorMultiplier;
  const horizontalRatio = horizontalDelta / safeWidth;
  const verticalRatio = verticalDelta / safeHeight;
  const ratio =
    Math.abs(horizontalRatio) >= Math.abs(verticalRatio)
      ? horizontalRatio
      : verticalRatio;
  const scaleFactor = Math.max(0.01, 1 + ratio);
  const scaleX = round4(initialTransform.scaleX * scaleFactor);
  const scaleY = round4(initialTransform.scaleY * scaleFactor);
  const nextWidth = intrinsic.width * scaleX;
  const nextHeight = intrinsic.height * scaleY;
  const initialRight = initialTransform.x + initialWidth;
  const initialBottom = initialTransform.y + initialHeight;
  const initialCenterX = initialTransform.x + initialWidth / 2;
  const initialCenterY = initialTransform.y + initialHeight / 2;

  return {
    x: resizeFromCenter
      ? round4(initialCenterX - nextWidth / 2)
      : handle.includes("w")
        ? round4(initialRight - nextWidth)
        : initialTransform.x,
    y: resizeFromCenter
      ? round4(initialCenterY - nextHeight / 2)
      : handle.includes("n")
        ? round4(initialBottom - nextHeight)
        : initialTransform.y,
    scaleX,
    scaleY,
  };
}

/**
 * Recompute the lightweight layout intent stored on a visual layer after the
 * logical canvas changes. This intentionally covers only Fit / Fill / Center:
 * manual edits clear the mode to "free" instead of creating responsive rules.
 */
export async function layoutIntentPatchForLayer(
  layer: VisualTransformLayer,
  canvas: LogicalCanvasSize,
): Promise<LayerLayoutIntentPatch | null> {
  if (layer.layoutMode === "free") {
    return null;
  }
  if (
    (layer.layoutMode === "fit" || layer.layoutMode === "fill") &&
    !supportsFitFillLayout(layer)
  ) {
    return null;
  }

  const intrinsic = await getLayerIntrinsicSize(layer);
  switch (layer.layoutMode) {
    case "fit":
      return {
        layoutMode: "fit",
        transform: fitLayerTransformPatch(intrinsic, canvas),
      };
    case "fill":
      return {
        layoutMode: "fill",
        transform: fillLayerTransformPatch(intrinsic, canvas),
      };
    case "center":
      return {
        layoutMode: "center",
        transform: centerLayerTransformPatch(layer.transform, intrinsic, canvas),
      };
  }
}
