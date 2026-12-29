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
import { createPhotoEvent, type AquarellePhotoEvent, type AquarellePhotoSourcePlacement } from '../payload/photoEvent'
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
  setPhotoBase?: (source: HTMLCanvasElement | HTMLImageElement | null, opacity?: number) => void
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

/** Attach the optional setUnderlay + setPhotoBase extension seams to a fake adapter. */
function withUnderlaySeam(
  adapter: EngineAdapter<AquarelleStrokePayload>,
  timeline: string[],
  underlayCalls: UnderlayCall[],
  photoBaseCalls: unknown[] = [],
  photoBaseOpacityCalls: unknown[] = [],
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
  ;(adapter as unknown as UnderlaySeam).setPhotoBase = (source, opacity) => {
    photoBaseCalls.push(source)
    photoBaseOpacityCalls.push(opacity)
    if (source === null) {
      timeline.push('photoBase:null')
      return
    }
    const tag = source === SENTINEL ? 'sentinel' : 'other'
    timeline.push(`photoBase:${tag}`)
  }
}

function makeRasterSpy(
  result: HTMLCanvasElement | HTMLImageElement | null = SENTINEL,
): { fn: (placements: readonly AquarellePhotoSourcePlacement[]) => HTMLCanvasElement | null; calls: Array<readonly AquarellePhotoSourcePlacement[]> } {
  const calls: Array<readonly AquarellePhotoSourcePlacement[]> = []
  return {
    calls,
    fn: (placements) => {
      calls.push(placements)
      return result as HTMLCanvasElement | null
    },
  }
}

function makeSource(overrides: Partial<AquarellePhotoSourcePlacement> = {}): AquarellePhotoSourcePlacement {
  return {
    sourceRef: 'reference-source',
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

  it('fails closed when photoBaseRaster is set on an adapter without the setPhotoBase seam', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter } = makeFakeAdapter()
      ;(adapter as unknown as UnderlaySeam).setUnderlay = () => undefined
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
      expect(message).toContain('photoBaseRaster needs the setPhotoBase adapter seam')
    }
  })

  it('binds setPhotoBase with the raster right after setUnderlay(raster, false) at each bind', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
      const photo = makePhoto({ recordedOrder: 100 })
      const stroke = makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 })
      const spy = makeRasterSpy()
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: spy.fn,
      })
      const result = await bake.bake([photo, stroke])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(photoBaseCalls, String(frameCount)).toEqual([null, SENTINEL])
      const bindIndex = timeline.indexOf('underlay:sentinel:false')
      expect(bindIndex, String(frameCount)).toBeGreaterThanOrEqual(0)
      expect(timeline[bindIndex + 1], String(frameCount)).toBe('photoBase:sentinel')
      expect(timeline.indexOf('photoBase:null'), String(frameCount)).toBeGreaterThanOrEqual(0)
      expect(timeline.indexOf('photoBase:null'), String(frameCount)).toBeLessThan(bindIndex)
    }
  })

  it('clears setPhotoBase(null) at bake start, after resetSheet on replay, and at the legacy pre-clear', async () => {
    // Progressive path with paintSeedVariation: start clear + one clear per replay.
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    const photoBaseCalls: unknown[] = []
    withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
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
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      paintSeedVariation: 'progressive',
      photoBaseRaster: makeRasterSpy().fn,
    })
    const result = await bake.bake([photo, stroke])
    expect(result.ok).toBe(true)
    expect(photoBaseCalls).toEqual([null, null, SENTINEL, null, SENTINEL, null, SENTINEL])
    const filtered = timeline.filter(
      (entry) =>
        entry === 'reset' ||
        entry.startsWith('underlay:') ||
        entry.startsWith('photoBase:') ||
        entry.startsWith('seed:') ||
        entry.startsWith('feed:'),
    )
    expect(filtered).toEqual([
      'underlay:null',
      'photoBase:null',
      'underlay:null',
      'photoBase:null',
      'seed:0',
      'underlay:sentinel:false',
      'photoBase:sentinel',
      'feed:1',
      'reset',
      'underlay:null',
      'photoBase:null',
      'seed:1',
      'underlay:sentinel:false',
      'photoBase:sentinel',
      'feed:1',
      'feed:2',
      'reset',
      'underlay:null',
      'photoBase:null',
      'seed:2',
      'underlay:sentinel:false',
      'photoBase:sentinel',
      'feed:1',
      'feed:2',
    ])

    // Legacy path: the pre-clear runs before the bind.
    const legacy = makeFakeAdapter()
    const legacyPhotoBaseCalls: unknown[] = []
    withUnderlaySeam(legacy.adapter, legacy.timeline, legacy.underlayCalls, legacyPhotoBaseCalls)
    const legacyBake = createAquarelleBake(legacy.adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: makeRasterSpy().fn,
    })
    const legacyResult = await legacyBake.bake([makePhoto({ recordedOrder: 100 }), stroke])
    expect(legacyResult.ok).toBe(true)
    expect(legacyPhotoBaseCalls).toEqual([null, SENTINEL])
    const clearIndex = legacy.timeline.indexOf('photoBase:null')
    const bindIndex = legacy.timeline.indexOf('underlay:sentinel:false')
    expect(clearIndex).toBeGreaterThanOrEqual(0)
    expect(clearIndex).toBeLessThan(bindIndex)
    expect(legacy.timeline[bindIndex + 1]).toBe('photoBase:sentinel')
  })

  it('a bake without the photoBaseRaster option never calls setPhotoBase', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
      })
      const result = await bake.bake([
        makePhoto({ recordedOrder: 100 }),
        makeStroke({ mutationId: 1, timestamp: 1000 }),
      ])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(photoBaseCalls, String(frameCount)).toHaveLength(0)
      expect(timeline.filter((entry) => entry.startsWith('photoBase:'))).toHaveLength(0)
    }
  })

  it('binds a photo with a later playFrame that precedes the stroke in payload order, and never a placement recorded after the stroke', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
      const photo = makePhoto({ photoId: 1, recordedOrder: 100, playFrame: 4 })
      const stroke = makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 })
      const spy = makeRasterSpy()
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: spy.fn,
      })
      const result = await bake.bake([photo, stroke])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(spy.calls, String(frameCount)).toHaveLength(1)
      expect(spy.calls[0], String(frameCount)).toEqual([photo])
      expect(photoBaseCalls, String(frameCount)).toEqual([null, SENTINEL])
    }

    // A placement recorded AFTER a stroke never enters that stroke's bind —
    // asserted on setPhotoBase (the underlay pin covers the sibling seam).
    const after = makeFakeAdapter()
    const afterPhotoBaseCalls: unknown[] = []
    withUnderlaySeam(after.adapter, after.timeline, after.underlayCalls, afterPhotoBaseCalls)
    const photoEarly = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photoLate = makePhoto({ photoId: 2, recordedOrder: 900, playFrame: 4 })
    const lateSpy = makeRasterSpy()
    const lateBake = createAquarelleBake(after.adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: lateSpy.fn,
    })
    const lateResult = await lateBake.bake([
      photoEarly,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photoLate,
    ])
    expect(lateResult.ok).toBe(true)
    expect(lateSpy.calls).toHaveLength(1)
    expect(lateSpy.calls[0]).toEqual([photoEarly])
    expect(afterPhotoBaseCalls).toEqual([null, SENTINEL])
    expect(afterPhotoBaseCalls.filter((call) => call === SENTINEL)).toHaveLength(1)
  })
})

describe('aquarelleBake photoBaseReference seam (quick 261228-jgk)', () => {
  it('binds the reference placement for a photoPrint stroke at its start frame (timed path)', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    const photoBaseCalls: unknown[] = []
    withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
    const reference = makeSource()
    const stroke = makeStroke({ tool: 'photoPrint', mutationId: 1, timestamp: 1000 })
    const frames: number[] = []
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      photoBaseRaster: spy.fn,
      photoBaseReference: (frame) => {
        frames.push(frame)
        return reference
      },
    })
    const result = await bake.bake([stroke])
    expect(result.ok).toBe(true)
    expect(frames).toEqual([0])
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([reference])
    expect(photoBaseCalls).toEqual([null, SENTINEL])
    const bindIndex = timeline.indexOf('underlay:sentinel:false')
    const feedIndex = timeline.findIndex((entry) => entry.startsWith('feed:'))
    expect(bindIndex).toBeGreaterThanOrEqual(0)
    expect(timeline[bindIndex + 1]).toBe('photoBase:sentinel')
    expect(feedIndex).toBeGreaterThan(bindIndex)
  })

  it('the reference wins over a recorded snapshot for a photoPrint stroke', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo = makePhoto({ recordedOrder: 100 })
    const reference = makeSource({ sourceRef: 'reference-source' })
    const stroke = makeStroke({ tool: 'photoPrint', mutationId: 1, timestamp: 0 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      photoBaseRaster: spy.fn,
      photoBaseReference: () => reference,
    })
    const result = await bake.bake([photo, stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([reference])
    expect(spy.calls[0]).not.toEqual([photo])
  })

  it('a null resolver result falls back to the recorded snapshot as shipped', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const photo = makePhoto({ recordedOrder: 100 })
    const stroke = makeStroke({ tool: 'photoPrint', mutationId: 1, timestamp: 0 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      photoBaseRaster: spy.fn,
      photoBaseReference: () => null,
    })
    const result = await bake.bake([photo, stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([photo])
  })

  it('re-binds only when the reference placement signature changes', async () => {
    // Changed signature: two photoPrint strokes, the second resolver call
    // returns a changed transform → two binds.
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const first = makeSource()
    const changed = makeSource({
      transform: { x: 5, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    })
    const answers: Array<AquarellePhotoSourcePlacement | null> = [first, changed]
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      photoBaseRaster: spy.fn,
      photoBaseReference: () => answers.shift() ?? null,
    })
    const result = await bake.bake([
      makeStroke({ tool: 'photoPrint', mutationId: 1, timestamp: 1000 }),
      makeStroke({ tool: 'photoPrint', mutationId: 2, timestamp: 2000 }),
    ])
    expect(result.ok).toBe(true)
    expect(spy.calls).toHaveLength(2)
    expect(spy.calls[0]).toEqual([first])
    expect(spy.calls[1]).toEqual([changed])
    expect(underlayCalls.filter((call) => call.source === SENTINEL)).toHaveLength(2)

    // Identical signature: two photoPrint strokes resolving the same source
    // bind once.
    const same = makeFakeAdapter()
    withUnderlaySeam(same.adapter, same.timeline, same.underlayCalls)
    const constant = makeSource()
    const sameSpy = makeRasterSpy()
    const bakeSame = createAquarelleBake(same.adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      photoBaseRaster: sameSpy.fn,
      photoBaseReference: () => constant,
    })
    const resultSame = await bakeSame.bake([
      makeStroke({ tool: 'photoPrint', mutationId: 1, timestamp: 1000 }),
      makeStroke({ tool: 'photoPrint', mutationId: 2, timestamp: 2000 }),
    ])
    expect(resultSame.ok).toBe(true)
    expect(sameSpy.calls).toHaveLength(1)
    expect(sameSpy.calls[0]).toEqual([constant])
    expect(same.underlayCalls.filter((call) => call.source === SENTINEL)).toHaveLength(1)
  })

  it('never synthesizes a photo event: the compositor and relief deposit see nothing', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const reference = makeSource()
    const stroke = makeStroke({ tool: 'photoPrint', mutationId: 1, timestamp: 0 })
    const deposited: Array<readonly AquarellePhotoEvent[]> = []
    const composited: Array<readonly AquarellePhotoEvent[]> = []
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      photoBaseRaster: spy.fn,
      photoBaseReference: () => reference,
      depositPhotoRelief: (placements) => {
        deposited.push(placements)
      },
      compositePhotoPlacements: (frame, placements) => {
        composited.push(placements)
        return frame
      },
    })
    const result = await bake.bake([stroke])
    expect(result.ok).toBe(true)
    expect(spy.calls).toEqual([[reference]])
    expect(deposited).toHaveLength(0)
    expect(composited).toHaveLength(0)
  })

  it('quick 261228-moi: a watercolor-response photoPrint stroke binds the reference by tool (response-id-agnostic)', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    const photoBaseCalls: unknown[] = []
    withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
    const reference = makeSource()
    const frames: number[] = []
    // The stroke carries a watercolor response id — the record gate reads the
    // recorded tool 'photoPrint' only.
    const stroke = makeStroke({ tool: 'photoPrint', brushId: 'round', mutationId: 1, timestamp: 1000 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      photoBaseRaster: spy.fn,
      photoBaseReference: (frame) => {
        frames.push(frame)
        return reference
      },
    })
    const result = await bake.bake([stroke])
    expect(result.ok).toBe(true)
    expect(frames).toEqual([0])
    expect(spy.calls).toHaveLength(1)
    expect(spy.calls[0]).toEqual([reference])
    expect(photoBaseCalls).toEqual([null, SENTINEL])
  })

  it('quick 261228-moi: a watercolor-response brush stroke never calls the resolver and binds no photo base', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    const photoBaseCalls: unknown[] = []
    withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
    const reference = makeSource()
    let resolverCalls = 0
    // Same watercolor response id, tool 'brush' — the tool-based gate excludes it.
    const stroke = makeStroke({ tool: 'brush', brushId: 'round', mutationId: 1, timestamp: 1000 })
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      photoBaseRaster: spy.fn,
      photoBaseReference: () => {
        resolverCalls++
        return reference
      },
    })
    const result = await bake.bake([stroke])
    expect(result.ok).toBe(true)
    expect(resolverCalls).toBe(0)
    expect(spy.calls).toHaveLength(0)
    expect(photoBaseCalls.filter((call) => call === SENTINEL)).toHaveLength(0)
  })

  it('the frame-less legacy bake rejects photoBaseReference fail-closed', async () => {
    const { adapter, timeline, underlayCalls } = makeFakeAdapter()
    withUnderlaySeam(adapter, timeline, underlayCalls)
    const spy = makeRasterSpy()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      photoBaseRaster: spy.fn,
      photoBaseReference: () => makeSource(),
    })
    const result = await bake.bake([
      makeStroke({ tool: 'photoPrint', mutationId: 1, timestamp: 1000 }),
    ])
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('failed')
    const message = String(result.cause instanceof Error ? result.cause.message : result.cause)
    expect(message).toContain('photoBaseReference needs an explicit frameCount')
    expect(spy.calls).toHaveLength(0)
  })
})

describe('aquarelleBake photoBasePickupRaster split (quick 261228-qv5)', () => {
  const PICKUP_SENTINEL = { pickup: true } as unknown as HTMLCanvasElement

  it('binds setUnderlay(pickup, false) with the pickup raster and setPhotoBase with the reveal raster, before the stroke replays', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
      const photo = makePhoto({ recordedOrder: 100 })
      const stroke = makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 })
      const rasterSpy = makeRasterSpy(SENTINEL)
      const pickupSpy = makeRasterSpy(PICKUP_SENTINEL)
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: rasterSpy.fn,
        photoBasePickupRaster: pickupSpy.fn,
      })
      const result = await bake.bake([photo, stroke])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(rasterSpy.calls, String(frameCount)).toHaveLength(1)
      expect(pickupSpy.calls, String(frameCount)).toHaveLength(1)
      expect(pickupSpy.calls[0], String(frameCount)).toEqual([photo])
      expect(photoBaseCalls, String(frameCount)).toEqual([null, SENTINEL])
      expect(
        underlayCalls.map((call) => [call.source, call.basePickup]),
        String(frameCount),
      ).toEqual([
        [null, undefined],
        [PICKUP_SENTINEL, false],
      ])
      const bindIndex = timeline.indexOf('underlay:other:false')
      expect(bindIndex, String(frameCount)).toBeGreaterThanOrEqual(0)
      expect(timeline[bindIndex + 1], String(frameCount)).toBe('photoBase:sentinel')
      const replayIndex = timeline.findIndex(
        (entry) => entry === 'apply' || entry.startsWith('feed:'),
      )
      expect(replayIndex, String(frameCount)).toBeGreaterThan(bindIndex)
    }
  })

  it('a null pickup skips the underlay bind while setPhotoBase still binds the reveal raster', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
      const photo = makePhoto({ recordedOrder: 100 })
      const stroke = makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 })
      const pickupSpy = makeRasterSpy(null)
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: makeRasterSpy(SENTINEL).fn,
        photoBasePickupRaster: pickupSpy.fn,
      })
      const result = await bake.bake([photo, stroke])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(pickupSpy.calls, String(frameCount)).toHaveLength(1)
      // Only the bake-start null clear — no underlay bind for the placement.
      expect(underlayCalls.map((call) => call.source), String(frameCount)).toEqual([null])
      expect(photoBaseCalls, String(frameCount)).toEqual([null, SENTINEL])
      expect(timeline.includes('underlay:other:false'), String(frameCount)).toBe(false)
    }
  })

  it('option absent keeps the shipped single-raster bind (same raster object to both seams)', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls)
      const photo = makePhoto({ recordedOrder: 100 })
      const stroke = makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 })
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: makeRasterSpy(SENTINEL).fn,
      })
      const result = await bake.bake([photo, stroke])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(underlayCalls.filter((call) => call.source !== null), String(frameCount)).toEqual([
        { source: SENTINEL, basePickup: false },
      ])
      expect(photoBaseCalls, String(frameCount)).toEqual([null, SENTINEL])
    }
  })

  it('photoBasePickupRaster without photoBaseRaster fails closed on both paths', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      withUnderlaySeam(adapter, timeline, underlayCalls)
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBasePickupRaster: () => SENTINEL,
      })
      const result = await bake.bake([makePhoto({ recordedOrder: 100 }), makeStroke({ mutationId: 1, timestamp: 1000 })])
      expect(result.ok, String(frameCount)).toBe(false)
      if (result.ok) continue
      expect(result.reason, String(frameCount)).toBe('failed')
      const message = String(result.cause instanceof Error ? result.cause.message : result.cause)
      expect(message, String(frameCount)).toContain('precondition')
      expect(message, String(frameCount)).toContain('photoBasePickupRaster needs the photoBaseRaster option')
    }
  })
})

describe('aquarelleBake photoBaseOpacity (2026-12-29 — photo opacity = brush opacity)', () => {
  it('forwards the option value to setPhotoBase beside the raster on both paths', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      const photoBaseOpacityCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls, photoBaseOpacityCalls)
      const photo = makePhoto({ recordedOrder: 100 })
      const stroke = makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 })
      const opacityCalls: Array<readonly AquarellePhotoSourcePlacement[]> = []
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: makeRasterSpy(SENTINEL).fn,
        photoBaseOpacity: (placements) => {
          opacityCalls.push(placements)
          return 0.33
        },
      })
      const result = await bake.bake([photo, stroke])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(opacityCalls, String(frameCount)).toEqual([[photo]])
      // The bake-start clear passes no opacity; the bind carries 0.33.
      expect(photoBaseOpacityCalls, String(frameCount)).toEqual([undefined, 0.33])
      expect(photoBaseCalls, String(frameCount)).toEqual([null, SENTINEL])
    }
  })

  it('absent option forwards 1 (the shipped full print) at each bind', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      const photoBaseCalls: unknown[] = []
      const photoBaseOpacityCalls: unknown[] = []
      withUnderlaySeam(adapter, timeline, underlayCalls, photoBaseCalls, photoBaseOpacityCalls)
      const photo = makePhoto({ recordedOrder: 100 })
      const stroke = makeStroke({ mutationId: 1, timestamp: frameCount === 1 ? 0 : 1000 })
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseRaster: makeRasterSpy(SENTINEL).fn,
      })
      const result = await bake.bake([photo, stroke])
      expect(result.ok, String(frameCount)).toBe(true)
      expect(photoBaseOpacityCalls, String(frameCount)).toEqual([undefined, 1])
    }
  })

  it('photoBaseOpacity without photoBaseRaster fails closed on both paths', async () => {
    for (const frameCount of [undefined, 1] as const) {
      const { adapter, timeline, underlayCalls } = makeFakeAdapter()
      withUnderlaySeam(adapter, timeline, underlayCalls)
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        ...(frameCount === undefined ? {} : { frameCount }),
        photoBaseOpacity: () => 0.33,
      })
      const result = await bake.bake([makePhoto({ recordedOrder: 100 }), makeStroke({ mutationId: 1, timestamp: 1000 })])
      expect(result.ok, String(frameCount)).toBe(false)
      if (result.ok) continue
      expect(result.reason, String(frameCount)).toBe('failed')
      const message = String(result.cause instanceof Error ? result.cause.message : result.cause)
      expect(message, String(frameCount)).toContain('precondition')
      expect(message, String(frameCount)).toContain('photoBaseOpacity needs the photoBaseRaster option')
    }
  })
})
