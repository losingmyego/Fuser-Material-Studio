# Implementation Phases

## Phase 0 — Project Setup

Goal: create the app shell and core folder structure.

Tasks:

- create Next.js + TypeScript project
- add Tailwind if desired for fast layout
- create three-panel layout
- create repo folders from `09_REPO_STRUCTURE.md`
- define TypeScript schemas

Exit criteria:

- app runs locally
- empty layer panel, canvas panel, and inspector panel exist

## Phase 1 — Layer System

Goal: create, select, reorder, and edit layers.

Tasks:

- implement Zustand store
- implement layer schema
- add background color layer
- add text layer
- add image upload layer
- add SVG upload layer
- add PNG upload layer
- add global composition layer
- implement visibility, delete, rename, reorder
- implement transform controls

Exit criteria:

- user can build a simple layered composition

## Phase 2 — Basic Rendering Pipeline

Goal: render visible layers into canvas.

Tasks:

- implement `renderComposition`
- implement `renderLayer`
- render background color
- render images
- rasterize/render SVG
- render text
- composite layers in order
- support opacity and basic blend mode if feasible

Exit criteria:

- canvas preview reflects layer stack

## Phase 3 — Recipe System

Goal: apply recipes to layers and expose parameters.

Tasks:

- define original recipe files
- load recipe list into store
- apply any recipe to any selected layer
- generate advanced controls from params
- update preview on parameter changes
- reset to original defaults

Exit criteria:

- every original recipe can be applied to every layer type
- every parameter is editable

## Phase 4 — Effect Processors

Goal: implement first-pass visible versions of effects.

Priority effects:

1. contrast/saturation
2. blur
3. grain/noise
4. pixelation
5. threshold
6. RGB shift
7. scan lines
8. simple displacement
9. simple emboss/deboss
10. simple masking

Exit criteria:

- all recipes visibly alter the canvas
- effects do not need final fidelity yet

## Phase 5 — Saved Styles

Goal: allow recipe tuning and saving as new styles.

Tasks:

- Save as New Style
- saved style list
- apply saved style to selected layer
- duplicate style
- delete style
- reset to original
- persist saved styles to localStorage

Exit criteria:

- originals remain unchanged
- saved variants persist after refresh

## Phase 6 — Export / Import

Goal: export/import style JSON and export canvas PNG.

Tasks:

- export selected style JSON
- export all styles JSON
- import style JSON
- handle ID collisions
- export PNG from canvas

Exit criteria:

- tuned recipes can leave the app as JSON
- imported styles can be applied again

## Phase 7 — Refinement

Goal: improve usability without adding scope.

Tasks:

- better parameter grouping
- parameter numeric input + slider pairing
- render debouncing
- clearer errors
- compare/reset behavior
- lightweight docs in repo

Exit criteria:

- app is stable enough for recipe tuning sessions
