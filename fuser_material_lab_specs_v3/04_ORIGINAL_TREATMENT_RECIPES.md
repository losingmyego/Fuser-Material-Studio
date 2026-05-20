# Original Treatment Recipes

## Purpose

This file defines the initial original recipes included in Fuser Material Lab.

These are starting points for experimentation. They are not final brand rules.

Each recipe must be editable in the UI, but the original values must remain immutable.

---

# 1. Soft Scan

## Intent

Warm archival scan. Slightly degraded. Quietly physical.

## Visual Behavior

- printed
- rescanned
- archival
- softened
- physically handled

## Effect Stack

1. contrast compression
2. saturation reduction
3. lifted blacks
4. soft blur
5. monochrome grain
6. paper texture
7. faint bloom
8. subtle vignette
9. tiny misregistration drift

## Default Parameters

```json
{
  "contrast": 0.88,
  "saturation": 0.15,
  "blackLift": 0.08,
  "whiteCompression": 0.06,
  "blurRadius": 1.2,
  "grainAmount": 0.18,
  "grainScale": 1.4,
  "paperTextureOpacity": 0.22,
  "paperTextureBlendMode": "multiply",
  "bloomAmount": 0.08,
  "vignetteIntensity": 0.12,
  "misregistrationX": 1,
  "misregistrationY": 0
}
```

---

# 2. Signal Grain

## Intent

Aggressive digital noise field. Techno-signal interference.

## Visual Behavior

- synthetic
- electronic
- unstable
- computational
- transmission artifact

## Effect Stack

1. contrast sharpening
2. high-frequency digital grain
3. scan lines
4. compression noise
5. RGB shift
6. edge sharpening
7. horizontal noise pattern
8. optional technical overlay

## Default Parameters

```json
{
  "contrast": 1.18,
  "grainDigitalAmount": 0.32,
  "grainScale": 2.2,
  "scanLineOpacity": 0.14,
  "scanLineFrequency": 2,
  "rgbShift": 0.004,
  "sharpen": 0.2,
  "noiseDirection": "horizontal",
  "compressionAmount": 0.12,
  "overlayOpacity": 0.1
}
```

---

# 3. Embossed Field

## Intent

Raised industrial relief surface. Material simulation.

## Visual Behavior

- tactile
- manufactured
- precision-milled
- object-like
- sculptural

## Important Use Note

Embossed Field is often most useful on SVG, shape, text, and background elements, but the lab must allow it on every layer type.

## Effect Stack

1. low-contrast tonal field
2. height-map generation
3. directional lighting
4. raised edge highlight
5. contour shadow
6. subtle surface noise
7. ambient shadowing

## Default Parameters

```json
{
  "contrast": 0.92,
  "embossIntensity": 0.42,
  "lightAngle": 135,
  "surfaceNoise": 0.08,
  "heightMapBlur": 2,
  "bevelWidth": 1.4,
  "ambientShadow": 0.12,
  "highlightAmount": 0.18,
  "shadowAmount": 0.16
}
```

---

# 4. Debossed Field

## Intent

Pressed surface. Recessed industrial material. Quiet dimensionality.

## Visual Behavior

- pressed
- engraved
- machined
- tactile
- recessed into substrate
- materially quiet

## Important Distinction

Emboss catches light as a raised form. Deboss holds shadow as a recessed form.

## Effect Stack

1. mid-low contrast tonal field
2. compressed highlights
3. reversed directional lighting
4. recessed height-map simulation
5. softened contour falloff
6. edge beveling
7. ambient occlusion
8. subtle paper texture

## Default Parameters

```json
{
  "contrast": 0.94,
  "surfaceNoise": 0.06,
  "debossIntensity": 0.38,
  "lightAngle": 315,
  "shadowSoftness": 0.22,
  "heightMapBlur": 2.4,
  "bevelWidth": 1.2,
  "ambientOcclusion": 0.14,
  "highlightCompression": 0.12,
  "paperTextureOpacity": 0.08,
  "paperTextureBlendMode": "multiply"
}
```

---

# 5. Pixel Drift

## Intent

Raster collapse. Compression decay. Image instability.

## Visual Behavior

- corrupted
- streamed
- partially decoded
- drifting between formats
- unstable at the edge of readability

## Effect Stack

1. reduced image fidelity
2. pixelation
3. JPEG-like artifacts
4. displacement warping
5. pixel sorting
6. raster tearing
7. RGB offset
8. dithering
9. color quantization

## Default Parameters

```json
{
  "pixelationSize": 6,
  "jpegArtifacts": 0.3,
  "displacementAmount": 0.12,
  "displacementScale": 1.0,
  "pixelSortAmount": 0.08,
  "horizontalTear": 0.12,
  "rgbShift": 0.01,
  "ditherAmount": 0.18,
  "quantizeColors": 12,
  "edgeInstability": 0.1
}
```

---

# 6. Pixel Drift Spatial Mask

## Intent

Localized signal corruption. Selective digital instability.

## Visual Behavior

- partially corrupted
- unstable transmission
- interrupted rendering
- dimensional leakage
- selective digital failure

## Core Idea

The image is mostly stable. Drift appears only in targeted tonal or spatial regions.

The lab must support applying this recipe to all layer types, even when some masks behave strangely.

## Effect Stack

1. balanced contrast
2. protected midtones
3. luminance or spatial mask
4. pixel stretch
5. horizontal tearing
6. RGB drift
7. raster displacement
8. localized dither
9. compression artifacts
10. feathered mask blend

## Default Parameters

```json
{
  "contrast": 1.02,
  "midtoneProtection": 0.8,
  "maskType": "luminance",
  "maskTarget": "highlights",
  "maskThresholdLow": 0.72,
  "maskThresholdHigh": 1.0,
  "maskFeather": 18,
  "pixelSortAmount": 0.12,
  "rgbShift": 0.008,
  "horizontalTear": 0.18,
  "displacementAmount": 0.1,
  "quantizeColors": 14,
  "ditherAmount": 0.1,
  "compressionArtifacts": 0.14
}
```

## Useful Variants to Test

### Highlight-only drift

- `maskTarget: highlights`
- feels like overexposed signal overload

### Shadow-only drift

- `maskTarget: shadows`
- feels like creeping hidden corruption

### Motion-directed drift

- use procedural vector field for displacement direction

### Depth-like drift

- fake foreground/background separation using mask regions

---

# 7. Synthetic Bloom

## Intent

Dream-state synthetic light. Atmospheric digital softness.

## Visual Behavior

- luminous, cinematic; cool shadow atmosphere and warm highlight bloom (not a flat magenta wash)
- synthetic color mapping stays **subordinate** to subject structure; diffusion softens without erasing detail
- emotionally diffuse
- AI-adjacent without being literal

## Effect Stack

1. low-detail soft imagery
2. blur
3. gradient map
4. spectral palette
5. highlight bloom
6. lens diffusion
7. chromatic haze
8. soft grain
9. smooth noise

## Default Parameters

Tuned defaults (v1.0.3): **`gradientMap: "custom"`** with hex anchors matching the former **`synthetic-bloom`** preset end stops (`#081438` → `#FFEDE0`), a default mid hex **`#6B7FA8`** on a **three-stop** ramp with ordered stop positions **`gradientMapColor1Stop` / `gradientMapColor3Stop` / `gradientMapColor2Stop`** (normalized 0–1, shown as % in the inspector), moderate **`gradientMapMix`**, conservative spectral tint, highlight-led bloom, lighter diffusion and procedural noise — see `data/original-recipes/synthetic-bloom.ts`.

The gradient map still supports the built-in preset dropdown values, but Synthetic Bloom now defaults to the **custom hex** path: `gradientMapColor1` is the shadow/low-luma anchor, `gradientMapColor2` is the highlight/high-luma anchor, and non-empty `gradientMapColor3` is the mid anchor; **stop sliders** place interior knots along the ramp while keeping **color 1 → color 3 → color 2** order (the resolver clamps crossing values). Clear `gradientMapColor3` for a two-stop ramp (only the color 1 and color 2 stop positions affect interior knots; the mid stop slider is hidden).

```json
{
  "bloomAmount": 0.28,
  "blurRadius": 2.5,
  "gradientMap": "custom",
  "gradientMapColor1": "#081438",
  "gradientMapColor2": "#FFEDE0",
  "gradientMapColor3": "#6B7FA8",
  "gradientMapColor1Stop": 0,
  "gradientMapColor3Stop": 0.5,
  "gradientMapColor2Stop": 1,
  "gradientMapMix": 0.42,
  "spectralMix": 0.2,
  "spectralLumaHue": 0.42,
  "spectralChroma": 0.26,
  "grainSoftAmount": 0.028,
  "chromaticAberration": 0.002,
  "highlightGlow": 0.14,
  "bloomThreshold": 0.72,
  "bloomBlurRadiusPx": 10,
  "contrast": 0.98,
  "saturation": 1.04,
  "diffusion": 0.1,
  "diffusionRadiusPx": 14,
  "smoothNoise": 0.035
}
```

---

# 8. Xerox Fade

## Intent

Photocopied degradation. Punk flyer entropy. Reproduced image residue.

## Visual Behavior

- bootleg
- reproduced
- underground
- physically copied
- archival residue

## Effect Stack

1. midtone crushing
2. soft thresholding
3. uneven contrast
4. xerox noise
5. toner speckling
6. photocopy streaks
7. overexposed whites
8. dirty blacks
9. scratches/dust
10. warped alignment

## Default Parameters

```json
{
  "thresholdSoft": 0.52,
  "paperNoiseAmount": 0.2,
  "tonerTextureAmount": 0.14,
  "contrast": 1.06,
  "whiteClip": 0.04,
  "blackCrush": 0.08,
  "misalignment": 1,
  "dustAmount": 0.09,
  "scratchAmount": 0.06,
  "streakOpacity": 0.09,
  "warpAmount": 0.04,
  "warpToMisregistrationScale": 20,
  "unevenContrast": 0.22
}
```

---

# 9. Xerox Fade 2

## Intent

Same photocopy family as Xerox Fade: **midtone crush** first, then a **tonal map** that combines adjustable thresholding with **`tonerSaturation`** (low default for grey toner). **Broken scan lines** sit with the rest of the scan texture (after toner speckling); **`scanLineProfile`** picks straight (default), wavy, or broken geometry. **Photocopy streaks** are roller-style artifacts along the page, separate from horizontal scan bands.

## Effect Stack

1. midtone crushing
2. xerox tonal map (`shadowCrush`, `midtoneCrush`, `highlightPreserve`, `thresholdMix`, `thresholdFeather`, `thresholdCenter`, `tonerSaturation`)
3. uneven contrast
4. xerox noise
5. toner speckling
6. broken scan lines (`scanLineProfile`, opacity, frequency, thickness, breakup, wobble, drift)
7. photocopy streaks
8. overexposed whites
9. dirty blacks
10. scratches/dust
11. warped alignment

## Default Parameters

```json
{
  "contrast": 1.06,
  "blackCrush": 0.08,
  "shadowCrush": 0.02,
  "midtoneCrush": 0.02,
  "highlightPreserve": 0.55,
  "thresholdMix": 0.32,
  "thresholdFeather": 0.42,
  "thresholdCenter": 0.52,
  "tonerSaturation": 0.24,
  "unevenContrast": 0.22,
  "paperNoiseAmount": 0.2,
  "tonerTextureAmount": 0.14,
  "scanLineProfile": "straight",
  "scanLineOpacity": 0.1,
  "scanLineFrequency": 3,
  "scanLineThickness": 2.5,
  "scanLineBreakup": 0.4,
  "scanLineWobble": 0,
  "scanLineDrift": 0,
  "streakOpacity": 0.06,
  "whiteClip": 0.04,
  "dustAmount": 0.09,
  "scratchAmount": 0.06,
  "misalignment": 1,
  "warpAmount": 0.04,
  "warpToMisregistrationScale": 20
}
```

The canonical frozen recipe is `data/original-recipes/xerox-fade-2.ts` (`recipe-xerox-fade-2`).

`scanLineBreakup` remains non-zero in defaults so switching `scanLineProfile` to `broken` has an immediate visible dropout value; while the profile is `straight`, `resolveScanlinesPass.ts` forces breakup, wobble, and drift to `0`, so the default rendered scan bands stay straight.
