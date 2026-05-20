/**
 * Saved styles **localStorage** envelope (Phase 5+). JSON-serializable only.
 *
 * ## Version contract
 * - **2** — current: `{ schemaVersion: 2, styles: SavedStyle[] }` inside Zustand `partialize` under `savedStylesPersist`.
 * - **1** — accepted when reading (same shape as 2); currently not written as a distinct migration step.
 * - **Legacy (pre-envelope):** Zustand persist `version: 1` stored a bare `{ savedStyles: unknown[] }` slice; {@link migrateLegacyPersistedSlice} lifts that into the envelope.
 * - Unknown / malformed `schemaVersion` or non-array `styles` → treat as **empty list** (no throw).
 *
 * @see `rendering/ARCHITECTURE_NOTES.md` · `fuser_material_lab_specs_v3/08_STATE_STORAGE_EXPORT_IMPORT.md`
 */
import type { SavedStyle } from "@/schemas/style";

import { sanitizePersistedSavedStyles } from "@/lib/saved-style-factory";

/** Bump when the **envelope** or style row shape requires migration (document in ARCHITECTURE_NOTES). */
export const SAVED_STYLES_STORAGE_SCHEMA_VERSION = 2 as const;

export type SavedStylesPersistEnvelope = {
  readonly schemaVersion: number;
  readonly styles: SavedStyle[];
};

export function createSavedStylesPersistEnvelope(
  styles: SavedStyle[],
): SavedStylesPersistEnvelope {
  return {
    schemaVersion: SAVED_STYLES_STORAGE_SCHEMA_VERSION,
    styles,
  };
}

/** Safe parse of the persisted object (never throws). */
export function normalizePersistedEnvelopeToStyles(
  raw: unknown,
): SavedStyle[] {
  try {
    if (raw == null || typeof raw !== "object") return [];
    const o = raw as Record<string, unknown>;
    const ver = Number(o.schemaVersion);
    const minSchema = 1;
    if (
      !Number.isFinite(ver) ||
      ver < minSchema ||
      ver > SAVED_STYLES_STORAGE_SCHEMA_VERSION
    ) {
      return [];
    }
    if (!Array.isArray(o.styles)) return [];
    return sanitizePersistedSavedStyles(o.styles);
  } catch {
    return [];
  }
}

/** Migrate Zustand **partialized** state from `version: 1` (bare `savedStyles` array). */
export function migrateLegacyPersistedSlice(
  persisted: unknown,
): Pick<PersistPartial, "savedStylesPersist"> {
  try {
    if (persisted != null && typeof persisted === "object") {
      const o = persisted as Record<string, unknown>;
      if (o.savedStylesPersist != null) {
        const styles = normalizePersistedEnvelopeToStyles(o.savedStylesPersist);
        return {
          savedStylesPersist: createSavedStylesPersistEnvelope(styles),
        };
      }
      if (Array.isArray(o.savedStyles)) {
        const styles = sanitizePersistedSavedStyles(o.savedStyles);
        return {
          savedStylesPersist: createSavedStylesPersistEnvelope(styles),
        };
      }
    }
  } catch {
    /* fall through to empty */
  }
  return {
    savedStylesPersist: createSavedStylesPersistEnvelope([]),
  };
}

/** Keys written by `partialize` / read after `migrate` (not full app state). */
export type PersistPartial = {
  savedStylesPersist: SavedStylesPersistEnvelope;
};
