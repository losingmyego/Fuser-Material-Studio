# Fuser Material Lab — Cursor Start Here

## Project Definition

Fuser Material Lab is a standalone internal web application for testing, tuning, saving, and exporting visual treatment recipes.

The app lets a user create a simple layered composition, apply any treatment recipe to any layer, expose and edit every recipe parameter, save tuned variants as new styles, and export those styles as JSON.

This is not a production design tool, not a Photoshop clone, and not a polished client-facing app. It is a functional material-testing environment for converting visual art direction into reusable technical recipes.

## Primary Goal

Build a minimal but extensible visual treatment sandbox where a designer can:

1. Add visual layers.
2. Apply treatment recipes to layers.
3. Edit all advanced parameters.
4. Preview the result live.
5. Save edited settings as new immutable style variants.
6. Export/import style JSON.
7. Preserve original recipes without ever overwriting them.

## Core Product Principle

The app is for recipe discovery, so it must allow experimentation without guardrails.

Every recipe must be applicable to every layer type:

- background color layer
- raster image layer
- PNG shape layer
- SVG layer
- text layer
- global composition layer

Every recipe must expose all editable parameters.

The app should not restrict treatments by recommended use. Recommendations may exist in documentation, but not as UI enforcement.

## Required Reading Order for Cursor

Before planning or writing code, read the full spec pack in this order:

1. `01_PRODUCT_SPEC.md`
2. `02_LAYER_MODEL.md`
3. `03_RECIPE_STYLE_MODEL.md`
4. `04_ORIGINAL_TREATMENT_RECIPES.md`
5. `05_EFFECT_PARAMETER_REFERENCE.md`
6. `06_RENDERING_PIPELINE.md`
7. `07_UI_AND_INTERACTION_SPEC.md`
8. `08_STATE_STORAGE_EXPORT_IMPORT.md`
9. `09_REPO_STRUCTURE.md`
10. `10_LLM_READABILITY_RULES.md`
11. `11_IMPLEMENTATION_PHASES.md`
12. `12_ACCEPTANCE_CRITERIA.md`
13. `13_INITIAL_CURSOR_PROMPT.md`

Do not implement until all files are read and summarized.

## Required First Cursor Response

When asked to begin, Cursor must first return:

1. A concise summary of the app.
2. A proposed technical architecture.
3. A rendering strategy.
4. A state/schema strategy.
5. A phased build plan.
6. Any risks or ambiguities.
7. The exact first implementation task.

Cursor must not start coding before this planning response is approved.

## Non-Negotiable Requirements

- Original recipes are immutable.
- Edited recipes are saved only as new styles.
- A saved style must keep a reference to its source recipe.
- Style JSON must be human-readable and LLM-readable.
- Recipes must be data-driven, not hardcoded into UI components.
- Effects must be composable as ordered stacks.
- Any recipe must be applicable to any layer type.
- Every parameter must be editable in the UI.
- Export/import must preserve recipe identity, source recipe identity, layer scope, and parameter values.
- The codebase must prioritize clarity over cleverness.

## Suggested App Name

Use `Fuser Material Lab` throughout code, docs, and UI.

Avoid naming this app as the final client product. This app is the technical recipe lab.
