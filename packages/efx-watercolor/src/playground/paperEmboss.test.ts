// ============================================================
//  paperEmboss.test.ts — quick 261222-tgt: the paper-level emboss law.
//
//  The paper tooth is a PAPER-level amplitude (uPaperEmboss, default 0.3,
//  surface-only), never the per-stroke Emboss gain (solidAmp). solidSurfC
//  splits the T term (amp = solidAmp, the paint relief) from the paper-tooth
//  term (uPaperEmboss); the paperCol paper-tint delta uses the correction
//  form so that its paint part keeps solidAmp while the paper-tooth component
//  rides uPaperEmboss — bit-identical to the pre-change inner product at
//  solidAmp 1 / uPaperEmboss 1, and equal to uPaperEmboss * t at solidAmp 0.
//
//  Pinned here:
//   1. the two rewritten shader literals (and the negative pins on the old
//      amp-scaled forms);
//   2. uPaperEmboss declared exactly once per surface variant, AFTER
//      uPaperFond, never in the neutral display programs; the 8 solidSurfC
//      taps and the 2 solidPaint call sites unchanged;
//   3. Engine: `private paperEmboss = 0.3`, setPaperEmboss (finite clamp 0..2,
//      non-finite -> 0.3, idempotent early return, redraw on change),
//      getPaperEmboss, and the uPaperEmboss bind after the uPaperFond bind;
//   4. a float32 twin (Math.fround) proving the identities and the split.
// ============================================================

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SOLID_TUNING } from './bristles'
import * as shadersModule from './shaders'

const HERE = dirname(fileURLToPath(import.meta.url))
const RAW_ENGINE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const RAW_SHADERS = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')

const SHADERS_NS = shadersModule as unknown as {
  displayFS?: string
  displayLayerFS?: string
  displaySurfaceFS?: string
  displaySurfaceLayerFS?: string
}

const displayFS = SHADERS_NS.displayFS ?? ''
const displayLayerFS = SHADERS_NS.displayLayerFS ?? ''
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

const NEW_SURFC_RETURN =
  'return amp * (T * uSolidFilmScale * uSolidReliefUnits) + uPaperEmboss * tooth * uSolidPaperDepth * 6.0 * visC;'
const OLD_SURFC_RETURN =
  'return amp * (T * uSolidFilmScale * uSolidReliefUnits + tooth * uSolidPaperDepth * 6.0 * visC);'
const NEW_PAPERCOL =
  'paperCol *= 1.0 + (1.0 - uFlat) * solidW * (solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0) + (uPaperEmboss - solidAmp) * 0.035 * mix(0.5, solidTooth(uv), gPaper));'
const OLD_PAPERCOL_PREFIX = 'solidW * solidAmp * ((0.976 + 0.035'

describe('the paper-level emboss law (quick 261222-tgt)', () => {
  it('splits the paper-tooth term out of the brush Emboss gain in shaders.ts', () => {
    expect(RAW_SHADERS.includes(NEW_SURFC_RETURN), 'solidSurfC splits amp / uPaperEmboss').toBe(true)
    expect(RAW_SHADERS.includes(OLD_SURFC_RETURN), 'the old amp-scaled tooth return is gone').toBe(false)
    expect(RAW_SHADERS.includes(NEW_PAPERCOL), 'paperCol carries the correction form').toBe(true)
    expect(RAW_SHADERS.includes(OLD_PAPERCOL_PREFIX), 'the old amp-scaled paperCol is gone').toBe(false)
    expect(
      (RAW_SHADERS.match(/return amp \* \(T \* uSolidFilmScale \* uSolidReliefUnits\) \+ uPaperEmboss \* tooth \* uSolidPaperDepth \* 6\.0 \* visC;/g) ?? []).length,
      'the new solidSurfC return appears once in the ONE source',
    ).toBe(1)
    expect(
      (RAW_SHADERS.match(/uPaperEmboss - solidAmp\) \* 0\.035 \* mix\(0\.5, solidTooth\(uv\), gPaper\)/g) ?? []).length,
      'the correction term appears once in the ONE source',
    ).toBe(1)
  })

  it('declares uPaperEmboss once per surface variant, after uPaperFond, never in the neutral programs', () => {
    for (const variant of [surfaceFS(), surfaceLayerFS()]) {
      const declarations = (variant.match(/uniform float uPaperEmboss;/g) ?? []).length
      expect(declarations, 'uPaperEmboss is declared exactly once').toBe(1)
      const embossAt = variant.indexOf('uniform float uPaperEmboss;')
      const fondAt = variant.indexOf('uniform float uPaperFond;')
      expect(fondAt, 'uPaperFond is declared').toBeGreaterThanOrEqual(0)
      expect(embossAt, 'uPaperEmboss is declared after uPaperFond').toBeGreaterThan(fondAt)
      // The paper-tooth split changed no call site: the 8 solidSurfC taps
      // and the 2 solidPaint sites still pass solidAmp.
      expect((variant.match(/, solidAmp, visC\)/g) ?? []).length, 'eight solidSurfC taps share visC').toBe(8)
      expect((variant.match(/, solidAmp\)/g) ?? []).length, 'two solidPaint call sites').toBe(2)
    }
    for (const source of [displayFS, displayLayerFS]) {
      expect(source.length, 'the neutral display export is present').toBeGreaterThan(0)
      expect(source.includes('uPaperEmboss'), 'neutral programs never declare uPaperEmboss').toBe(false)
    }
  })

  it('Engine exposes paperEmboss = 0.3, setPaperEmboss (clamp 0..2, non-finite 0.3, idempotent) and the bind after uPaperFond', () => {
    for (const literal of [
      'private paperEmboss = 0.3;',
      'setPaperEmboss(value: number): void {',
      'const next = Number.isFinite(value) ? Math.min(2, Math.max(0, value)) : 0.3;',
      'if (this.paperEmboss === next) return;',
      'this.paperEmboss = next;',
      'getPaperEmboss(): number { return this.paperEmboss; }',
      'gl.uniform1f(p.u.uPaperEmboss!, this.paperEmboss);',
    ]) {
      expect(RAW_ENGINE.includes(literal), `Engine carries: ${literal}`).toBe(true)
    }
    const bindAt = RAW_ENGINE.indexOf('gl.uniform1f(p.u.uPaperEmboss!, this.paperEmboss);')
    const fondAt = RAW_ENGINE.indexOf('gl.uniform1f(p.u.uPaperFond!')
    expect(fondAt, 'the uPaperFond bind exists').toBeGreaterThanOrEqual(0)
    expect(bindAt, 'the uPaperEmboss bind sits after the uPaperFond bind').toBeGreaterThan(fondAt)
  })

  it('float32 twin: bit-identical at solidAmp 1 / uPaperEmboss 1, paper-level at solidAmp 0', () => {
    const f = Math.fround
    const fs = f(DEFAULT_SOLID_TUNING.filmScale)
    const ru = f(DEFAULT_SOLID_TUNING.reliefUnits)
    const pd = f(DEFAULT_SOLID_TUNING.paperDepth)

    // Deterministic LCG — 200000 samples.
    let state = 0x9e3779b9
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 4294967296
    }

    // solidSurfC, old law: amp * (T * fs * ru + tooth * pd * 6.0 * visC)
    const oldSurfC = (T: number, tooth: number, amp: number, visC: number): number =>
      f(amp * f(f(f(T * fs) * ru) + f(f(f(f(tooth * pd) * 6) * visC))))
    // solidSurfC, new law: amp * (T * fs * ru) + P * tooth * pd * 6.0 * visC
    const newSurfC = (T: number, tooth: number, amp: number, P: number, visC: number): number =>
      f(f(amp * f(f(T * fs) * ru)) + f(f(f(f(f(P * tooth) * pd) * 6) * visC)))

    // paperCol inner, old law: A * ((0.976 + t) * S - 1.0)
    const oldInner = (t: number, S: number, A: number): number =>
      f(A * f(f(f(0.976 + t) * S) - 1))
    // paperCol inner, new correction form:
    //   A * ((0.976 + t) * S - 1.0) + (P - A) * t
    const newInner = (t: number, S: number, A: number, P: number): number =>
      f(f(A * f(f(f(0.976 + t) * S) - 1)) + f(f(P - A) * t))

    let surfcMismatch = 0
    let innerMismatchAP1 = 0
    let ampZeroMismatch = 0
    let toothInvariant = 0
    let oldScaleMismatch = 0
    let oldZeroToothNonzero = 0
    let independentDiff = 0

    for (let i = 0; i < 200000; i++) {
      const T = f(rand() * 0.2)
      const tooth = f(rand())
      const gPaper = f(rand())
      const visC = f(rand())
      const S = f(0.5 + rand())
      // t = 0.035 * mix(0.5, tooth, gPaper) = 0.035 * (0.5 + (tooth - 0.5) * gPaper)
      const t = f(0.035 * f(0.5 + f(f(tooth - 0.5) * gPaper)))

      // (1) solidSurfC bit-identical at amp 1 / P 1.
      if (newSurfC(T, tooth, 1, 1, visC) !== oldSurfC(T, tooth, 1, visC)) surfcMismatch++

      // (2) paperCol inner bit-identical at A = P = 1.
      if (newInner(t, S, 1, 1) !== oldInner(t, S, 1)) innerMismatchAP1++

      // (3) at A = 0 the new inner === P * t exactly (P = 1).
      if (newInner(t, S, 0, 1) !== f(1 * t)) ampZeroMismatch++

      // (4a) the new tooth term (T = 0 isolates it) is identical across
      // A in {0, 0.5, 1}: the paper tooth no longer rides the brush gain.
      const newToothTerm = (amp: number): number => newSurfC(0, tooth, amp, 1, visC)
      if (!(newToothTerm(0) === newToothTerm(0.5) && newToothTerm(0.5) === newToothTerm(1))) toothInvariant++

      // (4b) the old tooth term scales 0 / 0.5 / 1 (the discriminator).
      const oldTooth = (amp: number): number => oldSurfC(0, tooth, amp, visC)
      const o0 = oldTooth(0)
      const oHalf = oldTooth(0.5)
      const o1 = oldTooth(1)
      if (o0 !== 0) oldZeroToothNonzero++
      if (Math.abs(oHalf - 0.5 * o1) > 1e-6 * Math.max(1, Math.abs(o1))) oldScaleMismatch++

      // (5) at A = 1, P = 0.5 the new inner differs from the old.
      if (newInner(t, S, 1, 0.5) !== oldInner(t, S, 1)) independentDiff++
    }
    expect(surfcMismatch, 'solidSurfC new-vs-old at amp 1 / uPaperEmboss 1: 0 mismatches').toBe(0)
    expect(innerMismatchAP1, 'paperCol inner at A = P = 1: 0 mismatches').toBe(0)
    expect(ampZeroMismatch, 'paperCol inner at A = 0 === P * t: 0 mismatches').toBe(0)
    expect(toothInvariant, 'new tooth term invariant across A: 0 mismatches').toBe(0)
    expect(oldZeroToothNonzero, 'old tooth term is 0 at A = 0').toBe(0)
    expect(oldScaleMismatch, 'old tooth term scales with A: 0 mismatches').toBe(0)
    expect(independentDiff, 'at A = 1, P = 0.5 the new inner differs from the old').toBeGreaterThan(0)
  })
})
