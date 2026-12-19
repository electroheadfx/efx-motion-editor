// ============================================================
//  physicsPaintReferenceColorGrade.ts — 67-UAT-2: the reference
//  photo's colour grade (Hue / Saturation / Contrast / Exposure).
//
//  The Photo reference modal's Compositing accordion writes the
//  four display preferences on the track (hue −180..180°,
//  saturation −1..+1, contrast −1..+1, exposure −2..+2 EV, all
//  0 = neutral); the grade rides the placement event into the
//  bake and is applied to the ghost too, so the preview and the
//  painted decal agree.
//
//  Pure byte math on straight-alpha RGBA:
//    exposure    linear light  × 2^EV          (sRGB decode/encode)
//    contrast    sRGB          c' = 0.5 + (c − 0.5)·(1 + contrast)
//    saturation  sRGB          the Filter Effects saturate matrix (s = 1 + saturation)
//    hue         sRGB          the Filter Effects hue-rotate matrix
//  Alpha is copied untouched. Neutral returns a copy (every
//  caller gets a fresh buffer it may own).
// ============================================================

import type { ReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';
import { drawReferencePlacement, type ReferenceStampSource } from './physicsPaintReferenceStamp';

/** A straight-alpha RGBA byte buffer (plain or clamped 8-bit array). */
export type ReferenceColorGradePixels = Uint8Array | Uint8ClampedArray;

export interface ReferenceColorGrade {
  /** Hue rotation, degrees −180..180 (0 = no rotation). */
  readonly hue: number;
  /** Saturation −1..+1 (0 = neutral; the chroma multiplier is 1 + saturation). */
  readonly saturation: number;
  /** Contrast −1..+1 (0 = neutral; the multiplier around mid-grey is 1 + contrast). */
  readonly contrast: number;
  /** Exposure in stops −2..+2 (0 = neutral; linear light × 2^exposure). */
  readonly exposure: number;
}

export const REFERENCE_HUE_MAX = 180;
export const REFERENCE_SATURATION_MAX = 1;
export const REFERENCE_CONTRAST_MAX = 1;
export const REFERENCE_EXPOSURE_MAX = 2;

export const NEUTRAL_REFERENCE_COLOR_GRADE: ReferenceColorGrade = Object.freeze({
  hue: 0,
  saturation: 0,
  contrast: 0,
  exposure: 0,
});

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

function finiteOr(value: number | undefined | null, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Clamp a partial grade into the legal ranges (non-finite fields fall to neutral). */
export function clampReferenceColorGrade(
  grade: Partial<ReferenceColorGrade> | null | undefined,
): ReferenceColorGrade {
  return {
    hue: clamp(finiteOr(grade?.hue, 0), -REFERENCE_HUE_MAX, REFERENCE_HUE_MAX),
    saturation: clamp(finiteOr(grade?.saturation, 0), -REFERENCE_SATURATION_MAX, REFERENCE_SATURATION_MAX),
    contrast: clamp(finiteOr(grade?.contrast, 0), -REFERENCE_CONTRAST_MAX, REFERENCE_CONTRAST_MAX),
    exposure: clamp(finiteOr(grade?.exposure, 0), -REFERENCE_EXPOSURE_MAX, REFERENCE_EXPOSURE_MAX),
  };
}

/** True when the grade leaves every pixel untouched. */
export function isNeutralReferenceColorGrade(
  grade: Partial<ReferenceColorGrade> | null | undefined,
): boolean {
  const clamped = clampReferenceColorGrade(grade);
  return (
    clamped.hue === 0
    && clamped.saturation === 0
    && clamped.contrast === 0
    && clamped.exposure === 0
  );
}

function srgbToLinear(value: number): number {
  return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

function linearToSrgb(value: number): number {
  return value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
}

/**
 * Apply the grade to a straight-alpha RGBA byte buffer. Returns a NEW
 * buffer — inputs are never mutated; alpha is byte-copied. A neutral grade
 * (or a non-finite field) copies the input unchanged.
 */
export function applyReferenceColorGrade(
  pixels: ReferenceColorGradePixels,
  grade: Partial<ReferenceColorGrade> | null | undefined,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(pixels.length);
  const { hue, saturation, contrast, exposure } = clampReferenceColorGrade(grade);
  if (hue === 0 && saturation === 0 && contrast === 0 && exposure === 0) {
    out.set(pixels);
    return out;
  }
  const exposureScale = exposure !== 0 ? Math.pow(2, exposure) : 1;
  const contrastGain = 1 + contrast;
  // The Filter Effects saturate matrix (s = 1 + saturation; s = 1 is identity,
  // s = 0 maps every colour onto its luma).
  const sat = 1 + saturation;
  const s00 = 0.213 + 0.787 * sat;
  const s01 = 0.715 - 0.715 * sat;
  const s02 = 0.072 - 0.072 * sat;
  const s10 = 0.213 - 0.213 * sat;
  const s11 = 0.715 + 0.285 * sat;
  const s12 = 0.072 - 0.072 * sat;
  const s20 = 0.213 - 0.213 * sat;
  const s21 = 0.715 - 0.715 * sat;
  const s22 = 0.072 + 0.928 * sat;
  const radians = (hue * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  // The Filter Effects hue-rotate matrix (operates on the sRGB-encoded RGB).
  const m00 = 0.213 + cos * 0.787 - sin * 0.213;
  const m01 = 0.715 - cos * 0.715 - sin * 0.715;
  const m02 = 0.072 - cos * 0.072 + sin * 0.928;
  const m10 = 0.213 - cos * 0.213 + sin * 0.143;
  const m11 = 0.715 + cos * 0.285 + sin * 0.14;
  const m12 = 0.072 - cos * 0.072 - sin * 0.283;
  const m20 = 0.213 - cos * 0.213 - sin * 0.787;
  const m21 = 0.715 - cos * 0.715 + sin * 0.715;
  const m22 = 0.072 + cos * 0.928 + sin * 0.072;

  for (let i = 0; i < pixels.length; i += 4) {
    let r = pixels[i]! / 255;
    let g = pixels[i + 1]! / 255;
    let b = pixels[i + 2]! / 255;
    if (exposure !== 0) {
      r = linearToSrgb(clamp(srgbToLinear(r) * exposureScale, 0, 1));
      g = linearToSrgb(clamp(srgbToLinear(g) * exposureScale, 0, 1));
      b = linearToSrgb(clamp(srgbToLinear(b) * exposureScale, 0, 1));
    }
    if (contrast !== 0) {
      r = clamp(0.5 + (r - 0.5) * contrastGain, 0, 1);
      g = clamp(0.5 + (g - 0.5) * contrastGain, 0, 1);
      b = clamp(0.5 + (b - 0.5) * contrastGain, 0, 1);
    }
    if (saturation !== 0) {
      const sr = s00 * r + s01 * g + s02 * b;
      const sg = s10 * r + s11 * g + s12 * b;
      const sb = s20 * r + s21 * g + s22 * b;
      r = clamp(sr, 0, 1);
      g = clamp(sg, 0, 1);
      b = clamp(sb, 0, 1);
    }
    if (hue !== 0) {
      const hr = m00 * r + m01 * g + m02 * b;
      const hg = m10 * r + m11 * g + m12 * b;
      const hb = m20 * r + m21 * g + m22 * b;
      r = clamp(hr, 0, 1);
      g = clamp(hg, 0, 1);
      b = clamp(hb, 0, 1);
    }
    out[i] = Math.round(r * 255);
    out[i + 1] = Math.round(g * 255);
    out[i + 2] = Math.round(b * 255);
    out[i + 3] = pixels[i + 3]!;
  }
  return out;
}

/**
 * 67-UAT-2: draw the placed reference through the colour grade (the Photo
 * reference modal's Hue / Saturation / Contrast / Exposure). A neutral grade draws through
 * the plain `drawReferencePlacement` (byte-identical path). Otherwise the
 * placement is rasterized at opacity 1 into a scratch canvas the size of the
 * target, the grade is applied to its pixels (per-pixel byte math — never
 * `ctx.filter`, which WKWebView cannot be relied on to support), and the
 * graded raster is composited at `opacity` through source-over.
 *
 * The ghost layer re-runs on every paint tick, so the graded scratch is
 * memoized per source: a matching (size, placement, grade) key reuses the
 * canvas without another getImageData.
 *
 * Lives here (not in physicsPaintReferenceStamp) because that module's
 * no-brush contract keeps it type-import-only.
 */
const gradedScratchCache = new WeakMap<ReferenceStampSource, { key: string; canvas: HTMLCanvasElement }>();

export function drawReferencePlacementGraded(
  ctx: CanvasRenderingContext2D,
  source: ReferenceStampSource,
  placement: ReferenceDrawPlacement,
  opacity: number,
  colorGrade: Partial<ReferenceColorGrade> | null | undefined,
): void {
  if (isNeutralReferenceColorGrade(colorGrade)) {
    drawReferencePlacement(ctx, source, placement, opacity);
    return;
  }
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const grade = clampReferenceColorGrade(colorGrade);
  const key = [
    width,
    height,
    placement.centerX,
    placement.centerY,
    placement.drawWidth,
    placement.drawHeight,
    placement.rotationDegrees,
    grade.hue,
    grade.saturation,
    grade.contrast,
    grade.exposure,
  ].join('|');
  let entry = gradedScratchCache.get(source);
  if (entry === undefined || entry.key !== key || entry.canvas.width !== width || entry.canvas.height !== height) {
    const scratch = document.createElement('canvas');
    scratch.width = width;
    scratch.height = height;
    const scratchCtx = scratch.getContext('2d');
    if (scratchCtx === null) {
      drawReferencePlacement(ctx, source, placement, opacity);
      return;
    }
    drawReferencePlacement(scratchCtx, source, placement, 1);
    const raw = scratchCtx.getImageData(0, 0, width, height);
    const graded = applyReferenceColorGrade(raw.data, grade);
    const gradedImage = scratchCtx.createImageData(width, height);
    gradedImage.data.set(graded);
    scratchCtx.putImageData(gradedImage, 0, 0);
    entry = { key, canvas: scratch };
    gradedScratchCache.set(source, entry);
  }
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(entry.canvas, 0, 0);
  ctx.restore();
}
