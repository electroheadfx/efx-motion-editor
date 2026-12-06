// ============================================================
//  surfaceLaw.test.ts — Solid Bristle Q2 (261206-dui): the spike-012 study
//  surface law as a GENERATED DISPLAY VARIANT, and the sheet-sticky flag
//  that selects it.
//
//  The study (spike 012 study-src/renderer.js:47-145) renders film height
//  coupled to the paper tooth: surf = film*relief*100 + tooth*paperDepth*6*
//  max(exp(-film*400), bodyGrain), ±1/±2 px wide-mixed diffuse normals,
//  8-direction groove occlusion at radii 3/7 px, a hue-tinted self-shadow and
//  a flat-paper-subtracted Blinn glint. This quick ports that law as a
//  RESPONSE-GATED display: the shipped text is a GENERATED VARIANT, never a
//  uniform-gated block, so every existing brush keeps the shipped emboss
//  bytes and every shipped pin (emboss/featherNoise/relief) passes unedited.
//
//  Laws pinned here:
//   1. Neutral purity: displayFS / displayLayerFS still carry the shipped
//      emboss block and NONE of the study tokens; the surface-only insertions
//      are generated as empty strings.
//   2. The surface variants carry the study law's content tokens (burial 400,
//      shade lift 0.7, floor/ceiling 0.55/1.45, cavity 0.07, gloss 0.06,
//      shine 33, wide mix 0.8, groove radii 3/7, hue exponent, paper tint
//      0.976/0.035).
//   3. ONE source: displaySurfaceFS and displaySurfaceLayerFS both come from
//      displaySource(layer, surface=true) and share the same study block.
//   4. Declaration parity: the surface display programs declare the SAME ten
//      samplers and the SAME uniforms as the neutral ones — no new sampler
//      (paper.g is the existing uPaper at unit 5) and NO calibration uniform:
//      SOLID_FILM_SCALE / SOLID_PAPER_DEPTH are interpolated into the
//      generated text at generation time.
//   5. Flag plumbing: the flag mirrors `bristleContent` — a private field,
//      part of SheetSnapshot, captured and restored with the sheet,
//      dropped by clear() / resetSheet(), and set ONLY by the first
//      bristle-solid stroke.
//   6. Lazy compile: the surface programs compile on first use inside
//      drawDisplay (`this.surfacePrograms ??=`) and the pick is four-way over
//      surfaceLaw × layerLive — never tied to layerLive's `target === null`.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// The namespace cast keeps a not-yet-exported symbol a clean per-test
// assertion failure instead of a module-load error for the whole suite.
import * as bristleModule from './bristles'
import * as shadersModule from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const RAW_ENGINE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const RAW_SHADERS = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')

/** Remove block and line comments so prose can neither satisfy nor trip a pin. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')
}

const ENGINE = stripComments(RAW_ENGINE)
const SHADERS = stripComments(RAW_SHADERS)

const SHADERS_NS = shadersModule as unknown as {
  displayFS?: string
  displayLayerFS?: string
  displaySurfaceFS?: string
  displaySurfaceLayerFS?: string
  BRISTLE_GATHER?: string
  BRISTLE_GATHER_NEUTRAL?: string
  BRISTLE_GATHER_SURFACE?: string
  bristleDepositFS?: string
  bristleCoverFS?: string
  bristleReliefFS?: string
  bristleCoverLayerFS?: string
  bristleDepositNeutralFS?: string
  bristleCoverNeutralFS?: string
  bristleReliefNeutralFS?: string
  bristleCoverLayerNeutralFS?: string
  bristleDepositSurfaceFS?: string
  bristleCoverSurfaceFS?: string
  bristleReliefSurfaceFS?: string
  bristleCoverLayerSurfaceFS?: string
}
const BRISTLES_NS = bristleModule as unknown as {
  SOLID_TOOTH_LO?: number
  SOLID_TOOTH_HI?: number
  SOLID_FILM_SCALE?: number
  SOLID_PAPER_DEPTH?: number
}

/** The shipped neutral display exports (present since 261125-kvl). */
const displayFS = SHADERS_NS.displayFS ?? ''
const displayLayerFS = SHADERS_NS.displayLayerFS ?? ''
/** The surface variants, asserted exported inside each pin group. */
const surfaceFS = () => {
  const source = SHADERS_NS.displaySurfaceFS
  expect(typeof source, 'displaySurfaceFS is exported').toBe('string')
  return source ?? ''
}
const surfaceLayerFS = () => {
  const source = SHADERS_NS.displaySurfaceLayerFS
  expect(typeof source, 'displaySurfaceLayerFS is exported').toBe('string')
  return source ?? ''
}

/** Slice the source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

/** Every sampler2D name a shader source declares, sorted (grouped declarations split). */
function samplerNames(source: string): string[] {
  const names: string[] = []
  const re = /uniform\s+sampler2D\s+([^;]+);/g
  let match: RegExpExecArray | null
  while ((match = re.exec(source)) !== null) {
    for (const name of match[1]!.split(',')) names.push(name.trim())
  }
  return names.sort()
}

/** Every uniform name a shader source declares, sorted (grouped declarations split). */
function uniformNames(source: string): string[] {
  const names: string[] = []
  const re = /uniform\s+(?:sampler2D|float|vec2|vec3|vec4|int)\s+([^;]+);/g
  let match: RegExpExecArray | null
  while ((match = re.exec(source)) !== null) {
    for (const name of match[1]!.split(',')) names.push(name.trim())
  }
  return names.sort()
}

// Source pins report the missing LITERAL, never the whole source: a raw
// `toContain` would dump the shader into the RED report and break its format.
function expectContains(source: string, needle: string): void {
  expect(source.includes(needle), `missing source text: ${needle}`).toBe(true)
}

function expectNotContains(source: string, needle: string): void {
  expect(source.includes(needle), `unexpected source text: ${needle}`).toBe(false)
}

/** The shipped display law's marker lines, carried by all four variants. */
function expectSharedSink(source: string): void {
  expectContains(source, 'vec3 tSrgb = toSRGB(rgb);')
  expectContains(source, 'float tMin = min(min(tSrgb.r, tSrgb.g), tSrgb.b);')
  expectContains(source, 'vec3 lit = vec3(tMin) + (tSrgb - vec3(tMin)) * shade;')
}

// ---------------------------------------------------------------------------
// 1. Neutral purity — the shipped display bytes are untouched
// ---------------------------------------------------------------------------

describe('the neutral display variants stay byte-identical (261206-dui)', () => {
  it('keeps the shipped emboss block in displayFS and displayLayerFS', () => {
    for (const source of [displayFS, displayLayerFS]) {
      expect(source.length, 'the neutral display export is present').toBeGreaterThan(0)
      expectContains(source, 'float shade = 1.0;')
      expectContains(source, 'const float EMBOSS_GAIN = 2.3;')
      expectContains(source, 'const float EMBOSS_SHADE_MAX = 1.5;')
      expectContains(source, 'shade = clamp(1.0 + (litDelta + specDelta) * (1.0 - uFlat), 0.0, EMBOSS_SHADE_MAX);')
      expectContains(source, 'vec3 n = normalize(vec3((l - r) * uReliefBump, (b - t) * uReliefBump, 1.0));')
      // The five shipped relief taps, unchanged.
      expect((source.match(/texture\(uRelief,/g) ?? []).length, 'the shipped five relief taps').toBe(5)
      // The shipped two normalize calls (the central-difference normal and
      // the reconstructed light vector).
      const block = sliceBetween(source, 'float shade = 1.0;', 'if (uMode == 4){')
      expect((block.match(/normalize\(/g) ?? []).length, 'the shipped two normalizes').toBe(2)
      expectSharedSink(source)
    }
  })

  it('carries none of the study surface tokens', () => {
    for (const source of [displayFS, displayLayerFS]) {
      for (const token of [
        'solidSurf',
        'solidPaint',
        'nSurf',
        'uSolid',
        'max(exp(-h * 400.0), 0.35)',
        'shade = clamp(shade, 0.55, 1.45);',
        'mix(dx1, dx2, 0.8)',
        '0.976 + 0.035',
        '0.07 * 2.0 * occ',
        '0.06 * 0.32',
      ]) {
        expectNotContains(source, token)
      }
    }
  })

  it('generates the surface-only insertions as the empty string', () => {
    // The generator's signature and the four surface-only fragments, each
    // with an empty neutral fallback (the neutral variant pays zero bytes).
    expectContains(SHADERS, 'function displaySource(layer: boolean, surface = false): string {')
    const generator = sliceBetween(SHADERS, 'function displaySource(', 'export const displayFS')
    for (const name of ['surfaceHelpers', 'hueTint', 'paperTint', 'glint']) {
      expect(new RegExp(`const ${name} = surface\\s*\\?`).test(generator), `${name} is surface-gated`).toBe(true)
    }
    // The emboss block is the surface branch's swap: the neutral fallback is
    // the shipped text, the surface branch the study law.
    expect(new RegExp('const embossBlock = surface\\s*\\?').test(generator), 'embossBlock is surface-gated').toBe(true)
    // layerUniforms + layerMix + the four surface-only fragments.
    expect((generator.match(/: '';/g) ?? []).length, 'four surface-only fragments fall back to the empty string').toBe(6)
  })
})

// ---------------------------------------------------------------------------
// 2. The study surface content
// ---------------------------------------------------------------------------

describe('the surface display variants carry the study law (261206-dui)', () => {
  const tokens = [
    // film -> the study's bounded film, surf = film*relief*100 + buried tooth
    'return h * 50.0 + tooth * 0.35 * 6.0 * max(exp(-h * 400.0), 0.35);',
    'return thickness * ',
    'float h = thickness * ',
    // ±1/±2 px central differences, the wide diffuse mix and the study gains
    'float dx1 = (hL1 - hR1) * 0.5;',
    'float dx2 = (hL2 - hR2) * 0.25;',
    'nSurf = normalize(vec3(dx1 * 1.2, dy1 * 1.2, 1.0));',
    'vec3 nd = normalize(vec3(mix(dx1, dx2, 0.8) * 1.8, mix(dy1, dy2, 0.8) * 1.8, 1.0));',
    // 8-direction groove occlusion at radii 3/7 px, light-biased
    'float bias = max(0.05, 0.35 + 0.65 * dot(d, ld));',
    'float rr = j == 1 ? 3.0 : 7.0;',
    'occ = gsum / max(gtotal, 1e-4);',
    // the study's directional shade, cavity and clamp band; LightSettings
    // intensity scales the whole response (0 = unlit, 1 = the study preset)
    'float studyShade = 1.0 + 0.7 * (diff - L.z);',
    'studyShade *= 1.0 - clamp(0.07 * 2.0 * occ, 0.0, 0.5);',
    'shade = clamp(1.0 + uLightIntensity * (studyShade - 1.0), 0.55, 1.45);',
    // the hue-tinted self-shadow (per-channel power below shade 1)
    'vec3(1.0) + 0.25 * chromaT * 3.0 * (1.0 - hueT)',
    // the flat-paper-subtracted Blinn glint: 33 shine, 0.06 gloss, 0.32
    'float specT = max(0.0, pow(max(dot(nSurf, uSpecHalf), 0.0), 33.0) - pow(uSpecHalf.z, 33.0));',
    'uLightIntensity * specT * 0.06 * 0.32 * covT * vec3(1.0, 0.98, 0.94)',
    // the study's paper tint and paper shade
    '(0.976 + 0.035 * paper.g)',
    '1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity',
    // the sheet's document light drives the study shade (no second light)
    'cos(uLightElevation) * cos(uLightAzimuth),',
  ]

  it('emits every study token in both surface variants', () => {
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      for (const token of tokens) expectContains(variant, token)
      // uFlat honesty: a region pick renders the sheet unshaded.
      expectContains(variant, 'if (uFlat < 0.5){')
      expectContains(variant, '(1.0 - uFlat)')
    }
  })

  it('bakes the display calibration into the generated text', () => {
    const filmScale = BRISTLES_NS.SOLID_FILM_SCALE
    const paperDepth = BRISTLES_NS.SOLID_PAPER_DEPTH
    expect(typeof filmScale, 'SOLID_FILM_SCALE is exported').toBe('number')
    expect(typeof paperDepth, 'SOLID_PAPER_DEPTH is exported').toBe('number')
    expect(paperDepth, 'the study preset paper depth').toBe(0.35)
    expect(filmScale! > 0, 'the film scale is positive').toBe(true)
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      expectContains(variant, `float h = thickness * ${filmScale};`)
      expectContains(variant, `tooth * ${paperDepth} * 6.0`)
    }
  })
})

// ---------------------------------------------------------------------------
// 3. ONE source, two variants (and the same shared sink)
// ---------------------------------------------------------------------------

describe('the surface variants come from one generator (261206-dui)', () => {
  it('declares the two surface exports from displaySource(layer, true)', () => {
    expectContains(SHADERS, 'export const displaySurfaceFS = displaySource(false, true);')
    expectContains(SHADERS, 'export const displaySurfaceLayerFS = displaySource(true, true);')
  })

  it('both surface variants share the same study block and sink lines', () => {
    // A contiguous stretch of the study block free of the per-variant relief
    // taps: the normals and the study's shade/clamp.
    const shared = [
      'float dx1 = (hL1 - hR1) * 0.5;\n    float dy1 = (hD1 - hU1) * 0.5;\n    float dx2 = (hL2 - hR2) * 0.25;\n    float dy2 = (hD2 - hU2) * 0.25;\n    nSurf = normalize(vec3(dx1 * 1.2, dy1 * 1.2, 1.0));\n    vec3 nd = normalize(vec3(mix(dx1, dx2, 0.8) * 1.8, mix(dy1, dy2, 0.8) * 1.8, 1.0));',
      'occ = gsum / max(gtotal, 1e-4);\n    float diff = max(0.0, dot(nd, L));\n    float studyShade = 1.0 + 0.7 * (diff - L.z);\n    studyShade *= 1.0 - clamp(0.07 * 2.0 * occ, 0.0, 0.5);\n    shade = clamp(1.0 + uLightIntensity * (studyShade - 1.0), 0.55, 1.45);',
    ]
    for (const chunk of shared) {
      expectContains(surfaceFS(), chunk)
      expectContains(surfaceLayerFS(), chunk)
    }
    expectSharedSink(surfaceFS())
    expectSharedSink(surfaceLayerFS())
  })
})

// ---------------------------------------------------------------------------
// 4. Declaration parity — no new sampler, no calibration uniform
// ---------------------------------------------------------------------------

describe('the surface display programs declare the shipped uniforms (261206-dui)', () => {
  const SHIPPED_SAMPLERS = [
    'uCover', 'uFixedA', 'uFixedB', 'uInkA', 'uInkB',
    'uPaper', 'uRef', 'uRelief', 'uUnderlay', 'uWet',
  ]

  it('declares exactly the shipped ten samplers (paper.g rides uPaper)', () => {
    expect(samplerNames(surfaceFS())).toEqual(SHIPPED_SAMPLERS)
    // The layer variant adds ONLY its shipped four layer samplers.
    expect(samplerNames(surfaceLayerFS())).toEqual([
      'uCover', 'uFixedA', 'uFixedB', 'uInkA', 'uInkB',
      'uLayerA', 'uLayerB', 'uLayerCover', 'uLayerRelief',
      'uPaper', 'uRef', 'uRelief', 'uUnderlay', 'uWet',
    ])
  })

  it('declares the same uniforms as the neutral variants — no calibration uniform', () => {
    expect(uniformNames(surfaceFS())).toEqual(uniformNames(displayFS))
    expect(uniformNames(surfaceLayerFS())).toEqual(uniformNames(displayLayerFS))
    // The one calibration-delivery rule: the display arm is compile-time.
    for (const source of [displayFS, displayLayerFS, surfaceFS(), surfaceLayerFS()]) {
      expectNotContains(source, 'uSolid')
    }
    expectContains(SHADERS, "import { SOLID_FILM_SCALE, SOLID_PAPER_DEPTH } from './bristles'")
  })
})

// ---------------------------------------------------------------------------
// 5. The sheet-sticky surface flag
// ---------------------------------------------------------------------------

describe('the sheet-sticky surfaceLaw flag (261206-dui)', () => {
  it('declares the field and carries it in SheetSnapshot', () => {
    expect((ENGINE.match(/private surfaceLaw = false;/g) ?? []).length).toBe(1)
    const iface = sliceBetween(ENGINE, 'export interface SheetSnapshot {', 'export interface DocState {')
    expectContains(iface, 'surfaceLaw: boolean;')
  })

  it('captures and restores it with the sheet (an adopted bake sheet keeps the law)', () => {
    const capture = sliceBetween(ENGINE, 'captureSheet(): SheetSnapshot {', 'restoreSheet(s: SheetSnapshot): boolean {')
    expectContains(capture, 'surfaceLaw: this.surfaceLaw,')
    const restore = sliceBetween(ENGINE, 'restoreSheet(s: SheetSnapshot): boolean {', 'restore(s: DocumentSnapshot) {')
    expectContains(restore, 'this.surfaceLaw = s.surfaceLaw;')
  })

  it('is dropped by clear() and resetSheet() only', () => {
    // Exactly the two wipe seams; nothing else resets the flag.
    expect((ENGINE.match(/this\.surfaceLaw = false;/g) ?? []).length).toBe(2)
  })

  it('is set ONLY by a bristle-solid stroke, at the first dab', () => {
    expect((ENGINE.match(/this\.surfaceLaw = true;/g) ?? []).length).toBe(1)
    const begin = sliceBetween(ENGINE, 'private beginBristles(radiusValue: number): void {', 'const halfWidthPx =')
    expectContains(begin, "if (this.brush.id === 'bristle-solid') this.surfaceLaw = true;")
  })
})

// ---------------------------------------------------------------------------
// 6. Lazy compile and the four-way display pick
// ---------------------------------------------------------------------------

describe('the surface programs compile lazily (261206-dui)', () => {
  it('declares the lazy pair beside the shipped programs', () => {
    expectContains(ENGINE, "private surfacePrograms: Record<'surface' | 'surfaceLayer', Program> | null = null;")
  })

  it('compiles on first drawDisplay use only, never at construction', () => {
    expect((ENGINE.match(/this\.surfacePrograms \?\?=/g) ?? []).length).toBe(1)
    const draw = sliceBetween(ENGINE, 'private drawDisplay(', 'private render() {')
    expectContains(draw, 'this.surfacePrograms ??= {')
    // The constructor's program literal never mentions the surface exports.
    const constructed = sliceBetween(ENGINE, 'this.programs = {', '};')
    expectNotContains(constructed, 'displaySurfaceFS')
    expectNotContains(constructed, 'displaySurfaceLayerFS')
  })

  it('picks four ways over surfaceLaw × layerLive, independent of layerLive target===null', () => {
    const draw = sliceBetween(ENGINE, 'private drawDisplay(', 'private render() {')
    expectContains(
      draw,
      'let p = layerLive ? this.programs.displayLayer : this.programs.display;\n    if (this.surfaceLaw) {\n      this.surfacePrograms ??= {\n        surface: this.g.program(S.displaySurfaceFS),\n        surfaceLayer: this.g.program(S.displaySurfaceLayerFS),\n      };\n      p = layerLive ? this.surfacePrograms.surfaceLayer : this.surfacePrograms.surface;\n    }',
    )
  })
})

// ---------------------------------------------------------------------------
// 7. The calibration constants
// ---------------------------------------------------------------------------

describe('the Solid Bristle calibration constants (261206-dui)', () => {
  it('declares the four constants beside BRISTLE_GRAIN', () => {
    const lo = BRISTLES_NS.SOLID_TOOTH_LO
    const hi = BRISTLES_NS.SOLID_TOOTH_HI
    expect(typeof lo, 'SOLID_TOOTH_LO is exported').toBe('number')
    expect(typeof hi, 'SOLID_TOOTH_HI is exported').toBe('number')
    expect(lo! > 0 && lo! < 1, 'the tooth band low is a paper.g value').toBe(true)
    expect(hi! > lo!, 'the tooth band spans upward').toBe(true)
    expect(hi! <= 1, 'the tooth band high is a paper.g value').toBe(true)
    // One source: the constants live beside BRISTLE_GRAIN in bristles.ts.
    const source = stripComments(readFileSync(resolve(HERE, 'bristles.ts'), 'utf8'))
    const grainAt = source.indexOf('export const BRISTLE_GRAIN = 1.2;')
    const solidAt = source.indexOf('export const SOLID_TOOTH_LO')
    expect(grainAt, 'BRISTLE_GRAIN is declared').toBeGreaterThanOrEqual(0)
    expect(solidAt, 'the solid constants sit beside BRISTLE_GRAIN').toBeGreaterThan(grainAt)
  })
})

// ---------------------------------------------------------------------------
// 8. The Solid Bristle gather (261206-dui) — paper.g as the tooth
// ---------------------------------------------------------------------------

/** The shipped extended tooth line (the surface variant must replace it). */
const SHIPPED_EXTENDED_HEIGHT = '  float height = mix(grainHeight(css, uAxis), 0.5, rimClean);'
/** The shipped neutral tooth line (never replaced). */
const SHIPPED_NEUTRAL_HEIGHT = '  float height = mix(grainHeight(css, uAxis), 0.5, rimCalm);'
/** The ONE surface tooth line: paper.g mapped into the tooth band, rimClean kept. */
const SOLID_GATHER_HEIGHT =
  '  float height = mix(clamp((texture(uPaper, css / uSheet).g - uSolidToothLo) / max(uSolidToothHi - uSolidToothLo, 1e-4), 0.0, 1.0), 0.5, rimClean);'

const gatherFS = (): string => {
  const source = SHADERS_NS.BRISTLE_GATHER
  expect(typeof source, 'BRISTLE_GATHER is exported').toBe('string')
  return source ?? ''
}
const gatherNeutralFS = (): string => {
  const source = SHADERS_NS.BRISTLE_GATHER_NEUTRAL
  expect(typeof source, 'BRISTLE_GATHER_NEUTRAL is exported').toBe('string')
  return source ?? ''
}
const gatherSurfaceFS = (): string => {
  const source = SHADERS_NS.BRISTLE_GATHER_SURFACE
  expect(typeof source, 'BRISTLE_GATHER_SURFACE is exported').toBe('string')
  return source ?? ''
}

describe('the gather tooth gate is a single-line permutation (261206-dui)', () => {
  it('declares the surface parameter and the surface gather export', () => {
    expectContains(SHADERS, 'export function bristleGatherSource(extended: boolean, surface = false): string {')
    expectContains(SHADERS, 'export const BRISTLE_GATHER_SURFACE = bristleGatherSource(true, true);')
  })

  it('keeps BRISTLE_GATHER and BRISTLE_GATHER_NEUTRAL byte-identical to today', () => {
    // The extended gather keeps its shipped tooth line; the neutral its own.
    expectContains(gatherFS(), SHIPPED_EXTENDED_HEIGHT)
    expectContains(gatherNeutralFS(), SHIPPED_NEUTRAL_HEIGHT)
    for (const source of [gatherFS(), gatherNeutralFS()]) {
      expectNotContains(source, 'uSolidTooth')
      expectNotContains(source, 'css / uSheet')
      expectNotContains(source, 'uniform sampler2D uPaper;')
    }
  })

  it('replaces ONLY the tooth operand in the surface gather', () => {
    const surface = gatherSurfaceFS()
    // The full surface line, exactly once; the shipped line gone.
    expect((surface.match(/float height = mix\(/g) ?? []).length, 'one tooth line').toBe(1)
    expectContains(surface, SOLID_GATHER_HEIGHT)
    expectNotContains(surface, SHIPPED_EXTENDED_HEIGHT)
    // The rimClean mix is preserved, so the feather-edge gesture stays live.
    expectContains(surface, 'rimClean);')
    // The surface-only declarations, exactly once each.
    expectContains(surface, 'uniform sampler2D uPaper;')
    expectContains(surface, 'uniform float uSolidToothLo;')
    expectContains(surface, 'uniform float uSolidToothHi;')
    // Everything else is the extended bytes: the rimClean definition, the stre
    // bands, the cloud and the threshold consumer.
    for (const line of [
      'float rimClean = max(rimCalm, (1.0 - uFeatherEdgeClean) * smoothstep(0.45, 0.75, lateral));',
      'float streaks = valueNoise(vec2(local.x / 11.0, local.y * 0.75)) * 0.65',
      'float cloud = valueNoise(css * 0.12 + 41.0) * 0.45',
      'float threshold = uGrain * (1.0 - height) - 0.25 + featherShift;',
    ]) {
      expectContains(surface, line)
      expectContains(gatherFS(), line)
    }
  })

  it('builds the four surface consumers from the SAME extended text', () => {
    const pairs: Array<[string, string | undefined, string | undefined]> = [
      ['deposit', SHADERS_NS.bristleDepositSurfaceFS, SHADERS_NS.bristleDepositFS],
      ['cover', SHADERS_NS.bristleCoverSurfaceFS, SHADERS_NS.bristleCoverFS],
      ['relief', SHADERS_NS.bristleReliefSurfaceFS, SHADERS_NS.bristleReliefFS],
      ['coverLayer', SHADERS_NS.bristleCoverLayerSurfaceFS, SHADERS_NS.bristleCoverLayerFS],
    ]
    const surface = gatherSurfaceFS()
    for (const [name, surfaceConsumer, extended] of pairs) {
      expect(typeof surfaceConsumer, `${name}: the surface consumer is exported`).toBe('string')
      expect(typeof extended, `${name}: the extended consumer is exported`).toBe('string')
      // ONE replace on the exported extended string — same template text.
      expect(surfaceConsumer, `${name}: composed via one replace`).toBe(
        (extended ?? '').replace(gatherFS(), surface),
      )
      expectContains(surfaceConsumer ?? '', SOLID_GATHER_HEIGHT)
      expectNotContains(surfaceConsumer ?? '', SHIPPED_EXTENDED_HEIGHT)
    }
    // The neutral consumers and the extended aliases stay untouched.
    const neutralPairs: Array<[string | undefined, string | undefined]> = [
      [SHADERS_NS.bristleDepositNeutralFS, SHADERS_NS.bristleDepositFS],
      [SHADERS_NS.bristleCoverNeutralFS, SHADERS_NS.bristleCoverFS],
      [SHADERS_NS.bristleReliefNeutralFS, SHADERS_NS.bristleReliefFS],
      [SHADERS_NS.bristleCoverLayerNeutralFS, SHADERS_NS.bristleCoverLayerFS],
    ]
    for (const [neutral, extended] of neutralPairs) {
      expect(typeof neutral, 'the neutral consumer is exported').toBe('string')
      expect(neutral).toBe((extended ?? '').replace(gatherFS(), gatherNeutralFS()))
    }
    expectContains(SHADERS, 'export const bristleDepositExtendedFS = bristleDepositFS;')
    expectContains(SHADERS, 'export const bristleCoverExtendedFS = bristleCoverFS;')
    expectContains(SHADERS, 'export const bristleReliefExtendedFS = bristleReliefFS;')
    expectContains(SHADERS, 'export const bristleCoverLayerExtendedFS = bristleCoverLayerFS;')
  })
})

// ---------------------------------------------------------------------------
// 9. The brush-strict gather selection and its bindings (261206-dui)
// ---------------------------------------------------------------------------

describe('the gather binds the surface programs brush-strictly (261206-dui)', () => {
  const gatherProgram = sliceBetween(ENGINE, 'private gatherProgram(', 'private featherLawActive()')

  it('declares the lazy surface pair beside the law pair', () => {
    expect((ENGINE.match(/private gatherSurface: Record</g) ?? []).length).toBe(1)
    expect((ENGINE.match(/this\.gatherSurface \?\?=/g) ?? []).length).toBe(1)
  })

  it('selects the surface consumers ONLY for the bristle-solid brush', () => {
    // Brush-strict: the selection reads the brush, never the sheet flag.
    expectContains(gatherProgram, "if (this.brush.id === 'bristle-solid') {")
    expect(gatherProgram.includes('this.surfaceLaw'), 'never the sheet flag').toBe(false)
    expectContains(gatherProgram, 'this.gatherSurface ??= {')
    for (const alias of [
      'S.bristleDepositSurfaceFS',
      'S.bristleCoverSurfaceFS',
      'S.bristleReliefSurfaceFS',
      'S.bristleCoverLayerSurfaceFS',
    ]) expectContains(gatherProgram, alias)
    // Compiles before (and independently of) the feather-law branch.
    expect(gatherProgram.indexOf("this.brush.id === 'bristle-solid'")).toBeLessThan(
      gatherProgram.indexOf('if (!this.featherLawActive())'),
    )
  })

  it('binds paper.g at unit 11 and the two calibration uniforms unconditionally', () => {
    const bind = sliceBetween(ENGINE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    expectContains(bind, 'gl.uniform1i(p.u.uPaper!, g.bindTex(11, this.paper.tex[0]!));')
    expectContains(bind, 'gl.uniform1f(p.u.uSolidToothLo!, SOLID_TOOTH_LO);')
    expectContains(bind, 'gl.uniform1f(p.u.uSolidToothHi!, SOLID_TOOTH_HI);')
    // One calibration-delivery rule: the gather arm is runtime, from bristles.ts.
    expectContains(ENGINE, '  SOLID_TOOTH_LO,')
    expectContains(ENGINE, '  SOLID_TOOTH_HI,')
  })
})
