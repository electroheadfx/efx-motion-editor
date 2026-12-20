// ============================================================
//  decalReliefEngine.test.ts — Phase 67 (PROJ-13, D-04, D-05,
//  D-07, D-09, D-11, D-23, D-26) + 261220-gs6: source-scan pins for
//  the GPU half of the decal relief deposit.
//
//  Family: source-scan on the existing setup — no new config. vitest
//  has no WebGL2, so no uniform can be read back and no target can be
//  created here; what a source scan CAN prove is pinned below, and the
//  byte-level proof (decals lit like brush paint) closes on live/disk
//  UAT.
//
//  Laws pinned here:
//   1. shaders.ts exports decalReliefFS — the document-uv GPU mirror
//      of 67-04's decalReliefDeposit: sample uHeight at vUv (t.r height,
//      t.a opacity mask), multiply the mask by uOpacity, deposit the pure
//      depth · mask · height product clamped at 0 and write one o0.
//      261220-gs6: the deposit carries NO tooth term — the paper tooth is
//      display-time and thickness-gated in displaySource (the tooth
//      constants stay exported by decalRelief.ts for the display gate).
//   2. No footprint path (uTip / uAmount) and no second output.
//   3. Engine registers this.programs.decalRelief outside the pinned
//      twenty-three-program literal.
//   4. Engine.depositDecalRelief guards depth/opacity/dimensions, row-
//      flips the canvas-order raster, uploads RGBA8 LINEAR, binds uHeight
//      at unit 0, draws additively ONE/ONE into this.relief full-target,
//      disables BLEND and deletes the temporary texture — this.relief
//      only, no touch, no pigment.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { decalReliefFS } from './shaders'
import { DECAL_RELIEF_PAPER_HEIGHT_MID, DECAL_RELIEF_TOOTH_WEIGHT } from './decalRelief'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')

/** Slice the engine source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

/** The template-literal body of one exported shader in shaders.ts. */
function shaderSource(name: string): string {
  const decl = SHADERS_SOURCE.indexOf(`export const ${name} = `)
  expect(decl, `shader ${name} not declared`).toBeGreaterThanOrEqual(0)
  const open = SHADERS_SOURCE.indexOf('`', decl)
  const close = SHADERS_SOURCE.indexOf('`;', open + 1)
  expect(open, `shader ${name} template literal not opened`).toBeGreaterThan(decl)
  expect(close, `shader ${name} template literal not closed`).toBeGreaterThan(open)
  return SHADERS_SOURCE.slice(open + 1, close)
}

describe('decalReliefFS (Phase 67 / PROJ-13)', () => {
  it('declares the document-uv deposit uniforms and the pure clamped deposit body', () => {
    const source = shaderSource('decalReliefFS')
    expect(source).toContain('layout(location=0) out vec4 o0;')
    expect(source).toContain('uniform sampler2D uHeight;')
    expect(source).toContain('uniform float uDepth, uOpacity;')
    expect(source).toContain('vec4 t = texture(uHeight, vUv);')
    expect(source).toContain('float mask = t.a * uOpacity;')
    expect(source).toContain('float c = max(0.0, uDepth * mask * t.r);')
    expect(source).toContain('o0 = vec4(c);')
  })

  it('carries no tooth gate, no paper sample and no coverage gate (261220-gs6)', () => {
    const source = shaderSource('decalReliefFS')
    for (const token of ['TOOTH_GATE_GLSL', 'toothGate', 'toothVisibility', 'uPaper', 'uCover', 'above']) {
      expect(source, `unexpected token in decalReliefFS: ${token}`).not.toContain(token)
    }
    expect(decalReliefFS).not.toContain('toothVisibility')
  })

  it('has one output location and no footprint or brush-tip uniforms', () => {
    const source = shaderSource('decalReliefFS')
    expect(source.match(/layout\(location=0\)/g) ?? []).toHaveLength(1)
    expect(source).not.toContain('layout(location=1)')
    expect(source).not.toContain('uTip')
    expect(source).not.toContain('uAmount')
  })

  it('keeps the 67-04 calibration constants exported and imported by shaders.ts', () => {
    expect(DECAL_RELIEF_TOOTH_WEIGHT).toBe(0.25)
    expect(DECAL_RELIEF_PAPER_HEIGHT_MID).toBe(0.5)
    expect(
      SHADERS_SOURCE.includes(
        "import {\n  DECAL_NORMAL_GAIN,\n  DECAL_RELIEF_PAPER_HEIGHT_MID,\n  DECAL_RELIEF_TOOTH_WEIGHT,\n  DECAL_SHADE_GAIN,\n} from './decalRelief';",
      ),
    ).toBe(true)
  })

  it('exports decalReliefFS immediately after reliefFS and before advectVelocityFS', () => {
    expect(typeof decalReliefFS).toBe('string')
    const decl = SHADERS_SOURCE.indexOf('export const decalReliefFS = ')
    const relief = SHADERS_SOURCE.indexOf('export const reliefFS = ')
    const advect = SHADERS_SOURCE.indexOf('export const advectVelocityFS = ')
    expect(decl).toBeGreaterThan(relief)
    expect(decl).toBeLessThan(advect)
  })
})

describe('Engine decalRelief program registration (Phase 67 / PROJ-13)', () => {
  it('registers the program outside the pinned twenty-three-program literal', () => {
    expect(ENGINE_SOURCE.includes('this.programs.decalRelief = this.g.program(S.decalReliefFS);')).toBe(
      true,
    )
    const literal = sliceBetween(ENGINE_SOURCE, 'this.programs = {', '};')
    expect(literal).not.toContain('decalRelief')
  })
})

describe('Engine.depositDecalRelief (Phase 67 / PROJ-13)', () => {
  it('guards depth, opacity and raster dimensions before GL work', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalRelief(raster', 'drawPaper(t: Target, offset:')
    expect(method).toContain('if (!Number.isFinite(depth) || depth <= 0) return;')
    expect(method).toContain('if (!Number.isFinite(opacity) || opacity <= 0) return;')
    expect(method).toContain(
      'if (width !== this.dw || height !== this.dh || raster.length !== width * height * 4) return;',
    )
  })

  it('row-flips the canvas-order raster into a raw RGBA8 LINEAR upload', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalRelief(raster', 'drawPaper(t: Target, offset:')
    expect(method).toContain('const row = width * 4;')
    expect(method).toContain('const flipped = new Uint8Array(raster.length);')
    expect(method).toContain('const src = (height - 1 - y) * row;')
    expect(method).toContain('flipped.set(raster.subarray(src, src + row), y * row);')
    expect(method).toContain('const tex = g.texture(width, height, RGBA8, flipped, gl.LINEAR);')
  })

  it('binds uHeight at unit 0, uDepth and clamped uOpacity', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalRelief(raster', 'drawPaper(t: Target, offset:')
    expect(method).toContain('const p = this.programs.decalRelief;')
    expect(method).toContain('p.bind();')
    expect(method).toContain('gl.uniform1i(p.u.uHeight, g.bindTex(0, tex));')
    expect(method).toContain('gl.uniform1f(p.u.uDepth, depth);')
    expect(method).toContain('gl.uniform1f(p.u.uOpacity, Math.min(1, Math.max(0, opacity)));')
  })

  it('binds no uPaper or uCover (pure deposit, 261220-gs6)', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalRelief(raster', 'drawPaper(t: Target, offset:')
    expect(method).not.toContain('uPaper')
    expect(method).not.toContain('uCover')
    expect(method).toContain('gl.uniform1i(p.u.uHeight, g.bindTex(0, tex));')
  })

  it('draws additively ONE/ONE into this.relief, disables BLEND and deletes the texture in order', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalRelief(raster', 'drawPaper(t: Target, offset:')
    expect(method).toContain('gl.enable(gl.BLEND);')
    expect(method).toContain('gl.blendEquation(gl.FUNC_ADD);')
    expect(method).toContain('gl.blendFunc(gl.ONE, gl.ONE);')
    expect(method).toContain('g.draw(this.relief);')
    expect(method).toContain('gl.disable(gl.BLEND);')
    expect(method).toContain('gl.deleteTexture(tex);')

    const enableIdx = method.indexOf('gl.enable(gl.BLEND);')
    const drawIdx = method.indexOf('g.draw(this.relief);')
    const disableIdx = method.indexOf('gl.disable(gl.BLEND);')
    const deleteIdx = method.indexOf('gl.deleteTexture(tex);')
    expect(enableIdx).toBeGreaterThanOrEqual(0)
    expect(drawIdx).toBeGreaterThan(enableIdx)
    expect(disableIdx).toBeGreaterThan(drawIdx)
    expect(deleteIdx).toBeGreaterThan(disableIdx)
  })

  it('touches only this.relief — no touch, no pigment, and a full-target draw with no rect', () => {
    const method = sliceBetween(ENGINE_SOURCE, 'depositDecalRelief(raster', 'drawPaper(t: Target, offset:')
    expect(method).not.toContain('touch(')
    expect(method).not.toContain('this.ink')
    expect(method.match(/g\.draw\(/g) ?? []).toHaveLength(1)
    expect(method).toMatch(/g\.draw\(this\.relief\);/)
  })
})
