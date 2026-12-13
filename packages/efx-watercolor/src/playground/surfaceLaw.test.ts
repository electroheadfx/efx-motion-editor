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
//   2. BYTE ISOLATION. The offset permutations swap the surface tipMask
//      for ONE whole-tip dab-frame read and carry no uTipOffset, arc or
//      study text, so every shipped gather (BRISTLE_GATHER, _NEUTRAL,
//      _SURFACE and _SURFACE_CORNER) keeps its exact pre-change bytes —
//      inert text shifts the driver's codegen by ~1 LSB.
//   3. THE LAW. The shader's only job is the IMPRESSION: every surviving
//      offset dab stamps the WHOLE tip in the DAB frame (aspect squash,
//      uAxis frame, roughness re-threshold) through tipTap (Tip blur mip
//      pre-filter). The SPACING is the engine's dab schedule
//      (engineTipOffset.test.ts): the first-contact dab always stamps
//      and each later dab stamps only after `tipOffset` DOCUMENT PIXELS of
//      travel (rev 3 — the Studio slider's own unit, ceiling = the working
//      canvas extent), so the impressions keep their footprint size with
//      paper between.
//   4. THE STUDY ARM STAYS SHIPPED-ONLY. The offset permutation drops
//      the study gate entirely (offset impressions are tip-uniform); the
//      shipped _SURFACE gather keeps its alongStretch study arm and its
//      non-study arc arm verbatim.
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
const WHOLE_TIP = 'float t = tipTap(0.5 + q.x * 0.5, u, vec2(0.0));'
const DAB_FRAME = 'vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;'
const SHIPPED_MAPPING = 'float u = (alongPx / hw) * 0.5 + 0.5;'
const STUDY_MAPPING = 'float u = along * 0.5 + 0.5;'

function countOf(source: string, needle: string): number {
  let count = 0
  let index = source.indexOf(needle)
  while (index !== -1) {
    count += 1
    index = source.indexOf(needle, index + needle.length)
  }
  return count
}

/** The tipMask function body alone — the shared uniform block stays out of
 *  the sampler-law pins (it declares uTipStudyRibbon / uTipAlongStretch). */
function tipMaskBody(source: string): string {
  const start = source.indexOf('float tipMask(vec2 uv){')
  expect(start, 'tipMask anchor').toBeGreaterThanOrEqual(0)
  const end = source.indexOf('\n}', start)
  expect(end, 'tipMask end anchor').toBeGreaterThan(start)
  return source.slice(start, end)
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
    // The period is the ENGINE's dab schedule — no shader uniform binds it.
    expect(ENGINE_SOURCE.includes('uTipOffset')).toBe(false)
    expect(
      ENGINE_SOURCE.includes('if (!this.tipOffsetDabAllowed(s, t.travelPx)) return;'),
    ).toBe(true)
  })
})

// --- 2. BYTE ISOLATION: shipped gathers never see the offset text ----------

describe('the offset text lives only in the offset permutations (261213-tpo)', () => {
  const SHIPPED = [
    BRISTLE_GATHER,
    BRISTLE_GATHER_NEUTRAL,
    BRISTLE_GATHER_SURFACE,
    BRISTLE_GATHER_SURFACE_CORNER,
  ]

  it('carries no uTipOffset uniform anywhere — the period is engine-side', () => {
    for (const shipped of SHIPPED) {
      expect(shipped.includes('uTipOffset')).toBe(false)
    }
    expect(BRISTLE_GATHER_SURFACE_OFFSET.includes('uTipOffset')).toBe(false)
    expect(BRISTLE_GATHER_SURFACE_OFFSET_CORNER.includes('uTipOffset')).toBe(false)
  })

  it('stamps the whole tip only in the offset variants, once each', () => {
    for (const shipped of SHIPPED) {
      expect(shipped.includes(WHOLE_TIP)).toBe(false)
    }
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET, WHOLE_TIP)).toBe(1)
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET_CORNER, WHOLE_TIP)).toBe(1)
  })

  it('drops the study gate and the arc mappings from the offset variants', () => {
    for (const offset of [BRISTLE_GATHER_SURFACE_OFFSET, BRISTLE_GATHER_SURFACE_OFFSET_CORNER]) {
      const mask = tipMaskBody(offset)
      expect(mask.includes('uTipStudyRibbon')).toBe(false)
      expect(mask.includes('uTipAlongStretch')).toBe(false)
      expect(mask.includes('uAlongPx')).toBe(false)
      expect(mask.includes(SHIPPED_MAPPING)).toBe(false)
      expect(mask.includes(STUDY_MAPPING)).toBe(false)
    }
  })

  it('every shipped surface consumer program stays free of the offset text', () => {
    expect(bristleDepositSurfaceFS.includes(WHOLE_TIP)).toBe(false)
    expect(bristleMarkerSurfaceFS.includes(WHOLE_TIP)).toBe(false)
    // …while the offset consumers carry it (derived from the same program
    // strings — one replace, so the surrounding text cannot drift).
    expect(bristleDepositSurfaceOffsetFS.includes(WHOLE_TIP)).toBe(true)
    expect(bristleMarkerSurfaceOffsetFS.includes(WHOLE_TIP)).toBe(true)
    expect(bristleMarkerSurfaceOffsetCornerFS.includes('uTipCornerFade')).toBe(true)
  })

  it('keeps the shipped study and non-study mappings verbatim', () => {
    expect(BRISTLE_GATHER_SURFACE.includes(SHIPPED_MAPPING)).toBe(true)
    expect(BRISTLE_GATHER_SURFACE.includes(STUDY_MAPPING)).toBe(true)
    expect(BRISTLE_GATHER_SURFACE.includes(WHOLE_TIP)).toBe(false)
  })

  it('composes the corner fade exactly once on the offset corner variant', () => {
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET, 'uTipCornerFade')).toBe(0)
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET_CORNER, 'uTipCornerFade')).toBeGreaterThan(0)
    // Both variants keep the mask's single roughness anchor (the corner
    // patch's insertion point) exactly once.
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET, 'float th = uRough * 0.45;')).toBe(1)
    expect(countOf(BRISTLE_GATHER_SURFACE_OFFSET_CORNER, 'float th = uRough * 0.45;')).toBe(1)
  })
})

// --- 3. THE LAW: the whole-tip impression + the engine dab schedule --------

describe('the offset sampler law (261213-tpo rev 2)', () => {
  it('stamps the whole tip in the dab frame through tipTap', () => {
    for (const offset of [BRISTLE_GATHER_SURFACE_OFFSET, BRISTLE_GATHER_SURFACE_OFFSET_CORNER]) {
      expect(offset.includes(DAB_FRAME)).toBe(true)
      expect(offset.includes('q.y /= max(uTipAspect, 1e-3);')).toBe(true)
      expect(offset.includes(WHOLE_TIP)).toBe(true)
      // The footprint's own along coordinate feeds the corner fade.
      expect(offset.includes('float u = 0.5 - q.y * 0.5;')).toBe(true)
      expect(offset.includes('float th = uRough * 0.45;')).toBe(true)
      expect(offset.includes('return smoothstep(th, th + 0.5, t2);')).toBe(true)
    }
  })

  it('the ENGINE schedules the dabs — first contact, then one per offset px', () => {
    // One call site: the bristle dab loop banks every emitted dab's travel.
    expect(ENGINE_SOURCE.includes('if (!this.tipOffsetDabAllowed(s, t.travelPx)) return;')).toBe(true)
    expect(
      ENGINE_SOURCE.includes('private tipOffsetDabAllowed(s: Stroke, travelPx: number): boolean {'),
    ).toBe(true)
    // Shipped paths never gate; the pitch is the offset in DOCUMENT PIXELS.
    expect(
      ENGINE_SOURCE.includes('if (offset <= 1 || !isSurfaceBristleResponse(this.brush)) return true;'),
    ).toBe(true)
    expect(ENGINE_SOURCE.includes('if (this.tipOffsetAccumPx < offset) return false;')).toBe(true)
    // The stroke's first dab always stamps (Infinity banks through).
    expect(ENGINE_SOURCE.includes('this.tipOffsetAccumPx = Number.POSITIVE_INFINITY;')).toBe(true)
    // Stamp mode keeps its trace suppression — one first-contact dab.
    expect(
      ENGINE_SOURCE.includes('const stampMode = surfaceStroke && (this.brush.tipOffset ?? 1) === 0;'),
    ).toBe(true)
  })
})

// --- 4. THE STUDY ARM STAYS SHIPPED-ONLY (rev 2) ---------------------------

describe('the study arm stays shipped-only (261213-tpo rev 2)', () => {
  it('keeps the alongStretch study frame verbatim in the shipped gather', () => {
    expect(
      BRISTLE_GATHER_SURFACE.includes(
        'float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);',
      ),
    ).toBe(true)
    expect(BRISTLE_GATHER_SURFACE.includes(STUDY_MAPPING)).toBe(true)
    expect(BRISTLE_GATHER_SURFACE.includes('uTipStudyRibbon')).toBe(true)
  })

  it('the offset permutation is tip-uniform — no study gate at all', () => {
    for (const offset of [BRISTLE_GATHER_SURFACE_OFFSET, BRISTLE_GATHER_SURFACE_OFFSET_CORNER]) {
      expect(tipMaskBody(offset).includes('uTipStudyRibbon')).toBe(false)
    }
  })
})
