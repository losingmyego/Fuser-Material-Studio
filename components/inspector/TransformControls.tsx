"use client";

import { Button } from "@/components/ui/button";
import { BLEND_MODE_OPTIONS } from "@/schemas/blend-mode";
import type { Layer, LayerTransform } from "@/schemas/layer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isVisualTransformLayer } from "@/lib/layer-layout-actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useMaterialLabStore } from "@/state/useMaterialLabStore";

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export function TransformControls({ layer }: { layer: Layer | null }) {
  const patchLayerTransform = useMaterialLabStore(
    (s) => s.patchLayerTransform,
  );
  const fitSelectedLayerToCanvas = useMaterialLabStore(
    (s) => s.fitSelectedLayerToCanvas,
  );
  const fillSelectedLayerToCanvas = useMaterialLabStore(
    (s) => s.fillSelectedLayerToCanvas,
  );
  const centerSelectedLayerOnCanvas = useMaterialLabStore(
    (s) => s.centerSelectedLayerOnCanvas,
  );
  const resetSelectedLayerTransform = useMaterialLabStore(
    (s) => s.resetSelectedLayerTransform,
  );

  if (!layer) {
    return (
      <p className="text-xs text-neutral-500">Select a layer to edit transform.</p>
    );
  }

  if (layer.type === "global") {
    return (
      <p className="text-xs text-neutral-600">
        Global layer: transforms are not used — recipe runs on the full composite after all other
        layers.
      </p>
    );
  }

  const locked = layer.locked;
  const t: LayerTransform = layer.transform;
  const supportsCanvasFitFill =
    layer.type === "image" || layer.type === "png-shape" || layer.type === "svg";

  const update = (patch: Partial<LayerTransform>) => {
    if (!locked) patchLayerTransform(layer.id, patch);
  };

  const opacityPercent = Math.round(t.opacity * 100);

  return (
    <div className="space-y-3 text-xs">
      {isVisualTransformLayer(layer) ? (
        <div className="space-y-2 rounded border border-neutral-200 bg-neutral-50 p-2">
          <div className="font-medium text-neutral-800">Layout</div>
          <div className="grid grid-cols-2 gap-1">
            {supportsCanvasFitFill ? (
              <>
                <Button
                  type="button"
                  className="h-7 px-2 text-xs"
                  onClick={() => void fitSelectedLayerToCanvas()}
                >
                  Fit
                </Button>
                <Button
                  type="button"
                  className="h-7 px-2 text-xs"
                  onClick={() => void fillSelectedLayerToCanvas()}
                >
                  Fill
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              className="h-7 px-2 text-xs"
              onClick={() => void centerSelectedLayerOnCanvas()}
            >
              Center
            </Button>
            <Button
              type="button"
              className="h-7 px-2 text-xs"
              onClick={() => resetSelectedLayerTransform()}
            >
              Reset
            </Button>
          </div>
          <p className="text-[10px] leading-snug text-neutral-500">
            Uses logical canvas size, not the displayed preview size.
            {layer.type === "text"
              ? " Fit/Fill are deferred for text until typography sizing controls exist."
              : ""}
          </p>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="tf-x">X</Label>
          <Input
            id="tf-x"
            type="number"
            disabled={locked}
            value={t.x}
            onChange={(e) =>
              update({ x: Number.parseFloat(e.target.value) || 0 })
            }
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tf-y">Y</Label>
          <Input
            id="tf-y"
            type="number"
            disabled={locked}
            value={t.y}
            onChange={(e) =>
              update({ y: Number.parseFloat(e.target.value) || 0 })
            }
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tf-sx">Scale X</Label>
          <Input
            id="tf-sx"
            type="number"
            disabled={locked}
            value={t.scaleX}
            step={0.01}
            onChange={(e) =>
              update({ scaleX: Number.parseFloat(e.target.value) || 0 })
            }
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tf-sy">Scale Y</Label>
          <Input
            id="tf-sy"
            type="number"
            disabled={locked}
            value={t.scaleY}
            step={0.01}
            onChange={(e) =>
              update({ scaleY: Number.parseFloat(e.target.value) || 0 })
            }
          />
        </div>
        <div className="col-span-2 space-y-1">
          <Label htmlFor="tf-rot">Rotation (deg)</Label>
          <Input
            id="tf-rot"
            type="number"
            disabled={locked}
            value={t.rotation}
            onChange={(e) =>
              update({ rotation: Number.parseFloat(e.target.value) || 0 })
            }
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Opacity ({opacityPercent}%)</Label>
        <Slider
          disabled={locked}
          min={0}
          max={100}
          step={1}
          value={[opacityPercent]}
          onValueChange={(v) =>
            update({ opacity: round4((v[0] ?? 0) / 100) })
          }
        />
      </div>
      <div className="space-y-1">
        <Label>Blend mode</Label>
        <Select
          disabled={locked}
          value={t.blendMode}
          onValueChange={(value) =>
            update({ blendMode: value as LayerTransform["blendMode"] })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BLEND_MODE_OPTIONS.map((mode) => (
              <SelectItem key={mode} value={mode}>
                {mode}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
