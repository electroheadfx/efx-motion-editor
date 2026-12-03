// ============================================================
//  SPIKE 008 — Tip-advected fibre field (acrylic Studio brush).
//
//  SCRATCH HARNESS ONLY. Runs the REAL vendored WebGL2 engine:
//    baseline  -> ../../../../packages/efx-watercolor/src (read-only, the
//                 current main tree at the spike's base commit)
//    candidate -> ../workbench/src (the tipMask law replaced by a
//                 compile-time URL-selected variant; tipmode=dab compiles
//                 the shipped expressions verbatim)
//
//  The one law under test (candidate, tipmode=stroke):
//    the tip's ALONG texture axis is the pixel's STROKE arc length,
//    compressed by uProbeTipL half-widths; the ACROSS axis stays in the dab
//    frame. Overlapping dabs then read the same tip column instead of
//    re-printing the stipple at the dab period.
//
//  Gates:
//    neutral   baseline vs candidate(tipmode=dab): byte-identical digests
//    q1        bead baseline vs arc-length advection (L sweep) + the
//              shipped-sign control
//    sweep     L x tip-scale grid
//    life      per-thread life/taper envelope (Q3)
//    emboss    shaped thread height vs coverage height (Q4)
//    size      64/256/1024 px, both lights
//    ids       identity + per-stroke variation + replay determinism (Q5)
//
//  Deterministic: paper seed 0xc0ffee, fixed paper strength, scripted
//  strokes with fixed mutation ids, Math.random seeded around adapter
//  construction.
//
//  Output: one JSON report in <pre id="result">; run.mjs writes results/,
//  decoding every `pngs[name]` data URL beside the report.
// ============================================================

import { WatercolorEngine as BaseEngine } from '../../../../packages/efx-watercolor/src/playground/Engine'
import { createAquarelleEngineAdapter as createBaseAdapter } from '../../../../packages/efx-watercolor/src/adapter/engineAdapter'
import { PAPERS as BASE_PAPERS } from '../../../../packages/efx-watercolor/src/playground/papers'
import { sizeToEngineScale as baseSizeToScale } from '../../../../packages/efx-watercolor/src/playground/params'
import { toStudioStroke as baseToStudioStroke } from '../../../../packages/efx-watercolor/src/payload/toStudioStroke'
import { fromHalf as baseFromHalf } from '../../../../packages/efx-watercolor/src/playground/half'
import { registerMask as baseRegisterMask } from '../../../../packages/efx-watercolor/src/brushes/maskRegistry'
import { TIP_MASK_EDGE as BASE_TIP_EDGE } from '../../../../packages/efx-watercolor/src/brushes/deriveMask'

import { WatercolorEngine as CandEngine } from '../workbench/src/playground/Engine'
import { createAquarelleEngineAdapter as createCandAdapter } from '../workbench/src/adapter/engineAdapter'
import { PAPERS as CAND_PAPERS } from '../workbench/src/playground/papers'
import { sizeToEngineScale as candSizeToScale } from '../workbench/src/playground/params'
import { toStudioStroke as candToStudioStroke } from '../workbench/src/payload/toStudioStroke'
import { fromHalf as candFromHalf } from '../workbench/src/playground/half'
import { registerMask as candRegisterMask } from '../workbench/src/brushes/maskRegistry'
import { TIP_MASK_EDGE as CAND_TIP_EDGE } from '../workbench/src/brushes/deriveMask'

import { ARTIST_TIP_B64, ARTIST_TIP_EDGE } from './tipmask.generated'
import { REAL_TIP_B64, REAL_TIP_EDGE } from './realmask.generated'

const PAPER_SEED = 0xc0ffee
const PAPER_STRENGTH = 1
// The AUTHORITATIVE tip: reference/tip-random-dots.mask (450 seeded dots,
// 9.6 % lit). The screenshot-derived artist tip stays as a labelled control.
const REAL_TIP_ID = 'spike/random-dots'

// --- URL parameters ---------------------------------------------------------

const Q = new URLSearchParams(location.search)
const num = (k: string, d: number): number => {
  const v = Number(Q.get(k))
  return Number.isFinite(v) && Q.get(k) !== null ? v : d
}
const str = (k: string, d: string): string => Q.get(k) ?? d
const strList = (k: string, d: string): string => {
  const v = Q.get(k)
  return v === null || v.trim() === '' ? d : v
}
const numList = (v: string): number[] => v.split(',').map(Number).filter(Number.isFinite)

const GATE = str('gate', 'neutral')
const SHEET = num('sheet', 512)
const SHEET_H = num('sheetH', SHEET)
const BRUSH = str('brush', 'bristle-acrylic')
const SIZE_PX = num('sizePx', 80)
const LIGHT_NAME = str('light', 'default')
const COLOR = str('color', '#e06a52')
const EMBOSS = num('emboss', 0)
const TIP_SCALE = num('tipScale', 1)
const TIP_L = num('tipL', 150)
const TIP_SIGN = str('tipalong', 'arc')
// The thread regime needs repeat: the tip's full v height maps onto 2·L·hw px,
// far longer than the stroke, so clamp would sample only the tip's top rows.
const TIP_WRAP = str('tipwrap', 'repeat')
const WARP = num('warp', 0)
const LIFE = num('life', 0)
const RELIEF_SHAPE = num('reliefShape', 0)
const FLAT = num('flat', 0)
const ZOOM = num('zoom', 2)
const CROP_FULL = num('cropFull', 0) > 0
const TIP_MULT = num('tipMult', 1)
const LIFE_MIN = num('lifeMin', 8)
const LIFE_SPAN = num('lifeSpan', 24)
const LIFE_CELLS = num('lifeCells', 10)
const FILT_STEP = num('filtStep', 0)
const WARP_CELLS = num('warpCells', 2)
const WARP_ALONG = num('warpAlong', 1)

const LIGHTS: Record<string, { azimuth: number; elevation: number; intensity: number }> = {
  default: { azimuth: 130, elevation: 38, intensity: 1 },
  raking: { azimuth: 130, elevation: 15, intensity: 1 },
}

// The stroke bag: dry 0 (no depletion), pickup 0 (no smear/displacement),
// fibers 0 — the tip law is the ONLY variable.
const BASE_PARAMS: Record<string, number> = {
  water: 50, load: 50, flow: 50, bleed: 50, dry: 0, edge: 50, granulation: 50,
  lift: 22, viscosity: 0, body: 0, emboss: 0, feather: 0, pickup: 0, refill: 60,
  wetSeconds: 7, edgeFade: 0, edgeFalloff: 50, edgeBlur: 0, edgeBlurFalloff: 50,
  featherNoise: 0, featherFalloff: 50, fiberWarp: 0, fiberLine: 0, fiberCell: 0,
  fiberValue: 0,
}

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

// --- the artist's tip mask --------------------------------------------------

function b64bytes(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i)
  return out
}

const TIP_BYTES = b64bytes(ARTIST_TIP_B64)
if (TIP_BYTES.length !== ARTIST_TIP_EDGE * ARTIST_TIP_EDGE) throw new Error('tip mask length')
const REAL_TIP_BYTES = b64bytes(REAL_TIP_B64)
if (REAL_TIP_BYTES.length !== REAL_TIP_EDGE * REAL_TIP_EDGE) throw new Error('real tip mask length')
if (ARTIST_TIP_EDGE !== BASE_TIP_EDGE || ARTIST_TIP_EDGE !== CAND_TIP_EDGE) throw new Error('tip edge mismatch')

/**
 * A synthetic control tip: a square lattice of round dots. The artist's
 * stipple is dense and irregular; the lattice is the cleanest possible
 * periodic stipple, so the bead mechanism (and its removal) is unambiguous.
 */
function latticeMask(edge: number, cells: number, radiusFrac: number): Uint8Array {
  const out = new Uint8Array(edge * edge)
  const cellPx = edge / cells
  for (let y = 0; y < edge; y += 1) {
    for (let x = 0; x < edge; x += 1) {
      const cx = (Math.floor(x / cellPx) + 0.5) * cellPx
      const cy = (Math.floor(y / cellPx) + 0.5) * cellPx
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / (radiusFrac * cellPx)
      // Soft dot edge (a 1.5-px ramp) so the mask is not a hard step.
      const v = Math.max(0, Math.min(1, (1.0 - d) / 0.12 + 0.5))
      out[y * edge + x] = Math.round(v * 255)
    }
  }
  return out
}

/**
 * An irregular stipple control: randomly placed round blobs. Like the artist's
 * tip but with a tunable feature size, and — unlike a lattice — it never
 * tiles with the dab spacing, which is what makes the bead cadence visible.
 */
function blobsMask(edge: number, count: number, radiusPx: number, seed: number): Uint8Array {
  const out = new Float32Array(edge * edge)
  let state = seed | 0 || 1
  const rnd = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  for (let n = 0; n < count; n += 1) {
    const cx = rnd() * edge
    const cy = rnd() * edge
    const r = radiusPx * (0.6 + 0.8 * rnd())
    const x0 = Math.max(0, Math.floor(cx - r - 2))
    const x1 = Math.min(edge, Math.ceil(cx + r + 2))
    const y0 = Math.max(0, Math.floor(cy - r - 2))
    const y1 = Math.min(edge, Math.ceil(cy + r + 2))
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
        const v = Math.max(0, Math.min(1, (1.0 - d / r) / 0.12 + 0.5))
        const i = y * edge + x
        if (v > out[i]!) out[i] = v
      }
    }
  }
  const bytes = new Uint8Array(edge * edge)
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.round(out[i]! * 255)
  return bytes
}

/** Cylinder-tip control: vertical stripes (constant along v). */
function linesMask(edge: number, cells: number): Uint8Array {
  const out = new Uint8Array(edge * edge)
  for (let x = 0; x < edge; x += 1) {
    const v = Math.round(255 * (0.5 + 0.5 * Math.cos((2 * Math.PI * x * cells) / edge)))
    for (let y = 0; y < edge; y += 1) out[y * edge + x] = v
  }
  return out
}

const TIP_KIND = str('tip', 'random-dots')
const SYNTHETIC_TIPS: Record<string, Uint8Array> = {
  'spike/lattice': latticeMask(ARTIST_TIP_EDGE, num('latticeCells', 10), num('latticeRadius', 0.36)),
  'spike/lines': linesMask(ARTIST_TIP_EDGE, num('lineCells', 24)),
  'spike/blobs': blobsMask(
    ARTIST_TIP_EDGE,
    num('blobCount', 420),
    num('blobRadius', 16),
    num('blobSeed', 0x51ce),
  ),
}
const ACTIVE_TIPS: Record<string, Uint8Array> = {
  [REAL_TIP_ID]: REAL_TIP_BYTES,
  'spike/artist-tip': TIP_BYTES,
  ...SYNTHETIC_TIPS,
}
for (const [id, bytes] of Object.entries(ACTIVE_TIPS)) {
  baseRegisterMask(id, bytes)
  candRegisterMask(id, bytes)
}
const TEXTURE_ID = TIP_KIND === 'random-dots'
  ? REAL_TIP_ID
  : TIP_KIND === 'artist' ? 'spike/artist-tip' : `spike/${TIP_KIND}`
if (!ACTIVE_TIPS[TEXTURE_ID]) throw new Error(`unknown tip "${TIP_KIND}"`)

// --- engine capture ---------------------------------------------------------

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

// --- fields and geometry ----------------------------------------------------

interface Win { x0: number; y0: number; x1: number; y1: number }

function lumaFromRgba(bytes: Uint8Array, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h)
  for (let i = 0, p = 0; i < out.length; i += 1, p += 4) {
    out[i] = (bytes[p]! + bytes[p + 1]! + bytes[p + 2]!) / 3
  }
  return out
}

function lumaFromCanvas(c: HTMLCanvasElement): Float32Array {
  const ctx = c.getContext('2d')!
  return lumaFromRgba(new Uint8Array(ctx.getImageData(0, 0, c.width, c.height).data), c.width, c.height)
}

function shadeResidual(shaded: Uint8Array, unshaded: Uint8Array, w: number, h: number): Float32Array {
  const a = lumaFromRgba(shaded, w, h)
  const b = lumaFromRgba(unshaded, w, h)
  for (let i = 0; i < a.length; i += 1) a[i] = a[i]! - b[i]!
  return a
}

function alphaFromCanvas(c: HTMLCanvasElement): Uint8Array {
  const ctx = c.getContext('2d')!
  const px = ctx.getImageData(0, 0, c.width, c.height).data
  const out = new Uint8Array(c.width * c.height)
  for (let i = 0; i < out.length; i += 1) out[i] = px[i * 4 + 3]!
  return out
}

/** The paint's own footprint: the engine's coverage channel, never paper texture. */
function coverBBox(cov: Uint8Array, w: number, h: number, threshold = 12): Win | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (cov[y * w + x]! > threshold) {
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

/** Luma-based fallback bbox (the non-bristle stamp writes no coverage). */
function lumaBBox(field: Float32Array, w: number, h: number, thr: number): Win | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (field[y * w + x]! < thr) {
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

/** The paper's own luma level, read where no paint landed. */
function paperLevel(field: Float32Array, cov: Uint8Array, w: number, h: number): number {
  const vals: number[] = []
  for (let i = 0; i < field.length; i += 1) if (cov[i]! <= 4) vals.push(field[i]!)
  if (!vals.length) return 255
  vals.sort((a, b) => a - b)
  return vals[Math.floor(vals.length / 2)]!
}

function coreWindow(bbox: Win): Win {
  const w = bbox.x1 - bbox.x0
  const h = bbox.y1 - bbox.y0
  const dx = Math.max(3, Math.round(w * 0.08))
  const dy = Math.max(3, Math.round(h * 0.20))
  return {
    x0: bbox.x0 + dx,
    y0: bbox.y0 + dy,
    x1: Math.max(bbox.x0 + dx + 8, bbox.x1 - dx),
    y1: Math.max(bbox.y0 + dy + 8, bbox.y1 - dy),
  }
}

function clampWin(win: Win, w: number, h: number): Win {
  return {
    x0: Math.max(0, Math.min(w - 2, win.x0)),
    x1: Math.max(1, Math.min(w, win.x1)),
    y0: Math.max(0, Math.min(h - 2, win.y0)),
    y1: Math.max(1, Math.min(h, win.y1)),
  }
}

// --- along-stroke metrics (the bead-period instrument) ----------------------

/** Per-column ink mass across the core — the signal the dab cadence modulates. */
function alongProfile(field: Float32Array, w: number, win: Win): Float32Array {
  const n = win.x1 - win.x0
  const out = new Float32Array(n)
  for (let x = win.x0; x < win.x1; x += 1) {
    let s = 0
    for (let y = win.y0; y < win.y1; y += 1) s += 255 - field[y * w + x]!
    out[x - win.x0] = s / Math.max(1, win.y1 - win.y0)
  }
  return out
}

/** x minus its ~radius-px box mean: isolates the dab-cadence modulation. */
function highPass1d(x: Float32Array, radius: number): Float32Array {
  const n = x.length
  const pre = new Float64Array(n + 1)
  for (let i = 0; i < n; i += 1) pre[i + 1] = pre[i]! + x[i]!
  const out = new Float32Array(n)
  for (let i = 0; i < n; i += 1) {
    const a = Math.max(0, i - radius)
    const b = Math.min(n, i + radius + 1)
    out[i] = x[i]! - (pre[b]! - pre[a]!) / Math.max(1, b - a)
  }
  return out
}

/**
 * Autocorrelation of the along profile. The bead chain leaves a peak at the
 * dab period; a continuous fibre field leaves none. `peak` is the largest
 * correlation after lag 3 (below that is self-similarity of a smooth band).
 */
function autocorr1d(x: Float32Array, maxLag: number): {
  r: number[]; peakLag: number | null; peak: number; meanAbove: number
} {
  const n = x.length
  let mean = 0
  for (let i = 0; i < n; i += 1) mean += x[i]!
  mean /= Math.max(n, 1)
  let denom = 0
  for (let i = 0; i < n; i += 1) denom += (x[i]! - mean) ** 2
  const r: number[] = []
  for (let lag = 1; lag <= maxLag; lag += 1) {
    let s = 0
    for (let i = 0; i + lag < n; i += 1) s += (x[i]! - mean) * (x[i + lag]! - mean)
    r.push(denom > 1e-9 ? s / denom : 0)
  }
  let peakLag: number | null = null
  let peak = -Infinity
  let above = 0
  let aboveN = 0
  for (let i = 2; i < r.length; i += 1) {
    const v = r[i]!
    if (v > peak) { peak = v; peakLag = i + 1 }
    if (i >= 3) { above += Math.max(0, v); aboveN += 1 }
  }
  // The peak only counts as a period if it clears the surrounding mean and
  // is a genuine local maximum.
  if (peakLag !== null) {
    const at = peakLag - 1
    const left = r[at - 1] ?? -1
    const right = r[at + 1] ?? -1
    if (!(r[at]! >= left && r[at]! >= right && r[at]! > 0.12)) peakLag = null
  }
  return { r, peakLag, peak: Number.isFinite(peak) ? peak : 0, meanAbove: aboveN > 0 ? above / aboveN : 0 }
}

/** Ink/paper runs along each row of the core (thread continuity). */
function alongRunStats(mask: Uint8Array, w: number, win: Win): {
  inkRunMedian: number | null; gapRunMedian: number | null; rowCoverMedian: number; rowCoverP10: number
} {
  const inkRuns: number[] = []
  const gapRuns: number[] = []
  const covers: number[] = []
  for (let y = win.y0; y < win.y1; y += 1) {
    let ink = mask[y * w + win.x0]! > 0
    let start = win.x0
    let inked = ink ? 1 : 0
    const cols = win.x1 - win.x0
    for (let x = win.x0 + 1; x < win.x1; x += 1) {
      const v = mask[y * w + x]! > 0
      if (v) inked += 1
      if (v === ink) continue
      const len = x - start
      if (start > win.x0) (ink ? inkRuns : gapRuns).push(len)
      start = x
      ink = v
    }
    // Paper rows carry no thread: they would enter every median as a
    // full-width gap and drown the stroke's own run structure.
    if (inked === 0) continue
    covers.push(inked / Math.max(1, cols))
  }
  const med = (a: number[]): number | null => {
    if (!a.length) return null
    a.sort((x, y) => x - y)
    return a[Math.floor((a.length - 1) / 2)]!
  }
  covers.sort((a, b) => a - b)
  return {
    inkRunMedian: med(inkRuns),
    gapRunMedian: med(gapRuns),
    rowCoverMedian: covers.length ? covers[Math.floor((covers.length - 1) / 2)]! : 0,
    rowCoverP10: covers.length ? covers[Math.floor(covers.length * 0.1)]! : 0,
  }
}

/** Across-ridge count/pitch (local maxima of ink mass across the core). */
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
  if (!counts.length) return { across: 0, pitch: null }
  counts.sort((a, b) => a - b)
  const across = counts[Math.floor(counts.length / 2)] ?? 0
  return { across, pitch: across > 0 ? (win.y1 - win.y0) / across : null }
}

/** Per-column ink height (the silhouette's scalloping is the bead chain). */
function widthProfile(field: Float32Array, w: number, win: Win, thr: number): Float32Array {
  const out = new Float32Array(win.x1 - win.x0)
  for (let x = win.x0; x < win.x1; x += 1) {
    let n = 0
    for (let y = win.y0; y < win.y1; y += 1) if (field[y * w + x]! < thr) n += 1
    out[x - win.x0] = n
  }
  return out
}

/** Ink mass variation across the stroke (bead clumping modulates it). */
function columnCv(profile: Float32Array): number {
  let mean = 0
  for (let i = 0; i < profile.length; i += 1) mean += profile[i]!
  mean /= Math.max(1, profile.length)
  if (mean < 1e-9) return 0
  let v = 0
  for (let i = 0; i < profile.length; i += 1) v += (profile[i]! - mean) ** 2
  return Math.sqrt(v / Math.max(1, profile.length)) / mean
}

// --- scenarios --------------------------------------------------------------

interface Entry {
  readonly color: string
  readonly points: readonly { x: number; y: number; p: number; tx: number; ty: number; tw: number }[]
  readonly mutationId: number
}

function line(y: number, x0 = 0.08, x1 = 0.92, pressure = 0.72, mutationId = 0x8a0101): Entry {
  return {
    color: COLOR,
    mutationId,
    points: [
      { x: x0, y, p: pressure, tx: 0, ty: 0, tw: 0 },
      { x: (x0 + x1) / 2, y: y + 0.0005, p: pressure, tx: 0, ty: 0, tw: 0 },
      { x: x1, y, p: pressure, tx: 0, ty: 0, tw: 0 },
    ],
  }
}

function arc(y: number, amp: number, mutationId = 0x8a0201): Entry {
  return {
    color: COLOR,
    mutationId,
    points: [
      { x: 0.10, y, p: 0.72, tx: 0, ty: 0, tw: 0 },
      { x: 0.50, y: y - amp, p: 0.72, tx: 0, ty: 0, tw: 0 },
      { x: 0.90, y, p: 0.72, tx: 0, ty: 0, tw: 0 },
    ],
  }
}

// --- one measured run -------------------------------------------------------

interface RunOpts {
  label: string
  flavor: 'baseline' | 'candidate'
  sheet: number
  sheetH?: number
  brush: string
  sizePx: number
  params: Record<string, number>
  scene: Entry[]
  light: { azimuth: number; elevation: number; intensity: number }
  textured: boolean
  tip?: Partial<{
    l: number; scale: number; warp: number; warpCells: number; warpAlong: number;
    life: number; lifeMin: number; lifeSpan: number; lifeCells: number
  }>
  reliefShape?: number
}

interface RunOutput {
  report: Record<string, unknown>
  white: HTMLCanvasElement
  cover: HTMLCanvasElement
  relief: Float32Array
  field: Float32Array
  core: Win | null
  bbox: Win | null
  shade: Float32Array | null
  w: number
  h: number
}

function runOne(opts: RunOpts): RunOutput {
  const isBase = opts.flavor === 'baseline'
  if (isBase) baseEngine = null
  else candEngine = null

  // The dab chain's own evidence: `bristleTravel` runs once per dab and
  // returns the dab's cumulative arc length (doc texels). Tapping the
  // prototype is the spike-002 readout idiom — no re-implementation.
  const dabs: Array<{ along: number; r: number }> = []
  const proto = (isBase ? BaseEngine : CandEngine).prototype as unknown as {
    bristleTravel: (x: number, y: number, r: number) => { alongPx: number }
  }
  const originalTravel = proto.bristleTravel
  proto.bristleTravel = function (x: number, y: number, r: number) {
    const t = originalTravel.call(this, x, y, r)
    dabs.push({ along: t.alongPx, r })
    return t
  }

  const papers = isBase ? BASE_PAPERS : CAND_PAPERS
  const cold = papers.find((p) => p.id === 'cold')
  if (!cold) throw new Error("paper preset 'cold' is not in PAPERS")
  const createAdapter = isBase ? createBaseAdapter : createCandAdapter
  const toStroke = isBase ? baseToStudioStroke : candToStudioStroke
  const fromHalf = isBase ? baseFromHalf : candFromHalf
  const sheetH = opts.sheetH ?? opts.sheet

  const adapter = withSeededMathRandom(PAPER_SEED, () => createAdapter({
    width: opts.sheet,
    height: sheetH,
    paperPreset: cold as never,
    paperStrength: PAPER_STRENGTH,
    paperSeed: PAPER_SEED,
    light: opts.light,
  }))
  try {
    const engine = isBase ? baseEngine : candEngine
    if (engine === null) throw new Error(`probe never captured the ${opts.flavor} engine`)

    if (!isBase) {
      const probe = engine as unknown as {
        setProbeTipFibre?: (o: RunOpts['tip']) => void
        setProbeReliefShape?: (v: number) => void
      }
      if (probe.setProbeTipFibre && opts.tip) probe.setProbeTipFibre(opts.tip)
      if (probe.setProbeReliefShape) probe.setProbeReliefShape(opts.reliefShape ?? 0)
    }

    for (const entry of opts.scene) {
      const stroke = toStroke({
        tool: 'brush',
        color: entry.color,
        // `params.size` is the CANONICAL px (toEngineParams maps it to the
        // engine scale); passing the scale here double-converts.
        params: { ...opts.params, size: opts.sizePx },
        brushId: opts.brush,
        ...(opts.textured ? { textureId: TEXTURE_ID, textureRotation: 0 } : {}),
        // The recorded tip multiplier divides the dab spacing, so a < 1 value
        // opens the dab chain until each imprint is individually visible —
        // the artist's bead cadence.
        ...(TIP_MULT !== 1 ? {
          toolOverrides: {
            tip: TIP_MULT, aspect: 1, rotation: 1, sizeCurve: 1, scatter: 1,
            capacity: 1, grain: 1, wetRound: 1,
          },
        } : {}),
        points: entry.points.map((p) => ({ ...p })),
        mutationId: entry.mutationId,
        timestamp: 0,
      })
      adapter.applyStroke(stroke as never)
      for (let tick = 0; tick <= 6; tick += 1) adapter.stepTick(tick)
      adapter.fix()
    }

    const eng = engine as unknown as {
      exportCanvas: (b: string, t?: boolean) => HTMLCanvasElement
      readback: (flat: boolean, mode?: number, texture?: boolean) => Uint8Array
      dw: number
      dh: number
      relief: { views: (WebGLFramebuffer | null)[] }
      g: { readHalf: (fb: WebGLFramebuffer, w: number, h: number, ch: number) => Uint16Array }
      bristleCount: number
    }
    const transparent = eng.exportCanvas('transparent')
    const white = eng.exportCanvas('white')
    const coverCanvas = eng.exportCanvas('coverage')
    const w = transparent.width
    const h = transparent.height
    const flatBytes = eng.readback(true, 2, true)
    const shadedBytes = eng.readback(false, 2, true)
    const shade = shadeResidual(shadedBytes, flatBytes, w, h)
    const field = lumaFromCanvas(white)
    const cov = alphaFromCanvas(coverCanvas)
    const paper = paperLevel(field, cov, w, h)
    const inkThr = paper - 8
    const bbox = coverBBox(cov, w, h) ?? lumaBBox(field, w, h, inkThr)
    const core = bbox ? clampWin(coreWindow(bbox), w, h) : null

    const reliefRaw = eng.g.readHalf(eng.relief.views[0]!, w, h, 1)
    const reliefField = new Float32Array(w * h)
    let reliefPeak = 0
    let reliefSum = 0
    for (let i = 0; i < reliefRaw.length; i += 1) {
      const v = fromHalf(reliefRaw[i]!)
      reliefField[i] = v
      if (v > reliefPeak) reliefPeak = v
      reliefSum += v
    }

    let metrics: Record<string, unknown> | null = null
    if (bbox && core) {
      const profile = alongProfile(field, w, core)
      // The bead signal is a small modulation of a smooth band: remove the
      // band (a ~12-px box mean) before the autocorrelation, or the stroke's
      // own caps and body swamp it.
      const hp = highPass1d(profile, 12)
      const auto = autocorr1d(hp, Math.min(48, Math.max(8, core.x1 - core.x0 - 4)))
      // The silhouette's own scalloping: per-column ink height across the
      // full ink bbox (the bead chain bulges and pinches at the dab cadence).
      const width = widthProfile(field, w, core, inkThr)
      const widthAuto = autocorr1d(highPass1d(width, 12), Math.min(48, Math.max(8, core.x1 - core.x0 - 4)))
      // Thread continuity is judged on the PAINT's own footprint (the
      // coverage channel), not on paper luma: at Body 0 the film is a thin
      // wash whose interior gaps are visible in coverage long before they
      // move the luma.
      const mask = new Uint8Array(w * h)
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0; x < core.x1; x += 1) {
          mask[y * w + x] = cov[y * w + x]! > 40 ? 1 : 0
        }
      }
      const runs = alongRunStats(mask, w, core)
      const ridges = ridgeStats(field, w, core, 120)
      let covPaper = 0
      let covTotal = 0
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0; x < core.x1; x += 1) {
          covTotal += 1
          if (cov[y * w + x]! <= 40) covPaper += 1
        }
      }
      // Speckle proxy: how often the lit term flips sign between adjacent
      // texels along a row (a violent 1-texel emboss on a hard mask flips ~50 %).
      let flips = 0
      let flipN = 0
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0 + 1; x < core.x1; x += 1) {
          const a0 = shade[y * w + x]!
          const b0 = shade[y * w + x - 1]!
          if (Math.abs(a0) > 1.0 || Math.abs(b0) > 1.0) {
            flipN += 1
            if ((a0 > 0) !== (b0 > 0)) flips += 1
          }
        }
      }
      const absShade: number[] = []
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0; x < core.x1; x += 1) absShade.push(Math.abs(shade[y * w + x]!))
      }
      absShade.sort((a, b) => a - b)
      const at = (q: number) => absShade[Math.min(absShade.length - 1, Math.max(0, Math.round(q * (absShade.length - 1))))] ?? 0
      let paperCount = 0
      let total = 0
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0; x < core.x1; x += 1) {
          total += 1
          if (field[y * w + x]! >= inkThr) paperCount += 1
        }
      }
      metrics = {
        bead: {
          autocorrPeakLag: auto.peakLag,
          autocorrPeak: round(auto.peak, 4),
          autocorrMeanAbove: round(auto.meanAbove, 4),
          columnCv: round(columnCv(profile), 4),
          widthCv: round(columnCv(width), 4),
          widthPeakLag: widthAuto.peakLag,
          widthPeak: round(widthAuto.peak, 4),
          profileR: auto.r.slice(0, 24).map((v) => round(v, 3)),
        },
        strands: {
          inkRunMedian: runs.inkRunMedian,
          gapRunMedian: runs.gapRunMedian,
          rowCoverMedian: round(runs.rowCoverMedian, 4),
          rowCoverP10: round(runs.rowCoverP10, 4),
          ridgesAcross: ridges.across,
          ridgePitch: ridges.pitch === null ? null : round(ridges.pitch, 1),
          paperFraction: round(paperCount / Math.max(1, total), 4),
          coverGapFraction: round(covPaper / Math.max(1, covTotal), 4),
        },
        shade: {
          meanAbs: round(absShade.reduce((s, v) => s + v, 0) / Math.max(1, absShade.length), 4),
          p95Abs: round(at(0.95), 3),
          maxAbs: round(absShade[absShade.length - 1] ?? 0, 3),
          signFlipRate: round(flipN > 0 ? flips / flipN : 0, 4),
        },
      }
    }

    const spacings: number[] = []
    const radii: number[] = []
    for (let i = 0; i < dabs.length; i += 1) {
      radii.push(dabs[i]!.r)
      if (i > 0) spacings.push(dabs[i]!.along - dabs[i - 1]!.along)
    }
    spacings.sort((a, b) => a - b)
    radii.sort((a, b) => a - b)
    const q = (p: number, a: number[]) => (a.length ? a[Math.floor((a.length - 1) * p)]! : null)
    const dabInfo = {
      count: dabs.length,
      spacingMedian: q(0.5, spacings) === null ? null : round(q(0.5, spacings)!, 2),
      spacingP10: q(0.1, spacings) === null ? null : round(q(0.1, spacings)!, 2),
      spacingP90: q(0.9, spacings) === null ? null : round(q(0.9, spacings)!, 2),
      radiusMedian: q(0.5, radii) === null ? null : round(q(0.5, radii)!, 2),
      totalPx: dabs.length ? round(dabs[dabs.length - 1]!.along, 1) : 0,
    }

    const probeState = (engine as unknown as {
      probeTipFibre?: Record<string, number>
      bristleDisplaceSeed?: [number, number]
    })
    return {
      report: {
        label: opts.label,
        flavor: opts.flavor,
        textured: opts.textured,
        sizeScale: round((isBase ? baseSizeToScale : candSizeToScale)(opts.sizePx), 4),
        tip: probeState.probeTipFibre ? { ...probeState.probeTipFibre } : null,
        seed: probeState.bristleDisplaceSeed ?? null,
        dabs: dabInfo,
        digests: {
          transparent: digestCanvas(transparent),
          white: digestCanvas(white),
          relief: fnvBytes(reliefRaw),
        },
        reliefPeak: round(reliefPeak, 5),
        reliefMean: round(reliefSum / Math.max(1, reliefRaw.length), 6),
        bristleCount: eng.bristleCount,
        bbox,
        core,
        metrics,
      },
      white,
      cover: coverCanvas,
      relief: reliefField,
      field,
      core,
      bbox,
      shade,
      w,
      h,
    }
  } finally {
    proto.bristleTravel = originalTravel
    adapter.dispose()
  }
}

function round(v: number, digits: number): number {
  const f = 10 ** digits
  return Math.round(v * f) / f
}

// --- crops ------------------------------------------------------------------

function cropCanvas(source: HTMLCanvasElement, win: Win, zoom: number): HTMLCanvasElement {
  const cw = Math.max(1, Math.round((win.x1 - win.x0) * zoom))
  const ch = Math.max(1, Math.round((win.y1 - win.y0) * zoom))
  const c = document.createElement('canvas')
  c.width = cw
  c.height = ch
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(source, win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0, 0, 0, cw, ch)
  return c
}

/** The relief field as a viewable greyscale crop (bottom-up rows flipped). */
function fieldCanvas(field: Float32Array, w: number, win: Win, scale: number, peak: number): HTMLCanvasElement {
  const cw = Math.max(1, (win.x1 - win.x0) * scale)
  const ch = Math.max(1, (win.y1 - win.y0) * scale)
  const c = document.createElement('canvas')
  c.width = cw
  c.height = ch
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(cw, ch)
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const sx = win.x0 + Math.floor(x / scale)
      const sy = win.y0 + Math.floor((ch - 1 - y) / scale)
      const v = Math.min(1, field[sy * w + sx]! / Math.max(peak, 1e-9))
      const g = Math.round(255 * Math.pow(v, 0.5))
      const i = (y * cw + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = g
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/** A crop window that holds the whole stroke plus a small margin. */
function cropFor(bbox: Win | null, w: number, h: number): Win {
  if (!bbox) return { x0: 0, y0: 0, x1: w, y1: h }
  const mx = 6
  const my = 8
  return clampWin({ x0: bbox.x0 - mx, y0: bbox.y0 - my, x1: bbox.x1 + mx, y1: bbox.y1 + my }, w, h)
}

function pngOf(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png')
}

// --- gates ------------------------------------------------------------------

interface GateResult {
  gate: string
  renderer: string
  mode: { tipmode: string; along: string; wrap: string }
  runs: Record<string, unknown>[]
  extra: Record<string, unknown>
  pngs: Record<string, string>
}

const PARAMS = (over: Record<string, number> = {}): Record<string, number> => ({ ...BASE_PARAMS, ...over })

const TIP_DEFAULT = {
  l: TIP_L, scale: TIP_SCALE, warp: WARP, warpCells: WARP_CELLS, warpAlong: WARP_ALONG,
  life: LIFE, lifeMin: LIFE_MIN, lifeSpan: LIFE_SPAN, lifeCells: LIFE_CELLS, filtStep: FILT_STEP,
}

function runGate(): GateResult {
  const light = LIGHTS[LIGHT_NAME]!
  const pngs: Record<string, string> = {}
  const runs: Record<string, unknown>[] = []
  const extra: Record<string, unknown> = {}
  const mode = {
    tipmode: str('tipmode', 'dab'),
    along: TIP_SIGN,
    wrap: TIP_WRAP,
  }

  const one = (opts: RunOpts, cropZoom = ZOOM): RunOutput => {
    const out = runOne(opts)
    runs.push(out.report)
    // A mid-stroke crop: the middle half of the ink's own bbox, full height
    // plus a small margin. Keeps every evidence image readable at one scale.
    const b = out.bbox
    const win = b && !CROP_FULL
      ? clampWin({
        x0: b.x0 + Math.round((b.x1 - b.x0) * 0.25),
        y0: b.y0 - 6,
        x1: b.x0 + Math.round((b.x1 - b.x0) * 0.75),
        y1: b.y1 + 6,
      }, out.w, out.h)
      : cropFor(b, out.w, out.h)
    pngs[opts.label] = pngOf(cropCanvas(out.white, win, cropZoom))
    pngs[`${opts.label}-cover`] = pngOf(cropCanvas(out.cover, win, cropZoom))
    const rp = (out.report.reliefPeak as number) ?? 0
    if (rp > 0) pngs[`${opts.label}-relief`] = pngOf(fieldCanvas(out.relief, out.w, win, 1, rp * 0.6))
    return out
  }

  if (GATE === 'neutral') {
    // The identity gate: candidate(tipmode=dab) must equal baseline byte for
    // byte on an untextured acrylic stroke, a TEXTURED acrylic stroke and a
    // watercolor stroke. Prove this before trusting any differing number.
    const cases: Array<{ name: string; brush: string; textured: boolean; size: number }> = [
      { name: 'untextured', brush: BRUSH, textured: false, size: SIZE_PX },
      { name: 'textured', brush: BRUSH, textured: true, size: SIZE_PX },
      { name: 'watercolor', brush: 'round', textured: false, size: 64 },
      { name: 'watercolor-tip', brush: 'round', textured: true, size: 64 },
    ]
    for (const c of cases) {
      for (const flavor of ['baseline', 'candidate'] as const) {
        one({
          label: `${c.name}__${flavor}`,
          flavor,
          sheet: SHEET,
          brush: c.brush,
          sizePx: c.size,
          params: PARAMS(),
          scene: [line(0.5)],
          light,
          textured: c.textured,
        }, 1)
      }
    }
  } else if (GATE === 'q1') {
    // Risk-ordered core question: the bead baseline, then the advection.
    // The tipmode/tipalong variants are COMPILE-TIME (the page URL), so one
    // run answers one variant; the baseline repeats in every run.
    one({
      label: 'baseline',
      flavor: 'baseline', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS({ emboss: EMBOSS }), scene: [line(0.5)], light, textured: true,
    })
    // L is the along stretch in half-widths: the tip's 512 rows map onto
    // 2·L·hw px, so a dot of height h becomes h·L·hw/256 px of thread.
    // L=8 is kept as the DASH CONTROL: the old sweep never left 5-40 px.
    const lValues = numList(strList('lValues', '8,100,150,200,300'))
    for (const l of lValues) {
      one({
        label: `stroke-L${l}`,
        flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
        params: PARAMS({ emboss: EMBOSS }), scene: [line(0.5)], light, textured: true,
        tip: { ...TIP_DEFAULT, l },
      })
    }
  } else if (GATE === 'sweep') {
    // The warp grid: amplitude in radius units (q.x), warpAlong per half-width
    // along the stroke, warpCells across. Cells stay LOW so neighbouring lanes
    // wave together (the reference's threads are coherent).
    const lValues = numList(strList('lValues', String(TIP_L)))
    const warpValues = numList(strList('warpValues', '0,0.10,0.20'))
    const alongValues = numList(strList('warpAlongValues', '1.1,2.8'))
    const cellValues = numList(strList('warpCellsValues', '0.5,1,2'))
    for (const l of lValues) {
      for (const warp of warpValues) {
        for (const warpAlong of alongValues) {
          for (const warpCells of cellValues) {
            one({
              label: `L${l}-w${warp}-a${warpAlong}-c${warpCells}`,
              flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
              params: PARAMS({ emboss: EMBOSS }), scene: [line(0.5)], light, textured: true,
              tip: { ...TIP_DEFAULT, l, warp, warpAlong, warpCells },
            })
          }
        }
      }
    }
  } else if (GATE === 'life') {
    one({
      label: 'baseline',
      flavor: 'baseline', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS({ emboss: EMBOSS }), scene: [arc(0.5, 0.09)], light, textured: true,
    })
    const warps = str('warps', '0,0.12').split(',').map(Number)
    const lives = str('lives', '0,0.5,1').split(',').map(Number)
    for (const warp of warps) {
      for (const life of lives) {
        one({
          label: `w${warp}-l${life}`,
          flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
          params: PARAMS({ emboss: EMBOSS }), scene: [arc(0.5, 0.09)], light, textured: true,
          tip: { ...TIP_DEFAULT, warp, life },
        })
      }
    }
  } else if (GATE === 'emboss') {
    const emb = num('emboss', 5)
    one({
      label: 'baseline',
      flavor: 'baseline', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS({ emboss: emb }), scene: [line(0.5)], light, textured: true,
    })
    // shape 0 = the raw deposit; shape 2 = the sharpened (triangular) thread
    // cross-section with 007's along fray.
    for (const shape of [0, 2]) {
      one({
        label: `shape${shape}-${LIGHT_NAME}`,
        flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
        params: PARAMS({ emboss: emb }), scene: [line(0.5)], light, textured: true,
        tip: { ...TIP_DEFAULT }, reliefShape: shape,
      })
    }
  } else if (GATE === 'size') {
    // NOTE: canonical 32..80 px is a FLAT band (scale 1), so 64 and 80 are the
    // same render by construction; 24 px (scale 0.75) is the real small arm.
    for (const size of numList(strList('sizeValues', '64,256,1024'))) {
      const sheet = size <= 256 ? 1024 : 2048
      for (const shape of [0, 2]) {
        one({
          label: `size${size}-shape${shape}`,
          flavor: 'candidate', sheet, brush: BRUSH, sizePx: size,
          params: PARAMS({ emboss: num('emboss', 5) }), scene: [line(0.5)], light, textured: true,
          tip: { ...TIP_DEFAULT }, reliefShape: shape,
        }, size >= 512 ? 1 : 2)
      }
    }
  } else if (GATE === 'parity') {
    // Q5: the sheet path vs the stroke-layer merge. Edge transparency opens
    // the layer (edgeFade > 0); the fibre law lives in the shared gather, so
    // both arms must print the same thread structure.
    one({
      label: 'sheet',
      flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS({ emboss: EMBOSS, edgeFade: 0 }), scene: [line(0.5)], light, textured: true,
      tip: { ...TIP_DEFAULT },
    }, 1)
    one({
      label: 'layer',
      flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS({ emboss: EMBOSS, edgeFade: 0.001 }), scene: [line(0.5)], light, textured: true,
      tip: { ...TIP_DEFAULT },
    }, 1)
  } else if (GATE === 'stamp') {
    // Q2: the NON-bristle textured stamp (the plain `stampFS`/`reliefFS`
    // path). Same tip, same cadence; the gather law cannot reach it.
    one({
      label: 'round-tip-baseline',
      flavor: 'baseline', sheet: SHEET, brush: 'round', sizePx: SIZE_PX,
      params: PARAMS({ emboss: EMBOSS }), scene: [line(0.5)], light, textured: true,
    })
    one({
      label: 'round-tip-candidate',
      flavor: 'candidate', sheet: SHEET, brush: 'round', sizePx: SIZE_PX,
      params: PARAMS({ emboss: EMBOSS }), scene: [line(0.5)], light, textured: true,
    })
  } else if (GATE === 'ids') {
    // Identity under tipmode=stroke (the law must be gated by uTipMix), plus
    // per-stroke variation and replay determinism.
    for (const flavor of ['baseline', 'candidate'] as const) {
      one({
        label: `untextured__${flavor}`,
        flavor, sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
        params: PARAMS(), scene: [line(0.5)], light, textured: false,
      }, 1)
      one({
        label: `watercolor__${flavor}`,
        flavor, sheet: SHEET, brush: 'round', sizePx: 64,
        params: PARAMS(), scene: [line(0.5)], light, textured: false,
      }, 1)
    }
    one({
      label: 'cand-a',
      flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS(), scene: [line(0.5, 0.08, 0.92, 0.72, 0x8a01a1)], light, textured: true,
      tip: { ...TIP_DEFAULT },
    }, 1)
    one({
      label: 'cand-a-repeat',
      flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS(), scene: [line(0.5, 0.08, 0.92, 0.72, 0x8a01a1)], light, textured: true,
      tip: { ...TIP_DEFAULT },
    }, 1)
    one({
      label: 'cand-b',
      flavor: 'candidate', sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: PARAMS(), scene: [line(0.5, 0.30, 0.70, 0.72, 0x8a01b2)], light, textured: true,
      tip: { ...TIP_DEFAULT },
    }, 1)
  } else {
    throw new Error(`unknown gate "${GATE}"`)
  }

  return {
    gate: GATE,
    renderer: (() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      const ext = gl?.getExtension('WEBGL_debug_renderer_info')
      return ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown'
    })(),
    mode,
    runs,
    extra,
    pngs,
  }
}

function writeResult(report: Record<string, unknown>): void {
  const el = document.getElementById('result')
  if (!el) throw new Error('missing #result')
  el.textContent = JSON.stringify(report)
  const status = document.getElementById('status')
  if (status) status.textContent = 'DONE'
}

function main(): void {
  try {
    const report = runGate()
    writeResult(report as unknown as Record<string, unknown>)
  } catch (error) {
    const message = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error)
    const el = document.getElementById('result')
    if (el) el.textContent = JSON.stringify({ error: message })
    const status = document.getElementById('status')
    if (status) status.textContent = 'ERROR'
  }
}

main()
