// ============================================================
//  toothGate.ts — Phase 67 (PROJ-15, D-06) + 261220-gs6 + 261221-om0:
//  the shared thickness-gated paper-tooth gate law.
//
//  The CPU executable spec for the ONE TOOTH_GATE_GLSL snippet that
//  displaySource interpolates (via toothHelpers), and the TS twin of
//  the display toothVisibility gate. Chosen clauses of Claude's
//  discretion (D-06):
//   - gate curve: 1 − smoothstep(0, 1, above) on the clamped input;
//   - engine quantity: the paint's OWN thickness (the relief field
//     texture(uRelief, uv).x), never the coverage channel.
//
//  The law (261221-om0 — the artist's normalized medium film):
//   toothGate(above) = 1 − smoothstep(0, 1, above)
//   film = thickness / MEDIUM_FILM_REFERENCE[responseId]   // 1 = a full film
//   toothVisibility(thickness, filmRef) =
//     toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))²
//
//  Full tooth at film 0 (bare paper), exactly 0 at film >= 0.5
//  (TOOTH_BURIAL_FRACTION = 0.5). The squared gate is the artist's
//  UAT-2 sharpening (2026-12-21): the grain attenuates hard through film
//  0.3-0.4 (0.12 / 0.01) and is exact 0 at 0.5. A response without a
//  reference entry (Pen 1B, watercolor, unknown ids) keeps the legacy raw
//  gate toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS)). Non-finite
//  input fails closed: toothGate -> 0 (no tooth), toothVisibility -> 0.
//  No imports (no cycle with decalRelief.ts).
// ============================================================

/** Clamp a value to 0..1. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/** Smoothstep 0..1 curve: t*t*(3 - 2*t) on a clamped t. */
function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

/**
 * The thickness-gated paper-tooth factor: 1 − smoothstep(0, 1, above).
 * Full tooth (1) at above 0, exactly 0 at above 1, clamped outside 0..1;
 * non-finite input fails closed to 0 (no tooth).
 */
export function toothGate(above: number): number {
  if (!Number.isFinite(above)) return 0
  return 1 - smooth(clamp01(above))
}

/**
 * 261220-gs6: the raw relief-field thickness at which the paper tooth is
 * fully buried. Measured on the solid film: median 0.006397 keeps ≈0.10 of
 * the tooth, p90 0.007744 ≈0.004, p99 0.008881 = 0 (fully buried).
 */
export const TOOTH_BURIAL_THICKNESS = 0.008

/**
 * 261221-om0: the artist's normalized film burial fraction — on a 0..1 film
 * scale (1 = a full film of the medium), the paper grain is gone at 0.5 of
 * relief. Full tooth at film 0, exactly 0 at film >= 0.5.
 */
export const TOOTH_BURIAL_FRACTION = 0.5

/**
 * 261221-om0: the per-response full-film raw thickness reference (raw R16F
 * relief units; 1 = a full film of the medium). A frozen response-constant
 * table — NOT a canonical param / UI row. Calibrated on the probe scene
 * `tooth-burial`: each value is the response's measured landing-bag
 * `filmDistribution.reliefPeak` rounded to 4 decimals (within the 5 % guard;
 * bristle-fiber-soft is measured at the row-1 emboss because its landing bag
 * carries Emboss 0 and deposits no thickness). A response without an entry
 * keeps the legacy raw TOOTH_BURIAL_THICKNESS gate (filmReferenceFor 0).
 */
export const MEDIUM_FILM_REFERENCE: Readonly<Record<string, number>> = Object.freeze({
  'bristle-round': 0.05,
  'bristle-acrylic': 0.0246,
  'bristle-impasto-soft': 0.0959,
  'bristle-impasto-hard': 0.0813,
  'bristle-chalk': 0.0499,
  'bristle-fiber-soft': 0.006,
  'bristle-solid': 0.0293,
  'bristle-solid-paint': 0.0293,
})

/**
 * 261221-om0: the film reference for a response id — the table value when it
 * is a finite number > 0, else 0 (the legacy raw gate; never a positive
 * fallback, so an unknown id can never obtain a reference).
 */
export function filmReferenceFor(responseId: string): number {
  const reference = MEDIUM_FILM_REFERENCE[responseId]
  return typeof reference === 'number' && Number.isFinite(reference) && reference > 0 ? reference : 0
}

/**
 * The thickness-gated paper-tooth visibility. With a positive finite filmRef
 * the normalized medium film law: toothGate(clamp01(thickness / filmRef /
 * TOOTH_BURIAL_FRACTION))² — full tooth at film 0, attenuating hard through
 * film 0.3-0.4, exactly 0 at film >= 0.5. An omitted / 0 / non-finite /
 * negative filmRef keeps the legacy raw gate toothGate(clamp01(thickness /
 * TOOTH_BURIAL_THICKNESS)). Non-finite thickness fails closed to 0.
 */
export function toothVisibility(thickness: number, filmRef = 0): number {
  if (!Number.isFinite(thickness)) return 0
  if (Number.isFinite(filmRef) && filmRef > 0) {
    const gate = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))
    return gate * gate
  }
  return toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
}
