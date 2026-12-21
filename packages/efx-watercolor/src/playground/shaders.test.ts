// ============================================================
//  shaders — the tip-rotation uniform (quick 261116-inu / Task 10).
//
//  The rotation turns the TEXTURE INSIDE the footprint, never the
//  footprint itself: both fragment shaders rotate the TIP-SPACE
//  sampling coordinates and keep the silhouette, the discard and the
//  radial envelope on the UNROTATED `q`. That distinction is invisible
//  to any test without a WebGL context, so it is pinned at the source.
// ============================================================

import { describe, expect, it } from 'vitest'
import {
  BRISTLE_GATHER,
  BRISTLE_GATHER_NEUTRAL,
  displayFS,
  displayLayerFS,
  liftFS,
  stampFS,
} from './shaders'
import * as shaderModule from './shaders'
import { displayBasisGLSL } from './spectral'

const ROTATION_FORMULA = 'vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));'

describe('tip rotation uniform (quick 261116-inu / Task 10)', () => {
  it('declares uTipRotation in BOTH the stamp and the lift shader', () => {
    expect(stampFS).toContain('uniform float uTipRotation;')
    expect(liftFS).toContain('uniform float uTipRotation;')
  })

  it('stampFS rotates the sampled tip UV and keeps the discard on the unrotated q', () => {
    expect(stampFS).toContain(ROTATION_FORMULA)
    const rotateAt = stampFS.indexOf('vec2 tq =')
    const discardAt = stampFS.indexOf('if (abs(q.x) > 1.0 || abs(q.y) > 1.0) discard;')
    expect(discardAt, 'the silhouette test stays on q').toBeGreaterThan(rotateAt)
    // The sampled coordinate is the rotated one; the discard never mentions it.
    expect(stampFS).toContain('clamp(tq * 0.5 + 0.5')
    expect(stampFS).not.toContain('abs(tq.x)')
  })

  it('liftFS rotates its sampled UV and keeps the envelope on the unrotated q', () => {
    expect(liftFS).toContain(ROTATION_FORMULA)
    expect(liftFS).toContain('texture(uTip, clamp(tq * 0.5 + 0.5, 0.0, 1.0)).r')
    expect(liftFS).toContain('exp(-pow(dot(q, q), 2.0))')
    expect(liftFS).not.toContain('dot(tq, tq)')
  })

  it('liftFS keeps THE tip-shaped erase for Lift, with no cover profile of its own', () => {
    expect(liftFS).toContain('uniform float uAspect, uRadius, uAmount, uTipAspect, uRound;')
    expect(liftFS).toContain(
      'float f = uAmount * exp(-pow(dot(q, q), 2.0)) * mix(t, 1.0, uRound);',
    )
    // The Body cover has its own program (bodyCoverFS); Lift must not grow a
    // second mask branch again.
    expect(liftFS).not.toContain('uCover')
    expect(liftFS).not.toContain('smoothstep(0.35')
  })
})

// ============================================================
//  quick 261203-h8x — the stroke-anchored tip law (spike 008).
//
//  The textured BRISTLE tip gains a uniform branch: 0 keeps the shipped
//  dab-space mask (every pre-change stroke), 1 rides the stroke-anchored
//  along axis. The minus sign is load-bearing — `q.y·hw` is dab − arc, so
//  the dab-invariant arc length is `uAlongPx − q.y·hw` (the fiber/smear
//  laws in the SAME gather legitimately use the '+' form, 2·dab − arc; the
//  sign pin below is scoped to the tip law it governs).
// ============================================================
describe('stroke-anchored tip law (quick 261203-h8x)', () => {
  const start = BRISTLE_GATHER.indexOf('float tipMask(vec2 uv){')
  const end = BRISTLE_GATHER.indexOf('float wetAt(vec2 uv){', start)
  const tip = start >= 0 && end > start ? BRISTLE_GATHER.slice(start, end) : ''
  const pin = (needle: string) =>
    expect(tip.includes(needle), `missing tipMask text: ${needle}`).toBe(true)

  it('declares the law uniforms exactly once in each permutation', () => {
    expect(tip.length, 'the tipMask slice must exist in BRISTLE_GATHER').toBeGreaterThan(0)
    expect(BRISTLE_GATHER.split('uniform float uTipStrokeAnchored;').length - 1).toBe(1)
    // The neutral gather shares the tip block (uTipMix precedent), so the
    // one gather binder can set the uniform whichever permutation compiled.
    expect(BRISTLE_GATHER_NEUTRAL.split('uniform float uTipStrokeAnchored;').length - 1).toBe(1)
    expect(BRISTLE_GATHER.split('uniform float uTipAlongStretch;').length - 1).toBe(1)
    expect(BRISTLE_GATHER_NEUTRAL.split('uniform float uTipAlongStretch;').length - 1).toBe(1)
    expect(BRISTLE_GATHER.split('uniform vec2 uTipStrokeAxis;').length - 1).toBe(1)
    expect(BRISTLE_GATHER_NEUTRAL.split('uniform vec2 uTipStrokeAxis;').length - 1).toBe(1)
    expect(BRISTLE_GATHER.split('uniform float uTipCurvature;').length - 1).toBe(1)
    expect(BRISTLE_GATHER_NEUTRAL.split('uniform float uTipCurvature;').length - 1).toBe(1)
  })

  it('keeps the shipped dab-space statements verbatim under the flag-off branch', () => {
    pin('if (uTipStrokeAnchored < 0.5) {')
    pin('q.y /= max(uTipAspect, 1e-3);')
    pin('vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));')
    pin('float e0 = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453);')
    pin('float e1 = fract(e0 * 63.7264 + 0.37);')
    pin('vec2 suv = clamp(tq * 0.5 + 0.5 + (vec2(e0, e1) - 0.5) * uJitter, 0.0, 1.0);')
    pin('float th = uRough * 0.45;')
    pin('return smoothstep(th, th + 0.5, t);')
  })

  it('anchors the along axis on the arc length (minus), stretches it into threads, and phases per stroke', () => {
    // The anchored tip uses the STROKE frame (uTipStrokeAxis), never the
    // brush-rotated dab frame: a fixed/follow angle, pen tilt or jitter would
    // otherwise fan the lanes on curves.
    pin('vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;')
    // The curvature correction is tip-only and proportional to the radius;
    // it cancels the per-dab across step that grows with the brush size.
    pin('float acrossX = qs.x - 0.5 * uTipCurvature * qs.y * qs.y * uRadius;')
    pin('float alongPx = uAlongPx - qs.y * hw;')
    // Spike 008's thread regime: the along stretch L is what turns the L=1
    // dash/projector (tip repeat every 2·hw) into the smooth lanes the artist
    // kept from the workbench (L≈100–300).
    pin('float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);')
    pin('along * 0.5 + 0.5 + fract(uDisplaceSeed.y * 0.0773)')
    pin('fract(uDisplaceSeed.x * 0.1131)')
    // The forbidden form for the TIP law: q.y·hw added would read 2·dab − arc
    // (the fiber laws' anchor), reversing with the stroke direction.
    expect(tip.includes('uAlongPx +'), 'the tip law must subtract the across term').toBe(false)
    // The anchored arm ignores the dab-frame uniforms entirely (recorded
    // decision, UAT-confirmed): no aspect squash, rotation, jitter or the
    // per-dab hash may ride it.
    expect(tip.indexOf('uAlongPx - qs.y * hw')).toBeGreaterThan(tip.indexOf('if (uTipStrokeAnchored < 0.5) {'))
  })
})

// ============================================================
//  SPIKE 001 — the coverage composite shaders.
//
//  The per-dab coverage term is `a = coverAmount * (1 - exp(-K * amount * m))`
//  with K the medium's pigment-independent density: `coverDepositFS` adds
//  `C * a` after the caller attenuates the mobile ink, `coverMaskFS` unions
//  `a` into the coverage channel, and `displayFS` mode 4 reads that channel
//  as the compositor's alpha. The rev-4 `inkCoverFS` subtraction is gone.
// ============================================================
describe('coverage composite shaders (SPIKE 001)', () => {
  const exports = shaderModule as Record<string, unknown>

  it('declares coverDepositFS and coverMaskFS, and no inkCoverFS', () => {
    expect(exports.coverDepositFS, 'coverDepositFS must exist').toBeTypeOf('string')
    expect(exports.coverMaskFS, 'coverMaskFS must exist').toBeTypeOf('string')
    expect(exports.inkCoverFS, 'the rev-4 inkCoverFS must be deleted').toBeUndefined()
  })

  it('displayFS mode 4 emits the committed darkness alpha (live/committed parity)', () => {
    // 2026-11-21 (the artist's live-vs-committed report): the live compositor
    // must emit the SAME straight-alpha pigment the committed sheet converts
    // to (rasterAlpha.ts: alpha = 1 − min(t)). SPIKE 001's coverage term broke
    // that parity — Body-100 paint read opaque live and translucent once
    // committed (yellow hides blue vs multiplies to green after a re-bake).
    // Source pins report the missing LITERAL, never the shader source: a raw
    // `toContain` dumps displayFS into the TAP report and breaks its format.
    const pin = (needle: string) =>
      expect(displayFS.includes(needle), `missing shader text: ${needle}`).toBe(true)
    pin('uniform sampler2D uCover;')
    pin('float alpha = clamp(1.0 - tMin, 0.0, 1.0);')
    pin('vec3 pigment = alpha > 0.0 ? (tSrgb - vec3(1.0 - alpha)) / alpha : vec3(0.0);')
    expect(displayFS.includes('max(darkAlpha, cov)'), 'the coverage alpha term must stay retired').toBe(false)
  })

  it('displayFS mode 4 composites the committed underlay with the engine coverage law', () => {
    // 2026-11-21 (the artist's re-render): a dab REPLACES pigment
    // (`ink <- ink*(1-a) + C*a`, Engine.bristleInk draws 1/1b attenuate the
    // settled pool by the same a), so the committed base survives by
    // (1 - cover). The live compositor applies the same law — NOT a film
    // multiply, which reads dark.
    const pin = (needle: string) =>
      expect(displayFS.includes(needle), `missing shader text: ${needle}`).toBe(true)
    pin('uniform sampler2D uUnderlay;')
    pin('uniform float uUnderlayOn;')
    pin('if (uUnderlayOn > 0.5){')
    pin('vec3 tNew = fromSRGB(lit);')
    // 261220-f3y: the zero base is floored at fromSRGB(1/255) — pow(0, x) = 0
    // annihilated the paint on the photo's exact-black pixels.
    pin('vec3 tBase = max(fromSRGB(texture(uUnderlay, uv).rgb), vec3(1.0 / 255.0 / 12.92));')
    // The floor must precede the pow: the unfloored law would restart the hole.
    expect(displayFS.includes('pow(tBase, vec3(1.0 - cov))')).toBe(true)
    expect(displayFS.includes('pow(fromSRGB(texture(uUnderlay, uv).rgb)')).toBe(false)
    pin('float cov = clamp(texture(uCover, uv).x, 0.0, 1.0);')
    pin('vec3 all = min(toSRGB(tNew * pow(tBase, vec3(1.0 - cov))), vec3(1.0));')
  })
})

// ============================================================
//  261125-kvl (SPIKE 006) — the per-stroke stroke layer.
//
//  The layer's law is ONE component-wise coefficient mix:
//    A_eff = lateralWeight(amount)·cover_L;  film_out = mix(film_S, film_L, A_eff)
//  where `lateralWeight` is the ONE shared GLSL function — 2026-11-27: ONE
//  global transparency, uniform over the stroke (the lateral fade retired).
//  The retired encoder mixed display-reflectance bands and refit the sheet's
//  coefficients with a Levenberg-Marquardt solve; it is gone, with its band
//  table, its pre-blur and its granulation division. The shipped compositor
//  must not have learned anything about the layer (the amount-0 path is the
//  shipped path).
// ============================================================
describe('stroke layer shaders (261125-kvl, SPIKE 006)', () => {
  const exports = shaderModule as Record<string, unknown>
  const merge = exports.strokeLayerMergeFS as string
  const cover = exports.bristleCoverLayerFS as string
  const clear = exports.strokeLayerClearFS as string
  const coverUnion = exports.strokeLayerCoverFS as string
  const reliefUnion = exports.strokeLayerReliefFS as string

  it('commits ONE component-wise coefficient mix with exact endpoints', () => {
    expect(typeof merge, 'strokeLayerMergeFS must be a string').toBe('string')
    const pin = (needle: string) =>
      expect(merge.includes(needle), `missing shader text: ${needle}`).toBe(true)
    // The law: film_out = mix(sheet film, layer film, aEff), in storage form.
    // The sheet's film is `ink + fixed`; subtracting `fixed` back leaves the
    // storage untouched at aEff 0.
    pin('oA = mix(inkA + fixedA, layerA, aEff) - fixedA;')
    pin('mix(inkB.rgb + fixedB.rgb, layerB.rgb, aEff) - fixedB.rgb,')
    pin('max(mix(inkB.a + fixedB.a, layerB.a, aEff) - fixedB.a, 0.0)')
    // The exact endpoints survive, including the S floor at the layer side.
    pin('if (aEff >= 1.0 - 1e-4){')
    pin('oA = layerA - fixedA;')
    pin('oB = vec4(layerB.rgb - fixedB.rgb, max(layerB.a, 0.0) - fixedB.a);')
    pin('if (aEff <= 1e-4){')
    pin('oA = inkA;')
    pin('oB = inkB;')
  })

  it('carries no band target, no LM fit, no pre-blur and no granulation division', () => {
    // The retired encoder's whole vocabulary: display bands, the compiled
    // 8-band table, the rank-one LM solve, the seeded coefficients, the
    // film pre-blur and the `fit/k` write-back. None may return.
    for (const needle of [
      'uPaper', 'uGranulation', 'uFilmBlur', 'uMaxIter', 'uTexel',
      'BANDS', 'bandOf', 'solve8', 'costAt', 'maxResid', 'seedA',
      'displayBasis', 'strokeLayerBands',
    ]) {
      expect(merge.includes(needle), `the retired encoder text "${needle}" must be gone`).toBe(false)
    }
  })

  it('carries the frozen lateral law in the merge and both union passes', () => {
    for (const [name, src] of [
      ['merge', merge],
      ['cover', coverUnion],
      ['relief', reliefUnion],
    ] as const) {
      const pin = (needle: string) =>
        expect(src!.includes(needle), `${name} is missing shader text: ${needle}`).toBe(true)
      pin('float layerAEff(vec2 uv){')
      // The ONE shared weight: the global transparency (2026-11-27 — the
      // lateral fade and its falloff are retired).
      pin('float lateralWeight(float amount){')
      pin('return 1.0 - clamp(amount, 0.0, 1.0);')
      // quick 261128-r9p: aEff is re-expressed on the BLURRED layer cover —
      // the same slbCover the display's layerCover local reads.
      pin('return clamp(lateralWeight(uEdgeFade) * slbCover(uCoverL, uv), 0.0, 1.0);')
    }
    // ONE declaration of the weight in the module, and every program that
    // APPLIES the law carries that exact snippet — the live display variant
    // included. The cover pass is the exception and must stay one: it writes
    // the deposit's cover_L and the lateral coordinate, and the deposit does
    // not read the falloff (the sweep bars that identity on the paper profile).
    const weight = exports.LATERAL_WEIGHT as string
    expect(typeof weight, 'LATERAL_WEIGHT is exported').toBe('string')
    for (const src of [merge, coverUnion, reliefUnion]) {
      expect(src.includes(weight), 'each layer program carries the shared lateralWeight').toBe(true)
    }
    expect(cover.includes('lateralWeight(')).toBe(false)
    expect(cover.includes('uEdgeFade')).toBe(false)
    expect(cover.includes('uEdgeFalloff')).toBe(false)
    expect((displayLayerFS.match(/float lateralWeight\(/g) ?? []).length).toBe(1)
    expect(displayLayerFS.includes(weight)).toBe(true)
    expect(coverUnion.includes('1.0 - (1.0 - texture(uCoverS, uv).x) * (1.0 - layerAEff(uv))')).toBe(true)
    // quick 261128-r9p (D-05): while Edge blur is on, the layer's thickness is
    // the blurred PRODUCT weight·blur(a0·relief0) — slbProduct, the same gather
    // the ink pair commits — so the committed relief matches the softened rim.
    // quick 261221-fte: the per-texel Replace weight rides the layer film's Y
    // lane — both arms scale the sheet relief by (1 − w(uv)), no scalar uniform.
    expect(reliefUnion.includes('texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv)) + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x')).toBe(true)
    // The shipped union is the neutral branch, verbatim.
    expect(reliefUnion.includes('texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv)) + layerAEff(uv) * texture(uReliefL, uv).x')).toBe(true)
    expect(reliefUnion.includes('uniform float uLayerReplace;')).toBe(false)
    expect(reliefUnion.includes('float layerReplaceW(vec2 uv){')).toBe(true)
  })

  it('writes the layer film as two attachments: the cover lerp and the MIN lateral field', () => {
    const pin = (needle: string) =>
      expect(cover.includes(needle), `missing shader text: ${needle}`).toBe(true)
    pin('layout(location=0) out vec4 o0;')
    pin('layout(location=1) out vec4 o1;')
    // quick 261221-fte: the RG attachment-0 Y lane carries the replace-weight
    // numerator (the dab's per-dab λ times its cover target).
    pin('uniform float uReplaceW;')
    pin('o0 = vec4(target, uReplaceW * target, 0.0, a);')
    // 261126: the field's anchor is the VISUAL edge (BRISTLE_LAYER_EDGE), not
    // the display feather's 0.66 silhouette — u must reach the visible deposit.
    pin('uniform float uLayerEdge;')
    pin('o1 = vec4(clamp(abs(q.x) / max(uLayerEdge, 1e-4), 0.0, 1.0));')
    // The gather is read ONCE and the shipped guard is kept verbatim; the
    // fragment needs the record itself for `g.alpha` and the smear, so it
    // names it in a local (the structure is never widened).
    expect(cover.includes('Gathered g = gatherBristle(vUv);')).toBe(true)
    expect(cover.includes('float a = clamp(g.coverage, 0.0, 1.0);')).toBe(true)
    expect(cover.includes('if (a <= 1e-3) discard;')).toBe(true)
    // The clear pass starts the lateral field at 1 (empty), never 0 (core).
    expect(clear.includes('o0 = vec4(0.0);')).toBe(true)
    expect(clear.includes('o1 = vec4(1.0);')).toBe(true)
  })

  it('mixes the two films\' coefficients once, before the single reconstruction', () => {
    const pin = (needle: string) =>
      expect(displayLayerFS.includes(needle), `displayLayerFS is missing shader text: ${needle}`).toBe(true)
    pin('uniform sampler2D uLayerA, uLayerB;')
    pin('uniform sampler2D uLayerCover;')
    pin('uniform sampler2D uLayerRelief;')
    pin('uniform float uEdgeFade;')
    // quick 261221-fte: the per-texel Replace weight is read from the layer
    // film's Y lane, never a scalar uniform.
    pin('float layerReplaceW = 0.0;')
    pin('layerReplaceW = clamp(lateralWeight(uEdgeFade) * slbReplaceW(uLayerCover, uv), 0.0, 1.0);')
    expect(displayLayerFS.includes('uLayerReplace')).toBe(false)
    // The global law, through the SAME shared function the merge uses.
    pin('layerAeff = clamp(lateralWeight(uEdgeFade) * layerCover, 0.0, 1.0);')
    // THE live law: the same coefficient mix the merge commits, applied to
    // the display's own film states (blur, then k) BEFORE the reconstruction,
    // plus quick 261128-r9p's D-05 delta: weight·(blur(a0·c) − a0·c), the
    // blurred PRODUCT on the shipped mix (zero where Edge blur is off).
    pin('a = mix(a, layerInk, layerAeff) + k * blurInk;')
    pin('b = mix(b, layerBands, layerAeff) + k * blurB.rgb;')
    pin('scatter = mix(scatter, layerScatter, layerAeff) + k * blurB.a;')
    pin('vec4 blurInk = weight * (slbProduct(uLayerA, uLayerCover, uv) - layerCover * rawInk);')
    pin('vec4 blurB = weight * (slbProduct(uLayerB, uLayerCover, uv) - layerCover * rawB4);')
    // quick 261128-r9p: the local is the BLURRED layer cover (slbCover), so
    // the surviving gate and aEff literals below stay true by construction —
    // the provenance moves to the blur helper, pinned here.
    pin('float layerCover = clamp(slbCover(uLayerCover, uv), 0.0, 1.0);')
    // The skip guard: no layer mix where the layer never covered.
    pin('if (layerCover > 1e-4){')
    // ONE reconstruction (the shipped basis block, verbatim), none for the
    // layer — the retired `displayBasisBands` per-layer band array is gone.
    const basis = displayBasisGLSL()
    const count = (src: string) => src.split(basis).length - 1
    expect(count(displayLayerFS), 'the shipped basis block appears exactly once').toBe(1)
    expect(count(displayFS), 'the shipped basis block appears exactly once').toBe(1)
    expect(displayLayerFS.includes('displayBasisBands')).toBe(false)
    // The mix is the field the reconstruction reads: layer mix -> rgb -> basis.
    const mixAt = displayLayerFS.indexOf('a = mix(a, layerInk, layerAeff) + k * blurInk;')
    const rgbAt = displayLayerFS.indexOf('vec3 rgb = vec3(0.0);')
    expect(mixAt).toBeGreaterThanOrEqual(0)
    expect(rgbAt).toBeGreaterThan(mixAt)
    expect(displayLayerFS.indexOf(basis)).toBeGreaterThan(rgbAt)
    // The two committed union fields stay on the same weight.
    pin('float cov = clamp(1.0 - (1.0 - texture(uCover, uv).x) * (1.0 - layerAeff), 0.0, 1.0);')
    // quick 261128-r9p (D-05): while Edge blur is on the live relief reads the
    // blurred PRODUCT weight·blur(a0·relief0) through the same slbProduct the
    // merge's relief pass instantiates; the shipped union is the blur-off arm.
    // quick 261221-fte: the live layer arm carries the same per-texel Replace
    // weight as the merge's pass 3 (live = committed).
    pin('texture(uRelief, uv).x * (1.0 - layerReplaceW) + (uBlurOn > 0.0 ? lateralWeight(uEdgeFade) * slbProduct(uLayerRelief, uLayerCover, uv).x : layerAeff * texture(uLayerRelief, uv).x)')
  })

  it('leaves the shipped displayFS and gather programs free of the layer', () => {
    for (const needle of [
      'uLayerA', 'uLayerB', 'uLayer', 'uCoverL', 'uLateral', 'uEdgeFade', 'uEdgeFalloff',
      'uLayerReplace', 'slbReplaceW', 'layerReplaceW', 'lateralWeight',
    ]) {
      expect(displayFS.includes(needle), `displayFS must not carry ${needle}`).toBe(false)
    }
    const deposit = exports.bristleDepositFS as string
    const shippedCover = exports.bristleCoverFS as string
    expect(deposit.includes('uEdgeFade')).toBe(false)
    expect(shippedCover.includes('uEdgeFade')).toBe(false)
    expect(shippedCover.includes('layout(location=1)'), 'struct Gathered stays unwidened').toBe(false)
  })
})
