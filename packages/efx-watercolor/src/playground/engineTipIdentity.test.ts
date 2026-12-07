// ============================================================
//  engineTipIdentity — the GPU tip cache and the lift brush
//  (quick-261115-oh9).
//
//  Two laws this file exists to keep from regressing, both invisible
//  to a unit test that never creates a WebGL context:
//
//   1. `tipTexture` caches the uploaded tip by `brushTipCacheKey`
//      (response id + texture id), NOT by `brush.id` alone. The bug
//      that motivated the quick: under the two-axis law `id` is the
//      RESPONSE, so a response-only key reused the first uploaded
//      tip forever — the reported "I can't change the texture, it
//      always the same".
//   2. `lift()` erases with `liftBrush` when the host bound one. A
//      pen's eraser end lifts while the Brush tool (and its textured
//      brush) is selected; without the override the live erase wore
//      the texture while the punch and the bake erased the response
//      tip.
//
//  The key law itself is pinned behaviourally in brushBridge.test.ts
//  (two textures on one response produce two different keys); this
//  file pins that the engine actually USES that key.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ENGINE_SOURCE = readFileSync(
  resolve(dirname(fileURLToPath(import.meta.url)), 'Engine.ts'),
  'utf8',
)

describe('GPU tip identity (quick-261115-oh9)', () => {
  it('tipTexture keys on brushTipCacheKey, never on the response id alone', () => {
    expect(ENGINE_SOURCE).toContain('const key = brushTipCacheKey(b)')
    expect(ENGINE_SOURCE).toContain('this.tipTextures.get(key)')
    expect(ENGINE_SOURCE).toContain('this.tipTextures.set(key, t)')
    // The inverted law: a bare `b.id` lookup is the bug this quick fixed.
    expect(ENGINE_SOURCE).not.toContain('this.tipTextures.get(b.id)')
  })

  it('forgetBrush drops every tip a response owns, not one key', () => {
    expect(ENGINE_SOURCE).toContain('key !== id && !key.startsWith(prefix)')
  })

  it('clearTipTextures exists for a mask replaced under an unchanged id (WR-02)', () => {
    // The cache keys on ids alone, but the registry can replace the BYTES
    // under an id. The host sweeps once per mask-registry generation.
    expect(ENGINE_SOURCE).toContain('clearTipTextures()')
    expect(ENGINE_SOURCE).toContain('for (const t of this.tipTextures.values()) this.gl.deleteTexture(t)')
    expect(ENGINE_SOURCE).toContain('this.tipTextures.clear()')
  })

  it('lift() prefers the host-bound liftBrush over the textured brush', () => {
    expect(ENGINE_SOURCE).toContain('const b = this.liftBrush ?? this.brush')
    expect(ENGINE_SOURCE).toContain('setLiftBrush(b: Brush | null)')
  })
})

describe('tip sampling quality and the rotation bind (quick 261116-inu / Task 10)', () => {
  it('mipmaps the 512 tip at the ONE texture-creation site and filters it trilinearly', () => {
    expect(ENGINE_SOURCE).toContain('gl.generateMipmap(gl.TEXTURE_2D)')
    expect(ENGINE_SOURCE).toContain(
      'gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)',
    )
    expect(ENGINE_SOURCE).toContain(
      'gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)',
    )
  })

  it('binds the stroke-anchored tip flag in the bristle gather, from the stroke brush', () => {
    // quick 261203-h8x: the tip law is a uniform branch, never a tip rebuild —
    // the flag is bound ONCE (the gather) and never enters brushTipCacheKey
    // (whose signature takes only `id` + `textureId`, so the exclusion is
    // structural; the tip bytes never change with the law).
    const bindings = ENGINE_SOURCE.split('uTipStrokeAnchored').length - 1
    expect(bindings, 'the ONE gather binding').toBe(1)
    expect(ENGINE_SOURCE).toContain(
      'gl.uniform1f(p.u.uTipStrokeAnchored!, this.brush.tipStrokeAnchored ? 1 : 0);',
    )
    // The thread regime's along stretch is bound beside it from the engine's
    // tuning bag (quick 261207-hnq moved the value out of a local constant's
    // literal — DEFAULT_SOLID_TUNING.alongStretch seeds it, the Medium panel
    // may move it); the same structural exclusion from brushTipCacheKey
    // applies (the value never enters the cache key).
    const stretchBindings = ENGINE_SOURCE.split('uTipAlongStretch').length - 1
    expect(stretchBindings, 'the ONE gather binding').toBe(1)
    expect(ENGINE_SOURCE).toContain(
      'gl.uniform1f(p.u.uTipAlongStretch!, this.solidTuning.alongStretch);',
    )
    // The tip's frame is the stroke's own direction, independent of the dab
    // angle; the footprint/emboss keep uAxis.
    const strokeAxisBindings = ENGINE_SOURCE.split('uTipStrokeAxis').length - 1
    expect(strokeAxisBindings, 'the ONE gather binding').toBe(1)
    expect(ENGINE_SOURCE).toContain(
      'gl.uniform2f(p.u.uTipStrokeAxis!, -Math.sin(this.tipStrokeAngle), Math.cos(this.tipStrokeAngle));',
    )
    // The curvature term is tip-only too: it cancels the per-dab across step
    // on curves, and its effect scales with the brush radius.
    const curvatureBindings = ENGINE_SOURCE.split('uTipCurvature').length - 1
    expect(curvatureBindings, 'the ONE gather binding').toBe(1)
    expect(ENGINE_SOURCE).toContain('gl.uniform1f(p.u.uTipCurvature!, this.tipCurvature);')
  })

  it('scopes the study sampler to the Solid Bristle crops (2026-12-07)', () => {
    // 1 = the family's stroke-anchored study crops; 0 = the shipped
    // dab-space footprint law for every other bound tip. One gather bind,
    // from the active brush.
    const selectorBindings = ENGINE_SOURCE.split('uTipStudyRibbon').length - 1
    expect(selectorBindings, 'the ONE gather binding').toBe(1)
    expect(ENGINE_SOURCE).toContain(
      "gl.uniform1f(p.u.uTipStudyRibbon!, this.brush.id === 'bristle-solid' && isStudyTipTexture(this.brush.textureId) ? 1 : 0);",
    )
  })

  it('binds the tiled non-study along repeat exactly once (261207-pan)', () => {
    // quick 261207-pan: the surface gather divides the pixel's travel arc by
    // the compile-time repeat (bristles.ts SOLID_TIP_SAMPLE_PX) — ONE gather
    // binding beside the tip-alpha pair, never the tuning bag. ENGINE_SOURCE
    // is the RAW text, so the Engine comment near the bind must not repeat
    // the token (the uTipStudyRibbon precedent).
    const bindings = ENGINE_SOURCE.split('uTipSamplePx').length - 1
    expect(bindings, 'the ONE gather binding').toBe(1)
    expect(ENGINE_SOURCE).toContain('gl.uniform1f(p.u.uTipSamplePx!, SOLID_TIP_SAMPLE_PX);')
  })

  it('binds uTipRotation in drawStamp, lift and the bristle gather from the brush degrees', () => {
    const bindings = ENGINE_SOURCE.split('uTipRotation').length - 1
    // Post-UAT 2026-11-19 (GAP-4): the bristle gather now samples a texture
    // tip in the same rotated tip space, so it binds the same uniform a third
    // time (bindGather — always from this.brush, the stroke's own).
    expect(bindings, 'stamp + lift + gather bindings').toBe(3)
    expect(ENGINE_SOURCE).toContain(
      'gl.uniform1f(p.u.uTipRotation, (b.textureRotation ?? 0) * DEG)',
    )
    expect(ENGINE_SOURCE).toContain(
      'gl.uniform1f(p.u.uTipRotation!, (this.brush.textureRotation ?? 0) * DEG);',
    )
  })
})
