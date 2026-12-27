// ============================================================
//  engineScriptPigment — the per-sample pigment step law (261227-ikj).
//
//  A colorStops segment paints wholly in its own colour: the live
//  path hard-swaps `this.pigment` at the sample boundary, so the
//  replay holds the step — `pigStep: true` makes advanceSample set
//  `s.pigFrom = s.pigTo = q.pig` (pigmentAt returns `to` when
//  from === to). A stroke without colorStops never sets pigStep:
//  the 261111-wd6 ramp path stays byte-identical.
//
//  No WebGL2 is required: the prototype-engine idiom of
//  engineScriptWidth.test.ts — every field the methods read is
//  seeded by hand.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { pigmentFromHex, type Pigment } from './spectral'
import { WatercolorEngine } from './Engine'

const ENGINE_SOURCE = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'Engine.ts'),
  'utf8',
)

interface SampleInternals {
  x: number
  y: number
  p: number
  w: number
  pig?: Pigment
  pigStep?: boolean
}

interface StrokeInternals {
  pointerId: number
  pigFrom: Pigment | null
  pigTo: Pigment | null
}

interface EngineInternals {
  params: { size: number }
  brush: { id: string }
  stroke: StrokeInternals | null
  queue: SampleInternals[]
  scriptScale: number
  lastDir: [number, number]
  lastAngle: number
  clock: () => number
  schedule: () => void
  beginStep: (kind: string, label: string) => void
  scriptBegin: (
    tool: string,
    x: number,
    y: number,
    pressure: number,
    step: string | false,
    maxRadius?: number,
    tiltX?: number,
    tiltY?: number,
    widthScale?: number,
    pigment?: Pigment,
    smoothRelief?: boolean,
    pigmentStep?: boolean,
  ) => boolean
  scriptMove: (
    x: number,
    y: number,
    pressure: number,
    t: number,
    tiltX?: number,
    tiltY?: number,
    widthScale?: number,
    pigment?: Pigment,
    pigmentStep?: boolean,
  ) => boolean
  pendingSampleCount: () => number
  pigmentAt: (stroke: StrokeInternals, fraction: number) => Pigment | null
}

/** A prototype-created engine: no WebGL2 surface, every field we need set. */
function makeEngine(): EngineInternals {
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineInternals
  engine.params = { size: 0.72 }
  engine.brush = { id: 'round' }
  engine.stroke = null
  engine.queue = []
  engine.scriptScale = 1
  engine.clock = () => 0
  engine.schedule = () => {}
  engine.beginStep = () => {}
  engine.lastDir = [1, 0]
  engine.lastAngle = 0
  return engine
}

const RED = pigmentFromHex('#ff0000')
const BLUE = pigmentFromHex('#0000ff')

describe('the queued sample carries the step flag (261227-ikj)', () => {
  it('scriptBegin with pigmentStep=true queues pigStep: true and the pigment', () => {
    const engine = makeEngine()
    engine.scriptBegin('brush', 0.1, 0.2, 0.5, false, undefined, 0, 0, 1, RED, false, true)
    expect(engine.queue[0]!.pig).toBe(RED)
    expect(engine.queue[0]!.pigStep).toBe(true)
  })

  it('scriptBegin without the flag queues no pigStep key (ramp path byte-identical)', () => {
    const engine = makeEngine()
    engine.scriptBegin('brush', 0.1, 0.2, 0.5, false, undefined, 0, 0, 1, RED)
    expect(engine.queue[0]!.pig).toBe(RED)
    expect('pigStep' in engine.queue[0]!).toBe(false)
  })

  it('scriptMove with pigmentStep=true queues pigStep: true', () => {
    const engine = makeEngine()
    engine.scriptBegin('brush', 0.1, 0.2, 0.5, false, undefined, 0, 0, 1, RED)
    engine.scriptMove(0.2, 0.2, 0.5, 1, 0, 0, 1, BLUE, true)
    expect(engine.queue[1]!.pig).toBe(BLUE)
    expect(engine.queue[1]!.pigStep).toBe(true)
  })

  it('scriptMove without the flag queues no pigStep key', () => {
    const engine = makeEngine()
    engine.scriptBegin('brush', 0.1, 0.2, 0.5, false, undefined, 0, 0, 1, RED)
    engine.scriptMove(0.2, 0.2, 0.5, 1, 0, 0, 1, BLUE)
    expect('pigStep' in engine.queue[1]!).toBe(false)
  })
})

describe('pendingSampleCount (261227-ikj)', () => {
  it('returns 0 before any script call and queue.length after N queued samples', () => {
    const engine = makeEngine()
    expect(engine.pendingSampleCount()).toBe(0)
    engine.scriptBegin('brush', 0.1, 0.2, 0.5, false)
    expect(engine.pendingSampleCount()).toBe(1)
    engine.scriptMove(0.2, 0.2, 0.5, 1)
    engine.scriptMove(0.3, 0.2, 0.5, 2)
    expect(engine.pendingSampleCount()).toBe(3)
    expect(engine.pendingSampleCount()).toBe(engine.queue.length)
  })
})

describe('the hold-step law in advanceSample (261227-ikj)', () => {
  it('holds pigFrom = pigTo = q.pig on a step sample, keeping the ramp branch otherwise', () => {
    expect(ENGINE_SOURCE.includes('if (q.pigStep === true) { s.pigFrom = s.pigTo = q.pig ?? null; }')).toBe(true)
    expect(ENGINE_SOURCE.includes('s.pigFrom = s.pigTo;')).toBe(true)
    expect(ENGINE_SOURCE.includes('s.pigTo = q.pig ?? null;')).toBe(true)
  })

  it('pigmentAt returns the held pigment when from === to (no scratch pigment)', () => {
    const engine = makeEngine()
    const held = { pointerId: -1, pigFrom: RED, pigTo: RED }
    expect(engine.pigmentAt(held, 0.5)).toBe(RED)
    expect(engine.pigmentAt(held, 0)).toBe(RED)
    expect(engine.pigmentAt(held, 1)).toBe(RED)

    const none = { pointerId: -1, pigFrom: null, pigTo: null }
    expect(engine.pigmentAt(none, 0.5)).toBeNull()
  })
})
