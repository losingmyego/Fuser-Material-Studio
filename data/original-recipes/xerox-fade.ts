import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";

const defaultParams: Record<string, JsonValue> = {
  /** Softer threshold to preserve mid-tones and reduce flat gray wash. */
  thresholdSoft: 0.52,
  paperNoiseAmount: 0.2,
  tonerTextureAmount: 0.14,
  contrast: 1.06,
  whiteClip: 0.04,
  blackCrush: 0.08,
  misalignment: 1,
  dustAmount: 0.09,
  scratchAmount: 0.06,
  streakOpacity: 0.09,
  warpAmount: 0.04,
  /** Logical px applied per 1.0 `warpAmount` when expanding `warped-alignment` → `misregistration-drift`. */
  warpToMisregistrationScale: 20,
  unevenContrast: 0.22,
};

const xeroxFadeRecipeDraft = {
  id: "recipe-xerox-fade",
  name: "Xerox Fade",
  version: "1.0.0",
  description:
    "Photocopied degradation — bootleg, reproduced, underground; physically copied archival residue.",
  emotionalTone: "copier entropy",
  recommendedUse: ["xerox", "toner", "flyer decay"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-xf-1",
      type: "midtone-crushing",
      label: "Midtone crushing",
      enabled: true,
      params: {
        contrast: pm(1.06, { min: 0, max: 2, step: 0.01 }),
        blackCrush: pm(0.08, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-2",
      type: "soft-threshold",
      label: "Soft thresholding",
      enabled: true,
      params: {
        thresholdSoft: pm(0.52, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-3",
      type: "uneven-contrast",
      label: "Uneven contrast",
      enabled: true,
      params: {
        unevenContrast: pm(0.22, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-4",
      type: "xerox-noise",
      label: "Xerox noise",
      enabled: true,
      params: {
        paperNoiseAmount: pm(0.2, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-5",
      type: "toner-speckling",
      label: "Toner speckling",
      enabled: true,
      params: {
        tonerTextureAmount: pm(0.14, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-6",
      type: "photocopy-streaks",
      label: "Photocopy streaks",
      enabled: true,
      params: {
        streakOpacity: pm(0.09, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-7",
      type: "overexposed-whites",
      label: "Overexposed whites",
      enabled: true,
      params: {
        whiteClip: pm(0.04, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-8",
      type: "dirty-blacks",
      label: "Dirty blacks",
      enabled: true,
      params: {
        dustAmount: pm(0.09, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-9",
      type: "scratches-dust",
      label: "Scratches / dust",
      enabled: true,
      params: {
        scratchAmount: pm(0.06, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf-10",
      // Resolves as misregistration drift — see RECIPE_CATALOG_ALIASES.md (`warped-alignment`).
      type: "warped-alignment",
      label: "Warped alignment",
      enabled: true,
      params: {
        misalignment: pm(1, { min: 0, max: 20, step: 1, unit: "px" }),
        warpAmount: pm(0.04, { min: 0, max: 1, step: 0.01 }),
        warpToMisregistrationScale: pm(20, {
          min: 0,
          max: 80,
          step: 0.5,
          unit: "px",
        }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const xeroxFadeRecipe = freezeOriginalRecipe(xeroxFadeRecipeDraft);
