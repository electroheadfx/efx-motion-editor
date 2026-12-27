// ============================================================
//  aquarelleBake.photoBase.test.ts — the bake's photo base
//  raster seam (quick 261227-e2b, GSD-QUICK-PROMPT-09).
//
//  Standing pins:
//    · photoBaseRaster is bound through the adapter's optional
//      setUnderlay seam with basePickup false at the placement's
//      script position, BEFORE the following stroke replays
//    · active placements accumulate cumulatively in script order
//    · a Blend recorded before the placement (and a trailing
//      placement) never binds
//    · both progressive paths (timed + fallback) bind before the
//      first feed of the following stroke
//    · a paintSeedVariation replay clears after resetSheet and
//      re-binds with a fresh bound counter per replay
//    · missing setUnderlay seam fails closed; a throwing raster
//      fails the bake; a null raster skips the bind
//    · option absent → no setUnderlay calls at all
// ============================================================

import { describe, expect, it } from 'vitest'
import type { EngineAdapter, StudioStroke } from '@efxlab/efx-paint-host'
import type { AquarelleStrokePayload } from '../payload/toStudioStroke'
import { toStudioStroke, type AquarelleStroke } from '../payload/toStudioStroke'
import type { AquarellePayloadEvent } from '../payload/dryEvent'
import { createPhotoEvent, type AquarellePhotoEvent } from '../payload/photoEvent'
import { createAquarelleBake } from './aquarelleBake'

/** Sentinel source the raster spy returns; identity-checked by the seam log. */
const SENTINEL = { sentinel: true } as unknown as HTMLCanvasElement

interface UnderlayCall {
  source: unknown
  basePickup: boolean | undefined
}

type UnderlaySeam = {
  setUnderlay?: (
    source: HTMLCanvasElement | HTMLImageElement | null,
    basePickup?: boolean,
  ) => void
}

function makeStroke(overrides: Partial<AquarelleStroke> = {}): StudioStroke<AquarelleStrokePayload> {
  const raw: AquarelleStroke = {
    tool: 'brush',
    color: '#2244aa',
    params: { size: 8, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: [
      { x: 4, y: 4, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 8, y: 4, p: 0.5, tx: 0, ty: 0, tw: 0 },
    ],
    mutationId: 7,
    timestamp: 1000,
    ...overrides,
  }
  return toStudioStroke(raw)
}

function makePhoto(overrides: Partial<Parameters<typeof createPhotoEvent>[0]> = {}): AquarellePhotoEvent {
  return createPhotoEvent({
    tick: 0,
    recordedOrder: 500,
    photoId: 1,
    playFrame: 0,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 1,
    projectWidth: 8,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  })
}

function makeFakeAdapter(width = 8, height = 8): {
  adapter: EngineAdapter<AquarelleStrokePayload>
  timeline: string[]
  underlayCalls: UnderlayCall[]
} {
  const canvas = { width, height } as unknown as HTMLCanvasElement
  const timeline: string[] = []
  const underlayCalls: UnderlayCall[] = []
  const adapter: EngineAdapter<AquarelleStrokePayload> = {
    engineId: 'efx-watercolor',
    payloadCodec: {
      serialize: (s: unknown) => s as StudioStroke<AquarelleStrokePayload>,
      parse: (s: unknown) => s as StudioStroke<AquarelleStrokePayload>,
    },
    setInputLocked: () => undefined,
    setAnimationMode: () => undefined,
    getStrokes: () => [],
    renderPartialStrokes: (entries) => {
      timeline.push(`feed:${entries.map((entry) => entry.pointCount).join(',')}`)
    },
    renderAllStrokes: () => undefined,
    exportCompositeCanvas: () => canvas,
    applyStroke: () => {
      timeline.push('apply')
    },
    stepTick: () => undefined,
    captureFrame: () => {
      timeline.push('capture')
      return canvas as unknown as CanvasImageSource
    },
    dispose: () => undefined,
  }
  return { adapter, timeline, underlayCalls }
}

/** Attach the optional setUnderlay extension seam to a fake adapter. */
function withUnderlaySeam(
  adapter: EngineAdapter<AquarelleStrokePayload>,
  timeline: string[],
  underlayCalls: UnderlayCall[],
): void {
  ;(adapter as unknown as UnderlaySeam).setUnderlay = (source, basePickup) => {
    underlayCalls.push({ source, basePickup })
    if (source === null) {
      timeline.push('underlay:null')
      return
    }
    const tag = source === SENTINEL ? 'sentinel' : 'other'
    timeline.push(`underlay:${tag}:${basePickup === false ? 'false' : 'true'}`)
  }
}

function makeRasterSpy(
  result: HTMLCanvasElement | HTMLImageElement | null = SENTINEL,
): { fn: (placements: readonly AquarellePhotoEvent[]) => HTMLCanvasElement | null; calls: Array<readonly AquarellePhotoEvent[]> } {
  const calls: Array<readonly AquarellePhotoEvent[]> = []
  return {
    calls,
    fn: (placements) => {
      calls.push(placements)
      return result as HTMLCanvasElement | null
    },
  }
}

describe('aquarelleBake photo base (quick 261227-e2b)', () => {
  it('legacy bake binds the photo base before the following stroke; a stroke before any placement binds nothing', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo = makePhoto({ photoId: 1, recordedOrder: 500 })
    const stroke = makeStroke({ mutationId: 1, timestamp: 1000 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([photo, stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([photo])
    const bindIndex = timeline.indexOf('underlay:sentinel:false')
    const applyIndex = timeline.indexOf('apply')
    expect(bindIndex).toBeGreaterThanOrEqual(0)
    expect(applyIndex).toBeGreaterThan(bindIndex)
    expect(underlayCalls.map((call) => [call.source, call.basePickup])).toEqual([
      [null, undefined],
      [SENTINEL, false],
    ])

    // A stroke with no placement before it: only the bake-start clear.
    const before = makeFakeAdapter()
    withUnderlaySeam(before.adapter, before.timeline, before.underlayCalls)
    const beforeSpy = makeRasterSpy()
    const bakeBefore = createAquarelleBake(before.adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: beforeSpy.fn,
    })
    const resultBefore = await bakeBefore.bake([makeStroke({ mutationId: 1, timestamp: 1000 })])
    expect(resultBefore.ok).toBe(true)
    expect(beforeSpy.calls).toHaveLength(0)
    expect(before.underlayCalls.map((call) => call.source)).toEqual([null])
    expect(before.timeline).not.toContain('underlay:sentinel:false')
  })

  it('binds cumulatively: active placements arrive in script order, one bind per changed stroke', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo1 = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photo2 = makePhoto({ photoId: 2, recordedOrder: 200 })
    const photo3 = makePhoto({ photoId: 3, recordedOrder: 300 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([
      photo1,
      photo2,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photo3,
      makeStroke({ mutationId: 2, timestamp: 2000 }),
      makeStroke({ mutationId: 3, timestamp: 3000 }),
    ])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(2)
    expect(spy.calls[0]).toEqual([photo1, photo2])
    expect(spy.calls[1]).toEqual([photo1, photo2, photo3])
    expect(underlayCalls.filter((call) => call.source !== null)).toEqual([
      { source: SENTINEL, basePickup: false },
      { source: SENTINEL, basePickup: false },
    ])
  })

  it('a Blend stroke recorded before the placement never binds the photo base', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const spy = makeRasterSpy()
    const photo = makePhoto({ recordedOrder: 500 })
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([makeStroke({ mutationId: 1, timestamp: 1000 }), photo])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(0)
    expect(underlayCalls.map((call) => call.source)).toEqual([null])
  })

  it('a trailing placement never binds and a photo-only script never calls the raster', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo1 = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photo2 = makePhoto({ photoId: 2, recordedOrder: 900 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([
      photo1,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photo2,
    ])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([photo1])
    expect(spy.calls.some((call) => call.includes(photo2))).toBe(false)

    // No strokes at all: the raster never runs.
    const photoOnly = makeFakeAdapter()
    withUnderlaySeam(photoOnly.adapter, photoOnly.timeline, photoOnly.underlayCalls)
    const photoOnlySpy = makeRasterSpy()
    const bakeOnly = createAquarelleBake(photoOnly.adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: photoOnlySpy.fn,
    })
    const resultOnly = await bakeOnly.bake([makePhoto()])
    expect(resultOnly.ok).toBe(true)
    expect(photoOnlySpy.calls).toHaveLength(0)
  })

  it('progressive fallback path (frameCount 1, recordedOrder 0) binds before the first feed', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo = makePhoto({ recordedOrder: 100 })
    const stroke = makeStroke({ mutationId: 1, timestamp: 0 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([photo, stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([photo])
    const bindIndex = timeline.indexOf('underlay:sentinel:false')
    const feedIndex = timeline.findIndex((entry) => entry.startsWith('feed:'))
    expect(bindIndex).toBeGreaterThanOrEqual(0)
    expect(feedIndex).toBeGreaterThan(bindIndex)
    expect(underlayCalls.filter((call) => call.source === SENTINEL)).toHaveLength(1)
  })

  it('progressive timed path (frameCount > 1, recordedOrder > 0) binds before the first feed', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo = makePhoto({ recordedOrder: 100 })
    const stroke = makeStroke({ mutationId: 1, timestamp: 1000 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([photo, stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(1)
    const bindIndex = timeline.indexOf('underlay:sentinel:false')
    const feedIndex = timeline.findIndex((entry) => entry.startsWith('feed:'))
    expect(bindIndex).toBeGreaterThanOrEqual(0)
    expect(feedIndex).toBeGreaterThan(bindIndex)
    // One bind for the whole timed replay of the single stroke.
    expect(underlayCalls.filter((call) => call.source === SENTINEL)).toHaveLength(1)
  })

  it('progressive timed path: a zero-point stroke after a placement still binds the photo base', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo = makePhoto({ recordedOrder: 100 })
    const zeroStroke = makeStroke({ mutationId: 2, timestamp: 1000, points: [] })
    const stroke = makeStroke({ mutationId: 1, timestamp: 2000 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([photo, zeroStroke, stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([photo])
    // The bind lands at the zero-point stroke's position, before the feed.
    expect(timeline.indexOf('underlay:sentinel:false')).toBeGreaterThanOrEqual(0)
    expect(timeline.findIndex((entry) => entry.startsWith('feed:'))).toBeGreaterThan(
      timeline.indexOf('underlay:sentinel:false'),
    )
    expect(underlayCalls.filter((call) => call.source === SENTINEL)).toHaveLength(1)
  })

  it('paintSeedVariation replay clears after resetSheet then re-binds with a fresh bound counter', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const seams = adapter as unknown as {
      setPaintSeedFrame: (frame: number | null) => void
      resetSheet: () => void
    }
    seams.setPaintSeedFrame = (frame) => {
      timeline.push(`seed:${frame}`)
    }
    seams.resetSheet = () => {
      timeline.push('reset')
    }
    const photo = makePhoto({ recordedOrder: 100 })
    const stroke = makeStroke({ mutationId: 1, timestamp: 1000 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      paintSeedVariation: 'progressive',
      photoBaseRaster: spy.fn,
    })
    const result = await bake.bake([photo, stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(3)
    for (const call of spy.calls) expect(call).toEqual([photo])
    const filtered = timeline.filter(
      (entry) =>
        entry === 'reset' ||
        entry.startsWith('underlay:') ||
        entry.startsWith('seed:') ||
        entry.startsWith('feed:'),
    )
    expect(filtered).toEqual([
      'underlay:null',
      'underlay:null',
      'seed:0',
      'underlay:sentinel:false',
      'feed:1',
      'reset',
      'underlay:null',
      'seed:1',
      'underlay:sentinel:false',
      'feed:1',
      'feed:2',
      'reset',
      'underlay:null',
      'seed:2',
      'underlay:sentinel:false',
      'feed:1',
      'feed:2',
    ])
    // Every replay bound the raster exactly once.
    expect(underlayCalls.filter((call) => call.source === SENTINEL)).toHaveLength(3)
  })

  it('fails closed when photoBaseRaster is set on an adapter without the setUnderlay seam', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter } = makeFakeAdapter()
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: () => SENTINEL,
      })
      const result = await bake.bake([makePhoto(), makeStroke({ mutationId: 1, timestamp: 1000 })])
      expect(result.ok, String(frameCount)).toBe(false)
      if (result.ok) continue
      expect(result.reason).toBe('failed')
      const message = String(result.cause instanceof Error ? result.cause.message : result.cause)
      expect(message).toContain('precondition')
      expect(message).toContain('photoBaseRaster needs the setUnderlay adapter seam')
    }
  })

  it('fails the bake when the raster throws — on legacy and progressive fallback paths', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      withUnderlaySeam(adapter, timeline, underlayCalls)
      let encodes = 0
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => {
          encodes += 1
          return new Uint8Array([1])
        },
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: () => {
          throw new Error('raster boom')
        },
      })
      const result = await bake.bake([
        makePhoto(),
        makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 }),
      ])
      expect(result.ok, String(frameCount)).toBe(false)
      if (result.ok) continue
      expect(result.reason).toBe('failed')
      const message = String(result.cause instanceof Error ? result.cause.message : result.cause)
      expect(message).toContain('raster boom')
      expect(encodes).toBe(0)
    }
  })

  it('skips the bind when the raster returns null and still succeeds', async () => {
    for (const frameCount of [undefined, 1, 3] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      withUnderlaySeam(adapter, timeline, underlayCalls)
      const spy = makeRasterSpy(null)
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: spy.fn,
      })
      const result = await bake.bake([
        makePhoto(),
        makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 }),
      ])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(spy.calls, String(frameCount)).toHaveLength(1)
      expect(underlayCalls.every((call) => call.source === null), String(frameCount)).toBe(true)
    }
  })

  it('leaves a bake without the option untouched — no setUnderlay calls at all', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const seamAdapter = makeFakeAdapter()
      withUnderlaySeam(seamAdapter.adapter, seamAdapter.timeline, seamAdapter.underlayCalls)
      const plainAdapter = makeFakeAdapter()
      const events: AquarellePayloadEvent[] = [
        makePhoto({ recordedOrder: 100 }),
        makeStroke({ mutationId: 1, timestamp: 1000 }),
      ]
      const options = {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
      }
      const resultA = await createAquarelleBake(seamAdapter.adapter, options).bake(events)
      const resultB = await createAquarelleBake(plainAdapter.adapter, options).bake(events)
      expect(resultA.ok, String(frameCount)).toBe(true)
      expect(resultB.ok, String(frameCount)).toBe(true)
      expect(seamAdapter.underlayCalls, String(frameCount)).toHaveLength(0)
      expect(seamAdapter.timeline, String(frameCount)).toEqual(plainAdapter.timeline)
    }
  })
})
