import type { JsonValue } from "@/schemas/json";

import "@/rendering/effects/effectResolverOwnership";

/**
 * Central resolver: one effect stack step → at most one fullscreen pass kind.
 * Extend here when adding effect families; keep materials modular under `rendering/effects/`.
 * **Catalog aliases:** some stack `type` strings expand to a canonical processor first — see
 * {@link expandRecipeCatalogEffectAlias} in `recipeCatalogEffectAliases.ts` and `RECIPE_CATALOG_ALIASES.md`.
 * @see `rendering/ARCHITECTURE_NOTES.md` §4, §9 (4D relief), §10 (4E spatial), §11 (validation), §12–13 (Phase 4F optical & color)
 */
import { resolveBlurPass, type BlurPassParams } from "@/rendering/effects/resolveBlurPass";
import {
  resolvePhase4cPass,
  type EdgeInstabilityPassParams,
  type JpegArtifactPassParams,
  type OrderedDitherPassParams,
  type Phase4cResolved,
  type PhotocopyStreaksPassParams,
  type PixelatePassParams,
  type QuantizePassParams,
  type ScratchDustPassParams,
  type UnevenContrastPassParams,
  type UnsharpPassParams,
} from "@/rendering/effects/resolveDegradationPass";
import {
  resolveGrainPass,
  type GrainPassParams,
} from "@/rendering/effects/resolveGrainPass";
import {
  resolvePaperOverlayPass,
  resolveTechnicalOverlayPass,
  type PaperOverlayPassParams,
} from "@/rendering/effects/resolvePaperOverlayPass";
import {
  resolveRgbShiftPass,
  type RgbShiftPassParams,
} from "@/rendering/effects/resolveRgbShiftPass";
import {
  resolveScanlinesPass,
  type ScanlinesPassParams,
} from "@/rendering/effects/resolveScanlinesPass";
import {
  resolveReliefPass,
  type ReliefPassParams,
} from "@/rendering/effects/resolveReliefPass";
import {
  resolveSpatialDriftPass,
  type Spatial4ePassParams,
} from "@/rendering/effects/resolveSpatialDriftPass";
import {
  resolveOpticalPass,
  type Optical4fResolvedPass,
} from "@/rendering/effects/resolveOpticalPass";
import {
  resolveGradientMapPass,
  resolveSpectralPalettePass,
  type GradientMapPassParams,
  type SpectralPalettePassParams,
} from "@/rendering/effects/resolveColorPalettePass";
import type { TonalUniformSet } from "@/rendering/effects/tonal/tonalShaderMaterial";
import { tonalUniformsForEffectStep } from "@/rendering/effects/tonal/tonalUniformsFromEffect";
import {
  getImplementedStrictNumericKeys,
  getImplementedStrictStringRules,
} from "@/rendering/effects/requiredRecipeEffectParams";
import { expandRecipeCatalogEffectAlias } from "@/rendering/effects/recipeCatalogEffectAliases";

/**
 * A single stack step resolves to one fullscreen pass (tonal, blur pair, grain, etc.).
 * Order is fixed per step: each recipe `effectStack` entry runs exactly one processor when params warrant it.
 */
export type RecipeEffectResolvedPass =
  | { kind: "tonal"; uniforms: TonalUniformSet }
  | { kind: "blur"; params: BlurPassParams }
  | { kind: "grain"; params: GrainPassParams }
  | { kind: "scanlines"; params: ScanlinesPassParams }
  | { kind: "rgb"; params: RgbShiftPassParams }
  | { kind: "gradientMap"; params: GradientMapPassParams }
  | { kind: "spectralPalette"; params: SpectralPalettePassParams }
  | { kind: "paper"; params: PaperOverlayPassParams }
  | { kind: "pixelate"; params: PixelatePassParams }
  | { kind: "quantize"; params: QuantizePassParams }
  | { kind: "orderedDither"; params: OrderedDitherPassParams }
  | { kind: "unsharp"; params: UnsharpPassParams }
  | { kind: "jpegArtifact"; params: JpegArtifactPassParams }
  | { kind: "edgeInstability"; params: EdgeInstabilityPassParams }
  | { kind: "photocopyStreaks"; params: PhotocopyStreaksPassParams }
  | { kind: "unevenContrast"; params: UnevenContrastPassParams }
  | { kind: "scratchDust"; params: ScratchDustPassParams }
  | { kind: "relief"; params: ReliefPassParams }
  | { kind: "spatial4e"; params: Spatial4ePassParams }
  | Optical4fResolvedPass;

/**
 * True for effect types handled in Phase 4A–4F (strict registry covers implemented processors).
 * Passes may still no-op when strength is ~0 or required params are missing (validation / dev warns).
 */
export function isRecipeEffectTypeRecognized(effectType: string): boolean {
  return (
    getImplementedStrictNumericKeys(effectType) !== undefined ||
    (getImplementedStrictStringRules(effectType)?.length ?? 0) > 0
  );
}

function phase4cToRecipePass(resolved: Phase4cResolved): Extract<
  RecipeEffectResolvedPass,
  | { kind: "pixelate" }
  | { kind: "quantize" }
  | { kind: "orderedDither" }
  | { kind: "unsharp" }
  | { kind: "jpegArtifact" }
  | { kind: "edgeInstability" }
  | { kind: "photocopyStreaks" }
  | { kind: "unevenContrast" }
  | { kind: "scratchDust" }
> {
  switch (resolved.kind) {
    case "pixelate":
      return { kind: "pixelate", params: resolved.params };
    case "quantize":
      return { kind: "quantize", params: resolved.params };
    case "orderedDither":
      return { kind: "orderedDither", params: resolved.params };
    case "unsharp":
      return { kind: "unsharp", params: resolved.params };
    case "jpegArtifact":
      return { kind: "jpegArtifact", params: resolved.params };
    case "edgeInstability":
      return { kind: "edgeInstability", params: resolved.params };
    case "photocopyStreaks":
      return { kind: "photocopyStreaks", params: resolved.params };
    case "unevenContrast":
      return { kind: "unevenContrast", params: resolved.params };
    case "scratchDust":
      return { kind: "scratchDust", params: resolved.params };
    default: {
      const _exhaustive: never = resolved;
      return _exhaustive;
    }
  }
}

export function resolveRecipeEffectPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): RecipeEffectResolvedPass | null {
  // Dispatch only: `effectType` is always one stack step’s `fx.type`. Branch order picks the first
  // matching handler for that string — it does not reorder execution vs. other stack steps.
  const { effectType: et, merged: m } = expandRecipeCatalogEffectAlias(effectType, merged);
  const tonal = tonalUniformsForEffectStep(et, m);
  if (tonal) return { kind: "tonal", uniforms: tonal };

  const blur = resolveBlurPass(et, m);
  if (blur) return { kind: "blur", params: blur };

  const grain = resolveGrainPass(et, m);
  if (grain) return { kind: "grain", params: grain };

  const scan = resolveScanlinesPass(et, m);
  if (scan) return { kind: "scanlines", params: scan };

  const rgb = resolveRgbShiftPass(et, m);
  if (rgb) return { kind: "rgb", params: rgb };

  const gradientMap = resolveGradientMapPass(et, m);
  if (gradientMap) return gradientMap;

  const spectralPalette = resolveSpectralPalettePass(et, m);
  if (spectralPalette) return spectralPalette;

  const spatial4e = resolveSpatialDriftPass(et, m);
  if (spatial4e) return { kind: "spatial4e", params: spatial4e };

  const relief = resolveReliefPass(et, m);
  if (relief) return { kind: "relief", params: relief };

  const paper =
    resolvePaperOverlayPass(et, m) ?? resolveTechnicalOverlayPass(et, m);
  if (paper) return { kind: "paper", params: paper };

  const optical = resolveOpticalPass(et, m);
  if (optical) return optical;

  const p4c = resolvePhase4cPass(et, m);
  if (p4c) return phase4cToRecipePass(p4c);

  return null;
}
