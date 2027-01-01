// ============================================================
//  solidMarker.test.ts — Solid Bristle Q2b (261206-gjh) + quick 261220-ibm:
//  the per-texel surface-law marker (storage, history, both write paths,
//  capture/restore) and the blended display the per-stroke Emboss law drives.
//  Replaces surfaceLaw.test.ts (the Q2 sheet-sticky re-light, rejected at
//  Studio UAT).
//
//  The Q2 review's rulings, pinned as law here:
//   1. Neutral purity: displayFS / displayLayerFS still carry the shipped
//      emboss block, NONE of the study tokens and NONE of the marker
//      declarations; the surface-only insertions are generated as empty
//      strings, so every shipped program keeps its exact bytes.
//   2. The blended surface carries the study law with a per-stroke amplitude:
//      the surface marker is RG16F — R = the union law weight, G = the
//      gain-weighted numerator written at paint time from the stroke's own
//      Emboss gain — so the display derives solidAmp = G / max(R, 1e-5) per
//      texel and applies it ONCE to the PAINT relief (the neutral shade
//      computed FIRST and verbatim, the study shade mixed per texel by solidW
//      and scaled by solidAmp, the hue/glint terms marker- and
//      amplitude-weighted — exactly zero outside the law footprint or at
//      amplitude 0); quick 261222-tgt: the paper tooth rides the paper-level
//      uPaperEmboss instead (the paperCol paper-tint delta uses the correction
//      form), so amplitude 0 leaves the paint relief flat while the paper
//      tooth still shows.
//   3. ONE source: both surface variants come from displaySource(layer, true).
//   4. Declarations: the surface programs declare uMarker (unit 14); the layer
//      surface arm adds uSolidLive, uSolidLiveGain and uLayerLaw (unit 15).
//      The neutral programs declare NONE of them.
//   5. The marker sheet state: a NINTH LayerId ('marker' after 'lastTouch'),
//      the SEVENTH history format (marker SIXTH), the SIXTH snapshotLayers
//      view, the travel pair before cover and the docTargets pair between
//      last-touch and cover; SHEET lifecycle (capture/restore/clear/reset/
//      resize) carries or drops the bytes AND the markerContent flag;
//      uploadWhole RE-DERIVES the flag from the uploaded bytes.
//   6. Both write paths stamp the SAME per-dab RG union (body-, opacity- and
//      smear-free) for every surface bristle response — BRISTLE_RESPONSE_IDS
//      minus Pen 1B, artist 2026-12-09 (quick 261209-hck): the direct
//      path's dedicated bristleMarker stamp writes R = g.alpha and G = gain ·
//      g.alpha through the marker-gain uniform, and the layer path's
//      third-attachment law channel goes through the merge's fourth pass (the
//      strokeLayerMarkerFS RG union through the same uniform, no
//      uEdgeFade/lateralWeight).
//   7. The display pick is per DRAW by content (markerContent, or a live
//      surface bristle layer), builds the surface programs lazily, binds unit
//      14 and uploads the Emboss gain; the boot asserts >= 16 texture units.
//   8. The retired sheet-sticky boolean (`surfaceLaw`) appears nowhere in
//      Engine.ts — not even in comments on the raw source.
//   9. Undo/redo restores the sheet-sticky content flags: StepMeta carries
//      bristleContent + markerContent, and travel() assigns both AFTER
//      applyWhole/applyDocState. Flow: paint a solid stroke, Clear (records
//      the step BEFORE wiping, then drops bytes + flag), Undo — the marker
//      tiles are restored AND markerContent is true, so drawDisplay's
//      solidPick selects the blended surface program again; Redo restores
//      the Clear state (bytes zeroed, flag false).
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

/** The GLSL float literal the generator emits for an interpolated constant
 *  (GLSL ES has no implicit int -> float: a whole number must carry `.0`). */
const glsl = (value: number): string => (Number.isInteger(value) ? `${value}.0` : String(value))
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
  bristleMarkerFS?: string
  bristleDepositNeutralFS?: string
  bristleCoverNeutralFS?: string
  bristleReliefNeutralFS?: string
  bristleCoverLayerNeutralFS?: string
  bristleMarkerNeutralFS?: string
  bristleDepositSurfaceFS?: string
  bristleCoverSurfaceFS?: string
  bristleReliefSurfaceFS?: string
  bristleCoverLayerSurfaceFS?: string
  bristleMarkerSurfaceFS?: string
  strokeLayerMarkerFS?: string
  strokeLayerClearFS?: string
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
const markerFS = () => {
  const source = SHADERS_NS.bristleMarkerFS
  expect(typeof source, 'bristleMarkerFS is exported').toBe('string')
  return source ?? ''
}
const markerMergeFS = () => {
  const source = SHADERS_NS.strokeLayerMarkerFS
  expect(typeof source, 'strokeLayerMarkerFS is exported').toBe('string')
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

describe('the neutral display variants stay byte-identical (261206-gjh)', () => {
  it('keeps the shipped emboss block in displayFS and displayLayerFS', () => {
    for (const source of [displayFS, displayLayerFS]) {
      expect(source.length, 'the neutral display export is present').toBeGreaterThan(0)
      expectContains(source, 'float shade = 1.0;')
      expectContains(source, 'const float EMBOSS_GAIN = 2.3;')
      expectContains(source, 'const float EMBOSS_SHADE_MAX = 1.5;')
      expectContains(source, 'shade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);')
      expectContains(source, 'vec3 n = normalize(vec3((l - r) * uReliefBump + dn.x, (b - t) * uReliefBump + dn.y, 1.0));')
      // The five shipped relief taps, unchanged.
      expect((source.match(/texture\(uRelief,/g) ?? []).length, 'the shipped five relief taps').toBe(5)
      // The shipped normalize calls: the central-difference normal, the
      // 67-UAT-2 gained shade normal (nShade) and the reconstructed light.
      const block = sliceBetween(source, 'float shade = 1.0;', 'if (uMode == 4){')
      expect((block.match(/normalize\(/g) ?? []).length, 'the three normalizes').toBe(3)
      expectSharedSink(source)
    }
  })

  it('carries none of the study surface or marker tokens', () => {
    for (const source of [displayFS, displayLayerFS]) {
      for (const token of [
        'solidSurf',
        'solidPaint',
        'solidM',
        'solidW',
        'neutralShade',
        'nSurf',
        'uSolid',
        'uMarker',
        'uLayerLaw',
        'uSolidLiveGain',
        'uMarkerGain',
        'uSolidLive',
        'clamp(1.0 + uLightIntensity * (studyShade - 1.0), 0.0, 2.0)',
        'mix(dx1, dx2, 0.8)',
        '0.976 + 0.035',
        '0.07 * 2.0 * occ',
        '0.06 * 0.32',
        'hueSh',
        'hueLit',
        'crestLift',
      ]) {
        expectNotContains(source, token)
      }
    }
  })

  it('generates the surface-only insertions as the empty string', () => {
    // The generator's signature and the surface-only fragments, each with an
    // empty neutral fallback (the neutral variant pays zero bytes).
    expectContains(SHADERS, 'function displaySource(layer: boolean, surface = false): string {')
    const generator = sliceBetween(SHADERS, 'function displaySource(', 'export const displayFS')
    for (const name of ['surfaceUniforms', 'surfaceWeight', 'surfaceHelpers', 'hueTint', 'paperTint', 'glint', 'fondComp', 'neutralGate', 'litLinearCrestGate']) {
      expect(new RegExp(`const ${name} = surface\\s*\\?`).test(generator), `${name} is surface-gated`).toBe(true)
    }
    // The emboss block is the surface branch's swap: the neutral fallback is
    // the shipped text, the surface branch the blended study law.
    expect(new RegExp('const embossBlock = surface\\s*\\?').test(generator), 'embossBlock is surface-gated').toBe(true)
    // layerUniforms + layerMix + the nine surface-only string fragments
    // (including the two 261222-fhh UAT fond pre-compensation fragments and the
    // quick 270101-kz9 litLinear crest gate, review WR-01).
    expect((generator.match(/: '';/g) ?? []).length, 'eleven surface-only fragments fall back to the empty string').toBe(11)
  })
})

// ---------------------------------------------------------------------------
// 2. The blended surface content — gain-weighted study law over the neutral
// ---------------------------------------------------------------------------

describe('the surface display variants carry the blended study law (261206-gjh)', () => {
  const tokens = [
    // film -> the study's THIN film, amplitude-weighted, delivered as surface
    // uniforms (quick 261207-hnq): the defaults are the exported constants.
    'float solidPaint(float thickness, float amp){ return amp * thickness * uSolidFilmScale * uSolidReliefUnits; }',
    // 261222-fhh Law 1: solidSurfC freezes the paper visibility at the CENTER
    // texel (visC computed once before the 8 taps).
    'float solidSurfC(float T, float tooth, float amp, float visC){',
    'return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;',
    'float visC = visRelief(',
    // the RGBA16F marker lanes (quick 261220-ibm + 261222-fhh): R = union law
    // weight, G = gain-weighted numerator, B = gain-weighted burial thickness
    // numerator; solidAmp = G / max(R, 1e-5), solidBury = clamped Z / R.
    'vec3 solidK = texture(uMarker, uv).xyz;',
    'float solidBury = ',
    'float gPaper = mix(1.0, visColorFn(',
    'float solidTooth(vec2 uv){ return clamp((texture(uPaper, uv).g - ',
    // ±1/±2 px central differences, the wide diffuse mix and the study gains
    'float dx1 = (hL1 - hR1) * 0.5;',
    'float dx2 = (hL2 - hR2) * 0.25;',
    `nSurf = normalize(vec3(dx1 * ${glsl(BRISTLES_NS.SOLID_NORMAL_STEEP!)}, dy1 * ${glsl(BRISTLES_NS.SOLID_NORMAL_STEEP!)}, 1.0));`,
    `vec3 nd = normalize(vec3(mix(dx1, dx2, 0.8) * ${glsl(BRISTLES_NS.SOLID_NORMAL_STEEP_FAR!)}, mix(dy1, dy2, 0.8) * ${glsl(BRISTLES_NS.SOLID_NORMAL_STEEP_FAR!)}, 1.0));`,
    // 8-direction groove occlusion at radii 3/7 px, light-biased
    'float bias = max(0.05, 0.35 + 0.65 * dot(d, ld));',
    'float rr = j == 1 ? 3.0 : 7.0;',
    'occ = gsum / max(gtotal, 1e-4);',
    // the hybrid preset's directional shade and cavity
    'float studyShade = 1.0 + uSolidShadeLift * (diff - L.z);',
    'studyShade *= 1.0 - clamp(uSolidCavity * 2.0 * occ, 0.0, 0.5);',
    // The hybrid preset's OWN clamp [0.66, 1.34] and the per-texel blend over
    // the neutral shade
    `float studyShadeC = clamp(1.0 + uLightIntensity * (studyShade - 1.0), ${glsl(BRISTLES_NS.SOLID_SHADE_MIN!)}, ${glsl(BRISTLES_NS.SOLID_SHADE_MAX!)});`,
    'shade = neutralShade + solidW * (studyShadeC - neutralShade);',
    // the shipped neutral shade computed FIRST, its math verbatim
    'float neutralShade = 1.0;',
    'neutralShade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);',
    'neutralCrestGlint = specDelta * (1.0 - uFlat);',
    // the per-texel LAW weight: the marker selects the study law at every
    // gain; the gain scales the PAINT helpers inside (Emboss 0 = flat paint
    // relief — the paper tooth still shows at uPaperEmboss)
    'float solidW = solidM;',
    // the marker- and gain-weighted hue self-shadow (per-channel power)
    'lit = mix(lit, hueLit, solidW);',
    'vec3(1.0) + 0.25 * chromaT * 3.0 * (1.0 - hueT)',
    // 2026-12-18 UAT: the tint scales the WHOLE transmittance (the study's
    // own pig * sh). The Q2b `tMin + (tSrgb - tMin) * ...` form kept the
    // darkest channel fixed, so muted photo browns/greys (a tiny span above
    // the min channel) showed almost no shade while saturated colours shaded
    // fully. Crests take the study's plain sh = shade too.
    'vec3 hueSh = shade < 1.0 ? pow(vec3(shade), vec3(1.0) + 0.25 * chromaT * 3.0 * (1.0 - hueT)) : vec3(shade);',
    'vec3 hueLit = tSrgb * hueSh;',
    // and the surface mode-4 arm expresses the SHADED transmittance as the
    // colour — alpha = 1 - min(lit) — the exact law mode 2's cached sheet
    // carries (the shipped mode-4 arm never read lit, so the hue tint was
    // silently dropped live).
    'float litMin = min(min(lit.r, lit.g), lit.b);',
    'o = vec4(clamp(lit - vec3(litMin), 0.0, 1.0), clamp(1.0 - litMin, 0.0, 1.0));',
    // the marker- and amplitude-weighted flat-paper-subtracted Blinn glint
    'float specT = max(0.0, pow(max(dot(nSurf, uSpecHalf), 0.0), 33.0) - pow(uSpecHalf.z, 33.0));',
    'col += solidW * solidAmp * uLightIntensity * specT * uSolidGloss * 0.32 * covT * vec3(1.0, 0.98, 0.94) * (1.0 - uFlat);',
    // the marker- and amplitude-weighted paper tint / paper shade, uFlat-gated;
    // the tooth is the SAME mapped paper.g the gather and the buried relief use;
    // quick 261222-tgt: the correction form keeps solidAmp on the paint part and
    // rides uPaperEmboss on the paper-tooth component
    'paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper))',
    '1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity',
    // 261222-fhh Law 1: the granulation gate and the paper colour read the
    // per-texel grain visibility gPaper (visColorFn at the texel's T and b).
    'float gPaperGran = mix(1.0, visColorFn(tGran, bGran), wGran);',
    'float gran       = 1.0 + (uGranulation * gPaperGran) * (0.5 - paper.g) * 2.2;',
    'vec3 paperCol = paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, gPaper);',
    // the sheet's document light drives the study shade (no second light)
    'cos(uLightElevation) * cos(uLightAzimuth),',
  ]

  it('emits every study token in both surface variants', () => {
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      for (const token of tokens) expectContains(variant, token)
      // The blended guard: the study block wherever the marker is set — the
      // per-texel paint amplitude lives in solidAmp, so amplitude 0 is a flat
      // paint relief (the paper tooth still shows at uPaperEmboss), never the
      // neutral emboss of the deposited film; uFlat honesty (region pick).
      expectContains(variant, 'if (uFlat < 0.5 && solidW > 0.0){')
      expectContains(variant, '(1.0 - uFlat)')
      // Per-texel amplitude applied ONCE: the eight solidSurfC taps (…,
      // solidAmp, visC) + the center solidPaint + the gsum solidPaint (…,
      // solidAmp) = ten amplitude sites.
      expect((variant.match(/, solidAmp, visC\)/g) ?? []).length, 'eight solidSurfC taps share visC').toBe(8)
      expect((variant.match(/, solidAmp\)/g) ?? []).length, 'two solidPaint call sites').toBe(2)
    }
  })

  it('ships the display calibration as uniforms defaulting to the exported constants (261207-hnq)', () => {
    const filmScale = BRISTLES_NS.SOLID_FILM_SCALE
    const paperDepth = BRISTLES_NS.SOLID_PAPER_DEPTH
    const reliefUnits = BRISTLES_NS.SOLID_RELIEF_UNITS
    const shadeMin = BRISTLES_NS.SOLID_SHADE_MIN
    const shadeMax = BRISTLES_NS.SOLID_SHADE_MAX
    const shadeLift = BRISTLES_NS.SOLID_SHADE_LIFT
    const cavity = BRISTLES_NS.SOLID_CAVITY
    const gloss = BRISTLES_NS.SOLID_GLOSS
    const steep = BRISTLES_NS.SOLID_NORMAL_STEEP
    const steepFar = BRISTLES_NS.SOLID_NORMAL_STEEP_FAR
    for (const [name, value] of Object.entries({
      SOLID_FILM_SCALE: filmScale,
      SOLID_PAPER_DEPTH: paperDepth,
      SOLID_RELIEF_UNITS: reliefUnits,
      SOLID_SHADE_MIN: shadeMin,
      SOLID_SHADE_MAX: shadeMax,
      SOLID_SHADE_LIFT: shadeLift,
      SOLID_CAVITY: cavity,
      SOLID_GLOSS: gloss,
      SOLID_NORMAL_STEEP: steep,
      SOLID_NORMAL_STEEP_FAR: steepFar,
    })) {
      expect(typeof value, `${name} is exported`).toBe('number')
    }
    expect(paperDepth, "the artist's Paper grain").toBe(0.4)
    expect(reliefUnits, "the hybrid preset's Relief height 0.30 x 100").toBe(30)
    expect(shadeLift, "the hybrid preset's shadeLift").toBe(0.5)
    expect(cavity, "the hybrid preset's cavity").toBe(0.035)
    expect(gloss, "the hybrid preset's gloss").toBe(0.03)
    expect(shadeMin, "the hybrid preset's shadeFloor").toBe(0.66)
    expect(shadeMax, "the hybrid preset's shadeMax").toBe(1.34)
    expect(steep, 'the diffuse normal is softened 25 % below 1.2').toBe(0.9)
    expect(steepFar, 'the wide diffuse normal is softened 25 % below 1.8').toBe(1.35)
    // Re-calibrated after the square-tip + anchored-sampler change: the new
    // landed film median is 0.006397 against the study's 0.0051 -> 0.8.
    expect(filmScale, 'the study median film term').toBe(0.8)
    expect(filmScale! > 0, 'the film scale is positive').toBe(true)
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      // Since quick 261207-hnq the calibration is delivered as SURFACE
      // uniforms bound per draw from the engine's tuning bag; the exported
      // constants above are their shipped defaults (DEFAULT_SOLID_TUNING).
      // Every consumer reads the uniform — the compile-time interpolation is
      // gone from the generated text.
      expectContains(
        variant,
        'return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;',
      )
      expectContains(variant, 'float studyShade = 1.0 + uSolidShadeLift * (diff - L.z);')
      expectContains(variant, 'studyShade *= 1.0 - clamp(uSolidCavity * 2.0 * occ, 0.0, 0.5);')
      expectContains(variant, 'specT * uSolidGloss * 0.32')
      // The custom-tooth band, the shade band and the softened normal
      // steepness stay compile-time interpolations (no UI exposes them).
      expectContains(variant, `clamp(1.0 + uLightIntensity * (studyShade - 1.0), ${glsl(shadeMin!)}, ${glsl(shadeMax!)})`)
      expectContains(variant, `dx1 * ${glsl(steep!)}`)
      expectContains(variant, `mix(dx1, dx2, 0.8) * ${glsl(steepFar!)}`)
      // The surface program declares each calibration uniform exactly once.
      for (const name of [
        'uSolidFilmScale',
        'uSolidReliefUnits',
        'uSolidPaperDepth',
        'uSolidShadeLift',
        'uSolidCavity',
        'uSolidGloss',
        'uPaperFond',
        'uPaperEmboss',
      ]) {
        expect(
          (variant.match(new RegExp(`uniform float ${name};`, 'g')) ?? []).length,
          `${name} is declared once`,
        ).toBe(1)
      }
    }
  })

  it('computes the neutral shade first, then the study law over marked texels', () => {
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      // The neutral block sits INSIDE the variant, before the study guard:
      // at solidW 0 (any other brush's paint) the guarded block is skipped
      // and shade is neutralShade exactly. At a marked texel the study law
      // replaces it at EVERY gain (gain 0 = flat paint relief, the paper
      // tooth still shows at uPaperEmboss).
      expectContains(variant, 'const float EMBOSS_GAIN = 2.3;')
      expectContains(variant, 'neutralShade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);')
      expectContains(variant, '\n  float shade = neutralShade;\n  float crestGlint = neutralCrestGlint * (1.0 - solidW);\n  float occ = 0.0;\n  vec3 nSurf = vec3(0.0, 0.0, 1.0);')
      // The corrective uses the hybrid preset's OWN clamp [0.66, 1.34]; the
      // Q2b widened [0.0, 2.0] band was hiding the 10.8x amplitude and must
      // not survive anywhere in the generated text (prose may still name it).
      expectContains(
        variant,
        `clamp(1.0 + uLightIntensity * (studyShade - 1.0), ${glsl(BRISTLES_NS.SOLID_SHADE_MIN!)}, ${glsl(BRISTLES_NS.SOLID_SHADE_MAX!)})`,
      )
      expectNotContains(variant, 'clamp(1.0 + uLightIntensity * (studyShade - 1.0), 0.0, 2.0)')
    }
  })

  it('gates the paper-tint delta by uFlat — a flat read is exactly the neutral paper (WR-02)', () => {
    // At uFlat 1 the study block never runs (shade stays 1, occ 0), so an
    // ungated delta left solidW·solidAmp·(0.035·paper.g − 0.024) on the
    // paper — readFlat() on a marker sheet changed the colour of flat areas.
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      expectContains(
        variant,
        'paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper))',
      )
      // The ungated form must not survive anywhere in the generated text.
      expectNotContains(variant, 'paperCol *= 1.0 + solidW * solidAmp')
    }
  })

  it('adds the Medium relief crest light on the surface arm only (270101-kz9)', () => {
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      // Declared beside crestGlint, AFTER the contiguous nSurf declaration
      // chunk (the chunk pin above stays green).
      expectContains(variant, '\n  vec3 nSurf = vec3(0.0, 0.0, 1.0);\n  float crestLift = 0.0;')
      // Computed inside the study block right after the blended shade, with
      // the calibration constant interpolated through the same glslFloat twin.
      expectContains(
        variant,
        `\n    shade = neutralShade + solidW * (studyShadeC - neutralShade);\n    crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * ${glsl(BRISTLES_NS.RELIEF_CREST_GAIN!)};`,
      )
      // Applied at the transmittance (embedded at the top of the existing
      // fondComp surface template — no new interpolation, neutral bytes stay
      // identical), bounded at the paper white.
      expectContains(
        variant,
        'if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));',
      )
      const computeAt = variant.indexOf('    crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * ')
      const glintAt = variant.indexOf('lit += vec3(crestGlint);')
      const applyAt = variant.indexOf('if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW)')
      const mode5At = variant.indexOf('if (uMode == 5){')
      const mode4At = variant.indexOf('if (uMode == 4){')
      expect(computeAt, 'crest lift compute line').toBeGreaterThanOrEqual(0)
      expect(applyAt, 'crest lift apply line').toBeGreaterThan(computeAt)
      expect(glintAt, 'crest glint line').toBeGreaterThanOrEqual(0)
      expect(applyAt, 'crest lift applies after the crest glint').toBeGreaterThan(glintAt)
      expect(mode5At, 'mode 5 arm').toBeGreaterThan(applyAt)
      expect(mode4At, 'mode 4 arm').toBeGreaterThan(applyAt)
    }
  })
})

// ---------------------------------------------------------------------------
// 3. ONE source, two variants (and the same shared sink)
// ---------------------------------------------------------------------------

describe('the surface variants come from one generator (261206-gjh)', () => {
  it('declares the two surface exports from displaySource(layer, true)', () => {
    expectContains(SHADERS, 'export const displaySurfaceFS = displaySource(false, true);')
    expectContains(SHADERS, 'export const displaySurfaceLayerFS = displaySource(true, true);')
  })

  it('both surface variants share the same study block and sink lines', () => {
    // A contiguous stretch of the study block free of the per-variant relief
    // taps: the normals and the hybrid preset's shade/clamp/blend.
    const steep = glsl(BRISTLES_NS.SOLID_NORMAL_STEEP!)
    const steepFar = glsl(BRISTLES_NS.SOLID_NORMAL_STEEP_FAR!)
    const shadeMin = glsl(BRISTLES_NS.SOLID_SHADE_MIN!)
    const shadeMax = glsl(BRISTLES_NS.SOLID_SHADE_MAX!)
    const shared = [
      `float dx1 = (hL1 - hR1) * 0.5;\n    float dy1 = (hD1 - hU1) * 0.5;\n    float dx2 = (hL2 - hR2) * 0.25;\n    float dy2 = (hD2 - hU2) * 0.25;\n    nSurf = normalize(vec3(dx1 * ${steep}, dy1 * ${steep}, 1.0));\n    vec3 nd = normalize(vec3(mix(dx1, dx2, 0.8) * ${steepFar}, mix(dy1, dy2, 0.8) * ${steepFar}, 1.0));`,
      `occ = gsum / max(gtotal, 1e-4);\n    float diff = max(0.0, dot(nd, L));\n    float studyShade = 1.0 + uSolidShadeLift * (diff - L.z);\n    studyShade *= 1.0 - clamp(uSolidCavity * 2.0 * occ, 0.0, 0.5);\n    float studyShadeC = clamp(1.0 + uLightIntensity * (studyShade - 1.0), ${shadeMin}, ${shadeMax});\n    shade = neutralShade + solidW * (studyShadeC - neutralShade);`,
    ]
    for (const chunk of shared) {
      expectContains(surfaceFS(), chunk)
      expectContains(surfaceLayerFS(), chunk)
    }
    expectSharedSink(surfaceFS())
    expectSharedSink(surfaceLayerFS())
  })

  it('computes the per-texel amplitude as the SAME law-channel union the merge commits', () => {
    // The non-layer arm reads the sheet marker's R (union law weight) and G
    // (gain-weighted numerator); the layer arm unions it with the layer's law
    // channel through the one clamp both the display and the fourth merge pass
    // evaluate — committing changes no pixel.
    expectContains(surfaceFS(), 'float solidM = solidK.x;')
    expectContains(surfaceFS(), 'float solidAmp = solidK.y / max(solidM, 1e-5);')
    expectContains(
      surfaceLayerFS(),
      'float solidL = uSolidLive * clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);',
    )
    expectContains(
      surfaceLayerFS(),
      'float solidM = 1.0 - (1.0 - solidK.x) * (1.0 - solidL);',
    )
    expectContains(
      surfaceLayerFS(),
      'float solidAmp = (solidK.y * (1.0 - solidL) + uSolidLiveGain * solidL) / max(solidM, 1e-5);',
    )
    // No body/opacity factor enters the surface weight.
    expectNotContains(surfaceLayerFS(), 'float solidM = 1.0 - (1.0 - solidK.x) * (1.0 - uSolidLive * uEdgeFade')
  })
})

// ---------------------------------------------------------------------------
// 4. Declarations — uMarker / uSolidLiveGain (and uSolidLive / uLayerLaw)
// ---------------------------------------------------------------------------

describe('the surface display programs declare the marker uniforms (261206-gjh)', () => {
  const SHIPPED_SAMPLERS = [
    'uCover', 'uDecalNormal', 'uFixedA', 'uFixedB', 'uInkA', 'uInkB',
    'uPaper', 'uRef', 'uRelief', 'uUnderlay', 'uWet',
  ]

  it('declares the shipped ten samplers plus uMarker (unit 14)', () => {
    expect(samplerNames(surfaceFS())).toEqual([...SHIPPED_SAMPLERS, 'uMarker'].sort())
    // The layer variant adds its four shipped layer samplers, uMarker and the
    // law-channel read uLayerLaw (unit 15) — and omits the decal normal
    // sampler (67-UAT-2): the program sits exactly on the 16-unit GPU budget,
    // and a live layer never carries a decal normal (deposits are bake-only).
    expect(samplerNames(surfaceLayerFS())).toEqual([
      ...SHIPPED_SAMPLERS.filter((name) => name !== 'uDecalNormal'),
      'uLayerA', 'uLayerB', 'uLayerCover', 'uLayerLaw', 'uLayerRelief',
      'uMarker',
    ].sort())
  })

  it('declares the shipped uniforms plus exactly the surface set', () => {
    // quick 261207-hnq: the six calibration uniforms join the surface set;
    // 261222-fhh UAT adds the fond-alignment flag uPaperFond (surface only).
    const CALIBRATION_UNIFORMS = [
      'uSolidFilmScale',
      'uSolidReliefUnits',
      'uSolidPaperDepth',
      'uSolidShadeLift',
      'uSolidCavity',
      'uSolidGloss',
      'uPaperFond',
      'uPaperEmboss',
    ]
    expect(uniformNames(surfaceFS())).toEqual(
      [...uniformNames(displayFS), 'uMarker', ...CALIBRATION_UNIFORMS].sort(),
    )
    // The layer arm adds uSolidLive, uSolidLiveGain, uSolidLiveBurial (261222-fhh
    // Law 1: the open stroke's own T_bury) and the law sampler too —
    // minus the decal normal sampler (67-UAT-2: the surface+layer variant
    // omits uDecalNormal to stay inside the 16-texture-unit GPU budget).
    expect(uniformNames(surfaceLayerFS())).toEqual(
      [
        ...uniformNames(displayLayerFS).filter((name) => name !== 'uDecalNormal'),
        'uMarker', 'uSolidLive', 'uSolidLiveGain', 'uSolidLiveBurial', 'uLayerLaw', ...CALIBRATION_UNIFORMS,
      ].sort(),
    )
    // The corrective imports only the values the generated text still
    // interpolates — the custom-tooth band, the shade band and the softened
    // normal steepness. The seven calibration values ship as uniforms
    // (defaults in DEFAULT_SOLID_TUNING) and must not reach the shader text
    // through the import block.
    for (const name of [
      'SOLID_NORMAL_STEEP',
      'SOLID_NORMAL_STEEP_FAR',
      'SOLID_SHADE_MAX',
      'SOLID_SHADE_MIN',
      'SOLID_TOOTH_HI',
      'SOLID_TOOTH_LO',
    ]) {
      expectContains(SHADERS, name)
    }
    for (const name of [
      'SOLID_CAVITY',
      'SOLID_FILM_SCALE',
      'SOLID_GLOSS',
      'SOLID_PAPER_DEPTH',
      'SOLID_RELIEF_UNITS',
      'SOLID_SHADE_LIFT',
    ]) {
      expectNotContains(SHADERS, name)
    }
    expectContains(SHADERS, "} from './bristles';")
  })

  it('never declares the marker uniforms in the neutral display programs', () => {
    for (const source of [displayFS, displayLayerFS]) {
      for (const name of ['uMarker', 'uSolidLiveGain', 'uSolidLive', 'uSolidLiveBurial', 'uLayerLaw', 'uPaperFond', 'uPaperEmboss']) {
        expectNotContains(source, name)
      }
    }
  })
})

// ---------------------------------------------------------------------------
// 5. The marker sheet state — allocation, history, lifecycle
// ---------------------------------------------------------------------------

describe('the per-texel surface marker is a sheet-state layer (261206-gjh)', () => {
  it('grows the LayerId union to NINE members, marker after lastTouch', () => {
    const literal = 'export type LayerId = \'inkA\' | \'inkB\' | \'fixedA\' | \'fixedB\' | \'wet\' | \'relief\' | \'cover\' | \'lastTouch\' | \'marker\';'
    expectContains(ENGINE, literal)
    const match = /export type LayerId = ([^;]+);/.exec(ENGINE)
    expect(match, 'the LayerId union is declared').not.toBeNull()
    const members = (match![1] ?? '').split('|').map((m) => m.trim())
    expect(members.length, 'nine members').toBe(9)
    expect(members[7]).toBe("'lastTouch'")
    expect(members[8]).toBe("'marker'")
  })

  it('allocates an RGBA16F HALF_FLOAT_RGBA NEAREST ping-pong pair (261222-fhh)', () => {
    expect((ENGINE.match(/private marker!: DoubleTarget;/g) ?? []).length).toBe(1)
    expectContains(ENGINE, 'this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA], gl.NEAREST);')
  })

  it('adds the marker as the SIXTH entry of the seven-entry pool-0 history list', () => {
    // The ONE allocateHistory pool-0 literal: two pigment, water, thickness,
    // last-touch, marker, cover — seven formats.
    expectContains(
      ENGINE,
      '{ formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_RGBA, HALF_FLOAT_R], documents: 2 }',
    )
    // snapshotLayers() must mirror it positionally: last-touch FIFTH, marker
    // SIXTH, cover SEVENTH and last.
    const snapshot = sliceBetween(ENGINE, 'private snapshotLayers() {', 'private drawSplat(')
    expectContains(
      snapshot,
      'return [this.ink.read.views[0], this.ink.read.views[1], this.wet.read.views[0], this.relief.views[0], this.lastTouch.read.views[0], this.marker.read.views[0], this.cover.read.views[0]];',
    )
    // travel()'s pool-0 map carries the marker pair BEFORE cover.
    expectContains(
      ENGINE,
      '[this.lastTouch.read.views[0], this.lastTouch.write.views[0]], [this.marker.read.views[0], this.marker.write.views[0]], [this.cover.read.views[0], this.cover.write.views[0]]',
    )
    // docTargets puts the marker pair between last-touch and cover (coverage
    // stays last for its committed wipe-order pin).
    expectContains(
      ENGINE,
      'this.lastTouch.read, this.lastTouch.write,\n      this.marker.read, this.marker.write,\n      this.cover.read, this.cover.write];',
    )
  })

  it('carries the marker bytes in captureWhole and restores both halves', () => {
    const capture = sliceBetween(ENGINE, 'private captureWhole(): WholeDoc {', 'private uploadWhole(')
    expectContains(capture, 'marker: read(this.marker.read.views[0], 4),')
    const upload = sliceBetween(ENGINE, 'private uploadWhole(whole: WholeDoc) {', 'invalidateCarry(this.touchCarry);')
    expectContains(upload, 'for (const t of [this.marker.read, this.marker.write]) up(t.tex[0], gl.RGBA, whole.layers.marker);')
  })

  it('RE-DERIVES markerContent from the uploaded bytes (never trusts the record flag)', () => {
    const upload = sliceBetween(ENGINE, 'private uploadWhole(whole: WholeDoc) {', 'invalidateCarry(this.touchCarry);')
    const resetAt = upload.indexOf('this.markerContent = false;')
    const earlyReturn = upload.indexOf('if (!r) return;')
    expect(resetAt, 'the flag is cleared on entry').toBeGreaterThanOrEqual(0)
    expect(earlyReturn, 'the blank-record early return exists').toBeGreaterThan(resetAt)
    expectContains(upload, 'if (mk[i] !== 0) { this.markerContent = true; break; }')
    expectContains(upload, 'const mk = whole.layers.marker;')
  })

  it('carries the flag on SheetSnapshot; restoreSheet keeps the re-derived value (IN-01)', () => {
    const iface = sliceBetween(ENGINE, 'export interface SheetSnapshot {', 'export interface DocState {')
    expectContains(iface, 'markerContent: boolean;')
    // captureSheet fills the record field...
    expectContains(ENGINE, 'markerContent: this.markerContent,')
    // ...but the restore law is "never trusts the record flag": uploadWhole's
    // byte re-derivation stands, and restoreSheet must not overwrite it with
    // the record's value (a persisted record could otherwise resurrect a
    // stale flag).
    const restore = sliceBetween(ENGINE, 'restoreSheet(s: SheetSnapshot): boolean {', 'restore(s: DocumentSnapshot)')
    expectContains(restore, 'this.uploadWhole(whole);')
    expectNotContains(restore, 'markerContent = s.markerContent')
    expectNotContains(ENGINE, 'this.markerContent = s.markerContent;')
  })

  it('drops the flag in clear() and resetSheet() only', () => {
    // Three false-assignments: uploadWhole's entry reset plus the two wipe
    // seams; sets come from the two deposit write paths and the re-derive.
    expect((ENGINE.match(/this\.markerContent = false;/g) ?? []).length).toBe(3)
    expect((ENGINE.match(/this\.markerContent = true;/g) ?? []).length).toBe(3)
    const clear = sliceBetween(ENGINE, '  clear() {', 'this.schedule();')
    expectContains(clear, 'this.markerContent = false;')
    const reset = sliceBetween(ENGINE, '  resetSheet() {', 'this.notifyHistory();')
    expectContains(reset, 'this.markerContent = false;')
  })

  it('carries the marker pair through resizeDocument', () => {
    expectContains(ENGINE, 'lastTouch: this.lastTouch.read, marker: this.marker.read };')
    expectContains(ENGINE, 'copy(old.marker, [this.marker.read, this.marker.write]);')
  })

  it('carries both content flags in StepMeta and restores them after a history move (CR-01)', () => {
    // The undo-after-Clear flow this pins: paint a solid stroke (marker bytes
    // nonzero, markerContent true), Clear (records the step BEFORE wiping,
    // then drops the bytes and the flag), Undo — the history move restores
    // the marker tiles AND the captured flag, so drawDisplay's solidPick
    // selects the blended surface program again instead of rendering the
    // restored paint through the neutral one; Redo restores the Clear state
    // (bytes zeroed, flag false).
    const iface = sliceBetween(ENGINE, 'interface StepMeta {', 'const STROKE_LABEL')
    expectContains(iface, 'bristleContent: boolean;')
    expectContains(iface, 'markerContent: boolean;')
    const meta = sliceBetween(ENGINE, 'private currentMeta(): StepMeta {', 'doc: this.docState(),')
    expectContains(meta, 'bristleContent: this.bristleContent, markerContent: this.markerContent,')
    const travel = sliceBetween(ENGINE, 'private travel(dir:', 'private notifyHistory()')
    const applyWholeAt = travel.indexOf('this.applyWhole(meta.whole')
    const applyDocAt = travel.indexOf('this.applyDocState(meta.doc);')
    const bristleAt = travel.indexOf('this.bristleContent = meta.bristleContent;')
    const markerAt = travel.indexOf('this.markerContent = meta.markerContent;')
    expect(applyWholeAt, 'travel applies the boundary whole').toBeGreaterThanOrEqual(0)
    expect(applyDocAt, 'travel applies the doc state').toBeGreaterThan(applyWholeAt)
    // Restored AFTER applyWhole/applyDocState: a boundary step's upload
    // re-derivation is then set to the captured before-state.
    expect(bristleAt, 'travel restores bristleContent').toBeGreaterThan(applyDocAt)
    expect(markerAt, 'travel restores markerContent').toBeGreaterThan(applyDocAt)
  })

  it('declares the retire note: no beginBristles surface assignment remains', () => {
    // The Q2 sticky assignment is retired: the marker picks the program now.
    expectNotContains(ENGINE, 'surfaceLaw')
  })
})

// ---------------------------------------------------------------------------
// 6. The two write paths — the SAME raw gather alpha, body/opacity-free
// ---------------------------------------------------------------------------

describe('the direct path stamps the raw gather alpha (261206-gjh)', () => {
  // The main body AFTER the gather call: the gather prefix necessarily
  // declares/computes the smear inputs every consumer shares; the STAMP BODY
  // must not read them for its output.
  const markerBody = () => stripComments(markerFS().slice(markerFS().indexOf('Gathered g = gatherBristle(vUv);')))

  it('the dedicated stamp program writes g.alpha, never the cover target', () => {
    expectContains(markerFS(), 'layout(location=0) out vec4 o0;')
    expectContains(markerFS(), 'Gathered g = gatherBristle(vUv);')
    expectContains(markerFS(), 'uniform float uMarkerGain;')
    expectContains(markerFS(), 'uniform float uMarkerBurial;')
    expectContains(markerFS(), 'float a = clamp(g.coverage, 0.0, 1.0);')
    expectContains(markerFS(), 'if (a <= 1e-3) discard;')
    // 261222-fhh: the B lane carries the burial-thickness numerator (burial * alpha).
    expectContains(markerFS(), 'o0 = vec4(g.alpha, uMarkerGain * g.alpha, uMarkerBurial * g.alpha, g.alpha);')
    // Body (uCoverTarget), Opacity and the smear's snapshot never enter the
    // stamp body — checked after the gather call on comment-stripped GLSL so
    // the shared gather prefix and its prose cannot trip the pin.
    expectNotContains(markerBody(), 'uCoverTarget')
    expectNotContains(markerBody(), 'uSmear')
    expectNotContains(markerBody(), 'snapB')
  })

  it('builds the four-variant marker family from the ONE text', () => {
    expectContains(SHADERS, 'export const bristleMarkerExtendedFS = bristleMarkerFS;')
    const gatherFS = SHADERS_NS.BRISTLE_GATHER
    const gatherNeutralFS = SHADERS_NS.BRISTLE_GATHER_NEUTRAL
    const gatherSurfaceFS = SHADERS_NS.BRISTLE_GATHER_SURFACE
    expect(typeof gatherFS, 'BRISTLE_GATHER is exported').toBe('string')
    expect(typeof gatherNeutralFS, 'BRISTLE_GATHER_NEUTRAL is exported').toBe('string')
    expect(typeof gatherSurfaceFS, 'BRISTLE_GATHER_SURFACE is exported').toBe('string')
    const neutral = SHADERS_NS.bristleMarkerNeutralFS
    const surface = SHADERS_NS.bristleMarkerSurfaceFS
    expect(typeof neutral, 'bristleMarkerNeutralFS is exported').toBe('string')
    expect(typeof surface, 'bristleMarkerSurfaceFS is exported').toBe('string')
    expect(neutral).toBe(markerFS().replace(gatherFS!, gatherNeutralFS!))
    expect(surface).toBe(markerFS().replace(gatherFS!, gatherSurfaceFS!))
  })

  it('stamps into the marker target with the union blend in bristleInk', () => {
    const stamp = sliceBetween(ENGINE, "const m = this.gatherProgram('bristleMarker');", 'this.markerContent = true;')
    expectContains(stamp, 'm.bind();')
    expectContains(stamp, 'this.bindGather(m, x, y, r, angle, pr, alongPx, endCap);')
    // The stamp writes the stroke's own gain into the G lane.
    expectContains(stamp, 'gl.uniform1f(m.u.uMarkerGain!, this.surfaceGain());')
    // dst = g.alpha + dst·(1 − g.alpha): a per-dab union of the raw alpha.
    expectContains(stamp, 'gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);')
    expectContains(stamp, 'g.draw(this.marker.read, rect);')
    expectNotContains(stamp, 'uCoverTarget')
  })

  it('selects the marker program through the brush-strict gather map', () => {
    expectContains(ENGINE, 'bristleMarker: this.g.program(S.bristleMarkerSurfaceFS),')
    expectContains(ENGINE, 'bristleMarker: this.g.program(S.bristleMarkerExtendedFS),')
    // quick 261228-moi: the layer fallback marker arm is honest for a print
    // stroke — the four print marker variants ride printGatherProgram's lazy
    // literals beside the three print consumers.
    expectContains(ENGINE, 'bristleMarker: this.g.program(S.bristleMarkerPrintFS),')
    expectContains(ENGINE, 'bristleMarker: this.g.program(S.bristleMarkerPrintCornerFS),')
    expectContains(ENGINE, 'bristleMarker: this.g.program(S.bristleMarkerPrintOffsetFS),')
    expectContains(ENGINE, 'bristleMarker: this.g.program(S.bristleMarkerPrintOffsetCornerFS),')
    // The union type carries the fifth consumer in all thirteen declarations:
    // five gather-map declarations + the gatherProgram `which` parameter +
    // five gatherPrint record fields + the two print-gather signatures
    // (quick 261228-moi adds the print marker arm; quick 261230-suy adds the
    // gatherPrintNeutral field type + the printGatherNeutralProgram signature).
    expect((ENGINE.match(/'bristleCoverLayer' \| 'bristleMarker'/g) ?? []).length).toBe(13)
  })
})

describe('the layer path carries the law in a THIRD attachment (261206-gjh)', () => {
  it('grows layerFilm to THREE attachments', () => {
    expectContains(ENGINE, 'this.layerFilm = g.target(this.dw, this.dh, [HALF_FLOAT_RG, HALF_FLOAT_R, HALF_FLOAT_R], gl.NEAREST);')
  })

  it('strokeLayerClearFS resets the law channel with o2 = vec4(0.0)', () => {
    expectContains(SHADERS, 'layout(location=2) out vec4 o2;')
    expectContains(SHADERS, 'o2 = vec4(0.0);')
  })

  it('bristleCoverLayerFS writes the raw gather alpha into o2', () => {
    expectContains(SHADERS, 'o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);')
  })

  it('blends attachment 2 like the cover (ONE, ONE_MINUS_SRC_ALPHA), never MIN', () => {
    expectContains(ENGINE, 'blend.blend(2, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);')
    // The lateral channel keeps its MIN; the law channel never takes it.
    expectContains(ENGINE, 'blend.equation(1, gl.MIN);')
  })

  it('draws the law channel with the marker program in the no-blend fallback (WR-01)', () => {
    // A view FBO exposes COLOR_ATTACHMENT0 only: drawing the MRT program
    // would land its fragment output 0 (the body/opacity-weighted cover
    // payload) in the law view. The fallback binds the SINGLE-output
    // bristleMarker program — o0 = the raw gather alpha — for view 2.
    const fallback = sliceBetween(ENGINE, 'this.drawView(this.layerFilm!, 0, rect);', 'gl.disable(gl.BLEND);')
    const bindAt = fallback.indexOf("const law = this.gatherProgram('bristleMarker');")
    const gatherAt = fallback.indexOf('this.bindGather(law, x, y, r, angle, pr, alongPx, endCap);')
    const drawAt = fallback.indexOf('this.drawView(this.layerFilm!, 2, rect);')
    expect(bindAt, 'the fallback binds the marker program').toBeGreaterThanOrEqual(0)
    expect(gatherAt, 'the marker program takes the same gather args').toBeGreaterThan(bindAt)
    expect(drawAt, 'view 2 is drawn after the marker bind').toBeGreaterThan(gatherAt)
    expectContains(fallback, 'gl.uniform1f(law.u.uMarkerGain!, this.surfaceGain());')
    // The lateral (view 1) fallback draw is retired with the dead channel.
    expectNotContains(fallback, 'this.drawView(this.layerFilm!, 1, rect);')
  })

  it('the fourth merge pass is the shared strokeLayerMarkerFS union, opacity-free', () => {
    expectContains(ENGINE, 'this.programs.strokeLayerMarker = this.g.program(S.strokeLayerMarkerFS);')
    const merge = sliceBetween(ENGINE, 'const surfaceStroke = isSurfaceBristleResponse(this.brush);', 'this.markerContent = true;')
    expectContains(merge, 'const k = this.programs.strokeLayerMarker;')
    expectContains(merge, 'gl.uniform1i(k.u.uMarkerS!, g.bindTex(0, this.marker.read.tex[0]!));')
    // 261208-ize: the law bind reads the motion mirror while a motion stroke
    // is live (the merge reads the SAME mirror the display shows).
    expectContains(merge, 'gl.uniform1i(k.u.uLayerLaw!, g.bindTex(1, motion ? this.motionFilm!.tex[2]! : this.layerFilm!.tex[2]!));')
    // The live stroke's own gain joins the RG union in pass 4.
    expectContains(merge, 'gl.uniform1f(k.u.uMarkerGain!, this.surfaceGain());')
    expectContains(merge, 'this.edgeBlurUniforms(k);')
    expectContains(merge, 'g.draw(this.marker.write, rect);')
    // The opacity factor never enters the law: no uEdgeFade/lateralWeight bind.
    expectNotContains(merge, 'bindLayerAlpha')
    // The marker carries back to the read half beside the other copy-backs.
    expectContains(ENGINE, 'if (surfaceStroke) g.blit(this.marker.write.views[0]!, rect.x0, rect.y0, this.marker.read.views[0]!, rect.x0, rect.y0, w, h);')
  })

  it('the merge shader is the RG union m_out = 1 − (1 − m_S)(1 − law), no fade', () => {
    const code = stripComments(markerMergeFS())
    expectContains(markerMergeFS(), 'uniform sampler2D uMarkerS, uLayerLaw;')
    expectContains(markerMergeFS(), 'uniform float uMarkerGain;')
    expectContains(markerMergeFS(), 'uniform float uMarkerBurial;')
    expectContains(markerMergeFS(), 'vec3 m = texture(uMarkerS, uv).xyz;')
    expectContains(markerMergeFS(), 'float law = clamp(slbCover(uLayerLaw, uv), 0.0, 1.0);')
    expectContains(markerMergeFS(), 'float w = 1.0 - (1.0 - m.x) * (1.0 - law);')
    // 261222-fhh: the B lane unions like the G lane (burial-thickness numerator).
    expectContains(
      markerMergeFS(),
      'o0 = vec4(w, m.y * (1.0 - law) + uMarkerGain * law, m.z * (1.0 - law) + uMarkerBurial * law, 0.0);',
    )
    // Checked on comment-stripped GLSL (the shared blur block's prose names
    // lateralWeight; the code must not call it).
    expectNotContains(code, 'uEdgeFade')
    expectNotContains(code, 'lateralWeight')
  })
})

// ---------------------------------------------------------------------------
// 7. The display pick, the unit bindings and the boot assert
// ---------------------------------------------------------------------------

describe('drawDisplay picks the blended surface per texel (261206-gjh)', () => {
  it('declares the lazy pair beside the shipped programs', () => {
    expectContains(ENGINE, "private surfacePrograms: Record<'surface' | 'surfaceLayer', Program> | null = null;")
  })

  it('picks by content per DRAW — markerContent, or a live surface bristle layer', () => {
    const draw = sliceBetween(ENGINE, 'private drawDisplay(', 'private render() {')
    expectContains(draw, 'const solidPick = this.markerContent || (layerLive && isSurfaceBristleResponse(this.brush));')
    expectContains(
      draw,
      'let p = layerLive ? this.programs.displayLayer : this.programs.display;\n    if (solidPick) {\n      this.surfacePrograms ??= {\n        surface: this.g.program(S.displaySurfaceFS),\n        surfaceLayer: this.g.program(S.displaySurfaceLayerFS),\n      };\n      p = layerLive ? this.surfacePrograms.surfaceLayer : this.surfacePrograms.surface;\n    }',
    )
    // Compiles on first use only, never at construction.
    expect((ENGINE.match(/this\.surfacePrograms \?\?=/g) ?? []).length).toBe(1)
    const constructed = sliceBetween(ENGINE, 'this.programs = {', '};')
    expectNotContains(constructed, 'displaySurfaceFS')
    expectNotContains(constructed, 'displaySurfaceLayerFS')
  })

  it('binds uMarker at unit 14 and the live gain on the layer arm only', () => {
    const draw = sliceBetween(ENGINE, 'private drawDisplay(', 'private render() {')
    expectContains(draw, 'gl.uniform1i(p.u.uMarker, g.bindTex(14, this.marker.read.tex[0]));')
    // Per-stroke amplitude: the live layer arm unions its own gain through
    // uSolidLiveGain; the committed sheet already carries the G numerator.
    expectContains(draw, 'if (layerLive) gl.uniform1f(p.u.uSolidLiveGain, this.surfaceGain());')
    expectContains(ENGINE, 'private surfaceGain(): number {')
    // Three marker-write binds (stamp, fallback, merge) plus the display arm.
    expect((ENGINE.match(/this\.surfaceGain\(\)/g) ?? []).length).toBe(4)
    expectNotContains(ENGINE, 'uSolidGain')
    expectContains(ENGINE, '  SOLID_EMBOSS_REFERENCE,')
    // Units 14 and 15 have exactly four call sites: drawDisplay's uMarker /
    // uLayerLaw; bindGather's photo-print uPrintA/uPrintB pair (quick
    // 261228-fmr); photoInk's and coverageDeposit's watercolor reveal print
    // pair (quick 261228-moi + 261228-obg).
    expect((ENGINE.match(/bindTex\(14,/g) ?? []).length).toBe(4)
    expect((ENGINE.match(/bindTex\(15,/g) ?? []).length).toBe(4)
  })

  it('binds uSolidLive and uLayerLaw on the layer surface arm only', () => {
    const draw = sliceBetween(ENGINE, 'private drawDisplay(', 'private render() {')
    expectContains(draw, 'if (layerLive) gl.uniform1f(p.u.uSolidLive, isSurfaceBristleResponse(this.brush) ? 1 : 0);')
    // 261208-ize: unit 15 reads the motion mirror while a motion stroke is
    // live — the exact target the commit's pass 4 binds.
    expectContains(draw, 'if (layerLive) gl.uniform1i(p.u.uLayerLaw, g.bindTex(15, motion ? this.motionFilm!.tex[2] : this.layerFilm!.tex[2]));')
  })

  it('asserts at least 16 texture image units at boot', () => {
    expectContains(ENGINE, 'const maxUnits = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) as number;')
    expectContains(ENGINE, 'if (maxUnits < 16) {')
    expectContains(ENGINE, 'needs at least 16.')
  })
})

// ---------------------------------------------------------------------------
// 8. The calibration constants
// ---------------------------------------------------------------------------

describe('the Solid Bristle calibration constants (261206-gjh)', () => {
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
// 9. The Solid Bristle gather (carried) — paper.g as the tooth
// ---------------------------------------------------------------------------

/** The shipped extended tooth line (the surface variant must replace it). */
const SHIPPED_EXTENDED_HEIGHT = '  float height = mix(grainHeight(css, uAxis), 0.5, rimClean);'
/** The shipped neutral tooth line (never replaced). */
const SHIPPED_NEUTRAL_HEIGHT = '  float height = mix(grainHeight(css, uAxis), 0.5, rimCalm);'
/** The ONE surface tooth line: paper.g mapped into the tooth band, rimClean kept, plus 261222-fhh Law 1 deposit burial. */
const SOLID_GATHER_HEIGHT = `  float paperH = clamp((texture(uPaper, css / uSheet).g - uSolidToothLo)
                     / max(uSolidToothHi - uSolidToothLo, 1e-4), 0.0, 1.0);
  float bury = 0.0;
  if (uBurialOn > 0.5) {
    float tPrev         = (uHasReliefRead > 0.5) ? texture(uReliefRead, uv).r : 0.0;
    float buryFromFilm  = smoothstep(0.05 * uSolidBurialThick, uSolidBurialThick, tPrev);
    float edgeMask      = 1.0 - smoothstep(0.40, 0.78, lateral);
    float interiorMask  = smoothstep(0.35, 0.75, body) * edgeMask;
    float buryPress     = smoothstep(0.25, 0.60, uPressure);
    float buryGain      = clamp(uReliefPressure, 0.0, 1.0);
    float buryFromPress = (buryGain <= 0.5 ? 2.0 * buryGain * buryPress : buryPress + (2.0 * buryGain - 1.0) * (1.0 - buryPress)) * interiorMask;
    bury = max(buryFromFilm, buryFromPress);
  }
  float height = mix(paperH, 0.5, max(rimClean, bury));`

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

describe('the gather tooth gate is a single-line permutation (261206-gjh)', () => {
  it('declares the surface parameter and the surface gather export', () => {
    // v6.4 adds the corner parameter: a third, inert-by-default permutation.
    // quick 261213-tpo adds the offset parameter: a fourth, inert-by-default
    // permutation (offset 1 never compiles an offset program).
    // 261217-h8y adds the base parameter: a fifth, inert-by-default
    // permutation (no underlay bound never compiles a base program).
    expectContains(
      SHADERS,
      [
        'export function bristleGatherSource(',
        '  extended: boolean,',
        '  surface = false,',
        '  corner = false,',
        '  offset = false,',
        '  base = false,',
        '): string {',
      ].join('\n'),
    )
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
      // The corrective study sampler is surface-only: its threshold and the
      // LOD-0 mask read may not leak into the other arms.
      expectNotContains(source, 'uTipAlphaLo')
      expectNotContains(source, 'textureLod(uTip')
    }
  })

  it('replaces the tooth operand AND the tip arm in the surface gather', () => {
    const surface = gatherSurfaceFS()
    // The full surface line, exactly once; the shipped line gone.
    expect((surface.match(/float height = mix\(/g) ?? []).length, 'one tooth line').toBe(1)
    expectContains(surface, SOLID_GATHER_HEIGHT)
    expectNotContains(surface, SHIPPED_EXTENDED_HEIGHT)
    // The rimClean mix is preserved, so the feather-edge gesture stays live.
    // 261222-fhh Law 1: the burial joins it inside ONE uBurialOn gate.
    expectContains(surface, 'max(rimClean, bury));')
    // The surface-only declarations, exactly once each.
    expectContains(surface, 'uniform sampler2D uPaper;')
    expectContains(surface, 'uniform float uSolidToothLo;')
    expectContains(surface, 'uniform float uSolidToothHi;')
    // The corrective sampler (261206-gjh), scoped by 2026-12-07 to the Solid
    // Bristle family's own crops (uTipStudyRibbon): the SHIPPED 261203
    // stroke-anchored frame (stroke axis, curvature, along-stretch), LOD 0
    // and the study's smoothstep(0.005, 0.22), with the UPRIGHT texel mapping
    // (V drives the mask's X, the along arc its Y). Every other bound tip
    // falls through to the ARC-anchored stroke-frame law (2026-12-08, the
    // curve fix) with the SAME upright mapping through tipTap and the live
    // sampler rows (both default 0): Sampling unions shifted FULL-SIZE reads
    // along the arc (the artist's S1 pick — the motion row's MAX mechanism at
    // a phase dose; stamp size constant, never a stretch; 0 = the shipped
    // one-chip cadence), Motion blur is a real directional blur of the
    // stroke layer's film in the engine; the mask carries no motion arm.
    // The recorded uTipRotation applies inside tipTap (the
    // stroke frame itself never fans the lanes); the normal Blur row is
    // retired. UAT 2026-12-08 (the artist's text tip): the chip's X must run
    // ACROSS the stroke, its Y along the arc — the first arc candidate's
    // along-X read showed every glyph rotated 90 degrees.
    for (const token of [
      'if (uTipStudyRibbon > 0.5) {',
      'vec2 qs = vec2(dot(p, uTipStrokeAxis), dot(p, vec2(-uTipStrokeAxis.y, uTipStrokeAxis.x))) / uRadius;',
      'float acrossX = qs.x - 0.5 * uTipCurvature * qs.y * qs.y * uRadius;',
      'float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);',
      'float u = along * 0.5 + 0.5;',
      'float v = acrossX * 0.5 + 0.5;',
      'float t = textureLod(uTip, vec2(v, 1.0 - fract(u)), 0.0).r;',
      'return smoothstep(uTipAlphaLo, uTipAlphaHi, t);',
      'float alongPx = uAlongPx - qs.y * hw;',
      'float u = (alongPx / hw) * 0.5 + 0.5;',
      'float t2 = t;',
      // S1 (union-7, the artist's 2026-12-08 pick): six shifted MAX taps +
      // the base over up to one chip cycle, mix-gated to the shipped bytes at
      // Sampling 0; the texture-Y frequency is never multiplied.
      'float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;',
      'tipTap(v, fract(u + sDose * 0.1667), sj)',
      't2 = mix(t2, max(t2, sMax), step(1e-4, uTipSample));',
      // Orientation (UAT 2026-12-08): chip X across, Y along — through the
      // one upright tipTap read (recorded rotation applied in tip space).
      'float tipTap(float across01, float along01, vec2 jitter){',
      'vec2 tq = vec2(across01 - 0.5, 0.5 - along01);',
      'tq = vec2(tq.x * cos(a) - tq.y * sin(a), tq.x * sin(a) + tq.y * cos(a));',
      'float t = tipTap(v, fract(u), sj);',
      'float th = uRough * 0.45;',
      'return smoothstep(th, th + 0.5, t2);',
      'uniform float uTipAlphaLo;',
      'uniform float uTipAlphaHi',
      'uniform float uTipStudyRibbon;',
      'uniform float uTipBlur;',
      'uniform float uTipSample;',
      'uniform float uTipMotionBlur;',
    ]) expectContains(surface, token)
    // The retired seven-tap MAX chain may never return [HEAD=1 EXPECT==0].
    expectNotContains(surface, 'max(max(\n      tipTap')
    // The along-X mapping (the pre-UAT candidate) may not return.
    expectNotContains(surface, 'vec2(fract(u), v)')
    // The retired frequency scaling may never return to the surface gather.
    expectNotContains(surface, 'repeatGain')
    // 2026-12-08: Blur is back as the tip PRE-FILTER (a mip-LOD bias inside
    // tipTap), not the retired smear row.
    expectContains(surface, 'uniform float uTipBlur;')
    expectContains(surface, 'float lod = clamp(uTipBlur, 0.0, 1000.0) * 0.0072;')
    expectNotContains(surface, 'uTipUsedU')
    expectNotContains(surface, 'uTipStampAspect')
    // 261206-q3u: the study branch is phase-free. Slice the branch BEFORE
    // asserting the negative — the gather body legitimately keeps
    // uDisplaceSeed for the Fibers displacement, and the full-source pin
    // would misread it.
    const tipBody = sliceBetween(surface, 'float tipMask(vec2 uv){', 'return smoothstep(uTipAlphaLo, uTipAlphaHi, t);')
    expect(tipBody.length, 'the surface tipMask body slice must exist').toBeGreaterThan(0)
    expectNotContains(tipBody, 'uDisplaceSeed')
    // Every OTHER brush keeps the shipped sampler, byte for byte.
    expectContains(gatherFS(), 'float th = uRough * 0.45;')
    expectContains(gatherNeutralFS(), 'float th = uRough * 0.45;')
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

  it('builds the FIVE surface consumers from the SAME extended text', () => {
    const pairs: Array<[string, string | undefined, string | undefined]> = [
      ['deposit', SHADERS_NS.bristleDepositSurfaceFS, SHADERS_NS.bristleDepositFS],
      ['cover', SHADERS_NS.bristleCoverSurfaceFS, SHADERS_NS.bristleCoverFS],
      ['relief', SHADERS_NS.bristleReliefSurfaceFS, SHADERS_NS.bristleReliefFS],
      ['coverLayer', SHADERS_NS.bristleCoverLayerSurfaceFS, SHADERS_NS.bristleCoverLayerFS],
      ['marker', SHADERS_NS.bristleMarkerSurfaceFS, SHADERS_NS.bristleMarkerFS],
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
      [SHADERS_NS.bristleMarkerNeutralFS, SHADERS_NS.bristleMarkerFS],
    ]
    for (const [neutral, extended] of neutralPairs) {
      expect(typeof neutral, 'the neutral consumer is exported').toBe('string')
      expect(neutral).toBe((extended ?? '').replace(gatherFS(), gatherNeutralFS()))
    }
    expectContains(SHADERS, 'export const bristleDepositExtendedFS = bristleDepositFS;')
    expectContains(SHADERS, 'export const bristleCoverExtendedFS = bristleCoverFS;')
    expectContains(SHADERS, 'export const bristleReliefExtendedFS = bristleReliefFS;')
    expectContains(SHADERS, 'export const bristleCoverLayerExtendedFS = bristleCoverLayerFS;')
    expectContains(SHADERS, 'export const bristleMarkerExtendedFS = bristleMarkerFS;')
  })
})

// ---------------------------------------------------------------------------
// 10. The brush-strict gather selection and its bindings (carried)
// ---------------------------------------------------------------------------

describe('the gather binds the surface programs brush-strictly (261206-gjh)', () => {
  const gatherProgram = sliceBetween(ENGINE, 'private gatherProgram(', 'private featherLawActive()')

  it('declares the lazy surface pair beside the law pair', () => {
    expect((ENGINE.match(/private gatherSurface: Record</g) ?? []).length).toBe(1)
    expect((ENGINE.match(/this\.gatherSurface \?\?=/g) ?? []).length).toBe(1)
  })

  it('selects the surface consumers for every surface bristle response (Pen 1B excluded)', () => {
    // Surface-strict: the selection reads the surface set, never the sheet marker.
    expectContains(gatherProgram, 'if (isSurfaceBristleResponse(this.brush)) {')
    expect(gatherProgram.includes('markerContent'), 'never the sheet marker flag').toBe(false)
    expectContains(gatherProgram, 'this.gatherSurface ??= {')
    for (const alias of [
      'S.bristleDepositSurfaceFS',
      'S.bristleCoverSurfaceFS',
      'S.bristleReliefSurfaceFS',
      'S.bristleCoverLayerSurfaceFS',
      'S.bristleMarkerSurfaceFS',
    ]) expectContains(gatherProgram, alias)
    // Compiles before (and independently of) the feather-law branch.
    expect(gatherProgram.indexOf('if (isSurfaceBristleResponse(this.brush)) {')).toBeLessThan(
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

  it('binds the study stamp threshold from the engine tuning bag (261207-hnq)', () => {
    const bind = sliceBetween(ENGINE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    // Every bundled/imported mask is a full 512² square: no geometry uniform.
    // quick 261207-hnq: the alpha pair rides the engine's tuning bag; the
    // high value stays guarded above the low so the cutoff can never invert.
    expectContains(bind, 'gl.uniform1f(p.u.uTipAlphaLo!, this.solidTuning.alphaLo);')
    expectContains(
      bind,
      'gl.uniform1f(p.u.uTipAlphaHi!, Math.max(this.solidTuning.alphaHi, this.solidTuning.alphaLo + 1e-3));',
    )
    // 2026-12-08: the three sampler rows ride the same bag; Blur is the
    // tipTap mip bias.
    expectContains(bind, 'gl.uniform1f(p.u.uTipBlur!, this.solidTuning.tipBlur);')
    expectContains(bind, 'gl.uniform1f(p.u.uTipSample!, this.solidTuning.tipSample);')
    expectContains(bind, 'gl.uniform1f(p.u.uTipMotionBlur!, this.solidTuning.tipMotionBlur);')
    expectNotContains(bind, 'uTipUsedU')
    expectNotContains(bind, 'uTipStampAspect')
    // The compile-time imports are gone: the values live in the tuning bag.
    expectNotContains(ENGINE, 'SOLID_TIP_ALPHA_HI')
    expectNotContains(ENGINE, 'SOLID_TIP_ALPHA_LO')
    expectNotContains(ENGINE, 'SOLID_TIP_ASPECT,')
    expectNotContains(ENGINE, 'SOLID_TIP_USED_U,')
  })

  it('labels the direct deposit stamp and closes the solid-id gates', () => {
    // The direct stamp (bristleInk) runs the ONE surface marker program for
    // every surface bristle response (quick 261209-hck: Pen 1B excluded) —
    // the SAME gather permutation the deposit ran.
    const ink = sliceBetween(ENGINE, 'private bristleInk(', 'private bristleSnapshot(')
    expectContains(ink, 'if (isSurfaceBristleResponse(this.brush)) {')
    // quick 261209-hck: the two routing counts are independent — the
    // `is` of `isBristleResponse` is not contiguous inside
    // `isSurfaceBristleResponse`, so the surface sites never count twice.
    // quick 261211 (tip-fan-apex-returns): the SEVENTH site is the look-ahead
    // hold gate — it must stay surface-strict (Pen 1B never holds), so it uses
    // the same predicate rather than a looser one. quick 261213-tpo: the
    // stamp-mode gate shares that ONE `surfaceStroke` consultation in trace()
    // instead of adding an eighth site; the tip-offset DAB SCHEDULE
    // (`tipOffsetDabAllowed`, rev 2) is the deliberate EIGHTH — the spaced
    // impressions are a surface law like the gather selection they feed.
    // quick 261222-fhh: the burialOn() gate is the NINTH surface predicate
    // site — surface response && Emboss > 0 && Replace > 0.
    // 261226-qeu: the stamp() Blend guard is the TENTH surface predicate
    // site — a Blend stroke only runs for a surface-bristle response.
    // quick 261228-fmr: the stamp() photo-print guard is the ELEVENTH —
    // a print dab only runs for a surface-bristle response with a photo base.
    // quick 261230-suy: the pen print admission moves that guard onto the
    // nine-bristle predicate (isBristleResponse) — the ten remaining surface
    // sites stay surface-strict, and the guard joins the family-strict set.
    expect((ENGINE.match(/isSurfaceBristleResponse\(this\.brush\)/g) ?? []).length, 'exactly the ten surface gates [HEAD=11 EXPECT==10]').toBe(10)
    expect((ENGINE.match(/isBristleResponse\(this\.brush\)/g) ?? []).length, 'the layer and carrier gates plus the print guard [HEAD=3 EXPECT==4]').toBe(4)
    // The brush-id gates are closed: no `this.brush.id === 'bristle-solid'`
    // survives any path [HEAD=7 EXPECT==0] — the family predicate replaced
    // them. solidFilm deliberately KEEPS the Solid family gate: the
    // pressure-free film and the fixed deposit reference are Solid Bristle's
    // and Solid paint's own (quick 261214).
    expect((ENGINE.match(/this\.brush\.id === 'bristle-solid'/g) ?? []).length, 'no brush-id gate survives [HEAD=7 EXPECT==0]').toBe(0)
    expect((ENGINE.match(/b\.id === 'bristle-solid'/g) ?? []).length, 'no raw brush-id gate survives').toBe(0)
    expect(
      (ENGINE.match(/const solidFilm = SOLID_RESPONSE_IDS\.has\(b\.id\);/g) ?? []).length,
      'solidFilm is gated to the Solid family set',
    ).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// 11. Law 1 (261222-fhh): paper-grain burial, RGBA16F marker lanes, grain gates
// ---------------------------------------------------------------------------

describe('Law 1 paper-grain burial (261222-fhh)', () => {
  it('SOLID_HEIGHT gates the whole burial block behind uBurialOn', () => {
    const surface = gatherSurfaceFS()
    for (const token of [
      'if (uBurialOn > 0.5) {',
      'float tPrev         = (uHasReliefRead > 0.5) ? texture(uReliefRead, uv).r : 0.0;',
      'float buryFromFilm  = smoothstep(0.05 * uSolidBurialThick, uSolidBurialThick, tPrev);',
      'float buryPress     = smoothstep(0.25, 0.60, uPressure);',
      'float buryGain      = clamp(uReliefPressure, 0.0, 1.0);',
      'float buryFromPress = (buryGain <= 0.5 ? 2.0 * buryGain * buryPress : buryPress + (2.0 * buryGain - 1.0) * (1.0 - buryPress)) * interiorMask;',
      'bury = max(buryFromFilm, buryFromPress);',
      'float height = mix(paperH, 0.5, max(rimClean, bury));',
    ]) expectContains(surface, token)
    // The burial block declares its five surface uniforms once.
    for (const name of ['uReliefRead', 'uHasReliefRead', 'uBurialOn', 'uSolidBurialThick', 'uReliefPressure']) {
      expect(
        (surface.match(new RegExp(`uniform (?:sampler2D|float) ${name};`, 'g')) ?? []).length,
        `${name} is declared once`,
      ).toBe(1)
    }
    // The neutral and extended gathers never declare or run the burial block.
    for (const source of [gatherFS(), gatherNeutralFS()]) {
      expectNotContains(source, 'uBurialOn')
      expectNotContains(source, 'uReliefRead')
      expectNotContains(source, 'uSolidBurialThick')
      expectNotContains(source, 'uReliefPressure')
      expectNotContains(source, 'buryGain')
    }
  })

  it('261222-sdc: the gather burial ramp shares the 0.25 / 0.60 taper anchors and rides thicknessGain (261225-gdd; old 0.65 / 0.95 ramp gone)', () => {
    // The deposit taper (reliefTaper) and the gather burial ramp share the
    // same 0.25 / 0.60 pressure anchors; the old 0.65 / 0.95 ramp is gone.
    // 261225-gdd: the ramp rides the thicknessGain twin through uReliefPressure
    // with interiorMask outside the gain.
    expect(SHADERS).not.toMatch(/smoothstep\(0\.65, 0\.95, uPressure\)/)
    expect(RAW_SHADERS).not.toMatch(/smoothstep\(0\.65, 0\.95, uPressure\)/)
    expect(SHADERS).toMatch(
      /float buryFromPress = \(buryGain <= 0\.5 \? 2\.0 \* buryGain \* buryPress : buryPress \+ \(2\.0 \* buryGain - 1\.0\) \* \(1\.0 - buryPress\)\) \* interiorMask;/,
    )
  })

  it('surfaceWeight decodes the B lane into solidBury on both arms', () => {
    expectContains(surfaceFS(), 'vec3 solidK = texture(uMarker, uv).xyz;')
    expectContains(
      surfaceFS(),
      'float solidBury = (solidK.x > 1e-5) ? clamp(solidK.z / solidK.x, 0.004, 0.025) : 0.008;',
    )
    expectContains(
      surfaceLayerFS(),
      'float solidBury = clamp((solidK.z * (1.0 - solidL) + uSolidLiveBurial * solidL) / max(solidM, 1e-5), 0.004, 0.025);',
    )
    expectContains(surfaceLayerFS(), 'uniform float uSolidLiveBurial;')
    expectNotContains(surfaceFS(), 'uSolidLiveBurial')
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      expectContains(variant, 'float gPaper = mix(1.0, visColorFn(')
    }
  })

  it('solidSurfC freezes visC once at the center texel', () => {
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      expectContains(variant, 'float solidSurfC(float T, float tooth, float amp, float visC){')
      expectContains(
        variant,
        'return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;',
      )
      expect((variant.match(/float visC = visRelief\(/g) ?? []).length, 'visC computed once').toBe(1)
      expect((variant.match(/, solidAmp, visC\)/g) ?? []).length, 'eight taps share visC').toBe(8)
      expectNotContains(variant, 'float solidSurf(')
    }
  })

  it('paperColourVis scales the paper texture by vis and paperColour delegates 1.0', () => {
    expectContains(SHADERS, 'vec3 paperColourVis(vec4 paper, vec3 base, float vis){')
    expectContains(SHADERS, 'float t  = uTexture * vis;')
    expectContains(SHADERS, 'vec3 paperColour(vec4 paper, vec3 base){')
    expectContains(SHADERS, 'return paperColourVis(paper, base, 1.0);')
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      expectContains(variant, 'vec3 paperCol = paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, gPaper);')
    }
  })

  it('the gran block reads gPaperGran on the surface arm under a centered study paper tint', () => {
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      expectContains(variant, 'float gPaperGran = mix(1.0, visColorFn(tGran, bGran), wGran);')
      expectContains(variant, 'float gran       = 1.0 + (uGranulation * gPaperGran) * (0.5 - paper.g) * 2.2;')
      expectContains(variant, '0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)')
    }
  })

  it('pre-compensates the surface transmittance against the aligned DOM fond (261222-fhh UAT)', () => {
    // The Studio screen multiplies the engine's own paperSheet (t = 1) by the
    // live canvas; modes 4/2 return before the paper section, so the surface
    // arm rewrites lit when the engine reports an aligned fond (uPaperFond 1).
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      expectContains(variant, 'if ((uMode == 4 || uMode == 2) && uPaperFond > 0.5){')
      expectContains(variant, 'vec3 fondSrb = toSRGB(paperColourT(paper, uPaperTint, 1.0));')
      expectContains(variant, 'vec3 targetSrb = toSRGB(fromSRGB(lit) * paperColourT(paper, uPaperTint, gPaper));')
      expectContains(variant, 'lit = min(targetSrb / max(fondSrb, vec3(1e-4)), vec3(1.0));')
      // Flag-on mode 4 leaves the neutral reconstruction (which reads the
      // uncompensated tSrgb) for the lit-derived branch. quick 270101-kz9: the
      // Medium relief crest light is a lit-only lift — any crestLift > 0 takes
      // the lit-derived else too.
      expectContains(variant, 'if (shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5 && crestLift == 0.0){')
    }
    for (const source of [displayFS, displayLayerFS]) {
      expectNotContains(source, 'fondSrb')
      expectNotContains(source, 'uPaperFond')
    }
    // PAPER_COLOUR stays one helper: paperColourT is the shared body, and
    // paperColourVis/paperColour keep their shipped arithmetic.
    expectContains(SHADERS, 'vec3 paperColourT(vec4 paper, vec3 base, float t){')
    expectContains(SHADERS, 'vec3 paperColourVis(vec4 paper, vec3 base, float vis){')
    expectContains(SHADERS, 'float t  = uTexture * vis;\n  return paperColourT(paper, base, t);')
  })

  it('keeps the neutral display consumer call sites unchanged', () => {
    // The neutral display includes the shared helper definitions
    // (TOOTH_GATE_GLSL + PAPER_COLOUR) but never calls the surface helpers.
    for (const source of [displayFS, displayLayerFS]) {
      expectContains(source, 'float gran = 1.0 + uGranulation * (0.5 - paper.g) * 2.2;')
      expectContains(source, 'vec3 paperCol = paperColour(paper, uMode == 3 ? vec3(1.0) : uPaperTint);')
      for (const token of ['solidSurfC', 'solidBury', 'gPaperGran', 'visC = visRelief', 'paperColourVis(paper, uMode']) {
        expectNotContains(source, token)
      }
    }
    // The two neutral gran occurrences are the template fallback and the
    // neutral consumer itself; the surface arm replaces the text.
    expect(
      (SHADERS.match(/float gran = 1\.0 \+ uGranulation \* \(0\.5 - paper\.g\) \* 2\.2;/g) ?? []).length,
      'the neutral gran literal occurs exactly twice',
    ).toBe(2)
  })

  it('wires the Engine burial binds from burialThickFor', () => {
    expectContains(ENGINE, "import { burialThickFor } from './toothGate';")
    // Three marker-program sites bind uMarkerBurial; the layer display arm
    // binds uSolidLiveBurial.
    expect((ENGINE.match(/uMarkerBurial!/g) ?? []).length, 'three marker burial binds (stamp, fallback, merge)').toBe(3)
    expect((ENGINE.match(/uMarkerBurial!, burialThickFor\(this\.brush\.id\)\)/g) ?? []).length).toBe(3)
    expectContains(ENGINE, 'if (layerLive) gl.uniform1f(p.u.uSolidLiveBurial!, burialThickFor(this.brush.id));')
    const bind = sliceBetween(ENGINE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    expectContains(bind, 'if (p.u.uReliefRead) gl.uniform1i(p.u.uReliefRead, g.bindTex(13, this.layerOpen && this.burialOn() ? this.liveReliefEq!.tex[0]! : this.burialOn() && !this.directLevelActive() ? this.relief.tex[0]! : this.reliefRead.tex[0]!));')
    expectContains(bind, 'gl.uniform1f(p.u.uHasReliefRead!, 1.0);')
    expectContains(bind, 'gl.uniform1f(p.u.uBurialOn!, this.burialOn() ? 1 : 0);')
    expectContains(bind, 'gl.uniform1f(p.u.uSolidBurialThick!, burialThickFor(this.brush.id));')
    expectContains(bind, 'gl.uniform1f(p.u.uReliefPressure!, clamp(this.params.reliefPressure, 0, 1));')
    expectContains(ENGINE, 'private burialOn(): boolean {')
    const gate = sliceBetween(ENGINE, 'private burialOn(): boolean', '}')
    expectContains(gate, 'isSurfaceBristleResponse(this.brush) && this.params.emboss > 0 && this.params.reliefReplace > 0')
  })
})
