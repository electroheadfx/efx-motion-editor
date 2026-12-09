// ============================================================
//  tipHeading — the ONE stable stroke-heading law (quick 261209-q4m).
//
//  The artist (2026-12-09): a slow draw spins the Solid Bristle tip —
//  the per-segment analytic tangent fans under tremor. The law: the
//  tip frame holds its heading until the stroke has travelled a
//  minimum distance, and only then takes a FULL step to the window
//  direction (the accumulated NET chord). In-place tremor adds path
//  but no chord, so the window can never move on a jittery hand; a
//  genuine slow path accumulates chord and follows. The same module
//  gates the cursor ring, so preview = render.
//
//  The constants below are pinned LITERALLY: only a Studio UAT may
//  retune them.
// ============================================================

import { describe, expect, it } from 'vitest'
import {
  advanceTravelHeading,
  TIP_CURVATURE_MAX_RADII,
  TIP_HEADING_MIN_FRAC,
  TIP_HEADING_MIN_PX,
  tipHeadingMinTravel,
  type TravelHeadingState,
} from './tipHeading'

const H = 1080
const GATE = 0.0147

function state(angle = Number.NaN): TravelHeadingState {
  return { angle, accX: 0, accY: 0 }
}

describe('the shipped constants', () => {
  it('pins the minimum travel and the curvature clamp literally', () => {
    expect(TIP_HEADING_MIN_PX).toBe(2)
    expect(TIP_HEADING_MIN_FRAC).toBe(0.1)
    expect(TIP_CURVATURE_MAX_RADII).toBe(2)
  })
})

describe('tipHeadingMinTravel — the size-relative gate', () => {
  it('is max(floor, fraction of the stamp radius) exactly', () => {
    expect(tipHeadingMinTravel(0.13, H)).toBe(
      Math.max(TIP_HEADING_MIN_PX / H, TIP_HEADING_MIN_FRAC * 0.13),
    )
  })

  it('doubles with the radius while the fraction arm owns the gate', () => {
    const one = tipHeadingMinTravel(0.13, H)
    expect(tipHeadingMinTravel(0.26, H)).toBeCloseTo(2 * one, 12)
  })

  it('the two-device-pixel floor wins for tiny stamps and scales inversely with the height', () => {
    expect(tipHeadingMinTravel(0.001, H)).toBe(TIP_HEADING_MIN_PX / H)
    expect(tipHeadingMinTravel(0.001, 540)).toBe(TIP_HEADING_MIN_PX / 540)
    expect(tipHeadingMinTravel(0, H)).toBe(TIP_HEADING_MIN_PX / H)
    expect(tipHeadingMinTravel(Number.NaN, H)).toBe(TIP_HEADING_MIN_PX / H)
  })

  it('never divides by a bad document height — the fraction arm stays finite', () => {
    for (const docHeight of [0, -H, Number.NaN, Number.POSITIVE_INFINITY]) {
      const gate = tipHeadingMinTravel(0.13, docHeight)
      expect(Number.isFinite(gate), `docHeight ${docHeight}`).toBe(true)
      expect(gate).toBe(TIP_HEADING_MIN_FRAC * 0.13)
    }
    expect(Number.isFinite(tipHeadingMinTravel(Number.NaN, Number.NaN))).toBe(true)
  })
})

describe('advanceTravelHeading — the accumulated net-chord window', () => {
  it('holds under an alternating perpendicular tremor around slow forward steps', () => {
    const s = state(0.4)
    const px = 1 / H
    // ±1.3 px perpendicular around 1.6 px forward, alternating — six samples
    // stay below the window (total forward ≈ 0.0089 doc < 0.0147).
    for (let n = 0; n < 6; n++) {
      const chord = advanceTravelHeading(s, 1.6 * px, (n % 2 === 0 ? 1.3 : -1.3) * px, GATE)
      expect(chord, `sample ${n}`).toBe(0)
    }
    expect(s.angle).toBe(0.4)
  })

  it('pure in-place tremor accumulates no chord worth crossing the gate', () => {
    const s = state(1.1)
    const px = 1 / H
    for (let n = 0; n < 40; n++) {
      expect(advanceTravelHeading(s, 0, (n % 2 === 0 ? 1.3 : -1.3) * px, GATE)).toBe(0)
      expect(Math.hypot(s.accX, s.accY)).toBeLessThanOrEqual(1.3 * px + 1e-12)
    }
    expect(s.angle).toBe(1.1)
  })

  it('a straight slow path updates exactly when the accumulated chord reaches the gate', () => {
    const s = state(0.9)
    const step = 1.5 / H
    let updates = 0
    let samples = 0
    let chord = 0
    while (updates === 0) {
      samples += 1
      chord = advanceTravelHeading(s, step, 0, GATE)
      if (chord > 0) updates += 1
      expect(samples).toBeLessThan(100)
    }
    expect(samples).toBe(Math.ceil(GATE / step))
    expect(chord).toBeCloseTo(samples * step, 12)
    expect(s.angle).toBe(0)
    // The accumulator reset: the very next small step holds.
    expect(s.accX).toBe(0)
    expect(s.accY).toBe(0)
    expect(advanceTravelHeading(s, step, 0, GATE)).toBe(0)
  })

  it('a single segment longer than the gate updates in one step', () => {
    const s = state(0)
    expect(advanceTravelHeading(s, 0.03, 0.04, GATE)).toBeCloseTo(0.05, 12)
    expect(s.angle).toBeCloseTo(Math.atan2(0.04, 0.03), 12)
    const r = state(0)
    expect(advanceTravelHeading(r, 0.05, 0, GATE)).toBeCloseTo(0.05, 12)
    expect(r.angle).toBe(0)
  })

  it('back-and-forth reversals update only when the net chord crosses the gate', () => {
    const s = state(0.2)
    // ±0.008 doc pairs net to zero: the window never crosses.
    for (let n = 0; n < 20; n++) {
      expect(advanceTravelHeading(s, n % 2 === 0 ? 0.008 : -0.008, 0, GATE)).toBe(0)
    }
    expect(s.angle).toBe(0.2)
    // Two forward steps cross.
    expect(advanceTravelHeading(s, 0.008, 0, GATE)).toBe(0)
    expect(advanceTravelHeading(s, 0.008, 0, GATE)).toBeCloseTo(0.016, 12)
    expect(s.angle).toBe(0)
  })
})

describe('advanceTravelHeading — guards', () => {
  it('accumulates non-finite deltas as 0', () => {
    const s = state(0.3)
    expect(advanceTravelHeading(s, Number.NaN, Number.POSITIVE_INFINITY, GATE)).toBe(0)
    expect(s.accX).toBe(0)
    expect(s.accY).toBe(0)
    expect(advanceTravelHeading(s, 0.005, 0, GATE)).toBe(0)
    expect(advanceTravelHeading(s, 0.01, 0, GATE)).toBeCloseTo(0.015, 12)
  })

  it('a non-finite gate never yields a NaN angle', () => {
    const s = state(0.5)
    expect(advanceTravelHeading(s, 1, 1, Number.NaN)).toBe(0)
    expect(s.angle).toBe(0.5)
    expect(Number.isFinite(s.angle)).toBe(true)
    expect(advanceTravelHeading(s, 1, 1, Number.POSITIVE_INFINITY)).toBe(0)
    expect(s.angle).toBe(0.5)
  })

  it('the first update of a NaN-seeded state adopts the chord direction', () => {
    const s = state(Number.NaN)
    expect(advanceTravelHeading(s, 0, 0.02, GATE)).toBeCloseTo(0.02, 12)
    expect(s.angle).toBeCloseTo(Math.PI / 2, 12)
    expect(Number.isFinite(s.angle)).toBe(true)
  })
})
