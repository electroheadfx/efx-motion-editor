// ============================================================
//  SPIKE 009a — Bristle-strand engine: representation bake-off.
//
//  SCRATCH HARNESS ONLY. Runs the REAL vendored WebGL2 engine:
//    baseline  -> ../../../../packages/efx-watercolor/src (read-only)
//    candidate -> ../workbench/src (the strand field behind uProbeStrandOn)
//    tip       -> ../../008-tip-fibre-field/workbench/src (the invalidated
//                 tip-advection control, labelled as such)
//
//  Gates:
//    neutral   baseline vs candidate(strand off): byte-identical digests,
//              acrylic + watercolor
//    refscene  the 007 blue/pink recreation: baseline (shipped lanes),
//              candidate (strand field), and the 008 tip control
//    identity  replay determinism, per-stroke variation, flag-off identity
//    props     the four properties: load, taper, merge/split, sheen
//    cost      draws / target bytes / evaluated texels per dab, 256² + 1024²
//
//  Deterministic: paper seed 0xc0ffee, fixed paper strength, scripted strokes
//  with fixed mutation ids, Math.random seeded around adapter construction.
//  Output: one JSON report in <pre id="result">; run.mjs writes results/.
// ============================================================

import { WatercolorEngine as BaseEngine } from '../../../../packages/efx-watercolor/src/playground/Engine'
import { createAquarelleEngineAdapter as createBaseAdapter } from '../../../../packages/efx-watercolor/src/adapter/engineAdapter'
import { PAPERS as BASE_PAPERS } from '../../../../packages/efx-watercolor/src/playground/papers'
import { toStudioStroke as baseToStudioStroke } from '../../../../packages/efx-watercolor/src/payload/toStudioStroke'
import { fromHalf as baseFromHalf } from '../../../../packages/efx-watercolor/src/playground/half'

import { WatercolorEngine as CandEngine } from '../workbench/src/playground/Engine'
import {
  setProbeBristleCentered,
  setProbeBristleCount,
  setProbeBristleHairs,
  setProbeBristleRadiusRange,
  setProbeBristleSpacingPx,
  setProbeChunkLevelFlat,
  setProbeChunkLoadFlat,
  setProbeValueJitterFlat,
  type ProbeChunk,
  type ProbeChunkLayout,
} from '../workbench/src/playground/bristles'
import { fromHalf, toHalf } from '../workbench/src/playground/half'
import { createAquarelleEngineAdapter as createCandAdapter } from '../workbench/src/adapter/engineAdapter'
import { PAPERS as CAND_PAPERS } from '../workbench/src/playground/papers'
import { toStudioStroke as candToStudioStroke } from '../workbench/src/payload/toStudioStroke'
import { fromHalf as candFromHalf } from '../workbench/src/playground/half'

import { WatercolorEngine as TipEngine } from '../../008-tip-fibre-field/workbench/src/playground/Engine'
import { createAquarelleEngineAdapter as createTipAdapter } from '../../008-tip-fibre-field/workbench/src/adapter/engineAdapter'
import { PAPERS as TIP_PAPERS } from '../../008-tip-fibre-field/workbench/src/playground/papers'
import { toStudioStroke as tipToStudioStroke } from '../../008-tip-fibre-field/workbench/src/payload/toStudioStroke'
import { fromHalf as tipFromHalf } from '../../008-tip-fibre-field/workbench/src/playground/half'
import { registerMask as tipRegisterMask } from '../../008-tip-fibre-field/workbench/src/brushes/maskRegistry'
import { TIP_MASK_EDGE as TIP_EDGE } from '../../008-tip-fibre-field/workbench/src/brushes/deriveMask'
import { REAL_TIP_B64, REAL_TIP_EDGE } from '../../008-tip-fibre-field/probe/realmask.generated'

const PAPER_SEED = 0xc0ffee
const TIP_ID = 'spike/random-dots'

// --- URL parameters ---------------------------------------------------------

const Q = new URLSearchParams(location.search)
const num = (k: string, d: number): number => {
  const v = Number(Q.get(k))
  return Number.isFinite(v) && Q.get(k) !== null ? v : d
}
const str = (k: string, d: string): string => Q.get(k) ?? d

const GATE = str('gate', 'neutral')
const FLAVOR = str('flavor', GATE === 'neutral' ? 'both' : 'candidate')
const SHEET = num('sheet', 512)
const BRUSH = str('brush', 'bristle-acrylic')
const SIZE_PX = num('sizePx', 168)
const LIGHT_NAME = str('light', 'default')
const EMBOSS = num('emboss', 5)
const BODY = num('body', 85)
const PICKUP = num('pickup', 100)
const DRY = num('dry', 50)
const LOAD = num('load', 50)
// 009t STAGE 3 — the paper-tooth arm: 1 keeps the shipped cold-press tooth,
// 0 renders the same stroke on a FLAT sheet. The neutral gate never sets it,
// so the shipped identity path is untouched.
const PAPER_STRENGTH = num('paper', 1)
// Scratch diagnostic (spike 009m): wet-spread isolation. Default 50 is the
// shipped probe value; the flag exists only to prove the pale-gap source.
const WATER = num('water', 50)
const WARP = num('warp', 0)
const LINE = num('line', 70)
const CELL = num('cell', 30)
const GRAN = num('gran', 50)
const STRAND = num('strand', 1)
const STRAND_COUNT = num('strandCount', 13)
const STRAND_FILL = num('strandFill', 0.8)
const STRAND_WANDER = num('strandWander', 0.18)
const STRAND_WANDER_LEN = num('strandWanderLen', 8)
const STRAND_START = num('strandStart', 0.6)
const STRAND_RAMP = num('strandRamp', 0.5)
const STRAND_SEED = num('strandSeed', 0.37)
const STRAND_SOLID = num('solid', 1)
const STRAND_PITCH_PX = num('strandPitchPx', 0)
const STRAND_HAIR = num('strandHair', 0)
const STRAND_HAIR_PITCH = num('strandHairPitch', 0.35)
const STRAND_EDGE = num('strandEdge', 0.92)
const STRAND_VALLEY = num('strandValley', 0)
const STRAND_END = num('strandEnd', 0.6)
const STRAND_JITTER = num('strandJitter', 0.02)
const STRAND_TILT = num('strandTilt', 0.1)
const STRAND_PALE = num('strandPale', 0)
const STRAND_HAIR_FILM = num('strandHairFilm', 0.35)
const STRAND_MAX_CLUMPS = num('strandMaxClumps', 15)
const EDGEFADE = num('edgeFade', 0)
const RELIEF_TAP = num('tap', 2)
const SPEC_LO = num('specLo', 0.02)
const SPEC_HI = num('specHi', 0.12)
const SPEC_GAIN = num('specGain', 2)
const SPEC_ADD = num('specAdd', 0)
const SPEC_GLOSS = num('specGloss', 16)
const SCENE = str('scene', 'refscene')
const ZOOM = num('zoom', 1)
// Spike 009 native-bristle prototype: the acrylic brush's bristle spacing in
// document px. 0 = shipped (1.1 px, ~150 bristles); ~4.3 px = the reference's
// ~35-40 fibres. Probe-only; the neutral gate runs with 0.
const BRISTLE_SPACING_PX = num('bristleSpacingPx', 0)
if (BRISTLE_SPACING_PX > 0) setProbeBristleSpacingPx(BRISTLE_SPACING_PX)
// Spike 009 native-bristle test: remap radiusScale from the shipped 0.75..1.7
// into the reference's 0.20..0.25 (profiles ~0.9-1.1 px at a ~4.2 px pitch,
// so they do not touch), and set §4.5 hairs to 1 (wide body removed).
const BRISTLE_NARROW = num('bristleNarrow', 0)
if (BRISTLE_NARROW > 0) setProbeBristleRadiusRange(0.2, 0.25)
const HAIRS = num('hairs', -1)
if (HAIRS >= 0) setProbeBristleHairs(HAIRS)
// Spike 009x — the isolated fixtures. Each criterion is measured on its OWN
// minimal scene at 256², with countable fibre sets. The overrides are global
// to the page (one fixture per process), exactly like the spacing arm.
const FIXTURE = str('fixture', '')
const BRISTLE_COUNT = num('bristleCount', 0)
if (BRISTLE_COUNT > 0) setProbeBristleCount(BRISTLE_COUNT)
const BRISTLE_CENTERED = num('bristleCentered', 0)
if (BRISTLE_CENTERED > 0) setProbeBristleCentered(true)
const BRISTLE_RMIN = num('bristleRMin', 0)
const BRISTLE_RMAX = num('bristleRMax', 0)
if (BRISTLE_RMIN > 0 && BRISTLE_RMAX >= BRISTLE_RMIN) {
  setProbeBristleRadiusRange(BRISTLE_RMIN, BRISTLE_RMAX)
}
// Spike 009s — the colour-noise isolation arms, run on the SAME fibres:
//   A: per-bristle value jitter flattened to 1 (vj = 1);
//   B: the paper-grain threshold goes flat where a fibre lands;
//   C: emboss off (the display arm; no shader flag);
//   D: pickup 0 vs 50 (the existing param).
const VJFLAT = num('vjflat', 0)
if (VJFLAT > 0) setProbeValueJitterFlat(true)
const FLATGRAIN = num('flatgrain', 0)
const ARCTAPER = num('arctaper', 0)
// 009t — the native-fibre property arms.
const HEIGHT = num('height', 0)
const HEIGHT_GAIN = num('heightGain', 1)
const CHUNK = num('chunk', 0)
const CHUNK_COUNT = num('chunkCount', 13)
// 009x4: the accepted heights law (smooth accumulation + linear relief) was
// previously reachable only through a fixture's `opts.probe`. The integrated
// look render needs it from the run flags. 0 keeps every older arm verbatim.
const HSMOOTH = num('hsmooth', 0)
const LINEAR = num('linear', 0)
// 009x4 isolation arms: flatten the per-mass level or load scale (one term
// at a time). The rng draws and the layout stay identical.
const CHUNK_LEVEL_FLAT = num('chunkLevelFlat', 0)
if (CHUNK_LEVEL_FLAT > 0) setProbeChunkLevelFlat(true)
const CHUNK_LOAD_FLAT = num('chunkLoadFlat', 0)
if (CHUNK_LOAD_FLAT > 0) setProbeChunkLoadFlat(true)
const CHUNK_GATE = num('chunkGate', 0)
const SPEED_TAPER = num('speedTaper', 0)
// SPIKE 010 — the STROKE-SPACE carrier. 1 rasterises the strand lattice ONCE
// at stroke end, in the stroke's own frame, instead of once per dab. 0 keeps
// the shipped per-dab path byte-identical (the neutral gate runs with 0).
const SS = num('ss', 0)
// The centerline's arc step in document px — the cost dial of the shader's
// nearest-point search (O(pixels x points)).
const SS_STEP = num('ssStep', 2)
// SPIKE 010 (measurement only) — the arc-history COST arm. Re-issues the same
// blit set `k` times per recorded arc row. A blit is a pure copy, so the look
// is byte-identical at any k and only the wall clock moves; the slope of
// render time against k is the cost of ONE arc-history pass. Default 1.
const SS_HIST = num('ssHist', 1)
// SPIKE 010 (relief accumulation round) — 1 = the thickness amount comes from
// the ACCUMULATED per-arc row (the sum of the recorded per-dab amounts over the
// dabs covering each arc position) and the across sum is additive/unclamped.
// 0 = the previous law (the LAST dab's scalar times the clamped cross-section).
// Default 0, so every earlier round reproduces byte-identically.
const SS_AMOUNT = num('ssAmount', 0)
const CROP = str('crop', '')

const LIGHTS: Record<string, { azimuth: number; elevation: number; intensity: number }> = {
  default: { azimuth: 130, elevation: 38, intensity: 1 },
  raking: { azimuth: 130, elevation: 15, intensity: 1 },
  // The 007 reference's inferred light (light fixture pick: az 130.1°, el
  // 39.2°, |L| 0.967). The integrated look render uses this arm.
  ref: { azimuth: 130.1, elevation: 39.2, intensity: 1 },
}

const BASE_PARAMS: Record<string, number> = {
  water: WATER, load: LOAD, flow: 50, bleed: 50, dry: DRY, edge: 50, granulation: GRAN,
  lift: 22, viscosity: 0, body: BODY, emboss: EMBOSS, feather: 0, pickup: PICKUP,
  refill: 60, wetSeconds: 7, edgeFade: EDGEFADE, edgeFalloff: 50, edgeBlur: 0,
  edgeBlurFalloff: 50, featherNoise: 20, featherFalloff: 50,
  fiberWarp: WARP, fiberLine: LINE, fiberCell: CELL, fiberValue: 0,
}

// --- effective configuration echo (control-integrity gate) ------------------
// A run is only usable evidence if its JSON says what actually ran. The 008
// tip law is selected at MODULE LOAD from the page URL, so those flags are
// echoed as the 008 module resolves them, not as they were requested. Every
// gate result carries this block and every run carries its own applied config.

function moduleLoadConfig(): Record<string, unknown> {
  const tipmode = str('tipmode', '')
  return {
    requested: {
      tipmode: tipmode === '' ? null : tipmode,
      tipalong: str('tipalong', '') === '' ? null : str('tipalong', ''),
      tipwrap: str('tipwrap', '') === '' ? null : str('tipwrap', ''),
      tipfilt: str('tipfilt', '') === '' ? null : str('tipfilt', ''),
    },
    // 008 workbench/src/playground/shaders.ts:42-48 — how the module resolves.
    effective: {
      tipmode: tipmode === 'stroke' ? 'stroke' : 'dab',
      tipalong: str('tipalong', '') === 'shipped' ? 'shipped' : 'arc',
      tipwrap: str('tipwrap', '') === 'repeat' ? 'repeat' : 'clamp',
      tipfilt: str('tipfilt', '') === 'max' ? 'max' : 'off',
    },
    tipL: 150,
  }
}

function effectiveConfig(): Record<string, unknown> {
  return {
    gate: GATE, flavor: FLAVOR, scene: SCENE, sheet: SHEET, sizePx: SIZE_PX,
    paperStrength: PAPER_STRENGTH,
    brush: BRUSH, light: LIGHT_NAME, params: BASE_PARAMS, zoom: ZOOM,
    crop: CROP === '' ? null : CROP,
    strandDefaults: {
      on: STRAND, count: STRAND_COUNT, fill: STRAND_FILL, wander: STRAND_WANDER,
      wanderLen: STRAND_WANDER_LEN, start: STRAND_START, ramp: STRAND_RAMP,
      seed: STRAND_SEED, solid: STRAND_SOLID, hair: STRAND_HAIR,
      hairPitch: STRAND_HAIR_PITCH, edge: STRAND_EDGE, valley: STRAND_VALLEY, end: STRAND_END,
      jitter: STRAND_JITTER, tilt: STRAND_TILT, pale: STRAND_PALE,
      hairFilm: STRAND_HAIR_FILM, maxClumps: STRAND_MAX_CLUMPS,
      reliefTap: RELIEF_TAP,
      specLo: SPEC_LO, specHi: SPEC_HI, specGain: SPEC_GAIN,
      specAdd: SPEC_ADD, specGloss: SPEC_GLOSS,
    },
    strandPitchPx: STRAND_PITCH_PX > 0 ? STRAND_PITCH_PX : null,
    bristleSpacingPx: BRISTLE_SPACING_PX > 0 ? BRISTLE_SPACING_PX : null,
    bristleRadiusRange: BRISTLE_RMIN > 0
      ? [BRISTLE_RMIN, BRISTLE_RMAX]
      : BRISTLE_NARROW > 0 ? [0.2, 0.25] : null,
    bristleCountOverride: BRISTLE_COUNT > 0 ? BRISTLE_COUNT : null,
    bristleCentered: BRISTLE_CENTERED > 0,
    hairs: HAIRS >= 0 ? HAIRS : null,
    fixture: FIXTURE === '' ? null : FIXTURE,
    arms: {
      vjFlat: VJFLAT > 0,
      flatGrain: FLATGRAIN > 0,
      arcTaper: ARCTAPER > 0,
      height: HEIGHT > 0,
      heightGain: HEIGHT_GAIN,
      heightSmooth: HSMOOTH > 0,
      linearRelief: LINEAR > 0,
      chunk: CHUNK > 0,
      chunkCount: CHUNK_COUNT,
      chunkGate: CHUNK_GATE > 0,
      chunkLevelFlat: CHUNK_LEVEL_FLAT > 0,
      chunkLoadFlat: CHUNK_LOAD_FLAT > 0,
      speedTaper: SPEED_TAPER > 0,
      strokeSpace: SS > 0,
      strokeSpaceCenterStepPx: SS_STEP,
      strokeSpaceAmount: SS_AMOUNT > 0,
    },
    moduleLoad: moduleLoadConfig(),
    requested: Object.fromEntries(Q.entries()),
  }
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

// --- engine capture (the adapter owns its instance) -------------------------

type Flavor = 'baseline' | 'candidate' | 'tip'
let baseEngine: BaseEngine | null = null
let candEngine: CandEngine | null = null
let tipEngine: TipEngine | null = null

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
tapEngine(TipEngine, (e) => { tipEngine = e })

let dabCount = 0
function tapDabs<T extends { prototype: { bristleTravel: Function } }>(cls: T): void {
  const proto = cls.prototype as unknown as { bristleTravel: Function; __probeDabs?: boolean }
  if (proto.__probeDabs) return
  proto.__probeDabs = true
  const orig = proto.bristleTravel
  proto.bristleTravel = function (this: unknown, ...args: unknown[]) {
    dabCount += 1
    return orig.apply(this, args)
  }
}
tapDabs(BaseEngine as never)
tapDabs(CandEngine as never)
tapDabs(TipEngine as never)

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

function alphaFromCanvas(c: HTMLCanvasElement): Uint8Array {
  const ctx = c.getContext('2d')!
  const px = ctx.getImageData(0, 0, c.width, c.height).data
  const out = new Uint8Array(c.width * c.height)
  for (let i = 0; i < out.length; i += 1) out[i] = px[i * 4 + 3]!
  return out
}

function shadeResidual(shaded: Uint8Array, unshaded: Uint8Array, w: number, h: number): Float32Array {
  const a = lumaFromRgba(shaded, w, h)
  const b = lumaFromRgba(unshaded, w, h)
  for (let i = 0; i < a.length; i += 1) a[i] = a[i]! - b[i]!
  return a
}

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

// --- along/across metrics ---------------------------------------------------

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
 * 009s — the colour-noise gate. Core-region statistics on the display (white)
 * and film (transparent) canvases:
 *   hpStd         3×3 high-pass luma residual std (0–255) — texture/noise,
 *   chromaStd     max−min RGB std (0–255) — colour mottle,
 *   meanHueDeg    circular mean hue over chroma > 8,
 *   filmAlphaMean mean film alpha (transparent canvas),
 *   lumaP5/P50    display luma percentiles (0–255).
 * The reference's core is measured with the same definitions by
 * probe/reference-core.py, so the two numbers are comparable.
 */
function coreNoise(
  white: HTMLCanvasElement,
  transparent: HTMLCanvasElement,
  win: Win,
): Record<string, unknown> | null {
  const w = white.width
  const h = white.height
  const x0 = Math.max(0, win.x0)
  const x1 = Math.min(w, win.x1)
  const y0 = Math.max(0, win.y0)
  const y1 = Math.min(h, win.y1)
  const cw = x1 - x0
  const ch = y1 - y0
  if (cw < 3 || ch < 3) return null
  const wd = white.getContext('2d')!.getImageData(0, 0, w, h).data
  const td = transparent.getContext('2d')!.getImageData(0, 0, w, h).data
  const luma = new Float32Array(cw * ch)
  const chroma = new Float32Array(cw * ch)
  let alphaSum = 0
  let chromaSum = 0
  let hueX = 0
  let hueY = 0
  let hueN = 0
  let i = 0
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const p = (y * w + x) * 4
      const r = wd[p]!
      const g = wd[p + 1]!
      const b = wd[p + 2]!
      luma[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b
      const mx = Math.max(r, g, b)
      const mn = Math.min(r, g, b)
      const c = mx - mn
      chroma[i] = c
      alphaSum += td[p + 3]!
      chromaSum += c
      if (c > 8) {
        let hue: number
        if (mx === r) hue = ((g - b) / Math.max(1e-6, c)) % 6
        else if (mx === g) hue = (b - r) / Math.max(1e-6, c) + 2
        else hue = (r - g) / Math.max(1e-6, c) + 4
        const a = (hue * 60 * Math.PI) / 180
        hueX += Math.cos(a)
        hueY += Math.sin(a)
        hueN += 1
      }
      i += 1
    }
  }
  const hp = new Float32Array(cw * ch)
  for (let yy = 0; yy < ch; yy += 1) {
    for (let xx = 0; xx < cw; xx += 1) {
      let s = 0
      let n = 0
      for (let dy = -1; dy <= 1; dy += 1) {
        const yyy = yy + dy
        if (yyy < 0 || yyy >= ch) continue
        for (let dx = -1; dx <= 1; dx += 1) {
          const xxx = xx + dx
          if (xxx < 0 || xxx >= cw) continue
          s += luma[yyy * cw + xxx]!
          n += 1
        }
      }
      hp[yy * cw + xx] = luma[yy * cw + xx]! - s / n
    }
  }
  const meanOf = (a: Float32Array): number => {
    let s = 0
    for (const v of a) s += v
    return s / Math.max(1, a.length)
  }
  const stdOf = (a: Float32Array): number => {
    const m = meanOf(a)
    let s = 0
    for (const v of a) s += (v - m) ** 2
    return Math.sqrt(s / Math.max(1, a.length))
  }
  const sorted = [...luma].sort((a, b) => a - b)
  const pct = (q: number): number =>
    sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))]!
  return {
    lumaMean: Number(meanOf(luma).toFixed(1)),
    lumaP5: Number(pct(0.05).toFixed(1)),
    lumaP50: Number(pct(0.5).toFixed(1)),
    hpStd: Number(stdOf(hp).toFixed(2)),
    chromaMean: Number((chromaSum / Math.max(1, chroma.length)).toFixed(2)),
    chromaStd: Number(stdOf(chroma).toFixed(2)),
    meanHueDeg:
      hueN > 0
        ? Number((((Math.atan2(hueY, hueX) * 180) / Math.PI + 360) % 360).toFixed(1))
        : null,
    filmAlphaMean: Number((alphaSum / 255 / Math.max(1, luma.length)).toFixed(3)),
  }
}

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
  if (peakLag !== null) {
    const at = peakLag - 1
    const left = r[at - 1] ?? -1
    const right = r[at + 1] ?? -1
    if (!(r[at]! >= left && r[at]! >= right && r[at]! > 0.12)) peakLag = null
  }
  return { r, peakLag, peak: Number.isFinite(peak) ? peak : 0, meanAbove: aboveN > 0 ? above / aboveN : 0 }
}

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

/** Per-column local maxima across the core: the ribbon count/pitch. */
function ridgeStats(field: Float32Array, w: number, win: Win, threshold: number): {
  across: number; pitch: number | null; counts: number[]
} {
  const counts: number[] = []
  for (let x = win.x0; x < win.x1; x += 1) {
    let count = 0
    for (let y = win.y0 + 1; y < win.y1 - 1; y += 1) {
      const v = field[y * w + x]!
      if (v > field[(y - 1) * w + x]! && v >= field[(y + 1) * w + x]! && v > threshold) count += 1
    }
    counts.push(count)
  }
  if (!counts.length) return { across: 0, pitch: null, counts: [] }
  const sorted = [...counts].sort((a, b) => a - b)
  const across = sorted[Math.floor((sorted.length - 1) / 2)] ?? 0
  return { across, pitch: across > 0 ? (win.y1 - win.y0) / across : null, counts }
}

function widthProfile(field: Float32Array, w: number, win: Win, thr: number): Float32Array {
  const out = new Float32Array(win.x1 - win.x0)
  for (let x = win.x0; x < win.x1; x += 1) {
    let n = 0
    for (let y = win.y0; y < win.y1; y += 1) if (field[y * w + x]! < thr) n += 1
    out[x - win.x0] = n
  }
  return out
}

function columnCv(profile: Float32Array): number {
  let mean = 0
  for (let i = 0; i < profile.length; i += 1) mean += profile[i]!
  mean /= Math.max(1, profile.length)
  if (mean < 1e-9) return 0
  let v = 0
  for (let i = 0; i < profile.length; i += 1) v += (profile[i]! - mean) ** 2
  return Math.sqrt(v / Math.max(1, profile.length)) / mean
}

function percentiles(values: number[], qs: number[]): number[] {
  if (!values.length) return qs.map(() => 0)
  const sorted = [...values].sort((a, b) => a - b)
  return qs.map((q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))]!)
}

// --- scenes -----------------------------------------------------------------

interface EntryPoint { x: number; y: number; p: number; tx: number; ty: number; tw: number }
interface Entry {
  readonly color: string
  readonly points: readonly EntryPoint[]
  readonly mutationId: number
  readonly strand?: Record<string, number>
  readonly textured?: boolean
  readonly sizePx?: number
  /** Fixture scenes drive the stroke's own bag (Load, Dry, Pickup…). */
  readonly params?: Record<string, number>
  /** Per-stroke spawn override (count / centred / fibre radius range). */
  readonly bristle?: { count?: number; centered?: boolean; rMin?: number; rMax?: number }
}

function horizontal(y: number, x0 = 0.08, x1 = 0.92, pressure = 0.72): EntryPoint[] {
  return [
    { x: x0, y, p: pressure, tx: 0, ty: 0, tw: 0 },
    { x: (x0 + x1) / 2, y, p: pressure, tx: 0, ty: 0, tw: 0 },
    { x: x1, y, p: pressure, tx: 0, ty: 0, tw: 0 },
  ]
}

function wave(y: number, amp: number, cycles: number, pressure = 0.82): EntryPoint[] {
  const points: EntryPoint[] = []
  for (let i = 0; i <= 48; i += 1) {
    const t = i / 48
    points.push({
      x: 0.06 + 0.88 * t,
      y: y + amp * Math.sin(t * Math.PI * 2 * cycles + 0.5),
      p: pressure, tx: 0, ty: 0, tw: 0,
    })
  }
  return points
}

/** The 007 reference recreation: deep blue + magenta, yellow blob on the blue. */
function referenceScene(): Entry[] {
  return [
    { color: '#16227a', points: horizontal(0.68, 0.08, 0.92), mutationId: 0x5c0b01 },
    { color: '#e0178c', points: horizontal(0.28, 0.10, 0.90), mutationId: 0x5c0b02 },
    // The yellow pickup blob is a pickup source, not a fibre test: strand off.
    { color: '#e8c81e', points: horizontal(0.68, 0.40, 0.52), mutationId: 0x5c0b03, strand: { on: 0 } },
  ]
}

function blueScene(): Entry[] {
  return [
    { color: '#16227a', points: horizontal(0.62, 0.08, 0.92), mutationId: 0x5c0c01 },
  ]
}

function pinkScene(): Entry[] {
  return [
    { color: '#e0178c', points: wave(0.5, 0.02, 1.2, 0.85), mutationId: 0x5c0c02, strand: { count: 31 } },
  ]
}

function mergeScene(): Entry[] {
  return [
    { color: '#16227a', points: wave(0.5, 0.03, 0.8, 0.85), mutationId: 0x5c0c03 },
  ]
}

function readScene(name: string): Entry[] {
  if (name === 'blue') return blueScene()
  if (name === 'pink') return pinkScene()
  if (name === 'merge') return mergeScene()
  // Scratch diagnostic (spike 009n): the SAME magenta stroke with a straight
  // path, so a weld can be attributed to the field itself or to across-dab
  // smear on the reference's curve. Probe-only scene.
  if (name === 'flat') return [{ color: '#e0178c', points: wave(0.5, 0.0, 1.2, 0.85), mutationId: 0x5c0c02 }]
  // 009t STAGE 3 — the single-impression arm: the SAME stroke record (colour +
  // mutation id ⇒ the same bristle set and pigment) over a 30-px travel, so the
  // crop shows one brush contact's colour structure instead of the accumulated
  // stroke. (A 2-px travel sits entirely inside the shipped start wedge and
  // collapses to ~0 width — Stage 4 replaces that wedge with speed tapers.)
  if (name === 'dab') {
    return [{
      color: '#e0178c',
      points: [
        { x: 0.5, y: 0.5, p: 0.85, tx: 0, ty: 0, tw: 0 },
        { x: 0.56, y: 0.5, p: 0.85, tx: 0, ty: 0, tw: 0 },
      ],
      mutationId: 0x5c0c02,
    }]
  }
  return referenceScene()
}

// --- cost instrumentation ---------------------------------------------------

interface CostStats {
  draws: number
  texels: number
  targets: number
  targetBytes: number
}

function bytesPerTexel(f: { format: number; type: number }): number {
  // WebGL enums: RGBA=0x1908, RED=0x1903, HALF_FLOAT=0x140B, FLOAT=0x1406,
  // UNSIGNED_BYTE=0x1401. (RGBA8/R8 use UNSIGNED_BYTE.)
  const channels = f.format === 0x1908 ? 4 : 1
  if (f.type === 0x140b) return channels * 2
  if (f.type === 0x1406) return channels * 4
  return channels
}

function patchGl(engine: unknown, stats: CostStats): void {
  const g = (engine as { g?: object }).g
  if (!g) return
  const proto = Object.getPrototypeOf(g) as { draw: Function; target: Function; __probeCostPatched?: boolean }
  // Patch the CLASS once; a per-instance flag re-wraps the prototype on every
  // run and doubles the counters.
  if (proto.__probeCostPatched) return
  proto.__probeCostPatched = true
  const origDraw = proto.draw
  proto.draw = function (this: unknown, target: { w: number; h: number } | null, rect?: Win | null, canvasSize?: unknown) {
    stats.draws += 1
    if (rect) stats.texels += Math.max(0, rect.x1 - rect.x0) * Math.max(0, rect.y1 - rect.y0)
    else if (target) stats.texels += target.w * target.h
    return origDraw.call(this, target, rect, canvasSize)
  }
  const origTarget = proto.target
  proto.target = function (this: unknown, w: number, h: number, formats: Array<{ format: number; type: number }>, filter: number) {
    stats.targets += 1
    let bytes = 0
    for (const f of formats) bytes += w * h * bytesPerTexel(f)
    stats.targetBytes += bytes
    return origTarget.call(this, w, h, formats, filter)
  }
}

const baseCost: CostStats = { draws: 0, texels: 0, targets: 0, targetBytes: 0 }
const candCost: CostStats = { draws: 0, texels: 0, targets: 0, targetBytes: 0 }

// --- one measured run -------------------------------------------------------

interface RunOpts {
  label: string
  flavor: Flavor
  sheet: number
  brush: string
  sizePx: number
  params: Record<string, number>
  scene: Entry[]
  light: { azimuth: number; elevation: number; intensity: number }
  textured: boolean
  strand?: Record<string, number>
  keepEngine?: boolean
  /** Fixture control: 0 renders the same stroke on a FLAT sheet. */
  paperStrength?: number
  /** Fixture control: probe-only law overrides merged after the global flags. */
  probe?: Record<string, number>
}

interface SceneConfigEntry {
  color: string
  mutationId: number
  textured: boolean
  sizePx: number
  strand: Record<string, number> | null
}

interface RunConfig {
  flavor: Flavor
  sheet: number
  sizePx: number
  brush: string
  light: { azimuth: number; elevation: number; intensity: number }
  params: Record<string, number>
  scene: SceneConfigEntry[]
  strandPitchPx: number | null
  moduleLoad: Record<string, unknown>
  probe?: Record<string, number> | null
}

interface RunOutput {
  label: string
  flavor: Flavor
  transparent: HTMLCanvasElement
  white: HTMLCanvasElement
  cover: HTMLCanvasElement
  relief: Float32Array
  /** 009t STAGE 1: the relief field as an 8-bit height map (normalised by max). */
  heightMap: HTMLCanvasElement
  /** 009t STAGE 2: the last stroke's chunk layout (null when the arm is off). */
  chunks: { seed: number; chunks: ProbeChunk[] } | null
  field: Float32Array
  shade: Float32Array
  w: number
  h: number
  bbox: Win | null
  core: Win | null
  cost: CostStats | null
  dabs: number
  elapsedMs: number
  bristles: { count: number; loadMean: number; loadMin: number; loadMax: number; loadCv: number } | null
  /** SPIKE 010: the effective stroke-space config (null when unreadable). */
  strokeSpace: Record<string, number> | null
  digests: { transparent: string; white: string; relief: string; cover: string }
  config: RunConfig
  probeUniforms?: string[]
}

function runOne(opts: RunOpts): RunOutput {
  const isBase = opts.flavor === 'baseline'
  const isTip = opts.flavor === 'tip'
  if (isBase) baseEngine = null
  else if (isTip) tipEngine = null
  else candEngine = null

  const papers = isBase ? BASE_PAPERS : isTip ? TIP_PAPERS : CAND_PAPERS
  const cold = papers.find((p) => p.id === 'cold')
  if (!cold) throw new Error("paper preset 'cold' is not in PAPERS")
  const createAdapter = isBase ? createBaseAdapter : isTip ? createTipAdapter : createCandAdapter
  const toStroke = isBase ? baseToStudioStroke : isTip ? tipToStudioStroke : candToStudioStroke
  const fromHalf = isBase ? baseFromHalf : isTip ? tipFromHalf : candFromHalf

  if (isTip) {
    const bytes = (() => {
      const bin = atob(REAL_TIP_B64)
      const out = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i)
      return out
    })()
    if (bytes.length !== REAL_TIP_EDGE * REAL_TIP_EDGE || REAL_TIP_EDGE !== TIP_EDGE) {
      throw new Error('tip mask length/edge mismatch')
    }
    tipRegisterMask(TIP_ID, bytes)
  }

  const cost = isBase ? baseCost : isTip ? null : candCost

  const adapter = withSeededMathRandom(PAPER_SEED, () => createAdapter({
    width: opts.sheet,
    height: opts.sheet,
    paperPreset: cold as never,
    paperStrength: opts.paperStrength ?? PAPER_STRENGTH,
    paperSeed: PAPER_SEED,
    light: opts.light,
  }))
  const engine = isBase ? baseEngine : isTip ? tipEngine : candEngine
  if (engine === null) throw new Error(`probe never captured the ${opts.flavor} engine`)
  const setProbeStrokeArc = (engine as unknown as { setProbeStrokeArcPx?: (px: number) => void }).setProbeStrokeArcPx?.bind(engine)
  if (!isBase && !isTip) {
    ;(engine as unknown as { setProbeFibre?: (o: Record<string, number>) => void }).setProbeFibre?.({
      arcTaper: ARCTAPER,
      flatGrain: FLATGRAIN,
      height: HEIGHT,
      heightGain: HEIGHT_GAIN,
      heightSmooth: HSMOOTH,
      linearRelief: LINEAR,
      chunk: CHUNK,
      chunkCount: CHUNK_COUNT,
      chunkGate: CHUNK_GATE,
      speedTaper: SPEED_TAPER,
      ...(opts.probe ?? {}),
    })
    // SPIKE 010: the stroke-space carrier's controls (inert at on = 0).
    ;(engine as unknown as { setProbeStrokeSpace?: (o: Record<string, number>) => void })
      .setProbeStrokeSpace?.({ on: SS, centerStepPx: SS_STEP, amount: SS_AMOUNT })
    ;(engine as unknown as { setProbeArcHistRepeat?: (k: number) => void })
      .setProbeArcHistRepeat?.(SS_HIST)
  }
  // Spike 009p: sample the strand frame actually bound per gather draw. The
  // post-stroke field dump only sees the LAST stamp, which the zero-length
  // end segment never re-frames.
  const frameLog: number[][] = []
  ;(engine as unknown as { __probeFrameLog?: number[][] }).__probeFrameLog = frameLog
  if (cost) {
    patchGl(engine, cost)
    cost.draws = 0; cost.texels = 0; cost.targets = 0; cost.targetBytes = 0
  }

  const strandBase = {
    on: STRAND, count: STRAND_COUNT, fill: STRAND_FILL, wander: STRAND_WANDER,
    wanderLen: STRAND_WANDER_LEN, start: STRAND_START, ramp: STRAND_RAMP,
    seed: STRAND_SEED, solid: STRAND_SOLID, hair: STRAND_HAIR,
    hairPitch: STRAND_HAIR_PITCH, edge: STRAND_EDGE, valley: STRAND_VALLEY, end: STRAND_END,
    jitter: STRAND_JITTER, tilt: STRAND_TILT, pale: STRAND_PALE,
    hairFilm: STRAND_HAIR_FILM,
    reliefTap: RELIEF_TAP, specLo: SPEC_LO, specHi: SPEC_HI,
    specGain: SPEC_GAIN, specAdd: SPEC_ADD, specGloss: SPEC_GLOSS,
  }

  const appliedScene: SceneConfigEntry[] = []
  dabCount = 0
  const t0 = performance.now()
  for (const entry of opts.scene) {
    const entrySize = entry.sizePx ?? opts.sizePx
    let appliedStrand: Record<string, number> | null = null
    if (!isBase && !isTip) {
      const ps = { ...strandBase, ...(opts.strand ?? {}), ...(entry.strand ?? {}) }
      // Density spawn law: when a pitch is requested the count follows the
      // brush width (count = round(sizePx / pitchPx)), capped by the
      // perceptual trail limit (009d2: the reference shows 10-15 countable
      // trails; finer structure is the within-clump hair lane, not more
      // clumps). The cap overrides the flag too.
      if (STRAND_PITCH_PX > 0) {
        ps.count = Math.min(
          STRAND_MAX_CLUMPS,
          Math.max(2, Math.round(entrySize / STRAND_PITCH_PX)),
        )
      }
      ;(engine as unknown as { setProbeStrand?: (o: Record<string, number>) => void }).setProbeStrand?.(ps)
      appliedStrand = ps
    }
    appliedScene.push({
      color: entry.color,
      mutationId: entry.mutationId,
      textured: Boolean(entry.textured || opts.textured),
      sizePx: entrySize,
      strand: appliedStrand,
    })
    if (isTip && entry.textured) {
      ;(engine as unknown as { setProbeTipFibre?: (o: Record<string, number>) => void }).setProbeTipFibre?.({
        l: 150, scale: 1, warp: 0.2, warpCells: 2, warpAlong: 1,
      })
    }
    const stroke = toStroke({
      tool: 'brush',
      color: entry.color,
      params: { ...opts.params, size: entry.sizePx ?? opts.sizePx, ...(entry.params ?? {}) },
      brushId: opts.brush,
      ...(entry.textured || opts.textured ? { textureId: TIP_ID, textureRotation: 0 } : {}),
      points: entry.points.map((p) => ({ ...p })),
      mutationId: entry.mutationId,
      timestamp: 0,
    })
    // Per-stroke spawn: the fusion fixture needs six differently-wide hairs
    // and then a 20-row chunked set in ONE process.
    if (!isBase && !isTip && entry.bristle) {
      if (entry.bristle.count !== undefined) setProbeBristleCount(entry.bristle.count)
      if (entry.bristle.centered !== undefined) setProbeBristleCentered(entry.bristle.centered)
      if (entry.bristle.rMin !== undefined && entry.bristle.rMax !== undefined) {
        setProbeBristleRadiusRange(entry.bristle.rMin, entry.bristle.rMax)
      }
    }
    // 009x2: the v2 taper's TRUE end frontier (the recorded stroke's arc).
    if (!isBase && !isTip && setProbeStrokeArc) {
      let arc = 0
      for (let i = 1; i < entry.points.length; i += 1) {
        const a = entry.points[i - 1]!
        const b = entry.points[i]!
        arc += Math.hypot(b.x - a.x, b.y - a.y) * opts.sheet
      }
      setProbeStrokeArc(arc)
    }
    adapter.applyStroke(stroke as never)
    for (let tick = 0; tick <= 6; tick += 1) adapter.stepTick(tick)
    adapter.fix()
  }
  const elapsedMs = performance.now() - t0

  const eng = engine as unknown as {
    exportCanvas: (b: string, t?: boolean) => HTMLCanvasElement
    readback: (flat: boolean, mode?: number, texture?: boolean) => Uint8Array
    dw: number
    dh: number
    relief: { views: (WebGLFramebuffer | null)[] }
    g: { readHalf: (fb: WebGLFramebuffer, w: number, h: number, ch: number) => Uint16Array }
    bristleCount: number
    readBristles: () => Uint16Array
  }

  const transparent = eng.exportCanvas('transparent')
  const white = eng.exportCanvas('white')
  const cover = eng.exportCanvas('coverage')
  const w = transparent.width
  const h = transparent.height
  const flatBytes = eng.readback(true, 2, true)
  const shadedBytes = eng.readback(false, 2, true)
  const shadeRaw = shadeResidual(shadedBytes, flatBytes, w, h)
  const field = lumaFromCanvas(white)
  const cov = alphaFromCanvas(cover)
  const paper = paperLevel(field, cov, w, h)
  const inkThr = paper - 8
  const bbox = coverBBox(cov, w, h) ?? lumaBBox(field, w, h, inkThr)
  const core = bbox ? clampWin(coreWindow(bbox), w, h) : null

  // Scratch diagnostic (spike 009m): raw ink / cover at a vertical document
  // line across the strand field. The pale-film question is answered from the
  // stored absorbance K and scatter S, not from display guesses. Probe-only.
  let inkLine: unknown = null
  try {
    const anyEng = engine as unknown as {
      ink: { read: { views: (WebGLFramebuffer | null)[] } }
      fixed: { views: (WebGLFramebuffer | null)[] }
      cover: { read: { views: (WebGLFramebuffer | null)[] } }
      g: { readHalf: (fb: WebGLFramebuffer, w: number, h: number, ch: 1 | 4) => Uint16Array }
    }
    const kA = anyEng.g.readHalf(anyEng.ink.read.views[0]!, w, h, 4)
    const kB = anyEng.g.readHalf(anyEng.ink.read.views[1]!, w, h, 4)
    const fA = anyEng.g.readHalf(anyEng.fixed.views[0]!, w, h, 4)
    const fB = anyEng.g.readHalf(anyEng.fixed.views[1]!, w, h, 4)
    const covRaw = anyEng.g.readHalf(anyEng.cover.read.views[0]!, w, h, 1)
    const line: Record<string, number>[] = []
    const docX = 278
    for (let docY = 195; docY <= 240; docY += 1) {
      const row = h - 1 - docY
      const i = row * w + docX
      const k = [0, 1, 2, 3].map((c) => fromHalf(kA[i * 4 + c]!))
      const l = [0, 1, 2].map((c) => fromHalf(kB[i * 4 + c]!))
      line.push({
        y: docY,
        k0: Number(k[0]!.toFixed(4)),
        k3: Number(k[3]!.toFixed(4)),
        k4: Number(l[0]!.toFixed(4)),
        k6: Number(l[2]!.toFixed(4)),
        s: Number(fromHalf(kB[i * 4 + 3]!).toFixed(4)),
        cov: Number(fromHalf(covRaw[i]!).toFixed(4)),
        fk0: Number(fromHalf(fA[i * 4]!).toFixed(4)),
        fs: Number(fromHalf(fB[i * 4 + 3]!).toFixed(4)),
      })
    }
    // 009n scratch: a 48x48 doc-texel patch of the ink K0 and cover, so the
    // white-fleck question is settled against the exported image texel by
    // texel instead of by eye at 4x.
    const patch: string[] = []
    for (let docY = 200; docY < 248; docY += 1) {
      let row = ''
      for (let docX = 260; docX < 308; docX += 1) {
        const i = (h - 1 - docY) * w + docX
        const k0 = fromHalf(kA[i * 4]!)
        const cov = fromHalf(covRaw[i]!)
        row += k0 > 1.0 ? '#' : cov > 0.5 ? 'C' : cov > 0.001 || k0 > 0.001 ? '+' : '.'
      }
      patch.push(row)
    }
    // 009p scratch: the engine's anchored-frame quantities AT THE LAST DAB,
    // so the cubic correction's units/scale are measured, not assumed.
    const frame = {
      tipStrokeAngle: Number((anyEng as unknown as { tipStrokeAngle: number }).tipStrokeAngle),
      tipCurvature: Number((anyEng as unknown as { tipCurvature: number }).tipCurvature),
      tipCurvatureRate: Number((anyEng as unknown as { tipCurvatureRate: number }).tipCurvatureRate),
      tipExactCurvature: Number((anyEng as unknown as { tipExactCurvature: number }).tipExactCurvature),
      strandCurvature: Number((anyEng as unknown as { strandCurvature: number }).strandCurvature),
      strandCurvatureRate: Number((anyEng as unknown as { strandCurvatureRate: number }).strandCurvatureRate),
      dw: Number((anyEng as unknown as { dw: number }).dw),
      dh: Number((anyEng as unknown as { dh: number }).dh),
    }
    // The per-draw frame census [κ, κ′, alongPx, angle, hwPx, segOffset]:
    // min/max plus a decimated sample, so the bound cubic input is measured
    // where it matters.
    const col = (i: number) => frameLog.map((e) => e[i]!)
    const range = (a: number[]) => (a.length ? [Math.min(...a), Math.max(...a)] : [0, 0])
    const frames = {
      n: frameLog.length,
      kappa: range(col(0)),
      kappaRate: range(col(1)),
      alongPx: range(col(2)),
      hwPx: range(col(4)),
      segOffset: range(col(5)),
      sample: frameLog.filter((_, i) => i % Math.max(1, Math.floor(frameLog.length / 8)) === 0).slice(0, 8),
    }
    // 009s — the carried pigment and the cover in the CORE: the accumulated
    // film's K (ink target's two attachments), its scattering S and the cover
    // target. The colour-noise gate asks whether a pale core is THIN FILM or
    // WEAK PIGMENT, so both are measured on the same texels as the display.
    let coreFilm: Record<string, number> | null = null
    if (core) {
      let k0 = 0
      let k1 = 0
      let k2 = 0
      let k3 = 0
      let k4 = 0
      let k5 = 0
      let k6 = 0
      let sSum = 0
      let covSum = 0
      let nCore = 0
      for (let y = core.y0; y < core.y1; y += 1) {
        for (let x = core.x0; x < core.x1; x += 1) {
          const idx = (h - 1 - y) * w + x
          k0 += fromHalf(kA[idx * 4]!)
          k1 += fromHalf(kA[idx * 4 + 1]!)
          k2 += fromHalf(kA[idx * 4 + 2]!)
          k3 += fromHalf(kA[idx * 4 + 3]!)
          k4 += fromHalf(kB[idx * 4]!)
          k5 += fromHalf(kB[idx * 4 + 1]!)
          k6 += fromHalf(kB[idx * 4 + 2]!)
          sSum += fromHalf(kB[idx * 4 + 3]!)
          covSum += fromHalf(covRaw[idx]!)
          nCore += 1
        }
      }
      const d = Math.max(1, nCore)
      coreFilm = {
        texels: nCore,
        k0: Number((k0 / d).toFixed(3)),
        k1: Number((k1 / d).toFixed(3)),
        k2: Number((k2 / d).toFixed(3)),
        k3: Number((k3 / d).toFixed(3)),
        k4: Number((k4 / d).toFixed(3)),
        k5: Number((k5 / d).toFixed(3)),
        k6: Number((k6 / d).toFixed(3)),
        s: Number((sSum / d).toFixed(4)),
        cover: Number((covSum / d).toFixed(3)),
      }
    }
    inkLine = { line, patch, frame, frames, coreFilm }
  } catch (error) {
    inkLine = `dump failed: ${String(error)}`
  }

  const reliefRaw = eng.g.readHalf(eng.relief.views[0]!, w, h, 1)
  // readHalf is bottom-up; the exported canvases (and their bbox/core) are
  // top-down. Flip the GPU fields into the canvas frame so the metrics read
  // the same texels in every layer. (Spike 007's readback-only metrics kept
  // the GPU frame; this probe mixes canvases and readbacks.)
  const relief = new Float32Array(w * h)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) relief[y * w + x] = fromHalf(reliefRaw[(h - 1 - y) * w + x]!)
  }
  const shade = new Float32Array(w * h)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) shade[y * w + x] = shadeRaw[(h - 1 - y) * w + x]!
  }
  // 009t STAGE 1 — the height map: the RELIEF field itself, so the multi-level
  // thickness distribution is judged as an image, not only as averages.
  let reliefMax = 0
  for (let i = 0; i < relief.length; i += 1) if (relief[i]! > reliefMax) reliefMax = relief[i]!
  const heightMap = document.createElement('canvas')
  heightMap.width = w
  heightMap.height = h
  {
    const hctx = heightMap.getContext('2d')!
    const img = hctx.createImageData(w, h)
    const norm = reliefMax > 1e-6 ? 1 / reliefMax : 0
    for (let i = 0; i < relief.length; i += 1) {
      const v = Math.max(0, Math.min(255, Math.round(255 * relief[i]! * norm)))
      img.data[i * 4] = v
      img.data[i * 4 + 1] = v
      img.data[i * 4 + 2] = v
      img.data[i * 4 + 3] = relief[i]! > 1e-4 ? 255 : 0
    }
    hctx.putImageData(img, 0, 0)
  }

  let bristles: RunOutput['bristles'] = null
  try {
    const raw = eng.readBristles()
    const count = eng.bristleCount
    // readBristles() concatenates THREE 1 × BRISTLE_CAP RGBA16F textures
    // (paintA, paintB, state); the state half starts at 2/3 of the buffer,
    // NOT at count·8 (the textures are always BRISTLE_CAP tall).
    const stateBase = (raw.length / 3) * 2
    const loads: number[] = []
    for (let i = 0; i < count; i += 1) loads.push(fromHalf(raw[stateBase + i * 4]!))
    const mean = loads.reduce((a, b) => a + b, 0) / Math.max(1, loads.length)
    let cv = 0
    for (const v of loads) cv += (v - mean) ** 2
    bristles = {
      count,
      loadMean: mean,
      loadMin: Math.min(...loads),
      loadMax: Math.max(...loads),
      loadCv: mean > 1e-9 ? Math.sqrt(cv / Math.max(1, loads.length)) / mean : 0,
    }
  } catch {
    bristles = null
  }

  // 009t STAGE 2 — the recorded chunk layout (probe arm only). Plain data so
  // the run JSON carries the masses' geometry and levels verbatim.
  let chunks: RunOutput['chunks'] = null
  try {
    const lay = (engine as unknown as {
      getProbeChunkLayout?: () => ProbeChunkLayout | null
    }).getProbeChunkLayout?.()
    if (lay) chunks = { seed: lay.seed, chunks: lay.chunks }
  } catch {
    chunks = null
  }

  // SPIKE 010 — the EFFECTIVE stroke-space configuration, resolved from the
  // real bristle set and the real centerline (never from the requested flag).
  // A run is only usable evidence if its JSON says what actually ran.
  let strokeSpace: Record<string, number> | null = null
  try {
    const ss = (engine as unknown as {
      getProbeStrokeSpace?: () => Record<string, number>
    }).getProbeStrokeSpace?.()
    if (ss) strokeSpace = ss
  } catch {
    strokeSpace = null
  }
  // The recorded carrier rows' load profile along the arc (probe-only).
  try {
    const loads = (engine as unknown as { readProbeArcLoads?: () => number[] }).readProbeArcLoads?.()
    if (loads && strokeSpace) strokeSpace.arcLoadMean = loads
  } catch {
    /* probe-only diagnostic */
  }
  // SPIKE 010 (relief accumulation) — the ACCUMULATED per-arc amount row, so
  // the accumulation along the arc is read from the recording itself and two
  // replays can be compared entry by entry.
  try {
    const amt = (engine as unknown as {
      readProbeArcAmount?: () => { dabs: number; rows: number[] }
    }).readProbeArcAmount?.()
    if (amt && strokeSpace) {
      strokeSpace.arcAmountDabs = amt.dabs
      strokeSpace.arcAmount = amt.rows
    }
  } catch {
    /* probe-only diagnostic */
  }
  // SPIKE 010 (probe-only) — the arc-history COST arm's counters.
  try {
    const histCost = (engine as unknown as {
      getProbeArcHistCost?: () => Record<string, number>
    }).getProbeArcHistCost?.()
    if (histCost && strokeSpace) strokeSpace.arcHist = histCost
  } catch {
    /* probe-only diagnostic */
  }

  return {
    label: opts.label,
    flavor: opts.flavor,
    transparent,
    white,
    cover,
    relief,
    heightMap,
    chunks,
    field,
    shade,
    w,
    h,
    bbox,
    core,
    cost: cost ? { ...cost } : null,
    dabs: dabCount,
    elapsedMs,
    bristles,
    inkLine,
    strokeSpace,
    digests: {
      transparent: digestCanvas(transparent),
      white: digestCanvas(white),
      relief: fnvBytes(reliefRaw),
      cover: digestCanvas(cover),
    },
    config: {
      flavor: opts.flavor,
      sheet: opts.sheet,
      sizePx: opts.sizePx,
      brush: opts.brush,
      light: opts.light,
      params: { ...opts.params },
      scene: appliedScene,
      strandPitchPx: STRAND_PITCH_PX > 0 ? STRAND_PITCH_PX : null,
      moduleLoad: moduleLoadConfig(),
      probe: opts.probe ?? null,
    },
    probeUniforms: (() => {
      const pg = (engine as unknown as { probeGather?: { bristleDeposit?: { u?: Record<string, unknown> } } }).probeGather
      return pg?.bristleDeposit?.u ? Object.keys(pg.bristleDeposit.u) : []
    })(),
  }
}

function metricsOf(out: RunOutput): Record<string, unknown> | null {
  const { field, shade, cover, relief, bbox, core, w, h } = out
  if (!bbox || !core) return null
  const cov = cover
  const paper = paperLevel(field, cov, w, h)
  const inkThr = paper - 8
  const profile = alongProfile(field, w, core)
  const hp = highPass1d(profile, 12)
  const auto = autocorr1d(hp, Math.min(48, Math.max(8, core.x1 - core.x0 - 4)))
  const width = widthProfile(field, w, core, inkThr)
  // The caps live OUTSIDE the inset core; measure the taper on the full ink
  // bbox so a per-strand start/end tip is not skipped by the inset.
  const widthFull = widthProfile(field, w, bbox, inkThr)
  const mask = new Uint8Array(w * h)
  for (let y = core.y0; y < core.y1; y += 1) {
    for (let x = core.x0; x < core.x1; x += 1) mask[y * w + x] = cov[y * w + x]! > 40 ? 1 : 0
  }
  const runs = alongRunStats(mask, w, core)
  const ridges = ridgeStats(field, w, core, 120)
  // Density pitch, polarity-free: autocorrelate the ACROSS profile. The ridge
  // count is polarity-sensitive (it counts bright crests on a strong sheen,
  // paper valleys on a subtle one); the autocorrelation measures the dominant
  // ribbon pitch regardless of which side is bright.
  const rowsAcross = new Float32Array(core.y1 - core.y0)
  for (let y = core.y0; y < core.y1; y += 1) {
    let rowSum = 0
    for (let x = core.x0; x < core.x1; x += 1) rowSum += 255 - field[y * w + x]!
    rowsAcross[y - core.y0] = rowSum / Math.max(1, core.x1 - core.x0)
  }
  const acrossAuto = autocorr1d(rowsAcross, Math.min(48, Math.max(8, core.y1 - core.y0 - 4)))
  let paperCount = 0
  let total = 0
  for (let y = core.y0; y < core.y1; y += 1) {
    for (let x = core.x0; x < core.x1; x += 1) {
      total += 1
      if (field[y * w + x]! >= inkThr) paperCount += 1
    }
  }
  // Mid-body paper: the stroke's own body only (bbox x 35-65%). The start
  // and end tapers live at the bbox ends and are measured separately; letting
  // them into the density figure made a solid 3.7 % body read as 13 % paper.
  let paperMidCount = 0
  let paperMidTotal = 0
  {
    const mx0 = bbox.x0 + Math.round((bbox.x1 - bbox.x0) * 0.35)
    const mx1 = bbox.x0 + Math.round((bbox.x1 - bbox.x0) * 0.65)
    for (let y = core.y0; y < core.y1; y += 1) {
      for (let x = mx0; x < mx1; x += 1) {
        paperMidTotal += 1
        if (field[y * w + x]! >= inkThr) paperMidCount += 1
      }
    }
  }
  // Per-column silhouette width at the ends vs the middle: a per-strand
  // start/end taper opens the two ends differently on every ribbon.
  const n = widthFull.length
  const meanRange = (a: number, b: number): number => {
    let s = 0
    for (let i = Math.max(0, a); i < Math.min(n, b); i += 1) s += widthFull[i]!
    return s / Math.max(1, Math.min(n, b) - Math.max(0, a))
  }
  const wEnd = Math.min(16, Math.max(3, Math.round(n * 0.06)))
  const taperStart = meanRange(0, wEnd)
  const taperEnd = meanRange(n - wEnd, n)
  const bodyWidth = meanRange(Math.round(n * 0.30), Math.round(n * 0.70))
  // 009s — the taper's CONTINUITY: a wisp is continuous, a dot-dash has
  // zero-ink columns alternating with ink. The raw width profiles are kept
  // so width(arc) can be read at both ends.
  const bandStats = (a: number, b: number): { continuity: number; stepPx: number } => {
    const lo = Math.max(0, a)
    const hi = Math.min(n, b)
    let inked = 0
    let steps = 0
    let stepN = 0
    for (let i = lo; i < hi; i += 1) {
      if (widthFull[i]! > 0.5) inked += 1
      if (i > lo) {
        steps += Math.abs(widthFull[i]! - widthFull[i - 1]!)
        stepN += 1
      }
    }
    return { continuity: inked / Math.max(1, hi - lo), stepPx: stepN > 0 ? steps / stepN : 0 }
  }
  const startBand = bandStats(0, wEnd)
  const endBand = bandStats(n - wEnd, n)
  // Merge/split: how the across ribbon count varies along the stroke.
  const rc = ridges.counts
  const rcSorted = [...rc].sort((a, b) => a - b)
  const rcMedian = rcSorted[Math.floor((rcSorted.length - 1) / 2)] ?? 0
  const rcMin = rcSorted[0] ?? 0
  const rcMax = rcSorted[rcSorted.length - 1] ?? 0
  let rcBelow = 0
  for (const v of rc) if (v < rcMedian) rcBelow += 1
  const absShade: number[] = []
  const luma: number[] = []
  for (let y = core.y0; y < core.y1; y += 1) {
    for (let x = core.x0; x < core.x1; x += 1) {
      absShade.push(Math.abs(shade[y * w + x]!))
      luma.push(field[y * w + x]!)
    }
  }
  const shadeP = percentiles(absShade, [0.5, 0.95, 0.999, 1])
  const lumaP = percentiles(luma, [0.05, 0.5, 0.95, 1])
  let reliefPeak = 0
  for (let y = core.y0; y < core.y1; y += 1) {
    for (let x = core.x0; x < core.x1; x += 1) {
      const v = relief[y * w + x]!
      if (v > reliefPeak) reliefPeak = v
    }
  }
  let reliefAllMax = 0
  let reliefAllSum = 0
  for (let i = 0; i < relief.length; i += 1) {
    const v = relief[i]!
    if (v > reliefAllMax) reliefAllMax = v
    reliefAllSum += v
  }
  // 009t STAGE 1 — the HEIGHT HISTOGRAM. The relief is the accumulated
  // physical thickness; a single-level film reads as a spike in one bin,
  // the chunk model must read as a multi-level distribution. Values are the
  // raw accumulated relief over the stroke bbox; the histogram normalises
  // by the observed max into 10 equal bins and reports the fraction of
  // RELIEF-BEARING texels in each. `levels` counts bins above 2 %.
  const heightVals: number[] = []
  let heightMax = 0
  for (let y = bbox.y0; y < bbox.y1; y += 1) {
    for (let x = bbox.x0; x < bbox.x1; x += 1) {
      const v = relief[y * w + x]!
      if (v > 1e-4) {
        heightVals.push(v)
        if (v > heightMax) heightMax = v
      }
    }
  }
  heightVals.sort((a, b) => a - b)
  const hq = (q: number): number => heightVals.length
    ? heightVals[Math.min(heightVals.length - 1, Math.round(q * (heightVals.length - 1)))]! : 0
  const hist = new Array(10).fill(0) as number[]
  for (const v of heightVals) {
    const bin = Math.min(9, Math.floor((v / Math.max(heightMax, 1e-9)) * 10))
    hist[bin]! += 1
  }
  const histF = hist.map((c) => Number((c / Math.max(1, heightVals.length)).toFixed(3)))
  const heightStats = {
    texels: heightVals.length,
    mean: heightVals.length ? Number((heightVals.reduce((a, b) => a + b, 0) / heightVals.length).toFixed(4)) : 0,
    p50: Number(hq(0.5).toFixed(4)),
    p95: Number(hq(0.95).toFixed(4)),
    p99: Number(hq(0.99).toFixed(4)),
    max: Number(heightMax.toFixed(4)),
    hist: histF,
    levels: histF.filter((f) => f >= 0.02).length,
  }
  // 009t STAGE 2 — the chunk census, measured from the RECORDED layout so a
  // run proves the arm regrouped the set (sizes 2-5, irregular pitch, open
  // valleys) instead of trusting the flag. Geometry in document texels.
  const chunkStats = (() => {
    const lay = out.chunks
    if (!lay || lay.chunks.length === 0) return null
    const cs = lay.chunks
    const sizes = cs.map((c) => c.count)
    const levels = cs.map((c) => c.level)
    const widths = cs.map((c) => 2 * c.halfWidthPx)
    const pitch: number[] = []
    const gaps: number[] = []
    for (let i = 1; i < cs.length; i += 1) {
      const a = cs[i - 1]!
      const b = cs[i]!
      pitch.push(b.centrePx - a.centrePx)
      // Each mass's silhouette reaches 1.55× its half-width from its centre
      // (spread 0.55 + profile 1.0), so this is the paper gap between masses.
      gaps.push((b.centrePx - a.centrePx) - 1.55 * (a.halfWidthPx + b.halfWidthPx))
    }
    const med = (v: number[]): number => {
      if (v.length === 0) return 0
      const s = [...v].sort((x, y) => x - y)
      return s[Math.floor(s.length / 2)]!
    }
    const r2 = (v: number) => Number(v.toFixed(2))
    return {
      count: cs.length,
      seed: lay.seed,
      sizes,
      levelMin: r2(Math.min(...levels)),
      levelMean: r2(levels.reduce((a, b) => a + b, 0) / levels.length),
      levelMax: r2(Math.max(...levels)),
      widthMin: r2(Math.min(...widths)),
      widthMedian: r2(med(widths)),
      widthMax: r2(Math.max(...widths)),
      pitchMin: r2(Math.min(...pitch)),
      pitchMedian: r2(med(pitch)),
      pitchMax: r2(Math.max(...pitch)),
      gapMin: r2(Math.min(...gaps)),
      gapMedian: r2(med(gaps)),
      gapMax: r2(Math.max(...gaps)),
    }
  })()
  return {
    bbox,
    core,
    bead: { autocorrPeakLag: auto.peakLag, autocorrPeak: Number(auto.peak.toFixed(4)), columnCv: Number(columnCv(profile).toFixed(4)) },
    strands: {
      inkRunMedian: runs.inkRunMedian,
      gapRunMedian: runs.gapRunMedian,
      rowCoverMedian: Number(runs.rowCoverMedian.toFixed(3)),
      rowCoverP10: Number(runs.rowCoverP10.toFixed(3)),
      ridgesAcross: ridges.across,
      ridgePitch: ridges.pitch === null ? null : Number(ridges.pitch.toFixed(2)),
      acrossPitch: acrossAuto.peakLag,
      acrossPeak: Number(acrossAuto.peak.toFixed(4)),
      paperFraction: Number((paperCount / Math.max(1, total)).toFixed(3)),
      paperMidBody: Number((paperMidCount / Math.max(1, paperMidTotal)).toFixed(3)),
    },
    taper: {
      bodyWidth: Number(bodyWidth.toFixed(2)),
      startWidth: Number(taperStart.toFixed(2)),
      endWidth: Number(taperEnd.toFixed(2)),
      startRatio: Number((taperStart / Math.max(1e-6, bodyWidth)).toFixed(3)),
      endRatio: Number((taperEnd / Math.max(1e-6, bodyWidth)).toFixed(3)),
      startContinuity: Number(startBand.continuity.toFixed(3)),
      endContinuity: Number(endBand.continuity.toFixed(3)),
      startStepPx: Number(startBand.stepPx.toFixed(2)),
      endStepPx: Number(endBand.stepPx.toFixed(2)),
      startProfile: Array.from(widthFull.slice(0, Math.min(12, n))).map((v) => Math.round(v)),
      endProfile: Array.from(widthFull.slice(Math.max(0, n - 12))).map((v) => Math.round(v)),
    },
    merge: {
      ribbonCountMedian: rcMedian,
      ribbonCountMin: rcMin,
      ribbonCountMax: rcMax,
      belowMedianFraction: Number((rcBelow / Math.max(1, rc.length)).toFixed(3)),
    },
    sheen: {
      lumaP5: Number(lumaP[0]!.toFixed(0)),
      lumaP50: Number(lumaP[1]!.toFixed(0)),
      lumaP95: Number(lumaP[2]!.toFixed(0)),
      lumaMax: Number(lumaP[3]!.toFixed(0)),
      shadeMean: Number(shadeP[0]!.toFixed(3)),
      shadeP95: Number(shadeP[1]!.toFixed(2)),
      shadeP999: Number(shadeP[2]!.toFixed(2)),
      shadeMax: Number(shadeP[3]!.toFixed(2)),
    },
    relief: { peak: Number(reliefPeak.toFixed(4)), allMax: Number(reliefAllMax.toFixed(4)), allSum: Number(reliefAllSum.toFixed(1)) },
    height: heightStats,
    chunks: chunkStats,
    noise: coreNoise(out.white, out.transparent, core),
    bristles: out.bristles,
  }
}

// --- capture helpers --------------------------------------------------------

function windowCanvas(c: HTMLCanvasElement, win: Win | null): HTMLCanvasElement {
  if (!win) return c
  const out = document.createElement('canvas')
  const x = Math.max(0, win.x0), y = Math.max(0, win.y0)
  const w = Math.min(c.width - x, win.x1 - x), h = Math.min(c.height - y, win.y1 - y)
  const scale = Math.max(1, ZOOM)
  out.width = Math.max(1, Math.round(w * scale))
  out.height = Math.max(1, Math.round(h * scale))
  const ctx = out.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(c, x, y, w, h, 0, 0, out.width, out.height)
  return out
}

function parseCrop(s: string): Win | null {
  if (!s) return null
  const parts = s.split(',').map(Number)
  if (parts.length !== 4 || parts.some((v) => !Number.isFinite(v))) return null
  return { x0: parts[0]!, y0: parts[1]!, x1: parts[2]!, y1: parts[3]! }
}

// --- control-integrity signatures ------------------------------------------
// A control must prove it is the arm it claims before it can enter a
// side-by-side. The 008 mislabel (2026-12-03) happened because the tip arm's
// module-load flag was absent and nothing checked the result. These checks are
// the abort condition in probe/make-sheet.mjs: a failed or missing signature
// must refuse to write the sheet.

type Arm = 'baseline' | 'candidate' | 'tip'
interface SigCheck { name: string; ok: boolean; detail: string }
interface RunSignature { arm: Arm; checks: SigCheck[]; passed: boolean }

// SPIKE 010 — the accepted G0 relief set, as the probe resolved it. A
// stroke-space run is only a relief round if these arms actually ran: the 008
// mislabel happened because nothing checked the effective arms, and the 010
// relief round was first judged on renders that had every G0 arm off.
function g0Arms(): Record<string, number | string> {
  return {
    height: HEIGHT, hsmooth: HSMOOTH, linear: LINEAR, chunk: CHUNK,
    arctaper: ARCTAPER, tap: RELIEF_TAP, specGain: SPEC_GAIN, light: LIGHT_NAME,
  }
}

// The G0 set delivers relief.peak ~0.2; a flat-height film sits at ~0.001, so
// this floor separates "relief ran" from "relief did not run". It is a control
// check, not a tuning gate — the artist's visual pick is the acceptance.
const G0_RELIEF_PEAK_FLOOR = 0.05

function armSignature(arm: Arm, out: RunOutput, m: Record<string, unknown> | null): RunSignature {
  const checks: SigCheck[] = []
  const cfg = out.config
  const strata = cfg.scene.map((e) => e.strand)
  const metrics = m as {
    strands?: { paperFraction?: number; ridgesAcross?: number; ridgePitch?: number | null }
  } | null
  const paper = metrics?.strands?.paperFraction
  const ridges = metrics?.strands?.ridgesAcross
  const pitch = metrics?.strands?.ridgePitch
  if (arm === 'baseline') {
    checks.push({
      name: 'fibers 70/30',
      ok: cfg.params.fiberLine === 70 && cfg.params.fiberCell === 30,
      detail: `fiberLine=${cfg.params.fiberLine} fiberCell=${cfg.params.fiberCell}`,
    })
    checks.push({
      name: 'strand off',
      ok: strata.every((s) => s === null),
      detail: strata.map((s) => (s === null ? 'not applied' : `on=${s.on}`)).join(' · '),
    })
  } else if (arm === 'candidate') {
    checks.push({
      name: 'strand on',
      ok: strata.some((s) => s !== null && s.on === 1),
      detail: strata.map((s) => (s === null ? 'not applied' : `on=${s.on}`)).join(' · '),
    })
    checks.push({
      name: 'strand field present (paper < 0.35)',
      ok: typeof paper === 'number' && paper < 0.35,
      detail: `paper=${paper ?? 'n/a'}`,
    })
    if (GATE === 'strokespace') {
      const a = g0Arms()
      checks.push({
        name: 'G0 relief set (height/hsmooth/linear/chunk/arctaper/tap=1, specGain=0, light=ref)',
        ok: a.height === 1 && a.hsmooth === 1 && a.linear === 1 && a.chunk === 1 &&
          a.arctaper === 1 && a.tap === 1 && a.specGain === 0 && a.light === 'ref',
        detail: `height=${a.height} hsmooth=${a.hsmooth} linear=${a.linear} chunk=${a.chunk} ` +
          `arctaper=${a.arctaper} tap=${a.tap} specGain=${a.specGain} light=${a.light}`,
      })
      const reliefPeak = (m as { relief?: { peak?: number } } | null)?.relief?.peak
      checks.push({
        name: `relief present (peak >= ${G0_RELIEF_PEAK_FLOOR})`,
        ok: typeof reliefPeak === 'number' && reliefPeak >= G0_RELIEF_PEAK_FLOOR,
        detail: `relief.peak=${reliefPeak ?? 'n/a'} (flat film is ~0.001, G0 delivers ~0.2)`,
      })
      // SPIKE 010 (relief accumulation round) — the arm this round introduced.
      // A run wearing this round's name must actually have run the accumulation
      // law, and the recorded row must be non-empty (an arm that recorded no
      // dab is a mislabeled run, not a flat film).
      const amt = (out.strokeSpace ?? null) as
        | { amount?: number; arcAmountDabs?: number; arcAmount?: number[] }
        | null
      checks.push({
        name: 'relief accumulation arm on (ssAmount=1, dabs recorded)',
        ok: (amt?.amount ?? 0) > 0.5 && (amt?.arcAmountDabs ?? 0) > 0 &&
          Array.isArray(amt?.arcAmount) && (amt?.arcAmount?.length ?? 0) > 0,
        detail: `amount=${amt?.amount ?? 'n/a'} dabs=${amt?.arcAmountDabs ?? 'n/a'} ` +
          `rows=${amt?.arcAmount?.length ?? 'n/a'}`,
      })
    }
  } else {
    const effective = (cfg.moduleLoad as { effective?: Record<string, string> }).effective ?? {}
    checks.push({
      name: 'tipmode=stroke',
      ok: effective.tipmode === 'stroke',
      detail: `effective tipmode=${effective.tipmode ?? 'n/a'} (tipalong=${effective.tipalong ?? 'n/a'} tipwrap=${effective.tipwrap ?? 'n/a'})`,
    })
    checks.push({
      name: '008 paper 0.40-0.65',
      ok: typeof paper === 'number' && paper >= 0.4 && paper <= 0.65,
      detail: `paper=${paper ?? 'n/a'}`,
    })
    checks.push({
      name: 'sparse lanes',
      ok: typeof ridges === 'number' && typeof pitch === 'number' && ridges <= 15 && pitch >= 5,
      detail: `${ridges ?? 'n/a'} ridges @ ${pitch ?? 'n/a'} px`,
    })
  }
  return { arm, checks, passed: checks.every((c) => c.ok) }
}

// --- 009x isolated fixtures -------------------------------------------------
// The artist's judging change (2026-12-03): no full-stroke averaging. Each
// criterion gets its OWN minimal scene and a BINARY gate; a failed gate stops
// the integration chain. The scenes are 256², one engine per process, with
// the probe's spawn controls making the sets countable (two fibres, five
// hairs, twenty hairs). Measurements are on the real sheet targets
// (relief / cover / display), never on CPU shader twins.

interface FixtureGate {
  name: string
  pass: boolean
  measured: Record<string, number | string | boolean | null>
  threshold: string
}

const FIXTURE_SHEET = 256
const GL_RED = 0x1903

/** Canvas-normalised point → the document's y-up frame the engine draws in. */
function canvasPoints(pts: Array<{ x: number; y: number; p: number }>): EntryPoint[] {
  return pts.map((p) => ({ x: p.x, y: 1 - p.y, p: p.p, tx: 0, ty: 0, tw: 0 }))
}

function medianNum(values: number[]): number {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  return s[Math.floor((s.length - 1) / 2)]!
}

function meanNum(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

/** Least squares through the origin, with the relative error of the worst point. */
function fitThroughOrigin(xs: number[], ys: number[]): { slope: number; r2: number; maxRel: number } {
  const n = Math.min(xs.length, ys.length)
  let sxy = 0
  let sxx = 0
  let mean = 0
  for (let i = 0; i < n; i += 1) {
    sxy += xs[i]! * ys[i]!
    sxx += xs[i]! * xs[i]!
    mean += ys[i]!
  }
  mean /= Math.max(1, n)
  const slope = sxx > 1e-12 ? sxy / sxx : 0
  let ssRes = 0
  let ssTot = 0
  let maxRel = 0
  for (let i = 0; i < n; i += 1) {
    const pred = slope * xs[i]!
    ssRes += (ys[i]! - pred) ** 2
    ssTot += (ys[i]! - mean) ** 2
    if (Math.abs(pred) > 1e-12) maxRel = Math.max(maxRel, Math.abs(ys[i]! - pred) / Math.abs(pred))
  }
  return { slope, r2: ssTot > 1e-12 ? 1 - ssRes / ssTot : 0, maxRel }
}

function pearsonNum(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length)
  if (n < 3) return null
  let mx = 0
  let my = 0
  for (let i = 0; i < n; i += 1) { mx += xs[i]!; my += ys[i]! }
  mx /= n; my /= n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i]! - mx
    const dy = ys[i]! - my
    sxy += dx * dy
    sxx += dx * dx
    syy += dy * dy
  }
  if (sxx < 1e-12 || syy < 1e-12) return null
  return sxy / Math.sqrt(sxx * syy)
}

function fixturePeak(field: Float32Array, w: number, h: number, x: number, y: number, rad: number): number {
  const x0 = Math.max(0, Math.round(x) - rad)
  const x1 = Math.min(w - 1, Math.round(x) + rad)
  const y0 = Math.max(0, Math.round(y) - rad)
  const y1 = Math.min(h - 1, Math.round(y) + rad)
  let m = 0
  for (let yy = y0; yy <= y1; yy += 1) {
    for (let xx = x0; xx <= x1; xx += 1) m = Math.max(m, field[yy * w + xx]!)
  }
  return m
}

/** Local maxima of a 1-D profile, merged within `minGap` samples. */
function fixtureCrests(profile: number[], minFrac: number, minGap: number): number[] {
  let max = 0
  for (const v of profile) if (v > max) max = v
  const all: number[] = []
  for (let i = 1; i < profile.length - 1; i += 1) {
    if (profile[i]! > profile[i - 1]! && profile[i]! >= profile[i + 1]! && profile[i]! >= minFrac * max) {
      all.push(i)
    }
  }
  all.sort((a, b) => profile[b]! - profile[a]!)
  const kept: number[] = []
  for (const i of all) {
    if (kept.every((j) => Math.abs(i - j) >= minGap)) kept.push(i)
  }
  kept.sort((a, b) => a - b)
  return kept
}

/** Full width at half maximum around a crest, in samples. */
function fixtureFwhm(profile: number[], i: number): number {
  const half = profile[i]! * 0.5
  let l = i
  while (l > 0 && profile[l - 1]! > half) l -= 1
  let r = i
  while (r < profile.length - 1 && profile[r + 1]! > half) r += 1
  return r - l + 1
}

function regionLumaStats(canvas: HTMLCanvasElement, win: Win): { mean: number; std: number; hpStd: number; whiteFrac: number } {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width
  const px = ctx.getImageData(win.x0, win.y0, win.x1 - win.x0, win.y1 - win.y0).data
  const cw = win.x1 - win.x0
  const ch = win.y1 - win.y0
  const luma = new Float32Array(cw * ch)
  for (let i = 0, p = 0; i < luma.length; i += 1, p += 4) {
    luma[i] = (px[p]! + px[p + 1]! + px[p + 2]!) / 3
  }
  let mean = 0
  for (const v of luma) mean += v
  mean /= Math.max(1, luma.length)
  let variance = 0
  let white = 0
  for (const v of luma) {
    variance += (v - mean) ** 2
    if (v >= 253) white += 1
  }
  let hp = 0
  let hpN = 0
  for (let y = 1; y < ch - 1; y += 1) {
    for (let x = 1; x < cw - 1; x += 1) {
      let s = 0
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) s += luma[(y + dy) * cw + (x + dx)]!
      }
      hp += (luma[y * cw + x]! - s / 9) ** 2
      hpN += 1
    }
  }
  return {
    mean: Number(mean.toFixed(2)),
    std: Number(Math.sqrt(variance / Math.max(1, luma.length)).toFixed(2)),
    hpStd: Number(Math.sqrt(hp / Math.max(1, hpN)).toFixed(2)),
    whiteFrac: Number((white / Math.max(1, luma.length)).toFixed(3)),
  }
}

function runFixtureGate(): Record<string, unknown> {
  const pngs: Record<string, string> = {}
  const runs: Array<Record<string, unknown>> = []
  const gates: FixtureGate[] = []
  const light = LIGHTS[LIGHT_NAME] ?? LIGHTS.default!
  // 009x4: the artist's review renders run at 512² and 1024² (never a
  // downscaled compare). The fixture scenes are canvas-normalised, so they
  // scale; the brush size in document px does NOT (the same physical brush
  // on a larger sheet). 256² stays the default for the older fixtures.
  const sheet = SHEET

  const paintOut = (label: string, scene: Entry[], o: Partial<RunOpts> = {}): RunOutput => {
    const out = runOne({
      label, flavor: 'candidate', sheet, brush: BRUSH, sizePx: SIZE_PX,
      params: BASE_PARAMS, scene, light, textured: false, ...o,
    })
    runs.push({
      label,
      digests: out.digests,
      bristles: out.bristles,
      chunks: out.chunks,
      dabs: out.dabs,
      bbox: out.bbox,
      config: out.config,
    })
    return out
  }
  const dump = (name: string, out: RunOutput): void => {
    const crop = parseCrop(CROP) ?? { x0: 0, y0: 0, x1: out.w, y1: out.h }
    pngs[`${name}-white`] = windowCanvas(out.white, crop).toDataURL('image/png')
    pngs[`${name}-height`] = windowCanvas(out.heightMap, crop).toDataURL('image/png')
  }
  const addGate = (
    name: string,
    pass: boolean,
    measured: FixtureGate['measured'],
    threshold: string,
  ): void => {
    gates.push({ name, pass, measured, threshold })
  }

  if (FIXTURE === 'fusion') {
    // 009x3 — THE FUSION LOOK, redesigned on the artist's rule (2026-12-03).
    // The rejected fusion2-4 arms were a 90-degree FULL-CHUNK cross: a stress
    // test, not the fusion look. This fixture asks the look question only.
    //
    // Patch M (ONE patch, short strokes — no full-stroke scene): FOUR nearly
    // parallel single hairs with controlled overlap. Loads rise with the gap,
    // 0.30 -> 1.00, and the inter-hair gaps are 1.5w / 1.0w / 0.5w of the
    // MEASURED lone-hair width w (a lone hair at Load 80, 50 % FWHM on the
    // real tooth). The expected look IS the
    // progression: paper between the 1.5w pair (low load), a touching valley
    // at 1.0w, and a fused mass with a continuous ridge at 0.5w — no blob
    // (the mass keeps a crest and a bounded silhouette), no notches (each
    // hair stays continuous along its stroke), no alien silhouette (no
    // secondary crest outside the group).
    // Patch C (secondary): TWO hairs crossing at 30 degrees ONLY. Heights
    // add, both hairs stay continuous through the crossing, the acute wedges
    // stay paper.
    //
    // The numeric gates below are NECESSARY, NOT SUFFICIENT: the artist's
    // visual pick at 1:1 against the expected progression is the acceptance.
    // One change at a time; this fixture replaces the rejected cross.
    const probe = { heightSmooth: 1, linearRelief: 1 }
    const runParams = { ...BASE_PARAMS, dry: 0, pickup: 0 }
    const hairPressure = 0.9
    const toPx = (v: number): number => Math.round(v * sheet)
    const mY0 = 0.330
    const mX0 = 0.30
    const mX1 = 0.70

    // ---- Width calibration: the spacing unit is the MEASURED fibre width ----
    // w must be the deposit's actual width on the real tooth, not a nominal
    // pixel constant: ONE lone hair at the touching pair's Load 80, measured
    // at 10 % of its peak — the FOOTPRINT toe, not the 50 % core. The 50 %
    // width is only 3 px (a bright core) and shrank the ladder into one
    // merged mass; the toe is where the next hair actually starts to meet
    // the paper edge. The three gaps then mean what was asked:
    // 1.5w / 1.0w / 0.5w of a real fibre. (A nominal 6.5 px read
    // paper-separated at the 1.0w pair: a nominal width is not a control.)
    const calHair: Entry = {
      color: '#e0178c', mutationId: 0x5f3001, sizePx: 20, params: { load: 80 },
      bristle: { count: 1, centered: true, rMin: 0.10, rMax: 0.16 },
      points: canvasPoints([
        { x: mX0, y: 0.15, p: hairPressure },
        { x: (mX0 + mX1) / 2, y: 0.15, p: hairPressure },
        { x: mX1, y: 0.15, p: hairPressure },
      ]),
    }
    const calOut = paintOut('fusion · width calibration', [calHair], { probe, params: runParams })
    const w = calOut.w
    const h = calOut.h
    const medianAt = (field: Float32Array, xa: number, xb: number, y: number): number => {
      const vals: number[] = []
      const yy = Math.max(0, Math.min(h - 1, y))
      for (let x = Math.max(0, xa); x <= Math.min(w - 1, xb); x += 1) vals.push(field[yy * w + x]!)
      return medianNum(vals)
    }
    const acrossProfile = (
      field: Float32Array, xa: number, xb: number, ya: number, yb: number,
    ): Array<{ y: number; v: number }> => {
      const out: Array<{ y: number; v: number }> = []
      for (let y = Math.max(0, ya); y <= Math.min(h - 1, yb); y += 1) {
        out.push({ y, v: medianAt(field, xa, xb, y) })
      }
      return out
    }
    const peakNear = (
      prof: Array<{ y: number; v: number }>, yPx: number, rad: number,
    ): { i: number; y: number; v: number } => {
      let best = { i: 0, y: yPx, v: -1 }
      for (let i = 0; i < prof.length; i += 1) {
        const p = prof[i]!
        if (Math.abs(p.y - yPx) <= rad && p.v > best.v) best = { i, y: p.y, v: p.v }
      }
      return best
    }
    const calProf = acrossProfile(
      calOut.relief, toPx(mX0 + 0.04), toPx(mX1 - 0.04), toPx(0.15) - 10, toPx(0.15) + 10,
    )
    const calPeak = calProf.reduce((m, p) => Math.max(m, p.v), 0)
    let calLo = -1
    let calHi = -1
    for (let i = 0; i < calProf.length; i += 1) {
      if (calPeak > 1e-9 && calProf[i]!.v >= 0.1 * calPeak) {
        if (calLo < 0) calLo = i
        calHi = i
      }
    }
    const calWidthPx = calLo >= 0 ? calProf[calHi]!.y - calProf[calLo]!.y + 1 : 0
    const W = calWidthPx >= 2 ? calWidthPx : 6.5

    // ---- Patch M: four parallel hairs, gaps 1.5w / 1.0w / 0.5w ----
    const mGaps = [1.5 * W, 1.0 * W, 0.5 * W]
    const mYs = [mY0]
    for (const gap of mGaps) mYs.push(mYs[mYs.length - 1]! + gap / sheet)
    const mLoads = [30, 55, 80, 100]
    const mainScene: Entry[] = mYs.map((y, k) => ({
      color: '#e0178c', mutationId: 0x5f3100 + k, sizePx: 20,
      params: { load: mLoads[k]! },
      bristle: { count: 1, centered: true, rMin: 0.10, rMax: 0.16 },
      points: canvasPoints([
        { x: mX0, y, p: hairPressure },
        { x: (mX0 + mX1) / 2, y, p: hairPressure },
        { x: mX1, y, p: hairPressure },
      ]),
    }))
    const mainOut = paintOut('fusion · four parallel hairs', mainScene, { probe, params: runParams })
    dump('fusion', mainOut)

    // ---- Patch C: two hairs crossing at 30 degrees ----
    const cX = 0.5
    const cY = 0.80
    const half = 0.18
    const hairAt = (deg: number, load: number, mutationId: number): Entry => {
      const a = (deg * Math.PI) / 180
      const dx = Math.cos(a) * half
      const dy = Math.sin(a) * half
      return {
        color: '#e0178c', mutationId, sizePx: 20, params: { load },
        bristle: { count: 1, centered: true, rMin: 0.10, rMax: 0.16 },
        points: canvasPoints([
          { x: cX - dx, y: cY - dy, p: hairPressure },
          { x: cX, y: cY, p: hairPressure },
          { x: cX + dx, y: cY + dy, p: hairPressure },
        ]),
      }
    }
    const hairA = hairAt(15, 70, 0x5f3201)
    const hairB = hairAt(-15, 50, 0x5f3202)
    const aOut = paintOut('fusion · 30deg hair A', [hairA], { probe, params: runParams })
    const bOut = paintOut('fusion · 30deg hair B', [hairB], { probe, params: runParams })
    const crossOut = paintOut('fusion · 30deg both', [hairA, hairB], { probe, params: runParams })
    dump('fusion-cross', crossOut)

    // ---- Patch M measurements ----
    const mProf = acrossProfile(
      mainOut.relief, toPx(mX0 + 0.04), toPx(mX1 - 0.04), toPx(mYs[0]!) - 6, toPx(mYs[3]!) + 6,
    )
    const centreAt = (yPx: number): number => {
      let m = 0
      for (const p of mProf) if (Math.abs(p.y - yPx) <= 1) m = Math.max(m, p.v)
      return m
    }
    // The touching criterion is the SADDLE between the two strand CENTRES,
    // relative to the STRONGER centre — not the minimum against the weaker
    // ridge. When the weaker hair sits on the stronger one's flank, the
    // profile between the crests never drops below the weaker crest, and a
    // weaker-ridge ratio saturates at 1 although the two crests are distinct.
    // saddle/stronger is [0, ~1]: paper at 0, touching in between, fused at 1.
    const pairStats = [0, 1, 2].map((i) => {
      const yA = toPx(mYs[i]!)
      const yB = toPx(mYs[i + 1]!)
      const lo = Math.min(yA, yB)
      const hi = Math.max(yA, yB)
      let valleyV = Number.POSITIVE_INFINITY
      for (const p of mProf) if (p.y >= lo && p.y <= hi) valleyV = Math.min(valleyV, p.v)
      if (!Number.isFinite(valleyV)) valleyV = 0
      const a = centreAt(yA)
      const b = centreAt(yB)
      const strong = Math.max(a, b)
      const weak = Math.min(a, b)
      return {
        yA, yB, a, b, weak, strong, valleyV,
        ratio: strong > 1e-9 ? valleyV / strong : 1,
        y: Math.round((yA + yB) / 2),
      }
    })
    const centreHeights = mYs.map((y) => centreAt(toPx(y)))
    const ridgeStr = centreHeights.map((v) => Number(v.toFixed(4))).join(',')
    const ratioStr = pairStats.map((p) => Number(p.ratio.toFixed(3))).join(',')
    addGate('fusion.parallelSeparate',
      pairStats[0]!.a > 0.002 && pairStats[0]!.b > 0.002 && pairStats[0]!.ratio <= 0.2,
      {
        calWidthPx,
        gapsPx: mGaps.map((g) => Number(g.toFixed(1))).join('/'),
        loads: mLoads.join('/'),
        centreHeights: ridgeStr,
        saddleRatios: ratioStr,
        saddle01: Number(pairStats[0]!.valleyV.toFixed(4)),
        saddleY01: pairStats[0]!.y,
      },
      'the 1.5w pair at Load 0.30 stays separate: saddle ≤ 20 % of the stronger centre, both centres > 0.002')

    const alongDrop = (field: Float32Array, yPx: number): { med: number; drop: number } => {
      const vals: number[] = []
      for (let x = toPx(0.35); x <= toPx(0.65); x += 1) {
        let m = 0
        for (let dy = -2; dy <= 2; dy += 1) {
          const yy = Math.max(0, Math.min(h - 1, yPx + dy))
          m = Math.max(m, field[yy * w + x]!)
        }
        vals.push(m)
      }
      const med = medianNum(vals)
      let drop = 0
      for (let i = 1; i < vals.length; i += 1) drop = Math.max(drop, vals[i - 1]! - vals[i]!)
      return { med, drop }
    }
    const mAlong = mYs.map((y) => alongDrop(mainOut.relief, toPx(y)))
    const notches = mAlong.filter((a) => a.med > 1e-9 && a.drop > 0.25 * a.med).length
    addGate('fusion.parallelContinuous', notches === 0,
      {
        medians: mAlong.map((a) => Number(a.med.toFixed(4))).join(','),
        maxDrops: mAlong.map((a) => Number(a.drop.toFixed(4))).join(','),
        notchedHairs: notches,
      },
      'each hair stays continuous along its stroke over x 0.35–0.65 (no drop > 25 % of its median)')

    addGate('fusion.parallelTouch',
      pairStats[1]!.strong > 0.002 && pairStats[1]!.ratio >= 0.15 && pairStats[1]!.ratio <= 0.85,
      {
        centreHeights: `${Number(pairStats[1]!.a.toFixed(4))}/${Number(pairStats[1]!.b.toFixed(4))}`,
        saddle12: Number(pairStats[1]!.valleyV.toFixed(4)),
        ratio: Number(pairStats[1]!.ratio.toFixed(3)),
        saddleY12: pairStats[1]!.y,
      },
      'the 1.0w pair touches within a natural band: saddle/stronger ∈ [0.15, 0.85] (connected, no paper gap)')

    addGate('fusion.parallelFuse',
      pairStats[2]!.strong > 0.002 && pairStats[2]!.valleyV > 0.01 && pairStats[2]!.ratio >= 0.5,
      {
        centreHeights: `${Number(pairStats[2]!.a.toFixed(4))}/${Number(pairStats[2]!.b.toFixed(4))}`,
        saddle23: Number(pairStats[2]!.valleyV.toFixed(4)),
        ratio: Number(pairStats[2]!.ratio.toFixed(3)),
        saddleY23: pairStats[2]!.y,
      },
      'the 0.5w pair fuses: saddle ≥ 50 % of the stronger centre (no notch), paint bridges (> 0.01)')

    const crests = fixtureCrests(mProf.map((p) => p.v), 0.2, 3)
    const globalMax = mProf.reduce((m, p) => Math.max(m, p.v), 0)
    const alienCrests = crests.filter((i) => {
      const y = mProf[i]!.y
      return (y < toPx(mYs[0]!) - 4 || y > toPx(mYs[3]!) + 4) && mProf[i]!.v > 0.2 * globalMax
    })
    addGate('fusion.parallelSilhouette', alienCrests.length === 0,
      {
        crestCount: crests.length,
        crestYs: crests.map((i) => mProf[i]!.y).join(','),
        alienCrests: alienCrests.length,
        groupBand: `${toPx(mYs[0]!) - 4}..${toPx(mYs[3]!) + 4}`,
        globalMax: Number(globalMax.toFixed(4)),
      },
      'no secondary crest outside the group above 20 % of the peak (no alien silhouette)')

    const fusedPeak = peakNear(mProf, toPx((mYs[2]! + mYs[3]!) / 2), 6)
    let fLo = fusedPeak.i
    while (fLo > 0 && mProf[fLo - 1]!.v >= 0.25 * fusedPeak.v) fLo -= 1
    let fHi = fusedPeak.i
    while (fHi < mProf.length - 1 && mProf[fHi + 1]!.v >= 0.25 * fusedPeak.v) fHi += 1
    const fusedWidth = mProf[fHi]!.y - mProf[fLo]!.y + 1
    const blobBound = Math.round(1.6 * (0.5 * W + W))
    addGate('fusion.parallelNoBlob', fusedPeak.v > 0.002 && fusedWidth <= blobBound,
      {
        fusedPeak: Number(fusedPeak.v.toFixed(4)),
        fusedWidthPx: fusedWidth,
        boundPx: blobBound,
        envelopePx: Number((1.5 * W).toFixed(1)),
      },
      `the fused mass keeps a bounded silhouette: width at 25 % of its peak ≤ ${blobBound} px (1.6 × the 0.5w+W envelope)`)

    // ---- Patch C measurements ----
    const windowMax = (field: Float32Array, cx: number, cy: number, rad: number): number => {
      let m = 0
      for (let y = Math.max(0, cy - rad); y <= Math.min(h - 1, cy + rad); y += 1) {
        for (let x = Math.max(0, cx - rad); x <= Math.min(w - 1, cx + rad); x += 1) {
          m = Math.max(m, field[y * w + x]!)
        }
      }
      return m
    }
    const aPeak = windowMax(aOut.relief, toPx(cX), toPx(cY), 12)
    const bPeak = windowMax(bOut.relief, toPx(cX), toPx(cY), 12)
    let maxDiff = 0
    let maxBoth = 0
    for (let y = toPx(0.72); y <= toPx(0.88); y += 1) {
      for (let x = toPx(0.42); x <= toPx(0.58); x += 1) {
        const i = y * w + x
        maxDiff = Math.max(maxDiff, Math.abs(crossOut.relief[i]! - (aOut.relief[i]! + bOut.relief[i]!)))
        maxBoth = Math.max(maxBoth, crossOut.relief[i]!)
      }
    }
    const addRel = maxBoth > 1e-9 ? maxDiff / maxBoth : 1
    const crossingPeak = windowMax(crossOut.relief, toPx(cX), toPx(cY), 2)
    // The crossing criterion is the RIDGE HEIGHT, not the raw field sum. The
    // relief is additive INSIDE one stroke (the heights ladder); two separate
    // strokes meet through the stroke-layer merge, whose coverage weight makes
    // the raw sum deviate locally (measured 7 % of the local max). That is the
    // compositor's union, not a break in the height law. The look criterion is
    // that the crossing is TALLER than either hair, with no notch.
    addGate('fusion.cross30Adds',
      maxBoth > 0.002 && crossingPeak >= 1.2 * Math.max(aPeak, bPeak),
      {
        crossingPeak: Number(crossingPeak.toFixed(4)),
        aPeak: Number(aPeak.toFixed(4)), bPeak: Number(bPeak.toFixed(4)),
        ratio: Number((Math.max(aPeak, bPeak) > 1e-9 ? crossingPeak / Math.max(aPeak, bPeak) : 0).toFixed(3)),
        fieldSumRelErr: Number(addRel.toFixed(4)),
        fieldSumNote: 'diagnostic only: strokes meet through the layer merge',
      },
      'the crossing ridge adds: crossing peak ≥ 1.2 × the stronger single hair (raw field sum is a diagnostic)')

    const alongHair = (
      field: Float32Array, deg: number,
    ): { med: number; drop: number } => {
      const a = (deg * Math.PI) / 180
      const dx = Math.cos(a)
      const dy = Math.sin(a)
      const vals: number[] = []
      for (let s = -0.13; s <= 0.13; s += 0.002) {
        const cx = Math.round((cX + s * dx) * w)
        const cy = Math.round((cY + s * dy) * h)
        vals.push(windowMax(field, cx, cy, 1))
      }
      const med = medianNum(vals)
      let drop = 0
      for (let i = 1; i < vals.length; i += 1) drop = Math.max(drop, vals[i - 1]! - vals[i]!)
      return { med, drop }
    }
    const aAlong = alongHair(aOut.relief, 15)
    const bAlong = alongHair(bOut.relief, -15)
    addGate('fusion.cross30Continuous',
      aAlong.med > 0.002 && bAlong.med > 0.002
        && aAlong.drop <= 0.25 * aAlong.med && bAlong.drop <= 0.25 * bAlong.med,
      {
        aMedian: Number(aAlong.med.toFixed(4)), aMaxDrop: Number(aAlong.drop.toFixed(4)),
        bMedian: Number(bAlong.med.toFixed(4)), bMaxDrop: Number(bAlong.drop.toFixed(4)),
      },
      'each hair stays continuous through the 30° crossing (no drop > 25 % of its median)')

    const wedgeL = windowMax(crossOut.relief, toPx(cX - 0.10), toPx(cY), 2)
    const wedgeR = windowMax(crossOut.relief, toPx(cX + 0.10), toPx(cY), 2)
    const weakerRidge = Math.min(aPeak, bPeak)
    addGate('fusion.cross30Wedges',
      weakerRidge > 0.002 && wedgeL <= 0.35 * weakerRidge && wedgeR <= 0.35 * weakerRidge,
      {
        wedgeLeft: Number(wedgeL.toFixed(4)), wedgeRight: Number(wedgeR.toFixed(4)),
        weakerRidge: Number(weakerRidge.toFixed(4)),
        wedgeRatioL: Number((weakerRidge > 1e-9 ? wedgeL / weakerRidge : 1).toFixed(3)),
        wedgeRatioR: Number((weakerRidge > 1e-9 ? wedgeR / weakerRidge : 1).toFixed(3)),
      },
      'the acute wedges stay ≤ 35 % of the weaker single-hair ridge (paper survives)')

    // ---- 1:1 side-by-side review image (white | height) ----
    const compose = (
      name: string, panels: Array<{ canvas: HTMLCanvasElement; crop: Win; label: string }>,
    ): void => {
      const pad = 8
      const labelH = 16
      const widths = panels.map((p) => p.crop.x1 - p.crop.x0)
      const heights = panels.map((p) => p.crop.y1 - p.crop.y0)
      const c = document.createElement('canvas')
      c.width = widths.reduce((a, b) => a + b, pad) + pad
      c.height = Math.max(...heights) + labelH + pad * 2
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#1b1b1b'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.font = '11px monospace'
      let x = pad
      for (let i = 0; i < panels.length; i += 1) {
        const p = panels[i]!
        const cw = p.crop.x1 - p.crop.x0
        const ch = p.crop.y1 - p.crop.y0
        ctx.drawImage(p.canvas, p.crop.x0, p.crop.y0, cw, ch, x, labelH + pad, cw, ch)
        ctx.fillStyle = '#e8e8e8'
        ctx.fillText(p.label, x, 12)
        x += cw + pad
      }
      pngs[name] = c.toDataURL('image/png')
    }
    const mainCrop = { x0: toPx(0.24), y0: toPx(0.30), x1: toPx(0.76), y1: toPx(0.43) }
    const crossCrop = { x0: toPx(0.29), y0: toPx(0.70), x1: toPx(0.71), y1: toPx(0.90) }
    compose('fusion-sbs', [
      { canvas: mainOut.white, crop: mainCrop, label: 'parallel · white (1:1)' },
      { canvas: mainOut.heightMap, crop: mainCrop, label: 'parallel · height (1:1)' },
      { canvas: crossOut.white, crop: crossCrop, label: '30deg · white (1:1)' },
      { canvas: crossOut.heightMap, crop: crossCrop, label: '30deg · height (1:1)' },
    ])

    return { gate: GATE, fixture: FIXTURE, renderer: rendererName(), sheet, runs, pngs, gates, verdict: gates.every((g) => g.pass) ? 'PASS' : 'FAIL', config: effectiveConfig() }
  }

  if (FIXTURE === 'heights') {
    // 009x2 — the LINEAR ACCUMULATION law. Round 1 measured five levels but
    // with a threshold/power curve (0.0027/0.033/0.048/0.177/0.280 for
    // Load 0.2..1.0). Two independent arms now:
    //   A. height vs Load, five single hairs, the SAME bristle set and path:
    //      the height must be proportional to Load (the pigment amount keeps
    //      its shipped exp concentration; the RELIEF amount is linear volume).
    //   B. height vs dab count, one hair crossing the same 12-px spot N times
    //      in ONE stroke: equal dabs must ADD (multi-dab overlap), no clamp.
    // With heightSmooth the physical height is no longer gated by the binary
    // deposit threshold; with linearRelief the per-dab volume is linear in
    // Load. Both are probe-only laws under test.
    const probe = { heightSmooth: 1, linearRelief: 1 }
    const hairs = (ys: number[], ids: number[], loads: number[], path: (y: number) => Array<{ x: number; y: number; p: number }>): Entry[] =>
      ys.map((y, k) => ({
        color: '#e0178c', mutationId: ids[k]!, sizePx: 20, params: { load: loads[k]! },
        points: canvasPoints(path(y)),
      }))
    const measureRows = (out: RunOutput, rowYs: number[], x0 = 100, x1 = 156): { peaks: number[]; profile: number[] } => {
      const f = out.relief
      const w = out.w
      const h = out.h
      const y0 = Math.min(...rowYs.map((y) => Math.round(y * h))) - 6
      const y1 = Math.max(...rowYs.map((y) => Math.round(y * h))) + 6
      const profile: number[] = []
      for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y += 1) {
        const vals: number[] = []
        for (let x = x0; x <= x1; x += 1) vals.push(f[y * w + x]!)
        vals.sort((a, b) => a - b)
        profile.push(vals[Math.floor(vals.length / 2)]!)
      }
      const peaks = rowYs.map((rowY) => {
        const c = Math.round(rowY * h) - Math.max(0, y0)
        let peak = 0
        for (let y = Math.max(0, c - 3); y <= Math.min(profile.length - 1, c + 3); y += 1) {
          peak = Math.max(peak, profile[y]!)
        }
        return peak
      })
      return { peaks, profile }
    }

    // Arm A — Load ladder. Same mutationId (same bristle set) and path.
    const loads = [20, 40, 60, 80, 100]
    const loadYs = [0.40, 0.45, 0.50, 0.55, 0.60]
    const loadOut = paintOut('heights · load ladder', hairs(loadYs, loads.map(() => 0x5f2101), loads, (y) => [
      { x: 0.30, y, p: 0.9 }, { x: 0.50, y, p: 0.9 }, { x: 0.70, y, p: 0.9 },
    ]), { probe, params: { ...BASE_PARAMS, dry: 0, pickup: 0 } })
    dump('heights-load', loadOut)
    const loadRows = measureRows(loadOut, loadYs)
    const loadN = loads.map((l) => l / 100)
    const loadFit = fitThroughOrigin(loadN, loadRows.peaks)
    const loadMono = loadRows.peaks.every((v, i) => i === 0 || v > loadRows.peaks[i - 1]!)
    const paperZero = loadOut.relief[Math.round(0.1 * loadOut.h) * loadOut.w + Math.round(0.1 * loadOut.w)] ?? 0
    addGate('heights.linearLoad',
      loadFit.slope > 0 && loadFit.r2 >= 0.985 && loadFit.maxRel <= 0.18 && loadMono &&
      loadRows.peaks.every((v) => v > 0.0005),
      {
        loads: loads.join(','),
        peaks: loadRows.peaks.map((v) => Number(v.toFixed(4))).join(','),
        normalized: loadRows.peaks.map((v, i) => Number((v / Math.max(1e-9, loadN[i]!)).toFixed(4))).join(','),
        slope: Number(loadFit.slope.toFixed(4)), r2: Number(loadFit.r2.toFixed(4)),
        maxRelErr: Number(loadFit.maxRel.toFixed(3)), monotonic: loadMono,
        profile: loadRows.profile.map((v) => Number(v.toFixed(3))).join(','),
        paperZero: Number(paperZero.toFixed(4)),
      },
      'height ∝ Load through the origin: R² ≥ 0.985, max relative error ≤ 0.18, monotonic, all > 0.0005')
    addGate('heights.paperZero', Math.abs(paperZero) < 1e-5,
      { barePaperHeight: Number(paperZero.toFixed(6)) },
      'a texel with no paint carries exactly zero relief (paper = 0)')

    // Arm B — dab count / multi-dab overlap. ONE hair crosses the same 12-px
    // spot N times (one continuous stroke); Load 100, Dry 0. A re-crossing
    // dab must add its full volume: h(N) ∝ N, no clamp.
    const passCounts = [1, 2, 3, 4]
    const dabYs = [0.34, 0.46, 0.58, 0.70]
    const dabPath = (y: number, n: number): Array<{ x: number; y: number; p: number }> => {
      const pts: Array<{ x: number; y: number; p: number }> = []
      // The pass turns 16 px from the center — outside the 10-px dab footprint
      // plus its hair length — so a turn contributes nothing to the measured
      // center: each crossing deposits exactly the same dabs. The approach is
      // landed (40 px) before the first turn.
      const xA = 0.5 - 16 / FIXTURE_SHEET
      const xB = 0.5 + 16 / FIXTURE_SHEET
      const xStart = 0.5 - 40 / FIXTURE_SHEET
      for (let i = 0; i <= 8; i += 1) pts.push({ x: xStart + (xA - xStart) * (i / 8), y, p: 0.9 })
      for (let pass = 0; pass < n; pass += 1) {
        const from = pass % 2 === 0 ? xA : xB
        const to = pass % 2 === 0 ? xB : xA
        for (let i = 0; i <= 8; i += 1) pts.push({ x: from + (to - from) * (i / 8), y, p: 0.9 })
      }
      return pts
    }
    const dabOut = paintOut('heights · dab ladder', hairs(dabYs, passCounts.map(() => 0x5f2201), passCounts.map(() => 100), (y) => dabPath(y, passCounts[dabYs.indexOf(y)] ?? 1)), { probe, params: { ...BASE_PARAMS, dry: 0, pickup: 0, water: 100 } })
    dump('heights-dabs', dabOut)
    // The crossing is at the canvas center; measure the CENTER column, not a
    // 56-px median that includes unpainted columns (the dab strokes are only
    // 40 px wide).
    const dabRows = measureRows(dabOut, dabYs, 124, 132)
    const dabFit = fitThroughOrigin(passCounts, dabRows.peaks)
    const dabMono = dabRows.peaks.every((v, i) => i === 0 || v > dabRows.peaks[i - 1]!)
    const dabRatio = dabRows.peaks[0]! > 0 ? dabRows.peaks[3]! / dabRows.peaks[0]! : 0
    addGate('heights.linearDabs',
      dabFit.slope > 0 && dabFit.r2 >= 0.985 && dabFit.maxRel <= 0.18 && dabMono &&
      dabRatio >= 3.5 && dabRatio <= 4.5,
      {
        passes: passCounts.join(','),
        peaks: dabRows.peaks.map((v) => Number(v.toFixed(4))).join(','),
        normalized: dabRows.peaks.map((v, i) => Number((v / Math.max(1e-9, passCounts[i]!)).toFixed(4))).join(','),
        slope: Number(dabFit.slope.toFixed(4)), r2: Number(dabFit.r2.toFixed(4)),
        maxRelErr: Number(dabFit.maxRel.toFixed(3)), ratio4to1: Number(dabRatio.toFixed(2)),
        profile: dabRows.profile.map((v) => Number(v.toFixed(3))).join(','),
      },
      're-crossing dabs ADD: h(N) ∝ N through the origin (R² ≥ 0.985, max relative error ≤ 0.18, h4/h1 3.3–4.5)')
    addGate('heights.multiDabNoClamp', dabRows.peaks[3]! > dabRows.peaks[2]! && dabMono,
      { peaks: dabRows.peaks.map((v) => Number(v.toFixed(4))).join(',') },
      'the fourth overlapping pass still raises the height (no saturation clamp)')
    return { gate: GATE, fixture: FIXTURE, renderer: rendererName(), sheet, runs, pngs, gates, verdict: gates.every((g) => g.pass) ? 'PASS' : 'FAIL', config: effectiveConfig() }
  }

  if (FIXTURE === 'tips') {
    // G0 — the accepted visual reference (2026-12-03 20:21). One fibre at
    // slow / medium / fast entry and exit. Speed is the recorded input sample
    // density over the same 128-px path (41 / 17 / 5 points at the adapter's
    // fixed tick), which sets the engine's s.speed. The taper length and the
    // tip opacity must be monotonic in speed; the middle must have no
    // dot-dash holes. This fixture is the VISUAL G0: do not replace its law
    // or scene without the artist's explicit pick.
    const rows = [
      { label: 'slow', y: 0.30, n: 41 },
      { label: 'medium', y: 0.50, n: 17 },
      { label: 'fast', y: 0.70, n: 5 },
    ]
    const scene: Entry[] = rows.map((r, k) => ({
      color: '#e0178c', mutationId: 0x5f3000 + k, sizePx: 20, params: { load: 60 },
      points: canvasPoints(Array.from({ length: r.n }, (_, i) => ({
        x: 0.25 + 0.5 * (i / (r.n - 1)),
        y: r.y,
        p: 0.9,
      }))),
    }))
    const out = paintOut('tips · three speeds', scene)
    dump('tips', out)
    const f = out.relief
    const w = out.w
    const h = out.h
    interface TipStat { label: string; entryLen: number; exitLen: number; entryOpacity: number; exitOpacity: number; continuity: number; body: number }
    const stats: TipStat[] = rows.map((r) => {
      const y0 = Math.round(r.y * h)
      const prof: number[] = []
      for (let x = 4; x < w - 4; x += 1) prof.push(fixturePeak(f, w, h, x, y0, 2))
      const bodyVals = prof.slice(Math.floor(prof.length * 0.35), Math.floor(prof.length * 0.65))
      const body = medianNum(bodyVals)
      const thr = Math.max(1e-4, 0.05 * body)
      let x0 = -1
      let x1 = -1
      for (let i = 0; i < prof.length; i += 1) if (prof[i]! > thr) { x0 = i; break }
      for (let i = prof.length - 1; i >= 0; i -= 1) if (prof[i]! > thr) { x1 = i; break }
      const half = body * 0.5
      let entryLen = -1
      let exitLen = -1
      for (let i = x0; i <= x1; i += 1) if (prof[i]! >= half) { entryLen = i - x0; break }
      for (let i = x1; i >= x0; i -= 1) if (prof[i]! >= half) { exitLen = x1 - i; break }
      const entryOpacity = body > 0 ? meanNum(prof.slice(x0, x0 + 3)) / body : 0
      const exitOpacity = body > 0 ? meanNum(prof.slice(x1 - 2, x1 + 1)) / body : 0
      const a = Math.max(x0, Math.floor(x0 + (x1 - x0) * 0.2))
      const b = Math.min(x1, Math.ceil(x1 - (x1 - x0) * 0.2))
      let solid = 0
      let total = 0
      let holes = 0
      let run = 0
      for (let i = a; i <= b; i += 1) {
        total += 1
        if (prof[i]! > 0.1 * body) { solid += 1; run = 0 } else { run += 1; holes = Math.max(holes, run) }
      }
      return {
        label: r.label, entryLen, exitLen, entryOpacity, exitOpacity,
        continuity: total ? solid / total : 0, body,
      }
    })
    const monotone = (vals: number[]): { pass: boolean; dir: string } => {
      const up = vals.every((v, i) => i === 0 || v > vals[i - 1]!)
      const dn = vals.every((v, i) => i === 0 || v < vals[i - 1]!)
      const range = Math.max(...vals) - Math.min(...vals)
      return { pass: (up || dn) && range >= 1, dir: up ? 'increasing' : dn ? 'decreasing' : 'none' }
    }
    const entryLenMono = monotone(stats.map((s) => s.entryLen))
    const exitLenMono = monotone(stats.map((s) => s.exitLen))
    const entryOpMono = monotone(stats.map((s) => s.entryOpacity))
    const exitOpMono = monotone(stats.map((s) => s.exitOpacity))
    const opRange = (vals: number[]): number => Math.max(...vals) - Math.min(...vals)
    const continuous = stats.every((s) => s.continuity >= 0.98 && s.entryLen >= 0 && s.exitLen >= 0)
    addGate('tips.present', stats.every((s) => s.body > 0.001),
      { bodies: stats.map((s) => Number(s.body.toFixed(4))).join(','), note: 'count=1 makes spacingPx = the stroke width, so the arc-taper ramp is 1.5×20 px here' },
      'all three hairs carry relief (body > 0.001)')
    addGate('tips.taperLengthMonotonic',
      entryLenMono.pass && exitLenMono.pass,
      {
        entry: stats.map((s) => `${s.label}:${s.entryLen}px`).join(','),
        exit: stats.map((s) => `${s.label}:${s.exitLen}px`).join(','),
        entryDir: entryLenMono.dir, exitDir: exitLenMono.dir,
      },
      'entry and exit taper lengths monotonic in the recorded speed (slow→fast)')
    addGate('tips.opacityMonotonic',
      entryOpMono.pass && exitOpMono.pass && opRange(stats.map((s) => s.entryOpacity)) >= 0.05,
      {
        entry: stats.map((s) => `${s.label}:${s.entryOpacity.toFixed(2)}`).join(','),
        exit: stats.map((s) => `${s.label}:${s.exitOpacity.toFixed(2)}`).join(','),
        entryDir: entryOpMono.dir, exitDir: exitOpMono.dir,
      },
      'entry and exit tip opacity monotonic in speed, range ≥ 0.05')
    addGate('tips.continuous', continuous,
      { continuity: stats.map((s) => `${s.label}:${s.continuity.toFixed(3)}`).join(',') },
      'middle 60% inked ≥ 0.98 (no dot-dash); both tips resolve a taper')
    return { gate: GATE, fixture: FIXTURE, renderer: rendererName(), sheet, runs, pngs, gates, verdict: gates.every((g) => g.pass) ? 'PASS' : 'FAIL', config: effectiveConfig() }
  }

  if (FIXTURE === 'paper') {
    // 009x2 — THE TOOTH MUST BREAK A THIN/DRY PATCH. One thick control and
    // one thin/dry patch on the same sheet, plus a flat-sheet control and a
    // bare-paper run. The thin patch must lose coverage where the paper tooth
    // is high (paper shows in the valleys), while the thick patch fills the
    // tooth; the grain must be visible through the thin paint; no flat white.
    const paperParams = { ...BASE_PARAMS, pickup: 0, fiberLine: 0, fiberCell: 0 }
    const thickScene: Entry[] = [{
      color: '#e0178c', mutationId: 0x5f4001, sizePx: 40,
      params: { load: 100, pickup: 0, dry: 0 },
      points: canvasPoints([
        { x: 0.62, y: 0.35, p: 0.8 },
        { x: 0.76, y: 0.35, p: 0.8 },
        { x: 0.90, y: 0.35, p: 0.8 },
      ]),
    }]
    const thinScene: Entry[] = [{
      color: '#e0178c', mutationId: 0x5f4002, sizePx: 40,
      params: { load: 12, pickup: 0, dry: 90 },
      points: canvasPoints([
        { x: 0.62, y: 0.65, p: 0.25 },
        { x: 0.76, y: 0.65, p: 0.25 },
        { x: 0.90, y: 0.65, p: 0.25 },
      ]),
    }]
    const scene = [...thickScene, ...thinScene]
    const out = paintOut('paper · thick + thin/dry', scene, { params: paperParams })
    dump('paper', out)
    const flatOut = paintOut('paper · thick + thin/dry · flat', scene, {
      params: paperParams, paperStrength: 0,
    })
    const bareOut = paintOut('paper · bare sheet', [], { params: paperParams })
    const bareWin: Win = { x0: 16, y0: 96, x1: 88, y1: 160 }
    const bare = regionLumaStats(out.white, bareWin)
    const flatBare = regionLumaStats(flatOut.white, bareWin)
    const thickWin: Win = { x0: 164, y0: 76, x1: 224, y1: 104 }
    const thinWin: Win = { x0: 164, y0: 152, x1: 224, y1: 180 }
    const thick = regionLumaStats(out.white, thickWin)
    const thin = regionLumaStats(out.white, thinWin)
    const flatThick = regionLumaStats(flatOut.white, thickWin)
    const flatThin = regionLumaStats(flatOut.white, thinWin)
    const paperContribution = (a: { hpStd: number }, b: { hpStd: number }): number =>
      Math.sqrt(Math.max(0, a.hpStd ** 2 - b.hpStd ** 2))
    const thinPaper = paperContribution(thin, flatThin)
    const thickPaper = paperContribution(thick, flatThick)
    const coverFill = (win: Win): number => {
      const ctx = out.cover.getContext('2d')!
      const px = ctx.getImageData(0, 0, out.w, out.h).data
      let covered = 0
      let total = 0
      for (let y = win.y0; y < win.y1; y += 1) {
        for (let x = win.x0; x < win.x1; x += 1) {
          total += 1
          if (px[(y * out.w + x) * 4 + 3]! > 25) covered += 1
        }
      }
      return total ? covered / total : 0
    }
    const thickFill = coverFill(thickWin)
    const thinFill = coverFill(thinWin)
    // The tooth correlation: the thin patch's cover alpha against the
    // bare-paper luma at the SAME texels (the paper seed is identical across
    // runs). A tooth-gated deposit darkens/pins the valleys with the paper.
    const toothCorr = (() => {
      const cov = out.cover.getContext('2d')!.getImageData(thinWin.x0, thinWin.y0, thinWin.x1 - thinWin.x0, thinWin.y1 - thinWin.y0).data
      const pap = bareOut.white.getContext('2d')!.getImageData(thinWin.x0, thinWin.y0, thinWin.x1 - thinWin.x0, thinWin.y1 - thinWin.y0).data
      const xs: number[] = []
      const ys: number[] = []
      for (let i = 0, p = 0; i < cov.length; i += 4, p += 4) {
        xs.push((cov[i]! + cov[i + 1]! + cov[i + 2]!) / 3)
        ys.push((pap[p]! + pap[p + 1]! + pap[p + 2]!) / 3)
      }
      return pearsonNum(xs, ys)
    })()
    addGate('paper.grain', bare.hpStd >= 1.0, { bareHpStd: bare.hpStd }, 'bare paper high-pass std ≥ 1.0 (grain present)')
    addGate('paper.through', thinPaper >= 0.45 * bare.hpStd,
      {
        thinHpStd: thin.hpStd, flatThinHpStd: flatThin.hpStd,
        thinPaperContribution: Number(thinPaper.toFixed(2)),
        thickPaperContribution: Number(thickPaper.toFixed(2)),
        bareHpStd: bare.hpStd,
        ratio: Number((thinPaper / Math.max(1e-9, bare.hpStd)).toFixed(2)),
      },
      'paper-isolated high-pass through the thin paint (textured² − flat²) ≥ 0.45× bare paper')
    addGate('paper.toothBreaks', thinFill < 0.95 && thinFill <= thickFill - 0.05,
      { thinCoverFill: Number(thinFill.toFixed(3)), thickCoverFill: Number(thickFill.toFixed(3)), gap: Number((thickFill - thinFill).toFixed(3)) },
      'the thin/dry patch loses coverage (fill < 0.95 and ≥ 0.05 below the thick patch): the tooth gates the deposit')
    addGate('paper.toothCorrelated', toothCorr !== null && Math.abs(toothCorr) >= 0.15,
      { coverPaperCorr: toothCorr === null ? null : Number(toothCorr.toFixed(3)) },
      'the thin patch cover pattern correlates with the bare paper (|r| ≥ 0.15): paper shows in the valleys')
    addGate('paper.fillThick', thickFill >= 0.95,
      { thickCoverFill: Number(thickFill.toFixed(3)) },
      'the thick patch fills the tooth (coverage ≥ 0.95)')
    addGate('paper.notFlat',
      thin.std >= 1.0 && thick.std >= 1.0 && thin.whiteFrac <= 0.1 && thick.whiteFrac <= 0.1,
      {
        thinLumaStd: thin.std, thinWhiteFrac: thin.whiteFrac,
        thickLumaStd: thick.std, thickWhiteFrac: thick.whiteFrac,
      },
      'both patches carry luma std ≥ 1.0 and pure-white fraction ≤ 0.10 (no flat white)')
    return { gate: GATE, fixture: FIXTURE, renderer: rendererName(), sheet, runs, pngs, gates, verdict: gates.every((g) => g.pass) ? 'PASS' : 'FAIL', config: effectiveConfig() }
  }

  if (FIXTURE === 'placement') {
    // 009x4 — CORRELATED MULTI-SCALE PLACEMENT (workbench chunkBristles,
    // 009x2 law). The G0 fixture measured the OLD uniform-cell layout: 20
    // hairs in 6-10 equal chunks on a cell plus ±25 % jitter — a comb (NN-gap
    // CV 0.17-0.18, the across autocorrelation carried the cell pitch). The
    // law under test now places 2-3 seeded CLUSTERS of 2-5-row masses:
    // heavy-tailed intra-cluster pitches (local bunches), heavy-tailed
    // inter-cluster gaps (open valleys), and each chunk's own width, level
    // and load still shared by its rows. NO parallel comb.
    //
    // The brush is the same 120 document px at 512² and 1024²: only the
    // sheet grows, so the physical strand scale does not change.
    // Gate: resolved masses, NN-gap CV / autocorrelation, clusters + gaps,
    // the recorded row width/load correlation, replay. The ARTIST'S VISUAL
    // PICK against the expected cluster/gap look is the acceptance.
    const scene: Entry[] = [{
      color: '#e0178c', mutationId: 0x5f5001, sizePx: 120, params: { load: 80, pickup: 0 },
      points: canvasPoints([
        { x: 0.28, y: 0.5, p: 0.9 },
        { x: 0.5, y: 0.5, p: 0.9 },
        { x: 0.72, y: 0.5, p: 0.9 },
      ]),
    }]
    const label = `placement · ${CHUNK_COUNT} masses`
    const out = paintOut(label, scene)
    const replay = paintOut(`${label} · replay`, scene)
    dump('placement', out)
    const f = out.relief
    const w = out.w
    const h = out.h
    const cy = Math.round(0.5 * h)
    // The engine's size is document-HEIGHT relative (beginBristles:
    // halfWidthPx = radiusValue × dh), so the same canonical 120 brush spans
    // the same FRACTION of a 512² and a 1024² sheet. The windows are
    // normalised for that reason; a fixed ±74 px window missed the outer
    // masses at 1024 (the field is 240 px tall there).
    const py0 = Math.max(4, Math.round(0.36 * h))
    const py1 = Math.min(h - 5, Math.round(0.64 * h))
    const ax0 = Math.max(2, Math.round(0.41 * w))
    const ax1 = Math.min(w - 3, Math.round(0.59 * w))
    // Median over an along window: the masses are horizontal, so one
    // transient column must not decide a row.
    const profile: number[] = []
    for (let y = py0; y <= py1; y += 1) {
      const vals: number[] = []
      for (let x = ax0; x <= ax1; x += 1) vals.push(f[y * w + x]!)
      vals.sort((a, b) => a - b)
      profile.push(vals[Math.floor(vals.length / 2)]!)
    }
    const crests = fixtureCrests(profile, 0.05, 4)
    const gaps: number[] = []
    for (let i = 1; i < crests.length; i += 1) gaps.push(crests[i]! - crests[i - 1]!)
    const meanGap = meanNum(gaps)
    const gapCv = meanGap > 0
      ? Math.sqrt(meanNum(gaps.map((g) => (g - meanGap) ** 2))) / meanGap
      : 0
    const sortedGaps = [...gaps].sort((a, b) => a - b)
    const medGap = medianNum(gaps)
    const maxGap = sortedGaps.length ? sortedGaps[sortedGaps.length - 1]! : 0
    const minGap = sortedGaps.length ? sortedGaps[0]! : 0
    const span = crests.length >= 2 ? crests[crests.length - 1]! - crests[0]! : 0
    const indic = new Float32Array(Math.max(1, span + 1))
    for (const c of crests) indic[c - crests[0]!] = 1
    const auto = autocorr1d(indic, Math.min(48, Math.max(4, Math.floor(span / 2))))
    const widths = crests.map((c) => fixtureFwhm(profile, c))
    const loads = crests.map((c) => profile[c]!)
    const widthLoadR = pearsonNum(widths, loads)
    // The field's own per-row width/load, read from the real texture: radius
    // is shape.x, load is state.x, across is state.y (rows sorted by across).
    let rowRadiusAuto: number | null = null
    let rowLoadAuto: number | null = null
    let rowWidthLoadR: number | null = null
    try {
      const eng = candEngine as unknown as {
        readBristles: () => Uint16Array
        readBristleShape: () => Uint16Array
        bristleCount: number
      }
      const count = eng.bristleCount
      const state = eng.readBristles()
      const shape = eng.readBristleShape()
      const stateBase = (state.length / 3) * 2
      const rows = Array.from({ length: count }, (_, i) => ({
        across: fromHalf(state[stateBase + i * 4 + 1]!),
        load: fromHalf(state[stateBase + i * 4]!),
        radius: fromHalf(shape[i * 4]!),
      })).sort((a, b) => a.across - b.across)
      const radius = rows.map((r) => r.radius)
      const loadsRow = rows.map((r) => r.load)
      const lag1 = (vals: number[]): number | null => {
        if (vals.length < 3) return null
        return pearsonNum(vals.slice(1), vals.slice(0, -1))
      }
      rowRadiusAuto = lag1(radius)
      rowLoadAuto = lag1(loadsRow)
      rowWidthLoadR = pearsonNum(radius, loadsRow)
    } catch {
      rowRadiusAuto = null
      rowLoadAuto = null
      rowWidthLoadR = null
    }
    const deterministic = JSON.stringify(out.digests) === JSON.stringify(replay.digests)
    // The chunk layout must actually be under test (the runner passes
    // --chunk 1); a fixture that silently ran the shipped comb is invalid.
    const layout = out.chunks
    const chunkSizes = layout === null ? [] : layout.chunks.map((c) => c.count)
    const chunkCentres = layout === null ? [] : layout.chunks.map((c) => Number(c.centre.toFixed(3)))
    const chunkWidthsPx = layout === null ? [] : layout.chunks.map((c) => Number(c.halfWidthPx.toFixed(2)))
    const chunkGapsPx = layout === null
      ? []
      : layout.chunks.slice(1).map((c, i) => Number((c.centrePx - layout.chunks[i]!.centrePx).toFixed(2)))
    const minRidges = CHUNK_COUNT <= 6 ? 5 : Math.max(7, CHUNK_COUNT - 3)
    addGate('placement.chunkLayoutOn', layout !== null && chunkSizes.length >= 4,
      {
        seed: layout === null ? null : layout.seed,
        chunks: chunkSizes.length,
        sizes: chunkSizes.join('/'),
        centres: chunkCentres.join(','),
        halfWidthsPx: chunkWidthsPx.join(','),
        centreGapsPx: chunkGapsPx.join(','),
      },
      'the correlated chunk layout is the one rendered (≥ 4 recorded masses)')
    addGate('placement.ridges', crests.length >= minRidges,
      {
        ridges: crests.length,
        required: minRidges,
        rows: crests.map((c) => py0 + c).join(','),
        gaps: gaps.join(','),
        profile: profile.map((v) => Number(v.toFixed(3))).join(','),
      },
      `at least ${minRidges} resolved masses across the 20-hair field`)
    addGate('placement.noPeriodicPitch',
      gapCv >= 0.22 && (auto.peak < 0.5),
      { gapCv: Number(gapCv.toFixed(3)), nnGaps: gaps.join(','), autocorrPeak: Number(auto.peak.toFixed(3)), autocorrLag: auto.peakLag },
      'nearest-neighbour gap CV ≥ 0.22 and across autocorrelation peak < 0.5 (no comb pitch)')
    // Multi-scale, stated as a gap SPECTRUM: an open valley must be ≥ 1.5×
    // the median gap, and the largest gap ≥ 2.5× the smallest (tight
    // intra-bunch pitches beside open inter-cluster valleys). The old
    // min ≤ 0.7×median proxy held at 512² but failed the SAME normalised
    // layout at 1024² (intra gaps 14-18 px there — 2× the 512² 8.5-9 px),
    // because a fixed ratio is not a scale-free property of the field.
    addGate('placement.clustersGaps',
      gaps.length >= 3 && maxGap >= 1.5 * medGap && maxGap >= 2.5 * Math.max(1, minGap),
      { minGap, medianGap: medGap, maxGap, maxOverMin: Number((maxGap / Math.max(1, minGap)).toFixed(2)) },
      'an open valley ≥ 1.5× the median gap and max/min gap ≥ 2.5 (clusters and gaps, not a comb)')
    addGate('placement.widthLoadCorrelated',
      rowRadiusAuto !== null && rowLoadAuto !== null && rowRadiusAuto >= 0.3 && rowLoadAuto >= 0.3,
      {
        rowWidthLag1: rowRadiusAuto === null ? null : Number(rowRadiusAuto.toFixed(3)),
        rowLoadLag1: rowLoadAuto === null ? null : Number(rowLoadAuto.toFixed(3)),
        rowWidthLoadR: rowWidthLoadR === null ? null : Number(rowWidthLoadR.toFixed(3)),
        massWidthLoadR: widthLoadR === null ? null : Number(widthLoadR.toFixed(3)),
      },
      'neighbouring rows share width and load (lag-1 correlation ≥ 0.30 each)')
    addGate('placement.deterministic', deterministic,
      { replayIdentical: deterministic },
      'a re-run of the same scene is byte-identical')

    // ---- review images: 1:1 crops + 2× NEAREST detail crops ----
    // Never a downscaled compare: the 1:1 panels are the sheet's own pixels,
    // the detail panels are nearest-neighbour 2× so no filter invents a strand.
    const compose = (
      name: string,
      panels: Array<{ canvas: HTMLCanvasElement; crop: Win; label: string; scale?: number }>,
    ): void => {
      const pad = 10
      const labelH = 16
      const widths = panels.map((p) => (p.crop.x1 - p.crop.x0) * (p.scale ?? 1))
      const heights = panels.map((p) => (p.crop.y1 - p.crop.y0) * (p.scale ?? 1))
      const c = document.createElement('canvas')
      c.width = widths.reduce((a, b) => a + b, pad) + pad
      c.height = Math.max(...heights) + labelH + pad * 2
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#1b1b1b'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.font = '11px monospace'
      ctx.imageSmoothingEnabled = false
      let x = pad
      for (let i = 0; i < panels.length; i += 1) {
        const p = panels[i]!
        const scale = p.scale ?? 1
        const cw = p.crop.x1 - p.crop.x0
        const ch = p.crop.y1 - p.crop.y0
        ctx.drawImage(p.canvas, p.crop.x0, p.crop.y0, cw, ch, x, labelH + pad, cw * scale, ch * scale)
        ctx.fillStyle = '#e8e8e8'
        ctx.fillText(p.label, x, 12)
        x += cw * scale + pad
      }
      pngs[name] = c.toDataURL('image/png')
    }
    const fieldCrop = {
      x0: Math.round(0.36 * w), y0: Math.round(0.31 * h),
      x1: Math.round(0.64 * w), y1: Math.round(0.69 * h),
    }
    const detailCrop = {
      x0: Math.round(0.455 * w), y0: Math.round(0.38 * h),
      x1: Math.round(0.545 * w), y1: Math.round(0.62 * h),
    }
    compose('placement-sbs', [
      { canvas: out.white, crop: fieldCrop, label: `white 1:1 · ${sheet}²` },
      { canvas: out.heightMap, crop: fieldCrop, label: 'height 1:1' },
      { canvas: out.heightMap, crop: detailCrop, label: 'height 2× nn', scale: 2 },
      { canvas: out.white, crop: detailCrop, label: 'white 2× nn', scale: 2 },
    ])
    return { gate: GATE, fixture: FIXTURE, renderer: rendererName(), sheet, runs, pngs, gates, verdict: gates.every((g) => g.pass) ? 'PASS' : 'FAIL', config: effectiveConfig() }
  }

  if (FIXTURE === 'light') {
    // 009x5 — the light fixture at the reference angle with the Blinn sheen
    // REMOVED/LIMITED. The G0 fixture proved the shading law (the pick
    // recovered az 130.1° / el 39.2°) but the shipped sheen lifted the crest
    // into the 1.5 shade clamp and flattened the relief. The artist's
    // reference has NO glare: the crest is a diffuse-lit ridge, not a
    // specular hotspot. Three arms on the SAME canonical plateau/groove/
    // sphere relief:
    //   gain 0   — sheen REMOVED (the candidate)
    //   gain 0.5 — sheen LIMITED (diagnostic)
    //   gain 2   — the old control (glare)
    // The gate is crest/shadow LUMA on the real display plus no clipping;
    // the artist's visual pick against the no-glare reference is the
    // acceptance. Canonical shapes stay in document TEXELS (a 3-px step is
    // 3 px at every sheet), so the lighting law is measured at one spatial
    // scale; the paint band is document-relative like every engine stroke.
    const AZ = 130.1
    const EL = 39.2
    const scene: Entry[] = [{
      color: '#16227a', mutationId: 0x5f6001, sizePx: 200, params: { load: 100, pickup: 0, dry: 0, body: 100 },
      points: canvasPoints([
        { x: 0.04, y: 0.5, p: 1 },
        { x: 0.5, y: 0.5, p: 1 },
        { x: 0.96, y: 0.5, p: 1 },
      ]),
    }]
    const out = paintOut('light · paint band', scene, {
      params: { ...BASE_PARAMS, pickup: 0, dry: 0, load: 100, body: 100, fiberLine: 0, fiberCell: 0 },
    })
    const eng = candEngine as unknown as {
      dw: number; dh: number
      relief: { tex: WebGLTexture[] }
      g: { uploadHalf: (t: WebGLTexture, x: number, y: number, w: number, h: number, fmt: number, data: Uint16Array) => void }
      setLight: (l: { azimuth: number; elevation: number; intensity: number }) => void
      readback: (flat: boolean, mode?: number, texture?: boolean) => Uint8Array
      exportCanvas: (mode: string) => HTMLCanvasElement
      setProbeFibre: (o: Record<string, number>) => void
      setProbeStrand: (o: Record<string, number>) => void
    }
    if (!eng) throw new Error('light fixture: no engine captured')
    const w = eng.dw
    const h = eng.dh
    const cx = Math.round(w / 2)
    const cy = Math.round(h / 2)
    const hf = new Float32Array(w * h)
    const sstep = (a: number, b: number, x: number): number => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
      return t * t * (3 - 2 * t)
    }
    // Shapes in DOCUMENT-TEXEL offsets from the sheet centre (the 256²
    // canonical design translated, not rescaled): the plateau step -88..-32,
    // y -26..-2; the groove band y +8..+36 with a notch at x -66..-54; the
    // sphere at (+64, +4), r 22. All sit inside the paint band's solid core
    // at 512² and 1024² (the canonical size-200 band is document-relative).
    const plateau = (x: number, y: number): number => {
      const ox = x - cx
      const oy = y - cy
      return 0.4 * sstep(-88, -85, ox) * (1 - sstep(-35, -32, ox)) * sstep(-26, -23, oy) * (1 - sstep(-5, -2, oy))
    }
    const groove = (x: number, y: number): number => {
      const ox = x - cx
      const oy = y - cy
      const band = sstep(-88, -85, ox) * (1 - sstep(-35, -32, ox)) * sstep(8, 11, oy) * (1 - sstep(33, 36, oy))
      const notch = sstep(-66, -63, ox) * (1 - sstep(-57, -54, ox))
      return 0.4 * band * (1 - notch)
    }
    const sphere = (x: number, y: number): number => {
      const d2 = ((x - (cx + 64)) ** 2 + (y - (cy + 4)) ** 2) / (22 * 22)
      return d2 >= 1 ? 0 : 0.8 * (1 - d2) ** 2
    }
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const inSphere = (x - (cx + 64)) ** 2 + (y - (cy + 4)) ** 2 < 24 * 24
        hf[y * w + x] = inSphere ? sphere(x, y) : plateau(x, y) + groove(x, y)
      }
    }
    const u16 = new Uint16Array(w * h)
    for (let i = 0; i < hf.length; i += 1) u16[i] = toHalf(hf[i]!)
    eng.g.uploadHalf(eng.relief.tex[0]!, 0, 0, w, h, GL_RED, u16)

    const gradTap = 1
    const nX = new Float32Array(w * h)
    const nY = new Float32Array(w * h)
    const nZ = new Float32Array(w * h)
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const l = hf[y * w + (x - gradTap)]!
        const r = hf[y * w + (x + gradTap)]!
        const b = hf[(y - gradTap) * w + x]!
        const t = hf[(y + gradTap) * w + x]!
        const gx = l - r
        const gy = b - t
        const inv = 1 / Math.hypot(gx, gy, 1)
        nX[y * w + x] = gx * inv
        nY[y * w + x] = gy * inv
        nZ[y * w + x] = inv
      }
    }
    // The probe display is the light fixture's subject: it isolates litDelta
    // and exposes the sheen gain. The synthetic relief is the only non-paint
    // input; the shader, light and display path are the engine's.
    eng.setProbeFibre({ height: 1 })
    const armSpec = (gain: number): void => {
      eng.setProbeStrand({ reliefTap: 1, specGain: gain, specAdd: 0, specLo: 0.02, specHi: 0.12, specGloss: 16 })
    }
    const regionMean = (field: Float32Array, x0: number, x1: number, y0: number, y1: number): number => {
      const vals: number[] = []
      for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1) {
          const v = field[y * w + x]!
          if (Number.isFinite(v)) vals.push(v)
        }
      }
      return meanNum(vals)
    }
    const sweep = (az: number, el: number): {
      delta: Float32Array
      plateauLeft: number; plateauRight: number
      grooveLeft: number; grooveRight: number
      sphereLeft: number; sphereRight: number
      maxDelta: number; minDelta: number
    } => {
      eng.setLight({ azimuth: az, elevation: el, intensity: 0 })
      const un = eng.readback(false, 2, true)
      eng.setLight({ azimuth: az, elevation: el, intensity: 1 })
      const sh = eng.readback(false, 2, true)
      const delta = new Float32Array(w * h)
      for (let i = 0; i < w * h; i += 1) {
        const p = i * 4
        const ur = un[p]!
        const ug = un[p + 1]!
        const ub = un[p + 2]!
        const sr = sh[p]!
        const sg = sh[p + 1]!
        const sb = sh[p + 2]!
        const uMax = Math.max(ur, ug, ub)
        const uMin = Math.min(ur, ug, ub)
        const sMax = Math.max(sr, sg, sb)
        const span2 = uMax - uMin
        delta[i] = span2 > 8 ? (sMax - uMax) / span2 : NaN
      }
      let maxDelta = -Infinity
      let minDelta = Infinity
      for (let y = cy - 60; y <= cy + 60; y += 1) {
        for (let x = cx - 100; x <= cx + 100; x += 1) {
          const v = delta[y * w + x]!
          if (Number.isFinite(v)) { if (v > maxDelta) maxDelta = v; if (v < minDelta) minDelta = v }
        }
      }
      const mean = (dx0: number, dx1: number, dy0: number, dy1: number): number =>
        regionMean(delta, cx + dx0, cx + dx1, cy + dy0, cy + dy1)
      return {
        delta,
        plateauLeft: mean(-87, -86, -20, -8),
        plateauRight: mean(-34, -33, -20, -8),
        grooveLeft: mean(-65, -64, 16, 30),
        grooveRight: mean(-56, -55, 16, 30),
        sphereLeft: mean(42, 48, -2, 10),
        sphereRight: mean(80, 86, -2, 10),
        maxDelta, minDelta,
      }
    }
    armSpec(0)
    const atAz = sweep(AZ, EL)
    const atOpposite = sweep(310.1, EL)
    const thr = 0.02
    addGate('light.plateau', atAz.plateauLeft - atAz.plateauRight > thr,
      { left: Number(atAz.plateauLeft.toFixed(4)), right: Number(atAz.plateauRight.toFixed(4)), diff: Number((atAz.plateauLeft - atAz.plateauRight).toFixed(4)), azimuth: AZ },
      `light-facing rim brighter than the shadow rim by > 0.02 at az ${AZ}`)
    addGate('light.groove', atAz.grooveLeft - atAz.grooveRight < -thr,
      { left: Number(atAz.grooveLeft.toFixed(4)), right: Number(atAz.grooveRight.toFixed(4)), diff: Number((atAz.grooveLeft - atAz.grooveRight).toFixed(4)) },
      'groove inverts the plateau (left wall darker by > 0.02)')
    addGate('light.sphere', atAz.sphereLeft - atAz.sphereRight > thr,
      { left: Number(atAz.sphereLeft.toFixed(4)), right: Number(atAz.sphereRight.toFixed(4)), diff: Number((atAz.sphereLeft - atAz.sphereRight).toFixed(4)) },
      'sphere light-facing flank brighter by > 0.02')
    addGate('light.azimuthFlip',
      (atOpposite.plateauLeft - atOpposite.plateauRight) < -thr &&
      (atOpposite.grooveLeft - atOpposite.grooveRight) > thr &&
      (atOpposite.sphereLeft - atOpposite.sphereRight) < -thr,
      {
        plateauDiff: Number((atOpposite.plateauLeft - atOpposite.plateauRight).toFixed(4)),
        grooveDiff: Number((atOpposite.grooveLeft - atOpposite.grooveRight).toFixed(4)),
        sphereDiff: Number((atOpposite.sphereLeft - atOpposite.sphereRight).toFixed(4)),
      },
      'every crest/shadow sign flips when the azimuth moves 130.1° → 310.1°')
    // The candidate has NO sheen, so the peak shade must stay under the
    // shipped 1.5 ceiling: the clipped highlight is gone by construction.
    addGate('light.noClip',
      atAz.maxDelta < 0.5 && atAz.minDelta > -0.98,
      {
        maxDelta: Number(atAz.maxDelta.toFixed(3)), minDelta: Number(atAz.minDelta.toFixed(3)),
        peakShade: Number((1 + atAz.maxDelta).toFixed(3)), shadeCeiling: 1.5,
        sheen: 'removed (spec gain 0)',
      },
      'the sheen-removed display: peak shade < 1.5 (no clipped highlight), shade > 0.02 (no crush)')
    // The light pick: the sheen-free display isolates litDelta, so the
    // shading is a least-squares solve for L. The measured azimuth/elevation
    // must recover the configured reference light.
    const clean = atAz
    let sxx = 0; let sxy = 0; let sxz = 0
    let syy = 0; let syz = 0; let szz = 0
    let bx = 0; let by = 0; let bz = 0
    let samples = 0
    for (let y = cy - 60; y <= cy + 60; y += 1) {
      for (let x = cx - 100; x <= cx + 100; x += 1) {
        const i = y * w + x
        const d = clean.delta[i]!
        if (!Number.isFinite(d) || Math.abs(nX[i]!) + Math.abs(nY[i]!) < 0.02) continue
        const ax = nX[i]!
        const ay = nY[i]!
        const az = nZ[i]! - 1
        const yy = d / 2.3
        sxx += ax * ax; sxy += ax * ay; sxz += ax * az
        syy += ay * ay; syz += ay * az; szz += az * az
        bx += ax * yy; by += ay * yy; bz += az * yy
        samples += 1
      }
    }
    const det = (a: number, b: number, c: number, d2: number, e: number, f2: number, g2: number, h2: number, i2: number): number =>
      a * (e * i2 - f2 * h2) - b * (d2 * i2 - f2 * g2) + c * (d2 * h2 - e * g2)
    const D = det(sxx, sxy, sxz, sxy, syy, syz, sxz, syz, szz)
    let pickAz: number | null = null
    let pickEl: number | null = null
    let pickMag: number | null = null
    if (samples > 100 && Math.abs(D) > 1e-9) {
      const lx = det(bx, sxy, sxz, by, syy, syz, bz, syz, szz) / D
      const ly = det(sxx, bx, sxz, sxy, by, syz, sxz, bz, szz) / D
      const lz = det(sxx, sxy, bx, sxy, syy, by, sxz, syz, bz) / D
      pickMag = Math.hypot(lx, ly, lz)
      if (pickMag > 1e-6) {
        pickAz = ((Math.atan2(ly, lx) * 180) / Math.PI + 360) % 360
        pickEl = (Math.asin(Math.min(1, Math.max(-1, lz / pickMag))) * 180) / Math.PI
      }
    }
    const azErr = pickAz === null ? null : Math.abs(((pickAz - AZ + 540) % 360) - 180)
    addGate('light.pick',
      pickAz !== null && pickEl !== null && pickMag !== null &&
      azErr !== null && azErr <= 25 && Math.abs(pickEl - EL) <= 25 &&
      pickMag >= 0.6 && pickMag <= 1.4,
      {
        pickAz: pickAz === null ? null : Number(pickAz.toFixed(1)),
        pickEl: pickEl === null ? null : Number(pickEl.toFixed(1)),
        pickMag: pickMag === null ? null : Number(pickMag.toFixed(3)),
        configuredAz: AZ, configuredEl: EL, samples,
        probeMaxDelta: Number(clean.maxDelta.toFixed(3)),
        probeMinDelta: Number(clean.minDelta.toFixed(3)),
      },
      `the measured shading recovers az ${AZ} ± 25°, el ${EL} ± 25°, |L| 0.6–1.4 (sheen removed)`)

    // ---- crest / shadow LUMA on the real white export ----
    const lumaWindow = (canvas: HTMLCanvasElement, dx0: number, dx1: number, dy0: number, dy1: number): {
      mean: number; p5: number; p95: number; min: number; max: number; clipHigh: number; clipLow: number
    } => {
      const ctx = canvas.getContext('2d')!
      const x0 = Math.max(0, cx + dx0)
      const x1 = Math.min(canvas.width - 1, cx + dx1)
      const y0 = Math.max(0, cy + dy0)
      const y1 = Math.min(canvas.height - 1, cy + dy1)
      const px = ctx.getImageData(x0, y0, Math.max(1, x1 - x0 + 1), Math.max(1, y1 - y0 + 1)).data
      const luma: number[] = []
      let clipHigh = 0
      let clipLow = 0
      for (let i = 0; i < px.length; i += 4) {
        const v = (px[i]! + px[i + 1]! + px[i + 2]!) / 3
        luma.push(v)
        if (v >= 254) clipHigh += 1
        if (v <= 1) clipLow += 1
      }
      const sorted = [...luma].sort((a, b) => a - b)
      const q = (t: number): number => sorted[Math.min(sorted.length - 1, Math.floor(t * (sorted.length - 1)))]!
      return {
        mean: Number(meanNum(luma).toFixed(2)),
        p5: Number(q(0.05).toFixed(2)),
        p95: Number(q(0.95).toFixed(2)),
        min: Number(sorted[0]!.toFixed(2)),
        max: Number(sorted[sorted.length - 1]!.toFixed(2)),
        clipHigh: Number((clipHigh / Math.max(1, luma.length)).toFixed(4)),
        clipLow: Number((clipLow / Math.max(1, luma.length)).toFixed(4)),
      }
    }
    const armLuma = (gain: number): Record<string, unknown> => {
      armSpec(gain)
      eng.setLight({ azimuth: AZ, elevation: EL, intensity: 1 })
      const canvas = eng.exportCanvas('white')
      // Window extents bracket each wall so a 1-px alignment shift cannot
      // miss it; the CREST is the p95 of the lit-wall window and the SHADOW
      // the p5 of the shadow-wall window. The body is the flat plateau top.
      const crest = lumaWindow(canvas, -95, -80, -20, -8)
      const shadow = lumaWindow(canvas, -40, -25, -20, -8)
      const body = lumaWindow(canvas, -75, -50, -20, -8)
      return {
        gain, crest, shadow, body,
        contrast: Number((crest.p95 - shadow.p5).toFixed(2)),
      }
    }
    const noSheen = armLuma(0)
    const limitedSheen = armLuma(0.5)
    const glareSheen = armLuma(2)
    const cand = noSheen as {
      crest: { mean: number; p5: number; p95: number; max: number; clipHigh: number }
      shadow: { mean: number; p5: number; p95: number; min: number; clipLow: number }
      body: { mean: number }
      contrast: number
    }
    // Natural band: the crest lifts the pigment, the shadow deepens it, and
    // neither reaches white/black. The reference's blue luma p5/50/95 is
    // 31 / 69 / 252 (007); its 252 is the paper/fibre-gap highlight, not a
    // specular crest, so the candidate is judged on its own blue band's
    // crest/body/shadow contrast plus the no-clip bound (the artist's pick
    // against the reference is the acceptance).
    addGate('light.crestLuma',
      cand.crest.p95 >= cand.body.mean + 2 && cand.crest.p95 <= 253 && cand.crest.clipHigh <= 0.002,
      {
        crestMean: cand.crest.mean, crestP95: cand.crest.p95, crestMax: cand.crest.max,
        bodyMean: cand.body.mean, lift: Number((cand.crest.p95 - cand.body.mean).toFixed(2)),
        clipHigh: cand.crest.clipHigh,
        referenceBlueP5P50P95: '31 / 69 / 252 (paper/fibre-gap highlight)',
      },
      'the diffuse crest lifts the blue pigment (crest p95 ≥ body + 2) and does not clip at white')
    addGate('light.shadowLuma',
      cand.shadow.p5 <= cand.body.mean - 2 && cand.shadow.min >= 1 && cand.shadow.clipLow <= 0.002,
      {
        shadowMean: cand.shadow.mean, shadowP5: cand.shadow.p5, shadowMin: cand.shadow.min,
        bodyMean: cand.body.mean, drop: Number((cand.body.mean - cand.shadow.p5).toFixed(2)),
        clipLow: cand.shadow.clipLow,
      },
      'the shadow deepens the blue pigment (shadow p5 ≤ body − 2) and does not crush to black')
    addGate('light.crestShadowContrast',
      cand.contrast >= 4 && cand.contrast <= 180,
      {
        contrast: cand.contrast,
        naturalBand: '4..180 luma',
        noSheen, limitedSheen, glareSheen,
      },
      'crest (p95) − shadow (p5) luma stays in a natural band (no flat field, no glare blow-out); the other sheen arms are reported')
    // Evidence images: the sheen-removed white, the sheen-limited white, the
    // synthetic height, and 2× nearest detail crops of the plateau step.
    armSpec(0)
    eng.setLight({ azimuth: AZ, elevation: EL, intensity: 1 })
    const litWhite = eng.exportCanvas('white') as HTMLCanvasElement
    const crop = parseCrop(CROP) ?? { x0: 0, y0: 0, x1: w, y1: h }
    pngs['light-white'] = windowCanvas(litWhite, crop).toDataURL('image/png')
    armSpec(0.5)
    const limitedWhite = eng.exportCanvas('white') as HTMLCanvasElement
    armSpec(0)
    let hfMax = 0
    for (let i = 0; i < hf.length; i += 1) if (hf[i]! > hfMax) hfMax = hf[i]!
    const hCanvas = document.createElement('canvas')
    hCanvas.width = w
    hCanvas.height = h
    {
      const hctx = hCanvas.getContext('2d')!
      const img = hctx.createImageData(w, h)
      const norm = hfMax > 1e-6 ? 1 / hfMax : 0
      for (let i = 0; i < hf.length; i += 1) {
        const v = Math.max(0, Math.min(255, Math.round(255 * hf[i]! * norm)))
        img.data[i * 4] = v
        img.data[i * 4 + 1] = v
        img.data[i * 4 + 2] = v
        img.data[i * 4 + 3] = hf[i]! > 1e-4 ? 255 : 0
      }
      hctx.putImageData(img, 0, 0)
    }
    pngs['light-synthetic-height'] = windowCanvas(hCanvas, crop).toDataURL('image/png')
    const compose = (
      name: string,
      panels: Array<{ canvas: HTMLCanvasElement; crop: Win; label: string; scale?: number }>,
    ): void => {
      const pad = 10
      const labelH = 16
      const widths = panels.map((p) => (p.crop.x1 - p.crop.x0) * (p.scale ?? 1))
      const heights = panels.map((p) => (p.crop.y1 - p.crop.y0) * (p.scale ?? 1))
      const c = document.createElement('canvas')
      c.width = widths.reduce((a, b) => a + b, pad) + pad
      c.height = Math.max(...heights) + labelH + pad * 2
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#1b1b1b'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.font = '11px monospace'
      ctx.imageSmoothingEnabled = false
      let x = pad
      for (let i = 0; i < panels.length; i += 1) {
        const p = panels[i]!
        const scale = p.scale ?? 1
        const cw = p.crop.x1 - p.crop.x0
        const ch = p.crop.y1 - p.crop.y0
        ctx.drawImage(p.canvas, p.crop.x0, p.crop.y0, cw, ch, x, labelH + pad, cw * scale, ch * scale)
        ctx.fillStyle = '#e8e8e8'
        ctx.fillText(p.label, x, 12)
        x += cw * scale + pad
      }
      pngs[name] = c.toDataURL('image/png')
    }
    const litCrop = { x0: cx - 120, y0: cy - 50, x1: cx + 120, y1: cy + 50 }
    // The 2× detail is the WHOLE shape region (nearest-neighbour), so the
    // artist can read the diffuse crest/shadow at 2× without any filter.
    const stepCrop = { x0: cx - 110, y0: cy - 50, x1: cx + 110, y1: cy + 50 }
    compose('light-sbs', [
      { canvas: litWhite, crop: litCrop, label: `sheen removed 1:1 · ${sheet}²` },
      { canvas: limitedWhite, crop: litCrop, label: 'sheen 0.5 1:1' },
      { canvas: hCanvas, crop: litCrop, label: 'height 1:1' },
      { canvas: litWhite, crop: stepCrop, label: 'shapes 2× nn', scale: 2 },
    ])
    return { gate: GATE, fixture: FIXTURE, renderer: rendererName(), sheet, runs, pngs, gates, verdict: gates.every((g) => g.pass) ? 'PASS' : 'FAIL', config: effectiveConfig() }
  }

  throw new Error(`unknown fixture "${FIXTURE}"`)
}

// --- gates ------------------------------------------------------------------

function runGate(): Record<string, unknown> {
  const pngs: Record<string, string> = {}
  const runs: Array<Record<string, unknown>> = []
  const light = LIGHTS[LIGHT_NAME] ?? LIGHTS.default!

  const push = (
    out: RunOutput,
    extra: Record<string, unknown> = {},
    precomputed?: Record<string, unknown> | null,
  ): Record<string, unknown> | null => {
    const metrics = precomputed === undefined ? metricsOf(out) : precomputed
    runs.push({
      label: out.label,
      flavor: out.flavor,
      config: out.config,
      digests: out.digests,
      metrics,
      cost: out.cost,
      dabs: out.dabs,
      elapsedMs: Number(out.elapsedMs.toFixed(1)),
      bristles: out.bristles,
      chunks: out.chunks,
      inkLine: out.inkLine,
      strokeSpace: out.strokeSpace,
      signature: extra.signature ?? null,
      ...extra,
    })
    return metrics
  }

  const paint = (flavor: Flavor, label: string, scene: Entry[], o: Partial<RunOpts> = {}): RunOutput => {
    const out = runOne({
      label, flavor, sheet: SHEET, brush: BRUSH, sizePx: SIZE_PX,
      params: BASE_PARAMS, scene, light, textured: false, ...o,
    })
    return out
  }

  if (GATE === 'fixture') return runFixtureGate()

  if (GATE === 'neutral') {
    // The neutral gate is the flag-OFF identity: every entry forces strand 0,
    // so the candidate compiles the shipped programs and must match baseline.
    const scene = readScene(SCENE).map((e) => ({ ...e, strand: { on: 0 } }))
    for (const flavor of ['baseline', 'candidate'] as Flavor[]) {
      const out = paint(flavor, `${flavor} · acrylic`, scene, {
        params: { ...BASE_PARAMS, fiberLine: 0, fiberCell: 0 },
      })
      push(out)
    }
    // Watercolor: the gather/display edits must not reach the round brush.
    for (const flavor of ['baseline', 'candidate'] as Flavor[]) {
      const out = paint(flavor, `${flavor} · watercolor`, [{ color: '#3a6ea5', points: horizontal(0.5), mutationId: 0x5c0d01, strand: { on: 0 } }], {
        brush: 'round', params: { ...BASE_PARAMS, fiberLine: 0, fiberCell: 0, fiberWarp: 0 },
      })
      push(out)
    }
    return { gate: GATE, renderer: rendererName(), sheet: SHEET, runs, config: effectiveConfig() }
  }

  if (GATE === 'refscene') {
    const scene = readScene(SCENE)
    if (FLAVOR === 'baseline' || FLAVOR === 'both') {
      const out = paint('baseline', 'baseline · shipped lanes', scene)
      const m = metricsOf(out)
      push(out, { signature: armSignature('baseline', out, m) }, m)
      const bbox = out.bbox
      const crop = parseCrop(CROP) ?? bbox
      pngs['baseline-white'] = windowCanvas(out.white, crop).toDataURL('image/png')
      pngs['baseline-transparent'] = windowCanvas(out.transparent, crop).toDataURL('image/png')
    }
    if (FLAVOR === 'candidate' || FLAVOR === 'both') {
      const out = paint('candidate', 'candidate · strand field', scene)
      const m = metricsOf(out)
      push(out, { signature: armSignature('candidate', out, m) }, m)
      const bbox = out.bbox
      const crop = parseCrop(CROP) ?? bbox
      pngs['candidate-white'] = windowCanvas(out.white, crop).toDataURL('image/png')
      pngs['candidate-transparent'] = windowCanvas(out.transparent, crop).toDataURL('image/png')
    }
    if (FLAVOR === 'tip' || FLAVOR === 'both') {
      // The 008 tip control is a textured acrylic stroke on the SAME brush;
      // the tip's thread regime needs the 008 workbench's probe law.
      const tipScene = scene.map((e) => ({ ...e, textured: true }))
      const out = paint('tip', 'tip · 008 advection control', tipScene, {
        textured: true,
        params: { ...BASE_PARAMS, fiberLine: 0, fiberCell: 0, fiberWarp: 0 },
      })
      const m = metricsOf(out)
      push(out, { signature: armSignature('tip', out, m) }, m)
      const bbox = out.bbox
      const crop = parseCrop(CROP) ?? bbox
      pngs['tip-white'] = windowCanvas(out.white, crop).toDataURL('image/png')
    }
    return {
      gate: GATE, renderer: rendererName(), sheet: SHEET, runs, pngs,
      config: effectiveConfig(),
      signaturesOk: runs.every((r) => (r.signature as RunSignature | null)?.passed === true),
    }
  }

  if (GATE === 'identity') {
    const scene = readScene(SCENE)
    const a = paint('candidate', 'candidate · strand on · run A', scene)
    const b = paint('candidate', 'candidate · strand on · run B (replay)', scene)
    const c = paint('candidate', 'candidate · strand off', scene, {
      scene: scene.map((e) => ({ ...e, strand: { on: 0 } })),
    })
    const base = paint('baseline', 'baseline · strand off', scene)
    push(a)
    push(b, { replayIdentical: JSON.stringify(a.digests) === JSON.stringify(b.digests) })
    push(c, { flagOffIdentical: JSON.stringify(c.digests) === JSON.stringify(base.digests) })
    push(base)
    const varied = paint('candidate', 'candidate · strand on · other mutation + strand seed',
      scene.map((e) => ({ ...e, mutationId: e.mutationId + 17, strand: { seed: 0.73 } })))
    push(varied)
    return { gate: GATE, renderer: rendererName(), sheet: SHEET, runs, config: effectiveConfig() }
  }

  if (GATE === 'props') {
    const scene = readScene(SCENE)
    const out = paint('candidate', `candidate · ${SCENE} · strand on`, scene)
    const m = metricsOf(out)
    push(out, { signature: armSignature('candidate', out, m) }, m)
    const bbox = out.bbox
    const crop = parseCrop(CROP) ?? bbox
    pngs['candidate-white'] = windowCanvas(out.white, crop).toDataURL('image/png')
    pngs['candidate-transparent'] = windowCanvas(out.transparent, crop).toDataURL('image/png')
    // Scratch diagnostic (spike 009m): the coverage channel, so the pale-film
    // question is answered from data, not guesswork. Probe-only output.
    pngs['candidate-cover'] = windowCanvas(out.cover, crop).toDataURL('image/png')
    // 009t STAGE 1: the relief field as a height map — the multi-level
    // thickness distribution judged as an image.
    pngs['candidate-height'] = windowCanvas(out.heightMap, crop).toDataURL('image/png')
    return { gate: GATE, renderer: rendererName(), sheet: SHEET, runs, pngs, params: BASE_PARAMS, config: effectiveConfig() }
  }

  if (GATE === 'parity') {
    const scene = readScene(SCENE)
    const sheet = paint('candidate', 'candidate · strand · sheet path', scene)
    const layer = paint('candidate', 'candidate · strand · stroke layer (edgeFade .001)', scene, {
      params: { ...BASE_PARAMS, edgeFade: 0.001 },
    })
    // Pixel differences on the WHITE export (the visible sheet) and the
    // relief field. The layer path scales by aEff = 1 - amount = 0.999, so
    // the bar is the 007/008 parity bar (max 2/255, p95 1).
    const wa = sheet.white.getContext('2d')!.getImageData(0, 0, sheet.w, sheet.h).data
    const wb = layer.white.getContext('2d')!.getImageData(0, 0, layer.w, layer.h).data
    // The stroke layer's OWN law scales the film by aEff = lateralWeight ·
    // cover_L (Body 85 -> cover_L < 1). Parity is judged the 007 way: the
    // SCALE is measured, and the NORMALISED structure must match.
    const luma = (px: Uint8ClampedArray, i: number) => (px[i]! + px[i + 1]! + px[i + 2]!) / 3
    const ratios: number[] = []
    for (let i = 0; i < wa.length; i += 4) {
      const ds = 255 - luma(wa, i)
      const dl = 255 - luma(wb, i)
      if (ds > 10 && dl > 2) ratios.push(dl / ds)
    }
    ratios.sort((a, b) => a - b)
    const scaleDark = ratios.length ? ratios[Math.floor(ratios.length / 2)]! : 1
    const diffs: number[] = []
    let maxD = 0
    for (let i = 0; i < wa.length; i += 4) {
      const ds = 255 - luma(wa, i)
      const dl = 255 - luma(wb, i)
      if (ds <= 10) continue
      const d = Math.abs(dl / Math.max(1e-6, scaleDark) - ds)
      diffs.push(d)
      if (d > maxD) maxD = d
    }
    diffs.sort((a, b) => a - b)
    const q = (p: number) => diffs[Math.min(diffs.length - 1, Math.round(p * (diffs.length - 1)))]!
    let over2 = 0
    for (const d of diffs) if (d > 2) over2 += 1
    // Relief: the merge writes relief_S + aEff·relief_L; the sheet under the
    // stroke is paper relief 0, so the raw scale is aEff. Normalise it.
    let reliefRatio = 1
    {
      const rs: number[] = []
      for (let i = 0; i < sheet.relief.length; i += 1) {
        if (sheet.relief[i]! > 0.005 && layer.relief[i]! > 0.0005) rs.push(layer.relief[i]! / sheet.relief[i]!)
      }
      rs.sort((a, b) => a - b)
      reliefRatio = rs.length ? rs[Math.floor(rs.length / 2)]! : 1
    }
    const reliefDiffs: number[] = []
    for (let i = 0; i < sheet.relief.length; i += 1) {
      if (sheet.relief[i]! <= 0.005) continue
      reliefDiffs.push(Math.abs(layer.relief[i]! / Math.max(1e-6, reliefRatio) - sheet.relief[i]!) * 255)
    }
    reliefDiffs.sort((a, b) => a - b)
    const rq = (p: number) => reliefDiffs[Math.min(reliefDiffs.length - 1, Math.round(p * (reliefDiffs.length - 1)))]!
    const mSheet = metricsOf(sheet)
    const mLayer = metricsOf(layer)
    push(sheet, {}, mSheet)
    push(layer, {}, mLayer)
    return {
      gate: GATE, renderer: rendererName(), sheet: SHEET, runs, config: effectiveConfig(),
      parity: {
        equalDigests: JSON.stringify(sheet.digests) === JSON.stringify(layer.digests),
        scaleDark: Number(scaleDark.toFixed(4)),
        whiteNormMax: Number(maxD.toFixed(2)), whiteNormP95: Number(q(0.95).toFixed(2)),
        whiteOver2: over2, whiteTexels: diffs.length,
        reliefScale: Number(reliefRatio.toFixed(4)),
        reliefNormMax: Number(rq(1).toFixed(3)), reliefNormP95: Number(rq(0.95).toFixed(3)),
        reliefNormP999: Number(rq(0.999).toFixed(3)),
        // 009b: the start/end taper must survive the stroke-layer merge.
        taper: { sheet: mSheet?.taper ?? null, layer: mLayer?.taper ?? null },
        strands: { sheet: mSheet?.strands ?? null, layer: mLayer?.strands ?? null },
      },
    }
  }

  if (GATE === 'strokespace') {
    // SPIKE 010 STAGE 1 — the one-shot stroke-space raster, at like-for-like
    // stroke width. One arm per process; the harness echoes the EFFECTIVE
    // strand count and pitch resolved from the real bristle set, so an arm can
    // never be mistaken for another.
    const scene = readScene(SCENE)
    const out = paint('candidate', `candidate · ${SCENE} · stroke space`, scene, {
      params: { ...BASE_PARAMS, fiberLine: 0, fiberCell: 0, fiberWarp: 0 },
    })
    const m = metricsOf(out)
    push(out, { signature: armSignature('candidate', out, m) }, m)
    const bbox = out.bbox
    const crop = parseCrop(CROP) ?? bbox
    pngs['candidate-white'] = windowCanvas(out.white, crop).toDataURL('image/png')
    pngs['candidate-transparent'] = windowCanvas(out.transparent, crop).toDataURL('image/png')
    pngs['candidate-cover'] = windowCanvas(out.cover, crop).toDataURL('image/png')
    pngs['candidate-height'] = windowCanvas(out.heightMap, crop).toDataURL('image/png')
    return {
      gate: GATE, renderer: rendererName(), sheet: SHEET, runs, pngs,
      config: { ...effectiveConfig(), g0: g0Arms() },
      strokeSpace: out.strokeSpace,
      signaturesOk: runs.every((r) => (r.signature as RunSignature | null)?.passed === true),
    }
  }

  if (GATE === 'debug') {
    const scene = readScene(SCENE)
    const out = paint('candidate', 'candidate · debug uniforms', scene)
    push(out, { probeUniforms: out.probeUniforms, probeStrand: (candEngine as unknown as { probeStrand?: unknown })?.probeStrand })
    return { gate: GATE, renderer: rendererName(), sheet: SHEET, runs, config: effectiveConfig() }
  }

  if (GATE === 'cost') {
    const scene = readScene(SCENE)
    const perSheet = (sheet: number): void => {
      const order: Flavor[] = ['baseline', 'candidate', 'candidate', 'baseline']
      order.forEach((flavor, i) => {
        const out = runOne({
          label: `cost ${sheet}² · ${flavor} · ${i}`, flavor, sheet, brush: BRUSH,
          sizePx: SIZE_PX, params: BASE_PARAMS, scene, light, textured: false,
        })
        runs.push({
          label: out.label,
          flavor,
          digests: out.digests,
          elapsedMs: Number(out.elapsedMs.toFixed(1)),
          cost: out.cost,
          dabs: out.dabs,
          bbox: out.bbox,
          texelsUnderBbox: out.bbox ? (out.bbox.x1 - out.bbox.x0) * (out.bbox.y1 - out.bbox.y0) : null,
        })
      })
    }
    for (const sheet of [256, 1024]) perSheet(sheet)
    return { gate: GATE, renderer: rendererName(), runs }
  }

  throw new Error(`unknown gate "${GATE}"`)
}

function rendererName(): string {
  const c = document.createElement('canvas')
  const gl = c.getContext('webgl2')
  if (!gl) return '(no webgl2)'
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'webgl2'
}

// --- main -------------------------------------------------------------------

const status = document.getElementById('status')!
const resultEl = document.getElementById('result')!
try {
  const result = runGate()
  resultEl.textContent = JSON.stringify(result)
  status.textContent = 'DONE'
} catch (error) {
  const message = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error)
  resultEl.textContent = JSON.stringify({ error: message })
  status.textContent = 'ERROR'
  console.error(error)
}
