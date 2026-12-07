// ============================================================
//  solidMotif.test.ts — quick 261206-q3u: ONE stable Solid Bristle motif.
//
//  The artist's defect report (approved 261206-gjh, carried OPEN): the same
//  vertical strokes painted faster/slower or lighter/harder produced two
//  hairs, dense bands or wide stripes, while the spike-012 study paints one
//  consistent motif. Two pressure/seed paths caused it:
//
//   1. The study sampler drew a per-stroke U/V phase from uDisplaceSeed in
//      STUDY_TIP_MASK (the surface gather only), so the same path / size /
//      direction sampled a different part of the mask on every stroke.
//      Task 1 froze it (pin 4 below).
//   2. The dab concentration's `(0.4 + 0.6 * pr)` pressure factor still
//      fed the gathered ink; only the display relief divided it back out,
//      so the ink density varied with pressure. Pinned here (pin 1).
//
//  The laws pinned here:
//   1. The 'brush' case's conc carries `(solidFilm ? 1 : 0.4 + 0.6 * pr)` —
//      pressure-invariant for Solid Bristle, the shipped expression for
//      every other brush.
//   2. The solid relief arm maps SOLID_EMBOSS_REFERENCE directly
//      (`SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN`, no division — the
//      removed factor is exactly the one conc no longer applies, so the
//      film value stays algebraically identical); the generic arm keeps
//      `P.emboss * amount * RELIEF_GAIN * embossPress` verbatim.
//   3. The dab line is untouched — the pressure-free law lives at conc, so
//      the spacing / one-device-pixel compensation stays bit-identical.
//   4. The surface sampler stamps the WHOLE tip per dab, resampled to the
//      brush size and oriented in the brush-direction frame (uAxis; 2026-12-07):
//      the tipMask body reads no stroke-anchored ribbon, no curvature, no
//      along-stretch and no seed; the non-surface samplers keep their seeded
//      phase and the Fibers displacement keeps uDisplaceSeed.
//   5. BRUSH_PRESETS' bristle-solid pins pressureSize 0, speedThin 0,
//      pressureLink 0 and speedLink 0 — the footprint and contact gate
//      already ignore pressure/speed; the conc gate completes the
//      invariance.
//
//  Same source-pin style as relief.test.ts / solidMarker.test.ts: vitest
//  has no WebGL2, so the law is pinned at the source. What the paint LOOKS
//  like at different speeds/pressures is the artist's Studio UAT row,
//  recorded as pending in the SUMMARY — never marked done here.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { BRUSH_PRESETS } from './brushes'
import { BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL, BRISTLE_GATHER_SURFACE } from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const RAW_ENGINE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')

/** Remove block and line comments so prose can neither satisfy nor trip a pin. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')
}

const ENGINE = stripComments(RAW_ENGINE)

/** Slice the source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

function expectContains(source: string, needle: string): void {
  expect(source.includes(needle), `missing source text: ${needle}`).toBe(true)
}

function expectNotContains(source: string, needle: string): void {
  expect(source.includes(needle), `unexpected source text: ${needle}`).toBe(false)
}

/** The tipMask body of one gather permutation, end anchor inclusive. */
function tipMaskBody(gather: string, endAnchor: string): string {
  const start = gather.indexOf('float tipMask(vec2 uv){')
  expect(start, 'the tipMask body slice must exist').toBeGreaterThanOrEqual(0)
  const end = gather.indexOf(endAnchor, start)
  expect(end, `anchor not found in the tipMask body: ${endAnchor}`).toBeGreaterThan(start)
  return gather.slice(start, end + endAnchor.length)
}

// ---------------------------------------------------------------------------
// 1-3. Engine.ts: the pressure-free ink and the preserved dab math
// ---------------------------------------------------------------------------

describe('solid ink concentration is pressure-invariant (261206-q3u)', () => {
  const brushCase = () => sliceBetween(ENGINE, "case 'brush': {", "case 'water': {")

  it('gates the conc pressure factor on the solid response', () => {
    const brush = brushCase()
    // The one dispatch that separates Solid Bristle from every other brush.
    expectContains(brush, "const solidFilm = b.id === 'bristle-solid';")
    // The solid branch is the constant 1 — no pressure dynamics (the study
    // paints one motif). The else branch keeps the shipped expression.
    expectContains(
      brush,
      'const conc = 0.15 * Math.exp(P.load * 2.8) * reservoir * (solidFilm ? 1 : 0.4 + 0.6 * pr) * b.load;',
    )
    // The unconditional pressure factor may not return on the conc line.
    expectNotContains(brush, 'reservoir * (0.4 + 0.6 * pr) * b.load;')
  })

  it('maps SOLID_EMBOSS_REFERENCE directly — no pressure division remains', () => {
    const brush = brushCase()
    expectContains(brush, 'const reliefAmount = solidFilm')
    expectContains(brush, '? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN')
    // amount is pressure-free for solid now, so the old division would
    // double-divide; the film value is preserved algebraically.
    expectNotContains(brush, '(amount / (0.4 + 0.6 * pr))')
    // Every other brush keeps the generic arm verbatim.
    expectContains(brush, ': P.emboss * amount * RELIEF_GAIN * embossPress;')
  })

  it('leaves the dab amount untouched — the pressure-free law lives at conc', () => {
    // The spacing / supersampling compensation (261121-w5n) stays
    // bit-identical: the fix is the concentration gate, not the dab math.
    expectContains(
      ENGINE,
      'let amount = conc * Math.min(b.spacing, 1) / 1.8 * norm * dwell / this.samplingScale();',
    )
  })
})

// ---------------------------------------------------------------------------
// 4. shaders.ts: the deterministic surface phase, seeded non-surface arms
// ---------------------------------------------------------------------------

describe('the surface sampler stamps the whole chip in the brush-direction frame (2026-12-07)', () => {
  const SURFACE_END = 'return smoothstep(uTipAlphaLo, uTipAlphaHi, t);'
  const SEEDED_END = 'float wetAt(vec2 uv){'

  it('stamps the whole chip at the dab — brush frame, no stroke-anchored ribbon, no seed', () => {
    const surface = tipMaskBody(BRISTLE_GATHER_SURFACE, SURFACE_END)
    // The dab's own uAxis frame: in the 'follow' rotation mode the chip turns
    // with the stroke direction (the artist's ruling); the chip is resampled
    // to the brush size.
    expectContains(
      surface,
      'vec2 q = vec2(dot(p, uAxis), dot(p, vec2(-uAxis.y, uAxis.x))) / uRadius;',
    )
    expectContains(
      surface,
      'vec2 suv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);',
    )
    expectContains(surface, 'float t = texture(uTip, suv).r;')
    // The removed ribbon's stroke-anchored sampling stays gone.
    expectNotContains(surface, 'uTipStrokeAxis')
    expectNotContains(surface, 'uTipCurvature')
    expectNotContains(surface, 'uTipAlongStretch')
    expectNotContains(surface, 'uDisplaceSeed')
  })

  it('keeps the recorded rotation law and the one contact threshold', () => {
    const surface = tipMaskBody(BRISTLE_GATHER_SURFACE, SURFACE_END)
    // Only the recorded integer rotation turns the chip, around the dab centre.
    expectContains(surface, 'vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));')
    expectContains(surface, 'return smoothstep(uTipAlphaLo, uTipAlphaHi, t);')
  })

  it('keeps the seeded phase byte-for-byte in every non-surface sampler', () => {
    for (const gather of [BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL]) {
      const body = tipMaskBody(gather, SEEDED_END)
      expectContains(body, 'along * 0.5 + 0.5 + fract(uDisplaceSeed.y * 0.0773)')
      expectContains(body, 'acrossX * 0.5 + 0.5 + (fract(uDisplaceSeed.x * 0.1131) - 0.5) * 0.10')
      // The surface contact law never leaks into the other arms (the dab
      // FRAME is deliberately the same shipped uAxis mapping).
      expectNotContains(body, 'smoothstep(uTipAlphaLo, uTipAlphaHi, t)')
    }
  })

  it('keeps the Fibers displacement and its seed binding live', () => {
    const surface = BRISTLE_GATHER_SURFACE
    expectContains(
      surface,
      'perlinFbm(vec2(across * uDisplaceCells.x, alongWarp * uDisplaceCells.y) + uDisplaceSeed)',
    )
    expectContains(surface, 'uniform vec2 uDisplaceSeed;')
  })
})

// ---------------------------------------------------------------------------
// 5. The response context the conc gate completes
// ---------------------------------------------------------------------------

describe('bristle-solid already ignores pressure and speed elsewhere (261206-q3u)', () => {
  it('pins the pressure/speed-invariant footprint and contact gate', () => {
    const preset = BRUSH_PRESETS.find(p => p.id === 'bristle-solid')
    expect(preset, 'bristle-solid preset exists').toBeDefined()
    // Fixed size and constant contact; the conc gate is the last pressure
    // path, so one stroke at any recorded pressure deposits the same ink.
    expect(preset?.pressureSize, 'pressureSize').toBe(0)
    expect(preset?.speedThin, 'speedThin').toBe(0)
    expect(preset?.pressureLink, 'pressureLink').toBe(0)
    expect(preset?.speedLink, 'speedLink').toBe(0)
  })
})
