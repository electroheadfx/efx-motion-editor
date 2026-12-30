import { afterEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@preact/signals';
import type { StudioStroke } from '@efxlab/efx-paint-host/animation';
import type {
  AquarelleAnchor,
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarellePhotoTips,
  AquarelleStroke,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import {
  ROTO_DUPLICATE_SCRIPT_APPLY_FAILED,
  ROTO_DUPLICATE_SCRIPT_NAVIGATION_ABORTED,
  ROTO_DUPLICATE_SCRIPT_RECORD_FAILED,
  ROTO_DUPLICATE_SCRIPT_SUPERSEDED,
  ROTO_DUPLICATE_SCRIPT_TIMEOUT,
  aquarelleStrokeFromScriptEvent,
  copyAquarelleScriptToFrame,
  resolveRotoDuplicateScriptDecision,
  runRotoDuplicateWithScript,
  waitForRotoDuplicateSourceFrame,
  type RotoDuplicateScriptDestinationKind,
  type RotoDuplicateWithScriptPorts,
} from './physicsPaintRotoDuplicateScript';

/**
 * Quick 261023-cxc: only an EMPTY destination cell inside capacity may take the
 * script path. Everything else routes back to the 261023-bxm raster clone.
 * 261027-klx: watercolor is the only engine — the recorded wash timeline is
 * the only script input.
 */
describe('resolveRotoDuplicateScriptDecision', () => {
  const base = {
    source: { keyId: 'key-a', appFrame: 3 },
    expectedKeyId: 'key-a',
    expectedAppFrame: 3,
    destinationKind: 'empty' as RotoDuplicateScriptDestinationKind,
    capacity: 12,
    aquarelleStrokeEventCount: 2,
  };

  it('falls back source-changed when no source resolves', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, source: null })).toEqual({ kind: 'fallback', reason: 'source-changed' });
  });

  it('falls back source-changed when the key identity moved', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, source: { keyId: 'key-b', appFrame: 3 } })).toEqual({ kind: 'fallback', reason: 'source-changed' });
  });

  it('falls back source-changed when the playhead moved', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, source: { keyId: 'key-a', appFrame: 4 } })).toEqual({ kind: 'fallback', reason: 'source-changed' });
  });

  it('falls back destination-occupied for a real destination cell', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, destinationKind: 'real' })).toEqual({ kind: 'fallback', reason: 'destination-occupied' });
  });

  it('falls back destination-occupied for a generated destination cell', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, destinationKind: 'generated' })).toEqual({ kind: 'fallback', reason: 'destination-occupied' });
  });

  it('falls back destination-out-of-capacity when source+1 is past capacity', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, source: { keyId: 'key-a', appFrame: 11 }, expectedAppFrame: 11, capacity: 12 }))
      .toEqual({ kind: 'fallback', reason: 'destination-out-of-capacity' });
  });

  it('falls back destination-out-of-capacity when the destination resolves absent', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, destinationKind: 'out-of-capacity' }))
      .toEqual({ kind: 'fallback', reason: 'destination-out-of-capacity' });
  });

  it('falls back no-script when the source frame records no stroke events', () => {
    expect(resolveRotoDuplicateScriptDecision({ ...base, aquarelleStrokeEventCount: 0 }))
      .toEqual({ kind: 'fallback', reason: 'no-script' });
  });

  it('decides the script path for the next frame when the source frame records strokes', () => {
    expect(resolveRotoDuplicateScriptDecision(base))
      .toEqual({ kind: 'script', destinationFrame: 4 });
  });
});

/**
 * The bounded destination wait: ready at the target, ready on arrival,
 * superseded on any third frame, timeout at the bound. Never an ad-hoc sleep.
 */
describe('waitForRotoDuplicateSourceFrame', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves ready immediately when the signal already reports the target', async () => {
    const source = signal({ appFrame: 4 });
    await expect(waitForRotoDuplicateSourceFrame(source, { originFrame: 3, targetFrame: 4, timeoutMs: 50 })).resolves.toBe('ready');
  });

  it('resolves ready when the signal later reaches the target', async () => {
    const source = signal({ appFrame: 3 });
    const waiting = waitForRotoDuplicateSourceFrame(source, { originFrame: 3, targetFrame: 4, timeoutMs: 50 });
    source.value = { appFrame: 4 };
    await expect(waiting).resolves.toBe('ready');
  });

  it('resolves superseded when the signal reports a third frame', async () => {
    const source = signal({ appFrame: 3 });
    const waiting = waitForRotoDuplicateSourceFrame(source, { originFrame: 3, targetFrame: 4, timeoutMs: 50 });
    source.value = { appFrame: 9 };
    await expect(waiting).resolves.toBe('superseded');
  });

  it('resolves superseded immediately when the signal starts on a third frame', async () => {
    const source = signal({ appFrame: 9 });
    await expect(waitForRotoDuplicateSourceFrame(source, { originFrame: 3, targetFrame: 4, timeoutMs: 50 })).resolves.toBe('superseded');
  });

  it('resolves timeout when neither frame arrives inside the bound', async () => {
    vi.useFakeTimers();
    const source = signal({ appFrame: 3 });
    const waiting = waitForRotoDuplicateSourceFrame(source, { originFrame: 3, targetFrame: 4, timeoutMs: 2000 });
    await vi.advanceTimersByTimeAsync(1999);
    await vi.advanceTimersByTimeAsync(1);
    await expect(waiting).resolves.toBe('timeout');
  });

  it('stops observing after a timeout — a later frame cannot resolve twice', async () => {
    vi.useFakeTimers();
    const source = signal({ appFrame: 3 });
    const waiting = waitForRotoDuplicateSourceFrame(source, { originFrame: 3, targetFrame: 4, timeoutMs: 10 });
    await vi.advanceTimersByTimeAsync(10);
    await expect(waiting).resolves.toBe('timeout');
    expect(() => { source.value = { appFrame: 4 }; }).not.toThrow();
  });
});

interface OrchestratorHarness {
  ports: RotoDuplicateWithScriptPorts;
  calls: string[];
  setSource: (next: { keyId: string; appFrame: number } | null) => void;
}

function orchestratorHarness(overrides: Partial<RotoDuplicateWithScriptPorts> = {}): OrchestratorHarness {
  const calls: string[] = [];
  let source: { keyId: string; appFrame: number } | null = { keyId: 'key-a', appFrame: 3 };
  const events = [aquarelleEvent(1), dryEvent(2), aquarelleEvent(3)];
  const ports: RotoDuplicateWithScriptPorts = {
    getSource: vi.fn(() => source),
    getDestination: vi.fn(() => 'empty' as RotoDuplicateScriptDestinationKind),
    getCapacity: vi.fn(() => 12),
    getAquarelleStrokeEventCount: vi.fn(() => 2),
    getAquarelleEvents: vi.fn(() => { calls.push('capture'); return events; }),
    navigateTo: vi.fn(async (frame: number) => {
      calls.push('navigate');
      source = { keyId: 'key-destination', appFrame: frame };
      return true;
    }),
    waitForSourceFrame: vi.fn(async () => { calls.push('wait'); return 'ready' as const; }),
    applyAquarelleEvents: vi.fn(async () => { calls.push('apply-events'); return true; }),
    recordAquarelleScriptCopy: vi.fn(async () => { calls.push('record'); return true; }),
    ...overrides,
  };
  return { ports, calls, setSource: (next) => { source = next; } };
}

const RUN_INPUT = { sourceKeyId: 'key-a', sourceAppFrame: 3 };

describe('runRotoDuplicateWithScript', () => {
  it('captures the timeline, navigates, waits, applies exactly once, then records the copy', async () => {
    const harness = orchestratorHarness();
    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'handled' });
    expect(harness.calls).toEqual(['capture', 'navigate', 'wait', 'apply-events', 'record']);
    expect(harness.ports.navigateTo).toHaveBeenCalledWith(4);
    expect(harness.ports.waitForSourceFrame).toHaveBeenCalledWith(4);
  });

  it('falls back without navigating when the destination is occupied', async () => {
    const harness = orchestratorHarness({ getDestination: () => 'real' });
    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'fallback', reason: 'destination-occupied' });
    expect(harness.ports.getAquarelleEvents).not.toHaveBeenCalled();
    expect(harness.ports.navigateTo).not.toHaveBeenCalled();
    expect(harness.ports.applyAquarelleEvents).not.toHaveBeenCalled();
  });

  it('falls back without navigating when the source records no stroke events', async () => {
    const harness = orchestratorHarness({ getAquarelleStrokeEventCount: () => 0 });
    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'fallback', reason: 'no-script' });
    expect(harness.ports.navigateTo).not.toHaveBeenCalled();
    expect(harness.ports.applyAquarelleEvents).not.toHaveBeenCalled();
  });

  it('falls back when navigation fails and the source never moved', async () => {
    const harness = orchestratorHarness({ navigateTo: async () => false });
    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'fallback', reason: 'navigation-failed' });
    expect(harness.ports.waitForSourceFrame).not.toHaveBeenCalled();
    expect(harness.ports.applyAquarelleEvents).not.toHaveBeenCalled();
  });

  it('aborts with the navigation message when navigation fails after the source moved', async () => {
    const harness = orchestratorHarness({
      navigateTo: async () => {
        harness.setSource({ keyId: 'key-elsewhere', appFrame: 8 });
        return false;
      },
    });
    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_NAVIGATION_ABORTED });
    expect(harness.ports.applyAquarelleEvents).not.toHaveBeenCalled();
  });

  it('aborts without applying when the destination wait is superseded', async () => {
    const harness = orchestratorHarness({ waitForSourceFrame: async () => 'superseded' });
    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_SUPERSEDED });
    expect(harness.ports.applyAquarelleEvents).not.toHaveBeenCalled();
  });

  it('aborts without applying when the destination wait times out', async () => {
    const harness = orchestratorHarness({ waitForSourceFrame: async () => 'timeout' });
    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_TIMEOUT });
    expect(harness.ports.applyAquarelleEvents).not.toHaveBeenCalled();
  });

  it('rejects to the caller when a port throws', async () => {
    const harness = orchestratorHarness({
      navigateTo: async () => { throw new Error('bridge offline'); },
    });
    await expect(runRotoDuplicateWithScript(RUN_INPUT, harness.ports)).rejects.toThrow('bridge offline');
  });
});

// Quick 261023-cxc Task 2: the watercolor branch. A recorded script event is
// projected back onto the engine-2 runtime stroke shape, then copied onto the
// destination frame with fresh mutation ids. Dry events are timeline markers,
// never paint — they stay in the apply list but are skipped by the copy.
function aquarelleToolOverrides(): {
  tip: number;
  aspect: number;
  rotation: number;
  sizeCurve: number;
  scatter: number;
  capacity: number;
  grain: number;
  wetRound: number;
} {
  return { tip: 1.1, aspect: 1, rotation: 0, sizeCurve: 1, scatter: 0.9, capacity: 1, grain: 1, wetRound: 1 };
}

function aquarelleEvent(
  recordedOrder: number,
  overrides: {
    playFrame?: number;
    cuisson?: number;
    engineDiffusionFrames?: number;
    anchors?: readonly AquarelleAnchor[];
    textureId?: string;
    tipOffset?: number;
    solidPressureSize?: number;
    smoothRelief?: true;
    photoFluid?: true;
    photoTips?: AquarellePhotoTips;
    tipColors?: readonly string[];
  } = {},
): StudioStroke<AquarelleStrokePayload> {
  const playFrame = overrides.playFrame ?? 3;
  return {
    pts: [
      { x: 0.1, y: 0.2, p: 0.3, tx: 0.4, ty: 0.5, tw: 0.6, tick: 0 },
      { x: 0.2, y: 0.3, p: 0.4, tx: 0.5, ty: 0.6, tw: 0.7, tick: 1 },
    ],
    ticks: 1,
    cuisson: overrides.cuisson ?? 0,
    motion: null,
    brushId: 'tip-round',
    toolOverrides: aquarelleToolOverrides(),
    traceSeed: 4242,
    recordedOrder,
    playFrame,
    color: '#abcdef',
    engine: {
      tool: 'brush',
      color: '#abcdef',
      params: { size: 30, load: 70, water: 40, dry: 20, edge: 60 },
      brushId: 'tip-round',
      toolOverrides: aquarelleToolOverrides(),
      mutationId: recordedOrder,
      diffusionFrames: overrides.engineDiffusionFrames ?? overrides.cuisson ?? 0,
      timestamp: recordedOrder,
      playFrame,
      // 61-24: a conditional spread keeps every pre-vector fixture key-for-key
      // identical — only the vector fixtures gain the anchor term.
      ...(overrides.anchors !== undefined ? { anchors: overrides.anchors } : {}),
      // quick-261115-oh9: the same conditional-spread law for the texture.
      ...(overrides.textureId !== undefined ? { textureId: overrides.textureId } : {}),
      // quick 261128-pfd: relief-smoothing marker, conditional like the rest.
      ...(overrides.smoothRelief === undefined ? {} : { smoothRelief: overrides.smoothRelief }),
      // 2026-12-28 UAT round 4: fluid-reveal marker, conditional like the rest.
      ...(overrides.photoFluid === undefined ? {} : { photoFluid: overrides.photoFluid }),
      // quick 261213-tpo: the tip offset, conditional like the rest.
      ...(overrides.tipOffset === undefined ? {} : { tipOffset: overrides.tipOffset }),
      // pressure-size-rerender: the per-stroke Solid pressure size, conditional like the rest.
      ...(overrides.solidPressureSize === undefined
        ? {}
        : { solidPressureSize: overrides.solidPressureSize }),
      // quick 261230-mz4: the Photo tips pair, conditional like the rest.
      ...(overrides.photoTips !== undefined ? { photoTips: overrides.photoTips } : {}),
      ...(overrides.tipColors !== undefined ? { tipColors: overrides.tipColors } : {}),
    },
  };
}

function dryEvent(recordedOrder: number): AquarelleDryEvent {
  return { kind: 'dry', tick: 5, recordedOrder };
}

describe('aquarelleStrokeFromScriptEvent', () => {
  it('projects the engine payload and raw points onto the destination frame', () => {
    const projected = aquarelleStrokeFromScriptEvent(aquarelleEvent(41), 9);

    expect(projected).toEqual({
      tool: 'brush',
      color: '#abcdef',
      params: { size: 30, load: 70, water: 40, dry: 20, edge: 60 },
      brushId: 'tip-round',
      points: [
        { x: 0.1, y: 0.2, p: 0.3, tx: 0.4, ty: 0.5, tw: 0.6 },
        { x: 0.2, y: 0.3, p: 0.4, tx: 0.5, ty: 0.6, tw: 0.7 },
      ],
      // quick 261116-rp: the copy keeps the source's real raw-trace ticks.
      pointTicks: [0, 1],
      toolOverrides: aquarelleToolOverrides(),
      diffusionFrames: 0,
      timestamp: 41,
      playFrame: 9,
    });
    expect(projected.points.some((point) => 'tick' in point)).toBe(false);
  });

  it('never carries the source mutation id', () => {
    const projected = aquarelleStrokeFromScriptEvent(aquarelleEvent(41), 9);
    expect('mutationId' in projected).toBe(false);
  });

  it('takes diffusionFrames from the positive cuisson', () => {
    const projected = aquarelleStrokeFromScriptEvent(
      aquarelleEvent(42, { cuisson: 12, engineDiffusionFrames: 7 }),
      9,
    );
    expect(projected.diffusionFrames).toBe(12);
  });

  it('copies a present tipOffset and keeps an absent one absent (quick 261213-tpo)', () => {
    // The whole 0..16 domain copies verbatim; 0 is the stamp mode and must
    // never be falsy-dropped.
    for (const tipOffset of [0, 2, 4, 16]) {
      const projected = aquarelleStrokeFromScriptEvent(
        aquarelleEvent(43, { tipOffset }),
        9,
      );
      expect(projected.tipOffset, `offset ${tipOffset}`).toBe(tipOffset);
    }

    const absent = aquarelleStrokeFromScriptEvent(aquarelleEvent(44), 9);
    expect('tipOffset' in absent).toBe(false);
  });

  it('copies a present solidPressureSize and keeps an absent one absent (pressure-size-rerender)', () => {
    // The whole 0..500 domain copies verbatim; 0 is a recorded value and must
    // never be falsy-dropped.
    for (const solidPressureSize of [0, 50, 200, 500]) {
      const projected = aquarelleStrokeFromScriptEvent(
        aquarelleEvent(45, { solidPressureSize }),
        9,
      );
      expect(projected.solidPressureSize, `size ${solidPressureSize}`).toBe(solidPressureSize);
    }

    const absent = aquarelleStrokeFromScriptEvent(aquarelleEvent(46), 9);
    expect('solidPressureSize' in absent).toBe(false);
  });

  it('copies a present photoTips + tipColors pair as fresh copies and keeps an absent pair absent (quick 261230-mz4)', () => {
    const bag: AquarellePhotoTips = {
      count: 7,
      spread: 0.25,
      sizeJitter: 0.6,
      rotationJitter: 0.3,
      opacityJitter: 0.8,
    };
    const colors = ['#123456', '#234567', '#345678', '#456789', '#56789a', '#6789ab', '#789abc'];
    const projected = aquarelleStrokeFromScriptEvent(
      aquarelleEvent(47, { photoTips: bag, tipColors: colors }),
      9,
    );
    expect(projected.photoTips).toEqual(bag);
    expect(projected.photoTips).not.toBe(bag);
    expect(projected.tipColors).toEqual(colors);
    expect(projected.tipColors).not.toBe(colors);

    // The plain helper keeps both keys off.
    const plain = aquarelleStrokeFromScriptEvent(aquarelleEvent(48), 9);
    expect('photoTips' in plain).toBe(false);
    expect('tipColors' in plain).toBe(false);

    // The all-or-nothing pair law: a half pair projects neither key.
    const halfBag = aquarelleStrokeFromScriptEvent(aquarelleEvent(49, { photoTips: bag }), 9);
    expect('photoTips' in halfBag).toBe(false);
    expect('tipColors' in halfBag).toBe(false);
    const halfColors = aquarelleStrokeFromScriptEvent(aquarelleEvent(50, { tipColors: colors }), 9);
    expect('photoTips' in halfColors).toBe(false);
    expect('tipColors' in halfColors).toBe(false);
    const emptyColors = aquarelleStrokeFromScriptEvent(
      aquarelleEvent(51, { photoTips: bag, tipColors: [] }),
      9,
    );
    expect('photoTips' in emptyColors).toBe(false);
    expect('tipColors' in emptyColors).toBe(false);
  });
});

describe('copyAquarelleScriptToFrame', () => {
  it('skips Dry, allocates once per stroke in recording order, and records fresh ids', () => {
    const events = [aquarelleEvent(1), dryEvent(2), aquarelleEvent(3)];
    const allocationOrder: number[] = [];
    const recorded: Array<{ id: number; stroke: AquarelleStroke }> = [];
    let nextId = 100;

    const count = copyAquarelleScriptToFrame({
      events,
      destinationFrame: 9,
      allocateMutationId: (stroke) => {
        allocationOrder.push(stroke.timestamp);
        nextId += 1;
        return nextId;
      },
      record: (id, stroke) => {
        recorded.push({ id, stroke });
      },
    });

    expect(count).toBe(2);
    expect(allocationOrder).toEqual([1, 3]);
    expect(recorded.map((entry) => entry.id)).toEqual([101, 102]);
    expect(recorded.map((entry) => entry.stroke.mutationId)).toEqual([101, 102]);
    expect(recorded.map((entry) => entry.stroke.playFrame)).toEqual([9, 9]);
    expect(recorded.map((entry) => entry.stroke.timestamp)).toEqual([1, 3]);
  });

  it('leaves the source events untouched and in order', () => {
    const first = aquarelleEvent(1);
    const dry = dryEvent(2);
    const second = aquarelleEvent(3);
    const events = [first, dry, second];
    const before = events.map((event) => JSON.stringify(event));

    const count = copyAquarelleScriptToFrame({
      events,
      destinationFrame: 9,
      allocateMutationId: () => 500,
      record: () => undefined,
    });

    expect(count).toBe(2);
    expect(events[0]).toBe(first);
    expect(events[1]).toBe(dry);
    expect(events[2]).toBe(second);
    expect(events.map((event) => JSON.stringify(event))).toEqual(before);
    expect(first.playFrame).toBe(3);
    expect(first.engine.mutationId).toBe(1);
  });

  it('returns zero without allocating or recording when only Dry events exist', () => {
    const allocateMutationId = vi.fn(() => 1);
    const record = vi.fn();

    const count = copyAquarelleScriptToFrame({
      events: [dryEvent(1)],
      destinationFrame: 9,
      allocateMutationId,
      record,
    });

    expect(count).toBe(0);
    expect(allocateMutationId).not.toHaveBeenCalled();
    expect(record).not.toHaveBeenCalled();
  });
});

// 61-24 (G-15): a copied key must stay a re-editable VECTOR stroke, so the
// projection carries the vector path and its render mode. The carry is
// conditional — an absent field stays absent, so a hand-painted source key's
// copy keeps today's exact key set (D-01/D-12).
describe('61-24 G-15 — the script projection carries the vector path', () => {
  const VECTOR_PATH: readonly AquarelleAnchor[] = [
    { x: 0.1, y: 0.2, kind: 'bezier', in: { x: 0.05, y: 0.15 }, out: { x: 0.15, y: 0.25 }, width: 1.8 },
    { x: 0.6, y: 0.7, kind: 'auto' },
  ];

  it('projects a vector event with its anchors', () => {
    const projected = aquarelleStrokeFromScriptEvent(
      aquarelleEvent(41, { anchors: VECTOR_PATH }),
      9,
    );

    expect(projected.anchors).toEqual(VECTOR_PATH);
  });

  it('adds no vector key to a hand-painted event', () => {
    const projected = aquarelleStrokeFromScriptEvent(aquarelleEvent(41), 9);

    expect('anchors' in projected).toBe(false);
    expect('renderMode' in projected).toBe(false);
  });

  it('records the copy with its anchors intact under a fresh id without mutating the source', () => {
    const source = aquarelleEvent(41, { anchors: VECTOR_PATH });
    const before = JSON.stringify(source);
    const recorded: Array<{ id: number; stroke: AquarelleStroke }> = [];

    const count = copyAquarelleScriptToFrame({
      events: [source],
      destinationFrame: 9,
      allocateMutationId: () => 777,
      record: (id, stroke) => { recorded.push({ id, stroke }); },
    });

    expect(count).toBe(1);
    expect(recorded[0].id).toBe(777);
    expect(recorded[0].stroke.mutationId).toBe(777);
    expect(recorded[0].stroke.anchors).toEqual(VECTOR_PATH);
    expect(recorded[0].stroke).not.toBe(source);
    expect(JSON.stringify(source)).toBe(before);
    expect(source.playFrame).toBe(3);
  });
});

// quick-261115-oh9: the texture is part of the recorded stroke, so a copied
// key keeps it. The carry is conditional — an absent texture stays absent.
describe('quick-261115-oh9 — the script projection carries the texture', () => {
  it('preserves engine.textureId on a copied stroke', () => {
    const projected = aquarelleStrokeFromScriptEvent(
      aquarelleEvent(41, { textureId: 'wc/custom-duplicate-texture' }),
      9,
    );

    expect(projected.textureId).toBe('wc/custom-duplicate-texture');
  });

  it('gains no texture key when the source had none', () => {
    const projected = aquarelleStrokeFromScriptEvent(aquarelleEvent(41), 9);

    expect('textureId' in projected).toBe(false);
  });

  it('records the copy with its texture intact without mutating the source', () => {
    const source = aquarelleEvent(41, { textureId: 'wc/custom-duplicate-texture' });
    const before = JSON.stringify(source);
    const recorded: Array<{ id: number; stroke: AquarelleStroke }> = [];

    copyAquarelleScriptToFrame({
      events: [source],
      destinationFrame: 9,
      allocateMutationId: () => 777,
      record: (id, stroke) => { recorded.push({ id, stroke }); },
    });

    expect(recorded[0]!.stroke.textureId).toBe('wc/custom-duplicate-texture');
    expect(JSON.stringify(source)).toBe(before);
  });
});

// quick 261128-pfd: a copied Cmd-held smoothing stroke must stay a smoothing
// stroke — a Roto script copy that dropped the marker would replay it as a
// pigment stroke under the brush.
describe('quick 261128-pfd — the script projection carries the smoothRelief marker', () => {
  it('preserves engine.smoothRelief on a copied stroke', () => {
    const projected = aquarelleStrokeFromScriptEvent(
      aquarelleEvent(41, { smoothRelief: true }),
      9,
    );

    expect(projected.smoothRelief).toBe(true);
  });

  it('gains no marker when the source had none', () => {
    const projected = aquarelleStrokeFromScriptEvent(aquarelleEvent(41), 9);

    expect('smoothRelief' in projected).toBe(false);
  });

  it('records the copy with its marker intact without mutating the source', () => {
    const source = aquarelleEvent(41, { smoothRelief: true });
    const before = JSON.stringify(source);
    const recorded: Array<{ id: number; stroke: AquarelleStroke }> = [];

    copyAquarelleScriptToFrame({
      events: [source],
      destinationFrame: 9,
      allocateMutationId: () => 777,
      record: (id, stroke) => { recorded.push({ id, stroke }); },
    });

    expect(recorded[0]!.stroke.smoothRelief).toBe(true);
    expect(JSON.stringify(source)).toBe(before);
  });
});

// 2026-12-28 UAT round 4: a copied Cmd-held watercolor fluid-reveal stroke
// must stay a fluid reveal — a Roto script copy that dropped the marker would
// replay it as the flat reveal.
describe('2026-12-28 UAT round 4 — the script projection carries the photoFluid marker', () => {
  it('preserves engine.photoFluid on a copied stroke', () => {
    const projected = aquarelleStrokeFromScriptEvent(
      aquarelleEvent(41, { photoFluid: true }),
      9,
    );

    expect(projected.photoFluid).toBe(true);
  });

  it('gains no marker when the source had none', () => {
    const projected = aquarelleStrokeFromScriptEvent(aquarelleEvent(41), 9);

    expect('photoFluid' in projected).toBe(false);
  });

  it('records the copy with its marker intact without mutating the source', () => {
    const source = aquarelleEvent(41, { photoFluid: true });
    const before = JSON.stringify(source);
    const recorded: Array<{ id: number; stroke: AquarelleStroke }> = [];

    copyAquarelleScriptToFrame({
      events: [source],
      destinationFrame: 9,
      allocateMutationId: () => 777,
      record: (id, stroke) => { recorded.push({ id, stroke }); },
    });

    expect(recorded[0]!.stroke.photoFluid).toBe(true);
    expect(JSON.stringify(source)).toBe(before);
  });
});

describe('runRotoDuplicateWithScript timeline replay', () => {
  it('applies the whole timeline once, then records the copy on the destination frame', async () => {
    const events = [aquarelleEvent(1), dryEvent(2), aquarelleEvent(3)];
    const order: string[] = [];
    const received: Array<readonly AquarellePayloadEvent[]> = [];
    const harness = orchestratorHarness({
      getAquarelleEvents: vi.fn(() => { order.push('capture'); return events; }),
      navigateTo: vi.fn(async (frame: number) => { order.push(`navigate:${frame}`); return true; }),
      waitForSourceFrame: vi.fn(async (frame: number) => { order.push(`wait:${frame}`); return 'ready' as const; }),
      applyAquarelleEvents: vi.fn(async (receivedEvents: readonly AquarellePayloadEvent[]) => {
        order.push('apply-events');
        received.push(receivedEvents);
        return true;
      }),
      recordAquarelleScriptCopy: vi.fn(async (sourceFrame: number, destinationFrame: number) => {
        order.push(`record:${sourceFrame}->${destinationFrame}`);
        return true;
      }),
    });

    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'handled' });
    expect(order).toEqual(['capture', 'navigate:4', 'wait:4', 'apply-events', 'record:3->4']);
    expect(received).toHaveLength(1);
    expect(received[0]).toBe(events);
  });

  it('aborts without recording when the apply fails', async () => {
    const harness = orchestratorHarness({
      applyAquarelleEvents: vi.fn(async () => false),
    });

    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_APPLY_FAILED });
    expect(harness.ports.recordAquarelleScriptCopy).not.toHaveBeenCalled();
  });

  it('aborts with the record message when the copy fails after a successful apply', async () => {
    const harness = orchestratorHarness({
      applyAquarelleEvents: vi.fn(async () => true),
      recordAquarelleScriptCopy: vi.fn(async () => false),
    });

    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'aborted', message: ROTO_DUPLICATE_SCRIPT_RECORD_FAILED });
    expect(harness.ports.recordAquarelleScriptCopy).toHaveBeenCalledTimes(1);
    expect(harness.ports.recordAquarelleScriptCopy).toHaveBeenCalledWith(3, 4);
  });

  it('falls back no-script on a frame with only Dry events', async () => {
    const harness = orchestratorHarness({
      getAquarelleStrokeEventCount: () => 0,
      getAquarelleEvents: vi.fn(() => [dryEvent(1)]),
    });

    const outcome = await runRotoDuplicateWithScript(RUN_INPUT, harness.ports);

    expect(outcome).toEqual({ outcome: 'fallback', reason: 'no-script' });
    expect(harness.ports.navigateTo).not.toHaveBeenCalled();
    expect(harness.ports.applyAquarelleEvents).not.toHaveBeenCalled();
    expect(harness.ports.recordAquarelleScriptCopy).not.toHaveBeenCalled();
  });
});
