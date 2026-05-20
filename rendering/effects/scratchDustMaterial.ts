import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
// Dust / scratches: posL in logical composition pixels + uProceduralSeed (ProceduralSpatialContext).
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
  vec2 g = floor(posL * vec2(0.95, 0.42));
  float h = fract(sin(dot(g + vec2(uProceduralSeed * 31.0, uProceduralSeed * 19.0), vec2(127.1, 311.7))) * 43758.5453);
  float dust = step(1.0 - uAmount * 0.055, h);
  float line = step(1.0 - uAmount * 0.018, fract(sin(dot(posL * vec2(0.15, 0.08), vec2(11.7, 83.3)) + uProceduralSeed * 5.0) * 551.3));
  float s = max(dust, line);
  vec3 deg = baseLin * (1.0 - s * 0.62);
  vec3 outLin = mix(baseLin, clamp(deg, 0.0, 1.0), clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(outLin), t.a);
}
`;

export function createScratchDustMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uAmount: { value: 0.12 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
