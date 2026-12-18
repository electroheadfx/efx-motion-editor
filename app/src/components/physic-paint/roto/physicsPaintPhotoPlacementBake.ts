// ============================================================
//  physicsPaintPhotoPlacementBake.ts — the photo-placement
//  compositor for the aquarelle bake (quick 261217-s2u).
//
//  D-04: a photo placement resolves its source at bake time and
//  stamps at the key's resolution through the UNCHANGED Phase-66
//  stamp law (resolveReferenceDrawPlacement +
//  renderReferenceStampPixels + composeStampPixels). The photo is
//  the BASE under the baked sheet in opaque transmittance so a
//  stroke painted over the photo still picks it up (acceptance 8).
//
//  2026-12-18 UAT: the combine is the ENGINE'S DAB LAW —
//  t' = t_sheet x t_stamp^(1 - cover) in linear light, from the
//  engine's coverage raster captured with the frame. A dab REPLACES
//  the photo by its coverage; the photo shows only where the dab
//  does not reach. The first cut used the pigment-alpha combine
//  (sheet − min + (min/255)·stamp), which composited the photo INTO
//  every dab ("premultiplied all my paint on photo"). The combine
//  stays only as the fallback when the bake has no cover raster
//  (posed frames, adapters without the coverage seam).
//
//  D-03: a missing / unresolvable source skips that placement and
//  still renders the strokes — the compositor never throws into the
//  bake; any failure returns the input frame unchanged.
// ============================================================

import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import { resolveReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';
import {
  composeStampPixels,
  keyPixelsToTransmittance,
  renderReferenceStampPixels,
  type ReferenceStampSource,
} from './physicsPaintReferenceStamp';

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

/**
 * Blend one 0..255 channel toward a 0..255 source byte under `mode` (quick
 * 261218-vgz). `normal` returns the source; every other mode is the standard
 * separator formula rounded to a byte (quick 261218-vgz).
 */
export function blendChannel(
  mode: AquarellePhotoEvent['blendMode'],
  dst: number,
  src: number,
): number {
  switch (mode) {
    case 'multiply':
      return Math.round((dst * src) / 255);
    case 'screen':
      return Math.round(255 - ((255 - dst) * (255 - src)) / 255);
    case 'overlay':
      return dst <= 127.5
        ? Math.round((2 * dst * src) / 255)
        : Math.round(255 - (2 * (255 - dst) * (255 - src)) / 255);
    case 'add':
      return Math.min(255, dst + src);
    default:
      return src;
  }
}

/**
 * Combine the opaque-transmittance sheet with a white-matted photo stamp:
 * the photo is multiplied UNDER the sheet — identity for a white stamp,
 * equals the stamp when the sheet is white. Per pixel `min` is the sheet's
 * darkest channel; each channel becomes `sheet - min + (min / 255) * stamp`
 * with alpha forced to 255 (the storage law).
 */
export function combinePhotoUnderSheetPixels(
  sheetT: Uint8Array,
  stampT: Uint8Array,
  width: number,
  height: number,
  blendMode: AquarellePhotoEvent['blendMode'] = 'normal',
  presence: Uint8Array | null = null,
): Uint8Array {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError('combinePhotoUnderSheetPixels: width and height must be positive integers.');
  }
  const byteLength = width * height * 4;
  if (sheetT.length !== byteLength || stampT.length !== byteLength) {
    throw new RangeError('combinePhotoUnderSheetPixels: buffer length must equal width x height x 4.');
  }
  if (presence !== null && presence.length !== byteLength) {
    throw new RangeError(
      'combinePhotoUnderSheetPixels: presence mask length must equal width x height x 4.',
    );
  }
  const out = new Uint8Array(byteLength);
  if (blendMode === 'normal' || presence === null) {
    for (let i = 0; i < byteLength; i += 4) {
      const min = Math.min(sheetT[i], sheetT[i + 1], sheetT[i + 2]);
      const weight = min / 255;
      out[i] = clampByte(sheetT[i] - min + weight * stampT[i]);
      out[i + 1] = clampByte(sheetT[i + 1] - min + weight * stampT[i + 1]);
      out[i + 2] = clampByte(sheetT[i + 2] - min + weight * stampT[i + 2]);
      out[i + 3] = 255;
    }
    return out;
  }
  for (let i = 0; i < byteLength; i += 4) {
    for (let k = 0; k < 3; k += 1) {
      const p = presence[i + k] / 255;
      const blended = blendChannel(blendMode, sheetT[i + k], stampT[i + k]);
      out[i + k] = clampByte(sheetT[i + k] + p * (blended - sheetT[i + k]));
    }
    out[i + 3] = 255;
  }
  return out;
}

/**
 * Lookup tables for the coverage combine, built once. `pow` is a 256 KiB
 * Float32 table over (stamp byte, cover byte): srgbToLinear(stamp/255) **
 * (1 - cover/255). Mirrors the capture merge's coverage-composite tables so
 * the bake and the commit evaluate ONE law.
 */
let photoCoverLuts: {
  pow: Float32Array;
  sheetLinear: Float64Array;
  encode: Uint8Array;
} | null = null;
function photoCoverCompositeLuts() {
  if (photoCoverLuts) return photoCoverLuts;
  const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const linear = new Float64Array(256);
  for (let i = 0; i < 256; i += 1) linear[i] = toLinear(i / 255);
  const pow = new Float32Array(256 * 256);
  for (let base = 0; base < 256; base += 1) {
    for (let cov = 0; cov < 256; cov += 1) {
      pow[base * 256 + cov] = linear[base] ** (1 - cov / 255);
    }
  }
  const encode = new Uint8Array(4096);
  for (let i = 0; i < 4096; i += 1) {
    encode[i] = Math.max(0, Math.min(255, Math.round(toSrgb(i / 4095) * 255)));
  }
  photoCoverLuts = { pow, sheetLinear: linear, encode };
  return photoCoverLuts;
}

/**
 * THE ENGINE'S DAB LAW over the photo stamp: the photo is the BASE under the
 * sheet and a dab REPLACES it by its coverage `a` —
 *   t' = t_sheet x t_stamp^(1 - cover)   (linear light)
 * cover 255 → the sheet replaces the photo; cover 0 → the photo shows; the
 * stamp's own opacity is already white-matted into `stampT`. Alpha 255 (the
 * storage law). Mirrors the capture merge's coverage-composite law exactly.
 */
export function combinePhotoByCoveragePixels(
  sheetT: Uint8Array | Uint8ClampedArray,
  stampT: Uint8Array | Uint8ClampedArray,
  coverT: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  blendMode: AquarellePhotoEvent['blendMode'] = 'normal',
  presence: Uint8Array | null = null,
): Uint8Array {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError('combinePhotoByCoveragePixels: width and height must be positive integers.');
  }
  const byteLength = width * height * 4;
  if (sheetT.length !== byteLength || stampT.length !== byteLength || coverT.length !== byteLength) {
    throw new RangeError('combinePhotoByCoveragePixels: buffer length must equal width x height x 4.');
  }
  if (presence !== null && presence.length !== byteLength) {
    throw new RangeError(
      'combinePhotoByCoveragePixels: presence mask length must equal width x height x 4.',
    );
  }
  const { pow, sheetLinear, encode } = photoCoverCompositeLuts();
  const out = new Uint8Array(byteLength);
  if (blendMode === 'normal' || presence === null) {
    for (let i = 0; i < byteLength; i += 4) {
      // The coverage raster carries the cover byte in red (exportCoverageCanvas).
      const cov = coverT[i];
      for (let k = 0; k < 3; k += 1) {
        const linear = sheetLinear[sheetT[i + k]] * pow[stampT[i + k] * 256 + cov];
        out[i + k] = encode[Math.min(4095, Math.max(0, Math.round(linear * 4095)))];
      }
      out[i + 3] = 255;
    }
    return out;
  }
  for (let i = 0; i < byteLength; i += 4) {
    const cov = coverT[i];
    for (let k = 0; k < 3; k += 1) {
      const w = (presence[i + k] / 255) * (1 - cov / 255);
      const blended = blendChannel(blendMode, sheetT[i + k], stampT[i + k]);
      const linear =
        Math.pow(sheetLinear[blended], w) * Math.pow(sheetLinear[sheetT[i + k]], 1 - w);
      out[i + k] = encode[Math.min(4095, Math.max(0, Math.round(linear * 4095)))];
    }
    out[i + 3] = 255;
  }
  return out;
}

/** The bake's `compositePhotoPlacements` option shape. */
export type PhotoPlacementCompositor = (
  frame: CanvasImageSource,
  placements: readonly AquarellePhotoEvent[],
  frameIndex: number,
  width: number,
  height: number,
  coverage?: CanvasImageSource | null,
) => Promise<CanvasImageSource>;

export interface AquarellePhotoCompositorDeps {
  resolveImage: (sourceRef: string) => ReferenceStampSource | null;
}

interface ResolvedPlacement {
  readonly placement: AquarellePhotoEvent;
  readonly image: ReferenceStampSource;
  readonly zoom: number;
  readonly blendMode: AquarellePhotoEvent['blendMode'];
}

function resolvePlacements(
  placements: readonly AquarellePhotoEvent[],
  width: number,
  resolveImage: (sourceRef: string) => ReferenceStampSource | null,
): ResolvedPlacement[] {
  const resolved: ResolvedPlacement[] = [];
  for (const placement of placements) {
    const image = resolveImage(placement.sourceRef);
    if (!image) continue;
    if (
      !Number.isFinite(image.width) ||
      !Number.isFinite(image.height) ||
      image.width <= 0 ||
      image.height <= 0
    ) {
      continue;
    }
    const zoom = width / placement.projectWidth;
    if (!Number.isFinite(zoom) || zoom <= 0) continue;
    resolved.push({ placement, image, zoom, blendMode: placement.blendMode });
  }
  return resolved;
}

function composeStampBytes(
  resolved: readonly ResolvedPlacement[],
  width: number,
  height: number,
): Uint8Array {
  let stampT: Uint8Array = new Uint8Array(width * height * 4).fill(255);
  for (const { placement, image, zoom } of resolved) {
    const placementDraw = resolveReferenceDrawPlacement(
      placement.transform,
      image.width,
      image.height,
      zoom,
      width,
      height,
    );
    const stampPx = renderReferenceStampPixels(image, placementDraw, width, height);
    stampT = composeStampPixels(stampT, stampPx, width, height, placement.opacity);
  }
  return stampT;
}

/**
 * Render one resolved placement to its white-matted transmittance stamp AND a
 * presence mask (alpha x clamped opacity replicated on all four channels),
 * for the sequential non-normal blend path (quick 261218-vgz).
 */
function composeSingleStamp(
  entry: ResolvedPlacement,
  width: number,
  height: number,
): { stampT: Uint8Array; presence: Uint8Array } {
  const placementDraw = resolveReferenceDrawPlacement(
    entry.placement.transform,
    entry.image.width,
    entry.image.height,
    entry.zoom,
    width,
    height,
  );
  const stampPx = renderReferenceStampPixels(entry.image, placementDraw, width, height);
  const stampT = composeStampPixels(
    new Uint8Array(width * height * 4).fill(255),
    stampPx,
    width,
    height,
    entry.placement.opacity,
  );
  const opacity = entry.placement.opacity;
  const clampedOpacity = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 0;
  const presence = new Uint8Array(width * height * 4);
  for (let i = 0; i < presence.length; i += 4) {
    const byte = clampByte(stampPx[i + 3] * clampedOpacity);
    presence[i] = byte;
    presence[i + 1] = byte;
    presence[i + 2] = byte;
    presence[i + 3] = byte;
  }
  return { stampT, presence };
}

/**
 * Read the engine's coverage raster (red = cover byte) at the key size: the
 * raster's own 2d context when sized right, else a scratch draw. Null when
 * absent, unreadable or mis-sized beyond a scratch read — the compositor
 * then falls back to the pigment-alpha combine.
 */
function readCoverBytes(
  source: CanvasImageSource | null | undefined,
  width: number,
  height: number,
): Uint8ClampedArray | null {
  if (!source) return null;
  try {
    const direct = source as HTMLCanvasElement;
    if (
      typeof direct.getContext === 'function' &&
      direct.width === width &&
      direct.height === height
    ) {
      const ctx = direct.getContext('2d', { willReadFrequently: true });
      if (ctx && typeof ctx.getImageData === 'function') {
        return ctx.getImageData(0, 0, width, height).data;
      }
    }
  } catch {
    // fall through to the scratch read
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || typeof ctx.getImageData !== 'function') return null;
    ctx.drawImage(source, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height).data;
  } catch {
    return null;
  }
}

/**
 * Build the per-frame photo compositor. Resolves each placement in timeline
 * order, stamps it through the Phase-66 law at `zoom = width / projectWidth`,
 * composes the stamps over a white-matted transmittance starting point, then
 * combines the sheet over the photo by the engine's dab law when the bake
 * hands its coverage raster (pigment-alpha combine as the fallback). Never
 * throws: any failure returns the input frame.
 */
export function createAquarellePhotoCompositor(
  deps: AquarellePhotoCompositorDeps,
): PhotoPlacementCompositor {
  return async (frame, placements, _frameIndex, width, height, coverage) => {
    if (placements.length === 0) return frame;
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0 ||
      !Number.isInteger(width) ||
      !Number.isInteger(height)
    ) {
      return frame;
    }
    try {
      const resolved = resolvePlacements(placements, width, deps.resolveImage);
      if (resolved.length === 0) return frame;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx === null) return frame;
      ctx.drawImage(frame, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const sheetT = keyPixelsToTransmittance(imageData.data);
      let out: Uint8Array;
      if (resolved.every((entry) => entry.blendMode === 'normal')) {
        const stampT = composeStampBytes(resolved, width, height);
        const coverT = readCoverBytes(coverage, width, height);
        out = coverT !== null
          ? combinePhotoByCoveragePixels(sheetT, stampT, coverT, width, height)
          : combinePhotoUnderSheetPixels(sheetT, stampT, width, height);
      } else {
        const coverT = readCoverBytes(coverage, width, height);
        let currentT = sheetT;
        for (const entry of resolved) {
          const { stampT, presence } = composeSingleStamp(entry, width, height);
          currentT = coverT !== null
            ? combinePhotoByCoveragePixels(
                currentT,
                stampT,
                coverT,
                width,
                height,
                entry.blendMode,
                presence,
              )
            : combinePhotoUnderSheetPixels(
                currentT,
                stampT,
                width,
                height,
                entry.blendMode,
                presence,
              );
        }
        out = currentT;
      }
      imageData.data.set(out);
      ctx.putImageData(imageData, 0, 0);
      return canvas;
    } catch {
      return frame;
    }
  };
}
