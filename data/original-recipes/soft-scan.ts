import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";

const defaultParams: Record<string, JsonValue> = {
  contrast: 0.88,
  saturation: 0.15,
  blackLift: 0.08,
  whiteCompression: 0.06,
  blurRadius: 1.2,
  grainAmount: 0.18,
  grainScale: 1.4,
  paperTextureOpacity: 0.22,
  paperTextureBlendMode: "multiply",
  bloomAmount: 0.08,
  bloomThreshold: 0.72,
  bloomBlurRadiusPx: 6,
  bloomKnee: 0.12,
  vignetteIntensity: 0.12,
  vignetteRadius: 0.48,
  vignetteSoftness: 0.5,
  misregistrationX: 1,
  misregistrationY: 0,
};

const softScanRecipeDraft = {
  id: "recipe-soft-scan",
  name: "Soft Scan",
  version: "1.0.0",
  description:
    "Warm archival scan. Slightly degraded. Quietly physical — printed, rescanned, softened, physically handled.",
  emotionalTone: "archival warmth",
  recommendedUse: ["archival", "print residue", "quiet degradation"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-soft-scan-1",
      type: "contrast-compression",
      label: "Contrast compression",
      enabled: true,
      params: {
        contrast: pm(0.88, { min: 0, max: 2, step: 0.01 }),
        whiteCompression: pm(0.06, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-soft-scan-2",
      type: "saturation-reduction",
      label: "Saturation reduction",
      enabled: true,
      params: {
        saturation: pm(0.15, { min: 0, max: 2, step: 0.01 }),
      },
    },
    {
      id: "def-soft-scan-3",
      type: "lifted-blacks",
      label: "Lifted blacks",
      enabled: true,
      params: {
        blackLift: pm(0.08, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-soft-scan-4",
      type: "soft-blur",
      label: "Soft blur",
      enabled: true,
      params: {
        blurRadius: pm(1.2, { min: 0, max: 40, step: 0.1, unit: "px" }),
      },
    },
    {
      id: "def-soft-scan-5",
      type: "monochrome-grain",
      label: "Monochrome grain",
      enabled: true,
      params: {
        grainAmount: pm(0.18, { min: 0, max: 1, step: 0.01 }),
        grainScale: pm(1.4, { min: 0.1, max: 10, step: 0.05 }),
      },
    },
    {
      id: "def-soft-scan-6",
      type: "paper-texture",
      label: "Paper texture",
      enabled: true,
      params: {
        paperTextureOpacity: pm(0.22, { min: 0, max: 1, step: 0.01 }),
        paperTextureBlendMode: pm("multiply", {
          options: ["normal", "multiply", "screen", "overlay", "soft-light"],
        }),
      },
    },
    {
      id: "def-soft-scan-7",
      type: "faint-bloom",
      label: "Faint bloom",
      enabled: true,
      params: {
        bloomAmount: pm(0.08, { min: 0, max: 1, step: 0.01 }),
        bloomThreshold: pm(0.72, { min: 0, max: 1, step: 0.01 }),
        bloomBlurRadiusPx: pm(6, { min: 0.2, max: 80, step: 0.5, unit: "px" }),
        bloomKnee: pm(0.12, { min: 0.01, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-soft-scan-8",
      type: "subtle-vignette",
      label: "Subtle vignette",
      enabled: true,
      params: {
        vignetteIntensity: pm(0.12, { min: 0, max: 1, step: 0.01 }),
        vignetteRadius: pm(0.48, { min: 0, max: 1.5, step: 0.01 }),
        vignetteSoftness: pm(0.5, { min: 0.02, max: 2, step: 0.01 }),
      },
    },
    {
      id: "def-soft-scan-9",
      type: "misregistration-drift",
      label: "Tiny misregistration drift",
      enabled: true,
      params: {
        misregistrationX: pm(1, { min: -20, max: 20, step: 1, unit: "px" }),
        misregistrationY: pm(0, { min: -20, max: 20, step: 1, unit: "px" }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const softScanRecipe = freezeOriginalRecipe(softScanRecipeDraft);
