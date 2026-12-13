// ============================================================
//  surfaceLaw — quick 261213-tpo: the TIP OFFSET surface-law pins.
//
//  This file recreates the deleted surface-law suite (924c07f5d)
//  carrying ONLY the offset permutation pins:
//
//   1. SELECTION. gatherProgram picks the shipped surface programs at
//      offset 1 (`brush.tipOffset` absent), the OFFSET permutations at
//      0/N, and composes the v6.4 corner fade ON TOP of the selected
//      set only while a corner-sealed dab carries the dose
//      (`tipCornerFade > 0`). An offset-1 brush can never reach the
//      offset bytes.
//   2. BYTE ISOLATION. `uTipOffset` is declared ONLY by the offset
//      permutations and the stamp branch text exists ONLY there, so
//      every shipped gather (BRISTLE_GATHER, _NEUTRAL, _SURFACE and
//      _SURFACE_CORNER) keeps its exact pre-change bytes — inert text
//      shifts the driver's codegen by ~1 LSB.
//   3. THE LAW TEXT. One chip cycle spans uTipOffset × 2 × hw, the
//      mask maps once across the first 2 × hw of each period
//      (`u = uCycle * uTipOffset + 0.5`, chip never stretched) and
//      the remainder reads dry (`uCycle > 1/uTipOffset` returns 0).
//      At offset 0 the stamp branch samples the WHOLE tip in the dab
//      frame through tipTap (Tip blur mip pre-filter) and returns
//      BEFORE the study gate and the span culls (no arc union).
//   4. THE STUDY ARM IS UNTOUCHED. The uTipStudyRibbon body and its
//      alongStretch mapping are byte-identical to the shipped
//      surface gather in both offset variants.
//
//  No WebGL2 here: the selection is driven on a prototype-created
//  engine whose program factory records the source string, and the
//  law is pinned at the source text (the solidMotif.test.ts idiom).
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { BRUSH_PRESETS, buildBrush, type Brush, type BrushPreset } from './brushes'
import { WatercolorEngine } from './Engine'
import {
  BRISTLE_GATHER,
  BRISTLE_GATHER_NEUTRAL,
  BRISTLE_GATHER_SURFACE,
  BRISTLE_GATHER_SURFACE_CORNER,
  BRISTLE_GATHER_SURFACE_OFFSET,
  BRISTLE_GATHER_SURFACE_OFFSET_CORNER,
  bristleDepositSurfaceFS,
  bristleDepositSurfaceCornerFS,
  bristleDepositSurfaceOffsetCornerFS,
  bristleDepositSurfaceOffsetFS,
  bristleMarkerSurfaceFS,
  bristleMarkerSurfaceOffsetFS,
  bristleMarkerSurfaceOffsetCornerFS,
} from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')

function preset(id: string): BrushPreset {
  const found = BRUSH_PRESETS.find((candidate) => candidate.id === id)
  if (!found) throw new Error(`brush preset '${id}' is missing`)
  return found
}

// The offset law's own text, written once.
const STAMP_GATE = 'if (uTipOffset < 0.5) {'
const STUDY_GATE = 'if (uTipStudyRibbon > 0.5) {'
const OFFSET_UNIFORM = 'uniform float uTipOffset;'
const CYCLE_LINE = 'float uCycle = fract((alongPx / hw) * 0.5 / uTipOffset);'
const DRY_GATE = 'if (uTipOffset > 1.5 && uCycle > 1.0 / uTipOffset) return 0.0;'
const OFFSET_MAPPING = 'float u = uCycle * uTipOffset + 0.5;'
const SHIPPED_MAPPING = 'float u = (alongPx / hw) * 0.5 + 0.5;'

function countOf(source: string, needle: string): number {
  let count = 0
  let index = source.indexOf(needle)
  while (index !== -1) {
    count += 1
    index = source.indexOf(needle, index + needle.length)
  }
  return count
}

// --- 1. SELECTION: gatherProgram on a prototype engine ---------------------

type GatherWhich =
  | 'bristleDeposit'
  | 'bristleCover'
  | 'bristleRelief'
  | 'bristleCoverLayer'
  | 'bristleMarker'

interface GatherEngine {
  brush: Brush
  tipCornerFade: number
  g: { program: (source: string) => { u: Record<string, unknown>; bind: () => void } }
  gatherProgram: (which: GatherWhich) => unknown
}

/**
 * A prototype-created engine with the program factory recording every
 * compiled source. `gatherProgram` is the shipped method; only its GLSL
 * compile step is stubbed (no WebGL2 in vitest).
 */
function gatherHarness(brush: Brush): { engine: GatherEngine; sources: string[] } {
  const sources: string[] = []
  const engine = Object.create(WatercolorEngine.prototype) as GatherEngine
  engine.brush = brush
  engine.tipCornerFade = 0
  engine.g = {
    program: (source: string) => {
      sources.push(source)
      return { u: {}, bind: () => {} }
    },
  }
  return { engine, sources }
}

const SURFACE_BRUSH: Brush = buildBrush(preset('bristle-solid'))
const offsetBrush = (tipOffset: number): Brush => ({
  ...buildBrush(preset('bristle-solid')),
  tipOffset,
})

describe('gatherProgram selects the offset set only at a non-1 offset (261213-tpo)', () => {
  // A set compiles once in declaration order (deposit first, marker last),
  // so the DEPOSIT source is the set's first compile and the MARKER its last.
  it('offset 1 draws the shipped surface bytes', () => {
    const { engine, sources } = gatherHarness(SURFACE_BRUSH)
    engine.gatherProgram('bristleDeposit')
    expect(sources.length).toBe(5)
    expect(sources[0]).toBe(bristleDepositSurfaceFS)
  })

  it('offset 1 with a corner dose draws the shipped CORNER bytes, not the offset set', () => {
    const { engine, sources } = gatherHarness(SURFACE_BRUSH)
    engine.tipCornerFade = 1
    engine.gatherProgram('bristleDeposit')
    expect(sources[0]).toBe(bristleDepositSurfaceCornerFS)
  })

  it('offset 0 (stamp mode) draws the offset permutation', () => {
    const { engine, sources } = gatherHarness(offsetBrush(0))
    engine.gatherProgram('bristleDeposit')
    expect(sources[0]).toBe(bristleDepositSurfaceOffsetFS)
  })

  it('offset N (2..16) draws the offset permutation — every consumer', () => {
    const deposit = gatherHarness(offsetBrush(2))
    deposit.engine.gatherProgram('bristleDeposit')
    expect(deposit.sources[0]).toBe(bristleDepositSurfaceOffsetFS)
    const marker = gatherHarness(offsetBrush(16))
    marker.engine.gatherProgram('bristleMarker')
    expect(marker.sources[marker.sources.length - 1]).toBe(bristleMarkerSurfaceOffsetFS)
  })

  it('offset N with a corner dose composes the fade on the offset set', () => {
    const { engine, sources } = gatherHarness(offsetBrush(2))
    engine.tipCornerFade = 1
    engine.gatherProgram('bristleDeposit')
    expect(sources[0]).toBe(bristleDepositSurfaceOffsetCornerFS)
    const marker = gatherHarness(offsetBrush(4))
    marker.engine.tipCornerFade = 1
    marker.engine.gatherProgram('bristleMarker')
    expect(marker.sources[marker.sources.length - 1]).toBe(
      bristleMarkerSurfaceOffsetCornerFS,
    )
  })

  it('gatherProgram reads brush.tipOffset ?? 1 — absent is the shipped law', () => {
    // The one selector line, pinned at the source (the engine never compiles
    // an offset permutation for a brush that never set one).
    expect(ENGINE_SOURCE.includes('if ((this.brush.tipOffset ?? 1) !== 1) {')).toBe(true)
    // The uniform bind follows the same default.
    expect(
      ENGINE_SOURCE.includes('gl.uniform1f(p.u.uTipOffset!, this.brush.tipOffset ?? 1);'),
    ).toBe(true)
  })
})

// --- 2. BYTE ISOLATION: shipped gathers never see the offset text ----------

describe('the offset text lives only in the offset permutations (261213-tpo)', () => {
  it('declares uTipOffset only in the offset variants, once each', () => {
    for (const shipped of [
      BRISTLE_GATHER,
      BRISTLE_GATHER_NEUTRAL,
      BRISTLE_GATHER_SURFACE,
      BRISTLE_GATHER_SURFACE_CORNER,
    ]) {
      expect(shipped.includes(OFFSET_UNIFORM)).toBe(false)
    }
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET, OFFSET_UNIFORM)).toBe(1)
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET_CORNER, OFFSET_UNIFORM)).toBe(1)
    // The uniform is declared before the tipMask that reads it (GLSL order).
    expect(BRISTLE_GATHER_SURFACE_OFFSET.indexOf(OFFSET_UNIFORM)).toBeLessThan(
      BRISTLE_GATHER_SURFACE_OFFSET.indexOf('float tipMask('),
    )
  })

  it('keeps the stamp branch out of every shipped gather', () => {
    for (const shipped of [
      BRISTLE_GATHER,
      BRISTLE_GATHER_NEUTRAL,
      BRISTLE_GATHER_SURFACE,
      BRISTLE_GATHER_SURFACE_CORNER,
    ]) {
      expect(shipped.includes(STAMP_GATE)).toBe(false)
      expect(shipped.includes(CYCLE_LINE)).toBe(false)
    }
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET, STAMP_GATE)).toBe(1)
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET_CORNER, STAMP_GATE)).toBe(1)
  })

  it('every shipped surface consumer program stays free of the offset text', () => {
    expect(bristleDepositSurfaceFS.includes('uTipOffset')).toBe(false)
    expect(bristleMarkerSurfaceFS.includes('uTipOffset')).toBe(false)
    // …while the offset consumers carry it (derived from the same program
    // strings — one replace, so the surrounding text cannot drift).
    expect(bristleDepositSurfaceOffsetFS.includes(OFFSET_UNIFORM)).toBe(true)
    expect(bristleMarkerSurfaceOffsetFS.includes(OFFSET_UNIFORM)).toBe(true)
    expect(bristleMarkerSurfaceOffsetCornerFS.includes(STAMP_GATE)).toBe(true)
  })

  it('keeps the shipped non-study arc mapping verbatim', () => {
    expect(BRISTLE_GATHER_SURFACE.includes(SHIPPED_MAPPING)).toBe(true)
    expect(BRISTLE_GATHER_SURFACE.includes(CYCLE_LINE)).toBe(false)
    expect(BRISTLE_GATHER_SURFACE.includes(OFFSET_MAPPING)).toBe(false)
  })

  it('composes the corner fade exactly once on the offset corner variant', () => {
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET, 'uTipCornerFade')).toBe(0)
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET_CORNER, 'uTipCornerFade')).toBeGreaterThan(0)
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET_CORNER, 'cloudMix(')).toBeGreaterThan(0)
    // The stamp branch keeps a DIFFERENT threshold literal so the corner
    // patch's `float th = uRough * 0.45;` anchor fires exactly once per arm.
    expect(BRISTLE_GATHER_SURFACE_OFFSET.includes('float thStamp = uRough * 0.45;')).toBe(true)
  })
})

// --- 3. THE LAW TEXT: period mapping + stamp branch ------------------------

describe('the offset sampler law text (261213-tpo)', () => {
  it('tiles one chip cycle per uTipOffset x 2 x hw over a dry remainder', () => {
    for (const offset of [BRISTLE_GATHER_SURFACE_OFFSET, BRISTLE_GATHER_SURFACE_OFFSET_CORNER]) {
      expect(offset.includes(CYCLE_LINE)).toBe(true)
      expect(offset.includes(DRY_GATE)).toBe(true)
      expect(offset.includes(OFFSET_MAPPING)).toBe(true)
      // The chip is never stretched: u walks one full mask traversal inside
      // the painted share of the period (`uCycle * N` ∈ [0, 1)), over the
      // shipped 2 × hw along span.
      expect(offset.includes('(alongPx / hw) * 0.5 / uTipOffset')).toBe(true)
    }
  })

  it('stamp mode samples the whole tip in the DAB frame through tipTap', () => {
    const offset = BRISTLE_GATHER_SURFACE_OFFSET
    // The dab frame (uAxis, aspect-squashed), never the stroke-anchored arc
    // frame — the reference dab-space law.
    expect(offset.includes('vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;')).toBe(true)
    expect(offset.includes('q.y /= max(uTipAspect, 1e-3);')).toBe(true)
    // Through tipTap so the uTipBlur mip bias still pre-filters; no jitter,
    // no Sampling/Motion taps, no arc union.
    expect(offset.includes('float ts = tipTap(0.5 + q.x * 0.5, 0.5 - q.y * 0.5, vec2(0.0));')).toBe(true)
    expect(offset.includes('float thStamp = uRough * 0.45;')).toBe(true)
    expect(offset.includes('return smoothstep(thStamp, thStamp + 0.5, ts);')).toBe(true)
    // The branch returns BEFORE the study gate: one impression, one mask
    // traversal, no per-dab arc sampling (the stamp gate's closing brace and
    // the study gate follow it in that order).
    expect(offset.indexOf(STAMP_GATE)).toBeLessThan(offset.indexOf(STUDY_GATE))
    expect(offset.indexOf('return smoothstep(thStamp, thStamp + 0.5, ts);')).toBeLessThan(
      offset.indexOf('float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius);'),
    )
  })
})

// --- 4. THE STUDY ARM IS UNTOUCHED -----------------------------------------

describe('the offset permutations never touch the study arm (261213-tpo)', () => {
  /** The uTipStudyRibbon body, from its gate to the non-study comment. */
  function studyArm(gather: string): string {
    const start = gather.indexOf(STUDY_GATE)
    expect(start, 'study gate anchor').toBeGreaterThanOrEqual(0)
    const end = gather.indexOf('// Every other tip samples', start)
    expect(end, 'study arm end anchor').toBeGreaterThan(start)
    return gather.slice(start, end)
  }

  it('keeps the study body byte-identical to the shipped surface gather', () => {
    const shipped = studyArm(BRISTLE_GATHER_SURFACE)
    expect(studyArm(BRISTLE_GATHER_SURFACE_OFFSET)).toBe(shipped)
    expect(studyArm(BRISTLE_GATHER_SURFACE_OFFSET_CORNER)).toBe(shipped)
    // The alongStretch mapping (the 261203 thread regime) is in that body.
    expect(shipped.includes('max(uTipAlongStretch, 1e-3)')).toBe(true)
  })
})
