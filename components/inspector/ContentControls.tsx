"use client";

import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Layer } from "@/schemas/layer";
import { useMaterialLabStore } from "@/state/useMaterialLabStore";

const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

export function ContentControls({ layer }: { layer: Layer | null }) {
  const setLayerContent = useMaterialLabStore((s) => s.setLayerContent);
  const replaceRasterLayerFile = useMaterialLabStore(
    (s) => s.replaceRasterLayerFile,
  );
  const replaceSvgLayerFile = useMaterialLabStore(
    (s) => s.replaceSvgLayerFile,
  );

  const rasterRef = useRef<HTMLInputElement>(null);
  const svgRef = useRef<HTMLInputElement>(null);

  if (!layer) {
    return (
      <p className="text-xs text-neutral-500">Select a layer to edit content.</p>
    );
  }

  const locked = layer.locked;
  const c = layer.content;

  if (layer.type === "global") {
    return (
      <p className="text-xs text-neutral-600">
      <p className="text-xs text-neutral-600">
        Global layer: no bitmap or text content — open the{" "}
        <span className="font-medium">Recipe</span> tab for the effect stack and parameters.
      </p>
      </p>
    );
  }

  if (c.kind === "background-color") {
    return (
      <div className="space-y-2 text-xs">
        <Label htmlFor="bg-color">Background</Label>
        <div className="flex gap-2">
          <input
            id="bg-color"
            type="color"
            disabled={locked}
            className="h-9 w-12 cursor-pointer rounded border border-neutral-300 disabled:cursor-not-allowed"
            value={c.backgroundColor}
            onChange={(e) =>
              setLayerContent(layer.id, {
                kind: "background-color",
                backgroundColor: e.target.value,
              })
            }
          />
          <Input
            disabled={locked}
            value={c.backgroundColor}
            onChange={(e) =>
              setLayerContent(layer.id, {
                kind: "background-color",
                backgroundColor: e.target.value,
              })
            }
          />
        </div>
      </div>
    );
  }

  if (c.kind === "raster") {
    return (
      <div className="space-y-2 text-xs">
        <div className="text-neutral-700">File: {c.fileName}</div>
        <div className="text-neutral-600">MIME: {c.mimeType}</div>
        <input
          ref={rasterRef}
          type="file"
          accept={
            layer.type === "png-shape"
              ? "image/png"
              : "image/jpeg,image/png,image/webp"
          }
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void replaceRasterLayerFile(layer.id, file);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          disabled={locked}
          className="w-full"
          onClick={() => rasterRef.current?.click()}
        >
          Replace asset
        </Button>
      </div>
    );
  }

  if (c.kind === "svg") {
    return (
      <div className="space-y-2 text-xs">
        <div className="text-neutral-700">File: {c.fileName}</div>
        <input
          ref={svgRef}
          type="file"
          accept=".svg,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void replaceSvgLayerFile(layer.id, file);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          disabled={locked}
          className="w-full"
          onClick={() => svgRef.current?.click()}
        >
          Replace SVG
        </Button>
      </div>
    );
  }

  if (c.kind === "text") {
    return (
      <div className="space-y-3 text-xs">
        <div className="space-y-1">
          <Label htmlFor="txt-body">Text</Label>
          <textarea
            id="txt-body"
            disabled={locked}
            className={cn(
              "flex min-h-24 w-full rounded border border-neutral-300 bg-white px-2 py-1 text-sm text-neutral-900",
            )}
            value={c.text}
            onChange={(e) =>
              setLayerContent(layer.id, { ...c, text: e.target.value })
            }
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="txt-font">Font family</Label>
          <Input
            id="txt-font"
            disabled={locked}
            value={c.fontFamily}
            onChange={(e) =>
              setLayerContent(layer.id, { ...c, fontFamily: e.target.value })
            }
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="txt-size">Size</Label>
            <Input
              id="txt-size"
              type="number"
              disabled={locked}
              value={c.fontSize}
              onChange={(e) =>
                setLayerContent(layer.id, {
                  ...c,
                  fontSize: Number.parseFloat(e.target.value) || 1,
                })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Weight</Label>
            <Select
              disabled={locked}
              value={String(c.fontWeight)}
              onValueChange={(v) =>
                setLayerContent(layer.id, {
                  ...c,
                  fontWeight: Number.parseInt(v, 10),
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WEIGHTS.map((w) => (
                  <SelectItem key={w} value={String(w)}>
                    {w}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="txt-lh">Line height</Label>
            <Input
              id="txt-lh"
              type="number"
              step={0.05}
              disabled={locked}
              value={c.lineHeight}
              onChange={(e) =>
                setLayerContent(layer.id, {
                  ...c,
                  lineHeight: Number.parseFloat(e.target.value) || 1,
                })
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="txt-ls">Letter spacing</Label>
            <Input
              id="txt-ls"
              type="number"
              step={0.5}
              disabled={locked}
              value={c.letterSpacing}
              onChange={(e) =>
                setLayerContent(layer.id, {
                  ...c,
                  letterSpacing: Number.parseFloat(e.target.value) || 0,
                })
              }
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="txt-fill">Fill</Label>
          <div className="flex gap-2">
            <input
              id="txt-fill"
              type="color"
              disabled={locked}
              className="h-9 w-12 cursor-pointer rounded border border-neutral-300"
              value={c.fill.length === 7 ? c.fill : "#000000"}
              onChange={(e) =>
                setLayerContent(layer.id, { ...c, fill: e.target.value })
              }
            />
            <Input
              disabled={locked}
              value={c.fill}
              onChange={(e) =>
                setLayerContent(layer.id, { ...c, fill: e.target.value })
              }
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label>Align</Label>
          <Select
            disabled={locked}
            value={c.align}
            onValueChange={(v) =>
              setLayerContent(layer.id, {
                ...c,
                align: v as typeof c.align,
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">left</SelectItem>
              <SelectItem value="center">center</SelectItem>
              <SelectItem value="right">right</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    );
  }

  return (
    <p className="text-xs text-neutral-500">Unknown layer content.</p>
  );
}
