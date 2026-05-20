import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
// 8×8 cells: floor(posL/8) in logical composition space (uLogicalSize from ProceduralSpatialContext).
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uAmount;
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

vec3 sampleLin(vec2 uv) {
  return srgbToLinear(texture2D(uTexture, clamp(uv, 0.001, 0.999)).rgb);
}

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = sampleLin(vUv);
  vec2 posL = vUv * uLogicalSize;
  vec2 cell = floor(posL / 8.0);
  vec2 center = (cell * 8.0 + vec2(4.0, 4.0)) / uLogicalSize;
  vec3 blockLin = sampleLin(center);
  float n = fract(sin(dot(cell + uProceduralSeed * 3.0, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 noisy = blockLin + (n - 0.5) * uAmount * 0.12;
  vec3 merged = mix(baseLin, clamp(noisy, 0.0, 1.0), uAmount);
  vec3 outLin = mix(baseLin, merged, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), t.a);
}
`;

export function createJpegArtifactMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uAmount: { value: 0.3 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
