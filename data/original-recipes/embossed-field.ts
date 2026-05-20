import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";

const defaultParams: Record<string, JsonValue> = {
  contrast: 0.92,
  embossIntensity: 0.42,
  lightAngle: 135,
  surfaceNoise: 0.08,
  heightMapBlur: 2,
  bevelWidth: 1.4,
  ambientShadow: 0.12,
  highlightAmount: 0.18,
  shadowAmount: 0.16,
};

const embossedFieldRecipeDraft = {
  id: "recipe-embossed-field",
  name: "Embossed Field",
  version: "1.0.0",
  description:
    "Raised industrial relief surface — tactile, manufactured, precision-milled, sculptural material simulation.",
  emotionalTone: "industrial relief",
  recommendedUse: ["SVG", "shape", "text", "background", "any layer type"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-emboss-1",
      type: "low-contrast-tonal",
      label: "Low-contrast tonal field",
      enabled: true,
      params: {
        contrast: pm(0.92, { min: 0, max: 2, step: 0.01 }),
      },
    },
    {
      id: "def-emboss-2",
      type: "height-map",
      label: "Height-map generation",
      enabled: true,
      params: {
        heightMapBlur: pm(2, { min: 0, max: 20, step: 0.1, unit: "px" }),
        surfaceNoise: pm(0.08, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-emboss-3",
      type: "directional-lighting",
      label: "Directional lighting",
      enabled: true,
      params: {
        lightAngle: pm(135, { min: 0, max: 360, step: 1, unit: "deg" }),
        embossIntensity: pm(0.42, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-emboss-4",
      type: "raised-highlight",
      label: "Raised edge highlight",
      enabled: true,
      params: {
        highlightAmount: pm(0.18, { min: 0, max: 1, step: 0.01 }),
        bevelWidth: pm(1.4, { min: 0, max: 20, step: 0.1, unit: "px" }),
      },
    },
    {
      id: "def-emboss-5",
      type: "contour-shadow",
      label: "Contour shadow",
      enabled: true,
      params: {
        shadowAmount: pm(0.16, { min: 0, max: 1, step: 0.01 }),
        bevelWidth: pm(1.4, { min: 0, max: 20, step: 0.1, unit: "px" }),
      },
    },
    {
      id: "def-emboss-6",
      type: "surface-noise-pass",
      label: "Subtle surface noise",
      enabled: true,
      params: {
        surfaceNoise: pm(0.08, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-emboss-7",
      type: "ambient-shadowing",
      label: "Ambient shadowing",
      enabled: true,
      params: {
        ambientShadow: pm(0.12, { min: 0, max: 1, step: 0.01 }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const embossedFieldRecipe = freezeOriginalRecipe(embossedFieldRecipeDraft);
