import { testWebpBytes } from '../../../testUtils/testWebpBytes';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_LIGHT, DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import type {
  PhysicPaintRotoPhysicalDocument,
  PhysicPaintRotoPhysicalRenderSource,
} from '../roto/physicsPaintRotoPhysicalModel';
import {
  lightCacheTerm,
  recordsAsRuntimeFrames,
  rejectRotoLoopPlaceholderSource,
  resolveRotoCompletedGroupPaintTarget,
  resolveRotoLivePixelIdentityKey,
  routeRotoPhysicalPaintFrame,
  shouldReloadRotoFrameAfterFailedCapture,
} from './useRotoFramePersistenceCoordinator';

// Phase 43 Plan 09 Task 3: the frame persistence/cache coordinator explicitly
// rejects the 'loop-placeholder' render-source variant — no durable-cache
// write, no persisted metadata, no cache ownership for that frame (D-28,
// audit finding 6). The never-fallback arm keeps a future render-source
// variant a compile-time error at this consumer (Pitfall 7 convention).

const coordinatorSource = readFileSync(
  fileURLToPath(new URL('./useRotoFramePersistenceCoordinator.ts', import.meta.url)),
  'utf8',
);

const realSource: PhysicPaintRotoPhysicalRenderSource = {
  kind: 'real',
  layerId: 'layer-1',
  appFrame: 4,
  keyId: 'key-4',
  contentRevision: 'rev-1',
  cacheRevision: 'rev-1:real:key-4',
  renderedFrame: { frameIndex: 0, appFrame: 4, bytes: testWebpBytes('cmVhbA==') },
};

const generatedSource: PhysicPaintRotoPhysicalRenderSource = {
  kind: 'generated',
  layerId: 'layer-1',
  appFrame: 5,
  leftKeyId: 'key-4',
  rightKeyId: 'key-9',
  interpolationMode: 'duplicate',
  contentRevision: 'rev-1',
  cacheRevision: 'rev-1:generated:duplicate:key-4:key-9:5',
  renderedFrame: { frameIndex: 0, appFrame: 5, bytes: testWebpBytes('Z2VuZXJhdGVk') },
};

const placeholderSource: PhysicPaintRotoPhysicalRenderSource = {
  kind: 'loop-placeholder',
  layerId: 'layer-1',
  appFrame: 6,
  loopId: 'loop-1',
  placementStart: 2,
  sourceKeyIds: ['key-4', 'missing-1'],
  missingSourceKeyIds: ['missing-1'],
};

describe('Roto frame persistence coordinator launch publication', () => {
  it('publishes only the cursor through the active launch without degrading the carried document', () => {
    // 45-06 Task 2: the launch IS the v1.0 document — publishCurrentDocument
    // writes only startFrame; the removed envelope encoder and the
    // cachedRotoFrames write are gone from the coordinator.
    expect(coordinatorSource).not.toContain('encodeRotoPhysicalLaunchDocument');
    expect(coordinatorSource).not.toContain('cachedRotoFrames: frames');
    expect(coordinatorSource).toContain('? { ...current, startFrame: document.cursorAppFrame }');
    // 64-19: the tolerant projection now requires the document light beside the
    // document (the frame cache fingerprint carries the light term).
    expect(coordinatorSource).toContain('recordsAsRuntimeFrames(document, light, tuning)');
  });
});

describe('Roto frame persistence coordinator loop-placeholder rejection (D-28, audit finding 6)', () => {
  it('rejects the placeholder variant from the cache pathway — zero durable-cache writes are possible for that frame', () => {
    expect(rejectRotoLoopPlaceholderSource(placeholderSource)).toBeNull();
    expect(rejectRotoLoopPlaceholderSource(null)).toBeNull();
  });

  it('passes real and generated render sources through by reference', () => {
    expect(rejectRotoLoopPlaceholderSource(realSource)).toBe(realSource);
    expect(rejectRotoLoopPlaceholderSource(generatedSource)).toBe(generatedSource);
  });

  it('never-fallback: a future unknown render-source variant is a hard error, never silent content', () => {
    const forged = { kind: 'future-variant', layerId: 'layer-1', appFrame: 7 } as unknown as PhysicPaintRotoPhysicalRenderSource;
    expect(() => rejectRotoLoopPlaceholderSource(forged)).toThrow(/Unhandled Roto physical render-source kind/);
  });

  it('routes the reference/cache lookup through the explicit rejection arm', () => {
    expect(coordinatorSource).toContain('rejectRotoLoopPlaceholderSource(');
    expect(coordinatorSource).toContain("case 'loop-placeholder':");
  });
});

describe('261027-gh9c/gh9e Trash clears the painted cache', () => {
  it('blanks the key payload at commit time, evicting the display cache first', () => {
    const start = coordinatorSource.indexOf('const writeBlankKeyPayload = useCallback(');
    expect(start, 'blank writer seam').toBeGreaterThan(-1);
    const end = coordinatorSource.indexOf('const clearCurrentFrame', start);
    const body = coordinatorSource.slice(start, end);
    expect(body).toContain('livePixelTransactionsRef.current.invalidate(');
    // No cached handle may serve the old pixels while the blank is in flight.
    expect(body).toContain('confirmedFramesRef.current.delete(appFrame);');
    expect(body).toContain('reference.clearCachedRotoReferenceUrl();');
    expect(body).toContain('buildBlankRotoFrame(size.width, size.height, appFrame)');
    // The blank commit resolves the content revision AT COMMIT TIME and pins
    // the owning track: a revision captured before the async encode was
    // rejected as stale, which left the painted cache in place.
    expect(body).toContain(
      'upsertCachedFrame(blank, true, undefined, undefined, launch.layerId, undefined, launch.operationId, inputRef.current.getBackgroundMetadata(), keyId, undefined, trackId)',
    );
    expect(body, 'no click-time revision is passed to the blank commit').not.toContain('keyId, contentRevision)');
    // 261027-gh9e: one retry with a freshly resolved revision.
    expect(body).toContain('if (!ok && attempt === 0) commitBlank(1);');
  });

  it('keeps a by-frame fallback for a key the selection guards refuse', () => {
    const start = coordinatorSource.indexOf('const forceClearFrame = useCallback(');
    expect(start, 'force clear seam').toBeGreaterThan(-1);
    const end = coordinatorSource.indexOf('const snapshotLivePixels', start);
    const body = coordinatorSource.slice(start, end);
    expect(body).toContain('getRotoRealKeyRecordByAppFrame(');
    expect(body).toContain('writeBlankKeyPayload(record.keyId, appFrame, size, trackId, launch);');
  });
});

type CowRange = Readonly<{ start: number; endExclusive: number }>;
type CowGroup = Readonly<{
  groupId: string;
  placementStart: number;
  orderedSourceKeyIds: readonly string[];
  originalEndExclusive: number;
  visibleRanges: readonly CowRange[];
  frameOverrides: readonly Readonly<{ appFrame: number; keyId: string }>[];
  syncState: 'synchronized' | 'modified';
}>;

type CowState = Readonly<{
  groups: readonly CowGroup[];
  rasterBytes: Readonly<Record<string, string>>;
}>;

function mergeCowFrame(ranges: readonly CowRange[], appFrame: number): readonly CowRange[] {
  const normalized = [...ranges, { start: appFrame, endExclusive: appFrame + 1 }]
    .sort((left, right) => left.start - right.start);
  const merged: CowRange[] = [];
  for (const range of normalized) {
    const prior = merged[merged.length - 1];
    if (prior && prior.endExclusive >= range.start) {
      merged[merged.length - 1] = Object.freeze({
        start: prior.start,
        endExclusive: Math.max(prior.endExclusive, range.endExclusive),
      });
    } else {
      merged.push(Object.freeze({ ...range }));
    }
  }
  return Object.freeze(merged);
}

function paintControlledGroupFrame(
  state: CowState,
  groupId: string,
  appFrame: number,
  nextBytes: string,
  allocateKeyId: () => string,
): CowState {
  const group = state.groups.find((candidate) => candidate.groupId === groupId);
  if (!group) throw new Error(`Unknown Group ${groupId}`);
  const cycleLength = group.orderedSourceKeyIds.length;
  const cycleOffset = (appFrame - group.placementStart) % cycleLength;
  if (cycleOffset < 0) throw new Error('Frame precedes Group placement');
  const phaseAppFrame = group.placementStart + cycleOffset;
  const existingOverride = group.frameOverrides.find((override) => (
    (override.appFrame - group.placementStart) % cycleLength === cycleOffset
  ));
  const sourceKeyId = group.orderedSourceKeyIds[cycleOffset];
  const overrideKeyId = existingOverride?.keyId ?? allocateKeyId();
  if (!(sourceKeyId in state.rasterBytes)) throw new Error(`Missing source ${sourceKeyId}`);
  const affectedAppFrames: number[] = [];
  for (let frame = phaseAppFrame; frame < group.originalEndExclusive; frame += cycleLength) {
    affectedAppFrames.push(frame);
  }

  const nextGroup: CowGroup = Object.freeze({
    ...group,
    visibleRanges: affectedAppFrames.reduce(mergeCowFrame, group.visibleRanges),
    frameOverrides: Object.freeze([
      ...group.frameOverrides.filter((override) => override.keyId !== overrideKeyId),
      Object.freeze({ appFrame: phaseAppFrame, keyId: overrideKeyId }),
    ]),
    syncState: 'modified',
  });
  return Object.freeze({
    groups: Object.freeze(state.groups.map((candidate) => candidate.groupId === groupId ? nextGroup : candidate)),
    rasterBytes: Object.freeze({
      ...state.rasterBytes,
      [overrideKeyId]: nextBytes,
    }),
  });
}

function resolveControlledGroupBytes(state: CowState, groupId: string, appFrame: number): string {
  const group = state.groups.find((candidate) => candidate.groupId === groupId);
  if (!group) throw new Error(`Unknown Group ${groupId}`);
  const cycleLength = group.orderedSourceKeyIds.length;
  const cycleOffset = (appFrame - group.placementStart) % cycleLength;
  const override = group.frameOverrides.find((candidate) => (
    (candidate.appFrame - group.placementStart) % cycleLength === cycleOffset
  ));
  const keyId = override?.keyId ?? group.orderedSourceKeyIds[cycleOffset];
  return state.rasterBytes[keyId];
}

function routedPaintDocument(options: { gapFrame?: number; ambiguous?: boolean } = {}): PhysicPaintRotoPhysicalDocument {
  const records = [
    {
      kind: 'real-key' as const,
      keyId: 'source-A',
      appFrame: 0,
      payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('QQ==') },
    },
    {
      kind: 'real-key' as const,
      keyId: 'source-B',
      appFrame: 2,
      payload: { frameIndex: 0, appFrame: 2, bytes: testWebpBytes('Qg==') },
    },
    {
      kind: 'real-key' as const,
      keyId: 'ordinary-8',
      appFrame: 8,
      payload: { frameIndex: 0, appFrame: 8, bytes: testWebpBytes('Tw==') },
    },
  ];
  const groupOverrideRecords = [{
    kind: 'real-key' as const,
    keyId: 'override-5',
    appFrame: 2,
    payload: { frameIndex: 0, appFrame: 2, bytes: testWebpBytes('Vg==') },
  }];
  const visibleRanges = options.gapFrame === undefined
    ? [{ start: 0, endExclusive: 6 }]
    : options.gapFrame === 4
      ? [
          { start: 0, endExclusive: 1 },
          { start: 2, endExclusive: 4 },
          { start: 5, endExclusive: 6 },
        ]
      : [
          { start: 0, endExclusive: options.gapFrame },
          { start: options.gapFrame + 1, endExclusive: 6 },
        ];
  const group = {
    loopId: 'group-1',
    placementStart: 0,
    sourceKeyIds: ['source-A', 'source-B'],
    repeat: 2 as const,
    mode: 'progressive' as const,
    syncState: 'modified' as const,
    provenanceState: 'attached' as const,
    phaseOrigin: 0,
    originalEndExclusive: 6,
    visibleRanges,
    frameOverrides: [{ appFrame: 2, keyId: 'override-5' }],
  };
  const loopClips = options.ambiguous
    ? [group, { ...group, loopId: 'group-2', frameOverrides: [] }]
    : [group];
  return {
    capacity: 12,
    realKeyRecords: records,
    groupOverrideRecords,
    interpolation: { enabled: false, mode: 'duplicate' },
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: 0,
    revision: 'accepted-revision',
    loopClips,
    incomingInterpolationBreakKeyIds: ['source-B'],
  };
}

describe('Phase 43.2 completed Group Paint target routing', () => {
  it.each([
    ['source occurrence', 3, 'source-A'],
    ['generated occurrence', 4, undefined],
    ['existing override', 5, 'override-5'],
    ['deleted Group occurrence', 4, undefined],
  ] as const)('does not require a direct occurrence key for a %s', (_label, appFrame, expectedKeyId) => {
    const document = routedPaintDocument(_label === 'deleted Group occurrence' ? { gapFrame: appFrame } : {});

    expect(resolveRotoCompletedGroupPaintTarget(document, appFrame, null)).toEqual({
      kind: 'group-frame',
      groupId: 'group-1',
      appFrame,
      expectedKeyId,
    });
  });

  it('keeps ordinary empty frames on the first-key preparation path', () => {
    expect(resolveRotoCompletedGroupPaintTarget(routedPaintDocument(), 10, null)).toEqual({ kind: 'empty' });
  });
});

describe('Phase 43.2 Group-phase live-pixel identity', () => {
  it('keeps one identity across repeats and after canonical override settlement', () => {
    const before = routedPaintDocument();
    const accepted = {
      ...before,
      loopClips: before.loopClips.map((group) => group.loopId === 'group-1'
        ? { ...group, frameOverrides: [{ appFrame: 2, keyId: 'override-5' }] }
        : group),
    };

    expect(resolveRotoLivePixelIdentityKey(before, 2)).toBe('group:group-1:phase:2');
    expect(resolveRotoLivePixelIdentityKey(before, 5)).toBe('group:group-1:phase:2');
    expect(resolveRotoLivePixelIdentityKey(accepted, 2)).toBe('group:group-1:phase:2');
    expect(resolveRotoLivePixelIdentityKey(accepted, 5)).toBe('group:group-1:phase:2');
    expect(resolveRotoLivePixelIdentityKey(before, 8)).toBe('ordinary-8');
  });

  it('fails closed for empty, unresolved, and ambiguous targets', () => {
    expect(resolveRotoLivePixelIdentityKey(routedPaintDocument(), 10)).toBeNull();
    expect(resolveRotoLivePixelIdentityKey({
      ...routedPaintDocument(),
      realKeyRecords: routedPaintDocument().realKeyRecords.filter((record) => record.keyId !== 'source-B'),
    }, 3)).toBeNull();
    expect(resolveRotoLivePixelIdentityKey(routedPaintDocument({ ambiguous: true }), 3)).toBeNull();
  });
});

describe('Phase 43.2 production Paint target routing', () => {
  const renderedPayload = {
    frameIndex: 0,
    appFrame: 8,
    bytes: testWebpBytes('UEFJTlQ='),
  };

  it('keeps an ordinary unique real key on the direct payload path', async () => {
    const updateOrdinaryKey = vi.fn(() => ({ ok: true as const, changed: true, contentRevision: 'next-revision' }));
    const executePhysicalEdit = vi.fn(async () => true);

    const result = await routeRotoPhysicalPaintFrame({
      document: routedPaintDocument(),
      projectContextId: 'project-1',
      layerId: 'layer-1',
      launchOperationId: 'launch-1',
      appFrame: 8,
      expectedKeyId: 'ordinary-8',
      renderedPayload,
      createOverrideKeyId: () => 'unused-override',
    }, { updateOrdinaryKey, executePhysicalEdit });

    expect(result).toEqual({ ok: true, kind: 'ordinary-key', keyId: 'ordinary-8', contentRevision: 'next-revision' });
    expect(updateOrdinaryKey).toHaveBeenCalledOnce();
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it('accepts an ordinary real key whose payload is already committed (changed:false is a benign no-op)', async () => {
    // studio-draft-off-frozen (live capture /tmp/efx-aquarelle-render-split.json):
    // the store reports { ok: true, changed: false } when the compiled payload is
    // content-identical to the stored one (the content-token revision already
    // matches). The parent-side applyCanvas already treats !changed as SUCCESS —
    // only this route converted the benign no-op into a rejection, so every
    // re-bake of an unchanged payload (Draft settle retry, lift-erase racing the
    // settle capture) was refused identically forever: Draft stayed ON and the
    // committed sheet stayed hidden.
    const updateOrdinaryKey = vi.fn(() => ({ ok: true as const, changed: false, contentRevision: 'rev-1' }));
    const executePhysicalEdit = vi.fn(async () => true);

    const result = await routeRotoPhysicalPaintFrame({
      document: routedPaintDocument(),
      projectContextId: 'project-1',
      layerId: 'layer-1',
      launchOperationId: 'launch-1',
      appFrame: 8,
      expectedKeyId: 'ordinary-8',
      renderedPayload,
      createOverrideKeyId: () => 'unused-override',
    }, { updateOrdinaryKey, executePhysicalEdit });

    expect(result).toEqual({ ok: true, kind: 'ordinary-key', keyId: 'ordinary-8', contentRevision: 'rev-1' });
    expect(updateOrdinaryKey).toHaveBeenCalledOnce();
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });

  it.each([
    ['source occurrence', 3, undefined],
    ['generated occurrence', 4, undefined],
    ['existing override', 5, 'override-5'],
    ['deleted Group occurrence', 4, undefined],
  ] as const)('routes a %s through one source-phase COW physical edit', async (_label, appFrame, expectedOverrideKeyId) => {
    const document = routedPaintDocument(_label === 'deleted Group occurrence' ? { gapFrame: appFrame } : {});
    const updateOrdinaryKey = vi.fn();
    const executePhysicalEdit = vi.fn(async () => true);

    const result = await routeRotoPhysicalPaintFrame({
      document,
      projectContextId: 'project-1',
      layerId: 'layer-1',
      launchOperationId: 'launch-1',
      appFrame,
      expectedKeyId: expectedOverrideKeyId,
      renderedPayload: { ...renderedPayload, appFrame },
      createOverrideKeyId: () => `override-${appFrame}-new`,
    }, { updateOrdinaryKey, executePhysicalEdit });

    expect(result).toEqual({ ok: true, kind: 'group-frame', groupId: 'group-1', appFrame });
    expect(updateOrdinaryKey).not.toHaveBeenCalled();
    expect(executePhysicalEdit).toHaveBeenCalledWith(expect.objectContaining({
      operationKind: 'paint-group-frame',
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      groupId: 'group-1',
      appFrame,
      overrideKeyId: expectedOverrideKeyId ?? `override-${appFrame}-new`,
      renderedPayload: expect.objectContaining({ appFrame }),
    }));
  });

  it.each([
    ['stale ordinary identity', routedPaintDocument(), 8, 'wrong-key'],
    ['unresolved Group', { ...routedPaintDocument(), realKeyRecords: routedPaintDocument().realKeyRecords.filter((record) => record.keyId !== 'source-B') }, 3, undefined],
    ['ambiguous Group', routedPaintDocument({ ambiguous: true }), 3, undefined],
    ['placeholder/empty frame', routedPaintDocument(), 10, undefined],
  ] as const)('rejects %s before any raster/cache mutation', async (_label, document, appFrame, expectedKeyId) => {
    const updateOrdinaryKey = vi.fn();
    const executePhysicalEdit = vi.fn(async () => true);

    const result = await routeRotoPhysicalPaintFrame({
      document,
      projectContextId: 'project-1',
      layerId: 'layer-1',
      launchOperationId: 'launch-1',
      appFrame,
      expectedKeyId,
      renderedPayload: { ...renderedPayload, appFrame },
      createOverrideKeyId: () => 'must-not-allocate',
    }, { updateOrdinaryKey, executePhysicalEdit });

    expect(result.ok).toBe(false);
    expect(updateOrdinaryKey).not.toHaveBeenCalled();
    expect(executePhysicalEdit).not.toHaveBeenCalled();
  });
});

describe('Phase 43.2 source-phase copy-on-write persistence contract', () => {
  const sourceBytes = Object.freeze({
    'source-A': 'bytes-A',
    'source-B': 'bytes-B',
  });
  const motionGroup: CowGroup = Object.freeze({
    groupId: 'motion-1',
    placementStart: 0,
    orderedSourceKeyIds: Object.freeze(['source-A', 'source-B']),
    originalEndExclusive: 6,
    visibleRanges: Object.freeze([Object.freeze({ start: 0, endExclusive: 6 })]),
    frameOverrides: Object.freeze([]),
    syncState: 'synchronized',
  });
  const sharingGroup: CowGroup = Object.freeze({
    ...motionGroup,
    groupId: 'motion-2',
    placementStart: 6,
    originalEndExclusive: 12,
    visibleRanges: Object.freeze([Object.freeze({ start: 6, endExclusive: 12 })]),
  });

  it('propagates one repeated source phase while isolating the selected Group', () => {
    const before: CowState = Object.freeze({
      groups: Object.freeze([motionGroup, sharingGroup]),
      rasterBytes: sourceBytes,
    });
    const after = paintControlledGroupFrame(before, 'motion-1', 4, 'painted-frame-4', () => 'override-4');

    expect(resolveControlledGroupBytes(after, 'motion-1', 4)).toBe('painted-frame-4');
    expect(resolveControlledGroupBytes(after, 'motion-1', 0)).toBe('painted-frame-4');
    expect(resolveControlledGroupBytes(after, 'motion-1', 2)).toBe('painted-frame-4');
    expect(resolveControlledGroupBytes(after, 'motion-2', 6)).toBe('bytes-A');
    expect(after.rasterBytes['source-A']).toBe('bytes-A');
    expect(after.groups.find((group) => group.groupId === 'motion-1')).toMatchObject({
      syncState: 'modified',
      frameOverrides: [{ appFrame: 0, keyId: 'override-4' }],
    });
    expect(after.groups.find((group) => group.groupId === 'motion-2')).toBe(sharingGroup);
  });

  it.each([
    { operation: 'Paint', rasterSequence: ['painted-phase'] },
    { operation: 'Paint-over', rasterSequence: ['painted-phase', 'painted-over-phase'] },
    { operation: 'Erase', rasterSequence: ['painted-phase', 'erased-phase'] },
  ])('propagates $operation raster bytes through every repeat of one source phase', ({ rasterSequence }) => {
    let allocations = 0;
    let state: CowState = Object.freeze({
      groups: Object.freeze([motionGroup, sharingGroup]),
      rasterBytes: sourceBytes,
    });
    for (const rasterBytes of rasterSequence) {
      state = paintControlledGroupFrame(state, 'motion-1', 4, rasterBytes, () => {
        allocations += 1;
        return 'override-phase-0';
      });
    }

    const expectedBytes = rasterSequence[rasterSequence.length - 1];
    for (const appFrame of [0, 2, 4]) {
      expect(resolveControlledGroupBytes(state, 'motion-1', appFrame)).toBe(expectedBytes);
    }
    expect(resolveControlledGroupBytes(state, 'motion-2', 6)).toBe('bytes-A');
    expect(state.groups[0].frameOverrides).toEqual([{ appFrame: 0, keyId: 'override-phase-0' }]);
    expect(allocations).toBe(1);
  });

  it('fills every deleted phase gap and reuses one canonical override identity', () => {
    const gapGroup: CowGroup = Object.freeze({
      ...motionGroup,
      visibleRanges: Object.freeze([
        Object.freeze({ start: 1, endExclusive: 2 }),
        Object.freeze({ start: 3, endExclusive: 4 }),
        Object.freeze({ start: 5, endExclusive: 6 }),
      ]),
      syncState: 'modified',
    });
    const before: CowState = Object.freeze({ groups: Object.freeze([gapGroup]), rasterBytes: sourceBytes });
    let allocations = 0;
    const filled = paintControlledGroupFrame(before, 'motion-1', 2, 'filled-gap', () => {
      allocations += 1;
      return 'override-gap-2';
    });
    const repainted = paintControlledGroupFrame(filled, 'motion-1', 2, 'repainted-gap', () => {
      allocations += 1;
      return 'must-not-allocate';
    });

    expect(filled.groups[0].visibleRanges).toEqual([{ start: 0, endExclusive: 6 }]);
    expect(repainted.groups[0].frameOverrides).toEqual([{ appFrame: 0, keyId: 'override-gap-2' }]);
    expect(resolveControlledGroupBytes(repainted, 'motion-1', 0)).toBe('repainted-gap');
    expect(resolveControlledGroupBytes(repainted, 'motion-1', 2)).toBe('repainted-gap');
    expect(resolveControlledGroupBytes(repainted, 'motion-1', 4)).toBe('repainted-gap');
    expect(repainted.groups[0].syncState).toBe('modified');
    expect(allocations).toBe(1);
  });
});

describe('Roto capture robustness — no stale fallback reload (regression-refresh-multi-paint Layer 1)', () => {
  it('never falls back to reloading the frame from the stale cache after a failed/superseded capture', () => {
    // A capture superseded by a mid-sequence revision advance must be dropped
    // (COW: the transaction's identity gate prevents any stale-document commit).
    // The caller must NOT then reload the frame from the stale cache — that
    // re-serves a PARTIAL render over the newer settled base. This helper is the
    // single gate that makes the stale fallback reload impossible to reach.
    expect(shouldReloadRotoFrameAfterFailedCapture()).toBe(false);
  });
});

// 52.2-15 (D-16, sensitivity-map row 4): the delivery retry is scheduled through
// the pilot's bounded-turn queue instead of re-entering the delivery chain
// inline. The hook cannot be mounted here (no preact test renderer is installed
// and no new package may be added), so the scheduler wiring is pinned by
// contract; the retry UNIT stays what plan 10 narrowed — the per-identity
// entry — and the queue changes only who schedules it, never what is sent.
describe('52.2-15 delivery retry scheduler (D-16, sensitivity-map row 4)', () => {
  const flushLivePixelsSource = (() => {
    const start = coordinatorSource.indexOf('const flushLivePixels = useCallback(');
    return start === -1 ? '' : coordinatorSource.slice(start, coordinatorSource.indexOf('const syncCurrentPhysicalDocument', start));
  })();

  it('schedules the retry through the pilot bounded-turn queue', () => {
    expect(coordinatorSource).toContain("import { createFinalizationQueue, type FinalizationQueue } from '../pilot/finalizationQueue';");
    expect(flushLivePixelsSource).toContain('beginFlush()');
    expect(flushLivePixelsSource).toContain('await queue.submit({');
    // A bare inline re-queue is the ad-hoc path this replaces: the retry work
    // must be the queue turn's produce, not a statement in the flush loop.
    expect(flushLivePixelsSource).not.toContain('      queueParentPayload(currentIdentity, failed.payload);\n');
  });

  it('re-schedules only the narrowed per-identity unit — never a whole document payload', () => {
    // The turn's produce re-schedules exactly the failed entry's payload for
    // the re-validated current identity (plan 10's narrowed unit).
    expect(flushLivePixelsSource).toContain('produce: () => queueParentPayload(currentIdentity, failed.payload),');
    expect(flushLivePixelsSource).toContain('failedParentPayloadRef.current.get(key)');
    // No document-wide re-send can hide in the retry: nothing in the retry path
    // projects the runtime frames or the live projection.
    expect(flushLivePixelsSource).not.toContain('latestFramesRef');
    expect(flushLivePixelsSource).not.toContain('pushLiveProjection');
    expect(flushLivePixelsSource).not.toContain('recordsAsRuntimeFrames');
  });

  it('exposes the capture queue as the flush pipeline port (forced drain + interrupt)', () => {
    expect(coordinatorSource).toContain('drainLivePixelQueue');
    expect(coordinatorSource).toContain('interruptLivePixels');
    expect(coordinatorSource).toContain('await livePixelTransactionsRef.current.flush();');
    expect(coordinatorSource).toContain('livePixelTransactionsRef.current.interrupt();');
  });
});

// quick-261109-pwt: the settle effect needs a per-frame pending read that never
// drains the queue — the arm is sampled BEFORE the synchronous destination
// load, so it must be a pure map lookup.
describe('261109-pwt destination pending probe', () => {
  const probeSource = (() => {
    const start = coordinatorSource.indexOf('const hasPendingLivePixelsForFrame = useCallback(');
    return start === -1 ? '' : coordinatorSource.slice(start, coordinatorSource.indexOf('const flushLivePixels = useCallback(', start));
  })();

  it('reads the identity-scoped pending maps without draining or flushing', () => {
    expect(probeSource.length).toBeGreaterThan(0);
    expect(probeSource).toContain('livePixelTransactionsRef.current.hasPending(identity)');
    expect(probeSource).toContain('parentDeliveryRef.current.has(key)');
    expect(probeSource).toContain('parentDeliveryErrorRef.current.has(key)');
    // Read-only: no await, no flush — an arm must never mutate the queue.
    expect(probeSource).not.toContain('await');
    expect(probeSource).not.toContain('.flush(');
  });

  it('exposes the probe on the hook return next to the flush', () => {
    expect(coordinatorSource).toContain('\n    hasPendingLivePixelsForFrame,\n');
  });
});

// 261029-lsr (D-03): the script epoch is stamped SYNCHRONOUSLY at
// `captureLivePixels` entry and re-read from the SAME port at produce and at
// commit. The hook cannot be mounted (no preact test renderer), so the shape is
// pinned by source contract — a stamp taken at commit time, or after the
// capture call, fails here.
describe('261029-lsr script epoch stamp and compare (D-03)', () => {
  const captureLivePixelsSource = (() => {
    const start = coordinatorSource.indexOf('const captureLivePixels = useCallback(');
    return start === -1 ? '' : coordinatorSource.slice(start, coordinatorSource.indexOf('const resolveFrameIdentityInput = useCallback(', start));
  })();

  it('stamps the script epoch before the transaction capture', () => {
    expect(captureLivePixelsSource.length).toBeGreaterThan(0);
    expect(captureLivePixelsSource).toContain('const scriptEpoch = inputRef.current.getScriptEpoch?.();');
    expect(captureLivePixelsSource.indexOf('const scriptEpoch = inputRef.current.getScriptEpoch?.();'))
      .toBeLessThan(captureLivePixelsSource.indexOf('livePixelTransactionsRef.current.capture('));
  });

  it('compares a fresh read of the same port against the stamped epoch', () => {
    const captureCall = captureLivePixelsSource.indexOf('livePixelTransactionsRef.current.capture(');
    const compare = captureLivePixelsSource.indexOf('isStillCurrent: scriptEpoch === undefined');
    expect(compare).toBeGreaterThan(captureCall);
    expect(captureLivePixelsSource).toContain('() => (inputRef.current.getScriptEpoch?.() ?? null) === scriptEpoch');
  });
});

// ============================================================
// 64-19 (CR-01 / MED-17) — the document light is part of the REAL-FRAME
// cache fingerprint.
//
// CR-01: the roto frame cache revision was built from the physical content
// revision plus a PAPER-ONLY term, so a settled wash kept serving pixels baked
// under a superseded light. The light enters the term beside the paper, built
// from the canonical `lightSignature` (never a retyped normalization), and the
// projection functions REQUIRE it so a forgotten call site is a compile error.
// ============================================================
describe('64-19 light term in the real-frame cache fingerprint (CR-01, MED-17)', () => {
  const lightDocument = (): PhysicPaintRotoPhysicalDocument => ({
    capacity: 4,
    realKeyRecords: [{
      kind: 'real-key',
      keyId: 'key-light',
      appFrame: 0,
      payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('QQ==') },
    }],
    groupOverrideRecords: [],
    interpolation: { enabled: false, mode: 'duplicate' },
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: 0,
    revision: 'physical-light',
    loopClips: [],
    incomingInterpolationBreakKeyIds: [],
  });

  it('the term law: absent and the explicit DEFAULT_LIGHT are ONE term, real lights differ', () => {
    // An absent light and the explicit engine default render the SAME pixels —
    // two terms for one picture would rotate the cache for nothing.
    expect(lightCacheTerm(undefined)).toBe(':light:default');
    expect(lightCacheTerm({ ...DEFAULT_LIGHT })).toBe(':light:default');
    const warm = lightCacheTerm({ ...DEFAULT_LIGHT, azimuth: 210 });
    const cool = lightCacheTerm({ ...DEFAULT_LIGHT, azimuth: 40 });
    expect(warm).not.toBe(cool);
  });

  it('two lights rotate the real-frame revision; the same light twice is the identical revision', () => {
    const document = lightDocument();
    // `cacheRevision` rides the runtime frame but is not declared on the
    // transport type — read it through a narrow cast (same idiom as the
    // launch-pack fixture).
    const revisionOf = (frames: ReturnType<typeof recordsAsRuntimeFrames>): string =>
      (frames[0] as { cacheRevision?: string }).cacheRevision ?? '';
    const warm = recordsAsRuntimeFrames(document, { ...DEFAULT_LIGHT, azimuth: 210 });
    const cool = recordsAsRuntimeFrames(document, { ...DEFAULT_LIGHT, azimuth: 40 });
    const warmAgain = recordsAsRuntimeFrames(document, { ...DEFAULT_LIGHT, azimuth: 210 });
    expect(warm).toHaveLength(1);
    expect(revisionOf(warm)).not.toBe(revisionOf(cool));
    expect(revisionOf(warmAgain)).toBe(revisionOf(warm));
    // No spurious rotation: an absent light keys exactly like the explicit default.
    expect(revisionOf(recordsAsRuntimeFrames(document, undefined)))
      .toBe(revisionOf(recordsAsRuntimeFrames(document, { ...DEFAULT_LIGHT })));
    // And the light term rides the revision itself (the CR-01 fingerprint).
    expect(revisionOf(warm)).toContain(':light:');
  });

  it('all three real-frame revision sites pass the light AND tuning terms — the module has exactly three calls', () => {
    const sites = coordinatorSource.split('buildRotoRealCacheRevision(').slice(1);
    expect(sites, 'exactly three real-frame revision sites').toHaveLength(3);
    for (const site of sites) {
      expect(site.slice(0, 400), 'each suffix carries the light term').toContain('lightCacheTerm(');
      // quick 261213-tpo (L6): the Solid Tuning term rides beside the light —
      // a document tuning edit must rotate every key's cache revision.
      expect(site.slice(0, 400), 'each suffix carries the tuning term').toContain('tuningCacheTerm(');
    }
  });

  it('the accepted-live-frame revision reads the light AND tuning from the hook input at call time', () => {
    expect(coordinatorSource, 'the input carries the document light read').toContain(
      'getDocumentLight: () => PaintDocumentLight | undefined;',
    );
    expect(coordinatorSource, 'the input carries the document tuning read').toContain(
      'getDocumentSolidTuning: () => PaintDocumentSolidTuning | undefined;',
    );
    expect(coordinatorSource, 'the accepted frame embeds the live light term').toContain(
      'lightCacheTerm(inputRef.current.getDocumentLight())',
    );
    expect(coordinatorSource, 'the accepted frame embeds the live tuning term').toContain(
      'tuningCacheTerm(inputRef.current.getDocumentSolidTuning())',
    );
    // The publish projection resolves the same reads — one light/tuning source.
    expect(coordinatorSource, 'the publish projection resolves the same reads').toContain(
      'recordsAsPublishableRuntimeFrames(document, inputRef.current.getDocumentLight(), inputRef.current.getDocumentSolidTuning())',
    );
  });

  it('the tuning cache term canonicalizes an absent bag to the default — lightSignature\'s twin', () => {
    const document = lightDocument();
    const revisionOf = (frames: ReturnType<typeof recordsAsRuntimeFrames>): string =>
      (frames[0] as { cacheRevision?: string }).cacheRevision ?? '';
    const custom = { ...DEFAULT_SOLID_TUNING, tipBlur: 220 };
    const other = { ...DEFAULT_SOLID_TUNING, tipBlur: 40 };
    const tuned = recordsAsRuntimeFrames(document, undefined, custom);
    const otherTuned = recordsAsRuntimeFrames(document, undefined, other);
    expect(revisionOf(tuned)).not.toBe(revisionOf(otherTuned));
    // No spurious rotation: an absent bag keys exactly like the explicit default.
    expect(revisionOf(recordsAsRuntimeFrames(document, undefined, undefined)))
      .toBe(revisionOf(recordsAsRuntimeFrames(document, undefined, { ...DEFAULT_SOLID_TUNING })));
    // The tuning term rides the revision itself.
    expect(revisionOf(tuned)).toContain(':solidTuning:');
  });

  it('a pressureSize-only tuning change keeps the revision; a render-key change rotates it (pressure-size-rerender)', () => {
    const document = lightDocument();
    const revisionOf = (frames: ReturnType<typeof recordsAsRuntimeFrames>): string =>
      (frames[0] as { cacheRevision?: string }).cacheRevision ?? '';
    const plain = { ...DEFAULT_SOLID_TUNING };
    const sized = { ...DEFAULT_SOLID_TUNING, pressureSize: 200 };
    const resized = { ...DEFAULT_SOLID_TUNING, pressureSize: 350 };
    const blurred = { ...DEFAULT_SOLID_TUNING, tipBlur: 220 };
    // Pressure size is per-stroke: a document-tuning edit to it is not a
    // picture change — the baked frame stays valid at any pressureSize.
    expect(revisionOf(recordsAsRuntimeFrames(document, undefined, sized)))
      .toBe(revisionOf(recordsAsRuntimeFrames(document, undefined, plain)));
    expect(revisionOf(recordsAsRuntimeFrames(document, undefined, resized)))
      .toBe(revisionOf(recordsAsRuntimeFrames(document, undefined, plain)));
    expect(revisionOf(recordsAsRuntimeFrames(document, undefined, sized)))
      .toBe(revisionOf(recordsAsRuntimeFrames(document, undefined, undefined)));
    // A render-side tuning key still rotates the revision.
    expect(revisionOf(recordsAsRuntimeFrames(document, undefined, blurred)))
      .not.toBe(revisionOf(recordsAsRuntimeFrames(document, undefined, plain)));
    // …and pressureSize beside a render key does not add a second term.
    expect(revisionOf(recordsAsRuntimeFrames(document, undefined, { ...blurred, pressureSize: 200 })))
      .toBe(revisionOf(recordsAsRuntimeFrames(document, undefined, blurred)));
  });
});
