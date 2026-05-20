import * as THREE from "three";

import {
  assertAuthoringGradientStops,
  GRADIENT_MAP_PRESET_IDS,
  GRADIENT_PRESET_DEFINITIONS,
  MAX_GRADIENT_STOPS,
  type GradientMapPresetId,
  type GradientStopAuthoring,
} from "@/rendering/effects/gradientMapPresets";
import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * SHADER_MAX_GRADIENT_STOPS_MUST_MATCH — `MAX_GSTOPS` in GLSL must come **only** from
 * {@link MAX_GRADIENT_STOPS} via {@link makeGradientMapFragmentShader}. Do not hand-edit a numeric
 * `#define` in the shader source; bump capacity in `gradientMapPresets.ts` and rely on injection +
 * dev parity checks.
 */
function makeGradientMapFragmentShader(maxStops: number): string {
  if (!Number.isInteger(maxStops) || maxStops < 2 || maxStops > 256) {
    throw new Error("makeGradientMapFragmentShader: maxStops must be an integer in [2, 256].");
  }
  return `
precision highp float;
#define MAX_GSTOPS ${maxStops}
uniform sampler2D uTexture;
uniform int uStopCount;
uniform float uStopT[MAX_GSTOPS];
uniform vec3 uStopRgb[MAX_GSTOPS];
uniform float uMapMix;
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

vec3 sampleGradientStops(float t) {
  t = clamp(t, 0.0, 1.0);
  int n = uStopCount;
  if (n < 2) {
    return vec3(1.0, 0.0, 1.0);
  }
  if (t <= uStopT[0]) {
    return uStopRgb[0];
  }
  if (t >= uStopT[n - 1]) {
    return uStopRgb[n - 1];
  }
  for (int i = 0; i < MAX_GSTOPS - 1; i++) {
    if (i >= n - 1) break;
    float t0 = uStopT[i];
    float t1 = uStopT[i + 1];
    if (t >= t0 && t <= t1) {
      float w = (t - t0) / max(t1 - t0, 1e-6);
      return mix(uStopRgb[i], uStopRgb[i + 1], w);
    }
  }
  return uStopRgb[n - 1];
}

void main() {
  vec4 px = texture2D(uTexture, clamp(vUv, 0.001, 0.999));
  float w = clamp(uMapMix, 0.0, 1.0) * clamp(uMix, 0.0, 1.0);
  if (w < 1e-6) {
    gl_FragColor = px;
    return;
  }
  vec3 lin = srgbToLinear(px.rgb);
  float lum = dot(lin, vec3(0.2126, 0.7152, 0.0722));
  vec3 mappedLin = sampleGradientStops(lum);
  vec3 outLin = mix(lin, mappedLin, w);
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), px.a);
}
`;
}

const GRADIENT_MAP_FRAGMENT_SHADER = makeGradientMapFragmentShader(MAX_GRADIENT_STOPS);

function assertFragmentShaderStopCapacityParity(source: string, expectedMax: number): void {
  const match = source.match(/#define\s+MAX_GSTOPS\s+(\d+)/);
  const n = match ? Number(match[1]) : NaN;
  if (!Number.isFinite(n) || n !== expectedMax) {
    throw new Error(
      `gradientMapMaterial: fragment shader #define MAX_GSTOPS must be ${expectedMax} (from MAX_GRADIENT_STOPS); got ${String(match?.[1])}.`,
    );
  }
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
  assertFragmentShaderStopCapacityParity(GRADIENT_MAP_FRAGMENT_SHADER, MAX_GRADIENT_STOPS);
}

function srgbChannelToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function copySrgbStopToLinearVector(
  target: THREE.Vector3,
  srgb: readonly [number, number, number],
): void {
  target.set(
    srgbChannelToLinear(srgb[0]),
    srgbChannelToLinear(srgb[1]),
    srgbChannelToLinear(srgb[2]),
  );
}

export function applyGradientMapStopsUniforms(
  material: THREE.ShaderMaterial,
  stops: readonly GradientStopAuthoring[],
): void {
  assertAuthoringGradientStops(stops, "gradient-map stops");
  const n = stops.length;
  material.uniforms.uStopCount.value = n;
  const tArr = material.uniforms.uStopT.value as Float32Array;
  const rgbArr = material.uniforms.uStopRgb.value as THREE.Vector3[];
  for (let i = 0; i < MAX_GRADIENT_STOPS; i++) {
    if (i < n) {
      tArr[i] = stops[i].t;
      copySrgbStopToLinearVector(rgbArr[i], stops[i].srgb);
    } else {
      tArr[i] = 0;
      rgbArr[i].set(0, 0, 0);
    }
  }
}

export function applyGradientMapPresetUniforms(
  material: THREE.ShaderMaterial,
  presetId: GradientMapPresetId,
): void {
  const def = GRADIENT_PRESET_DEFINITIONS[presetId];
  applyGradientMapStopsUniforms(material, def.stops);
}

export function createGradientMapMaterial(): THREE.ShaderMaterial {
  const uStopRgbValue = Array.from({ length: MAX_GRADIENT_STOPS }, () => new THREE.Vector3());
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uStopCount: { value: 0 },
      uStopT: { value: new Float32Array(MAX_GRADIENT_STOPS) },
      uStopRgb: { value: uStopRgbValue },
      uMapMix: { value: 1 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: GRADIENT_MAP_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  applyGradientMapPresetUniforms(mat, GRADIENT_MAP_PRESET_IDS[0]);
  return mat;
}
