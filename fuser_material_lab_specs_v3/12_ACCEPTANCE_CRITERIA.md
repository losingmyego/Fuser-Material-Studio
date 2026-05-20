# Acceptance Criteria

## App-Level Criteria

The first working version is acceptable when:

- User can create a canvas composition.
- User can add all required layer types.
- User can apply any original recipe to any layer type.
- User can edit every exposed recipe parameter.
- User can save edited parameters as a new style.
- User cannot overwrite an original recipe.
- User can export saved styles as JSON.
- User can import saved style JSON.
- User can export a flattened PNG of the canvas.

## Layer Criteria

- Layers render in visible stack order.
- Visibility toggle works.
- Reordering changes render order.
- Selected layer shows inspector controls.
- Text layers render editable text.
- SVG layers render visibly.
- Image/PNG layers render uploaded assets.
- Global composition layer affects flattened output.

## Recipe Criteria

- All nine original recipes exist.
- All original recipes have stable IDs.
- All recipe parameters are editable.
- Reset to Original restores defaults.
- Applying recipe to a weird layer type is allowed.

## Style Criteria

- Save as New Style creates a separate style object.
- Saved style references source recipe ID.
- Saved style can be reapplied.
- Saved style can be exported.
- Original recipe remains unchanged after edits.

## Rendering Criteria

- Every recipe produces a visible change.
- Rendering does not need final brand fidelity in v1.
- Effects should be modular enough to improve later.
- Preview updates after parameter changes.

## LLM-Readability Criteria

- Cursor or another coding agent can identify where recipes live.
- Cursor or another coding agent can identify where effect processors live.
- Cursor or another coding agent can identify the state schema.
- No important recipe data is buried in UI components.
