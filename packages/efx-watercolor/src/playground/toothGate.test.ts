// ============================================================
//  toothGate.test.ts — Phase 67 (PROJ-15, D-06) + 261220-gs6:
//  numeric mirror of the shared thickness-gated paper-tooth law.
//
//  Family: pure numeric-mirror tests on the existing setup — no
//  WebGL2. The GPU half is the ONE TOOTH_GATE_GLSL snippet that
//  displaySource interpolates (via toothHelpers); this file pins the
//  TS executable spec it mirrors.
//
//  Laws pinned here:
//   1. toothGate(above) = 1 − smoothstep(0, 1, above) over the
//      clamped input: full tooth at above 0, exactly 0 at above 1,
//      symmetric about 0.5, monotone non-increasing, clamped outside
//      0..1 and fail-closed 0 on non-finite input.
//   2. toothVisibility(thickness) = toothGate(clamp01(thickness /
//      TOOTH_BURIAL_THICKNESS)) with TOOTH_BURIAL_THICKNESS = 0.008 raw
//      relief-field thickness units: full tooth at thickness 0 (bare
//      paper), exactly 0 at and above the burial thickness. Calibrated
//      against the measured solid film (median 0.006397 keeps ≈0.10,
//      p90 0.007744 nearly buried, p99 0.008881 fully buried).
// ============================================================

import { describe, expect, it } from 'vitest'
import { TOOTH_BURIAL_THICKNESS, toothGate, toothVisibility } from './toothGate'

describe('toothGate (PROJ-15 / D-06)', () => {
  it('maps above 0 to full tooth, above 1 to none and the midpoints to the smoothstep complement', () => {
    expect(toothGate(0)).toBe(1)
    expect(toothGate(1)).toBe(0)
    expect(toothGate(0.5)).toBe(0.5)
    expect(toothGate(0.25)).toBe(0.84375)
    expect(toothGate(0.75)).toBe(0.15625)
  })

  it('is symmetric about 0.5: toothGate(x) + toothGate(1 - x) == 1', () => {
    for (const x of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      expect(toothGate(x) + toothGate(1 - x)).toBeCloseTo(1, 12)
    }
  })

  it('is monotone non-increasing over a 0..1 grid', () => {
    let prev = toothGate(0)
    for (let i = 1; i <= 20; i += 1) {
      const cur = toothGate(i * 0.05)
      expect(cur).toBeLessThan(prev)
      prev = cur
    }
    expect(prev).toBe(toothGate(1))
  })

  it('clamps out-of-range input: negative gives full tooth, above 1 gives none', () => {
    expect(toothGate(-0.5)).toBe(1)
    expect(toothGate(2)).toBe(0)
  })

  it('fails closed to 0 (no tooth) on non-finite input', () => {
    expect(toothGate(Number.NaN)).toBe(0)
    expect(toothGate(Number.POSITIVE_INFINITY)).toBe(0)
    expect(toothGate(Number.NEGATIVE_INFINITY)).toBe(0)
  })
})

describe('toothVisibility (261220-gs6 — thickness-gated tooth)', () => {
  it('pins the burial thickness at 0.008 raw relief units', () => {
    expect(TOOTH_BURIAL_THICKNESS).toBe(0.008)
  })

  it('maps thickness through toothGate(clamp01(thickness / 0.008))', () => {
    expect(toothVisibility(0)).toBe(1)
    expect(toothVisibility(0.001)).toBe(0.95703125)
    expect(toothVisibility(0.002)).toBe(0.84375)
    expect(toothVisibility(0.004)).toBe(0.5)
    expect(toothVisibility(0.006)).toBe(0.15625)
    expect(toothVisibility(0.008)).toBe(0)
    expect(toothVisibility(0.02)).toBe(0)
  })

  it('clamps negative thickness to full tooth', () => {
    expect(toothVisibility(-1)).toBe(1)
    expect(toothVisibility(-0.004)).toBe(1)
  })

  it('fails closed to 0 on non-finite thickness', () => {
    expect(toothVisibility(Number.NaN)).toBe(0)
    expect(toothVisibility(Number.POSITIVE_INFINITY)).toBe(0)
    expect(toothVisibility(Number.NEGATIVE_INFINITY)).toBe(0)
  })

  it('is monotone non-increasing over 0..0.008', () => {
    let prev = toothVisibility(0)
    for (let i = 1; i <= 16; i += 1) {
      const cur = toothVisibility((i / 16) * TOOTH_BURIAL_THICKNESS)
      expect(cur).toBeLessThan(prev)
      prev = cur
    }
    expect(prev).toBe(toothVisibility(TOOTH_BURIAL_THICKNESS))
    expect(prev).toBe(0)
  })

  it('calibrates against the measured solid film: median keeps ~0.10, p90 ~buried, p99 buried', () => {
    // Measured solid-film thickness quantiles (261220-gs6 calibration):
    const median = toothVisibility(0.006397)
    expect(median).toBeGreaterThan(0.1)
    expect(median).toBeLessThan(0.11)
    expect(toothVisibility(0.007744)).toBeLessThan(0.01)
    expect(toothVisibility(0.008881)).toBe(0)
  })
})
