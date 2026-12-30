import { testPngBytes, testWebpBytes } from '../../../testUtils/testWebpBytes';
import { describe, expect, it, vi } from 'vitest';
import type { PhysicPaintRotoPhysicalRenderSource } from '../roto/physicsPaintRotoPhysicalModel';
import {
  createRotoReferenceLoader,
  findCachedRotoDisplayFrame,
  findCachedRotoReferenceFrame,
  getFrameBlobUrl,
  physicalSourceKeyPayloadFrame,
  type RotoReferenceEngine,
  type RotoReferenceFrame,
} from './useRotoReferenceController';

const frame = (appFrame: number, source: 'real-key' | 'generated-interpolation', bytes = testWebpBytes(`data:${appFrame}`)): RotoReferenceFrame => ({ appFrame, frameIndex: appFrame, source, bytes });

/** Last recorded call of a spy (Array.prototype.at is outside the TS lib target). */
const lastCall = (calls: readonly (readonly unknown[])[]): readonly unknown[] | undefined => calls[calls.length - 1];

/** Minimal valid PNG data URL (real signature bytes) for canonical render sources. */
const pngDataUrl = (label: string) => testWebpBytes(label);

function createEngine(): RotoReferenceEngine {
  return {
    setBgMode: vi.fn(),
    clear: vi.fn(),
    setPreviewBaseImageUrl: vi.fn(),
    clearPreviewBaseImage: vi.fn(),
    resetBackground: vi.fn(),
    getAppliedPreviewBaseDataUrl: vi.fn(() => null),
    getAppliedPreviewBaseAppFrame: vi.fn(() => null),
    getAppliedPreviewBaseExplicit: vi.fn(() => false),
    getAppliedPreviewBaseGeneration: vi.fn(() => null),
    getAppliedPreviewBaseContentToken: vi.fn(() => null),
  };
}

/** Engine in the post-completion state: the reconcile settled the ACCEPTED
 * (full) render for an appFrame at an EXPLICIT session-monotonic generation. */
function createSettledCompletionEngine(appFrame: number, appliedDataUrl: string, appliedGeneration = 7) {
  const engine = createEngine();
  engine.getAppliedPreviewBaseDataUrl = () => appliedDataUrl;
  engine.getAppliedPreviewBaseGeneration = () => appliedGeneration;
  engine.getAppliedPreviewBaseAppFrame = () => appFrame;
  engine.getAppliedPreviewBaseExplicit = () => true;
  return engine;
}

describe('Roto reference controller', () => {
  it('resolves cached frames through the exact physical cell: generated, real, dirty preview fallback, then null', () => {
    const generatedSource = {
      kind: 'generated' as const,
      layerId: 'layer-1',
      appFrame: 4,
      leftKeyId: 'key-1',
      rightKeyId: 'key-9',
      interpolationMode: 'duplicate' as const,
      contentRevision: 'rev-1',
      cacheRevision: 'rev-1:generated:duplicate:key-1:key-9:4',
      renderedFrame: { frameIndex: 0, appFrame: 4, bytes: pngDataUrl('generated') },
    };
    const realSource = {
      kind: 'real' as const,
      layerId: 'layer-1',
      appFrame: 4,
      keyId: 'key-4',
      contentRevision: 'rev-1',
      cacheRevision: 'rev-1:real:key-4',
      renderedFrame: { frameIndex: 0, appFrame: 4, bytes: pngDataUrl('real') },
    };

    // A current generated physical source resolves to the derived output at the exact appFrame.
    expect(findCachedRotoDisplayFrame(4, { getPhysicalRenderSource: () => generatedSource })).toMatchObject({
      appFrame: 4,
      bytes: generatedSource.renderedFrame.bytes,
      contentRevision: 'rev-1',
      cacheRevision: 'rev-1:generated:duplicate:key-1:key-9:4',
    });

    // A real physical source resolves with its stable key identity.
    expect(findCachedRotoDisplayFrame(4, { getPhysicalRenderSource: () => realSource, dirtyFrames: new Set() })).toMatchObject({
      appFrame: 4,
      keyId: 'key-4',
      contentRevision: 'rev-1',
    });

    // A dirty real key serves its matching live preview only when key identity and revision agree.
    const matchingPreview = { appFrame: 4, frameIndex: 0, bytes: testWebpBytes('data:preview'), keyId: 'key-4', contentRevision: 'rev-1' };
    expect(findCachedRotoDisplayFrame(4, {
      getPhysicalRenderSource: () => realSource,
      previewFrames: new Map([[4, matchingPreview]]),
      dirtyFrames: new Set([4]),
    })).toBe(matchingPreview);
    const stalePreview = { appFrame: 4, frameIndex: 0, bytes: testWebpBytes('data:stale'), keyId: 'key-other', contentRevision: 'rev-1' };
    expect(findCachedRotoDisplayFrame(4, {
      getPhysicalRenderSource: () => realSource,
      previewFrames: new Map([[4, stalePreview]]),
      dirtyFrames: new Set([4]),
    })).toMatchObject({ appFrame: 4, keyId: 'key-4', bytes: realSource.renderedFrame.bytes });

    // A stale generated source (revision mismatch) resolves to null, never to a generic store fallback.
    expect(findCachedRotoDisplayFrame(4, {
      getPhysicalRenderSource: () => ({ ...generatedSource, cacheRevision: 'rev-0:generated:duplicate:key-1:key-9:4' }),
      getFrame: () => frame(4, 'real-key', testWebpBytes('generic')),
    })).toBeNull();

    const linkedGeneratedSource = {
      ...generatedSource,
      appFrame: 18,
      sourceCycleId: '5:key-1|5:key-9',
      cycleOffset: 4,
      cacheRevision: 'rev-1:linked-generated:duplicate:5:key-1|5:key-9:key-1:key-9:4',
      renderedFrame: { ...generatedSource.renderedFrame, appFrame: 18 },
    };
    expect(findCachedRotoDisplayFrame(18, { getPhysicalRenderSource: () => linkedGeneratedSource })).toMatchObject({
      appFrame: 18,
      bytes: generatedSource.renderedFrame.bytes,
      cacheRevision: linkedGeneratedSource.cacheRevision,
    });
    for (const malformed of [
      { ...linkedGeneratedSource, sourceCycleId: undefined },
      { ...linkedGeneratedSource, cycleOffset: -1 },
      { ...linkedGeneratedSource, cacheRevision: 'rev-1:linked-generated:duplicate:key-1:key-9:4' },
      { ...linkedGeneratedSource, renderedFrame: { ...linkedGeneratedSource.renderedFrame, appFrame: 4 } },
    ]) {
      expect(findCachedRotoDisplayFrame(18, { getPhysicalRenderSource: () => malformed })).toBeNull();
    }

    // Without a physical source there is no generic-store fallback.
    expect(findCachedRotoReferenceFrame(4, {
      getPhysicalRenderSource: () => null,
      getRotoFrame: () => frame(4, 'real-key', testWebpBytes('launch-real')),
      getFrame: () => frame(4, 'real-key', testWebpBytes('generic')),
    })).toBeNull();
  });

  it('refuses a dirty frame with no cached bytes, restores a dirty frame that has cache, then loads a clean base', () => {
    // 261003-erase-uat (C): navigation engine.clear()'s first, so a dirty key
    // WITH cached bytes must restore that cache (the wipe) and keep dirty —
    // refusing would leave bare paper. A dirty key with NOTHING cached still
    // refuses and preserves whatever repaint base is on screen.
    const engine = createEngine();
    const dirtyFrames = new Set([4]);
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const syncPending = vi.fn();
    const setApplyMessage = vi.fn();
    const cached = frame(4, 'real-key');
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts: new Map([[4, 1]]),
      getReferenceFrame: () => cached,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending,
      setApplyMessage,
    });

    // Nothing cached → refuse, preserve the repaint base, never clear.
    const emptyLoader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts: new Map([[4, 1]]),
      getReferenceFrame: () => null,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending,
      setApplyMessage,
    });
    expect(emptyLoader.load(4, engine)).toBe(false);
    expect(setRepaintBaseFrame).toHaveBeenLastCalledWith(expect.any(Function));
    const preserveCurrent = setRepaintBaseFrame.mock.calls[setRepaintBaseFrame.mock.calls.length - 1]?.[0] as (value: RotoReferenceFrame | null) => RotoReferenceFrame | null;
    expect(preserveCurrent(frame(4, 'real-key', testWebpBytes('old')))).toMatchObject({ bytes: testWebpBytes('old') });
    expect(engine.clear).not.toHaveBeenCalled();

    // Cached bytes exist on a dirty key → restore them, keep dirty, no syncPending.
    expect(loader.load(4, engine)).toBe(true);
    expect(dirtyFrames.has(4)).toBe(true);
    expect(engine.clear).toHaveBeenCalledTimes(1);
    expect(engine.setPreviewBaseImageUrl).toHaveBeenCalledWith(getFrameBlobUrl(cached.bytes), undefined, 4);
    expect(syncPending).not.toHaveBeenCalled();
    expect(setApplyMessage).toHaveBeenCalledWith('Cache restored at frame 4.');

    // Clean → normal load.
    dirtyFrames.clear();
    expect(loader.load(4, engine)).toBe(true);
    // Water color's cached base rides the DOM reference slot (engine-1's
    // preview base is invisible in aquarelle mode).
    expect(setReferenceUrl).toHaveBeenLastCalledWith(getFrameBlobUrl(cached.bytes));
    expect(setRepaintBaseFrame).toHaveBeenLastCalledWith(cached);
    expect(engine.setBgMode).toHaveBeenCalledWith('white');
    expect(engine.clear).toHaveBeenCalledTimes(2);
    expect(engine.setPreviewBaseImageUrl).toHaveBeenLastCalledWith(getFrameBlobUrl(cached.bytes), undefined, 4);
    expect(syncPending).toHaveBeenCalledTimes(1);
    expect(setApplyMessage).toHaveBeenCalledWith('Cache loaded at frame 4. Add paint to update this key.');
  });

  it('keeps the visible base when a dirty frame refuses for lack of bytes — same frame only', () => {
    const dirtyFrames = new Set([4]);
    const setReferenceUrl = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts: new Map([[4, 1]]),
      getReferenceFrame: () => null,
      setReferenceUrl,
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
    });

    // The engine still shows frame 4's applied base: a new stroke just made the
    // frame dirty, so the refusal must NOT wipe the old paint off the screen.
    expect(loader.load(4, createSettledCompletionEngine(4, 'data:frame4'))).toBe(false);
    expect(setReferenceUrl).toHaveBeenLastCalledWith('data:frame4');

    // Different frame on the engine: preserving it would leak another frame's
    // paint through the watercolor base slot.
    expect(loader.load(4, createSettledCompletionEngine(3, 'data:frame3'))).toBe(false);
    expect(setReferenceUrl).toHaveBeenLastCalledWith(null);
  });

  it('replaces rejected dirty pixels with one explicitly accepted physical base', () => {
    const engine = createEngine();
    const dirtyFrames = new Set([4]);
    const liveOverlayActionCounts = new Map([[4, 2]]);
    const accepted = frame(4, 'real-key', testWebpBytes('data:accepted'));
    const syncPending = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts,
      getReferenceFrame: () => accepted,
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending,
      setApplyMessage: vi.fn(),
      replaceDirtyFrame: true,
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(dirtyFrames.has(4)).toBe(false);
    expect(liveOverlayActionCounts.has(4)).toBe(false);
    expect(engine.clear).toHaveBeenCalledOnce();
    expect(engine.setPreviewBaseImageUrl).toHaveBeenCalledWith(getFrameBlobUrl(accepted.bytes), undefined, 4);
    expect(syncPending).toHaveBeenCalledOnce();
  });

  it('clears the preview base and resets background when no cached frame exists', () => {
    const engine = createEngine();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'transparent',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => null,
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
    });

    expect(loader.load(8, engine)).toBe(false);
    expect(engine.setBgMode).toHaveBeenCalledWith('transparent');
    expect(engine.clear).toHaveBeenCalledTimes(1);
    expect(engine.clearPreviewBaseImage).toHaveBeenCalledTimes(1);
    expect(engine.resetBackground).toHaveBeenCalledTimes(1);
  });

  // 260925-iy6 UAT round 8 ("last stroke transparent for some seconds"): an
  // acceptance reload paints bytes that already contain the dry strokes, and
  // the paint is an ASYNC decode. A full clear() wiped dry first, so the baked
  // overlay showed the stale base with an empty dry until the decode landed.
  it('preserves dry across an acceptance swap and fully clears on a plain load', () => {
    const acceptanceEngine = createEngine();
    const acceptance = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set<number>(),
      liveOverlayActionCounts: new Map<number, number>(),
      getReferenceFrame: () => frame(4, 'real-key'),
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      replaceDirtyFrame: true,
      generation: 12,
    });
    expect(acceptance.load(4, acceptanceEngine)).toBe(true);
    expect(acceptanceEngine.clear).toHaveBeenCalledWith(true);

    const plainEngine = createEngine();
    const plain = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set<number>(),
      liveOverlayActionCounts: new Map<number, number>(),
      getReferenceFrame: () => frame(4, 'real-key'),
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
    });
    expect(plain.load(4, plainEngine)).toBe(true);
    expect(plainEngine.clear).toHaveBeenCalledWith(false);
  });

  it('excludes the loop placeholder variant from display/reference content (D-28, audit finding 6)', () => {
    const placeholderSource = {
      kind: 'loop-placeholder' as const,
      layerId: 'layer-1',
      appFrame: 6,
      loopId: 'loop-1',
      placementStart: 2,
      sourceKeyIds: ['key-4', 'missing-1'],
      missingSourceKeyIds: ['missing-1'],
    };

    expect(findCachedRotoDisplayFrame(6, { getPhysicalRenderSource: () => placeholderSource })).toBeNull();
    expect(findCachedRotoReferenceFrame(6, { getPhysicalRenderSource: () => placeholderSource })).toBeNull();
  });

  it('no-ops a late effect-driven reload that would paint a cached PARTIAL over a settled accepted full render (regression-refresh-multi-paint 3rd rejection)', () => {
    // The completion reconcile settled the ACCEPTED (full) render for frame 4
    // at an explicit generation — the engine holds it as the applied preview base.
    const engine = createSettledCompletionEngine(4, 'data:full');

    // The frame-editing effect re-fires ~1s later and reloads frame 4 with NO
    // explicit generation (replaceDirtyFrame=false, no explicitDataUrl). The
    // reference source still resolves the cached PARTIAL first-stroke render.
    const partial = frame(4, 'real-key', testWebpBytes('data:partial'));
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(), // NOT dirty — the loader would normally paint
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => partial,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
    });

    const result = loader.load(4, engine);
    expect(result, 'the stale refresh must not paint').toBe(false);
    expect(engine.setPreviewBaseImageUrl, 'the partial must never reach the engine').not.toHaveBeenCalled();
    expect(engine.clear, 'the settled full render must stay on the canvas (no clear)').not.toHaveBeenCalled();
    expect(engine.setBgMode, 'the settled full render must stay on the canvas (no bgMode swap)').not.toHaveBeenCalled();
    // The reference base is preserved so any later legit load still resolves it.
    expect(setRepaintBaseFrame).toHaveBeenLastCalledWith(expect.any(Function));
    // The visible watercolor base follows the AUTHORITATIVE settled render, not
    // the refused stale partial.
    expect(setReferenceUrl).toHaveBeenLastCalledWith('data:full');
  });

  it('no-ops the pixel-cache fallback retry (replaceDirtyFrame=true) when a completion render already settled for the same frame (regression-refresh-multi-paint 4th rejection)', () => {
    // The completion reconcile settled the ACCEPTED (full) render for frame 20
    // at an explicit generation — the engine holds it as the applied preview base.
    const engine = createSettledCompletionEngine(20, 'data:full');
    // The pixel-cache retry re-fires ~13s after completion: captureLivePixels
    // failed, so it reloads frame 20 with replaceDirtyFrame=true (no explicit
    // generation, no explicitDataUrl). Its cached source still resolves the
    // PARTIAL first-stroke render. This must NOT clobber the settled full render.
    const partial = frame(20, 'real-key', testWebpBytes('data:partial'));
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(), // not dirty: with replaceDirtyFrame the loader would otherwise paint
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => partial,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      replaceDirtyFrame: true,
    });

    const result = loader.load(20, engine);
    expect(result, 'the stale cache-retry must not paint').toBe(false);
    expect(engine.setPreviewBaseImageUrl, 'the partial must never reach the engine').not.toHaveBeenCalled();
    expect(engine.clear, 'the settled full render must stay on the canvas (no clear)').not.toHaveBeenCalled();
    expect(engine.setBgMode, 'the settled full render must stay on the canvas (no bgMode swap)').not.toHaveBeenCalled();
  });

  it('does not block a NEW stroke repaint on a settled frame: the authoritative accept (explicit generation) still paints the new render (regression-refresh-multi-paint safety case)', () => {
    // A completed heavy Action settled the FULL render for frame 4 at gen 7.
    const engine = createSettledCompletionEngine(4, 'data:full-before', 7);
    // The user paints a NEW stroke on frame 4: the frame goes dirty and, once
    // accepted, carries a NEWER render. This is an AUTHORITATIVE repaint — it
    // passes an explicit generation, so the plain-refresh no-op (added for the
    // pixel-cache retry) must NOT swallow it.
    const newRender = frame(4, 'real-key', testWebpBytes('data:full-after-new-stroke'));
    const dirtyFrames = new Set([4]);
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts: new Map([[4, 1]]),
      getReferenceFrame: () => newRender,
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      replaceDirtyFrame: true,
      generation: 8,
    });

    expect(loader.load(4, engine), 'the authoritative new-stroke accept must still repaint').toBe(true);
    expect(engine.setPreviewBaseImageUrl, 'the new render must be painted over the old settled base').toHaveBeenCalledWith(getFrameBlobUrl(newRender.bytes), 8, 4);
    expect(dirtyFrames.has(4), 'the accepted repaint clears the dirty flag').toBe(false);
  });

  it('still paints a plain refresh for a DIFFERENT appFrame than the settled completion render', () => {
    const engine = createSettledCompletionEngine(9, 'data:frame9-full');
    const target = frame(4, 'real-key', testWebpBytes('data:frame4'));
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => target,
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
    });

    expect(loader.load(4, engine), 'a different-frame load is legit navigation/editing').toBe(true);
    expect(engine.setPreviewBaseImageUrl).toHaveBeenCalledWith(getFrameBlobUrl(target.bytes), undefined, 4);
  });

  it('Layer 2: threads the frame CONTENT token into the engine when no explicit generation is passed', () => {
    // regression-refresh-multi-paint Layer 2: a non-explicit loader paint
    // (navigation, frame-editing effect, pixel-cache retry) must carry the
    // frame's CONTENT token so the engine orders paints by CONTENT newness —
    // a stale frame (older content revision) stays inert even though its
    // request is issued later.
    const engine = createEngine();
    const cached = { ...frame(4, 'real-key', testWebpBytes('data:frame4')), contentRevision: 'rev-2' };
    const resolveContentToken = vi.fn((revision: string | null | undefined) => (revision === 'rev-2' ? 42 : 0));
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => cached,
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      resolveContentToken,
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(resolveContentToken).toHaveBeenCalledWith('rev-2');
    expect(
      engine.setPreviewBaseImageUrl,
      'the engine apply seam receives the CONTENT token, not an auto-assigned session generation',
    ).toHaveBeenCalledWith(getFrameBlobUrl(cached.bytes), 42, 4);
  });

  it('Layer 2: the completion reconcile keeps the reconcile explicit-generation path and always paints', () => {
    // The reconcile passes an EXPLICIT content-derived token (the accepted
    // document's token) — never a plain refresh, never swallowed by the no-op.
    const engine = createSettledCompletionEngine(4, 'data:old-full', 7);
    const accepted = { ...frame(4, 'real-key', testWebpBytes('data:new-full')), contentRevision: 'rev-3' };
    const dirtyFrames = new Set([4]);
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts: new Map([[4, 2]]),
      getReferenceFrame: () => accepted,
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      replaceDirtyFrame: true,
      generation: 8,
      resolveContentToken: (revision) => (revision === 'rev-3' ? 8 : 0),
    });

    expect(loader.load(4, engine), 'the completion reconcile always paints').toBe(true);
    expect(engine.setPreviewBaseImageUrl).toHaveBeenCalledWith(getFrameBlobUrl(accepted.bytes), 8, 4);
  });

  it('paints an explicit-generation paint (replaceDirtyFrame) even while a settled render is applied', () => {
    const engine = createSettledCompletionEngine(4, 'data:old-full', 7);
    const accepted = frame(4, 'real-key', testWebpBytes('data:new-full'));
    const dirtyFrames = new Set([4]);
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts: new Map([[4, 2]]),
      getReferenceFrame: () => accepted,
      setReferenceUrl: vi.fn(),
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      replaceDirtyFrame: true,
      generation: 8,
    });

    expect(loader.load(4, engine), 'the completion reconcile always paints').toBe(true);
    expect(dirtyFrames.has(4)).toBe(false);
    expect(engine.setPreviewBaseImageUrl).toHaveBeenCalledWith(getFrameBlobUrl(accepted.bytes), 8, 4);
  });

  it('returns the accepted (full) frame, not a lingering progressive partial, once the accepted render settles', () => {
    const realSource = {
      kind: 'real' as const,
      layerId: 'layer-1',
      appFrame: 4,
      keyId: 'key-4',
      contentRevision: 'rev-1',
      cacheRevision: 'rev-1:real:key-4',
      renderedFrame: { frameIndex: 0, appFrame: 4, bytes: pngDataUrl('full') },
    };
    // A progressive/partial preview captured during generation lingers in the
    // edit buffer. Once the accepted (full) render settles, the reconcile has
    // cleared the dirty flag, so the reference source must resolve the accepted
    // frame — never the partial.
    const partialPreview = { appFrame: 4, frameIndex: 0, bytes: pngDataUrl('partial'), keyId: 'key-4', contentRevision: 'rev-1' };
    expect(findCachedRotoReferenceFrame(4, {
      getPhysicalRenderSource: () => realSource,
      previewFrames: new Map([[4, partialPreview]]),
      dirtyFrames: new Set(), // accepted render settled → frame no longer dirty
    })).toMatchObject({ appFrame: 4, bytes: pngDataUrl('full') });
  });

  it('never-fallback: a future unknown render-source variant is a hard error, never silent content', () => {
    const forged = { kind: 'future-variant', layerId: 'layer-1', appFrame: 7 } as unknown as PhysicPaintRotoPhysicalRenderSource;
    expect(() => findCachedRotoDisplayFrame(7, { getPhysicalRenderSource: () => forged })).toThrow(/Unhandled Roto physical render-source kind/);
  });

  it('accepts a PNG generated (blend) frame with matching contentRevision and rejects on revision mismatch (two-format law)', () => {
    const blendSource = {
      kind: 'generated' as const,
      layerId: 'layer-1',
      appFrame: 4,
      leftKeyId: 'key-1',
      rightKeyId: 'key-9',
      interpolationMode: 'blend' as const,
      contentRevision: 'rev-1',
      cacheRevision: 'rev-1:generated:blend:key-1:key-9:4',
      renderedFrame: { frameIndex: 0, appFrame: 4, bytes: testPngBytes('blend-generated') },
    };

    // A PNG generated frame with matching contentRevision resolves (blend mode
    // derives PNG via canvasToPngBytes — the two-format law, never WebP).
    expect(findCachedRotoDisplayFrame(4, { getPhysicalRenderSource: () => blendSource })).toMatchObject({
      appFrame: 4,
      bytes: testPngBytes('blend-generated'),
      contentRevision: 'rev-1',
      cacheRevision: 'rev-1:generated:blend:key-1:key-9:4',
    });

    // A revision mismatch rejects the PNG generated frame — never a stale display.
    expect(findCachedRotoDisplayFrame(4, {
      getPhysicalRenderSource: () => ({ ...blendSource, cacheRevision: 'rev-0:generated:blend:key-1:key-9:4' }),
    })).toBeNull();
  });

  it('resolves ONE committed base: a placeholder display falls through to the usable key payload (quick 261230-oqo)', () => {
    const engine = createEngine();
    const display: RotoReferenceFrame = { appFrame: 4, frameIndex: 4, source: 'real-key', bytes: new Uint8Array(128), contentRevision: 'rev-display' };
    const payload: RotoReferenceFrame = { appFrame: 4, frameIndex: 0, source: 'real-key', bytes: new Uint8Array(512), keyId: 'key-4', contentRevision: 'rev-9' };
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const resolveContentToken = vi.fn((revision: string | null | undefined) => (revision === 'rev-9' ? 66 : revision === 'rev-display' ? 77 : 0));
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => display,
      getKeyPayloadFrame: () => payload,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      resolveContentToken,
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(lastCall(setReferenceUrl.mock.calls)?.[0]).toBe(getFrameBlobUrl(payload.bytes));
    expect(lastCall(setRepaintBaseFrame.mock.calls)?.[0] === payload).toBe(true);
    expect(resolveContentToken.mock.calls.some(([revision]) => revision === 'rev-9')).toBe(true);
    const painted = lastCall(vi.mocked(engine.setPreviewBaseImageUrl).mock.calls);
    expect(painted?.[0]).toBe(getFrameBlobUrl(payload.bytes));
    expect(painted?.[1]).toBe(66);
    expect(painted?.[2]).toBe(4);
  });

  it('keeps the display frame when it holds usable bytes, even with a different usable key payload (quick 261230-oqo)', () => {
    const engine = createEngine();
    const display: RotoReferenceFrame = { appFrame: 4, frameIndex: 4, source: 'real-key', bytes: new Uint8Array(512).fill(1), contentRevision: 'rev-display' };
    const payload: RotoReferenceFrame = { appFrame: 4, frameIndex: 0, source: 'real-key', bytes: new Uint8Array(1024).fill(2), keyId: 'key-4', contentRevision: 'rev-9' };
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const resolveContentToken = vi.fn((revision: string | null | undefined) => (revision === 'rev-display' ? 77 : revision === 'rev-9' ? 66 : 0));
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => display,
      getKeyPayloadFrame: () => payload,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      resolveContentToken,
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(lastCall(setReferenceUrl.mock.calls)?.[0]).toBe(getFrameBlobUrl(display.bytes));
    expect(lastCall(setRepaintBaseFrame.mock.calls)?.[0] === display).toBe(true);
    expect(resolveContentToken.mock.calls.some(([revision]) => revision === 'rev-display')).toBe(true);
    const painted = lastCall(vi.mocked(engine.setPreviewBaseImageUrl).mock.calls);
    expect(painted?.[0]).toBe(getFrameBlobUrl(display.bytes));
    expect(painted?.[1]).toBe(77);
    expect(painted?.[2]).toBe(4);
  });

  it('without getKeyPayloadFrame the loader behaves as before (quick 261230-oqo)', () => {
    const engine = createEngine();
    const display = frame(4, 'real-key'); // default bytes ≈ 38 — a placeholder by the 256 threshold
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => display,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(lastCall(setReferenceUrl.mock.calls)?.[0]).toBe(getFrameBlobUrl(display.bytes));
    expect(lastCall(setRepaintBaseFrame.mock.calls)?.[0] === display).toBe(true);
    const painted = lastCall(vi.mocked(engine.setPreviewBaseImageUrl).mock.calls);
    expect(painted?.[0]).toBe(getFrameBlobUrl(display.bytes));
    expect(painted?.[1]).toBeUndefined();
    expect(painted?.[2]).toBe(4);

    // A 38-byte display + a 38-byte payload (neither usable) also paints the display as-is.
    const smallPayload = frame(4, 'real-key', testWebpBytes('payload-4'));
    const engine2 = createEngine();
    const setReferenceUrl2 = vi.fn();
    const setRepaintBaseFrame2 = vi.fn();
    const loader2 = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => display,
      getKeyPayloadFrame: () => smallPayload,
      setReferenceUrl: setReferenceUrl2,
      setRepaintBaseFrame: setRepaintBaseFrame2,
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
    });

    expect(loader2.load(4, engine2)).toBe(true);
    expect(lastCall(setReferenceUrl2.mock.calls)?.[0]).toBe(getFrameBlobUrl(display.bytes));
    expect(lastCall(setRepaintBaseFrame2.mock.calls)?.[0] === display).toBe(true);
  });

  it('paints a usable key payload when the display lookup returns null (quick 261230-oqo)', () => {
    const engine = createEngine();
    const payload: RotoReferenceFrame = { appFrame: 4, frameIndex: 0, source: 'real-key', bytes: new Uint8Array(512), keyId: 'key-4', contentRevision: 'rev-9' };
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const setApplyMessage = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => null,
      getKeyPayloadFrame: () => payload,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending: vi.fn(),
      setApplyMessage,
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(lastCall(setReferenceUrl.mock.calls)?.[0]).toBe(getFrameBlobUrl(payload.bytes));
    expect(lastCall(setRepaintBaseFrame.mock.calls)?.[0] === payload).toBe(true);
    // The paint branch ran, not the clear branch.
    expect(engine.clearPreviewBaseImage).not.toHaveBeenCalled();
    expect(engine.resetBackground).not.toHaveBeenCalled();
    expect(engine.clear).toHaveBeenCalledWith(false);
    const painted = lastCall(vi.mocked(engine.setPreviewBaseImageUrl).mock.calls);
    expect(painted?.[0]).toBe(getFrameBlobUrl(payload.bytes));
    expect(painted?.[1]).toBeUndefined();
    expect(painted?.[2]).toBe(4);
    expect(lastCall(setApplyMessage.mock.calls)?.[0]).toBe('Cache loaded at frame 4. Add paint to update this key.');
  });

  it('restores a dirty frame from a usable key payload when the display is a placeholder (quick 261230-oqo)', () => {
    const engine = createEngine();
    const dirtyFrames = new Set([4]);
    const display: RotoReferenceFrame = { appFrame: 4, frameIndex: 4, source: 'real-key', bytes: new Uint8Array(128), contentRevision: 'rev-display' };
    const payload: RotoReferenceFrame = { appFrame: 4, frameIndex: 0, source: 'real-key', bytes: new Uint8Array(512), keyId: 'key-4', contentRevision: 'rev-9' };
    const setReferenceUrl = vi.fn();
    const setApplyMessage = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames,
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => display,
      getKeyPayloadFrame: () => payload,
      setReferenceUrl,
      setRepaintBaseFrame: vi.fn(),
      syncPending: vi.fn(),
      setApplyMessage,
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(lastCall(setReferenceUrl.mock.calls)?.[0]).toBe(getFrameBlobUrl(payload.bytes));
    expect(dirtyFrames.has(4)).toBe(true);
    expect(lastCall(setApplyMessage.mock.calls)?.[0]).toBe('Cache restored at frame 4.');
    const painted = lastCall(vi.mocked(engine.setPreviewBaseImageUrl).mock.calls);
    expect(painted?.[0]).toBe(getFrameBlobUrl(payload.bytes));
    expect(painted?.[1]).toBeUndefined();
    expect(painted?.[2]).toBe(4);
  });

  it('explicitBytes overrides only the painted bytes; the repaint base is the resolved payload (quick 261230-oqo)', () => {
    const engine = createEngine();
    const display: RotoReferenceFrame = { appFrame: 4, frameIndex: 4, source: 'real-key', bytes: new Uint8Array(128), contentRevision: 'rev-display' };
    const payload: RotoReferenceFrame = { appFrame: 4, frameIndex: 0, source: 'real-key', bytes: new Uint8Array(512), keyId: 'key-4', contentRevision: 'rev-9' };
    const explicit = new Uint8Array(300).fill(3);
    const setReferenceUrl = vi.fn();
    const setRepaintBaseFrame = vi.fn();
    const loader = createRotoReferenceLoader({
      getWorkflowMode: () => 'roto',
      getSettingsBackground: () => 'white',
      dirtyFrames: new Set(),
      liveOverlayActionCounts: new Map(),
      getReferenceFrame: () => display,
      getKeyPayloadFrame: () => payload,
      setReferenceUrl,
      setRepaintBaseFrame,
      syncPending: vi.fn(),
      setApplyMessage: vi.fn(),
      explicitBytes: explicit,
    });

    expect(loader.load(4, engine)).toBe(true);
    expect(lastCall(setReferenceUrl.mock.calls)?.[0]).toBe(getFrameBlobUrl(explicit));
    const painted = lastCall(vi.mocked(engine.setPreviewBaseImageUrl).mock.calls);
    expect(painted?.[0]).toBe(getFrameBlobUrl(explicit));
    expect(painted?.[1]).toBeUndefined();
    expect(painted?.[2]).toBe(4);
    expect(lastCall(setRepaintBaseFrame.mock.calls)?.[0] === payload).toBe(true);
  });
});

describe('physicalSourceKeyPayloadFrame (quick 261230-oqo)', () => {
  const realSource = {
    kind: 'real' as const,
    layerId: 'layer-1',
    appFrame: 4,
    keyId: 'key-4',
    contentRevision: 'rev-1',
    cacheRevision: 'rev-1:real:key-4',
    renderedFrame: { frameIndex: 0, appFrame: 4, bytes: new Uint8Array(512) },
  };
  const generatedSource = {
    kind: 'generated' as const,
    layerId: 'layer-1',
    appFrame: 4,
    leftKeyId: 'key-1',
    rightKeyId: 'key-9',
    interpolationMode: 'duplicate' as const,
    contentRevision: 'rev-1',
    cacheRevision: 'rev-1:generated:duplicate:key-1:key-9:4',
    renderedFrame: { frameIndex: 0, appFrame: 4, bytes: new Uint8Array(512) },
  };
  const loopPlaceholderSource = {
    kind: 'loop-placeholder' as const,
    layerId: 'layer-1',
    appFrame: 6,
    loopId: 'loop-1',
    placementStart: 2,
    sourceKeyIds: ['key-4', 'missing-1'],
    missingSourceKeyIds: ['missing-1'],
  };

  it('projects a real source with its key identity', () => {
    const projected = physicalSourceKeyPayloadFrame(realSource);
    expect(projected?.appFrame).toBe(4);
    expect(projected?.keyId).toBe('key-4');
    expect(projected?.contentRevision).toBe('rev-1');
    expect(projected?.cacheRevision).toBe('rev-1:real:key-4');
    expect(projected?.bytes).toBe(realSource.renderedFrame.bytes);
  });

  it('projects a generated source without a keyId key', () => {
    const projected = physicalSourceKeyPayloadFrame(generatedSource);
    expect(projected?.appFrame).toBe(4);
    expect(projected?.contentRevision).toBe('rev-1');
    expect(projected?.cacheRevision).toBe(generatedSource.cacheRevision);
    expect(projected?.bytes).toBe(generatedSource.renderedFrame.bytes);
    expect(projected === null).toBe(false);
    expect('keyId' in (projected as RotoReferenceFrame)).toBe(false);
  });

  it('rejects the loop placeholder and null', () => {
    expect(physicalSourceKeyPayloadFrame(loopPlaceholderSource)).toBeNull();
    expect(physicalSourceKeyPayloadFrame(null)).toBeNull();
  });

  it('throws on an unknown render-source kind', () => {
    const forged = { kind: 'future-variant', layerId: 'layer-1', appFrame: 7 } as unknown as PhysicPaintRotoPhysicalRenderSource;
    expect(() => physicalSourceKeyPayloadFrame(forged)).toThrow(/Unhandled Roto physical render-source kind/);
  });
});
