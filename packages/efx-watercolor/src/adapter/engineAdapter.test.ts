// ============================================================
//  engineAdapter — tracer behaviors (56-01 / 56-12).
//
//  Pins on the thinnest end-to-end aquarelle path:
//    1. spectral mix: yellow + blue is green-dominant (subtractive)
//    2. payload round-trip: traceSeed = hashMutationId, cuisson clamp
//    3. fail-closed: payloadCodec.parse(malformed) === null, never throws
//
//  GPU pins (E2E deposit, determinism A2, stepping law) need a real
//  WebGL2 context — vitest is blind there (project law
//  `feedback_live_evidence_over_unit_probes`). They run only when
//  WebGL2 is present and close on live/disk UAT A1/A2 otherwise.
//
//  Standing-pin family (paintVersionDisciplineContract /
//  hostGenericityRoundTrip) — normal vitest .test.ts, no new config.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { hashMutationId, mixStrokeSeed } from '@efxlab/efx-paint-host'
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation'
import { mixSpectral } from '@efxlab/efx-spectral'
import {
  createAquarelleEngineAdapter,
  engineToolForAquarelleTool,
  resolveBakePaperPreset,
  resolveStrokeBaseColor,
  resolveStrokeColorFeed,
  resolveStrokeColors,
  resolveStrokeWidthFactors,
  resolveTipColorFeed,
  strokeRandomForMutationId,
} from './engineAdapter'
import { PAPERS } from '../playground/papers'
import { DEFAULT_SOLID_TUNING, type SolidTuning } from '../playground/bristles'
import type { WatercolorEngine } from '../playground/Engine'
import { pigmentFromHex } from '../playground/spectral'
import type { AquarelleStrokePayload } from '../payload/toStudioStroke'
import { toStudioStroke, DIFFUSION_CAP } from '../payload/toStudioStroke'
import type { AquarelleStroke } from '../payload/toStudioStroke'
import type { AquarelleAnchor } from '../payload/vectorPath'
import { ANCHOR_WIDTH_DEFAULT, ANCHOR_WIDTH_MAX, ANCHOR_WIDTH_MIN } from '../vector/spine'

// ---------------------------------------------------------------------------
// WebGL2 gate — GPU pins skip cleanly when the context cannot exist.
// ---------------------------------------------------------------------------

function hasWebGL2(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    return Boolean(gl && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')))
  } catch {
    return false
  }
}

const gpu = hasWebGL2()

// ---------------------------------------------------------------------------
// Canvas helper — a real canvas for GPU runs, a 2d stub otherwise.
// ---------------------------------------------------------------------------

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
      }
    },
  }
  return { canvas: canvasRef as unknown as HTMLCanvasElement, pixels }
}

function makeSurface(width: number, height: number): HTMLCanvasElement {
  if (gpu && typeof document !== 'undefined') {
    const c = document.createElement('canvas')
    c.width = width
    c.height = height
    return c
  }
  return makeMockCanvas(width, height).canvas
}

function alphaAt(pixels: Uint8ClampedArray, width: number, x: number, y: number): number {
  return pixels[(y * width + x) * 4 + 3] ?? 0
}

function frameBytes(frame: CanvasImageSource): Uint8ClampedArray {
  const canvas = frame as HTMLCanvasElement
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('captureFrame did not return a 2d canvas')
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
  return img.data
}

function makeStrokePayload(overrides: Partial<AquarelleStroke> = {}): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#2244aa',
    params: { size: 12, water: 50, flow: 50 },
    brushId: 'wc/round-medium',
    points: [
      { x: 0.3, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 0.4, y: 0.5, p: 0.6, tx: 0, ty: 0, tw: 0 },
      { x: 0.5, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0 },
      { x: 0.6, y: 0.5, p: 0.4, tx: 0, ty: 0, tw: 0 },
    ],
    mutationId: 42,
    timestamp: 1000,
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// 1. Spectral mix — subtractive, not RGB average
// ---------------------------------------------------------------------------

describe('resolveBakePaperPreset (261027 UAT round 9)', () => {
  // On-disk evidence: the live sheet painted on 'paper/toned-sand' (preset
  // 'toned') while every Move/Apply bake resolved the same Studio id to
  // 'cold'. The two sheets' tooth differed, and the re-bake lost most of the
  // wash density the artist saw.
  const host = PAPERS.find((preset) => preset.id === 'toned')!
  const paper = { paperId: 'paper/toned-sand', grainStrength: 0.35, grainScale: 1 }

  it('uses the host-resolved preset for a Studio paper id instead of cold', () => {
    expect(resolveBakePaperPreset(paper, host)).toBe(host)
  })

  it('prefers a matching vendor preset id over the host preset', () => {
    const cold = PAPERS.find((preset) => preset.id === 'cold')!
    expect(resolveBakePaperPreset({ ...paper, paperId: 'cold' }, host)).toBe(cold)
  })

  it('falls back to the host preset when no paper rides the bake, and to the default for an unknown id', () => {
    expect(resolveBakePaperPreset(undefined, host)).toBe(host)
    expect(resolveBakePaperPreset(paper)).toBe(PAPERS[0])
  })
})

describe('spectral mix', () => {
  it('yellow + blue returns a green-dominant colour (g > r and g > b)', () => {
    const mixed = mixSpectral([255, 255, 0], [0, 0, 255], 0.5)
    expect(mixed[1]).toBeGreaterThan(mixed[0])
    expect(mixed[1]).toBeGreaterThan(mixed[2])
  })
})

// ---------------------------------------------------------------------------
// 2. Payload round-trip — traceSeed law + cuisson clamp
// ---------------------------------------------------------------------------

describe('toStudioStroke payload round-trip', () => {
  it('projects traceSeed = hashMutationId(mutationId) and clamps cuisson to [0, 600]', () => {
    const runtime = makeStrokePayload({ diffusionFrames: 1200 })
    const projected = toStudioStroke(runtime)

    expect(projected.traceSeed).toBe(hashMutationId(42))
    expect(projected.cuisson).toBe(DIFFUSION_CAP)
    expect(projected.cuisson).toBeGreaterThanOrEqual(0)
    expect(projected.cuisson).toBeLessThanOrEqual(600)

    const adapter = createAquarelleEngineAdapter()
    const reparsed = adapter.payloadCodec.parse(adapter.payloadCodec.serialize(projected))
    expect(reparsed).not.toBeNull()
    expect(reparsed?.traceSeed).toBe(hashMutationId(42))
    expect(reparsed?.cuisson).toBe(DIFFUSION_CAP)

    const zeroCuisson = toStudioStroke(makeStrokePayload({ diffusionFrames: 0 }))
    expect(zeroCuisson.cuisson).toBe(0)

    const clamped = toStudioStroke(makeStrokePayload({ diffusionFrames: 250 }))
    expect(clamped.cuisson).toBe(250)

    adapter.dispose()
  })

  it('serialize/parse round-trips a minimal AquarelleStrokePayload', () => {
    const adapter = createAquarelleEngineAdapter()
    const runtime = makeStrokePayload()
    const projected = toStudioStroke(runtime)
    const reparsed = adapter.payloadCodec.parse(adapter.payloadCodec.serialize(projected))

    expect(reparsed).not.toBeNull()
    expect(reparsed?.engine.brushId).toBe('wc/round-medium')
    expect(reparsed?.engine.tool).toBe('brush')
    expect(reparsed?.traceSeed).toBe(hashMutationId(42))
    expect(reparsed?.pts.length).toBe(4)
    adapter.dispose()
  })

  it('payload stores CANONICAL AQUA-04 globals, not mapped 0..1 values', () => {
    const adapter = createAquarelleEngineAdapter()
    const runtime = makeStrokePayload({
      params: { size: 12, water: 50, load: 50, flow: 50, bleed: 50, dry: 50, edge: 50, granulation: 50 },
    })
    const projected = toStudioStroke(runtime)
    const reparsed = adapter.payloadCodec.parse(adapter.payloadCodec.serialize(projected))

    // Canonical: size is 1..400 px, the rest 0..100. Mapped would be 0..1.
    expect(reparsed?.engine.params['size']).toBe(12)
    expect(reparsed?.engine.params['water']).toBe(50)
    expect(reparsed?.engine.params['load']).toBe(50)
    expect(reparsed?.engine.params['granulation']).toBe(50)
    adapter.dispose()
  })
})

// ---------------------------------------------------------------------------
// 2b. Payload → engine tool mapping (quick 261121-mtu) — explicit, pinned
// ---------------------------------------------------------------------------

describe('engineToolForAquarelleTool (quick 261121-mtu)', () => {
  it("maps the paint-only 'watercolor' payload to the engine's 'brush' through the table", () => {
    // The intent is the TABLE entry, not the unknown-tool fallback: a
    // 'watercolor' stroke deposits through the engine's brush mode.
    expect(engineToolForAquarelleTool('watercolor')).toBe('brush')
    expect(engineToolForAquarelleTool('brush')).toBe('brush')
    expect(engineToolForAquarelleTool('water')).toBe('water')
    expect(engineToolForAquarelleTool('blender')).toBe('blender')
    expect(engineToolForAquarelleTool('lift')).toBe('lift')
  })

  it("falls back to 'brush' for a genuinely unknown string (fail-closed, separate from the table)", () => {
    expect(engineToolForAquarelleTool('fill')).toBe('brush')
    expect(engineToolForAquarelleTool('')).toBe('brush')
    // Quick 261225-hvk: the removed pen tool no longer resolves through the table.
    expect(engineToolForAquarelleTool('pen')).toBe('brush')
  })
})

// ---------------------------------------------------------------------------
// 3. Fail-closed parse
// ---------------------------------------------------------------------------

describe('payloadCodec fail-closed', () => {
  it('parse(malformed) returns null and never throws', () => {
    const adapter = createAquarelleEngineAdapter()
    const malformed: unknown[] = [
      null,
      undefined,
      0,
      'nope',
      {},
      { pts: 'not-an-array' },
      { pts: [], ticks: 'NaN', cuisson: 0, motion: null, brushId: 1, toolOverrides: {}, traceSeed: 1, recordedOrder: 1, playFrame: null, color: null, engine: {} },
      { pts: [{ x: 'bad' }], ticks: 1, cuisson: 0, motion: null, brushId: 'x', toolOverrides: {}, traceSeed: 1, recordedOrder: 1, playFrame: null, color: null, engine: {} },
      { pts: [], ticks: -1, cuisson: 0, motion: null, brushId: 'x', toolOverrides: {}, traceSeed: 1, recordedOrder: 1, playFrame: null, color: null, engine: {} },
    ]

    for (const raw of malformed) {
      expect(() => adapter.payloadCodec.parse(raw)).not.toThrow()
      expect(adapter.payloadCodec.parse(raw)).toBeNull()
    }

    adapter.dispose()
  })
})

// ---------------------------------------------------------------------------
// 4. GPU pins — E2E deposit, determinism (A2), stepping law.
//    Skipped without WebGL2; close on live/disk UAT A1/A2.
// ---------------------------------------------------------------------------

describe.skipIf(!gpu)('EngineAdapter GPU (WebGL2 required)', () => {
  it('applyStroke + stepTick + captureFrame paints the stroke and leaves the far corner transparent (A5)', () => {
    const width = 64
    const height = 64
    const canvas = makeSurface(width, height)

    const adapter = createAquarelleEngineAdapter({ width, height, canvas })
    adapter.applyStroke(toStudioStroke(makeStrokePayload()))
    for (let tick = 0; tick <= 8; tick++) adapter.stepTick(tick)

    const pixels = frameBytes(adapter.captureFrame())

    let painted = 0
    for (let y = 24; y < 40; y++) {
      for (let x = 16; x < 48; x++) {
        if (alphaAt(pixels, width, x, y) > 0) painted++
      }
    }
    expect(painted).toBeGreaterThan(0)

    expect(alphaAt(pixels, width, 0, 0)).toBe(0)
    expect(alphaAt(pixels, width, width - 1, height - 1)).toBe(0)

    adapter.dispose()
  })

  it('two fresh applyStroke/stepTick/captureFrame runs produce byte-identical pixels (A2)', () => {
    const width = 64
    const height = 64
    const projected: StudioStroke<AquarelleStrokePayload> = toStudioStroke(makeStrokePayload())

    const runOnce = (): Uint8ClampedArray => {
      const canvas = makeSurface(width, height)
      const adapter = createAquarelleEngineAdapter({ width, height, canvas })
      adapter.applyStroke(projected)
      for (let tick = 0; tick <= 8; tick++) adapter.stepTick(tick)
      const bytes = frameBytes(adapter.captureFrame())
      adapter.dispose()
      return bytes
    }

    const a = runOnce()
    const b = runOnce()
    expect(a.length).toBe(b.length)
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true)
  })

  it('stepTick advances the sim after applyStroke (one stepping law)', () => {
    const width = 64
    const height = 64
    const canvas = makeSurface(width, height)
    const adapter = createAquarelleEngineAdapter({ width, height, canvas })

    adapter.applyStroke(toStudioStroke(makeStrokePayload({ mutationId: 7, timestamp: 1 })))
    const afterDeposit = frameBytes(adapter.captureFrame())

    for (let tick = 0; tick < 12; tick++) adapter.stepTick(tick)
    const afterSteps = frameBytes(adapter.captureFrame())

    expect(Buffer.from(afterDeposit).equals(Buffer.from(afterSteps))).toBe(false)
    expect(alphaAt(afterSteps, width, 0, 0)).toBe(0)
    adapter.dispose()
  })

  it('a Dry event force-dries at its tick (D-15) and never at frame indices (P4)', () => {
    const width = 32
    const height = 32
    const canvas = makeSurface(width, height)
    const adapter = createAquarelleEngineAdapter({ width, height, canvas })

    adapter.applyStroke(toStudioStroke(makeStrokePayload({ mutationId: 8, timestamp: 2 })))
    adapter.applyStroke({ kind: 'dry', tick: 3 } as unknown as StudioStroke<AquarelleStrokePayload>)

    const pixels = frameBytes(adapter.captureFrame())
    let painted = 0
    for (let i = 3; i < pixels.length; i += 4) {
      if ((pixels[i] ?? 0) > 0) painted++
    }
    expect(painted).toBeGreaterThan(0)
    adapter.dispose()
  })
})

// ---------------------------------------------------------------------------
// 5. 261029-bks — the clock-only idle-gap seam.
//    `skipTicks` mirrors `stepTick`'s guard: a disposed adapter (or one with
//    no engine) returns BEFORE any clock add, so the virtual clock can never
//    diverge from a no-skip run.
// ---------------------------------------------------------------------------

describe('skipTicks (261029-bks)', () => {
  it('exposes the seam and never throws — including after dispose', () => {
    const adapter = createAquarelleEngineAdapter()

    expect(typeof adapter.skipTicks).toBe('function')
    expect(() => adapter.skipTicks(0, 10)).not.toThrow()

    adapter.dispose()
    expect(() => adapter.skipTicks(0, 10)).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 6. 261030-v1t — the per-frame paint salt seams.
//    setPaintSeedFrame / resetSheet are optional EXTENSION seams on the
//    adapter (the host EngineAdapter interface is untouched). The salt is a
//    pure mix of (traceSeed, output frame): the same salt reproduces the
//    pixels, an adjacent salt changes them, and resetSheet never re-rolls the
//    paper. The seam contract below is context-free; the pixel pins need
//    WebGL2 and close on live/disk UAT otherwise.
// ---------------------------------------------------------------------------

describe('paint seed salt seams (261030-v1t)', () => {
  it('exposes setPaintSeedFrame and resetSheet, total even without a WebGL2 engine', () => {
    const adapter = createAquarelleEngineAdapter()

    expect(typeof adapter.setPaintSeedFrame).toBe('function')
    expect(typeof adapter.resetSheet).toBe('function')
    expect(() => adapter.setPaintSeedFrame(3)).not.toThrow()
    expect(() => adapter.resetSheet()).not.toThrow()
    expect(() => adapter.setPaintSeedFrame(null)).not.toThrow()

    adapter.dispose()
    // dispose() nulls the engine — the seams stay total, never throw.
    expect(() => adapter.resetSheet()).not.toThrow()
    expect(() => adapter.setPaintSeedFrame(1)).not.toThrow()
  })

  it('sources its salt from the pure host mix of (traceSeed, frame)', () => {
    const stroke = toStudioStroke(makeStrokePayload())
    // The adapter keys configure() with seededRandom(mixStrokeSeed(traceSeed, frame))
    // when a frame is set — pinning the pair here keeps a refactor from silently
    // re-keying the stream.
    const frame0 = mixStrokeSeed(stroke.traceSeed || 1, 0)
    const frame1 = mixStrokeSeed(stroke.traceSeed || 1, 1)
    expect(frame0).toBe(1370007503)
    expect(frame1).not.toBe(frame0)
    // No salt => today's exact key: seededRandom(stroke.traceSeed || 1).
    expect(mixStrokeSeed(stroke.traceSeed || 1, 0)).not.toBe(stroke.traceSeed)
  })
})

// ---------------------------------------------------------------------------
// 7. 261031-cf9 — the persisted per-stroke paint seed salt.
//    The salt rides `engine.params` and is folded into `traceSeed` by the ONE
//    projection, so the adapter keeps reading a single host field. OFF (no
//    key) is byte-identical to today.
// ---------------------------------------------------------------------------

describe('persisted paint seed salt (261031-cf9)', () => {
  it('keeps a salted traceSeed through the adapter payload acceptance', () => {
    const adapter = createAquarelleEngineAdapter()
    const salted = toStudioStroke(
      makeStrokePayload({ params: { size: 12, water: 50, flow: 50, paintSeedSalt: 3 } }),
    )

    expect(salted.traceSeed).toBe(mixStrokeSeed(hashMutationId(42), 3))

    const reparsed = adapter.payloadCodec.parse(adapter.payloadCodec.serialize(salted))
    expect(reparsed).not.toBeNull()
    expect(reparsed?.traceSeed).toBe(mixStrokeSeed(hashMutationId(42), 3))
    expect(reparsed?.engine.params['paintSeedSalt']).toBe(3)
    adapter.dispose()
  })
})

describe.skipIf(!gpu)('per-frame paint salt GPU (WebGL2 required)', () => {
  const width = 64
  const height = 64

  const paintFresh = (salt: number | null): Uint8ClampedArray => {
    const canvas = makeSurface(width, height)
    const adapter = createAquarelleEngineAdapter({ width, height, canvas })
    adapter.setPaintSeedFrame(salt)
    adapter.applyStroke(toStudioStroke(makeStrokePayload()))
    for (let tick = 0; tick <= 8; tick++) adapter.stepTick(tick)
    const bytes = frameBytes(adapter.captureFrame())
    adapter.dispose()
    return bytes
  }

  it('resetSheet leaves the paper-only export byte-identical and clears the paint', () => {
    const canvas = makeSurface(width, height)
    const adapter = createAquarelleEngineAdapter({ width, height, canvas })

    const blank = frameBytes(adapter.captureFrame())
    adapter.applyStroke(toStudioStroke(makeStrokePayload()))
    const painted = frameBytes(adapter.captureFrame())
    expect(Buffer.from(painted).equals(Buffer.from(blank))).toBe(false)

    adapter.resetSheet()
    const afterReset = frameBytes(adapter.captureFrame())
    expect(Buffer.from(afterReset).equals(Buffer.from(blank))).toBe(true)
    adapter.dispose()
  })

  it('salt j, reset, salt j again is byte-identical (the same frame reproduces)', () => {
    const canvas = makeSurface(width, height)
    const adapter = createAquarelleEngineAdapter({ width, height, canvas })
    const paint = (salt: number): Uint8ClampedArray => {
      adapter.setPaintSeedFrame(salt)
      adapter.applyStroke(toStudioStroke(makeStrokePayload()))
      for (let tick = 0; tick <= 8; tick++) adapter.stepTick(tick)
      return frameBytes(adapter.captureFrame())
    }

    const first = paint(3)
    adapter.resetSheet()
    const again = paint(3)
    expect(Buffer.from(again).equals(Buffer.from(first))).toBe(true)
    adapter.dispose()
  })

  it('salt j versus j+1 changes the captured pixels', () => {
    const a = paintFresh(3)
    const b = paintFresh(4)
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(false)
  })

  it('absence of a salt keeps today’s stream: two fresh null-salt runs are byte-identical', () => {
    const a = paintFresh(null)
    const b = paintFresh(null)
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 8. 61-04 — the sparse width profile bridge (VEC-03).
//    `resolveStrokeWidthFactors` is the ONE bridge from the persisted sparse
//    anchor factors (61-02 spine) to the engine's per-sample finite channel.
//    It is pure — no clock, no RNG, no engine-state write — runs once per
//    active stroke, and its derived array is never persisted. Non-GPU: every
//    law is arithmetic over the pure spine module; the real-pixel proof lives
//    in probe/vector-spine (`--scenario width`).
// ---------------------------------------------------------------------------

describe('resolveStrokeWidthFactors (61-04)', () => {
  // Three anchors on the test grid's y = 0.5 line: default, 1.8, default.
  // The middle factor is the authored maximum the engine must carry.
  const SPARSE_ANCHORS: readonly AquarelleAnchor[] = [
    { x: 0.3, y: 0.5, kind: 'auto' },
    { x: 0.5, y: 0.5, kind: 'auto', width: 1.8 },
    { x: 0.6, y: 0.5, kind: 'auto' },
  ]

  const projected = (anchors: readonly AquarelleAnchor[] | undefined) => {
    const stroke = toStudioStroke(makeStrokePayload(anchors === undefined ? {} : { anchors }))
    return { stroke, payload: stroke.engine, pts: stroke.pts }
  }

  it('reads null without anchors — a hand-painted stroke carries no width data', () => {
    const absent = projected(undefined)
    expect(resolveStrokeWidthFactors(absent.payload, absent.pts)).toBeNull()

    const empty = projected([])
    expect(resolveStrokeWidthFactors(empty.payload, empty.pts)).toBeNull()
  })

  it('reads null for a uniform profile — every anchor at the default factor', () => {
    const uniform = projected([
      { x: 0.3, y: 0.5, kind: 'auto' },
      { x: 0.5, y: 0.5, kind: 'auto', width: ANCHOR_WIDTH_DEFAULT },
      { x: 0.6, y: 0.5, kind: 'auto' },
    ])
    expect(resolveStrokeWidthFactors(uniform.payload, uniform.pts)).toBeNull()
  })

  it('derives one Float32Array entry per point: authored maximum, held ends', () => {
    const { payload, pts } = projected(SPARSE_ANCHORS)
    const factors = resolveStrokeWidthFactors(payload, pts)

    expect(factors).toBeInstanceOf(Float32Array)
    expect(factors?.length).toBe(pts.length)

    const values = Array.from(factors!)
    expect(Math.max(...values)).toBeGreaterThan(1.7)
    expect(Math.max(...values)).toBeLessThanOrEqual(1.8)
    expect(values[0]).toBeCloseTo(1, 5)
    expect(values[values.length - 1]).toBeCloseTo(1, 5)
  })

  it('two consecutive resolutions are element-wise identical (pure, no clock/RNG)', () => {
    const { payload, pts } = projected(SPARSE_ANCHORS)
    const first = resolveStrokeWidthFactors(payload, pts)
    const second = resolveStrokeWidthFactors(payload, pts)

    expect(second).not.toBeNull()
    expect(second?.length).toBe(first?.length)
    for (let index = 0; index < (first?.length ?? 0); index++) {
      expect(second![index]).toBe(first![index])
    }
  })

  it('a one-point grid reads the first anchor factor', () => {
    const { payload } = projected([
      { x: 0.3, y: 0.5, kind: 'auto', width: 1.8 },
      { x: 0.6, y: 0.5, kind: 'auto' },
    ])
    const single: StudioPoint = { x: 0.3, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0, tick: 0 }
    const factors = resolveStrokeWidthFactors(payload, [single])

    expect(factors).not.toBeNull()
    expect(factors!.length).toBe(1)
    expect(factors![0]).toBeCloseTo(1.8, 5)
  })

  it('holds out-of-range factors at the nearest published end, always finite', () => {
    const maxAuthored = ANCHOR_WIDTH_MAX + 7
    const { payload, pts } = projected([
      { x: 0.3, y: 0.5, kind: 'auto', width: maxAuthored },
      { x: 0.5, y: 0.5, kind: 'auto', width: 0.05 },
      { x: 0.6, y: 0.5, kind: 'auto' },
    ])
    const factors = resolveStrokeWidthFactors(payload, pts)

    expect(factors).not.toBeNull()
    const values = Array.from(factors!)
    for (const value of values) {
      expect(Number.isFinite(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(ANCHOR_WIDTH_MIN)
      expect(value).toBeLessThanOrEqual(ANCHOR_WIDTH_MAX)
      // No extrapolation: nothing reads beyond what was authored.
      expect(value).toBeLessThanOrEqual(maxAuthored)
    }
    // Grid x = 0.3 / 0.4 / 0.5 / 0.6: the oversized anchor holds its clamped
    // maximum at index 0, the undersized one holds the clamped minimum at
    // index 2 (the 0.4 sample interpolates between them), and the trailing
    // anchor keeps the default.
    expect(values[0]).toBeCloseTo(ANCHOR_WIDTH_MAX, 5)
    expect(values[2]).toBeCloseTo(ANCHOR_WIDTH_MIN, 5)
    expect(values[values.length - 1]).toBeCloseTo(ANCHOR_WIDTH_DEFAULT, 5)
  })

  it('feeds the factor at both script calls inside feedDueSample (source contract)', () => {
    const adapterSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'engineAdapter.ts'),
      'utf8',
    )
    const feedStart = adapterSource.indexOf('const feedDueSample')
    expect(feedStart).toBeGreaterThan(-1)
    const feed = adapterSource.slice(feedStart, adapterSource.indexOf('return {', feedStart))
    expect(feed.length).toBeGreaterThan(0)

    const lines = feed.split('\n')
    const moveLine = lines.find((line) => line.includes('scriptMove('))
    expect(moveLine).toBeDefined()

    // The width factor is the argument AFTER the 2D tilt pair at both call
    // sites — begin(...tiltX, tiltY, widthFactor) / move(...tiltX, tiltY,
    // widthFactor). A refactor that drops it silently reverts to the capped
    // footprint (C-03), so the source contract pins it. 261111-wd6 appends
    // the per-sample pigment after it — the width stays untouched.
    const beginBlock = feed.slice(feed.indexOf('scriptBegin('), feed.indexOf('scriptMove('))
    expect(beginBlock).toContain('widthFactor,')
    expect(beginBlock).toContain('samplePigment,')
    expect(moveLine!.trimEnd().endsWith('widthFactor, samplePigment)')).toBe(true)
    // Both read the per-sample entry derived once at activation.
    expect(feed).toContain('active.widths')
    expect(feed).toContain('active.colors')
    // Indexed by the sample's OWN position: every read precedes the advance.
    expect(feed.indexOf('active.widths')).toBeLessThan(feed.indexOf('active.index += 1'))
    expect(feed.indexOf('active.colors')).toBeLessThan(feed.indexOf('active.index += 1'))
  })
})

// ---------------------------------------------------------------------------
// 9. 261111-wd6 — the per-vertex colour bridge.
//    `resolveStrokeBaseColor` is the ONE resolution of a stroke's base colour
//    (stroke-level wins over the engine payload, exactly as `configure()` has
//    always read it). `resolveStrokeColors` is the pure per-sample pigment
//    bridge, derived once per active stroke; null means the engine keeps the
//    pigment `configure()` installed, so a colourless stroke is unchanged.
//    Non-GPU: pure arithmetic over the spine's colour law.
// ---------------------------------------------------------------------------

describe('resolveStrokeBaseColor / resolveStrokeColors (261111-wd6)', () => {
  // Same grid as the width describe: default, red, default.
  const COLORED_ANCHORS: readonly AquarelleAnchor[] = [
    { x: 0.3, y: 0.5, kind: 'auto' },
    { x: 0.5, y: 0.5, kind: 'auto', color: '#ff0000' },
    { x: 0.6, y: 0.5, kind: 'auto' },
  ]

  const projected = (anchors: readonly AquarelleAnchor[] | undefined) =>
    toStudioStroke(makeStrokePayload(anchors === undefined ? {} : { anchors }))

  it('resolves the base colour from the stroke first, then the engine payload', () => {
    const stroke = projected(undefined)
    expect(resolveStrokeBaseColor(stroke)).toBe('#2244aa')

    const topLevelOnly = { ...stroke, color: '#103c65', engine: { ...stroke.engine, color: null } }
    expect(resolveStrokeBaseColor(topLevelOnly)).toBe('#103c65')

    // Divergent: the stroke-level colour wins, exactly like configure().
    const divergent = { ...stroke, color: '#ff0000', engine: { ...stroke.engine, color: '#0000ff' } }
    expect(resolveStrokeBaseColor(divergent)).toBe('#ff0000')

    const absent = { ...stroke, color: null, engine: { ...stroke.engine, color: null } }
    expect(resolveStrokeBaseColor(absent)).toBeNull()

    const empty = { ...stroke, color: '', engine: { ...stroke.engine, color: null } }
    expect(resolveStrokeBaseColor(empty)).toBeNull()
  })

  it('reads null when there is nothing to derive', () => {
    const absent = projected(undefined)
    expect(resolveStrokeColors(absent, absent.pts)).toBeNull()

    const empty = projected([])
    expect(resolveStrokeColors(empty, empty.pts)).toBeNull()

    // No anchor names its own colour: configure()'s pigment stays
    // authoritative, so today's stream is byte-identical.
    const uniform = projected([
      { x: 0.3, y: 0.5, kind: 'auto' },
      { x: 0.6, y: 0.5, kind: 'auto' },
    ])
    expect(resolveStrokeColors(uniform, uniform.pts)).toBeNull()

    // No base colour: nothing to inherit and nothing to derive.
    const noBase = projected(COLORED_ANCHORS)
    const stripped = { ...noBase, color: null, engine: { ...noBase.engine, color: null } }
    expect(resolveStrokeColors(stripped, noBase.pts)).toBeNull()
  })

  it('derives one pigment per point: authored peak, held ends', () => {
    const stroke = projected(COLORED_ANCHORS)
    const colors = resolveStrokeColors(stroke, stroke.pts)

    expect(Array.isArray(colors)).toBe(true)
    expect(colors!.length).toBe(stroke.pts.length)
    expect(colors![0]).toEqual(pigmentFromHex('#2244aa'))
    expect(colors![colors!.length - 1]).toEqual(pigmentFromHex('#2244aa'))

    // A grid point exactly on the red anchor reads pure red.
    const onAnchor: StudioPoint = { x: 0.5, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0, tick: 0 }
    expect(resolveStrokeColors(stroke, [onAnchor])![0]).toEqual(pigmentFromHex('#ff0000'))
  })

  it('derives the sampled colours from the winning base colour at both ends', () => {
    const stroke = projected(COLORED_ANCHORS)

    const topLevelOnly = { ...stroke, color: '#103c65', engine: { ...stroke.engine, color: null } }
    const colors = resolveStrokeColors(topLevelOnly, topLevelOnly.pts)!
    expect(colors[0]).toEqual(pigmentFromHex('#103c65'))
    expect(colors[colors.length - 1]).toEqual(pigmentFromHex('#103c65'))

    const divergent = { ...stroke, color: '#ff0000', engine: { ...stroke.engine, color: '#0000ff' } }
    const divergentColors = resolveStrokeColors(divergent, divergent.pts)!
    expect(divergentColors[0]).toEqual(pigmentFromHex('#ff0000'))
  })

  it('two consecutive resolutions are element-wise identical (pure, no clock/RNG)', () => {
    const stroke = projected(COLORED_ANCHORS)
    const first = resolveStrokeColors(stroke, stroke.pts)!
    const second = resolveStrokeColors(stroke, stroke.pts)!

    expect(second.length).toBe(first.length)
    for (let index = 0; index < first.length; index += 1) {
      expect(second[index]).toEqual(first[index])
    }
  })

  it('a one-point grid reads the base colour at the stroke start', () => {
    const stroke = projected(COLORED_ANCHORS)
    const single: StudioPoint = { x: 0.3, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0, tick: 0 }
    const colors = resolveStrokeColors(stroke, [single])

    expect(colors).not.toBeNull()
    expect(colors!.length).toBe(1)
    expect(colors![0]).toEqual(pigmentFromHex('#2244aa'))
  })
})

// ---------------------------------------------------------------------------
// 9b. 261227-ikj / 270101-fsi — resolveStrokeColorFeed: the colorStops
//    per-sample law. The ONE per-sample pigment feed: the 261111-wd6
//    vector-anchor bridge plus the multi-colour colorStops law. A stroke with
//    colorStops resolves a per-sample Pigment list through sampleStopColors —
//    linear sRGB between consecutive stops along the path (station = sample
//    arc length, base before the first stop, held at the last) — the SAME
//    list a live Auto-color stroke carries on its queued samples (the host
//    onSamplePigment seam), so live = committed by the ramp law itself. A
//    dense-stop live stroke (one stop per processed sample) puts every sample
//    exactly on a stop colour. A stroke without stops keeps the vector-anchor
//    path untouched.
// ---------------------------------------------------------------------------

describe('resolveStrokeColorFeed (261227-ikj)', () => {
  const point = (x: number): StudioPoint => ({ x, y: 0.5, p: 0.5, tx: 0, ty: 0, tw: 0, tick: 0 })

  const stopsProjected = (colorStops: readonly { i: number; color: string }[]) =>
    toStudioStroke(makeStrokePayload({ colorStops }))

  it('returns null for a colourless stroke with no stops', () => {
    const stroke = toStudioStroke(makeStrokePayload())
    const feed = resolveStrokeColorFeed(stroke, stroke.pts)
    expect(feed).toBeNull()
  })

  it('delegates to resolveStrokeColors when colorStops is absent (anchors path unchanged)', () => {
    const anchors: readonly AquarelleAnchor[] = [
      { x: 0.3, y: 0.5, kind: 'auto' },
      { x: 0.5, y: 0.5, kind: 'auto', color: '#ff0000' },
      { x: 0.6, y: 0.5, kind: 'auto' },
    ]
    const stroke = toStudioStroke(makeStrokePayload({ anchors }))
    const feed = resolveStrokeColorFeed(stroke, stroke.pts)
    expect(feed).toEqual(resolveStrokeColors(stroke, stroke.pts))
  })

  it('ramps linearly in sRGB along the arc length from stops [{ i: 0 }, { i: 3 }] over the base', () => {
    const stroke = stopsProjected([
      { i: 0, color: '#ff0000' },
      { i: 3, color: '#00ff00' },
    ])
    const pts = [point(0.1), point(0.2), point(0.3), point(0.4), point(0.5), point(0.6)]
    const feed = resolveStrokeColorFeed(stroke, pts)
    expect(feed).toEqual([
      pigmentFromHex('#ff0000'),
      pigmentFromHex('#aa5500'),
      pigmentFromHex('#55aa00'),
      pigmentFromHex('#00ff00'),
      pigmentFromHex('#00ff00'),
      pigmentFromHex('#00ff00'),
    ])
  })

  it('dense stops (one per processed sample) put every sample exactly on its stop colour', () => {
    const stroke = stopsProjected([
      { i: 0, color: '#ff0000' },
      { i: 1, color: '#aa5500' },
      { i: 2, color: '#55aa00' },
      { i: 3, color: '#00ff00' },
    ])
    const pts = [point(0), point(0.25), point(0.5), point(0.75), point(1), point(1.25)]
    const feed = resolveStrokeColorFeed(stroke, pts)
    expect(feed).toEqual([
      pigmentFromHex('#ff0000'),
      pigmentFromHex('#aa5500'),
      pigmentFromHex('#55aa00'),
      pigmentFromHex('#00ff00'),
      pigmentFromHex('#00ff00'),
      pigmentFromHex('#00ff00'),
    ])
  })

  it('a stop at i = 8 over the base gives the base for samples 0..7 and the stop from 8', () => {
    const stroke = stopsProjected([{ i: 8, color: '#00ff00' }])
    const pts = Array.from({ length: 10 }, (_, i) => point(0.1 + i * 0.02))
    const feed = resolveStrokeColorFeed(stroke, pts)
    expect(feed).not.toBeNull()
    expect(feed!.length).toBe(10)
    for (let i = 0; i < 8; i += 1) expect(feed![i]).toEqual(pigmentFromHex('#2244aa'))
    expect(feed![8]).toEqual(pigmentFromHex('#00ff00'))
    expect(feed![9]).toEqual(pigmentFromHex('#00ff00'))
  })

  it('a null base colour with stops fails closed (null)', () => {
    const base = stopsProjected([{ i: 0, color: '#ff0000' }])
    const stroke = { ...base, color: null, engine: { ...base.engine, color: null } }
    const feed = resolveStrokeColorFeed(stroke, stroke.pts)
    expect(feed).toBeNull()
  })

  it('a stroke with anchors AND colorStops follows the vector anchors path', () => {
    const anchors: readonly AquarelleAnchor[] = [
      { x: 0.3, y: 0.5, kind: 'auto' },
      { x: 0.5, y: 0.5, kind: 'auto', color: '#ff0000' },
      { x: 0.6, y: 0.5, kind: 'auto' },
    ]
    const stroke = toStudioStroke(makeStrokePayload({ anchors, colorStops: [{ i: 2, color: '#00ff00' }] }))
    const feed = resolveStrokeColorFeed(stroke, stroke.pts)
    expect(feed).toEqual(resolveStrokeColors(stroke, stroke.pts))
  })
})

// ---------------------------------------------------------------------------
// 261229-fu7 — the replay feed for the recorded per-tip Photo tips colours.
// One call per emitted tip in emission order: a short series holds its last
// colour (never black, never null), extra entries are never reached, and an
// empty list is the absent source (null).
// ---------------------------------------------------------------------------

describe('resolveTipColorFeed (261229-fu7)', () => {
  it('emits the recorded colours in order, one per call', () => {
    const feed = resolveTipColorFeed(['#ff0000', '#00ff00', '#0000ff'])
    expect([feed(), feed(), feed()]).toEqual(['#ff0000', '#00ff00', '#0000ff'])
  })

  it('a short series holds its last colour — never black', () => {
    const feed = resolveTipColorFeed(['#ff0000'])
    expect([feed(), feed(), feed()]).toEqual(['#ff0000', '#ff0000', '#ff0000'])
  })

  it('extra entries beyond the series are never reached (last colour holds)', () => {
    const feed = resolveTipColorFeed(['#ff0000', '#00ff00'])
    expect([feed(), feed(), feed(), feed()]).toEqual([
      '#ff0000',
      '#00ff00',
      '#00ff00',
      '#00ff00',
    ])
  })

  it('an empty list is the absent source — null on every call', () => {
    const feed = resolveTipColorFeed([])
    expect([feed(), feed()]).toEqual([null, null])
  })
})

// ---------------------------------------------------------------------------
// 10. quick-261115-oh9 — the bake leg forwards the texture axis.
//    `configure()` is a closure inside `createAquarelleEngineAdapter` with no
//    injectable engine seam, and the behavioural legs that would observe
//    `setBrush` need a real WebGL2 context (they skip in vitest — project law
//    `feedback_live_evidence_over_unit_probes`). This source pin closes ONLY
//    the forwarding gap: the (brushId, textureId) resolution itself is pinned
//    behaviourally in `brushBridge.test.ts` and the codec round-trip, so a
//    mis-passed id at the adapter is still caught.
// ---------------------------------------------------------------------------

describe('configure() forwards the texture axis to buildBrushForStroke (source pin)', () => {
  it('passes payload.textureId beside the payload.brushId read', () => {
    const adapterSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'engineAdapter.ts'),
      'utf8',
    )
    const start = adapterSource.indexOf('const configure')
    expect(start).toBeGreaterThan(-1)
    // Boundary matches the file's existing source-slice template: the next
    // `return {` after configure's body. Do NOT slice to the next `const ` —
    // the payload local is declared before the asserted setBrush line.
    const configure = adapterSource.slice(start, adapterSource.indexOf('return {', start))
    expect(configure.length).toBeGreaterThan(0)
    expect(configure).toContain('payload.brushId ?? stroke.brushId')
    // The texture is forwarded — under the lift gate asserted below.
    expect(configure).toContain('payload.textureId ?? null')
    // The options object is the ONE call form: no positional-overrides call
    // may survive beside it.
    expect(configure).toContain('buildBrushForStroke(payload.brushId ?? stroke.brushId, {')
  })

  it('drops the texture on a LIFT so a replay matches the punch (CR-01)', () => {
    const adapterSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'engineAdapter.ts'),
      'utf8',
    )
    const start = adapterSource.indexOf('const configure')
    const configure = adapterSource.slice(start, adapterSource.indexOf('return {', start))
    // The eraser has no texture. A persisted lift+texture pair — an earlier
    // build wrote them — must replay as the response tip, the silhouette the
    // punch actually erased.
    expect(configure).toContain("tool === 'lift' ? null : payload.textureId")
  })

  // quick 261213-tpo (L4 bake half): the recorded tip offset rides the same
  // options object; the payload is the ONE recorded carrier on this path and a
  // lift never carries one.
  it('passes the recorded payload tipOffset under the lift gate', () => {
    const adapterSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'engineAdapter.ts'),
      'utf8',
    )
    const start = adapterSource.indexOf('const configure')
    const configure = adapterSource.slice(start, adapterSource.indexOf('return {', start))
    expect(configure).toContain("tipOffset: tool === 'lift' ? undefined : payload.tipOffset")
  })

  // pressure-size-rerender (2026-12-21): the per-stroke Pressure size rides
  // the same options object — the payload is the ONE recorded carrier on the
  // replay path and a lift never carries one.
  it('passes the recorded payload solidPressureSize under the lift gate', () => {
    const adapterSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'engineAdapter.ts'),
      'utf8',
    )
    const start = adapterSource.indexOf('const configure')
    const configure = adapterSource.slice(start, adapterSource.indexOf('return {', start))
    expect(configure).toContain("solidPressureSize: tool === 'lift' ? undefined : payload.solidPressureSize")
  })

  // 261229-fu7: the Photo tips bag rides the same options object — the
  // payload is the ONE recorded carrier on the replay path and a lift never
  // carries one.
  it('passes the recorded payload photoTips under the lift gate', () => {
    const adapterSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'engineAdapter.ts'),
      'utf8',
    )
    const start = adapterSource.indexOf('const configure')
    const configure = adapterSource.slice(start, adapterSource.indexOf('return {', start))
    expect(configure).toContain("photoTips: tool === 'lift' ? undefined : payload.photoTips ?? undefined")
    // The per-tip colour source is per-stroke state — configure resets it.
    expect(configure).toContain('engine.setTipColorSource(null)')
  })

  // 261229-fu7: the recorded tipColors series is installed as a fresh feed
  // right BEFORE scriptBegin — never at configure time, so a partial re-render
  // restarts the series at its owning scriptBegin.
  it('installs resolveTipColorFeed(tipColors) right before scriptBegin', () => {
    const adapterSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), 'engineAdapter.ts'),
      'utf8',
    )
    const feedStart = adapterSource.indexOf('const feedDueSample')
    expect(feedStart).toBeGreaterThan(-1)
    const beginAt = adapterSource.indexOf('engine.scriptBegin(', feedStart)
    expect(beginAt).toBeGreaterThan(-1)
    const prelude = adapterSource.slice(feedStart, beginAt)
    expect(prelude).toContain('resolveTipColorFeed(tipColors)')
    expect(prelude).toContain('engine.setTipColorSource(')
    expect(prelude).toContain('tipColors.length > 0 ?')
  })
})

// ---------------------------------------------------------------------------
// 64-07 (MED-17) — the optional bake light.
//
//  64-04 added the engine's light state and `setLight`'s clamp/idempotence
//  law; 64-05 made the light durable on the paint-layer document. This plan
//  carries it into every bake: the adapter applies the light ONCE, before the
//  first stroke, and never clamps it by hand — `setLight` owns the bands.
//
//  The wiring is proven against a stubbed engine because vitest has no WebGL2
//  (project law feedback_live_evidence_over_unit_probes: the GPU pixels are
//  the probe matrix's, the WIRING is pinned here). The stub is installed with
//  a per-test doMock + resetModules so the file's other describes keep the
//  real WatercolorEngine module — their GPU pins construct it for real on a
//  WebGL2 machine.
// ---------------------------------------------------------------------------

describe('adapter render-state options: light + paper seed + wetness seams (64-07 / 64-21 / 64-24)', () => {
  /** Every engine method call in order — the ordering IS the law. */
  const calls: Array<{ method: string; args: readonly unknown[] }> = []
  /** The clock callback the adapter installed on the engine, if any. */
  let installedClock: (() => number) | null = null
  /** The RNG factory the last configure() installed, if any. */
  let installedRandom: (() => number) | null = null

  function record(method: string, args: readonly unknown[] = []): void {
    calls.push({ method, args })
  }

  class StubWatercolorEngine {
    paperTexture = 1
    isAwake = false
    constructor() {
      record('constructor')
    }
    setManual(): void { record('setManual') }
    /** 261209-ndg: the dynamic-size px scale — not under test here. */
    setWorkingHeight(): void {}
    setClock(fn: () => number): void {
      record('setClock')
      installedClock = fn
    }
    setRandom(fn: () => number): void {
      record('setRandom')
      installedRandom = fn
    }
    setPaper(): void { record('setPaper') }
    setParams(): void { record('setParams') }
    setBrush(brush?: unknown): void { record('setBrush', [brush]) }
    setLiftBrush(): void { record('setLiftBrush') }
    setPigment(): void { record('setPigment') }
    setTool(): void { record('setTool') }
    setTipColorSource(source: unknown): void { record('setTipColorSource', [source]) }
    setLight(next: { azimuth?: number; elevation?: number; intensity?: number }): void {
      record('setLight', [next])
    }
    setPaperSeed(seed: number | null): void {
      record('setPaperSeed', [seed])
    }
    setHoldWet(held: boolean): void {
      record('setHoldWet', [held])
    }
    setSolidTuning(next: Partial<SolidTuning>): void {
      record('setSolidTuning', [next])
    }
    setPaperFondAligned(on: boolean): void {
      record('setPaperFondAligned', [on])
    }
    setPaperEmboss(value: number): void {
      record('setPaperEmboss', [value])
    }
    setLastTouchMode(mode: 0 | 1): void {
      record('setLastTouchMode', [mode])
    }
    fix(): void { record('fix') }
    scriptBegin(): boolean { record('scriptBegin'); return true }
    scriptMove(): void { record('scriptMove') }
    scriptEnd(): void { record('scriptEnd') }
    tick(): void { record('tick') }
    destroy(): void { record('destroy') }
  }

  async function adapterWithStubEngine(options: {
    canvas: HTMLCanvasElement
    width: number
    height: number
    light?: { azimuth: number; elevation: number; intensity: number }
    paperSeed?: number
    holdWet?: boolean
    solidTuning?: SolidTuning
    paperFondAligned?: boolean
    paperEmboss?: number
  }) {
    vi.resetModules()
    vi.doMock('../playground/Engine', () => ({ WatercolorEngine: StubWatercolorEngine }))
    const module = await import('./engineAdapter')
    return module.createAquarelleEngineAdapter(options)
  }

  afterEach(() => {
    vi.doUnmock('../playground/Engine')
    vi.resetModules()
    calls.length = 0
    installedClock = null
    installedRandom = null
  })

  const STROKE: StudioStroke<AquarelleStrokePayload> = toStudioStroke(makeStrokePayload())

  it('applies a provided light exactly once, before the first stroke', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      light: { azimuth: 200, elevation: 30, intensity: 2 },
    })

    adapter.applyStroke(STROKE)

    const lightCalls = calls.filter((call) => call.method === 'setLight')
    expect(lightCalls).toHaveLength(1)
    expect(lightCalls[0]!.args[0]).toEqual({ azimuth: 200, elevation: 30, intensity: 2 })
    // The light lands BEFORE the first dab: the stroke's very first pixel is lit.
    const lightIndex = calls.findIndex((call) => call.method === 'setLight')
    const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
    expect(beginIndex).toBeGreaterThan(-1)
    expect(lightIndex).toBeLessThan(beginIndex)
    adapter.dispose()
  })

  it('never calls setLight when no light is provided', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
    adapter.applyStroke(STROKE)
    // The engine's own default stays in force — the adapter never manufactures one.
    expect(calls.filter((call) => call.method === 'setLight')).toHaveLength(0)
    adapter.dispose()
  })

  it('passes an out-of-band light through unmodified (the engine setter owns the clamp)', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      light: { azimuth: 725, elevation: -5, intensity: 99 },
    })
    // One construction, one apply — no second light write on any later path.
    const lightCalls = calls.filter((call) => call.method === 'setLight')
    expect(lightCalls).toHaveLength(1)
    // UNMODIFIED: the adapter is a pass-through; `setLight` wraps/clamps.
    expect(lightCalls[0]!.args[0]).toEqual({ azimuth: 725, elevation: -5, intensity: 99 })
    adapter.dispose()
  })

  // 64-21 (MED-02): the sheet seed rides the same seam as the light. Applied
  // ONCE, before the first stroke, as the exact number handed in — the engine
  // setter owns the pin, the non-finite folding and the no-op comparison.
  it('applies a provided paper seed exactly once, before the first stroke', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      paperSeed: 0.25,
    })

    adapter.applyStroke(STROKE)

    const seedCalls = calls.filter((call) => call.method === 'setPaperSeed')
    expect(seedCalls).toHaveLength(1)
    expect(seedCalls[0]!.args[0]).toBe(0.25)
    // The seed lands BEFORE the first dab: the whole stroke paints on its grain.
    const seedIndex = calls.findIndex((call) => call.method === 'setPaperSeed')
    const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
    expect(beginIndex).toBeGreaterThan(-1)
    expect(seedIndex).toBeLessThan(beginIndex)
    adapter.dispose()
  })

  it('applies the zero seed rather than treating it as absent', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      paperSeed: 0,
    })

    adapter.applyStroke(STROKE)

    // 0 is the band's inclusive lower edge — a truthiness check would drop it.
    const seedCalls = calls.filter((call) => call.method === 'setPaperSeed')
    expect(seedCalls).toHaveLength(1)
    expect(seedCalls[0]!.args[0]).toBe(0)
    adapter.dispose()
  })

  it('never calls setPaperSeed when no seed is provided', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
    adapter.applyStroke(STROKE)
    // The engine's own roll stays in force — the adapter never manufactures one.
    expect(calls.filter((call) => call.method === 'setPaperSeed')).toHaveLength(0)
    adapter.dispose()
  })

  it('passes an out-of-band seed through unmodified (the engine setter owns the band)', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      paperSeed: 1.5,
    })
    const seedCalls = calls.filter((call) => call.method === 'setPaperSeed')
    expect(seedCalls).toHaveLength(1)
    // UNMODIFIED: the adapter is a pass-through; `setPaperSeed` drops the pin.
    expect(seedCalls[0]!.args[0]).toBe(1.5)
    adapter.dispose()
  })

  // HOLD-WET (261123-pee): the engine-level hold rides the same
  // pre-first-stroke seam as the light and the seed — ONE pass-through write,
  // in place before the first dab so a wet bake's opening samples never decay.
  it('arms the engine hold exactly once, before the first stroke', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      holdWet: true,
    })

    adapter.applyStroke(STROKE)

    const holdCalls = calls.filter((call) => call.method === 'setHoldWet')
    expect(holdCalls).toHaveLength(1)
    expect(holdCalls[0]!.args[0]).toBe(true)
    // The hold lands BEFORE the first dab.
    const holdIndex = calls.findIndex((call) => call.method === 'setHoldWet')
    const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
    expect(beginIndex).toBeGreaterThan(-1)
    expect(holdIndex).toBeLessThan(beginIndex)
    adapter.dispose()
  })

  it('never calls setHoldWet when holdWet is absent', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
    adapter.applyStroke(STROKE)
    // The engine's own default stays in force — the adapter never manufactures one.
    expect(calls.filter((call) => call.method === 'setHoldWet')).toHaveLength(0)
    adapter.dispose()
  })

  it('never writes the hold on an injected engine (the live seed path)', () => {
    const setHoldWet = vi.fn()
    const fake = { setHoldWet } as unknown as WatercolorEngine
    const adapter = createAquarelleEngineAdapter({ engine: fake, holdWet: true })
    // The injected engine's sheet is the host's — an adapter never touches it.
    expect(setHoldWet).not.toHaveBeenCalled()
    adapter.dispose()
  })

  // quick 261213-tpo (L6): the document tuning rides the same pre-first-stroke
  // seam as the light and the seed — ONE pass-through write; the engine
  // setter owns the band clamps and the repaint gate.
  it('applies a provided solidTuning exactly once, before the first stroke', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const tuning: SolidTuning = { ...DEFAULT_SOLID_TUNING, filmScale: 1.4, tipBlur: 200 }
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      solidTuning: tuning,
    })

    adapter.applyStroke(STROKE)

    const tuningCalls = calls.filter((call) => call.method === 'setSolidTuning')
    expect(tuningCalls).toHaveLength(1)
    // UNMODIFIED: the adapter is a pass-through; `setSolidTuning` owns the bands.
    expect(tuningCalls[0]!.args[0]).toEqual(tuning)
    // The tuning lands BEFORE the first dab: the whole stroke renders tuned.
    const tuningIndex = calls.findIndex((call) => call.method === 'setSolidTuning')
    const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
    expect(beginIndex).toBeGreaterThan(-1)
    expect(tuningIndex).toBeLessThan(beginIndex)
    // ONE construction, ONE apply — no second tuning write on any later path.
    expect(calls.filter((call) => call.method === 'setSolidTuning')).toHaveLength(1)
    adapter.dispose()
  })

  it('never calls setSolidTuning when no tuning is provided', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
    adapter.applyStroke(STROKE)
    // The engine's own defaults stay in force — the adapter never manufactures a bag.
    expect(calls.filter((call) => call.method === 'setSolidTuning')).toHaveLength(0)
    adapter.dispose()
  })

  it('never writes the tuning on an injected engine (the live seed path)', () => {
    const setSolidTuning = vi.fn()
    const fake = { setSolidTuning } as unknown as WatercolorEngine
    const adapter = createAquarelleEngineAdapter({ engine: fake, solidTuning: DEFAULT_SOLID_TUNING })
    // The injected engine is the host's live surface — an adapter never tunes it.
    expect(setSolidTuning).not.toHaveBeenCalled()
    adapter.dispose()
  })

  // 261222-fhh UAT: the fond-alignment compensation rides the same pre-stroke
  // seam — ONE write, before the first stroke, so the whole bake exports the
  // compensated transmittance the live sheet displays and captures.
  it('applies paperFondAligned exactly once, before the first stroke', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      paperFondAligned: true,
    })

    adapter.applyStroke(STROKE)

    const alignedCalls = calls.filter((call) => call.method === 'setPaperFondAligned')
    expect(alignedCalls).toHaveLength(1)
    expect(alignedCalls[0]!.args[0]).toBe(true)
    const alignedIndex = calls.findIndex((call) => call.method === 'setPaperFondAligned')
    const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
    expect(beginIndex).toBeGreaterThan(-1)
    expect(alignedIndex).toBeLessThan(beginIndex)
    adapter.dispose()
  })

  it('never calls setPaperFondAligned when the alignment is not requested', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8, paperFondAligned: false })
    adapter.applyStroke(STROKE)
    expect(calls.filter((call) => call.method === 'setPaperFondAligned')).toHaveLength(0)
    adapter.dispose()
  })

  it('never writes the alignment on an injected engine (the live seed path)', () => {
    const setPaperFondAligned = vi.fn()
    const fake = { setPaperFondAligned } as unknown as WatercolorEngine
    const adapter = createAquarelleEngineAdapter({ engine: fake, paperFondAligned: true })
    // The injected engine is the host's live surface — its alignment is the host's.
    expect(setPaperFondAligned).not.toHaveBeenCalled()
    adapter.dispose()
  })

  // quick 261222-tgt: the paper-level emboss amplitude (uPaperEmboss, 0..5,
  // default 1) rides the same pre-stroke seam — ONE write before the first
  // stroke, so the whole bake carries the committed paper emboss while the
  // stroke's own Emboss gain stays the paint-relief lever.
  it('applies paperEmboss exactly once, before the first stroke', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({
      canvas,
      width: 8,
      height: 8,
      paperEmboss: 2.5,
    })

    adapter.applyStroke(STROKE)

    const embossCalls = calls.filter((call) => call.method === 'setPaperEmboss')
    expect(embossCalls).toHaveLength(1)
    expect(embossCalls[0]!.args[0]).toBe(2.5)
    const embossIndex = calls.findIndex((call) => call.method === 'setPaperEmboss')
    const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
    expect(beginIndex).toBeGreaterThan(-1)
    expect(embossIndex).toBeLessThan(beginIndex)
    adapter.dispose()
  })

  it('never calls setPaperEmboss when the option is absent', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
    adapter.applyStroke(STROKE)
    expect(calls.filter((call) => call.method === 'setPaperEmboss')).toHaveLength(0)
    adapter.dispose()
  })

  it('never writes the emboss on an injected engine (the live seed path)', () => {
    const setPaperEmboss = vi.fn()
    const fake = { setPaperEmboss } as unknown as WatercolorEngine
    const adapter = createAquarelleEngineAdapter({ engine: fake, paperEmboss: 2 })
    // The injected engine is the host's live surface — its paper emboss is the host's.
    expect(setPaperEmboss).not.toHaveBeenCalled()
    adapter.dispose()
  })

  it('the setPaper seam applies paper.paperEmboss and leaves an omitted one alone', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
    adapter.setPaper?.({ paperId: 'paper/cold-press', grainStrength: 1, grainScale: 1, paperEmboss: 3 })
    const embossCalls = calls.filter((call) => call.method === 'setPaperEmboss')
    expect(embossCalls).toHaveLength(1)
    expect(embossCalls[0]!.args[0]).toBe(3)

    calls.length = 0
    adapter.setPaper?.({ paperId: 'paper/cold-press', grainStrength: 1, grainScale: 1 })
    expect(calls.filter((call) => call.method === 'setPaperEmboss')).toHaveLength(0)
    adapter.dispose()
  })

  // LIVE-SEED PARITY (post-UAT 2026-11-21): the live sheet must paint a stroke
  // with the SAME stream its later re-bake runs. The bake keys configure() from
  // traceSeed = hashMutationId(mutationId) (STROKE above projects exactly that
  // for id 42); `strokeRandomForMutationId` is that key, exposed so the app can
  // seed the live engine at pointerdown instead of leaving Math.random in force.
  it('strokeRandomForMutationId reproduces the exact stream configure() keys', async () => {
    const { canvas } = makeMockCanvas(8, 8)
    const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
    adapter.applyStroke(STROKE)
    expect(installedRandom, 'configure() must key the engine RNG').not.toBeNull()
    expect(STROKE.traceSeed).toBe(hashMutationId(42))

    const live = strokeRandomForMutationId(42)
    for (let draw = 0; draw < 16; draw += 1) {
      expect(live()).toBe(installedRandom!())
    }
    adapter.dispose()
  })

  // 64-24 (D-24): the wetness acceptance's two seam methods. The probe's
  // `advanceClockMs` and `--wet-mode` operands reach the engine ONLY through
  // these; without an executed test, "thirty seconds later" could silently
  // become "the same instant" and the A/B control could never select a mode.
  describe('64-24 wetness acceptance seams', () => {
    /** The simulation calls a clock advance must never make. */
    const SIMULATION = ['tick', 'scriptBegin', 'scriptMove', 'scriptEnd']

    it('advances exactly the virtual clock the engine reads, with no simulation tick', async () => {
      const { canvas } = makeMockCanvas(8, 8)
      const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
      expect(installedClock, 'the adapter must install a clock on the engine').not.toBeNull()
      expect(installedClock!()).toBe(0)

      adapter.advanceClock(30000)

      // The engine's own clock reads exactly the advance — the acceptance's
      // "thirty seconds later" is one clock fact, not a guess.
      expect(installedClock!()).toBe(30000)
      // Cumulative: a second advance adds to the first, never re-sets it.
      adapter.advanceClock(5000)
      expect(installedClock!()).toBe(35000)
      // Clock-only: the fluid was never stepped or rendered.
      expect(calls.filter((call) => SIMULATION.includes(call.method))).toHaveLength(0)
      adapter.dispose()
    })

    it('never moves the clock backwards or by a non-finite amount', async () => {
      const { canvas } = makeMockCanvas(8, 8)
      const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })

      for (const ms of [0, -1, -30000, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
        adapter.advanceClock(ms)
      }

      // The direction law: a wetness comparison can only ever look OLDER.
      expect(installedClock!()).toBe(0)
      adapter.dispose()
    })

    it('freezes the clock once the adapter is disposed', async () => {
      const { canvas } = makeMockCanvas(8, 8)
      const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
      adapter.advanceClock(10000)
      expect(installedClock!()).toBe(10000)

      adapter.dispose()
      adapter.advanceClock(1000)

      expect(installedClock!()).toBe(10000)
    })

    it('forwards the A/B mode to the engine exactly as given, one write per call', async () => {
      const { canvas } = makeMockCanvas(8, 8)
      const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })
      expect(calls.filter((call) => call.method === 'setLastTouchMode')).toHaveLength(0)

      adapter.setLastTouchMode(0)
      adapter.setLastTouchMode(1)

      const modeCalls = calls.filter((call) => call.method === 'setLastTouchMode')
      // Raw pass-through, in order: the engine setter owns compare-then-write,
      // so the `--wet-mode 0` proxy capture selects exactly that mode.
      expect(modeCalls.map((call) => call.args[0])).toEqual([0, 1])
      expect(calls.filter((call) => SIMULATION.includes(call.method))).toHaveLength(0)
      adapter.dispose()
    })
  })

  // 261229-fu7: the Photo tips pair binds at the stroke seams — the recorded
  // bag rides setBrush (lift-gated), and the recorded tipColors series becomes
  // the engine's per-tip colour source as a fresh feed right before scriptBegin.
  describe('261229-fu7 Photo tips replay seams', () => {
    const PHOTO_BAG = { count: 5, spread: 0.5, sizeJitter: 0.4 }
    const TIP_COLORS = ['#ff0000', '#00ff00', '#0000ff'] as const
    const photoPayload = (
      overrides: Partial<AquarelleStroke> = {},
    ): StudioStroke<AquarelleStrokePayload> =>
      toStudioStroke(
        makeStrokePayload({
          brushId: 'bristle-round',
          photoTips: PHOTO_BAG,
          tipColors: TIP_COLORS,
          ...overrides,
        }),
      )

    it('binds the recorded photoTips bag and installs the tipColors feed before scriptBegin', async () => {
      const { canvas } = makeMockCanvas(8, 8)
      const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })

      adapter.applyStroke(photoPayload())

      // The bag rides the configure brush — one setBrush per stroke.
      const brushCalls = calls.filter((call) => call.method === 'setBrush')
      expect(brushCalls).toHaveLength(1)
      const brush = brushCalls[0]!.args[0] as { photoTips?: unknown }
      expect(brush.photoTips).toEqual(PHOTO_BAG)
      // configure() reset the source to null before the feed install...
      const sourceCalls = calls.filter((call) => call.method === 'setTipColorSource')
      expect(sourceCalls.length).toBeGreaterThan(0)
      expect(sourceCalls[0]!.args[0]).toBeNull()
      // ...and the feed lands right before scriptBegin as a function.
      const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
      expect(beginIndex).toBeGreaterThan(-1)
      const beforeBegin = calls
        .slice(0, beginIndex)
        .filter((call) => call.method === 'setTipColorSource')
      const installed = beforeBegin[beforeBegin.length - 1]!.args[0]
      expect(typeof installed).toBe('function')
      const feed = installed as () => string | null
      // Recorded order; a short series holds its last colour.
      expect([feed(), feed(), feed(), feed()]).toEqual([
        '#ff0000',
        '#00ff00',
        '#0000ff',
        '#0000ff',
      ])
      adapter.dispose()
    })

    it('a bag-absent stroke carries no photoTips and leaves the source null', async () => {
      const { canvas } = makeMockCanvas(8, 8)
      const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })

      adapter.applyStroke(STROKE)

      const brush = calls.filter((call) => call.method === 'setBrush')[0]!.args[0] as {
        photoTips?: unknown
      }
      expect(brush.photoTips).toBeUndefined()
      const beginIndex = calls.findIndex((call) => call.method === 'scriptBegin')
      expect(beginIndex).toBeGreaterThan(-1)
      const beforeBegin = calls
        .slice(0, beginIndex)
        .filter((call) => call.method === 'setTipColorSource')
      expect(beforeBegin.length).toBeGreaterThan(0)
      expect(beforeBegin[beforeBegin.length - 1]!.args[0]).toBeNull()
      adapter.dispose()
    })

    it('a lift stroke never binds photoTips even when the payload still carries the pair', async () => {
      const { canvas } = makeMockCanvas(8, 8)
      const adapter = await adapterWithStubEngine({ canvas, width: 8, height: 8 })

      // Bypass toStudioStroke's lift drop: a hand-built lift stroke that still
      // carries the pair — the adapter's own gate must drop it.
      const photo = photoPayload()
      const liftStroke: StudioStroke<AquarelleStrokePayload> = {
        ...photo,
        engine: { ...photo.engine, tool: 'lift' },
      }
      adapter.applyStroke(liftStroke)

      const brush = calls.filter((call) => call.method === 'setBrush')[0]!.args[0] as {
        photoTips?: unknown
      }
      expect(brush.photoTips).toBeUndefined()
      adapter.dispose()
    })
  })
})

// ---------------------------------------------------------------------------
// 8. Phase 67 (PROJ-13) — the decal relief deposit extension seam.
//    depositDecalRelief forwards the 67-04 placement raster into the engine's
//    additive relief field. It is an EXTENSION seam on the concrete adapter
//    (the host EngineAdapter interface is unchanged), guarded by the standard
//    disposed/!engine early return: total without a WebGL2 engine and after
//    dispose().
// ---------------------------------------------------------------------------

describe('decal relief deposit seam (Phase 67 / PROJ-13)', () => {
  it('exposes depositDecalRelief, total even without a WebGL2 engine and after dispose', () => {
    const adapter = createAquarelleEngineAdapter()

    expect(typeof adapter.depositDecalRelief).toBe('function')
    expect(() => adapter.depositDecalRelief(new Uint8ClampedArray(4), 1, 1, 1, 1)).not.toThrow()
    // depth 0 is the exact neutral; NaN inputs and opacity 0 are no-ops too —
    // never throws without a WebGL2 engine.
    adapter.depositDecalRelief(new Uint8ClampedArray(4), 1, 1, 0, 1)
    adapter.depositDecalRelief(new Uint8ClampedArray(4), 1, 1, Number.NaN, 1)
    adapter.depositDecalRelief(new Uint8ClampedArray(4), 1, 1, 1, 0)

    adapter.dispose()
    // dispose() nulls the engine — the seam stays total, never throws.
    expect(() => adapter.depositDecalRelief(new Uint8ClampedArray(4), 1, 1, 1, 1)).not.toThrow()
  })

  it('exposes depositDecalNormal (67-UAT), total even without a WebGL2 engine and after dispose', () => {
    const adapter = createAquarelleEngineAdapter()

    expect(typeof adapter.depositDecalNormal).toBe('function')
    expect(() => adapter.depositDecalNormal(new Uint8ClampedArray(4), 1, 1, 1, 1)).not.toThrow()
    adapter.depositDecalNormal(new Uint8ClampedArray(4), 1, 1, 0, 1)
    adapter.depositDecalNormal(new Uint8ClampedArray(4), 1, 1, Number.NaN, 1)
    adapter.depositDecalNormal(new Uint8ClampedArray(4), 1, 1, 1, 0)

    adapter.dispose()
    expect(() => adapter.depositDecalNormal(new Uint8ClampedArray(4), 1, 1, 1, 1)).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 9. Phase 67 (PROJ-13, D-19) — the relief shade capture extension seam.
//    captureReliefShadeFrame exports the encoded shade/glint raster (mode 5)
//    in the same adapter slot as captureFrame; the photo compositor shades the
//    decal stamp with it. Guarded like depositDecalRelief: null without a
//    WebGL2 engine and after dispose(), never throws.
// ---------------------------------------------------------------------------

describe('relief shade capture seam (Phase 67 / PROJ-13, D-19)', () => {
  it('exposes captureReliefShadeFrame, total even without a WebGL2 engine and after dispose', () => {
    const adapter = createAquarelleEngineAdapter()

    expect(typeof adapter.captureReliefShadeFrame).toBe('function')
    expect(adapter.captureReliefShadeFrame()).toBeNull()

    adapter.dispose()
    expect(adapter.captureReliefShadeFrame()).toBeNull()
  })
})
