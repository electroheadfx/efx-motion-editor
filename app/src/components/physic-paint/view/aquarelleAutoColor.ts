// ============================================================
//  Quick 261217-lze — Auto-color state.
//
//  The toggle + grid size + sample source shared by the canvas-toolbar
//  dropdown (`PhysicsPaintAutoColorButton`, in the canvas action stack) and
//  the Studio press handler. Runtime state is module-level signals
//  (efx-preact-reactivity rule 2); persistence lives in
//  `lib/paintPreferences.ts` (`autoColorEnabled` / `autoColorGridPx` /
//  `autoColorSource`). Every setter is compare-then-write (rule 3).
//  Quick 261218-qrc: a manual colour pick deactivates Auto-color
//  (`deactivateAquarelleAutoColorForManualPick`); the dropdown open state is
//  a transient signal (never persisted).
//  Quick 261228-qv5: `aquarellePhotoRevealOpacity` — the paint-only
//  photo-reveal opacity override (0..100 or null = follow), hydrated and
//  persisted with the other Auto-color prefs.
// ============================================================

import { signal } from '@preact/signals';
import {
  AUTO_COLOR_GRID_PX_DEFAULT,
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_RESAMPLE_PX_DEFAULT,
  AUTO_COLOR_RESAMPLE_PX_MAX,
  AUTO_COLOR_SOURCE_DEFAULT,
  AUTO_COLOR_SOURCE_VALUES,
  loadAutoColorPreferences,
  normalizeAutoColorGridPx,
  normalizeAutoColorPhotoRevealOpacity,
  normalizeAutoColorResamplePx,
  normalizeAutoColorSource,
  saveAutoColorPreferences,
  type AutoColorGridPx,
  type AutoColorSource,
} from '../../../lib/paintPreferences';

export {
  AUTO_COLOR_GRID_PX_DEFAULT,
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_RESAMPLE_PX_DEFAULT,
  AUTO_COLOR_RESAMPLE_PX_MAX,
  AUTO_COLOR_SOURCE_DEFAULT,
  AUTO_COLOR_SOURCE_VALUES,
  normalizeAutoColorGridPx,
  normalizeAutoColorPhotoRevealOpacity,
  normalizeAutoColorResamplePx,
  normalizeAutoColorSource,
};
export type { AutoColorGridPx, AutoColorSource };

export const aquarelleAutoColorEnabled = signal(false);

export const aquarelleAutoColorGridPx = signal<AutoColorGridPx>(AUTO_COLOR_GRID_PX_DEFAULT);

export const aquarelleAutoColorSource = signal<AutoColorSource>(AUTO_COLOR_SOURCE_DEFAULT);

/** quick 261227-ikj: continuous re-sample distance in CSS px (0 = off, the default). */
export const aquarelleAutoColorResamplePx = signal<number>(AUTO_COLOR_RESAMPLE_PX_DEFAULT);

/**
 * quick 261228-qv5: the paint-only photo-reveal opacity override in 0..100
 * percent; null = follow the compositing setup (the default).
 */
export const aquarellePhotoRevealOpacity = signal<number | null>(null);

export function setAquarelleAutoColorEnabled(next: boolean): void {
  // quick 261227-qi8: Auto-color ON returns to paint mode — clear the reveal
  // BEFORE the compare-then-write early return, so re-asserting ON while it is
  // already ON still clears the reveal.
  if (next && aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);
  if (aquarelleAutoColorEnabled.peek() === next) return;
  aquarelleAutoColorEnabled.value = next;
}

/**
 * quick 261227-qi8 / 261228-fmr — the photo-reveal brush mode: a session-only
 * mode, never persisted (a mode, not a preference). While ON the active Medium
 * stroke is a photo-print stroke (quick 261228-fmr): `aquarelleStrokeTool()`
 * records the tool `'photoPrint'` and the dab deposits the frame's photo-base
 * pixel through the Medium tip shape, pressure dynamics and relief with
 * pressure-scaled transparency — the photo-print law, not the 261227-e2b
 * Blend-over-photo stroke. Exclusive with Auto-color: turning Auto-color ON
 * clears it (the setter above).
 */
export const aquarellePhotoRevealEnabled = signal(false);

export function setAquarellePhotoRevealEnabled(next: boolean): void {
  if (aquarellePhotoRevealEnabled.peek() === next) return;
  aquarellePhotoRevealEnabled.value = next;
}

/**
 * 2026-12-28 (photo-reveal UAT round 4) — the three paint colour modes:
 * 'photo' (photo reveal ON — the photo-print stroke), 'auto' (Auto-color ON,
 * reveal OFF — press-time colour sampling) and 'normal' (both OFF — the manual
 * foreground colour). Reveal wins while both flags are ON (the mode-switch
 * flip law leaves the stored Auto-color state untouched under reveal).
 */
export type AquarelleColorMode = 'photo' | 'auto' | 'normal';

export function aquarelleColorMode(): AquarelleColorMode {
  if (aquarellePhotoRevealEnabled.peek()) return 'photo';
  return aquarelleAutoColorEnabled.peek() ? 'auto' : 'normal';
}

/**
 * 2026-12-28 (photo-reveal UAT round 4) — bare R cycles the colour mode:
 * photo reveal -> Auto-color -> normal colour. Entering Auto-color clears the
 * reveal and persists the Auto-color pref (the mode switch's flip law);
 * leaving Auto-color clears it and persists; entering photo reveal stays
 * session-only (never persists, the stored Auto-color state untouched).
 */
export function cycleAquarelleColorMode(): void {
  switch (aquarelleColorMode()) {
    case 'photo':
      setAquarelleAutoColorEnabled(true);
      persistAquarelleAutoColor();
      return;
    case 'auto':
      setAquarelleAutoColorEnabled(false);
      persistAquarelleAutoColor();
      return;
    default:
      setAquarellePhotoRevealEnabled(true);
  }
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

export function setAquarelleAutoColorResamplePx(next: number): void {
  const normalized = normalizeAutoColorResamplePx(next);
  if (aquarelleAutoColorResamplePx.peek() === normalized) return;
  aquarelleAutoColorResamplePx.value = normalized;
}

export function setAquarellePhotoRevealOpacity(next: number | null): void {
  const normalized = normalizeAutoColorPhotoRevealOpacity(next);
  if (aquarellePhotoRevealOpacity.peek() === normalized) return;
  aquarellePhotoRevealOpacity.value = normalized;
}

/**
 * quick 261227-ikj: the pure distance trigger — true when a stroke is in
 * flight (non-null anchor), the distance is set (resamplePx > 0) and the
 * pointer has travelled at least N CSS px from the last sample anchor.
 */
export function autoColorResampleDue(
  anchor: { x: number; y: number } | null,
  point: { x: number; y: number },
  resamplePx: number,
): boolean {
  return resamplePx > 0 && anchor !== null && Math.hypot(point.x - anchor.x, point.y - anchor.y) >= resamplePx;
}

/**
 * quick 261227-ikj UAT round 2 — the colour merge between re-samples: the
 * per-sample colour is the RGB interpolation from `from` to `to` at `u`
 * (0..1, clamped). Both are `#rrggbb`; the result is lower-case `#rrggbb`.
 * u = 0 returns `from` and u = 1 returns `to` byte-exact.
 */
export function lerpAutoColorHex(from: string, to: string, u: number): string {
  const parse = (hex: string): [number, number, number] => {
    const value = parseInt(hex.slice(1, 7), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  };
  const [r1, g1, b1] = parse(from);
  const [r2, g2, b2] = parse(to);
  const t = Math.min(1, Math.max(0, Number.isFinite(u) ? u : 0));
  const byte = (value: number) => Math.round(value).toString(16).padStart(2, '0');
  const mix = (a: number, b: number) => a + (b - a) * t;
  return `#${byte(mix(r1, r2))}${byte(mix(g1, g2))}${byte(mix(b1, b2))}`;
}

// quick 261218-qrc: the canvas-toolbar Auto-color dropdown open state — a
// transient UI signal, never persisted.
export const aquarelleAutoColorMenuOpen = signal(false);

export function setAquarelleAutoColorMenuOpen(next: boolean): void {
  if (aquarelleAutoColorMenuOpen.peek() === next) return;
  aquarelleAutoColorMenuOpen.value = next;
}

/**
 * quick 261218-qrc: a manual colour pick (palette, color pad, eyedropper,
 * FG/BG swap or reset) turns Auto-color OFF so the chosen colour paints.
 * A no-op while already OFF — no state write, no save.
 * quick 261228-fmr: a manual pick also leaves photo reveal — the reveal clear
 * runs first, before the Auto-color early return, so reveal ON + Auto-color
 * OFF leaves reveal without writing Auto-color state or the persisted pref.
 */
export function deactivateAquarelleAutoColorForManualPick(): void {
  if (aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);
  if (!aquarelleAutoColorEnabled.peek()) return;
  setAquarelleAutoColorEnabled(false);
  persistAquarelleAutoColor();
}

let hydration: Promise<void> | null = null;

/**
 * One-shot preference hydration — called once at Studio boot (main.tsx) before
 * the first render; a later mount never re-reads the store.
 * A FAILED load is not latched: the next call retries (a transient store error
 * at Studio boot must not leave the persisted toggle dead for the session).
 */
export function hydrateAquarelleAutoColorOnce(): Promise<void> {
  hydration ??= loadAutoColorPreferences()
    .then((prefs) => {
      setAquarelleAutoColorEnabled(prefs.enabled);
      setAquarelleAutoColorGridPx(prefs.gridPx);
      setAquarelleAutoColorSource(prefs.source);
      setAquarelleAutoColorResamplePx(prefs.resamplePx);
      setAquarellePhotoRevealOpacity(prefs.photoRevealOpacity);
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
    resamplePx: aquarelleAutoColorResamplePx.peek(),
    photoRevealOpacity: aquarellePhotoRevealOpacity.peek(),
  };
  saveQueue = saveQueue
    .then(() => saveAutoColorPreferences(prefs))
    .catch((saveError) => console.error('Failed to save auto-color preferences', saveError));
}
