# Product Spec

## Purpose

Fuser Material Lab is a browser-based tool for testing visual material treatments on layered compositions.

The user should be able to quickly create a canvas, add layers, apply treatment recipes, tune all parameters, and save/export tuned styles for later use.

## Target User

A designer/art director tuning brand treatment recipes before they are formalized into a more polished production tool.

The user needs power, visibility, and speed more than polish.

## MVP User Story

As a designer, I want to upload an image, add SVG or text layers, apply any visual treatment recipe to any layer, adjust every technical parameter, compare results, save a tuned version as a new style, and export the result as JSON so the recipe can be reused later.

## Layer Types

The app must support these layer types:

1. Background color
2. Raster image upload: JPG, PNG, WebP
3. PNG shape upload
4. SVG upload
5. Text
6. Global composition layer

The global composition layer represents effects applied after all other layers are composited.

## Recipe Types

Initial original recipes:

1. Soft Scan
2. Signal Grain
3. Embossed Field
4. Debossed Field
5. Pixel Drift
6. Pixel Drift Spatial Mask
7. Synthetic Bloom
8. Xerox Fade
9. Xerox Fade 2

## Required Features

### Canvas

- fixed-size canvas preset, initially 1080x1350 or 1920x1080
- visible composition preview
- neutral workspace background
- basic zoom optional, not required for first pass

### Layer Management

- add layer
- delete layer
- rename layer
- reorder layer
- toggle visibility
- select active layer
- edit basic transform properties: x, y, scale, rotation, opacity

### Recipe Application

- select any layer
- choose any recipe
- apply recipe to the layer
- expose full parameter controls
- allow multiple effects within a recipe to be edited
- support resetting a layer recipe to original defaults

### Style Saving

- Save as New Style
- never overwrite original recipes
- saved styles reference original recipe ID
- saved styles store full parameter state
- saved styles appear in a Saved Styles list

### Export/Import

- export selected style as JSON
- export all saved styles as JSON
- import style JSON
- export final canvas as PNG if feasible in MVP

## Out of Scope for First Build

- video rendering
- polished brand UI
- authentication
- cloud accounts
- real-time collaboration
- AI generation
- complex asset library management
- production template system
- mobile support
- server-side rendering

## Design Principle

This tool can look plain. It must be functionally clear, debuggable, and editable.
