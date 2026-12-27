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
import { WatercolorEngine } from './Engine'
import * as shadersModule from './shaders'
import * as spectralModule from './spectral'

const HERE = dirname(fileURLToPath(import.meta.url))
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SPECTRAL_SOURCE = readFileSync(resolve(HERE, 'spectral.ts'), 'utf8')

// Source pins report the missing LITERAL, never the whole source: a raw
// `toContain` would dump the module into the RED report and break its format.
function expectContains(source: string, needle: string): void {
  // JSON-quoted so a multi-line needle stays ONE line in the TAP YAML report.
  expect(source.includes(needle), `missing source text: ${JSON.stringify(needle)}`).toBe(true)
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
    // 261226-qeu: allocateTargets now allocates twenty-one targets — the
    // blenderSnap pair was deleted with the o78 blender law.
    expect(
      countOf(alloc, /this\.\w+ = g\.(?:double|target)\(/g),
      'allocateTargets assignments [HEAD=21 EXPECT==21 GUARD MUTATION: allocating underlayBase inside allocateTargets]',
    ).toBe(21)
    expectNotContains(alloc, 'underlayBase')
  })

  it('proves basePickupActive() is prototype-safe (nullish) and stroke-scoped to the Blend dab', () => {
    expectContains(ENGINE_SOURCE, 'private basePickupActive(): boolean {')
    expectContains(
      ENGINE_SOURCE,
      'return this.underlayTex != null && this.underlayBase != null && (this.underlayPickup !== false || this.dabBlend === true);',
    )
    expectContains(ENGINE_SOURCE, 'private photoBaseBound(): boolean {')
    expectContains(
      ENGINE_SOURCE,
      'return this.underlayTex != null && this.underlayBase != null && this.underlayPickup === false;',
    )
    const helpers = sliceBetween(
      ENGINE_SOURCE,
      'private basePickupActive(): boolean {',
      'private convertUnderlay(): void {',
    )
    expectContains(helpers, 'private photoBaseBound(): boolean {')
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
      'setUnderlay(source: HTMLCanvasElement | HTMLImageElement | null, basePickup = true): void {',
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
      'this.forgetLayer();\n    this.g.disposeTargets();',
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

// ============================================================
//  Task 2 — the base snapshot, the base gather permutations and the
//  Engine selection/binding
// ============================================================

const SHADERS_T2 = shadersModule as unknown as {
  bristleGatherSource?: (
    extended: boolean,
    surface?: boolean,
    corner?: boolean,
    offset?: boolean,
    base?: boolean,
  ) => string
  BRISTLE_GATHER?: string
  BRISTLE_GATHER_NEUTRAL?: string
  BRISTLE_GATHER_BASE?: string
  BRISTLE_GATHER_BASE_NEUTRAL?: string
  BRISTLE_GATHER_BASE_SURFACE?: string
  BRISTLE_GATHER_BASE_SURFACE_CORNER?: string
  BRISTLE_GATHER_BASE_SURFACE_OFFSET?: string
  BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER?: string
  bristleCanvasBaseFS?: string
}

const ALL_SHADERS = shadersModule as unknown as Record<string, string | undefined>

const GATHER_SIGNATURE = [
  'export function bristleGatherSource(',
  '  extended: boolean,',
  '  surface = false,',
  '  corner = false,',
  '  offset = false,',
  '  base = false,',
  '): string {',
].join('\n')

describe('261217-h8y — the base gather permutations', () => {
  it('carries the fifth base parameter on the one generator and six base constants', () => {
    expectContains(SHADERS_SOURCE, GATHER_SIGNATURE)
    // Six base gather constants [HEAD=0 EXPECT==6].
    expect(
      countOf(SHADERS_SOURCE, /export const BRISTLE_GATHER_BASE\w* = /g),
      'six base gather constants [HEAD=0 EXPECT==6 GUARD MUTATION: removing or renaming a base gather constant]',
    ).toBe(6)
    expectContains(SHADERS_SOURCE, 'export const BRISTLE_GATHER_BASE = bristleGatherSource(true, false, false, false, true);')
    expectContains(SHADERS_SOURCE, 'export const BRISTLE_GATHER_BASE_NEUTRAL = bristleGatherSource(false, false, false, false, true);')
    expectContains(SHADERS_SOURCE, 'export const BRISTLE_GATHER_BASE_SURFACE = bristleGatherSource(true, true, false, false, true);')
    expectContains(SHADERS_SOURCE, 'export const BRISTLE_GATHER_BASE_SURFACE_CORNER = bristleGatherSource(true, true, true, false, true);')
    expectContains(SHADERS_SOURCE, 'export const BRISTLE_GATHER_BASE_SURFACE_OFFSET = bristleGatherSource(true, true, false, true, true);')
    expectContains(SHADERS_SOURCE, 'export const BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER = bristleGatherSource(true, true, true, true, true);')
    // The neutral gather is untouched: it still carries the shipped return line.
    const neutral = SHADERS_T2.BRISTLE_GATHER ?? ''
    expectContains(neutral, 'return exp(-age / max(uWetSeconds, 1.0)) * min(texture(uSnapB, uv).a / uBodyFloor, 1.0);')
    expectNotContains(neutral, 'uBaseB')
  })

  it('emits the always-wet union wetAt and the base uniform in every base gather', () => {
    const base = SHADERS_T2.BRISTLE_GATHER_BASE ?? ''
    expect(base.length, 'BRISTLE_GATHER_BASE is exported').toBeGreaterThan(0)
    expectContains(base, 'uniform sampler2D uBaseB;')
    // 261227-e2b: the photo-base weight uniform is spliced right after uBaseB.
    expectContains(base, 'uniform sampler2D uBaseB;\nuniform float uPhotoBase;')
    const wetAt = sliceBetween(base, 'float wetAt(vec2 uv){', '\n}')
    expectContains(wetAt, 'float age = max(uNow - texture(uTimes, uv).r, 0.0);')
    expectContains(wetAt, 'float cs = clamp(texture(uSnapB, uv).a, 0.0, 1.0);')
    expectContains(wetAt, 'float sheetWet = exp(-age / max(uWetSeconds, 1.0)) * min(cs / uBodyFloor, 1.0);')
    expectContains(wetAt, 'float baseWet = min(texture(uBaseB, uv).a * (1.0 - cs) / uBodyFloor, 1.0);')
    expectContains(wetAt, 'return clamp(sheetWet + baseWet, 0.0, 1.0);')
    expectNotContains(wetAt, 'return exp(-age')
    // All six base gathers carry the uniform and the union wetAt.
    for (const [name, value] of [
      ['BRISTLE_GATHER_BASE_NEUTRAL', SHADERS_T2.BRISTLE_GATHER_BASE_NEUTRAL],
      ['BRISTLE_GATHER_BASE_SURFACE', SHADERS_T2.BRISTLE_GATHER_BASE_SURFACE],
      ['BRISTLE_GATHER_BASE_SURFACE_CORNER', SHADERS_T2.BRISTLE_GATHER_BASE_SURFACE_CORNER],
      ['BRISTLE_GATHER_BASE_SURFACE_OFFSET', SHADERS_T2.BRISTLE_GATHER_BASE_SURFACE_OFFSET],
      ['BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER', SHADERS_T2.BRISTLE_GATHER_BASE_SURFACE_OFFSET_CORNER],
    ] as const) {
      expect(typeof value, `${name} is exported`).toBe('string')
      expectContains(value ?? '', 'uniform sampler2D uBaseB;')
      expectContains(value ?? '', 'uniform float uPhotoBase;')
      expectContains(value ?? '', 'return clamp(sheetWet + baseWet, 0.0, 1.0);')
    }
    // Called directly: the fifth parameter produces the base gather.
    const fn = SHADERS_T2.bristleGatherSource
    expect(typeof fn, 'bristleGatherSource is exported').toBe('function')
    const direct = fn?.(true, false, false, false, true) ?? ''
    expectContains(direct, 'uniform sampler2D uBaseB;')
    expectContains(direct, 'uniform float uPhotoBase;')
    expectContains(direct, 'uniform sampler2D uBaseB;\nuniform float uPhotoBase;')
    // base = false is byte-identical to the neutral extended gather.
    expect(fn?.(true, false, false, false, false)).toBe(SHADERS_T2.BRISTLE_GATHER)
  })

  it('holds the shared gather count baselines', () => {
    expect(countOf(SHADERS_SOURCE, /export function bristleGatherSource\(/g), 'one gather generator [HEAD=1 EXPECT==1 GUARD MUTATION: duplicating the bristleGatherSource generator]').toBe(1)
    expect(countOf(SHADERS_SOURCE, /export const BRISTLE_GATHER = /g), 'one extended gather export [HEAD=1 EXPECT==1 GUARD MUTATION: renaming or duplicating the extended gather export]').toBe(1)
    expect(countOf(SHADERS_SOURCE, /export const BRISTLE_GATHER_NEUTRAL = /g), 'one neutral gather export [HEAD=1 EXPECT==1 GUARD MUTATION: renaming or duplicating the neutral gather export]').toBe(1)
    expect(countOf(SHADERS_SOURCE, /Gathered gatherBristle\(/g), 'one gather entry function [HEAD=1 EXPECT==1 GUARD MUTATION: duplicating the gather entry function]').toBe(1)
    expect(countOf(SHADERS_SOURCE, /export const BRISTLE_TEXTURES/g), 'one shared texture template [HEAD=1 EXPECT==1 GUARD MUTATION: duplicating the shared texture template]').toBe(1)
    expect(countOf(SHADERS_SOURCE, /export const bristleCanvasFS/g), 'one neutral snapshot export [HEAD=1 EXPECT==1 GUARD MUTATION: renaming or duplicating the neutral snapshot export]').toBe(1)
    expect(countOf(SHADERS_SOURCE, /export const bristle\w+FS = `\$\{HEADER\}\$\{BRISTLE_GATHER\}/g), 'five gather-composed FS templates [HEAD=5 EXPECT==5 GUARD MUTATION: adding a sixth ${HEADER}${BRISTLE_GATHER} FS export]').toBe(5)
    expect(countOf(SHADERS_SOURCE, /return exp\(-age \/ max\(uWetSeconds, 1\.0\)\) \*/g), 'two wetness-shape lines [HEAD=2 EXPECT==2 GUARD MUTATION: retyping the neutral wetAt return line in a base derivation]').toBe(2)
  })
})

describe('261217-h8y — the base snapshot', () => {
  it('derives bristleCanvasBaseFS once with the effective canvas and keeps the sheet cover', () => {
    expect(countOf(SHADERS_SOURCE, /export const bristleCanvasBaseFS/g), 'one base snapshot export [HEAD=0 EXPECT==1]').toBe(1)
    const base = SHADERS_T2.bristleCanvasBaseFS ?? ''
    expect(base.length, 'bristleCanvasBaseFS is exported').toBeGreaterThan(0)
    expectContains(base, 'uniform sampler2D uBaseA, uBaseB;')
    expect(countOf(base, /float share = /g), 'one share declaration').toBe(1)
    expectContains(base, 'float share = 1.0 - clamp(texture(uCover, vUv).x, 0.0, 1.0);')
    expectContains(base, 'oA = texture(uInkA, vUv) + texture(uFixedA, vUv) + texture(uBaseA, vUv) * share;')
    expectContains(base, 'vec3 b = (texture(uInkB, vUv) + texture(uFixedB, vUv)).rgb + texture(uBaseB, vUv).rgb * share;')
    expectContains(base, 'oB = vec4(b, texture(uCover, vUv).x);')
    // The neutral snapshot stays untouched.
    const neutral = sliceBetween(SHADERS_SOURCE, 'export const bristleCanvasFS', 'export const bristleCarrierFS')
    expectNotContains(neutral, 'uBaseA')
    expectNotContains(neutral, 'uBaseB')
  })
})

describe('261217-h8y — the 30 base consumer exports and union gates', () => {
  const CONSUMERS = ['Deposit', 'Cover', 'Relief', 'CoverLayer', 'Marker'] as const
  const FLAVORS = [
    'Base',
    'BaseNeutral',
    'BaseSurface',
    'BaseSurfaceCorner',
    'BaseSurfaceOffset',
    'BaseSurfaceOffsetCorner',
  ] as const

  it('exports all 30 base consumers', () => {
    expect(
      countOf(SHADERS_SOURCE, /export const bristle(?:Deposit|Cover|Relief|CoverLayer|Marker)Base\w*FS = /g),
      '30 base consumer exports [HEAD=0 EXPECT==30]',
    ).toBe(30)
    for (const consumer of CONSUMERS) {
      for (const flavor of FLAVORS) {
        const name = `bristle${consumer}${flavor}FS`
        const value = ALL_SHADERS[name]
        expect(typeof value, `${name} is exported`).toBe('string')
        expectContains(value ?? '', 'uniform sampler2D uBaseB;')
        expectContains(value ?? '', 'uniform float uPhotoBase;')
        expectContains(value ?? '', 'return clamp(sheetWet + baseWet, 0.0, 1.0);')
      }
    }
  })

  it('opens the solid gate and drags the cover target to the union cover', () => {
    const UNION_GATE =
      'smear *= smoothstep(0.55, 0.85, clamp((snapB.a + texture(uBaseB, vUv).a * (1.0 - snapB.a)) / uBodyFloor, 0.0, 1.0));'
    const UNION_TARGET =
      'target = mix(target, a * uCoverTarget * (snapB.a + texture(uBaseB, vUv).a * (1.0 - snapB.a)), smear);'
    for (const flavor of FLAVORS) {
      const deposit = ALL_SHADERS[`bristleDeposit${flavor}FS`] ?? ''
      expectContains(deposit, UNION_GATE)
      expectNotContains(deposit, 'smear *= smoothstep(0.55, 0.85, clamp(snapB.a / uBodyFloor, 0.0, 1.0));')
      const cover = ALL_SHADERS[`bristleCover${flavor}FS`] ?? ''
      expectContains(cover, UNION_TARGET)
      const layer = ALL_SHADERS[`bristleCoverLayer${flavor}FS`] ?? ''
      expectContains(layer, UNION_TARGET)
    }
    // The neutral consumers stay free of the base read.
    for (const name of ['bristleDepositFS', 'bristleCoverFS', 'bristleCoverLayerFS', 'bristleMarkerNeutralFS']) {
      expectNotContains(ALL_SHADERS[name] ?? '', 'uBaseB')
    }
  })

  it('weights the Ignore-paint-mask-OFF blank-paper gate by uPhotoBase in the 18 gate-bearing base consumers', () => {
    const BLANK_GATE_PLAIN =
      'if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));'
    const PHOTO_BLANK_GATE =
      'if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp((texture(uSnapB, vUv).a + texture(uBaseB, vUv).a * uPhotoBase * (1.0 - texture(uSnapB, vUv).a)) / uBodyFloor, 0.0, 1.0));'
    for (const flavor of FLAVORS) {
      for (const consumer of ['Deposit', 'Cover', 'CoverLayer'] as const) {
        const src = ALL_SHADERS[`bristle${consumer}${flavor}FS`] ?? ''
        expectContains(src, PHOTO_BLANK_GATE)
        expectNotContains(src, BLANK_GATE_PLAIN)
      }
      // Relief and Marker carry the spliced uniform but no blank-paper gate.
      for (const consumer of ['Relief', 'Marker'] as const) {
        const src = ALL_SHADERS[`bristle${consumer}${flavor}FS`] ?? ''
        expectContains(src, 'uniform float uPhotoBase;')
        expectNotContains(src, PHOTO_BLANK_GATE)
        expectNotContains(src, BLANK_GATE_PLAIN)
      }
    }
    // The three non-base gather consumers keep the unweighted blank gate.
    for (const name of ['bristleDepositFS', 'bristleCoverFS', 'bristleCoverLayerFS']) {
      const src = ALL_SHADERS[name] ?? ''
      expectContains(src, BLANK_GATE_PLAIN)
      expectNotContains(src, 'uPhotoBase')
      expectNotContains(src, 'uBaseB')
    }
    expectNotContains(ALL_SHADERS['bristleMarkerNeutralFS'] ?? '', 'uPhotoBase')
    // Count pins: the non-base gate literal stays exactly 3 times, the
    // ignore-mask uniform declaration exactly 3 times.
    expect(SHADERS_SOURCE.split(BLANK_GATE_PLAIN).length - 1, 'non-base blank-gate literal count').toBe(3)
    expect(SHADERS_SOURCE.split('uniform float uBlendIgnoreMask;').length - 1, 'ignore-mask uniform count').toBe(3)
  })
})

describe('261217-h8y — Engine base gather selection and snapshot wiring', () => {
  it('declares the six lazy base records, the base snapshot and the BristleConsumer type', () => {
    expectContains(
      SHADERS_SOURCE,
      "export type BristleConsumer = 'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker';",
    )
    expect(
      countOf(ENGINE_SOURCE, /Record<S\.BristleConsumer, Program> \| null = null;/g),
      'six lazy base records [HEAD=0 EXPECT==6]',
    ).toBe(6)
    for (const field of [
      'gatherBaseNeutral',
      'gatherBaseLaw',
      'gatherBaseSurface',
      'gatherBaseSurfaceCorner',
      'gatherBaseSurfaceOffset',
      'gatherBaseSurfaceOffsetCorner',
    ]) {
      expectContains(ENGINE_SOURCE, `private ${field}: Record<S.BristleConsumer, Program> | null = null;`)
    }
    expectContains(ENGINE_SOURCE, 'private bristleCanvasBase: Program | null = null;')
  })

  it('baseGatherProgram mirrors the gather selection order over the base exports', () => {
    expectContains(ENGINE_SOURCE, 'private baseGatherProgram(which: S.BristleConsumer, surface: boolean): Program {')
    const baseGather = sliceBetween(ENGINE_SOURCE, 'private baseGatherProgram(', 'private bindGather(')
    expectContains(baseGather, 'if ((this.brush.tipOffset ?? 1) !== 1) {')
    expectContains(baseGather, 'this.gatherBaseSurfaceOffsetCorner ??= {')
    expectContains(baseGather, 'this.gatherBaseSurfaceOffset ??= {')
    expectContains(baseGather, 'this.gatherBaseSurfaceCorner ??= {')
    expectContains(baseGather, 'this.gatherBaseSurface ??= {')
    expectContains(baseGather, 'this.gatherBaseNeutral ??= {')
    expectContains(baseGather, 'this.gatherBaseLaw ??= {')
    expectContains(baseGather, 'bristleDeposit: this.g.program(S.bristleDepositBaseFS),')
    expectContains(baseGather, 'bristleMarker: this.g.program(S.bristleMarkerBaseNeutralFS),')
    expectContains(baseGather, 'bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseSurfaceCornerFS),')
    expectContains(baseGather, 'bristleCover: this.g.program(S.bristleCoverBaseSurfaceOffsetFS),')
    expectContains(baseGather, 'bristleRelief: this.g.program(S.bristleReliefBaseSurfaceOffsetCornerFS),')
    expectNotContains(baseGather, 'isSurfaceBristleResponse')
  })

  it('gatherProgram routes to the base set inside the surface branch and before the feather law', () => {
    const gather = sliceBetween(ENGINE_SOURCE, 'private gatherProgram(', 'private featherLawActive()')
    const surfaceAt = gather.indexOf('if (isSurfaceBristleResponse(this.brush)) {')
    const baseSurfaceAt = gather.indexOf('if (this.basePickupActive()) return this.baseGatherProgram(which, true);')
    const featherAt = gather.indexOf('if (!this.featherLawActive())')
    const baseNeutralAt = gather.indexOf('if (this.basePickupActive()) return this.baseGatherProgram(which, false);')
    expect(surfaceAt, 'the literal surface branch predicate stays').toBeGreaterThan(-1)
    expect(baseSurfaceAt, 'the surface branch routes to the base set').toBeGreaterThan(surfaceAt)
    expect(baseSurfaceAt, 'the base surface route sits inside the surface branch').toBeLessThan(
      gather.indexOf('this.gatherSurface ??= {'),
    )
    expect(baseNeutralAt, 'the neutral route exists').toBeGreaterThan(-1)
    expect(baseNeutralAt, 'the neutral route precedes the feather-law branch').toBeLessThan(featherAt)
    expectContains(ENGINE_SOURCE, 'if (this.basePickupActive()) return this.baseGatherProgram(which, true);')
  })

  it('binds uBaseB at unit 12 in bindGather when the base is active', () => {
    const bind = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    expectContains(bind, 'gl.uniform1i(p.u.uPaper!, g.bindTex(11, this.paper.tex[0]!));')
    expectContains(bind, 'if (this.basePickupActive()) gl.uniform1i(p.u.uBaseB!, g.bindTex(12, this.underlayBase!.tex[1]!));')
    expectNotContains(bind, 'uWetMode')
  })

  it('bristleSnapshot selects the base snapshot, binds units 5/6 and draws last', () => {
    const snap = sliceBetween(ENGINE_SOURCE, 'private bristleSnapshot(', 'private bristleTouch(')
    expectContains(
      snap,
      'const p = this.basePickupActive()\n      ? (this.bristleCanvasBase ??= this.g.program(S.bristleCanvasBaseFS))\n      : this.programs.bristleCanvas!;',
    )
    expectContains(snap, 'gl.uniform1i(p.u.uInkA!, g.bindTex(0, this.ink.read.tex[0]!));')
    expectContains(snap, 'gl.uniform1i(p.u.uInkB!, g.bindTex(1, this.ink.read.tex[1]!));')
    expectContains(snap, 'gl.uniform1i(p.u.uFixedA!, g.bindTex(2, this.fixed.tex[0]!));')
    expectContains(snap, 'gl.uniform1i(p.u.uFixedB!, g.bindTex(3, this.fixed.tex[1]!));')
    expectContains(snap, 'gl.uniform1i(p.u.uCover!, g.bindTex(4, this.cover.read.tex[0]!));')
    expectContains(snap, 'gl.uniform1i(p.u.uBaseA!, g.bindTex(5, this.underlayBase!.tex[0]!));')
    expectContains(snap, 'gl.uniform1i(p.u.uBaseB!, g.bindTex(6, this.underlayBase!.tex[1]!));')
    const drawAt = snap.indexOf('g.draw(this.smearCanvas, rect);')
    expect(drawAt, 'the snapshot draw is present').toBeGreaterThan(-1)
    expect(drawAt, 'the snapshot draw follows the base binds').toBeGreaterThan(snap.indexOf('uBaseB!, g.bindTex(6'))
    expect(
      snap.slice(drawAt + 'g.draw(this.smearCanvas, rect);'.length, snap.indexOf('\n  }', drawAt)).trim(),
      'no GL call follows the snapshot draw',
    ).toBe('')
  })
})

// ============================================================
//  quick 261227-e2b — the stroke-scoped photo-base pickup law
//  (supersedes the 261220-f3y photo display-only gate)
//
//  A Reference Paint photo placement sits under the sheet as the frame's
//  underlay base. It is the pigment-free Blend's pickup canvas and nothing
//  else:
//   - convertUnderlay() converts the underlay base on EVERY frame that has
//     an underlay texture — the 261220-f3y `underlayPickup === false`
//     release/return gate is gone.
//   - basePickupActive() stays the ONE selector, now stroke-scoped:
//     underlayTex != null && underlayBase != null && (underlayPickup !==
//     false || dabBlend === true). A pigment-bearing dab on a photo frame
//     keeps today's non-base programs (261220-f3y byte-identical); a Blend
//     dab (the per-dab `dabBlend` flag from 261226-qeu) selects the base
//     carrier / gather / snapshot programs.
//   - photoBaseBound() names "the only base present is a photo base"
//     (underlayTex != null && underlayBase != null && underlayPickup ===
//     false): it widens the Blend start guard and binds uPhotoBase = 1.
//  The strict `=== false` check keeps prototype-created harnesses (undefined
//  field) and every painted frame on the painted-pickup path.
// ============================================================

type ConvertHarness = {
  underlayTex: { id: number } | null
  underlayBase: { tex: number[] } | null
  underlayPickup?: boolean
  dabBlend?: boolean
  dw: number
  dh: number
  baseCanvasProg: unknown
  gl: {
    LINEAR: number
    BLEND: number
    disable: () => void
    uniform1i: (location: number, value: number) => void
  }
  g: {
    target: () => { tex: number[] }
    program: () => { bind: () => void; u: { uUnderlay: unknown } }
    bindTex: () => number
    draw: () => void
    disposeTarget: () => void
  }
  convertUnderlay: () => void
  basePickupActive: () => boolean
  photoBaseBound: () => boolean
}

/**
 * The surfaceLaw.test.ts idiom: a prototype-created engine (class field
 * initializers skipped), only the GL surface stubbed. Each stub records its
 * name so the conversion order is observable without WebGL2.
 */
function convertHarness(options: {
  underlayPickup?: boolean
  dabBlend?: boolean
  withBase: boolean
}): { engine: ConvertHarness; calls: string[] } {
  const calls: string[] = []
  const engine = Object.create(WatercolorEngine.prototype) as unknown as ConvertHarness
  engine.underlayTex = { id: 1 }
  engine.dw = 8
  engine.dh = 8
  engine.baseCanvasProg = null
  engine.underlayBase = options.withBase ? { tex: [1, 1] } : null
  if (options.underlayPickup !== undefined) engine.underlayPickup = options.underlayPickup
  if (options.dabBlend !== undefined) engine.dabBlend = options.dabBlend
  engine.gl = {
    LINEAR: 1,
    BLEND: 2,
    disable: () => {
      calls.push('disable')
    },
    uniform1i: () => {
      calls.push('uniform1i')
    },
  }
  engine.g = {
    target: () => {
      calls.push('target')
      return { tex: [1, 1] }
    },
    program: () => {
      calls.push('program')
      return {
        bind: () => {
          calls.push('bind')
        },
        u: { uUnderlay: {} },
      }
    },
    bindTex: () => 0,
    draw: () => {
      calls.push('draw')
    },
    disposeTarget: () => {
      calls.push('dispose')
    },
  }
  return { engine, calls }
}

describe('261227-e2b — the stroke-scoped photo-base pickup law (supersedes 261220-f3y)', () => {
  it('pins the basePickup flag, the default-true signature and the unconditional convert', () => {
    expectContains(ENGINE_SOURCE, 'private underlayPickup = true;')
    expectContains(
      ENGINE_SOURCE,
      'setUnderlay(source: HTMLCanvasElement | HTMLImageElement | null, basePickup = true): void {',
    )
    // setUnderlay stores the flag on the non-null path before it converts.
    const setU = sliceBetween(
      ENGINE_SOURCE,
      'setUnderlay(source: HTMLCanvasElement | HTMLImageElement | null, basePickup = true): void {',
      '/** Move the sheet by',
    )
    const storeAt = setU.indexOf('this.underlayPickup = basePickup;')
    expect(storeAt, 'the flag is stored on apply').toBeGreaterThan(-1)
    expect(storeAt, 'the flag stores before convertUnderlay').toBeLessThan(
      setU.indexOf('this.convertUnderlay();'),
    )
    // convertUnderlay: the old photo-frame release/return gate is gone; the
    // null guard stays and the null-pair allocation guard stays.
    const convert = sliceBetween(
      ENGINE_SOURCE,
      'private convertUnderlay(): void {',
      'private releaseUnderlayBase(): void {',
    )
    expectContains(convert, 'if (this.underlayTex === null) return;')
    expectNotContains(convert, 'this.underlayPickup === false')
    expectNotContains(convert, 'this.releaseUnderlayBase();')
    const guardAt = convert.indexOf('if (this.underlayBase === null) {')
    expect(guardAt, 'the null-pair allocation guard stays').toBeGreaterThan(-1)
    expect(
      convert.indexOf('this.underlayBase = this.g.target(', guardAt),
      'the target allocation follows the guard',
    ).toBeGreaterThan(guardAt)
    // basePickupActive() stays the ONE selector, now stroke-scoped; the
    // photoBaseBound() helper sits beside it.
    expectContains(
      ENGINE_SOURCE,
      'return this.underlayTex != null && this.underlayBase != null && (this.underlayPickup !== false || this.dabBlend === true);',
    )
    const helpers = sliceBetween(
      ENGINE_SOURCE,
      'private basePickupActive(): boolean {',
      'private convertUnderlay(): void {',
    )
    expectContains(helpers, 'private photoBaseBound(): boolean {')
    expectContains(
      helpers,
      'return this.underlayTex != null && this.underlayBase != null && this.underlayPickup === false;',
    )
  })

  it('a photo base converts on setUnderlay and the Blend dab is its only selector', () => {
    const { engine, calls } = convertHarness({ underlayPickup: false, withBase: true })
    engine.convertUnderlay()
    expect(calls).toEqual(['program', 'bind', 'disable', 'uniform1i', 'draw'])
    expect(engine.underlayBase).not.toBeNull()
    expect(engine.basePickupActive()).toBe(false)
    expect(engine.photoBaseBound()).toBe(true)
    engine.dabBlend = true
    expect(engine.basePickupActive()).toBe(true)
    expect(engine.photoBaseBound()).toBe(true)
  })

  it('a photo base with no pair allocates the pair then converts', () => {
    const { engine, calls } = convertHarness({ underlayPickup: false, withBase: false })
    engine.convertUnderlay()
    expect(calls).toEqual(['target', 'program', 'bind', 'disable', 'uniform1i', 'draw'])
    expect(engine.underlayBase).not.toBeNull()
    expect(engine.basePickupActive()).toBe(false)
    expect(engine.photoBaseBound()).toBe(true)
    engine.dabBlend = true
    expect(engine.basePickupActive()).toBe(true)
    expect(engine.photoBaseBound()).toBe(true)
  })

  it('painted pickup stays byte-identical: converts, active regardless of dabBlend, not photo-bound', () => {
    for (const options of [
      { underlayPickup: true, withBase: false },
      { withBase: false },
    ]) {
      const { engine, calls } = convertHarness(options)
      engine.convertUnderlay()
      expect(calls).toEqual(['target', 'program', 'bind', 'disable', 'uniform1i', 'draw'])
      expect(engine.underlayBase).not.toBeNull()
      expect(engine.basePickupActive()).toBe(true)
      expect(engine.photoBaseBound()).toBe(false)
      engine.dabBlend = true
      expect(engine.basePickupActive()).toBe(true)
      expect(engine.photoBaseBound()).toBe(false)
    }
    const { engine } = convertHarness({ underlayPickup: true, withBase: true })
    engine.dabBlend = false
    expect(engine.basePickupActive()).toBe(true)
    expect(engine.photoBaseBound()).toBe(false)
  })

  it('a painted base with underlayPickup true keeps basePickupActive true with dabBlend undefined', () => {
    const { engine } = convertHarness({ underlayPickup: true, withBase: true })
    engine.convertUnderlay()
    expect(engine.basePickupActive()).toBe(true)
    expect(engine.photoBaseBound()).toBe(false)
  })
})
