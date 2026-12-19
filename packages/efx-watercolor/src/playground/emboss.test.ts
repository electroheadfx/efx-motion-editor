// ============================================================
//  Paint thickness lighting + engine light state (Phase 64,
//  MED-15 / MED-18).
//
//  Family: source-scan on the existing setup — no new config. vitest has
//  no WebGL2, so no uniform can be read back and no frame can be drawn
//  here; what a source scan CAN prove is pinned below, and the byte-level
//  proof (emboss 0 and light intensity 0 each reproduce the pre-milestone
//  render) lives in probe/medium-engine against
//  baselines/neutral-identity.json.
//
//  Laws pinned here:
//   1. displayFS samples the thickness field once plus its four two-texel
//      stride neighbours (EMBOSS_STRIDE, Phase 67 D-18) in document space
//      and builds the same central-difference normal paperLightFS uses.
//   2. The lit delta keeps the `- L.z` zero-gradient subtraction and the
//      intensity only multiplies, so a flat or unlit field shades to
//      exactly 1.0 on every mode; the shade clamps at EMBOSS_SHADE_FLOOR
//      (0.35, Phase 67 D-17) so a shadow side never crushes to black.
//   3. uFlat gates the lit delta and the crest glint only (a region pick
//      reads the unshaded sheet), and no second flat uniform exists.
//   4. Engine holds the light in degrees, clamps it, rejects non-finite
//      input, redraws only on a real change and never touches params or
//      the deposit.
//   5. DEFAULT_LIGHT is the artist's 125/75/2 (2026-12-07), a whole-degree
//      unit vector. The sheet's grain keeps paperLightFS's baked direction;
//      the panel lights the PAINT response only.
//   6. The thickness sampler binds at texture unit 7 and the four light
//      uniforms are set on every display draw, in radians.
//   7. Mode 4 derives pigment alpha from the unshaded reconstruction under
//      the neutral condition (shade 1, zero glint) and the lit-derived
//      straight-alpha form otherwise.
//   8. 261128-fm3, Phase 67 D-16: a view-fixed Blinn sheen rides as the
//      additive crest glint outside the multiplicative shade clamp — one
//      CPU-built half-vector uniform, thickness-gated, exactly 0 on a flat
//      field / intensity 0 / bump 0 / uFlat 1, zero extra fetches, and both
//      display variants carry the identical term by construction.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { displayFS, displayLayerFS } from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const INDEX_SOURCE = readFileSync(resolve(HERE, 'index.ts'), 'utf8')

/** Slice the source between two literal anchors; throws when absent. */
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string {
  const start = source.indexOf(startAnchor)
  expect(start, `anchor not found: ${startAnchor}`).toBeGreaterThanOrEqual(0)
  const end = source.indexOf(endAnchor, start + startAnchor.length)
  expect(end, `anchor not found after start: ${endAnchor}`).toBeGreaterThan(start)
  return source.slice(start, end)
}

/** The template-literal body of one exported shader in shaders.ts. displayFS
 *  is emitted by displaySource(false) (261125-kvl Task 4), so it is read from
 *  the export itself — byte-identical to the pre-change template body. */
function shaderSource(name: string): string {
  if (name === 'displayFS') return displayFS
  const decl = SHADERS_SOURCE.indexOf(`export const ${name} = `)
  expect(decl, `shader ${name} not declared`).toBeGreaterThanOrEqual(0)
  const open = SHADERS_SOURCE.indexOf('`', decl)
  const close = SHADERS_SOURCE.indexOf('`;', open + 1)
  expect(open, `shader ${name} template literal not opened`).toBeGreaterThan(decl)
  expect(close, `shader ${name} template literal not closed`).toBeGreaterThan(open)
  return SHADERS_SOURCE.slice(open + 1, close)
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

// Source pins report the missing LITERAL, never the whole source: a raw
// `toContain` would dump the shader into the RED report and break its format.
function expectContains(source: string, needle: string): void {
  expect(source.includes(needle), `missing source text: ${needle}`).toBe(true)
}

function expectNotContains(source: string, needle: string): void {
  expect(source.includes(needle), `unexpected source text: ${needle}`).toBe(false)
}

// The label is spelled out rather than derived from the pattern: a regex
// literal in a failure message trips the TAP report's YAML strictness.
function expectMatches(source: string, pattern: RegExp, label: string): void {
  expect(pattern.test(source), `missing source pattern: ${label}`).toBe(true)
}

// ---------------------------------------------------------------------------
// 1. The emboss block in the display composite
// ---------------------------------------------------------------------------

describe('displayFS emboss block (MED-15)', () => {
  it('declares the thickness sampler, the four light uniforms and the half-vector, and reuses uFlat', () => {
    const source = shaderSource('displayFS')
    expectContains(source, 'uniform sampler2D uRelief;')
    expectContains(source, 'uniform float uLightAzimuth, uLightElevation, uLightIntensity, uReliefBump;')
    // 261128-fm3: the sheen's only new input — ONE CPU-built half-vector.
    expectContains(source, 'uniform vec3 uSpecHalf;')
    const names = uniformNames(source)
    for (const name of ['uRelief', 'uLightAzimuth', 'uLightElevation', 'uLightIntensity', 'uReliefBump', 'uSpecHalf']) {
      expect(names, `uniform ${name} not declared`).toContain(name)
    }
    // One flat gate serves the declaration, the binding and the formula.
    expect(names.filter((name) => name.toLowerCase().includes('flat'))).toEqual(['uFlat'])
  })

  it('derives the normal from a two-texel-stride central difference (Phase 67 D-18)', () => {
    const source = shaderSource('displayFS')
    expectContains(source, 'float c = texture(uRelief, uv).x;')
    expectContains(source, 'texture(uRelief, uv - vec2(uTexel.x * EMBOSS_STRIDE, 0.0)).x')
    expectContains(source, 'texture(uRelief, uv + vec2(uTexel.x * EMBOSS_STRIDE, 0.0)).x')
    expectContains(source, 'texture(uRelief, uv - vec2(0.0, uTexel.y * EMBOSS_STRIDE)).x')
    expectContains(source, 'texture(uRelief, uv + vec2(0.0, uTexel.y * EMBOSS_STRIDE)).x')
    // Phase 67 UAT (normal-detail mix): the decal normal-detail xy joins the
    // Height-derived slope in the SAME normal (exact 0 when uDecalNormalOn is 0).
    expectContains(source, 'vec2 dn = uDecalNormalOn > 0.5 ? texture(uDecalNormal, uv).rg * DECAL_NORMAL_GAIN : vec2(0.0);')
    expectContains(source, 'vec3 n = normalize(vec3((l - r) * uReliefBump + dn.x, (b - t) * uReliefBump + dn.y, 1.0));')
    // The same law paperLightFS lights the paper with: one fixed texel radius.
    expectContains(shaderSource('paperLightFS'), 'vec3 n = normalize(vec3((l - r) * uBump, (b - t) * uBump, 1.0));')
  })

  it('samples the gradient in document space, so zoom and pan cannot move the shade', () => {
    const source = shaderSource('displayFS')
    // Canvas pixels reach the shading only through ONE document-uv mapping...
    expectContains(source, 'vec2 uv = (gl_FragCoord.xy - uView.xy) / uView.zw;')
    const block = sliceBetween(source, 'float shade = 1.0;', 'if (uMode == 4){')
    // ...and the four neighbours are EMBOSS_STRIDE DOCUMENT texels away, never
    // one canvas pixel, so a zoom or pan changes the sampling footprint but not
    // the document-space gradient it measures (no shimmer, no crawl).
    expectNotContains(block, 'uView')
    expectNotContains(block, 'uDpr')
    for (const offset of [
      'uv - vec2(uTexel.x * EMBOSS_STRIDE, 0.0)',
      'uv + vec2(uTexel.x * EMBOSS_STRIDE, 0.0)',
      'uv - vec2(0.0, uTexel.y * EMBOSS_STRIDE)',
      'uv + vec2(0.0, uTexel.y * EMBOSS_STRIDE)',
    ]) {
      expectContains(block, `texture(uRelief, ${offset}).x`)
    }
    // uTexel is the document texel (1/dw, 1/dh), set at the one display
    // boundary — never a zoom- or dpr-derived step.
    expectContains(ENGINE_SOURCE, 'gl.uniform2f(p.u.uTexel, 1 / this.dw, 1 / this.dh);')
  })

  it('applies the shade in pigment space on every mode and keeps the alpha unlit', () => {
    const source = shaderSource('displayFS')
    expectContains(source, 'vec3 tSrgb = toSRGB(rgb);')
    expectContains(source, 'float tMin = min(min(tSrgb.r, tSrgb.g), tSrgb.b);')
    expectContains(source, 'vec3 lit = vec3(tMin) + (tSrgb - vec3(tMin)) * shade;')
    expectContains(source, 'o = vec4(lit, 1.0);')
    // 2026-11-21: mode 4's alpha is the committed darkness alpha (parity with
    // the cached-base conversion), still unlit.
    expectContains(source, 'float alpha = clamp(1.0 - tMin, 0.0, 1.0);')
    expectContains(source, 'vec3 litLinear = shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit);')
    // Scaling the linear transmittance darkened the darkest bands into an
    // outline and gave the stored sheet's cached base a lit alpha.
    expectNotContains(source, 'rgb *= shade;')
  })

  it('keeps the - L.z zero-gradient term and makes the intensity a multiplier only', () => {
    const source = shaderSource('displayFS')
    expectContains(source, 'float litDelta = uLightIntensity * (dot(nShade, L) - L.z) * uReliefBump * EMBOSS_GAIN;')
    // An additive offset would brighten a flat field; the emboss is a gradient term.
    expect(/litDelta\s*=\s*uLightIntensity\s*\+/.test(source), 'litDelta must multiply, never offset').toBe(false)
    // The unlit fallback is exactly 1.0, and the clamp ceiling is a named constant.
    expectContains(source, 'float shade = 1.0;')
    expectContains(source, 'const float EMBOSS_GAIN = 2.3;')
    expectContains(source, 'const float EMBOSS_SHADE_MAX = 1.5;')
    expectContains(source, 'const float EMBOSS_SHADE_FLOOR = 0.35;')
    expectContains(source, 'shade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);')
    // The shade is computed AFTER the granulation gate, so k never sees it.
    expect(source.indexOf('a *= k; b *= k;')).toBeLessThan(source.indexOf('float shade = 1.0;'))
  })

  it('reconstructs the unit light vector from the two angles, in radians, at the engine boundary', () => {
    const source = shaderSource('displayFS')
    expectContains(source, 'vec3 L = normalize(vec3(')
    expectContains(source, 'cos(uLightElevation) * cos(uLightAzimuth),')
    expectContains(source, 'cos(uLightElevation) * sin(uLightAzimuth),')
    expectContains(source, 'sin(uLightElevation)));')
    // The engine hands the shader radians; the shader never converts again.
    expectNotContains(source, 'radians(')
  })

  it('shades once in pigment space before the early returns, and mode 4 derives alpha from the unshaded reconstruction', () => {
    const source = shaderSource('displayFS')
    expectContains(source, 'vec3 lit = vec3(tMin) + (tSrgb - vec3(tMin)) * shade;')
    const litAt = source.indexOf('vec3 lit = vec3(tMin)')
    expect(litAt).toBeGreaterThan(source.indexOf('${displayBasisGLSL()}'))
    // The shade lands on the transmittance exactly once, after the
    // reconstruction and before every consumer that reads it.
    expect(litAt).toBeLessThan(source.indexOf('if (uMode == 4){'))
    expect(source.match(/vec3 lit = vec3\(tMin\)/g) ?? []).toHaveLength(1)

    // Mode 4's early return keeps the shipped reconstruction on the neutral
    // condition (shade 1, zero glint) and derives straight alpha from lit
    // otherwise; alpha is byte-for-byte untouched.
    const mode4 = sliceBetween(source, 'if (uMode == 4){', 'if (uMode == 2){')
    // 261128-fm3, Phase 67 D-16: the sheen rides the additive crest glint
    // folded into lit upstream of every mode — mode 4 inherits it through the
    // lit transmittance, never as a local term.
    expectNotContains(mode4, 'specDelta')
    expectContains(mode4, 'if (shade == 1.0 && crestGlint == 0.0){')
    expectContains(mode4, 'float litMin = min(min(lit.r, lit.g), lit.b);')
    // The reconstruction is over WHITE through the darkness alpha — the same
    // formula the committed sheet's transmittance conversion applies.
    expectContains(mode4, 'vec3 pigment = alpha > 0.0 ? (tSrgb - vec3(1.0 - alpha)) / alpha : vec3(0.0);')
    expectContains(mode4, 'pigment = clamp(pigment, 0.0, 1.0);')
    expectContains(mode4, 'o = vec4(pigment * alpha * shade, alpha);')
    expect(/alpha\s*\*=\s*shade/.test(mode4), 'alpha must never be scaled by the shade').toBe(false)

    // Mode 2 keeps its early return, on the SAME lit transmittance — the
    // cached-base round-trip then reads an unshaded alpha.
    expect(source.indexOf('if (uMode == 2){')).toBeGreaterThan(litAt)
    expectContains(sliceBetween(source, 'if (uMode == 2){', '// Paper:'), 'o = vec4(lit, 1.0);')
    // The linear transmittance is never scaled directly.
    expectNotContains(source, 'rgb *= shade;')
  })
})

// ---------------------------------------------------------------------------
// 1b. The specular sheen (quick 261128-fm3)
// ---------------------------------------------------------------------------

describe('displayFS specular sheen (quick 261128-fm3)', () => {
  const specNeedles = [
    'uniform vec3 uSpecHalf;',
    'const float EMBOSS_SPEC_GAIN = 1.0;',
    'const float EMBOSS_SPEC_GLOSS = 16.0;',
    'const float EMBOSS_SPEC_DEPTH_LO = 0.05;',
    'const float EMBOSS_SPEC_DEPTH_HI = 0.35;',
    'float specGate = smoothstep(EMBOSS_SPEC_DEPTH_LO, EMBOSS_SPEC_DEPTH_HI, c);',
    'float specDelta = uLightIntensity * uReliefBump * specGate * EMBOSS_SPEC_GAIN *',
    'max(pow(max(dot(n, uSpecHalf), 0.0), EMBOSS_SPEC_GLOSS) - pow(uSpecHalf.z, EMBOSS_SPEC_GLOSS), 0.0);',
    'shade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);',
    'crestGlint = specDelta * (1.0 - uFlat);',
  ]

  it('declares one half-vector uniform and the four calibration constants', () => {
    const source = shaderSource('displayFS')
    for (const needle of specNeedles) expectContains(source, needle)
    // Phase 67 D-16: the sheen leaves the shade and rides the additive crest
    // glint — the shipped ceiling is untouched and a floor joins it.
    expectContains(source, 'const float EMBOSS_SHADE_MAX = 1.5;')
    expectContains(source, 'const float EMBOSS_SHADE_FLOOR = 0.35;')
  })

  it('is neutral by construction: multipliers only, exact pow-difference, one shared flat gate', () => {
    const source = shaderSource('displayFS')
    // Intensity, bump and the thickness gate all MULTIPLY — an offset would
    // brighten a flat or unlit field.
    expect(/specDelta\s*=\s*uLightIntensity\s*\+/.test(source), 'specDelta must multiply the intensity, never offset').toBe(false)
    expect(/specDelta\s*=\s*uReliefBump\s*\+/.test(source), 'specDelta must multiply the bump, never offset').toBe(false)
    // Flat field: n = (0,0,1) exactly, so dot(n, uSpecHalf) is uSpecHalf.z and
    // the two pow terms are one evaluation — the difference is exactly 0.
    expectContains(source, '- pow(uSpecHalf.z, EMBOSS_SPEC_GLOSS), 0.0);')
    // The (1.0 - uFlat) gate applies to the lit delta (new shade clamp) and to
    // the crest glint directly; uFlat 1 zeroes the glint too.
    expectContains(source, 'shade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX);')
    expectContains(source, 'crestGlint = specDelta * (1.0 - uFlat);')
    expectContains(source, 'lit += vec3(crestGlint);')
    // Zero thickness never enters the block, and the fallback shade stays 1.0.
    // Phase 67 UAT: a decal normal-detail raster opens the block for its own
    // texels too (c 0 on a decal texel still shades with dn alone — dn is
    // exact 0 elsewhere, so the neutral sheet keeps shade 1).
    expectContains(source, 'float shade = 1.0;')
    expectContains(source, 'if (c > 0.0 || uDecalNormalOn > 0.5){')
  })

  it('thickness-gates the sheen off thin films (smoothstep band)', () => {
    const source = shaderSource('displayFS')
    expectContains(source, 'float specGate = smoothstep(EMBOSS_SPEC_DEPTH_LO, EMBOSS_SPEC_DEPTH_HI, c);')
  })

  it('costs zero new fetches or samplers and never normalizes the half-vector', () => {
    const source = shaderSource('displayFS')
    const block = sliceBetween(source, 'float shade = 1.0;', 'if (uMode == 4){')
    // The existing five relief taps are REUSED; the sheen adds no fetch. The
    // Phase 67 UAT decal normal-detail term is the ONE added fetch (its own
    // sampler, guarded off at uDecalNormalOn 0).
    expectContains(block, 'texture(uRelief, uv).x')
    expect(block.match(/texture\(/g) ?? []).toHaveLength(6)
    expect(block.match(/texture\(uRelief,/g) ?? []).toHaveLength(5)
    expect(block.match(/texture\((?!uRelief,)/g) ?? []).toHaveLength(1)
    expectContains(block, 'texture(uDecalNormal, uv)')
    // displayFS carries the shipped ten samplers plus uDecalNormal (Phase 67 UAT).
    expect(samplerNames(source)).toEqual([
      'uCover', 'uDecalNormal', 'uFixedA', 'uFixedB', 'uInkA', 'uInkB',
      'uPaper', 'uRef', 'uRelief', 'uUnderlay', 'uWet',
    ])
    // The sheen adds NO normalize: H arrives as one vec3. The block's three
    // normalizes are the shipped central-difference normal, the 67-UAT-2
    // gained shade normal (nShade) and the light vector (the plan's "one
    // normalize" predates the light line; deleting it would break the
    // light-reconstruction pin above).
    const spec = sliceBetween(block, 'float specGate', 'shade = clamp(1.0 + litDelta * (1.0 - uFlat)')
    expectNotContains(spec, 'normalize(')
    expect(block.match(/normalize\(/g) ?? []).toHaveLength(3)
  })

  it('carries the identical term in displayLayerFS — live layer parity by construction', () => {
    for (const needle of specNeedles) expectContains(displayLayerFS, needle)
    expectContains(displayLayerFS, 'vec2 dn = uDecalNormalOn > 0.5 ? texture(uDecalNormal, uv).rg * DECAL_NORMAL_GAIN : vec2(0.0);')
    expectContains(displayLayerFS, 'vec3 n = normalize(vec3((l - r) * uReliefBump + dn.x, (b - t) * uReliefBump + dn.y, 1.0));')
  })
})

// ---------------------------------------------------------------------------
// 2. The engine light state
// ---------------------------------------------------------------------------

describe('engine light state (MED-15)', () => {
  it('exports LightSettings in degrees and the default that reconstructs the paper light', () => {
    expectContains(
      ENGINE_SOURCE,
      'export interface LightSettings { azimuth: number; elevation: number; intensity: number }',
    )
    expectContains(
      ENGINE_SOURCE,
      'export const DEFAULT_LIGHT: LightSettings = { azimuth: 125, elevation: 75, intensity: 2 };',
    )
    const field = ENGINE_SOURCE.match(/private light: LightSettings = \{[^}]*\};/g) ?? []
    expect(field).toHaveLength(1)
  })

  it('carries the artist-chosen 125/75/2 default (2026-12-07)', async () => {
    const mod = await import('./Engine')
    const light = mod.DEFAULT_LIGHT
    expect(light).toEqual({ azimuth: 125, elevation: 75, intensity: 2 })
    const az = (light.azimuth * Math.PI) / 180
    const el = (light.elevation * Math.PI) / 180
    const reconstructed = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]
    // The whole-degree azimuth/elevation pair is a unit vector by construction:
    // the display's shading vector stays well-formed with no normalization drift.
    expect(Math.hypot(reconstructed[0]!, reconstructed[1]!, reconstructed[2]!)).toBeCloseTo(1, 12)
    expect(reconstructed[2]).toBeCloseTo(Math.sin(el), 12)
    expect(light.intensity).toBe(2)
  })

  it('clamps, wraps, rejects non-finite input and redraws only on a real change', () => {
    const body = sliceBetween(
      ENGINE_SOURCE,
      'setLight(next: Partial<LightSettings>) {',
      'getLight(): LightSettings',
    )
    expectContains(body, 'Number.isFinite(next.azimuth)')
    expectContains(body, 'DEFAULT_LIGHT.azimuth')
    expectContains(body, 'azimuth: ((azimuth % 360) + 360) % 360,')
    expectContains(body, 'elevation: clamp(elevation, 0, 90),')
    expectContains(body, 'intensity: clamp(intensity, 0, 4),')
    expectContains(
      body,
      'if (resolved.azimuth === this.light.azimuth && resolved.elevation === this.light.elevation && resolved.intensity === this.light.intensity) return;',
    )
    expectContains(body, 'this.light = resolved;')
    expectContains(body, 'this.redraw();')
    // Render-only: params, the deposit and the undo history are never touched.
    expectNotContains(body, 'this.params')
    expectNotContains(body, 'deposit')
    expect(/protect\(|this\.history/.test(body), 'the light never enters undo history').toBe(false)
    // The getter hands out a copy, so no caller can mutate engine state.
    const getter = sliceBetween(ENGINE_SOURCE, 'getLight(): LightSettings', 'setPaper(')
    expectContains(getter, 'return { ...this.light };')
  })

  it('is the only writer of the light state', () => {
    const writes = [...ENGINE_SOURCE.matchAll(/this\.light\s*=/g)].map((m) => m.index ?? 0)
    expect(writes).toHaveLength(1)
    const bodyStart = ENGINE_SOURCE.indexOf('setLight(next: Partial<LightSettings>) {')
    const bodyEnd = ENGINE_SOURCE.indexOf('getLight(): LightSettings')
    expect(writes[0]).toBeGreaterThan(bodyStart)
    expect(writes[0]).toBeLessThan(bodyEnd)
  })

  it('binds the thickness sampler at unit 7 and sets the light uniforms and the half-vector on every draw', () => {
    const body = sliceBetween(ENGINE_SOURCE, 'private drawDisplay(', 'private render() {')
    expectContains(body, 'g.bindTex(7, this.relief.tex[0])')
    for (const name of ['uLightAzimuth', 'uLightElevation', 'uLightIntensity', 'uReliefBump', 'uSpecHalf']) {
      expectContains(body, `p.u.${name}`)
    }
    // 261128-fm3: H = normalize(L + (0,0,1)) is built ONCE per draw on the CPU
    // and uploaded as ONE vec3 — no per-fragment normalize, no new texture unit.
    expectContains(body, 'const hLen = Math.hypot(lx, ly, lz + 1);')
    expectContains(body, 'gl.uniform3f(p.u.uSpecHalf, lx / hLen, ly / hLen, (lz + 1) / hLen);')
    // No collision: ink 0-1, fixed 2-3, wet 4, paper 5, ref 6, relief 7,
    // coverage 8 (SPIKE 001 — an addition, never a replacement), underlay 9
    // (2026-11-21 — live compositor only, unbound on exports), the layer
    // variant's four samplers 10-13 (261125-kvl; 2026-11-27 retired the
    // lateral-field sampler with the global transparency — bound only while
    // a layer is open; exports structurally bind the shipped program), and
    // Q2b's surface marker 14 plus the layer law channel 15 (261206-gjh —
    // bound only when the blended surface program is picked; the boot
    // asserts at least 16 units).
    const binds = [...body.matchAll(/g\.bindTex\((\d+),/g)].map((match) => Number(match[1]))
    expect(binds).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
    // Degrees become radians once, at this boundary.
    expect(body.match(/Math\.PI\) \/ 180/g) ?? []).toHaveLength(2)
    // The bump is a fixed document-space scale, never a zoom-dependent value.
    // 2026-11-27 (artist's live ruling): lit again at 1.0 for the Emboss
    // 0..4 test band — both the normal's slope and `litDelta` carry it, so
    // the display relief reads on screen; the deposit law is unchanged.
    expectContains(ENGINE_SOURCE, 'const RELIEF_BUMP = 1.0;')
    expectContains(body, 'gl.uniform1f(p.u.uReliefBump, RELIEF_BUMP);')
  })

  it('binds the committed underlay only for the live compositor render', () => {
    const body = sliceBetween(ENGINE_SOURCE, 'private drawDisplay(', 'private render() {')
    // `target === null` is the on-screen render; every export passes its own
    // canvas and must leave the stored sheet stroke-only (2026-11-21).
    expectContains(body, 'const underlayLive = target === null && mode === MODE.pigment && this.underlayTex !== null;')
    expectContains(body, 'gl.uniform1f(p.u.uUnderlayOn, underlayLive ? 1 : 0);')
  })
})

// ---------------------------------------------------------------------------
// 3. The package barrel carries the light surface
// ---------------------------------------------------------------------------

describe('package barrel (MED-15)', () => {
  it('exports DEFAULT_LIGHT as a value and LightSettings as a type', () => {
    expectMatches(INDEX_SOURCE, /export \{[^}]*DEFAULT_LIGHT[^}]*\} from '\.\/Engine'/, 'DEFAULT_LIGHT value export')
    expectMatches(INDEX_SOURCE, /export type \{[^}]*LightSettings[^}]*\} from '\.\/Engine'/, 'LightSettings type export')
  })
})
