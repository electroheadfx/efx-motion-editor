// ============================================================
//  toothGate.ts — Phase 67 (PROJ-15, D-06) + 261220-gs6 + 261221-vac:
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
//  The law:
//   toothGate(above) = 1 − smoothstep(0, 1, above)
//   toothVisibility(thickness, filmRef = 0):
//     filmRef > 0 (261221-vac, Medium responses):
//       toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))
//       (UNSQUARED: film 0.25 reads 0.5, full tooth at film 0, 0 at >= 0.5)
//     otherwise (watercolor, Pen 1B, unknown ids) the legacy raw gate:
//       toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
//
//  Full tooth at thickness 0 (bare paper), exactly 0 at and above the
//  burial thickness (thick / stacked impasto shows only its own relief).
//  Non-finite input fails closed: toothGate -> 0 (no tooth),
//  toothVisibility -> 0 (no tooth).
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
 * 261221-vac: the normalized film burial fraction — the paper tooth is full
 * at film 0 and exactly 0 at film >= TOOTH_BURIAL_FRACTION (0.5), where
 * film = thickness / filmRef.
 */
export const TOOTH_BURIAL_FRACTION = 0.5

/**
 * 261221-vac: the frozen per-response film reference (raw relief-field
 * thickness units) over the eight Medium surface response ids — the raw film
 * of one full-pressure (p = 1.0) single stroke on a fresh sheet, calibrated
 * after the paper-free deposit (law 1) by the tooth-burial probe:
 * ref = Number((2 * medianFilm).toPrecision(4)) (the probe asserts
 * calibrationError <= 0.01 for every response). bristle-solid and
 * bristle-solid-paint are pressure-invariant by shipped law (calibrated, not
 * used for the light/accumulation rows). A response without an entry
 * (watercolor, Pen 1B, unknown ids) keeps the raw 0.008 gate.
 */
export const MEDIUM_FILM_REFERENCE: Readonly<Record<string, number>> = Object.freeze({
  'bristle-round': 0.0705,
  'bristle-acrylic': 0.02954,
  'bristle-impasto-soft': 0.1331,
  'bristle-impasto-hard': 0.1086,
  'bristle-chalk': 0.06805,
  'bristle-fiber-soft': 0.007027,
  'bristle-solid': 0.02422,
  'bristle-solid-paint': 0.02417,
})

/**
 * Resolve a response id to its calibrated film reference; 0 (legacy raw gate)
 * for any id without a finite positive entry. Own-property lookup so prototype
 * names ('toString', 'constructor') miss cleanly.
 */
export function filmReferenceFor(responseId: string): number {
  const ref = Object.prototype.hasOwnProperty.call(MEDIUM_FILM_REFERENCE, responseId)
    ? MEDIUM_FILM_REFERENCE[responseId]
    : 0
  return typeof ref === 'number' && Number.isFinite(ref) && ref > 0 ? ref : 0
}

/**
 * The thickness-gated paper-tooth visibility. With a finite positive filmRef
 * the normalized film law (261221-vac, UNSQUARED): toothGate(clamp01(
 * thickness / filmRef / TOOTH_BURIAL_FRACTION)) — full tooth at film 0, 0 at
 * film >= 0.5. Otherwise the legacy raw gate: toothGate(clamp01(thickness /
 * TOOTH_BURIAL_THICKNESS)). Non-finite thickness fails closed to 0.
 */
export function toothVisibility(thickness: number, filmRef = 0): number {
  if (!Number.isFinite(thickness)) return 0
  if (Number.isFinite(filmRef) && filmRef > 0) {
    return toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))
  }
  return toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
}
