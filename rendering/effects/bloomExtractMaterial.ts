import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * Highlight extraction for bloom (Phase 4F). Operates in **linear light** (sRGB decode → threshold → encode).
 * `uKnee` widens the soft transition around `uThreshold` (both in linear luminance ~0–1).
 * @see `rendering/effects/PHASE_4F_OPTICAL_LIGHT.md`
 */
const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform float uThreshold;
uniform float uKnee;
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
  vec3 lin = srgbToLinear(px.rgb);
  float l = dot(lin, vec3(0.2126, 0.7152, 0.0722));
  float kne = max(uKnee, 1e-5);
  float contrib = clamp((l - uThreshold + kne) / kne, 0.0, 1.0);
  vec3 bloomLin = lin * contrib;
  gl_FragColor = vec4(linearToSrgb(clamp(bloomLin, 0.0, 1.0)), px.a);
}
`;

export function createBloomExtractMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uThreshold: { value: 0.8 },
      uKnee: { value: 0.05 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

export function applyBloomExtractUniforms(
  mat: THREE.ShaderMaterial,
  threshold: number,
  knee: number,
): void {
  mat.uniforms.uThreshold.value = threshold;
  mat.uniforms.uKnee.value = knee;
}
