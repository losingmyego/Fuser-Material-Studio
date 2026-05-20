"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadTextFile } from "@/lib/download-blob";
import { evaluateSavedStyleGate } from "@/lib/saved-style-gate";
import {
  buildSavedStylesExportDocument,
  buildSingleStyleExportFromApplied,
  importSavedStylesFromJsonText,
  stringifySavedStylesExport,
} from "@/lib/saved-styles-json-io";
import type { SavedStyle } from "@/schemas/style";
import { useMaterialLabStore } from "@/state/useMaterialLabStore";

export function SavedStylesSection() {
  const savedStyles = useMaterialLabStore((s) => s.savedStyles);
  const selectedLayerId = useMaterialLabStore((s) => s.selectedLayerId);
  const selectedLayer = useMaterialLabStore((s) =>
    s.layers.find((l) => l.id === s.selectedLayerId) ?? null,
  );
  const applySavedStyle = useMaterialLabStore((s) => s.applySavedStyleToLayer);
  const duplicateSavedStyle = useMaterialLabStore((s) => s.duplicateSavedStyle);
  const deleteSavedStyle = useMaterialLabStore((s) => s.deleteSavedStyle);
  const renameSavedStyle = useMaterialLabStore((s) => s.renameSavedStyle);
  const mergeImportedSavedStyles = useMaterialLabStore(
    (s) => s.mergeImportedSavedStyles,
  );
  const originalRecipes = useMaterialLabStore((s) => s.originalRecipes);

  const locked = selectedLayer?.locked ?? false;
  const canApplyToLayer = !!selectedLayer && !locked;

  const [renameId, setRenameId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");
  const [ioMessage, setIoMessage] = React.useState<string | null>(null);
  const [ioError, setIoError] = React.useState<string | null>(null);
  const importInputRef = React.useRef<HTMLInputElement>(null);

  const existingStyleIds = React.useMemo(
    () => new Set(savedStyles.map((s) => s.id)),
    [savedStyles],
  );

  function startRename(style: SavedStyle) {
    setRenameId(style.id);
    setRenameDraft(style.name);
  }

  function commitRename() {
    if (renameId) {
      renameSavedStyle(renameId, renameDraft);
    }
    setRenameId(null);
  }

  function exportOneJson(style: SavedStyle) {
    setIoError(null);
    const built = buildSavedStylesExportDocument([style], originalRecipes);
    if (!built.ok) {
      setIoError(
        ["Export blocked.", built.error, ...(built.details ?? [])]
          .filter(Boolean)
          .join("\n"),
      );
      return;
    }
    downloadTextFile(
      `fuser-saved-style-${style.id.slice(0, 12)}.json`,
      stringifySavedStylesExport(built.doc),
    );
    setIoMessage("Exported 1 style.");
  }

  function exportAllJson() {
    setIoError(null);
    if (savedStyles.length === 0) {
      setIoError("No saved styles to export — save one from tab Recipe first.");
      return;
    }
    const built = buildSavedStylesExportDocument(savedStyles, originalRecipes);
    if (!built.ok) {
      setIoError(
        ["Export blocked.", built.error, ...(built.details ?? [])]
          .filter(Boolean)
          .join("\n"),
      );
      return;
    }
    downloadTextFile(
      `fuser-saved-styles-all-${new Date().toISOString().slice(0, 10)}.json`,
      stringifySavedStylesExport(built.doc),
    );
    setIoMessage(`Exported all ${built.doc.styles.length} saved style(s).`);
  }

  const canExportApplied =
    !!selectedLayer?.appliedRecipe && !selectedLayer.locked;

  function exportAppliedAsJson() {
    setIoError(null);
    if (!selectedLayer) {
      setIoError("Select a layer that has an applied recipe.");
      return;
    }
    const applied = selectedLayer.appliedRecipe;
    if (!applied) {
      setIoError("This layer has no applied recipe — use the Recipe tab first.");
      return;
    }
    if (selectedLayer.locked) {
      setIoError("Unlock the layer, then export the applied recipe as JSON.");
      return;
    }
    const displayName = `${selectedLayer.name} · applied`;
    const built = buildSingleStyleExportFromApplied(
      applied,
      originalRecipes,
      displayName,
    );
    if (!built.ok) {
      setIoError(`Export blocked. ${built.error}`);
      return;
    }
    downloadTextFile(
      `fuser-applied-${selectedLayer.id.slice(0, 10)}.json`,
      stringifySavedStylesExport(built.doc),
    );
    setIoMessage(
      "Exported current applied recipe as a SavedStyle JSON snapshot (not added to the list until you import it).",
    );
  }

  function onImportPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIoError(null);
    setIoMessage(null);
    void (async () => {
      try {
        const text = await file.text();
        const result = importSavedStylesFromJsonText(
          text,
          originalRecipes,
          existingStyleIds,
        );
        if (!result.ok) {
          setIoError(
            [
              "Import blocked — fix the file or choose another export.",
              result.error,
              ...(result.details ?? []),
            ]
              .filter(Boolean)
              .join("\n"),
          );
          return;
        }
        mergeImportedSavedStyles(result.styles);
        setIoMessage(
          `Imported ${result.styles.length} style(s). New ids were assigned when they collided with existing styles.`,
        );
      } catch (err) {
        setIoError(
          err instanceof Error ? err.message : "Import failed unexpectedly.",
        );
      }
    })();
  }

  return (
    <div className="space-y-3 pt-1 text-xs">
      <p className="text-[11px] leading-snug text-neutral-600">
        Saved styles persist in localStorage (versioned envelope). <strong className="font-medium">Export all</strong>{" "}
        runs only when every row passes validation (same rules as Apply). Single-row export respects the same checks.
        Use <strong className="font-medium">Import JSON</strong> to add styles — the file is accepted or rejected as a
        whole (see error list below).
      </p>

      <div className="rounded border border-neutral-200 bg-neutral-50 p-2">
        <div className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">
          Import / export (JSON)
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          <Button
            type="button"
            className="h-7 px-2 text-xs"
            disabled={savedStyles.length === 0}
            onClick={exportAllJson}
          >
            Export all
          </Button>
          <Button
            type="button"
            className="h-7 px-2 text-xs"
            disabled={!canExportApplied}
            title={
              !selectedLayer
                ? "Select a layer with an applied recipe."
                : selectedLayer.locked
                  ? "Unlock the layer to export its applied recipe."
                  : !selectedLayer.appliedRecipe
                    ? "Apply a recipe on the layer first."
                    : "Export current stack as SavedStyle JSON (not added to the list until imported)."
            }
            onClick={exportAppliedAsJson}
          >
            Export applied recipe (JSON)
          </Button>
          <Button
            type="button"
            className="h-7 px-2 text-xs"
            onClick={() => importInputRef.current?.click()}
          >
            Import JSON…
          </Button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={onImportPick}
          />
        </div>
        {ioMessage ? (
          <p className="mt-2 text-[10px] text-green-900">{ioMessage}</p>
        ) : null}
        {ioError ? (
          <pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap break-words text-[10px] text-red-900">
            {ioError}
          </pre>
        ) : null}
      </div>

      {savedStyles.length === 0 ? (
        <p className="text-neutral-500">No saved styles yet. Save from the Recipe tab.</p>
      ) : (
        <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {savedStyles.map((style) => {
            const gate = evaluateSavedStyleGate(style, originalRecipes);
            const applyEnabled = canApplyToLayer && gate.canApply;
            const isApplied =
              selectedLayer?.appliedRecipe?.styleId === style.id;

            let statusClass = "text-red-800";
            let statusLabel = "Blocked";
            if (gate.rowStatus === "ok_catalog") {
              statusClass = "text-green-800";
              statusLabel = "Apply: OK (catalog — full alignment)";
            } else if (gate.rowStatus === "ok_standalone") {
              statusClass = "text-amber-900";
              statusLabel =
                "Apply: OK (standalone — no catalog original alignment)";
            } else if (gate.rowStatus === "blocked_catalog_missing") {
              statusLabel = "Blocked — catalog recipe missing";
            } else if (gate.rowStatus === "blocked_invalid_stack") {
              statusLabel = "Blocked — invalid stack / no-op steps";
            }

            return (
              <li
                key={style.id}
                className="rounded border border-neutral-200 bg-white p-2"
              >
                {renameId === style.id ? (
                  <div className="flex flex-col gap-1">
                    <Input
                      className="text-xs"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                    />
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        className="h-7 px-2 text-xs"
                        onClick={commitRename}
                      >
                        Save name
                      </Button>
                      <Button
                        type="button"
                        className="h-7 px-2 text-xs"
                        onClick={() => setRenameId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="font-medium text-neutral-900">{style.name}</div>
                    <div className="text-[10px] text-neutral-500">
                      Source: {style.sourceRecipeName}{" "}
                      <span className="font-mono">({style.sourceRecipeId})</span>
                    </div>
                    <div className="text-[10px] text-neutral-500">
                      Style id: <span className="font-mono">{style.id}</span>
                      {" · "}
                      <span className="font-mono">
                        alignment={gate.alignment}
                      </span>
                    </div>
                    <div className={`mt-1 text-[10px] font-medium ${statusClass}`}>
                      {statusLabel}
                    </div>
                    {gate.summaryLines.length > 0 ? (
                      <ul className="mt-1 list-inside list-disc text-[10px] text-red-900">
                        {gate.summaryLines.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    ) : null}
                    {isApplied ? (
                      <div className="mt-1 text-[10px] font-medium text-blue-800">
                        Matches selection&apos;s applied style id
                      </div>
                    ) : null}
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Button
                        type="button"
            className="h-7 px-2 text-xs"
            disabled={gate.persistenceWouldBlock}
                        title={
                          gate.persistenceWouldBlock
                            ? "Cannot export: same gate as Apply (see errors above)."
                            : "Export this style as JSON"
                        }
                        onClick={() => exportOneJson(style)}
                      >
                        Export JSON
                      </Button>
                      <Button
                        type="button"
                        className="h-7 px-2 text-xs"
                        disabled={!applyEnabled}
                        title={
                          !canApplyToLayer
                            ? "Select an unlocked layer"
                            : !gate.canApply
                              ? gate.summaryLines[0] ?? "Cannot apply"
                              : "Apply to selected layer"
                        }
                        onClick={() =>
                          selectedLayerId &&
                          applySavedStyle(selectedLayerId, style.id)
                        }
                      >
                        Apply
                      </Button>
                      <Button
                        type="button"
                        className="h-7 px-2 text-xs"
                        disabled={!gate.canDuplicate}
                        title={
                          gate.canDuplicate
                            ? "Duplicate"
                            : gate.summaryLines[0] ?? "Cannot duplicate"
                        }
                        onClick={() => duplicateSavedStyle(style.id)}
                      >
                        Duplicate
                      </Button>
                      <Button
                        type="button"
                        className="h-7 px-2 text-xs"
                        onClick={() => startRename(style)}
                      >
                        Rename
                      </Button>
                      <Button
                        type="button"
                        className="h-7 px-2 text-xs text-red-800"
                        onClick={() => deleteSavedStyle(style.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
