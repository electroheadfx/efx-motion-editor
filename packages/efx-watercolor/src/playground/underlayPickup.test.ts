// ============================================================
//  underlay pickup — quick 261217-h8y: the committed key cache is the
//  pickup canvas.
//
//  On a key opened on its committed cache image the live sheet starts
//  blank (KEY = CACHE). The committed raster is the display underlay
//  (`uUnderlay`), a transmittance image in sRGB. This quick task turns the
//  underlay into a pickup canvas source with the display seam's own gate:
//
//   1. CONVERSION (Task 1). One GPU pass converts the decoded underlay into
//      two 7-absorbance-coefficient textures (the sheet's inkA/inkB layout):
//      A = c0..c3, B.rgb = c4..c6, B.a = the display darkness alpha
//      1 − min(t) (the Base lift weight). `pigmentFromDisplayGLSL()` emits
//      the pass from the ONE spectral table set (PRIMARIES / BASIS /
//      SPECTRAL_EPSILON) — never retyped coefficient literals.
//   2. CARRIER (Task 1). `bristleCarrierBaseFS` reads the pair: union cover
//      weight w_i = a_i + ba_i · (1 − a_i), effective canvas
//      c_sheet + c_base · (1 − cs), always-wet base term
//      min(ba · (1 − cs) / uBodyFloor, 1) with age 0.
//   3. GATHER + SNAPSHOT (Task 2). `bristleCanvasBaseFS` copies the
//      effective canvas; the base gather permutations carry the same union
//      wet gate, the union solid gate and the union cover target.
//   4. ENGINE (Tasks 1-2). `underlayBase` is a lazy HALF_FLOAT_RGBA pair
//      owned beside underlayTex, re-converted on setUnderlay and any
//      document (re)allocation, released on drop/destroy, outside
//      docTargets() so clear()/resetSheet() never wipe it. Every base
//      permutation is selected only while `basePickupActive()` — the
//      neutral path (no underlay) stays byte-identical.
//
//  Family: plain source-pin unit test (readFileSync + sliceBetween, the
//  scattering.test.ts idiom). No WebGL2 here.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as shadersModule from './shaders'
import * as spectralModule from './spectral'

const HERE = dirname(fileURLToPath(import.meta.url))
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SPECTRAL_SOURCE = readFileSync(resolve(HERE, 'spectral.ts'), 'utf8')

// Source pins report the missing LITERAL, never the whole source: a raw
// `toContain` would dump the module into the RED report and break its format.
function expectContains(source: string, needle: string): void {
  expect(source.includes(needle), `missing source text: ${needle}`).toBe(true)
}

function expectNotContains(source: string, needle: string): void {
  expect(source.includes(needle), `unexpected source text: ${needle}`).toBe(false)
}

/** Slice the source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

function countOf(source: string, pattern: RegExp): number {
  return (source.match(pattern) ?? []).length
}

// Resolved as a namespace so the RED phase fails on assertions, not on a
// missing named export at module-link time (the featherNoise.test.ts idiom).
const SHADERS = shadersModule as unknown as {
  baseCanvasFS?: string
  bristleCarrierBaseFS?: string
}

const SPECTRAL = spectralModule as unknown as {
  pigmentFromDisplayGLSL?: () => string
}

// ============================================================
//  Task 1 — the GPU base-coefficient pass + the base-aware carrier
// ============================================================

describe('261217-h8y — the GPU base-coefficient conversion pass', () => {
  it('declares pigmentFromDisplayGLSL once and emits from the spectral tables', () => {
    expect(
      countOf(SPECTRAL_SOURCE, /export function pigmentFromDisplayGLSL\(/g),
      'one conversion-pass emitter',
    ).toBe(1)
    const emitter = SPECTRAL_SOURCE.slice(
      SPECTRAL_SOURCE.indexOf('export function pigmentFromDisplayGLSL('),
    )
    expect(emitter.length, 'the emitter body').toBeGreaterThan(0)
    // The tables have ONE source: the emitter interpolates the imported
    // PRIMARIES / BASIS / SPECTRAL_EPSILON data, never retyped arrays.
    expectContains(emitter, 'PRIMARIES[')
    expectContains(emitter, 'BASIS[')
    expectContains(emitter, 'SPECTRAL_EPSILON')
    expectNotContains(emitter, '0.96853629')
    const fn = SPECTRAL.pigmentFromDisplayGLSL
    expect(typeof fn, 'pigmentFromDisplayGLSL is exported').toBe('function')
    const glsl = fn?.() ?? ''
    expectContains(glsl, 'uniform sampler2D uUnderlay;')
    expectContains(glsl, 'layout(location=0) out vec4 oA;')
    expectContains(glsl, 'layout(location=1) out vec4 oB;')
    expectContains(glsl, 'vec3 t = texture(uUnderlay, vUv).rgb;')
    // Table-derived literals (the displayBasisGLSL formatter): PRIMARIES[0][0]
    // and BASIS[0][0] at toPrecision(7), the epsilon from SPECTRAL_EPSILON.
    expectContains(glsl, '0.9685363')
    expectContains(glsl, '0.1441295')
    expectContains(glsl, '0.0001000000')
    expectContains(glsl, '-log(max(')
    // Coefficient layout mirrors the sheet's inkA/inkB pair; B.a carries the
    // display darkness alpha 1 − min(t) on the RAW sRGB sample (Base lift
    // weight), white texels = zero pigment.
    expectContains(glsl, 'oA = vec4(c0, c1, c2, c3);')
    expectContains(glsl, 'oB = vec4(c4, c5, c6, clamp(1.0 - min(t.r, min(t.g, t.b)), 0.0, 1.0));')
  })
})

describe('261217-h8y — baseCanvasFS and the base carrier', () => {
  it('appends baseCanvasFS once, interpolating pigmentFromDisplayGLSL()', () => {
    expect(
      countOf(SHADERS_SOURCE, /export const baseCanvasFS = /g),
      'one GPGPU conversion export [HEAD=0 EXPECT==1]',
    ).toBe(1)
    expectContains(
      SHADERS_SOURCE,
      'export const baseCanvasFS = `${HEADER}${pigmentFromDisplayGLSL()}`;',
    )
    expectContains(
      SHADERS_SOURCE,
      "import { displayBasisGLSL, pigmentFromDisplayGLSL } from './spectral';",
    )
  })

  it('derives bristleCarrierBaseFS from the neutral carrier with the union canvas law', () => {
    expect(
      countOf(SHADERS_SOURCE, /export const bristleCarrierBaseFS/g),
      'one base carrier permutation [HEAD=0 EXPECT==1]',
    ).toBe(1)
    const base = SHADERS.bristleCarrierBaseFS ?? ''
    expect(base.length, 'bristleCarrierBaseFS is exported').toBeGreaterThan(0)
    expectContains(base, 'uniform sampler2D uBaseA, uBaseB;')
    // Always-wet base wetAt: the sheet keeps its age decay on the same
    // arithmetic; the base term takes age 0 (no drying window, no hold-wet).
    const wetAt = sliceBetween(base, 'float wetAt(vec2 uv){', '\n}')
    expectContains(wetAt, 'float cs = clamp(texture(uCover, uv).x, 0.0, 1.0);')
    expectContains(
      wetAt,
      'sheet = exp(-age / max(uWetSeconds, 1.0)) * clamp(cs / uBodyFloor, 0.0, 1.0);',
    )
    expectContains(wetAt, 'sheet = texture(uWet, uv).x * cs;')
    expectContains(
      wetAt,
      'float baseWet = min(texture(uBaseB, uv).a * (1.0 - cs) / uBodyFloor, 1.0);',
    )
    expectContains(wetAt, 'return clamp(sheet + baseWet, 0.0, 1.0);')
    expectNotContains(sliceBetween(wetAt, 'float baseWet', '\n'), 'age')
    // Union cover weight w_i = a_i + ba_i * (1 - a_i) over the three taps.
    expectContains(base, 'float w0 = a0 + texture(uBaseB, pos - tapUv).a * (1.0 - a0);')
    expectContains(base, 'float w1 = a1 + texture(uBaseB, pos).a * (1.0 - a1);')
    expectContains(base, 'float w2 = a2 + texture(uBaseB, pos + tapUv).a * (1.0 - a2);')
    // Effective canvas c_sheet + c_base * (1 - cs) per tap, vec4 and vec3.
    expectContains(
      base,
      '(canvasAt(pos - tapUv) + texture(uBaseA, pos - tapUv) * (1.0 - a0)) * w0',
    )
    expectContains(
      base,
      '(canvasAtB(pos - tapUv) + texture(uBaseB, pos - tapUv).rgb * (1.0 - a0)) * w0',
    )
    expectContains(base, 'texture(uBaseA,')
    // The liftGate, samePaint, pickup and the carried mix stay unchanged.
    expectContains(base, 'float liftGate = smoothstep(0.55, 0.85, clamp(canvasAlpha / uBodyFloor, 0.0, 1.0));')
    expectContains(base, 'float pickup = clamp(uPickupRate * thirst * uTravel * wet * touch * liftGate, 0.0, 0.75);')
  })

  it('keeps the neutral carrier slice free of the new base uniforms', () => {
    const neutral = sliceBetween(
      SHADERS_SOURCE,
      'export const bristleCarrierFS',
      'export const BRISTLE_GATHER',
    )
    expectNotContains(neutral, 'uBaseA')
    expectNotContains(neutral, 'uBaseB')
    expectNotContains(neutral, 'baseWet')
  })

  it('holds the shared count baselines (5 gather templates, 2 wetness shapes, 1 snapshot)', () => {
    expect(
      countOf(SHADERS_SOURCE, /export const bristle\w+FS = `\$\{HEADER\}\$\{BRISTLE_GATHER\}/g),
      'five gather-composed FS templates [HEAD=5 EXPECT==5 GUARD MUTATION: adding a sixth ${HEADER}${BRISTLE_GATHER} FS export]',
    ).toBe(5)
    expect(
      countOf(SHADERS_SOURCE, /return exp\(-age \/ max\(uWetSeconds, 1\.0\)\) \*/g),
      'two wetness-shape lines [HEAD=2 EXPECT==2 GUARD MUTATION: retyping the neutral wetAt return line in a base derivation]',
    ).toBe(2)
    expect(
      countOf(SHADERS_SOURCE, /export const bristleCanvasFS/g),
      'one neutral snapshot export [HEAD=1 EXPECT==1 GUARD MUTATION: renaming or duplicating the neutral snapshot export]',
    ).toBe(1)
  })
})

describe('261217-h8y — Engine underlayBase lifecycle and carrier selection', () => {
  it('declares underlayBase beside underlayTex and the lazy base programs outside the literal', () => {
    const field = sliceBetween(
      ENGINE_SOURCE,
      'private underlayTex: WebGLTexture | null = null;',
      'private fitPadding = FIT_PADDING;',
    )
    expectContains(field, 'private underlayBase: Target | null = null;')
    expectContains(ENGINE_SOURCE, 'private baseCanvasProg: Program | null = null;')
    expectContains(ENGINE_SOURCE, 'private bristleCarrierBase: Program | null = null;')
    expectContains(ENGINE_SOURCE, 'private releaseUnderlayBase(): void {')
    // The pinned literal and allocation counts stay.
    const literal = sliceBetween(ENGINE_SOURCE, 'this.programs = {', '};')
    expect(
      countOf(literal, /this\.g\.program\(/g),
      'constructor program literal [HEAD=23 EXPECT==23 GUARD MUTATION: adding a base program to the constructor literal]',
    ).toBe(23)
    const alloc = sliceBetween(
      ENGINE_SOURCE,
      'private allocateTargets()',
      'private allocateHistory()',
    )
    expect(
      countOf(alloc, /this\.\w+ = g\.(?:double|target)\(/g),
      'allocateTargets assignments [HEAD=16 EXPECT==16 GUARD MUTATION: allocating underlayBase inside allocateTargets]',
    ).toBe(16)
    expectNotContains(alloc, 'underlayBase')
  })

  it('proves basePickupActive() is prototype-safe (nullish)', () => {
    expectContains(ENGINE_SOURCE, 'private basePickupActive(): boolean {')
    expectContains(
      ENGINE_SOURCE,
      'return this.underlayTex != null && this.underlayBase != null;',
    )
  })

  it('runs ONE conversion pass at setUnderlay time into the HALF_FLOAT_RGBA pair', () => {
    const convert = sliceBetween(
      ENGINE_SOURCE,
      'private convertUnderlay(): void {',
      'private releaseUnderlayBase(): void {',
    )
    expectContains(convert, 'if (this.underlayTex === null) return;')
    expectContains(
      convert,
      'this.underlayBase = this.g.target(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR)',
    )
    expectContains(convert, 'this.baseCanvasProg ??= this.g.program(S.baseCanvasFS)')
    expectContains(convert, 'gl.uniform1i(p.u.uUnderlay!, g.bindTex(0, this.underlayTex));')
    expectContains(convert, 'g.draw(this.underlayBase)')
    // The re-upload path: convert before the closing redraw; drop releases.
    const setU = sliceBetween(
      ENGINE_SOURCE,
      'setUnderlay(source: HTMLCanvasElement | HTMLImageElement | null): void {',
      '/** Move the sheet by',
    )
    const convertAt = setU.indexOf('this.convertUnderlay();')
    const assignAt = setU.indexOf('this.underlayTex = tex;')
    const lastRedrawAt = setU.lastIndexOf('this.redraw();')
    expect(convertAt, 'a re-upload re-converts').toBeGreaterThan(-1)
    expect(convertAt, 'conversion follows the upload assignment').toBeGreaterThan(assignAt)
    expect(convertAt, 'conversion precedes the redraw').toBeLessThan(lastRedrawAt)
    const nullBranch = sliceBetween(setU, 'if (!source) {', 'gl.deleteTexture(this.underlayTex);')
    expectContains(nullBranch, 'this.releaseUnderlayBase();')
  })

  it('keeps underlayBase out of docTargets and wired through every lifecycle site', () => {
    const docTargets = sliceBetween(ENGINE_SOURCE, 'private docTargets(): Target[] {', '\n  }')
    expectNotContains(docTargets, 'underlayBase')

    const createDocument = sliceBetween(
      ENGINE_SOURCE,
      'private createDocument([w, h]: [number, number]) {',
      'private resetPaintState()',
    )
    expect(createDocument.indexOf('this.underlayBase = null;'), 'createDocument nulls before forgetLayer')
      .toBeGreaterThan(-1)
    expect(createDocument.indexOf('this.underlayBase = null;')).toBeLessThan(
      createDocument.indexOf('this.forgetLayer();'),
    )
    expect(createDocument.indexOf('if (this.underlayTex !== null) this.convertUnderlay();')).toBeGreaterThan(
      createDocument.indexOf('this.allocateTargets();'),
    )
    // The pinned relief substring stays contiguous.
    expectContains(
      createDocument,
      'this.forgetLayer();\n    this.reliefScratch = null;\n    this.g.disposeTargets();',
    )

    const restore = sliceBetween(
      ENGINE_SOURCE,
      'restore(s: DocumentSnapshot) {',
      '/* ---------------------------------------------------------------- view */',
    )
    expect(restore.indexOf('this.underlayBase = null;'), 'restore nulls before forgetLayer')
      .toBeGreaterThan(-1)
    expect(restore.indexOf('this.underlayBase = null;')).toBeLessThan(
      restore.indexOf('this.forgetLayer();'),
    )
    expect(restore.indexOf('if (this.underlayTex !== null) this.convertUnderlay();')).toBeGreaterThan(
      restore.indexOf('this.allocateTargets();'),
    )

    const resize = sliceBetween(
      ENGINE_SOURCE,
      'resizeDocument(w: number, h: number) {',
      '/* ------------------------------------------------- whole-document state */',
    )
    expect(resize.indexOf('this.releaseUnderlayBase();'), 'resize releases the stale pair')
      .toBeGreaterThan(-1)
    expect(resize.indexOf('this.releaseUnderlayBase();')).toBeLessThan(
      resize.indexOf('this.dw = w; this.dh = h;'),
    )
    expect(resize.indexOf('if (this.underlayTex !== null) this.convertUnderlay();')).toBeGreaterThan(
      resize.indexOf('this.allocateTargets();'),
    )

    const applyWhole = sliceBetween(
      ENGINE_SOURCE,
      'private applyWhole(',
      'private docState(): DocState {',
    )
    expect(applyWhole.indexOf('this.releaseUnderlayBase();'), 'applyWhole releases the stale pair')
      .toBeGreaterThan(-1)
    expect(applyWhole.indexOf('this.releaseUnderlayBase();')).toBeLessThan(
      applyWhole.indexOf('this.dw = whole.w; this.dh = whole.h;'),
    )
    expect(applyWhole.indexOf('if (this.underlayTex !== null) this.convertUnderlay();')).toBeGreaterThan(
      applyWhole.indexOf('this.allocateTargets();'),
    )

    const destroy = sliceBetween(
      ENGINE_SOURCE,
      'destroy() {',
      '/* ------------------------------------------------------------------ input */',
    )
    expect(destroy.indexOf('this.releaseUnderlayBase();'), 'destroy releases the pair').toBeGreaterThan(-1)
    expect(destroy.indexOf('this.releaseUnderlayBase();')).toBeLessThan(
      destroy.indexOf('this.g.disposeTargets();'),
    )
  })

  it('carrierPass selects the base carrier only while basePickupActive and binds units 11/12', () => {
    const pass = sliceBetween(
      ENGINE_SOURCE,
      'private carrierPass(',
      'private pickupResponse(p: number): number {',
    )
    expectContains(
      pass,
      'const p = this.basePickupActive() ? (this.bristleCarrierBase ??= this.g.program(S.bristleCarrierBaseFS)) : this.programs.bristleCarrier!;',
    )
    expectContains(pass, 'if (this.basePickupActive()) {')
    expectContains(pass, 'gl.uniform1i(p.u.uBaseA!, g.bindTex(11, this.underlayBase!.tex[0]!));')
    expectContains(pass, 'gl.uniform1i(p.u.uBaseB!, g.bindTex(12, this.underlayBase!.tex[1]!));')
    // The neutral default stays registered, untouched.
    expectContains(ENGINE_SOURCE, 'this.programs.bristleCarrier = this.g.program(S.bristleCarrierFS);')
  })
})
