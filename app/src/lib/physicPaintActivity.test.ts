import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const eventApi = vi.hoisted(() => ({
  listen: vi.fn(),
  emitTo: vi.fn(),
}));
vi.mock('@tauri-apps/api/event', () => eventApi);

import {
  installPhysicPaintActivityListener,
  PHYSIC_PAINT_ACTIVITY_EVENT,
  publishStudioPaintActivity,
  readStudioPaintActivityPayload,
  resetStudioPaintActivityForTests,
  setStudioPaintActivityHandlers,
  STUDIO_PAINT_IDLE_SAVE_DELAY_MS,
  studioPaintDeferRemainingMs,
} from './physicPaintActivity';

function setTauriRuntime(enabled: boolean): void {
  if (enabled) {
    (globalThis as Record<string, unknown>).window = { __TAURI_INTERNALS__: {} };
  } else {
    delete (globalThis as Record<string, unknown>).window;
  }
}

type Listener = (event: { payload: unknown }) => void;

async function installWithListeners(): Promise<Record<string, Listener>> {
  setTauriRuntime(true);
  const listeners: Record<string, Listener> = {};
  eventApi.listen.mockImplementation(async (event: string, listener: Listener) => {
    listeners[event] = listener;
    return () => {};
  });
  await installPhysicPaintActivityListener();
  return listeners;
}

describe('physicPaintActivity', () => {
  const onActivity = vi.fn();
  const onFlush = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    eventApi.listen.mockResolvedValue(() => {});
    eventApi.emitTo.mockResolvedValue(undefined);
    resetStudioPaintActivityForTests();
    setStudioPaintActivityHandlers({ onActivity, onFlush });
  });

  afterEach(() => {
    vi.useRealTimers();
    resetStudioPaintActivityForTests();
    delete (globalThis as Record<string, unknown>).window;
  });

  it('exports the transport constants', () => {
    expect(PHYSIC_PAINT_ACTIVITY_EVENT).toBe('physic-paint:paint-activity');
    expect(STUDIO_PAINT_IDLE_SAVE_DELAY_MS).toBe(4000);
  });

  describe('readStudioPaintActivityPayload', () => {
    it('accepts the canonical shapes', () => {
      expect(readStudioPaintActivityPayload({ active: true, at: 100 })).toEqual({ active: true, at: 100, flush: false });
      expect(readStudioPaintActivityPayload({ active: false, at: 100, flush: true })).toEqual({ active: false, at: 100, flush: true });
      expect(readStudioPaintActivityPayload({ active: true })).toEqual({ active: true, at: null, flush: false });
    });

    it('rejects every malformed shape instead of interpreting it', () => {
      expect(readStudioPaintActivityPayload(null)).toBeNull();
      expect(readStudioPaintActivityPayload(undefined)).toBeNull();
      expect(readStudioPaintActivityPayload('active')).toBeNull();
      expect(readStudioPaintActivityPayload(1)).toBeNull();
      expect(readStudioPaintActivityPayload([])).toBeNull();
      expect(readStudioPaintActivityPayload({})).toBeNull();
      expect(readStudioPaintActivityPayload({ active: 1 })).toBeNull();
      expect(readStudioPaintActivityPayload({ active: 'true' })).toBeNull();
    });
  });

  describe('deferral gate', () => {
    it('is fully open when no Studio activity was ever reported', () => {
      expect(studioPaintDeferRemainingMs(Date.now())).toBe(0);
    });

    it('holds the save for STUDIO_PAINT_IDLE_SAVE_DELAY_MS after an activity reading', async () => {
      const listeners = await installWithListeners();
      const now = Date.now();
      listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: true, at: now } });
      expect(onActivity).toHaveBeenCalledTimes(1);
      expect(studioPaintDeferRemainingMs(now)).toBe(STUDIO_PAINT_IDLE_SAVE_DELAY_MS);
      expect(studioPaintDeferRemainingMs(now + STUDIO_PAINT_IDLE_SAVE_DELAY_MS - 1)).toBe(1);
      expect(studioPaintDeferRemainingMs(now + STUDIO_PAINT_IDLE_SAVE_DELAY_MS)).toBe(0);
    });

    it('moves the clock forward on a newer reading and never backward on an older one', async () => {
      const listeners = await installWithListeners();
      const now = Date.now();
      listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: true, at: now } });
      listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: true, at: now - 5000 } });
      expect(studioPaintDeferRemainingMs(now)).toBe(STUDIO_PAINT_IDLE_SAVE_DELAY_MS);
    });

    it('an idle reading re-arms the handler and the quiet window still counts from the reported instant', async () => {
      const listeners = await installWithListeners();
      const now = Date.now();
      listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: false, at: now - 3000 } });
      expect(onActivity).toHaveBeenCalledTimes(1);
      expect(studioPaintDeferRemainingMs(now)).toBe(1000);
    });

    it('a flush reading clears the gate and calls the flush handler', async () => {
      const listeners = await installWithListeners();
      const now = Date.now();
      listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: true, at: now } });
      expect(studioPaintDeferRemainingMs(now)).toBeGreaterThan(0);
      listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: false, at: now, flush: true } });
      expect(onFlush).toHaveBeenCalledTimes(1);
      expect(studioPaintDeferRemainingMs(now)).toBe(0);
    });

    it('ignores malformed payloads without touching the gate or the handlers', async () => {
      const listeners = await installWithListeners();
      expect(() => listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: 'yes' } })).not.toThrow();
      expect(() => listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: null })).not.toThrow();
      expect(onActivity).not.toHaveBeenCalled();
      expect(onFlush).not.toHaveBeenCalled();
      expect(studioPaintDeferRemainingMs(Date.now())).toBe(0);
    });
  });

  describe('installPhysicPaintActivityListener (main realm)', () => {
    it('resolves an inert cleanup outside Tauri', async () => {
      setTauriRuntime(false);
      const cleanup = await installPhysicPaintActivityListener();
      expect(typeof cleanup).toBe('function');
      expect(() => cleanup()).not.toThrow();
      expect(eventApi.listen).not.toHaveBeenCalled();
    });

    it('clears the gate and flushes on window-closed', async () => {
      const listeners = await installWithListeners();
      const now = Date.now();
      listeners[PHYSIC_PAINT_ACTIVITY_EVENT]({ payload: { active: true, at: now } });
      expect(studioPaintDeferRemainingMs(now)).toBeGreaterThan(0);
      listeners['physic-paint:window-closed']({ payload: undefined });
      expect(onFlush).toHaveBeenCalledTimes(1);
      expect(studioPaintDeferRemainingMs(now)).toBe(0);
    });
  });

  describe('publishStudioPaintActivity (Studio realm)', () => {
    it('is a silent no-op outside Tauri', async () => {
      setTauriRuntime(false);
      await publishStudioPaintActivity({ active: true, at: 1 });
      expect(eventApi.emitTo).not.toHaveBeenCalled();
    });

    it('emits the canonical payload to main under Tauri', async () => {
      setTauriRuntime(true);
      await publishStudioPaintActivity({ active: true, at: 42 });
      expect(eventApi.emitTo).toHaveBeenCalledWith('main', PHYSIC_PAINT_ACTIVITY_EVENT, { active: true, at: 42 });
      await publishStudioPaintActivity({ active: false, at: 43, flush: true });
      expect(eventApi.emitTo).toHaveBeenLastCalledWith('main', PHYSIC_PAINT_ACTIVITY_EVENT, { active: false, at: 43, flush: true });
    });

    it('swallows a dead transport', async () => {
      setTauriRuntime(true);
      eventApi.emitTo.mockRejectedValueOnce(new Error('bridge gone'));
      await expect(publishStudioPaintActivity({ active: true, at: 1 })).resolves.toBeUndefined();
    });
  });
});
