/**
 * studio-paint-1s-stall (2026-12-19): the cross-realm Studio paint-activity
 * gate for the main-realm autosave.
 *
 * The autosave lives in the MAIN window, but the artist paints in the Studio
 * webview (a separate Tauri window). A measured autosave costs ~1 s
 * (`persist.total` 1034 ms — `persist.commit` 719 ms) and starves the Studio's
 * frame cadence for its whole window, so a save that lands while the artist is
 * painting IS the felt ~1 s freeze. The Studio publishes its pointer activity
 * over the bridge; the main realm defers paint-driven saves until the activity
 * has been quiet for `STUDIO_PAINT_IDLE_SAVE_DELAY_MS` (the artist's law:
 * ~3-5 s without painting activity) and flushes on blur / window close instead.
 *
 * Transport mirrors `physicPaintDraftMode.ts`: a Tauri event from the Studio
 * to `main`, a silent browser no-op, and one cleanup handle. A leaf module so
 * `autoSave` imports it without a cycle.
 */

export const PHYSIC_PAINT_ACTIVITY_EVENT = 'physic-paint:paint-activity';
/**
 * Artist law: an autosave may land only after ~3-5 s without paint activity.
 * Measured from the Studio's last pointer event.
 */
export const STUDIO_PAINT_IDLE_SAVE_DELAY_MS = 4000;

/**
 * The Studio window's `Destroyed` event. Same literal the Rust side emits
 * (`app/src-tauri/src/lib.rs`) and `physicPaintDraftMode.ts` listens on.
 */
const PHYSIC_PAINT_WINDOW_CLOSED_EVENT = 'physic-paint:window-closed';

export interface PhysicPaintActivityPayload {
  /** true = painting activity observed; false = activity went quiet. */
  active: boolean;
  /**
   * Wall-clock `Date.now()` the payload describes: for `active` the moment of
   * activity; for the quiet flip the last activity instant. The main realm
   * measures its defer window from this instant.
   */
  at: number;
  /** blur/close: the main realm may save immediately. */
  flush?: boolean;
}

export interface StudioPaintActivityReading {
  active: boolean;
  at: number | null;
  flush: boolean;
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined'
    && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window || 'isTauri' in window);
}

/**
 * Accept only the canonical shape. Anything else (a malformed emit, a stale
 * event from another realm) is ignored rather than interpreted.
 */
export function readStudioPaintActivityPayload(payload: unknown): StudioPaintActivityReading | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const record = payload as { active?: unknown; at?: unknown; flush?: unknown };
  if (typeof record.active !== 'boolean') return null;
  const at = typeof record.at === 'number' && Number.isFinite(record.at) ? record.at : null;
  return { active: record.active, at, flush: record.flush === true };
}

let lastStudioPaintActivityAt = Number.NEGATIVE_INFINITY;
let activityHandler: (() => void) | null = null;
let flushHandler: (() => void) | null = null;

/**
 * autoSave registers its scheduleSave (a fresh reading re-arms the deferred
 * save) and its flush (blur/close save immediately) here; null clears both.
 */
export function setStudioPaintActivityHandlers(
  handlers: { onActivity: () => void; onFlush: () => void } | null,
): void {
  activityHandler = handlers?.onActivity ?? null;
  flushHandler = handlers?.onFlush ?? null;
}

/**
 * Milliseconds until the deferral gate opens; 0 = quiet (or no Studio activity
 * ever reported) — a save may proceed.
 */
export function studioPaintDeferRemainingMs(nowMs: number): number {
  const quietFor = nowMs - lastStudioPaintActivityAt;
  if (!(quietFor < STUDIO_PAINT_IDLE_SAVE_DELAY_MS)) return 0;
  return STUDIO_PAINT_IDLE_SAVE_DELAY_MS - quietFor;
}

/** Test-only: return the gate to its untouched default. */
export function resetStudioPaintActivityForTests(): void {
  lastStudioPaintActivityAt = Number.NEGATIVE_INFINITY;
  activityHandler = null;
  flushHandler = null;
}

/**
 * Main realm: apply one validated reading. `active`/quiet both move the
 * activity clock to the reported instant and re-arm the deferred save; a
 * flush reading clears the gate and hands control to the flush handler.
 */
function applyStudioPaintActivity(reading: StudioPaintActivityReading): void {
  if (reading.flush) {
    lastStudioPaintActivityAt = Number.NEGATIVE_INFINITY;
    flushHandler?.();
    return;
  }
  const now = Date.now();
  const at = reading.at === null ? now : Math.min(reading.at, now);
  if (at > lastStudioPaintActivityAt) lastStudioPaintActivityAt = at;
  activityHandler?.();
}

/**
 * Studio realm: publish one activity reading. Never throws — activity is
 * advisory and a dead transport must never disturb painting. Silent outside
 * Tauri (no second realm to feed).
 */
export async function publishStudioPaintActivity(payload: PhysicPaintActivityPayload): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const eventApi = await import('@tauri-apps/api/event');
    await eventApi.emitTo('main', PHYSIC_PAINT_ACTIVITY_EVENT, payload);
  } catch {
    // Advisory channel: swallowed by contract.
  }
}

/**
 * Main realm: listen for the Studio's paint-activity readings and clear/flush
 * on Studio window destruction. Returns one cleanup; outside Tauri a no-op.
 * Listeners never throw — a malformed payload is ignored.
 */
export async function installPhysicPaintActivityListener(): Promise<() => void> {
  if (!isTauriRuntime()) return () => {};
  const eventApi = await import('@tauri-apps/api/event');
  const unlistenActivity = await eventApi.listen(PHYSIC_PAINT_ACTIVITY_EVENT, (event) => {
    try {
      const reading = readStudioPaintActivityPayload(event.payload);
      if (reading === null) return;
      applyStudioPaintActivity(reading);
    } catch {
      // A listener must never throw into Tauri's event dispatch.
    }
  });
  const unlistenClosed = await eventApi.listen(PHYSIC_PAINT_WINDOW_CLOSED_EVENT, () => {
    try {
      // The Studio window is gone: no more activity can arrive — clear the
      // gate and flush whatever the deferral was holding.
      lastStudioPaintActivityAt = Number.NEGATIVE_INFINITY;
      flushHandler?.();
    } catch {
      // Same containment as above.
    }
  });
  return () => {
    unlistenActivity?.();
    unlistenClosed?.();
  };
}
