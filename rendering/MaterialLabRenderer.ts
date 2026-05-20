import * as THREE from "three";

import { validateExportScaleValue } from "@/lib/export-scale";
import type { RenderDescription } from "@/schemas/render-description";

import {
  configureLayerRasterMaterial,
  createFuserCompositeBlendShader,
  mapBlendModeToShaderUniform,
} from "@/rendering/compositing";
import { createSeparableBlurMaterial } from "@/rendering/effects/blurGaussianMaterial";
import { createBloomCompositeMaterial } from "@/rendering/effects/bloomCompositeMaterial";
import { createBloomExtractMaterial } from "@/rendering/effects/bloomExtractMaterial";
import { createEdgeInstabilityMaterial } from "@/rendering/effects/edgeInstabilityMaterial";
import { createGrainNoiseMaterial } from "@/rendering/effects/grainNoiseMaterial";
import { createGradientMapMaterial } from "@/rendering/effects/gradientMapMaterial";
import { createJpegArtifactMaterial } from "@/rendering/effects/jpegArtifactMaterial";
import { createLensDiffusionCompositeMaterial } from "@/rendering/effects/lensDiffusionCompositeMaterial";
import { createOrderedDitherMaterial } from "@/rendering/effects/orderedDitherMaterial";
import { createPaperOverlayMaterial } from "@/rendering/effects/paperOverlayMaterial";
import { createPhotocopyStreaksMaterial } from "@/rendering/effects/photocopyStreaksMaterial";
import { createPixelateMaterial } from "@/rendering/effects/pixelateMaterial";
import { createProceduralSpatialContext } from "@/rendering/effects/proceduralSpatial";
import { createQuantizeMaterial } from "@/rendering/effects/quantizeMaterial";
import { createReliefEmbossMaterial } from "@/rendering/effects/reliefEmbossMaterial";
import {
  type RecipeEffectMaterialsBundle,
  runRecipeEffectStack,
} from "@/rendering/effects/runRecipeEffectStack";
import { createRgbShiftMaterial } from "@/rendering/effects/rgbShiftMaterial";
import { createScanlinesMaterial } from "@/rendering/effects/scanlinesMaterial";
import { createScratchDustMaterial } from "@/rendering/effects/scratchDustMaterial";
import { createSpatialDriftMaterial } from "@/rendering/effects/spatialDriftMaterial";
import { createSpectralPaletteMaterial } from "@/rendering/effects/spectralPaletteMaterial";
import { createTonalEffectMaterial } from "@/rendering/effects/tonal/tonalShaderMaterial";
import { createUnevenContrastMaterial } from "@/rendering/effects/unevenContrastMaterial";
import { createUnsharpSharpenMaterial } from "@/rendering/effects/unsharpSharpenMaterial";
import { createVignetteMaterial } from "@/rendering/effects/vignetteMaterial";
import {
  loadTextureForRenderSource,
  signatureForCache,
  type LoadedLayerTexture,
  type VectorRasterizationOptions,
} from "@/rendering/sources/loadTextureForRenderSource";

function stableDescriptionKey(
  desc: RenderDescription,
  rasterWidth: number,
  rasterHeight: number,
): string {
  const { updatedAt: _, ...rest } = desc;
  void _;
  return JSON.stringify({ ...rest, __raster: { w: rasterWidth, h: rasterHeight } });
}

function disposeMesh(mesh: THREE.Mesh): void {
  mesh.geometry.dispose();
  const m = mesh.material;
  if (Array.isArray(m)) m.forEach((x) => x.dispose());
  else m.dispose();
}

function makeRenderTarget(
  width: number,
  height: number,
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    colorSpace: THREE.NoColorSpace,
  });
}

/**
 * WebGL-first compositor. Holds all Three.js objects internally.
 * React/Zustand must only pass serializable {@link RenderDescription} snapshots.
 *
 * Pipeline summary: `rendering/ARCHITECTURE_NOTES.md` and `rendering/effects/PHASE_4A5.md`.
 */
export class MaterialLabRenderer {
  private container: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;

  private readonly layerScene = new THREE.Scene();
  private readonly layerCamera: THREE.OrthographicCamera;

  private readonly compositeScene = new THREE.Scene();
  private readonly compositeMaterial: THREE.ShaderMaterial;
  private readonly compositeMesh: THREE.Mesh;
  private readonly fullscreenCamera: THREE.OrthographicCamera;

  private readonly blitScene = new THREE.Scene();
  private readonly blitMaterial: THREE.MeshBasicMaterial;
  private readonly blitMesh: THREE.Mesh;

  private readonly effectScene = new THREE.Scene();
  private readonly tonalMaterial: THREE.ShaderMaterial;
  private readonly spatialDriftMaterial: THREE.ShaderMaterial;
  private readonly effectMesh: THREE.Mesh;
  private readonly recipeEffectMaterials: RecipeEffectMaterialsBundle;

  private readonly textureCache = new Map<
    string,
    { signature: string; load: LoadedLayerTexture }
  >();

  private renderGeneration = 0;
  private lastComposedKey = "";

  private rtA: THREE.WebGLRenderTarget | null = null;
  private rtB: THREE.WebGLRenderTarget | null = null;
  private layerRt: THREE.WebGLRenderTarget | null = null;
  private effectPingA: THREE.WebGLRenderTarget | null = null;
  private effectPingB: THREE.WebGLRenderTarget | null = null;
  private effectPingC: THREE.WebGLRenderTarget | null = null;
  private rtW = 0;
  private rtH = 0;

  /** Holds the last fully composited framebuffer for stable-key redraws. */
  private presentTarget: THREE.WebGLRenderTarget | null = null;

  constructor() {
    THREE.ColorManagement.enabled = true;

    this.layerCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
    this.layerCamera.position.set(0, 0, 100);
    this.layerCamera.lookAt(0, 0, 0);

    this.fullscreenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2);
    this.fullscreenCamera.position.set(0, 0, 1);
    this.fullscreenCamera.lookAt(0, 0, 0);

    const { vertexShader, fragmentShader } = createFuserCompositeBlendShader();
    this.compositeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uAccumulator: { value: null },
        uLayer: { value: null },
        uBlendMode: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new THREE.PlaneGeometry(2, 2);
    this.compositeMesh = new THREE.Mesh(quad, this.compositeMaterial);
    this.compositeScene.add(this.compositeMesh);

    this.blitMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.blitMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blitMaterial);
    this.blitScene.add(this.blitMesh);

    this.tonalMaterial = createTonalEffectMaterial();
    this.spatialDriftMaterial = createSpatialDriftMaterial();
    this.effectMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      this.tonalMaterial,
    );
    this.effectScene.add(this.effectMesh);
    this.recipeEffectMaterials = {
      tonalMaterial: this.tonalMaterial,
      blurMaterial: createSeparableBlurMaterial(),
      grainMaterial: createGrainNoiseMaterial(),
      scanlinesMaterial: createScanlinesMaterial(),
      rgbMaterial: createRgbShiftMaterial(),
      paperMaterial: createPaperOverlayMaterial(),
      pixelateMaterial: createPixelateMaterial(),
      quantizeMaterial: createQuantizeMaterial(),
      orderedDitherMaterial: createOrderedDitherMaterial(),
      unsharpMaterial: createUnsharpSharpenMaterial(),
      jpegArtifactMaterial: createJpegArtifactMaterial(),
      edgeInstabilityMaterial: createEdgeInstabilityMaterial(),
      photocopyStreaksMaterial: createPhotocopyStreaksMaterial(),
      unevenContrastMaterial: createUnevenContrastMaterial(),
      scratchDustMaterial: createScratchDustMaterial(),
      reliefMaterial: createReliefEmbossMaterial(),
      spatialDriftMaterial: this.spatialDriftMaterial,
      bloomExtractMaterial: createBloomExtractMaterial(),
      bloomCompositeMaterial: createBloomCompositeMaterial(),
      lensDiffusionCompositeMaterial: createLensDiffusionCompositeMaterial(),
      vignetteMaterial: createVignetteMaterial(),
      gradientMapMaterial: createGradientMapMaterial(),
      spectralPaletteMaterial: createSpectralPaletteMaterial(),
    };
  }

  mount(container: HTMLElement): void {
    if (this.container) this.unmount();
    this.container = container;
    const r = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setClearColor(0x000000, 0);
    this.renderer = r;
    container.appendChild(r.domElement);
    r.domElement.style.display = "block";
    r.domElement.style.width = "100%";
    r.domElement.style.height = "100%";
  }

  /**
   * Headless GL context (canvas not inserted into the DOM). Use for PNG export so preview
   * renderer state and caches stay isolated.
   */
  mountHeadless(): void {
    if (this.container) this.unmount();
    this.container = null;
    const canvas = document.createElement("canvas");
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setClearColor(0x000000, 0);
    this.renderer = r;
  }

  unmount(): void {
    if (this.renderer && this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.renderer?.dispose();
    this.renderer = null;
    this.container = null;
  }

  dispose(): void {
    for (const { load } of this.textureCache.values()) {
      load.texture.dispose();
    }
    this.textureCache.clear();
    this.disposeRenderTargets();
    this.compositeMaterial.dispose();
    this.compositeMesh.geometry.dispose();
    this.tonalMaterial.dispose();
    this.spatialDriftMaterial.dispose();
    this.recipeEffectMaterials.blurMaterial.dispose();
    this.recipeEffectMaterials.grainMaterial.dispose();
    this.recipeEffectMaterials.scanlinesMaterial.dispose();
    this.recipeEffectMaterials.rgbMaterial.dispose();
    this.recipeEffectMaterials.paperMaterial.dispose();
    this.recipeEffectMaterials.pixelateMaterial.dispose();
    this.recipeEffectMaterials.quantizeMaterial.dispose();
    this.recipeEffectMaterials.orderedDitherMaterial.dispose();
    this.recipeEffectMaterials.unsharpMaterial.dispose();
    this.recipeEffectMaterials.jpegArtifactMaterial.dispose();
    this.recipeEffectMaterials.edgeInstabilityMaterial.dispose();
    this.recipeEffectMaterials.photocopyStreaksMaterial.dispose();
    this.recipeEffectMaterials.unevenContrastMaterial.dispose();
    this.recipeEffectMaterials.scratchDustMaterial.dispose();
    this.recipeEffectMaterials.reliefMaterial.dispose();
    this.recipeEffectMaterials.bloomExtractMaterial.dispose();
    this.recipeEffectMaterials.bloomCompositeMaterial.dispose();
    this.recipeEffectMaterials.lensDiffusionCompositeMaterial.dispose();
    this.recipeEffectMaterials.vignetteMaterial.dispose();
    this.recipeEffectMaterials.gradientMapMaterial.dispose();
    this.recipeEffectMaterials.spectralPaletteMaterial.dispose();
    this.effectMesh.geometry.dispose();
    this.blitMaterial.dispose();
    this.blitMesh.geometry.dispose();
    this.unmount();
  }

  private disposeRenderTargets(): void {
    this.rtA?.dispose();
    this.rtB?.dispose();
    this.layerRt?.dispose();
    this.effectPingA?.dispose();
    this.effectPingB?.dispose();
    this.effectPingC?.dispose();
    this.rtA = null;
    this.rtB = null;
    this.layerRt = null;
    this.effectPingA = null;
    this.effectPingB = null;
    this.effectPingC = null;
    this.rtW = 0;
    this.rtH = 0;
    this.presentTarget = null;
  }

  private ensureRenderTargets(renderer: THREE.WebGLRenderer): void {
    const rw = Math.max(1, Math.floor(renderer.domElement.width));
    const rh = Math.max(1, Math.floor(renderer.domElement.height));
    if (this.rtA && this.rtW === rw && this.rtH === rh) return;
    this.disposeRenderTargets();
    this.rtA = makeRenderTarget(rw, rh);
    this.rtB = makeRenderTarget(rw, rh);
    this.layerRt = makeRenderTarget(rw, rh);
    this.effectPingA = makeRenderTarget(rw, rh);
    this.effectPingB = makeRenderTarget(rw, rh);
    this.effectPingC = makeRenderTarget(rw, rh);
    this.rtW = rw;
    this.rtH = rh;
  }

  private updateLayerCamera(canvasW: number, canvasH: number): void {
    const halfW = canvasW / 2;
    const halfH = canvasH / 2;
    this.layerCamera.left = -halfW;
    this.layerCamera.right = halfW;
    this.layerCamera.top = halfH;
    this.layerCamera.bottom = -halfH;
    this.layerCamera.updateProjectionMatrix();
    this.layerCamera.position.set(0, 0, 100);
    this.layerCamera.lookAt(0, 0, 0);
  }

  private pruneTextureCache(validSourceIds: ReadonlySet<string>): void {
    for (const key of [...this.textureCache.keys()]) {
      if (!validSourceIds.has(key)) {
        this.textureCache.get(key)!.load.texture.dispose();
        this.textureCache.delete(key);
      }
    }
  }

  private async ensureCachedTexture(
    sourceId: string,
    source: RenderDescription["sources"][string],
    desc: RenderDescription,
    generation: number,
    options: VectorRasterizationOptions = {},
  ): Promise<LoadedLayerTexture | null> {
    if (generation !== this.renderGeneration) return null;
    const sig = signatureForCache(sourceId, source, desc.canvas, options);
    const hit = this.textureCache.get(sourceId);
    if (hit && hit.signature === sig) return hit.load;
    if (hit) {
      hit.load.texture.dispose();
      this.textureCache.delete(sourceId);
    }
    const load = await loadTextureForRenderSource(source, desc.canvas, options);
    if (generation !== this.renderGeneration) return null;
    if (!load) return null;
    this.textureCache.set(sourceId, { signature: sig, load });
    return load;
  }

  private vectorRasterOptionsForLayer(
    source: RenderDescription["sources"][string],
    layer: RenderDescription["layers"][number],
    outputPixelScale: number,
  ): VectorRasterizationOptions {
    if (source.kind !== "svg-text" && source.kind !== "text") {
      return {};
    }
    const transformScale = Math.max(
      Math.abs(layer.transform.scaleX),
      Math.abs(layer.transform.scaleY),
    );
    return {
      rasterScale: Math.max(1, transformScale * outputPixelScale),
    };
  }

  private blitToScreen(source: THREE.WebGLRenderTarget): void {
    if (!this.renderer) return;
    this.renderer.setRenderTarget(null);
    source.texture.colorSpace = THREE.SRGBColorSpace;
    this.blitMaterial.map = source.texture;
    this.blitMaterial.needsUpdate = true;
    this.renderer.render(this.blitScene, this.fullscreenCamera);
  }

  /**
   * Same pipeline as preview, but drawing-buffer size is
   * `floor(logicalW × exportScale) × floor(logicalH × exportScale)` at pixel ratio **1** so
   * shader semantics (`uLogicalSize`) still match {@link RenderDescription.canvas} logical size.
   * **Throws** if `exportScale` is not finite or outside **`MIN_EXPORT_SCALE`…`MAX_EXPORT_SCALE`**
   * (`lib/export-scale.ts`, **`validateExportScaleValue`**) — never clamps.
   */
  async renderExportFrame(description: RenderDescription): Promise<void> {
    await this.renderInternal(description, "export");
  }

  /** Requires prior {@link mountHeadless}; encodes the last presented export frame. */
  readExportCanvasAsPngBlob(): Promise<Blob | null> {
    const canvas = this.renderer?.domElement;
    if (!canvas) return Promise.resolve(null);
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  /** Match internal RT color spaces before draws (linear working space). */
  private resetIntermediateTextureColorSpaces(): void {
    if (this.rtA) this.rtA.texture.colorSpace = THREE.NoColorSpace;
    if (this.rtB) this.rtB.texture.colorSpace = THREE.NoColorSpace;
    if (this.layerRt) this.layerRt.texture.colorSpace = THREE.NoColorSpace;
    if (this.effectPingA)
      this.effectPingA.texture.colorSpace = THREE.NoColorSpace;
    if (this.effectPingB)
      this.effectPingB.texture.colorSpace = THREE.NoColorSpace;
    if (this.effectPingC)
      this.effectPingC.texture.colorSpace = THREE.NoColorSpace;
  }

  async render(description: RenderDescription): Promise<void> {
    await this.renderInternal(description, "preview");
  }

  private async renderInternal(
    description: RenderDescription,
    mode: "preview" | "export",
  ): Promise<void> {
    if (!this.renderer) return;

    const logicalW = Math.max(1, Math.floor(description.canvas.width));
    const logicalH = Math.max(1, Math.floor(description.canvas.height));
    let pixelW: number;
    let pixelH: number;

    if (mode === "preview") {
      const dpr = Math.min(
        typeof window !== "undefined" ? window.devicePixelRatio : 1,
        2,
      );
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(logicalW, logicalH, false);
      pixelW = Math.max(1, Math.floor(this.renderer.domElement.width));
      pixelH = Math.max(1, Math.floor(this.renderer.domElement.height));
    } else {
      const scaleCheck = validateExportScaleValue(
        description.canvas.exportScale,
      );
      if (!scaleCheck.ok) {
        throw new Error(scaleCheck.message);
      }
      const scale = scaleCheck.scale;
      this.renderer.setPixelRatio(1);
      pixelW = Math.max(1, Math.floor(logicalW * scale));
      pixelH = Math.max(1, Math.floor(logicalH * scale));
      this.renderer.setSize(pixelW, pixelH, false);
    }

    this.ensureRenderTargets(this.renderer);
    this.resetIntermediateTextureColorSpaces();
    this.updateLayerCamera(logicalW, logicalH);

    if (
      !this.rtA ||
      !this.rtB ||
      !this.layerRt ||
      !this.effectPingA ||
      !this.effectPingB ||
      !this.effectPingC
    ) {
      return;
    }

    this.pruneTextureCache(new Set(Object.keys(description.sources)));

    const stableKey = stableDescriptionKey(description, pixelW, pixelH);
    const proceduralSpatial = createProceduralSpatialContext(description);

    if (stableKey === this.lastComposedKey && this.presentTarget) {
      this.blitToScreen(this.presentTarget);
      return;
    }

    const generation = ++this.renderGeneration;

    let accRead = this.rtA;
    let accWrite = this.rtB;

    this.renderer.setRenderTarget(accRead);
    this.renderer.clear(true, true, true);

    const sorted = [...description.layers].sort((a, b) => a.order - b.order);
    let renderOrder = 0;

    for (const layer of sorted) {
      if (generation !== this.renderGeneration) {
        return;
      }

      if (!layer.visible) continue;
      if (!layer.sourceId) continue;

      const source = description.sources[layer.sourceId];
      if (!source || source.kind === "none") continue;

      const vectorRasterOptions = this.vectorRasterOptionsForLayer(
        source,
        layer,
        mode === "preview"
          ? Math.min(
              typeof window !== "undefined" ? window.devicePixelRatio : 1,
              2,
            )
          : description.canvas.exportScale,
      );

      const load = await this.ensureCachedTexture(
        layer.sourceId,
        source,
        description,
        generation,
        vectorRasterOptions,
      );
      if (generation !== this.renderGeneration) {
        return;
      }
      if (!load) continue;

      const tex = load.texture;

      const pw = load.planeWidth;
      const ph = load.planeHeight;

      const geom = new THREE.PlaneGeometry(pw, ph);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: Math.max(0, Math.min(1, layer.transform.opacity)),
        depthTest: false,
        depthWrite: false,
      });
      configureLayerRasterMaterial(mat);

      const mesh = new THREE.Mesh(geom, mat);
      mesh.renderOrder = renderOrder;

      const sx = layer.transform.scaleX;
      const sy = layer.transform.scaleY;
      const cx = layer.transform.x + (pw * sx) / 2;
      const cy = layer.transform.y + (ph * sy) / 2;
      mesh.position.set(cx - logicalW / 2, logicalH / 2 - cy, -renderOrder * 1e-4);

      mesh.scale.set(sx, sy, 1);
      mesh.rotation.z = (-layer.transform.rotation * Math.PI) / 180;

      if (generation !== this.renderGeneration) {
        disposeMesh(mesh);
        return;
      }

      this.layerScene.add(mesh);
      this.renderer.setRenderTarget(this.layerRt);
      this.renderer.clear(true, true, true);
      this.renderer.render(this.layerScene, this.layerCamera);
      this.layerScene.remove(mesh);
      disposeMesh(mesh);

      if (generation !== this.renderGeneration) {
        return;
      }

      const stackResult = runRecipeEffectStack(
        this.renderer,
        layer.appliedRecipe,
        this.layerRt,
        this.effectPingA,
        this.effectPingB,
        this.effectPingC,
        this.effectScene,
        this.fullscreenCamera,
        this.effectMesh,
        this.recipeEffectMaterials,
        proceduralSpatial,
      );
      const layerTexForComposite = stackResult.texture;

      const routing = mapBlendModeToShaderUniform(layer.transform.blendMode);
      this.compositeMaterial.uniforms.uAccumulator.value = accRead.texture;
      this.compositeMaterial.uniforms.uLayer.value = layerTexForComposite;
      this.compositeMaterial.uniforms.uBlendMode.value = routing.uniform;

      this.renderer.setRenderTarget(accWrite);
      this.renderer.clear(true, true, true);
      this.renderer.render(this.compositeScene, this.fullscreenCamera);

      [accRead, accWrite] = [accWrite, accRead];
      renderOrder += 1;
    }

    if (generation !== this.renderGeneration) {
      return;
    }

    /** Flattened composition in `accRead` before optional full-frame global recipe stack (Phase 4A.5). */
    let presentRt = accRead;
    const global = description.global;
    if (global?.visible && global.appliedRecipe) {
      const globalResult = runRecipeEffectStack(
        this.renderer,
        global.appliedRecipe,
        presentRt,
        this.effectPingA,
        this.effectPingB,
        this.effectPingC,
        this.effectScene,
        this.fullscreenCamera,
        this.effectMesh,
        this.recipeEffectMaterials,
        proceduralSpatial,
      );
      if (globalResult.outputTarget) {
        presentRt = globalResult.outputTarget;
      }
    }

    this.presentTarget = presentRt;
    this.blitToScreen(presentRt);
    this.lastComposedKey = stableKey;
  }
}
