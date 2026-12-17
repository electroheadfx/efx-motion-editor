// ============================================================
//  Quick 261217-lze — Auto-color one-shot hydration + serialized saves
//  (code-review WR-01). `paintPreferences` is mocked so load/save call
//  counts and ordering are observable; the signals stay real.
// ============================================================

import { beforeEach, describe, expect, it, vi } from 'vitest';

const prefsBridge = vi.hoisted(() => ({
  load: vi.fn<() => Promise<{ enabled: boolean; gridPx: 2 | 4 | 16 }>>(),
  save: vi.fn<(prefs: { enabled: boolean; gridPx: 2 | 4 | 16 }) => Promise<void>>(),
}));

vi.mock('../../../lib/paintPreferences', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../lib/paintPreferences')>();
  return {
    ...actual,
    loadAutoColorPreferences: prefsBridge.load,
    saveAutoColorPreferences: prefsBridge.save,
  };
});

import {
  aquarelleAutoColorEnabled,
  aquarelleAutoColorGridPx,
  hydrateAquarelleAutoColorOnce,
  persistAquarelleAutoColor,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
} from './aquarelleAutoColor';

beforeEach(() => {
  prefsBridge.load.mockReset();
  prefsBridge.save.mockReset();
  setAquarelleAutoColorEnabled(false);
  setAquarelleAutoColorGridPx(4);
});

describe('aquarelleAutoColor hydration + persistence (WR-01)', () => {
  it('hydrates once — a second call never re-reads or overwrites a newer toggle', async () => {
    prefsBridge.load.mockResolvedValue({ enabled: true, gridPx: 16 });
    await hydrateAquarelleAutoColorOnce();
    expect(prefsBridge.load).toHaveBeenCalledTimes(1);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorGridPx.peek()).toBe(16);

    setAquarelleAutoColorEnabled(false);
    await hydrateAquarelleAutoColorOnce();
    expect(prefsBridge.load).toHaveBeenCalledTimes(1);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
  });

  it('serializes saves — the second write starts only after the first resolves', async () => {
    const events: string[] = [];
    let releaseFirst: () => void = () => {};
    prefsBridge.save
      .mockImplementationOnce(async (prefs) => {
        events.push(`first:start:${prefs.enabled}:${prefs.gridPx}`);
        await new Promise<void>((resolve) => {
          releaseFirst = resolve;
        });
        events.push('first:end');
      })
      .mockImplementationOnce(async (prefs) => {
        events.push(`second:${prefs.enabled}:${prefs.gridPx}`);
      });

    setAquarelleAutoColorEnabled(true);
    setAquarelleAutoColorGridPx(16);
    persistAquarelleAutoColor();
    setAquarelleAutoColorEnabled(false);
    persistAquarelleAutoColor();

    await Promise.resolve();
    await Promise.resolve();
    expect(events).toEqual(['first:start:true:16']);
    releaseFirst();
    await vi.waitFor(() => expect(events).toHaveLength(3));
    expect(events).toEqual(['first:start:true:16', 'first:end', 'second:false:16']);
  });
});
