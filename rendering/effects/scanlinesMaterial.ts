import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uOpacity;
uniform float uFrequency;
uniform float uThickness;
uniform float uMix;
uniform float uBreakup;
uniform float uWobble;
uniform float uDrift;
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
  float vNorm = posL.y / max(uLogicalSize.y, 1.0);
  vNorm += uDrift * 0.14 * sin(posL.x * 0.007 + uProceduralSeed * 6.2831853);
  vNorm += uWobble * 0.03 * sin(vNorm * uFrequency * 22.0 + posL.x * 0.012 + uProceduralSeed * 17.0);
  float rows = uFrequency * 14.0;
  float bandId = floor(vNorm * rows);
  float brHash = fract(sin(bandId * 12.9898 + uProceduralSeed * 78.233) * 43758.5453);
  float lineOn = step(uBreakup, brHash);
  float wave = sin(vNorm * rows * 2.0 * 3.14159265);
  float band = smoothstep(1.0 - uThickness, 1.0, abs(wave));
  float darken = band * uOpacity * lineOn;
  vec3 scan = baseLin * (1.0 - darken);
  vec3 outLin = mix(baseLin, scan, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), t.a);
}
`;

export function createScanlinesMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uOpacity: { value: 0.14 },
      uFrequency: { value: 2 },
      uThickness: { value: 0.08 },
      uMix: { value: 1 },
      uBreakup: { value: 0 },
      uWobble: { value: 0 },
      uDrift: { value: 0 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
