// ============================================================
//  blendLaw.ts — the Blend tool law (quick 261226-qeu; the
//  2026-12-25 artist ruling, supersedes the o78 Vogel-disk
//  border blend).
//
//  A pure zero-import module. The Blend tool is the selected
//  Medium surface-bristle stroke with palette pigment
//  suppressed: the Engine routes `case 'blender':` into the
//  brush case behind one per-dab `uBlend` switch, and the two
//  canonical params (blendStrength, dilution, both 0..100 and
//  normalised to 0..1 by params.ts) drive THAT one stroke:
//
//    blendWeight(blendStrength)
//      the blend weight: clamp01(blendStrength), fed through
//      pickupResponse into the carrier's uPickupRate and the
//      gather's uSmear (0 = inert stroke, 0.5 -> 0.625,
//      1 -> 2). Non-finite is inert (0).
//
//    blendSpread(dilution)
//      the footprint spread: 1 + BLEND_DILUTE_SPREAD x
//      clamp01(dilution), multiplying the brush radius in
//      Engine.radius() — dilution 0 keeps the tip footprint
//      1:1, 0.5 -> 1.25, 1 widens it 1.5x. Non-finite is
//      inert (1).
// ============================================================

/** How much dilution widens the shared brush footprint (dilution 1 -> spread 1.5). */
export const BLEND_DILUTE_SPREAD = 0.5

/** Clamp to the 0..1 band; a non-finite or non-positive value reads 0. */
export function clamp01(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  return value >= 1 ? 1 : value
}

/**
 * The uniform spread of the Blend stroke's brush footprint:
 * 1 + BLEND_DILUTE_SPREAD x clamp01(dilution) — dilution 0 -> 1 (the tip
 * footprint 1:1), 0.5 -> 1.25, 1 -> 1.5. Non-finite is inert (spread 1).
 */
export function blendSpread(dilution: number): number {
  if (!Number.isFinite(dilution)) return 1
  return 1 + BLEND_DILUTE_SPREAD * clamp01(dilution)
}

/**
 * The Blend stroke's weight: clamp01(blendStrength) — 0 -> 0 (the stamp
 * guard breaks before any touch, snapshot or draw), 0.5 -> 0.5, 1 -> 1.
 * Non-finite is inert (0).
 */
export function blendWeight(weight: number): number {
  if (!Number.isFinite(weight)) return 0
  return clamp01(weight)
}
