// ============================================================
//  Quick 261217-lze — Auto-color state.
//
//  The toggle + grid size shared by the palette UI (`RightPanelColorTab`,
//  both mount points) and the Studio press handler. Runtime state is
//  module-level signals (efx-preact-reactivity rule 2); persistence lives in
//  `lib/paintPreferences.ts` (`autoColorEnabled` / `autoColorGridPx`).
//  Every setter is compare-then-write (rule 3).
// ============================================================

import { signal } from '@preact/signals';

export type AutoColorGridPx = 2 | 4 | 16;

export const AUTO_COLOR_GRID_PX_VALUES: readonly AutoColorGridPx[] = [2, 4, 16];

export const AUTO_COLOR_GRID_PX_DEFAULT: AutoColorGridPx = 4;

/** Anything outside the locked `2 | 4 | 16` union clamps to the 4 px default. */
export function normalizeAutoColorGridPx(value: unknown): AutoColorGridPx {
  return value === 2 || value === 4 || value === 16 ? value : AUTO_COLOR_GRID_PX_DEFAULT;
}

export const aquarelleAutoColorEnabled = signal(false);

export const aquarelleAutoColorGridPx = signal<AutoColorGridPx>(AUTO_COLOR_GRID_PX_DEFAULT);

export function setAquarelleAutoColorEnabled(next: boolean): void {
  if (aquarelleAutoColorEnabled.peek() === next) return;
  aquarelleAutoColorEnabled.value = next;
}

export function setAquarelleAutoColorGridPx(next: AutoColorGridPx): void {
  const normalized = normalizeAutoColorGridPx(next);
  if (aquarelleAutoColorGridPx.peek() === normalized) return;
  aquarelleAutoColorGridPx.value = normalized;
}
