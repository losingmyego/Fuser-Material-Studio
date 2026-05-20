# Rendering Pipeline

## Purpose

This file defines how layers, recipes, and effects should render.

## Core Model

The app should render a layered composition through ordered passes.

```txt
Layer content
  → layer transform
  → layer recipe effect stack
  → composite into canvas
  → repeat for next layer
  → global composition recipe effect stack
  → preview/export
```

## Required Pipeline Behavior

1. Render each visible layer in stack order.
2. Apply the selected layer's recipe effect stack to that layer before compositing.
3. Composite the processed layer onto the canvas using opacity and blend mode.
4. After all layers are composited, apply the global composition layer effects if present.
5. Display the final output in the preview area.

## Recommended Technology

Use browser rendering for the first build.

Recommended stack:

- React / Next.js
- TypeScript
- Zustand for state
- Canvas2D for first-pass rendering
- WebGL shader pipeline for advanced effects if feasible

## Practical First Implementation

For the first working pass, Canvas2D is acceptable for:

- layer compositing
- image drawing
- text drawing
- basic contrast/saturation
- blur using canvas filter
- pixelation approximation
- noise overlay
- simple thresholding
- basic export PNG

Add WebGL when needed for:

- bloom
- high-quality blur
- displacement
- chromatic aberration
- LUT/gradient maps
- emboss/deboss lighting
- mask-based pixel drift

## Effect Stack

Each recipe is an ordered list of effects.

Each effect receives an input image buffer/canvas/texture and returns an output buffer/canvas/texture.

```ts
type EffectProcessor = (input: RenderTarget, params: EffectParams) => RenderTarget
```

## Render Targets

The implementation should abstract render targets so Canvas2D and WebGL can coexist later.

Possible interface:

```ts
interface RenderTarget {
  width: number
  height: number
  canvas?: HTMLCanvasElement
  texture?: WebGLTexture
}
```

## Masks

Masking should be treated as an effect modifier.

A masked effect should:

1. Generate a mask from luminance, alpha, shape, radial gradient, or noise.
2. Apply the effect to a copy of the layer.
3. Blend the affected copy back into the original using the mask.

This is essential for Pixel Drift Spatial Mask.

## SVG Handling

SVG can be rendered into an image/canvas texture before treatment.

Preserve original SVG source in state when possible, but treatment effects can operate on rasterized SVG output.

## Text Handling

Text can be rendered into an offscreen canvas before treatment.

This allows all recipes to apply to text like any other visual layer.

## Global Effects

Global effects operate on the flattened composition.

They should use the same recipe/effect system as layer effects.

## Performance Guidance

- Debounce slider changes if rendering becomes slow.
- Use offscreen canvas where practical.
- Cache static layer source renders.
- Re-render only when layer content, transform, recipe, or params change.
- Start simple. Optimize after visible functionality works.

## Export Rendering

Initial export can use the same canvas dimensions as preview.

Later export can support higher resolution by re-running the render pipeline at target dimensions.
