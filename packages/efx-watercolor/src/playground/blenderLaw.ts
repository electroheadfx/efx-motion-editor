// ============================================================
//  blenderLaw.ts — the Blender dab law (quick 261225-hvk,
//  Quick Prompt 03 — relief blender; repaired by quick
//  261225-mwa — the mass-conserving dab law).
//
//  A pure zero-import module: the constants and the weights the
//  Engine's `case 'blender'` reads. The Blender is a brush-stroke
//  mixer — each dab snapshots the local sheet (pigment AND thickness
//  together), attenuates each source texel by strength x the footprint
//  mask AT THAT SOURCE TEXEL, and re-deposits the same snapshot one
//  motion lag back along the stroke scaled by the SAME strength x the
//  SAME mask evaluated at the source uv:
//
//    The mask-at-source law: blenderDepositFS / blenderReliefFS compute
//    suv = vUv - uOffset FIRST and evaluate blenderFootprint(suv, uSpread);
//    the attenuation shaders evaluate the same helper at vUv with the same
//    uSpread. A dab removes strength x f(y) from source texel y and
//    deposits exactly that at y + uOffset — per-dab mass is conserved at
//    any spacing and lag, and a dwell (offset 0) is an exact identity
//    (attenuation and re-deposit cancel), never an erase.
//
//    spread = blenderSpread(dilution)
//             the uniform widening of the ONE shared footprint:
//             1 + BLENDER_DILUTE_SPREAD x clamp01(dilution) — dilution 0
//             keeps the tip footprint 1:1, dilution 1 widens it 1.5x.
//    carry  = blenderCarry(blendStrength, dilution, pressure)
//             the strength of BOTH the attenuation and the deposit:
//             blenderWeight(blendStrength, pressure) / spread^2. A wider
//             footprint scales its area by spread^2, so dividing the
//             per-area weight by spread^2 moves the SAME load over a wider,
//             thinner swath — a watery smear, never a new pigment (the
//             watercolor water precedent; hue untouched because absorbance
//             and S scale identically). At dilution 0 spread is 1 and
//             carry === blenderWeight bit-exact.
//    w      = blenderWeight(blendStrength, pressure)
//             clamp01(blendStrength) scaled by a pressure curve that
//             floors at BLENDER_PRESS_MIN (a light press still mixes; full
//             press + full strength is exactly 1).
//    wet    = blenderWet(dilution)
//             the watercolor-mode wet amount: BLENDER_WATER_MAX x
//             clamp01(dilution) — zero dilution adds no water.
//    lag    = blenderLag(r)
//             the re-deposit offset: BLENDER_LAG_FRAC x the dab radius,
//             back along the stroke. A dwell (zero velocity) has offset 0.
//
//  The constants are probe-calibrated initial values: live UAT steers
//  the feel (the artist's ruling, 2026-12-20 — a mixer based on the
//  brush stroke that moves relief and mixes colour as if diluted with
//  water).
// ============================================================

/** The re-deposit offset as a fraction of the dab radius (motion lag). */
export const BLENDER_LAG_FRAC = 0.35

/** The pressure floor of the smear weight: a light press still mixes. */
export const BLENDER_PRESS_MIN = 0.35

/** How much dilution widens the shared footprint (dilution 1 -> spread 1.5). */
export const BLENDER_DILUTE_SPREAD = 0.5

/** The watercolor-mode wet amount at dilution 100. */
export const BLENDER_WATER_MAX = 0.45

/** The moving-stroke fluid push share. */
export const BLENDER_PUSH = 0.25

/** The dwell (zero-velocity) fluid push share. */
export const BLENDER_DWELL_PUSH = 0.5

/**
 * The stamp rect extent factor — covers the widest footprint (1.5 r at
 * dilution 100) plus the 0.35 r motion lag = 1.85 r from the dab centre.
 */
export const BLENDER_STAMP_EXTENT = 2.0

/** Clamp to the 0..1 band, same shape as toothGate's local helper. */
export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/**
 * The uniform spread of the ONE shared footprint:
 * 1 + BLENDER_DILUTE_SPREAD x clamp01(dilution) — dilution 0 -> 1 (the tip
 * footprint 1:1), 0.5 -> 1.25, 1 -> 1.5. Non-finite is inert (spread 1).
 */
export function blenderSpread(dilution: number): number {
  if (!Number.isFinite(dilution)) return 1
  return 1 + BLENDER_DILUTE_SPREAD * clamp01(dilution)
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
 * The carried strength: the share of the snapshot a dab attenuates AND
 * re-deposits — blenderWeight(blendStrength, pressure) / blenderSpread(dilution)^2.
 * The widened footprint's area grows by spread^2, so the per-area weight divides
 * by spread^2 and the moved load is conserved. Dilution 0 equals blenderWeight
 * bit-exact; a non-finite dilution carries nothing.
 */
export function blenderCarry(blendStrength: number, dilution: number, pressure: number): number {
  if (!Number.isFinite(dilution)) return 0
  const spread = blenderSpread(dilution)
  return blenderWeight(blendStrength, pressure) / (spread * spread)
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
