// ============================================================
//  toothGate.ts — Phase 67 (PROJ-15, D-06): the shared
//  thickness-gated paper-tooth gate law.
//
//  The CPU executable spec for the ONE TOOTH_GATE_GLSL snippet that
//  both reliefFS (brush deposit) and decalReliefFS (decal deposit)
//  interpolate. Chosen clauses of Claude's discretion (D-06):
//   - gate curve: 1 − smoothstep(0, 1, above) on the clamped input;
//   - engine quantity: the coverage channel above the paper.
//
//  The law:
//   toothGate(above) = 1 − smoothstep(0, 1, above)
//   aboveComposite(mask, cover) = 1 − (1 − clamp01(mask)) · (1 − clamp01(cover))
//
//  Full tooth at above 0, exactly 0 at above 1 (opaque paint or an
//  opaque decal placement shows no tooth). Non-finite input fails
//  closed: toothGate -> 0 (no tooth), aboveComposite -> 1 (opaque).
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
 * The accumulated composite above the paper: the union of the decal's
 * own mask and the paint coverage.
 * 1 − (1 − clamp01(mask)) · (1 − clamp01(cover)); non-finite input fails
 * closed to 1 (opaque -> gate 0).
 */
export function aboveComposite(mask: number, cover: number): number {
  const m = Number.isFinite(mask) ? clamp01(mask) : 1
  const c = Number.isFinite(cover) ? clamp01(cover) : 1
  return 1 - (1 - m) * (1 - c)
}
