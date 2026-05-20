/**
 * App-owned canvas settings; mirrored into `RenderDescription.canvas` by `deriveRenderDescription`.
 *
 * **Mutate only via** `useMaterialLabStore.patchCanvasSettings` / `setExportScale` /
 * `clearCanvasPreset` — all fields that affect rendering semantics are validated in
 * `lib/canvas-settings-validation.ts`. Ad-hoc `set({ canvas })` bypasses validation and breaks invariants.
 *
 * **`patchCanvasSettings`:** keys set to `undefined` are ignored (stripped before merge) so optional
 * metadata is not accidentally cleared. To drop **`presetId`** / **`presetLabel`**, call **`clearCanvasPreset`**
 * explicitly, not `{ presetId: undefined }`.
 *
 * Approved **canvas presets** live in `data/canvas-presets.ts`. Applying one sets logical `width` /
 * `height` plus `presetId` / `presetLabel`; helper text, category, and preset dimensions remain in
 * the registry. `exportScale` remains an output resolution multiplier only, not layout or aspect.
 */
export interface CanvasSettings {
  /** Logical composition width — authoring source of truth for `uLogicalSize` / procedural scale. */
  width: number;
  /** Logical composition height — authoring source of truth for `uLogicalSize` / procedural scale. */
  height: number;
  /**
   * Preview chrome behind the GL view; not part of blend math. Hex or rgb()/rgba() only at validation
   * (`validateBackgroundPreviewColor` in `lib/canvas-settings-validation.ts`).
   */
  backgroundPreviewColor: string;
  /**
   * Output multiplier for PNG pixel size only; must pass `validateExportScaleValue` in `lib/export-scale.ts`.
   * Use `setExportScale` or `patchCanvasSettings`.
   */
  exportScale: number;
  /**
   * Optional stable id when width/height come from an approved preset.
   * Omitted for one-off dimensions.
   */
  presetId?: string;
  /** Optional aspect-ratio title for the active preset, e.g. "4:5". */
  presetLabel?: string;
}
