import type { JsonValue } from "@/schemas/json";
import type { EffectInstance } from "@/schemas/recipe";

/**
 * How strict validation is against the **catalog** original.
 * - **catalog** (default): `sourceRecipeId` **must** resolve; save/apply/duplicate use full alignment + strict keys.
 * - **standalone**: JSON import or explicit hand-off when the catalog original is absent;
 *   validation uses `original: null` (no step alignment to catalog defs). **Never** infer silently — only explicit
 *   `catalogAlignment: "standalone"` on the stored row enables apply without a resolved catalog recipe.
 */
export type SavedStyleCatalogAlignment = "catalog" | "standalone";

/**
 * User-saved recipe variant (Phase 5). Mutable; distinct from frozen {@link OriginalRecipe}.
 *
 * - **Lineage:** `sourceRecipeId` / `sourceRecipeName` reference the catalog original; never overwrites it.
 * - **Persistence:** JSON-serializable only; stored inside a versioned envelope (see `lib/saved-styles-storage.ts`).
 * - **Interchange (Phase 6):** Readable JSON files use `savedStylesExportSchemaVersion: "1.0.0"` in `lib/saved-styles-json-io.ts` — not the same number as the localStorage envelope `schemaVersion`.
 * - **Validation:** `catalogAlignment` + `lib/saved-style-gate.ts` / `assertRecipeValidForPersistence` —
 *   catalog rows require a resolved original; standalone rows waive catalog alignment only when explicitly marked.
 * - **Applied clone:** `savedStyleToApplied` produces a fresh `AppliedRecipe` for the layer; editing the layer does not mutate the stored style snapshot.
 */
export interface SavedStyle {
  id: string;
  name: string;
  version: string;
  sourceRecipeId: string;
  sourceRecipeName: string;
  createdAt: string;
  updatedAt: string;
  immutable: false;
  notes?: string;
  effectStack: EffectInstance[];
  params: Record<string, JsonValue>;
  /** Optional lineage when duplicated from another saved style. */
  derivedFromStyleId?: string;
  /**
   * Omit or `"catalog"` = strict catalog path. `"standalone"` = explicit waiver (imported JSON, etc.); apply allowed
   * without resolved catalog original, with weaker stack alignment (see docs).
   */
  catalogAlignment?: SavedStyleCatalogAlignment;
}
