import * as THREE from "three";

import type { Spatial4ePassParams } from "@/rendering/effects/spatialDriftTypes";
import { SPATIAL_4E_OP_MASK_CONFIGURE } from "@/rendering/effects/spatialDriftTypes";
import type { SpatialMaskStackState } from "@/rendering/effects/spatialMaskStackState";
import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * Phase 4E spatial drift / mask passes. All offsets use **logical composition** texels (`1/uLogicalSize`);
 * procedural hash uses `floor(vUv * uLogicalSize)` + `uProceduralSeed` (not DPR, CSS, or raw RT size).
 *
 * **Regional weights** sample the **current stack input** (`uTexture`) after prior steps — not the original
 * layer source. For selective corruption, mask **configuration** is propagated per stack by
 * `luminance-spatial-mask` step (see `spatialMaskStackState.ts`).
 *
 * @see `rendering/effects/PHASE_4E_SPATIAL_DRIFT.md`
 */
const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uMix;
uniform float uSpatialOp;

uniform float uDisplacementAmount;
uniform float uDisplacementScale;
uniform float uHorizontalTear;
uniform float uPixelSortAmount;
uniform float uPixelStretchAmount;
uniform float uDirectionalNoiseAmount;
uniform float uNoiseDir;
uniform float uMisregistrationX;
uniform float uMisregistrationY;
uniform float uMidtoneProtection;

uniform float uMaskMode;
uniform float uMaskTargetMode;
uniform float uMaskThresholdLow;
uniform float uMaskThresholdHigh;
uniform float uMaskFeatherPx;

uniform float uFeatherBlendRadiusPx;
uniform float uFeatherBlendMix;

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

vec4 sampleTex(vec2 uv) {
  return texture2D(uTexture, clamp(uv, 0.001, 0.999));
}

float lumaAtUv(vec2 uv) {
  return dot(srgbToLinear(sampleTex(uv).rgb), vec3(0.2126, 0.7152, 0.0722));
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float featherSpan() {
  return max(0.0008, uMaskFeatherPx / max(min(uLogicalSize.x, uLogicalSize.y), 1.0));
}

// luminance / alpha / radial / linear / noise mask in [0,1]
float maskWeightRaw(vec2 uv) {
  if (uMaskMode < 0.5) return 1.0;
  vec4 px = sampleTex(uv);
  float lu = lumaAtUv(uv);
  float a = px.a;
  float w = 0.0;
  float fl = uMaskThresholdLow;
  float fh = uMaskThresholdHigh;
  float fs = featherSpan();
  float mt = uMaskTargetMode;

  if (uMaskMode < 1.5) {
    if (mt < 0.5) {
      w = smoothstep(fh - fs, fh + fs, lu);
    } else if (mt < 1.5) {
      w = 1.0 - smoothstep(fl - fs, fl + fs, lu);
    } else if (mt < 2.5) {
      float c = 0.5 * (fl + fh);
      float halfw = max(0.02, (fh - fl) * 0.5 + fs);
      w = smoothstep(c - halfw, c, lu) * (1.0 - smoothstep(c, c + halfw, lu));
    } else {
      w = smoothstep(fl - fs, fl + fs, lu) * (1.0 - smoothstep(fh - fs, fh + fs, lu));
    }
  } else if (uMaskMode < 2.5) {
    w = a;
  } else if (uMaskMode < 3.5) {
    vec2 c = vec2(0.5, 0.5);
    float d = length(uv - c);
    w = 1.0 - smoothstep(fl, fh, d * 1.42);
  } else if (uMaskMode < 4.5) {
    w = smoothstep(fl - fs, fl + fs, uv.x) * (1.0 - smoothstep(fh - fs, fh + fs, uv.x));
  } else {
    vec2 cell = floor(uv * uLogicalSize * 0.08 + vec2(uProceduralSeed * 11.0, 3.0));
    w = hash21(cell);
  }
  return clamp(w, 0.0, 1.0);
}

void main() {
  vec2 texel = vec2(1.0 / max(uLogicalSize.x, 1.0), 1.0 / max(uLogicalSize.y, 1.0));
  vec4 base = sampleTex(vUv);
  vec3 origLin = srgbToLinear(base.rgb);
  float a = base.a;
  float op = uSpatialOp;
  vec2 uv = vUv;
  float m = maskWeightRaw(vUv);

  if (op < 0.5) {
    vec2 posL = vUv * uLogicalSize;
    float h1 = hash21(floor(posL * 0.21 + vec2(uProceduralSeed * 7.0, 2.0)));
    float h2 = hash21(floor(posL * 0.17 + vec2(13.0, uProceduralSeed * 5.0)));
    vec2 dir = vec2(cos(h1 * 6.28318), sin(h1 * 6.28318));
    float sc = max(0.15, uDisplacementScale);
    vec2 off = dir * uDisplacementAmount * sc * 18.0 * texel;
    off *= mix(1.0, m, step(0.5, uMaskMode));
    uv = vUv + off * (0.6 + 0.4 * h2);
  } else if (op < 1.5) {
    float band = max(4.0, 8.0 + uPixelSortAmount * 48.0);
    float bx = floor(vUv.x * band);
    float j = hash21(vec2(bx, floor(vUv.y * uLogicalSize.y * 0.05))) - 0.5;
    // Logical-pixel stagger (same texel scale model as raster-tear); old 0.08*texel was sub-pixel → invisible.
    uv.x += j * uPixelSortAmount * 48.0 * texel.x * mix(1.0, m, step(0.5, uMaskMode));
  } else if (op < 2.5) {
    float st = 1.0 + uPixelStretchAmount * 0.85;
    vec2 c = vec2(0.5, 0.5);
    uv = mix(vUv, c + (vUv - c) * st, mix(1.0, m, step(0.5, uMaskMode)));
  } else if (op < 3.5) {
    float row = floor(vUv.y * uLogicalSize.y);
    float jr = (hash21(vec2(row, uProceduralSeed * 41.0)) - 0.5) * uHorizontalTear * 48.0;
    uv.x += jr * texel.x * mix(1.0, m, step(0.5, uMaskMode));
  } else if (op < 4.5) {
    vec2 posL = floor(vUv * uLogicalSize + uProceduralSeed * vec2(17.0, 23.0));
    float n = hash21(posL) - 0.5;
    vec2 dirN = vec2(1.0, 0.0);
    if (uNoiseDir > 0.5 && uNoiseDir < 1.5) dirN = vec2(1.0, 0.0);
    else if (uNoiseDir > 1.5 && uNoiseDir < 2.5) dirN = vec2(0.0, 1.0);
    else if (uNoiseDir > 2.5 && uNoiseDir < 3.5) dirN = normalize(vUv - vec2(0.5) + 1e-4);
    float applyMd = mix(1.0, m, step(0.5, uMaskMode));
    uv += dirN * n * uDirectionalNoiseAmount * 14.0 * texel * applyMd;
  } else if (op < 5.5) {
    float applyMr = mix(1.0, m, step(0.5, uMaskMode));
    uv += vec2(uMisregistrationX, -uMisregistrationY) * texel * applyMr;
  } else if (op < 6.5) {
    float lu = lumaAtUv(vUv);
    float band = smoothstep(0.35, 0.52, lu) * (1.0 - smoothstep(0.48, 0.65, lu));
    float applyMm = mix(1.0, m, step(0.5, uMaskMode));
    float lift = (1.0 - uMidtoneProtection) * band * 0.22 * applyMm;
    vec3 outLin = origLin * (1.0 + lift);
    outLin = mix(origLin, outLin, clamp(uMix, 0.0, 1.0));
    gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), a);
    return;
  } else if (op < 7.5) {
    gl_FragColor = base;
    return;
  } else {
    float r = max(0.5, uFeatherBlendRadiusPx);
    vec3 acc = vec3(0.0);
    float wsum = 0.0;
    for (int j = -2; j <= 2; j++) {
      for (int i = -2; i <= 2; i++) {
        vec2 o = vec2(float(i), float(j)) * texel * r * 0.65;
        float w = 1.0 / (1.0 + float(i * i + j * j));
        acc += srgbToLinear(sampleTex(vUv + o).rgb) * w;
        wsum += w;
      }
    }
    vec3 blurL = acc / max(wsum, 1e-4);
    float applyMf = mix(1.0, m, step(0.5, uMaskMode));
    vec3 outLin = mix(origLin, blurL, clamp(uFeatherBlendMix, 0.0, 1.0) * applyMf);
    outLin = mix(origLin, outLin, clamp(uMix, 0.0, 1.0));
    gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), a);
    return;
  }

  vec4 samp = sampleTex(uv);
  vec3 distLin = srgbToLinear(samp.rgb);
  float applyM = mix(1.0, m, step(0.5, uMaskMode));
  vec3 outLin = mix(origLin, distLin, clamp(uMix, 0.0, 1.0) * applyM);
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), a);
}
`;

export function createSpatialDriftMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uMix: { value: 1 },
      uSpatialOp: { value: 0 },
      uDisplacementAmount: { value: 0 },
      uDisplacementScale: { value: 1 },
      uHorizontalTear: { value: 0 },
      uPixelSortAmount: { value: 0 },
      uPixelStretchAmount: { value: 0 },
      uDirectionalNoiseAmount: { value: 0 },
      uNoiseDir: { value: 0 },
      uMisregistrationX: { value: 0 },
      uMisregistrationY: { value: 0 },
      uMidtoneProtection: { value: 0 },
      uMaskMode: { value: 0 },
      uMaskTargetMode: { value: 0 },
      uMaskThresholdLow: { value: 0 },
      uMaskThresholdHigh: { value: 1 },
      uMaskFeatherPx: { value: 0 },
      uFeatherBlendRadiusPx: { value: 1 },
      uFeatherBlendMix: { value: 0 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

export function applySpatial4eUniforms(
  mat: THREE.ShaderMaterial,
  p: Spatial4ePassParams,
  stackMask: SpatialMaskStackState,
): void {
  mat.uniforms.uSpatialOp.value = p.op;
  mat.uniforms.uMix.value = p.mix;
  mat.uniforms.uDisplacementAmount.value = p.displacementAmount;
  mat.uniforms.uDisplacementScale.value = p.displacementScale;
  mat.uniforms.uHorizontalTear.value = p.horizontalTear;
  mat.uniforms.uPixelSortAmount.value = p.pixelSortAmount;
  mat.uniforms.uPixelStretchAmount.value = p.pixelStretchAmount;
  mat.uniforms.uDirectionalNoiseAmount.value = p.directionalNoiseAmount;
  mat.uniforms.uNoiseDir.value = p.noiseDir;
  mat.uniforms.uMisregistrationX.value = p.misregistrationX;
  mat.uniforms.uMisregistrationY.value = p.misregistrationY;
  mat.uniforms.uMidtoneProtection.value = p.midtoneProtection;
  mat.uniforms.uFeatherBlendRadiusPx.value = p.featherBlendRadiusPx;
  mat.uniforms.uFeatherBlendMix.value = p.featherBlendMix;

  const useStackMask = stackMask.active && p.op !== SPATIAL_4E_OP_MASK_CONFIGURE;
  if (useStackMask) {
    mat.uniforms.uMaskMode.value = stackMask.maskMode;
    mat.uniforms.uMaskTargetMode.value = stackMask.maskTargetMode;
    mat.uniforms.uMaskThresholdLow.value = stackMask.maskThresholdLow;
    mat.uniforms.uMaskThresholdHigh.value = stackMask.maskThresholdHigh;
    mat.uniforms.uMaskFeatherPx.value = stackMask.maskFeatherPx;
  } else {
    mat.uniforms.uMaskMode.value = p.maskMode;
    mat.uniforms.uMaskTargetMode.value = p.maskTargetMode;
    mat.uniforms.uMaskThresholdLow.value = p.maskThresholdLow;
    mat.uniforms.uMaskThresholdHigh.value = p.maskThresholdHigh;
    mat.uniforms.uMaskFeatherPx.value = p.maskFeatherPx;
  }
}
