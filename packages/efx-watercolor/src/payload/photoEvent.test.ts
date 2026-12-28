// ============================================================
//  photoEvent.test.ts — the Photo placement payload event kind
//  (quick 261217-s2u, D-01 / D-04).
//
//  Standing pins:
//    · createPhotoEvent builds the full event with a copied
//      transform and named RangeError doors on every field
//    · isAquarellePhotoEvent validates every field
//    · payloadEventOrderKey / comparePayloadEvents order by
//      (tick, recordedOrder), same law as Dry
//    · the one payload codec serializes/parses the photo arm and
//      stays total (unknown kinds refused, never throws)
// ============================================================

import { describe, expect, it } from 'vitest'
import { toStudioStroke, type AquarelleStroke } from './toStudioStroke'
import {
  clonePhotoEvent,
  createPhotoEvent,
  isAquarellePhotoEvent,
  photoSourcePlacementSignature,
  type AquarellePhotoEvent,
  type AquarellePhotoEventInput,
  type AquarellePhotoSourcePlacement,
  type AquarellePhotoTransform,
} from './photoEvent'
import {
  comparePayloadEvents,
  isAquarelleDryEvent,
  payloadEventOrderKey,
  type AquarellePayloadEvent,
} from './dryEvent'
import { AQUARELLE_SCHEMA_VERSION, classifyAquarellePayloadFailure, parse, serialize } from './codec'

function makeTransform(overrides: Partial<AquarellePhotoTransform> = {}): AquarellePhotoTransform {
  return { x: 12, y: -8, scaleX: 1.5, scaleY: 0.75, rotation: 30, ...overrides }
}

function makeInput(overrides: Partial<AquarellePhotoEventInput> = {}): AquarellePhotoEventInput {
  return {
    tick: 4,
    recordedOrder: 1234.5,
    photoId: 1,
    playFrame: 2,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: makeTransform(),
    opacity: 0.8,
    projectWidth: 1920,
    blendMode: 'normal',
    reliefDepth: 0.8,
    // 67-UAT-2 colour grade — non-neutral defaults so copy tests exercise it.
    hue: 30,
    saturation: -0.2,
    contrast: 0.25,
    exposure: -0.5,
    ...overrides,
  }
}

function makePhoto(overrides: Partial<AquarellePhotoEventInput> = {}): AquarellePhotoEvent {
  return createPhotoEvent(makeInput(overrides))
}

function makeStroke(ticks: number, recordedOrder: number): AquarellePayloadEvent {
  const pointCount = Math.max(1, ticks + 1)
  const raw: AquarelleStroke = {
    tool: 'brush',
    color: '#2244aa',
    params: { size: 8, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: Array.from({ length: pointCount }, (_, i) => ({
      x: 10 + i * 4,
      y: 32,
      p: 0.5,
      tx: 0,
      ty: 0,
      tw: 0,
    })),
    mutationId: 42,
    timestamp: recordedOrder,
  }
  return toStudioStroke(raw)
}

describe('createPhotoEvent', () => {
  it('returns the full photo event with a copied transform', () => {
    const transform = makeTransform()
    const event = createPhotoEvent(makeInput({ transform }))
    expect(event).toEqual({
      kind: 'photo',
      tick: 4,
      recordedOrder: 1234.5,
      photoId: 1,
      playFrame: 2,
      keyId: 'key-a',
      sourceRef: 'ref-a',
      transform: { x: 12, y: -8, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
      opacity: 0.8,
      projectWidth: 1920,
      blendMode: 'normal',
      reliefDepth: 0.8,
      hue: 30,
      saturation: -0.2,
      contrast: 0.25,
      exposure: -0.5,
    })
    expect(event.transform).not.toBe(transform)
    transform.x = 999
    expect(event.transform.x).toBe(12)
  })

  it('rejects every invalid field with a named RangeError', () => {
    const bad: Array<[Partial<AquarellePhotoEventInput>, string]> = [
      [{ tick: -1 }, 'tick'],
      [{ tick: 1.5 }, 'tick'],
      [{ tick: Number.NaN }, 'tick'],
      [{ recordedOrder: Number.NaN }, 'recordedOrder'],
      [{ recordedOrder: Number.POSITIVE_INFINITY }, 'recordedOrder'],
      [{ photoId: -1 }, 'photoId'],
      [{ photoId: 1.5 }, 'photoId'],
      [{ playFrame: -1 }, 'playFrame'],
      [{ playFrame: 1.5 }, 'playFrame'],
      [{ keyId: '' }, 'keyId'],
      [{ sourceRef: '' }, 'sourceRef'],
      [{ transform: makeTransform({ x: Number.NaN }) }, 'transform.x'],
      [{ transform: makeTransform({ rotation: Number.POSITIVE_INFINITY }) }, 'transform.rotation'],
      [{ transform: makeTransform({ scaleX: 0 }) }, 'transform.scaleX'],
      [{ transform: makeTransform({ scaleY: Number.NaN }) }, 'transform.scaleY'],
      [{ opacity: -0.1 }, 'opacity'],
      [{ opacity: 1.1 }, 'opacity'],
      [{ opacity: Number.NaN }, 'opacity'],
      [{ projectWidth: 0 }, 'projectWidth'],
      [{ projectWidth: -5 }, 'projectWidth'],
      [{ projectWidth: Number.NaN }, 'projectWidth'],
      [{ blendMode: 'difference' as never }, 'blendMode'],
      [{ blendMode: undefined as never }, 'blendMode'],
      [{ reliefDepth: -0.1 }, 'reliefDepth'],
      [{ reliefDepth: 1.1 }, 'reliefDepth'],
      [{ reliefDepth: Number.NaN }, 'reliefDepth'],
      [{ reliefDepth: undefined as never }, 'reliefDepth'],
      [{ hue: -180.1 }, 'hue'],
      [{ hue: 180.1 }, 'hue'],
      [{ hue: Number.NaN }, 'hue'],
      [{ hue: undefined as never }, 'hue'],
      [{ saturation: -1.1 }, 'saturation'],
      [{ saturation: 1.1 }, 'saturation'],
      [{ saturation: Number.NaN }, 'saturation'],
      [{ saturation: undefined as never }, 'saturation'],
      [{ contrast: -1.1 }, 'contrast'],
      [{ contrast: 1.1 }, 'contrast'],
      [{ contrast: Number.NaN }, 'contrast'],
      [{ contrast: undefined as never }, 'contrast'],
      [{ exposure: -2.1 }, 'exposure'],
      [{ exposure: 2.1 }, 'exposure'],
      [{ exposure: Number.NaN }, 'exposure'],
      [{ exposure: undefined as never }, 'exposure'],
    ]
    for (const [override, field] of bad) {
      let thrown: unknown
      try {
        createPhotoEvent(makeInput(override))
      } catch (error) {
        thrown = error
      }
      expect(thrown, `expected RangeError for ${field}`).toBeInstanceOf(RangeError)
      expect((thrown as Error).message, `message names ${field}`).toContain('createPhotoEvent')
      expect((thrown as Error).message).toContain(field)
    }
  })

  it('clonePhotoEvent copies the transform and keeps every field', () => {
    const event = makePhoto()
    const clone = clonePhotoEvent(event)
    expect(clone).toEqual(event)
    expect(clone).not.toBe(event)
    expect(clone.reliefDepth).toBe(0.8)
    expect(clone.transform).not.toBe(event.transform)
    clone.transform.rotation = 90
    expect(event.transform.rotation).toBe(30)
  })

  it('accepts all five blend modes and clonePhotoEvent copies blendMode', () => {
    for (const blendMode of ['normal', 'screen', 'multiply', 'overlay', 'add'] as const) {
      const event = makePhoto({ blendMode })
      expect(event.blendMode).toBe(blendMode)
      expect(isAquarellePhotoEvent(event)).toBe(true)
      expect(clonePhotoEvent(event).blendMode).toBe(blendMode)
    }
  })
})

describe('isAquarellePhotoEvent', () => {
  it('accepts a created event and rejects non-photo values', () => {
    const photo = makePhoto()
    expect(isAquarellePhotoEvent(photo)).toBe(true)
    expect(isAquarellePhotoEvent({ kind: 'dry', tick: 1, recordedOrder: 2 })).toBe(false)
    expect(isAquarellePhotoEvent(makeStroke(2, 3))).toBe(false)
    expect(isAquarellePhotoEvent(null)).toBe(false)
    expect(isAquarellePhotoEvent(undefined)).toBe(false)
    expect(isAquarellePhotoEvent('photo')).toBe(false)
    expect(isAquarellePhotoEvent({ kind: 'photo' })).toBe(false)
    // Every required field is validated.
    const valid = makePhoto() as unknown as Record<string, unknown>
    for (const field of [
      'tick',
      'recordedOrder',
      'photoId',
      'playFrame',
      'keyId',
      'sourceRef',
      'transform',
      'opacity',
      'projectWidth',
      'blendMode',
      'reliefDepth',
      'hue',
      'saturation',
      'contrast',
      'exposure',
    ]) {
      const missing = { ...valid }
      delete missing[field]
      expect(isAquarellePhotoEvent(missing), `missing ${field}`).toBe(false)
    }
    expect(isAquarellePhotoEvent({ ...valid, blendMode: 'difference' })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, opacity: 1.5 })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, reliefDepth: 1.5 })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, reliefDepth: Number.NaN })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, hue: 181 })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, saturation: -1.5 })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, saturation: 1.5 })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, contrast: -1.5 })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, exposure: 2.5 })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, sourceRef: '' })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, transform: { ...photo.transform, scaleX: 0 } })).toBe(false)
    expect(isAquarellePhotoEvent({ ...valid, transform: { ...photo.transform, rotation: Number.NaN } })).toBe(false)
  })
})

describe('photo ordering (tick, recordedOrder)', () => {
  it('payloadEventOrderKey returns the explicit tick and recordedOrder', () => {
    const photo = makePhoto({ tick: 3, recordedOrder: 5 })
    expect(payloadEventOrderKey(photo)).toEqual({ tick: 3, recordedOrder: 5 })
  })

  it('comparePayloadEvents orders strokes, dry and photo by tick then recordedOrder', () => {
    const stroke = makeStroke(5, 10)
    const dry = { kind: 'dry', tick: 3, recordedOrder: 20 } as const
    const photoEarly = makePhoto({ tick: 3, recordedOrder: 5, photoId: 1 })
    const photoLate = makePhoto({ tick: 7, recordedOrder: 1, photoId: 2 })
    const events: AquarellePayloadEvent[] = [photoLate, stroke, photoEarly, dry]
    const sorted = [...events].sort(comparePayloadEvents)
    expect(sorted[0]).toBe(photoEarly)
    expect(sorted[1]).toBe(dry)
    expect(sorted[2]).toBe(stroke)
    expect(sorted[3]).toBe(photoLate)
    expect(payloadEventOrderKey(sorted[0]!)).toEqual({ tick: 3, recordedOrder: 5 })
    expect(payloadEventOrderKey(sorted[1]!)).toEqual({ tick: 3, recordedOrder: 20 })
  })

  it('equal keys compare 0 and never throws on any union member', () => {
    const a = makePhoto({ tick: 2, recordedOrder: 9 })
    const b = makePhoto({ tick: 2, recordedOrder: 9, photoId: 2 })
    expect(comparePayloadEvents(a, b)).toBe(0)
    expect(comparePayloadEvents(a, a)).toBe(0)
    expect(() => comparePayloadEvents(makeStroke(1, 1), a)).not.toThrow()
    expect(isAquarelleDryEvent(a)).toBe(false)
  })
})

describe('payload codec photo arm', () => {
  it('serialize stamps schemaVersion 1 with a copied transform; parse round-trips', () => {
    const photo = makePhoto()
    const wire = serialize(photo)
    expect(wire.schemaVersion).toBe(AQUARELLE_SCHEMA_VERSION)
    expect(wire.schemaVersion).toBe(1)
    expect(wire.event).toEqual(photo)
    expect(wire.event).not.toBe(photo)
    ;(wire.event as AquarellePhotoEvent).transform.x = 777
    expect(photo.transform.x).toBe(12)
    const parsed = parse(serialize(photo))
    expect(parsed).toEqual(photo)
    if (parsed && isAquarellePhotoEvent(parsed)) {
      expect(parsed.transform).not.toBe(photo.transform)
    }
  })

  it('parse refuses malformed photo shapes without throwing', () => {
    const photo = makePhoto() as unknown as Record<string, unknown>
    const reject: unknown[] = [
      { ...photo, pts: [] },
      { ...photo, brushId: 'wc/round-medium' },
      { ...photo, brush: {} },
      { ...photo, tool: 'brush' },
      { ...photo, opacity: Number.NaN },
      { ...photo, opacity: 1.5 },
      { ...photo, reliefDepth: Number.NaN },
      { ...photo, reliefDepth: 1.5 },
      { ...photo, hue: 200 },
      { ...photo, saturation: 2 },
      { ...photo, contrast: Number.NaN },
      { ...photo, exposure: -3 },
      { ...photo, sourceRef: '' },
      { ...photo, blendMode: 'difference' },
      { ...photo, transform: { ...(photo['transform'] as object), scaleX: 0 } },
      { ...photo, transform: undefined },
      { schemaVersion: 2, event: photo },
      { schemaVersion: 1, event: { kind: 'gamma', tick: 1, recordedOrder: 2 } },
    ]
    for (const raw of reject) {
      expect(() => parse(raw)).not.toThrow()
      expect(parse(raw)).toBeNull()
    }
  })

  it('classifyAquarellePayloadFailure: null for a serialized photo, named refusal for malformed input', () => {
    const photo = makePhoto()
    expect(classifyAquarellePayloadFailure(serialize(photo))).toBeNull()
    expect(classifyAquarellePayloadFailure({ schemaVersion: 1, event: { kind: 'gamma' } })).toBe(
      'malformed-engine-payload',
    )
    expect(classifyAquarellePayloadFailure(null)).toBe('malformed-engine-payload')
  })
})

describe('photoSourcePlacementSignature (quick 261228-jgk)', () => {
  function makeSource(overrides: Partial<AquarellePhotoSourcePlacement> = {}): AquarellePhotoSourcePlacement {
    return {
      sourceRef: 'ref-a',
      transform: makeTransform(),
      opacity: 0.8,
      projectWidth: 1920,
      blendMode: 'normal',
      reliefDepth: 0.8,
      hue: 30,
      saturation: -0.2,
      contrast: 0.25,
      exposure: -0.5,
      ...overrides,
    }
  }

  it('identical placements give the same signature; every source field changes it', () => {
    const base = makeSource()
    expect(photoSourcePlacementSignature(base)).toBe(photoSourcePlacementSignature(makeSource()))
    const mutations: Array<[string, Partial<AquarellePhotoSourcePlacement>]> = [
      ['sourceRef', { sourceRef: 'ref-b' }],
      ['transform.x', { transform: makeTransform({ x: 13 }) }],
      ['transform.y', { transform: makeTransform({ y: -7 }) }],
      ['transform.scaleX', { transform: makeTransform({ scaleX: 1.6 }) }],
      ['transform.scaleY', { transform: makeTransform({ scaleY: 0.8 }) }],
      ['transform.rotation', { transform: makeTransform({ rotation: 31 }) }],
      ['opacity', { opacity: 0.7 }],
      ['projectWidth', { projectWidth: 1080 }],
      ['blendMode', { blendMode: 'screen' }],
      ['reliefDepth', { reliefDepth: 0.5 }],
      ['hue', { hue: 31 }],
      ['saturation', { saturation: -0.1 }],
      ['contrast', { contrast: 0.5 }],
      ['exposure', { exposure: 1 }],
    ]
    for (const [field, mutation] of mutations) {
      expect(photoSourcePlacementSignature(makeSource(mutation)), field).not.toBe(
        photoSourcePlacementSignature(base),
      )
    }
  })

  it('an AquarellePhotoEvent satisfies AquarellePhotoSourcePlacement', () => {
    const event = makePhoto()
    const source: AquarellePhotoSourcePlacement = event
    expect(photoSourcePlacementSignature(source)).toBe(photoSourcePlacementSignature(event))
    expect(photoSourcePlacementSignature(source)).toContain('ref-a')
    expect(photoSourcePlacementSignature(source).split('|')).toHaveLength(14)
  })
})
