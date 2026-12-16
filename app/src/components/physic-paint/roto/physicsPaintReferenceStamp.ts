import type { ReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';

/**
 * 66-01 (D-11, D-12, D-13): shared reference placement sampler + straight-alpha
 * stamp compositor.
 *
 * The placement geometry (`ReferenceDrawPlacement`,
 * `resolveReferenceDrawPlacement`) lives in `PhysicsPaintReferenceTransform.ts`
 * so the ghost draw (66-04) and the Paint stamp share ONE formula. This module
 * owns the rest of the shared stamp law:
 *   - `selectReferencePrefilterSize`: the prefiltered-downscale mip level
 *     (never upsizes, never halves below 1, fails closed to 1x1 on bad dims).
 *   - `drawReferencePlacement`: the prefiltered-downscale + bilinear-rotation
 *     sampler with a per-source offscreen cache keyed by identity + size.
 *   - `composeStampPixels`: the pure straight-alpha source-over compositor
 *     (`alpha = source alpha x overlay opacity`, transparent texels untouched).
 *   - `renderReferenceStampPixels`: the key-resolution stamp rasterizer.
 *
 * Pure functions never touch `document`; offscreen canvases are created inside
 * the sampler helpers and `document` is read at call time so tests can stub it.
 */

export interface ReferencePrefilterSize {
  readonly width: number;
  readonly height: number;
}

export interface ReferenceStampSource {
  readonly width: number;
  readonly height: number;
}

/** A straight-alpha RGBA byte buffer (plain or clamped 8-bit array). */
export type StampPixelBuffer = Uint8Array | Uint8ClampedArray;

interface PrefilterCacheEntry {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
}

const prefilterCache = new WeakMap<ReferenceStampSource, PrefilterCacheEntry>();

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/**
 * Pick the prefiltered mip size: the source size when the draw is equal or
 * upscaled, otherwise the first power-of-two halving level still >= the draw
 * size on both axes. Never upsizes, never goes below 1, and fails closed to a
 * deterministic 1x1 on non-finite or non-positive dimensions (T-66-02).
 */
export function selectReferencePrefilterSize(
  sourceWidth: number,
  sourceHeight: number,
  drawWidth: number,
  drawHeight: number,
): ReferencePrefilterSize {
  if (
    !isPositiveFinite(sourceWidth)
    || !isPositiveFinite(sourceHeight)
    || !isPositiveFinite(drawWidth)
    || !isPositiveFinite(drawHeight)
  ) {
    return { width: 1, height: 1 };
  }
  let width = Math.max(1, Math.floor(sourceWidth));
  let height = Math.max(1, Math.floor(sourceHeight));
  while (true) {
    const nextWidth = Math.max(1, Math.floor(width / 2));
    const nextHeight = Math.max(1, Math.floor(height / 2));
    if (nextWidth === width && nextHeight === height) break;
    if (nextWidth < drawWidth || nextHeight < drawHeight) break;
    width = nextWidth;
    height = nextHeight;
  }
  return { width, height };
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

/**
 * Pure straight-alpha source-over compositor (D-10, D-12, PROJ-07). Returns a
 * new buffer; inputs are never mutated. Effective alpha is
 * `sa = (sourceAlpha / 255) * clamp(opacity, 0, 1)`; a texel with `sa === 0`
 * (including fully transparent source texels and opacity 0) leaves the
 * destination bytes untouched. Mismatched buffer lengths throw before any
 * indexing (T-66-01).
 */
export function composeStampPixels(
  target: StampPixelBuffer,
  source: StampPixelBuffer,
  width: number,
  height: number,
  opacity: number,
): Uint8Array {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 0 || height < 0) {
    throw new RangeError('composeStampPixels: width and height must be non-negative integers.');
  }
  const byteLength = width * height * 4;
  if (target.length !== byteLength || source.length !== byteLength) {
    throw new RangeError('composeStampPixels: buffer length must equal width x height x 4.');
  }
  const clampedOpacity = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 0;
  const out = new Uint8Array(byteLength);
  if (clampedOpacity === 0) {
    out.set(target);
    return out;
  }
  for (let i = 0; i < byteLength; i += 4) {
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
    if (outAlpha <= 0) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      out[i + 3] = 0;
      continue;
    }
    const dstWeight = da * (1 - sa);
    out[i] = clampByte((source[i] * sa + target[i] * dstWeight) / outAlpha);
    out[i + 1] = clampByte((source[i + 1] * sa + target[i + 1] * dstWeight) / outAlpha);
    out[i + 2] = clampByte((source[i + 2] * sa + target[i + 2] * dstWeight) / outAlpha);
    out[i + 3] = clampByte(outAlpha * 255);
  }
  return out;
}

/**
 * Read a decoded key payload as the aquarelle sheet's OPAQUE TRANSMITTANCE
 * (white = no pigment; every stored pixel alpha 255 — the storage law). A
 * blank key decodes all-transparent, and a payload written before this guard
 * carries real alpha: white-matte the payload over the paper — t = c·a +
 * 255·(1−a), alpha 255 — so an opaque sheet passes through byte-identical and
 * a blank key reads as the paper-white identity. Feeding the raw decode to
 * composeStampPixels instead let the photo's own alpha (and the blank's
 * alpha 0) survive into the stored payload: the result was a real-alpha image,
 * not a transmittance sheet, so `isFullyOpaqueRaster` rejected it, the live
 * underlay never bound and strokes over the stamped key read as a transparent
 * layer until a capture merge rewrote the sheet opaque.
 */
export function keyPixelsToTransmittance(rgba: StampPixelBuffer): Uint8Array {
  if (rgba.length % 4 !== 0) {
    throw new RangeError('keyPixelsToTransmittance: buffer length must be a multiple of 4.');
  }
  const out = new Uint8Array(rgba.length);
  for (let i = 0; i < rgba.length; i += 4) {
    const alpha = rgba[i + 3] / 255;
    if (alpha >= 1) {
      out[i] = rgba[i];
      out[i + 1] = rgba[i + 1];
      out[i + 2] = rgba[i + 2];
    } else {
      const paper = 255 * (1 - alpha);
      out[i] = clampByte(rgba[i] * alpha + paper);
      out[i + 1] = clampByte(rgba[i + 1] * alpha + paper);
      out[i + 2] = clampByte(rgba[i + 2] * alpha + paper);
    }
    out[i + 3] = 255;
  }
  return out;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function getPrefilterCanvas(
  source: ReferenceStampSource,
  width: number,
  height: number,
): HTMLCanvasElement {
  const cached = prefilterCache.get(source);
  if (cached !== undefined && cached.width === width && cached.height === height) {
    return cached.canvas;
  }
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (ctx === null) {
    throw new Error('physicsPaintReferenceStamp: 2D context unavailable for the prefilter canvas.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(source as unknown as CanvasImageSource, 0, 0, width, height);
  prefilterCache.set(source, { canvas, width, height });
  return canvas;
}

/**
 * Draw the placed reference through the shared prefiltered sampler (D-11):
 * rasterize the source once into a cached offscreen canvas at the prefilter
 * size, then save, apply opacity + source-over + smoothing, translate to the
 * placement center, rotate by `rotationDegrees`, draw the prefiltered source
 * centered at the scaled draw size, and restore. The save/restore pair confines
 * every state change to this draw.
 */
export function drawReferencePlacement(
  ctx: CanvasRenderingContext2D,
  source: ReferenceStampSource,
  placement: ReferenceDrawPlacement,
  opacity: number,
): void {
  const prefilterSize = selectReferencePrefilterSize(
    source.width,
    source.height,
    placement.drawWidth,
    placement.drawHeight,
  );
  const prefilter = getPrefilterCanvas(source, prefilterSize.width, prefilterSize.height);
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = true;
  ctx.translate(placement.centerX, placement.centerY);
  ctx.rotate((placement.rotationDegrees * Math.PI) / 180);
  ctx.drawImage(
    prefilter,
    -placement.drawWidth / 2,
    -placement.drawHeight / 2,
    placement.drawWidth,
    placement.drawHeight,
  );
  ctx.restore();
}

/**
 * Rasterize the placed reference at the key's resolution: creates a
 * `targetWidth x targetHeight` offscreen canvas, draws the source through
 * `drawReferencePlacement` at opacity 1 (the overlay opacity is applied later
 * by `composeStampPixels`), and returns its RGBA pixels. Drawing into the
 * key-sized canvas clips the stamp to the key bounds (D-10).
 */
export function renderReferenceStampPixels(
  source: ReferenceStampSource,
  placement: ReferenceDrawPlacement,
  targetWidth: number,
  targetHeight: number,
): Uint8ClampedArray {
  const targetCanvas = createCanvas(targetWidth, targetHeight);
  const ctx = targetCanvas.getContext('2d');
  if (ctx === null) {
    throw new Error('physicsPaintReferenceStamp: 2D context unavailable for the stamp target.');
  }
  drawReferencePlacement(ctx, source, placement, 1);
  return ctx.getImageData(0, 0, targetWidth, targetHeight).data;
}
