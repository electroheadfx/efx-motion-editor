import { testWebpBytes } from '../testUtils/testWebpBytes';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIP_MASK_BYTES } from '@efxlab/efx-watercolor';
import { fromTransportPayload, toTransportPayload } from './webpBytes';

vi.mock('./webpFrameCodec', () => ({
  decodeWebpFrame: vi.fn(),
  encodeWebpFrame: vi.fn(),
  encodeCanvasAsWebp: vi.fn(async () => {
    const seed = 'transparent-one-pixel';
    const bytes = new Uint8Array(32 + seed.length);
    bytes.set([0x52, 0x49, 0x46, 0x46], 0);
    bytes.set([0x57, 0x45, 0x42, 0x50], 8);
    bytes.set([0x56, 0x50, 0x38, 0x4c], 12);
    for (let index = 0; index < seed.length; index += 1) bytes[32 + index] = seed.charCodeAt(index) & 0xff;
    return bytes;
  }),
}));

const convertDecalPackMock = vi.hoisted(() => vi.fn());
const cancelDecalConversionMock = vi.hoisted(() => vi.fn());
const cancelDecalConversionInBatchMock = vi.hoisted(() => vi.fn());
const finishDecalConversionBatchMock = vi.hoisted(() => vi.fn());
const resolveDecalPackFolderMock = vi.hoisted(() => vi.fn());
vi.mock('./decalConversion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./decalConversion')>();
  return {
    ...actual,
    convertDecalPack: convertDecalPackMock,
    cancelDecalConversion: cancelDecalConversionMock,
    cancelDecalConversionInBatch: cancelDecalConversionInBatchMock,
    finishDecalConversionBatch: finishDecalConversionBatchMock,
    resolveDecalPackFolder: resolveDecalPackFolderMock,
  };
});
import { defaultTransform, type Layer } from '../types/layer';
import type { AudioTrack } from '../types/audio';
import { audioStore } from '../stores/audioStore';
import { layerStore } from '../stores/layerStore';
import {
  getFrameMediaVerdict,
  hasFrameMediaBytes,
  hasRotoAlphaCanvasFrame,
  physicPaintStore,
  physicPaintVersion,
  registerRotoAlphaCanvasFrame,
  rotoPhysicalRevision,
} from '../stores/physicPaintStore';
import { projectStore } from '../stores/projectStore';
import { sequenceStore } from '../stores/sequenceStore';
import type { EfxPaintDocument } from '../efx-paint/document/efxPaintDocument';
import {
  efxPaintVersion,
  registerDocument,
  reset as resetEfxPaintStore,
  serializeRuntimeIntoDocument,
} from '../stores/efxPaintStore';
import { timelineStore } from '../stores/timelineStore';
import type { PhysicPaintApplyPayload, PhysicPaintApplyResult, PhysicPaintLaunchContext, PhysicPaintRotoPhysicalEditIntent } from '../types/physicPaint';
import {
  PHYSIC_PAINT_MAX_APPLY_FRAMES,
  buildFrameBytesToken,
  isPhysicPaintApplyResult,
  isPhysicPaintBrushCatalogPayload,
  isPhysicPaintBrushCatalogRequest,
  isPhysicPaintBrushImportRequest,
  isPhysicPaintBrushImportResult,
  isPhysicPaintBrushResponseMutation,
  isPhysicPaintBrushResponseMutationRequest,
  isPhysicPaintBrushResponseMutationResult,
  isPhysicPaintBrushResponsesPayload,
  isPhysicPaintBrushResponsesRequest,
  isPhysicPaintBrushTextureMutationRequest,
  isPhysicPaintBrushTextureMutationResult,
  isPhysicPaintRotoPhysicalEditApplyPayload,
  isPhysicPaintRotoPhysicalEditIntent,
  isPhysicPaintSavedBrushResponse,
} from '../types/physicPaint';
import {
  PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
  buildPhysicPaintRotoPhysicalRevision,
  buildPhysicPaintRotoProjectEquality,
  requirePhysicPaintRotoInlineBytes,
  parsePhysicPaintRotoPhysicalDocument,
  parsePhysicPaintRotoLoopClips,
  reconcilePhysicPaintRotoGroupFrames,
  type PhysicPaintRotoPhysicalDocument,
  type PhysicPaintRotoLoopClip,
  type PhysicPaintRotoRealKeyRecord,
} from '../components/physic-paint/roto/physicsPaintRotoPhysicalModel';
import { normalizeLoopClipForPayload } from '../components/physic-paint/hooks/useRotoPhysicalEditCoordinator';
import { resolvePhysicPaintRotoPhysicalEdit } from '../components/physic-paint/roto/physicsPaintRotoPhysicalResolver';
import {
  proposePhysicPaintRotoActionGroupLifecycle,
  proposePhysicPaintRotoDeleteGroup,
  proposePhysicPaintRotoDeleteGroupFrame,
  proposePhysicPaintRotoDeleteRails,
  proposePhysicPaintRotoGroupFramePaint,
  proposePhysicPaintRotoRegenerateGroup,
} from '../components/physic-paint/roto/physicsPaintRotoGroupLifecycle';
import { proposeRails, type RotoRailSetCopyPayload } from '../components/physic-paint/roto/physicsPaintRotoRailSetCopy';
import { getCarriedRotoPhysical, hydrateRotoPhysicalLaunchContext } from '../components/physic-paint/roto/rotoLaunchHydration';
import { getPhysicsPaintRotoSourceCycleId } from '../components/physic-paint/roto/physicsPaintRotoSpacingSelection';
import { toPersistedRotoRecords } from '../components/physic-paint/roto/physicsPaintRotoMediaProjection';
import { encodeSourceBytesForDocumentSync,
  _setPhysicPaintDocumentSyncFramePorts,
  applyCommittedReferencedActionDeletion,
  applyPhysicPaintPayload,
  awaitPendingPhysicPaintFrameMediaInstalls,
  applyPhysicPaintRotoGroupFramePaint,
  createPhysicPaintLaunchContext,
  deactivatePhysicPaintLaunch,
  expandRotoPhysicalEditRecordRefs,
  getPhysicPaintRotoAuthority,
  handlePhysicPaintFrameSyncMessage,
  installPhysicPaintApplyListener,
  installPhysicPaintAudioContextPublisher,
  installPhysicPaintAudioOwnershipListener,
  installPhysicPaintEfxPaintDocumentListener,
  installPhysicPaintFrameSyncListener,
  installPhysicPaintImageImportListener,
  isPhysicPaintChildAudioClaimed,
  openPhysicPaintCanvas,
  preserveMirroredInlineBytes,
  registerPhysicPaintStudioLaunchAuthority,
  physicPaintLaunchActive,
  PHYSIC_PAINT_APPLY_EVENT,
  PHYSIC_PAINT_APPLY_RESULT_EVENT,
  PHYSIC_PAINT_AUDIO_CONTEXT_EVENT,
  PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT,
  PHYSIC_PAINT_AUDIO_PLAYBACK_STATE_EVENT,
  PHYSIC_PAINT_EFX_PAINT_DOCUMENT_EVENT,
  PHYSIC_PAINT_IMAGE_IMPORT_REQUEST_EVENT,
  PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT,
  PHYSIC_PAINT_LAUNCH_EVENT,
  publishPhysicPaintAudioPlaybackState,
  resetPhysicPaintDocumentSyncFrameState,
  createPhysicPaintImageImportStatePorts,
  applyPhysicPaintImageImportRequest,
  applyPhysicPaintImageLibraryRequest,
  applyPhysicPaintImageLibraryRemoveRequest,
  decalFolderMatchKey,
  decalSetOutputPaths,
  removeDecalSetFromStore,
  removeImageFromStore,
  requestImageImport,
} from './physicPaintBridge';
import { imageStore, _setImageMarkDirtyCallback } from '../stores/imageStore';
import type { MceDecalSet, MceLibraryImageRef } from '../types/project';
// 46-01: runtime state is per-track; tests exercise the document's ACTIVE track.
const TEST_TRACK_ID = 'track-1';

// 46-01: the launch IS the document — build a document whose ACTIVE track is
// the fixed TEST_TRACK_ID so production resolve paths read the same track
// the tests seed runtime state under.
function makeTrackDocument(layerId: string, trackId: string = TEST_TRACK_ID): EfxPaintDocument {
  return {
    version: 1,
    parentLayerId: layerId,
    documentRevision: 0,
    activeTrackId: trackId,
    tracks: [{
      id: trackId,
      name: 'Paint',
      order: 0,
      visible: true,
      solo: false,
      opacity: 1,
      blendMode: 'normal',
      revision: 0,
      frames: {},
      rotoPhysical: null,
      loopClips: [],
    }],
    background: {
      id: 'background-1',
      clips: [],
      fallback: { mode: 'transparent' },
      visible: true,
      revision: 0,
      transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
      transformLocked: true,
    },
    photoReference: null,
    audios: [],
    compositeRevision: 0,
  };
}

function registerTrackDocument(layerId: string): void {
  registerDocument(makeTrackDocument(layerId));
}

const originalWindow = globalThis.window;

const makeFrame = (frameIndex: number, appFrame: number) => ({
  frameIndex,
  appFrame,
  bytes: testWebpBytes(btoa(`frame-${frameIndex}`)),
  width: 1000,
  height: 650,
});

const makePhysicalRecord = (keyId: string, appFrame: number) => ({
  keyId,
  appFrame,
  kind: 'real-key' as const,
  payload: {
    frameIndex: 0,
    appFrame,
    bytes: testWebpBytes(btoa(`frame-${appFrame}`)),
    width: 1000,
    height: 650,
  },
});

const movePhysicalRecord = (
  record: ReturnType<typeof makePhysicalRecord>,
  appFrame: number,
) => ({
  ...record,
  appFrame,
  payload: { ...record.payload, appFrame },
});

const TRANSPARENT_ONE_PIXEL_WEBP = testWebpBytes('transparent-one-pixel');
const OPAQUE_ONE_PIXEL_WEBP = testWebpBytes('opaque-one-pixel');

function makeEmptySegmentRecord(
  keyId: string,
  appFrame: number,
  bytes = TRANSPARENT_ONE_PIXEL_WEBP,
) {
  return {
    keyId,
    appFrame,
    payload: {
      frameIndex: 0,
      appFrame,
      bytes,
      width: 1,
      height: 1,
    },
  };
}

function seedPhysicalDocument(
  layerId: string,
  records: ReturnType<typeof makePhysicalRecord>[],
  interpolation: { enabled: boolean; mode: 'duplicate' | 'blend' } = { enabled: false, mode: 'duplicate' },
  incomingInterpolationBreakKeyIds: readonly string[] = PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
): void {
  const result = physicPaintStore.replaceRotoPhysicalDocument(layerId, TEST_TRACK_ID, {
    capacity: 600,
    realKeyRecords: records,
    interpolation,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: records[0]?.appFrame ?? 0,
    revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, [], incomingInterpolationBreakKeyIds),
    incomingInterpolationBreakKeyIds,
  });
  if (!result.ok) throw new Error(result.error);
}

function acquirePhysicalLease(
  layerId: string,
  projectContextId: string = projectStore.projectContextId.peek(),
  trackId: string = TEST_TRACK_ID,
) {
  const token = physicPaintStore.acquireRotoPhysicalOperationLease(projectContextId, layerId, trackId);
  if (!token) throw new Error(`Expected physical-operation lease for ${layerId}.`);
  return token;
}

/** The carried v1.0 document's ACTIVE track rotoPhysical (D-03 launch authority). */
function carriedRotoPhysical(context: PhysicPaintLaunchContext): PhysicPaintRotoPhysicalDocument {
  const physical = getCarriedRotoPhysical(context);
  if (!physical) throw new Error('Expected carried physical Roto document.');
  return physical;
}

/** Apply-payload records: the model's realKeyRecords minus the kind member. */
function payloadRecords(physical: PhysicPaintRotoPhysicalDocument) {
  return physical.realKeyRecords.map(({ kind: _kind, ...record }) => record);
}

function installCanonicalBlankCanvas(): void {
  vi.stubGlobal('document', {
    createElement: (tagName: string) => {
      if (tagName.toLowerCase() !== 'canvas') throw new Error(`Unexpected element request: ${tagName}`);
      return {
        width: 0,
        height: 0,
        toDataURL: () => `data:image/webp;base64,${bytesToBase64(TRANSPARENT_ONE_PIXEL_WEBP)}`,
      } as unknown as HTMLCanvasElement;
    },
  });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary);
}



function applyCanvasPayload(overrides: Partial<PhysicPaintApplyPayload> = {}): PhysicPaintApplyPayload {
  return {
    kind: 'apply-canvas',
    trackId: TEST_TRACK_ID,
    operationId: `apply-still-${crypto.randomUUID()}`,
    layerId: 'phys-layer-1',
    startFrame: 8,
    renderedFrame: makeFrame(0, 8),
    ...overrides,
  } as PhysicPaintApplyPayload;
}



function setParentSequence(layers: Layer[], parentEndExclusive: number): void {
  sequenceStore.sequences.value = [{
    id: 'bridge-test-parent-sequence',
    kind: 'fx',
    extrapolation: 'hold',
    name: 'Bridge test parent authority',
    width: 1920,
    height: 1080,
    keyPhotos: [],
    layers,
    inFrame: 0,
    outFrame: parentEndExclusive,
  }];
}

function mockLayers(layers: Layer[], parentEndExclusive: number | null = 600): void {
  vi.spyOn(layerStore.layers, 'peek').mockReturnValue(layers);
  vi.spyOn(layerStore.overlayLayers, 'peek').mockReturnValue([]);
  if (parentEndExclusive === null) sequenceStore.sequences.value = [];
  else setParentSequence(layers, parentEndExclusive);
}

function physicLayer(overrides: Partial<Layer> = {}): Layer {
  return {
    id: 'phys-layer-1',
    name: 'Physic Paint',
    type: 'physic-paint',
    visible: true,
    opacity: 1,
    blendMode: 'normal',
    transform: defaultTransform(),
    source: { type: 'physic-paint', layerId: 'phys-layer-1' },
    ...overrides,
  };
}

function makeAudioTrack(overrides: Partial<AudioTrack> = {}): AudioTrack {
  return {
    id: 'audio-1',
    audioAssetId: 'asset-1',
    name: 'Kick',
    filePath: '/Volumes/media/audio/kick.wav',
    originalFilename: 'kick.wav',
    offsetFrame: 48,
    inFrame: 0,
    outFrame: 240,
    volume: 0.8,
    muted: false,
    fadeInFrames: 0,
    fadeOutFrames: 0,
    fadeInCurve: 'exponential',
    fadeOutCurve: 'exponential',
    sampleRate: 48000,
    duration: 10,
    channelCount: 2,
    order: 0,
    trackHeight: 44,
    slipOffset: 0,
    totalFramesInFile: 240,
    bpm: null,
    beatOffsetFrames: 0,
    beatMarkers: [],
    showBeatMarkers: false,
    ...overrides,
  };
}

describe('physicPaintBridge', async () => {
  beforeEach(() => {
    physicPaintStore.reset();
    resetEfxPaintStore();
    resetPhysicPaintDocumentSyncFrameState();
    _setPhysicPaintDocumentSyncFramePorts(null);
    registerTrackDocument('phys-layer-1');
    setParentSequence([physicLayer()], 600);
    Object.defineProperty(globalThis, 'window', {
      value: {
        open: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.doUnmock('@tauri-apps/api/core');
    vi.resetModules();
    projectStore.closeProject();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      writable: true,
      configurable: true,
    });
  });

  describe('expandRotoPhysicalEditRecordRefs', () => {
    it('expands unchanged content-token refs against the parent store and leaves full records intact', () => {
      const recordA = makePhysicalRecord('A', 1);
      const recordB = makePhysicalRecord('B', 3);
      seedPhysicalDocument('phys-layer-1', [recordA, recordB]);
      const tokenA = buildFrameBytesToken(recordA.payload.bytes);

      const result = expandRotoPhysicalEditRecordRefs({
        kind: 'replace-roto-physical-map',
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        records: [
          { keyId: 'A', appFrame: 1, refToken: tokenA },
          { keyId: 'B', appFrame: 4, payload: { frameIndex: 0, appFrame: 4, bytes: recordB.payload.bytes, width: 1000, height: 650 } },
        ],
      });

      expect('error' in result).toBe(false);
      const records = (result as { payload: { records: unknown[] } }).payload.records;
      expect(records).toHaveLength(2);
      expect(records[0]).toEqual({ keyId: 'A', appFrame: 1, payload: { ...recordA.payload, appFrame: 1 } });
      expect(records[1]).toEqual({ keyId: 'B', appFrame: 4, payload: { frameIndex: 0, appFrame: 4, bytes: recordB.payload.bytes, width: 1000, height: 650 } });
    });

    it('fails closed when a ref key is unknown to the parent document', () => {
      seedPhysicalDocument('phys-layer-1', [makePhysicalRecord('A', 1)]);

      const result = expandRotoPhysicalEditRecordRefs({
        kind: 'replace-roto-physical-map',
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        records: [{ keyId: 'MISSING', appFrame: 1, refToken: 'tok' }],
      });

      expect('error' in result).toBe(true);
      expect((result as { error: string }).error).toContain('unknown to the parent document');
    });

    it('fails closed when a ref token no longer matches the parent content', () => {
      seedPhysicalDocument('phys-layer-1', [makePhysicalRecord('A', 1)]);

      const result = expandRotoPhysicalEditRecordRefs({
        kind: 'replace-roto-physical-map',
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        records: [{ keyId: 'A', appFrame: 1, refToken: 'stale-token' }],
      });

      expect('error' in result).toBe(true);
      expect((result as { error: string }).error).toContain('no longer matches');
    });

    it('returns the payload unchanged when no record is a ref', () => {
      const payload = {
        kind: 'replace-roto-physical-map',
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        records: [{ keyId: 'A', appFrame: 1, payload: { frameIndex: 0, appFrame: 1, bytes: testWebpBytes('x'), width: 1, height: 1 } }],
      };
      expect(expandRotoPhysicalEditRecordRefs(payload)).toEqual({ payload });
    });

    it('returns the payload unchanged for a non-physical payload', () => {
      const payload = { kind: 'apply-canvas', layerId: 'phys-layer-1' };
      expect(expandRotoPhysicalEditRecordRefs(payload)).toEqual({ payload });
    });
  });

  /**
   * debug layer-2-ref-mismatch (2026-09-22): the docSync receiver installs the
   * child's REFERENCE-shaped projection over the parent runtime. Without the
   * preservation below, that install replaced byte-carrying records with
   * media-only ones, and the next physical edit's content-token refs (byte
   * tokens, compacted from the child's runtime records) could never match a
   * `media:<digest>` token — the first edit after a Studio launch on a layer
   * was refused with "no longer matches the parent document content".
   */
  describe('docSync inline-byte preservation (layer-2 ref mismatch, 2026-09-22)', () => {
    const digestOf = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
    const INTERPOLATION = { enabled: false, mode: 'duplicate' as const };

    const projectRecords = (
      records: ReturnType<typeof makePhysicalRecord>[],
      digests?: (keyId: string) => string,
    ): PhysicPaintRotoPhysicalDocument => {
      const projection = toPersistedRotoRecords(records, (keyId) => {
        const record = records.find((candidate) => candidate.keyId === keyId)!;
        return {
          relativePath: `frames/phys-layer-1/${keyId}.webp`,
          digest: digests ? digests(keyId) : digestOf(record.payload.bytes),
          width: 1000,
          height: 650,
        };
      });
      if (!projection.ok) throw new Error('projection failed');
      return parsePhysicPaintRotoPhysicalDocument({
        capacity: 600,
        realKeyRecords: projection.records,
        interpolation: INTERPOLATION,
        scriptMotion: { deformation: 0, position: 0 },
        background: null,
        selectedKeyId: null,
        cursorAppFrame: records[0]?.appFrame ?? 0,
        revision: buildPhysicPaintRotoPhysicalRevision(
          projection.records,
          INTERPOLATION,
          [],
          PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
          [],
        ),
        incomingInterpolationBreakKeyIds: [],
      });
    };

    it('a reference-shaped sync leaves content-token refs unexpandable (the live failure)', () => {
      const record = makePhysicalRecord('A', 1);
      seedPhysicalDocument('phys-layer-1', [record]);
      physicPaintStore.mirrorRotoPhysicalDocument('phys-layer-1', TEST_TRACK_ID, projectRecords([record]));

      const result = expandRotoPhysicalEditRecordRefs({
        kind: 'replace-roto-physical-map',
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        records: [{ keyId: 'A', appFrame: 1, refToken: buildFrameBytesToken(record.payload.bytes) }],
      });

      expect('error' in result).toBe(true);
      expect((result as { error: string }).error).toContain('no longer matches the parent document content');
    });

    it('preserves the runtime inline bytes for references whose pixels it already holds', async () => {
      const recordA = makePhysicalRecord('A', 1);
      const recordB = makePhysicalRecord('B', 3);
      seedPhysicalDocument('phys-layer-1', [recordA, recordB]);
      const projected = projectRecords([recordA, recordB]);

      const preserved = await preserveMirroredInlineBytes('phys-layer-1', TEST_TRACK_ID, projected);

      expect(preserved.realKeyRecords.map((entry) => entry.payload.bytes)).toEqual([
        recordA.payload.bytes,
        recordB.payload.bytes,
      ]);
      expect(preserved.realKeyRecords.every((entry) => entry.payload.media === undefined)).toBe(true);
      expect(() => parsePhysicPaintRotoPhysicalDocument(preserved)).not.toThrow();

      const installed = physicPaintStore.mirrorRotoPhysicalDocument('phys-layer-1', TEST_TRACK_ID, preserved);
      expect(installed.ok).toBe(true);
      const result = expandRotoPhysicalEditRecordRefs({
        kind: 'replace-roto-physical-map',
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        records: [{ keyId: 'A', appFrame: 1, refToken: buildFrameBytesToken(recordA.payload.bytes) }],
      });
      expect('error' in result).toBe(false);
    });

    it('leaves a reference alone when its digest does not match the runtime bytes', async () => {
      const record = makePhysicalRecord('A', 1);
      seedPhysicalDocument('phys-layer-1', [record]);
      const projected = projectRecords([record], () => 'f'.repeat(64));

      const preserved = await preserveMirroredInlineBytes('phys-layer-1', TEST_TRACK_ID, projected);

      expect(preserved).toBe(projected);
    });

    it('keeps the rail-motion term when preserving inline bytes (59 UAT)', async () => {
      const record = makePhysicalRecord('A', 1);
      seedPhysicalDocument('phys-layer-1', [record]);
      const projected = projectRecords([record]);
      const railMotions = [{
        railId: 'rail-1',
        anchorKeyId: 'A',
        channels: [{
          id: 'opacity' as const,
          wiggle: 0,
          wiggleGlobal: true,
          keys: [{ frame: 0, value: 0.5, easing: 'ease' as const, wiggle: 0 }],
        }],
      }];
      const motionProjected = parsePhysicPaintRotoPhysicalDocument({
        ...projected,
        railMotions,
        revision: buildPhysicPaintRotoPhysicalRevision(
          projected.realKeyRecords,
          INTERPOLATION,
          [],
          PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
          [],
          railMotions,
        ),
      });

      const preserved = await preserveMirroredInlineBytes('phys-layer-1', TEST_TRACK_ID, motionProjected);

      expect(preserved.railMotions).toEqual(railMotions);
      // The recomputed revision must include the motion term the mirrored
      // document still carries, or the install's canonical parse rejects it.
      expect(() => parsePhysicPaintRotoPhysicalDocument(preserved)).not.toThrow();
    });
  });

  it('creates launch context with layer, frame, operation, and canvas dimensions', async () => {
    const context = createPhysicPaintLaunchContext(physicLayer({ name: 'Water smoke' }), 12, { width: 1920, height: 1080 });

    expect(context).toMatchObject({
      layerId: 'phys-layer-1',
      layerName: 'Water smoke',
      startFrame: 12,
      width: 1920,
      height: 1080,
    });
    expect(context.operationId).toMatch(/^physic-paint-/);
  });

  it('creates launch context at engine-native dimensions when no canvas is provided', async () => {
    const context = createPhysicPaintLaunchContext(physicLayer({ name: 'Water smoke' }), 12);

    expect(context).toMatchObject({
      layerId: 'phys-layer-1',
      layerName: 'Water smoke',
      startFrame: 12,
    });
    expect(context.width).toBeUndefined();
    expect(context.height).toBeUndefined();
    expect(context.operationId).toMatch(/^physic-paint-/);
  });

  it('propagates the presentation workflow label without replacing the persisted layer name', async () => {
    const context = createPhysicPaintLaunchContext(
      physicLayer({ name: 'Water smoke' }),
      12,
      null,
      null,
      'PPaint #2',
    );

    expect(context.workflowLabel).toBe('PPaint #2');
    expect(context.layerName).toBe('Water smoke');
  });

  it('carries the authoritative layer end separately from physical capacity', async () => {
    const layer = physicLayer();
    sequenceStore.sequences.value = [];
    sequenceStore.add({
      id: 'parent-end-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Parent end authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 40,
    });

    const context = createPhysicPaintLaunchContext(layer, 10);

    expect(carriedRotoPhysical(context)).toMatchObject({
      capacity: 40,
    });
  });

  // 260920-ji7 (CLAMP verdict, D-08): the launch-context capacity resolution
  // (physicPaintBridge.ts createPhysicPaintLaunchContext) wrote back
  // min(liveParentEnd, its own stored value), so the first launch froze the
  // layer's addressable extent and every later sequence extension was refused
  // ('No remaining Physics Paint sequence capacity is available.'). The law:
  // the bound is authorized by the LIVE parent end, floored by existing
  // content so a shrink never invalidates stored keys, and capped only by
  // PHYSIC_PAINT_MAX_APPLY_FRAMES — never by its own previous value.
  describe('sequence-extension authority (260920-ji7)', () => {
    const authorityAt = (layerId: string, canonicalStart: number) => getPhysicPaintRotoAuthority({
      operationId: `ji7-authority-${canonicalStart}`,
      projectContextId: projectStore.projectContextId.peek(),
      layerId,
      canonicalStart,
      trackId: TEST_TRACK_ID,
    });

    it('raises the layer capacity when the parent span is extended', () => {
      const layer = physicLayer();
      mockLayers([layer], 40);

      const first = createPhysicPaintLaunchContext(layer, 10);
      expect(carriedRotoPhysical(first).capacity).toBe(40);
      expect(physicPaintStore.getRotoPhysicalCapacity(layer.id, TEST_TRACK_ID)).toBe(40);

      // The user extends the sequence: span end 40 -> 80 (post-o0n the
      // span-drag path carries no timeline ceiling).
      sequenceStore.updateFxSequenceRange('bridge-test-parent-sequence', 0, 80);
      const extended = createPhysicPaintLaunchContext(layer, 10);

      expect(carriedRotoPhysical(extended).capacity).toBe(80);
      expect(physicPaintStore.getRotoPhysicalCapacity(layer.id, TEST_TRACK_ID)).toBe(80);
    });

    it('caps the capacity only at the global maximum', () => {
      const layer = physicLayer();
      mockLayers([layer], 40);
      createPhysicPaintLaunchContext(layer, 10);

      sequenceStore.updateFxSequenceRange(
        'bridge-test-parent-sequence',
        0,
        PHYSIC_PAINT_MAX_APPLY_FRAMES + 200,
      );
      const beyond = createPhysicPaintLaunchContext(layer, 10);

      expect(carriedRotoPhysical(beyond).capacity).toBe(PHYSIC_PAINT_MAX_APPLY_FRAMES);
      expect(physicPaintStore.getRotoPhysicalCapacity(layer.id, TEST_TRACK_ID)).toBe(PHYSIC_PAINT_MAX_APPLY_FRAMES);
    });

    it('follows the extension in both directions without invalidating surviving keys', () => {
      const layer = physicLayer();
      mockLayers([layer], 60);
      const records = [makePhysicalRecord('shrink-a', 0), makePhysicalRecord('shrink-b', 50)];
      seedPhysicalDocument(layer.id, records);

      const atSixty = createPhysicPaintLaunchContext(layer, 10);
      expect(carriedRotoPhysical(atSixty).capacity).toBe(60);

      // The parent span shrinks below the last stored key: the live parent end
      // is honored, but never below what the stored records need — nothing is
      // dropped to make the bound fit and the launch never throws.
      sequenceStore.updateFxSequenceRange('bridge-test-parent-sequence', 0, 30);
      const shrunk = createPhysicPaintLaunchContext(layer, 10);

      expect(carriedRotoPhysical(shrunk).capacity).toBe(51);
      expect(physicPaintStore.getRotoPhysicalCapacity(layer.id, TEST_TRACK_ID)).toBe(51);
      expect(carriedRotoPhysical(shrunk).realKeyRecords.map((record) => record.appFrame)).toEqual([0, 50]);
    });

    it('stops refusing the authority read at the frame the extension added', () => {
      const layer = physicLayer();
      mockLayers([layer], 40);
      createPhysicPaintLaunchContext(layer, 10);

      const before = authorityAt(layer.id, 60);
      expect(before.ok).toBe(false);
      expect(before.error).toBe('No remaining Physics Paint sequence capacity is available.');

      sequenceStore.updateFxSequenceRange('bridge-test-parent-sequence', 0, 80);
      createPhysicPaintLaunchContext(layer, 10);

      expect(authorityAt(layer.id, 60)).toMatchObject({
        ok: true,
        canonicalStart: 60,
        layerEndExclusive: 80,
        capacity: 20,
        physicalCapacity: 80,
      });
    });
  });

  it('launches a nonzero-inFrame sequence at its layer-local origin', async () => {
    const layer = physicLayer();
    sequenceStore.sequences.value = [];
    sequenceStore.add({
      id: 'nonzero-launch-origin-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Nonzero launch origin authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 10,
      outFrame: 40,
    });

    const context = createPhysicPaintLaunchContext(layer, 10);

    expect(context).toMatchObject({ startFrame: 0 });
    expect(carriedRotoPhysical(context)).toMatchObject({
      capacity: 30,
      cursorAppFrame: 0,
    });
  });

  it('carries the parent LIVE runtime for non-active tracks — never the persisted document stale state (48-06 P1)', async () => {
    // The document's persisted rotoPhysical for the non-active track lags the
    // parent's live runtime by a whole previous session (an apply that never
    // reached a save). A child hydrated from the stale document fails every
    // parent revalidation on that track ("revision became stale"), freezing
    // it; the launch must carry the live runtime for EVERY track.
    const staleRecords = [0, 5].map((appFrame) => makePhysicalRecord(`stale-${appFrame}`, appFrame));
    const liveRecords = [0, 5, 7].map((appFrame) => makePhysicalRecord(`live-${appFrame}`, appFrame));
    const staleInterpolation = { enabled: false, mode: 'duplicate' as const };
    const liveInterpolation = { enabled: false, mode: 'duplicate' as const };
    const baseDocument = makeTrackDocument('phys-layer-1');
    registerDocument({
      ...baseDocument,
      tracks: [
        baseDocument.tracks[0],
        {
          ...baseDocument.tracks[0],
          id: 'track-2',
          name: 'Paint 1',
          order: 1,
          rotoPhysical: {
            capacity: 600,
            realKeyRecords: staleRecords,
            groupOverrideRecords: [],
            interpolation: staleInterpolation,
            scriptMotion: { deformation: 0, position: 0 },
            background: null,
            selectedKeyId: null,
            cursorAppFrame: 0,
            revision: buildPhysicPaintRotoPhysicalRevision(staleRecords, staleInterpolation, []),
            loopClips: [],
            incomingInterpolationBreakKeyIds: [],
          },
        },
      ],
    });
    const liveResult = physicPaintStore.replaceRotoPhysicalDocument('phys-layer-1', 'track-2', {
      capacity: 600,
      realKeyRecords: liveRecords,
      interpolation: liveInterpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(liveRecords, liveInterpolation, []),
      incomingInterpolationBreakKeyIds: [],
    });
    if (!liveResult.ok) throw new Error(liveResult.error);

    const context = createPhysicPaintLaunchContext(physicLayer(), 0);
    if (!context.document) throw new Error('Expected the launch context to carry the v1.0 document.');

    const carriedTrack2 = context.document.tracks.find((track) => track.id === 'track-2');
    expect(carriedTrack2?.rotoPhysical?.realKeyRecords.map((record) => record.appFrame)).toEqual([0, 5, 7]);
    expect(carriedTrack2?.rotoPhysical?.revision).toBe(
      buildPhysicPaintRotoPhysicalRevision(liveRecords, liveInterpolation, []),
    );
  });

  it('converts and clamps later global launch frames in layer-local coordinates', async () => {
    const layer = physicLayer();
    sequenceStore.sequences.value = [];
    sequenceStore.add({
      id: 'nonzero-later-launch-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Nonzero later launch authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 10,
      outFrame: 40,
    });

    const withinRange = createPhysicPaintLaunchContext(layer, 25);
    const afterRange = createPhysicPaintLaunchContext(layer, 45);

    expect(withinRange).toMatchObject({ startFrame: 15 });
    expect(carriedRotoPhysical(withinRange)).toMatchObject({ cursorAppFrame: 15, capacity: 30 });
    expect(afterRange).toMatchObject({ startFrame: 29 });
    expect(carriedRotoPhysical(afterRange)).toMatchObject({ cursorAppFrame: 29, capacity: 30 });
  });

  it('launches a non-first content Sequence from its track layout origin in layer-local coordinates', async () => {
    const layer = physicLayer();
    sequenceStore.sequences.value = [{
      id: 'content-before-physical-sequence',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Content before physical sequence',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'content-before-key', imageId: 'image-before', holdFrames: 100 }],
      layers: [],
    }, {
      id: 'content-physical-sequence',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Content physical authority',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'content-physical-key', imageId: 'image-physical', holdFrames: 30 }],
      layers: [layer],
    }];

    const atStart = createPhysicPaintLaunchContext(layer, 100);
    const later = createPhysicPaintLaunchContext(layer, 112);

    expect(atStart).toMatchObject({ startFrame: 0 });
    expect(carriedRotoPhysical(atStart)).toMatchObject({ cursorAppFrame: 0, capacity: 30 });
    expect(later).toMatchObject({ startFrame: 12 });
    expect(carriedRotoPhysical(later)).toMatchObject({ cursorAppFrame: 12, capacity: 30 });
  });

  it('authorizes a non-first content Sequence local end over a stale stored capacity', async () => {
    const layer = physicLayer();
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 20,
      realKeyRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision([], interpolation, []),
    });
    if (!seeded.ok) throw new Error(seeded.error);
    sequenceStore.sequences.value = [{
      id: 'content-before-capacity-sequence',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Content before capacity sequence',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'content-before-capacity-key', imageId: 'image-before', holdFrames: 100 }],
      layers: [],
    }, {
      id: 'content-capacity-sequence',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Content capacity authority',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'content-capacity-key', imageId: 'image-capacity', holdFrames: 30 }],
      layers: [layer],
    }];

    const context = createPhysicPaintLaunchContext(layer, 125);

    // 260920-ji7: the live content Sequence end (30) authorizes the bound. The
    // stored 20 is a previously written launch value, never its own ceiling —
    // read as 20 it froze the extent and refused every later extension.
    expect(context).toMatchObject({ startFrame: 25 });
    expect(carriedRotoPhysical(context)).toMatchObject({ capacity: 30, cursorAppFrame: 25 });
  });

  it('fails closed when content timing cannot validate its matching track layout', async () => {
    const layer = physicLayer();
    sequenceStore.sequences.value = [{
      id: 'invalid-content-range-sequence',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Invalid content range authority',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'invalid-content-key', imageId: 'invalid-image', holdFrames: 0 }],
      layers: [layer],
    }];

    expect(() => createPhysicPaintLaunchContext(layer, 0))
      .toThrow('Physics Paint layer has no authoritative parent timeline range.');
  });

  it('computes Play Script authority from an already-local canonical start', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.add({
      id: 'nonzero-play-script-authority-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Nonzero Play Script authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 10,
      outFrame: 40,
    });

    const authority = getPhysicPaintRotoAuthority({
      operationId: 'nonzero-play-script-authority',
      projectContextId: projectStore.projectContextId.peek(),
      layerId: layer.id,
      canonicalStart: 5,
      trackId: TEST_TRACK_ID,
    });

    // 43.4 defect 1: the authority remaining is the child document capacity,
    // never the stale main-editor display outFrame.
    expect(authority).toMatchObject({
      ok: true,
      canonicalStart: 5,
      layerEndExclusive: 600,
      capacity: 595,
      physicalCapacity: 600,
    });
  });

  it('fails closed when an FX layer has missing or invalid Sequence range authority', async () => {
    const layer = physicLayer();
    sequenceStore.sequences.value = [];

    expect(() => createPhysicPaintLaunchContext(layer, 10))
      .toThrow('Physics Paint layer has no authoritative parent timeline range.');

    sequenceStore.add({
      id: 'invalid-parent-range-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Invalid parent range authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 40,
      outFrame: 10,
    });

    expect(() => createPhysicPaintLaunchContext(layer, 10))
      .toThrow('Physics Paint layer has no authoritative parent timeline range.');
  });

  it('hydrates every cached Roto frame summary into launch context', async () => {
    seedPhysicalDocument('phys-layer-1', [makePhysicalRecord('key-8', 8), makePhysicalRecord('key-10', 10)], { enabled: true, mode: 'duplicate' });

    const context = createPhysicPaintLaunchContext(physicLayer({ name: 'Water smoke' }), 8, null, null);

    expect(context).toMatchObject({ startFrame: 8 });
    expect(carriedRotoPhysical(context)).toEqual(expect.objectContaining({
      cursorAppFrame: 8,
      selectedKeyId: 'key-8',
      interpolation: { enabled: true, mode: 'duplicate' },
    }));
    expect(carriedRotoPhysical(context).realKeyRecords).toEqual([
      expect.objectContaining({ keyId: 'key-8', appFrame: 8 }),
      expect.objectContaining({ keyId: 'key-10', appFrame: 10 }),
    ]);
    expect('editableState' in context).toBe(false);
  });

  it('retains the complete physical document through close sync and child reopen hydration', async () => {
    mockLayers([physicLayer()]);
    const records = [
      makeEmptySegmentRecord('key-0', 0, OPAQUE_ONE_PIXEL_WEBP),
      makeEmptySegmentRecord('key-16', 16, OPAQUE_ONE_PIXEL_WEBP),
      makeEmptySegmentRecord('key-32', 32),
    ].map((record) => ({ ...record, kind: 'real-key' as const }));
    const interpolation = { enabled: true, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'loop-1',
      placementStart: 40,
      sourceKeyIds: ['key-0', 'key-16'],
      repeat: 2,
      mode: 'progressive' as const,
      // 261029-vbp: the tint pair must survive bridge payload equality — a
      // dropped optional member is a whole-clip stableSerialize mismatch.
      colorize: true,
      colorizeMix: 40,
    }];
    const incomingInterpolationBreakKeyIds = ['key-32'];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument('phys-layer-1', TEST_TRACK_ID, {
      capacity: 64,
      realKeyRecords: records,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'key-32',
      cursorAppFrame: 32,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, loopClips, incomingInterpolationBreakKeyIds),
      loopClips,
      incomingInterpolationBreakKeyIds,
    });
    expect(seeded.ok).toBe(true);

    const closeSync = await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'close-sync-key-32',
      startFrame: 32,
      renderedFrame: { frameIndex: 0, appFrame: 32, bytes: TRANSPARENT_ONE_PIXEL_WEBP, width: 1, height: 1 },
      closeWindowAfterApply: true,
    }));
    expect(closeSync.ok).toBe(true);
    expect(physicPaintStore.getRotoPhysicalRenderSource('phys-layer-1', TEST_TRACK_ID, 31)).toBeNull();
    expect(physicPaintStore.getRotoPhysicalRenderSource('phys-layer-1', TEST_TRACK_ID, 1)).toEqual(expect.objectContaining({ kind: 'generated' }));
    const parentRasterBeforeReopen = physicPaintStore.getRotoPhysicalRenderSource('phys-layer-1', TEST_TRACK_ID, 1);
    expect(parentRasterBeforeReopen).toEqual(expect.objectContaining({ kind: 'generated', appFrame: 1 }));

    const launch = createPhysicPaintLaunchContext(physicLayer(), 32);
    for (const record of records) {
      registerRotoAlphaCanvasFrame(record.payload.bytes, { width: 1, height: 1 } as HTMLCanvasElement);
    }
    const reopened = await hydrateRotoPhysicalLaunchContext(launch, physicPaintStore);

    if (!reopened.ok) throw new Error(reopened.error);
    expect(reopened.ok).toBe(true);
    expect(reopened.document).toMatchObject({
      realKeyRecords: records,
      interpolation,
      selectedKeyId: 'key-32',
      cursorAppFrame: 32,
      loopClips,
      incomingInterpolationBreakKeyIds,
    });
    // The pair verifies and rehydrates intact.
    expect(reopened.document.loopClips[0]).toMatchObject({ loopId: 'loop-1', colorize: true, colorizeMix: 40 });
    expect(physicPaintStore.getRotoPhysicalRenderSource('phys-layer-1', TEST_TRACK_ID, 1)).toEqual(parentRasterBeforeReopen);
    expect(physicPaintStore.getRotoPhysicalRenderSource('phys-layer-1', TEST_TRACK_ID, 31)).toBeNull();
  });

  it('includes a defensive copy of persisted Roto paper metadata for standalone reopen', async () => {
    const metadata = { background: 'canvas2' as const, grainStrength: 0.65 };
    physicPaintStore.setRotoBackgroundMetadata('phys-layer-1', TEST_TRACK_ID, metadata);

    const context = createPhysicPaintLaunchContext(physicLayer({ name: 'Water smoke' }), 8, null, null);

    // 260923-bcm: the launch-context carry normalizes the optional scale to 1;
    // quick 261222-tgt: the optional paper emboss normalizes to 0.3.
    expect(carriedRotoPhysical(context).background).toEqual({ ...metadata, grainScale: 1, paperEmboss: 0.3 });
    expect(carriedRotoPhysical(context).background).not.toBe(metadata);
  });

  it('does not attach stale layer-level editable state when reopening cached-only Roto frames', async () => {
    physicPaintStore.applyCanvas(applyCanvasPayload({ startFrame: 1, renderedFrame: makeFrame(0, 1) }));
    physicPaintStore.applyCanvas(applyCanvasPayload({ operationId: 'apply-still-2', startFrame: 4, renderedFrame: makeFrame(0, 4) }));

    const context = createPhysicPaintLaunchContext(physicLayer({ name: 'Water smoke' }), 1, null, null);

    expect(context).toMatchObject({ startFrame: 1 });
    expect(carriedRotoPhysical(context).realKeyRecords).toEqual([]);
    expect('editableState' in context).toBe(false);
  });

  it('36.12 D-16 rejects generated-only Roto launch targets as render-only instead of redirecting to editable state', async () => {
    seedPhysicalDocument('phys-layer-1', [makePhysicalRecord('key-12', 12), makePhysicalRecord('key-14', 14)], { enabled: true, mode: 'duplicate' });

    const context = createPhysicPaintLaunchContext(physicLayer({ name: 'Water smoke' }), 13, null, null);

    expect(context).toMatchObject({ startFrame: 13 });
    expect('editableState' in context).toBe(false);
    expect(carriedRotoPhysical(context)).toEqual(expect.objectContaining({
      cursorAppFrame: 13,
      selectedKeyId: null,
      interpolation: { enabled: true, mode: 'duplicate' },
    }));
    expect(carriedRotoPhysical(context).realKeyRecords.map((record) => record.appFrame)).toEqual([12, 14]);
  });












  it('rejects non physics paint layers before opening a window', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const result = await openPhysicPaintCanvas({ layer: physicLayer({ type: 'paint', source: { type: 'paint', layerId: 'paint-1' } }), frame: 0 });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('physic-paint');
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });


  it('uses browser fallback with encoded launch context when Tauri APIs are unavailable', async () => {
    const focus = vi.fn();
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus } as unknown as Window);

    const result = await openPhysicPaintCanvas({
      layer: physicLayer({ name: 'Water smoke' }),
      frame: 4,
      canvas: { width: 1280, height: 720 },
      workflowLabel: ' PPaint #3 ',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.layerId).toBe('phys-layer-1');
      expect(result.data.layerName).toBe('Water smoke');
      expect(result.data.workflowLabel).toBe('PPaint #3');
      expect(result.data.startFrame).toBe(4);
    }
    expect(open).toHaveBeenCalledTimes(1);
    const url = String(open.mock.calls[0][0]);
    expect(url).toContain('/physics-paint');
    expect(url).toContain('context=');
    const parsed = new URL(url, 'http://localhost:1420');
    const context = JSON.parse(decodeURIComponent(parsed.searchParams.get('context') ?? ''));
    expect(context).toMatchObject({ layerName: 'Water smoke', workflowLabel: 'PPaint #3' });
    expect(focus).toHaveBeenCalled();
    open.mockRestore();
  });



  it('rejects invalid launch contexts before opening a window', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);

    const result = await openPhysicPaintCanvas({
      layer: physicLayer({ source: { type: 'physic-paint', layerId: '' } }),
      frame: 4,
    });

    expect(result).toEqual({ ok: false, error: 'Could not open physics paint canvas: Error: No EFX Paint document for layer "".' });
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it('exports the launch event name for the Tauri path', async () => {
    expect(PHYSIC_PAINT_LAUNCH_EVENT).toBe('physic-paint:launch');
  });

  it('exports the audio context event name for the push channel (D-01/D-02)', async () => {
    expect(PHYSIC_PAINT_AUDIO_CONTEXT_EVENT).toBe('physic-paint:audio-context');
  });

  it('exports the audio playback-state and ownership event names (41-04, D-05)', async () => {
    expect(PHYSIC_PAINT_AUDIO_PLAYBACK_STATE_EVENT).toBe('physic-paint:audio-playback-state');
    expect(PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT).toBe('physic-paint:audio-ownership');
  });

  it('publishes the main playback state with the project-context publish shape (D-05)', async () => {
    await publishPhysicPaintAudioPlaybackState(true);
    const dispatch = window.dispatchEvent as ReturnType<typeof vi.fn>;
    const events = dispatch.mock.calls
      .map(([event]) => event)
      .filter((event): event is CustomEvent => event instanceof CustomEvent && event.type === PHYSIC_PAINT_AUDIO_PLAYBACK_STATE_EVENT);
    expect(events.length).toBe(1);
    expect(events[0].detail).toEqual({ playing: true });
  });

  it('records child ownership claim/release in the main-side gate signal (D-05 symmetric guard)', async () => {
    const unlisten = await installPhysicPaintAudioOwnershipListener();
    try {
      const addListener = window.addEventListener as ReturnType<typeof vi.fn>;
      const custom = addListener.mock.calls.find(([name]) => name === PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT)?.[1] as (event: Event) => void;
      const message = addListener.mock.calls.find(([name]) => name === 'message')?.[1] as (event: MessageEvent) => void;
      expect(typeof custom).toBe('function');
      expect(typeof message).toBe('function');
      expect(isPhysicPaintChildAudioClaimed()).toBe(false);
      custom(new CustomEvent(PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT, { detail: { claim: true } }));
      expect(isPhysicPaintChildAudioClaimed()).toBe(true);
      // Origin-checked postMessage path: a foreign origin is ignored.
      message({ origin: 'https://foreign.example', data: { type: PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT, payload: { claim: false } } } as MessageEvent);
      expect(isPhysicPaintChildAudioClaimed()).toBe(true);
      message({ origin: 'http://localhost:1420', data: { type: PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT, payload: { claim: false } } } as MessageEvent);
      expect(isPhysicPaintChildAudioClaimed()).toBe(false);
      // Invalid payloads are ignored (state unchanged).
      custom(new CustomEvent(PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT, { detail: { claim: 'yes' } }));
      expect(isPhysicPaintChildAudioClaimed()).toBe(false);
    } finally {
      unlisten();
    }
  });

  it('registers the child-carried background source bytes on document sync so a child-added clip renders in the main composite (49-06 UAT round 11)', async () => {
    const unlisten = await installPhysicPaintEfxPaintDocumentListener();
    try {
      const addListener = window.addEventListener as ReturnType<typeof vi.fn>;
      const custom = addListener.mock.calls.find(([name]) => name === PHYSIC_PAINT_EFX_PAINT_DOCUMENT_EVENT)?.[1] as (event: Event) => void;
      expect(typeof custom).toBe('function');
      // Before the sync the main realm knows neither the child-added clip's
      // source ref nor its bytes.
      expect(physicPaintStore.getBackgroundSourceImageBytes('ref-shot-imported')).toBeNull();
      expect(physicPaintStore.getBackgroundFrameVerdict('phys-layer-1', 0)).toBe('gap');
      const importedBytes = testWebpBytes('aW1wb3J0ZWQtc2hvdA==');
      const encoded = encodeSourceBytesForDocumentSync(importedBytes);
      custom(new CustomEvent(PHYSIC_PAINT_EFX_PAINT_DOCUMENT_EVENT, {
        detail: {
          document: {
            ...makeTrackDocument('phys-layer-1'),
            documentRevision: 1,
            background: {
              ...makeTrackDocument('phys-layer-1').background,
              revision: 1,
              clips: [{
                id: 'bg-clip-1',
                startFrame: 0,
                sourceFrameRefs: ['ref-shot-imported'],
                repeat: { mode: 'finite', count: 1 },
                sourceKind: 'imported-background',
                revision: 1,
              }],
            },
          },
          backgroundSources: { 'ref-shot-imported': encoded },
        },
      }));
      // The carried bytes reach the main registry AND the newly covered frame
      // resolves 'content' — the main-app flattened composite renders the
      // child-session import instead of 'missing' (the "no Bg render" symptom).
      expect(physicPaintStore.getBackgroundSourceImageBytes('ref-shot-imported')).toEqual(importedBytes);
      expect(physicPaintStore.getBackgroundFrameVerdict('phys-layer-1', 0)).toBe('content');
    } finally {
      unlisten();
    }
  });

  /**
   * 52.2-10 (D-12, T-52.2-33/34/35): the MAIN window is the receiver of the
   * Studio's document sync. With the document crossing REFERENCE-SHAPED, the
   * receiver owns exactly two jobs: decide from its own digest store which
   * rasters it lacks (no decode, no file read to answer), and pull only those.
   * A digest is the identity — a receiver that keys by keyId re-pulls on every
   * paste and mis-applies a re-delivered retry.
   */
  describe('52.2-10 receiver applies references by digest (D-12)', () => {
    const RECEIVER_LAYER = 'phys-layer-1';
    const frameDigest = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

    type ReceiverPortSpies = {
      has: ReturnType<typeof vi.fn>;
      install: ReturnType<typeof vi.fn>;
      request: ReturnType<typeof vi.fn>;
    };

    /** Inject the receiver's digest store as spy ports; `held` answers "do I have it?". */
    const injectReceiverPorts = (held: (digest: string) => boolean): ReceiverPortSpies => {
      const ports = {
        has: vi.fn((digest: string) => held(digest)),
        install: vi.fn(async (_digest: string, _bytes: Uint8Array) => ({ ok: true as const })),
        request: vi.fn((_digests: readonly string[]) => undefined),
      };
      _setPhysicPaintDocumentSyncFramePorts(ports);
      return ports;
    };

    /** A reference-shaped document (no inline raster in either collection). */
    const referenceDocument = (digests: readonly string[]): EfxPaintDocument => {
      const base = makeTrackDocument(RECEIVER_LAYER);
      const interpolation = { enabled: false, mode: 'duplicate' as const };
      const realKeyRecords = digests.map((digest, index) => ({
        kind: 'real-key' as const,
        keyId: `key-${index}`,
        appFrame: index,
        payload: {
          frameIndex: 0,
          appFrame: index,
          media: { relativePath: `frames/${RECEIVER_LAYER}/key-${index}.webp`, digest, width: 8, height: 6 },
        },
      }));
      const rotoPhysical = parsePhysicPaintRotoPhysicalDocument({
        capacity: 600,
        realKeyRecords,
        groupOverrideRecords: [],
        interpolation,
        scriptMotion: { deformation: 0, position: 0 },
        background: null,
        selectedKeyId: null,
        cursorAppFrame: 0,
        revision: buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, [], [], []),
        loopClips: [],
        incomingInterpolationBreakKeyIds: [],
      });
      return { ...base, documentRevision: 1, tracks: [{ ...base.tracks[0], rotoPhysical }] };
    };

    /** Install the receiver listener and hand back its document-sync entry point. */
    const openReceiver = async () => {
      const unlisten = await installPhysicPaintEfxPaintDocumentListener();
      const custom = (window.addEventListener as ReturnType<typeof vi.fn>).mock.calls
        .find(([name]) => name === PHYSIC_PAINT_EFX_PAINT_DOCUMENT_EVENT)?.[1] as (event: Event) => void;
      const deliver = (document: EfxPaintDocument, changedBytes?: Record<string, string>): void => {
        custom(new CustomEvent(PHYSIC_PAINT_EFX_PAINT_DOCUMENT_EVENT, {
          detail: changedBytes === undefined ? { document } : { document, changedBytes },
        }));
      };
      return { deliver, unlisten };
    };

    it('applying a sync whose references are all known performs zero decode and zero byte requests', async () => {
      const bytes = testWebpBytes('receiver-already-holds');
      const digest = frameDigest(bytes);
      const ports = injectReceiverPorts(() => true);

      const { deliver, unlisten } = await openReceiver();
      try {
        deliver(referenceDocument([digest]));
        await awaitPendingPhysicPaintFrameMediaInstalls();

        expect(ports.request).not.toHaveBeenCalled();
        expect(ports.install).not.toHaveBeenCalled();
      } finally {
        unlisten();
      }
    });

    it('applying a sync with one unknown digest requests exactly that digest and installs the frames once they arrive', async () => {
      const knownBytes = testWebpBytes('receiver-holds-this-one');
      const knownDigest = frameDigest(knownBytes);
      const bytes = testWebpBytes('receiver-lacks-this-one');
      const digest = frameDigest(bytes);
      const ports = injectReceiverPorts((candidate) => candidate === knownDigest);

      const { deliver, unlisten } = await openReceiver();
      try {
        deliver(referenceDocument([knownDigest, digest]));
        await awaitPendingPhysicPaintFrameMediaInstalls();

        // Exactly the missing digest is asked for — never the whole document.
        expect(ports.request).toHaveBeenCalledTimes(1);
        expect(ports.request).toHaveBeenCalledWith([digest]);
        expect(ports.install).not.toHaveBeenCalled();

        // The response carries the pixels on the digest-keyed channel.
        deliver(referenceDocument([knownDigest, digest]), { [digest]: bytesToBase64(bytes) });
        await awaitPendingPhysicPaintFrameMediaInstalls();

        expect(ports.install).toHaveBeenCalledTimes(1);
        const [installedDigest, installedBytes] = ports.install.mock.calls[0] as [string, Uint8Array];
        expect(installedDigest).toBe(digest);
        expect(Array.from(installedBytes)).toEqual(Array.from(bytes));
      } finally {
        unlisten();
      }
    });

    it('a re-delivered sync is idempotent: exactly one byte request in total across both deliveries', async () => {
      const bytes = testWebpBytes('receiver-retry');
      const digest = frameDigest(bytes);
      const ports = injectReceiverPorts(() => false);

      const { deliver, unlisten } = await openReceiver();
      try {
        deliver(referenceDocument([digest]));
        await awaitPendingPhysicPaintFrameMediaInstalls();
        deliver(referenceDocument([digest]));
        await awaitPendingPhysicPaintFrameMediaInstalls();

        // A retry storm cannot re-pull the document: content already asked for
        // (or already held) is never re-requested (T-52.2-35).
        expect(ports.request).toHaveBeenCalledTimes(1);
        expect(ports.request).toHaveBeenCalledWith([digest]);
      } finally {
        unlisten();
      }
    });

    it('refuses an entry whose bytes do not hash to the digest that carried them — recorded, never applied', async () => {
      const claimedBytes = testWebpBytes('claimed-content');
      const digest = frameDigest(claimedBytes);
      const tampered = testWebpBytes('tampered-content');

      const { deliver, unlisten } = await openReceiver();
      try {
        deliver(referenceDocument([digest]), { [digest]: bytesToBase64(tampered) });
        await awaitPendingPhysicPaintFrameMediaInstalls();

        // The digest is the identity AND the verification: a mislabelled entry
        // cannot displace correct content, and the refusal is observable.
        expect(hasFrameMediaBytes(digest)).toBe(false);
        expect(getFrameMediaVerdict(digest)).toBe('digest-mismatch');
      } finally {
        unlisten();
      }
    });

    it('REAL STORE: a verified arrival is installed under its digest and answers the known-digest query', async () => {
      const bytes = testWebpBytes('verified-arrival');
      const digest = frameDigest(bytes);

      const { deliver, unlisten } = await openReceiver();
      try {
        deliver(referenceDocument([digest]), { [digest]: bytesToBase64(bytes) });
        await awaitPendingPhysicPaintFrameMediaInstalls();

        expect(hasFrameMediaBytes(digest)).toBe(true);
        expect(getFrameMediaVerdict(digest)).toBeNull();
      } finally {
        unlisten();
      }
    });

    it('installs the raster of an applied canvas under its content digest, so a later sync answers "already held"', async () => {
      const layer = physicLayer();
      mockLayers([layer]);
      seedPhysicalDocument(layer.id, [makePhysicalRecord('key-1', 0)]);
      const bytes = testWebpBytes('applied-canvas-frame');

      const result = await applyPhysicPaintPayload(applyCanvasPayload({
        layerId: layer.id,
        startFrame: 0,
        renderedFrame: { frameIndex: 0, appFrame: 0, bytes, width: 8, height: 6 },
      }));
      expect(result.ok).toBe(true);
      await awaitPendingPhysicPaintFrameMediaInstalls();

      expect(hasFrameMediaBytes(frameDigest(bytes))).toBe(true);
    });
  });

  it('a fresh child launch clears any stale audio claim left by a previous window (D-05 lifecycle)', async () => {
    const unlisten = await installPhysicPaintAudioOwnershipListener();
    try {
      const addListener = window.addEventListener as ReturnType<typeof vi.fn>;
      const custom = addListener.mock.calls.find(([name]) => name === PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT)?.[1] as (event: Event) => void;
      custom(new CustomEvent(PHYSIC_PAINT_AUDIO_OWNERSHIP_EVENT, { detail: { claim: true } }));
      expect(isPhysicPaintChildAudioClaimed()).toBe(true);
      const open = vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
      const result = await openPhysicPaintCanvas({ layer: physicLayer(), frame: 4 });
      expect(result.ok).toBe(true);
      expect(isPhysicPaintChildAudioClaimed()).toBe(false);
      open.mockRestore();
    } finally {
      unlisten();
    }
  });

  it('(1) publishes a revisioned audio context push on every tracks change with strictly increasing revisions (D-02)', async () => {
    const dispose = installPhysicPaintAudioContextPublisher();
    try {
      const dispatch = window.dispatchEvent as ReturnType<typeof vi.fn>;
      const audioPublishes = () => dispatch.mock.calls
        .map(([event]) => event)
        .filter((event): event is CustomEvent => event instanceof CustomEvent && event.type === PHYSIC_PAINT_AUDIO_CONTEXT_EVENT);
      // The effect publishes once on install with the current (empty) state —
      // the revision counter absorbs frequency; no debounce may skip state.
      expect(audioPublishes().length).toBe(1);
      audioStore.tracks.value = [makeAudioTrack()];
      audioStore.tracks.value = [makeAudioTrack(), makeAudioTrack({ id: 'audio-2', order: 1 })];
      const publishes = audioPublishes();
      expect(publishes.length).toBe(3);
      const revisions = publishes.map((event) => (event.detail as { revision: number }).revision);
      expect(revisions[1]).toBeGreaterThan(revisions[0]);
      expect(revisions[2]).toBeGreaterThan(revisions[1]);
      // The latest publish carries the full rebuilt section (D-02).
      expect((publishes[2].detail as { tracks: unknown[] }).tracks.length).toBe(2);
    } finally {
      dispose();
      audioStore.tracks.value = [];
    }
  });

  it('does not fall back to browser open when native Tauri window command fails', async () => {
    Object.defineProperty(globalThis, 'window', {
      value: {
        ...window,
        open: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
    vi.doMock('@tauri-apps/api/core', () => ({
      isTauri: () => true,
      invoke: vi.fn().mockRejectedValue(new Error('permission denied')),
    }));
    vi.doMock('@tauri-apps/api/window', () => ({
      Window: {
        getByLabel: vi.fn(async (label: string) =>
          label === 'main'
            ? {
                outerPosition: async () => ({ x: 10, y: 20 }),
                innerSize: async () => ({ width: 1440, height: 900 }),
              }
            : null,
        ),
      },
    }));
    const { openPhysicPaintCanvas: openCanvas } = await import('./physicPaintBridge');
    const { registerDocument: registerFreshDocument } = await import('../stores/efxPaintStore');
    registerFreshDocument(makeTrackDocument('phys-layer-1'));
    const { sequenceStore: nativeSequenceStore } = await import('../stores/sequenceStore');
    nativeSequenceStore.sequences.value = sequenceStore.sequences.peek();

    const result = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('permission denied');
    expect(window.open).not.toHaveBeenCalled();
  });

  it('opens Tauri physics paint through the native command', async () => {
    const invoke = vi.fn().mockResolvedValue({
      label: 'efx-physic-paint',
      visibleBefore: false,
      minimizedBefore: false,
      visible: true,
      minimized: false,
      displaySleepAsserted: true,
    });
    Object.defineProperty(globalThis, 'window', {
      value: {
        ...window,
        open: vi.fn(),
        location: { origin: 'http://localhost:5173' },
      },
      writable: true,
      configurable: true,
    });
    vi.doMock('@tauri-apps/api/core', () => ({ isTauri: () => true, invoke }));
    vi.doMock('@tauri-apps/api/window', () => ({
      Window: {
        getByLabel: vi.fn(async (label: string) =>
          label === 'main'
            ? {
                outerPosition: async () => ({ x: 42, y: 24 }),
                innerSize: async () => ({ width: 1440, height: 900 }),
              }
            : null,
        ),
      },
    }));
    const { openPhysicPaintCanvas: openCanvas } = await import('./physicPaintBridge');
    const { registerDocument: registerFreshDocument } = await import('../stores/efxPaintStore');
    registerFreshDocument(makeTrackDocument('phys-layer-1'));
    const { sequenceStore: nativeSequenceStore } = await import('../stores/sequenceStore');
    nativeSequenceStore.sequences.value = sequenceStore.sequences.peek();

    const result = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(result.ok).toBe(true);
    expect(invoke).toHaveBeenCalledWith('open_physics_paint_window', {
      context: expect.objectContaining({ layerId: 'phys-layer-1', startFrame: 4 }),
      bounds: { x: 42, y: 24, width: 1440, height: 900 },
    });
    expect(window.open).not.toHaveBeenCalled();
  });

  it('reports native launch failure when the Tauri window remains hidden', async () => {
    const invoke = vi.fn().mockResolvedValue({
      label: 'efx-physic-paint',
      visibleBefore: false,
      minimizedBefore: false,
      visible: false,
      minimized: false,
      displaySleepAsserted: false,
    });
    Object.defineProperty(globalThis, 'window', {
      value: {
        ...window,
        open: vi.fn(),
        location: { origin: 'http://localhost:5173' },
      },
      writable: true,
      configurable: true,
    });
    vi.doMock('@tauri-apps/api/core', () => ({ isTauri: () => true, invoke }));
    vi.doMock('@tauri-apps/api/window', () => ({
      Window: {
        getByLabel: vi.fn(async (label: string) =>
          label === 'main'
            ? {
                outerPosition: async () => ({ x: 7, y: 9 }),
                innerSize: async () => ({ width: 1440, height: 900 }),
              }
            : null,
        ),
      },
    }));
    const { openPhysicPaintCanvas: openCanvas } = await import('./physicPaintBridge');
    const { registerDocument: registerFreshDocument } = await import('../stores/efxPaintStore');
    registerFreshDocument(makeTrackDocument('phys-layer-1'));
    const { sequenceStore: nativeSequenceStore } = await import('../stores/sequenceStore');
    nativeSequenceStore.sequences.value = sequenceStore.sequences.peek();

    const result = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('did not become visible');
    expect(window.open).not.toHaveBeenCalled();
  });

  it('rejects an unrelated valid Insert Slot document before parent mutation', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const currentRecords = [
      makePhysicalRecord('A', 1),
      makePhysicalRecord('B', 3),
      makePhysicalRecord('C', 5),
      makePhysicalRecord('D', 10),
    ];
    seedPhysicalDocument(layer.id, currentRecords, { enabled: true, mode: 'duplicate' }, ['C']);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 3 });

    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const beforeRevisionSignal = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');
    const canonicalRecords = [
      movePhysicalRecord(currentRecords[0], 1),
      movePhysicalRecord(currentRecords[1], 4),
      movePhysicalRecord(currentRecords[2], 6),
      movePhysicalRecord(currentRecords[3], 11),
    ].map(({ kind: _kind, ...record }) => record);

    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'reject-unrelated-insert-slot-document',
      operationKind: 'insert-slot',
      intent: { kind: 'insert-slot', destinationAppFrame: 3 },
      layerId: layer.id,
      startFrame: 3,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: canonicalRecords,
      interpolationEnabled: true,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['C'],
      selectedKeyId: 'A',
      selectedAppFrame: 1,
    });

    expect(result.ok).toBe(false);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeDocument);
    expect(rotoPhysicalRevision.peek()).toBe(beforeRevisionSignal);
    expect(replace).not.toHaveBeenCalled();
  });

  it('rejects changed ordinary intent before cached success lookup', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const currentRecords = [
      makePhysicalRecord('A', 1),
      makePhysicalRecord('B', 3),
      makePhysicalRecord('C', 5),
      makePhysicalRecord('D', 10),
    ];
    seedPhysicalDocument(layer.id, currentRecords);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 3 });

    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const leaseToken = physicPaintStore.acquireRotoPhysicalOperationLease(projectStore.projectContextId.peek(), layer.id, TEST_TRACK_ID);
    if (!leaseToken) throw new Error('Expected ordinary physical-edit lease.');
    const records = [
      movePhysicalRecord(currentRecords[0], 1),
      movePhysicalRecord(currentRecords[1], 4),
      movePhysicalRecord(currentRecords[2], 6),
      movePhysicalRecord(currentRecords[3], 11),
    ].map(({ kind: _kind, ...record }) => record);
    const payload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationId: 'intent-aware-insert-slot-dedupe',
      operationKind: 'insert-slot' as const,
      leaseToken,
      intent: { kind: 'insert-slot' as const, destinationAppFrame: 3 },
      layerId: layer.id,
      startFrame: 3,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records,
      interpolationEnabled: false,
      interpolationMode: 'duplicate' as const,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      // Mj2-UAT: Insert clears the selection (the cursor stays on the gap).
      selectedKeyId: null,
      selectedAppFrame: null,
      cursorAppFrame: 3,
    };
    const first = await applyPhysicPaintPayload(payload);
    expect(first.ok).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const acceptedRevisionSignal = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    const changedIntent = await applyPhysicPaintPayload({
      ...payload,
      intent: { kind: 'insert-slot', destinationAppFrame: 4 },
    });

    expect(changedIntent).toMatchObject({
      ok: false,
      operationId: payload.operationId,
      error: 'Operation ID was already used for a different payload.',
    });
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(acceptedDocument);
    expect(rotoPhysicalRevision.peek()).toBe(acceptedRevisionSignal);
    expect(replace).not.toHaveBeenCalled();
  });

  it('rejects missing, stale, cross-layer, and replayed generic lease tokens without publication', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const records = [makePhysicalRecord('A', 1), makePhysicalRecord('B', 3)];
    seedPhysicalDocument(layer.id, records);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 3 });
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;

    const validToken = acquirePhysicalLease(layer.id);
    const crossLayerToken = acquirePhysicalLease('other-layer');
    const basePayload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationKind: 'move-key' as const,
      intent: {
        kind: 'move-key' as const,
        movedKeyId: 'B',
        target: { kind: 'physical-cell' as const, appFrame: 3 },
      },
      layerId: layer.id,
      startFrame: 3,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: payloadRecords(carriedRotoPhysical(launch.data)),
      interpolationEnabled: false,
      interpolationMode: 'duplicate' as const,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: 'B',
      selectedAppFrame: 3,
    };
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const beforeRevisionSignal = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    const rejected = [
      await applyPhysicPaintPayload({ ...basePayload, operationId: 'missing-generic-lease' }),
      await applyPhysicPaintPayload({
        ...basePayload,
        operationId: 'stale-generic-lease',
        leaseToken: { ...validToken, generation: validToken.generation + 100 },
      }),
      await applyPhysicPaintPayload({
        ...basePayload,
        operationId: 'cross-layer-generic-lease',
        leaseToken: crossLayerToken,
      }),
    ];
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(validToken)).toBe(true);
    rejected.push(await applyPhysicPaintPayload({
      ...basePayload,
      operationId: 'replayed-generic-lease',
      leaseToken: validToken,
    }));

    expect(rejected.every((result) => !result.ok)).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeDocument);
    expect(rotoPhysicalRevision.peek()).toBe(beforeRevisionSignal);
    expect(replace).not.toHaveBeenCalled();
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(crossLayerToken)).toBe(true);
  });

  it('fails closed when the transported lease token tracks a different track (46-04 T-46-12)', async () => {
    // A lease token captured on track "track-foreign" must never authorize a
    // publication onto the payload's captured track: the payload validator
    // requires leaseToken.trackId === payload.trackId, and the transport seam
    // compares submittedLeaseToken.trackId with payload.trackId, so a
    // mismatched token falls through to the prepared path where it is
    // rejected — the foreign token can never publish a write.
    const layer = physicLayer();
    mockLayers([layer]);
    const records = [makePhysicalRecord('A', 1), makePhysicalRecord('B', 3)];
    seedPhysicalDocument(layer.id, records);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 3 });
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;

    const foreignTrackToken = acquirePhysicalLease(layer.id, projectStore.projectContextId.peek(), 'track-foreign');
    const payload = {
      kind: 'replace-roto-physical-map' as const,
      operationId: 'foreign-track-lease-mismatch',
      trackId: TEST_TRACK_ID,
      operationKind: 'move-key' as const,
      intent: { kind: 'move-key' as const, movedKeyId: 'B', target: { kind: 'physical-cell' as const, appFrame: 4 } },
      layerId: layer.id,
      startFrame: 3,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: payloadRecords(carriedRotoPhysical(launch.data)),
      interpolationEnabled: false,
      interpolationMode: 'duplicate' as const,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: 'B',
      selectedAppFrame: 3,
      leaseToken: foreignTrackToken,
    };
    let listener: ((event: MessageEvent) => void) | undefined;
    const child = { postMessage: vi.fn() };
    vi.spyOn(window, 'addEventListener').mockImplementation((event, cb) => {
      if (event === 'message') listener = cb as (event: MessageEvent) => void;
    });
    const dispatch = vi.spyOn(window, 'dispatchEvent').mockReturnValue(true);

    await installPhysicPaintApplyListener();
    listener?.({
      origin: 'http://localhost:1420',
      data: { type: PHYSIC_PAINT_APPLY_EVENT, payload },
      source: child as unknown as MessageEventSource,
    } as MessageEvent);
    // The fallback listener applies through the asynchronous prepared-payload seam.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));

    // The parent replied (fail closed), never published under the foreign token.
    expect(child.postMessage).toHaveBeenCalledWith({
      type: PHYSIC_PAINT_APPLY_RESULT_EVENT,
      payload: expect.objectContaining({ ok: false, operationId: payload.operationId }),
    }, 'http://localhost:1420');
    // The payload track was not written: no B write ever happened.
    expect(physicPaintStore.getRotoRealKeyRecords(layer.id, TEST_TRACK_ID)).toEqual(records);
    // The foreign-track token was never consumed by a publication lease.
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(foreignTrackToken)).toBe(true);
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it('parent-recomputes every ordinary physical mapping before publication', async () => {
    installCanonicalBlankCanvas();
    const layer = physicLayer();
    mockLayers([layer]);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    type PhysicalMapPayload = Extract<PhysicPaintApplyPayload, { kind: 'replace-roto-physical-map' }>;
    const baseline = [
      makePhysicalRecord('A', 1),
      makePhysicalRecord('B', 3),
      makePhysicalRecord('C', 5),
      makePhysicalRecord('D', 10),
    ];
    const pasteGroupEntries = [
      { payload: baseline[0].payload, sourceAppFrame: 1, sourceKeyId: 'A', newKeyId: 'paste-A' },
      { payload: baseline[2].payload, sourceAppFrame: 5, sourceKeyId: 'C', newKeyId: 'paste-C' },
    ] as const;
    const cases: readonly {
      readonly intent: PhysicPaintRotoPhysicalEditIntent;
      readonly diverge: (payload: PhysicalMapPayload) => PhysicalMapPayload;
    }[] = [
      {
        intent: { kind: 'insert-slot', destinationAppFrame: 5 },
        diverge: (payload) => ({ ...payload, selectedKeyId: 'A', selectedAppFrame: 1 }),
      },
      {
        intent: { kind: 'delete-key', selectedKeyId: 'B' },
        diverge: (payload) => ({
          ...payload,
          loopClips: [{ loopId: 'unrelated-delete-loop', placementStart: 20, sourceKeyIds: ['A', 'C'], repeat: 2, mode: 'static' }],
        }),
      },
      {
        intent: { kind: 'delete-key-group', keyIds: ['B', 'C'] },
        diverge: (payload) => ({ ...payload, incomingInterpolationBreakKeyIds: [] }),
      },
      {
        intent: { kind: 'move-key', movedKeyId: 'B', target: { kind: 'after-key', targetKeyId: 'C' } },
        diverge: (payload) => ({ ...payload, selectedKeyId: 'A', selectedAppFrame: 1 }),
      },
      {
        intent: { kind: 'move-key-group', movedKeyIds: ['B', 'C'], grabbedKeyId: 'B', target: { kind: 'physical-cell', appFrame: 7 } },
        diverge: (payload) => ({
          ...payload,
          records: payload.records.map((record) => record.keyId === 'A'
            ? { ...record, appFrame: 0, payload: { ...record.payload, appFrame: 0 } }
            : record),
        }),
      },
      {
        intent: { kind: 'force-spacing', emptyFrames: 2, selectedKeyId: null },
        diverge: (payload) => ({ ...payload, selectedKeyId: 'A', selectedAppFrame: 1 }),
      },
      {
        intent: { kind: 'duplicate-key', sourceKeyId: 'A', newKeyId: 'duplicate-A' },
        diverge: (payload) => ({
          ...payload,
          loopClips: [{ loopId: 'unrelated-duplicate-loop', placementStart: 20, sourceKeyIds: ['A', 'duplicate-A'], repeat: 2, mode: 'static' }],
        }),
      },
      {
        intent: { kind: 'paste-key', destinationAppFrame: 3, destinationKeyId: 'B', newKeyId: null, clipboardPayload: baseline[0].payload },
        diverge: (payload) => ({ ...payload, incomingInterpolationBreakKeyIds: [] }),
      },
      {
        intent: { kind: 'paste-key-group', destinationAppFrame: 12, entries: pasteGroupEntries },
        diverge: (payload) => ({
          ...payload,
          loopClips: [{ loopId: 'unrelated-group-paste-loop', placementStart: 20, sourceKeyIds: ['paste-A', 'paste-C'], repeat: 2, mode: 'static' }],
        }),
      },
    ];

    for (const { intent, diverge } of cases) {
      physicPaintStore.reset();
      seedPhysicalDocument(layer.id, baseline, { enabled: false, mode: 'duplicate' }, ['D']);
      const launch = await openPhysicPaintCanvas({ layer, frame: 3 });
      expect(launch.ok, intent.kind).toBe(true);
      if (!launch.ok) throw new Error(`${intent.kind} launch must resolve`);
      const leaseToken = acquirePhysicalLease(layer.id);
      const resolution = resolvePhysicPaintRotoPhysicalEdit({
        identities: baseline.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
        records: baseline,
        intent,
        parentEndExclusive: carriedRotoPhysical(launch.data).capacity,
        capacity: carriedRotoPhysical(launch.data).capacity,
        interpolationEnabled: false,
        loopClips: [],
        incomingInterpolationBreakKeyIds: ['D'],
      });
      expect(resolution.ok, intent.kind).toBe(true);
      if (!resolution.ok) throw new Error(`${intent.kind} must resolve canonically`);
      const proposal = resolution.proposal;
      const canonicalRecords = (proposal.nextRecords ?? proposal.orderedKeyIds.map((keyId) => {
        const current = baseline.find((record) => record.keyId === keyId);
        const appFrame = proposal.mapping.get(keyId);
        if (!current || appFrame === undefined) throw new Error(`Missing canonical ${intent.kind} record`);
        return movePhysicalRecord(current, appFrame);
      })).map(({ kind: _kind, ...record }) => record);
      const canonicalLoopClips = proposal.nextLoopClips ?? [];
      const canonicalBreaks = proposal.nextIncomingInterpolationBreakKeyIds ?? ['D'];
      const payload = {
        kind: 'replace-roto-physical-map',
        trackId: TEST_TRACK_ID,
        operationId: `ordinary-parent-gate-${intent.kind}`,
        operationKind: intent.kind,
        intent,
        layerId: layer.id,
        leaseToken,
        startFrame: proposal.selectedAppFrame ?? 0,
        launchOperationId: launch.data.operationId,
        expectedRevision: carriedRotoPhysical(launch.data).revision,
        records: canonicalRecords,
        interpolationEnabled: false,
        interpolationMode: 'duplicate',
        loopClips: canonicalLoopClips,
        incomingInterpolationBreakKeyIds: canonicalBreaks,
        selectedKeyId: proposal.selectedKeyId,
        selectedAppFrame: proposal.selectedAppFrame,
        cursorAppFrame: proposal.selectedAppFrame ?? carriedRotoPhysical(launch.data).cursorAppFrame,
        ...(proposal.semanticDelta ? { semanticDelta: proposal.semanticDelta } : {}),
        ...(intent.kind === 'insert-slot' && proposal.nextCapacity !== undefined
          ? { targetCapacity: proposal.nextCapacity }
          : {}),
      } as PhysicalMapPayload;
      const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
      const beforeRevisionSignal = rotoPhysicalRevision.peek();
      const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

      const rejected = await applyPhysicPaintPayload(diverge(payload));

      expect(rejected.ok, `${intent.kind} divergent proposal`).toBe(false);
      expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID), intent.kind).toEqual(beforeDocument);
      expect(rotoPhysicalRevision.peek(), intent.kind).toBe(beforeRevisionSignal);
      expect(replace, intent.kind).not.toHaveBeenCalled();

      const accepted = await applyPhysicPaintPayload(payload);
      const duplicateDelivery = await applyPhysicPaintPayload(payload);

      expect(accepted.ok, `${intent.kind} canonical proposal`).toBe(true);
      expect(duplicateDelivery, intent.kind).toEqual(accepted);
      expect(replace, intent.kind).toHaveBeenCalledTimes(1);
      expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toMatchObject({
        realKeyRecords: canonicalRecords.map((record) => ({ kind: 'real-key', ...record })),
        loopClips: canonicalLoopClips,
        incomingInterpolationBreakKeyIds: canonicalBreaks,
        selectedKeyId: proposal.selectedKeyId,
        interpolation: { enabled: false, mode: 'duplicate' },
      });
      expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
      replace.mockRestore();
    }
  });

  it('accepts and replays a moved local-boundary Infinity Group with the child-authoritative pre-move cursor', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.add({
      id: 'bridge-override-move-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge override move authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 10,
      outFrame: 60,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('A', 10),
      makePhysicalRecord('B', 11),
      makePhysicalRecord('N', 30),
      makePhysicalRecord('O', 31),
    ];
    const groupOverrideRecords = [makePhysicalRecord('override-B', 11)];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'loop-infinity',
      placementStart: 10,
      sourceKeyIds: ['A', 'B'],
      repeat: 'infinity' as const,
      mode: 'static' as const,
      syncState: 'synchronized' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 10,
      originalEndExclusive: 30,
      visibleRanges: [{ start: 10, endExclusive: 30 }],
      frameOverrides: [{ appFrame: 11, keyId: 'override-B' }],
    }, {
      loopId: 'loop-next',
      placementStart: 30,
      sourceKeyIds: ['N', 'O'],
      repeat: 2 as const,
      mode: 'static' as const,
      syncState: 'synchronized' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 30,
      originalEndExclusive: 34,
      visibleRanges: [{ start: 30, endExclusive: 34 }],
      frameOverrides: [],
    }];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 50,
      realKeyRecords: records,
      groupOverrideRecords,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 10,
      revision: buildPhysicPaintRotoPhysicalRevision(
        records,
        interpolation,
        loopClips,
        [],
        groupOverrideRecords,
      ),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    const launch = await openPhysicPaintCanvas({ layer, frame: 20 });
    if (!launch.ok) throw new Error('Expected physical launch authority.');
    expect(launch.data).toMatchObject({ startFrame: 10 });
    expect(carriedRotoPhysical(launch.data)).toMatchObject({ cursorAppFrame: 10, capacity: 50 });
    const intent = {
      kind: 'move-group' as const,
      loopId: 'loop-infinity',
      destinationPlacementStart: 14,
    };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: 50,
      capacity: 50,
      interpolationEnabled: false,
      loopClips,
      groupOverrideRecords,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!resolution.ok) {
      throw new Error('Expected canonical Infinity Group move proposal.');
    }
    const proposal = resolution.proposal;
    const nextLoopClips = proposal.nextLoopClips;
    if (!nextLoopClips) throw new Error('Expected moved Infinity Group clips.');
    const proposedRecords = proposal.orderedKeyIds.map((keyId) => {
      const current = records.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error(`Missing moved record ${keyId}.`);
      return movePhysicalRecord(current, appFrame);
    });
    const proposedGroupOverrideRecords = [movePhysicalRecord(groupOverrideRecords[0], 15)];
    const movedGroup = nextLoopClips.find((clip) => clip.loopId === intent.loopId);
    expect(movedGroup?.frameOverrides).toEqual([{ appFrame: 15, keyId: 'override-B' }]);
    expect(proposedGroupOverrideRecords[0]).toMatchObject({
      keyId: 'override-B',
      appFrame: 15,
      payload: { appFrame: 15 },
    });
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!beforeDocument) throw new Error('Expected pre-move physical document.');
    const childBeforeDocument = Object.freeze({
      ...beforeDocument,
      selectedKeyId: null,
      cursorAppFrame: 14,
    });
    expect(childBeforeDocument.revision).toBe(beforeDocument.revision);
    const leaseToken = acquirePhysicalLease(layer.id);

    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'move-infinity-group-with-override',
      operationKind: 'move-group',
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: 14,
      cursorAppFrame: 14,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: proposedRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: proposedGroupOverrideRecords.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: proposal.nextLoopClips,
      incomingInterpolationBreakKeyIds: proposal.nextIncomingInterpolationBreakKeyIds ?? [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
    });

    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    expect(acceptedDocument?.groupOverrideRecords).toEqual(proposedGroupOverrideRecords);
    expect(acceptedDocument?.loopClips.find((clip) => clip.loopId === 'loop-infinity')).toMatchObject({
      placementStart: 14,
      phaseOrigin: 14,
      frameOverrides: [{ appFrame: 15, keyId: 'override-B' }],
    });
    if (!acceptedDocument || !result.ok) throw new Error('Expected accepted moved document.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);

    const undoLease = acquirePhysicalLease(layer.id);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'move-infinity-group-with-override-undo',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: undoLease,
      startFrame: childBeforeDocument.cursorAppFrame,
      cursorAppFrame: childBeforeDocument.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: acceptedDocument.revision,
      records: childBeforeDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (childBeforeDocument.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: childBeforeDocument.interpolation.enabled,
      interpolationMode: childBeforeDocument.interpolation.mode,
      loopClips: childBeforeDocument.loopClips,
      incomingInterpolationBreakKeyIds: childBeforeDocument.incomingInterpolationBreakKeyIds,
      selectedKeyId: childBeforeDocument.selectedKeyId,
      selectedAppFrame: childBeforeDocument.selectedKeyId === null ? null : childBeforeDocument.cursorAppFrame,
      historyProvenance: {
        historyCommandId: 'move-infinity-group-with-override',
        historyDirection: 'undo',
        sourceRevision: acceptedDocument.revision,
        targetRevision: beforeDocument.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(childBeforeDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);

    const redoLease = acquirePhysicalLease(layer.id);
    const redo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'move-infinity-group-with-override-redo',
      operationKind: 'redo',
      layerId: layer.id,
      leaseToken: redoLease,
      startFrame: acceptedDocument.cursorAppFrame,
      cursorAppFrame: acceptedDocument.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: beforeDocument.revision,
      records: acceptedDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (acceptedDocument.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: acceptedDocument.interpolation.enabled,
      interpolationMode: acceptedDocument.interpolation.mode,
      loopClips: acceptedDocument.loopClips,
      incomingInterpolationBreakKeyIds: acceptedDocument.incomingInterpolationBreakKeyIds,
      selectedKeyId: acceptedDocument.selectedKeyId,
      selectedAppFrame: acceptedDocument.selectedKeyId === null ? null : acceptedDocument.cursorAppFrame,
      historyProvenance: {
        historyCommandId: 'move-infinity-group-with-override',
        historyDirection: 'redo',
        sourceRevision: beforeDocument.revision,
        targetRevision: acceptedDocument.revision,
      },
    });
    expect(redo.ok, redo.ok ? undefined : redo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(acceptedDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(redoLease)).toBe(true);
  });

  it('accepts a Rail source-key insert on a rail carrying painted overrides (58 UAT)', async () => {
    // Live parent-rejection: "Painted Rail overrides cannot be retimed safely."
    // The child staged the exact canonical proposal, but the parent's canonical
    // resolver got no Group override records — every override-carrying rail
    // insert (and gap insert) was rejected after acceptance.
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.add({
      id: 'bridge-rail-insert-override-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge rail insert override authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 10,
      outFrame: 60,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('A', 10),
      makePhysicalRecord('B', 12),
    ];
    const groupOverrideRecords = [makePhysicalRecord('override-11', 11)];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'loop-1',
      placementStart: 10,
      sourceKeyIds: ['A', 'B'],
      repeat: 2 as const,
      mode: 'static' as const,
      syncState: 'synchronized' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 10,
      originalEndExclusive: 16,
      visibleRanges: [{ start: 10, endExclusive: 16 }],
      frameOverrides: [{ appFrame: 11, keyId: 'override-11' }],
    }];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 50,
      realKeyRecords: records,
      groupOverrideRecords,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 10,
      revision: buildPhysicPaintRotoPhysicalRevision(
        records,
        interpolation,
        loopClips,
        [],
        groupOverrideRecords,
      ),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    const launch = await openPhysicPaintCanvas({ layer, frame: 10 });
    if (!launch.ok) throw new Error('Expected physical launch authority.');
    const intent = {
      kind: 'paste-key' as const,
      destinationAppFrame: 11,
      destinationKeyId: null,
      newKeyId: 'new-phase',
      clipboardPayload: records[0]!.payload,
      railInsertGroupId: 'loop-1',
    };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: 50,
      capacity: 50,
      interpolationEnabled: false,
      loopClips,
      incomingInterpolationBreakKeyIds: [],
      groupOverrideRecords,
    });
    expect(resolution.ok, resolution.ok ? undefined : resolution.failure.text).toBe(true);
    if (!resolution.ok) return;
    const proposal = resolution.proposal;
    // The inserted phase replaces the destination override (moved to a real
    // source key), so the whole override record collection empties.
    expect(proposal.nextGroupOverrideRecords).toEqual([]);
    expect(proposal.nextLoopClips?.[0]?.frameOverrides).toEqual([]);

    const leaseToken = acquirePhysicalLease(layer.id);
    const payload = {
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'rail-insert-with-override',
      operationKind: 'paste-key',
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: proposal.selectedAppFrame ?? 0,
      cursorAppFrame: proposal.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: (proposal.nextRecords ?? []).map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposal.nextGroupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: proposal.nextLoopClips ?? loopClips,
      incomingInterpolationBreakKeyIds: proposal.nextIncomingInterpolationBreakKeyIds ?? [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      ...(proposal.semanticDelta ? { semanticDelta: proposal.semanticDelta } : {}),
    } as Extract<PhysicPaintApplyPayload, { kind: 'replace-roto-physical-map' }>;

    const accepted = await applyPhysicPaintPayload(payload);
    expect(accepted.ok, accepted.ok ? undefined : accepted.error).toBe(true);
    const document = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    expect(document?.groupOverrideRecords).toEqual([]);
    expect(document?.loopClips[0]?.frameOverrides).toEqual([]);
    expect(document?.realKeyRecords.some((record) => record.keyId === 'new-phase' && record.appFrame === 11)).toBe(true);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
  });

  it('accepts an ordinary edit beside a stale Rail clip (child extent reconcile parity, 261108-pmc UAT)', async () => {
    // Live parent-rejection: "… does not match the canonical parent-resolved
    // edit (loop-clips)." The child bounds every staged edit to the
    // source-derived extent; the parent compared the resolver's unbounded
    // collection, so a stale clip rejected every following edit on the track.
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.add({
      id: 'bridge-stale-clip-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge stale clip authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 10,
      outFrame: 60,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    // Sources A@10 B@12 => cycle length 3, repeat 2 => surviving extent end 16.
    // The stored end 19 is stale — no source key reaches it.
    const records = [
      makePhysicalRecord('A', 10),
      makePhysicalRecord('B', 12),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'loop-stale',
      placementStart: 10,
      sourceKeyIds: ['A', 'B'],
      repeat: 2 as const,
      mode: 'static' as const,
      syncState: 'modified' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 10,
      originalEndExclusive: 19,
      visibleRanges: [{ start: 10, endExclusive: 19 }],
      frameOverrides: [],
    }];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 50,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 13,
      revision: buildPhysicPaintRotoPhysicalRevision(
        records,
        interpolation,
        loopClips,
        [],
        [],
      ),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    const launch = await openPhysicPaintCanvas({ layer, frame: 13 });
    if (!launch.ok) throw new Error('Expected physical launch authority.');
    const intent = {
      kind: 'paste-key' as const,
      destinationAppFrame: 13,
      destinationKeyId: null,
      newKeyId: 'new-13',
      clipboardPayload: records[0]!.payload,
      joinsPreviousRail: true,
    };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: 50,
      capacity: 50,
      interpolationEnabled: false,
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
    expect(resolution.ok, resolution.ok ? undefined : resolution.failure.text).toBe(true);
    if (!resolution.ok) return;
    const proposal = resolution.proposal;
    const nextRecords = proposal.nextRecords ?? records;
    // The child's staging pipeline bounds the clip before it stages.
    const childStaged = reconcilePhysicPaintRotoGroupFrames({
      loopClips: proposal.nextLoopClips ?? loopClips,
      identities: nextRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      groupOverrideRecords: [],
      capacity: 50,
    });
    expect(childStaged.changed).toBe(true);
    expect(childStaged.loopClips[0]?.originalEndExclusive).toBe(16);

    const leaseToken = acquirePhysicalLease(layer.id);
    const payload = {
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'stale-clip-ordinary-edit',
      operationKind: 'paste-key',
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: proposal.selectedAppFrame ?? 0,
      cursorAppFrame: proposal.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: nextRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: [],
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: childStaged.loopClips,
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      ...(proposal.semanticDelta ? { semanticDelta: proposal.semanticDelta } : {}),
    } as Extract<PhysicPaintApplyPayload, { kind: 'replace-roto-physical-map' }>;

    const accepted = await applyPhysicPaintPayload(payload);
    expect(accepted.ok, accepted.ok ? undefined : accepted.error).toBe(true);
    const document = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    expect(document?.loopClips[0]?.originalEndExclusive).toBe(16);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
  });

  it('accepts and replays a moved Key Rail through the parent replay-target snapshot (43.4 defect 2)', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.add({
      id: 'bridge-key-rail-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge Key Rail authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('A', 0),
      makePhysicalRecord('B', 2),
      makePhysicalRecord('C', 6),
      makePhysicalRecord('D', 8),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 50,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'A',
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, [], ['C'], []),
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['C'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error('Expected physical launch authority.');
    const intent = {
      kind: 'move-key-rail' as const,
      memberKeyIds: ['A', 'B'],
      destinationFirstKeyAppFrame: 1,
    };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: 50,
      capacity: 50,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['C'],
    });
    if (!resolution.ok) throw new Error('Expected canonical Key Rail move proposal.');
    const proposal = resolution.proposal;
    const proposedRecords = proposal.orderedKeyIds.map((keyId) => {
      const current = records.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error(`Missing moved record ${keyId}.`);
      return movePhysicalRecord(current, appFrame);
    });
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!beforeDocument) throw new Error('Expected pre-move physical document.');
    const leaseToken = acquirePhysicalLease(layer.id);
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'move-key-rail-commit',
      operationKind: 'move-key-rail',
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: 1,
      cursorAppFrame: 1,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: proposedRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: [],
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: proposal.nextLoopClips ?? [],
      incomingInterpolationBreakKeyIds: proposal.nextIncomingInterpolationBreakKeyIds ?? [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
    });
    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument || !result.ok) throw new Error('Expected accepted moved document.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);

    const undoLease = acquirePhysicalLease(layer.id);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'move-key-rail-undo',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: undoLease,
      startFrame: beforeDocument.cursorAppFrame,
      cursorAppFrame: beforeDocument.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: acceptedDocument.revision,
      records: beforeDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (beforeDocument.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: beforeDocument.interpolation.enabled,
      interpolationMode: beforeDocument.interpolation.mode,
      loopClips: beforeDocument.loopClips,
      incomingInterpolationBreakKeyIds: beforeDocument.incomingInterpolationBreakKeyIds,
      // The replay must submit the document's pre-commit selection (the same
      // authority the parent's before snapshot captured) — 43.4 defect 2.
      selectedKeyId: beforeDocument.selectedKeyId,
      selectedAppFrame: beforeDocument.selectedKeyId === null ? null : beforeDocument.cursorAppFrame,
      historyProvenance: {
        historyCommandId: 'move-key-rail-commit',
        historyDirection: 'undo',
        sourceRevision: acceptedDocument.revision,
        targetRevision: beforeDocument.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);
  });

  it.each([
    {
      name: 'scissor',
      intent: { kind: 'scissor-key-rail' as const, breakOwnerKeyId: 'B' },
      operationKind: 'scissor-key-rail' as const,
      operationId: 'scissor-key-rail-commit',
      undoOperationId: 'scissor-key-rail-undo',
    },
    {
      name: 'delete',
      intent: { kind: 'delete-key-rail' as const, keyIds: ['A', 'B'] },
      operationKind: 'delete-key-rail' as const,
      operationId: 'delete-key-rail-commit',
      undoOperationId: 'delete-key-rail-undo',
    },
  ])('accepts and replays a $name Key Rail through the parent replay-target snapshot (43.4 defect 4)', async ({ intent, operationKind, operationId, undoOperationId }) => {
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.add({
      id: `bridge-${operationKind}-sequence`,
      kind: 'fx',
      extrapolation: 'hold',
      name: `Bridge ${operationKind} authority`,
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('A', 0),
      makePhysicalRecord('B', 2),
      makePhysicalRecord('C', 6),
      makePhysicalRecord('D', 8),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 50,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'B',
      cursorAppFrame: 2,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, [], ['C'], []),
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['C'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error('Expected physical launch authority.');
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: 50,
      capacity: 50,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['C'],
    });
    if (!resolution.ok) throw new Error('Expected canonical Key Rail proposal.');
    const proposal = resolution.proposal;
    const proposedRecords = proposal.orderedKeyIds.map((keyId) => {
      const current = records.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error(`Missing record ${keyId}.`);
      return movePhysicalRecord(current, appFrame);
    });
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!beforeDocument) throw new Error('Expected pre-edit physical document.');
    const leaseToken = acquirePhysicalLease(layer.id);
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId,
      operationKind,
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: proposal.selectedAppFrame ?? beforeDocument.cursorAppFrame,
      cursorAppFrame: proposal.selectedAppFrame ?? beforeDocument.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: proposedRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: [],
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: proposal.nextLoopClips ?? [],
      incomingInterpolationBreakKeyIds: proposal.nextIncomingInterpolationBreakKeyIds ?? [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
    });
    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument || !result.ok) throw new Error('Expected accepted document.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);

    const undoLease = acquirePhysicalLease(layer.id);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: undoOperationId,
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: undoLease,
      startFrame: beforeDocument.cursorAppFrame,
      cursorAppFrame: beforeDocument.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: acceptedDocument.revision,
      records: beforeDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (beforeDocument.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: beforeDocument.interpolation.enabled,
      interpolationMode: beforeDocument.interpolation.mode,
      loopClips: beforeDocument.loopClips,
      incomingInterpolationBreakKeyIds: beforeDocument.incomingInterpolationBreakKeyIds,
      // The replay must submit the document's pre-commit selection (the same
      // authority the parent's before snapshot captured) — 43.4 defect 4.
      selectedKeyId: beforeDocument.selectedKeyId,
      selectedAppFrame: beforeDocument.selectedKeyId === null ? null : beforeDocument.cursorAppFrame,
      historyProvenance: {
        historyCommandId: operationId,
        historyDirection: 'undo',
        sourceRevision: acceptedDocument.revision,
        targetRevision: beforeDocument.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);
  });

  it('recomputes Infinity Group movement against the child document capacity (43.4 defect 1)', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.sequences.value = [{
      id: 'bridge-content-before-sequence',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Bridge content before authority',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'bridge-content-before-key', imageId: 'bridge-before-image', holdFrames: 10 }],
      layers: [],
    }, {
      id: 'bridge-content-parent-end-sequence',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Bridge content parent end authority',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'bridge-content-parent-key', imageId: 'bridge-parent-image', holdFrames: 30 }],
      layers: [layer],
    }];
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('A', 10),
      makePhysicalRecord('B', 12),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'loop-infinity-parent-end',
      placementStart: 10,
      sourceKeyIds: ['A', 'B'],
      repeat: 'infinity' as const,
      mode: 'static' as const,
      syncState: 'synchronized' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 10,
      originalEndExclusive: 30,
      visibleRanges: [{ start: 10, endExclusive: 30 }],
      frameOverrides: [],
    }];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 600,
      realKeyRecords: records,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 10,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, loopClips, []),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    const launch = await openPhysicPaintCanvas({ layer, frame: 20 });
    if (!launch.ok) throw new Error('Expected physical launch authority.');
    expect(launch.data).toMatchObject({ startFrame: 10 });
    expect(carriedRotoPhysical(launch.data)).toMatchObject({ capacity: 30, cursorAppFrame: 10 });
    const intent = {
      kind: 'move-group' as const,
      loopId: 'loop-infinity-parent-end',
      destinationPlacementStart: 16,
    };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: 30,
      // D-25/Q4 fold: the parent store capacity is the child document
      // capacity (layerEndExclusive 30), so the canonical resolution must
      // recompute against 30, never the stale seeded 600.
      capacity: 30,
      interpolationEnabled: false,
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!resolution.ok) {
      throw new Error('Expected canonical local-F30 Infinity Group move proposal.');
    }
    const proposal = resolution.proposal;
    const nextLoopClips = proposal.nextLoopClips;
    if (!nextLoopClips) throw new Error('Expected moved local-F30 Infinity Group clips.');
    expect(nextLoopClips[0]).toMatchObject({
      placementStart: 16,
      phaseOrigin: 16,
      originalEndExclusive: 30,
      visibleRanges: [{ start: 16, endExclusive: 30 }],
    });
    const proposedRecords = proposal.orderedKeyIds.map((keyId) => {
      const current = records.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error(`Missing moved record ${keyId}.`);
      return movePhysicalRecord(current, appFrame);
    });
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const beforeRevisionSignal = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');
    const leaseToken = acquirePhysicalLease(layer.id);

    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'move-infinity-group-at-parent-end',
      operationKind: 'move-group',
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: 16,
      cursorAppFrame: 16,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: proposedRecords.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: proposal.nextLoopClips,
      incomingInterpolationBreakKeyIds: proposal.nextIncomingInterpolationBreakKeyIds ?? [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
    });

    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)?.loopClips[0]).toMatchObject({
      placementStart: 16,
      originalEndExclusive: 30,
      visibleRanges: [{ start: 16, endExclusive: 30 }],
    });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).not.toEqual(beforeDocument);
    expect(rotoPhysicalRevision.peek()).not.toBe(beforeRevisionSignal);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
  });

  it('rejects replay of an equal-revision command from another project context without mutation or publication', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const records = [
      makePhysicalRecord('A', 0),
      makePhysicalRecord('B', 10),
    ];
    seedPhysicalDocument(layer.id, records);
    projectStore.projectContextId.value = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launchA = await openPhysicPaintCanvas({ layer, frame: 10 });

    expect(launchA.ok).toBe(true);
    if (!launchA.ok) return;
    const projectALease = acquirePhysicalLease(layer.id, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    const accepted = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'project-A-command',
      operationKind: 'move-key',
      intent: {
        kind: 'move-key',
        movedKeyId: 'B',
        target: { kind: 'physical-cell', appFrame: 10 },
      },
      layerId: layer.id,
      leaseToken: projectALease,
      startFrame: 10,
      launchOperationId: launchA.data.operationId,
      projectContextId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      expectedRevision: carriedRotoPhysical(launchA.data).revision,
      records: payloadRecords(carriedRotoPhysical(launchA.data)),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: 'B',
      selectedAppFrame: 10,
      cursorAppFrame: 10,
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok || !('acceptedRevision' in accepted)) return;
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(projectALease)).toBe(true);

    projectStore.projectContextId.value = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const launchB = await openPhysicPaintCanvas({ layer, frame: 10 });
    expect(launchB.ok).toBe(true);
    if (!launchB.ok) return;
    const projectBLease = acquirePhysicalLease(layer.id, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
    const beforeReplay = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const beforeRevisionSignal = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');
    const dispatch = window.dispatchEvent as ReturnType<typeof vi.fn>;
    dispatch.mockClear();

    const replay = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'project-B-replay-project-A-command',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: projectBLease,
      startFrame: 0,
      launchOperationId: launchB.data.operationId,
      projectContextId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      expectedRevision: accepted.acceptedRevision,
      records: records.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: null,
      selectedAppFrame: null,
      cursorAppFrame: 0,
      historyProvenance: {
        historyCommandId: 'project-A-command',
        historyDirection: 'undo',
        sourceRevision: accepted.acceptedRevision,
        targetRevision: carriedRotoPhysical(launchA.data).revision,
      },
    });

    expect(replay.ok).toBe(false);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeReplay);
    expect(rotoPhysicalRevision.peek()).toBe(beforeRevisionSignal);
    expect(replace).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(projectBLease)).toBe(true);
  });

  it('rejects null-selection replay when only the explicit cursor authority differs', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const records = [
      makePhysicalRecord('A', 0),
      makePhysicalRecord('B', 10),
    ];
    seedPhysicalDocument(layer.id, records);
    projectStore.projectContextId.value = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });

    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const commandLease = acquirePhysicalLease(layer.id, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc');
    expect(physicPaintStore.setRotoPhysicalSelection(layer.id, TEST_TRACK_ID, null, 0)).toEqual({ ok: true });
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent: { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: null },
      parentEndExclusive: carriedRotoPhysical(launch.data).capacity,
      capacity: carriedRotoPhysical(launch.data).capacity,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) return;
    const spacedRecords = resolution.proposal.orderedKeyIds.map((keyId) => {
      const record = records.find((candidate) => candidate.keyId === keyId);
      const appFrame = resolution.proposal.mapping.get(keyId);
      if (!record || appFrame === undefined) throw new Error(`Missing spaced record ${keyId}`);
      const { kind: _kind, ...moved } = movePhysicalRecord(record, appFrame);
      return moved;
    });
    const accepted = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'null-selection-command',
      operationKind: 'force-spacing',
      intent: { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: null },
      layerId: layer.id,
      leaseToken: commandLease,
      startFrame: 4,
      launchOperationId: launch.data.operationId,
      projectContextId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: spacedRecords,
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: null,
      selectedAppFrame: null,
      cursorAppFrame: 4,
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok || !('acceptedRevision' in accepted)) return;
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(commandLease)).toBe(true);
    const replayLease = acquirePhysicalLease(layer.id, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc');
    const beforeReplay = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!beforeReplay) throw new Error('Expected complete pre-rejection physical document.');
    const beforeReplayIntegrity = {
      revision: beforeReplay.revision,
      records: beforeReplay.realKeyRecords,
      groupOverrideRecords: beforeReplay.groupOverrideRecords ?? [],
      interpolation: beforeReplay.interpolation,
      loopClips: beforeReplay.loopClips,
      incomingInterpolationBreakKeyIds: beforeReplay.incomingInterpolationBreakKeyIds,
      selectedKeyId: beforeReplay.selectedKeyId,
      cursorAppFrame: beforeReplay.cursorAppFrame,
      capacity: beforeReplay.capacity,
    };
    const beforeRevisionSignal = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');
    const dispatch = window.dispatchEvent as ReturnType<typeof vi.fn>;
    dispatch.mockClear();

    const replay = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'null-selection-wrong-cursor-undo',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: replayLease,
      startFrame: 1,
      launchOperationId: launch.data.operationId,
      projectContextId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      expectedRevision: accepted.acceptedRevision,
      records: records.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: null,
      selectedAppFrame: null,
      cursorAppFrame: 1,
      historyProvenance: {
        historyCommandId: 'null-selection-command',
        historyDirection: 'undo',
        sourceRevision: accepted.acceptedRevision,
        targetRevision: carriedRotoPhysical(launch.data).revision,
      },
    });

    expect(replay.ok).toBe(false);
    expect(replay.ok ? null : replay.error).toContain('Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Roto physical replay target snapshot does not match the original accepted command.');
    const afterReplay = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    expect(afterReplay).toEqual(beforeReplay);
    expect(afterReplay && {
      revision: afterReplay.revision,
      records: afterReplay.realKeyRecords,
      groupOverrideRecords: afterReplay.groupOverrideRecords ?? [],
      interpolation: afterReplay.interpolation,
      loopClips: afterReplay.loopClips,
      incomingInterpolationBreakKeyIds: afterReplay.incomingInterpolationBreakKeyIds,
      selectedKeyId: afterReplay.selectedKeyId,
      cursorAppFrame: afterReplay.cursorAppFrame,
      capacity: afterReplay.capacity,
    }).toEqual(beforeReplayIntegrity);
    expect(rotoPhysicalRevision.peek()).toBe(beforeRevisionSignal);
    expect(replace).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(replayLease)).toBe(true);
  });

  it('accepts a replay whose SOURCE differs only in re-baked pixel bytes', async () => {
    // 261029-lsr UAT: watercolor re-bakes are not byte-deterministic. Undoing a
    // later stroke rewrites the frame's pixels through a fresh render, so the
    // live source legitimately differs from the recorded outcome in BYTES only.
    // Identity, frames and geometry stay strict.
    const layer = physicLayer();
    mockLayers([layer]);
    const records = [
      makePhysicalRecord('A', 0),
      makePhysicalRecord('B', 10),
    ];
    seedPhysicalDocument(layer.id, records);
    projectStore.projectContextId.value = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;

    const commandLease = acquirePhysicalLease(layer.id, 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee');
    expect(physicPaintStore.setRotoPhysicalSelection(layer.id, TEST_TRACK_ID, null, 0)).toEqual({ ok: true });
    const beforeCommand = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!beforeCommand) throw new Error('Expected pre-command physical document.');
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent: { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: null },
      parentEndExclusive: carriedRotoPhysical(launch.data).capacity,
      capacity: carriedRotoPhysical(launch.data).capacity,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) return;
    const spacedRecords = resolution.proposal.orderedKeyIds.map((keyId) => {
      const record = records.find((candidate) => candidate.keyId === keyId);
      const appFrame = resolution.proposal.mapping.get(keyId);
      if (!record || appFrame === undefined) throw new Error(`Missing spaced record ${keyId}`);
      const { kind: _kind, ...moved } = movePhysicalRecord(record, appFrame);
      return moved;
    });
    const accepted = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'rebake-source-command',
      operationKind: 'force-spacing',
      intent: { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: null },
      layerId: layer.id,
      leaseToken: commandLease,
      startFrame: 4,
      launchOperationId: launch.data.operationId,
      projectContextId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      expectedRevision: beforeCommand.revision,
      records: spacedRecords,
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: null,
      selectedAppFrame: null,
      cursorAppFrame: 4,
    });
    expect(accepted.ok).toBe(true);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(commandLease)).toBe(true);

    // Aquarelle re-bake: same identities and frames, different pixels.
    const rebaked = physicPaintStore.getRotoRealKeyRecords(layer.id, TEST_TRACK_ID).map((record) => ({
      ...record,
      payload: { ...record.payload, bytes: testWebpBytes(btoa(`rebaked-${record.appFrame}`)) },
    }));
    const rebakedRevision = buildPhysicPaintRotoPhysicalRevision(
      rebaked,
      { enabled: false, mode: 'duplicate' },
      [],
      [],
    );
    const current = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!current) throw new Error('Expected accepted physical document.');
    const replaced = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      ...current,
      realKeyRecords: rebaked,
      revision: rebakedRevision,
    });
    expect(replaced.ok).toBe(true);

    const replayLease = acquirePhysicalLease(layer.id, 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee');
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'rebake-source-undo',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: replayLease,
      startFrame: 0,
      launchOperationId: launch.data.operationId,
      projectContextId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      expectedRevision: rebakedRevision,
      records: payloadRecords(beforeCommand),
      interpolationEnabled: beforeCommand.interpolation.enabled,
      interpolationMode: beforeCommand.interpolation.mode,
      loopClips: beforeCommand.loopClips,
      incomingInterpolationBreakKeyIds: beforeCommand.incomingInterpolationBreakKeyIds,
      selectedKeyId: beforeCommand.selectedKeyId,
      selectedAppFrame: beforeCommand.selectedKeyId === null ? null : beforeCommand.cursorAppFrame,
      cursorAppFrame: beforeCommand.cursorAppFrame,
      historyProvenance: {
        historyCommandId: 'rebake-source-command',
        historyDirection: 'undo',
        sourceRevision: rebakedRevision,
        targetRevision: beforeCommand.revision,
      },
    });

    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeCommand);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(replayLease)).toBe(true);
  });

  it('removes accepted command authorization when the layer launch authority is replaced', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const records = [
      makePhysicalRecord('A', 0),
      makePhysicalRecord('B', 10),
    ];
    seedPhysicalDocument(layer.id, records);
    projectStore.projectContextId.value = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const firstLaunch = await openPhysicPaintCanvas({ layer, frame: 10 });
    expect(firstLaunch.ok).toBe(true);
    if (!firstLaunch.ok) return;
    const commandLease = acquirePhysicalLease(layer.id, 'dddddddd-dddd-4ddd-8ddd-dddddddddddd');

    const command = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'replaced-launch-command',
      operationKind: 'move-key',
      leaseToken: commandLease,
      intent: {
        kind: 'move-key',
        movedKeyId: 'B',
        target: { kind: 'physical-cell', appFrame: 10 },
      },
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: firstLaunch.data.operationId,
      projectContextId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      expectedRevision: carriedRotoPhysical(firstLaunch.data).revision,
      records: payloadRecords(carriedRotoPhysical(firstLaunch.data)),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: 'B',
      selectedAppFrame: 10,
      cursorAppFrame: 10,
    });
    expect(command.ok).toBe(true);
    if (!command.ok || !('acceptedRevision' in command)) return;
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(commandLease)).toBe(true);

    const replacementLaunch = await openPhysicPaintCanvas({ layer, frame: 10 });
    expect(replacementLaunch.ok).toBe(true);
    if (!replacementLaunch.ok) return;
    const replayLease = acquirePhysicalLease(layer.id, 'dddddddd-dddd-4ddd-8ddd-dddddddddddd');
    const beforeReplay = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const beforeRevisionSignal = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    const replay = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'replaced-launch-replay',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: replayLease,
      startFrame: 0,
      launchOperationId: replacementLaunch.data.operationId,
      projectContextId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      expectedRevision: command.acceptedRevision,
      records: records.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: null,
      selectedAppFrame: null,
      cursorAppFrame: 0,
      historyProvenance: {
        historyCommandId: 'replaced-launch-command',
        historyDirection: 'undo',
        sourceRevision: command.acceptedRevision,
        targetRevision: carriedRotoPhysical(firstLaunch.data).revision,
      },
    });

    expect(replay).toMatchObject({
      ok: false,
      error: expect.stringContaining('unknown accepted command'),
    });
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeReplay);
    expect(rotoPhysicalRevision.peek()).toBe(beforeRevisionSignal);
    expect(replace).not.toHaveBeenCalled();
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(replayLease)).toBe(true);
  });

  it('preserves one stable-key-owned incoming interpolation break across canonical ordinary edits', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    seedPhysicalDocument(layer.id, [
      makePhysicalRecord('key-0', 0),
      makePhysicalRecord('key-10', 10),
    ], { enabled: true, mode: 'duplicate' }, ['key-10']);
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 10 });

    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const records = payloadRecords(carriedRotoPhysical(launch.data));
    const firstLease = acquirePhysicalLease(layer.id);
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'accept-incoming-break',
      operationKind: 'move-key',
      leaseToken: firstLease,
      intent: {
        kind: 'move-key',
        movedKeyId: 'key-10',
        target: { kind: 'physical-cell', appFrame: 10 },
      },
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records,
      interpolationEnabled: true,
      interpolationMode: 'duplicate',
      incomingInterpolationBreakKeyIds: ['key-10'],
      selectedKeyId: 'key-10',
      selectedAppFrame: 10,
      cursorAppFrame: 10,
    });

    expect(result).toMatchObject({
      ok: true,
      operationId: 'accept-incoming-break',
      incomingInterpolationBreakKeyIds: ['key-10'],
    });
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(firstLease)).toBe(true);
    const document = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    expect(document?.incomingInterpolationBreakKeyIds).toEqual(['key-10']);
    expect(Object.isFrozen(document?.incomingInterpolationBreakKeyIds)).toBe(true);

    const omittedLease = acquirePhysicalLease(layer.id);
    const omitted = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'retain-omitted-incoming-break',
      operationKind: 'move-key',
      leaseToken: omittedLease,
      intent: {
        kind: 'move-key',
        movedKeyId: 'key-10',
        target: { kind: 'physical-cell', appFrame: 10 },
      },
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      expectedRevision: document!.revision,
      records,
      interpolationEnabled: true,
      interpolationMode: 'duplicate',
      selectedKeyId: 'key-10',
      selectedAppFrame: 10,
      cursorAppFrame: 10,
    });
    expect(omitted.ok).toBe(true);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(omittedLease)).toBe(true);
    expect(physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(layer.id, TEST_TRACK_ID)).toEqual(['key-10']);

    const retainedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)!;
    const clearedLease = acquirePhysicalLease(layer.id);
    const cleared = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'clear-explicit-incoming-break',
      operationKind: 'move-key',
      leaseToken: clearedLease,
      intent: {
        kind: 'move-key',
        movedKeyId: 'key-10',
        target: { kind: 'physical-cell', appFrame: 10 },
      },
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      expectedRevision: retainedDocument.revision,
      records,
      interpolationEnabled: true,
      interpolationMode: 'duplicate',
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: 'key-10',
      selectedAppFrame: 10,
      cursorAppFrame: 10,
    });
    expect(cleared.ok).toBe(false);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(clearedLease)).toBe(true);
    expect(physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds(layer.id, TEST_TRACK_ID)).toEqual(['key-10']);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)?.revision).toBe(retainedDocument.revision);

    expect(physicPaintStore.getRotoPhysicalIncomingInterpolationBreakKeyIds('missing-layer', TEST_TRACK_ID)).toBe(
      PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
    );
    const freshLayer = physicLayer({
      id: 'fresh-layer',
      source: { type: 'physic-paint', layerId: 'fresh-layer' },
    });
    setParentSequence([freshLayer], 600);
    registerTrackDocument('fresh-layer');
    const fresh = createPhysicPaintLaunchContext(freshLayer, 0);
    expect(carriedRotoPhysical(fresh).incomingInterpolationBreakKeyIds).toEqual([]);
    expect(Object.isFrozen(carriedRotoPhysical(fresh).incomingInterpolationBreakKeyIds)).toBe(true);
    open.mockRestore();
  });

  it('rejects malformed duplicate orphan or stale incoming interpolation breaks without mutation', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    seedPhysicalDocument(layer.id, [
      makePhysicalRecord('key-0', 0),
      makePhysicalRecord('key-10', 10),
    ], { enabled: true, mode: 'duplicate' }, ['key-10']);
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 10 });

    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const beforeRevisionSignal = rotoPhysicalRevision.peek();
    const basePayload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationKind: 'move-key' as const,
      intent: {
        kind: 'move-key' as const,
        movedKeyId: 'key-10',
        target: { kind: 'physical-cell' as const, appFrame: 10 },
      },
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: payloadRecords(carriedRotoPhysical(launch.data)),
      interpolationEnabled: true,
      interpolationMode: 'duplicate' as const,
      selectedKeyId: 'key-10',
      selectedAppFrame: 10,
      cursorAppFrame: 10,
    };
    const proposals: readonly { operationId: string; expectedRevision?: string; incomingInterpolationBreakKeyIds: unknown }[] = [
      { operationId: 'reject-malformed-incoming-break', incomingInterpolationBreakKeyIds: 'key-10' },
      { operationId: 'reject-duplicate-incoming-break', incomingInterpolationBreakKeyIds: ['key-10', 'key-10'] },
      { operationId: 'reject-orphan-incoming-break', incomingInterpolationBreakKeyIds: ['missing-key'] },
      { operationId: 'reject-stale-incoming-break', expectedRevision: 'physical-stale', incomingInterpolationBreakKeyIds: ['key-10'] },
    ];

    for (const proposal of proposals) {
      const result = await applyPhysicPaintPayload({
        ...basePayload,
        ...proposal,
      });
      expect(result.ok).toBe(false);
      expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(beforeDocument);
      expect(rotoPhysicalRevision.peek()).toBe(beforeRevisionSignal);
    }
    open.mockRestore();
  });

  it('extends the parent FX span and accepts a tail insert that opens one capacity slot', async () => {
    const layer = physicLayer();
    mockLayers([layer], 20);
    const capacity = 20;
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const records = [makePhysicalRecord('A', 0), makePhysicalRecord('Z', 19)];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity,
      realKeyRecords: records,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(
        records,
        interpolation,
        [],
        PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
      ),
      incomingInterpolationBreakKeyIds: PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
    });
    if (!seeded.ok) throw new Error(seeded.error);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 5 });

    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const leaseToken = acquirePhysicalLease(layer.id);
    const intent = { kind: 'insert-slot' as const, destinationAppFrame: 5 };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: capacity,
      capacity,
      interpolationEnabled: false,
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) throw new Error(resolution.failure.text);
    const proposal = resolution.proposal;
    const nextCapacity = proposal.nextCapacity;
    if (nextCapacity === undefined) throw new Error('Insert must report the computed next capacity.');
    expect(nextCapacity).toBe(21);
    const canonicalRecords = proposal.orderedKeyIds.map((keyId) => {
      const current = records.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error(`Missing canonical insert record ${keyId}`);
      return movePhysicalRecord(current, appFrame);
    }).map(({ kind: _kind, ...record }) => record);
    const updateRange = vi.spyOn(sequenceStore, 'updateFxSequenceRange');
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'tail-insert-capacity-extension',
      operationKind: 'insert-slot',
      leaseToken,
      intent,
      layerId: layer.id,
      startFrame: 5,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: canonicalRecords,
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      cursorAppFrame: proposal.cursorAppFrame,
      targetCapacity: nextCapacity,
    });

    expect(result).toMatchObject({ ok: true, operationId: 'tail-insert-capacity-extension' });
    expect(updateRange).toHaveBeenCalledTimes(1);
    expect(updateRange).toHaveBeenCalledWith('bridge-test-parent-sequence', 0, 21);
    expect(sequenceStore.sequences.peek()[0].outFrame).toBe(21);
    expect(physicPaintStore.getRotoPhysicalCapacity(layer.id, TEST_TRACK_ID)).toBe(21);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toMatchObject({
      capacity: 21,
      cursorAppFrame: proposal.cursorAppFrame,
      interpolation: { enabled: false, mode: 'duplicate' },
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
    updateRange.mockRestore();
  });

  it('stores the post-extension capacity in the accepted ledger and rejects targetCapacity on replay', async () => {
    const layer = physicLayer();
    mockLayers([layer], 20);
    const capacity = 20;
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const records = [makePhysicalRecord('A', 0), makePhysicalRecord('Z', 19)];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity,
      realKeyRecords: records,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(
        records,
        interpolation,
        [],
        PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
      ),
      incomingInterpolationBreakKeyIds: PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
    });
    if (!seeded.ok) throw new Error(seeded.error);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 5 });
    if (!launch.ok) throw new Error('Expected the physical launch to open.');
    const intent = { kind: 'insert-slot' as const, destinationAppFrame: 5 };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: capacity,
      capacity,
      interpolationEnabled: false,
    });
    if (!resolution.ok) throw new Error(resolution.failure.text);
    const proposal = resolution.proposal;
    if (proposal.nextCapacity === undefined) throw new Error('Insert must report the computed next capacity.');
    const canonicalRecords = proposal.orderedKeyIds.map((keyId) => {
      const current = records.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error(`Missing canonical insert record ${keyId}`);
      const { kind: _kind, ...moved } = movePhysicalRecord(current, appFrame);
      return moved;
    });
    const commandLease = acquirePhysicalLease(layer.id);
    const accepted = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'tail-insert-capacity-ledger',
      operationKind: 'insert-slot',
      leaseToken: commandLease,
      intent,
      layerId: layer.id,
      startFrame: 5,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: canonicalRecords,
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      cursorAppFrame: proposal.cursorAppFrame,
      targetCapacity: proposal.nextCapacity,
    });
    expect(accepted).toMatchObject({ ok: true, operationId: 'tail-insert-capacity-ledger' });
    if (!accepted.ok || !('acceptedRevision' in accepted)) throw new Error('Expected the tail insert to be accepted.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(commandLease)).toBe(true);

    // The ledger must carry the POST-extension capacity (21), because the live
    // source snapshot at replay time also reads 21 — capacity is monotonic.
    const replayLease = acquirePhysicalLease(layer.id);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'tail-insert-capacity-undo',
      operationKind: 'undo',
      leaseToken: replayLease,
      layerId: layer.id,
      startFrame: 0,
      launchOperationId: launch.data.operationId,
      expectedRevision: accepted.acceptedRevision,
      records: records.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: null,
      selectedAppFrame: null,
      // The launch moved the parent cursor to the opened frame (5), and the
      // accepted command's `before` snapshot captured that same cursor.
      cursorAppFrame: 5,
      historyProvenance: {
        historyCommandId: 'tail-insert-capacity-ledger',
        historyDirection: 'undo',
        sourceRevision: accepted.acceptedRevision,
        targetRevision: carriedRotoPhysical(launch.data).revision,
      },
    });

    expect(undo).toMatchObject({ ok: true, operationId: 'tail-insert-capacity-undo' });
    // Studio Undo restores content, not capacity: the parent span and the
    // capacity mirror stay raised so the redo target can return.
    expect(physicPaintStore.getRotoPhysicalCapacity(layer.id, TEST_TRACK_ID)).toBe(21);
    expect(sequenceStore.sequences.peek()[0].outFrame).toBe(21);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(replayLease)).toBe(true);

    // A capacity request on a replay would let Undo grow the parent span; the
    // closed payload contract rejects it before any state is read.
    const redoLease = acquirePhysicalLease(layer.id);
    const redoPayload = {
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'tail-insert-capacity-redo-with-target',
      operationKind: 'redo',
      leaseToken: redoLease,
      layerId: layer.id,
      startFrame: 5,
      launchOperationId: launch.data.operationId,
      expectedRevision: accepted.acceptedRevision,
      records: canonicalRecords,
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      cursorAppFrame: proposal.cursorAppFrame,
      targetCapacity: 21,
      historyProvenance: {
        historyCommandId: 'tail-insert-capacity-ledger',
        historyDirection: 'redo',
        sourceRevision: carriedRotoPhysical(launch.data).revision,
        targetRevision: accepted.acceptedRevision,
      },
    };
    const rejected = await applyPhysicPaintPayload(redoPayload);

    expect(isPhysicPaintRotoPhysicalEditApplyPayload(redoPayload)).toBe(false);
    expect(rejected.ok).toBe(false);
    expect(rejected.ok ? null : rejected.error).toContain('Invalid physics paint apply payload');
    expect(physicPaintStore.getRotoPhysicalCapacity(layer.id, TEST_TRACK_ID)).toBe(21);
    expect(sequenceStore.sequences.peek()[0].outFrame).toBe(21);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(redoLease)).toBe(true);
  });

  it('accepts Play Script and Loop Edit authority against a non-first content Sequence local end', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    sequenceStore.sequences.value = [{
      id: 'content-before-fresh-play-script',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Content before fresh Play Script',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'content-before-fresh-key', imageId: 'content-before-fresh-image', holdFrames: 10 }],
      layers: [],
    }, {
      id: 'content-fresh-play-script',
      kind: 'content',
      extrapolation: 'hold',
      name: 'Fresh content Play Script',
      width: 1920,
      height: 1080,
      keyPhotos: [{ id: 'content-fresh-key', imageId: 'content-fresh-image', holdFrames: 30 }],
      layers: [layer],
    }];
    projectStore.filePath.value = '/tmp/fresh-play-script.mce';
    projectStore.scriptLibraryAuthority.value = '/tmp/fresh-play-script/Scripts';
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 10 });

    expect(launch.ok).toBe(true);
    if (!launch.ok || !launch.data.project) return;
    expect(launch.data).toMatchObject({ startFrame: 0 });
    expect(carriedRotoPhysical(launch.data)).toMatchObject({ cursorAppFrame: 0, capacity: 30 });
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toBeNull();
    const leaseToken = acquirePhysicalLease(layer.id, launch.data.project.contextId);

    const records = Array.from({ length: 5 }, (_, appFrame) => {
      const record = makePhysicalRecord(`generated-${appFrame}`, appFrame);
      return {
        keyId: record.keyId,
        appFrame: record.appFrame,
        payload: {
          ...record.payload,
          bytes: testWebpBytes('iVBORw0KGgo='),
        },
      };
    });
    const rotoBackground = { background: 'canvas1', grainStrength: 0.45 } as const;
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'fresh-progressive-play-script',
      operationKind: 'play-script',
      layerId: layer.id,
      leaseToken,
      startFrame: 0,
      launchOperationId: launch.data.operationId,
      projectContextId: launch.data.project.contextId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records,
      interpolationEnabled: carriedRotoPhysical(launch.data).interpolation.enabled,
      interpolationMode: carriedRotoPhysical(launch.data).interpolation.mode,
      rotoBackground,
      loopClips: [{
        loopId: 'fresh-progressive-loop',
        placementStart: 0,
        sourceKeyIds: records.map((record) => record.keyId),
        repeat: 2,
        mode: 'progressive',
        syncState: 'synchronized',
        provenanceState: 'attached',
        phaseOrigin: 0,
        originalEndExclusive: 10,
        visibleRanges: [{ start: 0, endExclusive: 10 }],
        frameOverrides: [],
      }],
      selectedKeyId: records[0].keyId,
      selectedAppFrame: 0,
      cursorAppFrame: 0,
      semanticDelta: {
        kind: 'play-script',
        affectedStartAppFrame: 0,
        affectedEndAppFrame: 4,
        expectedLayerCapacity: carriedRotoPhysical(launch.data).capacity,
        // 43.4 defect 1: the play-script expected end is the child document
        // capacity (the D-25/Q4 parent-end fold), never the stale
        // main-editor display outFrame.
        expectedLayerEndExclusive: carriedRotoPhysical(launch.data).capacity,
        proposedRecords: records,
        freshKeyIds: records.map((record) => record.keyId),
      },
    });

    expect(result.ok ? null : result.error).toBeNull();
    expect(result).toMatchObject({
      ok: true,
      operationId: 'fresh-progressive-play-script',
      operationKind: 'play-script',
      appliedFrameCount: 5,
    });
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toMatchObject({
      selectedKeyId: records[0].keyId,
      cursorAppFrame: 0,
      background: rotoBackground,
      loopClips: [expect.objectContaining({
        placementStart: 0,
        sourceKeyIds: records.map((record) => record.keyId),
        repeat: 2,
        mode: 'progressive',
      })],
    });
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
    open.mockRestore();
  });

  it('applies a still payload at the start frame and returns operation-matched success', async () => {
    mockLayers([physicLayer()]);

    const result = await applyPhysicPaintPayload(applyCanvasPayload({ operationId: 'apply-still-1' }));

    expect(result).toMatchObject({
      ok: true,
      operationId: 'apply-still-1',
      kind: 'apply-canvas',
      layerId: 'phys-layer-1',
      startFrame: 8,
      appliedFrameCount: 1,
    });
    expect(physicPaintStore.getFrame('phys-layer-1', TEST_TRACK_ID, 8)?.frameIndex).toBe(0);
    expect(physicPaintStore.getFrame('phys-layer-1', TEST_TRACK_ID, 9)).toBeNull();
  });

  it('applies explicit Roto background metadata from standalone saves into the parent app store', async () => {
    mockLayers([physicLayer()]);

    const result = await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'apply-still-explicit-bg',
      rotoBackground: { background: 'canvas2', grainStrength: 0.65 },
    }));

    expect(result).toMatchObject({ ok: true, operationId: 'apply-still-explicit-bg' });
    expect(physicPaintStore.getRotoBackgroundMetadata('phys-layer-1', TEST_TRACK_ID)).toEqual({ background: 'canvas2', grainStrength: 0.65 });
  });

  it('publishes generated Roto cache and settings through close/apply for parent preview/export', async () => {
    mockLayers([physicLayer()]);

    const first = await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'apply-close-real-1',
      startFrame: 1,
      renderedFrame: makeFrame(0, 1),
    }));
    const second = await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'apply-close-real-4',
      startFrame: 4,
      renderedFrame: makeFrame(0, 4),
      closeWindowAfterApply: true,
    }));
    physicPaintStore.setRotoInterpolationSettings('phys-layer-1', TEST_TRACK_ID, { enabled: true, inBetweenCount: 2, mode: 'duplicate', deform: 0, position: 0 });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(physicPaintStore.getRotoFrame('phys-layer-1', TEST_TRACK_ID, 2)).toEqual(expect.objectContaining({ appFrame: 2, source: 'generated-interpolation' }));
    expect(physicPaintStore.getRotoFrame('phys-layer-1', TEST_TRACK_ID, 3)).toEqual(expect.objectContaining({ appFrame: 3, source: 'generated-interpolation' }));
    const projection = physicPaintStore.extractRuntimeStateForDocument('phys-layer-1', TEST_TRACK_ID);
    expect(projection.rotoPhysical).toBeNull();
    expect(Array.from(projection.frames.keys()).sort((a, b) => a - b)).toEqual([1, 4]);
    expect(physicPaintStore.getRotoInterpolationSettings('phys-layer-1', TEST_TRACK_ID)).toEqual({ enabled: true, inBetweenCount: 2, mode: 'duplicate', deform: 0, position: 0, rotation: 0, scale: 0 });
  });

  it('syncs metadata-only Roto interpolation settings from standalone into parent preview/export state', async () => {
    mockLayers([physicLayer()]);
    await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'apply-roto-real-0',
      startFrame: 0,
      renderedFrame: makeFrame(0, 0),
    }));
    await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'apply-roto-real-1',
      startFrame: 1,
      renderedFrame: makeFrame(0, 1),
    }));
    await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'apply-roto-real-2',
      startFrame: 2,
      renderedFrame: makeFrame(0, 2),
    }));

    const result = await applyPhysicPaintPayload({
      kind: 'update-roto-interpolation-settings',
      trackId: TEST_TRACK_ID,
      operationId: 'sync-roto-interpolation-1',
      layerId: 'phys-layer-1',
      startFrame: 1,
      settings: { enabled: true, inBetweenCount: 3, mode: 'duplicate', deform: 0, position: 0 },
    });

    expect(result).toMatchObject({ ok: true, kind: 'update-roto-interpolation-settings', appliedFrameCount: 6 });
    expect(physicPaintStore.getRotoInterpolationSettings('phys-layer-1', TEST_TRACK_ID)).toEqual({ enabled: true, inBetweenCount: 3, mode: 'duplicate', deform: 0, position: 0, rotation: 0, scale: 0 });
    expect(physicPaintStore.getRotoFrame('phys-layer-1', TEST_TRACK_ID, 8)).toEqual(expect.objectContaining({
      appFrame: 8,
      source: 'real-key',
      sourceFrame: 2,
      bytes: makeFrame(0, 2).bytes,
    }));
    expect(physicPaintStore.getRotoFrame('phys-layer-1', TEST_TRACK_ID, 9)).toBeNull();
    const projection = physicPaintStore.extractRuntimeStateForDocument('phys-layer-1', TEST_TRACK_ID);
    expect(projection.rotoPhysical).toBeNull();
    expect(Array.from(projection.frames.keys()).sort((a, b) => a - b)).toEqual([0, 1, 2]);
    expect(physicPaintStore.getRotoInterpolationSettings('phys-layer-1', TEST_TRACK_ID)).toEqual({ enabled: true, inBetweenCount: 3, mode: 'duplicate', deform: 0, position: 0, rotation: 0, scale: 0 });
  });

  it('updates an existing projected real key by durable source identity when its source number is a generated display', async () => {
    mockLayers([physicLayer()]);
    physicPaintStore.upsertRealRotoKeyFrame('phys-layer-1', TEST_TRACK_ID, 0, makeFrame(0, 0));
    physicPaintStore.upsertRealRotoKeyFrame('phys-layer-1', TEST_TRACK_ID, 1, makeFrame(0, 1));
    physicPaintStore.setRotoInterpolationSettings('phys-layer-1', TEST_TRACK_ID, {
      enabled: true,
      inBetweenCount: 2,
      mode: 'duplicate',
      deform: 0,
      position: 0,
    });
    const updatedPaint = testWebpBytes('projected-source-update');

    expect(physicPaintStore.getRotoFrame('phys-layer-1', TEST_TRACK_ID, 1)).toEqual(expect.objectContaining({
      appFrame: 1,
      source: 'generated-interpolation',
    }));
    expect(physicPaintStore.getRotoFrame('phys-layer-1', TEST_TRACK_ID, 3)).toEqual(expect.objectContaining({
      appFrame: 3,
      source: 'real-key',
      sourceFrame: 1,
    }));

    const result = await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'update-projected-real-source',
      startFrame: 1,
      sourceFrame: 1,
      displayFrame: 3,
      renderedFrame: {
        ...makeFrame(0, 1),
        bytes: updatedPaint,
        source: 'real-key',
      },
      rotoInterpolationSettings: physicPaintStore.getRotoInterpolationSettings('phys-layer-1', TEST_TRACK_ID),
    }));

    expect(result).toMatchObject({
      ok: true,
      operationId: 'update-projected-real-source',
      startFrame: 1,
      appliedFrameCount: 1,
    });
    expect(physicPaintStore.getRotoFrame('phys-layer-1', TEST_TRACK_ID, 3)).toEqual(expect.objectContaining({
      source: 'real-key',
      sourceFrame: 1,
      bytes: updatedPaint,
    }));
  });

  it('36.12 D-16 rejects generated interpolation apply-canvas targets before store mutation', async () => {
    mockLayers([physicLayer()]);
    physicPaintStore.upsertRealRotoKeyFrame('phys-layer-1', TEST_TRACK_ID, 12, makeFrame(0, 12));
    physicPaintStore.replaceGeneratedRotoCache('phys-layer-1', TEST_TRACK_ID, [{
      ...makeFrame(1, 13),
      source: 'generated-interpolation',
      nearestRealKeyFrame: 12,
    }], {
      enabled: true,
      inBetweenCount: 1,
      mode: 'blend',
      deform: 20,
      position: 30,
    });
    const applyCanvas = vi.spyOn(physicPaintStore, 'applyCanvas');

    const result = await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'apply-generated-roto-target',
      startFrame: 13,
      renderedFrame: makeFrame(0, 13),
    }));

    expect(result).toMatchObject({
      ok: false,
      operationId: 'apply-generated-roto-target',
      appliedFrameCount: 0,
      error: 'Generated frame 13 is render-only. Use timeline navigation or playback; edit a real Roto key to paint.',
    });
    expect(applyCanvas).not.toHaveBeenCalled();
    expect(physicPaintStore.getRotoCacheFrames('phys-layer-1', TEST_TRACK_ID)).toEqual(expect.arrayContaining([
      expect.objectContaining({ appFrame: 13, source: 'generated-interpolation' }),
    ]));
  });





  it('fails closed for unknown and non-physic-paint target layers', async () => {
    mockLayers([physicLayer({ id: 'paint-layer', type: 'paint', source: { type: 'paint', layerId: 'paint-layer' } })]);

    const unknown = await applyPhysicPaintPayload(applyCanvasPayload({ layerId: 'missing-layer' }));
    const wrongType = await applyPhysicPaintPayload(applyCanvasPayload({ layerId: 'paint-layer' }));

    expect(unknown.ok).toBe(false);
    expect(unknown.error).toContain('Unknown');
    expect(wrongType.ok).toBe(false);
    expect(wrongType.error).toContain('Unknown');
    expect(physicPaintStore.hasOutput('missing-layer', TEST_TRACK_ID)).toBe(false);
    expect(physicPaintStore.hasOutput('paint-layer', TEST_TRACK_ID)).toBe(false);
  });

  it('accepts hydrated physic-paint layers whose runtime source id falls back to the layer id', async () => {
    const hydratedLayer = physicLayer({
      id: 'hydrated-runtime-layer',
      source: { type: 'physic-paint' } as Layer['source'],
    });
    mockLayers([hydratedLayer]);

    const result = await applyPhysicPaintPayload(applyCanvasPayload({
      operationId: 'hydrated-runtime-fallback-op',
      layerId: 'hydrated-runtime-layer',
    }));

    expect(result).toMatchObject({
      ok: true,
      operationId: 'hydrated-runtime-fallback-op',
      layerId: 'hydrated-runtime-layer',
      appliedFrameCount: 1,
    });
    expect(physicPaintStore.getFrame('hydrated-runtime-layer', TEST_TRACK_ID, 8)?.bytes).toBeInstanceOf(Uint8Array);
  });


  it('persists and hydrates physic-paint source layer ids for apply validation', async () => {
    const layer = physicLayer({ id: 'hydrated-phys-layer', source: { type: 'physic-paint', layerId: 'hydrated-phys-layer' } });
    sequenceStore.sequences.value = [];
    sequenceStore.add({
      id: 'seq-physic-paint',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Physics paint sequence',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 24,
    });
    // v1.0: layer creation registers exactly one document (AddFxMenu hook).
    registerTrackDocument('hydrated-phys-layer');

    physicPaintStore.applyCanvas(applyCanvasPayload({ layerId: 'hydrated-phys-layer', startFrame: 12, renderedFrame: makeFrame(0, 12) }) as Extract<PhysicPaintApplyPayload, { kind: 'apply-canvas' }>);

    const serialized = projectStore.buildMceProject();
    const serializedLayer = serialized.sequences[0].layers?.[0];
    expect(serializedLayer?.source).toMatchObject({
      type: 'physic-paint',
      layer_id: 'hydrated-phys-layer',
    });
    // v1.0: the legacy carrier is gone; the runtime frame travels through the document.
    expect(('physic_paint_' + 'outputs') in serialized).toBe(false);

    // v1.0 round-trip: project runtime → document (before closeProject wipes
    // the stores), then hydrate document → runtime after open. The hydrate
    // carrier is per-track (trackId → appFrame → frame) since 46-02.
    const document = serializeRuntimeIntoDocument('hydrated-phys-layer');
    const frames = physicPaintStore.getFrames('hydrated-phys-layer', TEST_TRACK_ID);
    const loadedDocuments = new Map([['hydrated-phys-layer', {
      document,
      frames: new Map([[TEST_TRACK_ID, frames]]),
      cacheLocations: new Map(),
    }]]);

    projectStore.closeProject();
    projectStore.hydrateFromMce(serialized, '/tmp/efx-physic-paint-test', loadedDocuments);
    const hydratedLayer = sequenceStore.sequences.peek()[0]?.layers[0];
    expect(hydratedLayer?.source).toEqual({ type: 'physic-paint', layerId: 'hydrated-phys-layer' });
    expect(physicPaintStore.getFrame('hydrated-phys-layer', TEST_TRACK_ID, 12)?.bytes).toBeInstanceOf(Uint8Array);

    mockLayers([hydratedLayer as Layer]);
    const result = await applyPhysicPaintPayload(applyCanvasPayload({ operationId: 'apply-still-hydrated', layerId: 'hydrated-phys-layer' }));

    expect(result.ok).toBe(true);
    expect(result).toMatchObject({
      operationId: 'apply-still-hydrated',
      layerId: 'hydrated-phys-layer',
      appliedFrameCount: 1,
    });
  });

  it('rejects engine internals before store mutation', async () => {
    mockLayers([physicLayer()]);
    const applyCanvas = vi.spyOn(physicPaintStore, 'applyCanvas');

    const result = await applyPhysicPaintPayload({ ...applyCanvasPayload(), engine: {} });

    expect(result.ok).toBe(false);
    expect(result.error).toContain('Invalid');
    expect(applyCanvas).not.toHaveBeenCalled();
  });

  it('deduplicates duplicate successful delivery for the same operation id', async () => {
    mockLayers([physicLayer()]);
    const applyCanvas = vi.spyOn(physicPaintStore, 'applyCanvas');
    const payload = applyCanvasPayload({ operationId: 'dedupe-op' });

    const first = await applyPhysicPaintPayload(payload);
    const second = await applyPhysicPaintPayload(payload);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.appliedFrameCount).toBe(1);
    expect(applyCanvas).toHaveBeenCalledTimes(1);
  });

  it.skip('closes the native physics paint window from the main apply listener after close-save payload succeeds', async () => {
    vi.resetModules();
    let listener: ((event: { payload: unknown }) => Promise<void>) | undefined;
    const emit = vi.fn().mockResolvedValue(undefined);
    const emitTo = vi.fn().mockResolvedValue(undefined);
    const destroy = vi.fn().mockResolvedValue(undefined);
    vi.doMock('@tauri-apps/api/core', () => ({ isTauri: () => true }));
    vi.doMock('@tauri-apps/api/event', () => ({
      listen: vi.fn(async (_event: string, handler: (event: { payload: unknown }) => Promise<void>) => {
        listener = handler;
        return vi.fn();
      }),
      emit,
      emitTo,
    }));
    vi.doMock('@tauri-apps/api/window', () => ({
      Window: { getByLabel: vi.fn(async () => ({ destroy })) },
    }));
    Object.defineProperty(window, '__TAURI_INTERNALS__', { value: {}, configurable: true });
    const [{ layerStore: dynamicLayerStore }, { physicPaintStore: dynamicPhysicPaintStore }, { installPhysicPaintApplyListener: installListener }] = await Promise.all([
      import('../stores/layerStore'),
      import('../stores/physicPaintStore'),
      import('./physicPaintBridge'),
    ]);
    dynamicPhysicPaintStore.reset();
    vi.spyOn(dynamicLayerStore.layers, 'peek').mockReturnValue([physicLayer()]);
    vi.spyOn(dynamicLayerStore.overlayLayers, 'peek').mockReturnValue([]);

    await installListener();
    await listener?.({ payload: applyCanvasPayload({ operationId: 'close-save-op', closeWindowAfterApply: true }) });

    expect(emitTo).toHaveBeenCalledWith('efx-physic-paint', PHYSIC_PAINT_APPLY_RESULT_EVENT, expect.objectContaining({ ok: true, operationId: 'close-save-op' }));
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it('installs browser fallback listener that dispatches exactly one apply-result event', async () => {
    mockLayers([physicLayer()]);
    let listener: ((event: CustomEvent) => void) | undefined;
    vi.spyOn(window, 'addEventListener').mockImplementation((event, cb) => {
      if (event === PHYSIC_PAINT_APPLY_EVENT) listener = cb as (event: CustomEvent) => void;
    });
    const remove = vi.spyOn(window, 'removeEventListener');
    const dispatch = vi.spyOn(window, 'dispatchEvent').mockReturnValue(true);

    const cleanup = await installPhysicPaintApplyListener();
    listener?.(new CustomEvent(PHYSIC_PAINT_APPLY_EVENT, { detail: applyCanvasPayload({ operationId: 'listener-op' }) }));
    // The fallback listener applies through the asynchronous prepared-payload seam.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(dispatch).toHaveBeenCalledTimes(1);
    const resultEvent = dispatch.mock.calls[0][0] as CustomEvent;
    expect(resultEvent.type).toBe(PHYSIC_PAINT_APPLY_RESULT_EVENT);
    expect(resultEvent.detail).toMatchObject({
      ok: true,
      operationId: 'listener-op',
      kind: 'apply-canvas',
      layerId: 'phys-layer-1',
      startFrame: 8,
      appliedFrameCount: 1,
    });

    cleanup();
    expect(remove).toHaveBeenCalledWith(PHYSIC_PAINT_APPLY_EVENT, expect.any(Function));
    expect(remove).toHaveBeenCalledWith('message', expect.any(Function));
  });

  it('replies to browser fallback postMessage apply payloads through the child source', async () => {
    mockLayers([physicLayer()]);
    let listener: ((event: MessageEvent) => void) | undefined;
    const child = { postMessage: vi.fn() };
    vi.spyOn(window, 'addEventListener').mockImplementation((event, cb) => {
      if (event === 'message') listener = cb as (event: MessageEvent) => void;
    });
    const dispatch = vi.spyOn(window, 'dispatchEvent').mockReturnValue(true);

    await installPhysicPaintApplyListener();
    listener?.({
      origin: 'http://localhost:1420',
      data: { type: PHYSIC_PAINT_APPLY_EVENT, payload: applyCanvasPayload({ operationId: 'message-op' }) },
      source: child as unknown as MessageEventSource,
    } as MessageEvent);
    // The fallback listener applies through the asynchronous prepared-payload seam.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(child.postMessage).toHaveBeenCalledWith({
      type: PHYSIC_PAINT_APPLY_RESULT_EVENT,
      payload: expect.objectContaining({ ok: true, operationId: 'message-op', appliedFrameCount: 1 }),
    }, 'http://localhost:1420');
  });


  it('omits invalid fps so the standalone route can use its internal fallback', async () => {
    const focus = vi.fn();
    const open = vi.spyOn(window, 'open').mockReturnValue({ focus } as unknown as Window);

    const result = await openPhysicPaintCanvas({ layer: physicLayer(), frame: 4, fps: 0 });

    expect(result.ok).toBe(true);
    const url = String(open.mock.calls[0][0]);
    const parsed = new URL(url, 'http://localhost:1420');
    const context = JSON.parse(decodeURIComponent(parsed.searchParams.get('context') ?? ''));
    expect(context.fps).toBeUndefined();
    open.mockRestore();
  });

  it('handles valid D-26 frame-sync messages by seeking and ensuring visibility', async () => {
    const seek = vi.spyOn(timelineStore, 'seek');
    const ensureFrameVisible = vi.spyOn(timelineStore, 'ensureFrameVisible');

    const handled = handlePhysicPaintFrameSyncMessage({ type: 'physic-paint:seek-frame', frame: 12 });

    expect(handled).toBe(true);
    expect(seek).toHaveBeenCalledWith(12);
    expect(ensureFrameVisible).toHaveBeenCalledWith(12);
  });

  it('rejects invalid D-26 frame-sync frames before mutating the timeline', async () => {
    const seek = vi.spyOn(timelineStore, 'seek');
    const ensureFrameVisible = vi.spyOn(timelineStore, 'ensureFrameVisible');

    for (const frame of [undefined, -1, 1.5, Infinity, '12']) {
      expect(handlePhysicPaintFrameSyncMessage({ type: 'physic-paint:seek-frame', frame })).toBe(false);
    }
    expect(handlePhysicPaintFrameSyncMessage({ type: 'other', frame: 12 })).toBe(false);

    expect(seek).not.toHaveBeenCalled();
    expect(ensureFrameVisible).not.toHaveBeenCalled();
  });

  it('settles displayFrame onto the Studio-synced cursor when the launch gate clears (52.1 close-stale)', () => {
    // The child frame-sync seeks only currentFrame (the playhead); the main
    // Preview renders displayFrame. Clearing the launch gate (Studio closed)
    // must settle the render frame onto the synced cursor — otherwise the
    // canvas keeps drawing the pre-session frame until the next scrub.
    handlePhysicPaintFrameSyncMessage({ type: 'physic-paint:seek-frame', frame: 3 });
    expect(timelineStore.currentFrame.value).toBe(3);
    expect(timelineStore.displayFrame.value).not.toBe(3);

    deactivatePhysicPaintLaunch();

    expect(timelineStore.displayFrame.value).toBe(3);
    expect(physicPaintLaunchActive.value).toBe(false);
  });

  it('installs a browser message listener for D-26 frame sync and removes it on cleanup', async () => {
    let listener: ((event: MessageEvent) => void) | undefined;
    vi.spyOn(window, 'addEventListener').mockImplementation((event, cb) => {
      if (event === 'message') listener = cb as (event: MessageEvent) => void;
    });
    const remove = vi.spyOn(window, 'removeEventListener');
    const seek = vi.spyOn(timelineStore, 'seek');
    const ensureFrameVisible = vi.spyOn(timelineStore, 'ensureFrameVisible');

    const cleanup = await installPhysicPaintFrameSyncListener(window);
    listener?.(new MessageEvent('message', { data: { type: 'physic-paint:seek-frame', frame: 7 } }));

    expect(seek).toHaveBeenCalledWith(7);
    expect(ensureFrameVisible).toHaveBeenCalledWith(7);

    cleanup();
    expect(remove).toHaveBeenCalledWith('message', expect.any(Function));
  });

  it('installs a Tauri listen branch for D-26 frame sync in native runtime', async () => {
    let handler: ((event: { payload: unknown }) => unknown) | undefined;
    const unlisten = vi.fn();
    vi.doMock('@tauri-apps/api/event', () => ({
      listen: vi.fn(async (eventName: string, cb: (event: { payload: unknown }) => unknown) => {
        if (eventName === 'physic-paint:seek-frame') handler = cb;
        return unlisten;
      }),
    }));
    Object.defineProperty(window, '__TAURI_INTERNALS__', { value: {}, configurable: true });
    try {
      const add = vi.spyOn(window, 'addEventListener');
      const seek = vi.spyOn(timelineStore, 'seek');
      const ensureFrameVisible = vi.spyOn(timelineStore, 'ensureFrameVisible');

      const cleanup = await installPhysicPaintFrameSyncListener(window);
      handler?.({ payload: { type: 'physic-paint:seek-frame', frame: 9 } });

      expect(seek).toHaveBeenCalledWith(9);
      expect(ensureFrameVisible).toHaveBeenCalledWith(9);
      expect(add).not.toHaveBeenCalledWith('message', expect.any(Function));

      cleanup();
      expect(unlisten).toHaveBeenCalledTimes(1);
    } finally {
      delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
      vi.doUnmock('@tauri-apps/api/event');
    }
  });
});

describe('public Physics Paint transport cleanup', async () => {
  it('exposes only generic Physics Paint transport after the local Loop Clip cutover', async () => {
    const bridge = await import('./physicPaintBridge') as Record<string, unknown>;
    const transport = await import('../components/physic-paint/bridge/physicsPaintBridgeTransport') as Record<string, unknown>;
    const parentBridge = await import('../components/physic-paint/bridge/usePhysicsPaintParentBridge') as Record<string, unknown>;
    const types = await import('../types/physicPaint') as Record<string, unknown>;

    expect(bridge.openPhysicPaintCanvas).toBeTypeOf('function');
    expect(transport.sendPhysicPaintApplyPayload).toBeTypeOf('function');

    for (const name of [
      'PHYSIC_PAINT_OPEN_LOOP_EDIT_EVENT',
      'PHYSIC_PAINT_LOOP_OPERATION_REQUEST_EVENT',
      'PHYSIC_PAINT_LOOP_OPERATION_RESULT_EVENT',
      'openPhysicPaintLoopEdit',
      'requestPhysicPaintLoopOperation',
    ]) expect(name in bridge).toBe(false);

    for (const name of [
      'sendPhysicPaintOpenLoopEdit',
      'sendPhysicPaintLoopOperationRequest',
      'sendPhysicPaintLoopOperationResult',
    ]) expect(name in transport).toBe(false);

    for (const name of [
      'usePhysicsPaintOpenLoopEditBridge',
      'usePhysicsPaintLoopOperationBridge',
      'createPhysicsPaintLoopOperationRequestHandler',
    ]) expect(name in parentBridge).toBe(false);

    for (const name of [
      'isPhysicPaintOpenLoopEditRequest',
      'isPhysicPaintLoopOperationRequest',
      'isPhysicPaintLoopOperationResult',
    ]) expect(name in types).toBe(false);
  });
});

describe('Phase 43.2 parent-authoritative Group lifecycle proposals', async () => {
  const projectContextId = 'abababab-abab-4bab-8bab-abababababab';

  beforeEach(() => {
    physicPaintStore.reset();
    resetEfxPaintStore();
    registerTrackDocument('phys-layer-1');
    Object.defineProperty(globalThis, 'window', {
      value: {
        open: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    projectStore.closeProject();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      writable: true,
      configurable: true,
    });
  });

  async function lifecycleHarness(
    operationKind: 'delete-group-frame' | 'delete-group' | 'delete-rails' | 'regenerate-group' | 'detach-action-groups' | 'delete-action-groups',
    operationId: string,
  ) {
    const layer = physicLayer();
    mockLayers([layer]);
    projectStore.projectContextId.value = projectContextId;
    const records = [
      makePhysicalRecord('source-A', 0),
      makePhysicalRecord('source-B', 2),
      makePhysicalRecord('ordinary', 20),
    ];
    const groupOverrideRecords = [makePhysicalRecord('override-5', 5)];
    const interpolation = { enabled: true, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'group-1',
      placementStart: 0,
      sourceKeyIds: ['source-A', 'source-B'],
      repeat: 3 as const,
      mode: 'progressive' as const,
      scriptId: 'action-1',
      motion: { deformation: 0, position: 0 },
      overrideColor: null,
      syncState: 'modified' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 0,
      originalEndExclusive: 9,
      visibleRanges: [{ start: 0, endExclusive: 9 }],
      frameOverrides: [{ appFrame: 5, keyId: 'override-5' }],
    }];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 5,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, loopClips, ['source-B'], groupOverrideRecords),
      loopClips,
      incomingInterpolationBreakKeyIds: ['source-B'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 5 });
    if (!launch.ok) throw new Error(launch.error);
    const parentDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!parentDocument) throw new Error('Expected lifecycle document.');
    const current = Object.freeze({
      ...parentDocument,
      selectedKeyId: null,
      cursorAppFrame: 5,
    });
    const proposed = operationKind === 'delete-group-frame'
      ? proposePhysicPaintRotoDeleteGroupFrame({ document: current, groupId: 'group-1', appFrame: 5 })
      : operationKind === 'delete-group'
        ? proposePhysicPaintRotoDeleteGroup({ document: current, groupId: 'group-1' })
        : operationKind === 'regenerate-group'
          ? (() => {
              const regeneratedRecords = current.realKeyRecords.map((record) => (
                record.keyId === 'source-A' || record.keyId === 'source-B'
                  ? {
                      ...record,
                      payload: {
                        ...record.payload,
                        bytes: record.keyId === 'source-A'
                          ? OPAQUE_ONE_PIXEL_WEBP
                          : TRANSPARENT_ONE_PIXEL_WEBP,
                        width: 1,
                        height: 1,
                      },
                    }
                  : record
              ));
              const regeneratedDocument = {
                ...current,
                realKeyRecords: regeneratedRecords,
                revision: buildPhysicPaintRotoPhysicalRevision(
                  regeneratedRecords,
                  current.interpolation,
                  current.loopClips,
                  current.incomingInterpolationBreakKeyIds,
                  current.groupOverrideRecords,
                ),
              };
              const lifecycle = proposePhysicPaintRotoRegenerateGroup({
                document: regeneratedDocument,
                groupId: 'group-1',
                expectedActionRevision: 'action-revision-1',
                currentActionRevision: 'action-revision-1',
              });
              if (!lifecycle.ok) return lifecycle;
              return Object.freeze({
                ok: true as const,
                proposal: lifecycle.proposal,
                impact: Object.freeze({
                  ...lifecycle.impact,
                  previousRevision: current.revision,
                }),
              });
            })()
          : operationKind === 'delete-rails'
            ? proposePhysicPaintRotoDeleteRails({
                document: current,
                members: [
                  { kind: 'key-rail', firstKeyId: 'ordinary', keyIds: ['ordinary'] },
                ],
              })
            : proposePhysicPaintRotoActionGroupLifecycle({
                document: parentDocument,
                actionId: 'action-1',
                expectedActionRevision: 'action-revision-1',
                currentActionRevision: 'action-revision-1',
                mode: operationKind === 'detach-action-groups' ? 'detach' : 'delete',
              });
    if (!proposed.ok) throw new Error(proposed.reason);
    const leaseToken = acquirePhysicalLease(layer.id, projectContextId);
    const payload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationId,
      operationKind,
      leaseToken,
      layerId: layer.id,
      startFrame: current.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: current.revision,
      records: proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposed.proposal.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: proposed.proposal.interpolation.mode,
      loopClips: proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: proposed.proposal.selectedKeyId === null ? null : proposed.proposal.cursorAppFrame,
      cursorAppFrame: proposed.proposal.cursorAppFrame,
      semanticDelta: proposed.impact,
    };
    return { layer, parentDocument, current, proposed, payload, leaseToken };
  }

  async function selectionAuthorityHarness(input: {
    placementStart: number;
    repeat: 1 | 3;
    selectionKind: 'frame' | 'group-rail';
    operationId: string;
  }) {
    const layer = physicLayer();
    mockLayers([layer]);
    projectStore.projectContextId.value = projectContextId;
    const records = [
      makePhysicalRecord('source-A', 0),
      makePhysicalRecord('source-B', 2),
      makePhysicalRecord('ordinary', 20),
    ];
    const interpolation = { enabled: true, mode: 'duplicate' as const };
    const extentEnd = input.placementStart + 3 * input.repeat;
    const group = {
      loopId: 'group-1',
      placementStart: input.placementStart,
      sourceKeyIds: ['source-A', 'source-B'],
      repeat: input.repeat,
      mode: 'progressive' as const,
      scriptId: 'action-1',
      motion: { deformation: 0, position: 0 },
      overrideColor: null,
      syncState: 'synchronized' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: input.placementStart,
      originalEndExclusive: extentEnd,
      visibleRanges: [{ start: input.placementStart, endExclusive: extentEnd }],
      frameOverrides: [],
    };
    const loopClips = [group];
    const parentSeed = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 30,
      realKeyRecords: records,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, loopClips, ['source-B']),
      loopClips,
      incomingInterpolationBreakKeyIds: ['source-B'],
    });
    if (!parentSeed.ok) throw new Error(parentSeed.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);
    const parentDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!parentDocument) throw new Error('Expected parent Group authority document.');

    const targetFrame = input.selectionKind === 'frame'
      ? input.placementStart + (input.repeat === 1 ? 0 : 1)
      : input.placementStart;
    const childCursorAppFrame = input.selectionKind === 'group-rail' ? 20 : targetFrame;
    const childDocument = Object.freeze({
      ...parentDocument,
      selectedKeyId: null,
      cursorAppFrame: childCursorAppFrame,
    });
    const operationKind = input.selectionKind === 'group-rail'
      ? 'delete-group' as const
      : 'delete-group-frame' as const;
    const proposed = operationKind === 'delete-group'
      ? proposePhysicPaintRotoDeleteGroup({ document: childDocument, groupId: group.loopId })
      : proposePhysicPaintRotoDeleteGroupFrame({
          document: childDocument,
          groupId: group.loopId,
          appFrame: targetFrame,
        });
    if (!proposed.ok) throw new Error(proposed.reason);
    const leaseToken = acquirePhysicalLease(layer.id, projectContextId);
    const payload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationId: input.operationId,
      operationKind,
      leaseToken,
      layerId: layer.id,
      startFrame: targetFrame,
      cursorAppFrame: childCursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: childDocument.revision,
      records: proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: proposed.proposal.interpolation.mode,
      loopClips: proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: null,
      semanticDelta: proposed.impact,
    };
    return {
      layer,
      group,
      targetFrame,
      childCursorAppFrame,
      parentDocument,
      childDocument,
      proposed,
      leaseToken,
      payload,
    };
  }

  it.each([
    { placementStart: 0, repeat: 1 as const, selectionKind: 'frame' as const },
    { placementStart: 0, repeat: 3 as const, selectionKind: 'frame' as const },
    { placementStart: 8, repeat: 1 as const, selectionKind: 'frame' as const },
    { placementStart: 8, repeat: 3 as const, selectionKind: 'frame' as const },
    { placementStart: 0, repeat: 1 as const, selectionKind: 'group-rail' as const },
    { placementStart: 0, repeat: 3 as const, selectionKind: 'group-rail' as const },
    { placementStart: 8, repeat: 1 as const, selectionKind: 'group-rail' as const },
    { placementStart: 8, repeat: 3 as const, selectionKind: 'group-rail' as const },
  ])('accepts $selectionKind deletion with independent cursor authority at F$placementStart Repeat $repeat', async ({
    placementStart,
    repeat,
    selectionKind,
  }) => {
    const test = await selectionAuthorityHarness({
      placementStart,
      repeat,
      selectionKind,
      operationId: `selection-authority-${selectionKind}-${placementStart}-${repeat}`,
    });

    expect(test.parentDocument.revision).toBe(test.childDocument.revision);
    expect(buildPhysicPaintRotoProjectEquality(test.parentDocument)).not.toBe(
      buildPhysicPaintRotoProjectEquality(test.childDocument),
    );
    expect(test.parentDocument.loopClips[0]).toMatchObject({
      loopId: test.group.loopId,
      placementStart,
      repeat,
      phaseOrigin: placementStart,
      originalEndExclusive: placementStart + 3 * repeat,
    });
    expect(test.childDocument.selectedKeyId).toBeNull();
    expect(test.childDocument.cursorAppFrame).toBe(test.childCursorAppFrame);
    expect(test.payload.expectedRevision).toBe(test.parentDocument.revision);
    expect(physicPaintStore.isRotoPhysicalOperationAvailable(projectContextId, test.layer.id, TEST_TRACK_ID)).toBe(false);

    const result = await applyPhysicPaintPayload(test.payload as PhysicPaintApplyPayload);

    expect(result.ok).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)?.cursorAppFrame).toBe(test.childCursorAppFrame);
    if (selectionKind === 'frame' && repeat === 3) {
      // v2.0.1 UAT: a phase delete leaves an empty gap and keeps the rail
      // span — the source cycle is never contracted.
      expect(physicPaintStore.getRotoPhysicalLoopClips(test.layer.id, TEST_TRACK_ID)[0]).toMatchObject({
        loopId: test.group.loopId,
        placementStart,
        phaseOrigin: placementStart,
        originalEndExclusive: placementStart + 9,
      });
    }
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
    expect(physicPaintStore.isRotoPhysicalOperationAvailable(projectContextId, test.layer.id, TEST_TRACK_ID)).toBe(true);
  });

  it('restores the child-authoritative pre-delete cursor through Group Delete Undo', async () => {
    const test = await selectionAuthorityHarness({
      placementStart: 8,
      repeat: 3,
      selectionKind: 'group-rail',
      operationId: 'selection-authority-history-delete',
    });

    expect(test.parentDocument.cursorAppFrame).toBe(0);
    expect(test.childDocument.cursorAppFrame).toBe(20);

    const forward = await applyPhysicPaintPayload(test.payload as PhysicPaintApplyPayload);
    expect(forward.ok).toBe(true);
    if (!forward.ok || !('acceptedRevision' in forward)) throw new Error('Expected accepted Group deletion.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);

    const undoLease = acquirePhysicalLease(test.layer.id, projectContextId);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'selection-authority-history-undo',
      operationKind: 'undo',
      layerId: test.layer.id,
      leaseToken: undoLease,
      startFrame: test.childDocument.cursorAppFrame,
      launchOperationId: test.payload.launchOperationId,
      projectContextId,
      expectedRevision: test.proposed.proposal.revision,
      records: test.childDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: test.childDocument.interpolation.enabled,
      interpolationMode: test.childDocument.interpolation.mode,
      loopClips: test.childDocument.loopClips,
      incomingInterpolationBreakKeyIds: test.childDocument.incomingInterpolationBreakKeyIds,
      selectedKeyId: test.childDocument.selectedKeyId,
      selectedAppFrame: null,
      cursorAppFrame: test.childDocument.cursorAppFrame,
      historyProvenance: {
        historyCommandId: test.payload.operationId,
        historyDirection: 'undo',
        sourceRevision: test.proposed.proposal.revision,
        targetRevision: test.childDocument.revision,
      },
    });

    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.childDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);
  });

  it.each([
    { placementStart: 0, repeat: 1 as const, selectionKind: 'frame' as const },
    { placementStart: 0, repeat: 3 as const, selectionKind: 'frame' as const },
    { placementStart: 8, repeat: 1 as const, selectionKind: 'frame' as const },
    { placementStart: 8, repeat: 3 as const, selectionKind: 'frame' as const },
    { placementStart: 0, repeat: 1 as const, selectionKind: 'group-rail' as const },
    { placementStart: 0, repeat: 3 as const, selectionKind: 'group-rail' as const },
    { placementStart: 8, repeat: 1 as const, selectionKind: 'group-rail' as const },
    { placementStart: 8, repeat: 3 as const, selectionKind: 'group-rail' as const },
  ])('preserves rebuilt Key Spacing lifecycle and accepts $selectionKind deletion at F$placementStart Repeat $repeat', async ({
    placementStart,
    repeat,
    selectionKind,
  }) => {
    const initial = await selectionAuthorityHarness({
      placementStart,
      repeat,
      selectionKind,
      operationId: `spacing-matrix-unused-${selectionKind}-${placementStart}-${repeat}`,
    });
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(initial.leaseToken)).toBe(true);

    const spacingIntent = {
      kind: 'force-spacing' as const,
      emptyFrames: 2,
      selectedKeyId: null,
      scopeKeyIds: ['source-A', 'source-B'],
      linkedSourceSpacingScopes: [{
        sourceCycleId: getPhysicsPaintRotoSourceCycleId(['source-A', 'source-B']),
        sourceKeyIds: ['source-A', 'source-B'],
        selectedSourceKeyIds: ['source-A', 'source-B'],
      }],
    };
    const spacingResolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: initial.childDocument.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records: initial.childDocument.realKeyRecords,
      intent: spacingIntent,
      parentEndExclusive: initial.childDocument.capacity,
      capacity: initial.childDocument.capacity,
      interpolationEnabled: initial.childDocument.interpolation.enabled,
      loopClips: initial.childDocument.loopClips,
      incomingInterpolationBreakKeyIds: initial.childDocument.incomingInterpolationBreakKeyIds,
    });
    expect(
      spacingResolution.ok,
      spacingResolution.ok ? undefined : JSON.stringify(spacingResolution.failure),
    ).toBe(true);
    if (!spacingResolution.ok) throw new Error(spacingResolution.failure.text);
    const spacedRecords = initial.childDocument.realKeyRecords.map((record) => {
      const appFrame = spacingResolution.proposal.mapping.get(record.keyId) ?? record.appFrame;
      return {
        ...record,
        appFrame,
        payload: { ...record.payload, appFrame },
      };
    });
    const spacedLoopClips = spacingResolution.proposal.nextLoopClips ?? initial.childDocument.loopClips;
    const spacingLease = acquirePhysicalLease(initial.layer.id, projectContextId);
    const spacingPayload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationId: `spacing-matrix-${selectionKind}-${placementStart}-${repeat}`,
      operationKind: 'force-spacing' as const,
      intent: spacingIntent,
      leaseToken: spacingLease,
      layerId: initial.layer.id,
      startFrame: 20,
      launchOperationId: initial.payload.launchOperationId,
      projectContextId,
      expectedRevision: initial.parentDocument.revision,
      records: spacedRecords.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: initial.childDocument.interpolation.enabled,
      interpolationMode: initial.childDocument.interpolation.mode,
      loopClips: spacedLoopClips,
      incomingInterpolationBreakKeyIds: spacingResolution.proposal.nextIncomingInterpolationBreakKeyIds
        ?? initial.childDocument.incomingInterpolationBreakKeyIds,
      selectedKeyId: spacingResolution.proposal.selectedKeyId,
      selectedAppFrame: spacingResolution.proposal.selectedAppFrame,
      cursorAppFrame: 20,
      ...(spacingResolution.proposal.semanticDelta
        ? { semanticDelta: spacingResolution.proposal.semanticDelta }
        : {}),
    };

    expect(isPhysicPaintRotoPhysicalEditIntent(spacingIntent), JSON.stringify(spacingIntent)).toBe(true);
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(spacingPayload), JSON.stringify(spacingPayload)).toBe(true);
    const spacingResult = await applyPhysicPaintPayload(spacingPayload as PhysicPaintApplyPayload);
    expect(spacingResult.ok, JSON.stringify(spacingResult)).toBe(true);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(spacingLease)).toBe(true);
    const spacedParent = physicPaintStore.getRotoPhysicalDocument(initial.layer.id, TEST_TRACK_ID);
    if (!spacedParent) throw new Error('Expected accepted Key Spacing document.');
    expect(spacedParent.loopClips[0]).toMatchObject({
      loopId: initial.group.loopId,
      placementStart,
      repeat,
      phaseOrigin: placementStart,
      originalEndExclusive: placementStart + 4 * repeat,
      visibleRanges: [{ start: placementStart, endExclusive: placementStart + 4 * repeat }],
    });
    expect(spacedParent.selectedKeyId).toBeNull();
    expect(spacedParent.cursorAppFrame).toBe(20);

    const targetFrame = selectionKind === 'frame' ? placementStart + 1 : placementStart;
    const childAfterSpacing = Object.freeze({
      ...spacedParent,
      selectedKeyId: null,
      cursorAppFrame: selectionKind === 'frame' ? targetFrame : 20,
    });
    expect(childAfterSpacing.revision).toBe(spacedParent.revision);
    const deleteProposal = selectionKind === 'group-rail'
      ? proposePhysicPaintRotoDeleteGroup({ document: childAfterSpacing, groupId: initial.group.loopId })
      : proposePhysicPaintRotoDeleteGroupFrame({
          document: childAfterSpacing,
          groupId: initial.group.loopId,
          appFrame: targetFrame,
        });
    if (!deleteProposal.ok) throw new Error(deleteProposal.reason);
    const deleteLease = acquirePhysicalLease(initial.layer.id, projectContextId);
    const deletePayload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationId: `spacing-delete-${selectionKind}-${placementStart}-${repeat}`,
      operationKind: selectionKind === 'group-rail' ? 'delete-group' as const : 'delete-group-frame' as const,
      leaseToken: deleteLease,
      layerId: initial.layer.id,
      startFrame: targetFrame,
      cursorAppFrame: childAfterSpacing.cursorAppFrame,
      launchOperationId: initial.payload.launchOperationId,
      projectContextId,
      expectedRevision: spacedParent.revision,
      records: deleteProposal.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: deleteProposal.proposal.interpolation.enabled,
      interpolationMode: deleteProposal.proposal.interpolation.mode,
      loopClips: deleteProposal.proposal.loopClips,
      incomingInterpolationBreakKeyIds: deleteProposal.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: deleteProposal.proposal.selectedKeyId,
      selectedAppFrame: deleteProposal.proposal.selectedKeyId === null
        ? null
        : deleteProposal.proposal.cursorAppFrame,
      semanticDelta: deleteProposal.impact,
    };

    const deleteResult = await applyPhysicPaintPayload(deletePayload as PhysicPaintApplyPayload);
    expect(deleteResult.ok).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(initial.layer.id, TEST_TRACK_ID)).toEqual(deleteProposal.proposal);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(deleteLease)).toBe(true);
  });

  it('leaves a rejected nonzero Group lifecycle command immediately reusable with unchanged documents, revision, history authority, and lease scope', async () => {
    const test = await selectionAuthorityHarness({
      placementStart: 8,
      repeat: 3,
      selectionKind: 'group-rail',
      operationId: 'selection-authority-rejected',
    });
    const before = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
    const beforeVersion = physicPaintVersion.peek();

    const rejected = await applyPhysicPaintPayload({
      ...test.payload,
      expectedRevision: 'stale-selection-authority-revision',
    } as PhysicPaintApplyPayload);

    expect(rejected.ok).toBe(false);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(before);
    expect(physicPaintVersion.peek()).toBe(beforeVersion);
    expect(physicPaintStore.isRotoPhysicalOperationAvailable(projectContextId, test.layer.id, TEST_TRACK_ID)).toBe(false);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
    expect(physicPaintStore.isRotoPhysicalOperationAvailable(projectContextId, test.layer.id, TEST_TRACK_ID)).toBe(true);

    const retryLease = acquirePhysicalLease(test.layer.id, projectContextId);
    const accepted = await applyPhysicPaintPayload({
      ...test.payload,
      operationId: 'selection-authority-retry',
      leaseToken: retryLease,
    } as PhysicPaintApplyPayload);

    expect(accepted.ok).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)?.cursorAppFrame).toBe(test.childCursorAppFrame);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(retryLease)).toBe(true);
  });

  it.each([
    'delete-group-frame',
    'delete-group',
    'delete-rails',
    'regenerate-group',
    'detach-action-groups',
    'delete-action-groups',
  ] as const)('recomputes and publishes one exact %s candidate', async (operationKind) => {
    const test = await lifecycleHarness(operationKind, `lifecycle-accepted-${operationKind}`);
    const beforeVersion = physicPaintVersion.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    const result = await applyPhysicPaintPayload(test.payload as PhysicPaintApplyPayload);

    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(test.layer.id, TEST_TRACK_ID, test.proposed.proposal, test.leaseToken);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
    expect(physicPaintVersion.peek()).toBe(beforeVersion + 1);
  });

  it('recomputes every truly shared Group in one aggregate Regenerate publication', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    projectStore.projectContextId.value = projectContextId;
    const records = [
      makePhysicalRecord('source-A', 0),
      makePhysicalRecord('source-B', 2),
      makePhysicalRecord('ordinary', 20),
    ];
    const groupOverrideRecords = [
      makePhysicalRecord('override-5', 5),
      makePhysicalRecord('override-15', 15),
    ];
    const interpolation = { enabled: true, mode: 'duplicate' as const };
    const loopClips = [
      {
        loopId: 'group-1', placementStart: 0, sourceKeyIds: ['source-A', 'source-B'], repeat: 3 as const,
        mode: 'progressive' as const, scriptId: 'action-1', motion: { deformation: 0, position: 0 },
        overrideColor: null, syncState: 'modified' as const, provenanceState: 'attached' as const,
        phaseOrigin: 0, originalEndExclusive: 9, visibleRanges: [{ start: 0, endExclusive: 9 }],
        frameOverrides: [{ appFrame: 5, keyId: 'override-5' }],
      },
      {
        loopId: 'group-2', placementStart: 10, sourceKeyIds: ['source-A', 'source-B'], repeat: 2 as const,
        mode: 'static' as const, scriptId: 'action-1', motion: { deformation: 7, position: 3 },
        overrideColor: '#123456', syncState: 'modified' as const, provenanceState: 'attached' as const,
        phaseOrigin: 10, originalEndExclusive: 16, visibleRanges: [{ start: 10, endExclusive: 16 }],
        frameOverrides: [{ appFrame: 15, keyId: 'override-15' }],
      },
    ];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 5,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, loopClips, ['source-B'], groupOverrideRecords),
      loopClips,
      incomingInterpolationBreakKeyIds: ['source-B'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 5 });
    if (!launch.ok) throw new Error(launch.error);
    const current = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!current) throw new Error('Expected shared Group document.');
    const regeneratedRecords = current.realKeyRecords.map((record) => (
      record.keyId === 'source-A' || record.keyId === 'source-B'
        ? {
            ...record,
            payload: {
              ...record.payload,
              bytes: record.keyId === 'source-A' ? OPAQUE_ONE_PIXEL_WEBP : TRANSPARENT_ONE_PIXEL_WEBP,
              width: 1,
              height: 1,
            },
          }
        : record
    ));
    let proposalDocument: PhysicPaintRotoPhysicalDocument = {
      ...current,
      realKeyRecords: regeneratedRecords,
      revision: buildPhysicPaintRotoPhysicalRevision(
        regeneratedRecords,
        current.interpolation,
        current.loopClips,
        current.incomingInterpolationBreakKeyIds,
        current.groupOverrideRecords,
      ),
    };
    for (const groupId of ['group-1', 'group-2']) {
      const proposal = proposePhysicPaintRotoRegenerateGroup({
        document: proposalDocument,
        groupId,
        expectedActionRevision: 'action-revision-1',
        currentActionRevision: 'action-revision-1',
      });
      if (!proposal.ok) throw new Error(proposal.reason);
      proposalDocument = proposal.proposal;
    }
    const leaseToken = acquirePhysicalLease(layer.id, projectContextId);
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'shared-group-regenerate',
      operationKind: 'regenerate-group',
      leaseToken,
      layerId: layer.id,
      startFrame: 5,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: current.revision,
      records: proposalDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposalDocument.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposalDocument.interpolation.enabled,
      interpolationMode: proposalDocument.interpolation.mode,
      loopClips: proposalDocument.loopClips,
      incomingInterpolationBreakKeyIds: proposalDocument.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposalDocument.selectedKeyId,
      selectedAppFrame: null,
      cursorAppFrame: proposalDocument.cursorAppFrame,
      semanticDelta: {
        kind: 'regenerate-group',
        groupId: 'group-1',
        expectedActionRevision: 'action-revision-1',
        cleanupKeyIds: ['override-15', 'override-5'],
        previousRevision: current.revision,
        nextRevision: proposalDocument.revision,
      },
    });

    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(proposalDocument);
    expect(physicPaintStore.getRotoPhysicalLoopClips(layer.id, TEST_TRACK_ID)).toEqual([
      expect.objectContaining({
        loopId: 'group-1', mode: 'progressive', motion: { deformation: 0, position: 0 },
        overrideColor: null, syncState: 'synchronized', frameOverrides: [],
      }),
      expect.objectContaining({
        loopId: 'group-2', mode: 'static', motion: { deformation: 7, position: 3 },
        overrideColor: '#123456', syncState: 'synchronized', frameOverrides: [],
      }),
    ]);
  });

  it('restores and reapplies the complete Group deletion document through leased Undo and Redo', async () => {
    const test = await lifecycleHarness('delete-group', 'group-delete-history-matrix');
    const forward = await applyPhysicPaintPayload(test.payload as PhysicPaintApplyPayload);
    expect(forward.ok).toBe(true);
    if (!forward.ok || !('acceptedRevision' in forward)) throw new Error('Expected accepted Group deletion.');
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);

    const undoLease = acquirePhysicalLease(test.layer.id, projectContextId);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'group-delete-history-undo',
      operationKind: 'undo',
      layerId: test.layer.id,
      leaseToken: undoLease,
      startFrame: test.current.cursorAppFrame,
      launchOperationId: test.payload.launchOperationId,
      projectContextId,
      expectedRevision: test.proposed.proposal.revision,
      records: test.current.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (test.current.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: test.current.interpolation.enabled,
      interpolationMode: test.current.interpolation.mode,
      loopClips: test.current.loopClips,
      incomingInterpolationBreakKeyIds: test.current.incomingInterpolationBreakKeyIds,
      selectedKeyId: test.current.selectedKeyId,
      selectedAppFrame: test.current.selectedKeyId === null ? null : test.current.cursorAppFrame,
      cursorAppFrame: test.current.cursorAppFrame,
      historyProvenance: {
        historyCommandId: test.payload.operationId,
        historyDirection: 'undo',
        sourceRevision: test.proposed.proposal.revision,
        targetRevision: test.current.revision,
      },
    });
    expect(undo.ok).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.current);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);

    const redoLease = acquirePhysicalLease(test.layer.id, projectContextId);
    const redo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'group-delete-history-redo',
      operationKind: 'redo',
      layerId: test.layer.id,
      leaseToken: redoLease,
      startFrame: test.proposed.proposal.cursorAppFrame,
      launchOperationId: test.payload.launchOperationId,
      projectContextId,
      expectedRevision: test.current.revision,
      records: test.proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (test.proposed.proposal.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: test.proposed.proposal.interpolation.enabled,
      interpolationMode: test.proposed.proposal.interpolation.mode,
      loopClips: test.proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: test.proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: test.proposed.proposal.selectedKeyId,
      selectedAppFrame: test.proposed.proposal.selectedKeyId === null
        ? null
        : test.proposed.proposal.cursorAppFrame,
      cursorAppFrame: test.proposed.proposal.cursorAppFrame,
      historyProvenance: {
        historyCommandId: test.payload.operationId,
        historyDirection: 'redo',
        sourceRevision: test.current.revision,
        targetRevision: test.proposed.proposal.revision,
      },
    });
    expect(redo.ok).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(redoLease)).toBe(true);
  });

  it('delete-rails undo/redo restore the exact pre-delete selection set through the real bridge (G-43.6-2)', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    projectStore.projectContextId.value = projectContextId;
    sequenceStore.add({
      id: 'bridge-delete-rails-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge delete-rails authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('source-A', 0),
      makePhysicalRecord('source-B', 2),
      makePhysicalRecord('ordinary', 20),
    ];
    const interpolation = { enabled: true, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'group-1',
      placementStart: 0,
      sourceKeyIds: ['source-A', 'source-B'],
      repeat: 3 as const,
      mode: 'progressive' as const,
      scriptId: 'action-1',
      motion: { deformation: 0, position: 0 },
      overrideColor: null,
      syncState: 'modified' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 0,
      originalEndExclusive: 9,
      visibleRanges: [{ start: 0, endExclusive: 9 }],
      frameOverrides: [] as { appFrame: number; keyId: string }[],
    }];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'ordinary',
      cursorAppFrame: 20,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, loopClips, ['source-B'], []),
      loopClips,
      incomingInterpolationBreakKeyIds: ['source-B'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    // Launching on frame 20 installs 'ordinary' as the live parent selection
    // through the real launch path (createPhysicPaintLaunchContext selects the
    // key at the requested frame) — the pre-delete selection under test.
    const launch = await openPhysicPaintCanvas({ layer, frame: 20 });
    if (!launch.ok) throw new Error(launch.error);
    const seededDoc = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!seededDoc) throw new Error('Expected seeded physical document.');
    expect(seededDoc.selectedKeyId).toBe('ordinary');
    expect(seededDoc.cursorAppFrame).toBe(20);

    const proposed = proposePhysicPaintRotoDeleteRails({
      document: seededDoc,
      members: [{ kind: 'key-rail', firstKeyId: 'ordinary', keyIds: ['ordinary'] }],
    });
    expect(proposed.ok).toBe(true);
    if (!proposed.ok) throw new Error('Expected a delete-rails proposal.');
    // The POST-delete proposal selection must NOT become the before snapshot.
    expect(proposed.proposal.selectedKeyId).toBe('source-B');
    expect(proposed.proposal.cursorAppFrame).toBe(2);

    const leaseToken = acquirePhysicalLease(layer.id, projectContextId);
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'delete-rails-accepted',
      operationKind: 'delete-rails',
      leaseToken,
      layerId: layer.id,
      startFrame: 20,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: seededDoc.revision,
      records: proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposed.proposal.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: 'duplicate',
      loopClips: proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: proposed.proposal.cursorAppFrame,
      cursorAppFrame: proposed.proposal.cursorAppFrame,
      semanticDelta: proposed.impact,
    });
    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument) throw new Error('Expected accepted delete-rails document.');
    expect(acceptedDocument.selectedKeyId).toBe('source-B');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);

    const undoLease = acquirePhysicalLease(layer.id, projectContextId);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'undo-delete-rails-accepted',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: undoLease,
      startFrame: seededDoc.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: acceptedDocument.revision,
      records: seededDoc.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (seededDoc.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: seededDoc.interpolation.enabled,
      interpolationMode: 'duplicate',
      loopClips: seededDoc.loopClips,
      incomingInterpolationBreakKeyIds: seededDoc.incomingInterpolationBreakKeyIds,
      // The undo replay submits the TRUE pre-delete selection carried by the
      // history entry's before snapshot — G-43.6-2.
      selectedKeyId: seededDoc.selectedKeyId,
      selectedAppFrame: seededDoc.selectedKeyId === null ? null : seededDoc.cursorAppFrame,
      cursorAppFrame: seededDoc.cursorAppFrame,
      historyProvenance: {
        historyCommandId: 'delete-rails-accepted',
        historyDirection: 'undo',
        sourceRevision: acceptedDocument.revision,
        targetRevision: seededDoc.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(seededDoc);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);

    const redoLease = acquirePhysicalLease(layer.id, projectContextId);
    const redo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'redo-delete-rails-accepted',
      operationKind: 'redo',
      layerId: layer.id,
      leaseToken: redoLease,
      startFrame: acceptedDocument.cursorAppFrame,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: seededDoc.revision,
      records: acceptedDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (acceptedDocument.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: acceptedDocument.interpolation.enabled,
      interpolationMode: 'duplicate',
      loopClips: acceptedDocument.loopClips,
      incomingInterpolationBreakKeyIds: acceptedDocument.incomingInterpolationBreakKeyIds,
      selectedKeyId: acceptedDocument.selectedKeyId,
      selectedAppFrame: acceptedDocument.selectedKeyId === null ? null : acceptedDocument.cursorAppFrame,
      cursorAppFrame: acceptedDocument.cursorAppFrame,
      historyProvenance: {
        historyCommandId: 'delete-rails-accepted',
        historyDirection: 'redo',
        sourceRevision: seededDoc.revision,
        targetRevision: acceptedDocument.revision,
      },
    });
    expect(redo.ok, redo.ok ? undefined : redo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(acceptedDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(redoLease)).toBe(true);
  });

  it('records the child-captured pre-edit selection as the ledger before so an ordinary group-delete Undo survives a divergent parent mirror (studio-undo-replay-mismatch)', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    projectStore.projectContextId.value = projectContextId;
    sequenceStore.add({
      id: 'bridge-undo-replay-mismatch-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge undo replay target authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('key-A', 0),
      makePhysicalRecord('key-B', 2),
      makePhysicalRecord('key-C', 6),
      makePhysicalRecord('key-D', 8),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 30,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, [], []),
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    // Launching on frame 2 installs 'key-B'@2 as the parent mirror's
    // selection — the authority the ledger used to read for the before snapshot.
    const launch = await openPhysicPaintCanvas({ layer, frame: 2 });
    if (!launch.ok) throw new Error(launch.error);
    const launchDocument = carriedRotoPhysical(launch.data);
    expect(launchDocument.selectedKeyId).toBe('key-B');
    expect(launchDocument.cursorAppFrame).toBe(2);

    // The child document navigated to 'key-A'@0 after launch, so its first
    // capture — and the history before entry the Undo replays — carry
    // 'key-A'@0 while the parent mirror still sits on 'key-B'@2: exactly the
    // live rejection (cursor 0 != 2 | selectedKeyId … != …).
    const intent = { kind: 'delete-key-group', keyIds: ['key-C', 'key-D'] } as const;
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records,
      intent,
      parentEndExclusive: launchDocument.capacity,
      capacity: launchDocument.capacity,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) throw new Error(resolution.failure.text);
    const proposal = resolution.proposal;
    const canonicalRecords = (proposal.nextRecords ?? proposal.orderedKeyIds.map((keyId) => {
      const current = records.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error('Missing canonical group-delete record.');
      return movePhysicalRecord(current, appFrame);
    })).map(({ kind: _kind, ...record }) => record);
    const canonicalLoopClips = proposal.nextLoopClips ?? [];
    const canonicalBreaks = proposal.nextIncomingInterpolationBreakKeyIds ?? [];
    const leaseToken = acquirePhysicalLease(layer.id, projectContextId);
    const forward = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'group-delete-undo-replay-mismatch',
      operationKind: 'delete-key-group',
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: proposal.selectedAppFrame ?? 0,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: launchDocument.revision,
      records: canonicalRecords,
      groupOverrideRecords: [],
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: canonicalLoopClips,
      incomingInterpolationBreakKeyIds: canonicalBreaks,
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      cursorAppFrame: proposal.selectedAppFrame ?? launchDocument.cursorAppFrame,
      // The child's captured pre-edit pair rides the forward payload.
      beforeSelectedKeyId: 'key-A',
      beforeCursorAppFrame: 0,
      ...(proposal.semanticDelta ? { semanticDelta: proposal.semanticDelta } : {}),
    });
    expect(forward.ok, forward.ok ? undefined : forward.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument) throw new Error('Expected an accepted group-delete document.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);

    // Undo replays the child history entry's before snapshot ('key-A'@0).
    // Without the captured-pair authority the ledger recorded the mirror's
    // 'key-B'@2 and this faithful replay was rejected with the reported
    // 'replay target snapshot does not match the original accepted command'.
    const undoLease = acquirePhysicalLease(layer.id, projectContextId);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'undo-group-delete-undo-replay-mismatch',
      operationKind: 'undo',
      layerId: layer.id,
      leaseToken: undoLease,
      startFrame: 0,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: acceptedDocument.revision,
      records: records.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: [],
      interpolationEnabled: false,
      interpolationMode: 'duplicate',
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: 'key-A',
      selectedAppFrame: 0,
      cursorAppFrame: 0,
      historyProvenance: {
        historyCommandId: 'group-delete-undo-replay-mismatch',
        historyDirection: 'undo',
        sourceRevision: acceptedDocument.revision,
        targetRevision: launchDocument.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    const restored = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    expect(restored?.selectedKeyId).toBe('key-A');
    expect(restored?.cursorAppFrame).toBe(0);
    expect(restored?.realKeyRecords).toEqual(records);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);
  });

  it('settles a Rust-committed referenced Action deletion exactly once with enriched history facts', async () => {
    const test = await lifecycleHarness('detach-action-groups', 'referenced-action-committed');
    const committed = {
      schemaVersion: 1 as const, state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174111', commandId: 'history-command-1', generation: 3,
      operationId: 'referenced-action-history-command-1', leaseToken: 'lease-authority-1', direction: 'forward' as const,
      mode: 'keep-groups' as const,
      authority: {
        projectContextId, layerId: test.layer.id, launchOperationId: test.payload.launchOperationId,
        actionId: 'action-1', expectedActionPresent: true, expectedActionRevision: 'action-revision-1',
        expectedPhysicalRevision: test.parentDocument.revision,
        expectedPhysicalHash: buildPhysicPaintRotoProjectEquality(test.parentDocument),
      },
      impactDigest: 'a'.repeat(64),
      retainedArtifact: {
        commandId: 'history-command-1', generation: 3, actionId: 'action-1',
        managedPath: 'scripts/action-1.efx-roto-script.json', originalRevision: 'action-revision-1', integritySha256: 'b'.repeat(64),
      },
      target: {
        physicalRevision: test.proposed.proposal.revision,
        physicalHash: buildPhysicPaintRotoProjectEquality(test.proposed.proposal),
        physicalDocument: test.proposed.proposal, selectedGroupId: null, cursorAppFrame: test.proposed.proposal.cursorAppFrame,
      },
    };
    if (!('actionId' in test.proposed.impact)) throw new Error('Expected Action lifecycle impact.');
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');
    const beforeVersion = physicPaintVersion.peek();

    const accepted = applyCommittedReferencedActionDeletion({ committed, impact: test.proposed.impact, before: test.parentDocument, leaseToken: test.leaseToken });
    const duplicate = applyCommittedReferencedActionDeletion({ committed, impact: test.proposed.impact, before: test.parentDocument, leaseToken: test.leaseToken });

    expect(accepted).toMatchObject({
      ok: true, settled: true,
      history: {
        commandId: 'history-command-1', generation: 3, direction: 'forward', mode: 'keep-groups',
        retainedArtifact: committed.retainedArtifact,
        before: { physicalRevision: test.parentDocument.revision },
        after: { physicalRevision: test.proposed.proposal.revision },
      },
    });
    expect(duplicate).toMatchObject({ ok: true, settled: false, history: accepted.ok ? accepted.history : undefined });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(physicPaintVersion.peek()).toBe(beforeVersion + 1);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
  });

  it('settles a committed referenced Action deletion in a Studio realm seeded from the launch context (quick 261230-gft follow-up)', async () => {
    const test = await lifecycleHarness('detach-action-groups', 'referenced-action-studio-seed');
    const committed = {
      schemaVersion: 1 as const, state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174211', commandId: 'history-command-studio-seed', generation: 4,
      operationId: 'referenced-action-history-command-studio-seed', leaseToken: 'lease-authority-studio-seed', direction: 'forward' as const,
      mode: 'keep-groups' as const,
      authority: {
        projectContextId, layerId: test.layer.id, launchOperationId: test.payload.launchOperationId,
        actionId: 'action-1', expectedActionPresent: true, expectedActionRevision: 'action-revision-1',
        expectedPhysicalRevision: test.parentDocument.revision,
        expectedPhysicalHash: buildPhysicPaintRotoProjectEquality(test.parentDocument),
      },
      impactDigest: 'a'.repeat(64),
      retainedArtifact: {
        commandId: 'history-command-studio-seed', generation: 4, actionId: 'action-1',
        managedPath: 'scripts/action-1.efx-roto-script.json', originalRevision: 'action-revision-1', integritySha256: 'b'.repeat(64),
      },
      target: {
        physicalRevision: test.proposed.proposal.revision,
        physicalHash: buildPhysicPaintRotoProjectEquality(test.proposed.proposal),
        physicalDocument: test.proposed.proposal, selectedGroupId: null, cursorAppFrame: test.proposed.proposal.cursorAppFrame,
      },
    };
    if (!('actionId' in test.proposed.impact)) throw new Error('Expected Action lifecycle impact.');

    // The fresh Studio realm boots with a module-init random projectContextId
    // and no active-launch entry — the committed settlement fails the stale
    // guard until the realm is seeded from its launch context.
    projectStore.projectContextId.value = 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd';
    const beforeSeed = applyCommittedReferencedActionDeletion({ committed, impact: test.proposed.impact, before: test.parentDocument, leaseToken: test.leaseToken });
    expect(beforeSeed).toMatchObject({ ok: false, reason: 'stale' });

    registerPhysicPaintStudioLaunchAuthority({
      operationId: test.payload.launchOperationId,
      layerId: test.layer.id,
      project: { contextId: projectContextId },
    } as never);
    expect(projectStore.projectContextId.peek()).toBe(projectContextId);

    const seeded = applyCommittedReferencedActionDeletion({ committed, impact: test.proposed.impact, before: test.parentDocument, leaseToken: test.leaseToken });
    expect(seeded).toMatchObject({ ok: true, settled: true });
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
  });

  it('accepts presentation drift for a committed deletion settlement only when flagged (quick 261230-gft follow-up)', async () => {
    const test = await lifecycleHarness('delete-action-groups', 'referenced-action-drift');
    if (!('actionId' in test.proposed.impact)) throw new Error('Expected Action lifecycle impact.');
    // Baseline: cursor sits on the source-A frame, so a post-commit selection
    // of that cleanup key is a legal presentation drift (the parser pins the
    // selected appFrame to the cursor).
    const baseBefore = { ...test.parentDocument, cursorAppFrame: 0 };
    const baseProposal = proposePhysicPaintRotoActionGroupLifecycle({
      document: baseBefore,
      actionId: 'action-1',
      expectedActionRevision: 'action-revision-1',
      currentActionRevision: 'action-revision-1',
      mode: 'delete',
    });
    if (!baseProposal.ok) throw new Error(baseProposal.reason);
    const committed = {
      schemaVersion: 1 as const, state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174311', commandId: 'history-command-drift', generation: 5,
      operationId: 'referenced-action-history-command-drift', leaseToken: 'lease-authority-drift', direction: 'forward' as const,
      mode: 'delete-action-and-groups' as const,
      authority: {
        projectContextId, layerId: test.layer.id, launchOperationId: test.payload.launchOperationId,
        actionId: 'action-1', expectedActionPresent: true, expectedActionRevision: 'action-revision-1',
        expectedPhysicalRevision: baseBefore.revision,
        expectedPhysicalHash: buildPhysicPaintRotoProjectEquality(baseBefore),
      },
      impactDigest: 'a'.repeat(64),
      retainedArtifact: {
        commandId: 'history-command-drift', generation: 5, actionId: 'action-1',
        managedPath: 'scripts/action-1.efx-roto-script.json', originalRevision: 'action-revision-1', integritySha256: 'b'.repeat(64),
      },
      target: {
        physicalRevision: baseProposal.proposal.revision,
        physicalHash: buildPhysicPaintRotoProjectEquality(baseProposal.proposal),
        physicalDocument: baseProposal.proposal, selectedGroupId: null, cursorAppFrame: baseProposal.proposal.cursorAppFrame,
      },
    };

    // Drift: the artist kept working after the failed settle, selected the
    // source-A key (content revision unchanged) and saved.
    const drifted = { ...baseBefore, selectedKeyId: 'source-A' };
    const installed = physicPaintStore.replaceRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID, drifted, test.leaseToken);
    if (!installed.ok) throw new Error(`drifted install failed: ${installed.error}`);
    const driftedCurrent = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
    if (!driftedCurrent) throw new Error('Expected drifted document.');

    const strict = applyCommittedReferencedActionDeletion({ committed, impact: baseProposal.impact, before: driftedCurrent, leaseToken: test.leaseToken });
    expect(strict).toMatchObject({ ok: false, reason: 'stale' });

    const accepted = applyCommittedReferencedActionDeletion({
      committed, impact: baseProposal.impact, before: driftedCurrent, leaseToken: test.leaseToken, acceptPresentationDrift: true,
    });
    expect(accepted).toMatchObject({ ok: true, settled: true });
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(baseProposal.proposal);
  });

  it('accepts presentation drift beyond cleanup selections when settling a committed deletion (quick 261230-gft follow-up 4)', async () => {
    const test = await lifecycleHarness('delete-action-groups', 'referenced-action-cursor-drift');
    if (!('actionId' in test.proposed.impact)) throw new Error('Expected Action lifecycle impact.');
    const baseBefore = { ...test.parentDocument, cursorAppFrame: 0 };
    const baseProposal = proposePhysicPaintRotoActionGroupLifecycle({
      document: baseBefore,
      actionId: 'action-1',
      expectedActionRevision: 'action-revision-1',
      currentActionRevision: 'action-revision-1',
      mode: 'delete',
    });
    if (!baseProposal.ok) throw new Error(baseProposal.reason);
    const committed = {
      schemaVersion: 1 as const, state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174312', commandId: 'history-command-cursor-drift', generation: 6,
      operationId: 'referenced-action-history-command-cursor-drift', leaseToken: 'lease-authority-cursor-drift', direction: 'forward' as const,
      mode: 'delete-action-and-groups' as const,
      authority: {
        projectContextId, layerId: test.layer.id, launchOperationId: test.payload.launchOperationId,
        actionId: 'action-1', expectedActionPresent: true, expectedActionRevision: 'action-revision-1',
        expectedPhysicalRevision: baseBefore.revision,
        expectedPhysicalHash: buildPhysicPaintRotoProjectEquality(baseBefore),
      },
      impactDigest: 'a'.repeat(64),
      retainedArtifact: {
        commandId: 'history-command-cursor-drift', generation: 6, actionId: 'action-1',
        managedPath: 'scripts/action-1.efx-roto-script.json', originalRevision: 'action-revision-1', integritySha256: 'b'.repeat(64),
      },
      target: {
        physicalRevision: baseProposal.proposal.revision,
        physicalHash: buildPhysicPaintRotoProjectEquality(baseProposal.proposal),
        physicalDocument: baseProposal.proposal, selectedGroupId: null, cursorAppFrame: baseProposal.proposal.cursorAppFrame,
      },
    };

    // Drift: the artist kept working after the failed settle, moved the cursor
    // to a SURVIVING key's frame and selected it (content revision unchanged)
    // and saved. The proposal rebuilt from this document keeps that selection,
    // so the committed target differs in presentation only.
    const surviving = baseProposal.proposal.realKeyRecords.find((record) => record.appFrame !== 0);
    if (!surviving) throw new Error('Expected a surviving record at a non-zero frame.');
    const drifted = { ...baseBefore, cursorAppFrame: surviving.appFrame, selectedKeyId: surviving.keyId };
    const installed = physicPaintStore.replaceRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID, drifted, test.leaseToken);
    if (!installed.ok) throw new Error(`drifted install failed: ${installed.error}`);
    const driftedCurrent = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
    if (!driftedCurrent) throw new Error('Expected drifted document.');
    if (driftedCurrent.revision !== baseBefore.revision) throw new Error('Expected presentation-only drift.');

    const strict = applyCommittedReferencedActionDeletion({ committed, impact: baseProposal.impact, before: driftedCurrent, leaseToken: test.leaseToken });
    expect(strict).toMatchObject({ ok: false, reason: 'stale' });

    const accepted = applyCommittedReferencedActionDeletion({
      committed, impact: baseProposal.impact, before: driftedCurrent, leaseToken: test.leaseToken, acceptPresentationDrift: true,
    });
    expect(accepted).toMatchObject({ ok: true, settled: true });
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(baseProposal.proposal);
  });

  it('re-reads the physical revision after a committed deletion settle replaces the document so Play Script stages with the fresh revision (quick 261230-gft follow-up 5)', async () => {
    const test = await lifecycleHarness('delete-action-groups', 'referenced-action-play-revision');
    if (!('actionId' in test.proposed.impact)) throw new Error('Expected Action lifecycle impact.');
    const committed = {
      schemaVersion: 1 as const, state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174321', commandId: 'history-command-play-revision', generation: 7,
      operationId: 'referenced-action-history-command-play-revision', leaseToken: 'lease-authority-play-revision', direction: 'forward' as const,
      mode: 'delete-action-and-groups' as const,
      authority: {
        projectContextId, layerId: test.layer.id, launchOperationId: test.payload.launchOperationId,
        actionId: 'action-1', expectedActionPresent: true, expectedActionRevision: 'action-revision-1',
        expectedPhysicalRevision: test.parentDocument.revision,
        expectedPhysicalHash: buildPhysicPaintRotoProjectEquality(test.parentDocument),
      },
      impactDigest: 'a'.repeat(64),
      retainedArtifact: {
        commandId: 'history-command-play-revision', generation: 7, actionId: 'action-1',
        managedPath: 'scripts/action-1.efx-roto-script.json', originalRevision: 'action-revision-1', integritySha256: 'b'.repeat(64),
      },
      target: {
        physicalRevision: test.proposed.proposal.revision,
        physicalHash: buildPhysicPaintRotoProjectEquality(test.proposed.proposal),
        physicalDocument: test.proposed.proposal, selectedGroupId: null, cursorAppFrame: test.proposed.proposal.cursorAppFrame,
      },
    };
    const authorityRequest = {
      operationId: 'play-script-authority',
      projectContextId,
      layerId: test.layer.id,
      canonicalStart: 5,
      trackId: TEST_TRACK_ID,
    };
    // Play Script capture point: the main realm's authority answer BEFORE the
    // settle replaced the Studio realm's document. This is the revision the
    // Play controller forwards as expectedRevision.
    const captured = getPhysicPaintRotoAuthority(authorityRequest);
    expect(captured.ok).toBe(true);
    expect(captured.physicalRevision).toBe(test.parentDocument.revision);

    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');
    const beforeEfxPaintVersion = efxPaintVersion.peek();
    const settled = applyCommittedReferencedActionDeletion({
      committed,
      impact: test.proposed.impact,
      before: test.parentDocument,
      leaseToken: test.leaseToken,
    });
    expect(settled).toMatchObject({ ok: true, settled: true });
    expect(replace).toHaveBeenCalledTimes(1);

    // Root cause: replaceRotoPhysicalDocument bumps physicPaintVersion only, so
    // the efxPaintVersion-arm document-sync push never fires and the main
    // realm's mirror keeps the pre-settle revision.
    expect(efxPaintVersion.peek()).toBe(beforeEfxPaintVersion);
    const liveDocument = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
    expect(liveDocument?.revision).toBe(test.proposed.proposal.revision);

    // Without the refresh the staging gate compares the captured authority
    // revision with the live document revision — strict mismatch, refused.
    expect(captured.physicalRevision).not.toBe(liveDocument?.revision);

    // After the settle pushes the document sync, Play Script confirm re-reads
    // the authority: physicalRevision now equals the live document revision,
    // the exact comparison the coordinator's staging gate performs.
    const refreshed = getPhysicPaintRotoAuthority(authorityRequest);
    expect(refreshed.ok).toBe(true);
    expect(refreshed.physicalRevision).toBe(liveDocument?.revision);
  });

  it('settles exact Undo and Redo targets once through direction-specific leased authority', async () => {
    const test = await lifecycleHarness('delete-action-groups', 'referenced-action-directions');
    if (!('actionId' in test.proposed.impact)) throw new Error('Expected Action lifecycle impact.');
    const base = {
      schemaVersion: 1 as const,
      commandId: 'history-command-directions',
      generation: 9,
      operationId: 'referenced-action-history-command-directions',
      mode: 'delete-action-and-groups' as const,
      impactDigest: 'c'.repeat(64),
      retainedArtifact: {
        commandId: 'history-command-directions', generation: 9, actionId: 'action-1',
        managedPath: 'scripts/action-1.efx-roto-script.json', originalRevision: 'action-revision-1', integritySha256: 'd'.repeat(64),
      },
    };
    const forward = {
      ...base,
      state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174201',
      leaseToken: 'forward-lease',
      direction: 'forward' as const,
      authority: {
        projectContextId, layerId: test.layer.id, launchOperationId: test.payload.launchOperationId,
        actionId: 'action-1', expectedActionPresent: true, expectedActionRevision: 'action-revision-1',
        expectedPhysicalRevision: test.parentDocument.revision,
        expectedPhysicalHash: buildPhysicPaintRotoProjectEquality(test.parentDocument),
      },
      target: {
        physicalRevision: test.proposed.proposal.revision,
        physicalHash: buildPhysicPaintRotoProjectEquality(test.proposed.proposal),
        physicalDocument: test.proposed.proposal,
        selectedGroupId: null,
        cursorAppFrame: test.proposed.proposal.cursorAppFrame,
      },
    };
    const acceptedForward = applyCommittedReferencedActionDeletion({
      committed: forward,
      impact: test.proposed.impact,
      before: test.parentDocument,
      leaseToken: test.leaseToken,
    });
    if (!acceptedForward.ok) throw new Error(`Forward setup failed: ${acceptedForward.reason}`);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);

    const undoLease = physicPaintStore.acquireRotoPhysicalOperationLease(projectContextId, test.layer.id, TEST_TRACK_ID);
    if (!undoLease) throw new Error('Expected Undo lease.');
    const undo = {
      ...base,
      state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174202',
      leaseToken: 'undo-lease',
      direction: 'undo' as const,
      authority: {
        ...forward.authority,
        expectedActionPresent: false,
        expectedPhysicalRevision: acceptedForward.history.after.physicalRevision,
        expectedPhysicalHash: acceptedForward.history.after.physicalHash,
      },
      target: {
        physicalRevision: acceptedForward.history.before.physicalRevision,
        physicalHash: acceptedForward.history.before.physicalHash,
        physicalDocument: acceptedForward.history.before.document,
        selectedGroupId: acceptedForward.history.selection.beforeGroupId,
        cursorAppFrame: acceptedForward.history.before.document.cursorAppFrame,
      },
    };
    const acceptedUndo = applyCommittedReferencedActionDeletion({
      committed: undo,
      history: acceptedForward.history,
      leaseToken: undoLease,
    });
    const duplicateUndo = applyCommittedReferencedActionDeletion({
      committed: undo,
      history: acceptedForward.history,
      leaseToken: undoLease,
    });
    expect(acceptedUndo).toMatchObject({ ok: true, settled: true });
    expect(duplicateUndo).toMatchObject({ ok: true, settled: false });
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.parentDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);

    const redoLease = physicPaintStore.acquireRotoPhysicalOperationLease(projectContextId, test.layer.id, TEST_TRACK_ID);
    if (!redoLease) throw new Error('Expected Redo lease.');
    const redo = {
      ...base,
      state: 'committed' as const,
      token: '123e4567-e89b-42d3-a456-426614174203',
      leaseToken: 'redo-lease',
      direction: 'redo' as const,
      authority: {
        ...forward.authority,
        expectedActionPresent: true,
        expectedPhysicalRevision: acceptedForward.history.before.physicalRevision,
        expectedPhysicalHash: acceptedForward.history.before.physicalHash,
      },
      target: {
        physicalRevision: acceptedForward.history.after.physicalRevision,
        physicalHash: acceptedForward.history.after.physicalHash,
        physicalDocument: acceptedForward.history.after.document,
        selectedGroupId: acceptedForward.history.selection.afterGroupId,
        cursorAppFrame: acceptedForward.history.after.document.cursorAppFrame,
      },
    };
    const beforeRejected = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
    const rejected = applyCommittedReferencedActionDeletion({
      committed: { ...redo, generation: redo.generation + 1 },
      history: acceptedForward.history,
      leaseToken: redoLease,
    });
    expect(rejected.ok).toBe(false);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(beforeRejected);

    const acceptedRedo = applyCommittedReferencedActionDeletion({
      committed: redo,
      history: acceptedForward.history,
      leaseToken: redoLease,
    });
    expect(acceptedRedo).toMatchObject({ ok: true, settled: true });
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposed.proposal);
  });

  it('rejects stale, malformed, and semantically mismatched lifecycle candidates without publication', async () => {
    const variants = [
      (payload: Awaited<ReturnType<typeof lifecycleHarness>>['payload']) => ({
        ...payload,
        expectedRevision: 'stale-revision',
      }),
      (payload: Awaited<ReturnType<typeof lifecycleHarness>>['payload']) => ({
        ...payload,
        semanticDelta: { ...payload.semanticDelta, cleanupKeyIds: ['source-A'] },
      }),
      (payload: Awaited<ReturnType<typeof lifecycleHarness>>['payload']) => ({
        ...payload,
        loopClips: payload.loopClips.map((group) => ({ ...group, syncState: 'synchronized' as const })),
      }),
    ];

    for (const [index, mutate] of variants.entries()) {
      const test = await lifecycleHarness('delete-group-frame', `lifecycle-rejected-${index}`);
      const before = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
      const beforeVersion = physicPaintVersion.peek();
      const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

      const result = await applyPhysicPaintPayload(mutate(test.payload) as PhysicPaintApplyPayload);

      expect(result.ok).toBe(false);
      expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(before);
      expect(physicPaintVersion.peek()).toBe(beforeVersion);
      expect(replace).not.toHaveBeenCalled();
      expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
      vi.restoreAllMocks();
    }
  });

  it('rejects stale, malformed, and semantically mismatched delete-rails candidates with distinct errors and zero publication', async () => {
    const variants: {
      name: string;
      mutate: (payload: Awaited<ReturnType<typeof lifecycleHarness>>['payload']) => Record<string, unknown>;
      error: string;
    }[] = [
      {
        name: 'stale revision',
        mutate: (payload) => ({ ...payload, expectedRevision: 'stale-revision' }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Roto physical revision became stale before commit.',
      },
      {
        name: 'divergent members',
        mutate: (payload) => ({
          ...payload,
          semanticDelta: {
            ...payload.semanticDelta,
            members: [{ kind: 'loop', loopId: 'group-1' }],
          },
        }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails semantic impact does not match parent recomputation.',
      },
      {
        name: 'divergent cleanupKeyIds',
        mutate: (payload) => ({
          ...payload,
          semanticDelta: { ...payload.semanticDelta, cleanupKeyIds: ['source-A'] },
        }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails semantic impact does not match parent recomputation.',
      },
      {
        name: 'divergent records',
        mutate: (payload) => ({
          ...payload,
          records: [...payload.records, (() => {
            const { kind: _kind, ...record } = makePhysicalRecord('extra', 29);
            return record;
          })()],
        }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails target document does not match parent recomputation.',
      },
      {
        name: 'divergent loopClips',
        mutate: (payload) => ({
          ...payload,
          loopClips: [...payload.loopClips, {
            loopId: 'group-extra',
            placementStart: 0,
            sourceKeyIds: ['source-A'],
            repeat: 1 as const,
            mode: 'progressive' as const,
            scriptId: 'action-1',
            motion: { deformation: 0, position: 0 },
            overrideColor: null,
            syncState: 'synchronized' as const,
            provenanceState: 'attached' as const,
            phaseOrigin: 0,
            originalEndExclusive: 3,
            visibleRanges: [{ start: 0, endExclusive: 3 }],
            frameOverrides: [],
          }],
        }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails target document does not match parent recomputation.',
      },
      {
        name: 'divergent breaks',
        mutate: (payload) => ({
          ...payload,
          incomingInterpolationBreakKeyIds: ['source-A'],
        }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails target document does not match parent recomputation.',
      },
      {
        name: 'divergent selection',
        mutate: (payload) => ({ ...payload, selectedKeyId: 'source-A', selectedAppFrame: 0 }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails target document does not match parent recomputation.',
      },
      {
        name: 'divergent cursor',
        mutate: (payload) => ({ ...payload, cursorAppFrame: 7 }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails target document does not match parent recomputation.',
      },
      {
        name: 'empty members',
        mutate: (payload) => ({
          ...payload,
          semanticDelta: { ...payload.semanticDelta, members: [] },
        }),
        error: 'Invalid physics paint apply payload',
      },
      {
        name: 'stale member',
        mutate: (payload) => ({
          ...payload,
          semanticDelta: {
            ...payload.semanticDelta,
            members: [{ kind: 'key-rail', firstKeyId: 'source-A', keyIds: ['source-A'] }],
          },
        }),
        error: 'Could not apply physics paint output. Keep the standalone open and try again from the current layer/frame. Delete Rails proposal rejected: stale-member.',
      },
    ];

    for (const [index, variant] of variants.entries()) {
      const test = await lifecycleHarness('delete-rails', `delete-rails-rejected-${index}`);
      const before = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
      const beforeVersion = physicPaintVersion.peek();
      const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

      const result = await applyPhysicPaintPayload(variant.mutate(test.payload) as unknown as PhysicPaintApplyPayload);

      expect(result.ok, `${variant.name}: ${result.ok ? 'accepted' : result.error}`).toBe(false);
      expect(result.ok ? null : result.error).toBe(variant.error);
      expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(before);
      expect(physicPaintVersion.peek()).toBe(beforeVersion);
      expect(replace).not.toHaveBeenCalled();
      expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
      vi.restoreAllMocks();
    }
  });
});

describe('Phase 43.6 parent recompute of rail-set paste (quick 260820-bjw)', async () => {
  const projectContextId = 'abababab-abab-4bab-8bab-abababababab';

  beforeEach(() => {
    physicPaintStore.reset();
    resetEfxPaintStore();
    registerTrackDocument('phys-layer-1');
    Object.defineProperty(globalThis, 'window', {
      value: {
        open: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    projectStore.closeProject();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      writable: true,
      configurable: true,
    });
  });

  it('RED: accepts a paste whose proposal + impact come from the shared pure proposer (one recompute law)', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    projectStore.projectContextId.value = projectContextId;
    sequenceStore.add({
      id: 'bridge-paste-rails-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge paste-rails authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('k0', 0),
      makePhysicalRecord('k2', 2),
      makePhysicalRecord('k6', 6),
      makePhysicalRecord('k8', 8),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 100,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 10,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, [], ['k6']),
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['k6'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    const launch = await openPhysicPaintCanvas({ layer, frame: 10 });
    if (!launch.ok) throw new Error(launch.error);
    const seededDoc = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!seededDoc) throw new Error('Expected seeded physical document.');

    const leaseToken = acquirePhysicalLease(layer.id, projectContextId);

    const copyPayload = (): RotoRailSetCopyPayload => Object.freeze({
      anchorAppFrame: 0,
      // '' = legacy payload with no track context (46-03).
      sourceTrackId: '',
      // 59-15 Gate B: no copied rail carries motion in this fixture.
      railMotions: Object.freeze([]),
      members: Object.freeze([
        Object.freeze({
          kind: 'key-rail' as const,
          firstKeyId: 'k0',
          firstKeyFrame: 0,
          firstKeyOwnsIncomingBreak: false,
          entries: Object.freeze([
            Object.freeze({
              sourceKeyId: 'k0',
              sourceAppFrame: 0,
              ownsIncomingBreak: false,
              payload: { frameIndex: 0, appFrame: 0, bytes: records[0].payload.bytes, width: 1000, height: 650 },
            }),
            Object.freeze({
              sourceKeyId: 'k2',
              sourceAppFrame: 2,
              ownsIncomingBreak: false,
              payload: { frameIndex: 0, appFrame: 2, bytes: records[1].payload.bytes, width: 1000, height: 650 },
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
              payload: { frameIndex: 0, appFrame: 6, bytes: records[2].payload.bytes, width: 1000, height: 650 },
            }),
            Object.freeze({
              sourceKeyId: 'k8',
              sourceAppFrame: 8,
              ownsIncomingBreak: false,
              payload: { frameIndex: 0, appFrame: 8, bytes: records[3].payload.bytes, width: 1000, height: 650 },
            }),
          ]),
        }),
      ]),
    });

    // The child proposal comes from the pure shared proposer — the SAME law the
    // parent recompute branch runs. Ship the proposal records + the impact
    // (which carries the frozen payload, placement facts, and the fresh
    // identity allocation) through the real bridge.
    const proposed = proposeRails({
      document: seededDoc,
      payload: copyPayload(),
      placementMode: 'paste',
      destinationAppFrame: 10,
    });
    expect(proposed.ok).toBe(true);
    if (!proposed.ok) throw new Error(`Paste proposal must resolve: ${proposed.reason}`);
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'paste-rails-accepted',
      operationKind: 'paste',
      leaseToken,
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: seededDoc.revision,
      records: proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposed.proposal.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: proposed.proposal.interpolation.mode,
      loopClips: proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: proposed.proposal.selectedKeyId === null ? null : proposed.proposal.cursorAppFrame,
      cursorAppFrame: proposed.proposal.cursorAppFrame,
      semanticDelta: proposed.impact,
    });

    expect(result.ok, result.ok ? undefined : result.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument) throw new Error('Expected accepted paste document.');
    // Four fresh identities land at the preserved relative layout.
    expect(acceptedDocument.realKeyRecords).toHaveLength(8);
    // Break contract after the 260820-bjw UAT-1 boundary rules: the original
    // k6 break survives; the first pasted rail's fresh first key owns the
    // boundary break (content lies to its left); the second pasted rail's
    // fresh first key keeps the break it owned in the source set.
    const frameByKeyId = new Map(acceptedDocument.realKeyRecords.map((record) => [record.keyId, record.appFrame] as const));
    const orderedFresh = acceptedDocument.realKeyRecords
      .map((record) => record.keyId)
      .filter((keyId) => !['k0', 'k2', 'k6', 'k8'].includes(keyId))
      .sort((left, right) => frameByKeyId.get(left)! - frameByKeyId.get(right)!);
    expect(orderedFresh).toHaveLength(4);
    const orderedBreaks = [...acceptedDocument.incomingInterpolationBreakKeyIds]
      .sort((left, right) => (frameByKeyId.get(left) ?? 0) - (frameByKeyId.get(right) ?? 0));
    expect(orderedBreaks).toEqual(['k6', orderedFresh[0], orderedFresh[2]]);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
  });

  it('RED (UAT-4): an Undo of a paste replay is accepted even though the pre-paste selection differs from the paste’s own payload selection', async () => {
    // G-43.6-2 class bug: delete-rails records its pre-op selection from the
    // current document so undo replay-target equality holds; paste must do the
    // same. Here the source rail is selected ('k0') before the paste, but the
    // paste payload ships a null selection. The history submitter replays undo
    // with the PRE-paste selection ('k0', from entry.before). If the parent
    // recorded paste's before snapshot used the payload selection (null) it
    // fails replay-target equality and silently no-ops undo.
    const layer = physicLayer();
    mockLayers([layer], null);
    projectStore.projectContextId.value = projectContextId;
    sequenceStore.add({
      id: 'bridge-paste-rails-undo-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge paste-rails undo authority',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('k0', 0),
      makePhysicalRecord('k2', 2),
      makePhysicalRecord('k6', 6),
      makePhysicalRecord('k8', 8),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 100,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'k0',
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, [], ['k6']),
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['k6'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);
    const seededDoc = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!seededDoc) throw new Error('Expected seeded physical document.');
    expect(seededDoc.selectedKeyId).toBe('k0');

    const copyPayload = (): RotoRailSetCopyPayload => Object.freeze({
      anchorAppFrame: 0,
      // '' = legacy payload with no track context (46-03).
      sourceTrackId: '',
      // 59-15 Gate B: no copied rail carries motion in this fixture.
      railMotions: Object.freeze([]),
      members: Object.freeze([
        Object.freeze({
          kind: 'key-rail' as const,
          firstKeyId: 'k0',
          firstKeyFrame: 0,
          firstKeyOwnsIncomingBreak: false,
          entries: Object.freeze([
            Object.freeze({ sourceKeyId: 'k0', sourceAppFrame: 0, ownsIncomingBreak: false, payload: { frameIndex: 0, appFrame: 0, bytes: records[0].payload.bytes, width: 1000, height: 650 } }),
            Object.freeze({ sourceKeyId: 'k2', sourceAppFrame: 2, ownsIncomingBreak: false, payload: { frameIndex: 0, appFrame: 2, bytes: records[1].payload.bytes, width: 1000, height: 650 } }),
          ]),
        }),
      ]),
    });

    const proposed = proposeRails({
      document: seededDoc,
      payload: copyPayload(),
      placementMode: 'paste',
      destinationAppFrame: 10,
    });
    expect(proposed.ok).toBe(true);
    if (!proposed.ok) throw new Error(`Paste proposal must resolve: ${proposed.reason}`);
    const pasteLease = acquirePhysicalLease(layer.id, projectContextId);
    const paste = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'paste-rails-undo-target',
      operationKind: 'paste',
      leaseToken: pasteLease,
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: seededDoc.revision,
      records: proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposed.proposal.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: proposed.proposal.interpolation.mode,
      loopClips: proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: proposed.proposal.selectedKeyId === null ? null : proposed.proposal.cursorAppFrame,
      cursorAppFrame: proposed.proposal.cursorAppFrame,
      semanticDelta: proposed.impact,
    });
    expect(paste.ok, paste.ok ? undefined : paste.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument) throw new Error('Expected accepted paste document.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(pasteLease)).toBe(true);

    // Undo supplies the PRE-paste selection ('k0', from the history entry.before)
    // exactly as the coordinator/history submits it.
    const undoLease = acquirePhysicalLease(layer.id, projectContextId);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'paste-rails-undo-target-undo',
      operationKind: 'undo',
      leaseToken: undoLease,
      layerId: layer.id,
      startFrame: 0,
      cursorAppFrame: 0,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: acceptedDocument.revision,
      records: seededDoc.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (seededDoc.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: seededDoc.interpolation.enabled,
      interpolationMode: seededDoc.interpolation.mode,
      loopClips: seededDoc.loopClips,
      incomingInterpolationBreakKeyIds: seededDoc.incomingInterpolationBreakKeyIds,
      selectedKeyId: 'k0',
      selectedAppFrame: 0,
      historyProvenance: {
        historyCommandId: 'paste-rails-undo-target',
        historyDirection: 'undo',
        sourceRevision: acceptedDocument.revision,
        targetRevision: seededDoc.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(seededDoc);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);
  });

  it('RED (46 UAT): a LOOP-clip paste replays its Undo target — the pre-paste document (source loop + key) is byte-restored', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    projectStore.projectContextId.value = projectContextId;
    sequenceStore.add({
      id: 'bridge-loop-paste-undo-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge loop-paste undo',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const sourceRecord = makePhysicalRecord('k0', 0);
    const loopClip: PhysicPaintRotoLoopClip = {
      loopId: 'g1',
      placementStart: 0,
      sourceKeyIds: ['k0'],
      repeat: 2,
      mode: 'progressive',
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 4,
      visibleRanges: [{ start: 0, endExclusive: 4 }],
      frameOverrides: [],
    };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 100,
      realKeyRecords: [sourceRecord],
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: 'k0',
      cursorAppFrame: 0,
      revision: buildPhysicPaintRotoPhysicalRevision([sourceRecord], interpolation, [loopClip], []),
      loopClips: [loopClip],
      incomingInterpolationBreakKeyIds: [],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(sourceRecord.payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);
    const seededDoc = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!seededDoc) throw new Error('Expected seeded physical document.');

    const copyPayload = (): RotoRailSetCopyPayload => Object.freeze({
      anchorAppFrame: 0,
      sourceTrackId: '',
      // 59-15 Gate B: no copied rail carries motion in this fixture.
      railMotions: Object.freeze([]),
      members: Object.freeze([
        Object.freeze({
          kind: 'loop' as const,
          loopId: 'g1',
          placementStart: 0,
          clip: loopClip,
          effectiveEndExclusive: 4,
          repeat: 2,
          // WR-06: the loop member carries its own source keys.
          sourceEntries: Object.freeze([
            Object.freeze({
              sourceKeyId: 'k0',
              sourceAppFrame: 0,
              ownsIncomingBreak: false,
              payload: sourceRecord.payload,
            }),
          ]),
        }),
      ]),
    });

    const proposed = proposeRails({
      document: seededDoc,
      payload: copyPayload(),
      placementMode: 'paste',
      destinationAppFrame: 10,
    });
    expect(proposed.ok).toBe(true);
    if (!proposed.ok) throw new Error(`Loop paste proposal must resolve: ${proposed.reason}`);
    const pasteLease = acquirePhysicalLease(layer.id, projectContextId);
    const paste = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'loop-paste-undo-target',
      operationKind: 'paste',
      leaseToken: pasteLease,
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: seededDoc.revision,
      records: proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposed.proposal.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: proposed.proposal.interpolation.mode,
      loopClips: proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: proposed.proposal.selectedKeyId === null ? null : proposed.proposal.cursorAppFrame,
      cursorAppFrame: proposed.proposal.cursorAppFrame,
      semanticDelta: proposed.impact,
    });
    expect(paste.ok, paste.ok ? undefined : paste.error).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument) throw new Error('Expected accepted loop-paste document.');
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(pasteLease)).toBe(true);

    // Undo replays the PRE-paste document (source loop + clip), exactly as the
    // coordinator/history submits entry.before.
    const undoLease = acquirePhysicalLease(layer.id, projectContextId);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'loop-paste-undo-target-undo',
      operationKind: 'undo',
      leaseToken: undoLease,
      layerId: layer.id,
      startFrame: 0,
      cursorAppFrame: 0,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: acceptedDocument.revision,
      records: seededDoc.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (seededDoc.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: seededDoc.interpolation.enabled,
      interpolationMode: seededDoc.interpolation.mode,
      loopClips: seededDoc.loopClips,
      incomingInterpolationBreakKeyIds: seededDoc.incomingInterpolationBreakKeyIds,
      selectedKeyId: 'k0',
      selectedAppFrame: 0,
      historyProvenance: {
        historyCommandId: 'loop-paste-undo-target',
        historyDirection: 'undo',
        sourceRevision: acceptedDocument.revision,
        targetRevision: seededDoc.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(seededDoc);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);
  });

  it('RED: rejects a paste whose records diverge from the shared recompute with zero publication', async () => {
    const layer = physicLayer();
    mockLayers([layer], null);
    projectStore.projectContextId.value = projectContextId;
    sequenceStore.add({
      id: 'bridge-paste-rails-reject-sequence',
      kind: 'fx',
      extrapolation: 'hold',
      name: 'Bridge paste-rails reject',
      width: 1920,
      height: 1080,
      keyPhotos: [],
      layers: [layer],
      inFrame: 0,
      outFrame: 100,
    });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const records = [
      makePhysicalRecord('k0', 0),
      makePhysicalRecord('k2', 2),
      makePhysicalRecord('k6', 6),
      makePhysicalRecord('k8', 8),
    ];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 100,
      realKeyRecords: records,
      groupOverrideRecords: [],
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 10,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, [], ['k6']),
      loopClips: [],
      incomingInterpolationBreakKeyIds: ['k6'],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    const launch = await openPhysicPaintCanvas({ layer, frame: 10 });
    if (!launch.ok) throw new Error(launch.error);
    const seededDoc = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!seededDoc) throw new Error('Expected seeded physical document.');
    const leaseToken = acquirePhysicalLease(layer.id, projectContextId);
    const beforeVersion = physicPaintVersion.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    const payload: RotoRailSetCopyPayload = Object.freeze({
      anchorAppFrame: 0,
      // '' = same-track payload with no track context (46-03).
      sourceTrackId: '',
      // 59-15 Gate B: no copied rail carries motion in this fixture.
      railMotions: Object.freeze([]),
      members: Object.freeze([
        Object.freeze({
          kind: 'key-rail' as const,
          firstKeyId: 'k0',
          firstKeyFrame: 0,
          firstKeyOwnsIncomingBreak: false,
          entries: Object.freeze([
            Object.freeze({
              sourceKeyId: 'k0',
              sourceAppFrame: 0,
              ownsIncomingBreak: false,
              payload: { frameIndex: 0, appFrame: 0, bytes: records[0].payload.bytes, width: 1000, height: 650 },
            }),
          ]),
        }),
      ]),
    });
    const proposed = proposeRails({
      document: seededDoc,
      payload,
      placementMode: 'paste',
      destinationAppFrame: 10,
    });
    expect(proposed.ok).toBe(true);
    if (!proposed.ok) throw new Error(`Paste proposal must resolve: ${proposed.reason}`);
    // Ship the real proposal records but a delta that claims a stale
    // previousRevision — the parent authority must reject the WHOLE paste.
    const result = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'paste-rails-divergent-delta',
      operationKind: 'paste',
      leaseToken,
      layerId: layer.id,
      startFrame: 10,
      launchOperationId: launch.data.operationId,
      projectContextId,
      expectedRevision: seededDoc.revision,
      records: proposed.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: (proposed.proposal.groupOverrideRecords ?? []).map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: proposed.proposal.interpolation.enabled,
      interpolationMode: proposed.proposal.interpolation.mode,
      loopClips: proposed.proposal.loopClips,
      incomingInterpolationBreakKeyIds: proposed.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: proposed.proposal.selectedKeyId,
      selectedAppFrame: proposed.proposal.selectedKeyId === null ? null : proposed.proposal.cursorAppFrame,
      cursorAppFrame: proposed.proposal.cursorAppFrame,
      semanticDelta: { ...proposed.impact, previousRevision: 'revision-other' },
    });

    expect(result.ok, result.ok ? 'accepted' : result.error).toBe(false);
    expect(physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID)).toEqual(seededDoc);
    expect(physicPaintVersion.peek()).toBe(beforeVersion);
    expect(replace).not.toHaveBeenCalled();
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(leaseToken)).toBe(true);
  });
});

type ControlledHistoryLedger = Readonly<{
  revision: string;
  hash: string;
  document: string;
  version: number;
  historyIndex: number;
  selection: Readonly<{ groupId: string | null; appFrame: number }>;
  events: Readonly<{ replacements: number; versions: number; histories: number; selections: number }>;
}>;

function applyControlledHistoryTransition(
  accepted: ControlledHistoryLedger,
  proposal: Readonly<{
    direction: 'forward' | 'undo' | 'redo' | 'recovery';
    expectedRevision: string;
    expectedHash: string;
    nextRevision: string;
    nextHash: string;
    nextDocument: string;
    sharingResolved: boolean;
    precedenceResolved: boolean;
    nextHistoryIndex: number;
    nextSelection: Readonly<{ groupId: string | null; appFrame: number }>;
  }>,
): ControlledHistoryLedger {
  if (proposal.expectedRevision !== accepted.revision
    || proposal.expectedHash !== accepted.hash
    || !proposal.sharingResolved
    || !proposal.precedenceResolved) return accepted;
  return Object.freeze({
    revision: proposal.nextRevision,
    hash: proposal.nextHash,
    document: proposal.nextDocument,
    version: accepted.version + 1,
    historyIndex: proposal.nextHistoryIndex,
    selection: Object.freeze({ ...proposal.nextSelection }),
    events: Object.freeze({ replacements: 1, versions: 1, histories: 1, selections: 1 }),
  });
}

describe('Phase 43.2 exact accepted history and newer-document protection contract', async () => {
  const synchronized: ControlledHistoryLedger = Object.freeze({
    revision: 'revision-sync',
    hash: 'hash-sync',
    document: 'bytes:synchronized',
    version: 4,
    historyIndex: 0,
    selection: Object.freeze({ groupId: 'group-1', appFrame: 4 }),
    events: Object.freeze({ replacements: 0, versions: 0, histories: 0, selections: 0 }),
  });
  const forward = Object.freeze({
    direction: 'forward' as const,
    expectedRevision: 'revision-sync',
    expectedHash: 'hash-sync',
    nextRevision: 'revision-modified',
    nextHash: 'hash-modified',
    nextDocument: 'bytes:modified-frame-4-only',
    sharingResolved: true,
    precedenceResolved: true,
    nextHistoryIndex: 1,
    nextSelection: Object.freeze({ groupId: 'group-1', appFrame: 4 }),
  });

  it('records one replacement, version, history, and selection event for forward, Undo, and Redo', async () => {
    const modified = applyControlledHistoryTransition(synchronized, forward);
    const undone = applyControlledHistoryTransition(modified, {
      ...forward,
      direction: 'undo',
      expectedRevision: 'revision-modified',
      expectedHash: 'hash-modified',
      nextRevision: 'revision-sync',
      nextHash: 'hash-sync',
      nextDocument: 'bytes:synchronized',
      nextHistoryIndex: 0,
    });
    const redone = applyControlledHistoryTransition(undone, {
      ...forward,
      direction: 'redo',
    });

    expect(modified).toMatchObject({
      document: 'bytes:modified-frame-4-only',
      version: 5,
      historyIndex: 1,
      events: { replacements: 1, versions: 1, histories: 1, selections: 1 },
    });
    expect(undone).toMatchObject({ document: 'bytes:synchronized', historyIndex: 0 });
    expect(redone).toMatchObject({ document: 'bytes:modified-frame-4-only', historyIndex: 1 });
  });

  it('preserves exact accepted semantics for stale, ambiguous, unresolved, and newer-document recovery rejection', async () => {
    const proposals = [
      { ...forward, expectedRevision: 'revision-stale' },
      { ...forward, sharingResolved: false },
      { ...forward, precedenceResolved: false },
      {
        ...forward,
        direction: 'recovery' as const,
        expectedRevision: 'revision-sync',
        expectedHash: 'hash-sync',
      },
    ];
    const newerAccepted = Object.freeze({
      ...synchronized,
      revision: 'revision-newer',
      hash: 'hash-newer',
      document: 'bytes:newer-accepted',
      version: 9,
    });

    expect(applyControlledHistoryTransition(synchronized, proposals[0])).toBe(synchronized);
    expect(applyControlledHistoryTransition(synchronized, proposals[1])).toBe(synchronized);
    expect(applyControlledHistoryTransition(synchronized, proposals[2])).toBe(synchronized);
    expect(applyControlledHistoryTransition(newerAccepted, proposals[3])).toBe(newerAccepted);
    expect(newerAccepted.events).toEqual({ replacements: 0, versions: 0, histories: 0, selections: 0 });
    expect(newerAccepted.selection).toEqual({ groupId: 'group-1', appFrame: 4 });
  });
});

describe('Phase 43.2 leased source-phase Paint parent tracer', async () => {
  const projectContextId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

  beforeEach(() => {
    physicPaintStore.reset();
    resetEfxPaintStore();
    registerTrackDocument('phys-layer-1');
    Object.defineProperty(globalThis, 'window', {
      value: {
        open: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    projectStore.closeProject();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      writable: true,
      configurable: true,
    });
  });

  async function harness(operationId: string) {
    const layer = physicLayer();
    mockLayers([layer]);
    projectStore.projectContextId.value = projectContextId;
    const records = [makePhysicalRecord('source-A', 0), makePhysicalRecord('source-B', 1)];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips = [{
      loopId: 'group-1',
      placementStart: 0,
      sourceKeyIds: ['source-A', 'source-B'],
      repeat: 3 as const,
      mode: 'progressive' as const,
      syncState: 'synchronized' as const,
      provenanceState: 'attached' as const,
      phaseOrigin: 0,
      originalEndExclusive: 6,
      visibleRanges: [{ start: 0, endExclusive: 6 }],
      frameOverrides: [],
    }];
    const seeded = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, {
      capacity: 30,
      realKeyRecords: records,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 4,
      revision: buildPhysicPaintRotoPhysicalRevision(records, interpolation, loopClips),
      loopClips,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!seeded.ok) throw new Error(seeded.error);
    registerRotoAlphaCanvasFrame(records[0].payload.bytes, { width: 1000, height: 650 } as HTMLCanvasElement);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 4 });
    if (!launch.ok) throw new Error(launch.error);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedDocument) throw new Error('Expected seeded physical document.');
    const proposalResult = proposePhysicPaintRotoGroupFramePaint({
      document: acceptedDocument,
      groupId: 'group-1',
      appFrame: 4,
      overrideKeyId: 'override-4',
      renderedPayload: makePhysicalRecord('override-4', 4).payload,
    });
    if (!proposalResult.ok) throw new Error(proposalResult.reason);
    const leaseToken = physicPaintStore.acquireRotoPhysicalOperationLease(projectContextId, layer.id, TEST_TRACK_ID);
    if (!leaseToken) throw new Error('Expected physical-operation lease.');
    return {
      layer,
      acceptedDocument,
      proposalResult,
      leaseToken,
      request: {
        operationId,
        projectContextId,
        layerId: layer.id,
        launchOperationId: launch.data.operationId,
        expectedRevision: acceptedDocument.revision,
        expectedProjectEquality: buildPhysicPaintRotoProjectEquality(acceptedDocument),
        groupId: 'group-1',
        appFrame: 4,
        overrideKeyId: 'override-4',
        renderedPayload: makePhysicalRecord('override-4', 4).payload,
        claimedCleanupKeyIds: [] as readonly string[],
        proposal: proposalResult.proposal,
        impact: proposalResult.impact,
        leaseToken,
      },
    };
  }

  it('keeps the sole store replacement closed to missing, mismatched, and replayed lease tokens', async () => {
    const test = await harness('group-paint-store-token-gate');
    const beforeDocument = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
    const beforeVersion = physicPaintVersion.peek();

    expect(physicPaintStore.replaceRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID, test.proposalResult.proposal)).toEqual({
      ok: false,
      error: 'missing-token',
    });
    expect(physicPaintStore.replaceRotoPhysicalDocument(
      test.layer.id, TEST_TRACK_ID,
      test.proposalResult.proposal,
      { ...test.leaseToken, generation: test.leaseToken.generation + 1 },
    )).toEqual({ ok: false, error: 'mismatched-token' });
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
    expect(physicPaintStore.replaceRotoPhysicalDocument(
      test.layer.id, TEST_TRACK_ID,
      test.proposalResult.proposal,
      test.leaseToken,
    )).toEqual({ ok: false, error: 'replayed-token' });
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(beforeDocument);
    expect(physicPaintVersion.peek()).toBe(beforeVersion);
  });

  it('recomputes and publishes once with one version notification and one accepted history command', async () => {
    const test = await harness('group-paint-accepted');
    const beforeVersion = physicPaintVersion.peek();
    const beforePhysicalRevision = rotoPhysicalRevision.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    const result = applyPhysicPaintRotoGroupFramePaint(test.request);

    expect(result).toEqual({ ok: true, acceptedDocument: test.proposalResult.proposal, historyCommandId: 'group-paint-accepted' });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(test.layer.id, TEST_TRACK_ID, test.proposalResult.proposal, test.leaseToken);
    expect(physicPaintVersion.peek()).toBe(beforeVersion + 1);
    expect(rotoPhysicalRevision.peek()).toBe(beforePhysicalRevision + 1);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.proposalResult.proposal);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
  });

  it('preserves ordinary source bytes while Undo and Redo remove and restore a source-occurrence override', async () => {
    const test = await harness('group-paint-source-history');
    const sourceRecords = structuredClone(test.acceptedDocument.realKeyRecords);
    const sourcePaint = proposePhysicPaintRotoGroupFramePaint({
      document: test.acceptedDocument,
      groupId: 'group-1',
      appFrame: 0,
      overrideKeyId: 'override-source-0',
      renderedPayload: {
        ...makePhysicalRecord('override-source-0', 0).payload,
        bytes: OPAQUE_ONE_PIXEL_WEBP,
        width: 1,
        height: 1,
      },
    });
    if (!sourcePaint.ok) throw new Error(sourcePaint.reason);
    const request = {
      ...test.request,
      operationId: 'group-paint-source-history',
      appFrame: 0,
      overrideKeyId: 'override-source-0',
      renderedPayload: sourcePaint.proposal.groupOverrideRecords![0].payload,
      proposal: sourcePaint.proposal,
      impact: sourcePaint.impact,
    };

    const forward = applyPhysicPaintRotoGroupFramePaint(request);
    expect(forward.ok).toBe(true);
    if (!forward.ok) return;
    expect(forward.acceptedDocument.realKeyRecords).toEqual(sourceRecords);
    expect(forward.acceptedDocument.groupOverrideRecords).toEqual(sourcePaint.proposal.groupOverrideRecords);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);

    const undoLease = acquirePhysicalLease(test.layer.id, projectContextId);
    const undo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'group-paint-source-history-undo',
      operationKind: 'undo',
      layerId: test.layer.id,
      leaseToken: undoLease,
      startFrame: test.acceptedDocument.cursorAppFrame,
      launchOperationId: request.launchOperationId,
      projectContextId,
      expectedRevision: sourcePaint.proposal.revision,
      records: test.acceptedDocument.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: [],
      interpolationEnabled: test.acceptedDocument.interpolation.enabled,
      interpolationMode: test.acceptedDocument.interpolation.mode,
      loopClips: test.acceptedDocument.loopClips,
      incomingInterpolationBreakKeyIds: test.acceptedDocument.incomingInterpolationBreakKeyIds,
      selectedKeyId: test.acceptedDocument.selectedKeyId,
      selectedAppFrame: null,
      cursorAppFrame: test.acceptedDocument.cursorAppFrame,
      historyProvenance: {
        historyCommandId: request.operationId,
        historyDirection: 'undo',
        sourceRevision: sourcePaint.proposal.revision,
        targetRevision: test.acceptedDocument.revision,
      },
    });
    expect(undo.ok, undo.ok ? undefined : undo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(test.acceptedDocument);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(undoLease)).toBe(true);

    const redoLease = acquirePhysicalLease(test.layer.id, projectContextId);
    const redo = await applyPhysicPaintPayload({
      kind: 'replace-roto-physical-map',
      trackId: TEST_TRACK_ID,
      operationId: 'group-paint-source-history-redo',
      operationKind: 'redo',
      layerId: test.layer.id,
      leaseToken: redoLease,
      startFrame: sourcePaint.proposal.cursorAppFrame,
      launchOperationId: request.launchOperationId,
      projectContextId,
      expectedRevision: test.acceptedDocument.revision,
      records: sourcePaint.proposal.realKeyRecords.map(({ kind: _kind, ...record }) => record),
      groupOverrideRecords: sourcePaint.proposal.groupOverrideRecords!.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: sourcePaint.proposal.interpolation.enabled,
      interpolationMode: sourcePaint.proposal.interpolation.mode,
      loopClips: sourcePaint.proposal.loopClips,
      incomingInterpolationBreakKeyIds: sourcePaint.proposal.incomingInterpolationBreakKeyIds,
      selectedKeyId: sourcePaint.proposal.selectedKeyId,
      selectedAppFrame: null,
      cursorAppFrame: sourcePaint.proposal.cursorAppFrame,
      historyProvenance: {
        historyCommandId: request.operationId,
        historyDirection: 'redo',
        sourceRevision: test.acceptedDocument.revision,
        targetRevision: sourcePaint.proposal.revision,
      },
    });
    expect(redo.ok, redo.ok ? undefined : redo.error).toBe(true);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(sourcePaint.proposal);
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)?.realKeyRecords).toEqual(sourceRecords);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(redoLease)).toBe(true);
  });

  it.each([
    ['stale', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, expectedRevision: 'stale-revision' })],
    ['stale', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, expectedProjectEquality: 'stale-project-equality' })],
    ['malformed', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, proposal: { ...request.proposal, loopClips: [{ ...request.proposal.loopClips[0], visibleRanges: [{ start: 0, endExclusive: 4 }, { start: 4, endExclusive: 6 }] }] } })],
    ['malformed', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, proposal: { ...request.proposal, loopClips: [{ ...request.proposal.loopClips[0], frameOverrides: [{ appFrame: 4, keyId: 'override-4' }, { appFrame: 4, keyId: 'duplicate' }] }] } })],
    ['malformed', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, proposal: { ...request.proposal, loopClips: [...request.proposal.loopClips, { ...request.proposal.loopClips[0], loopId: 'group-2', sourceKeyIds: ['source-B', 'source-A'] }] } })],
    ['unresolved-precedence', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, unresolvedPrecedence: true })],
    ['cleanup-reference-mismatch', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, claimedCleanupKeyIds: ['source-A'] })],
    ['missing-token', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, leaseToken: undefined })],
    ['mismatched-token', (request: Awaited<ReturnType<typeof harness>>['request']) => ({ ...request, leaseToken: { ...request.leaseToken, generation: request.leaseToken.generation + 1 } })],
  ] as const)(
    'rejects %s authority or proposal mismatch without document, version, selection, cursor, or canvas change',
    async (reason, mutate) => {
      const test = await harness(`group-paint-reject-${reason}-${crypto.randomUUID()}`);
      const beforeDocument = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
      const beforeVersion = physicPaintVersion.peek();
      const beforePhysicalRevision = rotoPhysicalRevision.peek();
      const beforeRenderSource = physicPaintStore.getRotoPhysicalRenderSource(test.layer.id, TEST_TRACK_ID, 0);
      const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

      const result = applyPhysicPaintRotoGroupFramePaint(mutate(test.request) as never);

      expect(result).toEqual({ ok: false, reason });
      expect(replace).not.toHaveBeenCalled();
      expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(beforeDocument);
      expect(physicPaintVersion.peek()).toBe(beforeVersion);
      expect(rotoPhysicalRevision.peek()).toBe(beforePhysicalRevision);
      expect(physicPaintStore.getRotoPhysicalRenderSource(test.layer.id, TEST_TRACK_ID, 0)).toEqual(beforeRenderSource);
      expect(hasRotoAlphaCanvasFrame(requirePhysicPaintRotoInlineBytes(test.acceptedDocument.realKeyRecords[0].payload), { width: 1000, height: 650 })).toBe(true);
      expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
    },
  );

  it('rejects changed operation content and a released token replay without a second publication', async () => {
    const test = await harness('group-paint-ledger-once');
    const accepted = applyPhysicPaintRotoGroupFramePaint(test.request);
    expect(accepted.ok).toBe(true);
    expect(physicPaintStore.releaseRotoPhysicalOperationLease(test.leaseToken)).toBe(true);
    const acceptedDocument = physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID);
    const acceptedVersion = physicPaintVersion.peek();
    const replace = vi.spyOn(physicPaintStore, 'replaceRotoPhysicalDocument');

    expect(applyPhysicPaintRotoGroupFramePaint({
      ...test.request,
      renderedPayload: { ...test.request.renderedPayload, bytes: OPAQUE_ONE_PIXEL_WEBP },
    })).toEqual({ ok: false, reason: 'changed-payload' });
    expect(applyPhysicPaintRotoGroupFramePaint(test.request)).toEqual({
      ok: false,
      reason: 'replayed-token',
    });
    expect(applyPhysicPaintRotoGroupFramePaint({
      ...test.request,
      operationId: 'group-paint-replayed-token',
      expectedRevision: test.proposalResult.proposal.revision,
      expectedProjectEquality: buildPhysicPaintRotoProjectEquality(test.proposalResult.proposal),
    })).toEqual({ ok: false, reason: 'replayed-token' });
    expect(replace).not.toHaveBeenCalled();
    expect(physicPaintStore.getRotoPhysicalDocument(test.layer.id, TEST_TRACK_ID)).toEqual(acceptedDocument);
    expect(physicPaintVersion.peek()).toBe(acceptedVersion);
  });
});

describe('Phase 43.2 UAT-13 cross-window first-paint settlement', async () => {
  const projectContextId = '13131313-1313-4313-8313-131313131313';

  beforeEach(() => {
    physicPaintStore.reset();
    resetEfxPaintStore();
    registerTrackDocument('phys-layer-1');
    Object.defineProperty(globalThis, 'window', {
      value: {
        open: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    projectStore.closeProject();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      writable: true,
      configurable: true,
    });
  });

  it('preserves the accepted first stroke and publishes the combined raster on the second same-frame paint', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    projectStore.projectContextId.value = projectContextId;
    const emptyRevision = buildPhysicPaintRotoPhysicalRevision(
      [],
      { enabled: false, mode: 'duplicate' },
      [],
      [],
    );
    const emptyDocument = {
      capacity: 30,
      realKeyRecords: [],
      interpolation: { enabled: false, mode: 'duplicate' as const },
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision: emptyRevision,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    };
    const parentSeed = physicPaintStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, emptyDocument);
    if (!parentSeed.ok) throw new Error(parentSeed.error);
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);

    // A native parent and Physics Paint child own separate module registries.
    // resetModules gives this test a second real physicPaintStore instance
    // without replacing the already imported parent bridge/store above.
    vi.resetModules();
    const { physicPaintStore: childStore } = await import('../stores/physicPaintStore');
    childStore.reset();
    const childSeed = childStore.replaceRotoPhysicalDocument(layer.id, TEST_TRACK_ID, emptyDocument);
    if (!childSeed.ok) throw new Error(childSeed.error);

    const parentLease = physicPaintStore.acquireRotoPhysicalOperationLease(projectContextId, layer.id, TEST_TRACK_ID);
    if (!parentLease) throw new Error('Expected parent physical-operation lease.');
    let childLease = null as ReturnType<typeof childStore.acquireRotoPhysicalOperationLease>;
    for (let generation = 1; generation <= parentLease.generation; generation += 1) {
      const candidateLayerId = generation === parentLease.generation ? layer.id : `generation-sync-${generation}`;
      const candidate = childStore.acquireRotoPhysicalOperationLease(projectContextId, candidateLayerId, TEST_TRACK_ID);
      if (!candidate) throw new Error(`Expected child lease generation ${generation}.`);
      if (candidateLayerId === layer.id) childLease = candidate;
      else if (!childStore.releaseRotoPhysicalOperationLease(candidate)) throw new Error('Could not advance the child lease generation.');
    }
    if (!childLease) throw new Error('Expected child physical-operation lease.');
    expect(childLease).toEqual(parentLease);

    let messageListener: ((event: MessageEvent) => void) | undefined;
    const childWindow = { postMessage: vi.fn() };
    vi.spyOn(window, 'addEventListener').mockImplementation((event, callback) => {
      if (event === 'message') messageListener = callback as (event: MessageEvent) => void;
    });
    let settleResult: ((result: Awaited<ReturnType<typeof applyPhysicPaintPayload>>) => void) | null = null;
    const cleanup = await installPhysicPaintApplyListener((result) => {
      settleResult?.(result);
      settleResult = null;
    });
    const sendFromChild = (
      payload: Extract<PhysicPaintApplyPayload, { kind: 'replace-roto-physical-map' }>,
    ) => new Promise<Awaited<ReturnType<typeof applyPhysicPaintPayload>>>((resolve) => {
      settleResult = resolve;
      messageListener?.({
        origin: 'http://localhost:1420',
        data: { type: PHYSIC_PAINT_APPLY_EVENT, payload },
        source: childWindow as unknown as MessageEventSource,
      } as MessageEvent);
    });

    const buildPastePayload = (
      operationId: string,
      document: NonNullable<ReturnType<typeof physicPaintStore.getRotoPhysicalDocument>>,
      leaseToken: NonNullable<typeof childLease>,
      bytes: Uint8Array,
    ): Extract<PhysicPaintApplyPayload, { kind: 'replace-roto-physical-map' }> => {
      const destination = document.realKeyRecords.find((record) => record.appFrame === 0) ?? null;
      const intent: PhysicPaintRotoPhysicalEditIntent = {
        kind: 'paste-key',
        destinationAppFrame: 0,
        destinationKeyId: destination?.keyId ?? null,
        newKeyId: destination ? null : 'frame-0',
        clipboardPayload: {
          frameIndex: 0,
          appFrame: 0,
          bytes,
          width: 1,
          height: 1,
        },
      };
      const resolution = resolvePhysicPaintRotoPhysicalEdit({
        identities: document.realKeyRecords.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
        records: document.realKeyRecords,
        intent,
        parentEndExclusive: document.capacity,
        capacity: document.capacity,
        interpolationEnabled: document.interpolation.enabled,
        loopClips: document.loopClips,
        incomingInterpolationBreakKeyIds: document.incomingInterpolationBreakKeyIds,
      });
      if (!resolution.ok || !resolution.proposal.nextRecords) throw new Error('Expected canonical same-frame paste proposal.');
      return {
        kind: 'replace-roto-physical-map',
        trackId: TEST_TRACK_ID,
        operationId,
        operationKind: 'paste-key',
        intent,
        layerId: layer.id,
        leaseToken,
        startFrame: 0,
        launchOperationId: launch.data.operationId,
        projectContextId,
        expectedRevision: document.revision,
        records: resolution.proposal.nextRecords.map(({ kind: _kind, ...record }) => record),
        interpolationEnabled: document.interpolation.enabled,
        interpolationMode: document.interpolation.mode,
        loopClips: document.loopClips,
        incomingInterpolationBreakKeyIds: resolution.proposal.nextIncomingInterpolationBreakKeyIds
          ?? document.incomingInterpolationBreakKeyIds,
        selectedKeyId: resolution.proposal.selectedKeyId,
        selectedAppFrame: resolution.proposal.selectedAppFrame,
        cursorAppFrame: resolution.proposal.selectedAppFrame ?? document.cursorAppFrame,
        ...(resolution.proposal.semanticDelta ? { semanticDelta: resolution.proposal.semanticDelta } : {}),
      };
    };

    const firstStrokeRaster = TRANSPARENT_ONE_PIXEL_WEBP;
    const combinedTwoStrokeRaster = OPAQUE_ONE_PIXEL_WEBP;
    const preparedCanvas = { width: 1, height: 1 } as HTMLCanvasElement;
    registerRotoAlphaCanvasFrame(firstStrokeRaster, preparedCanvas);
    registerRotoAlphaCanvasFrame(combinedTwoStrokeRaster, preparedCanvas);
    const firstResult = await sendFromChild(buildPastePayload(
      'uat-13-first-paint-materialization',
      parentSeed.document,
      childLease,
      firstStrokeRaster,
    ));
    expect(firstResult.ok).toBe(true);

    // PhysicsPaintStudio acknowledges the accepted settlement in the child
    // registry. The native parent transport must independently complete its
    // canonical publication lease before the next child operation arrives.
    expect(childStore.releaseRotoPhysicalOperationLease(childLease)).toBe(true);
    const secondChildLease = childStore.acquireRotoPhysicalOperationLease(projectContextId, layer.id, TEST_TRACK_ID);
    if (!secondChildLease) throw new Error('Expected the second child physical-operation lease.');
    const acceptedAfterFirst = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    if (!acceptedAfterFirst) throw new Error('Expected the accepted first-stroke document.');

    const secondResult = await sendFromChild(buildPastePayload(
      'uat-13-second-same-frame-paint',
      acceptedAfterFirst,
      secondChildLease,
      combinedTwoStrokeRaster,
    ));
    const acceptedAfterSecond = physicPaintStore.getRotoPhysicalDocument(layer.id, TEST_TRACK_ID);
    const acceptedRenderSource = physicPaintStore.getRotoPhysicalRenderSource(layer.id, TEST_TRACK_ID, 0);

    expect({
      secondPublicationError: secondResult.ok ? null : secondResult.error,
      rejectedPublicationPreservedPriorAcceptedState: secondResult.ok
        || acceptedAfterSecond?.realKeyRecords[0]?.payload.bytes === firstStrokeRaster,
      acceptedRaster: acceptedAfterSecond?.realKeyRecords[0]?.payload.bytes ?? null,
      cachedRaster: acceptedRenderSource?.kind === 'real'
        ? acceptedRenderSource.renderedFrame.bytes
        : null,
      acceptedRealKeyState: acceptedRenderSource?.kind ?? null,
      acceptedSelectedKeyId: acceptedAfterSecond?.selectedKeyId ?? null,
    }).toEqual({
      secondPublicationError: null,
      rejectedPublicationPreservedPriorAcceptedState: true,
      acceptedRaster: combinedTwoStrokeRaster,
      cachedRaster: combinedTwoStrokeRaster,
      acceptedRealKeyState: 'real',
      acceptedSelectedKeyId: 'frame-0',
    });
    cleanup();
  });

  it('accepts a move-key physical edit after a JSON transport round-trip (52.1 D-05)', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const baseline = [makePhysicalRecord('A', 1), makePhysicalRecord('B', 3)];
    seedPhysicalDocument(layer.id, baseline, { enabled: false, mode: 'duplicate' });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 1 });
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const leaseToken = acquirePhysicalLease(layer.id);
    const intent: PhysicPaintRotoPhysicalEditIntent = {
      kind: 'move-key',
      movedKeyId: 'A',
      target: { kind: 'physical-cell', appFrame: 2 },
    };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: baseline.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records: baseline,
      intent,
      parentEndExclusive: carriedRotoPhysical(launch.data).capacity,
      capacity: carriedRotoPhysical(launch.data).capacity,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) return;
    const proposal = resolution.proposal;
    const canonicalRecords = (proposal.nextRecords ?? proposal.orderedKeyIds.map((keyId) => {
      const current = baseline.find((record) => record.keyId === keyId);
      const appFrame = proposal.mapping.get(keyId);
      if (!current || appFrame === undefined) throw new Error(`Missing canonical move-key record ${keyId}`);
      return movePhysicalRecord(current, appFrame);
    })).map(({ kind: _kind, ...record }) => record);
    const payload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationId: 'json-round-trip-move-key',
      operationKind: 'move-key' as const,
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: proposal.selectedAppFrame ?? 0,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: canonicalRecords,
      interpolationEnabled: false,
      interpolationMode: 'duplicate' as const,
      loopClips: [],
      incomingInterpolationBreakKeyIds: proposal.nextIncomingInterpolationBreakKeyIds ?? [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      cursorAppFrame: proposal.selectedAppFrame ?? 0,
    };

    // Simulate the Tauri emitTo JSON hop: bytes -> base64 -> JSON -> base64 -> bytes.
    const transported = JSON.parse(JSON.stringify(toTransportPayload(payload)));
    const restored = fromTransportPayload(transported);

    // The restored payload must still satisfy the closed apply-payload validator
    // (the raw JSON round-trip alone turns Uint8Array into index objects).
    expect(isPhysicPaintRotoPhysicalEditApplyPayload(restored)).toBe(true);
    expect((restored as { records: { payload: { bytes: unknown } }[] }).records[0]?.payload.bytes).toEqual(baseline[0].payload.bytes);
  });

  it('round-trips the apply RESULT through the parent->child emitTo hop (52.1 D-05)', async () => {
    const layer = physicLayer();
    mockLayers([layer]);
    const baseline = [makePhysicalRecord('A', 1), makePhysicalRecord('B', 3)];
    seedPhysicalDocument(layer.id, baseline, { enabled: false, mode: 'duplicate' });
    vi.spyOn(window, 'open').mockReturnValue({ focus: vi.fn() } as unknown as Window);
    const launch = await openPhysicPaintCanvas({ layer, frame: 1 });
    expect(launch.ok).toBe(true);
    if (!launch.ok) return;
    const leaseToken = acquirePhysicalLease(layer.id);
    const intent: PhysicPaintRotoPhysicalEditIntent = {
      kind: 'paste-key',
      destinationAppFrame: 2,
      destinationKeyId: null,
      newKeyId: 'pasted-key',
      clipboardPayload: baseline[0].payload,
    };
    const resolution = resolvePhysicPaintRotoPhysicalEdit({
      identities: baseline.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records: baseline,
      intent,
      parentEndExclusive: carriedRotoPhysical(launch.data).capacity,
      capacity: carriedRotoPhysical(launch.data).capacity,
      interpolationEnabled: false,
      loopClips: [],
      incomingInterpolationBreakKeyIds: [],
    });
    expect(resolution.ok).toBe(true);
    if (!resolution.ok) return;
    const proposal = resolution.proposal;
    const canonicalRecords = (proposal.nextRecords ?? []).map(({ kind: _kind, ...record }) => record);
    const payload = {
      kind: 'replace-roto-physical-map' as const,
      trackId: TEST_TRACK_ID,
      operationId: 'result-round-trip-paste-key',
      operationKind: 'paste-key' as const,
      intent,
      layerId: layer.id,
      leaseToken,
      startFrame: proposal.selectedAppFrame ?? 0,
      launchOperationId: launch.data.operationId,
      expectedRevision: carriedRotoPhysical(launch.data).revision,
      records: canonicalRecords,
      interpolationEnabled: false,
      interpolationMode: 'duplicate' as const,
      loopClips: [],
      incomingInterpolationBreakKeyIds: proposal.nextIncomingInterpolationBreakKeyIds ?? [],
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
      cursorAppFrame: proposal.selectedAppFrame ?? 0,
      ...(proposal.semanticDelta ? { semanticDelta: proposal.semanticDelta } : {}),
    };

    const result = await applyPhysicPaintPayload(payload);
    expect(result.ok).toBe(true);

    // Simulate the parent's emitTo JSON hop on the RESULT: bytes -> base64 ->
    // JSON -> base64 -> bytes. The child's isPhysicPaintApplyResult must accept
    // the restored result (the raw JSON round-trip alone turns the echoed
    // semanticDelta bytes into index objects and the child silently times out).
    const transported = JSON.parse(JSON.stringify(toTransportPayload(result)));
    const restored = fromTransportPayload(transported);
    expect(isPhysicPaintApplyResult(restored)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Quick 260921-c7x: live settlement-descriptor capture on the REAL stores.
//
// The cluster: a rail physical edit dies with "Ignored mismatched physics paint
// physical edit result." and then "Roto physical edit timed out." — and on a
// SECOND layer key moves are dead entirely. The settlement predicate
// (useRotoPhysicalEditCoordinator.ts:562-590) accepts a descriptor only when
// `detail.stagedRevision === pending.stagedRevision`, so any producer asymmetry
// between the child's staged revision and the parent's echoed revision makes
// EVERY edit on that track mismatch.
//
// This capture drives the real apply door (applyPhysicPaintPayload) against the
// real store with payloads built exactly as the coordinator builds them:
//   child staged revision -> buildPhysicPaintRotoPhysicalRevision(records,
//       interpolation, RAW staged clips, breaks, overrides)   (coordinator :2124)
//   wire clips            -> cloneLoopClips(RAW staged clips) (coordinator :2191)
//       = parsePhysicPaintRotoLoopClips(clips).map(normalizeLoopClipForPayload)
// Every descriptor below is recorded verbatim; the SUMMARY carries the raw run.
// ---------------------------------------------------------------------------
describe('260921-c7x physical-edit settlement descriptors', async () => {
  const SECOND_LAYER_ID = 'phys-layer-2';
  const SECOND_TRACK_ID = 'track-2';
  const CAPACITY = 60;
  const INTERPOLATION = { enabled: false, mode: 'duplicate' as const };

  /** The exact wire transform `cloneLoopClips` applies (coordinator :655). */
  function wireLoopClips(clips: readonly PhysicPaintRotoLoopClip[]): readonly PhysicPaintRotoLoopClip[] {
    return parsePhysicPaintRotoLoopClips(clips).map((clip) => normalizeLoopClipForPayload(clip));
  }

  /**
   * The exact child revision the coordinator stages (its `stagedRevision`), over
   * whatever clip collection is handed in — raw or wire-shaped.
   */
  function childRevision(
    records: Parameters<typeof buildPhysicPaintRotoPhysicalRevision>[0],
    clips: readonly PhysicPaintRotoLoopClip[],
    breaks: readonly string[] = [],
  ): string {
    return buildPhysicPaintRotoPhysicalRevision(
      records,
      INTERPOLATION,
      clips,
      breaks,
      [],
    );
  }

  /**
   * The live shape that carries the asymmetry: an Infinity clip. Parse cannot
   * hydrate it (`buildDefaultPhysicPaintRotoGroupLifecycle` returns null for
   * `repeat: 'infinity'`), so the store keeps it lifecycle-less while the wire
   * transform synthesizes the one-cycle lifecycle the payload validator demands.
   */
  const infinityClip: PhysicPaintRotoLoopClip = {
    loopId: 'loop-infinity',
    placementStart: 0,
    sourceKeyIds: ['A', 'B'],
    repeat: 'infinity',
    mode: 'static',
  };

  /** Resolve an intent the way the coordinator does, against the live store. */
  function resolveAgainstStore(input: {
    readonly layerId: string;
    readonly trackId: string;
    readonly records: ReturnType<typeof makePhysicalRecord>[];
    readonly intent: PhysicPaintRotoPhysicalEditIntent;
    readonly parentEndExclusive: number;
    readonly capacity: number;
  }) {
    return resolvePhysicPaintRotoPhysicalEdit({
      identities: input.records.map(({ keyId, appFrame }) => ({ keyId, appFrame })),
      records: input.records,
      intent: input.intent,
      parentEndExclusive: input.parentEndExclusive,
      capacity: input.capacity,
      interpolationEnabled: false,
      loopClips: storedClips(input.layerId, input.trackId),
      incomingInterpolationBreakKeyIds: [],
    });
  }

  /** The child's wire records: `recordsToApplyPayloadRecords` (drop `kind`). */
  function wireRecords(records: readonly { kind?: string }[]) {
    return records.map(({ kind: _kind, ...record }) => record);
  }

  /** A Phase 52 Reveal rail (kov): born lifecycle-complete, railKind 'reveal'. */
  function revealClip(endExclusive: number): PhysicPaintRotoLoopClip {
    return {
      loopId: 'reveal-rail-1',
      placementStart: 0,
      sourceKeyIds: ['bake-A', 'bake-B'],
      repeat: 1,
      mode: 'static',
      railKind: 'reveal',
      scriptId: 'action-reveal',
      motion: { deformation: 0, position: 0 },
      overrideColor: null,
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: endExclusive,
      visibleRanges: [{ start: 0, endExclusive }],
      frameOverrides: [],
    };
  }

  /**
   * Stage one edit exactly the way the coordinator stages it: resolve against
   * the live store, take the proposal's records, and take the proposal's clips
   * (`proposal.nextLoopClips ?? currentLoopClips`) — the RAW collection, which
   * is what the child hashes while the wire ships `cloneLoopClips` of it.
   */
  function stageFromProposal(input: {
    readonly layerId: string;
    readonly trackId: string;
    readonly records: ReturnType<typeof makePhysicalRecord>[];
    readonly capacity: number;
    readonly parentEndExclusive: number;
    readonly intent: PhysicPaintRotoPhysicalEditIntent;
  }) {
    const resolution = resolveAgainstStore(input);
    if (!resolution.ok) return null;
    const proposal = resolution.proposal;
    const records = proposal.nextRecords
      ?? proposal.orderedKeyIds.map((keyId) => {
        const current = input.records.find((record) => record.keyId === keyId);
        const appFrame = proposal.mapping.get(keyId);
        if (!current || appFrame === undefined) throw new Error(`Missing canonical ${keyId} record`);
        return movePhysicalRecord(current, appFrame);
      });
    const stagedClips = proposal.nextLoopClips ?? storedClips(input.layerId, input.trackId);
    return {
      intent: input.intent,
      records,
      stagedClips,
      childStagedRevision: childRevision(records, stagedClips),
      selectedKeyId: proposal.selectedKeyId,
      selectedAppFrame: proposal.selectedAppFrame,
    };
  }

  /**
   * Which ordinary intents a track carrying a rail will actually accept, and
   * which the resolver refuses outright. A refusal never reaches the settle
   * predicate at all, so the cluster's mismatch needs one of the accepted kinds.
   */
  function probeIntentBattery(input: {
    readonly layerId: string;
    readonly trackId: string;
    readonly records: ReturnType<typeof makePhysicalRecord>[];
    readonly capacity: number;
  }): { readonly accepted: readonly PhysicPaintRotoPhysicalEditIntent[]; readonly record: Record<string, string> } {
    const firstKeyId = input.records[0]?.keyId ?? 'A';
    const secondKeyId = input.records[1]?.keyId ?? firstKeyId;
    const candidates: readonly PhysicPaintRotoPhysicalEditIntent[] = [
      { kind: 'force-spacing', emptyFrames: 1, selectedKeyId: null },
      { kind: 'move-key', movedKeyId: firstKeyId, target: { kind: 'physical-cell', appFrame: 1 } },
      { kind: 'move-key-group', movedKeyIds: [firstKeyId, secondKeyId], grabbedKeyId: firstKeyId, target: { kind: 'physical-cell', appFrame: 1 } },
      { kind: 'duplicate-key', sourceKeyId: firstKeyId, newKeyId: `dup-${firstKeyId}` },
      { kind: 'delete-key', selectedKeyId: firstKeyId },
    ];
    const accepted: PhysicPaintRotoPhysicalEditIntent[] = [];
    const record: Record<string, string> = {};
    for (const intent of candidates) {
      const resolution = resolveAgainstStore({
        layerId: input.layerId,
        trackId: input.trackId,
        records: input.records,
        intent,
        parentEndExclusive: input.capacity,
        capacity: input.capacity,
      });
      record[intent.kind] = resolution.ok ? 'accepted' : resolution.failure.text;
      if (resolution.ok) accepted.push(intent);
    }
    return { accepted, record };
  }

  function seedTrack(
    layerId: string,
    trackId: string,
    records: ReturnType<typeof makePhysicalRecord>[],
    clips: readonly PhysicPaintRotoLoopClip[] = [],
    capacity = CAPACITY,
  ) {
    const result = physicPaintStore.replaceRotoPhysicalDocument(layerId, trackId, {
      capacity,
      realKeyRecords: records,
      interpolation: INTERPOLATION,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: records[0]?.appFrame ?? 0,
      revision: childRevision(records, clips),
      loopClips: clips,
      incomingInterpolationBreakKeyIds: [],
    });
    if (!result.ok) throw new Error(result.error);
    return result.document;
  }

  /** The live stored clip collection for a track (what the coordinator stages from). */
  function storedClips(layerId: string, trackId: string): readonly PhysicPaintRotoLoopClip[] {
    return physicPaintStore.getRotoPhysicalLoopClips(layerId, trackId);
  }

  /**
   * The parent's LIVE `currentRevision` gate (:1639) — the value `expectedRevision`
   * must equal. Derived from the STORE's clip collection, i.e. the raw shape.
   */
  function liveRevision(layerId: string, trackId: string): string {
    return physicPaintStore.getRotoPhysicalDocument(layerId, trackId)?.revision ?? '';
  }

  /**
   * Narrow a captured apply result onto the physical-edit fields the settlement
   * predicate keys on. The bridge's public return type is the wide payload
   * union, and its `error` is optional on the generic variant.
   */
  function capturedResult(result: PhysicPaintApplyResult): {
    readonly ok: boolean;
    readonly error: string | null;
    readonly stagedRevision: string;
    readonly acceptedRevision: string | null;
  } {
    const physical = result as {
      readonly ok: boolean;
      readonly error?: string;
      readonly stagedRevision?: string;
      readonly acceptedRevision?: string | null;
    };
    return {
      ok: physical.ok,
      error: physical.ok ? null : physical.error ?? null,
      stagedRevision: physical.stagedRevision ?? 'invalid-physical-revision',
      acceptedRevision: physical.acceptedRevision ?? null,
    };
  }

  /** A settleable force-spacing payload shaped exactly like the coordinator's. */
  function railEditPayload(input: {
    layerId: string;
    trackId: string;
    launchOperationId: string;
    expectedRevision: string;
    records: readonly PhysicPaintRotoRealKeyRecord[];
    wireClips: readonly PhysicPaintRotoLoopClip[];
    operationId: string;
    intent: PhysicPaintRotoPhysicalEditIntent;
    selection?: { readonly selectedKeyId: string | null; readonly selectedAppFrame: number | null };
  }) {
    return {
      kind: 'replace-roto-physical-map' as const,
      operationId: input.operationId,
      operationKind: input.intent.kind,
      intent: input.intent,
      layerId: input.layerId,
      trackId: input.trackId,
      leaseToken: acquirePhysicalLease(input.layerId, projectStore.projectContextId.peek(), input.trackId),
      startFrame: input.selection?.selectedAppFrame ?? 0,
      launchOperationId: input.launchOperationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: input.expectedRevision,
      records: input.records.map(({ kind: _kind, ...record }) => record),
      interpolationEnabled: INTERPOLATION.enabled,
      interpolationMode: INTERPOLATION.mode,
      loopClips: [...input.wireClips],
      incomingInterpolationBreakKeyIds: [],
      selectedKeyId: input.selection?.selectedKeyId ?? null,
      selectedAppFrame: input.selection?.selectedAppFrame ?? null,
      cursorAppFrame: input.selection?.selectedAppFrame ?? 0,
    };
  }

  beforeEach(() => {
    physicPaintStore.reset();
    resetEfxPaintStore();
    resetPhysicPaintDocumentSyncFrameState();
    _setPhysicPaintDocumentSyncFramePorts(null);
    registerDocument(makeTrackDocument('phys-layer-1', TEST_TRACK_ID));
    registerDocument(makeTrackDocument(SECOND_LAYER_ID, SECOND_TRACK_ID));
    mockLayers([
      physicLayer(),
      physicLayer({ id: SECOND_LAYER_ID, name: 'Physic Paint 2', source: { type: 'physic-paint', layerId: SECOND_LAYER_ID } }),
    ]);
    Object.defineProperty(globalThis, 'window', {
      value: {
        open: vi.fn().mockReturnValue({ focus: vi.fn() }),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.doUnmock('@tauri-apps/api/core');
    vi.resetModules();
    projectStore.closeProject();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      writable: true,
      configurable: true,
    });
  });

  it('H-A: one clip collection, two canonical revisions — the parent echo is not what the child staged', async () => {
    const layer = physicLayer();
    const records = [makePhysicalRecord('A', 0), makePhysicalRecord('B', 2)];
    seedTrack('phys-layer-1', TEST_TRACK_ID, records, [infinityClip]);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);
    const carried = carriedRotoPhysical(launch.data);

    const stored = storedClips('phys-layer-1', TEST_TRACK_ID);
    const wire = wireLoopClips(stored);
    const rawHash = childRevision(records, stored);
    const wireHash = childRevision(records, wire);

    // The child's own proposal + staging path (coordinator :2080-:2130): resolve
    // against the live store, stage the proposal's records, and stage the
    // proposal's clips — `proposal.nextLoopClips ?? currentLoopClips` — which are
    // the STORE's raw clips for an ordinary edit.
    const battery = probeIntentBattery({
      layerId: 'phys-layer-1',
      trackId: TEST_TRACK_ID,
      records,
      capacity: carried.capacity,
    });
    const intent = battery.accepted[0];
    const staged = intent
      ? stageFromProposal({
          layerId: 'phys-layer-1',
          trackId: TEST_TRACK_ID,
          records,
          capacity: carried.capacity,
          parentEndExclusive: carried.capacity,
          intent,
        })
      : null;
    let settled: { readonly ok: boolean; readonly error: string | null; readonly stagedRevision: string; readonly acceptedRevision: string | null } | null = null;
    if (staged) {
      const result = capturedResult(await applyPhysicPaintPayload(railEditPayload({
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        launchOperationId: launch.data.operationId,
        expectedRevision: liveRevision('phys-layer-1', TEST_TRACK_ID),
        records: staged.records,
        // The wire: `cloneLoopClips(stagedLoopClips)` (coordinator :2191).
        wireClips: wireLoopClips(staged.stagedClips),
        operationId: 'c7x-hA-infinity',
        intent: staged.intent,
        selection: { selectedKeyId: staged.selectedKeyId, selectedAppFrame: staged.selectedAppFrame },
      })));
      settled = {
        ok: result.ok,
        error: result.error,
        stagedRevision: result.stagedRevision,
        acceptedRevision: result.acceptedRevision,
      };
    }

    // RAW evidence (the SUMMARY ground truth).
    console.log('[c7x][H-A] captured descriptor', JSON.stringify({
      storedClipHasLifecycle: stored[0]?.syncState !== undefined,
      wireClipHasLifecycle: wire[0]?.syncState !== undefined,
      sameCollectionRawHash: rawHash,
      sameCollectionWireHash: wireHash,
      storeRevision: liveRevision('phys-layer-1', TEST_TRACK_ID),
      carriedRevision: carried.revision,
      resolverBattery: battery.record,
      chosenIntent: intent?.kind ?? null,
      childStagedRevision: staged?.childStagedRevision ?? null,
      settled,
    }));

    expect(stored[0]?.syncState).toBeUndefined();
    expect(wire[0]?.syncState).toBe('synchronized');
    // ONE REVISION AUTHORITY (260921-c7x): the stored raw shape and the wire
    // normalized shape are the same canonical document. Before the fix these
    // split (physical-525-* vs physical-587-*), the parent's canonical gate
    // refused the edit and echoed a revision the child never staged.
    expect(rawHash).toBe(wireHash);
    expect(settled?.ok, settled?.error ?? undefined).toBe(true);
    expect(settled?.stagedRevision).toBe(staged?.childStagedRevision);
    expect(settled?.acceptedRevision).toBe(staged?.childStagedRevision);
  });

  it('H-A: bisects which lifecycle term moves the revision', async () => {
    const records = [makePhysicalRecord('A', 0), makePhysicalRecord('B', 2)];
    const base = {
      loopId: 'loop-bisect',
      placementStart: 0,
      sourceKeyIds: ['A', 'B'],
      repeat: 2 as const,
      mode: 'static' as const,
    };
    const lifecycleComplete: PhysicPaintRotoLoopClip = {
      ...base,
      syncState: 'synchronized',
      provenanceState: 'attached',
      phaseOrigin: 0,
      originalEndExclusive: 4,
      visibleRanges: [{ start: 0, endExclusive: 4 }],
      frameOverrides: [],
    };
    const baselineHash = childRevision(records, [lifecycleComplete]);
    const bisection: Record<string, { readonly hash: string | null; readonly moved: boolean; readonly error?: string }> = {};
    const terms: readonly (readonly [string, Partial<PhysicPaintRotoLoopClip>])[] = [
      ['syncState', { syncState: 'modified' }],
      ['railKind', { railKind: 'reveal' }],
      ['provenanceState', { provenanceState: 'detached' }],
      ['phaseOrigin', { phaseOrigin: 1 }],
      ['originalEndExclusive', { originalEndExclusive: 6 }],
      ['visibleRanges', { visibleRanges: [{ start: 0, endExclusive: 6 }] }],
      ['frameOverrides', { frameOverrides: [{ appFrame: 2, keyId: 'B' }] }],
    ];
    for (const [name, patch] of terms) {
      try {
        const hash = childRevision(records, [{ ...lifecycleComplete, ...patch }]);
        bisection[name] = { hash, moved: hash !== baselineHash };
      } catch (error) {
        // A term the lifecycle guard refuses on its own is still evidence: the
        // term is part of the lifecycle block the lifecycle-less clip lacks.
        bisection[name] = {
          hash: null,
          moved: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    }
    // THE BISECTION: a FINITE lifecycle-less clip and its wire shape hash the
    // same, because the canonical encoder re-parses (and so re-hydrates) every
    // finite clip before encoding.
    const finiteLifecycleLessHash = childRevision(records, [base]);
    const finiteLifecycleLessWireHash = childRevision(records, wireLoopClips([base]));
    // An INFINITY clip cannot be hydrated — `buildDefaultPhysicPaintRotoGroupLifecycle`
    // returns null for it — so the stored shape omits the lifecycle block while the
    // wire shape carries the synthesized one, and the two revisions split.
    const infinityLifecycleLessHash = childRevision(records, [infinityClip]);
    const infinityLifecycleLessWireHash = childRevision(records, wireLoopClips([infinityClip]));

    console.log('[c7x][H-A bisect] captured terms', JSON.stringify({
      baselineHash,
      finiteLifecycleLessHash,
      finiteLifecycleLessWireHash,
      finiteDiverges: finiteLifecycleLessHash !== finiteLifecycleLessWireHash,
      infinityLifecycleLessHash,
      infinityLifecycleLessWireHash,
      infinityDiverges: infinityLifecycleLessHash !== infinityLifecycleLessWireHash,
      terms: bisection,
    }));

    // Every lifecycle term is a fingerprint term; flipping any single one moves
    // the hash (terms that the lifecycle guard refuses standalone are recorded
    // with their guard error instead).
    for (const [name, entry] of Object.entries(bisection)) {
      if (entry.error) continue;
      expect(entry.moved, `${name} must be a canonical term`).toBe(true);
    }
    // The wire transform is a hash identity for finite clips...
    expect(finiteLifecycleLessWireHash).toBe(baselineHash);
    expect(finiteLifecycleLessHash).toBe(finiteLifecycleLessWireHash);
    // ...and, after 260921-c7x, for Infinity clips too: the canonical encoder
    // resolves the lifecycle through the single authority
    // (`resolvePhysicPaintRotoLoopClipLifecycle`), so a lifecycle-less clip and
    // its normalized counterpart encode as ONE document.
    expect(infinityLifecycleLessHash).toBe(infinityLifecycleLessWireHash);
  });

  it('H-B: a pre-resolution reject recomputes the revision from the wire payload', async () => {
    const layer = physicLayer();
    const records = [makePhysicalRecord('A', 0), makePhysicalRecord('B', 2)];
    seedTrack('phys-layer-1', TEST_TRACK_ID, records, [infinityClip]);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);
    const stored = storedClips('phys-layer-1', TEST_TRACK_ID);

    const movedRecords = [movePhysicalRecord(records[0], 1), records[1]];
    const intent: PhysicPaintRotoPhysicalEditIntent = {
      kind: 'move-key',
      movedKeyId: 'A',
      target: { kind: 'physical-cell', appFrame: 1 },
    };
    // What the CHILD staged: the moved records over its RAW staged clips.
    const childStagedRevision = childRevision(movedRecords, stored);

    // Deliberately stale: the parent rejects at the revision gate (:1687), long
    // before any proposal parsing.
    const staleResult = capturedResult(await applyPhysicPaintPayload(railEditPayload({
      layerId: 'phys-layer-1',
      trackId: TEST_TRACK_ID,
      launchOperationId: launch.data.operationId,
      expectedRevision: 'stale-revision-never-staged',
      records: movedRecords,
      wireClips: wireLoopClips(stored),
      operationId: 'c7x-hB-stale-revision',
      intent,
      selection: { selectedKeyId: 'A', selectedAppFrame: 1 },
    })));

    console.log('[c7x][H-B] captured descriptor', JSON.stringify({
      childStagedRevision,
      parentEchoStagedRevision: staleResult.stagedRevision,
      echoIsChildStaged: staleResult.stagedRevision === childStagedRevision,
      echoOverWireClips: childRevision(movedRecords, wireLoopClips(stored)),
      ok: staleResult.ok,
      error: staleResult.error,
    }));

    expect(staleResult.ok).toBe(false);
    // The pre-resolution echo is the wire recompute (proved by echoIsChildStaged
    // above). After 260921-c7x that wire recompute IS the child's staged
    // revision, so even this reject path can no longer hand the child a
    // revision it never staged — the settlement predicate sees one identity.
    expect(staleResult.stagedRevision).toBe(childStagedRevision);
  });

  it('H-B: a ref-expansion failure answers with no staged revision at all', async () => {
    const layer = physicLayer();
    const records = [makePhysicalRecord('A', 0), makePhysicalRecord('B', 2)];
    seedTrack('phys-layer-1', TEST_TRACK_ID, records, [infinityClip]);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);
    const leaseToken = acquirePhysicalLease('phys-layer-1');
    const movedRecords = [movePhysicalRecord(records[0], 1), records[1]];
    const intent: PhysicPaintRotoPhysicalEditIntent = {
      kind: 'move-key',
      movedKeyId: 'A',
      target: { kind: 'physical-cell', appFrame: 1 },
    };
    const payload = {
      kind: 'replace-roto-physical-map' as const,
      operationId: 'c7x-hB-ref-expansion-failure',
      operationKind: 'move-key' as const,
      intent,
      layerId: 'phys-layer-1',
      trackId: TEST_TRACK_ID,
      leaseToken,
      startFrame: 1,
      launchOperationId: launch.data.operationId,
      projectContextId: projectStore.projectContextId.peek(),
      expectedRevision: liveRevision('phys-layer-1', TEST_TRACK_ID),
      // 52.1 Part 2: unchanged records ride as content refs; a token mismatch
      // fails the expansion closed before the parent can hash anything real.
      records: [
        { keyId: 'A', appFrame: 1, refToken: 'token-mismatch' },
        wireRecords(movedRecords)[1],
      ],
      interpolationEnabled: false,
      interpolationMode: 'duplicate' as const,
      loopClips: wireLoopClips(storedClips('phys-layer-1', TEST_TRACK_ID)),
      incomingInterpolationBreakKeyIds: [] as string[],
      selectedKeyId: 'A',
      selectedAppFrame: 1,
      cursorAppFrame: 1,
    };

    let captured: Awaited<ReturnType<typeof applyPhysicPaintPayload>> | undefined;
    let listener: ((event: MessageEvent) => void) | undefined;
    const child = { postMessage: vi.fn() };
    vi.spyOn(window, 'addEventListener').mockImplementation((event, cb) => {
      if (event === 'message') listener = cb as (event: MessageEvent) => void;
    });
    vi.spyOn(window, 'dispatchEvent').mockReturnValue(true);
    await installPhysicPaintApplyListener((result) => { captured = result; });
    listener?.({
      origin: 'http://localhost:1420',
      data: { type: PHYSIC_PAINT_APPLY_EVENT, payload },
      source: child as unknown as MessageEventSource,
    } as MessageEvent);
    for (let tick = 0; tick < 3; tick += 1) await new Promise((resolve) => setTimeout(resolve, 0));

    console.log('[c7x][H-B ref] captured descriptor', JSON.stringify({
      ok: captured?.ok,
      error: (captured as { error?: string } | undefined)?.error ?? null,
      stagedRevision: (captured as { stagedRevision?: string } | undefined)?.stagedRevision ?? null,
      hasStagedRevisionField: captured !== undefined && 'stagedRevision' in captured,
    }));

    expect(captured?.ok).toBe(false);
    // The child receives a revision it never staged — the fallback recompute
    // cannot even parse the ref-shaped records it was handed.
    expect((captured as { stagedRevision?: string } | undefined)?.stagedRevision)
      .toBe('invalid-physical-revision');
  });

  it('layer-2 leg: a second layer settles with layer-1 parity', async () => {
    const layerOne = physicLayer();
    const layerTwo = physicLayer({
      id: SECOND_LAYER_ID,
      name: 'Physic Paint 2',
      source: { type: 'physic-paint', layerId: SECOND_LAYER_ID },
    });
    const layerOneRecords = [makePhysicalRecord('A', 0), makePhysicalRecord('B', 2)];
    const layerTwoRecords = [makePhysicalRecord('A', 0), makePhysicalRecord('B', 2)];
    seedTrack('phys-layer-1', TEST_TRACK_ID, layerOneRecords, []);
    seedTrack(SECOND_LAYER_ID, SECOND_TRACK_ID, layerTwoRecords, []);

    const launchOne = await openPhysicPaintCanvas({ layer: layerOne, frame: 0 });
    if (!launchOne.ok) throw new Error(launchOne.error);
    const launchTwo = await openPhysicPaintCanvas({ layer: layerTwo, frame: 0 });
    if (!launchTwo.ok) throw new Error(launchTwo.error);

    const intent: PhysicPaintRotoPhysicalEditIntent = {
      kind: 'move-key',
      movedKeyId: 'A',
      target: { kind: 'physical-cell', appFrame: 1 },
    };
    const runLayer = async (input: {
      readonly layerId: string;
      readonly trackId: string;
      readonly launchOperationId: string;
      readonly expectedRevision: string;
      readonly records: readonly PhysicPaintRotoRealKeyRecord[];
      readonly operationId: string;
    }) => capturedResult(await applyPhysicPaintPayload(railEditPayload({
      ...input,
      wireClips: [],
      intent,
      selection: { selectedKeyId: 'A', selectedAppFrame: 1 },
    })));

    const one = await runLayer({
      layerId: 'phys-layer-1',
      trackId: TEST_TRACK_ID,
      launchOperationId: launchOne.data.operationId,
      expectedRevision: carriedRotoPhysical(launchOne.data).revision,
      records: [movePhysicalRecord(layerOneRecords[0], 1), layerOneRecords[1]],
      operationId: 'c7x-layer-1',
    });
    const two = await runLayer({
      layerId: SECOND_LAYER_ID,
      trackId: SECOND_TRACK_ID,
      launchOperationId: launchTwo.data.operationId,
      expectedRevision: carriedRotoPhysical(launchTwo.data).revision,
      records: [movePhysicalRecord(layerTwoRecords[0], 1), layerTwoRecords[1]],
      operationId: 'c7x-layer-2',
    });

    console.log('[c7x][layer-2] captured descriptors', JSON.stringify({
      layerOne: { ok: one.ok, error: one.error, stagedRevision: one.stagedRevision, acceptedRevision: one.acceptedRevision },
      layerTwo: { ok: two.ok, error: two.error, stagedRevision: two.stagedRevision, acceptedRevision: two.acceptedRevision },
    }));

    // Layer/track identity must never change the settlement outcome.
    expect(one.ok, one.error ?? undefined).toBe(true);
    expect(two.ok, two.error ?? undefined).toBe(true);
    expect(two.stagedRevision).toBe(one.stagedRevision);
    expect(physicPaintStore.getRotoPhysicalDocument(SECOND_LAYER_ID, SECOND_TRACK_ID)?.realKeyRecords
      .find((record) => record.keyId === 'A')?.appFrame).toBe(1);
    // Layer 1 is untouched by layer 2's edit.
    expect(physicPaintStore.getRotoPhysicalDocument('phys-layer-1', TEST_TRACK_ID)?.realKeyRecords
      .find((record) => record.keyId === 'A')?.appFrame).toBe(1);
  });

  it('reveal probe: a reveal rail is lifecycle-complete at birth, so its wire shape is identity', async () => {
    const layer = physicLayer();
    const records = [makePhysicalRecord('bake-A', 0), makePhysicalRecord('bake-B', 2)];
    seedTrack('phys-layer-1', TEST_TRACK_ID, records, [revealClip(4)]);
    const launch = await openPhysicPaintCanvas({ layer, frame: 0 });
    if (!launch.ok) throw new Error(launch.error);
    const carried = carriedRotoPhysical(launch.data);

    const stored = storedClips('phys-layer-1', TEST_TRACK_ID);
    const battery = probeIntentBattery({
      layerId: 'phys-layer-1',
      trackId: TEST_TRACK_ID,
      records,
      capacity: carried.capacity,
    });
    const intent = battery.accepted[0];
    const staged = intent
      ? stageFromProposal({
          layerId: 'phys-layer-1',
          trackId: TEST_TRACK_ID,
          records,
          capacity: carried.capacity,
          parentEndExclusive: carried.capacity,
          intent,
        })
      : null;
    let settled: { readonly ok: boolean; readonly error: string | null; readonly stagedRevision: string } | null = null;
    if (staged) {
      const result = capturedResult(await applyPhysicPaintPayload(railEditPayload({
        layerId: 'phys-layer-1',
        trackId: TEST_TRACK_ID,
        launchOperationId: launch.data.operationId,
        expectedRevision: liveRevision('phys-layer-1', TEST_TRACK_ID),
        records: staged.records,
        wireClips: wireLoopClips(staged.stagedClips),
        operationId: 'c7x-reveal-unchanged',
        intent: staged.intent,
        selection: { selectedKeyId: staged.selectedKeyId, selectedAppFrame: staged.selectedAppFrame },
      })));
      settled = {
        ok: result.ok,
        error: result.error,
        stagedRevision: result.stagedRevision,
      };
    }

    console.log('[c7x][reveal] captured descriptor', JSON.stringify({
      railKind: stored[0]?.railKind,
      hasLifecycleAtBirth: stored[0]?.syncState !== undefined,
      normalizeReturnsSameReference: stored[0] !== undefined
        && normalizeLoopClipForPayload(stored[0]) === stored[0],
      childStagedRevision: childRevision(records, stored),
      wireRevision: childRevision(records, wireLoopClips(stored)),
      resolverBattery: battery.record,
      chosenIntent: intent?.kind ?? null,
      stagedRevisionFromProposal: staged?.childStagedRevision ?? null,
      settled,
    }));

    expect(stored[0]?.railKind).toBe('reveal');
    // Born lifecycle-complete: the wire transform is identity on it, so there is
    // exactly ONE canonical revision. Reveal identity alone is NOT the divergence.
    expect(normalizeLoopClipForPayload(stored[0]!)).toBe(stored[0]);
    expect(childRevision(records, stored)).toBe(childRevision(records, wireLoopClips(stored)));
    // THE CONTRAST with H-A: the SAME intent through the SAME gate SETTLES here,
    // because this clip has one canonical revision instead of two.
    expect(settled?.ok, settled?.error ?? undefined).toBe(true);
    expect(settled?.stagedRevision).toBe(staged?.childStagedRevision);
    // A stretched span, by contrast, is a canonical term — a stretch can never
    // ride through the settle path as an unrecomputed echo.
    expect(childRevision(records, wireLoopClips([revealClip(6)])))
      .not.toBe(childRevision(records, wireLoopClips(stored)));
  });
});

describe('Studio window opens on the main window geometry (quick 260923-i17)', () => {
  interface ReportedGeometry { x: number; y: number; width: number; height: number }
  interface OpenPayload {
    context: { layerId: string; startFrame: number };
    bounds?: ReportedGeometry;
  }

  beforeEach(() => {
    physicPaintStore.reset();
    resetEfxPaintStore();
    resetPhysicPaintDocumentSyncFrameState();
    _setPhysicPaintDocumentSyncFramePorts(null);
    registerTrackDocument('phys-layer-1');
    setParentSequence([physicLayer()], 600);
    vi.resetModules();
    Object.defineProperty(globalThis, 'window', {
      value: {
        open: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.doUnmock('@tauri-apps/api/core');
    vi.doUnmock('@tauri-apps/api/window');
    vi.resetModules();
    projectStore.closeProject();
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      writable: true,
      configurable: true,
    });
  });

  // Registers the Tauri window doMock from a mutable reported-geometry object:
  // getByLabel('main') resolves a double whose outerPosition/innerSize read
  // `reported.current` at call time (null => no main window), any other label
  // resolves null. Mutating `reported.current` between opens proves the read
  // is fresh per open (no cache, no persistence).
  function doMockMainWindowGeometry(reported: { current: ReportedGeometry | null }): void {
    vi.doMock('@tauri-apps/api/window', () => ({
      Window: {
        getByLabel: vi.fn(async (label: string) => {
          if (label !== 'main') return null;
          const geometry = reported.current;
          if (!geometry) return null;
          return {
            outerPosition: async () => ({ x: geometry.x, y: geometry.y }),
            innerSize: async () => ({ width: geometry.width, height: geometry.height }),
          };
        }),
      },
    }));
  }

  // Proven Tauri-branch harness (see 'opens Tauri physics paint through the
  // native command'): window redefineProperty + core doMock (isTauri true) +
  // window doMock + dynamic re-import of the bridge + fresh document +
  // sequences copy into the fresh store instances.
  async function openThroughTauri(reported: { current: ReportedGeometry | null }) {
    Object.defineProperty(globalThis, 'window', {
      value: {
        ...window,
        open: vi.fn(),
        location: { origin: 'http://localhost:1420' },
      },
      writable: true,
      configurable: true,
    });
    const invoke = vi.fn().mockResolvedValue({
      label: 'efx-physic-paint',
      visibleBefore: false,
      minimizedBefore: false,
      visible: true,
      minimized: false,
      displaySleepAsserted: true,
    });
    vi.doMock('@tauri-apps/api/core', () => ({ isTauri: () => true, invoke }));
    doMockMainWindowGeometry(reported);
    const { openPhysicPaintCanvas: openCanvas } = await import('./physicPaintBridge');
    const { registerDocument: registerFreshDocument } = await import('../stores/efxPaintStore');
    registerFreshDocument(makeTrackDocument('phys-layer-1'));
    const { sequenceStore: nativeSequenceStore } = await import('../stores/sequenceStore');
    nativeSequenceStore.sequences.value = sequenceStore.sequences.peek();
    return { invoke, openCanvas };
  }

  function openWindowCalls(invoke: { mock: { calls: unknown[][] } }): OpenPayload[] {
    return invoke.mock.calls
      .filter(([command]) => command === 'open_physics_paint_window')
      .map(([, args]) => args as OpenPayload);
  }

  // Reads the open_physics_paint_window region of the Rust source; both
  // anchors must be found — a missing anchor fails as an assertion, never as
  // a slice crash.
  function readStudioOpenCommandRegion(): string {
    const source = readFileSync(fileURLToPath(new URL('../../src-tauri/src/lib.rs', import.meta.url)), 'utf8');
    const start = source.indexOf('async fn open_physics_paint_window');
    const end = source.indexOf('fn physics_paint_url');
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    return source.slice(start, end);
  }

  it('control: the Tauri-branch open still carries the launch context', async () => {
    const { invoke, openCanvas } = await openThroughTauri({
      current: { x: 111, y: 222, width: 1440, height: 900 },
    });

    const result = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(result.ok).toBe(true);
    const payloads = openWindowCalls(invoke);
    expect(payloads).toHaveLength(1);
    expect(payloads[0].context.layerId).toBe('phys-layer-1');
    expect(payloads[0].context.startFrame).toBe(4);
    expect(window.open).not.toHaveBeenCalled();
  });

  it('passes the main window bounds read at open time to the native command', async () => {
    const { invoke, openCanvas } = await openThroughTauri({
      current: { x: 111, y: 222, width: 1440, height: 900 },
    });

    const result = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(result.ok).toBe(true);
    const payloads = openWindowCalls(invoke);
    expect(payloads).toHaveLength(1);
    expect(payloads[0].bounds).toEqual({ x: 111, y: 222, width: 1440, height: 900 });
  });

  it('re-reads the main window bounds on every open, including negative origins', async () => {
    const reported: { current: ReportedGeometry | null } = {
      current: { x: 111, y: 222, width: 1440, height: 900 },
    };
    const { invoke, openCanvas } = await openThroughTauri(reported);

    const first = await openCanvas({ layer: physicLayer(), frame: 4 });
    reported.current = { x: -1280, y: 64, width: 1024, height: 680 };
    const second = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    const payloads = openWindowCalls(invoke);
    expect(payloads).toHaveLength(2);
    expect(payloads[0].bounds).toEqual({ x: 111, y: 222, width: 1440, height: 900 });
    expect(payloads[1].bounds).toEqual({ x: -1280, y: 64, width: 1024, height: 680 });
  });

  it('refuses to open when the main window geometry cannot be read', async () => {
    const { invoke, openCanvas } = await openThroughTauri({ current: null });

    const result = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('main window geometry');
    expect(invoke).not.toHaveBeenCalled();
    expect(window.open).not.toHaveBeenCalled();
  });

  it('refuses to open when the main window geometry reports a non-finite size', async () => {
    const { invoke, openCanvas } = await openThroughTauri({
      current: { x: 0, y: 0, width: Number.NaN, height: 600 },
    });

    const result = await openCanvas({ layer: physicLayer(), frame: 4 });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('main window geometry');
    expect(invoke).not.toHaveBeenCalled();
    expect(window.open).not.toHaveBeenCalled();
  });

  it('the Rust command declares and applies the Studio window bounds', () => {
    const region = readStudioOpenCommandRegion();
    expect(region).toContain('StudioWindowBounds');
    expect(region).toContain('set_position');
    expect(region).toContain('set_size');
  });

  it('the Rust command performs no centred placement', () => {
    const region = readStudioOpenCommandRegion();
    // Deliberate in-test negative: the mirror law forbids centred placement
    // anywhere in this command (both the builder arm and the post-show arm).
    expect(region).not.toMatch(/center\s*\(/);
  });
});

// ---------------------------------------------------------------------------
// 261009-ofk: audio stays a disk reference — never copied into the package.
// ---------------------------------------------------------------------------

describe('importAudio never-copy law (261009-ofk)', () => {
  it('returns sourcePath verbatim and calls neither mkdir nor copyFile', async () => {
    const copyFile = vi.fn();
    const mkdir = vi.fn();
    vi.doMock('@tauri-apps/plugin-fs', () => ({ copyFile, mkdir }));

    const ports = createPhysicPaintImageImportStatePorts();
    const pickerPath = '/Users/test/Music/take.wav';
    const result = await ports.importAudio!([pickerPath], '/project');

    expect(result).not.toBeNull();
    expect(result!.refs).toHaveLength(1);
    expect(result!.refs[0].sourcePath).toBe(pickerPath);
    expect(result!.errors).toHaveLength(0);

    // Never-copy: the chosen file stays where it lives.
    expect(copyFile).not.toHaveBeenCalled();
    expect(mkdir).not.toHaveBeenCalled();

    vi.doUnmock('@tauri-apps/plugin-fs');
  });

  it('registers a second distinct path as a separate ref', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    const pathA = '/Users/test/Music/take-a.wav';
    const pathB = '/Users/test/Music/take-b.wav';
    const result = await ports.importAudio!([pathA, pathB], '/project');

    expect(result).not.toBeNull();
    expect(result!.refs).toHaveLength(2);
    expect(result!.refs[0].sourcePath).toBe(pathA);
    expect(result!.refs[1].sourcePath).toBe(pathB);
    // Distinct gallery ids for distinct paths.
    expect(result!.refs[0].id).not.toBe(result!.refs[1].id);
  });
});

// ---------------------------------------------------------------------------
// 63-05 (D-15 / D-20 / T-63-04): the brush-tip realm channels.
//
// Laws pinned here:
//   1. The catalog payload guard is total and fail-closed: an unknown member
//      (including the retired `webpBase64` and `asset` legs), a non-string id,
//      a mask that is not exactly TIP_MASK_BYTES after decode, a missing
//      library `digest` or `textureRotation`, or a built-in-category entry
//      refuses the WHOLE payload, and it never throws.
//   2. A Studio import request reaches the main realm's MACHINE LIBRARY and
//      the answer echoes the SAME operationId, with the catalog push emitted
//      BEFORE the answer.
//   3. The Studio's mount pull republishes a fresh snapshot and always
//      removes its one-shot listener (including on timeout).
//   4. The receiver hook and both main-realm installs are wired in their
//      production mount points.
// ---------------------------------------------------------------------------

const BRUSH_DIGEST = 'd'.repeat(64);

/** One machine-library row as `brush_library_write` returns it. */
const BRUSH_LIBRARY_ROW = {
  id: `wc/custom-${BRUSH_DIGEST.slice(0, 12)}`,
  name: 'stamp.png',
  digest: BRUSH_DIGEST,
  textureRotation: 0,
  createdAt: '2026-11-16T10:00:00Z',
  tip: 1,
  aspect: 1,
  rotation: 1,
  sizeCurve: 1,
  scatter: 1,
  capacity: 1,
  grain: 1,
  wetRound: 1,
};

function brushWireTip(id: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    category: 'custom',
    name: `Tip ${id}`,
    tip: 1,
    aspect: 1,
    rotation: 1,
    sizeCurve: 1,
    scatter: 1,
    capacity: 1,
    grain: 1,
    wetRound: 1,
    ...overrides,
  };
}

/** One otherwise-valid catalog entry: tip + the two required library fields. */
function brushWireEntry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    tip: brushWireTip('wc/custom-wire-1'),
    digest: BRUSH_DIGEST,
    textureRotation: 0,
    ...overrides,
  };
}

function brushCatalogPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    libraryRevision: 0,
    entries: [{
      ...brushWireEntry(),
      maskBase64: bytesToBase64(new Uint8Array(TIP_MASK_BYTES).fill(4)),
    }],
    unavailableTipIds: ['wc/custom-gone'],
    ...overrides,
  };
}

function installBridgeWindow(): void {
  Object.defineProperty(globalThis, 'window', {
    value: {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      location: { origin: 'http://localhost:1420' },
      // A stray real-Tauri unlisten can run against this stub window after a
      // mock reset; the real _unlisten reads unregisterListener off this
      // object, so without the stub it rejects with 'undefined.unregisterListener'.
      __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: vi.fn() },
      // Delegate at CALL time so vi.useFakeTimers() governs the bridge waits.
      setTimeout: (handler: () => void, timeout: number) => setTimeout(handler, timeout),
      clearTimeout: (handle: ReturnType<typeof setTimeout>) => clearTimeout(handle),
    },
    writable: true,
    configurable: true,
  });
}

/**
 * Mark this window as a Tauri runtime (the transport branch under test). The
 * `invoke` stub is not used by the code paths here — the event module is
 * mocked per test — but a prior suite's `projectStore.closeProject()` leaves
 * an async script-library publish in flight, and if that lands while this
 * window is installed it must not reject on a missing `invoke`.
 */
function markTauriRuntime(): void {
  Object.defineProperty(window, '__TAURI_INTERNALS__', {
    value: {
      invoke: vi.fn(async () => undefined),
      // A stray in-flight call from an earlier suite can resolve against the
      // REAL event module after a mock reset; without these the real listen
      // throws mid-suite. Stubbing them keeps such a stray call inert.
      transformCallback: vi.fn(() => 1),
      unregisterCallback: vi.fn(),
    },
    configurable: true,
  });
}

describe('63-05 brush-tip realm channels', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.doUnmock('@tauri-apps/api/event');
    vi.doUnmock('./ipc');
    vi.resetModules();
    Object.defineProperty(globalThis, 'window', { value: originalWindow, writable: true, configurable: true });
  });

  describe('catalog payload guard (T-63-04)', () => {
    it('accepts a well-formed custom snapshot and an unavailable entry with neither byte field', () => {
      const payload = brushCatalogPayload({
        entries: [
          { ...brushWireEntry(), maskBase64: bytesToBase64(new Uint8Array(TIP_MASK_BYTES)) },
          brushWireEntry({ tip: brushWireTip('wc/custom-wire-2'), digest: 'e'.repeat(64), textureRotation: -180 }),
        ],
      });
      expect(isPhysicPaintBrushCatalogPayload(payload)).toBe(true);
    });

    it('refuses an unknown member shape', () => {
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({ extra: true }))).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ tip: brushWireTip('wc/custom-wire-1', { mask: 'AAAA' }) })],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ bytes: 'AAAA' })],
        unavailableTipIds: [],
      })).toBe(false);
    });

    it('refuses a non-string id and a non-custom category', () => {
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ tip: brushWireTip('wc/custom-wire-1', { id: 7 }) })],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ tip: brushWireTip('wc/round-1', { category: 'round' }) })],
        unavailableTipIds: [],
      })).toBe(false);
    });

    it('refuses a mask that is not exactly TIP_MASK_BYTES after decode', () => {
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ maskBase64: bytesToBase64(new Uint8Array(TIP_MASK_BYTES - 1)) })],
        unavailableTipIds: [],
      })).toBe(false);
    });

    // quick 261116-inu: the payload carries no WebP bytes leg any more — the
    // machine library owns the files, so the member is refused outright.
    it('refuses a webpBase64 member (the library owns the files)', () => {
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ webpBase64: bytesToBase64(new Uint8Array(25)) })],
        unavailableTipIds: [],
      })).toBe(false);
    });

    it('refuses duplicate ids and never throws on foreign input', () => {
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry(), brushWireEntry()],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload(null)).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload('garbage')).toBe(false);
    });

    // quick 261116-inu: `digest` and `textureRotation` are REQUIRED on the
    // wire — the child realm has no other way to learn them — and the payload
    // is machine-scoped: the legacy project `contextId` key is refused.
    it('refuses an entry missing its digest or rotation, a bad revision and a legacy contextId', () => {
      const entry = brushWireEntry();
      const { digest: _digest, ...withoutDigest } = entry;
      const withoutRotation = { tip: brushWireTip('wc/custom-wire-1'), digest: BRUSH_DIGEST };
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [withoutDigest],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [withoutRotation],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ digest: 'D'.repeat(64) })],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [brushWireEntry({ textureRotation: 3700 })],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        contextId: 'ctx-legacy',
        entries: [],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: -1,
        entries: [],
        unavailableTipIds: [],
      })).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 1.5,
        entries: [],
        unavailableTipIds: [],
      })).toBe(false);
    });

    it('refuses non-canonical base64 without throwing (WR-01)', () => {
      const badMaskPayload = brushCatalogPayload({
        entries: [{ tip: brushWireTip('wc/custom-wire-1'), maskBase64: '!!!!' }],
      });
      expect(() => isPhysicPaintBrushCatalogPayload(badMaskPayload)).not.toThrow();
      expect(isPhysicPaintBrushCatalogPayload(badMaskPayload)).toBe(false);

      const badImport = { operationId: 'op-1', fileName: 'stamp.png', maskBase64: '!!!!' };
      expect(() => isPhysicPaintBrushImportRequest(badImport)).not.toThrow();
      expect(isPhysicPaintBrushImportRequest(badImport)).toBe(false);
    });

    it('pins the import request, result and catalog-request shapes', () => {
      const mask = bytesToBase64(new Uint8Array(TIP_MASK_BYTES));
      expect(isPhysicPaintBrushImportRequest({ operationId: 'op-1', fileName: 'stamp.png', maskBase64: mask })).toBe(true);
      expect(isPhysicPaintBrushImportRequest({ operationId: 'op-1', fileName: 'stamp.png', maskBase64: bytesToBase64(new Uint8Array(8)) })).toBe(false);
      expect(isPhysicPaintBrushImportRequest({ operationId: 'op-1', fileName: 'stamp.png', maskBase64: mask, projectDir: '/tmp' })).toBe(false);
      expect(isPhysicPaintBrushCatalogRequest({ operationId: 'op-2' })).toBe(true);
      expect(isPhysicPaintBrushCatalogRequest({ operationId: 'op-2', scriptScope: 'all' })).toBe(false);
      expect(isPhysicPaintBrushImportResult({ operationId: 'op-1', ok: true, entry: brushWireTip('wc/custom-wire-1') })).toBe(true);
      expect(isPhysicPaintBrushImportResult({ operationId: 'op-1', ok: true })).toBe(false);
      expect(isPhysicPaintBrushImportResult({ operationId: 'op-1', ok: false, reason: 'bad-mask' })).toBe(true);
      expect(isPhysicPaintBrushImportResult({ operationId: 'op-1', ok: false, reason: 'not-a-reason' })).toBe(false);
    });

    // 63-12 (TIP-01): the mask law is byte-exact at the wire guard — exactly
    // 36,864 decoded bytes, refused one byte either side.
    it('pins the import wire guard at exactly 36,864 decoded mask bytes (TIP-01)', () => {
      const importWire = (bytes: number) => ({
        operationId: 'op-tip',
        fileName: 'tip.png',
        maskBase64: bytesToBase64(new Uint8Array(bytes)),
      });
      expect(isPhysicPaintBrushImportRequest(importWire(TIP_MASK_BYTES))).toBe(true);
      expect(isPhysicPaintBrushImportRequest(importWire(TIP_MASK_BYTES - 1))).toBe(false);
      expect(isPhysicPaintBrushImportRequest(importWire(TIP_MASK_BYTES + 1))).toBe(false);
    });

    // quick 261212-p1x / T-261212-p1x-04: the optional `clones` leg. It is
    // fail-closed WHOLESALE like every other member — one malformed clone row
    // refuses the payload whole, and an absent leg still validates (the
    // `maskBase64` optional-member precedent).
    it('accepts a valid clones leg and refuses malformed clone members whole', () => {
      const cloneMask = bytesToBase64(new Uint8Array(TIP_MASK_BYTES).fill(6));
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 'wc/custom-wire-1', variant: 0, maskBase64: cloneMask }],
      }))).toBe(true);
      expect(isPhysicPaintBrushCatalogPayload({
        libraryRevision: 0,
        entries: [],
        unavailableTipIds: [],
        clones: [{ baseId: 'wc/custom-wire-1', variant: 3 }],
      })).toBe(true);
      // Optional leg: no `clones` key still validates.
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload())).toBe(true);

      // Unknown clone member shape.
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 'wc/custom-wire-1', variant: 0, extra: true }],
      }))).toBe(false);
      // Variant outside the four flips 0..3.
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 'wc/custom-wire-1', variant: 4 }],
      }))).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 'wc/custom-wire-1', variant: -1 }],
      }))).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 'wc/custom-wire-1', variant: 1.5 }],
      }))).toBe(false);
      // Non-string baseId, and a path-shaped baseId over the id cap.
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 7, variant: 0 }],
      }))).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: `../${'x'.repeat(300)}`, variant: 0 }],
      }))).toBe(false);
      // A mask that does not decode, or decodes to the wrong length.
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 'wc/custom-wire-1', variant: 0, maskBase64: '!!!!' }],
      }))).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [{ baseId: 'wc/custom-wire-1', variant: 0, maskBase64: bytesToBase64(new Uint8Array(TIP_MASK_BYTES - 1)) }],
      }))).toBe(false);
      // Not an array, or over the entry cap.
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({ clones: 'x' }))).toBe(false);
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: Array.from({ length: 4097 }, () => ({ baseId: 'wc/custom-wire-1', variant: 0 })),
      }))).toBe(false);
      // One `${baseId}#vN` slot may list once — a duplicate would let payload
      // order decide which bytes a recorded clone id replays (WR-02).
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({
        clones: [
          { baseId: 'wc/custom-wire-1', variant: 0, maskBase64: cloneMask },
          { baseId: 'wc/custom-wire-1', variant: 0 },
        ],
      }))).toBe(false);
      // The guard never throws on foreign input (WR-01).
      expect(() => isPhysicPaintBrushCatalogPayload(brushCatalogPayload({ clones: [null] }))).not.toThrow();
      expect(isPhysicPaintBrushCatalogPayload(brushCatalogPayload({ clones: [null] }))).toBe(false);
    });
  });

  describe('import round trip through the main realm', () => {
    // Re-importing the whole bridge graph under full-suite CPU contention is the
    // slow part; the default 5 s budget is not a property this test asserts.
    it('answers with the same operationId and publishes the catalog before the answer', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: Array<{ target: string; event: string; payload: unknown }> = [];
      const emitTo = vi.fn(async (target: string, event: string, payload: unknown) => {
        emits.push({ target, event, payload });
        await handlers.get(event)?.({ payload });
      });
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo,
      }));
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibraryWrite: vi.fn(async (name: string) => ({ ok: true, data: { ...BRUSH_LIBRARY_ROW, name } })) };
      });
      installBridgeWindow();
      markTauriRuntime();

      // The round trip dynamically imports this module three times; resolving
      // it under full-suite load is what can stretch the round trip, so
      // pre-warm the mocked transport before the bounded window opens.
      const eventApi = await import('@tauri-apps/api/event');
      expect(eventApi.emitTo).toBe(emitTo);

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');
      const watercolor = await import('@efxlab/efx-watercolor');
      expect(catalog.libraryRows.peek()).toHaveLength(0);

      const cleanup = await bridge.installPhysicPaintBrushImportListener();
      // The production 15 s bounded wait is pinned by its own test; this test
      // asserts the round trip, so run the wait on the fake clock where a
      // load-delayed round trip cannot become a false 'timed-out'.
      vi.useFakeTimers();
      let result: Awaited<ReturnType<typeof bridge.requestPhysicPaintBrushImport>>;
      try {
        result = await bridge.requestPhysicPaintBrushImport(new Uint8Array(TIP_MASK_BYTES).fill(7), 'stamp.png');
      } finally {
        cleanup();
      }

      expect(result.ok).toBe(true);
      expect(result.entry?.name).toBe('stamp.png');
      expect(result.entry?.id).toBe(BRUSH_LIBRARY_ROW.id);
      // Scope to this channel: a prior suite's in-flight project-context
      // publish (projectStore.closeProject leaves one) can land in the ledger
      // and must not shift the brush ordering under test.
      const brushEmits = emits.filter((entry) => entry.event.startsWith('physic-paint:brush-'));
      const request = brushEmits[0] as { target: string; event: string; payload: { operationId: string } };
      expect(request.target).toBe('main');
      expect(request.event).toBe(bridge.PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_EVENT);
      expect(request.payload.operationId).toBe(result.operationId);
      // Publish BEFORE answer.
      expect(brushEmits.map((entry) => entry.event)).toEqual([
        bridge.PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_EVENT,
        bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT,
        bridge.PHYSIC_PAINT_BRUSH_IMPORT_RESULT_EVENT,
      ]);
      // The push carries the new library row only, with no external path: the
      // row's digest and rotation are the ONLY way the child learns them.
      const pushed = brushEmits[1]!.payload as {
        libraryRevision: number;
        entries: Array<{
          tip: { id: string; category: string };
          digest: string;
          textureRotation: number;
          maskBase64?: string;
        }>;
        unavailableTipIds: string[];
      };
      expect(isPhysicPaintBrushCatalogPayload(pushed)).toBe(true);
      expect(pushed.libraryRevision).toBe(1);
      expect(pushed.entries).toHaveLength(1);
      expect(pushed.entries[0]!.tip.id).toBe(result.entry!.id);
      expect(pushed.entries[0]!.tip.category).toBe('custom');
      expect(pushed.entries[0]!.digest).toBe(BRUSH_DIGEST);
      expect(pushed.entries[0]!.textureRotation).toBe(0);
      expect(pushed.entries[0]!.maskBase64!.length > 0).toBe(true);
      // The main realm's MACHINE LIBRARY mutated too: one row, one mask.
      expect(catalog.libraryRows.peek()).toHaveLength(1);
      expect(catalog.libraryRevision.peek()).toBe(1);
      expect(watercolor.resolveMask(result.entry!.id)).toEqual(new Uint8Array(TIP_MASK_BYTES).fill(7));
    }, 20_000);

    // 63-12 (WR-04): a catalog publish that fails AFTER the mutation landed
    // must not destroy the answer. The import already changed project state
    // (D-15 — an import is not undoable), so the request still resolves ok and
    // the failure is a logged notification problem, not a Studio-visible timeout.
    it('answers success when the catalog publish rejects after the mutation landed (WR-04)', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: Array<{ target: string; event: string; payload: unknown }> = [];
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo: vi.fn(async (target: string, event: string, payload: unknown) => {
          emits.push({ target, event, payload });
          // Literal spelling: the factory is hoisted, so it cannot close over the module constant.
          if (event === 'physic-paint:brush-catalog') throw new Error('catalog push refused');
          await handlers.get(event)?.({ payload });
        }),
      }));
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibraryWrite: vi.fn(async (name: string) => ({ ok: true, data: { ...BRUSH_LIBRARY_ROW, name } })) };
      });
      installBridgeWindow();
      markTauriRuntime();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      // The round trip dynamically imports this module three times; resolving
      // it under full-suite load is what can stretch the round trip, so
      // pre-warm the mocked transport before the bounded window opens.
      const eventApi = await import('@tauri-apps/api/event');
      expect(eventApi.emitTo).toBeDefined();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');

      const cleanup = await bridge.installPhysicPaintBrushImportListener();
      vi.useFakeTimers();
      const result = await bridge.requestPhysicPaintBrushImport(new Uint8Array(TIP_MASK_BYTES).fill(2), 'larch.png');
      cleanup();

      expect(result.ok).toBe(true);
      expect(result.entry?.name).toBe('larch.png');
      // The landed mutation survives the failed notification: row + revision.
      expect(catalog.libraryRows.peek()).toHaveLength(1);
      expect(catalog.libraryRows.peek()[0]!.tip.id).toBe(result.entry!.id);
      expect(catalog.libraryRevision.peek()).toBe(1);
      // The publish was still attempted ahead of the answer.
      const brushEmits = emits.filter((entry) => entry.event.startsWith('physic-paint:brush-'));
      expect(brushEmits.map((entry) => entry.event)).toEqual([
        bridge.PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_EVENT,
        bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT,
        bridge.PHYSIC_PAINT_BRUSH_IMPORT_RESULT_EVENT,
      ]);
      expect(warn.mock.calls.some((call) => String(call[0]).includes('Brush catalog publish failed'))).toBe(true);
    });

    // 63-12 (WR-04): a throwing handler still answers through the Tauri
    // listener with a defined failure reason instead of a 15 s timeout.
    it('answers {ok:false, reason:encode-failed} when the library IPC rejects (WR-04)', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: Array<{ target: string; event: string; payload: unknown }> = [];
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo: vi.fn(async (target: string, event: string, payload: unknown) => {
          emits.push({ target, event, payload });
          await handlers.get(event)?.({ payload });
        }),
      }));
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibraryWrite: vi.fn(async () => { throw new Error('library transport refused'); }) };
      });
      installBridgeWindow();
      markTauriRuntime();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      // The round trip dynamically imports this module three times; resolving
      // it under full-suite load is what can stretch the round trip, so
      // pre-warm the mocked transport before the bounded window opens.
      const eventApi = await import('@tauri-apps/api/event');
      expect(eventApi.emitTo).toBeDefined();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');

      const cleanup = await bridge.installPhysicPaintBrushImportListener();
      vi.useFakeTimers();
      const result = await bridge.requestPhysicPaintBrushImport(new Uint8Array(TIP_MASK_BYTES).fill(5), 'pine.png');
      cleanup();

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.reason).toBe('encode-failed');
      expect(result.operationId.startsWith('physics-paint-brush-import-')).toBe(true);
      expect(catalog.libraryRows.peek()).toHaveLength(0);
      expect(catalog.libraryRevision.peek()).toBe(0);
      const brushEmits = emits.filter((entry) => entry.event.startsWith('physic-paint:brush-'));
      expect(brushEmits.map((entry) => entry.event)).toEqual([
        bridge.PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_EVENT,
        bridge.PHYSIC_PAINT_BRUSH_IMPORT_RESULT_EVENT,
      ]);
      expect(warn.mock.calls.some((call) => String(call[0]).includes('Brush import failed'))).toBe(true);
    });

    // 63-12 (WR-04): the window CustomEvent registration is total too — a
    // handler throw still dispatches a correlated, defined failure result.
    it('answers a named failure through the window CustomEvent registration (WR-04)', async () => {
      vi.resetModules();
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibraryWrite: vi.fn(async () => { throw new Error('library transport refused'); }) };
      });
      installBridgeWindow();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const bridge = await import('./physicPaintBridge');
      const cleanup = await bridge.installPhysicPaintBrushImportListener();

      const addEventListener = window.addEventListener as unknown as {
        mock: { calls: Array<[string, (event: Event) => void]> };
      };
      const registration = addEventListener.mock.calls
        .find(([name]) => name === bridge.PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_EVENT);
      expect(registration).toBeDefined();

      const dispatchEvent = window.dispatchEvent as unknown as { mock: { calls: Array<[Event]> } };
      registration![1]({
        detail: {
          operationId: 'op-window-1',
          fileName: 'yew.png',
          maskBase64: bytesToBase64(new Uint8Array(TIP_MASK_BYTES).fill(1)),
        },
      } as unknown as Event);

      // The CustomEvent registration answers through a microtask chain only;
      // a generous budget keeps the wait from flaking on a loaded machine.
      await vi.waitFor(() => {
        expect(
          dispatchEvent.mock.calls.some(([event]) => (event as CustomEvent).type === bridge.PHYSIC_PAINT_BRUSH_IMPORT_RESULT_EVENT),
        ).toBe(true);
      }, { timeout: 5_000 });
      cleanup();

      const answer = dispatchEvent.mock.calls
        .map(([event]) => event as CustomEvent)
        .find((event) => event.type === bridge.PHYSIC_PAINT_BRUSH_IMPORT_RESULT_EVENT)!;
      expect(answer.detail).toEqual({ operationId: 'op-window-1', ok: false, reason: 'encode-failed' });
      expect(warn.mock.calls.some((call) => String(call[0]).includes('Brush import failed'))).toBe(true);
    });

    it('drops a malformed request without publishing or mutating', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emitTo = vi.fn(async () => undefined);
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo,
      }));
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');
      const cleanup = await bridge.installPhysicPaintBrushImportListener();
      await handlers.get(bridge.PHYSIC_PAINT_BRUSH_IMPORT_REQUEST_EVENT)?.({ payload: { operationId: 'op-bad', fileName: 'x.png', maskBase64: 'AAAA' } });
      cleanup();

      expect(emitTo).not.toHaveBeenCalled();
      expect(catalog.customBrushTips.peek()).toHaveLength(0);
    });
  });

  describe('catalog pull', () => {
    it('resolves on a fresh snapshot and removes its listener', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: string[] = [];
      let unlisten: (() => void) | undefined;
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          unlisten = () => { handlers.delete(event); };
          return unlisten;
        }),
        emitTo: vi.fn(async (_target: string, event: string, payload: unknown) => {
          emits.push(event);
          await handlers.get(event)?.({ payload });
        }),
      }));
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      const cleanup = await bridge.installPhysicPaintBrushCatalogRequestListener();
      await bridge.requestPhysicPaintBrushCatalog();
      cleanup();

      expect(emits.filter((event) => event.startsWith('physic-paint:brush-'))).toEqual([
        bridge.PHYSIC_PAINT_BRUSH_CATALOG_REQUEST_EVENT,
        bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT,
      ]);
    });

    // The bounded wait is registered only after the request's dynamic import of
    // the event module settles, which under full-suite load can land AFTER any
    // fixed advance, leaving the 5 s timer unfired. Keep advancing until the
    // request settles; runAllTimersAsync also runs timers scheduled while it
    // runs, so the late-registered wait fires as soon as it appears.
    it('removes its one-shot listener when no receiver answers (bounded wait)', async () => {
      vi.resetModules();
      const unlisten = vi.fn();
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async () => unlisten),
        emitTo: vi.fn(async () => undefined),
      }));
      installBridgeWindow();
      markTauriRuntime();
      vi.useFakeTimers();

      const bridge = await import('./physicPaintBridge');
      const pending = bridge.requestPhysicPaintBrushCatalog();
      let settled = false;
      void pending.then(() => { settled = true; }, () => { settled = true; });
      while (!settled) await vi.runAllTimersAsync();
      await pending;

      expect(unlisten).toHaveBeenCalledTimes(1);
    }, 20_000);

    it('installing the catalog transport wires the store publisher (63-07 / TIP-17)', async () => {
      vi.resetModules();
      const emits: string[] = [];
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async () => () => {}),
        emitTo: vi.fn(async (_target: string, event: string) => {
          emits.push(event);
        }),
      }));
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');
      const cleanup = await bridge.installPhysicPaintBrushCatalogRequestListener();
      emits.length = 0;

      // A real machine-library mutation reaches the child through the one
      // installed publisher; the store itself never broadcasts.
      catalog.replaceLibraryEntries([{
        tip: catalog.libraryRowToTip(BRUSH_LIBRARY_ROW),
        digest: BRUSH_DIGEST,
        textureRotation: 0,
      }]);
      catalog.publishBrushCatalog();

      await vi.waitFor(() => {
        expect(emits).toContain(bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT);
      });
      cleanup();
    });
  });

  describe('texture mutation pair (quick 261116-inu / Task 6)', () => {
    it('pins the mutation request totality guard', () => {
      const deleteRequest = { operationId: 'op-del', mutation: { operation: 'delete', digest: BRUSH_DIGEST } };
      const rotationRequest = {
        operationId: 'op-rot',
        mutation: { operation: 'set-rotation', digest: BRUSH_DIGEST, textureRotation: -180 },
      };
      expect(isPhysicPaintBrushTextureMutationRequest(deleteRequest)).toBe(true);
      expect(isPhysicPaintBrushTextureMutationRequest(rotationRequest)).toBe(true);
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...rotationRequest,
        mutation: { ...rotationRequest.mutation, textureRotation: 180 },
      })).toBe(true);

      // The digest is exactly 64 lower-case hex — no path, no upper case.
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...deleteRequest,
        mutation: { operation: 'delete', digest: 'D'.repeat(64) },
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...deleteRequest,
        mutation: { operation: 'delete', digest: '../' },
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...deleteRequest,
        mutation: { operation: 'delete', digest: BRUSH_DIGEST.slice(1) },
      })).toBe(false);
      // The rotation is integer DEGREES: the AQTL byte unit (3700) is refused.
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...rotationRequest,
        mutation: { ...rotationRequest.mutation, textureRotation: 3700 },
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...rotationRequest,
        mutation: { ...rotationRequest.mutation, textureRotation: 1.5 },
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...rotationRequest,
        mutation: { operation: 'set-rotation', digest: BRUSH_DIGEST },
      })).toBe(false);
      // Exact member sets, a known operation and a bounded printable id.
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...deleteRequest,
        mutation: { operation: 'delete', digest: BRUSH_DIGEST, textureRotation: 0 },
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...rotationRequest,
        mutation: { ...rotationRequest.mutation, extra: 1 },
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({
        ...deleteRequest,
        mutation: { operation: 'purge', digest: BRUSH_DIGEST },
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({ ...deleteRequest, operationId: '' })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({ ...deleteRequest, operationId: 'a'.repeat(257) })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({ ...deleteRequest, operationId: 'bad\nid' })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest({ ...deleteRequest, projectDir: '/tmp' })).toBe(false);
      expect(() => isPhysicPaintBrushTextureMutationRequest(null)).not.toThrow();
      expect(isPhysicPaintBrushTextureMutationRequest(null)).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest('garbage')).toBe(false);
      expect(isPhysicPaintBrushTextureMutationRequest([])).toBe(false);
    });

    it('pins the result guard: ok carries no reason, a refusal carries a bounded one', () => {
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: true,
        digest: BRUSH_DIGEST,
      })).toBe(true);
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: false,
        digest: BRUSH_DIGEST,
        reason: 'mutation-failed',
      })).toBe(true);
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: false,
        digest: BRUSH_DIGEST,
        reason: 'invalid-request',
      })).toBe(true);
      // ok:true may not carry a failure reason, and ok:false requires one.
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: true,
        digest: BRUSH_DIGEST,
        reason: 'mutation-failed',
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: false,
        digest: BRUSH_DIGEST,
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: false,
        digest: BRUSH_DIGEST,
        reason: 'not-a-reason',
      })).toBe(false);
      // The digest is a bounded echo (a refusal may echo a refused digest).
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: false,
        digest: 'x'.repeat(129),
        reason: 'invalid-request',
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationResult({
        operationId: 'op-1',
        ok: true,
        digest: BRUSH_DIGEST,
        extra: true,
      })).toBe(false);
      expect(isPhysicPaintBrushTextureMutationResult(null)).toBe(false);
      expect(isPhysicPaintBrushTextureMutationResult('garbage')).toBe(false);
    });

    // Only the module re-import is real time here; the transport is mocked.
    it('performs a Studio delete in the main realm and publishes before the answer', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: Array<{ target: string; event: string; payload: unknown }> = [];
      const emitTo = vi.fn(async (target: string, event: string, payload: unknown) => {
        emits.push({ target, event, payload });
        await handlers.get(event)?.({ payload });
      });
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo,
      }));
      const ipcDelete = vi.fn(async () => ({ ok: true, data: null }));
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibraryDelete: ipcDelete };
      });
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');
      const cleanupMutation = await bridge.installPhysicPaintBrushTextureMutationListener();
      // The production main window installs BOTH; the catalog installer also
      // answers the child's post-mutation pull.
      const cleanupCatalog = await bridge.installPhysicPaintBrushCatalogRequestListener();
      try {
        catalog.replaceLibraryEntries([{
          tip: catalog.libraryRowToTip(BRUSH_LIBRARY_ROW),
          digest: BRUSH_DIGEST,
          textureRotation: 0,
        }]);
        expect(catalog.libraryRows.peek()).toHaveLength(1);

        const result = await bridge.requestPhysicPaintBrushTextureMutation({
          operation: 'delete',
          digest: BRUSH_DIGEST,
        });

        expect(result.ok).toBe(true);
        expect(result.digest).toBe(BRUSH_DIGEST);
        expect(result.operationId.startsWith('physics-paint-brush-texture-mutation-')).toBe(true);
        // The mutation ran in the MAIN realm through the registered command.
        expect(ipcDelete).toHaveBeenCalledWith(BRUSH_DIGEST);
        // And the child's catalog already reflects it before the request
        // resolves (the pull ran after the answer).
        expect(catalog.libraryRows.peek()).toHaveLength(0);
        expect(catalog.unavailableTipIds.peek().has(BRUSH_LIBRARY_ROW.id)).toBe(true);

        const brushEmits = emits.filter((entry) => entry.event.startsWith('physic-paint:brush-'));
        const request = brushEmits.find(
          (entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_REQUEST_EVENT,
        );
        expect(request?.target).toBe('main');
        expect((request!.payload as { operationId: string }).operationId).toBe(result.operationId);
        const catalogAt = brushEmits.findIndex(
          (entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT,
        );
        const resultAt = brushEmits.findIndex(
          (entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_RESULT_EVENT,
        );
        expect(catalogAt, 'the republished snapshot rides ahead of the answer').toBeGreaterThan(-1);
        expect(resultAt).toBeGreaterThan(catalogAt);
      } finally {
        cleanupMutation();
        cleanupCatalog();
      }
    }, 20_000);

    it('performs a Studio set-rotation in the main realm and publishes before the answer', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: Array<{ target: string; event: string; payload: unknown }> = [];
      const emitTo = vi.fn(async (target: string, event: string, payload: unknown) => {
        emits.push({ target, event, payload });
        await handlers.get(event)?.({ payload });
      });
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo,
      }));
      const ipcSetRotation = vi.fn(async () => ({ ok: true, data: null }));
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibrarySetRotation: ipcSetRotation };
      });
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');
      const cleanupMutation = await bridge.installPhysicPaintBrushTextureMutationListener();
      const cleanupCatalog = await bridge.installPhysicPaintBrushCatalogRequestListener();
      try {
        catalog.replaceLibraryEntries([{
          tip: catalog.libraryRowToTip(BRUSH_LIBRARY_ROW),
          digest: BRUSH_DIGEST,
          textureRotation: 0,
        }]);

        const result = await bridge.requestPhysicPaintBrushTextureMutation({
          operation: 'set-rotation',
          digest: BRUSH_DIGEST,
          textureRotation: -120,
        });

        expect(result.ok).toBe(true);
        expect(result.digest).toBe(BRUSH_DIGEST);
        // The wire carried integer DEGREES — never the AQTL hundredths body.
        expect(ipcSetRotation).toHaveBeenCalledWith(BRUSH_DIGEST, -120);
        // The child's catalog already reflects the committed row before the
        // request resolves (the post-answer pull ran).
        expect(catalog.libraryRows.peek()[0]?.textureRotation).toBe(-120);

        const brushEmits = emits.filter((entry) => entry.event.startsWith('physic-paint:brush-'));
        const catalogAt = brushEmits.findIndex(
          (entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT,
        );
        const resultAt = brushEmits.findIndex(
          (entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_RESULT_EVENT,
        );
        expect(catalogAt, 'the republished snapshot rides ahead of the answer').toBeGreaterThan(-1);
        expect(resultAt).toBeGreaterThan(catalogAt);
      } finally {
        cleanupMutation();
        cleanupCatalog();
      }
    }, 20_000);

    it('refuses a hundredths rotation (3700) as invalid-request and mutates nothing', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: Array<{ target: string; event: string; payload: unknown }> = [];
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo: vi.fn(async (target: string, event: string, payload: unknown) => {
          emits.push({ target, event, payload });
          await handlers.get(event)?.({ payload });
        }),
      }));
      const ipcSetRotation = vi.fn(async () => ({ ok: true, data: null }));
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibrarySetRotation: ipcSetRotation };
      });
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');
      const cleanup = await bridge.installPhysicPaintBrushTextureMutationListener();
      try {
        catalog.replaceLibraryEntries([{
          tip: catalog.libraryRowToTip(BRUSH_LIBRARY_ROW),
          digest: BRUSH_DIGEST,
          textureRotation: 0,
        }]);
        const rowsBefore = catalog.libraryRows.peek();

        await handlers.get(bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_REQUEST_EVENT)!({
          payload: {
            operationId: 'op-hundredths',
            mutation: { operation: 'set-rotation', digest: BRUSH_DIGEST, textureRotation: 3700 },
          },
        });

        const result = emits.find(
          (entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_RESULT_EVENT,
        );
        expect(result, 'a correlated malformed request still gets an answer').toBeTruthy();
        expect(result!.payload).toMatchObject({
          operationId: 'op-hundredths',
          ok: false,
          digest: BRUSH_DIGEST,
          reason: 'invalid-request',
        });
        expect(ipcSetRotation, 'nothing reaches the native command').not.toHaveBeenCalled();
        expect(catalog.libraryRows.peek()).toBe(rowsBefore);
        expect(
          emits.some((entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT),
          'a refusal publishes nothing',
        ).toBe(false);
      } finally {
        cleanup();
      }
    });

    it('answers an invalid-request refusal and mutates nothing', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emits: Array<{ target: string; event: string; payload: unknown }> = [];
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo: vi.fn(async (target: string, event: string, payload: unknown) => {
          emits.push({ target, event, payload });
          await handlers.get(event)?.({ payload });
        }),
      }));
      const ipcDelete = vi.fn(async () => ({ ok: true, data: null }));
      vi.doMock('./ipc', async (importOriginal) => {
        const actual = await importOriginal<Record<string, unknown>>();
        return { ...actual, ipcBrushLibraryDelete: ipcDelete };
      });
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      const catalog = await import('../stores/aquarelleBrushCatalog');
      const cleanup = await bridge.installPhysicPaintBrushTextureMutationListener();
      try {
        catalog.replaceLibraryEntries([{
          tip: catalog.libraryRowToTip(BRUSH_LIBRARY_ROW),
          digest: BRUSH_DIGEST,
          textureRotation: 0,
        }]);
        const rowsBefore = catalog.libraryRows.peek();

        await handlers.get(bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_REQUEST_EVENT)!({
          payload: {
            operationId: 'op-bad',
            mutation: { operation: 'delete', digest: '../../outside' },
          },
        });

        const result = emits.find(
          (entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_RESULT_EVENT,
        );
        expect(result, 'a correlated malformed request still gets an answer').toBeTruthy();
        expect(result!.payload).toMatchObject({
          operationId: 'op-bad',
          ok: false,
          digest: '../../outside',
          reason: 'invalid-request',
        });
        expect(ipcDelete, 'nothing reaches the native command').not.toHaveBeenCalled();
        expect(catalog.libraryRows.peek()).toBe(rowsBefore);
        expect(
          emits.some((entry) => entry.event === bridge.PHYSIC_PAINT_BRUSH_CATALOG_EVENT),
          'a refusal publishes nothing',
        ).toBe(false);
      } finally {
        cleanup();
      }
    });

    it('drops a result carrying a foreign operationId and accepts the correlated one', async () => {
      vi.resetModules();
      const handlers = new Map<string, (event: { payload: unknown }) => unknown>();
      const emitted: unknown[] = [];
      vi.doMock('@tauri-apps/api/event', () => ({
        listen: vi.fn(async (event: string, cb: (event: { payload: unknown }) => unknown) => {
          handlers.set(event, cb);
          return () => { handlers.delete(event); };
        }),
        emitTo: vi.fn(async (_target: string, event: string, payload: unknown) => {
          if (event === 'physic-paint:brush-texture-mutation-request') emitted.push(payload);
        }),
      }));
      installBridgeWindow();
      markTauriRuntime();

      const bridge = await import('./physicPaintBridge');
      let resolved = false;
      const pending = bridge.requestPhysicPaintBrushTextureMutation({
        operation: 'delete',
        digest: BRUSH_DIGEST,
      });
      void pending.then(() => { resolved = true; });

      await vi.waitFor(() => {
        expect(
          handlers.get(bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_RESULT_EVENT),
          'the request is listening for its answer',
        ).toBeTruthy();
      });
      const answer = handlers.get(bridge.PHYSIC_PAINT_BRUSH_TEXTURE_MUTATION_RESULT_EVENT)!;
      // A forged/torn answer carrying another operationId is ignored.
      answer({ payload: { operationId: 'somebody-else', ok: true, digest: BRUSH_DIGEST } });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(resolved, 'the foreign operationId never resolves the request').toBe(false);

      // The correlated answer IS accepted. A refusal keeps the post-ok
      // catalog pull out of this transport test.
      const request = emitted[0] as { operationId: string };
      answer({
        payload: {
          operationId: request.operationId,
          ok: false,
          digest: BRUSH_DIGEST,
          reason: 'mutation-failed',
        },
      });
      const result = await pending;
      expect(result.ok).toBe(false);
      expect(result.reason).toBe('mutation-failed');
      expect(result.operationId).toBe(request.operationId);
    }, 20_000);
  });

  it('wires the receiver hook and both main-realm installs in their production mount points', () => {
    const launch = readFileSync(fileURLToPath(new URL('../components/physic-paint/hooks/usePhysicsPaintLaunchIntegration.ts', import.meta.url)), 'utf8');
    const hook = readFileSync(fileURLToPath(new URL('../components/physic-paint/bridge/usePhysicsPaintParentBridge.ts', import.meta.url)), 'utf8');
    const main = readFileSync(fileURLToPath(new URL('../main.tsx', import.meta.url)), 'utf8');
    expect(launch).toContain('usePhysicsPaintBrushCatalogBridge()');
    expect(hook).toContain('void requestPhysicPaintBrushCatalog();');
    expect(hook).toContain('applyBrushCatalogPayload(value)');
    expect(main).toContain('installPhysicPaintBrushImportListener()');
    expect(main).toContain('installPhysicPaintBrushCatalogRequestListener()');
    expect(main).toContain('installPhysicPaintBrushTextureMutationListener()');
    // quick 261116-inu: the machine library is scanned and decoded ONCE,
    // before the first render, so any project open can replay a stroke.
    const loadAt = main.indexOf('await loadBrushLibrary();');
    const renderAt = main.indexOf('render(<App />, root);');
    expect(loadAt > 0).toBe(true);
    expect(loadAt).toBeLessThan(renderAt);
  });
});

// ---------------------------------------------------------------------------
// quick 261202-m70 — the saved brush-response wire (store + Rust home catalog).
// The Studio child sends save/rename/delete requests; the main realm owns Rust
// IO and answers with the whole catalog. The guards are total and fail-closed.
// ---------------------------------------------------------------------------

function savedBrushResponseRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'resp-aaaaaaaa-1111',
    tool: 'brush',
    name: 'Gouache Round copy',
    sizePx: 120,
    params: { granulation: 44, load: 60 },
    textureId: null,
    basePresetId: 'bristle-round',
    ...overrides,
  };
}

function savedBrushResponseDraft(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const { id: _id, ...rest } = savedBrushResponseRow();
  return { ...rest, ...overrides };
}

describe('quick 261202-m70 saved brush-response wire', () => {
  it('accepts one well-formed saved response and refuses every out-of-band field', () => {
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow())).toBe(true);
    expect(
      isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ textureId: 'wc/default-wootha-017' })),
    ).toBe(true);

    // The integer px band (design law 11): 1..512, never 0/513/1.5/'60'/absent.
    for (const bad of [0, 513, 1.5, '60', null]) {
      expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ sizePx: bad }))).toBe(false);
    }
    const noSize = savedBrushResponseRow();
    delete noSize.sizePx;
    expect(isPhysicPaintSavedBrushResponse(noSize)).toBe(false);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ sizePx: 1 }))).toBe(true);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ sizePx: 512 }))).toBe(true);

    // The id pattern and the tool whitelist.
    for (const bad of ['', 'resp-aaaaaaa', 'resp-AAAAAAAA', '../escape-0001', 'wc/custom-12345678']) {
      expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ id: bad }))).toBe(false);
    }
    for (const bad of ['lift', 'eraser', 'Brush']) {
      expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ tool: bad }))).toBe(false);
    }

    // Names: trimmed non-empty, at most 80 CODE POINTS (Rust's chars unit), no
    // control characters.
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ name: '   ' }))).toBe(false);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ name: 'x'.repeat(81) }))).toBe(false);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ name: 'x'.repeat(80) }))).toBe(true);
    expect(
      isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ name: 'a' + String.fromCharCode(0) + 'b' })),
    ).toBe(false);

    // WR-02: Rust's own auto-suffix on a 40-emoji name mints 42 code points
    // (82 UTF-16 units) — the renderer must accept the row Rust wrote.
    const emojiSuffixed = `${'😀'.repeat(40)} 2`;
    expect(emojiSuffixed.length).toBe(82);
    expect([...emojiSuffixed].length).toBe(42);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ name: emojiSuffixed }))).toBe(true);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ name: '😀'.repeat(80) }))).toBe(true);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ name: '😀'.repeat(81) }))).toBe(false);

    // Params: a finite-number map of at most 40 keys.
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ params: { load: Number.NaN } }))).toBe(false);
    expect(
      isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ params: { load: Number.POSITIVE_INFINITY } })),
    ).toBe(false);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ params: { load: '60' } }))).toBe(false);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ params: [] }))).toBe(false);
    const tooMany = Object.fromEntries(Array.from({ length: 41 }, (_, index) => [`p${index}`, index]));
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ params: tooMany }))).toBe(false);

    // Textures: null or a bundled `wc/default-` id within 128 chars.
    expect(
      isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ textureId: 'wc/custom-0123456789abcdef' })),
    ).toBe(false);
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ textureId: 'not-a-texture' }))).toBe(false);
    expect(
      isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ textureId: `wc/default-${'x'.repeat(128)}` })),
    ).toBe(false);

    // The factory preview id is optional on a legacy row, but a named one must
    // be a plain preset id.
    const legacyRow = savedBrushResponseRow();
    delete legacyRow.basePresetId;
    expect(
      isPhysicPaintSavedBrushResponse(legacyRow),
      'a legacy row without a base preset stays readable',
    ).toBe(true);
    for (const bad of ['', '../escape', 'Bristle-Round', 'x'.repeat(65)]) {
      expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ basePresetId: bad }))).toBe(false);
    }

    // Unknown members are refused whole.
    expect(isPhysicPaintSavedBrushResponse(savedBrushResponseRow({ extra: true }))).toBe(false);
  });

  it('guards the cross-realm payload: revision, 500-entry cap and unique ids', () => {
    expect(isPhysicPaintBrushResponsesPayload({ revision: 0, entries: [] })).toBe(true);
    expect(
      isPhysicPaintBrushResponsesPayload({ revision: 3, entries: [savedBrushResponseRow()] }),
    ).toBe(true);
    for (const bad of [-1, 1.5, '2', null]) {
      expect(isPhysicPaintBrushResponsesPayload({ revision: bad, entries: [] })).toBe(false);
    }
    expect(isPhysicPaintBrushResponsesPayload({ entries: [] })).toBe(false);
    expect(
      isPhysicPaintBrushResponsesPayload({
        revision: 0,
        entries: [savedBrushResponseRow(), savedBrushResponseRow()],
      }),
    ).toBe(false);
    const many = Array.from({ length: 501 }, (_, index) =>
      savedBrushResponseRow({ id: `resp-row-${String(index).padStart(4, '0')}` }),
    );
    expect(isPhysicPaintBrushResponsesPayload({ revision: 0, entries: many })).toBe(false);
    expect(isPhysicPaintBrushResponsesPayload({ revision: 0, entries: many.slice(0, 500) })).toBe(true);
    expect(isPhysicPaintBrushResponsesPayload({ revision: 0, entries: 'nope' })).toBe(false);
    expect(isPhysicPaintBrushResponsesPayload(null)).toBe(false);
  });

  it('guards save/rename/delete mutations fail-closed', () => {
    expect(
      isPhysicPaintBrushResponseMutation({ operation: 'save', entry: savedBrushResponseDraft() }),
    ).toBe(true);
    expect(
      isPhysicPaintBrushResponseMutation({ operation: 'save', entry: savedBrushResponseRow() }),
      'the save draft never carries an id — Rust mints it',
    ).toBe(false);
    const draftWithoutBase = savedBrushResponseDraft();
    delete draftWithoutBase.basePresetId;
    expect(
      isPhysicPaintBrushResponseMutation({ operation: 'save', entry: draftWithoutBase }),
      'a new save must name its factory preview',
    ).toBe(false);
    expect(
      isPhysicPaintBrushResponseMutation({
        operation: 'save',
        entry: savedBrushResponseDraft({ sizePx: 0 }),
      }),
    ).toBe(false);
    expect(
      isPhysicPaintBrushResponseMutation({
        operation: 'rename',
        id: 'resp-aaaaaaaa-1111',
        name: 'Renamed',
      }),
    ).toBe(true);
    expect(
      isPhysicPaintBrushResponseMutation({
        operation: 'rename',
        id: 'resp-aaaaaaaa-1111',
        name: '   ',
      }),
    ).toBe(false);
    expect(
      isPhysicPaintBrushResponseMutation({ operation: 'rename', id: 'nope', name: 'Renamed' }),
    ).toBe(false);
    expect(isPhysicPaintBrushResponseMutation({ operation: 'delete', id: 'resp-aaaaaaaa-1111' })).toBe(
      true,
    );
    expect(isPhysicPaintBrushResponseMutation({ operation: 'delete', id: 'nope' })).toBe(false);
    expect(isPhysicPaintBrushResponseMutation({ operation: 'scan' })).toBe(false);
    expect(isPhysicPaintBrushResponseMutation(null)).toBe(false);
  });

  it('guards the request and result envelopes', () => {
    expect(isPhysicPaintBrushResponsesRequest({ operationId: 'op-1' })).toBe(true);
    expect(isPhysicPaintBrushResponsesRequest({ operationId: '' })).toBe(false);
    expect(isPhysicPaintBrushResponsesRequest({ operationId: 'op-1', extra: true })).toBe(false);

    expect(
      isPhysicPaintBrushResponseMutationRequest({
        operationId: 'op-1',
        mutation: { operation: 'delete', id: 'resp-aaaaaaaa-1111' },
      }),
    ).toBe(true);
    expect(
      isPhysicPaintBrushResponseMutationRequest({
        operationId: 'op-1',
        mutation: { operation: 'delete', id: '../escape' },
      }),
    ).toBe(false);

    expect(isPhysicPaintBrushResponseMutationResult({ operationId: 'op-1', ok: true })).toBe(true);
    expect(
      isPhysicPaintBrushResponseMutationResult({
        operationId: 'op-1',
        ok: false,
        reason: 'name-taken',
      }),
    ).toBe(true);
    expect(
      isPhysicPaintBrushResponseMutationResult({
        operationId: 'op-1',
        ok: false,
        reason: 'mutation-failed',
      }),
    ).toBe(true);
    expect(
      isPhysicPaintBrushResponseMutationResult({
        operationId: 'op-1',
        ok: false,
        reason: 'whatever',
      }),
    ).toBe(false);
    expect(
      isPhysicPaintBrushResponseMutationResult({
        operationId: 'op-1',
        ok: true,
        reason: 'timed-out',
      }),
    ).toBe(false);
    expect(isPhysicPaintBrushResponseMutationResult({ operationId: 'op-1', ok: false })).toBe(false);
    expect(isPhysicPaintBrushResponseMutationResult({ ok: true })).toBe(false);
  });

  it('declares the four saved-response events and the bridge functions in source', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./physicPaintBridge.ts', import.meta.url)),
      'utf8',
    );
    expect(source).toContain("physic-paint:brush-responses'");
    expect(source).toContain('physic-paint:brush-responses-request');
    expect(source).toContain('physic-paint:brush-response-mutation-request');
    expect(source).toContain('physic-paint:brush-response-mutation-result');
    expect(source).toContain('publishPhysicPaintBrushResponses');
    expect(source).toContain('requestPhysicPaintBrushResponses');
    expect(source).toContain('requestPhysicPaintBrushResponseMutation');
    expect(source).toContain('installPhysicPaintBrushResponsesRequestListener');
    expect(source).toContain('installPhysicPaintBrushResponseMutationListener');
    expect(source).toContain('buildBrushResponsesPayload');
    expect(source).toContain('replaceSavedBrushResponses(result.data)');
  });
});

// ---------------------------------------------------------------------------
// 65-05 (D-01, D-03, D-10, D-14, D-15, T-65-21/22/23): the decal result crosses
// the bridge decal branch and the importDecals port into imageStore decal sets
// and library refs by absolute path.
// ---------------------------------------------------------------------------

describe('65-05 decal bridge branch, importDecals port and imageStore decal refs', () => {
  const decalSet: MceDecalSet = {
    id: 'xflqebws',
    name: 'Bunker Concrete Damage',
    folder_path: '/tmp/decal-pack',
    maps: {
      diffuse: { path: '/tmp/decal-pack/xflqebws_4K_Diffuse.webp', color_space: 'sRGB' },
      specular: { path: '/tmp/decal-pack/xflqebws_4K_Specular.webp', color_space: 'sRGB' },
      gloss: { path: '/tmp/decal-pack/xflqebws_4K_Gloss.webp', color_space: 'Linear' },
      ao: { path: '/tmp/decal-pack/xflqebws_4K_AO.webp', color_space: 'sRGB' },
      normal: { path: '/tmp/decal-pack/xflqebws_4K_Normal.webp', color_space: 'Linear' },
      height: { path: '/tmp/decal-pack/xflqebws_4K_Height.webp', color_space: 'Linear' },
    },
    thumbnail_path: '/tmp/decal-pack/xflqebws_4K_Diffuse_thumb.webp',
    width: 4096,
    height: 4096,
  };
  const decalRef: MceLibraryImageRef = {
    id: 'xflqebws',
    original_filename: 'xflqebws_4K_Diffuse.webp',
    source_path: '/tmp/decal-pack/xflqebws_4K_Diffuse.webp',
    thumbnail_path: '/tmp/decal-pack/xflqebws_4K_Diffuse_thumb.webp',
    width: 4096,
    height: 4096,
    format: 'webp',
  };

  const folderForPath = (filePath: string): string => {
    const folder = filePath.replace(/\\/g, '/').split('/').slice(0, -1).join('/') || '/';
    return folder.endsWith('/original_quixel_files') ? folder.slice(0, -'/original_quixel_files'.length) || '/' : folder;
  };

  beforeEach(() => {
    imageStore.reset();
    convertDecalPackMock.mockReset();
    cancelDecalConversionMock.mockReset();
    cancelDecalConversionMock.mockResolvedValue({ ok: true, data: null });
    cancelDecalConversionInBatchMock.mockReset();
    cancelDecalConversionInBatchMock.mockResolvedValue({ ok: true, data: null });
    finishDecalConversionBatchMock.mockReset();
    finishDecalConversionBatchMock.mockResolvedValue({ ok: true, data: null });
    resolveDecalPackFolderMock.mockReset();
    resolveDecalPackFolderMock.mockImplementation(async (filePath: string) => ({ ok: true, data: folderForPath(filePath) }));
  });

  afterEach(() => {
    imageStore.reset();
    _setImageMarkDirtyCallback(() => {});
  });

  it('LIBRARY: the image branch returns decalRefs from getDecalRefs and defaults to [] when the port is absent', () => {
    const withRefs = applyPhysicPaintImageLibraryRequest(
      { operationId: 'op-decal-lib-1' },
      { getImages: () => [], getProjectDir: () => '/project', getDecalRefs: () => [decalRef] },
    );
    expect(withRefs.ok).toBe(true);
    expect(Array.isArray(withRefs.decalRefs)).toBe(true);
    expect(withRefs.decalRefs).toEqual([decalRef]);
    const withoutPort = applyPhysicPaintImageLibraryRequest(
      { operationId: 'op-decal-lib-2' },
      { getImages: () => [], getProjectDir: () => '/project' },
    );
    expect(withoutPort.decalRefs).toEqual([]);
  });

  it('LIBRARY: decalSets come from getDecalSets and default to [] when the port is absent (Phase 67)', () => {
    const withSets = applyPhysicPaintImageLibraryRequest(
      { operationId: 'op-decal-sets-1' },
      { getImages: () => [], getProjectDir: () => '/project', getDecalSets: () => [decalSet] },
    );
    expect(withSets.ok).toBe(true);
    expect(withSets.decalSets).toEqual([decalSet]);
    const withoutPort = applyPhysicPaintImageLibraryRequest(
      { operationId: 'op-decal-sets-2' },
      { getImages: () => [], getProjectDir: () => '/project' },
    );
    expect(withoutPort.decalSets).toEqual([]);
  });

  it('REMOVE: the image and decal branches call their ports and answer ok; absent ports stay a no-op', async () => {
    const removeImage = vi.fn();
    const removeDecalSet = vi.fn();
    const state = { getProjectDir: () => '/project', removeImage, removeDecalSet };
    expect(await applyPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-rm-1', kind: 'image', id: 'asset-1' }, state)).toEqual({ operationId: 'op-rm-1', ok: true });
    expect(await applyPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-rm-2', kind: 'decal', id: 'xflqebws' }, state)).toEqual({ operationId: 'op-rm-2', ok: true });
    expect(removeImage).toHaveBeenCalledWith('asset-1');
    expect(removeDecalSet).toHaveBeenCalledWith('xflqebws');
    expect(await applyPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-rm-3', kind: 'image', id: 'asset-2' }, { getProjectDir: () => '/project' })).toEqual({ operationId: 'op-rm-3', ok: true });
  });

  it('REMOVE: a failing port outcome surfaces its error and never reports ok', async () => {
    const state = {
      getProjectDir: () => '/project',
      removeDecalSet: vi.fn(async () => ({ ok: false as const, error: 'decal pack: cannot restore x: y already exists' })),
    };
    const failed = await applyPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-rm-6', kind: 'decal', id: 'xflqebws' }, state);
    expect(failed).toEqual({ operationId: 'op-rm-6', ok: false, error: 'decal pack: cannot restore x: y already exists' });
    const asyncImage = await applyPhysicPaintImageLibraryRemoveRequest(
      { operationId: 'op-rm-7', kind: 'image', id: 'asset-3' },
      { getProjectDir: () => '/project', removeImage: async () => ({ ok: true }) },
    );
    expect(asyncImage).toEqual({ operationId: 'op-rm-7', ok: true });
  });

  it('REMOVE: an invalid request and a missing project directory fail closed with named errors', async () => {
    const invalid = await applyPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-rm-4', kind: 'audio', id: 'a-1' }, { getProjectDir: () => '/project' });
    expect(invalid.ok).toBe(false);
    expect(invalid.error).toBe('Invalid image library remove request');
    const noDir = await applyPhysicPaintImageLibraryRemoveRequest({ operationId: 'op-rm-5', kind: 'image', id: 'asset-1' }, { getProjectDir: () => '' });
    expect(noDir.ok).toBe(false);
    expect(noDir.error).toBe('No project directory is open.');
  });

  it('REMOVE decal (67-UAT): undoes the conversion on disk first and only then drops the set from the store', async () => {
    imageStore.addDecalSet(decalSet);
    const removeFiles = vi.fn(async () => ({ ok: true as const, data: undefined }));
    const outcome = await removeDecalSetFromStore(decalSet.id, removeFiles);
    expect(outcome).toEqual({ ok: true });
    expect(removeFiles).toHaveBeenCalledWith(decalSet.folder_path, [
      decalSet.maps.diffuse.path,
      decalSet.maps.specular.path,
      decalSet.maps.gloss.path,
      decalSet.maps.ao.path,
      decalSet.maps.normal.path,
      decalSet.maps.height.path,
      decalSet.thumbnail_path,
    ]);
    expect(imageStore.decalSets.value).toEqual([]);
    expect(imageStore.libraryDecalRefs.value).toEqual([]);
  });

  it('REMOVE decal (67-UAT): a disk failure keeps the record so the removal can be retried', async () => {
    imageStore.addDecalSet(decalSet);
    const removeFiles = vi.fn(async () => ({ ok: false as const, error: 'decal pack: failed to remove x.webp: denied' }));
    const outcome = await removeDecalSetFromStore(decalSet.id, removeFiles);
    expect(outcome).toEqual({ ok: false, error: 'decal pack: failed to remove x.webp: denied' });
    expect(imageStore.decalSets.value.map((set) => set.id)).toEqual([decalSet.id]);
    expect(imageStore.libraryDecalRefs.value.map((ref) => ref.id)).toEqual([decalSet.id]);
  });

  it('REMOVE decal (67-UAT): an id already gone is a no-op that never touches disk', async () => {
    const removeFiles = vi.fn();
    const outcome = await removeDecalSetFromStore('missing-decal', removeFiles);
    expect(outcome).toEqual({ ok: true });
    expect(removeFiles).not.toHaveBeenCalled();
  });

  it('REMOVE image (67-UAT): deletes the project copies then drops the record; a disk failure keeps it', async () => {
    const image = {
      id: 'img-1',
      original_path: 'photo.jpg',
      project_path: '/project/images/photo_abcd1234.jpg',
      thumbnail_path: '/project/images/.thumbs/img-1_thumb.jpg',
      width: 100,
      height: 80,
      format: 'jpg',
    };
    imageStore.images.value = [image];
    const failing = vi.fn(async () => ({ ok: false as const, error: 'Failed to delete x: denied' }));
    const failed = await removeImageFromStore(image.id, '/project', failing);
    expect(failed).toEqual({ ok: false, error: 'Failed to delete x: denied' });
    expect(failing).toHaveBeenCalledWith('/project', [image.project_path, image.thumbnail_path]);
    expect(imageStore.images.value.map((entry) => entry.id)).toEqual(['img-1']);

    const removeFiles = vi.fn(async () => ({ ok: true as const, data: undefined }));
    const outcome = await removeImageFromStore(image.id, '/project', removeFiles);
    expect(outcome).toEqual({ ok: true });
    expect(removeFiles).toHaveBeenCalledWith('/project', [image.project_path, image.thumbnail_path]);
    expect(imageStore.images.value).toEqual([]);

    const missing = await removeImageFromStore('missing-image', '/project', removeFiles);
    expect(missing).toEqual({ ok: true });
    expect(removeFiles).toHaveBeenCalledTimes(1);
  });

  it('REMOVE (67-UAT): decalSetOutputPaths lists the six maps and the thumbnail in bridge order', () => {
    expect(decalSetOutputPaths(decalSet)).toEqual([
      '/tmp/decal-pack/xflqebws_4K_Diffuse.webp',
      '/tmp/decal-pack/xflqebws_4K_Specular.webp',
      '/tmp/decal-pack/xflqebws_4K_Gloss.webp',
      '/tmp/decal-pack/xflqebws_4K_AO.webp',
      '/tmp/decal-pack/xflqebws_4K_Normal.webp',
      '/tmp/decal-pack/xflqebws_4K_Height.webp',
      '/tmp/decal-pack/xflqebws_4K_Diffuse_thumb.webp',
    ]);
  });

  it('IMPORT DECAL HANDLER: missing port, throw and null each answer ok false with a named error', async () => {
    const importImages = vi.fn(async () => [] as readonly string[]);
    const missingPort = await applyPhysicPaintImageImportRequest(
      { operationId: 'op-decal-1', paths: ['/tmp/decal-pack/xflqebws.json'], kind: 'decal' },
      { getImages: () => [], getProjectDir: () => '/project', importImages },
    );
    expect(missingPort.ok).toBe(false);
    expect(missingPort.error).toBe('Decal import is unavailable');
    expect(importImages).not.toHaveBeenCalled();

    const thrown = await applyPhysicPaintImageImportRequest(
      { operationId: 'op-decal-2', paths: ['/tmp/decal-pack/xflqebws.json'], kind: 'decal' },
      { getImages: () => [], getProjectDir: () => '/project', importImages, importDecals: async () => { throw new Error('boom'); } },
    );
    expect(thrown.ok).toBe(false);
    expect(thrown.error).toBe('Decal import failed: Error: boom');

    const nullResult = await applyPhysicPaintImageImportRequest(
      { operationId: 'op-decal-3', paths: ['/tmp/decal-pack/xflqebws.json'], kind: 'decal' },
      { getImages: () => [], getProjectDir: () => '/project', importImages, importDecals: async () => null },
    );
    expect(nullResult.ok).toBe(false);
    expect(nullResult.error).toBe('Decal import failed');
  });

  it('IMPORT DECAL HANDLER: success returns decalRefs and preserves per-file errors verbatim even when decalRefs is empty', async () => {
    const paths = ['/tmp/decal-pack/xflqebws.json'];
    const importDecals = vi.fn(async () => ({ refs: [decalRef], errors: [] as readonly string[] }));
    const state = {
      getImages: () => [],
      getProjectDir: () => '/project',
      importImages: vi.fn(async () => [] as readonly string[]),
      importDecals,
    };
    const ok = await applyPhysicPaintImageImportRequest({ operationId: 'op-decal-4', paths, kind: 'decal' }, state);
    expect(ok.ok).toBe(true);
    expect(ok.images).toEqual([]);
    expect(ok.errors).toEqual([]);
    expect(Array.isArray(ok.decalRefs)).toBe(true);
    expect(ok.decalRefs).toEqual([decalRef]);
    expect(importDecals).toHaveBeenCalledWith(paths, undefined);

    const failedErrors = ['/tmp/decal-pack/bad.json: decal pack: missing map basecolor'];
    const emptyRefs = await applyPhysicPaintImageImportRequest(
      { operationId: 'op-decal-5', paths: ['/tmp/decal-pack/bad.json'], kind: 'decal' },
      { ...state, importDecals: async () => ({ refs: [], errors: failedErrors }) },
    );
    expect(emptyRefs.ok).toBe(true);
    expect(emptyRefs.decalRefs).toEqual([]);
    expect(emptyRefs.errors).toEqual(failedErrors);
  });

  it('IMPORT DECAL HANDLER: forwards a valid batchId to importDecals', async () => {
    const paths = ['/tmp/decal-pack/xflqebws.json'];
    const importDecals = vi.fn(async () => ({ refs: [decalRef], errors: [] as readonly string[] }));
    const batched = await applyPhysicPaintImageImportRequest(
      { operationId: 'op-decal-6', paths, kind: 'decal', batchId: 7 },
      {
        getImages: () => [],
        getProjectDir: () => '/project',
        importImages: vi.fn(async () => [] as readonly string[]),
        importDecals,
      },
    );
    expect(batched.ok).toBe(true);
    expect(batched.decalRefs).toEqual([decalRef]);
    expect(importDecals).toHaveBeenCalledWith(paths, 7);
  });

  it('IMPORT DECALS PORT: rejects non-json paths, resolves original_quixel_files folders, matches the existing set through decalFolderMatchKey and adds each converted set', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    expect(typeof ports.importDecals).toBe('function');

    const rejected = await ports.importDecals!(['/tmp/decal-pack/readme.txt']);
    expect(rejected).not.toBeNull();
    expect(rejected!.errors).toEqual(['/tmp/decal-pack/readme.txt: not a .json decal pack']);
    expect(convertDecalPackMock).not.toHaveBeenCalled();
    expect(resolveDecalPackFolderMock).not.toHaveBeenCalled();

    convertDecalPackMock.mockResolvedValueOnce({ ok: true, data: { converted: true, decal_set: decalSet } });
    const converted = await ports.importDecals!(['/tmp/decal-pack/xflqebws.json']);
    expect(converted!.errors).toEqual([]);
    expect(converted!.refs).toEqual([decalRef]);
    expect(resolveDecalPackFolderMock).toHaveBeenLastCalledWith('/tmp/decal-pack/xflqebws.json');
    expect(convertDecalPackMock).toHaveBeenLastCalledWith('/tmp/decal-pack/xflqebws.json', null, null);
    expect(imageStore.decalSets.value.map((set) => set.id)).toEqual([decalSet.id]);

    convertDecalPackMock.mockResolvedValueOnce({ ok: true, data: { converted: false, decal_set: decalSet } });
    const repick = await ports.importDecals!(['/tmp/decal-pack/original_quixel_files/xflqebws.json']);
    expect(resolveDecalPackFolderMock).toHaveBeenLastCalledWith('/tmp/decal-pack/original_quixel_files/xflqebws.json');
    expect(convertDecalPackMock).toHaveBeenLastCalledWith(
      '/tmp/decal-pack/original_quixel_files/xflqebws.json',
      decalSet,
      null,
    );
    expect(repick!.refs).toEqual([decalRef]);
    expect(imageStore.decalSets.value).toHaveLength(1);

    convertDecalPackMock.mockResolvedValueOnce({ ok: false, error: 'decal pack: missing map basecolor' });
    const failed = await ports.importDecals!(['/tmp/decal-pack/bad.json']);
    expect(failed!.refs).toEqual([]);
    expect(failed!.errors).toEqual(['/tmp/decal-pack/bad.json: decal pack: missing map basecolor']);

    convertDecalPackMock.mockRejectedValueOnce(new Error('ipc down'));
    const thrown = await ports.importDecals!(['/tmp/decal-pack/xflqebws.json']);
    expect(thrown).toBeNull();
    expect(finishDecalConversionBatchMock).not.toHaveBeenCalled();
  });

  it('IMPORT DECALS PORT: a failed folder resolution pushes the path-prefixed error and continues to the next path', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    const paths = ['/tmp/decal-pack/missing.json', '/tmp/decal-pack/good.json'];
    resolveDecalPackFolderMock
      .mockResolvedValueOnce({ ok: false, error: 'decal pack: JSON file not found' })
      .mockResolvedValueOnce({ ok: true, data: '/tmp/decal-pack' });
    convertDecalPackMock.mockResolvedValueOnce({ ok: true, data: { converted: true, decal_set: decalSet } });

    const result = await ports.importDecals!(paths);

    expect(result!.errors).toEqual(['/tmp/decal-pack/missing.json: decal pack: JSON file not found']);
    expect(result!.refs).toEqual([decalRef]);
    expect(resolveDecalPackFolderMock).toHaveBeenCalledTimes(2);
    expect(convertDecalPackMock).toHaveBeenCalledTimes(1);
    expect(convertDecalPackMock).toHaveBeenCalledWith('/tmp/decal-pack/good.json', null, null);
    expect(finishDecalConversionBatchMock).not.toHaveBeenCalled();
  });

  it('IMPORT DECALS PORT: matches the existing set through decalFolderMatchKey on a dot-segment stored folder_path and forwards the batch id', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    const dottedSet = { ...decalSet, folder_path: '/tmp/decal-pack/./sub/..' };
    imageStore.addDecalSet(dottedSet);
    resolveDecalPackFolderMock.mockResolvedValueOnce({ ok: true, data: '/tmp//decal-pack/' });
    convertDecalPackMock.mockResolvedValueOnce({ ok: true, data: { converted: false, decal_set: dottedSet } });

    const result = await ports.importDecals!(['/tmp/decal-pack/xflqebws.json'], 12);

    expect(result!.refs).toEqual([decalRef]);
    expect(convertDecalPackMock).toHaveBeenCalledWith('/tmp/decal-pack/xflqebws.json', dottedSet, 12);
    expect(finishDecalConversionBatchMock).not.toHaveBeenCalled();
  });

  it('decalFolderMatchKey normalizes separators and dot segments and folds case only when asked', () => {
    expect(decalFolderMatchKey('/tmp//decal-pack/./sub/../', false)).toBe('/tmp/decal-pack');
    expect(decalFolderMatchKey('C:\\Packs\\\\decal-pack\\', false)).toBe('C:/Packs/decal-pack');
    expect(decalFolderMatchKey('/', false)).toBe('/');
    expect(decalFolderMatchKey('/TMP//Decal-Pack/', true)).toBe('/tmp/decal-pack');
  });

  it('IMPORT DECALS PORT: a cancelled first outcome breaks the loop with no errors and never finishes the batch', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    const paths = ['/tmp/decal-pack/a.json', '/tmp/decal-pack/b.json'];
    convertDecalPackMock.mockResolvedValueOnce({ ok: false, error: 'decal conversion cancelled' });

    const result = await ports.importDecals!(paths);

    expect(result).toEqual({ refs: [], errors: [] });
    expect(convertDecalPackMock).toHaveBeenCalledTimes(1);
    expect(convertDecalPackMock).toHaveBeenCalledWith('/tmp/decal-pack/a.json', null, null);
    expect(resolveDecalPackFolderMock).toHaveBeenCalledTimes(1);
    expect(finishDecalConversionBatchMock).not.toHaveBeenCalled();
  });

  it('IMPORT DECALS PORT: a success then a cancelled outcome keeps the first ref and stops before the third path', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    const paths = ['/tmp/decal-pack/a.json', '/tmp/decal-pack/b.json', '/tmp/decal-pack/c.json'];
    convertDecalPackMock
      .mockResolvedValueOnce({ ok: true, data: { converted: true, decal_set: decalSet } })
      .mockResolvedValueOnce({ ok: false, error: 'decal conversion cancelled' });

    const result = await ports.importDecals!(paths);

    expect(result!.refs).toEqual([decalRef]);
    expect(result!.errors).toEqual([]);
    expect(convertDecalPackMock).toHaveBeenCalledTimes(2);
    expect(convertDecalPackMock.mock.calls.map(([filePath]) => filePath)).toEqual([
      '/tmp/decal-pack/a.json',
      '/tmp/decal-pack/b.json',
    ]);
    expect(convertDecalPackMock.mock.calls.map(([, , batchId]) => batchId)).toEqual([null, null]);
    expect(finishDecalConversionBatchMock).not.toHaveBeenCalled();
  });

  it('IMPORT DECALS PORT: a non-cancel failure pushes the path-prefixed error and converts the next path', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    const paths = ['/tmp/decal-pack/bad.json', '/tmp/decal-pack/good.json'];
    convertDecalPackMock
      .mockResolvedValueOnce({ ok: false, error: 'decal pack: missing map basecolor' })
      .mockResolvedValueOnce({ ok: true, data: { converted: true, decal_set: decalSet } });

    const result = await ports.importDecals!(paths);

    expect(result!.errors).toEqual(['/tmp/decal-pack/bad.json: decal pack: missing map basecolor']);
    expect(result!.refs).toEqual([decalRef]);
    expect(convertDecalPackMock).toHaveBeenCalledTimes(2);
    expect(finishDecalConversionBatchMock).not.toHaveBeenCalled();
  });

  it('IMPORT DECALS PORT: a thrown conversion returns null and never finishes the batch in the main realm', async () => {
    const ports = createPhysicPaintImageImportStatePorts();
    const paths = ['/tmp/decal-pack/a.json'];
    convertDecalPackMock.mockRejectedValueOnce(new Error('ipc down'));

    const result = await ports.importDecals!(paths);

    expect(result).toBeNull();
    expect(finishDecalConversionBatchMock).not.toHaveBeenCalled();
  });

  it('REQUEST IMPORT TIMEOUT: decal arms a 60 000 ms progress watchdog reset only by valid requested-path progress, and timeout cancels server work; image keeps 15 000 ms', async () => {
    const emitTo = vi.fn(async (..._args: unknown[]) => undefined);
    const handlers = new Map<string, (event: { payload: unknown }) => void>();
    const unlisteners: ReturnType<typeof vi.fn>[] = [];
    const listen = vi.fn(async (eventName: string, cb: (event: { payload: unknown }) => void) => {
      handlers.set(eventName, cb);
      const unlisten = vi.fn();
      unlisteners.push(unlisten);
      return unlisten;
    });
    vi.doMock('@tauri-apps/api/event', () => ({ emitTo, listen }));
    let nextTimerId = 1000;
    const setTimeoutSpy = vi.fn(
      (..._args: unknown[]) => (nextTimerId += 1) as unknown as ReturnType<typeof setTimeout>,
    );
    const clearTimeoutSpy = vi.fn();
    vi.stubGlobal('window', { setTimeout: setTimeoutSpy, clearTimeout: clearTimeoutSpy });
    try {
      const decalPaths = ['/tmp/decal-pack/xflqebws.json'];
      const decalPending = requestImageImport(decalPaths, 'decal', 5);
      await vi.waitFor(() => { expect(emitTo).toHaveBeenCalledTimes(1); });
      // A decal request listens twice — result + progress — and arms one 60 000 ms watchdog.
      expect(listen).toHaveBeenCalledTimes(2);
      expect(listen.mock.calls.map(([eventName]) => eventName)).toEqual([
        PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT,
        'decal-conversion-progress',
      ]);
      expect(setTimeoutSpy).toHaveBeenCalledTimes(1);
      expect(setTimeoutSpy.mock.calls[0][1]).toBe(60_000);
      const firstWatchdogId = 1001;
      expect(clearTimeoutSpy).not.toHaveBeenCalled();
      const decalPayload = emitTo.mock.calls[0][2] as { operationId: string; kind?: string; batchId?: number };
      expect(decalPayload.kind).toBe('decal');
      expect(decalPayload.batchId).toBe(5);
      const progressHandler = handlers.get('decal-conversion-progress')!;
      const resultHandler = handlers.get(PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT)!;

      // An invalid payload and a valid progress event for a foreign path leave the watchdog alone.
      progressHandler({ payload: { jsonPath: decalPaths[0], percent: 200 } });
      progressHandler({ payload: { jsonPath: '/tmp/decal-pack/other.json', percent: 50 } });
      expect(clearTimeoutSpy).not.toHaveBeenCalled();
      expect(setTimeoutSpy).toHaveBeenCalledTimes(1);

      // Valid progress for the requested path clears the current timer and re-arms it.
      progressHandler({ payload: { jsonPath: decalPaths[0], percent: 25 } });
      expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
      expect(clearTimeoutSpy).toHaveBeenCalledWith(firstWatchdogId);
      expect(setTimeoutSpy).toHaveBeenCalledTimes(2);
      expect(setTimeoutSpy.mock.calls[1][1]).toBe(60_000);
      const latestWatchdogId = 1002;

      // A matching result resolves ok true; finally clears the latest watchdog and both unlistens.
      resultHandler({
        payload: { operationId: decalPayload.operationId, ok: true, images: [], errors: [], decalRefs: [decalRef] },
      });
      const decalResult = await decalPending;
      expect(decalResult.ok).toBe(true);
      expect(decalResult.decalRefs).toEqual([decalRef]);
      expect(clearTimeoutSpy).toHaveBeenLastCalledWith(latestWatchdogId);
      expect(unlisteners).toHaveLength(2);
      expect(unlisteners[0]).toHaveBeenCalledTimes(1);
      expect(unlisteners[1]).toHaveBeenCalledTimes(1);
      expect(cancelDecalConversionInBatchMock).not.toHaveBeenCalled();
      expect(cancelDecalConversionMock).not.toHaveBeenCalled();

      // A batched decal request whose watchdog fires cancels every requested path in its batch.
      const batchPaths = ['/tmp/decal-pack/a.json', '/tmp/decal-pack/b.json'];
      const batchPending = requestImageImport(batchPaths, 'decal', 5);
      await vi.waitFor(() => { expect(emitTo).toHaveBeenCalledTimes(2); });
      const batchPayload = emitTo.mock.calls[1][2] as { operationId: string; batchId?: number };
      expect(batchPayload.batchId).toBe(5);
      const batchTimerCall = setTimeoutSpy.mock.calls[setTimeoutSpy.mock.calls.length - 1];
      expect(batchTimerCall[1]).toBe(60_000);
      (batchTimerCall[0] as () => void)();
      const batchResult = await batchPending;
      expect(batchResult).toMatchObject({
        operationId: batchPayload.operationId,
        ok: false,
        error: 'Decal conversion timed out',
      });
      expect(cancelDecalConversionInBatchMock.mock.calls).toEqual([
        ['/tmp/decal-pack/a.json', 5],
        ['/tmp/decal-pack/b.json', 5],
      ]);
      expect(cancelDecalConversionMock).not.toHaveBeenCalled();
      expect(clearTimeoutSpy).toHaveBeenLastCalledWith(1003);
      expect(unlisteners[2]).toHaveBeenCalledTimes(1);
      expect(unlisteners[3]).toHaveBeenCalledTimes(1);

      // A legacy decal request without a batch id omits batchId and cancels each path through the legacy seam.
      const legacyPending = requestImageImport(decalPaths, 'decal');
      await vi.waitFor(() => { expect(emitTo).toHaveBeenCalledTimes(3); });
      const legacyPayload = emitTo.mock.calls[2][2] as { operationId: string; kind?: string; batchId?: number };
      expect(Object.prototype.hasOwnProperty.call(legacyPayload, 'batchId')).toBe(false);
      const legacyTimerCall = setTimeoutSpy.mock.calls[setTimeoutSpy.mock.calls.length - 1];
      expect(legacyTimerCall[1]).toBe(60_000);
      (legacyTimerCall[0] as () => void)();
      const legacyResult = await legacyPending;
      expect(legacyResult).toMatchObject({
        operationId: legacyPayload.operationId,
        ok: false,
        error: 'Decal conversion timed out',
      });
      expect(cancelDecalConversionMock).toHaveBeenCalledTimes(1);
      expect(cancelDecalConversionMock).toHaveBeenCalledWith('/tmp/decal-pack/xflqebws.json');
      expect(cancelDecalConversionInBatchMock).toHaveBeenCalledTimes(2);
      expect(clearTimeoutSpy).toHaveBeenLastCalledWith(1004);
      expect(unlisteners[4]).toHaveBeenCalledTimes(1);
      expect(unlisteners[5]).toHaveBeenCalledTimes(1);

      // Image requests keep the fixed 15 000 ms timeout and register no progress listener.
      const listenCallsBeforeImage = listen.mock.calls.length;
      const imagePending = requestImageImport(['/tmp/shot.png']);
      await vi.waitFor(() => { expect(emitTo).toHaveBeenCalledTimes(4); });
      expect(listen.mock.calls.length - listenCallsBeforeImage).toBe(1);
      const imageTimerCall = setTimeoutSpy.mock.calls[setTimeoutSpy.mock.calls.length - 1];
      expect(imageTimerCall[1]).toBe(15_000);
      (imageTimerCall[0] as () => void)();
      const imageResult = await imagePending;
      expect(imageResult.ok).toBe(false);
      expect(imageResult.error).toBe('Image import request timed out');
      expect(cancelDecalConversionMock).toHaveBeenCalledTimes(1);
      expect(cancelDecalConversionInBatchMock).toHaveBeenCalledTimes(2);
      expect(unlisteners[6]).toHaveBeenCalledTimes(1);
    } finally {
      vi.doUnmock('@tauri-apps/api/event');
      vi.unstubAllGlobals();
    }
  });

  it('REQUEST IMPORT: requestImageImport forwards kind decal and batchId on a decal request, defaults to image without batchId', async () => {
    const emitTo = vi.fn(async (..._args: unknown[]) => undefined);
    const handlers = new Map<string, (event: { payload: unknown }) => void>();
    const listen = vi.fn(async (eventName: string, cb: (event: { payload: unknown }) => void) => {
      handlers.set(eventName, cb);
      return vi.fn();
    });
    vi.doMock('@tauri-apps/api/event', () => ({ emitTo, listen }));
    vi.stubGlobal('window', { setTimeout, clearTimeout });
    try {
      const pending = requestImageImport(['/tmp/decal-pack/xflqebws.json'], 'decal', 12);
      await vi.waitFor(() => { expect(emitTo).toHaveBeenCalledTimes(1); });
      expect(emitTo.mock.calls[0][0]).toBe('main');
      expect(emitTo.mock.calls[0][1]).toBe('physic-paint:image-import-request');
      const payload = emitTo.mock.calls[0][2] as { operationId: string; kind?: string; paths: string[]; batchId?: number };
      expect(payload.kind).toBe('decal');
      expect(payload.paths).toEqual(['/tmp/decal-pack/xflqebws.json']);
      expect(payload.batchId).toBe(12);
      handlers.get(PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT)?.({ payload: { operationId: payload.operationId, ok: true, images: [], errors: [], decalRefs: [decalRef] } });
      const result = await pending;
      expect(result.ok).toBe(true);
      expect(result.decalRefs).toEqual([decalRef]);

      const pendingImage = requestImageImport(['/tmp/shot.png']);
      await vi.waitFor(() => { expect(emitTo).toHaveBeenCalledTimes(2); });
      const imagePayload = emitTo.mock.calls[1][2] as { operationId: string; kind?: string };
      expect(imagePayload.kind).toBe('image');
      expect(Object.prototype.hasOwnProperty.call(imagePayload, 'batchId')).toBe(false);
      handlers.get(PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT)?.({ payload: { operationId: imagePayload.operationId, ok: true, images: [], errors: [] } });
      await pendingImage;
    } finally {
      vi.doUnmock('@tauri-apps/api/event');
      vi.unstubAllGlobals();
    }
  });

  it('REQUEST IMPORT DISPATCH: a rejected emitTo resolves a failed result, finishes the batch and logs a non-ok finish', async () => {
    const emitTo = vi.fn(async () => { throw new Error('emit rejected'); });
    const listen = vi.fn(async () => vi.fn());
    vi.doMock('@tauri-apps/api/event', () => ({ emitTo, listen }));
    vi.stubGlobal('window', { setTimeout, clearTimeout });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const first = await requestImageImport(['/tmp/decal-pack/xflqebws.json'], 'decal', 9);
      expect(first.ok).toBe(false);
      expect(first.error).toBe('Image import request failed: Error: emit rejected');
      expect(finishDecalConversionBatchMock).toHaveBeenCalledTimes(1);
      expect(finishDecalConversionBatchMock).toHaveBeenCalledWith(9);
      expect(consoleError).not.toHaveBeenCalled();
      expect(cancelDecalConversionInBatchMock).not.toHaveBeenCalled();

      finishDecalConversionBatchMock.mockResolvedValueOnce({ ok: false, error: 'registry poisoned' });
      const second = await requestImageImport(['/tmp/decal-pack/xflqebws.json'], 'decal', 9);
      expect(second.ok).toBe(false);
      expect(second.error).toBe('Image import request failed: Error: emit rejected');
      expect(finishDecalConversionBatchMock).toHaveBeenCalledTimes(2);
      expect(finishDecalConversionBatchMock).toHaveBeenLastCalledWith(9);
      expect(consoleError).toHaveBeenCalledWith('Failed to finish decal conversion batch', 'registry poisoned');
    } finally {
      consoleError.mockRestore();
      vi.doUnmock('@tauri-apps/api/event');
      vi.unstubAllGlobals();
    }
  });

  it('IMAGE IMPORT LISTENER: a rejected main-realm emitTo is caught, logged and the window CustomEvent fallback still dispatches', async () => {
    const emitTo = vi.fn(async () => { throw new Error('emit rejected'); });
    let capturedHandler: ((event: { payload: unknown }) => unknown) | undefined;
    const listen = vi.fn(async (eventName: string, cb: (event: { payload: unknown }) => unknown) => {
      if (eventName === PHYSIC_PAINT_IMAGE_IMPORT_REQUEST_EVENT) capturedHandler = cb;
      return undefined;
    });
    vi.doMock('@tauri-apps/api/event', () => ({ emitTo, listen }));
    const dispatchEvent = vi.fn();
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    vi.stubGlobal('window', {
      __TAURI__: {},
      location: { origin: 'http://localhost:1420' },
      addEventListener,
      removeEventListener,
      dispatchEvent,
    });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const cleanup = await installPhysicPaintImageImportListener();
      expect(listen).toHaveBeenCalledWith(PHYSIC_PAINT_IMAGE_IMPORT_REQUEST_EVENT, expect.any(Function));
      expect(capturedHandler).toBeTypeOf('function');
      // Unknown kind fails the wire guard -> invalid-operation result, no store touched.
      await expect(
        Promise.resolve(capturedHandler!({ payload: { operationId: 'op', paths: ['/tmp/shot.png'], kind: 'bogus' } })),
      ).resolves.toBeUndefined();
      await vi.waitFor(() => { expect(dispatchEvent).toHaveBeenCalledTimes(1); });
      const expected = {
        operationId: 'invalid-operation',
        ok: false,
        images: [],
        errors: [],
        error: 'Invalid image import request',
      };
      expect(emitTo).toHaveBeenCalledWith('efx-physic-paint', PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT, expected);
      const dispatched = dispatchEvent.mock.calls[0][0] as CustomEvent;
      expect(dispatched).toBeInstanceOf(CustomEvent);
      expect(dispatched.type).toBe(PHYSIC_PAINT_IMAGE_IMPORT_RESULT_EVENT);
      expect(dispatched.detail).toEqual(expected);
      expect(consoleError).toHaveBeenCalled();
      cleanup();
      expect(removeEventListener).toHaveBeenCalledWith(PHYSIC_PAINT_IMAGE_IMPORT_REQUEST_EVENT, expect.any(Function));
      expect(removeEventListener).toHaveBeenCalledWith('message', expect.any(Function));
    } finally {
      consoleError.mockRestore();
      vi.doUnmock('@tauri-apps/api/event');
      vi.unstubAllGlobals();
    }
  });

  it('IMAGE STORE: addDecalSet is idempotent by id and marks dirty; toMceLibraryDecalRefs maps the Diffuse path', () => {
    expect(typeof imageStore.addDecalSet).toBe('function');
    expect(typeof imageStore.toMceLibraryDecalRefs).toBe('function');
    let dirty = 0;
    _setImageMarkDirtyCallback(() => { dirty += 1; });
    imageStore.addDecalSet(decalSet);
    imageStore.addDecalSet(decalSet);
    expect(imageStore.decalSets.value.map((set) => set.id)).toEqual([decalSet.id]);
    expect(dirty).toBe(1);
    expect(imageStore.libraryDecalRefs.value).toEqual([decalRef]);
    expect(imageStore.toMceLibraryDecalRefs()).toEqual([decalRef]);
  });

  it('IMAGE STORE: removeDecalSet drops the set and its library ref, is idempotent by id and marks dirty', () => {
    expect(typeof imageStore.removeDecalSet).toBe('function');
    let dirty = 0;
    _setImageMarkDirtyCallback(() => { dirty += 1; });
    imageStore.addDecalSet(decalSet);
    expect(dirty).toBe(1);
    imageStore.removeDecalSet('missing-id');
    expect(imageStore.decalSets.value.map((set) => set.id)).toEqual([decalSet.id]);
    expect(dirty).toBe(1);
    imageStore.removeDecalSet(decalSet.id);
    expect(imageStore.decalSets.value).toEqual([]);
    expect(imageStore.libraryDecalRefs.value).toEqual([]);
    expect(dirty).toBe(2);
    imageStore.removeDecalSet(decalSet.id);
    expect(dirty).toBe(2);
  });

  it('IMAGE STORE: loadFromLibraryDecalRefs validates every entry before writing and throws a named error on a malformed ref', () => {
    expect(typeof imageStore.loadFromLibraryDecalRefs).toBe('function');
    imageStore.addDecalSet(decalSet);
    const before = imageStore.libraryDecalRefs.value;
    expect(() => imageStore.loadFromLibraryDecalRefs([decalRef, { ...decalRef, width: 0 }])).toThrow('libraryDecalRefs[1]: invalid decal library ref');
    expect(imageStore.libraryDecalRefs.value).toBe(before);
    const loaded = { ...decalRef, id: 'loaded-decal-ref' };
    imageStore.loadFromLibraryDecalRefs([loaded]);
    expect(imageStore.libraryDecalRefs.value).toEqual([loaded]);
  });

  it('IMAGE STORE: getById resolves a decal ref and decal set to a synthetic ImportedImage and prefers an image match', () => {
    expect(typeof imageStore.addDecalSet).toBe('function');
    imageStore.addDecalSet(decalSet);
    const synthetic = {
      id: decalSet.id,
      original_path: 'xflqebws_4K_Diffuse.webp',
      project_path: '/tmp/decal-pack/xflqebws_4K_Diffuse.webp',
      thumbnail_path: '/tmp/decal-pack/xflqebws_4K_Diffuse_thumb.webp',
      width: 4096,
      height: 4096,
      format: 'webp',
    };
    expect(imageStore.getById(decalSet.id)).toEqual(synthetic);
    imageStore.libraryDecalRefs.value = [];
    expect(imageStore.getById(decalSet.id)).toEqual(synthetic);
    const imageRow = {
      id: decalSet.id,
      original_path: 'shot.png',
      project_path: '/project/images/shot.png',
      thumbnail_path: '/project/images/.thumbs/shot.png',
      width: 10,
      height: 20,
      format: 'png',
    };
    imageStore.images.value = [imageRow];
    expect(imageStore.getById(decalSet.id)).toEqual(imageRow);
  });

  it('IMAGE STORE: reset clears decalSets and libraryDecalRefs', () => {
    expect(imageStore.decalSets).toBeDefined();
    expect(imageStore.libraryDecalRefs).toBeDefined();
    imageStore.reset();
    imageStore.addDecalSet(decalSet);
    imageStore.loadFromLibraryDecalRefs([decalRef]);
    expect(imageStore.decalSets.value).toHaveLength(1);
    expect(imageStore.libraryDecalRefs.value).toHaveLength(1);
    imageStore.reset();
    expect(imageStore.decalSets.value).toEqual([]);
    expect(imageStore.libraryDecalRefs.value).toEqual([]);
  });
});
