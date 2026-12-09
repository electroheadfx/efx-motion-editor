// ============================================================
//  engineTipHeading — the tip frame through the REAL trace loop
//  (quick 261209-q4m).
//
//  The defect (artist, 2026-12-09): a slow draw spins the Solid
//  Bristle tip. `trace()` feeds every stamp the analytic tangent of
//  its own micro-quad; under a jittery hand those quads are
//  tremor-dominated, so the tangent fans and the curvature spikes
//  with no floor. This suite drives the shipped engine (a
//  prototype-created `WatercolorEngine`, no WebGL2 — the
//  `engineTraceSpacing.test.ts` idiom) through `trace()` with a
//  recorder in place of `stampScripted`, and pins the THREE
//  surfaces:
//
//    - the TRACE VERDICT: under a slow jittery drive the FOLLOW
//      footprint (the brush angle) stays steady while the tip
//      frame is the thing that fans. This is the STOP gate: a fan
//      in the footprint re-routes the fix to debug, never widens
//      it. Constant at HEAD and after.
//    - STABILITY: with the heading law in place the applied tip
//      angle holds (max adjacent step ≤ 0.35 rad) and the applied
//      curvature never exceeds 2/r. At HEAD both fail — the RED.
//    - FAST IDENTITY: trusted segments (travelled ≥ the window)
//      keep the per-stamp analytic frame bit-for-bit, so a fast or
//      accelerated stroke is unchanged.
//
//  The constants are the shipped law, written LITERALLY (the pure
//  module is pinned separately in `tipHeading.test.ts`): a change
//  to the module must satisfy this suite too.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SOLID_TUNING, type SolidTuning } from './bristles'
import { BRUSH_PRESETS, buildBrush, type Brush, type BrushPreset } from './brushes'
import { WatercolorEngine } from './Engine'
import { toEngineParams } from './params'

const ENGINE_SOURCE = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'Engine.ts'),
  'utf8',
)

/** True once the trace feeds the one shared heading law (the fix landed). */
const HEADING_LAW_PRESENT = ENGINE_SOURCE.includes('advanceTravelHeading')

/** Load a preset by id — a missing preset is a table regression, not a skip. */
function preset(id: string): BrushPreset {
  const found = BRUSH_PRESETS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`brush preset '${id}' is missing`)
  return found
}

const SOLID: Brush = buildBrush(preset('bristle-solid'))

// --- the shipped constants, written LITERALLY --------------------------------
//
// bristle-solid at its landing bag (Size 120, pressure 0, speed 0): the
// footprint radius composes the preset's size[1] (0.05 doc), the engine's
// size scale (`toEngineParams({ size: 120 }).size`) and the 0.8 screen factor;
// Pressure size adds exactly 0 for a pressure-less pointer. The heading law
// then gates at max(2 px / docHeight, 0.1 · radius) and clamps curvature at
// 2 / radius. Composed here from the public mapping — never read back off the
// engine — so moving an engine formula cannot satisfy a test by moving both
// sides.

const DH = 1080
const ASPECT = 1
const SMOOTHING = 0.65 // the engine's pen smoothing (processInput)

const MIN_PX = 2
const MIN_FRAC = 0.1
const MAX_RADII = 2

const SIZE_SCALE = toEngineParams({ size: 120 }).size ?? 0
const RADIUS = 0.05 * Math.pow(3, (SIZE_SCALE - 0.5) * 2) * 0.8
const GATE = Math.max(MIN_PX / DH, MIN_FRAC * RADIUS)
const LIMIT = MAX_RADII / RADIUS

const MAX_RECORDS = 10000

// --- prototype-created engine, fields seeded by hand ------------------------

interface HeadingState {
  angle: number
  accX: number
  accY: number
}

interface StrokeLike {
  tool: 'brush' | 'water' | 'pen' | 'lift'
  started: boolean
  x: number
  y: number
  cx: number
  cy: number
  pr: number
  speed: number
  sizePr: number
  carry: number
  travelled: number
  dx: number
  dy: number
  widthFrom: number
  widthTo: number
  tipHeading: HeadingState
  tipStableCurvature: number
}

interface Recorded {
  appliedAngle: number
  appliedCurvature: number
  footprintAngle: number
  fraction: number
  x: number
  y: number
}

interface Quad {
  x0: number
  y0: number
  qx: number
  qy: number
  ex: number
  ey: number
}

interface EngineInternals {
  dw: number
  dh: number
  params: { size: number }
  brush: Brush
  // `scripting` is a prototype GETTER over `this.stroke`; leaving the stroke
  // unset makes a hand-seeded engine a pointer-shaped (non-scripted) one.
  solidTuning: SolidTuning
  lastDir: [number, number]
  lastAngle: number
  tipStrokeAngle: number
  tipCurvature: number
  tipFrameExact: boolean
  records: Recorded[]
  radius: (tool: StrokeLike['tool'], pr: number, speed: number, widthFactor?: number) => number
  eachDab: (
    s: StrokeLike,
    x: number,
    y: number,
    r: number,
    fn: (x: number, y: number, r: number, angle: number) => void,
  ) => void
  trace: (
    s: StrokeLike,
    qx: number,
    qy: number,
    ex: number,
    ey: number,
    pr: number,
    vx: number,
    vy: number,
  ) => void
  stampScripted: (
    s: StrokeLike,
    x: number,
    y: number,
    pr: number,
    vx: number,
    vy: number,
    moving: number,
    dt: number,
    widthFactor: number,
    colorFraction: number,
    amountScale?: number,
  ) => void
}

/**
 * A prototype-created engine: no WebGL2 surface, every field the laws read.
 * `stampScripted` is replaced by a recorder that reproduces `stamp()`'s brush
 * step exactly — `r = radius(tool, pr, speed, widthFactor)` then `eachDab` —
 * and captures the applied tip frame (`tipStrokeAngle`/`tipCurvature`) at
 * every dab.
 */
function makeEngine(): EngineInternals {
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineInternals
  engine.dw = DH
  engine.dh = DH
  engine.params = { size: SIZE_SCALE }
  engine.brush = SOLID
  engine.solidTuning = { ...DEFAULT_SOLID_TUNING }
  engine.lastDir = [1, 0]
  engine.lastAngle = 0
  engine.tipStrokeAngle = 0
  engine.tipCurvature = 0
  engine.tipFrameExact = false
  engine.records = []
  engine.stampScripted = (s, x, y, pr, _vx, _vy, _moving, _dt, widthFactor, colorFraction) => {
    if (engine.records.length >= MAX_RECORDS) {
      throw new Error(
        `runaway dab loop: more than ${MAX_RECORDS} records — trace() did not terminate`,
      )
    }
    const r = engine.radius(s.tool, pr, s.speed, widthFactor)
    engine.eachDab(s, x, y, r, (dx, dy, _dr, angle) => {
      engine.records.push({
        appliedAngle: engine.tipStrokeAngle,
        appliedCurvature: engine.tipCurvature,
        footprintAngle: angle,
        fraction: colorFraction,
        x: dx,
        y: dy,
      })
    })
  }
  return engine
}

function makeStroke(startX = 0.5, startY = 0.5, dx = 1, dy = 0): StrokeLike {
  return {
    tool: 'brush',
    started: true,
    x: startX,
    y: startY,
    cx: startX,
    cy: startY,
    pr: 0,
    speed: 0,
    sizePr: 0,
    carry: 0,
    travelled: 0,
    dx,
    dy,
    widthFrom: 1,
    widthTo: 1,
    tipHeading: { angle: Number.NaN, accX: 0, accY: 0 },
    tipStableCurvature: 0,
  }
}

/**
 * Feed ONE pointer sample the way `processInput` does for a pen: smooth the
 * sample, trace the quadratic through the previous smoothed point, and store
 * the new smoothed point. Returns the traced quad so a test can recompute
 * the analytic frame at each stamp's fraction.
 */
function feed(engine: EngineInternals, s: StrokeLike, x: number, y: number): Quad {
  const nx = s.cx + (x - s.cx) * SMOOTHING
  const ny = s.cy + (y - s.cy) * SMOOTHING
  const quad: Quad = {
    x0: s.x,
    y0: s.y,
    qx: s.cx,
    qy: s.cy,
    ex: (s.cx + nx) / 2,
    ey: (s.cy + ny) / 2,
  }
  engine.trace(s, quad.qx, quad.qy, quad.ex, quad.ey, s.pr, 0, 0)
  s.cx = nx
  s.cy = ny
  return quad
}

/** The HEAD analytic frame at fraction u — recomputed, never read back. */
function analyticAt(quad: Quad, u: number): { angle: number; curvature: number } {
  const ox = quad.qx - quad.x0
  const oy = quad.qy - quad.y0
  const ix = quad.ex - quad.qx
  const iy = quad.ey - quad.qy
  const dxu = 2 * (1 - u) * ox + 2 * u * ix
  const dyu = 2 * (1 - u) * oy + 2 * u * iy
  const X = dxu * ASPECT
  const Y = dyu
  const d2x = 2 * (ix - ox) * ASPECT
  const d2y = 2 * (iy - oy)
  const denom = Math.pow(X * X + Y * Y, 1.5)
  return {
    angle: Math.atan2(Y, X),
    curvature: denom > 1e-12 ? (X * d2y - Y * d2x) / denom : 0,
  }
}

/** Max wrapped step between consecutive values. */
function maxAdjacentDelta(values: number[]): number {
  let max = 0
  for (let i = 1; i < values.length; i += 1) {
    let d = values[i]! - values[i - 1]!
    d = Math.atan2(Math.sin(d), Math.cos(d))
    max = Math.max(max, Math.abs(d))
  }
  return max
}

const JITTER_FORWARD = 0.0015 // doc per sample — a slow draw
const JITTER_AMP = 0.0012 // doc — the tremor (±1.3 px at 1080)

/** The artist's slow jittery draw: forward drift + alternating perpendicular tremor. */
function driveTremor(engine: EngineInternals, s: StrokeLike, samples: number): Quad[] {
  const quads: Quad[] = []
  for (let n = 0; n < samples; n += 1) {
    const x = 0.5 + (n + 1) * JITTER_FORWARD
    const y = 0.5 + (n % 2 === 0 ? JITTER_AMP : -JITTER_AMP)
    quads.push(feed(engine, s, x, y))
  }
  return quads
}

describe('trace() tip heading — the TRACE VERDICT (STOP gate)', () => {
  it('fans in the TIP frame, never in the FOLLOW footprint', () => {
    const engine = makeEngine()
    const stroke = makeStroke()
    driveTremor(engine, stroke, 160)
    expect(engine.records.length).toBeGreaterThan(20)

    const tipMax = maxAdjacentDelta(engine.records.map((r) => r.appliedAngle))
    const footprintMax = maxAdjacentDelta(engine.records.map((r) => r.footprintAngle))

    // The follow footprint (brushAngle) is the stabilised stroke direction:
    // it must stay steady under the tremor — on BOTH sides of the fix. A fan
    // here re-routes the defect to the footprint path; never widen this one.
    expect(footprintMax).toBeLessThan(0.25)
    if (HEADING_LAW_PRESENT) {
      // The heading law holds the frame: no fan in the tip lanes either.
      expect(tipMax).toBeLessThanOrEqual(0.35)
    } else {
      // The defect proof at HEAD: the analytic per-dab tangent fans (measured
      // 0.65 rad adjacent step on this drive — ~37° per dab from tremor alone).
      expect(tipMax).toBeGreaterThan(0.45)
    }
  })
})

describe('trace() tip heading — STABILITY (RED at HEAD)', () => {
  it('holds the applied angle and clamps the applied curvature on a slow jittery draw', () => {
    const engine = makeEngine()
    const stroke = makeStroke()
    driveTremor(engine, stroke, 160)
    expect(engine.records.length).toBeGreaterThan(20)

    const tipMax = maxAdjacentDelta(engine.records.map((r) => r.appliedAngle))
    // The frame holds: a full window step at most, never a per-dab fan.
    expect(tipMax).toBeLessThanOrEqual(0.35)
    // The curvature is clamped: no analytic spike can reach the uniforms.
    for (const record of engine.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThanOrEqual(LIMIT + 1e-9)
    }
  })
})

describe('trace() tip heading — FAST IDENTITY (trusted segments keep the analytic frame)', () => {
  it('a fast straight draw applies the exact per-stamp analytic tangent and curvature', () => {
    const engine = makeEngine()
    const stroke = makeStroke()
    const step = 0.03
    // The engine's 0.65 smoothing only touches a stroke's FIRST step; a
    // steady pointer step passes through at full length, so each traced
    // segment's aspect-corrected approx equals the raw step — above the gate.
    expect(step).toBeGreaterThan(GATE)

    let total = 0
    let microSegments = 0
    for (let n = 0; n < 24; n += 1) {
      const before = engine.records.length
      const quad = feed(engine, stroke, 0.5 + (n + 1) * step, 0.5)
      const approx = Math.hypot((quad.qx - quad.x0) * ASPECT, quad.qy - quad.y0) +
        Math.hypot((quad.ex - quad.qx) * ASPECT, quad.ey - quad.qy)
      if (approx < GATE) {
        // Only a stroke's FIRST segment is micro (its leading half-chord is
        // zero: the stroke starts exactly at the first smoothed point).
        microSegments += 1
        expect(n).toBe(0)
        continue
      }
      expect(engine.records.length).toBeGreaterThan(before)
      for (const record of engine.records.slice(before)) {
        const expected = analyticAt(quad, record.fraction)
        expect(record.appliedAngle).toBeCloseTo(expected.angle, 12)
        expect(record.appliedCurvature).toBeCloseTo(expected.curvature, 9)
      }
      total += engine.records.length - before
    }
    expect(microSegments).toBe(1)
    expect(total).toBeGreaterThan(20)
  })

  it('a fast accelerated curve applies the exact per-stamp analytic frame', () => {
    const engine = makeEngine()
    const stroke = makeStroke()
    const radius = 0.4
    const dTheta = 0.03 / radius

    let total = 0
    let microSegments = 0
    for (let n = 0; n < 24; n += 1) {
      const theta = (n + 1) * dTheta
      const x = 0.5 + radius * Math.sin(theta)
      const y = 0.5 + radius * (1 - Math.cos(theta))
      const before = engine.records.length
      const quad = feed(engine, stroke, x, y)
      const approx = Math.hypot((quad.qx - quad.x0) * ASPECT, quad.qy - quad.y0) +
        Math.hypot((quad.ex - quad.qx) * ASPECT, quad.ey - quad.qy)
      if (approx < GATE) {
        // Only the stroke's FIRST segment (zero leading half-chord) is micro.
        microSegments += 1
        expect(n).toBe(0)
        continue
      }
      for (const record of engine.records.slice(before)) {
        const expected = analyticAt(quad, record.fraction)
        expect(record.appliedAngle).toBeCloseTo(expected.angle, 12)
        expect(record.appliedCurvature).toBeCloseTo(expected.curvature, 9)
        // The scene's analytic curvature really is inside the clamp.
        expect(Math.abs(expected.curvature)).toBeLessThan(LIMIT)
      }
      total += engine.records.length - before
    }
    expect(microSegments).toBe(1)
    expect(total).toBeGreaterThan(20)
  })
})

describe('trace() tip heading — SLOW FOLLOW', () => {
  it('a slow true path follows: monotone window steps, landing on the true tangent', () => {
    const engine = makeEngine()
    const stroke = makeStroke()
    const radius = 0.2
    const dTheta = 0.0075
    const samples = 160

    for (let n = 0; n < samples; n += 1) {
      const theta = (n + 1) * dTheta
      const x = 0.5 + radius * Math.sin(theta)
      const y = 0.5 + radius * (1 - Math.cos(theta))
      feed(engine, stroke, x, y)
    }
    expect(engine.records.length).toBeGreaterThan(20)

    const angles = engine.records.map((r) => r.appliedAngle)
    for (let i = 1; i < angles.length; i += 1) {
      const d = Math.atan2(Math.sin(angles[i]! - angles[i - 1]!), Math.cos(angles[i]! - angles[i - 1]!))
      // A genuine slow path may only step forward... and never by a fan.
      expect(d).toBeGreaterThanOrEqual(-1e-9)
      expect(d).toBeLessThanOrEqual(0.15)
    }
    const trueTangent = (samples * dTheta) % (Math.PI * 2)
    let miss = angles[angles.length - 1]! - trueTangent
    miss = Math.atan2(Math.sin(miss), Math.cos(miss))
    // The frame HOLDS between window crossings by design, so the last step can
    // trail the continuously turning tangent by up to one window's turn
    // (~minTravel / radius ≈ 0.068 rad) plus the crossing lag — one window
    // (≤0.15) is the law's honest bound, and it still proves following: the
    // HEAD fan moved 0.65 rad per dab, a frozen frame would never converge.
    expect(Math.abs(miss)).toBeLessThan(0.15)
  })
})

describe('trace() tip heading — CURVATURE FLOOR and the window step', () => {
  it('micro segments clamp the crossing curvature but still take the turn', () => {
    const engine = makeEngine()
    const stroke = makeStroke()
    const step = 0.0015
    // 24 tiny forward samples, then 24 tiny up samples: every segment is
    // micro (approx ~0.0015 < the ~0.0136 doc window).
    for (let n = 0; n < 24; n += 1) feed(engine, stroke, 0.5 + (n + 1) * step, 0.5)
    for (let n = 0; n < 24; n += 1) feed(engine, stroke, 0.5 + 24 * step, 0.5 - (n + 1) * step)
    expect(engine.records.length).toBeGreaterThanOrEqual(6)

    for (const record of engine.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThanOrEqual(LIMIT + 1e-9)
    }
    // The turn must still land: the window step to the new direction is a
    // full move (not a slow creep, not silence).
    const tipMax = maxAdjacentDelta(engine.records.map((r) => r.appliedAngle))
    expect(tipMax).toBeGreaterThan(0.5)
  })

  it('trusted corner segments clamp the analytic curvature', () => {
    const engine = makeEngine()
    const stroke = makeStroke()
    const step = 0.05
    for (let n = 0; n < 4; n += 1) feed(engine, stroke, 0.5 + (n + 1) * step, 0.5)
    for (let n = 0; n < 4; n += 1) feed(engine, stroke, 0.5 + 4 * step, 0.5 - (n + 1) * step)
    expect(engine.records.length).toBeGreaterThan(4)

    for (const record of engine.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThanOrEqual(LIMIT + 1e-9)
    }
  })
})

describe('trace() tip heading — DETERMINISM', () => {
  it('two identical drives produce identical frames', () => {
    const run = () => {
      const engine = makeEngine()
      const stroke = makeStroke()
      driveTremor(engine, stroke, 80)
      return engine.records
    }
    expect(run()).toEqual(run())
  })

  it('a fresh stroke on the same engine adopts its seeded direction', () => {
    const engine = makeEngine()
    const first = makeStroke()
    driveTremor(engine, first, 40)
    engine.records = []

    // A new stroke: NaN heading state, seeded vertical direction (0, 1).
    const second = makeStroke(0.5, 0.5, 0, 1)
    for (let n = 0; n < 80; n += 1) {
      feed(engine, second, 0.5, 0.5 + (n + 1) * 0.0015)
    }
    expect(engine.records.length).toBeGreaterThan(10)
    for (const record of engine.records) {
      let miss = record.appliedAngle - Math.PI / 2
      miss = Math.atan2(Math.sin(miss), Math.cos(miss))
      expect(Math.abs(miss)).toBeLessThan(0.2)
    }
  })
})
