# Recipe and Style Model

## Purpose

This file defines the difference between original recipes and saved styles.

## Definitions

### Original Recipe

An original recipe is a predefined treatment recipe included with the app.

Original recipes are immutable and must never be overwritten by user edits.

### Saved Style

A saved style is a user-created variant derived from an original recipe or another saved style.

Saved styles store edited parameters and must preserve their source recipe lineage.

## Key Rule

Editing a recipe does not mutate the original recipe.

When the user wants to keep changes, the app must create a new saved style.

## Original Recipe Schema

```ts
interface OriginalRecipe {
  id: string
  name: string
  version: string
  description: string
  emotionalTone: string
  recommendedUse: string[]
  immutable: true
  effectStack: EffectDefinition[]
  defaultParams: Record<string, unknown>
}
```

## Saved Style Schema

```ts
interface SavedStyle {
  id: string
  name: string
  version: string
  sourceRecipeId: string
  sourceRecipeName: string
  createdAt: string
  updatedAt: string
  immutable: false
  notes?: string
  effectStack: EffectInstance[]
  params: Record<string, unknown>
}
```

## Effect Definition Schema

```ts
interface EffectDefinition {
  id: string
  type: EffectType
  label: string
  enabled: boolean
  params: Record<string, EffectParam>
}
```

## Effect Parameter Schema

```ts
interface EffectParam {
  value: number | string | boolean
  min?: number
  max?: number
  step?: number
  options?: string[]
  unit?: string
  description?: string
}
```

## Required Actions

### Save as New Style

Creates a new saved style from the current edited parameter state.

Required fields:

- style name
- unique ID
- source recipe ID
- source recipe name
- current effect stack
- current parameter values
- timestamp

### Reset to Original

Restores currently applied recipe parameters to the original recipe defaults.

Does not delete saved styles.

### Duplicate Style

Creates a new saved style from an existing saved style.

The duplicate should preserve the original source recipe ID and optionally track `derivedFromStyleId`.

### Export Style JSON

Exports the selected style or current unsaved variant as a JSON document.

## Example Saved Style JSON

```json
{
  "id": "style_pixel_drift_highlight_breach_v01",
  "name": "Pixel Drift / Highlight Breach v01",
  "version": "0.1.0",
  "sourceRecipeId": "pixel-drift-spatial-mask",
  "sourceRecipeName": "Pixel Drift Spatial Mask",
  "createdAt": "2026-05-10T00:00:00.000Z",
  "updatedAt": "2026-05-10T00:00:00.000Z",
  "immutable": false,
  "notes": "Highlight-only drift tuned for high-contrast photographic material.",
  "effectStack": [],
  "params": {
    "maskType": "luminance",
    "maskTarget": "highlights",
    "maskFeather": 18,
    "pixelSort": 0.12,
    "rgbShift": 0.008
  }
}
```

## Storage Strategy

Original recipes should live as static JSON or TypeScript data files.

Saved styles can initially live in browser localStorage, with JSON export/import as the durable handoff format.

## Implementation Note

Use stable, readable IDs. Do not generate opaque IDs for original recipes.

Good:

- `soft-scan`
- `pixel-drift-spatial-mask`
- `debossed-field`

Bad:

- `recipe_123`
- `abcde`
