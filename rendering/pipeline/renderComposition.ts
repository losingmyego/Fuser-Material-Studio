import type { RenderDescription } from "@/schemas/render-description";

export { MaterialLabRenderer } from "@/rendering/MaterialLabRenderer";

/**
 * **Do not call.** Compositing is implemented only by {@link MaterialLabRenderer}.
 * This export exists for module discovery only; invoking it **always throws** so export/automation
 * cannot silently assume a second code path.
 *
 * Correct usage: `const r = new MaterialLabRenderer(); r.mount(el); await r.render(description)`.
 * @see `rendering/MaterialLabRenderer.ts` · `rendering/ARCHITECTURE_NOTES.md` §1
 */
export async function renderComposition(
  _description: RenderDescription,
): Promise<void> {
  void _description;
  throw new Error(
    "renderComposition() is not implemented. Use MaterialLabRenderer: mount a container, then call render(description). " +
      "See rendering/MaterialLabRenderer.ts and rendering/ARCHITECTURE_NOTES.md §1.",
  );
}
