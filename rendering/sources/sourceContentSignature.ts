import type { RenderSource } from "@/schemas/render-description";

/** Stable string for cache invalidation (serializable snapshot of source payload). */
export function sourceContentSignature(source: RenderSource): string {
  switch (source.kind) {
    case "none":
      return "none";
    case "solid":
      return `solid:${source.color}`;
    case "raster-data-url":
      return `raster:${source.mimeType}:${source.dataUrl.length}:${source.dataUrl.slice(0, 64)}`;
    case "svg-text":
      return `svg:${source.svg.length}:${source.svg.slice(0, 200)}`;
    case "text":
      return `text:${JSON.stringify(source)}`;
    default: {
      const _exhaustive: never = source;
      return `unknown:${JSON.stringify(_exhaustive)}`;
    }
  }
}
