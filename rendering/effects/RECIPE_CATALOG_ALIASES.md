# Recipe catalog normalization — effect type aliases

Not a rendering phase. This documents how **frozen** original-recipe catalog strings map to **implemented** processors so enabled steps are never “recognized but silent pass-through.”

## Rules

- Aliases expand **centrally** in `expandRecipeCatalogEffectAlias` (`recipeCatalogEffectAliases.ts`), called at the start of `resolveRecipeEffectPass`.
- **Validation** uses the **alias** id and its dedicated row in `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS` (see `requiredRecipeEffectParams.ts`). Missing or invalid params → errors / persistence block — same as any other implemented type.
- **Resolver ownership** (`effectResolverOwnership.ts`): each alias is assigned to the **family** of its canonical processor for dev disjointness checks (`highlight-glow` → optical, `warped-alignment` → spatial4e).

## Alias table

| Alias `type` | Canonical processor | Param notes |
|--------------|---------------------|-------------|
| `highlight-glow` | `highlight-bloom` | Same processor path and strict numerics as `highlight-bloom` (identity merge). See **`highlight-glow` (compatibility)** below — **not** present on the nine frozen originals. |
| `warped-alignment` | `misregistration-drift` | See **Strict params** below. |

### `highlight-glow` (compatibility)

- **Intentionally supported** for **imported JSON**, **saved styles**, or other payloads that still use the legacy/alternate string `highlight-glow`. **Do not remove** this alias from the codebase.
- **Not used** in the current **nine frozen original recipes** in `data/original-recipes/`. Presence of the alias in resolver/registries is **not** evidence that those originals include a `highlight-glow` step — check each recipe’s `effectStack` (originals use **`highlight-bloom`** where bloom is needed, e.g. Synthetic Bloom).
- After expansion it runs the **same** Phase 4F optical bloom path as **`highlight-bloom`** (`handleHighlightBloom`).

### `warped-alignment` strict params (all required on merged params)

| Param | Role |
|-------|------|
| `misalignment` | Copied to `misregistrationX` (logical px). |
| `warpAmount` | Normalized [0,1] (catalog); multiplied by scale for Y drift. |
| `warpToMisregistrationScale` | **Logical px per 1.0 `warpAmount`**, recipe-owned. `misregistrationY = warpAmount * warpToMisregistrationScale`. Validated centrally with other strict numerics for this `type`; alias code performs **no** implicit scaling constant. |

## Original recipes audit (nine catalog entries)

All enabled steps in **Soft Scan, Signal Grain, Embossed Field, Debossed Field, Pixel Drift, Pixel Drift Spatial Mask, Synthetic Bloom, Xerox Fade, Xerox Fade 2** resolve to implemented processors **directly** or via the aliases above. There are **no** intentionally enabled deferred placeholders in those sources.

### Implemented directly (representative)

- **Tonal / blur / grain / scanlines / rgb / paper:** Phase 4A–4B types in `tonalUniformsFromEffect`, `resolveBlurPass`, `resolveGrainPass`, `resolveScanlinesPass`, `resolveRgbShiftPass`, overlay resolvers.
- **Phase 4C:** `resolveDegradationPass` types (including `localized-dither` → ordered dither shader).
- **Phase 4D:** `resolveReliefPass` (emboss / deboss families).
- **Phase 4E:** `resolveSpatialDriftPass` (displacement, tear, mask configure, misregistration, etc.).
- **Phase 4F optical:** `highlight-bloom`, `faint-bloom`, `lens-diffusion`, `subtle-vignette` — same extract/blur/composite paths; `faint-bloom` uses a different strict key set (`bloomKnee` vs `highlightGlow`) handled in `resolveOpticalPass`.
- **Phase 4F color:** `gradient-map`, `spectral-palette`.

### Aliases used by the nine frozen originals

- **`warped-alignment`** → `misregistration-drift` (**Xerox Fade** and **Xerox Fade 2**).

### Compatibility aliases (not on the nine originals)

- **`highlight-glow`** → `highlight-bloom` — kept for imported/shared payloads; originals use `highlight-bloom` directly.

### Disabled / deferred

- **None** remain enabled in the nine originals after normalization. Future catalog entries that are not yet implemented should ship with **`enabled: false`** and an explanation in recipe copy or here — not as enabled no-ops.

## Related

- Persistence / export: `recipeIssuesBlockPersistence` in `lib/recipe-effect-validation.ts` (blocks save when an enabled step would no-op).
- Dev catalog boot: `assertOriginalRecipesCatalogValid` in `state/initialState.ts` (errors only; warnings do not block boot).
