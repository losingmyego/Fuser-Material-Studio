# Fuser-native blend compositing (Phase 2.6)

**Canonical** blend math and alpha compositing contract for Material Lab. For the full renderer boundary, recipe rules, and stack pipeline, see [`../ARCHITECTURE_NOTES.md`](../ARCHITECTURE_NOTES.md).

Material Lab and future Fuser Studio **must** share this contract: identical shader formulas, same alpha compositing assumptions, and the same ping-pong render-target pipeline. This is **not** parity with Photoshop, Figma, or CSS reference implementations; it is the **Fuser rendering behavior**.

## Renderer assumptions

1. **Working space for blend math**  
   Each sample from `uAccumulator` and `uLayer` is treated as **sRGB-encoded** (typical 8-bit framebuffer). The fragment shader converts with **piecewise sRGB** to **linear RGB** before blend functions, then converts results back with **linear → sRGB** before writing the render target.

2. **Layer pass**  
   Layers are drawn into `layerRt` with ordinary `MeshBasicMaterial` (`NormalBlending`). Effective color is **straight** RGB × layer opacity × texture alpha (Three’s usual transparent surface behavior).

3. **Alpha compositing (Fuser simplified “blend then over”)**  
   Let `Cb`, `Cs` be **linear** backdrop and source RGB; `as` = source alpha (layer RT alpha). Let `B` = **blend result** in linear RGB for separable modes (`B = f(Cb, Cs)` channel-wise).

   - **Normal**: `Cout = mix(Cb, Cs, as)` (linear).
   - **Other modes**: `Cout = mix(Cb, B, as)` (linear).

   Output alpha each step: `a_out = a_back + a_src * (1 - a_back)` (Porter–Duff “source over” style on alpha only).

   This follows a deliberate product choice: blend is evaluated on **unmixed** backdrop/source colors, then the blend result is **masked** by source alpha. It differs from full non-separable “source over in premultiplied blend space” and is documented here so Studio can reuse it verbatim.

4. **Unsupported schema modes** (`hue`, `saturation`, `color`, `luminosity`)  
   These require non-separable HSL-style math and are **not** approximated as `normal`. The shader enters a **visible warning** path: high-contrast **magenta / cyan diagonal stripes** blended by source alpha so authors cannot miss the gap.

5. **`add`**  
   **Fuser `add`** is `min(Cb + Cs, 1)` per channel in **linear** RGB, then the same `mix(Cb, B, as)` rule. This is **not** CSS `plus-lighter` (premultiplied additive); see *Deferred* below.

## Implemented modes (linear RGB formulas before alpha mix)

All apply to each channel in linear space unless noted.

| Schema name   | Fuser blend `B` |
|---------------|-----------------|
| `normal`      | `Cs` (special-cased with standard `mix(Cb, Cs, as)`). |
| `multiply`    | `Cb * Cs` |
| `screen`      | `1 - (1 - Cb)(1 - Cs)` |
| `overlay`     | `Cb ≤ 0.5` → `2 * Cb * Cs`; else `1 - 2(1 - Cb)(1 - Cs)` (per channel, versus **backdrop** `Cb`). |
| `soft-light`  | **W3C / SVG-style** soft-light: for `Cs ≤ 0.5`, `Cb - (1 - 2Cs)·Cb·(1 - Cb)`; else `Cb + (2Cs - 1)·(D(Cb) - Cb)` where `D(Cb)` uses the standard piecewise with `Cb < 0.25` branch and `sqrt(Cb)` otherwise. |
| `hard-light`  | Same piecewise as overlay but **vs source** `Cs`: `Cs ≤ 0.5` → `2 * Cb * Cs`; else `1 - 2(1 - Cb)(1 - Cs)`. |
| `lighten`     | `max(Cb, Cs)` |
| `darken`      | `min(Cb, Cs)` |
| `difference`  | `|Cb - Cs|` |
| `exclusion`   | `Cb + Cs - 2 * Cb * Cs` |
| `color-dodge` | `Cs ≥ 1 - ε` → `1`; else `min(1, Cb / max(1 - Cs, ε))` with small `ε`. |
| `color-burn`  | `Cs ≤ ε` → `0`; else `1 - min(1, (1 - Cb) / max(Cs, ε))`. |
| `add`         | `min(Cb + Cs, 1)` |

## Deferred / intentionally not in schema

- **`plus-lighter` / premultiplied “additive”** — Requires a defined premultiplied pipeline and possibly different RT format; **deferred** until Fuser locks PM compositing. `add` above is the clamped linear sum in the same path.

## Centralization

- Uniform indices: `fuserBlendShaderConstants.ts`
- Schema → uniform: `mapBlendModeToShaderUniform.ts`
- Shader source: `fuserCompositeBlendShader.ts`
- Runtime wiring: `MaterialLabRenderer.ts` (ping-pong RTs + fullscreen composite quad)

No blend formulas belong in recipe processors or Zustand.

## Visual validation risks

- **8-bit banding** on aggressive `color-dodge` / `color-burn`.
- **sRGB ↔ linear** edge cases near black (piecewise join).
- **Rotation / filter** on layer meshes still use Three sampling; blend only sees rasterized `layerRt`.
- Simplified **“blend then over”** vs tools that use different alpha–blend interaction may **diverge from CSS**; that is acceptable per product goal (Fuser-native, not CSS-native).
