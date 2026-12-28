// ============================================================
//  quick 261128-r9p — the Edge-blur law pins.
//
//  Family: source-scan on the existing setup (the relief.test.ts
//  precedent) — vitest has no WebGL2, so the look law cannot be
//  executed here; what a source scan CAN prove is pinned below, and
//  the byte-level proof lives in the probe: the neutral pair
//  (`--gate 261128-r9p-post` vs `261128-r9p-pre`), the structural
//  gate, and the seven-bar `edgeBlur.mjs` sweep over the real engine.
//
//  Laws pinned here:
//   1. ONE GLSL snippet `STROKE_LAYER_BLUR` (defined exactly once)
//      with the four sampler-parameterized helpers slbMask (rim
//      mask), slbPair (mask-confined symmetric pair weight), slbCover (the
//      blurred layer cover) and slbProduct (D-05: the 16-tap gather
//      of the RAW cover times the RAW channel — one blurred PRODUCT
//      for every committed channel, RGBA so the ink pair and the
//      relief share it). No helper returns a separately blurred
//      channel. Each consumer passes its OWN uniforms (uCoverL in
//      the merge programs, uLayerCover in the live display).
//   2. Exactly four consumers reference the snippet: the three
//      merge programs (merge / cover / relief) and the LIVE
//      displaySource(true); displaySource(false) — the export and
//      bake path — carries none of it. The SIBLING snippet
//      STROKE_LAYER_MOTION (quick 261208-ize: defined once, two
//      mirror consumers) leaves these five consumers' source
//      untouched. Round 4 (the pure directional convolution) carries
//      NO shared literal with this snippet: its kernels are 17
//      triangle-weighted taps with a Σw_used border normalisation —
//      no rim mask, no min pair, no blurred-product delta form.
//   3. The kernel is the 261128-pfd pair-symmetric masked gather:
//      16 ring taps at r/2 and r in eight directions, w = 1/16,
//      pair_j = min(m(uv), m(tap_j)) — the D-06 mask-CONFINED pair
//      (quick 261129-fxe): a zero-mask interior tap exchanges nothing
//      with the masked band (the retired mean pair dragged the core at
//      half weight), while min's symmetry keeps mass conservation and
//      the convex-mix property. A cover-derived rim mask
//      m(p) = clamp(2·(1 − coverMean9(p)), 0, 1), out-of-sheet
//      mask taps reading cover 0 and out-of-sheet channel taps
//      DROPPED (never clamp-to-edge). The uBlurOn early return keeps
//      Edge blur 0 byte-identical (raw product, no gather), and the
//      merge's neutral branch is the shipped mix verbatim.
//   4. The merge-side `layerAEff` derives from slbCover and the
//      live display's `layerCover` local is assigned FROM slbCover,
//      so the live gate, the live aEff and the commit read ONE
//      blurred cover.
//   5. `layerStrokeActive` is the OR gate (edgeFade > 0 OR
//      edgeBlur > 0) with the smoothRelief exclusion, the brush-tool
//      test and the bristle-response test intact.
//   6. `edgeBlurUniforms` binds uBlurOn / uBlurRadius / uBlurReach /
//      uBlurSheet at the calibrated values — uBlurReach is the D-06
//      4..16 texel ramp, never 0 and never 40 — and is called by the
//      live display and all three merge draws.
//   7. `commitLayer` grows the merge rect by the ceil'd radius plus
//      one, clamps it to the sheet, and calls touch(expanded, false)
//      BEFORE mergeStrokeLayer(expanded) so the spill is protected
//      for undo without waking the fluid sim.
//   8. The calibration constants equal the shipped values: radius 24
//      inside its declared 16..32 band, and the D-06 reach ramp
//      4 / 16 (a positive floor below its cap — falloff 0 softens,
//      falloff 100 stays a band).
//   9. The Task-1 data surface is present: both canonical params
//      map /100, both medium records carry the keys, and the two
//      acrylic-only rows carry the exact labels.
//  10. The three rejected Edge-blur forms are fail-if-returned: the
//      mean pair, the single-scaled reach and the per-factor product
//      each fail a predicate on the shipped source, proven against an
//      in-memory mutant of that same source (one mutant per spelling).
//      The guards are LAYOUT-INDEPENDENT: comments are stripped before
//      any match, whitespace is squashed, and the opening brace may sit
//      on its own line — a reformat cannot fail a guard, only a law
//      change can.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  displayFS,
  displayLayerFS,
  strokeLayerCoverFS,
  strokeLayerMergeFS,
  strokeLayerReliefFS,
} from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const PARAMS_SOURCE = readFileSync(resolve(HERE, 'params.ts'), 'utf8')
const MEDIUMS_SOURCE = readFileSync(resolve(HERE, 'mediums.ts'), 'utf8')
const VISIBILITY_SOURCE = readFileSync(
  resolve(HERE, '..', '..', '..', '..', 'app/src/components/physic-paint/view/aquarelleParamVisibility.ts'),
  'utf8',
)

/** Remove block and line comments so prose can neither satisfy nor trip a pin. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')
}

const ENGINE = stripComments(ENGINE_SOURCE)
const SHADERS = stripComments(SHADERS_SOURCE)

/** Slice the source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

/** Count non-overlapping occurrences, so "one definition" is arithmetic. */
function countOccurrences(source: string, needle: string): number {
  let count = 0
  let from = source.indexOf(needle)
  while (from >= 0) {
    count += 1
    from = source.indexOf(needle, from + needle.length)
  }
  return count
}

/** Remove ALL whitespace — the layout-independent form two pins compare. */
function squash(text: string): string {
  return text.replace(/\s+/g, '')
}

/**
 * Brace-match the body of the function whose declaration matches `declaration`
 * (the regex ends at the closing paren). The opening brace is the next one
 * after the match, so a brace on its own line is layout, not a failed guard.
 * NOT sliceBetween: slbProduct's first closing brace belongs to its for-loop,
 * so an indexOf slice would silently truncate the body and the pin would pass
 * vacuously.
 */
function functionBody(source: string, declaration: RegExp): string {
  const match = declaration.exec(source)
  expect(match, `anchor not found: ${declaration}`).not.toBeNull()
  if (match === null) throw new Error('unreachable')
  const brace = source.indexOf('{', match.index + match[0].length)
  expect(brace, `opening brace not found after: ${declaration}`).toBeGreaterThanOrEqual(0)
  let depth = 0
  for (let i = brace; i < source.length; i++) {
    if (source[i] === '{') depth += 1
    else if (source[i] === '}') {
      depth -= 1
      if (depth === 0) return source.slice(brace + 1, i)
    }
  }
  throw new Error(`unbalanced braces after: ${declaration}`)
}

describe('the shared snippet: ONE edge-blur kernel, five consumers', () => {
  it('defines STROKE_LAYER_BLUR exactly once and interpolates it exactly five times', () => {
    expect(countOccurrences(SHADERS, 'export const STROKE_LAYER_BLUR = ')).toBe(1)
    // Three merge programs + the displaySource(true) prefix + Q2b's fourth
    // merge pass (the surface-law union). No sixth site.
    expect(countOccurrences(SHADERS, '${STROKE_LAYER_BLUR}')).toBe(5)
  })

  it('the four consumers carry the same helpers; displaySource(false) carries none', () => {
    for (const [name, src] of [
      ['strokeLayerMergeFS', strokeLayerMergeFS],
      ['strokeLayerCoverFS', strokeLayerCoverFS],
      ['strokeLayerReliefFS', strokeLayerReliefFS],
      ['displayLayerFS', displayLayerFS],
    ] as const) {
      expect(src.includes('float slbMask(sampler2D coverTex, vec2 uv)'), `${name} lacks the rim mask`).toBe(true)
      expect(src.includes('vec4 slbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv)'), `${name} lacks the product gather`).toBe(true)
      expect(src.includes('float slbCover(sampler2D coverTex, vec2 uv)'), `${name} lacks the blurred cover`).toBe(true)
      expect(src.includes('float slbReplaceW(sampler2D coverTex, vec2 uv)'), `${name} lacks the blurred replace weight`).toBe(true)
    }
    // The export/bake path (and every other program) never sees the snippet.
    expect(displayFS.includes('slbMask')).toBe(false)
    expect(displayFS.includes('slbProduct')).toBe(false)
    expect(displayFS.includes('uBlurOn')).toBe(false)
    expect(displayFS.includes('uBlurRadius')).toBe(false)
  })

  it('each site passes its own sampler uniforms to the product gather', () => {
    // Merge programs name the layer film's cover uCoverL…
    for (const src of [strokeLayerMergeFS, strokeLayerCoverFS, strokeLayerReliefFS]) {
      expect(src.includes('float layerAEff(vec2 uv){')).toBe(true)
      expect(src.includes('slbCover(uCoverL, uv)')).toBe(true)
    }
    // …the ink pair and the relief go through the product gathers themselves.
    expect(strokeLayerMergeFS.includes('slbProduct(uLayerA, uCoverL, uv)')).toBe(true)
    expect(strokeLayerMergeFS.includes('slbProduct(uLayerB, uCoverL, uv)')).toBe(true)
    expect(strokeLayerReliefFS.includes('slbProduct(uReliefL, uCoverL, uv)')).toBe(true)
    // The live display names the same four textures uLayer*.
    expect(displayLayerFS.includes('float layerCover = clamp(slbCover(uLayerCover, uv), 0.0, 1.0);')).toBe(true)
    expect(displayLayerFS.includes('slbProduct(uLayerA, uLayerCover, uv)')).toBe(true)
    expect(displayLayerFS.includes('slbProduct(uLayerB, uLayerCover, uv)')).toBe(true)
    expect(displayLayerFS.includes('slbProduct(uLayerRelief, uLayerCover, uv)')).toBe(true)
  })
})

describe('the kernel: pair-symmetric, cover-masked, mass-conserving', () => {
  it('defines the four helpers exactly once with their shipped signatures', () => {
    expect(countOccurrences(SHADERS, 'float slbMask(sampler2D coverTex, vec2 uv)')).toBe(1)
    expect(countOccurrences(SHADERS, 'float slbPair(float mC, float mT)')).toBe(1)
    expect(countOccurrences(SHADERS, 'float slbCover(sampler2D coverTex, vec2 uv)')).toBe(1)
    // quick 261221-fte: the same kernel on the Y lane (the per-texel replace weight).
    expect(countOccurrences(SHADERS, 'float slbReplaceW(sampler2D coverTex, vec2 uv)')).toBe(1)
    // D-05: ONE product gather for every committed channel — the RGBA ink
    // pair and the scalar relief (read .x) share it, and no helper returns a
    // separately blurred channel (the per-factor slbChannel/slbLayer are gone).
    expect(countOccurrences(SHADERS, 'vec4 slbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv)')).toBe(1)
    expect(countOccurrences(SHADERS, 'slbChannel')).toBe(0)
    expect(countOccurrences(SHADERS, 'slbLayer')).toBe(0)
    // D-06 (quick 261129-fxe): the pair weight is the mask-CONFINED min —
    // symmetric, mass-conserving, and exactly zero wherever EITHER side of the
    // pair is zero, so a zero-mask interior never exchanges with the band.
    // Round 4 (261208-ize): the motion snippet no longer carries a pair — the
    // literal is the Edge law's alone.
    expect(countOccurrences(SHADERS, 'return min(mC, mT);')).toBe(1)
    // The retired mean pair must not survive under any spelling.
    expect(countOccurrences(SHADERS, '0.5 * (mC + mT)')).toBe(0)
    // The raw product: cover × channel, multiplied BEFORE the pair weight.
    // mlbProduct reuses the raw-product literal (261208-ize).
    expect(countOccurrences(SHADERS, 'vec4 v = texture(coverTex, uv).x * texture(channelTex, uv);')).toBe(2)
    // All three gathers carry the 16 ring taps (r/2 and r, eight directions).
    expect(countOccurrences(SHADERS, 'for (int i = 0; i < 16; i++){')).toBe(3)
    expect(countOccurrences(SHADERS, 'float a = float(i % 8) * 0.7853981633974483;')).toBe(3)
    expect(countOccurrences(SHADERS, 'vec2 ring = uBlurRadius / max(uBlurSheet, vec2(1.0));')).toBe(3)
    expect(countOccurrences(SHADERS, 'sum * (1.0 / 16.0)')).toBe(3)
  })

  it('derives the rim mask from the raw cover and drops out-of-sheet taps', () => {
    // m(p) = clamp(2·(1 − coverMean9(p)), 0, 1): centre + 8 directions.
    // Round 4 (261208-ize): the motion snippet carries no rim mask — the
    // mask literals are the Edge law's alone. Out-of-sheet CHANNEL taps are
    // still dropped in both laws' gathers (2 Edge + 2 motion).
    expect(countOccurrences(SHADERS, 'float m = clamp(texture(coverTex, uv).x, 0.0, 1.0);')).toBe(1)
    expect(countOccurrences(SHADERS, 'vec2 step0 = uBlurReach / max(uBlurSheet, vec2(1.0));')).toBe(1)
    expect(countOccurrences(SHADERS, 'return clamp(2.0 * (1.0 - m / 9.0), 0.0, 1.0);')).toBe(1)
    // Mask taps outside the sheet read cover 0 (skipped, never clamped)…
    expect(countOccurrences(SHADERS, 'if (tap.x >= 0.0 && tap.y >= 0.0 && tap.x <= 1.0 && tap.y <= 1.0){')).toBe(1)
    // …and channel taps outside the sheet are DROPPED (term 0).
    expect(countOccurrences(SHADERS, 'if (tap.x < 0.0 || tap.y < 0.0 || tap.x > 1.0 || tap.y > 1.0) continue;')).toBe(6)
  })

  it('is neutral by branch: uBlurOn 0 returns the raw sample everywhere', () => {
    expect(countOccurrences(SHADERS, 'uniform float uBlurOn;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform float uBlurRadius;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform float uBlurReach;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform vec2 uBlurSheet;')).toBe(1)
    // One early return in the mask, one in each gather.
    expect(countOccurrences(SHADERS, 'if (uBlurOn <= 0.0) return 0.0;')).toBe(1)
    expect(countOccurrences(SHADERS, 'if (uBlurOn <= 0.0) return v;')).toBe(3)
  })

  it('commits the blurred PRODUCT through the direct film law and the relief union', () => {
    // D-05: film_out = (1 − aEff)·film_S + weight·blur(a0·channel0), with the
    // contribution taken from slbProduct (raw cover × raw channel, then the
    // pair weight) — never a separately blurred channel.
    expect(strokeLayerMergeFS.includes('vec4 contributionA = weight * slbProduct(uLayerA, uCoverL, uv);')).toBe(true)
    expect(strokeLayerMergeFS.includes('vec4 contributionB = weight * slbProduct(uLayerB, uCoverL, uv);')).toBe(true)
    expect(strokeLayerMergeFS.includes('oA = (inkA + fixedA) * (1.0 - aEff) + contributionA - fixedA;')).toBe(true)
    expect(
      strokeLayerMergeFS.includes('max((inkB.a + fixedB.a) * (1.0 - aEff) + contributionB.a - fixedB.a, 0.0)'),
    ).toBe(true)
    // The relief union carries the same blurred product (weight·blur(a0·r0)).
    // quick 261221-fte: the progressive Replace is per texel — the underlayer's
    // relief scales by (1 − layerReplaceW(uv)) — the blur arm keeps the
    // blurred product.
    expect(
      strokeLayerReliefFS.includes(
        'texture(uReliefS, uv).x * (1.0 - layerReplaceW(uv)) + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x',
      ),
    ).toBe(true)
    // Edge blur 0 never gathers: the neutral branch after the D-05 block is
    // the shipped mix verbatim, so the pre-change bytes are reproduced.
    const blurBranch = strokeLayerMergeFS.indexOf('if (uBlurOn > 0.0){')
    const directLaw = strokeLayerMergeFS.indexOf('oA = (inkA + fixedA) * (1.0 - aEff) + contributionA - fixedA;')
    const neutral = strokeLayerMergeFS.indexOf('// The shipped neutral path, verbatim')
    expect(blurBranch).toBeGreaterThanOrEqual(0)
    expect(directLaw).toBeGreaterThan(blurBranch)
    expect(neutral).toBeGreaterThan(directLaw)
    expect(strokeLayerMergeFS.includes('oA = mix(inkA + fixedA, layerA, aEff) - fixedA;')).toBe(true)
    expect(strokeLayerMergeFS.includes('max(mix(inkB.a + fixedB.a, layerB.a, aEff) - fixedB.a, 0.0)')).toBe(true)
  })

  it('re-expresses aEff on the blurred cover in the merge and the live display', () => {
    for (const src of [strokeLayerMergeFS, strokeLayerCoverFS, strokeLayerReliefFS]) {
      expect(src.includes('return clamp(lateralWeight(uEdgeFade) * slbCover(uCoverL, uv), 0.0, 1.0);')).toBe(true)
    }
    // The surviving display literals stay true because the local IS the
    // blurred cover: the provenance is the pin, never a weakened literal.
    expect(displayLayerFS.includes('float layerCover = clamp(slbCover(uLayerCover, uv), 0.0, 1.0);')).toBe(true)
    expect(displayLayerFS.includes('if (layerCover > 1e-4){')).toBe(true)
    expect(displayLayerFS.includes('layerAeff = clamp(lateralWeight(uEdgeFade) * layerCover, 0.0, 1.0);')).toBe(true)
  })
})

describe('the rejected forms are fail-if-returned (r9p + fxe regressions)', () => {
  it('the pair is the confined min — the mean ½(mC + mT) cannot return', () => {
    const pairBody = functionBody(SHADERS, /float\s+slbPair\s*\(/)
    // D-06: exactly the confined min, and no addition anywhere in the body —
    // the same predicate that guards the shipped source. The comparison is
    // layout-independent (squash), so a reformat or a comment cannot fail it;
    // only a law change (an addition) can.
    const isConfinedPair = (body: string): boolean =>
      squash(body) === squash('return min(mC, mT);') && !body.includes('+')
    expect(isConfinedPair(pairBody), 'slbPair must be the mask-confined min (D-06)').toBe(true)
    // Tolerance witness: a fully re-flowed copy of the SAME body still passes.
    expect(
      isConfinedPair(pairBody.replace(/ /g, '\n\t')),
      'a reflowed slbPair body must not fail the guard',
    ).toBe(true)

    // Fail-if-returned: every retired mean spelling, substituted into an
    // in-memory copy of the SAME source, must be rejected by that predicate.
    for (const spelling of [
      'return 0.5 * (mC + mT);',
      'return (mC + mT) * 0.5;',
      'return 0.5 * mC + 0.5 * mT;',
    ]) {
      const mutant = SHADERS.replace(pairBody, spelling)
      // The substitution must actually land, or the probe proves nothing.
      expect(mutant, `probe substitution did not land: ${spelling}`).not.toBe(SHADERS)
      const mutantBody = functionBody(mutant, /float\s+slbPair\s*\(/)
      expect(isConfinedPair(mutantBody), `the mean pair returned: ${spelling} (D-06 regression)`).toBe(false)
    }

    // Why it matters (measured live 2026-11-29): a zero-mask interior (mC = 0)
    // and a fully masked tap (mT = 1) — the confined pair exchanges exactly
    // nothing; the mean would drag the tap difference in at half weight.
    expect(Math.min(0, 1), 'the confined pair on (0, 1)').toBe(0)
    expect(0.5 * (0 + 1), 'the mean pair on (0, 1)').toBe(0.5)
  })

  it('the reach is the floor-anchored 4..16 ramp — falloff·EDGE_BLUR_REACH_MAX alone cannot return', () => {
    const bindBody = sliceBetween(ENGINE, 'private edgeBlurUniforms(p: Program) {', 'private layerBlend(')
    const reachArgument = (body: string): string | null => {
      const match = /p\.u\.uBlurReach!,\s*([\s\S]*?)\);/.exec(body)
      return match === null ? null : match[1]
    }
    const RAMP_REACH =
      'EDGE_BLUR_REACH_MIN + (EDGE_BLUR_REACH_MAX - EDGE_BLUR_REACH_MIN) * clamp(this.params.edgeBlurFalloff, 0, 1)'
    // D-06: the bind is EXACTLY the floor-anchored ramp (a trailing comma and
    // any layout are not law) — the same predicate that guards the shipped
    // source, layout-independent so a reformat cannot fail it.
    const isFloorAnchoredReach = (arg: string): boolean => squash(arg).replace(/,$/, '') === squash(RAMP_REACH)
    const shippedArgument = reachArgument(bindBody)
    expect(shippedArgument, 'the uBlurReach bind argument').not.toBeNull()
    expect(isFloorAnchoredReach(shippedArgument!), 'uBlurReach must bind the D-06 4..16 ramp').toBe(true)
    // Tolerance witness: a re-flowed argument still passes.
    expect(
      isFloorAnchoredReach(shippedArgument!.replace(/ /g, '\n')),
      'a reflowed uBlurReach argument must not fail the guard',
    ).toBe(true)

    // Fail-if-returned: the retired single-scaled reach, in three spellings,
    // must be rejected on an in-memory copy of the SAME bind.
    for (const spelling of [
      'clamp(this.params.edgeBlurFalloff, 0, 1) * EDGE_BLUR_REACH_MAX,',
      'this.params.edgeBlurFalloff * EDGE_BLUR_REACH_MAX,',
      'clamp(this.params.edgeBlurFalloff, 0, 1) * EDGE_BLUR_REACH_MAX',
    ]) {
      const mutantBind = bindBody.replace(shippedArgument!, spelling)
      // The substitution must actually land, or the probe proves nothing.
      expect(mutantBind, `probe substitution did not land: ${spelling}`).not.toBe(bindBody)
      const mutantArgument = reachArgument(mutantBind)
      expect(mutantArgument, `the mutant bind lost its uBlurReach argument: ${spelling}`).not.toBeNull()
      expect(isFloorAnchoredReach(mutantArgument!), `the single-scaled reach returned: ${spelling} (D-06 regression)`).toBe(false)
    }

    // Why it matters, keyed to the constants AS DECLARED (never hardcoded):
    // the ramp has a positive floor at falloff 0, the rejected form a zero
    // floor — the live 2026-11-29 invisibility defect.
    const reachMin = /export const EDGE_BLUR_REACH_MIN = (\d+);/.exec(ENGINE)
    const reachMax = /export const EDGE_BLUR_REACH_MAX = (\d+);/.exec(ENGINE)
    expect(reachMin, 'EDGE_BLUR_REACH_MIN declared').not.toBeNull()
    expect(reachMax, 'EDGE_BLUR_REACH_MAX declared').not.toBeNull()
    const reachMinValue = Number(reachMin![1])
    const reachMaxValue = Number(reachMax![1])
    const clamp01 = (f: number): number => Math.min(1, Math.max(0, f))
    const ramp = (f: number): number => reachMinValue + (reachMaxValue - reachMinValue) * clamp01(f)
    const single = (f: number): number => clamp01(f) * reachMaxValue
    expect(ramp(0), 'the ramp at falloff 0 is the floor').toBe(reachMinValue)
    expect(ramp(1), 'the ramp at falloff 100 is the cap').toBe(reachMaxValue)
    expect(single(0), 'the rejected form at falloff 0 is zero').toBe(0)
    expect(ramp(0) - single(0), 'the falloff-0 floor the rejected form lacks').toBe(reachMinValue)
    expect(ramp(0) - single(0)).toBeGreaterThan(0)
  })

  it('the contribution is one blurred product — blur(a0)·blur(channel0) cannot return', () => {
    const productBody = functionBody(SHADERS, /vec4\s+slbProduct\s*\(/)
    // D-05: the raw cover multiplies the raw channel BEFORE the pair weight —
    // one raw read of each per term, no separately blurred field, and the
    // centre product plus the weighted tap product are the whole law. The
    // comparison is layout-independent (squash), so a reformat cannot fail it.
    const isProductGather = (body: string): boolean => {
      const flat = squash(body)
      return (
        flat.includes(squash('vec4 v = texture(coverTex, uv).x * texture(channelTex, uv);')) &&
        flat.includes(
          squash('slbPair(mC, slbMask(coverTex, tap)) * (texture(coverTex, tap).x * texture(channelTex, tap) - v)'),
        ) &&
        !flat.includes('slbCover(') &&
        countOccurrences(flat, 'texture(coverTex,') === 2 &&
        countOccurrences(flat, 'texture(channelTex,') === 2
      )
    }
    expect(isProductGather(productBody), 'slbProduct must gather the raw cover × raw channel product').toBe(true)
    // Tolerance witness: a fully re-flowed copy of the SAME body still passes.
    expect(
      isProductGather(productBody.replace(/ /g, '\n\t')),
      'a reflowed slbProduct body must not fail the guard',
    ).toBe(true)

    // The per-factor shape at the snippet scale: no separately blurred cover is
    // ever multiplied by a channel, and no two helper calls multiply.
    expect(countOccurrences(SHADERS, 'slbCover(coverTex, tap)')).toBe(0)
    const helperProduct = /slb\w+\s*\([^;]*?\)\s*\*\s*slb\w+\s*\(/g
    expect(SHADERS.match(helperProduct) ?? [], 'products of two helper calls').toHaveLength(0)

    // Fail-if-returned (a): a blurred tap cover inside the gather is rejected.
    const tapRewritten = productBody.replace(/texture\(\s*coverTex\s*,\s*tap\s*\)\.x/, 'slbCover(coverTex, tap)')
    expect(tapRewritten, 'probe substitution did not land: tap cover').not.toBe(productBody)
    expect(isProductGather(tapRewritten), 'blur(a0)·channel0 returned in the tap term (D-05 regression)').toBe(false)

    // Fail-if-returned (b): a blurred centre cover in the raw product is rejected.
    const centreRewritten = productBody.replace(
      /vec4\s+v\s*=\s*texture\(\s*coverTex\s*,\s*uv\s*\)\.x\s*\*\s*texture\(\s*channelTex\s*,\s*uv\s*\);/,
      'vec4 v = slbCover(coverTex, uv) * texture(channelTex, uv);',
    )
    expect(centreRewritten, 'probe substitution did not land: centre cover').not.toBe(productBody)
    expect(isProductGather(centreRewritten), 'blur(a0)·channel0 returned in the centre term (D-05 regression)').toBe(false)

    // Fail-if-returned (c): a helper-call product injected into the snippet is
    // detected by the snippet-scale scan, which the shipped source passes empty.
    const injected = `${SHADERS}\nvoid slbProbe(){ float x = slbCover(coverTex, uv) * slbCover(coverTex, uv); }`
    expect(injected, 'probe injection did not land').not.toBe(SHADERS)
    expect(injected.match(helperProduct) ?? [], 'injected helper product detected').not.toHaveLength(0)

    // Why it matters (the D-05 mass erosion, measured −9.9 % on the rejected
    // form): weight w = 1/16; centre cover 1 / channel 0, tap cover 0 /
    // channel 1. The commitment lives in the covariance — the product gather
    // exchanges exactly 0; the per-factor form manufactures w·(1 − w) = 15/256
    // out of nothing. The law conserves; the per-factor form does not.
    const w = 1 / 16
    const productExchange = (1 - w) * (1 * 0) + w * (0 * 1)
    const perFactor = ((1 - w) * 1 + w * 0) * ((1 - w) * 0 + w * 1)
    expect(productExchange, 'the product gather exchanges nothing').toBe(0)
    expect(perFactor, 'the per-factor form manufactures 15/256 mass').toBe(15 / 256)
  })
})

describe('the engine: gate, uniforms, calibration, expanded commit rect', () => {
  it('opens the layer on edgeFade OR edgeBlur with the guards intact', () => {
    const gate = sliceBetween(ENGINE, 'private layerStrokeActive(s: Stroke): boolean {', 'private ensureLayer()')
    expect(
      gate.includes(
        "return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())\n      && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);",
      ),
    ).toBe(true)
    // 261226-qeu: the Blend tool joins the brush on this gate (tool clause only).
    // quick 261228-moi: the photoPrint reveal joins too (Opacity ceiling).
    expect(
      gate.includes("&& (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);"),
    ).toBe(true)
    // The old single-amount form must not survive.
    expect(gate.includes('this.params.edgeFade > 0 && s.tool')).toBe(false)
  })

  it('binds the four blur uniforms and is called by the display and the three merges', () => {
    const bind = sliceBetween(ENGINE, 'private edgeBlurUniforms(p: Program) {', 'private layerBlend(')
    // The Edge law is suppressed while a motion stroke is live (261208-ize):
    // the motion mirror already carries the directional blur of the film.
    expect(
      bind.includes('gl.uniform1f(p.u.uBlurOn!, this.params.edgeBlur > 0 && !this.motionLayerActive() ? 1 : 0);'),
    ).toBe(true)
    expect(bind.includes('gl.uniform1f(p.u.uBlurRadius!, this.layerBlurRadius());')).toBe(true)
    // D-06: the reach is the 4..16 ramp — never falloff × 40.
    expect(
      bind.includes(
        'EDGE_BLUR_REACH_MIN + (EDGE_BLUR_REACH_MAX - EDGE_BLUR_REACH_MIN) * clamp(this.params.edgeBlurFalloff, 0, 1)',
      ),
    ).toBe(true)
    expect(bind.includes('* EDGE_BLUR_REACH_MAX);')).toBe(false)
    expect(bind.includes('gl.uniform2f(p.u.uBlurSheet!, this.dw, this.dh);')).toBe(true)
    expect(ENGINE.includes('return clamp(this.params.edgeBlur, 0, 1) * EDGE_BLUR_RADIUS_MAX;')).toBe(true)
    // ONE call per consumer: display + merge + cover + relief + Q2b's marker
    // law pass (the spill is marked exactly as the live display shows it).
    expect(countOccurrences(ENGINE, 'this.edgeBlurUniforms(')).toBe(5)
  })

  it('declares the D-06 reach ramp and the shipped radius', () => {
    const radius = /export const EDGE_BLUR_RADIUS_MAX = (\d+);/.exec(ENGINE)
    const reachMin = /export const EDGE_BLUR_REACH_MIN = (\d+);/.exec(ENGINE)
    const reachMax = /export const EDGE_BLUR_REACH_MAX = (\d+);/.exec(ENGINE)
    expect(radius, 'EDGE_BLUR_RADIUS_MAX declared').not.toBeNull()
    expect(reachMin, 'EDGE_BLUR_REACH_MIN declared').not.toBeNull()
    expect(reachMax, 'EDGE_BLUR_REACH_MAX declared').not.toBeNull()
    const radiusValue = Number(radius![1])
    const reachMinValue = Number(reachMin![1])
    const reachMaxValue = Number(reachMax![1])
    // The shipped values (D-06, artist live UAT 2026-11-29)…
    expect(radiusValue).toBe(24)
    expect(reachMinValue).toBe(4)
    expect(reachMaxValue).toBe(16)
    // …the radius inside its declared 16..32 retune band, and the reach a REAL
    // ramp: a positive floor (falloff 0 still softens the contour — the old
    // 0 floor read as no blur) strictly below a cap that is the D-06 16-texel
    // band (the old 40 ceiling saturated any brush narrower than ~80 px).
    expect(radiusValue).toBeGreaterThanOrEqual(16)
    expect(radiusValue).toBeLessThanOrEqual(32)
    expect(reachMinValue).toBeGreaterThan(0)
    expect(reachMinValue).toBeLessThan(reachMaxValue)
    expect(reachMaxValue).toBe(16)
  })

  it('grows the commit rect by the ceil\'d radius plus one, saved with wake false', () => {
    const body = sliceBetween(ENGINE, 'private commitLayer(s: Stroke) {', 'private bindLayerAlpha(')
    // The rect grows by the LARGER of the Edge radius and the motion reach
    // (261208-ize: the directional blur's taps must be in the undo snapshot).
    expect(
      body.includes('const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;'),
    ).toBe(true)
    expect(body.includes('x0: Math.max(0, rect.x0 - grow),')).toBe(true)
    expect(body.includes('y0: Math.max(0, rect.y0 - grow),')).toBe(true)
    expect(body.includes('x1: Math.min(this.dw, rect.x1 + grow),')).toBe(true)
    expect(body.includes('y1: Math.min(this.dh, rect.y1 + grow),')).toBe(true)
    // The spill tiles are protected BEFORE the merge, with the sim asleep.
    expect(body.indexOf('this.touch(expanded, false);')).toBeGreaterThan(body.indexOf('const expanded = {'))
    expect(body.indexOf('this.mergeStrokeLayer(expanded);')).toBeGreaterThan(
      body.indexOf('this.touch(expanded, false);'),
    )
    expect(countOccurrences(body, 'this.mergeStrokeLayer(expanded);')).toBe(1)
    // The unexpanded call site is gone — never two write paths.
    expect(countOccurrences(ENGINE, 'this.mergeStrokeLayer(rect);')).toBe(0)
  })
})

describe('the data surface: two canonical keys, two medium keys, two acrylic rows', () => {
  it('maps both canonical globals through /100 with the shipped defaults', () => {
    expect(PARAMS_SOURCE.includes('edgeBlur: clamp01(num(p.edgeBlur, d.edgeBlur) / 100),')).toBe(true)
    expect(PARAMS_SOURCE.includes('edgeBlurFalloff: clamp01(num(p.edgeBlurFalloff, d.edgeBlurFalloff) / 100),')).toBe(true)
  })

  it('adds both keys to the twenty-key medium record', () => {
    expect(MEDIUMS_SOURCE.includes('edgeBlur: 0,')).toBe(true)
    expect(MEDIUMS_SOURCE.includes('edgeBlurFalloff: 50,')).toBe(true)
    expect(MEDIUMS_SOURCE.includes('edgeBlur: DEFAULT_CANONICAL_PARAMS.edgeBlur,')).toBe(true)
    expect(MEDIUMS_SOURCE.includes('edgeBlurFalloff: DEFAULT_CANONICAL_PARAMS.edgeBlurFalloff,')).toBe(true)
  })

  it('declares exactly the two acrylic-only rows with their exact labels', () => {
    const table = sliceBetween(VISIBILITY_SOURCE, 'export const AQUARELLE_PARAM_ROWS', 'export function visibleAquarelleParamRows')
    expect(table.includes("key: 'edgeBlur',")).toBe(true)
    expect(table.includes("label: 'Edge blur',")).toBe(true)
    expect(table.includes("key: 'edgeBlurFalloff',")).toBe(true)
    expect(table.includes("label: 'Edge blur falloff',")).toBe(true)
    // Acrylic-only scope: both rows sit in the paint group on BRISTLE_MEDIA.
    expect(table.includes("label: 'Edge blur', group: 'paint', paint: BRISTLE_MEDIA")).toBe(true)
    const falloffRow = sliceBetween(table, "key: 'edgeBlurFalloff',", '}),')
    expect(falloffRow.includes("group: 'paint',")).toBe(true)
    expect(falloffRow.includes('paint: BRISTLE_MEDIA,')).toBe(true)
  })
})
