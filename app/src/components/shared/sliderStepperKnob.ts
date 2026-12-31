/**
 * quick 261231-lng — the rack-knob dial's absolute angle grab (SPEC §3).
 *
 * theta is measured counterclockwise from +x with y flipped
 * (theta = 360 - screen angle). The dial sweep runs 225 deg (bottom-left,
 * fraction 0) -> 90 deg (top, 0.5) -> 315 deg / -45 deg (bottom-right, 1).
 * The bottom dead sector (225, 315) snaps to the nearest end (the 270 deg tie
 * snaps to 0); within 6 px of the centre the pointer keeps the current value
 * (null).
 */
export function knobFractionFromPointer(dx: number, dy: number): number | null {
  if (Math.hypot(dx, dy) < 6) return null;
  const theta = ((Math.atan2(-dy, dx) * 180) / Math.PI + 360) % 360;
  if (theta <= 225) return (225 - theta) / 270;
  if (theta >= 315) return (585 - theta) / 270;
  return theta <= 270 ? 0 : 1;
}

/**
 * quick 261231-lng UAT round 3 (artist): the rack-knob press split. A press
 * inside the central cap circle (the 44 px dial's r 13.5 cap + its 1 px
 * stroke) starts a RELATIVE horizontal drag — drag right increases, drag
 * left decreases, from the value present before the press. A press on the
 * arc ring or around it keeps the absolute angle grab above.
 */
export const KNOB_CAP_RADIUS_PX = 14;

/** The cap drag travel (px) that walks the whole track range. */
export const KNOB_DRAG_SPAN_PX = 120;

export function knobPressOnCap(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) <= KNOB_CAP_RADIUS_PX;
}

/** The relative cap drag: the pointer's dx (px, right = +) walks the track
 *  fraction from the pre-press fraction, clamped to the track ends. */
export function knobRelativeFraction(startFraction: number, dx: number): number {
  return Math.min(1, Math.max(0, startFraction + dx / KNOB_DRAG_SPAN_PX));
}
