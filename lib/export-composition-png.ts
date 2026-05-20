import { validateExportScaleValue } from "@/lib/export-scale";
import { MaterialLabRenderer } from "@/rendering/MaterialLabRenderer";
import type { RenderDescription } from "@/schemas/render-description";

/**
 * Renders `description` on a **new** headless {@link MaterialLabRenderer}, then returns a PNG blob.
 * Does not touch app state. Uses the same `render*` path as preview; output pixels are
 * `floor(logicalW × exportScale) × floor(logicalH × exportScale)` at DPR 1 (see `MaterialLabRenderer.renderExportFrame`).
 * Validates `exportScale` before rendering — no clamping (see `lib/export-scale.ts`).
 */
export async function exportCompositionToPngBlob(
  description: RenderDescription,
): Promise<Blob> {
  const scaleCheck = validateExportScaleValue(description.canvas.exportScale);
  if (!scaleCheck.ok) {
    throw new Error(scaleCheck.message);
  }
  const r = new MaterialLabRenderer();
  try {
    r.mountHeadless();
    await r.renderExportFrame(description);
    const blob = await r.readExportCanvasAsPngBlob();
    if (!blob) throw new Error("PNG export produced an empty image.");
    return blob;
  } finally {
    r.dispose();
  }
}
