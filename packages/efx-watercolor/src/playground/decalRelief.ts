// ============================================================
//  decalRelief.ts — Phase 67 (PROJ-15, PROJ-13, D-04, D-05, D-06,
//  D-07, D-08, D-09, D-11, D-23, D-26): the decal relief deposit law.
//
//  The CPU executable spec for 67-05's decalReliefFS shader (the
//  GPU mirror interpolates the same DECAL_RELIEF_TOOTH_WEIGHT /
//  DECAL_RELIEF_PAPER_HEIGHT_MID constants into GLSL — one source
//  of truth for the calibration value — and the ONE TOOTH_GATE_GLSL
//  gate whose TS twin lives in toothGate.ts).
//
//  The law (D-04, gated by PROJ-15 / D-06):
//    c = depth · mask · (H + 0.25 · toothGate(aboveComposite(mask, cover)) · (paperHeight − 0.5))
//  where
//    H    = Height byte / 255, LINEAR (the Height asset is a Linear
//           colourspace asset — no sRGB transfer, D-11/D-23); the
//           converted Height RGBA carries the 0.5-centred combined
//           height in R (D-07 positive-offset encoding);
//    mask = (alphaByte / 255) · clamp01(opacity) — the exact
//           effective-alpha law composeStampPixels uses (D-05);
//    cover = the paint coverage above the paper (0..1) — the
//           aboveComposite union of mask and cover feeds the shared
//           thickness-gated tooth gate (D-06), so an opaque decal
//           or opaque paint gives gate 0 (no canvas weave on top of
//           its relief) while a semi-transparent placement lets the
//           tooth through;
//    paperHeight = the engine's own uPaper.g document sample (0..1,
//           mid 0.5).
//
//  The deposit is ADDITIVE in the relief field (D-09, like a dab),
//  clamped at 0 so a masked texel never digs below the paper (D-07
//  positivity), and depth 0 is the exact neutral switch (D-26).
// ============================================================

import { aboveComposite, toothGate } from './toothGate'

/** D-04 calibration start: the paper-tooth weight on the 0.5-offset paper height. */
export const DECAL_RELIEF_TOOTH_WEIGHT = 0.25

/** The paper-height mid the tooth term is centred on (paperHeight − 0.5). */
export const DECAL_RELIEF_PAPER_HEIGHT_MID = 0.5

/**
 * 67-UAT (normal-detail mix): the scale the decoded document-frame decal
 * normal xy is applied with before it joins the emboss normal
 * (`(l - r)·bump + nx·gain`, `(b - t)·bump + ny·gain`). The normal map's own
 * [-1, 1] range used at 1.0 read as hammered foil on live UAT (the sparkle —
 * and the crest glint scales with the tilt) — 0.35 kept the micro detail
 * while the Height-derived macro slope carried the form. 67-UAT-2: the
 * relief depth default moved to 0.5 (which halves every deposit), so the
 * gain doubles to 0.7 — the crest glint reads exactly as the 0.35-at-1.0
 * look the artist approved. Interpolated into displaySource via glslFloat.
 */
export const DECAL_NORMAL_GAIN = 0.7

/**
 * 67-UAT-2 (micro-shadows): the tilt gain the decal emboss normal is scaled
 * by for the DIFFUSE shade term only (`litDelta`), when a decal normal
 * target is bound (`uDecalNormalOn > 0.5`). A decal Height map is a 0..1
 * displacement whose 2-texel gradient is ~0.03 — at the engine's 75°
 * elevation light the plain emboss shaded a decal by ±5 % (live UAT: "on
 * ne voit pas les micro-ombres"). Scaling the tilted normal before the
 * normalize deepens the directional shade in float — no extra quantisation —
 * while the crest glint keeps its own unscaled normal (the artist approved
 * the specular as-is). The paint emboss never sees it: a live sheet carries
 * no decal normal target.
 */
export const DECAL_SHADE_GAIN = 8

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/**
 * Height byte -> linear 0..1 height (no sRGB transfer, D-11/D-23).
 * Out-of-range bytes clamp to 0..1; non-finite input fails closed to 0.
 */
export function decalReliefHeight(byte: number): number {
  if (!Number.isFinite(byte)) return 0
  return Math.min(255, Math.max(0, byte)) / 255
}

/**
 * The effective alpha mask `(alphaByte / 255) · clamp01(opacity)` — the exact
 * law composeStampPixels uses (D-05 'same mask as the stamp'). Non-finite
 * input fails closed to 0.
 */
export function decalReliefMask(alphaByte: number, opacity: number): number {
  if (!Number.isFinite(alphaByte) || !Number.isFinite(opacity)) return 0
  const alpha = Math.min(255, Math.max(0, alphaByte)) / 255
  return alpha * clamp01(opacity)
}

/**
 * The D-04 additive-tooth deposit, gated by the shared thickness-gated
 * paper-tooth gate (PROJ-15 / D-06):
 *   max(0, depth · mask · (height + 0.25 · toothGate(aboveComposite(mask, cover)) · (paperHeight − 0.5)))
 * `cover` is the paint coverage above the paper (0..1, default 0).
 * Fails closed to 0 for any non-finite height/paperHeight/depth/mask,
 * depth <= 0 or mask <= 0; a non-finite cover maps to above 1 -> gate 0
 * -> depth · mask · height.
 */
export function decalReliefDeposit(
  height: number,
  paperHeight: number,
  depth: number,
  mask: number,
  cover: number = 0,
): number {
  if (
    !Number.isFinite(height) ||
    !Number.isFinite(paperHeight) ||
    !Number.isFinite(depth) ||
    !Number.isFinite(mask)
  ) {
    return 0
  }
  if (depth <= 0 || mask <= 0) return 0
  return Math.max(
    0,
    depth *
      mask *
      (height +
        DECAL_RELIEF_TOOTH_WEIGHT *
          toothGate(aboveComposite(mask, cover)) *
          (paperHeight - DECAL_RELIEF_PAPER_HEIGHT_MID)),
  )
}

/**
 * The CPU numeric mirror of the GPU deposit over a document-resolution field.
 *
 * `field` is the additive relief field (canvas order, idx = y*width + x);
 * `raster` is the canvas-order ImageData RGBA placement raster (R = Height
 * byte, A = opacity mask); `paperHeight` is the document paper-height map;
 * `cover` is the optional canvas-order paint coverage above the paper
 * (0..1 per texel) that feeds the shared tooth gate (PROJ-15 / D-06).
 *
 * Guards: RangeError (before any indexing) on non-integer/non-positive
 * width or height, or when field/raster/paperHeight lengths do not match
 * (or when a provided cover length differs from width*height).
 * depth <= 0 (or non-finite) and opacity <= 0 (or non-finite) return 0
 * WITHOUT touching the field (depth 0 = exact neutral, D-26).
 * Rows called without cover behave as cover 0.
 *
 * Returns the count of texels that received c > 0 (alpha-0 / clamped texels
 * and zero deposits leave the field untouched).
 */
export function depositDecalReliefIntoField(
  field: Float32Array,
  raster: Uint8ClampedArray,
  paperHeight: Float32Array,
  width: number,
  height: number,
  depth: number,
  opacity: number,
  cover?: Float32Array,
): number {
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new RangeError(
      `depositDecalReliefIntoField: width and height must be positive integers (got ${width}x${height})`,
    )
  }
  const texels = width * height
  if (field.length !== texels) {
    throw new RangeError(
      `depositDecalReliefIntoField: field length ${field.length} must equal width*height (${texels})`,
    )
  }
  if (raster.length !== texels * 4) {
    throw new RangeError(
      `depositDecalReliefIntoField: raster length ${raster.length} must equal width*height*4 (${texels * 4})`,
    )
  }
  if (paperHeight.length !== texels) {
    throw new RangeError(
      `depositDecalReliefIntoField: paperHeight length ${paperHeight.length} must equal width*height (${texels})`,
    )
  }
  if (cover !== undefined && cover.length !== texels) {
    throw new RangeError(
      `depositDecalReliefIntoField: cover length ${cover.length} must equal width*height (${texels})`,
    )
  }
  if (!Number.isFinite(depth) || depth <= 0 || !Number.isFinite(opacity) || opacity <= 0) {
    return 0
  }
  let count = 0
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = y * width + x
      const mask = decalReliefMask(raster[idx * 4 + 3], opacity)
      if (mask === 0) continue
      const c = decalReliefDeposit(
        decalReliefHeight(raster[idx * 4]),
        paperHeight[idx],
        depth,
        mask,
        cover === undefined ? 0 : cover[idx]!,
      )
      if (c > 0) {
        field[idx] += c
        count += 1
      }
    }
  }
  return count
}
