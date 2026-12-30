// ============================================================
//  quick 261230-fe1 — the shared first-open seat of the two
//  Studio floating cards (Photo Reference, Document sound).
//
//  The dialog layer is `position: fixed; inset: 0` and each card
//  surface is absolutely seated at the layer's 0,0 and moved by a
//  `translate()`, so the seat is ABSOLUTE viewport coordinates.
//  The card opens at the right inside the canvas region — just
//  left of the canvas action stack so the stack stays clickable —
//  and vertically centred in the canvas region (height only, never
//  horizontally centred) from its own rendered height; the height
//  depends on the accordion state, hence a live measurement. A
//  later height change (an accordion opening) still grows the card
//  downward from its pinned top edge. null = cannot measure (the
//  card stays at its origin).
// ============================================================

/** First-open seat: right inside the canvas region, just left of the canvas
 *  action stack, vertically centred in the canvas region from the surface's
 *  own rendered height. Returns null when the canvas region or the surface
 *  cannot be measured (the card stays at its origin). */
export function rightCanvasCenterSeatOffset(surface: HTMLElement): { x: number; y: number } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.querySelector('.physics-paint-canvas-region');
  if (!canvas) return null;
  const canvasRect = canvas.getBoundingClientRect();
  if (canvasRect.width === 0 || canvasRect.height === 0) return null;
  const surfaceRect = surface.getBoundingClientRect();
  if (surfaceRect.width === 0 || surfaceRect.height === 0) return null;
  const stack = document.querySelector('.physics-paint-canvas-action-stack');
  const stackRect = stack ? stack.getBoundingClientRect() : null;
  const rightEdge = stackRect && stackRect.width > 0 ? stackRect.left - 8 : canvasRect.right - 16;
  return {
    x: rightEdge - surfaceRect.width,
    y: Math.round(canvasRect.top + Math.max(0, (canvasRect.height - surfaceRect.height) / 2)),
  };
}
