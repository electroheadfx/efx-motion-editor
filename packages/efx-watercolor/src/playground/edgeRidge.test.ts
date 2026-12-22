// ============================================================
//  edgeRidge.test.ts — quick 261222-vo7: the Medium edge-thickness
//  ridge (a raised impasto lip at the stroke border, asymmetric with
//  pen tilt).
//
//  Family: source-scan + numeric-mirror pins on the existing setup —
//  no WebGL2. The GPU half is proven by probe row 11 (edge-ridge).
//
//  Laws pinned here:
//   1. toothGate exports the ridge constants (RIDGE_GAIN 2.0,
//      RIDGE_WIDTH 0.18, TILT_ASYMMETRY 0.8, TILT_THRESHOLD_DEG 12,
//      TILT_MAG_REFERENCE 60) and the tilt twins tiltMagnitude /
//      tiltAcross.
//   2. RIDGE_GLSL defines ridgeEdge(across, a, tiltAcross); both
//      bristleReliefFS and bristleReliefUnifiedSource interpolate it,
//      declare uReliefEdge + uTiltAcross and add edgeTerm on top of
//      the coverage a: edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN *
//      uPressure * e.
//   3. The surface permutations inherit the ridge text via the
//      BRISTLE_GATHER replace; Gathered is never widened.
//   4. Engine binds uReliefEdge = P.reliefEdge on the deposit sites and
//      0 on bristleReliefErode; bindGather binds uTiltAcross from the
//      recorded per-dab tilt; smoothRelief dig / reliefFS never carry it.
//   5. reliefEdge 0..100 rides the same plumbing as reliefReplace;
//      the eight Medium surface presets default 50, Pen 1B 0.
//   6. Identity: the tilt factor multiplies ONLY the edge term (the base
//      coverage a stays untouched); TILT_ASYMMETRY lives only in
//      RIDGE_GLSL.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  RIDGE_GAIN,
  RIDGE_WIDTH,
  TILT_ASYMMETRY,
  TILT_MAG_REFERENCE,
  TILT_THRESHOLD_DEG,
  tiltAcross,
  tiltMagnitude,
} from './toothGate'
import {
  RIDGE_GLSL,
  bristleReliefFS,
  bristleReliefSurfaceFS,
  bristleReliefUnifiedFS,
  bristleReliefUnifiedSurfaceFS,
} from './shaders'
import { DEFAULT_CANONICAL_PARAMS, toEngineParams } from './params'
import { MEDIUMS } from './mediums'
import { BRUSH_PRESETS } from './brushes'
import { SURFACE_BRISTLE_RESPONSE_IDS } from './bristles'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const PARAMS_SOURCE = readFileSync(resolve(HERE, 'params.ts'), 'utf8')
const MEDIUMS_SOURCE = readFileSync(resolve(HERE, 'mediums.ts'), 'utf8')
const BRUSHES_SOURCE = readFileSync(resolve(HERE, 'brushes.ts'), 'utf8')

/** Slice the source between two literal anchors; throws when absent. */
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

// ---------------------------------------------------------------------------
// 1. toothGate — the ridge constants and the tilt twins
// ---------------------------------------------------------------------------

describe('ridge constants and tilt twins (261222-vo7)', () => {
  it('pins RIDGE_GAIN 2.0, RIDGE_WIDTH 0.18, TILT_ASYMMETRY 0.8, TILT_THRESHOLD_DEG 12, TILT_MAG_REFERENCE 60', () => {
    expect(RIDGE_GAIN).toBe(2.0)
    expect(RIDGE_WIDTH).toBe(0.18)
    expect(TILT_ASYMMETRY).toBe(0.8)
    expect(TILT_THRESHOLD_DEG).toBe(12)
    expect(TILT_MAG_REFERENCE).toBe(60)
  })

  it('tiltMagnitude: 0 at/below threshold, hypot/60 above, clamped', () => {
    expect(tiltMagnitude(0, 0)).toBe(0)
    expect(tiltMagnitude(12, 0)).toBe(0)
    expect(tiltMagnitude(20, 0)).toBeCloseTo(1 / 3, 12)
    expect(tiltMagnitude(0, 40)).toBeCloseTo(2 / 3, 12)
    expect(tiltMagnitude(0, 60)).toBe(1)
    expect(tiltMagnitude(120, 0)).toBe(1)
  })

  it('tiltAcross: direction (tx, -ty)/hypot dotted with the dab axis, times magnitude', () => {
    expect(tiltAcross(0, 40, 0, 1)).toBeCloseTo(-2 / 3, 12)
    expect(tiltAcross(0, 40, 0, -1)).toBeCloseTo(2 / 3, 12)
    expect(tiltAcross(0, -40, 0, 1)).toBeCloseTo(2 / 3, 12)
    expect(tiltAcross(40, 0, 0, 1)).toBe(0)
    expect(tiltAcross(0, 12, 0, 1)).toBe(0)
    expect(tiltAcross(60, 0, 1, 0)).toBe(1)
  })
})

// ---------------------------------------------------------------------------
// 2. RIDGE_GLSL — the ridgeEdge helper
// ---------------------------------------------------------------------------

describe('RIDGE_GLSL — ridgeEdge (261222-vo7)', () => {
  it('interpolates the three constants through glslFloat', () => {
    expect(SHADERS_SOURCE).toContain('export const RIDGE_GLSL = `')
    expect(SHADERS_SOURCE).toContain('const float RIDGE_GAIN = ${glslFloat(RIDGE_GAIN)};')
    expect(SHADERS_SOURCE).toContain('const float RIDGE_WIDTH = ${glslFloat(RIDGE_WIDTH)};')
    expect(SHADERS_SOURCE).toContain('const float TILT_ASYMMETRY = ${glslFloat(TILT_ASYMMETRY)};')
  })

  it('evaluates to the pinned GLSL constants and the ridgeEdge formula', () => {
    expect(RIDGE_GLSL).toContain('const float RIDGE_GAIN = 2.0;')
    expect(RIDGE_GLSL).toContain('const float RIDGE_WIDTH = 0.18;')
    expect(RIDGE_GLSL).toContain('const float TILT_ASYMMETRY = 0.8;')
    expect(RIDGE_GLSL).toContain('float ridgeEdge(float across, float a, float tiltAcross){')
    expect(RIDGE_GLSL).toContain('float band = smoothstep(1.0 - RIDGE_WIDTH, 1.0, abs(across));')
    expect(RIDGE_GLSL).toContain('float side = clamp(1.0 + TILT_ASYMMETRY * tiltAcross * sign(across), 0.0, 2.0);')
    expect(RIDGE_GLSL).toContain('return band * a * side;')
  })

  it('TILT_ASYMMETRY appears exactly once in RIDGE_GLSL, inside the side factor', () => {
    expect(RIDGE_GLSL.match(/TILT_ASYMMETRY/g) ?? []).toHaveLength(2) // declaration + side factor
    const body = sliceBetween(RIDGE_GLSL, 'float ridgeEdge(', '}')
    expect(body.match(/TILT_ASYMMETRY/g) ?? []).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// 3. The two relief deposit sources carry the ridge
// ---------------------------------------------------------------------------

describe('the ridge in bristleReliefFS and bristleReliefUnifiedSource (261222-vo7)', () => {
  it('bristleReliefFS interpolates RIDGE_GLSL, declares uReliefEdge/uTiltAcross and writes a + edgeTerm', () => {
    expect(SHADERS_SOURCE).toContain('export const bristleReliefFS = `${HEADER}${BRISTLE_GATHER}${RIDGE_GLSL}')
    expect(bristleReliefFS).toContain('uniform float uReliefEdge;')
    expect(bristleReliefFS).toContain('uniform float uTiltAcross;')
    expect(bristleReliefFS).toContain('float e = ridgeEdge(q.x, a, uTiltAcross);')
    expect(bristleReliefFS).toContain('float edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * uPressure * e;')
    expect(bristleReliefFS).toContain('o0 = vec4(uAmount * a + edgeTerm);')
    // The base coverage law stays untouched: the edge term is additive.
    expect(bristleReliefFS).toContain('float a = clamp(gatherBristle(vUv).coverage, 0.0, 1.0);')
    expect(bristleReliefFS).toContain('if (a <= 1e-3) discard;')
    // TILT_ASYMMETRY appears once (inside the interpolated RIDGE_GLSL): the
    // tilt factor multiplies ONLY the edge term, never the base a.
    expect(bristleReliefFS.match(/TILT_ASYMMETRY/g) ?? []).toHaveLength(2) // declaration + side factor
    expect(bristleReliefFS.match(/ridgeEdge\(/g) ?? []).toHaveLength(2) // definition + call
  })

  it('bristleReliefUnifiedSource interpolates RIDGE_GLSL and adds edgeTerm inside the max(0, …)', () => {
    expect(SHADERS_SOURCE).toContain('return `${HEADER}${gather}${TOOTH_GATE_GLSL}${RIDGE_GLSL}')
    expect(bristleReliefUnifiedFS).toContain('uniform float uReliefEdge;')
    expect(bristleReliefUnifiedFS).toContain('uniform float uTiltAcross;')
    expect(bristleReliefUnifiedFS).toContain('float across = dot(rp, uAxis) / uRadius;')
    expect(bristleReliefUnifiedFS).toContain('float e = ridgeEdge(across, a, uTiltAcross);')
    expect(bristleReliefUnifiedFS).toContain('float edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * uPressure * e;')
    expect(bristleReliefUnifiedFS).toContain(
      'oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0);',
    )
    expect(bristleReliefUnifiedFS).toContain('oStrokeFilm = vec4(newCov, newRepW, 0.0, 1.0);')
    expect(bristleReliefUnifiedFS.match(/TILT_ASYMMETRY/g) ?? []).toHaveLength(2)
  })

  it('does not widen Gathered — e is computed inside the relief sources only', () => {
    const start = SHADERS_SOURCE.indexOf('struct Gathered {')
    expect(start).toBeGreaterThanOrEqual(0)
    const end = SHADERS_SOURCE.indexOf('};', start)
    expect(end).toBeGreaterThan(start)
    const body = SHADERS_SOURCE.slice(start, end)
    expect(body).toContain('vec4 cA;')
    expect(body).toContain('vec3 cB;')
    expect(body).toContain('float alpha;')
    expect(body).toContain('float coverage;')
    expect(body).toContain('int nearest;')
    expect((body.match(/;/g) ?? []).length).toBe(5)
    expect(body).not.toContain('ridge')
    expect(body).not.toContain('tilt')
  })
})

// ---------------------------------------------------------------------------
// 4. Surface permutations inherit the ridge via the BRISTLE_GATHER replace
// ---------------------------------------------------------------------------

describe('surface permutations inherit the ridge (261222-vo7)', () => {
  it('bristleReliefSurfaceFS is built by replacing BRISTLE_GATHER in bristleReliefFS', () => {
    expect(SHADERS_SOURCE).toContain(
      'export const bristleReliefSurfaceFS = bristleReliefFS.replace(\n  BRISTLE_GATHER,',
    )
    expect(bristleReliefSurfaceFS).toContain('float ridgeEdge(float across, float a, float tiltAcross){')
    expect(bristleReliefSurfaceFS).toContain('float edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * uPressure * e;')
    expect(bristleReliefSurfaceFS).toContain('o0 = vec4(uAmount * a + edgeTerm);')
  })

  it('bristleReliefUnifiedSurfaceFS carries the ridge edge term', () => {
    expect(bristleReliefUnifiedSurfaceFS).toContain('float ridgeEdge(float across, float a, float tiltAcross){')
    expect(bristleReliefUnifiedSurfaceFS).toContain(
      'oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0);',
    )
  })
})

// ---------------------------------------------------------------------------
// 5. Engine — reliefEdge plumbing, tilt recording and uniform binds
// ---------------------------------------------------------------------------

describe('Engine reliefEdge plumbing and tilt binding (261222-vo7)', () => {
  it('Params + DEFAULT_PARAMS carry reliefEdge 0', () => {
    expect(ENGINE_SOURCE).toContain('reliefEdge: number;')
    expect(ENGINE_SOURCE).toContain('reliefReplace: 0,\n  reliefEdge: 0,')
    expect(ENGINE_SOURCE).toContain(
      "import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefTaper, tiltAcross } from './toothGate';",
    )
  })

  it('records the raw sample tilt on every sample and carries it on the stroke + held dabs', () => {
    const input = sliceBetween(ENGINE_SOURCE, 'private processInput(', 'private trace(')
    expect(input).toContain('s.tiltX = q.tx;')
    expect(input).toContain('s.tiltY = q.ty;')
    expect(input.indexOf('s.tiltX = q.tx;')).toBeGreaterThan(
      input.indexOf('s.azimuth = Math.atan2(-q.ty, q.tx);'),
    )
    expect(input.indexOf('s.tiltX = q.tx;')).toBeLessThan(input.indexOf('if (!s.started) {'))
    const held = sliceBetween(ENGINE_SOURCE, 'interface HeldDab {', 'interface Stroke {')
    expect(held).toContain('tiltX: number;')
    expect(held).toContain('tiltY: number;')
    expect((ENGINE_SOURCE.match(/azimuth: null, tiltX: 0, tiltY: 0,/g) ?? [])).toHaveLength(2)
    const queue = sliceBetween(ENGINE_SOURCE, 'private queueHeldDab(', 'private flushHeldDabs(')
    expect(queue).toContain('tiltX: s.tiltX,')
    expect(queue).toContain('tiltY: s.tiltY,')
    const flush = sliceBetween(ENGINE_SOURCE, 'private flushHeldDabs(', 'private trace(')
    expect(flush).toContain('const tiltX = s.tiltX, tiltY = s.tiltY;')
    expect(flush).toContain('s.tiltX = dab.tiltX;')
    expect(flush).toContain('s.tiltY = dab.tiltY;')
    expect(flush).toContain('s.tiltX = tiltX;')
    expect(flush).toContain('s.tiltY = tiltY;')
  })

  it('stamp snapshots the dab tilt and bindGather binds uTiltAcross from tiltAcross on uAxis', () => {
    expect(ENGINE_SOURCE).toContain('private dabTiltX = 0;')
    expect(ENGINE_SOURCE).toContain('private dabTiltY = 0;')
    const head = sliceBetween(ENGINE_SOURCE, 'private stamp(', "case 'brush': {")
    expect(head).toContain('this.dabTiltX = s.tiltX;')
    expect(head).toContain('this.dabTiltY = s.tiltY;')
    const bind = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    expect(bind).toContain(
      'gl.uniform1f(p.u.uTiltAcross!, tiltAcross(this.dabTiltX, this.dabTiltY, -Math.sin(angle), Math.cos(angle)));',
    )
    expect(bind.indexOf('gl.uniform1f(p.u.uTiltAcross!')).toBeGreaterThan(
      bind.indexOf('gl.uniform2f(p.u.uAxis!, -Math.sin(angle), Math.cos(angle));'),
    )
  })

  it('binds uReliefEdge = P.reliefEdge at the direct unified + bristleReliefPass sites and 0 at bristleReliefErode', () => {
    const direct = sliceBetween(ENGINE_SOURCE, 'if (directLevel) {', '} else if (reliefAmount > 0) {')
    expect(direct).toContain('gl.uniform1f(p.u.uReliefEdge!, P.reliefEdge);')
    expect(ENGINE_SOURCE).toContain(
      'if (bristle) this.bristleReliefPass(dx, dy, dr, angle, reliefAmount, contactPr, alongPx, this.bristleEndCap, P.reliefEdge);',
    )
    const pass = sliceBetween(ENGINE_SOURCE, 'private bristleReliefPass(', 'private reliefErode(')
    expect(pass).toContain('alongPx: number, endCap = false, reliefEdge = 0): void {')
    expect(pass).toContain('gl.uniform1f(p.u.uReliefEdge!, reliefEdge);')
    const erode = sliceBetween(ENGINE_SOURCE, 'private bristleReliefErode(', 'private reliefDig(')
    expect(erode).toContain('gl.uniform1f(p.u.uReliefEdge!, 0);')
    expect(ENGINE_SOURCE.match(/P\.reliefEdge/g) ?? []).toHaveLength(2)
    expect(ENGINE_SOURCE.match(/this\.params\.reliefEdge/g) ?? []).toHaveLength(0)
  })

  it('never carries the ridge on the smoothRelief dig, drawRelief or reliefFS', () => {
    const dig = sliceBetween(ENGINE_SOURCE, 'private reliefDig(', 'private brushInk(')
    expect(dig).not.toContain('reliefEdge')
    const draw = sliceBetween(ENGINE_SOURCE, 'private drawRelief(', 'private brushRelief(')
    expect(draw).not.toContain('reliefEdge')
    const relief = shaderSource('reliefFS')
    expect(relief).not.toContain('ridgeEdge')
    expect(relief).not.toContain('uReliefEdge')
    expect(relief).not.toContain('uTiltAcross')
  })
})

// ---------------------------------------------------------------------------
// 6. Canonical key plumbing — params / mediums / brushes
// ---------------------------------------------------------------------------

describe('reliefEdge canonical key plumbing (261222-vo7)', () => {
  it('params: DEFAULT_CANONICAL_PARAMS.reliefEdge 0 and the 0..100 -> 0..1 map', () => {
    expect(DEFAULT_CANONICAL_PARAMS.reliefEdge).toBe(0)
    expect(PARAMS_SOURCE).toContain('reliefEdge: clamp01(num(p.reliefEdge, d.reliefEdge) / 100),')
    expect(toEngineParams({}).reliefEdge).toBe(0)
    expect(toEngineParams({ reliefEdge: 50 }).reliefEdge).toBe(0.5)
    expect(toEngineParams({ reliefEdge: 100 }).reliefEdge).toBe(1)
    expect(toEngineParams({ reliefEdge: 250 }).reliefEdge).toBe(1)
    expect(toEngineParams({ reliefEdge: -40 }).reliefEdge).toBe(0)
    expect(toEngineParams({ reliefEdge: Number.NaN }).reliefEdge).toBe(0)
    expect(toEngineParams({ reliefEdge: Number.NEGATIVE_INFINITY }).reliefEdge).toBe(0)
  })

  it('mediums: MediumParamKey lists reliefEdge; watercolor derives it, acrylic states 0', () => {
    expect(MEDIUMS_SOURCE).toContain("  | 'reliefEdge'\n")
    const watercolor = MEDIUMS.find((medium) => medium.id === 'watercolor')
    const acrylic = MEDIUMS.find((medium) => medium.id === 'acrylic')
    expect(watercolor?.params.reliefEdge).toBe(DEFAULT_CANONICAL_PARAMS.reliefEdge)
    expect(acrylic?.params.reliefEdge).toBe(0)
  })

  it('brushes: the eight Medium surface presets default reliefEdge 50, Pen 1B 0', () => {
    for (const id of SURFACE_BRISTLE_RESPONSE_IDS) {
      const preset = BRUSH_PRESETS.find((candidate) => candidate.id === id)
      expect(preset, `preset ${id} missing`).toBeDefined()
      expect(preset?.defaults?.reliefEdge, `${id} reliefEdge`).toBe(50)
    }
    const pen = BRUSH_PRESETS.find((candidate) => candidate.id === 'pen')
    expect(pen?.defaults?.reliefEdge).toBe(0)
    expect(BRUSHES_SOURCE).toContain('reliefEdge?: number;')
    expect(BRUSHES_SOURCE.match(/reliefEdge: 50/g) ?? []).toHaveLength(8)
    expect(BRUSHES_SOURCE.match(/reliefEdge: 0/g) ?? []).toHaveLength(1)
  })
})
