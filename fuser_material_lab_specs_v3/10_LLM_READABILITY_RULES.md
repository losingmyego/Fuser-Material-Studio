# LLM Readability Rules

## Purpose

This codebase must be easy for a coding agent to inspect, understand, and modify.

## Rules

### 1. No Hidden Recipe Logic in Components

Do not encode recipe parameters inside UI components.

Recipe defaults belong in recipe files.

### 2. One Effect Processor per File

Each effect should have a clearly named file.

Example:

- `grain.ts`
- `emboss.ts`
- `pixelation.ts`

### 3. Prefer Explicit Types

Define schemas/types for:

- layers
- recipes
- effects
- styles
- exports

### 4. Use Plain Names

Good:

- `applyEffectStack`
- `renderLayer`
- `saveCurrentRecipeAsNewStyle`

Bad:

- `doStuff`
- `processThing`
- `fxRunner`

### 5. Document Approximation

If an effect is a first-pass approximation, say so in the function comment.

Example:

```ts
// First-pass JPEG artifact approximation using block quantization.
// This is intentionally simple and should be replaced with a shader later.
```

### 6. Keep Data Serializable

Recipes and styles should be JSON-serializable.

Avoid storing functions in recipe objects.

### 7. Keep Original Recipes Immutable

Make original recipes readonly by convention and by code where practical.

### 8. Export JSON Must Be Human-Readable

Use pretty-printed JSON with stable field names.

### 9. Avoid Premature Abstraction

Do not create a complex plugin architecture in the first pass.

Build clean direct modules first.

### 10. Include Developer Notes

Each major folder should include a short README if the structure becomes non-obvious.

## Required Comments

Add concise comments only where they improve LLM understanding:

- rendering pipeline entry points
- effect approximations
- recipe/style immutability
- import/export behavior

Do not over-comment obvious React UI code.
