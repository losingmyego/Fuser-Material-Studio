# Effect Parameter Reference

## Purpose

This file defines common effect primitives and parameters that recipes can use.

The first implementation does not need perfect visual accuracy. It needs a clear parameter system that can evolve.

## Common Parameter Rules

Every effect should support:

- `enabled`
- `opacity`
- `blendMode` where relevant
- parameter values with min/max/step metadata

## Primitive Effects

### Contrast

Parameters:

- `contrast`: 0 to 2, default 1
- `brightness`: -1 to 1, default 0
- `blackLift`: 0 to 1
- `blackCrush`: 0 to 1
- `whiteClip`: 0 to 1
- `whiteCompression`: 0 to 1

### Saturation

Parameters:

- `saturation`: 0 to 2, default 1

### Blur

Parameters:

- `blurRadius`: 0 to 40 px
- `blurQuality`: low, medium, high

### Grain / Noise

Parameters:

- `grainAmount`: 0 to 1
- `grainScale`: 0.1 to 10
- `grainSoftAmount`: 0 to 1
- `noiseDirection`: none, horizontal, vertical, radial
- `surfaceNoise`: 0 to 1
- `smoothNoise`: 0 to 1

### Paper Texture

Parameters:

- `paperTextureOpacity`: 0 to 1
- `paperTextureBlendMode`: normal, multiply, screen, overlay, soft-light
- `textureScale`: 0.1 to 10

### Bloom / Glow

Parameters:

- `bloomAmount`: 0 to 1
- `highlightGlow`: 0 to 1
- `diffusion`: 0 to 1

### Chromatic Aberration / RGB Shift

Parameters:

- `rgbShift`: 0 to 0.1
- `chromaticAberration`: 0 to 0.1
- `shiftAngle`: 0 to 360

### Scan Lines

Parameters:

- `scanLineOpacity`: 0 to 1
- `scanLineFrequency`: 1 to 20
- `scanLineThickness`: 1 to 10 px
- `scanLineProfile`: straight, wavy, broken
- `scanLineBreakup`: 0 to 1
- `scanLineWobble`: 0 to 1
- `scanLineDrift`: 0 to 1

For `broken-scan-lines`, `scanLineProfile` resolves behavior before shader uniforms: `straight` forces breakup/wobble/drift to 0, `broken` keeps breakup only, and `wavy` keeps all three slider values.

### Gradient Map

Parameters:

- `gradientMap`: preset id or `custom`
- `gradientMapMix`: 0 to 1
- `gradientMapColor1`: low-luminance custom hex (`#RGB` or `#RRGGBB`)
- `gradientMapColor2`: high-luminance custom hex
- `gradientMapColor3`: optional mid-luminance custom hex (empty = two-stop ramp)
- `gradientMapColor1Stop`, `gradientMapColor3Stop`, `gradientMapColor2Stop`: normalized **0–1** ramp positions for custom mode (shadow → mid → highlight order); inspector shows **%**; required on merged params whenever `gradient-map` is implemented (catalog hydration fills missing keys)

### Pixelation

Parameters:

- `pixelationSize`: 1 to 80 px

### JPEG / Compression Artifacts

Parameters:

- `jpegArtifacts`: 0 to 1
- `compressionAmount`: 0 to 1
- `compressionArtifacts`: 0 to 1

### Dither

Parameters:

- `ditherAmount`: 0 to 1
- `ditherType`: ordered, bayer, noise, diffusion

### Quantization

Parameters:

- `quantizeColors`: 2 to 256

### Displacement

Parameters:

- `displacementAmount`: 0 to 1
- `displacementScale`: 0.1 to 10
- `displacementDirection`: x, y, radial, noise-field

### Pixel Sort / Tearing

Parameters:

- `pixelSortAmount`: 0 to 1
- `horizontalTear`: 0 to 1
- `edgeInstability`: 0 to 1

### Emboss

Parameters:

- `embossIntensity`: 0 to 1
- `lightAngle`: 0 to 360 degrees
- `heightMapBlur`: 0 to 20 px
- `bevelWidth`: 0 to 20 px
- `ambientShadow`: 0 to 1
- `highlightAmount`: 0 to 1
- `shadowAmount`: 0 to 1

### Deboss

Parameters:

- `debossIntensity`: 0 to 1
- `lightAngle`: 0 to 360 degrees
- `shadowSoftness`: 0 to 1
- `heightMapBlur`: 0 to 20 px
- `bevelWidth`: 0 to 20 px
- `ambientOcclusion`: 0 to 1
- `highlightCompression`: 0 to 1

### Masking

Parameters:

- `maskType`: none, luminance, alpha, radial, linear, noise, custom
- `maskTarget`: highlights, shadows, midtones, custom
- `maskThresholdLow`: 0 to 1
- `maskThresholdHigh`: 0 to 1
- `maskFeather`: 0 to 200 px
- `midtoneProtection`: 0 to 1

### Threshold

Parameters:

- `thresholdSoft`: 0 to 1
- `thresholdMix`: 0 to 1
- `thresholdFeather`: 0 to 1
- `thresholdCenter`: 0 to 1

### Xerox Tonal Map

Parameters:

- `shadowCrush`: 0 to 1
- `midtoneCrush`: 0 to 1
- `highlightPreserve`: 0 to 1
- `tonerSaturation`: 0 to 1 (`0` = greyer toner / luminance-only, `1` = full color)

### Dust / Scratches / Streaks

Parameters:

- `dustAmount`: 0 to 1
- `scratchAmount`: 0 to 1
- `streakOpacity`: 0 to 1

### Warp

Parameters:

- `warpAmount`: 0 to 1
- `warpScale`: 0.1 to 10

### Misregistration

Parameters:

- `misregistrationX`: -20 to 20 px
- `misregistrationY`: -20 to 20 px
- `misalignment`: 0 to 20 px

## Implementation Guidance

Start with approximate implementations. The purpose of the lab is parameter exploration.

Some effects may initially be implemented as simple approximations:

- JPEG artifacts can begin as block quantization.
- Pixel sort can begin as directional row displacement.
- Paper texture can begin as procedural noise.
- Emboss/deboss can begin with convolution or height-map approximation.

Prefer visible, tunable behavior over perfect fidelity.
