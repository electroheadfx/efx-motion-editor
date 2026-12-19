import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { testWebpBytes } from '../../../testUtils/testWebpBytes';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEfxPaintDocument } from '../../../efx-paint/document/efxPaintDocument';
import type { EfxPaintDocument, PhotoReferenceTransform } from '../../../efx-paint/document/efxPaintDocument';
import {
  physicPaintStore,
  registerReferenceSourceImage,
} from '../../../stores/physicPaintStore';
import {
  _setEfxPaintMarkDirtyCallback,
  getDocument,
  registerDocument,
  reset,
  setPhotoReferenceOpacity,
  setPhotoReferenceSource,
  setPhotoReferenceTransform,
  setPhotoReferenceVisible,
} from '../../../stores/efxPaintStore';
import { resolveReferenceDrawPlacement } from './PhysicsPaintReferenceTransform';
import type { ReferenceDrawPlacement } from './PhysicsPaintReferenceTransform';
import { drawReferenceGhost, shouldDrawReferenceGhost } from './PhysicsPaintReferenceGhost';

// 52.1-04 (D-13): the reference ghost now draws the shared decode-once LRU
// bitmap (`physicPaintStore.getDecodedImage`), not a per-draw `new Image()`.
// Mock the Rust decode leaf so the async decode is observable without reaching
// the Tauri boundary.
const { decodeWebpFrameMock } = vi.hoisted(() => ({ decodeWebpFrameMock: vi.fn() }));
vi.mock('../../../lib/webpFrameCodec', () => ({ decodeWebpFrame: decodeWebpFrameMock }));

/** Flush the microtask queue so a kicked-off async decode completes. */
const flushDecode = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const TEST_TRACK_ID = 'track-1';

function makeTrackDocument(layerId: string): EfxPaintDocument {
  const document = createEfxPaintDocument(layerId);
  const track = document.tracks[0];
  return {
    ...document,
    activeTrackId: TEST_TRACK_ID,
    tracks: [{ ...track, id: TEST_TRACK_ID, frames: {}, rotoPhysical: null, loopClips: [] }],
  };
}

describe('shouldDrawReferenceGhost (50-04 S3 decision)', () => {
  beforeEach(() => {
    physicPaintStore.reset();
    reset();
    _setEfxPaintMarkDirtyCallback(() => {});
  });

  it('returns draw:false for a null photo/reference track', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    const document = getDocument(layerId)!;
    expect(document.photoReference).toBeNull();
    expect(shouldDrawReferenceGhost(document, 0, false)).toEqual({ draw: false, verdict: null });
  });

  it('returns draw:false when the overlay is hidden (D-11)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    setPhotoReferenceVisible(layerId, false);
    const document = getDocument(layerId)!;
    expect(shouldDrawReferenceGhost(document, 0, false)).toEqual({ draw: false, verdict: null });
  });

  it('returns draw:false during playback (D-14)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    const document = getDocument(layerId)!;
    expect(shouldDrawReferenceGhost(document, 0, true)).toEqual({ draw: false, verdict: null });
  });

  it('returns draw:false for a missing resolved source frame (D-04 fail-closed)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['present', 'absent']);
    registerReferenceSourceImage('present', testWebpBytes('data:present'));
    const document = getDocument(layerId)!;
    // frame 0 resolves; frame 1 is missing → fail-closed null
    expect(shouldDrawReferenceGhost(document, 0, false)).toEqual({
      draw: true,
      verdict: { ref: 'present', bytes: testWebpBytes('data:present'), clamped: false },
    });
    expect(shouldDrawReferenceGhost(document, 1, false)).toEqual({ draw: false, verdict: null });
  });

  it('returns draw:true with the frame-aligned clamped verdict otherwise (D-15)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0', 'f1', 'f2']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    registerReferenceSourceImage('f1', testWebpBytes('data:f1'));
    registerReferenceSourceImage('f2', testWebpBytes('data:f2'));
    const document = getDocument(layerId)!;
    expect(shouldDrawReferenceGhost(document, 0, false)).toEqual({
      draw: true,
      verdict: { ref: 'f0', bytes: testWebpBytes('data:f0'), clamped: false },
    });
    expect(shouldDrawReferenceGhost(document, 1, false)).toEqual({
      draw: true,
      verdict: { ref: 'f1', bytes: testWebpBytes('data:f1'), clamped: false },
    });
    // frame 3 clamps to the last source frame (sequence end holds)
    expect(shouldDrawReferenceGhost(document, 3, false)).toEqual({
      draw: true,
      verdict: { ref: 'f2', bytes: testWebpBytes('data:f2'), clamped: true },
    });
  });
});

describe('drawReferenceGhost (50-04 S3 monitor-paint draw; 66-04 shared placement + prefiltered sampler)', () => {
  type GhostOp =
    | { type: 'save' }
    | { type: 'restore' }
    | { type: 'translate'; x: number; y: number }
    | { type: 'rotate'; angle: number }
    | { type: 'scale'; x: number; y: number }
    | {
        type: 'drawImage';
        source: unknown;
        sourceLabel: string;
        args: number[];
        globalAlpha: number;
        globalCompositeOperation: string;
        imageSmoothingEnabled: boolean;
      };

  class FlatRecordingContext {
    readonly ops: GhostOp[];
    canvas: { width: number; height: number };
    fillStyle: string = '#000000';
    globalAlpha = 1;
    globalCompositeOperation = 'source-over';
    imageSmoothingEnabled = false;
    private stack: Array<{
      fillStyle: string;
      globalAlpha: number;
      globalCompositeOperation: string;
      imageSmoothingEnabled: boolean;
    }> = [];
    constructor(ops: GhostOp[], canvas: { width: number; height: number }) {
      this.ops = ops;
      this.canvas = canvas;
    }
    save(): void {
      this.ops.push({ type: 'save' });
      this.stack.push({
        fillStyle: this.fillStyle,
        globalAlpha: this.globalAlpha,
        globalCompositeOperation: this.globalCompositeOperation,
        imageSmoothingEnabled: this.imageSmoothingEnabled,
      });
    }
    restore(): void {
      this.ops.push({ type: 'restore' });
      const top = this.stack.pop();
      if (!top) return;
      this.fillStyle = top.fillStyle;
      this.globalAlpha = top.globalAlpha;
      this.globalCompositeOperation = top.globalCompositeOperation;
      this.imageSmoothingEnabled = top.imageSmoothingEnabled;
    }
    translate(x: number, y: number): void { this.ops.push({ type: 'translate', x, y }); }
    rotate(angle: number): void { this.ops.push({ type: 'rotate', angle }); }
    scale(x: number, y: number): void { this.ops.push({ type: 'scale', x, y }); }
    drawImage(source?: unknown, ...args: number[]): void {
      let sourceLabel = 'canvas';
      if (source !== null && typeof source === 'object' && 'src' in source) {
        sourceLabel = String((source as { src: unknown }).src);
      } else if (source instanceof FlatOffscreenCanvas) {
        sourceLabel = 'prefilter-canvas';
      } else if (source instanceof FlatTestBitmap) {
        sourceLabel = 'decoded-bitmap';
      }
      this.ops.push({
        type: 'drawImage',
        source,
        sourceLabel,
        args,
        globalAlpha: this.globalAlpha,
        globalCompositeOperation: this.globalCompositeOperation,
        imageSmoothingEnabled: this.imageSmoothingEnabled,
      });
    }
  }

  /** The offscreen canvas the shared prefiltered sampler creates via `document`. */
  class FlatOffscreenCanvas {
    width = 0;
    height = 0;
    readonly ops: GhostOp[] = [];
    readonly ctx: FlatRecordingContext;
    constructor() {
      this.ctx = new FlatRecordingContext(this.ops, this);
    }
    getContext(kind: string): FlatRecordingContext | null {
      return kind === '2d' ? this.ctx : null;
    }
  }

  class FlatTestImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    crossOrigin = '';
    width = 4;
    height = 3;
    private currentSrc = '';
    set src(value: string) { this.currentSrc = value; this.onload?.(); }
    get src(): string { return this.currentSrc; }
  }

  /** The decoded ImageBitmap the LRU hands back (no `src` — a real ImageBitmap). */
  class FlatTestBitmap {
    close = vi.fn();
    constructor(readonly width = 4, readonly height = 3) {}
  }

  let createdCanvases: FlatOffscreenCanvas[] = [];

  beforeEach(() => {
    physicPaintStore.reset();
    reset();
    _setEfxPaintMarkDirtyCallback(() => {});
    createdCanvases = [];
    decodeWebpFrameMock.mockReset();
    decodeWebpFrameMock.mockResolvedValue({ width: 4, height: 3, rgba: new Uint8Array(4 * 3 * 4) });
    vi.stubGlobal('Image', FlatTestImage);
    vi.stubGlobal('HTMLImageElement', FlatTestImage);
    vi.stubGlobal('ImageData', class {
      constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
    });
    vi.stubGlobal('createImageBitmap', async (imageData: unknown, _options: unknown) => {
      const source = imageData as { width?: number; height?: number };
      return new FlatTestBitmap(source?.width ?? 4, source?.height ?? 3);
    });
    vi.stubGlobal('document', {
      createElement: (tagName: string) => {
        expect(tagName).toBe('canvas');
        const canvas = new FlatOffscreenCanvas();
        createdCanvases.push(canvas);
        return canvas;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function makeContext(ops: GhostOp[], width = 100, height = 50): FlatRecordingContext {
    return new FlatRecordingContext(ops, { width, height });
  }

  /** Kick off the async decode, flush it, then redraw so the LRU hit draws. */
  async function drawGhostAfterDecode(
    ctx: CanvasRenderingContext2D,
    document: EfxPaintDocument,
    frame: number,
    zoom: number,
    isPlaying: boolean,
  ): Promise<void> {
    drawReferenceGhost(ctx, document, frame, zoom, isPlaying);
    await flushDecode();
    drawReferenceGhost(ctx, document, frame, zoom, isPlaying);
  }

  const findDraw = (ops: GhostOp[]): Extract<GhostOp, { type: 'drawImage' }> => {
    const draw = ops.find((op) => op.type === 'drawImage');
    expect(draw?.type).toBe('drawImage');
    return draw as Extract<GhostOp, { type: 'drawImage' }>;
  };

  const summarize = (ops: GhostOp[]) =>
    ops.map((op) => (op.type === 'drawImage'
      ? {
        type: op.type,
        sourceLabel: op.sourceLabel,
        args: op.args,
        globalAlpha: op.globalAlpha,
        globalCompositeOperation: op.globalCompositeOperation,
        imageSmoothingEnabled: op.imageSmoothingEnabled,
      }
      : op));

  it('draws nothing when the decision is draw:false (no track / hidden / playing / missing)', () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    const document = getDocument(layerId)!;
    const ops: GhostOp[] = [];
    const ctx = makeContext(ops);
    // no track
    drawReferenceGhost(ctx as unknown as CanvasRenderingContext2D, document, 0, 0.5, false);
    expect(ops).toEqual([]);
  });

  it('applies the overlay opacity and the display transform with no tint/blend/outline (D-09, D-13)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    setPhotoReferenceOpacity(layerId, 0.8);
    setPhotoReferenceTransform(layerId, { x: 10, y: 20, scaleX: 1.5, scaleY: 0.5, rotation: 45 });
    const document = getDocument(layerId)!;
    const ops: GhostOp[] = [];
    const ctx = makeContext(ops);
    await drawGhostAfterDecode(ctx as unknown as CanvasRenderingContext2D, document, 0, 0.5, false);

    // Shared sampler sequence: save → translate → rotate → drawImage → restore
    // (scale is folded into the placement drawWidth/drawHeight).
    expect(ops[0]).toEqual({ type: 'save' });
    // globalAlpha is set to the track opacity (0.8) before the draw
    const drawOp = findDraw(ops);
    expect(drawOp.globalAlpha).toBe(0.8);
    // no tint (fillStyle unchanged), no blend-mode change, no outline
    expect(drawOp.globalCompositeOperation).toBe('source-over');
    expect(drawOp.imageSmoothingEnabled).toBe(true);
    expect(ops.some((op) => op.type === 'scale')).toBe(false);
    expect(ops.some((op) => op.type === 'translate')).toBe(true);
    expect(ops.some((op) => op.type === 'rotate')).toBe(true);
    expect(ops[ops.length - 1]).toEqual({ type: 'restore' });
    // The save/restore pair confines the state change to this draw.
    expect(ctx.globalAlpha).toBe(1);
    expect(ctx.globalCompositeOperation).toBe('source-over');
  });

  it('centers the image and scales it by zoom with the transform offset via the shared placement (D-13)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    setPhotoReferenceTransform(layerId, { x: 10, y: 20, scaleX: 1, scaleY: 1, rotation: 0 });
    const document = getDocument(layerId)!;
    const ops: GhostOp[] = [];
    const ctx = makeContext(ops);
    await drawGhostAfterDecode(ctx as unknown as CanvasRenderingContext2D, document, 0, 0.5, false);

    const placement = resolveReferenceDrawPlacement(
      document.photoReference!.transform,
      4,
      3,
      0.5,
      100,
      50,
    );
    const translate = ops.find((op) => op.type === 'translate') as Extract<GhostOp, { type: 'translate' }>;
    // canvas 100x50, zoom 0.5, transform x:10 y:20 → center + offset*zoom
    expect(translate.x).toBe(100 / 2 + 10 * 0.5);
    expect(translate.y).toBe(50 / 2 + 20 * 0.5);
    expect(translate.x).toBe(placement.centerX);
    expect(translate.y).toBe(placement.centerY);

    const draw = findDraw(ops);
    // The draw source is the shared prefiltered canvas, not a blob URL or raw decode.
    expect(draw.source).toBe(createdCanvases[0]);
    expect(draw.sourceLabel).toBe('prefilter-canvas');
    expect(draw.args).toEqual([
      -placement.drawWidth / 2,
      -placement.drawHeight / 2,
      placement.drawWidth,
      placement.drawHeight,
    ]);
  });

  it('prefilters minified sources through the shared prefiltered mip (D-11) — 4000x3000 at zoom 0.5', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    decodeWebpFrameMock.mockResolvedValue({ width: 4000, height: 3000, rgba: new Uint8Array(1) });
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    setPhotoReferenceTransform(layerId, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 });
    const document = getDocument(layerId)!;
    const ops: GhostOp[] = [];
    // Working canvas 2000x1500 at zoom 0.5 → draw 2000x1500 → halved mip 2000x1500.
    const ctx = makeContext(ops, 2000, 1500);
    await drawGhostAfterDecode(ctx as unknown as CanvasRenderingContext2D, document, 0, 0.5, false);

    expect(decodeWebpFrameMock).toHaveBeenCalledTimes(1);
    expect(createdCanvases).toHaveLength(1);
    const prefilter = createdCanvases[0];
    expect(prefilter.width).toBe(2000);
    expect(prefilter.height).toBe(1500);
    const prefilterDraw = findDraw(prefilter.ops);
    // The prefiltered canvas rasterizes the decoded source once at the mip size.
    expect(prefilterDraw.sourceLabel).toBe('decoded-bitmap');
    expect(prefilterDraw.args).toEqual([0, 0, 2000, 1500]);
    expect(prefilter.ctx.imageSmoothingEnabled).toBe(true);

    const draw = findDraw(ops);
    expect(draw.source).toBe(prefilter);
    expect(draw.args).toEqual([-1000, -750, 2000, 1500]);
  });

  it('prefilters a deeper minification to the smallest halving mip still covering the draw (D-11)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    decodeWebpFrameMock.mockResolvedValue({ width: 4000, height: 3000, rgba: new Uint8Array(1) });
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    setPhotoReferenceTransform(layerId, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 });
    const document = getDocument(layerId)!;
    const ops: GhostOp[] = [];
    // Canvas 1000x750 at zoom 0.25 → draw 1000x750 → halving mip 1000x750.
    const ctx = makeContext(ops, 1000, 750);
    await drawGhostAfterDecode(ctx as unknown as CanvasRenderingContext2D, document, 0, 0.25, false);

    expect(createdCanvases).toHaveLength(1);
    expect(createdCanvases[0].width).toBe(1000);
    expect(createdCanvases[0].height).toBe(750);
    expect(findDraw(ops).args).toEqual([-500, -375, 1000, 750]);
  });

  it('uses the source size (no downscale) for equal or upscaled draws (D-11)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    decodeWebpFrameMock.mockResolvedValue({ width: 400, height: 300, rgba: new Uint8Array(1) });
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    const document = getDocument(layerId)!;
    const ops: GhostOp[] = [];
    // Canvas 800x600 at zoom 2 → draw 800x600 ≥ source 400x300 → no downscale.
    const ctx = makeContext(ops, 800, 600);
    await drawGhostAfterDecode(ctx as unknown as CanvasRenderingContext2D, document, 0, 2, false);

    expect(createdCanvases).toHaveLength(1);
    expect(createdCanvases[0].width).toBe(400);
    expect(createdCanvases[0].height).toBe(300);
    expect(findDraw(ops).args).toEqual([-400, -300, 800, 600]);
  });

  it('decodes the reference once per dataUrl across repeated draws (G-52-5 decode-storm fix, D-17)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    const document = getDocument(layerId)!;
    const getDecodedImageSpy = vi.spyOn(physicPaintStore, 'getDecodedImage');

    // The first draw kicks off the async decode and draws nothing this tick.
    const firstOps: GhostOp[] = [];
    drawReferenceGhost(makeContext(firstOps) as unknown as CanvasRenderingContext2D, document, 0, 1, false);
    expect(firstOps.some((op) => op.type === 'drawImage')).toBe(false);
    expect(getDecodedImageSpy).toHaveBeenCalledTimes(1);

    await flushDecode();
    expect(decodeWebpFrameMock).toHaveBeenCalledTimes(1);

    // Repeated draws (frame scrub + version bumps) with the same source: one
    // decode EVER and one cached prefiltered mip; every redraw is a plain draw.
    for (let draw = 0; draw < 3; draw += 1) {
      const ops: GhostOp[] = [];
      drawReferenceGhost(makeContext(ops) as unknown as CanvasRenderingContext2D, document, draw, 1, false);
      expect(ops.some((op) => op.type === 'drawImage')).toBe(true);
    }
    expect(getDecodedImageSpy).toHaveBeenCalledTimes(4);
    expect(decodeWebpFrameMock).toHaveBeenCalledTimes(1);
    expect(createdCanvases).toHaveLength(1);
    expect(createdCanvases[0].ops.filter((op) => op.type === 'drawImage')).toHaveLength(1);
    getDecodedImageSpy.mockRestore();
  });

  it('converts rotation from degrees to radians via the shared placement (D-13)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    setPhotoReferenceTransform(layerId, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 90 });
    const document = getDocument(layerId)!;
    const ops: GhostOp[] = [];
    const ctx = makeContext(ops);
    await drawGhostAfterDecode(ctx as unknown as CanvasRenderingContext2D, document, 0, 1, false);

    const rotate = ops.find((op) => op.type === 'rotate') as Extract<GhostOp, { type: 'rotate' }>;
    expect(rotate.angle).toBeCloseTo(Math.PI / 2);
    expect(ops.some((op) => op.type === 'scale')).toBe(false);
  });

  it('produces identical recorded ops for identical inputs (shared sampler determinism)', async () => {
    const layerId = 'layer-photo';
    registerDocument(makeTrackDocument(layerId));
    setPhotoReferenceSource(layerId, ['f0']);
    registerReferenceSourceImage('f0', testWebpBytes('data:f0'));
    setPhotoReferenceOpacity(layerId, 0.65);
    setPhotoReferenceTransform(layerId, { x: 10, y: 20, scaleX: 1.5, scaleY: 0.5, rotation: 45 });
    const document = getDocument(layerId)!;

    const firstOps: GhostOp[] = [];
    const firstCtx = makeContext(firstOps);
    await drawGhostAfterDecode(firstCtx as unknown as CanvasRenderingContext2D, document, 0, 0.5, false);

    const secondOps: GhostOp[] = [];
    const secondCtx = makeContext(secondOps);
    drawReferenceGhost(secondCtx as unknown as CanvasRenderingContext2D, document, 0, 0.5, false);

    expect(summarize(secondOps)).toEqual(summarize(firstOps));
  });

  it('draws through resolveReferenceDrawPlacement and drawReferencePlacement — no hand-rolled mapping remains (D-11, D-13, T-66-09)', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./PhysicsPaintReferenceGhost.ts', import.meta.url)),
      'utf8',
    );
    expect(source).toContain("from './PhysicsPaintReferenceTransform'");
    expect(source).toContain('resolveReferenceDrawPlacement');
    // 67-UAT-2: the graded draw helper wraps the same shared sampler
    // (drawReferencePlacement) and lives in the colour-grade module so the
    // stamp module stays type-import-only.
    expect(source).toContain("from '../roto/physicsPaintReferenceColorGrade'");
    expect(source).toContain('drawReferencePlacementGraded');
    // No independent translate/rotate/scale/drawImage mapping sequence remains.
    expect(source).not.toMatch(/\.(translate|rotate|scale|drawImage)\(/);
    expect(source).not.toContain('Math.PI / 180');
  });

  it('the layer effect warms the reference decode even while the ghost is hidden (quick 261217-lze)', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./PhysicsPaintReferenceGhostLayer.tsx', import.meta.url)),
      'utf8',
    );
    expect(source).toContain('physicPaintStore.getReferenceSourceFrameVerdict(layerId, props.currentFrame)');
    const warm = source.indexOf('physicPaintStore.getDecodedImage(verdict.bytes)');
    const draw = source.indexOf('drawReferenceGhost(ctx, document, props.currentFrame, props.zoom, props.isPlaying);');
    expect(warm).toBeGreaterThan(-1);
    expect(draw).toBeGreaterThan(warm);
  });
});

describe('preview = render placement parity (66-04 D-11, D-13, PROJ-03)', () => {
  const transform: PhotoReferenceTransform = { x: 20, y: -10, scaleX: 1.5, scaleY: 0.75, rotation: 30 };
  const sourceWidth = 400;
  const sourceHeight = 300;
  const projectWidth = 1280;
  const projectHeight = 720;

  const normalize = (placement: ReferenceDrawPlacement, targetWidth: number, targetHeight: number) => ({
    centerX: placement.centerX / targetWidth,
    centerY: placement.centerY / targetHeight,
    drawWidth: placement.drawWidth / targetWidth,
    drawHeight: placement.drawHeight / targetHeight,
    rotationDegrees: placement.rotationDegrees,
  });

  it('yields the same normalized project-space rect at working zoom and key zoom', () => {
    // Working canvas: project 1280x720 shown at zoom 0.5 → 640x360.
    const workingZoom = 0.5;
    const workingWidth = projectWidth * workingZoom;
    const workingHeight = projectHeight * workingZoom;
    const working = resolveReferenceDrawPlacement(
      transform,
      sourceWidth,
      sourceHeight,
      workingZoom,
      workingWidth,
      workingHeight,
    );

    // Key canvas: key 1920x1080 → key zoom = keyWidth / projectWidth = 1.5.
    const keyWidth = 1920;
    const keyHeight = 1080;
    const keyZoom = keyWidth / projectWidth;
    const key = resolveReferenceDrawPlacement(
      transform,
      sourceWidth,
      sourceHeight,
      keyZoom,
      keyWidth,
      keyHeight,
    );

    const normalizedWorking = normalize(working, workingWidth, workingHeight);
    const normalizedKey = normalize(key, keyWidth, keyHeight);
    expect(normalizedKey.centerX).toBeCloseTo(normalizedWorking.centerX, 12);
    expect(normalizedKey.centerY).toBeCloseTo(normalizedWorking.centerY, 12);
    expect(normalizedKey.drawWidth).toBeCloseTo(normalizedWorking.drawWidth, 12);
    expect(normalizedKey.drawHeight).toBeCloseTo(normalizedWorking.drawHeight, 12);
    expect(normalizedKey.rotationDegrees).toBe(normalizedWorking.rotationDegrees);
    // The normalized center is the project-space center plus the offset fraction.
    expect(normalizedWorking.centerX).toBeCloseTo(0.5 + transform.x / projectWidth, 12);
    expect(normalizedWorking.centerY).toBeCloseTo(0.5 + transform.y / projectHeight, 12);
  });
});
