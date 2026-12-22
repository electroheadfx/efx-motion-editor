import { describe, expect, it } from 'vitest';
import {
  PHYSIC_PAINT_DEFAULT_APPLY_FRAMES,
  PHYSIC_PAINT_MAX_APPLY_FRAMES,
  clampPhysicPaintFrameCount,
  isPhysicPaintApplyPayload,
  isPhysicPaintFrameSyncMessage,
  isPhysicPaintLaunchContext,
  isPhysicPaintRotoBackgroundMetadata,
  isPhysicPaintRotoCacheFrame,
  isPhysicPaintRotoInterpolationSettings,
  isPhysicPaintRotoPhysicalEditApplyPayload,
  isPhysicPaintRotoPhysicalEditRecordRef,
  isPhysicPaintRotoPhysicalEditApplyResult,
  isPhysicPaintRotoPhysicalEditIntent,
  isPhysicPaintRotoPhysicalEditTargetCapacity,
  isPhysicPaintActionHistoryReleaseRequest,
  isPhysicPaintActionRetainedArtifactStatus,
  isPhysicPaintActionTransactionAcknowledgeRequest,
  isPhysicPaintActionTransactionPrepareRequest,
  isPhysicPaintActionTransactionResult,
  isPhysicPaintActionTransactionTokenRequest,
  isMceLibraryImageRef,
  isPhysicPaintImageImportRequest,
  isPhysicPaintImageImportResult,
  isPhysicPaintImageLibraryRequest,
  isPhysicPaintImageLibraryResult,
  isPhysicPaintImageLibraryRemoveRequest,
  isPhysicPaintImageLibraryRemoveResult,
  isPhysicPaintRotoRealKeyTransferEntry,
  isWebpBytes,
  normalizePhysicPaintRotoSegmentSpacingOverrides,
  serializePhysicPaintRotoPhysicalEditIntent,
  serializePhysicPaintRotoRealKeyTransferEntry,
} from './physicPaint';
import { bytesToBase64 } from '../lib/webpBytes';
import {
  buildPhysicPaintRotoPhysicalRevision,
  buildPhysicPaintRotoProjectEquality,
  encodePhysicPaintRotoPhysicalContent,
  parsePhysicPaintRotoPhysicalDocument,
} from '../components/physic-paint/roto/physicsPaintRotoPhysicalModel';
import { hashCanonicalPhysicalValue } from '../efx-paint/document/efxPaintCanonicalEncoder';
import { createEfxPaintDocument } from '../efx-paint/document/efxPaintDocument';
import { testWebpBytes } from '../testUtils/testWebpBytes';
// 46-01: runtime state is per-track; tests exercise the document's ACTIVE track.
const TEST_TRACK_ID = 'track-1';

// Quick 261019-mj2 retired the empty-segment insert kind. The literal is
// assembled here so the app-wide zero-reference gate stays meaningful while
// the rejection of every retired shape remains pinned by direct tests.
const RETIRED_INSERT_KIND = ['insert', 'empty', 'segment'].join('-');

const webpBytes = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c,
]);

const renderedFrame = { frameIndex: 0, appFrame: 12, bytes: webpBytes, width: 1000, height: 650 };

const physicalLeaseToken = (layerId = 'layer-1', trackId = TEST_TRACK_ID) => ({
  projectContextId: 'project-1',
  layerId,
  trackId,
  generation: 1,
  owner: 'exclusive' as const,
});

const GROUP_FIELD_PARTICIPATION = [
  { field: 'syncState', value: 'modified' },
  { field: 'provenanceState', value: 'detached' },
  { field: 'phaseOrigin', value: 3 },
  { field: 'originalEndExclusive', value: 30 },
  { field: 'visibleRanges', value: [{ start: 0, endExclusive: 7 }, { start: 8, endExclusive: 25 }] },
  { field: 'frameOverrides', value: [{ appFrame: 7, keyId: 'override-7' }] },
] as const;

const groupTransportRecords = () => [{
  keyId: 'key-0',
  appFrame: 0,
  payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('iVBORw0KGgo=') },
}, {
  keyId: 'override-1',
  appFrame: 1,
  payload: { frameIndex: 0, appFrame: 1, bytes: testWebpBytes('iVBORw0KGgo=') },
}];

const completeTransportGroup = () => ({
  loopId: 'loop-1',
  placementStart: 0,
  sourceKeyIds: ['key-0'],
  repeat: 2,
  mode: 'progressive' as const,
  syncState: 'modified' as const,
  provenanceState: 'attached' as const,
  phaseOrigin: 0,
  originalEndExclusive: 2,
  visibleRanges: [{ start: 0, endExclusive: 2 }],
  frameOverrides: [{ appFrame: 1, keyId: 'override-1' }],
});

function groupLifecycleApplyPayload(overrides: Record<string, unknown> = {}) {
  return {
    kind: 'replace-roto-physical-map',
    trackId: TEST_TRACK_ID,
    operationId: 'group-paint-1',
    operationKind: 'paint-group-frame',
    layerId: 'layer-1',
    leaseToken: physicalLeaseToken(),
    startFrame: 0,
    launchOperationId: 'launch-1',
    projectContextId: 'project-1',
    expectedRevision: 'revision-1',
    records: groupTransportRecords(),
    interpolationEnabled: false,
    interpolationMode: 'duplicate',
    selectedKeyId: 'override-1',
    selectedAppFrame: 1,
    cursorAppFrame: 1,
    loopClips: [completeTransportGroup()],
    semanticDelta: {
      kind: 'paint-group-frame',
      groupId: 'loop-1',
      appFrame: 1,
      phaseAppFrame: 1,
      affectedAppFrames: [1],
      overrideKeyId: 'override-1',
      createdOverride: true,
      filledDeletedOccurrence: false,
      previousRevision: 'revision-1',
      nextRevision: 'revision-2',
    },
    ...overrides,
  };
}

describe('physic paint payload contracts', () => {
  it('clamps generic apply frame counts to the established UI range', () => {
    expect(clampPhysicPaintFrameCount(3.8)).toBe(3);
    expect(clampPhysicPaintFrameCount(0)).toBe(1);
    expect(clampPhysicPaintFrameCount(9999)).toBe(PHYSIC_PAINT_MAX_APPLY_FRAMES);
    expect(clampPhysicPaintFrameCount('bad')).toBe(PHYSIC_PAINT_DEFAULT_APPLY_FRAMES);
  });

  it('accepts Roto launch context, project identity, the v1.0 document carrier, and background metadata', () => {
    expect(isPhysicPaintLaunchContext({ operationId: 'op-1', layerId: 'layer-1', startFrame: 4, fps: 24, project: { name: 'Project', saved: true, contextId: 'context-1' }, rotoBackground: { background: 'canvas2', grainStrength: 0.65 } })).toBe(true);
    expect(isPhysicPaintLaunchContext({ operationId: 'op-1', layerId: 'layer-1', startFrame: 0, document: createEfxPaintDocument('layer-1') })).toBe(true);
    expect(isPhysicPaintLaunchContext({ operationId: 'op-1', layerId: 'layer-1', startFrame: -1 })).toBe(false);
    expect(isPhysicPaintLaunchContext({ operationId: 'op-1', layerId: 'layer-1', startFrame: 4, fps: 0 })).toBe(false);
  });

  it('validates Roto interpolation settings and durable segment overrides', () => {
    expect(isPhysicPaintRotoInterpolationSettings({ enabled: true, inBetweenCount: 2, mode: 'blend', deform: 10, position: 20, segmentSpacingOverrides: [{ fromSourceFrame: 2, toSourceFrame: 6, inBetweenCount: 4 }] })).toBe(true);
    expect(isPhysicPaintRotoInterpolationSettings({ enabled: true, inBetweenCount: 0, mode: 'blend', deform: 10, position: 20 })).toBe(false);
    expect(normalizePhysicPaintRotoSegmentSpacingOverrides([
      { fromSourceFrame: 2, toSourceFrame: 6, inBetweenCount: 4 },
      { fromSourceFrame: 2, toSourceFrame: 6, inBetweenCount: 5 },
      { fromSourceFrame: 6, toSourceFrame: 2, inBetweenCount: 1 },
    ])).toEqual([{ fromSourceFrame: 2, toSourceFrame: 6, inBetweenCount: 4 }]);
  });

  it('validates Roto cache provenance and background metadata', () => {
    expect(isPhysicPaintRotoCacheFrame({ frameIndex: 0, appFrame: 4, bytes: webpBytes, source: 'generated-interpolation', nearestRealKeyFrame: 2 })).toBe(true);
    expect(isPhysicPaintRotoCacheFrame({ frameIndex: 0, appFrame: 4, bytes: new Uint8Array(0), source: 'background-only-support', backgroundOnly: true, nearestRealKeyFrame: 2 })).toBe(true);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'transparent', grainStrength: 0 })).toBe(true);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'photo', grainStrength: 0.5 })).toBe(false);
    // quick 261222-tgt: optional paperEmboss — in range (0..2) accepted,
    // out-of-range and non-number refused fail-closed.
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'canvas2', grainStrength: 0.65, paperEmboss: 1.5 })).toBe(true);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'canvas2', grainStrength: 0.65, paperEmboss: 0 })).toBe(true);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'canvas2', grainStrength: 0.65, paperEmboss: 2 })).toBe(true);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'canvas2', grainStrength: 0.65, paperEmboss: 2.5 })).toBe(false);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'canvas2', grainStrength: 0.65, paperEmboss: 6 })).toBe(false);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'canvas2', grainStrength: 0.65, paperEmboss: -1 })).toBe(false);
    expect(isPhysicPaintRotoBackgroundMetadata({ background: 'canvas2', grainStrength: 0.65, paperEmboss: 'x' })).toBe(false);
  });

  it('accepts still, interpolation, deletion, and authoritative real-key replacement payloads only', () => {
    expect(isPhysicPaintApplyPayload({ kind: 'apply-canvas', trackId: TEST_TRACK_ID, operationId: 'op-1', layerId: 'layer-1', startFrame: 12, renderedFrame, rotoBackground: { background: 'transparent', grainStrength: 0 } })).toBe(true);
    expect(isPhysicPaintApplyPayload({ kind: 'update-roto-interpolation-settings', trackId: TEST_TRACK_ID, operationId: 'op-2', layerId: 'layer-1', startFrame: 12, settings: { enabled: true, inBetweenCount: 3, mode: 'duplicate', deform: 0, position: 0 } })).toBe(true);
    expect(isPhysicPaintApplyPayload({ kind: 'delete-roto-frame', trackId: TEST_TRACK_ID, operationId: 'op-3', layerId: 'layer-1', startFrame: 12 })).toBe(true);
    expect(isPhysicPaintApplyPayload({ kind: 'replace-roto-key-frames', trackId: TEST_TRACK_ID, operationId: 'op-4', layerId: 'layer-1', startFrame: 12, frames: [{ ...renderedFrame, source: 'real-key', sourceFrame: 12 }], rotoBackground: { background: 'canvas2', grainStrength: 0.65 } })).toBe(true);
    expect(isPhysicPaintApplyPayload({ kind: ['apply', 'play', 'canvas'].join('-'), operationId: 'obsolete', layerId: 'layer-1', startFrame: 12, frames: [renderedFrame] })).toBe(false);
  });

  it('accepts the insert-slot transport contract and its optional targetCapacity', () => {
    const records = [{
      keyId: 'key-A',
      appFrame: 4,
      payload: { frameIndex: 0, appFrame: 4, bytes: testWebpBytes('iVBORw0KGgo=') },
    }];
    const payload = {
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'insert-slot-1',
      operationKind: 'insert-slot',
      intent: { kind: 'insert-slot', destinationAppFrame: 4 },
      layerId: 'layer-1',
      leaseToken: physicalLeaseToken(),
      startFrame: 0,
      launchOperationId: 'launch-1',
      projectContextId: 'project-1',
      expectedRevision: 'revision-1',
      records,
      interpolationEnabled: true,
      interpolationMode: 'blend',
      selectedKeyId: 'key-A',
      selectedAppFrame: 4,
      cursorAppFrame: 4,
      incomingInterpolationBreakKeyIds: ['key-A'],
      targetCapacity: 32,
    } as const;

    expect(isPhysicPaintRotoPhysicalEditApplyPayload(payload)).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, targetCapacity: undefined })).toBe(true);
    // The exported range helper bounds targetCapacity to [0, PHYSIC_PAINT_MAX_APPLY_FRAMES].
    expect(isPhysicPaintRotoPhysicalEditTargetCapacity(0)).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditTargetCapacity(PHYSIC_PAINT_MAX_APPLY_FRAMES)).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditTargetCapacity(-1)).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditTargetCapacity(1.5)).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditTargetCapacity(PHYSIC_PAINT_MAX_APPLY_FRAMES + 1)).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditTargetCapacity('4')).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, targetCapacity: -1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, targetCapacity: 1.5 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, targetCapacity: PHYSIC_PAINT_MAX_APPLY_FRAMES + 1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, targetCapacity: '4' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, intent: undefined })).toBe(false);
    // 52.1 (Part 2): a wire ref record ({ keyId, appFrame, refToken }) is NOT a
    // valid in-memory payload record — the parent bridge expands refs to full
    // records before this validator ever runs.
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      records: [{ keyId: 'key-A', appFrame: 4, refToken: 'tok' }],
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditRecordRef({ keyId: 'key-A', appFrame: 4, refToken: 'tok' })).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditRecordRef({ keyId: 'key-A', appFrame: 4, refToken: 'tok', extra: 1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditRecordRef({ keyId: 'key-A', appFrame: 4 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditRecordRef(records[0])).toBe(false);
    // targetCapacity is authorized only for the insert-slot operation kind.
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      operationKind: 'delete-key',
      intent: { kind: 'delete-key', selectedKeyId: 'key-A' },
    })).toBe(false);
    // Replay kinds never carry targetCapacity.
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      operationKind: 'undo',
      intent: undefined,
      targetCapacity: 32,
      historyProvenance: { historyCommandId: 'cmd-1', historyDirection: 'undo', sourceRevision: 'revision-1', targetRevision: 'revision-2' },
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      intent: { ...payload.intent, unknown: true },
    })).toBe(false);
    // studio-undo-replay-mismatch: the captured pre-edit selection rides
    // forward edits as a pair and is refused on replay kinds.
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      beforeSelectedKeyId: 'key-A',
      beforeCursorAppFrame: 0,
    })).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      beforeSelectedKeyId: null,
      beforeCursorAppFrame: 0,
    })).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      beforeSelectedKeyId: 'key-A',
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      beforeCursorAppFrame: 0,
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      beforeSelectedKeyId: 'key-A',
      beforeCursorAppFrame: -1,
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      beforeSelectedKeyId: '',
      beforeCursorAppFrame: 0,
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      operationKind: 'undo',
      intent: undefined,
      targetCapacity: undefined,
      beforeSelectedKeyId: 'key-A',
      beforeCursorAppFrame: 4,
      historyProvenance: { historyCommandId: 'cmd-1', historyDirection: 'undo', sourceRevision: 'revision-1', targetRevision: 'revision-2' },
    })).toBe(false);
    // The retired empty-segment insert shapes and the old insert-slot shape are rejected outright.
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      operationKind: RETIRED_INSERT_KIND,
      intent: { kind: RETIRED_INSERT_KIND, destinationAppFrame: 4, insertedKeyId: 'key-A', blankPayload: records[0].payload },
      semanticDelta: { kind: RETIRED_INSERT_KIND, insertedKeyId: 'key-A', destinationAppFrame: 4 },
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...payload,
      intent: { kind: 'insert-slot', destinationAppFrame: 4, selectedKeyId: 'key-A' },
    })).toBe(false);
  });

  it('strictly parses and canonically serializes one Insert Slot intent', () => {
    const intent = { kind: 'insert-slot', destinationAppFrame: 3 } as const;

    expect(isPhysicPaintRotoPhysicalEditIntent(intent)).toBe(true);
    expect(serializePhysicPaintRotoPhysicalEditIntent(intent)).toBe('{"kind":"insert-slot","destinationAppFrame":3}');
    expect(isPhysicPaintRotoPhysicalEditIntent(JSON.parse(serializePhysicPaintRotoPhysicalEditIntent(intent)))).toBe(true);

    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, unknown: true })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, destinationAppFrame: -1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, destinationAppFrame: 1.5 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, destinationAppFrame: PHYSIC_PAINT_MAX_APPLY_FRAMES + 1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ kind: 'insert-slot', selectedKeyId: 'key-A' })).toBe(false);
    // Mj2-UAT inverse intent: same closed destination-only shape.
    expect(isPhysicPaintRotoPhysicalEditIntent({ kind: 'delete-slot', destinationAppFrame: 3 })).toBe(true);
    expect(serializePhysicPaintRotoPhysicalEditIntent({ kind: 'delete-slot', destinationAppFrame: 3 } as const))
      .toBe('{"kind":"delete-slot","destinationAppFrame":3}');
    expect(isPhysicPaintRotoPhysicalEditIntent({ kind: 'delete-slot', destinationAppFrame: 3, selectedKeyId: 'key-A' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ kind: 'delete-slot', destinationAppFrame: -1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({
      kind: RETIRED_INSERT_KIND,
      destinationAppFrame: 3,
      insertedKeyId: 'blank-3',
      blankPayload: { frameIndex: 0, appFrame: 3, bytes: testWebpBytes('AAAA') },
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ kind: 'insert-gap' })).toBe(false);
  });

  it('strictly parses and canonically serializes every ordinary physical-edit intent', () => {
    const payload = { frameIndex: 0, appFrame: 3, bytes: testWebpBytes('AAAA'), width: 2, height: 2 };
    const intents = [
      { kind: 'insert-slot', destinationAppFrame: 3 },
      { kind: 'delete-key', selectedKeyId: 'key-A' },
      { kind: 'delete-key-group', keyIds: ['key-A', 'key-C'] },
      { kind: 'move-key', movedKeyId: 'key-A', target: { kind: 'physical-cell', appFrame: 4 } },
      { kind: 'move-key-group', movedKeyIds: ['key-A', 'key-C'], grabbedKeyId: 'key-C', target: { kind: 'before-key', targetKeyId: 'key-D' } },
      { kind: 'force-spacing', emptyFrames: 2, selectedKeyId: null, scopeKeyIds: null, linkedSourceSpacingScopes: null },
      { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: 'key-A', scopeKeyIds: ['key-A', 'key-B'], linkedSourceSpacingScopes: [{ sourceCycleId: '5:key-A|5:key-B|5:key-C', sourceKeyIds: ['key-A', 'key-B', 'key-C'], selectedSourceKeyIds: ['key-A', 'key-B'] }] },
      { kind: 'duplicate-key', sourceKeyId: 'key-A', newKeyId: 'key-copy' },
      { kind: 'paste-key', destinationAppFrame: 3, destinationKeyId: 'key-A', newKeyId: null, clipboardPayload: payload },
      { kind: 'paste-key', destinationAppFrame: 8, destinationKeyId: null, newKeyId: 'key-paste', clipboardPayload: payload },
      { kind: 'paste-key-group', destinationAppFrame: 12, entries: [
        { payload, sourceAppFrame: 3, sourceKeyId: 'key-A', newKeyId: 'paste-A' },
        { payload: { ...payload, appFrame: 7 }, sourceAppFrame: 7, sourceKeyId: 'key-C', newKeyId: 'paste-C' },
      ] },
      { kind: 'delete-slot', destinationAppFrame: 4 },
    ] as const;

    for (const intent of intents) {
      expect(isPhysicPaintRotoPhysicalEditIntent(intent), intent.kind).toBe(true);
      const serialized = serializePhysicPaintRotoPhysicalEditIntent(intent);
      const parsed: unknown = JSON.parse(serialized);
      expect(isPhysicPaintRotoPhysicalEditIntent(parsed), serialized).toBe(true);
      if (!isPhysicPaintRotoPhysicalEditIntent(parsed)) throw new Error('Canonical intent must parse');
      expect(serializePhysicPaintRotoPhysicalEditIntent(parsed)).toBe(serialized);
    }

    expect(serializePhysicPaintRotoPhysicalEditIntent(intents[0])).toBe('{"kind":"insert-slot","destinationAppFrame":3}');
    expect(serializePhysicPaintRotoPhysicalEditIntent(intents[4])).toBe('{"kind":"move-key-group","movedKeyIds":["key-A","key-C"],"grabbedKeyId":"key-C","target":{"kind":"before-key","targetKeyId":"key-D"}}');
    expect(serializePhysicPaintRotoPhysicalEditIntent(intents[6])).toBe('{"kind":"force-spacing","emptyFrames":1,"selectedKeyId":"key-A","scopeKeyIds":["key-A","key-B"],"linkedSourceSpacingScopes":[{"sourceCycleId":"5:key-A|5:key-B|5:key-C","sourceKeyIds":["key-A","key-B","key-C"],"selectedSourceKeyIds":["key-A","key-B"]}]}');
  });

  it('strictly parses and canonically serializes the push-rails intent with XOR anchor and bounded delta', () => {
    const intent = { kind: 'push-rails', direction: 'right', anchorKeyId: 'b0', deltaFrames: 5 } as const;
    expect(isPhysicPaintRotoPhysicalEditIntent(intent)).toBe(true);
    const serialized = serializePhysicPaintRotoPhysicalEditIntent(intent);
    expect(serialized).toBe('{"kind":"push-rails","direction":"right","anchorKeyId":"b0","deltaFrames":5}');
    const parsed: unknown = JSON.parse(serialized);
    expect(isPhysicPaintRotoPhysicalEditIntent(parsed)).toBe(true);
    if (!isPhysicPaintRotoPhysicalEditIntent(parsed)) throw new Error('Canonical push-rails intent must parse');
    expect(serializePhysicPaintRotoPhysicalEditIntent(parsed)).toBe(serialized);

    const loopIntent = { kind: 'push-rails', direction: 'left', anchorLoopId: 'loop-A', deltaFrames: 3 } as const;
    expect(isPhysicPaintRotoPhysicalEditIntent(loopIntent)).toBe(true);
    expect(serializePhysicPaintRotoPhysicalEditIntent(loopIntent)).toBe('{"kind":"push-rails","direction":"left","anchorLoopId":"loop-A","deltaFrames":3}');

    // Extra key, unbounded ID, both anchors, neither anchor, negative/non-integer delta, unknown direction.
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, unknown: true })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, anchorKeyId: 'x'.repeat(257) })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, anchorLoopId: 'loop-A' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ kind: 'push-rails', direction: 'right', deltaFrames: 5 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, deltaFrames: -1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, deltaFrames: 1.5 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, direction: 'up' })).toBe(false);
    // Task 3: the loopId anchor is bounded too, and deltaFrames is mandatory.
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...loopIntent, anchorLoopId: 'x'.repeat(257) })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ kind: 'push-rails', direction: 'right', anchorKeyId: 'b0' })).toBe(false);
  });

  it('strictly parses and canonically serializes the move-rails intent with exact member shapes and integer delta', () => {
    const intent = {
      kind: 'move-rails',
      members: [
        { kind: 'key-rail', firstKeyId: 'a0', keyIds: ['a0', 'a1', 'a2'] },
        { kind: 'loop', loopId: 'loop-A' },
      ],
      delta: 5,
    } as const;
    expect(isPhysicPaintRotoPhysicalEditIntent(intent)).toBe(true);
    const serialized = serializePhysicPaintRotoPhysicalEditIntent(intent);
    expect(serialized).toBe('{"kind":"move-rails","members":[{"kind":"key-rail","firstKeyId":"a0","keyIds":["a0","a1","a2"]},{"kind":"loop","loopId":"loop-A"}],"delta":5}');
    const parsed: unknown = JSON.parse(serialized);
    expect(isPhysicPaintRotoPhysicalEditIntent(parsed)).toBe(true);
    if (!isPhysicPaintRotoPhysicalEditIntent(parsed)) throw new Error('Canonical move-rails intent must parse');
    expect(serializePhysicPaintRotoPhysicalEditIntent(parsed)).toBe(serialized);

    const negativeDelta = { kind: 'move-rails', members: [{ kind: 'loop', loopId: 'loop-B' }], delta: -3 } as const;
    expect(isPhysicPaintRotoPhysicalEditIntent(negativeDelta)).toBe(true);
    expect(serializePhysicPaintRotoPhysicalEditIntent(negativeDelta)).toBe('{"kind":"move-rails","members":[{"kind":"loop","loopId":"loop-B"}],"delta":-3}');

    // Extra key, empty members, non-integer delta, firstKeyId not the first keyId,
    // duplicate rails, unknown member kind, unbounded ids.
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, unknown: true })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, members: [] })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...intent, delta: 1.5 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({
      kind: 'move-rails',
      members: [{ kind: 'key-rail', firstKeyId: 'a0', keyIds: ['a1', 'a0'] }],
      delta: 5,
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({
      kind: 'move-rails',
      members: [
        { kind: 'key-rail', firstKeyId: 'a0', keyIds: ['a0'] },
        { kind: 'key-rail', firstKeyId: 'a0', keyIds: ['a0'] },
      ],
      delta: 5,
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({
      kind: 'move-rails',
      members: [{ kind: 'bogus', loopId: 'loop-A' }],
      delta: 5,
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({
      kind: 'move-rails',
      members: [{ kind: 'key-rail', firstKeyId: 'x'.repeat(257), keyIds: ['x'.repeat(257)] }],
      delta: 5,
    })).toBe(false);
  });

  it('round-trips paste-key startsNewSegment and rejects a non-boolean flag', () => {
    const payload = { frameIndex: 0, appFrame: 8, bytes: testWebpBytes('AAAA'), width: 2, height: 2 };
    const broken = { kind: 'paste-key', destinationAppFrame: 8, destinationKeyId: null, newKeyId: 'key-paint', clipboardPayload: payload, startsNewSegment: true } as const;

    expect(isPhysicPaintRotoPhysicalEditIntent(broken)).toBe(true);
    const serialized = serializePhysicPaintRotoPhysicalEditIntent(broken);
    expect(serialized).toBe('{"kind":"paste-key","destinationAppFrame":8,"destinationKeyId":null,"newKeyId":"key-paint","clipboardPayload":{"frameIndex":0,"appFrame":8,"bytes":"UklGRgAAAABXRUJQVlA4TAAAAAAAAAAAAAAAAAAAAABBQUFB","width":2,"height":2},"startsNewSegment":true}');
    const parsed: unknown = JSON.parse(serialized);
    expect(isPhysicPaintRotoPhysicalEditIntent(parsed)).toBe(true);
    if (!isPhysicPaintRotoPhysicalEditIntent(parsed)) throw new Error('Canonical broken paste must parse');
    expect(serializePhysicPaintRotoPhysicalEditIntent(parsed)).toBe(serialized);

    const connected = { kind: 'paste-key', destinationAppFrame: 8, destinationKeyId: null, newKeyId: 'key-paste', clipboardPayload: payload } as const;
    expect(serializePhysicPaintRotoPhysicalEditIntent(connected)).not.toContain('startsNewSegment');

    expect(isPhysicPaintRotoPhysicalEditIntent({ ...broken, startsNewSegment: 'yes' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...broken, startsNewSegment: 1 })).toBe(false);
  });

  it('round-trips paste-key joinsPreviousRail and rejects a non-boolean flag', () => {
    const payload = { frameIndex: 0, appFrame: 8, bytes: testWebpBytes('AAAA'), width: 2, height: 2 };
    const joined = { kind: 'paste-key', destinationAppFrame: 8, destinationKeyId: null, newKeyId: 'key-clone', clipboardPayload: payload, joinsPreviousRail: true } as const;

    expect(isPhysicPaintRotoPhysicalEditIntent(joined)).toBe(true);
    const serialized = serializePhysicPaintRotoPhysicalEditIntent(joined);
    expect(serialized).toContain('"joinsPreviousRail":true');
    const parsed: unknown = JSON.parse(serialized);
    expect(isPhysicPaintRotoPhysicalEditIntent(parsed)).toBe(true);
    if (!isPhysicPaintRotoPhysicalEditIntent(parsed)) throw new Error('Canonical rail-join paste must parse');
    expect(serializePhysicPaintRotoPhysicalEditIntent(parsed)).toBe(serialized);

    expect(isPhysicPaintRotoPhysicalEditIntent({ ...joined, joinsPreviousRail: 'yes' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...joined, joinsPreviousRail: 1 })).toBe(false);
  });

  it('58: round-trips the Rail insert group and refuses an existing destination identity', () => {
    const payload = { frameIndex: 0, appFrame: 8, bytes: testWebpBytes('AAAA'), width: 2, height: 2 };
    const inserted = { kind: 'paste-key', destinationAppFrame: 8, destinationKeyId: null, newKeyId: 'key-rail', clipboardPayload: payload, railInsertGroupId: 'rail-1' } as const;

    expect(isPhysicPaintRotoPhysicalEditIntent(inserted)).toBe(true);
    const serialized = serializePhysicPaintRotoPhysicalEditIntent(inserted);
    expect(serialized).toContain('"railInsertGroupId":"rail-1"');
    const parsed: unknown = JSON.parse(serialized);
    expect(isPhysicPaintRotoPhysicalEditIntent(parsed)).toBe(true);
    if (!isPhysicPaintRotoPhysicalEditIntent(parsed)) throw new Error('Canonical rail insert must parse');
    expect(serializePhysicPaintRotoPhysicalEditIntent(parsed)).toBe(serialized);

    expect(isPhysicPaintRotoPhysicalEditIntent({ ...inserted, destinationKeyId: 'key-A', newKeyId: null })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...inserted, railInsertGroupId: '' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...inserted, railInsertGroupId: 7 })).toBe(false);
  });

  it('v2.0.1: round-trips the Rail dissolve group and refuses every unproven pairing', () => {
    const payload = { frameIndex: 0, appFrame: 8, bytes: testWebpBytes('AAAA'), width: 2, height: 2 };
    const dissolved = { kind: 'paste-key', destinationAppFrame: 8, destinationKeyId: null, newKeyId: 'key-dissolve', clipboardPayload: payload, joinsPreviousRail: true, dissolveRailGroupId: 'rail-1' } as const;

    expect(isPhysicPaintRotoPhysicalEditIntent(dissolved)).toBe(true);
    const serialized = serializePhysicPaintRotoPhysicalEditIntent(dissolved);
    // The dissolve slot follows the rail-insert slot so the canonical order is
    // stable across every intent that carries rail fields.
    expect(serialized.indexOf('"joinsPreviousRail":true')).toBeGreaterThan(-1);
    expect(serialized.indexOf('"dissolveRailGroupId":"rail-1"')).toBeGreaterThan(serialized.indexOf('"joinsPreviousRail":true'));
    const parsed: unknown = JSON.parse(serialized);
    expect(isPhysicPaintRotoPhysicalEditIntent(parsed)).toBe(true);
    if (!isPhysicPaintRotoPhysicalEditIntent(parsed)) throw new Error('Canonical rail dissolve must parse');
    expect(serializePhysicPaintRotoPhysicalEditIntent(parsed)).toBe(serialized);

    const withoutDissolve = { ...dissolved, dissolveRailGroupId: undefined };
    expect(serializePhysicPaintRotoPhysicalEditIntent(withoutDissolve)).not.toContain('dissolveRailGroupId');

    // Exclusivity with the rail insert, an existing destination identity, a
    // missing fresh identity, a broken-key dissolve, and malformed ids.
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...dissolved, railInsertGroupId: 'rail-2' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...dissolved, destinationKeyId: 'key-A', newKeyId: null })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...dissolved, startsNewSegment: true })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...dissolved, dissolveRailGroupId: '' })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({ ...dissolved, dissolveRailGroupId: 7 })).toBe(false);
  });

  it('rejects malformed, duplicate, reordered, and ambiguous ordinary intent authorization', () => {
    const payload = { frameIndex: 0, appFrame: 3, bytes: testWebpBytes('AAAA'), width: 2, height: 2 };
    const oversizedId = 'x'.repeat(257);
    const malformed = [
      { kind: 'delete-key', selectedKeyId: '', unknown: true },
      { kind: 'delete-key-group', keyIds: [] },
      { kind: 'delete-key-group', keyIds: ['A', 'A'] },
      { kind: 'move-key', movedKeyId: 'A', target: { kind: 'physical-cell', appFrame: -1 } },
      { kind: 'move-key', movedKeyId: 'A', target: { kind: 'before-key', targetKeyId: '', unknown: true } },
      { kind: 'move-key-group', movedKeyIds: ['A', 'A'], grabbedKeyId: 'A', target: { kind: 'physical-cell', appFrame: 3 } },
      { kind: 'move-key-group', movedKeyIds: ['A', 'B'], grabbedKeyId: 'C', target: { kind: 'physical-cell', appFrame: 3 } },
      { kind: 'force-spacing', emptyFrames: -1, selectedKeyId: null },
      { kind: 'force-spacing', emptyFrames: 1.5, selectedKeyId: null },
      { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: 'A', scopeKeyIds: ['A', 'A'] },
      { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: 'A', scopeKeyIds: ['A', 'B'], linkedSourceSpacingScopes: [] },
      { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: 'A', scopeKeyIds: ['A', 'B'], linkedSourceSpacingScopes: [{ sourceCycleId: 'wrong', sourceKeyIds: ['A', 'B'], selectedSourceKeyIds: ['A', 'B'] }] },
      { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: 'A', scopeKeyIds: ['B', 'A'], linkedSourceSpacingScopes: [{ sourceCycleId: '1:A|1:B|1:C', sourceKeyIds: ['A', 'B', 'C'], selectedSourceKeyIds: ['B', 'A'] }] },
      { kind: 'duplicate-key', sourceKeyId: 'A', newKeyId: 'A' },
      { kind: 'paste-key', destinationAppFrame: 3, destinationKeyId: null, newKeyId: null, clipboardPayload: payload },
      { kind: 'paste-key', destinationAppFrame: 3, destinationKeyId: 'A', newKeyId: 'B', clipboardPayload: payload },
      { kind: 'paste-key-group', destinationAppFrame: 12, entries: [{ payload, sourceAppFrame: 3, sourceKeyId: 'A', newKeyId: 'paste-A' }] },
      { kind: 'paste-key-group', destinationAppFrame: 12, entries: [
        { payload, sourceAppFrame: 7, sourceKeyId: 'C', newKeyId: 'paste-C' },
        { payload, sourceAppFrame: 3, sourceKeyId: 'A', newKeyId: 'paste-A' },
      ] },
      { kind: 'paste-key-group', destinationAppFrame: 12, entries: [
        { payload, sourceAppFrame: 3, sourceKeyId: 'A', newKeyId: 'paste-X' },
        { payload, sourceAppFrame: 7, sourceKeyId: 'C', newKeyId: 'paste-X' },
      ] },
      { kind: 'paste-key-group', destinationAppFrame: 12, entries: [
        { payload, sourceAppFrame: 3, sourceKeyId: 'A', newKeyId: 'paste-A' },
        { payload, sourceAppFrame: 7, sourceKeyId: 'A', newKeyId: 'paste-C' },
      ] },
      { kind: 'insert-slot', destinationAppFrame: -1 },
      { kind: 'insert-slot', destinationAppFrame: 1.5 },
      { kind: 'insert-slot', destinationAppFrame: PHYSIC_PAINT_MAX_APPLY_FRAMES + 1 },
      { kind: 'insert-slot', selectedKeyId: oversizedId },
      { kind: RETIRED_INSERT_KIND, destinationAppFrame: 3, insertedKeyId: 'blank-3', blankPayload: payload },
      { kind: 'play-script' },
    ];

    for (const intent of malformed) {
      expect(isPhysicPaintRotoPhysicalEditIntent(intent), JSON.stringify(intent)).toBe(false);
    }
    expect(() => serializePhysicPaintRotoPhysicalEditIntent(malformed[0] as never)).toThrow('malformed intent');
  });

  it('requires current background metadata only on Play Script physical transactions', () => {
    const records = [{
      keyId: 'key-1',
      appFrame: 0,
      payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('iVBORw0KGgo=') },
    }];
    const playScript = {
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'play-script-1',
      operationKind: 'play-script',
      layerId: 'layer-1',
      leaseToken: physicalLeaseToken(),
      startFrame: 0,
      launchOperationId: 'launch-1',
      projectContextId: 'project-1',
      expectedRevision: 'revision-1',
      records,
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      selectedKeyId: 'key-1',
      selectedAppFrame: 0,
      cursorAppFrame: 0,
      semanticDelta: {
        kind: 'play-script',
        affectedStartAppFrame: 0,
        affectedEndAppFrame: 0,
        expectedLayerCapacity: 10,
        expectedLayerEndExclusive: 10,
        proposedRecords: records,
        freshKeyIds: ['key-1'],
      },
    } as const;
    const rotoBackground = { background: 'canvas1', grainStrength: 0.45 } as const;

    expect(isPhysicPaintRotoPhysicalEditApplyPayload(playScript)).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...playScript, rotoBackground })).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...playScript,
      rotoBackground,
      intent: { kind: 'insert-slot', destinationAppFrame: 1 },
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({
      ...playScript,
      operationKind: 'force-spacing',
      semanticDelta: undefined,
      rotoBackground,
    })).toBe(false);
  });

  it('accepts a lifecycle-complete Group Paint payload and exact settlement result', () => {
    const payload = groupLifecycleApplyPayload();
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(payload)).toBe(true);
    const settlement = {
      operationId: payload.operationId,
      kind: payload.kind,
      operationKind: payload.operationKind,
      layerId: payload.layerId,
      startFrame: payload.startFrame,
      launchOperationId: payload.launchOperationId,
      expectedRevision: payload.expectedRevision,
      stagedRevision: 'revision-2',
      acceptedRevision: 'revision-2',
      interpolationMode: payload.interpolationMode,
      selectedKeyId: payload.selectedKeyId,
      selectedAppFrame: payload.selectedAppFrame,
      cursorAppFrame: payload.cursorAppFrame,
      appliedFrameCount: 1,
      ok: true,
      semanticDelta: payload.semanticDelta,
    };
    // studio-realm-divergence (nature: contract): the settlement return leg is
    // the correlation contract, not a document channel — a clean result is
    // valid, and one that echoes the loopClips byte carriers is rejected at the
    // boundary instead of being shipped.
    expect(isPhysicPaintRotoPhysicalEditApplyResult(settlement)).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyResult({ ...settlement, loopClips: payload.loopClips })).toBe(false);
  });

  it('accepts the merge-drop notice only on an ordinary accepted settlement', () => {
    const payload = groupLifecycleApplyPayload();
    const settlement = {
      operationId: payload.operationId,
      kind: payload.kind,
      operationKind: payload.operationKind,
      layerId: payload.layerId,
      startFrame: payload.startFrame,
      launchOperationId: payload.launchOperationId,
      expectedRevision: payload.expectedRevision,
      stagedRevision: 'revision-2',
      acceptedRevision: 'revision-2',
      interpolationMode: payload.interpolationMode,
      selectedKeyId: payload.selectedKeyId,
      selectedAppFrame: payload.selectedAppFrame,
      cursorAppFrame: payload.cursorAppFrame,
      appliedFrameCount: 1,
      ok: true,
      semanticDelta: payload.semanticDelta,
    };
    const notice = { railId: 'rail-tail', startFrame: 2, endFrameExclusive: 4 };
    expect(isPhysicPaintRotoPhysicalEditApplyResult({ ...settlement, railMotionMergeNotice: notice })).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyResult({
      ...settlement,
      railMotionMergeNotice: { ...notice, railId: '' },
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyResult({
      ...settlement,
      railMotionMergeNotice: { ...notice, startFrame: -1 },
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyResult({
      ...settlement,
      railMotionMergeNotice: { ...notice, endFrameExclusive: 2 },
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyResult({
      ...settlement,
      railMotionMergeNotice: { ...notice, extra: true },
    })).toBe(false);

    // A failed settlement carries no drop report.
    const { semanticDelta: _ignored, ...settlementWithoutDelta } = settlement;
    const failed = { ...settlementWithoutDelta, ok: false, acceptedRevision: null, appliedFrameCount: 0 };
    expect(isPhysicPaintRotoPhysicalEditApplyResult(failed)).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyResult({ ...failed, railMotionMergeNotice: notice })).toBe(false);

    // Replay carries an explicit collection — reconciliation is bypassed, so
    // there is nothing to report.
    const replay = {
      ...settlementWithoutDelta,
      operationKind: 'undo',
      historyProvenance: {
        historyCommandId: 'command-1',
        historyDirection: 'undo',
        sourceRevision: 'revision-2',
        targetRevision: 'revision-1',
      },
    };
    expect(isPhysicPaintRotoPhysicalEditApplyResult(replay)).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyResult({ ...replay, railMotionMergeNotice: notice })).toBe(false);
  });

  it.each([
    ['delete-group-frame', {
      kind: 'delete-group-frame', groupId: 'loop-1', appFrame: 1,
      phaseAppFrame: 1, affectedAppFrames: [1],
      cleanupKeyIds: ['override-1'], previousRevision: 'revision-1', nextRevision: 'revision-2',
    }],
    ['delete-group', {
      kind: 'delete-group', groupId: 'loop-1', cleanupKeyIds: ['override-1'],
      previousRevision: 'revision-1', nextRevision: 'revision-2',
    }],
    ['delete-rails', {
      kind: 'delete-rails',
      members: [
        { kind: 'key-rail', firstKeyId: 'key-0', keyIds: ['key-0'] },
        { kind: 'loop', loopId: 'loop-1' },
      ],
      cleanupKeyIds: ['key-0', 'override-1'],
      previousRevision: 'revision-1', nextRevision: 'revision-2',
    }],
    ['regenerate-group', {
      kind: 'regenerate-group', groupId: 'loop-1', expectedActionRevision: 'action-revision-1',
      cleanupKeyIds: ['override-1'], previousRevision: 'revision-1', nextRevision: 'revision-2',
    }],
    ['detach-action-groups', {
      kind: 'detach-action-groups', actionId: 'action-1', expectedActionRevision: 'action-revision-1',
      affectedGroupIds: ['loop-1'], cleanupKeyIds: [], previousRevision: 'revision-1', nextRevision: 'revision-2',
    }],
    ['delete-action-groups', {
      kind: 'delete-action-groups', actionId: 'action-1', expectedActionRevision: 'action-revision-1',
      affectedGroupIds: ['loop-1'], cleanupKeyIds: ['override-1'], previousRevision: 'revision-1', nextRevision: 'revision-2',
    }],
  ] as const)('accepts the closed %s lifecycle operation impact', (operationKind, semanticDelta) => {
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({
      operationId: `${operationKind}-1`, operationKind, semanticDelta,
    }))).toBe(true);
  });

  it('round-trips a valid delete-rails payload and rejects malformed member descriptors', () => {
    const base = {
      kind: 'delete-rails',
      members: [{ kind: 'loop', loopId: 'loop-1' }],
      cleanupKeyIds: [],
      previousRevision: 'revision-1',
      nextRevision: 'revision-2',
    };
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({
      operationId: 'delete-rails-1', operationKind: 'delete-rails', semanticDelta: base,
    }))).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({
      operationId: 'delete-rails-2', operationKind: 'delete-rails',
      semanticDelta: { ...base, members: [] },
    }))).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({
      operationId: 'delete-rails-3', operationKind: 'delete-rails',
      semanticDelta: { ...base, members: [{ kind: 'key-rail', firstKeyId: 'key-0', keyIds: [] }] },
    }))).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({
      operationId: 'delete-rails-4', operationKind: 'delete-rails',
      semanticDelta: { ...base, members: [{ kind: 'unknown', loopId: 'loop-1' }] },
    }))).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({
      operationId: 'delete-rails-5', operationKind: 'delete-rails',
      semanticDelta: { ...base, members: [{ kind: 'loop', loopId: 'loop-1' }, { kind: 'loop', loopId: 'loop-1' }] },
    }))).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({
      operationId: 'delete-rails-6', operationKind: 'delete-rails',
      semanticDelta: { ...base, members: [{ kind: 'key-rail', firstKeyId: 'key-0', keyIds: ['key-1'] }] },
    }))).toBe(false);
  });

  it('rejects omitted, unknown, malformed, duplicate, and operation-mismatched Group lifecycle facts', () => {
    const payload = groupLifecycleApplyPayload();
    const incompleteGroup = { ...completeTransportGroup() } as Record<string, unknown>;
    delete incompleteGroup.syncState;
    const malformedRanges = { ...completeTransportGroup(), visibleRanges: [{ start: 0, endExclusive: 1 }, { start: 1, endExclusive: 2 }] };
    const duplicateOverrides = { ...completeTransportGroup(), frameOverrides: [{ appFrame: 1, keyId: 'override-1' }, { appFrame: 1, keyId: 'override-2' }] };
    const incompleteImpact = { ...payload.semanticDelta } as Record<string, unknown>;
    delete incompleteImpact.createdOverride;

    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, loopClips: [incompleteGroup] })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, loopClips: [{ ...completeTransportGroup(), unknown: true }] })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, loopClips: [malformedRanges] })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, loopClips: [duplicateOverrides] })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, semanticDelta: incompleteImpact })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, semanticDelta: { ...payload.semanticDelta, unknown: true } })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, operationKind: 'delete-group-frame' })).toBe(false);
    const omittedCursor = { ...payload } as Record<string, unknown>;
    delete omittedCursor.cursorAppFrame;
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(omittedCursor)).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, cursorAppFrame: -1 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, cursorAppFrame: 1.5 })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload({ ...payload, unknownCursorAuthority: 1 })).toBe(false);
  });

  it.each(GROUP_FIELD_PARTICIPATION)('rejects a Group carrying only the $field lifecycle field', ({ field, value }) => {
    const partialGroup = {
      loopId: 'loop-1', placementStart: 0, sourceKeyIds: ['key-0'], repeat: 2, mode: 'progressive', [field]: value,
    };
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(groupLifecycleApplyPayload({ loopClips: [partialGroup] }))).toBe(false);
  });

  it('validates namespaced frame-sync messages', () => {
    expect(isPhysicPaintFrameSyncMessage({ type: 'physic-paint:seek-frame', frame: 12 })).toBe(true);
    expect(isPhysicPaintFrameSyncMessage({ type: 'physic-paint:seek-frame', frame: -1 })).toBe(false);
  });
});

describe('52.2-10 bridge transfer entries (D-12)', () => {
  const DIGEST_A = 'a'.repeat(64);
  const DIGEST_B = 'b'.repeat(64);
  const DIGEST_C = 'c'.repeat(64);
  const mediaReference = (keyId: string, digest: string, dimensions = true) => ({
    relativePath: `frames/layer-1/${keyId}.webp`,
    digest,
    ...(dimensions ? { width: 1000, height: 650 } : {}),
  });

  it('serializes an unchanged real-key entry as a reference with no raster-sized string', () => {
    const entry = { keyId: 'key-A', appFrame: 3, media: mediaReference('key-A', DIGEST_A) };
    expect(isPhysicPaintRotoRealKeyTransferEntry(entry)).toBe(true);
    const serialized = serializePhysicPaintRotoRealKeyTransferEntry(entry);
    expect(JSON.parse(serialized)).toEqual({
      keyId: 'key-A',
      appFrame: 3,
      media: { relativePath: 'frames/layer-1/key-A.webp', digest: DIGEST_A, width: 1000, height: 650 },
    });
    // The whole point of D-12: nothing raster-sized crosses in the steady state.
    const strings = serialized.match(/"[^"]*"/g) ?? [];
    expect(strings.every((value) => value.length <= 256)).toBe(true);
  });

  it('carries a changed frame bytes in a separate digest-keyed field and keeps the digest in the canonical form', () => {
    const bytes = testWebpBytes('52.2-10-changed');
    const entry = {
      keyId: 'key-A',
      appFrame: 3,
      media: mediaReference('key-A', DIGEST_A),
      changedBytes: { [DIGEST_A]: bytes },
    };
    expect(isPhysicPaintRotoRealKeyTransferEntry(entry)).toBe(true);
    const serialized = serializePhysicPaintRotoRealKeyTransferEntry(entry);
    const parsed = JSON.parse(serialized) as { changedBytes?: Record<string, string> };
    expect(parsed.changedBytes?.[DIGEST_A]).toBe(bytesToBase64(bytes));
    expect(serialized).toContain(DIGEST_A);
    // Stable: the canonical form of the same changed entry serializes identically.
    expect(serializePhysicPaintRotoRealKeyTransferEntry(entry)).toBe(serialized);
  });

  it('is byte-identical across two serializations of the same unchanged entry and of its re-parsed form', () => {
    const entry = { keyId: 'key-B', appFrame: 9, media: mediaReference('key-B', DIGEST_B, false) };
    const first = serializePhysicPaintRotoRealKeyTransferEntry(entry);
    const second = serializePhysicPaintRotoRealKeyTransferEntry({ ...entry });
    expect(second).toBe(first);
    expect(serializePhysicPaintRotoRealKeyTransferEntry(JSON.parse(first))).toBe(first);
  });

  it('refuses an entry carrying both a media reference and a payload for the same key (ambiguous ownership)', () => {
    const entry = { keyId: 'key-A', appFrame: 3, media: mediaReference('key-A', DIGEST_A) };
    expect(isPhysicPaintRotoRealKeyTransferEntry({
      ...entry,
      payload: { frameIndex: 0, appFrame: 3, bytes: testWebpBytes('ambiguous') },
    })).toBe(false);
    // Unknown members are refused outright, whatever they carry.
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, bytes: testWebpBytes('loose') })).toBe(false);
  });

  it('refuses malformed identity, reference, and byte-channel shapes', () => {
    const entry = { keyId: 'key-A', appFrame: 3, media: mediaReference('key-A', DIGEST_A) };
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, keyId: '' })).toBe(false);
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, appFrame: -1 })).toBe(false);
    expect(isPhysicPaintRotoRealKeyTransferEntry({ keyId: 'key-A', appFrame: 3 })).toBe(false);
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, media: { ...entry.media, digest: 'not-a-digest' } })).toBe(false);
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, media: { ...entry.media, relativePath: 'frames/../escape.webp' } })).toBe(false);
    // A byte channel keyed by something that is not a digest, or one that
    // omits the entry's own digest, cannot deduplicate by digest alone.
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, changedBytes: { 'not-a-digest': testWebpBytes('x') } })).toBe(false);
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, changedBytes: { [DIGEST_C]: testWebpBytes('x') } })).toBe(false);
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, changedBytes: {} })).toBe(false);
    expect(isPhysicPaintRotoRealKeyTransferEntry({ ...entry, changedBytes: { [DIGEST_A]: '' } })).toBe(false);
    // A malformed entry never serializes.
    expect(() => serializePhysicPaintRotoRealKeyTransferEntry({ ...entry, appFrame: -1 })).toThrow();
  });

  it('keeps the paste-group entry key set fail-closed against a both-carrier payload', () => {
    // The pre-existing physical-edit payload validators keep their exact key
    // sets: carrying a media reference AND bytes for the same key is refused.
    const bothCarriers = {
      frameIndex: 0,
      appFrame: 3,
      bytes: testWebpBytes('both'),
      media: mediaReference('key-A', DIGEST_A),
    };
    expect(isPhysicPaintRotoPhysicalEditIntent({
      kind: 'insert-slot',
      destinationAppFrame: 3,
      blankPayload: bothCarriers,
    })).toBe(false);
    expect(isPhysicPaintRotoPhysicalEditIntent({
      kind: 'paste-key-group',
      destinationAppFrame: 3,
      entries: [
        { payload: { frameIndex: 0, appFrame: 3, media: mediaReference('key-A', DIGEST_A) }, sourceAppFrame: 3, sourceKeyId: 'key-A', newKeyId: 'paste-A' },
        { payload: { frameIndex: 0, appFrame: 7, bytes: testWebpBytes('pasted'), media: mediaReference('key-C', DIGEST_C) }, sourceAppFrame: 7, sourceKeyId: 'key-C', newKeyId: 'paste-C' },
      ],
    })).toBe(false);
  });
});

describe('roto physical revision payload tokenization (G-52-6)', () => {
  const interpolation = { enabled: false, mode: 'duplicate' as const };
  const revealSizedBytes = testWebpBytes('iVBORw0KGgo'.repeat(40000));
  const revisionRecord = (keyId: string, appFrame: number, bytes: Uint8Array) => ({
    kind: 'real-key' as const,
    keyId,
    appFrame,
    payload: { frameIndex: 0, appFrame, bytes, width: 1000, height: 650 },
  });

  it('never embeds the full payload dataUrl in the canonical encoding (reveal-baked keys carry multi-MB PNGs)', () => {
    // Mutation-verified: the pre-fix encoder concatenated the full dataUrl, so
    // this assertion fails against it (the encoding contained the payload).
    const encoded = encodePhysicPaintRotoPhysicalContent(
      [revisionRecord('key-0', 0, revealSizedBytes)],
      interpolation,
      [],
    );
    expect(encoded.includes('iVBORw0KGgo')).toBe(false);
    expect(encoded.length).toBeLessThan(1000);
  });

  it('keeps equal content equal and rotates on any payload change', () => {
    const records = [revisionRecord('key-0', 0, revealSizedBytes)];
    const base = buildPhysicPaintRotoPhysicalRevision(records, interpolation, []);
    expect(buildPhysicPaintRotoPhysicalRevision(records, interpolation, [])).toBe(base);
    const changedTail = testWebpBytes('iVBORw0KGgo'.repeat(40000) + 'BBBB');
    expect(buildPhysicPaintRotoPhysicalRevision(
      [revisionRecord('key-0', 0, changedTail)],
      interpolation,
      [],
    )).not.toBe(base);
  });

  it('distinguishes same-length payloads that share the PNG-header head (the head-slice collision hole)', () => {
    // Same encoder + same dimensions → identical head bytes; only the tail of
    // the deflate stream differs. A head-only token (the previewRenderer idiom)
    // would collide here; head+tail+length must not.
    const a = testWebpBytes('A'.repeat(2002) + 'AAAA');
    const b = testWebpBytes('A'.repeat(2002) + 'BBBB');
    expect(buildPhysicPaintRotoPhysicalRevision(
      [revisionRecord('key-0', 0, a)],
      interpolation,
      [],
    )).not.toBe(buildPhysicPaintRotoPhysicalRevision(
      [revisionRecord('key-0', 0, b)],
      interpolation,
      [],
    ));
  });

  it('tokenizes group-override payloads too', () => {
    const encoded = encodePhysicPaintRotoPhysicalContent(
      [revisionRecord('key-0', 0, testWebpBytes('iVBORw0KGgo='))],
      interpolation,
      [],
      [],
      [revisionRecord('override-1', 1, revealSizedBytes)],
    );
    expect(encoded.includes('iVBORw0KGgo')).toBe(false);
    expect(encoded.length).toBeLessThan(1000);
  });

  it('rejects a pre-cutover full-dataUrl revision (legacy open path removed — clean break)', () => {
    // Documents saved before the token cutover carried a revision computed over
    // the FULL payload dataUrl. The legacy open path was deleted (clean break,
    // no compat): a dataUrl payload can never satisfy the bytes-token record,
    // so the parse fails closed rather than re-stamping.
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    const legacySource = `records:1:s5:key-0;n0;n0;n0;s${dataUrl.length}:${dataUrl};u;u;interpolation:0;mode:s9:duplicate;`;
    const legacyRevision = `physical-${hashCanonicalPhysicalValue(legacySource)}`;
    expect(() => parsePhysicPaintRotoPhysicalDocument({
      capacity: 24,
      realKeyRecords: [{ kind: 'real-key', keyId: 'key-0', appFrame: 0, payload: { frameIndex: 0, appFrame: 0, dataUrl } }],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: legacyRevision,
    })).toThrow('malformed real-key record');
  });

  it('still fails closed on a genuinely tampered revision', () => {
    expect(() => parsePhysicPaintRotoPhysicalDocument({
      capacity: 24,
      realKeyRecords: [{ kind: 'real-key', keyId: 'key-0', appFrame: 0, payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('iVBORw0KGgo=') } }],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: 'physical-1-deadbeef',
    })).toThrow('canonical revision mismatch');
  });
});

const actionPhysicalDocument = () => {
  const interpolation = { enabled: false, mode: 'duplicate' as const };
  const realKeyRecords: never[] = [];
  const loopClips: never[] = [];
  return {
    capacity: 24,
    realKeyRecords,
    interpolation,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: 18,
    revision: buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, loopClips),
    loopClips,
    incomingInterpolationBreakKeyIds: [],
  };
};

const actionTransactionPrepare = (direction: 'forward' | 'undo' | 'redo' = 'forward') => {
  const actionId = '11111111-1111-4111-8111-111111111111';
  const token = {
    forward: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    undo: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    redo: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  }[direction];
  const physicalDocument = actionPhysicalDocument();
  return {
    token,
    commandId: 'history-command-10',
    generation: 10,
    operationId: `${direction}-operation-1`,
    leaseToken: `${direction}-lease-1`,
    direction,
    mode: 'keep-groups' as const,
    authority: {
      projectContextId: 'project-context-1',
      layerId: 'layer-1',
      launchOperationId: 'launch-1',
      actionId,
      expectedActionPresent: direction !== 'undo',
      expectedActionRevision: 'action-revision-1',
      expectedPhysicalRevision: direction === 'undo' ? 'physical-after' : 'physical-before',
      expectedPhysicalHash: direction === 'undo' ? 'hash-after' : 'hash-before',
    },
    impactDigest: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    retainedArtifact: {
      commandId: 'history-command-10',
      generation: 10,
      actionId,
      managedPath: `scripts/${actionId}.efx-roto-script.json`,
      originalRevision: 'action-revision-1',
      integritySha256: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
    },
    target: {
      physicalRevision: physicalDocument.revision,
      physicalHash: buildPhysicPaintRotoProjectEquality(physicalDocument),
      physicalDocument,
      selectedGroupId: null,
      cursorAppFrame: 18,
    },
  };
};

describe('referenced Action transaction contracts', () => {
  it.each(['forward', 'undo', 'redo'] as const)('accepts one exact %s prepare request and its token/acknowledge requests', (direction) => {
    const request = actionTransactionPrepare(direction);
    expect(isPhysicPaintActionTransactionPrepareRequest(request)).toBe(true);
    expect(isPhysicPaintActionTransactionTokenRequest({ token: request.token })).toBe(true);
    expect(isPhysicPaintActionTransactionAcknowledgeRequest({
      token: request.token,
      commandId: request.commandId,
      generation: request.generation,
      operationId: request.operationId,
      leaseToken: request.leaseToken,
      direction,
    })).toBe(true);
  });

  it('accepts only closed transaction modes and history release reasons', () => {
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...actionTransactionPrepare(), mode: 'delete-action-and-groups',
    })).toBe(true);
    for (const reason of ['eviction', 'redo-branch-truncation', 'session-history-clear'] as const) {
      expect(isPhysicPaintActionHistoryReleaseRequest({
        projectContextId: 'project-context-1', launchOperationId: 'launch-1',
        commandId: 'history-command-10', generation: 10, reason,
      })).toBe(true);
    }
    expect(isPhysicPaintActionTransactionPrepareRequest({ ...actionTransactionPrepare(), direction: 'sideways' })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({ ...actionTransactionPrepare(), mode: 'silent-cascade' })).toBe(false);
    expect(isPhysicPaintActionHistoryReleaseRequest({
      projectContextId: 'project-context-1', launchOperationId: 'launch-1',
      commandId: 'history-command-10', generation: 10, reason: 'session-clear',
    })).toBe(false);
  });

  it('rejects unknown, missing, mismatched, and malformed prepare authority', () => {
    const request = actionTransactionPrepare();
    expect(isPhysicPaintActionTransactionPrepareRequest({ ...request, unknown: true })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({ ...request, generation: 0 })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request, authority: { ...request.authority, expectedActionPresent: false },
    })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request, retainedArtifact: { ...request.retainedArtifact, commandId: 'other-command' },
    })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request, retainedArtifact: { ...request.retainedArtifact, integritySha256: 'bad' },
    })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request, target: { ...request.target, physicalRevision: 'stale-revision' },
    })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request, target: { ...request.target, selectedGroupId: '' },
    })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request, target: { ...request.target, cursorAppFrame: 24 },
    })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request,
      target: { ...request.target, physicalDocument: { ...request.target.physicalDocument, unknown: true } },
    })).toBe(false);
  });

  it('rejects a target whose physicalHash does not match the canonical physical document', () => {
    const request = actionTransactionPrepare();
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request, target: { ...request.target, physicalHash: 'tampered-hash' },
    })).toBe(false);
    expect(isPhysicPaintActionTransactionPrepareRequest({
      ...request,
      target: {
        ...request.target,
        physicalDocument: { ...request.target.physicalDocument, cursorAppFrame: 19 },
      },
    })).toBe(false);
  });

  it('pins the canonical physical hash reference vector shared with the Rust boundary', () => {
    const realKeyRecords = [
      { kind: 'real-key', keyId: 'key-1', appFrame: 0, payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('AAAA'), width: 2, height: 2 } },
      { kind: 'real-key', keyId: 'key-2', appFrame: 5, payload: { frameIndex: 0, appFrame: 5, bytes: testWebpBytes('BBBB') } },
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips = [
      { loopId: 'group-1', placementStart: 0, sourceKeyIds: ['key-1'], repeat: 2, mode: 'progressive' as const, scriptId: 'action-1', motion: { deformation: 0, position: 0 }, overrideColor: null, syncState: 'synchronized' as const, provenanceState: 'attached' as const, phaseOrigin: 0, originalEndExclusive: 2, visibleRanges: [{ start: 0, endExclusive: 2 }], frameOverrides: [] },
    ];
    const document = {
      capacity: 24,
      realKeyRecords,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 18,
      revision: buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, loopClips),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    };
    expect(buildPhysicPaintRotoProjectEquality(document)).toBe('project-896-286574b9');
  });

  // 260925-iy6: the Rust `canonical_background` was stale — it still encoded
  // `paperGrain` (dropped from the metadata) and missed `grainScale` (added in
  // 260923-bcm). This pin locks the non-null background arm so the two
  // encodings cannot drift again.
  // quick 261222-tgt: the paper emboss joins the same canonical background
  // arm (`paperEmboss ?? 0.3`), so the pin updates and Rust encodes the
  // identical term in lockstep.
  it('pins the canonical background encoding with grainScale and paperEmboss for the Rust parity', () => {
    const realKeyRecords = [
      { kind: 'real-key', keyId: 'key-1', appFrame: 0, payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('AAAA'), width: 2, height: 2 } },
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips: never[] = [];
    const document = {
      capacity: 24,
      realKeyRecords,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: { background: 'canvas2' as const, grainStrength: 0.65, grainScale: 1.5 },
      selectedKeyId: null,
      cursorAppFrame: 18,
      revision: buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, loopClips),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    };
    expect(buildPhysicPaintRotoProjectEquality(document)).toBe('project-481-c8afbbd9');
  });

  it('261030-ey9: a nonzero motion rotation/scale changes the project hash while zero stays byte-identical', () => {
    const realKeyRecords = [
      { kind: 'real-key', keyId: 'key-1', appFrame: 0, payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('AAAA'), width: 2, height: 2 } },
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const fingerprint = (motion: Record<string, number>) => {
      const loopClips = [
        { loopId: 'group-1', placementStart: 0, sourceKeyIds: ['key-1'], repeat: 2, mode: 'progressive' as const, scriptId: 'action-1', motion, overrideColor: null, syncState: 'synchronized' as const, provenanceState: 'attached' as const, phaseOrigin: 0, originalEndExclusive: 2, visibleRanges: [{ start: 0, endExclusive: 2 }], frameOverrides: [] },
      ];
      return buildPhysicPaintRotoProjectEquality({
        capacity: 24,
        realKeyRecords,
        groupOverrideRecords: [],
        interpolation,
        scriptMotion: { deformation: 0, position: 0 },
        background: null,
        selectedKeyId: null,
        cursorAppFrame: 18,
        revision: buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, loopClips),
        loopClips,
        incomingInterpolationBreakKeyIds: [],
      });
    };
    const base = fingerprint({ deformation: 0, position: 0 });
    expect(fingerprint({ deformation: 0, position: 0, rotation: 0, scale: 0 })).toBe(base);
    expect(fingerprint({ deformation: 0, position: 0, rotation: 30, scale: 0 })).not.toBe(base);
    expect(fingerprint({ deformation: 0, position: 0, rotation: 0, scale: 40 })).not.toBe(base);
    expect(fingerprint({ deformation: 0, position: 0, rotation: 30, scale: 40 }))
      .not.toBe(fingerprint({ deformation: 0, position: 0, rotation: 30, scale: 0 }));
  });

  it('distinguishes every durable journal and retained-history result state', () => {
    const request = actionTransactionPrepare();
    const record = { schemaVersion: 1, state: 'prepared', ...request };
    expect(isPhysicPaintActionTransactionResult(record)).toBe(true);
    expect(isPhysicPaintActionTransactionResult({ ...record, state: 'committed' })).toBe(true);
    expect(isPhysicPaintActionTransactionResult({ ...record, state: 'recovery-required' })).toBe(true);
    expect(isPhysicPaintActionTransactionResult({
      state: 'recovered-prepared', token: request.token, actionPresent: true,
    })).toBe(true);
    expect(isPhysicPaintActionTransactionResult({
      state: 'cleanup-pending', schemaVersion: 1, token: request.token,
      commandId: request.commandId, generation: request.generation,
      operationId: request.operationId, leaseToken: request.leaseToken, direction: request.direction,
    })).toBe(true);
    expect(isPhysicPaintActionTransactionResult({
      state: 'acknowledged', token: request.token, commandId: request.commandId,
      generation: request.generation, operationId: request.operationId,
      leaseToken: request.leaseToken, direction: request.direction, cleaned: true,
    })).toBe(true);
    expect(isPhysicPaintActionTransactionResult({
      state: 'released', projectContextId: request.authority.projectContextId,
      launchOperationId: request.authority.launchOperationId, commandId: request.commandId,
      generation: request.generation, reason: 'eviction', released: true,
    })).toBe(true);
    expect(isPhysicPaintActionTransactionResult({
      state: 'failed', code: 'active-recovery-blocked', error: 'Recovery is active',
    })).toBe(true);
  });

  it('validates retained metadata and rejects stale-shaped result variants', () => {
    const request = actionTransactionPrepare();
    expect(isPhysicPaintActionRetainedArtifactStatus({
      schemaVersion: 1, state: 'retained',
      projectContextId: request.authority.projectContextId,
      launchOperationId: request.authority.launchOperationId,
      ...request.retainedArtifact,
      byteLength: 128,
    })).toBe(true);
    expect(isPhysicPaintActionRetainedArtifactStatus({
      schemaVersion: 1, state: 'retained', projectContextId: 'project-context-1',
      launchOperationId: 'launch-1', ...request.retainedArtifact, byteLength: -1,
    })).toBe(false);
    expect(isPhysicPaintActionTransactionResult({
      schemaVersion: 1, state: 'prepared', ...request,
      token: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    })).toBe(true);
    expect(isPhysicPaintActionTransactionResult({
      schemaVersion: 1, state: 'prepared', ...request, unexpected: true,
    })).toBe(false);
    expect(isPhysicPaintActionTransactionResult({
      state: 'acknowledged', token: request.token, commandId: request.commandId,
      generation: request.generation, operationId: request.operationId,
      leaseToken: request.leaseToken, direction: 'sideways', cleaned: true,
    })).toBe(false);
  });
});

describe('isWebpBytes', () => {
  const webpLosslessBytes = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, // "RIFF"
    0x00, 0x00, 0x00, 0x00, // size (ignored by probe)
    0x57, 0x45, 0x42, 0x50, // "WEBP" (offset 8)
    0x56, 0x50, 0x38, 0x4c, // "VP8L" (offset 12, lossless)
    0x00, 0x00, 0x00, 0x00, // padding to satisfy length >= 16
  ]);

  it('accepts WebP RIFF/WEBP/VP8L lossless bytes', () => {
    expect(isWebpBytes(webpLosslessBytes)).toBe(true);
  });

  it('rejects a PNG signature', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
    expect(isWebpBytes(png)).toBe(false);
  });

  it('rejects a lossy WebP (VP8, not VP8L)', () => {
    const lossy = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00,
      0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20, // "VP8 " (lossy)
    ]);
    expect(isWebpBytes(lossy)).toBe(false);
  });

  it('rejects non-array values', () => {
    expect(isWebpBytes('data:image/webp;base64,AAAA')).toBe(false);
    expect(isWebpBytes(null)).toBe(false);
    expect(isWebpBytes(undefined)).toBe(false);
    expect(isWebpBytes(1234)).toBe(false);
  });

  it('rejects arrays shorter than the WebP header', () => {
    expect(isWebpBytes(new Uint8Array([0x52, 0x49, 0x46, 0x46]))).toBe(false);
    expect(isWebpBytes(new Uint8Array(0))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 52.5-01a Task 2 (Q2, D-03, T-52.5-07 FOCUS 2): the shared gallery `kind`
// discriminator. It selects listing/filter/copy-target ONLY — audio rides the
// same validated payload pairs as images, with no parallel import path.
// ---------------------------------------------------------------------------

describe('shared gallery kind discriminator (52.5-01a, Q2, D-03)', () => {
  it('validates a library request carrying kind "audio" while image payloads stay valid', () => {
    expect(isPhysicPaintImageLibraryRequest({ operationId: 'op-1', kind: 'audio' })).toBe(true);
    expect(isPhysicPaintImageLibraryRequest({ operationId: 'op-1' })).toBe(true);
    expect(isPhysicPaintImageLibraryRequest({ operationId: 'op-1', kind: 'music' })).toBe(false);
    expect(isPhysicPaintImageLibraryRequest({ operationId: 'op-1', kind: 'audio', bogus: 1 })).toBe(false);
  });

  it('validates a library result carrying audioAssets while image-only results stay valid', () => {
    const asset = { id: 'audio-1', name: 'sound.wav', sourcePath: '/Users/test/Music/sound.wav' };
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', audioAssets: [asset] }),
    ).toBe(true);
    expect(isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p' })).toBe(true);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', audioAssets: [{ id: 'audio-1' }] }),
    ).toBe(false);
  });

  it('validates an import request carrying kind "audio" while image imports stay valid', () => {
    expect(isPhysicPaintImageImportRequest({ operationId: 'op-1', paths: ['/tmp/sound.wav'], kind: 'audio' })).toBe(true);
    expect(isPhysicPaintImageImportRequest({ operationId: 'op-1', paths: ['/tmp/image.png'] })).toBe(true);
    expect(isPhysicPaintImageImportRequest({ operationId: 'op-1', paths: ['/tmp/sound.wav'], kind: 'video' })).toBe(false);
    expect(isPhysicPaintImageImportRequest({ operationId: 'op-1', paths: ['/tmp/sound.wav'], kind: 'audio', bogus: 1 })).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 65-05 Task 1 (D-03, D-12, D-15, T-65-21): decal library refs ride the gallery
// kind discriminator and both result guards under a total isMceLibraryImageRef
// guard. The decal is a library-style ref by absolute path (D-15).
// ---------------------------------------------------------------------------

const validDecalRef = {
  id: 'xflqebws',
  original_filename: 'xflqebws_4K_Diffuse.webp',
  source_path: '/tmp/decal-pack/xflqebws_4K_Diffuse.webp',
  thumbnail_path: '/tmp/decal-pack/xflqebws_4K_Diffuse_thumb.webp',
  width: 4096,
  height: 4096,
  format: 'webp',
};

describe('decal library ref guards (65-05, D-03, D-12, D-15, T-65-21)', () => {
  it('accepts a valid decal ref with exactly the seven wire keys', () => {
    expect(isMceLibraryImageRef(validDecalRef)).toBe(true);
  });

  it('rejects non-records, missing keys, extra keys and empty strings', () => {
    expect(isMceLibraryImageRef(null)).toBe(false);
    expect(isMceLibraryImageRef([])).toBe(false);
    expect(isMceLibraryImageRef('nope')).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, extra: 1 })).toBe(false);
    const { id: _id, ...missingId } = validDecalRef;
    expect(isMceLibraryImageRef(missingId)).toBe(false);
    const { original_filename: _original, ...missingOriginal } = validDecalRef;
    expect(isMceLibraryImageRef(missingOriginal)).toBe(false);
    const { source_path: _source, ...missingSource } = validDecalRef;
    expect(isMceLibraryImageRef(missingSource)).toBe(false);
    const { thumbnail_path: _thumbnail, ...missingThumbnail } = validDecalRef;
    expect(isMceLibraryImageRef(missingThumbnail)).toBe(false);
    const { format: _format, ...missingFormat } = validDecalRef;
    expect(isMceLibraryImageRef(missingFormat)).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, id: '' })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, original_filename: '' })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, source_path: '' })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, thumbnail_path: '' })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, format: '' })).toBe(false);
  });

  it('rejects zero, negative, fractional and string dimensions', () => {
    expect(isMceLibraryImageRef({ ...validDecalRef, width: 0 })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, height: 0 })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, width: -1 })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, height: -1 })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, width: 12.5 })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, height: 12.5 })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, width: '4096' })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, height: '4096' })).toBe(false);
    expect(isMceLibraryImageRef({ ...validDecalRef, width: undefined })).toBe(false);
  });

  it('library result guard accepts decalRefs valid or absent and rejects invalid entries or unknown keys', () => {
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalRefs: [validDecalRef] }),
    ).toBe(true);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p' }),
    ).toBe(true);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalRefs: [{ ...validDecalRef, width: 0 }] }),
    ).toBe(false);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalRefs: 'nope' }),
    ).toBe(false);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalRefs: [validDecalRef], bogus: 1 }),
    ).toBe(false);
  });

  it('library result guard accepts decalSets valid or absent and rejects malformed sets', () => {
    const validDecalSet = {
      id: 'decal-1',
      name: 'Ground',
      folder_path: '/decal/ground',
      maps: {
        diffuse: { path: '/decal/ground/diffuse.webp', color_space: 'sRGB' },
        specular: { path: '/decal/ground/specular.webp', color_space: 'sRGB' },
        gloss: { path: '/decal/ground/gloss.webp', color_space: 'Linear' },
        ao: { path: '/decal/ground/ao.webp', color_space: 'sRGB' },
        normal: { path: '/decal/ground/normal.webp', color_space: 'Linear' },
        height: { path: '/decal/ground/height.webp', color_space: 'Linear' },
      },
      thumbnail_path: '/decal/ground/thumb.webp',
      width: 1024,
      height: 1024,
    };
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalSets: [validDecalSet] }),
    ).toBe(true);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalSets: [] }),
    ).toBe(true);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalSets: [{ ...validDecalSet, height: 0 }] }),
    ).toBe(false);
    expect(
      isPhysicPaintImageLibraryResult({ operationId: 'op-1', ok: true, images: [], projectDir: '/p', decalSets: 'nope' }),
    ).toBe(false);
  });

  it('remove request guard accepts image/decal ids only and remove result guard is strict', () => {
    expect(isPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-1', kind: 'image', id: 'asset-1' })).toBe(true);
    expect(isPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-1', kind: 'decal', id: 'decal-1' })).toBe(true);
    expect(isPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-1', kind: 'audio', id: 'a-1' })).toBe(false);
    expect(isPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-1', kind: 'image', id: '' })).toBe(false);
    expect(isPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-1', kind: 'image' })).toBe(false);
    expect(isPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-1', kind: 'image', id: 'a', bogus: 1 })).toBe(false);

    expect(isPhysicPaintImageLibraryRemoveResult({ operationId: 'op-1', ok: true })).toBe(true);
    expect(isPhysicPaintImageLibraryRemoveResult({ operationId: 'op-1', ok: false, error: 'nope' })).toBe(true);
    expect(isPhysicPaintImageLibraryRemoveResult({ operationId: 'op-1', ok: 'yes' })).toBe(false);
    expect(isPhysicPaintImageLibraryRemoveResult({ operationId: 'op-1', ok: true, error: 3 })).toBe(false);
    expect(isPhysicPaintImageLibraryRemoveResult({ operationId: 'op-1', ok: true, bogus: 1 })).toBe(false);
  });

  it('import result guard accepts decalRefs valid or absent and rejects invalid entries or unknown keys', () => {
    expect(
      isPhysicPaintImageImportResult({ operationId: 'op-1', ok: true, images: [], errors: [], decalRefs: [validDecalRef] }),
    ).toBe(true);
    expect(
      isPhysicPaintImageImportResult({ operationId: 'op-1', ok: true, images: [], errors: [] }),
    ).toBe(true);
    expect(
      isPhysicPaintImageImportResult({ operationId: 'op-1', ok: true, images: [], errors: [], decalRefs: [{ ...validDecalRef, thumbnail_path: '' }] }),
    ).toBe(false);
    expect(
      isPhysicPaintImageImportResult({ operationId: 'op-1', ok: true, images: [], errors: [], decalRefs: null }),
    ).toBe(false);
    expect(
      isPhysicPaintImageImportResult({ operationId: 'op-1', ok: true, images: [], errors: [], decalRefs: [validDecalRef], bogus: 1 }),
    ).toBe(false);
  });

  it('accepts decal as the shared gallery kind on both requests', () => {
    expect(isPhysicPaintImageLibraryRequest({ operationId: 'op-1', kind: 'decal' })).toBe(true);
    expect(isPhysicPaintImageImportRequest({ operationId: 'op-1', paths: ['/tmp/xflqebws.json'], kind: 'decal' })).toBe(true);
    expect(isPhysicPaintImageLibraryRequest({ operationId: 'op-1', kind: 'decal', bogus: 1 })).toBe(false);
    expect(isPhysicPaintImageImportRequest({ operationId: 'op-1', paths: ['/tmp/xflqebws.json'], kind: 'decal', bogus: 1 })).toBe(false);
  });

  it('accepts an optional positive-integer batchId on a decal import request and rejects invalid values', () => {
    const base = { operationId: 'op-1', paths: ['/tmp/xflqebws.json'], kind: 'decal' };
    expect(isPhysicPaintImageImportRequest({ ...base, batchId: 7 })).toBe(true);
    expect(isPhysicPaintImageImportRequest({ ...base, batchId: undefined })).toBe(true);
    expect(isPhysicPaintImageImportRequest({ ...base, batchId: 0 })).toBe(false);
    expect(isPhysicPaintImageImportRequest({ ...base, batchId: -1 })).toBe(false);
    expect(isPhysicPaintImageImportRequest({ ...base, batchId: 1.5 })).toBe(false);
    expect(isPhysicPaintImageImportRequest({ ...base, batchId: '7' })).toBe(false);
    expect(isPhysicPaintImageImportRequest({ ...base, batchId: null })).toBe(false);
  });
});
