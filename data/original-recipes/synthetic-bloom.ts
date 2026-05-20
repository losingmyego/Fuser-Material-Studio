import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";
import { GRADIENT_MAP_MODE_OPTIONS } from "@/rendering/effects/gradientMapPresets";

/**
 * Synthetic Bloom default balance (calibration):
 * - **Gradient map** — atmospheric cool→warm remap; strength stays moderate so it tints mood without
 *   painting the frame (avoids a dominant magenta/purple wash from an over-strong map + spectral stack).
 * - **Spectral palette** — light touch: luma-modulated hue / chroma for “synthetic” separation, not
 *   uniform magenta fog; mix and chroma stay conservative.
 * - **Highlight bloom** — higher threshold, slightly smaller knee so glow is **highlight-led**; blur
 *   radius modest so halos read as light, not a flat veiling wash.
 * - **Lens diffusion** — softens without erasing facial structure; radius and mix pulled back vs heavy TV blur.
 * - **Grain + smooth noise** — subtle, smooth texture only; not heavy grit.
 */
const defaultParams: Record<string, JsonValue> = {
  bloomAmount: 0.28,
  blurRadius: 2.5,
  gradientMap: "custom",
  /** Shadow anchor (matches former `synthetic-bloom` preset first stop). */
  gradientMapColor1: "#081438",
  /** Highlight anchor (matches former preset last stop). */
  gradientMapColor2: "#FFEDE0",
  /** Default mid anchor for a 3-stop ramp; clear for two colors only (mid stop slider hidden). */
  gradientMapColor3: "#6B7FA8",
  /** Normalized ramp positions (0 = shadows, 1 = highlights); order is color1 → color3 → color2. */
  gradientMapColor1Stop: 0,
  gradientMapColor3Stop: 0.5,
  gradientMapColor2Stop: 1,
  gradientMapMix: 0.42,
  spectralMix: 0.2,
  spectralLumaHue: 0.42,
  spectralChroma: 0.26,
  grainSoftAmount: 0.028,
  chromaticAberration: 0.002,
  highlightGlow: 0.14,
  bloomThreshold: 0.72,
  bloomBlurRadiusPx: 10,
  contrast: 0.98,
  saturation: 1.04,
  diffusion: 0.1,
  diffusionRadiusPx: 14,
  smoothNoise: 0.035,
};

const syntheticBloomRecipeDraft = {
  id: "recipe-synthetic-bloom",
  name: "Synthetic Bloom",
  version: "1.0.3",
  description:
    "Dream-state synthetic light — luminous, cinematic, emotionally diffuse; atmospheric gradient remap (cool shadows / warm highlights), light spectral split, highlight-led bloom, gentle diffusion and grain.",
  emotionalTone: "synthetic glow",
  recommendedUse: ["bloom", "haze", "diffusion"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-sb-1",
      type: "low-detail-soft",
      label: "Low-detail soft imagery",
      enabled: true,
      params: {
        contrast: pm(0.98, { min: 0, max: 2, step: 0.01 }),
        saturation: pm(1.04, { min: 0, max: 2, step: 0.01 }),
      },
    },
    {
      id: "def-sb-2",
      type: "blur-pass",
      label: "Blur",
      enabled: true,
      params: {
        blurRadius: pm(2.5, { min: 0, max: 40, step: 0.1, unit: "px" }),
      },
    },
    {
      id: "def-sb-3",
      type: "gradient-map",
      label: "Gradient map",
      enabled: true,
      params: {
        gradientMap: pm("custom", {
          options: [...GRADIENT_MAP_MODE_OPTIONS],
          description:
            "Built-in luminance presets, or `custom` to drive the ramp with hex colors below.",
        }),
        gradientMapMix: pm(0.42, { min: 0, max: 1, step: 0.01 }),
        gradientMapColor1: pm("#081438", {
          description:
            "Low-luma color when `gradientMap` is `custom`. Accepts `#RGB` or `#RRGGBB` (optional `#`).",
        }),
        gradientMapColor2: pm("#FFEDE0", {
          description:
            "High-luma color for a 2-stop ramp, or the highlight end when color 3 is set.",
        }),
        gradientMapColor3: pm("#6B7FA8", {
          description:
            "Optional mid-luma hex for a 3-stop ramp (placed at `gradientMapColor3Stop`). Leave empty for two colors only.",
        }),
        gradientMapColor1Stop: pm(0, {
          min: 0,
          max: 1,
          step: 0.01,
          unit: "%",
          description:
            "Custom ramp: shadow color stop position (normalized 0–1, shown as %). Must stay ≤ mid and highlight stops.",
        }),
        gradientMapColor3Stop: pm(0.5, {
          min: 0,
          max: 1,
          step: 0.01,
          unit: "%",
          description:
            "Custom ramp: mid color stop position (shown as %). Only used when `gradientMapColor3` is non-empty.",
        }),
        gradientMapColor2Stop: pm(1, {
          min: 0,
          max: 1,
          step: 0.01,
          unit: "%",
          description:
            "Custom ramp: highlight color stop position (shown as %). Must stay ≥ shadow and mid stops.",
        }),
      },
    },
    {
      id: "def-sb-4",
      type: "spectral-palette",
      label: "Spectral palette",
      enabled: true,
      params: {
        spectralMix: pm(0.2, { min: 0, max: 1, step: 0.01 }),
        spectralLumaHue: pm(0.42, { min: -1, max: 1, step: 0.01 }),
        spectralChroma: pm(0.26, { min: 0, max: 1.2, step: 0.01 }),
      },
    },
    {
      id: "def-sb-5",
      type: "highlight-bloom",
      label: "Highlight bloom",
      enabled: true,
      params: {
        bloomAmount: pm(0.28, { min: 0, max: 1, step: 0.01 }),
        highlightGlow: pm(0.14, { min: 0, max: 1, step: 0.01 }),
        bloomThreshold: pm(0.72, { min: 0, max: 1, step: 0.01 }),
        bloomBlurRadiusPx: pm(10, { min: 0.2, max: 80, step: 0.5, unit: "px" }),
      },
    },
    {
      id: "def-sb-6",
      type: "lens-diffusion",
      label: "Lens diffusion",
      enabled: true,
      params: {
        diffusion: pm(0.1, { min: 0, max: 1, step: 0.01 }),
        diffusionRadiusPx: pm(14, { min: 0.2, max: 120, step: 0.5, unit: "px" }),
      },
    },
    {
      id: "def-sb-7",
      type: "chromatic-haze",
      label: "Chromatic haze",
      enabled: true,
      params: {
        chromaticAberration: pm(0.002, { min: 0, max: 0.1, step: 0.0005 }),
      },
    },
    {
      id: "def-sb-8",
      type: "soft-grain",
      label: "Soft grain",
      enabled: true,
      params: {
        grainSoftAmount: pm(0.028, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-sb-9",
      type: "smooth-noise-pass",
      label: "Smooth noise",
      enabled: true,
      params: {
        smoothNoise: pm(0.035, { min: 0, max: 1, step: 0.01 }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const syntheticBloomRecipe = freezeOriginalRecipe(syntheticBloomRecipeDraft);
