import { useEffect } from 'preact/hooks';
import { publishStudioPaintActivity } from '../../../lib/physicPaintActivity';

/** Keepalive cadence while paint activity continues (the main realm's defer gate reads the last `at`). */
const ACTIVITY_KEEPALIVE_MS = 1000;
/** Quiet for this long → one `active:false` reading carrying the last activity instant. */
const ACTIVITY_IDLE_REPORT_MS = 1200;

/**
 * studio-paint-1s-stall (2026-12-19): report the Studio's paint activity to the
 * main realm so its autosave defers while the artist is painting, saves ~4 s
 * after the activity stops, and flushes on blur (window close flushes through
 * the main realm's window-closed listener).
 *
 * Fed by window-level capture listeners (pointer + wheel): paint strokes do
 * NOT pass through the drag-hook gesture scheduler, so the window pointer
 * stream is the one source that covers every tool (brush, water, eraser,
 * vector, sliders, rail drags). The listeners are passive and do only a clock
 * compare per event; at most one bridge emit per second.
 */
export function useStudioPaintActivityPublisher(): void {
  useEffect(() => {
    let lastActivityAt = Number.NEGATIVE_INFINITY;
    let lastSentAt = Number.NEGATIVE_INFINITY;
    let activeReported = false;
    let idleTimer: number | null = null;
    let keepaliveTimer: number | null = null;

    const clearIdleTimer = (): void => {
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
    };
    const stopKeepalive = (): void => {
      if (keepaliveTimer !== null) {
        window.clearInterval(keepaliveTimer);
        keepaliveTimer = null;
      }
    };
    const reportActive = (): void => {
      lastSentAt = Date.now();
      activeReported = true;
      void publishStudioPaintActivity({active: true, at: lastActivityAt});
      if (keepaliveTimer === null) {
        keepaliveTimer = window.setInterval(() => {
          void publishStudioPaintActivity({active: true, at: lastActivityAt});
        }, ACTIVITY_KEEPALIVE_MS);
      }
    };
    const armIdle = (): void => {
      clearIdleTimer();
      idleTimer = window.setTimeout(() => {
        idleTimer = null;
        if (!activeReported) return;
        activeReported = false;
        stopKeepalive();
        void publishStudioPaintActivity({active: false, at: lastActivityAt});
      }, ACTIVITY_IDLE_REPORT_MS);
    };
    const onPointerActivity = (): void => {
      const now = Date.now();
      lastActivityAt = now;
      armIdle();
      if (!activeReported || now - lastSentAt >= ACTIVITY_KEEPALIVE_MS) reportActive();
    };
    const onBlur = (): void => {
      clearIdleTimer();
      stopKeepalive();
      activeReported = false;
      void publishStudioPaintActivity({
        active: false,
        at: lastActivityAt === Number.NEGATIVE_INFINITY ? Date.now() : lastActivityAt,
        flush: true,
      });
    };
    const activityEvents = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel'] as const;
    for (const type of activityEvents) {
      window.addEventListener(type, onPointerActivity, {capture: true, passive: true});
    }
    window.addEventListener('blur', onBlur);
    return () => {
      for (const type of activityEvents) {
        window.removeEventListener(type, onPointerActivity, {capture: true});
      }
      window.removeEventListener('blur', onBlur);
      clearIdleTimer();
      stopKeepalive();
    };
  }, []);
}
