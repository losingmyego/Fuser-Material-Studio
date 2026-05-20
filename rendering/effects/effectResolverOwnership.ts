import {
  IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS,
  IMPLEMENTED_EFFECT_STRICT_STRING_KEYS,
  PHASE_4C_DEGRADATION_EFFECT_TYPES,
  PHASE_4D_RELIEF_EFFECT_TYPES,
  PHASE_4E_SPATIAL_EFFECT_TYPES,
  PHASE_4F_COLOR_PALETTE_EFFECT_TYPES,
  PHASE_4F_OPTICAL_EFFECT_TYPES,
} from "@/rendering/effects/requiredRecipeEffectParams";

/**
 * Each recipe effect type must belong to exactly one resolver family. The order of families in
 * {@link resolveRecipeEffectPass} is dispatch-only and does not change stack execution order.
 */
export const RECIPE_EFFECT_RESOLVER_FAMILIES: Readonly<
  Readonly<{ name: string; types: ReadonlySet<string> }>[]
> = [
  {
    name: "tonal",
    types: new Set([
      "contrast-compression",
      "saturation-reduction",
      "lifted-blacks",
      "monochrome-grain",
      "contrast-sharpening",
      "low-contrast-tonal",
      "midtone-contrast",
      "balanced-contrast",
      "low-detail-soft",
      "compressed-highlights",
      "midtone-crushing",
      "soft-threshold",
      "overexposed-whites",
      "tonal-brightness",
      "tonal-exposure",
      "xerox-tonal-map",
    ]),
  },
  { name: "blur", types: new Set(["soft-blur", "blur-pass"]) },
  {
    name: "grain",
    types: new Set([
      "digital-grain",
      "compression-noise",
      "compression-artifacts",
      "soft-grain",
      "smooth-noise-pass",
      "xerox-noise",
      "toner-speckling",
      "dirty-blacks",
    ]),
  },
  { name: "scanlines", types: new Set(["scan-lines", "broken-scan-lines"]) },
  {
    name: "rgb",
    types: new Set(["rgb-shift", "rgb-offset", "rgb-drift", "chromatic-haze"]),
  },
  {
    name: "colorPalette",
    types: PHASE_4F_COLOR_PALETTE_EFFECT_TYPES,
  },
  {
    name: "spatial4e",
    types: new Set([...PHASE_4E_SPATIAL_EFFECT_TYPES, "warped-alignment"]),
  },
  { name: "relief", types: PHASE_4D_RELIEF_EFFECT_TYPES },
  {
    name: "paper",
    types: new Set(["paper-texture", "paper-texture-faint", "technical-overlay"]),
  },
  {
    name: "optical",
    types: new Set([...PHASE_4F_OPTICAL_EFFECT_TYPES, "highlight-glow"]),
  },
  { name: "phase4c", types: PHASE_4C_DEGRADATION_EFFECT_TYPES },
];

function assertSetsDisjoint(families: typeof RECIPE_EFFECT_RESOLVER_FAMILIES): void {
  const seen = new Map<string, string>();
  for (const fam of families) {
    for (const t of fam.types) {
      const prev = seen.get(t);
      if (prev !== undefined) {
        throw new Error(
          `Recipe resolver ownership: effect type "${t}" is owned by both "${prev}" and "${fam.name}".`,
        );
      }
      seen.set(t, fam.name);
    }
  }
}

function allImplementedRecipeTypes(): Set<string> {
  const s = new Set<string>(Object.keys(IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS));
  for (const k of Object.keys(IMPLEMENTED_EFFECT_STRICT_STRING_KEYS)) {
    s.add(k);
  }
  return s;
}

function assertEveryImplementedTypeOwned(
  families: typeof RECIPE_EFFECT_RESOLVER_FAMILIES,
): void {
  const union = new Set<string>();
  for (const fam of families) {
    for (const t of fam.types) union.add(t);
  }
  for (const t of allImplementedRecipeTypes()) {
    if (!union.has(t)) {
      throw new Error(
        `Recipe resolver ownership: "${t}" appears in strict validation registries but is not assigned to any resolver family in effectResolverOwnership.ts.`,
      );
    }
  }
  for (const t of union) {
    if (!IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS[t]) {
      const strOnly = IMPLEMENTED_EFFECT_STRICT_STRING_KEYS[t];
      if (!strOnly?.length) {
        throw new Error(
          `Recipe resolver ownership: "${t}" is listed in a resolver family but has no strict numeric or string registry row.`,
        );
      }
    }
  }
}

/**
 * **Development:** ensures no catalog type is claimed by two resolver families and every strict
 * implemented type has exactly one owner (see `resolveRecipeEffectPass.ts`).
 */
export function assertRecipeEffectResolverOwnership(): void {
  assertSetsDisjoint(RECIPE_EFFECT_RESOLVER_FAMILIES);
  assertEveryImplementedTypeOwned(RECIPE_EFFECT_RESOLVER_FAMILIES);
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertRecipeEffectResolverOwnership();
}
