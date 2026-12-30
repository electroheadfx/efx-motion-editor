// ============================================================
//  aquarelleFootprint — the numeric footprint law the ENGINE
//  uses, shared with the cursor (261028-k03c D6).
//
//  One law, three consumers: `Engine.radius` / `Engine.brushRadius`
//  (the live stamps), `collectLiftDabs`/`buildLiftCoverage` (the
//  punch) and `AquarelleBrushCursor` (this module's caller). The
//  numbers below mirror the engine so the outline drawn before a
//  stroke is exactly the area the stroke will cover. 261209-ndg:
//  the Solid Bristle dynamic-size addition is the SAME package export
//  the engine adds last (`solidPressureRadius`) — never a retyped
//  copy, so ring and stamp cannot drift; it reads REAL pen pressure
//  only (a mouse adds nothing).
//
//  quick 261209-q4m: the cursor's heading law lives here too — the
//  hover ring holds its direction on the SAME accumulated net-chord
//  window the stroke tip rides (advanceCursorHeading below, over the
//  package's one heading module), so a slow hand previews exactly
//  what the stroke will paint.
//
//  quick 261230-fum: `aquarellePressureRingFor` is the full-pressure
//  preview ring the cursor draws in 30% gray behind the white ring.
//
//  Preact-free, DOM-free: pure math plus a single-entry brush
//  cache so a pointer move never rebuilds a procedural tip.
// ============================================================

import {
  advanceTravelHeading,
  buildBrushForStroke,
  maskGeneration,
  pressureTaperFactor,
  solidPressureRadius,
  SURFACE_BRISTLE_RESPONSE_IDS,
  tipHeadingMinTravel,
  toEngineParams,
  type AquarelleTool,
  type AquarelleToolOverrides,
  type Brush,
  type TravelHeadingState,
} from '@efxlab/efx-watercolor';

/** The engine's footprint, in document heights. */
export interface AquarelleFootprint {
  /** Half the long axis, in document heights (Engine.radius). */
  radiusDoc: number;
  /** Short axis / long axis (1 = round). */
  aspect: number;
  /** Tip angle in the document frame (y up), radians — Engine.brushAngle. */
  angle: number;
  /** Draw a rounded rectangle instead of an ellipse. */
  rounded: boolean;
}

export interface AquarelleFootprintInput {
  tool: AquarelleTool;
  /** The RESPONSE id (never a texture id, quick-261115-oh9). */
  tipId: string | null;
  /** The texture (mask) id replacing the footprint; null keeps the response tip. */
  textureId: string | null;
  toolOverrides: AquarelleToolOverrides | null;
  /**
   * The ACTIVE tool's canonical size — the paint canonical
   * (`aquarelleParams.size`), or the lift canonical while Lift is active
   * (`aquarelleActiveCanonicalSize()`, quick 261116-inu). The two sizes are
   * independent state: the eraser's ring must never follow the paint slider.
   */
  size: number;
  pressure: number;
  /**
   * The Solid Bristle Pressure size row (Render tab, 261209-ndg), 0..500:
   * extra footprint DIAMETER in px at full pen pressure. Absent reads as 0 —
   * the shipped footprint. The ONE `solidPressureRadius` law applies it
   * (exactly 0 for every other response id), matching the engine.
   */
  pressureSize?: number;
  /** Real pen pressure for the dynamic-size law — 0 (mouse/trackpad) adds
   *  nothing. Never the simulated/speed pressure of the preset exponent. */
  sizePressure?: number;
  /** The working height in CSS px (aquarelleWorkingHeight) — the SAME H the
   *  engine divides by (`dh / dpr`) and the size controls display in. */
  docHeight?: number;
  /** Cursor movement direction in the document frame (y up), radians. */
  moveAngle: number;
  /** Live pointer tilt, degrees (PointerEvent.tiltX / tiltY). */
  tiltX: number;
  tiltY: number;
}

const DEG = Math.PI / 180;
/** Engine.updateCursor's hover pressure. */
const HOVER_PRESSURE = 0.4;
/** Engine.processInput's tilt threshold: a vertical pen says nothing. */
const TILT_THRESHOLD = 12;
/** Below this aspect the engine draws/skins a rounded rectangle. */
const ROUNDED_ASPECT = 0.6;

let cachedSignature: string | null = null;
let cachedBrush: Brush | null = null;
/** Engine `lastAngle`: random-rotation tips hold the last shaped angle. */
let lastShapedAngle = 0;

function overridesSignature(overrides: AquarelleToolOverrides | null): string {
  if (!overrides) return '';
  return [
    overrides.tip,
    overrides.aspect,
    overrides.rotation,
    overrides.sizeCurve,
    overrides.scatter,
    overrides.capacity,
    overrides.grain,
    overrides.wetRound,
  ].join(',');
}

/**
 * Single-entry cache keyed by the scalar (response, texture) signature (no
 * identity churn) PLUS the mask-registry generation (63-06 / G-2 / T-63-18):
 * a texture change, a mask replaced under an unchanged id, and a registry
 * reset all change the brush the engine would stamp — so the cache must
 * rebuild instead of reusing it.
 */
function brushFor(
  tipId: string | null,
  textureId: string | null,
  overrides: AquarelleToolOverrides | null,
): Brush {
  const signature = `${tipId ?? ''}|${textureId ?? ''}|${overridesSignature(overrides)}|g${maskGeneration()}`;
  if (!cachedBrush || cachedSignature !== signature) {
    cachedBrush = buildBrushForStroke(tipId ?? 'round', { textureId, overrides });
    cachedSignature = signature;
  }
  return cachedBrush;
}

/**
 * quick 261116-inu / Task 8: the resolved brush's full-pressure radius factor
 * (`Brush.size[1]`) — the engine's own number, read through the SAME
 * single-entry cache the cursor footprint uses. The px paint-size controls read
 * this on every render, so a render read must never rebuild a procedural tip.
 */
export function aquarelleFullPressureSizeFor(
  tipId: string | null,
  textureId: string | null,
  overrides: AquarelleToolOverrides | null,
): number {
  return brushFor(tipId, textureId, overrides).size[1];
}

/** Engine.sizeMult at scripting = false. */
function engineSizeMult(size: number): number {
  return Math.pow(3, ((toEngineParams({ size }).size ?? 0.5) - 0.5) * 2);
}

/** Engine.brushRadius at speed 0 (clamp(1 − 0·speedThin, 0.4, 1) = 1). */
function brushRadius(brush: Brush, pressure: number, sizeMult: number): number {
  // quick 261224-j3y: the ONE package taper law (Engine.brushRadius and
  // aquarelleStrokeBand import the same helper) — 1 for the eight Medium
  // surface responses, Math.pow(pressure, exponent) for the rest.
  const t = pressureTaperFactor(brush.id, pressure, brush.pressureSize);
  return (brush.size[0] + (brush.size[1] - brush.size[0]) * t) * sizeMult * 0.8;
}

/**
 * Engine.brushAngle for the cursor: fixed rotation follows the live pen tilt
 * azimuth above the threshold (replacing the preset angle), follow adds the
 * movement direction, random holds the last shaped angle (angleJitter is not
 * reproducible — declared approximation).
 */
function angleFor(brush: Brush, moveAngle: number, tiltX: number, tiltY: number): number {
  if (brush.rotation === 'follow') {
    const angle = moveAngle + brush.angle * DEG;
    lastShapedAngle = angle;
    return angle;
  }
  if (brush.rotation === 'random') return lastShapedAngle;
  const azimuth =
    Math.hypot(tiltX, tiltY) > TILT_THRESHOLD ? Math.atan2(-tiltY, tiltX) : null;
  const angle = azimuth ?? brush.angle * DEG;
  lastShapedAngle = angle;
  return angle;
}

/** The footprint the engine would use for the next dab at this pointer state. */
export function aquarelleFootprintFor(input: AquarelleFootprintInput): AquarelleFootprint {
  const sizeMult = engineSizeMult(input.size);
  // quick 261225-hvk: the Blender falls through to the brush footprint path
  // (the rail Pen's isotropic splat branch is retired with the tool).
  const brush = brushFor(input.tipId, input.textureId, input.toolOverrides);
  const angle = angleFor(brush, input.moveAngle, input.tiltX, input.tiltY);
  if (input.tool === 'lift') {
    return {
      radiusDoc: (0.012 + 0.03 * input.pressure) * sizeMult,
      aspect: brush.aspect,
      angle,
      rounded: brush.aspect < ROUNDED_ASPECT,
    };
  }
  // 261209-ndg (the artist's dynamic-size decision): the footprint GROWS with
  // real pen pressure — the additive px law, exactly like Engine.brushRadius.
  // quick 261221-kwj: the addition serves the eight Medium surface responses
  // (gate = SURFACE_BRISTLE_RESPONSE_IDS inside solidPressureRadius; Pen 1B,
  // watercolor and unknown ids add 0); a pressure-less pointer (mouse/trackpad)
  // adds 0, so the ring stays the base. quick 261224-j3y: the surface base is
  // pressure-invariant (pressureTaperFactor = 1), so the addition is the ONLY
  // pressure-size term — diameter(p) = brushPx + maxPx·p.
  const radius =
    brushRadius(brush, input.pressure, sizeMult) +
    solidPressureRadius(
      brush.id,
      input.pressureSize ?? 0,
      input.sizePressure ?? 0,
      input.docHeight ?? 0,
    );
  return {
    // Engine.radius('water'): brush · 1.3 · (1 + min(0, 2.5)·0.12).
    radiusDoc: input.tool === 'water' ? radius * 1.3 : radius,
    aspect: brush.aspect,
    angle,
    rounded: brush.aspect < ROUNDED_ASPECT,
  };
}

/**
 * quick 261230-fum: the pressure-size preview ring — the footprint the brush
 * paints at FULL pen pressure (Brush size + Max size). The gate is the top
 * bar's dual-band context (`PhysicsPaintTopBar.tsx` `surfaceBrushContext`:
 * active tool 'brush' + a Medium surface response tip — the same
 * `SURFACE_BRISTLE_RESPONSE_IDS`). The strict `>` makes Max size 0, an unknown
 * working height (docHeight 0 → growth 0) and a pen already at full pressure
 * (rings coincide) return null. The returned footprint is the SAME footprint
 * law's own numbers — aspect/angle/rounded/radius — never retyped constants.
 */
export function aquarellePressureRingFor(
  input: AquarelleFootprintInput,
  current: AquarelleFootprint,
): AquarelleFootprint | null {
  if (input.tool !== 'brush') return null;
  if (input.tipId === null || !SURFACE_BRISTLE_RESPONSE_IDS.has(input.tipId)) return null;
  const full = aquarelleFootprintFor({ ...input, pressure: 1, sizePressure: 1 });
  return full.radiusDoc > current.radiusDoc ? full : null;
}

/**
 * quick 261209-q4m: the cursor's stable heading — the SAME sample-geometry
 * window the stroke's tip frame rides (tipHeading.ts), so a slow hand that
 * spins the raw per-move direction holds the ring instead (preview = render).
 * The screen delta converts to the document frame (y up) and the gate is the
 * stamped footprint's own: the passed `radiusDoc` is the radius the ring
 * previews at, and `layerHeightPx` the working height the stroke's px scale
 * uses. Returns the new held angle when the window updated, null while it
 * holds; a non-finite move or a layer without height updates nothing.
 */
export function advanceCursorHeading(
  state: TravelHeadingState,
  dxPx: number,
  dyPx: number,
  layerHeightPx: number,
  radiusDoc: number,
): number | null {
  if (!Number.isFinite(dxPx) || !Number.isFinite(dyPx)) return null;
  if (!Number.isFinite(layerHeightPx) || layerHeightPx <= 0) return null;
  const minTravel = tipHeadingMinTravel(radiusDoc, layerHeightPx);
  const chord = advanceTravelHeading(state, dxPx / layerHeightPx, -dyPx / layerHeightPx, minTravel);
  return chord > 0 ? state.angle : null;
}

/**
 * The pressure the cursor previews at: the live pen pressure while the pen is
 * pressed, otherwise the engine's own 0.4 hover value.
 */
export function cursorPreviewPressure(
  pointerType: string,
  buttons: number,
  pressure: number,
): number {
  if (pointerType === 'pen' && buttons > 0 && Number.isFinite(pressure) && pressure > 0) {
    return Math.min(1, pressure);
  }
  return HOVER_PRESSURE;
}

/**
 * The REAL pen pressure the dynamic-size law reads (261209-ndg): the live
 * pressure while the pen is pressed, otherwise 0 — a mouse/trackpad has no
 * pen pressure, so the ring stays exactly the Size-set base.
 */
export function cursorSizePressure(
  pointerType: string,
  buttons: number,
  pressure: number,
): number {
  if (pointerType === 'pen' && buttons > 0 && Number.isFinite(pressure) && pressure > 0) {
    return Math.min(1, pressure);
  }
  return 0;
}

/**
 * Footprint in CSS px at the displayed layer height (Engine.updateCursor):
 * the long axis is floored at 4 px and the short axis at 3 px, exactly like
 * the engine's own hover ring, so a very small or flat tip stays visible.
 * Before the layer has a height the cursor is not renderable — 0 × 0.
 */
export function footprintCssSize(
  footprint: AquarelleFootprint,
  layerHeightCss: number,
): { width: number; height: number } {
  const layer = Number.isFinite(layerHeightCss) && layerHeightCss > 0 ? layerHeightCss : 0;
  if (layer === 0) return { width: 0, height: 0 };
  const width = Math.max(4, 2 * footprint.radiusDoc * layer);
  return { width, height: Math.max(3, width * footprint.aspect) };
}
