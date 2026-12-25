// ============================================================
//  blenderLaw.ts — the Blender dab law (quick 261225-hvk,
//  Quick Prompt 03 — relief blender; rebuilt by quick 261225-o78
//  — the in-place border-blend law).
//
//  A pure zero-import module: the constants and the weights the
//  Engine's `case 'blender'` reads. The Blender is an in-place
//  non-additive border blend — each dab snapshots the local sheet
//  (C = ink.read + fixed, relief blit into reliefRead), attenuates
//  each lane by a = carry x f(vUv), then re-deposits the NEIGHBOURHOOD
//  AVERAGE A of the SAME snapshot scaled by the SAME a, at the SAME
//  vUv:
//
//    C' = C(1 - a) + A x a        (a convex combination)
//    R' = R(1 - a) + RAvg x a     (same mask, same weights, same kernel)
//
//  The mask f(vUv) = blenderFootprint(vUv, uSpread) gates attenuation
//  AND deposit at the same vUv: the write is gated ONLY by f(vUv) —
//  no offset, no transport, no lag, no push. Because a is in [0, 1]
//  and A is an average of the snapshot, the blend is convex: it is
//  never darker than the source and a blank stays blank.
//
//    A      = the neighbourhood average of the snapshot over a
//             Vogel-disk kernel bounded by the footprint: BLENDER_MIX_TAPS
//             taps, golden angle 2.39996323, per-dab phase from the
//             uPoint hash idiom (the one BLENDER_FOOTPRINT already
//             uses), radius rho_i = BLENDER_MIX_RADIUS x uRadius x uSpread
//             x sqrt((i + 0.5) / N); uv offset vec2(cos(th) rho / uAspect,
//             sin(th) rho).
//    spread = blenderSpread(dilution)
//             the uniform widening of the ONE shared footprint:
//             1 + BLENDER_DILUTE_SPREAD x clamp01(dilution) — dilution 0
//             keeps the tip footprint 1:1, dilution 1 widens it 1.5x.
//    carry  = blenderCarry(blendStrength, dilution, pressure)
//             the strength of BOTH the attenuation and the kernel-average
//             deposit: blenderWeight(blendStrength, pressure) / spread^2.
//             A wider footprint scales its area by spread^2, so dividing
//             the per-area weight by spread^2 keeps the per-area strength
//             of the blend equal to the undiluted dab. At dilution 0
//             spread is 1 and carry === blenderWeight bit-exact.
//    w      = blenderWeight(blendStrength, pressure)
//             clamp01(blendStrength) scaled by a pressure curve that
//             floors at BLENDER_PRESS_MIN (a light press still mixes; full
//             press + full strength is exactly 1).
//
//  Colour-medium only: no water, no wet push, no relief erode. The
//  2026-12-25 artist ruling supersedes the 261225-hvk / 261225-mwa
//  motion-lag smear law and SPECS/v2.2.1 §4's "watercolor mode pushes
//  and mixes water" clause for the blender.
//
//  The constants are probe-calibrated candidates: live UAT steers the
//  feel (the artist's ruling, 2026-12-25 — "Blend is for blend the
//  border with other color").
// ============================================================

/** The pressure floor of the blend weight: a light press still mixes. */
export const BLENDER_PRESS_MIN = 0.35

/** How much dilution widens the shared footprint (dilution 1 -> spread 1.5). */
export const BLENDER_DILUTE_SPREAD = 0.5

/**
 * The disk-kernel radius of the neighbourhood average, as a fraction of the
 * (spread-widened) footprint radius: rho_max = BLENDER_MIX_RADIUS x uRadius
 * x uSpread.
 */
export const BLENDER_MIX_RADIUS = 0.75

/** The Vogel-disk tap count of the neighbourhood average per dab. */
export const BLENDER_MIX_TAPS = 12

/**
 * The stamp rect extent factor — the snapshot rect must cover the footprint
 * AND the kernel read reach: the footprint square's furthest point is
 * sqrt(2) r spread from the dab centre and the kernel reaches
 * BLENDER_MIX_RADIUS r spread beyond a footprint texel, so the reach is
 * spread x (sqrt(2) + BLENDER_MIX_RADIUS) x r = 3.25 r at spread 1.5 (the
 * maximum spread). 3.3 covers it with margin.
 */
export const BLENDER_STAMP_EXTENT = 3.3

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
 * The blend weight: how strongly a dab attenuates the local sheet.
 * clamp01(blendStrength) x (BLENDER_PRESS_MIN + (1 - BLENDER_PRESS_MIN) x clamp01(pressure));
 * non-finite input mixes nothing.
 */
export function blenderWeight(blendStrength: number, pressure: number): number {
  if (!Number.isFinite(blendStrength) || !Number.isFinite(pressure)) return 0
  return clamp01(blendStrength) * (BLENDER_PRESS_MIN + (1 - BLENDER_PRESS_MIN) * clamp01(pressure))
}

/**
 * The carried strength: the share of the snapshot a dab attenuates AND
 * re-deposits — attenuation and the kernel-average deposit share the carry:
 * blenderWeight(blendStrength, pressure) / blenderSpread(dilution)^2.
 * The widened footprint's area grows by spread^2, so the per-area weight divides
 * by spread^2 and the blend strength is conserved. Dilution 0 equals
 * blenderWeight bit-exact; a non-finite dilution carries nothing.
 */
export function blenderCarry(blendStrength: number, dilution: number, pressure: number): number {
  if (!Number.isFinite(dilution)) return 0
  const spread = blenderSpread(dilution)
  return blenderWeight(blendStrength, pressure) / (spread * spread)
}
