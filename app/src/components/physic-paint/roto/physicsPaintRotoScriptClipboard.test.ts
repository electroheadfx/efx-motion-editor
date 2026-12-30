import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CompletedPaintMutation, PaintStroke } from '../types/paintCore';
import { RotoScriptClipboardReplacementOutcome, createRotoScriptClipboardController, normalizeLogicalBrushes, type RecordedStrokeGroup, type RotoPaintScript, type RotoScriptActionAvailability, type RotoScriptClipboardControllerPorts, type RotoScriptPersistenceCapture, type RotoScriptPhysicalTarget, type RotoScriptSourceSnapshot } from './physicsPaintRotoScriptClipboard';
import { createDryEvent, isAquarelleDryEvent, isAquarellePhotoEvent, toStudioStroke as aquarelleToStudioStroke, type AquarellePayloadEvent, type AquarellePhotoTips, type AquarelleStroke, type AquarelleStrokePayload } from '@efxlab/efx-watercolor/payload';
import type { StudioStroke } from '@efxlab/efx-paint-host/animation';
import { deleteAquarelleStrokeFromScript, emitAquarelleDry, purgeAquarelleFrameScript, purgeAllAquarelleKeyScripts, recordAquarelleStroke, resetAquarelleRecordState, restoreAquarelleRecordTimeline, sendAquarelleStrokeBackwardInScript } from '../view/aquarelleRecordState';
import { withAquarelleReplayGrid } from './aquarelleReplayGrid';
import { filterScriptRows } from './physicsPaintRotoScriptScope';
import { createRotoScriptLibraryController } from './physicsPaintRotoScriptLibrary';
import { serializeAquarelleRotoScript } from './physicsPaintRotoScriptSchema';
import type { PhysicPaintLaunchContext, PhysicPaintScriptLibraryRequest, PhysicPaintScriptLibraryResult } from '../../../types/physicPaint';
import { createPhysicsPaintEngineActions } from '../engine/usePhysicsPaintEngineActions';
import { makeInitialPhysicsPaintStudioSettings, type PhysicsPaintStudioSettings } from '../engine/physicsPaintStudioSettings';
import { createPhysicsPaintSessionController, type PhysicsPaintSessionControllerInput } from '../hooks/usePhysicsPaintSessionController';
import { createEfxPaintDocument } from '../../../efx-paint/document/efxPaintDocument';
import { registerDocument, reset as resetEfxPaintStore } from '../../../stores/efxPaintStore';

vi.mock('@tauri-apps/plugin-fs', () => ({}));

function stroke(mutationId: number, x = 10): PaintStroke {
  return {
    mutationId,
    tool: 'paint',
    points: [{ x, y: 20, p: 0.5, tx: 0, ty: 0, tw: 0, spd: 0 }],
    color: '#123456',
    params: { size: 12, opacity: 100, pressure: 100, waterAmount: 50, dryAmount: 50, edgeDetail: 50, pickup: 50, eraseStrength: 50, antiAlias: 1 },
    timestamp: mutationId,
  };
}

function completion(mutationId: number): CompletedPaintMutation {
  return { kind: 'paint', isEmpty: false, mutationId };
}

async function flushMicrotasks(turns = 3): Promise<void> {
  for (let index = 0; index < turns; index += 1) await Promise.resolve();
}

// CR-02: the record timeline is the frame-capture truth, and the registry is
// module-global — every test starts from a clean frame truth.
afterEach(() => { resetAquarelleRecordState(); });

/**
 * CR-02 harness mirror: pair an accepted engine stroke with its record entry on
 * the CURRENT frame, exactly like the Studio's stroke-end path. Continuations
 * (zero-point strokes) ride their group and never own a timeline entry.
 */
function recordFrameStrokes(frame: number, strokes: readonly PaintStroke[]): void {
  for (const recorded of strokes) {
    const mutationId = recorded.mutationId;
    if (mutationId === undefined || !Number.isInteger(mutationId) || recorded.points.length === 0) continue;
    recordAquarelleStroke(mutationId, {
      tool: 'brush',
      color: recorded.color,
      params: { size: 8, water: 50, load: 50, flow: 50, bleed: 50, dry: 50, edge: 50, granulation: 50 },
      brushId: 'wc/round-medium',
      points: [
        { x: 0.1, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
        { x: 0.14, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
      ],
      mutationId,
      timestamp: recorded.timestamp,
      playFrame: frame,
    });
  }
}

function harness(initial: PaintStroke[] = [stroke(1)], overrides: Partial<RotoScriptClipboardControllerPorts> = {}) {
  let strokes = initial;
  let source: RotoScriptSourceSnapshot = { selectionKind: 'real-key', layerId: null, keyId: 'key-4', appFrame: 4 };
  recordFrameStrokes(source.appFrame, initial);
  let nextMutationId = 100;
  const submitted: RecordedStrokeGroup[] = [];
  const locks: boolean[] = [];
  let motion = { deformation: 0, position: 0 };
  const flushSourcePublication = vi.fn(async () => {});
  const engine = {
    getStrokes: () => strokes.map((item) => ({ ...item, points: item.points.map((point) => ({ ...point })), params: { ...item.params } })),
    enqueueRecordedStroke: vi.fn((group: RecordedStrokeGroup) => {
      submitted.push(group);
      return nextMutationId++;
    }),
    setInputLocked: vi.fn((locked: boolean) => locks.push(locked)),
  };
  const onFirstAcceptedBrush = vi.fn();
  let prepareTarget = async (current: RotoScriptSourceSnapshot): Promise<RotoScriptPhysicalTarget | null> =>
    ({ keyId: current.keyId ?? 'prepared-key', appFrame: current.appFrame });
  const controller = createRotoScriptClipboardController({
    getEngine: () => engine,
    getSource: () => source,
    getMotion: () => motion,
    prepareTarget: (current) => prepareTarget(current),
    flushSourcePublication,
    onFirstAcceptedBrush,
    setNavigationLocked: (locked) => locks.push(locked),
    ...overrides,
  });
  controller.updateEngine(engine);
  return {
    controller,
    engine,
    submitted,
    locks,
    onFirstAcceptedBrush,
    flushSourcePublication,
    setMotion: (next: { deformation: number; position: number }) => { motion = next; },
    setStrokes: (next: PaintStroke[]) => { strokes = next; },
    setSource: (next: RotoScriptSourceSnapshot) => { source = next; controller.updateSource(next); },
    setPrepareTarget: (next: (current: RotoScriptSourceSnapshot) => Promise<RotoScriptPhysicalTarget | null>) => { prepareTarget = next; },
  };
}

async function copyCompletedSource(test: ReturnType<typeof harness>, mutationIds = [1]) {
  const promise = test.controller.copyScript();
  for (const mutationId of mutationIds) test.controller.observeCompletedMutation(test.engine, completion(mutationId));
  expect(await promise).toBe(true);
}

function aquarelleStrokeEvent(mutationId: number, timestamp: number, playFrame?: number): AquarellePayloadEvent {
  return aquarelleToStudioStroke({
    tool: 'brush',
    color: '#123456',
    params: { size: 8, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: [
      { x: 10, y: 20, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 14, y: 20, p: 0.5, tx: 0, ty: 0, tw: 0 },
    ],
    mutationId,
    timestamp,
    ...(playFrame !== undefined ? { playFrame } : {}),
  });
}

/** quick 261130-rvr: the same stroke carrying the visibility marker. */
function hiddenAquarelleStrokeEvent(mutationId: number, timestamp: number): AquarellePayloadEvent {
  return aquarelleToStudioStroke({
    tool: 'brush',
    color: '#123456',
    params: { size: 8, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: [
      { x: 10, y: 20, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 14, y: 20, p: 0.5, tx: 0, ty: 0, tw: 0 },
    ],
    mutationId,
    timestamp,
    hidden: true,
  });
}

/** The stroke ids of a script's aquarelle events, Dry events skipped. */
function strokeMutationIds(
  events: readonly AquarellePayloadEvent[] | undefined,
): (number | undefined)[] {
  return (events ?? [])
    .filter((event) => !isAquarelleDryEvent(event))
    .map((event) => (event as { engine: { mutationId?: number } }).engine.mutationId);
}

/** Persisted watercolor script: two strokes with one Dry between them. */
function aquarellePersistedScript(): RotoPaintScript {
  return {
    provenance: { sessionId: 'persisted-aquarelle', layerId: 'layer-a', sourceFrame: 3 },
    sourceFrame: 3,
    sourceDisplayFrame: 3,
    sourceRevision: 1,
    brushes: [{ primary: stroke(7, 44), continuations: [] }],
    engineId: 'efx-watercolor',
    aquarelleEvents: [
      aquarelleStrokeEvent(7, 1000),
      createDryEvent(3, 1001),
      aquarelleStrokeEvent(8, 1200),
    ],
  };
}

type AquarelleApplyInput = Parameters<NonNullable<RotoScriptClipboardControllerPorts['applyAquarelleEvents']>>[0];

/** Deferred aquarelle Apply port — the bake stays in flight until released. */
function gatedAquarellePort(): {
  calls: AquarelleApplyInput[];
  applyAquarelleEvents: (input: AquarelleApplyInput) => Promise<boolean>;
  resolve: (value: boolean) => void;
} {
  const calls: AquarelleApplyInput[] = [];
  let release!: (value: boolean) => void;
  const gated = new Promise<boolean>((next) => { release = next; });
  return {
    calls,
    resolve: (value) => release(value),
    applyAquarelleEvents: async (input) => {
      calls.push(input);
      return gated;
    },
  };
}

// 261027-klx: every engine-1 tool setter is gone. The surviving actions are the
// paper-display writes and their narrow engine seam — the app-owned preview
// base's background-mode mirror.
function settingsActions(test: ReturnType<typeof harness>) {
  let settings = makeInitialPhysicsPaintStudioSettings();
  const setSettings = vi.fn((update: PhysicsPaintStudioSettings | ((current: PhysicsPaintStudioSettings) => PhysicsPaintStudioSettings)) => {
    settings = typeof update === 'function' ? update(settings) : update;
  });
  const previewBase = {
    setBgMode: vi.fn(),
    setEmbossStrength: vi.fn(),
  };
  const actions = createPhysicsPaintEngineActions({
    engine: previewBase,
    settings,
    setSettings,
    isMutationLocked: () => test.controller.mutationLocked.peek(),
  });
  const invokeEveryAction = () => {
    actions.setBackground('white');
    actions.setGrainStrength(0.65);
    actions.setGrainScale(2);
    actions.updateSetting('opacity', 63);
  };
  return { previewBase, setSettings, invokeEveryAction };
}

describe('Roto script clipboard controller', () => {
  it('drains accepted mutations and keeps an immutable clipboard until explicit replacement or discard', async () => {
    const continuation = { ...stroke(1), points: [], diffusionFrames: 4 };
    const test = harness([stroke(1), continuation]);
    const copying = test.controller.copyScript();
    expect(test.controller.clipboard.value).toBeNull();
    expect(test.locks).toContain(true);
    test.controller.observeCompletedMutation(test.engine, completion(1));
    expect(await copying).toBe(true);
    expect(test.controller.status.value).toBe('Copied 1');
    expect(test.controller.hasCopiedScript.value).toBe(true);
    expect(test.controller.copiedAppFrame.value).toBe(4);
    expect(test.controller.copiedStrokeCount.value).toBe(1);
    expect(test.controller.clipboard.value?.brushes[0].continuations).toHaveLength(1);
    expect(Object.isFrozen(test.controller.clipboard.value?.brushes[0].primary.points[0])).toBe(true);

    const copied = test.controller.clipboard.value;
    test.setStrokes([stroke(1, 77)]);
    test.controller.observeCompletedMutation(test.engine, completion(1));
    expect(test.controller.clipboard.value).toBe(copied);
    expect(test.controller.clipboard.value?.brushes[0].primary.points[0].x).toBe(10);

    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-9', appFrame: 9 });
    test.setStrokes([stroke(9, 99)]);
    test.controller.observeCompletedMutation(test.engine, completion(9));
    expect(test.controller.clipboard.value).toBe(copied);

    test.controller.discardScript();
    expect(test.controller.clipboard.value).toBeNull();
    expect(test.controller.hasCopiedScript.value).toBe(false);
    expect(test.controller.copiedAppFrame.value).toBeNull();
    expect(test.controller.copiedStrokeCount.value).toBe(0);
  });

  it('preserves mounted clipboard provenance across launch echoes and foreign same-frame layers', async () => {
    const test = harness([stroke(1, 10)]);
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-a', keyId: 'key-4', appFrame: 4 });
    await copyCompletedSource(test);
    const copied = test.controller.clipboard.value;
    expect(copied?.provenance).toMatchObject({ layerId: 'layer-a', sourceFrame: 4 });

    test.setSource({ selectionKind: 'empty', layerId: 'layer-a', keyId: null, appFrame: 8 });
    test.controller.completeLaunchReplacement();
    expect(test.controller.clipboard.value).toBe(copied);
    expect(test.controller.availability.value.canApply).toBe(true);

    test.setStrokes([]);
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-b', keyId: 'key-4', appFrame: 4 });
    test.controller.notifySourceRevision();
    expect(test.controller.clipboard.value).toBe(copied);

    test.setStrokes([stroke(2, 77)]);
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-a', keyId: 'key-4', appFrame: 4 });
    test.controller.notifySourceRevision();
    expect(test.controller.clipboard.value).toBe(copied);

    test.setStrokes([]);
    test.controller.notifySourceRevision();
    expect(test.controller.clipboard.value).toBe(copied);
  });

  it('captures persistence from the active real frame without replacing the reusable clipboard', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test);
    const copied = test.controller.clipboard.value;
    Object.assign(test.engine, { copyLiveAlphaCanvas: vi.fn(() => ({ id: 'alpha' } as unknown as HTMLCanvasElement)) });

    const capture = await test.controller.captureScriptForPersistence();

    expect(capture?.script.sourceFrame).toBe(4);
    expect(capture?.script.brushes).toHaveLength(1);
    expect(capture?.scriptAlphaCanvas).toEqual({ id: 'alpha' });
    expect(test.controller.clipboard.value).toBe(copied);
    expect(test.controller.availability.value.canApply).toBe(true);
  });

  // 260925-iy6 UAT round 5 ("button are there but when I click, nothing happen"):
  // canCopy reads sourceHasBrushes. A stroke recorded after the last presentation
  // refresh used to read as "no brushes" and capture bailed BEFORE
  // drainAcceptedMutations could finish it. CR-02: the gate now reads the record
  // revision directly, so a freshly recorded stroke is already visible.
  it('captures a stroke recorded after the last presentation refresh', async () => {
    const test = harness([]);
    Object.assign(test.engine, { copyLiveAlphaCanvas: vi.fn(() => ({ id: 'alpha' } as unknown as HTMLCanvasElement)) });
    // The stroke is recorded on the current frame with no observeCompletedMutation
    // and no explicit notify — sourceHasBrushes sees the record revision.
    recordFrameStrokes(4, [stroke(1)]);
    expect(test.controller.availability.value.canCopy).toBe(true);

    const capture = await test.controller.captureScriptForPersistence();

    expect(capture).not.toBeNull();
    expect(capture?.script.brushes).toHaveLength(1);
    expect(capture?.script.brushes[0].primary.mutationId).toBe(1);
  });

  it('loads a persisted deep clone without replay and keeps it independent and reusable', async () => {
    const test = harness([]);
    const persisted = {
      provenance: { sessionId: 'persisted', layerId: 'layer-a', sourceFrame: 3 }, sourceFrame: 3, sourceDisplayFrame: 9, sourceRevision: 1,
      brushes: [{ primary: stroke(7, 44), continuations: [] }],
    };

    expect(test.controller.replaceClipboardFromPersisted(persisted)).toBe(RotoScriptClipboardReplacementOutcome.Replaced);
    const loaded = test.controller.clipboard.value;
    persisted.brushes[0].primary.points[0].x = 999;
    expect(loaded?.brushes[0].primary.points[0].x).toBe(44);
    expect(Object.isFrozen(loaded?.brushes[0].primary.points[0])).toBe(true);
    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();
    test.setSource({ selectionKind: 'empty', layerId: null, keyId: null, appFrame: 8 });
    const applying = test.controller.applyScript();
    await flushMicrotasks();
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledOnce();
    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(true);
    expect(test.controller.clipboard.value).toBe(loaded);
  });

  it('reacts to first paint, Undo, Redo, Clear, engine replacement, and launch reset without a bound clipboard', () => {
    const test = harness([]);
    expect(test.controller.availability.value.canCopy).toBe(false);

    // First paint: the CURRENT FRAME's record opens Copy (CR-02), not the
    // session ledger and not the engine's stroke list.
    recordFrameStrokes(4, [stroke(1)]);
    test.setStrokes([stroke(1)]);
    test.controller.observeCompletedMutation(test.engine, completion(1));
    expect(test.controller.availability.value.canCopy).toBe(true);

    // Undo: the frame's script leaves with the stroke.
    purgeAquarelleFrameScript(4);
    test.setStrokes([]);
    test.controller.notifySourceRevision();
    expect(test.controller.availability.value.canCopy).toBe(false);

    // Redo / a later stroke re-records the frame.
    recordFrameStrokes(4, [stroke(2)]);
    test.setStrokes([stroke(2)]);
    test.controller.notifySourceRevision();
    expect(test.controller.availability.value.canCopy).toBe(true);

    // Clear: the purge plus a clear completion leaves nothing to copy.
    purgeAquarelleFrameScript(4);
    test.setStrokes([]);
    test.controller.observeCompletedMutation(test.engine, { kind: 'clear', isEmpty: true, mutationId: 3 });
    expect(test.controller.availability.value.canCopy).toBe(false);

    // An engine replacement alone never invents a script...
    const replacement = { ...test.engine, getStrokes: () => [stroke(4)] };
    test.controller.updateEngine(replacement);
    expect(test.controller.availability.value.canCopy).toBe(false);
    // ...while a record on the replacement engine reopens Copy.
    recordFrameStrokes(4, [stroke(4)]);
    expect(test.controller.availability.value.canCopy).toBe(true);

    test.controller.updateEngine(test.engine);
    purgeAquarelleFrameScript(4);
    test.controller.completeLaunchReplacement();
    expect(test.controller.availability.value.canCopy).toBe(false);
    test.controller.updateEngine(null);
    expect(test.controller.availability.value.canCopy).toBe(false);
  });

  it('permits replacement Apply on real and empty Roto targets without a clipboard and rejects guarded destinations', async () => {
    const test = harness([]);
    expect(test.controller.clipboard.value).toBeNull();
    expect(test.controller.availability.value).toMatchObject({
      canApply: false,
      canApplyReplacement: true,
      applyDisabledReason: 'Copy a Roto paint script before applying it.',
      replacementApplyDisabledReason: null,
    });

    test.setSource({ selectionKind: 'empty', layerId: null, keyId: null, appFrame: 8 });
    expect(test.controller.availability.value.canApplyReplacement).toBe(true);

    test.setSource({ selectionKind: 'generated-interpolation', layerId: null, keyId: null, appFrame: 9 });
    expect(test.controller.availability.value.replacementApplyDisabledReason).toBe('Generated frames are render-only and cannot receive a script.');

    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    expect(await test.controller.prepareNavigation(9)).toBe(true);
    expect(test.controller.availability.value.replacementApplyDisabledReason).toBe('Finish the current script operation before applying another script.');
    test.controller.completeNavigation();
  });

  it('binds deferred durable Load + Apply to one destination and transfers its lock into exactly one Apply', async () => {
    const test = harness([]);
    const persisted = {
      provenance: { sessionId: 'persisted', layerId: 'layer-a', sourceFrame: 3 }, sourceFrame: 3, sourceDisplayFrame: 3, sourceRevision: 1,
      brushes: [{ primary: stroke(7, 44), continuations: [] }],
    };
    let resolveLoad!: (script: typeof persisted) => void;
    const deferredLoad = new Promise<typeof persisted>((resolve) => { resolveLoad = resolve; });
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-a', keyId: 'key-8', appFrame: 8 });

    const preparation = test.controller.prepareScriptLoadAndApply();
    expect(preparation).not.toBeNull();
    expect(test.controller.mutationLocked.value).toBe(true);
    await expect(test.controller.prepareNavigation(9)).resolves.toBe(false);
    const loaded = deferredLoad.then((script) => test.controller.replaceClipboardFromPersisted(script, preparation!));
    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();
    resolveLoad(persisted);
    await expect(loaded).resolves.toBe(RotoScriptClipboardReplacementOutcome.Replaced);

    const applying = test.controller.applyPreparedScript(preparation!);
    await flushMicrotasks();
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledOnce();
    expect(test.controller.mutationLocked.value).toBe(true);
    await expect(test.controller.applyPreparedScript(preparation!)).resolves.toBe(false);
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledOnce();
    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(true);
    expect(test.controller.mutationLocked.value).toBe(false);
    expect(test.locks[test.locks.length - 1]).toBe(false);
  });

  it('accepts only the exact preparation token while a durable replacement owns the busy lock', () => {
    const test = harness([]);
    const persisted = {
      provenance: { sessionId: 'persisted', layerId: 'layer-a', sourceFrame: 3 }, sourceFrame: 3, sourceDisplayFrame: 3, sourceRevision: 1,
      brushes: [{ primary: stroke(7, 44), continuations: [] }],
    };
    const preparation = test.controller.prepareScriptLoadAndApply();
    expect(preparation).not.toBeNull();
    const wrongPreparation = { preparationId: Symbol('wrong') };

    expect(test.controller.replaceClipboardFromPersisted(persisted)).toBe(RotoScriptClipboardReplacementOutcome.Rejected);
    expect(test.controller.replaceClipboardFromPersisted(persisted, wrongPreparation)).toBe(RotoScriptClipboardReplacementOutcome.Stale);
    expect(test.controller.clipboard.value).toBeNull();
    expect(test.controller.replaceClipboardFromPersisted(persisted, preparation!)).toBe(RotoScriptClipboardReplacementOutcome.Replaced);
    expect(test.controller.clipboard.value?.brushes[0].primary.points[0].x).toBe(44);
    test.controller.cancelPreparedScriptLoadAndApply(preparation!);
  });

  it('releases a prepared durable-load lock without applying when load fails or identity changes', async () => {
    const failedLoad = harness([]);
    const failedPreparation = failedLoad.controller.prepareScriptLoadAndApply();
    expect(failedPreparation).not.toBeNull();
    failedLoad.controller.cancelPreparedScriptLoadAndApply(failedPreparation!);
    expect(failedLoad.controller.mutationLocked.value).toBe(false);
    expect(failedLoad.engine.enqueueRecordedStroke).not.toHaveBeenCalled();

    const changedSource = harness([]);
    const persisted = {
      provenance: { sessionId: 'persisted', layerId: 'layer-a', sourceFrame: 3 }, sourceFrame: 3, sourceDisplayFrame: 3, sourceRevision: 1,
      brushes: [{ primary: stroke(7, 44), continuations: [] }],
    };
    changedSource.setSource({ selectionKind: 'real-key', layerId: 'layer-a', keyId: 'key-8', appFrame: 8 });
    const changedPreparation = changedSource.controller.prepareScriptLoadAndApply();
    expect(changedPreparation).not.toBeNull();
    let resolveLoad!: (script: typeof persisted) => void;
    const deferredLoad = new Promise<typeof persisted>((resolve) => { resolveLoad = resolve; });
    const previousClipboard = changedSource.controller.clipboard.value;
    const previousStatus = changedSource.controller.status.value;
    const previousError = changedSource.controller.error.value;
    const loaded = deferredLoad.then((script) => changedSource.controller.replaceClipboardFromPersisted(script, changedPreparation!));
    changedSource.setSource({ selectionKind: 'real-key', layerId: 'layer-a', keyId: 'key-12', appFrame: 12 });
    expect(changedSource.controller.mutationLocked.value).toBe(false);
    resolveLoad(persisted);
    await expect(loaded).resolves.toBe(RotoScriptClipboardReplacementOutcome.Stale);

    expect(changedSource.controller.clipboard.value).toBe(previousClipboard);
    expect(changedSource.controller.status.value).toBe(previousStatus);
    expect(changedSource.controller.error.value).toBe(previousError);
    await expect(changedSource.controller.applyPreparedScript(changedPreparation!)).resolves.toBe(false);
    expect(changedSource.engine.enqueueRecordedStroke).not.toHaveBeenCalled();
    expect(changedSource.locks[changedSource.locks.length - 1]).toBe(false);
  });

  it.each(['engine', 'launch', 'engine-disposal', 'dispose'] as const)('invalidates a pending prepared load immediately on %s replacement', async (invalidation) => {
    const test = harness([]);
    const persisted = {
      provenance: { sessionId: 'persisted', layerId: 'layer-a', sourceFrame: 3 }, sourceFrame: 3, sourceDisplayFrame: 3, sourceRevision: 1,
      brushes: [{ primary: stroke(7, 44), continuations: [] }],
    };
    expect(test.controller.replaceClipboardFromPersisted(persisted)).toBe(RotoScriptClipboardReplacementOutcome.Replaced);
    const previousClipboard = test.controller.clipboard.value;
    const preparation = test.controller.prepareScriptLoadAndApply();
    expect(preparation).not.toBeNull();
    expect(test.controller.mutationLocked.value).toBe(true);

    let invalidationPromise: Promise<void> | undefined;
    if (invalidation === 'engine') test.controller.updateEngine({ ...test.engine, setInputLocked: vi.fn() });
    else if (invalidation === 'launch') invalidationPromise = test.controller.prepareLaunchReplacement();
    else if (invalidation === 'engine-disposal') invalidationPromise = test.controller.prepareEngineDisposal(test.engine);
    else invalidationPromise = test.controller.dispose();

    expect(test.controller.mutationLocked.value).toBe(false);
    expect(test.controller.replaceClipboardFromPersisted({ ...persisted, sourceFrame: 9 }, preparation!)).toBe(RotoScriptClipboardReplacementOutcome.Stale);
    if (invalidation === 'dispose') expect(test.controller.clipboard.value).toBeNull();
    else expect(test.controller.clipboard.value).toBe(previousClipboard);
    await invalidationPromise;
    await expect(test.controller.applyPreparedScript(preparation!)).resolves.toBe(false);
    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();
  });

  it('rejects invalid sources and destinations with stable native reasons', async () => {
    const test = harness([]);
    expect(test.controller.availability.value.copyDisabledReason).toMatch(/Paint at least one brush/);
    test.setSource({ selectionKind: 'generated-interpolation', layerId: null, keyId: null, appFrame: 5 });
    expect(test.controller.availability.value.copyDisabledReason).toMatch(/Generated frames/);
    expect(test.controller.availability.value.applyDisabledReason).toMatch(/Generated frames/);
    expect(await test.controller.copyScript()).toBe(false);
  });

  it('claims an empty selected frame only on first acceptance and keeps its exact identity', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test);
    const claim: RotoScriptPhysicalTarget = { keyId: 'prepared-key', appFrame: 14 };
    test.setPrepareTarget(async () => claim);
    test.setSource({ selectionKind: 'empty', layerId: 'layer-a', keyId: null, appFrame: 14 });

    const applying = test.controller.applyScript();
    await flushMicrotasks();

    expect(test.onFirstAcceptedBrush).toHaveBeenCalledOnce();
    expect(test.controller.getAcceptedTarget(test.engine, 100)).toEqual({
      ...claim,
      publishPixels: true,
      publicationIdentity: undefined,
    });
    expect(test.controller.getAcceptedTarget(test.engine, 101)).toBeNull();
    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(true);
  });

  it('getAcceptedTarget is same-port, same-id and CONSUMES on read (the ledger-port identity contract)', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test);
    const claim: RotoScriptPhysicalTarget = { keyId: 'prepared-key', appFrame: 14 };
    test.setPrepareTarget(async () => claim);
    test.setSource({ selectionKind: 'empty', layerId: 'layer-a', keyId: null, appFrame: 14 });

    const applying = test.controller.applyScript();
    await flushMicrotasks();

    // Same port object + same id returns the accepted target...
    expect(test.controller.getAcceptedTarget(test.engine, 100)).toEqual({
      ...claim,
      publishPixels: true,
      publicationIdentity: undefined,
    });
    // ...and the SECOND read consumes it: a completion may observe a target once.
    expect(test.controller.getAcceptedTarget(test.engine, 100)).toBeNull();
    // A different port object is a different WeakMap key — never the same target.
    const foreignPort = { ...test.engine };
    expect(test.controller.getAcceptedTarget(foreignPort, 101)).toBeNull();
    expect(test.controller.getAcceptedTarget(foreignPort, 100)).toBeNull();

    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(true);
  });

  it('leaves an empty selected frame unclaimed when the first replay brush is rejected', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test);
    test.setSource({ selectionKind: 'empty', layerId: null, keyId: null, appFrame: 14 });
    test.engine.enqueueRecordedStroke.mockImplementationOnce(() => { throw new Error('rejected'); });

    await expect(test.controller.applyScript()).resolves.toBe(false);
    expect(test.onFirstAcceptedBrush).not.toHaveBeenCalled();
    expect(test.controller.getAcceptedTarget(test.engine, 100)).toBeNull();
  });

  it('applies sequentially, ignores unrelated and duplicate completions, and remains reusable', async () => {
    const test = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(test, [1, 2]);
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    const firstApply = test.controller.applyScript();
    await flushMicrotasks();
    expect(test.controller.applying.value).toBe(true);
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(2);
    test.controller.observeCompletedMutation(test.engine, completion(999));
    expect(test.controller.status.value).toBe('Applying 0/2');
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    test.controller.observeCompletedMutation(test.engine, completion(100));
    test.controller.observeCompletedMutation(test.engine, completion(100));
    await Promise.resolve();
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(2);
    expect(test.controller.status.value).toBe('Applying 1/2');
    expect(test.controller.applyProgress.value).toEqual({ completed: 1, total: 2 });
    test.controller.observeCompletedMutation(test.engine, completion(101));
    await expect(firstApply).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied 2');
    expect(test.controller.applying.value).toBe(false);
    expect(test.controller.applyProgress.value).toBeNull();

    const secondApply = test.controller.applyScript();
    await flushMicrotasks();
    test.controller.observeCompletedMutation(test.engine, completion(102));
    await Promise.resolve();
    test.controller.observeCompletedMutation(test.engine, completion(103));
    await expect(secondApply).resolves.toBe(true);
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(4);
  });

  it('binds a prepared true-empty transaction only to accepted mutations and retains partial failure', async () => {
    const test = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(test, [1, 2]);
    test.setSource({ selectionKind: 'empty', layerId: null, keyId: null, appFrame: 8 });
    test.engine.enqueueRecordedStroke.mockImplementationOnce((group) => {
      test.submitted.push(group);
      return 100;
    }).mockImplementationOnce(() => { throw new Error('later failure'); });
    const applying = test.controller.applyScript();
    await flushMicrotasks();
    expect(test.controller.getAcceptedTarget(test.engine, 100)).toEqual({
      keyId: 'prepared-key',
      appFrame: 8,
      publishPixels: false,
      publicationIdentity: undefined,
    });
    expect(test.onFirstAcceptedBrush).toHaveBeenCalledTimes(1);
    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(false);
    expect(test.controller.status.value).toBe('Failed');
    expect(test.controller.error.value).toEqual({
      operation: 'apply',
      code: 'apply-partial-failure',
      message: 'Apply Script stopped after 1 of 2 brushes: later failure',
      cause: 'later failure',
    });
    expect(test.submitted).toHaveLength(1);
  });

  it('publishes detailed empty-target and enqueue failures through the stable error contract', async () => {
    const emptyTarget = harness([stroke(1)]);
    await copyCompletedSource(emptyTarget, [1]);
    emptyTarget.setSource({ selectionKind: 'empty', layerId: null, keyId: null, appFrame: 8 });
    emptyTarget.setPrepareTarget(async () => null);

    await expect(emptyTarget.controller.applyScript()).resolves.toBe(false);
    expect(emptyTarget.controller.status.value).toBe('Failed');
    expect(emptyTarget.controller.error.value).toEqual({
      operation: 'apply',
      code: 'apply-empty-target-failed',
      message: 'Apply Script could not prepare the destination as an accepted physical Roto key.',
    });

    const enqueueFailure = harness([stroke(1)]);
    await copyCompletedSource(enqueueFailure, [1]);
    enqueueFailure.engine.enqueueRecordedStroke.mockImplementationOnce(() => { throw new Error('queue offline'); });

    await expect(enqueueFailure.controller.applyScript()).resolves.toBe(false);
    expect(enqueueFailure.controller.error.value).toEqual({
      operation: 'apply',
      code: 'apply-enqueue-failed',
      message: 'Apply Script could not enqueue its first brush: queue offline',
      cause: 'queue offline',
    });
  });

  it('reports cancellation and partial failure details, then clears prior errors on success', async () => {
    const cancelled = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(cancelled, [1, 2]);
    const cancelledApply = cancelled.controller.applyScript();
    await flushMicrotasks();
    cancelled.controller.cancelApply();
    expect(cancelled.controller.applying.value).toBe(true);
    expect(cancelled.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    cancelled.controller.observeCompletedMutation(cancelled.engine, completion(100));
    expect(cancelled.controller.applyProgress.value).toEqual({ completed: 1, total: 2 });
    cancelled.controller.observeCompletedMutation(cancelled.engine, completion(101));
    await expect(cancelledApply).resolves.toBe(false);
    expect(cancelled.controller.applying.value).toBe(false);
    expect(cancelled.controller.applyProgress.value).toBeNull();
    expect(cancelled.controller.error.value).toEqual({
      operation: 'apply',
      code: 'apply-cancelled',
      message: 'Apply Script was cancelled after 2 of 2 brushes completed.',
    });

    cancelled.engine.enqueueRecordedStroke.mockImplementationOnce(() => 101).mockImplementationOnce(() => 102);
    const successfulApply = cancelled.controller.applyScript();
    await flushMicrotasks();
    cancelled.controller.observeCompletedMutation(cancelled.engine, completion(101));
    await Promise.resolve();
    cancelled.controller.observeCompletedMutation(cancelled.engine, completion(102));
    await expect(successfulApply).resolves.toBe(true);
    expect(cancelled.controller.error.value).toBeNull();
  });

  it('suppresses stale launch and disposal failures from the current error contract', async () => {
    const staleLaunch = harness([stroke(1)]);
    const copying = staleLaunch.controller.copyScript();
    const replacing = staleLaunch.controller.prepareLaunchReplacement();
    staleLaunch.controller.observeCompletedMutation(staleLaunch.engine, completion(1));
    await replacing;
    staleLaunch.controller.completeLaunchReplacement();
    await expect(copying).resolves.toBe(false);
    expect(staleLaunch.controller.error.value).toBeNull();

    const disposed = harness([stroke(1)]);
    const disposedCopy = disposed.controller.copyScript();
    const disposal = disposed.controller.dispose();
    disposed.controller.observeCompletedMutation(disposed.engine, completion(1));
    await expect(disposedCopy).resolves.toBe(false);
    await disposal;
    expect(disposed.controller.error.value).toBeNull();
  });

  it('blocks the paper-display settings actions throughout Copy drain and resumes after accepted completion', async () => {
    const test = harness([stroke(1)]);
    const settings = settingsActions(test);
    const copying = test.controller.copyScript();

    expect(test.controller.mutationLocked.value).toBe(true);
    settings.invokeEveryAction();
    expect(settings.setSettings).not.toHaveBeenCalled();
    for (const method of [settings.previewBase.setBgMode, settings.previewBase.setEmbossStrength]) expect(method).not.toHaveBeenCalled();

    test.controller.observeCompletedMutation(test.engine, completion(1));
    await expect(copying).resolves.toBe(true);
    expect(test.controller.mutationLocked.value).toBe(false);
    settings.invokeEveryAction();
    expect(settings.previewBase.setBgMode).toHaveBeenCalledWith('white');
    expect(settings.previewBase.setEmbossStrength).toHaveBeenCalledWith(0.65);
    expect(settings.setSettings).toHaveBeenCalled();
  });

  it('blocks the paper-display settings actions until navigation transition protection releases', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test, [1]);
    test.setStrokes([stroke(2)]);
    const settings = settingsActions(test);
    const navigating = test.controller.prepareNavigation(9);

    expect(test.controller.mutationLocked.value).toBe(true);
    settings.invokeEveryAction();
    expect(settings.setSettings).not.toHaveBeenCalled();
    test.controller.observeCompletedMutation(test.engine, completion(2));
    await expect(navigating).resolves.toBe(true);
    expect(test.controller.mutationLocked.value).toBe(true);
    settings.invokeEveryAction();
    expect(settings.setSettings).not.toHaveBeenCalled();

    test.controller.completeNavigation();
    expect(test.controller.mutationLocked.value).toBe(false);
    settings.invokeEveryAction();
    expect(settings.previewBase.setBgMode).toHaveBeenCalledWith('white');
  });

  it('keeps Copy and navigation locks owned until replacement or disposal handoff completes', async () => {
    const copyTest = harness([stroke(1)]);
    const copying = copyTest.controller.copyScript();
    const replacing = copyTest.controller.prepareLaunchReplacement();
    expect(copyTest.controller.availability.value.busy).toBe(true);
    copyTest.controller.observeCompletedMutation(copyTest.engine, completion(1));
    await expect(replacing).resolves.toBeUndefined();
    copyTest.controller.completeLaunchReplacement();
    await expect(copying).resolves.toBe(false);
    expect(copyTest.controller.availability.value.busy).toBe(false);

    const navigationTest = harness([stroke(1)]);
    await copyCompletedSource(navigationTest, [1]);
    navigationTest.setStrokes([stroke(2)]);
    const navigating = navigationTest.controller.prepareNavigation(9);
    const disposing = navigationTest.controller.dispose();
    expect(navigationTest.controller.availability.value.busy).toBe(true);
    navigationTest.controller.observeCompletedMutation(navigationTest.engine, completion(2));
    await expect(navigating).resolves.toBe(true);
    navigationTest.controller.completeNavigation();
    await expect(disposing).resolves.toBeUndefined();
    expect(navigationTest.locks[navigationTest.locks.length - 1]).toBe(false);
  });

  it('blocks session Save and Load through Apply cancellation drain and resumes after accepted completion', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test, [1]);
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    resetEfxPaintStore();
    registerDocument(createEfxPaintDocument('layer-1'));
    const save = vi.fn(() => ({ version: 1, strokes: [] }));
    const load = vi.fn();
    const downloadState = vi.fn(async () => ({ status: 'saved' as const, message: 'Saved editable JSON state.' }));
    const reader = { readAsText: vi.fn(), onload: null, onerror: null, result: '' } as unknown as FileReader;
    const session = createPhysicsPaintSessionController({
      engine: { save, load }, framesToApply: 1, canvasSize: { width: 800, height: 520 },
      launchContext: { operationId: 'operation-1', layerId: 'layer-1', startFrame: 8, width: 1000, height: 650 },
      currentFrame: 8, previewFps: 24, capturePendingPlayFrameEdits: vi.fn(),
      annotatePlayState: vi.fn((state) => state), restorePlayFrameEdits: vi.fn(), clearLatestPlayFrames: vi.fn(),
      setCachedPlayPreviewUrl: vi.fn(), setSavedPlayCacheDirty: vi.fn(), setLocalPlayPreviewFrame: vi.fn(),
      setFramesToApply: vi.fn(), bumpPlayFramesVersion: vi.fn(), setLaunchContext: vi.fn(), setApplyStatus: vi.fn(),
      setApplyMessage: vi.fn(), setLastError: vi.fn(), isMutationLocked: () => test.controller.mutationLocked.peek(),
    } as unknown as PhysicsPaintSessionControllerInput, { downloadState, createFileReader: () => reader });
    const target = { files: [{ name: 'state.json' }], value: 'state.json' } as unknown as HTMLInputElement;
    const applying = test.controller.applyScript();
    await flushMicrotasks();
    test.controller.cancelApply();

    await session.saveEditableState();
    session.loadEditableState({ target } as unknown as Event);
    expect(save).not.toHaveBeenCalled();
    expect(downloadState).not.toHaveBeenCalled();
    expect(reader.readAsText).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();

    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(false);
    await session.saveEditableState();
    session.loadEditableState({ target } as unknown as Event);
    expect(save).not.toHaveBeenCalled();
    expect(downloadState).toHaveBeenCalledTimes(1);
    expect(reader.readAsText).toHaveBeenCalledTimes(1);
  });

  it('keeps cancelled Apply navigation-protected until accepted completion and ends Failed', async () => {
    const test = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(test, [1, 2]);
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    const applying = test.controller.applyScript();
    await flushMicrotasks();
    test.controller.cancelApply();

    expect(test.controller.availability.value.busy).toBe(true);
    await expect(test.controller.prepareNavigation(9)).resolves.toBe(false);
    expect(test.controller.status.value).toBe('Applying 0/2');

    test.controller.observeCompletedMutation(test.engine, completion(100));
    test.controller.observeCompletedMutation(test.engine, completion(101));
    await expect(applying).resolves.toBe(false);
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(2);
    expect(test.controller.availability.value.busy).toBe(false);
    expect(test.controller.status.value).toBe('Failed');
    await expect(test.controller.prepareNavigation(9)).resolves.toBe(true);
  });

  it('keeps the copied snapshot unchanged through Apply and publishes only the final composite', async () => {
    const test = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(test, [1, 2]);
    const copied = test.controller.clipboard.value;
    test.flushSourcePublication.mockClear();
    const applying = test.controller.applyScript();
    await flushMicrotasks();

    expect(test.controller.getAcceptedTarget(test.engine, 100)?.publishPixels).toBe(false);
    test.controller.observeCompletedMutation(test.engine, completion(100));
    await Promise.resolve();
    expect(test.controller.clipboard.value).toBe(copied);
    expect(test.flushSourcePublication).not.toHaveBeenCalled();

    expect(test.controller.getAcceptedTarget(test.engine, 101)?.publishPixels).toBe(true);
    test.controller.observeCompletedMutation(test.engine, completion(101));
    await expect(applying).resolves.toBe(true);
    expect(test.controller.clipboard.value).toBe(copied);
    expect(test.flushSourcePublication).toHaveBeenCalledOnce();
    expect(test.flushSourcePublication).toHaveBeenCalledWith(4);
  });

  it('captures accepted destination identity across cancellation and source changes', async () => {
    const test = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(test, [1, 2]);
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    const applying = test.controller.applyScript();
    await flushMicrotasks();
    test.controller.cancelApply();
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-12', appFrame: 12 });

    test.controller.observeCompletedMutation(test.engine, completion(100));
    test.controller.observeCompletedMutation(test.engine, completion(101));
    await expect(applying).resolves.toBe(false);
    expect(test.controller.getAcceptedTarget(test.engine, 100)).toEqual({
      keyId: 'key-8',
      appFrame: 8,
      publishPixels: false,
      publicationIdentity: undefined,
    });
  });

  it('settles a Copy drain on its accepting engine after non-null replacement', async () => {
    const test = harness([stroke(1)]);
    const replacement = { ...test.engine, getStrokes: () => [stroke(9)] };
    const copying = test.controller.copyScript();

    test.controller.updateEngine(replacement);
    expect(test.controller.availability.value.busy).toBe(true);
    test.controller.observeCompletedMutation(test.engine, completion(1));

    await expect(copying).resolves.toBe(false);
    expect(test.controller.availability.value.busy).toBe(false);
  });

  it('never enqueues remaining Apply brushes on a replacement engine', async () => {
    const test = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(test, [1, 2]);
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    const replacement = { ...test.engine, enqueueRecordedStroke: vi.fn(() => 900) };
    const applying = test.controller.applyScript();
    await flushMicrotasks();

    test.controller.updateEngine(replacement);
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    test.controller.observeCompletedMutation(replacement, completion(100));
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    test.controller.observeCompletedMutation(test.engine, completion(100));
    test.controller.observeCompletedMutation(test.engine, completion(101));

    await expect(applying).resolves.toBe(false);
    expect(test.controller.applyProgress.value).toBeNull();
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(2);
    expect(replacement.enqueueRecordedStroke).not.toHaveBeenCalled();
  });

  it('finishes accepted Apply work before same-size launch replacement and preserves publication', async () => {
    const test = harness([stroke(1), stroke(2)]);
    await copyCompletedSource(test, [1, 2]);
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    const copied = test.controller.clipboard.value;
    const applying = test.controller.applyScript();
    await flushMicrotasks();
    const acceptedFirst = test.controller.getAcceptedTarget(test.engine, 100);

    expect(test.controller.mutationLocked.value).toBe(true);
    const replacing = test.controller.prepareLaunchReplacement();
    test.controller.observeCompletedMutation(test.engine, completion(100));
    await Promise.resolve();
    const acceptedFinal = test.controller.getAcceptedTarget(test.engine, 101);
    test.controller.observeCompletedMutation(test.engine, completion(101));

    await expect(applying).resolves.toBe(true);
    await expect(replacing).resolves.toBeUndefined();
    test.controller.completeLaunchReplacement();

    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(2);
    expect(test.controller.clipboard.value).toBe(copied);
    expect(acceptedFirst?.publishPixels).toBe(false);
    expect(acceptedFinal?.publishPixels).toBe(true);
    expect(test.flushSourcePublication).toHaveBeenCalledWith(8);
    expect(test.controller.mutationLocked.value).toBe(false);
  });

  it('samples current Motion values at Apply time and preserves the reusable snapshot', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test);
    const copied = test.controller.clipboard.value;
    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
    test.setMotion({ deformation: 100, position: 100 });
    const applying = test.controller.applyScript();
    await flushMicrotasks();

    expect(test.submitted).toHaveLength(1);
    expect(test.submitted[0].primary.points).not.toEqual(copied?.brushes[0].primary.points);
    expect(test.submitted[0].primary).toMatchObject({
      tool: copied?.brushes[0].primary.tool,
      color: copied?.brushes[0].primary.color,
      params: copied?.brushes[0].primary.params,
    });
    // toStudioStroke normalizes optional physicsMode to explicit null (FIELD-MAPPING CONTRACT)
    expect(test.submitted[0].primary.physicsMode).toBe(copied?.brushes[0].primary.physicsMode ?? null);
    test.controller.observeCompletedMutation(test.engine, completion(100));

    await expect(applying).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied 1');
    expect(test.controller.clipboard.value).toBe(copied);
  });
});

// 261022: the aquarelle Apply branch reports the same pill and status string
// brush-mode Apply already drives. The total counts STROKE events only (Dry
// excluded) so the seeded 0/N and the bake's denominator agree.
describe('261022 aquarelle Apply progress', () => {
  it('advances the pill per stroke and clears it on Applied', async () => {
    const port = gatedAquarellePort();
    const test = harness([], { applyAquarelleEvents: port.applyAquarelleEvents });
    expect(test.controller.replaceClipboardFromPersisted(aquarellePersistedScript())).toBe(RotoScriptClipboardReplacementOutcome.Replaced);

    const applying = test.controller.applyScript();
    await flushMicrotasks();

    expect(port.calls).toHaveLength(1);
    const onProgress = port.calls[0]!.onProgress;
    expect(typeof onProgress).toBe('function');
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    expect(test.controller.status.value).toBe('Applying 0/2');

    onProgress?.(1, 2);
    expect(test.controller.applyProgress.value).toEqual({ completed: 1, total: 2 });
    expect(test.controller.status.value).toBe('Applying 1/2');

    onProgress?.(2, 2);
    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.applyProgress.value).toBeNull();
    expect(test.controller.status.value).toBe('Applied');
  });

  it('clamps an over-count and ignores a non-finite count', async () => {
    const port = gatedAquarellePort();
    const test = harness([], { applyAquarelleEvents: port.applyAquarelleEvents });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    const applying = test.controller.applyScript();
    await flushMicrotasks();
    const onProgress = port.calls[0]!.onProgress;

    onProgress?.(5, 2);
    expect(test.controller.applyProgress.value).toEqual({ completed: 2, total: 2 });

    onProgress?.(Number.NaN, 2);
    expect(test.controller.applyProgress.value).toEqual({ completed: 2, total: 2 });

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
  });

  it('a late callback after launch replacement does not move progress', async () => {
    const port = gatedAquarellePort();
    const test = harness([], { applyAquarelleEvents: port.applyAquarelleEvents });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    const applying = test.controller.applyScript();
    await flushMicrotasks();
    const onProgress = port.calls[0]!.onProgress;

    await test.controller.prepareLaunchReplacement();
    onProgress?.(1, 2);
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });

    test.controller.completeLaunchReplacement();
    expect(test.controller.applyProgress.value).toBeNull();

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.applyProgress.value).toBeNull();
  });

  it('a late callback after dispose does not move progress or resurrect status', async () => {
    const port = gatedAquarellePort();
    const test = harness([], { applyAquarelleEvents: port.applyAquarelleEvents });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    const applying = test.controller.applyScript();
    await flushMicrotasks();
    const onProgress = port.calls[0]!.onProgress;

    const disposal = test.controller.dispose();
    onProgress?.(1, 2);
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    await disposal;
    expect(test.controller.applyProgress.value).toBeNull();
    expect(test.controller.status.value).toBeNull();
  });

  it('the clipboard owns a fresh photoTips + tipColors pair through the persisted load and Apply (quick 261230-mz4)', async () => {
    const persisted = aquarellePersistedScript();
    const bag: AquarellePhotoTips = {
      count: 7,
      spread: 0.25,
      sizeJitter: 0.6,
      rotationJitter: 0.3,
      opacityJitter: 0.8,
    };
    const colors: string[] = ['#123456', '#234567', '#345678', '#456789', '#56789a', '#6789ab', '#789abc'];
    const expectedBag = { ...bag };
    const expectedColors = [...colors];
    const firstEvent = persisted.aquarelleEvents![0] as StudioStroke<AquarelleStrokePayload>;
    firstEvent.engine.photoTips = bag;
    firstEvent.engine.tipColors = colors;

    const port = gatedAquarellePort();
    const test = harness([], { applyAquarelleEvents: port.applyAquarelleEvents });
    expect(test.controller.replaceClipboardFromPersisted(persisted)).toBe(RotoScriptClipboardReplacementOutcome.Replaced);

    const clipboardEvent = test.controller.clipboard.value!.aquarelleEvents![0] as StudioStroke<AquarelleStrokePayload>;
    expect(clipboardEvent.engine.photoTips).toEqual(expectedBag);
    expect(clipboardEvent.engine.photoTips).not.toBe(bag);
    expect(clipboardEvent.engine.tipColors).toEqual(expectedColors);
    expect(clipboardEvent.engine.tipColors).not.toBe(colors);

    const applying = test.controller.applyScript();
    await flushMicrotasks();
    expect(port.calls).toHaveLength(1);
    const appliedEvent = port.calls[0]!.events.find(
      (event): event is StudioStroke<AquarelleStrokePayload> =>
        !isAquarelleDryEvent(event)
        && !isAquarellePhotoEvent(event)
        && event.engine.mutationId === 7,
    )!;
    expect(appliedEvent.engine.photoTips).toEqual(expectedBag);
    expect(appliedEvent.engine.tipColors).toEqual(expectedColors);

    // An in-place source mutation can never touch the clipboard or apply copies.
    bag.count = 3;
    bag.spread = 0.9;
    colors[0] = '#000000';
    colors.push('#ffffff');
    expect(clipboardEvent.engine.photoTips).toEqual(expectedBag);
    expect(clipboardEvent.engine.tipColors).toEqual(expectedColors);
    expect(appliedEvent.engine.photoTips).toEqual(expectedBag);
    expect(appliedEvent.engine.tipColors).toEqual(expectedColors);

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
  });
});

describe('Roto script clipboard discard availability port (36.15-07)', () => {
  it('reports Discard unavailable with the exact missing-script reason on an empty clipboard', () => {
    const test = harness();
    expect(test.controller.clipboard.value).toBeNull();
    expect(test.controller.availability.value.canDiscard).toBe(false);
    expect(test.controller.availability.value.discardDisabledReason).toBe('Copy a Roto paint script before discarding it.');
  });

  it('reports Discard available with no reason after a successful copy', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test);
    expect(test.controller.clipboard.value).not.toBeNull();
    expect(test.controller.availability.value.canDiscard).toBe(true);
    expect(test.controller.availability.value.discardDisabledReason).toBeNull();
  });

  it('reports Discard unavailable with the exact busy reason while the controller is busy', async () => {
    const test = harness([stroke(1)]);
    await copyCompletedSource(test);
    expect(test.controller.availability.value.canDiscard).toBe(true);

    const navigating = test.controller.prepareNavigation(9);
    expect(test.controller.availability.value.busy).toBe(true);
    expect(test.controller.availability.value.canDiscard).toBe(false);
    expect(test.controller.availability.value.discardDisabledReason).toBe('Finish the current script operation before discarding.');

    await expect(navigating).resolves.toBe(true);
    test.controller.completeNavigation();
    expect(test.controller.availability.value.canDiscard).toBe(true);
    expect(test.controller.availability.value.discardDisabledReason).toBeNull();
  });

  it('exposes canDiscard and discardDisabledReason on the typed availability contract', () => {
    const test = harness();
    const availability: RotoScriptActionAvailability = test.controller.availability.value;
    const canDiscard: boolean = availability.canDiscard;
    const discardDisabledReason: string | null = availability.discardDisabledReason;
    expect(typeof canDiscard).toBe('boolean');
    expect(discardDisabledReason === null || typeof discardDisabledReason === 'string').toBe(true);
    expect(typeof availability.canCopy).toBe('boolean');
    expect(typeof availability.canApply).toBe('boolean');
    expect(availability.copyDisabledReason === null || typeof availability.copyDisabledReason === 'string').toBe(true);
    expect(availability.applyDisabledReason === null || typeof availability.applyDisabledReason === 'string').toBe(true);
  });

  // 52.1 quick — Apply enqueues the whole burst up front (the engine's
  // scripted-coalescing drain paces it, so Apply paints in fast multi-stroke
  // bursts) and reports per-brush progress until the last completion lands.
  describe('apply burst', () => {
    it('enqueues the whole burst up front and tracks progress to completion', async () => {
      const test = harness([stroke(1), stroke(2)]);
      await copyCompletedSource(test, [1, 2]);
      test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });

      const applying = test.controller.applyScript();
      await flushMicrotasks();
      expect(test.submitted).toHaveLength(2);
      expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
      expect(test.controller.getAcceptedTarget(test.engine, 100)?.publishPixels).toBe(false);
      expect(test.controller.getAcceptedTarget(test.engine, 101)?.publishPixels).toBe(true);

      let resolved: boolean | null = null;
      void applying.then((value) => { resolved = value; });
      test.controller.observeCompletedMutation(test.engine, completion(100));
      await flushMicrotasks();
      expect(resolved).toBeNull();
      expect(test.controller.applyProgress.value).toEqual({ completed: 1, total: 2 });
      expect(test.controller.status.value).toBe('Applying 1/2');

      test.controller.observeCompletedMutation(test.engine, completion(101));
      await expect(applying).resolves.toBe(true);
      expect(resolved).toBe(true);
      expect(test.controller.status.value).toBe('Applied 2');
      expect(test.controller.applyProgress.value).toBeNull();
    });

    it('waits out the in-flight burst on cancel', async () => {
      const test = harness([stroke(1), stroke(2)]);
      await copyCompletedSource(test, [1, 2]);
      test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });

      const applying = test.controller.applyScript();
      await flushMicrotasks();
      expect(test.submitted).toHaveLength(2);
      test.controller.observeCompletedMutation(test.engine, completion(100));
      test.controller.cancelApply();
      test.controller.observeCompletedMutation(test.engine, completion(101));

      await expect(applying).resolves.toBe(false);
      expect(test.controller.error.value?.code).toBe('apply-cancelled');
      expect(test.controller.applyProgress.value).toBeNull();
    });

    it('closes as failed after the in-flight brushes drain when an enqueue throws mid-burst', async () => {
      const test = harness([stroke(1), stroke(2)]);
      await copyCompletedSource(test, [1, 2]);
      test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-8', appFrame: 8 });
      test.engine.enqueueRecordedStroke.mockImplementationOnce((group) => {
        test.submitted.push(group);
        return 100;
      }).mockImplementationOnce(() => { throw new Error('burst failure'); });

      const applying = test.controller.applyScript();
      await flushMicrotasks();
      expect(test.submitted).toHaveLength(1);
      test.controller.observeCompletedMutation(test.engine, completion(100));

      await expect(applying).resolves.toBe(false);
      expect(test.controller.error.value?.code).toBe('apply-partial-failure');
      expect(test.controller.error.value?.message).toBe('Apply Script stopped after 1 of 2 brushes: burst failure');
      expect(test.controller.error.value?.cause).toBe('burst failure');
    });
  });
});

/**
 * quick-260922-al1 (Task 1, STEP 0 — EVIDENCE at the plan base bbc36e03).
 *
 * The brief's cross-layer design rests on two APPLY-path properties. These legs
 * were written and RUN before any production edit of this plan; their verdicts
 * are recorded in 260922-al1-RED-EVIDENCE.json. Both are expected GREEN at HEAD
 * (the research refuted the recon's "origin-layer gate" premise) — a green leg
 * is a REGRESSION GUARD, never manufactured into a failure.
 *
 * L2 — the destination is resolved fresh at apply time and is the CURRENT
 * layer's key; the clipboard never consults the script's origin layer, and the
 * origin survives only as provenance metadata on the reusable clipboard.
 * L3a — a destination that cannot accept the Action fails closed with
 * `apply-empty-target-failed`, and nothing is enqueued.
 */
describe('quick-260922-al1 apply-path evidence (L2 cross-layer / L3a refusal)', () => {
  it('L2: a Layer-1 Action applies to a Layer-2 key resolved fresh at apply time', async () => {
    const test = harness([stroke(1), stroke(2)]);
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-1', keyId: 'layer-1-key', appFrame: 4 });
    await copyCompletedSource(test, [1, 2]);
    const originProvenanceLayerId = test.controller.clipboard.value?.provenance.layerId;

    test.setSource({ selectionKind: 'real-key', layerId: 'layer-2', keyId: 'layer-2-key', appFrame: 12 });
    test.setPrepareTarget(async (current) => ({ keyId: current.keyId ?? 'unused', appFrame: current.appFrame }));

    const applying = test.controller.applyScript();
    await flushMicrotasks();

    expect(test.submitted).toHaveLength(2);
    expect(test.controller.getAcceptedTarget(test.engine, 100)).toMatchObject({ keyId: 'layer-2-key', appFrame: 12, publishPixels: false });
    expect(test.controller.getAcceptedTarget(test.engine, 101)).toMatchObject({ keyId: 'layer-2-key', appFrame: 12, publishPixels: true });
    test.controller.observeCompletedMutation(test.engine, completion(100));
    test.controller.observeCompletedMutation(test.engine, completion(101));

    await expect(applying).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied 2');
    expect(test.flushSourcePublication).toHaveBeenCalledWith(12);
    // The origin layer is cosmetic: it stays on the reusable clipboard record
    // while the committed destination is the CURRENT layer.
    expect(originProvenanceLayerId).toBe('layer-1');
  });

  it('L3a: an incompatible destination refuses with apply-empty-target-failed and changes nothing', async () => {
    const test = harness([stroke(1)]);
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-1', keyId: 'layer-1-key', appFrame: 4 });
    await copyCompletedSource(test);
    const copied = test.controller.clipboard.value;
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-1', keyId: 'layer-1-key', appFrame: 5 });
    test.setPrepareTarget(async () => null);

    await expect(test.controller.applyScript()).resolves.toBe(false);

    expect(test.controller.error.value?.code).toBe('apply-empty-target-failed');
    expect(test.controller.status.value).toBe('Failed');
    expect(test.submitted).toHaveLength(0);
    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();
    expect(test.controller.clipboard.value).toBe(copied);
  });
});

/**
 * quick-260922-al1 (Task 3) — the filter is PRESENTATION-ONLY, pinned against
 * the real selection machinery and the real apply destination.
 *
 * The brief's design point 4 asks for proof that narrowing the rendered list by
 * origin layer cannot reach into selection or into where an Action lands. The
 * whole risk is a filter that leaks past the view, so the pins below drive the
 * real `createRotoScriptLibraryController` and the real clipboard controller —
 * never a stub of either — and the source-shape leg pins the absence of the
 * filter symbol from both controllers.
 */
const SCOPE_ORIGIN_LAYER_ID = 'layer-1';
const SCOPE_CURRENT_LAYER_ID = 'layer-2';
const SCOPE_HIDDEN_SCRIPT_ID = '123e4567-e89b-42d3-a456-426614174000';
const SCOPE_VISIBLE_SCRIPT_ID = '223e4567-e89b-42d3-a456-426614174000';
const SCOPE_WEBP = 'data:image/webp;base64,UklGRhIAAABXRUJQVlA4TAUAAAAvAAAAAAA=';

const librarySource = readFileSync(fileURLToPath(new URL('./physicsPaintRotoScriptLibrary.ts', import.meta.url)), 'utf8');
const clipboardSource = readFileSync(fileURLToPath(new URL('./physicsPaintRotoScriptClipboard.ts', import.meta.url)), 'utf8');
const scriptsPanelSource = readFileSync(fileURLToPath(new URL('../view/PhysicsPaintScriptsPanel.tsx', import.meta.url)), 'utf8');
const clipboardControllerHookSource = readFileSync(fileURLToPath(new URL('../hooks/useRotoScriptClipboardController.ts', import.meta.url)), 'utf8');

function scopeLibraryRow(id: string, name: string, layerId: string, layerName: string) {
  return {
    id,
    revision: `rev-${id}`,
    integritySha256: 'a'.repeat(64),
    name,
    createdAt: '2026-07-16T12:00:00Z',
    updatedAt: '2026-07-16T12:00:00Z',
    source: {
      projectName: 'Project', layerId, layerName, sourceFrame: 4, displayFrame: 4, width: 1600, height: 900,
      background: { background: 'white' as const, grainStrength: 0 },
    },
    thumbnail: { mimeType: 'image/webp' as const, width: 1, height: 1, quality: 0.8, dataUrl: 'data:image/webp;base64,UklGRgQAAABXRUJQ' },
    brushCount: 1,
  };
}

function scopeLibraryHarness() {
  const rows = [
    scopeLibraryRow(SCOPE_HIDDEN_SCRIPT_ID, 'Origin-layer Action', SCOPE_ORIGIN_LAYER_ID, 'Layer 1'),
    scopeLibraryRow(SCOPE_VISIBLE_SCRIPT_ID, 'Current-layer Action', SCOPE_CURRENT_LAYER_ID, 'Layer 2'),
  ];
  // 261027-klx: watercolor is the only persistable script body — the old
  // `createPersistedRotoScript` engine-1 builder is gone.
  const persisted = new Map(rows.map((row) => [row.id, serializeAquarelleRotoScript({
    id: row.id, name: row.name, createdAt: row.createdAt, updatedAt: row.updatedAt, source: row.source,
    thumbnail: { ...row.thumbnail, dataUrl: SCOPE_WEBP },
    events: [aquarelleStrokeEvent(1, 1)],
  })]));
  const launch = scopeLibraryHarnessContext();
  const request = vi.fn(async (input: PhysicPaintScriptLibraryRequest): Promise<PhysicPaintScriptLibraryResult> => ({
    operationId: input.operationId, kind: input.kind, ok: true, rows, skippedInvalidCount: 0, diagnostics: [],
    ...(input.kind === 'load' ? { script: persisted.get(input.scriptId) } : {}),
  }));
  const capture: RotoScriptPersistenceCapture = {
    script: { provenance: { sessionId: 's', layerId: SCOPE_CURRENT_LAYER_ID, sourceFrame: 4 }, sourceFrame: 4, sourceDisplayFrame: 4, sourceRevision: 1, brushes: [] },
    scriptAlphaCanvas: {} as HTMLCanvasElement,
  };
  const controller = createRotoScriptLibraryController({
    request,
    capturePersistence: vi.fn(async () => capture),
    captureThumbnail: vi.fn(async () => ({ mimeType: 'image/webp' as const, width: 1, height: 1, quality: 0.8, dataUrl: SCOPE_WEBP })),
    replaceClipboard: vi.fn(() => RotoScriptClipboardReplacementOutcome.Replaced),
    getLaunchContext: () => launch,
    log: vi.fn(),
    publishScriptScope: vi.fn(),
  });
  return { controller, rows };
}

describe('quick-260922-al1 the layer filter is presentation-only (drift-proof pins)', () => {
  it('filterScriptRows mutates neither the array nor any row, and keeps identity for All', () => {
    const rows = [
      scopeLibraryRow(SCOPE_HIDDEN_SCRIPT_ID, 'Origin-layer Action', SCOPE_ORIGIN_LAYER_ID, 'Layer 1'),
      scopeLibraryRow(SCOPE_VISIBLE_SCRIPT_ID, 'Current-layer Action', SCOPE_CURRENT_LAYER_ID, 'Layer 2'),
    ];
    const snapshot = JSON.parse(JSON.stringify(rows));
    // Frozen inputs turn any in-place write into a strict-mode TypeError, so this
    // is a real mutation probe rather than a comparison that could share refs.
    for (const row of rows) Object.freeze(row);
    Object.freeze(rows);

    expect(filterScriptRows(rows, 'all')).toBe(rows);
    const narrowed = filterScriptRows(rows, SCOPE_CURRENT_LAYER_ID);
    expect(narrowed).toEqual([rows[1]]);
    expect(narrowed[0]).toBe(rows[1]);
    expect(rows).toEqual(snapshot);
  });

  it('hides the selected Action without disturbing selectedId, selected or selectability', async () => {
    const test = scopeLibraryHarness();
    await test.controller.updateProjectContext(scopeLibraryHarnessContext());
    expect(test.controller.rows.value.map((row) => row.id)).toEqual([SCOPE_HIDDEN_SCRIPT_ID, SCOPE_VISIBLE_SCRIPT_ID]);

    test.controller.select(SCOPE_HIDDEN_SCRIPT_ID);
    expect(test.controller.selectedId.value).toBe(SCOPE_HIDDEN_SCRIPT_ID);

    // The current layer's scope hides the origin-layer Action...
    const visible = filterScriptRows(test.controller.rows.value, SCOPE_CURRENT_LAYER_ID);
    expect(visible.map((row) => row.id)).toEqual([SCOPE_VISIBLE_SCRIPT_ID]);

    // ...and the controller is untouched by that: the selection survives, and a
    // row the filter hides stays selectable because `select` validates against
    // the UNFILTERED rows.
    expect(test.controller.selectedId.value).toBe(SCOPE_HIDDEN_SCRIPT_ID);
    expect(test.controller.selected.value?.id).toBe(SCOPE_HIDDEN_SCRIPT_ID);
    test.controller.select(SCOPE_VISIBLE_SCRIPT_ID);
    test.controller.select(SCOPE_HIDDEN_SCRIPT_ID);
    expect(test.controller.selectedId.value).toBe(SCOPE_HIDDEN_SCRIPT_ID);
  });

  it('still loads a hidden Action, because activateAndLoad reads the unfiltered rows', async () => {
    const test = scopeLibraryHarness();
    await test.controller.updateProjectContext(scopeLibraryHarnessContext());
    test.controller.select(SCOPE_HIDDEN_SCRIPT_ID);
    expect(filterScriptRows(test.controller.rows.value, SCOPE_CURRENT_LAYER_ID).map((row) => row.id)).toEqual([SCOPE_VISIBLE_SCRIPT_ID]);

    await expect(test.controller.activateAndLoad(SCOPE_HIDDEN_SCRIPT_ID)).resolves.toBe(true);
    expect(test.controller.status.value).toContain('Origin-layer Action');
  });

  it('applies to the CURRENT layer target, never the origin layer, whatever the scope hides', async () => {
    // The scope hides the origin-layer Action; the clipboard still resolves its
    // destination from the LIVE source at apply time. An incompatible current
    // target is REFUSED — it is never silently redirected to the origin layer.
    const incompatible = harness([]);
    incompatible.setSource({ selectionKind: 'real-key', layerId: SCOPE_CURRENT_LAYER_ID, keyId: 'current-key', appFrame: 9 });
    // CR-02: Copy reads the CURRENT frame's record, so paint frame 9 itself.
    recordFrameStrokes(9, [stroke(1)]);
    await copyCompletedSource(incompatible);
    incompatible.setSource({ selectionKind: 'real-key', layerId: SCOPE_CURRENT_LAYER_ID, keyId: 'current-key', appFrame: 10 });
    incompatible.setPrepareTarget(async () => null);
    await expect(incompatible.controller.applyScript()).resolves.toBe(false);
    expect(incompatible.controller.error.value?.code).toBe('apply-empty-target-failed');
    expect(incompatible.submitted).toHaveLength(0);

    // With an accepting target, the committed destination is the CURRENT
    // layer's key at the live playhead — one brush on `current-key`, never the
    // Action's origin.
    const compatible = harness([stroke(1)]);
    compatible.setSource({ selectionKind: 'real-key', layerId: SCOPE_ORIGIN_LAYER_ID, keyId: 'origin-key', appFrame: 4 });
    await copyCompletedSource(compatible, [1]);
    compatible.setSource({ selectionKind: 'real-key', layerId: SCOPE_CURRENT_LAYER_ID, keyId: 'current-key', appFrame: 10 });
    compatible.setPrepareTarget(async (current) => ({ keyId: current.keyId ?? 'unused', appFrame: current.appFrame }));
    const applying = compatible.controller.applyScript();
    await flushMicrotasks();
    expect(compatible.submitted).toHaveLength(1);
    expect(compatible.controller.getAcceptedTarget(compatible.engine, 100)).toMatchObject({ keyId: 'current-key', appFrame: 10 });
    compatible.controller.observeCompletedMutation(compatible.engine, completion(100));
    await expect(applying).resolves.toBe(true);
    expect(compatible.controller.status.value).toBe('Applied 1');
  });

  it('PIN: neither controller knows the filter exists — it lives in the panel, never in the machinery', () => {
    expect(scriptsPanelSource).toContain('filterScriptRows(');
    // The library knows the scope model only through the `'all'` sentinel it
    // needs for its own signal's initial value — one import, no filtering. The
    // clipboard is not allowed to know the module at all.
    expect(librarySource.split('physicsPaintRotoScriptScope').length - 1).toBe(1);
    expect(librarySource).toContain("import { ROTO_SCRIPT_SCOPE_ALL } from './physicsPaintRotoScriptScope';");
    for (const [name, source] of [['physicsPaintRotoScriptLibrary.ts', librarySource], ['physicsPaintRotoScriptClipboard.ts', clipboardSource]] as const) {
      expect(source, `${name} must not narrow its rows`).not.toContain('filterScriptRows');
      expect(source, `${name} must not build scope entries`).not.toContain('buildScriptScopeEntries');
      expect(source, `${name} must not resolve provenance`).not.toContain('resolveScriptProvenance');
    }
    expect(clipboardSource).not.toContain('physicsPaintRotoScriptScope');
    // Every selection and lookup reads the unfiltered source of truth.
    expect(librarySource).toContain('select: (id) => { if (rows.peek().some((row) => row.id === id)) selectedId.value = id; }');
    expect(librarySource).toContain('const selected = computed(() => rows.value.find((row) => row.id === selectedId.value) ?? null);');
    expect(librarySource).toContain('const row = rows.peek().find((candidate) => candidate.id === id);');
  });

  it('PIN: the refusal is a surfacing change only — codes and operation errors are untouched', () => {
    for (const code of ['copy-drain-failed', 'copy-source-invalidated', 'apply-empty-target-failed', 'apply-enqueue-failed', 'apply-cancelled', 'apply-partial-failure', 'apply-invalidated']) {
      expect(clipboardSource).toContain(`'${code}'`);
    }
    expect(clipboardSource).toContain("'Apply Script could not prepare the physical destination'");
    expect(clipboardSource).toContain("'Apply Script could not prepare the destination as an accepted physical Roto key.'");
    expect(clipboardSource).not.toContain('buildRotoScriptApplyRefusalMessage');
  });
});

// 260925-iy6 UAT round 6 ("no work, no log, fail in silent"): the engine's `|| 0`
// round-trip (serializeProject / loadProjectData) stamps `diffusionFrames: 0` on
// every restored stroke. normalizeLogicalBrushes routed those into the previous
// group's `continuations`, and the schema then rejected the group (a continuation
// must carry a positive count). Only positive counts are continuations.
describe('normalizeLogicalBrushes continuation membership', () => {
  it('drops a zero-diffusion phantom instead of filing it as a continuation', () => {
    const groups = normalizeLogicalBrushes([
      stroke(1),
      { ...stroke(2), points: [], diffusionFrames: 0 },
      { ...stroke(3), points: [], diffusionFrames: 4 },
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].continuations).toHaveLength(1);
    expect(groups[0].continuations?.[0].diffusionFrames).toBe(4);
  });
});

function scopeLibraryHarnessContext(): PhysicPaintLaunchContext {
  return {
    operationId: 'launch', layerId: SCOPE_CURRENT_LAYER_ID, layerName: 'Layer 2', startFrame: 4, width: 1600, height: 900,
    project: {
      name: 'Project', saved: true, contextId: 'context-1', scriptScope: 'all',
      layers: [{ id: SCOPE_ORIGIN_LAYER_ID, name: 'Layer 1' }, { id: SCOPE_CURRENT_LAYER_ID, name: 'Layer 2' }],
    },
  };
}

// 261022-pim Task 2: Alt+click delete re-bakes through the SAME Apply path.
// applyCurrentScript captures the live recorded strokes (no clipboard) and
// dispatches through the shared aquarelle branch, so bake, progress, publish
// and status are byte-identical to Apply Script.
describe('261022-pim applyCurrentScript', () => {
  function recordLiveAquarelle(mutationId: number, playFrame = 4): void {
    const live: AquarelleStroke = {
      tool: 'brush',
      color: '#123456',
      params: { size: 8, water: 50, load: 50, flow: 50, bleed: 50, dry: 50, edge: 50, granulation: 50 },
      brushId: 'wc/round-medium',
      points: [
        { x: 0.1, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
        { x: 0.14, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
      ],
      mutationId,
      timestamp: mutationId,
      playFrame,
    };
    recordAquarelleStroke(mutationId, live);
  }

  it('applies the live capture without touching the clipboard', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(11), stroke(12)], { applyAquarelleEvents: port.applyAquarelleEvents });
    recordLiveAquarelle(11);
    recordLiveAquarelle(12);

    const applying = test.controller.applyCurrentScript();
    test.controller.observeCompletedMutation(test.engine, completion(11));
    test.controller.observeCompletedMutation(test.engine, completion(12));
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    const strokeEvents = port.calls[0]!.events.filter((event) => !isAquarelleDryEvent(event));
    expect(strokeEvents).toHaveLength(2);
    expect(test.controller.clipboard.value).toBeNull();
    expect(test.controller.hasCopiedScript.value).toBe(false);

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied');
  });

  it('the capture skips a deleted stroke without falling back to engine-1', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(21), stroke(22)], { applyAquarelleEvents: port.applyAquarelleEvents });
    recordLiveAquarelle(21);
    recordLiveAquarelle(22);
    expect(deleteAquarelleStrokeFromScript(21)).toBe(true);

    const applying = test.controller.applyCurrentScript();
    test.controller.observeCompletedMutation(test.engine, completion(21));
    test.controller.observeCompletedMutation(test.engine, completion(22));
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    const strokeEvents = port.calls[0]!.events.filter((event) => !isAquarelleDryEvent(event));
    expect(strokeEvents).toHaveLength(1);
    expect((strokeEvents[0] as unknown as { engine: { mutationId?: number } }).engine.mutationId).toBe(22);
    // The engine-1 brush burst never runs — the deleted guide is not repainted.
    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
  });

  it('progress is the shared pill seeded 0/N and cleared after the bake', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(31)], { applyAquarelleEvents: port.applyAquarelleEvents });
    recordLiveAquarelle(31);

    const applying = test.controller.applyCurrentScript();
    test.controller.observeCompletedMutation(test.engine, completion(31));
    await flushMicrotasks(20);

    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 1 });
    expect(test.controller.status.value).toBe('Applying 0/1');

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.applyProgress.value).toBeNull();
  });

  it('refuses without an aquarelle apply port and leaves the pill untouched', async () => {
    const test = harness([stroke(41)], {});
    recordLiveAquarelle(41);
    const applying = test.controller.applyCurrentScript();
    test.controller.observeCompletedMutation(test.engine, completion(41));
    await flushMicrotasks(20);
    expect(await applying).toBe(false);
    expect(test.controller.applyProgress.value).toBeNull();
    expect(test.controller.clipboard.value).toBeNull();
  });
});

// 261022-pim second-delete fix: the delete re-bake dispatches the RECORDED
// timeline directly. No engine capture, no clipboard — a completed Apply may
// have refreshed the display and dropped the guide strokes, and a second
// delete must still work.
describe('261022-pim applyAquarelleTimeline', () => {
  it('dispatches the given events without capturing the engine or clipboard', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(1)], { applyAquarelleEvents: port.applyAquarelleEvents });
    const events: AquarellePayloadEvent[] = [
      aquarelleStrokeEvent(51, 500),
      createDryEvent(2, 501),
      aquarelleStrokeEvent(52, 600),
    ];

    const applying = test.controller.applyAquarelleTimeline(events);
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    expect(port.calls[0]!.events).toHaveLength(3);
    expect(test.controller.clipboard.value).toBeNull();
    // The live guide strokes were never consulted (and never re-enqueued).
    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied');
    // The live recorded events must stay mutable: the dispatch freezes its own
    // clone, and a later measured-cuisson patch writes the live object.
    expect(Object.isFrozen(events[0])).toBe(false);
    expect(Object.isFrozen(events[2])).toBe(false);
  });

  it('an empty timeline stays on the aquarelle path and bakes a blank sheet', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(1)], { applyAquarelleEvents: port.applyAquarelleEvents });

    const applying = test.controller.applyAquarelleTimeline([]);
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    expect(port.calls[0]!.events).toHaveLength(0);
    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied');
  });

  it('drives the shared progress pill from the timeline stroke count', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(1)], { applyAquarelleEvents: port.applyAquarelleEvents });

    const applying = test.controller.applyAquarelleTimeline([
      aquarelleStrokeEvent(61, 700),
      aquarelleStrokeEvent(62, 800),
    ]);
    await flushMicrotasks(20);

    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    expect(test.controller.status.value).toBe('Applying 0/2');

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.applyProgress.value).toBeNull();
  });

  // dup-hidden-marker-divergence: visibility is a RENDER property, never a
  // composition edit. The applied script keeps EVERY event at its recorded
  // slot — the replay's window table and sample ticks derive from the full
  // list, so dropping a hidden event re-times every stroke after it (the
  // #10-hides-#11 bug). The engine suppresses the hidden stroke's own
  // deposit at its feed seam; Dry stays a sheet action.
  it('keeps a hidden stroke at its recorded slot in the applied script', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(1)], { applyAquarelleEvents: port.applyAquarelleEvents });
    const events: AquarellePayloadEvent[] = [
      aquarelleStrokeEvent(71, 500),
      hiddenAquarelleStrokeEvent(72, 510),
      createDryEvent(2, 520),
      aquarelleStrokeEvent(73, 530),
    ];

    const applying = test.controller.applyAquarelleTimeline(events);
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    const dispatched = port.calls[0]!.events;
    // Every event survives, in recorded order — the hidden stroke keeps its
    // positional slot and its marker; the engine never paints it.
    expect(dispatched).toHaveLength(4);
    expect(strokeMutationIds(dispatched)).toEqual([71, 72, 73]);
    expect(isAquarelleDryEvent(dispatched[2]!)).toBe(true);
    expect((dispatched[1] as { engine: { hidden?: true } }).engine.hidden).toBe(true);
    expect((dispatched[0] as { engine: { hidden?: true } }).engine.hidden).toBeUndefined();
    // The full timeline the caller fed in stays untouched (and mutable).
    expect(events).toHaveLength(4);
    expect(Object.isFrozen(events[1])).toBe(false);

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
  });
});

// ---------------------------------------------------------------------------
// dup-hidden-marker-divergence (work item a): a failed aquarelle apply must
// name WHY. The base capsule sentence stays; the engine/bake reason rides the
// operation error's cause; the raw objects go to the log. The FIRST report
// wins — the Studio publish closure names its precise refusal branch, then
// the controller's generic 'publish-refused' fills the same callback and must
// never overwrite it.
// ---------------------------------------------------------------------------
describe('dup-hidden-marker-divergence — aquarelle apply failure reason', () => {
  it('keeps the capsule sentence and appends the bake failure reason and its cause', async () => {
    const bakeCause = new Error('aquarelle bake produce failed (output frame 0): encode exploded');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const test = harness([stroke(1)], {
        applyAquarelleEvents: async (input) => {
          input.onFailure?.({ stage: 'bake', reason: 'failed', cause: bakeCause });
          return false;
        },
      });

      const ok = await test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(91, 950)]);

      expect(ok).toBe(false);
      expect(test.controller.status.value).toBe('Failed');
      expect(test.controller.error.value?.code).toBe('apply-partial-failure');
      expect(test.controller.error.value?.message).toBe(
        'Apply Script could not paint the aquarelle wash.: bake failed: aquarelle bake produce failed (output frame 0): encode exploded',
      );
      expect(test.controller.error.value?.cause).toBe(
        'bake failed: aquarelle bake produce failed (output frame 0): encode exploded',
      );
      // The raw cause goes to the log, not the pill.
      expect(warn).toHaveBeenCalledWith('[aquarelle-apply] bake failed', bakeCause);
    } finally {
      warn.mockRestore();
    }
  });

  it('reports a cancelled bake without a cause', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const test = harness([stroke(1)], {
        applyAquarelleEvents: async (input) => {
          input.onFailure?.({ stage: 'bake', reason: 'cancelled' });
          return false;
        },
      });

      const ok = await test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(92, 951)]);

      expect(ok).toBe(false);
      expect(test.controller.error.value?.message).toBe(
        'Apply Script could not paint the aquarelle wash.: bake cancelled',
      );
      expect(warn).toHaveBeenCalledWith('[aquarelle-apply] bake cancelled', '');
    } finally {
      warn.mockRestore();
    }
  });

  it('keeps the bare capsule sentence when the port reports no reason', async () => {
    const test = harness([stroke(1)], { applyAquarelleEvents: async () => false });

    const ok = await test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(93, 952)]);

    expect(ok).toBe(false);
    expect(test.controller.error.value?.message).toBe(
      'Apply Script could not paint the aquarelle wash.',
    );
    expect(test.controller.error.value?.cause).toBeUndefined();
  });

  it('first failure report wins — a later generic report never overwrites the precise one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const test = harness([stroke(1)], {
        applyAquarelleEvents: async (input) => {
          // The Studio publish closure names its precise branch first, then
          // the controller's generic fallback fills the same callback.
          input.onFailure?.({ stage: 'publish', reason: 'durable-base-unknown' });
          input.onFailure?.({ stage: 'publish', reason: 'publish-refused' });
          return false;
        },
      });

      const ok = await test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(94, 953)]);

      expect(ok).toBe(false);
      expect(test.controller.error.value?.message).toBe(
        'Apply Script could not paint the aquarelle wash.: publish durable-base-unknown',
      );
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith('[aquarelle-apply] publish durable-base-unknown', '');
    } finally {
      warn.mockRestore();
    }
  });
});

// 261026 axis 1 (watercolor-loop-render-split): on a group occurrence the
// publish key is the LIFECYCLE target (the override key, or the source key the
// route creates a new override from) while the mounted projection cell stays
// the underlying SOURCE key. The async currency guard must compare the
// projection identity, and the aquarelle port must receive the durable base.
describe('261026 axis 1 lifecycle-aware script target', () => {
  it('accepts an override target when the mounted projection source is unchanged', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(1)], { applyAquarelleEvents: port.applyAquarelleEvents });
    // 261031-qps (Quick B): the base travels as the authority RESULT — a kind
    // plus bytes — never as a key id the publish re-reads later.
    const durableBaseBytes = new Uint8Array([1, 2, 3]);
    test.setPrepareTarget(async () => ({
      keyId: 'override-key',
      appFrame: 4,
      sourceKeyId: 'key-4',
      durableBaseKind: 'pixels' as const,
      durableBaseBytes,
    }));

    const applying = test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(81, 900)]);
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    expect(port.calls[0]!.target).toMatchObject({
      keyId: 'override-key',
      appFrame: 4,
      sourceKeyId: 'key-4',
      durableBaseKind: 'pixels',
      durableBaseBytes,
    });

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied');
  });

  it('still refuses when the mounted projection source changes while the target resolves', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(1)], { applyAquarelleEvents: port.applyAquarelleEvents });
    test.setPrepareTarget(async () => {
      test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-5', appFrame: 4 });
      return { keyId: 'override-key', appFrame: 4, sourceKeyId: 'key-4', durableBaseKind: 'pixels' as const };
    });

    await expect(test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(82, 901)])).resolves.toBe(false);
    expect(port.calls).toHaveLength(0);
    expect(test.controller.error.value?.code).toBe('apply-empty-target-failed');
  });

  it('keeps replace semantics for an ordinary target (no durable base)', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(1)], { applyAquarelleEvents: port.applyAquarelleEvents });
    test.setPrepareTarget(async () => ({ keyId: 'key-4', appFrame: 4 }));

    const applying = test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(83, 902)]);
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    expect(port.calls[0]!.target.durableBaseBytes).toBeUndefined();
    expect(port.calls[0]!.target.durableBaseKind).toBeUndefined();

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
  });
});

// 261022-ujp: the capture projection follows the LIVE payload timeline, so a
// stroke stack step survives Apply Script (and Save). The captured brush set
// only decides WHICH strokes are projected; their order comes from the
// timeline, Dry included at its exact position.
describe('261022-ujp aquarelle capture order', () => {
  function recordLiveReorderStroke(mutationId: number, playFrame = 4): void {
    const live: AquarelleStroke = {
      tool: 'brush',
      color: '#123456',
      params: { size: 8, water: 50, load: 50, flow: 50, bleed: 50, dry: 50, edge: 50, granulation: 50 },
      brushId: 'wc/round-medium',
      points: [
        { x: 0.1, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
        { x: 0.14, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
      ],
      mutationId,
      timestamp: mutationId,
      playFrame,
    };
    recordAquarelleStroke(mutationId, live);
  }

  it('a reordered timeline survives the capture projection', async () => {
    const port = gatedAquarellePort();
    // Engine-1 groups stay in the ORIGINAL acceptance order — the projection
    // must not inherit it.
    const test = harness([stroke(61), stroke(62)], { applyAquarelleEvents: port.applyAquarelleEvents });
    recordLiveReorderStroke(61);
    recordLiveReorderStroke(62);
    expect(sendAquarelleStrokeBackwardInScript(62)).toBe(true);

    const applying = test.controller.applyCurrentScript();
    test.controller.observeCompletedMutation(test.engine, completion(61));
    test.controller.observeCompletedMutation(test.engine, completion(62));
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    const strokeIds = port.calls[0]!.events.flatMap((event) =>
      'kind' in event ? [] : [(event.engine as { mutationId?: number }).mutationId],
    );
    expect(strokeIds).toEqual([62, 61]);

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
  });

  it('Dry keeps its timeline position in the projection', async () => {
    const port = gatedAquarellePort();
    const test = harness([stroke(71), stroke(72)], { applyAquarelleEvents: port.applyAquarelleEvents });
    recordLiveReorderStroke(71);
    emitAquarelleDry(500);
    recordLiveReorderStroke(72);
    expect(sendAquarelleStrokeBackwardInScript(72)).toBe(true);

    const applying = test.controller.applyCurrentScript();
    test.controller.observeCompletedMutation(test.engine, completion(71));
    test.controller.observeCompletedMutation(test.engine, completion(72));
    await flushMicrotasks(20);

    expect(port.calls).toHaveLength(1);
    const projected = port.calls[0]!.events.map((event) =>
      isAquarelleDryEvent(event)
        ? 'dry'
        : isAquarellePhotoEvent(event)
          ? 'photo'
          : (event.engine as { mutationId?: number }).mutationId,
    );
    expect(projected).toEqual([72, 'dry', 71]);

    port.resolve(true);
    await expect(applying).resolves.toBe(true);
  });
});

// Quick 261023-cxc: Duplicate's script path dispatches a PROVIDED script (the
// captured source key) at the current source through the shared apply seam. No
// clipboard read, no clipboard write — the transient script lives only in the
// duplicate sequence's closure.
describe('261023-cxc applyProvidedScript', () => {
  function providedScript(): RotoPaintScript {
    return {
      provenance: { sessionId: 'duplicate-source', layerId: 'source-layer', sourceFrame: 4 },
      sourceFrame: 4,
      sourceDisplayFrame: 4,
      sourceRevision: 0,
      brushes: [{ primary: stroke(301, 12), continuations: [] }],
    };
  }

  it('dispatches a provided brush script at the current source and leaves the clipboard null', async () => {
    const test = harness([stroke(1)]);

    const applying = test.controller.applyProvidedScript(providedScript());
    await flushMicrotasks(20);

    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(1);
    expect(test.controller.clipboard.value).toBeNull();
    expect(test.controller.hasCopiedScript.value).toBe(false);

    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(true);
    expect(test.controller.status.value).toBe('Applied 1');
  });

  it('prepares the physical target for the current source before enqueueing', async () => {
    const test = harness([stroke(1)]);
    const prepareTarget = vi.fn(async (current: RotoScriptSourceSnapshot) => ({ keyId: current.keyId ?? 'prepared', appFrame: current.appFrame }));
    test.setPrepareTarget(prepareTarget);

    const applying = test.controller.applyProvidedScript(providedScript());
    await flushMicrotasks(20);

    expect(prepareTarget).toHaveBeenCalledTimes(1);
    expect(prepareTarget).toHaveBeenCalledWith({ selectionKind: 'real-key', layerId: null, keyId: 'key-4', appFrame: 4 });

    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(applying).resolves.toBe(true);
  });

  it('returns false for a generated-interpolation source without enqueueing', async () => {
    const test = harness([stroke(1)]);
    test.setSource({ selectionKind: 'generated-interpolation', layerId: null, keyId: null, appFrame: 4 });

    await expect(test.controller.applyProvidedScript(providedScript())).resolves.toBe(false);

    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();
    expect(test.controller.clipboard.value).toBeNull();
  });

  it('returns false while another apply is busy', async () => {
    const test = harness([stroke(1)]);

    const first = test.controller.applyProvidedScript(providedScript());
    await flushMicrotasks(20);
    expect(test.controller.applying.value).toBe(true);

    await expect(test.controller.applyProvidedScript(providedScript())).resolves.toBe(false);
    expect(test.engine.enqueueRecordedStroke).toHaveBeenCalledTimes(1);

    test.controller.observeCompletedMutation(test.engine, completion(100));
    await expect(first).resolves.toBe(true);
  });

  it('returns false without enqueueing when the target cannot be prepared', async () => {
    const test = harness([stroke(1)]);
    test.setPrepareTarget(async () => null);

    await expect(test.controller.applyProvidedScript(providedScript())).resolves.toBe(false);

    expect(test.engine.enqueueRecordedStroke).not.toHaveBeenCalled();
  });

  it('exposes the live source snapshot signal', () => {
    const test = harness();
    expect(test.controller.source.value).toEqual({ selectionKind: 'real-key', layerId: null, keyId: 'key-4', appFrame: 4 });

    test.setSource({ selectionKind: 'real-key', layerId: 'layer-2', keyId: 'key-9', appFrame: 9 });
    expect(test.controller.source.value).toEqual({ selectionKind: 'real-key', layerId: 'layer-2', keyId: 'key-9', appFrame: 9 });
  });
});

// 261026-nvq: Save Script used to persist only the engine-1 alpha canvas —
// for a Water color key that is the invisible guide proxies, never the wash.
// The host's live aquarelle sheet rides the capture in-memory only (the
// persisted schema is untouched) and is attached ONLY when the capture is an
// aquarelle script. The sheet must be read eagerly: it is frame-scoped and the
// frame change that suspends the drain would clear it.
describe('261026-nvq persistence aquarelle sheet seam', () => {
  function recordSaveStroke(mutationId: number, playFrame = 4): void {
    const live: AquarelleStroke = {
      tool: 'brush',
      color: '#123456',
      params: { size: 8, water: 50, load: 50, flow: 50, bleed: 50, dry: 50, edge: 50, granulation: 50 },
      brushId: 'wc/round-medium',
      points: [
        { x: 0.1, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
        { x: 0.14, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
      ],
      mutationId,
      timestamp: mutationId,
      playFrame,
    };
    recordAquarelleStroke(mutationId, live);
  }

  function fakeCanvas(id: string): HTMLCanvasElement {
    return { id } as unknown as HTMLCanvasElement;
  }

  // The record registry is module-level and shared with the other suites.
  afterEach(() => { purgeAllAquarelleKeyScripts(); });

  it('attaches the live sheet to an all-aquarelle capture, keeping the engine canvas', async () => {
    purgeAllAquarelleKeyScripts();
    const sheet = fakeCanvas('sheet');
    const engineAlpha = fakeCanvas('engine-alpha');
    const test = harness([stroke(901)], { captureAquarelleCanvas: () => sheet });
    recordSaveStroke(901);
    Object.assign(test.engine, { copyLiveAlphaCanvas: vi.fn(() => engineAlpha) });
    test.controller.observeCompletedMutation(test.engine, completion(901));

    const capture = await test.controller.captureScriptForPersistence();

    // Dry events from earlier suites survive the registry purge by design.
    expect(capture?.script.aquarelleEvents?.filter((event) => !isAquarelleDryEvent(event))).toHaveLength(1);
    expect(capture?.aquarelleAlphaCanvas).toBe(sheet);
    // The engine-1 canvas stays exactly as today — only the thumbnail source
    // choice changes for aquarelle saves.
    expect(capture?.scriptAlphaCanvas).toBe(engineAlpha);
  });

  it('a blank sheet (port returns null) leaves aquarelleAlphaCanvas undefined', async () => {
    purgeAllAquarelleKeyScripts();
    const engineAlpha = fakeCanvas('engine-alpha');
    const test = harness([stroke(902)], { captureAquarelleCanvas: () => null });
    recordSaveStroke(902);
    Object.assign(test.engine, { copyLiveAlphaCanvas: vi.fn(() => engineAlpha) });
    test.controller.observeCompletedMutation(test.engine, completion(902));

    const capture = await test.controller.captureScriptForPersistence();

    expect(capture?.script.aquarelleEvents?.filter((event) => !isAquarelleDryEvent(event))).toHaveLength(1);
    expect(capture?.aquarelleAlphaCanvas).toBeUndefined();
    expect(capture?.scriptAlphaCanvas).toBe(engineAlpha);
  });

  // CR-02 retarget: a "mixed key" can no longer exist — membership comes from
  // the frame's record, so a ledger stroke that was never recorded on this frame
  // is simply not part of the script. Every captured brush is record-backed by
  // construction, so the sheet rides whenever the host supplied one.
  it('excludes a ledger stroke that has no record on the current frame', async () => {
    purgeAllAquarelleKeyScripts();
    const sheet = fakeCanvas('sheet');
    const test = harness([stroke(903)], { captureAquarelleCanvas: () => sheet });
    Object.assign(test.engine, { copyLiveAlphaCanvas: vi.fn(() => fakeCanvas('engine-alpha')) });
    // 904 reached the session ledger but was never recorded on this frame.
    test.setStrokes([stroke(903), stroke(904)]);
    recordSaveStroke(903);
    test.controller.observeCompletedMutation(test.engine, completion(903));
    test.controller.observeCompletedMutation(test.engine, completion(904));

    const capture = await test.controller.captureScriptForPersistence();

    expect(strokeMutationIds(capture?.script.aquarelleEvents)).toEqual([903]);
    expect(capture?.script.brushes.map((group) => group.primary.mutationId)).toEqual([903]);
    expect(capture?.aquarelleAlphaCanvas).toBe(sheet);
  });

  it('reads the sheet eagerly, before the drain suspends', async () => {
    purgeAllAquarelleKeyScripts();
    const sheet = fakeCanvas('sheet');
    let liveSheet: HTMLCanvasElement | null = sheet;
    const captureAquarelleCanvas = vi.fn(() => liveSheet);
    const test = harness([stroke(905)], { captureAquarelleCanvas });
    recordSaveStroke(905);
    Object.assign(test.engine, { copyLiveAlphaCanvas: vi.fn(() => fakeCanvas('engine-alpha')) });

    const promise = test.controller.captureScriptForPersistence();
    // A frame change clears the live sheet while the drain is still waiting —
    // the captured copy must already exist.
    liveSheet = null;
    test.controller.observeCompletedMutation(test.engine, completion(905));

    const capture = await promise;
    expect(captureAquarelleCanvas).toHaveBeenCalledTimes(1);
    expect(capture?.aquarelleAlphaCanvas).toBe(sheet);
  });
});

/**
 * quick 261027-klx CR-02 — the session ledger is NOT a script source.
 *
 * Copy/Save read the CURRENT FRAME's watercolor record:
 *   - navigating away must not leave Copy enabled on an unpainted frame,
 *   - the capture must carry only that frame's strokes,
 *   - a restored key (restore seeds the record, never the ledger) is copyable,
 *   - a track switch replaces the record truth (no cross-track capture),
 *   - Trash purges the record and disables Copy.
 */
describe('261027-klx CR-02 frame-scoped capture', () => {
  it('CR-02a: navigating to an unpainted frame disables Copy and captures nothing', async () => {
    const test = harness([stroke(1)]);
    expect(test.controller.availability.value.canCopy).toBe(true);

    test.setSource({ selectionKind: 'real-key', layerId: null, keyId: 'key-9', appFrame: 9 });

    expect(test.controller.availability.value.canCopy).toBe(false);
    expect(test.controller.availability.value.copyDisabledReason).toMatch(/Paint at least one brush/);
    await expect(test.controller.copyScript()).resolves.toBe(false);
    await expect(test.controller.captureScriptForPersistence()).resolves.toBeNull();
    expect(test.controller.clipboard.value).toBeNull();
  });

  it('CR-02a2: Copy carries only the current frame, never the session ledger', async () => {
    const test = harness([stroke(1)]);
    recordFrameStrokes(9, [stroke(2)]);
    test.setStrokes([stroke(1), stroke(2)]);

    await copyCompletedSource(test, [1, 2]);

    const copied = test.controller.clipboard.value;
    expect(copied?.sourceFrame).toBe(4);
    expect(copied?.brushes.map((group) => group.primary.mutationId)).toEqual([1]);
    expect(strokeMutationIds(copied?.aquarelleEvents)).toEqual([1]);
  });

  it('CR-02b: a restored key is copyable and Save captures its restored script', async () => {
    const test = harness([]);
    Object.assign(test.engine, { copyLiveAlphaCanvas: vi.fn(() => ({ id: 'engine-alpha' } as unknown as HTMLCanvasElement)) });
    // A reopen seeds the RECORD timeline only — the ledger is never replayed,
    // so a ledger read left every restored key looking empty.
    restoreAquarelleRecordTimeline([
      aquarelleStrokeEvent(501, 1000, 4),
      createDryEvent(3, 1001),
      aquarelleStrokeEvent(502, 1200, 4),
    ]);
    expect(test.controller.availability.value.canCopy).toBe(true);

    const capture = await test.controller.captureScriptForPersistence();

    expect(capture?.script.sourceFrame).toBe(4);
    expect(strokeMutationIds(capture?.script.aquarelleEvents)).toEqual([501, 502]);
    expect(capture?.script.brushes.map((group) => group.primary.mutationId)).toEqual([501, 502]);
  });

  it('CR-02c: a track switch replaces the frame truth — no cross-track capture', async () => {
    const test = harness([stroke(1)]);
    expect(test.controller.availability.value.canCopy).toBe(true);

    // Switching tracks hydrates that track's snapshot, which replaces the record
    // timeline; the session ledger still holds the previous track's stroke.
    restoreAquarelleRecordTimeline([aquarelleStrokeEvent(701, 2000, 4)]);
    await copyCompletedSource(test, [1]);
    expect(test.controller.clipboard.value?.brushes.map((group) => group.primary.mutationId)).toEqual([701]);

    // A switch to an unpainted track leaves nothing to copy.
    restoreAquarelleRecordTimeline([]);
    expect(test.controller.availability.value.canCopy).toBe(false);
    await expect(test.controller.captureScriptForPersistence()).resolves.toBeNull();
  });

  it('CR-02d: Trash clears the rail script and disables Copy', async () => {
    const test = harness([stroke(1)]);
    expect(test.controller.availability.value.canCopy).toBe(true);

    // The real Trash path: the clear-all purge behind the confirmed clear.
    expect(purgeAllAquarelleKeyScripts()).toBeGreaterThan(0);

    expect(test.controller.availability.value.canCopy).toBe(false);
    await expect(test.controller.copyScript()).resolves.toBe(false);
    await expect(test.controller.captureScriptForPersistence()).resolves.toBeNull();
  });
});

// ============================================================
//  quick 261124-0l5 — Apply on the clipboard path PASTES.
//
//  The aquarelle branch records the copied strokes on the destination
//  key first (the paste port) and bakes THAT recorded timeline, so the
//  key owns a Living Script and every later replay reproduces the
//  first paint. Commit rides a successful bake; a failed/throwing bake
//  rolls the script back. Every other apply entry point stays raster-
//  only (opt-in).
// ============================================================

type PasteApplyInput = Parameters<NonNullable<RotoScriptClipboardControllerPorts['pasteAquarelleScript']>>[0];

/** Session timeline DISTINCT from the clipboard's: fresh ids + one Dry. */
function pasteSessionEvents(): AquarellePayloadEvent[] {
  return [
    aquarelleStrokeEvent(207, 2000),
    createDryEvent(3, 2001),
    aquarelleStrokeEvent(208, 2200),
  ];
}

function pasteSessionSpy() {
  const commit = vi.fn();
  const rollback = vi.fn();
  const session = { events: pasteSessionEvents(), commit, rollback };
  const calls: PasteApplyInput[] = [];
  return {
    session,
    calls,
    pasteAquarelleScript: (input: PasteApplyInput) => {
      calls.push(input);
      return session;
    },
  };
}

/** The exact replay projection the bake must receive for a pasted timeline. */
function projectedPasteEvents(events: readonly AquarellePayloadEvent[]): AquarellePayloadEvent[] {
  return events.map((event) => (
    isAquarelleDryEvent(event)
      ? { ...event }
      : isAquarellePhotoEvent(event)
        ? { ...event, transform: { ...event.transform } }
        : withAquarelleReplayGrid(event)
  ));
}

describe('261124-0l5 Apply pastes the copied script', () => {
  it('pastes once, bakes the session timeline grid-projected, then commits once', async () => {
    const bake = gatedAquarellePort();
    const paste = pasteSessionSpy();
    const test = harness([], {
      applyAquarelleEvents: bake.applyAquarelleEvents,
      pasteAquarelleScript: paste.pasteAquarelleScript,
    });
    expect(test.controller.replaceClipboardFromPersisted(aquarellePersistedScript()))
      .toBe(RotoScriptClipboardReplacementOutcome.Replaced);
    const clipboardScript = test.controller.clipboard.value!;
    const clipboardEvents = clipboardScript.aquarelleEvents!;

    const applying = test.controller.applyScript('wet', { paste: true });
    await flushMicrotasks();

    // ONE paste call, fed the clipboard's OWN array (never a clone).
    expect(paste.calls).toHaveLength(1);
    expect(paste.calls[0]!.events).toBe(clipboardEvents);
    expect(paste.calls[0]!.target).toMatchObject({ keyId: 'key-4', appFrame: 4 });

    // The bake reads the SESSION's recorded timeline — never the clipboard's.
    expect(bake.calls).toHaveLength(1);
    const baked = bake.calls[0]!;
    expect(baked.events).not.toBe(clipboardEvents);
    expect(baked.events).toEqual(projectedPasteEvents(paste.session.events));
    for (let index = 0; index < paste.session.events.length; index += 1) {
      // Every event is a FRESH object (replace-never-mutate projection).
      expect(baked.events[index]).not.toBe(paste.session.events[index]);
    }
    expect(baked.settle).toBe('wet');
    // The pill counts the SESSION's stroke events (Dry excluded).
    expect(test.controller.applyProgress.value).toEqual({ completed: 0, total: 2 });
    expect(test.controller.status.value).toBe('Applying 0/2');
    expect(paste.session.commit).not.toHaveBeenCalled();
    expect(paste.session.rollback).not.toHaveBeenCalled();

    bake.resolve(true);
    await expect(applying).resolves.toBe(true);
    expect(paste.session.commit).toHaveBeenCalledOnce();
    expect(paste.session.rollback).not.toHaveBeenCalled();
    expect(test.controller.status.value).toBe('Applied');
  });

  it('a failed bake rolls the paste back exactly once and never commits', async () => {
    const bake = gatedAquarellePort();
    const paste = pasteSessionSpy();
    const test = harness([], {
      applyAquarelleEvents: bake.applyAquarelleEvents,
      pasteAquarelleScript: paste.pasteAquarelleScript,
    });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    const applying = test.controller.applyScript('wet', { paste: true });
    await flushMicrotasks();
    bake.resolve(false);
    await expect(applying).resolves.toBe(false);

    expect(paste.session.rollback).toHaveBeenCalledOnce();
    expect(paste.session.commit).not.toHaveBeenCalled();
    expect(test.controller.status.value).toBe('Failed');
  });

  it('a throwing bake rolls the paste back exactly once and resolves false', async () => {
    const paste = pasteSessionSpy();
    const test = harness([], {
      applyAquarelleEvents: async () => { throw new Error('bake exploded'); },
      pasteAquarelleScript: paste.pasteAquarelleScript,
    });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    await expect(test.controller.applyScript('wet', { paste: true })).resolves.toBe(false);

    expect(paste.session.rollback).toHaveBeenCalledOnce();
    expect(paste.session.commit).not.toHaveBeenCalled();
    expect(test.controller.status.value).toBe('Failed');
  });

  it('refuses a paste opt-in without a paste port: no bake, Failed, busy released', async () => {
    const bake = gatedAquarellePort();
    const test = harness([], { applyAquarelleEvents: bake.applyAquarelleEvents });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    await expect(test.controller.applyScript('wet', { paste: true })).resolves.toBe(false);

    expect(bake.calls).toHaveLength(0);
    expect(test.controller.status.value).toBe('Failed');
    expect(test.controller.error.value).not.toBeNull();
    expect(test.controller.applying.value).toBe(false);
    expect(test.controller.mutationLocked.value).toBe(false);
  });

  it('refuses when the paste port returns null: no bake, Failed, busy released', async () => {
    const bake = gatedAquarellePort();
    const test = harness([], {
      applyAquarelleEvents: bake.applyAquarelleEvents,
      pasteAquarelleScript: () => null,
    });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    await expect(test.controller.applyScript('wet', { paste: true })).resolves.toBe(false);

    expect(bake.calls).toHaveLength(0);
    expect(test.controller.status.value).toBe('Failed');
    expect(test.controller.error.value).not.toBeNull();
    expect(test.controller.applying.value).toBe(false);
    expect(test.controller.mutationLocked.value).toBe(false);
  });

  it('never pastes from any other apply entry point (opt-in only)', async () => {
    const bake = gatedAquarellePort();
    const paste = pasteSessionSpy();
    const test = harness([stroke(1)], {
      applyAquarelleEvents: bake.applyAquarelleEvents,
      pasteAquarelleScript: paste.pasteAquarelleScript,
    });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());

    const plain = test.controller.applyScript();
    await flushMicrotasks();
    bake.resolve(true);
    await expect(plain).resolves.toBe(true);
    expect(paste.calls).toHaveLength(0);

    await expect(test.controller.applyScript('wet')).resolves.toBe(true);
    expect(paste.calls).toHaveLength(0);

    await expect(test.controller.applyAquarelleTimeline([aquarelleStrokeEvent(51, 500)])).resolves.toBe(true);
    expect(paste.calls).toHaveLength(0);

    // The live-capture re-bake (delete / Rebake) never pastes either.
    const current = test.controller.applyCurrentScript();
    test.controller.observeCompletedMutation(test.engine, completion(1));
    await flushMicrotasks(20);
    await expect(current).resolves.toBe(true);
    expect(paste.calls).toHaveLength(0);

    // Load + Apply to Frame dispatches `applyScript()` with no options.
    test.setSource({ selectionKind: 'real-key', layerId: 'layer-a', keyId: 'key-8', appFrame: 8 });
    const preparation = test.controller.prepareScriptLoadAndApply();
    expect(preparation).not.toBeNull();
    expect(test.controller.replaceClipboardFromPersisted(aquarellePersistedScript(), preparation!))
      .toBe(RotoScriptClipboardReplacementOutcome.Replaced);
    await expect(test.controller.applyPreparedScript(preparation!)).resolves.toBe(true);
    expect(paste.calls).toHaveLength(0);
  });

  it('never writes the clipboard back and never mutates the paste input events', async () => {
    const bake = gatedAquarellePort();
    const paste = pasteSessionSpy();
    const test = harness([], {
      applyAquarelleEvents: bake.applyAquarelleEvents,
      pasteAquarelleScript: paste.pasteAquarelleScript,
    });
    test.controller.replaceClipboardFromPersisted(aquarellePersistedScript());
    const clipboardScript = test.controller.clipboard.value!;
    const clipboardEvents = clipboardScript.aquarelleEvents!;
    const snapshot = JSON.parse(JSON.stringify(clipboardEvents));

    const applying = test.controller.applyScript('wet', { paste: true });
    await flushMicrotasks();
    bake.resolve(true);
    await expect(applying).resolves.toBe(true);

    // No write-back: same script object, same event array, same event refs.
    expect(test.controller.clipboard.value).toBe(clipboardScript);
    expect(clipboardScript.aquarelleEvents).toBe(clipboardEvents);
    for (let index = 0; index < clipboardEvents.length; index += 1) {
      expect(paste.calls[0]!.events[index]).toBe(clipboardEvents[index]);
      expect(JSON.parse(JSON.stringify(clipboardEvents[index]))).toEqual(snapshot[index]);
    }
  });

  it('PIN: the controller hook forwards pasteAquarelleScript through the live ports ref', () => {
    expect(clipboardControllerHookSource).toContain(
      'pasteAquarelleScript: (input) => portsRef.current.pasteAquarelleScript?.(input) ?? null,',
    );
  });
});
