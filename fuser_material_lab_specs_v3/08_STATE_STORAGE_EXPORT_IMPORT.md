# State, Storage, Export, and Import

## Purpose

This file defines app state, browser storage, and JSON import/export behavior.

## State Management

Use Zustand or equivalent simple state management.

Avoid deeply coupled component-local state for core app data.

## Canonical App State

```ts
interface AppState {
  canvas: CanvasSettings
  layers: Layer[]
  selectedLayerId: string | null
  originalRecipes: OriginalRecipe[]
  savedStyles: SavedStyle[]
  ui: UIState
}
```

## Canvas Settings

```ts
interface CanvasSettings {
  width: number
  height: number
  backgroundPreviewColor: string
  exportScale: number
  presetId?: string
  presetLabel?: string
}
```

**Logical size:** **`width`** and **`height`** are **composition** dimensions (the same values flow into **`RenderDescription.canvas`** and procedural **`uLogicalSize`**). **Canvas presets** (Phase 7+ UI) will set these (and usually **`presetId`** / **`presetLabel`**); the app does not clamp invalid geometry silently.

**`exportScale`:** resolution multiplier for PNG pixel output only — not for aspect or recipe math. Validated with dimensions at the store boundary and again before export / headless render.

**Patches:** **`patchCanvasSettings`** ignores keys whose value is **`undefined`** (after **`stripUndefinedFromCanvasPatch`**) so partial updates do not wipe **`presetId`** / **`presetLabel`**. Call **`clearCanvasPreset`** to remove preset metadata explicitly.

Persist these in localStorage:

- layers
- saved styles
- canvas settings

Do not persist uploaded file blobs in a fragile way unless easy. For MVP, uploaded assets can be kept in memory and lost on refresh. If implementing persistence, use IndexedDB.

### Phase 5–6 implementation (Material Lab)

- **What is persisted:** only **saved styles** via Zustand **`persist`**. **Storage key:** `fuser-material-lab-phase5-saved-styles`. **Zustand persist `version: 2`:** `partialize` writes **`{ savedStylesPersist: { schemaVersion, styles } }`** — a **versioned JSON envelope** (`lib/saved-styles-storage.ts`, `SAVED_STYLES_STORAGE_SCHEMA_VERSION`). The in-memory store still exposes **`savedStyles: SavedStyle[]`**; **`merge`** rehydrates that array from **`savedStylesPersist`** only. Layers, canvas, and assets are **not** in `localStorage` in this phase (in-memory only).
- **`canvas` writes:** use **`patchCanvasSettings`**, **`setExportScale`**, or **`clearCanvasPreset`** on **`useMaterialLabStore`**. **`validateMergedCanvasSettings`** (`lib/canvas-settings-validation.ts`) applies **`stripUndefinedFromCanvasPatch`** first: **`undefined` patch values are ignored** (they do **not** clear existing **`presetId`** / **`presetLabel`**). Use **`clearCanvasPreset`** to remove preset metadata explicitly. The merged snapshot must pass full validation: **finite positive integers** for **`width`** / **`height`** (documented min/max), preview **`backgroundPreviewColor`**, **`exportScale`** via **`validateExportScaleValue`** (`lib/export-scale.ts`), and optional preset strings. Invalid patches set **`ui.lastError`** and leave **`canvas`** unchanged (no silent clamp). **`setExportScale`** uses **`validateExportScaleValue`** then **`patchCanvasSettings`**. Future canvas / preset UI must call these actions, not `set({ canvas: … })` directly.
- **Legacy migration:** persist **`version: 1`** stored a bare **`savedStyles`** array. **`migrate`** + **`migrateLegacyPersistedSlice`** copy that into **`savedStylesPersist`** with current **`schemaVersion`**. Unknown **`schemaVersion`**, missing **`styles`**, or non-array **`styles`** → **empty list** after sanitize (no throw).
- **Sanitization:** each row passes **`sanitizePersistedSavedStyles`** / **`isValidSavedStyleShape`** (`lib/saved-style-factory.ts`); invalid entries are dropped. **`normalizeSavedStyleAfterHydrate`** sets default **`catalogAlignment`** to **`catalog`** when absent or invalid enum strings were already filtered.
- **Missing source recipe policy:** **`catalogAlignment`** on **`SavedStyle`** (`schemas/style.ts`) is **`catalog`** (default) or **`standalone`** (explicit only). **Catalog** rows: `sourceRecipeId` **must** resolve in **`originalRecipes`** for **Apply** / **Duplicate** / **JSON import** / **JSON export** (eligible rows). **Standalone** rows: validation may use **`original: null`** (weaker alignment) **only** when the field is explicitly **`standalone`** — never inferred from missing catalog entries. **Save as new style** still requires a resolved catalog original and always sets **`catalogAlignment: "catalog"`**.
- **Unified validation gate:** list UI, **Apply**, **Duplicate**, **JSON import**, and **JSON export** (per-row eligibility) all use **`evaluateSavedStyleGate`** (`lib/saved-style-gate.ts`): **`validateRecipeParamsStack`** + **`recipeIssuesBlockPersistence`**, matching **`assertRecipeValidForPersistence`** semantics for persistable stacks (not plain **`ok`**). **Export applied recipe** uses **`assertRecipeValidForPersistence`** first, then materializes a **`SavedStyle`** and re-checks with the gate. Do not use **`validateSavedStyle`** for action/import/export gating — that helper validates with **`original: null`** only and is **not** the persistence policy for catalog rows.
- **Catalog default hydration for evolving recipes:** when a matching catalog original is available, **`mergeMissingRecipeParamsFromOriginal`** (`lib/recipe-clone.ts`) fills missing top-level applied params from **`original.defaultParams`** before inspector param patches, `validateAppliedRecipe`, and **Save as New Style** validation. This lets old applied layers or saved-style snapshots pick up newly added catalog keys (for example `tonerSaturation`, `scanLineProfile`, or `gradientMapColor1`–`3`) without silently mutating unrelated saved rows.
- **Clone before edit:** applying a style sets the layer’s **`AppliedRecipe`** via **`savedStyleToApplied`** (`lib/recipe-clone.ts`); originals in `data/original-recipes/` remain immutable.

## Original Recipes

Original recipes should be imported from static source files and should not be stored as editable localStorage objects.

## Save as New Style

Flow:

1. User edits parameters on selected layer.
2. User clicks Save as New Style.
3. App prompts for style name.
4. App creates new `SavedStyle`.
5. App stores it in state and localStorage.
6. App keeps the original recipe unchanged.

## Export saved styles JSON (Phase 6)

- **Module:** `lib/saved-styles-json-io.ts`.
- **File schema:** **`savedStylesExportSchemaVersion: "1.0.0"`** (reject imports that declare a different version), **`app`**, **`exportedAt`**, **`savedStylesStorageSchemaVersion`** (documents cross-reference to the localStorage envelope version), **`styles`**: array of **`SavedStyle`**-shaped rows (`id`, `name`, `version`, `sourceRecipeId`, `sourceRecipeName`, `createdAt`, `updatedAt`, `immutable: false`, optional `notes`, `catalogAlignment`, `derivedFromStyleId`, `effectStack`, `params`). Pretty-printed (2-space indent) for humans and LLMs.
- **Eligibility:** **`evaluateSavedStyleGate`** (same as Apply/Duplicate). **Export all saved styles** is **all-or-blocked**: **every** saved style must pass the gate, or **no** file is downloaded — the UI lists which ids failed and why. There is **no** silent partial batch export. **Per-row export** exports that row only and remains disabled when that row is blocked. A hypothetical future **“export passing styles only”** feature must be a **separate**, explicitly labeled action, not **`Export all`**.
- **Applied recipe snapshot:** can export the selected layer’s applied recipe as a one-element file after **`assertRecipeValidForPersistence`** + gate; does not add to **`savedStyles`** until the user imports or saves.

## Import saved styles JSON (Phase 6)

- Parse with **`JSON.parse`**; malformed JSON → clear error.
- Accept either **`{ styles: [...] }`** or a top-level JSON **array** of style objects (for legacy/batch interchange). Optional root **`savedStylesExportSchemaVersion`** must be **`"1.0.0"`** if present.
- Every row: **`isValidSavedStyleShape`**, **`normalizeSavedStyleAfterHydrate`**, **`evaluateSavedStyleGate`**. **All-or-nothing:** any failing row rejects the entire import with an error list (line numbers / ids).
- **ID collisions:** **`remapImportedStylesForStore`** assigns new **`style_…`** ids when a row collides with an existing saved id or duplicates another row in the same file; **`derivedFromStyleId`** is remapped when it refers to another imported id.
- **Result:** appended **`SavedStyle`** variants only — never new **`OriginalRecipe`** entries.

## Export PNG (Phase 6)

- **Modules:** `lib/export-composition-png.ts` (orchestration), **`lib/export-scale.ts`** (shared **`MIN_EXPORT_SCALE`** / **`MAX_EXPORT_SCALE`**, **`validateExportScaleValue`**, and PNG-alias **`validateExportScaleForPngExport`**), headless **`MaterialLabRenderer.renderExportFrame`**.
- **Logical source of truth:** **`RenderDescription.canvas.width`** / **`height`** — same as preview for recipe behavior (`uLogicalSize` / procedural seeds). Invalid dimensions must not be committed to **`canvas`** (see **`validateMergedCanvasSettings`** / **`patchCanvasSettings`**).
- **exportScale:** output resolution multiplier **only**; framebuffer = **`floor(width × exportScale) × floor(height × exportScale)`** at **device pixel ratio 1** for the export renderer. Does **not** change logical dimensions, aspect, or procedural recipe math (`rendering/effects/PROCEDURAL_SCALE_MODEL.md`, `rendering/ARCHITECTURE_NOTES.md`). Values must be **finite** and in **[`MIN_EXPORT_SCALE`, `MAX_EXPORT_SCALE`]** (currently **0.01**–**16** inclusive). **Store boundary:** `patchCanvasSettings` / `setExportScale` reject invalid values (`ui.lastError`). **Export boundary:** `exportCompositionToPngBlob` validates again. **Render boundary:** `renderExportFrame` validates and throws if bypassed — **never silently clamps**. The preview footer shows the allowed range as a reminder.
- **Preview / export parity:** same **`MaterialLabRenderer`** compositing and **`runRecipeEffectStack`**; raster cache key includes output pixel dimensions so export is not served from a preview-sized cached framebuffer.
- **State:** export must **not** mutate Zustand / layer state.

## Error Handling

Show plain errors for:

- invalid JSON
- unsupported file type
- JSON export-all blocked (list of styles + reasons)
- exportScale out of range for PNG

## Future Storage

Future versions may use:

- IndexedDB for assets
- project save/load files
- cloud storage
- versioned recipe library

Do not implement these in the first pass unless specifically requested.
