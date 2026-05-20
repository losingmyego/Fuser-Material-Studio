import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";

const defaultParams: Record<string, JsonValue> = {
  contrast: 1.02,
  midtoneProtection: 0.8,
  maskType: "luminance",
  maskTarget: "highlights",
  maskThresholdLow: 0.72,
  maskThresholdHigh: 1.0,
  maskFeather: 18,
  pixelStretchAmount: 0.12,
  rgbShift: 0.008,
  horizontalTear: 0.18,
  displacementAmount: 0.1,
  displacementScale: 1.0,
  featherBlendRadiusPx: 12,
  featherBlendMix: 0.55,
  quantizeColors: 14,
  ditherAmount: 0.1,
  ditherLevels: 24,
  compressionArtifacts: 0.14,
};

const pixelDriftSpatialMaskRecipeDraft = {
  id: "recipe-pixel-drift-spatial-mask",
  name: "Pixel Drift Spatial Mask",
  version: "1.0.0",
  description:
    "Localized signal corruption — partially corrupted, selective digital instability; drift in targeted tonal or spatial regions while the rest stays stable.",
  emotionalTone: "selective failure",
  recommendedUse: ["masked glitch", "highlights-only", "shadows-only"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-pdsm-1",
      type: "balanced-contrast",
      label: "Balanced contrast",
      enabled: true,
      params: {
        contrast: pm(1.02, { min: 0, max: 2, step: 0.01 }),
      },
    },
    {
      id: "def-pdsm-2",
      type: "luminance-spatial-mask",
      label: "Luminance or spatial mask",
      enabled: true,
      params: {
        maskType: pm("luminance", {
          options: ["none", "luminance", "alpha", "radial", "linear", "noise"],
        }),
        maskTarget: pm("highlights", {
          options: ["highlights", "shadows", "midtones", "custom", "lights", "darks"],
        }),
        maskThresholdLow: pm(0.72, { min: 0, max: 1, step: 0.01 }),
        maskThresholdHigh: pm(1.0, { min: 0, max: 1, step: 0.01 }),
        maskFeather: pm(18, { min: 0, max: 200, step: 1, unit: "px" }),
      },
    },
    {
      id: "def-pdsm-3",
      type: "midtone-protection",
      label: "Protected midtones",
      enabled: true,
      params: {
        midtoneProtection: pm(0.8, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pdsm-4",
      type: "pixel-stretch",
      label: "Pixel stretch",
      enabled: true,
      params: {
        pixelStretchAmount: pm(0.12, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pdsm-5",
      type: "horizontal-tearing",
      label: "Horizontal tearing",
      enabled: true,
      params: {
        horizontalTear: pm(0.18, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pdsm-6",
      type: "rgb-drift",
      label: "RGB drift",
      enabled: true,
      params: {
        rgbShift: pm(0.008, { min: 0, max: 0.1, step: 0.0005 }),
      },
    },
    {
      id: "def-pdsm-7",
      type: "raster-displacement",
      label: "Raster displacement",
      enabled: true,
      params: {
        displacementAmount: pm(0.1, { min: 0, max: 1, step: 0.01 }),
        displacementScale: pm(1.0, { min: 0.1, max: 10, step: 0.05 }),
      },
    },
    {
      id: "def-pdsm-8",
      type: "localized-dither",
      label: "Localized dither",
      enabled: true,
      params: {
        ditherAmount: pm(0.1, { min: 0, max: 1, step: 0.01 }),
        ditherLevels: pm(24, { min: 2, max: 64, step: 1 }),
      },
    },
    {
      id: "def-pdsm-9",
      type: "compression-artifacts",
      label: "Compression artifacts",
      enabled: true,
      params: {
        compressionArtifacts: pm(0.14, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pdsm-10",
      type: "feathered-mask-blend",
      label: "Feathered mask blend",
      enabled: true,
      params: {
        featherBlendRadiusPx: pm(12, { min: 0, max: 80, step: 0.5, unit: "px" }),
        featherBlendMix: pm(0.55, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pdsm-11",
      type: "quantize-pass",
      label: "Color quantization",
      enabled: true,
      params: {
        quantizeColors: pm(14, { min: 2, max: 256, step: 1 }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const pixelDriftSpatialMaskRecipe = freezeOriginalRecipe(
  pixelDriftSpatialMaskRecipeDraft,
);
