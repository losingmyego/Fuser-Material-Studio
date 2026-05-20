import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
// Uneven vignette-like contrast: uses posL in logical space + uProceduralSeed (ProceduralSpatialContext).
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

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = srgbToLinear(t.rgb);
  vec2 posL = vUv * uLogicalSize;
  float m = max(min(uLogicalSize.x, uLogicalSize.y), 1.0);
  vec2 lp = posL / m * 9.0;
  vec2 cid = floor(lp + vec2(uProceduralSeed * 0.7, uProceduralSeed * -0.4));
  float n = fract(sin(dot(cid, vec2(127.1, 311.7))) * 43758.5453);
  float mul = mix(1.0 - uAmount * 0.4, 1.0 + uAmount * 0.35, n);
  vec3 deg = clamp(baseLin * mul, 0.0, 1.0);
  vec3 outLin = mix(baseLin, deg, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(outLin), t.a);
}
`;

export function createUnevenContrastMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uAmount: { value: 0.32 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
