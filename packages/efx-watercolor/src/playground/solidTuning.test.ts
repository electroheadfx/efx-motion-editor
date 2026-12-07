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

/** The ten tuning keys of the quick's scope (D-3), sorted. */
const TUNING_KEYS = [
  'alphaHi',
  'alphaLo',
  'alongStretch',
  'bodyGrain',
  'cavity',
  'filmScale',
  'gloss',
  'paperDepth',
  'reliefUnits',
  'shadeLift',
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
  it('DEFAULT_SOLID_TUNING exposes exactly the ten scope keys with the shipped values', () => {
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
  })

  it('SOLID_TUNING_BANDS covers the same ten keys, min < default < max, alpha bands disjoint', () => {
    const bands = BRISTLES.SOLID_TUNING_BANDS ?? ({} as Record<keyof SolidTuningShape, SolidTuningBand>)
    const defaults = BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)
    expect(Object.keys(bands).sort()).toEqual([...TUNING_KEYS].sort())
    for (const key of TUNING_KEYS) {
      const band = bands[key]
      expect(band, `band for ${key}`).toBeTruthy()
      expect(band.min, `${key} min < default`).toBeLessThan(defaults[key])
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
