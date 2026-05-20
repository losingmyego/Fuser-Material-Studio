import type { RenderSource } from "@/schemas/render-description";

type TextSource = Extract<RenderSource, { kind: "text" }>;

export type TextRasterizeOptions = {
  targetWidth?: number;
  targetHeight?: number;
};

/**
 * Canvas2D helper: rasterize text for WebGL upload.
 * First-pass layout; refinement can wait for layout metrics work later.
 * `targetWidth` / `targetHeight` increase texture resolution only; callers
 * still use the returned canvas's logical layout size separately.
 */
export function measureTextSource(source: TextSource): { width: number; height: number } {
  const pad = 8;
  const lineHeightPx = Math.max(1, source.fontSize * source.lineHeight);
  const lines = source.text.length > 0 ? source.text.split("\n") : [""];

  const measure = document.createElement("canvas");
  const mctx = measure.getContext("2d");
  if (!mctx) throw new Error("2D context unavailable for text measure");

  mctx.font = `${source.fontWeight} ${source.fontSize}px ${source.fontFamily}`;

  let maxW = 0;
  for (const line of lines) {
    maxW = Math.max(maxW, mctx.measureText(line).width);
  }

  return {
    width: Math.max(1, Math.ceil(maxW + pad * 2)),
    height: Math.max(1, Math.ceil(lines.length * lineHeightPx + pad * 2)),
  };
}

export function rasterizeTextSource(
  source: TextSource,
  options: TextRasterizeOptions = {},
): HTMLCanvasElement {
  const pad = 8;
  const lineHeightPx = Math.max(1, source.fontSize * source.lineHeight);
  const lines = source.text.length > 0 ? source.text.split("\n") : [""];
  const logical = measureTextSource(source);
  const canvas = document.createElement("canvas");
  const w = Math.max(1, Math.floor(options.targetWidth ?? logical.width));
  const h = Math.max(1, Math.floor(options.targetHeight ?? logical.height));
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D context unavailable for text raster");

  ctx.scale(w / logical.width, h / logical.height);
  ctx.font = `${source.fontWeight} ${source.fontSize}px ${source.fontFamily}`;
  ctx.fillStyle = source.fill;
  ctx.textBaseline = "top";

  let y = pad;
  for (const line of lines) {
    const lw = ctx.measureText(line).width;
    let x = pad;
    if (source.align === "center") x = (w - lw) / 2;
    if (source.align === "right") x = w - pad - lw;
    ctx.fillText(line, x, y);
    y += lineHeightPx;
  }

  return canvas;
}
