// ============================================================
//  photoTips.test.ts — 261229-fu7: the per-stroke photo-tips bag.
//
//  `photoTips` is the optional rendering INPUT that turns a Medium
//  surface-response dab into `count` scattered tips, each taking its
//  colour from the photo at its landing point:
//  `{ count, spread, sizeJitter }` + the paired `tipColors` series
//  (one strict `#rrggbb` per emitted tip, emission order).
//
//  Standing pins:
//    · absent            -> no `photoTips` / `tipColors` key (byte-identical record)
//    · present           -> fresh object / fresh array (never an alias)
//    · a lift            -> drops both (the eraser has no tips)
//    · record bag        -> present iff photoTips (all-or-nothing in toStudioStroke)
//    · codec validates fail-closed: count safe integer 2..8,
//      spread/sizeJitter finite 0..1, tipColors 1..4096 strict #rrggbb,
//      pair present-iff
//    · cloneStrokeForWire returns fresh copies
// ============================================================

import { describe, expect, it } from 'vitest'
import { payloadCodec } from './codec'
import { isAquarelleDryEvent } from './dryEvent'
import {
  copyPhotoTips,
  PHOTO_SPRAY_DEFAULT_TEXTURE_ID,
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
  PHOTO_TIPS_MAX_COLORS,
  toStudioStroke,
  type AquarellePhotoTips,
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

const BAG: AquarellePhotoTips = { count: 5, spread: 0.5, sizeJitter: 0.4 }
const COLOURS = ['#ff0000', '#00ff00', '#0000aa'] as const

/** Build a raw wire event carrying an arbitrary engine patch (fail-closed matrix). */
function rawWithEngine(patch: Record<string, unknown>): unknown {
  const stroke = toStudioStroke(makeRuntimeStroke())
  return {
    schemaVersion: 1,
    event: { ...stroke, engine: { ...stroke.engine, ...patch } },
  }
}

describe('photoTips payload constants (261229-fu7)', () => {
  it('exports the count band and the tip-colour cap', () => {
    expect(PHOTO_TIPS_COUNT_MIN).toBe(2)
    expect(PHOTO_TIPS_COUNT_MAX).toBe(8)
    expect(PHOTO_TIPS_MAX_COLORS).toBe(4096)
  })

  it('names the Photo spray default dab image (261229-m9x)', () => {
    expect(PHOTO_SPRAY_DEFAULT_TEXTURE_ID).toBe('wc/default-oil-large')
  })
})

describe('copyPhotoTips (261229-m9x)', () => {
  it('returns a fresh copy and keeps a 3-field bag exactly 3 fields (absent optional keys stay absent)', () => {
    const source: AquarellePhotoTips = { count: 5, spread: 0.5, sizeJitter: 0.4 }
    const copy = copyPhotoTips(source)
    expect(copy).toEqual(source)
    expect(copy).not.toBe(source)
    expect(Object.keys(copy).sort()).toEqual(['count', 'sizeJitter', 'spread'])
    expect('rotationJitter' in copy).toBe(false)
    expect('opacityJitter' in copy).toBe(false)
  })

  it('copies rotationJitter and opacityJitter only when each is defined', () => {
    const rotationOnly = copyPhotoTips({ count: 4, spread: 0.25, sizeJitter: 0.1, rotationJitter: 0 })
    expect(rotationOnly.rotationJitter).toBe(0)
    expect('opacityJitter' in rotationOnly).toBe(false)

    const opacityOnly = copyPhotoTips({ count: 4, spread: 0.25, sizeJitter: 0.1, opacityJitter: 0.75 })
    expect(opacityOnly.opacityJitter).toBe(0.75)
    expect('rotationJitter' in opacityOnly).toBe(false)

    const both = copyPhotoTips({
      count: 6,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    })
    expect(Object.keys(both).sort()).toEqual([
      'count',
      'opacityJitter',
      'rotationJitter',
      'sizeJitter',
      'spread',
    ])
  })

  it('never coerces an absent optional member to 0', () => {
    const copy = copyPhotoTips({ count: 2, spread: 0, sizeJitter: 0 })
    expect('rotationJitter' in copy).toBe(false)
    expect('opacityJitter' in copy).toBe(false)
    expect(Object.keys(copy)).toHaveLength(3)
  })
})

describe('toStudioStroke photoTips (261229-fu7)', () => {
  it('copies photoTips as a fresh object and tipColors as a fresh array (never aliases)', () => {
    const sourceBag = { ...BAG }
    const sourceColours = [...COLOURS]
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: sourceBag, tipColors: sourceColours }),
    )
    expect(stroke.engine.photoTips).toEqual(BAG)
    expect(stroke.engine.photoTips).not.toBe(sourceBag)
    expect(stroke.engine.tipColors).toEqual(COLOURS)
    expect(stroke.engine.tipColors).not.toBe(sourceColours)
  })

  it('omits both keys when absent (byte-identical record)', () => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    expect('photoTips' in stroke.engine).toBe(false)
    expect('tipColors' in stroke.engine).toBe(false)
  })

  it('drops both on a lift stroke (the eraser has no tips)', () => {
    const stroke = toStudioStroke(
      makeRuntimeStroke({ tool: 'lift', photoTips: BAG, tipColors: [...COLOURS] }),
    )
    expect('photoTips' in stroke.engine).toBe(false)
    expect('tipColors' in stroke.engine).toBe(false)
  })

  it('is all-or-nothing: photoTips without tipColors writes neither', () => {
    const stroke = toStudioStroke(makeRuntimeStroke({ photoTips: BAG }))
    expect('photoTips' in stroke.engine).toBe(false)
    expect('tipColors' in stroke.engine).toBe(false)
  })

  it('is all-or-nothing: tipColors without photoTips writes neither', () => {
    const stroke = toStudioStroke(makeRuntimeStroke({ tipColors: [...COLOURS] }))
    expect('photoTips' in stroke.engine).toBe(false)
    expect('tipColors' in stroke.engine).toBe(false)
  })

  it('is all-or-nothing: an empty tipColors writes neither', () => {
    const stroke = toStudioStroke(makeRuntimeStroke({ photoTips: BAG, tipColors: [] }))
    expect('photoTips' in stroke.engine).toBe(false)
    expect('tipColors' in stroke.engine).toBe(false)
  })

  it('keeps a 3-field bag exactly 3 fields (no optional key invented)', () => {
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: BAG, tipColors: [...COLOURS] }),
    )
    expect(Object.keys(stroke.engine.photoTips!).sort()).toEqual([
      'count',
      'sizeJitter',
      'spread',
    ])
    expect('rotationJitter' in stroke.engine.photoTips!).toBe(false)
    expect('opacityJitter' in stroke.engine.photoTips!).toBe(false)
  })

  it('keeps a 5-field bag as 5 fields and copies it fresh', () => {
    const sourceBag: AquarellePhotoTips = {
      count: 6,
      spread: 0.25,
      sizeJitter: 0.75,
      rotationJitter: 1,
      opacityJitter: 0.5,
    }
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: sourceBag, tipColors: [...COLOURS] }),
    )
    expect(stroke.engine.photoTips).toEqual(sourceBag)
    expect(stroke.engine.photoTips).not.toBe(sourceBag)
    expect(Object.keys(stroke.engine.photoTips!).sort()).toEqual([
      'count',
      'opacityJitter',
      'rotationJitter',
      'sizeJitter',
      'spread',
    ])
  })
})

describe('payload codec photoTips (261229-fu7)', () => {
  it('accepts a valid pair and round-trips it (parse(serialize(x)) deep-equals x)', () => {
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: BAG, tipColors: [...COLOURS] }),
    )
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect(decoded.engine.photoTips).toEqual(BAG)
    expect(decoded.engine.tipColors).toEqual(COLOURS)
    expect(decoded).toEqual(stroke)
  })

  it.each([
    ['count at the minimum 2', { count: 2, spread: 0.5, sizeJitter: 0.4 }],
    ['count at the maximum 8', { count: 8, spread: 0.5, sizeJitter: 0.4 }],
    ['spread 0', { count: 5, spread: 0, sizeJitter: 0.4 }],
    ['spread 1', { count: 5, spread: 1, sizeJitter: 0.4 }],
    ['sizeJitter 0', { count: 5, spread: 0.5, sizeJitter: 0 }],
    ['sizeJitter 1', { count: 5, spread: 0.5, sizeJitter: 1 }],
    ['rotationJitter 0', { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 0 }],
    ['rotationJitter 1', { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1 }],
    ['opacityJitter 0', { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: 0 }],
    ['opacityJitter 1', { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: 1 }],
    [
      'both optional jitters 0.5',
      { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 0.5, opacityJitter: 0.5 },
    ],
  ])('accepts a bag boundary: %s', (_label, bag) => {
    const raw = rawWithEngine({ photoTips: bag, tipColors: ['#ff0000'] })
    expect(payloadCodec.parse(raw)).not.toBeNull()
  })

  it('accepts a one-colour tipColors series', () => {
    const raw = rawWithEngine({ photoTips: BAG, tipColors: ['#ff0000'] })
    expect(payloadCodec.parse(raw)).not.toBeNull()
  })

  it('accepts tipColors at the 4096-colour cap', () => {
    const colours = Array.from({ length: PHOTO_TIPS_MAX_COLORS }, (_, i) =>
      i % 2 === 0 ? '#ff0000' : '#00ff00',
    )
    const raw = rawWithEngine({ photoTips: BAG, tipColors: colours })
    const decoded = decodeStroke(raw)
    expect(decoded.engine.tipColors).toHaveLength(PHOTO_TIPS_MAX_COLORS)
  })

  it('refuses a 4097-colour tipColors series (fail-closed cap)', () => {
    const colours = Array.from({ length: PHOTO_TIPS_MAX_COLORS + 1 }, () => '#ff0000')
    const raw = rawWithEngine({ photoTips: BAG, tipColors: colours })
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it('round-trips a stroke without photoTips with no key invented', () => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect('photoTips' in decoded.engine).toBe(false)
    expect('tipColors' in decoded.engine).toBe(false)
    expect(decoded).toEqual(stroke)
  })

  it('round-trips a 5-field bag (optional jitters survive, fresh copy)', () => {
    const fiveField: AquarellePhotoTips = {
      count: 6,
      spread: 0.25,
      sizeJitter: 0.75,
      rotationJitter: 0.5,
      opacityJitter: 1,
    }
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: fiveField, tipColors: [...COLOURS] }),
    )
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect(decoded.engine.photoTips).toEqual(fiveField)
    expect(decoded.engine.photoTips).not.toBe(stroke.engine.photoTips)
    expect(decoded).toEqual(stroke)
  })

  it('round-trips a 3-field bag with optional keys still absent', () => {
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: BAG, tipColors: [...COLOURS] }),
    )
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect(decoded.engine.photoTips).toEqual(BAG)
    expect(Object.keys(decoded.engine.photoTips!).sort()).toEqual([
      'count',
      'sizeJitter',
      'spread',
    ])
    expect('rotationJitter' in decoded.engine.photoTips!).toBe(false)
    expect('opacityJitter' in decoded.engine.photoTips!).toBe(false)
  })

  it.each([
    ['NaN rotationJitter', { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: Number.NaN }],
    [
      'infinite rotationJitter',
      { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: Number.POSITIVE_INFINITY },
    ],
    ['negative rotationJitter', { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: -0.1 }],
    ['rotationJitter above 1', { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1.1 }],
    ['string rotationJitter', { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: '0.5' }],
    ['NaN opacityJitter', { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: Number.NaN }],
    [
      'infinite opacityJitter',
      { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: Number.NEGATIVE_INFINITY },
    ],
    ['negative opacityJitter', { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: -0.1 }],
    ['opacityJitter above 1', { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: 1.1 }],
    ['string opacityJitter', { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: '0.5' }],
  ])('refuses photoTips with %s', (_label, photoTips) => {
    const raw = rawWithEngine({ photoTips, tipColors: ['#ff0000'] })
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it.each([
    ['count 1 (below the band)', { count: 1, spread: 0.5, sizeJitter: 0.4 }],
    ['count 9 (above the band)', { count: 9, spread: 0.5, sizeJitter: 0.4 }],
    ['a fractional count', { count: 2.5, spread: 0.5, sizeJitter: 0.4 }],
    ['a NaN count', { count: Number.NaN, spread: 0.5, sizeJitter: 0.4 }],
    ['a string count', { count: '5', spread: 0.5, sizeJitter: 0.4 }],
    ['a missing count', { spread: 0.5, sizeJitter: 0.4 }],
    ['a NaN spread', { count: 5, spread: Number.NaN, sizeJitter: 0.4 }],
    ['an infinite spread', { count: 5, spread: Number.POSITIVE_INFINITY, sizeJitter: 0.4 }],
    ['a negative spread', { count: 5, spread: -0.1, sizeJitter: 0.4 }],
    ['a spread above 1', { count: 5, spread: 1.1, sizeJitter: 0.4 }],
    ['a NaN sizeJitter', { count: 5, spread: 0.5, sizeJitter: Number.NaN }],
    ['a negative sizeJitter', { count: 5, spread: 0.5, sizeJitter: -0.1 }],
    ['a sizeJitter above 1', { count: 5, spread: 0.5, sizeJitter: 1.1 }],
    ['a string bag', '#ff0000'],
    ['an array bag', [5, 0.5, 0.4]],
  ])('refuses photoTips with %s', (_label, photoTips) => {
    const raw = rawWithEngine({ photoTips, tipColors: ['#ff0000'] })
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it.each([
    ['a short hex', ['#f00']],
    ['a missing hash', ['ff0000']],
    ['a named colour', ['red']],
    ['an 8-digit hex', ['#ff0000ff']],
    ['a non-hex character', ['#gg0000']],
    ['a non-string colour', [16711680]],
    ['a null entry', [null]],
    ['a non-array series', '#ff0000'],
    ['an empty series', []],
  ])('refuses tipColors with %s', (_label, tipColors) => {
    const raw = rawWithEngine({ photoTips: BAG, tipColors })
    expect(payloadCodec.parse(raw)).toBeNull()
  })

  it('refuses photoTips without tipColors (pair present-iff)', () => {
    expect(payloadCodec.parse(rawWithEngine({ photoTips: BAG }))).toBeNull()
  })

  it('refuses tipColors without photoTips (pair present-iff)', () => {
    expect(payloadCodec.parse(rawWithEngine({ tipColors: ['#ff0000'] }))).toBeNull()
  })

  it('refuses a malformed photoTips pair on serialize (fail closed)', () => {
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: BAG, tipColors: [...COLOURS] }),
    )
    const malformed = {
      ...stroke,
      engine: { ...stroke.engine, photoTips: { ...BAG, count: 9 } },
    } as unknown as StudioStroke<AquarelleStrokePayload>
    expect(() => payloadCodec.serialize(malformed)).toThrow(TypeError)
  })

  it('refuses a one-sided pair on serialize (fail closed)', () => {
    const stroke = toStudioStroke(makeRuntimeStroke())
    const malformed = {
      ...stroke,
      engine: { ...stroke.engine, photoTips: BAG },
    } as unknown as StudioStroke<AquarelleStrokePayload>
    expect(() => payloadCodec.serialize(malformed)).toThrow(TypeError)
  })

  it('cloneStrokeForWire returns fresh copies — mutating the parsed event never mutates the source', () => {
    const stroke = toStudioStroke(
      makeRuntimeStroke({ photoTips: BAG, tipColors: [...COLOURS] }),
    )
    const decoded = decodeStroke(payloadCodec.serialize(stroke))
    expect(decoded.engine.photoTips).not.toBe(stroke.engine.photoTips)
    expect(decoded.engine.tipColors).not.toBe(stroke.engine.tipColors)
    const before = JSON.stringify({
      photoTips: stroke.engine.photoTips,
      tipColors: stroke.engine.tipColors,
    })
    decoded.engine.photoTips!.count = 8
    ;(decoded.engine.tipColors as string[]).push('#ffffff')
    expect(
      JSON.stringify({
        photoTips: stroke.engine.photoTips,
        tipColors: stroke.engine.tipColors,
      }),
    ).toBe(before)

    // Mutating the source after a parse never leaks into the parsed event.
    const second = decodeStroke(payloadCodec.serialize(stroke))
    expect(second.engine.photoTips).toEqual(BAG)
    expect(second.engine.tipColors).toEqual(COLOURS)

    // The optional jitter members are fresh copies too.
    const fiveField: AquarellePhotoTips = {
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 0.5,
      opacityJitter: 0.5,
    }
    const withJitter = toStudioStroke(
      makeRuntimeStroke({ photoTips: fiveField, tipColors: [...COLOURS] }),
    )
    const decodedJitter = decodeStroke(payloadCodec.serialize(withJitter))
    expect(decodedJitter.engine.photoTips).not.toBe(withJitter.engine.photoTips)
    decodedJitter.engine.photoTips!.rotationJitter = 1
    decodedJitter.engine.photoTips!.opacityJitter = 1
    expect(withJitter.engine.photoTips!.rotationJitter).toBe(0.5)
    expect(withJitter.engine.photoTips!.opacityJitter).toBe(0.5)
  })
})
