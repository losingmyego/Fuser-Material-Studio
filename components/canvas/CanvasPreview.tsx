"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CANVAS_PRESETS,
  getCanvasPreset,
} from "@/data/canvas-presets";
import {
  getLayerIntrinsicSize,
  isResizableVisualLayer,
  isVisualTransformLayer,
  type LayerIntrinsicSize,
  type LayerResizeHandle,
} from "@/lib/layer-layout-actions";
import { downloadBlob } from "@/lib/download-blob";
import { exportCompositionToPngBlob } from "@/lib/export-composition-png";
import {
  MAX_EXPORT_SCALE,
  MIN_EXPORT_SCALE,
  validateExportScaleValue,
} from "@/lib/export-scale";
import { MaterialLabRenderer } from "@/rendering/MaterialLabRenderer";
import type { LayerTransform } from "@/schemas/layer";
import {
  useMaterialLabStore,
  useRenderDescription,
} from "@/state/useMaterialLabStore";

type PreviewViewportSize = {
  width: number;
  height: number;
};

type CanvasDragState = {
  pointerId: number;
  lastClientX: number;
  lastClientY: number;
};

type CanvasResizeState = {
  pointerId: number;
  handle: LayerResizeHandle;
  startClientX: number;
  startClientY: number;
  initialTransform: LayerTransform;
  intrinsic: LayerIntrinsicSize;
};

type SelectedIntrinsicState = {
  layerId: string;
  intrinsic: LayerIntrinsicSize;
};

const DISPLAY_FOOTER_RESERVED_PX = 18;

function fitLogicalCanvasToViewport(
  logicalWidth: number,
  logicalHeight: number,
  viewport: PreviewViewportSize,
): PreviewViewportSize | null {
  if (
    logicalWidth <= 0 ||
    logicalHeight <= 0 ||
    viewport.width <= 0 ||
    viewport.height <= 0
  ) {
    return null;
  }
  const scale = Math.min(
    viewport.width / logicalWidth,
    viewport.height / logicalHeight,
  );
  return {
    width: Math.max(1, Math.floor(logicalWidth * scale)),
    height: Math.max(1, Math.floor(logicalHeight * scale)),
  };
}

export function CanvasPreview() {
  const description = useRenderDescription();
  const selectedLayer = useMaterialLabStore((s) =>
    s.layers.find((l) => l.id === s.selectedLayerId) ?? null,
  );
  const exportScale = useMaterialLabStore((s) => s.canvas.exportScale);
  const moveSelectedLayerBy = useMaterialLabStore((s) => s.moveSelectedLayerBy);
  const resizeSelectedLayerFromHandle = useMaterialLabStore(
    (s) => s.resizeSelectedLayerFromHandle,
  );
  const setCanvasPreset = useMaterialLabStore((s) => s.setCanvasPreset);
  const setExportScale = useMaterialLabStore((s) => s.setExportScale);
  const { width, height, backgroundPreviewColor, presetId, presetLabel } =
    description.canvas;
  const currentPreset = presetId ? getCanvasPreset(presetId) : null;
  const canvasLabel = presetLabel
    ? `Canvas: ${presetLabel} · ${width} × ${height}`
    : `Canvas: ${width} × ${height}`;
  const presetSelectValue = currentPreset?.id ?? "__custom";
  const previewViewportRef = useRef<HTMLDivElement>(null);
  const canvasFrameRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<MaterialLabRenderer | null>(null);
  const dragRef = useRef<CanvasDragState | null>(null);
  const resizeRef = useRef<CanvasResizeState | null>(null);
  const [previewViewportSize, setPreviewViewportSize] =
    useState<PreviewViewportSize>({
      width: 0,
      height: 0,
    });
  const [isDraggingCanvasLayer, setIsDraggingCanvasLayer] = useState(false);
  const [isResizingCanvasLayer, setIsResizingCanvasLayer] = useState(false);
  const [selectedIntrinsic, setSelectedIntrinsic] =
    useState<SelectedIntrinsicState | null>(null);
  const [pngError, setPngError] = useState<string | null>(null);
  const [pngSuccess, setPngSuccess] = useState<string | null>(null);
  const [pngBusy, setPngBusy] = useState(false);
  /** Bump to remount the export-scale input after invalid blur (store scale unchanged). */
  const [exportScaleFieldKey, setExportScaleFieldKey] = useState(0);

  const displayCanvasSize = useMemo(
    () =>
      fitLogicalCanvasToViewport(width, height, {
        width: previewViewportSize.width,
        height: Math.max(
          0,
          previewViewportSize.height - DISPLAY_FOOTER_RESERVED_PX,
        ),
      }),
    [height, previewViewportSize, width],
  );
  const canDragSelectedLayer =
    isVisualTransformLayer(selectedLayer) && !selectedLayer.locked;
  const selectedLayerIsLockedVisual =
    isVisualTransformLayer(selectedLayer) && selectedLayer.locked;
  const selectedResizableLayer = isResizableVisualLayer(selectedLayer)
    ? selectedLayer
    : null;
  const selectedResizableIntrinsic =
    selectedResizableLayer && selectedIntrinsic?.layerId === selectedResizableLayer.id
      ? selectedIntrinsic.intrinsic
      : null;
  const selectedLayerBounds =
    selectedResizableLayer && selectedResizableIntrinsic
      ? {
          left: (selectedResizableLayer.transform.x / width) * 100,
          top: (selectedResizableLayer.transform.y / height) * 100,
          width:
            ((selectedResizableIntrinsic.width *
              selectedResizableLayer.transform.scaleX) /
              width) *
            100,
          height:
            ((selectedResizableIntrinsic.height *
              selectedResizableLayer.transform.scaleY) /
              height) *
            100,
        }
      : null;

  useEffect(() => {
    if (!pngSuccess) return;
    const t = window.setTimeout(() => setPngSuccess(null), 6000);
    return () => window.clearTimeout(t);
  }, [pngSuccess]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const renderer = new MaterialLabRenderer();
    renderer.mount(el);
    rendererRef.current = renderer;
    return () => {
      rendererRef.current = null;
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    void renderer.render(description);
  }, [description]);

  useEffect(() => {
    const el = previewViewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = Math.floor(entry?.contentRect.width ?? 0);
      const nextHeight = Math.floor(entry?.contentRect.height ?? 0);
      setPreviewViewportSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight },
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedResizableLayer) return;
    let cancelled = false;
    void getLayerIntrinsicSize(selectedResizableLayer)
      .then((intrinsic) => {
        if (!cancelled) {
          setSelectedIntrinsic({ layerId: selectedResizableLayer.id, intrinsic });
        }
      })
      .catch(() => {
        /* Intrinsic-size failures surface through explicit layout actions. */
      });
    return () => {
      cancelled = true;
    };
  }, [selectedResizableLayer]);

  function commitExportScaleFromInput(raw: string) {
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      setExportScaleFieldKey((k) => k + 1);
      return;
    }
    const ok = setExportScale(n);
    if (!ok) {
      setExportScaleFieldKey((k) => k + 1);
    }
  }

  function onCanvasPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    if (!isVisualTransformLayer(selectedLayer)) return;
    e.preventDefault();
    if (selectedLayer.locked) {
      moveSelectedLayerBy(0, 0);
      return;
    }
    dragRef.current = {
      pointerId: e.pointerId,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingCanvasLayer(true);
  }

  function onCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = canvasFrameRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    e.preventDefault();
    const deltaClientX = e.clientX - drag.lastClientX;
    const deltaClientY = e.clientY - drag.lastClientY;
    const logicalDeltaX = (deltaClientX / rect.width) * width;
    const logicalDeltaY = (deltaClientY / rect.height) * height;
    const ok = moveSelectedLayerBy(logicalDeltaX, logicalDeltaY);
    if (!ok) {
      dragRef.current = null;
      setIsDraggingCanvasLayer(false);
      return;
    }
    dragRef.current = {
      pointerId: e.pointerId,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
    };
  }

  function endCanvasDrag(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDraggingCanvasLayer(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function onResizeHandlePointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    const handle = e.currentTarget.dataset.resizeHandle as
      | LayerResizeHandle
      | undefined;
    if (!handle) return;
    if (e.button !== 0 || !selectedResizableLayer || !selectedResizableIntrinsic) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (selectedResizableLayer.locked) {
      resizeSelectedLayerFromHandle(
        handle,
        selectedResizableLayer.transform,
        selectedResizableIntrinsic,
        0,
        0,
        false,
      );
      return;
    }
    resizeRef.current = {
      pointerId: e.pointerId,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialTransform: { ...selectedResizableLayer.transform },
      intrinsic: selectedResizableIntrinsic,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsResizingCanvasLayer(true);
  }

  function onResizeHandlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const resize = resizeRef.current;
    if (!resize || resize.pointerId !== e.pointerId) return;
    const rect = canvasFrameRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    e.preventDefault();
    e.stopPropagation();
    const logicalDeltaX = ((e.clientX - resize.startClientX) / rect.width) * width;
    const logicalDeltaY = ((e.clientY - resize.startClientY) / rect.height) * height;
    const ok = resizeSelectedLayerFromHandle(
      resize.handle,
      resize.initialTransform,
      resize.intrinsic,
      logicalDeltaX,
      logicalDeltaY,
      e.shiftKey,
    );
    if (!ok) {
      resizeRef.current = null;
      setIsResizingCanvasLayer(false);
    }
  }

  function endCanvasResize(e: React.PointerEvent<HTMLButtonElement>) {
    const resize = resizeRef.current;
    if (!resize || resize.pointerId !== e.pointerId) return;
    resizeRef.current = null;
    setIsResizingCanvasLayer(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  async function exportPng() {
    setPngBusy(true);
    setPngError(null);
    setPngSuccess(null);
    try {
      const scaleCheck = validateExportScaleValue(exportScale);
      if (!scaleCheck.ok) {
        setPngError(scaleCheck.message);
        return;
      }
      const s = scaleCheck.scale;
      const blob = await exportCompositionToPngBlob(description);
      const pw = Math.max(1, Math.floor(width * s));
      const ph = Math.max(1, Math.floor(height * s));
      downloadBlob(
        `fuser-composition-${width}x${height}-exportScale${s}-${pw}x${ph}px.png`,
        blob,
      );
      setPngSuccess(`PNG downloaded (${pw}×${ph} px, export scale ${s}).`);
    } catch (e) {
      setPngError(
        e instanceof Error
          ? `PNG export failed: ${e.message}`
          : "PNG export failed.",
      );
    } finally {
      setPngBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-0.5">
          <div className="text-xs font-medium text-neutral-600">Preview</div>
          <p className="max-w-xl text-[10px] leading-snug text-neutral-500">
            {canvasLabel}
            {currentPreset ? ` · ${currentPreset.helperText}` : ""}. Export scale multiplies PNG
            output only (allowed {MIN_EXPORT_SCALE}–{MAX_EXPORT_SCALE}).
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="canvas-preset" className="text-[10px] text-neutral-600">
              Canvas preset
            </Label>
            <select
              id="canvas-preset"
              className="h-8 w-64 rounded border border-neutral-300 bg-white px-2 text-xs text-neutral-900"
              value={presetSelectValue}
              onChange={(e) => {
                if (e.target.value !== "__custom") {
                  void setCanvasPreset(e.target.value);
                }
              }}
            >
              {!currentPreset ? (
                <option value="__custom">
                  Custom · {width} × {height}
                </option>
              ) : null}
              {CANVAS_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.title} · {preset.helperText} · {preset.width} ×{" "}
                  {preset.height}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="export-scale" className="text-[10px] text-neutral-600">
              Export scale
            </Label>
            <Input
              key={`export-scale-${exportScale}-${exportScaleFieldKey}`}
              id="export-scale"
              className="h-8 w-24 font-mono text-xs"
              type="number"
              step="0.25"
              min={MIN_EXPORT_SCALE}
              max={MAX_EXPORT_SCALE}
              defaultValue={String(exportScale)}
              onBlur={(e) => commitExportScaleFromInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  (e.target as HTMLInputElement).blur();
                }
              }}
            />
          </div>
          <Button
            type="button"
            className="h-8 px-2 text-xs"
            disabled={pngBusy}
            onClick={() => void exportPng()}
          >
            {pngBusy ? "Exporting…" : "Export PNG"}
          </Button>
        </div>
      </div>
      {pngError ? (
        <div
          className="rounded border border-red-300 bg-red-50 p-2 text-[11px] text-red-950"
          role="alert"
        >
          {pngError}
        </div>
      ) : null}
      {pngSuccess ? (
        <div className="rounded border border-green-200 bg-green-50 p-2 text-[11px] text-green-950">
          {pngSuccess}
        </div>
      ) : null}
      <div
        ref={previewViewportRef}
        className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4"
        style={{ backgroundColor: backgroundPreviewColor }}
      >
        <div className="flex max-h-full max-w-full flex-col gap-1">
          <div
            ref={canvasFrameRef}
            className={`relative touch-none overflow-hidden rounded border border-dashed border-neutral-500 bg-neutral-950 ${
              isDraggingCanvasLayer || isResizingCanvasLayer
                ? "cursor-grabbing"
                : canDragSelectedLayer
                  ? "cursor-grab"
                  : selectedLayerIsLockedVisual
                    ? "cursor-not-allowed"
                    : "cursor-default"
            }`}
            onPointerDown={onCanvasPointerDown}
            onPointerMove={onCanvasPointerMove}
            onPointerUp={endCanvasDrag}
            onPointerCancel={endCanvasDrag}
            style={{
              aspectRatio: `${width} / ${height}`,
              width: displayCanvasSize
                ? `${displayCanvasSize.width}px`
                : "min(100%, 70vh)",
              height: displayCanvasSize
                ? `${displayCanvasSize.height}px`
                : undefined,
            }}
          >
            <div ref={mountRef} className="absolute inset-0" />
            {selectedLayerBounds ? (
              <div
                className="pointer-events-none absolute border border-white/80"
                style={{
                  left: `${selectedLayerBounds.left}%`,
                  top: `${selectedLayerBounds.top}%`,
                  width: `${selectedLayerBounds.width}%`,
                  height: `${selectedLayerBounds.height}%`,
                }}
              >
                {!selectedResizableLayer?.locked
                  ? (["nw", "ne", "sw", "se"] as const).map((handle) => (
                      <button
                        key={handle}
                        type="button"
                        data-resize-handle={handle}
                        aria-label={`Resize selected layer from ${handle} corner`}
                        className={`pointer-events-auto absolute h-3 w-3 rounded-sm border border-neutral-950 bg-white ${
                          handle === "nw" || handle === "se"
                            ? "cursor-nwse-resize"
                            : "cursor-nesw-resize"
                        }`}
                        style={{
                          left: handle.includes("w") ? 0 : "100%",
                          top: handle.includes("n") ? 0 : "100%",
                          transform: "translate(-50%, -50%)",
                        }}
                        onPointerDown={onResizeHandlePointerDown}
                        onPointerMove={onResizeHandlePointerMove}
                        onPointerUp={endCanvasResize}
                        onPointerCancel={endCanvasResize}
                      />
                    ))
                  : null}
              </div>
            ) : null}
          </div>
          <div className="text-[10px] text-neutral-500">
            Live WebGL · uses <code className="font-mono">RenderDescription</code> only · current
            export scale {exportScale}
            {displayCanvasSize
              ? ` · displayed ${displayCanvasSize.width} × ${displayCanvasSize.height} CSS px`
              : ""}
          </div>
        </div>
      </div>
    </div>
  );
}
