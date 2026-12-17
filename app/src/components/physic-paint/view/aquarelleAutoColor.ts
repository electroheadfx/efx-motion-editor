// ============================================================
//  Quick 261217-lze — Auto-color state.
//
//  The toggle + grid size + sample source shared by the palette UI
//  (`RightPanelColorTab`, both mount points) and the Studio press handler.
//  Runtime state is module-level signals (efx-preact-reactivity rule 2);
//  persistence lives in `lib/paintPreferences.ts` (`autoColorEnabled` /
//  `autoColorGridPx` / `autoColorSource`). Every setter is compare-then-write
//  (rule 3).
// ============================================================

import { signal } from '@preact/signals';
import {
  AUTO_COLOR_GRID_PX_DEFAULT,
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_SOURCE_DEFAULT,
  AUTO_COLOR_SOURCE_VALUES,
  loadAutoColorPreferences,
  normalizeAutoColorGridPx,
  normalizeAutoColorSource,
  saveAutoColorPreferences,
  type AutoColorGridPx,
  type AutoColorSource,
} from '../../../lib/paintPreferences';

export {
  AUTO_COLOR_GRID_PX_DEFAULT,
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_SOURCE_DEFAULT,
  AUTO_COLOR_SOURCE_VALUES,
  normalizeAutoColorGridPx,
  normalizeAutoColorSource,
};
export type { AutoColorGridPx, AutoColorSource };

export const aquarelleAutoColorEnabled = signal(false);

export const aquarelleAutoColorGridPx = signal<AutoColorGridPx>(AUTO_COLOR_GRID_PX_DEFAULT);

export const aquarelleAutoColorSource = signal<AutoColorSource>(AUTO_COLOR_SOURCE_DEFAULT);

export function setAquarelleAutoColorEnabled(next: boolean): void {
  if (aquarelleAutoColorEnabled.peek() === next) return;
  aquarelleAutoColorEnabled.value = next;
}

export function setAquarelleAutoColorGridPx(next: AutoColorGridPx): void {
  const normalized = normalizeAutoColorGridPx(next);
  if (aquarelleAutoColorGridPx.peek() === normalized) return;
  aquarelleAutoColorGridPx.value = normalized;
}

export function setAquarelleAutoColorSource(next: AutoColorSource): void {
  const normalized = normalizeAutoColorSource(next);
  if (aquarelleAutoColorSource.peek() === normalized) return;
  aquarelleAutoColorSource.value = normalized;
}

let hydration: Promise<void> | null = null;

/**
 * One-shot preference hydration — a Color-tab remount never re-reads the store.
 * A FAILED load is not latched: the next call retries (a transient store error
 * at Studio boot must not leave the persisted toggle dead for the session).
 */
export function hydrateAquarelleAutoColorOnce(): Promise<void> {
  hydration ??= loadAutoColorPreferences()
    .then((prefs) => {
      setAquarelleAutoColorEnabled(prefs.enabled);
      setAquarelleAutoColorGridPx(prefs.gridPx);
      setAquarelleAutoColorSource(prefs.source);
    })
    .catch((loadError) => {
      hydration = null;
      throw loadError;
    });
  return hydration;
}

let saveQueue: Promise<void> = Promise.resolve();

/** Serialized save of the current signals — a later write is never overtaken. */
export function persistAquarelleAutoColor(): void {
  const prefs = {
    enabled: aquarelleAutoColorEnabled.peek(),
    gridPx: aquarelleAutoColorGridPx.peek(),
    source: aquarelleAutoColorSource.peek(),
  };
  saveQueue = saveQueue
    .then(() => saveAutoColorPreferences(prefs))
    .catch((saveError) => console.error('Failed to save auto-color preferences', saveError));
}
