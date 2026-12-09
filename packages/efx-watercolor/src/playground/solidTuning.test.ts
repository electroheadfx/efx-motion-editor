// ============================================================
//  solidTuning.test.ts — Solid Bristle live tuning (quick 261207-hnq).
//
//  Laws pinned here:
//   1. ONE defaults bag, ONE band table (D-4): DEFAULT_SOLID_TUNING carries
//      exactly the ten scope keys with the shipped calibration values (each
//      equal to its bristles.ts constant; alongStretch is the former engine
//      TIP_ALONG_STRETCH, 150). SOLID_TUNING_BANDS covers the same ten keys
//      with min < default < max and NON-OVERLAPPING tip-alpha bands, so the
//      GLSL smoothstep edge order is always valid.
//   2. Surface-only delivery (D-2): the surface display variants declare the
//      tuning uniforms and consume them in the study helpers; the neutral
//      display programs and the non-surface gathers declare none of them.
//   3. The engine bag (D-6, T-261207-hnq-02): setSolidTuning clamps every
//      provided key to SOLID_TUNING_BANDS with a finite guard, writes only on
//      a real change and redraws only then — a 60 fps caller proposing the
//      same bag is free. DEFAULT_SOLID_TUNING is never mutated; it stays the
//      recoverable defaults bag for the later bake (D-7).
//   4. The 261209-ndg Pressure size law (dynamic size): solidPressureRadius is
//      gated to the 'bristle-solid' response id and returns exactly 0 at
//      amount 0, at pressure 0 (a mouse has no pen pressure) and for every
//      other id; otherwise (amount/2)·clamp01(pressure)/docHeight — the
//      footprint diameter grows by `amount` px at full pen pressure on top of
//      the Size-set base (10 px base + 200 → 210 px). Engine.brushRadius adds
//      it LAST from the REAL pen sample pressure (never the simulated
//      mouse/finger pressure); the preset exponent, the conc gate and every
//      other response stay untouched (byte-identical at 0 / with a mouse).
//   5. The 261209-rlo pen-pressure Sampling law (quick 261209-rlo, revising
//      the 261209-qxd law): solidTipSampleEffective is gated to
//      'bristle-solid' and composes clamp(base + samplePressure · t², 0,
//      SOLID_TIP_SAMPLE_MAX) from the SAME real per-dab pen pressure the
//      dynamic-size law reads (stroke.sizePr) — exactly base at pressure 0
//      (a mouse), at Pressure sampling 0 and for every other response id.
//      The amplitude is the INDEPENDENT Render-tab Pressure sampling row
//      (0..5000, default 500, sampling units); Pressure size is size-only
//      again (the dynamic-size law above keeps its own row). The engine's
//      uTipSample bind is the law's ONE consumer; the shader clamp and the
//      S1 union law stay untouched.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// The namespace cast keeps a not-yet-exported symbol a clean per-test
// assertion failure instead of a module-load error for the whole suite.
import * as bristleModule from './bristles'
import * as shadersModule from './shaders'
import { WatercolorEngine } from './Engine'
import { BRUSH_PRESETS, buildBrush, type Brush } from './brushes'

const HERE = dirname(fileURLToPath(import.meta.url))

interface SolidTuningShape {
  filmScale: number
  reliefUnits: number
  shadeLift: number
  cavity: number
  gloss: number
  paperDepth: number
  bodyGrain: number
  alongStretch: number
  alphaLo: number
  alphaHi: number
  tipBlur: number
  tipSample: number
  tipMotionBlur: number
  pressureSize: number
  tipSamplePressure: number
}

interface SolidTuningBand {
  min: number
  max: number
  step: number
  precision: number
}

const BRISTLES = bristleModule as unknown as {
  DEFAULT_SOLID_TUNING?: SolidTuningShape
  SOLID_TUNING_BANDS?: Record<keyof SolidTuningShape, SolidTuningBand>
  SOLID_ALONG_STRETCH?: number
  SOLID_FILM_SCALE?: number
  SOLID_RELIEF_UNITS?: number
  SOLID_SHADE_LIFT?: number
  SOLID_CAVITY?: number
  SOLID_GLOSS?: number
  SOLID_PAPER_DEPTH?: number
  SOLID_BODY_GRAIN?: number
  SOLID_TIP_ALPHA_LO?: number
  SOLID_TIP_ALPHA_HI?: number
  SOLID_TIP_BLUR_MAX?: number
  SOLID_TIP_SAMPLE_MAX?: number
  SOLID_TIP_SAMPLE_PRESSURE?: number
  SOLID_TIP_SAMPLE_PRESSURE_MAX?: number
  SOLID_TIP_MOTION_BLUR_MAX?: number
  SOLID_PRESSURE_SIZE?: number
  SOLID_PRESSURE_SIZE_MAX?: number
  solidPressureRadius?: (
    brushId: string,
    amount: number,
    pressure: number,
    docHeight: number,
  ) => number
  solidTipSampleEffective?: (
    brushId: string,
    base: number,
    samplePressure: number,
    pressure: number,
  ) => number
}

const SHADERS = shadersModule as unknown as {
  displayFS?: string
  displayLayerFS?: string
  displaySurfaceFS?: string
  displaySurfaceLayerFS?: string
  BRISTLE_GATHER?: string
  BRISTLE_GATHER_NEUTRAL?: string
  BRISTLE_GATHER_SURFACE?: string
}

/** The tuning keys: the quick's ten scope keys (D-3), the artist's three
 *  Render-tab sampler rows (2026-12-07; 2026-12-08 Blur is back as the tip
 *  PRE-FILTER), the 261209-ndg Pressure size row and the 261209-rlo Pressure
 *  sampling row — fifteen keys, sorted. */
const TUNING_KEYS = [
  'alphaHi',
  'alphaLo',
  'alongStretch',
  'bodyGrain',
  'cavity',
  'filmScale',
  'gloss',
  'paperDepth',
  'pressureSize',
  'reliefUnits',
  'shadeLift',
  'tipBlur',
  'tipMotionBlur',
  'tipSample',
  'tipSamplePressure',
] as const

/** The shipped look, written out — the defaults must reproduce it exactly. */
const SHIPPED_DEFAULTS: SolidTuningShape = {
  filmScale: 0.8,
  reliefUnits: 30,
  shadeLift: 0.5,
  cavity: 0.035,
  gloss: 0.03,
  paperDepth: 0.4,
  bodyGrain: 0.11,
  alongStretch: 150,
  alphaLo: 0.005,
  alphaHi: 0.22,
  tipBlur: 0,
  tipSample: 0,
  tipMotionBlur: 0,
  // 261209-ndg dynamic size: 200 px of extra diameter at full pen pressure.
  pressureSize: 200,
  // quick 261209-rlo (the artist's default): 500 sampling units of growth at
  // full pen pressure — Sampling 1000 + 500 → 1500 effective (the artist's
  // calibration point); row 0 returns the base byte-identically.
  tipSamplePressure: 500,
}

/** The exact band table (D-4): one source for the panel and both clamp sites. */
const SHIPPED_BANDS: Record<keyof SolidTuningShape, SolidTuningBand> = {
  filmScale: { min: 0.2, max: 2, step: 0.01, precision: 2 },
  reliefUnits: { min: 5, max: 60, step: 1, precision: 0 },
  shadeLift: { min: 0, max: 1.2, step: 0.01, precision: 2 },
  cavity: { min: 0, max: 0.15, step: 0.005, precision: 3 },
  gloss: { min: 0, max: 0.15, step: 0.005, precision: 3 },
  paperDepth: { min: 0, max: 1, step: 0.01, precision: 2 },
  bodyGrain: { min: 0, max: 0.5, step: 0.01, precision: 2 },
  alongStretch: { min: 20, max: 400, step: 5, precision: 0 },
  alphaLo: { min: 0.001, max: 0.04, step: 0.001, precision: 3 },
  alphaHi: { min: 0.05, max: 0.5, step: 0.005, precision: 3 },
  // 2026-12-07: the Render-tab sampler rows live inside min <= default < max.
  // 2026-12-08 (the artist's order): all three panel sliders run LINEARLY over
  // these bands. Tip blur pre-filters the mask (default 0, reaches 1000 = the
  // LOD 7.2 ceiling); Sampling multiplies the along repetition (default 0,
  // reaches 10000, saturating at the shader's 5000 clamp); Motion blur
  // defaults 0 and reaches 1000.
  tipBlur: { min: 0, max: 1000, step: 1, precision: 0 },
  tipSample: { min: 0, max: 10000, step: 1, precision: 0 },
  tipMotionBlur: { min: 0, max: 1000, step: 1, precision: 0 },
  // 261209-ndg (dynamic size): the artist's Pressure size row — extra
  // footprint DIAMETER in px at full pen pressure; default 200, ceiling 500.
  pressureSize: { min: 0, max: 500, step: 1, precision: 0 },
  // quick 261209-rlo: the INDEPENDENT Pressure sampling row — per-dab
  // sampling amplitude in sampling units; default 500, ceiling 5000, row 0
  // byte-identical to the base sampling at any pressure.
  tipSamplePressure: { min: 0, max: 5000, step: 1, precision: 0 },
}

/** Comment-free Engine source for the structural pins. */
const ENGINE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .replace(/\/\/[^\n]*/g, '')

const surfaceSources = (): string[] => [
  SHADERS.displaySurfaceFS ?? '',
  SHADERS.displaySurfaceLayerFS ?? '',
]

const neutralSources = (): string[] => [SHADERS.displayFS ?? '', SHADERS.displayLayerFS ?? '']

// ---------------------------------------------------------------------------
// 1. One defaults bag, one band table
// ---------------------------------------------------------------------------

describe('one defaults bag, one band table (quick 261207-hnq D-4)', () => {
  it('DEFAULT_SOLID_TUNING exposes exactly the fifteen keys with the shipped values', () => {
    const defaults = BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)
    expect(Object.keys(defaults).sort()).toEqual([...TUNING_KEYS].sort())
    expect(defaults).toEqual(SHIPPED_DEFAULTS)
  })

  it('the defaults are the bristles.ts calibration constants — a copy, never a fork', () => {
    const defaults = BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)
    // alongStretch replaces the engine's local TIP_ALONG_STRETCH constant.
    expect(BRISTLES.SOLID_ALONG_STRETCH, 'the former TIP_ALONG_STRETCH default').toBe(150)
    expect(defaults.alongStretch).toBe(BRISTLES.SOLID_ALONG_STRETCH)
    expect(defaults.filmScale).toBe(BRISTLES.SOLID_FILM_SCALE)
    expect(defaults.reliefUnits).toBe(BRISTLES.SOLID_RELIEF_UNITS)
    expect(defaults.shadeLift).toBe(BRISTLES.SOLID_SHADE_LIFT)
    expect(defaults.cavity).toBe(BRISTLES.SOLID_CAVITY)
    expect(defaults.gloss).toBe(BRISTLES.SOLID_GLOSS)
    expect(defaults.paperDepth).toBe(BRISTLES.SOLID_PAPER_DEPTH)
    expect(defaults.bodyGrain).toBe(BRISTLES.SOLID_BODY_GRAIN)
    expect(defaults.alphaLo).toBe(BRISTLES.SOLID_TIP_ALPHA_LO)
    expect(defaults.alphaHi).toBe(BRISTLES.SOLID_TIP_ALPHA_HI)
    expect(defaults.pressureSize, 'the Pressure size default').toBe(BRISTLES.SOLID_PRESSURE_SIZE)
    expect(defaults.tipSamplePressure, 'the Pressure sampling default').toBe(
      BRISTLES.SOLID_TIP_SAMPLE_PRESSURE,
    )
  })

  it('SOLID_TUNING_BANDS covers the same keys, min <= default < max, alpha bands disjoint', () => {
    const bands = BRISTLES.SOLID_TUNING_BANDS ?? ({} as Record<keyof SolidTuningShape, SolidTuningBand>)
    const defaults = BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)
    expect(Object.keys(bands).sort()).toEqual([...TUNING_KEYS].sort())
    for (const key of TUNING_KEYS) {
      const band = bands[key]
      expect(band, `band for ${key}`).toBeTruthy()
      // The three Render-tab sampler rows sit AT their minimum by default
      // (0 = shipped); every other row sits strictly inside its band.
      expect(band.min, `${key} min <= default`).toBeLessThanOrEqual(defaults[key])
      expect(defaults[key], `${key} default < max`).toBeLessThan(band.max)
      expect(band.step, `${key} step is positive`).toBeGreaterThan(0)
      expect(Number.isInteger(band.precision), `${key} precision is an integer`).toBe(true)
      expect(band.precision, `${key} precision fits the stepper`).toBeGreaterThanOrEqual(0)
      expect(band.precision, `${key} precision fits the stepper`).toBeLessThanOrEqual(3)
    }
    // The GLSL smoothstep edge order stays valid: low can never cross high.
    expect(bands.alphaLo.max, 'alphaLo band ends before alphaHi begins').toBeLessThan(bands.alphaHi.min)
  })

  it('pins the exact shipped band table', () => {
    expect(BRISTLES.SOLID_TUNING_BANDS).toEqual(SHIPPED_BANDS)
  })
})

// ---------------------------------------------------------------------------
// 1b. The Pressure size law (quick 261209-ndg, dynamic size): ONE exported
//     addition, gated to bristle-solid, added into Engine.brushRadius LAST.
//     The footprint grows by `amount` px of diameter at full REAL pen
//     pressure on top of the Size-set base (10 px + 200 → 210 px); pressure 0
//     (a mouse/trackpad has no pen pressure) adds nothing and every other
//     response id is inert, so no preset exponent is double-counted.
// ---------------------------------------------------------------------------

/** The footprint literal's sizeMult at the harness seed params.size 0.5:
 *  3^((0.5 − 0.5)·2) = 1 (scripting is false on a prototype-created engine). */
const SIZE_MULT_AT_HALF = 1

interface EngineRadiusHarness {
  params: { size: number }
  brush: Brush
  solidTuning: SolidTuningShape
  workingHeight: number
  stroke: { sizePr: number } | null
  redraw(): void
  setSolidTuning(next: Partial<SolidTuningShape>): void
  setWorkingHeight(px: number): void
  brushRadius(pr: number, speed: number, widthFactor?: number): number
}

/** A prototype-created engine (the engineTraceSpacing precedent): the radius
 *  law reads params.size and the brush, the new factor reads the tuning bag,
 *  and the setter needs the redraw seam. */
function makeRadiusEngine(
  brush: Brush,
): { engine: EngineRadiusHarness; redraws: () => number } {
  let redraws = 0
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineRadiusHarness
  engine.params = { size: 0.5 }
  engine.brush = brush
  engine.solidTuning = { ...(BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)) }
  // The dynamic-size law reads the host-fed working height (the px scale the
  // size controls display) and the stroke's REAL pen pressure.
  engine.workingHeight = 1080
  engine.setWorkingHeight = (px: number) => {
    if (!Number.isFinite(px) || px <= 0) return
    engine.workingHeight = px
  }
  engine.stroke = null
  engine.redraw = () => { redraws += 1 }
  return { engine, redraws: () => redraws }
}

/** The built brush of a named preset (thrown on a rename, never a silent skip). */
function presetBrush(id: string): Brush {
  const preset = BRUSH_PRESETS.find((p) => p.id === id)
  if (!preset) throw new Error(`brush preset not found: ${id}`)
  return buildBrush(preset)
}

describe('the Pressure size law (quick 261209-ndg, dynamic size)', () => {
  const law = () => {
    const f = BRISTLES.solidPressureRadius
    expect(typeof f, 'solidPressureRadius is exported from bristles.ts').toBe('function')
    return f!
  }
  // The engine's working height in CSS px (dh / dpr) the px addition divides by.
  const H = 1080

  it('the shipped default is 200 px of extra diameter at full pen pressure', () => {
    expect(BRISTLES.SOLID_PRESSURE_SIZE, 'the shipped default').toBe(200)
    expect(SHIPPED_DEFAULTS.pressureSize, 'SHIPPED_DEFAULTS carries it').toBe(200)
    expect(BRISTLES.SOLID_PRESSURE_SIZE_MAX, 'the ceiling').toBe(500)
    // +200 px of diameter at full pressure = 100 / H doc heights of radius.
    expect(law()('bristle-solid', 200, 1, H)).toBeCloseTo(200 / (2 * H), 12)
  })

  it('grows linearly with pressure and never touches the base at 0 (a mouse)', () => {
    const f = law()
    expect(f('bristle-solid', 200, 0, H)).toBe(0)
    expect(f('bristle-solid', 200, 0.4, H)).toBeCloseTo(80 / (2 * H), 12)
    expect(f('bristle-solid', 200, 0.75, H)).toBeCloseTo(150 / (2 * H), 12)
    expect(f('bristle-solid', 200, 1, H)).toBeCloseTo(100 / H, 12)
  })

  it('v = 0 disables it — exactly the shipped footprint at any pressure', () => {
    const f = law()
    for (const pressure of [0, 0.4, 1]) {
      expect(f('bristle-solid', 0, pressure, H)).toBe(0)
    }
  })

  it('is inert for every other response id — their own exponent owns the taper', () => {
    const f = law()
    for (const id of [
      'round',
      'bristle-round',
      'bristle-acrylic',
      'bristle-impasto-soft',
      'bristle-chalk',
      'bristle-fiber-soft',
      'pen',
    ]) {
      expect(f(id, 500, 1, H), `${id} must never double-count pressure`).toBe(0)
    }
  })

  it('clamps out-of-band and non-finite inputs', () => {
    const f = law()
    // 600 reads as the amount-500 ceiling; −5 and NaN read as 0.
    expect(f('bristle-solid', 600, 0.4, H)).toBeCloseTo(f('bristle-solid', 500, 0.4, H), 12)
    expect(f('bristle-solid', -5, 0.4, H)).toBe(0)
    expect(f('bristle-solid', Number.NaN, 0.4, H)).toBe(0)
    // A non-finite pressure or a missing height adds nothing.
    expect(f('bristle-solid', 200, Number.NaN, H)).toBe(0)
    expect(f('bristle-solid', 200, 0.4, 0)).toBe(0)
    expect(f('bristle-solid', 200, 0.4, Number.NaN)).toBe(0)
  })

  it('v = 0 through the REAL setter leaves the engine footprint byte-identical (the shipped literal)', () => {
    const b = presetBrush('bristle-solid')
    const { engine } = makeRadiusEngine(b)
    engine.setSolidTuning({ pressureSize: 0 })
    engine.stroke = { sizePr: 1 }
    // The preset exponent is 0 → size[1] at every pressure.
    const shipped = b.size[1] * SIZE_MULT_AT_HALF * 0.8
    expect(engine.brushRadius(0, 0, 1)).toBeCloseTo(shipped, 10)
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(shipped, 10)
  })

  it('the shipped default 200 grows the REAL footprint only with REAL pen pressure', () => {
    const b = presetBrush('bristle-solid')
    const { engine } = makeRadiusEngine(b)
    const shipped = b.size[1] * SIZE_MULT_AT_HALF * 0.8
    // A mouse/finger sample (no real pressure) paints exactly the base.
    engine.stroke = { sizePr: 0 }
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(shipped, 10)
    // A pen at 0.4 adds 40 % of the row: +80 px of diameter.
    engine.stroke = { sizePr: 0.4 }
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(shipped + 80 / (2 * 1080), 10)
    // 10 px base + 200 → 210 px at full pressure.
    engine.stroke = { sizePr: 1 }
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(shipped + 200 / (2 * 1080), 10)
  })

  it('the band loop auto-covers pressureSize: clamp 600 to 500, one redraw, no-op on same value', () => {
    const { engine, redraws } = makeRadiusEngine(presetBrush('bristle-solid'))
    engine.setSolidTuning({ pressureSize: 600 })
    expect(engine.solidTuning.pressureSize).toBe(500)
    expect(redraws(), 'a real change repaints once').toBe(1)
    engine.setSolidTuning({ pressureSize: 500 })
    expect(redraws(), 'a same-value proposal is a no-op').toBe(1)
  })

  it('stays inert on another brush: bristle-round keeps its own exponent literal', () => {
    const b = presetBrush('bristle-round')
    const { engine } = makeRadiusEngine(b)
    engine.setSolidTuning({ pressureSize: 500 })
    engine.stroke = { sizePr: 1 }
    const expected =
      (b.size[0] + (b.size[1] - b.size[0]) * Math.pow(0.4, b.pressureSize)) *
      SIZE_MULT_AT_HALF *
      0.8
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(expected, 10)
  })

  it('pins the engine call site, the real-pressure gate and the untouched conc gate', () => {
    expect(
      ENGINE.includes('solidPressureRadius('),
      'brushRadius adds the ONE dynamic-size law last',
    ).toBe(true)
    // The growth rides REAL pen samples only: both queue sites gate on q.p.
    expect(
      (ENGINE.match(/s\.sizePr = q\.p >= 0/g) ?? []).length,
      'both processInput sites gate on the raw sample pressure',
    ).toBe(2)
    // Regression guard: the Solid Bristle paint (the conc gate) is untouched.
    expect(
      ENGINE.includes('solidFilm ? 1 : 0.4 + 0.6 * pr'),
      'the conc gate must stay byte-identical',
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 1c. The pen-pressure Sampling law (quick 261209-rlo, revising 261209-qxd):
//     ONE exported pure law composing clamp(base + samplePressure · t², 0,
//     SOLID_TIP_SAMPLE_MAX) from the SAME real per-dab pen pressure the
//     dynamic-size law reads (stroke.sizePr). The amplitude is the INDEPENDENT
//     Pressure sampling row (0..5000, default 500, sampling units); exactly
//     base at pressure 0 (mouse), at Pressure sampling 0 and for every other
//     response id. Engine.bindGather's uTipSample bind is the law's ONE
//     consumer; the shader clamp and the S1 union law stay untouched.
// ---------------------------------------------------------------------------

describe('the pen-pressure Sampling law (quick 261209-rlo)', () => {
  const law = () => {
    const f = BRISTLES.solidTipSampleEffective
    expect(typeof f, 'solidTipSampleEffective is exported from bristles.ts').toBe('function')
    return f!
  }

  it('pressure 0 returns EXACTLY base — a mouse paints the Sampling row value', () => {
    const f = law()
    // Byte-identity: toBe, never closeTo, at any Pressure sampling value.
    expect(f('bristle-solid', 1000, 500, 0)).toBe(1000)
    expect(f('bristle-solid', 1000, 5000, 0)).toBe(1000)
  })

  it('Pressure sampling 0 is byte-identical base sampling at every pressure', () => {
    const f = law()
    for (const pressure of [0, 0.4, 1]) {
      expect(f('bristle-solid', 1000, 0, pressure)).toBe(1000)
    }
  })

  it('at full pressure the added sampling equals the Pressure sampling value', () => {
    const f = law()
    // The artist's calibration point: Sampling 1000 + default 500 → 1500
    // effective (the 800–1500 good-sampling band, dose 0.3).
    expect(f('bristle-solid', 1000, 500, 1)).toBe(1500)
    expect(f('bristle-solid', 1000, 200, 1)).toBe(1200)
    // The shipped rows: Sampling default 0 + Pressure sampling default 500.
    expect(f('bristle-solid', 0, 500, 1)).toBe(500)
  })

  it('the t² rise keeps light pressure near base and climbs on strong pressure', () => {
    const f = law()
    // 0.5 adds a quarter of the row (t², never t); 0.25 adds 6.25 %.
    expect(f('bristle-solid', 1000, 500, 0.5)).toBe(1125)
    expect(f('bristle-solid', 1000, 500, 0.25)).toBe(1031.25)
  })

  it('is inert for every other response id — they keep EXACTLY base sampling', () => {
    const f = law()
    for (const id of [
      'round',
      'bristle-round',
      'bristle-acrylic',
      'bristle-impasto-soft',
      'bristle-impasto-hard',
      'bristle-chalk',
      'bristle-fiber-soft',
      'pen',
    ]) {
      expect(f(id, 1000, 5000, 1), `${id} keeps exactly base sampling`).toBe(1000)
    }
  })

  it('clamps to the tipSample ceiling and the Pressure sampling band', () => {
    const f = law()
    expect(f('bristle-solid', 9900, 500, 1)).toBe(10000)
    expect(f('bristle-solid', 10000, 5000, 1)).toBe(10000)
    // A negative base reads 0 (the base part; growth still applies).
    expect(f('bristle-solid', -5, 500, 0)).toBe(0)
    // 6000 reads as the 5000 growth ceiling; −5 reads as 0 growth.
    expect(f('bristle-solid', 1000, 6000, 1)).toBe(6000)
    expect(f('bristle-solid', 1000, -5, 1)).toBe(1000)
  })

  it('guards non-finite inputs — a NaN can never reach the uniform', () => {
    const f = law()
    // A non-finite base reads 0 (visible at pressure 0: nothing is added).
    expect(f('bristle-solid', Number.NaN, 500, 0)).toBe(0)
    // A non-finite samplePressure or pressure reads as the base (mouse semantics).
    expect(f('bristle-solid', 1000, Number.NaN, 1)).toBe(1000)
    expect(f('bristle-solid', 1000, 500, Number.NaN)).toBe(1000)
    for (const value of [
      f('bristle-solid', Number.NaN, Number.NaN, Number.NaN),
      f('bristle-solid', Number.POSITIVE_INFINITY, 500, 1),
      f('bristle-solid', 1000, Number.POSITIVE_INFINITY, 1),
    ]) {
      expect(Number.isNaN(value), 'non-finite inputs never yield NaN').toBe(false)
    }
  })

  it('is deterministic: two identical calls return exactly equal values', () => {
    const f = law()
    expect(f('bristle-solid', 1000, 500, 0.73)).toBe(f('bristle-solid', 1000, 500, 0.73))
  })

  it('pins the bind: ONE consumer, the new row + the real per-dab sizePr', () => {
    expect(ENGINE.includes('solidTipSampleEffective('), 'bindGather binds the ONE law').toBe(true)
    // The bind's amplitude is the INDEPENDENT Pressure sampling row.
    expect(
      ENGINE.includes('this.solidTuning.tipSamplePressure'),
      'the bind reads the Pressure sampling bag field',
    ).toBe(true)
    expect(
      ENGINE.includes(
        'solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.pressureSize',
      ),
      'the size-row bag field no longer feeds the sampling law',
    ).toBe(false)
    // The sampling bind reads the same real per-dab pen pressure as dynamic size.
    expect(
      (ENGINE.match(/this\.stroke\?\.sizePr \?\? 0/g) ?? []).length,
      'dynamic size + the sampling bind read ONE real-pressure source [HEAD=1 EXPECT==2]',
    ).toBe(2)
    // Exactly one uTipSample bind; the old direct-bag statement is replaced.
    expect((ENGINE.match(/p\.u\.uTipSample!/g) ?? []).length, 'exactly one uTipSample bind').toBe(1)
    expect(
      ENGINE.includes('gl.uniform1f(p.u.uTipSample!, this.solidTuning.tipSample);'),
      'the old direct-bag bind is gone',
    ).toBe(false)
    // Untouched guards: the dynamic-size law, the real-pressure gate and the
    // shader's own sDose clamp (the S1 union law stays as shipped).
    expect((ENGINE.match(/solidPressureRadius/g) ?? []).length, 'dynamic-size law untouched').toBe(2)
    expect((ENGINE.match(/s\.sizePr = q\.p >= 0/g) ?? []).length, 'both real-pressure sites untouched').toBe(2)
    expect(
      (SHADERS.BRISTLE_GATHER_SURFACE ?? '').includes(
        'float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;',
      ),
      'the shader clamp and the S1 union law are untouched',
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 2. Surface-only uniform delivery
// ---------------------------------------------------------------------------

describe('surface-only tuning uniforms (quick 261207-hnq D-2)', () => {
  it('the surface display variants declare uSolidFilmScale', () => {
    for (const source of surfaceSources()) {
      expect(source.length, 'the surface display export is present').toBeGreaterThan(0)
      expect(
        source.includes('uniform float uSolidFilmScale;'),
        'uSolidFilmScale is declared in the surface program',
      ).toBe(true)
    }
  })

  it('solidPaint and solidSurf consume uSolidFilmScale in both surface variants', () => {
    for (const source of surfaceSources()) {
      expect(
        source.includes('float solidPaint(float thickness){ return uSolidGain * thickness * uSolidFilmScale * '),
        'solidPaint reads the film-scale uniform',
      ).toBe(true)
      expect(
        source.includes('float h = thickness * uSolidFilmScale;'),
        'solidSurf reads the film-scale uniform',
      ).toBe(true)
    }
  })

  it('the neutral display programs declare none of the tuning uniforms', () => {
    for (const source of neutralSources()) {
      expect(source.length, 'the neutral display export is present').toBeGreaterThan(0)
      expect(source.includes('uSolidFilmScale'), 'neutral display stays byte-identical').toBe(false)
    }
  })

  it('no non-surface gather declares the display tuning uniforms', () => {
    // Advisory: uTipAlongStretch is declared in EVERY gather today and
    // uTipAlphaLo/Hi are the surface gather's only sampler tuning — the
    // display tuning tokens never enter any gather.
    for (const source of [
      SHADERS.BRISTLE_GATHER ?? '',
      SHADERS.BRISTLE_GATHER_NEUTRAL ?? '',
      SHADERS.BRISTLE_GATHER_SURFACE ?? '',
    ]) {
      expect(source.includes('uSolidFilmScale'), 'gathers carry no display tuning uniform').toBe(false)
    }
  })

  it('Engine binds uSolidFilmScale from the tuning bag in the surface display arm', () => {
    expect((ENGINE.match(/uSolidFilmScale/g) ?? []).length, 'the bind exists').toBeGreaterThanOrEqual(1)
    expect(
      ENGINE.includes('gl.uniform1f(p.u.uSolidFilmScale!, this.solidTuning.filmScale);'),
      'bound from this.solidTuning beside uSolidGain',
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 2b. Task 2 — all ten values delivered: six more surface uniforms and the
// three sampler binds (D-2/D-4). The display calibration constants become
// runtime surface uniforms; the clamp/steepness constants stay interpolated.
// ---------------------------------------------------------------------------

/** The seven display tuning uniforms, in the surface programs only. */
const SURFACE_TUNING_UNIFORMS = [
  'uSolidFilmScale',
  'uSolidReliefUnits',
  'uSolidShadeLift',
  'uSolidCavity',
  'uSolidGloss',
  'uSolidPaperDepth',
  'uSolidBodyGrain',
] as const

describe('all ten tuning values reach the surface (quick 261207-hnq task 2)', () => {
  it('the surface variants declare every display tuning uniform', () => {
    for (const source of surfaceSources()) {
      for (const name of SURFACE_TUNING_UNIFORMS) {
        expect(source.includes(`uniform float ${name};`), `${name} is declared`).toBe(true)
      }
    }
  })

  it('the helpers consume the uniforms where the constants were interpolated', () => {
    for (const source of surfaceSources()) {
      // solidPaint: gain × film scale × relief units — all uniforms.
      expect(
        source.includes('float solidPaint(float thickness){ return uSolidGain * thickness * uSolidFilmScale * uSolidReliefUnits; }'),
        'solidPaint reads the relief-units uniform',
      ).toBe(true)
      // solidSurf: h = film scale; the buried tooth uses Paper depth / Body grain.
      expect(
        source.includes('return uSolidGain * (h * uSolidReliefUnits + tooth * uSolidPaperDepth * 6.0 * max(exp(-h * 400.0), uSolidBodyGrain));'),
        'solidSurf reads relief units, paper depth and body grain',
      ).toBe(true)
      // The hybrid preset's directional shade pair.
      expect(
        source.includes('float studyShade = 1.0 + uSolidShadeLift * (diff - L.z);'),
        'studyShade reads the shade-lift uniform',
      ).toBe(true)
      expect(
        source.includes('studyShade *= 1.0 - clamp(uSolidCavity * 2.0 * occ, 0.0, 0.5);'),
        'studyShade reads the cavity uniform',
      ).toBe(true)
      // The glint reads the gloss uniform.
      expect(
        source.includes('col += solidW * uSolidGain * uLightIntensity * specT * uSolidGloss * 0.32 * covT'),
        'the glint reads the gloss uniform',
      ).toBe(true)
    }
  })

  it('the hybrid clamp and normal steepness stay compile-time (untouched)', () => {
    // Only the seven tuning keys moved to uniforms; the study's OWN shade
    // clamp and the softened normal steepness remain interpolated text.
    for (const source of surfaceSources()) {
      expect(
        source.includes('float studyShadeC = clamp(1.0 + uLightIntensity * (studyShade - 1.0), 0.66, 1.34);'),
        'the [0.66, 1.34] clamp stays compile-time',
      ).toBe(true)
      expect(source.includes('dx1 * 0.9'), 'the softened normal stays compile-time').toBe(true)
      expect(source.includes('mix(dx1, dx2, 0.8) * 1.35'), 'the wide normal stays compile-time').toBe(true)
    }
  })

  it('the seven display tuning uniforms appear ONLY in the surface programs', () => {
    // Neutral display permutations: byte-identical, no tuning token.
    for (const source of neutralSources()) {
      for (const name of SURFACE_TUNING_UNIFORMS) {
        expect(source.includes(name), `neutral display must not carry ${name}`).toBe(false)
      }
    }
    // Advisory-scoped neutrality: no gather ever declares a display tuning
    // uniform (uTipAlongStretch stays declared in every gather; the alpha
    // pair only in the surface gather — task-2 sampler uniforms).
    for (const source of [
      SHADERS.BRISTLE_GATHER ?? '',
      SHADERS.BRISTLE_GATHER_NEUTRAL ?? '',
      SHADERS.BRISTLE_GATHER_SURFACE ?? '',
    ]) {
      for (const name of SURFACE_TUNING_UNIFORMS) {
        expect(source.includes(name), `gather must not carry ${name}`).toBe(false)
      }
    }
  })

  it('the surface gather declares the three sampler tuning uniforms', () => {
    const surfaceGather = SHADERS.BRISTLE_GATHER_SURFACE ?? ''
    expect(surfaceGather.includes('uniform float uTipAlongStretch;'), 'along stretch').toBe(true)
    expect(surfaceGather.includes('uniform float uTipAlphaLo;'), 'alpha low').toBe(true)
    expect(surfaceGather.includes('uniform float uTipAlphaHi;'), 'alpha high').toBe(true)
  })

  it('Engine binds all seven surface tuning uniforms from the bag', () => {
    for (const [uniform, key] of [
      ['uSolidFilmScale', 'filmScale'],
      ['uSolidReliefUnits', 'reliefUnits'],
      ['uSolidShadeLift', 'shadeLift'],
      ['uSolidCavity', 'cavity'],
      ['uSolidGloss', 'gloss'],
      ['uSolidPaperDepth', 'paperDepth'],
      ['uSolidBodyGrain', 'bodyGrain'],
    ] as const) {
      expect(
        ENGINE.includes(`gl.uniform1f(p.u.${uniform}!, this.solidTuning.${key});`),
        `${uniform} bound from this.solidTuning.${key}`,
      ).toBe(true)
    }
  })

  it('bindGather drives the sampler uniforms from the bag, alphaHi guarded', () => {
    expect(
      ENGINE.includes('gl.uniform1f(p.u.uTipAlongStretch!, this.solidTuning.alongStretch);'),
      'along stretch from the bag',
    ).toBe(true)
    expect(
      ENGINE.includes('gl.uniform1f(p.u.uTipAlphaLo!, this.solidTuning.alphaLo);'),
      'alphaLo from the bag',
    ).toBe(true)
    // The GLSL smoothstep edges must stay ordered even mid-drag.
    expect(
      ENGINE.includes('Math.max(this.solidTuning.alphaHi, this.solidTuning.alphaLo + 1e-3)'),
      'alphaHi guarded to alphaLo + 1e-3',
    ).toBe(true)
    // The former engine-local constant is gone (its default lives in the bag).
    expect(ENGINE.includes('TIP_ALONG_STRETCH'), 'no local along-stretch constant').toBe(false)
    // The alpha calibration constants left the engine — the bag is the source.
    expect(ENGINE.includes('SOLID_TIP_ALPHA_HI'), 'no alphaHi constant reference').toBe(false)
    expect(ENGINE.includes('SOLID_TIP_ALPHA_LO'), 'no alphaLo constant reference').toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 3. The engine tuning bag — clamp, compare-then-write, redraw on change only
// ---------------------------------------------------------------------------

interface EngineTuningHarness {
  solidTuning: SolidTuningShape
  redraw(): void
  setSolidTuning(next: Partial<SolidTuningShape>): void
}

/**
 * A prototype-backed engine: the setter under test is pure bag logic, so the
 * WebGL constructor is bypassed and only the bag + redraw seam is seeded.
 */
function makeEngine(): { engine: EngineTuningHarness; redraws: () => number } {
  let redraws = 0
  const engine = Object.create(WatercolorEngine.prototype) as EngineTuningHarness
  engine.solidTuning = { ...(BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)) }
  engine.redraw = () => { redraws += 1 }
  return { engine, redraws: () => redraws }
}

describe('Engine.setSolidTuning (quick 261207-hnq D-6)', () => {
  it('stores a changed value and requests exactly one redraw', () => {
    const { engine, redraws } = makeEngine()
    engine.setSolidTuning({ filmScale: 1.2 })
    expect(engine.solidTuning.filmScale).toBe(1.2)
    expect(redraws()).toBe(1)
  })

  it('a same-value proposal is a no-op: the bag keeps its identity, no redraw', () => {
    const { engine, redraws } = makeEngine()
    const before = engine.solidTuning
    engine.setSolidTuning({ filmScale: SHIPPED_DEFAULTS.filmScale })
    expect(redraws(), 'an idle 60 fps caller must never repaint').toBe(0)
    expect(engine.solidTuning, 'compare-then-write never reassigns on a no-op').toBe(before)
  })

  it('clamps an out-of-band proposal into the band', () => {
    const { engine, redraws } = makeEngine()
    engine.setSolidTuning({ filmScale: 9 })
    expect(engine.solidTuning.filmScale).toBe(SHIPPED_BANDS.filmScale.max)
    expect(redraws()).toBe(1)
    engine.setSolidTuning({ filmScale: -1 })
    expect(engine.solidTuning.filmScale).toBe(SHIPPED_BANDS.filmScale.min)
    expect(redraws()).toBe(2)
  })

  it('ignores non-finite proposals — NaN can never reach a uniform', () => {
    const { engine, redraws } = makeEngine()
    const before = engine.solidTuning
    engine.setSolidTuning({ filmScale: Number.NaN })
    engine.setSolidTuning({ filmScale: Number.POSITIVE_INFINITY })
    expect(engine.solidTuning.filmScale).toBe(SHIPPED_DEFAULTS.filmScale)
    expect(engine.solidTuning).toBe(before)
    expect(redraws()).toBe(0)
  })

  it('leaves DEFAULT_SOLID_TUNING untouched — the recoverable defaults bag', () => {
    const { engine } = makeEngine()
    engine.setSolidTuning({ filmScale: 1.7, reliefUnits: 55 })
    expect(BRISTLES.DEFAULT_SOLID_TUNING).toEqual(SHIPPED_DEFAULTS)
  })

  it('initialises the bag from a COPY of DEFAULT_SOLID_TUNING (never the shared object)', () => {
    expect(
      ENGINE.includes('private solidTuning: SolidTuning = { ...DEFAULT_SOLID_TUNING };'),
      'the engine bag starts from a spread copy',
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 4. Session memory (quick 261207-hnq D-5): the app tuning signal survives
//    brush and tool crossings — no switch path writes it, and the shared
//    defaults bag stays recoverable for the later bake (D-7).
// ---------------------------------------------------------------------------

describe('session memory (quick 261207-hnq D-5)', () => {
  it('a tuned value survives watercolor ↔ brush crossings and a tip pick', async () => {
    // The app record seam is node-safe (the app's whole suite runs in node);
    // import it across the workspace so the real switch paths execute.
    const app = await import(
      '../../../../app/src/components/physic-paint/view/aquarelleRecordState'
    )
    app.aquarelleActiveTool.value = 'brush'
    app.setAquarelleSolidTuning({ filmScale: 1.4, reliefUnits: 42 })
    const tuned = app.aquarelleSolidTuning.value
    expect(tuned.filmScale).toBe(1.4)
    expect(tuned.reliefUnits).toBe(42)
    // Crossing to Watercolor (a tool press IS a medium apply) and back.
    app.selectAquarellePaintTool('watercolor')
    app.selectAquarellePaintTool('brush')
    expect(app.aquarelleSolidTuning.value, 'the switch paths never write the bag').toBe(tuned)
    expect(app.aquarelleSolidTuning.value.filmScale).toBe(1.4)
    expect(app.aquarelleSolidTuning.value.reliefUnits).toBe(42)
    // A tip crossing is an equally harmless path.
    app.selectAquarelleTip('round')
    expect(app.aquarelleSolidTuning.value).toBe(tuned)
    // The shared defaults bag is untouched — the later-bake recovery source.
    expect(BRISTLES.DEFAULT_SOLID_TUNING).toEqual(SHIPPED_DEFAULTS)
  })
})

// ---------------------------------------------------------------------------
// 5. The three sampler rows (2026-12-08, the artist's order): each panel
//    slider runs LINEARLY over its internal band from SOLID_TUNING_BANDS —
//    Tip blur pre-filters the mask (1000 = the 2x2 mip), Sampling multiplies
//    the along-stroke repetition (5000, continuous at the top) and Motion
//    blur reaches 1000. The retired 0..100 exponential helpers, their UI_MAX
//    constants and their package-root exports never come back.
// ---------------------------------------------------------------------------

/** The retired exponential surface: helper names and UI_MAX constants. The
 *  absence pin looks them up by key, so it never spells a call. */
const RETIRED_TIP_SLIDER_NAMES = [
  'solidTipBlurFromUi',
  'solidTipBlurToUi',
  'solidTipSampleFromUi',
  'solidTipSampleToUi',
  'solidTipMotionBlurFromUi',
  'solidTipMotionBlurToUi',
  'SOLID_TIP_BLUR_UI_MAX',
  'SOLID_TIP_SAMPLE_UI_MAX',
  'SOLID_TIP_MOTION_BLUR_UI_MAX',
] as const

describe('linear sampler rows (2026-12-08)', () => {
  it("pins the artist's ceilings and each row's linear band", () => {
    // The artist's named ceilings (2026-12-08) ARE the linear band tops.
    expect(BRISTLES.SOLID_TIP_BLUR_MAX).toBe(1000)
    expect(BRISTLES.SOLID_TIP_SAMPLE_MAX).toBe(10000)
    expect(BRISTLES.SOLID_TIP_MOTION_BLUR_MAX).toBe(1000)
    const bands = BRISTLES.SOLID_TUNING_BANDS ?? ({} as Record<keyof SolidTuningShape, SolidTuningBand>)
    expect(bands.tipBlur).toEqual({
      min: 0,
      max: BRISTLES.SOLID_TIP_BLUR_MAX,
      step: 1,
      precision: 0,
    })
    expect(bands.tipSample).toEqual({
      min: 0,
      max: BRISTLES.SOLID_TIP_SAMPLE_MAX,
      step: 1,
      precision: 0,
    })
    expect(bands.tipMotionBlur).toEqual({
      min: 0,
      max: BRISTLES.SOLID_TIP_MOTION_BLUR_MAX,
      step: 1,
      precision: 0,
    })
  })

  it('retires the exponential helpers and UI_MAX constants from module and root', async () => {
    const bristles = bristleModule as unknown as Record<string, unknown>
    const root = (await import('../index')) as unknown as Record<string, unknown>
    for (const name of RETIRED_TIP_SLIDER_NAMES) {
      expect(bristles[name], `${name} must leave bristles.ts`).toBeUndefined()
      expect(root[name], `${name} must leave the package root`).toBeUndefined()
    }
  })
})
