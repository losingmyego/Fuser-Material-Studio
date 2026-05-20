import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * Radial vignette in **logical** space: aspect derived from `uLogicalSize`.
 * Darkening ramps between `uRadius` (minimal darkening) and `uRadius + uSoftness` (full `uIntensity` darkening).
 * Distances are computed in a centered coordinate system with x scaled by aspect ratio.
 * @see `rendering/effects/PHASE_4F_OPTICAL_LIGHT.md`
 */
const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uIntensity;
uniform float uRadius;
uniform float uSoftness;
uniform float uMix;
varying vec2 vUv;

vec3 srgbToLinear(vec3 c) {
  vec3 low = c / 12.92;
  vec3 high = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(low, high, step(vec3(0.04045), c));
}

vec3 linearToSrgb(vec3 c) {
  vec3 low = c * 12.92;
  vec3 high = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(low, high, step(vec3(0.0031308), c));
}

void main() {
  vec4 px = texture2D(uTexture, clamp(vUv, 0.001, 0.999));
  if (uIntensity < 1e-6 || uMix < 1e-6) {
    gl_FragColor = px;
    return;
  }
  float aspect = uLogicalSize.x / max(uLogicalSize.y, 1.0);
  vec2 q = (vUv - 0.5) * vec2(aspect, 1.0);
  float d = length(q) * 2.0;
  float rin = clamp(uRadius, 0.0, 2.0);
  float soft = max(uSoftness, 1e-4);
  float vig = smoothstep(rin, rin + soft, d);
  float dim = 1.0 - vig * clamp(uIntensity, 0.0, 1.0);
  vec3 lin = srgbToLinear(px.rgb);
  vec3 outLin = lin * mix(1.0, dim, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), px.a);
}
`;

export function createVignetteMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uIntensity: { value: 0 },
      uRadius: { value: 0.45 },
      uSoftness: { value: 0.55 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
