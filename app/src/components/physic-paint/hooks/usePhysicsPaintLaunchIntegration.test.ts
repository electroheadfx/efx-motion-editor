import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CompletedPaintMutation, PaintStroke } from '../types/paintCore';
import type { PhysicPaintImageLibraryResult, PhysicPaintLaunchContext } from '../../../types/physicPaint';
import type { MceImageRef, MceLibraryImageRef } from '../../../types/project';
import { createEfxPaintDocument, type EfxPaintDocument } from '../../../efx-paint/document/efxPaintDocument';
import { createRotoScriptClipboardController, type RecordedStrokeGroup } from '../roto/physicsPaintRotoScriptClipboard';
import { buildPhysicPaintRotoPhysicalRevision, type PhysicPaintRotoPhysicalDocument } from '../roto/physicsPaintRotoPhysicalModel';
import { prepareRotoPhysicalLaunch } from '../roto/rotoLaunchHydration';
import { recordAquarelleStroke, resetAquarelleRecordState } from '../view/aquarelleRecordState';
import { createPhysicsPaintLaunchReplacementCoordinator, resolveLaunchHydrationContext } from './usePhysicsPaintLaunchIntegration';

// CR-02: Copy reads the CURRENT FRAME's watercolor record, not the session
// ledger, so a copyable frame must be recorded. The registry is module-global.
afterEach(() => { resetAquarelleRecordState(); });

function recordFrameStroke(mutationId: number, playFrame: number): void {
  recordAquarelleStroke(mutationId, {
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
  });
}

function launch(operationId: string, startFrame: number): PhysicPaintLaunchContext {
  return {
    operationId,
    layerId: `layer-${operationId}`,
    startFrame,
    width: 800,
    height: 520,
    fps: 24,
  };
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((settle) => { resolve = settle; });
  return { promise, resolve };
}

function stroke(mutationId: number): PaintStroke {
  return {
    mutationId,
    tool: 'paint',
    points: [{ x: 10, y: 20, p: 0.5, tx: 0, ty: 0, tw: 0, spd: 0 }],
    color: '#123456',
    params: { size: 12, opacity: 100, pressure: 100, waterAmount: 50, dryAmount: 50, edgeDetail: 50, pickup: 50, eraseStrength: 50, antiAlias: 1 },
    timestamp: mutationId,
  };
}

function completion(mutationId: number): CompletedPaintMutation {
  return { kind: 'paint', isEmpty: false, mutationId };
}

describe('Physics Paint launch replacement coordinator', () => {
  it('drains a real accepted Apply before clear/load and retains captured old-destination publication', async () => {
    let strokes = [stroke(1)];
    let nextMutationId = 100;
    let sourceFrame = 4;
    const engine = {
      getStrokes: () => strokes,
      enqueueRecordedStroke: vi.fn((_group: Readonly<RecordedStrokeGroup>) => nextMutationId++),
      setInputLocked: vi.fn(),
    };
    const controller = createRotoScriptClipboardController({
      getEngine: () => engine,
      getSource: () => ({ selectionKind: 'real-key', layerId: 'old-layer', keyId: `key-${sourceFrame}`, appFrame: sourceFrame }),
      getMotion: () => ({ deformation: 0, position: 0 }),
      getPublicationIdentity: () => ({
        operationId: 'old-operation',
        layerId: 'old-layer',
        cachedBase: null,
        background: { background: 'transparent', grainStrength: 0.5 },
      }),
      prepareTarget: async (current) => current.keyId ? { keyId: current.keyId, appFrame: current.appFrame } : null,
    });
    controller.updateEngine(engine);
    recordFrameStroke(1, 4);
    const copying = controller.copyScript();
    controller.observeCompletedMutation(engine, completion(1));
    await expect(copying).resolves.toBe(true);
    sourceFrame = 8;
    controller.updateSource({ selectionKind: 'real-key', layerId: 'old-layer', keyId: 'key-8', appFrame: 8 });
    const applying = controller.applyScript();
    // Let the asynchronous prepareTarget port settle so the Apply is registered
    // as the active operation before the replacement request drains it.
    await Promise.resolve();
    const events: string[] = [];
    const coordinator = createPhysicsPaintLaunchReplacementCoordinator({
      prepareReplacement: () => controller.prepareLaunchReplacement(),
      applyLatest: () => {
        events.push('clear/load');
        controller.completeLaunchReplacement();
      },
    });

    coordinator.request(launch('replacement', 12));
    await Promise.resolve();
    expect(events).toEqual([]);
    expect(controller.mutationLocked.value).toBe(true);

    const capturedTarget = controller.getAcceptedTarget(engine, 100);
    strokes = [...strokes, stroke(100)];
    controller.observeCompletedMutation(engine, completion(100));
    await expect(applying).resolves.toBe(true);
    await Promise.resolve();

    expect(capturedTarget).toMatchObject({
      keyId: 'key-8',
      appFrame: 8,
      publishPixels: true,
      publicationIdentity: { operationId: 'old-operation', layerId: 'old-layer' },
    });
    expect(events).toEqual(['clear/load']);
    expect(controller.mutationLocked.value).toBe(false);
    expect(controller.availability.value.busy).toBe(false);
  });

  it('keeps an established mounted clipboard through coalesced navigation and delayed launch contexts', async () => {
    const engine = {
      getStrokes: () => [stroke(1)],
      enqueueRecordedStroke: vi.fn(() => 100),
      setInputLocked: vi.fn(),
    };
    const controller = createRotoScriptClipboardController({
      sessionId: 'mounted-session',
      getEngine: () => engine,
      getSource: () => ({ selectionKind: 'real-key', layerId: 'layer-a', keyId: 'key-4', appFrame: 4 }),
      getMotion: () => ({ deformation: 0, position: 0 }),
      prepareTarget: async () => null,
    });
    controller.updateEngine(engine);
    recordFrameStroke(1, 4);
    const copying = controller.copyScript();
    controller.observeCompletedMutation(engine, completion(1));
    await expect(copying).resolves.toBe(true);
    const copied = controller.clipboard.value;
    const coordinator = createPhysicsPaintLaunchReplacementCoordinator({
      prepareReplacement: controller.prepareLaunchReplacement,
      applyLatest: () => controller.completeLaunchReplacement(),
    });

    coordinator.request({ ...launch('navigation', 8), layerId: 'layer-a' });
    coordinator.request({ ...launch('delayed', 4), layerId: 'layer-b' });
    await Promise.resolve();
    await Promise.resolve();

    expect(controller.clipboard.value).toBe(copied);
    expect(controller.clipboard.value?.provenance).toEqual({ sessionId: 'mounted-session', layerId: 'layer-a', sourceFrame: 4 });
  });

  it('waits for the cooperative handoff before applying a replacement launch', async () => {
    const drain = deferred();
    const events: string[] = [];
    const coordinator = createPhysicsPaintLaunchReplacementCoordinator({
      prepareReplacement: async () => {
        events.push('prepare');
        await drain.promise;
        events.push('drained');
      },
      applyLatest: (context) => { events.push(`load:${context.operationId}`); },
    });

    coordinator.request(launch('replacement', 8));
    await Promise.resolve();
    expect(events).toEqual(['prepare']);

    drain.resolve();
    await drain.promise;
    await Promise.resolve();
    expect(events).toEqual(['prepare', 'drained', 'load:replacement']);
  });

  it('applies immediately when the controller has no accepted work', async () => {
    const applyLatest = vi.fn();
    const coordinator = createPhysicsPaintLaunchReplacementCoordinator({
      prepareReplacement: () => Promise.resolve(),
      applyLatest,
    });

    const context = launch('immediate', 3);
    coordinator.request(context);
    await Promise.resolve();
    await Promise.resolve();

    expect(applyLatest).toHaveBeenCalledOnce();
    expect(applyLatest).toHaveBeenCalledWith(context);
  });

  it('coalesces rapid replacements so only the latest context loads after the drain', async () => {
    const drain = deferred();
    const applyLatest = vi.fn();
    const prepareReplacement = vi.fn(() => drain.promise);
    const coordinator = createPhysicsPaintLaunchReplacementCoordinator({ prepareReplacement, applyLatest });

    coordinator.request(launch('first', 1));
    coordinator.request(launch('second', 2));
    coordinator.request(launch('latest', 3));
    await Promise.resolve();
    expect(prepareReplacement).toHaveBeenCalledOnce();
    expect(applyLatest).not.toHaveBeenCalled();

    drain.resolve();
    await drain.promise;
    await Promise.resolve();

    expect(applyLatest).toHaveBeenCalledOnce();
    expect(applyLatest.mock.calls[0][0].operationId).toBe('latest');
  });

  it('does not load a queued launch after component disposal', async () => {
    const drain = deferred();
    const applyLatest = vi.fn();
    const coordinator = createPhysicsPaintLaunchReplacementCoordinator({
      prepareReplacement: () => drain.promise,
      applyLatest,
    });

    coordinator.request(launch('disposed', 4));
    coordinator.dispose();
    drain.resolve();
    await drain.promise;
    await Promise.resolve();

    expect(applyLatest).not.toHaveBeenCalled();
  });
});

// debug studio-idle-cursor-mismatch: the occlusion monitor reloads the hidden
// Studio every 3 minutes (`window_occlusion.rs`), so the child re-fetches the
// SAME stored launch envelope (same operationId, `startFrame` frozen at the
// original open frame) while `applySettledLaunchContext` substitutes the
// crash-recovery checkpoint document, whose active-track cursor is the LIVE
// cursor at the last document push. Substituting only the document leaves the
// envelope stale and the launch door refuses, aborting hydration before any
// launch context is committed — black canvas, "Engine not ready".
const DISABLED_INTERPOLATION = { enabled: false as const, mode: 'duplicate' as const };
const TRACK_ID = 'track-physical';

function physicalWithCursor(cursorAppFrame: number): PhysicPaintRotoPhysicalDocument {
  return {
    capacity: 600,
    realKeyRecords: [],
    groupOverrideRecords: [],
    interpolation: DISABLED_INTERPOLATION,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame,
    revision: buildPhysicPaintRotoPhysicalRevision([], DISABLED_INTERPOLATION, [], [], []),
    loopClips: [],
    incomingInterpolationBreakKeyIds: [],
  };
}

function documentWithCursor(
  layerId: string,
  cursorAppFrame: number,
  withPhysical = true,
): EfxPaintDocument {
  const base = createEfxPaintDocument(layerId);
  return {
    ...base,
    activeTrackId: TRACK_ID,
    tracks: [{
      ...base.tracks[0]!,
      id: TRACK_ID,
      name: 'Paint 1',
      rotoPhysical: withPhysical ? physicalWithCursor(cursorAppFrame) : null,
    }],
  } as EfxPaintDocument;
}

function launchWithCursor(operationId: string, startFrame: number): PhysicPaintLaunchContext {
  const layerId = `layer-${operationId}`;
  return {
    operationId,
    layerId,
    startFrame,
    document: documentWithCursor(layerId, startFrame),
  };
}

describe('debug studio-idle-cursor-mismatch: the checkpoint document owns the launch cursor', () => {
  it('reproduces the refusal when the checkpoint document is substituted without aligning startFrame', () => {
    const context = launchWithCursor('op-idle', 4);
    const checkpoint = documentWithCursor(context.layerId, 9);

    const prepared = prepareRotoPhysicalLaunch({ ...context, document: checkpoint });

    expect(prepared.ok).toBe(false);
    if (!prepared.ok) {
      expect(prepared.error).toBe('Launch cursor does not match the canonical physical document.');
    }
  });

  it('aligns startFrame to the checkpoint active-track cursor so the same checkpoint hydrates', () => {
    const context = launchWithCursor('op-idle', 4);
    const checkpoint = documentWithCursor(context.layerId, 9);

    const hydrationContext = resolveLaunchHydrationContext(context, checkpoint);

    expect(hydrationContext).not.toBe(context);
    expect(hydrationContext.document).toBe(checkpoint);
    expect(hydrationContext.startFrame).toBe(9);
    // The door stays strict — the aligned envelope is coherent, not bypassed.
    expect(prepareRotoPhysicalLaunch(hydrationContext).ok).toBe(true);
    // The stored launch envelope is never mutated in place.
    expect(context.startFrame).toBe(4);
  });

  it('keeps the launch envelope untouched when no checkpoint exists', () => {
    const context = launchWithCursor('op-none', 4);

    expect(resolveLaunchHydrationContext(context, null)).toBe(context);
  });

  it('never invents a cursor when the checkpoint active track has no physical state (the door still refuses loudly)', () => {
    const context = launchWithCursor('op-empty', 4);
    const checkpoint = documentWithCursor(context.layerId, 9, false);

    const hydrationContext = resolveLaunchHydrationContext(context, checkpoint);

    expect(hydrationContext.startFrame).toBe(4);
    expect(prepareRotoPhysicalLaunch(hydrationContext).ok).toBe(false);
  });

  it('production substitution routes through the alignment helper', () => {
    const source = readFileSync(new URL('./usePhysicsPaintLaunchIntegration.ts', import.meta.url), 'utf8');

    expect(source).toContain('resolveLaunchHydrationContext(context, sessionDocument)');
    // The pre-fix ternary swapped the document without re-deriving the cursor.
    expect(source).not.toContain('sessionDocument ? { ...context, document: sessionDocument } : context');
  });
});

describe('quick 261202-m70 saved brush responses — Studio hook wiring', () => {
  it('mounts the responses bridge after the brush catalog bridge', () => {
    const launch = readFileSync(new URL('./usePhysicsPaintLaunchIntegration.ts', import.meta.url), 'utf8');

    const catalogAt = launch.indexOf('usePhysicsPaintBrushCatalogBridge();');
    const responsesAt = launch.indexOf('usePhysicsPaintBrushResponsesBridge();');
    expect(catalogAt > 0).toBe(true);
    expect(responsesAt > 0).toBe(true);
    expect(catalogAt).toBeLessThan(responsesAt);
  });

  it('pulls on mount, applies the payload and installs the mutation port', () => {
    const hook = readFileSync(
      new URL('../bridge/usePhysicsPaintParentBridge.ts', import.meta.url),
      'utf8',
    );

    expect(hook).toContain('void requestPhysicPaintBrushResponses();');
    expect(hook).toContain('PHYSIC_PAINT_BRUSH_RESPONSES_EVENT');
    expect(hook).toContain('applyBrushResponsesPayload(value)');
    expect(hook).toContain('_setBrushResponsesMutationPort');
    expect(hook).toContain('requestPhysicPaintBrushResponseMutation');
  });
});

// 65-04 (D-13, D-15): the launch path loads the manifest's decal library refs
// into the Studio realm's imageStore and hands the same launchLibrary (images,
// projectDir, decalRefs) to both hydrations so a reopened decal Diffuse
// reference hydrates through its absolute source_path.
describe('65-04 launch library decal refs (D-13, D-15)', () => {
  const imageRef: MceImageRef = {
    id: 'img-reopen',
    original_filename: 'shot.png',
    relative_path: 'images/shot.png',
    thumbnail_relative_path: 'images/.thumbs/shot.png',
    width: 10,
    height: 10,
    format: 'png',
  };
  const decalRef: MceLibraryImageRef = {
    id: 'decal-ground02',
    original_filename: 'Ground02_diffuse.webp',
    source_path: '/decal-library/Ground02/maps/Ground02_diffuse.webp',
    thumbnail_path: '/decal-library/Ground02/maps/Ground02_thumbnail.webp',
    width: 2048,
    height: 2048,
    format: 'webp',
  };

  function libraryResult(overrides: Partial<PhysicPaintImageLibraryResult> = {}): PhysicPaintImageLibraryResult {
    return {
      operationId: 'launch-op',
      ok: true,
      images: [],
      projectDir: '/projects/reopen',
      ...overrides,
    };
  }

  interface LaunchLibrary {
    images: MceImageRef[];
    projectDir: string;
    decalRefs: MceLibraryImageRef[];
  }

  async function loadBuildLaunchLibrary() {
    const mod = await import('./usePhysicsPaintLaunchIntegration') as {
      buildLaunchLibrary?: (library: PhysicPaintImageLibraryResult) => LaunchLibrary | undefined;
    };
    expect(typeof mod.buildLaunchLibrary).toBe('function');
    return mod.buildLaunchLibrary!;
  }

  it('buildLaunchLibrary returns undefined when the library result is not ok', async () => {
    const buildLaunchLibrary = await loadBuildLaunchLibrary();

    const result = buildLaunchLibrary(libraryResult({ ok: false, decalRefs: [decalRef] }));

    expect(result).toBeUndefined();
  });

  it('buildLaunchLibrary carries images, projectDir and decalRefs when ok', async () => {
    const buildLaunchLibrary = await loadBuildLaunchLibrary();

    const result = buildLaunchLibrary(libraryResult({ images: [imageRef], decalRefs: [decalRef] }));

    expect(Array.isArray(result?.images)).toBe(true);
    expect(Array.isArray(result?.decalRefs)).toBe(true);
    expect(result).toEqual({
      images: [imageRef],
      projectDir: '/projects/reopen',
      decalRefs: [decalRef],
    });
  });

  it('buildLaunchLibrary defaults absent decalRefs to an empty array', async () => {
    const buildLaunchLibrary = await loadBuildLaunchLibrary();

    const result = buildLaunchLibrary(libraryResult({ images: [imageRef] }));

    expect(Array.isArray(result?.decalRefs)).toBe(true);
    expect(result?.decalRefs?.length).toBe(0);
    expect(result).toEqual({
      images: [imageRef],
      projectDir: '/projects/reopen',
      decalRefs: [],
    });
  });

  it('buildLaunchLibrary keeps decalRefs with an empty images array when projectDir is empty', async () => {
    const buildLaunchLibrary = await loadBuildLaunchLibrary();

    const result = buildLaunchLibrary(libraryResult({ projectDir: '', decalRefs: [decalRef] }));

    expect(Array.isArray(result?.images)).toBe(true);
    expect(result?.images?.length).toBe(0);
    expect(result).toEqual({
      images: [],
      projectDir: '',
      decalRefs: [decalRef],
    });
  });

  it('buildLaunchLibrary returns undefined when projectDir is empty and decalRefs is empty', async () => {
    const buildLaunchLibrary = await loadBuildLaunchLibrary();

    expect(buildLaunchLibrary(libraryResult({ projectDir: '' }))).toBeUndefined();
    expect(buildLaunchLibrary(libraryResult({ projectDir: '', decalRefs: [] }))).toBeUndefined();
  });

  it('loads decal refs after project images and before both hydrations', () => {
    const source = readFileSync(new URL('./usePhysicsPaintLaunchIntegration.ts', import.meta.url), 'utf8');
    const loadImagesAt = source.indexOf('imageStore.loadFromMceImages(');
    const loadDecalsAt = source.indexOf('imageStore.loadFromLibraryDecalRefs(library.decalRefs ?? [])');
    const backgroundAt = source.indexOf('hydrateBackgroundSourceImagesFromLibrary(hydration.context.document, launchLibrary)');
    const referenceAt = source.indexOf('hydrateReferenceSourceImagesFromLibrary(hydration.context.document, launchLibrary)');

    expect(loadImagesAt > 0).toBe(true);
    expect(loadDecalsAt > 0).toBe(true);
    expect(backgroundAt > 0).toBe(true);
    expect(referenceAt > 0).toBe(true);
    expect(loadDecalsAt > loadImagesAt).toBe(true);
    expect(loadDecalsAt < backgroundAt).toBe(true);
    expect(loadDecalsAt < referenceAt).toBe(true);
  });

  it('builds launchLibrary through buildLaunchLibrary and passes it to both hydrations', () => {
    const source = readFileSync(new URL('./usePhysicsPaintLaunchIntegration.ts', import.meta.url), 'utf8');

    expect(source.includes('const launchLibrary = buildLaunchLibrary(library);')).toBe(true);
    expect(source.includes('hydrateBackgroundSourceImagesFromLibrary(hydration.context.document, launchLibrary)')).toBe(true);
    expect(source.includes('hydrateReferenceSourceImagesFromLibrary(hydration.context.document, launchLibrary)')).toBe(true);
  });
});

// quick 261218-vgz UAT round 5: a Studio launch with an active reference starts
// with the modal toggles reset — Visibility off + Paint mode (geometry locked)
// — so the ghost stays hidden until the user opens the Photo Reference modal.
describe('quick 261218-vgz UAT round 5 — launch hides an active reference', () => {
  it('resets the toggles after registerDocument when the launch document has a source reference', () => {
    const source = readFileSync(new URL('./usePhysicsPaintLaunchIntegration.ts', import.meta.url), 'utf8');

    expect(source).toContain('import { registerDocument, setPhotoReferenceTransformLocked, setPhotoReferenceVisible } from \'../../../stores/efxPaintStore\';');
    const registerAt = source.indexOf('registerDocument(hydration.context.document);');
    const lockedAt = source.indexOf('setPhotoReferenceTransformLocked(hydration.context.document.parentLayerId, true);');
    const visibleAt = source.indexOf('setPhotoReferenceVisible(hydration.context.document.parentLayerId, false);');
    expect(registerAt).toBeGreaterThan(-1);
    expect(lockedAt).toBeGreaterThan(registerAt);
    expect(visibleAt).toBeGreaterThan(registerAt);
    expect(source).toContain('const launchReference = hydration.context.document.photoReference;');
    expect(source).toContain('if (launchReference != null && launchReference.sourceFrameRefs.length > 0) {');
  });
});
