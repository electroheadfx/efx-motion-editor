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
  tipBlur: number
  tipSample: number
  tipMotionBlur: number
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
  SOLID_TIP_MOTION_BLUR_MAX?: number
  SOLID_TIP_BLUR_UI_MAX?: number
  SOLID_TIP_SAMPLE_UI_MAX?: number
  SOLID_TIP_MOTION_BLUR_UI_MAX?: number
  solidTipBlurFromUi?: (ui: number) => number
  solidTipBlurToUi?: (internal: number) => number
  solidTipSampleFromUi?: (ui: number) => number
  solidTipSampleToUi?: (internal: number) => number
  solidTipMotionBlurFromUi?: (ui: number) => number
  solidTipMotionBlurToUi?: (internal: number) => number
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

/** The tuning keys: the quick's ten scope keys (D-3) plus the artist's three
 *  Render-tab sampler rows (2026-12-07; 2026-12-08 Blur is back as the tip
 *  PRE-FILTER), sorted. */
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
  'tipBlur',
  'tipMotionBlur',
  'tipSample',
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
  // 2026-12-08: all three panel sliders are 0..100 exponential onto these
  // bands. Blur pre-filters the mask (default 0, reaches 1000 = the LOD 7.2
  // ceiling); Sampling multiplies the along repetition (default 0, reaches
  // 5000); Motion blur defaults 0 and reaches 1000.
  tipBlur: { min: 0, max: 1000, step: 1, precision: 0 },
  tipSample: { min: 0, max: 5000, step: 1, precision: 0 },
  tipMotionBlur: { min: 0, max: 1000, step: 1, precision: 0 },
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
  it('DEFAULT_SOLID_TUNING exposes exactly the twelve keys with the shipped values', () => {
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

  it('SOLID_TUNING_BANDS covers the same keys, min <= default < max, alpha bands disjoint', () => {
    const bands = BRISTLES.SOLID_TUNING_BANDS ?? ({} as Record<keyof SolidTuningShape, SolidTuningBand>)
    const defaults = BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)
    expect(Object.keys(bands).sort()).toEqual([...TUNING_KEYS].sort())
    for (const key of TUNING_KEYS) {
      const band = bands[key]
      expect(band, `band for ${key}`).toBeTruthy()
      // The two Render-tab sampler rows sit AT their minimum by default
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
// 5. The three sampler rows' exponential panel curves (2026-12-08, the
//    artist's order): each slider is 0..100 and drives an internal band —
//    Blur pre-filters the mask (1000 = the 2x2 mip), Sampling multiplies the
//    along-stroke repetition (5000, continuous at the top) and Motion blur
//    reaches 1000.
// ---------------------------------------------------------------------------

describe('sampler slider curves (2026-12-08)', () => {
  it("maps 0..100 exponentially onto each row's internal band", () => {
    const rows = [
      {
        fromUi: BRISTLES.solidTipBlurFromUi!,
        toUi: BRISTLES.solidTipBlurToUi!,
        uiMax: BRISTLES.SOLID_TIP_BLUR_UI_MAX!,
        max: BRISTLES.SOLID_TIP_BLUR_MAX!,
      },
      {
        fromUi: BRISTLES.solidTipSampleFromUi!,
        toUi: BRISTLES.solidTipSampleToUi!,
        uiMax: BRISTLES.SOLID_TIP_SAMPLE_UI_MAX!,
        max: BRISTLES.SOLID_TIP_SAMPLE_MAX!,
      },
      {
        fromUi: BRISTLES.solidTipMotionBlurFromUi!,
        toUi: BRISTLES.solidTipMotionBlurToUi!,
        uiMax: BRISTLES.SOLID_TIP_MOTION_BLUR_UI_MAX!,
        max: BRISTLES.SOLID_TIP_MOTION_BLUR_MAX!,
      },
    ]
    for (const row of rows) {
      expect(row.fromUi(0)).toBe(0)
      expect(row.fromUi(row.uiMax)).toBe(row.max)
      expect(row.toUi(0)).toBe(0)
      expect(row.toUi(row.max)).toBe(row.uiMax)
      // Exponential: halfway up the slider is far below half the ceiling.
      const mid = row.fromUi(row.uiMax / 2)
      expect(mid).toBeGreaterThan(0)
      expect(mid).toBeLessThan(row.max / 10)
      // Monotonic across the whole travel.
      let prev = 0
      for (let ui = 0; ui <= row.uiMax; ui += 1) {
        const value = row.fromUi(ui)
        expect(value).toBeGreaterThanOrEqual(prev)
        prev = value
      }
    }
    // The artist's named ceilings (2026-12-08).
    expect(BRISTLES.SOLID_TIP_BLUR_MAX).toBe(1000)
    expect(BRISTLES.SOLID_TIP_SAMPLE_MAX).toBe(5000)
    expect(BRISTLES.SOLID_TIP_MOTION_BLUR_MAX).toBe(1000)
  })
})
