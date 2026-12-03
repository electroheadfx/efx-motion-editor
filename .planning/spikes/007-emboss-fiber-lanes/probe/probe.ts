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
 * The reference measurement's direct ridge count: in each column, local
 * maxima above `threshold`; median across columns. This is the metric the
 * artist's target was measured with (probe/measure-reference.mjs), so the
 * film's ribbon scale can be compared against the reference honestly.
 */
function ridgeStats(field: Float32Array, w: number, win: Win, threshold: number): { across: number; pitch: number | null } {
  const counts: number[] = []
  for (let x = win.x0; x < win.x1; x += 1) {
    let count = 0
    for (let y = win.y0 + 1; y < win.y1 - 1; y += 1) {
      const v = field[y * w + x]!
      if (v > field[(y - 1) * w + x]! && v >= field[(y + 1) * w + x]! && v > threshold) count += 1
    }
    counts.push(count)
  }
  if (counts.length === 0) return { across: 0, pitch: null }
  counts.sort((a, b) => a - b)
  const across = counts[Math.floor(counts.length / 2)] ?? 0
  return { across, pitch: across > 0 ? (win.y1 - win.y0) / across : null }
}

/**
 * The reference image's exact ridge window (probe/measure-reference.mjs):
 * local maxima above 120 over the WHOLE ink bbox height, x from 15 % to 85 %
 * of the bbox width, median across columns. Reference pink reads 31 ridges /
 * 4.3 px with this law; the core-only `ridgeStats` above undercounts because
 * it insets 20 % of the band. Report both so the comparison is named.
 */
function ridgeStatsFull(field: Float32Array, w: number, bbox: Win, threshold: number): { across: number; pitch: number | null } {
  const bw = bbox.x1 - bbox.x0
  const x0 = bbox.x0 + Math.round(bw * 0.15)
  const x1 = bbox.x1 - Math.round(bw * 0.15)
  const counts: number[] = []
  for (let x = x0; x < x1; x += 1) {
    let count = 0
    for (let y = bbox.y0 + 1; y < bbox.y1 - 1; y += 1) {
      const v = field[y * w + x]!
      if (v > field[(y - 1) * w + x]! && v >= field[(y + 1) * w + x]! && v > threshold) count += 1
    }
    counts.push(count)
  }
  if (counts.length === 0) return { across: 0, pitch: null }
  counts.sort((a, b) => a - b)
  const across = counts[Math.floor(counts.length / 2)] ?? 0
  return { across, pitch: across > 0 ? (bbox.y1 - bbox.y0) / across : null }
}

/**
 * Strand and valley widths across the band, per column: runs of ink
 * (luma < 240) and runs of paper (luma >= 240) clipped to the core window.
 * Only interior runs enter the medians (a run touching the window edge is
 * cut short and would bias the width down). `inkRunsMedian` is the visible
 * ribbon count of a column; `paperFraction` repeats the core paper share so
 * the strand numbers and the mission's "white gaps" number agree.
 */
function strandStats(field: Float32Array, w: number, win: Win): {
  inkWidthMedian: number | null
  gapWidthMedian: number | null
  inkRunsMedian: number | null
  paperFraction: number
} {
  const inkWidths: number[] = []
  const gapWidths: number[] = []
  const runsPerColumn: number[] = []
  let paper = 0
  let total = 0
  for (let x = win.x0; x < win.x1; x += 1) {
    let ink = field[win.y0 * w + x]! < 240
    let start = win.y0
    let runs = 0
    total += 1
    if (!ink) paper += 1
    for (let y = win.y0 + 1; y < win.y1; y += 1) {
      const v = field[y * w + x]! < 240
      total += 1
      if (!v) paper += 1
      if (v === ink) continue
      const len = y - start
      if (start > win.y0) (ink ? inkWidths : gapWidths).push(len)
      if (ink) runs += 1
      start = y
      ink = v
    }
    if (ink) runs += 1
    runsPerColumn.push(runs)
  }
  const median = (arr: number[]): number | null => {
    if (arr.length === 0) return null
    arr.sort((a, b) => a - b)
    return arr[Math.floor((arr.length - 1) / 2)]!
  }
  return {
    inkWidthMedian: median(inkWidths),
    gapWidthMedian: median(gapWidths),
    inkRunsMedian: median(runsPerColumn),
    paperFraction: total > 0 ? round(paper / total, 4) : 0,
  }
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
  /**
   * SPIKE 007 (real-fiber-paint probe): per-sub-stroke param overrides and
   * footprint. A composite "one brush per fiber" stroke is K ordinary,
   * independent strokes; each carries its own size, load, flow, dry and
   * seed. Absent keeps the run-wide params/size (every earlier scene is
   * byte-identical).
   */
  readonly params?: Record<string, number>
  readonly sizePx?: number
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

/**
 * The MATCHED-SCALE magenta stroke for the artist's reference
 * (`reference/brush-emboss.png`, 923×421): body ≈ 134 px tall, a centerline
 * wave of ~20 px amplitude and ~5.4 cycles over the authored span (the
 * reference's 136 px wavelength over its 681 px bbox), and tapered ends. The
 * amplitude is expressed in sheet-height fractions, so the 421-high sheet
 * reproduces the reference's 26 px p10–p90 swing.
 */
function trackScene(sheetH = 421, color = '#d6008f'): Entry[] {
  const points: Array<{ x: number; y: number; p: number; tx: number; ty: number; tw: number }> = []
  const cycles = 5.4
  const amp = 20 / sheetH
  for (let i = 0; i <= 64; i += 1) {
    const t = i / 64
    const x = 0.10 + 0.80 * t
    const y = 0.5 + amp * Math.sin(t * Math.PI * 2 * cycles + 0.5)
    const taper = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.03) / 0.94)))
    points.push({ x, y, p: 0.62 + 0.33 * taper, tx: 0, ty: 0, tw: 0 })
  }
  return [{ color, points, mutationId: 0x5a1c07 }]
}

// (kept as a function so the mutation id is a plain integer literal)
function readScene(name: string): Entry[] {
  if (name === 'refscene') return referenceScene()
  if (name === 'recreate') return recreateScene()
  if (name === 'curve') return curveScene()
  if (name === 'wave') return waveScene()
  return singleScene()
}

// --- real fiber paint: one independent brush per ribbon ---------------------
//
// The artist's reference has no emboss texture on a single stroke: each
// ribbon is its own full brush pass, with its own width, load, wobble,
// ends and seed, laid side by side. This scene paints K ordinary strokes
// that follow one broad wave, each offset along the path normal, so the
// composite's volume/shadow/sheen comes from real, independent deposits.

/** Mix a #rrggbb toward white (t>0) or black (t<0) by |t|. */
function shadeColor(hex: string, t: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  const target = t >= 0 ? 255 : 0
  const a = Math.min(1, Math.abs(t))
  const mix = (c: number) => Math.round(c + (target - c) * a)
  return '#' + [mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, '0')).join('')
}

interface FiberOptions {
  readonly k: number
  readonly sheet: number
  readonly spacingPx: number
  readonly sizePx: number
  /** Per-fiber size multiplier band: sizePx × (1 ± jitter). */
  readonly sizeJitter: number
  /** Mid-stroke pressure; the ends always taper toward 0.55×. */
  readonly pressure: number
  readonly pressureJitter: number
  /** Per-fiber lateral wobble, in sheet pixels, and its along-path wavelength. */
  readonly wobbleAmpPx: number
  readonly wobbleLenPx: number
  /** Max fraction of the length trimmed off each end, per fiber. */
  readonly trim: number
  /** Per-fiber paint bag: load / flow / dry, canonical 0..100. */
  readonly loadBase: number
  readonly loadJitter: number
  readonly flowBase: number
  readonly flowJitter: number
  readonly dryBase: number
  readonly dryJitter: number
  /** Base pigment and the per-fiber light/dark variation (± fraction). */
  readonly color: string
  readonly colorJitter: number
  readonly seed: number
  /**
   * 0 = every fiber sits on a pure normal offset (parallel ribbons);
   * > 0 lets the spacing itself breathe per fiber (fibers cross and part).
   */
  readonly spacingJitter?: number
  /** Centerline wave: amplitude as a fraction of the sheet, in sine cycles over
   *  the 0.94-sheet span, and its phase. Defaults are the stopped agent's
   *  composite (0.045 / 1.15 / 0.6), so that run stays reproducible. */
  readonly waveAmp?: number
  readonly waveCycles?: number
  readonly wavePhase?: number
  /**
   * Explicit per-fiber sizes, index 0 = the most negative normal offset
   * (bottom of the band). When present, `k` and the size jitter are ignored.
   */
  readonly sizes?: readonly number[]
  /**
   * When set, adjacent fibers are placed `meanWidthPx × (1 − overlap)` apart
   * (percolated overlap), using the measured footprint table. `spacingPx` is
   * ignored. 0 = edge-to-edge touching; 0.5 = half a width of overlap.
   */
  readonly overlap?: number
  /**
   * Per-pair overlap band: each adjacent pair's overlap varies in
   * [overlap − jitter, overlap + jitter] (clamped 0.10..0.80). This is what
   * makes the VISIBLE band widths vary even when the stroke widths are
   * similar, because a neighbor hides a different fraction of each ribbon.
   */
  readonly overlapJitter?: number
  /** Per-fiber lateral position jitter, as a fraction of the local width. */
  readonly lateralJitter?: number
  /**
   * Tip taper law (2026-12-02 artist: "every fiber needs start and end
   * falloff; currently they start and end bluntly"). When present, each
   * fiber's pressure ramps from `press × taperFloor` at its first point up to
   * `press` over `taperRamp` of its own (trimmed) length, and back down over
   * the same fraction at the end. Absent = the old sine bell (0.55..0.95), so
   * every earlier composite keeps its bytes.
   */
  readonly taperFloor?: number
  /** Ramp length as a fraction of the fiber's own length (default 0.12). */
  readonly taperRamp?: number
  /**
   * Per-fiber ramp-length jitter as a fraction of `taperRamp` (default 0).
   * Drawn AFTER every existing per-fiber RNG call, so old scenes stay
   * byte-identical.
   */
  readonly taperRampJitter?: number
  /**
   * A broad undercoat painted BEFORE the fibers: `count` full-length strokes
   * of `sizePx`, their normal offsets spread `spanPx` apart. It fills the
   * stroke band with solid pigment so no paper shows inside the body.
   */
  readonly base?: {
    readonly count: number
    readonly sizePx: number
    readonly spanPx: number
    readonly pressure?: number
    readonly load?: number
    readonly flow?: number
    readonly dry?: number
  }
}

/**
 * Measured footprint (px) of one isolated fiber stroke on the 512² sheet at
 * the composite's pressure, flat centerline (gate `fibercal`): the ink bbox
 * height IS the footprint there. Size is not linear — the engine floors at
 * 14 px, grows ~2×Size, then JUMPS at Size 32 (64 → 110 px), saturates
 * 32..80 (all 110 px, same digests), and only creeps to 118/126 at 100/120.
 */
const FIBER_FOOTPRINT: ReadonlyArray<readonly [number, number]> = [
  [0, 14], [1, 14], [2, 16], [4, 18], [6, 20], [8, 22], [10, 26], [12, 30],
  [14, 34], [16, 38], [20, 50], [24, 64], [32, 110], [48, 110], [64, 110],
  [80, 110], [100, 118], [120, 126],
]

function fiberWidthPx(sizePx: number): number {
  const s = Math.max(0, sizePx)
  for (let i = 1; i < FIBER_FOOTPRINT.length; i += 1) {
    const [s1, w1] = FIBER_FOOTPRINT[i]!
    if (s <= s1) {
      const [s0, w0] = FIBER_FOOTPRINT[i - 1]!
      const t = (s - s0) / Math.max(1e-6, s1 - s0)
      return w0 + (w1 - w0) * t
    }
  }
  const [sl, wl] = FIBER_FOOTPRINT[FIBER_FOOTPRINT.length - 1]!
  const [sp, wp] = FIBER_FOOTPRINT[FIBER_FOOTPRINT.length - 2]!
  return wl + ((s - sl) / Math.max(1e-6, sl - sp)) * (wl - wp)
}

function fiberBrushScene(o: FiberOptions): Entry[] {
  const n = 64
  const amp = o.waveAmp ?? 0.045
  const cycles = o.waveCycles ?? 1.15
  const phase = o.wavePhase ?? 0.6
  const base: Array<{ x: number; y: number; t: number }> = []
  for (let i = 0; i <= n; i += 1) {
    const t = i / n
    base.push({
      x: 0.03 + 0.94 * t,
      y: 0.5 + amp * Math.sin(t * Math.PI * 2 * cycles + phase),
      t,
    })
  }
  const entries: Entry[] = []
  const sizes: number[] = o.sizes ? [...o.sizes] : []
  const k = o.sizes ? sizes.length : o.k
  const half = (k - 1) / 2
  // Varied-width layout: center offsets in sheet px, computed from the
  // measured footprints so the overlap is a real fraction of each pair's widths.
  const centersPx: number[] = []
  if (o.overlap !== undefined) {
    const widths = o.sizes
      ? sizes.map((sz) => fiberWidthPx(sz))
      : Array.from({ length: k }, () => fiberWidthPx(o.sizePx))
    centersPx.push(0)
    let acc = 0
    for (let j = 1; j < k; j += 1) {
      // A dedicated stream, so existing overlap designs keep their bytes.
      const jr = seededRandom(o.seed + 0x777 + j * 104729)
      const ov = Math.min(0.8, Math.max(0.1, o.overlap + (o.overlapJitter ?? 0) * (jr() * 2 - 1)))
      acc += ((widths[j - 1]! + widths[j]!) / 2) * (1 - ov)
      centersPx.push(acc)
    }
    const mid = (centersPx[0]! + centersPx[k - 1]!) / 2
    for (let j = 0; j < k; j += 1) centersPx[j] = centersPx[j]! - mid
  }
  // The undercoat: full-length broad strokes, same wave, no wobble/trim.
  if (o.base) {
    const b = o.base
    const count = Math.max(1, Math.round(b.count))
    const press = b.pressure ?? 0.9
    for (let bj = 0; bj < count; bj += 1) {
      const offPx = count === 1 ? 0 : (bj / (count - 1) - 0.5) * b.spanPx
      const points: Array<{ x: number; y: number; p: number; tx: number; ty: number; tw: number }> = []
      for (let i = 0; i <= n; i += 1) {
        const p0 = base[Math.max(0, i - 1)]!
        const p1 = base[Math.min(n, i + 1)]!
        const dx = p1.x - p0.x
        const dy = p1.y - p0.y
        const len = Math.hypot(dx, dy) || 1
        const nx = -dy / len
        const ny = dx / len
        const taper = Math.sin(Math.PI * Math.min(1, Math.max(0, (base[i]!.t - 0.03) / 0.94)))
        points.push({
          x: base[i]!.x + (offPx / o.sheet) * nx,
          y: base[i]!.y + (offPx / o.sheet) * ny,
          p: press * (0.55 + 0.4 * taper),
          tx: 0, ty: 0, tw: 0,
        })
      }
      entries.push({
        color: o.color,
        points,
        mutationId: (o.seed - 0x100 - bj * 0x11) >>> 0,
        sizePx: b.sizePx,
        params: { load: b.load ?? 100, flow: b.flow ?? 100, dry: b.dry ?? 40 },
      })
    }
  }
  for (let j = 0; j < k; j += 1) {
    const rng = seededRandom(o.seed + j * 7919)
    let off = 0
    if (o.overlap !== undefined) {
      off = centersPx[j]! / o.sheet
      if (o.lateralJitter) {
        const wpx = o.sizes ? fiberWidthPx(sizes[j]!) : fiberWidthPx(o.sizePx)
        off += (wpx / o.sheet) * o.lateralJitter * (rng() * 2 - 1)
      }
    } else {
      const spacingPx = o.spacingPx * (1 + (o.spacingJitter ?? 0) * (rng() * 2 - 1))
      off = (j - half) * (spacingPx / o.sheet)
    }
    const sizePx = o.sizes ? sizes[j]! : o.sizePx * Math.max(0.4, 1 + o.sizeJitter * (rng() * 2 - 1))
    const press = Math.min(1, Math.max(0.25, o.pressure + o.pressureJitter * (rng() * 2 - 1)))
    const phase = rng() * Math.PI * 2
    const wobAmp = (o.wobbleAmpPx * (0.4 + 0.6 * rng())) / o.sheet
    const wobLen = o.wobbleLenPx * (0.7 + 0.6 * rng())
    const trimStart = Math.floor(o.trim * rng() * n * 0.8)
    const trimEnd = Math.floor(o.trim * rng() * n * 0.8)
    const load = Math.min(100, Math.max(5, o.loadBase + o.loadJitter * (rng() * 2 - 1)))
    const flow = Math.min(100, Math.max(5, o.flowBase + o.flowJitter * (rng() * 2 - 1)))
    const dry = Math.min(100, Math.max(0, o.dryBase + o.dryJitter * (rng() * 2 - 1)))
    const color = shadeColor(o.color, o.colorJitter * (rng() * 2 - 1))
    // Taper-off law only draws an extra RNG value when it is enabled, so every
    // earlier scene keeps its bytes.
    const ramp = o.taperFloor === undefined
      ? 0
      : Math.max(0.02, (o.taperRamp ?? 0.12) * (1 + (o.taperRampJitter ?? 0) * (rng() * 2 - 1)))
    const points: Array<{ x: number; y: number; p: number; tx: number; ty: number; tw: number }> = []
    const i0 = trimStart
    const i1 = n - trimEnd
    for (let i = i0; i <= i1; i += 1) {
      const p0 = base[Math.max(0, i - 1)]!
      const p1 = base[Math.min(n, i + 1)]!
      const dx = p1.x - p0.x
      const dy = p1.y - p0.y
      const len = Math.hypot(dx, dy) || 1
      // For a left-to-right path (dx > 0), this normal points +y (up).
      const nx = -dy / len
      const ny = dx / len
      const u = (base[i]!.t - base[i0]!.t) / Math.max(1e-6, base[i1]!.t - base[i0]!.t)
      const wob = wobAmp * Math.sin((2 * Math.PI * base[i]!.x * o.sheet) / wobLen + phase)
      let pScale: number
      if (o.taperFloor === undefined) {
        const taper = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.03) / 0.94)))
        pScale = 0.55 + 0.4 * taper
      } else {
        // Smoothstep in over the first `ramp`, out over the last `ramp`, of the
        // fiber's own trimmed length: the tip is a faint thin dab, not a blunt
        // end. Each fiber draws its own ramp length, so tips fade at different
        // x positions along the stroke.
        const sm = (x: number) => {
          const c = Math.min(1, Math.max(0, x))
          return c * c * (3 - 2 * c)
        }
        const edge = Math.min(sm(u / ramp), sm((1 - u) / ramp))
        pScale = o.taperFloor + (1 - o.taperFloor) * edge
      }
      points.push({
        x: base[i]!.x + off * nx,
        y: base[i]!.y + off * ny + wob,
        p: Math.min(1, Math.max(0.02, press * pScale)),
        tx: 0, ty: 0, tw: 0,
      })
    }
    entries.push({
      color,
      points,
      mutationId: (o.seed + j * 0x0101) >>> 0,
      sizePx,
      params: { load, flow, dry },
    })
  }
  return entries
}

// --- one run ----------------------------------------------------------------

interface RunOptions {
  readonly flavor: 'baseline' | 'candidate'
  readonly sheet: number
  /** Sheet height when the capture must match a non-square reference (default = square). */
  readonly sheetH?: number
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
  /** SPIKE 007 probe only: 0 = thresholded coverage, 1 = smooth brush, 2 = smooth × paint. */
  readonly reliefSource?: number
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
  /** SPIKE 007 probe only: the CLEAN RIBBON law (compiled only with URL `ribbon=1`). */
  readonly ribbonCount?: number
  readonly ribbonGroove?: number
  readonly ribbonJitter?: number
  readonly ribbonDriftPx?: number
  readonly ribbonDepth?: number
  /** SPIKE 007 probe only: the single-stroke BRISTLE TRACK law (URL `tracks=1`). */
  readonly tracks?: {
    count: number
    covWidth: number
    relWidth: number
    jitter: number
    widthVar: number
    wave: number
    waveLen: number
    landing: number
    dry: number
    dryLen: number
    coverGain: number
    reliefGain: number
    seed: number
  }
  /** Optional per-track pigment band (the reference's yellow filament). */
  readonly tint?: { hex: string; centre: number; width: number; strength: number }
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
    /** Reference-style ridge count/pitch (>120 luma local maxima, core median). */
    ridgesAcross: number
    ridgePitch: number | null
    /**
     * The reference image's OWN ridge window (measure-reference.mjs): local
     * maxima over the FULL ink bbox rows, x inset 15 %. This is the number the
     * artist compares ("reference card: 31 ridges / 4.3 px"), so the candidate
     * can be held to the same frame on the same pixels.
     */
    ridgesFull: number
    ridgePitchFull: number | null
    /** The artist's own frame: how wide are the ribbons, how wide are the
     *  valleys between them, and how many ribbons does one column see. */
    strands: {
      inkWidthMedian: number | null
      gapWidthMedian: number | null
      inkRunsMedian: number | null
      paperFraction: number
    }
  } | null
}

function separator(): void { /* no-op: the probe page never scrolls */ }

interface RunOutput {
  readonly report: RunReport
  readonly transparent: HTMLCanvasElement
  /** The shaded display on white paper — the artist-facing surface the
   *  reference PNG is measured on. */
  readonly white: HTMLCanvasElement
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
    height: opts.sheetH ?? opts.sheet,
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
        setProbeReliefSource?: (src: number) => void
        setProbeWave?: (mode: number, lenHalfWidths: number, amp: number, skew: number) => void
        setProbeSpec?: (lo: number, hi: number, gain: number, gloss?: number) => void
        setProbeRibbon?: (count: number, groove?: number, jitter?: number, driftPx?: number, depth?: number) => void
        setProbeTracks?: (
          count: number, covWidth: number, relWidth: number, jitter: number,
          widthVar: number, wave: number, waveLen: number, landing: number,
          dry: number, dryLen: number, coverGain: number, reliefGain: number, seed?: number,
        ) => void
        setProbeTrackTint?: (hex: string, centre?: number, width?: number, strength?: number) => void
        setProbeBristleCount?: (count: number) => void
        setProbeBristleRadius?: (radius: number) => void
      }
      if (typeof probe.setProbeBristleCount === 'function' && BRISTLE_COUNT_OVERRIDE > 0) {
        probe.setProbeBristleCount(BRISTLE_COUNT_OVERRIDE)
      }
      if (typeof probe.setProbeBristleRadius === 'function') {
        probe.setProbeBristleRadius(BRISTLE_RADIUS)
      }
      if (typeof probe.setProbeFiberRelief === 'function') probe.setProbeFiberRelief(opts.arms, opts.gain, opts.base)
      if (typeof probe.setProbeWarpScale === 'function') probe.setProbeWarpScale(opts.warpScale ?? WARP_SCALE)
      if (typeof probe.setProbeReliefSmooth === 'function') probe.setProbeReliefSmooth(opts.reliefSmooth ?? RELIEF_SMOOTH, opts.reliefBlurPx ?? RELIEF_BLUR)
      if (typeof probe.setProbeReliefSource === 'function') probe.setProbeReliefSource(opts.reliefSource ?? RELIEF_SOURCE)
      if (typeof probe.setProbeWave === 'function') probe.setProbeWave(opts.warpMode ?? WAVE_MODE, opts.waveLen ?? WAVE_LEN, opts.waveAmp ?? WAVE_AMP, opts.waveSkew ?? WAVE_SKEW)
      if (typeof probe.setProbeSpec === 'function') probe.setProbeSpec(opts.specLo ?? SPEC_LO, opts.specHi ?? SPEC_HI, opts.specGain ?? SPEC_GAIN, opts.specGloss ?? SPEC_GLOSS)
      if (typeof probe.setProbeRibbon === 'function') probe.setProbeRibbon(opts.ribbonCount ?? RIBBON_COUNT, opts.ribbonGroove ?? RIBBON_GROOVE, opts.ribbonJitter ?? RIBBON_JITTER, opts.ribbonDriftPx ?? RIBBON_DRIFT, opts.ribbonDepth ?? RIBBON_DEPTH)
      if (opts.tracks && typeof probe.setProbeTracks === 'function') {
        const t = opts.tracks
        probe.setProbeTracks(t.count, t.covWidth, t.relWidth, t.jitter, t.widthVar, t.wave, t.waveLen, t.landing, t.dry, t.dryLen, t.coverGain, t.reliefGain, t.seed)
      }
      if (opts.tint && typeof probe.setProbeTrackTint === 'function') {
        probe.setProbeTrackTint(opts.tint.hex, opts.tint.centre, opts.tint.width, opts.tint.strength)
      }
    }

    for (const entry of opts.scene) {
      const stroke = toStroke({
        tool: 'brush',
        color: entry.color,
        params: { ...opts.params, ...(entry.params ?? {}), size: entry.sizePx ?? opts.sizePx },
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
      const ridges = ridgeStats(unshaded, w, core, 120)
      const ridgesFull = ridgeStatsFull(unshaded, w, bbox, 120)
      const strands = strandStats(unshaded, w, core)
      filmMetrics = {
        acrossHighPass: round(acrossHighPass(unshaded, w, core), 4),
        alongHighPass: round(alongHighPass(unshaded, w, core), 4),
        texelEnergy: round(texelEnergy(unshaded, w, core), 4),
        signFlipRate: round(signFlipRate(unshaded, w, core, 1.5), 5),
        laneHalfLag: filmAuto.halfLag,
        laneTroughLag: filmAuto.troughLag,
        paperFraction: strands.paperFraction,
        ridgesAcross: ridges.across,
        ridgePitch: ridges.pitch === null ? null : round(ridges.pitch, 1),
        ridgesFull: ridgesFull.across,
        ridgePitchFull: ridgesFull.pitch === null ? null : round(ridgesFull.pitch, 1),
        strands,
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
      white,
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

/**
 * The reference's OWN frame, measured on a candidate's SHADED white-paper
 * canvas (the surface `reference/brush-emboss.png` is): luma percentiles over
 * the ink bbox, the full-bbox ridge count, strand/valley widths and paper
 * share in the core, and the centerline swing/wavelength from the pigment
 * mask (luma < 240 — the analogue of the reference's colour mask, which also
 * excludes the near-white specular streaks). Rows are flipped into the
 * readback's bottom-up convention so the bbox coordinates line up.
 */
function whiteStats(canvas: HTMLCanvasElement, bbox: Win): Record<string, unknown> | null {
  const w = canvas.width
  const h = canvas.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const px = ctx.getImageData(0, 0, w, h).data
  const field = new Float32Array(w * h)
  for (let y = 0; y < h; y += 1) {
    const src = (h - 1 - y) * w * 4
    for (let x = 0; x < w; x += 1) {
      const i = src + x * 4
      field[y * w + x] = (px[i]! + px[i + 1]! + px[i + 2]!) / 3
    }
  }
  const win = clampWin(bbox, w, h)
  const core = clampWin(coreWindow(win), w, h)
  const values: number[] = []
  for (let y = win.y0; y < win.y1; y += 1) {
    for (let x = win.x0; x < win.x1; x += 1) values.push(field[y * w + x]!)
  }
  values.sort((a, b) => a - b)
  const at = (q: number) => values[Math.min(values.length - 1, Math.max(0, Math.round(q * (values.length - 1))))] ?? 0
  const ridges = ridgeStats(field, w, core, 120)
  const ridgesFull = ridgeStatsFull(field, w, win, 120)
  const strands = strandStats(field, w, core)
  // Centerline from the pigment mask, per column (the reference's own law).
  const cy: number[] = []
  for (let x = win.x0; x < win.x1; x += 1) {
    let sum = 0
    let n = 0
    for (let y = win.y0; y < win.y1; y += 1) {
      if (field[y * w + x]! < 240) { sum += y + 0.5; n += 1 }
    }
    if (n > 0) cy.push(sum / n)
  }
  const sortedCy = [...cy].sort((a, b) => a - b)
  const atCy = (q: number) => sortedCy[Math.min(sortedCy.length - 1, Math.max(0, Math.round(q * (sortedCy.length - 1))))] ?? 0
  const meanCy = cy.reduce((s, v) => s + v, 0) / Math.max(cy.length, 1)
  let crossings = 0
  for (let i = 1; i < cy.length; i += 1) {
    if ((cy[i - 1]! - meanCy) * (cy[i]! - meanCy) < 0) crossings += 1
  }
  return {
    lumaP5: Math.round(at(0.05)),
    lumaP50: Math.round(at(0.5)),
    lumaP95: Math.round(at(0.95)),
    paperFraction: strands.paperFraction,
    ridgesAcross: ridges.across,
    ridgePitch: ridges.pitch === null ? null : round(ridges.pitch, 1),
    ridgesFull: ridgesFull.across,
    ridgePitchFull: ridgesFull.pitch === null ? null : round(ridgesFull.pitch, 1),
    strands,
    texelEnergy: round(texelEnergy(field, w, core), 4),
    acrossHighPass: round(acrossHighPass(field, w, core), 4),
    alongHighPass: round(alongHighPass(field, w, core), 4),
    centerlineSwingP10P90: round(atCy(0.9) - atCy(0.1), 1),
    centerlineMin: round(sortedCy[0] ?? 0, 1),
    centerlineMax: round(sortedCy[sortedCy.length - 1] ?? 0, 1),
    waveCrossings: crossings,
    wavelengthPx: crossings >= 2 ? round((win.x1 - win.x0) / (crossings / 2), 1) : null,
  }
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
const RELIEF_SOURCE = Number(QUERY.get('reliefSource') ?? '0')
const WAVE_MODE = Number(QUERY.get('warpMode') ?? '0')
const WAVE_LEN = Number(QUERY.get('waveLen') ?? '2')
const WAVE_AMP = Number(QUERY.get('waveAmp') ?? '0.5')
const WAVE_SKEW = Number(QUERY.get('waveSkew') ?? '0')
const SPEC_LO = Number(QUERY.get('specLo') ?? '0.05')
const SPEC_HI = Number(QUERY.get('specHi') ?? '0.35')
const SPEC_GAIN = Number(QUERY.get('specGain') ?? '1')
const SPEC_GLOSS = Number(QUERY.get('specGloss') ?? '16')
const RIBBON_COUNT = Number(QUERY.get('ribbonCount') ?? '0')
const RIBBON_GROOVE = Number(QUERY.get('ribbonGroove') ?? '0.3')
const RIBBON_JITTER = Number(QUERY.get('ribbonJitter') ?? '0.2')
const RIBBON_DRIFT = Number(QUERY.get('ribbonDrift') ?? '90')
const RIBBON_DEPTH = Number(QUERY.get('ribbonDepth') ?? '0.22')
// The single-stroke bristle-track gate (923×421, the artist's reference).
const SHEET_H = Number(QUERY.get('sheetH') ?? String(SHEET))
const TRACK_N = Number(QUERY.get('trackN') ?? '31')
const TRACK_COV_W = Number(QUERY.get('trackCovWidth') ?? '0.85')
const TRACK_REL_W = Number(QUERY.get('trackRelWidth') ?? '0.38')
const TRACK_JITTER = Number(QUERY.get('trackJitter') ?? '0.18')
const TRACK_WIDTH_VAR = Number(QUERY.get('trackWidthVar') ?? '0.35')
const TRACK_WAVE = Number(QUERY.get('trackWave') ?? '0.35')
const TRACK_WAVE_LEN = Number(QUERY.get('trackWaveLen') ?? '8')
const TRACK_LANDING = Number(QUERY.get('trackLanding') ?? '1')
const TRACK_DRY = Number(QUERY.get('trackDry') ?? '0.7')
const TRACK_DRY_LEN = Number(QUERY.get('trackDryLen') ?? '22')
const TRACK_COVER_GAIN = Number(QUERY.get('trackCoverGain') ?? '1.35')
const TRACK_RELIEF_GAIN = Number(QUERY.get('trackReliefGain') ?? '1')
const TRACK_SEED = Number(QUERY.get('trackSeed') ?? '0')
const TRACK_TINT_HEX = QUERY.get('trackTint') ?? ''
const TRACK_TINT_CENTRE = Number(QUERY.get('trackTintCentre') ?? '0')
const TRACK_TINT_WIDTH = Number(QUERY.get('trackTintWidth') ?? '1')
const TRACK_TINT_STRENGTH = Number(QUERY.get('trackTintStrength') ?? '1')
/** SPIKE 007 probe only: bristle-count override (0 = shipped); below the 40 floor. */
const BRISTLE_COUNT_OVERRIDE = Number(QUERY.get('bristleCount') ?? '0')
/** SPIKE 007 probe only: bristle radius multiplier (1 = shipped). */
const BRISTLE_RADIUS = Number(QUERY.get('bristleRadius') ?? '1')
// Real fiber paint: one independent brush per ribbon.
const FIB_K = Number(QUERY.get('fibK') ?? '10')
const FIB_SPACING = Number(QUERY.get('fibSpacing') ?? '12')
const FIB_SIZE = Number(QUERY.get('fibSize') ?? '11')
const FIB_SIZE_JITTER = Number(QUERY.get('fibSizeJitter') ?? '0.28')
const FIB_PRESSURE = Number(QUERY.get('fibPressure') ?? '0.9')
const FIB_PRESSURE_JITTER = Number(QUERY.get('fibPressureJitter') ?? '0.12')
const FIB_WOBBLE_AMP = Number(QUERY.get('fibWobbleAmp') ?? '2.2')
const FIB_WOBBLE_LEN = Number(QUERY.get('fibWobbleLen') ?? '150')
const FIB_TRIM = Number(QUERY.get('fibTrim') ?? '0.10')
const FIB_LOAD = Number(QUERY.get('fibLoad') ?? '100')
const FIB_LOAD_JITTER = Number(QUERY.get('fibLoadJitter') ?? '12')
const FIB_FLOW = Number(QUERY.get('fibFlow') ?? '100')
const FIB_FLOW_JITTER = Number(QUERY.get('fibFlowJitter') ?? '8')
const FIB_DRY = Number(QUERY.get('fibDry') ?? '50')
const FIB_DRY_JITTER = Number(QUERY.get('fibDryJitter') ?? '22')
const FIB_COLOR_JITTER = Number(QUERY.get('fibColorJitter') ?? '0.05')
const FIB_SPACING_JITTER = Number(QUERY.get('fibSpacingJitter') ?? '0.18')
// Pass-2 knobs (gates fibercohesion / fibertry).
const FIB_SIZES = (QUERY.get('fibSizes') ?? '')
  .split(',')
  .map((v) => Number(v))
  .filter((v) => Number.isFinite(v) && v > 0)
const FIB_OVERLAP_RAW = QUERY.get('fibOverlap')
const FIB_OVERLAP = FIB_OVERLAP_RAW === null || FIB_OVERLAP_RAW === '' ? undefined : Number(FIB_OVERLAP_RAW)
const FIB_LATERAL_JITTER = Number(QUERY.get('fibLateralJitter') ?? '0')
const FIB_OVERLAP_JITTER = Number(QUERY.get('fibOverlapJitter') ?? '0')
const FIB_WAVE_AMP = Number(QUERY.get('fibWaveAmp') ?? '0.015')
const FIB_WAVE_CYCLES = Number(QUERY.get('fibWaveCycles') ?? '1.8')
const FIB_BASE_COUNT = Number(QUERY.get('fibBaseCount') ?? '0')
const FIB_BASE_SIZE = Number(QUERY.get('fibBaseSize') ?? '24')
const FIB_BASE_SPAN = Number(QUERY.get('fibBaseSpan') ?? '40')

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
    interface LookVariant {
      label: string
      mode: number
      warp: number
      len: number
      amp: number
      cell: number
      emboss: number
      spec: readonly [number, number, number]
      gloss: number
      light?: string
      /** 0 = shipped relief, 1 = smooth brush, 2 = smooth × paint mask. */
      source?: number
      /** Probe fiber-lane relief coupling arms (0 = off). */
      arms?: number
      /** Probe relief coupling gain/base (base 1 = automatic). */
      gain?: number
      base?: number
      /** CLEAN RIBBON law (compiled only with URL ribbon=1). */
      ribbonCount?: number
      ribbonGroove?: number
      ribbonJitter?: number
      ribbonDrift?: number
      ribbonDepth?: number
      /** Probe relief 9-tap blur (mix, px). */
      smooth?: number
      blur?: number
    }
    // The CLEAN RIBBON matrix — run only when this page compiled `ribbon=1`.
    // The control page (no ribbon flag) keeps the previous matrix below.
    // The final law: one broad ribbon field carried from the gather's film to
    // the relief deposit, thin crisp grooves, E12, gated sheen. The alternates
    // below are the honest runners-up kept for the contact sheet.
    const ribbonVariants: LookVariant[] = [
      { label: 'final law · ribbon 18 · groove .22 · depth .22 · E12', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 12, spec: [0.02, 0.12, 2], gloss: 16, source: 2, arms: 3, ribbonCount: 18, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.22 },
      { label: 'final law · raking', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 12, spec: [0.02, 0.12, 2], gloss: 16, light: 'raking', source: 2, arms: 3, ribbonCount: 18, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.22 },
      { label: 'final law · calmer sheen · spec x1 gloss 20', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 12, spec: [0.02, 0.12, 1], gloss: 20, source: 2, arms: 3, ribbonCount: 18, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.22 },
      { label: 'final law · wider ribbons · count 14', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 12, spec: [0.02, 0.12, 2], gloss: 16, source: 2, arms: 3, ribbonCount: 14, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.22 },
      { label: 'film control · no relief coupling', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 12, spec: [0.02, 0.12, 2], gloss: 16, source: 2, arms: 0, ribbonCount: 18, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.22 },
      { label: 'decoupled relief · depth .12 · relief x2', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 12, spec: [0.02, 0.12, 2], gloss: 16, source: 2, arms: 3, gain: 2, base: 0.8, ribbonCount: 18, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.12 },
      { label: 'final law · inside UI band · E5', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 2], gloss: 16, source: 2, arms: 3, ribbonCount: 18, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.22 },
      { label: 'final law · E8', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 8, spec: [0.02, 0.12, 2], gloss: 16, source: 2, arms: 3, ribbonCount: 18, ribbonGroove: 0.22, ribbonJitter: 0.2, ribbonDrift: 90, ribbonDepth: 0.22 },
    ]
    const legacyVariants: LookVariant[] = [
      { label: 'perlin · E5 · sheen shipped', mode: 0, warp: 85, len: 2, amp: 0.5, cell: 30, emboss: 5, spec: [0.05, 0.35, 1], gloss: 16 },
      { label: 'no warp · E5 · line only · spec', mode: 0, warp: 0, len: 2, amp: 0.5, cell: 0, emboss: 5, spec: [0.02, 0.12, 2], gloss: 16 },
      { label: 'sine 3.5 amp .25 · E5 · line only · spec', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 2], gloss: 16 },
      { label: 'sine 2.0 amp .5 · E5 · cells · spec', mode: 1, warp: 85, len: 2, amp: 0.5, cell: 30, emboss: 5, spec: [0.02, 0.12, 2], gloss: 16 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 2], gloss: 16 },
      { label: 'sine 3.5 amp .25 · E5 · line only · spec x4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 4], gloss: 16 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec x4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 4], gloss: 16 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec x4 gloss 6', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 4], gloss: 6 },
      { label: 'sine 3.5 amp .25 · E20 · line only · spec x6 gloss 4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 6], gloss: 4 },
      { label: 'sine 3.5 amp .25 · E20 · line only · raking', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 4], gloss: 4, light: 'raking' },
      { label: 'smooth brush · sine 3.5 amp .25 · E5 · line only', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 2], gloss: 16, source: 1 },
      { label: 'smooth masked · sine 3.5 amp .25 · E5 · line only · spec', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 2], gloss: 16, source: 2 },
      { label: 'smooth masked + lane coupling · sine 3.5 amp .25 · E5 · line only · spec', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 5, spec: [0.02, 0.12, 2], gloss: 16, source: 2, arms: 3 },
      { label: 'smooth masked · sine 3.5 amp .25 · E20 · spec x6 gloss 4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 6], gloss: 4, source: 2 },
      { label: 'smooth masked + lane coupling · sine 3.5 amp .25 · E20 · spec x6 gloss 4', mode: 1, warp: 85, len: 3.5, amp: 0.25, cell: 0, emboss: 20, spec: [0.02, 0.12, 6], gloss: 4, source: 2, arms: 3 },
    ]
    const variants: LookVariant[] = QUERY.get('ribbon') === '1' ? ribbonVariants : legacyVariants
    // The compile-time knobs (hairMix, reliefTap) are page-wide; keep their
    // experiments in SEPARATE files so a sheet never mixes two builds.
    const buildSuffix = (() => {
      const parts: string[] = []
      const h = QUERY.get('hairMix'); if (h !== null) parts.push(`hair ${h}`)
      const t = QUERY.get('reliefTap'); if (t !== null) parts.push(`tap ${t}`)
      if (QUERY.get('ribbonCrisp') === '1') parts.push('crisp')
      return parts.length > 0 ? ` · ${parts.join(' · ')}` : ''
    })()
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
        scene: readScene('wave'), light: lightFor(v.light ?? LIGHT_NAME), arms: v.arms ?? 0, gain: v.gain ?? 1, base: v.base ?? 1,
        warpMode: v.mode, waveLen: v.len, waveAmp: v.amp, waveSkew: 0,
        specLo: v.spec[0], specHi: v.spec[1], specGain: v.spec[2], specGloss: v.gloss,
        reliefSource: v.source ?? 0,
        reliefSmooth: v.smooth ?? 0, reliefBlurPx: v.blur ?? 4,
        ribbonCount: v.ribbonCount, ribbonGroove: v.ribbonGroove, ribbonJitter: v.ribbonJitter,
        ribbonDriftPx: v.ribbonDrift, ribbonDepth: v.ribbonDepth,
        label: v.label + buildSuffix,
      })
      runs.push(out.report)
      const tag = (v.label + buildSuffix).replace(/[^a-z0-9]+/gi, '-').replace(/-+$/g, '').toLowerCase()
      pngs[tag] = panelPng([
        { label: `${v.label}${buildSuffix} — body x2`, canvas: out.transparent, win: body, zoom: 2 },
        { label: `${v.label}${buildSuffix} — close x3`, canvas: out.transparent, win: close, zoom: 3 },
      ]).toDataURL('image/png')
    }
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs }
  }

  if (GATE === 'tracks') {
    // SPIKE 007 (2026-12-02): the artist's SINGLE-STROKE BRISTLE-TRACK model,
    // judged on the reference's own surface (white paper, lit display) and at
    // the reference's own scale: 923×421, one magenta stroke, body ≈134 px,
    // ~31 tracks (≈4.3 px pitch), a ~136 px centerline wavelength.
    //
    // The law is compile-time (URL `tracks=1`); this gate is a compact sweep
    // over its uniforms. Every run writes its SHADED white-paper sheet at 1:1
    // (the exact surface `measure-reference.mjs` reads) plus a 1:1 ink-bbox
    // crop, so the candidate can be measured with the reference's own tool.
    const TW = SHEET
    const TH = SHEET_H
    const variantLight = LIGHT_NAME
    extra.sheetWidth = TW
    extra.sheetHeight = TH
    interface TrackVariant {
      label: string
      count?: number
      covWidth?: number
      relWidth?: number
      jitter?: number
      widthVar?: number
      wave?: number
      waveLen?: number
      landing?: number
      dry?: number
      dryLen?: number
      coverGain?: number
      reliefGain?: number
      seed?: number
      emboss?: number
      spec?: readonly [number, number, number]
      gloss?: number
      light?: string
      fibersOn?: boolean
    }
    const base: Required<Pick<TrackVariant, 'count' | 'covWidth' | 'relWidth' | 'jitter' | 'widthVar' | 'wave' | 'waveLen' | 'landing' | 'dry' | 'dryLen' | 'coverGain' | 'reliefGain' | 'seed'>> = {
      count: TRACK_N, covWidth: TRACK_COV_W, relWidth: TRACK_REL_W,
      jitter: TRACK_JITTER, widthVar: TRACK_WIDTH_VAR,
      wave: TRACK_WAVE, waveLen: TRACK_WAVE_LEN,
      landing: TRACK_LANDING, dry: TRACK_DRY, dryLen: TRACK_DRY_LEN,
      coverGain: TRACK_COVER_GAIN, reliefGain: TRACK_RELIEF_GAIN,
      seed: TRACK_SEED,
    }
    const sweep: TrackVariant[] = [
      { label: 'base · 31 tracks · default light' },
      { label: 'base · raking light', light: 'raking' },
      { label: 'cov 0.62', covWidth: 0.62 },
      { label: 'cov 0.80', covWidth: 0.80 },
      { label: 'rel 0.46 · narrow crest', relWidth: 0.46 },
      { label: 'rel 0.58 · broad crest', relWidth: 0.58 },
      { label: 'dry .85 · 60 px', dry: 0.85, dryLen: 60 },
      { label: 'emboss 8', emboss: 8 },
      { label: 'calm sheen · spec 1.2 gloss 20', spec: [0.03, 0.2, 1.2], gloss: 20 },
    ]
    // The reference frame, measured by measure-reference.mjs.
    extra.reference = {
      source: 'reference/brush-emboss.png',
      ridgesAcross: 31, ridgePitch: 4.3, inkWidthMedian: 6, gapWidthMedian: 1,
      paperFraction: 0.073, lumaP5: 93, lumaP50: 144, lumaP95: 253,
      centerlineSwingP10P90: 26.3, wavelengthPx: 136.2,
    }
    extra.whiteMetrics = []
    for (const v of sweep) {
      const t = {
        ...base,
        ...(v.count !== undefined ? { count: v.count } : {}),
        ...(v.covWidth !== undefined ? { covWidth: v.covWidth } : {}),
        ...(v.relWidth !== undefined ? { relWidth: v.relWidth } : {}),
        ...(v.jitter !== undefined ? { jitter: v.jitter } : {}),
        ...(v.widthVar !== undefined ? { widthVar: v.widthVar } : {}),
        ...(v.wave !== undefined ? { wave: v.wave } : {}),
        ...(v.waveLen !== undefined ? { waveLen: v.waveLen } : {}),
        ...(v.landing !== undefined ? { landing: v.landing } : {}),
        ...(v.dry !== undefined ? { dry: v.dry } : {}),
        ...(v.dryLen !== undefined ? { dryLen: v.dryLen } : {}),
        ...(v.coverGain !== undefined ? { coverGain: v.coverGain } : {}),
        ...(v.reliefGain !== undefined ? { reliefGain: v.reliefGain } : {}),
        ...(v.seed !== undefined ? { seed: v.seed } : {}),
      }
      const out = runOne({
        flavor: 'candidate', sheet: TW, sheetH: TH, brush: BRUSH, sizePx: sizeDefault(),
        params: params({
          load: 100, flow: 100, refill: 100,
          emboss: v.emboss ?? EMBOSS,
          fiberLine: v.fibersOn ? LINE : 0,
          fiberCell: v.fibersOn ? CELL : 0,
          fiberValue: 0,
        }),
        scene: trackScene(TH),
        light: lightFor(v.light ?? variantLight),
        arms: 0, gain: 1, base: 1,
        specLo: (v.spec ?? [0.02, 0.12, 2])[0],
        specHi: (v.spec ?? [0.02, 0.12, 2])[1],
        specGain: (v.spec ?? [0.02, 0.12, 2])[2],
        specGloss: v.gloss ?? 16,
        reliefSource: 0,
        tracks: t,
        tint: TRACK_TINT_HEX
          ? { hex: TRACK_TINT_HEX, centre: TRACK_TINT_CENTRE, width: TRACK_TINT_WIDTH, strength: TRACK_TINT_STRENGTH }
          : undefined,
        label: v.label,
      })
      runs.push(out.report)
      const tag = v.label.replace(/[^a-z0-9]+/gi, '-').replace(/-+$/g, '').toLowerCase()
      pngs[tag] = out.white.toDataURL('image/png')
      if (out.report.bbox) {
        pngs[`crop-${tag}`] = cropCanvas(out.white, out.report.bbox, 1).toDataURL('image/png')
      }
      // The reference's frame on the candidate's own white surface: luma
      // percentiles, ridge count/pitch, strand widths and paper fraction,
      // all from the shaded display the artist actually sees.
      const wm = out.report.bbox ? whiteStats(out.white, out.report.bbox) : null
      ;(extra.whiteMetrics as unknown[]).push({
        label: v.label,
        bbox: out.report.bbox,
        // The scene's centerline spans 40 px peak-to-peak; the rest of the
        // bbox height is the stroke's own body.
        bodyEstimatePx: out.report.bbox
          ? Math.max(0, out.report.bbox.y1 - out.report.bbox.y0 - 40)
          : null,
        strokeWidthPx: out.report.strokeWidthPx,
        display: out.report.display,
        relief: out.report.relief
          ? { mean: out.report.relief.mean, acrossRangeNorm: out.report.relief.acrossRangeNorm, laneHalfLag: out.report.relief.laneHalfLag }
          : null,
        white: wm,
      })
    }
    return {
      gate: GATE, renderer: renderer('candidate'), sheet: TW, brush: BRUSH, light: variantLight,
      runs, pngs, extra,
    }
  }

  if (GATE === 'fibercal') {
    // Calibrate the per-fiber footprint: one isolated stroke per canonical
    // size on this sheet, FLAT centerline (waveAmp 0) so the ink bbox height
    // is the footprint itself, not footprint + wave swing. Size is not linear:
    // the engine floors at ~13 px and then grows ~2.2×Size.
    // Sub-integer canonical sizes (added for the tapered-fiber pass): the
    // reference's threads are ~6 px, and the accepted size-2 floor is 16 px
    // on this sheet — if 0.25..0.75 drop below it, a true fine-fiber body is
    // reachable without an undercoat.
    const sizes = [0.25, 0.5, 0.75, 1, 1.5, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 48, 64, 80, 100, 120]
    const widths: Array<{ size: number; width: number; bristles: number }> = []
    for (const sz of sizes) {
      const scene = fiberBrushScene({
        k: 1, sheet: SHEET, spacingPx: 0, sizePx: sz,
        sizeJitter: 0, pressure: FIB_PRESSURE, pressureJitter: 0,
        wobbleAmpPx: 0, wobbleLenPx: 150, trim: 0,
        loadBase: 100, loadJitter: 0, flowBase: 100, flowJitter: 0,
        dryBase: 50, dryJitter: 0,
        color: '#d6008f', colorJitter: 0, seed: 0x5a1c10, spacingJitter: 0,
        waveAmp: 0, waveCycles: 0, wavePhase: 0,
      })
      const out = runOne({
        flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: sz,
        params: params({ load: 100, flow: 100, refill: 100, fiberWarp: 0, fiberLine: 0, fiberCell: 0 }),
        scene, light, arms: 0, gain: 1, base: 1, label: `fiber size ${sz} · flat`,
      })
      runs.push(out.report)
      widths.push({ size: sz, width: out.report.strokeWidthPx, bristles: out.report.bristleCount })
    }
    extra.widths = widths
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs, extra }
  }

  if (GATE === 'fiberbrush') {
    // The artist's reframe (2026-12-02): the look is not an emboss texture on
    // one stroke — it is REAL FIBER PAINT. K independent narrow brush passes
    // follow one broad wave, each with its own footprint, load/flow/dry, ends,
    // wobble and seed. Every ribbon is therefore its own coverage, pigment and
    // relief deposit; the shipped emboss lights the composite. No fiber-lane
    // relief coupling, no ribbon shader.
    const sheetPx = SHEET
    const sizeDefaultPx = sizeDefault()
    const composite = (uniform: boolean): Entry[] => fiberBrushScene({
      k: Math.round(FIB_K),
      sheet: sheetPx,
      spacingPx: FIB_SPACING,
      sizePx: FIB_SIZE,
      sizeJitter: uniform ? 0 : FIB_SIZE_JITTER,
      pressure: FIB_PRESSURE,
      pressureJitter: uniform ? 0 : FIB_PRESSURE_JITTER,
      wobbleAmpPx: uniform ? 0 : FIB_WOBBLE_AMP,
      wobbleLenPx: FIB_WOBBLE_LEN,
      trim: uniform ? 0 : FIB_TRIM,
      loadBase: FIB_LOAD,
      loadJitter: uniform ? 0 : FIB_LOAD_JITTER,
      flowBase: FIB_FLOW,
      flowJitter: uniform ? 0 : FIB_FLOW_JITTER,
      dryBase: FIB_DRY,
      dryJitter: uniform ? 0 : FIB_DRY_JITTER,
      color: '#d6008f',
      colorJitter: uniform ? 0 : FIB_COLOR_JITTER,
      seed: 0x5a1c20,
      spacingJitter: uniform ? 0 : FIB_SPACING_JITTER,
    })
    interface FiberVariant {
      label: string
      kind: 'control' | 'composite'
      uniform?: boolean
      light?: string
      spec: readonly [number, number, number, number]
    }
    const fiberVariants: FiberVariant[] = [
      { label: 'control · one stroke · sine 3.5 line 70 E12 · probe sheen', kind: 'control', spec: [0.02, 0.12, 2, 16] },
      { label: `composite · K${Math.round(FIB_K)} sp${FIB_SPACING} size${FIB_SIZE} · variation · shipped sheen`, kind: 'composite', spec: [0.05, 0.35, 1, 16] },
      { label: `composite · K${Math.round(FIB_K)} sp${FIB_SPACING} size${FIB_SIZE} · variation · probe sheen`, kind: 'composite', spec: [0.02, 0.12, 2, 16] },
      { label: `composite · K${Math.round(FIB_K)} sp${FIB_SPACING} size${FIB_SIZE} · variation · raking`, kind: 'composite', light: 'raking', spec: [0.02, 0.12, 2, 16] },
      { label: `composite · K${Math.round(FIB_K)} sp${FIB_SPACING} size${FIB_SIZE} · uniform fibers`, kind: 'composite', uniform: true, spec: [0.02, 0.12, 2, 16] },
    ]
    const s = sheetPx
    const bodyWin = {
      x0: Math.round(s * 0.02), y0: Math.round(s * 0.28),
      x1: Math.round(s * 0.98), y1: Math.round(s * 0.72),
    }
    const closeWin = {
      x0: Math.round(s * 0.30), y0: Math.round(s * 0.36),
      x1: Math.round(s * 0.62), y1: Math.round(s * 0.64),
    }
    const timings: Array<{ label: string; ms: number }> = []
    for (const v of fiberVariants) {
      const started = performance.now()
      const common = {
        flavor: 'candidate' as const, sheet: sheetPx, brush: BRUSH,
        params: v.kind === 'control'
          ? params({ emboss: EMBOSS, load: 100, flow: 100, refill: 100, fiberWarp: WARP, fiberLine: LINE, fiberCell: CELL, fiberValue: VALUE })
          : params({ emboss: EMBOSS, load: 100, flow: 100, refill: 100, fiberWarp: WARP, fiberLine: 0, fiberCell: 0, fiberValue: 0 }),
        scene: v.kind === 'control' ? waveScene() : composite(v.uniform === true),
        light: lightFor(v.light ?? LIGHT_NAME),
        arms: 0, gain: 1, base: 1,
        warpMode: v.kind === 'control' ? 1 : 0,
        waveLen: 3.5, waveAmp: 0.25, waveSkew: 0,
        specLo: v.spec[0], specHi: v.spec[1], specGain: v.spec[2], specGloss: v.spec[3],
        reliefSource: v.kind === 'control' ? 2 : 0,
        sizePx: v.kind === 'control' ? sizeDefaultPx : FIB_SIZE,
        label: v.label,
      }
      const out = runOne(common)
      timings.push({ label: v.label, ms: Math.round(performance.now() - started) })
      runs.push(out.report)
      const tag = v.label.replace(/[^a-z0-9]+/gi, '-').replace(/-+$/g, '').toLowerCase()
      pngs[tag] = panelPng([
        { label: `${v.label} — body x2`, canvas: out.transparent, win: bodyWin, zoom: 2 },
        { label: `${v.label} — close x3`, canvas: out.transparent, win: closeWin, zoom: 3 },
      ]).toDataURL('image/png')
    }
    extra.fib = {
      k: FIB_K, spacingPx: FIB_SPACING, sizePx: FIB_SIZE,
      sizeJitter: FIB_SIZE_JITTER, pressure: FIB_PRESSURE, pressureJitter: FIB_PRESSURE_JITTER,
      wobbleAmpPx: FIB_WOBBLE_AMP, wobbleLenPx: FIB_WOBBLE_LEN, trim: FIB_TRIM,
      load: FIB_LOAD, loadJitter: FIB_LOAD_JITTER, flow: FIB_FLOW, flowJitter: FIB_FLOW_JITTER,
      dry: FIB_DRY, dryJitter: FIB_DRY_JITTER, colorJitter: FIB_COLOR_JITTER,
      spacingJitter: FIB_SPACING_JITTER, emboss: EMBOSS,
    }
    extra.timings = timings
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs, extra }
  }

  if (GATE === 'fibercohesion' || GATE === 'fibertry') {
    // Pass 2 of real fiber paint (artist rejection 2026-12-02: "spaghettis";
    // "all the same width and no cohesion"). Three levers, swept separately
    // and then together:
    //   1. percolated overlap — centers (1 − overlap) × adjacent mean widths;
    //   2. varied widths — explicit sizes, broad at both edges of the band and
    //      thin in the middle, so the body reads round rather than stripy;
    //   3. a broad undercoat painted FIRST, so the body has no paper holes.
    // The centerline wave is matched to the reference at 1:1 scale: reference
    // blue spans ~14.6 px p10–p90, pink's wavelength is ~272 px. 0.015×512
    // gives a 14.6 px p10–p90 swing; 1.8 cycles over the 481 px span gives a
    // 267 px wavelength.
    const sheetPx = SHEET
    const VARIED = [12, 8, 6, 4, 3, 2, 1, 1, 1, 2, 3, 4, 6, 8, 10, 12] as const
    const VARIED_EXT = [16, 10, 6, 4, 3, 2, 1, 1, 1, 2, 3, 4, 6, 8, 12, 16] as const
    const BASE = { count: 2, sizePx: 24, spanPx: 40, pressure: 0.9, load: 100, flow: 100, dry: 40 } as const
    const design = (over: Partial<FiberOptions>): Entry[] => fiberBrushScene({
      k: FIB_K, sheet: sheetPx, spacingPx: 11, sizePx: 11,
      sizeJitter: FIB_SIZE_JITTER,
      pressure: FIB_PRESSURE, pressureJitter: FIB_PRESSURE_JITTER,
      wobbleAmpPx: FIB_WOBBLE_AMP, wobbleLenPx: FIB_WOBBLE_LEN,
      trim: FIB_TRIM,
      loadBase: FIB_LOAD, loadJitter: FIB_LOAD_JITTER,
      flowBase: FIB_FLOW, flowJitter: FIB_FLOW_JITTER,
      dryBase: FIB_DRY, dryJitter: FIB_DRY_JITTER,
      color: '#d6008f', colorJitter: FIB_COLOR_JITTER, seed: 0x5a1c20,
      waveAmp: FIB_WAVE_AMP, waveCycles: FIB_WAVE_CYCLES, wavePhase: 0.6,
      ...over,
    })
    const undercoat = (base: FiberOptions['base']): Entry[] => design({ k: 0, base, wobbleAmpPx: 0 })
    const percolatedUniform = (overlap: number): Entry[] => design({
      k: 22, sizePx: 2, sizeJitter: 0.12, spacingJitter: 0, overlap,
    })
    const varied = (overlap: number, lateralJitter = 0, overlapJitter = 0, sizes: readonly number[] = VARIED): Entry[] => design({
      sizes, sizeJitter: 0, spacingJitter: 0, overlap, lateralJitter, overlapJitter,
    })
    const withBase = (scene: Entry[], base: FiberOptions['base'] = BASE): Entry[] => [...undercoat(base), ...scene]
    const s = sheetPx
    const bodyWin = {
      x0: Math.round(s * 0.02), y0: Math.round(s * 0.28),
      x1: Math.round(s * 0.98), y1: Math.round(s * 0.72),
    }
    const closeWin = {
      x0: Math.round(s * 0.30), y0: Math.round(s * 0.34),
      x1: Math.round(s * 0.62), y1: Math.round(s * 0.66),
    }
    const timings: Array<{ label: string; ms: number }> = []
    const render = (label: string, scene: Entry[], lightName: string, tag: string): void => {
      const started = performance.now()
      const out = runOne({
        flavor: 'candidate', sheet: sheetPx, brush: BRUSH, sizePx: FIB_SIZE,
        params: params({ emboss: EMBOSS, load: 100, flow: 100, refill: 100, fiberWarp: 0, fiberLine: 0, fiberCell: 0, fiberValue: 0 }),
        scene, light: lightFor(lightName), arms: 0, gain: 1, base: 1, label,
      })
      timings.push({ label, ms: Math.round(performance.now() - started) })
      runs.push(out.report)
      pngs[`${tag}-body`] = cropCanvas(out.transparent, bodyWin, 1).toDataURL('image/png')
      pngs[`${tag}-close`] = cropCanvas(out.transparent, closeWin, 2).toDataURL('image/png')
    }
    if (GATE === 'fibertry') {
      const base = FIB_BASE_COUNT > 0
        ? { count: FIB_BASE_COUNT, sizePx: FIB_BASE_SIZE, spanPx: FIB_BASE_SPAN, pressure: 0.9, load: 100, flow: 100, dry: 40 }
        : undefined
      const label = [
        'fibertry',
        FIB_SIZES.length > 0 ? `sizes ${FIB_SIZES.join('/')}` : `K${Math.round(FIB_K)} · size ${FIB_SIZE}`,
        FIB_OVERLAP !== undefined ? `overlap ${FIB_OVERLAP}` : 'spacing layout',
        `wave ${FIB_WAVE_AMP}/${FIB_WAVE_CYCLES}`,
        base ? `base ${base.count}×${base.sizePx}/${base.spanPx}` : 'no base',
      ].join(' · ')
      const fibers = design({
        ...(FIB_SIZES.length > 0 ? { sizes: FIB_SIZES, sizeJitter: 0, spacingJitter: 0 } : {}),
        ...(FIB_OVERLAP !== undefined ? { overlap: FIB_OVERLAP } : {}),
        overlapJitter: FIB_OVERLAP_JITTER,
        lateralJitter: FIB_LATERAL_JITTER,
      })
      // Do NOT pass `undefined` into withBase: its default parameter would
      // silently re-enable the undercoat (found 2026-12-02: a "no base" run
      // rendered the base because of this exact trap).
      const scene = base ? withBase(fibers, base) : fibers
      if (base) render(`${label} · base only`, undercoat(base), LIGHT_NAME, 'try-base')
      render(label, scene, LIGHT_NAME, 'try')
      extra.design = {
        sizes: FIB_SIZES, overlap: FIB_OVERLAP, lateralJitter: FIB_LATERAL_JITTER,
        waveAmp: FIB_WAVE_AMP, waveCycles: FIB_WAVE_CYCLES,
        baseCount: FIB_BASE_COUNT, baseSize: FIB_BASE_SIZE, baseSpan: FIB_BASE_SPAN,
        baseEntries: base ? 1 : 0, sceneEntries: scene.length,
        sceneSizes: scene.map((e) => [e.sizePx ?? 0, e.points.length, e.mutationId]),
        emboss: EMBOSS,
      }
      extra.timings = timings
      return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs, extra }
    }
    const variants: Array<{ label: string; scene: Entry[]; light?: string }> = [
      {
        // The artist-rejected composite, reproduced with its exact measured
        // parameters (results/fiberbrush.json `extra.fib`, size 2). Its 11 px
        // footprint at 11 px spacing leaves paper valleys: the "spaghettis".
        label: '0 rejected · K10 sp11 size2 · old jitters',
        scene: design({
          k: 10, spacingPx: 11, sizePx: 2, sizeJitter: 0.28, spacingJitter: 0.18,
          pressure: 0.9, pressureJitter: 0.12, wobbleAmpPx: 2.2, wobbleLenPx: 150, trim: 0.1,
          loadBase: 100, loadJitter: 12, flowBase: 100, flowJitter: 8,
          dryBase: 50, dryJitter: 22, colorJitter: 0.05,
          waveAmp: 0.045, waveCycles: 1.15, wavePhase: 0,
        }),
      },
      { label: '1 overlap only · K22 uniform size2 · overlap .55', scene: percolatedUniform(0.55) },
      { label: '2 varied only · 16 sizes · overlap .50', scene: varied(0.5) },
      { label: '3 base only · 2×24 span40', scene: withBase([]) },
      { label: '4 base + uniform · overlap .55', scene: withBase(percolatedUniform(0.55)) },
      { label: '5 base + varied · overlap .50', scene: withBase(varied(0.5)) },
      { label: '6 base + varied dense · overlap .62', scene: withBase(varied(0.62)) },
      { label: '7 base + varied sparse · overlap .38', scene: withBase(varied(0.38)) },
      { label: '8 base + varied · lateral jitter .15', scene: withBase(varied(0.5, 0.15)) },
      { label: '9 base 3×24 span64 + varied · overlap .50', scene: withBase(varied(0.5), { count: 3, sizePx: 24, spanPx: 64, pressure: 0.9, load: 100, flow: 100, dry: 40 }) },
      { label: '10 raking · base + varied · overlap .50', scene: withBase(varied(0.5)), light: 'raking' },
      { label: '11 raking · base + varied dense · overlap .62', scene: withBase(varied(0.62)), light: 'raking' },
      { label: '12 base + varied · overlap .55 · pair jitter .18', scene: withBase(varied(0.55, 0, 0.18)) },
      { label: '13 raking · base + varied · overlap .55 · pair jitter .18', scene: withBase(varied(0.55, 0, 0.18)), light: 'raking' },
      { label: '14 base 4×32 span24 + varied · overlap .55 · jitter .28', scene: withBase(varied(0.55, 0, 0.28), { count: 4, sizePx: 32, spanPx: 24, pressure: 0.9, load: 100, flow: 100, dry: 40 }) },
      { label: '15 base 2×20 span40 + varied · overlap .55 · jitter .18', scene: withBase(varied(0.55, 0, 0.18), { count: 2, sizePx: 20, spanPx: 40, pressure: 0.9, load: 100, flow: 100, dry: 40 }) },
      { label: '16 base + varied broad 16…16 · overlap .55 · jitter .18', scene: withBase(varied(0.55, 0, 0.18, VARIED_EXT)) },
    ]
    variants.forEach((v, i) => {
      render(v.label, v.scene, v.light ?? LIGHT_NAME, `v${String(i).padStart(2, '0')}`)
    })
    extra.design = {
      varied: VARIED, overlap: 0.5, base: BASE,
      waveAmp: FIB_WAVE_AMP, waveCycles: FIB_WAVE_CYCLES, emboss: EMBOSS,
      waveMapping: '1 sheet px = 1 reference px; 0.015×512 = 7.68 px amplitude (14.6 px p10–p90); 1.8 cycles / 481 px = 267 px wavelength',
    }
    extra.timings = timings
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs, extra }
  }

  if (GATE === 'fiberv04') {
    // Artist 2026-12-02: `fibercohesion-v04-body.png` was the closest attempt.
    // Keep that composite's fibres and apply the three requested changes:
    //   1. space the fibres further apart;
    //   2. remove the coloured undercoat behind them;
    //   3. taper every fibre in and out at its own start and end.
    const sheetPx = SHEET
    const design = (over: Partial<FiberOptions>): Entry[] => fiberBrushScene({
      k: 22, sheet: sheetPx, spacingPx: 11, sizePx: 2, sizeJitter: 0.12,
      pressure: 0.9, pressureJitter: 0.12,
      wobbleAmpPx: 2.2, wobbleLenPx: 150, trim: 0.10,
      loadBase: 100, loadJitter: 12, flowBase: 100, flowJitter: 8,
      dryBase: 50, dryJitter: 22, color: '#d6008f', colorJitter: 0.05,
      seed: 0x5a1c20, spacingJitter: 0, overlap: 0.55,
      waveAmp: 0.015, waveCycles: 1.8, wavePhase: 0.6,
      ...over,
    })
    const taper = { taperFloor: 0.10, taperRamp: 0.16, taperRampJitter: 0.3 }
    // The exact v04 control: same fibres, coloured undercoat still present.
    const v04Control = fiberBrushScene({
      k: 22, sheet: sheetPx, spacingPx: 11, sizePx: 2, sizeJitter: 0.12,
      pressure: 0.9, pressureJitter: 0.12,
      wobbleAmpPx: 2.2, wobbleLenPx: 150, trim: 0.10,
      loadBase: 100, loadJitter: 12, flowBase: 100, flowJitter: 8,
      dryBase: 50, dryJitter: 22, color: '#d6008f', colorJitter: 0.05,
      seed: 0x5a1c20, spacingJitter: 0, overlap: 0.55,
      waveAmp: 0.015, waveCycles: 1.8, wavePhase: 0.6,
      base: { count: 2, sizePx: 24, spanPx: 40, pressure: 0.9, load: 100, flow: 100, dry: 40 },
    })
    const variants: Array<{ label: string; scene: Entry[]; light?: string }> = [
      { label: '0 control · v04 exact · base + overlap .55', scene: v04Control },
      { label: '1 no base · overlap .55 · taper', scene: design({ ...taper }) },
      { label: '2 no base · overlap .45 · taper', scene: design({ ...taper, overlap: 0.45 }) },
      { label: '3 no base · overlap .35 · taper', scene: design({ ...taper, overlap: 0.35 }) },
      { label: '4 no base · overlap .25 · taper', scene: design({ ...taper, overlap: 0.25 }) },
      { label: '5 no base · K18 · overlap .45 · taper', scene: design({ ...taper, k: 18, overlap: 0.45 }) },
      { label: '6 raking · no base · overlap .45 · taper', scene: design({ ...taper, overlap: 0.45 }), light: 'raking' },
    ]
    const s = sheetPx
    const bodyWin = {
      x0: Math.round(s * 0.02), y0: Math.round(s * 0.22),
      x1: Math.round(s * 0.98), y1: Math.round(s * 0.78),
    }
    const closeWin = {
      x0: Math.round(s * 0.30), y0: Math.round(s * 0.32),
      x1: Math.round(s * 0.62), y1: Math.round(s * 0.68),
    }
    const timings: Array<{ label: string; ms: number }> = []
    variants.forEach((v, i) => {
      const started = performance.now()
      const out = runOne({
        flavor: 'candidate', sheet: sheetPx, brush: BRUSH, sizePx: 2,
        params: params({ emboss: EMBOSS, load: 100, flow: 100, refill: 100, fiberWarp: 0, fiberLine: 0, fiberCell: 0, fiberValue: 0 }),
        scene: v.scene, light: lightFor(v.light ?? LIGHT_NAME), arms: 0, gain: 1, base: 1, label: v.label,
      })
      timings.push({ label: v.label, ms: Math.round(performance.now() - started) })
      runs.push(out.report)
      const tag = `f${String(i).padStart(2, '0')}`
      // The artist judges the EMBOSS on the white display (the lit surface),
      // not the bare film: the triangular thickness only exists in the relief.
      pngs[`${tag}-body`] = cropCanvas(out.white, bodyWin, 1).toDataURL('image/png')
      pngs[`${tag}-close`] = cropCanvas(out.white, closeWin, 2).toDataURL('image/png')
      const b = out.report.bbox
      if (b) {
        const win = {
          x0: Math.max(0, b.x0 - 2), y0: Math.max(0, b.y0 - 2),
          x1: Math.min(s, b.x1 + 2), y1: Math.min(s, b.y1 + 2),
        }
        pngs[`${tag}-bbox`] = cropCanvas(out.white, win, 1).toDataURL('image/png')
      }
    })
    extra.design = {
      note: 'v04 fibres (K22 uniform size2) + more spacing + no undercoat + tip taper',
      taper,
      undercoat: 'only in the control',
      emboss: EMBOSS,
      timings,
    }
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs, extra }
  }

  if (GATE === 'fibertaper') {
    // Pass 3 (artist 2026-12-02): the composite must move from 19 ridges /
    // 5.8 px pitch to the reference's 31 / 4.3 px, with every fiber tapering
    // in and out (staggered) and NO undercoat — cohesion only from the fibers
    // themselves overlapping. 1 sheet px = 1 reference px; the reference pink
    // band is 134 px tall, so ~29 fibers at 4.3 px center pitch is the
    // matched-scale target.
    const sheetPx = SHEET
    const tdesign = (over: Partial<FiberOptions>): Entry[] => fiberBrushScene({
      k: 29, sheet: sheetPx, spacingPx: 0, sizePx: 2, sizeJitter: 0,
      pressure: 0.9, pressureJitter: 0.18,
      wobbleAmpPx: 2.0, wobbleLenPx: 160, trim: 0.18,
      loadBase: 100, loadJitter: 10, flowBase: 100, flowJitter: 8,
      dryBase: 40, dryJitter: 10,
      color: '#d6008f', colorJitter: 0.06, seed: 0x5a1c20,
      overlap: 0.73125,
      waveAmp: 0.015, waveCycles: 1.8, wavePhase: 0.6,
      taperFloor: 0.08, taperRamp: 0.12, taperRampJitter: 0.4,
      ...over,
    })
    // The rejected best of pass 2, reproduced exactly (K22, overlap .55, old
    // sine bell) so the contact sheet can show what changed.
    const pass2 = fiberBrushScene({
      k: 22, sheet: sheetPx, spacingPx: 11, sizePx: 2,
      sizeJitter: 0.12, pressure: 0.9, pressureJitter: 0.12,
      wobbleAmpPx: 2.2, wobbleLenPx: 150, trim: 0.10,
      loadBase: 100, loadJitter: 12, flowBase: 100, flowJitter: 8,
      dryBase: 50, dryJitter: 22, color: '#d6008f', colorJitter: 0.05,
      seed: 0x5a1c20, spacingJitter: 0, overlap: 0.55,
      waveAmp: 0.015, waveCycles: 1.8, wavePhase: 0.6,
    })
    // 29 fibers, mean width ~15.8 px, at overlap .727 -> ~4.3 px pitch.
    const MIX29 = Array.from({ length: 29 }, (_, j) => [2, 2, 1, 3, 2, 1, 2, 3, 2, 1][j % 10]!)
    interface TaperVariant {
      label: string
      scene: Entry[]
      light?: string
    }
    const variants: TaperVariant[] = [
      { label: '0 control · pass-2 best K22 sp7.2 · old bell', scene: pass2 },
      { label: '1 K29 pitch4.3 · size2 · taper .08 trim .18', scene: tdesign({}) },
      { label: '2 K29 pitch4.3 · mixed 1/2/3 · taper .08', scene: tdesign({ sizes: MIX29, overlap: 0.727 }) },
      { label: '3 K31 pitch4.0 · size2 · taper .08', scene: tdesign({ k: 31, overlap: 0.75 }) },
      { label: '4 K27 pitch4.6 · size2 · taper .08', scene: tdesign({ k: 27, overlap: 0.7125 }) },
      { label: '5 K29 pitch4.3 · stagger trim .26 · ramp jitter .6', scene: tdesign({ trim: 0.26, taperRampJitter: 0.6 }) },
      { label: '6 K29 pitch4.3 · short ramp .05', scene: tdesign({ taperRamp: 0.05 }) },
      { label: '7 K29 pitch4.3 · NO taper (old bell control)', scene: tdesign({ taperFloor: undefined }) },
      { label: '8 K29 pitch4.3 · pair overlap jitter .05', scene: tdesign({ overlapJitter: 0.05 }) },
      { label: '9 raking · K29 pitch4.3 · size2 · taper .08', scene: tdesign({}), light: 'raking' },
    ]
    const s = sheetPx
    const bodyWin = {
      x0: Math.round(s * 0.02), y0: Math.round(s * 0.28),
      x1: Math.round(s * 0.98), y1: Math.round(s * 0.72),
    }
    const closeWin = {
      x0: Math.round(s * 0.30), y0: Math.round(s * 0.34),
      x1: Math.round(s * 0.62), y1: Math.round(s * 0.66),
    }
    const timings: Array<{ label: string; ms: number }> = []
    variants.forEach((v, i) => {
      const started = performance.now()
      const out = runOne({
        flavor: 'candidate', sheet: sheetPx, brush: BRUSH, sizePx: 2,
        params: params({ emboss: EMBOSS, load: 100, flow: 100, refill: 100, fiberWarp: 0, fiberLine: 0, fiberCell: 0, fiberValue: 0 }),
        scene: v.scene, light: lightFor(v.light ?? LIGHT_NAME), arms: 0, gain: 1, base: 1, label: v.label,
      })
      timings.push({ label: v.label, ms: Math.round(performance.now() - started) })
      runs.push(out.report)
      const tag = `t${String(i).padStart(2, '0')}`
      pngs[`${tag}-body`] = cropCanvas(out.transparent, bodyWin, 1).toDataURL('image/png')
      pngs[`${tag}-close`] = cropCanvas(out.transparent, closeWin, 2).toDataURL('image/png')
      const b = out.report.bbox
      if (b) {
        // The reference's own frame: the ink bbox at 1:1, 2 px of margin.
        const win = {
          x0: Math.max(0, b.x0 - 2), y0: Math.max(0, b.y0 - 2),
          x1: Math.min(s, b.x1 + 2), y1: Math.min(s, b.y1 + 2),
        }
        pngs[`${tag}-bbox`] = cropCanvas(out.transparent, win, 1).toDataURL('image/png')
      }
    })
    extra.design = {
      target: 'reference pink: 31 ridges / 4.3 px pitch / 134 px band / paper 0.073 at 1:1',
      taper: { floor: 0.08, ramp: 0.12, rampJitter: 0.4, trim: 0.18, stagger: 'per-fiber trim + ramp length' },
      pitchMap: 'uniform size 2 = 16 px footprint; spacing = 16 × (1 − overlap); overlap .73125 = 4.3 px',
      mix29: MIX29,
      emboss: EMBOSS,
      undercoat: 'none in every candidate',
    }
    extra.timings = timings
    return { gate: GATE, renderer: renderer('candidate'), sheet: SHEET, brush: BRUSH, light: LIGHT_NAME, runs, pngs, extra }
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
