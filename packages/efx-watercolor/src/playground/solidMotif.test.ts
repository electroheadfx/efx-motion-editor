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
//   4. The surface study sampler is deterministic (no seed term) and gated to
//      the Solid Bristle crops (uTipStudyRibbon; 2026-12-07); every other
//      tip samples in the same local stroke frame on the cumulative arc
//      (2026-12-08, the curve fix) with the two LIVE sampler rows
//      (uTipSample = along-repeat multiplier, default 0 — the artist's
//      definition: Sampling multiplies the chip's repetition, never a
//      stretch; uTipMotionBlur = arc smear, default 0; the normal Blur row
//      is retired) and the UPRIGHT mapping (chip X across, Y along the arc,
//      the recorded uTipRotation applied through tipTap). The non-surface
//      samplers keep their seeded phase and the Fibers displacement keeps
//      uDisplaceSeed.
//   5. BRUSH_PRESETS' bristle-solid pins pressureSize 0, speedThin 0,
//      pressureLink 0 and speedLink 0 — the preset footprint and contact gate
//      stay pressure/speed-free and the conc gate completes the invariance.
//      The 261209-ndg Pressure size row is a separate Solid-Bristle-only
//      footprint factor on the tuning bag (default 0 keeps this preset's
//      paint byte-identical) — never a preset exponent.
//   6. quick 261213-tpo: the offset sampler permutations change ONLY the
//      projection — one chip cycle per uTipOffset diameters over a dry
//      remainder, or ONE dab-frame impression at offset 0 — and the non-study
//      arm still draws no per-stroke phase from any seed, so the same path /
//      size / direction still paints one motif at any offset.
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
import {
  BRISTLE_GATHER,
  BRISTLE_GATHER_NEUTRAL,
  BRISTLE_GATHER_SURFACE,
  BRISTLE_GATHER_SURFACE_OFFSET,
} from './shaders'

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

describe('the surface sampler phase is a pure function of the stroke frame (261206-q3u)', () => {
  const SURFACE_END = 'return smoothstep(uTipAlphaLo, uTipAlphaHi, t);'
  const SEEDED_END = 'float wetAt(vec2 uv){'

  it('drops the seeded phase from the surface tipMask body only', () => {
    const surface = tipMaskBody(BRISTLE_GATHER_SURFACE, SURFACE_END)
    expectContains(surface, 'float u = along * 0.5 + 0.5;')
    expectContains(surface, 'float v = acrossX * 0.5 + 0.5;')
    // Same path / size / direction ⇒ same mask on every stroke, replay and
    // hand speed / pressure. Slice before the negative: the gather body
    // legitimately keeps uDisplaceSeed for the Fibers displacement.
    expectNotContains(surface, 'uDisplaceSeed')
  })

  it('keeps the stroke frame, the LOD-0 read and the study threshold verbatim', () => {
    const surface = tipMaskBody(BRISTLE_GATHER_SURFACE, SURFACE_END)
    // 2026-12-07: the study sampler is gated to the Solid Bristle crops.
    expectContains(surface, 'if (uTipStudyRibbon > 0.5) {')
    expectContains(
      surface,
      'vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;',
    )
    expectContains(surface, 'float acrossX = qs.x - 0.5 * uTipCurvature * qs.y * qs.y * uRadius;')
    expectContains(surface, 'float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);')
    // The texel mapping is UPRIGHT — V drives the mask's X, the along arc
    // drives its Y — so the chip keeps the orientation it shows in the strip.
    expectContains(surface, 'float t = textureLod(uTip, vec2(v, 1.0 - fract(u)), 0.0).r;')
    expectContains(surface, 'return smoothstep(uTipAlphaLo, uTipAlphaHi, t);')
  })

  it('gives every other tip the ARC-anchored stroke-frame law with the two live sampler rows', () => {
    const surface = BRISTLE_GATHER_SURFACE
    // 2026-12-08 (the curve fix): past the gated study return every non-study
    // tip samples in the SAME local stroke frame on the cumulative arc — the
    // dab-frame sampler juts across the width on curves. Sampling multiplies
    // the chip's along-stroke repetition (the artist's definition; 0 = the
    // one-diameter cadence, 5000 internal = continuous paint); Motion blur
    // is a real directional blur of the stroke layer's film in the engine
    // (STROKE_LAYER_MOTION); the mask carries no motion arm. The recorded
    // uTipRotation applies inside tipTap (a constant per stroke never fans
    // the lanes).
    expectContains(surface, 'vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;')
    expectContains(surface, 'float acrossX = qs.x - 0.5 * uTipCurvature * qs.y * qs.y * uRadius;')
    expectContains(surface, 'float alongPx = uAlongPx - qs.y * hw;')
    // Sampling unions shifted FULL-SIZE reads along the arc (2026-12-08, the
    // artist's S1 pick): the motion row's MAX mechanism at a phase dose, so
    // high Sampling densifies into continuous paint while the stamp size
    // stays constant — the texture-Y frequency is never multiplied. 0 = the
    // shipped one-chip-per-diameter cadence.
    expectContains(surface, 'float u = (alongPx / hw) * 0.5 + 0.5;')
    // The motion blur left the mask entirely (2026-12-08, round 3): the
    // engine's stroke layer carries the real directional blur.
    expectContains(surface, 'float t2 = t;')
    // S1 (union-7): six shifted MAX taps + the base over up to one chip
    // cycle at the 5000 internal ceiling, mix-gated to the shipped bytes at 0.
    expectContains(surface, 'float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;')
    expectContains(surface, 'tipTap(v, fract(u + sDose * 0.1667), sj)')
    expectContains(surface, 't2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));')
    // The retired frequency scaling may never return to the surface gather.
    expectNotContains(surface, 'repeatGain')
    // Orientation (UAT 2026-12-08, the artist's text tip): the chip keeps its
    // strip orientation — X maps ACROSS the stroke, Y along the arc — through
    // the one upright tipTap read; the pre-UAT along-X mapping is gone.
    expectContains(surface, 'float tipTap(float across01, float along01, vec2 jitter){')
    expectContains(surface, 'vec2 tq = vec2(across01 - 0.5, 0.5 - along01);')
    // The recorded uTipRotation still applies, in that same tip space; a
    // constant per stroke never fans the lanes.
    expectContains(surface, 'tq = vec2(tq.x * cos(a) - tq.y * sin(a), tq.x * sin(a) + tq.y * cos(a));')
    expectContains(surface, 'float t = tipTap(v, fract(u), sj);')
    expectNotContains(surface, 'vec2(fract(u), v)')
    // The retired seven-tap MAX chain may never return [HEAD=1 EXPECT==0].
    expectNotContains(surface, 'max(max(\n      tipTap')
    // Blur (2026-12-08, re-added): a PRE-FILTER of the mask — one mip-LOD
    // bias inside tipTap, so the chip stamps softer before any sampling; 0
    // keeps the raw LOD-0 read.
    expectContains(surface, 'uniform float uTipBlur;')
    expectContains(surface, 'float lod = clamp(uTipBlur, 0.0, 1000.0) * 0.0072;')
    expectContains(surface, 'return textureLod(uTip, clamp(tq + 0.5 + jitter, 0.0, 1.0), lod).r;')
    expectContains(surface, 'float th = uRough * 0.45;')
    expectContains(surface, 'return smoothstep(th, th + 0.5, t2);')
  })

  it('keeps the seeded phase byte-for-byte in every non-surface sampler', () => {
    for (const gather of [BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL]) {
      const body = tipMaskBody(gather, SEEDED_END)
      expectContains(body, 'along * 0.5 + 0.5 + fract(uDisplaceSeed.y * 0.0773)')
      expectContains(body, 'acrossX * 0.5 + 0.5 + (fract(uDisplaceSeed.x * 0.1131) - 0.5) * 0.10')
      // The frozen surface lines never leak into the other arms.
      expectNotContains(body, 'float u = along * 0.5 + 0.5;')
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

describe('the bristle-solid preset keeps its pressure-free footprint (261206-q3u)', () => {
  it('pins the pressure/speed-invariant footprint and contact gate', () => {
    const preset = BRUSH_PRESETS.find(p => p.id === 'bristle-solid')
    expect(preset, 'bristle-solid preset exists').toBeDefined()
    // Fixed size and constant contact; the conc gate completes the invariance.
    // The 261209-ndg taper is the Render tab's SEPARATE footprint factor on
    // the tuning bag — the preset exponent stays 0, so this preset alone
    // paints one footprint at every recorded pressure.
    expect(preset?.pressureSize, 'pressureSize').toBe(0)
    expect(preset?.speedThin, 'speedThin').toBe(0)
    expect(preset?.pressureLink, 'pressureLink').toBe(0)
    expect(preset?.speedLink, 'speedLink').toBe(0)
  })
})

// ---------------------------------------------------------------------------
// 6. quick 261213-tpo: the offset sampler keeps the one-motif law
// ---------------------------------------------------------------------------

describe('the offset sampler keeps the one-motif law (261213-tpo)', () => {
  // The offset lines live in the NON-study arm, so the body slice must run to
  // its final return — the study arm's `return smoothstep(uTipAlphaLo, …)`
  // comes FIRST in the text and would end the slice before the period law.
  const NON_STUDY_END = 'return smoothstep(th, th + 0.5, t2);'

  it('draws the non-study tip phase-free — the period law only', () => {
    const surface = tipMaskBody(BRISTLE_GATHER_SURFACE_OFFSET, NON_STUDY_END)
    // Same path / size / direction ⇒ same motif at any offset: no seeded
    // phase, no per-dab hash — the offset sampler is a function of the
    // cumulative arc alone.
    expectNotContains(surface, 'uDisplaceSeed')
    expectNotContains(surface, 'hash21(')
    expectNotContains(surface, 'Math.random')
    expectContains(surface, 'float uCycle = fract((alongPx / hw) * 0.5 / uTipOffset);')
  })

  it('maps the whole chip ONCE per period — the motif is never stretched', () => {
    const surface = tipMaskBody(BRISTLE_GATHER_SURFACE_OFFSET, NON_STUDY_END)
    // Inside a cycle only uCycle ∈ [0, 1/N) paints; the rest returns zero
    // coverage (the dry remainder between impressions). u walks the mask
    // once over the painted share, so one impression = one full motif.
    expectContains(surface, 'if (uTipOffset > 1.5 && uCycle > 1.0 / uTipOffset) return 0.0;')
    expectContains(surface, 'float u = uCycle * uTipOffset + 0.5;')
    // Stamp mode is the same whole-chip map in the dab frame — one
    // impression per stroke, one motif.
    expectContains(surface, 'float ts = tipTap(0.5 + q.x * 0.5, 0.5 - q.y * 0.5, vec2(0.0));')
    expectContains(surface, 'return smoothstep(thStamp, thStamp + 0.5, ts);')
  })

  it('keeps the study crops on the shipped sampler at any offset', () => {
    // The alongStretch study mapping is shared with the shipped surface
    // gather byte-for-byte (pinned in surfaceLaw.test.ts); here the LOD-0
    // porous read itself must survive in the offset variant.
    const surface = tipMaskBody(BRISTLE_GATHER_SURFACE_OFFSET, NON_STUDY_END)
    expectContains(surface, 'float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);')
    expectContains(surface, 'float t = textureLod(uTip, vec2(v, 1.0 - fract(u)), 0.0).r;')
  })
})
