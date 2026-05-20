import * as THREE from "three";

import { TONAL_EFFECT_FRAGMENT_SHADER } from "@/rendering/effects/tonal/tonalFragmentShader";
import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

export type TonalUniformSet = {
  uContrast: number;
  uSaturation: number;
  uBrightness: number;
  /** EV-style: linear `c *= pow(2, exposure)`; 0 is identity. */
  uExposure: number;
  uBlackLift: number;
  uGrayscale: number;
  /** Luma noise in linear space (monochrome-grain and similar). */
  uFilmGrain: number;
  uFilmGrainScale: number;
  uThresholdCenter: number;
  uThresholdMix: number;
  uWhiteCompression: number;
  uWhiteClip: number;
  uHighlightCompression: number;
  uBlackCrush: number;
  /** Xerox tonal map (`xerox-tonal-map`); all zero disables the block in the shader. */
  uXeroShadowCrush: number;
  uXeroMidtoneCrush: number;
  uXeroHighlightPreserve: number;
  uXeroThresholdMix: number;
  uXeroThresholdFeather: number;
  uXeroThresholdCenter: number;
  /** 1 = full color, 0 = toner grey (luminance-only). */
  uTonerSaturation: number;
  uMix: number;
};

export function neutralTonalUniforms(): TonalUniformSet {
  return {
    uContrast: 1,
    uSaturation: 1,
    uBrightness: 0,
    uExposure: 0,
    uBlackLift: 0,
    uGrayscale: 0,
    uFilmGrain: 0,
    uFilmGrainScale: 1,
    uThresholdCenter: 0.5,
    uThresholdMix: 0,
    uWhiteCompression: 0,
    uWhiteClip: 0,
    uHighlightCompression: 0,
    uBlackCrush: 0,
    uXeroShadowCrush: 0,
    uXeroMidtoneCrush: 0,
    uXeroHighlightPreserve: 0,
    uXeroThresholdMix: 0,
    uXeroThresholdFeather: 0.15,
    uXeroThresholdCenter: 0.5,
    uTonerSaturation: 1,
    uMix: 1,
  };
}

export function createTonalEffectMaterial(): THREE.ShaderMaterial {
  const nu = neutralTonalUniforms();
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uContrast: { value: nu.uContrast },
      uSaturation: { value: nu.uSaturation },
      uBrightness: { value: nu.uBrightness },
      uExposure: { value: nu.uExposure },
      uBlackLift: { value: nu.uBlackLift },
      uGrayscale: { value: nu.uGrayscale },
      uFilmGrain: { value: nu.uFilmGrain },
      uFilmGrainScale: { value: nu.uFilmGrainScale },
      uThresholdCenter: { value: nu.uThresholdCenter },
      uThresholdMix: { value: nu.uThresholdMix },
      uWhiteCompression: { value: nu.uWhiteCompression },
      uWhiteClip: { value: nu.uWhiteClip },
      uHighlightCompression: { value: nu.uHighlightCompression },
      uBlackCrush: { value: nu.uBlackCrush },
      uXeroShadowCrush: { value: nu.uXeroShadowCrush },
      uXeroMidtoneCrush: { value: nu.uXeroMidtoneCrush },
      uXeroHighlightPreserve: { value: nu.uXeroHighlightPreserve },
      uXeroThresholdMix: { value: nu.uXeroThresholdMix },
      uXeroThresholdFeather: { value: nu.uXeroThresholdFeather },
      uXeroThresholdCenter: { value: nu.uXeroThresholdCenter },
      uTonerSaturation: { value: nu.uTonerSaturation },
      uMix: { value: nu.uMix },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: TONAL_EFFECT_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    transparent: false,
  });
}

export function applyTonalUniforms(
  material: THREE.ShaderMaterial,
  u: TonalUniformSet,
): void {
  material.uniforms.uContrast.value = u.uContrast;
  material.uniforms.uSaturation.value = u.uSaturation;
  material.uniforms.uBrightness.value = u.uBrightness;
  material.uniforms.uExposure.value = u.uExposure;
  material.uniforms.uBlackLift.value = u.uBlackLift;
  material.uniforms.uGrayscale.value = u.uGrayscale;
  material.uniforms.uFilmGrain.value = u.uFilmGrain;
  material.uniforms.uFilmGrainScale.value = u.uFilmGrainScale;
  material.uniforms.uThresholdCenter.value = u.uThresholdCenter;
  material.uniforms.uThresholdMix.value = u.uThresholdMix;
  material.uniforms.uWhiteCompression.value = u.uWhiteCompression;
  material.uniforms.uWhiteClip.value = u.uWhiteClip;
  material.uniforms.uHighlightCompression.value = u.uHighlightCompression;
  material.uniforms.uBlackCrush.value = u.uBlackCrush;
  material.uniforms.uXeroShadowCrush.value = u.uXeroShadowCrush;
  material.uniforms.uXeroMidtoneCrush.value = u.uXeroMidtoneCrush;
  material.uniforms.uXeroHighlightPreserve.value = u.uXeroHighlightPreserve;
  material.uniforms.uXeroThresholdMix.value = u.uXeroThresholdMix;
  material.uniforms.uXeroThresholdFeather.value = u.uXeroThresholdFeather;
  material.uniforms.uXeroThresholdCenter.value = u.uXeroThresholdCenter;
  material.uniforms.uTonerSaturation.value = u.uTonerSaturation;
  material.uniforms.uMix.value = u.uMix;
}
