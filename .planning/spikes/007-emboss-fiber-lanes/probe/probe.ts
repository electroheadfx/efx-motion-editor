// ============================================================
//  SPIKE 007 — Emboss on Fiber lanes (acrylic bristle relief coupling).
//
//  SCRATCH HARNESS ONLY. Runs the REAL vendored WebGL2 engine:
//    candidate -> ../workbench/src (bristleReliefFS patched with the
//                 probe's lane-coupled thickness deposit)
//    baseline  -> ../../../../packages/efx-watercolor/src (read-only,
//                 the shipped tree at the spike's base commit)
//
//  One law under test (candidate):
//    relief := uAmount · gather.coverage · mix(1, fiberLane(g.nearest,
//              uAlongPx + q.y·uHalfWidthPx), gain)
//  with a probe-only arm bitmask (1 line, 2 cell, 4 value). Arms 0 is the
//  shipped law byte for byte; arms 3 / gain 1 is the film's own lane.
//
//  Gates:
//    q1        arms 0 vs arms 3 vs no-fibers control, one brush
//    ladder    size 64/256/1024 px × default/raking light × arms 0/3
//    arms      line / line+cells / line+cells+value
//    gain      automatic (1) vs attenuated vs extrapolated (separate row)
//    identity  fibers 0, emboss 0, watercolor: baseline vs candidate bytes
//    parity    sheet path vs stroke-layer merge (edgeFade ~0 vs 0)
//    scene     the artist's blue/yellow + pink recreation (baseline or candidate)
//
//  Everything is deterministic: the paper seed is pinned (0xc0ffee), the
//  stroke params and mutation ids are fixed, and Math.random is seeded
//  around adapter construction.
//
//  Output: one JSON report in <pre id="result">; run.mjs writes results/,
//  decoding every `pngs[name]` data URL beside the report.
// ============================================================

import { WatercolorEngine as BaseEngine } from '../../../../packages/efx-watercolor/src/playground/Engine'
import { createAquarelleEngineAdapter as createBaseAdapter } from '../../../../packages/efx-watercolor/src/adapter/engineAdapter'
import { PAPERS as BASE_PAPERS, type PaperPreset as BasePaper } from '../../../../packages/efx-watercolor/src/playground/papers'
import { toStudioStroke as baseToStudioStroke } from '../../../../packages/efx-watercolor/src/payload/toStudioStroke'
import { fromHalf as baseFromHalf } from '../../../../packages/efx-watercolor/src/playground/half'

import { WatercolorEngine as CandEngine } from '../workbench/src/playground/Engine'
import { createAquarelleEngineAdapter as createCandAdapter } from '../workbench/src/adapter/engineAdapter'
import { PAPERS as CAND_PAPERS, type PaperPreset as CandPaper } from '../workbench/src/playground/papers'
import { toStudioStroke as candToStudioStroke } from '../workbench/src/payload/toStudioStroke'
import { fromHalf as candFromHalf } from '../workbench/src/playground/half'

const PAPER_SEED = 0xc0ffee
const PAPER_STRENGTH = 1

// The two acrylic responses the artist paints with. Both run the bristle
// engine; the impasto preset carries a deeper emboss default in the app, but
// the stroke bag below sets the band explicitly, so the two differ only by
// their physics record.
const BRUSH_PHYSICS: Readonly<Record<string, { sizePx: number }>> = {
  'bristle-acrylic': { sizePx: 120 },
  'bristle-impasto-hard': { sizePx: 160 },
}

// The canonical stroke bag shared by every measured run. `size`, `emboss`
// and the four fiber keys are overridden per gate.
const BASE_PARAMS = Object.freeze({
  water: 50,
  load: 50,
  flow: 50,
  bleed: 50,
  dry: 50,
  edge: 50,
  granulation: 50,
  lift: 22,
  viscosity: 0,
  body: 0,
  emboss: 5,
  feather: 0,
  pickup: 100,
  refill: 60,
  wetSeconds: 7,
  edgeFade: 0,
  edgeFalloff: 50,
  edgeBlur: 0,
  edgeBlurFalloff: 50,
  featherNoise: 20,
  featherFalloff: 50,
  fiberWarp: 85,
  fiberLine: 70,
  fiberCell: 30,
  fiberValue: 0,
})

// --- deterministic RNG (spike 002's adapter idiom) --------------------------

function seededRandom(seed: number): () => number {
  let state = (seed | 0) || 1
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function withSeededMathRandom<T>(seed: number, fn: () => T): T {
  const original = Math.random
  const rng = seededRandom(seed)
  Math.random = () => rng()
  try {
    return fn()
  } finally {
    Math.random = original
  }
}

// --- engine capture (the adapter owns its instance) -------------------------

let baseEngine: BaseEngine | null = null
let candEngine: CandEngine | null = null

function tapEngine<T extends { prototype: { setManual: (v: boolean) => void } }>(
  cls: T,
  assign: (e: never) => void,
): void {
  const proto = cls.prototype
  const original = proto.setManual
  proto.setManual = function patched(this: { __capped?: boolean }, manual: boolean) {
    if (!this.__capped) {
      this.__capped = true
      assign(this as never)
    }
    return original.call(this as never, manual)
  }
}

tapEngine(BaseEngine, (e) => { baseEngine = e })
tapEngine(CandEngine, (e) => { candEngine = e })

// --- digests ----------------------------------------------------------------

function fnvBytes(bytes: ArrayLike<number>): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i]!
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function digestCanvas(canvas: HTMLCanvasElement): string {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('digest: exported canvas has no 2D context')
  return fnvBytes(new Uint8ClampedArray(ctx.getImageData(0, 0, canvas.width, canvas.height).data))
}

// --- geometry and fields ----------------------------------------------------

interface Win { x0: number; y0: number; x1: number; y1: number }

/**
 * RGBA8 → luma, kept in the readback's BOTTOM-UP row order — the same frame
 * the relief field lives in, so a correlation between the two is computed
 * texel against texel with no flip to get wrong.
 */
function lumaFromRgba(bytes: Uint8Array, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h)
  for (let i = 0, p = 0; i < out.length; i += 1, p += 4) {
    out[i] = (bytes[p]! + bytes[p + 1]! + bytes[p + 2]!) / 3
  }
  return out
}

/** The emboss's OWN lit term: the shaded display minus the flat (uFlat = 1) one. */
function shadeResidual(shaded: Uint8Array, unshaded: Uint8Array, w: number, h: number): Float32Array {
  const a = lumaFromRgba(shaded, w, h)
  const b = lumaFromRgba(unshaded, w, h)
  for (let i = 0; i < a.length; i += 1) a[i] = a[i]! - b[i]!
  return a
}

function inkBBox(field: Float32Array, w: number, h: number, threshold = 250): Win | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (field[y * w + x]! < threshold) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (x1 < 0) return null
  return { x0, y0, x1: x1 + 1, y1: y1 + 1 }
}

/** The interior window: the ink bbox inset so rims and caps never enter a metric. */
function coreWindow(bbox: Win): Win {
  const w = bbox.x1 - bbox.x0
  const h = bbox.y1 - bbox.y0
  const dx = Math.max(3, Math.round(w * 0.10))
  const dy = Math.max(3, Math.round(h * 0.20))
  return {
    x0: bbox.x0 + dx,
    y0: bbox.y0 + dy,
    x1: Math.max(bbox.x0 + dx + 8, bbox.x1 - dx),
    y1: Math.max(bbox.y0 + dy + 8, bbox.y1 - dy),
  }
}

// --- across-profile metrics (across = the doc Y axis for a horizontal stroke)

function clampWin(win: Win, w: number, h: number): Win {
  return {
    x0: Math.max(0, Math.min(w - 2, win.x0)),
    x1: Math.max(1, Math.min(w, win.x1)),
    y0: Math.max(0, Math.min(h - 2, win.y0)),
    y1: Math.max(1, Math.min(h, win.y1)),
  }
}

function acrossHighPass(field: Float32Array, w: number, win: Win): number {
  let sum = 0
  let n = 0
  for (let y = win.y0; y < win.y1 - 1; y += 1) {
    for (let x = win.x0; x < win.x1; x += 1) {
      sum += Math.abs(field[(y + 1) * w + x]! - field[y * w + x]!)
      n += 1
    }
  }
  return n > 0 ? sum / n : 0
}

function alongHighPass(field: Float32Array, w: number, win: Win): number {
  let sum = 0
  let n = 0
  for (let y = win.y0; y < win.y1; y += 1) {
    for (let x = win.x0; x < win.x1 - 1; x += 1) {
      sum += Math.abs(field[y * w + x + 1]! - field[y * w + x]!)
      n += 1
    }
  }
  return n > 0 ? sum / n : 0
}

function acrossRange(field: Float32Array, w: number, win: Win): { median: number; p90: number } {
  const ranges: number[] = []
  for (let x = win.x0; x < win.x1; x += 1) {
    let lo = Infinity
    let hi = -Infinity
    for (let y = win.y0; y < win.y1; y += 1) {
      const v = field[y * w + x]!
      if (v < lo) lo = v
      if (v > hi) hi = v
    }
    ranges.push(hi - lo)
  }
  ranges.sort((a, b) => a - b)
  const at = (q: number) => ranges[Math.min(ranges.length - 1, Math.max(0, Math.round(q * (ranges.length - 1))))] ?? 0
  return { median: at(0.5), p90: at(0.9) }
}

/**
 * The across autocorrelation of the profile, averaged over columns.
 * `halfLag` — the first lag where the mean correlation drops below 0.5:
 * a stable proxy for the lane width (a 1–2 px lane decorrelates at lag 1–2;
 * a 4 px lane at lag 3–4). `troughLag` — the first local minimum: the
 * lane period.
 */
function profileAutocorr(field: Float32Array, w: number, win: Win, maxLag = 24): { halfLag: number | null; troughLag: number | null; r: number[] } {
  const rows = win.y1 - win.y0
  const cols = win.x1 - win.x0
  if (rows < 8 || cols < 8) return { halfLag: null, troughLag: null, r: [] }
  const profiles: Float32Array[] = []
  for (let x = win.x0; x < win.x1; x += 1) {
    const p = new Float32Array(rows)
    let mean = 0
    for (let y = 0; y < rows; y += 1) {
      p[y] = field[(win.y0 + y) * w + x]!
      mean += p[y]!
    }
    mean /= rows
    for (let y = 0; y < rows; y += 1) p[y] = p[y]! - mean
    profiles.push(p)
  }
  const r: number[] = []
  const maxL = Math.min(maxLag, rows - 2)
  for (let lag = 1; lag <= maxL; lag += 1) {
    let num = 0
    let den = 0
    for (const p of profiles) {
      for (let y = 0; y + lag < rows; y += 1) {
        num += p[y]! * p[y + lag]!
        den += p[y]! * p[y]!
      }
    }
    r.push(den > 0 ? num / den : 0)
  }
  let halfLag: number | null = null
  for (let i = 0; i < r.length; i += 1) {
    if (r[i]! < 0.5) { halfLag = i + 1; break }
  }
  let troughLag: number | null = null
  for (let i = 1; i < r.length - 1; i += 1) {
    if (r[i]! <= r[i - 1]! && r[i]! <= r[i + 1]! && r[i]! < 0.2) { troughLag = i + 1; break }
  }
  return { halfLag, troughLag, r: r.map((v) => Math.round(v * 1000) / 1000) }
}

/** Mean |f − 3-tap-across mean| — the shade/relief energy at the texel scale. */
function texelEnergy(field: Float32Array, w: number, win: Win): number {
  let sum = 0
  let n = 0
  for (let y = win.y0 + 1; y < win.y1 - 1; y += 1) {
    for (let x = win.x0; x < win.x1; x += 1) {
      const v = field[y * w + x]!
      const m = (field[(y - 1) * w + x]! + v + field[(y + 1) * w + x]!) / 3
      sum += Math.abs(v - m)
      n += 1
    }
  }
  return n > 0 ? sum / n : 0
}

/**
 * Adjacent-across sign alternations, above a stated magnitude. A smooth
 * embossed lane flips once at each of its two edges; a 1-texel band under
 * the 1-texel central difference flips at nearly every texel — the
 * speckle signature this gate exists to catch.
 */
function signFlipRate(field: Float32Array, w: number, win: Win, threshold: number): number {
  let flips = 0
  let n = 0
  for (let x = win.x0; x < win.x1; x += 1) {
    let prev = 0
    for (let y = win.y0; y < win.y1 - 1; y += 1) {
      const d = field[(y + 1) * w + x]! - field[y * w + x]!
      const sign = Math.abs(d) >= threshold ? Math.sign(d) : 0
      if (sign !== 0 && prev !== 0 && sign !== prev) flips += 1
      if (sign !== 0) prev = sign
      n += 1
    }
  }
  return n > 0 ? flips / n : 0
}

/**
 * Does the relief sit in the DRAWN lane? `laneSig` is the film's own lane
 * signature (unshaded fibers-on minus unshaded fibers-off, so it is zero in
 * the gaps and positive on a drawn lane). Per column, the top quartile of
 * the signature is a lane centre and the bottom quartile is the gap; the
 * mean relief is compared between the two. A positive `contrast` means the
 * relief is THINNER on the drawn lane — the groove follows the thread.
 */
function laneAlignment(
  laneSig: Float32Array,
  relief: Float32Array,
  w: number,
  core: Win,
): { centre: number; gap: number; contrast: number } | null {
  let centre = 0, gap = 0, nC = 0, nG = 0
  const n = core.y1 - core.y0
  if (n < 16) return null
  const samples: Array<{ s: number; r: number }> = []
  for (let x = core.x0; x < core.x1; x += 1) {
    samples.length = 0
    for (let y = core.y0; y < core.y1; y += 1) {
      samples.push({ s: laneSig[y * w + x]!, r: relief[y * w + x]! })
    }
    samples.sort((a, b) => a.s - b.s)
    const q = Math.max(1, Math.round(samples.length * 0.25))
    for (let i = 0; i < q; i += 1) { gap += samples[i]!.r; nG += 1 }
    for (let i = samples.length - q; i < samples.length; i += 1) { centre += samples[i]!.r; nC += 1 }
  }
  if (nC === 0 || nG === 0) return null
  const c = centre / nC
  const g = gap / nG
  return { centre: round(c, 6), gap: round(g, 6), contrast: round((g - c) / Math.max(g + c, 1e-9), 4) }
}

/**
 * Per-column across high-pass (subtract a ±radius moving average). The film's
 * fiber lane is a 1–2 px modulation riding on a much larger global thickness
 * shift (fibers 70 lightens the whole stroke ~28/255); ranking texels on the
 * RAW signature picks the body/rim trend, not the thread. This isolates the
 * lane scale before any alignment is measured.
 */
function highPassAcross(field: Float32Array, w: number, core: Win, radius = 4): Float32Array {
  const out = new Float32Array(field.length)
  for (let x = core.x0; x < core.x1; x += 1) {
    for (let y = core.y0; y < core.y1; y += 1) {
      let sum = 0
      let n = 0
      for (let k = -radius; k <= radius; k += 1) {
        const yy = y + k
        if (yy < core.y0 || yy >= core.y1) continue
        sum += field[yy * w + x]!
        n += 1
      }
      out[y * w + x] = field[y * w + x]! - sum / Math.max(n, 1)
    }
  }
  return out
}

function pearson(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length)
  if (n < 8) return null
  let ma = 0, mb = 0
  for (let i = 0; i < n; i += 1) { ma += a[i]!; mb += b[i]! }
  ma /= n; mb /= n
  let num = 0, da = 0, db = 0
  for (let i = 0; i < n; i += 1) {
    const x = a[i]! - ma
    const y = b[i]! - mb
    num += x * y
    da += x * x
    db += y * y
  }
  return da > 0 && db > 0 ? num / Math.sqrt(da * db) : null
}

/** Correlation of the across GRADIENTS of the relief and the lit display. */
function gradientCorr(relief: Float32Array, luma: Float32Array, w: number, win: Win): number | null {
  const a: number[] = []
  const b: number[] = []
  for (let y = win.y0 + 1; y < win.y1 - 1; y += 1) {
    for (let x = win.x0; x < win.x1; x += 1) {
      a.push(relief[(y + 1) * w + x]! - relief[(y - 1) * w + x]!)
      b.push(luma[(y + 1) * w + x]! - luma[(y - 1) * w + x]!)
    }
  }
  return pearson(a, b)
}

// --- relief readback --------------------------------------------------------

interface EngineInternals {
  dw: number
  dh: number
  bristleCount: number
  relief: { views: (WebGLFramebuffer | null)[] }
  g: { readHalf: (fb: WebGLFramebuffer, w: number, h: number, ch: number) => Uint16Array }
}

function readRelief(engine: unknown, fromHalf: (h: number) => number): { field: Float32Array; w: number; h: number; peak: number } {
  const it = engine as unknown as EngineInternals
  const w = it.dw
  const h = it.dh
  const raw = it.g.readHalf(it.relief.views[0]!, w, h, 1)
  const field = new Float32Array(w * h)
  let peak = 0
  for (let i = 0; i < raw.length; i += 1) {
    const v = fromHalf(raw[i]!)
    field[i] = v
    if (v > peak) peak = v
  }
  return { field, w, h, peak }
}

// --- scenarios --------------------------------------------------------------

interface Entry {
  readonly color: string
  readonly points: readonly { x: number; y: number; p: number; tx: number; ty: number; tw: number }[]
  readonly mutationId: number
}

function horizontal(y: number, x0 = 0.10, x1 = 0.90, pressure = 0.72): Entry['points'] {
  return [
    { x: x0, y, p: pressure, tx: 0, ty: 0, tw: 0 },
    { x: (x0 + x1) / 2, y: y + 0.004, p: pressure, tx: 0, ty: 0, tw: 0 },
    { x: x1, y, p: pressure, tx: 0, ty: 0, tw: 0 },
  ]
}

/** One measured stroke (pink) — the smallest scene that carries the law. */
function singleScene(color = '#e26aa6'): Entry[] {
  return [{ color, points: horizontal(0.5), mutationId: 0x5a1c01 }]
}

/** Early three-stroke recreation (the first pass, before the reference arrived). */
function recreateScene(): Entry[] {
  return [
    { color: '#1b4fd8', points: horizontal(0.70, 0.08, 0.92), mutationId: 0x5c0a01 },
    { color: '#e8c53a', points: horizontal(0.58, 0.10, 0.90), mutationId: 0x5c0a02 },
    { color: '#e26aa6', points: horizontal(0.36, 0.08, 0.92), mutationId: 0x5c0a03 },
  ]
}

/**
 * The reference recreation (`reference/brush-emboss.png`): a deep-blue load that
 * crosses a yellow patch (the pickup blob at the blue stroke's centre) and a
 * magenta stroke below. Yellow is painted first and fixed, so the blue picks it
 * up as it crosses — the engine's closest analogue of the competitor's blob.
 * The sheet is 512² and the brush ~168 px so the strokes are the reference's
 * own scale (~70 px tall); the thread scale remains the engine's (see VERDICT).
 */
function referenceScene(): Entry[] {
  return [
    { color: '#16227a', points: horizontal(0.68, 0.08, 0.92), mutationId: 0x5c0b01 },
    { color: '#e0178c', points: horizontal(0.28, 0.10, 0.90), mutationId: 0x5c0b02 },
    // A short yellow load laid OVER the blue's centre — the reference's blob.
    { color: '#e8c81e', points: horizontal(0.68, 0.40, 0.52), mutationId: 0x5c0b03 },
  ]
}

/**
 * One smooth arc (a parabola) — the reference's threads follow the brush's
 * path, so the lanes must bend with it. The curvature radius at the apex is
 * ~114 px against a ~95 px brush half-width: gentle enough that no dab folds
 * on itself, curved enough that a straight lane would visibly leave it.
 */
function curveScene(color = '#16227a'): Entry[] {
  const points: Array<{ x: number; y: number; p: number; tx: number; ty: number; tw: number }> = []
  for (let i = 0; i <= 32; i += 1) {
    const t = i / 32
    points.push({
      x: 0.10 + 0.80 * t,
      y: 0.32 + 0.36 * (1 - (2 * t - 1) * (2 * t - 1)),
      p: 0.72, tx: 0, ty: 0, tw: 0,
    })
  }
  return [{ color, points, mutationId: 0x5a1c03 }]
}

/**
 * The reference's curved magenta stroke: a wide, fully loaded body with a
 * broad centerline wave and tapered ends. The fiber displacement (perlin or
 * the probe's sine) rides on top. Smoke-test palette: the reference's hot
 * magenta.
 */
function waveScene(color = '#d6008f'): Entry[] {
  const points: Array<{ x: number; y: number; p: number; tx: number; ty: number; tw: number }> = []
  for (let i = 0; i <= 48; i += 1) {
    const t = i / 48
    const x = 0.03 + 0.94 * t
    const y = 0.5 + 0.045 * Math.sin(t * Math.PI * 2 * 1.15 + 0.6)
    const taper = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.04) / 0.92)))
    points.push({ x, y, p: 0.55 + 0.4 * taper, tx: 0, ty: 0, tw: 0 })
  }
  return [{ color, points, mutationId: 0x5a1c04 }]
}

// (kept as a function so the mutation id is a plain integer literal)
function readScene(name: string): Entry[] {
  if (name === 'refscene') return referenceScene()
  if (name === 'recreate') return recreateScene()
  if (name === 'curve') return curveScene()
  if (name === 'wave') return waveScene()
  return singleScene()
}

// --- one run ----------------------------------------------------------------

interface RunOptions {
  readonly flavor: 'baseline' | 'candidate'
  readonly sheet: number
  readonly brush: string
  readonly sizePx: number
  readonly params: Record<string, number>
  readonly scene: Entry[]
  readonly light: { azimuth: number; elevation: number; intensity: number }
  readonly arms: number
  readonly gain: number
  readonly base: number
  readonly label: string
  /** SPIKE 007 probe only: fiber-warp noise size (< 1 = larger features). */
  readonly warpScale?: number
  /** SPIKE 007 probe only: 0 = shipped relief, 1 = blurred coverage. */
  readonly reliefSmooth?: number
  readonly reliefBlurPx?: number
  /** SPIKE 007 probe only: 0 = shipped perlin fBm, 1 = broad along-stroke sine. */
  readonly warpMode?: number
  readonly waveLen?: number
  readonly waveAmp?: number
  readonly waveSkew?: number
  /** SPIKE 007 probe only: the sheen gate/gain (defaults are the shipped constants). */
  readonly specLo?: number
  readonly specHi?: number
  readonly specGain?: number
  readonly specGloss?: number
}

interface RunReport {
  readonly label: string
  readonly arms: number
  readonly gain: number
  readonly base: number
  readonly digests: { transparent: string; white: string; relief: string }
  readonly reliefPeak: number
  readonly bristleCount: number
  readonly strokeWidthPx: number
  readonly bbox: Win | null
  readonly core: Win | null
  readonly relief: {
    mean: number
    acrossHighPass: number
    acrossHighPassNorm: number
    alongHighPass: number
    acrossRangeMedian: number
    acrossRangeNorm: number
    laneHalfLag: number | null
    laneTroughLag: number | null
    corr: number[]
  } | null
  readonly display: {
    acrossHighPass: number
    alongHighPass: number
    texelEnergy: number
    meanAbs: number
    p95Abs: number
    p999Abs: number
    maxAbs: number
    signFlipRate: number
    gradientCorr: number | null
  } | null
  /** The FILM's own texture (unshaded) — where the fiber lanes and their moiré live. */
  readonly film: {
    acrossHighPass: number
    alongHighPass: number
    texelEnergy: number
    signFlipRate: number
    laneHalfLag: number | null
    laneTroughLag: number | null
    /** Near-white inside the ink bbox: unpainted paper gaps (0..1). */
    paperFraction: number
  } | null
}

function separator(): void { /* no-op: the probe page never scrolls */ }

interface RunOutput {
  readonly report: RunReport
  readonly transparent: HTMLCanvasElement
  readonly unshaded: Float32Array
  readonly reliefField: Float32Array
  readonly core: Win | null
  readonly w: number
  readonly h: number
}

function runOne(opts: RunOptions): RunOutput {
  const isBase = opts.flavor === 'baseline'
  if (isBase) baseEngine = null
  else candEngine = null

  const papers = isBase ? BASE_PAPERS : CAND_PAPERS
  const cold = papers.find((p) => p.id === 'cold') as BasePaper | CandPaper | undefined
  if (!cold) throw new Error("paper preset 'cold' is not in PAPERS")

  const createAdapter = isBase ? createBaseAdapter : createCandAdapter
  const toStroke = isBase ? baseToStudioStroke : candToStudioStroke
  const fromHalf = isBase ? baseFromHalf : candFromHalf
  const make = () => createAdapter({
    width: opts.sheet,
    height: opts.sheet,
    paperPreset: cold as never,
    paperStrength: PAPER_STRENGTH,
    paperSeed: PAPER_SEED,
    light: opts.light,
  })
  const adapter = withSeededMathRandom(PAPER_SEED, make)
  try {
    const engine = isBase ? baseEngine : candEngine
    if (engine === null) throw new Error(`probe never captured the ${opts.flavor} engine`)

    if (!isBase) {
      const probe = engine as unknown as {
        setProbeFiberRelief?: (arms: number, gain: number, base?: number) => void
        setProbeWarpScale?: (scale: number) => void
        setProbeReliefSmooth?: (mix: number, blurPx: number) => void
        setProbeWave?: (mode: number, lenHalfWidths: number, amp: number, skew: number) => void
        setProbeSpec?: (lo: number, hi: number, gain: number, gloss?: number) => void
      }
      if (typeof probe.setProbeFiberRelief === 'function') probe.setProbeFiberRelief(opts.arms, opts.gain, opts.base)
      if (typeof probe.setProbeWarpScale === 'function') probe.setProbeWarpScale(opts.warpScale ?? WARP_SCALE)
      if (typeof probe.setProbeReliefSmooth === 'function') probe.setProbeReliefSmooth(opts.reliefSmooth ?? RELIEF_SMOOTH, opts.reliefBlurPx ?? RELIEF_BLUR)
      if (typeof probe.setProbeWave === 'function') probe.setProbeWave(opts.warpMode ?? WAVE_MODE, opts.waveLen ?? WAVE_LEN, opts.waveAmp ?? WAVE_AMP, opts.waveSkew ?? WAVE_SKEW)
      if (typeof probe.setProbeSpec === 'function') probe.setProbeSpec(opts.specLo ?? SPEC_LO, opts.specHi ?? SPEC_HI, opts.specGain ?? SPEC_GAIN, opts.specGloss ?? SPEC_GLOSS)
    }

    for (const entry of opts.scene) {
      const stroke = toStroke({
        tool: 'brush',
        color: entry.color,
        params: { ...opts.params, size: opts.sizePx },
        brushId: opts.brush,
        points: entry.points.map((p) => ({ ...p })),
        mutationId: entry.mutationId,
        timestamp: 0,
      })
      adapter.applyStroke(stroke as never)
      for (let tick = 0; tick <= 6; tick += 1) adapter.stepTick(tick)
      adapter.fix()
    }

    const engineAny = engine as unknown as {
      exportCanvas: (b: string, t?: boolean) => HTMLCanvasElement
      readback: (flat: boolean, mode?: number, texture?: boolean) => Uint8Array
      dw: number
      dh: number
    }
    const transparent = engineAny.exportCanvas('transparent')
    const white = engineAny.exportCanvas('white')
    const w = transparent.width
    const h = transparent.height
    // MODE.transparent = 2. The FLAT readback is the same display with the
    // emboss term switched off (uFlat = 1), so shaded − flat is exactly the
    // lit term — the emboss's own contribution, isolated from the paint's
    // texture. This is the field every display metric below judges.
    const flatBytes = engineAny.readback(true, 2, true)
    const shadedBytes = engineAny.readback(false, 2, true)
    const shade = shadeResidual(shadedBytes, flatBytes, w, h)
    const unshaded = lumaFromRgba(flatBytes, w, h)
    const bbox = inkBBox(unshaded, w, h)
    const core = bbox ? clampWin(coreWindow(bbox), w, h) : null

    const relief = readRelief(engine, fromHalf)

    let reliefMetrics: RunReport['relief'] = null
    let displayMetrics: RunReport['display'] = null
    let filmMetrics: RunReport['film'] = null
    if (bbox && core) {
      const sum = (() => {
        let s = 0
        let n = 0
        for (let y = core.y0; y < core.y1; y += 1) {
          for (let x = core.x0; x < core.x1; x += 1) { s += relief.field[y * w + x]!; n += 1 }
        }
        return n > 0 ? s / n : 0
      })()
      const auto = profileAutocorr(relief.field, w, core)
      const range = acrossRange(relief.field, w, core)
      const reliefHP = acrossHighPass(relief.field, w, core)
      const absShade: number[] = []
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0; x < core.x1; x += 1) absShade.push(Math.abs(shade[y * w + x]!))
      }
      absShade.sort((a, b) => a - b)
      const at = (q: number) => absShade[Math.min(absShade.length - 1, Math.max(0, Math.round(q * (absShade.length - 1))))] ?? 0
      reliefMetrics = {
        mean: round(sum, 6),
        acrossHighPass: round(reliefHP, 6),
        acrossHighPassNorm: round(reliefHP / Math.max(sum, 1e-9), 3),
        alongHighPass: round(alongHighPass(relief.field, w, core), 6),
        acrossRangeMedian: round(range.median, 6),
        acrossRangeNorm: round(range.median / Math.max(sum, 1e-9), 3),
        laneHalfLag: auto.halfLag,
        laneTroughLag: auto.troughLag,
        corr: auto.r,
      }
      displayMetrics = {
        acrossHighPass: round(acrossHighPass(shade, w, core), 4),
        alongHighPass: round(alongHighPass(shade, w, core), 4),
        texelEnergy: round(texelEnergy(shade, w, core), 4),
        meanAbs: round(absShade.reduce((s, v) => s + v, 0) / Math.max(absShade.length, 1), 4),
        p95Abs: round(at(0.95), 3),
        p999Abs: round(at(0.999), 3),
        maxAbs: round(absShade[absShade.length - 1] ?? 0, 3),
        signFlipRate: round(signFlipRate(shade, w, core, 1.0), 5),
        gradientCorr: (() => { const c = gradientCorr(relief.field, shade, w, core); return c === null ? null : round(c, 4) })(),
      }
      const filmAuto = profileAutocorr(unshaded, w, core)
      let paperPx = 0
      let boxPx = 0
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0; x < core.x1; x += 1) {
          if (unshaded[y * w + x]! >= 240) paperPx += 1
          boxPx += 1
        }
      }
      filmMetrics = {
        acrossHighPass: round(acrossHighPass(unshaded, w, core), 4),
        alongHighPass: round(alongHighPass(unshaded, w, core), 4),
        texelEnergy: round(texelEnergy(unshaded, w, core), 4),
        signFlipRate: round(signFlipRate(unshaded, w, core, 1.5), 5),
        laneHalfLag: filmAuto.halfLag,
        laneTroughLag: filmAuto.troughLag,
        paperFraction: round(boxPx > 0 ? paperPx / boxPx : 0, 4),
      }
    }

    const it = engine as unknown as EngineInternals
    const count = it.bristleCount
    const widthPx = bbox ? bbox.y1 - bbox.y0 : 0

    return {
      report: {
        label: opts.label,
        arms: opts.arms,
        gain: opts.gain,
        base: opts.base,
        digests: {
          transparent: digestCanvas(transparent),
          white: digestCanvas(white),
          relief: fnvBytes(it.g.readHalf(it.relief.views[0]!, w, h, 1)),
        },
        reliefPeak: round(relief.peak, 5),
        bristleCount: count,
        strokeWidthPx: widthPx,
        bbox,
        core,
        relief: reliefMetrics,
        display: displayMetrics,
        film: filmMetrics,
      },
      transparent,
      unshaded,
      reliefField: relief.field,
      core,
      w,
      h,
    }
  } finally {
    adapter.dispose()
  }
}

function round(v: number, digits: number): number {
  const f = 10 ** digits
  return Math.round(v * f) / f
}

// --- PNG composition --------------------------------------------------------

interface Crop { readonly win: Win; readonly zoom: number; readonly label: string }

function cropCanvas(source: HTMLCanvasElement, win: Win, zoom: number): HTMLCanvasElement {
  const cw = Math.max(1, win.x1 - win.x0)
  const ch = Math.max(1, win.y1 - win.y0)
  const out = document.createElement('canvas')
  out.width = cw * zoom
  out.height = ch * zoom
  const ctx = out.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  // The source canvas is top-down; convert the doc-space (bottom-up) window.
  const sx = win.x0
  const sy = source.height - win.y1
  ctx.drawImage(source, sx, sy, cw, ch, 0, 0, out.width, out.height)
  return out
}

/** Full sheet (scaled to 560 wide) beside one or two labelled zoom crops. */
/** A grayscale image of a float field in doc (bottom-up) coordinates. */
function fieldCanvas(field: Float32Array, w: number, h: number, scale: number, invert = false): HTMLCanvasElement {
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')!
  const img = ctx.createImageData(w, h)
  for (let y = 0; y < h; y += 1) {
    const src = (h - 1 - y) * w
    const dst = y * w * 4
    for (let x = 0; x < w; x += 1) {
      let v = field[src + x]! * scale
      if (invert) v = 1 - v
      const b = Math.max(0, Math.min(255, Math.round(v * 255)))
      const i = dst + x * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = b
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return out
}

/** |a − b| × gain, grayscale — where and how strongly the candidate changes the display. */
function diffCanvas(a: HTMLCanvasElement, b: HTMLCanvasElement, gain: number): HTMLCanvasElement {
  const ctxA = a.getContext('2d')!.getImageData(0, 0, a.width, a.height).data
  const ctxB = b.getContext('2d')!.getImageData(0, 0, b.width, b.height).data
  const out = document.createElement('canvas')
  out.width = a.width
  out.height = a.height
  const ctx = out.getContext('2d')!
  const img = ctx.createImageData(a.width, a.height)
  for (let i = 0; i < ctxA.length; i += 4) {
    const d = (Math.abs(ctxA[i]! - ctxB[i]!) + Math.abs(ctxA[i + 1]! - ctxB[i + 1]!) + Math.abs(ctxA[i + 2]! - ctxB[i + 2]!)) / 3
    const b = Math.max(0, Math.min(255, Math.round(d * gain)))
    img.data[i] = img.data[i + 1] = img.data[i + 2] = b
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return out
}

function panelPng(panels: Array<{ label: string; canvas: HTMLCanvasElement; win?: Win; zoom?: number }>): HTMLCanvasElement {
  const rendered = panels.map((p) => ({
    label: p.label,
    canvas: p.win ? cropCanvas(p.canvas, p.win, p.zoom ?? 1) : p.canvas,
  }))
  const width = rendered.reduce((s, p) => s + p.canvas.width + 10, 0) + 10
  const height = Math.max(40, ...rendered.map((p) => p.canvas.height + 24)) + 8
  const out = document.createElement('canvas')
  out.width = width
  out.height = height
  const ctx = out.getContext('2d')!
  ctx.fillStyle = '#111'
  ctx.fillRect(0, 0, width, height)
  ctx.font = '12px ui-monospace, monospace'
  let x = 10
  for (const p of rendered) {
    ctx.fillStyle = '#ddd'
    ctx.fillText(p.label, x, 16)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(p.canvas, x, 24)
    x += p.canvas.width + 10
  }
  return out
}

function composePng(full: HTMLCanvasElement, crops: Crop[]): HTMLCanvasElement {
  const fullW = 560
  const fullH = Math.round((full.height / full.width) * fullW)
  const cropCanvases = crops.map((c) => ({
    label: c.label,
    canvas: cropCanvas(full, c.win, c.zoom),
  }))
  const stripW = cropCanvases.reduce((s, c) => s + c.canvas.width + 8, 0)
  const width = Math.max(fullW + 8 + stripW, 640)
  const height = Math.max(fullH, ...cropCanvases.map((c) => c.canvas.height + 20), 40) + 28
  const out = document.createElement('canvas')
  out.width = width
  out.height = height
  const ctx = out.getContext('2d')!
  ctx.fillStyle = '#111'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(full, 0, 0, fullW, fullH)
  ctx.fillStyle = '#ddd'
  ctx.font = '12px ui-monospace, monospace'
  ctx.fillText('sheet', 6, fullH + 16)
  let x = fullW + 24
  for (const c of cropCanvases) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(c.canvas, x, 20)
    ctx.fillStyle = '#ddd'
    ctx.fillText(c.label, x, 14)
    x += c.canvas.width + 8
  }
  return out
}

function cropFor(bbox: Win | null, sheet: number, sizePx: number): Crop {
  // About half a brush wide, so a 1–2 px lane is several screen pixels after
  // the zoom. The zoom is what makes a groove visible in the report.
  const side = Math.min(sheet, Math.max(96, Math.round(sizePx * 0.5)))
  const cx = bbox ? Math.round((bbox.x0 + bbox.x1) / 2) : Math.round(sheet / 2)
  const cy = bbox ? Math.round((bbox.y0 + bbox.y1) / 2) : Math.round(sheet / 2)
  const half = Math.round(side / 2)
  const win: Win = {
    x0: Math.max(0, Math.min(sheet - side, cx - half)),
    y0: Math.max(0, Math.min(sheet - side, cy - half)),
    x1: 0,
    y1: 0,
  }
  win.x1 = win.x0 + side
  win.y1 = win.y0 + side
  const zoom = Math.max(1, Math.min(8, Math.round(480 / side)))
  return { win, zoom, label: `${side} px @ ${zoom}x` }
}

// --- gate drivers -----------------------------------------------------------

interface GateResult {
  readonly gate: string
  readonly renderer: string
  readonly sheet: number
  readonly brush: string
  readonly light: string
  readonly runs: RunReport[]
  readonly pngs: Record<string, string>
  readonly extra?: Record<string, unknown>
}

function renderer(flavor: 'baseline' | 'candidate'): string {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const Engine = flavor === 'baseline' ? BaseEngine : CandEngine
  const engine = withSeededMathRandom(PAPER_SEED, () => new Engine(canvas, null, {}, [32, 32]))
  try {
    const gl = (engine as unknown as { gl: WebGL2RenderingContext }).gl
    return gl.getParameter(gl.RENDERER) as string
  } finally {
    engine.destroy()
  }
}

const QUERY = new URLSearchParams(location.search)
const GATE = QUERY.get('gate') ?? 'q1'
const SHEET = Number(QUERY.get('sheet') ?? '1536')
const BRUSH = QUERY.get('brush') ?? 'bristle-acrylic'
const SIZE = Number(QUERY.get('sizePx') ?? '256')
const LIGHT_NAME = QUERY.get('light') ?? 'default'
const FLAVOR = (QUERY.get('engine') ?? 'candidate') as 'baseline' | 'candidate'
const EMBOSS = Number(QUERY.get('emboss') ?? '5')
const LINE = Number(QUERY.get('line') ?? '70')
const CELL = Number(QUERY.get('cell') ?? '30')
const VALUE = Number(QUERY.get('value') ?? '0')
const WARP = Number(QUERY.get("warp") ?? "85")
const BODY = Number(QUERY.get("body") ?? "0")
const WARP_SCALE = Number(QUERY.get('warpScale') ?? '1')
const RELIEF_SMOOTH = Number(QUERY.get('reliefSmooth') ?? '0')
const RELIEF_BLUR = Number(QUERY.get('reliefBlur') ?? '4')
const WAVE_MODE = Number(QUERY.get('warpMode') ?? '0')
const WAVE_LEN = Number(QUERY.get('waveLen') ?? '2')
const WAVE_AMP = Number(QUERY.get('waveAmp') ?? '0.5')
const WAVE_SKEW = Number(QUERY.get('waveSkew') ?? '0')
const SPEC_LO = Number(QUERY.get('specLo') ?? '0.05')
const SPEC_HI = Number(QUERY.get('specHi') ?? '0.35')
const SPEC_GAIN = Number(QUERY.get('specGain') ?? '1')
const SPEC_GLOSS = Number(QUERY.get('specGloss') ?? '16')

const LIGHTS: Record<string, { azimuth: number; elevation: number; intensity: number }> = {
  default: { azimuth: 130, elevation: 38, intensity: 1 },
  raking: { azimuth: 130, elevation: 15, intensity: 1 },
}

function lightFor(name: string): { azimuth: number; elevation: number; intensity: number } {
  const light = LIGHTS[name]
  if (!light) throw new Error(`invalid light "${name}" (default|raking)`)
  return { ...light }
}

function params(over: Record<string, number> = {}): Record<string, number> {
  return { ...BASE_PARAMS, body: BODY, emboss: EMBOSS, fiberWarp: WARP, fiberLine: LINE, fiberCell: CELL, fiberValue: VALUE, ...over }
}

function sizeDefault(): number {
  return Number.isFinite(SIZE) ? SIZE : BRUSH_PHYSICS[BRUSH]?.sizePx ?? 120
}

function runGate(): GateResult {
  const pngs: Record<string, string> = {}
  const runs: RunReport[] = []
  const extra: Record<string, unknown> = {}
  const light = lightFor(LIGHT_NAME)

  if (GATE === 'identity') {
    // The dual-engine gate: the shipped bytes must survive the probe. Runs
    // sequentially in one page — the paper seed is pinned, so geometry is
    // identical without two live WebGL contexts.
    const cases: Array<{ name: string; brush: string; params: Record<string, number>; emboss: number; flavor: 'baseline' | 'candidate'; arms: number }> = [
      { name: 'fibers-0__baseline', brush: BRUSH, params: params({ fiberLine: 0, fiberCell: 0, fiberValue: 0 }), emboss: EMBOSS, flavor: 'baseline', arms: 0 },
      { name: 'fibers-0__candidate', brush: BRUSH, params: params({ fiberLine: 0, fiberCell: 0, fiberValue: 0 }), emboss: EMBOSS, flavor: 'candidate', arms: 3 },
      { name: 'fibers-0-contrast__candidate', brush: BRUSH, params: params({ fiberLine: 0, fiberCell: 0, fiberValue: 0 }), emboss: EMBOSS, flavor: 'candidate', arms: 3, base: 0.55 },
      { name: 'fibers-0-contrast__baseline', brush: BRUSH, params: params({ fiberLine: 0, fiberCell: 0, fiberValue: 0 }), emboss: EMBOSS, flavor: 'baseline', arms: 0 },
      { name: 'emboss-0__baseline', brush: BRUSH, params: params(), emboss: 0, flavor: 'baseline', arms: 0 },
      { name: 'emboss-0__candidate', brush: BRUSH, params: params(), emboss: 0, flavor: 'candidate', arms: 3 },
      { name: 'watercolor__baseline', brush: 'round', params: params(), emboss: EMBOSS, flavor: 'baseline', arms: 0 },
      { name: 'watercolor__candidate', brush: 'round', params: params(), emboss: EMBOSS, flavor: 'candidate', arms: 3 },
      { name: 'active__candidate-arms0', brush: BRUSH, params: params(), emboss: EMBOSS, flavor: 'candidate', arms: 0 },
      { name: 'active__candidate-arms3', brush: BRUSH, params: params(), emboss: EMBOSS, flavor: 'candidate', arms: 3 },
      { name: 'repeat__candidate-arms3', brush: BRUSH, params: params(), emboss: EMBOSS, flavor: 'candidate', arms: 3 },
    ]
    for (const c of cases) {
      const out = runOne({
        flavor: c.flavor,
        sheet: 512,
        brush: c.brush,
        sizePx: c.brush === 'round' ? 64 : sizeDefault(),
        params: { ...c.params, emboss: c.emboss },
        scene: singleScene(),
        light,
        arms: c.arms,
        gain: c.base !== undefined ? 3 : 1,
        base: c.base ?? 1,
        label: c.name,
      })
      runs.push(out.report)
    }
    return {
      gate: GATE,
      renderer: renderer('candidate'),
      sheet: 512,
      brush: BRUSH,
      light: LIGHT_NAME,
      runs,
      pngs,
    }
  }

  if (GATE === 'parity') {
    // The stroke-layer path at edgeFade ≈ 0 should land the SAME relief the
    // sheet path lands: the relief deposit is one shader, the merge is
    // relief_S + aEff·relief_L with aEff ≈ 0.999.
    const sheetRuns: RunReport[] = []
    for (const [label, edgeFade] of [['sheet', 0], ['layer', 0.001]] as const) {
      const out = runOne({
        flavor: 'candidate',
        sheet: SHEET,
        brush: BRUSH,
        sizePx: sizeDefault(),
        params: params({ edgeFade }),
        scene: singleScene(),
        light,
        arms: 3,
        gain: 1,
        base: 1,
        label,
      })
      sheetRuns.push(out.report)
    }
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs: sheetRuns, pngs }
  }

  if (GATE === 'scene') {
    const out = runOne({
      flavor: FLAVOR,
      sheet: SHEET,
      brush: BRUSH,
      sizePx: sizeDefault(),
      params: params({ fiberValue: VALUE }),
      scene: readScene(QUERY.get('scene') ?? 'recreate'),
      light,
      arms: 3,
      gain: 1,
      base: 1,
      label: FLAVOR,
    })
    runs.push(out.report)
    // The reference scene has two strokes plus a blob: a single centred crop
    // lands between them, so ship the whole sheet (the contact sheet shows it
    // beside the reference at the same display width) plus 1:1 crops of each
    // stroke, where the lane/moiré structure is judged.
    if ((QUERY.get('scene') ?? '') === 'refscene') {
      pngs.sheet = out.transparent.toDataURL('image/png')
      const s = SHEET
      const win = (y0: number, y1: number) => ({
        x0: Math.round(s * 0.06), y0: Math.round(s * y0),
        x1: Math.round(s * 0.94), y1: Math.round(s * y1),
      })
      pngs.strokes = panelPng([
        { label: 'blue (x3)', canvas: out.transparent, win: win(0.58, 0.78), zoom: 3 },
        { label: 'magenta (x3)', canvas: out.transparent, win: win(0.18, 0.38), zoom: 3 },
      ]).toDataURL('image/png')
    } else {
      pngs.sheet = composePng(out.transparent, [cropFor(out.report.bbox, SHEET, sizeDefault())]).toDataURL('image/png')
    }
    return { gate: GATE, renderer: renderer(FLAVOR), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs }
  }

  if (GATE === 'warp') {
    // The artist's hypothesis: the moiré comes from displacement features that
    // are too SMALL. Same reference scene, same amplitude; only the noise size
    // changes (warpScale < 1 = larger features). Note the frequency multiplier
    // scales BOTH axes of the fBm lookup, so every octave grows together.
    const s = SHEET
    const win = (y0: number, y1: number) => ({
      x0: Math.round(s * 0.06), y0: Math.round(s * y0),
      x1: Math.round(s * 0.94), y1: Math.round(s * y1),
    })
    for (const scale of [1, 0.5, 0.25, 0.125]) {
      const out = runOne({
        flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: sizeDefault(),
        params: params({}), scene: readScene('refscene'), light, arms: 0, gain: 1, base: 1,
        warpScale: scale, label: `warpScale ${scale}`,
      })
      runs.push(out.report)
      const tag = String(scale).replace(/[^a-z0-9]+/gi, '-')
      pngs[`scale-${tag}`] = panelPng([
        { label: `blue x3 — noise size x${scale}`, canvas: out.transparent, win: win(0.58, 0.78), zoom: 3 },
        { label: `magenta x3 — noise size x${scale}`, canvas: out.transparent, win: win(0.18, 0.38), zoom: 3 },
      ]).toDataURL('image/png')
    }
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs }
  }

  if (GATE === 'curve') {
    // Do the drawn fiber lanes follow the brush's path around a bend? One
    // smooth arc, fibers on; displacement off vs shipped. The apex crop is the
    // inside of the bend, where a lane that is not advected with the path
    // would fan or tear.
    const s = SHEET
    const apex = {
      x0: Math.round(s * 0.30), y0: Math.round(s * 0.50),
      x1: Math.round(s * 0.70), y1: Math.round(s * 0.88),
    }
    const flank = {
      x0: Math.round(s * 0.60), y0: Math.round(s * 0.32),
      x1: Math.round(s * 0.90), y1: Math.round(s * 0.66),
    }
    for (const [label, warp] of [['warp 0', 0], ['warp 85', WARP]] as const) {
      const out = runOne({
        flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: sizeDefault(),
        // A fully loaded brush: the canonical 50/50 load runs dry before the
        // arc ends, and a truncated stroke cannot show whether the lanes
        // follow the path. Only the paint budget changes; every fiber law is
        // untouched.
        params: params({ fiberWarp: warp, load: 100, flow: 100, refill: 100 }),
        scene: readScene('curve'), light, arms: 0, gain: 1, base: 1,
        label,
      })
      runs.push(out.report)
      const tag = label.replace(/[^a-z0-9]+/gi, '-')
      pngs[tag] = panelPng([
        { label: `${label} — apex x3`, canvas: out.transparent, win: apex, zoom: 3 },
        { label: `${label} — flank x3`, canvas: out.transparent, win: flank, zoom: 3 },
      ]).toDataURL('image/png')
    }
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs }
  }

  if (GATE === 'look') {
    // The artist's reference comparison: one wide, fully loaded magenta
    // stroke with a broad centerline wave, painted (a) with the shipped
    // perlin displacement and sheen, (b) with the probe's broad sine, and
    // (c) with the sine plus a lowered sheen gate so the specular highlight
    // fires like the reference's near-white crests.
    const variants = [
      { label: 'perlin · E5 · sheen shipped', mode: 0, warp: 85, len: 2, amp: 0.5, cell: 30, emboss: 5, spec: [0.05, 0.35, 1] as const, gloss: 16 },
      { label: 'no warp · E5 · line only · spec', mode: 0, warp: 0, len: 2, amp: 0.5, cell: 0, emboss: 5, spec: [0.02, 0.12, 2] as const, gloss: 16 },
      { label: 'sine 3.5 amp .25 · E5 · line only · spec', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 2] as const, gloss: 16 },
      { label: 'sine 2.0 amp .5 · E5 · cells · spec', mode: 1, warp: 85, len: 2, amp: 0.5, cell: 30, emboss: 5, spec: [0.02, 0.12, 2] as const, gloss: 16 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 2] as const, gloss: 16 },
      { label: 'sine 3.5 amp .25 · E5 · line only · spec x4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 4] as const, gloss: 16 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec x4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 4] as const, gloss: 16 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec x4 gloss 6', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 4] as const, gloss: 6 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec x6 gloss 4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 6] as const, gloss: 4 },
      { label: 'sine 3.5 amp .25 · E20 · line only · raking', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 4] as const, gloss: 4, light: 'raking' },
    ]
    const s = SHEET
    const body = {
      x0: Math.round(s * 0.02), y0: Math.round(s * 0.28),
      x1: Math.round(s * 0.98), y1: Math.round(s * 0.72),
    }
    const close = {
      x0: Math.round(s * 0.30), y0: Math.round(s * 0.36),
      x1: Math.round(s * 0.62), y1: Math.round(s * 0.64),
    }
    for (const v of variants) {
      const out = runOne({
        flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: sizeDefault(),
        params: params({
          emboss: v.emboss, load: 100, flow: 100, refill: 100,
          fiberWarp: v.warp, fiberLine: 70, fiberCell: v.cell, fiberValue: 0,
        }),
        scene: readScene('wave'), light: lightFor(v.light ?? LIGHT_NAME), arms: 0, gain: 1, base: 1,
        warpMode: v.mode, waveLen: v.len, waveAmp: v.amp, waveSkew: 0,
        specLo: v.spec[0], specHi: v.spec[1], specGain: v.spec[2], specGloss: v.gloss,
        label: v.label,
      })
      runs.push(out.report)
      const tag = v.label.replace(/[^a-z0-9]+/gi, '-').replace(/-+$/g, '').toLowerCase()
      pngs[tag] = panelPng([
        { label: `${v.label} — body x2`, canvas: out.transparent, win: body, zoom: 2 },
        { label: `${v.label} — close x3`, canvas: out.transparent, win: close, zoom: 3 },
      ]).toDataURL('image/png')
    }
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs }
  }

  if (GATE === 'relief') {
    // "The relief field is too noisy — it should be smooth like smoke/clouds."
    // Probe law: blur the deposit's coverage with a 9-tap box before writing
    // thickness. Nothing else changes; the film is untouched. The field panel
    // is normalised per variant so the texture, not the amplitude, is judged.
    const variants = [
      { label: 'shipped emboss 5', smooth: 0, blur: 4, emboss: 5 },
      { label: 'blur 4 emboss 5', smooth: 1, blur: 4, emboss: 5 },
      { label: 'shipped emboss 20', smooth: 0, blur: 4, emboss: 20 },
      { label: 'blur 2 emboss 20', smooth: 1, blur: 2, emboss: 20 },
      { label: 'blur 4 emboss 20', smooth: 1, blur: 4, emboss: 20 },
      { label: 'blur 8 emboss 20', smooth: 1, blur: 8, emboss: 20 },
      { label: 'shipped emboss 100', smooth: 0, blur: 4, emboss: 100 },
      { label: 'blur 4 emboss 100', smooth: 1, blur: 4, emboss: 100 },
      { label: 'blur 8 emboss 100', smooth: 1, blur: 8, emboss: 100 },
    ]
    const outputs: RunOutput[] = []
    for (const v of variants) {
      const out = runOne({
        flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: sizeDefault(),
        params: params({ emboss: v.emboss }), scene: singleScene(), light, arms: 0, gain: 1, base: 1,
        reliefSmooth: v.smooth, reliefBlurPx: v.blur, label: v.label,
      })
      outputs.push(out)
      runs.push(out.report)
      const crop = cropFor(out.report.bbox, SHEET, sizeDefault())
      pngs[v.label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()] = composePng(out.transparent, [crop]).toDataURL('image/png')
    }
    const first = outputs[0]
    if (first && first.core) {
      const w = first.w
      const h = first.h
      const crop = cropFor(first.report.bbox, SHEET, sizeDefault())
      pngs.fields = panelPng(variants.map((v, i) => {
        const peak = outputs[i]!.report.reliefPeak
        return {
          label: `${v.label} — relief (peak-normalised)`,
          canvas: fieldCanvas(outputs[i]!.reliefField, w, h, 0.9 / Math.max(peak, 1e-6)),
          win: crop.win,
          zoom: crop.zoom,
        }
      })).toDataURL('image/png')
    }
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs }
  }

  interface Variant { label: string; arms: number; gain: number; base?: number; params?: Record<string, number>; sizePx?: number; light?: string }
  const variants: Variant[] = []
  if (GATE === 'q1') {
    variants.push({ label: 'shipped (arms 0)', arms: 0, gain: 1 })
    variants.push({ label: 'coupled line+cells (arms 3, gain 1)', arms: 3, gain: 1 })
    variants.push({ label: 'no fibers control', arms: 3, gain: 1, params: { fiberLine: 0, fiberCell: 0, fiberValue: 0 } })
  } else if (GATE === 'arms') {
    variants.push({ label: 'line only', arms: 1, gain: 1 })
    variants.push({ label: 'line + cells', arms: 3, gain: 1 })
    variants.push({ label: 'line + cells + value', arms: 7, gain: 1, params: { fiberValue: 20 } })
  } else if (GATE === 'gain') {
    variants.push({ label: "automatic (base 1, gain 1)", arms: 3, gain: 1, base: 1 })
    variants.push({ label: "contrast base .55 gain 1", arms: 3, gain: 1, base: 0.55 })
    variants.push({ label: "contrast base .55 gain 2", arms: 3, gain: 2, base: 0.55 })
    variants.push({ label: "contrast base .55 gain 3", arms: 3, gain: 3, base: 0.55 })
  } else if (GATE === 'emboss') {
    // Can the coupling be SEEN when the emboss is pushed above the UI band?
    // Emboss 100 is 20x the row's ceiling (engine 1.0) — an exaggeration, not
    // a shipping suggestion, that tells whether the grooves exist at all.
    variants.push({ label: 'emboss 5 shipped', arms: 0, gain: 1 })
    variants.push({ label: 'emboss 20 shipped', arms: 0, gain: 1, params: { emboss: 20 } })
    variants.push({ label: 'emboss 20 coupled', arms: 3, gain: 1, params: { emboss: 20 } })
    variants.push({ label: 'emboss 20 no fibers', arms: 3, gain: 1, params: { emboss: 20, fiberLine: 0, fiberCell: 0 } })
    variants.push({ label: 'emboss 100 shipped', arms: 0, gain: 1, params: { emboss: 100 } })
    variants.push({ label: 'emboss 100 coupled', arms: 3, gain: 1, params: { emboss: 100 } })
  } else {
    for (const sizePx of [64, 256, 1024]) {
      for (const lightName of ['default', 'raking']) {
        for (const arms of [0, 3]) {
          variants.push({
            label: `${sizePx}px ${lightName} ${arms === 0 ? 'shipped' : 'coupled'}`,
            arms,
            gain: 1,
            sizePx,
            light: lightName,
          })
        }
      }
    }
  }

  const outputs: RunOutput[] = []
  for (const v of variants) {
    const sizePx = v.sizePx ?? sizeDefault()
    const lightName = v.light ?? LIGHT_NAME
    const out = runOne({
      flavor: 'candidate',
      sheet: SHEET,
      brush: BRUSH,
      sizePx,
      params: params(v.params ?? {}),
      scene: singleScene(),
      light: lightFor(lightName),
      arms: v.arms,
      gain: v.gain,
      base: v.base ?? 1,
      label: v.label,
    })
    outputs.push(out)
    runs.push(out.report)
    const crop = cropFor(out.report.bbox, SHEET, sizePx)
    const composed = composePng(out.transparent, [crop])
    pngs[v.label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()] = composed.toDataURL('image/png')
  }

  // The q1 comparison is the whole point: report the deltas beside the runs.
  if (GATE === 'q1') {
    const base = runs[0]
    const cand = runs[1]
    const control = runs[2]
    if (base && cand) {
      const ratio = (a?: number, b?: number) => (a !== undefined && b !== undefined ? round(a / Math.max(b, 1e-9), 3) : null)
      // The film's DRAWN lane signature: fibers-on minus fibers-off, same
      // stroke and seed. It is exactly what the artist calls the thread.
      let alignment: Record<string, unknown> | null = null
      const shippedOut = outputs[0]
      const coupledOut = outputs[1]
      const controlOut = outputs[2]
      if (shippedOut && coupledOut && controlOut && shippedOut.core) {
        const w = shippedOut.w
        const core = shippedOut.core
        const laneSigRaw = new Float32Array(shippedOut.unshaded.length)
        for (let i = 0; i < laneSigRaw.length; i += 1) {
          laneSigRaw[i] = shippedOut.unshaded[i]! - controlOut.unshaded[i]!
        }
        // Rank on the LANE-SCALE part only (see highPassAcross): the raw
        // signature's 28/255 global shift would otherwise dominate.
        const laneSig = highPassAcross(laneSigRaw, w, core)
        const cp = (field: Float32Array) => {
          const hp = highPassAcross(field, w, core)
          const a: number[] = []
          const b: number[] = []
          for (let y = core.y0; y < core.y1; y += 1) {
            for (let x = core.x0; x < core.x1; x += 1) {
              a.push(laneSig[y * w + x]!)
              b.push(hp[y * w + x]!)
            }
          }
          return pearson(a, b)
        }
        alignment = {
          corr: {
            laneSigVsRatio: cp((() => {
              const ratio = new Float32Array(shippedOut.reliefField.length)
              for (let i = 0; i < ratio.length; i += 1) {
                const s = shippedOut.reliefField[i]!
                ratio[i] = s > 1e-4 ? coupledOut.reliefField[i]! / s : 1
              }
              return ratio
            })()),
            laneSigVsShippedRelief: cp(shippedOut.reliefField),
            laneSigVsCoupledRelief: cp(coupledOut.reliefField),
          },
          // The shape of the relationship, not just its sign: ten bins of the
          // lane signature (ascending) and the mean lane factor (coupled /
          // shipped relief) in each. A monotone fall is the law.
          ratioBySigBin: (() => {
            const ratio = new Float32Array(shippedOut.reliefField.length)
            for (let i = 0; i < ratio.length; i += 1) {
              const s = shippedOut.reliefField[i]!
              ratio[i] = s > 1e-4 ? coupledOut.reliefField[i]! / s : 1
            }
            const pairs: Array<{ s: number; r: number }> = []
            for (let y = core.y0; y < core.y1; y += 1) {
              for (let x = core.x0; x < core.x1; x += 1) {
                pairs.push({ s: laneSig[y * w + x]!, r: ratio[y * w + x]! })
              }
            }
            pairs.sort((a, b) => a.s - b.s)
            const bins: Array<{ lo: number; hi: number; meanRatio: number; n: number }> = []
            for (let b = 0; b < 10; b += 1) {
              const from = Math.floor((pairs.length * b) / 10)
              const to = Math.floor((pairs.length * (b + 1)) / 10)
              let sum = 0
              for (let i = from; i < to; i += 1) sum += pairs[i]!.r
              const n = Math.max(0, to - from)
              bins.push({
                lo: round(pairs[from]?.s ?? 0, 3),
                hi: round(pairs[Math.max(from, to - 1)]?.s ?? 0, 3),
                meanRatio: n > 0 ? round(sum / n, 4) : 0,
                n,
              })
            }
            return bins
          })(),
          shipped: laneAlignment(laneSig, shippedOut.reliefField, w, core),
          coupled: laneAlignment(laneSig, coupledOut.reliefField, w, core),
          // Direct law check: the coupled relief over the shipped relief is
          // the lane factor by construction (same coverage, same seed). A
          // NEGATIVE correlation with the film's lane signature is the law
          // doing exactly what it claims: thinner relief where the film's
          // drawn lane is lighter.
          lawRatio: (() => {
            const c = laneAlignment(laneSig, (() => {
              const ratio = new Float32Array(shippedOut.reliefField.length)
              for (let i = 0; i < ratio.length; i += 1) {
                const s = shippedOut.reliefField[i]!
                ratio[i] = s > 1e-4 ? coupledOut.reliefField[i]! / s : 0
              }
              return ratio
            })(), w, core)
            return c
          })(),
          laneSigMean: (() => {
            let s = 0
            let n = 0
            for (let y = core.y0; y < core.y1; y += 1) {
              for (let x = core.x0; x < core.x1; x += 1) { s += Math.abs(laneSig[y * w + x]!); n += 1 }
            }
            return n > 0 ? round(s / n, 4) : null
          })(),
          laneSigRawMean: (() => {
            let s = 0
            let n = 0
            for (let y = core.y0; y < core.y1; y += 1) {
              for (let x = core.x0; x < core.x1; x += 1) { s += laneSigRaw[y * w + x]!; n += 1 }
            }
            return n > 0 ? round(s / n, 4) : null
          })(),
          ratioAutocorr: (() => {
            const ratio = new Float32Array(shippedOut.reliefField.length)
            for (let i = 0; i < ratio.length; i += 1) {
              const s = shippedOut.reliefField[i]!
              ratio[i] = s > 1e-4 ? coupledOut.reliefField[i]! / s : 1
            }
            const auto = profileAutocorr(ratio, w, core)
            return { halfLag: auto.halfLag, troughLag: auto.troughLag }
          })(),
        }
      }
      extra.delta = {
        reliefAcrossHighPass: ratio(cand.relief?.acrossHighPass, base.relief?.acrossHighPass),
        reliefAcrossHighPassNorm: ratio(cand.relief?.acrossHighPassNorm, base.relief?.acrossHighPassNorm),
        reliefRangeNorm: ratio(cand.relief?.acrossRangeNorm, base.relief?.acrossRangeNorm),
        shadeAcrossHP: ratio(cand.display?.acrossHighPass, base.display?.acrossHighPass),
        shadeTexelEnergy: ratio(cand.display?.texelEnergy, base.display?.texelEnergy),
        shadeMeanAbs: ratio(cand.display?.meanAbs, base.display?.meanAbs),
        signFlipRate: ratio(cand.display?.signFlipRate, base.display?.signFlipRate),
        gradientCorr: cand.display?.gradientCorr ?? null,
        laneAlignment: alignment,
        candShade: cand.display ? { meanAbs: cand.display.meanAbs, p95Abs: cand.display.p95Abs, maxAbs: cand.display.maxAbs } : null,
        shippedShade: base.display ? { meanAbs: base.display.meanAbs, p95Abs: base.display.p95Abs, maxAbs: base.display.maxAbs } : null,
        controlShade: control?.display ? { meanAbs: control.display.meanAbs, p95Abs: control.display.p95Abs, maxAbs: control.display.maxAbs, texelEnergy: control.display.texelEnergy } : null,
      }
    }
    // Direct field evidence for the report: the two relief fields, the lane
    // factor they differ by, and where the display actually changed.
    if (outputs[0] && outputs[1] && outputs[0].core) {
      const shippedOut = outputs[0]
      const coupledOut = outputs[1]
      const crop = cropFor(shippedOut.report.bbox, SHEET, sizeDefault())
      const w = shippedOut.w
      const h = shippedOut.h
      const ratio = new Float32Array(shippedOut.reliefField.length)
      for (let i = 0; i < ratio.length; i += 1) {
        const s = shippedOut.reliefField[i]!
        // Shipped relief is 0 outside the dabs; the ratio is only meaningful
        // where the stroke laid thickness. 1 (no lane) elsewhere.
        ratio[i] = s > 1e-4 ? coupledOut.reliefField[i]! / s : 1
      }
      pngs['relief-fields'] = panelPng([
        { label: 'shipped relief x20', canvas: fieldCanvas(shippedOut.reliefField, w, h, 20), win: crop.win, zoom: crop.zoom },
        { label: 'coupled relief x20', canvas: fieldCanvas(coupledOut.reliefField, w, h, 20), win: crop.win, zoom: crop.zoom },
        { label: 'lane factor (coupled/shipped)', canvas: fieldCanvas(ratio, w, h, 1), win: crop.win, zoom: crop.zoom },
      ]).toDataURL('image/png')
      pngs['display-diff'] = panelPng([
        { label: '|coupled - shipped| x8', canvas: diffCanvas(coupledOut.transparent, shippedOut.transparent, 8), win: crop.win, zoom: crop.zoom },
      ]).toDataURL('image/png')
    }
  }

  return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs, extra }
}

// --- report -----------------------------------------------------------------

function writeResult(report: Record<string, unknown>): void {
  const pre = document.getElementById('result')
  if (!pre) throw new Error('probe page is missing pre#result')
  pre.textContent = JSON.stringify(report, null, 2)
  const status = document.getElementById('status')
  if (status) status.textContent = 'DONE'
  console.log('PROBE_RESULT ' + JSON.stringify(report))
}

function main(): void {
  separator()
  try {
    const result = runGate()
    writeResult(result as unknown as Record<string, unknown>)
  } catch (error) {
    const message = error instanceof Error ? error.stack ?? error.message : String(error)
    writeResult({ error: message })
  }
}

main()
