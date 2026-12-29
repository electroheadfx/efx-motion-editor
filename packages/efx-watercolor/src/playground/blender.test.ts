// ============================================================
//  Blend tool — the pigment-free Medium stroke law, shaders, engine wiring
//  and tool swap pins (quick 261226-qeu; the 2026-12-25 artist ruling,
//  supersedes the o78 Vogel-disk border blend).
//
//  The Blend tool is the selected Medium surface-bristle brush stroke with
//  palette pigment suppressed: `case 'blender':` falls through into the
//  brush case behind one per-dab `uBlend` switch, blendStrength is the
//  blend weight (blendWeight -> pickupResponse on carrier pickup + gather
//  smear), dilution widens the shared footprint (blendSpread in radius()),
//  no water is added and no fluid is pushed. The o78 blender law (blenderLaw
//  .ts, its five programs, the blenderSnap target, bindBlenderFootprint and
//  the shader section) is deleted outright.
//
//  Family: source-scan on the existing setup — no new config. vitest has
//  no WebGL2, so the byte-level proof (the border blend, no darkening, the
//  gather structure, the relief deposit + edge ridge, the coupled row, the
//  blank-inert row and the replay/screen digests) lives in
//  probe/medium-engine against baselines/blender.json; what a source scan
//  CAN prove is pinned here.
//
//  Quick 261227-ctf: the Blend option `blendIgnoreMask` (canonical 0..100,
//  default 100 = ON) — ON skips the blank-paper gate in the three gather
//  consumers via the uBlendIgnoreMask uniform bound in bindGather; OFF (0)
//  reduces the gate to the 261226-qeu literal.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as blendLaw from './blendLaw'
import { BLEND_DILUTE_SPREAD, blendSpread, blendWeight, clamp01 } from './blendLaw'
import { BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL } from './shaders'
import { DEFAULT_PARAMS } from './Engine'
import { DEFAULT_CANONICAL_PARAMS, toEngineParams } from './params'
import { MEDIUMS, mediumById } from './mediums'
import { AQUARELLE_TOOLS, isAquarellePaintTool, type AquarelleTool } from '../payload/toStudioStroke'
import { engineToolForAquarelleTool } from '../adapter/engineAdapter'
import { ENGINE_TOOLS, stampTool, toolBridgeFraction, toolEffectiveRadius } from '../engine/deposit'
import { createSheet, totalPigment, wetPixelCount, type FluidSheet } from '../engine/fluid'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
const PARAMS_SOURCE = readFileSync(resolve(HERE, 'params.ts'), 'utf8')
const DEPOSIT_SOURCE = readFileSync(resolve(HERE, '..', 'engine', 'deposit.ts'), 'utf8')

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

/** Count of pixels carrying any pigment (mirrors fluid.test.ts). */
function countPigmented(sheet: FluidSheet): number {
  let n = 0
  for (let i = 0; i < sheet.mobile.length; i++) {
    if ((sheet.mobile[i] ?? 0) + (sheet.fixed[i] ?? 0) > 1e-6) n++
  }
  return n
}

const BLEND_GUARD =
  'if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0 || this.photoBaseBound()))) break;'
const WET_MIX = 'wet = mix(wet, 1.0, uBlend);'
const FIRST_DAB_SEED = 'if (uBlend > 0.5 && uTravel <= 0.0) pickup = 1.0;'
// 261227-ctf: the blank-paper gate now runs unless the ignore-mask option is on
// (uBlendIgnoreMask < 0.5). With the option OFF (uniform 0) the condition
// reduces to the 261226-qeu literal `uBlend > 0.5`.
const BLANK_GATE =
  'if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));'
const BLEND_IGNORE_MASK_UNIFORM = 'uniform float uBlendIgnoreMask;'
const OLD_BLANK_GATE = 'if (uBlend > 0.5) a *= '
const SMEAR_MIX =
  'float smear = smearWeight(g.nearest, uAlongPx + q.y * uHalfWidthPx, mix(wetAt(vUv), 1.0, uBlend));'

// ---------------------------------------------------------------------------
// 1. The pure Blend law (blendLaw.ts)
// ---------------------------------------------------------------------------

describe('blendLaw — the pigment-free Medium blend law', () => {
  it('exports the Blend constants and no o78 blender symbols', () => {
    expect(BLEND_DILUTE_SPREAD).toBe(0.5)
    expect(clamp01(0)).toBe(0)
    expect(clamp01(0.5)).toBe(0.5)
    expect(clamp01(1)).toBe(1)
    expect(clamp01(1.5)).toBe(1)
    expect(clamp01(-0.4)).toBe(0)
    expect(clamp01(Number.NaN)).toBe(0)
    for (const name of [
      'blenderWeight',
      'blenderSpread',
      'blenderCarry',
      'blenderWet',
      'BLENDER_MIX_RADIUS',
      'BLENDER_MIX_TAPS',
      'BLENDER_STAMP_EXTENT',
    ]) {
      expect(name in blendLaw, name).toBe(false)
    }
  })

  it('blendSpread(dilution) = 1 + BLEND_DILUTE_SPREAD * clamp01(dilution)', () => {
    // 0 -> 1 (the tip footprint 1:1), 0.5 -> 1.25, 1 -> 1.5.
    expect(blendSpread(0)).toBe(1)
    expect(blendSpread(0.5)).toBe(1.25)
    expect(blendSpread(1)).toBe(1.5)
    // out-of-range clamps.
    expect(blendSpread(2)).toBe(1.5)
    expect(blendSpread(-1)).toBe(1)
    // non-finite is inert (spread 1).
    expect(blendSpread(Number.NaN)).toBe(1)
    expect(blendSpread(Number.POSITIVE_INFINITY)).toBe(1)
    expect(blendSpread(Number.NEGATIVE_INFINITY)).toBe(1)
  })

  it('blendWeight(blendStrength) = clamp01(blendStrength)', () => {
    // 0 -> 0 (the stamp guard breaks before any touch, snapshot or draw).
    expect(blendWeight(0)).toBe(0)
    expect(blendWeight(0.5)).toBe(0.5)
    expect(blendWeight(1)).toBe(1)
    // out-of-range clamps.
    expect(blendWeight(1.5)).toBe(1)
    expect(blendWeight(-0.4)).toBe(0)
    // non-finite is inert (0).
    expect(blendWeight(Number.NaN)).toBe(0)
    expect(blendWeight(Number.POSITIVE_INFINITY)).toBe(0)
    expect(blendWeight(Number.NEGATIVE_INFINITY)).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// 2. Shaders — uBlend on the carrier and the three gather consumers
// ---------------------------------------------------------------------------

describe('Blend shaders', () => {
  it('bristleCarrierFS declares uBlend, mixes the wet sample to 1 and seeds the first dab', () => {
    const carrier = shaderSource('bristleCarrierFS')
    expect(carrier).toContain('uniform float uBlend;')
    // 261227-ctf: the ignore-mask uniform is a gather-consumer gate only.
    expect(carrier).not.toContain('uBlendIgnoreMask')
    expect(carrier).toContain(WET_MIX)
    expect(carrier).toContain(FIRST_DAB_SEED)
    const wetSampleAt = carrier.indexOf(
      'float wet = (wetAt(pos - tapUv) + wetAt(pos) + wetAt(pos + tapUv)) * (1.0 / 3.0);',
    )
    const wetMixAt = carrier.indexOf(WET_MIX)
    expect(wetSampleAt).toBeGreaterThanOrEqual(0)
    expect(wetMixAt).toBeGreaterThan(wetSampleAt)
    const pickupAt = carrier.indexOf(
      'float pickup = clamp(uPickupRate * thirst * uTravel * wet * touch * liftGate, 0.0, 0.75);',
    )
    const seedAt = carrier.indexOf(FIRST_DAB_SEED)
    expect(pickupAt).toBeGreaterThanOrEqual(0)
    expect(seedAt).toBeGreaterThan(pickupAt)
  })

  it('the three gather consumers declare uBlend, gate blank paper and mix the smear wet argument', () => {
    for (const name of ['bristleDepositFS', 'bristleCoverFS', 'bristleCoverLayerFS']) {
      const src = shaderSource(name)
      expect(src, name).toContain('uniform float uBlend;')
      expect(src, name).toContain(BLEND_IGNORE_MASK_UNIFORM)
      expect(src, name).toContain(SMEAR_MIX)
      expect(src, name).toContain(BLANK_GATE)
      const aAt = src.indexOf('float a = clamp(g.coverage, 0.0, 1.0);')
      const gateAt = src.indexOf(BLANK_GATE)
      const discardAfter = src.indexOf('if (a <= 1e-3) discard;', gateAt)
      expect(aAt, `${name} coverage line`).toBeGreaterThanOrEqual(0)
      expect(gateAt, `${name} blank gate`).toBeGreaterThan(aAt)
      expect(discardAfter, `${name} post-gate discard`).toBeGreaterThan(gateAt)
    }
  })

  it('the conditional blank-paper gate replaces the unconditional literal in exactly the three gather consumers', () => {
    expect(SHADERS_SOURCE.split(BLANK_GATE).length - 1, 'new gate literal count').toBe(3)
    expect(SHADERS_SOURCE).not.toContain(OLD_BLANK_GATE)
    expect(SHADERS_SOURCE.split(BLEND_IGNORE_MASK_UNIFORM).length - 1, 'uniform declaration count').toBe(3)
  })

  it('leaves the gather, wetAt and smearWeight untouched (no uBlend in the gather)', () => {
    // 261226-qeu: the neutral gather source stays byte-identical.
    expect(BRISTLE_GATHER).not.toContain('uBlend')
    expect(BRISTLE_GATHER_NEUTRAL).not.toContain('uBlend')
    // 261227-ctf: the ignore-mask uniform stays out of the gather sources too.
    expect(BRISTLE_GATHER).not.toContain('uBlendIgnoreMask')
    expect(BRISTLE_GATHER_NEUTRAL).not.toContain('uBlendIgnoreMask')
    // 261227-e2b: the photo-base weight uniform is spliced into the base
    // gathers only — the neutral gathers declare no uPhotoBase.
    expect(BRISTLE_GATHER).not.toContain('uPhotoBase')
    expect(BRISTLE_GATHER_NEUTRAL).not.toContain('uPhotoBase')
    expect(BRISTLE_GATHER).toContain('return exp(-age / max(uWetSeconds, 1.0)) * min(texture(uSnapB, uv).a / uBodyFloor, 1.0);')
    expect(BRISTLE_GATHER).toContain('float k = uSmear * wet;')
    expect(BRISTLE_GATHER_NEUTRAL).toContain('float k = uSmear * wet;')
    expect(SHADERS_SOURCE.match(/float smearWeight\(/g) ?? []).toHaveLength(1)
  })

  it('deletes the o78 blender section and import from shaders.ts', () => {
    expect(SHADERS_SOURCE).not.toContain('blenderLaw')
    expect(SHADERS_SOURCE).not.toMatch(/blender/i)
  })
})

// ---------------------------------------------------------------------------
// 3. Engine wiring — the case 'blender' seam, gate sweep and uBlend binds
// ---------------------------------------------------------------------------

describe('Blend Engine wiring', () => {
  it('swaps the tool literal: blender in, pen tool out', () => {
    expect(ENGINE_SOURCE).toContain(
      "export type Tool = 'brush' | 'water' | 'blender' | 'lift' | 'photoPrint';",
    )
    expect(ENGINE_SOURCE).not.toContain("'pen' | 'lift'")
    expect(ENGINE_SOURCE).not.toContain("case 'pen'")
    expect(ENGINE_SOURCE).toContain(
      "const STROKE_LABEL: Record<Tool, string> = { brush: 'Brush stroke', water: 'Water', blender: 'Blend', lift: 'Lift', photoPrint: 'Photo print' };",
    )
  })

  it('imports blendSpread and blendWeight from ./blendLaw', () => {
    expect(ENGINE_SOURCE).toContain("import { blendSpread, blendWeight } from './blendLaw';")
    expect(ENGINE_SOURCE).not.toContain('./blenderLaw')
    expect(ENGINE_SOURCE).not.toContain('blenderLaw')
  })

  it("labells case 'blender' before case 'brush' with the blend guard first", () => {
    expect(ENGINE_SOURCE).toContain("case 'blender':\n      case 'brush': {")
    expect(ENGINE_SOURCE).not.toContain("case 'blender': {")
    const brushCase = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    const blendAt = brushCase.indexOf("const blend = s.tool === 'blender';")
    const guardAt = brushCase.indexOf(BLEND_GUARD)
    const smoothAt = brushCase.indexOf('if (s.smoothRelief) {')
    expect(blendAt, 'const blend line').toBeGreaterThanOrEqual(0)
    expect(guardAt, 'blend guard').toBeGreaterThan(blendAt)
    expect(smoothAt, 'the smoothRelief branch stays brush-only').toBeGreaterThan(guardAt)
  })

  it('snapshots the per-dab dabBlend beside dabTilt, before the switch', () => {
    expect(ENGINE_SOURCE).toContain('private dabBlend = false;')
    const head = sliceBetween(ENGINE_SOURCE, 'private stamp(', "case 'blender':")
    const tiltAt = head.indexOf('this.dabTiltY = s.tiltY;')
    const dabAt = head.indexOf("this.dabBlend = s.tool === 'blender';")
    expect(tiltAt).toBeGreaterThanOrEqual(0)
    expect(dabAt).toBeGreaterThan(tiltAt)
  })

  it('widens only the tool clause of the five brush gates', () => {
    // layerStrokeActive (also pinned in edgeBlur / relief / coverageLifecycle / motionLayer)
    // quick 261228-moi: the photoPrint reveal joins the layer gate too.
    expect(ENGINE_SOURCE).toContain(
      "&& (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);",
    )
    // impressionMode
    expect(ENGINE_SOURCE).toContain(
      "return !!b && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(b) && isSurfaceBristleResponse(b) && (b.tipOffset ?? 1) === 0;",
    )
    // processInput and trace bristleStroke
    expect(
      (ENGINE_SOURCE.match(/const bristleStroke = \(s\.tool === 'brush' \|\| s\.tool === 'blender' \|\| s\.tool === 'photoPrint'\) && isBristleResponse\(this\.brush\);/g) ?? []).length,
      'processInput and trace widen the tool clause',
    ).toBe(2)
    // recordEndRadius
    expect(ENGINE_SOURCE).toContain("if (s.tool !== 'brush' && s.tool !== 'blender' && s.tool !== 'photoPrint') return;")
    // smoothRelief and updateCursor shaped stay brush-only
    expect(ENGINE_SOURCE).toContain("const smoothRelief = e.shiftKey && tool === 'brush';")
    expect(ENGINE_SOURCE).toContain("const shaped = tool === 'brush' || tool === 'water';")
  })

  it("radius('blender') = brushRadius(...) * blendSpread(dilution)", () => {
    const radius = sliceBetween(ENGINE_SOURCE, 'private radius(', 'private brushRadius(')
    expect(radius).toContain(
      "case 'blender': return this.brushRadius(pr, speed, widthFactor) * blendSpread(this.params.dilution);",
    )
    expect(radius).not.toContain("case 'pen'")
  })

  it("spacingFrac('blender') joins the brush arm in both ternaries", () => {
    const spacing = sliceBetween(ENGINE_SOURCE, 'private spacingFrac(', 'private stamp(')
    expect(spacing).toContain(
      "const frac = tool === 'brush' || tool === 'water' || tool === 'blender' || tool === 'photoPrint' ? b.spacing * Math.sqrt(b.aspect) : 0.5;",
    )
    expect(spacing).toContain(
      "return tool === 'brush' || tool === 'blender' || tool === 'photoPrint' ? frac / this.samplingScale() : frac;",
    )
  })

  it('a blend stroke adds no water and pushes no fluid', () => {
    const brushCase = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")
    expect(brushCase).toContain(
      'const wet = blend ? 0 : (0.25 + 0.75 * P.water) * (0.7 + 0.3 * pr) * b.water * (0.4 + 0.6 * reservoir);',
    )
    expect(brushCase).toContain(
      'if (moving && b.water > 0 && !blend) this.splatVelocity(x, y, r * 1.2, vx, vy, (15 + P.flow * 95) * 0.25 * b.flow);',
    )
  })

  it('bristleInk snapshots on a Blend dab at blendStrength > 0', () => {
    const ink = sliceBetween(ENGINE_SOURCE, 'private bristleInk(', 'private bristleSnapshot(')
    expect(ink).toContain(
      'if (this.dabBlend ? this.params.blendStrength > 0 : this.params.pickup > 0) this.bristleSnapshot(rect);',
    )
  })

  it('beginBristles seeds zero pigment rows (a and b) for a Blend dab', () => {
    const begin = sliceBetween(ENGINE_SOURCE, 'private beginBristles(', 'private tipOffsetDabAllowed(')
    expect(begin).toContain('const blendSeed = this.dabBlend;')
    expect(begin).toContain('if (blendSeed) {')
    expect(begin).toContain('a.set([0, 0, 0, 0], i * 4);')
    expect(begin).toContain('b.set([0, 0, 0, 0], i * 4);')
    expect(begin).toContain('c.set([set.data[base + 6]!, set.data[base]!, set.data[base + 4]!, vj], i * 4);')
  })

  it('carrierPass binds the Blend weight, uRefillRate 0, zero pigment and uBlend 1', () => {
    expect(ENGINE_SOURCE).toContain('const ZERO_PIGMENT = [0, 0, 0, 0, 0, 0, 0] as const;')
    const carrier = sliceBetween(ENGINE_SOURCE, 'private carrierPass(', 'private bindGather(')
    expect(carrier).toContain('if (this.dabBlend) {')
    expect(carrier).toContain(
      'gl.uniform1f(p.u.uPickupRate!, this.pickupResponse(blendWeight(this.params.blendStrength)));',
    )
    expect(carrier).toContain('gl.uniform1f(p.u.uRefillRate!, 0);')
    // The brush branch literals stay verbatim.
    expect(carrier).toContain('gl.uniform1f(p.u.uPickupRate!, this.pickupResponse(this.params.pickup));')
    expect(carrier).toContain('gl.uniform1f(p.u.uRefillRate!, this.params.refill);')
    expect(carrier).toContain('const c = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;')
    expect(carrier).toContain('gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);')
    // 261227-ctf: the ignore-mask uniform is bound in bindGather only.
    expect(carrier).not.toContain('uBlendIgnoreMask')
  })

  it('bindGather binds the Blend weight and zero pigment coefficients with uBlend 1', () => {
    const gather = sliceBetween(ENGINE_SOURCE, 'private bindGather(', 'private bristleInk(')
    expect(gather).toContain(
      'gl.uniform1f(p.u.uSmear!, this.pickupResponse(blendWeight(this.params.blendStrength)));',
    )
    expect(gather).toContain('gl.uniform1f(p.u.uSmear!, this.pickupResponse(this.params.pickup));')
    expect(gather).toContain('const pc = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;')
    expect(gather).toContain('gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);')
    // 261227-ctf: the ignore-mask option (1 = skip the blank-paper gate) is
    // bound from the current dab's params immediately after uBlend.
    expect(gather).toContain('gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);')
    const uBlendAt = gather.indexOf('gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);')
    const maskAt = gather.indexOf('gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);')
    expect(maskAt).toBeGreaterThan(uBlendAt)
    // 261227-e2b: the photo-base weight (1 = the only base present is a
    // photo base) is bound immediately after uBlendIgnoreMask.
    const PHOTO_BASE_BIND = 'gl.uniform1f(p.u.uPhotoBase!, this.photoBaseBound() ? 1 : 0);'
    expect(gather).toContain(PHOTO_BASE_BIND)
    const maskLine = 'gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);'
    const afterMask = gather.slice(gather.indexOf(maskLine) + maskLine.length)
    const nextUniform = afterMask.indexOf('gl.uniform')
    expect(nextUniform, 'a uniform bind follows uBlendIgnoreMask').toBeGreaterThan(-1)
    expect(
      afterMask.slice(nextUniform, nextUniform + PHOTO_BASE_BIND.length),
      'uPhotoBase is the next uniform bind after uBlendIgnoreMask',
    ).toBe(PHOTO_BASE_BIND)
  })

  it('deletes the o78 Blender machinery from Engine.ts', () => {
    for (const gone of [
      'blenderSnap',
      'blenderAtten',
      'blenderReliefAtten',
      'blenderDeposit',
      'blenderRelief',
      'bindBlenderFootprint',
      'BLENDER_MIX_RADIUS',
      'BLENDER_STAMP_EXTENT',
      'BLENDER_MIX_TAPS',
      'BLENDER_DILUTE_SPREAD',
      'BLENDER_PRESS_MIN',
      'blenderCarry',
      'blenderSpread',
      'blenderWeight',
    ]) {
      expect(ENGINE_SOURCE, gone).not.toContain(gone)
    }
  })
})

// ---------------------------------------------------------------------------
// 4. Canonical params + medium records
// ---------------------------------------------------------------------------

describe('blendStrength and dilution params', () => {
  it('defaults to 50 canonical and 0.5 engine', () => {
    expect(DEFAULT_CANONICAL_PARAMS.blendStrength).toBe(50)
    expect(DEFAULT_CANONICAL_PARAMS.dilution).toBe(50)
    expect(DEFAULT_PARAMS.blendStrength).toBe(0.5)
    expect(DEFAULT_PARAMS.dilution).toBe(0.5)
  })

  it('maps 0..100 onto 0..1 with the reliefPressure table and a 0.5 fallback', () => {
    for (const key of ['blendStrength', 'dilution'] as const) {
      expect(toEngineParams({ [key]: 0 })[key]).toBe(0)
      expect(toEngineParams({ [key]: 50 })[key]).toBe(0.5)
      expect(toEngineParams({ [key]: 100 })[key]).toBe(1)
      expect(toEngineParams({ [key]: 250 })[key]).toBe(1)
      expect(toEngineParams({ [key]: -40 })[key]).toBe(0)
      // Absent and non-finite input falls back to the neutral 0.5, never 0.
      expect(toEngineParams({})[key]).toBe(0.5)
      expect(toEngineParams({ [key]: Number.NaN })[key]).toBe(0.5)
      expect(toEngineParams({ [key]: Number.NEGATIVE_INFINITY })[key]).toBe(0.5)
    }
  })

  it('states 50 on both built-in medium records', () => {
    for (const medium of MEDIUMS) {
      expect(medium.params.blendStrength, `${medium.id} blendStrength`).toBe(50)
      expect(medium.params.dilution, `${medium.id} dilution`).toBe(50)
    }
    expect(mediumById('watercolor')?.params.blendStrength).toBe(50)
    expect(mediumById('acrylic')?.params.dilution).toBe(50)
  })

  it('declares blendIgnoreMask at 100 canonical (ON) and 1 engine (quick 261227-ctf)', () => {
    expect(DEFAULT_CANONICAL_PARAMS.blendIgnoreMask).toBe(100)
    expect(DEFAULT_PARAMS.blendIgnoreMask).toBe(1)
  })

  it('maps blendIgnoreMask 0..100 onto 0..1 with an ON (1) fallback for absent or non-finite input', () => {
    expect(toEngineParams({ blendIgnoreMask: 0 }).blendIgnoreMask).toBe(0)
    expect(toEngineParams({ blendIgnoreMask: 50 }).blendIgnoreMask).toBe(0.5)
    expect(toEngineParams({ blendIgnoreMask: 100 }).blendIgnoreMask).toBe(1)
    expect(toEngineParams({ blendIgnoreMask: 250 }).blendIgnoreMask).toBe(1)
    expect(toEngineParams({ blendIgnoreMask: -40 }).blendIgnoreMask).toBe(0)
    // Absent and non-finite input falls back to the ON default 100 -> 1, never OFF.
    expect(toEngineParams({}).blendIgnoreMask).toBe(1)
    expect(toEngineParams({ blendIgnoreMask: Number.NaN }).blendIgnoreMask).toBe(1)
    expect(toEngineParams({ blendIgnoreMask: Number.NEGATIVE_INFINITY }).blendIgnoreMask).toBe(1)
  })

  it('states blendIgnoreMask 100 (ON) on both built-in medium records', () => {
    for (const medium of MEDIUMS) {
      expect(medium.params.blendIgnoreMask, `${medium.id} blendIgnoreMask`).toBe(100)
    }
    expect(mediumById('watercolor')?.params.blendIgnoreMask).toBe(100)
    expect(mediumById('acrylic')?.params.blendIgnoreMask).toBe(100)
  })

  it('documents the Blend law on params.ts and keeps the o78 law text out', () => {
    expect(PARAMS_SOURCE).toContain('blendWeight')
    expect(PARAMS_SOURCE).toContain('pickupResponse')
    expect(PARAMS_SOURCE).toContain('blendSpread')
    for (const gone of ['blenderWeight', 'blenderSpread', 'blenderCarry', 'blenderWet', 'blenderLaw', 'BLENDER_']) {
      expect(PARAMS_SOURCE, gone).not.toContain(gone)
    }
  })
})

// ---------------------------------------------------------------------------
// 5. Payload + adapter tool swap
// ---------------------------------------------------------------------------

describe('payload and adapter tool swap', () => {
  it('AQUARELLE_TOOLS carries blender in the rail pen slot', () => {
    expect([...AQUARELLE_TOOLS]).toEqual(['brush', 'watercolor', 'water', 'blender', 'lift', 'photoPrint'])
    expect(AQUARELLE_TOOLS).not.toContain('pen')
  })

  it('keeps the paint-tool predicate to brush and watercolor (a blender is not a paint tool)', () => {
    expect(isAquarellePaintTool('brush')).toBe(true)
    expect(isAquarellePaintTool('watercolor')).toBe(true)
    expect(isAquarellePaintTool('water')).toBe(false)
    expect(isAquarellePaintTool('blender')).toBe(false)
    expect(isAquarellePaintTool('lift')).toBe(false)
  })

  it('maps the payload blender tool to the engine blender mode (unknown falls back to brush)', () => {
    expect(engineToolForAquarelleTool('blender')).toBe('blender')
    expect(engineToolForAquarelleTool('watercolor')).toBe('brush')
    expect(engineToolForAquarelleTool('water')).toBe('water')
    expect(engineToolForAquarelleTool('lift')).toBe('lift')
    expect(engineToolForAquarelleTool('photoPrint')).toBe('photoPrint')
    expect(engineToolForAquarelleTool('nope')).toBe('brush')
  })
})

// ---------------------------------------------------------------------------
// 6. The CPU oracle (deposit.ts) — the Blend no-op
// ---------------------------------------------------------------------------

describe('deposit.ts tool swap', () => {
  it('ENGINE_TOOLS is brush | water | blender | lift | photoPrint with no pen constants or arm left', () => {
    expect([...ENGINE_TOOLS]).toEqual(['brush', 'water', 'blender', 'lift', 'photoPrint'])
    expect(DEPOSIT_SOURCE).not.toContain('PEN_')
    expect(DEPOSIT_SOURCE).not.toContain("case 'pen'")
    expect(DEPOSIT_SOURCE).toContain("case 'blender':")
    expect(toolEffectiveRadius('blender', 4)).toBe(4)
    expect(toolBridgeFraction('blender')).toBe(0.35)
  })

  it("the blender case is a no-op — no stampWet, no splatVelocity, no rng draw", () => {
    const blenderCase = sliceBetween(DEPOSIT_SOURCE, "case 'blender':", 'default:')
    expect(blenderCase).not.toContain('stampWet')
    expect(blenderCase).not.toContain('splatVelocity')
    expect(blenderCase).not.toContain('rng')
  })

  it('refuses the removed pen tool fail-closed', () => {
    const sheet = createSheet(8, 8)
    expect(() => stampTool(sheet, 'pen' as unknown as AquarelleTool, 4, 4, { radius: 2 })).toThrow(
      'Unknown aquarelle tool: pen (expected brush | water | blender | lift | photoPrint)',
    )
  })

  it('a blender stamp on the CPU oracle is a no-op — nothing wetted, no pigment stamped', () => {
    const sheet = createSheet(32, 32)
    stampTool(sheet, 'blender', 16, 16, { radius: 4, water: 1 })
    expect(wetPixelCount(sheet)).toBe(0)
    expect(totalPigment(sheet)).toBe(0)
    expect(countPigmented(sheet)).toBe(0)
  })
})
