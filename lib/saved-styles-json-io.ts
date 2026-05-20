import { assertRecipeValidForPersistence } from "@/lib/recipe-effect-validation";
import { evaluateSavedStyleGate } from "@/lib/saved-style-gate";
import {
  savedStyleFromAppliedRecipe,
  isValidSavedStyleShape,
  normalizeSavedStyleAfterHydrate,
} from "@/lib/saved-style-factory";
import { newId } from "@/lib/ids";
import { SAVED_STYLES_STORAGE_SCHEMA_VERSION } from "@/lib/saved-styles-storage";
import type { AppliedRecipe } from "@/schemas/layer";
import type { OriginalRecipe } from "@/schemas/recipe";
import type { SavedStyle } from "@/schemas/style";

/** Phase 6 file format version (human/LLM-readable JSON export). */
export const SAVED_STYLES_JSON_EXPORT_SCHEMA_VERSION = "1.0.0" as const;

/**
 * Serialized row — JSON only; mirrors {@link SavedStyle} without non-JSON types.
 * On import, rows are revalidated with {@link evaluateSavedStyleGate} (same as Apply/Duplicate).
 */
export type SavedStyleJsonExportRow = {
  id: string;
  name: string;
  version: string;
  sourceRecipeId: string;
  sourceRecipeName: string;
  createdAt: string;
  updatedAt: string;
  immutable: false;
  notes?: string;
  catalogAlignment?: SavedStyle["catalogAlignment"];
  derivedFromStyleId?: string;
  effectStack: SavedStyle["effectStack"];
  params: SavedStyle["params"];
};

export type SavedStylesJsonExportDocument = {
  savedStylesExportSchemaVersion: typeof SAVED_STYLES_JSON_EXPORT_SCHEMA_VERSION;
  app: "Fuser Material Lab";
  exportedAt: string;
  /** Cross-reference: envelope version used when persisting styles to localStorage. */
  savedStylesStorageSchemaVersion: typeof SAVED_STYLES_STORAGE_SCHEMA_VERSION;
  styles: SavedStyleJsonExportRow[];
};

/** All listed styles must pass `evaluateSavedStyleGate` — no partial export. */
export type BuildSavedStylesExportResult =
  | { ok: true; doc: SavedStylesJsonExportDocument }
  | { ok: false; error: string; details: string[] };

export type ImportSavedStylesResult =
  | { ok: true; styles: SavedStyle[] }
  | { ok: false; error: string; details?: string[] };

export function styleToExportRow(style: SavedStyle): SavedStyleJsonExportRow {
  return {
    id: style.id,
    name: style.name,
    version: style.version,
    sourceRecipeId: style.sourceRecipeId,
    sourceRecipeName: style.sourceRecipeName,
    createdAt: style.createdAt,
    updatedAt: style.updatedAt,
    immutable: false,
    notes: style.notes,
    catalogAlignment: style.catalogAlignment,
    derivedFromStyleId: style.derivedFromStyleId,
    effectStack: structuredClone(style.effectStack),
    params: structuredClone(style.params),
  };
}

export function stringifySavedStylesExport(
  doc: SavedStylesJsonExportDocument,
): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}

export function buildSavedStylesExportDocument(
  styles: SavedStyle[],
  originals: readonly OriginalRecipe[],
): BuildSavedStylesExportResult {
  if (styles.length === 0) {
    return {
      ok: false,
      error: "No styles to export.",
      details: [],
    };
  }

  const blocked: { id: string; reason: string }[] = [];
  for (const s of styles) {
    const gate = evaluateSavedStyleGate(s, originals);
    if (gate.persistenceWouldBlock) {
      blocked.push({
        id: s.id,
        reason:
          gate.summaryLines.join("\n") ||
          "Blocked by persistence gate (same as Apply/Duplicate).",
      });
    }
  }

  if (blocked.length > 0) {
    return {
      ok: false,
      error: `Cannot export: ${blocked.length} of ${styles.length} style(s) failed evaluateSavedStyleGate (export is all-or-nothing). Fix or remove blocked styles, or use single-style export for passing rows only.`,
      details: blocked.map((x) => `${x.id}: ${x.reason}`),
    };
  }

  return {
    ok: true,
    doc: {
      savedStylesExportSchemaVersion: SAVED_STYLES_JSON_EXPORT_SCHEMA_VERSION,
      app: "Fuser Material Lab",
      exportedAt: new Date().toISOString(),
      savedStylesStorageSchemaVersion: SAVED_STYLES_STORAGE_SCHEMA_VERSION,
      styles: styles.map(styleToExportRow),
    },
  };
}

export function tryBuildAppliedRecipeExportRow(
  applied: AppliedRecipe,
  originals: readonly OriginalRecipe[],
  opts: { displayName: string },
): { ok: true; row: SavedStyleJsonExportRow } | { ok: false; error: string } {
  const original = originals.find((r) => r.id === applied.sourceRecipeId);
  if (!original) {
    return { ok: false, error: "Source recipe id is not in the current catalog." };
  }
  try {
    assertRecipeValidForPersistence(
      {
        sourceRecipeId: applied.sourceRecipeId,
        sourceRecipeName: applied.sourceRecipeName,
        params: applied.params,
        effectStack: applied.effectStack,
      },
      original,
    );
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Persistence validation failed.",
    };
  }
  const style = savedStyleFromAppliedRecipe(applied, opts.displayName);
  const gate = evaluateSavedStyleGate(style, originals);
  if (gate.persistenceWouldBlock) {
    return {
      ok: false,
      error:
        gate.summaryLines.join("\n") ||
        "Applied recipe blocked by evaluateSavedStyleGate after build.",
    };
  }
  return { ok: true, row: styleToExportRow(style) };
}

export function buildSingleStyleExportFromApplied(
  applied: AppliedRecipe,
  originals: readonly OriginalRecipe[],
  displayName: string,
):
  | { ok: true; doc: SavedStylesJsonExportDocument }
  | { ok: false; error: string } {
  const rowResult = tryBuildAppliedRecipeExportRow(applied, originals, {
    displayName,
  });
  if (!rowResult.ok) return rowResult;
  return {
    ok: true,
    doc: {
      savedStylesExportSchemaVersion: SAVED_STYLES_JSON_EXPORT_SCHEMA_VERSION,
      app: "Fuser Material Lab",
      exportedAt: new Date().toISOString(),
      savedStylesStorageSchemaVersion: SAVED_STYLES_STORAGE_SCHEMA_VERSION,
      styles: [rowResult.row],
    },
  };
}

function extractStylesArray(root: unknown): unknown[] | null {
  if (Array.isArray(root)) return root;
  if (!root || typeof root !== "object") return null;
  const styles = (root as Record<string, unknown>).styles;
  return Array.isArray(styles) ? styles : null;
}

/**
 * Validates every row with {@link isValidSavedStyleShape}, {@link normalizeSavedStyleAfterHydrate},
 * and {@link evaluateSavedStyleGate}. **All-or-nothing:** any failure rejects the entire file.
 * Regenerates ids when they collide with `existingIds` or within the batch; remaps `derivedFromStyleId`.
 */
export function importSavedStylesFromJsonText(
  text: string,
  originals: readonly OriginalRecipe[],
  existingIds: ReadonlySet<string>,
): ImportSavedStylesResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "The file is not valid JSON." };
  }

  if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
    const ver = (parsed as Record<string, unknown>)
      .savedStylesExportSchemaVersion;
    if (
      ver !== undefined &&
      ver !== SAVED_STYLES_JSON_EXPORT_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error: `Unsupported savedStylesExportSchemaVersion (${String(ver)}). Expected ${SAVED_STYLES_JSON_EXPORT_SCHEMA_VERSION} or omit the field for legacy arrays.`,
      };
    }
  }

  const rawStyles = extractStylesArray(parsed);
  if (!rawStyles || rawStyles.length === 0) {
    return {
      ok: false,
      error:
        "Expected a non-empty `styles` array (or a top-level array of style objects).",
    };
  }

  const details: string[] = [];
  const normalized: SavedStyle[] = [];
  let index = 0;
  for (const raw of rawStyles) {
    index += 1;
    if (!isValidSavedStyleShape(raw)) {
      details.push(
        `Style #${index}: invalid shape (see SavedStyle / isValidSavedStyleShape).`,
      );
      continue;
    }
    const style = normalizeSavedStyleAfterHydrate(raw as SavedStyle);
    const gate = evaluateSavedStyleGate(style, originals);
    if (gate.persistenceWouldBlock) {
      details.push(
        `Style #${index} (${style.id}): ${gate.summaryLines.join("; ") || "persistence gate blocked"}`,
      );
      continue;
    }
    normalized.push(style);
  }

  if (details.length > 0) {
    return {
      ok: false,
      error:
        "Import rejected: fix or remove invalid styles (validation matches Apply/Duplicate).",
      details,
    };
  }

  return {
    ok: true,
    styles: remapImportedStylesForStore(normalized, existingIds),
  };
}

export function remapImportedStylesForStore(
  styles: SavedStyle[],
  existingIds: ReadonlySet<string>,
): SavedStyle[] {
  const idMap = new Map<string, string>();
  const used = new Set(existingIds);
  for (const s of styles) {
    let nid = s.id;
    if (used.has(nid)) {
      do {
        nid = newId("style");
      } while (used.has(nid));
    }
    used.add(nid);
    idMap.set(s.id, nid);
  }

  return styles.map((s) => {
    const id = idMap.get(s.id)!;
    let derivedFromStyleId = s.derivedFromStyleId;
    if (derivedFromStyleId != null) {
      derivedFromStyleId = idMap.has(derivedFromStyleId)
        ? idMap.get(derivedFromStyleId)!
        : undefined;
    }
    const now = new Date().toISOString();
    return {
      ...structuredClone(s),
      id,
      derivedFromStyleId,
      updatedAt: now,
    };
  });
}
