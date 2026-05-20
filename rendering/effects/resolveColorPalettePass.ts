import type { JsonValue } from "@/schemas/json";

import {
  GRADIENT_MAP_CUSTOM_MODE,
  assertAuthoringGradientStops,
  gradientMapPresetIdFromString,
  parseHexColorSrgb01,
  type GradientMapPresetId,
  type GradientStopAuthoring,
} from "@/rendering/effects/gradientMapPresets";
import { effectMix, readOwnString } from "@/rendering/effects/paramUtils";
import { readImplementedStrictFiniteMap } from "@/rendering/effects/readImplementedStrictNumerics";
import {
  warnInvalidStrictRecipeStringParam,
  warnMissingStrictRecipeParam,
} from "@/rendering/effects/strictRecipeParamWarn";

/** Minimum separation between authored ramp positions (matches inspector sliders). */
const GRADIENT_CUSTOM_STOP_GAP = 0.01;
const GRADIENT_STOP_T_EPS = 1e-5;

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

type SrgbTriplet = readonly [number, number, number];

/**
 * Enforces color1Stop ≤ color3Stop ≤ color2Stop with a small minimum gap so GPU stops stay strictly
 * increasing and satisfy {@link assertAuthoringGradientStops}.
 */
function clampOrderedTripleStops01(
  raw1: number,
  raw3: number,
  raw2: number,
): readonly [number, number, number] {
  const G = GRADIENT_CUSTOM_STOP_GAP;
  let s1 = clamp01(raw1);
  let s3 = clamp01(raw3);
  let s2 = clamp01(raw2);
  if (s1 > s3) [s1, s3] = [s3, s1];
  if (s3 > s2) [s3, s2] = [s2, s3];
  if (s1 > s3) [s1, s3] = [s3, s1];
  for (let i = 0; i < 12; i++) {
    if (s3 < s1 + G) s3 = s1 + G;
    if (s2 < s3 + G) s2 = s3 + G;
    if (s3 > s2 - G) s3 = s2 - G;
    if (s1 > s3 - G) s1 = s3 - G;
    s1 = clamp01(s1);
    s3 = clamp01(s3);
    s2 = clamp01(s2);
  }
  if (s2 > 1) {
    s2 = 1;
    s3 = Math.min(s3, s2 - G);
    s1 = Math.min(s1, s3 - G);
  }
  if (s1 < 0) {
    s1 = 0;
    s3 = Math.max(s3, s1 + G);
    s2 = Math.max(s2, s3 + G);
  }
  s2 = Math.min(1, s2);
  s3 = Math.min(s2 - G, Math.max(s1 + G, s3));
  s1 = Math.max(0, Math.min(s3 - G, s1));
  return [s1, s3, s2];
}

function clampPairStops01(raw1: number, raw2: number): readonly [number, number] {
  const G = GRADIENT_CUSTOM_STOP_GAP;
  let s1 = clamp01(raw1);
  let s2 = clamp01(raw2);
  if (s1 > s2 - G) s1 = s2 - G;
  if (s2 < s1 + G) s2 = s1 + G;
  for (let i = 0; i < 8; i++) {
    if (s2 < s1 + G) s2 = s1 + G;
    if (s1 > s2 - G) s1 = s2 - G;
  }
  s1 = clamp01(s1);
  s2 = clamp01(Math.max(s1 + G, s2));
  if (s2 > 1) {
    s2 = 1;
    s1 = Math.min(s1, s2 - G);
  }
  return [Math.max(0, s1), s2];
}

function buildCustomThreeStopRamp(
  rgb1: SrgbTriplet,
  rgb3: SrgbTriplet,
  rgb2: SrgbTriplet,
  raw1: number,
  raw3: number,
  raw2: number,
): GradientStopAuthoring[] {
  const [a, m, b] = clampOrderedTripleStops01(raw1, raw3, raw2);
  const out: GradientStopAuthoring[] = [];
  const push = (t: number, srgb: SrgbTriplet) => {
    const tt = clamp01(t);
    const prev = out[out.length - 1];
    if (prev && tt <= prev.t + 1e-6) return;
    out.push({ t: tt, srgb: [...srgb] as [number, number, number] });
  };
  push(0, rgb1);
  if (a > GRADIENT_STOP_T_EPS) push(a, rgb1);
  push(m, rgb3);
  push(b, rgb2);
  if (b < 1 - GRADIENT_STOP_T_EPS) push(1, rgb2);
  assertAuthoringGradientStops(out, "custom gradient");
  return out;
}

function buildCustomTwoStopRamp(
  rgb1: SrgbTriplet,
  rgb2: SrgbTriplet,
  raw1: number,
  raw2: number,
): GradientStopAuthoring[] {
  const [a, b] = clampPairStops01(raw1, raw2);
  const out: GradientStopAuthoring[] = [];
  const push = (t: number, srgb: SrgbTriplet) => {
    const tt = clamp01(t);
    const prev = out[out.length - 1];
    if (prev && tt <= prev.t + 1e-6) return;
    out.push({ t: tt, srgb: [...srgb] as [number, number, number] });
  };
  push(0, rgb1);
  if (a > GRADIENT_STOP_T_EPS) push(a, rgb1);
  push(b, rgb2);
  if (b < 1 - GRADIENT_STOP_T_EPS) push(1, rgb2);
  assertAuthoringGradientStops(out, "custom gradient");
  return out;
}

export type GradientMapPassParams =
  | {
      mode: "preset";
      presetId: GradientMapPresetId;
      mapMix: number;
      mix: number;
    }
  | {
      mode: "custom";
      stops: readonly GradientStopAuthoring[];
      mapMix: number;
      mix: number;
    };

export type SpectralPalettePassParams = {
  spectralMix: number;
  lumaHue: number;
  chroma: number;
  mix: number;
};

export type ColorPaletteResolvedPass =
  | { kind: "gradientMap"; params: GradientMapPassParams }
  | { kind: "spectralPalette"; params: SpectralPalettePassParams };

export function resolveGradientMapPass(
  effectType: string,
  merged: Record<string, JsonValue>,
): ColorPaletteResolvedPass | null {
  if (effectType !== "gradient-map") return null;
  const finites = readImplementedStrictFiniteMap(effectType, merged);
  if (!finites) return null;

  const raw = readOwnString(merged, "gradientMap");
  if (raw === null) {
    warnMissingStrictRecipeParam(effectType, "gradientMap");
    return null;
  }
  const modeKey = raw.trim();

  const mapMix = Math.max(0, Math.min(1, finites.gradientMapMix));
  if (mapMix < 0.001) return null;

  const mix = effectMix(merged);

  if (modeKey === GRADIENT_MAP_CUSTOM_MODE) {
    const c1 = readOwnString(merged, "gradientMapColor1");
    const c2 = readOwnString(merged, "gradientMapColor2");
    const c3 = readOwnString(merged, "gradientMapColor3");
    if (c1 === null || c2 === null) {
      if (c1 === null) warnMissingStrictRecipeParam(effectType, "gradientMapColor1");
      if (c2 === null) warnMissingStrictRecipeParam(effectType, "gradientMapColor2");
      return null;
    }
    const rgb1 = parseHexColorSrgb01(c1);
    const rgb2 = parseHexColorSrgb01(c2);
    if (!rgb1) {
      warnInvalidStrictRecipeStringParam(effectType, "gradientMapColor1");
      return null;
    }
    if (!rgb2) {
      warnInvalidStrictRecipeStringParam(effectType, "gradientMapColor2");
      return null;
    }
    const c3trim = (c3 ?? "").trim();
    let stops: readonly GradientStopAuthoring[];
    if (c3trim === "") {
      stops = buildCustomTwoStopRamp(
        rgb1,
        rgb2,
        finites.gradientMapColor1Stop,
        finites.gradientMapColor2Stop,
      );
    } else {
      const rgb3 = parseHexColorSrgb01(c3trim);
      if (!rgb3) {
        warnInvalidStrictRecipeStringParam(effectType, "gradientMapColor3");
        return null;
      }
      stops = buildCustomThreeStopRamp(
        rgb1,
        rgb3,
        rgb2,
        finites.gradientMapColor1Stop,
        finites.gradientMapColor3Stop,
        finites.gradientMapColor2Stop,
      );
    }
    return {
      kind: "gradientMap",
      params: { mode: "custom", stops, mapMix, mix },
    };
  }

  const presetId = gradientMapPresetIdFromString(modeKey);
  if (presetId === null) {
    warnInvalidStrictRecipeStringParam(effectType, "gradientMap");
    return null;
  }

  return {
    kind: "gradientMap",
    params: {
      mode: "preset",
      presetId,
      mapMix,
      mix,
    },
  };
}

export function resolveSpectralPalettePass(
  effectType: string,
  merged: Record<string, JsonValue>,
): ColorPaletteResolvedPass | null {
  if (effectType !== "spectral-palette") return null;
  const finites = readImplementedStrictFiniteMap(effectType, merged);
  if (!finites) return null;

  const spectralMix = Math.max(0, Math.min(1, finites.spectralMix));
  if (spectralMix < 0.001) return null;

  const lumaHue = Math.max(-2, Math.min(2, finites.spectralLumaHue));
  const chroma = Math.max(0, Math.min(2, finites.spectralChroma));

  return {
    kind: "spectralPalette",
    params: {
      spectralMix,
      lumaHue,
      chroma,
      mix: effectMix(merged),
    },
  };
}
