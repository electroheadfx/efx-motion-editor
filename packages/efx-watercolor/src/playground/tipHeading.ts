// ============================================================
//  tipHeading — the ONE stable stroke-heading law (quick 261209-q4m).
//
//  The artist (2026-12-09): a slow draw spins the Solid Bristle
//  tip. The per-segment analytic tangent of a tremor-dominated
//  micro-quad flips per dab, and its curvature denominator has no
//  floor, so a jittery hand fans the lanes and spikes the turning
//  rate. The law: the tip frame holds its heading until the stroke
//  has travelled a minimum distance, and then takes a FULL step to
//  the window direction — the accumulated NET chord. In-place
//  tremor adds path but no chord, so the window can never move on
//  a jittery hand; a genuine slow path accumulates chord and
//  follows. Trusted segments (travelled ≥ the window) keep the
//  per-stamp analytic frame, so fast and accelerated strokes are
//  unchanged.
//
//  Everything here is stroke-anchored sample geometry — never a
//  wall clock — so live painting, the bake replay and a re-render
//  compute the same sequence. The engine's anchored tip frame and
//  the Studio cursor ring both import THIS module (preview =
//  render). The constants are pinned literally by
//  `tipHeading.test.ts`: only a Studio UAT may retune them.
// ============================================================

/** The cursor/tip travel gate's floor, in device pixels. */
export const TIP_HEADING_MIN_PX = 2

/** The gate's size-relative arm: a fraction of the stamp radius. */
export const TIP_HEADING_MIN_FRAC = 0.1

/** The curvature clamp, in multiples of 1 / radius. */
export const TIP_CURVATURE_MAX_RADII = 2

/** The stroke-anchored heading state: the held angle and the net-chord window. */
export interface TravelHeadingState {
  /** The held heading (rad, document frame). NaN until the first update/adoption. */
  angle: number
  /** The window's accumulated net chord, document units (aspect-corrected x). */
  accX: number
  accY: number
}

/**
 * The minimum travelled distance before the heading may step: two device
 * pixels on the document, or a tenth of the stamp radius, whichever is
 * larger. Finite for every input (a bad height or radius degrades to the
 * other arm).
 */
export function tipHeadingMinTravel(radiusDoc: number, docHeight: number): number {
  const usableHeight = Number.isFinite(docHeight) && docHeight > 0 ? docHeight : 0
  const floor = usableHeight > 0 ? TIP_HEADING_MIN_PX / usableHeight : 0
  const fraction =
    Number.isFinite(radiusDoc) && radiusDoc > 0 ? TIP_HEADING_MIN_FRAC * radiusDoc : 0
  return Math.max(floor, fraction)
}

/**
 * Feed one segment's net displacement (document units, aspect-corrected x)
 * into the window. Returns the chord length when the window reaches
 * `minTravel` — the state's angle takes the window direction and the
 * accumulator resets — and 0 when the frame holds. Non-finite deltas
 * accumulate as 0; a non-finite gate never moves the window, so a
 * degenerate input can never write NaN into the uniforms.
 */
export function advanceTravelHeading(
  state: TravelHeadingState,
  dx: number,
  dy: number,
  minTravel: number,
): number {
  if (!Number.isFinite(minTravel)) return 0
  state.accX += Number.isFinite(dx) ? dx : 0
  state.accY += Number.isFinite(dy) ? dy : 0
  const chord = Math.hypot(state.accX, state.accY)
  if (!(chord > 0) || chord < minTravel) return 0
  state.angle = Math.atan2(state.accY, state.accX)
  state.accX = 0
  state.accY = 0
  return chord
}
