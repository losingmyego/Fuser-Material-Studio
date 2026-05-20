# Phase 4D — emboss / deboss / relief

**Scope:** Material-depth **approximation** on the flattened raster (per layer or global stack). Not Phase 4E+ (pixel drift, masks, bloom, displacement, etc.).

## Registry ↔ handler parity (same model as Phase 4C)

| Artifact | Location |
|----------|----------|
| Strict own numeric keys | `PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS` in `requiredRecipeEffectParams.ts` |
| Merged into validation map | `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS` **must** include `...PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS` only (same array references — dev assertion `assertPhase4dReliefRegistryMergedIntoImplemented`) |
| Resolver handlers | `PHASE_4D_RELIEF_HANDLERS: Record<Phase4dReliefEffectType, …>` in `resolveReliefPass.ts` |
| Dev key parity | `assertPhase4dReliefHandlersCoverStrictRegistry()` in `resolveReliefPass.ts` |

Adding a catalog type: extend **`PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS`**, ensure spread into `IMPLEMENTED`, add **`PHASE_4D_RELIEF_HANDLERS`** row, add shader op in **`reliefEmbossMaterial.ts`** if needed. TypeScript **`Record<Phase4dReliefEffectType, …>`** forces a handler per registry key.

## Procedural scale / noise

- `uLogicalSize` is set from **`ProceduralSpatialContext`** → `RenderDescription.canvas` width/height (logical composition).
- Derivative taps: `texel = 1 / uLogicalSize`, times recipe widths in **logical px**.
- **Procedural noise** (`height-map` / `surface-noise-pass`): `floor(vUv * uLogicalSize + …)` — **logical pixel grid**, stable vs DPR and vs GL RT storage size (RT matches logical dimensions for the preview path, but shaders must not assume `gl_FragCoord` or texture pixel counts for recipe semantics).

See `rendering/effects/PROCEDURAL_SCALE_MODEL.md` and `ARCHITECTURE_NOTES.md` §7 / §9.

## Strict params

Missing or non-finite **own** keys → `readImplementedStrictFiniteMap` returns `null`, pass no-ops, dev warn, validation `processorWillNoOp`. **No invented visible defaults.**

## Luma-edge limitation & vectors

Relief treats **luminance** as a height field. **SVG / text / thin strokes** may need tuning via explicit params (`bevelWidth`, directional intensities, highlight/shadow amounts). Possible halos, weak ridges, or aliasing are **known visual risks**; there is no true geometric bevel in 2D.
