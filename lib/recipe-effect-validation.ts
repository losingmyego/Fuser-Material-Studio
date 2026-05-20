import type { JsonValue } from "@/schemas/json";
import type { AppliedRecipe } from "@/schemas/layer";
import type { SavedStyle } from "@/schemas/style";
import type { EffectDefinition, EffectInstance, OriginalRecipe } from "@/schemas/recipe";

import { mergeMissingRecipeParamsFromOriginal } from "@/lib/recipe-clone";
import {
  getImplementedStrictNumericKeys,
  getImplementedStrictStringRules,
} from "@/rendering/effects/requiredRecipeEffectParams";
import { isRecipeEffectTypeRecognized } from "@/rendering/effects/resolveRecipeEffectPass";

export type RecipeValidationIssueKind =
  | "missing_required_numeric"
  | "non_finite_numeric"
  | "invalid_string_option"
  | "stack_catalog_type_mismatch"
  | "unimplemented_effect_type";

export type RecipeValidationSeverity = "error" | "warning";

export interface RecipeValidationIssue {
  severity: RecipeValidationSeverity;
  kind: RecipeValidationIssueKind;
  recipeId: string;
  recipeName: string;
  effectIndex: number;
  effectInstanceId: string;
  effectType: string;
  effectLabel: string;
  /** Param key when the issue is param-scoped. */
  paramKey?: string;
  message: string;
  /** True when the GL stack will not run a pass for this step (for this reason or overall resolution). */
  processorWillNoOp: boolean;
}

export interface RecipeValidationResult {
  /**
   * `true` when no issue has `severity: "error"`. Warnings (e.g. unimplemented effect types) may still be present.
   * **Persistence / export** must use {@link recipeIssuesBlockPersistence} instead of `ok` alone.
   */
  ok: boolean;
  issues: RecipeValidationIssue[];
}

/**
 * **Save/export gate:** blocks when an authoring error exists or any reported issue implies an enabled step
 * would **no-op** in the renderer (strict missing params, unimplemented types, etc.). Not `NODE_ENV`-gated.
 */
export function recipeIssuesBlockPersistence(issues: RecipeValidationIssue[]): boolean {
  return issues.some((i) => i.severity === "error" || i.processorWillNoOp);
}

/** Shared shape for layer applied recipes and saved styles. */
export type RecipeParamsStackInput = {
  sourceRecipeId: string;
  sourceRecipeName: string;
  params: Record<string, JsonValue>;
  effectStack: EffectInstance[];
};

function mergeStepParams(
  topLevel: Record<string, JsonValue>,
  fx: EffectInstance,
): Record<string, JsonValue> {
  return { ...topLevel, ...fx.params };
}

function issue(
  partial: Omit<RecipeValidationIssue, "recipeId" | "recipeName"> & {
    recipeId?: string;
    recipeName?: string;
  },
  defaults: { recipeId: string; recipeName: string },
): RecipeValidationIssue {
  return {
    recipeId: partial.recipeId ?? defaults.recipeId,
    recipeName: partial.recipeName ?? defaults.recipeName,
    severity: partial.severity,
    effectIndex: partial.effectIndex,
    effectInstanceId: partial.effectInstanceId,
    effectType: partial.effectType,
    effectLabel: partial.effectLabel,
    paramKey: partial.paramKey,
    kind: partial.kind,
    message: partial.message,
    processorWillNoOp: partial.processorWillNoOp,
  };
}

function validateImplementedStrictNumericKeys(
  effectType: string,
  merged: Record<string, JsonValue>,
  ctx: {
    recipeId: string;
    recipeName: string;
    effectIndex: number;
    fx: EffectInstance;
  },
): RecipeValidationIssue[] {
  const keys = getImplementedStrictNumericKeys(effectType);
  if (!keys?.length) return [];
  const out: RecipeValidationIssue[] = [];
  const defaults = { recipeId: ctx.recipeId, recipeName: ctx.recipeName };
  const stepFields = {
    effectIndex: ctx.effectIndex,
    effectInstanceId: ctx.fx.id,
    effectType: ctx.fx.type,
    effectLabel: ctx.fx.label,
  };
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(merged, key)) {
      out.push(
        issue(
          {
            ...stepFields,
            severity: "error",
            kind: "missing_required_numeric",
            paramKey: key,
            message: `Missing required param "${key}" for effect "${effectType}". Implemented processors require this key on merged params; the pass will no-op.`,
            processorWillNoOp: true,
          },
          defaults,
        ),
      );
      continue;
    }
    const v = merged[key];
    if (typeof v !== "number" || !Number.isFinite(v)) {
      out.push(
        issue(
          {
            ...stepFields,
            severity: "error",
            kind: "non_finite_numeric",
            paramKey: key,
            message: `Param "${key}" must be a finite number for "${effectType}".`,
            processorWillNoOp: true,
          },
          defaults,
        ),
      );
    }
  }
  return out;
}

function validateImplementedStrictStringKeys(
  effectType: string,
  merged: Record<string, JsonValue>,
  ctx: {
    recipeId: string;
    recipeName: string;
    effectIndex: number;
    fx: EffectInstance;
  },
): RecipeValidationIssue[] {
  const rules = getImplementedStrictStringRules(effectType);
  if (!rules?.length) return [];
  const out: RecipeValidationIssue[] = [];
  const defaults = { recipeId: ctx.recipeId, recipeName: ctx.recipeName };
  const stepFields = {
    effectIndex: ctx.effectIndex,
    effectInstanceId: ctx.fx.id,
    effectType: ctx.fx.type,
    effectLabel: ctx.fx.label,
  };
  for (const { key, allowed } of rules) {
    if (!Object.prototype.hasOwnProperty.call(merged, key)) {
      out.push(
        issue(
          {
            ...stepFields,
            severity: "error",
            kind: "invalid_string_option",
            paramKey: key,
            message: `Missing required string param "${key}" for "${effectType}" (allowed: ${allowed.join(", ")}).`,
            processorWillNoOp: true,
          },
          defaults,
        ),
      );
      continue;
    }
    const v = merged[key];
    if (typeof v !== "string" || !allowed.includes(v as (typeof allowed)[number])) {
      out.push(
        issue(
          {
            ...stepFields,
            severity: "error",
            kind: "invalid_string_option",
            paramKey: key,
            message: `Param "${key}" must be one of: ${allowed.join(", ")} for "${effectType}".`,
            processorWillNoOp: true,
          },
          defaults,
        ),
      );
    }
  }
  return out;
}

function validateParamBagWithCatalogMeta(
  merged: Record<string, JsonValue>,
  def: EffectDefinition | undefined,
  ctx: {
    recipeId: string;
    recipeName: string;
    effectIndex: number;
    fx: EffectInstance;
  },
): RecipeValidationIssue[] {
  if (!def) return [];
  const out: RecipeValidationIssue[] = [];
  const defaults = { recipeId: ctx.recipeId, recipeName: ctx.recipeName };
  const stepFields = {
    effectIndex: ctx.effectIndex,
    effectInstanceId: ctx.fx.id,
    effectType: ctx.fx.type,
    effectLabel: ctx.fx.label,
  };
  for (const key of Object.keys(ctx.fx.params)) {
    const meta = def.params[key];
    const raw = merged[key];
    if (!meta) continue;

    if (typeof meta.value === "number") {
      if (typeof raw !== "number" || !Number.isFinite(raw)) {
        out.push(
          issue(
            {
              ...stepFields,
              severity: "error",
              kind: "non_finite_numeric",
              paramKey: key,
              message: `Param "${key}" must be a finite number (per catalog metadata).`,
              processorWillNoOp: false,
            },
            defaults,
          ),
        );
      }
    }

    if (meta.options?.length && typeof raw === "string") {
      if (!meta.options.includes(raw)) {
        out.push(
          issue(
            {
              ...stepFields,
              severity: "error",
              kind: "invalid_string_option",
              paramKey: key,
              message: `Param "${key}" value "${raw}" is not one of: ${meta.options.join(", ")}.`,
              processorWillNoOp: false,
            },
            defaults,
          ),
        );
      }
    }
  }
  return out;
}

function validateEnabledStep(
  recipe: RecipeParamsStackInput,
  fx: EffectInstance,
  effectIndex: number,
  original: OriginalRecipe | null | undefined,
  defFromCatalog: EffectDefinition | undefined,
  catalogTypeMismatch: boolean,
): RecipeValidationIssue[] {
  const issues: RecipeValidationIssue[] = [];
  const ctxDefaults = {
    recipeId: recipe.sourceRecipeId,
    recipeName: recipe.sourceRecipeName,
  };
  const ctx = { ...ctxDefaults, effectIndex, fx };

  if (catalogTypeMismatch && original) {
    issues.push(
      issue(
        {
          effectIndex,
          effectInstanceId: fx.id,
          effectType: fx.type,
          effectLabel: fx.label,
          severity: "error",
          kind: "stack_catalog_type_mismatch",
          message: `Effect at index ${effectIndex} has type "${fx.type}" but the original recipe "${original.name}" defines a different type at that stack position. Validation metadata may be wrong.`,
          processorWillNoOp: false,
        },
        ctxDefaults,
      ),
    );
  }

  const merged = mergeStepParams(recipe.params, fx);

  issues.push(...validateImplementedStrictNumericKeys(fx.type, merged, ctx));
  issues.push(...validateImplementedStrictStringKeys(fx.type, merged, ctx));

  const def = defFromCatalog;
  issues.push(...validateParamBagWithCatalogMeta(merged, def, ctx));

  if (!isRecipeEffectTypeRecognized(fx.type)) {
    issues.push(
      issue(
        {
          effectIndex,
          effectInstanceId: fx.id,
          effectType: fx.type,
          effectLabel: fx.label,
          severity: "warning",
          kind: "unimplemented_effect_type",
          message: `Effect type "${fx.type}" is not implemented in the renderer yet. Enabled step will not draw.`,
          processorWillNoOp: true,
        },
        ctxDefaults,
      ),
    );
  }

  return issues;
}

function catalogDefAtIndex(
  original: OriginalRecipe | null | undefined,
  index: number,
): EffectDefinition | undefined {
  return original?.effectStack[index];
}

/** Build merged params for one catalog step (same as applied clone + runner). */
export function mergedParamsForOriginalStep(
  recipe: OriginalRecipe,
  def: EffectDefinition,
): Record<string, JsonValue> {
  const stepParams = Object.fromEntries(
    Object.entries(def.params).map(([key, meta]) => [
      key,
      (recipe.defaultParams[key] ?? meta.value) as JsonValue,
    ]),
  );
  return { ...recipe.defaultParams, ...stepParams };
}

/**
 * Validate an applied recipe or saved-style payload. Pass the source {@link OriginalRecipe}
 * when available so step metadata (options, numeric hints) and stack alignment are checked.
 */
export function validateRecipeParamsStack(
  recipe: RecipeParamsStackInput,
  original: OriginalRecipe | null,
): RecipeValidationResult {
  const issues: RecipeValidationIssue[] = [];

  recipe.effectStack.forEach((fx, effectIndex) => {
    if (!fx.enabled) return;
    const catalogDef = catalogDefAtIndex(original, effectIndex);
    const catalogMismatch =
      !!catalogDef && catalogDef.type !== fx.type;
    const defForMeta =
      catalogMismatch ? undefined : catalogDef;
    issues.push(
      ...validateEnabledStep(
        recipe,
        fx,
        effectIndex,
        original ?? null,
        defForMeta,
        catalogMismatch,
      ),
    );
  });

  return { ok: !issues.some((i) => i.severity === "error"), issues };
}

export function validateAppliedRecipe(
  applied: AppliedRecipe,
  original: OriginalRecipe | null,
): RecipeValidationResult {
  const params =
    original && original.id === applied.sourceRecipeId
      ? mergeMissingRecipeParamsFromOriginal(applied.params, original)
      : applied.params;
  return validateRecipeParamsStack(
    {
      sourceRecipeId: applied.sourceRecipeId,
      sourceRecipeName: applied.sourceRecipeName,
      params,
      effectStack: applied.effectStack,
    },
    original,
  );
}

export function validateOriginalRecipe(recipe: OriginalRecipe): RecipeValidationResult {
  const issues: RecipeValidationIssue[] = [];
  const pseudo: RecipeParamsStackInput = {
    sourceRecipeId: recipe.id,
    sourceRecipeName: recipe.name,
    params: { ...recipe.defaultParams },
    effectStack: recipe.effectStack.map((def) => ({
      id: def.id,
      type: def.type,
      label: def.label,
      enabled: def.enabled,
      params: Object.fromEntries(
        Object.entries(def.params).map(([key, meta]) => [
          key,
          (recipe.defaultParams[key] ?? meta.value) as JsonValue,
        ]),
      ),
    })),
  };

  pseudo.effectStack.forEach((fx, effectIndex) => {
    if (!fx.enabled) return;
    const catalogDef = recipe.effectStack[effectIndex];
    const mismatch = catalogDef && catalogDef.type !== fx.type;
    issues.push(
      ...validateEnabledStep(
        pseudo,
        fx,
        effectIndex,
        recipe,
        mismatch ? undefined : catalogDef,
        !!mismatch,
      ),
    );
  });

  return { ok: !issues.some((i) => i.severity === "error"), issues };
}

/**
 * Validates stack/params with **no catalog original** (`original: null` everywhere).
 * **Do not** use this for Apply/Duplicate/list row gating — use `evaluateSavedStyleGate`
 * in `lib/saved-style-gate.ts`, which applies `recipeIssuesBlockPersistence` with the
 * correct original (or explicit standalone policy).
 */
export function validateSavedStyle(style: SavedStyle): RecipeValidationResult {
  return validateRecipeParamsStack(
    {
      sourceRecipeId: style.sourceRecipeId,
      sourceRecipeName: style.sourceRecipeName,
      params: style.params,
      effectStack: style.effectStack,
    },
    null,
  );
}

/**
 * Validate all catalog originals. Use at dev startup, in CI, or from a test harness.
 */
export function validateOriginalRecipesCatalog(
  recipes: readonly OriginalRecipe[],
): RecipeValidationResult {
  const issues: RecipeValidationIssue[] = [];
  for (const r of recipes) {
    const v = validateOriginalRecipe(r);
    issues.push(...v.issues);
  }
  return { ok: !issues.some((i) => i.severity === "error"), issues };
}

/**
 * **Development only:** fail fast on catalog **authoring** errors (`severity: "error"`). Does **not** apply
 * persistence/no-op policy — originals may list enabled steps that warn (e.g. not-yet-implemented types) but still boot the app.
 */
export function assertOriginalRecipesCatalogValid(
  recipes: readonly OriginalRecipe[],
): void {
  const r = validateOriginalRecipesCatalog(recipes);
  if (r.ok) return;
  const lines = r.issues.map(
    (i) =>
      `  [${i.recipeName}] ${i.effectLabel} (${i.effectType}) @${i.effectIndex}: ${i.message}`,
  );
  throw new Error(
    `Original recipe catalog failed validation:\n${lines.join("\n")}`,
  );
}

/**
 * **Runtime persistence gate** (save/export, all environments): fails on `severity: "error"` **or** any issue
 * with `processorWillNoOp` (enabled effects that would not draw). Not limited to `NODE_ENV` — same checks in
 * production as in development.
 *
 * **Contrast:** {@link assertOriginalRecipesCatalogValid} runs only in development to protect **catalog data**
 * authoring; it uses `ok` (errors only) so catalog recipes can include steps that only produce warnings without blocking dev boot.
 */
export function assertRecipeValidForPersistence(
  recipe: RecipeParamsStackInput,
  original: OriginalRecipe | null,
): void {
  const v = validateRecipeParamsStack(recipe, original);
  if (!recipeIssuesBlockPersistence(v.issues)) return;
  const lines = v.issues
    .filter((i) => i.severity === "error" || i.processorWillNoOp)
    .map((i) => `  — [${i.effectType}] ${i.message}`)
    .join("\n");
  throw new Error(`Recipe is not valid for save/export (no-op or error):\n${lines}`);
}
