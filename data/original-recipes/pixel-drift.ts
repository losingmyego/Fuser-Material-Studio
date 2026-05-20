import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";

const defaultParams: Record<string, JsonValue> = {
  pixelationSize: 6,
  jpegArtifacts: 0.3,
  displacementAmount: 0.12,
  displacementScale: 1.0,
  pixelSortAmount: 0.08,
  horizontalTear: 0.12,
  rgbShift: 0.01,
  ditherAmount: 0.18,
  ditherLevels: 24,
  quantizeColors: 12,
  edgeInstability: 0.1,
};

const pixelDriftRecipeDraft = {
  id: "recipe-pixel-drift",
  name: "Pixel Drift",
  version: "1.0.0",
  description:
    "Raster collapse, compression decay — corrupted, streamed, partially decoded, unstable at the edge of readability.",
  emotionalTone: "codec decay",
  recommendedUse: ["corruption", "mosaic", "compression"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-pd-1",
      type: "reduced-fidelity",
      label: "Reduced image fidelity",
      enabled: true,
      params: {
        pixelationSize: pm(6, { min: 1, max: 80, step: 1, unit: "px" }),
      },
    },
    {
      id: "def-pd-2",
      type: "pixelation-pass",
      label: "Pixelation",
      enabled: true,
      params: {},
    },
    {
      id: "def-pd-3",
      type: "jpeg-artifacts",
      label: "JPEG-like artifacts",
      enabled: true,
      params: {
        jpegArtifacts: pm(0.3, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pd-4",
      type: "displacement-warp",
      label: "Displacement warping",
      enabled: true,
      params: {
        displacementAmount: pm(0.12, { min: 0, max: 1, step: 0.01 }),
        displacementScale: pm(1.0, { min: 0.1, max: 10, step: 0.05 }),
      },
    },
    {
      id: "def-pd-5",
      type: "pixel-sort",
      label: "Pixel sorting",
      enabled: true,
      params: {
        pixelSortAmount: pm(0.08, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pd-6",
      type: "raster-tear",
      label: "Raster tearing",
      enabled: true,
      params: {
        horizontalTear: pm(0.12, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-pd-7",
      type: "rgb-offset",
      label: "RGB offset",
      enabled: true,
      params: {
        rgbShift: pm(0.01, { min: 0, max: 0.1, step: 0.001 }),
      },
    },
    {
      id: "def-pd-8",
      type: "dither-pass",
      label: "Dithering",
      enabled: true,
      params: {
        ditherAmount: pm(0.18, { min: 0, max: 1, step: 0.01 }),
        ditherLevels: pm(24, { min: 2, max: 64, step: 1 }),
      },
    },
    {
      id: "def-pd-9",
      type: "color-quantize",
      label: "Color quantization",
      enabled: true,
      params: {
        quantizeColors: pm(12, { min: 2, max: 256, step: 1 }),
      },
    },
    {
      id: "def-pd-10",
      type: "edge-instability",
      label: "Edge instability",
      enabled: true,
      params: {
        edgeInstability: pm(0.1, { min: 0, max: 1, step: 0.01 }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const pixelDriftRecipe = freezeOriginalRecipe(pixelDriftRecipeDraft);
