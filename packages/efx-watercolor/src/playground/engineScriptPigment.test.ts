// ============================================================
//  engineScriptPigment — the ONE per-sample pigment law.
//
//  The 261111-wd6 pigFrom/pigTo RAMP is the law for every sample: a
//  sample's pigment rides the queued sample (`pig`) and advanceSample
//  sets pigFrom = the previous sample's colour, pigTo = this sample's
//  colour; pigmentAt interpolates the pair across the segment.
//  Scripted samples carry their pigment in scriptBegin / scriptMove;
//  261227-ikj UAT round 2: LIVE pointer samples carry it through the
//  host `onSamplePigment` seam (pushSample plants `pig` on the queued
//  sample) — so consecutive samples interpolate their colours and a
//  continuous Auto-color stroke is a ramp, not a step. A sample with
//  no pigment keeps the base `this.pigment` (the pre-261227-ikj
//  deposit, byte-identical).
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
  toUv: (e: { clientX: number; clientY: number }) => [number, number]
  callbacks: { onSamplePigment?: (event: unknown) => Pigment | null }
  scratchPigment: Pigment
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
  ) => boolean
  pushSample: (event: unknown) => void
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
  engine.toUv = () => [0.1, 0.2]
  engine.callbacks = {}
  engine.scratchPigment = { coeffs: new Float32Array(RED.coeffs.length) }
  return engine
}

/** One pen pointer event — every field pushSample reads. */
function penEvent(tag: number): Record<string, unknown> {
  return { pointerType: 'pen', pressure: 0.5, tiltX: 0, tiltY: 0, timeStamp: tag, buttons: 1, clientX: 0, clientY: 0 }
}

const RED = pigmentFromHex('#ff0000')
const BLUE = pigmentFromHex('#0000ff')

describe('the live sample carries its own pigment (261227-ikj UAT round 2)', () => {
  it('pushSample plants the host onSamplePigment colour on the queued sample', () => {
    const engine = makeEngine()
    engine.callbacks = { onSamplePigment: (event) => ((event as { timeStamp: number }).timeStamp === 7 ? RED : null) }
    engine.pushSample(penEvent(7))
    expect(engine.queue[0]!.pig).toBe(RED)
  })

  it('a sample without a host colour queues no pig key (base pigment path byte-identical)', () => {
    const engine = makeEngine()
    engine.callbacks = { onSamplePigment: () => null }
    engine.pushSample(penEvent(1))
    expect('pig' in engine.queue[0]!).toBe(false)
  })

  it('no onSamplePigment callback queues no pig key either', () => {
    const engine = makeEngine()
    engine.pushSample(penEvent(1))
    expect('pig' in engine.queue[0]!).toBe(false)
  })

  it('the host callback is asked once per pushed sample with that sample event', () => {
    const engine = makeEngine()
    const seen: number[] = []
    engine.callbacks = {
      onSamplePigment: (event) => {
        seen.push((event as { timeStamp: number }).timeStamp)
        return BLUE
      },
    }
    engine.pushSample(penEvent(3))
    engine.pushSample(penEvent(4))
    expect(seen).toEqual([3, 4])
    expect(engine.queue[1]!.pig).toBe(BLUE)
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

describe('the ramp law in advanceSample (261111-wd6, the ONE per-sample pigment law)', () => {
  it('advanceSample ramps pigFrom -> pigTo from the queued pigment (no hold-step flag)', () => {
    expect(ENGINE_SOURCE).toContain('s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null;')
    expect(ENGINE_SOURCE.includes('pigStep')).toBe(false)
  })

  it('scriptBegin / scriptMove queue the pigment on the sample, no step key', () => {
    const engine = makeEngine()
    engine.scriptBegin('brush', 0.1, 0.2, 0.5, false, undefined, 0, 0, 1, RED)
    expect(engine.queue[0]!.pig).toBe(RED)
    expect(Object.keys(engine.queue[0]!).sort()).toEqual(['p', 'pig', 't', 'tx', 'ty', 'w', 'x', 'y'])
    engine.scriptMove(0.2, 0.2, 0.5, 1, 0, 0, 1, BLUE)
    expect(engine.queue[1]!.pig).toBe(BLUE)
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

  it('pigmentAt interpolates the pair across the segment (a ramp, not a step)', () => {
    const engine = makeEngine()
    const pair = { pointerId: -1, pigFrom: RED, pigTo: BLUE }
    const mid = engine.pigmentAt(pair, 0.5)!
    for (let k = 0; k < 7; k += 1) {
      expect(mid.coeffs[k]).toBeCloseTo((RED.coeffs[k]! + BLUE.coeffs[k]!) / 2, 6)
    }
    expect(engine.pigmentAt(pair, 0)!.coeffs[0]).toBeCloseTo(RED.coeffs[0]!, 6)
    expect(engine.pigmentAt(pair, 1)!.coeffs[0]).toBeCloseTo(BLUE.coeffs[0]!, 6)
  })
})

// 261227-ikj UAT round 1 — the bristle carrier's pigment STEP: the Medium
// record's Refill 0 never refills, so the reservoir's carried paint only
// switches colour through the step pass (uPigmentStep -> carried = pigment).
describe('the bristle carrier pigment step law (261227-ikj UAT round 1)', () => {
  const SHADERS_SOURCE = readFileSync(
    resolve(dirname(fileURLToPath(import.meta.url)), 'shaders.ts'),
    'utf8',
  )

  it('the carrier shader declares uPigmentStep and recharges the carried paint on a step pass', () => {
    expect(SHADERS_SOURCE).toContain('uniform float uPigmentStep;')
    expect(SHADERS_SOURCE).toContain('if (uPigmentStep > 0.5) {')
    expect(SHADERS_SOURCE).toContain('carriedA = uPigmentA + uLevelA * level;')
    expect(SHADERS_SOURCE).toContain('carriedB = uPigmentB + uLevelB * level;')
  })

  it('carrierPass detects a pigment VALUE change against the seeded snapshot and binds the step', () => {
    expect(ENGINE_SOURCE).toContain('private bristleCarrierCoeffs: number[] | null = null;')
    expect(ENGINE_SOURCE).toContain(
      'this.bristleCarrierCoeffs = [pig[0]!, pig[1]!, pig[2]!, pig[3]!, pig[4]!, pig[5]!, pig[6]!];',
    )
    expect(ENGINE_SOURCE).toContain('let pigmentStep = 0;')
    expect(ENGINE_SOURCE).toContain('pigmentStep = 1;')
    expect(ENGINE_SOURCE).toContain('gl.uniform1f(p.u.uPigmentStep!, pigmentStep);')
  })
})
