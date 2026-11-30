// ============================================================
//  scriptStrokeLasso — the Studio freehand lasso's containment
//  law (quick 261130-lxs).
//
//  Signal-free and Preact-free geometry leaf (modelled on
//  scriptStrokeTransform): the overlay's DISPLAY-only selection
//  geometry. No hit-test, bounds, stack, engine or script input
//  ever reads it.
//
//  LAWS
//    - containment: EVERY stroke point must be inside the loop
//      (pointInPolygon, even-odd — concave and self-intersecting
//      loops included) AND at least `radiusPx` away from every
//      loop edge, the CLOSING edge included. One failing point
//      rejects the whole stroke;
//    - inflation: `radiusPx` is the visible half-footprint (paint:
//      recorded size / 2; Eraser: the listed ribbon hit radius).
//      0 / absent / non-finite means the centerline (perimeter)
//      law only — never "everything is outside";
//    - degenerate input never selects: fewer than 3 loop points,
//      no stroke points, or one non-finite coordinate => false.
// ============================================================

import { pointInPolygon } from '../../canvas/transformHandles';
import { distanceToSegmentPx, type CanvasPoint } from './scriptStrokeEdition';

/** A loop needs 3 points to enclose an area; a shorter one selects nothing. */
export const LASSO_MIN_LOOP_POINTS = 3;

function sanitizeRadiusPx(radiusPx: number): number {
  return Number.isFinite(radiusPx) && radiusPx > 0 ? radiusPx : 0;
}

/**
 * True only when the WHOLE stroke footprint (every recorded point inflated
 * by `radiusPx`) lies inside the closed loop. Early-exits on the first
 * failing point — and, with a radius, on the first edge closer than it
 * (the same early-exit shape `hitsScriptStroke` uses).
 */
export function strokeFootprintInsideLoop(
  pointsPx: readonly CanvasPoint[],
  radiusPx: number,
  loopPx: readonly CanvasPoint[],
): boolean {
  if (loopPx.length < LASSO_MIN_LOOP_POINTS) return false;
  if (pointsPx.length === 0) return false;
  const radius = sanitizeRadiusPx(radiusPx);
  for (const point of pointsPx) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
    if (!pointInPolygon(point, loopPx)) return false;
    if (radius > 0) {
      for (let index = 0; index < loopPx.length; index += 1) {
        const a = loopPx[index]!;
        const b = loopPx[(index + 1) % loopPx.length]!;
        if (distanceToSegmentPx(point.x, point.y, a, b) < radius) return false;
      }
    }
  }
  return true;
}
