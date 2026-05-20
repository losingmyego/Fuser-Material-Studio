# Phase 4E — spatial drift, displacement, and masks

Index: [`../ARCHITECTURE_NOTES.md`](../ARCHITECTURE_NOTES.md) §4, §10, §11–12 · [`PROCEDURAL_SCALE_MODEL.md`](./PROCEDURAL_SCALE_MODEL.md).

## Scope (implemented)

Single fullscreen pass via `spatialDriftMaterial.ts`, resolved by `resolveSpatialDriftPass.ts`. Ops are selected with `uSpatialOp` (see `spatialDriftTypes.ts`).

| Catalog `type` | Role |
|----------------|------|
| `displacement-warp`, `raster-displacement` | Procedural UV displacement from hashed logical grid |
| `pixel-sort` | Band-limited horizontal stagger (sort *approximation*) |
| `pixel-stretch` | Radial UV stretch from center |
| `raster-tear`, `horizontal-tearing` | Per-row horizontal jitter in **logical** rows |
| `directional-noise` | Seeded noise offset along horizontal / vertical / radial direction |
| `misregistration-drift` | Constant sub-pixel UV shift (**logical** texels) |
| `warped-alignment` | **Catalog alias** → `misregistration-drift`; strict params include `misalignment`, `warpAmount`, and **`warpToMisregistrationScale`** (`misregistrationY = warpAmount * warpToMisregistrationScale`, recipe-owned). |
| `midtone-protection` | Luminance lift in a midtone band; **scoped by active stack mask** when one is set |
| `luminance-spatial-mask` | **Mask definition step:** updates stack-local mask config and runs a **passthrough** draw (`SPATIAL_4E_OP_MASK_CONFIGURE`) — no luminance boost |
| `feathered-mask-blend` | Small separable-style blur mix (`featherBlendRadiusPx` in **logical** texels); **scoped by active stack mask** when one is set |

## Selective corruption — mask config propagation (no mask RT)

Phase 4E does **not** allocate a persistent mask texture. Instead:

1. **`SpatialMaskStackState`** (`spatialMaskStackState.ts`) is held for the duration of one **`runRecipeEffectStack`** invocation (per layer or global post).
2. When an **enabled** step with type **`luminance-spatial-mask`** is visited, the runner sets this state from that step’s **merged** params (`maskType`, `maskTarget`, `maskThresholdLow` / `High`, `maskFeather`). `maskType: "none"` (or invalid / incomplete data) sets **`active: false`**, which clears regional masking for subsequent spatial steps.
3. **Later** `spatial4e` draws call **`applySpatial4eUniforms(material, params, spatialMaskStack)`**. If `active`, mask uniforms are taken from stack state; the fragment shader still computes weights by sampling **`uTexture`** (the **current stack input** after prior passes). If `inactive`, mask mode is 0 → spatial distortion applies **across the full frame** (resolver always emits neutral mask fields in `Spatial4ePassParams`).

**Implication:** Selective corruption does **not** depend on duplicate mask keys in top-level `defaultParams`. It depends on a **`luminance-spatial-mask`** step **above** the spatial effects that should be masked, in stack order.

**“Current stack input”** means: the texture bound as `uTexture` for that pass — i.e. the framebuffer produced by all **earlier enabled** stack steps, not the original unrasterized layer source.

### `maskTarget` / `maskType`

- Interpretation matches `spatialMaskStackState.ts` and `maskWeightRaw` in `spatialDriftMaterial.ts`.
- **`maskType`:** `luminance`, `alpha`, `radial`, `linear`, `noise`, or `none` (clears stack mask).
- **`maskTarget`:** `highlights` / `lights`, `shadows` / `darks`, `midtones`, `custom` — drives threshold band logic for luminance mode.

### Feathering

- **`maskFeather`** is interpreted in **logical composition pixels**, scaled into smoothstep spans via `uLogicalSize` (same model as blur radii in `PROCEDURAL_SCALE_MODEL.md`), not DPR / render-target pixels.

### Configure pass (`luminance-spatial-mask`)

- Shader op **`SPATIAL_4E_OP_MASK_CONFIGURE`:** copies input to output unchanged (`gl_FragColor = base`). The runner has **already** updated `SpatialMaskStackState` before resolve for that step.
- **Strict numerics:** `maskThresholdLow`, `maskThresholdHigh`, `maskFeather`; **strings:** `maskType`, `maskTarget`.

## Strict params

- **Registry:** `PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS` in `requiredRecipeEffectParams.ts`.
- **Strings:** `luminance-spatial-mask` requires `maskType`, `maskTarget`; `directional-noise` requires `noiseDirection` (see `IMPLEMENTED_EFFECT_STRICT_STRING_KEYS`).
- **Parity:** `PHASE_4E_SPATIAL_HANDLERS` must match registry keys — dev `assertPhase4eSpatialHandlersCoverStrictRegistry` in `resolveSpatialDriftPass.ts`; `assertPhase4eSpatialRegistryMergedIntoImplemented` keeps validation arrays identical by reference to the registry.

Processors do **not** invent visible defaults: missing or invalid strict keys → `readImplementedStrictFiniteMap` returns `null` → pass no-op; persistence/UI validation blocks saves when steps would no-op.

## Limitations (known)

- Mask state is **per stack run** only; it does not persist across layers or between global and layer stacks.
- Because weights are recomputed each pass from **current** `uTexture`, the mask boundary can **track** tonal changes caused by earlier steps (usually desirable for “corrupt this region as it looks now”).
- **Order matters:** `midtone-protection` only respects a stack mask if a **`luminance-spatial-mask`** step **above** it has already set `active: true`.

## Resolver order

`resolveRecipeEffectPass.ts` evaluates **spatial4e** immediately after **rgb** and before **relief** so chromatic offsets precede geometric warping; paper, overlays, and Phase 4C degradation follow afterward per existing ordering.

## Catalog types outside Phase 4E

Bloom, lens-style diffusion, and vignette live under **Phase 4F** (`PHASE_4F_OPTICAL_LIGHT.md`, `resolveOpticalPass.ts`). Any catalog types **not** listed in the Phase 4A–4F strict registries remain pass-through: the runner logs once in development that **no processor exists yet** for that effect type.
