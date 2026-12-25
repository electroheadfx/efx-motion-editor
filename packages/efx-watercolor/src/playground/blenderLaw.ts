// ============================================================
//  blenderLaw.ts — the Blender dab law (quick 261225-hvk,
//  Quick Prompt 03 — relief blender).
//
//  A pure zero-import module: the constants and the three weights
//  the Engine's `case 'blender'` reads. The Blender is a brush-stroke
//  mixer — each dab carries a share of the local sheet (pigment AND
//  thickness together) and re-deposits it one motion lag back along
//  the stroke:
//
//    w     = blenderWeight(blendStrength, pressure)
//            the attenuation weight: clamp01(blendStrength) scaled by a
//            pressure curve that floors at BLENDER_PRESS_MIN (a light
//            press still mixes; full press + full strength is exactly 1).
//    carry = blenderCarry(blendStrength, dilution, pressure)
//            the re-deposited weight: w x (1 - BLENDER_DILUTE_GAIN x
//            dilution). Dilution drops the carried strength — the moved
//            load is exactly what the sheet holds, never a new pigment.
//            At dilution 0 carry === w bit-exact (the mix law); at
//            dilution 1 the dab carries 0.4 x w (thinning only).
//    wet   = blenderWet(dilution)
//            the watercolor-mode wet amount: BLENDER_WATER_MAX x
//            clamp01(dilution) — zero dilution adds no water.
//    lag   = blenderLag(r)
//            the re-deposit offset: BLENDER_LAG_FRAC x the dab radius,
//            back along the stroke. A dwell (zero velocity) has offset 0.
//
//  The constants are probe-calibrated INITIAL values: live UAT steers
//  the feel (the artist's ruling, 2026-12-20 — a mixer based on the
//  brush stroke that moves relief and mixes colour as if diluted with
//  water).
// ============================================================

/** The re-deposit offset as a fraction of the dab radius (motion lag). */
export const BLENDER_LAG_FRAC = 0.35

/** The pressure floor of the smear weight: a light press still mixes. */
export const BLENDER_PRESS_MIN = 0.35

/** How much dilution drops the carried strength (dilution 1 -> 0.4 x w). */
export const BLENDER_DILUTE_GAIN = 0.6

/** The watercolor-mode wet amount at dilution 100. */
export const BLENDER_WATER_MAX = 0.45

/** The moving-stroke fluid push share. */
export const BLENDER_PUSH = 0.25

/** The dwell (zero-velocity) fluid push share. */
export const BLENDER_DWELL_PUSH = 0.5

/** The stamp rect extent factor — covers the dab plus its motion-lag source. */
export const BLENDER_STAMP_EXTENT = 1.6

/** Clamp to the 0..1 band, same shape as toothGate's local helper. */
export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/**
 * The smear weight: how strongly a dab attenuates the local sheet.
 * clamp01(blendStrength) x (BLENDER_PRESS_MIN + (1 - BLENDER_PRESS_MIN) x clamp01(pressure));
 * non-finite input mixes nothing.
 */
export function blenderWeight(blendStrength: number, pressure: number): number {
  if (!Number.isFinite(blendStrength) || !Number.isFinite(pressure)) return 0
  return clamp01(blendStrength) * (BLENDER_PRESS_MIN + (1 - BLENDER_PRESS_MIN) * clamp01(pressure))
}

/**
 * The carried strength: the share of the snapshot the dab re-deposits.
 * blenderWeight x (1 - BLENDER_DILUTE_GAIN x clamp01(dilution)); dilution 0
 * equals blenderWeight bit-exact; a non-finite dilution carries nothing.
 */
export function blenderCarry(blendStrength: number, dilution: number, pressure: number): number {
  if (!Number.isFinite(dilution)) return 0
  return blenderWeight(blendStrength, pressure) * (1 - BLENDER_DILUTE_GAIN * clamp01(dilution))
}

/**
 * The watercolor-mode wet amount: BLENDER_WATER_MAX x clamp01(dilution).
 * 0 at dilution 0 (no water added); non-finite is inert.
 */
export function blenderWet(dilution: number): number {
  if (!Number.isFinite(dilution)) return 0
  return BLENDER_WATER_MAX * clamp01(dilution)
}

/** The re-deposit offset in document heights: r x BLENDER_LAG_FRAC. */
export function blenderLag(r: number): number {
  return r * BLENDER_LAG_FRAC
}
