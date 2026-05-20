# Procedural scale model (Phase 4B.5)

Index: [`../ARCHITECTURE_NOTES.md`](../ARCHITECTURE_NOTES.md) §7–8.

Material Lab recipes must look the same when preview scale, `devicePixelRatio`, or future export multipliers change. GPU work may run at **render-target** resolution (logical canvas × DPR today), but **artistic** frequency for procedural layers is defined in **logical composition space** from `RenderDescription.canvas.width` / `height`.

## Authoring / product rules

- **Layout and aspect ratio** are defined only by **`canvas.width` and `canvas.height`** in `RenderDescription` (e.g. canvas presets). Do not use **`exportScale`** to change aspect or composition layout.
- **`exportScale`** is a **resolution multiplier** for export/output — it is **not** folded into procedural `uLogicalSize`; recipe appearance must stay tied to the logical composition. **`validateExportScaleValue`** (`lib/export-scale.ts`, finite, inclusive **0.01–16**) runs at **Zustand canvas writes** and **PNG/render** paths; invalid values are **rejected**, not clamped.
- **CSS** preview size and **DPR** affect how many pixels sample the same continuous procedural field; they must not rescale recipe intent (grain density, scanline count, blur radius in **logical** pixels, etc.).

## Source of truth

| Quantity | Origin |
|---------|--------|
| Logical size | `RenderDescription.canvas.width`, `canvas.height` (CSS / authoring pixels) |
| Fragment position in logic space | `posL = vUv * uLogicalSize` (continuous, 0…W / 0…H) |
| Procedural seed | Hash of sorted layer ids + global id + logical canvas size (stable vs DPR) |

`canvas.exportScale` is **not** folded into `uLogicalSize`: export is a separate multiplier for output resolution; procedurals stay tied to the authored composition so recipes remain portable. Supersampling (DPR or export) only adds more samples along the **same** continuous field.

## Per-effect interpretation

- **Film grain (tonal)** and **grain pass**: cell coordinates use `posL` normalized by `min(logicalWidth, logicalHeight)` so the previous `vUv × constant` behavior is preserved on square canvases while separating pattern scale from framebuffer size. Hash inputs are shifted by `uProceduralSeed`.
- **Scanlines:** phase uses **normalized logical height** `posL.y / logicalHeight` (same value as `vUv.y` on full-frame passes); keeps recipe semantics explicit and matches other effects’ coordinate story. **`broken-scan-lines`** resolves **`scanLineProfile`** before uniforms are uploaded: **`straight`** forces breakup / wobble / drift to `0`, **`broken`** keeps breakup but forces wobble / drift to `0`, and **`wavy`** keeps all three slider values.
- **Paper / technical overlay**: cell grid indexed in logical space (`floor` of `posL.xy × frequency / uLogicalSize`), matching former `vUv × 380` full-frame semantics.
- **RGB shift / chromatic aberration:** sampling offsets are **pure UV fractions** of the full-frame pass (`uRgbShift`, `uChromatic`). The quad always spans the composition 0–1 in **u**/**v**, so these are already **independent of `devicePixelRatio` and render-target pixel size**. No shader change; audited and documented only.
- **Separable blur**: tap spacing uses **logical** texel steps `1/uLogicalSize`, with `blurRadius` interpreted as **logical pixels**, so blur depth no longer changes when DPR doubles.
- **Phase 4D relief** (`reliefEmbossMaterial.ts`): derivative and blur taps also use **`1/uLogicalSize`**. Procedural **relief noise** (e.g. `height-map`, `surface-noise-pass`) indices use **`floor(vUv * uLogicalSize + seed offset)`** — i.e. **discrete logical pixels**, not `gl_FragCoord`, CSS pixels, or raw RT dimensions. See [`PHASE_4D_RELIEF.md`](./PHASE_4D_RELIEF.md).
- **Phase 4E spatial drift** (`spatialDriftMaterial.ts`): displacement, tear rows, mask feather spans, directional-noise cells, and feather-blend tap spacing use **`vec2(1/uLogicalSize)`** and **`floor(vUv * uLogicalSize)`** (logical texels / rows). **Regional masking** uses the same feathering rule: `maskFeather` is in **logical** pixels; mask **configuration** is propagated per stack by **`runRecipeEffectStack`** (`spatialMaskStackState.ts`), while weights always sample the **current** `uTexture`. See [`PHASE_4E_SPATIAL_DRIFT.md`](./PHASE_4E_SPATIAL_DRIFT.md).
- **Phase 4F optical** (`bloomExtractMaterial.ts`, shared **separable blur**): **`bloomBlurRadiusPx`**, **`diffusionRadiusPx`**, and all Gaussian tap spacing for bloom / lens diffusion use the same **`uLogicalSize`** rules as §blur — **logical pixels**, DPR-stable. Compositors (`bloomCompositeMaterial`, `lensDiffusionCompositeMaterial`, `vignetteMaterial`) decode/encode **sRGB** for linear-light blend math where noted in shaders. Vignette **radius / softness** are dimensionless in UV-derived logical aspect space (see `vignetteMaterial.ts`). Details: [`PHASE_4F_OPTICAL_LIGHT.md`](./PHASE_4F_OPTICAL_LIGHT.md).

## Uniforms

Materials that need explicit logical space bind:

- `uLogicalSize` (`vec2`): logical W×H from `RenderDescription.canvas` (≥ 1).
- `uProceduralSeed` (`float`): [0,1), hash of layer order + global id + logical canvas (stable vs DPR). Used for **film grain**, **standalone grain**, **paper/technical** cell hashes, **Phase 4D relief noise**, **Phase 4E spatial drift** hashes, and **broken-scan-lines** band dropout when the effective profile leaves breakup enabled. Classic **`scan-lines`** still uses a purely vertical phase for the sine wave; **`broken-scan-lines`** additionally modulates phase and band presence with the seed when the resolver does not zero those controls.

Tonal, grain, scanlines, paper, **Phase 4D relief**, **Phase 4E spatial drift**, **Phase 4F** bloom extract, and the shared **separable blur** include `uLogicalSize` where applicable. **`uProceduralSeed`** is used for film grain, standalone grain, paper/technical cell hashes, relief procedural noise, **Phase 4E** spatial hashes, and **broken-scan-lines** dropout. **RGB/CA** has neither uniform. Blur uses **`uLogicalSize`** only. **Phase 4F** compositors receive **`uLogicalSize`** via `applyProceduralSpatialUniforms` so vignette can match logical aspect; bloom/lens composite shaders read **`uLogicalSize`** for consistency (vignette is the only 4F shader that uses it for layout).

## Visual risks

Non-square canvases: grain normalization uses the **shorter** logical edge like the legacy min-dimension heuristic; extreme aspect ratios may still need recipe tuning.

Export pipelines that change aspect without updating `RenderDescription.canvas` would desync; the contract is that the description always reflects the composition’s logical dimensions.
