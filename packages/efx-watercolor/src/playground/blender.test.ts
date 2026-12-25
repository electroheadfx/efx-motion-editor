// ============================================================
//  Blender tool — dab law, shaders, engine wiring and tool swap pins
//  (quick 261225-hvk, Quick Prompt 03 — relief blender).
//
//  The Blender replaces the rail Pen tool after Water: a brush-stroke
//  mixer that smears pigment and moves paint thickness as ONE gesture
//  (snapshot -> attenuate by strength x footprint mask at vUv -> re-deposit
//  the snapshot a motion lag back x the SAME strength x the SAME mask at
//  the source uv suv), pushes standing water in watercolor mode, and owns
//  its own parameter-visibility context. Quick 261225-mwa repaired the dab
//  law: mask-at-source (mass conserved, a dwell is an identity) and dilution
//  as a uniform spread of the ONE shared footprint.
//
//  Family: source-scan on the existing setup — no new config. vitest has
//  no WebGL2, so the byte-level proof (smear colour, moved relief, the
//  coupled row, the watercolor push row, the blank-sheet inert row and
//  the replay digests) lives in probe/medium-engine against
//  baselines/blender.json; what a source scan CAN prove is pinned here.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  BLENDER_DILUTE_SPREAD,
  BLENDER_DWELL_PUSH,
  BLENDER_LAG_FRAC,
  BLENDER_PRESS_MIN,
  BLENDER_PUSH,
  BLENDER_STAMP_EXTENT,
  BLENDER_WATER_MAX,
  blenderCarry,
  blenderLag,
  blenderSpread,
  blenderWeight,
  blenderWet,
} from './blenderLaw'
import {
  BLENDER_FOOTPRINT,
  blenderAttenFS,
  blenderDepositFS,
  blenderReliefAttenFS,
  blenderReliefFS,
  blenderSnapFS,
  reliefFS,
  stampFS,
} from './shaders'
import { DEFAULT_PARAMS } from './Engine'
import { DEFAULT_CANONICAL_PARAMS, toEngineParams } from './params'
import { MEDIUMS, mediumById } from './mediums'
import { AQUARELLE_TOOLS, isAquarellePaintTool, type AquarelleTool } from '../payload/toStudioStroke'
import { engineToolForAquarelleTool } from '../adapter/engineAdapter'
import { ENGINE_TOOLS, stampTool, toolBridgeFraction, toolEffectiveRadius } from '../engine/deposit'
import { createSheet, totalPigment, wetPixelCount } from '../engine/fluid'

const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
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

const FOOTPRINT_UNIFORMS = [
  'uAspect', 'uAxis', 'uGrain', 'uGrainThr', 'uJitter', 'uPaper', 'uPoint',
  'uRadius', 'uRough', 'uRound', 'uTip', 'uTipAspect', 'uTipRotation',
].sort()

const BLENDER_FOOTPRINT_UNIFORMS = [...FOOTPRINT_UNIFORMS, 'uSpread', 'uTipBlur', 'uTipSample'].sort()

const PAPER_GATE = 'f *= mix(1.0, smoothstep(uGrainThr - 0.08, uGrainThr + 0.08, h), uGrain);'
const ROTATION_FORMULA = 'vec2 tq = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));'

/** The SolidTuning tip-sampler rows every blender footprint shader carries. */
const TIP_SAMPLER_PINS = [
  'float blurBias = clamp(uTipBlur, 0.0, 1000.0) * 0.0072;',
  'float t = texture(uTip, uv, blurBias).r;',
  'float sDose = clamp(uTipSample, 0.0, 5000.0) * 0.0002;',
  'texture(uTip, vec2(uv.x, fract(uv.y + shift)), blurBias).r',
  'sDose * 0.1667',
  'sDose * 0.3333',
  'sDose * 0.5',
  'sDose * 0.6667',
  'sDose * 0.8333',
  'blenderTap(uv, sDose, blurBias)',
  't = mix(t, max(t, sMax), step(1e-4, uTipSample));',
]

// ---------------------------------------------------------------------------
// 1. The pure dab law (blenderLaw.ts)
// ---------------------------------------------------------------------------

describe('blenderLaw — the probe-calibrated dab law', () => {
  it('exports the probe-calibrated constants', () => {
    expect(BLENDER_LAG_FRAC).toBe(0.35)
    expect(BLENDER_PRESS_MIN).toBe(0.35)
    expect(BLENDER_DILUTE_SPREAD).toBe(0.5)
    expect(BLENDER_WATER_MAX).toBe(0.45)
    expect(BLENDER_PUSH).toBe(0.25)
    expect(BLENDER_DWELL_PUSH).toBe(0.5)
    expect(BLENDER_STAMP_EXTENT).toBe(2.0)
  })

  it('blenderSpread(dilution) = 1 + BLENDER_DILUTE_SPREAD * clamp01(dilution)', () => {
    // 0 -> 1 (the tip footprint 1:1), 0.5 -> 1.25, 1 -> 1.5.
    expect(blenderSpread(0)).toBe(1)
    expect(blenderSpread(0.5)).toBe(1.25)
    expect(blenderSpread(1)).toBe(1.5)
    // out-of-range clamps.
    expect(blenderSpread(2)).toBe(1.5)
    expect(blenderSpread(-1)).toBe(1)
    // non-finite is inert (spread 1).
    expect(blenderSpread(Number.NaN)).toBe(1)
    expect(blenderSpread(Number.POSITIVE_INFINITY)).toBe(1)
    expect(blenderSpread(Number.NEGATIVE_INFINITY)).toBe(1)
  })

  it('blenderWeight(b, p) = clamp01(b) * (PRESS_MIN + (1 - PRESS_MIN) * clamp01(p))', () => {
    // 0 blendStrength mixes nothing at any pressure.
    expect(blenderWeight(0, 0)).toBe(0)
    expect(blenderWeight(0, 0.5)).toBe(0)
    expect(blenderWeight(0, 1)).toBe(0)
    // light pressure floors at BLENDER_PRESS_MIN; full strength + full press is 1.
    expect(blenderWeight(1, 0)).toBe(0.35)
    expect(blenderWeight(1, 1)).toBe(1)
    expect(blenderWeight(0.5, 0.5)).toBe(0.3375)
    // out-of-range and non-finite input clamps or zeroes.
    expect(blenderWeight(1.5, 0.5)).toBe(blenderWeight(1, 0.5))
    expect(blenderWeight(-0.4, 0.5)).toBe(0)
    expect(blenderWeight(1, 1.5)).toBe(1)
    expect(blenderWeight(1, -1)).toBe(0.35)
    expect(blenderWeight(Number.NaN, 0.5)).toBe(0)
    expect(blenderWeight(0.5, Number.NaN)).toBe(0)
    expect(blenderWeight(Number.POSITIVE_INFINITY, 0.5)).toBe(0)
    expect(blenderWeight(0.5, Number.NEGATIVE_INFINITY)).toBe(0)
  })

  it('blenderCarry = blenderWeight / blenderSpread(dilution)^2', () => {
    // dilution 0: spread 1 — equals the weight bit-exact.
    expect(blenderCarry(0.5, 0, 0.5)).toBe(blenderWeight(0.5, 0.5))
    expect(blenderCarry(1, 0, 0)).toBe(blenderWeight(1, 0))
    expect(blenderCarry(1, 0, 1)).toBe(blenderWeight(1, 1))
    // dilution 1: spread 1.5 -> strength / 2.25 (a wider, thinner smear over the
    // same moved load — never a new pigment).
    expect(blenderCarry(1, 1, 1)).toBeCloseTo(1 / 2.25, 12)
    expect(blenderCarry(1, 1, 0)).toBeCloseTo(0.35 / 2.25, 12)
    // dilution 0.5: spread 1.25 -> strength / 1.5625.
    expect(blenderCarry(0.5, 0.5, 0.5)).toBeCloseTo(blenderWeight(0.5, 0.5) / 1.5625, 12)
    // the grid equality over blend strengths, dilutions and pressures.
    for (const b of [0, 0.25, 0.5, 1]) {
      for (const d of [0, 0.25, 0.5, 0.75, 1]) {
        for (const p of [0, 0.5, 1]) {
          expect(blenderCarry(b, d, p)).toBeCloseTo(
            blenderWeight(b, p) / (blenderSpread(d) ** 2),
            12,
          )
        }
      }
    }
    // monotone non-increasing in dilution.
    const series = [0, 0.25, 0.5, 0.75, 1].map((d) => blenderCarry(0.5, d, 0.5))
    for (let i = 1; i < series.length; i += 1) {
      expect(series[i]!).toBeLessThanOrEqual(series[i - 1]!)
    }
    // non-finite dilution is inert.
    expect(blenderCarry(0.5, Number.NaN, 0.5)).toBe(0)
    expect(blenderCarry(0.5, Number.POSITIVE_INFINITY, 0.5)).toBe(0)
    expect(blenderCarry(Number.NaN, 0.5, 0.5)).toBe(0)
  })

  it('blenderWet(dilution) = BLENDER_WATER_MAX * clamp01(dilution)', () => {
    expect(blenderWet(0)).toBe(0)
    expect(blenderWet(0.5)).toBe(0.225)
    expect(blenderWet(1)).toBe(0.45)
    expect(blenderWet(-1)).toBe(0)
    expect(blenderWet(2)).toBe(0.45)
    expect(blenderWet(Number.NaN)).toBe(0)
  })

  it('blenderLag(r) = r * BLENDER_LAG_FRAC', () => {
    expect(blenderLag(0)).toBe(0)
    expect(blenderLag(0.1)).toBeCloseTo(0.035, 12)
    expect(blenderLag(2)).toBeCloseTo(0.7, 12)
  })
})

// ---------------------------------------------------------------------------
// 2. Shaders — the shared blender footprint prelude + the five new programs
// ---------------------------------------------------------------------------

describe('blender shaders', () => {
  it('leaves stampFS and reliefFS untouched (their uniform sets stay pinned)', () => {
    const stamp = uniformNames(stampFS)
    const relief = uniformNames(reliefFS)
    expect(stamp).toEqual([...FOOTPRINT_UNIFORMS, 'uColor0', 'uColor1'].sort())
    expect(relief).toEqual([...FOOTPRINT_UNIFORMS, 'uAmount'].sort())
    expect(stamp).not.toContain('uTipBlur')
    expect(stamp).not.toContain('uTipSample')
    expect(relief).not.toContain('uTipBlur')
    expect(relief).not.toContain('uTipSample')
  })

  it('BLENDER_FOOTPRINT is the stampFS footprint body plus uSpread and uTipBlur/uTipSample', () => {
    expect(uniformNames(BLENDER_FOOTPRINT)).toEqual(BLENDER_FOOTPRINT_UNIFORMS)
    // The footprint half is the stampFS body verbatim, with the dilution spread.
    expect(BLENDER_FOOTPRINT).toContain('uniform sampler2D uTip, uPaper;')
    expect(BLENDER_FOOTPRINT).toContain('uniform float uSpread;')
    expect(BLENDER_FOOTPRINT).toContain('vec2 p = vUv - uPoint; p.x *= uAspect;')
    expect(BLENDER_FOOTPRINT).toContain('if (abs(q.x) > 1.0 || abs(q.y) > 1.0) discard;')
    expect(BLENDER_FOOTPRINT).toContain(ROTATION_FORMULA)
    expect(BLENDER_FOOTPRINT).toContain('float th = uRough * 0.45;')
    expect(BLENDER_FOOTPRINT).toContain('float round = 1.0 - smoothstep(0.15, 1.0, d);')
    expect(BLENDER_FOOTPRINT).toContain('float f = mix(sharp, round, uRound);')
    expect(BLENDER_FOOTPRINT).toContain(PAPER_GATE)
    // The two-argument helper: the spread scales q uniformly after the tip
    // aspect and before the tip-space rotation / discard gate.
    expect(BLENDER_FOOTPRINT).toContain('float blenderFootprint(vec2 vUv, float spread){')
    expect(BLENDER_FOOTPRINT).not.toContain('float blenderFootprint(vec2 vUv){')
    expect(BLENDER_FOOTPRINT).toContain('q /= max(spread, 0.001);')
    const tipAspectAt = BLENDER_FOOTPRINT.indexOf('q.y /= uTipAspect;')
    const spreadAt = BLENDER_FOOTPRINT.indexOf('q /= max(spread, 0.001);')
    const rotationAt = BLENDER_FOOTPRINT.indexOf(ROTATION_FORMULA)
    expect(tipAspectAt).toBeGreaterThanOrEqual(0)
    expect(spreadAt).toBeGreaterThan(tipAspectAt)
    expect(rotationAt).toBeGreaterThan(spreadAt)
    expect(BLENDER_FOOTPRINT).toContain('return f;')
    // The SolidTuning tip-sampler rows: Tip blur is the mip bias, Sampling is
    // the six shifted taps along the tip's V axis (the STUDY_TIP_MASK law).
    for (const pin of TIP_SAMPLER_PINS) {
      expect(BLENDER_FOOTPRINT, pin).toContain(pin)
    }
    // One prelude, no interpolation inside it.
    expect(shaderSource('BLENDER_FOOTPRINT')).not.toContain('${')
  })

  it('blenderSnapFS copies ink.read + fixed on both attachments (full 4-lane views)', () => {
    expect(uniformNames(blenderSnapFS)).toEqual(['uFixedA', 'uFixedB', 'uInkA', 'uInkB'].sort())
    expect(blenderSnapFS).toContain('layout(location=0) out vec4 o0;')
    expect(blenderSnapFS).toContain('layout(location=1) out vec4 o1;')
    expect(blenderSnapFS).toContain('o0 = texture(uInkA, vUv) + texture(uFixedA, vUv);')
    expect(blenderSnapFS).toContain('o1 = texture(uInkB, vUv) + texture(uFixedB, vUv);')
    expect(blenderSnapFS).not.toContain('uTip')
    expect(blenderSnapFS).not.toContain('${BLENDER_FOOTPRINT}')
  })

  it('blenderAttenFS is the MRT footprint attenuation at vUv (uAmount x f on both attachments)', () => {
    expect(uniformNames(blenderAttenFS)).toEqual([...BLENDER_FOOTPRINT_UNIFORMS, 'uAmount'].sort())
    expect(blenderAttenFS).toContain('layout(location=0) out vec4 o0;')
    expect(blenderAttenFS).toContain('layout(location=1) out vec4 o1;')
    expect(blenderAttenFS).toContain('float f = blenderFootprint(vUv, uSpread);')
    expect(blenderAttenFS).not.toContain('float blenderFootprint(vUv);')
    expect(blenderAttenFS).toContain('o0 = vec4(uAmount * f);')
    expect(blenderAttenFS).toContain('o1 = vec4(uAmount * f);')
    for (const pin of TIP_SAMPLER_PINS) {
      expect(blenderAttenFS, pin).toContain(pin)
    }
  })

  it('blenderReliefAttenFS is the single-output footprint attenuation at vUv', () => {
    expect(uniformNames(blenderReliefAttenFS)).toEqual(
      [...BLENDER_FOOTPRINT_UNIFORMS, 'uAmount'].sort(),
    )
    expect(blenderReliefAttenFS).toContain('layout(location=0) out vec4 o0;')
    expect(blenderReliefAttenFS).not.toContain('layout(location=1)')
    expect(blenderReliefAttenFS).toContain('float f = blenderFootprint(vUv, uSpread);')
    expect(blenderReliefAttenFS).not.toContain('float blenderFootprint(vUv);')
    expect(blenderReliefAttenFS).toContain('o0 = vec4(uAmount * f);')
    for (const pin of TIP_SAMPLER_PINS) {
      expect(blenderReliefAttenFS, pin).toContain(pin)
    }
  })

  it('blenderDepositFS evaluates the mask at the source uv suv = vUv - uOffset x uStrength', () => {
    expect(uniformNames(blenderDepositFS)).toEqual(
      [...BLENDER_FOOTPRINT_UNIFORMS, 'uOffset', 'uSnapA', 'uSnapB', 'uStrength'].sort(),
    )
    expect(blenderDepositFS).toContain('layout(location=0) out vec4 o0;')
    expect(blenderDepositFS).toContain('layout(location=1) out vec4 o1;')
    expect(blenderDepositFS).toContain('uniform vec2 uOffset;')
    expect(blenderDepositFS).toContain('uniform float uStrength;')
    expect(blenderDepositFS).toContain('uniform sampler2D uSnapA, uSnapB;')
    // Mask at source: suv is computed FIRST, then the footprint is evaluated there.
    expect(blenderDepositFS).toContain('vec2 suv = vUv - uOffset;')
    expect(blenderDepositFS).toContain('float f = blenderFootprint(suv, uSpread);')
    expect(blenderDepositFS).not.toContain('float f = blenderFootprint(vUv);')
    const suvAt = blenderDepositFS.indexOf('vec2 suv = vUv - uOffset;')
    const footAt = blenderDepositFS.indexOf('float f = blenderFootprint(suv, uSpread);')
    expect(suvAt).toBeGreaterThanOrEqual(0)
    expect(footAt).toBeGreaterThan(suvAt)
    expect(blenderDepositFS).toContain('o0 = texture(uSnapA, suv) * (uStrength * f);')
    expect(blenderDepositFS).toContain('o1 = texture(uSnapB, suv) * (uStrength * f);')
    for (const pin of TIP_SAMPLER_PINS) {
      expect(blenderDepositFS, pin).toContain(pin)
    }
  })

  it('blenderReliefFS evaluates the mask at the source uv suv = vUv - uOffset x uAmount', () => {
    expect(uniformNames(blenderReliefFS)).toEqual(
      [...BLENDER_FOOTPRINT_UNIFORMS, 'uAmount', 'uOffset', 'uReliefSnap'].sort(),
    )
    expect(blenderReliefFS).toContain('layout(location=0) out vec4 o0;')
    expect(blenderReliefFS).not.toContain('layout(location=1)')
    expect(blenderReliefFS).toContain('vec2 suv = vUv - uOffset;')
    expect(blenderReliefFS).toContain('float f = blenderFootprint(suv, uSpread);')
    expect(blenderReliefFS).not.toContain('float f = blenderFootprint(vUv);')
    const suvAt = blenderReliefFS.indexOf('vec2 suv = vUv - uOffset;')
    const footAt = blenderReliefFS.indexOf('float f = blenderFootprint(suv, uSpread);')
    expect(suvAt).toBeGreaterThanOrEqual(0)
    expect(footAt).toBeGreaterThan(suvAt)
    expect(blenderReliefFS).toContain('o0 = vec4(texture(uReliefSnap, suv).r * uAmount * f);')
    for (const pin of TIP_SAMPLER_PINS) {
      expect(blenderReliefFS, pin).toContain(pin)
    }
  })

  it('wires the prelude into exactly the four footprint shaders', () => {
    expect(SHADERS_SOURCE).toContain('export const BLENDER_FOOTPRINT = `')
    expect(SHADERS_SOURCE.match(/\$\{BLENDER_FOOTPRINT\}/g) ?? []).toHaveLength(4)
    for (const name of ['blenderAttenFS', 'blenderReliefAttenFS', 'blenderDepositFS', 'blenderReliefFS']) {
      expect(shaderSource(name), name).toContain('${BLENDER_FOOTPRINT}')
    }
    expect(shaderSource('blenderSnapFS')).not.toContain('${BLENDER_FOOTPRINT}')
  })
})

// ---------------------------------------------------------------------------
// 3. Engine wiring — tool identity, the dab law and the new resources
// ---------------------------------------------------------------------------

describe('blender Engine wiring', () => {
  it('swaps the tool literal: blender in, pen tool out', () => {
    expect(ENGINE_SOURCE).toContain("export type Tool = 'brush' | 'water' | 'blender' | 'lift';")
    expect(ENGINE_SOURCE).not.toContain("'pen' | 'lift'")
    expect(ENGINE_SOURCE).not.toContain("case 'pen'")
    expect(ENGINE_SOURCE).toContain(
      "const STROKE_LABEL: Record<Tool, string> = { brush: 'Brush stroke', water: 'Water', blender: 'Blend', lift: 'Lift' };",
    )
  })

  it('imports the blender dab law from ./blenderLaw (blenderSpread in, blenderWeight out)', () => {
    const block = sliceBetween(ENGINE_SOURCE, 'import {\n  BLENDER_DWELL_PUSH,', "} from './blenderLaw';")
    for (const name of [
      'BLENDER_DWELL_PUSH',
      'BLENDER_LAG_FRAC',
      'BLENDER_PUSH',
      'BLENDER_STAMP_EXTENT',
      'blenderCarry',
      'blenderLag',
      'blenderSpread',
      'blenderWet',
    ]) {
      expect(block, name).toContain(name)
    }
    expect(block).not.toContain('blenderWeight')
  })

  it("radius('blender') = brushRadius(pr, speed, widthFactor) — the pen arm is gone", () => {
    const radius = sliceBetween(ENGINE_SOURCE, 'private radius(', 'private brushRadius(')
    expect(radius).toContain("case 'blender': return this.brushRadius(pr, speed, widthFactor);")
    expect(radius).not.toContain("case 'pen'")
  })

  it("spacingFrac('blender') joins the brush arm in both ternaries", () => {
    const spacing = sliceBetween(ENGINE_SOURCE, 'private spacingFrac(', 'private stamp(')
    expect(spacing).toContain(
      "const frac = tool === 'brush' || tool === 'water' || tool === 'blender' ? b.spacing * Math.sqrt(b.aspect) : 0.5;",
    )
    expect(spacing).toContain(
      "return tool === 'brush' || tool === 'blender' ? frac / this.samplingScale() : frac;",
    )
  })

  it('has case blender between water and lift, with case pen deleted', () => {
    expect(ENGINE_SOURCE).toContain("case 'blender': {")
    expect(ENGINE_SOURCE).not.toContain("case 'pen'")
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    const water = sliceBetween(ENGINE_SOURCE, "case 'water': {", "case 'blender': {")
    expect(water).toContain('this.brushNow = { x, y, r };')
    // The inert gate is the FIRST statement: blank or dry sheet -> nothing.
    const gateAt = blender.indexOf('const canWake = this.hasPaint || this.wetPeak > 0;')
    const breakAt = blender.indexOf('if (!canWake) break;')
    expect(gateAt).toBeGreaterThanOrEqual(0)
    expect(breakAt).toBeGreaterThan(gateAt)
  })

  it('computes carry / spread / wet from the blenderLaw and the motion lag in footprint space', () => {
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    expect(blender).toContain('const carry = blenderCarry(P.blendStrength, P.dilution, pr);')
    expect(blender).toContain('const spread = blenderSpread(P.dilution);')
    expect(blender).not.toContain('blenderWeight(P.blendStrength, pr)')
    expect(blender).toContain('const wetAmt = blenderWet(P.dilution);')
    expect(blender).toContain('const lag = blenderLag(r);')
    expect(blender).toContain('const offX = (dirX * lag) / aspect;')
    expect(blender).toContain('const offY = dirY * lag;')
    // The movement direction normalises in footprint space (vx * aspect, vy).
    expect(blender).toContain('const fx = vx * aspect, fy = vy;')
    expect(blender).toContain('const dryness = b.grain * 0.7;')
    expect(blender).toContain('const grainThr = 0.55 - 0.3 * pr;')
  })

  it('takes one touch + one fixed-views protection per stamp before eachDab (coverPass precedent)', () => {
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    expect(blender.match(/this\.touch\(/g) ?? []).toHaveLength(1)
    expect(blender.match(/this\.protectHistory\(1,/g) ?? []).toHaveLength(1)
    expect(blender).toContain(
      'const spanRect = this.stampRect(x, y, r * (1 + b.sizeJitter + b.scatter) * (1 + BLENDER_LAG_FRAC), this.dw, this.dh, BLENDER_STAMP_EXTENT);',
    )
    expect(blender).toContain('this.touch(spanRect);')
    const touchAt = blender.indexOf('this.touch(spanRect);')
    const protectAt = blender.indexOf('this.protectHistory(1,')
    const eachAt = blender.indexOf('this.eachDab(s, x, y, r,')
    expect(touchAt).toBeGreaterThanOrEqual(0)
    expect(protectAt).toBeGreaterThan(touchAt)
    expect(eachAt).toBeGreaterThan(protectAt)
  })

  it('snapshots the local sheet (colour via blenderSnap, relief via reliefRead) per dab', () => {
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    expect(blender).toContain(
      'const dabRect = this.stampRect(dx, dy, dr, this.dw, this.dh, BLENDER_STAMP_EXTENT);',
    )
    expect(blender).toContain(
      'const srcRect = this.stampRect(dx - offX, dy - offY, dr, this.dw, this.dh, BLENDER_STAMP_EXTENT);',
    )
    expect(blender).toContain('const rect = union(dabRect, srcRect);')
    expect(blender).toContain(
      'g.blit(this.relief.views[0]!, rect.x0, rect.y0, this.reliefRead.views[0]!, rect.x0, rect.y0, rect.x1 - rect.x0, rect.y1 - rect.y0);',
    )
    expect(blender).toContain('const snap = this.programs.blenderSnap;')
    expect(blender).toContain('gl.uniform1i(snap.u.uInkA!, g.bindTex(0, this.ink.read.tex[0]!));')
    expect(blender).toContain('gl.uniform1i(snap.u.uInkB!, g.bindTex(1, this.ink.read.tex[1]!));')
    expect(blender).toContain('gl.uniform1i(snap.u.uFixedA!, g.bindTex(2, this.fixed.tex[0]!));')
    expect(blender).toContain('gl.uniform1i(snap.u.uFixedB!, g.bindTex(3, this.fixed.tex[1]!));')
    expect(blender).toContain('g.draw(this.blenderSnap, rect);')
  })

  it('attenuates ink.read, fixed and relief under ZERO / ONE_MINUS_SRC_COLOR with the carry strength', () => {
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    expect(blender.match(/gl\.blendFunc\(gl\.ZERO, gl\.ONE_MINUS_SRC_COLOR\)/g) ?? []).toHaveLength(1)
    expect(blender).toContain('gl.blendEquation(gl.FUNC_ADD);')
    // The SAME strength the deposit binds: the mass-conserving pair.
    expect(blender).toContain('gl.uniform1f(atten.u.uAmount!, carry);')
    expect(blender).toContain('gl.uniform1f(reliefAtten.u.uAmount!, carry);')
    expect(blender).not.toContain('atten.u.uAmount!, w);')
    expect(blender).not.toContain('reliefAtten.u.uAmount!, w);')
    expect(blender).toContain('const atten = this.programs.blenderAtten;')
    expect(blender).toContain('const reliefAtten = this.programs.blenderReliefAtten;')
    expect(blender).toContain('g.draw(this.ink.read, rect);')
    expect(blender).toContain('g.draw(this.fixed, rect);')
    expect(blender).toContain('g.draw(this.relief, rect);')
  })

  it('re-deposits the snapshot at uOffset x carry under ONE / ONE into ink.read and relief', () => {
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    expect(blender.match(/gl\.blendFunc\(gl\.ONE, gl\.ONE\)/g) ?? []).toHaveLength(1)
    expect(blender).toContain('const dep = this.programs.blenderDeposit;')
    expect(blender).toContain('gl.uniform2f(dep.u.uOffset!, offX, offY);')
    expect(blender).toContain('gl.uniform1f(dep.u.uStrength!, carry);')
    expect(blender).toContain('gl.uniform1i(dep.u.uSnapA!, g.bindTex(2, this.blenderSnap.tex[0]!));')
    expect(blender).toContain('gl.uniform1i(dep.u.uSnapB!, g.bindTex(3, this.blenderSnap.tex[1]!));')
    expect(blender).toContain('const reliefDep = this.programs.blenderRelief;')
    expect(blender).toContain('gl.uniform2f(reliefDep.u.uOffset!, offX, offY);')
    expect(blender).toContain('gl.uniform1f(reliefDep.u.uAmount!, carry);')
    expect(blender).toContain('gl.uniform1i(reliefDep.u.uReliefSnap!, g.bindTex(2, this.reliefRead.tex[0]!));')
  })

  it('binds every blender footprint draw through bindBlenderFootprint (uSpread + SolidTuning rows)', () => {
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    expect(blender.match(/this\.bindBlenderFootprint\(/g) ?? []).toHaveLength(4)
    // Never the bare footprint binder: the read mask and the re-deposit mask
    // must be the same mask, carrying uSpread and uTipBlur / uTipSample.
    expect(blender).not.toContain('bindFootprint(')
    const helper = sliceBetween(ENGINE_SOURCE, 'private bindBlenderFootprint(', 'private drawStamp(')
    expect(helper).toContain(
      'private bindBlenderFootprint(p: Program, x: number, y: number, r: number, angle: number, grain: number, grainThr: number, spread: number) {',
    )
    expect(helper).toContain('this.bindFootprint(p, x, y, r, angle, 0, grain, grainThr);')
    expect(helper).toContain('gl.uniform1f(p.u.uSpread!, spread);')
    expect(helper).toContain('gl.uniform1f(p.u.uTipBlur!, this.solidTuning.tipBlur);')
    expect(helper).toContain('gl.uniform1f(p.u.uTipSample!, this.solidTuning.tipSample);')
    // All four call sites pass the spread as the last argument.
    for (const program of ['atten', 'reliefAtten', 'dep', 'reliefDep']) {
      expect(blender).toContain(
        `this.bindBlenderFootprint(${program}, dx, dy, dr, angle, dryness, grainThr, spread);`,
      )
    }
  })

  it('carries the watercolor-mode arms (wet + dilute + push) and no Motion-blur or drawRelief arm', () => {
    const blender = sliceBetween(ENGINE_SOURCE, "case 'blender': {", "case 'lift': {")
    expect(blender).toContain("const watercolorMode = brushGroupOf(b) === 'watercolor';")
    expect(blender).toContain(
      'this.brushWet(dx, dy, dr, angle, wet, Math.max(b.wetRound, 0.3), dryness, grainThr);',
    )
    expect(blender).toContain('const dilute = reliefDilute(wet);')
    expect(blender).toContain(
      'this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr, b.wetRound);',
    )
    expect(blender).toContain('this.brushNow = { x, y, r };')
    expect(blender).toContain(
      'this.splatVelocity(x, y, r * 1.15, vx, vy, (15 + P.flow * 95) * BLENDER_PUSH * b.flow);',
    )
    expect(blender).toContain(
      'const a = this.rng() * Math.PI * 2, m = (6 + 26 * P.flow) * pr * BLENDER_DWELL_PUSH;',
    )
    expect(blender).toContain('this.splatVelocityRaw(x, y, r * 0.9, Math.cos(a) * m, Math.sin(a) * m);')
    // The blender deposit draws through blenderReliefFS — never drawRelief.
    expect(blender).not.toContain('drawRelief(')
    // beginLevel's s.directLevel is the brush's unified layer path.
    expect(blender).not.toContain('directLevel')
    // Blend hygiene: the snapshot disables BLEND and the case ends with BLEND off.
    expect(blender).toContain('gl.disable(gl.BLEND);')
    expect(blender).toContain('this.gl.disable(this.gl.BLEND);')
  })

  it('allocates the blenderSnap target (LINEAR, 2 x RGBA16F), registers the five programs and lists it first in docTargets', () => {
    expect(ENGINE_SOURCE).toContain('private blenderSnap!: Target;')
    const alloc = sliceBetween(ENGINE_SOURCE, 'private allocateTargets() {', 'private allocateHistory()')
    expect(alloc).toContain(
      'this.blenderSnap = g.target(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);',
    )
    const docs = sliceBetween(ENGINE_SOURCE, 'private docTargets(): Target[] {', 'private layerTargets()')
    expect(docs).toContain(
      'this.blenderSnap, this.bristles.read, this.bristles.write, this.bristleShape, this.smearCanvas, this.relief, this.liveReliefEq, this.reliefStart, this.reliefRead, this.strokeFilm, this.strokeFilmRead,',
    )
    const programs = sliceBetween(
      ENGINE_SOURCE,
      'this.programs.decalNormal = this.g.program(S.decalNormalFS);',
      'this.fitCanvas();',
    )
    expect(programs).toContain('this.programs.blenderSnap = this.g.program(S.blenderSnapFS);')
    expect(programs).toContain('this.programs.blenderAtten = this.g.program(S.blenderAttenFS);')
    expect(programs).toContain(
      'this.programs.blenderReliefAtten = this.g.program(S.blenderReliefAttenFS);',
    )
    expect(programs).toContain('this.programs.blenderDeposit = this.g.program(S.blenderDepositFS);')
    expect(programs).toContain('this.programs.blenderRelief = this.g.program(S.blenderReliefFS);')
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
})

// ---------------------------------------------------------------------------
// 5. Payload + adapter tool swap
// ---------------------------------------------------------------------------

describe('payload and adapter tool swap', () => {
  it('AQUARELLE_TOOLS carries blender in the rail pen slot', () => {
    expect([...AQUARELLE_TOOLS]).toEqual(['brush', 'watercolor', 'water', 'blender', 'lift'])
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
    expect(engineToolForAquarelleTool('nope')).toBe('brush')
  })
})

// ---------------------------------------------------------------------------
// 6. The CPU oracle (deposit.ts) tool swap
// ---------------------------------------------------------------------------

describe('deposit.ts tool swap', () => {
  it('ENGINE_TOOLS is brush | water | blender | lift with no pen constants or arm left', () => {
    expect([...ENGINE_TOOLS]).toEqual(['brush', 'water', 'blender', 'lift'])
    expect(DEPOSIT_SOURCE).not.toContain('PEN_')
    expect(DEPOSIT_SOURCE).not.toContain("case 'pen'")
    expect(DEPOSIT_SOURCE).toContain("case 'blender':")
    expect(toolEffectiveRadius('blender', 4)).toBe(4)
    expect(toolBridgeFraction('blender')).toBe(0.35)
  })

  it('refuses the removed pen tool fail-closed', () => {
    const sheet = createSheet(8, 8)
    expect(() => stampTool(sheet, 'pen' as unknown as AquarelleTool, 4, 4, { radius: 2 })).toThrow(
      'Unknown aquarelle tool: pen (expected brush | water | blender | lift)',
    )
  })

  it('a blender stamp on the CPU oracle pushes water only, never pigment', () => {
    const sheet = createSheet(32, 32)
    stampTool(sheet, 'blender', 16, 16, { radius: 4, water: 1 })
    expect(wetPixelCount(sheet)).toBeGreaterThan(0)
    expect(totalPigment(sheet)).toBe(0)
  })
})
