// ============================================================
//  decalRelief.test.ts — Phase 67 (PROJ-15, PROJ-13, D-04, D-05,
//  D-06, D-07, D-08, D-09, D-11, D-23, D-26): numeric mirror of the
//  gated decal relief deposit law.
//
//  Family: pure numeric-mirror tests on the existing setup — no
//  WebGL2 and no canvas; the GPU half is 67-05's decalReliefFS,
//  retrofitted in 67-07 to interpolate the ONE TOOTH_GATE_GLSL gate.
//
//  Laws pinned here:
//   1. The deposit law is additive: c = depth · mask · (H + 0.25 ·
//      toothGate(aboveComposite(mask, cover)) · (paperHeight − 0.5)),
//      with H = Height byte / 255 linearly (the Height asset is a
//      Linear colourspace asset — no sRGB transfer, D-11/D-23),
//      mask = (alpha / 255) · clamp01(opacity) (the exact effective-
//      alpha law composeStampPixels uses, D-05) and aboveComposite the
//      clamped union of the decal's own mask and the paint coverage
//      above the paper (PROJ-15, D-06). An opaque mask or opaque
//      cover gives gate 0 — c reduces to depth · mask · H.
//   2. The deposit clamps at 0 (D-07 positivity) and fails closed to 0
//      on any non-finite input, depth <= 0 or mask <= 0; a non-finite
//      cover maps to above 1 → gate 0 → depth · mask · H.
//   3. depositDecalReliefIntoField is the CPU mirror of the GPU
//      additive deposit: depth 0 leaves the field byte-identical (exact
//      neutral, D-26), alpha-0 texels leave the field untouched, a second
//      application doubles the field (D-09 additive), an optional
//      per-texel cover array feeds the gate, and length guards throw
//      RangeError before any indexing.
//   4. The tooth term is independently additive in height: a linear
//      height ramp keeps the signed-height slope independent of the
//      0.5 paper-height offset.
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

describe('decalReliefDeposit (D-04 additive tooth over D-07 encoding, gated by PROJ-15 / D-06)', () => {
  it('reduces to depth * mask * height at paperHeight 0.5 (the tooth term vanishes)', () => {
    expect(decalReliefDeposit(0.5, 0.5, 1, 1)).toBe(0.5)
    expect(decalReliefDeposit(0.5, DECAL_RELIEF_PAPER_HEIGHT_MID, 1, 1)).toBe(0.5)
  })

  it('shows no tooth at mask 1 (opaque decal -> gate 0, depth * mask * height)', () => {
    expect(decalReliefDeposit(0.5, 1, 1, 1, 0)).toBe(0.5)
    expect(decalReliefDeposit(0.5, 0, 1, 1, 0)).toBe(0.5)
  })

  it('lets the tooth through for a partial mask with the 0.25-weighted paper-height offset', () => {
    // mask 0.5, cover 0 -> above 0.5 -> gate 0.5 -> 0.5 * (0.5 + 0.25 * 0.5 * 0.5) = 0.28125
    expect(decalReliefDeposit(0.5, 1, 1, 0.5, 0)).toBe(0.28125)
    // mask 0.5, cover 0.5 -> above 0.75 -> gate 0.15625 -> 0.5 * (0.5 + 0.25 * 0.15625 * 0.5)
    expect(decalReliefDeposit(0.5, 1, 1, 0.5, 0.5)).toBe(0.259765625)
    // cover 1 -> above 1 -> gate 0 -> depth * mask * height
    expect(decalReliefDeposit(0.5, 1, 1, 0.5, 1)).toBe(0.25)
    // non-finite cover -> above 1 -> gate 0 -> depth * mask * height
    expect(decalReliefDeposit(0.5, 1, 1, 0.5, Number.NaN)).toBe(0.25)
  })

  it('returns 0 for depth <= 0 or mask <= 0', () => {
    expect(decalReliefDeposit(0.5, 1, 0, 1)).toBe(0)
    expect(decalReliefDeposit(0.5, 1, -1, 1)).toBe(0)
    expect(decalReliefDeposit(0.5, 1, 1, 0)).toBe(0)
    expect(decalReliefDeposit(0.5, 1, 1, -0.5)).toBe(0)
  })

  it('clamps at 0 so a masked texel never digs below the paper (D-07 positivity)', () => {
    // mask 0.5, cover 0 -> gate 0.5 -> tooth -0.0625 at paperHeight 0, height 0.
    expect(decalReliefDeposit(0, 0, 1, 0.5, 0)).toBe(0)
    expect(decalReliefDeposit(0, 0, 1, 1)).toBe(0)
    expect(decalReliefDeposit(0.1, 0, 1, 0.5, 0)).toBeGreaterThan(0)
    expect(decalReliefDeposit(0.5, 0, 1, 0.5, 0)).toBeGreaterThan(0)
  })

  it('fails closed to 0 for any non-finite argument', () => {
    for (const nan of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(decalReliefDeposit(nan, 0.5, 1, 1)).toBe(0)
      expect(decalReliefDeposit(0.5, nan, 1, 1)).toBe(0)
      expect(decalReliefDeposit(0.5, 0.5, nan, 1)).toBe(0)
      expect(decalReliefDeposit(0.5, 0.5, 1, nan)).toBe(0)
    }
  })

  it('is linear in depth', () => {
    const base = decalReliefDeposit(0.5, 1, 1, 0.5, 0)
    expect(base).toBe(0.28125)
    expect(decalReliefDeposit(0.5, 1, 2, 0.5, 0)).toBe(2 * base)
    expect(decalReliefDeposit(0.5, 1, 2, 0.5, 0)).toBe(0.5625)
  })

  it('keeps the height slope independent of the 0.5 paper-height offset', () => {
    // A constant mask keeps the gate factor constant per texel, so the
    // central difference of the deposits equals depth * mask * (H[next] - H[prev]) / 2.
    const depth = 0.8
    const mask = 0.5
    for (const paperHeight of [0, 0.3, 0.5, 1]) {
      const prev = decalReliefDeposit(0.25, paperHeight, depth, mask)
      const next = decalReliefDeposit(0.75, paperHeight, depth, mask)
      expect((next - prev) / 2).toBeCloseTo((depth * mask * (0.75 - 0.25)) / 2, 12)
    }
  })
})

describe('depositDecalReliefIntoField (CPU numeric mirror, PROJ-15 / D-04/D-05/D-06/D-08/D-09/D-26)', () => {
  // 2x2 canvas-order fixture:
  //   texel 0: H = 1,   mask = 1        paper 0.5 -> gate 0 -> c = 1
  //   texel 1: H = 128/255, mask = 128/255, paper 1 -> c = decalReliefDeposit(128/255, 1, 1, 128/255)
  //   texel 2: alpha 0 -> untouched
  //   texel 3: H = 51/255 (0.2), mask = 1, paper 0 -> gate 0 -> c = 0.2
  const raster = rasterOf([
    [255, 255],
    [128, 128],
    [0, 0],
    [51, 255],
  ])
  const paper = Float32Array.from([0.5, 1, 0.5, 0])
  const baseline = Float32Array.from([0.1, 0.2, 0.3, 0.4])

  it('adds the gated deposit to masked texels, leaves alpha-0 texels unchanged and counts c > 0 texels', () => {
    const field = Float32Array.from(baseline)
    const count = depositDecalReliefIntoField(field, raster, paper, 2, 2, 1, 1)
    expect(count).toBe(3)
    expect(field[0]).toBeCloseTo(baseline[0]! + 1, 5)
    expect(field[1]).toBeCloseTo(
      baseline[1]! + decalReliefDeposit(128 / 255, 1, 1, 128 / 255),
      5,
    )
    // Alpha 0: the field texel is byte-identical to the baseline.
    expect(field[2]).toBe(baseline[2])
    // Opaque mask (alpha 255): gate 0 -> depth * mask * H = 51 / 255.
    expect(field[3]).toBeCloseTo(baseline[3]! + 51 / 255, 5)
  })

  it('reads an optional per-texel cover array as the gate cover input', () => {
    const cover = Float32Array.from([0, 0.5, 1, 0.25])
    const field = Float32Array.from(baseline)
    const count = depositDecalReliefIntoField(field, raster, paper, 2, 2, 1, 1, cover)
    expect(count).toBe(3)
    expect(field[0]).toBeCloseTo(baseline[0]! + decalReliefDeposit(1, 0.5, 1, 1, 0), 5)
    expect(field[1]).toBeCloseTo(
      baseline[1]! + decalReliefDeposit(128 / 255, 1, 1, 128 / 255, 0.5),
      5,
    )
    expect(field[2]).toBe(baseline[2])
    expect(field[3]).toBeCloseTo(baseline[3]! + decalReliefDeposit(51 / 255, 0, 1, 1, 0.25), 5)
    // Cover 0.5 fades the gate on the partial-mask texel.
    const coverZero = Float32Array.from(baseline)
    depositDecalReliefIntoField(coverZero, raster, paper, 2, 2, 1, 1)
    expect(field[1]).toBeLessThan(coverZero[1]!)
  })

  it('behaves as cover 0 when the cover argument is omitted', () => {
    const withoutCover = Float32Array.from(baseline)
    const withZeroCover = Float32Array.from(baseline)
    const zeroCover = new Float32Array(4)
    expect(depositDecalReliefIntoField(withoutCover, raster, paper, 2, 2, 1, 1)).toBe(3)
    expect(depositDecalReliefIntoField(withZeroCover, raster, paper, 2, 2, 1, 1, zeroCover)).toBe(3)
    expect(Array.from(withoutCover)).toEqual(Array.from(withZeroCover))
  })

  it('leaves the field byte-identical and returns 0 for depth 0 (exact neutral, D-26)', () => {
    const field = Float32Array.from(baseline)
    const copy = Float32Array.from(baseline)
    expect(depositDecalReliefIntoField(field, raster, paper, 2, 2, 0, 1)).toBe(0)
    expect(Array.from(field)).toEqual(Array.from(copy))
  })

  it('returns 0 without touching the field for non-finite depth or opacity <= 0', () => {
    for (const depth of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const field = Float32Array.from(baseline)
      const copy = Float32Array.from(baseline)
      expect(depositDecalReliefIntoField(field, raster, paper, 2, 2, depth, 1)).toBe(0)
      expect(Array.from(field)).toEqual(Array.from(copy))
    }
    for (const opacity of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const field = Float32Array.from(baseline)
      const copy = Float32Array.from(baseline)
      expect(depositDecalReliefIntoField(field, raster, paper, 2, 2, 1, opacity)).toBe(0)
      expect(Array.from(field)).toEqual(Array.from(copy))
    }
  })

  it('doubles the field on a second application (D-09 additive)', () => {
    const field = new Float32Array(4)
    expect(depositDecalReliefIntoField(field, raster, paper, 2, 2, 1, 1)).toBe(3)
    const once = Float32Array.from(field)
    expect(depositDecalReliefIntoField(field, raster, paper, 2, 2, 1, 1)).toBe(3)
    for (let i = 0; i < field.length; i += 1) {
      expect(field[i]).toBeCloseTo(once[i]! * 2, 6)
    }
    // Alpha-0 texel stays exactly 0.
    expect(field[2]).toBe(0)
  })

  it('does not count or touch a texel whose deposit clamps to 0', () => {
    const field = Float32Array.from([0.5])
    // Partial mask (alpha 128) keeps the gate open, so the height-0 tooth goes
    // negative and clamps to 0 before the field is touched.
    const clamped = rasterOf([[0, 128]])
    const count = depositDecalReliefIntoField(
      field,
      clamped,
      Float32Array.from([0]),
      1,
      1,
      1,
      1,
    )
    expect(count).toBe(0)
    expect(field[0]).toBe(0.5)
  })

  it('throws RangeError on bad dimensions or mismatched lengths before indexing', () => {
    const make = () => ({
      field: new Float32Array(4),
      raster: new Uint8ClampedArray(16),
      paper: new Float32Array(4),
    })
    // Width / height must be positive integers.
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 0, 2, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, -2, 2, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 1.5, 2, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, Number.NaN, 2, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 2, 0, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 2, 2.5, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 2, Number.POSITIVE_INFINITY, 1, 1)
    }).toThrow(RangeError)
    // Mismatched buffer lengths.
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(new Float32Array(3), f.raster, f.paper, 2, 2, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, new Uint8ClampedArray(15), f.paper, 2, 2, 1, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, new Float32Array(3), 2, 2, 1, 1)
    }).toThrow(RangeError)
    // Mismatched cover length (too short and too long).
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 2, 2, 1, 1, new Float32Array(3))
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 2, 2, 1, 1, new Float32Array(5))
    }).toThrow(RangeError)
    // The guards fire before the depth-0 neutral early return.
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(new Float32Array(3), f.raster, f.paper, 2, 2, 0, 1)
    }).toThrow(RangeError)
    expect(() => {
      const f = make()
      depositDecalReliefIntoField(f.field, f.raster, f.paper, 2, 2, 0, 1, new Float32Array(3))
    }).toThrow(RangeError)
  })
})
