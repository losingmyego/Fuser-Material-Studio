/**
 * Canvas2D helper: draw SVG to a bitmap for WebGL upload.
 * `targetWidth` / `targetHeight` increase texture resolution only; returned
 * `width` / `height` remain the SVG's logical source dimensions for layer geometry.
 */
export type SvgRasterizeOptions = {
  targetWidth?: number;
  targetHeight?: number;
};

export async function rasterizeSvgToCanvas(
  svgText: string,
  options: SvgRasterizeOptions = {},
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const blob = new Blob([svgText], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    img.decoding = "async";

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to decode SVG image"));
      img.src = url;
    });

    const w = Math.max(1, img.naturalWidth || img.width || 512);
    const h = Math.max(1, img.naturalHeight || img.height || 512);
    const targetW = Math.max(1, Math.floor(options.targetWidth ?? w));
    const targetH = Math.max(1, Math.floor(options.targetHeight ?? h));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context unavailable for SVG raster");
    ctx.drawImage(img, 0, 0, targetW, targetH);

    return { canvas, width: w, height: h };
  } finally {
    URL.revokeObjectURL(url);
  }
}
