"use client";

import { Button } from "@/components/ui/button";
import { useMaterialLabStore } from "@/state/useMaterialLabStore";

/** App-wide validation / action errors from Zustand (`ui.lastError`). */
export function GlobalErrorBanner() {
  const lastError = useMaterialLabStore((s) => s.ui.lastError);
  const setLastError = useMaterialLabStore((s) => s.setLastError);

  if (!lastError) {
    return null;
  }

  return (
    <div
      className="flex shrink-0 items-start justify-between gap-3 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-950"
      role="alert"
    >
      <span className="min-w-0 whitespace-pre-wrap break-words">{lastError}</span>
      <Button
        type="button"
        className="h-7 shrink-0 border-red-300 bg-white px-2 text-xs text-red-900 hover:bg-red-100"
        onClick={() => setLastError(null)}
      >
        Dismiss
      </Button>
    </div>
  );
}
