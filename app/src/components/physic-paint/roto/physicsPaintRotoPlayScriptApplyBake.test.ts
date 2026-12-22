// ============================================================
//  physicsPaintRotoPlayScriptApplyBake — 261029-bks diagnostics
//  threading through the ONE Apply/Lift bake helper.
//
//  The fluid bake itself is mocked (the package suite owns its law).
//  These rows pin what the APP owes the render-split capture:
//    - `onDiagnostics` is forwarded into the bake options and reaches
//      the caller exactly once, merged with a finite adapterCreateMs;
//    - the emission lives in the helper's finally, so a failed bake
//      still reports;
//    - the callback runs AFTER `bake.dispose()` and `adapter.dispose()`;
//    - `applyAquarelleEventsToKey` passes it through and still
//      publishes the last baked frame;
//    - a throwing consumer never fails the helper (T-bks-02).
//
//  Family: physicsPaintRotoRevealBake.test.ts — normal vitest
//  .test.ts, no new config.
// ============================================================

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SolidTuning } from '@efxlab/efx-watercolor';

interface BakeDiagnosticsRecord {
  path: 'timed' | 'fallback' | 'legacy';
  timelineTicks: number;
  simulatedTicks: number;
  skippedGapTicks: number;
  gapCount: number;
  settleTicks: number;
  bakeMs: number;
  encodeMs: number;
}

interface ApplyDiagnosticsRecord extends BakeDiagnosticsRecord {
  adapterCreateMs: number;
}

const harness = vi.hoisted(() => ({
  /** Ordered lifecycle log: `bake.dispose` / `adapter.dispose` / `diagnostics`. */
  log: [] as string[],
  adapterOptions: [] as Array<Record<string, unknown>>,
  bakeOptions: [] as Array<Record<string, unknown>>,
  /** The event list each `bake.bake()` call actually received. */
  bakedEvents: [] as Array<readonly Record<string, unknown>[]>,
  nextDiagnostics: null as Record<string, unknown> | null,
  bakeResult: null as unknown,
  disposed: { bake: 0, adapter: 0 },
}));

vi.mock('@efxlab/efx-watercolor', () => ({
  DEFAULT_MEDIUM_ID: 'watercolor',
  // quick 261207-hnq: the record module also initialises the Solid Bristle
  // tuning bag from these two package-root exports at import time.
  DEFAULT_SOLID_TUNING: {},
  SOLID_TUNING_BANDS: {},
  // The record module reads these at import time (the fresh-session medium
  // record + the default tip's family); this suite only orchestrates the bake.
  BRUSH_PRESETS: [],
  brushGroupOf: () => 'acrylic',
  mediumById: (id: string) => ({ id, params: {} }),
  createAquarelleEngineAdapter: (options: Record<string, unknown>) => {
    harness.adapterOptions.push(options);
    return {
      dispose: () => {
        harness.disposed.adapter += 1;
        harness.log.push('adapter.dispose');
      },
    };
  },
}));

vi.mock('@efxlab/efx-watercolor/bake', () => ({
  createAquarelleBake: (_adapter: unknown, options: Record<string, unknown>) => {
    harness.bakeOptions.push(options);
    return {
      bake: async (events: readonly Record<string, unknown>[]) => {
        harness.bakedEvents.push([...events]);
        const consumer = options.onDiagnostics as ((record: unknown) => void) | undefined;
        if (harness.nextDiagnostics) consumer?.(harness.nextDiagnostics);
        return harness.bakeResult;
      },
      flush: async () => {},
      beginFlush: () => () => {},
      dispose: () => {
        harness.disposed.bake += 1;
        harness.log.push('bake.dispose');
      },
      interrupt: () => {},
      inFlight: 0,
    };
  },
}));

vi.mock('../engine/AquarelleCanvasLayer', () => ({
  paperPresetForStudioId: () => undefined,
}));

vi.mock('../../../lib/webpFrameCodec', () => ({
  encodeWebpFrame: vi.fn(async () => new Uint8Array([1])),
}));

import { applyAquarelleEventsToKey, bakeAquarelleEventsToFrame } from './physicsPaintRotoPlayScriptController';

const paper = { paperId: 'paper-x', grainStrength: 0.4, grainScale: 1 };
const size = { width: 8, height: 8 };

const bakedFrames = (bytes: readonly number[]) => ({
  ok: true as const,
  frames: [{ eventIndex: 0, strokeIndex: 0, tick: 0, bytes: new Uint8Array(bytes), width: 8, height: 8 }],
});

const timedDiagnostics: BakeDiagnosticsRecord = {
  path: 'timed',
  timelineTicks: 424,
  simulatedTicks: 78,
  skippedGapTicks: 335,
  gapCount: 2,
  settleTicks: 72,
  bakeMs: 12,
  encodeMs: 3,
};

beforeEach(() => {
  harness.log.length = 0;
  harness.adapterOptions.length = 0;
  harness.bakeOptions.length = 0;
  harness.bakedEvents.length = 0;
  harness.nextDiagnostics = null;
  harness.bakeResult = bakedFrames([9]);
  harness.disposed.bake = 0;
  harness.disposed.adapter = 0;
});

describe('261029-bks bakeAquarelleEventsToFrame diagnostics', () => {
  it('forwards onDiagnostics into the bake options and emits once with a finite adapterCreateMs', async () => {
    harness.nextDiagnostics = { ...timedDiagnostics };
    const seen: ApplyDiagnosticsRecord[] = [];

    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onDiagnostics: (record) => seen.push(record),
    });

    expect(baked).not.toBeNull();
    expect(typeof harness.bakeOptions[0]!.onDiagnostics).toBe('function');
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject(timedDiagnostics);
    expect(Number.isFinite(seen[0]!.adapterCreateMs)).toBe(true);
    expect(seen[0]!.adapterCreateMs).toBeGreaterThanOrEqual(0);
  });

  it('still reports adapterCreateMs when the bake fails (the emission lives in the finally)', async () => {
    harness.bakeResult = { ok: false, reason: 'failed' };
    const seen: ApplyDiagnosticsRecord[] = [];

    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onDiagnostics: (record) => seen.push(record),
    });

    expect(baked).toBeNull();
    expect(seen).toHaveLength(1);
    // No bake record was emitted — the honest zeroed fallback, never null.
    expect(seen[0]!.path).toBe('timed');
    expect(seen[0]!.timelineTicks).toBe(0);
    expect(Number.isFinite(seen[0]!.adapterCreateMs)).toBe(true);
  });

  it('disposes bake then adapter BEFORE invoking the diagnostics callback', async () => {
    harness.nextDiagnostics = { ...timedDiagnostics };

    await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onDiagnostics: () => harness.log.push('diagnostics'),
    });

    expect(harness.log).toEqual(['bake.dispose', 'adapter.dispose', 'diagnostics']);
  });

  it('a throwing onDiagnostics consumer never fails the helper', async () => {
    harness.nextDiagnostics = { ...timedDiagnostics };

    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onDiagnostics: () => {
        throw new Error('consumer exploded');
      },
    });

    expect(baked).not.toBeNull();
    expect(Array.from(baked!.bytes)).toEqual([9]);
  });
});

// ---------------------------------------------------------------------------
// HOLD-WET (261123-pee): the wet settle plumbed through the ONE Apply/Lift
// bake helper. A recorded Dry is a timeline ACTION; in wet mode it must never
// reach the adapter's applyStroke (its applyDry would flash-dry the very sheet
// the wet mode exists to keep wet). The bake's own end settle is skipped by
// the `settle: 'wet'` option; the adapter is built with the engine hold.
// ---------------------------------------------------------------------------

const strokeA = { kind: 'stroke', pts: [{ x: 0.3, y: 0.5 }], recordedOrder: 1000, ticks: 3 };
const strokeB = { kind: 'stroke', pts: [{ x: 0.6, y: 0.5 }], recordedOrder: 1200, ticks: 3 };
const recordedDry = { kind: 'dry', tick: 3, recordedOrder: 1100 };

describe('HOLD-WET apply bake settle plumbing (261123-pee)', () => {
  it("settle: 'wet' filters the recorded Dry out of the bake and still bakes one frame", async () => {
    const baked = await bakeAquarelleEventsToFrame({
      events: [strokeA, recordedDry, strokeB] as never,
      size,
      paper,
      settle: 'wet',
    });

    expect(baked).not.toBeNull();
    // The Dry never reaches the bake: no adapter applyStroke can flash-dry.
    expect(harness.bakedEvents).toHaveLength(1);
    expect(harness.bakedEvents[0]!.map((event) => event.kind)).toEqual(['stroke', 'stroke']);
    // The wet option reaches the bake and the adapter hold is armed.
    expect(harness.bakeOptions[0]!.settle).toBe('wet');
    expect(harness.adapterOptions[0]!.holdWet).toBe(true);
  });

  it("settle: 'dry' — and the absent option — keeps the recorded Dry and the dry defaults", async () => {
    for (const settle of ['dry', undefined] as const) {
      harness.bakedEvents.length = 0;
      harness.bakeOptions.length = 0;
      harness.adapterOptions.length = 0;
      const baked = await bakeAquarelleEventsToFrame({
        events: [strokeA, recordedDry, strokeB] as never,
        size,
        paper,
        ...(settle === undefined ? {} : { settle }),
      });

      expect(baked).not.toBeNull();
      expect(harness.bakedEvents[0]!.map((event) => event.kind)).toEqual(['stroke', 'dry', 'stroke']);
      expect(harness.bakeOptions[0]!.settle).toBe('dry');
      expect(harness.adapterOptions[0]!.holdWet).toBe(false);
    }
  });

  it('applyAquarelleEventsToKey forwards the settle through to the bake', async () => {
    const publish = vi.fn(async () => true);

    const ok = await applyAquarelleEventsToKey({
      events: [strokeA, recordedDry, strokeB] as never,
      target: { keyId: 'key-7', appFrame: 12 },
      size,
      paper,
      settle: 'wet',
      publish,
    });

    expect(ok).toBe(true);
    expect(harness.bakeOptions[0]!.settle).toBe('wet');
    expect(harness.bakedEvents[0]!.map((event) => event.kind)).toEqual(['stroke', 'stroke']);
  });
});

describe('261029-bks applyAquarelleEventsToKey diagnostics pass-through', () => {
  it('forwards onDiagnostics to the helper and still publishes the last baked frame', async () => {
    harness.nextDiagnostics = { ...timedDiagnostics };
    const seen: ApplyDiagnosticsRecord[] = [];
    const published: Array<{ keyId: string; appFrame: number; bytes: Uint8Array; width: number; height: number }> = [];
    const publish = vi.fn(async (frame: { keyId: string; appFrame: number; bytes: Uint8Array; width: number; height: number }) => {
      published.push(frame);
      return true;
    });

    const ok = await applyAquarelleEventsToKey({
      events: [],
      target: { keyId: 'key-7', appFrame: 12 },
      size,
      paper,
      onDiagnostics: (record) => seen.push(record),
      publish,
    });

    expect(ok).toBe(true);
    expect(seen).toHaveLength(1);
    expect(Number.isFinite(seen[0]!.adapterCreateMs)).toBe(true);
    expect(publish).toHaveBeenCalledTimes(1);
    expect(published).toHaveLength(1);
    expect(published[0]).toMatchObject({ keyId: 'key-7', appFrame: 12, width: 8, height: 8 });
    expect(Array.from(published[0]!.bytes)).toEqual([9]);
  });
});

// ---------------------------------------------------------------------------
// dup-hidden-marker-divergence (work item a): the failure REASON seam. The
// bake host settles a throwing turn as plain {ok:false} data and the error
// used to die there; the package now attaches `cause` to the failed result,
// and the controller must forward it — or synthesize the no-frames /
// publish-refused reason — so the Apply capsule can name WHY instead of a
// bare "could not paint the aquarelle wash".
// ---------------------------------------------------------------------------

interface ReportedFailure {
  stage: 'bake' | 'publish';
  reason: string;
  cause?: unknown;
}

describe('dup-hidden-marker-divergence — apply failure reason threading', () => {
  it('forwards the baked failure with its cause and returns null', async () => {
    const bakeCause = new Error('aquarelle bake produce failed (output frame 0): boom');
    harness.bakeResult = { ok: false, reason: 'failed', cause: bakeCause };
    const failures: ReportedFailure[] = [];

    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onFailure: (failure) => failures.push(failure),
    });

    expect(baked).toBeNull();
    expect(failures).toEqual([{ stage: 'bake', reason: 'failed', cause: bakeCause }]);
  });

  it('forwards a cancelled bake', async () => {
    harness.bakeResult = { ok: false, reason: 'cancelled' };
    const failures: ReportedFailure[] = [];

    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onFailure: (failure) => failures.push(failure),
    });

    expect(baked).toBeNull();
    expect(failures).toEqual([{ stage: 'bake', reason: 'cancelled' }]);
  });

  it('reports no-frames when the bake succeeds with an empty frame list', async () => {
    harness.bakeResult = { ok: true, frames: [] };
    const failures: ReportedFailure[] = [];

    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onFailure: (failure) => failures.push(failure),
    });

    expect(baked).toBeNull();
    expect(failures).toEqual([{ stage: 'bake', reason: 'no-frames' }]);
  });

  it('reports nothing (and bakes) on success', async () => {
    const failures: ReportedFailure[] = [];

    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      onFailure: (failure) => failures.push(failure),
    });

    expect(baked).not.toBeNull();
    expect(failures).toEqual([]);
  });

  it('applyAquarelleEventsToKey reports the bake failure once and never publishes', async () => {
    const bakeCause = new Error('aquarelle bake produce failed (output frame 0): boom');
    harness.bakeResult = { ok: false, reason: 'failed', cause: bakeCause };
    const failures: ReportedFailure[] = [];
    const publish = vi.fn(async () => true);

    const ok = await applyAquarelleEventsToKey({
      events: [],
      target: { keyId: 'key-7', appFrame: 12 },
      size,
      paper,
      onFailure: (failure) => failures.push(failure),
      publish,
    });

    expect(ok).toBe(false);
    expect(publish).not.toHaveBeenCalled();
    // Exactly one report — the generic publish reason never fires after a bake failure.
    expect(failures).toEqual([{ stage: 'bake', reason: 'failed', cause: bakeCause }]);
  });

  it('applyAquarelleEventsToKey synthesizes publish-refused when only the publish refuses', async () => {
    const failures: ReportedFailure[] = [];
    const publish = vi.fn(async () => false);

    const ok = await applyAquarelleEventsToKey({
      events: [],
      target: { keyId: 'key-7', appFrame: 12 },
      size,
      paper,
      onFailure: (failure) => failures.push(failure),
      publish,
    });

    expect(ok).toBe(false);
    expect(publish).toHaveBeenCalledTimes(1);
    expect(failures).toEqual([{ stage: 'publish', reason: 'publish-refused' }]);
  });
});

// ---------------------------------------------------------------------------
// quick 261213-tpo (L3/L6): the recorded tip offset and the document's
// Render-tab SolidTuning at the ONE Apply/Lift seam. The sampler law itself
// (a stamp-mode stroke bakes ONE impression, offset-N tiles) runs through the
// REAL engine in the package suite + probe — this suite's engine is mocked, so
// these rows pin only what the APP owes the seam: the tuning reaches the
// adapter options untouched (the light/paperSeed law), and a recorded offset
// rides the events into bake.bake untouched.
// ---------------------------------------------------------------------------

const documentTuning: SolidTuning = {
  filmScale: 1.4,
  reliefUnits: 30,
  shadeLift: 0.5,
  cavity: 0.05,
  gloss: 0.06,
  paperDepth: 0.5,
  alongStretch: 150,
  alphaLo: 0.02,
  alphaHi: 0.08,
  tipBlur: 200,
  tipSample: 1200,
  tipMotionBlur: 150,
  pressureSize: 260,
};

const offsetStroke = {
  kind: 'stroke',
  pts: [{ x: 0.3, y: 0.5 }],
  recordedOrder: 1400,
  ticks: 3,
  engine: {
    tool: 'brush',
    color: '#103c65',
    params: { size: 40 },
    brushId: 'bristle-round',
    points: [{ x: 0.3, y: 0.5, p: 1, tx: 0, ty: 0, tw: 0 }],
    tipOffset: 4,
    timestamp: 1,
  },
};

describe('quick 261213-tpo — SolidTuning and tipOffset pass-through', () => {
  it('bakeAquarelleEventsToFrame hands the document tuning to the adapter options untouched', async () => {
    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      solidTuning: documentTuning,
    });

    expect(baked).not.toBeNull();
    // Identity — a plain pass-through, never resolved, defaulted or copied.
    expect(harness.adapterOptions[0]!.solidTuning).toBe(documentTuning);
  });

  it('an absent tuning resolves to undefined at the adapter options (no default manufactured here)', async () => {
    await bakeAquarelleEventsToFrame({ events: [], size, paper });

    expect(harness.adapterOptions[0]!.solidTuning).toBeUndefined();
  });

  it('applyAquarelleEventsToKey forwards the tuning through to the adapter options', async () => {
    const publish = vi.fn(async () => true);

    const ok = await applyAquarelleEventsToKey({
      events: [],
      target: { keyId: 'key-7', appFrame: 12 },
      size,
      paper,
      solidTuning: documentTuning,
      publish,
    });

    expect(ok).toBe(true);
    expect(harness.adapterOptions[0]!.solidTuning).toBe(documentTuning);
  });

  it('a recorded tipOffset rides the events into bake.bake untouched', async () => {
    const baked = await bakeAquarelleEventsToFrame({ events: [offsetStroke] as never, size, paper });

    expect(baked).not.toBeNull();
    expect(harness.bakedEvents[0]![0]).toBe(offsetStroke);
    expect((harness.bakedEvents[0]![0] as { engine: { tipOffset?: number } }).engine.tipOffset).toBe(4);
  });
});

// ---------------------------------------------------------------------------
// 261222-fhh UAT: the fond-alignment predicate rides the same pass-through
// seam as light / paperSeed / solidTuning — the bake must export the
// compensated transmittance the live sheet displays over the aligned fond.
// ---------------------------------------------------------------------------
describe('261222-fhh UAT — paperFondAligned pass-through', () => {
  it('bakeAquarelleEventsToFrame hands the alignment to the adapter options', async () => {
    const baked = await bakeAquarelleEventsToFrame({
      events: [],
      size,
      paper,
      paperFondAligned: true,
    });

    expect(baked).not.toBeNull();
    expect(harness.adapterOptions[0]!.paperFondAligned).toBe(true);
  });

  it('an absent alignment resolves to false at the adapter options', async () => {
    await bakeAquarelleEventsToFrame({ events: [], size, paper });

    expect(harness.adapterOptions[0]!.paperFondAligned).toBe(false);
  });

  it('applyAquarelleEventsToKey forwards the alignment through to the adapter options', async () => {
    const publish = vi.fn(async () => true);

    const ok = await applyAquarelleEventsToKey({
      events: [],
      target: { keyId: 'key-7', appFrame: 12 },
      size,
      paper,
      paperFondAligned: true,
      publish,
    });

    expect(ok).toBe(true);
    expect(harness.adapterOptions[0]!.paperFondAligned).toBe(true);
  });
});
