# Layer Model

## Purpose

This file defines the layer system for Fuser Material Lab.

The layer model must support experimentation. It must not restrict which treatments can be applied to which layer types.

## Layer Stack

The canvas is composed from an ordered stack of layers.

Layers render from bottom to top.

After all visible layers are rendered, the optional global composition layer renders post-processing effects over the flattened result.

```txt
Canvas
  Layer 1: Background Color
  Layer 2: SVG / Shape / Image / Text
  Layer 3: SVG / Shape / Image / Text
  ...
  Global Composition Effects
```

## Supported Layer Types

### Background Color Layer

A solid color layer that can also receive any treatment recipe.

Fields:

- `backgroundColor`
- transform fields may exist but can be ignored visually

### Raster Image Layer

Uploaded image asset.

Supported formats:

- JPG
- PNG
- WebP

### PNG Shape Layer

A transparent PNG used as a graphic object.

Treated as a raster layer but labeled separately for clarity.

### SVG Layer

Uploaded SVG asset.

Implementation may rasterize SVG into a texture for shader treatment, but source SVG should be preserved in state if possible.

### Text Layer

Editable text rendered into the canvas.

Fields:

- `text`
- `fontFamily`
- `fontSize`
- `fontWeight`
- `lineHeight`
- `letterSpacing`
- `fill`
- `align`

### Global Composition Layer

A virtual layer representing effects applied after all visible layers are flattened.

This lets the user apply global grain, fade, blur, pixel drift, scan effects, etc.

## Canonical Layer Schema

```ts
type LayerType =
  | 'background-color'
  | 'image'
  | 'png-shape'
  | 'svg'
  | 'text'
  | 'global'

interface Layer {
  id: string
  name: string
  type: LayerType
  visible: boolean
  locked: boolean
  order: number

  transform: {
    x: number
    y: number
    scaleX: number
    scaleY: number
    rotation: number
    opacity: number
    blendMode: BlendMode
  }

  content: LayerContent
  appliedRecipe: AppliedRecipe | null
}
```

## Applied Recipe Schema

```ts
interface AppliedRecipe {
  sourceRecipeId: string
  sourceRecipeName: string
  styleId?: string
  styleName?: string
  params: Record<string, unknown>
  effectStack: EffectInstance[]
}
```

## Important Rule

Do not enforce compatibility restrictions between recipe and layer type.

For example:

- Debossed Field can be applied to image layers.
- Xerox Fade can be applied to text layers.
- Synthetic Bloom can be applied to SVG layers.
- Pixel Drift Spatial Mask can be applied to background layers.

Some combinations may look bad. That is acceptable. This lab exists to discover what works.

## Recommended UI Behavior

When a selected layer has no recipe:

- show recipe selector
- show “Apply Recipe” action

When a selected layer has a recipe:

- show source recipe name
- show editable parameters
- show Save as New Style
- show Reset to Original
- show Export Style JSON
