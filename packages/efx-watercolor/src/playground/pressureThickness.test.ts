// ============================================================
//  pressureThickness.test.ts — quick 261225-gdd: the Medium pressure-
//  thickness parameter (canonical reliefPressure 0..100, default 50)
//  and the thicknessGain law it owns.
//
//  Family: source-scan + numeric-mirror pins on the existing setup —
//  no WebGL2. The thicknessGain numeric anchors live in toothGate.test.ts.
//
//  Laws pinned here:
//   1. uRidgeAmount: the edge-thickness ridge rides the PRE-GAIN deposit
//      amount (ridgeAmount) in both relief mains (bristleReliefFS and
//      bristleReliefUnifiedSource; the surface permutations inherit); the
//      base coverage keeps uAmount * a.
//   2. SOLID_HEIGHT burial ramp: buryPress = smoothstep(0.25, 0.60,
//      uPressure), buryGain = clamp(uReliefPressure, 0, 1), buryFromPress
//      = (buryGain <= 0.5 ? 2*buryGain*buryPress : buryPress + (2*buryGain
//      - 1)*(1 - buryPress)) * interiorMask; uReliefPressure declared once
//      in SOLID_GATHER_UNIFORMS (surface gather only — neutral / extended
//      gathers stay byte-identical).
//   3. Engine: both reliefAmount sites wrap the effective base press in
//      thicknessGain(P.reliefPressure, solid ? 1 : base); the positive
//      deposit gate is widened for the ridge; uRidgeAmount binds at the
//      direct unified site + bristleReliefPass + 0 at bristleReliefErode;
//      bindGather binds uReliefPressure unconditionally.
//   4. Plumbing: canonical reliefPressure 0..100 (default 50) through
//      params / mediums / brushes; toEngineParams -> 0..1.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  BRISTLE_GATHER,
  BRISTLE_GATHER_NEUTRAL,
  BRISTLE_GATHER_SURFACE,
  bristleReliefFS,
  bristleReliefSurfaceFS,
  bristleReliefUnifiedFS,
  bristleReliefUnifiedSurfaceFS,
  reliefFS,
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

// ---------------------------------------------------------------------------
// 1. uRidgeAmount — the ridge is exempt from the pressure gain
// ---------------------------------------------------------------------------

const RIDGE_EDGE_TERM =
  'float edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e;'

describe('uRidgeAmount: the ridge is exempt from the pressure gain (261225-gdd)', () => {
  it('bristleReliefFS declares uRidgeAmount once and edgeTerm reads it; uAmount keeps the base coverage', () => {
    expect(bristleReliefFS).toContain('uniform float uRidgeAmount;')
    expect(bristleReliefFS.match(/uniform float uRidgeAmount;/g) ?? []).toHaveLength(1)
    expect(bristleReliefFS).toContain(RIDGE_EDGE_TERM)
    expect(bristleReliefFS).not.toContain('float edgeTerm = uAmount * uReliefEdge')
    expect(bristleReliefFS).toContain('o0 = vec4(uAmount * a + edgeTerm);')
  })

  it('bristleReliefUnifiedSource declares uRidgeAmount and edgeTerm reads it; oRelief keeps uAmount * a', () => {
    expect(bristleReliefUnifiedFS).toContain('uniform float uRidgeAmount;')
    expect(bristleReliefUnifiedFS.match(/uniform float uRidgeAmount;/g) ?? []).toHaveLength(1)
    expect(bristleReliefUnifiedFS).toContain(RIDGE_EDGE_TERM)
    expect(bristleReliefUnifiedFS).not.toContain('float edgeTerm = uAmount * uReliefEdge')
    expect(bristleReliefUnifiedFS).toContain(
      'oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0);',
    )
  })

  it('the surface permutations inherit uRidgeAmount through the gather replace', () => {
    expect(bristleReliefSurfaceFS).toContain('uniform float uRidgeAmount;')
    expect(bristleReliefSurfaceFS).toContain(RIDGE_EDGE_TERM)
    expect(bristleReliefUnifiedSurfaceFS).toContain('uniform float uRidgeAmount;')
    expect(bristleReliefUnifiedSurfaceFS).toContain(RIDGE_EDGE_TERM)
  })

  it('reliefFS (plain) carries no ridge uniform or edge term', () => {
    expect(reliefFS).not.toContain('uRidgeAmount')
    expect(reliefFS).not.toContain('uReliefEdge')
    expect(reliefFS).not.toContain('edgeTerm')
  })

  it('the two relief mains are the only uRidgeAmount declarations and edgeTerm literals in the shader source', () => {
    expect(SHADERS_SOURCE.match(/uniform float uRidgeAmount;/g) ?? []).toHaveLength(2)
    expect(
      SHADERS_SOURCE.match(
        /float edgeTerm = uRidgeAmount \* uReliefEdge \* RIDGE_GAIN \* ridgePress\(uEdgePress\) \* e;/g,
      ) ?? [],
    ).toHaveLength(2)
  })
})

// ---------------------------------------------------------------------------
// 2. SOLID_HEIGHT gather burial ramp — the same thicknessGain twin
// ---------------------------------------------------------------------------

const BURY_PRESS = 'float buryPress     = smoothstep(0.25, 0.60, uPressure);'
const BURY_GAIN = 'float buryGain      = clamp(uReliefPressure, 0.0, 1.0);'
const BURY_FROM_PRESS =
  'float buryFromPress = (buryGain <= 0.5 ? 2.0 * buryGain * buryPress : buryPress + (2.0 * buryGain - 1.0) * (1.0 - buryPress)) * interiorMask;'

describe('SOLID_HEIGHT gather burial ramp rides the thicknessGain twin (261225-gdd)', () => {
  it('SOLID_GATHER_UNIFORMS declares uReliefPressure once on the surface gather, after uSolidBurialThick', () => {
    expect(BRISTLE_GATHER_SURFACE).toContain('uniform float uReliefPressure;')
    expect(BRISTLE_GATHER_SURFACE.match(/uniform float uReliefPressure;/g) ?? []).toHaveLength(1)
    expect(BRISTLE_GATHER_SURFACE.indexOf('uniform float uReliefPressure;')).toBeGreaterThan(
      BRISTLE_GATHER_SURFACE.indexOf('uniform float uSolidBurialThick;'),
    )
  })

  it('SOLID_HEIGHT computes buryPress / buryGain / buryFromPress with interiorMask outside the gain', () => {
    expect(BRISTLE_GATHER_SURFACE).toContain(BURY_PRESS)
    expect(BRISTLE_GATHER_SURFACE).toContain(BURY_GAIN)
    expect(BRISTLE_GATHER_SURFACE).toContain(BURY_FROM_PRESS)
    expect(BRISTLE_GATHER_SURFACE).toContain('bury = max(buryFromFilm, buryFromPress);')
    expect(BRISTLE_GATHER_SURFACE).not.toContain(
      'float buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask;',
    )
    const pressAt = BRISTLE_GATHER_SURFACE.indexOf(BURY_PRESS)
    const gainAt = BRISTLE_GATHER_SURFACE.indexOf(BURY_GAIN)
    const fromAt = BRISTLE_GATHER_SURFACE.indexOf(BURY_FROM_PRESS)
    expect(pressAt).toBeGreaterThanOrEqual(0)
    expect(gainAt).toBeGreaterThan(pressAt)
    expect(fromAt).toBeGreaterThan(gainAt)
    // buryFromFilm, the uBurialOn gate and the interior mask stay untouched.
    expect(BRISTLE_GATHER_SURFACE).toContain(
      'float buryFromFilm  = smoothstep(0.05 * uSolidBurialThick, uSolidBurialThick, tPrev);',
    )
    expect(BRISTLE_GATHER_SURFACE).toContain('if (uBurialOn > 0.5) {')
    expect(BRISTLE_GATHER_SURFACE).toContain('float interiorMask  = smoothstep(0.35, 0.75, body) * edgeMask;')
  })

  it('the neutral and extended gathers stay byte-identical (no uReliefPressure, no buryGain / buryPress)', () => {
    for (const source of [BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL]) {
      expect(source).not.toContain('uReliefPressure')
      expect(source).not.toContain('buryGain')
      expect(source).not.toContain('buryPress')
      expect(source).not.toContain('buryFromPress')
    }
  })
})

// ---------------------------------------------------------------------------
// 3. Engine — reliefPressure, thicknessGain at both reliefAmount sites,
//    the widened gate and the uRidgeAmount / uReliefPressure binds
// ---------------------------------------------------------------------------

describe('Engine: reliefPressure, thicknessGain at both reliefAmount sites, ridge exempt (261225-gdd)', () => {
  it('Params gains reliefPressure, DEFAULT_PARAMS appends 0.5 after reliefEdge, the import carries thicknessGain', () => {
    expect(ENGINE_SOURCE).toContain('reliefPressure: number;')
    expect(ENGINE_SOURCE).toContain('reliefEdge: 0,\n  reliefPressure: 0.5,')
    expect(ENGINE_SOURCE).toContain(
      "import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefDilute, reliefTaper, ridgeBasePress, thicknessGain, tiltAcross } from './toothGate';",
    )
  })

  it('brush branch: basePress -> reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress), ridgeAmount pre-gain', () => {
    const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brush).toContain('const basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr);')
    expect(brush).toContain('const reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress);')
    expect(brush).toContain('const ridgeAmount = solidFilm')
    expect(brush).toContain(': P.emboss * amount * RELIEF_GAIN * basePress;')
    expect(brush).toContain('const reliefAmount = solidFilm')
    expect(brush).toContain('? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN * reliefPress')
    expect(brush).toContain(': P.emboss * amount * RELIEF_GAIN * reliefPress;')
  })

  it('smoothRelief dig branch wraps reliefTaper in thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr))', () => {
    const dig = sliceBetween(ENGINE_SOURCE, 'if (s.smoothRelief) {', 'const bristle = isBristleResponse(b);')
    expect(dig).toContain('const reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr));')
    expect(dig).toContain('const reliefAmount = solidDig')
    expect(dig).toContain('? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN * reliefPress')
    expect(dig).toContain(': P.emboss * amount * RELIEF_GAIN * reliefPress;')
    expect(dig).not.toContain('ridgeBasePress')
  })

  it('P.reliefPressure appears twice (both reliefAmount sites), this.params.reliefPressure once (the gather bind), thicknessGain called twice', () => {
    expect(ENGINE_SOURCE.match(/P\.reliefPressure/g) ?? []).toHaveLength(2)
    expect(ENGINE_SOURCE.match(/this\.params\.reliefPressure/g) ?? []).toHaveLength(1)
    expect(ENGINE_SOURCE.match(/thicknessGain\(/g) ?? []).toHaveLength(2)
  })

  it('the positive deposit gate draws the ridge at reliefPressure 0', () => {
    expect(ENGINE_SOURCE).toContain('} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {')
    expect(ENGINE_SOURCE).not.toContain('} else if (reliefAmount > 0) {')
    expect(ENGINE_SOURCE).toContain('} else if (reliefAmount < 0) {')
  })

  it('uRidgeAmount is bound to ridgeAmount at the direct unified site and bristleReliefPass, and to 0 at bristleReliefErode', () => {
    const unified = sliceBetween(
      ENGINE_SOURCE,
      'if (directLevel) {',
      '} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {',
    )
    expect(unified).toContain('gl.uniform1f(p.u.uAmount!, reliefAmount);')
    expect(unified).toContain('gl.uniform1f(p.u.uRidgeAmount!, ridgeAmount);')
    expect(ENGINE_SOURCE).toContain(
      'if (bristle) this.bristleReliefPass(tip.x, tip.y, tip.r, tip.angle, reliefAmount, contactPr, alongPx, this.bristleEndCap, P.reliefEdge, clamp(pr, 0, 1), ridgeAmount);',
    )
    const pass = sliceBetween(ENGINE_SOURCE, 'private bristleReliefPass(', 'private reliefErode(')
    expect(pass).toContain('alongPx: number, endCap = false, reliefEdge = 0, edgePress = 0, ridgeAmount = 0): void {')
    expect(pass).toContain('gl.uniform1f(p.u.uRidgeAmount!, ridgeAmount);')
    const erode = sliceBetween(ENGINE_SOURCE, 'private bristleReliefErode(', 'private reliefDig(')
    expect(erode).toContain('gl.uniform1f(p.u.uRidgeAmount!, 0);')
    expect(ENGINE_SOURCE.match(/gl\.uniform1f\(p\.u\.uRidgeAmount!,/g) ?? []).toHaveLength(3)
  })

  it('bindGather binds uReliefPressure unconditionally right after uSolidBurialThick (surface gather only)', () => {
    const bind = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'gl.uniform1f(p.u.uSmear!,')
    expect(bind).toContain('gl.uniform1f(p.u.uSolidBurialThick!, burialThickFor(this.brush.id));')
    expect(bind).toContain('gl.uniform1f(p.u.uReliefPressure!, clamp(this.params.reliefPressure, 0, 1));')
    expect(bind.indexOf('gl.uniform1f(p.u.uReliefPressure!')).toBeGreaterThan(
      bind.indexOf('gl.uniform1f(p.u.uSolidBurialThick!, burialThickFor(this.brush.id));'),
    )
    expect(bind).not.toMatch(/if \(p\.u\.uReliefPressure\)/)
  })
})

// ---------------------------------------------------------------------------
// 4. Canonical reliefPressure plumbing — params / mediums / brushes
// ---------------------------------------------------------------------------

describe('canonical reliefPressure plumbing (261225-gdd)', () => {
  it('params: default 50, the 0..100 -> 0..1 map line and the value table', () => {
    expect(DEFAULT_CANONICAL_PARAMS.reliefPressure).toBe(50)
    expect(PARAMS_SOURCE).toContain('reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100),')
    expect(toEngineParams({}).reliefPressure).toBe(0.5)
    expect(toEngineParams({ reliefPressure: 50 }).reliefPressure).toBe(0.5)
    expect(toEngineParams({ reliefPressure: 100 }).reliefPressure).toBe(1)
    expect(toEngineParams({ reliefPressure: 250 }).reliefPressure).toBe(1)
    expect(toEngineParams({ reliefPressure: -40 }).reliefPressure).toBe(0)
    expect(toEngineParams({ reliefPressure: Number.NaN }).reliefPressure).toBe(0.5)
    expect(toEngineParams({ reliefPressure: Number.NEGATIVE_INFINITY }).reliefPressure).toBe(0.5)
  })

  it('mediums: MediumParamKey lists reliefPressure; watercolor derives 50, acrylic states 50', () => {
    expect(MEDIUMS_SOURCE).toContain("  | 'reliefPressure'\n")
    const watercolor = MEDIUMS.find((medium) => medium.id === 'watercolor')
    const acrylic = MEDIUMS.find((medium) => medium.id === 'acrylic')
    expect(watercolor?.params.reliefPressure).toBe(DEFAULT_CANONICAL_PARAMS.reliefPressure)
    expect(acrylic?.params.reliefPressure).toBe(50)
  })

  it('brushes: BrushDefaults gains reliefPressure; the 8 surface presets and Pen 1B default 50 (9 occurrences)', () => {
    expect(BRUSHES_SOURCE).toContain('reliefPressure?: number;')
    for (const id of SURFACE_BRISTLE_RESPONSE_IDS) {
      const preset = BRUSH_PRESETS.find((candidate) => candidate.id === id)
      expect(preset, `preset ${id} missing`).toBeDefined()
      expect(preset?.defaults?.reliefPressure, `${id} reliefPressure`).toBe(50)
    }
    const pen = BRUSH_PRESETS.find((candidate) => candidate.id === 'pen')
    expect(pen?.defaults?.reliefPressure).toBe(50)
    expect(BRUSHES_SOURCE.match(/reliefPressure: 50/g) ?? []).toHaveLength(9)
  })
})
