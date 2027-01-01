// ============================================================
//  lightResponse.test.ts — Phase 67 (PROJ-14, PROJ-17, D-16..D-22):
//  the emboss/light response law of displaySource.
//
//  Family: source-scan on the existing setup — vitest has no WebGL2, so the
//  exact shader literals are pinned below and the numeric identities are
//  mirrored in pure TS against the same formula the shader writes.
//
//  Laws pinned here:
//   1. EMBOSS_STRIDE 2.0: the four central-difference taps read two document
//      texels out in BOTH emboss arms; a flat field still gives n = (0,0,1)
//      and dot(n, L) - L.z exactly 0 at any intensity (D-18, D-22).
//   2. EMBOSS_SHADE_FLOOR 0.35: the shade clamps the lit delta only
//      (shade = clamp(1.0 + litDelta * (1.0 - uFlat), FLOOR, MAX)) so a shadow
//      side never crushes to black; uFlat 1 yields exactly 1 (D-17, D-22).
//   3. The Blinn sheen leaves the multiplicative shade and rides as the
//      additive crest glint: crestGlint = specDelta * (1.0 - uFlat), added as
//      vec3(crestGlint) to lit after the hue tint (D-16).
//   4. The mode-4 pigment-alpha arm keeps the shipped lines byte-identical
//      under if (shade == 1.0 && crestGlint == 0.0) and derives the
//      straight-alpha lit form (litMin subtraction) otherwise (D-19, D-22).
//   5. litLinear stays exactly rgb while shade == 1.0 && crestGlint == 0.0
//      (the surface arm also requires crestLift == 0.0, quick 270101-kz9)
//      and uses fromSRGB(lit) otherwise (D-22, PROJ-17).
//   6. The light response is physical Lambert contrast: elevation enters only
//      through L, grazing elevation raises |dot(n, L) - L.z| on a fixed slope,
//      high elevation flattens it toward zero, 90 degrees is neutral (D-20).
// ============================================================

import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  displayFS,
  displayLayerFS,
  displaySurfaceFS,
  displaySurfaceLayerFS,
} from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')

/** Slice the source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

// Source pins report the missing LITERAL, never the whole source: a raw
// `toContain` would dump the shader into the RED report and break its format.
function expectContains(source: string, needle: string): void {
  expect(source.includes(needle), `missing source text: ${needle}`).toBe(true)
}

function expectNotContains(source: string, needle: string): void {
  expect(source.includes(needle), `unexpected source text: ${needle}`).toBe(false)
}

const NEUTRAL_VARIANTS: Array<[string, string]> = [
  ['displayFS', displayFS],
  ['displayLayerFS', displayLayerFS],
]
const SURFACE_VARIANTS: Array<[string, string]> = [
  ['displaySurfaceFS', displaySurfaceFS],
  ['displaySurfaceLayerFS', displaySurfaceLayerFS],
]
const ALL_VARIANTS: Array<[string, string]> = [...NEUTRAL_VARIANTS, ...SURFACE_VARIANTS]

const STRIDE_TAPS = [
  'texture(uRelief, uv - vec2(uTexel.x * EMBOSS_STRIDE, 0.0)).x',
  'texture(uRelief, uv + vec2(uTexel.x * EMBOSS_STRIDE, 0.0)).x',
  'texture(uRelief, uv - vec2(0.0, uTexel.y * EMBOSS_STRIDE)).x',
  'texture(uRelief, uv + vec2(0.0, uTexel.y * EMBOSS_STRIDE)).x',
]
// 261222-fhh Law 2: the surface+layer variant reads the equalized live relief
// field directly on unit 7 (`.r`) — the other three variants keep `.x`.
const STRIDE_TAPS_LAYER_SURFACE = STRIDE_TAPS.map((tap) => tap.replace(/\)\.x$/, ').r'))
const strideTapsFor = (name: string) =>
  name === 'displaySurfaceLayerFS' ? STRIDE_TAPS_LAYER_SURFACE : STRIDE_TAPS

const MODE4_LEGACY_LINES = [
  'float alpha = clamp(1.0 - tMin, 0.0, 1.0);',
  'vec3 pigment = alpha > 0.0 ? (tSrgb - vec3(1.0 - alpha)) / alpha : vec3(0.0);',
  'pigment = clamp(pigment, 0.0, 1.0);',
  'o = vec4(pigment * alpha * shade, alpha);',
]

// ---------------------------------------------------------------------------
// 1. Source-scan pins — the exact emboss/light law literals
// ---------------------------------------------------------------------------

describe('displaySource emboss law — wider stride, shadow floor, additive crest glint (PROJ-14, D-16..D-22)', () => {
  it('declares EMBOSS_STRIDE 2.0 and EMBOSS_SHADE_FLOOR 0.35 beside EMBOSS_SHADE_MAX', () => {
    const source = displayFS
    expectContains(source, 'const float EMBOSS_SHADE_MAX = 1.5;')
    expectContains(source, 'const float EMBOSS_STRIDE = 2.0;')
    expectContains(source, 'const float EMBOSS_SHADE_FLOOR = 0.35;')
    expect(source.indexOf('const float EMBOSS_STRIDE = 2.0;')).toBeGreaterThan(
      source.indexOf('const float EMBOSS_SHADE_MAX = 1.5;'),
    )
    expect(source.indexOf('const float EMBOSS_SHADE_FLOOR = 0.35;')).toBeGreaterThan(
      source.indexOf('const float EMBOSS_STRIDE = 2.0;'),
    )
  })

  it('reads the four central-difference taps two document texels out in every variant', () => {
    for (const [name, source] of ALL_VARIANTS) {
      for (const tap of strideTapsFor(name)) {
        expect(source.includes(tap), `${name} missing stride tap: ${tap}`).toBe(true)
      }
    }
    // The old one-texel taps are gone from the neutral emboss block.
    for (const [, source] of NEUTRAL_VARIANTS) {
      const block = sliceBetween(source, 'float shade = 1.0;', 'if (uMode == 4){')
      expectNotContains(block, 'uv - vec2(uTexel.x, 0.0)')
      expectNotContains(block, 'uv + vec2(uTexel.x, 0.0)')
      expectNotContains(block, 'uv - vec2(0.0, uTexel.y)')
      expectNotContains(block, 'uv + vec2(0.0, uTexel.y)')
    }
    // The surface arm's neutral block reads the stride form too (the study
    // block keeps its own ±1/±2 px taps untouched).
    for (const [name, source] of SURFACE_VARIANTS) {
      const neutralBlock = sliceBetween(source, 'float neutralShade = 1.0;', 'float shade = neutralShade;')
      for (const tap of strideTapsFor(name)) expectContains(neutralBlock, tap)
      expectNotContains(neutralBlock, 'uv - vec2(uTexel.x, 0.0)')
    }
  })

  it('clamps the shade at the 0.35 floor and rides the sheen as the additive crest glint', () => {
    for (const [name, source] of NEUTRAL_VARIANTS) {
      expect(source.includes('float crestGlint = 0.0;'), `${name}: crestGlint declaration`).toBe(true)
      expect(source.includes('shade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);'), `${name}: shade clamp line`).toBe(true)
      expect(source.includes('crestGlint = specDelta * (1.0 - uFlat);'), `${name}: crestGlint line`).toBe(true)
      expect(source.includes('lit += vec3(crestGlint);'), `${name}: additive glint line`).toBe(true)
      expect(source.includes('vec3 litLinear = shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit);'), `${name}: litLinear condition`).toBe(true)
    }
    for (const [name, source] of SURFACE_VARIANTS) {
      expect(source.includes('float neutralCrestGlint = 0.0;'), `${name}: neutralCrestGlint declaration`).toBe(true)
      expect(source.includes('neutralShade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);'), `${name}: neutralShade clamp line`).toBe(true)
      expect(source.includes('neutralCrestGlint = specDelta * (1.0 - uFlat);'), `${name}: neutralCrestGlint line`).toBe(true)
      expect(source.includes('float crestGlint = neutralCrestGlint * (1.0 - solidW);'), `${name}: crestGlint declaration`).toBe(true)
      expect(source.includes('lit += vec3(crestGlint);'), `${name}: additive glint line`).toBe(true)
      // quick 270101-kz9 (review WR-01): the surface arm's paper-path neutral
      // shortcut also closes while any crest light is present (crestLift > 0).
      expect(source.includes('vec3 litLinear = shade == 1.0 && crestGlint == 0.0 && crestLift == 0.0 ? rgb : fromSRGB(lit);'), `${name}: litLinear condition`).toBe(true)
    }
  })

  it('adds the crest glint after the hue tint and keeps the glint out of the shade sum', () => {
    for (const [name, source] of ALL_VARIANTS) {
      const litAt = source.indexOf('vec3 lit = vec3(tMin) + (tSrgb - vec3(tMin)) * shade;')
      const glintAt = source.indexOf('lit += vec3(crestGlint);')
      const modeAt = source.indexOf('if (uMode == 4){')
      expect(litAt, `${name}: lit line`).toBeGreaterThanOrEqual(0)
      expect(glintAt, `${name}: glint line`).toBeGreaterThan(litAt)
      expect(modeAt, `${name}: mode 4 arm`).toBeGreaterThan(glintAt)
    }
    // The neutral shade no longer sums specDelta into the multiplicative clamp.
    for (const [, source] of NEUTRAL_VARIANTS) {
      expectNotContains(source, '(litDelta + specDelta)')
    }
    for (const [, source] of SURFACE_VARIANTS) {
      expectNotContains(source, '(litDelta + specDelta)')
    }
  })

  it('adds the Medium relief crest light after the glint on the surface arm only (270101-kz9)', () => {
    for (const [name, source] of SURFACE_VARIANTS) {
      const glintAt = source.indexOf('lit += vec3(crestGlint);')
      const crestAt = source.indexOf('if (crestLift > 0.0) lit = min(')
      const mode5At = source.indexOf('if (uMode == 5){')
      const mode4At = source.indexOf('if (uMode == 4){')
      expect(glintAt, `${name}: glint line`).toBeGreaterThanOrEqual(0)
      expect(crestAt, `${name}: crest light line`).toBeGreaterThan(glintAt)
      expect(crestAt, `${name}: crest light before mode 5`).toBeLessThan(mode5At)
      expect(crestAt, `${name}: crest light before mode 4`).toBeLessThan(mode4At)
    }
    for (const [name, source] of NEUTRAL_VARIANTS) {
      expect(source.includes('crestLift'), `${name}: the neutral arm carries no crest light`).toBe(false)
    }
  })

  it('wraps the shipped mode-4 lines in the neutral guard with the lit-derived else', () => {
    for (const [name, source] of ALL_VARIANTS) {
      const mode4 = sliceBetween(source, 'if (uMode == 4){', 'if (uMode == 2){')
      // 261222-fhh UAT: the surface arms close the neutral guard while the DOM
      // fond is aligned (uPaperFond 1) — they must take the lit-derived else
      // so the pre-compensated lit is not discarded. Neutral variants keep the
      // shipped guard byte-identical. quick 270101-kz9: the surface guard also
      // closes while any Medium relief crest light is present (crestLift > 0),
      // because the crest light is a lit-only lift.
      const guard = name.startsWith('displaySurface')
        ? 'if (shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5 && crestLift == 0.0){'
        : 'if (shade == 1.0 && crestGlint == 0.0){'
      expect(mode4.includes(guard), `${name}: conditional guard`).toBe(true)
      const legacy = sliceBetween(mode4, guard, '} else {')
      for (const line of MODE4_LEGACY_LINES) {
        expect(legacy.includes(line), `${name}: legacy line inside the guard: ${line}`).toBe(true)
      }
      const litElse = sliceBetween(mode4, '} else {', 'return;')
      expect(litElse.includes('float litMin = min(min(lit.r, lit.g), lit.b);'), `${name}: litMin`).toBe(true)
      expect(litElse.includes('o = vec4(clamp(lit - vec3(litMin), 0.0, 1.0), clamp(1.0 - litMin, 0.0, 1.0));'), `${name}: lit-derived straight-alpha`).toBe(true)
      // Alpha is never scaled by the light.
      expect(/alpha\s*\*=\s*shade/.test(mode4), `${name}: alpha must never be scaled by the shade`).toBe(false)
    }
  })

  it('deletes the surfaceMode4 fragment and its interpolation', () => {
    expectNotContains(SHADERS_SOURCE, 'surfaceMode4')
  })
})

// ---------------------------------------------------------------------------
// 2. Numeric mirror — the same arithmetic the shader writes
// ---------------------------------------------------------------------------

type Vec3 = [number, number, number]

const EMBOSS_GAIN = 2.3
const EMBOSS_SHADE_MAX = 1.5
const EMBOSS_SHADE_FLOOR = 0.35

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2])
  return [v[0] / len, v[1] / len, v[2] / len]
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/** vec3 L = normalize(vec3(cos(el)*cos(az), cos(el)*sin(az), sin(el))) */
function lightVector(azimuthDeg: number, elevationDeg: number): Vec3 {
  const azimuth = (azimuthDeg * Math.PI) / 180
  const elevation = (elevationDeg * Math.PI) / 180
  return normalize3([
    Math.cos(elevation) * Math.cos(azimuth),
    Math.cos(elevation) * Math.sin(azimuth),
    Math.sin(elevation),
  ])
}

/** vec3 n = normalize(vec3((l - r) * bump, (b - t) * bump, 1.0)) */
function normalFromTaps(l: number, r: number, b: number, t: number, bump: number): Vec3 {
  return normalize3([(l - r) * bump, (b - t) * bump, 1.0])
}

function litDeltaOf(n: Vec3, L: Vec3, intensity: number, bump: number): number {
  return intensity * (dot3(n, L) - L[2]) * bump * EMBOSS_GAIN
}

function shadeOf(litDelta: number, uFlat: number): number {
  return Math.min(Math.max(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR), EMBOSS_SHADE_MAX)
}

function glintOf(specDelta: number, uFlat: number): number {
  return specDelta * (1.0 - uFlat)
}

describe('light response numeric mirror (PROJ-14, PROJ-17)', () => {
  it('a flat field gives n = (0,0,1) and delta exactly 0 at any intensity', () => {
    const n = normalFromTaps(0.5, 0.5, 0.25, 0.25, 1.0)
    expect(n).toEqual([0, 0, 1])
    for (const [azimuth, elevation] of [[125, 75], [0, 10], [217, 90], [305, 45]] as const) {
      const L = lightVector(azimuth, elevation)
      for (const intensity of [0, 0.5, 2, 4]) {
        expect(litDeltaOf(n, L, intensity, 1.0)).toBe(0)
      }
    }
  })

  it('clamps the shade at the 0.35 floor and the 1.5 cap', () => {
    expect(shadeOf(-4, 0)).toBe(EMBOSS_SHADE_FLOOR)
    expect(shadeOf(-4, 0)).toBe(0.35)
    expect(shadeOf(4, 0)).toBe(EMBOSS_SHADE_MAX)
    expect(shadeOf(4, 0)).toBe(1.5)
  })

  it('uFlat 1 yields shade exactly 1 and glint exactly 0', () => {
    for (const delta of [-4, -0.3, 0, 0.3, 4]) {
      expect(shadeOf(delta, 1)).toBe(1)
    }
    for (const specDelta of [0, 0.06, 1.2]) {
      expect(glintOf(specDelta, 1)).toBe(0)
    }
  })

  it('grazing elevation raises |delta| on a fixed slope over the high elevation', () => {
    const azimuth = 125
    const slope = normalize3([0.5, 0.0, 1.0])
    const grazing = Math.abs(litDeltaOf(slope, lightVector(azimuth, 10), 2, 1.0))
    const high = Math.abs(litDeltaOf(slope, lightVector(azimuth, 75), 2, 1.0))
    expect(grazing).toBeGreaterThan(0)
    expect(high).toBeGreaterThan(0)
    expect(grazing).toBeGreaterThan(high)
  })

  it('elevation 90 puts L = (0,0,1) and delta exactly 0 on a flat field', () => {
    const L = lightVector(125, 90)
    expect(L[2]).toBe(1)
    expect(L[0]).toBeCloseTo(0, 15)
    expect(L[1]).toBeCloseTo(0, 15)
    expect(litDeltaOf(normalFromTaps(0.25, 0.25, 0.5, 0.5, 1.0), L, 2, 1.0)).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// 3. Relief shade export mode (PROJ-14, D-19, D-22)
// ---------------------------------------------------------------------------

const MODE5_LINE =
  'o = vec4(floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0, clamp(crestGlint, 0.0, 1.0), 0.0, 1.0);'
const OUT_OF_SHEET_MODE5 =
  'o = (uMode == 2 || uMode == 4) ? vec4(0.0) : (uMode == 5 ? vec4(128.0 / 255.0, 0.0, 0.0, 1.0) : vec4(uShadow > 0.0 ? desk(gl_FragCoord.xy) : uDesk, 1.0));'
const UMODE_COMMENT =
  '// 0 screen, 1 export on paper, 2 export transparent, 3 export on white, 4 display pigment alpha, 5 relief shade export'

const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const PORT_RELATIVE =
  '../../../../app/src/components/physic-paint/engine/aquarelleEnginePort.ts'
const PORT_SOURCE = existsSync(resolve(HERE, PORT_RELATIVE))
  ? readFileSync(resolve(HERE, PORT_RELATIVE), 'utf8')
  : null

describe('relief shade export mode (PROJ-14, D-19, D-22)', () => {
  it('early-returns the encoded shade and crest glint in all four display variants', () => {
    for (const [name, source] of ALL_VARIANTS) {
      expectContains(source, 'if (uMode == 5){')
      const mode5 = sliceBetween(source, 'if (uMode == 5){', 'if (uMode == 4){')
      expect(mode5.includes(MODE5_LINE), `${name}: mode-5 encoding line`).toBe(true)
      expect(mode5.includes('return;'), `${name}: mode-5 early return`).toBe(true)
      const glintAt = source.indexOf('lit += vec3(crestGlint);')
      const mode5At = source.indexOf('if (uMode == 5){')
      const mode4At = source.indexOf('if (uMode == 4){')
      expect(glintAt, `${name}: glint line`).toBeGreaterThanOrEqual(0)
      expect(mode5At, `${name}: mode 5 after the glint`).toBeGreaterThan(glintAt)
      expect(mode4At, `${name}: mode 5 before mode 4`).toBeGreaterThan(mode5At)
    }
  })

  it('returns the encoded neutral 128 byte for out-of-sheet texels and keeps the compositor clear', () => {
    for (const [name, source] of ALL_VARIANTS) {
      const outOfSheet = sliceBetween(source, 'if (uv.x < 0.0', 'return;')
      expect(outOfSheet.includes('o = (uMode == 2 || uMode == 4) ? vec4(0.0)'), `${name}: preserved clear substring`).toBe(true)
      expect(outOfSheet.includes('uMode == 5 ? vec4(128.0 / 255.0, 0.0, 0.0, 1.0)'), `${name}: mode-5 neutral branch`).toBe(true)
      expectContains(source, OUT_OF_SHEET_MODE5)
    }
  })

  it('names the relief shade export in the uMode uniform comment', () => {
    for (const [name, source] of ALL_VARIANTS) {
      expect(source.includes(UMODE_COMMENT), `${name}: uMode comment`).toBe(true)
    }
  })

  it('Engine maps reliefShade to mode 5 and ExportBackground carries the member', () => {
    expectContains(
      ENGINE_SOURCE,
      'const MODE = { screen: 0, paper: 1, transparent: 2, white: 3, pigment: 4, reliefShade: 5 } as const;',
    )
    expectContains(
      ENGINE_SOURCE,
      "export type ExportBackground = 'transparent' | 'paper' | 'white' | 'pigment' | 'coverage' | 'reliefShade';",
    )
  })

  it('mirrors reliefShade in the app port union', () => {
    if (PORT_SOURCE === null) return
    expectContains(
      PORT_SOURCE,
      "export type AquarelleExportBackground = 'transparent' | 'paper' | 'white' | 'pigment' | 'coverage' | 'reliefShade';",
    )
  })

  it('encodes shade 1.0 as byte 128, floor 0.35 as 45 and cap 1.5 as 192', () => {
    expect(encodeShadeByte(1.0)).toBe(128)
    expect(encodeShadeByte(0.35)).toBe(45)
    expect(encodeShadeByte(1.5)).toBe(192)
  })

  it('keeps the encoded shade channel inside [0, 1] across the clamped shade range', () => {
    for (const shade of [0.35, 0.5, 0.75, 1.0, 1.25, 1.5]) {
      const channel = encodeShadeByte(shade) / 255
      expect(channel).toBeGreaterThanOrEqual(0)
      expect(channel).toBeLessThanOrEqual(1)
    }
  })
})

function encodeShadeByte(shade: number): number {
  return Math.floor(128.0 + (shade - 1.0) * 128.0 + 0.5)
}
