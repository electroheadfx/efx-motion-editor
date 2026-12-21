// ============================================================
//  toothGate.ts — Phase 67 (PROJ-15, D-06) + 261220-gs6: the shared
//  thickness-gated paper-tooth gate law.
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
//   toothVisibility(thickness) = toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
//
//  Full tooth at thickness 0 (bare paper), exactly 0 at and above
//  TOOTH_BURIAL_THICKNESS (thick / stacked impasto shows only its own
//  relief). Non-finite input fails closed: toothGate -> 0 (no tooth),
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
 * The thickness-gated paper-tooth visibility: toothGate(clamp01(thickness /
 * TOOTH_BURIAL_THICKNESS)). Full tooth at thickness 0 (bare paper), exactly 0
 * at and above TOOTH_BURIAL_THICKNESS; non-finite thickness fails closed to 0.
 */
export function toothVisibility(thickness: number): number {
  if (!Number.isFinite(thickness)) return 0
  return toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
}
