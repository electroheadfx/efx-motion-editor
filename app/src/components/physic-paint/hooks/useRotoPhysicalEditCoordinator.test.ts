import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@preact/signals';

const { unmountCleanup } = vi.hoisted(() => ({ unmountCleanup: { current: null as (() => void) | null } }));

vi.mock('preact/hooks', () => ({
  useCallback: <Value>(callback: Value) => callback,
  useEffect: (setup: () => void | (() => void)) => {
    const cleanup = setup();
    if (typeof cleanup === 'function') unmountCleanup.current = cleanup;
  },
  useMemo: <Value>(factory: () => Value) => factory(),
  useRef: <Value>(value: Value) => ({ current: value }),
}));

vi.mock('@preact/signals', async () => {
  const signals = await vi.importActual<typeof import('@preact/signals')>('@preact/signals');
  return { ...signals, useSignal: signals.signal };
});

import type {
  PhysicPaintRotoAuthorityResult,
  PhysicPaintRotoPhysicalEditApplyPayload,
  PhysicPaintRotoPhysicalEditApplyResult,
  PhysicPaintRotoPhysicalEditSemanticDelta,
  RailSetDeleteMember,
} from '../../../types/physicPaint';
import { isPhysicPaintRotoPhysicalEditRecordRef } from '../../../types/physicPaint';
import { createEfxPaintDocument, type EfxPaintDocument } from '../../../efx-paint/document/efxPaintDocument';
import {
  buildPhysicPaintRotoPayloadContentToken,
  buildPhysicPaintRotoPhysicalRevision,
  parsePhysicPaintRotoPhysicalDocument,
  type PhysicPaintRotoInterpolationState,
  type PhysicPaintRotoLoopClip,
  type PhysicPaintRotoRealKeyRecord,
} from '../roto/physicsPaintRotoPhysicalModel';
import {
  getPhysicsPaintRotoSourceCycleId,
} from '../roto/physicsPaintRotoSpacingSelection';
import {
  derivePhysicPaintRotoLoopRanges,
  resolvePhysicPaintRotoLoopFrame,
  resolvePhysicPaintRotoPhysicalEdit,
} from '../roto/physicsPaintRotoPhysicalResolver';
import { proposePhysicPaintRotoRegenerateGroup } from '../roto/physicsPaintRotoGroupLifecycle';
import {
  createRotoPlayScriptController,
  type RotoGeneratedPhysicalPublication,
  type RotoPlayScriptCommitResult,
  type RotoPlayScriptControllerPorts,
} from '../roto/physicsPaintRotoPlayScriptController';
import { resolvePostAcceptanceRotoStudioSelection } from '../roto/physicsPaintRotoMultiSelection';
import { createRotoLivePixelCacheTransactions } from '../roto/rotoLivePixelCacheTransactions';
import type { RotoRailSetCopyPayload } from '../roto/physicsPaintRotoRailSetCopy';
import {
  dismissRailMotionMergeNotice,
  publishRailMotionMergeNotice,
  railMotionMergeNotice,
} from '../roto/railMotionMergeNotice';
import { buildRotoRailSetCopyPayload } from '../roto/physicsPaintRotoRailSetCopy';
import type { PhysicPaintRotoRailMotionRecord } from '../roto/railMotionModel';
import type {
  RotoPhysicalEditCoordinatorPorts,
  RotoPhysicalEditSnapshot,
} from '../roto/rotoCoordinatorPorts';
import {
  executePhysicPaintRotoGroupFramePaintTransaction,
  normalizeLoopClipForPayload,
  useRotoPhysicalEditCoordinator,
} from './useRotoPhysicalEditCoordinator';
import { buildReplayProposal, useRotoPhysicalEditHistory } from './useRotoPhysicalEditHistory';
import { useRotoTimelineActions } from './useRotoTimelineActions';
import { testWebpBytes } from '../../../testUtils/testWebpBytes';

const INTERPOLATION: PhysicPaintRotoInterpolationState = { enabled: false, mode: 'duplicate' };

function makeLaunchDocument(launchRotoPhysical?: { selectedKeyId: string | null; cursorAppFrame: number }): EfxPaintDocument {
  const document = createEfxPaintDocument('layer-1');
  const rotoPhysical = {
    capacity: 30,
    realKeyRecords: [],
    groupOverrideRecords: [],
    interpolation: INTERPOLATION,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: launchRotoPhysical?.selectedKeyId ?? null,
    cursorAppFrame: launchRotoPhysical?.cursorAppFrame ?? 0,
    revision: buildPhysicPaintRotoPhysicalRevision([], INTERPOLATION, []),
    loopClips: [],
    incomingInterpolationBreakKeyIds: [],
  };
  return {
    ...document,
    tracks: document.tracks.map((track) => track.id === document.activeTrackId
      ? { ...track, rotoPhysical }
      : track),
  };
}

function record(keyId: string, appFrame: number): PhysicPaintRotoRealKeyRecord {
  return {
    kind: 'real-key',
    keyId,
    appFrame,
    payload: {
      frameIndex: 0,
      appFrame,
      bytes: testWebpBytes('iVBORw0KGgo='),
    },
  };
}

/**
 * studio-track-physical-edits: a reference-only (52.2-02 D-07) record carries a
 * `media` reference and NO inline bytes — the exact shape the live project held
 * for the record that failed staging.
 */
function referenceOnlyRecord(keyId: string, appFrame: number): PhysicPaintRotoRealKeyRecord {
  return {
    kind: 'real-key',
    keyId,
    appFrame,
    payload: {
      frameIndex: 0,
      appFrame,
      media: {
        relativePath: `frames/layer-1/${keyId}.webp`,
        digest: 'ab'.repeat(32),
      },
    },
  };
}

function groupLifecycleDocument(options: {
  gapAt?: number;
  existingOverride?: boolean;
  selectedKeyId?: string | null;
  cursorAppFrame?: number;
  sharedSourceOwner?: boolean;
  sharedOverrideReference?: boolean;
  referenceOnlyKeyIds?: readonly string[];
} = {}) {
  const makeRecord = (keyId: string, appFrame: number) => options.referenceOnlyKeyIds?.includes(keyId)
    ? referenceOnlyRecord(keyId, appFrame)
    : record(keyId, appFrame);
  const records = [makeRecord('A', 0), makeRecord('B', 1)];
  const groupOverrideRecords = options.existingOverride ? [record('override-4', 0)] : [];
  const visibleRanges = options.gapAt === undefined
    ? [{ start: 0, endExclusive: 6 }]
    : [
        { start: 1, endExclusive: 2 },
        { start: 3, endExclusive: 4 },
        { start: 5, endExclusive: 6 },
      ];
  const primaryGroup: PhysicPaintRotoLoopClip = {
    loopId: 'group-1',
    placementStart: 0,
    sourceKeyIds: ['A', 'B'],
    repeat: 3,
    mode: 'progressive',
    scriptId: 'action-1',
    motion: { deformation: 0, position: 0 },
    overrideColor: null,
    syncState: options.gapAt === undefined && !options.existingOverride ? 'synchronized' : 'modified',
    provenanceState: 'attached',
    phaseOrigin: 0,
    originalEndExclusive: 6,
    visibleRanges,
    frameOverrides: options.existingOverride ? [{ appFrame: 0, keyId: 'override-4' }] : [],
  };
  const secondaryGroup: PhysicPaintRotoLoopClip = {
    loopId: 'group-shared',
    placementStart: options.sharedOverrideReference ? 0 : 8,
    sourceKeyIds: ['A', 'B'],
    repeat: options.sharedOverrideReference ? 3 : 1,
    mode: 'progressive',
    scriptId: 'action-1',
    motion: { deformation: 0, position: 0 },
    overrideColor: null,
    syncState: options.sharedOverrideReference ? 'modified' : 'synchronized',
    provenanceState: 'attached',
    phaseOrigin: options.sharedOverrideReference ? 0 : 8,
    originalEndExclusive: options.sharedOverrideReference ? 6 : 10,
    visibleRanges: [{
      start: options.sharedOverrideReference ? 0 : 8,
      endExclusive: options.sharedOverrideReference ? 6 : 10,
    }],
    frameOverrides: options.sharedOverrideReference
      ? [{ appFrame: 0, keyId: 'override-4' }]
      : [],
  };
  const loopClips: readonly PhysicPaintRotoLoopClip[] = options.sharedSourceOwner
      || options.sharedOverrideReference
    ? [primaryGroup, secondaryGroup]
    : [primaryGroup];
  return parsePhysicPaintRotoPhysicalDocument({
    capacity: 30,
    realKeyRecords: records,
    groupOverrideRecords,
    interpolation: INTERPOLATION,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: options.selectedKeyId ?? null,
    cursorAppFrame: options.cursorAppFrame ?? 4,
    revision: buildPhysicPaintRotoPhysicalRevision(records, INTERPOLATION, loopClips, ['B'], groupOverrideRecords),
    loopClips,
    incomingInterpolationBreakKeyIds: ['B'],
  });
}

function fixture(options: { referenceOnlyKeyIds?: readonly string[] } = {}) {
  const referenceOnly = new Set(options.referenceOnlyKeyIds ?? []);
  const makeRecord = (keyId: string, appFrame: number) => referenceOnly.has(keyId)
    ? referenceOnlyRecord(keyId, appFrame)
    : record(keyId, appFrame);
  const records = [
    makeRecord('A', 0),
    makeRecord('B', 1),
    makeRecord('C', 2),
    makeRecord('X', 6),
    makeRecord('Y', 7),
  ];
  const loopClips: readonly PhysicPaintRotoLoopClip[] = [
    {
      loopId: 'loop-a',
      placementStart: 0,
      sourceKeyIds: ['A', 'B', 'C'],
      repeat: 3,
      mode: 'progressive',
      scriptId: 'action-spacing',
      motion: { deformation: 4, position: 2 },
      overrideColor: '#123456',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 9,
      visibleRanges: [{ start: 0, endExclusive: 9 }],
      frameOverrides: [],
    },
    {
      loopId: 'loop-b',
      placementStart: 6,
      sourceKeyIds: ['X', 'Y'],
      repeat: 4,
      mode: 'static',
    },
  ];
  const intent = {
    kind: 'force-spacing',
    emptyFrames: 2,
    selectedKeyId: null,
    scopeKeyIds: ['A', 'B', 'C'],
    linkedSourceSpacingScopes: [{
      sourceCycleId: getPhysicsPaintRotoSourceCycleId(['A', 'B', 'C']),
      sourceKeyIds: ['A', 'B', 'C'],
      selectedSourceKeyIds: ['A', 'B', 'C'],
    }],
  } as const;
  const resolution = resolvePhysicPaintRotoPhysicalEdit({
    identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
    records,
    intent,
    loopClips,
    parentEndExclusive: 30,
    capacity: 30,
    interpolationEnabled: false,
  });
  if (!resolution.ok) throw new Error(resolution.failure.text);
  return { records, loopClips, intent, proposal: resolution.proposal };
}

function harness(options: {
  failFirstLoopReplace?: boolean;
  transportRejects?: boolean;
  flushLivePixels?: (appFrame?: number) => Promise<void>;
  launchRotoPhysical?: { selectedKeyId: string | null; cursorAppFrame: number };
  referenceOnlyKeyIds?: readonly string[];
  capacity?: number;
  parentEndExclusive?: number;
  /** Mj2-UAT: stage insert/delete-slot shifts without Group-owned ripple guards. */
  dropLoopClips?: boolean;
} = {}) {
  const initial = fixture({ referenceOnlyKeyIds: options.referenceOnlyKeyIds });
  let records: readonly PhysicPaintRotoRealKeyRecord[] = initial.records;
  let groupOverrideRecords: readonly PhysicPaintRotoRealKeyRecord[] = [];
  let loopClips: readonly PhysicPaintRotoLoopClip[] = options.dropLoopClips ? [] : initial.loopClips;
  // 261108-gh0: motion rides the harness's canonical state so the coordinator's
  // launch snapshot and settlement comparison read a real collection.
  let railMotions: readonly PhysicPaintRotoRailMotionRecord[] = [];
  let incomingInterpolationBreakKeyIds: readonly string[] = ['C'];
  let interpolation = INTERPOLATION;
  let capacity = options.capacity ?? 30;
  const parentEndExclusive = options.parentEndExclusive ?? capacity;
  let currentFrame = 0;
  let selectedKeyId: string | null = null;
  let canonicalCursorAppFrame = 0;
  let canonicalSelectedKeyId: string | null = null;
  let failNextDocumentReplace = options.failFirstLoopReplace ?? false;
  let driftNextPublication = false;
  let payload: PhysicPaintRotoPhysicalEditApplyPayload | null = null;
  let structuralPublicationCount = 0;
  const leaseOrder: string[] = [];
  const leaseToken = Object.freeze({
    projectContextId: 'project-1',
    layerId: 'layer-1',
    trackId: 'track-1',
    generation: 17,
    owner: 'exclusive' as const,
  });
  const acquireLease = vi.fn(() => {
    leaseOrder.push('acquire');
    return leaseToken;
  });
  const releaseLease = vi.fn(() => {
    leaseOrder.push('release');
    return true;
  });
  const recoveryLeaseToken = Object.freeze({ ...leaseToken, owner: 'recovery' as const });
  const transferLeaseToRecovery = vi.fn(() => {
    leaseOrder.push('transfer-recovery');
    return recoveryLeaseToken;
  });

  const replaceRecords = vi.fn((
    _layerId: string,
    nextRecords: readonly PhysicPaintRotoRealKeyRecord[],
    nextInterpolation: PhysicPaintRotoInterpolationState,
  ) => {
    records = nextRecords;
    interpolation = nextInterpolation;
    structuralPublicationCount += 1;
    return { ok: true as const };
  });
  const replaceLoopClips = vi.fn((
    _layerId: string,
    nextLoopClips: readonly PhysicPaintRotoLoopClip[],
  ) => {
    loopClips = nextLoopClips;
    structuralPublicationCount += 1;
    return { ok: true as const };
  });
  const sendPhysicalEditPayload = vi.fn(async (nextPayload: PhysicPaintRotoPhysicalEditApplyPayload) => {
    // 52.1 (Part 2): the wire payload carries unchanged records as content-token
    // refs. Expand them against the harness's canonical pre-op records exactly
    // like the parent bridge (token verified, fail-closed on mismatch).
    payload = {
      ...nextPayload,
      records: nextPayload.records.map((entry) => {
        if (!isPhysicPaintRotoPhysicalEditRecordRef(entry)) return entry;
        const before = records.find((record) => record.keyId === entry.keyId);
        if (!before || buildPhysicPaintRotoPayloadContentToken(before.payload) !== entry.refToken) {
          throw new Error(`Test parent: unresolvable record ref "${entry.keyId}".`);
        }
        return { keyId: entry.keyId, appFrame: entry.appFrame, payload: { ...before.payload, appFrame: entry.appFrame } };
      }),
    };
    if (options.transportRejects) throw new Error('transport failed');
  });
  const reconcileCurrentFrame = vi.fn();
  const setCachedReference = vi.fn();
  const setConciseMessage = vi.fn();
  const logDiagnostic = vi.fn();
  const flushLivePixels = vi.fn(options.flushLivePixels ?? (async () => { leaseOrder.push('flush-live'); }));
  const sharedCacheFact = Object.freeze({ owner: 'shared-source', sourceKeyIds: ['A', 'B'] as const });
  const frameStates = new Map<number, unknown>([[0, sharedCacheFact]]);
  const previewFrames = new Map<number, unknown>([[1, sharedCacheFact]]);
  const capturedFrames = new Map<number, unknown>([[8, sharedCacheFact]]);
  const confirmedFrames = new Map<number, unknown>([[9, sharedCacheFact]]);
  const emptySet = new Set<number>();
  const seedCacheFrames = (frames: readonly number[]) => {
    for (const frame of frames) {
      frameStates.set(frame, sharedCacheFact);
      previewFrames.set(frame, sharedCacheFact);
      capturedFrames.set(frame, sharedCacheFact);
      confirmedFrames.set(frame, sharedCacheFact);
      emptySet.add(frame);
    }
  };
  const cachedReference = Object.freeze({
    url: 'blob:shared-source-reference',
    cachedRepaintBase: Object.freeze({
      frameIndex: 0,
      appFrame: 0,
      bytes: testWebpBytes('U0hBUkVE'),
      width: 2,
      height: 2,
    }),
  });
  const registerPendingSettlement = vi.fn();
  const clearPendingSettlement = vi.fn();
  const getCanonicalDocument = () => parsePhysicPaintRotoPhysicalDocument({
    capacity,
    realKeyRecords: records,
    groupOverrideRecords,
    interpolation,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: canonicalSelectedKeyId,
    cursorAppFrame: canonicalCursorAppFrame,
    revision: buildPhysicPaintRotoPhysicalRevision(
      records,
      interpolation,
      loopClips,
      incomingInterpolationBreakKeyIds,
      groupOverrideRecords,
      railMotions,
    ),
    loopClips,
    railMotions,
    incomingInterpolationBreakKeyIds,
  });
  const replaceDocument = vi.fn((
    _layerId: string,
    document: ReturnType<typeof parsePhysicPaintRotoPhysicalDocument>,
  ) => {
    if (failNextDocumentReplace) {
      failNextDocumentReplace = false;
      return { ok: false as const, error: 'document replacement failed' };
    }
    records = document.realKeyRecords;
    groupOverrideRecords = document.groupOverrideRecords ?? [];
    interpolation = document.interpolation;
    loopClips = document.loopClips;
    railMotions = document.railMotions ?? [];
    incomingInterpolationBreakKeyIds = document.incomingInterpolationBreakKeyIds;
    canonicalSelectedKeyId = document.selectedKeyId;
    canonicalCursorAppFrame = document.cursorAppFrame;
    capacity = document.capacity;
    // 261117-e6j: a canonically valid but revision-divergent store read-back.
    // Interpolation is a revision term, so flipping it makes the settlement's
    // post-publication drift check compare two different revisions.
    if (driftNextPublication) {
      driftNextPublication = false;
      interpolation = { ...document.interpolation, enabled: !document.interpolation.enabled };
    }
    structuralPublicationCount += 1;
    return { ok: true as const, document };
  });
  const raiseCapacity = vi.fn((_layerId: string, nextCapacity: number) => {
    leaseOrder.push('raise-capacity');
    capacity = nextCapacity;
  });
  const ports: RotoPhysicalEditCoordinatorPorts<null> = {
    engine: null,
    records: {
      getRecords: () => {
        leaseOrder.push('records');
        return records;
      },
      getDocument: () => {
        leaseOrder.push('document');
        return getCanonicalDocument();
      },
      replaceDocument,
      getInterpolation: () => interpolation,
      getCapacity: () => capacity,
      raiseCapacity,
      getLoopClips: () => loopClips,
      getRailMotions: () => railMotions,
      getIncomingInterpolationBreakKeyIds: () => incomingInterpolationBreakKeyIds,
      replaceIncomingInterpolationBreakKeyIds: (_layerId: string, keyIds: readonly string[]) => {
        incomingInterpolationBreakKeyIds = keyIds;
        return { ok: true as const };
      },
      replaceRecords,
      replaceLoopClips,
    },
    buffer: {
      frameStates,
      previewFrames,
      capturedFrames,
      confirmedFrames,
      dirtyFrames: emptySet,
      liveOverlayActionCounts: new Map(),
      editableFrames: records.map((entry) => entry.appFrame),
      replaceFrameStates: vi.fn(),
      replacePreviewFrames: vi.fn(),
      replaceCapturedFrames: vi.fn(),
      replaceConfirmedFrames: vi.fn(),
      replaceDirtyFrames: vi.fn(),
      replaceLiveOverlayActionCounts: vi.fn(),
      setEditableFrameList: vi.fn(),
      evictAcceptedFrames: (frames) => {
        const affected = new Set(frames);
        for (const frame of affected) {
          frameStates.delete(frame);
          previewFrames.delete(frame);
          capturedFrames.delete(frame);
          confirmedFrames.delete(frame);
          emptySet.delete(frame);
        }
      },
    },
    selection: {
      getSelectedKeyId: () => selectedKeyId,
      setSelectedKeyId: (keyId) => { selectedKeyId = keyId; },
      getCurrentAppFrame: () => currentFrame,
      setCurrentAppFrame: (frame) => { currentFrame = frame; },
    },
    reference: {
      getCachedReference: () => cachedReference,
      setCachedReference,
      reconcileCurrentFrame,
    },
    engineState: {
      saveEngineState: () => null,
      loadEngineState: vi.fn(),
    },
    launch: {
      getLaunchContext: () => ({
        operationId: 'launch-1',
        layerId: 'layer-1',
        project: { contextId: 'project-1' },
        document: makeLaunchDocument(options.launchRotoPhysical),
      }) as never,
      getActiveTrackId: () => 'track-1',
      setLaunchContextStartFrame: (frame) => { currentFrame = frame; },
      setLaunchContextCachedFrames: vi.fn(),
    },
    paint: {
      flushPendingStrokeFinalizations: vi.fn(() => { leaseOrder.push('flush-finalizations'); }),
      flushLivePixels,
    },
    lease: {
      acquire: acquireLease,
      release: releaseLease,
      transferToRecovery: transferLeaseToRecovery,
    },
    bridge: {
      getBridgeMode: () => 'Browser fallback',
      sendPhysicalEditPayload,
    },
    settlement: {
      registerPendingSettlement,
      clearPendingSettlement,
    },
    status: {
      setApplyStatus: vi.fn(),
      setConciseMessage,
      setLastError: vi.fn(),
      logDiagnostic,
    },
  };
  const coordinator = useRotoPhysicalEditCoordinator(ports);
  const acceptedEvents: Array<NonNullable<typeof coordinator.acceptedOutput.value>> = [];
  const versionEvents: number[] = [];
  const historyCommands: string[] = [];
  coordinator.acceptedOutput.subscribe((value) => {
    if (!value) return;
    acceptedEvents.push(value);
    versionEvents.push(versionEvents.length + 1);
    historyCommands.push(value.operationId);
  });
  const execute = () => coordinator.executePhysicalEdit({
    proposal: initial.proposal,
    expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
    operationKind: 'force-spacing',
    intent: initial.intent,
    selectedKeyId: null,
    selectedAppFrame: null,
  });
  const executeInsertGap = (destinationAppFrame = 14) => {
    const intent = { kind: 'insert-slot', destinationAppFrame } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      loopClips,
      parentEndExclusive,
      capacity,
      interpolationEnabled: interpolation.enabled,
      incomingInterpolationBreakKeyIds,
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);
    return coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'insert-slot',
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
      requestedCursorAppFrame: destinationAppFrame,
      ...(resolution.proposal.nextCapacity !== undefined
        ? { targetCapacity: resolution.proposal.nextCapacity }
        : {}),
    });
  };
  const executeDeleteSlot = (destinationAppFrame: number) => {
    const intent = { kind: 'delete-slot', destinationAppFrame } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      loopClips,
      parentEndExclusive,
      capacity,
      interpolationEnabled: interpolation.enabled,
      incomingInterpolationBreakKeyIds,
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);
    return coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'delete-slot',
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
      requestedCursorAppFrame: destinationAppFrame,
    });
  };
  const executePasteKey = (destinationAppFrame: number) => {
    const intent = {
      kind: 'paste-key',
      destinationAppFrame,
      destinationKeyId: null,
      newKeyId: 'hq9-6',
      clipboardPayload: {
        frameIndex: 0,
        appFrame: destinationAppFrame,
        bytes: testWebpBytes('AAAA'),
        width: 2,
        height: 2,
      },
      startsNewSegment: true,
    } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      loopClips,
      parentEndExclusive: 30,
      capacity: 30,
      interpolationEnabled: interpolation.enabled,
      incomingInterpolationBreakKeyIds,
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);
    return coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'paste-key',
      intent,
      selectedKeyId: 'hq9-6',
      selectedAppFrame: destinationAppFrame,
    });
  };
  const executeDeleteKey = (keyId: string) => {
    const intent = { kind: 'delete-key', selectedKeyId: keyId } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId: recordKeyId, appFrame }) => ({ keyId: recordKeyId, appFrame })),
      records,
      intent,
      loopClips,
      parentEndExclusive,
      capacity,
      interpolationEnabled: interpolation.enabled,
      incomingInterpolationBreakKeyIds,
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);
    return coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'delete-key',
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
      requestedCursorAppFrame: resolution.proposal.cursorAppFrame,
    });
  };
  const seedGroupDocument = (document: ReturnType<typeof parsePhysicPaintRotoPhysicalDocument>) => {
    records = document.realKeyRecords;
    groupOverrideRecords = document.groupOverrideRecords ?? [];
    loopClips = document.loopClips;
    railMotions = document.railMotions ?? [];
    incomingInterpolationBreakKeyIds = document.incomingInterpolationBreakKeyIds;
    interpolation = document.interpolation;
    currentFrame = document.cursorAppFrame;
    selectedKeyId = document.selectedKeyId;
    canonicalCursorAppFrame = document.cursorAppFrame;
    canonicalSelectedKeyId = document.selectedKeyId;
  };
  const setStudioSelection = (keyId: string | null, appFrame: number) => {
    selectedKeyId = keyId;
    currentFrame = appFrame;
  };
  // studio-undo-replay-mismatch: simulates a child-local navigation (or a
  // paint-driven document sync) that moves the child DOCUMENT's selection
  // while the last parent-accepted selection and the parent's passive mirror
  // stay where they were.
  const setCanonicalSelection = (keyId: string | null, appFrame: number) => {
    canonicalSelectedKeyId = keyId;
    canonicalCursorAppFrame = appFrame;
  };
  // Simulates handleSelectRotoKeyRail's setRotoPhysicalSelection(layerId,
  // null, currentFrame): the child document's selection is cleared locally
  // while the parent document retains the last accepted selection (43.4
  // defect 4). The replay snapshot must use the last accepted selection, not
  // this locally-cleared document selection.
  const clearCanonicalSelection = (appFrame: number) => {
    canonicalSelectedKeyId = null;
    canonicalCursorAppFrame = appFrame;
  };
  const publishCanonicalGroupSelection = (appFrame: number) => {
    selectedKeyId = null;
    currentFrame = appFrame;
    canonicalSelectedKeyId = null;
    canonicalCursorAppFrame = appFrame;
  };
  const executeGroupPaint = (appFrame: number, overrideKeyId: string, bytes = testWebpBytes('UEFJTlQ=')) => coordinator.executePhysicalEdit({
    operationKind: 'paint-group-frame',
    expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
    groupId: 'group-1',
    appFrame,
    overrideKeyId,
    renderedPayload: { frameIndex: 0, appFrame, bytes },
  });
  const executeDeleteGroupFrame = (appFrame: number) => coordinator.executePhysicalEdit({
    operationKind: 'delete-group-frame',
    expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
    groupId: 'group-1',
    appFrame,
  });
  const executeDeleteGroup = () => coordinator.executePhysicalEdit({
    operationKind: 'delete-group',
    expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
    groupId: 'group-1',
    appFrame: currentFrame,
  });
  const executeDeleteRails = (members: readonly RailSetDeleteMember[]) => coordinator.executePhysicalEdit({
    operationKind: 'delete-rails',
    expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
    members,
  });
  const executePasteRails = (input: {
    payload: RotoRailSetCopyPayload;
    placementMode: 'paste' | 'duplicate';
    destinationAppFrame?: number;
  }) => coordinator.executePhysicalEdit({
    operationKind: 'paste',
    expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
    payload: input.payload,
    placementMode: input.placementMode,
    ...(input.destinationAppFrame !== undefined ? { destinationAppFrame: input.destinationAppFrame } : {}),
  });
  const executeMoveGroup = (loopId: string, destinationPlacementStart: number) => {
    const intent = { kind: 'move-group', loopId, destinationPlacementStart } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      intent,
      parentEndExclusive: 30,
      capacity: 30,
      interpolationEnabled: interpolation.enabled,
      loopClips,
      groupOverrideRecords,
      incomingInterpolationBreakKeyIds,
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);
    return coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'move-group',
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
    });
  };
  const executeRegenerateGroup = () => {
    const currentDocument = getCanonicalDocument();
    const regeneratedRecords = currentDocument.realKeyRecords.map((entry) => (
      entry.keyId === 'A' || entry.keyId === 'B'
        ? { ...entry, payload: { ...entry.payload, bytes: testWebpBytes('iVBORw0KGgo=') } }
        : entry
    ));
    const sourceUpdatedDocument = parsePhysicPaintRotoPhysicalDocument({
      ...currentDocument,
      realKeyRecords: regeneratedRecords,
      revision: buildPhysicPaintRotoPhysicalRevision(
        regeneratedRecords,
        currentDocument.interpolation,
        currentDocument.loopClips,
        currentDocument.incomingInterpolationBreakKeyIds,
        currentDocument.groupOverrideRecords,
      ),
    });
    const proposed = proposePhysicPaintRotoRegenerateGroup({
      document: sourceUpdatedDocument,
      groupId: 'group-1',
      expectedActionRevision: 'action-revision-1',
      currentActionRevision: 'action-revision-1',
    });
    if (!proposed.ok) throw new Error(proposed.reason);
    const retainedIds = new Set((proposed.proposal.groupOverrideRecords ?? []).map((entry) => entry.keyId));
    return coordinator.executePhysicalEdit({
      operationKind: 'regenerate-group',
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      expectedRevision: currentDocument.revision,
      records: proposed.proposal.realKeyRecords,
      groupOverrideRecords: proposed.proposal.groupOverrideRecords ?? [],
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: proposed.proposal.interpolation.mode,
      semanticDelta: {
        kind: 'regenerate-group',
        groupId: 'group-1',
        expectedActionRevision: 'action-revision-1',
        cleanupKeyIds: (currentDocument.groupOverrideRecords ?? [])
          .map((entry) => entry.keyId)
          .filter((keyId) => !retainedIds.has(keyId)),
        previousRevision: currentDocument.revision,
        nextRevision: proposed.proposal.revision,
      },
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: proposed.proposal.selectedKeyId === null ? null : proposed.proposal.cursorAppFrame,
      loopClips: proposed.proposal.loopClips,
    });
  };
  const executePlayScript = (revalidateAfterLease?: () => Promise<boolean>) => {
    const nextRecord = record('Z', 8);
    const nextRecords = [...records, nextRecord];
    return coordinator.executePhysicalEdit({
      operationKind: 'play-script',
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      expectedRevision: buildPhysicPaintRotoPhysicalRevision(
        records,
        interpolation,
        loopClips,
        incomingInterpolationBreakKeyIds,
        groupOverrideRecords,
      ),
      records: nextRecords,
      interpolationEnabled: interpolation.enabled,
      interpolationMode: interpolation.mode,
      rotoBackground: { background: 'canvas1', grainStrength: 0.45 },
      semanticDelta: {
        kind: 'play-script',
        affectedStartAppFrame: 8,
        affectedEndAppFrame: 8,
        expectedLayerCapacity: 30,
        expectedLayerEndExclusive: 30,
        proposedRecords: nextRecords.map(({ keyId, appFrame, payload }) => ({ keyId, appFrame, payload })),
        freshKeyIds: ['Z'],
      },
      selectedKeyId: 'Z',
      selectedAppFrame: 8,
      ...(revalidateAfterLease ? { revalidateAfterLease } : {}),
    });
  };
  const makeResult = (
    overrides: Partial<PhysicPaintRotoPhysicalEditApplyResult> = {},
  ): PhysicPaintRotoPhysicalEditApplyResult => {
    if (!payload) throw new Error('Expected a sent payload.');
    const stagedRevision = buildPhysicPaintRotoPhysicalRevision(
      payload.records.map((entry) => ({
        kind: 'real-key' as const,
        keyId: entry.keyId,
        appFrame: entry.appFrame,
        payload: entry.payload,
      })),
      { enabled: payload.interpolationEnabled, mode: payload.interpolationMode },
      payload.loopClips ?? [],
      payload.incomingInterpolationBreakKeyIds ?? [],
      (payload.groupOverrideRecords ?? []).map((entry) => ({ kind: 'real-key' as const, ...entry })),
      // 261108-gh0: the parent recomputes over the motion collection the wire
      // carried, so a non-empty channel wiggle must be part of the same hash.
      payload.railMotions ?? [],
    );
    return {
      operationId: payload.operationId,
      kind: 'replace-roto-physical-map',
      operationKind: payload.operationKind,
      layerId: payload.layerId,
      startFrame: payload.startFrame,
      launchOperationId: payload.launchOperationId,
      projectContextId: payload.projectContextId,
      expectedRevision: payload.expectedRevision,
      stagedRevision,
      acceptedRevision: stagedRevision,
      interpolationMode: payload.interpolationMode,
      selectedKeyId: payload.selectedKeyId,
      selectedAppFrame: payload.selectedAppFrame,
      cursorAppFrame: payload.cursorAppFrame,
      appliedFrameCount: payload.records.length,
      ok: true,
      semanticDelta: payload.semanticDelta,
      historyProvenance: payload.historyProvenance,
      incomingInterpolationBreakKeyIds: payload.incomingInterpolationBreakKeyIds,
      ...overrides,
    };
  };
  const accept = () => coordinator.consumePhysicalEditResult(makeResult());
  const reject = () => coordinator.consumePhysicalEditResult(makeResult({
    ok: false,
    acceptedRevision: null,
    appliedFrameCount: 0,
    error: 'Parent rejected empty segment.',
  }));
  const mismatch = () => coordinator.consumePhysicalEditResult(makeResult({ selectedAppFrame: 15 }));
  /**
   * The parent's OWN revision recompute: the bridge hashes the collection the
   * PARENT store holds (`currentLoopClips`), not the collection the wire carried
   * (`payload.loopClips`). On a track holding a lifecycle-less Infinity clip the
   * two collections are different canonical documents, and the result comes back
   * with a revision the child never staged.
   */
  const parentRevisionOverStoreClips = () => {
    if (!payload) throw new Error('Expected a sent payload.');
    return buildPhysicPaintRotoPhysicalRevision(
      payload.records.map((entry) => ({
        kind: 'real-key' as const,
        keyId: entry.keyId,
        appFrame: entry.appFrame,
        payload: entry.payload,
      })),
      { enabled: payload.interpolationEnabled, mode: payload.interpolationMode },
      loopClips,
      payload.incomingInterpolationBreakKeyIds ?? [],
      (payload.groupOverrideRecords ?? []).map((entry) => ({ kind: 'real-key' as const, ...entry })),
      railMotions,
    );
  };
  const acceptAsParentRecomputes = () => {
    const stagedRevision = parentRevisionOverStoreClips();
    return coordinator.consumePhysicalEditResult(makeResult({ stagedRevision, acceptedRevision: stagedRevision }));
  };
  const mismatchDelta = (semanticDelta: unknown) => coordinator.consumePhysicalEditResult(makeResult({
    semanticDelta: semanticDelta as PhysicPaintRotoPhysicalEditSemanticDelta,
  }));
  return {
    coordinator,
    execute,
    executeInsertGap,
    executeDeleteSlot,
    executeDeleteKey,
    executePasteKey,
    executeGroupPaint,
    executeDeleteGroupFrame,
    executeDeleteGroup,
    executeDeleteRails,
    executePasteRails,
    executeMoveGroup,
    executeRegenerateGroup,
    executePlayScript,
    seedGroupDocument,
    setStudioSelection,
    setCanonicalSelection,
    clearCanonicalSelection,
    publishCanonicalGroupSelection,
    seedCacheFrames,
    accept,
    reject,
    mismatch,
    mismatchDelta,
    parentRevisionOverStoreClips,
    acceptAsParentRecomputes,
    makeResult,
    initial,
    replaceRecords,
    replaceLoopClips,
    replaceDocument,
    driftNextPublication: () => { driftNextPublication = true; },
    raiseCapacity,
    getCapacity: () => capacity,
    sendPhysicalEditPayload,
    reconcileCurrentFrame,
    setCachedReference,
    setConciseMessage,
    logDiagnostic,
    acquireLease,
    releaseLease,
    transferLeaseToRecovery,
    flushLivePixels,
    leaseOrder,
    leaseToken,
    recoveryLeaseToken,
    registerPendingSettlement,
    clearPendingSettlement,
    acceptedEvents,
    versionEvents,
    historyCommands,
    getCanonicalDocument,
    getCanonicalSelection: () => ({
      selectedKeyId: canonicalSelectedKeyId,
      cursorAppFrame: canonicalCursorAppFrame,
    }),
    getStudioSelection: () => ({ selectedKeyId, cursorAppFrame: currentFrame }),
    getCacheFacts: () => ({
      frameStates: [...frameStates],
      previewFrames: [...previewFrames],
      capturedFrames: [...capturedFrames],
      confirmedFrames: [...confirmedFrames],
      cachedReference,
    }),
    getRecords: () => records,
    getGroupOverrideRecords: () => groupOverrideRecords,
    getLoopClips: () => loopClips,
    getRailMotions: () => railMotions,
    getIncomingInterpolationBreakKeyIds: () => incomingInterpolationBreakKeyIds,
    getStructuralPublicationCount: () => structuralPublicationCount,
    resetStructuralPublicationCount: () => { structuralPublicationCount = 0; },
    getSelectedKeyId: () => selectedKeyId,
    getCurrentFrame: () => currentFrame,
    getPayload: () => payload,
  };
}

beforeEach(() => {
  // 59-15 Task 4: the merge-drop notice is module-scope session state; every
  // test starts from the empty slot.
  dismissRailMotionMergeNotice();
  vi.stubGlobal('window', {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

type ControlledPhysicalMutator =
  | 'paint'
  | 'delete-frame'
  | 'delete-group'
  | 'regenerate'
  | 'delete-action'
  | 'undo'
  | 'redo'
  | 'project-replacement';

type ControlledLeaseToken = Readonly<{
  projectId: string;
  layerId: string;
  generation: number;
  owner: 'exclusive' | 'recovery';
}>;

function controlledLeaseKey(projectId: string, layerId: string): string {
  return `${projectId}:${layerId}`;
}

function createControlledLeaseRegistry() {
  const active = new Map<string, ControlledLeaseToken>();
  let generation = 0;
  const acquire = (projectId: string, layerId: string): ControlledLeaseToken | null => {
    const key = controlledLeaseKey(projectId, layerId);
    if (active.has(key)) return null;
    const token = Object.freeze({ projectId, layerId, generation: ++generation, owner: 'exclusive' as const });
    active.set(key, token);
    return token;
  };
  const reconstructRecovery = (durable: ControlledLeaseToken): ControlledLeaseToken | null => {
    const key = controlledLeaseKey(durable.projectId, durable.layerId);
    if (active.has(key)) return null;
    const token = Object.freeze({ ...durable, owner: 'recovery' as const });
    active.set(key, token);
    return token;
  };
  const matches = (token: ControlledLeaseToken | null): boolean => {
    if (!token) return false;
    return active.get(controlledLeaseKey(token.projectId, token.layerId)) === token;
  };
  const release = (token: ControlledLeaseToken, cleanupPending = false): boolean => {
    if (!matches(token)) return false;
    if (cleanupPending) {
      active.set(controlledLeaseKey(token.projectId, token.layerId), Object.freeze({
        ...token,
        owner: 'recovery',
      }));
      return true;
    }
    active.delete(controlledLeaseKey(token.projectId, token.layerId));
    return true;
  };
  return { acquire, reconstructRecovery, matches, release };
}

function createControlledLeaseLedger() {
  const events = {
    replacements: [] as string[],
    versions: [] as number[],
    history: [] as string[],
    selections: [] as string[],
  };
  const attempt = (input: Readonly<{
    registry: ReturnType<typeof createControlledLeaseRegistry>;
    token: ControlledLeaseToken | null;
    mutator: ControlledPhysicalMutator;
    expectedRevision: string;
    currentRevision: string;
    expectedHash: string;
    currentHash: string;
  }>): boolean => {
    if (!input.registry.matches(input.token)) return false;
    if (input.expectedRevision !== input.currentRevision || input.expectedHash !== input.currentHash) return false;
    events.replacements.push(input.mutator);
    events.versions.push(events.versions.length + 1);
    events.history.push(`history:${input.mutator}`);
    events.selections.push(`selection:${input.mutator}`);
    return true;
  };
  return { events, attempt };
}

describe('Phase 43.2 canonical physical-operation lease contract', () => {
  it('acquires before final preflight, propagates one token, and settles exactly one accepted event set', () => {
    const registry = createControlledLeaseRegistry();
    const ledger = createControlledLeaseLedger();
    const token = registry.acquire('project-1', 'layer-1');

    expect(token).toMatchObject({ projectId: 'project-1', layerId: 'layer-1', owner: 'exclusive' });
    expect(ledger.attempt({
      registry,
      token,
      mutator: 'paint',
      expectedRevision: 'revision-7',
      currentRevision: 'revision-7',
      expectedHash: 'hash-7',
      currentHash: 'hash-7',
    })).toBe(true);
    expect(ledger.events).toEqual({
      replacements: ['paint'],
      versions: [1],
      history: ['history:paint'],
      selections: ['selection:paint'],
    });
    expect(registry.release(token!)).toBe(true);
    expect(registry.release(token!)).toBe(false);
  });

  it('rejects every concurrent mutator and project replacement while an exclusive or recovery lease is active', () => {
    const mutators: readonly ControlledPhysicalMutator[] = [
      'paint',
      'delete-frame',
      'delete-group',
      'regenerate',
      'delete-action',
      'undo',
      'redo',
      'project-replacement',
    ];

    for (const owner of ['exclusive', 'recovery'] as const) {
      const registry = createControlledLeaseRegistry();
      const ledger = createControlledLeaseLedger();
      const ownerToken = owner === 'exclusive'
        ? registry.acquire('project-1', 'layer-1')
        : registry.reconstructRecovery(Object.freeze({
          projectId: 'project-1',
          layerId: 'layer-1',
          generation: 91,
          owner: 'recovery',
        }));
      expect(ownerToken).not.toBeNull();

      for (const mutator of mutators) {
        const foreignToken = Object.freeze({
          projectId: 'project-1',
          layerId: 'layer-1',
          generation: 999,
          owner: 'exclusive' as const,
        });
        expect(ledger.attempt({
          registry,
          token: foreignToken,
          mutator,
          expectedRevision: 'revision-7',
          currentRevision: 'revision-7',
          expectedHash: 'hash-7',
          currentHash: 'hash-7',
        }), `${owner}:${mutator}`).toBe(false);
      }
      expect(ledger.events).toEqual({ replacements: [], versions: [], history: [], selections: [] });
    }
  });

  it('transfers cleanup-pending ownership, reconstructs recovery after restart, and protects newer revisions', () => {
    const firstRegistry = createControlledLeaseRegistry();
    const ledger = createControlledLeaseLedger();
    const token = firstRegistry.acquire('project-1', 'layer-1')!;

    expect(firstRegistry.release(token, true)).toBe(true);
    expect(firstRegistry.matches(token)).toBe(false);
    expect(firstRegistry.acquire('project-1', 'layer-1')).toBeNull();

    const restartedRegistry = createControlledLeaseRegistry();
    const recoveryToken = restartedRegistry.reconstructRecovery(Object.freeze({
      ...token,
      owner: 'recovery',
    }));
    expect(recoveryToken?.owner).toBe('recovery');
    expect(ledger.attempt({
      registry: restartedRegistry,
      token: recoveryToken,
      mutator: 'delete-action',
      expectedRevision: 'revision-7',
      currentRevision: 'revision-8',
      expectedHash: 'hash-7',
      currentHash: 'hash-8',
    })).toBe(false);
    expect(ledger.events).toEqual({ replacements: [], versions: [], history: [], selections: [] });
    expect(restartedRegistry.release({ ...recoveryToken!, generation: 404 })).toBe(false);
    expect(restartedRegistry.release(recoveryToken!)).toBe(true);
  });
});

describe('useRotoPhysicalEditCoordinator Loop Clip staging', () => {
  it('acquires the project/layer lease before final preflight and propagates the exact token', async () => {
    const test = harness();

    expect(await test.execute()).toBe(true);
    expect(test.acquireLease).toHaveBeenCalledTimes(1);
    expect(test.acquireLease).toHaveBeenCalledWith('project-1', 'layer-1');
    expect(test.getPayload()?.leaseToken).toBe(test.leaseToken);
    expect(test.leaseOrder.indexOf('acquire')).toBeGreaterThan(test.leaseOrder.indexOf('flush-live'));
    expect(test.leaseOrder.indexOf('acquire')).toBeLessThan(test.leaseOrder.indexOf('records'));
    expect(test.releaseLease).not.toHaveBeenCalled();

    expect(test.accept()).toBe('accepted');
    expect(test.releaseLease).not.toHaveBeenCalled();
    expect(test.coordinator.acknowledgePhysicalEditSettlement(
      test.getPayload()!.operationId,
      'release',
    )).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledWith(test.leaseToken);
  });

  it('transfers accepted cleanup failure to recovery ownership before releasing ordinary control', async () => {
    const test = harness();

    expect(await test.execute()).toBe(true);
    expect(test.accept()).toBe('accepted');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(
      test.getPayload()!.operationId,
      'cleanup-pending',
    )).toBe(true);
    expect(test.transferLeaseToRecovery).toHaveBeenCalledWith(test.leaseToken);
    expect(test.releaseLease).not.toHaveBeenCalled();
    expect(test.coordinator.recoveryLease.value).toBe(test.recoveryLeaseToken);

    expect(test.coordinator.releasePhysicalEditRecoveryLease()).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledWith(test.recoveryLeaseToken);
    expect(test.coordinator.recoveryLease.value).toBeNull();
  });

  it('carries the current background only on the deferred Play Script payload', async () => {
    const test = harness();

    expect(await test.executePlayScript()).toBe(true);
    expect(test.getPayload()?.rotoBackground).toEqual({
      background: 'canvas1',
            grainStrength: 0.45,
    });
    expect(test.getRecords().some((entry) => entry.keyId === 'Z')).toBe(false);
    test.coordinator.cancelPhysicalEdit('disposal');
  });

  it('runs Play Script external authority revalidation after lease acquisition and before physical preflight', async () => {
    const test = harness();
    const revalidateAfterLease = vi.fn(async () => {
      test.leaseOrder.push('external-authority');
      return true;
    });

    expect(await test.executePlayScript(revalidateAfterLease)).toBe(true);
    expect(revalidateAfterLease).toHaveBeenCalledOnce();
    expect(test.leaseOrder.indexOf('external-authority')).toBeGreaterThan(test.leaseOrder.indexOf('acquire'));
    expect(test.leaseOrder.indexOf('external-authority')).toBeLessThan(test.leaseOrder.indexOf('records'));
    test.coordinator.cancelPhysicalEdit('disposal');
  });

  it('round-trips railKind + the stamped lifecycle through the staged payload — the bridge canonical re-verification contract (G-52-4)', async () => {
    const test = harness();
    // A reveal rail exactly as createRevealRail stamps it (52-05): full 43-06
    // lifecycle + railKind. The payload clone MUST round-trip every fingerprint
    // term or the parent's canonical re-verification rejects EVERY physical edit
    // on the track (paste/drag/spacing all fail with a document-mismatch).
    const revealClip: PhysicPaintRotoLoopClip = {
      loopId: 'R1',
      placementStart: 12,
      sourceKeyIds: ['RA', 'RB'],
      repeat: 1,
      mode: 'progressive',
      railKind: 'reveal',
      scriptId: 'script-1',
      motion: { deformation: 0, position: 0 },
      overrideColor: null,
      // 261029-vbp: the tint pair rides the clone too — the bridge compares
      // whole-clip stableSerialize, so dropping it rejects every physical edit.
      colorize: true,
      colorizeMix: 40,
      // 261030-ey9: the Photo wiggle flag rides the clone too.
      photoWiggle: true,
      // 261030-ig0: the per-key opt-in rides the clone too.
      keyScriptEdits: true,
      // 261030-v1t: the per-frame paint-seed variation rides the clone too — a
      // dropped member fails the Play Script ack and persists an OFF rail.
      paintSeedVariation: true,
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 12,
      originalEndExclusive: 14,
      visibleRanges: [{ start: 12, endExclusive: 14 }],
      frameOverrides: [],
    };
    const records = [record('A', 0), record('B', 4), record('C', 8), record('RA', 12), record('RB', 13)];
    const interpolationOn = { enabled: true as const, mode: 'duplicate' as const };
    const doc = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation: interpolationOn,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 6,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolationOn, [revealClip], [], []),
      loopClips: [revealClip],
      incomingInterpolationBreakKeyIds: [],
    });
    test.seedGroupDocument(doc);

    // Painting a new key AFTER the reveal rail is the G-52-4a path: the paste
    // must stage with the reveal clip intact.
    expect(await test.executePasteKey(6)).toBe(true);
    const payloadClips = test.getPayload()?.loopClips ?? [];
    expect(payloadClips).toHaveLength(1);
    expect(payloadClips[0]!.railKind).toBe('reveal');
    // 261029-vbp: the persisted tint pair survives the payload clone.
    expect(payloadClips[0]!.colorize).toBe(true);
    expect(payloadClips[0]!.colorizeMix).toBe(40);
    // 261030-ey9: the persisted Photo wiggle flag survives the payload clone.
    expect(payloadClips[0]!.photoWiggle).toBe(true);
    // 261030-ig0: the per-key opt-in survives the clone.
    expect(payloadClips[0]!.keyScriptEdits).toBe(true);
    // 261030-v1t: the per-frame paint-seed variation survives the clone — the
    // parent echoes it back as the accepted document (Play Script ack).
    expect(payloadClips[0]!.paintSeedVariation).toBe(true);
    // The exact bridge comparison (validateCanonical*): proposed ≡ canonical.
    expect(payloadClips[0]).toEqual(doc.loopClips[0]);
    test.coordinator.cancelPhysicalEdit('disposal');
  });

  it('publishes an accepted gap insert only at settlement and reconciles its cursor frame', async () => {
    const test = harness();
    const beforeRecords = test.getRecords();
    const beforeBreaks = test.getIncomingInterpolationBreakKeyIds();

    expect(await test.executeInsertGap()).toBe(true);
    expect(test.getRecords()).toEqual(beforeRecords);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(beforeBreaks);
    expect(test.getSelectedKeyId()).toBeNull();
    expect(test.getCurrentFrame()).toBe(0);
    expect(test.reconcileCurrentFrame).not.toHaveBeenCalled();
    expect(test.coordinator.acceptedOutput.value).toBeNull();

    expect(test.accept()).toBe('accepted');
    // D-11: a gap insert creates no key; the cursor lands on the opened slot.
    expect(test.getRecords()).toEqual(beforeRecords);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['C']);
    expect(test.getSelectedKeyId()).toBeNull();
    expect(test.getCurrentFrame()).toBe(14);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledTimes(1);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(14);
  });

  it('reconciles the cursor frame after an accepted ordinary delete-key', async () => {
    const test = harness({ dropLoopClips: true });

    expect(await test.executeDeleteKey('C')).toBe(true);
    expect(test.reconcileCurrentFrame).not.toHaveBeenCalled();

    expect(test.accept()).toBe('accepted');
    expect(test.reconcileCurrentFrame).toHaveBeenCalledOnce();
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(test.getCurrentFrame());
  });

  it('settles an accepted paste-key and releases its lease even when the reference reconcile throws', async () => {
    const test = harness();
    const records = [record('A', 0), record('B', 4), record('C', 8)];
    const interpolationOn = { enabled: true as const, mode: 'duplicate' as const };
    const doc = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation: interpolationOn,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 6,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolationOn, [], [], []),
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    test.seedGroupDocument(doc);
    // The reconcile is a VISUAL refresh (cache readback + engine upload). A
    // throw there must never skip the acceptance settlement: acceptedSignal
    // stays null, pendingRef/leaseRef stay set, and the exclusive store lease
    // keeps the canvas input locked for the rest of the session.
    test.reconcileCurrentFrame.mockImplementation(() => {
      throw new Error('reconcile failed');
    });

    expect(await test.executePasteKey(6)).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.peek();
    expect(accepted?.operationId).toBe(test.getPayload()!.operationId);
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted!.operationId, 'release')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledWith(test.leaseToken);
    expect(test.coordinator.failureOutput.peek()).toBeNull();
  });

  it('reconciles the accepted EMPTY real key when paste-key lands inside an interpolated span', async () => {
    const test = harness();
    const records = [record('A', 0), record('B', 4), record('C', 8)];
    const interpolationOn = { enabled: true as const, mode: 'duplicate' as const };
    const doc = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation: interpolationOn,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 6,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolationOn, [], [], []),
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    test.seedGroupDocument(doc);

    // 6 is strictly inside the B(4)–C(8) interpolated span; the destination is
    // genuinely empty, so the paste-to-empty physical edit is accepted.
    expect(await test.executePasteKey(6)).toBe(true);
    expect(test.getRecords().map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 4],
      ['C', 8],
    ]);
    expect(test.reconcileCurrentFrame).not.toHaveBeenCalled();
    expect(test.coordinator.acceptedOutput.value).toBeNull();

    expect(test.accept()).toBe('accepted');
    expect(test.getRecords().map(({ keyId, appFrame }) => [keyId, appFrame])).toContainEqual(['hq9-6', 6]);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledTimes(1);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(6);
    expect(test.getCanonicalSelection().cursorAppFrame).toBe(6);
  });

  it('sends one destination-frame gap insert with the complete cloned incoming-break collection', async () => {
    const test = harness();

    expect(await test.executeInsertGap()).toBe(true);
    expect(test.getRecords().map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 2],
      ['X', 6],
      ['Y', 7],
    ]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['C']);
    expect(test.getPayload()?.records.map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 2],
      ['X', 6],
      ['Y', 7],
    ]);
    expect(test.getPayload()?.intent).toEqual({
      kind: 'insert-slot',
      destinationAppFrame: 14,
    });
    // The resolver's ONE capacity computation always rides the payload on an
    // insert (equal to the current capacity when no extension is needed).
    expect(test.getPayload()?.targetCapacity).toBe(30);
    expect(test.getPayload()?.cursorAppFrame).toBe(14);
    expect(test.getPayload()?.incomingInterpolationBreakKeyIds).toEqual(['C']);
    expect(test.getPayload()?.incomingInterpolationBreakKeyIds).not.toBe(
      test.getIncomingInterpolationBreakKeyIds(),
    );

    expect(test.accept()).toBe('accepted');
    expect(test.getRecords().map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 2],
      ['X', 6],
      ['Y', 7],
    ]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['C']);
    expect(test.coordinator.acceptedOutput.value?.before.incomingInterpolationBreakKeyIds).toEqual(['C']);
    expect(test.coordinator.acceptedOutput.value?.after.incomingInterpolationBreakKeyIds).toEqual(['C']);
    expect(test.coordinator.acceptedOutput.value?.before.incomingInterpolationBreakKeyIds).not.toBe(
      test.coordinator.acceptedOutput.value?.after.incomingInterpolationBreakKeyIds,
    );
  });

  // Quick 261019-mj2 capacity chain (child leg): the resolver computed one
  // nextCapacity (31) for a tail insert at frame 30 on a capacity-30 track.
  // The coordinator raises only the child mirror to stage it, forwards the
  // value, and the pre-edit snapshot still belongs to the same acceptance.
  it('raises the child capacity before staging a tail gap insert and forwards the single computed value', async () => {
    const test = harness({ capacity: 30, parentEndExclusive: 40 });

    expect(await test.executeInsertGap(30)).toBe(true);
    expect(test.raiseCapacity.mock.calls).toEqual([['layer-1', 31]]);
    expect(test.getCapacity()).toBe(31);
    // The raise precedes the staging reads.
    expect(test.leaseOrder.indexOf('raise-capacity')).toBeGreaterThanOrEqual(0);
    expect(test.leaseOrder.indexOf('raise-capacity')).toBeLessThan(test.leaseOrder.indexOf('records'));
    expect(test.getPayload()?.intent).toEqual({ kind: 'insert-slot', destinationAppFrame: 30 });
    expect(test.getPayload()?.targetCapacity).toBe(31);
    expect(test.getPayload()?.cursorAppFrame).toBe(30);
    // Staged against the raised capacity: the frame-30 gap maps no record out.
    expect(test.getPayload()?.records.map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 2],
      ['X', 6],
      ['Y', 7],
    ]);

    expect(test.accept()).toBe('accepted');
    // Acceptance publishes the staged document, which carries the raised
    // capacity, so the child mirror and parent mirror agree.
    expect(test.raiseCapacity.mock.calls).toEqual([['layer-1', 31]]);
    expect(test.getCapacity()).toBe(31);
    expect(test.coordinator.acceptedOutput.value?.after.capacity).toBe(31);
  });

  it('publishes one accepted insert through the single replaceDocument door so the cache re-anchor runs once', async () => {
    const test = harness({ capacity: 30, parentEndExclusive: 40 });

    expect(await test.executeInsertGap(30)).toBe(true);
    // Staging and dispatch never publish: the document leaves the child only
    // after the parent accepts it.
    expect(test.replaceDocument).not.toHaveBeenCalled();
    test.resetStructuralPublicationCount();
    expect(test.accept()).toBe('accepted');

    // One accepted insert = one complete-document publication, and that
    // publication is the store's replaceRotoPhysicalDocument door — the single
    // place where runtime caches re-anchor (no second re-anchor call exists).
    expect(test.replaceDocument).toHaveBeenCalledTimes(1);
    expect(test.getStructuralPublicationCount()).toBe(1);
  });

  it('restores the prior child capacity when staging fails after the raise', async () => {
    const test = harness({ capacity: 30, parentEndExclusive: 40 });
    const intent = { kind: 'insert-slot', destinationAppFrame: 30 } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: test.getRecords().map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records: test.getRecords(),
      intent,
      parentEndExclusive: 40,
      capacity: 30,
      interpolationEnabled: false,
      loopClips: test.getLoopClips(),
      incomingInterpolationBreakKeyIds: test.getIncomingInterpolationBreakKeyIds(),
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);
    // A malformed proposal (two identities for one frame) that still carries
    // the resolver's nextCapacity reaches staging, then fails.
    const malformedProposal = {
      ...resolution.proposal,
      mapping: new Map([['A', 30], ['B', 30]]),
    };

    expect(await test.coordinator.executePhysicalEdit({
      proposal: malformedProposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'insert-slot',
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
      requestedCursorAppFrame: 30,
      targetCapacity: 31,
    })).toBe(false);

    expect(test.raiseCapacity.mock.calls).toEqual([['layer-1', 31], ['layer-1', 30]]);
    expect(test.getCapacity()).toBe(30);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.getRecords()).toEqual(test.initial.records);
    expect(test.releaseLease).toHaveBeenCalled();
  });

  it('restores the prior child capacity when the parent rejects the tail gap insert', async () => {
    const test = harness({ capacity: 30, parentEndExclusive: 40 });

    expect(await test.executeInsertGap(30)).toBe(true);
    // The raise is kept while the settlement is pending: dispatch succeeded.
    expect(test.getCapacity()).toBe(31);
    expect(test.reject()).toBe('accepted');
    // Positive evidence the parent did not commit: the realm-local raise is
    // rolled back with the rest of the failed edit.
    expect(test.raiseCapacity.mock.calls).toEqual([['layer-1', 31], ['layer-1', 30]]);
    expect(test.getCapacity()).toBe(30);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
  });

  // Mj2-UAT live report: Insert on an occupied key selected the shifted key
  // (frame F+1) while the cursor stayed on the opened gap (F), so the deferred
  // document failed its selected-identity/cursor invariant and every live
  // insert surfaced the generic barrier. The selection now clears.
  it('dispatches an insert on an occupied key without the cursor/selection barrier', async () => {
    const test = harness({ dropLoopClips: true });

    expect(await test.executeInsertGap(1)).toBe(true);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
    expect(test.getPayload()?.intent).toEqual({ kind: 'insert-slot', destinationAppFrame: 1 });
    expect(test.getPayload()?.selectedKeyId).toBeNull();
    expect(test.getPayload()?.selectedAppFrame).toBeNull();
    expect(test.getPayload()?.cursorAppFrame).toBe(1);
    expect(test.getPayload()?.records.map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 2],
      ['C', 3],
      ['X', 7],
      ['Y', 8],
    ]);
    expect(test.logDiagnostic).not.toHaveBeenCalledWith(
      expect.stringContaining('target document validation failed'),
    );

    expect(test.accept()).toBe('accepted');
    expect(test.getCanonicalSelection()).toEqual({ selectedKeyId: null, cursorAppFrame: 1 });
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(1);
  });

  it('dispatches an inverse delete-slot on an empty frame and stages the left ripple', async () => {
    const test = harness({ dropLoopClips: true });

    expect(await test.executeDeleteSlot(4)).toBe(true);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
    expect(test.getPayload()?.intent).toEqual({ kind: 'delete-slot', destinationAppFrame: 4 });
    expect(test.getPayload()?.selectedKeyId).toBeNull();
    expect(test.getPayload()?.cursorAppFrame).toBe(4);
    expect(test.getPayload()?.records.map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 2],
      ['X', 5],
      ['Y', 6],
    ]);
    expect('targetCapacity' in (test.getPayload() ?? {})).toBe(false);

    expect(test.accept()).toBe('accepted');
    expect(test.getRecords().map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 2],
      ['X', 5],
      ['Y', 6],
    ]);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(4);
  });

  it('preserves every prior surface on parent rejection and leaves mismatches pending without success', async () => {
    const rejected = harness();
    const priorRecords = rejected.getRecords();
    const priorBreaks = rejected.getIncomingInterpolationBreakKeyIds();

    expect(await rejected.executeInsertGap()).toBe(true);
    expect(rejected.reject()).toBe('accepted');
    expect(rejected.getRecords()).toEqual(priorRecords);
    expect(rejected.getIncomingInterpolationBreakKeyIds()).toEqual(priorBreaks);
    expect(rejected.getSelectedKeyId()).toBeNull();
    expect(rejected.getCurrentFrame()).toBe(0);
    expect(rejected.coordinator.acceptedOutput.value).toBeNull();
    expect(rejected.coordinator.failureOutput.value?.reason).toBe('parent-rejection');

    const mismatched = harness();
    expect(await mismatched.executeInsertGap()).toBe(true);
    expect(mismatched.mismatch()).toBe('mismatch');
    expect(mismatched.getRecords()).toEqual(mismatched.initial.records);
    expect(mismatched.getIncomingInterpolationBreakKeyIds()).toEqual(['C']);
    expect(mismatched.getSelectedKeyId()).toBeNull();
    expect(mismatched.getCurrentFrame()).toBe(0);
    expect(mismatched.reconcileCurrentFrame).not.toHaveBeenCalled();
    expect(mismatched.coordinator.acceptedOutput.value).toBeNull();
  });

  describe('59-15 (MOTN-10): merge-drop notice settlement', () => {
    const notice = Object.freeze({ railId: 'rail-tail', startFrame: 2, endFrameExclusive: 4 });

    it('publishes an accepted settlement notice into the one session slot', async () => {
      const test = harness();
      expect(await test.executeInsertGap()).toBe(true);

      expect(test.coordinator.consumePhysicalEditResult(
        test.makeResult({ railMotionMergeNotice: notice }),
      )).toBe('accepted');
      expect(railMotionMergeNotice.value).toEqual(notice);
    });

    it('clears a previously published notice when the accepted result carries none', async () => {
      publishRailMotionMergeNotice({ railId: 'rail-tail', startFrame: 2, endFrameExclusive: 4 });
      const test = harness();
      expect(await test.executeInsertGap()).toBe(true);

      expect(test.accept()).toBe('accepted');
      expect(railMotionMergeNotice.value).toBeNull();
    });

    it('leaves the session slot untouched when the settlement fails', async () => {
      publishRailMotionMergeNotice({ railId: 'rail-tail', startFrame: 2, endFrameExclusive: 4 });
      const prior = railMotionMergeNotice.value;
      const test = harness();
      expect(await test.executeInsertGap()).toBe(true);

      expect(test.reject()).toBe('accepted');
      expect(railMotionMergeNotice.value).toBe(prior);
    });
  });

  // 260921-c7x leg 1: the H-A identity split, at the settlement layer. The
  // coordinator stages the collection it read; the parent hashes the collection
  // its OWN store holds. A lifecycle-less Infinity clip makes those two
  // different canonical documents, so the echoed revision is not the staged one.
  it('settles when the parent recomputes the revision over its own store collection', async () => {
    const test = harness();
    test.replaceLoopClips('layer-1', [
      ...test.getLoopClips(),
      {
        loopId: 'loop-infinity',
        placementStart: 20,
        sourceKeyIds: ['X', 'Y'],
        repeat: 'infinity',
        mode: 'static',
      },
    ]);
    expect(await test.executeInsertGap()).toBe(true);
    // The staged revision (wire shape) and the parent's recompute (store shape)
    // must be ONE identity.
    expect(test.parentRevisionOverStoreClips()).toBe(
      buildPhysicPaintRotoPhysicalRevision(
        test.getPayload()!.records.map((entry) => ({
          kind: 'real-key' as const,
          keyId: entry.keyId,
          appFrame: entry.appFrame,
          payload: entry.payload,
        })),
        {
          enabled: test.getPayload()!.interpolationEnabled,
          mode: test.getPayload()!.interpolationMode,
        },
        test.getPayload()!.loopClips ?? [],
        test.getPayload()!.incomingInterpolationBreakKeyIds ?? [],
        (test.getPayload()!.groupOverrideRecords ?? []).map((entry) => ({ kind: 'real-key' as const, ...entry })),
      ),
    );
    expect(test.acceptAsParentRecomputes()).toBe('accepted');
    expect(test.coordinator.acceptedOutput.value).not.toBeNull();
    expect(test.coordinator.failureOutput.value).toBeNull();
  });

  // 260921-c7x leg 2: the latch. A mismatch must be terminal — released like any
  // other failure — while still answering 'mismatch' to the caller.
  it('releases a mismatched settlement so the next edit can start', async () => {
    const test = harness();
    expect(await test.executeInsertGap()).toBe(true);
    expect(test.mismatch()).toBe('mismatch');

    // The mismatch is terminal: the failure surface reports it and the pending
    // slot is released (lease released, settlement deregistered).
    expect(test.coordinator.failureOutput.value?.reason).toBe('settlement-mismatch');
    expect(test.clearPendingSettlement).toHaveBeenCalled();
    expect(test.releaseLease).toHaveBeenCalled();

    test.setConciseMessage.mockClear();
    test.sendPhysicalEditPayload.mockClear();
    expect(await test.executeInsertGap()).toBe(true);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
    expect(test.setConciseMessage).not.toHaveBeenCalledWith('A Roto physical edit is already in flight.');
  });

  // 260921-c7x leg 3: a result that is not OUR result never settles the pending.
  it('ignores a result carrying another operation identity and keeps the pending edit', async () => {
    const test = harness();
    expect(await test.executeInsertGap()).toBe(true);
    test.coordinator.consumePhysicalEditResult(test.makeResult({ operationId: 'someone-elses-operation' }));
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.coordinator.failureOutput.value).toBeNull();
    expect(test.releaseLease).not.toHaveBeenCalled();
  });

  it('rejects missing or mismatched ordinary intent before staging or transport', async () => {
    const test = harness();
    const baseInput = {
      proposal: test.initial.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'force-spacing',
      selectedKeyId: null,
      selectedAppFrame: null,
    } as const;

    expect(await test.coordinator.executePhysicalEdit(baseInput as never)).toBe(false);
    expect(await test.coordinator.executePhysicalEdit({
      ...baseInput,
      intent: { kind: 'delete-key', selectedKeyId: 'A' },
    } as never)).toBe(false);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.replaceRecords).not.toHaveBeenCalled();
    expect(test.getRecords()).toEqual(test.initial.records);
    expect(test.getLoopClips()).toEqual(test.initial.loopClips);
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.coordinator.failureOutput.value).toBeNull();
  });

  // studio-track-physical-edits: a track whose record collection holds a
  // reference-only record (media carrier, no inline bytes — legal per 52.2-02
  // D-07) must still stage and transport physical edits. The staged rebuild
  // must preserve the payload's own raster carrier instead of hardcoding
  // `bytes`, otherwise the record parses as malformed and every edit on that
  // track dies at the record-validation barrier ("No state was changed.").
  it('stages and sends an edit when the collection holds a reference-only record', async () => {
    const test = harness({ referenceOnlyKeyIds: ['A'] });

    expect(await test.execute()).toBe(true);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledOnce();
    expect(test.coordinator.failureOutput.value).toBeNull();
    expect(test.setConciseMessage).not.toHaveBeenCalledWith(
      'Roto physical edit barriers failed. No state was changed.',
    );
    expect(test.logDiagnostic).not.toHaveBeenCalledWith(
      expect.stringContaining('malformed real-key record'),
    );

    const sent = test.getPayload();
    expect(sent).not.toBeNull();
    const sentRecordA = sent!.records.find((entry) => entry.keyId === 'A');
    expect(sentRecordA).toBeDefined();
    const payloadA = sentRecordA!.payload as {
      bytes?: Uint8Array;
      media?: { relativePath: string; digest: string };
    };
    expect(payloadA.media).toEqual({
      relativePath: 'frames/layer-1/A.webp',
      digest: 'ab'.repeat(32),
    });
    expect(payloadA.bytes).toBeUndefined();
  });

  // studio-blend-off-corruption: the per-track row blend button stages the
  // CURRENT records and toggles interpolation. The coordinator's payload
  // comparison was bytes-only (payloadBytesEqual), so a collection holding a
  // single reference-only record failed recordsEqual against ITSELF —
  // payloadBytesEqual(undefined, undefined) is false — and every blend toggle
  // died at the interpolation barrier ("staged records do not equal current
  // records") on any track whose document held a media record. Equality must
  // be carrier-total, matching the resolver's payloadEqualsAtFrame oracle.
  it('stages and sends a blend toggle when the collection holds a reference-only record', async () => {
    const test = harness({ referenceOnlyKeyIds: ['A'] });
    const current = test.getCanonicalDocument().interpolation;

    expect(await test.coordinator.executePhysicalEdit({
      operationKind: 'set-interpolation-enabled',
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      records: test.getRecords(),
      targetInterpolation: { enabled: !current.enabled, mode: current.mode },
      selectedKeyId: null,
      selectedAppFrame: null,
    })).toBe(true);

    expect(test.sendPhysicalEditPayload).toHaveBeenCalledOnce();
    expect(test.getPayload()?.interpolationEnabled).toBe(!current.enabled);
    expect(test.coordinator.failureOutput.value).toBeNull();
    expect(test.setConciseMessage).not.toHaveBeenCalledWith(
      'Roto physical edit barriers failed. No state was changed.',
    );
    expect(test.logDiagnostic).not.toHaveBeenCalledWith(
      expect.stringContaining('staged records do not equal current records'),
    );
  });

  // studio-blend-off-corruption: the SAME carrier-total recordsEqual guards the
  // stale-doc barrier for rail-delete/paste/group ops. The bytes-only compare
  // read a document holding a reference-only record as stale against ITSELF, so
  // rail delete failed with "Group lifecycle physical document became stale
  // before proposal staging." even when nothing had changed since the last
  // accept.
  it('stages and sends a rail delete when the document holds a reference-only record', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ sharedSourceOwner: true, referenceOnlyKeyIds: ['A'] });
    test.seedGroupDocument(before);

    expect(await test.executeDeleteRails([{ kind: 'loop', loopId: 'group-1' }])).toBe(true);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'delete-rails',
      expectedRevision: before.revision,
      semanticDelta: {
        kind: 'delete-rails',
        members: [{ kind: 'loop', loopId: 'group-1' }],
      },
    });
    expect(test.setConciseMessage).not.toHaveBeenCalledWith(
      'Roto physical edit barriers failed. No state was changed.',
    );
  });

  it('authorizes a matched move-rails intent and rejects a mismatched one before staging', async () => {
    const test = harness();
    const intent = {
      kind: 'move-rails',
      members: [{ kind: 'loop', loopId: 'loop-b' }],
      delta: 2,
    } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: test.initial.records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      intent,
      loopClips: test.initial.loopClips,
      parentEndExclusive: 30,
      capacity: 30,
      interpolationEnabled: false,
      incomingInterpolationBreakKeyIds: ['C'],
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);

    expect(await test.coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'move-rails',
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
    })).toBe(true);
    expect(test.getPayload()?.operationKind).toBe('move-rails');
    expect(test.getPayload()?.intent).toEqual(intent);
    expect(test.getPayload()?.loopClips?.find((clip) => clip.loopId === 'loop-b')?.placementStart).toBe(8);
    expect(test.getPayload()?.loopClips?.find((clip) => clip.loopId === 'loop-a')?.placementStart).toBe(0);

    // A mismatched intent for the same operation kind fails closed before staging.
    const mismatched = harness();
    expect(await mismatched.coordinator.executePhysicalEdit({
      proposal: mismatched.initial.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'move-rails',
      intent: { kind: 'delete-key', selectedKeyId: 'A' },
      selectedKeyId: null,
      selectedAppFrame: null,
    } as never)).toBe(false);
    expect(mismatched.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(mismatched.coordinator.acceptedOutput.value).toBeNull();
    expect(mismatched.coordinator.failureOutput.value).toBeNull();
    mismatched.coordinator.cancelPhysicalEdit('disposal');
  });

  it('preserves Play Script accepted reconciliation through the shared funnel', async () => {
    const test = harness();

    expect(await test.executePlayScript()).toBe(true);
    expect(test.getPayload()?.intent).toBeUndefined();
    expect(test.reconcileCurrentFrame).not.toHaveBeenCalled();
    expect(test.accept()).toBe('accepted');
    expect(test.reconcileCurrentFrame).toHaveBeenCalledTimes(1);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(8);
  });

  it('rolls back the gap insert and matching break together when transport rejects', async () => {
    const test = harness({ transportRejects: true });

    expect(await test.executeInsertGap()).toBe(false);
    expect(test.getRecords().map(({ keyId, appFrame }) => [keyId, appFrame])).toEqual([
      ['A', 0],
      ['B', 1],
      ['C', 2],
      ['X', 6],
      ['Y', 7],
    ]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['C']);
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.coordinator.failureOutput.value?.reason).toBe('transport');
  });

  it('keeps the child document unchanged until one accepted complete publication', async () => {
    const test = harness();

    expect(await test.execute()).toBe(true);
    expect(Object.fromEntries(test.getRecords().map((entry) => [entry.keyId, entry.appFrame]))).toEqual({
      A: 0,
      B: 1,
      C: 2,
      X: 6,
      Y: 7,
    });
    expect(test.getLoopClips()).toEqual(test.initial.loopClips);
    expect(test.replaceDocument).not.toHaveBeenCalled();
    expect(test.getPayload()?.loopClips?.find((clip) => clip.loopId === 'loop-a')).toEqual({
      ...test.initial.loopClips[0],
      phaseOrigin: 0,
      originalEndExclusive: 21,
      visibleRanges: [{ start: 0, endExclusive: 21 }],
    });
    expect(test.getPayload()?.loopClips?.find((clip) => clip.loopId === 'loop-b')?.placementStart).toBe(10);
    expect(test.getPayload()?.intent).toBe(test.initial.intent);
    expect(test.getPayload()?.intent).toEqual({
      kind: 'force-spacing',
      emptyFrames: 2,
      selectedKeyId: null,
      scopeKeyIds: ['A', 'B', 'C'],
      linkedSourceSpacingScopes: [{
        sourceCycleId: getPhysicsPaintRotoSourceCycleId(['A', 'B', 'C']),
        sourceKeyIds: ['A', 'B', 'C'],
        selectedSourceKeyIds: ['A', 'B', 'C'],
      }],
    });
    expect(test.getPayload()?.incomingInterpolationBreakKeyIds).toEqual(['C']);
    expect(test.getPayload()?.incomingInterpolationBreakKeyIds).not.toBe(test.getIncomingInterpolationBreakKeyIds());

    expect(test.accept()).toBe('accepted');
    expect(test.replaceDocument).toHaveBeenCalledTimes(1);
    expect(Object.fromEntries(test.getRecords().map((entry) => [entry.keyId, entry.appFrame]))).toEqual({
      A: 0,
      B: 3,
      C: 6,
      X: 10,
      Y: 11,
    });
    expect(test.getLoopClips().find((clip) => clip.loopId === 'loop-b')?.placementStart).toBe(10);
    expect(test.acceptedEvents).toHaveLength(1);
    expect(test.historyCommands).toEqual([test.getPayload()!.operationId]);
    expect(test.coordinator.acceptedOutput.value?.after.loopClips).toEqual(test.getPayload()?.loopClips);
    expect(test.coordinator.acceptedOutput.value?.after.loopClips.find((clip) => clip.loopId === 'loop-b')?.placementStart).toBe(10);
    expect(test.coordinator.acceptedOutput.value?.before.loopClips).toEqual([
      test.initial.loopClips[0],
      {
        ...test.initial.loopClips[1],
        syncState: 'synchronized',
        provenanceState: 'attached',
        phaseOrigin: 6,
        originalEndExclusive: 14,
        visibleRanges: [{ start: 6, endExclusive: 14 }],
        frameOverrides: [],
      },
    ]);
    expect(test.coordinator.acceptedOutput.value?.before.loopClips.find((clip) => clip.loopId === 'loop-b')?.placementStart).toBe(6);
    expect(test.coordinator.acceptedOutput.value?.before.incomingInterpolationBreakKeyIds).toEqual(['C']);
    expect(test.coordinator.acceptedOutput.value?.after.incomingInterpolationBreakKeyIds).toEqual(['C']);
    expect(test.coordinator.acceptedOutput.value?.before.incomingInterpolationBreakKeyIds).not.toBe(
      test.coordinator.acceptedOutput.value?.after.incomingInterpolationBreakKeyIds,
    );
  });

  it('does not call split record or Loop Clip publication before parent acceptance', async () => {
    const test = harness({ failFirstLoopReplace: true });

    expect(await test.execute()).toBe(true);
    expect(Object.fromEntries(test.getRecords().map((entry) => [entry.keyId, entry.appFrame]))).toEqual({
      A: 0,
      B: 1,
      C: 2,
      X: 6,
      Y: 7,
    });
    expect(test.getLoopClips()).toEqual(test.initial.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['C']);
    expect(test.replaceRecords).not.toHaveBeenCalled();
    expect(test.replaceLoopClips).not.toHaveBeenCalled();
    expect(test.replaceDocument).not.toHaveBeenCalled();
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledOnce();
    expect(test.coordinator.failureOutput.value).toBeNull();
  });

  it('publishes zero child state when transport fails before parent acceptance', async () => {
    const test = harness({ transportRejects: true });

    expect(await test.execute()).toBe(false);
    expect(Object.fromEntries(test.getRecords().map((entry) => [entry.keyId, entry.appFrame]))).toEqual({
      A: 0,
      B: 1,
      C: 2,
      X: 6,
      Y: 7,
    });
    expect(test.getLoopClips()).toEqual(test.initial.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['C']);
    expect(test.replaceDocument).not.toHaveBeenCalled();
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.acceptedEvents).toEqual([]);
    expect(test.historyCommands).toEqual([]);
    expect(test.coordinator.failureOutput.value?.reason).toBe('transport');
  });
});

describe('Phase 43.2 Group Regenerate atomic settlement', () => {
  it('reconciles the current frame from the accepted complete original extent', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ gapAt: 4, cursorAppFrame: 4 });
    test.seedGroupDocument(before);

    expect(await test.executeRegenerateGroup()).toBe(true);
    expect(test.reconcileCurrentFrame).not.toHaveBeenCalled();
    expect(test.accept()).toBe('accepted');

    expect(test.getLoopClips()[0]).toMatchObject({
      syncState: 'synchronized',
      visibleRanges: [{ start: 0, endExclusive: 6 }],
      frameOverrides: [],
    });
    expect(test.reconcileCurrentFrame).toHaveBeenCalledOnce();
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(4);
  });

  it('publishes zero child state when the parent rejects Regenerate', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ existingOverride: true });
    test.seedGroupDocument(before);

    expect(await test.executeRegenerateGroup()).toBe(true);
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.replaceDocument).not.toHaveBeenCalled();

    expect(test.reject()).toBe('accepted');
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.replaceDocument).not.toHaveBeenCalled();
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.coordinator.failureOutput.value).toMatchObject({
      operationKind: 'regenerate-group',
      reason: 'parent-rejection',
    });
  });

  it('publishes zero child state when Regenerate times out', async () => {
    vi.useFakeTimers();
    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      value: globalThis,
      writable: true,
      configurable: true,
    });
    try {
      const test = harness();
      const before = groupLifecycleDocument({ existingOverride: true });
      test.seedGroupDocument(before);

      expect(await test.executeRegenerateGroup()).toBe(true);
      await vi.advanceTimersByTimeAsync(5_000);

      expect(test.getRecords()).toEqual(before.realKeyRecords);
      expect(test.getLoopClips()).toEqual(before.loopClips);
      expect(test.replaceDocument).not.toHaveBeenCalled();
      expect(test.coordinator.acceptedOutput.value).toBeNull();
      expect(test.coordinator.failureOutput.value).toMatchObject({
        operationKind: 'regenerate-group',
        reason: 'timeout',
      });
    } finally {
      vi.useRealTimers();
      Object.defineProperty(globalThis, 'window', {
        value: originalWindow,
        writable: true,
        configurable: true,
      });
    }
  });
});

function freshFiniteGroupDragHistoryDocument(externalKeyFrame = 10) {
  const records = [record('A', 1), record('B', 2), record('C', 3), record('D', externalKeyFrame)];
  const loopClips: readonly PhysicPaintRotoLoopClip[] = [{
    loopId: 'group-history',
    placementStart: 1,
    sourceKeyIds: ['A', 'B', 'C'],
    repeat: 2,
    mode: 'progressive',
    scriptId: 'action-history',
    motion: { deformation: 3, position: 2 },
    overrideColor: '#336699',
    syncState: 'synchronized',
    provenanceState: 'attached',
    phaseOrigin: 1,
    originalEndExclusive: 7,
    visibleRanges: [{ start: 1, endExclusive: 7 }],
    frameOverrides: [],
  }];
  return parsePhysicPaintRotoPhysicalDocument({
    capacity: 30,
    realKeyRecords: records,
    groupOverrideRecords: [],
    interpolation: INTERPOLATION,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: 6,
    revision: buildPhysicPaintRotoPhysicalRevision(records, INTERPOLATION, loopClips, [], []),
    loopClips,
    incomingInterpolationBreakKeyIds: [],
  });
}

async function settleGroupRepeatThroughPublicController(
  setupHarness: ReturnType<typeof harness>,
  repeat: number | 'infinity',
): Promise<Readonly<{
  document: ReturnType<typeof parsePhysicPaintRotoPhysicalDocument>;
  publication: RotoGeneratedPhysicalPublication;
  settlementAcknowledged: boolean;
}>> {
  const beforeTransition = setupHarness.getCanonicalDocument();
  const acceptedPublications: RotoGeneratedPhysicalPublication[] = [];
  const snapshotAuthorityRevisions: string[] = [];
  const loopAuthorityRepeats: Array<number | 'infinity' | null> = [];
  const library = {
    selectedId: signal<string | null>('action-history'),
    selected: signal<{ id: string } | null>({ id: 'action-history' }),
    busy: signal(false),
    loadSnapshot: vi.fn(),
  } as unknown as RotoPlayScriptControllerPorts['library'];
  const commit = vi.fn(async (publication: RotoGeneratedPhysicalPublication): Promise<RotoPlayScriptCommitResult> => {
    if (publication.semanticDelta.kind !== 'play-script') throw new Error('Expected Loop Edit Play Script publication.');
    acceptedPublications.push(publication);
    const currentDocument = setupHarness.getCanonicalDocument();
    expect(publication.expectedRevision).toBe(currentDocument.revision);
    const executed = await setupHarness.coordinator.executePhysicalEdit({
      operationKind: 'play-script',
      expectedLaunch: publication.expectedLaunch,
      expectedRevision: currentDocument.revision,
      records: publication.records,
      interpolationEnabled: publication.interpolationEnabled,
      interpolationMode: publication.interpolationMode,
      rotoBackground: publication.rotoBackground,
      semanticDelta: publication.semanticDelta,
      selectedKeyId: publication.selectedKeyId,
      selectedAppFrame: publication.selectedAppFrame,
      ...(publication.loopClips ? { loopClips: publication.loopClips } : {}),
    });
    if (!executed) throw new Error(`Coordinator rejected Loop Edit dispatch: ${JSON.stringify({ failure: setupHarness.coordinator.failureOutput.value, messages: setupHarness.setConciseMessage.mock.calls })}`);
    expect(executed).toBe(true);
    const acceptance = setupHarness.accept();
    if (acceptance !== 'accepted') throw new Error(`Coordinator returned ${acceptance} for Loop Edit settlement.`);
    expect(acceptance).toBe('accepted');
    const accepted = setupHarness.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted canonical Loop Edit settlement.');
    expect(accepted.operationKind).toBe('play-script');
    expect(setupHarness.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);
    return {
      ok: true,
      operationId: accepted.operationId,
      acceptedRevision: accepted.acceptedRevision,
      records: accepted.after.records,
      interpolationMode: accepted.after.interpolation.mode,
      selectedKeyId: accepted.after.selectedKeyId,
      selectedAppFrame: accepted.after.selectedAppFrame,
      ...(publication.loopClips ? { loopClips: accepted.after.loopClips } : {}),
    };
  });
  const controller = createRotoPlayScriptController({
    library,
    getLaunchContext: () => ({
      operationId: 'launch-1',
      layerId: 'layer-1',
      startFrame: 1,
      width: 10,
      height: 10,
      project: { name: 'Project', saved: true, contextId: 'project-1' },
    }),
    getActiveTrackId: () => 'track-1',
    getSelection: () => ({ kind: 'empty', keyId: null, appFrame: setupHarness.getStudioSelection().cursorAppFrame }),
    getMotion: () => ({ deformation: 3, position: 2 }),
    getBrushColor: () => '#336699',
    getBackgroundMetadata: () => ({ background: 'canvas1', grainStrength: 0.45 }),
    getOperationLocked: () => false,
    getSize: () => ({ width: 10, height: 10 }),
    getRotoLoopClips: () => {
      const document = setupHarness.getCanonicalDocument();
      loopAuthorityRepeats.push(document.loopClips[0]?.repeat ?? null);
      return document.loopClips;
    },
    getLoopEditSnapshot: (placementStart) => {
      const document = setupHarness.getCanonicalDocument();
      snapshotAuthorityRevisions.push(document.revision);
      return {
        identities: document.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
        physicalCapacity: document.capacity,
        layerEndExclusive: 30,
        interpolationEnabled: document.interpolation.enabled,
        remainingCapacity: Math.max(0, 30 - placementStart),
      };
    },
    requestAuthority: async (operationId) => {
      const document = setupHarness.getCanonicalDocument();
      const authority: PhysicPaintRotoAuthorityResult = {
        operationId,
        ok: true,
        projectContextId: 'project-1',
        layerId: 'layer-1',
        trackId: 'track-1',
        trackRevision: document.revision,
        documentRevision: document.revision,
        canonicalStart: 1,
        layerEndExclusive: 30,
        capacity: 29,
        physicalCapacity: document.capacity,
        rotoRevision: document.revision,
        physicalRevision: document.revision,
        physicalRecords: document.realKeyRecords.map(({ keyId, appFrame, payload }) => ({ keyId, appFrame, payload })),
        interpolationEnabled: document.interpolation.enabled,
        interpolationMode: document.interpolation.mode,
        frames: [],
        interpolationSettings: {
          enabled: false,
          inBetweenCount: 0,
          mode: 'duplicate',
          deform: 0,
          position: 0,
        },
      };
      return authority;
    },
    commit,
    stopPlayback: vi.fn(),
    log: vi.fn(),
  });
  expect(await controller.openLoopEdit('group-history')).toEqual({ ok: true, reason: null });
  if (repeat === 'infinity') {
    controller.setInfinity(true);
  } else {
    controller.setInfinity(false);
    controller.repeatText.value = String(repeat);
  }
  const confirmed = await controller.confirm();
  if (!confirmed) throw new Error(controller.error.value ?? 'Expected Loop Edit confirmation to succeed.');
  expect(confirmed).toBe(true);
  expect(commit).toHaveBeenCalledTimes(1);
  const publication = acceptedPublications[0];
  if (!publication) throw new Error('Expected accepted Loop Edit publication.');
  expect(publication.loopClips).toBeDefined();
  expect(snapshotAuthorityRevisions).not.toHaveLength(0);
  expect(snapshotAuthorityRevisions.every((revision) => revision === beforeTransition.revision)).toBe(true);
  expect(loopAuthorityRepeats).toContain(beforeTransition.loopClips[0]?.repeat ?? null);
  const document = setupHarness.getCanonicalDocument();
  const accepted = setupHarness.coordinator.acceptedOutput.value;
  expect(accepted?.after.records).toEqual(document.realKeyRecords);
  expect(accepted?.after.incomingInterpolationBreakKeyIds).toEqual(document.incomingInterpolationBreakKeyIds);
  expect(accepted?.after.loopClips).toEqual(document.loopClips);
  expect(accepted?.acceptedRevision).toBe(document.revision);
  expect(document.revision).toBe(buildPhysicPaintRotoPhysicalRevision(
    document.realKeyRecords,
    document.interpolation,
    document.loopClips,
    document.incomingInterpolationBreakKeyIds,
    document.groupOverrideRecords,
  ));
  expect(document.loopClips[0]?.repeat).toBe(repeat);
  return { document, publication, settlementAcknowledged: setupHarness.releaseLease.mock.calls.length > 0 };
}

/**
 * 261108-o9d: drive the REAL Key Rail create path (createRotoPlayScriptController)
 * against the REAL coordinator, so the confirm crosses the coordinator's single
 * physical-edit slot — the exact seam where the reported
 * "Group update was not dispatched." copy is produced.
 *
 * The commit adapter mirrors useRotoPlayScriptController's commit closure
 * (`dispatchAndWaitForPlayScriptSettlement` + `formatPhysicalCommitFailure`,
 * both module-private there): a dispatch that returns false before
 * `pendingOperationId` is minted is reported with the bare not-dispatched copy.
 * On success it settles through the harness and releases the accepted lease,
 * exactly like the production adapter does after `acknowledgePhysicalEditSettlement`.
 */
async function driveKeyRailCycleThroughPublicController(
  setupHarness: ReturnType<typeof harness>,
  input: { keyIds: readonly string[]; repeat: number; holdConfirm?: boolean },
): Promise<{
  controller: ReturnType<typeof createRotoPlayScriptController>;
  confirmPromise: Promise<boolean>;
  confirmed: boolean | null;
  commitResults: RotoPlayScriptCommitResult[];
  publications: RotoGeneratedPhysicalPublication[];
}> {
  const publications: RotoGeneratedPhysicalPublication[] = [];
  const commitResults: RotoPlayScriptCommitResult[] = [];
  const log = vi.fn();
  const library = {
    selectedId: signal<string | null>(null),
    selected: signal<{ id: string } | null>(null),
    busy: signal(false),
    loadSnapshot: vi.fn(),
  } as unknown as RotoPlayScriptControllerPorts['library'];
  const commit = async (publication: RotoGeneratedPhysicalPublication): Promise<RotoPlayScriptCommitResult> => {
    if (publication.semanticDelta.kind !== 'play-script') throw new Error('Expected a loop-only Play Script publication.');
    publications.push(publication);
    const currentDocument = setupHarness.getCanonicalDocument();
    expect(publication.expectedRevision).toBe(currentDocument.revision);
    let expectedOperationId = setupHarness.coordinator.pendingOperationId.peek();
    const stopCapture = setupHarness.coordinator.pendingOperationId.subscribe((operationId) => {
      if (expectedOperationId === null && operationId !== null) expectedOperationId = operationId;
    });
    try {
      const executed = await setupHarness.coordinator.executePhysicalEdit({
        operationKind: 'play-script',
        expectedLaunch: publication.expectedLaunch,
        expectedRevision: currentDocument.revision,
        records: publication.records,
        interpolationEnabled: publication.interpolationEnabled,
        interpolationMode: publication.interpolationMode,
        rotoBackground: publication.rotoBackground,
        semanticDelta: publication.semanticDelta,
        selectedKeyId: publication.selectedKeyId,
        selectedAppFrame: publication.selectedAppFrame,
        ...(publication.loopClips ? { loopClips: publication.loopClips } : {}),
      });
      if (!executed) {
        // Production order (dispatchAndWaitForPlayScriptSettlement): after a
        // dispatch that returned false, a settlement already carrying the
        // captured operation id wins; otherwise the no-failure/no-timeout
        // settlement formats as the bare not-dispatched copy.
        const existingAccepted = setupHarness.coordinator.acceptedOutput.peek();
        if (existingAccepted?.operationId === expectedOperationId) throw new Error('Unexpected pre-existing accepted settlement.');
        const existingFailure = setupHarness.coordinator.failureOutput.peek();
        if (existingFailure?.operationId === expectedOperationId) throw new Error('Unexpected pre-existing failed settlement.');
        const result: RotoPlayScriptCommitResult = { ok: false, error: 'Group update was not dispatched.' };
        commitResults.push(result);
        return result;
      }
      const acceptance = setupHarness.accept();
      if (acceptance !== 'accepted') throw new Error(`Coordinator returned ${acceptance} for the Key Rail cycle settlement.`);
      const accepted = setupHarness.coordinator.acceptedOutput.value;
      if (!accepted) throw new Error('Expected an accepted Key Rail cycle settlement.');
      expect(accepted.operationKind).toBe('play-script');
      expect(setupHarness.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);
      const result: RotoPlayScriptCommitResult = {
        ok: true,
        operationId: accepted.operationId,
        acceptedRevision: accepted.acceptedRevision,
        records: accepted.after.records,
        interpolationMode: accepted.after.interpolation.mode,
        selectedKeyId: accepted.after.selectedKeyId,
        selectedAppFrame: accepted.after.selectedAppFrame,
        ...(publication.loopClips ? { loopClips: accepted.after.loopClips } : {}),
      };
      commitResults.push(result);
      return result;
    } finally {
      stopCapture();
    }
  };
  const controller = createRotoPlayScriptController({
    library,
    getLaunchContext: () => ({
      operationId: 'launch-1',
      layerId: 'layer-1',
      startFrame: 0,
      width: 10,
      height: 10,
      project: { name: 'Project', saved: true, contextId: 'project-1' },
    }),
    getActiveTrackId: () => 'track-1',
    getSelection: () => ({ kind: 'empty', keyId: null, appFrame: setupHarness.getStudioSelection().cursorAppFrame }),
    getMotion: () => ({ deformation: 0, position: 0 }),
    getBrushColor: () => '#000000',
    getBackgroundMetadata: () => ({ background: 'canvas1', grainStrength: 0.45 }),
    getOperationLocked: () => false,
    getSize: () => ({ width: 10, height: 10 }),
    getRotoLoopClips: () => setupHarness.getCanonicalDocument().loopClips,
    getLoopEditSnapshot: () => null,
    getPhysicalDocument: () => setupHarness.getCanonicalDocument(),
    // 261108-o9d: the controller waits for the coordinator's open slot instead
    // of dropping the confirm (the production Studio wires the same port).
    waitForPhysicalEditSlot: () => setupHarness.coordinator.waitForPhysicalEditSlot(),
    requestAuthority: async (operationId, start): Promise<PhysicPaintRotoAuthorityResult> => {
      const document = setupHarness.getCanonicalDocument();
      return {
        operationId,
        ok: true,
        projectContextId: 'project-1',
        layerId: 'layer-1',
        trackId: 'track-1',
        trackRevision: document.revision,
        documentRevision: document.revision,
        canonicalStart: start,
        layerEndExclusive: document.capacity,
        capacity: document.capacity,
        physicalCapacity: document.capacity,
        rotoRevision: document.revision,
        physicalRevision: document.revision,
        physicalRecords: document.realKeyRecords.map(({ keyId, appFrame, payload }) => ({ keyId, appFrame, payload })),
        interpolationEnabled: document.interpolation.enabled,
        interpolationMode: document.interpolation.mode,
        frames: [],
        interpolationSettings: { enabled: false, inBetweenCount: 0, mode: 'duplicate', deform: 0, position: 0 },
      };
    },
    commit,
    stopPlayback: vi.fn(),
    log,
  });
  const opened = await controller.openKeyRailCycleEdit({ firstKeyId: input.keyIds[0]!, keyIds: input.keyIds });
  if (!opened.ok) throw new Error(opened.reason ?? 'Key Rail cycle edit was refused without a reason.');
  controller.repeatText.value = String(input.repeat);
  const confirmPromise = controller.confirm();
  const confirmed = input.holdConfirm ? null : await confirmPromise;
  return { controller, confirmPromise, confirmed, commitResults, publications };
}

async function spacingInfinityFiniteGroupDragHistoryDocument(
  spacingHarness = harness(),
) {
  const fresh = freshFiniteGroupDragHistoryDocument(18);
  const spacingIntent = {
    kind: 'force-spacing',
    emptyFrames: 2,
    selectedKeyId: null,
    scopeKeyIds: ['A', 'B', 'C'],
    linkedSourceSpacingScopes: [{
      sourceCycleId: getPhysicsPaintRotoSourceCycleId(['A', 'B', 'C']),
      sourceKeyIds: ['A', 'B', 'C'],
      selectedSourceKeyIds: ['A', 'B', 'C'],
    }],
  } as const;
  const spacing = resolvePhysicPaintRotoPhysicalEdit({
    identities: fresh.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
    records: fresh.realKeyRecords,
    intent: spacingIntent,
    parentEndExclusive: 30,
    capacity: 30,
    interpolationEnabled: false,
    loopClips: fresh.loopClips,
    incomingInterpolationBreakKeyIds: [],
  });
  if (!spacing.ok) throw new Error(spacing.failure.text);
  spacingHarness.seedGroupDocument(fresh);
  expect(await spacingHarness.coordinator.executePhysicalEdit({
    proposal: spacing.proposal,
    expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
    operationKind: 'force-spacing',
    intent: spacingIntent,
    selectedKeyId: spacing.proposal.selectedKeyId,
    selectedAppFrame: spacing.proposal.selectedAppFrame,
  })).toBe(true);
  expect(spacingHarness.accept()).toBe('accepted');
  const spacingAccepted = spacingHarness.coordinator.acceptedOutput.value;
  if (!spacingAccepted) throw new Error('Expected accepted force-spacing settlement.');
  const spacingOperationId = spacingHarness.getPayload()?.operationId;
  if (!spacingOperationId) throw new Error('Expected force-spacing operation ID.');
  expect(spacingHarness.coordinator.acknowledgePhysicalEditSettlement(spacingOperationId, 'release')).toBe(true);
  expect(spacingHarness.releaseLease).toHaveBeenCalledTimes(1);
  const spaced = spacingHarness.getCanonicalDocument();
  expect(spacingAccepted.operationKind).toBe('force-spacing');
  expect(spacingAccepted.after.records).toEqual(spaced.realKeyRecords);
  expect(spacingAccepted.after.groupOverrideRecords).toEqual(spaced.groupOverrideRecords);
  expect(spacingAccepted.after.interpolation).toEqual(spaced.interpolation);
  expect(spacingAccepted.after.loopClips).toEqual(spaced.loopClips);
  expect(spacingAccepted.after.incomingInterpolationBreakKeyIds).toEqual(spaced.incomingInterpolationBreakKeyIds);
  expect(spacingAccepted.after.capacity).toBe(spaced.capacity);
  expect(spacingAccepted.after.selectedKeyId).toBe(spaced.selectedKeyId);
  expect(spacingAccepted.after.currentAppFrame).toBe(spaced.cursorAppFrame);
  expect(spacingAccepted.acceptedRevision).toBe(spaced.revision);
  expect(spaced.revision).toBe(buildPhysicPaintRotoPhysicalRevision(
    spaced.realKeyRecords,
    spaced.interpolation,
    spaced.loopClips,
    spaced.incomingInterpolationBreakKeyIds,
    spaced.groupOverrideRecords,
  ));
  expect(spaced.loopClips[0]?.repeat).toBe(2);
  expect(spaced.incomingInterpolationBreakKeyIds).toEqual([]);

  const infinitySettlement = await settleGroupRepeatThroughPublicController(spacingHarness, 'infinity');
  expect(spacingHarness.releaseLease).toHaveBeenCalledTimes(2);
  expect(infinitySettlement.document.realKeyRecords).toEqual(spaced.realKeyRecords);
  expect(infinitySettlement.document.incomingInterpolationBreakKeyIds).toEqual(spaced.incomingInterpolationBreakKeyIds);
  const finiteSettlement = await settleGroupRepeatThroughPublicController(spacingHarness, 2);
  expect(spacingHarness.releaseLease).toHaveBeenCalledTimes(3);
  expect(finiteSettlement.document.realKeyRecords).toEqual(spaced.realKeyRecords);
  expect(finiteSettlement.document.incomingInterpolationBreakKeyIds).toEqual(spaced.incomingInterpolationBreakKeyIds);
  const document = spacingHarness.getCanonicalDocument();
  expect(document).toEqual(finiteSettlement.document);
  return {
    document,
    setupEvidence: {
      spacingAccepted: true,
      spacingSettlementAcknowledged: true,
      spacedSourceFrames: document.realKeyRecords.filter((entry) => entry.keyId !== 'D').map((entry) => entry.appFrame),
      infinityAccepted: infinitySettlement.publication.semanticDelta.kind === 'play-script',
      infinitySettlementAcknowledged: infinitySettlement.settlementAcknowledged,
      infinityRepeat: infinitySettlement.document.loopClips[0]?.repeat ?? null,
      finiteAccepted: finiteSettlement.publication.semanticDelta.kind === 'play-script',
      finiteSettlementAcknowledged: finiteSettlement.settlementAcknowledged,
      finiteRepeat: finiteSettlement.document.loopClips[0]?.repeat ?? null,
    },
  };
}

function expectedMovedGroupDragHistoryDocument(
  before: ReturnType<typeof freshFiniteGroupDragHistoryDocument>,
) {
  const movedRecords = before.realKeyRecords.map((entry) => (
    entry.keyId === 'D' ? entry : record(entry.keyId, entry.appFrame + 1)
  ));
  const movedGroupOverrideRecords = (before.groupOverrideRecords ?? []).map((entry) => record(entry.keyId, entry.appFrame + 1));
  const movedLoopClips = before.loopClips.map((clip) => ({
    ...clip,
    placementStart: clip.placementStart + 1,
    phaseOrigin: (clip.phaseOrigin ?? clip.placementStart) + 1,
    originalEndExclusive: (clip.originalEndExclusive ?? clip.placementStart) + 1,
    visibleRanges: clip.visibleRanges?.map((range) => ({
      start: range.start + 1,
      endExclusive: range.endExclusive + 1,
    })),
    frameOverrides: clip.frameOverrides?.map((override) => ({
      appFrame: override.appFrame + 1,
      keyId: override.keyId,
    })),
  }));
  return parsePhysicPaintRotoPhysicalDocument({
    ...before,
    realKeyRecords: movedRecords,
    groupOverrideRecords: movedGroupOverrideRecords,
    selectedKeyId: null,
    cursorAppFrame: before.cursorAppFrame,
    revision: buildPhysicPaintRotoPhysicalRevision(
      movedRecords,
      before.interpolation,
      movedLoopClips,
      ['D'],
      movedGroupOverrideRecords,
    ),
    loopClips: movedLoopClips,
    incomingInterpolationBreakKeyIds: ['D'],
  });
}

function attachGroupReplayHistory(test: ReturnType<typeof harness>) {
  const availability = signal({ undo: 0, redo: 0 });
  const history = useRotoPhysicalEditHistory({
    identity: {
      trackId: 'track-a',
      launchOperationId: 'launch-1',
      layerId: 'layer-1',
      projectContextId: 'project-1',
      capacity: 30,
    },
    availability,
    coordinator: test.coordinator,
    recordsPort: {
      getRecords: () => test.getRecords(),
      getInterpolation: () => test.getCanonicalDocument().interpolation,
      getCapacity: () => 30,
      raiseCapacity: () => {},
      getLoopClips: () => test.getLoopClips(),
      getRailMotions: () => [],
      getIncomingInterpolationBreakKeyIds: () => test.getIncomingInterpolationBreakKeyIds(),
      replaceIncomingInterpolationBreakKeyIds: () => ({ ok: true }),
      replaceLoopClips: () => ({ ok: true }),
      replaceRecords: () => ({ ok: true }),
    },
    getLiveSourceSnapshot: () => {
      const document = test.getCanonicalDocument();
      const liveSelection = test.getStudioSelection();
      const selectedRecord = liveSelection.selectedKeyId === null
        ? null
        : document.realKeyRecords.find((entry) => entry.keyId === liveSelection.selectedKeyId) ?? null;
      return {
        launchOperationId: 'launch-1',
        layerId: 'layer-1',
        projectContextId: 'project-1',
        records: document.realKeyRecords,
        groupOverrideRecords: document.groupOverrideRecords ?? [],
        interpolation: document.interpolation,
        loopClips: document.loopClips,
        railMotions: document.railMotions ?? [],
        incomingInterpolationBreakKeyIds: document.incomingInterpolationBreakKeyIds,
        capacity: document.capacity,
        selectedKeyId: selectedRecord?.keyId ?? null,
        selectedAppFrame: selectedRecord?.appFrame ?? null,
        currentAppFrame: liveSelection.cursorAppFrame,
      };
    },
    undoPaint: () => false,
    redoPaint: () => false,
  });
  return { history, availability };
}

describe('Phase 43.4 Key Rail coordinator/history integration', () => {
  const operations = [
    {
      operationKind: 'scissor-key-rail' as const,
      intent: { kind: 'scissor-key-rail' as const, breakOwnerKeyId: 'B' },
      // Scissor/Delete are triggered from a clicked Key Rail, which clears the
      // child document's selection locally (handleSelectRotoKeyRail) while the
      // parent document retains the last accepted selection (43.4 defect 4).
      clearsDocumentSelection: true,
    },
    {
      operationKind: 'move-key-rail' as const,
      intent: { kind: 'move-key-rail' as const, memberKeyIds: ['A', 'B'], destinationFirstKeyAppFrame: 1 },
      // A Key Rail drag starts on pointer-down without a prior click, so the
      // child document's selection is NOT locally cleared for move.
      clearsDocumentSelection: false,
    },
    {
      operationKind: 'delete-key-rail' as const,
      intent: { kind: 'delete-key-rail' as const, keyIds: ['A', 'B'] },
      clearsDocumentSelection: true,
    },
  ];

  it.each(operations)('settles $operationKind once through executePhysicalEdit and replays its complete document as one command', async ({ operationKind, intent, clearsDocumentSelection }) => {
    const test = harness({ launchRotoPhysical: { selectedKeyId: 'B', cursorAppFrame: 2 } });
    const records = [record('A', 0), record('B', 2), record('C', 6), record('D', 8)];
    const before = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'B',
      cursorAppFrame: 2,
      revision: buildPhysicPaintRotoPhysicalRevision(records, INTERPOLATION, [], ['C'], []),
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['C'],
    });
    test.seedGroupDocument(before);
    // Key Rail selection clears the live selection signal while the accepted
    // document still carries its pre-commit selection ('B'). The replay
    // snapshot must use the document's authority (43.4 defect 2), not the
    // cleared live signal.
    test.setStudioSelection(null, 2);
    // 43.4 defect 4: for click-triggered Scissor/Delete, handleSelectRotoKeyRail
    // ALSO clears the child document's selection locally. The replay snapshot
    // must use the last accepted selection ('B'), not this cleared document
    // selection, or the parent replay-target check rejects the Undo.
    if (clearsDocumentSelection) test.clearCanonicalSelection(2);
    const { history, availability } = attachGroupReplayHistory(test);
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: before.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records: before.realKeyRecords,
      intent,
      parentEndExclusive: 30,
      capacity: 30,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: before.incomingInterpolationBreakKeyIds,
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) throw new Error(resolution.failure.text);

    expect(await test.coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind,
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
    } as never)).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted Key Rail operation.');
    const after = test.getCanonicalDocument();
    expect(accepted.operationKind).toBe(operationKind);
    // 43.4 defect 2: the replay snapshot must use the same authority as the
    // parent's accepted-command snapshot — the accepted document's selection,
    // not the live selection signal (which Key Rail selection clears to null).
    expect(accepted.before.selectedKeyId).toBe('B');
    expect(test.historyCommands).toEqual([accepted.operationId]);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected Key Rail Undo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });

    expect(await history.redo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const redoOperationId = test.getPayload()?.operationId;
    if (!redoOperationId) throw new Error('Expected Key Rail Redo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(redoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(after);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
  });
});

describe('studio-undo-replay-mismatch — captured pre-edit selection authority', () => {
  it('carries the child capture (not the launch/mirror pair) in the forward payload and restores an ordinary group delete through Undo', async () => {
    // The launch pair stands in for the parent's passive mirror: 'C'@2. The
    // child document has since navigated to 'A'@0, so the child's first
    // capture (and its history before entry) is 'A'@0 — the divergence the
    // live rejection named (cursor 0 != 2 | selectedKeyId a06d61af != f726efd4).
    const test = harness({ launchRotoPhysical: { selectedKeyId: 'C', cursorAppFrame: 2 } });
    const records = [record('A', 0), record('B', 2), record('C', 6), record('D', 8)];
    const before = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'A',
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(records, INTERPOLATION, [], [], []),
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    test.seedGroupDocument(before);
    const { history, availability } = attachGroupReplayHistory(test);
    const intent = { kind: 'delete-key-group', keyIds: ['C', 'D'] } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: 30,
      capacity: 30,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) throw new Error(resolution.failure.text);

    expect(await test.coordinator.executePhysicalEdit({
      proposal: resolution.proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'delete-key-group',
      intent,
      selectedKeyId: resolution.proposal.selectedKeyId,
      selectedAppFrame: resolution.proposal.selectedAppFrame,
    })).toBe(true);
    const payload = test.getPayload();
    if (!payload) throw new Error('Expected a forward payload.');
    // The captured pre-edit pair rides the wire so the parent ledger can
    // record the SAME before snapshot the child history will replay. Without
    // this field the parent falls back to its mirror ('C'@2) and the Undo
    // target check rejects the faithful replay.
    expect(payload.beforeSelectedKeyId).toBe('A');
    expect(payload.beforeCursorAppFrame).toBe(0);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected an accepted group delete.');
    expect(accepted.before.selectedKeyId).toBe('A');
    expect(accepted.before.selectedAppFrame).toBe(0);
    expect(accepted.before.currentAppFrame).toBe(0);
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    expect(await history.undo()).toBe(true);
    const undoPayload = test.getPayload();
    if (!undoPayload) throw new Error('Expected an Undo payload.');
    expect(undoPayload.operationKind).toBe('undo');
    // Replays never carry the forward-only captured pair.
    expect(undoPayload.beforeSelectedKeyId).toBeUndefined();
    expect(undoPayload.beforeCursorAppFrame).toBeUndefined();
    expect(test.accept()).toBe('accepted');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoPayload.operationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });
  });
});

describe('Phase 43.4 Key Rail actions-hook → coordinator → history full path (43.4 defect 1)', () => {
  it('records one Scissor command through the real actions hook and restores/reapplies via Undo/Redo', async () => {
    const test = harness();
    const before = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: [record('A', 0), record('B', 1), record('C', 2)],
      groupOverrideRecords: [],
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'B',
      cursorAppFrame: 1,
      revision: buildPhysicPaintRotoPhysicalRevision(
        [record('A', 0), record('B', 1), record('C', 2)],
        INTERPOLATION,
        [],
        [],
        [],
      ),
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    test.seedGroupDocument(before);

    const availability = signal({ undo: 0, redo: 0 });
    const history = useRotoPhysicalEditHistory({
      identity: { launchOperationId: 'launch-1', layerId: 'layer-1', projectContextId: 'project-1', capacity: 30, trackId: 'track-a' },
      availability,
      coordinator: test.coordinator,
      recordsPort: {
        getRecords: () => test.getCanonicalDocument().realKeyRecords,
        getInterpolation: () => test.getCanonicalDocument().interpolation,
        getCapacity: () => 30,
        raiseCapacity: () => {},
        getLoopClips: () => test.getCanonicalDocument().loopClips,
        getRailMotions: () => [],
        getIncomingInterpolationBreakKeyIds: () => test.getCanonicalDocument().incomingInterpolationBreakKeyIds,
        replaceIncomingInterpolationBreakKeyIds: () => ({ ok: true }),
        replaceLoopClips: () => ({ ok: true }),
        replaceRecords: () => ({ ok: true }),
      },
      getLiveSourceSnapshot: () => {
        const doc = test.getCanonicalDocument();
        const selectedRecord = doc.selectedKeyId === null
          ? null
          : doc.realKeyRecords.find((entry) => entry.keyId === doc.selectedKeyId) ?? null;
        return {
          launchOperationId: 'launch-1',
          layerId: 'layer-1',
          projectContextId: 'project-1',
          records: doc.realKeyRecords,
          groupOverrideRecords: doc.groupOverrideRecords ?? [],
          interpolation: doc.interpolation,
          loopClips: doc.loopClips,
          railMotions: doc.railMotions ?? [],
          incomingInterpolationBreakKeyIds: doc.incomingInterpolationBreakKeyIds,
          capacity: doc.capacity,
          selectedKeyId: selectedRecord?.keyId ?? null,
          selectedAppFrame: selectedRecord?.appFrame ?? null,
          currentAppFrame: doc.cursorAppFrame,
        };
      },
      undoPaint: () => false,
      redoPaint: () => false,
    });

    const actions = useRotoTimelineActions({
      getModel: () => ({ settings: {}, realSourceFrames: [] }) as never,
      getRotoKeyRecords: () => test.getCanonicalDocument().realKeyRecords,
      getRotoInterpolationState: () => test.getCanonicalDocument().interpolation,
      getCapacity: () => 30,
      getParentEndExclusive: () => 30,
      getRotoLoopClips: () => test.getCanonicalDocument().loopClips,
      getIncomingInterpolationBreakKeyIds: () => test.getCanonicalDocument().incomingInterpolationBreakKeyIds,
      getSelectedKeyId: () => test.getCanonicalDocument().selectedKeyId,
      getSelectedKeyIds: () => [],
      getSelectedKeyRail: () => null,
      getSelectedLoopClipIds: () => [],
      getCurrentAppFrame: () => test.getCanonicalDocument().cursorAppFrame,
      getLaunchContext: () => ({ operationId: 'launch-1', layerId: 'layer-1' }) as never,
      getPhysicalCells: () => [],
      getFrameResolution: () => ({ kind: 'empty' }),
      executePhysicalEdit: test.coordinator.executePhysicalEdit as never,
      pendingOperationId: test.coordinator.pendingOperationId,
      publishStatus: () => {},
      publishDiagnostic: () => {},
    });

    expect(await actions.physicalActions.scissorKeyRail()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const scissorAccepted = test.coordinator.acceptedOutput.value;
    if (!scissorAccepted) throw new Error('Expected accepted Scissor operation.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(scissorAccepted.operationId, 'release')).toBe(true);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.getCanonicalDocument().incomingInterpolationBreakKeyIds).toEqual(['B']);

    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoAccepted = test.coordinator.acceptedOutput.value;
    if (!undoAccepted) throw new Error('Expected accepted Undo operation.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoAccepted.operationId, 'release')).toBe(true);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });
    expect(test.getCanonicalDocument().incomingInterpolationBreakKeyIds).toEqual([]);

    expect(await history.redo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const redoAccepted = test.coordinator.acceptedOutput.value;
    if (!redoAccepted) throw new Error('Expected accepted Redo operation.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(redoAccepted.operationId, 'release')).toBe(true);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.getCanonicalDocument().incomingInterpolationBreakKeyIds).toEqual(['B']);
  });
});

describe('Phase 43.3 Group Rail drag canonical history controls', () => {
  it('traverses the real spacing, Infinity, finite, and Group move commands in one durable ledger', async () => {
    const test = harness();
    const { history, availability } = attachGroupReplayHistory(test);
    const setup = await spacingInfinityFiniteGroupDragHistoryDocument(test);

    expect(availability.value).toEqual({ undo: 3, redo: 0 });
    expect(await test.executeMoveGroup('group-history', 2)).toBe(true);
    expect(test.accept()).toBe('accepted');
    const moveOperationId = test.getPayload()?.operationId;
    if (!moveOperationId) throw new Error('Expected accepted move operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(moveOperationId, 'release')).toBe(true);
    expect(availability.value).toEqual({ undo: 4, redo: 0 });

    const ordinaryCommands = test.acceptedEvents.filter((event) => event.operationKind !== 'undo' && event.operationKind !== 'redo');
    expect(ordinaryCommands.map((event) => event.operationKind)).toEqual([
      'force-spacing',
      'play-script',
      'play-script',
      'move-group',
    ]);
    expect(new Set(ordinaryCommands.map((event) => event.operationId)).size).toBe(4);

    for (let index = ordinaryCommands.length - 1; index >= 0; index -= 1) {
      const command = ordinaryCommands[index]!;
      const beforeDispatch = availability.value;
      expect(await history.undo(), `Undo command ${command.operationKind}:${command.operationId}`).toBe(true);
      const replayPayload = test.getPayload();
      expect(replayPayload?.historyProvenance).toEqual({
        historyCommandId: command.operationId,
        historyDirection: 'undo',
        sourceRevision: command.acceptedRevision,
        targetRevision: command.before.expectedRevision,
      });
      expect(replayPayload?.cursorAppFrame).toBe(command.before.currentAppFrame);
      expect(availability.value).toEqual(beforeDispatch);
      expect(test.accept()).toBe('accepted');
      expect(availability.value).toEqual({ undo: index, redo: ordinaryCommands.length - index });
      const replayOperationId = replayPayload?.operationId;
      if (!replayOperationId) throw new Error('Expected Undo replay operation ID.');
      expect(test.coordinator.acknowledgePhysicalEditSettlement(replayOperationId, 'release')).toBe(true);
      expect(availability.value).toEqual({ undo: index, redo: ordinaryCommands.length - index });
    }

    expect(test.getCanonicalDocument()).toEqual(freshFiniteGroupDragHistoryDocument(18));
    expect(await history.undo()).toBe(false);
    expect(availability.value).toEqual({ undo: 0, redo: 4 });
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(8);

    for (let index = 0; index < ordinaryCommands.length; index += 1) {
      const command = ordinaryCommands[index]!;
      expect(await history.redo(), `Redo command ${command.operationKind}:${command.operationId}`).toBe(true);
      const replayPayload = test.getPayload();
      expect(replayPayload?.historyProvenance).toEqual({
        historyCommandId: command.operationId,
        historyDirection: 'redo',
        sourceRevision: command.before.expectedRevision,
        targetRevision: command.acceptedRevision,
      });
      expect(test.accept()).toBe('accepted');
      const replayOperationId = replayPayload?.operationId;
      if (!replayOperationId) throw new Error('Expected Redo replay operation ID.');
      expect(test.coordinator.acknowledgePhysicalEditSettlement(replayOperationId, 'release')).toBe(true);
      expect(availability.value).toEqual({ undo: index + 1, redo: ordinaryCommands.length - index - 1 });
    }

    expect(test.getCanonicalDocument()).toEqual(expectedMovedGroupDragHistoryDocument(setup.document));
    expect(await history.redo()).toBe(false);
    expect(availability.value).toEqual({ undo: 4, redo: 0 });
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(12);
  });
  it('bounds Group move history at ten commands and exhausts Undo and Redo without dispatch', async () => {
    const test = harness();
    test.seedGroupDocument(freshFiniteGroupDragHistoryDocument(24));
    const { history, availability } = attachGroupReplayHistory(test);
    type BoundedHistoryState = Readonly<{
      document: ReturnType<typeof test.getCanonicalDocument>;
      canonicalSelection: ReturnType<typeof test.getCanonicalSelection>;
      studioSelection: ReturnType<typeof test.getStudioSelection>;
    }>;
    let retainedPostFirstMove: BoundedHistoryState | null = null;
    let finalEleventhMove: BoundedHistoryState | null = null;

    for (let index = 0; index < 11; index += 1) {
      expect(await test.executeMoveGroup('group-history', index + 2)).toBe(true);
      expect(test.accept()).toBe('accepted');
      const operationId = test.getPayload()?.operationId;
      if (!operationId) throw new Error('Expected accepted bounded move operation ID.');
      expect(test.coordinator.acknowledgePhysicalEditSettlement(operationId, 'release')).toBe(true);
      const acceptedState = {
        document: test.getCanonicalDocument(),
        canonicalSelection: test.getCanonicalSelection(),
        studioSelection: test.getStudioSelection(),
      };
      if (index === 0) retainedPostFirstMove = acceptedState;
      if (index === 10) finalEleventhMove = acceptedState;
    }
    if (!retainedPostFirstMove || !finalEleventhMove) throw new Error('Expected retained and final bounded history states.');
    expect(retainedPostFirstMove.document).not.toEqual(finalEleventhMove.document);
    expect(availability.value).toEqual({ undo: 10, redo: 0 });
    const ordinaryCommands = test.acceptedEvents.filter((event) => event.operationKind === 'move-group');
    expect(ordinaryCommands).toHaveLength(11);
    expect(new Set(ordinaryCommands.map((event) => event.operationId)).size).toBe(11);

    for (let index = 0; index < 10; index += 1) {
      const command = ordinaryCommands[10 - index]!;
      expect(await history.undo()).toBe(true);
      const replayPayload = test.getPayload();
      expect(replayPayload?.historyProvenance).toEqual({
        historyCommandId: command.operationId,
        historyDirection: 'undo',
        sourceRevision: command.acceptedRevision,
        targetRevision: command.before.expectedRevision,
      });
      expect(test.accept()).toBe('accepted');
      const operationId = replayPayload?.operationId;
      if (!operationId) throw new Error('Expected bounded Undo operation ID.');
      expect(test.coordinator.acknowledgePhysicalEditSettlement(operationId, 'release')).toBe(true);
      expect(availability.value).toEqual({ undo: 9 - index, redo: index + 1 });
    }
    expect(test.getCanonicalDocument()).toEqual(retainedPostFirstMove.document);
    expect(test.getCanonicalDocument().loopClips).toEqual(retainedPostFirstMove.document.loopClips);
    expect(test.getCanonicalDocument().incomingInterpolationBreakKeyIds).toEqual(retainedPostFirstMove.document.incomingInterpolationBreakKeyIds);
    expect(test.getCanonicalDocument().revision).toBe(retainedPostFirstMove.document.revision);
    expect(test.getCanonicalSelection()).toEqual(retainedPostFirstMove.canonicalSelection);
    expect(test.getStudioSelection()).toEqual(retainedPostFirstMove.studioSelection);
    expect(availability.value).toEqual({ undo: 0, redo: 10 });
    const retainedAfterUndo = test.getCanonicalDocument();
    const retainedCanonicalSelection = test.getCanonicalSelection();
    const retainedStudioSelection = test.getStudioSelection();
    const afterUndoDispatches = test.sendPhysicalEditPayload.mock.calls.length;
    expect(await history.undo()).toBe(false);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(afterUndoDispatches);
    expect(test.getCanonicalDocument()).toEqual(retainedAfterUndo);
    expect(test.getCanonicalSelection()).toEqual(retainedCanonicalSelection);
    expect(test.getStudioSelection()).toEqual(retainedStudioSelection);
    expect(availability.value).toEqual({ undo: 0, redo: 10 });

    for (let index = 0; index < 10; index += 1) {
      const command = ordinaryCommands[index + 1]!;
      expect(await history.redo()).toBe(true);
      const replayPayload = test.getPayload();
      expect(replayPayload?.historyProvenance).toEqual({
        historyCommandId: command.operationId,
        historyDirection: 'redo',
        sourceRevision: command.before.expectedRevision,
        targetRevision: command.acceptedRevision,
      });
      expect(test.accept()).toBe('accepted');
      const operationId = replayPayload?.operationId;
      if (!operationId) throw new Error('Expected bounded Redo operation ID.');
      expect(test.coordinator.acknowledgePhysicalEditSettlement(operationId, 'release')).toBe(true);
      expect(availability.value).toEqual({ undo: index + 1, redo: 9 - index });
    }
    expect(test.getCanonicalDocument()).toEqual(finalEleventhMove.document);
    expect(test.getCanonicalDocument().loopClips).toEqual(finalEleventhMove.document.loopClips);
    expect(test.getCanonicalDocument().incomingInterpolationBreakKeyIds).toEqual(finalEleventhMove.document.incomingInterpolationBreakKeyIds);
    expect(test.getCanonicalDocument().revision).toBe(finalEleventhMove.document.revision);
    expect(test.getCanonicalSelection()).toEqual(finalEleventhMove.canonicalSelection);
    expect(test.getStudioSelection()).toEqual(finalEleventhMove.studioSelection);
    expect(availability.value).toEqual({ undo: 10, redo: 0 });
    const retainedAfterRedo = test.getCanonicalDocument();
    const finalCanonicalSelection = test.getCanonicalSelection();
    const finalStudioSelection = test.getStudioSelection();
    const afterRedoDispatches = test.sendPhysicalEditPayload.mock.calls.length;
    expect(await history.redo()).toBe(false);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(afterRedoDispatches);
    expect(test.getCanonicalDocument()).toEqual(retainedAfterRedo);
    expect(test.getCanonicalSelection()).toEqual(finalCanonicalSelection);
    expect(test.getStudioSelection()).toEqual(finalStudioSelection);
    expect(availability.value).toEqual({ undo: 10, redo: 0 });
  });

  it('truncates the Redo branch after Undo followed by a newly accepted Group move', async () => {
    const test = harness();
    test.seedGroupDocument(freshFiniteGroupDragHistoryDocument());
    const { history, availability } = attachGroupReplayHistory(test);

    for (const destination of [2, 3]) {
      expect(await test.executeMoveGroup('group-history', destination)).toBe(true);
      expect(test.accept()).toBe('accepted');
      const operationId = test.getPayload()?.operationId;
      if (!operationId) throw new Error('Expected branch setup operation ID.');
      expect(test.coordinator.acknowledgePhysicalEditSettlement(operationId, 'release')).toBe(true);
    }
    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected branch Undo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    expect(availability.value).toEqual({ undo: 1, redo: 1 });

    expect(await test.executeMoveGroup('group-history', 4)).toBe(true);
    expect(test.accept()).toBe('accepted');
    const branchOperationId = test.getPayload()?.operationId;
    if (!branchOperationId) throw new Error('Expected new branch operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(branchOperationId, 'release')).toBe(true);
    expect(availability.value).toEqual({ undo: 2, redo: 0 });
    const dispatches = test.sendPhysicalEditPayload.mock.calls.length;
    expect(await history.redo()).toBe(false);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(dispatches);
  });

  it('keeps document, selection, caches, and history unchanged when replay is rejected', async () => {
    const test = harness();
    test.seedGroupDocument(freshFiniteGroupDragHistoryDocument());
    const { history, availability } = attachGroupReplayHistory(test);
    expect(await test.executeMoveGroup('group-history', 2)).toBe(true);
    expect(test.accept()).toBe('accepted');
    const moveOperationId = test.getPayload()?.operationId;
    if (!moveOperationId) throw new Error('Expected rejection setup operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(moveOperationId, 'release')).toBe(true);

    const beforeDocument = test.getCanonicalDocument();
    const beforeSelection = test.getStudioSelection();
    const beforeCaches = test.getCacheFacts();
    const beforeOrdinaryCount = test.acceptedEvents.filter((event) => event.operationKind !== 'undo' && event.operationKind !== 'redo').length;
    expect(await history.undo()).toBe(true);
    expect(test.reject()).toBe('accepted');

    expect(test.getCanonicalDocument()).toEqual(beforeDocument);
    expect(test.getStudioSelection()).toEqual(beforeSelection);
    expect(test.getCacheFacts()).toEqual(beforeCaches);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.acceptedEvents.filter((event) => event.operationKind !== 'undo' && event.operationKind !== 'redo')).toHaveLength(beforeOrdinaryCount);
  });

  it.each([
    { control: 'A', variant: 'finite', description: 'fresh finite Group without Infinity or Key Spacing' },
    { control: 'B', variant: 'spacing-infinity-finite', description: 'Key Spacing to Infinity to finite Group' },
  ] as const)('control $control restores and reapplies the complete $description move as one command', async ({ variant }) => {
    const test = harness();
    const setup = variant === 'finite'
      ? { document: freshFiniteGroupDragHistoryDocument(), setupEvidence: null }
      : await spacingInfinityFiniteGroupDragHistoryDocument();
    const before = setup.document;
    const expectedAfter = expectedMovedGroupDragHistoryDocument(before);
    test.seedGroupDocument(before);
    const selectedLoopClipIds = signal<readonly string[]>(['group-history']);
    const selectedLoopClipId = signal<string | null>('group-history');
    const selectedKeyIds = signal<readonly string[]>([]);
    const selectionAnchorKeyId = signal<string | null>(null);
    const availability = signal({ undo: 0, redo: 0 });
    const settleStudioSelection = () => {
      const accepted = test.coordinator.acceptedOutput.value;
      if (!accepted) throw new Error('Expected accepted settlement output.');
      const next = resolvePostAcceptanceRotoStudioSelection({
        selectedLoopClipIds: selectedLoopClipIds.peek(),
        selectedLoopClipId: selectedLoopClipId.peek(),
        operationKind: accepted.operationKind,
        acceptedSelectedKeyId: accepted.after.selectedKeyId,
        keySelection: { selectedKeyIds: selectedKeyIds.peek(), anchorKeyId: selectionAnchorKeyId.peek() },
        currentKeyId: accepted.after.selectedKeyId,
        acceptedAddedKeyIds: [],
      });
      selectedLoopClipIds.value = next.selectedLoopClipIds;
      selectedLoopClipId.value = next.selectedLoopClipId;
      selectedKeyIds.value = next.keySelection.selectedKeyIds;
      selectionAnchorKeyId.value = next.keySelection.anchorKeyId;
    };
    const history = useRotoPhysicalEditHistory({
      identity: {
        trackId: 'track-a',
        launchOperationId: 'launch-1',
        layerId: 'layer-1',
        projectContextId: 'project-1',
        capacity: 30,
      },
      availability,
      coordinator: test.coordinator,
      recordsPort: {
        getRecords: () => test.getRecords(),
        getInterpolation: () => test.getCanonicalDocument().interpolation,
        getCapacity: () => 30,
        raiseCapacity: () => {},
        getLoopClips: () => test.getLoopClips(),
        getRailMotions: () => [],
        getIncomingInterpolationBreakKeyIds: () => test.getIncomingInterpolationBreakKeyIds(),
        replaceIncomingInterpolationBreakKeyIds: () => ({ ok: true }),
        replaceLoopClips: () => ({ ok: true }),
        replaceRecords: () => ({ ok: true }),
      },
      getLiveSourceSnapshot: () => {
        const document = test.getCanonicalDocument();
        const liveSelection = test.getStudioSelection();
        const selectedRecord = liveSelection.selectedKeyId === null
          ? null
          : document.realKeyRecords.find((entry) => entry.keyId === liveSelection.selectedKeyId) ?? null;
        return {
          launchOperationId: 'launch-1',
          layerId: 'layer-1',
          projectContextId: 'project-1',
          records: document.realKeyRecords,
          groupOverrideRecords: document.groupOverrideRecords ?? [],
          interpolation: document.interpolation,
          loopClips: document.loopClips,
          railMotions: document.railMotions ?? [],
          incomingInterpolationBreakKeyIds: document.incomingInterpolationBreakKeyIds,
          capacity: document.capacity,
          selectedKeyId: selectedRecord?.keyId ?? null,
          selectedAppFrame: selectedRecord?.appFrame ?? null,
          currentAppFrame: liveSelection.cursorAppFrame,
        };
      },
      undoPaint: () => false,
      redoPaint: () => false,
    });

    expect(test.getCanonicalDocument()).toEqual(before);
    expect(before.groupOverrideRecords).toEqual([]);
    expect(before.loopClips[0]?.frameOverrides).toEqual([]);
    expect(before.loopClips[0]?.repeat).toBe(2);
    expect(before.incomingInterpolationBreakKeyIds).toEqual([]);
    expect(availability.value).toEqual({ undo: 0, redo: 0 });
    if (variant === 'finite') {
      expect(before.realKeyRecords.filter((entry) => entry.keyId !== 'D').map((entry) => entry.appFrame)).toEqual([1, 2, 3]);
      expect(setup.setupEvidence).toBeNull();
    } else {
      expect(setup.setupEvidence).toEqual({
        spacingAccepted: true,
        spacingSettlementAcknowledged: true,
        spacedSourceFrames: [1, 4, 7],
        infinityAccepted: true,
        infinitySettlementAcknowledged: true,
        infinityRepeat: 'infinity',
        finiteAccepted: true,
        finiteSettlementAcknowledged: true,
        finiteRepeat: 2,
      });
    }
    expect(selectedLoopClipIds.value).toEqual(['group-history']);
    expect(selectedLoopClipId.value).toBe('group-history');
    expect(selectedKeyIds.value).toEqual([]);
    expect(selectionAnchorKeyId.value).toBeNull();
    expect(test.getCurrentFrame()).toBe(6);

    expect(await test.executeMoveGroup('group-history', 2)).toBe(true);
    expect(test.accept()).toBe('accepted');
    settleStudioSelection();
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(selectedLoopClipIds.value).toEqual(['group-history']);
    expect(selectedLoopClipId.value).toBe('group-history');
    expect(selectedKeyIds.value).toEqual([]);
    expect(selectionAnchorKeyId.value).toBeNull();
    expect(test.getCurrentFrame()).toBe(6);
    const moveOperationId = test.getPayload()?.operationId;
    if (!moveOperationId) throw new Error('Expected accepted move operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(moveOperationId, 'release')).toBe(true);
    const afterMove = test.getCanonicalDocument();

    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    settleStudioSelection();
    expect(availability.value).toEqual({ undo: 0, redo: 1 });
    expect(selectedLoopClipIds.value).toEqual(['group-history']);
    expect(selectedLoopClipId.value).toBe('group-history');
    expect(selectedKeyIds.value).toEqual([]);
    expect(selectionAnchorKeyId.value).toBeNull();
    expect(test.getCurrentFrame()).toBe(6);
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected accepted Undo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    const afterUndo = test.getCanonicalDocument();

    expect(await history.redo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    settleStudioSelection();
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(selectedLoopClipIds.value).toEqual(['group-history']);
    expect(selectedLoopClipId.value).toBe('group-history');
    expect(selectedKeyIds.value).toEqual([]);
    expect(selectionAnchorKeyId.value).toBeNull();
    expect(test.getCurrentFrame()).toBe(6);
    const redoOperationId = test.getPayload()?.operationId;
    if (!redoOperationId) throw new Error('Expected accepted Redo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(redoOperationId, 'release')).toBe(true);
    const afterRedo = test.getCanonicalDocument();

    expect.soft(afterMove).toEqual(expectedAfter);
    expect.soft(afterUndo).toEqual(before);
    expect.soft(afterRedo).toEqual(expectedAfter);
    expect.soft(expectedAfter.incomingInterpolationBreakKeyIds).toEqual(['D']);
  });
});

describe('Phase 43.3 move-group override publication', () => {
  it('translates the canonical matching override record with its moved Group reference', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ existingOverride: true, cursorAppFrame: 4 });
    test.seedGroupDocument(before);
    const originalOverride = before.groupOverrideRecords?.[0];
    if (!originalOverride) throw new Error('Expected canonical Group override record.');

    expect(await test.executeMoveGroup('group-1', 3)).toBe(true);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'move-group',
      groupOverrideRecords: [{
        keyId: originalOverride.keyId,
        appFrame: 3,
        payload: {
          ...originalOverride.payload,
          appFrame: 3,
        },
      }],
      loopClips: [expect.objectContaining({
        loopId: 'group-1',
        frameOverrides: [{ appFrame: 3, keyId: originalOverride.keyId }],
      })],
    });

    expect(test.accept()).toBe('accepted');
    expect(test.getGroupOverrideRecords()).toEqual([{
      ...originalOverride,
      appFrame: 3,
      payload: { ...originalOverride.payload, appFrame: 3 },
    }]);
  });

  it('fails closed before publication when another Group references the moved override payload', async () => {
    const test = harness();
    const before = groupLifecycleDocument({
      existingOverride: true,
      sharedOverrideReference: true,
      cursorAppFrame: 4,
    });
    test.seedGroupDocument(before);
    const intent = {
      kind: 'move-group',
      loopId: 'group-1',
      destinationPlacementStart: 3,
    } as const;
    const isolatedResolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: before.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      intent,
      parentEndExclusive: before.capacity,
      capacity: before.capacity,
      interpolationEnabled: before.interpolation.enabled,
      loopClips: [before.loopClips[0]],
      groupOverrideRecords: before.groupOverrideRecords,
      incomingInterpolationBreakKeyIds: before.incomingInterpolationBreakKeyIds,
    });
    if (!isolatedResolution.ok) throw new Error(isolatedResolution.failure.text);
    const movedPrimary = isolatedResolution.proposal.nextLoopClips?.[0];
    if (!movedPrimary) throw new Error('Expected moved primary Group.');
    const proposal = {
      ...isolatedResolution.proposal,
      nextLoopClips: [movedPrimary, before.loopClips[1]],
    };

    expect(await test.coordinator.executePhysicalEdit({
      proposal,
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'move-group',
      intent,
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
    })).toBe(false);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getGroupOverrideRecords()).toEqual(before.groupOverrideRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
  });
});

describe('Phase 43.2 accepted source-phase Group Paint settlement', () => {
  it('does not wait on the live-pixel transaction that is dispatching Group Paint', async () => {
    const test = harness();
    test.seedGroupDocument(groupLifecycleDocument({ gapAt: 4 }));

    expect(await test.executeGroupPaint(4, 'override-gap-4')).toBe(true);

    expect(test.flushLivePixels).not.toHaveBeenCalled();
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledOnce();
  });

  it('transports a first-cycle source-frame override without mutating the ordinary source record', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ sharedSourceOwner: true, cursorAppFrame: 0 });
    test.seedGroupDocument(before);

    expect(await test.executeGroupPaint(0, 'override-source-0', testWebpBytes('U09VUkNFLUNPVw=='))).toBe(true);

    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getPayload()).toMatchObject({
      groupOverrideRecords: [{
        keyId: 'override-source-0',
        appFrame: 0,
        payload: { appFrame: 0, bytes: testWebpBytes('U09VUkNFLUNPVw==') },
      }],
    });
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledOnce();
  });

  it('does not self-flush an existing phase override while its live-pixel transaction is committing', async () => {
    const test = harness();
    test.seedGroupDocument(groupLifecycleDocument({ existingOverride: true }));

    expect(await test.executeGroupPaint(4, 'override-4')).toBe(true);

    expect(test.flushLivePixels).not.toHaveBeenCalled();
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledOnce();
  });

  it('settles when the live-pixel commit itself dispatches existing-override Group Paint', async () => {
    const transactions = createRotoLivePixelCacheTransactions();
    const identity = {
      launchId: 'launch-1',
      layerId: 'layer-1',
      keyId: 'group:group-1:phase:0',
      contentRevision: groupLifecycleDocument({ existingOverride: true }).revision,
      appFrame: 4,
    };
    const test = harness({
      flushLivePixels: () => transactions.flush(identity),
    });
    test.seedGroupDocument(groupLifecycleDocument({ existingOverride: true }));

    const capture = transactions.capture({
      identity,
      resolveCurrent: () => identity,
      produce: async () => testWebpBytes('U0VDT05ELVNUUk9LRQ=='),
      commit: (bytes) => test.executeGroupPaint(4, 'override-4', bytes),
    });

    await expect(Promise.race([
      capture,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Group Paint transaction deadlocked.')), 100)),
    ])).resolves.toBe(true);
    expect(test.flushLivePixels).not.toHaveBeenCalled();
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledOnce();
  });

  it('refills every deleted phase occurrence only after exact acknowledgement', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ gapAt: 4 });
    test.seedGroupDocument(before);
    test.seedCacheFrames([0, 2, 4]);
    const acceptedEvents: unknown[] = [];
    const unsubscribe = test.coordinator.acceptedOutput.subscribe((value) => {
      if (value) acceptedEvents.push(value);
    });

    expect(await test.executeGroupPaint(4, 'override-gap-4')).toBe(true);
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.reconcileCurrentFrame).not.toHaveBeenCalled();
    expect(test.getPayload()).toMatchObject({
      operationKind: 'paint-group-frame',
      startFrame: 4,
      selectedKeyId: null,
      selectedAppFrame: null,
      semanticDelta: {
        kind: 'paint-group-frame',
        groupId: 'group-1',
        appFrame: 4,
        phaseAppFrame: 0,
        affectedAppFrames: [0, 2, 4],
        overrideKeyId: 'override-gap-4',
        createdOverride: true,
        filledDeletedOccurrence: true,
      },
    });

    expect(test.accept()).toBe('accepted');
    expect(test.getGroupOverrideRecords().find((entry) => entry.keyId === 'override-gap-4')).toMatchObject({
      appFrame: 0,
      payload: { appFrame: 0, bytes: testWebpBytes('UEFJTlQ=') },
    });
    expect(test.getLoopClips()[0]).toMatchObject({
      syncState: 'modified',
      visibleRanges: [{ start: 0, endExclusive: 6 }],
      frameOverrides: [{ appFrame: 0, keyId: 'override-gap-4' }],
    });
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.getCacheFacts()).toMatchObject({
      frameStates: [],
      previewFrames: [[1, expect.anything()]],
      capturedFrames: [[8, expect.anything()]],
      confirmedFrames: [[9, expect.anything()]],
    });
    expect(test.reconcileCurrentFrame).toHaveBeenCalledOnce();
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(4);
    expect(acceptedEvents).toHaveLength(1);
    expect(test.releaseLease).not.toHaveBeenCalled();
    expect(test.coordinator.acknowledgePhysicalEditSettlement(test.getPayload()!.operationId, 'release')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledWith(test.leaseToken);
    unsubscribe();
  });

  it('reuses one canonical phase override and remains Modified on repaint', async () => {
    const test = harness();
    test.seedGroupDocument(groupLifecycleDocument({ existingOverride: true }));

    expect(await test.executeGroupPaint(4, 'override-4', testWebpBytes('UkVQQUlOVA=='))).toBe(true);
    expect(test.accept()).toBe('accepted');
    expect(test.getGroupOverrideRecords().filter((entry) => entry.keyId === 'override-4')).toHaveLength(1);
    expect(test.getGroupOverrideRecords().find((entry) => entry.keyId === 'override-4')?.payload.bytes).toEqual(testWebpBytes('UkVQQUlOVA=='));
    expect(test.getLoopClips()[0]).toMatchObject({
      syncState: 'modified',
      frameOverrides: [{ appFrame: 0, keyId: 'override-4' }],
    });
  });

  it('materializes one source phase without changing its source cycle or sharing Group', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ sharedSourceOwner: true, cursorAppFrame: 3 });
    test.seedGroupDocument(before);

    expect(await test.executeGroupPaint(3, 'override-3')).toBe(true);
    expect(test.accept()).toBe('accepted');

    expect(test.getGroupOverrideRecords().filter((entry) => entry.keyId === 'override-3')).toEqual([
      expect.objectContaining({ appFrame: 1, payload: expect.objectContaining({ appFrame: 1, bytes: testWebpBytes('UEFJTlQ=') }) }),
    ]);
    expect(test.getRecords().find((entry) => entry.keyId === 'A')).toEqual(before.realKeyRecords.find((entry) => entry.keyId === 'A'));
    expect(test.getRecords().find((entry) => entry.keyId === 'B')).toEqual(before.realKeyRecords.find((entry) => entry.keyId === 'B'));
    expect(test.getLoopClips()).toEqual([
      expect.objectContaining({
        loopId: 'group-1',
        syncState: 'modified',
        frameOverrides: [{ appFrame: 1, keyId: 'override-3' }],
      }),
      before.loopClips[1],
    ]);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(3);
  });

  it('preserves existing Group content and reloads accepted authority on parent rejection', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ sharedSourceOwner: true, cursorAppFrame: 3 });
    test.seedGroupDocument(before);

    expect(await test.executeGroupPaint(3, 'override-3')).toBe(true);
    expect(test.reject()).toBe('accepted');

    expect(test.getCanonicalDocument()).toEqual(before);
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledOnce();
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(3);
  });

  it('publishes zero child/cache/history surfaces on parent rejection', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ gapAt: 4 });
    test.seedGroupDocument(before);
    test.seedCacheFrames([0, 2, 4]);
    const beforeCacheFacts = test.getCacheFacts();

    expect(await test.executeGroupPaint(4, 'override-gap-4')).toBe(true);
    expect(test.reject()).toBe('accepted');
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.replaceRecords).not.toHaveBeenCalled();
    expect(test.replaceLoopClips).not.toHaveBeenCalled();
    expect(test.getCacheFacts()).toEqual(beforeCacheFacts);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledOnce();
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(4);
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.coordinator.failureOutput.value?.reason).toBe('parent-rejection');
    expect(test.releaseLease).toHaveBeenCalledWith(test.leaseToken);
  });

  it('restores the accepted before snapshot and transfers ownership when deferred Group publication cannot finish', async () => {
    const test = harness({ failFirstLoopReplace: true });
    const before = groupLifecycleDocument({ gapAt: 4 });
    test.seedGroupDocument(before);

    expect(await test.executeGroupPaint(4, 'override-gap-4')).toBe(true);
    expect(test.accept()).toBe('accepted');
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.coordinator.failureOutput.value?.reason).toBe('exception');
    expect(test.transferLeaseToRecovery).toHaveBeenCalledWith(test.leaseToken);
    expect(test.releaseLease).not.toHaveBeenCalled();
    expect(test.coordinator.recoveryLease.value).toBe(test.recoveryLeaseToken);
  });

  it('self-heals a recovery lease left by a deferred Group publication failure so the next edit proceeds (G-43.6-2)', async () => {
    const test = harness({ failFirstLoopReplace: true });
    const before = groupLifecycleDocument({ gapAt: 4 });
    test.seedGroupDocument(before);

    expect(await test.executeGroupPaint(4, 'override-gap-4')).toBe(true);
    expect(test.accept()).toBe('accepted');
    expect(test.transferLeaseToRecovery).toHaveBeenCalledWith(test.leaseToken);
    expect(test.releaseLease).not.toHaveBeenCalled();
    expect(test.coordinator.recoveryLease.value).toBe(test.recoveryLeaseToken);

    expect(await test.executeGroupPaint(4, 'override-gap-4')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledWith(test.recoveryLeaseToken);
    expect(test.coordinator.recoveryLease.value).toBeNull();
  });

  it('releases a held recovery lease on unmount so a remount does not block edits (43.6 WR-03)', async () => {
    const test = harness({ failFirstLoopReplace: true });
    const before = groupLifecycleDocument({ gapAt: 4 });
    test.seedGroupDocument(before);

    expect(await test.executeGroupPaint(4, 'override-gap-4')).toBe(true);
    expect(test.accept()).toBe('accepted');
    expect(test.coordinator.recoveryLease.value).toBe(test.recoveryLeaseToken);
    expect(test.releaseLease).not.toHaveBeenCalledWith(test.recoveryLeaseToken);

    // Simulate Studio unmount (window close while a recovery lease is held).
    unmountCleanup.current?.();

    // The orphaned recovery token must be released so a fresh coordinator's
    // self-heal is not the only path out of the session-permanent block.
    expect(test.releaseLease).toHaveBeenCalledWith(test.recoveryLeaseToken);
    expect(test.coordinator.recoveryLease.value).toBeNull();
  });
});

describe('Phase 43.2 accepted Group lifecycle delete settlement', () => {
  it('rejects stale split authority atomically and immediately reuses the same layer for Delete Group', async () => {
    const test = harness();
    const before = groupLifecycleDocument({
      existingOverride: true,
      selectedKeyId: 'A',
      cursorAppFrame: 0,
      sharedSourceOwner: true,
    });
    test.seedGroupDocument(before);
    test.setStudioSelection(null, 4);
    const beforeCacheFacts = test.getCacheFacts();
    const beforeRevision = test.getCanonicalDocument().revision;

    expect(await test.executeDeleteGroup()).toBe(false);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(test.getCanonicalDocument().revision).toBe(beforeRevision);
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.getCanonicalSelection()).toEqual({ selectedKeyId: 'A', cursorAppFrame: 0 });
    expect(test.getStudioSelection()).toEqual({ selectedKeyId: null, cursorAppFrame: 4 });
    expect(test.getCacheFacts()).toEqual(beforeCacheFacts);
    expect(test.acceptedEvents).toEqual([]);
    expect(test.versionEvents).toEqual([]);
    expect(test.historyCommands).toEqual([]);
    expect(test.registerPendingSettlement).not.toHaveBeenCalled();
    expect(test.clearPendingSettlement).toHaveBeenCalledTimes(1);
    expect(test.acquireLease).toHaveBeenCalledTimes(1);
    expect(test.releaseLease).toHaveBeenCalledTimes(1);
    expect(test.coordinator.pendingOperationId.value).toBeNull();
    expect(test.coordinator.failureOutput.value).toBeNull();

    test.publishCanonicalGroupSelection(4);

    expect(await test.executeDeleteGroup()).toBe(true);
    expect(test.acquireLease).toHaveBeenCalledTimes(2);
    expect(test.releaseLease).toHaveBeenCalledTimes(1);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'delete-group',
      startFrame: 4,
      expectedRevision: beforeRevision,
      selectedKeyId: null,
      selectedAppFrame: null,
      semanticDelta: {
        kind: 'delete-group',
        groupId: 'group-1',
        cleanupKeyIds: ['override-4'],
      },
    });
    expect(test.accept()).toBe('accepted');
    expect(test.getRecords().map((entry) => entry.keyId)).toEqual(['A', 'B']);
    expect(test.getLoopClips()).toEqual([
      expect.objectContaining({
        loopId: 'group-shared',
        scriptId: 'action-1',
        provenanceState: 'attached',
        sourceKeyIds: ['A', 'B'],
      }),
    ]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.getCacheFacts()).toEqual(beforeCacheFacts);
    expect(test.acceptedEvents).toHaveLength(1);
    expect(test.versionEvents).toEqual([1]);
    expect(test.historyCommands).toEqual([test.getPayload()!.operationId]);
    expect(test.registerPendingSettlement).toHaveBeenCalledTimes(1);
    expect(test.clearPendingSettlement).toHaveBeenCalledTimes(2);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(4);
    expect(test.coordinator.acknowledgePhysicalEditSettlement(test.getPayload()!.operationId, 'release')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledTimes(2);
  });

  it('accepts Delete Frame after Group selection republishes canonical null-key authority', async () => {
    const test = harness();
    const before = groupLifecycleDocument({
      selectedKeyId: 'A',
      cursorAppFrame: 0,
    });
    test.seedGroupDocument(before);
    test.setStudioSelection(null, 3);

    expect(await test.executeDeleteGroupFrame(3)).toBe(false);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.releaseLease).toHaveBeenCalledTimes(1);

    const acceptedEvents: unknown[] = [];
    const unsubscribe = test.coordinator.acceptedOutput.subscribe((value) => {
      if (value) acceptedEvents.push(value);
    });
    test.publishCanonicalGroupSelection(3);

    expect(await test.executeDeleteGroupFrame(3)).toBe(true);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'delete-group-frame',
      startFrame: 3,
      selectedKeyId: null,
      selectedAppFrame: null,
      semanticDelta: {
        kind: 'delete-group-frame',
        groupId: 'group-1',
        appFrame: 3,
        phaseAppFrame: 1,
        affectedAppFrames: [1, 3, 5],
        cleanupKeyIds: [],
      },
    });
    expect(test.accept()).toBe('accepted');
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual([
      expect.objectContaining({
        loopId: 'group-1',
        provenanceState: 'attached',
        phaseOrigin: 0,
        syncState: 'modified',
        visibleRanges: [
          { start: 0, endExclusive: 1 },
          { start: 2, endExclusive: 3 },
          { start: 4, endExclusive: 5 },
        ],
      }),
    ]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(3);
    expect(acceptedEvents).toHaveLength(1);
    expect(test.coordinator.acknowledgePhysicalEditSettlement(test.getPayload()!.operationId, 'release')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it('accepts Delete Rails as one parent-authority command with no child intent', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ sharedSourceOwner: true });
    test.seedGroupDocument(before);
    const acceptedEvents: unknown[] = [];
    const unsubscribe = test.coordinator.acceptedOutput.subscribe((value) => {
      if (value) acceptedEvents.push(value);
    });

    expect(await test.executeDeleteRails([{ kind: 'loop', loopId: 'group-1' }])).toBe(true);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'delete-rails',
      startFrame: 4,
      expectedRevision: before.revision,
      selectedKeyId: null,
      selectedAppFrame: null,
      semanticDelta: {
        kind: 'delete-rails',
        members: [{ kind: 'loop', loopId: 'group-1' }],
        cleanupKeyIds: [],
      },
    });
    expect(test.accept()).toBe('accepted');
    expect(test.getRecords().map((entry) => entry.keyId)).toEqual(['A', 'B']);
    expect(test.getLoopClips()).toEqual([
      expect.objectContaining({ loopId: 'group-shared' }),
    ]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(4);
    expect(acceptedEvents).toHaveLength(1);
    expect(test.coordinator.acknowledgePhysicalEditSettlement(test.getPayload()!.operationId, 'release')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('rejects a stale Delete Rails set fail-closed before staging or transport', async () => {
    const test = harness();
    const before = groupLifecycleDocument();
    test.seedGroupDocument(before);

    expect(await test.executeDeleteRails([{ kind: 'key-rail', firstKeyId: 'A', keyIds: ['A'] }])).toBe(false);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.getCanonicalSelection()).toEqual({ selectedKeyId: null, cursorAppFrame: 4 });
    expect(test.releaseLease).toHaveBeenCalledTimes(1);
    expect(test.coordinator.pendingOperationId.value).toBeNull();
    expect(test.coordinator.failureOutput.value).toBeNull();
  });

  it('releases a Delete Rails settlement with a divergent semantic delta without success', async () => {
    const test = harness();
    const before = groupLifecycleDocument();
    test.seedGroupDocument(before);

    expect(await test.executeDeleteRails([{ kind: 'loop', loopId: 'group-1' }])).toBe(true);
    expect(test.mismatchDelta({
      kind: 'delete-rails',
      members: [
        { kind: 'loop', loopId: 'group-1' },
        { kind: 'loop', loopId: 'group-extra' },
      ],
      cleanupKeyIds: [],
      previousRevision: before.revision,
      nextRevision: 'revision-other',
    })).toBe('mismatch');
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    // 260921-c7x: the mismatch is TERMINAL — the pending slot and the lease are
    // released on the spot instead of holding the global latch until the 5s
    // timeout. Nothing published, so nothing to restore.
    expect(test.coordinator.failureOutput.value?.reason).toBe('settlement-mismatch');
    expect(test.releaseLease).toHaveBeenCalled();
    expect(test.coordinator.pendingOperationId.value).toBeNull();
    expect(test.reconcileCurrentFrame).not.toHaveBeenCalled();
  });

  // 261117-e6j: the reported regression. A drifted publication runs AFTER the
  // child published a complete document and the parent committed, so the
  // failure must RELEASE the exclusive lease instead of transferring it to
  // recovery ownership — a recovery lease keeps the store's availability gate
  // false, which locks every Studio mutation surface until the window closes.
  it('releases a drifted publication so the next Delete Rails can start and names the failing sub-check', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ sharedSourceOwner: true });
    test.seedGroupDocument(before);
    test.driftNextPublication();

    expect(await test.executeDeleteRails([{ kind: 'loop', loopId: 'group-1' }])).toBe(true);
    expect(test.accept()).toBe('accepted');

    const failure = test.coordinator.failureOutput.value;
    expect(failure?.reason).toBe('settlement-mismatch');
    expect(test.coordinator.acceptedOutput.value).toBeNull();
    expect(test.clearPendingSettlement).toHaveBeenCalled();
    const stagedRevision = test.makeResult().stagedRevision;
    const driftedRevision = test.getCanonicalDocument().revision;
    expect(driftedRevision).not.toBe(stagedRevision);
    const detail = String(failure?.error);
    expect(detail.startsWith('Published physical document drifted before settlement')).toBe(true);
    expect(detail).toContain('revision');
    expect(detail).toContain(stagedRevision);
    expect(detail).toContain(driftedRevision);

    // The wedge is gone: no recovery ownership survives the failed settlement.
    expect(test.transferLeaseToRecovery).not.toHaveBeenCalled();
    expect(test.releaseLease).toHaveBeenCalledWith(test.leaseToken);
    expect(test.coordinator.recoveryLease.value).toBeNull();
    expect(test.coordinator.pendingOperationId.value).toBeNull();

    test.setConciseMessage.mockClear();
    test.sendPhysicalEditPayload.mockClear();
    expect(await test.executeDeleteRails([{ kind: 'loop', loopId: 'group-shared' }])).toBe(true);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
    expect(test.setConciseMessage).not.toHaveBeenCalledWith('A Roto physical edit is already in flight.');
  });

  it('deletes one repeated source phase only after acknowledgement and holds the lease through settlement', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ existingOverride: true });
    test.seedGroupDocument(before);
    const acceptedEvents: unknown[] = [];
    const unsubscribe = test.coordinator.acceptedOutput.subscribe((value) => {
      if (value) acceptedEvents.push(value);
    });

    expect(await test.executeDeleteGroupFrame(4)).toBe(true);
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'delete-group-frame',
      startFrame: 4,
      semanticDelta: {
        kind: 'delete-group-frame',
        groupId: 'group-1',
        appFrame: 4,
        phaseAppFrame: 0,
        affectedAppFrames: [0, 2, 4],
        cleanupKeyIds: ['override-4'],
      },
    });

    expect(test.accept()).toBe('accepted');
    expect(test.getRecords().map((entry) => entry.keyId)).toEqual(['A', 'B']);
    expect(test.getLoopClips()).toEqual([
      expect.objectContaining({
        loopId: 'group-1',
        phaseOrigin: 0,
        syncState: 'modified',
        visibleRanges: [
          { start: 1, endExclusive: 2 },
          { start: 3, endExclusive: 4 },
          { start: 5, endExclusive: 6 },
        ],
        frameOverrides: [],
      }),
    ]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(4);
    expect(acceptedEvents).toHaveLength(1);
    expect(test.releaseLease).not.toHaveBeenCalled();
    expect(test.coordinator.acknowledgePhysicalEditSettlement(test.getPayload()!.operationId, 'release')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledWith(test.leaseToken);
    unsubscribe();
  });

  it('deletes the complete Group and uniquely owned physical facts while preserving the Action provenance contract', async () => {
    const test = harness();
    const before = groupLifecycleDocument({ existingOverride: true });
    test.seedGroupDocument(before);

    expect(await test.executeDeleteGroup()).toBe(true);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'delete-group',
      startFrame: 4,
      semanticDelta: {
        kind: 'delete-group',
        groupId: 'group-1',
        cleanupKeyIds: ['A', 'B', 'override-4'],
      },
    });

    expect(test.accept()).toBe('accepted');
    expect(test.getRecords()).toEqual([]);
    expect(test.getLoopClips()).toEqual([]);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual([]);
    expect(test.coordinator.acceptedOutput.value).toMatchObject({
      operationKind: 'delete-group',
      before: {
        loopClips: [expect.objectContaining({ provenanceState: 'attached' })],
      },
      after: { loopClips: [] },
    });
  });

  it('publishes one complete child document for an accepted Group frame deletion', async () => {
    const test = harness();
    const before = groupLifecycleDocument();
    test.seedGroupDocument(before);
    test.resetStructuralPublicationCount();

    expect(await test.executeDeleteGroupFrame(4)).toBe(true);
    expect(test.accept()).toBe('accepted');

    expect(test.getStructuralPublicationCount()).toBe(1);
    expect(test.getLoopClips()[0]).toMatchObject({
      syncState: 'modified',
      visibleRanges: [
        { start: 1, endExclusive: 2 },
        { start: 3, endExclusive: 4 },
        { start: 5, endExclusive: 6 },
      ],
    });
  });

  it('publishes no child state on rejection and transfers recovery ownership after partial accepted cleanup', async () => {
    const rejected = harness();
    const before = groupLifecycleDocument({ existingOverride: true });
    rejected.seedGroupDocument(before);

    expect(await rejected.executeDeleteGroupFrame(4)).toBe(true);
    expect(rejected.reject()).toBe('accepted');
    expect(rejected.getRecords()).toEqual(before.realKeyRecords);
    expect(rejected.getLoopClips()).toEqual(before.loopClips);
    expect(rejected.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(rejected.reconcileCurrentFrame).not.toHaveBeenCalled();
    expect(rejected.coordinator.acceptedOutput.value).toBeNull();

    const cleanupFailure = harness({ failFirstLoopReplace: true });
    cleanupFailure.seedGroupDocument(before);
    expect(await cleanupFailure.executeDeleteGroup()).toBe(true);
    expect(cleanupFailure.accept()).toBe('accepted');
    expect(cleanupFailure.getRecords()).toEqual(before.realKeyRecords);
    expect(cleanupFailure.getLoopClips()).toEqual(before.loopClips);
    expect(cleanupFailure.getIncomingInterpolationBreakKeyIds()).toEqual(['B']);
    expect(cleanupFailure.coordinator.acceptedOutput.value).toBeNull();
    expect(cleanupFailure.coordinator.failureOutput.value?.reason).toBe('exception');
    expect(cleanupFailure.transferLeaseToRecovery).toHaveBeenCalledWith(cleanupFailure.leaseToken);
    expect(cleanupFailure.releaseLease).not.toHaveBeenCalled();
  });
});

describe('Phase 43.2 leased source-phase Paint coordinator tracer', () => {
  function groupDocument() {
    const records = [record('A', 0), record('B', 1)];
    const loopClips = [{
      loopId: 'group-1',
      placementStart: 0,
      sourceKeyIds: ['A', 'B'],
      repeat: 3 as const,
      mode: 'progressive' as const,
      syncState: 'synchronized' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 0,
      originalEndExclusive: 6,
      visibleRanges: [{ start: 0, endExclusive: 6 }],
      frameOverrides: [],
    }];
    return parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: records,
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 4,
      revision: buildPhysicPaintRotoPhysicalRevision(records, INTERPOLATION, loopClips),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
  }

  it('acquires before the final snapshot, propagates one token, records one history command, and releases after settlement', async () => {
    const document = groupDocument();
    const order: string[] = [];
    const token = Object.freeze({ projectContextId: 'project-1', layerId: 'layer-1', trackId: 'track-1', generation: 1, owner: 'exclusive' as const });
    const recordHistory = vi.fn();
    const releaseLease = vi.fn(() => { order.push('release'); return true; });
    const result = await executePhysicPaintRotoGroupFramePaintTransaction({
      projectContextId: 'project-1',
      layerId: 'layer-1',
      launchOperationId: 'launch-1',
      groupId: 'group-1',
      appFrame: 4,
      overrideKeyId: 'override-4',
      renderedPayload: { frameIndex: 0, appFrame: 4, bytes: testWebpBytes('iVBORw0KGgo=') },
    }, {
      acquireLease: () => { order.push('acquire'); return token; },
      getAcceptedDocument: () => { order.push('snapshot'); return document; },
      publish: async (request) => {
        order.push('publish');
        expect(request.leaseToken).toBe(token);
        return { ok: true, acceptedDocument: request.proposal, historyCommandId: request.operationId };
      },
      recordHistory: (command) => { order.push('history'); recordHistory(command); },
      releaseLease,
      createOperationId: () => 'paint-op-1',
    });

    expect(result).toMatchObject({ ok: true, historyCommandId: 'paint-op-1' });
    expect(order).toEqual(['acquire', 'snapshot', 'publish', 'history', 'release']);
    expect(recordHistory).toHaveBeenCalledTimes(1);
    expect(releaseLease).toHaveBeenCalledTimes(1);
  });

  it.each(['stale', 'malformed', 'changed-payload', 'missing-token', 'mismatched-token', 'replayed-token'] as const)(
    'releases without history when the parent rejects %s publication',
    async (reason) => {
      const document = groupDocument();
      const recordHistory = vi.fn();
      const releaseLease = vi.fn(() => true);
      const result = await executePhysicPaintRotoGroupFramePaintTransaction({
        projectContextId: 'project-1',
        layerId: 'layer-1',
        launchOperationId: 'launch-1',
        groupId: 'group-1',
        appFrame: 4,
        overrideKeyId: 'override-4',
        renderedPayload: { frameIndex: 0, appFrame: 4, bytes: testWebpBytes('iVBORw0KGgo=') },
      }, {
        acquireLease: () => Object.freeze({ projectContextId: 'project-1', layerId: 'layer-1', trackId: 'track-1', generation: 1, owner: 'exclusive' as const }),
        getAcceptedDocument: () => document,
        publish: async () => ({ ok: false, reason }),
        recordHistory,
        releaseLease,
        createOperationId: () => 'paint-op-rejected',
      });

      expect(result).toEqual({ ok: false, reason });
      expect(recordHistory).not.toHaveBeenCalled();
      expect(releaseLease).toHaveBeenCalledTimes(1);
    },
  );
});

describe('useRotoPhysicalEditCoordinator rail-set paste (quick 260820-bjw)', () => {
  const pastePng = (label: string) => testWebpBytes(`paste-${label}`);
  const pasteRecord = (keyId: string, appFrame: number): PhysicPaintRotoRealKeyRecord => ({
    kind: 'real-key',
    keyId,
    appFrame,
    payload: { frameIndex: 0, appFrame, bytes: pastePng(keyId), width: 100, height: 80 },
  });

  function twoKeyRailDocument(
    capacity = 100,
    railMotions: readonly PhysicPaintRotoRailMotionRecord[] = [],
  ) {
    const records = [pasteRecord('k0', 0), pasteRecord('k2', 2), pasteRecord('k6', 6), pasteRecord('k8', 8)];
    return parsePhysicPaintRotoPhysicalDocument({
      capacity,
      realKeyRecords: records,
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 10,
      revision: buildPhysicPaintRotoPhysicalRevision(records, INTERPOLATION, [], ['k6'], [], railMotions),
      loopClips: [],
      railMotions,
      incomingInterpolationBreakKeyIds: ['k6'],
    });
  }

  /** 261108-gh0: one channel carrying the two whole-timeline wiggle members. */
  function channelMotion(
    wiggle: number,
    wiggleGlobal: boolean,
  ): readonly PhysicPaintRotoRailMotionRecord[] {
    return Object.freeze([
      Object.freeze({
        railId: 'rail',
        anchorKeyId: 'k0',
        channels: Object.freeze([
          Object.freeze({
            id: 'scale' as const,
            wiggle,
            wiggleGlobal,
            keys: Object.freeze([
              Object.freeze({ frame: 0, value: 1, easing: 'ease' as const, wiggle: 0 }),
            ]),
          }),
        ]),
      }),
    ]);
  }

  function copyPayload(
    railMotions: readonly PhysicPaintRotoRailMotionRecord[] = [],
  ): RotoRailSetCopyPayload {
    return Object.freeze({
      anchorAppFrame: 0,
      // '' = legacy payload with no track context (46-03).
      sourceTrackId: '',
      // 59-15 Gate B: this fixture's rails carry no motion.
      railMotions,
      members: Object.freeze([
        Object.freeze({
          kind: 'key-rail' as const,
          firstKeyId: 'k0',
          firstKeyFrame: 0,
          firstKeyOwnsIncomingBreak: false,
          // 261108-gh0: a member that carries motion must claim its source rail
          // (59-15 Gate B), so the paste test can freeze a non-empty collection.
          ...(railMotions.length > 0 ? { sourceRailId: 'rail' as const } : {}),
          entries: Object.freeze([
            Object.freeze({
              sourceKeyId: 'k0',
              sourceAppFrame: 0,
              ownsIncomingBreak: false,
              payload: { frameIndex: 0, appFrame: 0, bytes: pastePng('k0'), width: 100, height: 80 },
            }),
            Object.freeze({
              sourceKeyId: 'k2',
              sourceAppFrame: 2,
              ownsIncomingBreak: false,
              payload: { frameIndex: 0, appFrame: 2, bytes: pastePng('k2'), width: 100, height: 80 },
            }),
          ]),
        }),
        Object.freeze({
          kind: 'key-rail' as const,
          firstKeyId: 'k6',
          firstKeyFrame: 6,
          firstKeyOwnsIncomingBreak: true,
          entries: Object.freeze([
            Object.freeze({
              sourceKeyId: 'k6',
              sourceAppFrame: 6,
              ownsIncomingBreak: true,
              payload: { frameIndex: 0, appFrame: 6, bytes: pastePng('k6'), width: 100, height: 80 },
            }),
            Object.freeze({
              sourceKeyId: 'k8',
              sourceAppFrame: 8,
              ownsIncomingBreak: false,
              payload: { frameIndex: 0, appFrame: 8, bytes: pastePng('k8'), width: 100, height: 80 },
            }),
          ]),
        }),
      ]),
    });
  }

  it('RED: accepts Paste Rails as one parent-authority command with no child intent', async () => {
    const test = harness();
    const before = twoKeyRailDocument();
    test.seedGroupDocument(before);
    const acceptedEvents: unknown[] = [];
    const unsubscribe = test.coordinator.acceptedOutput.subscribe((value) => {
      if (value) acceptedEvents.push(value);
    });

    expect(await test.executePasteRails({ payload: copyPayload(), placementMode: 'paste', destinationAppFrame: 10 })).toBe(true);
    expect(test.getPayload()).toMatchObject({
      operationKind: 'paste',
      startFrame: 10,
      selectedKeyId: null,
      selectedAppFrame: null,
    });
    expect(test.accept()).toBe('accepted');
    // Sources stay; four fresh identities land at the preserved relative layout.
    const sourceIds = new Set(['k0', 'k2', 'k6', 'k8']);
    const freshIds = test.getRecords()
      .map((entry) => entry.keyId)
      .filter((keyId) => !sourceIds.has(keyId));
    expect(freshIds).toHaveLength(4);
    expect(new Set(freshIds).size).toBe(4);
    const freshByFrame = new Map(test.getRecords().map((entry) => [entry.appFrame, entry.keyId]));
    const freshAFirst = freshByFrame.get(10);
    const freshBFirst = freshByFrame.get(16);
    expect(freshAFirst).toBeDefined();
    expect(freshBFirst).toBeDefined();
    // Source-owned break relocates onto the fresh B first key; the rail-boundary
    // rule also gives the fresh A first key a break (any existing content lies to
    // its left), so the pasted set never merges into the source run.
    expect(test.getIncomingInterpolationBreakKeyIds()).toContain(freshBFirst);
    expect(test.getIncomingInterpolationBreakKeyIds()).toContain(freshAFirst);
    expect(test.reconcileCurrentFrame).toHaveBeenCalledWith(10);
    expect(acceptedEvents).toHaveLength(1);
    expect(test.coordinator.acknowledgePhysicalEditSettlement(test.getPayload()!.operationId, 'release')).toBe(true);
    expect(test.releaseLease).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('RED: rejects an empty Paste Rails payload fail-closed before staging or transport', async () => {
    const test = harness();
    const before = twoKeyRailDocument();
    test.seedGroupDocument(before);

    expect(await test.executePasteRails({
      payload: Object.freeze({ anchorAppFrame: 0, sourceTrackId: '', railMotions: Object.freeze([]), members: Object.freeze([]) }) as RotoRailSetCopyPayload,
      placementMode: 'paste',
      destinationAppFrame: 10,
    })).toBe(false);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.getRecords()).toEqual(before.realKeyRecords);
    expect(test.getLoopClips()).toEqual(before.loopClips);
    expect(test.getIncomingInterpolationBreakKeyIds()).toEqual(['k6']);
    expect(test.releaseLease).toHaveBeenCalledTimes(1);
    expect(test.coordinator.pendingOperationId.value).toBeNull();
    expect(test.coordinator.failureOutput.value).toBeNull();
  });

  it('RED (UAT-2): a duplicate-set commit records ONE history command and round-trips Undo/Redo through the real coordinator→history path', async () => {
    const test = harness();
    const before = twoKeyRailDocument(30);
    test.seedGroupDocument(before);
    const { history, availability } = attachGroupReplayHistory(test);

    // Duplicate derives its destination from document facts (last set end 8 →
    // first fitting anchor 10), so no destinationAppFrame is supplied.
    expect(await test.executePasteRails({ payload: copyPayload(), placementMode: 'duplicate' })).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted duplicate-set operation.');
    const after = test.getCanonicalDocument();
    // The original set is unchanged; exactly four fresh identities land at 10/12/16/18.
    const sourceIds = new Set(['k0', 'k2', 'k6', 'k8']);
    const freshIds = after.realKeyRecords.map((entry) => entry.keyId).filter((keyId) => !sourceIds.has(keyId));
    expect(freshIds).toHaveLength(4);
    expect(accepted.operationKind).toBe('paste');
    expect(test.historyCommands).toEqual([accepted.operationId]);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    // Undo restores the exact pre-state.
    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected duplicate-set Undo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });

    // Redo re-applies the exact post-state (fresh identities preserved).
    expect(await history.redo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const redoOperationId = test.getPayload()?.operationId;
    if (!redoOperationId) throw new Error('Expected duplicate-set Redo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(redoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(after);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
  });

  it('RED (UAT-2): a Paste commit records as one command and round-trips Undo/Redo through the real coordinator→history path', async () => {
    const test = harness();
    const before = twoKeyRailDocument(30);
    test.seedGroupDocument(before);
    const { history, availability } = attachGroupReplayHistory(test);

    expect(await test.executePasteRails({ payload: copyPayload(), placementMode: 'paste', destinationAppFrame: 10 })).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted Paste operation.');
    const after = test.getCanonicalDocument();
    expect(accepted.operationKind).toBe('paste');
    expect(test.historyCommands).toEqual([accepted.operationId]);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected Paste Undo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });

    expect(await history.redo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const redoOperationId = test.getPayload()?.operationId;
    if (!redoOperationId) throw new Error('Expected Paste Redo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(redoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(after);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
  });

  it('RED (UAT-3): Duplicate-set Undo survives the operation’s own post-acceptance selection seeding — the first pasted rail becomes the live selection, yet Undo still removes the pasted set (selection/cursor excluded from replay authority)', async () => {
    const test = harness();
    const before = twoKeyRailDocument(30);
    test.seedGroupDocument(before);
    const { history, availability } = attachGroupReplayHistory(test);

    expect(await test.executePasteRails({ payload: copyPayload(), placementMode: 'duplicate' })).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted duplicate-set operation.');
    expect(availability.value).toEqual({ undo: 1, redo: 0 });

    // Native 43.6 aftermath: the pasted set becomes the active selection
    // (anchor = first pasted rail). This mutates the live Studio selection
    // AFTER the paste acceptance recorded its after snapshot (selectedKeyId
    // null). The 43.4 lesson: selection/cursor are not canonical, so Undo must
    // still proceed despite the live selection diverging from the recorded
    // after snapshot.
    const firstPasted = test.getRecords().find((entry) => entry.appFrame === 10);
    if (!firstPasted) throw new Error('Expected a fresh pasted key at frame 10.');
    test.setStudioSelection(firstPasted.keyId, 10);
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    // Undo removes exactly the duplicated rails and restores the exact pre-state.
    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected Duplicate Undo operation id.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });
  });

  it('RED (46 UAT): a LOOP-clip Paste records one command and Undo removes exactly the pasted loop', async () => {
    const clip: PhysicPaintRotoLoopClip = {
      loopId: 'g1',
      placementStart: 0,
      sourceKeyIds: ['s0'],
      repeat: 2,
      mode: 'progressive',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 4,
      visibleRanges: [{ start: 0, endExclusive: 4 }],
      frameOverrides: [],
    };
    const sourceDoc = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: [pasteRecord('s0', 0)],
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision([pasteRecord('s0', 0)], INTERPOLATION, [clip], []),
      loopClips: [clip],
      incomingInterpolationBreakKeyIds: [],
    });
    const built = buildRotoRailSetCopyPayload({ document: sourceDoc, members: [{ kind: 'loop', loopId: 'g1' }] });
    expect(built.ok).toBe(true);
    if (!built.ok) throw new Error(`Loop payload must build: ${built.reason}`);

    const test = harness();
    // Same-track paste: the source loop + its source key must already live in
    // the destination document (the paste duplicates an existing loop).
    const before = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: [pasteRecord('s0', 0)],
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision([pasteRecord('s0', 0)], INTERPOLATION, [clip], []),
      loopClips: [clip],
      incomingInterpolationBreakKeyIds: [],
    });
    test.seedGroupDocument(before);
    const { history, availability } = attachGroupReplayHistory(test);

    expect(await test.executePasteRails({ payload: built.payload, placementMode: 'paste', destinationAppFrame: 5 })).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted loop Paste operation.');
    const after = test.getCanonicalDocument();
    expect(after.loopClips.length).toBe(2);
    expect(accepted.operationKind).toBe('paste');
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected loop Paste Undo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });
  });

  it('RED (46 UAT): a click that moves the cursor BEFORE a paste is captured in the before snapshot, so the undo replay target matches the parent’s live document cursor', async () => {
    const clip: PhysicPaintRotoLoopClip = {
      loopId: 'g1',
      placementStart: 0,
      sourceKeyIds: ['s0'],
      repeat: 2,
      mode: 'progressive',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 4,
      visibleRanges: [{ start: 0, endExclusive: 4 }],
      frameOverrides: [],
    };
    const sourceDoc = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: [pasteRecord('s0', 0)],
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision([pasteRecord('s0', 0)], INTERPOLATION, [clip], []),
      loopClips: [clip],
      incomingInterpolationBreakKeyIds: [],
    });
    const built = buildRotoRailSetCopyPayload({ document: sourceDoc, members: [{ kind: 'loop', loopId: 'g1' }] });
    expect(built.ok).toBe(true);
    if (!built.ok) throw new Error(`Loop payload must build: ${built.reason}`);

    const test = harness();
    const before = parsePhysicPaintRotoPhysicalDocument({
      capacity: 30,
      realKeyRecords: [pasteRecord('s0', 0)],
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision([pasteRecord('s0', 0)], INTERPOLATION, [clip], []),
      loopClips: [clip],
      incomingInterpolationBreakKeyIds: [],
    });
    test.seedGroupDocument(before);
    const { history, availability } = attachGroupReplayHistory(test);

    // The user clicks an empty frame, moving the cursor to 15 before pasting at
    // that frame. publishCanonicalGroupSelection keeps the live and canonical
    // (parent-authority) cursors in lockstep, as a real click does.
    test.publishCanonicalGroupSelection(15);

    expect(await test.executePasteRails({ payload: built.payload, placementMode: 'paste', destinationAppFrame: 15 })).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted click-paste operation.');
    // The before snapshot must reflect the live (clicked) cursor, not a stale
    // commit-anchored cursor, so the parent's replay-target comparison passes.
    expect(accepted.before.currentAppFrame).toBe(15);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected click Paste Undo operation ID.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);
    // Undo restores the exact pre-paste content AND the live cursor from the
    // click (15) — the pre-paste document cursor, not the stale seed cursor.
    expect(test.getCanonicalDocument()).toEqual({ ...before, cursorAppFrame: 15 });
    expect(availability.value).toEqual({ undo: 0, redo: 1 });
  });

  // 261108-gh0: the channel `wiggle`/`wiggleGlobal` members ride the SAME
  // committed clones as the rest of the motion record. A hand-copied
  // `{ id, keys }` in `cloneRailMotions` would silently reset them on every
  // accepted edit, so each committed payload is asserted member by member.
  it('261108-gh0: the channel wiggle pair survives the launch snapshot and the paste commit clone', async () => {
    const test = harness();
    const seededMotion = channelMotion(12, false);
    const before = twoKeyRailDocument(30, seededMotion);
    test.seedGroupDocument(before);
    const pastedMotion = channelMotion(9, true);

    expect(await test.executePasteRails({
      payload: copyPayload(pastedMotion),
      placementMode: 'paste',
      destinationAppFrame: 10,
    })).toBe(true);

    const committed = test.getPayload()?.railMotions?.[0]?.channels[0];
    if (!committed) throw new Error('Expected the Paste payload to carry the copied motion.');
    expect(committed.id).toBe('scale');
    expect(committed.wiggle).toBe(9);
    expect(committed.wiggleGlobal).toBe(true);
    // The deep clone is a distinct object graph, not the frozen proposal.
    expect(committed).not.toBe(pastedMotion[0]?.channels[0]);

    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected an accepted Paste operation.');
    // Launch snapshot: the pre-edit document's 12/false, cloned.
    expect(accepted.before.railMotions[0]?.channels[0]?.wiggle).toBe(12);
    expect(accepted.before.railMotions[0]?.channels[0]?.wiggleGlobal).toBe(false);
    expect(accepted.before.railMotions[0]?.channels[0]).not.toBe(seededMotion[0]?.channels[0]);
    // Accepted document: the pasted 9/true, cloned again.
    expect(accepted.after.railMotions[0]?.channels[0]?.wiggle).toBe(9);
    expect(accepted.after.railMotions[0]?.channels[0]?.wiggleGlobal).toBe(true);
    expect(accepted.after.railMotions[0]?.channels[0]).not.toBe(pastedMotion[0]?.channels[0]);
  });

  it('261108-gh0: an Undo replay ships the pre-edit channel wiggle pair through the committed payload', async () => {
    const test = harness();
    const seededMotion = channelMotion(12, false);
    test.seedGroupDocument(twoKeyRailDocument(30, seededMotion));
    const { history, availability } = attachGroupReplayHistory(test);

    // Forward command: a Paste carrying a DIFFERENT wiggle pair.
    expect(await test.executePasteRails({
      payload: copyPayload(channelMotion(9, true)),
      placementMode: 'paste',
      destinationAppFrame: 10,
    })).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected an accepted Paste operation.');
    expect(accepted.after.railMotions[0]?.channels[0]?.wiggle).toBe(9);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);

    expect(await history.undo()).toBe(true);
    const replayed = test.getPayload()?.railMotions?.[0]?.channels[0];
    if (!replayed) throw new Error('Expected the Undo payload to carry the restored motion.');
    expect(replayed.id).toBe('scale');
    expect(replayed.wiggle).toBe(12);
    expect(replayed.wiggleGlobal).toBe(false);
    expect(replayed.keys).toHaveLength(1);

    expect(test.accept()).toBe('accepted');
    expect(test.getCanonicalDocument().railMotions?.[0]?.channels[0]?.wiggle).toBe(12);
    expect(test.getCanonicalDocument().railMotions?.[0]?.channels[0]?.wiggleGlobal).toBe(false);
  });

  it('261108-gh0: a Paste semantic-delta echo differing only in the channel wiggle pair is a mismatch, never a silent no-op', async () => {
    const test = harness();
    test.seedGroupDocument(twoKeyRailDocument(30));
    expect(await test.executePasteRails({
      payload: copyPayload(channelMotion(9, true)),
      placementMode: 'paste',
      destinationAppFrame: 10,
    })).toBe(true);
    const pendingDelta = test.getPayload()?.semanticDelta;
    if (!pendingDelta || pendingDelta.kind !== 'paste' || !pendingDelta.payload) {
      throw new Error('Expected a paste semantic delta.');
    }
    // The parent echo agrees on everything EXCEPT the channel wiggle pair.
    const altered = {
      ...pendingDelta,
      payload: { ...pendingDelta.payload, railMotions: channelMotion(9, false) },
    };
    expect(test.mismatchDelta(altered)).toBe('mismatch');
  });
});

describe('normalizeLoopClipForPayload — 46 UAT R5 (every shipped clip is lifecycle-complete)', () => {
  it('synthesizes a complete lifecycle for a finite clip with syncState undefined', () => {
    const clip: PhysicPaintRotoLoopClip = {
      loopId: 'm',
      placementStart: 0,
      sourceKeyIds: ['k0', 'k2'],
      repeat: 3,
      mode: 'progressive',
    };
    const normalized = normalizeLoopClipForPayload(clip);
    expect(normalized.syncState).toBe('synchronized');
    expect(normalized.provenanceState).toBe('attached');
    expect(normalized.phaseOrigin).toBe(0);
    expect(normalized.originalEndExclusive).toBe(0 + 2 * 3); // 6
    expect(normalized.visibleRanges).toEqual([{ start: 0, endExclusive: 6 }]);
    expect(normalized.frameOverrides).toEqual([]);
  });

  it('synthesizes a complete lifecycle for an infinity clip (parse never attaches one)', () => {
    const clip: PhysicPaintRotoLoopClip = {
      loopId: 'i',
      placementStart: 4,
      sourceKeyIds: ['k0', 'k5'],
      repeat: 'infinity',
      mode: 'progressive',
    };
    const normalized = normalizeLoopClipForPayload(clip);
    expect(normalized.syncState).toBe('synchronized');
    expect(normalized.provenanceState).toBe('attached');
    expect(normalized.phaseOrigin).toBe(4);
    // One cycle minimum; the resolver extends an infinity+lifecycle clip to capacity.
    expect(normalized.originalEndExclusive).toBe(4 + 2);
    expect(normalized.visibleRanges).toEqual([{ start: 4, endExclusive: 6 }]);
    expect(normalized.frameOverrides).toEqual([]);
  });

  it('leaves an already-lifecycle-complete clip untouched', () => {
    const clip: PhysicPaintRotoLoopClip = {
      loopId: 'g',
      placementStart: 0,
      sourceKeyIds: ['k0'],
      repeat: 2,
      mode: 'static',
      syncState: 'modified',
      provenanceState: 'detached',
      phaseOrigin: 0,
      originalEndExclusive: 2,
      visibleRanges: [{ start: 0, endExclusive: 2 }],
      frameOverrides: [],
    };
    expect(normalizeLoopClipForPayload(clip)).toBe(clip);
  });
});

// 261029-lsr UAT row 4: a replay target is a PRE-EDIT snapshot, and the live
// editor can hold a key selected on the rail while the playhead has moved to a
// different frame. `captureSnapshot` records exactly that pair (commit-anchored
// selection + live cursor), but the document model cannot express it — the
// replay target failed to parse and the whole undo refused with
// "selected identity and cursorAppFrame disagree". The replay keeps the cursor
// (where the user is looking and where the edit disappears) and drops only the
// stale cross-frame selection.
describe('261029-lsr replay target selection normalization', () => {
  function revisionOf(
    test: ReturnType<typeof harness>,
    records: readonly PhysicPaintRotoRealKeyRecord[],
  ): string {
    return buildPhysicPaintRotoPhysicalRevision(
      records,
      INTERPOLATION,
      test.getLoopClips(),
      test.getIncomingInterpolationBreakKeyIds(),
      test.getGroupOverrideRecords(),
    );
  }

  function snapshotFor(
    test: ReturnType<typeof harness>,
    records: readonly PhysicPaintRotoRealKeyRecord[],
    selection: { selectedKeyId: string | null; selectedAppFrame: number | null; currentAppFrame: number },
  ): RotoPhysicalEditSnapshot<null> {
    const revision = revisionOf(test, records);
    return {
      launchOperationId: 'launch-1',
      layerId: 'layer-1',
      projectContextId: 'project-1',
      records,
      groupOverrideRecords: test.getGroupOverrideRecords(),
      interpolation: INTERPOLATION,
      loopClips: test.getLoopClips(),
      railMotions: test.getCanonicalDocument().railMotions ?? [],
      incomingInterpolationBreakKeyIds: test.getIncomingInterpolationBreakKeyIds(),
      capacity: test.getCapacity(),
      expectedRevision: revision,
      stagedRevision: revision,
      selectedKeyId: selection.selectedKeyId,
      selectedAppFrame: selection.selectedAppFrame,
      currentAppFrame: selection.currentAppFrame,
      dirtyFrames: new Set<number>(),
      editableFrames: records.map(({ appFrame }) => appFrame),
      liveOverlayActionCounts: new Map<number, number>(),
      frameStates: new Map<number, unknown>(),
      previewFrames: new Map<number, unknown>(),
      capturedFrames: new Map<number, unknown>(),
      confirmedFrames: new Map<number, unknown>(),
      cachedReference: { url: null, cachedRepaintBase: null },
      engineState: null,
    };
  }

  it('drops a stale cross-frame selection instead of refusing the undo replay', async () => {
    const test = harness();
    const source = test.getRecords();
    const targetRecords = source.filter(({ keyId }) => keyId !== 'Y');
    // Key B lives at frame 1 while the playhead sits at frame 7 — the exact
    // pre-edit pair the live capture records.
    const target = snapshotFor(test, targetRecords, {
      selectedKeyId: 'B',
      selectedAppFrame: 7,
      currentAppFrame: 7,
    });

    const accepted = await test.coordinator.executePhysicalEdit({
      proposal: buildReplayProposal(target),
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'undo',
      selectedKeyId: 'B',
      selectedAppFrame: 7,
      replayTargetSnapshot: target,
      historyProvenance: {
        historyCommandId: 'op-cross-frame',
        historyDirection: 'undo',
        sourceRevision: revisionOf(test, source),
        targetRevision: target.stagedRevision,
      },
    } as never);

    expect(accepted).toBe(true);
    expect(test.getPayload()?.records.map(({ keyId }) => keyId)).toEqual(['A', 'B', 'C', 'X']);
    expect(test.getPayload()?.selectedKeyId).toBeNull();
    expect(test.getPayload()?.selectedAppFrame).toBeNull();
    expect(test.getPayload()?.cursorAppFrame).toBe(7);
  });

  it('keeps a selection that already sits on the cursor', async () => {
    const test = harness();
    const source = test.getRecords();
    const targetRecords = source.filter(({ keyId }) => keyId !== 'Y');
    const target = snapshotFor(test, targetRecords, {
      selectedKeyId: 'X',
      selectedAppFrame: 6,
      currentAppFrame: 6,
    });

    const accepted = await test.coordinator.executePhysicalEdit({
      proposal: buildReplayProposal(target),
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      operationKind: 'undo',
      selectedKeyId: 'X',
      selectedAppFrame: 6,
      replayTargetSnapshot: target,
      historyProvenance: {
        historyCommandId: 'op-selected',
        historyDirection: 'undo',
        sourceRevision: revisionOf(test, source),
        targetRevision: target.stagedRevision,
      },
    } as never);

    expect(accepted).toBe(true);
    expect(test.getPayload()?.selectedKeyId).toBe('X');
    expect(test.getPayload()?.selectedAppFrame).toBe(6);
    expect(test.getPayload()?.cursorAppFrame).toBe(6);
  });
});

describe('261029-lsr capture cursor authority', () => {
  it('captures the before cursor at the selected key when the playhead moved elsewhere', async () => {
    const test = harness({ launchRotoPhysical: { selectedKeyId: 'B', cursorAppFrame: 1 } });
    // Key B is selected at frame 1 while the operator has navigated to frame 4.
    // The parent's document derives its cursor from the selection (1), so the
    // captured before must do the same or every undo target disagrees with the
    // recorded command.
    test.setStudioSelection('B', 4);
    expect(await test.executePasteKey(4)).toBe(true);
    expect(test.accept()).toBe('accepted');

    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted paste command.');
    expect(accepted.before.selectedKeyId).toBe('B');
    expect(accepted.before.currentAppFrame).toBe(1);
    expect(accepted.before.selectedAppFrame).toBe(1);
    expect(accepted.after.currentAppFrame).toBe(4);
  });

  it('keeps the live cursor authoritative when nothing is selected', async () => {
    const test = harness();
    test.setStudioSelection(null, 4);
    expect(await test.executePasteKey(4)).toBe(true);
    expect(test.accept()).toBe('accepted');

    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected accepted paste command.');
    expect(accepted.before.selectedKeyId).toBeNull();
    expect(accepted.before.currentAppFrame).toBe(4);
  });
});

/**
 * G-01 (58-UAT.md): a finite converted Standard rail stores its lifecycle
 * extent. Deleting the real keys past the surviving source cycle still leaves
 * `originalEndExclusive` and the baked paint-sheet references behind, so the
 * deleted frames keep rendering cached paint. The coordinator must reconcile
 * every staged edit: bound the clip to the source-derived extent and prune the
 * paint sheets that were backing the removed frames.
 */
function staleCycleDocument(options: {
  repeat?: number | 'infinity';
  storedEndExclusive?: number;
  visibleRanges?: readonly { start: number; endExclusive: number }[];
  frameOverrides?: readonly { appFrame: number; keyId: string }[];
  includeOverrideRecord?: boolean;
} = {}) {
  const records = [record('A', 0), record('B', 1), record('C', 2), record('D', 7)];
  const visibleRanges = options.visibleRanges ?? [{ start: 0, endExclusive: 9 }];
  const frameOverrides = options.frameOverrides ?? [{ appFrame: 7, keyId: 'override-7' }];
  const groupOverrideRecords = options.includeOverrideRecord === false
    ? []
    : [record('override-7', 7)];
  const clip: PhysicPaintRotoLoopClip = {
    loopId: 'group-stale',
    placementStart: 0,
    sourceKeyIds: ['A', 'B', 'C'],
    repeat: options.repeat ?? 2,
    mode: 'progressive',
    scriptId: 'action-1',
    motion: { deformation: 0, position: 0 },
    overrideColor: null,
    syncState: 'modified',
    provenanceState: 'attached',
    phaseOrigin: 0,
    originalEndExclusive: options.storedEndExclusive ?? 9,
    visibleRanges,
    frameOverrides,
  };
  const loopClips = [clip];
  return parsePhysicPaintRotoPhysicalDocument({
    capacity: 30,
    realKeyRecords: records,
    groupOverrideRecords,
    interpolation: INTERPOLATION,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: 4,
    revision: buildPhysicPaintRotoPhysicalRevision(records, INTERPOLATION, loopClips, [], groupOverrideRecords),
    loopClips,
    incomingInterpolationBreakKeyIds: [],
  });
}

describe('Phase 58 G-01 stale-cycle write repair', () => {
  it('repairs a stale finite cycle when the key outside its source extent is deleted', async () => {
    const test = harness();
    const before = staleCycleDocument();
    test.seedGroupDocument(before);

    // The stale document parses: A/B/C cycle (repeat 2 => extent 6) stored as
    // an end-9 lifecycle, with the paint sheet at frame 7 referenced by the
    // clip. D@7 is outside the source cycle, so the ordinary delete is legal.
    expect(await test.executeDeleteKey('D')).toBe(true);
    expect(test.getCanonicalDocument()).toEqual(before);
    expect(test.accept()).toBe('accepted');

    const accepted = test.getCanonicalDocument();
    const clip = accepted.loopClips[0]!;
    expect(clip.originalEndExclusive).toBe(6);
    expect(clip.visibleRanges).toEqual([{ start: 0, endExclusive: 6 }]);
    expect(clip.frameOverrides).toEqual([]);
    expect(accepted.groupOverrideRecords).toEqual([]);
    expect(accepted.realKeyRecords.map(({ keyId }) => keyId)).toEqual(['A', 'B', 'C']);
    // The payload must carry the same reconciled collections, or the parent's
    // accepted revision and the child's staged revision cannot agree.
    expect(test.getPayload()?.loopClips).toEqual(accepted.loopClips);
    expect(test.getPayload()?.groupOverrideRecords).toEqual([]);

    const context = derivePhysicPaintRotoLoopRanges({
      identities: accepted.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      loopClips: accepted.loopClips,
      capacity: accepted.capacity,
      interpolationEnabled: false,
    });
    expect(context.ranges[0]?.effectiveEnd).toBe(6);
    expect(resolvePhysicPaintRotoLoopFrame(context, 6)).toEqual({ kind: 'empty' });
    expect(resolvePhysicPaintRotoLoopFrame(context, 7)).toEqual({ kind: 'empty' });
  });

  it('undoes the stale-cycle repair in one command', async () => {
    const test = harness();
    const before = staleCycleDocument();
    test.seedGroupDocument(before);
    const { history, availability } = attachGroupReplayHistory(test);

    expect(await test.executeDeleteKey('D')).toBe(true);
    expect(test.accept()).toBe('accepted');
    const accepted = test.coordinator.acceptedOutput.value;
    if (!accepted) throw new Error('Expected the stale-cycle delete to be accepted.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(accepted.operationId, 'release')).toBe(true);
    expect(availability.value).toEqual({ undo: 1, redo: 0 });

    expect(await history.undo()).toBe(true);
    expect(test.accept()).toBe('accepted');
    const undoOperationId = test.getPayload()?.operationId;
    if (!undoOperationId) throw new Error('Expected the undo operation to stage.');
    expect(test.coordinator.acknowledgePhysicalEditSettlement(undoOperationId, 'release')).toBe(true);

    const restored = test.getCanonicalDocument();
    expect(restored).toEqual(before);
    expect(restored.realKeyRecords.map(({ keyId }) => keyId)).toContain('D');
    expect(restored.loopClips[0]?.frameOverrides).toEqual([{ appFrame: 7, keyId: 'override-7' }]);
    expect(restored.groupOverrideRecords?.map(({ keyId }) => keyId)).toEqual(['override-7']);
    expect(availability.value).toEqual({ undo: 0, redo: 1 });
  });

  it('passes an already-canonical lifecycle clip through the staged reconcile byte-identically', async () => {
    const test = harness();
    const canonical = staleCycleDocument({
      storedEndExclusive: 6,
      visibleRanges: [{ start: 0, endExclusive: 6 }],
      frameOverrides: [],
      includeOverrideRecord: false,
    });
    test.seedGroupDocument(canonical);

    expect(await test.executePasteKey(12)).toBe(true);
    expect(test.accept()).toBe('accepted');

    const accepted = test.getCanonicalDocument();
    expect(accepted.loopClips).toEqual(canonical.loopClips);
    expect(accepted.groupOverrideRecords).toEqual([]);
    expect(test.getPayload()?.loopClips).toEqual(canonical.loopClips);
    const command = test.coordinator.acceptedOutput.value;
    if (!command) throw new Error('Expected the canonical paste to be accepted.');
    expect(command.after.loopClips).toEqual(command.before.loopClips);
    expect(command.after.groupOverrideRecords).toEqual(command.before.groupOverrideRecords);
  });

  it('leaves an infinity lifecycle clip and its paint sheet untouched', async () => {
    const test = harness();
    const infinity = staleCycleDocument({ repeat: 'infinity' });
    test.seedGroupDocument(infinity);

    expect(await test.executePasteKey(12)).toBe(true);
    expect(test.accept()).toBe('accepted');

    const accepted = test.getCanonicalDocument();
    expect(accepted.loopClips).toEqual(infinity.loopClips);
    expect(accepted.groupOverrideRecords?.map(({ keyId }) => keyId)).toEqual(['override-7']);
    expect(test.getPayload()?.loopClips).toEqual(infinity.loopClips);
  });

  it('leaves a clip whose visible ranges would trim empty unchanged', async () => {
    const test = harness();
    const unfixable = staleCycleDocument({
      visibleRanges: [{ start: 6, endExclusive: 9 }],
      frameOverrides: [],
      includeOverrideRecord: false,
    });
    test.seedGroupDocument(unfixable);

    expect(await test.executeDeleteKey('D')).toBe(true);
    expect(test.accept()).toBe('accepted');

    // Bounding to [0, 6) would intersect the stored [6, 9) range to nothing.
    // The reconcile must leave the clip unchanged rather than publish an
    // invalid empty-range lifecycle.
    const accepted = test.getCanonicalDocument();
    expect(accepted.loopClips).toEqual(unfixable.loopClips);
  });
});

// 261108-o9d — one real key at frame 0 on a bare Key Rail, Create Cycle.
// Reported: Cycle = 10 fails with "Group update was not dispatched." while
// Cycle = 9 applies and a later re-edit to 10 also applies. The parent/child
// capacity hypothesis is refuted: the create is repeat-independent, and the
// reported copy is the settlement's no-failure/no-timeout branch produced when
// executePhysicalEdit refuses before minting pendingOperationId. These rows
// drive the REAL controller against the REAL coordinator at that seam.
describe('261108-o9d Key Rail cycle create behind the physical-edit slot', () => {
  const KEY_IDS = ['A'] as const;
  const SERIALIZE_MESSAGE = 'A Roto physical edit is already in flight.';
  const NOT_DISPATCHED = 'Group update was not dispatched.';

  function expectCreatedCycle(
    document: ReturnType<ReturnType<typeof harness>['getCanonicalDocument']>,
    repeat: number,
    endExclusive: number,
  ) {
    expect(document.loopClips).toHaveLength(1);
    const clip = document.loopClips[0]!;
    expect(clip).toMatchObject({
      placementStart: 0,
      sourceKeyIds: ['A'],
      repeat,
      mode: 'progressive',
      phaseOrigin: 0,
      originalEndExclusive: endExclusive,
      visibleRanges: [{ start: 0, endExclusive }],
      frameOverrides: [],
    });
    return clip;
  }

  it('creates Cycle 10 from one key at frame 0 with exactly one physical commit (user row)', async () => {
    const setupHarness = harness({ capacity: 600, parentEndExclusive: 600, dropLoopClips: true });
    const result = await driveKeyRailCycleThroughPublicController(setupHarness, { keyIds: KEY_IDS, repeat: 10 });

    expect(result.confirmed).toBe(true);
    expect(result.controller.phase.value).toBe('complete');
    expect(result.publications).toHaveLength(1);
    expect(result.commitResults).toEqual([expect.objectContaining({ ok: true })]);
    expect(setupHarness.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
    const accepted = setupHarness.coordinator.acceptedOutput.value;
    expect(accepted?.operationKind).toBe('play-script');
    expect(accepted?.after.loopClips).toEqual(setupHarness.getCanonicalDocument().loopClips);
    expectCreatedCycle(setupHarness.getCanonicalDocument(), 10, 10);
  });

  it('creates Cycle 9 from the same Key Rail (control row)', async () => {
    const setupHarness = harness({ capacity: 600, parentEndExclusive: 600, dropLoopClips: true });
    const result = await driveKeyRailCycleThroughPublicController(setupHarness, { keyIds: KEY_IDS, repeat: 9 });

    expect(result.confirmed).toBe(true);
    expect(result.publications).toHaveLength(1);
    expectCreatedCycle(setupHarness.getCanonicalDocument(), 9, 9);
  });

  it('commits Cycle 100 shortened to capacity 30 instead of refusing (clamp law)', async () => {
    const setupHarness = harness({ capacity: 30, parentEndExclusive: 30, dropLoopClips: true });
    const result = await driveKeyRailCycleThroughPublicController(setupHarness, { keyIds: KEY_IDS, repeat: 100 });

    expect(result.confirmed).toBe(true);
    expect(result.publications).toHaveLength(1);
    const clip = expectCreatedCycle(setupHarness.getCanonicalDocument(), 100, 30);
    expect(clip.originalEndExclusive).toBe(30);
  });

  it('waits for the previous physical edit to settle, then creates Cycle 10 (slot gate)', async () => {
    const setupHarness = harness({ capacity: 600, parentEndExclusive: 600, dropLoopClips: true });
    // The shared fixture's force-spacing proposal republishes its loop clips on
    // acceptance, which would own key A and turn the cycle into an ownership
    // refusal. Paste-key is an ordinary pending edit and leaves the bare Key
    // Rail state the report describes: A at frame 0, no Loop Clips.
    expect(await setupHarness.executePasteKey(14)).toBe(true);
    expect(setupHarness.coordinator.pendingOperationId.value).not.toBeNull();

    // Start the cycle confirm while the prior edit is still unsettled. Before
    // 261108-o9d this confirm was refused pre-dispatch (Task 1 captured gate
    // evidence: setConciseMessage 'A Roto physical edit is already in flight.',
    // no logDiagnostic) and surfaced as 'Group update was not dispatched.'.
    const pending = await driveKeyRailCycleThroughPublicController(
      setupHarness,
      { keyIds: KEY_IDS, repeat: 10, holdConfirm: true },
    );
    let resolvedValue: boolean | null = null;
    void pending.confirmPromise.then((value) => { resolvedValue = value; });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(resolvedValue).toBeNull();
    expect(pending.controller.error.value).not.toBe(NOT_DISPATCHED);
    expect(setupHarness.setConciseMessage).not.toHaveBeenCalledWith(SERIALIZE_MESSAGE);
    expect(setupHarness.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
    expect(pending.publications).toHaveLength(0);

    // Settle and acknowledge the prior edit; the acknowledgement writes no
    // signal, so the wait clears on its bounded cadence and the same confirm
    // dispatches against the settled document with the requested repeat.
    expect(setupHarness.accept()).toBe('accepted');
    const settled = setupHarness.coordinator.acceptedOutput.value;
    if (!settled) throw new Error('Expected the prior physical edit to settle.');
    expect(setupHarness.coordinator.acknowledgePhysicalEditSettlement(settled.operationId, 'release')).toBe(true);

    expect(await pending.confirmPromise).toBe(true);
    expect(pending.controller.phase.value).toBe('complete');
    expect(pending.controller.error.value).toBeNull();
    expect(pending.publications).toHaveLength(1);
    expect(pending.commitResults).toEqual([expect.objectContaining({ ok: true })]);
    expect(setupHarness.sendPhysicalEditPayload).toHaveBeenCalledTimes(2);
    expectCreatedCycle(setupHarness.getCanonicalDocument(), 10, 10);
  });
});

describe('quick 261230-gft follow-up 5 Play Script staging after a committed document replacement', () => {
  const STALE_MESSAGE = 'Play Script physical validation failed: Play Script physical revision became stale before staging.';
  const BARRIER_MESSAGE = 'Roto physical edit barriers failed. No state was changed.';

  // Executes Play Script against an explicit authority revision — the Play
  // controller forwards `publication.expectedRevision` (the main realm's
  // authority answer), never the Studio realm's live revision.
  const executePlayScriptAgainst = (
    test: ReturnType<typeof harness>,
    expectedRevision: string,
  ) => {
    const nextRecords = [...test.getRecords(), record('Z', 8)];
    return test.coordinator.executePhysicalEdit({
      operationKind: 'play-script',
      expectedLaunch: { operationId: 'launch-1', layerId: 'layer-1' },
      expectedRevision,
      records: nextRecords,
      interpolationEnabled: INTERPOLATION.enabled,
      interpolationMode: INTERPOLATION.mode,
      rotoBackground: { background: 'canvas1', grainStrength: 0.45 },
      semanticDelta: {
        kind: 'play-script',
        affectedStartAppFrame: 8,
        affectedEndAppFrame: 8,
        expectedLayerCapacity: 30,
        expectedLayerEndExclusive: 30,
        proposedRecords: nextRecords.map(({ keyId, appFrame, payload }) => ({ keyId, appFrame, payload })),
        freshKeyIds: ['Z'],
      },
      selectedKeyId: 'Z',
      selectedAppFrame: 8,
    });
  };

  it('refuses the pre-replacement authority revision and stages against the replaced document revision', async () => {
    const test = harness();
    // Play Script confirm captured the main realm's authority revision BEFORE
    // the committed recovery settle replaced the Studio realm's document; the
    // main mirror never saw the replacement (replaceRotoPhysicalDocument bumps
    // physicPaintVersion only), so its answer is this pre-replacement revision.
    const staleAuthorityRevision = test.getCanonicalDocument().revision;

    // The settle: records.replaceDocument models physicPaintStore.replaceRotoPhysicalDocument
    // (the Studio wires the records.replaceDocument port to it).
    const currentDocument = test.getCanonicalDocument();
    const replacedRecords = currentDocument.realKeyRecords.map((entry) => (
      entry.keyId === 'C'
        ? { ...entry, payload: { ...entry.payload, bytes: testWebpBytes('U0VUVExFRA==') } }
        : entry
    ));
    const replacedDocument = parsePhysicPaintRotoPhysicalDocument({
      ...currentDocument,
      realKeyRecords: replacedRecords,
      revision: buildPhysicPaintRotoPhysicalRevision(
        replacedRecords,
        currentDocument.interpolation,
        currentDocument.loopClips,
        currentDocument.incomingInterpolationBreakKeyIds,
        currentDocument.groupOverrideRecords,
        currentDocument.railMotions,
      ),
    });
    expect(test.replaceDocument('layer-1', replacedDocument).ok).toBe(true);
    const freshRevision = test.getCanonicalDocument().revision;
    expect(freshRevision).not.toBe(staleAuthorityRevision);

    // Strict stale guard: the pre-replacement authority revision is still a
    // hard refusal with the live diagnostic (the "Group update was not
    // dispatched." path) and nothing is dispatched.
    expect(await executePlayScriptAgainst(test, staleAuthorityRevision)).toBe(false);
    expect(test.logDiagnostic).toHaveBeenCalledWith(STALE_MESSAGE);
    expect(test.setConciseMessage).toHaveBeenCalledWith(BARRIER_MESSAGE);
    expect(test.sendPhysicalEditPayload).not.toHaveBeenCalled();
    expect(test.coordinator.pendingOperationId.value).toBeNull();

    // After the document sync reaches the main realm (publishDocumentSync →
    // pushLiveProjection → mirror), Play Script confirm re-reads the authority
    // revision — now the replaced document's revision — and staging succeeds.
    expect(await executePlayScriptAgainst(test, freshRevision)).toBe(true);
    expect(test.sendPhysicalEditPayload).toHaveBeenCalledTimes(1);
    expect(test.getPayload()?.operationKind).toBe('play-script');
    expect(test.coordinator.pendingOperationId.value).not.toBeNull();
    test.coordinator.cancelPhysicalEdit('disposal');
  });
});
