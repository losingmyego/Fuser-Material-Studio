/**
 * Ordered recipe effect stack on a render target (per layer or global).
 * @see `rendering/ARCHITECTURE_NOTES.md` §4–6 · `resolveRecipeEffectPass.ts`
 */
import * as THREE from "three";

import {
  applyProceduralSpatialUniforms,
  type ProceduralSpatialContext,
} from "@/rendering/effects/proceduralSpatial";

export type { ProceduralSpatialContext } from "@/rendering/effects/proceduralSpatial";
import {
  applyReliefUniforms,
} from "@/rendering/effects/reliefEmbossMaterial";
import { applyBloomExtractUniforms } from "@/rendering/effects/bloomExtractMaterial";
import {
  applyGradientMapPresetUniforms,
  applyGradientMapStopsUniforms,
} from "@/rendering/effects/gradientMapMaterial";
import { applySpatial4eUniforms } from "@/rendering/effects/spatialDriftMaterial";
import {
  INACTIVE_SPATIAL_MASK_STACK_STATE,
  spatialMaskStackStateFromLuminanceStepMerged,
  type SpatialMaskStackState,
} from "@/rendering/effects/spatialMaskStackState";
import {
  isRecipeEffectTypeRecognized,
  resolveRecipeEffectPass,
} from "@/rendering/effects/resolveRecipeEffectPass";
import { applyTonalUniforms } from "@/rendering/effects/tonal/tonalShaderMaterial";
import type { RenderAppliedRecipe } from "@/schemas/render-description";

const unsupportedEffectTypesLogged = new Set<string>();

/**
 * Resolves which owned RT holds `tex`. Optical passes need this so extract/blur
 * never write into the buffer that still supplies the composite's base image.
 */
function renderTargetForTexture(
  tex: THREE.Texture,
  inputRt: THREE.WebGLRenderTarget,
  pingA: THREE.WebGLRenderTarget,
  pingB: THREE.WebGLRenderTarget,
  pingC: THREE.WebGLRenderTarget,
): THREE.WebGLRenderTarget {
  if (tex === inputRt.texture) return inputRt;
  if (tex === pingA.texture) return pingA;
  if (tex === pingB.texture) return pingB;
  if (tex === pingC.texture) return pingC;
  throw new Error(
    "[Fuser] Recipe optical pass: stack texture is not bound to input or effect ping targets.",
  );
}

function logUnsupportedEffectType(effectType: string): void {
  if (unsupportedEffectTypesLogged.has(effectType)) return;
  unsupportedEffectTypesLogged.add(effectType);
  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[Fuser Material Lab] Recipe effect "${effectType}" has no processor yet (pass-through until a handler is added).`,
    );
  }
}

export type RecipeEffectMaterialsBundle = {
  tonalMaterial: THREE.ShaderMaterial;
  blurMaterial: THREE.ShaderMaterial;
  grainMaterial: THREE.ShaderMaterial;
  scanlinesMaterial: THREE.ShaderMaterial;
  rgbMaterial: THREE.ShaderMaterial;
  paperMaterial: THREE.ShaderMaterial;
  pixelateMaterial: THREE.ShaderMaterial;
  quantizeMaterial: THREE.ShaderMaterial;
  orderedDitherMaterial: THREE.ShaderMaterial;
  unsharpMaterial: THREE.ShaderMaterial;
  jpegArtifactMaterial: THREE.ShaderMaterial;
  edgeInstabilityMaterial: THREE.ShaderMaterial;
  photocopyStreaksMaterial: THREE.ShaderMaterial;
  unevenContrastMaterial: THREE.ShaderMaterial;
  scratchDustMaterial: THREE.ShaderMaterial;
  reliefMaterial: THREE.ShaderMaterial;
  spatialDriftMaterial: THREE.ShaderMaterial;
  bloomExtractMaterial: THREE.ShaderMaterial;
  bloomCompositeMaterial: THREE.ShaderMaterial;
  lensDiffusionCompositeMaterial: THREE.ShaderMaterial;
  vignetteMaterial: THREE.ShaderMaterial;
  gradientMapMaterial: THREE.ShaderMaterial;
  spectralPaletteMaterial: THREE.ShaderMaterial;
};

export type RecipeStackRunResult = {
  texture: THREE.Texture;
  /**
   * When at least one pass ran, the RT whose `.texture` is `texture`.
   * When no pass ran, null — the caller should keep using `inputRt`.
   */
  outputTarget: THREE.WebGLRenderTarget | null;
};

/**
 * Runs enabled recipe stack steps on pixels in `inputRt` (full layer rect or full composition).
 * Iteration order matches `appliedRecipe.effectStack` (first = bottom of stack).
 * Procedural passes use {@link ProceduralSpatialContext} so noise, scanlines, paper, grain, and Phase 4C
 * degradation (logical blocks, dither grid, etc.) stay stable vs DPR and RT resolution.
 *
 * **Phase 4F:** Bloom / lens diffusion run extract (bloom) or source blur, separable blur, then composite.
 * The stack uses **three** fullscreen ping targets so blur passes never overwrite the RT that still holds
 * the composite **base** image; vignette stays single-pass on two pings.
 */
export function runRecipeEffectStack(
  renderer: THREE.WebGLRenderer,
  appliedRecipe: RenderAppliedRecipe | null,
  inputRt: THREE.WebGLRenderTarget,
  pingA: THREE.WebGLRenderTarget,
  pingB: THREE.WebGLRenderTarget,
  /** Third fullscreen target so bloom/diffusion blur chains never clobber `baseTex`. */
  pingC: THREE.WebGLRenderTarget,
  effectScene: THREE.Scene,
  effectCamera: THREE.OrthographicCamera,
  effectMesh: THREE.Mesh,
  materials: RecipeEffectMaterialsBundle,
  spatial: ProceduralSpatialContext,
): RecipeStackRunResult {
  if (!appliedRecipe) {
    return { texture: inputRt.texture, outputTarget: null };
  }

  let readTex: THREE.Texture = inputRt.texture;
  let writePingA = true;
  let ranAny = false;
  let lastOutRt: THREE.WebGLRenderTarget | null = null;
  let spatialMaskStack: SpatialMaskStackState = INACTIVE_SPATIAL_MASK_STACK_STATE;

  for (const fx of appliedRecipe.effectStack) {
    if (!fx.enabled) continue;
    const merged = { ...appliedRecipe.params, ...fx.params };
    if (fx.type === "luminance-spatial-mask") {
      spatialMaskStack = spatialMaskStackStateFromLuminanceStepMerged(merged);
    }
    const resolved = resolveRecipeEffectPass(fx.type, merged);

    if (!resolved) {
      if (!isRecipeEffectTypeRecognized(fx.type)) {
        logUnsupportedEffectType(fx.type);
      }
      continue;
    }

    ranAny = true;

    const drawWithMaterial = (mat: THREE.ShaderMaterial): void => {
      applyProceduralSpatialUniforms(mat, spatial);
      const out = writePingA ? pingA : pingB;
      mat.uniforms.uTexture.value = readTex;
      effectMesh.material = mat;
      renderer.setRenderTarget(out);
      renderer.clear(true, true, true);
      renderer.render(effectScene, effectCamera);
      readTex = out.texture;
      lastOutRt = out;
      writePingA = !writePingA;
    };

    switch (resolved.kind) {
      case "tonal": {
        applyTonalUniforms(materials.tonalMaterial, resolved.uniforms);
        drawWithMaterial(materials.tonalMaterial);
        break;
      }
      case "blur": {
        const { radiusPx, mix } = resolved.params;
        const bm = materials.blurMaterial;
        applyProceduralSpatialUniforms(bm, spatial);
        bm.uniforms.uRadiusPx.value = radiusPx;
        bm.uniforms.uMix.value = mix;
        bm.uniforms.uDirection.value.set(1, 0);
        bm.uniforms.uTexture.value = readTex;
        effectMesh.material = bm;
        const outH = writePingA ? pingA : pingB;
        renderer.setRenderTarget(outH);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);
        readTex = outH.texture;
        writePingA = !writePingA;
        const outV = writePingA ? pingA : pingB;
        bm.uniforms.uTexture.value = readTex;
        bm.uniforms.uDirection.value.set(0, 1);
        renderer.setRenderTarget(outV);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);
        readTex = outV.texture;
        lastOutRt = outV;
        writePingA = !writePingA;
        break;
      }
      case "grain": {
        const gm = materials.grainMaterial;
        gm.uniforms.uGrainAmount.value = resolved.params.amount;
        gm.uniforms.uGrainScale.value = resolved.params.scale;
        gm.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(gm);
        break;
      }
      case "scanlines": {
        const sm = materials.scanlinesMaterial;
        sm.uniforms.uOpacity.value = resolved.params.opacity;
        sm.uniforms.uFrequency.value = resolved.params.frequency;
        sm.uniforms.uThickness.value = resolved.params.thicknessNorm;
        sm.uniforms.uMix.value = resolved.params.mix;
        sm.uniforms.uBreakup.value = resolved.params.breakup;
        sm.uniforms.uWobble.value = resolved.params.wobble;
        sm.uniforms.uDrift.value = resolved.params.drift;
        drawWithMaterial(sm);
        break;
      }
      case "rgb": {
        const rm = materials.rgbMaterial;
        rm.uniforms.uRgbShift.value = resolved.params.rgbShift;
        rm.uniforms.uChromatic.value = resolved.params.chromaticAberration;
        rm.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(rm);
        break;
      }
      case "gradientMap": {
        const gm = materials.gradientMapMaterial;
        if (resolved.params.mode === "preset") {
          applyGradientMapPresetUniforms(gm, resolved.params.presetId);
        } else {
          applyGradientMapStopsUniforms(gm, resolved.params.stops);
        }
        gm.uniforms.uMapMix.value = resolved.params.mapMix;
        gm.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(gm);
        break;
      }
      case "spectralPalette": {
        const sp = materials.spectralPaletteMaterial;
        sp.uniforms.uSpectralMix.value = resolved.params.spectralMix;
        sp.uniforms.uLumaHue.value = resolved.params.lumaHue;
        sp.uniforms.uChroma.value = resolved.params.chroma;
        sp.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(sp);
        break;
      }
      case "paper": {
        const pm = materials.paperMaterial;
        pm.uniforms.uOpacity.value = resolved.params.opacity;
        pm.uniforms.uBlendMode.value = resolved.params.blendMode;
        pm.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(pm);
        break;
      }
      case "relief": {
        const rm = materials.reliefMaterial;
        applyReliefUniforms(rm, resolved.params);
        drawWithMaterial(rm);
        break;
      }
      case "pixelate": {
        const m = materials.pixelateMaterial;
        m.uniforms.uPixelSize.value = resolved.params.pixelSize;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "quantize": {
        const m = materials.quantizeMaterial;
        m.uniforms.uColorLevels.value = resolved.params.colorLevels;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "orderedDither": {
        const m = materials.orderedDitherMaterial;
        m.uniforms.uStrength.value = resolved.params.strength;
        m.uniforms.uLevels.value = resolved.params.levels;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "unsharp": {
        const m = materials.unsharpMaterial;
        m.uniforms.uAmount.value = resolved.params.amount;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "jpegArtifact": {
        const m = materials.jpegArtifactMaterial;
        m.uniforms.uAmount.value = resolved.params.amount;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "edgeInstability": {
        const m = materials.edgeInstabilityMaterial;
        m.uniforms.uAmount.value = resolved.params.amount;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "photocopyStreaks": {
        const m = materials.photocopyStreaksMaterial;
        m.uniforms.uOpacity.value = resolved.params.opacity;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "unevenContrast": {
        const m = materials.unevenContrastMaterial;
        m.uniforms.uAmount.value = resolved.params.amount;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "scratchDust": {
        const m = materials.scratchDustMaterial;
        m.uniforms.uAmount.value = resolved.params.amount;
        m.uniforms.uMix.value = resolved.params.mix;
        drawWithMaterial(m);
        break;
      }
      case "spatial4e": {
        const m = materials.spatialDriftMaterial;
        applySpatial4eUniforms(m, resolved.params, spatialMaskStack);
        drawWithMaterial(m);
        break;
      }
      case "opticalBloom": {
        const p = resolved.params;
        const baseTex = readTex;
        const baseRt = renderTargetForTexture(
          baseTex,
          inputRt,
          pingA,
          pingB,
          pingC,
        );
        const others = [pingA, pingB, pingC].filter((rt) => rt !== baseRt);
        const ex = materials.bloomExtractMaterial;
        const blur = materials.blurMaterial;
        const comp = materials.bloomCompositeMaterial;

        let t0: THREE.WebGLRenderTarget;
        let t1: THREE.WebGLRenderTarget;
        let compositeRt: THREE.WebGLRenderTarget;
        if (others.length === 2) {
          t0 = others[0];
          t1 = others[1];
          compositeRt = t1;
        } else {
          t0 = others[0];
          t1 = others[1];
          compositeRt = others[2];
        }

        applyProceduralSpatialUniforms(ex, spatial);
        ex.uniforms.uTexture.value = baseTex;
        applyBloomExtractUniforms(ex, p.threshold, p.knee);
        effectMesh.material = ex;
        renderer.setRenderTarget(t0);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);

        applyProceduralSpatialUniforms(blur, spatial);
        blur.uniforms.uRadiusPx.value = p.blurRadiusPx;
        blur.uniforms.uMix.value = 1;
        blur.uniforms.uTexture.value = t0.texture;
        blur.uniforms.uDirection.value.set(1, 0);
        effectMesh.material = blur;
        renderer.setRenderTarget(t1);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);

        blur.uniforms.uTexture.value = t1.texture;
        blur.uniforms.uDirection.value.set(0, 1);
        renderer.setRenderTarget(t0);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);
        const blurTex = t0.texture;

        applyProceduralSpatialUniforms(comp, spatial);
        comp.uniforms.uTexture.value = baseTex;
        comp.uniforms.uBloomTex.value = blurTex;
        comp.uniforms.uBloomIntensity.value = p.intensity;
        comp.uniforms.uMix.value = p.mix;
        effectMesh.material = comp;
        renderer.setRenderTarget(compositeRt);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);
        readTex = compositeRt.texture;
        lastOutRt = compositeRt;
        writePingA = readTex !== pingA.texture;
        break;
      }
      case "opticalDiffusion": {
        const p = resolved.params;
        const baseTex = readTex;
        const baseRt = renderTargetForTexture(
          baseTex,
          inputRt,
          pingA,
          pingB,
          pingC,
        );
        const others = [pingA, pingB, pingC].filter((rt) => rt !== baseRt);
        const blur = materials.blurMaterial;
        const dc = materials.lensDiffusionCompositeMaterial;

        let t0: THREE.WebGLRenderTarget;
        let t1: THREE.WebGLRenderTarget;
        let compositeRt: THREE.WebGLRenderTarget;
        if (others.length === 2) {
          t0 = others[0];
          t1 = others[1];
          compositeRt = t0;
        } else {
          t0 = others[0];
          t1 = others[1];
          compositeRt = others[2];
        }

        applyProceduralSpatialUniforms(blur, spatial);
        blur.uniforms.uRadiusPx.value = p.blurRadiusPx;
        blur.uniforms.uMix.value = 1;
        blur.uniforms.uTexture.value = baseTex;
        blur.uniforms.uDirection.value.set(1, 0);
        effectMesh.material = blur;
        renderer.setRenderTarget(t0);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);

        blur.uniforms.uTexture.value = t0.texture;
        blur.uniforms.uDirection.value.set(0, 1);
        renderer.setRenderTarget(t1);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);

        applyProceduralSpatialUniforms(dc, spatial);
        dc.uniforms.uTexture.value = baseTex;
        dc.uniforms.uBlurTex.value = t1.texture;
        dc.uniforms.uDiffusion.value = p.diffusion;
        dc.uniforms.uMix.value = p.mix;
        effectMesh.material = dc;
        renderer.setRenderTarget(compositeRt);
        renderer.clear(true, true, true);
        renderer.render(effectScene, effectCamera);
        readTex = compositeRt.texture;
        lastOutRt = compositeRt;
        writePingA = readTex !== pingA.texture;
        break;
      }
      case "opticalVignette": {
        const vm = materials.vignetteMaterial;
        const p = resolved.params;
        applyProceduralSpatialUniforms(vm, spatial);
        vm.uniforms.uIntensity.value = p.intensity;
        vm.uniforms.uRadius.value = p.radius;
        vm.uniforms.uSoftness.value = p.softness;
        vm.uniforms.uMix.value = p.mix;
        drawWithMaterial(vm);
        break;
      }
      default: {
        const _exhaustive: never = resolved;
        void _exhaustive;
        break;
      }
    }
  }

  effectMesh.material = materials.tonalMaterial;

  if (!ranAny) {
    return { texture: inputRt.texture, outputTarget: null };
  }
  return { texture: readTex, outputTarget: lastOutRt };
}
