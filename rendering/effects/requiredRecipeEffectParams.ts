/**
 * Canonical strict param registries for **implemented** recipe processors (Phase 4A–4F).
 *
 * - **Numeric:** every listed key must be an **own** property on merged params with a **finite** number,
 *   or the pass no-ops (see `readOwnFiniteNumber` in resolvers).
 * - **String:** own string matching **allowed** (paper blend mode, Phase 4E mask / noise direction); validation mirrors this.
 * - **4C handlers:** `PHASE_4C_HANDLERS` in `resolveDegradationPass.ts` must stay aligned with
 *   {@link PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS}.
 * - **4D relief handlers:** `PHASE_4D_RELIEF_HANDLERS` in `resolveReliefPass.ts` must stay aligned with
 *   {@link PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS} (same parity pattern as 4C).
 * - **4E spatial handlers:** `PHASE_4E_SPATIAL_HANDLERS` in `resolveSpatialDriftPass.ts` must stay aligned with
 *   {@link PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS}.
 * - **4F gradient presets:** canonical ids + color stops in `gradientMapPresets.ts` (`GRADIENT_PRESET_DEFINITIONS`); `gradientMapMaterial.ts` uploads stops as uniforms and uses generic interpolation only.
 * - **Recipe catalog aliases:** some stack `type` strings expand before dispatch — see
 *   `recipeCatalogEffectAliases.ts` and `RECIPE_CATALOG_ALIASES.md` (not a numbered phase).
 *
 * {@link IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS} is the union used by **validation** and should match
 * resolver expectations for every **implemented** effect type.
 */

export const PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  "reduced-fidelity": ["pixelationSize"],
  "pixelation-pass": ["pixelationSize"],
  "color-quantize": ["quantizeColors"],
  "quantize-pass": ["quantizeColors"],
  "dither-pass": ["ditherAmount", "ditherLevels"],
  "localized-dither": ["ditherAmount", "ditherLevels"],
  "edge-sharpen": ["sharpen"],
  "jpeg-artifacts": ["jpegArtifacts"],
  "edge-instability": ["edgeInstability"],
  "photocopy-streaks": ["streakOpacity"],
  "uneven-contrast": ["unevenContrast"],
  "scratches-dust": ["scratchAmount"],
} as const;

/** Same types as keys of {@link PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS}. */
export const PHASE_4C_DEGRADATION_EFFECT_TYPES: ReadonlySet<string> = new Set(
  Object.keys(PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS),
);

export function getPhase4cStrictOwnFiniteNumericKeys(
  effectType: string,
): readonly string[] | undefined {
  return PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS[effectType];
}

/** Paper / faint paper: blend mode must be one of these (matches catalog `pm` options). */
export const PAPER_TEXTURE_BLEND_MODE_OPTIONS = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "soft-light",
] as const;

/** Mask type strings for `luminance-spatial-mask` (catalog + shader `maskWeightRaw`). */
export const PHASE_4E_MASK_TYPE_OPTIONS = [
  "none",
  "luminance",
  "alpha",
  "radial",
  "linear",
  "noise",
] as const;

/** Mask target strings (highlights/shadows/midtones/custom + lights/darks aliases). */
export const PHASE_4E_MASK_TARGET_OPTIONS = [
  "highlights",
  "shadows",
  "midtones",
  "custom",
  "lights",
  "darks",
] as const;

/** Directional-noise catalog strings (`none` is valid data but the pass no-ops when mapped to dir 0). */
export const PHASE_4E_NOISE_DIRECTION_OPTIONS = [
  "none",
  "horizontal",
  "vertical",
  "radial",
] as const;

/** `broken-scan-lines` scan geometry: straight (default), wavy phase, or broken band dropout. */
export const SCAN_LINE_PROFILE_OPTIONS = ["straight", "wavy", "broken"] as const;

import {
  GRADIENT_MAP_MODE_OPTIONS,
  GRADIENT_MAP_PRESET_IDS,
  GRADIENT_PRESET_DEFINITIONS,
  MAX_GRADIENT_STOPS,
  gradientMapPresetIdFromString,
  type GradientMapModeOption,
  type GradientMapPresetId,
} from "@/rendering/effects/gradientMapPresets";

export {
  GRADIENT_MAP_MODE_OPTIONS,
  GRADIENT_MAP_PRESET_IDS,
  GRADIENT_PRESET_DEFINITIONS,
  MAX_GRADIENT_STOPS,
  gradientMapPresetIdFromString,
  type GradientMapModeOption,
  type GradientMapPresetId,
};

/**
 * Phase 4F color / palette (luminance gradient + synthetic spectral tint).
 * {@link IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS} must include these rows by spread only.
 */
export const PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  "gradient-map": [
    "gradientMapMix",
    "gradientMapColor1Stop",
    "gradientMapColor3Stop",
    "gradientMapColor2Stop",
  ],
  "spectral-palette": ["spectralMix", "spectralLumaHue", "spectralChroma"],
} as const;

export type Phase4fColorPaletteEffectType =
  keyof typeof PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS;

export const PHASE_4F_COLOR_PALETTE_EFFECT_TYPES: ReadonlySet<string> = new Set(
  Object.keys(PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS),
);

export function getPhase4fColorPaletteStrictOwnFiniteNumericKeys(
  effectType: string,
): readonly string[] | undefined {
  return PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS[effectType];
}

export type ImplementedStrictStringRule = {
  key: string;
  allowed: readonly string[];
};

export const IMPLEMENTED_EFFECT_STRICT_STRING_KEYS: Readonly<
  Partial<Record<string, readonly ImplementedStrictStringRule[]>>
> = {
  "paper-texture": [
    {
      key: "paperTextureBlendMode",
      allowed: PAPER_TEXTURE_BLEND_MODE_OPTIONS,
    },
  ],
  "paper-texture-faint": [
    {
      key: "paperTextureBlendMode",
      allowed: PAPER_TEXTURE_BLEND_MODE_OPTIONS,
    },
  ],
  "luminance-spatial-mask": [
    { key: "maskType", allowed: PHASE_4E_MASK_TYPE_OPTIONS },
    { key: "maskTarget", allowed: PHASE_4E_MASK_TARGET_OPTIONS },
  ],
  "directional-noise": [
    { key: "noiseDirection", allowed: PHASE_4E_NOISE_DIRECTION_OPTIONS },
  ],
  "gradient-map": [{ key: "gradientMap", allowed: GRADIENT_MAP_MODE_OPTIONS }],
  "broken-scan-lines": [
    {
      key: "scanLineProfile",
      allowed: SCAN_LINE_PROFILE_OPTIONS,
    },
  ],
};

/**
 * Phase 4D relief / emboss catalog: **strict own numeric keys** only (same contract as Phase 4C).
 * {@link IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS} must include these rows by spread — do not duplicate.
 * Handler parity: `PHASE_4D_RELIEF_HANDLERS` in `resolveReliefPass.ts` (dev-asserted).
 */
export const PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  "height-map": ["heightMapBlur", "surfaceNoise"],
  "recessed-height-map": ["heightMapBlur", "surfaceNoise"],
  "directional-lighting": ["lightAngle", "embossIntensity"],
  "reversed-lighting": ["lightAngle", "debossIntensity"],
  "raised-highlight": ["highlightAmount", "bevelWidth"],
  "contour-shadow": ["shadowAmount", "bevelWidth"],
  "softened-contour": ["shadowSoftness"],
  "edge-beveling": ["bevelWidth"],
  "ambient-occlusion-pass": ["ambientOcclusion"],
  "ambient-shadowing": ["ambientShadow"],
  "surface-noise-pass": ["surfaceNoise"],
} as const;

/** Keys of {@link PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS} — use for handler map typing. */
export type Phase4dReliefEffectType = keyof typeof PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS;

export const PHASE_4D_RELIEF_EFFECT_TYPES: ReadonlySet<string> = new Set(
  Object.keys(PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS),
);

export function getPhase4dReliefStrictOwnFiniteNumericKeys(
  effectType: string,
): readonly string[] | undefined {
  return PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS[effectType];
}

/**
 * Phase 4E spatial drift / displacement / mask catalog: strict own numeric keys only.
 * {@link IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS} must include these rows by spread — do not duplicate.
 * Handler parity: `PHASE_4E_SPATIAL_HANDLERS` in `resolveSpatialDriftPass.ts` (dev-asserted).
 */
export const PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  "displacement-warp": ["displacementAmount", "displacementScale"],
  "raster-displacement": ["displacementAmount", "displacementScale"],
  "pixel-sort": ["pixelSortAmount"],
  "pixel-stretch": ["pixelStretchAmount"],
  "raster-tear": ["horizontalTear"],
  "horizontal-tearing": ["horizontalTear"],
  "directional-noise": ["directionalNoiseAmount"],
  "misregistration-drift": ["misregistrationX", "misregistrationY"],
  "midtone-protection": ["midtoneProtection"],
  "luminance-spatial-mask": ["maskThresholdLow", "maskThresholdHigh", "maskFeather"],
  "feathered-mask-blend": ["featherBlendRadiusPx", "featherBlendMix"],
} as const;

/** Keys of {@link PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS} — use for handler map typing. */
export type Phase4eSpatialEffectType =
  keyof typeof PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS;

export const PHASE_4E_SPATIAL_EFFECT_TYPES: ReadonlySet<string> = new Set(
  Object.keys(PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS),
);

export function getPhase4eSpatialStrictOwnFiniteNumericKeys(
  effectType: string,
): readonly string[] | undefined {
  return PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS[effectType];
}

/**
 * Phase 4F optical / bloom / lens / vignette: strict own numeric keys only.
 * {@link IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS} must include these rows by spread — do not duplicate.
 * Handler parity: `PHASE_4F_OPTICAL_HANDLERS` in `resolveOpticalPass.ts` (dev-asserted).
 */
export const PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  "highlight-bloom": ["bloomAmount", "highlightGlow", "bloomThreshold", "bloomBlurRadiusPx"],
  "faint-bloom": ["bloomAmount", "bloomThreshold", "bloomBlurRadiusPx", "bloomKnee"],
  "lens-diffusion": ["diffusion", "diffusionRadiusPx"],
  "subtle-vignette": ["vignetteIntensity", "vignetteRadius", "vignetteSoftness"],
} as const;

export type Phase4fOpticalEffectType =
  keyof typeof PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS;

export const PHASE_4F_OPTICAL_EFFECT_TYPES: ReadonlySet<string> = new Set(
  Object.keys(PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS),
);

export function getPhase4fOpticalStrictOwnFiniteNumericKeys(
  effectType: string,
): readonly string[] | undefined {
  return PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS[effectType];
}

/**
 * All implemented processor types that require strict **numeric** own params (includes Phase 4C).
 */
export const IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  ...PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS,

  // Phase 4A tonal
  "contrast-compression": ["contrast", "whiteCompression"],
  "saturation-reduction": ["saturation"],
  "lifted-blacks": ["blackLift"],
  "monochrome-grain": ["grainAmount", "grainScale"],
  "contrast-sharpening": ["contrast"],
  "low-contrast-tonal": ["contrast"],
  "midtone-contrast": ["contrast"],
  "balanced-contrast": ["contrast"],
  "low-detail-soft": ["contrast", "saturation"],
  "compressed-highlights": ["highlightCompression"],
  "midtone-crushing": ["contrast", "blackCrush"],
  "soft-threshold": ["thresholdSoft"],
  "xerox-tonal-map": [
    "shadowCrush",
    "midtoneCrush",
    "highlightPreserve",
    "thresholdMix",
    "thresholdFeather",
    "thresholdCenter",
    "tonerSaturation",
  ],
  "overexposed-whites": ["whiteClip"],
  "tonal-brightness": ["brightness"],
  "tonal-exposure": ["exposure"],

  // Phase 4B blur
  "soft-blur": ["blurRadius"],
  "blur-pass": ["blurRadius"],

  // Phase 4B grain
  "digital-grain": ["grainDigitalAmount", "grainScale"],
  "compression-noise": ["compressionAmount"],
  "compression-artifacts": ["compressionArtifacts"],
  "soft-grain": ["grainSoftAmount"],
  "smooth-noise-pass": ["smoothNoise"],
  "xerox-noise": ["paperNoiseAmount"],
  "toner-speckling": ["tonerTextureAmount"],
  "dirty-blacks": ["dustAmount"],

  // Phase 4B scanlines / RGB / paper (opacity; blend string separate)
  "scan-lines": ["scanLineOpacity", "scanLineFrequency", "scanLineThickness"],
  "broken-scan-lines": [
    "scanLineOpacity",
    "scanLineFrequency",
    "scanLineThickness",
    "scanLineBreakup",
    "scanLineWobble",
    "scanLineDrift",
  ],
  "rgb-shift": ["rgbShift"],
  "rgb-offset": ["rgbShift"],
  "rgb-drift": ["rgbShift"],
  "chromatic-haze": ["chromaticAberration"],
  "paper-texture": ["paperTextureOpacity"],
  "paper-texture-faint": ["paperTextureOpacity"],
  "technical-overlay": ["overlayOpacity"],

  // Catalog aliases — expanded in `recipeCatalogEffectAliases.ts` before dispatch (see RECIPE_CATALOG_ALIASES.md).
  // highlight-glow: compatibility only (imports / saved styles); not on nine originals — maps to highlight-bloom.
  "highlight-glow": PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS["highlight-bloom"],
  "warped-alignment": ["misalignment", "warpAmount", "warpToMisregistrationScale"],

  ...PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS,

  ...PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS,

  ...PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS,

  ...PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS,
};

export function getImplementedStrictNumericKeys(
  effectType: string,
): readonly string[] | undefined {
  return IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS[effectType];
}

export function getImplementedStrictStringRules(
  effectType: string,
): readonly ImplementedStrictStringRule[] | undefined {
  return IMPLEMENTED_EFFECT_STRICT_STRING_KEYS[effectType];
}

export function assertPhase4cStrictRegistryShape(): void {
  for (const [type, keys] of Object.entries(PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS)) {
    if (!keys.length) {
      throw new Error(`Phase 4C registry: "${type}" must list at least one strict numeric key.`);
    }
    if (!PHASE_4C_DEGRADATION_EFFECT_TYPES.has(type)) {
      throw new Error(`Phase 4C registry: internal set missing "${type}".`);
    }
  }
  if (PHASE_4C_DEGRADATION_EFFECT_TYPES.size !== Object.keys(PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS).length) {
    throw new Error("Phase 4C registry: PHASE_4C_DEGRADATION_EFFECT_TYPES size mismatch.");
  }
}

/**
 * **Dev:** `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS` must include Phase 4D rows only via
 * `...PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS` so validation and handlers share one array ref per type.
 */
export function assertPhase4dReliefRegistryMergedIntoImplemented(): void {
  for (const type of Object.keys(
    PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS,
  ) as Phase4dReliefEffectType[]) {
    const reg = PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS[type];
    const merged = IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS[type];
    if (merged !== reg) {
      throw new Error(
        `Phase 4D relief: IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS["${type}"] must be the same array reference as PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS["${type}"] — use spread (…PHASE_4D_RELIEF_STRICT_OWN_FINITE_NUMERIC_KEYS) in IMPLEMENTED.`,
      );
    }
  }
}

/**
 * **Dev:** `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS` must include Phase 4E rows only via
 * `...PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS` so validation and handlers share one array ref per type.
 */
export function assertPhase4eSpatialRegistryMergedIntoImplemented(): void {
  for (const type of Object.keys(
    PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS,
  ) as Phase4eSpatialEffectType[]) {
    const reg = PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS[type];
    const merged = IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS[type];
    if (merged !== reg) {
      throw new Error(
        `Phase 4E spatial: IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS["${type}"] must be the same array reference as PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS["${type}"] — use spread (…PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS) in IMPLEMENTED.`,
      );
    }
  }
}

/**
 * **Dev:** `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS` must include Phase 4F rows only via
 * `...PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS` so validation and handlers share one array ref per type.
 */
export function assertPhase4fOpticalRegistryMergedIntoImplemented(): void {
  for (const type of Object.keys(
    PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS,
  ) as Phase4fOpticalEffectType[]) {
    const reg = PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS[type];
    const merged = IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS[type];
    if (merged !== reg) {
      throw new Error(
        `Phase 4F optical: IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS["${type}"] must be the same array reference as PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS["${type}"] — use spread (…PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS) in IMPLEMENTED.`,
      );
    }
  }
}

/**
 * **Dev:** `IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS` must include Phase 4F color/palette rows only via
 * `...PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS`.
 */
export function assertPhase4fColorPaletteRegistryMergedIntoImplemented(): void {
  for (const type of Object.keys(
    PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS,
  ) as Phase4fColorPaletteEffectType[]) {
    const reg = PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS[type];
    const merged = IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS[type];
    if (merged !== reg) {
      throw new Error(
        `Phase 4F color/palette: IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS["${type}"] must be the same array reference as PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS["${type}"] — use spread (…PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS) in IMPLEMENTED.`,
      );
    }
  }
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertPhase4cStrictRegistryShape();
  assertPhase4dReliefRegistryMergedIntoImplemented();
  assertPhase4eSpatialRegistryMergedIntoImplemented();
  assertPhase4fOpticalRegistryMergedIntoImplemented();
  assertPhase4fColorPaletteRegistryMergedIntoImplemented();
  for (const [fx, keys] of Object.entries(IMPLEMENTED_EFFECT_STRICT_NUMERIC_KEYS)) {
    if (!keys.length) {
      throw new Error(`Implemented strict registry: "${fx}" must list at least one numeric key.`);
    }
    const c4 = PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS[fx];
    if (c4) {
      const a = [...c4].sort().join(",");
      const b = [...keys].sort().join(",");
      if (a !== b) {
        throw new Error(
          `Implemented strict registry: Phase 4C keys for "${fx}" must match PHASE_4C_STRICT_OWN_FINITE_NUMERIC_KEYS.`,
        );
      }
    }
    const e4 = PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS[fx];
    if (e4) {
      const a = [...e4].sort().join(",");
      const b = [...keys].sort().join(",");
      if (a !== b) {
        throw new Error(
          `Implemented strict registry: Phase 4E keys for "${fx}" must match PHASE_4E_SPATIAL_STRICT_OWN_FINITE_NUMERIC_KEYS.`,
        );
      }
    }
    const f4 = PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS[fx];
    if (f4) {
      const a = [...f4].sort().join(",");
      const b = [...keys].sort().join(",");
      if (a !== b) {
        throw new Error(
          `Implemented strict registry: Phase 4F optical keys for "${fx}" must match PHASE_4F_OPTICAL_STRICT_OWN_FINITE_NUMERIC_KEYS.`,
        );
      }
    }
    const fc = PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS[fx];
    if (fc) {
      const a = [...fc].sort().join(",");
      const b = [...keys].sort().join(",");
      if (a !== b) {
        throw new Error(
          `Implemented strict registry: Phase 4F color/palette keys for "${fx}" must match PHASE_4F_COLOR_PALETTE_STRICT_OWN_FINITE_NUMERIC_KEYS.`,
        );
      }
    }
  }
}
