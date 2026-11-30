// ============================================================
//  261130-lxs — the pure lasso containment law.
//
//  strokeFootprintInsideLoop is the SELECTION geometry of the
//  Studio freehand lasso: EVERY recorded point of a stroke must be
//  inside the loop (even-odd — concave and self-intersecting loops
//  included) AND at least the brush's half-size away from every
//  loop edge (the closing edge included). One point outside, or one
//  point closer to an edge than the inflated radius, rejects the
//  whole stroke.
//
//  Pure module: no DOM, no Preact, no signals. Coordinates are
//  hand-written and every assertion reads with its arithmetic in
//  the comment above it.
// ============================================================

import { describe, expect, it } from 'vitest';
import type { Point } from '../../canvas/coordinateMapper';
import { pointInPolygon } from '../../canvas/transformHandles';
import type { CanvasPoint } from './scriptStrokeEdition';
import { LASSO_MIN_LOOP_POINTS, strokeFootprintInsideLoop } from './scriptStrokeLasso';

/** Axis-aligned square loop (0,0)→(100,0)→(100,100)→(0,100). */
const SQUARE: readonly CanvasPoint[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 0, y: 100 },
];

/**
 * Concave U loop opening at the BOTTOM: the notch is x∈(30,70), y∈(30,100),
 * so (50,60) sits inside the bounding box but OUTSIDE the polygon, while the
 * top bar and both side arms are solid.
 */
const U_LOOP: readonly CanvasPoint[] = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
  { x: 70, y: 100 },
  { x: 70, y: 30 },
  { x: 30, y: 30 },
  { x: 30, y: 100 },
  { x: 0, y: 100 },
];

/**
 * Self-intersecting bow-tie (0,0)→(10,10)→(10,0)→(0,10): the two crossing
 * diagonals split the square into four triangles. Even-odd fills the LEFT
 * and RIGHT lobes; the TOP and BOTTOM triangles stay outside.
 */
const BOW_TIE: readonly CanvasPoint[] = [
  { x: 0, y: 0 },
  { x: 10, y: 10 },
  { x: 10, y: 0 },
  { x: 0, y: 10 },
];

function pt(x: number, y: number): CanvasPoint {
  return { x, y };
}

describe('261130-lxs strokeFootprintInsideLoop — convex containment', () => {
  it('selects a stroke wholly inside a convex loop', () => {
    // All three points sit far from every square edge (min distance = 20).
    const stroke = [pt(20, 50), pt(40, 20), pt(60, 80)];
    expect(strokeFootprintInsideLoop(stroke, 2, SQUARE)).toBe(true);
  });

  it('rejects a stroke with one point outside the loop', () => {
    // (120,50) is outside the square's right edge (x = 100).
    expect(strokeFootprintInsideLoop([pt(20, 50), pt(120, 50)], 0, SQUARE)).toBe(false);
  });
});

describe('261130-lxs strokeFootprintInsideLoop — concave loop', () => {
  it('keeps a stroke that sits wholly inside a concave arm', () => {
    // (15,40) and (15,60) are in the LEFT arm: inside the polygon, min edge
    // distance = 15 (left edge x = 0).
    expect(strokeFootprintInsideLoop([pt(15, 40), pt(15, 60)], 1, U_LOOP)).toBe(true);
  });

  it('rejects a stroke whose middle point falls in the concave notch', () => {
    // The notch point (50,60) is inside the bounding box but OUTSIDE the
    // polygon: the ray test crosses x=100 and x=70 (2 crossings = even).
    expect(pointInPolygon(pt(50, 60), U_LOOP)).toBe(false);
    expect(
      strokeFootprintInsideLoop([pt(15, 50), pt(50, 60), pt(85, 50)], 1, U_LOOP),
    ).toBe(false);
  });
});

describe('261130-lxs strokeFootprintInsideLoop — self-intersecting bow-tie (even-odd)', () => {
  it('fills the two side lobes', () => {
    // Left lobe: the ray from (2,5) crosses x=0 (edge (0,10)→(0,0)), x=5
    // (edge (0,0)→(10,10)) and x=10 — 1 crossing after cancellation = inside.
    expect(pointInPolygon(pt(2, 5), BOW_TIE)).toBe(true);
    expect(strokeFootprintInsideLoop([pt(2, 5)], 0, BOW_TIE)).toBe(true);
    // Right lobe: symmetric — 1 crossing = inside.
    expect(pointInPolygon(pt(8, 5), BOW_TIE)).toBe(true);
    expect(strokeFootprintInsideLoop([pt(8, 5)], 0, BOW_TIE)).toBe(true);
  });

  it('leaves the two other triangles outside', () => {
    // Top triangle (5,2): the ray crosses x=2, x=10 and x=8 — 2 crossings
    // (even) = outside.
    expect(pointInPolygon(pt(5, 2), BOW_TIE)).toBe(false);
    expect(strokeFootprintInsideLoop([pt(5, 2)], 0, BOW_TIE)).toBe(false);
    // Bottom triangle (5,8): 2 crossings (x=8, x=10) = outside.
    expect(pointInPolygon(pt(5, 8), BOW_TIE)).toBe(false);
    expect(strokeFootprintInsideLoop([pt(5, 8)], 0, BOW_TIE)).toBe(false);
  });
});

describe('261130-lxs strokeFootprintInsideLoop — the half-brush-size inflation', () => {
  it('rejects an inside point closer to an edge than the radius', () => {
    // (5,50) is 5px from the LEFT edge (the closing edge (0,100)→(0,0)),
    // 50px from the top, 50px from the bottom and 95px from the right.
    // 5 < 10 => the inflated footprint pokes out of the loop.
    expect(strokeFootprintInsideLoop([pt(5, 50)], 10, SQUARE)).toBe(false);
  });

  it('accepts the same geometry with a smaller radius', () => {
    // Same 5px edge distance, radius 3: 5 >= 3 everywhere => inside.
    expect(strokeFootprintInsideLoop([pt(5, 50)], 3, SQUARE)).toBe(true);
  });

  it('radius 0 (and a non-finite radius) tests the perimeter only', () => {
    expect(strokeFootprintInsideLoop([pt(5, 50)], 0, SQUARE)).toBe(true);
    // A NaN radius sanitises to the perimeter law, never to "everything out".
    expect(strokeFootprintInsideLoop([pt(5, 50)], Number.NaN, SQUARE)).toBe(true);
    // The perimeter law still rejects a point that is plainly outside.
    expect(strokeFootprintInsideLoop([pt(150, 50)], 0, SQUARE)).toBe(false);
  });

  it('measures against every edge, not just the nearest-looking one', () => {
    // (50,95): 95px from the top edge (y=0), 5px from the BOTTOM edge
    // (y=100), 50px from both side edges. Radius 10: the 5px bottom
    // distance rejects the stroke even though three edges are far away.
    expect(strokeFootprintInsideLoop([pt(50, 95)], 10, SQUARE)).toBe(false);
  });
});

describe('261130-lxs strokeFootprintInsideLoop — degenerate input', () => {
  it('ships a 3-point loop minimum', () => {
    expect(LASSO_MIN_LOOP_POINTS).toBe(3);
  });

  it('rejects an empty stroke', () => {
    expect(strokeFootprintInsideLoop([], 0, SQUARE)).toBe(false);
  });

  it('rejects a loop with fewer than 3 points', () => {
    expect(strokeFootprintInsideLoop([pt(5, 5)], 0, [pt(0, 0), pt(10, 10)])).toBe(false);
    expect(strokeFootprintInsideLoop([pt(5, 5)], 0, [])).toBe(false);
  });

  it('rejects a non-finite stroke point', () => {
    expect(strokeFootprintInsideLoop([pt(50, 50), pt(Number.NaN, 50)], 0, SQUARE)).toBe(false);
    expect(
      strokeFootprintInsideLoop([pt(Number.POSITIVE_INFINITY, 50)], 0, SQUARE),
    ).toBe(false);
  });
});

describe('261130-lxs pointInPolygon — readonly polygon argument', () => {
  it('accepts a readonly-typed polygon and keeps the shipped verdicts', () => {
    // The ONE signature widening in transformHandles.ts: a readonly array
    // argument compiles and evaluates exactly like the shipped mutable one.
    const polygon: readonly Point[] = [pt(0, 0), pt(10, 0), pt(10, 10), pt(0, 10)];
    expect(pointInPolygon(pt(5, 5), polygon)).toBe(true);
    expect(pointInPolygon(pt(15, 5), polygon)).toBe(false);
    // Concave verdicts survive too: the U-loop notch point stays outside.
    const readonlyU: readonly Point[] = U_LOOP;
    expect(pointInPolygon(pt(50, 60), readonlyU)).toBe(false);
    expect(pointInPolygon(pt(15, 50), readonlyU)).toBe(true);
  });
});
