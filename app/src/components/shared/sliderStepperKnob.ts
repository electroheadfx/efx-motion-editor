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
