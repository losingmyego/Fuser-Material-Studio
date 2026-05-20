# Phase 4F — optical light (bloom, lens diffusion, vignette)

Index: [`../ARCHITECTURE_NOTES.md`](../ARCHITECTURE_NOTES.md) §4, §12 · [`PHASE_4F_COLOR_PALETTE.md`](./PHASE_4F_COLOR_PALETTE.md) · [`PROCEDURAL_SCALE_MODEL.md`](./PROCEDURAL_SCALE_MODEL.md)

This document describes **optical** Phase 4F passes only (bloom, lens diffusion, vignette). **Gradient map** and **spectral palette** are documented in **`PHASE_4F_COLOR_PALETTE.md`**.

Phase **4F** implements recipe steps that approximate **blooming highlights**, **lens-like diffusion**, and **edge vignetting** using a small set of dedicated fullscreen materials. Execution stays inside **`runRecipeEffectStack`**: each step consumes the **current** stack texture and writes the next ping-pong target. **Order** is always the recipe’s `effectStack` iteration order (see **`ARCHITECTURE_NOTES.md` §4**); resolver branch order dispatches a single `effectType` per step only.

## Resolver and strict params

- **`resolveOpticalPass.ts`** maps catalog types to **`opticalBloom`**, **`opticalDiffusion`**, or **`opticalVignette`**.
- **`PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS`** in **`requiredRecipeEffectParams.ts`** is the single source of strict numeric keys; handlers **`PHASE_4F_OPTICAL_HANDLERS`** must stay key-aligned (dev assert on load).
- Missing or non-finite params → resolver returns **`null`** (no draw for that step); **`readImplementedStrictFiniteMap`** warns once per (type, key) in development.

| Effect type        | Strict keys (all required on merged params) |
|--------------------|---------------------------------------------|
| `highlight-bloom`  | `bloomAmount`, `highlightGlow`, `bloomThreshold`, `bloomBlurRadiusPx` |
| `highlight-glow`   | **Compatibility alias** of `highlight-bloom` (same keys and `handleHighlightBloom` behavior); expands in `recipeCatalogEffectAliases.ts`. **Not** used by the nine frozen originals — reserved for imported JSON / saved styles. |
| `faint-bloom`      | `bloomAmount`, `bloomThreshold`, `bloomBlurRadiusPx`, `bloomKnee` |
| `lens-diffusion`   | `diffusion`, `diffusionRadiusPx` |
| `subtle-vignette`  | `vignetteIntensity`, `vignetteRadius`, `vignetteSoftness` |

**Semantic notes**

- **`highlightGlow`** (highlight-bloom only) drives **`uKnee`** on extract: soft shoulder width around **`bloomThreshold`** in **linear luminance** (see `bloomExtractMaterial.ts`).
- **`bloomKnee`** (faint-bloom) is the same knee uniform; faint-bloom does not use a separate `highlightGlow` key.
- Near-zero **`bloomAmount`**, **`diffusion`**, or **`vignetteIntensity`**, or blur radii below the handler floor, **no-op silently** (step resolves to `null`) so recipes can slide strengths to zero without errors.

## Multi-pass bloom (`opticalBloom`)

1. **Extract** (`bloomExtractMaterial.ts`): sRGB → linear, luma threshold + knee, encode back to sRGB for the blur pass input (energy is preserved in the threshold rolloff, not a flat brighten of the whole frame).
2. **Blur** (shared **`blurGaussianMaterial`**): separable horizontal + vertical Gaussian; **`bloomBlurRadiusPx`** is in **logical composition pixels** via `uLogicalSize` (same contract as other blurs — see **`PROCEDURAL_SCALE_MODEL.md`**).
3. **Composite** (`bloomCompositeMaterial.ts`): sRGB decode → **`base + bloom × intensity`** in linear → encode sRGB; scaled by per-step **`effectMix`** (`uMix`).

Lens diffusion skips extract: it blurs the **full** stack input, then **`lensDiffusionCompositeMaterial`** mixes base toward blurred in linear space.

## Current Fuser-native LDR optical behavior

- The recipe stack runs on **LDR sRGB 8-bit** targets [0,1]. This is **current Fuser-native optical behavior**, not HDR or wide-gamut scene-linear compositing.
- **Bloom** is implemented as **highlight extraction → separable blur (logical pixels) → additive recomposite** (`bloomExtractMaterial`, shared blur, `bloomCompositeMaterial`).
- **Additive bloom** forms `base + bloom × intensity` in **linear light**, then **clamps** the sum to **[0,1]** before encoding sRGB. Highlights do not accumulate beyond display white.
- **Future optical quality refinements** (optional later work): HDR buffers, multi-tier / pyramid bloom, anamorphic kernels, dirt or scratch masks, advanced glow shaping. These are **not** implemented today; do not cite this doc as if they were.

## Color space (detail)

Byte textures are treated as **sRGB**. Extract, bloom add, lens mix, and vignette darkening perform **linear-stage** math where the shader comments state so, then re-encode sRGB for the next stack step.

## Related catalog

- **`chromatic-haze`** remains the **`rgb`** / chromatic family (Phase 4B), not this phase.
