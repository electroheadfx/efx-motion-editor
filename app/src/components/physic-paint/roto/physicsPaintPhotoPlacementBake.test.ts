// ============================================================
//  physicsPaintPhotoPlacementBake.test.ts — the photo-under-sheet
//  compositor reusing the unchanged Phase-66 stamp law
//  (quick 261217-s2u, D-01 / D-03 / D-04).
//
//  Standing pins:
//    · combinePhotoUnderSheetPixels: white stamp = identity, white
//      sheet = stamp, [200,100,50] x [0,0,255] -> [150,50,50,255],
//      alpha 255, RangeError on bad dims / length mismatch
//    · createAquarellePhotoCompositor: empty / unresolved -> exact
//      input frame; zoom = width / projectWidth (geometry pin);
//      renderReferenceStampPixels + composeStampPixels(opacity);
//      timeline order; any throw -> input frame; invalid zoom skipped
//    · createAquarellePhotoBaseRaster (quick 261227-e2b): white-sheet
//      identity for a single normal placement; normal placements collapse
//      into one stamp; non-normal runs the sequential blend law; empty /
//      unresolved / throwing resolve / invalid size -> null
//    · module import allowlist: only the placement + stamp modules and
//      the payload event type — no brush/engine identifier
// ============================================================

import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { AquarellePhotoEvent, AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload';
import { createPhotoEvent } from '@efxlab/efx-watercolor/payload';
import { composeStampPixels } from './physicsPaintReferenceStamp';
import {
  blendChannel,
  combinePhotoByCoveragePixels,
  combinePhotoUnderSheetPixels,
  createAquarellePhotoBaseRaster,
  createAquarellePhotoCompositor,
  shadeStampBytes,
} from './physicsPaintPhotoPlacementBake';

interface FakeOp {
  type: string;
  args?: number[];
  source?: unknown;
  x?: number;
  y?: number;
  angle?: number;
}

class FakeContext {
  readonly canvas: FakeCanvas;
  readonly ops: FakeOp[] = [];
  readonly getImageDataCalls: number[][] = [];
  readonly putImageDataCalls: Array<{ data: Uint8ClampedArray<ArrayBufferLike>; x: number; y: number }> = [];
  readback: Uint8ClampedArray<ArrayBufferLike> = new Uint8ClampedArray(0);
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  imageSmoothingEnabled = false;
  throwOnGetImageData = false;
  whiteReadback = false;
  private readonly stack: Array<{ globalAlpha: number; globalCompositeOperation: string; imageSmoothingEnabled: boolean }> = [];

  constructor(canvas: FakeCanvas) {
    this.canvas = canvas;
  }

  private ensureReadback(length: number): void {
    if (this.readback.length === length) return;
    const next = new Uint8ClampedArray(length);
    if (this.whiteReadback) {
      next.fill(255);
    } else {
      for (let i = 0; i < length; i += 1) next[i] = (i * 7 + 3) & 0xff;
    }
    this.readback = next;
  }

  save(): void {
    this.ops.push({ type: 'save' });
    this.stack.push({
      globalAlpha: this.globalAlpha,
      globalCompositeOperation: this.globalCompositeOperation,
      imageSmoothingEnabled: this.imageSmoothingEnabled,
    });
  }

  restore(): void {
    this.ops.push({ type: 'restore' });
    const top = this.stack.pop();
    if (!top) return;
    this.globalAlpha = top.globalAlpha;
    this.globalCompositeOperation = top.globalCompositeOperation;
    this.imageSmoothingEnabled = top.imageSmoothingEnabled;
  }

  translate(x: number, y: number): void {
    this.ops.push({ type: 'translate', x, y });
  }

  rotate(angle: number): void {
    this.ops.push({ type: 'rotate', angle });
  }

  drawImage(source: unknown, ...args: number[]): void {
    this.ops.push({ type: 'drawImage', source, args });
  }

  getImageData(x: number, y: number, width: number, height: number): { data: Uint8ClampedArray; width: number; height: number } {
    this.getImageDataCalls.push([x, y, width, height]);
    if (this.throwOnGetImageData) throw new Error('getImageData boom');
    this.ensureReadback(Math.max(0, width * height * 4));
    return { data: this.readback, width, height };
  }

  putImageData(data: { data: Uint8ClampedArray<ArrayBufferLike> }, x: number, y: number): void {
    this.putImageDataCalls.push({ data: data.data, x, y });
    this.readback = data.data;
  }

  createImageData(width: number, height: number): { data: Uint8ClampedArray; width: number; height: number } {
    return { data: new Uint8ClampedArray(Math.max(0, width * height * 4)), width, height };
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

function makePlacement(overrides: Partial<Parameters<typeof createPhotoEvent>[0]> = {}): AquarellePhotoEvent {
  return createPhotoEvent({
    tick: 0,
    recordedOrder: 1,
    photoId: 1,
    playFrame: 0,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 5, y: -3, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 1,
    projectWidth: 200,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  });
}

function patternBytes(byteLength: number): Uint8Array {
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i += 1) bytes[i] = (i * 7 + 3) & 0xff;
  return bytes;
}

function presenceFrom(stampPx: Uint8Array, opacity: number): Uint8Array {
  const clamped = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 0;
  const presence = new Uint8Array(stampPx.length);
  for (let i = 0; i < stampPx.length; i += 4) {
    const byte = Math.min(255, Math.max(0, Math.round(stampPx[i + 3] * clamped)));
    presence[i] = byte;
    presence[i + 1] = byte;
    presence[i + 2] = byte;
    presence[i + 3] = byte;
  }
  return presence;
}

describe('combinePhotoUnderSheetPixels', () => {
  it('is the identity for a white stamp (all 255)', () => {
    const sheet = new Uint8Array([200, 100, 50, 255, 12, 34, 56, 255]);
    const stamp = new Uint8Array(8).fill(255);
    const out = combinePhotoUnderSheetPixels(sheet, stamp, 2, 1);
    expect(Array.from(out)).toEqual(Array.from(sheet));
  });

  it('equals the stamp when the sheet is white', () => {
    const sheet = new Uint8Array(8).fill(255);
    const stamp = new Uint8Array([0, 0, 255, 128, 10, 20, 30, 255]);
    const out = combinePhotoUnderSheetPixels(sheet, stamp, 2, 1);
    expect(Array.from(out)).toEqual([0, 0, 255, 255, 10, 20, 30, 255]);
  });

  it('multiplies the photo under the sheet in transmittance: [200,100,50] x [0,0,255] -> [150,50,50,255]', () => {
    const sheet = new Uint8Array([200, 100, 50, 255]);
    const stamp = new Uint8Array([0, 0, 255, 255]);
    const out = combinePhotoUnderSheetPixels(sheet, stamp, 1, 1);
    expect(Array.from(out)).toEqual([150, 50, 50, 255]);
  });

  it('writes alpha 255 for every pixel', () => {
    const sheet = new Uint8Array([0, 0, 0, 0, 255, 255, 255, 0]);
    const stamp = new Uint8Array([100, 150, 200, 0, 50, 60, 70, 10]);
    const out = combinePhotoUnderSheetPixels(sheet, stamp, 2, 1);
    expect(out[3]).toBe(255);
    expect(out[7]).toBe(255);
  });

  it('throws RangeError on non-positive dims or length mismatch', () => {
    const sheet = new Uint8Array(16);
    const stamp = new Uint8Array(16);
    expect(() => combinePhotoUnderSheetPixels(sheet, stamp, 0, 4)).toThrow(RangeError);
    expect(() => combinePhotoUnderSheetPixels(sheet, stamp, 4, 0)).toThrow(RangeError);
    expect(() => combinePhotoUnderSheetPixels(sheet, stamp, -2, 2)).toThrow(RangeError);
    expect(() => combinePhotoUnderSheetPixels(sheet, stamp, 1.5, 2)).toThrow(RangeError);
    expect(() => combinePhotoUnderSheetPixels(new Uint8Array(12), stamp, 2, 2)).toThrow(RangeError);
    expect(() => combinePhotoUnderSheetPixels(sheet, new Uint8Array(12), 2, 2)).toThrow(RangeError);
  });

  it('folds the relief shade in linear light (Phase 67, D-19 · 67-UAT): white sheet + shade 0.5 lands on the lit factor', () => {
    const sheet = new Uint8Array(4).fill(255);
    const stamp = new Uint8Array([200, 100, 50, 255]);
    // R = round(128 + (shade - 1) * 128) → 64 = shade 0.5; G = 0 (no glint).
    // Null presence is all-masked: factor = 0.5 * DECAL_STAMP_LIGHT (1.5) =
    // 0.75, then the 67-UAT-2 linear saturation curve (1.06).
    const shade = new Uint8Array([64, 0, 0, 255]);
    const out = combinePhotoUnderSheetPixels(sheet, stamp, 1, 1, 'normal', null, shade);
    expect(Array.from(out)).toEqual([179, 85, 34, 255]);
  });

  it('keeps the neutral relief shade byte (128, 0) identical to the unshaded combine where the presence mask is 0', () => {
    const sheet = new Uint8Array([200, 100, 50, 255]);
    const stamp = new Uint8Array([0, 0, 255, 255]);
    const neutral = new Uint8Array([128, 0, 0, 255]);
    const empty = new Uint8Array(4); // mask 0 — the white matte is never lit
    expect(Array.from(combinePhotoUnderSheetPixels(sheet, stamp, 1, 1, 'normal', empty, neutral))).toEqual(
      Array.from(combinePhotoUnderSheetPixels(sheet, stamp, 1, 1)),
    );
  });

  it('adds the crest glint additively and clamps at 255', () => {
    const sheet = new Uint8Array(4).fill(255);
    const stamp = new Uint8Array([200, 100, 50, 255]);
    const shade = new Uint8Array([128, 80, 0, 255]); // shade 1 + glint 80 (light level 1.5 → [243, 119, 49])
    const out = combinePhotoUnderSheetPixels(sheet, stamp, 1, 1, 'normal', null, shade);
    expect(Array.from(out)).toEqual([255, 199, 129, 255]);
  });

  it('folds the AO occlusion raster through the shade fold and guards its length', () => {
    const sheet = new Uint8Array(4).fill(255);
    const stamp = new Uint8Array([200, 100, 50, 255]);
    const neutral = new Uint8Array([128, 0, 0, 255]);
    const ao = new Uint8Array([128, 128, 128, 255]);
    expect(Array.from(combinePhotoUnderSheetPixels(sheet, stamp, 1, 1, 'normal', null, neutral, ao)))
      .toEqual([102, 46, 15, 255]);
    expect(() =>
      combinePhotoUnderSheetPixels(sheet, stamp, 1, 1, 'normal', null, neutral, new Uint8Array(8)),
    ).toThrow(RangeError);
  });

  it('throws RangeError on a relief shade length mismatch', () => {
    const sheet = new Uint8Array(16);
    const stamp = new Uint8Array(16);
    expect(() =>
      combinePhotoUnderSheetPixels(sheet, stamp, 2, 2, 'normal', null, new Uint8Array(12)),
    ).toThrow(RangeError);
  });
});

describe('shadeStampBytes (Phase 67 / PROJ-13, D-19 · 67-UAT linear-light lighting)', () => {
  it('copies the stamp byte-for-byte where the presence mask is 0 (the white matte is never lit)', () => {
    const stamp = new Uint8Array([200, 100, 50, 255, 10, 20, 30, 128]);
    const shade = new Uint8Array([64, 0, 0, 255, 64, 0, 0, 255]);
    const presence = new Uint8Array(8); // mask 0 everywhere
    expect(Array.from(shadeStampBytes(stamp, shade, 2, 1, presence))).toEqual(Array.from(stamp));
  });

  it('multiplies the stamp in linear light: neutral shade rides the light level, dark/bright scale it', () => {
    const stamp = new Uint8Array([200, 100, 50, 255]);
    const neutral = new Uint8Array([128, 0, 0, 255]);
    // Neutral shade (128) still applies the net light level (DECAL_STAMP_LIGHT 1.5).
    expect(Array.from(shadeStampBytes(stamp, neutral, 1, 1))).toEqual([243, 119, 49, 255]);
    const dark = new Uint8Array([64, 0, 0, 255]); // shade 0.5 → factor 0.75
    expect(Array.from(shadeStampBytes(stamp, dark, 1, 1))).toEqual([179, 85, 34, 255]);
    const bright = new Uint8Array([192, 0, 0, 255]); // shade 1.5 → factor 2.25
    expect(Array.from(shadeStampBytes(stamp, bright, 1, 1))).toEqual([255, 143, 61, 255]);
    // The crest glint adds on top as a byte after the sRGB encode.
    const glint = new Uint8Array([64, 20, 0, 255]);
    expect(Array.from(shadeStampBytes(stamp, glint, 1, 1))).toEqual([199, 105, 54, 255]);
  });

  it('scales the light level by the presence mask and keeps the stamp alpha', () => {
    const stamp = new Uint8Array([200, 100, 50, 77]);
    const neutral = new Uint8Array([128, 0, 0, 255]);
    const half = new Uint8Array([128, 128, 128, 128]); // mask 128/255
    expect(Array.from(shadeStampBytes(stamp, neutral, 1, 1, half))).toEqual([225, 109, 45, 77]);
  });

  it('multiplies the AO map in linear light, mask-gated (67-UAT-2 micro-shadows)', () => {
    const stamp = new Uint8Array([200, 100, 50, 255]);
    const neutral = new Uint8Array([128, 0, 0, 255]);
    // AO byte 128 → sRGB-decoded 0.502^2.4... raised to DECAL_STAMP_AO 1.25.
    const ao = new Uint8Array([128, 128, 128, 255]);
    expect(Array.from(shadeStampBytes(stamp, neutral, 1, 1, null, ao))).toEqual([102, 46, 15, 255]);
    // AO 255 (white = no occlusion) leaves the neutral fold unchanged.
    const white = new Uint8Array([255, 255, 255, 255]);
    expect(Array.from(shadeStampBytes(stamp, neutral, 1, 1, null, white))).toEqual(
      Array.from(shadeStampBytes(stamp, neutral, 1, 1)),
    );
    // A mask-0 texel copies the stamp byte-for-byte even with a dark occlusion raster.
    const darkAo = new Uint8Array([0, 0, 0, 255]);
    const empty = new Uint8Array(4);
    expect(Array.from(shadeStampBytes(stamp, neutral, 1, 1, empty, darkAo))).toEqual(Array.from(stamp));
    // Occlusion length mismatch throws.
    expect(() => shadeStampBytes(stamp, neutral, 1, 1, null, new Uint8Array(8))).toThrow(RangeError);
  });

  it('throws RangeError on non-positive dims or a length mismatch (presence included)', () => {
    const stamp = new Uint8Array([200, 100, 50, 77]);
    const shade = new Uint8Array([64, 0, 0, 255]);
    expect(shadeStampBytes(stamp, shade, 1, 1)[3]).toBe(77);
    expect(() => shadeStampBytes(stamp, shade, 0, 1)).toThrow(RangeError);
    expect(() => shadeStampBytes(stamp, shade, 2, 1)).toThrow(RangeError);
    expect(() => shadeStampBytes(stamp, new Uint8Array(4), 1, 1)).not.toThrow();
    expect(() => shadeStampBytes(stamp, new Uint8Array(8), 1, 1)).toThrow(RangeError);
    expect(() => shadeStampBytes(stamp, shade, 1, 1, new Uint8Array(8))).toThrow(RangeError);
  });
});

describe('createAquarellePhotoCompositor', () => {
  let created: FakeCanvas[] = [];
  let sourceImage: { width: number; height: number };

  function stubDocument(options: { throwOnCreate?: boolean; whiteFirst?: boolean } = {}): void {
    created = [];
    vi.stubGlobal('document', {
      createElement: (tagName: string) => {
        expect(tagName).toBe('canvas');
        if (options.throwOnCreate) throw new Error('createElement boom');
        const canvas = new FakeCanvas();
        if (options.whiteFirst && created.length === 0) canvas.__ctx.whiteReadback = true;
        created.push(canvas);
        return canvas;
      },
    });
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    created = [];
    sourceImage = { width: 40, height: 30 };
  });

  it('returns the exact input frame when placements are empty', async () => {
    stubDocument();
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(frame, [], 0, 100, 50);
    expect(result).toBe(frame);
    expect(created).toHaveLength(0);
  });

  it('returns the exact input frame when every resolveImage resolves null (D-03)', async () => {
    stubDocument();
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => null });
    const result = await compositor(frame, [makePlacement()], 0, 100, 50);
    expect(result).toBe(frame);
    expect(created).toHaveLength(0);
  });

  it('uses zoom = width / projectWidth, renders the stamp and composes at the placement opacity', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const placement = makePlacement({ opacity: 0.5, projectWidth: 200 });
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(frame, [placement], 0, 100, 50);

    // Document creation order: main compositor canvas (100x50), the stamp
    // target canvas (100x50), the prefilter canvas (20x15 at zoom 0.5).
    expect(created).toHaveLength(3);
    const [main, target, prefilter] = created;
    expect([main!.width, main!.height]).toEqual([100, 50]);
    expect([target!.width, target!.height]).toEqual([100, 50]);
    expect([prefilter!.width, prefilter!.height]).toEqual([20, 15]);

    // Zoom 0.5 geometry: centerX = 50 + 5*0.5 = 52.5, centerY = 25 + (-3)*0.5
    // = 23.5, drawWidth = 40*0.5 = 20, drawHeight = 30*0.5 = 15.
    const translate = target!.__ctx.ops.find((op) => op.type === 'translate');
    expect(translate).toMatchObject({ x: 52.5, y: 23.5 });
    const stampDraw = target!.__ctx.ops.find((op) => op.type === 'drawImage');
    expect(stampDraw?.args).toEqual([-10, -7.5, 20, 15]);

    // Main canvas: drawn from the input frame, read back, then the combined
    // pixels written back via putImageData.
    const mainDraw = main!.__ctx.ops.find((op) => op.type === 'drawImage');
    expect(mainDraw?.source).toBe(frame);
    expect(mainDraw?.args).toEqual([0, 0, 100, 50]);
    expect(main!.__ctx.getImageDataCalls).toEqual([[0, 0, 100, 50]]);
    expect(main!.__ctx.putImageDataCalls).toHaveLength(1);

    // White sheet readback -> sheetT all white -> combine(white, stampT) = stampT.
    // stampT = composeStampPixels(whiteStamp, stampPx, 100, 50, 0.5).
    const stampPx = target!.__ctx.readback;
    const expected = composeStampPixels(new Uint8Array(100 * 50 * 4).fill(255), stampPx, 100, 50, 0.5);
    expect(Array.from(main!.__ctx.putImageDataCalls[0]!.data)).toEqual(Array.from(expected));
    expect(result).toBe(main);
  });

  it('composes two placements in timeline order', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const calls: string[] = [];
    const sources = new Map<string, { width: number; height: number }>([
      ['ref-a', { width: 40, height: 30 }],
      ['ref-b', { width: 40, height: 30 }],
    ]);
    const placementA = makePlacement({ photoId: 1, sourceRef: 'ref-a', opacity: 1 });
    const placementB = makePlacement({ photoId: 2, sourceRef: 'ref-b', opacity: 1 });
    const compositor = createAquarellePhotoCompositor({
      resolveImage: (sourceRef) => {
        calls.push(sourceRef);
        return sources.get(sourceRef) ?? null;
      },
    });
    await compositor(frame, [placementA, placementB], 0, 100, 50);
    expect(calls).toEqual(['ref-a', 'ref-b']);
    // main canvas + (target, prefilter) per placement.
    expect(created).toHaveLength(5);
    const [main, targetA, prefilterA, targetB] = created;
    expect(prefilterA!.width).toBeGreaterThan(0);
    expect(main!.__ctx.putImageDataCalls).toHaveLength(1);
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const first = composeStampPixels(white, targetA!.__ctx.readback, 100, 50, 1);
    const second = composeStampPixels(first, targetB!.__ctx.readback, 100, 50, 1);
    expect(Array.from(main!.__ctx.putImageDataCalls[0]!.data)).toEqual(Array.from(second));
  });

  it('hands each placement AO map into the stamp fold (67-UAT-2 micro-shadows)', async () => {
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const placement = makePlacement({ opacity: 1, projectWidth: 200 });
    const shadeCanvas = new FakeCanvas();
    shadeCanvas.width = 100;
    shadeCanvas.height = 50;
    shadeCanvas.__ctx.getImageData(0, 0, 100, 50); // seed the deterministic readback

    const run = async (withAo: boolean) => {
      stubDocument({ whiteFirst: true });
      const resolved: string[] = [];
      const compositor = createAquarellePhotoCompositor(withAo
        ? {
            resolveImage: () => sourceImage,
            resolveOcclusionImage: async (sourceRef: string) => {
              resolved.push(sourceRef);
              return { width: 40, height: 30 };
            },
          }
        : { resolveImage: () => sourceImage });
      await compositor(
        frame, [placement], 0, 100, 50, null, shadeCanvas as unknown as CanvasImageSource,
      );
      return {
        resolved,
        canvases: created.length,
        data: created[0]!.__ctx.putImageDataCalls[0]!.data as Uint8ClampedArray,
      };
    };

    const plain = await run(false);
    const aoRun = await run(true);
    expect(plain.resolved).toEqual([]);
    expect(aoRun.resolved).toEqual(['ref-a']);
    // AO adds the AO stamp target + its prefilter canvas; the diffuse
    // prefilter canvas is memoized by source object across the two runs.
    expect(plain.canvases).toBe(3);
    expect(aoRun.canvases).toBe(4);
    // The AO multiply lands in the emitted pixels.
    expect(Array.from(aoRun.data)).not.toEqual(Array.from(plain.data));
  });

  it('applies the placement colour grade to the diffuse stamp (67-UAT-2)', async () => {
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const run = async (placement: AquarellePhotoEvent) => {
      stubDocument({ whiteFirst: true });
      const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
      await compositor(frame, [placement], 0, 100, 50);
      return created[0]!.__ctx.putImageDataCalls[0]!.data as Uint8ClampedArray;
    };
    const neutral = await run(makePlacement({ opacity: 1, projectWidth: 200 }));
    const hueOnly = await run(makePlacement({ opacity: 1, projectWidth: 200, hue: 120 }));
    const exposureOnly = await run(makePlacement({ opacity: 1, projectWidth: 200, exposure: 1 }));
    const contrastOnly = await run(makePlacement({ opacity: 1, projectWidth: 200, contrast: 0.6 }));
    // Each grade axis lands in the emitted pixels.
    expect(Array.from(hueOnly)).not.toEqual(Array.from(neutral));
    expect(Array.from(exposureOnly)).not.toEqual(Array.from(neutral));
    expect(Array.from(contrastOnly)).not.toEqual(Array.from(neutral));
    // A neutral grade (absent fields = 0) stays the ungraded baseline.
    const neutralAgain = await run(makePlacement({ opacity: 1, projectWidth: 200 }));
    expect(Array.from(neutralAgain)).toEqual(Array.from(neutral));
  });

  it('returns the input frame when resolveImage throws or canvas creation / getImageData throws', async () => {
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;

    stubDocument();
    const throwingResolve = createAquarellePhotoCompositor({
      resolveImage: () => {
        throw new Error('resolve boom');
      },
    });
    await expect(throwingResolve(frame, [makePlacement()], 0, 100, 50)).resolves.toBe(frame);

    stubDocument({ throwOnCreate: true });
    const createBoom = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    await expect(createBoom(frame, [makePlacement()], 0, 100, 50)).resolves.toBe(frame);

    stubDocument();
    const getDataBoom = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    // Patch the next created main canvas context to throw from getImageData
    // before the call: replace document.createElement once.
    let first = true;
    vi.stubGlobal('document', {
      createElement: (tagName: string) => {
        expect(tagName).toBe('canvas');
        const canvas = new FakeCanvas();
        if (first) {
          first = false;
          canvas.__ctx.throwOnGetImageData = true;
        }
        created.push(canvas);
        return canvas;
      },
    });
    await expect(getDataBoom(frame, [makePlacement()], 0, 100, 50)).resolves.toBe(frame);
  });

  it('skips placements with projectWidth <= 0 or non-finite', async () => {
    stubDocument();
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    // createPhotoEvent refuses these at construction; the compositor is
    // defensive against malformed events arriving from a stored timeline.
    const base = makePlacement();
    const zero = { ...base, photoId: 1, projectWidth: 0 } as AquarellePhotoEvent;
    const nan = { ...base, photoId: 2, projectWidth: Number.NaN } as AquarellePhotoEvent;
    const negative = { ...base, photoId: 3, projectWidth: -50 } as AquarellePhotoEvent;
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(frame, [zero, nan, negative], 0, 100, 50);
    expect(result).toBe(frame);
    expect(created).toHaveLength(0);
  });

  it('skips unresolved placements but still composites the resolved one', async () => {
    stubDocument();
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const missing = makePlacement({ photoId: 1, sourceRef: 'missing', opacity: 1 });
    const found = makePlacement({ photoId: 2, sourceRef: 'ref-a', opacity: 1 });
    const compositor = createAquarellePhotoCompositor({
      resolveImage: (sourceRef) => (sourceRef === 'ref-a' ? sourceImage : null),
    });
    const result = await compositor(frame, [missing, found], 0, 100, 50);
    expect(result).not.toBe(frame);
    // main + one target + one prefilter
    expect(created).toHaveLength(3);
  });

  it('uses the engine dab law when the bake hands its coverage raster (cover 255 = sheet alone)', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const coverage = new FakeCanvas();
    coverage.width = 100;
    coverage.height = 50;
    const coverBytes = new Uint8ClampedArray(100 * 50 * 4);
    for (let i = 0; i < coverBytes.length; i += 4) {
      coverBytes[i] = 255;
      coverBytes[i + 3] = 255;
    }
    coverage.__ctx.readback = coverBytes;
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(frame, [makePlacement({ opacity: 1 })], 0, 100, 50, coverage as unknown as CanvasImageSource);
    expect(result).not.toBe(frame);
    const main = created[0]!;
    expect(main.__ctx.putImageDataCalls).toHaveLength(1);
    // White sheet + full cover: the dab replaced the photo → the sheet alone
    // (the pigment-alpha combine would have emitted the stamp instead).
    const data = main.__ctx.putImageDataCalls[0]!.data;
    expect(Array.from(data.slice(0, 4))).toEqual([255, 255, 255, 255]);
    expect(Array.from(data.slice(-4))).toEqual([255, 255, 255, 255]);
  });

  it('keeps the pigment-alpha combine as the fallback when no coverage is handed', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(frame, [makePlacement({ opacity: 0.5 })], 0, 100, 50, null);
    expect(result).not.toBe(frame);
    const [main, target] = created;
    const stamp = composeStampPixels(new Uint8Array(100 * 50 * 4).fill(255), target!.__ctx.readback, 100, 50, 0.5);
    const data = main!.__ctx.putImageDataCalls[0]!.data;
    // White sheet → the combine emits the white-matted stamp itself.
    for (let i = 0; i < 16; i += 1) {
      expect(Math.abs(data[i]! - stamp[i]!)).toBeLessThanOrEqual(1);
    }
  });

  it('folds the relief shade raster handed by the bake onto the decal stamp (Phase 67, D-19)', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const coverage = new FakeCanvas();
    coverage.width = 100;
    coverage.height = 50;
    const coverBytes = new Uint8ClampedArray(100 * 50 * 4); // cover 0 → the photo shows
    coverage.__ctx.readback = coverBytes;
    const reliefShade = new FakeCanvas();
    reliefShade.width = 100;
    reliefShade.height = 50;
    const shadeBytes = new Uint8ClampedArray(100 * 50 * 4);
    for (let i = 0; i < shadeBytes.length; i += 4) {
      shadeBytes[i] = 64; // R = shade 0.5
      shadeBytes[i + 1] = 0;
      shadeBytes[i + 3] = 255;
    }
    reliefShade.__ctx.readback = shadeBytes;
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(
      frame,
      [makePlacement({ opacity: 1 })],
      0,
      100,
      50,
      coverage as unknown as CanvasImageSource,
      reliefShade as unknown as CanvasImageSource,
    );
    expect(result).not.toBe(frame);
    const main = created[0]!;
    const data = Array.from(main.__ctx.putImageDataCalls[0]!.data);
    const stampPx = patternBytes(100 * 50 * 4);
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const stampT = composeStampPixels(white, stampPx, 100, 50, 1);
    // 67-UAT: the normal path now hands the stamp presence mask to the fold
    // (the light level lands on decal texels only).
    const presence = presenceFrom(stampPx, 1);
    const expected = Array.from(
      combinePhotoByCoveragePixels(white, stampT, coverBytes, 100, 50, 'normal', presence, shadeBytes),
    );
    expect(data).toEqual(expected);
    // The shade actually changed the output — an unshaded combine differs.
    expect(data).not.toEqual(Array.from(combinePhotoByCoveragePixels(white, stampT, coverBytes, 100, 50)));
  });

  it('takes the unchanged single-stamp path when every resolved placement is normal', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(
      frame,
      [makePlacement({ photoId: 1, opacity: 1 }), makePlacement({ photoId: 2, opacity: 0.5 })],
      0,
      100,
      50,
    );
    expect(result).not.toBe(frame);
    // main + targetA + prefilterA (cached) + targetB
    expect(created).toHaveLength(4);
    const main = created[0]!;
    const stampPx = patternBytes(100 * 50 * 4);
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const first = composeStampPixels(white, stampPx, 100, 50, 1);
    const second = composeStampPixels(first, stampPx, 100, 50, 0.5);
    expect(Array.from(main.__ctx.putImageDataCalls[0]!.data)).toEqual(Array.from(second));
  });

  it('applies a single non-normal fallback placement through the presence-masked blend law', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const placement = makePlacement({ blendMode: 'multiply', opacity: 0.5 });
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    const result = await compositor(frame, [placement], 0, 100, 50);
    expect(result).not.toBe(frame);
    const [main, target] = created;
    const stampPx = patternBytes(100 * 50 * 4);
    expect(Array.from(target!.__ctx.readback)).toEqual(Array.from(stampPx));
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const stampT = composeStampPixels(white, stampPx, 100, 50, 0.5);
    const presence = presenceFrom(stampPx, 0.5);
    const expected = combinePhotoUnderSheetPixels(white, stampT, 100, 50, 'multiply', presence);
    const data = Array.from(main!.__ctx.putImageDataCalls[0]!.data);
    expect(data).toEqual(Array.from(expected));
    // The presence-masked multiply over white differs from the plain stamp.
    expect(data).not.toEqual(Array.from(combinePhotoUnderSheetPixels(white, stampT, 100, 50)));
  });

  it('screen, overlay and add over a white backdrop emit white', async () => {
    for (const blendMode of ['screen', 'overlay', 'add'] as const) {
      stubDocument({ whiteFirst: true });
      sourceImage = { width: 40, height: 30 };
      const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
      const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
      const result = await compositor(frame, [makePlacement({ blendMode, opacity: 1 })], 0, 100, 50);
      expect(result, blendMode).not.toBe(frame);
      const main = created[0]!;
      const data = main.__ctx.putImageDataCalls[0]!.data;
      expect(Array.from(data.slice(0, 20)), blendMode).toEqual(new Array(20).fill(255));
      expect(Array.from(data.slice(-20)), blendMode).toEqual(new Array(20).fill(255));
    }
  });

  it('applies non-normal placements in timeline order onto the running result', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const placementA = makePlacement({ photoId: 1, opacity: 1, blendMode: 'normal' });
    const placementB = makePlacement({ photoId: 2, opacity: 1, blendMode: 'overlay' });
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    await compositor(frame, [placementA, placementB], 0, 100, 50);
    // main + targetA + prefilterA + targetB
    expect(created).toHaveLength(4);
    const [main, targetA, , targetB] = created;
    const stampPx = patternBytes(100 * 50 * 4);
    expect(Array.from(targetA!.__ctx.readback)).toEqual(Array.from(stampPx));
    expect(Array.from(targetB!.__ctx.readback)).toEqual(Array.from(stampPx));
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const stampA = composeStampPixels(white, stampPx, 100, 50, 1);
    const afterA = combinePhotoUnderSheetPixels(white, stampA, 100, 50, 'normal', presenceFrom(stampPx, 1));
    const stampB = composeStampPixels(white, stampPx, 100, 50, 1);
    const expected = combinePhotoUnderSheetPixels(afterA, stampB, 100, 50, 'overlay', presenceFrom(stampPx, 1));
    expect(Array.from(main!.__ctx.putImageDataCalls[0]!.data)).toEqual(Array.from(expected));
  });

  it('hands the presence mask and blend mode to the coverage combine', async () => {
    stubDocument({ whiteFirst: true });
    sourceImage = { width: 40, height: 30 };
    const frame = { width: 100, height: 50 } as unknown as CanvasImageSource;
    const coverage = new FakeCanvas();
    coverage.width = 100;
    coverage.height = 50;
    const coverBytes = new Uint8ClampedArray(100 * 50 * 4);
    for (let i = 0; i < coverBytes.length; i += 4) {
      coverBytes[i] = 128;
      coverBytes[i + 3] = 255;
    }
    coverage.__ctx.readback = coverBytes;
    const placement = makePlacement({ blendMode: 'overlay', opacity: 1 });
    const compositor = createAquarellePhotoCompositor({ resolveImage: () => sourceImage });
    await compositor(frame, [placement], 0, 100, 50, coverage as unknown as CanvasImageSource);
    const main = created[0]!;
    const stampPx = patternBytes(100 * 50 * 4);
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const stampT = composeStampPixels(white, stampPx, 100, 50, 1);
    const expected = combinePhotoByCoveragePixels(
      white,
      stampT,
      coverBytes,
      100,
      50,
      'overlay',
      presenceFrom(stampPx, 1),
    );
    expect(Array.from(main.__ctx.putImageDataCalls[0]!.data)).toEqual(Array.from(expected));
  });
});

describe('createAquarellePhotoBaseRaster (quick 261227-e2b)', () => {
  let created: FakeCanvas[] = [];
  let sourceImage: { width: number; height: number };

  function stubDocument(options: { throwOnCreate?: boolean } = {}): void {
    created = [];
    vi.stubGlobal('document', {
      createElement: (tagName: string) => {
        expect(tagName).toBe('canvas');
        if (options.throwOnCreate) throw new Error('createElement boom');
        const canvas = new FakeCanvas();
        created.push(canvas);
        return canvas;
      },
    });
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    created = [];
    sourceImage = { width: 40, height: 30 };
  });

  it('renders a single normal placement on a white sheet as the plain stamp transmittance', () => {
    stubDocument();
    sourceImage = { width: 40, height: 30 };
    const raster = createAquarellePhotoBaseRaster(
      { resolveImage: () => sourceImage },
      { width: 100, height: 50 },
    );
    const canvas = raster([makePlacement({ opacity: 1, projectWidth: 200 })]);
    expect(canvas).toBe(created[0]);
    expect([canvas!.width, canvas!.height]).toEqual([100, 50]);
    // base raster canvas + stamp target canvas + prefilter canvas
    expect(created).toHaveLength(3);
    const stampPx = patternBytes(100 * 50 * 4);
    expect(Array.from(created[1]!.__ctx.readback)).toEqual(Array.from(stampPx));
    expect(created[0]!.__ctx.putImageDataCalls).toHaveLength(1);
    expect(created[0]!.__ctx.putImageDataCalls[0]!.x).toBe(0);
    expect(created[0]!.__ctx.putImageDataCalls[0]!.y).toBe(0);
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    // White sheet identity: combine(white, stampT) = stampT = the plain
    // straight-alpha stamp over a white matte (alpha forced 255).
    const expected = composeStampPixels(white, stampPx, 100, 50, 1);
    expect(Array.from(created[0]!.__ctx.putImageDataCalls[0]!.data)).toEqual(Array.from(expected));
  });

  it('collapses two normal placements into one stamp pass in timeline order', () => {
    stubDocument();
    sourceImage = { width: 40, height: 30 };
    const raster = createAquarellePhotoBaseRaster(
      { resolveImage: () => sourceImage },
      { width: 100, height: 50 },
    );
    const canvas = raster([
      makePlacement({ photoId: 1, opacity: 1, projectWidth: 200 }),
      makePlacement({ photoId: 2, opacity: 0.5, projectWidth: 200 }),
    ]);
    expect(canvas).toBe(created[0]);
    // base + targetA + prefilterA (cached per source) + targetB
    expect(created).toHaveLength(4);
    const stampPx = patternBytes(100 * 50 * 4);
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const first = composeStampPixels(white, stampPx, 100, 50, 1);
    const second = composeStampPixels(first, stampPx, 100, 50, 0.5);
    expect(created[0]!.__ctx.putImageDataCalls).toHaveLength(1);
    expect(Array.from(created[0]!.__ctx.putImageDataCalls[0]!.data)).toEqual(Array.from(second));
  });

  it('combines a single non-normal (screen) placement through the sequential blend law', () => {
    stubDocument();
    sourceImage = { width: 40, height: 30 };
    const raster = createAquarellePhotoBaseRaster(
      { resolveImage: () => sourceImage },
      { width: 100, height: 50 },
    );
    const canvas = raster([makePlacement({ blendMode: 'screen', opacity: 1, projectWidth: 200 })]);
    expect(canvas).toBe(created[0]);
    expect(created).toHaveLength(3);
    const [base, target] = created;
    const stampPx = patternBytes(100 * 50 * 4);
    expect(Array.from(target!.__ctx.readback)).toEqual(Array.from(stampPx));
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const stampT = composeStampPixels(white, stampPx, 100, 50, 1);
    const presence = presenceFrom(stampPx, 1);
    const expected = combinePhotoUnderSheetPixels(white, stampT, 100, 50, 'screen', presence);
    const data = Array.from(base!.__ctx.putImageDataCalls[0]!.data);
    expect(data).toEqual(Array.from(expected));
    // Screen over a white backdrop emits white — not the plain normal stamp.
    expect(data).toEqual(new Array(100 * 50 * 4).fill(255));
    expect(data).not.toEqual(Array.from(composeStampPixels(white, stampPx, 100, 50, 1)));
  });

  it('takes the sequential branch for a mixed timeline (normal then overlay onto the running result)', () => {
    stubDocument();
    sourceImage = { width: 40, height: 30 };
    const raster = createAquarellePhotoBaseRaster(
      { resolveImage: () => sourceImage },
      { width: 100, height: 50 },
    );
    const canvas = raster([
      makePlacement({ photoId: 1, opacity: 1, projectWidth: 200, blendMode: 'normal' }),
      makePlacement({ photoId: 2, opacity: 0.5, projectWidth: 200, blendMode: 'overlay' }),
    ]);
    expect(canvas).toBe(created[0]);
    // base + targetA + prefilterA + targetB
    expect(created).toHaveLength(4);
    const stampPx = patternBytes(100 * 50 * 4);
    const white = new Uint8Array(100 * 50 * 4).fill(255);
    const stampA = composeStampPixels(white, stampPx, 100, 50, 1);
    const afterA = combinePhotoUnderSheetPixels(white, stampA, 100, 50, 'normal', presenceFrom(stampPx, 1));
    const stampB = composeStampPixels(white, stampPx, 100, 50, 0.5);
    const expected = combinePhotoUnderSheetPixels(afterA, stampB, 100, 50, 'overlay', presenceFrom(stampPx, 0.5));
    const data = Array.from(created[0]!.__ctx.putImageDataCalls[0]!.data);
    expect(data).toEqual(Array.from(expected));
    // The overlay actually landed over the running result (not a normal collapse).
    expect(data).not.toEqual(Array.from(composeStampPixels(stampA, stampPx, 100, 50, 0.5)));
  });

  it('returns null for empty placements and unresolved images without creating a canvas', () => {
    stubDocument();
    const raster = createAquarellePhotoBaseRaster(
      { resolveImage: () => null },
      { width: 100, height: 50 },
    );
    expect(raster([])).toBeNull();
    expect(raster([makePlacement()])).toBeNull();
    expect(created).toHaveLength(0);
  });

  it('returns a null-yielding function when the size is invalid without resolving images', () => {
    const sizes = [
      { width: 0, height: 50 },
      { width: 100, height: 0 },
      { width: -4, height: 50 },
      { width: 100.5, height: 50 },
      { width: Number.NaN, height: 50 },
      { width: 100, height: Number.POSITIVE_INFINITY },
    ];
    for (const size of sizes) {
      const calls: string[] = [];
      const raster = createAquarellePhotoBaseRaster(
        {
          resolveImage: (sourceRef) => {
            calls.push(sourceRef);
            return { width: 40, height: 30 };
          },
        },
        size,
      );
      expect(raster([makePlacement()]), JSON.stringify(size)).toBeNull();
      expect(calls, JSON.stringify(size)).toEqual([]);
    }
    expect(created).toHaveLength(0);
  });

  it('returns null when resolveImage throws or canvas creation throws', () => {
    stubDocument();
    const throwingResolve = createAquarellePhotoBaseRaster(
      {
        resolveImage: () => {
          throw new Error('resolve boom');
        },
      },
      { width: 100, height: 50 },
    );
    expect(throwingResolve([makePlacement()])).toBeNull();

    stubDocument({ throwOnCreate: true });
    const createBoom = createAquarellePhotoBaseRaster(
      { resolveImage: () => sourceImage },
      { width: 100, height: 50 },
    );
    expect(createBoom([makePlacement()])).toBeNull();
  });

  it('accepts a bare AquarellePhotoSourcePlacement (no event identity fields) and stamps like the equivalent event', () => {
    stubDocument();
    sourceImage = { width: 40, height: 30 };
    const raster = createAquarellePhotoBaseRaster(
      { resolveImage: () => sourceImage },
      { width: 100, height: 50 },
    );
    const bare: AquarellePhotoSourcePlacement = {
      sourceRef: 'ref-a',
      transform: { x: 5, y: -3, scaleX: 1, scaleY: 1, rotation: 0 },
      opacity: 1,
      projectWidth: 200,
      blendMode: 'normal',
      reliefDepth: 1,
      hue: 0,
      saturation: 0,
      contrast: 0,
      exposure: 0,
    }
    const fromBare = raster([bare]);
    expect(fromBare).toBe(created[0]);
    const bareData = Array.from(created[0]!.__ctx.putImageDataCalls[0]!.data);

    stubDocument();
    const fromEvent = raster([makePlacement()]);
    expect(fromEvent).toBe(created[0]);
    const eventData = Array.from(created[0]!.__ctx.putImageDataCalls[0]!.data);
    expect(bareData).toEqual(eventData);
    expect('kind' in bare).toBe(false);
  });
});

describe('combinePhotoByCoveragePixels (the engine dab law over the photo)', () => {
  const sheet = new Uint8Array([92, 73, 65, 255]);
  const stamp = new Uint8Array([230, 220, 210, 255]);

  it('cover 255 replaces the photo with the sheet (a full dab covers it)', () => {
    const out = combinePhotoByCoveragePixels(sheet, stamp, new Uint8Array([255, 0, 0, 255]), 1, 1);
    expect(Array.from(out)).toEqual([92, 73, 65, 255]);
  });

  it('cover 0 shows the photo (the sheet has no pigment there)', () => {
    const out = combinePhotoByCoveragePixels(new Uint8Array([255, 255, 255, 255]), stamp, new Uint8Array([0, 0, 0, 0]), 1, 1);
    expect(Array.from(out)).toEqual([230, 220, 210, 255]);
  });

  it('partial cover is the linear-light coverage law t_sheet x t_stamp^(1 - cover)', () => {
    const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
    const cover = 128;
    const expected = [0, 1, 2].map((k) => Math.max(0, Math.min(255, Math.round(
      toSrgb(toLinear(sheet[k]! / 255) * toLinear(stamp[k]! / 255) ** (1 - cover / 255)) * 255,
    ))));
    const out = combinePhotoByCoveragePixels(sheet, stamp, new Uint8Array([cover, cover, cover, cover]), 1, 1);
    expect(Array.from(out.slice(0, 3))).toEqual(expected);
    expect(out[3]).toBe(255);
  });

  it('261220-f3y: a pure-black photo stamp is floored at the 1/255 transmittance (cover 255 replaces, partial cover no longer collapses to black)', () => {
    // UAT dark-photo holes: the photo's exact-zero pixels met
    // t_sheet x t_stamp^(1 - cover) with t_stamp = 0 → pow(0, x) = 0 (any
    // cover < 255) and 0 ** 0 undefined — the leaf shapes stayed black under
    // solid acrylic. The stamp byte 0 now reads the 1/255 curve.
    const blackPhoto = new Uint8Array([0, 0, 0, 255]);
    const replaced = combinePhotoByCoveragePixels(sheet, blackPhoto, new Uint8Array([255, 0, 0, 255]), 1, 1);
    expect(Array.from(replaced)).toEqual([92, 73, 65, 255]);
    const partial = combinePhotoByCoveragePixels(sheet, blackPhoto, new Uint8Array([128, 0, 0, 255]), 1, 1);
    const floored = combinePhotoByCoveragePixels(sheet, new Uint8Array([1, 1, 1, 255]), new Uint8Array([128, 0, 0, 255]), 1, 1);
    expect(Array.from(partial)).toEqual(Array.from(floored));
    // Before the floor this partial-cover pixel was pure 0 (the black hole).
    expect(Math.max(partial[0]!, partial[1]!, partial[2]!)).toBeGreaterThan(0);
  });

  it('writes alpha 255 for every pixel', () => {
    const out = combinePhotoByCoveragePixels(
      new Uint8Array([0, 0, 0, 0, 255, 255, 255, 0]),
      new Uint8Array([100, 150, 200, 0, 50, 60, 70, 10]),
      new Uint8Array([255, 0, 0, 0, 0, 0, 0, 0]),
      2,
      1,
    );
    expect(out[3]).toBe(255);
    expect(out[7]).toBe(255);
  });

  it('throws RangeError on non-positive dims or length mismatch', () => {
    const cover = new Uint8Array(16);
    expect(() => combinePhotoByCoveragePixels(new Uint8Array(16), new Uint8Array(16), cover, 0, 4)).toThrow(RangeError);
    expect(() => combinePhotoByCoveragePixels(new Uint8Array(16), new Uint8Array(16), cover, 4, 0)).toThrow(RangeError);
    expect(() => combinePhotoByCoveragePixels(new Uint8Array(16), new Uint8Array(16), cover, 1.5, 2)).toThrow(RangeError);
    expect(() => combinePhotoByCoveragePixels(new Uint8Array(12), new Uint8Array(16), cover, 2, 2)).toThrow(RangeError);
    expect(() => combinePhotoByCoveragePixels(new Uint8Array(16), new Uint8Array(12), cover, 2, 2)).toThrow(RangeError);
    expect(() => combinePhotoByCoveragePixels(new Uint8Array(16), new Uint8Array(16), new Uint8Array(12), 2, 2)).toThrow(RangeError);
  });

  it('shades the stamp before the coverage combine (Phase 67, D-19 · 67-UAT linear light): cover 0 + shade 0.5 emits the lit stamp', () => {
    const sheet = new Uint8Array(4).fill(255);
    const stamp = new Uint8Array([200, 100, 50, 255]);
    const cover = new Uint8Array([0, 0, 0, 255]);
    const shade = new Uint8Array([64, 0, 0, 255]);
    const out = combinePhotoByCoveragePixels(sheet, stamp, cover, 1, 1, 'normal', null, shade);
    // The linear-LUT round trip lands within one byte of the shaded stamp.
    const expected = [179, 85, 34];
    for (let k = 0; k < 3; k += 1) {
      expect(Math.abs(out[k]! - expected[k]!)).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the neutral relief shade byte (128, 0) identical to the unshaded combine where the presence mask is 0', () => {
    const sheet = new Uint8Array([200, 100, 50, 255]);
    const stamp = new Uint8Array([0, 0, 255, 255]);
    const cover = new Uint8Array([0, 0, 0, 255]);
    const neutral = new Uint8Array([128, 0, 0, 255]);
    const empty = new Uint8Array(4); // mask 0 — the white matte is never lit
    expect(
      Array.from(combinePhotoByCoveragePixels(sheet, stamp, cover, 1, 1, 'normal', empty, neutral)),
    ).toEqual(Array.from(combinePhotoByCoveragePixels(sheet, stamp, cover, 1, 1)));
  });

  it('guards the occlusion raster length', () => {
    const cover = new Uint8Array(16);
    expect(() =>
      combinePhotoByCoveragePixels(
        new Uint8Array(16), new Uint8Array(16), cover, 2, 2, 'normal', null, null, new Uint8Array(12),
      ),
    ).toThrow(RangeError);
  });

  it('throws RangeError on a relief shade length mismatch', () => {
    const cover = new Uint8Array(16);
    expect(() =>
      combinePhotoByCoveragePixels(new Uint8Array(16), new Uint8Array(16), cover, 2, 2, 'normal', null, new Uint8Array(12)),
    ).toThrow(RangeError);
  });
});

describe('blendChannel', () => {
  it('normal returns the source', () => {
    expect(blendChannel('normal', 10, 200)).toBe(200);
    expect(blendChannel('normal', 255, 0)).toBe(0);
  });

  it('multiply is round(dst * src / 255) — on a white backdrop it equals src', () => {
    expect(blendChannel('multiply', 150, 100)).toBe(59);
    expect(blendChannel('multiply', 255, 200)).toBe(200);
    expect(blendChannel('multiply', 0, 200)).toBe(0);
  });

  it('screen is the inverse multiply — on a white backdrop it is 255', () => {
    expect(blendChannel('screen', 100, 100)).toBe(161);
    expect(blendChannel('screen', 255, 40)).toBe(255);
    expect(blendChannel('screen', 0, 0)).toBe(0);
  });

  it('overlay switches at the 127.5 dst boundary — on a white backdrop it is 255', () => {
    expect(blendChannel('overlay', 100, 200)).toBe(157);
    expect(blendChannel('overlay', 200, 100)).toBe(188);
    expect(blendChannel('overlay', 255, 100)).toBe(255);
    expect(blendChannel('overlay', 128, 128)).toBe(128);
  });

  it('add clamps at 255 — on a white backdrop it is 255', () => {
    expect(blendChannel('add', 100, 50)).toBe(150);
    expect(blendChannel('add', 200, 100)).toBe(255);
    expect(blendChannel('add', 255, 0)).toBe(255);
  });
});

describe('combinePhotoUnderSheetPixels blend law (fallback combine)', () => {
  const sheet = new Uint8Array([200, 100, 50, 255]);
  const stamp = new Uint8Array([0, 0, 255, 255]);

  it('normal mode with a non-null presence runs the exact base loop', () => {
    const base = combinePhotoUnderSheetPixels(sheet, stamp, 1, 1);
    expect(Array.from(base)).toEqual([150, 50, 50, 255]);
    const withPresence = combinePhotoUnderSheetPixels(
      sheet,
      stamp,
      1,
      1,
      'normal',
      new Uint8Array([255, 255, 255, 255]),
    );
    expect(Array.from(withPresence)).toEqual(Array.from(base));
  });

  it('another mode with presence 0 leaves the sheet byte-identical', () => {
    const out = combinePhotoUnderSheetPixels(
      sheet,
      stamp,
      1,
      1,
      'screen',
      new Uint8Array(4),
    );
    expect(Array.from(out)).toEqual(Array.from(sheet));
  });

  it('multiply with a white stamp leaves the sheet unchanged', () => {
    const out = combinePhotoUnderSheetPixels(
      sheet,
      new Uint8Array([255, 255, 255, 255]),
      1,
      1,
      'multiply',
      new Uint8Array([255, 255, 255, 255]),
    );
    expect(Array.from(out)).toEqual(Array.from(sheet));
  });

  it('multiply on a white backdrop equals the stamp', () => {
    const out = combinePhotoUnderSheetPixels(
      new Uint8Array([255, 255, 255, 255]),
      stamp,
      1,
      1,
      'multiply',
      new Uint8Array([255, 255, 255, 255]),
    );
    expect(Array.from(out)).toEqual([0, 0, 255, 255]);
  });

  it('partial presence interpolates byte-wise and keeps alpha 255', () => {
    const multiply = combinePhotoUnderSheetPixels(
      sheet,
      stamp,
      1,
      1,
      'multiply',
      new Uint8Array([128, 128, 128, 128]),
    );
    expect(Array.from(multiply)).toEqual([100, 50, 50, 255]);

    const screen = combinePhotoUnderSheetPixels(
      sheet,
      new Uint8Array([100, 100, 100, 255]),
      1,
      1,
      'screen',
      new Uint8Array([128, 128, 128, 128]),
    );
    expect(Array.from(screen)).toEqual([211, 131, 90, 255]);
  });

  it('throws RangeError on a presence length mismatch', () => {
    expect(() =>
      combinePhotoUnderSheetPixels(
        new Uint8Array(16),
        new Uint8Array(16),
        2,
        2,
        'multiply',
        new Uint8Array(3),
      ),
    ).toThrow(RangeError);
  });
});

describe('combinePhotoByCoveragePixels blend law', () => {
  const sheet = new Uint8Array([92, 73, 65, 255]);
  const stamp = new Uint8Array([230, 220, 210, 255]);
  const cover128 = new Uint8Array([128, 0, 0, 255]);
  const fullPresence = new Uint8Array([255, 255, 255, 255]);
  const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const lutEncode = (linear: number) => {
    const index = Math.min(4095, Math.max(0, Math.round(linear * 4095)));
    return Math.max(0, Math.min(255, Math.round(toSrgb(index / 4095) * 255)));
  };
  const coverageExpected = (
    mode: AquarellePhotoEvent['blendMode'],
    presence: number,
  ): number[] => {
    const w = (presence / 255) * (1 - 128 / 255);
    return [0, 1, 2].map((k) => {
      const blended = blendChannel(mode, sheet[k]!, stamp[k]!);
      const linear =
        Math.pow(toLinear(blended / 255), w) * Math.pow(toLinear(sheet[k]! / 255), 1 - w);
      return lutEncode(linear);
    });
  };

  it('normal mode with a non-null presence runs the exact base loop', () => {
    const base = combinePhotoByCoveragePixels(sheet, stamp, cover128, 1, 1);
    expect(Array.from(base)).toEqual([87, 67, 58, 255]);
    const withPresence = combinePhotoByCoveragePixels(
      sheet,
      stamp,
      cover128,
      1,
      1,
      'normal',
      fullPresence,
    );
    expect(Array.from(withPresence)).toEqual(Array.from(base));
  });

  it('multiply with a white stamp leaves the sheet unchanged', () => {
    const out = combinePhotoByCoveragePixels(
      sheet,
      new Uint8Array([255, 255, 255, 255]),
      cover128,
      1,
      1,
      'multiply',
      fullPresence,
    );
    expect(Array.from(out)).toEqual([92, 73, 65, 255]);
  });

  it('cover 255 lets the sheet win for every mode', () => {
    const cover255 = new Uint8Array([255, 0, 0, 255]);
    const base = combinePhotoByCoveragePixels(sheet, stamp, cover255, 1, 1);
    expect(Array.from(base)).toEqual([92, 73, 65, 255]);
    for (const mode of ['screen', 'multiply', 'overlay', 'add'] as const) {
      const out = combinePhotoByCoveragePixels(
        sheet,
        stamp,
        cover255,
        1,
        1,
        mode,
        fullPresence,
      );
      expect(Array.from(out), mode).toEqual(Array.from(base));
    }
  });

  it('presence 0 equals the cover-255 base (the sheet wins)', () => {
    const base = combinePhotoByCoveragePixels(
      sheet,
      stamp,
      new Uint8Array([255, 0, 0, 255]),
      1,
      1,
    );
    for (const mode of ['screen', 'multiply', 'overlay', 'add'] as const) {
      const out = combinePhotoByCoveragePixels(
        sheet,
        stamp,
        cover128,
        1,
        1,
        mode,
        new Uint8Array(4),
      );
      expect(Array.from(out), mode).toEqual(Array.from(base));
    }
  });

  it('partial presence blends through linear light over the coverage weight', () => {
    const cases = [
      ['screen', 200, [135, 116, 107]],
      ['overlay', 160, [111, 87, 76]],
      ['multiply', 128, [90, 70, 62]],
      ['add', 96, [112, 93, 85]],
    ] as const;
    for (const [mode, presence, expected] of cases) {
      const out = combinePhotoByCoveragePixels(
        sheet,
        stamp,
        cover128,
        1,
        1,
        mode,
        new Uint8Array([presence, presence, presence, presence]),
      );
      expect(Array.from(out.slice(0, 3)), mode).toEqual(coverageExpected(mode, presence));
      expect(Array.from(out.slice(0, 3)), mode).toEqual(expected);
      expect(out[3], mode).toBe(255);
    }
  });

  it('throws RangeError on a presence length mismatch', () => {
    expect(() =>
      combinePhotoByCoveragePixels(
        new Uint8Array(16),
        new Uint8Array(16),
        new Uint8Array(16),
        2,
        2,
        'screen',
        new Uint8Array(3),
      ),
    ).toThrow(RangeError);
  });
});

describe('physicsPaintPhotoPlacementBake module imports', () => {
  const source = readFileSync(
    fileURLToPath(new URL('./physicsPaintPhotoPlacementBake.ts', import.meta.url)),
    'utf8',
  );

  it('imports only the placement geometry, the stamp law and the payload event type', () => {
    const specifiers = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    expect([...new Set(specifiers)].sort()).toEqual(
      [
        '@efxlab/efx-watercolor/payload',
        '../view/PhysicsPaintReferenceTransform',
        './physicsPaintReferenceStamp',
        // 67-UAT-2: the pure colour-grade math (Hue / Contrast / Exposure).
        './physicsPaintReferenceColorGrade',
      ].sort(),
    );
    expect(source).toContain(
      "import type { AquarellePhotoEvent, AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload'",
    );
  });

  it('contains no engine/brush identifier', () => {
    for (const token of ['deriveMask', 'applyDab', 'depositDab', 'brushTip']) {
      expect(source).not.toContain(token);
    }
    // The only `watercolor` mention allowed is the payload type import.
    const body = source
      .split('\n')
      .filter((line) => !/^\s*import\b/.test(line))
      .join('\n');
    expect(body.toLowerCase()).not.toContain('watercolor');
  });
});
