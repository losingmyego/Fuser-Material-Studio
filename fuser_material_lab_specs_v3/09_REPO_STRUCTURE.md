# Repository Structure

## Purpose

This file defines an LLM-readable repository structure.

Prioritize explicit names and separation between product logic, rendering logic, recipe data, and UI.

## Recommended Structure

```txt
fuser-material-lab/
  app/
    page.tsx
    layout.tsx

  components/
    canvas/
      CanvasPreview.tsx
      RenderCanvas.tsx
    layers/
      LayerPanel.tsx
      LayerRow.tsx
      AddLayerMenu.tsx
    inspector/
      InspectorPanel.tsx
      TransformControls.tsx
      ContentControls.tsx
      RecipeControls.tsx
      AdvancedParameterControls.tsx
      SavedStylesPanel.tsx
    ui/
      Button.tsx
      Input.tsx
      Select.tsx
      Slider.tsx

  lib/
    ids.ts
    file-download.ts
    file-upload.ts
    blend-modes.ts

  state/
    useMaterialLabStore.ts
    initialState.ts

  data/
    original-recipes/
      soft-scan.ts
      signal-grain.ts
      embossed-field.ts
      debossed-field.ts
      pixel-drift.ts
      pixel-drift-spatial-mask.ts
      synthetic-bloom.ts
      xerox-fade.ts
      xerox-fade-2.ts
      index.ts

  rendering/
    pipeline/
      renderComposition.ts
      renderLayer.ts
      applyEffectStack.ts
      createRenderTarget.ts
    effects/
      contrast.ts
      saturation.ts
      blur.ts
      grain.ts
      paperTexture.ts
      bloom.ts
      rgbShift.ts
      scanLines.ts
      pixelation.ts
      compression.ts
      dither.ts
      quantization.ts
      displacement.ts
      pixelSort.ts
      emboss.ts
      deboss.ts
      masking.ts
      threshold.ts
      dustScratches.ts
      warp.ts
      misregistration.ts
    sources/
      renderImageSource.ts
      renderSvgSource.ts
      renderTextSource.ts
      renderBackgroundSource.ts

  schemas/
    layer.ts
    recipe.ts
    style.ts
    effect.ts
    export.ts

  docs/
    00_CURSOR_START_HERE.md
    ...spec files...
```

## Naming Rules

- Use clear filenames.
- Avoid abbreviations.
- Match recipe IDs to filenames.
- Match effect type names to effect processor filenames.
- Keep recipe data out of React components.
- Keep rendering processors out of UI components.

## Source of Truth

- Original recipe definitions live in `data/original-recipes`.
- Saved styles live in app state/localStorage/exported JSON.
- Effect processors live in `rendering/effects`.
- TypeScript schemas live in `schemas`.

## Implementation Priority

If using Next.js App Router, keep `app/page.tsx` thin.

It should compose panels and providers, not contain the rendering or recipe logic.
