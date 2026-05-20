/**
 * Canvas settings validation for Zustand (`patchCanvasSettings`) and defaults (`defaultCanvas`).
 * Logical **width** / **height** define composition space (`RenderDescription.canvas`, `uLogicalSize`);
 * they are **not** silently clamped — invalid patches are rejected and prior state is kept.
 *
 * **Patch semantics:** `Partial<CanvasSettings>` values that are explicitly `undefined` are **stripped**
 * before merge so they do not wipe optional fields (e.g. `presetId` / `presetLabel`) via object spread.
 * To clear preset metadata, use `clearCanvasPreset()` on the store — not `{ presetId: undefined }`.
 *
 * @see `schemas/canvas.ts` · `rendering/ARCHITECTURE_NOTES.md` · `data/canvas-presets.ts`
 */
import type { CanvasSettings } from "@/schemas/canvas";

import { validateExportScaleValue } from "@/lib/export-scale";

const CANVAS_SETTINGS_KEYS: (keyof CanvasSettings)[] = [
  "width",
  "height",
  "backgroundPreviewColor",
  "exportScale",
  "presetId",
  "presetLabel",
];

/**
 * Drops keys whose values are `undefined`. Unknown keys on `patch` are ignored.
 * Prevents `{ presetId: undefined }`-style spreads from clearing existing optional metadata.
 */
export function stripUndefinedFromCanvasPatch(
  patch: Partial<CanvasSettings>,
): Partial<CanvasSettings> {
  const out: Partial<CanvasSettings> = {};
  for (const key of CANVAS_SETTINGS_KEYS) {
    if (key in patch && patch[key] !== undefined) {
      Reflect.set(out, key, patch[key]);
    }
  }
  return out;
}

/** Inclusive; logical composition pixels (integers). Supports all approved static canvas presets. */
export const MIN_CANVAS_DIMENSION = 1;
export const MAX_CANVAS_DIMENSION = 16384;

const PRESET_ID_MAX_LEN = 128;
const PRESET_LABEL_MAX_LEN = 200;

export type CanvasSettingsValidationResult =
  | { ok: true; merged: CanvasSettings }
  | { ok: false; message: string };

function validateCanvasDimension(
  value: unknown,
  name: "width" | "height",
): { ok: true; n: number } | { ok: false; message: string } {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return {
      ok: false,
      message: `${name} must be a finite number (logical composition pixels).`,
    };
  }
  if (!Number.isInteger(value)) {
    return {
      ok: false,
      message: `${name} must be a positive integer. Got ${value} (not an integer). Values are not rounded.`,
    };
  }
  if (value < MIN_CANVAS_DIMENSION || value > MAX_CANVAS_DIMENSION) {
    return {
      ok: false,
      message: `${name} must be between ${MIN_CANVAS_DIMENSION} and ${MAX_CANVAS_DIMENSION} (inclusive). Got ${value}.`,
    };
  }
  return { ok: true, n: value };
}

/** Preview chrome only; must be hex or functional rgb/rgba CSS (no silent fallback). */
function validateBackgroundPreviewColor(
  raw: unknown,
):
  | { ok: true; color: string }
  | { ok: false; message: string } {
  if (typeof raw !== "string") {
    return {
      ok: false,
      message: `backgroundPreviewColor must be a string (got ${typeof raw}).`,
    };
  }
  const t = raw.trim();
  if (!t) {
    return { ok: false, message: "backgroundPreviewColor cannot be empty." };
  }
  if (t.length > 200) {
    return {
      ok: false,
      message: "backgroundPreviewColor string is too long (max 200 characters).",
    };
  }
  if (
    /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(t)
  ) {
    return { ok: true, color: t };
  }
  if (/^rgba?\(\s*[^)]+\)$/i.test(t) && t.length < 300) {
    return { ok: true, color: t };
  }
  return {
    ok: false,
    message:
      "backgroundPreviewColor must be hex (#rgb, #rrggbb, #rrggbbaa, etc.) or rgb()/rgba() CSS.",
  };
}

function validatePresetMeta(
  input: CanvasSettings,
): CanvasSettingsValidationResult {
  let merged = input;
  if (merged.presetId !== undefined) {
    if (typeof merged.presetId !== "string") {
      return { ok: false, message: "presetId must be a string when set." };
    }
    const id = merged.presetId.trim();
    if (!id) {
      return { ok: false, message: "presetId cannot be empty when provided." };
    }
    if (id.length > PRESET_ID_MAX_LEN) {
      return {
        ok: false,
        message: `presetId exceeds ${PRESET_ID_MAX_LEN} characters.`,
      };
    }
    if (!/^[a-zA-Z0-9_.:-]+$/.test(id)) {
      return {
        ok: false,
        message:
          "presetId may only contain letters, digits, underscore, dot, hyphen, and colon.",
      };
    }
    merged = { ...merged, presetId: id };
  }
  if (merged.presetLabel !== undefined) {
    if (typeof merged.presetLabel !== "string") {
      return { ok: false, message: "presetLabel must be a string when set." };
    }
    if (merged.presetLabel.length > PRESET_LABEL_MAX_LEN) {
      return {
        ok: false,
        message: `presetLabel exceeds ${PRESET_LABEL_MAX_LEN} characters.`,
      };
    }
  }
  return { ok: true, merged };
}

/**
 * Validates a full canvas snapshot (e.g. `defaultCanvas`). Does not clamp.
 */
export function validateCanvasSettings(
  canvas: CanvasSettings,
): CanvasSettingsValidationResult {
  const w = validateCanvasDimension(canvas.width, "width");
  if (!w.ok) return w;
  const h = validateCanvasDimension(canvas.height, "height");
  if (!h.ok) return h;
  const bg = validateBackgroundPreviewColor(canvas.backgroundPreviewColor);
  if (!bg.ok) return bg;
  const ex = validateExportScaleValue(canvas.exportScale);
  if (!ex.ok) return ex;

  const merged: CanvasSettings = {
    ...canvas,
    width: w.n,
    height: h.n,
    backgroundPreviewColor: bg.color,
    exportScale: ex.scale,
  };
  return validatePresetMeta(merged);
}

/**
 * Merges `patch` onto `current` and validates the **result** before any Zustand write.
 * `undefined` patch values are ignored (see {@link stripUndefinedFromCanvasPatch}).
 * Rejects invalid geometry, color, exportScale, or preset metadata — **no clamping**.
 */
export function validateMergedCanvasSettings(
  current: CanvasSettings,
  patch: Partial<CanvasSettings>,
): CanvasSettingsValidationResult {
  const applied = stripUndefinedFromCanvasPatch(patch);
  if (Object.keys(applied).length === 0) {
    return validateCanvasSettings(current);
  }
  const merged: CanvasSettings = { ...current, ...applied };
  return validateCanvasSettings(merged);
}
