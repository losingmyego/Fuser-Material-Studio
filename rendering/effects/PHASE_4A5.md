# Phase 4A.5 — Recipe stack semantics & global post

See also: [`../ARCHITECTURE_NOTES.md`](../ARCHITECTURE_NOTES.md) (effect stacks, brightness/exposure invariants, global post). Phase 4B processors plug into the same runner via `resolveRecipeEffectPass` + `runRecipeEffectStack` (with `ProceduralSpatialContext` from `proceduralSpatial.ts`).
## Brightness / exposure

- **No implicit behavior:** `recipe.params.brightness` / `exposure` are **not** applied unless an **enabled** stack step handles them.
- **Explicit effect types** (tonal pass, same shader as other Phase 4A steps):
  - `tonal-brightness` — reads param key `brightness` (linear offset after contrast in shader).
  - `tonal-exposure` — reads param key `exposure` as EV-style scale: `c *= pow(2, exposure)` in linear space.
- Original treatment recipes do not include these steps yet; authors can add them to custom stacks or future recipe data.

## Global full-frame post

Pipeline:

1. Raster each visible layer to `layerRt`.
2. `runRecipeEffectStack(layer.appliedRecipe, layerRt, …, proceduralSpatial)` → composite with Fuser blend into accumulator ping-pong (`rtA` / `rtB`).
3. Flattened composition lives in `accRead` (final swap target).
4. If `description.global` is visible and has `appliedRecipe`, run **`runRecipeEffectStack(global.appliedRecipe, accRead, …, proceduralSpatial)`** so the **full frame** is the input texture to the first global pass; ping-pongs reuse `effectPingA` / `effectPingB`.
5. `presentTarget` is either the last global output RT or `accRead` if global skipped or ran no drawable passes.
6. Screen blit unchanged.

Unsupported global effect types use the same TODO / dev `console.info` pass-through as layer stacks.

## Constraints

- Input remains `RenderDescription` only; no GPU handles in Zustand.
- Per-layer and global stacks share `runRecipeEffectStack`, Phase 4A tonal material, and Phase 4B materials (blur, grain, scanlines, rgb, paper) resolved per step.
