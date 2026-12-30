// ============================================================
//  quick 261230-fe1 — the shared first-open seat of the two
//  Studio floating cards (Photo Reference, Document sound).
//
//  The dialog layer is `position: fixed; inset: 0` and each card
//  surface is absolutely seated at the layer's 0,0 and moved by a
//  `translate()`, so the seat is ABSOLUTE viewport coordinates.
//  The card opens centred in the window on both axes from its own
//  rendered size (the height depends on the accordion state,
//  hence a live measurement); a later height change (an accordion
//  opening) still grows the card downward from its pinned top
//  edge. null = cannot measure (the card stays at its origin).
// ============================================================

/** First-open seat: centred in the window on both axes, derived from the
 *  surface's own rendered rect and the window size. Returns null when either
 *  cannot be measured (zero-size surface or window), so the card stays at its
 *  origin instead of a NaN/negative transform. */
export function windowCenterSeatOffset(surface: HTMLElement): { x: number; y: number } | null {
  if (typeof window === 'undefined') return null;
  const surfaceRect = surface.getBoundingClientRect();
  if (surfaceRect.width === 0 || surfaceRect.height === 0) return null;
  if (window.innerWidth === 0 || window.innerHeight === 0) return null;
  return {
    x: Math.max(0, Math.round((window.innerWidth - surfaceRect.width) / 2)),
    y: Math.max(0, Math.round((window.innerHeight - surfaceRect.height) / 2)),
  };
}
