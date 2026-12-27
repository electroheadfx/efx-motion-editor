// ============================================================
//  colorStops.test.ts — 261227-ikj: the multi-colour stroke record.
//
//  `colorStops` is the optional rendering INPUT that records the
//  colour changes of an auto-color continuous stroke:
//  `{ i, color }` — `i` = the 0-based sample index into `points`
//  where the colour begins, `color` = strict `#rrggbb`.
//
//  Standing pins:
//    · absent or empty  -> no `colorStops` key (byte-identical record)
//    · present          -> fresh copy (never an alias to the source)
//    · codec validates fail-closed: non-empty array, safe integer
//      i >= 0, strict #rrggbb, strictly ascending i
//    · cloneStrokeForWire returns a fresh copy
// ============================================================

import { describe, expect, it } from 'vitest'
import { payloadCodec } from './codec'
import { isAquarelleDryEvent } from './dryEvent'
import {
  toStudioStroke,
  type AquarelleStroke,
  type AquarelleStrokePayload,
} from './toStudioStroke'
import type { StudioStroke } from '@efxlab/efx-paint-host/animation'

function makeRuntimeStroke(overrides: Partial<AquarelleStroke> = {}): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#2244aa',
    params: { size: 12, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: [
      { x: 20, y: 32, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 28, y: 32, p: 0.6, tx: 0, ty: 0, tw: 0 },
      { x: 36, y: 32, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 44, y: 32, p: 0.4, tx: 0, ty: 0, tw: 0 },
    ],
    mutationId: 42,
    timestamp: 1000,
    ...overrides,
  }
}

function decodeStroke(raw: unknown): StudioStroke<AquarelleStrokePayload> {
  const parsed = payloadCodec.parse(raw)
  expect(parsed).not.toBeNull()
  if (parsed === null || isAquarelleDryEvent(parsed)) throw new Error('expected a stroke')
  return parsed
}

const TWO_STOPS = [
  { i: 0, color: '#ff0000' },
  { i: 8, color: '#00aaff' },
] as const

describe('toStudioStroke colorStops (261227-ikj)', () => {
  it('copies colorStops when present as a fresh array with the same entries', () => {
    const source = TWO_STOPS.map((stop) => ({ ...stop }))
    const stroke = toStudioStroke(makeRuntimeStroke({ colorStops: source }))
    expect(stroke.engine.colorStops).toEqual(TWO_STOPS)
    expect(stroke.engine.colorStops).not.toBe(source)
    expect(stroke.engine.colorStops![0]).not.toBe(source[0])
  })

  it('omits the key when absent (byte-identical record)', () => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    expect('colorStops' in stroke.engine).toBe(false)
  })

  it('omits the key when the array is empty', () => {
    const stroke = toStudioStroke(makeRuntimeStroke({ colorStops: [] }))
    expect('colorStops' in stroke.engine).toBe(false)
  })
})

describe('payload codec colorStops (261227-ikj)', () => {
  it('accepts a valid colorStops array and round-trips it', () => {
    const stroke = toStudioStroke(makeRuntimeStroke({ colorStops: TWO_STOPS }))
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect(decoded.engine.colorStops).toEqual(TWO_STOPS)
    // parse(serialize(x)) deep-equals x for the whole event.
    expect(decoded).toEqual(stroke)
  })

  it('accepts a stop at i = 0 on the base colour', () => {
    const stroke = toStudioStroke(makeRuntimeStroke({ colorStops: [{ i: 0, color: '#abcdef' }] }))
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect(decoded.engine.colorStops).toEqual([{ i: 0, color: '#abcdef' }])
  })

  it('round-trips a stroke without colorStops with no key invented', () => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect('colorStops' in decoded.engine).toBe(false)
    expect(decoded).toEqual(stroke)
  })

  it.each([
    ['a non-array', '#ff0000'],
    ['a string entry', ['#ff0000']],
    ['a null entry', [null]],
  ])('refuses %s', (_label, colorStops) => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const raw = {
      schemaVersion: 1,
      event: { ...stroke, engine: { ...stroke.engine, colorStops } },
    }
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it('refuses an empty array', () => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const raw = {
      schemaVersion: 1,
      event: { ...stroke, engine: { ...stroke.engine, colorStops: [] } },
    }
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it.each([
    ['a non-integer i', [{ i: 1.5, color: '#ff0000' }]],
    ['a negative i', [{ i: -1, color: '#ff0000' }]],
    ['a string i', [{ i: '1', color: '#ff0000' }]],
    ['a NaN i', [{ i: Number.NaN, color: '#ff0000' }]],
    ['a missing i', [{ color: '#ff0000' }]],
  ])('refuses %s', (_label, colorStops) => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const raw = {
      schemaVersion: 1,
      event: { ...stroke, engine: { ...stroke.engine, colorStops } },
    }
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it.each([
    ['a short hex', [{ i: 0, color: '#f00' }]],
    ['a missing hash', [{ i: 0, color: 'ff0000' }]],
    ['a named colour', [{ i: 0, color: 'red' }]],
    ['an 8-digit hex', [{ i: 0, color: '#ff0000ff' }]],
    ['a non-hex character', [{ i: 0, color: '#gg0000' }]],
    ['a non-string colour', [{ i: 0, color: 16711680 }]],
  ])('refuses %s', (_label, colorStops) => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const raw = {
      schemaVersion: 1,
      event: { ...stroke, engine: { ...stroke.engine, colorStops } },
    }
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it.each([
    [
      'a duplicate i',
      [
        { i: 2, color: '#ff0000' },
        { i: 2, color: '#00ff00' },
      ],
    ],
    [
      'a descending i',
      [
        { i: 5, color: '#ff0000' },
        { i: 3, color: '#00ff00' },
      ],
    ],
  ])('refuses %s (strictly ascending)', (_label, colorStops) => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const raw = {
      schemaVersion: 1,
      event: { ...stroke, engine: { ...stroke.engine, colorStops } },
    }
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it('refuses a malformed colorStops on serialize (fail closed)', () => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const malformed = {
      ...stroke,
      engine: { ...stroke.engine, colorStops: [{ i: -1, color: '#ff0000' }] },
    } as unknown as StudioStroke<AquarelleStrokePayload>
    expect(() => payloadCodec.serialize(malformed)).toThrow(TypeError)
  })

  it('cloneStrokeForWire returns a fresh copy — mutating the parsed event never mutates the source', () => {
    const stroke = toStudioStroke(makeRuntimeStroke({ colorStops: TWO_STOPS }))
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect(decoded.engine.colorStops).not.toBe(stroke.engine.colorStops)
    const before = JSON.stringify(stroke.engine.colorStops)
    decoded.engine.colorStops![0]!.color = '#000000'
    decoded.engine.colorStops!.push({ i: 99, color: '#ffffff' })
    expect(JSON.stringify(stroke.engine.colorStops)).toBe(before)

    // Mutating the source after a parse never leaks into the parsed event.
    const second = decodeStroke(payloadCodec.serialize(stroke))
    expect(second.engine.colorStops).toEqual(TWO_STOPS)
  })
})
