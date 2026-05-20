"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useMaterialLabStore } from "@/state/useMaterialLabStore";

export function AddLayerMenu() {
  const [open, setOpen] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pngInputRef = useRef<HTMLInputElement>(null);
  const svgInputRef = useRef<HTMLInputElement>(null);

  const addBackgroundColorLayer = useMaterialLabStore(
    (s) => s.addBackgroundColorLayer,
  );
  const addTextLayer = useMaterialLabStore((s) => s.addTextLayer);
  const addGlobalLayer = useMaterialLabStore((s) => s.addGlobalLayer);
  const addImageLayerFromFile = useMaterialLabStore(
    (s) => s.addImageLayerFromFile,
  );
  const addPngShapeFromFile = useMaterialLabStore(
    (s) => s.addPngShapeFromFile,
  );
  const addSvgLayerFromFile = useMaterialLabStore(
    (s) => s.addSvgLayerFromFile,
  );
  const hasGlobal = useMaterialLabStore((s) =>
    s.layers.some((l) => l.type === "global"),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button">Add layer</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add layer</DialogTitle>
          <DialogDescription>
            Choose a layer type. Upload types open a file picker.
          </DialogDescription>
        </DialogHeader>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void addImageLayerFromFile(file);
            e.target.value = "";
            setOpen(false);
          }}
        />
        <input
          ref={pngInputRef}
          type="file"
          accept="image/png"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void addPngShapeFromFile(file);
            e.target.value = "";
            setOpen(false);
          }}
        />
        <input
          ref={svgInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void addSvgLayerFromFile(file);
            e.target.value = "";
            setOpen(false);
          }}
        />
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            className="w-full justify-start"
            onClick={() => {
              addBackgroundColorLayer();
              setOpen(false);
            }}
          >
            Background color
          </Button>
          <Button
            type="button"
            className="w-full justify-start"
            onClick={() => imageInputRef.current?.click()}
          >
            Upload image (JPG / PNG / WebP)
          </Button>
          <Button
            type="button"
            className="w-full justify-start"
            onClick={() => pngInputRef.current?.click()}
          >
            Upload PNG shape
          </Button>
          <Button
            type="button"
            className="w-full justify-start"
            onClick={() => svgInputRef.current?.click()}
          >
            Upload SVG
          </Button>
          <Button
            type="button"
            className="w-full justify-start"
            onClick={() => {
              addTextLayer();
              setOpen(false);
            }}
          >
            Text
          </Button>
          <Button
            type="button"
            className="w-full justify-start"
            disabled={hasGlobal}
            onClick={() => {
              addGlobalLayer();
              setOpen(false);
            }}
          >
            Global composition
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
