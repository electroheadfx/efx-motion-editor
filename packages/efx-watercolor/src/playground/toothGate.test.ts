// ============================================================
//  toothGate.test.ts — Phase 67 (PROJ-15, D-06): numeric mirror
//  of the shared thickness-gated paper-tooth gate law.
//
//  Family: pure numeric-mirror tests on the existing setup — no
//  WebGL2. The GPU half is the ONE TOOTH_GATE_GLSL snippet that both
//  reliefFS and decalReliefFS interpolate; this file pins the TS
//  executable spec it mirrors.
//
//  Laws pinned here:
//   1. toothGate(above) = 1 − smoothstep(0, 1, above) over the
//      clamped input: full tooth at above 0, exactly 0 at above 1,
//      symmetric about 0.5, monotone non-increasing, clamped outside
//      0..1 and fail-closed 0 on non-finite input.
//   2. aboveComposite(mask, cover) = 1 − (1 − clamp01(mask)) ·
//      (1 − clamp01(cover)) — the union of the decal's own mask and
//      the paint coverage above the paper; commutative, clamped, and
//      fail-closed to 1 (opaque → gate 0) on non-finite input.
//   3. Composition: an opaque decal or opaque paint above suppresses
//      the tooth exactly.
// ============================================================

import { describe, expect, it } from 'vitest'
import { aboveComposite, toothGate } from './toothGate'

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

describe('aboveComposite (PROJ-15 / D-06)', () => {
  it('is the union of the mask and the paint coverage above the paper', () => {
    expect(aboveComposite(0, 0)).toBe(0)
    expect(aboveComposite(1, 0)).toBe(1)
    expect(aboveComposite(0, 1)).toBe(1)
    expect(aboveComposite(1, 1)).toBe(1)
    expect(aboveComposite(0.5, 0)).toBe(0.5)
    expect(aboveComposite(0, 0.5)).toBe(0.5)
    expect(aboveComposite(0.5, 0.5)).toBe(0.75)
  })

  it('is commutative', () => {
    expect(aboveComposite(0.3, 0.6)).toBe(aboveComposite(0.6, 0.3))
  })

  it('clamps out-of-range inputs to 0..1', () => {
    expect(aboveComposite(2, 0)).toBe(1)
    expect(aboveComposite(0, -1)).toBe(0)
  })

  it('fails closed to 1 (opaque -> gate 0) on non-finite input', () => {
    expect(aboveComposite(Number.NaN, 0)).toBe(1)
    expect(aboveComposite(0, Number.NaN)).toBe(1)
  })
})

describe('tooth gate compositions (PROJ-15 / D-06)', () => {
  it('suppresses the tooth for an opaque decal mask (no cover)', () => {
    expect(toothGate(aboveComposite(1, 0))).toBe(0)
  })

  it('suppresses the tooth for opaque paint above the paper (no mask)', () => {
    expect(toothGate(aboveComposite(0, 1))).toBe(0)
  })
})
