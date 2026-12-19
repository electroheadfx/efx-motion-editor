import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EngineAdapter } from '@efxlab/efx-paint-host';
import type { AquarellePhotoEvent, AquarelleStrokePayload } from '@efxlab/efx-watercolor/payload';
import type { MceDecalSet } from '../../../types/project';
import { assetUrl } from '../../../lib/ipc';
import type { ReferenceStampSource } from './physicsPaintReferenceStamp';
import {
  createDecalReliefDepositSeam,
  createDecalReliefDepositor,
  loadDecalHeightBitmap,
  resolveDecalHeightUrl,
  resolveDecalNormalUrl,
  resolveDecalAoUrl,
  createDecalOcclusionImageLoader,
} from './physicsPaintDecalReliefBake';

/**
 * 67-06 (PROJ-13, D-04, D-05, D-10, D-11, D-26): the production decal relief
 * wiring — manifest Height URL resolver, fail-soft bitmap loader, injected
 * depositor, and the adapter seam composition for the bake.
 */

const makePlacement = (overrides: Partial<AquarellePhotoEvent> = {}): AquarellePhotoEvent => ({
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
  ...overrides,
});

const makeDecalSet = (overrides: Partial<MceDecalSet> = {}): MceDecalSet => ({
  id: 'ref-a',
  name: 'Ref A',
  folder_path: '/decal/ref-a',
  maps: {
    diffuse: { path: '/decal/ref-a_Diffuse.webp', color_space: 'srgb' },
    specular: { path: '/decal/ref-a_Specular.webp', color_space: 'srgb' },
    gloss: { path: '/decal/ref-a_Gloss.webp', color_space: 'srgb' },
    ao: { path: '/decal/ref-a_AO.webp', color_space: 'srgb' },
    normal: { path: '/decal/ref-a_Normal.webp', color_space: 'linear' },
    height: { path: '/decal/ref-a_Height.webp', color_space: 'linear' },
  },
  thumbnail_path: '/decal/ref-a_Thumb.webp',
  width: 512,
  height: 512,
  ...overrides,
});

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

describe('resolveDecalHeightUrl (D-10, T-67-16)', () => {
  it('returns the asset URL of the manifest Height path for a known sourceRef', () => {
    expect(resolveDecalHeightUrl([makeDecalSet()], 'ref-a')).toBe(
      assetUrl('/decal/ref-a_Height.webp'),
    );
  });

  it('returns null when no decal set matches the sourceRef', () => {
    expect(resolveDecalHeightUrl([makeDecalSet()], 'ref-missing')).toBeNull();
    expect(resolveDecalHeightUrl([], 'ref-a')).toBeNull();
  });

  it('returns null when the Height path is empty or non-string', () => {
    const base = makeDecalSet();
    const emptyPath: MceDecalSet = {
      ...base,
      maps: { ...base.maps, height: { ...base.maps.height, path: '' } },
    };
    expect(resolveDecalHeightUrl([emptyPath], 'ref-a')).toBeNull();
    const nonString: MceDecalSet = {
      ...base,
      maps: {
        ...base.maps,
        height: { ...base.maps.height, path: undefined as unknown as string },
      },
    };
    expect(resolveDecalHeightUrl([nonString], 'ref-a')).toBeNull();
  });
});

describe('resolveDecalNormalUrl (67-UAT normal-detail mix)', () => {
  it('returns the asset URL of the manifest Normal path for a known sourceRef', () => {
    expect(resolveDecalNormalUrl([makeDecalSet()], 'ref-a')).toBe(
      assetUrl('/decal/ref-a_Normal.webp'),
    );
  });

  it('returns null when no decal set matches the sourceRef', () => {
    expect(resolveDecalNormalUrl([makeDecalSet()], 'ref-missing')).toBeNull();
    expect(resolveDecalNormalUrl([], 'ref-a')).toBeNull();
  });

  it('returns null when the Normal path is empty or non-string', () => {
    const base = makeDecalSet();
    const emptyPath: MceDecalSet = {
      ...base,
      maps: { ...base.maps, normal: { ...base.maps.normal, path: '' } },
    };
    expect(resolveDecalNormalUrl([emptyPath], 'ref-a')).toBeNull();
    const nonString: MceDecalSet = {
      ...base,
      maps: {
        ...base.maps,
        normal: { ...base.maps.normal, path: undefined as unknown as string },
      },
    };
    expect(resolveDecalNormalUrl([nonString], 'ref-a')).toBeNull();
  });
});

describe('resolveDecalAoUrl (67-UAT-2 micro-shadows)', () => {
  it('returns the asset URL of the manifest AO path for a known sourceRef', () => {
    expect(resolveDecalAoUrl([makeDecalSet()], 'ref-a')).toBe(assetUrl('/decal/ref-a_AO.webp'));
  });

  it('returns null when no decal set matches the sourceRef', () => {
    expect(resolveDecalAoUrl([makeDecalSet()], 'ref-missing')).toBeNull();
    expect(resolveDecalAoUrl([], 'ref-a')).toBeNull();
  });

  it('returns null when the AO path is empty or non-string', () => {
    const base = makeDecalSet();
    const emptyPath: MceDecalSet = {
      ...base,
      maps: { ...base.maps, ao: { ...base.maps.ao, path: '' } },
    };
    expect(resolveDecalAoUrl([emptyPath], 'ref-a')).toBeNull();
    const nonString: MceDecalSet = {
      ...base,
      maps: { ...base.maps, ao: { ...base.maps.ao, path: undefined as unknown as string } },
    };
    expect(resolveDecalAoUrl([nonString], 'ref-a')).toBeNull();
  });

  it('createDecalOcclusionImageLoader resolves null without loading when no URL matches', async () => {
    const loader = createDecalOcclusionImageLoader([]);
    await expect(loader('ref-a')).resolves.toBeNull();
  });
});

describe('loadDecalHeightBitmap (D-10, T-67-16)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const bitmap = (width = 400, height = 300) => ({
    width,
    height,
    close: vi.fn(),
  });

  it('fetches the URL and decodes with premultiplied alpha', async () => {
    const blob = new Blob(['height']);
    const decoded = bitmap();
    const fetchStub = vi.fn(async () => ({ ok: true, blob: async () => blob }));
    const createBitmapStub = vi.fn(async () => decoded);
    vi.stubGlobal('fetch', fetchStub);
    vi.stubGlobal('createImageBitmap', createBitmapStub);
    const result = await loadDecalHeightBitmap('efxasset://localhost/decal/ref-a_Height.webp');
    expect(result).toBe(decoded);
    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(fetchStub).toHaveBeenCalledWith('efxasset://localhost/decal/ref-a_Height.webp');
    expect(createBitmapStub).toHaveBeenCalledTimes(1);
    expect(createBitmapStub).toHaveBeenCalledWith(blob, { premultiplyAlpha: 'premultiply' });
  });

  it('resolves null when fetch rejects', async () => {
    const createBitmapStub = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network down');
    }));
    vi.stubGlobal('createImageBitmap', createBitmapStub);
    await expect(loadDecalHeightBitmap('efxasset://x')).resolves.toBeNull();
    expect(createBitmapStub).not.toHaveBeenCalled();
  });

  it('resolves null when the response is not ok and never decodes', async () => {
    const createBitmapStub = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, blob: vi.fn() })));
    vi.stubGlobal('createImageBitmap', createBitmapStub);
    await expect(loadDecalHeightBitmap('efxasset://x')).resolves.toBeNull();
    expect(createBitmapStub).not.toHaveBeenCalled();
  });

  it('resolves null when the decode rejects', async () => {
    const blob = new Blob(['x']);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => blob })));
    vi.stubGlobal('createImageBitmap', vi.fn(async () => {
      throw new Error('decode failed');
    }));
    await expect(loadDecalHeightBitmap('efxasset://x')).resolves.toBeNull();
  });

  it('closes and rejects a bitmap with non-positive or non-finite dimensions', async () => {
    const blob = new Blob(['x']);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => blob })));

    const zeroWidth = bitmap(0, 300);
    vi.stubGlobal('createImageBitmap', vi.fn(async () => zeroWidth));
    await expect(loadDecalHeightBitmap('efxasset://x')).resolves.toBeNull();
    expect(zeroWidth.close).toHaveBeenCalledTimes(1);

    const nanHeight = bitmap(400, Number.NaN);
    vi.stubGlobal('createImageBitmap', vi.fn(async () => nanHeight));
    await expect(loadDecalHeightBitmap('efxasset://x')).resolves.toBeNull();
    expect(nanHeight.close).toHaveBeenCalledTimes(1);
  });

  it('resolves null when fetch or createImageBitmap is unavailable', async () => {
    const createBitmapStub = vi.fn();
    vi.stubGlobal('fetch', undefined);
    vi.stubGlobal('createImageBitmap', createBitmapStub);
    await expect(loadDecalHeightBitmap('efxasset://x')).resolves.toBeNull();
    expect(createBitmapStub).not.toHaveBeenCalled();

    vi.stubGlobal('fetch', vi.fn());
    vi.stubGlobal('createImageBitmap', undefined);
    await expect(loadDecalHeightBitmap('efxasset://x')).resolves.toBeNull();
  });
});

describe('createDecalReliefDepositor (D-04, D-05, D-26, T-67-17)', () => {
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

  it('rasterizes at document resolution and deposits depth/opacity per active placement', async () => {
    stubDocument();
    const deposit = vi.fn();
    const resolveHeightImage = vi.fn(async (_sourceRef: string) => ({ width: 400, height: 300 }));
    const depositor = createDecalReliefDepositor({
      resolveHeightImage,
      deposit,
      width: 640,
      height: 360,
    });
    const placement = makePlacement({ reliefDepth: 0.6, opacity: 0.8 });
    await depositor([placement]);
    expect(resolveHeightImage).toHaveBeenCalledTimes(1);
    expect(resolveHeightImage).toHaveBeenCalledWith('ref-a');
    expect(deposit).toHaveBeenCalledTimes(1);
    const [raster, width, height, depth, opacity] = deposit.mock.calls[0]!;
    expect(raster).toBeInstanceOf(Uint8ClampedArray);
    expect(raster.length).toBe(640 * 360 * 4);
    expect(width).toBe(640);
    expect(height).toBe(360);
    expect(depth).toBe(0.6);
    expect(opacity).toBe(0.8);
    const targetCanvas = created[0]!;
    expect(targetCanvas.width).toBe(640);
    expect(targetCanvas.height).toBe(360);
    const draw = asDraw(targetCanvas.__ctx.ops.find((op) => op.type === 'drawImage'));
    expect(draw.args).toEqual([-100, -75, 200, 150]);
  });

  it('skips depth-0 placements without resolving the Height image', async () => {
    stubDocument();
    const deposit = vi.fn();
    const resolveHeightImage = vi.fn(async (_sourceRef: string) => ({ width: 400, height: 300 }));
    const depositor = createDecalReliefDepositor({
      resolveHeightImage,
      deposit,
      width: 640,
      height: 360,
    });
    await depositor([makePlacement({ reliefDepth: 0 })]);
    expect(resolveHeightImage).not.toHaveBeenCalled();
    expect(deposit).not.toHaveBeenCalled();
  });

  it('skips placements whose Height image is missing', async () => {
    stubDocument();
    const deposit = vi.fn();
    const depositor = createDecalReliefDepositor({
      resolveHeightImage: vi.fn(async () => null),
      deposit,
      width: 640,
      height: 360,
    });
    await depositor([makePlacement()]);
    expect(deposit).not.toHaveBeenCalled();
  });

  it('skips placements whose raster cannot be built', async () => {
    stubDocument();
    const deposit = vi.fn();
    const depositor = createDecalReliefDepositor({
      resolveHeightImage: vi.fn(async () => ({ width: 400, height: 300 })),
      deposit,
      width: 640,
      height: 360,
    });
    await depositor([makePlacement({ projectWidth: 0 })]);
    expect(deposit).not.toHaveBeenCalled();
  });

  it('deposits only the active placements in order across a mixed list', async () => {
    stubDocument();
    const deposit = vi.fn();
    const active = makePlacement({ photoId: 1, sourceRef: 'ref-a', reliefDepth: 0.4 });
    const depthZero = makePlacement({ photoId: 2, sourceRef: 'ref-b', reliefDepth: 0 });
    const missing = makePlacement({ photoId: 3, sourceRef: 'ref-missing', reliefDepth: 0.5 });
    const resolveHeightImage = vi.fn(async (sourceRef: string) =>
      sourceRef === 'ref-missing' ? null : ({ width: 400, height: 300 } as ReferenceStampSource),
    );
    const depositor = createDecalReliefDepositor({
      resolveHeightImage,
      deposit,
      width: 640,
      height: 360,
    });
    await depositor([active, depthZero, missing]);
    expect(resolveHeightImage.mock.calls.map((call) => call[0])).toEqual(['ref-a', 'ref-missing']);
    expect(deposit).toHaveBeenCalledTimes(1);
    expect(deposit.mock.calls[0]![3]).toBe(0.4);
    expect(deposit.mock.calls[0]![4]).toBe(1);
  });

  it('deposits the re-oriented Normal raster after the Height when normal ports are wired (67-UAT)', async () => {
    stubDocument();
    const deposit = vi.fn();
    const depositNormal = vi.fn();
    const resolveHeightImage = vi.fn(async (_sourceRef: string) => ({ width: 400, height: 300 }));
    const resolveNormalImage = vi.fn(async (_sourceRef: string) => ({ width: 256, height: 256 }));
    const depositor = createDecalReliefDepositor({
      resolveHeightImage,
      resolveNormalImage,
      deposit,
      depositNormal,
      width: 640,
      height: 360,
    });
    const placement = makePlacement({ reliefDepth: 0.6, opacity: 0.8 });
    await depositor([placement]);
    expect(resolveHeightImage).toHaveBeenCalledWith('ref-a');
    expect(resolveNormalImage).toHaveBeenCalledWith('ref-a');
    expect(deposit).toHaveBeenCalledTimes(1);
    expect(depositNormal).toHaveBeenCalledTimes(1);
    const [normalRaster, width, height, depth, opacity] = depositNormal.mock.calls[0]!;
    expect(normalRaster).toBeInstanceOf(Uint8ClampedArray);
    expect(normalRaster.length).toBe(640 * 360 * 4);
    expect([width, height, depth, opacity]).toEqual([640, 360, 0.6, 0.8]);
    // The Normal raster is a fresh buffer — never the Height raster.
    expect(normalRaster).not.toBe(deposit.mock.calls[0]![0]);
    // The Normal settles after the Height deposit (the same order the engine reads).
    expect(deposit.mock.invocationCallOrder[0]!).toBeLessThan(depositNormal.mock.invocationCallOrder[0]!);
  });

  it('skips only the normal deposit when the Normal image is missing (the Height deposit stands)', async () => {
    stubDocument();
    const deposit = vi.fn();
    const depositNormal = vi.fn();
    const depositor = createDecalReliefDepositor({
      resolveHeightImage: vi.fn(async () => ({ width: 400, height: 300 })),
      resolveNormalImage: vi.fn(async () => null),
      deposit,
      depositNormal,
      width: 640,
      height: 360,
    });
    await depositor([makePlacement()]);
    expect(deposit).toHaveBeenCalledTimes(1);
    expect(depositNormal).not.toHaveBeenCalled();
  });

  it('never resolves a Normal image when the deps carry no normal ports', async () => {
    stubDocument();
    const deposit = vi.fn();
    const resolveHeightImage = vi.fn(async () => ({ width: 400, height: 300 }));
    const depositor = createDecalReliefDepositor({
      resolveHeightImage,
      deposit,
      width: 640,
      height: 360,
    });
    await depositor([makePlacement()]);
    expect(deposit).toHaveBeenCalledTimes(1);
  });

  it('propagates a throw from deposit (fail-loud engine error)', async () => {
    stubDocument();
    const depositor = createDecalReliefDepositor({
      resolveHeightImage: vi.fn(async () => ({ width: 400, height: 300 })),
      deposit: () => {
        throw new Error('gpu boom');
      },
      width: 640,
      height: 360,
    });
    await expect(depositor([makePlacement()])).rejects.toThrow('gpu boom');
  });
});

describe('createDecalReliefDepositSeam (D-04, D-05, T-67-16, T-67-17)', () => {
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

  function stubDecode(bitmapWidth = 400, bitmapHeight = 300): {
    fetchStub: ReturnType<typeof vi.fn>;
    createBitmapStub: ReturnType<typeof vi.fn>;
    blob: Blob;
  } {
    const blob = new Blob(['height']);
    const fetchStub = vi.fn(async () => ({ ok: true, blob: async () => blob }));
    const createBitmapStub = vi.fn(async () => ({ width: bitmapWidth, height: bitmapHeight }));
    vi.stubGlobal('fetch', fetchStub);
    vi.stubGlobal('createImageBitmap', createBitmapStub);
    return { fetchStub, createBitmapStub, blob };
  }

  it('resolves the manifest Height URL, decodes once per URL and forwards the raster to the adapter seam', async () => {
    stubDocument();
    const { fetchStub, createBitmapStub } = stubDecode();
    const depositDecalRelief = vi.fn();
    const adapter = { depositDecalRelief } as unknown as EngineAdapter<AquarelleStrokePayload>;
    const seam = createDecalReliefDepositSeam(adapter, { width: 640, height: 360 }, [makeDecalSet()]);
    const first = makePlacement({ photoId: 1, reliefDepth: 0.5, opacity: 0.75 });
    const second = makePlacement({ photoId: 2, reliefDepth: 0.25, opacity: 0.5 });
    await seam([first, second], 0);

    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(fetchStub).toHaveBeenCalledWith(assetUrl('/decal/ref-a_Height.webp'));
    expect(createBitmapStub).toHaveBeenCalledTimes(1);
    expect(depositDecalRelief).toHaveBeenCalledTimes(2);
    const firstCall = depositDecalRelief.mock.calls[0]!;
    expect(firstCall[0]).toBeInstanceOf(Uint8ClampedArray);
    expect(firstCall[0].length).toBe(640 * 360 * 4);
    expect(firstCall.slice(1)).toEqual([640, 360, 0.5, 0.75]);
    expect(depositDecalRelief.mock.calls[1]!.slice(1)).toEqual([640, 360, 0.25, 0.5]);
    expect(created[0]!.width).toBe(640);
    expect(created[0]!.height).toBe(360);
  });

  it('also resolves the manifest Normal URL and forwards the detail raster when the adapter exposes depositDecalNormal (67-UAT)', async () => {
    stubDocument();
    const { fetchStub, createBitmapStub } = stubDecode();
    const depositDecalRelief = vi.fn();
    const depositDecalNormal = vi.fn();
    const adapter = { depositDecalRelief, depositDecalNormal } as unknown as EngineAdapter<AquarelleStrokePayload>;
    const seam = createDecalReliefDepositSeam(adapter, { width: 640, height: 360 }, [makeDecalSet()]);
    await seam([makePlacement({ reliefDepth: 0.5, opacity: 0.75 })], 0);

    expect(fetchStub).toHaveBeenCalledTimes(2);
    expect(fetchStub).toHaveBeenCalledWith(assetUrl('/decal/ref-a_Height.webp'));
    expect(fetchStub).toHaveBeenCalledWith(assetUrl('/decal/ref-a_Normal.webp'));
    expect(createBitmapStub).toHaveBeenCalledTimes(2);
    expect(depositDecalRelief).toHaveBeenCalledTimes(1);
    expect(depositDecalNormal).toHaveBeenCalledTimes(1);
    const normalCall = depositDecalNormal.mock.calls[0]!;
    expect(normalCall[0]).toBeInstanceOf(Uint8ClampedArray);
    expect(normalCall[0].length).toBe(640 * 360 * 4);
    expect(normalCall.slice(1)).toEqual([640, 360, 0.5, 0.75]);
  });

  it('is a no-op when the adapter does not expose depositDecalRelief', async () => {
    stubDocument();
    stubDecode();
    const adapter = {} as unknown as EngineAdapter<AquarelleStrokePayload>;
    const seam = createDecalReliefDepositSeam(adapter, { width: 640, height: 360 }, [makeDecalSet()]);
    await expect(seam([makePlacement()], 0)).resolves.toBeUndefined();
  });
});
