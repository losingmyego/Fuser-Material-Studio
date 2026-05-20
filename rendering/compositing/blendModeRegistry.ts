import type { BlendMode } from "@/schemas/blend-mode";

/**
 * Whether a blend mode is evaluated in the Fuser composite shader (`fuserCompositeBlendShader.ts`) or shown as a warning pattern.
 * @see rendering/compositing/FUSER_BLEND_SPEC.md
 */
export type BlendCompositingStatus = "fuser-shader" | "unsupported-warning";

export const BLEND_MODE_COMPOSITING_STATUS: Record<
  BlendMode,
  BlendCompositingStatus
> = {
  normal: "fuser-shader",
  multiply: "fuser-shader",
  screen: "fuser-shader",
  overlay: "fuser-shader",
  darken: "fuser-shader",
  lighten: "fuser-shader",
  "color-dodge": "fuser-shader",
  "color-burn": "fuser-shader",
  "hard-light": "fuser-shader",
  "soft-light": "fuser-shader",
  difference: "fuser-shader",
  exclusion: "fuser-shader",
  add: "fuser-shader",
  hue: "unsupported-warning",
  saturation: "unsupported-warning",
  color: "unsupported-warning",
  luminosity: "unsupported-warning",
};
