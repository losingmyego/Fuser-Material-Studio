# Phase 4F — color palette (gradient map & synthetic spectral tint)

Index: [`../ARCHITECTURE_NOTES.md`](../ARCHITECTURE_NOTES.md) §4, §13 · [`PHASE_4F_OPTICAL_LIGHT.md`](./PHASE_4F_OPTICAL_LIGHT.md) (optical-only)

This doc covers **Fuser-native** stack color remapping — not Photoshop gradient-map, gradient editor, or ACES color pipeline parity. Behavior is defined only by explicit recipe params and the shader code referenced below.

## Effect types

| Type | Role |
|------|------|
| `gradient-map` | Remaps **linear luminance** of the current stack input to a **preset palette** (`plasma`, `linear`, `heat`, `spectral`, `synthetic-bloom`, `mono`) **or** a user **`custom`** ramp from hex colors plus optional **stop positions** (`gradientMapColor1Stop` / `3` / `2`, normalized 0–1). Blend strength is **`gradientMapMix`** × per-step `opacity` (`effectMix`). |
| `spectral-palette` | Applies a **luma-modulated hue rotation** + **IQ chroma boost** in YIQ space for a synthetic, “split” color cast. Distinct from `gradient-map` (no shared preset table). Original **Synthetic Bloom** uses conservative **`pm` min/max** on spectral params so the default inspector discourages extreme LDR clipping; the shader/resolver still accept the wider numeric clamps if params are set via JSON.

## Strict parameters

Numeric keys: **`PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS`** in **`requiredRecipeEffectParams.ts`** (merged into **`IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS`** by spread; dev **`assertPhase4fColorPaletteRegistryMergedIntoImplemented`**).

| Type | Required numerics | Required strings |
|------|-------------------|------------------|
| `gradient-map` | `gradientMapMix`, **`gradientMapColor1Stop`**, **`gradientMapColor3Stop`**, **`gradientMapColor2Stop`** | `gradientMap` must be one of **`GRADIENT_MAP_MODE_OPTIONS`** (preset ids **or** **`custom`**). When **`custom`**, **`gradientMapColor1`** and **`gradientMapColor2`** must be own strings parseable as `#RGB` / `#RRGGBB`; optional **`gradientMapColor3`** adds a mid color. **Stop positions** (normalized **0–1**, inspector shows **%**) set ramp placement in fixed order **shadow (color 1) → mid (color 3) → highlight (color 2)**; empty **`gradientMapColor3`** keeps a **two-stop** ramp and the resolver uses only **`gradientMapColor1Stop`** / **`gradientMapColor2Stop`** for interior knots (values are still required on merged params for strict numerics). |
| `spectral-palette` | `spectralMix`, `spectralLumaHue`, `spectralChroma` | — |

- Missing / non-finite numerics → resolver **`null`** (no draw); **`readImplementedStrictFiniteMap`** warns in dev.
- Missing / invalid **`gradientMap`** string → resolver **`null`** (no draw), dev warnings via **`strictRecipeParamWarn`**, and **`invalid_string_option`** / **`processorWillNoOp`** from app validation so persistence is blocked — **no silent fallback** to a default preset look.
- When **`gradientMap === "custom"`**, malformed **`gradientMapColor1`**, **`gradientMapColor2`**, or non-empty **`gradientMapColor3`** also make the resolver return **`null`** with dev warnings. These hex strings are recipe params, not strict registry options, so keep catalog defaults valid and add app-side validation before exposing broader import/edit surfaces for them.
- Near-zero **`gradientMapMix`** or **`spectralMix`** → pass no-ops **silently** when keys are valid (same pattern as other strength sliders).

## Implementation map

- Resolvers: **`resolveColorPalettePass.ts`** (`resolveGradientMapPass`, `resolveSpectralPalettePass`).
- Shaders: **`gradientMapMaterial.ts`**, **`spectralPaletteMaterial.ts`**.
- Runner: **`runRecipeEffectStack.ts`** kinds **`gradientMap`**, **`spectralPalette`**.
- Central dispatch: **`resolveRecipeEffectPass.ts`** (after **rgb**, before **spatial4e** — **dispatch only**; **`effectStack`** defines visual order).

## Gradient preset registry (no TS ↔ GLSL mode drift)

**Single source of truth:** **`gradientMapPresets.ts`**

- **`GRADIENT_MAP_PRESET_IDS`** — ordered list of built-in preset string ids.
- **`GRADIENT_MAP_MODE_OPTIONS`** — strict validation / UI dropdown list: **presets plus** the literal **`custom`** (user hex ramp; not a row in **`GRADIENT_PRESET_DEFINITIONS`**).
- **`GRADIENT_PRESET_DEFINITIONS`** — each id maps to **`stops`**: authoring **sRGB** channels and positions **`t ∈ [0,1]`** (plus optional **`label`**). Curves that were previously expressed as GLSL branches (`plasma`, `heat`, `spectral`) are **sampled into stops in TypeScript** so the fragment shader never branches on a preset id.
- **`MAX_GRADIENT_STOPS`** (currently **32**) caps stop count. It is the **only** authoring source for GPU capacity: **`gradientMapMaterial.ts`** injects it into the fragment shader as `#define MAX_GSTOPS` and sizes uniform arrays from the same import. Development asserts: **`assertGradientMapPresetRegistry`** in **`gradientMapPresets.ts`**, **`assertFragmentShaderStopCapacityParity`** in **`gradientMapMaterial.ts`**.
- **`gradientMapPresetIdFromString`** — maps a trimmed string to a **preset** id only; **`custom`** is handled separately in **`resolveGradientMapPass`**.
- Development **`assertGradientMapPresetRegistry`** ensures every id has a definition, stops are strictly increasing in **`t`**, endpoints are **`0` / `1`**, channels are finite **`[0,1]`**, and definition keys match **`GRADIENT_MAP_PRESET_IDS`**.

When adding a preset: extend **`GRADIENT_MAP_PRESET_IDS`**, add a **`GRADIENT_PRESET_DEFINITIONS`** entry with stops, ensure **`GRADIENT_MAP_MODE_OPTIONS`** still lists the new id (it spreads **`GRADIENT_MAP_PRESET_IDS`** plus **`custom`**), then docs. The shader already implements **generic linear RGB interpolation** between uploaded stops; no new GLSL preset branch is required.

## Custom hex ramps

**`gradientMap: "custom"`** reads:

- **`gradientMapColor1`** — low-luminance / shadow anchor (**t = 0** endpoint; optional interior knot at **`gradientMapColor1Stop`** when `custom`).
- **`gradientMapColor2`** — high-luminance / highlight anchor (**t = 1** endpoint; optional interior knot at **`gradientMapColor2Stop`** when `custom`).
- **`gradientMapColor3`** — optional mid color; empty / omitted = **two-stop** ramp (only color 1 + 2 positions apply). When set, **`gradientMapColor3Stop`** places the mid knot between the shadow and highlight stops.
- **`gradientMapColor1Stop`**, **`gradientMapColor3Stop`**, **`gradientMapColor2Stop`** — normalized **\[0, 1\]** positions along the luminance ramp for the three colors in order **1 → 3 → 2** (inspector uses **`%`** labels). The resolver clamps to **non-crossing** order with a small minimum gap so uploaded stops stay strictly increasing with endpoints **0** / **1** (see **`resolveColorPalettePass.ts`**).

Accepted color syntax is **`#RGB`** or **`#RRGGBB`** (the leading `#` is optional). Parsed values are authoring **sRGB** channels in **[0,1]** and are converted to linear RGB by **`gradientMapMaterial.ts`** before upload.

## Gradient upload (GPU)

**`gradientMapMaterial.ts`** uploads **`uStopCount`**, **`uStopT[]`**, and **`uStopRgb[]`** (linear RGB after sRGB→linear in TypeScript). **`applyGradientMapStopsUniforms`** is the generic upload path for custom ramps; **`applyGradientMapPresetUniforms`** delegates to it for built-in presets. **`sampleGradientStops`** is branch-free with respect to preset/custom identity; if **`uStopCount < 2`**, the shader returns **magenta** as a visible fault indicator (should not occur when valid params are applied). The GLSL **`#define MAX_GSTOPS`** is **generated from** **`MAX_GRADIENT_STOPS`** in TypeScript (see **`makeGradientMapFragmentShader`**) so stop capacity cannot silently drift.

## Relationship to optical Phase 4F

**Bloom / lens / vignette** live in **`PHASE_4F_OPTICAL_LIGHT.md`**. Color palette steps are separate pass kinds but share Phase **4F** documentation umbrella in **`ARCHITECTURE_NOTES.md`**.

## Resolver ownership

`gradient-map` and `spectral-palette` belong to the **`colorPalette`** family in **`effectResolverOwnership.ts`**. Duplicate ownership across resolver families fails **`assertRecipeEffectResolverOwnership`** in development (loaded via **`resolveRecipeEffectPass.ts`**).
