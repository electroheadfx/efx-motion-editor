import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { ReferenceStampSource } from './physicsPaintReferenceStamp';
import {
  createDecalHeightImageLoader,
  decalReliefDepthActive,
  rasterizeDecalReliefPlacement,
  reorientDecalNormalRaster,
} from './physicsPaintDecalRelief';

/**
 * 67-04 (PROJ-13, D-04, D-05, D-10, D-11, D-24, D-26): the placement-height
 * raster stamps the converted Height asset at document resolution through the
 * ONE shared Phase-66 placement mapping (resolveReferenceDrawPlacement +
 * renderReferenceStampPixels), fails soft to null on bad inputs, and the
 * injected loader memoizes one decode per URL and never rejects.
 */

const fixture: AquarellePhotoEvent = {
  kind: 'photo',
  tick: 0,
  recordedOrder: 0,
  photoId: 1,
  playFrame: 0,
  keyId: 'key-a',
  sourceRef: 'ref-a',
  transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
  opacity: 1,
  projectWidth: 1280,
  blendMode: 'normal',
  reliefDepth: 1,
  hue: 0,
  saturation: 0,
  contrast: 0,
  exposure: 0,
};

type DecalOp =
  | { type: 'save' }
  | { type: 'restore' }
  | { type: 'translate'; x: number; y: number }
  | { type: 'rotate'; angle: number }
  | {
      type: 'drawImage';
      source: unknown;
      args: number[];
      globalAlpha: number;
      composite: string;
      smoothing: boolean;
    };

class FakeContext {
  readonly ops: DecalOp[] = [];
  readonly getImageDataCalls: number[][] = [];
  readonly canvas: FakeCanvas;
  readback: Uint8ClampedArray;
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  imageSmoothingEnabled = false;
  fillStyle = '';
  private readonly stack: Array<{
    globalAlpha: number;
    globalCompositeOperation: string;
    imageSmoothingEnabled: boolean;
    fillStyle: string;
  }> = [];

  constructor(canvas: FakeCanvas) {
    this.canvas = canvas;
    this.readback = new Uint8ClampedArray(Math.max(0, canvas.width * canvas.height * 4));
    this.fillReadback();
  }

  private fillReadback(): void {
    for (let i = 0; i < this.readback.length; i += 1) this.readback[i] = (i * 7 + 3) & 0xff;
  }

  private resizeReadback(width: number, height: number): void {
    const length = Math.max(0, width * height * 4);
    if (this.readback.length === length) return;
    this.readback = new Uint8ClampedArray(length);
    this.fillReadback();
  }

  save(): void {
    this.ops.push({ type: 'save' });
    this.stack.push({
      globalAlpha: this.globalAlpha,
      globalCompositeOperation: this.globalCompositeOperation,
      imageSmoothingEnabled: this.imageSmoothingEnabled,
      fillStyle: this.fillStyle,
    });
  }

  restore(): void {
    this.ops.push({ type: 'restore' });
    const top = this.stack.pop();
    if (!top) return;
    this.globalAlpha = top.globalAlpha;
    this.globalCompositeOperation = top.globalCompositeOperation;
    this.imageSmoothingEnabled = top.imageSmoothingEnabled;
    this.fillStyle = top.fillStyle;
  }

  translate(x: number, y: number): void {
    this.ops.push({ type: 'translate', x, y });
  }

  rotate(angle: number): void {
    this.ops.push({ type: 'rotate', angle });
  }

  drawImage(source: unknown, ...args: number[]): void {
    this.ops.push({
      type: 'drawImage',
      source,
      args,
      globalAlpha: this.globalAlpha,
      composite: this.globalCompositeOperation,
      smoothing: this.imageSmoothingEnabled,
    });
  }

  getImageData(
    x: number,
    y: number,
    width: number,
    height: number,
  ): { data: Uint8ClampedArray; width: number; height: number } {
    this.getImageDataCalls.push([x, y, width, height]);
    this.resizeReadback(width, height);
    return { data: this.readback, width, height };
  }
}

class FakeCanvas {
  width = 0;
  height = 0;
  readonly __ctx: FakeContext;
  constructor() {
    this.__ctx = new FakeContext(this);
  }
  getContext(kind: string): FakeContext | null {
    return kind === '2d' ? this.__ctx : null;
  }
}

const asDraw = (op: DecalOp | undefined): Extract<DecalOp, { type: 'drawImage' }> => {
  expect(op?.type).toBe('drawImage');
  return op as Extract<DecalOp, { type: 'drawImage' }>;
};

const makeHeightImage = (width: number, height: number): ReferenceStampSource => ({
  width,
  height,
});

describe('rasterizeDecalReliefPlacement (D-10, D-11, D-24)', () => {
  let created: FakeCanvas[] = [];

  function stubDocument(): void {
    created = [];
    vi.stubGlobal('document', {
      createElement: (tagName: string) => {
        expect(tagName).toBe('canvas');
        const canvas = new FakeCanvas();
        created.push(canvas);
        return canvas;
      },
    });
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    created = [];
  });

  it('rasterizes a 400x300 Height source into a 640x360 document at zoom 0.5', () => {
    stubDocument();
    const heightImage = makeHeightImage(400, 300);
    const pixels = rasterizeDecalReliefPlacement(fixture, heightImage, 640, 360);
    expect(pixels).not.toBeNull();
    // First canvas is the document-resolution target, second the prefiltered source.
    expect(created).toHaveLength(2);
    const targetCanvas = created[0]!;
    expect(targetCanvas.width).toBe(640);
    expect(targetCanvas.height).toBe(360);
    expect(created[1]!.width).toBe(200);
    expect(created[1]!.height).toBe(150);

    const draw = asDraw(targetCanvas.__ctx.ops.find((op) => op.type === 'drawImage'));
    expect(draw.globalAlpha).toBe(1);
    expect(draw.args).toEqual([-100, -75, 200, 150]);
    expect(targetCanvas.__ctx.getImageDataCalls).toEqual([[0, 0, 640, 360]]);
    expect(pixels).toBe(targetCanvas.__ctx.readback);
    expect(pixels!.length).toBe(640 * 360 * 4);
  });

  it('maps a translated/scaled/rotated transform through the shared placement law', () => {
    stubDocument();
    const placement: AquarellePhotoEvent = {
      ...fixture,
      transform: { x: 20, y: -10, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
    };
    const heightImage = makeHeightImage(400, 300);
    rasterizeDecalReliefPlacement(placement, heightImage, 640, 360);
    expect(created.length).toBeGreaterThanOrEqual(1);
    const targetCanvas = created[0]!;
    const ops = targetCanvas.__ctx.ops;
    expect(ops.map((op) => op.type)).toEqual(['save', 'translate', 'rotate', 'drawImage', 'restore']);
    // zoom = 640 / 1280 = 0.5 -> center (320 + 20*0.5, 180 - 10*0.5) = (330, 175)
    expect(ops[1]).toMatchObject({ x: 330, y: 175 });
    expect((ops[2] as Extract<DecalOp, { type: 'rotate' }>).angle).toBeCloseTo((30 * Math.PI) / 180, 12);
    const draw = asDraw(ops[3]);
    // drawWidth = 400 * 0.5 * 1.5 = 300, drawHeight = 300 * 0.5 * 0.75 = 112.5
    expect(draw.args).toEqual([-150, -56.25, 300, 112.5]);
  });

  it('returns null for non-positive or non-finite projectWidth', () => {
    stubDocument();
    for (const projectWidth of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const placement: AquarellePhotoEvent = { ...fixture, projectWidth };
      expect(rasterizeDecalReliefPlacement(placement, makeHeightImage(400, 300), 640, 360)).toBeNull();
    }
    expect(created).toHaveLength(0);
  });

  it('returns null for non-integer or non-positive document width/height', () => {
    stubDocument();
    const heightImage = makeHeightImage(400, 300);
    expect(rasterizeDecalReliefPlacement(fixture, heightImage, 0, 360)).toBeNull();
    expect(rasterizeDecalReliefPlacement(fixture, heightImage, 640, 0)).toBeNull();
    expect(rasterizeDecalReliefPlacement(fixture, heightImage, 1.5, 360)).toBeNull();
    expect(rasterizeDecalReliefPlacement(fixture, heightImage, 640, Number.NaN)).toBeNull();
    expect(created).toHaveLength(0);
  });

  it('returns null for non-positive or non-finite image dimensions', () => {
    stubDocument();
    expect(rasterizeDecalReliefPlacement(fixture, makeHeightImage(0, 300), 640, 360)).toBeNull();
    expect(rasterizeDecalReliefPlacement(fixture, makeHeightImage(400, -1), 640, 360)).toBeNull();
    expect(rasterizeDecalReliefPlacement(fixture, makeHeightImage(Number.NaN, 300), 640, 360)).toBeNull();
    expect(
      rasterizeDecalReliefPlacement(fixture, makeHeightImage(400, Number.POSITIVE_INFINITY), 640, 360),
    ).toBeNull();
    expect(created).toHaveLength(0);
  });

  it('fails soft to null when the canvas document stub throws', () => {
    vi.stubGlobal('document', {
      createElement: () => {
        throw new Error('no canvas available');
      },
    });
    expect(rasterizeDecalReliefPlacement(fixture, makeHeightImage(400, 300), 640, 360)).toBeNull();
  });
});

describe('decalReliefDepthActive (D-03, D-26)', () => {
  it('is true iff reliefDepth is a finite number above 0', () => {
    expect(decalReliefDepthActive({ ...fixture, reliefDepth: 1 })).toBe(true);
    expect(decalReliefDepthActive({ ...fixture, reliefDepth: 0.5 })).toBe(true);
    expect(decalReliefDepthActive({ ...fixture, reliefDepth: 0 })).toBe(false);
    expect(decalReliefDepthActive({ ...fixture, reliefDepth: -1 })).toBe(false);
    expect(decalReliefDepthActive({ ...fixture, reliefDepth: Number.NaN })).toBe(false);
    expect(decalReliefDepthActive({ ...fixture, reliefDepth: Number.POSITIVE_INFINITY })).toBe(false);
    expect(decalReliefDepthActive({ reliefDepth: undefined })).toBe(false);
    expect(decalReliefDepthActive({})).toBe(false);
  });
});

describe('createDecalHeightImageLoader (D-10, D-11, T-67-12)', () => {
  it('decodes one URL once across repeated calls on the same sourceRef', async () => {
    const loadImage = vi.fn(async (_url: string) => ({ width: 400, height: 300 }));
    const loader = createDecalHeightImageLoader({
      resolveHeightUrl: () => 'asset://height-a',
      loadImage,
    });
    const first = loader('ref-a');
    const second = loader('ref-a');
    expect(second).toBe(first);
    const [a, b] = await Promise.all([first, second]);
    expect(loadImage).toHaveBeenCalledTimes(1);
    expect(loadImage).toHaveBeenCalledWith('asset://height-a');
    expect(a).toEqual({ width: 400, height: 300 });
    expect(b).toBe(a);
  });

  it('shares one decode when two distinct sourceRefs resolve to the same URL', async () => {
    const loadImage = vi.fn(async (_url: string) => ({ width: 400, height: 300 }));
    const loader = createDecalHeightImageLoader({
      resolveHeightUrl: () => 'asset://shared',
      loadImage,
    });
    const a = loader('ref-a');
    const b = loader('ref-b');
    expect(b).toBe(a);
    await expect(a).resolves.toEqual({ width: 400, height: 300 });
    await expect(b).resolves.toEqual({ width: 400, height: 300 });
    expect(loadImage).toHaveBeenCalledTimes(1);
  });

  it('resolves null without calling loadImage when the URL is null or empty', async () => {
    for (const url of [null, '']) {
      const loadImage = vi.fn(async (_url: string) => ({ width: 400, height: 300 }));
      const loader = createDecalHeightImageLoader({
        resolveHeightUrl: () => url,
        loadImage,
      });
      await expect(loader('ref-missing')).resolves.toBeNull();
      expect(loadImage).not.toHaveBeenCalled();
    }
  });

  it('resolves null when loadImage resolves null or an invalid image', async () => {
    const invalidImages: Array<ReferenceStampSource | null> = [
      null,
      { width: 0, height: 10 },
      { width: 400, height: -1 },
      { width: Number.NaN, height: 10 },
    ];
    for (const image of invalidImages) {
      const loadImage = vi.fn(async (_url: string) => image);
      const loader = createDecalHeightImageLoader({
        resolveHeightUrl: () => 'asset://height-a',
        loadImage,
      });
      await expect(loader('ref-a')).resolves.toBeNull();
      expect(loadImage).toHaveBeenCalledTimes(1);
    }
  });

  it('resolves null when loadImage rejects, never retries the URL and never rejects', async () => {
    const loadImage = vi.fn((_url: string) => Promise.reject(new Error('decode failed')));
    const loader = createDecalHeightImageLoader({
      resolveHeightUrl: () => 'asset://bad',
      loadImage,
    });
    await expect(loader('ref-a')).resolves.toBeNull();
    await expect(loader('ref-a')).resolves.toBeNull();
    expect(loadImage).toHaveBeenCalledTimes(1);
  });

  it('resolves null when loadImage or resolveHeightUrl throws synchronously', async () => {
    const throwingLoad = vi.fn(
      (_url: string): Promise<ReferenceStampSource | null> => {
        throw new Error('sync decode boom');
      },
    );
    const loaderA = createDecalHeightImageLoader({
      resolveHeightUrl: () => 'asset://boom',
      loadImage: throwingLoad,
    });
    await expect(loaderA('ref-a')).resolves.toBeNull();

    const loadImage = vi.fn(async (_url: string) => ({ width: 400, height: 300 }));
    const loaderB = createDecalHeightImageLoader({
      resolveHeightUrl: () => {
        throw new Error('sync url boom');
      },
      loadImage,
    });
    await expect(loaderB('ref-a')).resolves.toBeNull();
    expect(loadImage).not.toHaveBeenCalled();
  });
});

describe('reorientDecalNormalRaster (67-UAT normal-detail mix)', () => {
  /** One RGBA texel: encoded nx/ny (0.5-centred bytes), nz byte, mask byte. */
  function rasterOf(texels: ReadonlyArray<readonly [number, number, number, number]>): Uint8ClampedArray {
    const out = new Uint8ClampedArray(texels.length * 4);
    texels.forEach(([r, g, b, a], i) => {
      out[i * 4] = r;
      out[i * 4 + 1] = g;
      out[i * 4 + 2] = b;
      out[i * 4 + 3] = a;
    });
    return out;
  }

  /** Decode an encoded normal byte back to [-1, 1]. */
  function decode(byte: number): number {
    return (byte / 255) * 2 - 1;
  }

  it('is the identity copy at rotation 0 and positive scales, keeping nz and the mask byte', () => {
    const raster = rasterOf([[205, 51, 255, 200], [128, 128, 0, 17]]);
    const out = reorientDecalNormalRaster(raster, 2, 1, 0, 1, 1);
    expect(out).not.toBeNull();
    expect(out).not.toBe(raster);
    expect(Array.from(out!)).toEqual(Array.from(raster));
  });

  it('rotates the vector components into the document frame (canvas θ clockwise, doc-GL y up)', () => {
    // nx = +1 (encoded 255), ny = 0 (128) at 90°: image right points down on
    // screen → doc-GL (0, -1).
    const rotated = reorientDecalNormalRaster(rasterOf([[255, 128, 200, 255]]), 1, 1, 90, 1, 1)!;
    expect(decode(rotated[0])).toBeCloseTo(0, 2);
    expect(decode(rotated[1])).toBeCloseTo(-1, 2);
    expect(rotated[2]).toBe(200);
    expect(rotated[3]).toBe(255);

    // ny = +1 (encoded 255), nx = 0 at 90°: image up points right on screen
    // → doc-GL (+1, 0).
    const rotatedUp = reorientDecalNormalRaster(rasterOf([[128, 255, 0, 255]]), 1, 1, 90, 1, 1)!;
    expect(decode(rotatedUp[0])).toBeCloseTo(1, 2);
    expect(decode(rotatedUp[1])).toBeCloseTo(0, 2);
  });

  it('mirrors the vector on a negative scale before rotating', () => {
    const mirroredX = reorientDecalNormalRaster(rasterOf([[255, 128, 255, 255]]), 1, 1, 0, -1, 1)!;
    expect(decode(mirroredX[0])).toBeCloseTo(-1, 2);
    expect(decode(mirroredX[1])).toBeCloseTo(0, 2);

    const mirroredY = reorientDecalNormalRaster(rasterOf([[128, 255, 255, 255]]), 1, 1, 0, 1, -2)!;
    expect(decode(mirroredY[0])).toBeCloseTo(0, 2);
    expect(decode(mirroredY[1])).toBeCloseTo(-1, 2);
  });

  it('keeps full-scale corners intact and fails soft on bad dimensions or a short buffer', () => {
    const clamped = reorientDecalNormalRaster(rasterOf([[255, 255, 0, 255]]), 1, 1, 0, 1, 1)!;
    expect(clamped[0]).toBe(255);
    expect(clamped[1]).toBe(255);
    expect(reorientDecalNormalRaster(new Uint8ClampedArray(3), 1, 1, 0, 1, 1)).toBeNull();
    expect(reorientDecalNormalRaster(new Uint8ClampedArray(4), 0, 1, 0, 1, 1)).toBeNull();
    expect(reorientDecalNormalRaster(new Uint8ClampedArray(8), 1, 1, 0, 1, 1)).toBeNull();
  });
});
