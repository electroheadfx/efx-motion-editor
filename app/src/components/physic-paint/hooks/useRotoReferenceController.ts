import { useCallback, useRef, useState } from 'preact/hooks';
import type { BgMode } from '../types/paintCore';
import type { RotoPreviewBasePort } from '../roto/rotoCoordinatorPorts';
import type { PaperTexture } from '../../../efx-paint/document/efxPaintDocument';
import type { PhysicPaintRenderedFrame } from '../../../types/physicPaint';
import type { PhysicPaintRotoPhysicalRenderableSource, PhysicPaintRotoPhysicalRenderSource } from '../roto/physicsPaintRotoPhysicalModel';
import { buildFrameBytesToken, isPngBytes, isWebpBytes } from '../../../types/physicPaint';
import type { PhysicsPaintWorkflowMode } from '../view/physicsPaintWorkflowPresentation';
import { resolveAquarelleBaseFrame } from '../roto/aquarelleFrameBytes';

/**
 * 52.1 (D-06): memoized bytes → Blob URL for the preview-base paint. The
 * engine's preview-base API takes a URL; the same bytes always resolve to
 * the SAME URL so the completion guard's URL comparison stays identity-stable.
 * Absorbed by the LRU in Plan 04.
 */
const _frameBlobUrlCache = new Map<string, string>();
export function getFrameBlobUrl(bytes: Uint8Array | null | undefined): string {
  // studio-realm-divergence (nature: defensive guard): a frame record whose
  // byte carrier never materialized (a media ref, or a capture that settled
  // without bytes) reaches the reconcile as `undefined`, and
  // `buildFrameBytesToken` does `bytes.subarray` unconditionally —
  // "TypeError: undefined is not an object (evaluating 'bytes.subarray')".
  // Same failing path, no crash: return '' and let the caller skip the paint.
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) return '';
  const token = buildFrameBytesToken(bytes);
  const cached = _frameBlobUrlCache.get(token);
  if (cached) return cached;
  const url = URL.createObjectURL(new Blob([bytes.slice()], { type: 'image/webp' }));
  _frameBlobUrlCache.set(token, url);
  return url;
}

export type RotoReferenceFrame = PhysicPaintRenderedFrame & {
  readonly keyId?: string;
  readonly contentRevision?: string;
  readonly cacheRevision?: string;
};

/**
 * The preview base is APP-OWNED after engine-1 removal: the cached key's paint
 * is `cachedRotoReferenceUrl` (rendered by `AquarelleCachedBaseLayer`) plus
 * `cachedRotoRepaintBaseFrame`. `RotoPreviewBasePort` keeps the exact member
 * shape the loader below was written against, so the dirty-refusal /
 * plain-refresh / explicit-generation ordering is preserved verbatim.
 */
export type RotoReferenceEngine = RotoPreviewBasePort;

interface RotoPhysicalLookupInput<Frame extends RotoReferenceFrame> {
  getPhysicalRenderSource?: (appFrame: number) => PhysicPaintRotoPhysicalRenderSource | null;
  previewFrames?: ReadonlyMap<number, Frame>;
  dirtyFrames?: ReadonlySet<number>;
  /** Type-only legacy regression inputs; production lookup ignores them. */
  cachedRotoFrames?: readonly Frame[];
  confirmedFrames?: ReadonlyMap<number, Frame>;
  getRotoFrame?: (appFrame: number) => Frame | null;
  getFrame?: (appFrame: number) => Frame | null;
}

function projectPhysicalSource<Frame extends RotoReferenceFrame>(source: PhysicPaintRotoPhysicalRenderableSource): Frame {
  return {
    ...source.renderedFrame,
    appFrame: source.appFrame,
    ...(source.kind === 'real' ? { keyId: source.keyId } : {}),
    contentRevision: source.contentRevision,
    cacheRevision: source.cacheRevision,
  } as Frame;
}

/**
 * quick 261230-oqo: the key's committed payload frame — the same source
 * `aquarelleKeyPayloadRef` reads (PhysicsPaintStudio.tsx L8799-8814):
 * loop-placeholder rejected, NO generated-staleness filter (the capture pin
 * has none either — the payload IS the committed pixels).
 */
export function physicalSourceKeyPayloadFrame<Frame extends RotoReferenceFrame>(
  source: PhysicPaintRotoPhysicalRenderSource | null,
): Frame | null {
  if (!source || source.kind === 'loop-placeholder') return null;
  switch (source.kind) {
    case 'real':
    case 'generated':
      return projectPhysicalSource<Frame>(source);
    default: {
      const exhaustive: never = source;
      throw new Error(`Unhandled Roto physical render-source kind: ${JSON.stringify(exhaustive)}`);
    }
  }
}

function isCurrentGeneratedPngSource(source: PhysicPaintRotoPhysicalRenderableSource): boolean {
  if (source.kind !== 'generated') return true;
  const hasSourceCycleId = typeof source.sourceCycleId === 'string';
  const hasCycleOffset = source.cycleOffset !== undefined;
  if (hasSourceCycleId !== hasCycleOffset) return false;
  const expectedCacheRevision = hasSourceCycleId
    ? source.sourceCycleId.length > 0
      && Number.isInteger(source.cycleOffset)
      && source.cycleOffset! >= 0
      ? `${source.contentRevision}:linked-generated:${source.interpolationMode}:${source.sourceCycleId}:${source.leftKeyId}:${source.rightKeyId}:${source.cycleOffset}`
      : null
    : `${source.contentRevision}:generated:${source.interpolationMode}:${source.leftKeyId}:${source.rightKeyId}:${source.appFrame}`;
  return expectedCacheRevision !== null
    && source.renderedFrame.appFrame === source.appFrame
    && source.cacheRevision === expectedCacheRevision
    // Two-format law: generated frames are WebP (duplicate mode copies the
    // real key's VP8L bytes) or PNG (blend mode derives via canvasToPngBytes).
    // Both are display-only; neither reaches real-key validation or persistence.
    && (isWebpBytes(source.renderedFrame.bytes) || isPngBytes(source.renderedFrame.bytes));
}

function findAcceptedRotoPhysicalFrame<Frame extends RotoReferenceFrame>(appFrame: number, input: RotoPhysicalLookupInput<Frame>): Frame | null {
  const source = input.getPhysicalRenderSource?.(appFrame) ?? null;
  if (!source) return null;
  switch (source.kind) {
    case 'loop-placeholder':
      return null;
    case 'real':
    case 'generated':
      break;
    default: {
      const exhaustive: never = source;
      throw new Error(`Unhandled Roto physical render-source kind: ${JSON.stringify(exhaustive)}`);
    }
  }
  return isCurrentGeneratedPngSource(source) ? projectPhysicalSource<Frame>(source) : null;
}

/** Exact physical-cell lookup. No generic frame or neighboring-key fallback. */
export function findCachedRotoDisplayFrame<Frame extends RotoReferenceFrame>(appFrame: number, input: RotoPhysicalLookupInput<Frame>): Frame | null {
  const accepted = findAcceptedRotoPhysicalFrame(appFrame, input);
  if (!accepted) return null;
  if (accepted.keyId !== undefined && input.dirtyFrames?.has(appFrame)) {
    const preview = input.previewFrames?.get(appFrame);
    if (preview?.appFrame === appFrame
      && preview.keyId === accepted.keyId
      && preview.contentRevision === accepted.contentRevision) return preview;
  }
  return accepted;
}

export function findCachedRotoReferenceFrame<Frame extends RotoReferenceFrame>(appFrame: number, input: RotoPhysicalLookupInput<Frame>): Frame | null {
  return findCachedRotoDisplayFrame(appFrame, input);
}

export function findAcceptedRotoReferenceFrame<Frame extends RotoReferenceFrame>(appFrame: number, input: RotoPhysicalLookupInput<Frame>): Frame | null {
  return findAcceptedRotoPhysicalFrame(appFrame, input);
}

export interface RotoReferenceLoaderInput<Frame extends RotoReferenceFrame> {
  getWorkflowMode: () => PhysicsPaintWorkflowMode;
  getSettingsBackground: () => BgMode | PaperTexture;
  dirtyFrames: Set<number>;
  liveOverlayActionCounts: Map<number, number>;
  getReferenceFrame: (appFrame: number) => Frame | null;
  setReferenceUrl: (value: string | null) => void;
  setRepaintBaseFrame: (value: Frame | null | ((current: Frame | null) => Frame | null)) => void;
  syncPending: () => void;
  setApplyMessage: (message: string) => void;
  replaceDirtyFrame?: boolean;
  /** regression-refresh-multi-paint: monotonic generation token carried by the
   * preview-base paint — the engine's apply seam uses it to no-op stale writes. */
  generation?: number;
  /** regression-refresh-multi-paint Layer 2: resolve the CONTENT token of a
   * content revision (monotonic, content-derived). When NO explicit `generation`
   * is passed, the loader threads the frame's CONTENT token into the engine so
   * the preview-base seam orders paints by CONTENT newness — a stale frame
   * (older content revision) stays inert even though its request is issued
   * later. This replaces the content-agnostic auto-assignment fallback for every
   * loader paint (navigation, frame-editing effect, pixel-cache retry). */
  resolveContentToken?: (contentRevision: string | null | undefined) => number;
  /** Overrides the bytes painted by this load. Used by the completion guard's
   * repair so it re-applies ONLY the intended (newest) image — never whatever
   * the frame lookup happens to resolve to at repair time. */
  explicitBytes?: Uint8Array | null;
  /** quick 261230-oqo: the key's committed payload frame for the resolved base;
   * a ≤256-byte placeholder display must not blank the live underlay while the
   * capture merges the key payload (Studio pale, editor cache denser). */
  getKeyPayloadFrame?: (appFrame: number) => Frame | null;
}

export function createRotoReferenceLoader<Frame extends RotoReferenceFrame>(input: RotoReferenceLoaderInput<Frame>) {
  const load = (appFrame: number, engine: RotoReferenceEngine | null): boolean => {
    if (!engine || input.getWorkflowMode() !== 'roto') {
      input.setReferenceUrl(null);
      input.setRepaintBaseFrame(null);
      return false;
    }
    const isDirtyRefusal = input.dirtyFrames.has(appFrame) && !input.replaceDirtyFrame;
    const cachedFrame = input.getReferenceFrame(appFrame);
    const baseFrame = resolveAquarelleBaseFrame(cachedFrame, input.getKeyPayloadFrame?.(appFrame) ?? null);
    const paintBytes = input.explicitBytes ?? baseFrame?.bytes ?? null;
    // 261003-erase-uat (C): a dirty key with NO cached bytes still refuses (nothing
    // to show). A dirty key WITH cached bytes falls through and paints them —
    // navigation already engine.clear()'d, so the cache is the best surviving
    // representation and refusing would leave bare paper (the wipe).
    if (isDirtyRefusal && !paintBytes) {
      // Refusing means "leave what is on screen", which includes the visible
      // watercolor base. Clearing it here made a cached key's old paint vanish
      // the moment a new stroke marked the frame dirty (it reappeared on the
      // next clean frame-enter). Preserve it ONLY when the engine's applied
      // base belongs to THIS frame — otherwise a frame change would leak the
      // previous frame's paint.
      const appliedFrame = engine?.getAppliedPreviewBaseAppFrame?.() ?? null;
      const appliedUrl = engine?.getAppliedPreviewBaseDataUrl?.() ?? null;
      input.setReferenceUrl(appliedFrame === appFrame && appliedUrl !== null ? appliedUrl : null);
      input.setRepaintBaseFrame((current) => current?.appFrame === appFrame ? current : null);
      return false;
    }
    // regression-refresh-multi-paint (3rd+4th rejection): a PLAIN effect-driven
    // reload — no explicit generation AND no explicitDataUrl, REGARDLESS of
    // replaceDirtyFrame — must never clobber a completion-settled preview base.
    // The reconcile paints the ACCEPTED (full) render for this appFrame at an
    // EXPLICIT session-monotonic generation; a later reload with no explicit
    // generation (the frame-editing effect, or the pixel-cache fallback retry
    // with replaceDirtyFrame=true) lets the engine auto-assign a generation ABOVE
    // the explicit one (issue-monotonic but content-agnostic) and would paint a
    // stale cached PARTIAL render over the settled full render. replaceDirtyFrame
    // is NOT a mark of authoritativeness — every authoritative repaint already
    // passes an explicit generation (reconcile) or clears the base first
    // (navigation). When the engine already holds an EXPLICIT paint for THIS
    // appFrame, a plain refresh is redundant or stale — it must NOT re-issue a
    // paint. Navigation/editing legitimately supersede by calling
    // clearPreviewBaseImage first (applied dataUrl becomes null) or by painting a
    // DIFFERENT appFrame — both escape this guard.
    const appliedDataUrl = engine.getAppliedPreviewBaseDataUrl?.() ?? null;
    const appliedAppFrame = engine.getAppliedPreviewBaseAppFrame?.() ?? null;
    const appliedExplicit = engine.getAppliedPreviewBaseExplicit?.() ?? false;
    const isPlainRefresh = input.generation === undefined && input.explicitBytes === undefined;
    if (
      isPlainRefresh
      && appliedExplicit
      && appliedAppFrame === appFrame
      && appliedDataUrl !== null
      && paintBytes !== null
    ) {
      // Keep the visible watercolor base on the AUTHORITATIVE applied render
      // (the settled completion), never the stale refresh that was refused.
      input.setReferenceUrl(appliedDataUrl);
      input.setRepaintBaseFrame((current) => current?.appFrame === appFrame ? current : null);
      return false;
    }
    // regression-refresh-multi-paint Layer 2: the token threaded into the
    // engine is the frame's CONTENT token unless the caller passed an explicit
    // generation (the completion reconcile / guard repair). Content-derived
    // ordering is what makes a stale frame (older revision) inert: its paint
    // carries an OLDER token than the settled accepted render and the engine
    // drops it — even though the request is issued later.
    const paintContentToken = input.generation !== undefined
      ? input.generation
      : input.resolveContentToken?.(baseFrame?.contentRevision);
    // The engine preview base is invisible in Water color (engine-1's surface
    // is opacity:0 while the aquarelle layer is up), so the cached payload must
    // ALSO ride the DOM reference slot. The Studio renders it as a multiply
    // base under the live aquarelle canvas. Brush keeps painting the preview
    // base only (the URL is not rendered in that mode).
    input.setReferenceUrl(paintBytes && paintBytes.length > 0 ? getFrameBlobUrl(paintBytes) : null);
    input.setRepaintBaseFrame(baseFrame);
    const settingsBg = input.getSettingsBackground();
    engine.setBgMode(
      settingsBg === 'transparent' || settingsBg === 'white' || settingsBg === 'canvas1' || settingsBg === 'canvas2' || settingsBg === 'canvas3' || settingsBg === 'photo'
        ? settingsBg
        : 'transparent',
    );
    if (paintBytes) {
      // Acceptance reloads (an explicit generation — the completion reconcile /
      // guard repair) paint bytes that ALREADY contain the dry strokes. Wiping
      // dry before the async decode lands made the last stroke disappear for
      // the whole decode ("transparent for some seconds"). Preserve dry across
      // the swap; the engine drops it atomically when the new base paints.
      engine.clear(input.generation !== undefined);
      engine.setPreviewBaseImageUrl(getFrameBlobUrl(paintBytes), paintContentToken, appFrame);
      if (isDirtyRefusal) {
        // Keep dirty — a later capture commit can still clear it. Do not
        // syncPending: nothing about the dirty set changed.
        input.setApplyMessage(`Cache restored at frame ${appFrame}.`);
      } else {
        const wasDirty = input.dirtyFrames.delete(appFrame);
        const hadLiveOverlay = input.liveOverlayActionCounts.delete(appFrame);
        if (wasDirty || hadLiveOverlay) input.syncPending();
        input.setApplyMessage(`Cache loaded at frame ${appFrame}. Add paint to update this key.`);
      }
    } else {
      engine.clear();
      engine.clearPreviewBaseImage();
      engine.resetBackground();
    }
    return Boolean(cachedFrame || paintBytes);
  };

  return { load };
}

export interface UseRotoReferenceControllerInput<Frame extends RotoReferenceFrame> {
  workflowMode: PhysicsPaintWorkflowMode;
  /** 56-05 (PAPER-01): selector segments + Studio paper library textures. */
  settingsBackground: BgMode | PaperTexture;
  /** Wipe the live sheet (the app-owned `RotoCanvasPort.clear`). */
  clearLiveSheet?: () => void;
  getPhysicalRenderSource: (appFrame: number) => PhysicPaintRotoPhysicalRenderSource | null;
  getPreviewFrames: () => ReadonlyMap<number, Frame>;
  getDirtyFrames: () => Set<number>;
  getLiveOverlayActionCounts: () => Map<number, number>;
  syncPending: () => void;
  setApplyMessage: (message: string) => void;
  /** regression-refresh-multi-paint Layer 2: resolve the CONTENT token of a
   * content revision. Forwarded into every loader load so non-explicit paints
   * (navigation, frame-editing effect, pixel-cache retry) are ordered by
   * CONTENT newness rather than issue/session order. */
  resolveContentToken?: (contentRevision: string | null | undefined) => number;
}

export function useRotoReferenceController<Frame extends RotoReferenceFrame>(input: UseRotoReferenceControllerInput<Frame>) {
  const [cachedRotoReferenceUrl, setCachedRotoReferenceUrl] = useState<string | null>(null);
  const [cachedRotoRepaintBaseFrame, setCachedRotoRepaintBaseFrame] = useState<Frame | null>(null);
  const inputRef = useRef(input);
  const explicitRestorationRef = useRef<{ appFrame: number; frame: Frame | null } | null>(null);
  inputRef.current = input;
  // Render-mirrored refs: the loader reads the APPLIED paint synchronously, so
  // it must never read a stale preact state value.
  const referenceUrlRef = useRef(cachedRotoReferenceUrl);
  referenceUrlRef.current = cachedRotoReferenceUrl;
  const repaintBaseRef = useRef(cachedRotoRepaintBaseFrame);
  repaintBaseRef.current = cachedRotoRepaintBaseFrame;
  const explicitAppliedRef = useRef(false);
  const appliedTokenRef = useRef<number | null>(null);
  const applyReferenceUrl = useCallback((value: string | null) => {
    // Clearing the base clears the applied-origin bits with it — the plain
    // refresh guard must never see an explicit paint after a navigation wipe.
    if (value === null) {
      explicitAppliedRef.current = false;
      appliedTokenRef.current = null;
    }
    setCachedRotoReferenceUrl(value);
  }, []);
  const getLookup = () => ({
    getPhysicalRenderSource: inputRef.current.getPhysicalRenderSource,
    previewFrames: inputRef.current.getPreviewFrames(),
    dirtyFrames: inputRef.current.getDirtyFrames(),
  });
  const findDisplayFrame = useCallback((appFrame: number) => findCachedRotoDisplayFrame(appFrame, getLookup()), []);
  const findReferenceFrame = useCallback((appFrame: number) => findCachedRotoReferenceFrame(appFrame, getLookup()), []);
  const findAcceptedReferenceFrame = useCallback((appFrame: number) => findAcceptedRotoReferenceFrame(appFrame, getLookup()), []);
  const loadCachedRotoReferenceFrame = useCallback((appFrame: number, engine: RotoReferenceEngine | null, refreshedFrame?: Frame | null, replaceDirtyFrame = false, generation?: number, explicitBytes?: Uint8Array | null) => {
    const currentInput = inputRef.current;
    if (refreshedFrame !== undefined) explicitRestorationRef.current = { appFrame, frame: refreshedFrame };
    else if (explicitRestorationRef.current?.appFrame !== appFrame) explicitRestorationRef.current = null;
    const explicitRestoration = explicitRestorationRef.current?.appFrame === appFrame ? explicitRestorationRef.current.frame : undefined;
    return createRotoReferenceLoader({
      getWorkflowMode: () => currentInput.workflowMode,
      getSettingsBackground: () => currentInput.settingsBackground,
      dirtyFrames: currentInput.getDirtyFrames(),
      liveOverlayActionCounts: currentInput.getLiveOverlayActionCounts(),
      getReferenceFrame: (frame) => frame === appFrame && explicitRestoration !== undefined
        ? explicitRestoration
        : replaceDirtyFrame
          ? findAcceptedReferenceFrame(frame)
          : findReferenceFrame(frame),
      getKeyPayloadFrame: (frame) => physicalSourceKeyPayloadFrame<Frame>(currentInput.getPhysicalRenderSource(frame)),
      setReferenceUrl: applyReferenceUrl,
      setRepaintBaseFrame: setCachedRotoRepaintBaseFrame,
      syncPending: currentInput.syncPending,
      setApplyMessage: currentInput.setApplyMessage,
      replaceDirtyFrame,
      generation,
      resolveContentToken: currentInput.resolveContentToken,
      explicitBytes,
    }).load(appFrame, engine);
  }, [findAcceptedReferenceFrame, findReferenceFrame, applyReferenceUrl]);
  const clearCachedRotoReferenceUrl = useCallback(() => setCachedRotoReferenceUrl(null), []);
  const resetCachedRotoReference = useCallback(() => {
    setCachedRotoReferenceUrl(null);
    setCachedRotoRepaintBaseFrame(null);
  }, []);

  // ------------------------------------------------------------------
  // APP-OWNED preview base (3.2). Engine-1 kept the cached key's paint in
  // its preview-base layer; watercolor renders it as a DOM multiply layer
  // from `cachedRotoReferenceUrl`, so the "engine" the reference loader
  // talks to is this object over app state.
  //
  // Single source of truth: the rendered URL is `cachedRotoReferenceUrl`
  // (read through a render-mirrored ref) and the applied origin is
  // `cachedRotoRepaintBaseFrame`.
  // ------------------------------------------------------------------
  const clearLiveSheetRef = useRef(input.clearLiveSheet);
  clearLiveSheetRef.current = input.clearLiveSheet;

  const previewBasePortRef = useRef<RotoPreviewBasePort | null>(null);
  if (!previewBasePortRef.current) {
    previewBasePortRef.current = {
      // The Studio fond/paper owns the background; the engine has no mode.
      setBgMode: () => {},
      clear: () => clearLiveSheetRef.current?.(),
      setPreviewBaseImageUrl: (_dataUrl, generation, _appFrame) => {
        explicitAppliedRef.current = generation !== undefined;
        appliedTokenRef.current = generation ?? null;
      },
      clearPreviewBaseImage: () => {
        explicitAppliedRef.current = false;
        appliedTokenRef.current = null;
        setCachedRotoReferenceUrl(null);
      },
      // No engine background to reset — the Studio fond is the background.
      resetBackground: () => {},
      getAppliedPreviewBaseDataUrl: () => referenceUrlRef.current,
      getAppliedPreviewBaseAppFrame: () => repaintBaseRef.current?.appFrame ?? null,
      getAppliedPreviewBaseExplicit: () => explicitAppliedRef.current,
      getAppliedPreviewBaseGeneration: () => appliedTokenRef.current,
      getAppliedPreviewBaseContentToken: () => appliedTokenRef.current,
    };
  }

  return {
    cachedRotoReferenceUrl,
    cachedRotoRepaintBaseFrame,
    setCachedRotoReferenceUrl: applyReferenceUrl,
    setCachedRotoRepaintBaseFrame,
    clearCachedRotoReferenceUrl,
    resetCachedRotoReference,
    findCachedRotoDisplayFrame: findDisplayFrame,
    findCachedRotoReferenceFrame: findReferenceFrame,
    findAcceptedRotoReferenceFrame: findAcceptedReferenceFrame,
    loadCachedRotoReferenceFrame,
    previewBasePort: previewBasePortRef.current,
  };
}
