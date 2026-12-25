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
import * as TG from './toothGate'
import { TOOTH_BURIAL_THICKNESS, toothGate, toothVisibility } from './toothGate'
import { TOOTH_GATE_GLSL } from './shaders'

// 261222-fhh (relief grain leveling): the Law 1 Medium burial-thickness table
// + the Law 2 equalization constants and the four TOOTH_GATE_GLSL helpers.
type LevelExports = {
  MEDIUM_BURIAL_THICKNESS?: Record<string, number>
  LEGACY_BURIAL_THICKNESS?: number
  burialThickFor?: (id: string) => number
  LEVEL_BASE?: number
  REPLACE_KEEP_BASE?: number
  LEVEL_RADIUS_FACTOR?: number
  LEVEL_RADIUS_MIN_PX?: number
  LEVEL_RADIUS_MAX_PX?: number
  evalBase?: (tS: number, tAvgS: number, cov: number, repW: number, lvl: number, keep: number) => number
  levelRadiusPx?: (radiusStartPx: number) => number
  visRelief?: (T: number, b: number) => number
  visColorFn?: (T: number, b: number) => number
  paintedWeight?: (t: number, b: number) => number
  // 261222-sdc (thickness pressure taper): the ONE pressure taper twin.
  RELIEF_TAPER_LOW?: number
  RELIEF_TAPER_P_LO?: number
  RELIEF_TAPER_P_HI?: number
  RELIEF_TAPER_HIGH?: number
  reliefTaper?: (p: number) => number
  // 261222-vo7 (edge-thickness ridge): the ridge + tilt twins.
  RIDGE_GAIN?: number
  RIDGE_WIDTH?: number
  TILT_ASYMMETRY?: number
  TILT_THRESHOLD_DEG?: number
  TILT_MAG_REFERENCE?: number
  tiltMagnitude?: (tx: number, ty: number) => number
  tiltAcross?: (tx: number, ty: number, axisX: number, axisY: number) => number
  // 261222-vo7 revision (UAT 2026-12-23): the ridge pressure split twins.
  RIDGE_PRESS_POW?: number
  RIDGE_BASE_SPLIT?: number
  ridgePress?: (p: number) => number
  ridgeBasePress?: (p: number, reliefEdge: number) => number
  // 261223-nih (water dilution law): the per-dab thickness erode twin.
  RELIEF_DILUTE_GAIN?: number
  RELIEF_DILUTE_MAX?: number
  reliefDilute?: (wetAmount: number) => number
  // 261225-gdd (pressure thickness gain): the gain twin + the neutral default.
  RELIEF_PRESSURE_DEFAULT?: number
  thicknessGain?: (t: number, r: number) => number
}
const levelApi = TG as unknown as LevelExports

const SPEC_BURIAL: Record<string, number> = {
  'bristle-round': 0.0173,
  'bristle-acrylic': 0.0084,
  'bristle-impasto-soft': 0.025,
  'bristle-impasto-hard': 0.025,
  'bristle-chalk': 0.0172,
  'bristle-fiber-soft': 0.004,
  'bristle-solid': 0.0069,
  'bristle-solid-paint': 0.0068,
}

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

describe('Medium burial thickness table (261222-fhh Law 1)', () => {
  it('pins MEDIUM_BURIAL_THICKNESS to exactly the 8 Medium ids with the spec values', () => {
    expect(levelApi.MEDIUM_BURIAL_THICKNESS).toBeDefined()
    expect(levelApi.MEDIUM_BURIAL_THICKNESS).toEqual(SPEC_BURIAL)
    expect(Object.keys(levelApi.MEDIUM_BURIAL_THICKNESS ?? {})).toHaveLength(8)
  })

  it('pins each frozen T_bury value within the 0.004..0.025 clamp', () => {
    const table = levelApi.MEDIUM_BURIAL_THICKNESS ?? {}
    expect(table['bristle-round']).toBe(0.0173)
    expect(table['bristle-acrylic']).toBe(0.0084)
    expect(table['bristle-impasto-soft']).toBe(0.025)
    expect(table['bristle-impasto-hard']).toBe(0.025)
    expect(table['bristle-chalk']).toBe(0.0172)
    expect(table['bristle-fiber-soft']).toBe(0.004)
    expect(table['bristle-solid']).toBe(0.0069)
    expect(table['bristle-solid-paint']).toBe(0.0068)
  })

  it('resolves table entries and falls back to the 0.008 legacy constant', () => {
    expect(levelApi.LEGACY_BURIAL_THICKNESS).toBe(0.008)
    expect(levelApi.burialThickFor?.('bristle-acrylic')).toBe(0.0084)
    expect(levelApi.burialThickFor?.('pen-1b')).toBe(0.008)
    expect(levelApi.burialThickFor?.('not-a-medium')).toBe(0.008)
  })
})

describe('equalization constants (261222-fhh Law 2)', () => {
  it('pins LEVEL_BASE 0.85 and REPLACE_KEEP_BASE 0.92', () => {
    expect(levelApi.LEVEL_BASE).toBe(0.85)
    expect(levelApi.REPLACE_KEEP_BASE).toBe(0.92)
  })

  it('pins the frozen per-stroke radius clamp constants', () => {
    expect(levelApi.LEVEL_RADIUS_FACTOR).toBe(0.45)
    expect(levelApi.LEVEL_RADIUS_MIN_PX).toBe(4)
    expect(levelApi.LEVEL_RADIUS_MAX_PX).toBe(20)
  })

  it('levelRadiusPx clamps radiusStartPx * 0.45 to the 4..20 px band (261222-fhh Law 2)', () => {
    expect(levelApi.levelRadiusPx).toBeDefined()
    // 5 * 0.45 = 2.25 -> clamped up to 4 (the floor).
    expect(levelApi.levelRadiusPx?.(5)).toBe(4)
    // 20 * 0.45 = 9 -> inside the band, unscaled.
    expect(levelApi.levelRadiusPx?.(20)).toBe(9)
    // 100 * 0.45 = 45 -> clamped down to 20 (the ceiling).
    expect(levelApi.levelRadiusPx?.(100)).toBe(20)
    // The band edges are inclusive.
    expect(levelApi.levelRadiusPx?.(8.88888888888889)).toBeCloseTo(4, 10)
    expect(levelApi.levelRadiusPx?.(44.44444444444444)).toBeCloseTo(20, 10)
  })
})

describe('TOOTH_GATE_GLSL helpers (261222-fhh)', () => {
  it('declares visRelief, visColorFn, paintedWeight and the 6-arg evalBase', () => {
    expect(TOOTH_GATE_GLSL).toContain('float visRelief(float T, float b)')
    expect(TOOTH_GATE_GLSL).toContain('float visColorFn(float T, float b)')
    expect(TOOTH_GATE_GLSL).toContain('float paintedWeight(float t, float b)')
    expect(TOOTH_GATE_GLSL).toContain(
      'float evalBase(float tS, float tAvgS, float cov, float repW, float lvl, float keep)',
    )
  })

  it('pins the helper algebra: visRelief band, visColorFn closing at 1.45*b, paintedWeight and evalBase mix', () => {
    expect(TOOTH_GATE_GLSL).toContain('max(0.95*b, 1e-5)')
    expect(TOOTH_GATE_GLSL).toContain('max(1.20 * b, 1e-5)')
    expect(TOOTH_GATE_GLSL).toContain('smoothstep(0.0, 0.50*b, t)')
    expect(TOOTH_GATE_GLSL).toContain('mix(tS, tAvgS, clamp(lvl * cov, 0.0, 1.0))')
    expect(TOOTH_GATE_GLSL).toContain('mix(tEq, tAvgS * keep, clamp(repW, 0.0, 1.0))')
  })
})

describe('evalBase TS twin (261222-fhh)', () => {
  it('is the identity at zero coverage and zero replace weight', () => {
    const tS = 0.012
    const tAvgS = 0.006
    expect(levelApi.evalBase?.(tS, tAvgS, 0, 0, 0.85, 0.92)).toBe(tS)
  })

  it('reaches tAvgS at coverage 1 / level 1 and blends by level otherwise', () => {
    const tS = 0.012
    const tAvgS = 0.006
    expect(levelApi.evalBase?.(tS, tAvgS, 1, 0, 1, 0.92)).toBe(tAvgS)
    expect(levelApi.evalBase?.(tS, tAvgS, 1, 0, 0.85, 0.92)).toBeCloseTo(tS * 0.15 + tAvgS * 0.85, 12)
  })

  it('keeps tAvgS * keep at full replace weight', () => {
    const tS = 0.012
    const tAvgS = 0.006
    expect(levelApi.evalBase?.(tS, tAvgS, 1, 1, 0.85, 0.92)).toBeCloseTo(tAvgS * 0.92, 12)
  })
})

describe('visRelief / visColorFn / paintedWeight TS twins (261222-fhh)', () => {
  // The probe-only TS twins of the TOOTH_GATE_GLSL helpers (chunk 04a):
  // same algebra — GLSL smoothstep over a clamped fraction.
  const smooth = (t: number): number => t * t * (3 - 2 * t)

  it('visRelief: full tooth at T <= 0.05*b, zero at T >= b, monotone decreasing', () => {
    const b = 0.008
    expect(levelApi.visRelief).toBeDefined()
    expect(levelApi.visRelief?.(0, b)).toBe(1)
    expect(levelApi.visRelief?.(0.05 * b, b)).toBe(1)
    expect(levelApi.visRelief?.(-0.001, b)).toBe(1)
    expect(levelApi.visRelief?.(b, b)).toBe(0)
    expect(levelApi.visRelief?.(0.02, b)).toBe(0)
    // T = 0.5*b -> fraction (0.5 - 0.05)/0.95.
    const t = 0.45 / 0.95
    expect(levelApi.visRelief?.(0.5 * b, b)).toBeCloseTo(1 - smooth(t), 12)
    let prev = 1
    for (let i = 1; i <= 20; i++) {
      const v = levelApi.visRelief?.((i / 20) * b, b) ?? 0
      expect(v).toBeLessThanOrEqual(prev)
      prev = v
    }
  })

  it('visColorFn: full tooth at T <= 0.25*b, 0.5 at T = 0.85*b, zero at T >= 1.45*b', () => {
    const b = 0.008
    expect(levelApi.visColorFn).toBeDefined()
    expect(levelApi.visColorFn?.(0, b)).toBe(1)
    expect(levelApi.visColorFn?.(0.25 * b, b)).toBe(1)
    expect(levelApi.visColorFn?.(0.85 * b, b)).toBeCloseTo(0.5, 12)
    expect(levelApi.visColorFn?.(1.45 * b, b)).toBe(0)
    expect(levelApi.visColorFn?.(0.02, b)).toBe(0)
    // The colour grain curve closes later than the relief curve at the same T.
    expect(levelApi.visColorFn?.(0.5 * b, b) ?? 0).toBeGreaterThanOrEqual(levelApi.visRelief?.(0.5 * b, b) ?? 1)
  })

  it('paintedWeight: 0 at/below t 0, 0.5 at 0.25*b, 1 at and above 0.5*b', () => {
    const b = 0.008
    expect(levelApi.paintedWeight).toBeDefined()
    expect(levelApi.paintedWeight?.(0, b)).toBe(0)
    expect(levelApi.paintedWeight?.(-0.001, b)).toBe(0)
    expect(levelApi.paintedWeight?.(0.25 * b, b)).toBeCloseTo(0.5, 12)
    expect(levelApi.paintedWeight?.(0.5 * b, b)).toBe(1)
    expect(levelApi.paintedWeight?.(0.01, b)).toBe(1)
  })
})

describe('thickness pressure taper (261222-sdc)', () => {
  it('pins the taper constants: LOW 0.28, P_LO 0.25, P_HI 0.60, HIGH = 1 - LOW (0.72)', () => {
    expect(levelApi.RELIEF_TAPER_LOW).toBe(0.28)
    expect(levelApi.RELIEF_TAPER_P_LO).toBe(0.25)
    expect(levelApi.RELIEF_TAPER_P_HI).toBe(0.60)
    expect(levelApi.RELIEF_TAPER_HIGH).toBe(1 - 0.28)
    expect(levelApi.RELIEF_TAPER_HIGH).toBe(0.72)
  })

  it('reliefTaper: zero at and below the 0.25 floor (light pen lays no thickness)', () => {
    expect(levelApi.reliefTaper).toBeDefined()
    for (const p of [0, 0.05, 0.1, 0.2, 0.25]) {
      expect(levelApi.reliefTaper?.(p)).toBe(0)
    }
  })

  it('reliefTaper: pins the verified sweep anchors (0.4 / 0.6 / 0.8 / 0.9 / 1)', () => {
    expect(levelApi.reliefTaper?.(0.4)).toBe(0.1102040816326531)
    expect(levelApi.reliefTaper?.(0.6)).toBe(0.28)
    expect(levelApi.reliefTaper?.(0.8)).toBe(0.6400000000000001)
    expect(levelApi.reliefTaper?.(0.9)).toBe(0.8875000000000002)
    expect(levelApi.reliefTaper?.(1)).toBe(1)
  })

  it('reliefTaper: clamps out-of-range input (1.2 -> 1, -0.5 -> 0)', () => {
    expect(levelApi.reliefTaper?.(1.2)).toBe(1)
    expect(levelApi.reliefTaper?.(-0.5)).toBe(0)
  })

  it('reliefTaper: is monotone non-decreasing over a 0..1 grid', () => {
    let prev = levelApi.reliefTaper?.(0) ?? 0
    for (let i = 1; i <= 40; i += 1) {
      const cur = levelApi.reliefTaper?.(i / 40) ?? 0
      expect(cur).toBeGreaterThanOrEqual(prev)
      prev = cur
    }
    expect(prev).toBe(1)
  })

  it('reliefTaper(0.5) is the first smoothstep term only (second term is 0 below 0.60)', () => {
    const t = (0.5 - 0.25) / (0.60 - 0.25)
    const smooth = t * t * (3 - 2 * t)
    expect(levelApi.reliefTaper?.(0.5)).toBe(0.28 * smooth)
    expect(levelApi.reliefTaper?.(0.5)).toBe(0.22448979591836735)
  })
})

describe('medium edge-thickness ridge tilt twins (261222-vo7)', () => {
  it('pins the ridge constants: GAIN 128.0 (revision 2 calibration), WIDTH 0.18, ASYMMETRY 0.8, THRESHOLD 12, MAG_REFERENCE 60', () => {
    expect(levelApi.RIDGE_GAIN).toBe(128.0)
    expect(levelApi.RIDGE_WIDTH).toBe(0.18)
    expect(levelApi.TILT_ASYMMETRY).toBe(0.8)
    expect(levelApi.TILT_THRESHOLD_DEG).toBe(12)
    expect(levelApi.TILT_MAG_REFERENCE).toBe(60)
  })

  it('tiltMagnitude: 0 at/below the 12 threshold, hypot/60 above, clamped to 1', () => {
    expect(levelApi.tiltMagnitude).toBeDefined()
    expect(levelApi.tiltMagnitude?.(0, 0)).toBe(0)
    expect(levelApi.tiltMagnitude?.(12, 0)).toBe(0)
    expect(levelApi.tiltMagnitude?.(0, -12)).toBe(0)
    expect(levelApi.tiltMagnitude?.(20, 0)).toBeCloseTo(1 / 3, 12)
    expect(levelApi.tiltMagnitude?.(0, 40)).toBeCloseTo(2 / 3, 12)
    expect(levelApi.tiltMagnitude?.(0, -40)).toBeCloseTo(2 / 3, 12)
    expect(levelApi.tiltMagnitude?.(0, 60)).toBe(1)
    expect(levelApi.tiltMagnitude?.(120, 0)).toBe(1)
  })

  it('tiltAcross: signed magnitude along the dab across axis (tilt direction (tx, -ty)/hypot)', () => {
    expect(levelApi.tiltAcross).toBeDefined()
    expect(levelApi.tiltAcross?.(0, 40, 0, 1)).toBeCloseTo(-2 / 3, 12)
    expect(levelApi.tiltAcross?.(0, 40, 0, -1)).toBeCloseTo(2 / 3, 12)
    expect(levelApi.tiltAcross?.(0, -40, 0, 1)).toBeCloseTo(2 / 3, 12)
    expect(levelApi.tiltAcross?.(40, 0, 0, 1)).toBe(0)
    expect(levelApi.tiltAcross?.(0, 12, 0, 1)).toBe(0)
    expect(levelApi.tiltAcross?.(12, 0, 0, 1)).toBe(0)
    expect(levelApi.tiltAcross?.(60, 0, 1, 0)).toBe(1)
    expect(levelApi.tiltAcross?.(-60, 0, 1, 0)).toBe(-1)
    expect(levelApi.tiltAcross?.(0, 20, 0, 1)).toBeCloseTo(-1 / 3, 12)
  })
})

describe('ridge pressure split twins (261222-vo7 revision, UAT 2026-12-23)', () => {
  it('pins RIDGE_PRESS_POW 2 and RIDGE_BASE_SPLIT 0.25', () => {
    expect(levelApi.RIDGE_PRESS_POW).toBe(2)
    expect(levelApi.RIDGE_BASE_SPLIT).toBe(0.25)
  })

  it('ridgePress: clamp01(p) ** RIDGE_PRESS_POW', () => {
    expect(levelApi.ridgePress).toBeDefined()
    expect(levelApi.ridgePress?.(0)).toBe(0)
    expect(levelApi.ridgePress?.(0.5)).toBe(0.25)
    expect(levelApi.ridgePress?.(1)).toBe(1)
    expect(levelApi.ridgePress?.(2)).toBe(1)
    expect(levelApi.ridgePress?.(-1)).toBe(0)
    expect(levelApi.ridgePress?.(Number.NaN)).toBe(0)
  })

  it('ridgeBasePress: reliefTaper identity at reliefEdge 0 and at/below P_HI', () => {
    expect(levelApi.ridgeBasePress).toBeDefined()
    for (let i = 0; i <= 20; i += 1) {
      const p = i / 20
      expect(levelApi.ridgeBasePress?.(p, 0)).toBe(levelApi.reliefTaper?.(p))
      if (p <= 0.6) expect(levelApi.ridgeBasePress?.(p, 1)).toBe(levelApi.reliefTaper?.(p))
    }
    expect(levelApi.ridgeBasePress?.(1, 1)).toBe(0.75)
    expect(levelApi.ridgeBasePress?.(1, 0.5)).toBe(0.875)
    expect(levelApi.ridgeBasePress?.(1, 0)).toBe(1)
  })
})

describe('water dilution law twins (261223-nih)', () => {
  it('pins RELIEF_DILUTE_GAIN 0.25 and RELIEF_DILUTE_MAX 0.5', () => {
    expect(levelApi.RELIEF_DILUTE_GAIN).toBe(0.25)
    expect(levelApi.RELIEF_DILUTE_MAX).toBe(0.5)
  })

  it('reliefDilute: clamp(GAIN * wetAmount, 0, MAX), non-finite -> 0', () => {
    expect(levelApi.reliefDilute).toBeDefined()
    expect(levelApi.reliefDilute?.(0)).toBe(0)
    expect(levelApi.reliefDilute?.(0.2)).toBeCloseTo(0.05, 12)
    expect(levelApi.reliefDilute?.(1)).toBe(0.25)
    expect(levelApi.reliefDilute?.(2)).toBe(0.5)
    expect(levelApi.reliefDilute?.(10)).toBe(0.5)
    expect(levelApi.reliefDilute?.(-1)).toBe(0)
    expect(levelApi.reliefDilute?.(Number.NaN)).toBe(0)
    expect(levelApi.reliefDilute?.(Number.POSITIVE_INFINITY)).toBe(0)
  })
})

describe('pressure thickness gain (261225-gdd)', () => {
  const gain = (t: number, r: number): number => levelApi.thicknessGain!(t, r)

  it('pins RELIEF_PRESSURE_DEFAULT at 0.5 (canonical 50)', () => {
    expect(levelApi.RELIEF_PRESSURE_DEFAULT).toBe(0.5)
  })

  it('anchors: 0 -> 0, 0.25 -> 0.5*r, 0.5 -> r bit-exact, 0.75 -> 0.5 + 0.5*r, 1 -> 1', () => {
    expect(levelApi.thicknessGain).toBeDefined()
    for (const r of [0, 0.28, 0.6, 0.75, 1]) {
      expect(gain(0, r)).toBe(0)
      expect(gain(0.25, r)).toBe(0.5 * r)
      expect(gain(0.5, r)).toBe(r)
      expect(gain(0.75, r)).toBe(r + 0.5 * (1 - r))
      expect(gain(0.75, r)).toBeCloseTo(0.5 + 0.5 * r, 12)
      expect(gain(1, r)).toBe(1)
    }
  })

  it('default 0.5 is the algebraic identity over a dense grid; 1 is exactly 1', () => {
    let badMid = 0
    let badOne = 0
    for (let i = 0; i <= 200000; i += 1) {
      const r = i / 200000
      if (gain(0.5, r) !== r) badMid += 1
      if (gain(1, r) !== 1) badOne += 1
    }
    expect(badMid).toBe(0)
    expect(badOne).toBe(0)
  })

  it('clamps t outside 0..1 and fails back to r on non-finite t', () => {
    const r = 0.6
    expect(gain(1.5, r)).toBe(1)
    expect(gain(-0.5, r)).toBe(0)
    expect(gain(Number.NaN, r)).toBe(r)
    expect(gain(Number.POSITIVE_INFINITY, r)).toBe(r)
    expect(gain(Number.NEGATIVE_INFINITY, r)).toBe(r)
  })

  it('is monotone non-decreasing in t for fixed r', () => {
    for (const r of [0, 0.28, 0.6, 1]) {
      let prev = gain(0, r)
      for (let i = 1; i <= 100; i += 1) {
        const cur = gain(i / 100, r)
        expect(cur).toBeGreaterThanOrEqual(prev)
        prev = cur
      }
    }
  })

  it('solid response row (r = 1): 0 -> 0, 0.25 -> 0.5, 0.5 -> 1, 0.75 -> 1, 1 -> 1', () => {
    expect(gain(0, 1)).toBe(0)
    expect(gain(0.25, 1)).toBe(0.5)
    expect(gain(0.5, 1)).toBe(1)
    expect(gain(0.75, 1)).toBe(1)
    expect(gain(1, 1)).toBe(1)
  })

  it('composes with reliefTaper / ridgeBasePress at the anchors (bit-exact identity at 0.5)', () => {
    for (let i = 0; i <= 100; i += 1) {
      const p = i / 100
      const ridge = levelApi.ridgeBasePress!(p, 0.3)
      const taper = levelApi.reliefTaper!(p)
      expect(gain(0.5, ridge)).toBe(ridge)
      expect(gain(0, taper)).toBe(0)
      expect(gain(1, taper)).toBe(1)
    }
  })

  it('mirrors the gather burial ramp: smoothstep(0.25, 0.60, p) through the same gain', () => {
    const smoothstep = (e0: number, e1: number, x: number): number => {
      const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
      return t * t * (3 - 2 * t)
    }
    for (let i = 0; i <= 100; i += 1) {
      const p = i / 100
      const burial = smoothstep(0.25, 0.6, p)
      expect(gain(0.5, burial)).toBe(burial)
      expect(gain(0, burial)).toBe(0)
      expect(gain(1, burial)).toBe(1)
    }
  })
})
