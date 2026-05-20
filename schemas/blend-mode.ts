/** CSS `mix-blend-mode` values used for compositing. */
export type BlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "color-burn"
  | "hard-light"
  | "soft-light"
  | "difference"
  | "exclusion"
  /** Clamped linear add: `min(Cb+Cs,1)` in linear RGB — see `FUSER_BLEND_SPEC.md`. Not CSS `plus-lighter`. */
  | "add"
  | "hue"
  | "saturation"
  | "color"
  | "luminosity";

/** Stable ordering for inspector select controls. */
export const BLEND_MODE_OPTIONS: readonly BlendMode[] = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "hard-light",
  "soft-light",
  "difference",
  "exclusion",
  "add",
  "hue",
  "saturation",
  "color",
  "luminosity",
] as const;
