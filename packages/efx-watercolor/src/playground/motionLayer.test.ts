// ============================================================
//  motionLayer.test.ts — quick 261208-ize: THE REAL DIRECTIONAL BLUR.
//
//  The artist's definition (round 2 verdict, verbatim): "do you know
//  vector blur (called in video motion blur)?" — a blur of the PAINT,
//  never a resample of a mask or coverage field. This quick delivers
//  exactly one law:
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
//   2. The kernel: 9 symmetric taps along ±dir at quarter steps with
//      triangle weights (1 − |q|), q = i/4 − 1, fixed divisor 4 (a
//      convex mix; the centre never fades), the Edge law's own
//      cover-derived rim mask and mask-confined min pair, the raw
//      product blurred BEFORE the pair weight (D-05). uMlbOn 0 is the
//      neutral branch in all three helpers.
//   2b. THE NO-FADE UNION (the artist's standing law, 2026-12-08:
//      "never fades the trace to nothing"): the mirror is the
//      component-wise union of the raw and blurred film — cover
//      max(raw, blurred), every product max(raw product, blurred
//      product) before the /cover divide — so the committed film can
//      never be lighter than the raw layer at any texel; the blur only
//      EXTENDS the mark, it never dilutes it.
//   3. Three programs: the dir write (RG16F per-texel travel vector),
//      the film mirror (unioned cover / normalised relief / unioned
//      law), the ink mirror (unioned products normalised by the
//      unioned cover).
//   4. The engine: the motion gate (Solid Bristle only, row > 0), the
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
        'float mlbMask(sampler2D coverTex, vec2 uv)',
        'float mlbPair(float mC, float mT)',
        'float mlbField(sampler2D fieldTex, sampler2D coverTex, vec2 uv)',
        'vec4 mlbProduct(sampler2D channelTex, sampler2D coverTex, vec2 uv)',
      ]) {
        expect(src.includes(helper), `${name} lacks ${helper}`).toBe(true)
      }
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

  it('the kernel: symmetric triangle-weighted taps along the stored direction', () => {
    expect(countOccurrences(SHADERS, 'for (int i = 0; i < 9; i++){')).toBe(2)
    expect(countOccurrences(SHADERS, 'float q = float(i) * 0.25 - 1.0;')).toBe(2)
    expect(countOccurrences(SHADERS, '(1.0 - abs(q))')).toBe(2)
    expect(countOccurrences(SHADERS, 'sum * 0.25')).toBe(2)
    expect(countOccurrences(SHADERS, 'vec2 tap = uv + step1 * q;')).toBe(2)
    expect(countOccurrences(SHADERS, 'vec2 dir = dot(dv, dv) > 1e-8 ? normalize(dv) : vec2(0.0);')).toBe(2)
    expect(countOccurrences(SHADERS, 'uniform float uMlbOn;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform float uMlbReach;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform vec2 uMlbSheet;')).toBe(1)
    expect(countOccurrences(SHADERS, 'uniform sampler2D uMlbDir;')).toBe(1)
    // Neutral by branch: the mask and both gathers return their raw sample.
    expect(countOccurrences(SHADERS, 'if (uMlbOn <= 0.0)')).toBe(3)
    // The retired mean pair may not return in either kernel.
    expect(countOccurrences(SHADERS, '0.5 * (mC + mT)')).toBe(0)
  })

  it('the mirror programs: film normalise, ink normalise, one dir write', () => {
    for (const token of [
      'float rawCover = clamp(texture(uCoverR, uv).x, 0.0, 1.0);',
      'float coverU = clamp(max(rawCover, mlbField(uCoverR, uCoverR, uv)), 0.0, 1.0);',
      'o0 = vec4(coverU, 0.0, 0.0, 0.0);',
      'o1 = vec4(max(rawCover * texture(uReliefR, uv).x, mlbProduct(uReliefR, uCoverR, uv).x) * inv, 0.0, 0.0, 0.0);',
      'o2 = vec4(max(texture(uLawR, uv).x, mlbField(uLawR, uCoverR, uv)), 0.0, 0.0, 0.0);',
    ]) {
      expect(strokeLayerMotionFilmFS.includes(token), `film mirror lacks ${token}`).toBe(true)
    }
    for (const token of [
      'uniform sampler2D uCoverB;',
      'float rawCover = clamp(texture(uCoverR, uv).x, 0.0, 1.0);',
      'o0 = max(rawCover * texture(uInkAR, uv), mlbProduct(uInkAR, uCoverR, uv)) * inv;',
      'o1 = max(rawCover * texture(uInkBR, uv), mlbProduct(uInkBR, uCoverR, uv)) * inv;',
    ]) {
      expect(strokeLayerMotionInkFS.includes(token), `ink mirror lacks ${token}`).toBe(true)
    }
    expect(strokeLayerDirFS.includes('o0 = vec4(uDirVec, 0.0, 0.0);')).toBe(true)
  })

  it('the no-fade union: the mirror can never be lighter than the raw film', () => {
    // Cover = max(raw, blurred), clamped 0..1 — the committed cover never
    // drops below the raw layer's own cover at any texel.
    expect(
      strokeLayerMotionFilmFS.includes(
        'float coverU = clamp(max(rawCover, mlbField(uCoverR, uCoverR, uv)), 0.0, 1.0);',
      ),
    ).toBe(true)
    // The product union happens BEFORE the normalising divide: the stored
    // ink is max(a0·channel0, blur(a0·channel0)) / coverU, component-wise
    // and per attachment (the relief product shares the same max).
    expect(
      strokeLayerMotionInkFS.includes(
        'max(rawCover * texture(uInkAR, uv), mlbProduct(uInkAR, uCoverR, uv)) * inv',
      ),
    ).toBe(true)
    expect(
      strokeLayerMotionFilmFS.includes(
        'max(rawCover * texture(uReliefR, uv).x, mlbProduct(uReliefR, uCoverR, uv).x) * inv',
      ),
    ).toBe(true)
    // The law channel is a raw field: the same max(raw, blurred) union.
    expect(strokeLayerMotionFilmFS.includes('max(texture(uLawR, uv).x, mlbField(uLawR, uCoverR, uv))')).toBe(true)
    // The retired raw-only composition may never return [HEAD=1 EXPECT==0]:
    // the mirror stores the union now, not the plain blurred cover.
    expect(countOccurrences(SHADERS, 'float coverB = mlbField(')).toBe(0)
  })
})

describe('the engine: gate, reach, lifecycle and the shared mirror', () => {
  it('adds the motion arm to the layer gate and reads the row live', () => {
    const gate = sliceBetween(ENGINE, 'private layerStrokeActive(s: Stroke): boolean {', 'private ensureLayer()')
    expect(
      gate.includes(
        'return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())\n      && s.tool === \'brush\' && isBristleResponse(this.brush);',
      ),
    ).toBe(true)
    const active = sliceBetween(ENGINE, 'private motionLayerActive()', 'private mlbReachTexels()')
    expect(
      active.includes(
        "return this.brush.id === 'bristle-solid' && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;",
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
      ensure.includes('this.motionFilm = g.target(this.dw, this.dh, [HALF_FLOAT_R, HALF_FLOAT_R, HALF_FLOAT_R], gl.LINEAR);'),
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
    expect(countOccurrences(ENGINE, 'this.motionLayerActive()')).toBe(7)
    expect(countOccurrences(ENGINE, 'this.refreshMotionMirror()')).toBe(2)
    expect(countOccurrences(ENGINE, 'this.beginMotionMirror()')).toBe(2)
  })

  it('the commit and the live display bind ONE mirror (live = committed)', () => {
    // One ternary family per consumer, exactly once each.
    expect(countOccurrences(ENGINE, 'const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;')).toBe(1)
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
