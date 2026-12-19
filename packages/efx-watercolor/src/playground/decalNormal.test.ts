// ============================================================
//  decalNormal.test.ts — Phase 67 UAT (normal-detail mix): the
//  decal Normal map joins the emboss normal beside the Height
//  relief.
//
//  Family: source-scan on the existing setup (vitest has no WebGL2).
//  Laws pinned here:
//   1. shaders.ts exports decalNormalFS right after decalReliefFS: the
//      placement's doc-frame normal raster (RG = encoded xy, A = mask)
//      is weighted w = mask · opacity · depth and written with the
//      signed xy — the SRC_ALPHA / ONE_MINUS_SRC_ALPHA over-blend into
//      the RG16F target (depth 0 = exact neutral, D-26).
//   2. displaySource declares uDecalNormal / uDecalNormalOn beside the
//      light uniforms and the DECAL_NORMAL_GAIN constant (glslFloat of
//      decalRelief.ts) and the emboss normal adds the detail xy to the
//      Height-derived slope in BOTH arms, exact 0 at uDecalNormalOn 0.
//   3. Engine registers programs.decalNormal outside the pinned
//      twenty-three-program literal; depositDecalNormal guards
//      depth/opacity/dimensions, lazily allocates the RG16F document
//      target, row-flips the raster, blends and deletes the temp
//      texture; the sheet wipes and the document lifecycle reach the
//      target; drawDisplay binds uDecalNormal + uDecalNormalOn.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  decalNormalFS,
  displayFS,
  displayLayerFS,
  displaySurfaceFS,
  displaySurfaceLayerFS,
} from './shaders'
import { DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN } from './decalRelief'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')

function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

function shaderSource(name: string): string {
  const decl = SHADERS_SOURCE.indexOf(`export const ${name} = `)
  expect(decl, `shader ${name} not declared`).toBeGreaterThanOrEqual(0)
  const open = SHADERS_SOURCE.indexOf('`', decl)
  const close = SHADERS_SOURCE.indexOf('`;', open + 1)
  expect(open, `shader ${name} template literal not opened`).toBeGreaterThan(decl)
  expect(close, `shader ${name} template literal not closed`).toBeGreaterThan(open)
  return SHADERS_SOURCE.slice(open + 1, close)
}

describe('decalNormalFS (Phase 67 UAT)', () => {
  it('declares the doc-frame normal sampler and the weighted-mask output', () => {
    const source = shaderSource('decalNormalFS')
    expect(source).toContain('layout(location=0) out vec4 o0;')
    expect(source).toContain('uniform sampler2D uNormal;')
    expect(source).toContain('uniform float uDepth, uOpacity;')
    expect(source).toContain('vec4 t = texture(uNormal, vUv);')
    expect(source).toContain('float w = clamp(t.a * uOpacity * uDepth, 0.0, 1.0);')
    expect(source).toContain('o0 = vec4(t.rg * 2.0 - 1.0, 0.0, w);')
  })

  it('has one output location and no footprint or brush-tip uniforms', () => {
    const source = shaderSource('decalNormalFS')
    expect(source.match(/layout\(location=0\)/g) ?? []).toHaveLength(1)
    expect(source).not.toContain('layout(location=1)')
    expect(source).not.toContain('uTip')
    expect(source).not.toContain('uAmount')
  })

  it('exports decalNormalFS immediately after decalReliefFS and before advectVelocityFS', () => {
    expect(typeof decalNormalFS).toBe('string')
    const decl = SHADERS_SOURCE.indexOf('export const decalNormalFS = ')
    const relief = SHADERS_SOURCE.indexOf('export const decalReliefFS = ')
    const advect = SHADERS_SOURCE.indexOf('export const advectVelocityFS = ')
    expect(decl).toBeGreaterThan(relief)
    expect(decl).toBeLessThan(advect)
  })
})

function samplerNames(source: string): string[] {
  const names: string[] = []
  const re = /uniform\s+sampler2D\s+([^;]+);/g
  let match: RegExpExecArray | null
  while ((match = re.exec(source)) !== null) {
    for (const name of match[1]!.split(',')) names.push(name.trim())
  }
  return names.sort()
}

describe('displaySource decal normal detail (Phase 67 UAT)', () => {
  it('declares uDecalNormal / uDecalNormalOn and the interpolated gain constant', () => {
    // 67-UAT: the live-UAT calibration cut 1.0 → 0.35 (1.0 read as foil).
    // 67-UAT-2: the relief-depth default 0.5 halves every deposit, so the
    // gain doubles to 0.7 — the approved 0.35-at-1.0 crest glint returns.
    expect(DECAL_NORMAL_GAIN).toBe(0.7)
    expect(DECAL_SHADE_GAIN).toBe(8)
    // 67-UAT-2: the surface+layer display (live-only) omits the decal normal
    // sampler — it already spends the whole 16-unit budget (see the budget
    // test below); the other three variants carry it.
    for (const source of [displayFS, displayLayerFS, displaySurfaceFS]) {
      expect(source).toContain('uniform sampler2D uDecalNormal;')
    }
    expect(displaySurfaceLayerFS).not.toContain('uniform sampler2D uDecalNormal;')
    expect(displaySurfaceLayerFS).not.toContain('texture(uDecalNormal')
    for (const source of [displayFS, displayLayerFS, displaySurfaceFS, displaySurfaceLayerFS]) {
      expect(source).toContain('uniform float uDecalNormalOn;')
      expect(source).toContain('const float DECAL_NORMAL_GAIN = 0.7;')
      expect(source).toContain('const float DECAL_SHADE_GAIN = 8.0;')
    }
  })

  it('adds the detail xy to the Height-derived slope in every variant', () => {
    for (const source of [displayFS, displayLayerFS, displaySurfaceFS]) {
      expect(source).toContain(
        'vec2 dn = uDecalNormalOn > 0.5 ? texture(uDecalNormal, uv).rg * DECAL_NORMAL_GAIN : vec2(0.0);',
      )
      expect(source).toContain(
        'vec3 n = normalize(vec3((l - r) * uReliefBump + dn.x, (b - t) * uReliefBump + dn.y, 1.0));',
      )
      // 67-UAT-2 (micro-shadows): the diffuse shade reads the gained tilt.
      expect(source).toContain(
        'vec3 nShade = uDecalNormalOn > 0.5 ? normalize(vec3(((l - r) * uReliefBump + dn.x) * DECAL_SHADE_GAIN, ((b - t) * uReliefBump + dn.y) * DECAL_SHADE_GAIN, 1.0)) : n;',
      )
      expect(source).toContain(
        'float litDelta = uLightIntensity * (dot(nShade, L) - L.z) * uReliefBump * EMBOSS_GAIN;',
      )
      // The exact-neutral gate: no decal normal raster keeps the shipped branch.
      expect(source).toContain('if (c > 0.0 || uDecalNormalOn > 0.5){')
    }
    // The surface+layer variant keeps the shipped emboss with no decal term.
    expect(displaySurfaceLayerFS).toContain('vec2 dn = vec2(0.0);')
    expect(displaySurfaceLayerFS).toContain(
      'vec3 n = normalize(vec3((l - r) * uReliefBump + dn.x, (b - t) * uReliefBump + dn.y, 1.0));',
    )
    expect(displaySurfaceLayerFS).toContain('vec3 nShade = n;')
    expect(displaySurfaceLayerFS).toContain(
      'float litDelta = uLightIntensity * (dot(nShade, L) - L.z) * uReliefBump * EMBOSS_GAIN;',
    )
    expect(displaySurfaceLayerFS).toContain('if (c > 0.0 || uDecalNormalOn > 0.5){')
  })

  it('keeps every display variant inside the 16-texture-unit GPU budget (67-UAT-2)', () => {
    // The 67-UAT-2 regression: displaySurfaceLayerFS declared 17 samplers and
    // failed to LINK on a MAX_TEXTURE_IMAGE_UNITS=16 GPU — an exception
    // inside drawDisplay on the first live Medium stroke (and, once the
    // sheet's marker is non-empty, on every live stroke after it).
    expect(samplerNames(displayFS)).toHaveLength(11)
    expect(samplerNames(displayLayerFS)).toHaveLength(15)
    expect(samplerNames(displaySurfaceFS)).toHaveLength(12)
    expect(samplerNames(displaySurfaceLayerFS)).toHaveLength(16)
    for (const source of [displayFS, displayLayerFS, displaySurfaceFS, displaySurfaceLayerFS]) {
      expect(samplerNames(source).length).toBeLessThanOrEqual(16)
    }
  })

  it('keeps the detail additive and a multiplier of the gain — never an offset', () => {
    for (const source of [displayFS, displaySurfaceFS]) {
      expect(/dn\.x\s*=\s*[^;]*\+/.test(source)).toBe(false)
      expect(source).toContain('(l - r) * uReliefBump + dn.x')
    }
  })
})

describe('Engine decalNormal program + deposit (Phase 67 UAT)', () => {
  it('registers the program outside the pinned twenty-three-program literal', () => {
    expect(
      ENGINE_SOURCE.includes('this.programs.decalNormal = this.g.program(S.decalNormalFS);'),
    ).toBe(true)
    const literal = sliceBetween(ENGINE_SOURCE, 'this.programs = {', '};')
    expect(literal).not.toContain('decalNormal')
  })

  it('guards depth, opacity and raster dimensions before GL work', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalNormal(raster', 'private releaseDecalNormal')
    expect(method).toContain('if (!Number.isFinite(depth) || depth <= 0) return;')
    expect(method).toContain('if (!Number.isFinite(opacity) || opacity <= 0) return;')
    expect(method).toContain(
      'if (width !== this.dw || height !== this.dh || raster.length !== width * height * 4) return;',
    )
  })

  it('lazily allocates the RG16F target, blends SRC_ALPHA / ONE_MINUS_SRC_ALPHA and deletes the texture', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalNormal(raster', 'private releaseDecalNormal')
    expect(method).toContain('if (this.decalNormal === null) this.decalNormal = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.LINEAR);')
    expect(method).toContain('const p = this.programs.decalNormal;')
    expect(method).toContain('gl.uniform1i(p.u.uNormal, g.bindTex(0, tex));')
    expect(method).toContain('gl.uniform1f(p.u.uDepth, depth);')
    expect(method).toContain('gl.uniform1f(p.u.uOpacity, Math.min(1, Math.max(0, opacity)));')
    expect(method).toContain('gl.enable(gl.BLEND);')
    expect(method).toContain('gl.blendEquation(gl.FUNC_ADD);')
    expect(method).toContain('gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);')
    expect(method).toContain('g.draw(this.decalNormal);')
    expect(method).toContain('gl.disable(gl.BLEND);')
    expect(method).toContain('gl.deleteTexture(tex);')
  })

  it('clears the detail target with both sheet wipes and reaches it from the document lifecycle', () => {
    const clearBody = sliceBetween(ENGINE_SOURCE, '  clear() {', '  resetSheet() {')
    expect(clearBody).toContain('if (this.decalNormal !== null) this.g.clearTarget(this.decalNormal);')
    const resetBody = sliceBetween(ENGINE_SOURCE, '  resetSheet() {', '  abortStroke() {')
    expect(resetBody).toContain('if (this.decalNormal !== null) this.g.clearTarget(this.decalNormal);')
    // createDocument / restore / destroy null the field before disposeTargets.
    expect((ENGINE_SOURCE.match(/this\.decalNormal = null;/g) ?? []).length).toBeGreaterThanOrEqual(4)
    // resizeDocument carries the target across the resize beside the relief.
    const resize = sliceBetween(ENGINE_SOURCE, 'resizeDocument(w: number, h: number) {', 'private captureWhole()')
    expect(resize).toContain('const oldDecalNormal = this.decalNormal;')
    expect(resize).toContain('copy(oldDecalNormal, [this.decalNormal]);')
    // applyWhole releases it like the underlay base.
    const applyWhole = sliceBetween(ENGINE_SOURCE, 'private applyWhole(', 'private docState()')
    expect(applyWhole).toContain('this.releaseDecalNormal();')
  })

  it('binds uDecalNormal and uDecalNormalOn on every display draw', () => {
    const body = sliceBetween(ENGINE_SOURCE, 'private drawDisplay(', 'private render() {')
    expect(body).toContain('p.u.uDecalNormal')
    expect(body).toContain('gl.uniform1f(p.u.uDecalNormalOn,')
  })
})
