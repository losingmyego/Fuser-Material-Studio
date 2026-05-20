/**
 * Canonical `gradient-map` preset registry: each id owns **color stops in TypeScript**; the fragment
 * shader only interpolates `uStopT` / `uStopRgb` (linear RGB). Adding a preset: extend
 * {@link GRADIENT_MAP_PRESET_IDS} and {@link GRADIENT_PRESET_DEFINITIONS} — no GLSL mode table.
 */

export const GRADIENT_MAP_PRESET_IDS = [
  "plasma",
  "linear",
  "heat",
  "spectral",
  "synthetic-bloom",
  "mono",
] as const;

export type GradientMapPresetId = (typeof GRADIENT_MAP_PRESET_IDS)[number];

/**
 * Canonical max gradient stops for **`gradient-map`**. Single source of truth: `gradientMapMaterial.ts`
 * **injects** this into the fragment shader as `#define MAX_GSTOPS` (do not duplicate a literal there).
 */
export const MAX_GRADIENT_STOPS = 32;

/** Authoring: display-referred sRGB channels in [0, 1] (converted to linear for GPU in material). */
export type GradientStopAuthoring = {
  readonly t: number;
  readonly srgb: readonly [number, number, number];
};

export type GradientPresetDefinition = {
  readonly label?: string;
  readonly stops: readonly GradientStopAuthoring[];
};

function smoothstepGlsl(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp3(
  u: readonly [number, number, number],
  v: readonly [number, number, number],
  w: number,
): [number, number, number] {
  return [
    u[0] + (v[0] - u[0]) * w,
    u[1] + (v[1] - u[1]) * w,
    u[2] + (v[2] - u[2]) * w,
  ];
}

/** Matches the previous GLSL plasma branch (smoothstep mix chain). */
function samplePlasmaSrgb(t: number): [number, number, number] {
  const c0: [number, number, number] = [0.05, 0.02, 0.42];
  const c1: [number, number, number] = [0.35, 0.06, 0.72];
  const c2: [number, number, number] = [0.92, 0.22, 0.12];
  const c3: [number, number, number] = [0.96, 0.92, 0.35];
  const a = smoothstepGlsl(0.0, 0.34, t);
  const b = smoothstepGlsl(0.33, 0.67, t);
  const c = smoothstepGlsl(0.66, 1.0, t);
  let x = lerp3(c0, c1, a);
  x = lerp3(x, c2, b);
  x = lerp3(x, c3, c);
  return x;
}

/** Matches the previous GLSL heat branch. */
function sampleHeatSrgb(t: number): [number, number, number] {
  const a: [number, number, number] = [0, 0, 0];
  const b: [number, number, number] = [0.65, 0.02, 0.02];
  const c: [number, number, number] = [0.98, 0.85, 0.15];
  const d: [number, number, number] = [1, 1, 1];
  const p = t * 3;
  if (p < 1) return lerp3(a, b, smoothstepGlsl(0, 1, p));
  if (p < 2) return lerp3(b, c, smoothstepGlsl(1, 2, p));
  return lerp3(c, d, smoothstepGlsl(2, 3, p));
}

/** HSV with h,s,v ∈ [0,1] → sRGB ∈ [0,1]. */
function hsvToSrgb01(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0:
      return [v, t, p];
    case 1:
      return [q, v, p];
    case 2:
      return [p, v, t];
    case 3:
      return [p, q, v];
    case 4:
      return [t, p, v];
    default:
      return [v, p, q];
  }
}

/** Matches previous `hsv2rgb(vec3(fract(t * 0.88 + 0.02), 0.78, 1.0))`. */
function sampleSpectralSrgb(t: number): [number, number, number] {
  const hue = ((t * 0.88 + 0.02) % 1 + 1) % 1;
  return hsvToSrgb01(hue, 0.78, 1);
}

function buildStopsFromSampler(
  stopCount: number,
  sampler: (t: number) => [number, number, number],
): readonly GradientStopAuthoring[] {
  if (stopCount < 2) throw new Error("gradient sampler needs at least 2 stops");
  const out: GradientStopAuthoring[] = [];
  const last = stopCount - 1;
  for (let i = 0; i < stopCount; i++) {
    const t = i / last;
    out.push({ t, srgb: sampler(t) });
  }
  return out;
}

export const GRADIENT_PRESET_DEFINITIONS = {
  plasma: {
    label: "Plasma",
    stops: buildStopsFromSampler(12, samplePlasmaSrgb),
  },
  linear: {
    stops: [
      { t: 0, srgb: [0.05, 0.08, 0.22] },
      { t: 1, srgb: [1, 0.96, 0.88] },
    ],
  },
  heat: {
    stops: buildStopsFromSampler(12, sampleHeatSrgb),
  },
  spectral: {
    stops: buildStopsFromSampler(24, sampleSpectralSrgb),
  },
  /**
   * Calibrated for the Synthetic Bloom recipe: cool luminance anchor in shadows, restrained mids,
   * warm peach/orange highlights — avoids a flat magenta mid-ramp compared to the plasma preset.
   */
  "synthetic-bloom": {
    label: "Synthetic Bloom (atmospheric)",
    stops: [
      { t: 0, srgb: [0.03, 0.08, 0.22] },
      { t: 0.1, srgb: [0.05, 0.12, 0.32] },
      { t: 0.22, srgb: [0.1, 0.16, 0.42] },
      { t: 0.35, srgb: [0.22, 0.24, 0.44] },
      { t: 0.44, srgb: [0.38, 0.32, 0.44] },
      { t: 0.52, srgb: [0.48, 0.36, 0.42] },
      { t: 0.6, srgb: [0.62, 0.42, 0.44] },
      { t: 0.7, srgb: [0.82, 0.52, 0.46] },
      { t: 0.8, srgb: [0.93, 0.62, 0.5] },
      { t: 0.9, srgb: [0.97, 0.76, 0.62] },
      { t: 1, srgb: [1, 0.93, 0.88] },
    ],
  },
  mono: {
    stops: [
      { t: 0, srgb: [0, 0, 0] },
      { t: 1, srgb: [1, 1, 1] },
    ],
  },
} as const satisfies Record<GradientMapPresetId, GradientPresetDefinition>;

/** User-authored hex ramp (see `gradientMapColor1` / `2` / `3` on `gradient-map`). */
export const GRADIENT_MAP_CUSTOM_MODE = "custom" as const;

/**
 * Strict string + UI dropdown: built-in presets plus {@link GRADIENT_MAP_CUSTOM_MODE}.
 * (Preset ids alone remain in {@link GRADIENT_MAP_PRESET_IDS}.)
 */
export const GRADIENT_MAP_MODE_OPTIONS = [
  ...GRADIENT_MAP_PRESET_IDS,
  GRADIENT_MAP_CUSTOM_MODE,
] as const;

export type GradientMapModeOption = (typeof GRADIENT_MAP_MODE_OPTIONS)[number];

/**
 * Parse `#RGB` or `#RRGGBB` (optional `#`) into display-referred sRGB channels in **[0, 1]**.
 * Returns `null` if invalid.
 */
export function parseHexColorSrgb01(input: string): [number, number, number] | null {
  const s = input.trim();
  if (!s.length) return null;
  const hex = s.startsWith("#") ? s.slice(1) : s;
  if (hex.length === 3) {
    if (!/^[0-9a-f]{3}$/i.test(hex)) return null;
    const r = parseInt(hex[0] + hex[0], 16) / 255;
    const g = parseInt(hex[1] + hex[1], 16) / 255;
    const b = parseInt(hex[2] + hex[2], 16) / 255;
    return [r, g, b];
  }
  if (hex.length === 6) {
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    return [r, g, b];
  }
  return null;
}

/**
 * Runtime / authoring stops for luminance ramp **[0, 1]** (same rules as built-in presets).
 */
export function assertAuthoringGradientStops(
  stops: readonly GradientStopAuthoring[],
  context: string,
): void {
  if (stops.length < 2) {
    throw new Error(`${context}: at least 2 stops required (got ${stops.length}).`);
  }
  if (stops.length > MAX_GRADIENT_STOPS) {
    throw new Error(
      `${context}: ${stops.length} stops exceeds MAX_GRADIENT_STOPS (${MAX_GRADIENT_STOPS}).`,
    );
  }
  for (let i = 0; i < stops.length; i++) {
    const { t, srgb } = stops[i];
    if (!Number.isFinite(t) || t < 0 || t > 1) {
      throw new Error(`${context}: stop ${i} t must be in [0,1], got ${t}.`);
    }
    for (let c = 0; c < 3; c++) {
      const ch = srgb[c];
      if (!Number.isFinite(ch) || ch < 0 || ch > 1) {
        throw new Error(`${context}: stop ${i} srgb[${c}] out of [0,1].`);
      }
    }
    if (i > 0 && stops[i].t <= stops[i - 1].t) {
      throw new Error(
        `${context}: stop positions must be strictly increasing (stop ${i - 1} t=${stops[i - 1].t}, stop ${i} t=${stops[i].t}).`,
      );
    }
  }
  const tFirst = stops[0].t;
  const tLast = stops[stops.length - 1].t;
  if (Math.abs(tFirst - 0) > 1e-6) {
    throw new Error(`${context}: first stop must be at t=0; got t=${tFirst}.`);
  }
  if (Math.abs(tLast - 1) > 1e-6) {
    throw new Error(`${context}: last stop must be at t=1; got t=${tLast}.`);
  }
}

export function gradientMapPresetIdFromString(trimmedId: string): GradientMapPresetId | null {
  if (!Object.prototype.hasOwnProperty.call(GRADIENT_PRESET_DEFINITIONS, trimmedId)) {
    return null;
  }
  return trimmedId as GradientMapPresetId;
}

/**
 * Presets define a **luminance ramp** over **[0, 1]** mapped to colors: at least two stops, strictly
 * increasing **t** in **[0, 1]**, first stop at **t = 0**, last at **t = 1** (epsilon 1e-6).
 */
function assertGradientStopsShape(def: GradientPresetDefinition, id: string): void {
  assertAuthoringGradientStops(def.stops, `Gradient preset "${id}"`);
}

function assertGradientMapPresetRegistry(): void {
  for (const id of GRADIENT_MAP_PRESET_IDS) {
    const def = GRADIENT_PRESET_DEFINITIONS[id];
    if (!def) {
      throw new Error(`GRADIENT_PRESET_DEFINITIONS missing "${id}".`);
    }
    assertGradientStopsShape(def, id);
  }
  const defKeys = Object.keys(GRADIENT_PRESET_DEFINITIONS) as GradientMapPresetId[];
  if (defKeys.length !== GRADIENT_MAP_PRESET_IDS.length) {
    throw new Error("GRADIENT_PRESET_DEFINITIONS key count must match GRADIENT_MAP_PRESET_IDS.");
  }
  const idSet = new Set<string>(GRADIENT_MAP_PRESET_IDS);
  for (const k of defKeys) {
    if (!idSet.has(k)) {
      throw new Error(`GRADIENT_PRESET_DEFINITIONS has extra key "${k}" not in GRADIENT_MAP_PRESET_IDS.`);
    }
  }
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertGradientMapPresetRegistry();
}
