// ============================================================
//  toothGate.test.ts — Phase 67 (PROJ-15, D-06) + 261220-gs6 + 261221-om0:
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
//   3. 261221-om0: the normalized medium film law —
//      film = thickness / MEDIUM_FILM_REFERENCE[responseId],
//      toothVisibility(thickness, filmRef) =
//      toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))²,
//      full tooth at film 0, attenuating hard through film 0.3-0.4
//      (UAT-2 sharpening, 2026-12-21), exactly 0 at film >= 0.5. An
//      omitted / 0 / non-finite / negative filmRef keeps the legacy raw gate.
// ============================================================

import { describe, expect, it } from 'vitest'
import {
  MEDIUM_FILM_REFERENCE,
  TOOTH_BURIAL_FRACTION,
  TOOTH_BURIAL_THICKNESS,
  filmReferenceFor,
  toothGate,
  toothVisibility,
} from './toothGate'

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

describe('normalized medium film burial (261221-om0)', () => {
  const REF = 0.0095

  it('pins the burial fraction at 0.5 — full tooth at film 0, zero at film >= 0.5', () => {
    expect(TOOTH_BURIAL_FRACTION).toBe(0.5)
  })

  it('maps the normalized film through toothGate(clamp01(thickness / filmRef / 0.5))²', () => {
    expect(toothVisibility(0, REF)).toBe(1)
    expect(toothVisibility(REF * 0.25, REF)).toBe(0.25)
    expect(toothVisibility(REF * 0.125, REF)).toBe(0.7119140625)
    expect(toothVisibility(REF * 0.375, REF)).toBe(0.0244140625)
    // UAT-2 (2026-12-21): the squared gate attenuates hard through 0.3-0.4
    expect(toothVisibility(REF * 0.3, REF)).toBeCloseTo(0.123904, 10)
    expect(toothVisibility(REF * 0.4, REF)).toBeCloseTo(0.010816, 10)
    expect(toothVisibility(REF * 0.5, REF)).toBe(0)
    expect(toothVisibility(REF, REF)).toBe(0)
    expect(toothVisibility(REF * 2, REF)).toBe(0)
    expect(toothVisibility(-1, REF)).toBe(1)
  })

  it('keeps the legacy raw gate when filmRef is omitted / 0 / NaN / negative', () => {
    expect(toothVisibility(0.004)).toBe(0.5)
    expect(toothVisibility(0.006)).toBe(0.15625)
    expect(toothVisibility(0.008)).toBe(0)
    expect(toothVisibility(0.004, NaN)).toBe(0.5)
    expect(toothVisibility(0.008, -1)).toBe(0)
    expect(toothVisibility(0.004, 0)).toBe(0.5)
  })

  it('fails closed to 0 on non-finite thickness under a film reference', () => {
    expect(toothVisibility(Number.NaN, REF)).toBe(0)
    expect(toothVisibility(Number.POSITIVE_INFINITY, REF)).toBe(0)
  })

  it('exposes exactly the eight Medium surface reference ids, each a finite positive number', () => {
    expect(Object.keys(MEDIUM_FILM_REFERENCE).sort()).toEqual(
      [
        'bristle-acrylic',
        'bristle-chalk',
        'bristle-fiber-soft',
        'bristle-impasto-hard',
        'bristle-impasto-soft',
        'bristle-round',
        'bristle-solid',
        'bristle-solid-paint',
      ].sort(),
    )
    for (const value of Object.values(MEDIUM_FILM_REFERENCE)) {
      expect(Number.isFinite(value)).toBe(true)
      expect(value).toBeGreaterThan(0)
    }
  })

  it('resolves a film reference per response id and falls back to 0 (legacy gate) elsewhere', () => {
    for (const id of Object.keys(MEDIUM_FILM_REFERENCE)) {
      expect(filmReferenceFor(id)).toBe(MEDIUM_FILM_REFERENCE[id])
    }
    expect(filmReferenceFor('round')).toBe(0)
    expect(filmReferenceFor('wc/round-small')).toBe(0)
    expect(filmReferenceFor('')).toBe(0)
    expect(filmReferenceFor('bristle-unknown')).toBe(0)
  })
})
