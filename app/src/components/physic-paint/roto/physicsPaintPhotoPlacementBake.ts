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
//
//  67-UAT (lighting): the captured relief shade now folds the stamp
//  in LINEAR light at the net level DECAL_STAMP_LIGHT (masked by the
//  stamp presence, so the white matte is never lit) — the previous
//  tMin-anchored pigment fold could not darken a light albedo. The
//  composite hands the stamp's presence mask into the fold so only
//  decal texels carry the light level.
//
//  67-UAT-2 (micro-shadows + colour): the fold also carries the decal's
//  AO map (linear-light occlusion, DECAL_STAMP_AO power, mask-gated),
//  a saturation curve in linear light (DECAL_STAMP_SATURATION) and the
//  recalibrated net level DECAL_STAMP_LIGHT 1.5 — the AO + the shader's
//  DECAL_SHADE_GAIN together give the crevice micro-shadows and the
//  orange read of the Quixel render; the white matte stays byte-exact.
// ============================================================

import type { AquarellePhotoEvent, AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload';
import { resolveReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';
import {
  composeStampPixels,
  keyPixelsToTransmittance,
  renderReferenceStampPixels,
  type ReferenceStampSource,
} from './physicsPaintReferenceStamp';
import { applyReferenceColorGrade, type ReferenceColorGrade } from './physicsPaintReferenceColorGrade';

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
 * 67-UAT-2 (micro-shadows + colour): the net light level the decal stamp is
 * lit at, in LINEAR light. The engine's relief shade is a gradient-term
 * emboss centred on its neutral 1.0 and the AO map only darkens, so the
 * fold's level is now ABOVE 1 — calibrated at the 0.5 relief-depth default
 * so the lit decal's mean reads like the Quixel reference render (luma
 * ~104, RGB ~(126,100,76) against the render's (128.6,100.1,77.5)). The
 * fold multiplies the stamp in linear light by
 * `shade x (1 + (DECAL_STAMP_LIGHT - 1) x mask)` — the white-matted
 * background (mask 0) stays byte-identical.
 */
export const DECAL_STAMP_LIGHT = 1.5;

/**
 * 67-UAT-2: the AO map's strength in the fold — the occlusion byte is
 * sRGB-decoded (the manifest tags the Quixel AO sRGB, D-08) and raised to
 * this power before multiplying the stamp in linear light, mask-gated:
 * `1 + (aoLinear^DECAL_STAMP_AO - 1) x mask`. The AO map carries the
 * crevice micro-shadows the gradient emboss cannot see.
 */
export const DECAL_STAMP_AO = 1.25;

/**
 * 67-UAT-2 (colour curve): the saturation the fold applies in LINEAR light
 * after the light/AO multiply — `y + (c - y) x DECAL_STAMP_SATURATION` on
 * Rec.709 luma, per texel, before the sRGB re-encode. Restores the orange
 * read the washed Studio cut lost (R/B 1.61 -> 1.66, the reference render's
 * ratio) without a hue shift.
 */
export const DECAL_STAMP_SATURATION = 1.06;

/**
 * Phase 67 (PROJ-13, D-19) + 67-UAT (lighting): fold the captured
 * relief-shade raster onto a white-matted stamp transmittance, in LINEAR
 * light.
 *
 * The reliefShade export (mode 5) encodes R = round(128 + (shade − 1)·128) and
 * G = clamp01(crestGlint); `shade` is the engine's gradient-term emboss shade
 * (1 = flat field). Each stamp channel is decoded from sRGB to linear light,
 * multiplied by the shade scaled by the net light level
 * `1 + (DECAL_STAMP_LIGHT − 1)·mask` (mask = presence byte / 255), re-encoded
 * to sRGB, then the crest glint is added as a byte. Multiplying in linear
 * light is what makes the shade read as light: the previous
 * pigment-transmittance fold (`tMin + (t − tMin)·shade`) left the darkest
 * channel fixed, so a light albedo barely darkened at all.
 *
 * 67-UAT-2: the fold also carries the decal's AO map — a non-null
 * `occlusion` raster (RGBA canvas-order, R = the AO byte, replicated) is
 * sRGB-decoded and raised to DECAL_STAMP_AO, then mask-gated into the same
 * linear factor (`1 + (aoLinear^DECAL_STAMP_AO − 1)·mask`); the factor is
 * recalibrated (DECAL_STAMP_LIGHT 1.5) so AO + shade together keep the
 * reference render's mean; and a saturation curve
 * (`y + (c − y)·DECAL_STAMP_SATURATION`, Rec.709 luma) restores the orange
 * read. A texel with mask 0 (outside every decal stamp, or a null `presence`
 * is all-masked) is copied byte-for-byte — the white matte is never lit.
 * Throws RangeError on non-positive dims or a length mismatch.
 */
export function shadeStampBytes(
  stampT: Uint8Array | Uint8ClampedArray,
  reliefShade: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  presence: Uint8Array | Uint8ClampedArray | null = null,
  occlusion: Uint8Array | Uint8ClampedArray | null = null,
): Uint8Array {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError('shadeStampBytes: width and height must be positive integers.');
  }
  const byteLength = width * height * 4;
  if (stampT.length !== byteLength || reliefShade.length !== byteLength) {
    throw new RangeError('shadeStampBytes: buffer length must equal width x height x 4.');
  }
  if (presence !== null && presence.length !== byteLength) {
    throw new RangeError('shadeStampBytes: presence mask length must equal width x height x 4.');
  }
  if (occlusion !== null && occlusion.length !== byteLength) {
    throw new RangeError('shadeStampBytes: occlusion length must equal width x height x 4.');
  }
  const out = new Uint8Array(byteLength);
  const { sheetLinear, encode } = photoCoverCompositeLuts();
  const encodeByte = (value: number): number =>
    encode[Math.min(4095, Math.max(0, Math.round(value * 4095)))]!;
  for (let i = 0; i < byteLength; i += 4) {
    const mask = presence === null ? 1 : Math.min(255, Math.max(0, presence[i])) / 255;
    if (mask === 0) {
      out[i] = stampT[i];
      out[i + 1] = stampT[i + 1];
      out[i + 2] = stampT[i + 2];
      out[i + 3] = stampT[i + 3];
      continue;
    }
    const shadeByte = reliefShade[i];
    const glintByte = reliefShade[i + 1];
    let factor = (1 + (shadeByte - 128) / 128) * (1 + (DECAL_STAMP_LIGHT - 1) * mask);
    if (occlusion !== null) {
      const ao = Math.pow(sheetLinear[occlusion[i]]!, DECAL_STAMP_AO);
      factor *= 1 + (ao - 1) * mask;
    }
    let r = sheetLinear[stampT[i]]! * factor;
    let g = sheetLinear[stampT[i + 1]]! * factor;
    let b = sheetLinear[stampT[i + 2]]! * factor;
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = y + (r - y) * DECAL_STAMP_SATURATION;
    g = y + (g - y) * DECAL_STAMP_SATURATION;
    b = y + (b - y) * DECAL_STAMP_SATURATION;
    out[i] = clampByte(encodeByte(r) + glintByte);
    out[i + 1] = clampByte(encodeByte(g) + glintByte);
    out[i + 2] = clampByte(encodeByte(b) + glintByte);
    out[i + 3] = stampT[i + 3];
  }
  return out;
}

/**
 * Combine the opaque-transmittance sheet with a white-matted photo stamp:
 * the photo is multiplied UNDER the sheet — identity for a white stamp,
 * equals the stamp when the sheet is white. Per pixel `min` is the sheet's
 * darkest channel; each channel becomes `sheet - min + (min / 255) * stamp`
 * with alpha forced to 255 (the storage law). Phase 67 (PROJ-13, D-19): a
 * non-null `reliefShade` raster (RGBA canvas-order: R = encoded shade, G =
 * crest glint) shades the stamp first through `shadeStampBytes`.
 */
export function combinePhotoUnderSheetPixels(
  sheetT: Uint8Array,
  stampT: Uint8Array,
  width: number,
  height: number,
  blendMode: AquarellePhotoEvent['blendMode'] = 'normal',
  presence: Uint8Array | null = null,
  reliefShade: Uint8Array | Uint8ClampedArray | null = null,
  occlusion: Uint8Array | Uint8ClampedArray | null = null,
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
  if (reliefShade !== null && reliefShade.length !== byteLength) {
    throw new RangeError(
      'combinePhotoUnderSheetPixels: relief shade length must equal width x height x 4.',
    );
  }
  if (occlusion !== null && occlusion.length !== byteLength) {
    throw new RangeError(
      'combinePhotoUnderSheetPixels: occlusion length must equal width x height x 4.',
    );
  }
  const lit = reliefShade === null
    ? stampT
    : shadeStampBytes(stampT, reliefShade, width, height, presence, occlusion);
  const out = new Uint8Array(byteLength);
  if (blendMode === 'normal' || presence === null) {
    for (let i = 0; i < byteLength; i += 4) {
      const min = Math.min(sheetT[i], sheetT[i + 1], sheetT[i + 2]);
      const weight = min / 255;
      out[i] = clampByte(sheetT[i] - min + weight * lit[i]);
      out[i + 1] = clampByte(sheetT[i + 1] - min + weight * lit[i + 1]);
      out[i + 2] = clampByte(sheetT[i + 2] - min + weight * lit[i + 2]);
      out[i + 3] = 255;
    }
    return out;
  }
  for (let i = 0; i < byteLength; i += 4) {
    for (let k = 0; k < 3; k += 1) {
      const p = presence[i + k] / 255;
      const blended = blendChannel(blendMode, sheetT[i + k], lit[i + k]);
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
  // 261220-f3y: an exact-zero base is annihilated by any remaining share
  // (0 ** x = 0) and 0 ** 0 is undefined — the live display floors the base
  // at fromSRGB(1/255), so the bake reads the same continuous curve (base
  // byte 0 == byte 1). Base bytes >= 1 are untouched (byte-identical).
  const zeroFloor = linear[1]!;
  for (let base = 0; base < 256; base += 1) {
    const baseLinear = Math.max(linear[base]!, zeroFloor);
    for (let cov = 0; cov < 256; cov += 1) {
      pow[base * 256 + cov] = baseLinear ** (1 - cov / 255);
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
 * Phase 67 (PROJ-13, D-19): a non-null `reliefShade` raster (RGBA
 * canvas-order: R = encoded shade, G = crest glint) shades the stamp first
 * through `shadeStampBytes`.
 */
export function combinePhotoByCoveragePixels(
  sheetT: Uint8Array | Uint8ClampedArray,
  stampT: Uint8Array | Uint8ClampedArray,
  coverT: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  blendMode: AquarellePhotoEvent['blendMode'] = 'normal',
  presence: Uint8Array | null = null,
  reliefShade: Uint8Array | Uint8ClampedArray | null = null,
  occlusion: Uint8Array | Uint8ClampedArray | null = null,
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
  if (reliefShade !== null && reliefShade.length !== byteLength) {
    throw new RangeError(
      'combinePhotoByCoveragePixels: relief shade length must equal width x height x 4.',
    );
  }
  if (occlusion !== null && occlusion.length !== byteLength) {
    throw new RangeError(
      'combinePhotoByCoveragePixels: occlusion length must equal width x height x 4.',
    );
  }
  const lit = reliefShade === null
    ? stampT
    : shadeStampBytes(stampT, reliefShade, width, height, presence, occlusion);
  const { pow, sheetLinear, encode } = photoCoverCompositeLuts();
  const out = new Uint8Array(byteLength);
  if (blendMode === 'normal' || presence === null) {
    for (let i = 0; i < byteLength; i += 4) {
      // The coverage raster carries the cover byte in red (exportCoverageCanvas).
      const cov = coverT[i];
      for (let k = 0; k < 3; k += 1) {
        const linear = sheetLinear[sheetT[i + k]] * pow[lit[i + k] * 256 + cov];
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
      const blended = blendChannel(blendMode, sheetT[i + k], lit[i + k]);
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
  reliefShade?: CanvasImageSource | null,
) => Promise<CanvasImageSource>;

export interface AquarellePhotoCompositorDeps {
  resolveImage: (sourceRef: string) => ReferenceStampSource | null;
  /**
   * 67-UAT-2 (micro-shadows): resolve one placement sourceRef to its decoded
   * AO map (the manifest decal set's AO asset). Optional and fail-soft: an
   * absent resolver, a null/pending image or a throw leaves the frame
   * without occlusion (the fold's AO term is then 1).
   */
  resolveOcclusionImage?: (
    sourceRef: string,
  ) => ReferenceStampSource | null | Promise<ReferenceStampSource | null>;
}

interface ResolvedPlacement {
  readonly placement: AquarellePhotoSourcePlacement;
  readonly image: ReferenceStampSource;
  readonly zoom: number;
  readonly blendMode: AquarellePhotoEvent['blendMode'];
  readonly occlusion: ReferenceStampSource | null;
  /** 67-UAT-2: the placement's colour grade (Hue / Saturation / Contrast / Exposure). */
  readonly colorGrade: ReferenceColorGrade;
}

function resolvePlacements(
  placements: readonly AquarellePhotoSourcePlacement[],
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
    resolved.push({
      placement,
      image,
      zoom,
      blendMode: placement.blendMode,
      occlusion: null,
      // 67-UAT-2 colour grade — an event saved before the fields (AQTL v10)
      // decodes with neutral 0s; a missing field is the same neutral.
      colorGrade: {
        hue: placement.hue ?? 0,
        saturation: placement.saturation ?? 0,
        contrast: placement.contrast ?? 0,
        exposure: placement.exposure ?? 0,
      },
    });
  }
  return resolved;
}

/**
 * 67-UAT-2: await each resolved placement's AO map (fail-soft to null per
 * entry — a rejected promise, a throw, a null or a mis-sized image skips only
 * the occlusion).
 */
async function attachOcclusionImages(
  resolved: readonly ResolvedPlacement[],
  resolveOcclusionImage: AquarellePhotoCompositorDeps['resolveOcclusionImage'],
): Promise<ResolvedPlacement[]> {
  if (!resolveOcclusionImage) return [...resolved];
  const out: ResolvedPlacement[] = [];
  for (const entry of resolved) {
    let occlusion: ReferenceStampSource | null = null;
    try {
      const candidate = await resolveOcclusionImage(entry.placement.sourceRef);
      if (
        candidate !== null &&
        candidate !== undefined &&
        Number.isFinite(candidate.width) &&
        Number.isFinite(candidate.height) &&
        candidate.width > 0 &&
        candidate.height > 0
      ) {
        occlusion = candidate;
      }
    } catch {
      occlusion = null;
    }
    out.push({ ...entry, occlusion });
  }
  return out;
}

function composeStampBytes(
  resolved: readonly ResolvedPlacement[],
  width: number,
  height: number,
): { stampT: Uint8Array; presence: Uint8Array; occlusion: Uint8Array | null } {
  let stampT: Uint8Array = new Uint8Array(width * height * 4).fill(255);
  const presence = new Uint8Array(width * height * 4);
  let occlusion: Uint8Array | null = null;
  for (const { placement, image, zoom, occlusion: occlusionImage, colorGrade } of resolved) {
    const placementDraw = resolveReferenceDrawPlacement(
      placement.transform,
      image.width,
      image.height,
      zoom,
      width,
      height,
    );
    // 67-UAT-2: the colour grade lands on the diffuse stamp BEFORE the fold
    // (grade the source, then the emboss/AO/saturation fold).
    const stampPx = applyReferenceColorGrade(
      renderReferenceStampPixels(image, placementDraw, width, height),
      colorGrade,
    );
    stampT = composeStampPixels(stampT, stampPx, width, height, placement.opacity);
    // 67-UAT: the union of this placement's mask (alpha x clamped opacity,
    // replicated on four channels) — the light level only lands on decal
    // texels (shadeStampBytes), never on the white-matted background.
    const opacity = placement.opacity;
    const clampedOpacity = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 0;
    for (let i = 0; i < presence.length; i += 4) {
      const byte = clampByte(stampPx[i + 3] * clampedOpacity);
      if (byte > presence[i]) {
        presence[i] = byte;
        presence[i + 1] = byte;
        presence[i + 2] = byte;
        presence[i + 3] = byte;
      }
    }
    // 67-UAT-2: the AO map is white-matted into the same frame union (white
    // = no occlusion; the source-over blend is the same soft mask union).
    if (occlusionImage !== null) {
      try {
        const aoDraw = resolveReferenceDrawPlacement(
          placement.transform,
          occlusionImage.width,
          occlusionImage.height,
          zoom,
          width,
          height,
        );
        const aoPx = renderReferenceStampPixels(occlusionImage, aoDraw, width, height);
        if (occlusion === null) occlusion = new Uint8Array(width * height * 4).fill(255);
        occlusion = composeStampPixels(occlusion, aoPx, width, height, placement.opacity);
      } catch {
        // fail-soft: no occlusion for a mis-rendered AO map
      }
    }
  }
  return { stampT, presence, occlusion };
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
): { stampT: Uint8Array; presence: Uint8Array; occlusion: Uint8Array | null } {
  const placementDraw = resolveReferenceDrawPlacement(
    entry.placement.transform,
    entry.image.width,
    entry.image.height,
    entry.zoom,
    width,
    height,
  );
  // 67-UAT-2: the colour grade lands on the diffuse stamp BEFORE the fold.
  const stampPx = applyReferenceColorGrade(
    renderReferenceStampPixels(entry.image, placementDraw, width, height),
    entry.colorGrade,
  );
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
  let occlusion: Uint8Array | null = null;
  if (entry.occlusion !== null) {
    try {
      const aoDraw = resolveReferenceDrawPlacement(
        entry.placement.transform,
        entry.occlusion.width,
        entry.occlusion.height,
        entry.zoom,
        width,
        height,
      );
      const aoPx = renderReferenceStampPixels(entry.occlusion, aoDraw, width, height);
      occlusion = composeStampPixels(
        new Uint8Array(width * height * 4).fill(255),
        aoPx,
        width,
        height,
        entry.placement.opacity,
      );
    } catch {
      occlusion = null;
    }
  }
  return { stampT, presence, occlusion };
}

/**
 * Read an engine auxiliary raster (the coverage field — red = cover byte —
 * or the Phase 67 relief-shade field — R = encoded shade, G = crest glint) at
 * the key size: the raster's own 2d context when sized right, else a scratch
 * draw. Null when absent, unreadable or mis-sized beyond a scratch read — the
 * compositor then falls back to the pigment-alpha combine (or the unshaded
 * stamp).
 */
function readRgbaBytes(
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
  return async (frame, placements, _frameIndex, width, height, coverage, reliefShade) => {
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
      const resolved = await attachOcclusionImages(
        resolvePlacements(placements, width, deps.resolveImage),
        deps.resolveOcclusionImage,
      );
      if (resolved.length === 0) return frame;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx === null) return frame;
      ctx.drawImage(frame, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const sheetT = keyPixelsToTransmittance(imageData.data);
      // Phase 67 (PROJ-13, D-19): the encoded relief shade/glint raster shades
      // the decal stamp (the display's emboss fold is inert on a blank sheet).
      const reliefShadeBytes = readRgbaBytes(reliefShade, width, height);
      let out: Uint8Array;
      if (resolved.every((entry) => entry.blendMode === 'normal')) {
        const { stampT, presence, occlusion } = composeStampBytes(resolved, width, height);
        const coverT = readRgbaBytes(coverage, width, height);
        out = coverT !== null
          ? combinePhotoByCoveragePixels(sheetT, stampT, coverT, width, height, 'normal', presence, reliefShadeBytes, occlusion)
          : combinePhotoUnderSheetPixels(sheetT, stampT, width, height, 'normal', presence, reliefShadeBytes, occlusion);
      } else {
        const coverT = readRgbaBytes(coverage, width, height);
        let currentT = sheetT;
        for (const entry of resolved) {
          const { stampT, presence, occlusion } = composeSingleStamp(entry, width, height);
          currentT = coverT !== null
            ? combinePhotoByCoveragePixels(
                currentT,
                stampT,
                coverT,
                width,
                height,
                entry.blendMode,
                presence,
                reliefShadeBytes,
                occlusion,
              )
            : combinePhotoUnderSheetPixels(
                currentT,
                stampT,
                width,
                height,
                entry.blendMode,
                presence,
                reliefShadeBytes,
                occlusion,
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

/**
 * quick 261227-e2b (GSD-QUICK-PROMPT-09): the bake's app-supplied photo base
 * raster producer (`AquarelleBakeOptions.photoBaseRaster`). Returns a function
 * that resolves the active placements in timeline order, stamps them through
 * the shipped Phase-66 pipeline over a WHITE transmittance sheet (all-normal:
 * one pass `composeStampBytes` -> `combinePhotoUnderSheetPixels`; non-normal:
 * sequential `composeSingleStamp` over the running result), and writes the
 * bytes into an off-screen canvas at the key size. The raster is the photo as
 * it sits UNDER the sheet (colour grade / blend / opacity applied); relief
 * shade and occlusion stay null — the sheet dab composite happens later in
 * the bake. Fail-soft like `createAquarellePhotoCompositor`: invalid size /
 * empty placements / no resolvable image / a throw yields null (the bake then
 * skips the bind).
 */
export function createAquarellePhotoBaseRaster(
  deps: AquarellePhotoCompositorDeps,
  size: { width: number; height: number },
): (placements: readonly AquarellePhotoSourcePlacement[]) => HTMLCanvasElement | null {
  const { width, height } = size;
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isInteger(width) ||
    !Number.isInteger(height)
  ) {
    return () => null;
  }
  return (placements) => {
    if (placements.length === 0) return null;
    try {
      const resolved = resolvePlacements(placements, width, deps.resolveImage);
      if (resolved.length === 0) return null;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx === null) return null;
      const white = new Uint8Array(width * height * 4).fill(255);
      let out: Uint8Array;
      if (resolved.every((entry) => entry.blendMode === 'normal')) {
        const { stampT, presence } = composeStampBytes(resolved, width, height);
        out = combinePhotoUnderSheetPixels(white, stampT, width, height, 'normal', presence, null, null);
      } else {
        let currentT: Uint8Array = white.slice();
        for (const entry of resolved) {
          const { stampT, presence } = composeSingleStamp(entry, width, height);
          currentT = combinePhotoUnderSheetPixels(
            currentT,
            stampT,
            width,
            height,
            entry.blendMode,
            presence,
            null,
            null,
          );
        }
        out = currentT;
      }
      const imageData = ctx.createImageData(width, height);
      imageData.data.set(out);
      ctx.putImageData(imageData, 0, 0);
      return canvas;
    } catch {
      return null;
    }
  };
}
