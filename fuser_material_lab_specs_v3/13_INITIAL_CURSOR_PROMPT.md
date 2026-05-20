# Initial Cursor Prompt

Copy and paste this into Cursor Plan Mode after placing the spec files in the repo.

```txt
You are building Fuser Material Lab, a standalone internal web app for testing, tuning, saving, exporting, and importing visual treatment recipes on layered compositions.

Before writing code, read every markdown file in the project spec pack, starting with `00_CURSOR_START_HERE.md`.

Required reading order:

1. 00_CURSOR_START_HERE.md
2. 01_PRODUCT_SPEC.md
3. 02_LAYER_MODEL.md
4. 03_RECIPE_STYLE_MODEL.md
5. 04_ORIGINAL_TREATMENT_RECIPES.md
6. 05_EFFECT_PARAMETER_REFERENCE.md
7. 06_RENDERING_PIPELINE.md
8. 07_UI_AND_INTERACTION_SPEC.md
9. 08_STATE_STORAGE_EXPORT_IMPORT.md
10. 09_REPO_STRUCTURE.md
11. 10_LLM_READABILITY_RULES.md
12. 11_IMPLEMENTATION_PHASES.md
13. 12_ACCEPTANCE_CRITERIA.md

Do not start coding yet.

First return:

1. A concise summary of the intended app.
2. The proposed architecture.
3. The rendering strategy.
4. The state and schema strategy.
5. The phased implementation plan.
6. Any risks, ambiguities, or implementation tradeoffs.
7. The exact first implementation task.

Important requirements:

- Every recipe must be applicable to every layer type.
- Every recipe parameter must be exposed and editable.
- Original recipes are immutable.
- Edited recipes can only be saved as new styles.
- Saved styles must export as readable JSON.
- Keep recipe data separate from UI code.
- Keep the codebase easy for another LLM to inspect and modify.
```
