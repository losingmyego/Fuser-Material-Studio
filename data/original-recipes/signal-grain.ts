import type { EffectDefinition, OriginalRecipe } from "@/schemas/recipe";
import type { JsonValue } from "@/schemas/json";

import { freezeOriginalRecipe } from "@/data/original-recipes/freeze-original-recipe";
import { pm } from "@/data/original-recipes/helpers";

const defaultParams: Record<string, JsonValue> = {
  contrast: 1.18,
  grainDigitalAmount: 0.32,
  grainScale: 2.2,
  scanLineOpacity: 0.14,
  scanLineFrequency: 2,
  scanLineThickness: 2,
  rgbShift: 0.004,
  sharpen: 0.2,
  noiseDirection: "horizontal",
  directionalNoiseAmount: 0.16,
  compressionAmount: 0.12,
  overlayOpacity: 0.1,
};

const signalGrainRecipeDraft = {
  id: "recipe-signal-grain",
  name: "Signal Grain",
  version: "1.0.0",
  description:
    "Aggressive digital noise field. Techno-signal interference — synthetic, electronic, unstable, computational, transmission artifact.",
  emotionalTone: "digital interference",
  recommendedUse: ["glitch", "transmission", "synthetic noise"],
  immutable: true,
  defaultParams,
  effectStack: [
    {
      id: "def-signal-1",
      type: "contrast-sharpening",
      label: "Contrast sharpening",
      enabled: true,
      params: {
        contrast: pm(1.18, { min: 0, max: 2, step: 0.01 }),
      },
    },
    {
      id: "def-signal-2",
      type: "digital-grain",
      label: "High-frequency digital grain",
      enabled: true,
      params: {
        grainDigitalAmount: pm(0.32, { min: 0, max: 1, step: 0.01 }),
        grainScale: pm(2.2, { min: 0.1, max: 10, step: 0.05 }),
      },
    },
    {
      id: "def-signal-3",
      type: "scan-lines",
      label: "Scan lines",
      enabled: true,
      params: {
        scanLineOpacity: pm(0.14, { min: 0, max: 1, step: 0.01 }),
        scanLineFrequency: pm(2, { min: 1, max: 20, step: 1 }),
        scanLineThickness: pm(2, { min: 0.2, max: 8, step: 0.1, unit: "px" }),
      },
    },
    {
      id: "def-signal-4",
      type: "compression-noise",
      label: "Compression noise",
      enabled: true,
      params: {
        compressionAmount: pm(0.12, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-signal-5",
      type: "rgb-shift",
      label: "RGB shift",
      enabled: true,
      params: {
        rgbShift: pm(0.004, { min: 0, max: 0.1, step: 0.0005 }),
      },
    },
    {
      id: "def-signal-6",
      type: "edge-sharpen",
      label: "Edge sharpening",
      enabled: true,
      params: {
        sharpen: pm(0.2, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-signal-7",
      type: "directional-noise",
      label: "Horizontal noise pattern",
      enabled: true,
      params: {
        noiseDirection: pm("horizontal", {
          options: ["none", "horizontal", "vertical", "radial"],
        }),
        directionalNoiseAmount: pm(0.16, { min: 0, max: 1, step: 0.01 }),
      },
    },
    {
      id: "def-signal-8",
      type: "technical-overlay",
      label: "Optional technical overlay",
      enabled: true,
      params: {
        overlayOpacity: pm(0.1, { min: 0, max: 1, step: 0.01 }),
      },
    },
  ] as EffectDefinition[],
} satisfies OriginalRecipe;

export const signalGrainRecipe = freezeOriginalRecipe(signalGrainRecipeDraft);
