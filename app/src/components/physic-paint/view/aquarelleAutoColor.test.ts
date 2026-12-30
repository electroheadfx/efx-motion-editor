// ============================================================
//  Quick 261217-lze — Auto-color one-shot hydration + serialized saves
//  (code-review WR-01). `paintPreferences` is mocked so load/save call
//  counts and ordering are observable; the signals stay real.
// ============================================================

import { beforeEach, describe, expect, it, vi } from 'vitest';

const prefsBridge = vi.hoisted(() => ({
  load: vi.fn<() => Promise<{ enabled: boolean; gridPx: 2 | 4 | 16; source: 'canvas' | 'photo'; resamplePx: number; photoRevealOpacity: number | null }>>(),
  save: vi.fn<(prefs: { enabled: boolean; gridPx: 2 | 4 | 16; source: 'canvas' | 'photo'; resamplePx: number; photoRevealOpacity: number | null }) => Promise<void>>(),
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
  AUTO_COLOR_RESAMPLE_PX_MAX,
  aquarelleAutoColorEnabled,
  aquarelleAutoColorGridPx,
  aquarelleAutoColorResamplePx,
  aquarelleAutoColorSource,
  aquarelleColorMode,
  aquarelleColorModeFrom,
  aquarelleDabBrushEnabled,
  aquarellePhotoRevealEnabled,
  aquarellePhotoRevealOpacity,
  aquarellePhotoSprayEnabled,
  autoColorResampleDue,
  cycleAquarelleColorMode,
  deactivateAquarelleAutoColorForManualPick,
  hydrateAquarelleAutoColorOnce,
  lerpAutoColorHex,
  persistAquarelleAutoColor,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorResamplePx,
  setAquarelleAutoColorSource,
  setAquarelleDabBrushEnabled,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoRevealOpacity,
  setAquarellePhotoSprayEnabled,
} from './aquarelleAutoColor';

beforeEach(() => {
  prefsBridge.load.mockReset();
  prefsBridge.save.mockReset();
  setAquarelleAutoColorEnabled(false);
  setAquarellePhotoRevealEnabled(false);
  setAquarellePhotoSprayEnabled(false);
  setAquarelleDabBrushEnabled(false);
  setAquarelleAutoColorGridPx(4);
  setAquarelleAutoColorSource('canvas');
  setAquarelleAutoColorResamplePx(0);
  setAquarellePhotoRevealOpacity(null);
});

describe('aquarelleAutoColor hydration + persistence (WR-01)', () => {
  it('hydrates once — a second call never re-reads or overwrites a newer toggle', async () => {
    prefsBridge.load.mockResolvedValue({ enabled: true, gridPx: 16, source: 'photo', resamplePx: 60, photoRevealOpacity: 60 });
    await hydrateAquarelleAutoColorOnce();
    expect(prefsBridge.load).toHaveBeenCalledTimes(1);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorGridPx.peek()).toBe(16);
    expect(aquarelleAutoColorSource.peek()).toBe('photo');
    expect(aquarelleAutoColorResamplePx.peek()).toBe(60);
    expect(aquarellePhotoRevealOpacity.peek()).toBe(60);

    setAquarelleAutoColorEnabled(false);
    setAquarelleAutoColorSource('canvas');
    await hydrateAquarelleAutoColorOnce();
    expect(prefsBridge.load).toHaveBeenCalledTimes(1);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorSource.peek()).toBe('canvas');
  });

  it('a failed hydration is not latched — the next call retries and applies the prefs', async () => {
    vi.resetModules();
    prefsBridge.load.mockReset();
    prefsBridge.load.mockRejectedValueOnce(new Error('store offline'));
    prefsBridge.load.mockResolvedValueOnce({ enabled: true, gridPx: 16, source: 'photo', resamplePx: 60, photoRevealOpacity: 60 });
    const fresh = await import('./aquarelleAutoColor');

    await expect(fresh.hydrateAquarelleAutoColorOnce()).rejects.toThrow('store offline');
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(false);

    await fresh.hydrateAquarelleAutoColorOnce();
    expect(prefsBridge.load).toHaveBeenCalledTimes(2);
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(fresh.aquarelleAutoColorGridPx.peek()).toBe(16);
    expect(fresh.aquarelleAutoColorSource.peek()).toBe('photo');
    expect(fresh.aquarelleAutoColorResamplePx.peek()).toBe(60);
    expect(fresh.aquarellePhotoRevealOpacity.peek()).toBe(60);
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

// Quick 261218-qrc — a manual colour pick turns Auto-color OFF (the chosen
// colour paints); the deactivation persists through the same serialized queue.
describe('deactivateAquarelleAutoColorForManualPick (quick 261218-qrc)', () => {
  it('turns an ON toggle off and persists once with the current grid/source', async () => {
    vi.resetModules();
    prefsBridge.save.mockReset();
    const fresh = await import('./aquarelleAutoColor');
    fresh.setAquarelleAutoColorEnabled(true);
    fresh.setAquarelleAutoColorGridPx(16);
    fresh.setAquarelleAutoColorSource('photo');
    const deactivate = (fresh as Record<string, unknown>).deactivateAquarelleAutoColorForManualPick;
    expect(deactivate, 'deactivateAquarelleAutoColorForManualPick export').toBeTypeOf('function');
    (deactivate as () => void)();
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: false, gridPx: 16, source: 'photo', resamplePx: 0, photoRevealOpacity: null });
  });

  it('is a no-op while Auto-color is already OFF', async () => {
    vi.resetModules();
    prefsBridge.save.mockReset();
    const fresh = await import('./aquarelleAutoColor');
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(false);
    const deactivate = (fresh as Record<string, unknown>).deactivateAquarelleAutoColorForManualPick;
    expect(deactivate, 'deactivateAquarelleAutoColorForManualPick export').toBeTypeOf('function');
    (deactivate as () => void)();
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(false);
    // Flush the microtask queue: a no-op deactivation queues no save.
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  // quick 261228-fmr: a manual pick also leaves photo reveal — the reveal
  // clear runs first, before the Auto-color early return, so a reveal ON +
  // Auto-color OFF session leaves reveal without writing any pref.
  it('clears reveal first with no save when Auto-color is OFF and reveal is ON (quick 261228-fmr)', async () => {
    vi.resetModules();
    prefsBridge.save.mockReset();
    const fresh = await import('./aquarelleAutoColor');
    fresh.setAquarellePhotoRevealEnabled(true);
    expect(fresh.aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(false);
    fresh.deactivateAquarelleAutoColorForManualPick();
    expect(fresh.aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(false);
    // Flush the microtask queue: the reveal clear queues no save.
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('clears both reveal and Auto-color and persists once when both are ON (quick 261228-fmr)', async () => {
    vi.resetModules();
    prefsBridge.save.mockReset();
    const fresh = await import('./aquarelleAutoColor');
    fresh.setAquarelleAutoColorEnabled(true);
    fresh.setAquarelleAutoColorGridPx(16);
    fresh.setAquarelleAutoColorSource('photo');
    // Enable Auto-color FIRST: setAquarelleAutoColorEnabled(true) clears reveal,
    // so the reverse order would leave reveal OFF.
    fresh.setAquarellePhotoRevealEnabled(true);
    expect(fresh.aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(true);
    fresh.deactivateAquarelleAutoColorForManualPick();
    expect(fresh.aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(fresh.aquarelleAutoColorEnabled.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: false, gridPx: 16, source: 'photo', resamplePx: 0, photoRevealOpacity: null });
  });
});

// Quick 261218-qrc — the canvas-toolbar dropdown open state.
describe('aquarelleAutoColorMenuOpen (quick 261218-qrc)', () => {
  it('defaults false and setAquarelleAutoColorMenuOpen is compare-then-write', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    const menuOpen = (fresh as Record<string, unknown>).aquarelleAutoColorMenuOpen as
      | { peek: () => boolean; subscribe: (fn: () => void) => () => void }
      | undefined;
    expect(menuOpen, 'aquarelleAutoColorMenuOpen signal export').toBeDefined();
    expect(menuOpen!.peek()).toBe(false);
    const setMenuOpen = (fresh as Record<string, unknown>).setAquarelleAutoColorMenuOpen;
    expect(setMenuOpen, 'setAquarelleAutoColorMenuOpen export').toBeTypeOf('function');
    let writes = 0;
    const unsubscribe = menuOpen!.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      (setMenuOpen as (next: boolean) => void)(true);
      expect(menuOpen!.peek()).toBe(true);
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      (setMenuOpen as (next: boolean) => void)(true);
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      (setMenuOpen as (next: boolean) => void)(false);
      expect(writes - baseline, 'closing notifies once').toBe(2);
    } finally {
      unsubscribe();
    }
  });
});

// Quick 261227-ikj — continuous auto-color re-sample distance.
describe('aquarelleAutoColorResamplePx + autoColorResampleDue (quick 261227-ikj)', () => {
  it('the signal defaults to 0 and setAquarelleAutoColorResamplePx is compare-then-write', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    expect(fresh.aquarelleAutoColorResamplePx.peek()).toBe(0);
    let writes = 0;
    const unsubscribe = fresh.aquarelleAutoColorResamplePx.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      fresh.setAquarelleAutoColorResamplePx(60);
      expect(fresh.aquarelleAutoColorResamplePx.peek()).toBe(60);
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      fresh.setAquarelleAutoColorResamplePx(60);
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      fresh.setAquarelleAutoColorResamplePx(999);
      expect(fresh.aquarelleAutoColorResamplePx.peek()).toBe(AUTO_COLOR_RESAMPLE_PX_MAX);
      expect(writes - baseline, 'clamping to the max is a real change').toBe(2);
      fresh.setAquarelleAutoColorResamplePx(999);
      expect(writes - baseline, 'a same clamped value never notifies').toBe(2);
      fresh.setAquarelleAutoColorResamplePx(-5);
      expect(fresh.aquarelleAutoColorResamplePx.peek()).toBe(0);
    } finally {
      unsubscribe();
    }
  });

  it('persistAquarelleAutoColor sends the current resamplePx', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleAutoColorResamplePx(60);
    persistAquarelleAutoColor();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 60, photoRevealOpacity: null });
  });

  it('autoColorResampleDue is the pure distance trigger', () => {
    const anchor = { x: 100, y: 100 };
    expect(autoColorResampleDue(anchor, { x: 250, y: 100 }, 0)).toBe(false);
    expect(autoColorResampleDue(anchor, { x: 250, y: 100 }, -10)).toBe(false);
    expect(autoColorResampleDue(null, { x: 250, y: 100 }, 10)).toBe(false);
    expect(autoColorResampleDue(anchor, { x: 109.9, y: 100 }, 10)).toBe(false);
    expect(autoColorResampleDue(anchor, { x: 110, y: 100 }, 10)).toBe(true);
    expect(autoColorResampleDue(anchor, { x: 130, y: 140 }, 10)).toBe(true);
    expect(autoColorResampleDue(anchor, { x: 100, y: 100 }, 1)).toBe(false);
  });
});

describe('lerpAutoColorHex — the colour merge between re-samples (quick 261227-ikj UAT round 2)', () => {
  it('u = 0 returns from and u = 1 returns to byte-exact', () => {
    expect(lerpAutoColorHex('#ff0000', '#0000ff', 0)).toBe('#ff0000');
    expect(lerpAutoColorHex('#ff0000', '#0000ff', 1)).toBe('#0000ff');
  });

  it('interpolates every RGB channel and rounds', () => {
    expect(lerpAutoColorHex('#ff0000', '#0000ff', 0.5)).toBe('#800080');
    expect(lerpAutoColorHex('#000000', '#ffffff', 0.25)).toBe('#404040');
    expect(lerpAutoColorHex('#102030', '#a0b0c0', 0.5)).toBe('#586878');
  });

  it('clamps u into 0..1 and treats a non-finite u as 0', () => {
    expect(lerpAutoColorHex('#ff0000', '#0000ff', -3)).toBe('#ff0000');
    expect(lerpAutoColorHex('#ff0000', '#0000ff', 4)).toBe('#0000ff');
    expect(lerpAutoColorHex('#ff0000', '#0000ff', Number.NaN)).toBe('#ff0000');
  });

  it('emits the normalised lower-case #rrggbb even for upper-case inputs', () => {
    expect(lerpAutoColorHex('#FF0000', '#00FF00', 0.5)).toBe('#808000');
  });
});

// Quick 261227-qi8 — photo-reveal brush mode: session-only signal, exclusive
// with Auto-color (turning Auto-color ON returns to paint mode), never persisted.
describe('aquarellePhotoRevealEnabled (quick 261227-qi8)', () => {
  it('defaults false and setAquarellePhotoRevealEnabled is compare-then-write', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    expect(fresh.aquarellePhotoRevealEnabled.peek()).toBe(false);
    let writes = 0;
    const unsubscribe = fresh.aquarellePhotoRevealEnabled.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      fresh.setAquarellePhotoRevealEnabled(true);
      expect(fresh.aquarellePhotoRevealEnabled.peek()).toBe(true);
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      fresh.setAquarellePhotoRevealEnabled(true);
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      fresh.setAquarellePhotoRevealEnabled(false);
      expect(writes - baseline, 'clearing notifies once').toBe(2);
    } finally {
      unsubscribe();
    }
  });

  it('cycleAquarelleColorMode walks normal -> auto -> photo -> spray -> normal (four colour modes, quick 261230-llr)', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    // quick 261230-llr: the Dab brush is an independent toggle — R never
    // touches it (set ON before the ring and it stays ON after every step).
    setAquarelleDabBrushEnabled(true);
    expect(aquarelleColorMode()).toBe('normal');
    // normal -> auto: sets + persists Auto-color.
    cycleAquarelleColorMode();
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarelleColorMode()).toBe('auto');
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenLastCalledWith({ enabled: true, gridPx: 4, source: 'canvas', resamplePx: 0, photoRevealOpacity: null });
    // auto -> photo: session-only reveal — clears spray only, the stored
    // Auto-color state stays ON underneath (reveal precedence), no persist.
    cycleAquarelleColorMode();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarelleColorMode()).toBe('photo');
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).toHaveBeenCalledTimes(1);
    // photo -> spray: the spray setter clears reveal + auto and persists the auto OFF.
    cycleAquarelleColorMode();
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleColorMode()).toBe('spray');
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(2));
    expect(prefsBridge.save).toHaveBeenLastCalledWith({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0, photoRevealOpacity: null });
    // spray -> normal: the 4-step ring closes (spray OFF, no persist), dab still ON.
    cycleAquarelleColorMode();
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarelleColorMode()).toBe('normal');
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).toHaveBeenCalledTimes(2);
    // normal -> auto again: the ring closes and persists once more.
    cycleAquarelleColorMode();
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarelleColorMode()).toBe('auto');
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(3));
  });

  it('cycle from auto lands on photo reveal and keeps the stored Auto-color ON (reveal clears spray only)', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleAutoColorEnabled(true);
    expect(aquarelleColorMode()).toBe('auto');
    cycleAquarelleColorMode();
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarelleColorMode()).toBe('photo');
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('setAquarelleAutoColorEnabled(true) clears an ON reveal and turns Auto-color ON', () => {
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorEnabled(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
  });

  it('re-asserting Auto-color ON while it is already ON still clears the reveal (early-return precedence)', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    setAquarelleAutoColorEnabled(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
  });

  it('setAquarelleAutoColorEnabled(false) leaves the reveal untouched', () => {
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    setAquarelleAutoColorEnabled(false);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
  });

  it('arming or clearing the reveal never changes Auto-color and queues no prefs save', async () => {
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
    setAquarellePhotoRevealEnabled(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('persistAquarelleAutoColor never reads the reveal (exact prefs object while reveal is ON)', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarellePhotoRevealEnabled(true);
    persistAquarelleAutoColor();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0, photoRevealOpacity: null });
  });
});

// Quick 261228-qv5 — the paint-only photo-reveal opacity override: persisted
// pref signal, compare-then-write setter, hydrated and persisted with the
// other Auto-color prefs.
describe('aquarellePhotoRevealOpacity (quick 261228-qv5)', () => {
  it('defaults null and setAquarellePhotoRevealOpacity normalizes then compare-then-writes', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    expect(fresh.aquarellePhotoRevealOpacity.peek()).toBeNull();
    let writes = 0;
    const unsubscribe = fresh.aquarellePhotoRevealOpacity.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      fresh.setAquarellePhotoRevealOpacity(33.6);
      expect(fresh.aquarellePhotoRevealOpacity.peek()).toBe(34);
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      fresh.setAquarellePhotoRevealOpacity(34);
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      fresh.setAquarellePhotoRevealOpacity(999);
      expect(fresh.aquarellePhotoRevealOpacity.peek()).toBe(100);
      expect(writes - baseline, 'clamping to the max is a real change').toBe(2);
      fresh.setAquarellePhotoRevealOpacity(999);
      expect(writes - baseline, 'a same clamped value never notifies').toBe(2);
      fresh.setAquarellePhotoRevealOpacity(-5);
      expect(fresh.aquarellePhotoRevealOpacity.peek()).toBe(0);
      fresh.setAquarellePhotoRevealOpacity(null);
      expect(fresh.aquarellePhotoRevealOpacity.peek()).toBeNull();
      expect(writes - baseline, 'returning to follow notifies once').toBe(4);
      fresh.setAquarellePhotoRevealOpacity(null);
      expect(writes - baseline, 'null -> null never notifies').toBe(4);
    } finally {
      unsubscribe();
    }
  });

  it('hydrateAquarelleAutoColorOnce applies prefs.photoRevealOpacity', async () => {
    vi.resetModules();
    prefsBridge.load.mockReset();
    prefsBridge.load.mockResolvedValue({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0, photoRevealOpacity: 60 });
    const fresh = await import('./aquarelleAutoColor');
    await fresh.hydrateAquarelleAutoColorOnce();
    expect(fresh.aquarellePhotoRevealOpacity.peek()).toBe(60);
  });

  it('persistAquarelleAutoColor sends the 5-field object including photoRevealOpacity', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarellePhotoRevealOpacity(70);
    persistAquarelleAutoColor();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenCalledWith({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0, photoRevealOpacity: 70 });
  });
});

// Quick 261229-srh — the Auto-color popup's transient accordion collapse state:
// never hydrated, never persisted, reset when the menu opens (even when it is
// already open); the menuOpen notify counts stay unchanged.
describe('aquarelleAutoColorAccordionCollapsed (quick 261229-srh)', () => {
  it('defaults null and setAquarelleAutoColorAccordionCollapsed is compare-then-write', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    const collapsed = (fresh as Record<string, unknown>).aquarelleAutoColorAccordionCollapsed as
      | { peek: () => string | null; subscribe: (fn: () => void) => () => void }
      | undefined;
    expect(collapsed, 'aquarelleAutoColorAccordionCollapsed signal export').toBeDefined();
    expect(collapsed!.peek()).toBeNull();
    const setCollapsed = (fresh as Record<string, unknown>).setAquarelleAutoColorAccordionCollapsed;
    expect(setCollapsed, 'setAquarelleAutoColorAccordionCollapsed export').toBeTypeOf('function');
    let writes = 0;
    const unsubscribe = collapsed!.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      (setCollapsed as (next: string | null) => void)('auto');
      expect(collapsed!.peek()).toBe('auto');
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      (setCollapsed as (next: string | null) => void)('auto');
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      (setCollapsed as (next: string | null) => void)(null);
      expect(collapsed!.peek()).toBeNull();
      expect(writes - baseline, 'clearing notifies once').toBe(2);
    } finally {
      unsubscribe();
    }
  });

  it('aquarelleAccordionIdForColorMode maps the four colour modes to the four accordions', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    const mapFor = (fresh as Record<string, unknown>).aquarelleAccordionIdForColorMode;
    expect(mapFor, 'aquarelleAccordionIdForColorMode export').toBeTypeOf('function');
    const map = mapFor as (mode: string) => string;
    expect(map('photo')).toBe('reveal');
    expect(map('spray')).toBe('spray');
    expect(map('auto')).toBe('auto');
    expect(map('normal')).toBe('color');
  });

  it('opening the menu clears the collapse; closing leaves it; re-asserting open while open still clears', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    const collapsed = (fresh as Record<string, unknown>).aquarelleAutoColorAccordionCollapsed as
      | { peek: () => string | null; subscribe: (fn: () => void) => () => void }
      | undefined;
    expect(collapsed, 'aquarelleAutoColorAccordionCollapsed signal export').toBeDefined();
    const setCollapsed = (fresh as Record<string, unknown>).setAquarelleAutoColorAccordionCollapsed as (next: string | null) => void;
    const menuOpen = (fresh as Record<string, unknown>).aquarelleAutoColorMenuOpen as { peek: () => boolean; subscribe: (fn: () => void) => () => void };
    const setMenuOpen = (fresh as Record<string, unknown>).setAquarelleAutoColorMenuOpen as (next: boolean) => void;

    // Opening the menu clears the transient collapse.
    setCollapsed('spray');
    expect(collapsed!.peek()).toBe('spray');
    setMenuOpen(true);
    expect(menuOpen.peek()).toBe(true);
    expect(collapsed!.peek()).toBeNull();

    // Closing the menu leaves the collapse untouched.
    setCollapsed('auto');
    setMenuOpen(false);
    expect(menuOpen.peek()).toBe(false);
    expect(collapsed!.peek()).toBe('auto');

    // Re-asserting open while already open still clears the collapse, and the
    // menuOpen subscriber is not notified again.
    setMenuOpen(true);
    let menuWrites = 0;
    const unsubscribe = menuOpen.subscribe(() => {
      menuWrites += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = menuWrites;
    try {
      setCollapsed('auto');
      expect(collapsed!.peek()).toBe('auto');
      setMenuOpen(true);
      expect(collapsed!.peek()).toBeNull();
      expect(menuWrites - baseline, 're-asserting open never notifies the menuOpen subscriber').toBe(0);
    } finally {
      unsubscribe();
    }
  });

  it('the collapse state is never hydrated by the prefs load', async () => {
    vi.resetModules();
    prefsBridge.load.mockReset();
    prefsBridge.load.mockResolvedValue({ enabled: true, gridPx: 16, source: 'photo', resamplePx: 60, photoRevealOpacity: 60 });
    const fresh = await import('./aquarelleAutoColor');
    await fresh.hydrateAquarelleAutoColorOnce();
    const collapsed = (fresh as Record<string, unknown>).aquarelleAutoColorAccordionCollapsed as { peek: () => string | null };
    expect(collapsed.peek()).toBeNull();
  });
});

// 261229-m9x — Photo spray colour mode: session-only signal, exclusive with
// reveal and Auto-color, never persisted, plus the four-mode color-mode law.
describe('aquarellePhotoSprayEnabled (261229-m9x)', () => {
  it('defaults false and setAquarellePhotoSprayEnabled is compare-then-write', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    expect(fresh.aquarellePhotoSprayEnabled.peek()).toBe(false);
    let writes = 0;
    const unsubscribe = fresh.aquarellePhotoSprayEnabled.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      fresh.setAquarellePhotoSprayEnabled(true);
      expect(fresh.aquarellePhotoSprayEnabled.peek()).toBe(true);
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      fresh.setAquarellePhotoSprayEnabled(true);
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      fresh.setAquarellePhotoSprayEnabled(false);
      expect(writes - baseline, 'clearing notifies once').toBe(2);
    } finally {
      unsubscribe();
    }
  });

  it('aquarelleColorMode precedence: reveal > spray > auto', () => {
    expect(aquarelleColorMode()).toBe('normal');
    aquarelleAutoColorEnabled.value = true;
    expect(aquarelleColorMode()).toBe('auto');
    aquarellePhotoSprayEnabled.value = true;
    expect(aquarelleColorMode()).toBe('spray');
    aquarellePhotoRevealEnabled.value = true;
    expect(aquarelleColorMode()).toBe('photo');
  });

  it('entering spray clears reveal and turns Auto-color OFF + persists once when auto was ON', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleAutoColorGridPx(16);
    setAquarelleAutoColorSource('photo');
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    setAquarellePhotoSprayEnabled(true);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarelleColorMode()).toBe('spray');
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    expect(prefsBridge.save).toHaveBeenLastCalledWith({ enabled: false, gridPx: 16, source: 'photo', resamplePx: 0, photoRevealOpacity: null });
  });

  it('entering spray with auto OFF clears reveal and persists nothing', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarellePhotoRevealEnabled(true);
    setAquarellePhotoSprayEnabled(true);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('re-asserting spray ON while already ON still clears reveal/auto (side effects before early return)', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    aquarellePhotoSprayEnabled.value = true;
    aquarellePhotoRevealEnabled.value = true;
    aquarelleAutoColorEnabled.value = true;
    setAquarellePhotoSprayEnabled(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
  });

  it('entering reveal clears spray only and leaves the stored Auto-color state untouched', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    aquarelleAutoColorEnabled.value = true;
    aquarellePhotoSprayEnabled.value = true;
    setAquarellePhotoRevealEnabled(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('setAquarelleAutoColorEnabled(true) clears both reveal and spray; OFF leaves spray untouched', () => {
    aquarellePhotoRevealEnabled.value = true;
    aquarellePhotoSprayEnabled.value = true;
    setAquarelleAutoColorEnabled(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);

    aquarellePhotoSprayEnabled.value = true;
    setAquarelleAutoColorEnabled(false);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
  });

  it('a manual pick clears spray with Auto-color OFF and queues no save', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarellePhotoSprayEnabled(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    deactivateAquarelleAutoColorForManualPick();
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('a manual pick clears spray + auto and persists once when both are ON', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleAutoColorEnabled(true);
    setAquarellePhotoSprayEnabled(true); // clears auto, persists once
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    // Arrange auto ON + spray ON together, then a manual pick clears both.
    aquarelleAutoColorEnabled.value = true;
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    deactivateAquarelleAutoColorForManualPick();
    expect(aquarellePhotoSprayEnabled.peek()).toBe(false);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(2));
  });

  it('persistAquarelleAutoColor keeps exactly the five existing keys (spray never persists)', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarellePhotoSprayEnabled(true);
    persistAquarelleAutoColor();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    const saved = prefsBridge.save.mock.calls[0]![0] as unknown as Record<string, unknown>;
    expect(Object.keys(saved).sort()).toEqual(['enabled', 'gridPx', 'photoRevealOpacity', 'resamplePx', 'source']);
    expect('aquarellePhotoSprayEnabled' in saved).toBe(false);
    expect('photoSpray' in saved).toBe(false);
  });
});

// quick 261230-llr — the Dab brush is an independent, session-only toggle:
// NOT a colour mode; it clears nothing, nothing clears it, never persisted.
describe('aquarelleDabBrushEnabled (quick 261230-llr)', () => {
  it('defaults false and setAquarelleDabBrushEnabled is compare-then-write', async () => {
    vi.resetModules();
    const fresh = await import('./aquarelleAutoColor');
    expect(fresh.aquarelleDabBrushEnabled.peek()).toBe(false);
    let writes = 0;
    const unsubscribe = fresh.aquarelleDabBrushEnabled.subscribe(() => {
      writes += 1;
    });
    // subscribe() runs its effect once on registration — the baseline is the
    // count AFTER subscribing; only a real value change may move it.
    const baseline = writes;
    try {
      fresh.setAquarelleDabBrushEnabled(true);
      expect(fresh.aquarelleDabBrushEnabled.peek()).toBe(true);
      expect(writes - baseline, 'a real change notifies once').toBe(1);
      fresh.setAquarelleDabBrushEnabled(true);
      expect(writes - baseline, 'a same-value write never notifies').toBe(1);
      fresh.setAquarelleDabBrushEnabled(false);
      expect(writes - baseline, 'clearing notifies once').toBe(2);
    } finally {
      unsubscribe();
    }
  });

  it('aquarelleColorMode stays on the four colour modes while the dab toggle is ON (never "dab")', () => {
    setAquarelleDabBrushEnabled(true);
    expect(aquarelleColorMode()).toBe('normal');
    aquarelleAutoColorEnabled.value = true;
    expect(aquarelleColorMode()).toBe('auto');
    aquarellePhotoSprayEnabled.value = true;
    expect(aquarelleColorMode()).toBe('spray');
    aquarellePhotoRevealEnabled.value = true;
    expect(aquarelleColorMode()).toBe('photo');
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
  });

  it('setAquarelleDabBrushEnabled(true) leaves reveal, spray and Auto-color untouched and writes no persisted pref', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleAutoColorGridPx(16);
    setAquarelleAutoColorSource('photo');
    aquarelleAutoColorEnabled.value = true;
    aquarellePhotoRevealEnabled.value = true;
    aquarellePhotoSprayEnabled.value = true;
    setAquarelleDabBrushEnabled(true);
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(true);
    expect(aquarellePhotoRevealEnabled.peek()).toBe(true);
    expect(aquarellePhotoSprayEnabled.peek()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('setAquarelleAutoColorEnabled(true), setAquarellePhotoRevealEnabled(true) and setAquarellePhotoSprayEnabled(true) each leave dab ON', () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleDabBrushEnabled(true);
    setAquarelleAutoColorEnabled(true);
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    expect(aquarelleColorMode()).toBe('auto');

    setAquarellePhotoRevealEnabled(true);
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    expect(aquarelleColorMode()).toBe('photo');

    setAquarellePhotoSprayEnabled(true);
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    expect(aquarelleColorMode()).toBe('spray');
  });

  it('a manual pick leaves dab ON with Auto-color OFF and queues no save', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleDabBrushEnabled(true);
    expect(aquarelleAutoColorEnabled.peek()).toBe(false);
    deactivateAquarelleAutoColorForManualPick();
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    expect(aquarelleColorMode()).toBe('normal');
    await Promise.resolve();
    await Promise.resolve();
    expect(prefsBridge.save).not.toHaveBeenCalled();
  });

  it('persistAquarelleAutoColor keeps exactly the five existing keys while dab is ON (dab never persists)', async () => {
    prefsBridge.save.mockResolvedValue(undefined);
    setAquarelleDabBrushEnabled(true);
    persistAquarelleAutoColor();
    await vi.waitFor(() => expect(prefsBridge.save).toHaveBeenCalledTimes(1));
    const saved = prefsBridge.save.mock.calls[0]![0] as unknown as Record<string, unknown>;
    expect(Object.keys(saved).sort()).toEqual(['enabled', 'gridPx', 'photoRevealOpacity', 'resamplePx', 'source']);
    expect('aquarelleDabBrushEnabled' in saved).toBe(false);
    expect('dab' in saved).toBe(false);
  });
});

// quick 261230-rcz — the ONE colour-mode precedence as a pure boolean fold so
// a render body can subscribe to the three mode signals with narrow .value
// reads and still derive the mode through the one law.
describe('quick 261230-rcz — aquarelleColorModeFrom (the ONE colour-mode precedence)', () => {
  it('the 8-combination table: reveal > spray > auto > normal', () => {
    expect(aquarelleColorModeFrom(false, false, false)).toBe('normal');
    expect(aquarelleColorModeFrom(false, false, true)).toBe('auto');
    expect(aquarelleColorModeFrom(false, true, false)).toBe('spray');
    expect(aquarelleColorModeFrom(false, true, true)).toBe('spray');
    expect(aquarelleColorModeFrom(true, false, false)).toBe('photo');
    expect(aquarelleColorModeFrom(true, false, true)).toBe('photo');
    expect(aquarelleColorModeFrom(true, true, false)).toBe('photo');
    expect(aquarelleColorModeFrom(true, true, true)).toBe('photo');
  });

  it('aquarelleColorMode() delegates to aquarelleColorModeFrom with the peeked signals', () => {
    const fromPeek = () =>
      aquarelleColorModeFrom(
        aquarellePhotoRevealEnabled.peek(),
        aquarellePhotoSprayEnabled.peek(),
        aquarelleAutoColorEnabled.peek(),
      );
    expect(aquarelleColorMode()).toBe('normal');
    expect(aquarelleColorMode()).toBe(fromPeek());
    aquarelleAutoColorEnabled.value = true;
    expect(aquarelleColorMode()).toBe('auto');
    expect(aquarelleColorMode()).toBe(fromPeek());
    aquarellePhotoSprayEnabled.value = true;
    expect(aquarelleColorMode()).toBe('spray');
    expect(aquarelleColorMode()).toBe(fromPeek());
    aquarellePhotoRevealEnabled.value = true;
    expect(aquarelleColorMode()).toBe('photo');
    expect(aquarelleColorMode()).toBe(fromPeek());
  });
});
