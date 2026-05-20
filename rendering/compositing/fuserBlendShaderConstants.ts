/**
 * Fuser-native blend shader uniform indices.
 * Must stay in sync with `fuserCompositeBlendShader.ts`.
 */
export const FUSER_BLEND_SHADER = {
  normal: 0,
  multiply: 1,
  screen: 2,
  overlay: 3,
  softLight: 4,
  hardLight: 5,
  lighten: 6,
  darken: 7,
  difference: 8,
  exclusion: 9,
  colorDodge: 10,
  colorBurn: 11,
  add: 12,
  /** HSL / non-separable modes: magenta warning pattern (not silent normal). */
  unsupported: 100,
} as const;

export type FuserBlendShaderIndex =
  (typeof FUSER_BLEND_SHADER)[keyof typeof FUSER_BLEND_SHADER];
