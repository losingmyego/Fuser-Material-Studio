import type { JsonValue } from "@/schemas/json";

import { effectMix } from "@/rendering/effects/paramUtils";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";

export type GrainPassParams = {
  amount: number;
  scale: number;
  mix: number;
};

function grainOrNull(
  mix: number,
  amount: number,
  scale: number,
): GrainPassParams | null {
  if (amount < 0.001) return null;
  return { amount, scale, mix };
}

export function resolveGrainPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): GrainPassParams | null {
  const mix = effectMix(merged);

  switch (effectType) {
    case "digital-grain": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.grainDigitalAmount)),
        Math.max(0.2, finites.grainScale),
      );
    }
    case "compression-noise": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.compressionAmount * 1.2)),
        4,
      );
    }
    case "compression-artifacts": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.compressionArtifacts * 0.9)),
        3.5,
      );
    }
    case "soft-grain": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.grainSoftAmount)),
        2,
      );
    }
    case "smooth-noise-pass": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.smoothNoise)),
        3,
      );
    }
    case "xerox-noise": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.paperNoiseAmount)),
        2.5,
      );
    }
    case "toner-speckling": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.tonerTextureAmount)),
        6,
      );
    }
    case "dirty-blacks": {
      const finites = readImplementedStrictFiniteMap(effectType, merged);
      if (!finites) return null;
      return grainOrNull(
        mix,
        Math.min(1, Math.max(0, finites.dustAmount)),
        5,
      );
    }
    default:
      return null;
  }
}

/** Grain types handled by {@link resolveGrainPass} (may still return null when amount ≈ 0). */
export const PHASE_4B_GRAIN_EFFECT_TYPES: ReadonlySet<string> = new Set([
  "digital-grain",
  "compression-noise",
  "compression-artifacts",
  "soft-grain",
  "smooth-noise-pass",
  "xerox-noise",
  "toner-speckling",
  "dirty-blacks",
]);
