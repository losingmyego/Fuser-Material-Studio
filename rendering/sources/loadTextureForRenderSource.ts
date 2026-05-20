import * as THREE from "three";

import type { RenderDescription } from "@/schemas/render-description";
import type { RenderSource } from "@/schemas/render-description";

import { sourceContentSignature } from "@/rendering/sources/sourceContentSignature";
import { rasterizeSvgToCanvas } from "@/rendering/sources/rasterizeSvgSource";
import {
  measureTextSource,
  rasterizeTextSource,
} from "@/rendering/sources/rasterizeTextSource";

export type LoadedLayerTexture = {
  texture: THREE.Texture;
  /** Pixel width / height of the source quad (before layer transform scale). */
  planeWidth: number;
  planeHeight: number;
};

export const MAX_VECTOR_RASTER_TEXTURE_DIMENSION = 4096;

export type VectorRasterizationOptions = {
  /** Multiplier for SVG/text texture density. Geometry size is unchanged. */
  rasterScale?: number;
};

const loader = new THREE.TextureLoader();

function configureColorTexture(tex: THREE.Texture): void {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
}

function vectorTargetSize(
  width: number,
  height: number,
  rasterScale: number,
): { width: number; height: number } {
  const safeScale = Math.max(1, rasterScale);
  let targetW = Math.max(1, Math.ceil(width * safeScale));
  let targetH = Math.max(1, Math.ceil(height * safeScale));
  const capScale = Math.min(
    1,
    MAX_VECTOR_RASTER_TEXTURE_DIMENSION / Math.max(targetW, targetH),
  );
  targetW = Math.max(1, Math.floor(targetW * capScale));
  targetH = Math.max(1, Math.floor(targetH * capScale));
  return { width: targetW, height: targetH };
}

export async function loadTextureForRenderSource(
  source: RenderSource,
  canvasSize: RenderDescription["canvas"],
  options: VectorRasterizationOptions = {},
): Promise<LoadedLayerTexture | null> {
  switch (source.kind) {
    case "none":
      return null;
    case "solid": {
      const w = Math.max(1, canvasSize.width);
      const h = Math.max(1, canvasSize.height);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = source.color;
      ctx.fillRect(0, 0, w, h);
      const tex = new THREE.CanvasTexture(canvas);
      configureColorTexture(tex);
      return { texture: tex, planeWidth: w, planeHeight: h };
    }
    case "raster-data-url": {
      const tex = await loader.loadAsync(source.dataUrl);
      configureColorTexture(tex);
      const img = tex.image as HTMLImageElement;
      const pw = img?.naturalWidth || img?.width || 1;
      const ph = img?.naturalHeight || img?.height || 1;
      return { texture: tex, planeWidth: pw, planeHeight: ph };
    }
    case "svg-text": {
      const rasterScale = options.rasterScale ?? 1;
      const initial = await rasterizeSvgToCanvas(source.svg);
      const target = vectorTargetSize(
        initial.width,
        initial.height,
        rasterScale,
      );
      const { canvas, width, height } = await rasterizeSvgToCanvas(source.svg, {
        targetWidth: target.width,
        targetHeight: target.height,
      });
      const tex = new THREE.CanvasTexture(canvas);
      configureColorTexture(tex);
      return { texture: tex, planeWidth: width, planeHeight: height };
    }
    case "text": {
      const logical = measureTextSource(source);
      const target = vectorTargetSize(
        logical.width,
        logical.height,
        options.rasterScale ?? 1,
      );
      const canvas = rasterizeTextSource(source, {
        targetWidth: target.width,
        targetHeight: target.height,
      });
      const tex = new THREE.CanvasTexture(canvas);
      configureColorTexture(tex);
      return {
        texture: tex,
        planeWidth: logical.width,
        planeHeight: logical.height,
      };
    }
    default: {
      const _e: never = source;
      void _e;
      return null;
    }
  }
}

export function signatureForCache(
  sourceId: string,
  source: RenderSource,
  canvasSize: RenderDescription["canvas"],
  options: VectorRasterizationOptions = {},
): string {
  const rasterScale =
    source.kind === "svg-text" || source.kind === "text"
      ? `|vectorRasterScale:${Math.max(1, options.rasterScale ?? 1).toFixed(4)}`
      : "";
  const solidCanvasSize =
    source.kind === "solid"
      ? `|canvas:${Math.max(1, canvasSize.width)}x${Math.max(1, canvasSize.height)}`
      : "";
  return `${sourceId}|${sourceContentSignature(source)}${solidCanvasSize}${rasterScale}`;
}
