// ============================================================
//  solidPressureSize.test.ts — Pressure size becomes a PER-STROKE
//  recorded brush setting (pressure-size-rerender, 2026-12-21).
//
//  The Render-tab "Pressure size" row (SolidTuning.pressureSize,
//  0..500 px) is a brush setting for FUTURE strokes only: changing
//  it must not re-render the painted canvas, and the already-painted
//  strokes keep the footprint they were painted with.
//
//  Law pinned here:
//   1. The bridge attaches `solidPressureSize` ONLY for the Solid
//      response ids ('bristle-solid' / 'bristle-solid-paint') and
//      only when the caller supplies one; absent keeps the pre-change
//      brush shape (legacy fallback to the document tuning bag).
//      `normalizeSolidPressureSize` clamps to 0..SOLID_PRESSURE_SIZE_MAX
//      (trunc) and returns undefined for non-finite input.
//   2. Engine.brushRadius reads the per-stroke value FIRST
//      (`brush.solidPressureSize ?? this.solidTuning.pressureSize`),
//      so an already-painted stroke keeps its own footprint after the
//      document tuning changes, and a legacy stroke (absent) falls back
//      to the document bag byte-identically.
//   3. Engine.setSolidTuning stores a pressureSize change WITHOUT a
//      redraw — pressureSize only feeds future strokes; every other
//      tuning key still redraws on a real change (one redraw for a
//      combined change).
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// Namespace cast keeps a not-yet-exported symbol a clean per-test assertion
// failure instead of a module-load error for the whole suite.
import * as bridgeModule from './brushBridge'
import * as bristleModule from './bristles'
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
}

const BRIDGE = bridgeModule as unknown as {
  normalizeSolidPressureSize?: (v: number | null | undefined) => number | undefined
  isSolidResponseId?: (brushId: string) => boolean
  buildBrushForStroke: (
    brushId: string,
    options?: Record<string, unknown> | null,
  ) => Brush & { solidPressureSize?: number }
}

const ENGINE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .replace(/\/\/[^\n]*/g, '')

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

function isSolidFn(): (brushId: string) => boolean {
  const fn = BRIDGE.isSolidResponseId
  expect(typeof fn, 'isSolidResponseId is exported from brushBridge.ts').toBe('function')
  return fn!
}

// ---------------------------------------------------------------------------
// 1. The bridge attach: Solid-family only, absent stays absent
// ---------------------------------------------------------------------------

describe('the bridge attach — solidPressureSize is a Solid-family brush field', () => {
  it('isSolidResponseId is true only for the Solid family ids', () => {
    const isSolid = isSolidFn()
    expect(isSolid('bristle-solid')).toBe(true)
    expect(isSolid('bristle-solid-paint')).toBe(true)
    for (const id of [
      'bristle-round',
      'round',
      'pen',
      'bristle-acrylic',
      'bristle-chalk',
      'bristle-impasto-soft',
      'bristle-fiber-soft',
      'unknown-id',
    ]) {
      expect(isSolid(id), `${id} is not the Solid family`).toBe(false)
    }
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

  it('buildBrushForStroke attaches solidPressureSize ONLY for Solid responses', () => {
    const sized = BRIDGE.buildBrushForStroke('bristle-solid', { solidPressureSize: 200 })
    expect(solidSizeOf(sized)).toBe(200)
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
    for (const id of ['bristle-round', 'round', 'pen', 'bristle-acrylic']) {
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

  it('a non-solid response stays inert even if the field is present', () => {
    const b = sizedBrush('bristle-round', 500)
    const { engine } = makeRadiusEngine(b)
    engine.stroke = { sizePr: 1 }
    const expected =
      (b.size[0] + (b.size[1] - b.size[0]) * Math.pow(1, b.pressureSize)) *
      SIZE_MULT_AT_HALF *
      0.8
    expect(engine.brushRadius(1, 0, 1)).toBeCloseTo(expected, 10)
  })

  it('pins the per-stroke read with the document-tuning fallback (source)', () => {
    expect(
      ENGINE.includes('b.solidPressureSize ?? this.solidTuning.pressureSize'),
      'brushRadius reads the per-stroke value first and falls back to the bag',
    ).toBe(true)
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
