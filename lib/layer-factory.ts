import { newId } from "@/lib/ids";
import type { BlendMode } from "@/schemas/blend-mode";
import type { Layer, LayerTransform, LayerType } from "@/schemas/layer";

export const defaultTransform = (): LayerTransform => ({
  x: 0,
  y: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
  opacity: 1,
  blendMode: "normal" satisfies BlendMode,
});

function baseLayer(
  type: LayerType,
  name: string,
  order: number,
  content: Layer["content"],
): Layer {
  return {
    id: newId("layer"),
    name,
    type,
    visible: true,
    locked: false,
    order,
    transform: defaultTransform(),
    layoutMode: "free",
    content,
    appliedRecipe: null,
  };
}

export function createBackgroundColorLayer(order: number): Layer {
  return baseLayer("background-color", "Background", order, {
    kind: "background-color",
    backgroundColor: "#ffffff",
  });
}

export function createTextLayer(order: number): Layer {
  return baseLayer("text", "Text", order, {
    kind: "text",
    text: "Text",
    fontFamily: "system-ui, sans-serif",
    fontSize: 48,
    fontWeight: 400,
    lineHeight: 1.2,
    letterSpacing: 0,
    fill: "#000000",
    align: "left",
  });
}

export function createRasterLayer(
  order: number,
  variant: "image" | "png-shape",
  fileName: string,
  dataUrl: string,
  mimeType: string,
): Layer {
  const type: LayerType = variant === "png-shape" ? "png-shape" : "image";
  const name = variant === "png-shape" ? "PNG shape" : "Image";
  return baseLayer(type, name, order, {
    kind: "raster",
    variant,
    fileName,
    dataUrl,
    mimeType,
  });
}

export function createSvgLayer(
  order: number,
  fileName: string,
  svgText: string,
): Layer {
  return baseLayer("svg", "SVG", order, {
    kind: "svg",
    fileName,
    svgText,
  });
}

export function createGlobalLayer(order: number): Layer {
  return baseLayer("global", "Global", order, { kind: "global" });
}

export function nextOrder(layers: readonly { order: number }[]): number {
  if (layers.length === 0) return 0;
  return Math.max(...layers.map((l) => l.order)) + 1;
}

export function reindexLayerOrders(layers: Layer[]): Layer[] {
  const sorted = [...layers].sort((a, b) => a.order - b.order);
  return sorted.map((layer, index) => ({ ...layer, order: index }));
}
