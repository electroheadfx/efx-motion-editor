// ============================================================
//  volume.test.ts — quick 261129-ip7: the gouache Volume cross-section.
//
//  ONE brush-level profile, never a second texture:
//
//      u       = clamp(|across| / uVolumeAnchor, 0, 1)   // visual edge = BRISTLE_LAYER_EDGE
//      e       = 2^(2b - 1)                              // the ONE edgeFalloffExponent map, 50 skipped
//      shape   = u^e
//      profile = 1 + uVolume·(1 - shape)                 // exactly 1 at the edge, 1 + uVolume at the centre
//
//  The law lives in the SHARED gather body (both variants), because the four
//  consumer programs are shared text that call it; its identity is the
//  helper's amplitude guard. Laws pinned here:
//   1. `volumeProfile` and its three uniforms are declared in BOTH the
//      extended and the neutral gather; the extended-only float set stays
//      exactly the five feather law names (featherNoise.test.ts).
//   2. The profile reuses the ONE 2^(2b−1) exponent map and skips pow at 50.
//   3. The gather's film arm scales ONLY g.cA / g.cB — never g.coverage,
//      g.alpha or filmFade (the cover is the base-replacement weight), so the
//      footprint and the one-lerp are untouched.
//   4. The deposit's scattering S rides the SAME profile (K/S = the hue) and
//      the attenuation-union carry `oA = cA * a;` is unchanged.
//   5. Relief thickness rides the SAME dome; the signed uAmount is untouched.
//   6. The engine carries the pair (Params + DEFAULT_PARAMS 0 / 0.5), folds
//      BRISTLE_VOLUME_GAIN into the bind, anchors at BRISTLE_LAYER_EDGE, and
//      gates the extended program on `volume > 0` ONLY — a falloff change
//      alone must never compile it.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as bristleModule from './bristles'
import { BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL } from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')

const BRISTLE_VOLUME_GAIN = (bristleModule as unknown as { BRISTLE_VOLUME_GAIN?: number })
  .BRISTLE_VOLUME_GAIN

/** Slice between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

const VARIANTS = [
  ['extended', BRISTLE_GATHER],
  ['neutral', BRISTLE_GATHER_NEUTRAL],
] as const

describe('the Volume cross-section in the SHARED gather body', () => {
  it('declares volumeProfile and its three uniforms in BOTH variants', () => {
    for (const [name, source] of VARIANTS) {
      expect(source, `${name} declares the helper`).toContain('float volumeProfile(float lateral){')
      expect(source, `${name} declares uVolume`).toContain('uniform float uVolume;')
      expect(source, `${name} declares uVolumeFalloff`).toContain('uniform float uVolumeFalloff;')
      expect(source, `${name} declares uVolumeAnchor`).toContain('uniform float uVolumeAnchor;')
    }
  })

  it('returns exactly 1.0 at Volume 0 (the amplitude guard is the identity)', () => {
    for (const [name, source] of VARIANTS) {
      expect(source, `${name} skips the lift`).toContain('if (uVolume <= 0.0) return 1.0;')
    }
  })

  it('normalises by the visual-edge anchor and reuses the ONE 2^(2b-1) shape map', () => {
    const profile = sliceBetween(BRISTLE_GATHER, 'float volumeProfile(float lateral){', '\n}')
    expect(profile).toContain('float u = clamp(lateral / uVolumeAnchor, 0.0, 1.0);')
    // The ONE exponent map — the tested twin edgeFalloffExponent's form.
    expect(profile).toContain('if (uVolumeFalloff != 0.5) shape = pow(u, exp2(2.0 * uVolumeFalloff - 1.0));')
    expect(profile).toContain('return 1.0 + uVolume * (1.0 - shape);')
  })

  it('declares BRISTLE_VOLUME_GAIN = 1 (core x2 at Volume 100)', () => {
    expect(BRISTLE_VOLUME_GAIN).toBe(1)
  })
})

describe('the film arm — density only, never the cover', () => {
  it('scales ONLY g.cA / g.cB and sits after the fiber block, before the value arm', () => {
    const gather = sliceBetween(BRISTLE_GATHER, 'Gathered gatherBristle(vec2 uv){', '\n  return g;\n}')
    const arm = 'float volume = volumeProfile(lateral);\n  g.cA *= volume;\n  g.cB *= volume;'
    expect(gather).toContain(arm)
    // Order: fiber film block -> volume arm -> value arm.
    expect(gather.indexOf('g.cA *= fiber;')).toBeGreaterThan(-1)
    expect(gather.indexOf('g.cA *= fiber;')).toBeLessThan(gather.indexOf(arm))
    expect(gather.indexOf(arm)).toBeLessThan(gather.indexOf('g.cA -= uLevelA * valueLevel;'))
  })

  it('never scales the cover, the alpha or the film fade', () => {
    for (const [name, source] of VARIANTS) {
      expect(source, `${name}: no coverage scale`).not.toContain('g.coverage *= volume')
      expect(source, `${name}: no alpha scale`).not.toContain('g.alpha *= volume')
      expect(source, `${name}: no filmFade scale`).not.toContain('filmFade *= volume')
    }
  })
})

describe('the deposit S and the relief thickness ride the same profile', () => {
  it("recomputes the profile from q.x and multiplies ONLY the scattering term", () => {
    const deposit = sliceBetween(
      SHADERS_SOURCE,
      'export const bristleDepositFS',
      'export const bristleCoverFS',
    )
    expect(deposit).toContain('float volume = volumeProfile(abs(q.x));')
    // The attenuation-union carry is unchanged: the cover weight `a` is
    // never scaled by the profile.
    expect(deposit).toContain('oA = cA * a;')
    expect(deposit).not.toContain('oA = cA * a * volume;')
    // The scattering S rides the SAME film factor (K/S is the hue).
    expect(deposit).toContain(
      'oB = vec4(cB * a, uScatter * a * fiberLane(g.nearest, uAlongPx + q.y * uHalfWidthPx) * volume);',
    )
  })

  it('writes relief thickness as uAmount * a * volume (the signed amount untouched)', () => {
    const relief = sliceBetween(
      SHADERS_SOURCE,
      'export const bristleReliefFS',
      '64-24 (D-24) — THE TOUCH STAMP',
    )
    expect(relief).toContain('float volume = volumeProfile(abs(q.x));')
    expect(relief).toContain('o0 = vec4(uAmount * a * volume);')
    expect(relief).toContain('uniform float uAmount;')
  })
})

describe('the engine surface — Params, defaults, binds, the permutation gate', () => {
  it('carries the volume pair on Params and DEFAULT_PARAMS (0 / 0.5)', () => {
    const params = sliceBetween(ENGINE_SOURCE, 'export interface Params {', 'export const DEFAULT_PARAMS')
    expect(params).toContain('volume: number;')
    expect(params).toContain('volumeFalloff: number;')
    const defaults = sliceBetween(ENGINE_SOURCE, 'export const DEFAULT_PARAMS', '\n};')
    expect(defaults).toContain('volume: 0,')
    expect(defaults).toContain('volumeFalloff: 0.5,')
  })

  it('imports BRISTLE_VOLUME_GAIN and folds the gain into the clamped bind', () => {
    expect(ENGINE_SOURCE).toContain('BRISTLE_VOLUME_GAIN,')
    expect(ENGINE_SOURCE).toContain(
      'gl.uniform1f(p.u.uVolume!, clamp(this.params.volume, 0, 1) * BRISTLE_VOLUME_GAIN);',
    )
    expect(ENGINE_SOURCE).toContain(
      'gl.uniform1f(p.u.uVolumeFalloff!, clamp(this.params.volumeFalloff, 0, 1));',
    )
    // The visual-edge anchor is the ONE Edge-transparency constant.
    expect(ENGINE_SOURCE).toContain('gl.uniform1f(p.u.uVolumeAnchor!, BRISTLE_LAYER_EDGE);')
  })

  it('gates the extended program on volume > 0 and NEVER on volumeFalloff', () => {
    const gate = sliceBetween(
      ENGINE_SOURCE,
      'private featherLawActive(): boolean {',
      '\n  }',
    )
    expect(gate).toContain('this.params.volume > 0')
    // Volume falloff alone leaves the profile at exactly 1.0: consulting it
    // here would compile the extended variant for an inert change.
    expect(gate).not.toContain('volumeFalloff')
  })
})
