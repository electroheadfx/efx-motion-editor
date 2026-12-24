// ============================================================
//  solidPressureSize.test.ts — Pressure size becomes a PER-STROKE
//  recorded brush setting (pressure-size-rerender, 2026-12-21).
//
//  The Render-tab "Pressure size" row (SolidTuning.pressureSize,
//  0..500 px) is a brush setting for FUTURE strokes only: changing
//  it must not re-render the painted canvas, and the already-painted
//  strokes keep the footprint they were painted with.
//
//  Law pinned here (quick 261221-kwj: the eight Medium surface responses):
//   1. The bridge attaches `solidPressureSize` ONLY for the eight
//      Medium surface responses (bristle-round/Gouache, bristle-acrylic,
//      bristle-impasto-soft, bristle-impasto-hard, bristle-chalk,
//      bristle-fiber-soft, bristle-solid, bristle-solid-paint —
//      `isSurfaceBristleResponse(base)`) and only when the caller
//      supplies one; absent keeps the pre-change brush shape (legacy
//      fallback to the document tuning bag). `isSolidResponseId` is
//      retired. `normalizeSolidPressureSize` clamps to
//      0..SOLID_PRESSURE_SIZE_MAX (trunc) and returns undefined for
//      non-finite input.
//   2. Engine.brushRadius reads the per-stroke value FIRST
//      (`brush.solidPressureSize ?? this.solidTuning.pressureSize`),
//      so an already-painted stroke keeps its own footprint after the
//      document tuning changes, and a legacy stroke (absent) falls back
//      to the document bag byte-identically. quick 261224-j3y: the eight
//      surface responses have a pressure-invariant base
//      (`pressureTaperFactor` returns 1 → the base is `size[1]`), so
//      the px addition is the ONLY pressure-size term:
//      diameter(p) = brushPx + maxPx·p; Max size 0 is exactly the Brush
//      size at every pressure.
//   3. Engine.setSolidTuning stores a pressureSize change WITHOUT a
//      redraw — pressureSize only feeds future strokes; every other
//      tuning key still redraws on a real change (one redraw for a
//      combined change).
//   4. The gate set's source of truth is `SURFACE_BRISTLE_RESPONSE_IDS`
//      in the leaf `bristles.ts` (import-free, no cycle with brushes.ts);
//      `SOLID_RESPONSE_IDS` stays the two Solid family ids and still
//      gates solidFilm / solidDig only.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// Namespace cast keeps a not-yet-exported symbol a clean per-test assertion
// failure instead of a module-load error for the whole suite.
import * as bridgeModule from './brushBridge'
import * as bristleModule from './bristles'
import * as rootModule from './index'
import { BRUSH_PRESETS, buildBrush, type Brush } from './brushes'
import { WatercolorEngine } from './Engine'

const HERE = dirname(fileURLToPath(import.meta.url))

interface SolidTuningShape {
  filmScale: number
  reliefUnits: number
  shadeLift: number
  cavity: number
  gloss: number
  paperDepth: number
  alongStretch: number
  alphaLo: number
  alphaHi: number
  tipBlur: number
  tipSample: number
  tipMotionBlur: number
  pressureSize: number
}

const BRISTLES = bristleModule as unknown as {
  DEFAULT_SOLID_TUNING?: SolidTuningShape
  SOLID_PRESSURE_SIZE?: number
  SOLID_PRESSURE_SIZE_MAX?: number
  SURFACE_BRISTLE_RESPONSE_IDS?: ReadonlySet<string>
  SOLID_RESPONSE_IDS?: ReadonlySet<string>
}

const ROOT = rootModule as unknown as {
  SOLID_RESPONSE_IDS?: ReadonlySet<string>
  SURFACE_BRISTLE_RESPONSE_IDS?: ReadonlySet<string>
  pressureTaperFactor?: (brushId: string, pressure: number, exponent: number) => number
}

const BRIDGE = bridgeModule as unknown as {
  normalizeSolidPressureSize?: (v: number | null | undefined) => number | undefined
  buildBrushForStroke: (
    brushId: string,
    options?: Record<string, unknown> | null,
  ) => Brush & { solidPressureSize?: number }
}

const stripComments = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '')

const ENGINE = stripComments(readFileSync(resolve(HERE, 'Engine.ts'), 'utf8'))
const BRISTLES_SOURCE = stripComments(readFileSync(resolve(HERE, 'bristles.ts'), 'utf8'))
const BRIDGE_SOURCE = readFileSync(resolve(HERE, 'brushBridge.ts'), 'utf8')
const INDEX_SOURCE = readFileSync(resolve(HERE, 'index.ts'), 'utf8')

/** The eight Medium surface responses (`SURFACE_BRISTLE_RESPONSE_IDS`). */
const SURFACE_IDS = [
  'bristle-round',
  'bristle-acrylic',
  'bristle-impasto-soft',
  'bristle-impasto-hard',
  'bristle-chalk',
  'bristle-fiber-soft',
  'bristle-solid',
  'bristle-solid-paint',
]

function presetBrush(id: string): Brush {
  const preset = BRUSH_PRESETS.find((p) => p.id === id)
  if (!preset) throw new Error(`brush preset not found: ${id}`)
  return buildBrush(preset)
}

function solidSizeOf(brush: unknown): number | undefined {
  return (brush as { solidPressureSize?: number }).solidPressureSize
}

function normalizeFn(): (v: number | null | undefined) => number | undefined {
  const fn = BRIDGE.normalizeSolidPressureSize
  expect(typeof fn, 'normalizeSolidPressureSize is exported from brushBridge.ts').toBe('function')
  return fn!
}

// ---------------------------------------------------------------------------
// 1. The bridge attach: the eight Medium surface responses, absent stays absent
// ---------------------------------------------------------------------------

describe('the bridge attach — solidPressureSize is a Medium-surface brush field', () => {
  it('isSurfaceBristleResponseId is the Pressure size id gate; isSolidResponseId is retired', () => {
    expect(
      'isSolidResponseId' in bridgeModule,
      'isSolidResponseId is retired from brushBridge.ts',
    ).toBe(false)
    expect(
      'isSurfaceBristleResponseId' in bridgeModule,
      'isSurfaceBristleResponseId stays exported',
    ).toBe(true)
    expect(
      BRIDGE_SOURCE.includes('isSolidResponseId'),
      'brushBridge.ts carries no isSolidResponseId',
    ).toBe(false)
    expect(
      INDEX_SOURCE.includes('isSolidResponseId'),
      'index.ts carries no isSolidResponseId export',
    ).toBe(false)
  })

  it('normalizeSolidPressureSize clamps to 0..500 (trunc) and rejects non-finite input', () => {
    const normalize = normalizeFn()
    expect(BRISTLES.SOLID_PRESSURE_SIZE_MAX).toBe(500)
    expect(normalize(200)).toBe(200)
    expect(normalize(50)).toBe(50)
    expect(normalize(0)).toBe(0)
    expect(normalize(600)).toBe(500)
    expect(normalize(-5)).toBe(0)
    expect(normalize(12.9)).toBe(12)
    expect(normalize(undefined)).toBeUndefined()
    expect(normalize(null)).toBeUndefined()
    expect(normalize(Number.NaN)).toBeUndefined()
    expect(normalize(Number.POSITIVE_INFINITY)).toBeUndefined()
  })

  it('buildBrushForStroke attaches solidPressureSize for every Medium surface response', () => {
    for (const id of SURFACE_IDS) {
      const brush = BRIDGE.buildBrushForStroke(id, { solidPressureSize: 200 })
      expect(solidSizeOf(brush), `${id} carries the per-stroke Pressure size`).toBe(200)
    }
    const paint = BRIDGE.buildBrushForStroke('bristle-solid-paint', { solidPressureSize: 50 })
    expect(solidSizeOf(paint)).toBe(50)
    expect(solidSizeOf(BRIDGE.buildBrushForStroke('bristle-solid', { solidPressureSize: 0 }))).toBe(0)
    // Clamped through the normaliser.
    expect(solidSizeOf(BRIDGE.buildBrushForStroke('bristle-solid', { solidPressureSize: 600 }))).toBe(500)
    expect(solidSizeOf(BRIDGE.buildBrushForStroke('bristle-solid', { solidPressureSize: -5 }))).toBe(0)
  })

  it('absent or undefined keeps the pre-change brush shape (no key on the object)', () => {
    const plain = BRIDGE.buildBrushForStroke('bristle-solid')
    expect('solidPressureSize' in plain).toBe(false)
    const explicitUndefined = BRIDGE.buildBrushForStroke('bristle-solid', { solidPressureSize: undefined })
    expect('solidPressureSize' in explicitUndefined).toBe(false)
    // Non-finite input is treated as absent, not as 0.
    const nan = BRIDGE.buildBrushForStroke('bristle-solid', { solidPressureSize: Number.NaN })
    expect('solidPressureSize' in nan).toBe(false)
  })

  it('never attaches to another response, even when the option is supplied', () => {
    for (const id of ['round', 'flat', 'pen', 'detail']) {
      const brush = BRIDGE.buildBrushForStroke(id, { solidPressureSize: 200 })
      expect('solidPressureSize' in brush, `${id} must stay untouched`).toBe(false)
    }
  })

  it('survives the overrides multiplier path (sizeCurve etc.)', () => {
    const brush = BRIDGE.buildBrushForStroke('bristle-solid', {
      solidPressureSize: 200,
      overrides: { sizeCurve: 2 },
    })
    expect(solidSizeOf(brush)).toBe(200)
  })
})

// ---------------------------------------------------------------------------
// 2. Engine.brushRadius — per-stroke first, document tuning fallback
// ---------------------------------------------------------------------------

const SIZE_MULT_AT_HALF = 1
const H = 1080

interface EngineRadiusHarness {
  params: { size: number }
  brush: Brush
  solidTuning: SolidTuningShape
  workingHeight: number
  stroke: { sizePr: number } | null
  redraw(): void
  setSolidTuning(next: Partial<SolidTuningShape>): void
  brushRadius(pr: number, speed: number, widthFactor?: number): number
}

function makeRadiusEngine(
  brush: Brush,
): { engine: EngineRadiusHarness; redraws: () => number } {
  let redraws = 0
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineRadiusHarness
  engine.params = { size: 0.5 }
  engine.brush = brush
  engine.solidTuning = { ...(BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)) }
  engine.workingHeight = H
  engine.stroke = null
  engine.redraw = () => { redraws += 1 }
  return { engine, redraws: () => redraws }
}

function sizedBrush(id: string, solidPressureSize: number | undefined): Brush {
  const base = presetBrush(id)
  if (solidPressureSize === undefined) return base
  return { ...base, solidPressureSize } as Brush
}

describe('Engine.brushRadius — the stroke footprint is per-stroke recorded', () => {
  const shipped = (brush: Brush): number =>
    brush.size[1] * SIZE_MULT_AT_HALF * 0.8

  it('the per-stroke solidPressureSize wins over the document tuning bag', () => {
    const b = sizedBrush('bristle-solid', 200)
    const { engine } = makeRadiusEngine(b)
    // Document tuning 0: the stroke was painted with 200 → keep 200.
    engine.setSolidTuning({ pressureSize: 0 })
    engine.stroke = { sizePr: 1 }
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(shipped(b) + 200 / (2 * H), 10)
    // Document tuning 500: the stroke still carries its own 200.
    engine.setSolidTuning({ pressureSize: 500 })
    engine.stroke = { sizePr: 0.4 }
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(shipped(b) + 80 / (2 * H), 10)
  })

  it('a recorded 0 stays at the shipped footprint even when the document tuning grows', () => {
    const b = sizedBrush('bristle-solid', 0)
    const { engine } = makeRadiusEngine(b)
    engine.setSolidTuning({ pressureSize: 500 })
    engine.stroke = { sizePr: 1 }
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(shipped(b), 10)
  })

  it('a legacy stroke (absent field) falls back to the document tuning bag', () => {
    const b = presetBrush('bristle-solid')
    expect('solidPressureSize' in b).toBe(false)
    const { engine } = makeRadiusEngine(b)
    engine.stroke = { sizePr: 1 }
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(shipped(b) + 50 / (2 * H), 10)
    engine.setSolidTuning({ pressureSize: 0 })
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(shipped(b), 10)
    engine.setSolidTuning({ pressureSize: 250 })
    engine.stroke = { sizePr: 0.4 }
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(shipped(b) + 100 / (2 * H), 10)
  })

  it('a mouse (sizePr 0) adds nothing whatever the recorded value', () => {
    const b = sizedBrush('bristle-solid', 500)
    const { engine } = makeRadiusEngine(b)
    engine.stroke = { sizePr: 0 }
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(shipped(b), 10)
  })

  it('a watercolor response stays inert even if the field is present', () => {
    const b = sizedBrush('round', 500)
    const { engine } = makeRadiusEngine(b)
    engine.stroke = { sizePr: 1 }
    const expected =
      (b.size[0] + (b.size[1] - b.size[0]) * Math.pow(1, b.pressureSize)) *
      SIZE_MULT_AT_HALF *
      0.8
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(expected, 10)
  })

  it('bristle-round: the base is pressure-invariant — the px addition is the only pressure-size term', () => {
    const b = sizedBrush('bristle-round', 500)
    const { engine } = makeRadiusEngine(b)
    const base = b.size[1] * SIZE_MULT_AT_HALF * 0.8
    engine.stroke = { sizePr: 1 }
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(base + 500 / (2 * H), 10)
    engine.stroke = { sizePr: 0.4 }
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(base + 200 / (2 * H), 10)
    // Max size 0: exactly the Brush size at pressure 0.4.
    const zero = sizedBrush('bristle-round', 0)
    const { engine: zeroEngine } = makeRadiusEngine(zero)
    zeroEngine.stroke = { sizePr: 0.4 }
    expect(zeroEngine.brushRadius(0.4, 0, 1)).toBeCloseTo(
      zero.size[1] * SIZE_MULT_AT_HALF * 0.8,
      10,
    )
  })

  it('ordered footprint on the REAL Engine.brushRadius: the Gouache base is pressure-invariant and grows with the document Max size', () => {
    const b = presetBrush('bristle-round')
    const { engine } = makeRadiusEngine(b)
    const base = b.size[1] * SIZE_MULT_AT_HALF * 0.8
    engine.setSolidTuning({ pressureSize: 0 })
    engine.stroke = { sizePr: 0.4 }
    const atZero = engine.brushRadius(0.4, 0, 1)
    expect(atZero).toBeCloseTo(base, 10)
    engine.setSolidTuning({ pressureSize: 500 })
    engine.stroke = { sizePr: 1 }
    const atMax = engine.brushRadius(1, 0, 1)
    expect(atMax).toBeCloseTo(base + 500 / (2 * H), 10)
    engine.stroke = { sizePr: 0.4 }
    expect(engine.brushRadius(0.4, 0, 1)).toBeCloseTo(base + 200 / (2 * H), 10)
    expect(atMax).toBeGreaterThan(atZero)
  })

  it('pins the per-stroke read with the document-tuning fallback (source)', () => {
    expect(
      ENGINE.includes('b.solidPressureSize ?? this.solidTuning.pressureSize'),
      'brushRadius reads the per-stroke value first and falls back to the bag',
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 2a. The pressure-invariant surface base (quick 261224-j3y)
// ---------------------------------------------------------------------------

describe('the pressure-invariant surface base (quick 261224-j3y)', () => {
  it('pressureTaperFactor is exported from bristles.ts and re-exported at the package root', () => {
    expect(
      INDEX_SOURCE.includes('pressureTaperFactor,'),
      'index.ts re-exports pressureTaperFactor from ./bristles',
    ).toBe(true)
    expect(
      typeof ROOT.pressureTaperFactor,
      'pressureTaperFactor resolves through the package root',
    ).toBe('function')
    expect(
      BRISTLES_SOURCE.includes('export function pressureTaperFactor('),
      'bristles.ts declares pressureTaperFactor',
    ).toBe(true)
  })

  it('Engine.brushRadius applies the ONE taper helper', () => {
    expect(
      ENGINE.includes('pressureTaperFactor(b.id, pr, b.pressureSize)'),
      'the engine reads the shared pressureTaperFactor',
    ).toBe(true)
  })

  it('Max size 0 paints exactly the Brush size at every pen pressure — all eight surface responses', () => {
    for (const id of SURFACE_IDS) {
      const base = presetBrush(id).size[1] * SIZE_MULT_AT_HALF * 0.8
      // arm 1: the per-stroke value 0.
      const { engine: engineA } = makeRadiusEngine(sizedBrush(id, 0))
      // arm 2: a legacy stroke (absent field) with the document tuning at 0.
      const { engine: engineB } = makeRadiusEngine(presetBrush(id))
      engineB.setSolidTuning({ pressureSize: 0 })
      for (const pressure of [0, 0.1, 0.4, 1]) {
        engineA.stroke = { sizePr: pressure }
        expect(engineA.brushRadius(pressure, 0, 1), `${id} per-stroke 0 at p=${pressure}`).toBeCloseTo(
          base,
          10,
        )
        engineB.stroke = { sizePr: pressure }
        expect(engineB.brushRadius(pressure, 0, 1), `${id} document 0 at p=${pressure}`).toBeCloseTo(
          base,
          10,
        )
      }
    }
  })

  it('diameter(p) = brushPx + maxPx·p — Max size 300 moves the radius linearly with pressure', () => {
    for (const id of ['bristle-round', 'bristle-chalk', 'bristle-acrylic']) {
      const b = sizedBrush(id, 300)
      const base = b.size[1] * SIZE_MULT_AT_HALF * 0.8
      const { engine } = makeRadiusEngine(b)
      for (const pressure of [0, 0.1, 0.4, 1]) {
        engine.stroke = { sizePr: pressure }
        expect(engine.brushRadius(pressure, 0, 1), `${id} at p=${pressure}`).toBeCloseTo(
          base + (300 * pressure) / (2 * H),
          10,
        )
      }
    }
  })
})

// ---------------------------------------------------------------------------
// 2b. The gate set (quick 261221-kwj) — source pins
// ---------------------------------------------------------------------------

describe('the Pressure size gate covers the eight Medium surface responses', () => {
  it('SURFACE_BRISTLE_RESPONSE_IDS is the eight surface responses, Pen 1B excluded', () => {
    const surf = BRISTLES.SURFACE_BRISTLE_RESPONSE_IDS
    expect(surf, 'SURFACE_BRISTLE_RESPONSE_IDS is exported from bristles.ts').toBeInstanceOf(Set)
    expect([...(surf ?? [])]).toEqual(SURFACE_IDS)
    expect((surf ?? new Set<string>()).has('pen'), 'Pen 1B stays out of the surface set').toBe(false)
  })

  it('SOLID_RESPONSE_IDS stays the two Solid family ids (solidFilm / solidDig only)', () => {
    const solid = BRISTLES.SOLID_RESPONSE_IDS
    expect(solid, 'SOLID_RESPONSE_IDS is exported from bristles.ts').toBeInstanceOf(Set)
    expect([...(solid ?? [])]).toEqual(['bristle-solid', 'bristle-solid-paint'])
    expect(
      BRISTLES_SOURCE.includes('export const SOLID_RESPONSE_IDS: ReadonlySet<string> = new Set(['),
      'the SOLID_RESPONSE_IDS declaration is untouched',
    ).toBe(true)
  })

  it('SOLID_RESPONSE_IDS is re-exported at the package root (quick 261221-lqu top-bar UI gate)', () => {
    expect(
      INDEX_SOURCE.includes('SOLID_RESPONSE_IDS,'),
      'index.ts re-exports SOLID_RESPONSE_IDS from ./bristles',
    ).toBe(true)
    expect(ROOT.SOLID_RESPONSE_IDS, 'SOLID_RESPONSE_IDS resolves through the package root').toBeInstanceOf(Set)
    expect([...(ROOT.SOLID_RESPONSE_IDS ?? [])].sort()).toEqual(['bristle-solid', 'bristle-solid-paint'])
  })

  it('SURFACE_BRISTLE_RESPONSE_IDS is re-exported at the package root (quick 261221-lqu dual-band UI gate)', () => {
    expect(
      INDEX_SOURCE.includes('SURFACE_BRISTLE_RESPONSE_IDS,'),
      'index.ts re-exports SURFACE_BRISTLE_RESPONSE_IDS from ./bristles',
    ).toBe(true)
    expect(
      ROOT.SURFACE_BRISTLE_RESPONSE_IDS,
      'SURFACE_BRISTLE_RESPONSE_IDS resolves through the package root',
    ).toBeInstanceOf(Set)
    expect([...(ROOT.SURFACE_BRISTLE_RESPONSE_IDS ?? [])]).toEqual(SURFACE_IDS)
    expect((ROOT.SURFACE_BRISTLE_RESPONSE_IDS ?? new Set<string>()).has('pen')).toBe(false)
  })

  it('solidPressureRadius gates on SURFACE_BRISTLE_RESPONSE_IDS, never on SOLID_RESPONSE_IDS', () => {
    expect(
      BRISTLES_SOURCE.includes('if (!SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 0;'),
      'the Pressure size gate reads the surface-bristle set',
    ).toBe(true)
    expect(
      BRISTLES_SOURCE.includes('SOLID_RESPONSE_IDS.has(brushId)'),
      'SOLID_RESPONSE_IDS is no longer the Pressure size gate',
    ).toBe(false)
  })

  it('bristles.ts stays import-free (the surface set lives in the leaf module, no cycle)', () => {
    expect(/^\s*import\b/m.test(BRISTLES_SOURCE), 'bristles.ts has no import statement').toBe(false)
  })

  it('Engine.ts keeps the Solid film gates and the unchanged brushRadius read', () => {
    expect(ENGINE.includes('const solidDig = SOLID_RESPONSE_IDS.has(b.id);')).toBe(true)
    expect(ENGINE.includes('const solidFilm = SOLID_RESPONSE_IDS.has(b.id);')).toBe(true)
    expect(
      (ENGINE.match(/SOLID_RESPONSE_IDS\.has\(b\.id\)/g) ?? []).length,
      'exactly the two Solid film gates',
    ).toBe(2)
    expect(ENGINE.includes('b.solidPressureSize ?? this.solidTuning.pressureSize')).toBe(true)
    expect(ENGINE.includes('solidPressureRadius(')).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 3. Engine.setSolidTuning — pressureSize never redraws; render keys still do
// ---------------------------------------------------------------------------

interface EngineTuningHarness {
  solidTuning: SolidTuningShape
  redraw(): void
  setSolidTuning(next: Partial<SolidTuningShape>): void
}

function makeTuningEngine(): { engine: EngineTuningHarness; redraws: () => number } {
  let redraws = 0
  const engine = Object.create(WatercolorEngine.prototype) as unknown as EngineTuningHarness
  engine.solidTuning = { ...(BRISTLES.DEFAULT_SOLID_TUNING ?? ({} as SolidTuningShape)) }
  engine.redraw = () => { redraws += 1 }
  return { engine, redraws: () => redraws }
}

describe('Engine.setSolidTuning — a pressureSize change does not repaint', () => {
  it('stores the clamped pressureSize with ZERO redraws', () => {
    const { engine, redraws } = makeTuningEngine()
    engine.setSolidTuning({ pressureSize: 600 })
    expect(engine.solidTuning.pressureSize).toBe(500)
    expect(redraws(), 'pressureSize feeds future strokes only').toBe(0)
    engine.setSolidTuning({ pressureSize: 500 })
    expect(redraws(), 'a same-value proposal is a no-op').toBe(0)
    engine.setSolidTuning({ pressureSize: 200 })
    expect(engine.solidTuning.pressureSize).toBe(200)
    expect(redraws()).toBe(0)
  })

  it('a render-side key still requests exactly one redraw', () => {
    const { engine, redraws } = makeTuningEngine()
    engine.setSolidTuning({ tipBlur: 100 })
    expect(engine.solidTuning.tipBlur).toBe(100)
    expect(redraws()).toBe(1)
  })

  it('a combined change redraws once; a later pressureSize-only change adds none', () => {
    const { engine, redraws } = makeTuningEngine()
    engine.setSolidTuning({ pressureSize: 200, tipBlur: 50 })
    expect(engine.solidTuning.pressureSize).toBe(200)
    expect(engine.solidTuning.tipBlur).toBe(50)
    expect(redraws()).toBe(1)
    engine.setSolidTuning({ pressureSize: 350 })
    expect(engine.solidTuning.pressureSize).toBe(350)
    expect(redraws()).toBe(1)
  })

  it('pins the single gated redraw call in the setter body (source)', () => {
    const start = ENGINE.indexOf('setSolidTuning(next: Partial<SolidTuning>) {')
    expect(start).toBeGreaterThan(-1)
    const end = ENGINE.indexOf('setWorkingHeight', start)
    expect(end).toBeGreaterThan(start)
    const body = ENGINE.slice(start, end)
    expect((body.match(/this\.redraw\(\)/g) ?? []).length, 'one redraw call in the setter').toBe(1)
    expect(body).toContain("if (key !== 'pressureSize') renderChanged = true;")
    expect(body).toContain('if (renderChanged) this.redraw();')
  })
})
