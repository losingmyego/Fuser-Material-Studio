import {
  recipeIssuesBlockPersistence,
  validateRecipeParamsStack,
  type RecipeParamsStackInput,
} from "@/lib/recipe-effect-validation";
import type { OriginalRecipe } from "@/schemas/recipe";
import type { SavedStyle, SavedStyleCatalogAlignment } from "@/schemas/style";

function savedStyleToStackInput(style: SavedStyle): RecipeParamsStackInput {
  return {
    sourceRecipeId: style.sourceRecipeId,
    sourceRecipeName: style.sourceRecipeName,
    params: style.params,
    effectStack: style.effectStack,
  };
}

export type SavedStyleGateRowStatus =
  | "blocked_catalog_missing"
  | "blocked_invalid_stack"
  | "ok_catalog"
  | "ok_standalone";

export type SavedStyleGateResult = {
  rowStatus: SavedStyleGateRowStatus;
  /** Same blocking logic as apply / duplicate (persistable stack). */
  canApply: boolean;
  canDuplicate: boolean;
  persistenceWouldBlock: boolean;
  alignment: SavedStyleCatalogAlignment;
  catalogOriginalResolved: boolean;
  summaryLines: string[];
};

/**
 * Canonical save/apply/duplicate visibility + action gate for a stored SavedStyle:
 * `validateRecipeParamsStack` + `recipeIssuesBlockPersistence` (same contract as
 * `assertRecipeValidForPersistence`), plus explicit catalog vs standalone policy.
 */
export function evaluateSavedStyleGate(
  style: SavedStyle,
  originals: readonly OriginalRecipe[],
): SavedStyleGateResult {
  const alignment: SavedStyleCatalogAlignment =
    style.catalogAlignment === "standalone" ? "standalone" : "catalog";
  const original =
    originals.find((r) => r.id === style.sourceRecipeId) ?? null;
  const catalogOriginalResolved = original != null;

  const stackInput = savedStyleToStackInput(style);

  if (alignment === "catalog" && !catalogOriginalResolved) {
    return {
      rowStatus: "blocked_catalog_missing",
      canApply: false,
      canDuplicate: false,
      persistenceWouldBlock: true,
      alignment,
      catalogOriginalResolved: false,
      summaryLines: [
        "Catalog-aligned style: sourceRecipeId is not in the current catalog. Apply and duplicate are blocked. To waive catalog alignment, the row must be explicitly marked standalone (e.g. future JSON import).",
      ],
    };
  }

  const validationOriginal: OriginalRecipe | null =
    alignment === "standalone" ? null : original;
  const validation = validateRecipeParamsStack(stackInput, validationOriginal);
  const persistenceWouldBlock = recipeIssuesBlockPersistence(validation.issues);

  if (persistenceWouldBlock) {
    const lines = validation.issues
      .filter((i) => i.severity === "error" || i.processorWillNoOp)
      .slice(0, 6)
      .map((i) => `[${i.effectType}] ${i.message}`);
    return {
      rowStatus: "blocked_invalid_stack",
      canApply: false,
      canDuplicate: false,
      persistenceWouldBlock: true,
      alignment,
      catalogOriginalResolved,
      summaryLines:
        lines.length > 0
          ? lines
          : [
              "Stack fails the persistence gate (errors or enabled steps that would no-op).",
            ],
    };
  }

  return {
    rowStatus: alignment === "standalone" ? "ok_standalone" : "ok_catalog",
    canApply: true,
    canDuplicate: true,
    persistenceWouldBlock: false,
    alignment,
    catalogOriginalResolved,
    summaryLines: [],
  };
}
