// ============================================================
//  lookaheadStampBuffer — the live pointer's look-ahead stamp
//  buffer (debug session tip-fan-apex-returns, artist decision
//  2026-12-11: "look-ahead stamp buffer").
//
//  The defect: the surface gather's tip span foreshorten keys off
//  the dab's own instantaneous curvature, but at a sharp hand
//  reversal the corner turn is carried by the 1-2 dabs at the
//  clamp while the fan is composited by ZERO-curvature dabs stamped
//  within one footprint BEFORE the corner. The decided fix: hold
//  each micro trace's dabs for up to one footprint of travel, so
//  the dabs held across the corner-crossing adopt the corner frame
//  — the approaching dabs see the turn coming.
//
//  v6 scope (the 2026-12-11 live-UAT recurrence): the failing
//  strokes were an IMPORTED tip on bristle-solid — the surface
//  gather's non-study arm. The span law now covers BOTH arms of
//  the surface gather, so the buffer holds for every surface-
//  response tip with a bound chip, the Wootha family included;
//  the hover-quiet Pen 1B and a bare surface response (no chip)
//  never hold.
//
//  This suite drives the shipped engine through `trace()` with a
//  recorder in place of `stampScripted` (the
//  `engineTipHeading.test.ts` idiom) and pins the LAW:
//
//    - QUIET IDENTITY: a held dab stamps with ITS OWN queue-time
//      FRAME — angle AND curvature, the one heading law evaluated
//      at its queue point. A straight path renders exactly HEAD,
//      only later; a gentle turn never snaps the approaching chip's
//      rotation; and a sub-clamp bend replays the law's own reads
//      (the analytic span already foreshortens moderate bends —
//      the v6.1 probe disproved the flush-time curvature read,
//      which spread an apex's turn onto trailing-angle dabs).
//    - CORNER ENGAGEMENT: the moment that SATURATES the one
//      law's curvature clamp is the corner the held footprint
//      belongs to: every dab held at that moment adopts the
//      corner's SATURATED CLAMP (|kappa| * radius === MAX_RADII),
//      and the turn is MITERED across the queue by queue position
//      — the oldest pending dab keeps its own queue-time angle
//      (w = 0), the newest takes the crossing angle (w = 1), and
//      the dabs in between take the shortest-arc interpolation.
//      One crossing frame flattened onto every held dab turned the
//      union of identical-orientation chips into a rectangular
//      block at very large brushes (artist UAT v6.2); the miter
//      keeps the same sealed set and the same saturated span, so
//      the fan protection is unchanged (probe: 0 beyond-band ink
//      at sizes 40-250) while the elbow reads as a swept turn.
//      That moment is a clamp-saturating crossing of the heading
//      law in EITHER regime: a micro crossing whose |turned| >=
//      clampBound * chord, or a trusted trace whose net chord
//      turns past the same bound (the fast analogue of the window
//      chord) — one gate, one formula. A turn below the clamp
//      bound never adopts (quiet identity).
//    - ROLL-OFF BOUND: a dab is never held longer than its own
//      footprint radius of travel; the bound is enforced at every
//      trace start, so a quiet path is delayed by at most one
//      footprint plus one trace.
//    - FLUSH: `flushHeldDabs()` stamps the rolled-off prefix in
//      order; `'all'` stamps whatever remains (rest, stroke end,
//      the end-cap trace, every non-holding trace); `'corner'`
//      COMMITS the whole queue to the crossing — it rewrites
//      every pending dab's frame (the mitered angle, the saturated
//      clamp), seals it, and stamps nothing: the committed dabs
//      then drain at the ordinary rolled cadence (2026-12-11
//      resume session: the old one-tick corner burst emptied the
//      pipeline, freezing the stroke for one footprint of travel
//      after every saturated corner — the artist's curve
//      "slowdown" — and piled the whole swept arc into one wet
//      tick, the artist's large-tip accumulation). A dab sealed by
//      one crossing is never rewritten by a later one: it stamps
//      exactly what the first crossing sealed it to, just at its
//      own age.
//    - TRUSTED IDENTITY: a trusted (fast) trace holds its pending
//      footprint too — the approaching dabs the corner fan is
//      composited from often carry analytic straight-leg frames,
//      and only a queued dab can adopt the turn. Each held dab
//      replays its own queue-time analytic frame, so the flush is
//      byte-identical to the scripted feed (quiet identity in the
//      trusted regime); only the stamp time is delayed, bounded by
//      the roll-off.
//    - SCRIPT IDENTITY: a scripted (recorded) stroke never holds —
//      every dab stamps in its own trace, so a replay/export is
//      byte-identical to HEAD.
//    - TIP SCOPE: every surface gather tip holds — the study crops
//      AND every other chip bound to a surface response (they take
//      the same span law; the recurrence's failing strokes were an
//      imported tip on the non-study arm). A bare surface response
//      (no bound chip) and the non-surface Pen 1B never hold;
//      scripted feeds never hold.
//    - SNAPSHOT FIDELITY: a held dab stamps with its queue-time
//      stroke inputs (speed here), never the values that arrived
//      with the next sample.
//    - CORNER TIP FADE (v6.4, the artist's direction after the
//      v6.3 UAT): a dab the corner seal adopted stamps with
//      tipCornerFade = 1, which selects the corner gather variant
//      whose non-study arm dissolves the chip's HARD along-ends
//      with the feather law's document cloud — the residual wedge
//      at an abrupt corner becomes a natural dry-brush taper. Every
//      other dab stamps with 0 on the shipped surface gather bytes;
//      a scripted stroke never holds, never seals and never carries
//      the dose, so replay/bake/export are byte-identical.
//
//  The constants are the shipped law, written literally (the pure
//  module is pinned in `tipHeading.test.ts`; the shader arm in
//  `studyTipForeshorten.test.ts`).
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SOLID_TUNING, SOLID_TIP_TEXTURE_ID, type SolidTuning } from './bristles'
import { BRUSH_PRESETS, buildBrush, type Brush, type BrushPreset } from './brushes'
import { WatercolorEngine } from './Engine'
import { toEngineParams } from './params'

const ENGINE_SOURCE = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'Engine.ts'),
  'utf8',
)
const BRISTLES_SOURCE = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'bristles.ts'),
  'utf8',
)

/** True once the trace holds its dabs for the look-ahead window. */
const BUFFER_PRESENT = ENGINE_SOURCE.includes('flushHeldDabs')

/** Load a preset by id — a missing preset is a table regression, not a skip. */
function preset(id: string): BrushPreset {
  const found = BRUSH_PRESETS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`brush preset '${id}' is missing`)
  return found
}

// The live bridge (buildBrushForStroke) binds the mask id on the brush; the
// bare preset keeps it in its UI defaults bag. Bind it here the way live does.
const SOLID: Brush = {
  ...buildBrush(preset('bristle-solid')),
  textureId: SOLID_TIP_TEXTURE_ID,
}
// The Wootha family's chip is NOT a study crop — it takes the surface
// gather's non-study arm, which now carries the SAME span law, so the buffer
// holds for it too (v6 scope: one buffer, every surface tip).
const WOOTHA: Brush = { ...SOLID, textureId: 'wc/default-wootha-charcoal-017' }

// The artist's failing tip (tip-fan-apex-returns, the 16:11 live UAT): an
// imported machine-library chip on bristle-solid — the non-study arm the v5
// buffer skipped.
const CUSTOM: Brush = { ...SOLID, textureId: 'wc/custom-3b37d3880638' }

// A bare surface response samples no chip, so no span law can read its
// curvature; the Pen 1B is excluded from the surface routing entirely. Neither
// ever holds — even with a tip mask bound.
const BARE_SOLID: Brush = { ...SOLID, textureId: null }
const PEN: Brush = { ...buildBrush(preset('pen')), textureId: SOLID_TIP_TEXTURE_ID }

// --- the shipped constants, written LITERALLY (mirrors engineTipHeading) ---

const DH = 1080
const SMOOTHING = 0.65

const MIN_PX = 2
const MIN_FRAC = 0.1
const MAX_RADII = 2

const SIZE_SCALE = toEngineParams({ size: 120 }).size ?? 0
const RADIUS = 0.05 * Math.pow(3, (SIZE_SCALE - 0.5) * 2) * 0.8
const GATE = Math.max(MIN_PX / DH, MIN_FRAC * RADIUS)
const LIMIT = MAX_RADII / RADIUS

// One micro pointer sample: mid-step travel is below the window gate, so the
// live pointer's traces are micro (the regime the buffer exists for).
const MICRO_STEP = 0.0015

const SCRIPT_POINTER = -1
const LIVE_POINTER = 7

const MAX_RECORDS = 10000

// --- prototype-created engine, fields seeded by hand -----------------------

interface HeadingState {
  angle: number
  accX: number
  accY: number
}

interface HeldDabLike {
  x: number
  y: number
  travelled: number
  holdArc: number
  frameAngle: number
  frameK: number
  sealed?: boolean
}

interface StrokeLike {
  pointerId?: number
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
  azimuth: number | null
  widthFrom: number
  widthTo: number
  pigFrom: null
  pigTo: null
  tipHeading: HeadingState
  tipStableCurvature: number
  heldDabs?: HeldDabLike[]
}

interface Recorded {
  appliedAngle: number
  appliedCurvature: number
  // v6.4 (2026-12-11, the artist's direction): the corner tip fade's dose —
  // 1 on a dab the corner seal adopted, 0 on every other dab.
  cornerFade: number
  footprintAngle: number
  fraction: number
  x: number
  y: number
  speed: number
}

interface Quad {
  x0: number
  y0: number
  qx: number
  qy: number
  ex: number
  ey: number
}

type FlushMode = 'rolled' | 'all' | 'corner'

interface EngineInternals {
  dw: number
  dh: number
  params: { size: number }
  brush: Brush
  solidTuning: SolidTuning
  lastDir: [number, number]
  lastAngle: number
  tipStrokeAngle: number
  tipCurvature: number
  tipCornerFade: number
  tipFrameExact: boolean
  bristleEndCap: boolean
  records: Recorded[]
  // v6.4: the live trace warms the corner gather programs (compile at stroke
  // start). There is no WebGL2 context here, so the stub factory records
  // nothing and the draws stay recorder-driven.
  g: { program: (source: string) => unknown }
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
  flushHeldDabs: (s: StrokeLike, mode?: FlushMode) => void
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
function makeEngine(brush: Brush = SOLID): EngineInternals {
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineInternals
  engine.dw = DH
  engine.dh = DH
  engine.params = { size: SIZE_SCALE }
  engine.brush = brush
  engine.solidTuning = { ...DEFAULT_SOLID_TUNING }
  engine.lastDir = [1, 0]
  engine.lastAngle = 0
  engine.tipStrokeAngle = 0
  engine.tipCurvature = 0
  engine.tipCornerFade = 0
  engine.tipFrameExact = false
  engine.bristleEndCap = false
  engine.records = []
  engine.g = {
    program: () => ({ u: {}, bind: () => {} }),
  }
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
        cornerFade: engine.tipCornerFade,
        footprintAngle: angle,
        fraction: colorFraction,
        x: dx,
        y: dy,
        speed: s.speed,
      })
    })
  }
  return engine
}

function makeStroke(
  pointerId: number = LIVE_POINTER,
  startX = 0.5,
  startY = 0.5,
): StrokeLike {
  return {
    pointerId,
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
    dx: 1,
    dy: 0,
    azimuth: null,
    widthFrom: 1,
    widthTo: 1,
    pigFrom: null,
    pigTo: null,
    tipHeading: { angle: Number.NaN, accX: 0, accY: 0 },
    tipStableCurvature: 0,
  }
}

/**
 * Feed ONE pointer sample the way `processInput` does for a pen: smooth the
 * sample, trace the quadratic through midpoints, and store the new smoothed
 * point. Returns the traced quad.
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

/** Gain of the given feed: the records it appended. */
function gain(engine: EngineInternals, before: number): Recorded[] {
  return engine.records.slice(before)
}

/** Pending held dabs (the buffer's queue), empty when nothing is held. */
function pending(s: StrokeLike): HeldDabLike[] {
  return s.heldDabs ?? []
}

describe('look-ahead stamp buffer — the law is present', () => {
  it('Engine.ts holds and flushes the look-ahead queue (RED at HEAD)', () => {
    expect(BUFFER_PRESENT).toBe(true)
  })
})

describe('look-ahead stamp buffer — QUIET IDENTITY (renders exactly HEAD, later)', () => {
  it('a live micro drive and a scripted drive stamp identical dabs in identical order', () => {
    const script = makeEngine()
    const live = makeEngine()
    const scriptStroke = makeStroke(SCRIPT_POINTER, 0.5, 0.5)
    const liveStroke = makeStroke(LIVE_POINTER, 0.5, 0.5)

    const feeds = 60
    for (let i = 1; i <= feeds; i += 1) {
      const x = 0.5 + i * MICRO_STEP
      feed(script, scriptStroke, x, 0.5)
      feed(live, liveStroke, x, 0.5)
    }
    // The live feed is delayed: some dabs are still held mid-drive…
    expect(pending(liveStroke).length).toBeGreaterThan(0)
    expect(live.records.length).toBeLessThan(script.records.length)

    // …and a final flush completes it with every dab exactly once, in order,
    // with the same frames the scripted path stamped (kappa 0 on a straight).
    live.flushHeldDabs(liveStroke, 'all')
    expect(live.records.length).toBe(script.records.length)
    expect(live.records.map((record) => record.x)).toEqual(
      script.records.map((record) => record.x),
    )
    expect(live.records.map((record) => record.appliedAngle)).toEqual(
      script.records.map((record) => record.appliedAngle),
    )
    expect(live.records.map((record) => record.appliedCurvature)).toEqual(
      script.records.map((record) => record.appliedCurvature),
    )
    for (const record of live.records) expect(record.appliedCurvature).toBe(0)

    // The flush is idempotent.
    const total = live.records.length
    live.flushHeldDabs(liveStroke, 'all')
    expect(live.records.length).toBe(total)
  })

  it('never holds a dab longer than one footprint of travel (the roll-off bound)', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.1, 0.5)
    // Travel several footprints on a straight micro leg.
    const feeds = Math.ceil((4 * RADIUS) / MICRO_STEP)
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, 0.1 + i * MICRO_STEP, 0.5)

    // The drive stamped most of its dabs (the ones that rolled off)…
    expect(engine.records.length).toBeGreaterThan(0)
    for (const record of engine.records) expect(record.appliedCurvature).toBe(0)
    // …and whatever is still held is within one footprint of the path end
    // (one extra trace of slack: the bound is enforced at trace starts).
    const held = pending(s)
    expect(held.length).toBeGreaterThan(0)
    for (const dab of held) {
      expect(s.travelled - dab.travelled).toBeLessThan(dab.holdArc + MICRO_STEP)
      expect(dab.holdArc).toBeCloseTo(RADIUS, 6)
    }
  })

  it('a gentle bend replays each dab’s queue-time frame — the delay alone changes nothing', () => {
    const script = makeEngine()
    const live = makeEngine()
    const scriptStroke = makeStroke(SCRIPT_POINTER, 0.5, 0.5)
    const liveStroke = makeStroke(LIVE_POINTER, 0.5, 0.5)

    // Straight micro leg: two footprints of travel, so the queue still holds
    // straight-leg dabs (curvature 0) when the bend's first window crosses.
    const feeds = Math.ceil((2 * RADIUS) / MICRO_STEP)
    const drive = (x: number, y: number) => {
      feed(script, scriptStroke, x, y)
      feed(live, liveStroke, x, y)
    }
    for (let i = 1; i <= feeds; i += 1) drive(0.5 + i * MICRO_STEP, 0.5)

    // A GENTLE sustained bend: 30 feeds each turning the heading 0.004 rad
    // (total 0.12 rad; the window crosses every ~9 feeds, so the window read
    // is a real rate). Every crossing's |turned| stays far under
    // LIMIT * chord, so no corner adopts: these dabs must flush quiet.
    const perFeed = 0.004
    let bx = 0.5 + feeds * MICRO_STEP
    let by = 0.5
    let heading = 0
    for (let i = 1; i <= 30; i += 1) {
      heading += perFeed
      bx += MICRO_STEP * Math.cos(heading)
      by += MICRO_STEP * Math.sin(heading)
      drive(bx, by)
    }
    // The live drive lags (held dabs) and the queue is non-empty.
    expect(live.records.length).toBeLessThan(script.records.length)
    expect(pending(liveStroke).length).toBeGreaterThan(0)
    // The bend wrote a real queue-time curvature read over its window…
    const bendK = liveStroke.tipStableCurvature
    expect(Math.abs(bendK)).toBeGreaterThan(0)
    expect(Math.abs(bendK)).toBeLessThan(LIMIT)

    // …and the flush replays each dab's queue-time FRAME: the live drive plus
    // its flush is frame-for-frame the scripted drive. The straight-leg dabs
    // held across the bend keep their own 0; a dab queued after a crossing
    // keeps that crossing's read. The v6 flush-time read would stamp the
    // straight-leg prefix with `bendK` and fail here (probe-disproven on the
    // artist's S-wave: beyond-band pixels 52 -> 191).
    live.flushHeldDabs(liveStroke, 'all')
    expect(live.records.length).toBe(script.records.length)
    expect(live.records.map((record) => record.x)).toEqual(
      script.records.map((record) => record.x),
    )
    expect(live.records.map((record) => record.y)).toEqual(
      script.records.map((record) => record.y),
    )
    expect(live.records.map((record) => record.appliedAngle)).toEqual(
      script.records.map((record) => record.appliedAngle),
    )
    expect(live.records.map((record) => record.appliedCurvature)).toEqual(
      script.records.map((record) => record.appliedCurvature),
    )
    // Fixture guard: the queue really spans both reads, so the discrimination
    // above is not vacuous.
    expect(live.records.some((record) => record.appliedCurvature === 0)).toBe(true)
    expect(live.records.some((record) => record.appliedCurvature !== 0)).toBe(true)
    // No dab in the whole gentle drive ever saturates the clamp: the fixture's
    // turn rate (rad per unit travel) is far below the law's limit, so the
    // corner gate cannot fire on it.
    expect(perFeed / MICRO_STEP).toBeLessThan(LIMIT * 0.25)
    for (const record of live.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThan(LIMIT)
    }
  })
})

describe('look-ahead stamp buffer — QUEUE-TIME REPLAY on a bend (the delay alone changes nothing)', () => {
  it('a moderate bend flushes frame-for-frame identical to the scripted feed', () => {
    const script = makeEngine()
    const live = makeEngine()
    const scriptStroke = makeStroke(SCRIPT_POINTER, 0.5, 0.5)
    const liveStroke = makeStroke(LIVE_POINTER, 0.5, 0.5)

    // Straight micro approach: two footprints of travel, so the queue holds
    // straight-leg dabs (curvature 0) across the bend's first window crossing.
    const feeds = Math.ceil((2 * RADIUS) / MICRO_STEP)
    const drive = (x: number, y: number) => {
      feed(script, scriptStroke, x, y)
      feed(live, liveStroke, x, y)
    }
    for (let i = 1; i <= feeds; i += 1) drive(0.5 + i * MICRO_STEP, 0.5)

    // A MODERATE sustained bend — the S-wave regime from the artist's
    // screenshots: 30 feeds of 0.015 rad (total 0.45 rad; the window crosses
    // every ~9 feeds, so the window read is a real rate). Every crossing's
    // |turned| stays under LIMIT * chord, so no corner adopts: the bend's
    // span foreshortening must come from the analytic read replayed per dab.
    const perFeed = 0.015
    let bx = 0.5 + feeds * MICRO_STEP
    let by = 0.5
    let heading = 0
    for (let i = 1; i <= 30; i += 1) {
      heading += perFeed
      bx += MICRO_STEP * Math.cos(heading)
      by += MICRO_STEP * Math.sin(heading)
      drive(bx, by)
    }
    expect(live.records.length).toBeLessThan(script.records.length)
    expect(pending(liveStroke).length).toBeGreaterThan(0)
    const bendK = liveStroke.tipStableCurvature
    expect(Math.abs(bendK)).toBeGreaterThan(0)
    expect(Math.abs(bendK)).toBeLessThan(LIMIT)

    // The flush replays each dab's queue-time frame (v6.1) — the live drive
    // plus its flush equals the scripted drive record for record, with the
    // straight-leg dabs still under the footprint keeping their own 0. The
    // v6 flush-time read would stamp them all with `bendK` and fail here.
    live.flushHeldDabs(liveStroke, 'all')
    expect(live.records.length).toBe(script.records.length)
    expect(live.records.map((record) => record.x)).toEqual(
      script.records.map((record) => record.x),
    )
    expect(live.records.map((record) => record.y)).toEqual(
      script.records.map((record) => record.y),
    )
    expect(live.records.map((record) => record.appliedAngle)).toEqual(
      script.records.map((record) => record.appliedAngle),
    )
    expect(live.records.map((record) => record.appliedCurvature)).toEqual(
      script.records.map((record) => record.appliedCurvature),
    )
    // Fixture guard: the queue spans both reads (not vacuous).
    expect(live.records.some((record) => record.appliedCurvature === 0)).toBe(true)
    expect(live.records.some((record) => record.appliedCurvature !== 0)).toBe(true)
    // One law: nothing exceeds the clamp, and the fixture is sub-corner.
    expect(perFeed / MICRO_STEP).toBeLessThan(LIMIT * 0.75)
    for (const record of live.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThan(LIMIT)
    }
  })
})

describe('look-ahead stamp buffer — CORNER ENGAGEMENT (the held footprint adopts the turn)', () => {
  it('a clamp-saturating crossing adopts the held approach dabs with the mitered corner frame', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const feeds = Math.ceil((2 * RADIUS) / MICRO_STEP)

    // Straight micro leg along +x: everything inside the footprint is held.
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    const beforeTurn = engine.records.length
    const turnX = s.x

    // The sharp 90-degree reversal, still micro: its crossing saturates the
    // one law's clamp (|turned| = pi/2 >> clampBound * chord ≈ 0.2 rad).
    const turnFeeds = Math.ceil((2 * RADIUS) / MICRO_STEP)
    for (let i = 1; i <= turnFeeds; i += 1) feed(engine, s, turnX, 0.5 + i * MICRO_STEP)

    // The corner flush happened AT the crossing: the held approach dabs (on
    // y === 0.5, queued before the turn) now carry the saturated clamp and the
    // crossing's window angle — neither the straight leg's angle nor its 0.
    const gained = gain(engine, beforeTurn)
    // Only dabs within half a footprint of the corner are guaranteed to still
    // be HELD when the crossing lands: a straight-leg dab further back can
    // roll off in the turn's pre-crossing traces (it stamps with its own
    // queue-time frame, by the roll-off bound — not a corner failure). The
    // crossing arrives within a few micro traces, far less than 0.5r.
    const approach = gained.filter(
      (record) => Math.abs(record.y - 0.5) < 1e-12 && record.x > turnX - 0.5 * RADIUS,
    )
    expect(approach.length).toBeGreaterThan(0)
    // The adopted dabs are the ones stamped AFTER the crossing — they carry
    // the law's SATURATED clamp (the foreshortening that keeps the fan
    // away). Approach dabs that rolled off BEFORE the crossing keep their
    // own queue-time frame (curvature 0) and are not part of the adoption.
    const adopted = approach.filter(
      (record) => Math.abs(record.appliedCurvature) >= LIMIT * (1 - 1e-9),
    )
    expect(adopted.length).toBeGreaterThan(0)
    // The turn is MITERED by queue position: the adopted angles strictly
    // increase toward the crossing frame, and the newest (w = 1) carries the
    // full crossing angle — never one flattened frame for the whole footprint
    // (the rectangular block at very large brushes, artist UAT v6.2).
    const angles = adopted.map((record) => record.appliedAngle)
    expect(Math.abs(angles[angles.length - 1]!)).toBeGreaterThan(0.5)
    for (let i = 1; i < angles.length; i += 1) {
      expect(angles[i]).toBeGreaterThan(angles[i - 1]!)
    }
    for (const record of adopted) {
      expect(Math.abs(record.appliedCurvature)).toBeCloseTo(LIMIT, 6)
    }

    // Nothing ever exceeds the one law's clamp.
    engine.flushHeldDabs(s, 'all')
    for (const record of engine.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThanOrEqual(LIMIT + 1e-9)
    }
  })

  it('a trusted trace whose analytic frame saturates the clamp adopts the corner too', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.3, 0.5)
    // A FAST approach: macro steps FOUR windows long are trusted — their
    // per-stamp analytic frame is exact. (The step is scaled by the gate on
    // purpose: this preset's brush is large, so its window gate is ~0.014 uv
    // and a fixed "fast-looking" step like 0.01 would still be micro.)
    const step = 4 * GATE
    for (let i = 1; i <= 10; i += 1) feed(engine, s, 0.3 + i * step, 0.5)
    const beforeTurn = engine.records.length
    const turnX = s.x
    // The sharp 90-degree turn at the same fast cadence: the smoothed
    // quadratic through the vertex saturates the one law's clamp — the
    // same corner signal as a saturating micro crossing.
    for (let i = 1; i <= 10; i += 1) feed(engine, s, turnX, 0.5 + i * step)
    engine.flushHeldDabs(s, 'all')

    // The corner IS in the analytic frames (some stamp saturates)…
    const saturated = engine.records.filter(
      (record) => Math.abs(record.appliedCurvature) >= LIMIT * (1 - 1e-9),
    )
    expect(saturated.length).toBeGreaterThan(0)
    // …and the held approach dabs within half a footprint of the turn
    // adopted the mitered corner frame, not their straight-leg frames.
    const gained = gain(engine, beforeTurn)
    const approach = gained.filter(
      (record) => Math.abs(record.y - 0.5) < 1e-12 && record.x > turnX - 0.5 * RADIUS,
    )
    expect(approach.length).toBeGreaterThan(0)
    const adopted = approach.filter(
      (record) => Math.abs(record.appliedCurvature) >= LIMIT * (1 - 1e-9),
    )
    expect(adopted.length).toBeGreaterThan(0)
    const angles = adopted.map((record) => record.appliedAngle)
    expect(Math.abs(angles[angles.length - 1]!)).toBeGreaterThan(0.5)
    for (let i = 1; i < angles.length; i += 1) {
      expect(angles[i]).toBeGreaterThan(angles[i - 1]!)
    }
    for (const record of adopted) {
      expect(Math.abs(record.appliedCurvature)).toBeCloseTo(LIMIT, 6)
    }
    // Nothing ever exceeds the one law's clamp.
    for (const record of engine.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThanOrEqual(LIMIT + 1e-9)
    }
  })

  it('the live micro window path still reaches the curvature clamp', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const step = MICRO_STEP
    // Micro incoming leg (below the window gate — the live pointer's case).
    for (let i = 1; i <= 40; i += 1) feed(engine, s, 0.5 + i * step, 0.5)
    // A sharp 90-degree turn, still micro.
    for (let i = 1; i <= 40; i += 1) feed(engine, s, 0.5 + 40 * step, 0.5 + i * step)
    engine.flushHeldDabs(s, 'all')

    expect(engine.records.length).toBeGreaterThan(0)
    const maxCurvature = Math.max(
      ...engine.records.map((record) => Math.abs(record.appliedCurvature)),
    )
    expect(maxCurvature).toBeGreaterThanOrEqual(0.5 * LIMIT)
    for (const record of engine.records) {
      expect(Math.abs(record.appliedCurvature)).toBeLessThanOrEqual(LIMIT + 1e-9)
    }
  })
})

describe('look-ahead stamp buffer — CORNER COMMIT (adopted in place, never burst-stamped)', () => {
  it('a clamp-saturating crossing seals the queue to the corner frame and keeps the pipeline fed', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const feeds = Math.ceil((2 * RADIUS) / MICRO_STEP)

    // Straight micro approach: the queue is primed to the footprint.
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    const turnX = s.x
    expect(pending(s).length).toBeGreaterThan(4)

    // The sharp 90-degree reversal, still micro. Its crossing lands within the
    // first few vertical taps (once the window's chord reaches GATE).
    const turnFeeds = Math.ceil((2 * RADIUS) / MICRO_STEP)
    let minHeld = Number.POSITIVE_INFINITY
    let maxPerTrace = 0
    const gained: Recorded[] = []
    for (let i = 1; i <= turnFeeds; i += 1) {
      const before = engine.records.length
      feed(engine, s, turnX, 0.5 + i * MICRO_STEP)
      gained.push(...gain(engine, before))
      maxPerTrace = Math.max(maxPerTrace, engine.records.length - before)
      minHeld = Math.min(minHeld, pending(s).length)
    }
    // THE COMMIT LAW: the crossing trace must not splice the queue — the
    // pipeline never empties, so the stroke keeps painting instead of
    // freezing for one footprint of travel (the burst drained it to 0).
    expect(minHeld).toBeGreaterThan(2)
    // …and no trace ever dumps the whole held footprint into one stamp burst.
    expect(maxPerTrace).toBeLessThanOrEqual(2)

    // The approach dabs sealed by the crossing stamp with the MITERED frame —
    // each dab's own share of the turn (oldest keeps its straight-leg angle,
    // newest carries the crossing angle) with the saturated clamp on every
    // sealed dab. Dabs that rolled off BEFORE the crossing keep their own
    // queue-time frame (0 here) and are not part of the mitre.
    const approach = gained.filter((record) => Math.abs(record.y - 0.5) < 1e-12)
    expect(approach.length).toBeGreaterThan(1)
    const adopted = approach.filter(
      (record) => Math.abs(record.appliedCurvature) >= LIMIT * (1 - 1e-9),
    )
    expect(adopted.length).toBeGreaterThan(1)
    const angles = adopted.map((record) => record.appliedAngle)
    expect(angles[0]).toBeCloseTo(0, 3) // the oldest sealed dab's own angle (w = 0)
    expect(angles[angles.length - 1]).toBeGreaterThan(0.5) // the newest takes the crossing
    for (let i = 1; i < angles.length; i += 1) {
      expect(angles[i]).toBeGreaterThan(angles[i - 1]!) // mitered, never flattened
    }
    for (const record of adopted) {
      expect(Math.abs(record.appliedCurvature)).toBeCloseTo(LIMIT, 6)
    }
  })

  it('the seal distributes the turn by queue position — one crossing frame flattened it before', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const feeds = Math.ceil((2 * RADIUS) / MICRO_STEP)

    // Straight micro approach: the queue is primed to the footprint, every
    // queue-time angle is the straight leg's own 0.
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    const turnX = s.x
    expect(pending(s).length).toBeGreaterThan(4)
    for (const dab of pending(s)) expect(Math.abs(dab.frameAngle)).toBeLessThan(1e-9)

    // Feed the sharp reversal one tap at a time and snapshot the moment the
    // crossing seals the queue.
    const turnFeeds = Math.ceil((2 * RADIUS) / MICRO_STEP)
    let sealed: HeldDabLike[] | null = null
    for (let i = 1; i <= turnFeeds && sealed === null; i += 1) {
      feed(engine, s, turnX, 0.5 + i * MICRO_STEP)
      const sealedApproach = pending(s).filter(
        (dab) => Math.abs(dab.y - 0.5) < 1e-12 && dab.sealed === true,
      )
      if (sealedApproach.length > 0) sealed = sealedApproach
    }
    expect(sealed).not.toBeNull()
    const sealedApproach = sealed!
    expect(sealedApproach.length).toBeGreaterThan(3)

    // THE MITER LAW: the oldest sealed dab keeps its own queue-time angle
    // (w = 0 — every approach dab's own angle is the straight leg's 0), the
    // newest carries the crossing angle the one heading law wrote, and the
    // queue between them is strictly distributed. The shipped one-frame
    // commit flattened all of these to the crossing angle — the
    // identical-orientation chip union that reads as a rectangular block at
    // very large brushes (artist UAT v6.2).
    expect(Math.abs(sealedApproach[0]!.frameAngle)).toBeLessThan(1e-6)
    const angles = sealedApproach.map((dab) => dab.frameAngle)
    expect(angles[angles.length - 1]).toBeGreaterThan(0.5)
    for (let i = 1; i < angles.length; i += 1) {
      expect(angles[i]).toBeGreaterThan(angles[i - 1]!)
    }
    // The span foreshortening is untouched: every sealed dab carries the
    // saturated clamp (the fan protection of the shipped commit).
    for (const dab of sealedApproach) {
      expect(Math.abs(dab.frameK)).toBeCloseTo(LIMIT, 6)
    }
  })

  it('a later crossing never rewrites a sealed dab — the first crossing’s frame sticks', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const approach = Math.ceil((2 * RADIUS) / MICRO_STEP)
    for (let i = 1; i <= approach; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    const turnX = s.x

    // First crossing: turn up. The GATE of vertical travel fires it; the
    // 0.2r leg that follows keeps the freshly sealed dabs pending (their
    // ages stay well under the footprint).
    const upLeg = Math.ceil((0.2 * RADIUS) / MICRO_STEP)
    for (let i = 1; i <= upLeg; i += 1) feed(engine, s, turnX, 0.5 + i * MICRO_STEP)
    const sealed = pending(s).filter((dab) => Math.abs(dab.y - 0.5) < 1e-12)
    expect(sealed.length).toBeGreaterThan(1)
    // The first crossing MITERED the approach — snapshot each sealed dab's
    // frame by position; the later crossing must preserve it per dab.
    const sealedAngles = new Map(sealed.map((dab) => [dab.x, dab.frameAngle]))
    const firstAngles = sealed.map((dab) => dab.frameAngle)
    expect(Math.max(...firstAngles)).toBeGreaterThan(0.5)
    // At least two distinct sealed angles: distributed, never flattened.
    expect(new Set(firstAngles.map((angle) => angle.toFixed(6))).size).toBeGreaterThan(1)
    for (const dab of sealed) {
      expect(Math.abs(dab.frameK)).toBeCloseTo(LIMIT, 6)
      expect(dab.sealed).toBe(true)
    }

    // Second crossing: a sharp turn LEFT at the same micro cadence — only a
    // third of a footprint of travel, enough for the crossing to fire while
    // the first crossing’s dabs are still pending.
    const turnY = s.y
    const secondFeeds = Math.ceil((0.3 * RADIUS) / MICRO_STEP)
    for (let i = 1; i <= secondFeeds; i += 1) feed(engine, s, turnX - i * MICRO_STEP, turnY)

    // THE SEAL LAW: every approach-leg dab still pending carries the FIRST
    // crossing’s mitered frame — a later crossing cannot rewrite what the
    // first crossing sealed, dab for dab.
    const survivors = pending(s).filter((dab) => Math.abs(dab.y - 0.5) < 1e-12)
    expect(survivors.length).toBeGreaterThan(0)
    for (const dab of survivors) {
      const snapshot = sealedAngles.get(dab.x)
      expect(snapshot).toBeDefined()
      expect(dab.frameAngle).toBe(snapshot)
    }
    // The second crossing committed the vertical-leg dabs to the LEFT
    // reversal's frame (the turn kept going): the newest of them leave the
    // vertical leg's own angle behind.
    const secondSealed = pending(s).filter(
      (dab) => Math.abs(dab.x - turnX) < 1e-9 && dab.y > 0.5 && dab.sealed === true,
    )
    expect(secondSealed.length).toBeGreaterThan(0)
    expect(
      secondSealed.some((dab) => Math.abs(dab.frameAngle - Math.PI / 2) > 0.3),
    ).toBe(true)
    for (const dab of secondSealed) {
      expect(Math.abs(dab.frameK)).toBeCloseTo(LIMIT, 6)
    }

    // The settled assignment: every approach-leg dab inside the crossing
    // footprint stamps exactly once, with the frame the FIRST crossing
    // sealed it to — the mitered distribution, dab for dab.
    engine.flushHeldDabs(s, 'all')
    const committed = engine.records.filter(
      (record) =>
        Math.abs(record.y - 0.5) < 1e-12 && record.x > turnX - RADIUS + 2 * GATE,
    )
    expect(committed.length).toBeGreaterThan(0)
    let matched = 0
    for (const record of committed) {
      const sealedAngle = sealedAngles.get(record.x)
      if (sealedAngle === undefined) continue
      matched += 1
      expect(record.appliedAngle).toBe(sealedAngle)
    }
    expect(matched).toBeGreaterThan(0)
  })
})

describe('look-ahead stamp buffer — TRUSTED IDENTITY (fast strokes: same frames, delayed)', () => {
  it('a trusted trace holds its pending footprint; every held dab replays its own analytic frame', () => {
    const script = makeEngine()
    const live = makeEngine()
    const scriptStroke = makeStroke(SCRIPT_POINTER, 0.5, 0.5)
    const liveStroke = makeStroke(LIVE_POINTER, 0.5, 0.5)

    // Macro samples: each smoothed trace travels well past the window gate.
    const step = 0.05
    let heldAtSomePoint = false
    for (let i = 1; i <= 8; i += 1) {
      const x = 0.5 + i * step
      feed(script, scriptStroke, x, 0.5)
      feed(live, liveStroke, x, 0.5)
      // The pending footprint holds even in the trusted regime — the
      // approach dabs that composite a corner fan carry straight-leg
      // analytic frames, so an exemption for trusted traces would exempt
      // exactly the dabs the law exists for.
      if (pending(liveStroke).length > 0) heldAtSomePoint = true
    }
    expect(heldAtSomePoint).toBe(true)
    // The hold delays stamps mid-drive…
    expect(live.records.length).toBeLessThan(script.records.length)

    // …and the end flush is byte-identical to the scripted feed: same dab
    // positions AND the same per-dab analytic frames (a held dab replays
    // its queue-time frame — quiet identity in the trusted regime).
    live.flushHeldDabs(liveStroke, 'all')
    expect(live.records.length).toBe(script.records.length)
    expect(live.records.map((record) => record.x)).toEqual(
      script.records.map((record) => record.x),
    )
    expect(live.records.map((record) => record.appliedAngle)).toEqual(
      script.records.map((record) => record.appliedAngle),
    )
    expect(live.records.map((record) => record.appliedCurvature)).toEqual(
      script.records.map((record) => record.appliedCurvature),
    )
  })
})

describe('look-ahead stamp buffer — SCRIPT IDENTITY (replay/export unchanged)', () => {
  it('a scripted stroke never holds: every trace stamps its own dabs immediately', () => {
    const engine = makeEngine()
    const s = makeStroke(SCRIPT_POINTER, 0.5, 0.5)
    for (let i = 1; i <= 8; i += 1) {
      feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
      // Nothing is pending for the next trace.
      expect(pending(s).length).toBe(0)
    }
    // A straight scripted drive stamps zero curvature throughout.
    for (const record of engine.records) {
      expect(record.appliedCurvature).toBe(0)
      expect(record.appliedAngle).toBe(0)
    }
  })
})

describe('look-ahead stamp buffer — TIP SCOPE (every surface gather tip holds)', () => {
  // Drive a short straight micro leg (shorter than one footprint, so every
  // dab stays inside the hold window) and report whether anything held.
  const drive = (brush: Brush) => {
    const engine = makeEngine(brush)
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    let held = false
    for (let i = 1; i <= 20; i += 1) {
      feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
      if (pending(s).length > 0) held = true
    }
    return { engine, s, held }
  }

  it('the artist’s imported tip (the non-study surface arm) holds its footprint', () => {
    const { engine, s, held } = drive(CUSTOM)
    expect(held).toBe(true)
    engine.flushHeldDabs(s, 'all')
    expect(pending(s).length).toBe(0)
    expect(engine.records.length).toBeGreaterThan(0)
    for (const record of engine.records) expect(record.appliedCurvature).toBe(0)
  })

  it('a Wootha chip on a surface response takes the same span arm — it holds too', () => {
    const { engine, s, held } = drive(WOOTHA)
    expect(held).toBe(true)
    engine.flushHeldDabs(s, 'all')
    expect(pending(s).length).toBe(0)
    for (const record of engine.records) expect(record.appliedCurvature).toBe(0)
  })

  it('a bare surface response (no bound chip) never holds', () => {
    const { engine, s, held } = drive(BARE_SOLID)
    expect(held).toBe(false)
    expect(engine.records.length).toBeGreaterThan(0)
    expect(pending(s).length).toBe(0)
  })

  it('the non-surface Pen 1B never holds, even with a bound tip', () => {
    const { engine, s, held } = drive(PEN)
    expect(held).toBe(false)
    expect(engine.records.length).toBeGreaterThan(0)
    expect(pending(s).length).toBe(0)
  })
})

describe('look-ahead stamp buffer — SNAPSHOT FIDELITY', () => {
  it('a held dab stamps with its queue-time speed, not the value that arrived later', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const feeds = Math.ceil(RADIUS / (2 * MICRO_STEP))
    const splitX = 0.5 + feeds * MICRO_STEP
    // Batch 1 queues at speed 0…
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    // …then a new sample arrives at speed 2: batch 2 queues at speed 2.
    s.speed = 2
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, splitX + i * MICRO_STEP, 0.5)

    engine.flushHeldDabs(s, 'all')
    const batch1 = engine.records.filter((record) => record.x <= splitX)
    const batch2 = engine.records.filter((record) => record.x > splitX)
    expect(batch1.length).toBeGreaterThan(0)
    expect(batch2.length).toBeGreaterThan(0)
    for (const record of batch1) expect(record.speed).toBe(0)
    for (const record of batch2) expect(record.speed).toBe(2)
  })
})

describe('look-ahead stamp buffer — END-CAP order', () => {
  it('the end-cap trace stamps the held tail first, then its own dabs immediately', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    for (let i = 1; i <= 10; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    const tailCount = pending(s).length
    expect(tailCount).toBeGreaterThan(0)

    const beforeCap = engine.records.length
    engine.bristleEndCap = true
    try {
      feed(engine, s, s.x, s.y)
    } finally {
      engine.bristleEndCap = false
    }
    // The held tail flushed ahead of the cap dabs, and nothing is left pending.
    expect(pending(s).length).toBe(0)
    expect(engine.records.length - beforeCap).toBeGreaterThanOrEqual(tailCount)
    for (const record of engine.records) {
      expect(record.appliedCurvature).toBe(0)
    }
  })
})

describe('look-ahead stamp buffer — CORNER TIP FADE (v6.4, the artist’s noise direction)', () => {
  it('only the dabs the corner seal adopted stamp with the end-dissolve dose', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const feeds = Math.ceil((2 * RADIUS) / MICRO_STEP)

    // The straight approach stamps its rolled-off dabs with no dose.
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    expect(engine.records.length).toBeGreaterThan(0)
    for (const record of engine.records) expect(record.cornerFade).toBe(0)
    const turnX = s.x

    // The sharp 90-degree reversal; snapshot the moment the crossing seals
    // the queue (the seal-sticks idiom), so the adopted set is exact.
    const turnFeeds = Math.ceil((2 * RADIUS) / MICRO_STEP)
    let sealedXs: number[] | null = null
    for (let i = 1; i <= turnFeeds && sealedXs === null; i += 1) {
      feed(engine, s, turnX, 0.5 + i * MICRO_STEP)
      const sealedApproach = pending(s).filter(
        (dab) => Math.abs(dab.y - 0.5) < 1e-12 && dab.sealed === true,
      )
      if (sealedApproach.length > 0) sealedXs = sealedApproach.map((dab) => dab.x)
    }
    expect(sealedXs).not.toBeNull()
    const isSealed = (x: number) => sealedXs!.some((sealedX) => Math.abs(sealedX - x) < 1e-9)

    engine.flushHeldDabs(s, 'all')
    const approachRecords = engine.records.filter((record) => Math.abs(record.y - 0.5) < 1e-12)
    expect(approachRecords.length).toBeGreaterThan(0)
    let stampedSealed = 0
    let stampedQuiet = 0
    for (const record of approachRecords) {
      // The dose is binary, never a continuous drive.
      expect(record.cornerFade === 0 || record.cornerFade === 1).toBe(true)
      if (isSealed(record.x)) {
        stampedSealed += 1
        // THE FADE LAW: a corner-adopted dab stamps with the full dose (the
        // engine's flush loop sets it per sealed dab), so the shader
        // dissolves its chip along-ends.
        expect(record.cornerFade).toBe(1)
        expect(Math.abs(record.appliedCurvature)).toBeCloseTo(LIMIT, 6)
      } else {
        stampedQuiet += 1
        // Every dab that rolled off on its own queue-time frame keeps the
        // shipped look (dose 0 → the shipped surface gather bytes).
        expect(record.cornerFade).toBe(0)
      }
    }
    expect(stampedSealed).toBeGreaterThan(0)
    expect(stampedQuiet).toBeGreaterThan(0)
  })

  it('a quiet straight drive stamps every dab without a dose', () => {
    const engine = makeEngine()
    const s = makeStroke(LIVE_POINTER, 0.5, 0.5)
    const feeds = Math.ceil((3 * RADIUS) / MICRO_STEP)
    for (let i = 1; i <= feeds; i += 1) feed(engine, s, 0.5 + i * MICRO_STEP, 0.5)
    engine.flushHeldDabs(s, 'all')
    expect(engine.records.length).toBeGreaterThan(0)
    for (const record of engine.records) {
      expect(record.cornerFade).toBe(0)
      expect(record.appliedCurvature).toBe(0)
    }
  })

  it('a scripted stroke never carries a dose even when the clamp saturates', () => {
    const engine = makeEngine()
    const s = makeStroke(SCRIPT_POINTER, 0.5, 0.5)
    const step = MICRO_STEP
    for (let i = 1; i <= 40; i += 1) feed(engine, s, 0.5 + i * step, 0.5)
    for (let i = 1; i <= 40; i += 1) feed(engine, s, 0.5 + 40 * step, 0.5 + i * step)
    engine.flushHeldDabs(s, 'all')
    // The fixture really saturates (a corner exists in the frames)…
    expect(
      engine.records.some((record) => Math.abs(record.appliedCurvature) >= 0.5 * LIMIT),
    ).toBe(true)
    // …but the scripted feed never holds and never seals: no dab carries the
    // fade, so a replay/bake/export renders the shipped surface bytes.
    for (const record of engine.records) expect(record.cornerFade).toBe(0)
  })

  it('the engine selects the corner surface gather and binds the one band constant', () => {
    // The corner permutation exists as a program set, the dose and band are
    // bound in bindGather, and the band is ONE constant from bristles.ts —
    // no artist-facing second knob, no per-dab seed.
    expect(ENGINE_SOURCE.includes('gatherSurfaceCorner')).toBe(true)
    expect(ENGINE_SOURCE.includes('uTipCornerFade')).toBe(true)
    expect(ENGINE_SOURCE.includes('uTipCornerBand')).toBe(true)
    expect(ENGINE_SOURCE.includes('TIP_CORNER_FADE_BAND')).toBe(true)
    expect(BRISTLES_SOURCE.includes('export const TIP_CORNER_FADE_BAND')).toBe(true)
  })
})
