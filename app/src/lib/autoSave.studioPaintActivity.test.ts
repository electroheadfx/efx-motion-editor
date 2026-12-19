import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const eventApi = vi.hoisted(() => ({
  listen: vi.fn(),
  emitTo: vi.fn(),
}));
vi.mock('@tauri-apps/api/event', () => eventApi);

const saveProject = vi.hoisted(() => vi.fn());
const draftMode = vi.hoisted(() => ({ active: false }));

vi.mock('../stores/projectStore', () => ({
  projectStore: {
    filePath: { value: '/tmp/project.mce' },
    name: { value: 'project' },
    fps: { value: 24 },
    width: { value: 1920 },
    height: { value: 1080 },
    isDirty: { value: true },
    saveProject: (...args: unknown[]) => saveProject(...args),
  },
}));
vi.mock('../stores/sequenceStore', () => ({ sequenceStore: { sequences: { value: [] } } }));
vi.mock('../stores/imageStore', () => ({ imageStore: { images: { value: [] } } }));
vi.mock('../stores/efxPaintStore', () => ({ efxPaintVersion: { value: 0 } }));
vi.mock('../stores/physicPaintStore', () => ({ physicPaintVersion: { value: 0 } }));
vi.mock('./projectIoFailureDialog', () => ({
  clearIoFailureLatch: vi.fn(),
  reportLatchedIoFailure: vi.fn(),
}));
vi.mock('./physicPaintDraftMode', () => ({
  isStudioDraftModeActive: () => draftMode.active,
  setStudioDraftModeReleaseHandler: vi.fn(),
}));

import { startAutoSave, stopAutoSave } from './autoSave';
import { physicPaintVersion } from '../stores/physicPaintStore';
import { setStudioPaintActivityHandlers, STUDIO_PAINT_IDLE_SAVE_DELAY_MS } from './physicPaintActivity';

type Listener = (event: { payload: unknown }) => void;

const ACTIVITY_EVENT = 'physic-paint:paint-activity';
let listeners: Record<string, Listener> = {};

async function installActivityListener(): Promise<void> {
  const { installPhysicPaintActivityListener } = await import('./physicPaintActivity');
  listeners = {};
  eventApi.listen.mockImplementation(async (event: string, listener: Listener) => {
    listeners[event] = listener;
    return () => {};
  });
  await installPhysicPaintActivityListener();
}

function reading(payload: { active: boolean; at: number; flush?: boolean }): void {
  listeners[ACTIVITY_EVENT]({ payload });
}

describe('autoSave — Studio paint-activity deferral (studio-paint-1s-stall)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    draftMode.active = false;
    (globalThis as Record<string, unknown>).window = { __TAURI_INTERNALS__: {} };
    saveProject.mockResolvedValue(undefined);
    setStudioPaintActivityHandlers(null);
    physicPaintVersion.value += 1;
    await installActivityListener();
    // The activity clock must never leak between tests.
    reading({ active: false, at: 0, flush: true });
    saveProject.mockClear();
  });

  afterEach(() => {
    stopAutoSave();
    setStudioPaintActivityHandlers(null);
    vi.useRealTimers();
    delete (globalThis as Record<string, unknown>).window;
  });

  it('defers the debounced save while the artist is painting, then saves after the quiet window', async () => {
    startAutoSave();
    const now = Date.now();
    reading({ active: true, at: now });
    await vi.advanceTimersByTimeAsync(2000);
    expect(saveProject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(STUDIO_PAINT_IDLE_SAVE_DELAY_MS - 2000 - 1);
    expect(saveProject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(saveProject).toHaveBeenCalledTimes(1);
  });

  it('keeps deferring while keepalives keep arriving; saves once the activity stops', async () => {
    startAutoSave();
    let at = Date.now();
    reading({ active: true, at });
    // 12 s of continuous painting: one keepalive reading per second.
    for (let second = 1; second <= 12; second += 1) {
      await vi.advanceTimersByTimeAsync(1000);
      at = Date.now();
      reading({ active: true, at });
      expect(saveProject).not.toHaveBeenCalled();
    }
    await vi.advanceTimersByTimeAsync(STUDIO_PAINT_IDLE_SAVE_DELAY_MS - 1);
    expect(saveProject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(saveProject).toHaveBeenCalledTimes(1);
  });

  it('the 60 s safety-net interval never fires mid-painting', async () => {
    startAutoSave();
    // Keep the artist active past the first 60 s interval tick.
    for (let second = 1; second <= 61; second += 1) {
      await vi.advanceTimersByTimeAsync(1000);
      reading({ active: true, at: Date.now() });
    }
    expect(saveProject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(STUDIO_PAINT_IDLE_SAVE_DELAY_MS);
    expect(saveProject).toHaveBeenCalledTimes(1);
  });

  it('flush on blur/close saves immediately, even mid-activity', async () => {
    startAutoSave();
    reading({ active: true, at: Date.now() });
    await vi.advanceTimersByTimeAsync(500);
    expect(saveProject).not.toHaveBeenCalled();
    reading({ active: false, at: Date.now(), flush: true });
    expect(saveProject).toHaveBeenCalledTimes(1);
  });

  it('window-closed flushes the deferred save', async () => {
    startAutoSave();
    reading({ active: true, at: Date.now() });
    await vi.advanceTimersByTimeAsync(500);
    expect(saveProject).not.toHaveBeenCalled();
    listeners['physic-paint:window-closed']({ payload: undefined });
    expect(saveProject).toHaveBeenCalledTimes(1);
  });
});
