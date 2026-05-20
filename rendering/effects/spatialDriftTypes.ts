/** Phase 4E spatial drift shader op ids — shared by `spatialDriftMaterial.ts` and `resolveSpatialDriftPass.ts`. */

export const SPATIAL_4E_OP_DISPLACE = 0;
export const SPATIAL_4E_OP_PIXEL_SORT = 1;
export const SPATIAL_4E_OP_PIXEL_STRETCH = 2;
export const SPATIAL_4E_OP_TEAR = 3;
export const SPATIAL_4E_OP_DIR_NOISE = 4;
export const SPATIAL_4E_OP_MISREG = 5;
export const SPATIAL_4E_OP_MIDTONE_PROT = 6;
/** Commit point for stack mask config (`spatialMaskStackState.ts`); shader passthrough (no pixel change). */
export const SPATIAL_4E_OP_MASK_CONFIGURE = 7;
export const SPATIAL_4E_OP_FEATHER_BLEND = 8;

export type Spatial4ePassParams = {
  op: number;
  mix: number;
  displacementAmount: number;
  displacementScale: number;
  horizontalTear: number;
  pixelSortAmount: number;
  pixelStretchAmount: number;
  directionalNoiseAmount: number;
  noiseDir: number;
  misregistrationX: number;
  misregistrationY: number;
  midtoneProtection: number;
  maskMode: number;
  maskTargetMode: number;
  maskThresholdLow: number;
  maskThresholdHigh: number;
  maskFeatherPx: number;
  featherBlendRadiusPx: number;
  featherBlendMix: number;
};
