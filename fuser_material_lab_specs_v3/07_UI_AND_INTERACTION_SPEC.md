# UI and Interaction Spec

## Purpose

This file defines the UI for the first implementation.

The UI should be plain and functional. Do not spend time polishing visual design.

## Layout

**Phase 7 (usability):** a dismissible **global error bar** under the app header surfaces `ui.lastError` from Zustand (blocked actions, validation, I/O) so users see failures without hunting the Layers panel.

Use a three-panel layout:

```txt
Left Panel          Center Canvas          Right Panel
Layers             Preview                Recipe + Parameters
```

## Left Panel: Layers

Required controls:

- Add Layer button
- layer list
- select layer
- rename layer
- delete layer
- reorder layer
- visibility toggle

Layer row should show:

- layer name
- layer type
- active recipe name if applied
- visibility state

## Add Layer Flow

Clicking Add Layer opens a simple menu:

```txt
Add Layer
- Background Color
- Upload Image
- Upload PNG Shape
- Upload SVG
- Text
- Global Composition Layer
```

## Center Panel: Canvas

Required:

- canvas preview
- neutral background outside canvas
- selected layer outline optional
- export PNG button optional in top bar

## Right Panel: Inspector

The right panel changes based on selected layer.

### Section 1: Layer Info

- name
- type
- visibility

### Section 2: Transform

- x
- y
- scaleX
- scaleY
- rotation
- opacity
- blend mode

### Section 3: Content

Depends on layer type.

Background:

- color picker

Image / PNG / SVG:

- file name
- replace asset

Text:

- text area
- font size
- weight
- color
- line height
- letter spacing

### Section 4: Recipe

If no recipe applied:

- recipe dropdown
- Apply Recipe button

If recipe applied:

- source recipe name
- current style name if saved
- Reset to Original
- Save as New Style
- Export Current Style JSON

### Section 5: Advanced Parameters

Show every parameter from the applied catalog recipe. If the layer’s persisted `applied.params` is missing newer catalog keys, controls should still render from `original.defaultParams` and patching/saving should merge those missing defaults before validation.

Do not hide parameters by layer type.

Use generated controls from parameter metadata:

- number slider + numeric input
- select dropdown
- checkbox
- color input if needed
- text input if needed

## Saved Styles Panel

Can be a section in the right panel or a simple top-level tab.

Must show:

- saved style name
- source recipe name
- apply to selected layer
- export JSON
- duplicate
- delete

## Import/Export Controls

Top bar or right panel:

- Import Style JSON
- Export Selected Style
- Export All Styles
- Export PNG

## Required UX Rules

- Applying a recipe should immediately update preview.
- Slider edits should immediately update preview.
- Saving as New Style should ask for a style name.
- Original recipes should visually indicate read-only status.
- The user should never accidentally overwrite an original recipe.
- All recipes should be available for all layer types.

## Nice-to-Have

- compare original/current toggle
- duplicate layer
- randomize parameters
- copy/paste recipe settings between layers
- undo/redo

These are not required for first implementation.
