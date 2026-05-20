/**
 * Allowed range for `CanvasSettings.exportScale` / `RenderDescription.canvas.exportScale`
 * when driving **PNG export** pixel dimensions (`floor(logical × scale)`).
 *
 * Values outside this range are rejected — the renderer and store do **not** clamp
 * (avoids silent output-size surprises). Mutate `canvas.exportScale` only through
 * `patchCanvasSettings` / `setExportScale` in `useMaterialLabStore`; see `schemas/canvas.ts`.
 */
export const MIN_EXPORT_SCALE = 0.01;
export const MAX_EXPORT_SCALE = 16;

export type ExportScaleValidation =
  | { ok: true; scale: number }
  | { ok: false; message: string };

/**
 * Canonical numeric gate for **`canvas.exportScale`** everywhere (Zustand, PNG export,
 * `renderExportFrame`). Finite only; inclusive **[{@link MIN_EXPORT_SCALE}, {@link MAX_EXPORT_SCALE}]**.
 * No default substitution for non-finite values.
 */
export function validateExportScaleValue(raw: unknown): ExportScaleValidation {
  if (typeof raw !== "number" || !Number.isFinite(raw)) {
    return {
      ok: false,
      message: `exportScale must be a finite number (got ${String(raw)}). Values are not clamped or coerced.`,
    };
  }
  if (raw < MIN_EXPORT_SCALE || raw > MAX_EXPORT_SCALE) {
    return {
      ok: false,
      message: `exportScale must be between ${MIN_EXPORT_SCALE} and ${MAX_EXPORT_SCALE} (inclusive). Got ${raw}.`,
    };
  }
  return { ok: true, scale: raw };
}

/**
 * Final guard before PNG / headless render — same rules as {@link validateExportScaleValue}.
 */
export function validateExportScaleForPngExport(
  raw: unknown,
): ExportScaleValidation {
  return validateExportScaleValue(raw);
}
