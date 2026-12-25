// ============================================================
//  aquarelleStrokeBand — the preview footprint band (261101-mvg).
//
//  One pure entry point for BOTH stroke kinds: an Eraser (lift)
//  delegates to the 261029-eur ribbon law, a paint stroke draws the
//  area its own bake footprint covers (size, recorded tip aspect,
//  per-point recorded pressure, water x1.3). quick 261225-hvk: the
//  rail Pen left the studio — the Blender follows the default brush
//  arm (its pen-specific isotropic branch is retired), and the
//  pinned agreement with `aquarelleFootprintFor` stays non-vacuous
//  because the recorded tip is not round.
//
//  The module stays pure: no Preact, no signals, no DOM, and no
//  import of the STATEFUL footprint helper (its header comment names
//  those modules, so the purity pin matches import statements, never
//  a bare substring).
// ============================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  buildBrushForStroke,
  registerMask,
  resetMaskRegistry,
  TIP_MASK_BYTES,
  toEngineParams,
  type Brush,
} from '@efxlab/efx-watercolor';
import { NEUTRAL_TOOL_OVERRIDES } from '@efxlab/efx-watercolor/brushes';
import type { AquarelleStroke } from '@efxlab/efx-watercolor/payload';
import { aquarelleFootprintFor } from '../engine/aquarelleFootprint';
import {
  MIN_STROKE_PAD_PX,
  MAX_POLYLINE_POINTS,
  distanceToSegmentPx,
  type CanvasPoint,
} from './scriptStrokeEdition';
import { buildLiftRibbon, buildLiftRibbonCached } from './aquarelleLiftRibbon';
import {
  buildStrokeBand,
  buildStrokeBandCached,
  paintRadiusDocFor,
  paintTipForStroke,
  trimStrokeBandCache,
} from './aquarelleStrokeBand';

const SIZE = { width: 1000, height: 1000 };
/** Canonical AQUA-04 params: size 12 px → engine size 0.375. */
const CANONICAL = { size: 12 };
/** Cap sweep resolution, mirrored from the shared polygon builder. */
const CAP_SEGMENTS = 8;
const ROUND = { ...NEUTRAL_TOOL_OVERRIDES };

function point(x: number, y: number, pressure = 0.5, tiltX = 0, tiltY = 0) {
  return { x, y, p: pressure, tx: tiltX, ty: tiltY, tw: 0 };
}

type Recorded = Pick<
  AquarelleStroke,
  'tool' | 'points' | 'params' | 'brushId' | 'toolOverrides' | 'pointTicks'
>;

function paintStroke(
  tool: 'brush' | 'water' | 'blender',
  points: ReturnType<typeof point>[],
  overrides: typeof NEUTRAL_TOOL_OVERRIDES = ROUND,
  brushId = 'round',
): Recorded {
  return { tool, brushId, toolOverrides: overrides, params: CANONICAL, points };
}

function liftStroke(
  points: ReturnType<typeof point>[],
  overrides: typeof NEUTRAL_TOOL_OVERRIDES = ROUND,
  brushId = 'round',
): Recorded {
  return { tool: 'lift', brushId, toolOverrides: overrides, params: CANONICAL, points };
}

function roundBrush(overrides: typeof NEUTRAL_TOOL_OVERRIDES = ROUND): Brush {
  return buildBrushForStroke('round', { textureId: null, overrides });
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function engineSizeOf(params: Record<string, number> = CANONICAL): number {
  return toEngineParams(params).size ?? 0.5;
}

/** The widest distance from the recorded centerline, in canvas px. */
function maxDistanceFromCenterline(
  polygon: readonly CanvasPoint[],
  centerline: readonly CanvasPoint[],
): number {
  let max = 0;
  for (const vertex of polygon) {
    let best = Infinity;
    if (centerline.length === 1) {
      best = Math.hypot(vertex.x - centerline[0]!.x, vertex.y - centerline[0]!.y);
    }
    for (let index = 1; index < centerline.length; index += 1) {
      best = Math.min(
        best,
        distanceToSegmentPx(
          vertex.x,
          vertex.y,
          centerline[index - 1]!,
          centerline[index]!,
        ),
      );
    }
    max = Math.max(max, best);
  }
  return max;
}

function horizontalCenterline(
  points: readonly ReturnType<typeof point>[],
  size: { width: number; height: number },
): CanvasPoint[] {
  return points.map((recorded) => ({
    x: recorded.x * size.width,
    y: (1 - recorded.y) * size.height,
  }));
}

describe('261101-mvg stroke band — the Eraser delegates to the ribbon law', () => {
  it('returns the 261029-eur ribbon polygon element-for-element', () => {
    const recorded = liftStroke(
      [point(0.2, 0.4, 0.6, 18, 5), point(0.5, 0.5, 0.6, 18, 5), point(0.8, 0.6, 0.6, 18, 5)],
      { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 },
    );
    const band = buildStrokeBand(recorded, SIZE);
    const ribbon = buildLiftRibbon(recorded, SIZE);
    expect(band.polygonPx).toHaveLength(ribbon.polygonPx.length);
    for (let index = 0; index < ribbon.polygonPx.length; index += 1) {
      expect(band.polygonPx[index]!.x).toBe(ribbon.polygonPx[index]!.x);
      expect(band.polygonPx[index]!.y).toBe(ribbon.polygonPx[index]!.y);
    }
  });

  it('shares the single-point ribbon silhouette for a one-dab eraser', () => {
    const recorded = liftStroke([point(0.5, 0.5)]);
    expect(buildStrokeBand(recorded, SIZE).polygonPx).toEqual(
      buildLiftRibbon(recorded, SIZE).polygonPx,
    );
  });
});

describe('261101-mvg stroke band — paint footprint', () => {
  it('keeps every vertex inside the tip support of the recorded centerline', () => {
    const recorded = paintStroke('brush', [
      point(0.2, 0.5),
      point(0.4, 0.5),
      point(0.6, 0.5),
      point(0.8, 0.5),
    ]);
    const polygon = buildStrokeBand(recorded, SIZE).polygonPx;
    expect(polygon.length).toBeGreaterThan(2);
    const radiusPx =
      paintRadiusDocFor('brush', roundBrush(), engineSizeOf(), 0.5) * SIZE.height;
    expect(maxDistanceFromCenterline(polygon, horizontalCenterline(recorded.points, SIZE)))
      .toBeLessThanOrEqual(radiusPx + 1e-6);
    for (const vertex of polygon) {
      expect(Number.isFinite(vertex.x)).toBe(true);
      expect(Number.isFinite(vertex.y)).toBe(true);
    }
  });

  it('drives the width by the per-point recorded pressure', () => {
    const points = [point(0.2, 0.5), point(0.5, 0.5), point(0.8, 0.5)];
    const hard = paintStroke('brush', points.map((p) => ({ ...p, p: 1 })));
    const soft = paintStroke('brush', points.map((p) => ({ ...p, p: 0.2 })));
    const hardMax = maxDistanceFromCenterline(
      buildStrokeBand(hard, SIZE).polygonPx,
      horizontalCenterline(hard.points, SIZE),
    );
    const softMax = maxDistanceFromCenterline(
      buildStrokeBand(soft, SIZE).polygonPx,
      horizontalCenterline(soft.points, SIZE),
    );
    expect(hardMax).toBeGreaterThan(softMax);
  });

  it('applies water x1.3 to the same recorded geometry', () => {
    const points = [point(0.2, 0.5), point(0.5, 0.5), point(0.8, 0.5)];
    const brushBand = buildStrokeBand(paintStroke('brush', points), SIZE).polygonPx;
    const waterBand = buildStrokeBand(paintStroke('water', points), SIZE).polygonPx;
    const brushMax = maxDistanceFromCenterline(
      brushBand,
      horizontalCenterline(points, SIZE),
    );
    const waterMax = maxDistanceFromCenterline(
      waterBand,
      horizontalCenterline(points, SIZE),
    );
    expect(waterMax).toBeCloseTo(brushMax * 1.3, 6);
  });

  it('keeps the recorded tip aspect on the blender (the pen isotropic branch is retired)', () => {
    const wideTip = { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 };
    const points = [point(0.2, 0.5), point(0.5, 0.5), point(0.8, 0.5)];
    const recorded = paintStroke('blender', points, wideTip);
    const tip = paintTipForStroke(recorded);
    expect(tip.aspect).toBe(2);
    expect(tip.angle).toBe(0);
    expect(tip.rotation).toBe('fixed');
    const radiusPx =
      paintRadiusDocFor('blender', roundBrush(wideTip), engineSizeOf(), 0.5) * SIZE.height;
    const polygon = buildStrokeBand(recorded, SIZE).polygonPx;
    let maxAcross = 0;
    for (const vertex of polygon) {
      maxAcross = Math.max(maxAcross, Math.abs(vertex.y - 0.5 * SIZE.height));
    }
    // Non-vacuous: the aspect-2 tip reaches 2R across, never a round 1R splat.
    expect(maxAcross).toBeCloseTo(radiusPx * 2, 6);
  });
});

describe('261101-mvg stroke band — pinned to the engine/cursor footprint law', () => {
  it('agrees with aquarelleFootprintFor on radiusDoc and aspect for brush and water', () => {
    // FIXED rotation + non-unit aspect + preset angle: no declared
    // approximation (no follow/random tip) can make this pin vacuous.
    const wideTip = { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 };
    const brush = roundBrush(wideTip);
    const engineSize = engineSizeOf();
    for (const tool of ['brush', 'water'] as const) {
      for (const pressure of [0.2, 0.5, 1]) {
        const footprint = aquarelleFootprintFor({
          tool,
          tipId: 'round',
          textureId: null,
          toolOverrides: wideTip,
          size: 12,
          pressure,
          moveAngle: 0,
          tiltX: 0,
          tiltY: 0,
        });
        expect(paintRadiusDocFor(tool, brush, engineSize, pressure))
          .toBeCloseTo(footprint.radiusDoc, 12);
        expect(footprint.aspect).toBe(2);
        expect(
          paintTipForStroke({ tool, brushId: 'round', toolOverrides: wideTip }).aspect,
        ).toBe(footprint.aspect);
      }
    }
  });

  it('agrees with aquarelleFootprintFor on the blender footprint (the default brush arm)', () => {
    const wideTip = { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 };
    const engineSize = engineSizeOf();
    for (const pressure of [0.2, 0.5, 1]) {
      const footprint = aquarelleFootprintFor({
        tool: 'blender',
        tipId: 'round',
        textureId: null,
        toolOverrides: wideTip,
        size: 12,
        pressure,
        moveAngle: 0,
        tiltX: 0,
        tiltY: 0,
      });
      // The recorded tip IS aspect 2 and the blender keeps it (no round cut).
      expect(
        paintTipForStroke({ tool: 'blender', brushId: 'round', toolOverrides: wideTip }).aspect,
      ).toBe(2);
      expect(footprint.aspect).toBe(2);
      expect(
        paintRadiusDocFor('blender', roundBrush(wideTip), engineSize, pressure),
      ).toBeCloseTo(footprint.radiusDoc, 12);
    }
  });

  it('reaches about 2R on the wide side of an aspect-2 tip', () => {
    const wideTip = { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 };
    const recorded = paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)], wideTip);
    const radiusPx =
      paintRadiusDocFor('brush', roundBrush(wideTip), engineSizeOf(), 0.5) * SIZE.height;
    const polygon = buildStrokeBand(recorded, SIZE).polygonPx;
    let maxAcross = 0;
    for (const vertex of polygon) {
      maxAcross = Math.max(maxAcross, Math.abs(vertex.y - 0.5 * SIZE.height));
    }
    expect(maxAcross).toBeCloseTo(radiusPx * 2, 6);
  });

  it('uses the rounded-rectangle support branch below the rounded aspect without NaN', () => {
    const flatTip = { ...NEUTRAL_TOOL_OVERRIDES, aspect: 0.5 };
    const recorded = paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)], flatTip);
    const radiusPx =
      paintRadiusDocFor('brush', roundBrush(flatTip), engineSizeOf(), 0.5) * SIZE.height;
    const polygon = buildStrokeBand(recorded, SIZE).polygonPx;
    expect(polygon.length).toBeGreaterThan(2);
    let maxAcross = 0;
    for (const vertex of polygon) {
      expect(Number.isFinite(vertex.x)).toBe(true);
      expect(Number.isFinite(vertex.y)).toBe(true);
      maxAcross = Math.max(maxAcross, Math.abs(vertex.y - 0.5 * SIZE.height));
    }
    // |cos| + a|sin| supports a·R across the band and at most hypot(1, a)·R
    // over the cap sweep — the rounded-rect branch, never the ellipse one.
    expect(maxAcross).toBeGreaterThan(0.5 * radiusPx);
    expect(maxAcross).toBeLessThanOrEqual(Math.hypot(1, 0.5) * radiusPx + 1e-6);
  });
});

// quick-261115-oh9: the recorded texture is part of the tip. The band reads
// the SAME `buildBrushForStroke` binding the bake and the punch use, so a
// textured stroke's band is resolved from the (response, texture) pair.
describe('quick-261115-oh9 — the band resolves the recorded texture', () => {
  // quick 261116-inu / Task 3 boundary: the machine library is the only
  // texture source, so the fixture registers its own 512 mask.
  const TEXTURE_ID = 'wc/custom-4a7c19';
  const TEXTURE_MASK = (() => {
    const mask = new Uint8Array(TIP_MASK_BYTES);
    for (let i = 0; i < mask.length; i += 1) mask[i] = (i * 31 + 7) % 256;
    return mask;
  })();
  resetMaskRegistry();
  registerMask(TEXTURE_ID, TEXTURE_MASK);

  it('paintTipForStroke stamps a recorded textureId through the response law', () => {
    const recorded = {
      ...paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)]),
      textureId: TEXTURE_ID,
    };
    const tip = paintTipForStroke(recorded);
    const plain = paintTipForStroke(
      paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)]),
    );
    const expected = buildBrushForStroke('round', {
      textureId: TEXTURE_ID,
      overrides: ROUND,
    });
    // The response owns the physics; the texture only replaces the tip bytes.
    expect(tip.brush.id).toBe('round');
    expect(sameBytes(tip.brush.tipData, expected.tipData)).toBe(true);
    expect(sameBytes(tip.brush.tipData, plain.brush.tipData)).toBe(false);
    expect(tip.aspect).toBe(plain.aspect);
    expect(tip.angle).toBe(plain.angle);
  });

  it('a stroke without a textureId uses the response tip', () => {
    const tip = paintTipForStroke(
      paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)]),
    );
    const expected = buildBrushForStroke('round', { textureId: null, overrides: ROUND });
    expect(sameBytes(tip.brush.tipData, expected.tipData)).toBe(true);
  });
});

describe('261101-mvg stroke band — frames, determinism and budget', () => {
  it('keeps the doc-frame support on a NON-square sheet (isotropic mirror pin)', () => {
    const size = { width: 1000, height: 600 };
    const points = [point(0.2, 0.5), point(0.5, 0.5), point(0.8, 0.5)];
    const recorded = paintStroke('brush', points);
    const polygon = buildStrokeBand(recorded, size).polygonPx;
    const radiusPx =
      paintRadiusDocFor('brush', roundBrush(), engineSizeOf(), 0.5) * size.height;
    let minAcross = Infinity;
    let maxAcross = 0;
    for (const vertex of polygon) {
      const across = vertex.y - 0.5 * size.height;
      minAcross = Math.min(minAcross, across);
      maxAcross = Math.max(maxAcross, across);
    }
    expect(maxAcross).toBeCloseTo(radiusPx, 6);
    expect(-minAcross).toBeCloseTo(radiusPx, 6);
  });

  it('is deterministic yet returns a fresh array every call', () => {
    const recorded = paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)]);
    const first = buildStrokeBand(recorded, SIZE).polygonPx;
    const second = buildStrokeBand(recorded, SIZE).polygonPx;
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
  });

  it('decimates a 1000-point stroke to the shared budget and keeps every vertex finite', () => {
    const points: ReturnType<typeof point>[] = [];
    for (let index = 0; index < 1000; index += 1) {
      points.push(point(0.1 + (index / 999) * 0.8, 0.5, (index % 10) / 10));
    }
    const polygon = buildStrokeBand(paintStroke('brush', points), SIZE).polygonPx;
    expect(polygon.length).toBeLessThanOrEqual(
      MAX_POLYLINE_POINTS * 2 + (CAP_SEGMENTS - 1) * 2,
    );
    expect(polygon.length).toBeGreaterThan(2);
    for (const vertex of polygon) {
      expect(Number.isFinite(vertex.x)).toBe(true);
      expect(Number.isFinite(vertex.y)).toBe(true);
    }
  });

  it('never emits NaN when some recorded samples are non-finite', () => {
    const points = [
      point(0.2, 0.5),
      point(Number.NaN, 0.5),
      point(0.5, Number.POSITIVE_INFINITY),
      point(0.8, 0.5),
    ];
    const polygon = buildStrokeBand(paintStroke('brush', points), SIZE).polygonPx;
    expect(polygon.length).toBeGreaterThan(2);
    for (const vertex of polygon) {
      expect(Number.isFinite(vertex.x)).toBe(true);
      expect(Number.isFinite(vertex.y)).toBe(true);
    }
  });
});

describe('261101-mvg stroke band — zero stations on BOTH branches', () => {
  it('returns an empty polygon for a paint stroke with no points, without throwing', () => {
    expect(buildStrokeBand(paintStroke('brush', []), SIZE)).toEqual({ polygonPx: [] });
    expect(buildStrokeBand(paintStroke('blender', []), SIZE)).toEqual({ polygonPx: [] });
  });

  it('returns an empty polygon when every paint sample is non-finite, without throwing', () => {
    const nonFinite = [
      point(Number.NaN, Number.NaN),
      point(Number.POSITIVE_INFINITY, 0.5),
    ];
    expect(buildStrokeBand(paintStroke('water', nonFinite), SIZE)).toEqual({ polygonPx: [] });
  });

  it('keeps the 261029-eur early return on the lift path, hit radius included', () => {
    const emptyLift = liftStroke([]);
    expect(buildStrokeBand(emptyLift, SIZE)).toEqual({ polygonPx: [] });
    // The extraction preserved the early return: a hit radius survives it.
    expect(buildLiftRibbon(emptyLift, SIZE).polygonPx).toEqual([]);
    expect(buildLiftRibbon(emptyLift, SIZE).hitRadiusPx).toBe(MIN_STROKE_PAD_PX);
  });

  it('guards a non-finite or non-positive canvas size on both branches', () => {
    const recorded = paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)]);
    expect(buildStrokeBand(recorded, { width: 0, height: 600 })).toEqual({ polygonPx: [] });
    expect(buildStrokeBand(recorded, { width: Number.NaN, height: 600 }))
      .toEqual({ polygonPx: [] });
    expect(buildStrokeBand(liftStroke([point(0.2, 0.5), point(0.8, 0.5)]), {
      width: 1000,
      height: -1,
    })).toEqual({ polygonPx: [] });
  });
});

describe('261101-mvg stroke band — bounded cache', () => {
  it('caches paint polygons by (revision, width, height) and trims dropped ids', () => {
    const recorded = paintStroke('brush', [point(0.2, 0.5), point(0.8, 0.5)]);
    const first = buildStrokeBandCached(recorded, 7001, SIZE, 5);
    const again = buildStrokeBandCached(recorded, 7001, SIZE, 5);
    expect(again.polygonPx).toBe(first.polygonPx);
    // A revision bump invalidates the whole map: fresh but equal arrays.
    const nextRevision = buildStrokeBandCached(recorded, 7001, SIZE, 6);
    expect(nextRevision.polygonPx).not.toBe(first.polygonPx);
    expect(nextRevision.polygonPx).toEqual(first.polygonPx);
    // A size change invalidates it too (the stamp carries both extents).
    const resized = buildStrokeBandCached(recorded, 7001, { width: 1000, height: 600 }, 6);
    expect(resized.polygonPx).not.toBe(nextRevision.polygonPx);

    const kept = buildStrokeBandCached(recorded, 7002, SIZE, 6);
    trimStrokeBandCache([7002]);
    expect(buildStrokeBandCached(recorded, 7002, SIZE, 6).polygonPx).toBe(kept.polygonPx);
    trimStrokeBandCache([]);
    expect(buildStrokeBandCached(recorded, 7002, SIZE, 6).polygonPx).not.toBe(kept.polygonPx);
  });

  it('delegates the lift path to the ONE eraser cache (identity with buildLiftRibbonCached)', () => {
    const recorded = liftStroke([point(0.2, 0.5), point(0.8, 0.5)]);
    expect(buildStrokeBandCached(recorded, 7003, SIZE, 9).polygonPx).toBe(
      buildLiftRibbonCached(recorded, 7003, SIZE, 9).polygonPx,
    );
  });
});

// 62-03 (D-09): the recorded pressure predicate. Provenance is per stroke kind,
// never per painted/drawn: a PEN-painted stroke records real pressure in every
// sample; a MOUSE-painted stroke records the engine's -1 speed sentinel because
// the engine derives pressure from speed at replay. The record itself is the
// discriminator — D-02 forbids a persisted converted flag.
describe('62-03 D-09 — the recorded pressure profile predicate', () => {
  /**
   * The export is PLANNED (62-03 T3) but absent from HEAD, so it is resolved
   * dynamically: the RED run then fails behaviourally on the missing law
   * instead of failing at module load, which asserts nothing.
   */
  type PressurePredicate = (
    stroke: Pick<AquarelleStroke, 'points'>,
  ) => boolean;

  async function pressurePredicate(): Promise<PressurePredicate> {
    const module = (await import('./aquarelleStrokeBand')) as unknown as {
      readonly hasRecordedPressureProfile?: PressurePredicate;
    };
    const predicate = module.hasRecordedPressureProfile;
    if (predicate === undefined) {
      throw new Error('62-03 D-09: hasRecordedPressureProfile is not exported yet');
    }
    return predicate;
  }

  it('is true for a stroke carrying finite non-negative per-sample pressure', async () => {
    const hasRecordedPressureProfile = await pressurePredicate();
    expect(hasRecordedPressureProfile(paintStroke('blender', [point(0.2, 0.5, 0.2), point(0.8, 0.5, 0.9)]))).toBe(true);
    expect(hasRecordedPressureProfile(paintStroke('brush', [point(0.2, 0.5, 0.4), point(0.8, 0.5, 0.6)]))).toBe(true);
    // Zero is a recorded HEAVY-LIGHT profile too, not an absent one.
    expect(hasRecordedPressureProfile(paintStroke('water', [point(0.2, 0.5, 0), point(0.8, 0.5, 1)]))).toBe(true);
  });

  it('is true when even ONE sample carries a real pressure beside sentinels', async () => {
    const hasRecordedPressureProfile = await pressurePredicate();
    expect(
      hasRecordedPressureProfile(paintStroke('brush', [
        point(0.2, 0.5, -1),
        point(0.5, 0.5, 0.7),
        point(0.8, 0.5, -1),
      ])),
    ).toBe(true);
  });

  it('is false for the all-sentinel mouse profile — the one documented exception', async () => {
    const hasRecordedPressureProfile = await pressurePredicate();
    expect(
      hasRecordedPressureProfile(paintStroke('brush', [
        point(0.2, 0.5, -1),
        point(0.5, 0.5, -1),
        point(0.8, 0.5, -1),
      ])),
    ).toBe(false);
  });

  it('is false for an empty sample list and for a non-finite pressure', async () => {
    const hasRecordedPressureProfile = await pressurePredicate();
    expect(hasRecordedPressureProfile(paintStroke('brush', []))).toBe(false);
    expect(
      hasRecordedPressureProfile(paintStroke('brush', [
        point(0.2, 0.5, Number.NaN),
        point(0.8, 0.5, Number.POSITIVE_INFINITY),
      ])),
    ).toBe(false);
  });
});

// 261210-ptw — the band is the SAME footprint the engine stamps for a Solid
// Bristle stroke. `Engine.brushRadius` and `aquarelleFootprintFor` add the
// package's ONE dynamic-size law (`solidPressureRadius`, bristles.ts) on top
// of the base radius; the band must apply it the same way (growth BEFORE the
// water x1.3). The live tuning rides as a PARAMETER (this module stays
// signal-free), and the cache stamp learns it so a Pressure size change
// re-fits every displayed band instead of serving a stale polygon.
describe('261210-ptw — the band carries the live Solid Bristle Pressure size', () => {
  const SOLID = 'bristle-solid';
  const PRESSURE_SIZE = 200;

  function solidBrush(): Brush {
    return buildBrushForStroke(SOLID, { textureId: null, overrides: ROUND });
  }

  /** The exact closed-ring `d` the overlays build (identity join). */
  function ringOf(polygon: readonly CanvasPoint[]): string {
    return `M${polygon.map((vertex) => `${vertex.x},${vertex.y}`).join(' L')} Z`;
  }

  it('agrees with aquarelleFootprintFor at 12 decimals once the tuning is passed', () => {
    const brush = solidBrush();
    const engineSize = engineSizeOf();
    for (const tool of ['brush', 'water'] as const) {
      for (const pressure of [0.2, 0.5, 1]) {
        const footprint = aquarelleFootprintFor({
          tool,
          tipId: SOLID,
          textureId: null,
          toolOverrides: ROUND,
          size: 12,
          pressure,
          pressureSize: PRESSURE_SIZE,
          sizePressure: pressure,
          docHeight: SIZE.height,
          moveAngle: 0,
          tiltX: 0,
          tiltY: 0,
        });
        expect(
          paintRadiusDocFor(tool, brush, engineSize, pressure, PRESSURE_SIZE, SIZE.height),
          `${tool} at p=${pressure}`,
        ).toBeCloseTo(footprint.radiusDoc, 12);
        // Non-vacuous: without the tuning the shipped law is thinner.
        expect(footprint.radiusDoc).toBeGreaterThan(
          paintRadiusDocFor(tool, brush, engineSize, pressure),
        );
      }
    }
  });

  it('grows the radius linearly with the recorded pressure — 100 px at p=1, 40 px at p=0.4', () => {
    const brush = solidBrush();
    const engineSize = engineSizeOf();
    const grownAt = (pressure: number): number =>
      paintRadiusDocFor('brush', brush, engineSize, pressure, PRESSURE_SIZE, SIZE.height);
    expect(grownAt(1) - paintRadiusDocFor('brush', brush, engineSize, 1))
      .toBeCloseTo(0.1, 12);
    expect(grownAt(0.4) - paintRadiusDocFor('brush', brush, engineSize, 0.4))
      .toBeCloseTo(0.04, 12);
  });

  it('grows a straight bristle-solid band by 100 px at p=1 and 40 px at p=0.4', () => {
    const hardPoints = [point(0.2, 0.5, 1), point(0.8, 0.5, 1)];
    const hard = paintStroke('brush', hardPoints, ROUND, SOLID);
    const hardAcross = (pressureSize: number): number =>
      maxDistanceFromCenterline(
        buildStrokeBand(hard, SIZE, pressureSize).polygonPx,
        horizontalCenterline(hardPoints, SIZE),
      );
    expect(hardAcross(PRESSURE_SIZE) - hardAcross(0)).toBeCloseTo(100, 6);

    const softPoints = [point(0.2, 0.5, 0.4), point(0.8, 0.5, 0.4)];
    const soft = paintStroke('brush', softPoints, ROUND, SOLID);
    const softAcross = (pressureSize: number): number =>
      maxDistanceFromCenterline(
        buildStrokeBand(soft, SIZE, pressureSize).polygonPx,
        horizontalCenterline(softPoints, SIZE),
      );
    expect(softAcross(PRESSURE_SIZE) - softAcross(0)).toBeCloseTo(40, 6);
  });

  it('is the exact shipped law at Pressure size 0, the mouse sentinel and other responses', () => {
    const brush = solidBrush();
    const engineSize = engineSizeOf();
    for (const pressure of [0, 0.2, 0.5, 1]) {
      // 0 (default and explicit) is the shipped identity.
      expect(paintRadiusDocFor('brush', brush, engineSize, pressure, 0, SIZE.height))
        .toBe(paintRadiusDocFor('brush', brush, engineSize, pressure));
      expect(paintRadiusDocFor('water', brush, engineSize, pressure, 0, SIZE.height))
        .toBe(paintRadiusDocFor('water', brush, engineSize, pressure));
    }
    // The -1 speed sentinel reads as 0 on BOTH sides: a mouse adds nothing.
    expect(paintRadiusDocFor('brush', brush, engineSize, -1, PRESSURE_SIZE, SIZE.height))
      .toBe(paintRadiusDocFor('brush', brush, engineSize, -1, 0, SIZE.height));
    // quick 261225-hvk: the blender follows the default brush arm (its pen
    // branch is retired) — the round watercolor response adds no dynamic-size
    // term at Pressure size 500.
    const blenderBrush = roundBrush();
    expect(paintRadiusDocFor('blender', blenderBrush, engineSize, 0.6, 500, SIZE.height))
      .toBe(paintRadiusDocFor('blender', blenderBrush, engineSize, 0.6));
    // Every watercolor response adds exactly 0.
    for (const id of ['round']) {
      const otherTip = buildBrushForStroke(id, { textureId: null, overrides: ROUND });
      expect(paintRadiusDocFor('brush', otherTip, engineSize, 0.6, 500, SIZE.height))
        .toBe(paintRadiusDocFor('brush', otherTip, engineSize, 0.6));
    }
    // quick 261221-kwj: Gouache (bristle-round) reads the same package law —
    // quick 261224-j3y: its base is pressure-invariant (pressureTaperFactor →
    // size[1]), so the px addition is the ONLY pressure-size term.
    const gouache = buildBrushForStroke('bristle-round', { textureId: null, overrides: ROUND });
    expect(
      paintRadiusDocFor('brush', gouache, engineSize, 0.6, 500, SIZE.height) -
        paintRadiusDocFor('brush', gouache, engineSize, 0.6),
    ).toBeCloseTo((500 * 0.6) / (2 * SIZE.height), 12);
  });

  it('the base of every Medium surface response is pressure-invariant — diameter(p) = brushPx + maxPx·p', () => {
    const engineSize = engineSizeOf();
    for (const id of ['bristle-round', 'bristle-chalk']) {
      const brush = buildBrushForStroke(id, { textureId: null, overrides: ROUND });
      const base = paintRadiusDocFor('brush', brush, engineSize, 1, 0, SIZE.height);
      for (const pressure of [0, 0.2, 0.5]) {
        expect(
          paintRadiusDocFor('brush', brush, engineSize, pressure, 0, SIZE.height),
          `${id} base at p=${pressure}`,
        ).toBeCloseTo(base, 12);
      }
      expect(
        paintRadiusDocFor('brush', brush, engineSize, 0.4, 300, SIZE.height) -
          paintRadiusDocFor('brush', brush, engineSize, 0.4, 0, SIZE.height),
        `${id} growth at p=0.4`,
      ).toBeCloseTo((300 * 0.4) / (2 * SIZE.height), 12);
      expect(
        paintRadiusDocFor('brush', brush, engineSize, 1, 300, SIZE.height) -
          paintRadiusDocFor('brush', brush, engineSize, 1, 0, SIZE.height),
        `${id} growth at p=1`,
      ).toBeCloseTo(300 / (2 * SIZE.height), 12);
      // Footprint agreement: the cursor ring and the band read the same law.
      for (const pressure of [0.2, 0.5, 1]) {
        const footprint = aquarelleFootprintFor({
          tool: 'brush',
          tipId: id,
          textureId: null,
          toolOverrides: ROUND,
          size: 12,
          pressure,
          pressureSize: 300,
          sizePressure: pressure,
          docHeight: SIZE.height,
          moveAngle: 0,
          tiltX: 0,
          tiltY: 0,
        });
        expect(
          paintRadiusDocFor('brush', brush, engineSize, pressure, 300, SIZE.height),
          `${id} band = ring at p=${pressure}`,
        ).toBeCloseTo(footprint.radiusDoc, 12);
      }
    }
  });

  it('grows a straight Gouache (bristle-round) band by 250 px at p=1 with Pressure size 500', () => {
    const hardPoints = [point(0.2, 0.5, 1), point(0.8, 0.5, 1)];
    const gouache = paintStroke('brush', hardPoints, ROUND, 'bristle-round');
    const across = (pressureSize: number): number =>
      maxDistanceFromCenterline(
        buildStrokeBand(gouache, SIZE, pressureSize).polygonPx,
        horizontalCenterline(hardPoints, SIZE),
      );
    expect(across(500) - across(0)).toBeCloseTo(250, 6);
  });

  it('keeps mouse, blender, round and lift geometry byte-identical with a live tuning', () => {
    // A mouse bristle-solid stroke (all -1) never grows.
    const mousePoints = [point(0.2, 0.5, -1), point(0.8, 0.5, -1)];
    const mouse = paintStroke('brush', mousePoints, ROUND, SOLID);
    expect(ringOf(buildStrokeBand(mouse, SIZE, PRESSURE_SIZE).polygonPx))
      .toBe(ringOf(buildStrokeBand(mouse, SIZE).polygonPx));
    // A non-bristle response is untouched by the tuning.
    const roundPoints = [point(0.2, 0.5, 0.6), point(0.8, 0.5, 0.6)];
    const round = paintStroke('brush', roundPoints);
    expect(ringOf(buildStrokeBand(round, SIZE, 500).polygonPx))
      .toBe(ringOf(buildStrokeBand(round, SIZE).polygonPx));
    // A blender stroke with the round response follows the same law.
    const blender = paintStroke('blender', [point(0.2, 0.5, 0.6), point(0.8, 0.5, 0.6)]);
    expect(ringOf(buildStrokeBand(blender, SIZE, 500).polygonPx))
      .toBe(ringOf(buildStrokeBand(blender, SIZE).polygonPx));
    // The Eraser delegates to the 261029-eur ribbon, tuning or not.
    const lift = liftStroke([point(0.2, 0.4, 0.6, 18, 5), point(0.8, 0.6, 0.6, 18, 5)]);
    const tunedLift = buildStrokeBand(lift, SIZE, 500);
    const ribbon = buildLiftRibbon(lift, SIZE);
    expect(tunedLift.polygonPx).toHaveLength(ribbon.polygonPx.length);
    for (let index = 0; index < ribbon.polygonPx.length; index += 1) {
      expect(tunedLift.polygonPx[index]!.x).toBe(ribbon.polygonPx[index]!.x);
      expect(tunedLift.polygonPx[index]!.y).toBe(ribbon.polygonPx[index]!.y);
    }
  });

  it('re-fits the cached band when Pressure size changes (the stamp carries the tuning)', () => {
    const points = [point(0.2, 0.5, 1), point(0.8, 0.5, 1)];
    const recorded = paintStroke('brush', points, ROUND, SOLID);
    const grown = buildStrokeBandCached(recorded, 7201, SIZE, 5, PRESSURE_SIZE);
    expect(buildStrokeBandCached(recorded, 7201, SIZE, 5, PRESSURE_SIZE).polygonPx)
      .toBe(grown.polygonPx);
    // 200 → 0: the stamp changes, the map clears, the band re-fits small.
    const base = buildStrokeBandCached(recorded, 7201, SIZE, 5, 0);
    expect(base.polygonPx).not.toBe(grown.polygonPx);
    expect(base.polygonPx).toEqual(buildStrokeBand(recorded, SIZE).polygonPx);
    // 0 → 200: a fresh, re-fitted polygon equal to the tuned builder.
    const refit = buildStrokeBandCached(recorded, 7201, SIZE, 5, PRESSURE_SIZE);
    expect(refit.polygonPx).not.toBe(base.polygonPx);
    expect(refit.polygonPx).toEqual(
      buildStrokeBand(recorded, SIZE, PRESSURE_SIZE).polygonPx,
    );
    // Non-vacuous: the two tunings produce DIFFERENT polygons.
    expect(grown.polygonPx).not.toEqual(base.polygonPx);

    // The lift branch still delegates to the ONE eraser cache.
    const lift = liftStroke([point(0.2, 0.5), point(0.8, 0.5)]);
    expect(buildStrokeBandCached(lift, 7202, SIZE, 9, 500).polygonPx)
      .toBe(buildLiftRibbonCached(lift, 7202, SIZE, 9).polygonPx);
  });
});

// 261210-qvw — the band of a pressure-less pointer (mouse/trackpad) draws the
// width the ENGINE paints: such a record carries the -1 speed sentinel in every
// sample, and the engine derives pressure from the sample speed at replay
// (Engine.ts:3603/3644-3659). `replayMousePressure` mirrors that recurrence
// locally from the recorded 60 Hz ticks, so the preview hugs the stamped area
// instead of the brush minimum — a display-only law, no engine import.
describe('261210-qvw — the mouse simulated-pressure replay band', () => {
  const SENTINEL = -1;
  type RecordedPoint = ReturnType<typeof point>;
  interface ReplayStep {
    readonly simPressure: number;
    readonly speed: number;
  }
  type MousePressureReplay = (
    points: readonly RecordedPoint[],
    pointTicks: readonly number[] | undefined,
    aspect: number,
  ) => ReplayStep[] | null;

  /**
   * The export is PLANNED (261210-qvw T1) but absent from HEAD, so it is
   * resolved dynamically (precedent: the 62-03 predicate above): the RED run
   * then fails behaviourally on the missing law instead of at module load.
   */
  async function mousePressureReplay(): Promise<MousePressureReplay> {
    const module = (await import('./aquarelleStrokeBand')) as unknown as {
      readonly replayMousePressure?: MousePressureReplay;
    };
    const replay = module.replayMousePressure;
    if (replay === undefined) {
      throw new Error('261210-qvw: replayMousePressure is not exported yet');
    }
    return replay;
  }

  function withTicks(stroke: Recorded, pointTicks: readonly number[]): Recorded {
    return { ...stroke, pointTicks };
  }

  /** A sentinel brush stroke; `pointTicks` stays absent unless given. */
  function mouseStroke(
    points: RecordedPoint[],
    pointTicks?: readonly number[],
    brushId = 'round',
  ): Recorded {
    const recorded = paintStroke('brush', points, ROUND, brushId);
    return pointTicks === undefined ? recorded : withTicks(recorded, pointTicks);
  }

  /** A straight y = 0.5 sentinel line; one sample per tick, `stepPerTick` in doc heights. */
  function mouseLine(
    count: number,
    stepPerTick: number,
  ): { points: RecordedPoint[]; ticks: number[] } {
    const points: RecordedPoint[] = [];
    for (let index = 0; index < count; index += 1) {
      points.push(point(0.1 + index * stepPerTick, 0.5, SENTINEL));
    }
    return { points, ticks: points.map((_, index) => index) };
  }

  /** The exact closed-ring `d` the overlays build (identity join). */
  function ringOf(polygon: readonly CanvasPoint[]): string {
    return `M${polygon.map((vertex) => `${vertex.x},${vertex.y}`).join(' L')} Z`;
  }

  /** buildStrokeBand's own law: paintRadiusDocFor × the engine speed-thin clamp × height. */
  function engineHalfWidthPx(brush: Brush, simPressure: number, speed: number): number {
    return (
      paintRadiusDocFor('brush', brush, engineSizeOf(), simPressure, 0, SIZE.height)
      * Math.min(1, Math.max(0.4, 1 - speed * brush.speedThin))
      * SIZE.height
    );
  }

  it('replays the engine fixed point on straight constant-speed lines', async () => {
    const replay = await mousePressureReplay();
    // v = 1 doc height/s (1/60 per tick). 2400 samples (40 s): the plan's
    // 1200-sample line leaves a 5.1e-7 simPressure residual — over the 5e-7
    // tolerance of the 6-decimal pin below; 2400 converges it below 1e-11.
    // Same fixed point, same law.
    const fast = mouseLine(2400, 1 / 60);
    const fastSteps = replay(fast.points, fast.ticks, 1);
    expect(fastSteps).not.toBeNull();
    const fastLast = fastSteps![fastSteps!.length - 1]!;
    // target = clamp(1.05 - 1 * 0.1, 0.9, 1) = 0.95
    expect(fastLast.speed).toBeCloseTo(1, 4);
    expect(fastLast.simPressure).toBeCloseTo(0.95, 6);

    // v = 0.1 doc height/s: target = clamp(1.04, 0.9, 1) = 1, the upper clamp.
    const slow = mouseLine(1200, 1 / 600);
    const slowSteps = replay(slow.points, slow.ticks, 1);
    expect(slowSteps).not.toBeNull();
    const slowLast = slowSteps![slowSteps!.length - 1]!;
    expect(slowLast.speed).toBeCloseTo(0.1, 4);
    expect(slowLast.simPressure).toBeCloseTo(1, 6);
  });

  it('starts from the engine initials: the first step is pressure 0.45 at speed 0', async () => {
    const replay = await mousePressureReplay();
    const steps = replay(
      [point(0.2, 0.5, SENTINEL), point(0.3, 0.5, SENTINEL)],
      [0, 1],
      1,
    );
    expect(steps).not.toBeNull();
    expect(steps![0]).toEqual({ simPressure: 0.45, speed: 0 });
  });

  it('returns null for every unusable time base, coordinate or aspect — never throws', async () => {
    const replay = await mousePressureReplay();
    const points = [
      point(0.2, 0.5, SENTINEL),
      point(0.5, 0.5, SENTINEL),
      point(0.8, 0.5, SENTINEL),
    ];
    expect(replay(points, undefined, 1)).toBeNull();
    expect(replay(points, [0, 1], 1)).toBeNull();
    expect(replay(points, [0, 2, 1], 1)).toBeNull();
    expect(replay(points, [-1, 0, 1], 1)).toBeNull();
    expect(replay(points, [0, Number.NaN, 2], 1)).toBeNull();
    expect(replay(points, [0, 1, Number.POSITIVE_INFINITY], 1)).toBeNull();
    expect(
      replay([point(0.2, 0.5, SENTINEL), point(Number.NaN, 0.5, SENTINEL)], [0, 1], 1),
    ).toBeNull();
    expect(replay(points, [0, 1, 2], Number.NaN)).toBeNull();
    expect(replay(points, [0, 1, 2], 0)).toBeNull();
    expect(replay(points, [0, 1, 2], -1)).toBeNull();
    // A zero tick delta is LEGITIMATE (several samples per tick): sdt = 1/60.
    expect(replay(points, [0, 0, 1], 1)).not.toBeNull();
  });

  it('keeps the shipped sentinel width when the time base is unusable', () => {
    const points = [
      point(0.2, 0.5, SENTINEL),
      point(0.5, 0.5, SENTINEL),
      point(0.8, 0.5, SENTINEL),
    ];
    const untimed = ringOf(buildStrokeBand(paintStroke('brush', points), SIZE).polygonPx);
    expect(ringOf(buildStrokeBand(mouseStroke(points, [0, 1]), SIZE).polygonPx)).toBe(untimed);
    expect(ringOf(buildStrokeBand(mouseStroke(points, [0, 2, 1]), SIZE).polygonPx)).toBe(untimed);
  });

  it('draws the replayed engine width along a fast mouse line (the ~4x sentinel defect)', async () => {
    const replay = await mousePressureReplay();
    // 64 samples, v = 60 * 0.8/63 ≈ 0.76 doc heights/s (under MAX_POLYLINE_POINTS,
    // so every replayed station is drawn).
    const line = mouseLine(64, 0.8 / 63);
    const recorded = mouseStroke(line.points, line.ticks);
    const bandMax = maxDistanceFromCenterline(
      buildStrokeBand(recorded, SIZE).polygonPx,
      horizontalCenterline(line.points, SIZE),
    );
    // The band is the ENVELOPE: the widest station of the replayed law.
    const steps = replay(line.points, line.ticks, 1)!;
    const expectedMax = Math.max(
      ...steps.map((step) => engineHalfWidthPx(roundBrush(), step.simPressure, step.speed)),
    );
    expect(bandMax).toBeCloseTo(expectedMax, 6);

    // The shipped sentinel law (no ticks) is the brush minimum; the replayed
    // band is more than 4x it — the defect this quick closes.
    const shippedMax = maxDistanceFromCenterline(
      buildStrokeBand(paintStroke('brush', line.points), SIZE).polygonPx,
      horizontalCenterline(line.points, SIZE),
    );
    expect(shippedMax).toBeCloseTo(engineHalfWidthPx(roundBrush(), 0, 0), 6);
    expect(bandMax).toBeGreaterThan(4 * shippedMax);
  });

  it('settles at the upper simulated-pressure clamp on a slow line — the exact engine width', () => {
    // v = 0.1 doc height/s → target = clamp(1.04, 0.9, 1) = 1 → sim → 1: a
    // closed-form pin of the composition law, independent of the replay helper.
    const line = mouseLine(481, 1 / 600);
    const bandMax = maxDistanceFromCenterline(
      buildStrokeBand(mouseStroke(line.points, line.ticks), SIZE).polygonPx,
      horizontalCenterline(line.points, SIZE),
    );
    expect(bandMax).toBeCloseTo(
      paintRadiusDocFor('brush', roundBrush(), engineSizeOf(), 1, 0, SIZE.height) * SIZE.height,
      6,
    );
  });

  it('applies the brush speed-thin factor to the replayed width (rigger)', async () => {
    const replay = await mousePressureReplay();
    const rigger = buildBrushForStroke('rigger', { textureId: null, overrides: ROUND });
    // 96 samples = the station budget: no decimation, so the envelope equals
    // the max over the replayed law exactly.
    const line = mouseLine(96, 1 / 600);
    const bandMax = maxDistanceFromCenterline(
      buildStrokeBand(mouseStroke(line.points, line.ticks, 'rigger'), SIZE).polygonPx,
      horizontalCenterline(line.points, SIZE),
    );
    const steps = replay(line.points, line.ticks, 1)!;
    const expectedMax = Math.max(
      ...steps.map((step) => engineHalfWidthPx(rigger, step.simPressure, step.speed)),
    );
    expect(bandMax).toBeCloseTo(expectedMax, 6);
    // Non-vacuous: the thin factor narrows the rigger band below its sim width.
    expect(bandMax).toBeLessThan(
      paintRadiusDocFor('brush', rigger, engineSizeOf(), 1, 0, SIZE.height) * SIZE.height,
    );
  });

  it('leaves blender, real-pressure, lift and untimed strokes byte-identical', () => {
    const blenderPoints = [point(0.2, 0.5, 0.6), point(0.5, 0.5, 0.4), point(0.8, 0.5, 0.9)];
    expect(
      ringOf(buildStrokeBand(withTicks(paintStroke('blender', blenderPoints), [0, 1, 2]), SIZE).polygonPx),
    ).toBe(ringOf(buildStrokeBand(paintStroke('blender', blenderPoints), SIZE).polygonPx));

    const realPoints = [point(0.2, 0.5, 0.4), point(0.5, 0.5, 0.6), point(0.8, 0.5, 0.5)];
    expect(
      ringOf(buildStrokeBand(withTicks(paintStroke('brush', realPoints), [0, 0, 1]), SIZE).polygonPx),
    ).toBe(ringOf(buildStrokeBand(paintStroke('brush', realPoints), SIZE).polygonPx));

    const lift = liftStroke([point(0.2, 0.4, 0.6, 18, 5), point(0.8, 0.6, 0.6, 18, 5)]);
    expect(ringOf(buildStrokeBand(withTicks(lift, [0, 1]), SIZE).polygonPx))
      .toBe(ringOf(buildStrokeBand(lift, SIZE).polygonPx));
  });

  it('never serves a stale width: a tick change rides the revision-keyed stamp', () => {
    const line = mouseLine(64, 0.8 / 63);
    const recorded = mouseStroke(line.points, line.ticks);
    const cached = buildStrokeBandCached(recorded, 7301, SIZE, 41);
    expect(cached.polygonPx).toEqual(buildStrokeBand(recorded, SIZE).polygonPx);

    // The same id with a slower time base (same samples) at a HIGHER revision
    // re-fits: the revision stamp covers pointTicks without a stamp edit.
    const slower = mouseStroke(line.points, line.ticks.map((tick) => tick * 10));
    const rebuilt = buildStrokeBandCached(slower, 7301, SIZE, 42);
    expect(rebuilt.polygonPx).toEqual(buildStrokeBand(slower, SIZE).polygonPx);
    expect(rebuilt.polygonPx).not.toEqual(cached.polygonPx);
  });
});

describe('261101-mvg stroke band — module purity', () => {
  it('imports neither Preact, signals nor the stateful footprint helper', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./aquarelleStrokeBand.ts', import.meta.url)),
      'utf8',
    );
    // Import-STATEMENT pins, not bare substrings: the header comment NAMES the
    // excluded modules, so a substring gate would be self-invalidating.
    expect(source).toContain("from './aquarelleLiftRibbon'");
    expect(source).toContain('buildLiftRibbon');
    expect(source).not.toMatch(/from\s+['"][^'"]*preact[^'"]*['"]/);
    expect(source).not.toMatch(/from\s+['"][^'"]*aquarelleFootprint[^'"]*['"]/);
  });
});
