import { useCallback, useRef } from 'preact/hooks';
import type { BgMode } from '../types/paintCore';
import type { PaintDocumentLight, PaintDocumentSolidTuning, PaperTexture } from '../../../efx-paint/document/efxPaintDocument';
import type { PhysicPaintApplyPayload, PhysicPaintLaunchContext, PhysicPaintRotoBackgroundMetadata, PhysicPaintRotoCacheFrame, PhysicPaintRotoInterpolationSettings } from '../../../types/physicPaint';
import { buildRotoRealCacheRevision, requirePhysicPaintRotoInlineBytes } from '../roto/physicsPaintRotoPhysicalModel';
import type { PhysicPaintRotoPhysicalDocument, PhysicPaintRotoPhysicalRenderableSource, PhysicPaintRotoPhysicalRenderSource, PhysicPaintRotoRealKeyPayload, PhysicPaintRotoRealKeyRecord } from '../roto/physicsPaintRotoPhysicalModel';
import { classifyPhysicPaintRotoGroupFrameTarget } from '../roto/physicsPaintRotoGroupLifecycle';
import { buildBlankRotoFrame, encodeRotoFrameFromCanvas, type RenderedFramePayload } from '../roto/rotoCanvasFrames';
import type { RotoEditableState } from '../types/paintCore';
import { mergeCachedRotoAlphaFrame, type RotoAlphaMergeBlend } from '../roto/physicsPaintRotoAlphaMerge';
import { createRotoLivePixelCacheTransactions, type RotoLivePixelIdentity } from '../roto/rotoLivePixelCacheTransactions';
import type { PhysicsPaintWorkflowMode } from '../view/physicsPaintWorkflowPresentation';
import { useRotoEditBufferController } from './useRotoEditBufferController';
import { useRotoReferenceController } from './useRotoReferenceController';
import type { RotoGroupFramePaintExecuteInput } from './useRotoPhysicalEditCoordinator';
import { lightSignature, solidTuningRenderSignature } from '../engine/physicsPaintStudioSettings';
import { isPhysicsPaintProfilingEnabled, recordPhysicsPaintPerformance } from '../performance/physicsPaintPerformanceTrace';
import { markEfxPaintDocumentSyncFrameDelivered } from '../bridge/physicsPaintBridgeTransport';
import { createFinalizationQueue, type FinalizationQueue } from '../pilot/finalizationQueue';
// debug-watercolor-loop-render-split (DEV ONLY): names the capture -> route
// stage where a stroke's pixels stop short. Installs nothing in production.
import {
  digestRenderedFrameBytes,
  recordAquarelleAlphaProof,
  recordAquarelleRenderSplitEvent,
  summarizePhysicPaintRotoGroupFrameTarget,
  summarizeRenderedFrame,
} from '../performance/aquarelleRenderSplitCapture';

/** regression-refresh-multi-paint Layer 1: after a live-pixel capture fails
 * (superseded by a mid-sequence revision advance, or the frame vanished), the
 * caller must NOT fall back to reloading the frame from the stale cache — that
 * reload re-serves a PARTIAL render over the newer settled base. The frame's
 * authoritative content is captured by the sequence's own capture at the settled
 * revision; the superseded capture is dropped (the transaction's matchesIdentity
 * gate prevents any stale-document commit — COW preserved). Returns false always:
 * the stale fallback reload is removed. */
export function shouldReloadRotoFrameAfterFailedCapture(): boolean {
  return false;
}

interface RotoPersistenceStorePort {
  // 46-01: all store ports are track-scoped; callers pass the launch's ACTIVE
  // track identity.
  getRotoPhysicalDocument: (layerId: string, trackId: string) => PhysicPaintRotoPhysicalDocument | null;
  getRotoPhysicalContentRevision: (layerId: string, trackId: string) => string | null;
  /** regression-refresh-multi-paint Layer 2: resolve the monotonic CONTENT token
   * of a content revision. Threaded into every reference load so the engine's
   * preview-base seam orders paints by CONTENT newness, never issue order. */
  resolveContentToken: (contentRevision: string | null | undefined) => number;
  getRotoRealKeyRecord: (layerId: string, trackId: string, keyId: string) => PhysicPaintRotoRealKeyRecord | null;
  getRotoRealKeyRecordByAppFrame: (layerId: string, trackId: string, appFrame: number) => PhysicPaintRotoRealKeyRecord | null;
  getRotoPhysicalRenderSource: (layerId: string, trackId: string, appFrame: number) => PhysicPaintRotoPhysicalRenderSource | null;
  updateRotoPhysicalRealKeyPayload: (layerId: string, trackId: string, keyId: string, expectedContentRevision: string, payload: PhysicPaintRotoRealKeyPayload, diagnostics?: { mutationId?: number; record: typeof recordPhysicsPaintPerformance }) => { ok: true; changed: boolean; contentRevision: string } | { ok: false; error: string };
}

export interface RotoPhysicalPaintRouteInput {
  readonly document: PhysicPaintRotoPhysicalDocument;
  readonly projectContextId: string;
  readonly layerId: string;
  readonly launchOperationId: string;
  readonly appFrame: number;
  readonly expectedKeyId?: string;
  readonly renderedPayload: PhysicPaintRotoRealKeyPayload;
  readonly createOverrideKeyId: () => string;
  readonly diagnostics?: { mutationId?: number; record: typeof recordPhysicsPaintPerformance };
}

export interface RotoPhysicalPaintRoutePorts {
  readonly updateOrdinaryKey: (
    layerId: string,
    keyId: string,
    expectedContentRevision: string,
    payload: PhysicPaintRotoRealKeyPayload,
    diagnostics?: { mutationId?: number; record: typeof recordPhysicsPaintPerformance },
  ) => { ok: true; changed: boolean; contentRevision: string } | { ok: false; error: string };
  readonly executePhysicalEdit: (input: RotoGroupFramePaintExecuteInput) => Promise<boolean>;
}

export type RotoPhysicalPaintRouteResult =
  | Readonly<{ ok: true; kind: 'ordinary-key'; keyId: string; contentRevision: string }>
  | Readonly<{ ok: true; kind: 'group-frame'; groupId: string; appFrame: number }>
  | Readonly<{ ok: false; reason: 'stale-target' | 'unresolved-target' | 'ambiguous-target' | 'empty-target' | 'lease-or-settlement-rejected' }>;

export type RotoCompletedPaintTarget =
  | Readonly<{ kind: 'ordinary-key'; keyId: string; appFrame: number }>
  | Readonly<{ kind: 'group-frame'; groupId: string; appFrame: number; expectedKeyId?: string }>
  | Readonly<{ kind: 'empty' }>
  | Readonly<{ kind: 'blocked' }>;

export function resolveRotoLivePixelIdentityKey(
  document: PhysicPaintRotoPhysicalDocument,
  appFrame: number,
): string | null {
  const target = classifyPhysicPaintRotoGroupFrameTarget({ document, appFrame });
  switch (target.kind) {
    case 'ordinary-key':
      return target.keyId;
    case 'source-occurrence':
    case 'generated-occurrence':
    case 'override':
    case 'group-gap':
      return `group:${target.groupId}:phase:${target.cycleOffset}`;
    case 'empty':
    case 'unresolved-group':
    case 'ambiguous-group':
      return null;
    default: {
      const exhaustive: never = target;
      throw new Error(`Unhandled live-pixel identity target: ${JSON.stringify(exhaustive)}`);
    }
  }
}

export function resolveRotoCompletedGroupPaintTarget(
  document: PhysicPaintRotoPhysicalDocument,
  appFrame: number,
  currentCellKeyId: string | null,
): RotoCompletedPaintTarget {
  const target = classifyPhysicPaintRotoGroupFrameTarget({ document, appFrame });
  switch (target.kind) {
    case 'ordinary-key':
      return currentCellKeyId !== null && currentCellKeyId !== target.keyId
        ? Object.freeze({ kind: 'blocked' })
        : Object.freeze({ kind: 'ordinary-key', keyId: target.keyId, appFrame });
    case 'source-occurrence':
      return Object.freeze({
        kind: 'group-frame',
        groupId: target.groupId,
        appFrame,
        expectedKeyId: target.sourceKeyId,
      });
    case 'override':
      return Object.freeze({
        kind: 'group-frame',
        groupId: target.groupId,
        appFrame,
        expectedKeyId: target.keyId,
      });
    case 'generated-occurrence':
    case 'group-gap':
      return Object.freeze({ kind: 'group-frame', groupId: target.groupId, appFrame });
    case 'empty':
      return Object.freeze({ kind: 'empty' });
    case 'unresolved-group':
    case 'ambiguous-group':
      return Object.freeze({ kind: 'blocked' });
    default: {
      const exhaustive: never = target;
      throw new Error(`Unhandled completed Group Paint target: ${JSON.stringify(exhaustive)}`);
    }
  }
}

/**
 * Classify one accepted Paint destination before any store/cache publication.
 * Ordinary real keys retain the direct payload seam; every lifecycle Group
 * occurrence dispatches the source-phase COW operation through the acknowledged
 * physical coordinator. Unresolved and mismatched targets fail closed.
 */
export async function routeRotoPhysicalPaintFrame(
  input: RotoPhysicalPaintRouteInput,
  ports: RotoPhysicalPaintRoutePorts,
): Promise<RotoPhysicalPaintRouteResult> {
  if (input.renderedPayload.appFrame !== input.appFrame) {
    return Object.freeze({ ok: false, reason: 'stale-target' });
  }
  const target = classifyPhysicPaintRotoGroupFrameTarget({
    document: input.document,
    appFrame: input.appFrame,
  });
  if (target.kind === 'ordinary-key') {
    if (input.expectedKeyId !== undefined && input.expectedKeyId !== target.keyId) {
      return Object.freeze({ ok: false, reason: 'stale-target' });
    }
    const update = ports.updateOrdinaryKey(
      input.layerId,
      target.keyId,
      input.document.revision,
      input.renderedPayload,
      input.diagnostics,
    );
    if (!update.ok) {
      return Object.freeze({ ok: false, reason: 'lease-or-settlement-rejected' });
    }
    // `changed: false` is a benign no-op: the compiled payload is already the
    // committed content for this key (the store's content-token revision
    // matches). Every upsertCachedFrame caller wants the same end state —
    // content present exactly once — so an already-committed payload is
    // success, not a rejection. The parent-side applyCanvas already treats
    // !changed as success; converting the no-op into lease-or-settlement-
    // rejected here froze the Draft settle re-bake on an unchanged payload
    // (studio-draft-off-frozen: Draft stayed ON, committed sheet stayed hidden).
    return Object.freeze({
      ok: true,
      kind: 'ordinary-key',
      keyId: target.keyId,
      contentRevision: update.contentRevision,
    });
  }
  if (target.kind === 'unresolved-group') {
    return Object.freeze({ ok: false, reason: 'unresolved-target' });
  }
  if (target.kind === 'ambiguous-group') {
    return Object.freeze({ ok: false, reason: 'ambiguous-target' });
  }
  if (target.kind === 'empty') {
    return Object.freeze({ ok: false, reason: 'empty-target' });
  }

  const expectedTargetKeyId = target.kind === 'override'
    ? target.keyId
    : target.kind === 'source-occurrence'
      ? target.sourceKeyId
      : undefined;
  if (input.expectedKeyId !== undefined
    && expectedTargetKeyId !== undefined
    && input.expectedKeyId !== expectedTargetKeyId) {
    return Object.freeze({ ok: false, reason: 'stale-target' });
  }
  const overrideKeyId = target.kind === 'override'
    ? target.keyId
    : input.createOverrideKeyId();
  const accepted = await ports.executePhysicalEdit(Object.freeze({
    operationKind: 'paint-group-frame',
    expectedLaunch: { operationId: input.launchOperationId, layerId: input.layerId },
    groupId: target.groupId,
    appFrame: input.appFrame,
    overrideKeyId,
    renderedPayload: input.renderedPayload,
  }));
  return accepted
    ? Object.freeze({ ok: true, kind: 'group-frame', groupId: target.groupId, appFrame: input.appFrame })
    : Object.freeze({ ok: false, reason: 'lease-or-settlement-rejected' });
}

export interface UseRotoFramePersistenceCoordinatorInput {
  workflowMode: PhysicsPaintWorkflowMode;
  /** 56-05 (PAPER-01): selector segments + Studio paper library textures. */
  backgroundMode: BgMode | PaperTexture;
  launchContext: PhysicPaintLaunchContext | null;
  latestFramesRef: { current: PhysicPaintRotoCacheFrame[] };
  setLaunchContext: (update: (current: PhysicPaintLaunchContext | null) => PhysicPaintLaunchContext | null) => void;
  store: RotoPersistenceStorePort;
  /** 47-01: resolve the DOCUMENT's current active track (the launch snapshot
   * is stale after an in-place track switch — row click / add / duplicate). */
  getActiveTrackId: (layerId: string) => string;
  syncPending: () => void;
  getBackgroundMetadata: () => PhysicPaintRotoBackgroundMetadata;
  /**
   * 64-19 (CR-01 / MED-17): the document's emboss light, read at call time so
   * every real-frame cache revision keys on the light the pixels were baked
   * under. A superseded light can never be served from cache as current.
   */
  getDocumentLight: () => PaintDocumentLight | undefined;
  /**
   * quick 261213-tpo (L6): the document's Solid Bristle tuning bag, read at
   * call time so every real-frame cache revision keys on the tuning the pixels
   * were baked under. A superseded tuning can never be served from cache as
   * current.
   */
  getDocumentSolidTuning: () => PaintDocumentSolidTuning | undefined;
  sendCachePayload: (payload: PhysicPaintApplyPayload) => Promise<void>;
  executePhysicalEdit: (input: RotoGroupFramePaintExecuteInput) => Promise<boolean>;
  createOverrideKeyId?: () => string;
  setApplyMessage: (message: string) => void;
  /**
   * 261029-lsr (D-03): the monotonic script epoch (`aquarelleStrokesRevision`).
   * A capture refuses to commit when it moved — a stroke undo swaps the script
   * without touching `contentRevision`, so the per-key revision alone cannot
   * kill a capture queued before that undo.
   */
  getScriptEpoch?: () => number;
}

/**
 * D-28 / audit finding 6: the 'loop-placeholder' render-source variant is
 * NEVER Paint content. The persistence coordinator explicitly rejects it from
 * every cache pathway — no durable-cache write, no persisted metadata, no
 * cache ownership for that frame. The never-fallback arm keeps a future
 * render-source variant a compile-time error at this consumer (Pitfall 7
 * convention).
 */
export function rejectRotoLoopPlaceholderSource(
  source: PhysicPaintRotoPhysicalRenderSource | null,
): PhysicPaintRotoPhysicalRenderableSource | null {
  if (source === null) return null;
  switch (source.kind) {
    case 'loop-placeholder':
      return null;
    case 'real':
    case 'generated':
      return source;
    default: {
      const exhaustive: never = source;
      throw new Error(`Unhandled Roto physical render-source kind: ${JSON.stringify(exhaustive)}`);
    }
  }
}

/** 261017-fz3: paper term for the aquarelle cache fingerprint (id+strength+scale).
 * quick 261222-tgt: the paper emboss joins the term via `|emb:` so an emboss
 * edit rotates the bake fingerprint (the always-present term rotates once). */
function paperCacheTerm(background: { background: string; grainStrength: number; grainScale?: number; paperEmboss?: number } | null): string {
  if (!background) return '';
  return `:paper:${background.background}|str:${background.grainStrength}|scl:${background.grainScale ?? 1}|emb:${background.paperEmboss ?? 0.3}`;
}

/**
 * 64-19 (CR-01 / MED-17): the emboss-light term for the aquarelle cache
 * fingerprint. A settled wash is baked under the document's light, so the
 * light must key the cached artifact — a superseded light can never be served
 * from cache as if it were current. Built from the canonical `lightSignature`,
 * so an absent light and an explicit DEFAULT_LIGHT are ONE term (64-07 law).
 */
export function lightCacheTerm(light: PaintDocumentLight | undefined): string {
  return `:light:${lightSignature(light)}`;
}

/**
 * quick 261213-tpo (L6): the Solid Bristle tuning term for the aquarelle cache
 * fingerprint — `lightCacheTerm`'s twin. A settled wash is baked under the
 * document's tuning bag, so the bag must key the cached artifact; built from
 * the canonical RENDER signature (`solidTuningRenderSignature`), so an absent
 * bag and an explicit `DEFAULT_SOLID_TUNING` are ONE term.
 *
 * pressure-size-rerender (2026-12-21): the render signature EXCLUDES
 * `pressureSize` — Pressure size is a per-stroke recorded brush setting
 * (Brush.solidPressureSize) that only fills FUTURE strokes, so a
 * pressureSize-only document edit renders the same picture and must not
 * rotate the baked-frame revision (no cache invalidation, no re-render).
 */
export function tuningCacheTerm(tuning: PaintDocumentSolidTuning | undefined): string {
  return `:solidTuning:${solidTuningRenderSignature(tuning)}`;
}

export function recordsAsRuntimeFrames(
  document: PhysicPaintRotoPhysicalDocument,
  light: PaintDocumentLight | undefined,
  tuning?: PaintDocumentSolidTuning,
): PhysicPaintRotoCacheFrame[] {
  // 52.2-02 (D-07): a runtime cache frame needs pixels, so the inline carrier is
  // asserted. A reference-only record is a persisted shape and never reaches
  // this projection — the document here was built from in-memory runtime records.
  const paper = paperCacheTerm(document.background);
  return document.realKeyRecords.map((record) => ({
    ...record.payload,
    bytes: requirePhysicPaintRotoInlineBytes(record.payload),
    appFrame: record.appFrame,
    source: 'real-key' as const,
    keyId: record.keyId,
    contentRevision: document.revision,
    cacheRevision: buildRotoRealCacheRevision(document.revision, record.keyId, `${paper}${lightCacheTerm(light)}${tuningCacheTerm(tuning)}`),
  }));
}

/**
 * The publish-path projection for a document that holds a REFERENCE-ONLY record
 * — a frame file the package simply does not have (deleted or never written),
 * warned loudly per key at the launch door (quick-260913-52r G). The strict
 * projection refuses the WHOLE document over one such record, which made every
 * edit on that layer fail for the session: the layer could be opened but never
 * touched again.
 *
 * The pixel-bearing records publish exactly as before; an unreadable one keeps
 * its key and rail structure and renders as missing content — the same outcome
 * the launch seed gives it. The strict helper stays strict for the case it was
 * written for, a door that failed to materialize bytes the package DOES have.
 */
export function recordsAsPublishableRuntimeFrames(
  document: PhysicPaintRotoPhysicalDocument,
  light: PaintDocumentLight | undefined,
  tuning?: PaintDocumentSolidTuning,
): PhysicPaintRotoCacheFrame[] {
  const readable = document.realKeyRecords.filter((record) => record.payload.bytes !== undefined);
  if (readable.length === document.realKeyRecords.length) return recordsAsRuntimeFrames(document, light, tuning);
  return recordsAsRuntimeFrames({ ...document, realKeyRecords: readable }, light, tuning);
}

/**
 * The tolerant sibling of {@link recordsAsRuntimeFrames} for the LAUNCH SEED
 * (debug studio-reopen-empty-boot, 2026-09-21). A carried launch document can
 * legitimately hold a reference-only record when its bytes could not be
 * materialized at the launch door (no package root in the parent window, a
 * missing or digest-refused file) — the failure the door reports loudly per
 * key. The PUBLISH path keeps the strict helper (a reference-only record on a
 * runtime projection there is still a contract violation), but a boot must
 * never brick on one: the record is SKIPPED — it renders as missing content,
 * exactly like the hydration's skipped alpha canvas (quick-260913-52r G: one
 * unreadable frame never blocks the open) — and every byte-carrying record
 * seeds normally.
 */
export function recordsAsRuntimeFramesToleratingReferences(
  document: PhysicPaintRotoPhysicalDocument,
  light: PaintDocumentLight | undefined,
  tuning?: PaintDocumentSolidTuning,
): PhysicPaintRotoCacheFrame[] {
  const paper = paperCacheTerm(document.background);
  return document.realKeyRecords
    .filter((record) => record.payload.bytes !== undefined)
    .map((record) => ({
      ...record.payload,
      bytes: requirePhysicPaintRotoInlineBytes(record.payload),
      appFrame: record.appFrame,
      source: 'real-key' as const,
      keyId: record.keyId,
      contentRevision: document.revision,
      cacheRevision: buildRotoRealCacheRevision(document.revision, record.keyId, `${paper}${lightCacheTerm(light)}${tuningCacheTerm(tuning)}`),
    }));
}

export function useRotoFramePersistenceCoordinator(input: UseRotoFramePersistenceCoordinatorInput) {
  const editBuffer = useRotoEditBufferController<RotoEditableState, RenderedFramePayload>();
  const confirmedFramesRef = useRef<Map<number, RenderedFramePayload>>(new Map());
  const livePixelTransactionsRef = useRef(createRotoLivePixelCacheTransactions());
  const parentDeliveryRef = useRef<Map<string, Promise<void>>>(new Map());
  const parentDeliveryErrorRef = useRef<Map<string, unknown>>(new Map());
  const failedParentPayloadRef = useRef<Map<string, { identity: RotoLivePixelIdentity; payload: PhysicPaintApplyPayload }>>(new Map());
  const parentOperationRevisionRef = useRef(0);
  const previousLaunchRef = useRef<{ launchId: string; layerId: string } | null>(null);
  // 52.2-15 (D-16, sensitivity-map row 4): the delivery retry is scheduled
  // through the pilot's bounded-turn queue instead of re-entering the delivery
  // chain inline. The queue owns concurrency; this hook keeps owning identity —
  // the retry unit stays the per-identity entry plan 10 narrowed, never a whole
  // payload. Lazily created: a ref argument would build the queue on every
  // Studio render and discard all but the first.
  const deliveryRetryQueueRef = useRef<FinalizationQueue | null>(null);
  const deliveryRetryQueue = (): FinalizationQueue => {
    if (deliveryRetryQueueRef.current === null) deliveryRetryQueueRef.current = createFinalizationQueue();
    return deliveryRetryQueueRef.current;
  };
  const inputRef = useRef(input);
  inputRef.current = input;

  const queueParentPayload = useCallback((identity: RotoLivePixelIdentity, payload: PhysicPaintApplyPayload, mutationId?: number) => {
    const deliveryKey = `${identity.launchId}:${identity.layerId}:${identity.keyId}`;
    const previous = parentDeliveryRef.current.get(deliveryKey) ?? Promise.resolve();
    const profiling = isPhysicsPaintProfilingEnabled();
    const queuedAt = profiling ? performance.now() : 0;
    const delivery = previous.catch(() => undefined).then(async () => {
      const deliveryStartedAt = profiling ? performance.now() : 0;
      if (profiling) recordPhysicsPaintPerformance({ stage: 'bridge-queue-wait', category: 'scheduled-wait', durationMs: deliveryStartedAt - queuedAt, timestamp: deliveryStartedAt, mutationId, sourceFrame: identity.appFrame });
      const launch = inputRef.current.launchContext;
      const trackId = inputRef.current.getActiveTrackId(identity.layerId);
      const currentRecord = inputRef.current.store.getRotoRealKeyRecord(identity.layerId, trackId, identity.keyId);
      const currentRevision = inputRef.current.store.getRotoPhysicalContentRevision(identity.layerId, trackId);
      if (!launch
        || launch.operationId !== identity.launchId
        || launch.layerId !== identity.layerId
        || !currentRecord
        || currentRecord.appFrame !== identity.appFrame
        || currentRevision !== identity.contentRevision) {
        // studio-blend-off-corruption: this gate SILENTLY drops a pending
        // parent delivery. It re-resolves the track from the LIVE active track,
        // so an active-track switch between the local write and this delivery
        // (e.g. the row blend button's focus switch) drops the previous track's
        // pixels — the child keeps the painted bytes and the parent never gets
        // them, which is the child/parent divergence behind "revision became
        // stale before commit".
        return;
      }
      await inputRef.current.sendCachePayload(payload);
      // 52.2-10 (D-12, T-52.2-35): the frame's bytes just reached the main
      // window through the apply channel, so the sender's claim about the
      // receiver's frame store must now be truthful for that content digest —
      // the next document sync withholds it, and a retry after a partial
      // success re-ships only what the receiver actually lacks.
      if (payload.kind === 'apply-canvas' && payload.renderedFrame.bytes instanceof Uint8Array) {
        await markEfxPaintDocumentSyncFrameDelivered(
          identity.layerId,
          trackId,
          identity.keyId,
          payload.renderedFrame.bytes,
        ).catch(() => undefined);
      }
      parentDeliveryErrorRef.current.delete(deliveryKey);
      failedParentPayloadRef.current.delete(deliveryKey);
      if (profiling) recordPhysicsPaintPerformance({ stage: 'bridge-delivery', category: 'async-elapsed', durationMs: performance.now() - deliveryStartedAt, timestamp: performance.now(), mutationId, sourceFrame: identity.appFrame });
    }).catch((error) => {
      console.error('[PhysicsPaintStudio] Roto cache delivery failed', error);
      parentDeliveryErrorRef.current.set(deliveryKey, error);
      failedParentPayloadRef.current.set(deliveryKey, { identity, payload });
    });
    parentDeliveryRef.current.set(deliveryKey, delivery);
    void delivery.then(() => {
      if (parentDeliveryRef.current.get(deliveryKey) === delivery) parentDeliveryRef.current.delete(deliveryKey);
    });
  }, []);

  const getCurrentIdentity = useCallback((layerId: string, launchId: string, keyId: string): RotoLivePixelIdentity | null => {
    const launch = inputRef.current.launchContext;
    if (!launch || launch.operationId !== launchId || launch.layerId !== layerId) return null;
    const trackId = inputRef.current.getActiveTrackId(layerId);
    const record = inputRef.current.store.getRotoRealKeyRecord(layerId, trackId, keyId);
    const contentRevision = inputRef.current.store.getRotoPhysicalContentRevision(layerId, trackId);
    if (!record || !contentRevision) return null;
    return { launchId, layerId, keyId, contentRevision, appFrame: record.appFrame };
  }, []);

  const publishCurrentDocument = useCallback((
    layerId: string,
    launchId: string,
    options?: { preserveRuntimeCaches?: boolean },
  ) => {
    // 46-01: the launch IS the document (D-03); the store is track-scoped, so
    // resolve the launch's ACTIVE track before reading the physical document.
    const launch = inputRef.current.launchContext;
    const trackId = launch?.layerId === layerId ? inputRef.current.getActiveTrackId(layerId) : '';
    const document = inputRef.current.store.getRotoPhysicalDocument(layerId, trackId);
    if (!document) return;
    const frames = recordsAsPublishableRuntimeFrames(document, inputRef.current.getDocumentLight(), inputRef.current.getDocumentSolidTuning());
    inputRef.current.latestFramesRef.current = frames;
    if (!options?.preserveRuntimeCaches) {
      confirmedFramesRef.current = new Map(frames.map((frame) => [frame.appFrame, frame]));
    }
    inputRef.current.setLaunchContext((current) => current
      && current.layerId === layerId
      && current.operationId === launchId
      ? { ...current, startFrame: document.cursorAppFrame }
      : current);
  }, []);

  const reference = useRotoReferenceController<RenderedFramePayload>({
    workflowMode: input.workflowMode,
    settingsBackground: input.backgroundMode,
    // D-28: the reference/cache lookup passes through the explicit
    // placeholder rejection arm — a placeholder frame can never become a
    // cached reference, a repaint base, or a durable-cache write.
    getPhysicalRenderSource: (appFrame) => rejectRotoLoopPlaceholderSource(inputRef.current.launchContext
      ? inputRef.current.store.getRotoPhysicalRenderSource(inputRef.current.launchContext.layerId, inputRef.current.getActiveTrackId(inputRef.current.launchContext.layerId), appFrame)
      : null),
    getPreviewFrames: () => editBuffer.bufferRef.current.previewFrames,
    getDirtyFrames: () => editBuffer.bufferRef.current.dirtyFrames,
    getLiveOverlayActionCounts: () => editBuffer.bufferRef.current.liveOverlayActionCounts,
    syncPending: () => inputRef.current.syncPending(),
    setApplyMessage: (message) => inputRef.current.setApplyMessage(message),
    resolveContentToken: (contentRevision) => inputRef.current.store.resolveContentToken(contentRevision),
  });

  const upsertCachedFrame = useCallback(async (renderedFrame: RenderedFramePayload, backgroundOnly: boolean, _onionFrame?: RenderedFramePayload | null, _interpolationSettings?: PhysicPaintRotoInterpolationSettings, expectedLayerId?: string, mutationId?: number, expectedOperationId?: string, background?: PhysicPaintRotoBackgroundMetadata, expectedKeyId?: string, expectedContentRevision?: string, expectedTrackId?: string) => {
    const launch = inputRef.current.launchContext;
    const layerId = expectedLayerId ?? launch?.layerId;
    const launchId = expectedOperationId ?? launch?.operationId;
    const projectContextId = launch?.project?.contextId;
    // 261027 UAT round 6: a switch flush commits the OUTGOING track's sheet
    // after the document moved to the incoming track. Re-resolving the live
    // active track here either refused the commit (revision mismatch) or wrote
    // the pixels to the incoming key.
    const trackId = typeof expectedTrackId === 'string' && expectedTrackId.length > 0
      ? expectedTrackId
      : inputRef.current.getActiveTrackId(layerId ?? '');
    if (!layerId || !launchId || !projectContextId) {
      recordAquarelleRenderSplitEvent('route-preflight-failed', {
        stage: 'identity-missing',
        appFrame: renderedFrame.appFrame,
        layerId: layerId ?? null,
        launchId: launchId ?? null,
        projectContextId: projectContextId ?? null,
      });
      return false;
    }
    const document = inputRef.current.store.getRotoPhysicalDocument(layerId, trackId);
    const contentRevision = expectedContentRevision ?? inputRef.current.store.getRotoPhysicalContentRevision(layerId, trackId);
    if (!document || !contentRevision || document.revision !== contentRevision) {
      // studio-blend-off-corruption: a live-pixel local commit skipped because
      // the ACTIVE track (re-resolved now) doesn't own the transaction's
      // expected revision — the cross-track effect of an active-track switch
      // racing a pending flush.
      recordAquarelleRenderSplitEvent('route-preflight-failed', {
        stage: 'revision-mismatch',
        appFrame: renderedFrame.appFrame,
        documentPresent: document !== null,
        contentRevision: contentRevision ?? null,
        documentRevision: document?.revision ?? null,
        expectedContentRevision: expectedContentRevision ?? null,
        payload: summarizeRenderedFrame(renderedFrame),
      });
      return false;
    }
    const routeClassification = classifyPhysicPaintRotoGroupFrameTarget({ document, appFrame: renderedFrame.appFrame });
    const route = await routeRotoPhysicalPaintFrame({
      document,
      projectContextId,
      layerId,
      launchOperationId: launchId,
      appFrame: renderedFrame.appFrame,
      expectedKeyId,
      renderedPayload: {
        frameIndex: renderedFrame.frameIndex,
        appFrame: renderedFrame.appFrame,
        bytes: renderedFrame.bytes,
        ...(renderedFrame.width !== undefined ? { width: renderedFrame.width } : {}),
        ...(renderedFrame.height !== undefined ? { height: renderedFrame.height } : {}),
      },
      createOverrideKeyId: inputRef.current.createOverrideKeyId ?? (() => crypto.randomUUID()),
      diagnostics: isPhysicsPaintProfilingEnabled() ? { mutationId, record: recordPhysicsPaintPerformance } : undefined,
    }, {
      updateOrdinaryKey: (updateLayerId, keyId, expectedContentRevision, payload, diagnostics) => inputRef.current.store.updateRotoPhysicalRealKeyPayload(updateLayerId, trackId, keyId, expectedContentRevision, payload, diagnostics),
      executePhysicalEdit: inputRef.current.executePhysicalEdit,
    });
    recordAquarelleRenderSplitEvent('route-result', {
      appFrame: renderedFrame.appFrame,
      trackId,
      expectedKeyId: expectedKeyId ?? null,
      expectedContentRevision: expectedContentRevision ?? null,
      documentRevision: document.revision,
      contentRevision,
      classification: summarizePhysicPaintRotoGroupFrameTarget(routeClassification),
      payload: summarizeRenderedFrame(renderedFrame),
      route: route.ok
        ? route.kind === 'ordinary-key'
          ? { ok: true, kind: route.kind, keyId: route.keyId, contentRevision: route.contentRevision }
          : { ok: true, kind: route.kind, groupId: route.groupId, appFrame: route.appFrame }
        : { ok: false, reason: route.reason },
    });
    if (!route.ok) return false;
    if (route.kind === 'group-frame') {
      // Group COW publication, cache settlement, canvas reconciliation, and
      // history are all deferred to the matching physical acknowledgement.
      return true;
    }
    const accepted = {
      ...renderedFrame,
      keyId: route.keyId,
      contentRevision: route.contentRevision,
      // 261017-fz3: paper id+strength+scale join the aquarelle cache fingerprint
      // so a paper change is a cache miss (stale WebP frames are not served).
      // 64-19 (CR-01): the emboss light joins beside it — the accepted frame's
      // pixels are baked under the light read here at call time.
      cacheRevision: buildRotoRealCacheRevision(
        route.contentRevision,
        route.keyId,
        `${paperCacheTerm(inputRef.current.getBackgroundMetadata())}${lightCacheTerm(inputRef.current.getDocumentLight())}${tuningCacheTerm(inputRef.current.getDocumentSolidTuning())}`,
      ),
    };
    // The local frame buffers belong to the LIVE active track. A switch flush
    // persists the outgoing key through the parent but must never seed the
    // incoming track's reference buffer with the outgoing composite (that made
    // track A display track B's cache after the switch).
    const ownsLiveBuffers = trackId === inputRef.current.getActiveTrackId(layerId);
    if (ownsLiveBuffers) {
      confirmedFramesRef.current.set(renderedFrame.appFrame, accepted);
      editBuffer.acceptPixelCache(renderedFrame.appFrame);
    }
    publishCurrentDocument(layerId, launchId);
    const identity: RotoLivePixelIdentity = { launchId, layerId, keyId: route.keyId, contentRevision: route.contentRevision, appFrame: renderedFrame.appFrame };
    queueParentPayload(identity, {
      operationId: `${launchId}:live-pixels:${route.keyId}:${++parentOperationRevisionRef.current}`,
      kind: 'apply-canvas',
      layerId,
      trackId,
      startFrame: renderedFrame.appFrame,
      renderedFrame: accepted,
      ...(backgroundOnly ? { backgroundOnly: true } : {}),
      rotoBackground: background ?? inputRef.current.getBackgroundMetadata(),
    }, mutationId);
    return true;
  }, [editBuffer, publishCurrentDocument, queueParentPayload]);

  const captureLivePixels = useCallback((capture: {
    layerId: string;
    /**
     * 261027 UAT round 6: the track the sheet belongs to. A track switch
     * flushes the OUTGOING sheet AFTER the document's active track has moved,
     * so resolving the live active track here committed the outgoing paint
     * onto the incoming key. Absent = the live active track (in-track
     * captures keep their existing behaviour).
     */
    trackId?: string;
    keyId?: string;
    appFrame: number;
    // 52.1 (2nd-stroke freeze): a factory instead of an eager canvas. Calling
    // mutationEngine.copyLiveAlphaCanvas() immediately at stroke-completion
    // SYNCHRONOUSLY flushes every pending stroke finalization (a full-raster
    // drain measured at 500-1942ms) right when the user is starting their next
    // stroke. Resolving the snapshot inside the idled/settled produce moves that
    // drain to the genuine stop, where the bounded rAF finalize loop has already
    // applied the pending rasters (queue empty -> fast copy).
    liveAlphaCanvas: HTMLCanvasElement | (() => HTMLCanvasElement | null);
    cachedBase: RenderedFramePayload | null;
    /** 261003-erase-uat (B): engine's erased copy of the cached paint (null when
     * no pixel erase ran). When set, the merge draws it instead of cachedBase
     * bytes so the capture records the removal. */
    baseCanvas?: HTMLCanvasElement | null;
    /** 2026-11-21: `coverage-composite` for the ordinary aquarelle capture —
     * the engine's own dab law, t' = t_sheet x t_base^(1 - cover), with the
     * engine's coverage field; `pigment-alpha` remains for the Roto-owned
     * composites; default `source-over` for engine-1 strokes. */
    mergeBlend?: RotoAlphaMergeBlend;
    /** The engine's coverage field (exportCanvas('coverage')) for
     * `coverage-composite`: the base survives under the sheet by (1 - cover). */
    coverageCanvas?: HTMLCanvasElement | null;
    size: { width: number; height: number };
    mutationId?: number;
    interpolationSettings?: PhysicPaintRotoInterpolationSettings;
    backgroundOnly?: boolean;
    operationId?: string;
    background?: PhysicPaintRotoBackgroundMetadata;
    /**
     * quick 261117-tq7 (rev 4, UAT round 2): the produce step hands its EXACT
     * encoded frame to the caller. A caller whose display end state differs
     * from the base it supplied (the cover: punched base + live sheet) must
     * publish the committed bytes, never a re-merge/re-encode of its own.
     * Only the winning produce turn runs, so a later commit reject leaves the
     * callback's bytes unclaimed.
     */
    onProduced?: (rendered: RenderedFramePayload) => void;
  }) => {
    // 261029-lsr (D-03): stamp the script epoch SYNCHRONOUSLY, before anything
    // awaits — a capture queued before an undo must carry the pre-undo epoch so
    // the produce/commit gates can reject it.
    const scriptEpoch = inputRef.current.getScriptEpoch?.();
    const launch = inputRef.current.launchContext;
    const launchId = capture.operationId ?? launch?.operationId;
    if (!launchId) {
      recordAquarelleRenderSplitEvent('coordinator-capture-entry', {
        appFrame: capture.appFrame,
        layerId: capture.layerId,
        stage: 'no-launch-id',
      });
      return Promise.resolve(false);
    }
    const trackId = typeof capture.trackId === 'string' && capture.trackId.length > 0
      ? capture.trackId
      : inputRef.current.getActiveTrackId(capture.layerId);
    const document = inputRef.current.store.getRotoPhysicalDocument(capture.layerId, trackId);
    const contentRevision = inputRef.current.store.getRotoPhysicalContentRevision(capture.layerId, trackId);
    const revisionMatches = document !== null && contentRevision !== null && document.revision === contentRevision;
    const classification = document ? classifyPhysicPaintRotoGroupFrameTarget({ document, appFrame: capture.appFrame }) : null;
    const identityKey = document ? resolveRotoLivePixelIdentityKey(document, capture.appFrame) : null;
    recordAquarelleRenderSplitEvent('coordinator-capture-entry', {
      appFrame: capture.appFrame,
      layerId: capture.layerId,
      trackId,
      launchId,
      mutationId: capture.mutationId ?? null,
      documentPresent: document !== null,
      contentRevision: contentRevision ?? null,
      documentRevision: document?.revision ?? null,
      revisionMatches,
      classification: summarizePhysicPaintRotoGroupFrameTarget(classification),
      identityKey,
      requestedKeyId: capture.keyId ?? null,
      hasCachedBase: capture.cachedBase !== null,
      hasBaseCanvas: capture.baseCanvas !== null && capture.baseCanvas !== undefined,
      baseFrame: summarizeRenderedFrame(capture.cachedBase),
      mergeBlend: capture.mergeBlend ?? 'default',
      backgroundOnly: capture.backgroundOnly === true,
    });
    if (!document || !contentRevision || document.revision !== contentRevision) return Promise.resolve(false);
    if (identityKey === null) return Promise.resolve(false);
    const identity: RotoLivePixelIdentity = {
      launchId,
      layerId: capture.layerId,
      keyId: identityKey,
      contentRevision,
      appFrame: capture.appFrame,
    };
    return livePixelTransactionsRef.current.capture({
      identity,
      mutationId: capture.mutationId,
      // 261029-lsr: a fresh read of the SAME port against the stamped epoch —
      // never a captured constant (that would forgive every later undo).
      isStillCurrent: scriptEpoch === undefined
        ? undefined
        : () => (inputRef.current.getScriptEpoch?.() ?? null) === scriptEpoch,
      resolveCurrent: () => {
        const currentDocument = inputRef.current.store.getRotoPhysicalDocument(capture.layerId, trackId);
        const currentRevision = inputRef.current.store.getRotoPhysicalContentRevision(capture.layerId, trackId);
        if (!currentDocument || currentRevision !== contentRevision) return null;
        const currentIdentityKey = resolveRotoLivePixelIdentityKey(currentDocument, capture.appFrame);
        if (currentIdentityKey !== identityKey) return null;
        return identity;
      },
      recordPerformance: isPhysicsPaintProfilingEnabled() ? recordPhysicsPaintPerformance : undefined,
      onSettle: (outcome) => recordAquarelleRenderSplitEvent('coordinator-capture-settle', {
        appFrame: capture.appFrame,
        identityKey,
        mutationId: capture.mutationId ?? null,
        outcome,
      }),
      produce: async () => {
        // Resolve the snapshot only once the capture gate has settled and the
        // finalize loop has applied the pending rasters — never synchronously at
        // stroke-completion (see the liveAlphaCanvas factory note above).
        const liveAlphaCanvas = typeof capture.liveAlphaCanvas === 'function'
          ? capture.liveAlphaCanvas()
          : capture.liveAlphaCanvas;
        if (!liveAlphaCanvas) throw new Error('live-alpha snapshot unavailable');
        const usedMerge = Boolean(capture.cachedBase || capture.baseCanvas);
        const produced = await (usedMerge
          ? mergeCachedRotoAlphaFrame(capture.cachedBase, liveAlphaCanvas, capture.appFrame, capture.size, capture.mutationId, capture.baseCanvas, capture.mergeBlend, capture.coverageCanvas)
          : encodeRotoFrameFromCanvas(liveAlphaCanvas, capture.appFrame, capture.size, capture.mutationId));
        // The exact bytes this capture would commit, handed to a caller that
        // owns the post-ack display swap (see onProduced above).
        capture.onProduced?.(produced);
        recordAquarelleRenderSplitEvent('coordinator-produce', {
          appFrame: capture.appFrame,
          identityKey,
          mutationId: capture.mutationId ?? null,
          usedMerge,
          mergeBlend: usedMerge ? capture.mergeBlend ?? 'default' : null,
          baseFrame: summarizeRenderedFrame(capture.cachedBase),
          baseCanvasPresent: capture.baseCanvas !== null && capture.baseCanvas !== undefined,
          produced: summarizeRenderedFrame(produced),
        }, { producedInk: produced.bytes, baseInk: capture.cachedBase?.bytes ?? null });
        // 261026 (round 2) / 2026-11-21: prove the merge keeps the base's
        // visible paint. Base = the pre-script cache pinned at sheet start;
        // sheet = the live transmittance canvas; produced = what will commit.
        recordAquarelleAlphaProof('capture-alpha-proof', {
          appFrame: capture.appFrame,
          identityKey,
          usedMerge,
          mergeBlend: usedMerge ? capture.mergeBlend ?? 'default' : null,
          baseDigest: digestRenderedFrameBytes(capture.cachedBase?.bytes),
          producedDigest: digestRenderedFrameBytes(produced.bytes),
        }, {
          base: capture.cachedBase?.bytes ?? null,
          sheet: liveAlphaCanvas,
          produced: produced.bytes,
        }, capture.cachedBase
          ? [{ label: 'base->produced', base: capture.cachedBase.bytes, other: produced.bytes }]
          : [], { dumpPng: true });
        return produced;
      },
      commit: async (rendered, current) => {
        const result = await upsertCachedFrame(
        { ...rendered, appFrame: current.appFrame },
        capture.backgroundOnly === true,
        undefined,
        undefined,
        capture.layerId,
        capture.mutationId,
        launchId,
        capture.background,
        capture.keyId,
        contentRevision,
        trackId,
        );
        recordAquarelleRenderSplitEvent('coordinator-commit', {
          appFrame: current.appFrame,
          identityKey,
          mutationId: capture.mutationId ?? null,
          committed: result,
          committedFrame: summarizeRenderedFrame(rendered),
        });
        return result;
      },
    });
  }, [getCurrentIdentity, upsertCachedFrame]);

  const resolveFrameIdentityInput = useCallback((appFrame: number, trackId?: string) => {
    const launch = inputRef.current.launchContext;
    if (!launch) return null;
    // 261028-k03: a track override lets a caller flush/commit the track its
    // sheet belongs to even when the document's active track has already
    // moved (the session-vs-active divergence the capture path logs).
    const document = inputRef.current.store.getRotoPhysicalDocument(launch.layerId, trackId ?? inputRef.current.getActiveTrackId(launch.layerId));
    if (!document) return null;
    const keyId = resolveRotoLivePixelIdentityKey(document, appFrame);
    return keyId === null
      ? null
      : { launchId: launch.operationId, layerId: launch.layerId, keyId };
  }, []);

  const invalidateLivePixels = useCallback((appFrame: number) => {
    const identity = resolveFrameIdentityInput(appFrame);
    return identity ? livePixelTransactionsRef.current.invalidate(identity) : 0;
  }, [resolveFrameIdentityInput]);

  const removeCachedFrame = useCallback((appFrame: number) => {
    const identity = resolveFrameIdentityInput(appFrame);
    if (identity) livePixelTransactionsRef.current.invalidate(identity);
    confirmedFramesRef.current.delete(appFrame);
    reference.clearCachedRotoReferenceUrl();
  }, [reference.clearCachedRotoReferenceUrl, resolveFrameIdentityInput]);

  // 261027-gh9c/gh9e: the ONE blank-payload writer. It drops every display
  // cache handle first, then commits the blank with the content revision
  // resolved at COMMIT time (the async encode can outlive a revision), pinned
  // to the track that owned the key, with one retry.
  const writeBlankKeyPayload = useCallback((
    keyId: string,
    appFrame: number,
    size: { width: number; height: number },
    trackId: string,
    launch: PhysicPaintLaunchContext,
  ) => {
    livePixelTransactionsRef.current.invalidate({ launchId: launch.operationId, layerId: launch.layerId, keyId });
    confirmedFramesRef.current.delete(appFrame);
    reference.clearCachedRotoReferenceUrl();
    const commitBlank = (attempt: number) => {
      void buildBlankRotoFrame(size.width, size.height, appFrame).then(async (blank) => {
        // No expected revision is passed: the blank encode is asynchronous, so
        // a click-time revision can be superseded mid-flight and the store
        // then rejects the blank as stale, leaving the painted pixels cached.
        const ok = await upsertCachedFrame(blank, true, undefined, undefined, launch.layerId, undefined, launch.operationId, inputRef.current.getBackgroundMetadata(), keyId, undefined, trackId);
        // One retry with a freshly resolved revision — a legitimate mutation
        // racing the encode must never leave the painted cache in place.
        if (!ok && attempt === 0) commitBlank(1);
      });
    };
    commitBlank(0);
  }, [reference.clearCachedRotoReferenceUrl, upsertCachedFrame]);

  const clearCurrentFrame = useCallback((keyId: string, appFrame: number, size: { width: number; height: number }) => {
    const launch = inputRef.current.launchContext;
    if (!launch) return false;
    const trackId = inputRef.current.getActiveTrackId(launch.layerId);
    const record = inputRef.current.store.getRotoRealKeyRecord(launch.layerId, trackId, keyId);
    const contentRevision = inputRef.current.store.getRotoPhysicalContentRevision(launch.layerId, trackId);
    if (!record || record.appFrame !== appFrame || !contentRevision) return false;
    writeBlankKeyPayload(keyId, appFrame, size, trackId, launch);
    return true;
  }, [writeBlankKeyPayload]);

  // 261027-gh9e: the Trash's fallback when the frame editor's selection
  // guards refuse. Resolves the key BY FRAME and blanks it anyway; a group or
  // generated cell has no real key here, so the fallback still fails closed.
  const forceClearFrame = useCallback((appFrame: number, size: { width: number; height: number }) => {
    const launch = inputRef.current.launchContext;
    if (!launch) return false;
    const trackId = inputRef.current.getActiveTrackId(launch.layerId);
    const record = inputRef.current.store.getRotoRealKeyRecordByAppFrame(launch.layerId, trackId, appFrame);
    if (!record || record.appFrame !== appFrame) return false;
    writeBlankKeyPayload(record.keyId, appFrame, size, trackId, launch);
    return true;
  }, [writeBlankKeyPayload]);

  const snapshotLivePixels = useCallback((appFrame: number): void => {
    const identity = resolveFrameIdentityInput(appFrame);
    if (!identity) return;
    livePixelTransactionsRef.current.snapshot(identity);
  }, [resolveFrameIdentityInput]);

  // quick-261109-pwt: the navigation settle probe. It resolves the SAME
  // identity every capture/flush uses, then only READS the pending maps for
  // that identity (including the parent-delivery chain) — never drains, never
  // flushes, never throws.
  const hasPendingLivePixelsForFrame = useCallback((appFrame: number, trackId?: string): boolean => {
    const identity = resolveFrameIdentityInput(appFrame, trackId);
    if (!identity) return false;
    const key = `${identity.launchId}:${identity.layerId}:${identity.keyId}`;
    return livePixelTransactionsRef.current.hasPending(identity)
      || parentDeliveryRef.current.has(key)
      || parentDeliveryErrorRef.current.has(key);
  }, [resolveFrameIdentityInput]);

  const flushLivePixels = useCallback(async (appFrame?: number, trackId?: string): Promise<void> => {
    const identity = appFrame === undefined ? undefined : resolveFrameIdentityInput(appFrame, trackId) ?? undefined;
    await livePixelTransactionsRef.current.flush(identity);
    const deliveryKeys = identity ? [`${identity.launchId}:${identity.layerId}:${identity.keyId}`] : [...parentDeliveryRef.current.keys()];
    for (const key of deliveryKeys) {
      await parentDeliveryRef.current.get(key);
      const error = parentDeliveryErrorRef.current.get(key);
      if (error === undefined) continue;
      const failed = failedParentPayloadRef.current.get(key);
      if (!failed) throw error;
      parentDeliveryErrorRef.current.delete(key);
      const currentIdentity = getCurrentIdentity(failed.identity.layerId, failed.identity.launchId, failed.identity.keyId);
      if (!currentIdentity
        || currentIdentity.contentRevision !== failed.identity.contentRevision
        || currentIdentity.appFrame !== failed.identity.appFrame) {
        failedParentPayloadRef.current.delete(key);
        continue;
      }
      // 52.2-15 (D-16): the retry is one pilot-queue turn — the queue owns the
      // scheduling (bounded, never-rejecting settlement), this loop keeps the
      // identity check above and the outcome check below. The turn's produce
      // re-schedules exactly the narrowed unit (this identity's recorded
      // payload), never a whole document; its commit waits out that unit's
      // delivery chain so the error check right after reads a settled result.
      const queue = deliveryRetryQueue();
      const release = queue.beginFlush();
      try {
        await queue.submit({
          produce: () => queueParentPayload(currentIdentity, failed.payload),
          commit: () => parentDeliveryRef.current.get(key),
        });
      } finally {
        release();
      }
      if (parentDeliveryErrorRef.current.has(key)) throw parentDeliveryErrorRef.current.get(key);
    }
  }, [getCurrentIdentity, queueParentPayload, resolveFrameIdentityInput]);

  const syncCurrentPhysicalDocument = useCallback((options?: { preserveRuntimeCaches?: boolean }) => {
    const launch = inputRef.current.launchContext;
    if (launch) publishCurrentDocument(launch.layerId, launch.operationId, options);
  }, [publishCurrentDocument]);

  const resetForLaunch = useCallback(() => {
    const previous = previousLaunchRef.current;
    if (previous) livePixelTransactionsRef.current.invalidateLaunch(previous.launchId, previous.layerId);
    const launch = inputRef.current.launchContext;
    previousLaunchRef.current = launch ? { launchId: launch.operationId, layerId: launch.layerId } : null;
    editBuffer.resetForLaunch();
    confirmedFramesRef.current = new Map();
    reference.resetCachedRotoReference();
    if (launch) publishCurrentDocument(launch.layerId, launch.operationId);
  }, [editBuffer, publishCurrentDocument, reference.resetCachedRotoReference]);

  // 52.2-15 (D-16, sensitivity-map row 2): the flush pipeline's queue port. The
  // forced drain opens the capture gate and settles the gesture's queued
  // captures before the pipeline runs its caller steps; the interrupt cancels
  // the live produce/commit turns, so a cancelled capture never commits.
  const drainLivePixelQueue = useCallback(async (): Promise<void> => {
    await livePixelTransactionsRef.current.flush();
  }, []);
  const interruptLivePixels = useCallback((): void => {
    livePixelTransactionsRef.current.interrupt();
  }, []);

  return {
    editBuffer,
    confirmedFramesRef,
    reference,
    upsertCachedFrame,
    captureLivePixels,
    invalidateLivePixels,
    snapshotLivePixels,
    hasPendingLivePixelsForFrame,
    flushLivePixels,
    drainLivePixelQueue,
    interruptLivePixels,
    hasPendingLivePixels: () => livePixelTransactionsRef.current.hasPending() || parentDeliveryRef.current.size > 0 || parentDeliveryErrorRef.current.size > 0,
    removeCachedFrame,
    clearCurrentFrame,
    forceClearFrame,
    syncCurrentPhysicalDocument,
    resetForLaunch,
  };
}
