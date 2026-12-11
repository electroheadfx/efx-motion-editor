// ============================================================
//  studyTipForeshorten.test.ts — debug 2026-12-11 (studio-tip-fan-at-apex).
//
//  The artist's defect report: Studio brushes bound to the Medium's study
//  tips (bristle-solid / bristle-round + wc/default-bristle-solid*) paint a
//  FAN of bristle hairs at high-rotation apexes; the tip reads as rotated
//  against the path and enlarged instead of narrowing toward the extreme
//  angle.
//
//  Diagnosed mechanism (probe evidence in the debug session file): the
//  study sampler paints its comb at FULL width on every dab, each dab in
//  its own per-stamp stroke frame. Through an apex the per-dab combs
//  rotate; their outer lanes are never overwritten by a following dab and
//  read as a radial fan outside the stroke band. The existing curvature
//  correction bends the lanes WITHIN one footprint but no law narrows the
//  across extent as the turn steepens — every gentle curve already carries
//  the full comb, and the clamped turn rate |uTipCurvature| * uRadius IS
//  the turn angle over one brush radius, the artist's "extreme angle".
//
//  The law pinned here (the fix this test gates):
//  the STUDY arm narrows the across span toward the stroke centerline,
//  span = 0.5 / (1 + |uTipCurvature| * uRadius), and culls |v - 0.5| > span
//  before the mask read. Identity at zero curvature (span = 0.5 is the
//  shipped v ∈ [0, 1] domain); no new uniform, no tunable constant; the
//  non-study gather arms stay byte-identical; the pinned tipHeading
//  constants are NOT retuned.
//
//  Source-pin style (vitest has no WebGL2): the look is the artist's Studio
//  UAT row, the headless-Chrome probes carry the before/after crops.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { BRISTLE_GATHER_NEUTRAL, BRISTLE_GATHER_SURFACE } from './shaders'
import { TIP_CURVATURE_MAX_RADII } from './tipHeading'

const HERE = dirname(fileURLToPath(import.meta.url))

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

const SURFACE_END = 'return smoothstep(uTipAlphaLo, uTipAlphaHi, t);'
const SPAN_LINE = 'float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius);'
const SPAN_CULL = 'if (abs(v - 0.5) > span) return 0.0;'

describe('the study tip foreshortens toward the extreme angle (2026-12-11)', () => {
  const surface = () => tipMaskBody(BRISTLE_GATHER_SURFACE, SURFACE_END)

  it('bounds the across span by the turn angle over one radius', () => {
    expectContains(surface(), SPAN_LINE)
    expectContains(surface(), SPAN_CULL)
  })

  it('applies the bound after the v mapping and before the mask read', () => {
    const body = surface()
    const vIndex = body.indexOf('float v = acrossX * 0.5 + 0.5;')
    const spanIndex = body.indexOf(SPAN_LINE)
    const cullIndex = body.indexOf(SPAN_CULL)
    const readIndex = body.indexOf('float t = textureLod(uTip, vec2(v, 1.0 - fract(u)), 0.0).r;')
    expect(vIndex, 'the v mapping must precede the span bound').toBeGreaterThanOrEqual(0)
    expect(spanIndex, 'the span line must precede its cull').toBeGreaterThan(vIndex)
    expect(cullIndex, 'the cull must precede the mask read').toBeGreaterThan(spanIndex)
    expect(readIndex, 'the mask read must follow the cull').toBeGreaterThan(cullIndex)
  })

  it('derives the span from the already-bound turn rate only — no new uniform', () => {
    const body = surface()
    expectNotContains(body, 'uTipForeshorten')
    const spanIndex = body.indexOf(SPAN_LINE)
    expect(spanIndex).toBeGreaterThanOrEqual(0)
    const spanLine = body.slice(spanIndex, spanIndex + SPAN_LINE.length)
    // The only inputs are the two uniforms the stroke frame already carries.
    expect(spanLine.includes('uTipCurvature')).toBe(true)
    expect(spanLine.includes('uRadius')).toBe(true)
  })

  it('keeps the shipped identity at zero turn and widens never', () => {
    // span(0) = 0.5 is the shipped v ∈ [0, 1] domain; span only shrinks.
    const span = (turnOverRadius: number) => 0.5 / (1 + Math.abs(turnOverRadius))
    expect(span(0)).toBe(0.5)
    expect(span(-0.5)).toBe(span(0.5))
    for (const x of [0, 0.1, 0.5, 1]) expect(span(x)).toBeLessThanOrEqual(0.5)
    // At the pinned clamp the tip keeps its central third at most.
    expect(span(TIP_CURVATURE_MAX_RADII)).toBeCloseTo(1 / 6, 12)
  })

  it('leaves the non-study gather arm byte-identical', () => {
    // The neutral permutation keeps the shipped tipMask (anchored + dab
    // space): no study arm, no span bound.
    const neutral = tipMaskBody(BRISTLE_GATHER_NEUTRAL, 'return smoothstep(th, th + 0.5, t);')
    expectContains(neutral, 'if (uTipStrokeAnchored < 0.5)')
    expectNotContains(neutral, 'span = 0.5')
    expectNotContains(neutral, 'uTipStudyRibbon')
  })

  it('pins the heading constants unchanged (no blind retune)', () => {
    expect(TIP_CURVATURE_MAX_RADII).toBe(2)
    const raw = readFileSync(resolve(HERE, 'tipHeading.ts'), 'utf8')
    expectContains(raw, 'export const TIP_CURVATURE_MAX_RADII = 2')
    // The shader consumes the clamped turn rate; the clamp itself lives in
    // the one heading law, never in the sampler.
    expectNotContains(surface(), 'TIP_CURVATURE_MAX_RADII')
  })
})
