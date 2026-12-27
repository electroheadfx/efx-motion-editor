import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS } from './Engine';
import { DEFAULT_CANONICAL_PARAMS, engineScaleToSize, sizeToEngineScale, toEngineParams } from './params';

describe('toEngineParams', () => {
  // quick 261116-inu / Task 7: every step of this table is the HEAD OUTPUT
  // written as a literal, never recomputed from the constants — it is the
  // proof that every recorded non-negative canonical replays byte-identically.
  it('keeps every non-negative legacy canonical byte-identical at HEAD', () => {
    expect(toEngineParams({ size: 1 }).size).toBe(1 / 32);
    expect(toEngineParams({ size: 12 }).size).toBe(3 / 8);
    expect(toEngineParams({ size: 32 }).size).toBe(1);
    expect(toEngineParams({ size: 33 }).size).toBe(1);
    expect(toEngineParams({ size: 80 }).size).toBe(1);
    // 1 + (1/720) * 1.04795 — the HEAD literal for 81.
    expect(toEngineParams({ size: 81 }).size).toBeCloseTo(1.00145549, 8);
    expect(toEngineParams({ size: 800 }).size).toBeCloseTo(2.04795, 12);
  });

  // quick 261116-inu / Task 7: the retired `Math.max(0, ...)` floor. Below
  // zero the branch is the plain linear map — no saturation, no clamp.
  it('maps the negative canonical region linearly (the old 0 floor is retired)', () => {
    expect(toEngineParams({ size: -1 }).size).toBe(-1 / 32);
    expect(toEngineParams({ size: -5 }).size).toBe(-5 / 32);
    expect(toEngineParams({ size: -32 }).size).toBe(-1);
    expect(toEngineParams({ size: -0.5 }).size).toBe(-0.5 / 32);
  });

  it('extends the footprint scale monotonically through the 80..800 track band', () => {
    expect(toEngineParams({ size: 400 }).size).toBeCloseTo(1 + (320 / 720) * 1.04795, 12);
    expect(toEngineParams({ size: 800 }).size).toBeCloseTo(2.04795, 12);
  });

  // Size-gated engine laws (the brush supersampling) read the canonical px
  // back from the engine scale, so the inverse must round-trip the slider.
  it('inverts the 80..800 band exactly (engineScaleToSize)', () => {
    for (const px of [80, 117, 200, 300, 327, 800]) {
      expect(engineScaleToSize(sizeToEngineScale(px))).toBeCloseTo(px, 9);
    }
    // The 32..80 flat band is many-to-one and reads back as its top.
    expect(engineScaleToSize(sizeToEngineScale(32))).toBe(80);
    expect(engineScaleToSize(sizeToEngineScale(48))).toBe(80);
    // Below the band the map is linear.
    expect(engineScaleToSize(toEngineParams({ size: 12 }).size!)).toBeCloseTo(12, 12);
  });

  it('keeps growing for typed values above the 800 track, up to the safety ceiling', () => {
    expect(toEngineParams({ size: 1000 }).size).toBeCloseTo(1 + (920 / 720) * 1.04795, 12);
    expect(toEngineParams({ size: 100_000 }).size).toBe(4);
  });

  it('never lets a non-finite size fall out of the mapping', () => {
    expect(toEngineParams({ size: Number.NaN }).size).toBeCloseTo(
      DEFAULT_CANONICAL_PARAMS.size / 32,
      12,
    );
    expect(toEngineParams({ size: Number.POSITIVE_INFINITY }).size).toBeCloseTo(
      DEFAULT_CANONICAL_PARAMS.size / 32,
      12,
    );
    // A NEGATIVE finite value is not a guard case: it maps linearly (Task 7).
    expect(toEngineParams({ size: -5 }).size).toBe(-5 / 32);
  });

  it('maps the seven canonical globals onto 0..1', () => {
    expect(toEngineParams({ water: 50, load: 25, flow: 100, bleed: 0, dry: 75, edge: 60, granulation: 40 }))
      // 2026-11-28 (Fibers): fiberWarp 100 gives the shipped displacement
      // (1.0); the three fiber arms default 0.
      .toEqual({ size: 12 / 32, water: 0.5, load: 0.25, flow: 1, bleed: 0, dry: 0.75, edge: 0.6, granulation: 0.4, lift: 0.22, viscosity: 0, body: 0, emboss: 0, reliefReplace: 0, reliefEdge: 0, reliefPressure: 0.5, blendStrength: 0.5, dilution: 0.5, blendIgnoreMask: 1, feather: 0, pickup: 1, refill: 0.6, edgeFade: 0, edgeFalloff: 0.5, edgeBlur: 0, edgeBlurFalloff: 0.5, featherNoise: 0.2, featherFalloff: 0.5, fiberWarp: 1, fiberLine: 0, fiberCell: 0, fiberValue: 0, wetSeconds: 7 });
  });

  // Phase 64 (v2.2.0): Body and Emboss join the medium bag. 0 is neutral —
  // a pre-milestone stroke must replay byte-identically. Quick 261123-hr5:
  // Emboss is SIGNED — canonical -100..100 onto engine -1..1 — because the
  // negative half subtracts thickness; Body keeps its 0..100 band.
  it('maps the Body global 0..100 and the signed Emboss global -100..100 onto the medium bag', () => {
    expect(toEngineParams({ body: 0 }).body).toBe(0);
    expect(toEngineParams({ body: 50 }).body).toBe(0.5);
    expect(toEngineParams({ body: 100 }).body).toBe(1);
    // T-64-01: out-of-track values are clamped in the ONE mapping.
    expect(toEngineParams({ body: 250 }).body).toBe(1);
    expect(toEngineParams({ body: -40 }).body).toBe(0);
    // The Emboss sign IS the law (deposit above 0, erode below), so the
    // clamp must keep it: -100..100 canonical onto -1..1 engine.
    expect(toEngineParams({ emboss: 0 }).emboss).toBe(0);
    expect(toEngineParams({ emboss: 50 }).emboss).toBe(0.5);
    expect(toEngineParams({ emboss: 100 }).emboss).toBe(1);
    expect(toEngineParams({ emboss: 15 }).emboss).toBe(0.15);
    expect(toEngineParams({ emboss: -15 }).emboss).toBe(-0.15);
    expect(toEngineParams({ emboss: -40 }).emboss).toBe(-0.4);
    expect(toEngineParams({ emboss: -100 }).emboss).toBe(-1);
    expect(toEngineParams({ emboss: 250 }).emboss).toBe(1);
    expect(toEngineParams({ emboss: -250 }).emboss).toBe(-1);
    // Quick 261220-owk: the progressive Replace amount rides the same 0..100
    // → 0..1 clamp01 table (0 additive, 1 full coverage replace).
    expect(toEngineParams({ reliefReplace: 0 }).reliefReplace).toBe(0);
    expect(toEngineParams({ reliefReplace: 50 }).reliefReplace).toBe(0.5);
    expect(toEngineParams({ reliefReplace: 100 }).reliefReplace).toBe(1);
    expect(toEngineParams({ reliefReplace: 250 }).reliefReplace).toBe(1);
    expect(toEngineParams({ reliefReplace: -40 }).reliefReplace).toBe(0);
    expect(toEngineParams({}).reliefReplace).toBe(0);
    expect(toEngineParams({ reliefReplace: Number.NaN }).reliefReplace).toBe(0);
    expect(toEngineParams({ reliefReplace: Number.NEGATIVE_INFINITY }).reliefReplace).toBe(0);
    // Quick 261222-vo7: the Medium edge-thickness ridge rides the same 0..100
    // → 0..1 clamp01 table (0 no rim, 0.5 the preset default, 1 the full lip).
    expect(toEngineParams({ reliefEdge: 0 }).reliefEdge).toBe(0);
    expect(toEngineParams({ reliefEdge: 50 }).reliefEdge).toBe(0.5);
    expect(toEngineParams({ reliefEdge: 100 }).reliefEdge).toBe(1);
    expect(toEngineParams({ reliefEdge: 250 }).reliefEdge).toBe(1);
    expect(toEngineParams({ reliefEdge: -40 }).reliefEdge).toBe(0);
    expect(toEngineParams({}).reliefEdge).toBe(0);
    expect(toEngineParams({ reliefEdge: Number.NaN }).reliefEdge).toBe(0);
    expect(toEngineParams({ reliefEdge: Number.NEGATIVE_INFINITY }).reliefEdge).toBe(0);
    // Quick 261225-gdd: the pressure→thickness gain rides the same 0..100 →
    // 0..1 clamp01 table (0 no thickness, 0.5 the neutral ramp, 1 max), and
    // the absent/non-finite fallback is the neutral 0.5, never 0.
    expect(toEngineParams({ reliefPressure: 0 }).reliefPressure).toBe(0);
    expect(toEngineParams({ reliefPressure: 50 }).reliefPressure).toBe(0.5);
    expect(toEngineParams({ reliefPressure: 100 }).reliefPressure).toBe(1);
    expect(toEngineParams({ reliefPressure: 250 }).reliefPressure).toBe(1);
    expect(toEngineParams({ reliefPressure: -40 }).reliefPressure).toBe(0);
    expect(toEngineParams({}).reliefPressure).toBe(0.5);
    expect(toEngineParams({ reliefPressure: Number.NaN }).reliefPressure).toBe(0.5);
    expect(toEngineParams({ reliefPressure: Number.NEGATIVE_INFINITY }).reliefPressure).toBe(0.5);
    // Quick 261225-hvk (Quick Prompt 03): the Blender's Blend strength and
    // Dilution rows ride the same 0..100 → 0..1 clamp01 table (0 = no smear /
    // no thinning, 0.5 the default, 1 = full), neutral fallback 0.5.
    for (const key of ['blendStrength', 'dilution'] as const) {
      expect(toEngineParams({ [key]: 0 })[key]).toBe(0);
      expect(toEngineParams({ [key]: 50 })[key]).toBe(0.5);
      expect(toEngineParams({ [key]: 100 })[key]).toBe(1);
      expect(toEngineParams({ [key]: 250 })[key]).toBe(1);
      expect(toEngineParams({ [key]: -40 })[key]).toBe(0);
      expect(toEngineParams({})[key]).toBe(0.5);
      expect(toEngineParams({ [key]: Number.NaN })[key]).toBe(0.5);
      expect(toEngineParams({ [key]: Number.NEGATIVE_INFINITY })[key]).toBe(0.5);
    }
    // Quick 261227-ctf: the Blend paint-mask option rides the same 0..100 →
    // 0..1 clamp01 table; absent/non-finite falls back to the ON default 1.
    expect(toEngineParams({ blendIgnoreMask: 0 }).blendIgnoreMask).toBe(0);
    expect(toEngineParams({ blendIgnoreMask: 50 }).blendIgnoreMask).toBe(0.5);
    expect(toEngineParams({ blendIgnoreMask: 100 }).blendIgnoreMask).toBe(1);
    expect(toEngineParams({ blendIgnoreMask: 250 }).blendIgnoreMask).toBe(1);
    expect(toEngineParams({ blendIgnoreMask: -40 }).blendIgnoreMask).toBe(0);
  });

  it('replays a stroke without the Body, Emboss or Replace key at the neutral default', () => {
    expect(toEngineParams({ water: 50 }).body).toBe(0);
    expect(toEngineParams(undefined).body).toBe(0);
    expect(toEngineParams({ body: Number.NaN }).body).toBe(0);
    expect(toEngineParams({ body: Number.POSITIVE_INFINITY }).body).toBe(0);
    expect(toEngineParams({}).emboss).toBe(0);
    expect(toEngineParams({ emboss: Number.NaN }).emboss).toBe(0);
    expect(toEngineParams({ emboss: Number.NEGATIVE_INFINITY }).emboss).toBe(0);
    expect(toEngineParams({}).reliefReplace).toBe(0);
    expect(toEngineParams({ reliefReplace: Number.NaN }).reliefReplace).toBe(0);
    expect(toEngineParams({ reliefReplace: Number.NEGATIVE_INFINITY }).reliefReplace).toBe(0);
    expect(toEngineParams({}).reliefEdge).toBe(0);
    expect(toEngineParams({ reliefEdge: Number.NaN }).reliefEdge).toBe(0);
    expect(toEngineParams({ reliefEdge: Number.NEGATIVE_INFINITY }).reliefEdge).toBe(0);
    expect(toEngineParams({}).reliefPressure).toBe(0.5);
    expect(toEngineParams({ reliefPressure: Number.NaN }).reliefPressure).toBe(0.5);
    expect(toEngineParams({ reliefPressure: Number.NEGATIVE_INFINITY }).reliefPressure).toBe(0.5);
    expect(toEngineParams({}).blendStrength).toBe(0.5);
    expect(toEngineParams({ blendStrength: Number.NaN }).blendStrength).toBe(0.5);
    expect(toEngineParams({ blendStrength: Number.NEGATIVE_INFINITY }).blendStrength).toBe(0.5);
    expect(toEngineParams({}).dilution).toBe(0.5);
    expect(toEngineParams({ dilution: Number.NaN }).dilution).toBe(0.5);
    expect(toEngineParams({ dilution: Number.NEGATIVE_INFINITY }).dilution).toBe(0.5);
    // Quick 261227-ctf: an absent or non-finite ignore-mask key means ON (1).
    expect(toEngineParams({}).blendIgnoreMask).toBe(1);
    expect(toEngineParams({ blendIgnoreMask: Number.NaN }).blendIgnoreMask).toBe(1);
    expect(toEngineParams({ blendIgnoreMask: Number.NEGATIVE_INFINITY }).blendIgnoreMask).toBe(1);
  });

  it('declares Body, Emboss and Replace at 0 in the canonical and engine bags', () => {
    expect(DEFAULT_CANONICAL_PARAMS.body).toBe(0);
    expect(DEFAULT_CANONICAL_PARAMS.emboss).toBe(0);
    expect(DEFAULT_CANONICAL_PARAMS.reliefReplace).toBe(0);
    expect(DEFAULT_CANONICAL_PARAMS.reliefEdge).toBe(0);
    // Quick 261225-gdd: canonical 50 (the neutral ramp) onto engine 0.5.
    expect(DEFAULT_CANONICAL_PARAMS.reliefPressure).toBe(50);
    expect(DEFAULT_PARAMS.body).toBe(0);
    expect(DEFAULT_PARAMS.emboss).toBe(0);
    expect(DEFAULT_PARAMS.reliefReplace).toBe(0);
    expect(DEFAULT_PARAMS.reliefEdge).toBe(0);
    expect(DEFAULT_PARAMS.reliefPressure).toBe(0.5);
    // Quick 261225-hvk: the Blender pair defaults to canonical 50 / engine 0.5.
    expect(DEFAULT_CANONICAL_PARAMS.blendStrength).toBe(50);
    expect(DEFAULT_CANONICAL_PARAMS.dilution).toBe(50);
    expect(DEFAULT_PARAMS.blendStrength).toBe(0.5);
    expect(DEFAULT_PARAMS.dilution).toBe(0.5);
    // Quick 261227-ctf: the Blend paint-mask option defaults to canonical 100
    // (ON) onto engine 1.
    expect(DEFAULT_CANONICAL_PARAMS.blendIgnoreMask).toBe(100);
    expect(DEFAULT_PARAMS.blendIgnoreMask).toBe(1);
  });

  // Phase 64 / 64-22 (D-22, §3.1, §6): Feather, Pickup and Refill are the
  // reference's user-facing controls, carried as canonical 0..100 globals.
  it('maps the Feather, Pickup and Refill globals 0..100 onto the 0..1 medium bag', () => {
    // The same clamp01 table every Phase 64 medium key obeys (T-64-01).
    for (const key of ['feather', 'pickup', 'refill'] as const) {
      expect(toEngineParams({ [key]: 0 })[key]).toBe(0);
      expect(toEngineParams({ [key]: 60 })[key]).toBe(0.6);
      expect(toEngineParams({ [key]: 100 })[key]).toBe(1);
      // T-64-01: out-of-track values are clamped in the ONE mapping.
      expect(toEngineParams({ [key]: 250 })[key]).toBe(1);
      expect(toEngineParams({ [key]: -40 })[key]).toBe(0);
    }
  });

  // Phase 64 / 64-22 (§3.4, §6): wetSeconds is SECONDS — the one canonical
  // member that is not divided by 100. It is forwarded with a 1-second floor
  // and a 7-second fallback so a recorded bag without it replays the §6 value.
  it('forwards wetSeconds in seconds with a one-second floor and the 7-second fallback', () => {
    expect(toEngineParams({ wetSeconds: 12 }).wetSeconds).toBe(12);
    expect(toEngineParams({ wetSeconds: 7 }).wetSeconds).toBe(7);
    expect(toEngineParams({ wetSeconds: 0.4 }).wetSeconds).toBe(1);
    expect(toEngineParams({ wetSeconds: -3 }).wetSeconds).toBe(1);
    expect(toEngineParams({}).wetSeconds).toBe(7);
    expect(toEngineParams(undefined).wetSeconds).toBe(7);
    expect(toEngineParams({ wetSeconds: Number.NaN }).wetSeconds).toBe(7);
    expect(toEngineParams({ wetSeconds: Number.POSITIVE_INFINITY }).wetSeconds).toBe(7);
    expect(toEngineParams({ wetSeconds: 30 }).wetSeconds).toBe(30);
  });

  it('replays a stroke without the Feather, Pickup, Refill or wetSeconds key at the recorded default', () => {
    expect(toEngineParams({ water: 50 }).feather).toBe(0);
    expect(toEngineParams(undefined).feather).toBe(0);
    expect(toEngineParams({ feather: Number.NaN }).feather).toBe(0);
    // 261119-pod (D-A): Pickup opens at 100 canonical / 1 engine — the
    // reference's §6 default; Refill keeps its recorded 60 / 0.6.
    expect(toEngineParams({ water: 50 }).pickup).toBe(1);
    expect(toEngineParams(undefined).pickup).toBe(1);
    expect(toEngineParams({ pickup: Number.POSITIVE_INFINITY }).pickup).toBe(1);
    expect(toEngineParams({ water: 50 }).refill).toBe(0.6);
    expect(toEngineParams(undefined).refill).toBe(0.6);
    expect(toEngineParams({ refill: Number.NaN }).refill).toBe(0.6);
  });

  it('declares Feather, Pickup and Refill in the canonical and engine bags', () => {
    expect(DEFAULT_CANONICAL_PARAMS.feather).toBe(0);
    // 261119-pod (D-A): Pickup opens at 100 canonical / 1 engine.
    expect(DEFAULT_CANONICAL_PARAMS.pickup).toBe(100);
    expect(DEFAULT_CANONICAL_PARAMS.refill).toBe(60);
    expect(DEFAULT_PARAMS.feather).toBe(0);
    expect(DEFAULT_PARAMS.pickup).toBe(1);
    expect(DEFAULT_PARAMS.refill).toBeCloseTo(0.6, 12);
  });

  // 261119-pod (D-A): Pickup opens at 100 — the reference's §6 `mixing.pickup`
  // default, mapped 1:1 onto the engine's 1.0. ONE knob feeds both the §3.1
  // carrier pickup (clamped 0.75) and the §3.3 deposit smear (capped 0.8).
  it('opens Pickup at 100 (D-A) in the canonical and engine bags', () => {
    expect(DEFAULT_CANONICAL_PARAMS.pickup).toBe(100);
    expect(DEFAULT_PARAMS.pickup).toBe(1);
    expect(toEngineParams({}).pickup).toBe(1);
    expect(toEngineParams(undefined).pickup).toBe(1);
    expect(toEngineParams({ water: 50 }).pickup).toBe(1);
  });

  // Spec 10 (edge transparency and edge falloff): two canonical 0..100
  // globals through the same clamp01 table every Phase 64 medium key obeys.
  // Amount 0 is neutral; falloff 50 is the linear default.
  it('maps the Edge transparency and Edge falloff globals 0..100 onto the 0..1 medium bag', () => {
    expect(toEngineParams({ edgeFade: 0 }).edgeFade).toBe(0);
    expect(toEngineParams({ edgeFade: 50 }).edgeFade).toBe(0.5);
    expect(toEngineParams({ edgeFade: 100 }).edgeFade).toBe(1);
    // T-64-01: out-of-track values are clamped in the ONE mapping.
    expect(toEngineParams({ edgeFade: 250 }).edgeFade).toBe(1);
    expect(toEngineParams({ edgeFade: -40 }).edgeFade).toBe(0);
    expect(toEngineParams({ edgeFalloff: 0 }).edgeFalloff).toBe(0);
    expect(toEngineParams({ edgeFalloff: 50 }).edgeFalloff).toBe(0.5);
    expect(toEngineParams({ edgeFalloff: 100 }).edgeFalloff).toBe(1);
    expect(toEngineParams({ edgeFalloff: 250 }).edgeFalloff).toBe(1);
    expect(toEngineParams({ edgeFalloff: -40 }).edgeFalloff).toBe(0);
  });

  it('replays a stroke without the edge keys at the neutral defaults (amount 0, falloff 50)', () => {
    expect(toEngineParams({ water: 50 }).edgeFade).toBe(0);
    expect(toEngineParams(undefined).edgeFade).toBe(0);
    expect(toEngineParams({ edgeFade: Number.NaN }).edgeFade).toBe(0);
    expect(toEngineParams({ edgeFade: Number.POSITIVE_INFINITY }).edgeFade).toBe(0);
    expect(toEngineParams({ water: 50 }).edgeFalloff).toBe(0.5);
    expect(toEngineParams(undefined).edgeFalloff).toBe(0.5);
    expect(toEngineParams({ edgeFalloff: Number.NaN }).edgeFalloff).toBe(0.5);
    expect(toEngineParams({ edgeFalloff: Number.NEGATIVE_INFINITY }).edgeFalloff).toBe(0.5);
  });

  it('declares Edge transparency 0 and Edge falloff 50 in the canonical and engine bags', () => {
    expect(DEFAULT_CANONICAL_PARAMS.edgeFade).toBe(0);
    expect(DEFAULT_CANONICAL_PARAMS.edgeFalloff).toBe(50);
    expect(DEFAULT_PARAMS.edgeFade).toBe(0);
    expect(DEFAULT_PARAMS.edgeFalloff).toBe(0.5);
  });

  // quick 261128-r9p (Edge blur / Edge blur falloff): two more canonical
  // 0..100 globals through the same clamp01 table. Blur 0 is the neutral
  // default (the layer gate stays closed); falloff 50 is the neutral band.
  it('maps the Edge blur and Edge blur falloff globals 0..100 onto the 0..1 medium bag', () => {
    expect(toEngineParams({ edgeBlur: 0 }).edgeBlur).toBe(0);
    expect(toEngineParams({ edgeBlur: 40 }).edgeBlur).toBe(0.4);
    expect(toEngineParams({ edgeBlur: 100 }).edgeBlur).toBe(1);
    // T-64-01: out-of-track values are clamped in the ONE mapping.
    expect(toEngineParams({ edgeBlur: 250 }).edgeBlur).toBe(1);
    expect(toEngineParams({ edgeBlur: -40 }).edgeBlur).toBe(0);
    expect(toEngineParams({ edgeBlurFalloff: 0 }).edgeBlurFalloff).toBe(0);
    expect(toEngineParams({ edgeBlurFalloff: 50 }).edgeBlurFalloff).toBe(0.5);
    expect(toEngineParams({ edgeBlurFalloff: 100 }).edgeBlurFalloff).toBe(1);
    expect(toEngineParams({ edgeBlurFalloff: 250 }).edgeBlurFalloff).toBe(1);
    expect(toEngineParams({ edgeBlurFalloff: -40 }).edgeBlurFalloff).toBe(0);
  });

  it('replays a stroke without the edge-blur keys at the neutral defaults (blur 0, falloff 50)', () => {
    expect(toEngineParams({ water: 50 }).edgeBlur).toBe(0);
    expect(toEngineParams(undefined).edgeBlur).toBe(0);
    expect(toEngineParams({ edgeBlur: Number.NaN }).edgeBlur).toBe(0);
    expect(toEngineParams({ edgeBlur: Number.POSITIVE_INFINITY }).edgeBlur).toBe(0);
    expect(toEngineParams({ water: 50 }).edgeBlurFalloff).toBe(0.5);
    expect(toEngineParams(undefined).edgeBlurFalloff).toBe(0.5);
    expect(toEngineParams({ edgeBlurFalloff: Number.NaN }).edgeBlurFalloff).toBe(0.5);
    expect(toEngineParams({ edgeBlurFalloff: Number.NEGATIVE_INFINITY }).edgeBlurFalloff).toBe(0.5);
  });

  it('declares Edge blur 0 and Edge blur falloff 50 in the canonical and engine bags', () => {
    expect(DEFAULT_CANONICAL_PARAMS.edgeBlur).toBe(0);
    expect(DEFAULT_CANONICAL_PARAMS.edgeBlurFalloff).toBe(50);
    expect(DEFAULT_PARAMS.edgeBlur).toBe(0);
    expect(DEFAULT_PARAMS.edgeBlurFalloff).toBe(0.5);
  });

  // Spec 11 (feather noise and feather falloff): two canonical 0..100 globals
  // through the same clamp01 table every Phase 64 medium key obeys. The
  // re-index (2026-11-27k) makes 0 the clean edge and 20 the neutral base
  // look; falloff 50 is the shipped opening (pow is skipped).
  it('maps the Feather noise and Feather falloff globals 0..100 onto the 0..1 medium bag', () => {
    expect(toEngineParams({ featherNoise: 0 }).featherNoise).toBe(0);
    expect(toEngineParams({ featherNoise: 50 }).featherNoise).toBe(0.5);
    expect(toEngineParams({ featherNoise: 100 }).featherNoise).toBe(1);
    // T-64-01: out-of-track values are clamped in the ONE mapping.
    expect(toEngineParams({ featherNoise: 250 }).featherNoise).toBe(1);
    expect(toEngineParams({ featherNoise: -40 }).featherNoise).toBe(0);
    expect(toEngineParams({ featherFalloff: 0 }).featherFalloff).toBe(0);
    expect(toEngineParams({ featherFalloff: 50 }).featherFalloff).toBe(0.5);
    expect(toEngineParams({ featherFalloff: 100 }).featherFalloff).toBe(1);
    expect(toEngineParams({ featherFalloff: 250 }).featherFalloff).toBe(1);
    expect(toEngineParams({ featherFalloff: -40 }).featherFalloff).toBe(0);
  });

  it('replays a stroke without the feather-noise keys at the neutral defaults (noise 20, falloff 50)', () => {
    expect(toEngineParams({ water: 50 }).featherNoise).toBe(0.2);
    expect(toEngineParams(undefined).featherNoise).toBe(0.2);
    expect(toEngineParams({ featherNoise: Number.NaN }).featherNoise).toBe(0.2);
    expect(toEngineParams({ featherNoise: Number.POSITIVE_INFINITY }).featherNoise).toBe(0.2);
    expect(toEngineParams({ water: 50 }).featherFalloff).toBe(0.5);
    expect(toEngineParams(undefined).featherFalloff).toBe(0.5);
    expect(toEngineParams({ featherFalloff: Number.NaN }).featherFalloff).toBe(0.5);
    expect(toEngineParams({ featherFalloff: Number.NEGATIVE_INFINITY }).featherFalloff).toBe(0.5);
  });

  it('declares Feather noise 20 and Feather falloff 50 in the canonical and engine bags', () => {
    expect(DEFAULT_CANONICAL_PARAMS.featherNoise).toBe(20);
    expect(DEFAULT_CANONICAL_PARAMS.featherFalloff).toBe(50);
    expect(DEFAULT_PARAMS.featherNoise).toBe(0.2);
    expect(DEFAULT_PARAMS.featherFalloff).toBe(0.5);
  });

  // Phase 64 (v2.2.0): the medium bag's first key. 0 is neutral — an absent
  // key must replay a pre-milestone stroke byte-identically.
  it('maps the Viscosity global 0..100 onto the 0..1 medium bag', () => {
    expect(toEngineParams({ viscosity: 0 }).viscosity).toBe(0);
    expect(toEngineParams({ viscosity: 100 }).viscosity).toBe(1);
    expect(toEngineParams({ viscosity: 37 }).viscosity).toBe(0.37);
    // T-64-01: an out-of-track value is clamped in the ONE mapping.
    expect(toEngineParams({ viscosity: 250 }).viscosity).toBe(1);
    expect(toEngineParams({ viscosity: -40 }).viscosity).toBe(0);
  });

  // Phase 64 / MED-04: a recorded stroke that predates the key carries no
  // `viscosity`; it must replay at the neutral default, and a non-finite value
  // must normalize to 0 at the engine boundary instead of reaching a uniform
  // as NaN.
  it('replays a stroke without the viscosity key at the neutral default', () => {
    expect(toEngineParams({ water: 50 }).viscosity).toBe(0);
    expect(toEngineParams(undefined).viscosity).toBe(0);
    expect(toEngineParams({ viscosity: Number.NaN }).viscosity).toBe(0);
    expect(toEngineParams({ viscosity: Number.POSITIVE_INFINITY }).viscosity).toBe(0);
    expect(toEngineParams({ viscosity: Number.NEGATIVE_INFINITY }).viscosity).toBe(0);
  });

  it('maps Lift strength 0..100 onto the 0..0.9 erase amount', () => {
    // 22 is the pre-strength hardcoded amount: old recorded strokes (no key)
    // must keep their exact erase.
    expect(toEngineParams({ lift: 22 }).lift).toBeCloseTo(0.22, 12);
    expect(toEngineParams({ lift: 90 }).lift).toBeCloseTo(0.9, 12);
    expect(toEngineParams(undefined).lift).toBeCloseTo(0.22, 12);
    expect(toEngineParams({ lift: Number.NaN }).lift).toBeCloseTo(0.22, 12);
  });
});
