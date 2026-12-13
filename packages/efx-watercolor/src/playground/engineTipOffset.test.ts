// ============================================================
//  engineTipOffset — quick 261213-tpo: STAMP MODE (tip offset 0).
//
//  The law (L2): a surface-bristle paint stroke recorded with
//  tipOffset 0 leaves exactly ONE full-footprint impression per
//  stroke — the first-contact dab `processInput` stamps when
//  `!s.started` (a click with no movement still stamps). Every
//  later dab the trace path would emit (segment subdivision,
//  zero-spacing catch-up, rest catch-up, end cap) is suppressed
//  while `s.travelled` and `s.x`/`s.y` still advance, so the
//  recorded path stays complete and a replay reproduces the same
//  single impression. The look-ahead hold is forced OFF in stamp
//  mode (there is no second dab to anticipate). Non-surface
//  responses, the Pen 1B and every non-brush tool keep their
//  shipped dab stream — the shader tiles at 1/N and is pinned in
//  surfaceLaw.test.ts / solidMotif.test.ts; this file pins the
//  ENGINE's emission law.
//
//  No WebGL2 here: a prototype-created engine with hand-seeded
//  fields and a recorder in place of `stampScripted` (the
//  lookaheadStampBuffer.test.ts idiom), driven through the real
//  `processInput`/`trace`/`flushHeldDabs` with the layer-commit
//  sinks stubbed.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SOLID_TIP_TEXTURE_ID, DEFAULT_SOLID_TUNING, type SolidTuning } from './bristles'
import { BRUSH_PRESETS, buildBrush, type Brush, type BrushPreset } from './brushes'
import { WatercolorEngine } from './Engine'
import { toEngineParams } from './params'

const ENGINE_SOURCE = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'Engine.ts'),
  'utf8',
)

/** Remove block and line comments so prose can neither satisfy nor trip a pin. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')
}

const ENGINE = stripComments(ENGINE_SOURCE)

function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

function expectContains(source: string, needle: string): void {
  expect(source.includes(needle), `missing source text: ${needle}`).toBe(true)
}

function countOf(source: string, needle: string): number {
  let count = 0
  let index = source.indexOf(needle)
  while (index !== -1) {
    count += 1
    index = source.indexOf(needle, index + needle.length)
  }
  return count
}

function preset(id: string): BrushPreset {
  const found = BRUSH_PRESETS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`brush preset '${id}' is missing`)
  return found
}

const DH = 1080
const SIZE_SCALE = toEngineParams({ size: 120 }).size ?? 0
// The live micro cadence the look-ahead suite uses (sub-window travel).
const MICRO_STEP = 0.0015
// A macro cadence that guarantees several dabs per drive.
const MACRO_STEP = 0.01

const SCRIPT_POINTER = -1
const LIVE_POINTER = 7

const MAX_RECORDS = 10000

// --- brushes ---------------------------------------------------------------

/** The shipped surface response (offset absent = 1). */
const OFFSET_1: Brush = {
  ...buildBrush(preset('bristle-round')),
  textureId: SOLID_TIP_TEXTURE_ID,
}
/** Stamp mode: a surface response at offset 0. */
const OFFSET_0: Brush = { ...OFFSET_1, tipOffset: 0 }
/** An offset that still keeps the shipped trace chain (the gate thins later). */
const OFFSET_2: Brush = { ...OFFSET_1, tipOffset: 2 }
/** A visible pixel pitch — the dab schedule's unit is DOCUMENT PIXELS. */
const OFFSET_75: Brush = { ...OFFSET_1, tipOffset: 75 }
/** A non-surface response carrying the field — never stamp-gated. */
const ROUND_0: Brush = { ...buildBrush(preset('round')), tipOffset: 0 }
/** The Pen 1B: a bristle response excluded from the surface routing. */
const PEN_0: Brush = { ...buildBrush(preset('pen')), textureId: SOLID_TIP_TEXTURE_ID, tipOffset: 0 }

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
}

interface StrokeLike {
  pointerId?: number
  pointerType: string
  tool: 'brush' | 'water' | 'pen' | 'lift'
  started: boolean
  ending: boolean
  x: number
  y: number
  cx: number
  cy: number
  pr: number
  t: number
  speed: number
  simPressure: number
  sizePr: number
  carry: number
  travelled: number
  moved: boolean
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
  x: number
  y: number
  pr: number
  fraction: number
}

interface Sample {
  x: number
  y: number
  p: number
  t: number
  tx: number
  ty: number
  w: number
}

interface EngineInternals {
  dw: number
  dh: number
  params: { size: number }
  brush: Brush
  solidTuning: SolidTuning
  /** `scriptBegin` seeds this; sizeMult reads it while `scripting` is true. */
  scriptScale: number
  lastDir: [number, number]
  lastAngle: number
  tipStrokeAngle: number
  tipCurvature: number
  tipCornerFade: number
  tipFrameExact: boolean
  bristleEndCap: boolean
  records: Recorded[]
  stroke: StrokeLike | null
  queue: Sample[]
  callbacks: {
    onStrokeTool?: (tool: string | null) => void
    onStrokeEnd?: (tool: string, smoothRelief?: boolean) => void
  }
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
  processInput: (dt: number) => void
  flushHeldDabs: (s: StrokeLike, mode?: 'rolled' | 'all' | 'corner') => void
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
  commitLayer: (s: StrokeLike) => void
  restoreStrokePigment: () => void
  /** quick 261213-tpo rev 3: the stamp-level offset dab schedule. */
  tipOffsetDabAllowed: (s: StrokeLike, travelPx: number) => boolean
}

function makeEngine(brush: Brush): EngineInternals {
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineInternals
  engine.dw = DH
  engine.dh = DH
  engine.params = { size: SIZE_SCALE }
  engine.brush = brush
  engine.solidTuning = { ...DEFAULT_SOLID_TUNING }
  // `scriptBegin` sets this (1 with no maxRadius). Without it sizeMult is
  // NaN on a SCRIPT_POINTER stroke (`scripting` true) and the trace's
  // subdivision count collapses — the harness would measure itself.
  engine.scriptScale = 1
  engine.lastDir = [1, 0]
  engine.lastAngle = 0
  engine.tipStrokeAngle = 0
  engine.tipCurvature = 0
  engine.tipCornerFade = 0
  engine.tipFrameExact = false
  engine.bristleEndCap = false
  engine.records = []
  engine.stroke = null
  engine.queue = []
  engine.callbacks = {}
  engine.g = { program: () => ({ u: {}, bind: () => {} }) }
  // The layer commit and the pigment restore are outside this law.
  engine.commitLayer = () => undefined
  engine.restoreStrokePigment = () => undefined
  engine.stampScripted = (s, x, y, pr, _vx, _vy, _moving, _dt, widthFactor, colorFraction) => {
    if (engine.records.length >= MAX_RECORDS) {
      throw new Error(
        `runaway dab loop: more than ${MAX_RECORDS} records — the trace did not terminate`,
      )
    }
    const r = engine.radius(s.tool, pr, s.speed, widthFactor)
    engine.eachDab(s, x, y, r, (dx, dy) => {
      engine.records.push({ x: dx, y: dy, pr, fraction: colorFraction })
    })
  }
  return engine
}

function makeStroke(
  started: boolean,
  pointerId: number,
  startX = 0.5,
  startY = 0.5,
): StrokeLike {
  return {
    pointerId,
    pointerType: 'pen',
    tool: 'brush',
    started,
    ending: false,
    x: startX,
    y: startY,
    cx: startX,
    cy: startY,
    pr: 0.5,
    t: 0,
    speed: 0,
    simPressure: 0.5,
    sizePr: 0.5,
    carry: 0,
    travelled: 0,
    moved: false,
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

function sample(x: number, y: number, t: number): Sample {
  return { x, y, p: 0.75, t, tx: 0, ty: 0, w: 1 }
}

function pending(s: StrokeLike): HeldDabLike[] {
  return s.heldDabs ?? []
}

/**
 * Drive a full stroke through the REAL processInput: first contact (one
 * queued sample on a not-started stroke), then `ticks` moving samples at
 * `step` spacing, then a rest tick and the end-cap tick. Returns the engine
 * and the stroke (position/travel after the drive).
 */
function driveStroke(
  brush: Brush,
  pointerId: number,
  step: number,
  ticks: number,
): { engine: EngineInternals; s: StrokeLike } {
  const engine = makeEngine(brush)
  const s = makeStroke(false, pointerId)
  engine.stroke = s
  engine.queue = [sample(s.x, s.y, 0)]
  engine.processInput(1 / 60)
  for (let i = 1; i <= ticks; i += 1) {
    engine.queue = [sample(0.5 + i * step, 0.5, i * 16)]
    engine.processInput(1 / 60)
  }
  // A rest tick (empty queue) catches the curve up at full weight…
  engine.queue = []
  engine.processInput(1 / 60)
  // …then the lift runs the end-cap trace before the layer commits.
  s.ending = true
  engine.processInput(1 / 60)
  return { engine, s }
}

describe('stamp mode — exactly one impression per paint stroke (261213-tpo)', () => {
  it('a click with no movement stamps ONE impression', () => {
    const engine = makeEngine(OFFSET_0)
    const s = makeStroke(false, SCRIPT_POINTER)
    engine.stroke = s
    engine.queue = [sample(0.5, 0.5, 0)]
    engine.processInput(1 / 60)
    expect(engine.records.length).toBe(1)
    expect(engine.records[0]!.x).toBeCloseTo(0.5, 9)
    expect(engine.records[0]!.y).toBeCloseTo(0.5, 9)
    expect(pending(s).length).toBe(0)
  })

  it('a drag stamps nothing after the first contact while the full path records', () => {
    const { engine, s } = driveStroke(OFFSET_0, SCRIPT_POINTER, MACRO_STEP, 40)
    // Every later trace dab — subdivision, catch-up and end cap — suppressed.
    expect(engine.records.length).toBe(1)
    // The recorded stroke still carries the whole path: travel advanced and
    // the position reached the last segment's end, so a replay can rebuild
    // the full sample list and stamp once at its origin.
    expect(s.travelled).toBeGreaterThan(0.2)
    expect(s.x).toBeGreaterThan(0.7)
    expect(s.x > 0.5).toBe(true)
    // The look-ahead queue never engaged (there is no second dab).
    expect(pending(s).length).toBe(0)
  })

  it('a replay of the same drive stamps the byte-identical single impression', () => {
    const first = driveStroke(OFFSET_0, SCRIPT_POINTER, MACRO_STEP, 40)
    const second = driveStroke(OFFSET_0, SCRIPT_POINTER, MACRO_STEP, 40)
    expect(first.engine.records.length).toBe(1)
    expect(second.engine.records).toEqual(first.engine.records)
    expect(second.s.travelled).toBeCloseTo(first.s.travelled, 12)
  })

  it('a second stroke stamps a second impression — one per stroke, not per session', () => {
    const engine = makeEngine(OFFSET_0)
    for (let strokeIndex = 0; strokeIndex < 2; strokeIndex += 1) {
      const s = makeStroke(false, SCRIPT_POINTER)
      engine.stroke = s
      engine.queue = [sample(0.5, 0.5, 0)]
      engine.processInput(1 / 60)
      engine.queue = [sample(0.6, 0.5, 16)]
      engine.processInput(1 / 60)
      s.ending = true
      engine.queue = []
      engine.processInput(1 / 60)
      expect(engine.stroke).toBe(null)
    }
    expect(engine.records.length).toBe(2)
  })

  it('a live pointer never holds a stamp-mode tail (hold forced off)', () => {
    const engine = makeEngine(OFFSET_0)
    const s = makeStroke(false, LIVE_POINTER)
    engine.stroke = s
    engine.queue = [sample(0.5, 0.5, 0)]
    engine.processInput(1 / 60)
    let heldEver = false
    for (let i = 1; i <= 40; i += 1) {
      engine.queue = [sample(0.5 + i * MICRO_STEP, 0.5, i * 16)]
      engine.processInput(1 / 60)
      if (pending(s).length > 0) heldEver = true
    }
    expect(heldEver).toBe(false)
    expect(engine.records.length).toBe(1)

    // Fixture guard: the SAME live micro drive at the shipped offset 1 DOES
    // hold (the look-ahead buffer's scope), so the suppression above is the
    // stamp-mode gate — not a harness that never holds.
    const shipped = makeEngine(OFFSET_1)
    const shippedStroke = makeStroke(false, LIVE_POINTER)
    shipped.stroke = shippedStroke
    shipped.queue = [sample(0.5, 0.5, 0)]
    shipped.processInput(1 / 60)
    for (let i = 1; i <= 40; i += 1) {
      shipped.queue = [sample(0.5 + i * MICRO_STEP, 0.5, i * 16)]
      shipped.processInput(1 / 60)
    }
    expect(pending(shippedStroke).length).toBeGreaterThan(0)
  })
})

describe('the offset-N law schedules dabs at STAMP level (261213-tpo rev 3)', () => {
  it('offset 2 keeps the offset-1 trace chain — the gate is the dab schedule', () => {
    // rev 2/3 moved the spacing out of the shader: `trace()` still emits the
    // same dab chain (the recorder stubs `stampScripted`, below the gate),
    // and `tipOffsetDabAllowed` thins it inside `stamp()` — one whole-tip
    // impression per `tipOffset` DOCUMENT PIXELS of travel, banked per
    // emitted dab. The schedule itself is pinned below and in
    // surfaceLaw.test.ts.
    const at1 = driveStroke(OFFSET_1, SCRIPT_POINTER, MACRO_STEP, 40)
    const at2 = driveStroke(OFFSET_2, SCRIPT_POINTER, MACRO_STEP, 40)
    // Several dabs fire on both — the fixture is not vacuous…
    expect(at1.engine.records.length).toBeGreaterThan(1)
    // …and the TRACE is untouched by the offset (the stamp gate thins it).
    expect(at2.engine.records).toEqual(at1.engine.records)
    expect(at2.s.travelled).toBeCloseTo(at1.s.travelled, 12)
  })

  it('the schedule: first dab stamps, one impression per offset px, bank resets', () => {
    const engine = makeEngine(OFFSET_75)
    const s = makeStroke(false, SCRIPT_POINTER)
    // The stroke's first dab always stamps (a click makes one impression).
    expect(engine.tipOffsetDabAllowed(s, 0)).toBe(true)
    // Inside the pitch the dabs bank their travel and paint nothing…
    expect(engine.tipOffsetDabAllowed(s, 30)).toBe(false)
    expect(engine.tipOffsetDabAllowed(s, 30)).toBe(false)
    // …the dab that completes the 75 px pitch stamps and resets the bank.
    expect(engine.tipOffsetDabAllowed(s, 20)).toBe(true)
    expect(engine.tipOffsetDabAllowed(s, 10)).toBe(false)
    // A new stroke starts with a fresh bank (the Infinity seed).
    const next = makeStroke(false, SCRIPT_POINTER)
    expect(engine.tipOffsetDabAllowed(next, 0)).toBe(true)
  })

  it('offset 1 and non-surface responses never gate a dab', () => {
    const at1 = makeEngine(OFFSET_1)
    expect(at1.tipOffsetDabAllowed(makeStroke(false, SCRIPT_POINTER), 1e-4)).toBe(true)
    const round = makeEngine(ROUND_0)
    expect(round.tipOffsetDabAllowed(makeStroke(false, SCRIPT_POINTER), 1e-4)).toBe(true)
    const pen = makeEngine(PEN_0)
    expect(pen.tipOffsetDabAllowed(makeStroke(false, SCRIPT_POINTER), 1e-4)).toBe(true)
  })

  it('non-surface responses keep their shipped dab stream at offset 0', () => {
    const round = driveStroke(ROUND_0, SCRIPT_POINTER, MACRO_STEP, 40)
    expect(round.engine.records.length).toBeGreaterThan(1)
    // The Pen 1B is a bristle response but sits OUTSIDE the surface routing
    // (the artist's 2026-12-09 exclusion) — stamp mode never gates it.
    const pen = driveStroke(PEN_0, SCRIPT_POINTER, MACRO_STEP, 40)
    expect(pen.engine.records.length).toBeGreaterThan(1)
  })

  it('a lift stroke keeps its dab stream — stamp mode is paint-only', () => {
    const engine = makeEngine(OFFSET_0)
    const s = makeStroke(false, SCRIPT_POINTER)
    s.tool = 'lift'
    engine.stroke = s
    engine.queue = [sample(0.5, 0.5, 0)]
    engine.processInput(1 / 60)
    for (let i = 1; i <= 40; i += 1) {
      engine.queue = [sample(0.5 + i * MACRO_STEP, 0.5, i * 16)]
      engine.processInput(1 / 60)
    }
    expect(engine.records.length).toBeGreaterThan(1)
  })
})

describe('stamp mode — the source law (261213-tpo)', () => {
  it('gates suppression on a surface response at exactly offset 0', () => {
    // quick 261213-tpo rework: the gate shares trace()'s ONE `surfaceStroke`
    // consultation with the look-ahead hold gate (the closed surface-site
    // count stays seven).
    expectContains(ENGINE, 'const surfaceStroke = bristleStroke && isSurfaceBristleResponse(this.brush);')
    expectContains(ENGINE, 'const stampMode = surfaceStroke && (this.brush.tipOffset ?? 1) === 0;')
  })

  it('forces the look-ahead hold off in stamp mode', () => {
    expectContains(ENGINE, '&& !stampMode;')
    // The offset corner pre-warm rides the offset selection, not the shipped one.
    expectContains(ENGINE, 'if ((this.brush.tipOffset ?? 1) !== 1) this.warmOffsetCornerSurfaceGather();')
  })

  it('suppresses BOTH trace dab sites (subdivision and zero-spacing catch-up)', () => {
    expect(countOf(ENGINE, '} else if (!stampMode) {')).toBe(2)
  })

  it('never gates the first-contact stamp — a click must paint', () => {
    const firstContact = sliceBetween(ENGINE, 'if (!s.started) {', 'continue;')
    expectContains(
      firstContact,
      'this.stampScripted(s, q.x, q.y, s.pr, 0, 0, 1, 0, q.w, 1);',
    )
    expect(firstContact.includes('stampMode')).toBe(false)
  })

  it('keeps the dwell stamp out of stamp mode through its bristle gate', () => {
    // The dwell condition never runs for a bristle stroke (`!bristleStroke`),
    // and stamp mode is a bristle-surface law — one impression, no dwell.
    const dwell = sliceBetween(ENGINE, 'if (!s.moved && s.started', 'this.stampScripted(s, s.x, s.y')
    expectContains(dwell, '!bristleStroke')
  })
})
