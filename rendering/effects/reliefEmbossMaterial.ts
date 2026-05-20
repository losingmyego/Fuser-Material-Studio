import * as THREE from "three";

import type { ReliefPassParams } from "@/rendering/effects/resolveReliefPass";
import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * Phase 4D relief fullscreen material.
 *
 * **Procedural scale:** All taps use `vec2(1.0 / uLogicalSize)` from {@link applyProceduralSpatialUniforms}
 * (`ProceduralSpatialContext` = `RenderDescription.canvas` logical size). Relief **noise** is indexed in
 * **logical composition pixels** (`floor(vUv * uLogicalSize + seed offset)`), not GL render-target resolution,
 * CSS layout, or `devicePixelRatio`. Same model as `PROCEDURAL_SCALE_MODEL.md` / Phase 4B–4C.
 *
 * **Vector / thin strokes:** Height is a **luma-edge approximation**, not geometry. SVG, text, and hairline
 * shapes may show weak gradients, halos, or aliasing. Tunable only via explicit recipe params (`bevelWidth`,
 * `embossIntensity`, `debossIntensity`, `highlightAmount`, `shadowAmount`, etc.) — no hidden defaults.
 *
 * @see `rendering/effects/PHASE_4D_RELIEF.md` · `rendering/ARCHITECTURE_NOTES.md` §9
 */
const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
// uLogicalSize = logical composition (canvas) size — NOT rt.width/rt.height, NOT CSS px, NOT DPR.
uniform float uProceduralSeed;
uniform float uMix;
uniform float uReliefOp;

uniform float uLightAngle;
uniform float uReliefStrength;
uniform float uDeboss;
uniform float uHeightMapBlur;
uniform float uSurfaceNoise;
uniform float uHighlightAmount;
uniform float uShadowAmount;
uniform float uBevelWidthPx;
uniform float uShadowSoftness;
uniform float uAmbient;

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

vec3 sampleLin(vec2 uv) {
  return srgbToLinear(sampleTex(uv).rgb);
}

float lumaAt(vec2 uv) {
  vec3 c = sampleLin(uv);
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec4 tex0 = sampleTex(vUv);
  vec3 origLin = srgbToLinear(tex0.rgb);
  float a = tex0.a;

  vec2 texel = vec2(1.0 / max(uLogicalSize.x, 1.0), 1.0 / max(uLogicalSize.y, 1.0));
  float op = uReliefOp;
  vec3 outLin = origLin;

  if (op < 0.5) {
    float r = max(0.0, uHeightMapBlur);
    vec3 acc = vec3(0.0);
    float wsum = 0.0;
    for (int j = -2; j <= 2; j++) {
      for (int i = -2; i <= 2; i++) {
        vec2 o = vec2(float(i), float(j)) * texel * (r * 0.35 + 0.25);
        float w = 1.0 / (1.0 + float(i * i + j * j));
        acc += sampleLin(vUv + o) * w;
        wsum += w;
      }
    }
    vec3 blurred = acc / max(wsum, 1e-4);
    float blurAmt = clamp(r / 22.0, 0.0, 0.85);
    outLin = mix(origLin, blurred, blurAmt);
    // Noise cell = logical pixel index (posL space), not framebuffer pixels; see file header.
    vec2 cell = floor(vUv * uLogicalSize + vec2(uProceduralSeed * 13.0, uProceduralSeed * 7.0));
    float hn = hash21(cell + uProceduralSeed * 19.0) - 0.5;
    outLin += hn * uSurfaceNoise * 0.12;
  } else if (op < 1.5) {
    float sp = max(0.35, uBevelWidthPx * 0.35);
    vec2 s = texel * sp;
    float hx = (lumaAt(vUv + vec2(s.x, 0.0)) - lumaAt(vUv - vec2(s.x, 0.0))) * 0.5;
    float hy = (lumaAt(vUv + vec2(0.0, s.y)) - lumaAt(vUv - vec2(0.0, s.y))) * 0.5;
    vec2 g = vec2(hx, hy);
    vec2 L = vec2(cos(uLightAngle), sin(uLightAngle));
    float sign = uDeboss > 0.5 ? -1.0 : 1.0;
    float bump = dot(g, L) * uReliefStrength * sign * 1.65;
    outLin = origLin * (1.0 + bump);
  } else if (op < 2.5) {
    float sp = max(0.35, uBevelWidthPx * 0.35);
    vec2 s = texel * sp;
    float hx = (lumaAt(vUv + vec2(s.x, 0.0)) - lumaAt(vUv - vec2(s.x, 0.0))) * 0.5;
    float hy = (lumaAt(vUv + vec2(0.0, s.y)) - lumaAt(vUv - vec2(0.0, s.y))) * 0.5;
    float he = length(vec2(hx, hy));
    float hi = pow(max(he, 0.0), 0.55) * uHighlightAmount * 0.65;
    outLin = origLin + hi;
  } else if (op < 3.5) {
    float sp = max(0.35, uBevelWidthPx * 0.35);
    vec2 s = texel * sp;
    float hx = (lumaAt(vUv + vec2(s.x, 0.0)) - lumaAt(vUv - vec2(s.x, 0.0))) * 0.5;
    float hy = (lumaAt(vUv + vec2(0.0, s.y)) - lumaAt(vUv - vec2(0.0, s.y))) * 0.5;
    float he = length(vec2(hx, hy));
    float sh = pow(max(he, 0.0), 0.52) * uShadowAmount * 0.62;
    outLin = origLin * (1.0 - clamp(sh, 0.0, 0.92));
  } else if (op < 4.5) {
    float widen = 1.0 + uShadowSoftness * 5.5;
    vec2 s = texel * widen;
    float hx = (lumaAt(vUv + vec2(s.x, 0.0)) - lumaAt(vUv - vec2(s.x, 0.0))) * 0.5;
    float hy = (lumaAt(vUv + vec2(0.0, s.y)) - lumaAt(vUv - vec2(0.0, s.y))) * 0.5;
    float he = length(vec2(hx, hy));
    float soft = pow(max(he, 0.0), 0.75) * 0.38;
    outLin = origLin * (1.0 - soft * uShadowSoftness * 1.1);
  } else if (op < 5.5) {
    float sp = max(0.5, uBevelWidthPx * 0.45);
    vec2 s = texel * sp;
    float hx = (lumaAt(vUv + vec2(s.x, 0.0)) - lumaAt(vUv - vec2(s.x, 0.0))) * 0.5;
    float hy = (lumaAt(vUv + vec2(0.0, s.y)) - lumaAt(vUv - vec2(0.0, s.y))) * 0.5;
    float he = length(vec2(hx, hy));
    float cut = pow(max(he, 0.0), 0.58) * 0.52;
    outLin = origLin * (1.0 - clamp(cut, 0.0, 0.75));
  } else if (op < 6.5) {
    float sp = max(1.0, uBevelWidthPx * 0.2);
    vec2 s = texel * sp;
    float h0 = lumaAt(vUv);
    float lap =
      4.0 * h0
      - lumaAt(vUv + vec2(s.x, 0.0))
      - lumaAt(vUv - vec2(s.x, 0.0))
      - lumaAt(vUv + vec2(0.0, s.y))
      - lumaAt(vUv - vec2(0.0, s.y));
    float cavity = max(0.0, -lap);
    float ao = 1.0 - clamp(uAmbient * cavity * 2.8, 0.0, 0.85);
    outLin = origLin * ao;
  } else if (op < 7.5) {
    float h0 = lumaAt(vUv);
    float acc = 0.0;
    float wsum = 0.0;
    for (int j = -3; j <= 3; j++) {
      for (int i = -3; i <= 3; i++) {
        vec2 o = vec2(float(i), float(j)) * texel * 2.2;
        float w = 1.0 / (1.0 + float(i * i + j * j));
        acc += lumaAt(vUv + o) * w;
        wsum += w;
      }
    }
    float hLow = acc / max(wsum, 1e-4);
    float cav = max(0.0, hLow - h0);
    outLin = origLin * (1.0 - clamp(cav * uAmbient * 1.8, 0.0, 0.88));
  } else {
    // surface-noise-pass: logical-pixel grain (same cell indexing as height-prep noise).
    vec2 cell = floor(vUv * uLogicalSize + vec2(uProceduralSeed * 31.0, uProceduralSeed * 17.0));
    float hn = hash21(cell * 1.7 + uProceduralSeed) - 0.5;
    outLin = origLin + hn * uSurfaceNoise * 0.14;
  }

  outLin = mix(origLin, clamp(outLin, 0.0, 2.5), clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), a);
}
`;

export function createReliefEmbossMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uMix: { value: 1 },
      uReliefOp: { value: 0 },
      uLightAngle: { value: 0 },
      uReliefStrength: { value: 0 },
      uDeboss: { value: 0 },
      uHeightMapBlur: { value: 0 },
      uSurfaceNoise: { value: 0 },
      uHighlightAmount: { value: 0 },
      uShadowAmount: { value: 0 },
      uBevelWidthPx: { value: 1 },
      uShadowSoftness: { value: 0 },
      uAmbient: { value: 0 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

export function applyReliefUniforms(mat: THREE.ShaderMaterial, p: ReliefPassParams): void {
  mat.uniforms.uReliefOp.value = p.op;
  mat.uniforms.uLightAngle.value = p.lightAngleRad;
  mat.uniforms.uReliefStrength.value = p.reliefStrength;
  mat.uniforms.uDeboss.value = p.deboss ? 1 : 0;
  mat.uniforms.uHeightMapBlur.value = p.heightMapBlur;
  mat.uniforms.uSurfaceNoise.value = p.surfaceNoise;
  mat.uniforms.uHighlightAmount.value = p.highlightAmount;
  mat.uniforms.uShadowAmount.value = p.shadowAmount;
  mat.uniforms.uBevelWidthPx.value = p.bevelWidthPx;
  mat.uniforms.uShadowSoftness.value = p.shadowSoftness;
  mat.uniforms.uAmbient.value = p.ambient;
  mat.uniforms.uMix.value = p.mix;
}
