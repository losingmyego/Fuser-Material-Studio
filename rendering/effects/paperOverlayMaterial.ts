import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uOpacity;
uniform float uBlendMode;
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

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = srgbToLinear(t.rgb);
  vec2 posL = vUv * uLogicalSize;
  vec2 cell = floor(vec2(
    posL.x * 380.0 / max(uLogicalSize.x, 1.0),
    posL.y * 380.0 / max(uLogicalSize.y, 1.0)
  ) + vec2(uProceduralSeed * 7.0, uProceduralSeed * 11.0));
  float n = hash(cell) * 0.5 + hash(cell + vec2(17.0, 3.0)) * 0.5;
  vec3 paper = vec3(0.88 + 0.12 * n);

  vec3 mult = baseLin * paper;
  vec3 screen = vec3(1.0) - (vec3(1.0) - baseLin) * (vec3(1.0) - paper);
  vec3 ov = mix(
    2.0 * baseLin * paper,
    vec3(1.0) - 2.0 * (vec3(1.0) - baseLin) * (vec3(1.0) - paper),
    step(vec3(0.5), baseLin)
  );

  float mode = uBlendMode;
  vec3 proc = mult;
  if (mode > 0.5 && mode < 1.5) proc = screen;
  else if (mode > 1.5 && mode < 2.5) proc = ov;
  else if (mode > 3.5 && mode < 4.5) proc = paper;

  vec3 blended;
  if (mode > 2.5 && mode < 3.5) {
    float tech = mix(0.38, 0.72, n);
    proc = baseLin * mix(1.0, tech, uOpacity);
    blended = proc;
  } else {
    blended = mix(baseLin, proc, uOpacity);
  }

  vec3 outLin = mix(baseLin, blended, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), t.a);
}
`;

export function createPaperOverlayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uOpacity: { value: 0.22 },
      uBlendMode: { value: 0 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
