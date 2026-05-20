import { newId } from "@/lib/ids";
import type { AppliedRecipe } from "@/schemas/layer";
import type { JsonValue } from "@/schemas/json";
import type { SavedStyle, SavedStyleCatalogAlignment } from "@/schemas/style";

/** User-visible default when the save dialog leaves the name empty. */
export function defaultSavedStyleName(applied: AppliedRecipe): string {
  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  return `${applied.sourceRecipeName} · ${stamp}`;
}

function cloneParams(source: Record<string, JsonValue>): Record<string, JsonValue> {
  return structuredClone(source) as Record<string, JsonValue>;
}

/**
 * Builds a new {@link SavedStyle} snapshot from the layer’s current applied recipe.
 * Caller must run {@link assertRecipeValidForPersistence} first.
 */
export function savedStyleFromAppliedRecipe(
  applied: AppliedRecipe,
  displayName: string,
  opts?: { derivedFromStyleId?: string },
): SavedStyle {
  const now = new Date().toISOString();
  const trimmed = displayName.trim();
  return {
    id: newId("style"),
    name: trimmed || defaultSavedStyleName(applied),
    /** User style snapshot version (not the catalog original’s version string). */
    version: "1.0.0",
    sourceRecipeId: applied.sourceRecipeId,
    sourceRecipeName: applied.sourceRecipeName,
    createdAt: now,
    updatedAt: now,
    immutable: false,
    effectStack: structuredClone(applied.effectStack),
    params: cloneParams(applied.params),
    derivedFromStyleId: opts?.derivedFromStyleId,
    catalogAlignment: "catalog",
  };
}

export function savedStyleDuplicate(source: SavedStyle): SavedStyle {
  const now = new Date().toISOString();
  return {
    ...structuredClone(source),
    id: newId("style"),
    name: `${source.name} (copy)`,
    createdAt: now,
    updatedAt: now,
    derivedFromStyleId: source.id,
  };
}

/** Best-effort guard for JSON rehydrated from localStorage (drops garbage entries). */
export function isValidSavedStyleShape(x: unknown): x is SavedStyle {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (typeof o.id !== "string" || !o.id) return false;
  if (typeof o.name !== "string") return false;
  if (typeof o.version !== "string") return false;
  if (typeof o.sourceRecipeId !== "string") return false;
  if (typeof o.sourceRecipeName !== "string") return false;
  if (typeof o.createdAt !== "string") return false;
  if (typeof o.updatedAt !== "string") return false;
  if (o.immutable !== false) return false;
  if (!Array.isArray(o.effectStack)) return false;
  if (!o.params || typeof o.params !== "object") return false;
  const ca = o.catalogAlignment;
  if (ca !== undefined && ca !== "catalog" && ca !== "standalone") {
    return false;
  }
  return true;
}

/** Post-filter normalization (hydration / migration). */
export function normalizeSavedStyleAfterHydrate(style: SavedStyle): SavedStyle {
  const a = style.catalogAlignment;
  const catalogAlignment: SavedStyleCatalogAlignment =
    a === "standalone" ? "standalone" : "catalog";
  return { ...style, catalogAlignment };
}

export function sanitizePersistedSavedStyles(raw: unknown): SavedStyle[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isValidSavedStyleShape)
    .map(normalizeSavedStyleAfterHydrate);
}
