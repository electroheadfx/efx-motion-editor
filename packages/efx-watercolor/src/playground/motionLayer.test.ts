// ============================================================
//  motionLayer.test.ts — quick 261208-ize: THE REAL DIRECTIONAL BLUR
//  (round 4 correction: THE PURE CONVOLUTION).
//
//  The artist's definition (round 2 verdict, verbatim): "do you know
//  vector blur (called in video motion blur)?" — a blur of the PAINT,
//  never a resample of a mask or coverage field. Round 4 (2026-12-08):
//  a directional blur must REPLACE the film with its directional
//  convolution — each glyph's ink integrates into a continuous streak
//  and the source structure disappears into it (the artist's Photoshop
//  reference). The round-3 union max(raw, blurred) and the round-2
//  mask-confined min pair are DEAD: both preserved the source structure
//  and blocked the ink from spreading.
//
//    While a Solid Bristle stroke with the Motion row > 0 is live, the
//    engine keeps the stroke in its transient stroke layer (the
//    Edge/Opacity machinery) and maintains a BLUR MIRROR: two passes
//    convolve the layer's raw film (cover, ink pair, thickness, surface
//    law) along the per-texel travel direction each dab writes from
//    tipStrokeAngle. The live display and the stroke-end commit bind
//    the SAME mirror targets, so live = committed by construction.
//
//  Laws pinned here (source-scan — vitest has no WebGL2; the rendered
//  proof lives in the medium-engine harness's identity/difference
//  gates and the artist's four-direction sheet):
//   1. ONE snippet STROKE_LAYER_MOTION (defined once, interpolated by
//      the two mirror programs only); the merge/display shader SOURCES
//      carry no mlb identifier.
//   2. The kernel: 17 symmetric taps at q = i/8 − 1 in [-1, 1] with
//      triangle weights (1 − |q|) along the stored per-texel travel
//      vector, sampled as a PURE weighted average — cover and
//      (cover·channel) at uv + q·reach·dirUV; out-of-sheet taps drop
//      and the divisor is the weights actually used (Σw_used), so the
//      film's mass is conserved at the borders. No max(raw, …) union,
//      no mask-confined min pair, no centre-anchored delta form.
//   3. Three programs: the dir write (RG16F per-texel travel vector),
//      the film mirror (blurred cover / normalised relief / normalised
//      law), the ink mirror (normalised blurred products).
//   4. The engine: the motion gate (every bristle response, row > 0), the
//      reach in document texels (dose × SOLID_MOTION_REACH_RADII × the
//      first-dab radius through dh), the lifecycle fields, the
//      ensure/begin/refresh methods, and exactly the expected call
//      counts of the live gate.
//   5. ONE mirror for both consumers: the commit and the live display
//      bind the same targets; the commit rect grows by
//      max(edge radius, motion reach) + 1; edgeBlurUniforms suppresses
//      the Edge law while a motion stroke is live (the documented
//      carve-out).
//   6. The row is the only knob: SOLID_MOTION_REACH_RADII = 1.5, the
//      band ceiling stays 1000, and the retired "seven MAX" mask prose
//      and seven-tap chain are gone from the source (not just
//      unpinned) — never a mask resample, never an exposure union.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  displayLayerFS,
  strokeLayerCoverFS,
  strokeLayerDirFS,
  strokeLayerMarkerFS,
  strokeLayerMergeFS,
  strokeLayerMotionFilmFS,
  strokeLayerMotionInkFS,
  strokeLayerReliefFS,
} from './shaders'
import { SOLID_MOTION_REACH_RADII, SOLID_TIP_MOTION_BLUR_MAX } from './bristles'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const BRISTLES_SOURCE = readFileSync(resolve(HERE, 'bristles.ts'), 'utf8')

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

describe('the motion snippet: ONE kernel, two mirror consumers', () => {
  it('defines STROKE_LAYER_MOTION exactly once and interpolates it exactly twice', () => {
    expect(countOccurrences(SHADERS, 'export const STROKE_LAYER_MOTION = ')).toBe(1)
    expect(countOccurrences(SHADERS, '${STROKE_LAYER_MOTION}')).toBe(2)
    for (const [name, src] of [
      ['strokeLayerMotionFilmFS', strokeLayerMotionFilmFS],
      ['strokeLayerMotionInkFS', strokeLayerMotionInkFS],
    ] as const) {
      for (const helper of [
        'float mlbField(sampler2D fieldTex, vec2 uv)',
        'float mlbFieldY(sampler2D fieldTex, vec2 uv)',
        'vec4 mlbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv)',
      ]) {
        expect(src.includes(helper), `${name} lacks ${helper}`).toBe(true)
      }
      // Round 4: the union's confining helpers are DEAD — neither program
      // may carry a rim mask or a pair weight (they preserved the source
      // glyph structure and blocked the ink from spreading).
      expect(src.includes('mlbMask'), `${name} must not carry mlbMask`).toBe(false)
      expect(src.includes('mlbPair'), `${name} must not carry mlbPair`).toBe(false)
    }
    // The consumers' SOURCE never changes: no mlb identifier reaches the
    // merge or the live display. They only change WHICH textures they bind.
    const consumers: Array<[string, string]> = [
      ['displayLayerFS', displayLayerFS],
      ['strokeLayerMergeFS', strokeLayerMergeFS],
      ['strokeLayerCoverFS', strokeLayerCoverFS],
      ['strokeLayerReliefFS', strokeLayerReliefFS],
      ['strokeLayerMarkerFS', strokeLayerMarkerFS],
    ]
    for (const [name, src] of consumers) {
      expect(src.includes('mlb'), `${name} must not carry mlb`).toBe(false)
    }
  })

  it('the kernel: 17 triangle-weighted taps, a pure normalised average', () => {
    expect(countOccurrences(SHADERS, 'for (int i = 0; i < 17; i++){')).toBe(3)
    expect(countOccurrences(SHADERS, 'float q = float(i) * 0.125 - 1.0;')).toBe(3)
    expect(countOccurrences(SHADERS, 'float w = 1.0 - abs(q);')).toBe(3)
    // The 4-space indent keeps this off the emboss pass's `gsum += w * `.
    expect(countOccurrences(SHADERS, '\n    sum += w * ')).toBe(3)
    expect(countOccurrences(SHADERS, 'wsum += w;')).toBe(3)
    expect(countOccurrences(SHADERS, 'float wsum = 0.0;')).toBe(3)
    // The border law: out-of-sheet taps DROP and the divisor is the
    // weights actually used (Σw_used) — the film's mass is conserved.
    expect(countOccurrences(SHADERS, 'return wsum > 1e-6 ? sum / wsum : v;')).toBe(3)
    expect(countOccurrences(SHADERS, 'vec2 tap = uv + step1 * q;')).toBe(3)
    expect(countOccurrences(SHADERS, 'vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);')).toBe(3)
    expect(countOccurrences(SHADERS, 'uniform float uMlbOn;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform float uMlbReach;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform vec2 uMlbSheet;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform sampler2D uMlbDir;')).toBe(1)
    // Neutral by branch: both gathers return their raw sample.
    expect(countOccurrences(SHADERS, 'if (uMlbOn <= 0.0)')).toBe(3)
    // The retired forms may never return in either kernel [EXPECT==0]:
    // the mean pair, the mask-confined min pair, the rim mask, and the
    // centre-anchored delta form of the round-3 composition.
    expect(countOccurrences(SHADERS, '0.5 * (mC + mT)')).toBe(0)
    expect(countOccurrences(SHADERS, 'mlbPair')).toBe(0)
    expect(countOccurrences(SHADERS, 'mlbMask')).toBe(0)
    expect(countOccurrences(SHADERS, '(texture(fieldTex, tap).x - v)')).toBe(0)
  })

  it('the mirror programs: pure blur, products normalised by the blurred cover', () => {
    for (const token of [
      'float coverB = mlbField(uCoverR, uv);',
      'float replaceB = mlbFieldY(uCoverR, uv);',
      'float inv = coverB > 1e-4 ? 1.0 / coverB : 0.0;',
      'o0 = vec4(coverB, replaceB, 0.0, 0.0);',
      'o1 = vec4(mlbProduct(uReliefR, uCoverR, uv).x * inv, 0.0, 0.0, 0.0);',
      'o2 = vec4(mlbProduct(uLawR, uCoverR, uv).x * inv, 0.0, 0.0, 0.0);',
    ]) {
      expect(strokeLayerMotionFilmFS.includes(token), `film mirror lacks ${token}`).toBe(true)
    }
    for (const token of [
      'uniform sampler2D uCoverB;',
      'float coverB = texture(uCoverB, uv).x;',
      'o0 = mlbProduct(uInkAR, uCoverR, uv) * inv;',
      'o1 = mlbProduct(uInkBR, uCoverR, uv) * inv;',
    ]) {
      expect(strokeLayerMotionInkFS.includes(token), `ink mirror lacks ${token}`).toBe(true)
    }
    expect(strokeLayerDirFS.includes('o0 = vec4(uDirVec, 0.0, 0.0);')).toBe(true)
  })

  it('the convolution REPLACES the film: no union, no mask pair, no delta form', () => {
    // [HEAD=1 EXPECT==0] — the round-3 union was cover = max(raw, blurred)
    // with every product max'd BEFORE the divide: the mirror could never be
    // lighter than the raw film, which preserved the source glyph structure
    // and blocked the ink from spreading. The cover is now a plain weighted
    // average.
    expect(countOccurrences(SHADERS, 'max(rawCover')).toBe(0)
    expect(countOccurrences(SHADERS, 'coverU')).toBe(0)
    // The law channel is the product treatment, never a raw-field union.
    expect(countOccurrences(SHADERS, 'max(texture(uLawR')).toBe(0)
    // Neither mirror program carries ANY max() of a raw sample — the only
    // max( in the snippet is the sheet-size guard (max(uMlbSheet, …)).
    expect(strokeLayerMotionFilmFS.includes('max(rawCover')).toBe(false)
    expect(strokeLayerMotionInkFS.includes('max(rawCover')).toBe(false)
    expect(strokeLayerMotionFilmFS.includes('max(texture(uLawR')).toBe(false)
  })
})

describe('the engine: gate, reach, lifecycle and the shared mirror', () => {
  it('adds the motion arm to the layer gate and reads the row live', () => {
    const gate = sliceBetween(ENGINE, 'private layerStrokeActive(s: Stroke): boolean {', 'private ensureLayer()')
    expect(
      gate.includes(
        'return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())\n      && (s.tool === \'brush\' || s.tool === \'blender\' || s.tool === \'photoPrint\') && isBristleResponse(this.brush);',
      ),
    ).toBe(true)
    const active = sliceBetween(ENGINE, 'private motionLayerActive()', 'private mlbReachTexels()')
    // quick 261209-hck: the Motion row is live for every SURFACE bristle
    // response (Pen 1B is excluded by artist decision 2026-12-09) — the
    // surface set gates it, not Solid Bristle alone; 0 stays off.
    expect(
      active.includes(
        'return isSurfaceBristleResponse(this.brush) && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;',
      ),
    ).toBe(true)
    const reach = sliceBetween(ENGINE, 'private mlbReachTexels()', 'private ensureMotionMirror()')
    expect(reach.includes('if (!this.motionLayerActive() || this.mlbStrokeRadius <= 0) return 0;')).toBe(true)
    expect(
      reach.includes(
        'return (clamp(this.solidTuning.tipMotionBlur, 0, 1000) / 1000) * SOLID_MOTION_REACH_RADII * this.mlbStrokeRadius * this.dh;',
      ),
    ).toBe(true)
    // The reach is exactly 0 when the motion arm is off — every rect and
    // bind stays the shipped one at Motion 0.
    expect(reach.includes('if (!this.motionLayerActive()')).toBe(true)
  })

  it('declares the mirror fields, allocate/begin/refresh, and the live call counts', () => {
    for (const field of [
      'private layerDir: Target | null = null;',
      'private motionInk: DoubleTarget | null = null;',
      'private motionFilm: Target | null = null;',
      'private motionMirrorStroke: Stroke | null = null;',
      'private motionMirrorDirty: Rect | null = null;',
      'private motionMirrorFull = false;',
      'private motionMirrorFresh = false;',
      'private motionMirrorReach = -1;',
      'private mlbStrokeRadius = 0;',
    ]) {
      expect(ENGINE.includes(field), `missing field: ${field}`).toBe(true)
    }
    const ensure = sliceBetween(ENGINE, 'private ensureMotionMirror()', 'private beginMotionMirror()')
    expect(ensure.includes('this.layerDir = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);')).toBe(true)
    expect(
      ensure.includes('this.motionInk = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);'),
    ).toBe(true)
    expect(
      ensure.includes('this.motionFilm = g.target(this.dw, this.dh, [HALF_FLOAT_RG, HALF_FLOAT_R, HALF_FLOAT_R], gl.LINEAR);'),
    ).toBe(true)
    const begin = sliceBetween(ENGINE, 'private beginMotionMirror()', 'private refreshMotionMirror()')
    for (const token of [
      'if (this.motionMirrorStroke === this.layerStroke) return;',
      'g.clearTarget(this.layerDir!);',
      'g.clearTarget(this.motionInk!.read);',
      'g.clearTarget(this.motionInk!.write);',
      'g.clearTarget(this.motionFilm!);',
      'this.motionMirrorFull = true;',
    ]) {
      expect(begin.includes(token), `beginMotionMirror lacks ${token}`).toBe(true)
    }
    const refresh = sliceBetween(ENGINE, 'private refreshMotionMirror()', 'private layerStrokeActive(')
    for (const token of [
      'if (this.motionMirrorFresh && this.motionMirrorReach === reach) return;',
      'this.motionMirrorFull || this.motionMirrorReach !== reach || this.motionMirrorDirty === null',
      'gl.uniform1f(f.u.uMlbOn!, 1);',
      'g.draw(this.motionFilm!, region);',
      'g.draw(this.motionInk!.read, region);',
      'this.motionMirrorFresh = true;',
    ]) {
      expect(refresh.includes(token), `refreshMotionMirror lacks ${token}`).toBe(true)
    }
    // The live gate's call sites: the gate, the reach, the refresh guard,
    // edgeBlurUniforms, the merge, the display and the dir write — never more.
    // 261222-fhh Law 2 adds the shared relief bind and the live relief
    // refresh (one gate read and one refresh call each).
    expect(countOccurrences(ENGINE, 'this.motionLayerActive()')).toBe(9)
    expect(countOccurrences(ENGINE, 'this.refreshMotionMirror()')).toBe(3)
    expect(countOccurrences(ENGINE, 'this.beginMotionMirror()')).toBe(2)
  })

  it('the commit and the live display bind ONE mirror (live = committed)', () => {
    // One ternary family per consumer, exactly once each. 261222-fhh Law 2:
    // the shared relief bind and the live relief refresh each carry the same
    // ternary family (three occurrences total).
    expect(countOccurrences(ENGINE, 'const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;')).toBe(3)
    expect(countOccurrences(ENGINE, 'const motion = layerLive && this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;')).toBe(1)
    for (const bind of [
      'motion ? this.motionInk!.read.tex[0]! : this.layerInk!.read.tex[0]!',
      'motion ? this.motionInk!.read.tex[1]! : this.layerInk!.read.tex[1]!',
      'motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!',
    ]) {
      expect(ENGINE.includes(bind), `missing merge bind: ${bind}`).toBe(true)
    }
    // 2 merge binds + 2 display binds share the ink ternary shape.
    expect(countOccurrences(ENGINE, 'motion ? this.motionInk!.read.tex')).toBe(4)
    expect(countOccurrences(ENGINE, 'motion ? this.motionFilm!.tex[0]!')).toBe(3)
    expect(countOccurrences(ENGINE, 'motion ? this.motionFilm!.tex[1]!')).toBe(1)
    expect(countOccurrences(ENGINE, 'motion ? this.motionFilm!.tex[2]!')).toBe(1)
    for (const bind of [
      'g.bindTex(10, motion ? this.motionInk!.read.tex[0] : this.layerInk!.read.tex[0])',
      'g.bindTex(11, motion ? this.motionInk!.read.tex[1] : this.layerInk!.read.tex[1])',
      'g.bindTex(12, motion ? this.motionFilm!.tex[0] : this.layerFilm!.tex[0])',
      'g.bindTex(13, motion ? this.motionFilm!.tex[1] : this.layerRelief!.tex[0])',
      'g.bindTex(15, motion ? this.motionFilm!.tex[2] : this.layerFilm!.tex[2])',
    ]) {
      expect(ENGINE.includes(bind), `missing display bind: ${bind}`).toBe(true)
    }
    // The commit rect grows by the larger of the Edge radius and the motion
    // reach; the Edge law is suppressed while the motion mirror is live.
    expect(ENGINE.includes('const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;')).toBe(true)
    expect(ENGINE.includes('gl.uniform1f(p.u.uBlurOn!, this.params.edgeBlur > 0 && !this.motionLayerActive() ? 1 : 0);')).toBe(true)
    // The dir write: the per-dab LOCAL TANGENT over the grown dab rect.
    for (const token of [
      'gl.uniform2f(q.u.uDirVec!, Math.cos(this.tipStrokeAngle), Math.sin(this.tipStrokeAngle));',
      'if (this.mlbStrokeRadius <= 0) this.mlbStrokeRadius = r;',
      'this.motionMirrorDirty === null ? dirty : union(this.motionMirrorDirty, dirty)',
    ]) {
      expect(ENGINE.includes(token), `dir write lacks ${token}`).toBe(true)
    }
  })

  it('the row is the only knob: constants and the retired prose', () => {
    expect(SOLID_MOTION_REACH_RADII).toBe(1.5)
    expect(SOLID_MOTION_REACH_RADII).toBeGreaterThan(0)
    expect(SOLID_TIP_MOTION_BLUR_MAX).toBe(1000)
    // The retired seven-tap mask law: prose AND chain are gone from the
    // source, not just unpinned [HEAD=1 EXPECT==0].
    expect(countOccurrences(BRISTLES_SOURCE, 'seven MAX')).toBe(0)
    expect(countOccurrences(SHADERS, 'max(max(\n      tipTap')).toBe(0)
  })
})
