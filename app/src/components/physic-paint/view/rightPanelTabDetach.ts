// ============================================================
//  261207-h1u — the right-panel tab detach store.
//
//  Dragging a right-sidebar tab button past a small gesture
//  threshold detaches that tab's content into a floating sheet
//  (the Memory-sheet family): the tab button leaves its row, the
//  row falls back to its first remaining tab, and closing the
//  sheet puts the tab and its content back exactly where they
//  were.
//
//  The store is ONE descriptor, session-only like the sheet open
//  signals (A8): a new detach REPLACES the current one — the
//  previous tab simply reappears in its row (D-h1u-03) — and
//  restore is a single write back to null. Detach never touches
//  the sidebar's stored selections (topPaneTab / optionsTab /
//  the Studio-owned toolTab signal); the sidebar only MASKS the
//  detached tab with a computed fallback, so closing restores the
//  stored selection untouched (D-h1u-04).
// ============================================================

import { signal } from '@preact/signals';

/** The three right-panel tab rows (D-h1u-02): top (Color/Brush/Paper/
 *  Light), tool (Paint/Track/Audio plus the conditional Background option)
 *  and navigation (Scripts/Onion/Motion). */
export type RightPanelTabGroup = 'top' | 'tool' | 'nav';

export type RightPanelTabId =
  | 'color'
  | 'brush'
  | 'paper'
  | 'light'
  | 'paint'
  | 'track'
  | 'audio'
  | 'background'
  | 'scripts'
  | 'onion'
  | 'motion';

export interface DetachedRightPanelTab {
  readonly group: RightPanelTabGroup;
  readonly tab: RightPanelTabId;
}

/**
 * D-h1u-01: a press that travels less than this stays a plain click and
 * switches tabs exactly as before. The unit is Euclidean CSS pixels.
 */
export const TAB_DETACH_THRESHOLD_PX = 6;

/** Pure gesture-distance predicate — past the threshold the drag detaches. */
export function exceedsTabDetachThreshold(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) >= TAB_DETACH_THRESHOLD_PX;
}

/** The ONE detached tab, or null while the sidebar is whole. Session-only. */
export const detachedRightPanelTab = signal<DetachedRightPanelTab | null>(null);

/**
 * Detach (or REPLACE) the floating tab. Compare-then-write
 * (efx-preact-reactivity rule 3): the same group+tab keeps the SAME signal
 * reference — called 1000× with the same descriptor it writes 0 times. A
 * different descriptor is exactly ONE write; detached tabs never accumulate
 * (D-h1u-03). Event handlers only — never a render body (rule 6).
 */
export function detachRightPanelTab(next: DetachedRightPanelTab): void {
  const current = detachedRightPanelTab.value;
  if (current !== null && current.group === next.group && current.tab === next.tab) return;
  detachedRightPanelTab.value = next;
}

/**
 * Close the sheet — the detached tab reverts to its tab place: its row
 * button reappears at its original index and its content renders back in
 * the sidebar pane. The stored per-row selection was never modified by the
 * detach, so an unchanged run re-activates the restored tab (D-h1u-04).
 * Compare-then-write: an already-null store is a no-op.
 */
export function restoreDetachedRightPanelTab(): void {
  if (detachedRightPanelTab.value === null) return;
  detachedRightPanelTab.value = null;
}
