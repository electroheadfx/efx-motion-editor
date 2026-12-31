// ============================================================
//  enginePhotoTips.test.ts — quick 261229-fu7: the projected dab.
//
//  A photo-tips brush (Brush.photoTips present) turns every Medium
//  surface-response dab into `count` full Medium tips scattered in
//  an isotropic disc of radius `spread x r` around the dab centre:
//    · frame = s.azimuth (pen tilt) when reported, else the stable
//      stroke heading tipStrokeAngle
//    · three seeded rng draws per tip (angle, radius, size) — drawn
//      ONLY when the bag is present (a bag-absent dab draws nothing
//      extra and stays byte-identical)
//    · landing x is aspect-corrected: dx + cos(a)*m/aspect
//    · tip radius = r * (1 - sizeJitter * u) (never bigger than r)
//  Each tip is a FULL Medium dab: carrierPass + bristleInk +
//  bristleTouch + relief/ridge + wet run once per tip with its own
//  (x, y, r) and the dab's angle. The per-tip photo colour comes
//  from the engine's tip colour source: a non-null #rrggbb swaps
//  this.pigment to tipPigmentFor(hex) (one-entry memo) around the
//  tip's carrierPass + bristleInk; a null sample keeps the stroke's
//  base pigment (never black); the try/finally restores the base
//  pigment (the stampScripted precedent). beginBristles stays per
//  stroke; bristleTravel + tipOffsetDabAllowed stay ONCE per dab.
//
//  No WebGL2 here: the prototype-engine idiom of
//  engineScriptPigment.test.ts / engineTipOffset.test.ts — every
//  field the stamp path reads is seeded by hand and the GPU calls
//  are recorder stubs.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { resolveTipColorFeed } from '../adapter/engineAdapter'
import { DEFAULT_SOLID_TUNING, type SolidTuning } from './bristles'
import { BRUSH_PRESETS, buildBrush, type Brush, type BrushPreset } from './brushes'
import { WatercolorEngine, type Params } from './Engine'
import { DEFAULT_CANONICAL_PARAMS, toEngineParams } from './params'
import { pigmentFromHex, type Pigment } from './spectral'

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

function expectContains(source: string, needle: string): void {
  expect(source.includes(needle), `missing source text: ${needle}`).toBe(true)
}

// --- fixture ---------------------------------------------------------------

const DW = 1024
const DH = 512
const ASPECT = DW / DH

const STAMP_X = 0.5
const STAMP_Y = 0.5
const RNG_SEED = 1234

const BASE_COLOR = '#2244aa'
const RED_HEX = '#ff0000'
const BLUE_HEX = '#0000ff'

const PHOTO_BAG = { count: 5, spread: 0.5, sizeJitter: 0.4 }

function preset(id: string): BrushPreset {
  const found = BRUSH_PRESETS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`brush preset '${id}' is missing`)
  return found
}

const BASE_BRUSH = buildBrush(preset('bristle-round'))

interface PhotoTipsBag {
  count: number
  spread: number
  sizeJitter: number
  rotationJitter?: number
  opacityJitter?: number
}

function photoBrush(photoTips: PhotoTipsBag = PHOTO_BAG): Brush {
  return { ...BASE_BRUSH, photoTips: { ...photoTips } }
}

/** quick 261230-suy: the Pen 1B response (bristle, never surface), bag optional. */
function penBrush(photoTips?: PhotoTipsBag): Brush {
  return { ...buildBrush(preset('pen')), ...(photoTips ? { photoTips: { ...photoTips } } : {}) }
}

/** quick 261230-jsj: a Watercolor-tool response (round) carrying the dab bag. */
function watercolorBrush(photoTips: PhotoTipsBag = PHOTO_BAG): Brush {
  return { ...buildBrush(preset('round')), photoTips: { ...photoTips } }
}

/** Small deterministic LCG — the stroke's seeded rng in this harness. */
function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

// --- prototype-created engine, fields seeded by hand -----------------------

type TipColorSource = (u: number, v: number) => string | null

interface StrokeLike {
  tool: 'brush' | 'photoPrint'
  dx: number
  dy: number
  azimuth: number | null
  tiltX: number
  tiltY: number
  speed: number
  travelled: number
  sizePr: number
  replaceDrive: number
  directLevel: boolean
  smoothRelief: boolean
  photoFluid: boolean
  sprayCmdPrint: boolean
  levelRadiusPx: number
  angle?: number
  tipStableCurvature?: number
}

interface SampleRecord {
  x: number
  y: number
  r: number
  pigment: Pigment
  coeffs: number[]
  /** 261229-m9x: the per-tip angle handed to the dab call (tip.angle). */
  angle?: number
  /** 261229-m9x: the per-tip deposit opacity (tip.bodyAlpha, bristleInk only). */
  bodyAlpha?: number
}

interface CarrierRecord extends SampleRecord {
  travel: number
  travelPx: number
  alongPx: number
}

interface SourceCall {
  u: number
  v: number
}

interface Log {
  beginBristles: number[]
  carrier: CarrierRecord[]
  ink: SampleRecord[]
  touch: SampleRecord[]
  relief: SampleRecord[]
  wet: SampleRecord[]
  source: SourceCall[]
}

interface EngineInternals {
  dw: number
  dh: number
  params: Params
  brush: Brush
  solidTuning: SolidTuning
  workingHeight: number
  scriptScale: number
  pigment: Pigment
  rng: () => number
  lastDir: [number, number]
  lastAngle: number
  tipStrokeAngle: number
  tipCurvature: number
  tipCornerFade: number
  tipFrameExact: boolean
  bristleEndCap: boolean
  bristlePrev: { x: number; y: number; along: number } | null
  bristleStroke: StrokeLike | null
  fixed: { views: never[] }
  stroke: StrokeLike | null
  photoBaseTarget: Record<string, never> | null
  tipColorSource: TipColorSource | null
  tipPigmentHex: string | null
  tipPigment: Pigment | null
  gl: Record<string, unknown>
  g: Record<string, unknown>
  // real methods
  stamp: (
    s: StrokeLike,
    x: number,
    y: number,
    pr: number,
    vx: number,
    vy: number,
    moving: number,
    dt?: number,
    widthFactor?: number,
    amountScale?: number,
  ) => void
  setTipColorSource: (source: TipColorSource | null) => void
  // recorder stubs (installed by makeEngine)
  beginBristles: (r: number) => void
  carrierPass: (
    x: number,
    y: number,
    r: number,
    angle: number,
    travel: number,
    travelPx: number,
    alongPx: number,
    pr: number,
  ) => void
  bristleInk: (x: number, y: number, r: number, angle: number, ...rest: number[]) => void
  bristleTouch: (x: number, y: number, r: number, angle: number) => void
  bristleReliefPass: (x: number, y: number, r: number, angle: number, ...rest: unknown[]) => void
  bristleReliefErode: (...args: unknown[]) => void
  reliefErode: (...args: unknown[]) => void
  brushInk: (...args: unknown[]) => void
  brushRelief: (...args: unknown[]) => void
  coverPass: (...args: unknown[]) => void
  coverageDeposit: (...args: unknown[]) => void
  brushWet: (x: number, y: number, r: number, ...rest: unknown[]) => void
  touch: (...args: unknown[]) => void
  protectHistory: (...args: unknown[]) => void
  splatVelocity: (...args: unknown[]) => void
  splatVelocityRaw: (...args: unknown[]) => void
}

interface MakeOptions {
  rngSeed?: number
  emboss?: number
  /** quick 261230-jsj: canonical Body 0..100 (85 enters the cover arm; 0 is the brushInk arm). */
  body?: number
  source?: TipColorSource | null
  baseColor?: string
  /** quick 261230-suy: a bound photo base (photoPrintBound() = photoBaseTarget !== null). */
  photoBase?: boolean
}

function makeEngine(
  brush: Brush,
  options: MakeOptions = {},
): { engine: EngineInternals; log: Log; rngCalls: () => number } {
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineInternals
  const log: Log = {
    beginBristles: [],
    carrier: [],
    ink: [],
    touch: [],
    relief: [],
    wet: [],
    source: [],
  }
  const canonical =
    options.emboss !== undefined || options.body !== undefined
      ? {
          ...DEFAULT_CANONICAL_PARAMS,
          ...(options.emboss !== undefined ? { emboss: options.emboss } : {}),
          ...(options.body !== undefined ? { body: options.body } : {}),
        }
      : { ...DEFAULT_CANONICAL_PARAMS }
  engine.dw = DW
  engine.dh = DH
  engine.params = toEngineParams(canonical) as Params
  engine.brush = brush
  engine.solidTuning = { ...DEFAULT_SOLID_TUNING }
  engine.workingHeight = DH
  engine.scriptScale = 1
  engine.pigment = pigmentFromHex(options.baseColor ?? BASE_COLOR)
  const baseRng = seeded(options.rngSeed ?? RNG_SEED)
  let calls = 0
  engine.rng = () => {
    calls += 1
    return baseRng()
  }
  engine.lastDir = [1, 0]
  engine.lastAngle = 0
  engine.tipStrokeAngle = 0
  engine.tipCurvature = 0
  engine.tipCornerFade = 0
  engine.tipFrameExact = true
  engine.bristleEndCap = false
  engine.bristlePrev = null
  engine.bristleStroke = null
  engine.fixed = { views: [] }
  engine.stroke = null
  engine.photoBaseTarget = options.photoBase ? {} : null
  engine.tipColorSource = null
  engine.tipPigmentHex = null
  engine.tipPigment = null
  engine.gl = {}
  engine.g = {}

  const record = (x: number, y: number, r: number): SampleRecord => ({
    x,
    y,
    r,
    pigment: engine.pigment,
    coeffs: Array.from(engine.pigment.coeffs),
  })

  engine.beginBristles = (r: number) => {
    log.beginBristles.push(r)
  }
  engine.carrierPass = (x, y, r, angle, travel, travelPx, alongPx) => {
    log.carrier.push({ ...record(x, y, r), angle, travel, travelPx, alongPx })
  }
  engine.bristleInk = (x, y, r, angle, bodyAlpha) => {
    log.ink.push({ ...record(x, y, r), angle, bodyAlpha })
  }
  engine.bristleTouch = (x, y, r, angle) => {
    log.touch.push({ ...record(x, y, r), angle })
  }
  engine.bristleReliefPass = (x, y, r, angle) => {
    log.relief.push({ ...record(x, y, r), angle })
  }
  engine.bristleReliefErode = () => undefined
  engine.reliefErode = () => undefined
  engine.brushInk = () => undefined
  engine.brushRelief = () => undefined
  engine.coverPass = () => undefined
  engine.coverageDeposit = () => undefined
  engine.brushWet = (x, y, r) => {
    log.wet.push(record(x, y, r))
  }
  engine.touch = () => undefined
  engine.protectHistory = () => undefined
  engine.splatVelocity = () => undefined
  engine.splatVelocityRaw = () => undefined

  if (options.source) {
    const source = options.source
    engine.tipColorSource = (u: number, v: number) => {
      log.source.push({ u, v })
      return source(u, v)
    }
  }

  return { engine, log, rngCalls: () => calls }
}

function makeStroke(overrides: Partial<StrokeLike> = {}): StrokeLike {
  return {
    tool: 'brush',
    dx: 1,
    dy: 0,
    azimuth: null,
    tiltX: 0,
    tiltY: 0,
    speed: 0,
    travelled: 0,
    sizePr: 0,
    replaceDrive: 0,
    directLevel: false,
    smoothRelief: false,
    photoFluid: false,
    sprayCmdPrint: false,
    levelRadiusPx: 0,
    ...overrides,
  }
}

function stampOnce(
  engine: EngineInternals,
  s: StrokeLike,
  x = STAMP_X,
  y = STAMP_Y,
  pr = 0.5,
): void {
  engine.stamp(s, x, y, pr, 0, 0, 1)
}

const round6 = (n: number): number => Math.round(n * 1e6) / 1e6

function recordDigest(r: SampleRecord): unknown[] {
  return [
    round6(r.x),
    round6(r.y),
    round6(r.r),
    r.coeffs.map(round6),
    r.angle === undefined ? null : round6(r.angle),
    r.bodyAlpha === undefined ? null : round6(r.bodyAlpha),
  ]
}

/** Stable digest of every recorded call + source coordinate. */
function digest(log: Log): string {
  return JSON.stringify({
    carrier: log.carrier.map((c) => [
      ...recordDigest(c),
      round6(c.travel),
      round6(c.travelPx),
      round6(c.alongPx),
    ]),
    ink: log.ink.map(recordDigest),
    touch: log.touch.map(recordDigest),
    relief: log.relief.map(recordDigest),
    wet: log.wet.map(recordDigest),
    source: log.source.map((s) => [round6(s.u), round6(s.v)]),
  })
}

function coeffsOf(hex: string): number[] {
  return Array.from(pigmentFromHex(hex).coeffs)
}

const twoColourSource: TipColorSource = (u) => (u < 0.5 ? RED_HEX : BLUE_HEX)

// --- projected dab law ------------------------------------------------------

describe('medium photo tips — the projected dab (261229-fu7)', () => {
  it('is deterministic: two fresh engines with the same seed emit identical tips, pigments and source calls', () => {
    const run = () => {
      const { engine, log } = makeEngine(photoBrush(), { source: twoColourSource })
      const s = makeStroke()
      stampOnce(engine, s)
      return { log }
    }
    const first = run()
    const second = run()
    expect(digest(second.log)).toBe(digest(first.log))
    expect(second.log.source).toEqual(first.log.source)
  })

  it.each([2, 3, 4, 5, 6, 7, 8])(
    'emits count = %i full Medium tips per dab (carrierPass, bristleInk, bristleTouch and wet each run count times)',
    (count) => {
      const { engine, log } = makeEngine(photoBrush({ count, spread: 0.5, sizeJitter: 0.4 }))
      const s = makeStroke()
      stampOnce(engine, s)
      expect(log.carrier).toHaveLength(count)
      expect(log.ink).toHaveLength(count)
      expect(log.touch).toHaveLength(count)
      expect(log.wet).toHaveLength(count)
      // The shape sequence of each call family matches tip-for-tip.
      for (let i = 0; i < count; i += 1) {
        expect(log.carrier[i]!.x).toBe(log.ink[i]!.x)
        expect(log.carrier[i]!.y).toBe(log.ink[i]!.y)
        expect(log.carrier[i]!.r).toBe(log.ink[i]!.r)
        expect(log.touch[i]!.x).toBe(log.ink[i]!.x)
        expect(log.wet[i]!.x).toBe(log.ink[i]!.x)
      }
      expect(log.beginBristles).toHaveLength(1)
    },
  )

  it('places every tip inside the isotropic spread x r disc around the dab centre (aspect-corrected)', () => {
    const bag = { count: 8, spread: 0.75, sizeJitter: 0.4 }
    const control = makeEngine(BASE_BRUSH)
    stampOnce(control.engine, makeStroke())
    const dabR = control.log.ink[0]!.r

    const { engine, log } = makeEngine(photoBrush(bag))
    stampOnce(engine, makeStroke())
    expect(log.ink).toHaveLength(8)
    let offCentre = 0
    for (const tip of log.ink) {
      const dist = Math.hypot((tip.x - STAMP_X) * ASPECT, tip.y - STAMP_Y)
      expect(dist).toBeLessThanOrEqual(bag.spread * dabR + 1e-12)
      if (dist > 0) offCentre += 1
    }
    // Fixture guard: the spread really displaced tips off the dab centre.
    expect(offCentre).toBeGreaterThan(0)
  })

  it('keeps every tip radius in [r * (1 - sizeJitter), r] (never bigger than the brush)', () => {
    const bag = { count: 8, spread: 0.5, sizeJitter: 0.6 }
    const control = makeEngine(BASE_BRUSH)
    stampOnce(control.engine, makeStroke())
    const dabR = control.log.ink[0]!.r

    const { engine, log } = makeEngine(photoBrush(bag))
    stampOnce(engine, makeStroke())
    let shrunk = 0
    for (const tip of log.ink) {
      expect(tip.r).toBeLessThanOrEqual(dabR + 1e-12)
      expect(tip.r).toBeGreaterThanOrEqual(dabR * (1 - bag.sizeJitter) - 1e-12)
      if (tip.r < dabR) shrunk += 1
    }
    expect(shrunk).toBeGreaterThan(0)
  })

  it('places every tip at the dab centre when spread is 0', () => {
    const { engine, log } = makeEngine(photoBrush({ count: 5, spread: 0, sizeJitter: 0.4 }))
    stampOnce(engine, makeStroke())
    expect(log.ink).toHaveLength(5)
    for (const tip of log.ink) {
      expect(tip.x).toBeCloseTo(STAMP_X, 12)
      expect(tip.y).toBeCloseTo(STAMP_Y, 12)
    }
  })

  it('draws exactly three seeded rng values per tip when the bag is present and zero when absent', () => {
    const absent = makeEngine(BASE_BRUSH)
    stampOnce(absent.engine, makeStroke())
    expect(absent.rngCalls()).toBe(0)

    const present = makeEngine(photoBrush({ count: 5, spread: 0.5, sizeJitter: 0.4 }))
    stampOnce(present.engine, makeStroke())
    expect(present.rngCalls()).toBe(3 * 5)

    const wide = makeEngine(photoBrush({ count: 8, spread: 0.5, sizeJitter: 0.4 }))
    stampOnce(wide.engine, makeStroke())
    expect(wide.rngCalls()).toBe(3 * 8)
  })

  it('keeps the bag-absent path byte-identical: zero source calls and the same log as the no-source control', () => {
    const control = makeEngine(BASE_BRUSH, { source: null })
    stampOnce(control.engine, makeStroke())

    const withSource = makeEngine(BASE_BRUSH, { source: twoColourSource })
    stampOnce(withSource.engine, makeStroke())

    expect(withSource.log.source).toHaveLength(0)
    expect(digest(withSource.log)).toBe(digest(control.log))
    expect(withSource.log.ink).toHaveLength(1)
    // The base pigment is untouched and the rng stream is at the same position.
    expect(withSource.log.ink[0]!.pigment).toBe(withSource.engine.pigment)
    expect(withSource.engine.rng()).toBe(control.engine.rng())
  })

  it('asks the source once per emitted tip at the tip landing coordinates', () => {
    const bag = { count: 6, spread: 0.5, sizeJitter: 0.4 }
    const { engine, log } = makeEngine(photoBrush(bag), { source: twoColourSource })
    stampOnce(engine, makeStroke())
    expect(log.source).toHaveLength(6)
    for (let i = 0; i < 6; i += 1) {
      expect(log.source[i]!.u).toBeCloseTo(log.ink[i]!.x, 12)
      expect(log.source[i]!.v).toBeCloseTo(log.ink[i]!.y, 12)
    }
  })

  it('seeds beginBristles once per stroke (never per tip or per dab) and asks the source for every dab', () => {
    const bag = { count: 4, spread: 0.5, sizeJitter: 0.4 }
    const { engine, log } = makeEngine(photoBrush(bag), { source: twoColourSource })
    const strokeA = makeStroke()
    stampOnce(engine, strokeA)
    stampOnce(engine, strokeA, 0.6)
    expect(log.beginBristles).toHaveLength(1)
    expect(log.carrier).toHaveLength(8)
    expect(log.source).toHaveLength(8)

    const strokeB = makeStroke()
    stampOnce(engine, strokeB, 0.7)
    expect(log.beginBristles).toHaveLength(2)
    expect(log.source).toHaveLength(12)
  })

  it('runs bristleTravel once per dab, not per tip: bristlePrev lands on the dab centre and every tip shares one travel', () => {
    const bag = { count: 4, spread: 0.5, sizeJitter: 0.4 }
    const { engine, log } = makeEngine(photoBrush(bag))
    const s = makeStroke()
    stampOnce(engine, s)
    expect(engine.bristlePrev).toEqual({ x: STAMP_X, y: STAMP_Y, along: 0 })
    // Every tip of the first dab shares the same travel record (0).
    expect(new Set(log.carrier.map((c) => c.travelPx)).size).toBe(1)
    expect(log.carrier[0]!.travelPx).toBe(0)

    stampOnce(engine, s, 0.6, STAMP_Y)
    expect(engine.bristlePrev!.x).toBeCloseTo(0.6, 12)
    expect(engine.bristlePrev!.y).toBeCloseTo(STAMP_Y, 12)
    const second = log.carrier.slice(4)
    expect(second).toHaveLength(4)
    expect(new Set(second.map((c) => c.travelPx)).size).toBe(1)
    expect(second[0]!.travelPx).toBeGreaterThan(0)
  })

  it('frames the disc on s.azimuth when the pen reports a tilt and on tipStrokeAngle otherwise', () => {
    const tilted = makeEngine(photoBrush({ count: 6, spread: 0.5, sizeJitter: 0.4 }), {
      source: null,
    })
    stampOnce(tilted.engine, makeStroke({ azimuth: 0.7 }))

    const headed = makeEngine(photoBrush({ count: 6, spread: 0.5, sizeJitter: 0.4 }), {
      source: null,
    })
    headed.engine.tipStrokeAngle = 0.7
    stampOnce(headed.engine, makeStroke({ azimuth: null }))

    expect(digest(headed.log)).toBe(digest(tilted.log))

    // The frame only rotates the disc: the same rng draws keep the same radii.
    const untilted = makeEngine(photoBrush({ count: 6, spread: 0.5, sizeJitter: 0.4 }), {
      source: null,
    })
    stampOnce(untilted.engine, makeStroke({ azimuth: 0 }))
    expect(untilted.log.ink.map((r) => r.r)).toEqual(tilted.log.ink.map((r) => r.r))
    expect(digest(untilted.log)).not.toBe(digest(tilted.log))
  })
})

// --- rotation + opacity jitter (261229-m9x) ---------------------------------

describe('medium photo spray — rotation + opacity jitter (261229-m9x)', () => {
  const runBag = (bag: PhotoTipsBag) => {
    const { engine, log, rngCalls } = makeEngine(photoBrush(bag))
    stampOnce(engine, makeStroke())
    return { log, rngCalls: rngCalls() }
  }

  it('a 3-field bag consumes exactly three seeded draws per tip (the fu7 draw order is untouched)', () => {
    expect(runBag(PHOTO_BAG).rngCalls).toBe(3 * PHOTO_BAG.count)
  })

  it('draws one extra value per tip per present jitter field, two when both are present', () => {
    expect(runBag({ ...PHOTO_BAG, rotationJitter: 1 }).rngCalls).toBe(4 * PHOTO_BAG.count)
    expect(runBag({ ...PHOTO_BAG, opacityJitter: 1 }).rngCalls).toBe(4 * PHOTO_BAG.count)
    expect(runBag({ ...PHOTO_BAG, rotationJitter: 1, opacityJitter: 1 }).rngCalls).toBe(5 * PHOTO_BAG.count)
    // A present 0 still draws (differs from absent).
    expect(runBag({ ...PHOTO_BAG, rotationJitter: 0 }).rngCalls).toBe(4 * PHOTO_BAG.count)
    expect(runBag({ ...PHOTO_BAG, opacityJitter: 0 }).rngCalls).toBe(4 * PHOTO_BAG.count)
  })

  it('rotation jitter: the digest differs from the bag without it, and two runs are equal', () => {
    const base = runBag(PHOTO_BAG)
    const first = runBag({ ...PHOTO_BAG, rotationJitter: 1 })
    const second = runBag({ ...PHOTO_BAG, rotationJitter: 1 })
    expect(digest(second.log)).toBe(digest(first.log))
    expect(digest(first.log)).not.toBe(digest(base.log))
  })

  it('opacity jitter: the digest differs from the bag without it, and two runs are equal', () => {
    const base = runBag(PHOTO_BAG)
    const first = runBag({ ...PHOTO_BAG, opacityJitter: 1 })
    const second = runBag({ ...PHOTO_BAG, opacityJitter: 1 })
    expect(digest(second.log)).toBe(digest(first.log))
    expect(digest(first.log)).not.toBe(digest(base.log))
  })

  it('both fields together differ from either alone and replay identically', () => {
    const rotation = runBag({ ...PHOTO_BAG, rotationJitter: 1 })
    const opacity = runBag({ ...PHOTO_BAG, opacityJitter: 1 })
    const both = runBag({ ...PHOTO_BAG, rotationJitter: 1, opacityJitter: 1 })
    const bothAgain = runBag({ ...PHOTO_BAG, rotationJitter: 1, opacityJitter: 1 })
    const bothDigest = digest(both.log)
    expect(digest(bothAgain.log)).toBe(bothDigest)
    expect(bothDigest).not.toBe(digest(rotation.log))
    expect(bothDigest).not.toBe(digest(opacity.log))
  })

  it('a present 0 still consumes the draw and differs from absent (the stream is shifted)', () => {
    const base = runBag(PHOTO_BAG)
    expect(digest(runBag({ ...PHOTO_BAG, rotationJitter: 0 }).log)).not.toBe(digest(base.log))
    expect(digest(runBag({ ...PHOTO_BAG, opacityJitter: 0 }).log)).not.toBe(digest(base.log))
  })

  it('rotation adds (u - 0.5) * 2pi * rotationJitter to each tip angle; absent shares the dab angle', () => {
    const base = runBag(PHOTO_BAG)
    const dabAngle = base.log.ink[0]!.angle!
    for (const tip of base.log.ink) expect(tip.angle).toBe(dabAngle)

    const rotated = runBag({ ...PHOTO_BAG, rotationJitter: 1 })
    const angles = rotated.log.ink.map((tip) => tip.angle!)
    expect(new Set(angles.map((a) => Math.round(a * 1e6))).size).toBeGreaterThan(1)
    for (const angle of angles) {
      expect(Math.abs(angle - dabAngle)).toBeLessThanOrEqual(Math.PI + 1e-9)
    }
  })

  it('opacity scales the deposit per tip: 1 - opacityJitter * u stays within [0, dab body alpha]', () => {
    const base = runBag(PHOTO_BAG)
    const dabAlpha = base.log.ink[0]!.bodyAlpha!
    expect(dabAlpha).toBeGreaterThan(0)
    for (const tip of base.log.ink) expect(tip.bodyAlpha).toBe(dabAlpha)

    const jittered = runBag({ ...PHOTO_BAG, opacityJitter: 1 })
    let differs = 0
    for (const tip of jittered.log.ink) {
      expect(tip.bodyAlpha!).toBeLessThanOrEqual(dabAlpha + 1e-12)
      expect(tip.bodyAlpha!).toBeGreaterThanOrEqual(0)
      if (Math.abs(tip.bodyAlpha! - dabAlpha) > 1e-12) differs += 1
    }
    expect(differs).toBeGreaterThan(0)
  })

  it('opacity jitter leaves the tip angles untouched and rotation jitter leaves the body alpha untouched', () => {
    const base = runBag(PHOTO_BAG)
    const dabAngle = base.log.ink[0]!.angle!
    const dabAlpha = base.log.ink[0]!.bodyAlpha!

    const opacity = runBag({ ...PHOTO_BAG, opacityJitter: 1 })
    for (const tip of opacity.log.ink) expect(tip.angle).toBe(dabAngle)

    const rotation = runBag({ ...PHOTO_BAG, rotationJitter: 1 })
    for (const tip of rotation.log.ink) expect(tip.bodyAlpha).toBe(dabAlpha)
  })
})

// --- per-tip photo pigment --------------------------------------------------

describe('medium photo tips — per-tip photo pigment (261229-fu7)', () => {
  it('swaps this.pigment per tip around carrierPass + bristleInk: left of u = 0.5 red, right blue', () => {
    const bag = { count: 8, spread: 0.5, sizeJitter: 0.4 }
    const { engine, log } = makeEngine(photoBrush(bag), { source: twoColourSource })
    stampOnce(engine, makeStroke())

    const red = coeffsOf(RED_HEX)
    const blue = coeffsOf(BLUE_HEX)
    let left = 0
    let right = 0
    for (let i = 0; i < log.ink.length; i += 1) {
      const tip = log.ink[i]!
      const carrier = log.carrier[i]!
      const expected = tip.x < 0.5 ? red : blue
      if (tip.x < 0.5) left += 1
      else right += 1
      expect(tip.coeffs).toEqual(expected)
      expect(carrier.coeffs).toEqual(expected)
      // carrierPass and bristleInk of one tip read the SAME pigment object.
      expect(tip.pigment).toBe(carrier.pigment)
    }
    // Fixture guard: tips landed on both sides of the boundary.
    expect(left).toBeGreaterThan(0)
    expect(right).toBeGreaterThan(0)
  })

  it('keeps the stroke base pigment when the source returns null (never black)', () => {
    const bag = { count: 5, spread: 0.5, sizeJitter: 0.4 }
    const { engine, log } = makeEngine(photoBrush(bag), { source: () => null })
    const basePigment = engine.pigment
    stampOnce(engine, makeStroke())
    expect(log.source).toHaveLength(5)
    for (const tip of log.ink) {
      expect(tip.pigment).toBe(basePigment)
      expect(tip.coeffs).toEqual(Array.from(basePigment.coeffs))
    }
    for (const carrier of log.carrier) {
      expect(carrier.pigment).toBe(basePigment)
    }
  })

  it('restores the base pigment after the stamp (try/finally)', () => {
    const { engine } = makeEngine(photoBrush(), { source: twoColourSource })
    const basePigment = engine.pigment
    stampOnce(engine, makeStroke())
    expect(engine.pigment).toBe(basePigment)
  })

  it('restores the base pigment when the source throws mid-stamp', () => {
    let calls = 0
    const throwing: TipColorSource = () => {
      calls += 1
      if (calls === 2) throw new Error('boom')
      return RED_HEX
    }
    const { engine } = makeEngine(photoBrush(), { source: throwing })
    const basePigment = engine.pigment
    expect(() => stampOnce(engine, makeStroke())).toThrow('boom')
    expect(calls).toBe(2)
    expect(engine.pigment).toBe(basePigment)
  })

  it('memoises the tip pigment per hex: same-colour tips share one Pigment object until the hex changes', () => {
    const bag = { count: 8, spread: 0.5, sizeJitter: 0.4 }
    let hex = RED_HEX
    const { engine, log } = makeEngine(photoBrush(bag), { source: () => hex })
    const s = makeStroke()
    stampOnce(engine, s)
    stampOnce(engine, s, 0.6)

    const reds = log.ink.slice()
    expect(reds).toHaveLength(bag.count * 2)
    const redObject = reds[0]!.pigment
    for (const r of reds) expect(r.pigment).toBe(redObject)

    // A different hex swaps the ONE-entry memo cell...
    hex = BLUE_HEX
    stampOnce(engine, s, 0.6)
    const blues = log.ink.slice(bag.count * 2)
    expect(blues).toHaveLength(bag.count)
    const blueObject = blues[0]!.pigment
    for (const b of blues) expect(b.pigment).toBe(blueObject)
    expect(blueObject).not.toBe(redObject)

    // ...so returning to red rebuilds an equal but distinct object (never a
    // growing map): every red tip of the third dab shares the rebuilt one.
    hex = RED_HEX
    stampOnce(engine, s, 0.6)
    const redsAgain = log.ink.slice(bag.count * 3)
    expect(redsAgain).toHaveLength(bag.count)
    for (const r of redsAgain) expect(r.pigment).not.toBe(redObject)
    for (const r of redsAgain) expect(r.pigment).toBe(redsAgain[0]!.pigment)
    expect(Array.from(redsAgain[0]!.pigment.coeffs)).toEqual(Array.from(redObject.coeffs))
  })

  it('runs the relief pass per tip with the tip pigment when Emboss is on', () => {
    const bag = { count: 4, spread: 0.5, sizeJitter: 0.4 }
    const { engine, log } = makeEngine(photoBrush(bag), { source: twoColourSource, emboss: 30 })
    stampOnce(engine, makeStroke())
    expect(log.relief).toHaveLength(4)
    const red = coeffsOf(RED_HEX)
    const blue = coeffsOf(BLUE_HEX)
    for (let i = 0; i < 4; i += 1) {
      expect(log.relief[i]!.x).toBe(log.ink[i]!.x)
      expect(log.relief[i]!.r).toBe(log.ink[i]!.r)
      expect(log.relief[i]!.coeffs).toEqual(log.ink[i]!.x < 0.5 ? red : blue)
    }
  })
})

// --- replay feed through the engine ----------------------------------------

describe('medium photo tips — the replay feed through the engine (261229-fu7)', () => {
  it('resolveTipColorFeed reproduces the live-source digest exactly', () => {
    const emitted: string[] = []
    const recordingSource: TipColorSource = (u) => {
      const hex = u < 0.5 ? RED_HEX : BLUE_HEX
      emitted.push(hex)
      return hex
    }
    const live = makeEngine(photoBrush(), { source: recordingSource })
    stampOnce(live.engine, makeStroke())
    expect(emitted).toHaveLength(PHOTO_BAG.count)

    const replay = makeEngine(photoBrush())
    // Log the replay feed's calls the same way the harness logs a live source,
    // so the digest compares the landing coordinates too.
    const feed = resolveTipColorFeed(emitted)
    replay.engine.setTipColorSource((u, v) => {
      replay.log.source.push({ u, v })
      return feed()
    })
    stampOnce(replay.engine, makeStroke())

    expect(digest(replay.log)).toBe(digest(live.log))
    expect(replay.log.ink.map((r) => r.coeffs)).toEqual(live.log.ink.map((r) => r.coeffs))
  })

  it('a short recorded series holds its last colour (never black)', () => {
    const { engine, log } = makeEngine(photoBrush({ count: 6, spread: 0.5, sizeJitter: 0.4 }))
    engine.setTipColorSource(resolveTipColorFeed([RED_HEX]))
    stampOnce(engine, makeStroke())
    expect(log.ink).toHaveLength(6)
    for (const tip of log.ink) {
      expect(tip.coeffs).toEqual(coeffsOf(RED_HEX))
    }
    // Never black: the black coefficients differ from every recorded tip.
    expect(log.ink.some((tip) => JSON.stringify(tip.coeffs) === JSON.stringify(coeffsOf('#000000')))).toBe(false)
  })

  it('a short series matches a full same-colour series, and differs from a two-colour series', () => {
    const single = makeEngine(photoBrush({ count: 6, spread: 0.5, sizeJitter: 0.4 }))
    single.engine.setTipColorSource(resolveTipColorFeed([RED_HEX]))
    stampOnce(single.engine, makeStroke())

    const fullRed = makeEngine(photoBrush({ count: 6, spread: 0.5, sizeJitter: 0.4 }))
    fullRed.engine.setTipColorSource(resolveTipColorFeed(Array.from({ length: 6 }, () => RED_HEX)))
    stampOnce(fullRed.engine, makeStroke())
    expect(digest(single.log)).toBe(digest(fullRed.log))

    const twoColour = makeEngine(photoBrush({ count: 6, spread: 0.5, sizeJitter: 0.4 }), {
      source: twoColourSource,
    })
    stampOnce(twoColour.engine, makeStroke())
    expect(digest(single.log)).not.toBe(digest(twoColour.log))
  })

  it('extra recorded entries are ignored: a longer series yields the same digest as the exact series', () => {
    const exact: string[] = []
    const live = makeEngine(photoBrush(), {
      source: (u) => {
        const hex = u < 0.5 ? RED_HEX : BLUE_HEX
        exact.push(hex)
        return hex
      },
    })
    stampOnce(live.engine, makeStroke())

    const longer = makeEngine(photoBrush())
    const feed = resolveTipColorFeed([...exact, '#00ff00', '#00ff00'])
    longer.engine.setTipColorSource((u, v) => {
      longer.log.source.push({ u, v })
      return feed()
    })
    stampOnce(longer.engine, makeStroke())
    expect(digest(longer.log)).toBe(digest(live.log))
  })

  it('setTipColorSource(null) clears the source: no further calls and the base pigment returns', () => {
    const { engine, log } = makeEngine(photoBrush({ count: 5, spread: 0.5, sizeJitter: 0.4 }), {
      source: twoColourSource,
    })
    const s = makeStroke()
    stampOnce(engine, s)
    expect(log.source).toHaveLength(5)

    engine.setTipColorSource(null)
    stampOnce(engine, s, 0.6)
    expect(log.source).toHaveLength(5)
    const second = log.ink.slice(5)
    expect(second).toHaveLength(5)
    for (const tip of second) {
      expect(tip.pigment).toBe(engine.pigment)
      expect(tip.coeffs).toEqual(Array.from(engine.pigment.coeffs))
    }
  })
})

// --- engine source pins -----------------------------------------------------

describe('medium photo tips — the engine source law (261229-fu7)', () => {
  it('declares the tip colour source fields and the setter beside setPigment', () => {
    expectContains(ENGINE, 'private tipColorSource: ((u: number, v: number) => string | null) | null = null;')
    expectContains(ENGINE, 'private tipPigmentHex: string | null = null;')
    expectContains(ENGINE, 'private tipPigment: Pigment | null = null;')
    expectContains(ENGINE, 'setTipColorSource(source: ((u: number, v: number) => string | null) | null): void {')
    expectContains(ENGINE, 'private tipPigmentFor(hex: string): Pigment {')
    expectContains(ENGINE, 'if (hex === this.tipPigmentHex && this.tipPigment !== null) return this.tipPigment;')
  })

  it('pins the projected-dab draw order: frame, then angle, radius, radius-size (three draws per tip)', () => {
    expectContains(ENGINE, 'const frame = s.azimuth ?? this.tipStrokeAngle;')
    expectContains(ENGINE, 'const a = frame + this.rng() * Math.PI * 2;')
    expectContains(ENGINE, 'const m = Math.sqrt(this.rng()) * photoTips.spread * dr;')
    expectContains(ENGINE, 'const tr = dr * (1 - photoTips.sizeJitter * this.rng());')
    expectContains(ENGINE, 'const aspect = this.dw / this.dh;')
    expectContains(ENGINE, 'x: dx + (Math.cos(a) * m) / aspect,')
  })

  it('pins the per-tip pigment swap with the try/finally restore and the colour-source call', () => {
    expectContains(ENGINE, 'const basePigment = this.pigment;')
    expectContains(ENGINE, 'this.pigment = basePigment;')
    expectContains(ENGINE, 'this.tipColorSource(tip.x, tip.y)')
    expectContains(ENGINE, 'this.pigment = this.tipPigmentFor(hex);')
    expectContains(ENGINE, 'this.carrierPass(tip.x, tip.y, tip.r, tip.angle, travel, travelPx, alongPx, contactPr)')
    expectContains(ENGINE, 'this.bristleInk(tip.x, tip.y, tip.r, tip.angle,')
    expectContains(ENGINE, 'this.bristleTouch(tip.x, tip.y, tip.r, tip.angle)')
  })

  it('pins the presence-gated jitter draws (rotation then opacity, only when present)', () => {
    expectContains(ENGINE, 'const rotU = photoTips.rotationJitter !== undefined ? this.rng() : 0;')
    expectContains(ENGINE, 'const opU = photoTips.opacityJitter !== undefined ? this.rng() : 0;')
    expectContains(ENGINE, 'const tipAngle = angle + (rotU - 0.5) * Math.PI * 2 * (photoTips.rotationJitter ?? 0);')
    expectContains(ENGINE, 'const tipBodyAlpha = bristleBodyAlpha * (1 - (photoTips.opacityJitter ?? 0) * opU);')
    expectContains(ENGINE, 'this.bristleInk(tip.x, tip.y, tip.r, tip.angle, tip.bodyAlpha,')
    expectContains(ENGINE, 'gl.uniform1f(p.u.uCoverTarget!, tip.bodyAlpha);')
  })

  it('grows the coverRect by the photo-tips spread reach (zero when the bag is absent)', () => {
    expectContains(
      ENGINE,
      'r * (1 + b.sizeJitter + b.scatter + (b.photoTips !== undefined ? b.photoTips.spread : 0))',
    )
  })

  it('hoists the bristle travel prelude once per dab and builds a single-tip list with zero rng when the bag is absent (or on a Cmd photo-print dab)', () => {
    // 2026-12-29 orb-2: a Cmd print press on the spray brush is a photoPrint
    // stroke — the print uses the ONE neutral tip (no scatter, no seeded draws).
    // quick 261230-suy: the ONE neutral tip is the spray Cmd print only —
    // a reveal+dab print stroke scatters like a brush stroke.
    expectContains(ENGINE, 'if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {')
    expectContains(
      ENGINE,
      'b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null',
    )
    expectContains(
      ENGINE,
      "if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;",
    )
    expectContains(ENGINE, 'tips.push({ x: dx, y: dy, r: dr, angle, bodyAlpha: bristleBodyAlpha });')
    expectContains(ENGINE, 'for (let k = 0; k < photoTips.count; k++) {')
    expectContains(ENGINE, 'tips.push({ x: dx + (Math.cos(a) * m) / aspect, y: dy + Math.sin(a) * m, r: tr, angle: tipAngle, bodyAlpha: tipBodyAlpha, depositScale: tipDepositScale });')
    // bristleTravel + the tipOffset gate run before the tip loop.
    const prelude = ENGINE.indexOf('if (!this.tipOffsetDabAllowed(s, t.travelPx)) return;')
    const loop = ENGINE.indexOf('for (let k = 0; k < photoTips.count; k++) {')
    expect(prelude).toBeGreaterThanOrEqual(0)
    expect(loop).toBeGreaterThan(prelude)
  })

  it('pins the watercolor deposit scale and the spray-only Cmd marker (quick 261230-jsj)', () => {
    expectContains(ENGINE, 'const tipDepositScale = 1 - (photoTips.opacityJitter ?? 0) * opU;')
    expectContains(ENGINE, 'depositScale?: number')
    expectContains(ENGINE, 'const tipScale = tip.depositScale ?? 1;')
    expectContains(ENGINE, 'const tipAmount = bristle ? amount : amount * tipScale;')
    expectContains(ENGINE, 'const tipCoverDensity = coverDensity * tipScale;')
    expectContains(ENGINE, 'const c0 = [c[0] * tipAmount, c[1] * tipAmount, c[2] * tipAmount, c[3] * tipAmount];')
    expectContains(ENGINE, 'const c1 = [c[4] * tipAmount, c[5] * tipAmount, c[6] * tipAmount, scatteringDeposit(P.body, tipAmount)];')
    expectContains(ENGINE, 'this.coverPass(tip.x, tip.y, tip.r, tip.angle, coverAmount, tipCoverDensity, coverRelief, dryness, grainThr);')
    expectContains(ENGINE, 'else if (coverAmount > 0) this.coverageDeposit(tip.x, tip.y, tip.r, tip.angle, coverAmount, tipCoverDensity, c, c1[3]!, dryness, grainThr);')
    expectContains(ENGINE, 'private photoSprayArmed = false;')
    expectContains(ENGINE, 'setPhotoSprayArmed(armed: boolean): void {')
    expectContains(ENGINE, 'this.photoSprayArmed = armed;')
    expectContains(ENGINE, "if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint';")
  })
})

// --- the dab brush: projected multi-tip dab with the normal colour (261230-jsj)

describe('quick 261230-jsj dab brush — the projected dab with the normal colour', () => {
  it('runs the watercolor non-bristle arm per tip with the normal pigment and no tip source (live == replay feed)', () => {
    const live = makeEngine(watercolorBrush())
    stampOnce(live.engine, makeStroke())
    // One wet record per tip, scattered (distinct x).
    expect(live.log.wet).toHaveLength(PHOTO_BAG.count)
    expect(new Set(live.log.wet.map((tip) => tip.x)).size).toBe(PHOTO_BAG.count)
    const base = coeffsOf(BASE_COLOR)
    for (const tip of live.log.wet) expect(tip.coeffs).toEqual(base)

    // A constant base-colour source paints the same tips (no source == base pigment).
    const constant = makeEngine(watercolorBrush(), { source: () => BASE_COLOR })
    stampOnce(constant.engine, makeStroke())
    // The recorded repeated base-colour feed replays the live stroke identically.
    const replay = makeEngine(watercolorBrush())
    replay.engine.setTipColorSource(resolveTipColorFeed(Array(PHOTO_BAG.count).fill(BASE_COLOR)))
    stampOnce(replay.engine, makeStroke())

    const liveWet = live.log.wet.map(recordDigest)
    expect(constant.log.wet.map(recordDigest)).toEqual(liveWet)
    expect(replay.log.wet.map(recordDigest)).toEqual(liveWet)
  })

  it('body 85 cover arm: opacityJitter scales the per-tip cover density and deposit scatter by (1 - opU)', () => {
    interface CoverCall {
      x: number
      y: number
      r: number
      angle: number
      amount: number
      density: number
      relief: number
    }
    interface DepositCall {
      x: number
      y: number
      r: number
      angle: number
      amount: number
      density: number
      coeffs: Float32Array
      scatter: number
    }
    const runCover = (bag: PhotoTipsBag) => {
      const { engine } = makeEngine(watercolorBrush(bag), { body: 85 })
      const covers: CoverCall[] = []
      const deposits: DepositCall[] = []
      engine.coverPass = (...args: unknown[]) => {
        const [x, y, r, angle, amount, density, relief] = args as [
          number, number, number, number, number, number, number,
        ]
        covers.push({ x, y, r, angle, amount, density, relief })
      }
      engine.coverageDeposit = (...args: unknown[]) => {
        const [x, y, r, angle, amount, density, coeffs, scatter] = args as [
          number, number, number, number, number, number, Float32Array, number,
        ]
        deposits.push({ x, y, r, angle, amount, density, coeffs, scatter })
      }
      stampOnce(engine, makeStroke())
      return { covers, deposits }
    }

    const control = runCover({ ...PHOTO_BAG, rotationJitter: 0, opacityJitter: 0 })
    const jittered = runCover({ ...PHOTO_BAG, rotationJitter: 0, opacityJitter: 1 })
    expect(control.covers).toHaveLength(PHOTO_BAG.count)
    expect(control.deposits).toHaveLength(PHOTO_BAG.count)
    expect(jittered.covers).toHaveLength(PHOTO_BAG.count)
    expect(jittered.deposits).toHaveLength(PHOTO_BAG.count)

    // Same seed, same 5-draw stream -> identical tip geometry.
    for (let i = 0; i < PHOTO_BAG.count; i += 1) {
      expect(jittered.covers[i]!.x).toBe(control.covers[i]!.x)
      expect(jittered.covers[i]!.y).toBe(control.covers[i]!.y)
      expect(jittered.covers[i]!.r).toBe(control.covers[i]!.r)
      expect(jittered.covers[i]!.angle).toBe(control.covers[i]!.angle)
      expect(jittered.deposits[i]!.x).toBe(control.deposits[i]!.x)
      expect(jittered.deposits[i]!.r).toBe(control.deposits[i]!.r)
      expect(jittered.deposits[i]!.angle).toBe(control.deposits[i]!.angle)
    }

    // The opacityJitter: 0 control keeps every tip's density equal (scale 1).
    for (const call of control.covers) expect(call.density).toBe(control.covers[0]!.density)
    for (const call of control.deposits) expect(call.density).toBe(control.deposits[0]!.density)

    // opU is the 5th seeded draw of each tip (a, m, tr, rotU, opU).
    const draws = seeded(RNG_SEED)
    const opUs: number[] = []
    for (let k = 0; k < PHOTO_BAG.count; k += 1) {
      draws()
      draws()
      draws()
      draws()
      opUs.push(draws())
    }
    let differs = 0
    for (let i = 0; i < PHOTO_BAG.count; i += 1) {
      const scale = 1 - opUs[i]!
      expect(jittered.covers[i]!.density).toBeCloseTo(control.covers[i]!.density * scale, 12)
      expect(jittered.deposits[i]!.density).toBeCloseTo(control.deposits[i]!.density * scale, 12)
      expect(jittered.deposits[i]!.scatter).toBeCloseTo(control.deposits[i]!.scatter * scale, 12)
      if (Math.abs(scale - 1) > 1e-9) differs += 1
    }
    expect(differs).toBeGreaterThan(0)
  })

  it('body 0 brushInk arm: the 3-field bag keeps scale 1 and opacityJitter scales each tip c0/c1 by (1 - opU)', () => {
    interface InkCall {
      x: number
      y: number
      r: number
      angle: number
      c0: number[]
      c1: number[]
    }
    const runInk = (bag: PhotoTipsBag) => {
      const { engine } = makeEngine(watercolorBrush(bag))
      const ink: InkCall[] = []
      engine.brushInk = (...args: unknown[]) => {
        const [x, y, r, angle, c0, c1] = args as [
          number, number, number, number, number[], number[],
        ]
        ink.push({ x, y, r, angle, c0: [...c0], c1: [...c1] })
      }
      stampOnce(engine, makeStroke())
      return ink
    }

    // A 3-field bag: depositScale is 1 on every tip.
    const threeField = runInk(PHOTO_BAG)
    expect(threeField).toHaveLength(PHOTO_BAG.count)
    for (const call of threeField) {
      expect(call.c0[0]).toBe(threeField[0]!.c0[0])
      expect(call.c1[3]).toBe(threeField[0]!.c1[3])
    }

    const control = runInk({ ...PHOTO_BAG, rotationJitter: 0, opacityJitter: 0 })
    const jittered = runInk({ ...PHOTO_BAG, rotationJitter: 0, opacityJitter: 1 })
    const draws = seeded(RNG_SEED)
    const opUs: number[] = []
    for (let k = 0; k < PHOTO_BAG.count; k += 1) {
      draws()
      draws()
      draws()
      draws()
      opUs.push(draws())
    }
    for (let i = 0; i < PHOTO_BAG.count; i += 1) {
      // Same 5-draw stream -> the tip geometry is untouched by the deposit scale.
      expect(jittered[i]!.x).toBe(control[i]!.x)
      expect(jittered[i]!.y).toBe(control[i]!.y)
      expect(jittered[i]!.r).toBe(control[i]!.r)
      expect(jittered[i]!.angle).toBe(control[i]!.angle)
      const scale = 1 - opUs[i]!
      expect(jittered[i]!.c0[0]).toBeCloseTo(control[i]!.c0[0]! * scale, 12)
      expect(jittered[i]!.c1[3]).toBeCloseTo(control[i]!.c1[3]! * scale, 12)
    }
  })
})

// --- Pen 1B photo reveal + reveal+dab scatter (quick 261230-suy) ------------

describe('quick 261230-suy — the print scatters with a bag', () => {
  it('a Pen 1B photoPrint stroke passes the guard when a photo base is bound and paints', () => {
    const bound = makeEngine(penBrush(), { photoBase: true })
    stampOnce(bound.engine, makeStroke({ tool: 'photoPrint' }))
    expect(bound.log.ink.length).toBeGreaterThan(0)
    // No photo base → the guard breaks before any bristle state is seeded.
    const unbound = makeEngine(penBrush(), { photoBase: false })
    stampOnce(unbound.engine, makeStroke({ tool: 'photoPrint' }))
    expect(unbound.log.ink).toHaveLength(0)
    expect(unbound.log.carrier).toHaveLength(0)
    expect(unbound.log.beginBristles).toHaveLength(0)
  })

  it('a print stroke with a bag scatters count tips and calls the tip colour source once per tip', () => {
    const bag = { count: 8, spread: 0.5, sizeJitter: 0.4 }
    const { engine, log, rngCalls } = makeEngine(penBrush(bag), { photoBase: true, source: twoColourSource })
    stampOnce(engine, makeStroke({ tool: 'photoPrint' }))
    expect(log.source).toHaveLength(bag.count)
    expect(log.ink).toHaveLength(bag.count)
    expect(log.carrier).toHaveLength(bag.count)
    expect(rngCalls()).toBeGreaterThan(0)
    const red = coeffsOf(RED_HEX)
    const blue = coeffsOf(BLUE_HEX)
    let left = 0
    let right = 0
    for (let i = 0; i < log.ink.length; i += 1) {
      const tip = log.ink[i]!
      // The source is called at the tip's own landing position.
      expect(log.source[i]!.u).toBe(tip.x)
      expect(log.source[i]!.v).toBe(tip.y)
      if (tip.x < 0.5) left += 1
      else right += 1
      expect(tip.coeffs).toEqual(tip.x < 0.5 ? red : blue)
    }
    // Tip pigments take both hexes (fixture guard: tips landed on both sides).
    expect(left).toBeGreaterThan(0)
    expect(right).toBeGreaterThan(0)
  })

  it('sprayCmdPrint keeps the ONE neutral tip and never calls the source', () => {
    const cmd = makeEngine(penBrush(PHOTO_BAG), { photoBase: true, source: twoColourSource })
    stampOnce(cmd.engine, makeStroke({ tool: 'photoPrint', sprayCmdPrint: true }))
    expect(cmd.log.ink).toHaveLength(1)
    expect(cmd.log.source).toHaveLength(0)
    expect(cmd.rngCalls()).toBe(0)
    // Equal to the bag-less print: the spray Cmd print ignores a bound bag.
    const bagless = makeEngine(penBrush(), { photoBase: true, source: twoColourSource })
    stampOnce(bagless.engine, makeStroke({ tool: 'photoPrint' }))
    expect(digest(cmd.log)).toBe(digest(bagless.log))
  })

  it('a print stroke without the bag stays the single neutral tip', () => {
    const { engine, log, rngCalls } = makeEngine(penBrush(), { photoBase: true, source: twoColourSource })
    stampOnce(engine, makeStroke({ tool: 'photoPrint' }))
    expect(log.ink).toHaveLength(1)
    expect(log.carrier).toHaveLength(1)
    expect(log.source).toHaveLength(0)
    expect(rngCalls()).toBe(0)
  })
})
