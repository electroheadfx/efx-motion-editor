// ============================================================
//  Quick 261217-lze — Auto-color state.
//
//  The toggle + grid size + sample source shared by the Auto-color menu
//  dropdown (`PhysicsPaintAutoColorMenu`, opened from the tools-rail FG
//  swatch) and the Studio press handler. Runtime state is module-level signals
//  (efx-preact-reactivity rule 2); persistence lives in
//  `lib/paintPreferences.ts` (`autoColorEnabled` / `autoColorGridPx` /
//  `autoColorSource`). Every setter is compare-then-write (rule 3).
//  Quick 261218-qrc: a manual colour pick deactivates Auto-color
//  (`deactivateAquarelleAutoColorForManualPick`); the dropdown open state is
//  a transient signal (never persisted).
//  Quick 261228-qv5: `aquarellePhotoRevealOpacity` — the paint-only
//  photo-reveal opacity override (0..100 or null = follow), hydrated and
//  persisted with the other Auto-color prefs.
//  Quick 261229-srh: `aquarelleAutoColorAccordionCollapsed` — the transient
//  accordion collapse state (the popup shows four accordions; clicking the
//  open one collapses it while its colour mode stays active). It is UI
//  state, never persisted and never hydrated — `persistAquarelleAutoColor`
//  keeps exactly its 5 keys.
//  Quick 261230-llr: the FOUR colour modes again (normal -> auto -> photo ->
//  spray). The Dab brush is an independent, session-only toggle
//  (`aquarelleDabBrushEnabled`) — NOT a colour mode, never persisted, never
//  cleared or set by a colour-mode change; the snapshot, live and press-seam
//  dab gates key on it.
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
  // 261229-m9x: Auto-color ON also clears Photo spray (the three colour modes
  // are exclusive); the OFF path never clears spray — the spray setter turns
  // auto off through this function.
  // quick 261230-llr: the independent Dab brush toggle is never cleared here
  // (a colour-mode change never touches it).
  if (next && aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);
  if (next && aquarellePhotoSprayEnabled.peek()) setAquarellePhotoSprayEnabled(false);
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
 * 261229-m9x: also exclusive with Photo spray — entering reveal clears spray
 * ONLY and leaves the stored Auto-color state untouched (the pinned flip law).
 */
export const aquarellePhotoRevealEnabled = signal(false);

export function setAquarellePhotoRevealEnabled(next: boolean): void {
  if (next && aquarellePhotoSprayEnabled.peek()) setAquarellePhotoSprayEnabled(false);
  // quick 261230-llr: the independent Dab brush toggle is never cleared here.
  if (aquarellePhotoRevealEnabled.peek() === next) return;
  aquarellePhotoRevealEnabled.value = next;
}

/**
 * 261229-m9x — the Photo spray brush mode: a session-only mode (a mode, not a
 * preference), never persisted — the persisted Auto-color object keeps exactly
 * its five existing keys. While ON the active Medium surface stroke records a
 * five-field Photo spray bag (projected dabs with per-tip photo colour and
 * optional rotation/opacity jitter). Exclusive with the other two modes:
 * entering spray clears reveal and turns Auto-color OFF (+ persists once when
 * auto was ON). The side effects run BEFORE the compare-then-write early
 * return, so re-asserting ON while already ON still clears reveal/auto.
 */
export const aquarellePhotoSprayEnabled = signal(false);

export function setAquarellePhotoSprayEnabled(next: boolean): void {
  if (next) {
    if (aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);
    // quick 261230-llr: the independent Dab brush toggle is never cleared here.
    if (aquarelleAutoColorEnabled.peek()) {
      setAquarelleAutoColorEnabled(false);
      persistAquarelleAutoColor();
    }
  }
  if (aquarellePhotoSprayEnabled.peek() === next) return;
  aquarellePhotoSprayEnabled.value = next;
}

/**
 * quick 261230-llr — the Dab brush toggle: an independent, session-only switch
 * (NOT a colour mode, never persisted — the persisted Auto-color object keeps
 * exactly its five existing keys). While ON, a dab-capable response on the
 * active tool (the 8 Medium surface responses OR the 11 Watercolor responses;
 * never Lift) records the shared five-field photoTips bag in the normal
 * pigment colour, no photo requirement (record option (a): the press seam
 * pushes the `() => null` tip source). Plain compare-then-write: the toggle
 * clears nothing, and no colour-mode change clears or sets it — the snapshot,
 * live and press-seam dab gates key on it.
 */
export const aquarelleDabBrushEnabled = signal(false);

export function setAquarelleDabBrushEnabled(next: boolean): void {
  if (aquarelleDabBrushEnabled.peek() === next) return;
  aquarelleDabBrushEnabled.value = next;
}

/**
 * 261229-m9x — the four paint colour modes: 'photo' (photo reveal ON — the
 * photo-print stroke), 'spray' (Photo spray ON), 'auto' (Auto-color ON,
 * reveal/spray OFF — press-time colour sampling) and 'normal' (all OFF — the
 * manual foreground colour). Precedence: reveal > spray > auto (the mode-switch
 * flip law keeps the stored Auto-color state untouched under reveal).
 * quick 261230-llr: the Dab brush is NOT a colour mode — an independent
 * session-only toggle that never appears here.
 */
export type AquarelleColorMode = 'photo' | 'spray' | 'auto' | 'normal';

/**
 * quick 261230-rcz: the ONE colour-mode precedence as a pure boolean fold
 * (reveal -> 'photo'; else spray -> 'spray'; else auto -> 'auto'; else
 * 'normal'). `aquarelleColorMode()` delegates with `.peek()` reads; a render
 * body subscribes to the three mode signals with narrow `.value` reads and
 * still derives the mode through this same law.
 */
export function aquarelleColorModeFrom(reveal: boolean, spray: boolean, auto: boolean): AquarelleColorMode {
  if (reveal) return 'photo';
  if (spray) return 'spray';
  return auto ? 'auto' : 'normal';
}

/** The four colour modes (reveal > spray > auto > normal), delegated to `aquarelleColorModeFrom`. */
export function aquarelleColorMode(): AquarelleColorMode {
  return aquarelleColorModeFrom(
    aquarellePhotoRevealEnabled.peek(),
    aquarellePhotoSprayEnabled.peek(),
    aquarelleAutoColorEnabled.peek(),
  );
}

/** 261229-srh — the accordions of the Auto-color popup (four again, quick 261230-llr). */
export type AutoColorAccordionId = 'color' | 'auto' | 'reveal' | 'spray';

/**
 * 261229-srh — the accordion id that mirrors the active colour mode:
 * photo reveal -> 'reveal', Photo spray -> 'spray',
 * Auto color -> 'auto', manual paint (normal) -> 'color'.
 */
export function aquarelleAccordionIdForColorMode(mode: AquarelleColorMode): AutoColorAccordionId {
  switch (mode) {
    case 'photo':
      return 'reveal';
    case 'spray':
      return 'spray';
    case 'auto':
      return 'auto';
    default:
      return 'color';
  }
}

/**
 * 261229-m9x — bare R cycles the paint colour modes:
 * normal -> Auto-color -> photo reveal -> Photo spray -> normal.
 * 261230-7c0 UAT round 1 (artist): Auto-color precedes photo reveal — the
 * cycle follows the panel order Solid color | Auto color | Photo reveal |
 * Photo spray. Entering Auto-color clears reveal/spray and persists the
 * Auto-color pref; entering photo reveal stays session-only (never persists,
 * clears spray only, the stored Auto-color state untouched); entering Photo
 * spray clears reveal and turns Auto-color OFF (persists once when auto was
 * ON); leaving Photo spray clears it (back to normal, no persist).
 * quick 261230-llr: the Dab brush toggle is independent and not cycled by R.
 */
export function cycleAquarelleColorMode(): void {
  switch (aquarelleColorMode()) {
    case 'auto':
      setAquarellePhotoRevealEnabled(true);
      return;
    case 'photo':
      // The spray setter clears reveal + auto and persists the auto-OFF itself.
      setAquarellePhotoSprayEnabled(true);
      return;
    case 'spray':
      setAquarellePhotoSprayEnabled(false);
      return;
    default:
      setAquarelleAutoColorEnabled(true);
      persistAquarelleAutoColor();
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

/**
 * 261229-srh — the collapsed accordion id (null = the active mode's accordion
 * is expanded). Transient UI state: never persisted, never hydrated, and
 * reset whenever the menu opens.
 */
export const aquarelleAutoColorAccordionCollapsed = signal<AutoColorAccordionId | null>(null);

export function setAquarelleAutoColorAccordionCollapsed(next: AutoColorAccordionId | null): void {
  if (aquarelleAutoColorAccordionCollapsed.peek() === next) return;
  aquarelleAutoColorAccordionCollapsed.value = next;
}

export function setAquarelleAutoColorMenuOpen(next: boolean): void {
  // 261229-srh: opening the menu — even when already open — clears the
  // transient collapse BEFORE the compare-then-write early return, so the
  // active mode's accordion renders expanded. Closing leaves it untouched.
  if (next) setAquarelleAutoColorAccordionCollapsed(null);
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
 * 261229-m9x: a manual pick leaves Photo spray too (before the Auto-color
 * early return, no persist) — spray ON + Auto-color OFF still clears spray.
 */
export function deactivateAquarelleAutoColorForManualPick(): void {
  if (aquarellePhotoRevealEnabled.peek()) setAquarellePhotoRevealEnabled(false);
  if (aquarellePhotoSprayEnabled.peek()) setAquarellePhotoSprayEnabled(false);
  // quick 261230-llr: a manual pick leaves the independent Dab brush toggle
  // untouched (not a colour mode).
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
