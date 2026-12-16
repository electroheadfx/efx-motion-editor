import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  composeStampPixels,
  drawReferencePlacement,
  keyPixelsToTransmittance,
  renderReferenceStampPixels,
  selectReferencePrefilterSize,
  type ReferenceStampSource,
} from './physicsPaintReferenceStamp';
import {
  getReferenceBounds,
  resolveReferenceDrawPlacement,
  type ReferenceDrawPlacement,
} from '../view/PhysicsPaintReferenceTransform';
import type { PhotoReferenceTransform } from '../../../efx-paint/document/efxPaintDocument';

/**
 * 66-01 (D-11, D-12, D-13, PROJ-03, PROJ-07): the shared reference placement +
 * prefiltered sampler + straight-alpha compositor contract. The ghost (66-04)
 * and the Paint stamp share ONE placement formula and ONE prefiltered
 * downscale + bilinear-rotation sampler so preview = render holds at any zoom.
 * The compositor is the pure D-12 law: source-over, straight alpha,
 * `alpha = source alpha x overlay opacity`, transparent texels untouched,
 * opacity 0 byte-identical, determinism, accumulation on repeat.
 */

describe('resolveReferenceDrawPlacement (66-01 D-11, D-13 shared placement)', () => {
  const transform: PhotoReferenceTransform = { x: 20, y: -10, scaleX: 1.5, scaleY: 0.75, rotation: 30 };

  it('maps the accepted transform: center + scale + zoom law and rotation degrees', () => {
    const placement = resolveReferenceDrawPlacement(transform, 400, 300, 0.5, 1280, 720);
    expect(placement).toEqual({
      centerX: 1280 / 2 + 20 * 0.5,
      centerY: 720 / 2 + -10 * 0.5,
      drawWidth: 400 * 0.5 * 1.5,
      drawHeight: 300 * 0.5 * 0.75,
      rotationDegrees: 30,
    });
  });

  it('matches getReferenceBounds exactly (transformBoundsCore derives from the placement)', () => {
    const canvasWidth = 1280;
    const canvasHeight = 720;
    const zoom = 0.5;
    const bounds = getReferenceBounds(transform, 400, 300, zoom, canvasWidth, canvasHeight);
    const placement = resolveReferenceDrawPlacement(transform, 400, 300, zoom, canvasWidth, canvasHeight);
    expect(bounds.center.x).toBe(placement.centerX);
    expect(bounds.center.y).toBe(placement.centerY);
    // transformBoundsCore's drawW/drawH stay the unscaled base rect x zoom.
    expect(bounds.drawW).toBe(400 * zoom);
    expect(bounds.drawH).toBe(300 * zoom);
    const hw = placement.drawWidth / 2;
    const hh = placement.drawHeight / 2;
    const rad = (placement.rotationDegrees * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const expectedCorners = [
      { x: -hw, y: -hh },
      { x: hw, y: -hh },
      { x: hw, y: hh },
      { x: -hw, y: hh },
    ].map((p) => ({
      x: placement.centerX + p.x * cos - p.y * sin,
      y: placement.centerY + p.x * sin + p.y * cos,
    }));
    bounds.corners.forEach((corner, index) => {
      expect(corner.x).toBeCloseTo(expectedCorners[index].x, 10);
      expect(corner.y).toBeCloseTo(expectedCorners[index].y, 10);
    });
  });

  it('keeps getReferenceBounds output identical to the pre-refactor baseline', () => {
    const bounds = getReferenceBounds(
      { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
      100,
      50,
      1,
      200,
      100,
    );
    expect(bounds.corners).toEqual([
      { x: 50, y: 25 },
      { x: 150, y: 25 },
      { x: 150, y: 75 },
      { x: 50, y: 75 },
    ]);
    expect(bounds.center).toEqual({ x: 100, y: 50 });
    expect(bounds.drawW).toBe(100);
    expect(bounds.drawH).toBe(50);
  });

  it('pins transformBoundsCore as a consumer of resolveReferenceDrawPlacement (one formula, no drift)', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../view/PhysicsPaintReferenceTransform.ts', import.meta.url)),
      'utf8',
    );
    const coreStart = source.indexOf('function transformBoundsCore(');
    const coreEnd = source.indexOf('export function getReferenceBounds', coreStart);
    expect(coreStart).toBeGreaterThan(-1);
    expect(coreEnd).toBeGreaterThan(coreStart);
    const core = source.slice(coreStart, coreEnd);
    expect(core).toContain(
      'resolveReferenceDrawPlacement(transform, baseWidth, baseHeight, zoom, canvasWidth, canvasHeight)',
    );
  });
});

describe('selectReferencePrefilterSize (66-01 D-11 prefiltered downscale)', () => {
  it('returns the source size when the draw is equal or upscaled', () => {
    expect(selectReferencePrefilterSize(400, 300, 400, 300)).toEqual({ width: 400, height: 300 });
    expect(selectReferencePrefilterSize(400, 300, 800, 600)).toEqual({ width: 400, height: 300 });
    // One axis equal, the other upscaled: both >= source -> source size.
    expect(selectReferencePrefilterSize(400, 300, 1200, 300)).toEqual({ width: 400, height: 300 });
  });

  it('picks the smallest power-of-two halving level still >= the draw size', () => {
    expect(selectReferencePrefilterSize(1920, 1080, 960, 540)).toEqual({ width: 960, height: 540 });
    expect(selectReferencePrefilterSize(1920, 1080, 500, 300)).toEqual({ width: 960, height: 540 });
    expect(selectReferencePrefilterSize(1920, 1080, 480, 270)).toEqual({ width: 480, height: 270 });
    expect(selectReferencePrefilterSize(400, 300, 200, 150)).toEqual({ width: 200, height: 150 });
    // A halved level that falls below the draw size is not selected.
    expect(selectReferencePrefilterSize(400, 300, 201, 150)).toEqual({ width: 400, height: 300 });
  });

  it('never halves below 1 and fails closed to 1x1 on non-finite or non-positive inputs', () => {
    expect(selectReferencePrefilterSize(1, 1, 0.5, 0.5)).toEqual({ width: 1, height: 1 });
    expect(selectReferencePrefilterSize(3, 3, 1, 1)).toEqual({ width: 1, height: 1 });
    expect(selectReferencePrefilterSize(0, 300, 100, 100)).toEqual({ width: 1, height: 1 });
    expect(selectReferencePrefilterSize(-400, 300, 100, 100)).toEqual({ width: 1, height: 1 });
    expect(selectReferencePrefilterSize(400, 300, 0, 100)).toEqual({ width: 1, height: 1 });
    expect(selectReferencePrefilterSize(Number.NaN, 300, 100, 100)).toEqual({ width: 1, height: 1 });
    expect(selectReferencePrefilterSize(400, 300, Number.POSITIVE_INFINITY, 100)).toEqual({ width: 1, height: 1 });
  });
});

describe('composeStampPixels (66-01 D-12, PROJ-07 straight-alpha source-over)', () => {
  it('returns a new buffer, applies source alpha x opacity, and leaves transparent source texels untouched', () => {
    const target = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 128]);
    const source = new Uint8ClampedArray([200, 100, 40, 255, 0, 0, 0, 0]);
    const out = composeStampPixels(target, source, 2, 1, 0.5);
    expect(out).not.toBe(target);
    expect(out).toHaveLength(8);
    // Inputs are never mutated.
    expect(Array.from(target)).toEqual([10, 20, 30, 255, 40, 50, 60, 128]);
    expect(Array.from(source)).toEqual([200, 100, 40, 255, 0, 0, 0, 0]);
    // Texel 0: sa = 0.5 over opaque dst -> rgb = src*0.5 + dst*0.5, alpha stays 255.
    expect(Array.from(out.slice(0, 4))).toEqual([105, 60, 35, 255]);
    // Texel 1: source alpha 0 -> sa === 0 -> destination bytes byte-identical.
    expect(Array.from(out.slice(4, 8))).toEqual([40, 50, 60, 128]);
  });

  it('opacity 0 returns an array byte-identical to the target (and clamps out-of-range opacity)', () => {
    const target = new Uint8ClampedArray([12, 34, 56, 78, 9, 8, 7, 6]);
    const source = new Uint8ClampedArray([255, 255, 255, 255, 1, 2, 3, 4]);
    const zero = composeStampPixels(target, source, 2, 1, 0);
    expect(zero).not.toBe(target);
    expect(Array.from(zero)).toEqual(Array.from(target));
    // Negative opacity clamps to 0 -> byte-identical.
    expect(Array.from(composeStampPixels(target, source, 2, 1, -1))).toEqual(Array.from(target));
    // Opacity above 1 clamps to 1.
    expect(Array.from(composeStampPixels(target, source, 2, 1, 2))).toEqual(
      Array.from(composeStampPixels(target, source, 2, 1, 1)),
    );
  });

  it('composites straight alpha over a transparent destination and a semi-transparent destination', () => {
    // Transparent dst: outRGB = srcRGB, outAlpha = round(sa * 255).
    const overTransparent = composeStampPixels(
      new Uint8ClampedArray([0, 0, 0, 0]),
      new Uint8ClampedArray([200, 100, 40, 128]),
      1,
      1,
      1,
    );
    expect(Array.from(overTransparent)).toEqual([200, 100, 40, 128]);

    // Opaque dst, source alpha 128, opacity 1: outRGB = src*sa + dst*(1-sa).
    const overOpaque = composeStampPixels(
      new Uint8ClampedArray([100, 100, 100, 255]),
      new Uint8ClampedArray([200, 200, 200, 128]),
      1,
      1,
      1,
    );
    expect(Array.from(overOpaque)).toEqual([150, 150, 150, 255]);

    // Semi-transparent dst (128), opaque white src, opacity 0.5:
    // sa = 0.5, da = 128/255, outAlpha = 0.5 + da*0.5 = 191.5/255 -> alpha byte 192.
    // outRGB = (255*0.5)/outAlpha = 169.777... -> 170.
    const overSemi = composeStampPixels(
      new Uint8ClampedArray([0, 0, 0, 128]),
      new Uint8ClampedArray([255, 255, 255, 255]),
      1,
      1,
      0.5,
    );
    expect(Array.from(overSemi)).toEqual([170, 170, 170, 192]);
  });

  it('throws on mismatched buffer lengths before indexing', () => {
    expect(() => composeStampPixels(new Uint8ClampedArray(7), new Uint8ClampedArray(8), 2, 1, 1)).toThrow();
    expect(() => composeStampPixels(new Uint8ClampedArray(8), new Uint8ClampedArray(4), 2, 1, 1)).toThrow();
    expect(() => composeStampPixels(new Uint8ClampedArray(0), new Uint8ClampedArray(8), 2, 1, 1)).toThrow();
    expect(() => composeStampPixels(new Uint8ClampedArray(12), new Uint8ClampedArray(8), 2, 1, 1)).toThrow();
  });

  it('is deterministic for identical inputs', () => {
    const target = new Uint8ClampedArray([10, 200, 30, 128, 50, 60, 70, 0]);
    const source = new Uint8ClampedArray([240, 20, 100, 180, 5, 250, 90, 255]);
    const first = composeStampPixels(target, source, 2, 1, 0.6);
    const second = composeStampPixels(target, source, 2, 1, 0.6);
    expect(Array.from(second)).toEqual(Array.from(first));
  });

  it('accumulates when applied a second time on the first output', () => {
    const target = new Uint8ClampedArray([0, 0, 0, 0]);
    const source = new Uint8ClampedArray([255, 255, 255, 255]);
    const first = composeStampPixels(target, source, 1, 1, 0.5);
    expect(Array.from(first)).toEqual([255, 255, 255, 128]);
    const second = composeStampPixels(first, source, 1, 1, 0.5);
    // First output untouched by the second call.
    expect(Array.from(first)).toEqual([255, 255, 255, 128]);
    // Alpha accumulates: sa + da*(1-sa) = 191.5/255 -> 192.
    expect(Array.from(second)).toEqual([255, 255, 255, 192]);
    expect(second[3]).toBeGreaterThan(first[3]);
  });
});

describe('keyPixelsToTransmittance: the stamp writes onto the opaque transmittance sheet (storage law)', () => {
  it('white-mattes an all-transparent blank-key decode to the paper-white identity', () => {
    const blank = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(Array.from(keyPixelsToTransmittance(blank))).toEqual([
      255, 255, 255, 255, 255, 255, 255, 255,
    ]);
  });

  it('leaves an opaque transmittance payload byte-identical', () => {
    const opaque = new Uint8ClampedArray([10, 20, 30, 255, 200, 100, 40, 255]);
    expect(Array.from(keyPixelsToTransmittance(opaque))).toEqual(Array.from(opaque));
  });

  it('white-mattes a real-alpha decode over the paper and forces alpha 255', () => {
    const half = new Uint8ClampedArray([0, 0, 0, 128]);
    const out = keyPixelsToTransmittance(half);
    expect(out[3]).toBe(255);
    const paper = Math.round(255 * (1 - 128 / 255));
    expect(out[0]).toBe(paper);
    expect(out[1]).toBe(paper);
    expect(out[2]).toBe(paper);
  });

  it('throws on a buffer length that is not a multiple of 4', () => {
    expect(() => keyPixelsToTransmittance(new Uint8Array(7))).toThrow();
  });

  it('a stamp over a blank key stays an opaque transmittance sheet', () => {
    const blank = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 0]);
    const photo = new Uint8ClampedArray([200, 100, 40, 255, 0, 0, 0, 0]);
    const out = composeStampPixels(keyPixelsToTransmittance(blank), photo, 2, 1, 1);
    // Opaque photo texel keeps its colour with alpha 255; a transparent photo
    // texel leaves the paper-white transmittance (no pigment) with alpha 255.
    expect(Array.from(out)).toEqual([200, 100, 40, 255, 255, 255, 255, 255]);
  });

  it('a half-opacity stamp over a blank key white-mattes and stays opaque', () => {
    const blank = new Uint8ClampedArray([0, 0, 0, 0]);
    const photo = new Uint8ClampedArray([200, 100, 40, 255]);
    const out = composeStampPixels(keyPixelsToTransmittance(blank), photo, 1, 1, 0.5);
    expect(Array.from(out)).toEqual([228, 178, 148, 255]);
  });
});

const stampWidth = 8;
const stampHeight = 8;

function patternedTarget(): Uint8ClampedArray {
  const target = new Uint8ClampedArray(stampWidth * stampHeight * 4);
  for (let i = 0; i < target.length; i += 4) {
    target[i] = (i * 3) & 0xff;
    target[i + 1] = (i * 5 + 7) & 0xff;
    target[i + 2] = (i * 11 + 13) & 0xff;
    target[i + 3] = 128 + ((i / 4) % 100);
  }
  return target;
}

function layerPixelsAtPlacement(
  placement: ReferenceDrawPlacement,
  rgba: readonly [number, number, number, number],
): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(stampWidth * stampHeight * 4);
  const x = Math.min(stampWidth - 1, Math.max(0, Math.round(placement.centerX)));
  const y = Math.min(stampHeight - 1, Math.max(0, Math.round(placement.centerY)));
  const index = (y * stampWidth + x) * 4;
  pixels[index] = rgba[0];
  pixels[index + 1] = rgba[1];
  pixels[index + 2] = rgba[2];
  pixels[index + 3] = rgba[3];
  return pixels;
}

// Independent spelling of the D-12 straight-alpha source-over law, used to
// check that a repeat Paint equals the law applied twice in order.
function straightAlphaOver(
  target: Uint8Array | Uint8ClampedArray,
  source: Uint8Array | Uint8ClampedArray,
  opacity: number,
): Uint8ClampedArray {
  const clampedOpacity = Math.min(1, Math.max(0, opacity));
  const out = new Uint8ClampedArray(target.length);
  for (let i = 0; i < target.length; i += 4) {
    const sa = (source[i + 3] / 255) * clampedOpacity;
    if (sa === 0) {
      out[i] = target[i];
      out[i + 1] = target[i + 1];
      out[i + 2] = target[i + 2];
      out[i + 3] = target[i + 3];
      continue;
    }
    const da = target[i + 3] / 255;
    const outAlpha = sa + da * (1 - sa);
    const dstWeight = da * (1 - sa);
    out[i] = Math.round((source[i] * sa + target[i] * dstWeight) / outAlpha);
    out[i + 1] = Math.round((source[i + 1] * sa + target[i + 1] * dstWeight) / outAlpha);
    out[i + 2] = Math.round((source[i + 2] * sa + target[i + 2] * dstWeight) / outAlpha);
    out[i + 3] = Math.round(outAlpha * 255);
  }
  return out;
}

describe('66-03 repeat accumulation, determinism identities and no cross-call state (D-12, D-15, PROJ-05, PROJ-07)', () => {
  it('accumulates layer A at P1 then layer B at P2 exactly as the straight-alpha law applied twice', () => {
    const transformA = Object.freeze({ x: -2, y: 0, scaleX: 1, scaleY: 1, rotation: 0 });
    const transformB = Object.freeze({ x: 2, y: 0, scaleX: 1, scaleY: 1, rotation: 0 });
    const transformSnapshot = JSON.stringify([transformA, transformB]);
    const placementA = Object.freeze(
      resolveReferenceDrawPlacement(transformA, stampWidth, stampHeight, 1, stampWidth, stampHeight),
    );
    const placementB = Object.freeze(
      resolveReferenceDrawPlacement(transformB, stampWidth, stampHeight, 1, stampWidth, stampHeight),
    );
    const placementSnapshot = JSON.stringify([placementA, placementB]);
    expect(placementA.centerX).not.toBe(placementB.centerX);

    const target = patternedTarget();
    const layerA = layerPixelsAtPlacement(placementA, [200, 60, 30, 255]);
    const layerB = layerPixelsAtPlacement(placementB, [20, 150, 240, 200]);

    const afterA = composeStampPixels(target, layerA, stampWidth, stampHeight, 0.5);
    const repeat = composeStampPixels(afterA, layerB, stampWidth, stampHeight, 0.6);

    const expected = straightAlphaOver(
      straightAlphaOver(target, layerA, 0.5),
      layerB,
      0.6,
    );
    expect(Array.from(repeat)).toEqual(Array.from(expected));
    expect(Array.from(afterA)).not.toEqual(Array.from(target));
    expect(Array.from(repeat)).not.toEqual(Array.from(afterA));

    // A moved transform changes the second result.
    const movedTransform = Object.freeze({ ...transformB, x: transformB.x + 1 });
    const movedPlacement = Object.freeze(
      resolveReferenceDrawPlacement(movedTransform, stampWidth, stampHeight, 1, stampWidth, stampHeight),
    );
    const movedLayerB = layerPixelsAtPlacement(movedPlacement, [20, 150, 240, 200]);
    const movedRepeat = composeStampPixels(afterA, movedLayerB, stampWidth, stampHeight, 0.6);
    expect(Array.from(movedRepeat)).not.toEqual(Array.from(repeat));

    // Frozen transform / placement inputs and the target are never mutated.
    expect(JSON.stringify([transformA, transformB])).toBe(transformSnapshot);
    expect(JSON.stringify([placementA, placementB])).toBe(placementSnapshot);
    expect(Array.from(target)).toEqual(Array.from(patternedTarget()));
  });

  it('is deterministic across repeated calls and keeps no cross-call state', () => {
    const target = patternedTarget();
    const sourceA = layerPixelsAtPlacement(
      { centerX: 2, centerY: 4, drawWidth: 4, drawHeight: 4, rotationDegrees: 0 },
      [240, 10, 90, 255],
    );
    const sourceB = layerPixelsAtPlacement(
      { centerX: 6, centerY: 4, drawWidth: 4, drawHeight: 4, rotationDegrees: 0 },
      [10, 200, 250, 180],
    );
    const first = composeStampPixels(target, sourceA, stampWidth, stampHeight, 0.7);
    const between = composeStampPixels(target, sourceB, stampWidth, stampHeight, 0.7);
    const again = composeStampPixels(target, sourceA, stampWidth, stampHeight, 0.7);
    expect(Array.from(between)).not.toEqual(Array.from(first));
    expect(Array.from(again)).toEqual(Array.from(first));
    for (let i = 0; i < first.length; i += 1) {
      expect(again[i]).toBe(first[i]);
    }
    const repeat = composeStampPixels(target, sourceA, stampWidth, stampHeight, 0.7);
    expect(repeat).not.toBe(first);
    expect(Array.from(repeat)).toEqual(Array.from(first));
    expect(Array.from(target)).toEqual(Array.from(patternedTarget()));
  });

  it('opacity 0 and a fully transparent source return byte-identical copies of the target', () => {
    const target = patternedTarget();
    const opaqueSource = new Uint8ClampedArray(stampWidth * stampHeight * 4).fill(255);
    const zeroOpacity = composeStampPixels(target, opaqueSource, stampWidth, stampHeight, 0);
    expect(zeroOpacity).not.toBe(target);
    expect(Array.from(zeroOpacity)).toEqual(Array.from(target));

    const transparentSource = new Uint8ClampedArray(stampWidth * stampHeight * 4);
    for (let i = 0; i < transparentSource.length; i += 4) {
      transparentSource[i] = 255;
      transparentSource[i + 1] = 128;
      transparentSource[i + 2] = 64;
      transparentSource[i + 3] = 0;
    }
    const transparent = composeStampPixels(target, transparentSource, stampWidth, stampHeight, 1);
    expect(transparent).not.toBe(target);
    expect(Array.from(transparent)).toEqual(Array.from(target));
    expect(Array.from(target)).toEqual(Array.from(patternedTarget()));
  });
});

type StampOp =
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
  readonly ops: StampOp[] = [];
  readonly getImageDataCalls: number[][] = [];
  readonly canvas: FakeCanvas;
  readback: Uint8ClampedArray;
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  imageSmoothingEnabled = false;
  fillStyle = '';
  private readonly stack: Array<{ globalAlpha: number; globalCompositeOperation: string; imageSmoothingEnabled: boolean; fillStyle: string }> = [];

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

  getImageData(x: number, y: number, width: number, height: number): { data: Uint8ClampedArray; width: number; height: number } {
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

const asCtx = (canvas: FakeCanvas): CanvasRenderingContext2D =>
  canvas.__ctx as unknown as CanvasRenderingContext2D;

const makeSource = (width: number, height: number): ReferenceStampSource => ({ width, height });

const asDraw = (op: StampOp | undefined): Extract<StampOp, { type: 'drawImage' }> => {
  expect(op?.type).toBe('drawImage');
  return op as Extract<StampOp, { type: 'drawImage' }>;
};

describe('drawReferencePlacement + renderReferenceStampPixels (66-01 D-11 shared prefiltered sampler)', () => {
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

  it('rasterizes the prefiltered source once, then draws through save/translate/rotate/drawImage/restore', () => {
    stubDocument();
    const source = makeSource(400, 300);
    const mainCanvas = new FakeCanvas();
    const placement: ReferenceDrawPlacement = {
      centerX: 640,
      centerY: 360,
      drawWidth: 200,
      drawHeight: 150,
      rotationDegrees: 30,
    };
    drawReferencePlacement(asCtx(mainCanvas), source, placement, 0.5);

    // Prefiltered offscreen: 400x300 minified to 200x150 -> halved mip 200x150.
    expect(created).toHaveLength(1);
    const prefilter = created[0];
    expect(prefilter.width).toBe(200);
    expect(prefilter.height).toBe(150);
    const prefilterDraws = prefilter.__ctx.ops.filter((op) => op.type === 'drawImage');
    expect(prefilterDraws).toHaveLength(1);
    const prefilterDraw = asDraw(prefilterDraws[0]);
    expect(prefilterDraw.source).toBe(source);
    expect(prefilterDraw.args).toEqual([0, 0, 200, 150]);

    const ops = mainCanvas.__ctx.ops;
    expect(ops.map((op) => op.type)).toEqual(['save', 'translate', 'rotate', 'drawImage', 'restore']);
    expect(ops[1]).toMatchObject({ x: 640, y: 360 });
    expect((ops[2] as Extract<StampOp, { type: 'rotate' }>).angle).toBeCloseTo((30 * Math.PI) / 180, 12);
    const draw = asDraw(ops[3]);
    expect(draw.source).toBe(prefilter);
    expect(draw.args).toEqual([-100, -75, 200, 150]);
    expect(draw.globalAlpha).toBe(0.5);
    expect(draw.composite).toBe('source-over');
    expect(draw.smoothing).toBe(true);
    // The save/restore pair confines opacity and smoothing to this draw.
    expect(mainCanvas.__ctx.globalAlpha).toBe(1);
    expect(mainCanvas.__ctx.globalCompositeOperation).toBe('source-over');
    expect(mainCanvas.__ctx.imageSmoothingEnabled).toBe(false);
  });

  it('caches the prefiltered canvas by source identity and size', () => {
    stubDocument();
    const source = makeSource(400, 300);
    const mainCanvas = new FakeCanvas();
    const placement: ReferenceDrawPlacement = {
      centerX: 0,
      centerY: 0,
      drawWidth: 200,
      drawHeight: 150,
      rotationDegrees: 0,
    };
    drawReferencePlacement(asCtx(mainCanvas), source, placement, 1);
    drawReferencePlacement(asCtx(mainCanvas), source, placement, 1);
    expect(created).toHaveLength(1);
    expect(created[0].__ctx.ops.filter((op) => op.type === 'drawImage')).toHaveLength(1);
    expect(mainCanvas.__ctx.ops.filter((op) => op.type === 'drawImage')).toHaveLength(2);

    // New size for the same source -> a new prefiltered canvas at the new size.
    drawReferencePlacement(asCtx(mainCanvas), source, { ...placement, drawWidth: 100, drawHeight: 75 }, 1);
    expect(created).toHaveLength(2);
    expect(created[1].width).toBe(100);
    expect(created[1].height).toBe(75);

    // New source identity at the same size -> a separate prefiltered canvas.
    const sourceB = makeSource(400, 300);
    drawReferencePlacement(asCtx(mainCanvas), sourceB, { ...placement, drawWidth: 100, drawHeight: 75 }, 1);
    expect(created).toHaveLength(3);
  });

  it('uses the source size (no downscale) for equal or upscaled draws', () => {
    stubDocument();
    const source = makeSource(400, 300);
    const mainCanvas = new FakeCanvas();
    drawReferencePlacement(asCtx(mainCanvas), source, {
      centerX: 10,
      centerY: 20,
      drawWidth: 800,
      drawHeight: 600,
      rotationDegrees: 0,
    }, 1);
    expect(created).toHaveLength(1);
    expect(created[0].width).toBe(400);
    expect(created[0].height).toBe(300);
    expect(asDraw(created[0].__ctx.ops.find((op) => op.type === 'drawImage')).args).toEqual([0, 0, 400, 300]);
    const draw = asDraw(mainCanvas.__ctx.ops.find((op) => op.type === 'drawImage'));
    expect(draw.args).toEqual([-400, -300, 800, 600]);
  });

  it('renderReferenceStampPixels creates a target-sized canvas, draws at opacity 1 and returns its pixels', () => {
    stubDocument();
    const source = makeSource(400, 300);
    const placement: ReferenceDrawPlacement = {
      centerX: 320,
      centerY: 180,
      drawWidth: 200,
      drawHeight: 150,
      rotationDegrees: 0,
    };
    const pixels = renderReferenceStampPixels(source, placement, 640, 360);

    // First canvas is the key-resolution target, second is the prefiltered source.
    expect(created).toHaveLength(2);
    const targetCanvas = created[0];
    expect(targetCanvas.width).toBe(640);
    expect(targetCanvas.height).toBe(360);
    expect(created[1].width).toBe(200);
    expect(created[1].height).toBe(150);

    const draw = asDraw(targetCanvas.__ctx.ops.find((op) => op.type === 'drawImage'));
    expect(draw.globalAlpha).toBe(1);
    expect(draw.args).toEqual([-100, -75, 200, 150]);
    expect(targetCanvas.__ctx.getImageDataCalls).toEqual([[0, 0, 640, 360]]);
    expect(pixels).toBe(targetCanvas.__ctx.readback);
    expect(pixels).toHaveLength(640 * 360 * 4);
  });

  it('keeps the stamp module free of brush/tip/dab/engine imports (66-01 D-16, PROJ-12)', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./physicsPaintReferenceStamp.ts', import.meta.url)),
      'utf8',
    );
    const specifiers = Array.from(source.matchAll(/from\s+['"]([^'"]+)['"]/g)).map((match) => match[1]);
    expect(specifiers.length).toBeGreaterThan(0);
    for (const specifier of specifiers) {
      expect(specifier).not.toMatch(/brush|tip|dab|deposit|engine/i);
    }
  });
});
