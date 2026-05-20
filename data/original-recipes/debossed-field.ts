import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";

const defaultParams: Record<string, JsonValue> = {
  contrast: 0.94,
  surfaceNoise: 0.06,
  debossIntensity: 0.38,
  lightAngle: 315,
  shadowSoftness: 0.22,
  heightMapBlur: 2.4,
  bevelWidth: 1.2,
  ambientOcclusion: 0.14,
  highlightCompression: 0.12,
  paperTextureOpacity: 0.08,
  paperTextureBlendMode: "multiply",
};

const debossedFieldRecipeDraft = {
  id: "recipe-debossed-field",
  name: "Debossed Field",
  version: "1.0.0",
  description:
    "Pressed surface — recessed industrial material, engraved, machined, recessed into substrate; materially quiet versus embossed raised form.",
  emotionalTone: "recessed material",
  recommendedUse: ["engraved", "pressed", "quiet depth"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-deboss-1",
      type: "midtone-contrast",
      label: "Mid-low contrast tonal field",
      enabled: true,
      params: {
        contrast: pm(0.94, { min: 0, max: 2, step: 0.01 }),
      },
    },
    {
      id: "def-deboss-2",
      type: "compressed-highlights",
      label: "Compressed highlights",
      enabled: true,
      params: {
        highlightCompression: pm(0.12, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-deboss-3",
      type: "reversed-lighting",
      label: "Reversed directional lighting",
      enabled: true,
      params: {
        lightAngle: pm(315, { min: 0, max: 360, step: 1, unit: "deg" }),
        debossIntensity: pm(0.38, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-deboss-4",
      type: "recessed-height-map",
      label: "Recessed height-map simulation",
      enabled: true,
      params: {
        heightMapBlur: pm(2.4, { min: 0, max: 20, step: 0.1, unit: "px" }),
        surfaceNoise: pm(0.06, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-deboss-5",
      type: "softened-contour",
      label: "Softened contour falloff",
      enabled: true,
      params: {
        shadowSoftness: pm(0.22, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-deboss-6",
      type: "edge-beveling",
      label: "Edge beveling",
      enabled: true,
      params: {
        bevelWidth: pm(1.2, { min: 0, max: 20, step: 0.1, unit: "px" }),
      },
    },
    {
      id: "def-deboss-7",
      type: "ambient-occlusion-pass",
      label: "Ambient occlusion",
      enabled: true,
      params: {
        ambientOcclusion: pm(0.14, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-deboss-8",
      type: "paper-texture-faint",
      label: "Subtle paper texture",
      enabled: true,
      params: {
        paperTextureOpacity: pm(0.08, { min: 0, max: 1, step: 0.01 }),
        paperTextureBlendMode: pm("multiply", {
          options: ["normal", "multiply", "screen", "overlay", "soft-light"],
        }),
      },
    },
    {
      id: "def-deboss-9",
      type: "surface-noise-pass",
      label: "Surface noise",
      enabled: true,
      params: {
        surfaceNoise: pm(0.06, { min: 0, max: 1, step: 0.01 }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const debossedFieldRecipe = freezeOriginalRecipe(debossedFieldRecipeDraft);
