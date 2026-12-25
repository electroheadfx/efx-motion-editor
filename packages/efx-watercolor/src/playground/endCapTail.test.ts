// ============================================================
//  endCapTail — debug session end-cap-du-brush (2026-12-25, cycle 5).
//
//  The brush end cap: a pen lift whose pressure collapses while the hand
//  keeps travelling used to paint a narrow constant-width tail (or a taper)
//  to the end — the artist's defect (UAT #1-#5). The ruling for cycle 5:
//  "I prefer you end cap like the cap start" — the end keeps the BODY width.
//
//  The law (Engine.processInput + helpers):
//    - TAIL THRESHOLD: a non-first bristle (brush) sample whose would-be
//      footprint radius falls below BRISTLE_END_CAP_FULL_FRAC (0.9) of the
//      body radius (the max radius over the bounded history s.endRadii) is
//      an END-CAP TAIL sample and is HELD in s.tailSamples — not stamped.
//    - RECOVERY: a later full-width sample replays the held tail exactly as
//      it would have been processed (own pressures, own timestamps, same
//      order), then processes the new sample — the body is unchanged.
//    - ENDING: if the stroke ends holding a tail, the tail replays with the
//      pen pressure PINNED to the anchor pressure (s.pr — the last processed
//      body pressure), so the stroke keeps the body width along the recorded
//      tail geometry; the shipped ending block then closes it like the start
//      cap (held look-ahead flush PLAIN, then catch-up dabs carry uEndCap).
//    - TAIL BUDGET: a tail held past BRISTLE_END_CAP_TAIL_MAX (96) samples
//      without recovery is not a lift — the body radius re-baselines to the
//      tail and the held samples replay as they were (own pressures).
//
//  Pinned here through the SHIPPED processInput on a prototype engine (no
//  WebGL2; `stampScripted` replaced by a recorder that reads `radius()`
//  exactly like `stamp()` does).
// ============================================================

import { describe, expect, it } from 'vitest'
import {
  BRISTLE_END_CAP_FULL_FRAC,
  BRISTLE_END_CAP_TAIL_MAX,
  DEFAULT_SOLID_TUNING,
  SOLID_TIP_TEXTURE_ID,
  type SolidTuning,
} from './bristles'
import { BRUSH_PRESETS, buildBrush, type Brush } from './brushes'
import { WatercolorEngine } from './Engine'
import { toEngineParams } from './params'

const H = 1080
const SIZE_PX = 40
const PRESSURE_SIZE = 200
/** A fast pen stroke whose lift pressure collapses (the artist's repro). */
const PRESSURES = [0.55, 0.7, 0.78, 0.8, 0.8, 0.8, 0.79, 0.6, 0.25, 0.05]
/** processInput's light pen smoothing (k for pointerType 'pen'). */
const PEN_SMOOTH = 0.65

/** The app's px-size → canonical-size mapping (aquarelleBrushSize). */
function canonicalForDiameter(d: number, full: number, h: number): number {
  const base = full * 0.8
  const mult = d / 2 / h / base
  const scale = 0.5 + Math.log(mult) / Math.log(3) / 2
  return scale <= 1 ? scale * 32 : 80 + ((scale - 1) / (2.04795 - 1)) * (800 - 80)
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

interface Rec {
  x: number
  y: number
  rPx: number
  endCap: boolean
  fromFlush: boolean
}

interface StrokeLike {
  pointerId: number
  pointerType: string
  tool: 'brush'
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
  replaceSpeed: number
  replaceDrive: number
  carry: number
  travelled: number
  moved: boolean
  dx: number
  dy: number
  angle: number
  azimuth: number | null
  tiltX: number
  tiltY: number
  widthFrom: number
  widthTo: number
  pigFrom: null
  pigTo: null
  smoothRelief: boolean
  levelRadiusPx: number
  directLevel: boolean
  tipHeading: { angle: number; accX: number; accY: number }
  tipStableCurvature: number
  endRadii?: number[]
  tailSamples?: Sample[]
}

interface EngineInternals {
  dw: number
  dh: number
  workingHeight: number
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
  queue: Sample[]
  stroke: StrokeLike | null
  callbacks: Record<string, never>
  records: Rec[]
  g: { program: (source: string) => unknown }
  radius: (tool: StrokeLike['tool'], pr: number, speed: number, widthFactor?: number) => number
  processInput: (dt: number) => void
  holdTailSample: (s: StrokeLike, q: Sample) => boolean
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
  flushHeldDabs: (s: StrokeLike, mode?: string) => void
  commitLayer: (s: StrokeLike) => void
  restoreStrokePigment: () => void
}

const SOLID: Brush = {
  ...buildBrush(BRUSH_PRESETS.find((p) => p.id === 'bristle-solid')!),
  textureId: SOLID_TIP_TEXTURE_ID,
}

function makeEngine(sizePx = SIZE_PX, pressureSize = PRESSURE_SIZE): EngineInternals {
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineInternals
  engine.dw = H
  engine.dh = H
  engine.workingHeight = H
  engine.params = {
    size: toEngineParams({ size: canonicalForDiameter(sizePx, SOLID.size[1], H) }).size!,
  }
  engine.brush = SOLID
  engine.solidTuning = { ...DEFAULT_SOLID_TUNING, pressureSize }
  engine.scriptScale = 1
  engine.lastDir = [1, 0]
  engine.lastAngle = 0
  engine.tipStrokeAngle = 0
  engine.tipCurvature = 0
  engine.tipCornerFade = 0
  engine.tipFrameExact = false
  engine.bristleEndCap = false
  engine.queue = []
  engine.stroke = null
  engine.callbacks = {}
  engine.records = []
  // The look-ahead warm and the surface lifecycle are WebGL-side; the
  // recorder drives the dab law only.
  engine.g = { program: () => ({ u: {}, bind: () => {} }) }
  engine.commitLayer = () => undefined
  engine.restoreStrokePigment = () => undefined
  engine.stampScripted = (s, x, y, pr, _vx, _vy, _moving, _dt, widthFactor) => {
    // The same two reads `stamp()` makes for a brush dab: the footprint
    // radius, and the end-cap flag every consumer receives.
    const r = engine.radius(s.tool, pr, s.speed, widthFactor)
    engine.records.push({
      x,
      y,
      rPx: r * H,
      endCap: engine.bristleEndCap,
      fromFlush: false,
    })
  }
  const origFlush = engine.flushHeldDabs
  engine.flushHeldDabs = (s: StrokeLike, mode?: string) => {
    const before = engine.records.length
    origFlush.call(engine, s, mode)
    for (let i = before; i < engine.records.length; i += 1) engine.records[i]!.fromFlush = true
  }
  return engine
}

function makeStroke(pointerId: number): StrokeLike {
  return {
    pointerId,
    pointerType: 'pen',
    tool: 'brush',
    started: false,
    ending: false,
    x: 0,
    y: 0,
    cx: 0,
    cy: 0,
    pr: 0,
    t: 0,
    speed: 0,
    simPressure: 0.45,
    sizePr: 0,
    replaceSpeed: 0,
    replaceDrive: 0,
    carry: 0,
    travelled: 0,
    moved: false,
    dx: 1,
    dy: 0,
    angle: 0,
    azimuth: null,
    tiltX: 0,
    tiltY: 0,
    widthFrom: 1,
    widthTo: 1,
    pigFrom: null,
    pigTo: null,
    smoothRelief: false,
    levelRadiusPx: 0,
    directLevel: false,
    tipHeading: { angle: Number.NaN, accX: 0, accY: 0 },
    tipStableCurvature: 0,
  }
}

function sampleStream(): Array<{ x: number; y: number; p: number; t: number }> {
  const out: Array<{ x: number; y: number; p: number; t: number }> = []
  let t = 1000
  let x = 0.2
  for (let i = 0; i < PRESSURES.length; i += 1) {
    out.push({ x, y: 0.5, p: PRESSURES[i]!, t })
    x += 0.03
    t += 8
  }
  return out
}

function queueSample(engine: EngineInternals, q: { x: number; y: number; p: number; t: number }): void {
  engine.queue.push({ x: q.x, y: q.y, p: q.p, t: q.t, tx: 0, ty: 0, w: 1 })
}

/** The footprint radius (px) a sample at real pressure `p` gets at rest. */
function restRadiusPx(p: number, sizePx = SIZE_PX, pressureSize = PRESSURE_SIZE): number {
  const engine = makeEngine(sizePx, pressureSize)
  const s = makeStroke(-1)
  s.sizePr = p
  engine.stroke = s
  return engine.radius('brush', p, 0, 1) * H
}

/** Smoothed sample x positions of the synthetic stream (aspect 1, y const). */
function smoothedXs(): number[] {
  const xs = [0.2]
  for (let i = 1; i < PRESSURES.length; i += 1) {
    const raw = 0.2 + 0.03 * i
    xs.push(xs[i - 1]! + (raw - xs[i - 1]!) * PEN_SMOOTH)
  }
  return xs
}

/** Live pointer, with the ending tick's additions split off the body. */
function driveLiveSplit(batch = 2): { engine: EngineInternals; s: StrokeLike; body: Rec[]; added: Rec[] } {
  const engine = makeEngine()
  const s = makeStroke(7)
  engine.stroke = s
  const samples = sampleStream()
  for (let i = 0; i < samples.length; i += batch) {
    for (const q of samples.slice(i, i + batch)) queueSample(engine, q)
    engine.processInput(1 / 60)
  }
  const body = engine.records.slice()
  s.ending = true
  engine.processInput(1 / 60)
  return { engine, s, body, added: engine.records.slice(body.length) }
}

/** Scripted feed (the bake/replay), with the ending tick's additions split. */
function driveScriptedSplit(): { engine: EngineInternals; s: StrokeLike; body: Rec[]; added: Rec[] } {
  const engine = makeEngine()
  const s = makeStroke(-1)
  engine.stroke = s
  for (const q of sampleStream()) {
    queueSample(engine, q)
    engine.processInput(1 / 60)
  }
  const body = engine.records.slice()
  s.ending = true
  engine.processInput(1 / 60)
  return { engine, s, body, added: engine.records.slice(body.length) }
}

/* ------------------------------------------------------------------ */
/* Brush size 1 px / Max size 50 px — the UAT #3 geometry (2026-12-24) */
/* ------------------------------------------------------------------ */

const TINY_SIZE_PX = 1
const TINY_PRESSURE_SIZE = 50
/** The fast pen-lift pressure collapse (screenshot #3): p 0.8 -> 0.02 over
 *  12 samples while the pen keeps travelling (raw x step 0.06). */
const COLLAPSE_PRESSURES = [0.8, 0.7, 0.55, 0.4, 0.3, 0.22, 0.16, 0.12, 0.09, 0.06, 0.04, 0.02]

interface Q {
  x: number
  y: number
  p: number
  t: number
}

interface Pt {
  x: number
  y: number
}

/** The artist's repro: a p=0.8 body (raw x step 0.02), then a FAST lift
 *  whose pressure collapses while the pen keeps travelling. `curveY` drifts
 *  the collapse tail downward per sample (a curved tail). */
function fastReleaseStream(curveY = 0): Q[] {
  const out: Q[] = []
  let t = 1000
  let x = 0.15
  for (let i = 0; i < 10; i += 1) {
    out.push({ x, y: 0.5, p: 0.8, t })
    x += 0.02
    t += 8
  }
  for (let j = 0; j < COLLAPSE_PRESSURES.length; j += 1) {
    out.push({ x, y: 0.5 + curveY * (j + 1), p: COLLAPSE_PRESSURES[j]!, t })
    x += 0.06
    t += 8
  }
  return out
}

/** An abrupt lift: the pressure jumps straight to a hairline (p = 0.03) in
 *  one sample and the pen keeps travelling — a constant-width hairline tail. */
function abruptTailStream(): Q[] {
  const out: Q[] = []
  let t = 1000
  let x = 0.15
  for (let i = 0; i < 10; i += 1) {
    out.push({ x, y: 0.5, p: 0.8, t })
    x += 0.02
    t += 8
  }
  for (let j = 0; j < 10; j += 1) {
    out.push({ x, y: 0.5, p: 0.03, t })
    x += 0.06
    t += 8
  }
  return out
}

/** Live pointer feed for an arbitrary stream (pen smoothing, batches of 2). */
function driveLiveStream(engine: EngineInternals, stream: Q[]): { s: StrokeLike; body: Rec[]; added: Rec[] } {
  const s = makeStroke(7)
  engine.stroke = s
  for (let i = 0; i < stream.length; i += 2) {
    for (const q of stream.slice(i, i + 2)) queueSample(engine, q)
    engine.processInput(1 / 60)
  }
  const body = engine.records.slice()
  s.ending = true
  engine.processInput(1 / 60)
  return { s, body, added: engine.records.slice(body.length) }
}

/** Scripted feed (the bake/replay): one sample per engine tick, then the end. */
function driveScriptedStream(engine: EngineInternals, stream: Q[]): { s: StrokeLike; body: Rec[]; added: Rec[] } {
  const s = makeStroke(-1)
  engine.stroke = s
  for (const q of stream) {
    queueSample(engine, q)
    engine.processInput(1 / 60)
  }
  const body = engine.records.slice()
  s.ending = true
  engine.processInput(1 / 60)
  return { s, body, added: engine.records.slice(body.length) }
}

/** The smoothed sample polyline processInput consumes (pen smoothing). */
function smoothedPath(stream: Q[]): Pt[] {
  const out: Pt[] = [{ x: stream[0]!.x, y: stream[0]!.y }]
  for (let i = 1; i < stream.length; i += 1) {
    const prev = out[i - 1]!
    out.push({
      x: prev.x + (stream[i]!.x - prev.x) * PEN_SMOOTH,
      y: prev.y + (stream[i]!.y - prev.y) * PEN_SMOOTH,
    })
  }
  return out
}

/** The footprint radius (px) a sample at pressure p gets at Brush size 1 /
 *  Max size 50 (Solid Bristle: speedThin 0, so the radius is pressure-only). */
function tinyRadiusPx(p: number): number {
  return restRadiusPx(p, TINY_SIZE_PX, TINY_PRESSURE_SIZE)
}

interface Projected {
  dist: number
  arc: number
}

/** Project a point onto the smoothed polyline from `from` to the last sample,
 *  continuing along the last non-degenerate segment's direction. `arc` is
 *  measured from the `from` sample. */
function projectOnPath(path: Pt[], from: number, px: number, py: number): Projected {
  const arcs: number[] = [0]
  for (let i = from + 1; i < path.length; i += 1) {
    const a = path[i - 1]!
    const b = path[i]!
    arcs.push(arcs[arcs.length - 1]! + Math.hypot(b.x - a.x, b.y - a.y))
  }
  let best: Projected = { dist: Infinity, arc: 0 }
  for (let i = from; i < path.length - 1; i += 1) {
    const a = path[i]!
    const b = path[i + 1]!
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy)
    if (len <= 1e-12) continue
    const t = Math.min(1, Math.max(0, ((px - a.x) * dx + (py - a.y) * dy) / (len * len)))
    const qx = a.x + dx * t
    const qy = a.y + dy * t
    const dist = Math.hypot(px - qx, py - qy)
    if (dist < best.dist) best = { dist, arc: arcs[i - from]! + len * t }
  }
  let dirX = 0
  let dirY = 0
  for (let i = path.length - 1; i > from; i -= 1) {
    const dx = path[i]!.x - path[i - 1]!.x
    const dy = path[i]!.y - path[i - 1]!.y
    const len = Math.hypot(dx, dy)
    if (len > 1e-9) {
      dirX = dx / len
      dirY = dy / len
      break
    }
  }
  const end = path[path.length - 1]!
  const e = (px - end.x) * dirX + (py - end.y) * dirY
  if (e > 0) {
    const dist = Math.hypot(px - (end.x + dirX * e), py - (end.y + dirY * e))
    if (dist < best.dist) best = { dist, arc: arcs[arcs.length - 1]! + e }
  }
  return best
}

/* ------------------------------------------------------------------ */
/*  Test helpers                                                       */
/* ------------------------------------------------------------------ */

interface TickRun {
  engine: EngineInternals
  s: StrokeLike
  lens: number[]
  tails: number[]
  cxs: number[]
}

/** Feed a stream one sample per engine tick (live pen, pointerId 7). `hold`
 *  false disables the end-cap hold law — the baseline reference run. */
function onePerTick(stream: Q[], hold = true): TickRun {
  const engine = makeEngine()
  if (!hold) engine.holdTailSample = () => false
  const s = makeStroke(7)
  engine.stroke = s
  const lens: number[] = []
  const tails: number[] = []
  const cxs: number[] = []
  for (const q of stream) {
    queueSample(engine, q)
    engine.processInput(1 / 60)
    lens.push(engine.records.length)
    tails.push(s.tailSamples?.length ?? 0)
    cxs.push(s.cx)
  }
  return { engine, s, lens, tails, cxs }
}

/** The ending tick: the records it added. */
function endStroke(engine: EngineInternals, s: StrokeLike): Rec[] {
  const before = engine.records.length
  s.ending = true
  engine.processInput(1 / 60)
  return engine.records.slice(before)
}

/** Body at p 0.8, a three-sample dip (p 0.5 — held as an end-cap tail), then
 *  a full-width recovery sample (p 0.8). The ending tick follows. */
function recoveryStream(): Q[] {
  const out: Q[] = []
  let t = 1000
  let x = 0.2
  for (let i = 0; i < 6; i += 1) {
    out.push({ x, y: 0.5, p: 0.8, t })
    x += 0.03
    t += 8
  }
  for (let j = 0; j < 3; j += 1) {
    out.push({ x, y: 0.5, p: 0.5, t })
    x += 0.03
    t += 8
  }
  out.push({ x, y: 0.5, p: 0.8, t })
  return out
}

/** The three UAT #3 streams and their ending-tick dab structure (flush look-
 *  ahead dabs, pinned tail dabs, capped dabs). */
const TINY_CASES: Array<{ name: string; stream: Q[]; flush: number; tail: number; cap: number; endY?: number }> = [
  { name: 'straight', stream: fastReleaseStream(), flush: 16, tail: 278, cap: 14 },
  { name: 'curved', stream: fastReleaseStream(0.015), flush: 16, tail: 288, cap: 14, endY: 0.6 },
  { name: 'abrupt', stream: abruptTailStream(), flush: 16, tail: 233, cap: 14 },
]

describe('end-cap tail (cycle 5): the end keeps the body width', () => {
  it('live: the held tail replays pinned to the body anchor and the end caps at body width', () => {
    const { s, body, added } = driveLiveSplit()
    const rBodyPx = restRadiusPx(0.8)
    const rAnchorPx = restRadiusPx(0.79)
    const rFull = rBodyPx * BRISTLE_END_CAP_FULL_FRAC
    expect(rBodyPx).toBeCloseTo(100, 6)
    expect(rAnchorPx).toBeCloseTo(99, 6)
    expect(rFull).toBeCloseTo(90, 6)
    expect(body.length).toBe(4)
    // 20 ending-tick dabs: 10 held look-ahead flushed plain, 9 pinned tail, 1 cap
    expect(added.length).toBe(20)
    const flush = added.slice(0, 10)
    const tail = added.slice(10, 19)
    const cap = added.slice(19)
    expect(flush.every((d) => d.fromFlush)).toBe(true)
    expect(flush.filter((d) => Math.abs(d.rPx - 100) < 0.5).length).toBe(8)
    expect(flush.filter((d) => Math.abs(d.rPx - 99) < 0.5).length).toBe(2)
    expect(tail.every((d) => !d.fromFlush && !d.endCap)).toBe(true)
    // the tail samples (p 0.6, 0.25, 0.05 → 80, 45, 25 px) were pinned to the
    // anchor pressure 0.79 → 99 px, never their own collapsing radii
    for (const d of [...tail, ...cap]) expect(d.rPx).toBeCloseTo(99, 1)
    expect(cap.length).toBe(1)
    expect(cap[0]!.endCap).toBe(true)
    // the collapse pressure never paints: no dab after the anchor is below
    // the full-width threshold
    const anchorX = smoothedXs()[6]!
    for (const d of [...body, ...added]) {
      if (d.x > anchorX) expect(d.rPx).toBeGreaterThanOrEqual(rFull)
    }
    expect(Math.min(...tail.map((d) => d.rPx))).toBeGreaterThan(rFull)
    expect(s.tailSamples?.length ?? 0).toBe(0)
    expect(s.endRadii?.length).toBe(10) // 7 processed + 3 pinned tail replays
    expect(s.pr).toBeCloseTo(0.79, 10)
    expect(s.cx).toBeCloseTo(0.45384742702185565, 9)
    const last = added[added.length - 1]!
    expect(last.endCap).toBe(true)
    expect(Math.hypot(last.x - s.cx, last.y - s.cy)).toBeLessThan(0.012) // one dab step from the end
    expect(body.every((d) => !d.endCap)).toBe(true)
  })

  it('body before the ending is unchanged: a stream truncated at the anchor stamps the same dabs', () => {
    const { body } = driveLiveSplit()
    expect(body.length).toBe(4)
    const engine = makeEngine()
    const s = makeStroke(7)
    engine.stroke = s
    const samples = sampleStream()
    // the first 7 samples — through the anchor pressure 0.79 — are the body
    for (let i = 0; i < 7; i += 2) {
      for (const q of samples.slice(i, Math.min(i + 2, 7))) queueSample(engine, q)
      engine.processInput(1 / 60)
    }
    expect(engine.records).toEqual(body)
    expect(s.tailSamples?.length ?? 0).toBe(0)
    // the three collapsing samples (p 0.6, 0.25, 0.05) are held — not stamped
    for (let i = 7; i < 10; i += 2) {
      for (const q of samples.slice(i, Math.min(i + 2, 10))) queueSample(engine, q)
      engine.processInput(1 / 60)
    }
    expect(engine.records).toEqual(body)
    expect(s.tailSamples?.length).toBe(3)
  })

  it('recovery replays the held tail exactly: the body is byte-identical to a run that never held', () => {
    const stream = recoveryStream()
    const held = onePerTick(stream)
    const base = onePerTick(stream, false)
    const bodyLen = held.lens[5]!
    // the dip samples (stream indices 6, 7, 8) are deferred — never stamped on
    // arrival; the pointer position stays frozen at the last body sample
    expect(held.tails.slice(6, 9)).toEqual([1, 2, 3])
    expect(held.lens.slice(6, 9)).toEqual([bodyLen, bodyLen, bodyLen])
    expect(held.cxs[8]).toBe(held.cxs[5])
    // the baseline (hold law disabled) processed them inline
    expect(base.cxs[8]).toBeGreaterThan(base.cxs[5]!)
    // the recovery sample (index 9, p 0.8) flushes the tail, then processes itself
    expect(held.tails[9]).toBe(0)
    expect(held.lens[9]).toBe(base.lens[9])
    expect(held.engine.records).toEqual(base.engine.records)
    // the ending is the same too
    const heldEnd = endStroke(held.engine, held.s)
    const baseEnd = endStroke(base.engine, base.s)
    expect(heldEnd).toEqual(baseEnd)
    expect(held.engine.records).toEqual(base.engine.records)
  })

  it('a gentle light ending holds only the sub-threshold sample, pinned to the anchor', () => {
    const engine = makeEngine()
    const s = makeStroke(7)
    engine.stroke = s
    const lens: number[] = []
    for (let i = 0; i < 12; i += 1) {
      queueSample(engine, { x: 0.2 + 0.05 * i, y: 0.5, p: 0.8 - 0.01 * i, t: 1000 + 8 * i })
      engine.processInput(1 / 60)
      lens.push(engine.records.length)
    }
    // i 0..10 (p >= 0.7 → r >= 90 px = 0.9 × rBody) passed inline; i 11
    // (p 0.69 → 89 px) is the only held sample
    expect(restRadiusPx(0.7)).toBeCloseTo(90, 6)
    expect(restRadiusPx(0.69)).toBeCloseTo(89, 6)
    expect(s.tailSamples?.length).toBe(1)
    expect(lens[11]).toBe(lens[10])
    const bodyLen = engine.records.length
    s.ending = true
    engine.processInput(1 / 60)
    const added = engine.records.slice(bodyLen)
    expect(added.length).toBe(21)
    const flush = added.slice(0, 14)
    const tail = added.slice(14, 19)
    const cap = added.slice(19)
    expect(flush.every((d) => d.fromFlush)).toBe(true)
    expect(tail.every((d) => !d.fromFlush && !d.endCap)).toBe(true)
    expect(cap.every((d) => d.endCap)).toBe(true)
    // the held sample's own pressure (0.69 → 89 px) was pinned to the anchor
    // 0.70 → 90 px: no dab narrower than the anchor width
    for (const d of [...tail, ...cap]) {
      expect(d.rPx).toBeCloseTo(90, 1)
      expect(d.rPx).toBeGreaterThan(restRadiusPx(0.69) + 0.5)
    }
    expect(s.pr).toBeCloseTo(0.7, 10)
    expect(s.cx).toBeCloseTo(0.7230771830169622, 9)
    expect(s.tailSamples?.length ?? 0).toBe(0)
    expect(added[added.length - 1]!.endCap).toBe(true)
  })

  it('a constant-pressure stroke never holds a sample and is byte-identical to the law disabled', () => {
    const stream: Q[] = []
    for (let i = 0; i < 8; i += 1) stream.push({ x: 0.2 + 0.05 * i, y: 0.5, p: 0.6, t: 1000 + 8 * i })
    const held = onePerTick(stream)
    for (const t of held.tails) expect(t).toBe(0)
    const added = endStroke(held.engine, held.s)
    expect(added.length).toBe(17)
    expect(added.filter((d) => d.fromFlush).length).toBe(14)
    expect(added.filter((d) => d.endCap).length).toBe(3)
    expect(added[added.length - 1]!.endCap).toBe(true)
    for (const d of added) expect(d.rPx).toBeCloseTo(restRadiusPx(0.6), 1)
    const base = onePerTick(stream, false)
    const baseAdded = endStroke(base.engine, base.s)
    expect(added).toEqual(baseAdded)
    expect(held.engine.records).toEqual(base.engine.records)
  })

  it('a tail held past the budget re-baselines to the light width', () => {
    const engine = makeEngine()
    const s = makeStroke(7)
    engine.stroke = s
    let t = 1000
    let x = 0.15
    for (let i = 0; i < 10; i += 1) {
      queueSample(engine, { x, y: 0.5, p: 0.8, t })
      engine.processInput(1 / 60)
      x += 0.02
      t += 8
    }
    const bodyLen = engine.records.length
    expect(bodyLen).toBe(5)
    const at: Record<number, number> = {}
    for (let i = 0; i < 150; i += 1) {
      queueSample(engine, { x, y: 0.5, p: 0.5, t })
      engine.processInput(1 / 60)
      x += 0.02
      t += 8
      if (i === 94 || i === 95 || i === 96 || i === 97 || i === 149) at[i] = engine.records.length
    }
    // 96 held samples stay held; the 97th overflows the budget: the body
    // radius re-baselines to the light tail and the held samples replay as-is
    expect(BRISTLE_END_CAP_TAIL_MAX).toBe(96)
    expect(at[94]).toBe(bodyLen)
    expect(at[95]).toBe(bodyLen)
    expect(at[96]).toBe(260)
    expect(at[97]).toBe(263)
    expect(at[149]).toBe(400)
    expect(s.tailSamples?.length ?? 0).toBe(0)
    // the body's held look-ahead dabs (captured at body pressure, 100 px)
    // flush first; everything from the re-baselined light samples on paints
    // at its own light width (r(0.5) = 70 px), not the abandoned body's 100 px
    const after = engine.records.slice(bodyLen)
    expect(after.slice(0, 10).every((d) => d.fromFlush && Math.abs(d.rPx - 100) < 0.5)).toBe(true)
    expect(after.slice(10).every((d) => Math.abs(d.rPx - 70) < 0.5)).toBe(true)
    expect(after.slice(10).length).toBe(385)
    const added = endStroke(engine, s)
    expect(added.length).toBe(12)
    expect(added.filter((d) => d.fromFlush).length).toBe(11)
    expect(added.filter((d) => d.endCap).length).toBe(1)
    expect(added[added.length - 1]!.endCap).toBe(true)
    for (const d of added) expect(d.rPx).toBeCloseTo(70, 1)
    expect(s.cx).toBeCloseTo(3.3192307692307716, 9)
  })

  for (const c of TINY_CASES) {
    it(`UAT #3 tiny geometry (brush 1 px / Max size 50 px): ${c.name} fast release keeps the body width to the end`, () => {
      const engine = makeEngine(TINY_SIZE_PX, TINY_PRESSURE_SIZE)
      const r = driveLiveStream(engine, c.stream)
      const rBody = tinyRadiusPx(0.8)
      expect(rBody).toBeCloseTo(20.5, 6)
      // no needle: every collapse/tail/cap dab keeps the body width — nothing
      // lands below the full-width threshold (the old 2-4 px hairline is gone)
      for (const d of r.added) {
        expect(d.rPx).toBeCloseTo(20.5, 3)
        expect(d.rPx).toBeGreaterThan(rBody * BRISTLE_END_CAP_FULL_FRAC)
      }
      // the held look-ahead flushes plain, the pinned tail follows, the end
      // cap closes the stroke — all at the body width
      expect(r.added.slice(0, c.flush).every((d) => d.fromFlush)).toBe(true)
      expect(r.added.filter((d) => d.fromFlush).length).toBe(c.flush)
      expect(r.added.filter((d) => d.endCap).length).toBe(c.cap)
      expect(r.added.slice(-c.cap).every((d) => d.endCap)).toBe(true)
      const tail = r.added.slice(c.flush, r.added.length - c.cap)
      expect(tail.length).toBe(c.tail)
      expect(tail.every((d) => !d.fromFlush && !d.endCap)).toBe(true)
      // follows the recorded geometry: every dab sits on the smoothed path
      // from the collapse start (sample index 10)
      const path = smoothedPath(c.stream)
      for (const d of r.added) {
        expect(projectOnPath(path, 10, d.x, d.y).dist).toBeLessThan(0.08)
      }
      // reaches the endpoint: the last (capped) dab rests on the smoothed end
      const last = r.added[r.added.length - 1]!
      expect(last.endCap).toBe(true)
      expect(Math.hypot(last.x - r.s.cx, last.y - r.s.cy)).toBeLessThan(0.005)
      if (c.endY !== undefined) {
        expect(r.s.cy).toBeGreaterThan(c.endY)
        expect(last.y).toBeCloseTo(r.s.cy, 1)
      }
    })
  }

  it('scripted replay matches the live pinned-tail dabs and never stamps a capped dab', () => {
    const live = driveLiveSplit()
    const script = driveScriptedSplit()
    // the scripted (bake) ending replay: the held tail pinned to the anchor
    // 0.79 → 99 px; the catch-up trace is zero-length (scripted has no lag),
    // so no dab carries the cap flag
    expect(script.added.length).toBe(8)
    for (const d of script.added) {
      expect(d.fromFlush).toBe(false)
      expect(d.endCap).toBe(false)
      expect(d.rPx).toBeCloseTo(99, 1)
    }
    expect(script.engine.records.some((d) => d.endCap)).toBe(false)
    expect(script.s.cx).toBeCloseTo(live.s.cx, 9)
    // parity with the live pinned tail: same anchor width, one-dab count
    // (live's quadratic lags half a sample, hence the one extra dab)
    const liveTail = live.added.filter((d) => !d.fromFlush && !d.endCap)
    expect(liveTail.length).toBe(9)
    for (const d of liveTail) expect(d.rPx).toBeCloseTo(99, 1)
    expect(Math.abs(liveTail.length - script.added.length)).toBeLessThanOrEqual(1)
    // both drives end at the smoothed endpoint (within one dab step)
    const liveLast = live.added[live.added.length - 1]!
    const scriptLast = script.added[script.added.length - 1]!
    expect(Math.hypot(liveLast.x - live.s.cx, liveLast.y - live.s.cy)).toBeLessThan(0.012)
    expect(Math.hypot(scriptLast.x - script.s.cx, scriptLast.y - script.s.cy)).toBeLessThan(0.012)
  })

  it('tiny scripted replay: full body width to the endpoint, no capped dab; live closes at the same width', () => {
    const stream = fastReleaseStream(0.015)
    const engine = makeEngine(TINY_SIZE_PX, TINY_PRESSURE_SIZE)
    const r = driveScriptedStream(engine, stream)
    expect(r.added.length).toBe(296)
    for (const d of r.added) {
      expect(d.fromFlush).toBe(false)
      expect(d.endCap).toBe(false)
      expect(d.rPx).toBeCloseTo(20.5, 3)
    }
    expect(engine.records.some((d) => d.endCap)).toBe(false)
    expect(r.s.cx).toBeCloseTo(0.9776925156472076, 9)
    expect(r.s.cy).toBeCloseTo(0.671923104216781, 9)
    const last = r.added[r.added.length - 1]!
    expect(Math.hypot(last.x - r.s.cx, last.y - r.s.cy)).toBeLessThan(0.005)
    // live curved run: the 14 capped dabs also keep the body width
    const liveEngine = makeEngine(TINY_SIZE_PX, TINY_PRESSURE_SIZE)
    const live = driveLiveStream(liveEngine, fastReleaseStream(0.015))
    const liveCap = live.added.filter((d) => d.endCap)
    expect(liveCap.length).toBe(14)
    for (const d of liveCap) expect(d.rPx).toBeCloseTo(20.5, 3)
  })
})
