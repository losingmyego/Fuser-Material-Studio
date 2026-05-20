import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";
import { SCAN_LINE_PROFILE_OPTIONS } from "@/rendering/effects/requiredRecipeEffectParams";

const defaultParams: Record<string, JsonValue> = {
  contrast: 1.06,
  blackCrush: 0.08,
  shadowCrush: 0.02,
  midtoneCrush: 0.02,
  highlightPreserve: 0.55,
  thresholdMix: 0.32,
  thresholdFeather: 0.42,
  /** Aligns with Xerox Fade `thresholdSoft` (0.52); applied inside `xerox-tonal-map` only. */
  thresholdCenter: 0.52,
  tonerSaturation: 0.24,
  unevenContrast: 0.22,
  paperNoiseAmount: 0.2,
  tonerTextureAmount: 0.14,
  scanLineProfile: "straight",
  scanLineOpacity: 0.1,
  scanLineFrequency: 3,
  scanLineThickness: 2.5,
  scanLineBreakup: 0.4,
  scanLineWobble: 0,
  scanLineDrift: 0,
  streakOpacity: 0.06,
  whiteClip: 0.04,
  dustAmount: 0.09,
  scratchAmount: 0.06,
  misalignment: 1,
  warpAmount: 0.04,
  warpToMisregistrationScale: 20,
};

const xeroxFade2RecipeDraft = {
  id: "recipe-xerox-fade-2",
  name: "Xerox Fade 2",
  version: "1.0.0",
  description:
    "Photocopy degradation matching Xerox Fade order, with `xerox-tonal-map` (threshold + low toner saturation) and optional broken-copier scan lines.",
  emotionalTone: "copier entropy",
  recommendedUse: ["xerox", "toner", "flyer decay"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-xf2-1",
      type: "midtone-crushing",
      label: "Midtone crushing",
      enabled: true,
      params: {
        contrast: pm(1.06, { min: 0, max: 2, step: 0.01 }),
        blackCrush: pm(0.08, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-2",
      type: "xerox-tonal-map",
      label: "Xerox tonal map",
      enabled: true,
      params: {
        shadowCrush: pm(0.02, { min: 0, max: 1, step: 0.01 }),
        midtoneCrush: pm(0.02, { min: 0, max: 1, step: 0.01 }),
        highlightPreserve: pm(0.55, { min: 0, max: 1, step: 0.01 }),
        thresholdMix: pm(0.32, { min: 0, max: 1, step: 0.01 }),
        thresholdFeather: pm(0.42, { min: 0, max: 1, step: 0.01 }),
        thresholdCenter: pm(0.52, { min: 0, max: 1, step: 0.01 }),
        tonerSaturation: pm(0.24, {
          min: 0,
          max: 1,
          step: 0.01,
          description:
            "1 = full color, 0 = grey toner (luminance-only). Stacks with midtone crush for a photocopy grey wash.",
        }),
      },
    },
    {
      id: "def-xf2-3",
      type: "uneven-contrast",
      label: "Uneven contrast",
      enabled: true,
      params: {
        unevenContrast: pm(0.22, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-4",
      type: "xerox-noise",
      label: "Xerox noise",
      enabled: true,
      params: {
        paperNoiseAmount: pm(0.2, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-5",
      type: "toner-speckling",
      label: "Toner speckling",
      enabled: true,
      params: {
        tonerTextureAmount: pm(0.14, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-6",
      type: "broken-scan-lines",
      label: "Broken scan lines",
      enabled: true,
      params: {
        scanLineProfile: pm("straight", {
          options: [...SCAN_LINE_PROFILE_OPTIONS],
          description:
            "Straight: horizontal bands only. Wavy: uses wobble/drift sliders. Broken: straight geometry with band dropout from breakup.",
        }),
        scanLineOpacity: pm(0.1, { min: 0, max: 1, step: 0.01 }),
        scanLineFrequency: pm(3, { min: 1, max: 20, step: 1 }),
        scanLineThickness: pm(2.5, {
          min: 0.2,
          max: 8,
          step: 0.1,
          unit: "px",
        }),
        scanLineBreakup: pm(0.4, { min: 0, max: 1, step: 0.01 }),
        scanLineWobble: pm(0, { min: 0, max: 1, step: 0.01 }),
        scanLineDrift: pm(0, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-7",
      type: "photocopy-streaks",
      label: "Photocopy streaks",
      enabled: true,
      params: {
        streakOpacity: pm(0.06, {
          min: 0,
          max: 1,
          step: 0.01,
          description:
            "Roller / transport streaks along the page (not the horizontal scan-line pass above).",
        }),
      },
    },
    {
      id: "def-xf2-8",
      type: "overexposed-whites",
      label: "Overexposed whites",
      enabled: true,
      params: {
        whiteClip: pm(0.04, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-9",
      type: "dirty-blacks",
      label: "Dirty blacks",
      enabled: true,
      params: {
        dustAmount: pm(0.09, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-10",
      type: "scratches-dust",
      label: "Scratches / dust",
      enabled: true,
      params: {
        scratchAmount: pm(0.06, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-xf2-11",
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

export const xeroxFade2Recipe = freezeOriginalRecipe(xeroxFade2RecipeDraft);
