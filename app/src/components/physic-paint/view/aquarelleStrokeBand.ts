// ============================================================
//  aquarelleStrokeBand — the ONE preview footprint band for both
//  stroke kinds (quick 261101-mvg, "Preview stroke size").
//
//  REUSE CONTRACT: the next quick (Draft mode) must import THIS
//  module and never rebuild paint footprint geometry. The band is
//  the area a recorded stroke covers on canvas:
//
//    - an Eraser (`lift`) DELEGATES to the 261029-eur ribbon law
//      (`buildLiftRibbon` / its cache) — the erase footprint is
//      never re-derived here;
//    - every paint tool derives its radius from the SAME bake law
//      the engine stamps with: declared size (`toEngineParams`),
//      recorded tip aspect, per-point recorded pressure through
//      the brush's `pressureSize`, water x1.3 at speed 0, and the
//      isotropic pen splat. 261210-ptw: a Solid Bristle stroke also
//      adds the package's ONE dynamic-size term
//      (`solidPressureRadius`) on top of the base radius BEFORE the
//      water factor, exactly like `Engine.brushRadius` and the
//      cursor ring — the live Pressure size rides as a PARAMETER so
//      this module stays signal-free.
//
//  Both kinds share one geometry core (`buildSupportBandStations`
//  + `buildSupportBandPolygon` in `aquarelleLiftRibbon.ts`): the
//  normals, the aspect-corrected segment law, the decimation, the
//  support caps and the vertex budget are literally the same code,
//  so the two previews cannot drift apart.
//
//  PURITY: no Preact, no signals, no DOM, no stateful engine
//  import. `aquarelleFootprint.ts` (the engine/cursor footprint
//  helper) is deliberately NOT imported — it carries module state
//  (`cachedBrush`, `lastShapedAngle`) — but its numeric law is
//  reproduced in `paintRadiusDocFor` and pinned equal by test.
//
//  Frames: stations live in the doc-pixel frame
//  `{ x: uv.x * width, yUp: uv.y * height }`; the radius converts
//  as `r * height` on BOTH axes (isotropic length unit), and only
//  the final polygon flips to canvas px. Deriving normals in the
//  doc frame is what keeps the band off the mirror bug on a
//  non-square sheet.
//
//  Declared approximations (display-only): the recorded 60 Hz
//  samples are decimated to MAX_POLYLINE_POINTS, speed is 0 (the
//  engine's speed-thin factor is 1 — no speed term), a `random`
//  tip uses its preset angle and never RNG, and the raw segment
//  direction stands in for the engine's smoothed delta.
//
//  The only module state is a bounded, revision-keyed paint cache;
//  the Eraser keeps the ONE 261029-eur cache.
// ============================================================

import {
  buildBrushForStroke,
  solidPressureRadius,
  toEngineParams,
  type Brush,
  type Rotation,
} from '@efxlab/efx-watercolor';
import type { AquarelleStroke, AquarelleTool } from '@efxlab/efx-watercolor/payload';
import {
  buildLiftRibbon,
  buildLiftRibbonCached,
  buildSupportBandPolygon,
  buildSupportBandStations,
} from './aquarelleLiftRibbon';
import type { CanvasPoint, ScriptStrokeSize } from './scriptStrokeEdition';

const DEG = Math.PI / 180;

/** The drawn footprint of one recorded stroke, in canvas px. */
export interface StrokeBandGeometry {
  /** Closed-on-render polygon; the renderer appends Z. Empty = draw nothing. */
  readonly polygonPx: CanvasPoint[];
}

/** The recorded tip resolved into the band's support shape. */
export interface StrokeBandTip {
  readonly brush: Brush;
  readonly aspect: number;
  /** Tip axis angle in the doc frame (y up), radians. */
  readonly angle: number;
  readonly rotation: Rotation;
}

/**
 * The recorded tip of a paint stroke, resolved through the SAME
 * `buildBrushForStroke` call the bake and the punch use.
 *
 * A `pen` is an isotropic ink splat: `Engine` taps `splatInk`, which takes no
 * angle, and `aquarelleFootprintFor` reports `aspect: 1, angle: 0`. The
 * recorder, however, stores the SELECTED tip's overrides for pen too, so an
 * unforced band would draw an off-law ellipse for a pen stroke recorded with
 * a surviving asymmetric-tip response (e.g. `flat`). Force aspect 1 and
 * angle 0 here.
 */
export function paintTipForStroke(
  stroke: Pick<AquarelleStroke, 'tool' | 'brushId' | 'toolOverrides' | 'textureId'>,
): StrokeBandTip {
  // quick-261115-oh9: the recorded texture rides beside the response id, so
  // the band shows the exact footprint the bake would stamp.
  const brush = buildBrushForStroke(stroke.brushId || 'round', {
    textureId: stroke.textureId ?? null,
    overrides: stroke.toolOverrides,
  });
  if (stroke.tool === 'pen') {
    return { brush, aspect: 1, angle: 0, rotation: 'fixed' };
  }
  return {
    brush,
    aspect: brush.aspect,
    angle: brush.angle * DEG,
    rotation: brush.rotation,
  };
}

/**
 * The footprint radius in document heights for a paint tool at speed 0.
 * Mirrors `Engine.radius` / `Engine.brushRadius` (Engine.ts:1564-1587) and
 * `aquarelleFootprint.ts`'s `brushRadius`/`engineSizeMult` — that module is
 * stateful and is never imported here; this law is pinned EQUAL to it by
 * `aquarelleStrokeBand.test.ts`, so the drawn area and the stamped area cannot
 * drift.
 *
 * 261210-ptw: `pressureSize` (the Solid Bristle Pressure size row, 0..500)
 * and `docHeight` (the working height in CSS px) feed the package's ONE
 * dynamic-size law — `solidPressureRadius`, the same export
 * `Engine.brushRadius` (Engine.ts:3566-3589) and the cursor ring
 * (`aquarelleFootprint.ts:199-210`) add. The growth lands on the base radius
 * BEFORE the water x1.3, exactly like the engine. Both default to 0, the
 * fail-safe identity: every other response id and a missing height return 0,
 * so the shipped law is byte-identical.
 */
export function paintRadiusDocFor(
  // 261121-mtu: the payload union is five; 'lift' is handled by its own ribbon
  // before this law runs, and 'watercolor' paints the brush footprint by
  // construction (the same radius law as 'brush').
  tool: Exclude<AquarelleTool, 'lift'>,
  brush: Brush,
  engineSize: number,
  pressure: number,
  pressureSize = 0,
  docHeight = 0,
): number {
  const sizeMult = Math.pow(3, (engineSize - 0.5) * 2);
  // This clamped operand already implements the engine's pressure rule
  // (Engine.ts:3626): `q.p >= 0 ? clamp(q.p, 0, 1) : 0`. The mouse sentinel
  // -1 and non-finite values land on 0, so the dynamic-size term adds nothing
  // for a pressure-less pointer.
  const clamped = Number.isFinite(pressure) ? Math.min(1, Math.max(0, pressure)) : 0;
  if (tool === 'pen') {
    // splatInk: (0.0016 + 0.0042 p) * 1.12, isotropic.
    return (0.0016 + 0.0042 * clamped) * 1.12 * sizeMult;
  }
  const t = Math.pow(clamped, brush.pressureSize);
  // 261209-ndg / 261210-ptw: the Solid Bristle dynamic-size addition — the
  // ONE package law, never a retyped copy. It grows the diameter by
  // `pressureSize` px at full pressure, linearly below it (a mouse adds 0).
  const radius =
    (brush.size[0] + (brush.size[1] - brush.size[0]) * t) * sizeMult * 0.8
    + solidPressureRadius(brush.id, pressureSize, clamped, docHeight);
  // water: ×1.3 at speed 0 (the speed-thin factor is 1 while scripting).
  return tool === 'water' ? radius * 1.3 : radius;
}

/** The engine size the recorded params resolve to, with the bake's default. */
function engineSizeOf(params: Record<string, number>): number {
  const size = toEngineParams(params).size;
  return typeof size === 'number' && Number.isFinite(size) ? size : 0.5;
}

/**
 * The footprint band of one recorded stroke, in canvas px. Pure — same input,
 * same output; fresh arrays every call. The Eraser branch DELEGATES to the
 * 261029-eur ribbon; a stroke with zero valid stations returns an empty
 * polygon on BOTH branches and never throws.
 *
 * 261210-ptw: `pressureSize` (the live Solid Bristle tuning, 0..500) is a
 * parameter — the caller reads the signal in its own narrow leaf and passes
 * the value; this module stays signal-free. The default 0 is the shipped
 * identity.
 */
export function buildStrokeBand(
  stroke: Pick<
    AquarelleStroke,
    'tool' | 'points' | 'params' | 'brushId' | 'toolOverrides' | 'textureId'
  >,
  size: ScriptStrokeSize,
  pressureSize = 0,
): StrokeBandGeometry {
  if (
    !Number.isFinite(size.width)
    || !Number.isFinite(size.height)
    || size.width <= 0
    || size.height <= 0
  ) {
    return { polygonPx: [] };
  }
  if (stroke.tool === 'lift') {
    return { polygonPx: buildLiftRibbon(stroke, size).polygonPx };
  }
  const tool = stroke.tool;
  const engineSize = engineSizeOf(stroke.params);
  const tip = paintTipForStroke(stroke);
  const stations = buildSupportBandStations(
    stroke,
    tip,
    size,
    (point) => paintRadiusDocFor(
      tool,
      tip.brush,
      engineSize,
      point.p,
      pressureSize,
      size.height,
    ) * size.height,
  );
  if (stations.length === 0) return { polygonPx: [] };
  return { polygonPx: buildSupportBandPolygon(stations, size.height, tip.aspect) };
}

/**
 * 62-03 (D-09): does this record carry a REAL per-sample pressure profile?
 *
 * Provenance is per stroke KIND, never per painted/drawn — and the recorded
 * samples themselves are the discriminator. D-02 forbids persisting a
 * "converted" flag, so the construction view must decide from the record:
 *
 *   - a PEN-painted stroke records real pressure in every sample, converted
 *     to `auto` anchors or not, so it always carries a profile;
 *   - a MOUSE-painted stroke records `VECTOR_PRESSURE_SENTINEL` (-1) in every
 *     sample because the engine derives its pressure from speed at replay
 *     (`engineAdapter.ts`). No per-sample pressure ever reaches the record,
 *     and D-07 has nothing to re-map. This is D-09's ONE documented
 *     exception: such a stroke keeps the shipped anchor-width envelope.
 *     Reproducing the engine's speed law here would import the engine into a
 *     view leaf, which T-61-31 forbids — and the anchor-width envelope loses
 *     no data and adds no document field.
 *
 * Total and fail-closed: true only when at least one sample's `p` is a finite
 * value at or above zero (0 is a real heavy-light reading, not an absence);
 * an empty, malformed or all-sentinel list is false.
 */
export function hasRecordedPressureProfile(
  stroke: Pick<AquarelleStroke, 'points'>,
): boolean {
  const points = stroke.points;
  if (!Array.isArray(points)) return false;
  for (const point of points) {
    const pressure = point.p;
    if (Number.isFinite(pressure) && pressure >= 0) return true;
  }
  return false;
}

interface StrokeBandCacheEntry {
  readonly stamp: string;
  readonly polygonPx: CanvasPoint[];
}

/**
 * The ONLY module state: a bounded, revision-keyed PAINT cache. Any stamp
 * change (`revision|width|height|textureId|pressureSize`) clears the whole map
 * before storing, so a frame navigation, a resize, a texture swap or a
 * Pressure size change can never serve a stale polygon;
 * `trimStrokeBandCache` drops ids the newest listing no longer contains
 * (T-261101-mvg-02). The Eraser keeps its own 261029-eur cache — exactly one
 * cache per kind.
 */
const strokeBandCache = new Map<number, StrokeBandCacheEntry>();

export function buildStrokeBandCached(
  stroke: Pick<
    AquarelleStroke,
    'tool' | 'points' | 'params' | 'brushId' | 'toolOverrides' | 'textureId'
  >,
  mutationId: number,
  size: ScriptStrokeSize,
  revision: number,
  pressureSize = 0,
): StrokeBandGeometry {
  if (stroke.tool === 'lift') {
    return {
      polygonPx: buildLiftRibbonCached(stroke, mutationId, size, revision).polygonPx,
    };
  }
  // quick-261115-oh9 (IN-01): the texture is part of the footprint, so it is
  // part of the stamp — same treatment as the footprint and chip caches.
  // 261210-ptw (T-261210-ptw-01): the live Pressure size re-fits the band, so
  // it joins the stamp too.
  const stamp = `${revision}|${size.width}|${size.height}|${stroke.textureId ?? ''}|${pressureSize}`;
  const cached = strokeBandCache.get(mutationId);
  if (cached && cached.stamp === stamp) return { polygonPx: cached.polygonPx };
  if (cached) strokeBandCache.clear();
  const built = buildStrokeBand(stroke, size, pressureSize);
  strokeBandCache.set(mutationId, { stamp, polygonPx: built.polygonPx });
  return built;
}

/** Drop every cached paint band whose id the newest listing no longer contains. */
export function trimStrokeBandCache(liveIds: Iterable<number>): void {
  const live = new Set(liveIds);
  for (const mutationId of [...strokeBandCache.keys()]) {
    if (!live.has(mutationId)) strokeBandCache.delete(mutationId);
  }
}
