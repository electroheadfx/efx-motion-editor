// ============================================================
//  aquarelleBake.photoEvent.test.ts — the bake's photo placement
//  hook (quick 261217-s2u, D-01 / D-03 / D-04).
//
//  Standing pins:
//    · a photo event never reaches the adapter's applyStroke and
//      never enters the strokes list (tick replay unchanged)
//    · compositePhotoPlacements is awaited per produced frame
//      after the width/height resolution and before encodeWebp
//    · absent hook → frame unchanged; throwing hook → the turn
//      fails through the produce failure path
//    · photos group like Drys (frame of the following stroke,
//      trailing → frameSpan - 1) and stay active on later frames
//    · legacy path hands the accumulated photos to the next stroke
//      turn only (snapshot at that turn)
// ============================================================

import { describe, expect, it } from 'vitest'
import type { EngineAdapter, StudioStroke } from '@efxlab/efx-paint-host'
import type { AquarelleStrokePayload } from '../payload/toStudioStroke'
import { toStudioStroke, type AquarelleStroke } from '../payload/toStudioStroke'
import { isAquarelleDryEvent, type AquarellePayloadEvent } from '../payload/dryEvent'
import { createPhotoEvent, isAquarellePhotoEvent, type AquarellePhotoEvent } from '../payload/photoEvent'
import { createAquarelleBake } from './aquarelleBake'

interface MockImageData {
  width: number
  height: number
  data: Uint8ClampedArray
}

function makeMockCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement
  pixels: Uint8ClampedArray
} {
  const pixels = new Uint8ClampedArray(width * height * 4)
  const canvasRef: Record<string, unknown> = {
    width,
    height,
    toDataURL: () => 'data:image/webp;base64,AAAA',
    getContext: (id: string) => {
      if (id !== '2d') return null
      return {
        canvas: canvasRef,
        getImageData: (x: number, y: number, w: number, h: number): MockImageData => {
          const out = new Uint8ClampedArray(w * h * 4)
          for (let row = 0; row < h; row++) {
            for (let col = 0; col < w; col++) {
              const src = ((y + row) * width + (x + col)) * 4
              const dst = (row * w + col) * 4
              out[dst] = pixels[src] ?? 0
              out[dst + 1] = pixels[src + 1] ?? 0
              out[dst + 2] = pixels[src + 2] ?? 0
              out[dst + 3] = pixels[src + 3] ?? 0
            }
          }
          return { width: w, height: h, data: out }
        },
        putImageData: (imageData: MockImageData, x: number, y: number) => {
          for (let row = 0; row < imageData.height; row++) {
            for (let col = 0; col < imageData.width; col++) {
              const src = (row * imageData.width + col) * 4
              const dst = ((y + row) * width + (x + col)) * 4
              pixels[dst] = imageData.data[src] ?? 0
              pixels[dst + 1] = imageData.data[src + 1] ?? 0
              pixels[dst + 2] = imageData.data[src + 2] ?? 0
              pixels[dst + 3] = imageData.data[src + 3] ?? 0
            }
          }
        },
        createImageData: (w: number, h: number): MockImageData => ({
          width: w,
          height: h,
          data: new Uint8ClampedArray(w * h * 4),
        }),
        fillRect: (x: number, y: number, w: number, h: number) => {
          for (let row = 0; row < h; row++) {
            for (let col = 0; col < w; col++) {
              const dst = ((y + row) * width + (x + col)) * 4
              pixels[dst] = 10
              pixels[dst + 1] = 20
              pixels[dst + 2] = 30
              pixels[dst + 3] = 255
            }
          }
        },
      }
    },
  }
  return { canvas: canvasRef as unknown as HTMLCanvasElement, pixels }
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
  log: { applied: unknown[]; stepped: number[]; captures: number }
  canvas: HTMLCanvasElement
} {
  const { canvas } = makeMockCanvas(width, height)
  const log = { applied: [] as unknown[], stepped: [] as number[], captures: 0 }
  const adapter: EngineAdapter<AquarelleStrokePayload> = {
    engineId: 'efx-watercolor',
    payloadCodec: {
      serialize: (s: unknown) => s as StudioStroke<AquarelleStrokePayload>,
      parse: (s: unknown) => s as StudioStroke<AquarelleStrokePayload>,
    },
    setInputLocked: () => undefined,
    setAnimationMode: () => undefined,
    getStrokes: () => [],
    renderPartialStrokes: () => undefined,
    renderAllStrokes: () => undefined,
    exportCompositeCanvas: () => canvas,
    applyStroke: (stroke) => {
      log.applied.push(stroke)
      if (isAquarelleDryEvent(stroke)) return
      const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null
      if (ctx && typeof ctx.fillRect === 'function') ctx.fillRect(1, 1, 2, 2)
    },
    stepTick: (tick: number) => {
      log.stepped.push(tick)
    },
    captureFrame: () => {
      log.captures += 1
      return canvas as unknown as CanvasImageSource
    },
    dispose: () => undefined,
  }
  return { adapter, log, canvas }
}

interface HookCall {
  frame: unknown
  placements: readonly AquarellePhotoEvent[]
  frameIndex: number
  width: number
  height: number
}

describe('aquarelleBake photo events', () => {
  it('never passes a photo event to applyStroke and does not change stroke tick replay', async () => {
    const withPhoto = makeFakeAdapter()
    const bakeA = createAquarelleBake(withPhoto.adapter, { encodeWebp: async () => new Uint8Array([1]), width: 8, height: 8 })
    const eventsA: AquarellePayloadEvent[] = [
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      makePhoto(),
      makeStroke({ mutationId: 2, timestamp: 2000 }),
    ]
    const resultA = await bakeA.bake(eventsA)
    expect(resultA.ok).toBe(true)
    expect(withPhoto.log.applied).toHaveLength(2)
    expect(withPhoto.log.applied.some((event) => isAquarellePhotoEvent(event))).toBe(false)

    const withoutPhoto = makeFakeAdapter()
    const bakeB = createAquarelleBake(withoutPhoto.adapter, { encodeWebp: async () => new Uint8Array([1]), width: 8, height: 8 })
    const resultB = await bakeB.bake([
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      makeStroke({ mutationId: 2, timestamp: 2000 }),
    ])
    expect(resultB.ok).toBe(true)
    expect(withPhoto.log.stepped).toEqual(withoutPhoto.log.stepped)
  })

  it('awaits compositePhotoPlacements once per produced frame with the grouped placements', async () => {
    const { adapter } = makeFakeAdapter()
    const calls: HookCall[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      compositePhotoPlacements: (frame, placements, frameIndex, width, height) => {
        calls.push({ frame, placements, frameIndex, width, height })
        return frame
      },
    })
    const photo1 = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photo2 = makePhoto({ photoId: 2, recordedOrder: 200 })
    const photo3 = makePhoto({ photoId: 3, recordedOrder: 300 })
    const events: AquarellePayloadEvent[] = [
      photo1,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photo2,
      makeStroke({ mutationId: 2, timestamp: 7000 }),
      photo3,
    ]
    const result = await bake.bake(events)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.frames).toHaveLength(3)
    expect(calls.map((call) => call.frameIndex)).toEqual([0, 1, 2])
    for (const call of calls) {
      expect(call.width).toBe(8)
      expect(call.height).toBe(8)
    }
    const ids = (call: HookCall) => call.placements.map((placement) => placement.photoId)
    // stroke 1 starts on frame 0; stroke 2 on frame 2 (timed spacing).
    expect(ids(calls[0]!)).toEqual([1])
    expect(ids(calls[1]!)).toEqual([1])
    expect(ids(calls[2]!)).toEqual([1, 2, 3])
    // Timeline order within a frame: photo2 (before stroke 2) then the trailing photo3.
    expect(calls[2]!.placements[1]).toBe(photo2)
    expect(calls[2]!.placements[2]).toBe(photo3)
  })

  it('frameCount: 1 carries the photo recorded before its stroke on frame 0', async () => {
    const { adapter } = makeFakeAdapter()
    const calls: HookCall[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      compositePhotoPlacements: (frame, placements, frameIndex, width, height) => {
        calls.push({ frame, placements, frameIndex, width, height })
        return frame
      },
    })
    const photo = makePhoto({ photoId: 9 })
    const result = await bake.bake([photo, makeStroke({ mutationId: 1, timestamp: 1000 })])
    expect(result.ok).toBe(true)
    expect(calls).toHaveLength(1)
    expect(calls[0]!.frameIndex).toBe(0)
    expect(calls[0]!.placements.map((placement) => placement.photoId)).toEqual([9])
  })

  it('hands the coverage raster captured with the frame to compositePhotoPlacements', async () => {
    const { adapter } = makeFakeAdapter()
    const coverageCanvas = makeMockCanvas(8, 8).canvas
    ;(adapter as { captureCoverageFrame?: () => CanvasImageSource | null }).captureCoverageFrame =
      () => coverageCanvas as unknown as CanvasImageSource
    const coverages: unknown[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      compositePhotoPlacements: (frame, _placements, _frameIndex, _width, _height, coverage) => {
        coverages.push(coverage)
        return frame
      },
    })
    const result = await bake.bake([makePhoto(), makeStroke({ mutationId: 1, timestamp: 1000 })])
    expect(result.ok).toBe(true)
    expect(coverages).toEqual([coverageCanvas])
  })

  it('hands null coverage when the adapter exposes no coverage seam', async () => {
    const { adapter } = makeFakeAdapter()
    const coverages: unknown[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      compositePhotoPlacements: (frame, _placements, _frameIndex, _width, _height, coverage) => {
        coverages.push(coverage)
        return frame
      },
    })
    const result = await bake.bake([makePhoto(), makeStroke({ mutationId: 1, timestamp: 1000 })])
    expect(result.ok).toBe(true)
    expect(coverages).toEqual([null])
  })

  it('leaves the frame unchanged when the hook is absent', async () => {
    const { adapter, canvas } = makeFakeAdapter()
    const encoded: unknown[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async (frame) => {
        encoded.push(frame)
        return new Uint8Array([1])
      },
      width: 8,
      height: 8,
      frameCount: 1,
    })
    const result = await bake.bake([makePhoto(), makeStroke()])
    expect(result.ok).toBe(true)
    expect(encoded).toEqual([canvas])
  })

  it('fails the produce turn when the hook throws — never encodes the pre-photo frame', async () => {
    const { adapter } = makeFakeAdapter()
    let encodes = 0
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => {
        encodes += 1
        return new Uint8Array([1])
      },
      width: 8,
      height: 8,
      frameCount: 1,
      compositePhotoPlacements: () => {
        throw new Error('boom')
      },
    })
    const result = await bake.bake([makePhoto(), makeStroke()])
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('failed')
    expect(String(result.cause instanceof Error ? result.cause.message : result.cause)).toContain('produce')
    expect(String(result.cause instanceof Error ? result.cause.message : result.cause)).toContain('output frame 0')
    expect(encodes).toBe(0)
  })

  it('encodes the frame returned by the hook', async () => {
    const { adapter } = makeFakeAdapter()
    const replacement = makeMockCanvas(8, 8).canvas
    const encoded: unknown[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async (frame) => {
        encoded.push(frame)
        return new Uint8Array([7])
      },
      width: 8,
      height: 8,
      frameCount: 1,
      compositePhotoPlacements: () => replacement as unknown as CanvasImageSource,
    })
    const result = await bake.bake([makePhoto(), makeStroke()])
    expect(result.ok).toBe(true)
    expect(encoded).toEqual([replacement])
  })

  it('legacy path hands the accumulated photos to the next stroke turn only', async () => {
    const { adapter } = makeFakeAdapter()
    const calls: HookCall[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      compositePhotoPlacements: (frame, placements, frameIndex, width, height) => {
        calls.push({ frame, placements, frameIndex, width, height })
        return frame
      },
    })
    const photo1 = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photo2 = makePhoto({ photoId: 2, recordedOrder: 300 })
    const photo3 = makePhoto({ photoId: 3, recordedOrder: 900 })
    const events: AquarellePayloadEvent[] = [
      photo1,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photo2,
      makeStroke({ mutationId: 2, timestamp: 2000 }),
      photo3,
    ]
    const result = await bake.bake(events)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.frames).toHaveLength(2)
    expect(calls).toHaveLength(2)
    expect(calls[0]!.frameIndex).toBe(1)
    expect(calls[0]!.placements).toEqual([photo1])
    expect(calls[1]!.frameIndex).toBe(3)
    expect(calls[1]!.placements).toEqual([photo1, photo2])
    // A trailing photo with no following stroke never reaches a turn.
    expect(calls.some((call) => call.placements.includes(photo3))).toBe(false)
  })
})

interface DepositCall {
  frameIndex: number
  ids: number[]
  captures: number
}

describe('aquarelleBake decal relief deposits (Phase 67 / PROJ-13)', () => {
  it('OFF progressive deposits only the newly-added placements before each frame capture', async () => {
    const { adapter, log } = makeFakeAdapter()
    const calls: DepositCall[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      depositPhotoRelief: (placements, frameIndex) => {
        calls.push({
          frameIndex,
          ids: placements.map((placement) => placement.photoId),
          captures: log.captures,
        })
      },
    })
    const photo1 = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photo2 = makePhoto({ photoId: 2, recordedOrder: 200 })
    const photo3 = makePhoto({ photoId: 3, recordedOrder: 300 })
    const events: AquarellePayloadEvent[] = [
      photo1,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photo2,
      makeStroke({ mutationId: 2, timestamp: 7000 }),
      photo3,
    ]
    const result = await bake.bake(events)
    expect(result.ok).toBe(true)
    expect(calls.map((call) => [call.frameIndex, call.ids])).toEqual([
      [0, [1]],
      [2, [2, 3]],
    ])
    expect(calls.map((call) => call.captures)).toEqual([0, 2])
  })

  it('paintSeedVariation deposits the cumulative active placements after resetSheet on each frame', async () => {
    const { adapter, log } = makeFakeAdapter()
    const timeline: string[] = []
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
    const calls: DepositCall[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
      paintSeedVariation: 'progressive',
      depositPhotoRelief: (placements, frameIndex) => {
        calls.push({
          frameIndex,
          ids: placements.map((placement) => placement.photoId),
          captures: log.captures,
        })
        timeline.push(`deposit:${frameIndex}`)
      },
    })
    const photo1 = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photo2 = makePhoto({ photoId: 2, recordedOrder: 200 })
    const photo3 = makePhoto({ photoId: 3, recordedOrder: 300 })
    const events: AquarellePayloadEvent[] = [
      photo1,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photo2,
      makeStroke({ mutationId: 2, timestamp: 7000 }),
      photo3,
    ]
    const result = await bake.bake(events)
    expect(result.ok).toBe(true)
    expect(calls.map((call) => [call.frameIndex, call.ids])).toEqual([
      [0, [1]],
      [1, [1]],
      [2, [1, 2, 3]],
    ])
    expect(calls.map((call) => call.captures)).toEqual([0, 1, 2])
    // resetSheet precedes the frame 1 and frame 2 deposits (field wiped → re-deposit).
    expect(timeline).toEqual([
      'seed:0',
      'deposit:0',
      'reset',
      'seed:1',
      'deposit:1',
      'reset',
      'seed:2',
      'deposit:2',
    ])
  })

  it('legacy path deposits only the per-turn delta before capture, never the trailing photo', async () => {
    const { adapter, log } = makeFakeAdapter()
    const calls: DepositCall[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      depositPhotoRelief: (placements, frameIndex) => {
        calls.push({
          frameIndex,
          ids: placements.map((placement) => placement.photoId),
          captures: log.captures,
        })
      },
    })
    const photo1 = makePhoto({ photoId: 1, recordedOrder: 100 })
    const photo2 = makePhoto({ photoId: 2, recordedOrder: 300 })
    const photo3 = makePhoto({ photoId: 3, recordedOrder: 900 })
    const events: AquarellePayloadEvent[] = [
      photo1,
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      photo2,
      makeStroke({ mutationId: 2, timestamp: 2000 }),
      photo3,
    ]
    const result = await bake.bake(events)
    expect(result.ok).toBe(true)
    expect(calls.map((call) => [call.frameIndex, call.ids])).toEqual([
      [1, [1]],
      [3, [2]],
    ])
    expect(calls.map((call) => call.captures)).toEqual([0, 1])
  })

  it('awaits a promise-returning deposit hook before capture', async () => {
    const { adapter, canvas } = makeFakeAdapter()
    let resolved = false
    let resolvedAtCapture = false
    adapter.captureFrame = () => {
      resolvedAtCapture = resolved
      return canvas as unknown as CanvasImageSource
    }
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      depositPhotoRelief: async () => {
        await Promise.resolve()
        resolved = true
      },
    })
    const result = await bake.bake([makePhoto(), makeStroke()])
    expect(result.ok).toBe(true)
    expect(resolvedAtCapture).toBe(true)
  })

  it('fails the produce turn when the deposit hook throws — never captures or encodes the frame', async () => {
    const { adapter, log } = makeFakeAdapter()
    let encodes = 0
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => {
        encodes += 1
        return new Uint8Array([1])
      },
      width: 8,
      height: 8,
      frameCount: 1,
      depositPhotoRelief: () => {
        throw new Error('boom')
      },
    })
    const result = await bake.bake([makePhoto(), makeStroke()])
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.reason).toBe('failed')
    expect(String(result.cause instanceof Error ? result.cause.message : result.cause)).toContain('produce')
    expect(String(result.cause instanceof Error ? result.cause.message : result.cause)).toContain('output frame 0')
    expect(encodes).toBe(0)
    expect(log.captures).toBe(0)
  })

  it('leaves the bake unchanged when the deposit hook is absent', async () => {
    const { adapter } = makeFakeAdapter()
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
    })
    const result = await bake.bake([makePhoto(), makeStroke()])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.frames).toHaveLength(1)
  })
})

describe('aquarelleBake relief shade capture (Phase 67 / PROJ-13, D-19)', () => {
  type ShadeSeam = { captureReliefShadeFrame?: () => CanvasImageSource | null }

  it('captures the relief shade after the deposit and hands it to compositePhotoPlacements', async () => {
    const { adapter } = makeFakeAdapter()
    const order: string[] = []
    const shadeCanvas = makeMockCanvas(8, 8).canvas
    ;(adapter as unknown as ShadeSeam).captureReliefShadeFrame = () => {
      order.push('shade')
      return shadeCanvas as unknown as CanvasImageSource
    }
    const handles: unknown[] = []
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      depositPhotoRelief: () => {
        order.push('deposit')
      },
      compositePhotoPlacements: (frame, _placements, _frameIndex, _width, _height, _coverage, reliefShade) => {
        order.push('composite')
        handles.push(reliefShade)
        return frame
      },
    })
    const result = await bake.bake([makePhoto(), makeStroke({ mutationId: 1, timestamp: 1000 })])
    expect(result.ok).toBe(true)
    expect(order).toEqual(['deposit', 'shade', 'composite'])
    expect(handles).toEqual([shadeCanvas])
  })

  it('captures the shade on every OFF frame whose active placements keep the field shaded', async () => {
    const { adapter } = makeFakeAdapter()
    let shadeCaptures = 0
    ;(adapter as unknown as ShadeSeam).captureReliefShadeFrame = () => {
      shadeCaptures += 1
      return makeMockCanvas(8, 8).canvas as unknown as CanvasImageSource
    }
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 3,
    })
    const events: AquarellePayloadEvent[] = [
      makePhoto({ photoId: 1, recordedOrder: 100 }),
      makeStroke({ mutationId: 1, timestamp: 1000 }),
      makeStroke({ mutationId: 2, timestamp: 7000 }),
    ]
    const result = await bake.bake(events)
    expect(result.ok).toBe(true)
    // OFF keeps the relief field across frames: the placement stays active on
    // every frame, so every frame needs its shade raster.
    expect(shadeCaptures).toBe(3)
  })

  it('skips the shade capture when no placement is active on any frame', async () => {
    const { adapter } = makeFakeAdapter()
    let shadeCaptures = 0
    ;(adapter as unknown as ShadeSeam).captureReliefShadeFrame = () => {
      shadeCaptures += 1
      return null
    }
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
    })
    const result = await bake.bake([makeStroke()])
    expect(result.ok).toBe(true)
    expect(shadeCaptures).toBe(0)
  })

  it('hands null shade when the adapter exposes no seam, and degrades a throwing seam to null', async () => {
    for (const mode of ['absent', 'throw'] as const) {
      const { adapter } = makeFakeAdapter()
      if (mode === 'throw') {
        ;(adapter as unknown as ShadeSeam).captureReliefShadeFrame = () => {
          throw new Error('shade boom')
        }
      }
      const handles: unknown[] = []
      const bake = createAquarelleBake(adapter, {
        encodeWebp: async () => new Uint8Array([1]),
        width: 8,
        height: 8,
        frameCount: 1,
        compositePhotoPlacements: (frame, _placements, _frameIndex, _width, _height, _coverage, reliefShade) => {
          handles.push(reliefShade)
          return frame
        },
      })
      const result = await bake.bake([makePhoto(), makeStroke({ mutationId: 1, timestamp: 1000 })])
      expect(result.ok, mode).toBe(true)
      expect(handles, mode).toEqual([null])
    }
  })

  it('drops the relief shade when poseFrame deforms the captured frame (same rule as coverage)', async () => {
    const { adapter } = makeFakeAdapter()
    ;(adapter as unknown as ShadeSeam).captureReliefShadeFrame = () =>
      makeMockCanvas(8, 8).canvas as unknown as CanvasImageSource
    const handled: Array<{ coverage: unknown; reliefShade: unknown }> = []
    const posed = makeMockCanvas(8, 8).canvas
    const bake = createAquarelleBake(adapter, {
      encodeWebp: async () => new Uint8Array([1]),
      width: 8,
      height: 8,
      frameCount: 1,
      poseFrame: () => posed as unknown as CanvasImageSource,
      compositePhotoPlacements: (frame, _placements, _frameIndex, _width, _height, coverage, reliefShade) => {
        handled.push({ coverage, reliefShade })
        return frame
      },
    })
    const result = await bake.bake([makePhoto(), makeStroke({ mutationId: 1, timestamp: 1000 })])
    expect(result.ok).toBe(true)
    expect(handled).toEqual([{ coverage: null, reliefShade: null }])
  })
})
