// ============================================================
//  projectionPressureSize — debug session projection-pressure-size.
//
//  Projection mode is stamp mode (tipOffset 0): the stroke's ONE
//  impression is stamped at first contact with the touch-down
//  sample's pressure (`sizePr` / `pr`), and trace() suppresses
//  every later dab. Pressure applied AFTER the touch-down never
//  reached that impression — the stroke stayed at the first-contact
//  size. The law fixed here: while a stamp-mode stroke records a
//  strictly higher REAL pen pressure, the impression is reverted
//  (History.restoreCurrent, no stack move) and re-stamped at the
//  origin with the peak pressure — so the final impression matches
//  a first-contact stamp at the peak, for BOTH levers (pen pressure
//  and the Render-tab Pressure size row). Brush (offset 1) and
//  Spray (offset 2) keep their shipped dab streams; a mouse sentinel
//  never re-stamps; a stroke without its own top history step never
//  re-stamps; a replay of the same pressure sequence stamps the
//  identical impression.
//
//  Same prototype-engine harness as engineTipOffset.test.ts (no
//  WebGL2): fields seeded by hand, `stampScripted` replaced by a
//  recorder, `history` replaced by a stub whose `restoreCurrent`
//  drops the previous impression's records. History's own unit
//  tests run against a fake GL.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SOLID_TUNING, SOLID_TIP_TEXTURE_ID, type SolidTuning } from './bristles'
import { BRUSH_PRESETS, buildBrush, type Brush, type BrushPreset } from './brushes'
import { WatercolorEngine } from './Engine'
import type { Format, GL } from './gl'
import { History } from './history'
import { toEngineParams } from './params'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const HISTORY_SOURCE = readFileSync(resolve(HERE, 'history.ts'), 'utf8')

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

function preset(id: string): BrushPreset {
  const found = BRUSH_PRESETS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`brush preset '${id}' is missing`)
  return found
}

const DH = 1080
const SIZE_SCALE = toEngineParams({ size: 120 }).size ?? 0
const MACRO_STEP = 0.01

const SCRIPT_POINTER = -1

const MAX_RECORDS = 10000

// --- brushes ---------------------------------------------------------------

/** The shipped surface response (offset absent = 1) with a deterministic
 *  Pressure-size row, so the px lever is measurable. */
const SURFACE: Brush = {
  ...buildBrush(preset('bristle-round')),
  textureId: SOLID_TIP_TEXTURE_ID,
  solidPressureSize: 200,
}
/** Projection: stamp mode, a surface response at offset 0. */
const PROJECTION: Brush = { ...SURFACE, tipOffset: 0 }
/** Brush spacing (offset 1): the shipped dab stream. */
const BRUSH_MODE: Brush = { ...SURFACE, tipOffset: 1 }
/** Spray spacing (offset 2): the thinned shipped dab stream. */
const SPRAY_MODE: Brush = { ...SURFACE, tipOffset: 2 }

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
  tiltX?: number
  tiltY?: number
  angle?: number
  replaceSpeed?: number
  replaceDrive?: number
  widthFrom: number
  widthTo: number
  pigFrom: null
  pigTo: null
  levelRadiusPx?: number
  tipHeading: HeadingState
  tipStableCurvature: number
  heldDabs?: HeldDabLike[]
}

interface Recorded {
  x: number
  y: number
  pr: number
  sizePr: number
  r: number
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

interface RectLike {
  x0: number
  y0: number
  x1: number
  y1: number
}

interface HistoryStub {
  isTop: (id: number) => boolean
  restoreCurrent: (layers: unknown) => RectLike | null
}

interface EngineInternals {
  dw: number
  dh: number
  params: { size: number }
  brush: Brush
  solidTuning: SolidTuning
  scriptScale: number
  lastDir: [number, number]
  lastAngle: number
  tipStrokeAngle: number
  tipCurvature: number
  tipCornerFade: number
  tipFrameExact: boolean
  bristleEndCap: boolean
  wetPeak: number
  lastWet: number
  strokeStepId: number
  history: HistoryStub
  restores: number
  events: string[]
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
  processInput: (dt: number) => void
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
  openLayer: (s: StrokeLike) => void
  beginLevel: (s: StrokeLike) => void
  discardLayer: () => void
  impressionHistoryLayers: () => unknown
}

interface EngineOptions {
  strokeStepId?: number
  history?: HistoryStub
}

function makeEngine(brush: Brush, opts: EngineOptions = {}): EngineInternals {
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineInternals
  engine.dw = DH
  engine.dh = DH
  engine.params = { size: SIZE_SCALE }
  engine.brush = brush
  engine.solidTuning = { ...DEFAULT_SOLID_TUNING }
  engine.scriptScale = 1
  engine.lastDir = [1, 0]
  engine.lastAngle = 0
  engine.tipStrokeAngle = 0
  engine.tipCurvature = 0
  engine.tipCornerFade = 0
  engine.tipFrameExact = false
  engine.bristleEndCap = false
  engine.wetPeak = 0
  engine.lastWet = 0
  engine.stroke = null
  engine.queue = []
  engine.callbacks = {}
  engine.g = { program: () => ({ u: {}, bind: () => {} }) }
  engine.commitLayer = () => undefined
  engine.restoreStrokePigment = () => undefined
  // The layer/level targets are outside this law: the stamp reads the
  // footprint only, so the GL-touching lifecycle hooks are no-ops here.
  engine.openLayer = () => undefined
  engine.beginLevel = () => undefined
  engine.discardLayer = () => undefined
  engine.impressionHistoryLayers = () => []
  engine.restores = 0
  engine.events = []
  engine.records = []
  engine.strokeStepId = opts.strokeStepId ?? 1
  engine.history = opts.history ?? {
    isTop: () => true,
    restoreCurrent: () => {
      engine.restores += 1
      engine.events.push('restore')
      // The real restore puts the sheet back to the pre-impression content;
      // in the recorder that is "the previous impression's records are gone".
      engine.records.length = 0
      return { x0: 0, y0: 0, x1: DH, y1: DH }
    },
  }
  engine.stampScripted = (s, x, y, pr, _vx, _vy, _moving, _dt, widthFactor, _colorFraction) => {
    if (engine.records.length >= MAX_RECORDS) {
      throw new Error(
        `runaway dab loop: more than ${MAX_RECORDS} records — the trace did not terminate`,
      )
    }
    engine.events.push('stamp')
    const r = engine.radius(s.tool, pr, s.speed, widthFactor)
    engine.eachDab(s, x, y, r, (dx, dy) => {
      engine.records.push({ x: dx, y: dy, pr, sizePr: s.sizePr, r })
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
    tiltX: 0,
    tiltY: 0,
    angle: 0,
    replaceSpeed: 0,
    replaceDrive: 0,
    widthFrom: 1,
    widthTo: 1,
    pigFrom: null,
    pigTo: null,
    levelRadiusPx: 0,
    tipHeading: { angle: Number.NaN, accX: 0, accY: 0 },
    tipStableCurvature: 0,
  }
}

function sampleP(x: number, y: number, t: number, p: number): Sample {
  return { x, y, p, t, tx: 0, ty: 0, w: 1 }
}

/**
 * Drive a full stroke through the REAL processInput with one queued sample
 * per tick: first contact at `pressures[0]`, one moving sample per later
 * pressure at `step` spacing, then a rest tick and the end-cap tick.
 */
function drivePressureStroke(
  brush: Brush,
  pressures: number[],
  opts: EngineOptions = {},
): { engine: EngineInternals; s: StrokeLike } {
  const engine = makeEngine(brush, opts)
  const s = makeStroke(false, SCRIPT_POINTER)
  engine.stroke = s
  engine.queue = [sampleP(s.x, s.y, 0, pressures[0] ?? 0.75)]
  engine.processInput(1 / 60)
  for (let i = 1; i < pressures.length; i += 1) {
    engine.queue = [sampleP(0.5 + i * MACRO_STEP, 0.5, i * 16, pressures[i]!)]
    engine.processInput(1 / 60)
  }
  // A rest tick catches the curve up (suppressed in stamp mode)…
  engine.queue = []
  engine.processInput(1 / 60)
  // …then the lift runs the end-cap trace before the layer commits.
  s.ending = true
  engine.processInput(1 / 60)
  return { engine, s }
}

describe('Projection pressure size — the impression grows with the stroke pressure', () => {
  it('a pen-pressure ramp grows the single impression to the peak pressure', () => {
    const { engine } = drivePressureStroke(PROJECTION, [0.2, 0.4, 0.6, 0.9, 1.0])
    // One re-stamp per strictly higher sample (the previous impression reverted).
    expect(engine.restores).toBe(4)
    expect(engine.records.length).toBe(1)
    const impression = engine.records[0]!
    expect(impression.x).toBeCloseTo(0.5, 9)
    expect(impression.y).toBeCloseTo(0.5, 9)
    expect(impression.pr).toBeCloseTo(1, 12)
    expect(impression.sizePr).toBeCloseTo(1, 12)
  })

  it('the ramp final impression equals a first-contact stamp at the peak (both levers)', () => {
    const ramp = drivePressureStroke(PROJECTION, [0.2, 0.4, 0.6, 0.9, 1.0])
    const full = drivePressureStroke(PROJECTION, [1.0, 1.0, 1.0, 1.0, 1.0])
    // The full-pressure stroke never re-stamps: its touch-down IS the peak.
    expect(full.engine.restores).toBe(0)
    expect(full.engine.records.length).toBe(1)
    expect(ramp.engine.records[0]).toEqual(full.engine.records[0])
    // Fixture guard: the base is pressure-invariant (quick 261224-j3y), so the
    // Max size lever moves the radius by exactly 200·(1 − 0.2)/(2·DH).
    const touchDown = drivePressureStroke(PROJECTION, [0.2])
    expect(touchDown.engine.records[0]!.r).toBeGreaterThan(0)
    const delta = ramp.engine.records[0]!.r - touchDown.engine.records[0]!.r
    expect(delta).toBeCloseTo((200 * (1 - 0.2)) / (2 * DH), 10)
    expect(delta).toBeGreaterThan(0)
  })

  it('only a strictly higher pressure re-stamps — a dip or an equal sample is ignored', () => {
    const dip = drivePressureStroke(PROJECTION, [0.2, 0.7, 0.3, 0.9, 0.5])
    expect(dip.engine.restores).toBe(2)
    expect(dip.engine.records.length).toBe(1)
    expect(dip.engine.records[0]!.pr).toBeCloseTo(0.9, 12)

    const flat = drivePressureStroke(PROJECTION, [0.5, 0.5, 0.5, 0.5])
    expect(flat.engine.restores).toBe(0)
    expect(flat.engine.records.length).toBe(1)
    expect(flat.engine.records[0]!.pr).toBeCloseTo(0.5, 12)
  })

  it('reverts the previous impression BEFORE stamping the replacement', () => {
    const { engine } = drivePressureStroke(PROJECTION, [0.2, 0.9])
    expect(engine.events).toEqual(['stamp', 'restore', 'stamp'])
    expect(engine.restores).toBe(1)
    expect(engine.records.length).toBe(1)
    expect(engine.records[0]!.pr).toBeCloseTo(0.9, 12)
  })

  it('a replay of the same ramp stamps the identical final impression', () => {
    const first = drivePressureStroke(PROJECTION, [0.2, 0.35, 0.55, 0.8, 1.0])
    const second = drivePressureStroke(PROJECTION, [0.2, 0.35, 0.55, 0.8, 1.0])
    expect(second.engine.restores).toBe(first.engine.restores)
    expect(second.engine.records).toEqual(first.engine.records)
  })

  it('a mouse stroke (no pen pressure sentinel) never re-stamps', () => {
    const { engine } = drivePressureStroke(PROJECTION, [-1, -1, -1, -1])
    expect(engine.restores).toBe(0)
    expect(engine.records.length).toBe(1)
  })

  it('never re-stamps without the stroke own top history step', () => {
    const noStep = drivePressureStroke(PROJECTION, [0.2, 0.6, 1.0], { strokeStepId: -1 })
    expect(noStep.engine.restores).toBe(0)
    expect(noStep.engine.records.length).toBe(1)
    expect(noStep.engine.records[0]!.pr).toBeCloseTo(0.2, 12)

    const notTop = drivePressureStroke(PROJECTION, [0.2, 0.6, 1.0], {
      history: {
        isTop: () => false,
        restoreCurrent: () => {
          throw new Error('restoreCurrent must not run when the step is not on top')
        },
      },
    })
    expect(notTop.engine.records.length).toBe(1)
    expect(notTop.engine.records[0]!.pr).toBeCloseTo(0.2, 12)
  })

  it('Brush (offset 1) and Spray (offset 2) keep their shipped dab streams', () => {
    const brush = drivePressureStroke(BRUSH_MODE, [0.2, 0.4, 0.6, 0.9, 1.0])
    expect(brush.engine.restores).toBe(0)
    expect(brush.engine.records.length).toBeGreaterThan(1)

    const spray = drivePressureStroke(SPRAY_MODE, [0.2, 0.4, 0.6, 0.9, 1.0])
    expect(spray.engine.restores).toBe(0)
    expect(spray.engine.records.length).toBeGreaterThan(1)
  })
})

// --- History.restoreCurrent / isTop ----------------------------------------

interface FakeBlit {
  src: unknown
  sx: number
  sy: number
  dst: unknown
  dx: number
  dy: number
  w: number
  h: number
}

function makeFakeGL(): { g: GL; blits: FakeBlit[] } {
  const blits: FakeBlit[] = []
  let nextId = 0
  const gl = {
    MAX_TEXTURE_SIZE: 0x0d33,
    NEAREST: 0x2600,
    getParameter: (p: number) => (p === 0x0d33 ? 8192 : 0),
  }
  const g = {
    gl,
    target(w: number, h: number, formats: unknown[]) {
      const id = nextId++
      return { w, h, fbo: { id }, tex: formats.map(() => ({ id })), views: [{ id }] }
    },
    blit(
      src: unknown,
      sx: number,
      sy: number,
      dst: unknown,
      dx: number,
      dy: number,
      w: number,
      h: number,
    ) {
      blits.push({ src, sx, sy, dst, dx, dy, w, h })
    },
    disposeTarget() {},
  }
  return { g: g as unknown as GL, blits }
}

describe('History.restoreCurrent — revert the top step without moving the stack', () => {
  it('copies every saved tile back into every framebuffer of each pool entry', () => {
    const { g, blits } = makeFakeGL()
    const h = new History(g, 256, 256, [
      { formats: [{} as Format, {} as Format], documents: 1 },
      { formats: [{} as Format], documents: 1 },
    ])
    const fbRead = {} as WebGLFramebuffer
    const fbWrite = {} as WebGLFramebuffer
    const fbSecond = {} as WebGLFramebuffer
    const fbFixed = {} as WebGLFramebuffer

    const id = h.begin({ kind: 'script', label: 'Stroke' }, { tag: 'meta' })
    expect(typeof id).toBe('number')
    expect(h.isTop(id)).toBe(true)
    expect(h.isTop(id + 1)).toBe(false)

    // Tiles 0 and 1 of pool 0, tile 0 of pool 1 (256×256 sheet → 128 px tiles).
    h.protect(0, { x0: 10, y0: 10, x1: 200, y1: 20 }, [fbRead, fbSecond])
    h.protect(1, { x0: 0, y0: 0, x1: 4, y1: 4 }, [fbFixed])
    blits.length = 0

    const layers: WebGLFramebuffer[][][] = [
      [
        [fbRead, fbWrite],
        [fbSecond],
      ],
      [[fbFixed]],
    ]
    const rect = h.restoreCurrent(layers)
    expect(rect).toEqual({ x0: 0, y0: 0, x1: 256, y1: 128 })

    const toRead = blits.filter((b) => b.dst === fbRead)
    expect(toRead).toHaveLength(2)
    expect(toRead.map((b) => ({ ...b, dst: undefined, src: undefined }))).toEqual([
      { sx: 0, sy: 0, dx: 0, dy: 0, w: 128, h: 128, dst: undefined, src: undefined },
      { sx: 128, sy: 0, dx: 128, dy: 0, w: 128, h: 128, dst: undefined, src: undefined },
    ])
    // The write half receives the identical copies as the read half.
    expect(blits.filter((b) => b.dst === fbWrite).map((b) => ({ ...b, dst: undefined }))).toEqual(
      toRead.map((b) => ({ ...b, dst: undefined })),
    )
    expect(blits.filter((b) => b.dst === fbSecond)).toHaveLength(2)
    expect(blits.filter((b) => b.dst === fbFixed)).toHaveLength(1)

    // The stack did not move: the step is still the top applied entry and its
    // saved tiles survive, so undo still finds it.
    expect(h.entries().index).toBe(1)
    expect(h.peekUndo()).toEqual({ kind: 'script', label: 'Stroke', boundary: false })
    expect(h.isTop(id)).toBe(true)
    expect(h.restoreCurrent(layers)).toEqual({ x0: 0, y0: 0, x1: 256, y1: 128 })
  })

  it('returns null with no step, after a boundary step, or with no saved tile', () => {
    const { g } = makeFakeGL()
    const groups = [{ formats: [{} as Format], documents: 1 }]
    const h = new History(g, 256, 256, groups)
    expect(h.restoreCurrent([[]])).toBeNull()

    h.begin({ kind: 'script', label: 'Stroke' }, {})
    expect(h.restoreCurrent([[]])).toBeNull()

    h.beginBoundary({ kind: 'resize', label: 'Resize' }, {}, 256, 256)
    expect(h.restoreCurrent([[]])).toBeNull()
  })

  it('keeps step identity across undo and redo', () => {
    const { g } = makeFakeGL()
    const h = new History(g, 256, 256, [{ formats: [{} as Format], documents: 1 }])
    const one = h.begin({ kind: 'script', label: 'One' }, {})
    const two = h.begin({ kind: 'script', label: 'Two' }, {})
    expect(two).not.toBe(one)
    expect(h.isTop(two)).toBe(true)
    expect(h.isTop(one)).toBe(false)

    h.undo([[]], {})
    expect(h.isTop(one)).toBe(true)
    expect(h.isTop(two)).toBe(false)

    h.redo([[]], {})
    expect(h.isTop(two)).toBe(true)
    expect(h.isTop(one)).toBe(false)
  })
})

// --- the source law ---------------------------------------------------------

describe('Projection pressure size — the source law', () => {
  it('records the impression origin and grows it on later samples', () => {
    const firstContact = sliceBetween(ENGINE, 'if (!s.started) {', 'continue;')
    expectContains(firstContact, 'this.recordImpressionOrigin(s, q);')
    expect(firstContact.indexOf('this.recordImpressionOrigin(s, q);')).toBeLessThan(
      firstContact.indexOf('this.stampScripted(s, q.x, q.y, s.pr, 0, 0, 1, 0, q.w, 1);'),
    )
    expect(firstContact.includes('stampMode')).toBe(false)

    const input = sliceBetween(ENGINE, 'private processInput(', 'private trace(')
    const drive =
      's.replaceDrive = q.p >= 0 ? 1 - clamp(q.p, 0, 1) : speedDrive(s.replaceSpeed);'
    expectContains(input, drive)
    expectContains(input, 'this.growImpression(s, q);')
    expect(input.indexOf('this.growImpression(s, q);')).toBeGreaterThan(input.indexOf(drive))
    expect(input.indexOf('this.growImpression(s, q);')).toBeLessThan(
      input.indexOf('const vx = (nx - s.cx) / sdt'),
    )
  })

  it('gates growth on the stamp-mode predicate and the stroke own top step', () => {
    const mode = sliceBetween(ENGINE, 'private impressionMode(', 'private recordImpressionOrigin(')
    expectContains(mode, 'const b = this.brush;')
    expectContains(mode, 'isBristleResponse(b)')
    expectContains(mode, 'isSurfaceBristleResponse(b)')
    expectContains(mode, '(b.tipOffset ?? 1) === 0')

    const grow = sliceBetween(ENGINE, 'private growImpression(', 'private restampImpression(')
    expectContains(grow, 'this.history.isTop(stepId)')
    expectContains(grow, 'this.history.restoreCurrent(this.impressionHistoryLayers())')
    expectContains(grow, 'imp.peak = peak;')
  })

  it('threads the stroke step id from beginStep and clears it on every stroke start', () => {
    const step = sliceBetween(ENGINE, 'private beginStep(', 'private protectHistory(')
    expectContains(step, 'this.strokeStepId = this.history.begin({ kind, label }, this.currentMeta());')
    const script = sliceBetween(
      ENGINE,
      'scriptBegin(tool: Tool, x: number, y: number, pressure: number,',
      'this.queue.push({ x, y, p: scriptPressure',
    )
    expectContains(script, 'this.strokeStepId = -1;')
    expect(script.indexOf('this.strokeStepId = -1;')).toBeLessThan(
      script.indexOf("if (step !== false) this.beginStep('script', step);"),
    )
  })

  it('History exposes the top-step check and the restore-without-pop move', () => {
    const history = stripComments(HISTORY_SOURCE)
    expectContains(history, 'restoreCurrent(layers: WebGLFramebuffer[][][]): Rect | null {')
    expectContains(history, 'isTop(id: number): boolean {')
    expectContains(history, 'return this.steps[this.steps.length - 1]?.id === id;')
  })
})
