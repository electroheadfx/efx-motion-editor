// ============================================================
//  decalRelief.test.ts — Phase 67 (PROJ-15, PROJ-13, D-04, D-05,
//  D-06, D-07, D-08, D-09, D-11, D-23, D-26) + 261220-gs6: numeric
//  mirror of the decal relief deposit law.
//
//  Family: pure numeric-mirror tests on the existing setup — no
//  WebGL2 and no canvas; the GPU half is 67-05's decalReliefFS,
//  which since 261220-gs6 is the pure depth·mask·height deposit (no
//  tooth term; the paper tooth is display-time and thickness-gated in
//  shaders.ts).
//
//  Laws pinned here:
//   1. The deposit law is pure: c = depth · mask · H, with
//      H = Height byte / 255 linearly (the Height asset is a Linear
//      colourspace asset — no sRGB transfer, D-11/D-23) and
//      mask = (alpha / 255) · clamp01(opacity) (the exact effective-
//      alpha law composeStampPixels uses, D-05).
//   2. The deposit clamps at 0 (D-07 positivity) and fails closed to 0
//      on any non-finite input, depth <= 0 or mask <= 0.
//   3. depositDecalReliefIntoField is the CPU mirror of the GPU
//      additive deposit: depth 0 leaves the field byte-identical (exact
//      neutral, D-26), alpha-0 texels leave the field untouched, a second
//      application doubles the field (D-09 additive), and length guards
//      throw RangeError before any indexing.
//   4. The height slope is depth · mask · ΔH: a linear height ramp keeps
//      the signed-height slope exactly depth · mask.
// ============================================================

import { describe, expect, it } from 'vitest'
import {
  DECAL_RELIEF_PAPER_HEIGHT_MID,
  DECAL_RELIEF_TOOTH_WEIGHT,
  decalReliefDeposit,
  decalReliefHeight,
  decalReliefMask,
  depositDecalReliefIntoField,
} from './decalRelief'

/** Build a canvas-order RGBA raster from [R, A] pairs (one per texel). */
function rasterOf(texels: ReadonlyArray<readonly [number, number]>): Uint8ClampedArray {
  const out = new Uint8ClampedArray(texels.length * 4)
  texels.forEach(([r, a], i) => {
    out[i * 4] = r
    out[i * 4 + 3] = a
  })
  return out
}

describe('decal relief constants (D-04)', () => {
  it('pins the calibration weight 0.25 and the paper-height mid 0.5', () => {
    expect(DECAL_RELIEF_TOOTH_WEIGHT).toBe(0.25)
    expect(DECAL_RELIEF_PAPER_HEIGHT_MID).toBe(0.5)
  })
})

describe('decalReliefHeight (D-07, D-11, D-23)', () => {
  it('maps a Height byte linearly to 0..1 with no sRGB transfer', () => {
    expect(decalReliefHeight(0)).toBe(0)
    expect(decalReliefHeight(127.5)).toBe(0.5)
    expect(decalReliefHeight(255)).toBe(1)
    // 0.5-centred combined height byte: 128 -> 128/255 (linear, not sRGB).
    expect(decalReliefHeight(128)).toBe(128 / 255)
  })

  it('clamps out-of-range bytes and fails closed on non-finite input', () => {
    expect(decalReliefHeight(-4)).toBe(0)
    expect(decalReliefHeight(300)).toBe(1)
    expect(decalReliefHeight(Number.NaN)).toBe(0)
    expect(decalReliefHeight(Number.POSITIVE_INFINITY)).toBe(0)
    expect(decalReliefHeight(Number.NEGATIVE_INFINITY)).toBe(0)
  })
})

describe('decalReliefMask (D-05 same mask as the stamp)', () => {
  it('is (alphaByte / 255) * clamp01(opacity)', () => {
    expect(decalReliefMask(255, 1)).toBe(1)
    expect(decalReliefMask(128, 1)).toBe(128 / 255)
    expect(decalReliefMask(255, 0.5)).toBe(0.5)
    expect(decalReliefMask(255, 0.25)).toBe(0.25)
  })

  it('clamps alpha to 0..255, opacity to 0..1 and fails closed on non-finite input', () => {
    expect(decalReliefMask(0, 1)).toBe(0)
    expect(decalReliefMask(300, 1)).toBe(1)
    expect(decalReliefMask(-10, 1)).toBe(0)
    expect(decalReliefMask(255, -1)).toBe(0)
    expect(decalReliefMask(255, 2)).toBe(1)
    expect(decalReliefMask(255, Number.NaN)).toBe(0)
    expect(decalReliefMask(Number.NaN, 1)).toBe(0)
    expect(decalReliefMask(255, Number.POSITIVE_INFINITY)).toBe(0)
  })
})

describe('decalReliefDeposit (D-04 pure depth · mask · height, D-07, 261220-gs6)', () => {
  it('is the pure product depth * mask * height', () => {
    expect(decalReliefDeposit(0.5, 1, 1)).toBe(0.5)
    expect(decalReliefDeposit(0.5, 1, 0.5)).toBe(0.25)
    expect(decalReliefDeposit(0.5, 2, 0.5)).toBe(0.5)
    expect(decalReliefDeposit(0.5, 1, 0)).toBe(0)
  })

  it('returns 0 for height 0, depth <= 0 or mask <= 0', () => {
    expect(decalReliefDeposit(0, 1, 1)).toBe(0)
    expect(decalReliefDeposit(0.5, 0, 1)).toBe(0)
    expect(decalReliefDeposit(0.5, -1, 1)).toBe(0)
    expect(decalReliefDeposit(0.5, 1, 0)).toBe(0)
    expect(decalReliefDeposit(0.5, 1, -0.5)).toBe(0)
  })

  it('clamps at 0 so a masked texel never digs below the paper (D-07 positivity)', () => {
    expect(decalReliefDeposit(0, 1, 1)).toBe(0)
    expect(decalReliefDeposit(-1, 1, 1)).toBe(0)
  })

  it('fails closed to 0 for any non-finite argument', () => {
    for (const nan of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(decalReliefDeposit(nan, 1, 1)).toBe(0)
      expect(decalReliefDeposit(0.5, nan, 0.5)).toBe(0)
      expect(decalReliefDeposit(0.5, 1, nan)).toBe(0)
    }
  })

  it('is linear in depth', () => {
    const base = decalReliefDeposit(0.5, 1, 0.5)
    expect(base).toBe(0.25)
    expect(decalReliefDeposit(0.5, 2, 0.5)).toBe(2 * base)
    expect(decalReliefDeposit(0.5, 2, 0.5)).toBe(0.5)
  })

  it('is ordered by height (the height slope is depth * mask * delta-H)', () => {
    expect(decalReliefDeposit(0.25, 1, 1)).toBeLessThan(decalReliefDeposit(0.75, 1, 1))
    const depth = 0.8
    const mask = 0.5
    const prev = decalReliefDeposit(0.25, depth, mask)
    const next = decalReliefDeposit(0.75, depth, mask)
    expect(next - prev).toBeCloseTo(depth * mask * (0.75 - 0.25), 12)
  })
})

describe('depositDecalReliefIntoField (CPU numeric mirror, PROJ-15 / D-04/D-05/D-07/D-08/D-09/D-26)', () => {
  // 2x2 canvas-order fixture (pure law c = depth · mask · H):
  //   texel 0: H = 1,   mask = 1        -> c = 1
  //   texel 1: H = 128/255, mask = 128/255 -> c = decalReliefDeposit(128/255, 1, 128/255)
  //   texel 2: alpha 0 -> untouched
  //   texel 3: H = 51/255 (0.2), mask = 1 -> c = 0.2
  const raster = rasterOf([
    [255, 255],
    [128, 128],
    [0, 0],
    [51, 255],
  ])
  const baseline = Float32Array.from([0.1, 0.2, 0.3, 0.4])

  it('adds the pure deposit to masked texels, leaves alpha-0 texels unchanged and counts c > 0 texels', () => {
    const field = Float32Array.from(baseline)
    const count = depositDecalReliefIntoField(field, raster, 2, 2, 1, 1)
    expect(count).toBe(3)
    expect(field[0]).toBeCloseTo(baseline[0]! + 1, 5)
    expect(field[1]).toBeCloseTo(
      baseline[1]! + decalReliefDeposit(128 / 255, 1, 128 / 255),
      5,
    )
    // Alpha 0: the field texel is byte-identical to the baseline.
    expect(field[2]).toBe(baseline[2])
    // depth * mask * H = 1 * 1 * 51 / 255.
    expect(field[3]).toBeCloseTo(baseline[3]! + 51 / 255, 5)
  })

  it('leaves the field byte-identical and returns 0 for depth 0 (exact neutral, D-26)', () => {
    const field = Float32Array.from(baseline)
    const copy = Float32Array.from(baseline)
    expect(depositDecalReliefIntoField(field, raster, 2, 2, 0, 1)).toBe(0)
    expect(Array.from(field)).toEqual(Array.from(copy))
  })

  it('returns 0 without touching the field for non-finite depth or opacity <= 0', () => {
    for (const depth of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const field = Float32Array.from(baseline)
      const copy = Float32Array.from(baseline)
      expect(depositDecalReliefIntoField(field, raster, 2, 2, depth, 1)).toBe(0)
      expect(Array.from(field)).toEqual(Array.from(copy))
    }
    for (const opacity of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const field = Float32Array.from(baseline)
      const copy = Float32Array.from(baseline)
      expect(depositDecalReliefIntoField(field, raster, 2, 2, 1, opacity)).toBe(0)
      expect(Array.from(field)).toEqual(Array.from(copy))
    }
  })

  it('doubles the field on a second application (D-09 additive)', () => {
    const field = new Float32Array(4)
    expect(depositDecalReliefIntoField(field, raster, 2, 2, 1, 1)).toBe(3)
    const once = Float32Array.from(field)
    expect(depositDecalReliefIntoField(field, raster, 2, 2, 1, 1)).toBe(3)
    for (let i = 0; i < field.length; i += 1) {
      expect(field[i]).toBeCloseTo(once[i]! * 2, 6)
    }
    // Alpha-0 texel stays exactly 0.
    expect(field[2]).toBe(0)
  })

  it('does not count or touch a texel whose deposit is 0 (H = 0)', () => {
    const field = Float32Array.from([0.5])
    const zeroHeight = rasterOf([[0, 128]])
    const count = depositDecalReliefIntoField(field, zeroHeight, 1, 1, 1, 1)
    expect(count).toBe(0)
    expect(field[0]).toBe(0.5)
  })

  it('throws RangeError on bad dimensions or mismatched lengths before indexing', () => {
    const field = new Float32Array(4)
    const raster4 = new Uint8ClampedArray(16)
    // Width / height must be positive integers.
    expect(() => depositDecalReliefIntoField(field, raster4, 0, 2, 1, 1)).toThrow(RangeError)
    expect(() => depositDecalReliefIntoField(field, raster4, -2, 2, 1, 1)).toThrow(RangeError)
    expect(() => depositDecalReliefIntoField(field, raster4, 1.5, 2, 1, 1)).toThrow(RangeError)
    expect(() => depositDecalReliefIntoField(field, raster4, Number.NaN, 2, 1, 1)).toThrow(RangeError)
    expect(() => depositDecalReliefIntoField(field, raster4, 2, 0, 1, 1)).toThrow(RangeError)
    expect(() => depositDecalReliefIntoField(field, raster4, 2, 2.5, 1, 1)).toThrow(RangeError)
    expect(() =>
      depositDecalReliefIntoField(field, raster4, 2, Number.POSITIVE_INFINITY, 1, 1),
    ).toThrow(RangeError)
    // Mismatched buffer lengths.
    expect(() =>
      depositDecalReliefIntoField(new Float32Array(3), raster4, 2, 2, 1, 1),
    ).toThrow(RangeError)
    expect(() =>
      depositDecalReliefIntoField(field, new Uint8ClampedArray(15), 2, 2, 1, 1),
    ).toThrow(RangeError)
    // The guards fire before the depth-0 neutral early return.
    expect(() =>
      depositDecalReliefIntoField(new Float32Array(3), raster4, 2, 2, 0, 1),
    ).toThrow(RangeError)
  })
})
