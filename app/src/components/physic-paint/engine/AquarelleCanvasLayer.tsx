// ============================================================
//  AquarelleCanvasLayer — the Water color live surface on the
//  shared Studio canvas (56-11 / 56-12).
//
//  The simulation and display are the MIT Watercolor Playground
//  engine (vendored in @efxlab/efx-watercolor/playground). It owns
//  pointer input, the fluid/liquid physics, brush tips and the
//  paper composite — this component mounts it, keeps the tool +
//  param signals in sync, and records the stroke at stroke end.
//
//  RECORD (56-12 / quick 261116-rp): every raw pointer sample is kept in
//  document uv (y up) with its REAL 60 Hz tick offset — repeats and gaps
//  included — because the deposit is spacing along the raw path. Params are
//  the CANONICAL AQUA-04 globals (never the mapped 0..1 bag). Live and bake
//  both map through toEngineParams() so they cannot drift (A1/A2).
//
//  PHYSIC PAINT STUDIO modal only. Never the inline EFX Paint
//  editor, never p5.brush.
// ============================================================

import type { CSSProperties, JSX } from 'preact';
import { signal } from '@preact/signals';
import { useCallback, useRef } from 'preact/hooks';
import {
  aquarelleVisibleSettleTicks,
  buildBrushForStroke,
  DEFAULT_PAPER,
  engineToolForAquarelleTool,
  isAquarellePhotoEvent,
  isBristleResponseId,
  isDabBrushResponseId,
  isTexturedBristleResponse,
  maskGeneration,
  PAPERS,
  pigmentFromHex,
  strokeRandomForMutationId,
  toEngineParams,
  WatercolorEngine,
  type AquarellePayloadEvent,
  type PaperPreset,
  type SheetSnapshot,
} from '@efxlab/efx-watercolor';

// Dev-only HMR guard (quick 261213-tpo UAT): a mounted WatercolorEngine keeps
// the prototype it was constructed with, so a hot update of the watercolor
// package re-renders the UI with the NEW code while the canvas keeps painting
// with the OLD engine laws (the 2026-12-13 "Tip offset does nothing" report:
// the Paint-tab row existed — new code — but the canvas behaved like the
// engine it booted with). Editing the package now reloads the window instead;
// production builds have no `import.meta.hot`, so this block is dead there.
if (import.meta.hot) {
  import.meta.hot.accept(['@efxlab/efx-watercolor'], () => location.reload());
}
import type {
  AquarellePoint,
  AquarelleStroke,
  AquarelleTool,
  LightSettings,
  TravelHeadingState,
  VectorAnchor,
} from '@efxlab/efx-watercolor';
import {
  aquarelleActiveCanonicalSize,
  aquarelleActiveTipId,
  aquarelleActiveTool,
  aquarelleBrushForActiveTool,
  aquarelleParams,
  aquarellePhotoTips,
  aquarellePhotoTipsAvailable,
  aquarelleSelectedTipId,
  aquarelleSolidTuning,
  aquarelleStrokeParams,
  aquarelleStrokeTool,
  aquarelleStrokesRevision,
  aquarelleTipOffset,
  aquarelleWorkingHeight,
  clearAquarelleStrokeClone,
  getAquarelleLiveSampleColor,
  getAquarellePhotoEventsBefore,
  getAquarellePhotoPrintStrokesForFrame,
  getRecordedAquarellePhotoEvents,
  getRecordedAquarelleStrokeEntries,
  onAquarelleDry,
  registerAquarelleColorStopSink,
  registerAquarelleLivePigmentSink,
  registerAquarellePhotoTipSourceSink,
  snapshotAquarelleRecord,
} from '../view/aquarelleRecordState';
import { libraryRowFor } from '../../../stores/aquarelleBrushCatalog';
import { physicPaintStore, physicPaintVersion } from '../../../stores/physicPaintStore';
import { efxPaintVersion } from '../../../stores/efxPaintStore';
import { aquarelleColorMode, aquarelleDabBrushEnabled, aquarellePhotoRevealEnabled, aquarellePhotoRevealOpacity, aquarellePhotoSprayEnabled } from '../view/aquarelleAutoColor';
import { photoPrintBasePlacements, photoRevealFollowOpacityPercent, resolvePhotoReferencePlacementAt } from '../view/aquarellePhotoSource';
import { createAquarellePhotoBaseRaster } from '../roto/physicsPaintPhotoPlacementBake';
import { aquarelleSelectMode } from '../view/aquarelleStrokeSelection';
import { aquarellePickerActive } from '../view/aquarelleColorPicker';
import { frozenCacheVisible } from '../view/scriptStrokeEdition';
import { isFullyOpaqueRaster } from '../../../lib/rasterAlpha';
import { clearAquarelleWetPaint, setAquarelleHasWetPaint } from '../view/aquarelleWetPaintGate';
import type { ScriptStrokeTransform } from '../view/scriptStrokeEdition';
import { buildVectorStroke, type VectorPathCommit } from '../view/vectorPathHandles';
import { clearVectorDraft } from '../view/vectorPathSession';
import { AquarelleStrokeOverlay } from './AquarelleStrokeOverlay';
import { VectorPathOverlay } from './VectorPathOverlay';
import { createAquarelleEnginePort, type AquarelleEnginePort } from './aquarelleEnginePort';
import {
  advanceCursorHeading,
  aquarelleFootprintFor,
  aquarellePressureRingFor,
  cursorPreviewPressure,
  cursorSizePressure,
  footprintCssSize,
  type AquarelleFootprint,
  type AquarelleFootprintInput,
} from './aquarelleFootprint';
import { aquarelleSheetSignature, hasCacheableScript } from './aquarelleSheetSignature';
// debug-watercolor-loop-render-split (DEV ONLY): names the trigger that did or
// did not reach the Studio capture handler. Installs nothing in production.
import { recordAquarelleRenderSplitEvent } from '../performance/aquarelleRenderSplitCapture';

/** Host tick grid: a raw pointer sample's time is quantized onto it (quick 261116-rp). */
const HOST_TICK_HZ = 60;
const HOST_TICK_MS = 1000 / HOST_TICK_HZ;

/** Engine.ts FIX_DURATION (1.2s) — Dry bakes the wet pigment over this window. */
const FIX_SETTLE_MS = 1200;
/** The same window on the engine's 60 Hz tick grid — the settle tick-loop bound. */
const FIX_SETTLE_TICKS = Math.round(FIX_SETTLE_MS / HOST_TICK_MS);

// ============================================================
//  Footprint cursor (261028-k03c D6). Same dual-ring family as
//  engine-1's drawBrushCursor — dark under-stroke + white
//  over-stroke, crosshair fallback under 8 CSS px — but the ring
//  now shows the ENGINE's footprint law (aquarelleFootprint.ts):
//  the true radius for the active tool, the tip's aspect, and the
//  rotation the engine would use (including the live pen-tilt
//  azimuth for fixed-rotation tips). DOM refs + module variables
//  only — no state, no effect (efx-preact-reactivity).
// ============================================================

const CURSOR_CROSSHAIR_SIZE = 23;
/** quick 261230-fum: the pressure-size preview ring — 30% gray (0.3 × 255 = 77 = 0x4d). */
const CURSOR_PRESSURE_RING_STROKE = '#4d4d4d';
/** 261030-cnq: exported for the picker visor, which renders ABOVE the tracks
 *  group (outside its stacking context) at the same shell-relative point. */
export const cursorX = signal(-1);
export const cursorY = signal(-1);
export const cursorVisible = signal(false);
/**
 * 261028-k03c WR-01: the footprint inputs below (tilt, pressure, buttons,
 * pointer type, movement angle, layer height) are module variables, and an
 * EQUAL cursorX/cursorY write does not notify — a stationary pen whose
 * pressure or tilt changes would leave the ring stale. This version is bumped
 * compare-then-write only when one of those inputs actually changes; the
 * cursor component reads it so the ring re-renders without a pointer move.
 */
const cursorStateVersion = signal(0);
/** Displayed layer height in CSS px (Engine.updateCursor's view.h / dpr). */
let cursorLayerHeight = 0;
/** Previous pointer sample — the follow-rotation movement direction. */
let lastPointerX: number | null = null;
let lastPointerY: number | null = null;
let lastPointerMoveAngle = 0;
let lastPointerTiltX = 0;
let lastPointerTiltY = 0;
let lastPointerType = 'mouse';
let lastPointerButtons = 0;
let lastPointerPressure = 0;
/**
 * quick 261209-q4m: the ring's stable heading state — the SAME accumulated
 * net-chord window the stroke tip rides (`advanceCursorHeading`, over the
 * package's ONE heading module). A slow hand holds the ring's direction
 * instead of spinning it, so the hover preview equals the stroke (preview =
 * render). The gate reads the radius the ring is DRAWING at, stored from the
 * cursor component's own footprint.
 */
const cursorHeading: TravelHeadingState = { angle: Number.NaN, accX: 0, accY: 0 };
let cursorHeadingRadiusDoc = 0;

/**
 * Opaque-sheet law (2026-10-26): MODE.transparent is OPAQUE white where the
 * sheet holds no pigment. Under source-over (the new track law) a blank live
 * sheet would cover the cached base it sits over and read as bare paper. The
 * canvas renders transparent until the engine holds paint — opacity, not
 * visibility, so the canvas keeps owning the pointer (first stroke).
 * Written only on change by the rAF poll (efx-preact-reactivity).
 */
const aquarelleLivePaint = signal(false);

/**
 * LIVE OVER COMMITTED (2026-11-21): true while the live canvas is rendering
 * the WHOLE composite (committed sheet x the session's ink, through the
 * engine's coverage law) and the committed cached base must step aside.
 * The live canvas then shows the base itself, so keeping the cached base
 * underneath would count the same blue twice — a translucent yellow that
 * darkens the layer below (the artist's report). Display-only; the cached
 * base canvas stays mounted (no decode loss).
 */
export const aquarelleBaseCompositedLive = signal(false);

/**
 * LIVE-SEED (2026-11-21): true while the live sheet HOLDS the committed paint
 * as engine state (ink/fixed/cover/lastTouch), seeded by replaying the frame
 * script through the bake's own adapter feed path. The stroke's own touch pass
 * then re-wets the base exactly as the bake does — the pickup law needs the
 * base IN the sheet, not under it. While seeded: the underlay stays unbound
 * (the sheet carries the base itself), the cached base steps aside under the
 * same never-stack law, and the Studio's ordinary capture merges with a null
 * base (the exported sheet already contains it). Written only on change.
 */
export const aquarelleSheetSeeded = signal(false);

/**
 * 261030-cnq: the ring is MOUNTED by the canvas stack (a sibling of the
 * reference overlay), not by this layer — inside the isolated tracks group its
 * z-index is trapped below the photo overlay, so at high overlay opacity the
 * pointer disappeared behind the photo. The signals stay module-private here;
 * the export is only the component.
 */
export function AquarelleBrushCursor(): JSX.Element | null {
  // Select mode hides the paint-size ring — the stroke overlay owns the
  // pointer. Narrow leaf read.
  if (aquarelleSelectMode.value) return null;
  // 261030-cnq: the color picker replaces the ring with the Pipette visor.
  if (aquarellePickerActive.value) return null;
  const x = cursorX.value;
  const y = cursorY.value;
  const visible = cursorVisible.value;
  // WR-01: subscribe to stationary footprint-input changes (tilt/pressure/
  // pointer type/layer height), which no x/y write would notify.
  void cursorStateVersion.value;
  if (!visible || x < 0) return null;

  const tool = aquarelleActiveTool.value;
  // 261028-k03c D6: the ring IS the engine's footprint — the same radius law,
  // the same tip/aspect, the same rotation (including the live pen-tilt
  // azimuth for a fixed-rotation tip), scaled by the displayed layer height.
  // quick 261116-inu / Task 8: and the same ACTIVE canonical — with the split,
  // the eraser ring follows the lift size, never the paint slider.
  const selection = aquarelleBrushForActiveTool();
  const footprintInput: AquarelleFootprintInput = {
    tool,
    tipId: aquarelleActiveTipId(),
    textureId: selection.textureId,
    toolOverrides: selection.toolOverrides,
    size: aquarelleActiveCanonicalSize(),
    pressure: cursorPreviewPressure(lastPointerType, lastPointerButtons, lastPointerPressure),
    // 261209-ndg dynamic size: the ring mirrors the engine's additive law —
    // real pen pressure only (a mouse stays the Size-set base), at the SAME
    // working height the engine divides by (`dh / dpr`).
    pressureSize: aquarelleSolidTuning.value.pressureSize,
    sizePressure: cursorSizePressure(lastPointerType, lastPointerButtons, lastPointerPressure),
    docHeight: aquarelleWorkingHeight.value,
    moveAngle: lastPointerMoveAngle,
    tiltX: lastPointerTiltX,
    tiltY: lastPointerTiltY,
  };
  const footprint = aquarelleFootprintFor(footprintInput);
  // quick 261230-fum: the 30% gray pressure-size ring — null outside the
  // dual-band Brush context or when it would coincide with the white ring.
  const pressureRing = aquarellePressureRingFor(footprintInput, footprint);
  // quick 261209-q4m: the heading window's gate reads the radius the ring is
  // DRAWING at (this footprint's own). Plain module variable, compare-then-
  // write — no signal bump, so the ring's render cannot feed itself.
  if (cursorHeadingRadiusDoc !== footprint.radiusDoc) cursorHeadingRadiusDoc = footprint.radiusDoc;
  const { width, height } = footprintCssSize(footprint, cursorLayerHeight);
  const longAxis = Math.max(width, height);

  if (!(longAxis >= 8)) {
    // Crosshair fallback — a ring this small would be a dot.
    return (
      <>
        {pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null}
        <div
          class="aquarelle-brush-cursor"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${x - CURSOR_CROSSHAIR_SIZE / 2}px`,
            top: `${y - CURSOR_CROSSHAIR_SIZE / 2}px`,
            width: `${CURSOR_CROSSHAIR_SIZE}px`,
            height: `${CURSOR_CROSSHAIR_SIZE}px`,
            pointerEvents: 'none',
            zIndex: 50,
          }}
        >
          <svg width={CURSOR_CROSSHAIR_SIZE} height={CURSOR_CROSSHAIR_SIZE} viewBox={`0 0 ${CURSOR_CROSSHAIR_SIZE} ${CURSOR_CROSSHAIR_SIZE}`} style={{ overflow: 'visible', display: 'block' }}>
            <g stroke="#111111" strokeWidth={3} vectorEffect="non-scaling-stroke">
              <line x1={0} y1={11.5} x2={10} y2={11.5} />
              <line x1={13} y1={11.5} x2={23} y2={11.5} />
              <line x1={11.5} y1={0} x2={11.5} y2={10} />
              <line x1={11.5} y1={13} x2={11.5} y2={23} />
            </g>
            <g stroke="#ffffff" strokeWidth={1} vectorEffect="non-scaling-stroke">
              <line x1={0} y1={11.5} x2={10} y2={11.5} />
              <line x1={13} y1={11.5} x2={23} y2={11.5} />
              <line x1={11.5} y1={0} x2={11.5} y2={10} />
              <line x1={11.5} y1={13} x2={11.5} y2={23} />
            </g>
          </svg>
        </div>
      </>
    );
  }

  const inset = 1.5;
  const innerW = Math.max(0, width - inset * 2);
  const innerH = Math.max(0, height - inset * 2);
  // The shared footprint law already carries the engine's rounded flag
  // (aspect < ROUNDED_ASPECT) — never re-derive the threshold here.
  const rounded = footprint.rounded;
  return (
    <>
      {pressureRing ? <AquarellePressureRing x={x} y={y} footprint={pressureRing} /> : null}
      <div
        class="aquarelle-brush-cursor"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: `${x - width / 2}px`,
          top: `${y - height / 2}px`,
          width: `${width}px`,
          height: `${height}px`,
          pointerEvents: 'none',
          zIndex: 50,
          // Document space is y up, the screen y down: mirror Engine.updateCursor.
          transform: `rotate(${-footprint.angle}rad)`,
        }}
      >
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible', display: 'block' }}>
          {rounded ? (
            <>
              <rect x={inset} y={inset} width={innerW} height={innerH} rx={height * 0.4} fill="none" stroke="#111111" strokeWidth={3} vectorEffect="non-scaling-stroke" />
              <rect x={inset} y={inset} width={innerW} height={innerH} rx={height * 0.4} fill="none" stroke="#ffffff" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            </>
          ) : (
            <>
              <ellipse cx={width / 2} cy={height / 2} rx={innerW / 2} ry={innerH / 2} fill="none" stroke="#111111" strokeWidth={3} vectorEffect="non-scaling-stroke" />
              <ellipse cx={width / 2} cy={height / 2} rx={innerW / 2} ry={innerH / 2} fill="none" stroke="#ffffff" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            </>
          )}
        </svg>
      </div>
    </>
  );
}

/**
 * quick 261230-fum: the pressure-size preview ring — the full-pressure reach
 * (Brush size + Max size) drawn in 30% gray BEHIND the white brush-size ring.
 * Same centre/angle/shape law as the white ring (`footprint.rounded` comes
 * from the shared footprint law); skipped under the 8 px long-axis floor (a
 * dot would not read) while the crosshair covers the white ring there; a
 * single 30% gray stroke, no dark under-stroke.
 */
function AquarellePressureRing({
  x,
  y,
  footprint,
}: {
  x: number;
  y: number;
  footprint: AquarelleFootprint;
}): JSX.Element | null {
  const { width, height } = footprintCssSize(footprint, cursorLayerHeight);
  if (!(Math.max(width, height) >= 8)) return null;
  const inset = 1.5;
  const innerW = Math.max(0, width - inset * 2);
  const innerH = Math.max(0, height - inset * 2);
  return (
    <div
      class="aquarelle-brush-cursor aquarelle-brush-cursor-pressure"
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: `${x - width / 2}px`,
        top: `${y - height / 2}px`,
        width: `${width}px`,
        height: `${height}px`,
        pointerEvents: 'none',
        zIndex: 50,
        transform: `rotate(${-footprint.angle}rad)`,
      }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible', display: 'block' }}>
        {footprint.rounded ? (
          <rect x={inset} y={inset} width={innerW} height={innerH} rx={height * 0.4} fill="none" stroke={CURSOR_PRESSURE_RING_STROKE} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ) : (
          <ellipse cx={width / 2} cy={height / 2} rx={innerW / 2} ry={innerH / 2} fill="none" stroke={CURSOR_PRESSURE_RING_STROKE} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        )}
      </svg>
    </div>
  );
}

type RawSample = { x: number; y: number; p: number; tx: number; ty: number; t: number };

/**
 * quick 261116-rp: record EVERY raw pointer sample with its real 60 Hz tick
 * offset. The old linear 60 Hz resample kept the tick grid but flattened the
 * path between ticks — the engine deposits dabs by arc length, so a slow
 * stroke's between-tick tremor (the dabs the live sheet actually made) was
 * lost and every replay came out about twice as light. Ticks may repeat (a
 * fast pointer reports several samples inside one tick) and may skip (a
 * resting pointer); both are real and the bake feeds samples by their own
 * tick, so the raw path is the only faithful recording.
 */
function recordRawSamples(samples: readonly RawSample[]): {
  points: AquarellePoint[];
  pointTicks: number[];
} {
  if (samples.length === 0) return { points: [], pointTicks: [] };
  const start = samples[0]!.t;
  const points: AquarellePoint[] = [];
  const pointTicks: number[] = [];
  for (const sample of samples) {
    points.push({ x: sample.x, y: sample.y, p: sample.p, tx: sample.tx, ty: sample.ty, tw: 0 });
    pointTicks.push(Math.max(0, Math.round((sample.t - start) / HOST_TICK_MS)));
  }
  return { points, pointTicks };
}

function brushIdForSelection(): string {
  return aquarelleSelectedTipId.value ?? 'wc/round-medium';
}

/**
 * F3 (R2.3): the Studio paper id drives the aquarelle engine's DEPOSIT grain
 * (granulation / dry-brush tooth). The display paper stays the Studio fond
 * (paperPass) — never the vendor's own paper composite.
 * Exported in 261017-fz3 so the bake path (bakeAquarelleScript) can reuse the
 * same map — one source for studio-id → PaperPreset.
 */
export const STUDIO_PAPER_TO_PRESET: Readonly<Record<string, string>> = Object.freeze({
  'paper/cold-press': 'cold',
  'paper/hot-press': 'hot',
  'paper/rough': 'rough',
  'paper/khadi': 'khadi',
  'paper/washi': 'washi',
  'paper/laid': 'laid',
  'paper/canvas': 'canvas',
  'paper/toned-sand': 'toned',
  'paper/kraft': 'kraft',
  'paper/student': 'cellulose',
});

export function paperPresetForStudioId(studioId: string): PaperPreset {
  // Q5a: paper/real-1..3 have no procedural preset — fall back to cold.
  const presetId = STUDIO_PAPER_TO_PRESET[studioId] ?? 'cold';
  return PAPERS.find((p) => p.id === presetId) ?? DEFAULT_PAPER;
}

function toolForSelection(): AquarelleTool {
  return aquarelleActiveTool.value;
}

/**
 * quick-261115-oh9 / WR-02: the last mask-registry generation this layer
 * applied. The engine's GPU tip cache keys on ids, but a registry change can
 * replace the BYTES under an unchanged id — sweep the uploads once per
 * generation, exactly like the chip and footprint caches.
 */
let appliedMaskGeneration = -1;

function applyLiveConfig(
  engine: WatercolorEngine,
  getLight?: () => LightSettings | undefined,
  getPaperSeed?: () => number | undefined,
  getPaperFondAligned?: () => boolean,
  getPaperEmboss?: () => number,
): void {
  const generation = maskGeneration();
  if (generation !== appliedMaskGeneration) {
    appliedMaskGeneration = generation;
    engine.clearTipTextures();
  }
  // quick 261116-inu / Task 8: `toEngineParams(...).size` IS the lift footprint
  // carrier (Engine.radius('lift') reads `this.params.size` via sizeMult, never
  // the lift brush's size). Feed it the ACTIVE tool's canonical — the paint
  // canonical for paint strokes, the lift canonical while erasing — so the
  // live eraser cannot keep following the paint slider after the split.
  engine.setParams(
    toEngineParams({ ...aquarelleStrokeParams(), size: aquarelleActiveCanonicalSize() }),
  );
  // quick 261207-hnq (D-6): the Medium panel's Solid Bristle tuning, fed every
  // rAF tick like the params above. `setSolidTuning` is compare-then-write and
  // redraws only on a real change, so an unchanged bag costs ten numeric
  // comparisons per frame and nothing else.
  engine.setSolidTuning(aquarelleSolidTuning.value);
  // 261209-ndg dynamic size: the px scale the engine divides by — the SAME
  // working height the px size controls display, so the live growth and a
  // re-render agree (the bake adapter feeds its own document height).
  engine.setWorkingHeight(aquarelleWorkingHeight.value);
  // 261121-mtu: the payload union is five members, the engine's is four. The
  // explicit mapping (watercolor → brush) is the ONLY path a payload tool
  // takes into the engine — never a cast, so 'watercolor' can never reach a
  // `tool === 'brush'` engine branch as itself.
  engine.setTool(engineToolForAquarelleTool(aquarelleStrokeTool()));
  // 261028-k03c: the live brush is the SAME selection law the record uses
  // (`aquarelleBrushForActiveTool`), so a Lift stroke's live erase, its
  // recorded brushId and the bake can never disagree. `brushIdForSelection`
  // stays as the historical stroke-end fallback only.
  const selection = aquarelleBrushForActiveTool();
  // 261230-jsj / quick 261230-llr / quick 261230-suy: the photoTips bag gate —
  // Photo spray keeps its photo-availability law on the nine Medium bristle
  // responses (the eight surface + Pen 1B, `isBristleResponseId`); the Dab
  // brush is the independent session-only toggle, active in normal, auto or
  // photo colour mode (reveal+dab scatters the reveal print), and needs NO
  // photo (any Medium bristle or Watercolor response on a non-Lift tool binds
  // the bag). Mirrors the record snapshot gate in aquarelleRecordState.
  const colorMode = aquarelleColorMode();
  const sprayEnabledForSelection =
    colorMode === 'spray' &&
    aquarellePhotoTipsAvailable.value &&
    isBristleResponseId(selection.brushId);
  const dabEnabledForSelection =
    aquarelleDabBrushEnabled.value &&
    (colorMode === 'normal' || colorMode === 'auto' || colorMode === 'photo') &&
    aquarelleActiveTool.value !== 'lift' &&
    isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value);
  engine.setBrush(buildBrushForStroke(selection.brushId, {
    // quick-261115-oh9: the live brush binds the same (response, texture)
    // pair the record stores. The eraser selection reports null here.
    textureId: selection.textureId,
    // quick 261116-inu: the library row supplies the default rotation for the
    // NEXT stroke; the live tip must preview the same orientation it stamps.
    textureRotation:
      selection.textureId !== null
        ? libraryRowFor(selection.textureId)?.textureRotation ?? 0
        : null,
    overrides: selection.toolOverrides,
    // quick 261203-h8x: the stroke-anchored tip law for a textured bristle
    // response (spike 008's anti-step). The predicate mirrors brushBridge's
    // own resolution (registered mask + bristle preset), so the live tip
    // previews exactly the law the record will replay.
    tipStrokeAnchored: isTexturedBristleResponse(
      selection.brushId,
      selection.textureId ?? null,
    ),
    // quick 261213-tpo: the live brush binds the SAME offset the record will
    // store. The bridge normaliser keeps the shipped 1 absent (no offset
    // permutation compiled), so a default session stays byte-identical.
    tipOffset: aquarelleTipOffset.value,
    // pressure-size-rerender (2026-12-21): the live brush binds the SAME
    // per-stroke Pressure size the record will store (the bridge attaches it
    // to the Solid family only). It is a brush setting for FUTURE strokes: the
    // engine reads a stroke's recorded value first, so already-painted strokes
    // keep their footprint and never need a re-bake.
    solidPressureSize: aquarelleSolidTuning.value.pressureSize,
    // 261229-fu7 / 261229-m9x / 261230-jsj / quick 261230-llr / quick
    // 261230-suy: Photo spray and Dab brush — the live brush binds the SAME
    // five-field bag the record snapshot gates (spray: the 9 Medium bristle
    // responses + photo availability; dab: the independent toggle ON in
    // normal/auto/photo mode, any Medium bristle or Watercolor response with
    // no photo required). Outside those gates → undefined keeps the default
    // path identical. applyLiveConfig runs every tick/poll — the peek-based
    // reads are safe here.
    photoTips: sprayEnabledForSelection || dabEnabledForSelection
      ? {
        count: aquarellePhotoTips.value.count,
        spread: aquarellePhotoTips.value.spread,
        sizeJitter: aquarellePhotoTips.value.sizeJitter,
        rotationJitter: aquarellePhotoTips.value.rotationJitter,
        opacityJitter: aquarellePhotoTips.value.opacityJitter,
      }
      : undefined,
  }));
  // 261230-jsj / quick 261230-llr: the dab brush carries its colour inline
  // (the press pushes the `() => null` tip-colour source) — only Photo spray
  // may print a photo sample, so the engine's Cmd-print marker arms on spray
  // alone (fail-closed; a dab never arms it).
  engine.setPhotoSprayArmed(sprayEnabledForSelection);
  // quick-261115-oh9: a pen's ERASER END lifts while the Brush tool — and its
  // textured brush — is bound. Bind the response's own untextured tip too, so
  // the live erase silhouette is the one the punch and the bake erase (the
  // record drops the texture on a lift for the same reason).
  engine.setLiftBrush(selection.textureId === null
    ? null
    : buildBrushForStroke(selection.brushId || 'filbert', {
      // IN-04: the punch resolves an empty response id to filbert
      // (`liftShapeForStroke`), so the live lift must not fall through to
      // `presetFor('')` → round.
      textureId: null,
      overrides: selection.toolOverrides,
    }));
  // 64-07 (MED-17): the layer document's emboss light is render state, read
  // live through the getter on every frame. Absent leaves the engine default
  // in force; `setLight` is compare-then-write (64-04), so an unchanged triple
  // costs three numeric comparisons and nothing else.
  const light = getLight?.();
  if (light) engine.setLight(light);
  // 64-21 (MED-02): the document's sheet seed, read live through the getter —
  // `setPaperSeed` is compare-then-write and never re-creates targets, so an
  // unchanged seed costs one comparison per frame.
  const paperSeed = getPaperSeed?.();
  if (paperSeed !== undefined) engine.setPaperSeed(paperSeed);
  // 261222-fhh UAT: the paper-fond alignment verdict — when the DOM fond under
  // the live sheet is this engine's own seeded sheet at t=1, the surface
  // display pre-compensates its transmittance so the screen multiply reaches
  // the Law 1 gPaper-gated image. Compare-then-write (redraw only on change).
  engine.setPaperFondAligned(getPaperFondAligned?.() ?? false);
  // quick 261222-tgt: the per-document "Paper emboss" setting (0..5, default 1)
  // is the paper-level emboss amplitude the surface shader reads per draw.
  // Compare-then-write in the engine (redraw only on change).
  engine.setPaperEmboss(getPaperEmboss?.() ?? 1);
}

export function AquarelleCanvasLayer(props: {
  width: number;
  height: number;
  color: string;
  /**
   * quick 261228-jgk: the paint layer id + project canvas width for the
   * reference-first photo base — the document `photoReference` track resolves
   * to a photo-base placement at the play frame through
   * `resolvePhotoReferencePlacementAt`. Optional; absent leaves the shipped
   * recorded-placement law in force.
   */
  layerId?: string | null;
  projectWidth?: number;
  /**
   * FRAME SCOPE: live getter for the Studio edit frame this sheet previews.
   * A getter (not a value prop) keeps the canvas-mount memo stable across
   * frame navigation while the rAF poll still sees the live frame.
   */
  getPlayFrame: () => number;
  /** F3: Studio paper id → the engine's deposit-grain preset (R2.3). */
  getPaperId: () => string;
  /**
   * F3 parity (261027 UAT round 9): the Studio paper's grain strength is the
   * engine's deposit-grain strength. The bake already applies it; leaving the
   * live sheet on the engine default made the live wash and its re-bake run on
   * different tooth and lose density after Move/Apply.
   */
  getPaperGrainStrength?: () => number;
  /**
   * 64-07 (MED-17): the paint-layer document's emboss light — a getter so the
   * per-frame applyLiveConfig reads the LIVE document without a second signal
   * and without invalidating the canvas-mount memo. Absent leaves the engine
   * default in force.
   */
  getLight?: () => LightSettings | undefined;
  /**
   * 64-21 (MED-02): the paint-layer document's sheet seed — a getter on the
   * same terms as `getLight`, so the live sheet paints on the grain the
   * document records (or derives). Absent leaves the engine's own roll in
   * force.
   */
  getPaperSeed?: () => number | undefined;
  /**
   * 261222-fhh UAT: true iff the DOM fond under the live sheet IS this
   * engine's own seeded paperSheet at texture coefficient 1 (same procedural
   * paper, aspect-equal project/working canvas, grainScale 1, defined seed).
   * A getter on the `getPaperSeed` terms — read live by applyLiveConfig.
   */
  getPaperFondAligned?: () => boolean;
  /**
   * quick 261222-tgt: the paint-layer document's "Paper emboss" setting (0..5,
   * default 1) — a getter on the `getPaperSeed` terms, bound per draw through
   * Engine.setPaperEmboss. Absent leaves the engine default (1) in force.
   */
  getPaperEmboss?: () => number;
  disabled?: boolean;
  onStrokeEnd?: (stroke: AquarelleStroke) => void;
  /**
   * LIVE-SEED PARITY (post-UAT 2026-11-21): the capture-phase pointerdown that
   * precedes the engine's own canvas handler asks the Studio for this stroke's
   * mutation id, then seeds the engine with the exact per-stroke key the
   * re-bake's configure() derives from it. A move/edit re-bake then reproduces
   * the live texture instead of re-rolling it. Null keeps the engine's stream.
   */
  onStrokeWillStart?: () => number | null;
  /**
   * 261028-k03 D3/D2: every Lift refusal (Script OFF with a script, group
   * frame, unknown pre-script base, no displayable paint) is decided by the
   * Studio's preflight and applied HERE, in the capture phase — before the
   * engine's own canvas pointerdown. The stroke-end check would already have
   * erased the live sheet and recorded the event. `getLiftBlocked` returns
   * the refusal copy, or null to proceed.
   */
  getLiftBlocked?: () => string | null;
  onLiftBlocked?: (message: string) => void;
  /**
   * 261028-k03b: every Lift dab the ENGINE applied, in document uv (y up) with
   * the footprint radius in document heights and the effective erase amount.
   * The Studio previews the same dab on the cached base so a lift on a cooked
   * frame erases while the user draws. Only lift strokes emit.
   * 261028-k03c: `angle` (radians, y up — the engine's uAxis) rides along so
   * the preview reproduces the erased tip shape; this layer forwards it
   * unchanged and never re-derives it.
   */
  onLiftDab?: (x: number, y: number, r: number, amount: number, angle: number) => void;
  /**
   * PLAY FIDELITY (play-vs-paint): the sheet went to sleep and the last
   * recorded stroke diffused for `ticks` host-grid ticks since it ended.
   * The record path stamps that measured window as the stroke's cuisson so
   * a replay cooks it exactly as long as the live paint did.
   */
  onStrokeSettled?: (stroke: AquarelleStroke, ticks: number) => void;
  /**
   * CACHE WRITE seam (56-12): invoked when the composited sheet must land in
   * the WebP cache — at stroke end and once Dry has settled. The snapshot
   * factory is resolved later by captureLivePixels (52.1 deferred-copy law).
   */
  onCaptureFrame?: (playFrame: number, snapshot: () => HTMLCanvasElement | null, captureTrackId?: string) => void;
  /**
   * NAV FLUSH (paint-cache-empty-frame-on-key): registers a synchronous
   * flush-capture the Studio navigation calls BEFORE flushLivePixels. The rAF
   * poll's frame-leave capture runs one rAF AFTER scheduleRotoStartFramePropagation,
   * which is AFTER the navigation flush has drained — the late capture then sits
   * in CAPTURE_PRODUCE_QUIET_MS and the return-to-key read shows the pre-capture
   * cache (the intermittent empty frame). Mirrors onNativePenInputReady.
   */
  onFlushCaptureReady?: (flushCapture: ((captureTrackId?: string) => void) | null) => void;
  /**
   * SAVE-PATH seam (261026-nvq): registers the current edit frame's composited
   * sheet factory — the SAME `snapshot` closure the cache capture resolves,
   * never a second readback. The sheet is MODE.transparent OPAQUE
   * transmittance (white = no pigment), so a consumer must multiply it over
   * its background. Null on cleanup; mirrors onFlushCaptureReady.
   */
  onSnapshotReady?: (snapshot: (() => HTMLCanvasElement | null) | null) => void;
  /**
   * CACHE MERGE BASE (aquarelle-cache-lost-on-return): a new sheet session
   * begins when the edit frame changes and the engine is cleared. The next
   * session's first capture must re-read the cache as its multiply base — a
   * base pinned before the previous session's commit would drop that paint
   * when the new session's sheet is merged over it.
   */
  onSheetSessionEnd?: () => void;
  /**
   * Quick 261019-mj2 Task 3: registers a same-frame sheet reset. The Studio's
   * generated-cell self-promotion calls it synchronously before dispatching
   * the blank key, so the old generated display never leaks into the stroke.
   * Mirrors the frame-change branch minus the lastPlayFrame update.
   * 64-15: a reset is both halves again — the session bookkeeping AND the
   * pixel wipe. The split registration and the stroke-generation getter were
   * cover-only (the deferred-wipe seam) and retired with the punch
   * architecture.
   */
  onResetSheetReady?: (resetSheet: () => void) => void;
  /**
   * 2026-11-23: the layer hands out its SHEET-ADOPTION seam (null on unmount).
   * A re-render (Apply, a script edit, the artist's manual rebake) passes its
   * bake engine's EXACT sheet here; the live engine restores it, so painting
   * over the committed paint blends and picks up like a fresh bake — with no
   * stroke replay and no per-paint rebake.
   */
  onAdoptSheetReady?: (adopt: ((frame: number, sheet: SheetSnapshot) => boolean) | null) => void;
  /**
   * HOLD-WET (261123-pee): the explicit Dry's OWN outcome — `true` when the
   * engine OPENED a 'dry' step, not "the sheet was wet". The ledger mints one
   * entry per `true` (and one engine step), so a Dry on a painted-but-dry
   * sheet still records exactly one entry and a blank sheet records none.
   */
  onDryApplied?: (opened: boolean) => void;
  /**
   * 261022-pim / 261024-mz5: Alt+click on an outlined stroke (or the whole
   * selected set). The Studio deletes them from the recorded script and
   * re-bakes through the shared Apply path.
   */
  onDeleteStrokes?: (mutationIds: readonly number[]) => void;
  /**
   * 261022-tv1 / 261024-mz5: a committed drag release. The Studio translates
   * every recorded stroke of the selection + its timeline entry and re-bakes
   * through the shared Apply path.
   */
  onMoveStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;
  /**
   * 261130-qyg: a committed Alt+drag release. The Studio duplicates the
   * captured strokes born at the drag delta and re-bakes through the shared
   * Apply path. Forwarded RAW (never ref-wrapped): absence IS the capability
   * gate — without it the overlay keeps its shipped press-time Alt delete.
   */
  onDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;
  /**
   * 261024-mz5: a committed corner-scale / rotate release. The Studio
   * transforms every recorded stroke of the selection + its timeline entry in
   * UV space and re-bakes through the shared Apply path.
   */
  onTransformStrokes?: (mutationIds: readonly number[], transform: ScriptStrokeTransform) => void;
  /**
   * 61-10 (VEC-02): one completed path-edit gesture. The overlay asks for the
   * edit; the Studio owns the history entry and the refusal. The layer only
   * forwards the numeric id and the FULL next anchor list.
   */
  onEditVectorPath?: (mutationId: number, anchors: readonly VectorAnchor[]) => void;
  /**
   * ENGINE PORT (261027-klx Wave 3, Option A): the ONE narrow typed surface
   * Roto + the Studio may hold over the watercolor engine. Published once per
   * engine instance after construction; nulled on cleanup. Consumers must keep
   * this exact object — the Roto clipboard keys accepted-target lookups by
   * port identity, so a second port over the same engine reads null.
   */
  onEnginePortReady?: (port: AquarelleEnginePort | null) => void;
  /**
   * LIVE OVER COMMITTED (2026-11-21): the committed sheet this session's ink
   * paints over — the same URL the cached base layer displays. The engine
   * multiplies it under the live film (linear transmittance), so the first
   * render shows exactly what the capture merge will store and a re-bake
   * reproduces. Null when the frame has no committed paint.
   */
  underlayUrl?: string | null;
  /**
   * LIVE-SEED (2026-11-21): the committed frame script (the commit bake's own
   * event list, grid-normalised identically). Read once per seed; the layer
   * replays it into the live engine through the bake's adapter path so the
   * sheet holds the committed paint. Empty / null when the frame has none.
   * 2026-11-22: takes the FRAME so the layer can also read a frame it is
   * leaving (the sheet cache's signature) — a frame number is not identity,
   * so every cache restore is validated against it.
   */
  getSeedEvents?: (frame: number) => readonly AquarellePayloadEvent[] | null;
}) {
  const engineRef = useRef<WatercolorEngine | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const disabledRef = useRef(props.disabled ?? false);
  const colorRef = useRef(props.color ?? '#103c65');
  const widthRef = useRef(props.width);
  const heightRef = useRef(props.height);
  const layerIdRef = useRef(props.layerId ?? null);
  const projectWidthRef = useRef(props.projectWidth ?? 0);
  const getPlayFrameRef = useRef(props.getPlayFrame);
  const getPaperIdRef = useRef(props.getPaperId);
  const getPaperGrainStrengthRef = useRef(props.getPaperGrainStrength);
  const getLightRef = useRef(props.getLight);
  const getPaperSeedRef = useRef(props.getPaperSeed);
  const getPaperFondAlignedRef = useRef(props.getPaperFondAligned);
  const getPaperEmbossRef = useRef(props.getPaperEmboss);
  const onStrokeEndRef = useRef(props.onStrokeEnd);
  const onStrokeWillStartRef = useRef(props.onStrokeWillStart);
  const getLiftBlockedRef = useRef(props.getLiftBlocked);
  const onLiftBlockedRef = useRef(props.onLiftBlocked);
  const onLiftDabRef = useRef(props.onLiftDab);
  const onStrokeSettledRef = useRef(props.onStrokeSettled);
  const onCaptureFrameRef = useRef(props.onCaptureFrame);
  const onFlushCaptureReadyRef = useRef(props.onFlushCaptureReady);
  const onSnapshotReadyRef = useRef(props.onSnapshotReady);
  const onSheetSessionEndRef = useRef(props.onSheetSessionEnd);
  const onResetSheetReadyRef = useRef(props.onResetSheetReady);
  const onAdoptSheetReadyRef = useRef(props.onAdoptSheetReady);
  const onDryAppliedRef = useRef(props.onDryApplied);
  const onDeleteStrokesRef = useRef(props.onDeleteStrokes);
  const onMoveStrokesRef = useRef(props.onMoveStrokes);
  const onTransformStrokesRef = useRef(props.onTransformStrokes);
  const onEditVectorPathRef = useRef(props.onEditVectorPath);
  const onEnginePortReadyRef = useRef(props.onEnginePortReady);
  const underlayUrlRef = useRef<string | null>(props.underlayUrl ?? null);
  const getSeedEventsRef = useRef(props.getSeedEvents);
  disabledRef.current = props.disabled ?? false;
  colorRef.current = props.color ?? '#103c65';
  widthRef.current = props.width;
  heightRef.current = props.height;
  layerIdRef.current = props.layerId ?? null;
  projectWidthRef.current = props.projectWidth ?? 0;
  getPlayFrameRef.current = props.getPlayFrame;
  getPaperIdRef.current = props.getPaperId;
  getPaperGrainStrengthRef.current = props.getPaperGrainStrength;
  getLightRef.current = props.getLight;
  getPaperSeedRef.current = props.getPaperSeed;
  getPaperFondAlignedRef.current = props.getPaperFondAligned;
  getPaperEmbossRef.current = props.getPaperEmboss;
  onStrokeEndRef.current = props.onStrokeEnd;
  onStrokeWillStartRef.current = props.onStrokeWillStart;
  getLiftBlockedRef.current = props.getLiftBlocked;
  onLiftBlockedRef.current = props.onLiftBlocked;
  onLiftDabRef.current = props.onLiftDab;
  onStrokeSettledRef.current = props.onStrokeSettled;
  onCaptureFrameRef.current = props.onCaptureFrame;
  onFlushCaptureReadyRef.current = props.onFlushCaptureReady;
  onSnapshotReadyRef.current = props.onSnapshotReady;
  onSheetSessionEndRef.current = props.onSheetSessionEnd;
  onResetSheetReadyRef.current = props.onResetSheetReady;
  onAdoptSheetReadyRef.current = props.onAdoptSheetReady;
  onDryAppliedRef.current = props.onDryApplied;
  onDeleteStrokesRef.current = props.onDeleteStrokes;
  onMoveStrokesRef.current = props.onMoveStrokes;
  onTransformStrokesRef.current = props.onTransformStrokes;
  onEditVectorPathRef.current = props.onEditVectorPath;
  onEnginePortReadyRef.current = props.onEnginePortReady;
  underlayUrlRef.current = props.underlayUrl ?? null;
  getSeedEventsRef.current = props.getSeedEvents;

  // FRAME SCOPE: the sheet previews ONE edit frame. Changing frames must never
  // leak the previous frame's paint (the user saw the same paint on every
  // Studio frame). The cache owns the other frames. Detected in the rAF signal
  // poll below — never a useEffect (efx-preact-reactivity).
  const lastPlayFrameRef = useRef(props.getPlayFrame());

  // 61-09 (VEC-01 / VEC-07): the vector-half's commit seam. The overlay hands
  // ONE finished path; this assembles the complete stroke from the SAME
  // snapshot / selection expressions the hand-painted `onStrokeEnd` literal
  // below uses, then forwards it to the SAME `onStrokeEnd` seam — so a vector
  // stroke costs exactly one revision bump and gains no bake authority.
  const handleVectorCommit = useCallback((commit: VectorPathCommit) => {
    // A vector commit never allocates (no engine pointerdown). Clear any
    // pending clone an interrupted hand-drawn gesture left behind so it can
    // never be recorded as this vector stroke's textureId.
    clearAquarelleStrokeClone();
    const snap = snapshotAquarelleRecord();
    const stroke = buildVectorStroke(commit, {
      color: colorRef.current,
      params: { ...snap.params },
      brushId: snap.brushId || brushIdForSelection(),
      // quick-261115-oh9: the texture axis rides the same conditional-spread
      // law the stroke-end literal uses.
      ...(snap.textureId !== null ? { textureId: snap.textureId } : {}),
      // quick 261116-inu: the vector stroke records the same library-default
      // rotation the hand-painted literal records.
      ...(snap.textureRotation !== undefined
        ? { textureRotation: snap.textureRotation }
        : {}),
      // quick 261213-tpo: the vector-commit record carries the recorded
      // offset under the same gate as the hand-painted literal (the snapshot
      // already gated it on the surface response + value !== 1).
      ...(snap.tipOffset !== undefined && snap.tool !== 'lift'
        ? { tipOffset: snap.tipOffset }
        : {}),
      // pressure-size-rerender (2026-12-21): the vector-commit record carries
      // the recorded Pressure size under the same gate (the snapshot already
      // gated it on the Solid family + not lift).
      ...(snap.solidPressureSize !== undefined && snap.tool !== 'lift'
        ? { solidPressureSize: snap.solidPressureSize }
        : {}),
      toolOverrides: { ...snap.toolOverrides },
      // quick 261228-fmr: the vector commit records the snapshot's photo-print
      // tool — aquarelleStrokeTool(): the active tool when reveal is OFF
      // (neutral vector path byte-identical), 'photoPrint' when reveal is ON
      // and the active tool is not lift (lift never converted; the params are
      // the live bag, no overlay).
      tool: snap.tool,
      diffusionFrames: aquarelleVisibleSettleTicks(snap.params['dry'] ?? 50),
      timestamp: Date.now(),
      // FRAME SCOPE: anchored to the edit frame this sheet previews.
      playFrame: getPlayFrameRef.current(),
    });
    onStrokeEndRef.current?.(stroke);
  }, []);

  // Engine mount/unmount rides a Preact callback ref (efx-preact-reactivity:
  // no useEffect). A key change on width/height remounts the canvas element,
  // which re-runs this ref with null then the new node.
  const attachEngine = useCallback((canvas: HTMLCanvasElement | null) => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    engineRef.current = null;
    // ENGINE PORT: no live engine until the constructor below succeeds, so a
    // consumer must not be able to reach the previous (or a half-built) one.
    onEnginePortReadyRef.current?.(null);
    if (!canvas) return;

    // PLAY FIDELITY: the last recorded stroke awaiting its measured settle
    // window (stamped when the sheet sleeps or the frame changes).
    let pendingSettle: { stroke: AquarelleStroke; endedAt: number } | null = null;
    // HOLD-WET (261123-pee): `minTicks` floors the stamp at the commit
    // settle's cap, so the recorded cuisson is at or above the bake's own
    // `settleCap` and the re-bake reproduces the committed dry look. The
    // default is load-bearing: the app tsconfig is strict (`number |
    // undefined`), and a cast would ship Math.max(undefined, n) → NaN, which
    // `settleCapped` reads as false (the washed-out full settle).
    const stampPendingSettle = (minTicks = 0) => {
      const pending = pendingSettle;
      if (!pending) return;
      pendingSettle = null;
      const ticks = Math.max(minTicks, Math.round((performance.now() - pending.endedAt) / HOST_TICK_MS));
      onStrokeSettledRef.current?.(pending.stroke, ticks);
    };

    let painting = false;
    // quick 261227-ikj: the press colour pushed while no stroke is in flight,
    // the press base colour captured on the first sample, and the stops
    // recorded for the stroke in flight.
    let pendingPressColor: string | null = null;
    let strokeBaseColor: string | null = null;
    let strokeColorStops: { i: number; color: string }[] = [];
    // 261229-fu7: the per-tip photo colours recorded for the stroke in flight
    // (one strict lowercase #rrggbb per emitted tip, in emission order).
    let strokeTipColors: string[] = [];

    let engine: WatercolorEngine;
    try {
      engine = new WatercolorEngine(
        canvas,
        null,
        {
          onStrokeSample(sample) {
            if (!painting) {
              strokeBaseColor = pendingPressColor ?? colorRef.current;
              pendingPressColor = null;
            }
            painting = true;
            const sink = (engine as unknown as { __samples?: RawSample[] }).__samples;
            if (sink) sink.push(sample);
          },
          // quick 261227-ikj UAT round 2: the per-sample live pigment — the
          // move seam's blended colour for this coalesced pointer sample rides
          // the queued sample (`pig`), so the 261111-wd6 ramp interpolates
          // consecutive samples' colours (Re-sample 1 follows the pointer).
          onSamplePigment(event) {
            const hex = getAquarelleLiveSampleColor(event);
            return hex === null ? null : pigmentFromHex(hex);
          },
          // 261028-k03b: the exact dab the engine erased with — the cached
          // base preview punches the same numbers, so what the user sees
          // during the stroke is what the live pass applied.
          onLiftDab(x, y, r, amount, angle) {
            onLiftDabRef.current?.(x, y, r, amount, angle);
          },
          onStrokeEnd(tool, smoothRelief, photoFluid) {
            painting = false;
            const carrier = engine as unknown as { __samples?: RawSample[] };
            const raw = carrier.__samples ?? [];
            carrier.__samples = [];
            const stops = strokeColorStops;
            strokeColorStops = [];
            const tipColors = strokeTipColors;
            strokeTipColors = [];
            engine.setTipColorSource(null);
            const baseColor = strokeBaseColor;
            strokeBaseColor = null;
            pendingPressColor = null;
            const recorded = recordRawSamples(raw);
            if (recorded.points.length === 0) {
              // An interrupted gesture with no samples never reaches the
              // Studio's stroke-end clear; drop the pending clone here so a
              // later vector commit cannot record it.
              clearAquarelleStrokeClone();
              return;
            }
            const snap = snapshotAquarelleRecord();
            // 61-07 (D-14): the record-time mode resolves from the SAME brush
            // id this literal stores, so the stamp and the brushId can never
            // disagree about what the live stroke deposited.
            const recordedBrushId = snap.brushId || brushIdForSelection();
            // The ENGINE-resolved tool for THIS stroke — never the carried
            // selection. It also gates the texture: the eraser has none.
            const recordedTool = (tool ?? toolForSelection()) as AquarelleTool;
            const stroke: AquarelleStroke = {
              // 261028-k03: the ENGINE resolves the live tool for THIS stroke
              // (stylus eraser end, pen barrel, finger-water) and hands it to
              // onStrokeEnd. Record that, not the selection, or a re-bake
              // replays a brush where the user erased. Never carry it across
              // strokes: the engine emits only on a change.
              tool: recordedTool,
              color: stops.length > 0 && baseColor !== null ? baseColor : colorRef.current,
              // CANONICAL AQUA-04 globals — never the mapped bag.
              params: { ...snap.params },
              brushId: recordedBrushId,
              points: recorded.points,
              // quick 261116-rp: every raw pointer sample's real tick. The
              // projection carries these to pts[].tick so the bake can feed
              // the same path the live sheet deposited.
              pointTicks: recorded.pointTicks,
              // quick-261115-oh9: written ONLY when a texture is selected, so
              // an untextured stroke keeps its exact pre-texture key set. A
              // LIFT stroke never carries one: the eraser has no texture, and
              // the punch/bake would ignore it while a replay would not.
              ...(recordedTool !== 'lift' && snap.textureId !== null
                ? { textureId: snap.textureId }
                : {}),
              // quick 261116-inu: the recorded rotation rides the same
              // lift-gated conditional spread as its texture.
              ...(recordedTool !== 'lift' && snap.textureRotation !== undefined
                ? { textureRotation: snap.textureRotation }
                : {}),
              // quick 261203-h8x: the stroke-anchored tip marker, keyed on the
              // SAME recorded texture the spread above stores — a lift never
              // carries one, so the flag can never outlive its texture.
              ...(isTexturedBristleResponse(
                recordedBrushId,
                recordedTool !== 'lift' ? snap.textureId : null,
              )
                ? { tipStrokeAnchored: true as const }
                : {}),
              // quick 261213-tpo (L3): the recorded tip offset, under the same
              // lift-gated conditional spread as its texture. The snapshot
              // already gated it on the surface response + value !== 1, so the
              // field can never outlive its law.
              ...(recordedTool !== 'lift' && snap.tipOffset !== undefined
                ? { tipOffset: snap.tipOffset }
                : {}),
              // pressure-size-rerender (2026-12-21): the recorded Pressure
              // size, under the same lift-gated conditional spread. The
              // snapshot already gated it on the Solid family, so the field
              // can never outlive its law — the stroke keeps the footprint it
              // was painted with.
              ...(recordedTool !== 'lift' && snap.solidPressureSize !== undefined
                ? { solidPressureSize: snap.solidPressureSize }
                : {}),
              // quick 261227-ikj: the recorded colour stops of an auto-color
              // continuous stroke — no stops → no key (byte-identical record).
              ...(stops.length > 0 ? { colorStops: stops } : {}),
              // 261229-fu7: the recorded photo-tips pair — all-or-nothing, so
              // photoTips is never written without tipColors and the codec /
              // Roto present-iff rule can never refuse the record.
              ...(snap.photoTips !== undefined && tipColors.length > 0
                ? { photoTips: snap.photoTips, tipColors }
                : {}),
              toolOverrides: { ...snap.toolOverrides },
              // Visible settle window (D-19, cap 600) — the SAME cap the live
              // sheet force-dries at and the bake replays.
              diffusionFrames: aquarelleVisibleSettleTicks(snap.params['dry'] ?? 50),
              timestamp: Date.now(),
              // FRAME SCOPE: the stroke is anchored to the edit frame this sheet
              // previews. toStudioStroke maps this to StudioStroke.playFrame.
              playFrame: getPlayFrameRef.current(),
              // quick 261128-pfd: a Shift-held relief-erosion stroke must
              // replay as the dig, never as paint. Conditional, so an ordinary
              // stroke keeps its exact key set.
              ...(smoothRelief === true ? { smoothRelief: true as const } : {}),
              // 2026-12-28 UAT round 4 + 2026-12-29 orb: a watercolor
              // photo-print press without Cmd must replay as the FLUID reveal
              // (Cmd held is the plain print). Conditional, so every ordinary
              // stroke keeps its exact key set.
              ...(photoFluid === true ? { photoFluid: true as const } : {}),
            };
            onStrokeEndRef.current?.(stroke);
            // PLAY FIDELITY: remember the stroke until the sheet sleeps; the
            // measured awake window becomes its recorded cuisson (below).
            pendingSettle = { stroke, endedAt: performance.now() };
            // CACHE WRITE: every capture that commits this sheet settles it
            // first (`settledSnapshot` → `settleSheetNow`) or waits for the
            // explicit Dry's own settled capture — never the WET stroke-end.
            // The live sheet holds wet until then (no automatic settle cap).
          },
        },
        [widthRef.current, heightRef.current],
      );
    } catch {
      // No WebGL2 / float targets — leave the canvas blank rather than crash the Studio.
      return;
    }
    (engine as unknown as { __samples?: RawSample[] }).__samples = [];
    engineRef.current = engine;
    // HOLD-WET (261123-pee): the artist law — the live sheet holds its paint
    // wet until an explicit Dry (or a commit settle) lifts it; nothing dries
    // automatically. The rAF tick re-arms it after any settle.
    engine.setHoldWet(true);
    // ENGINE PORT (261027-klx): ONE port per engine instance. Roto and the
    // Studio must both hold this object — the accepted-target WeakMap is keyed
    // by port identity, so a second port reads every lookup as null.
    onEnginePortReadyRef.current?.(createAquarelleEnginePort(() => engineRef.current));

    // 261027-gh9e NATIVE PRESSURE BRIDGE: on macOS a tablet often reaches the
    // webview as pointerType 'mouse' with no pressure. The Rust side reads the
    // device and emits `tablet:pressure` (the same event the engine-1 brush
    // consumes); forward it so Water color responds to the pen.
    let penBridgeDisposed = false;
    let disposePenBridge: (() => void) | undefined;
    void (async () => {
      try {
        const eventApi = await import('@tauri-apps/api/event');
        if (typeof eventApi.listen !== 'function') return;
        const unlisten = await eventApi.listen<{ pressure: number; tilt_x: number; tilt_y: number }>(
          'tablet:pressure',
          (event) => {
            engine.updateNativePenInput({
              pressure: event.payload.pressure,
              tiltX: event.payload.tilt_x,
              tiltY: event.payload.tilt_y,
            });
          },
        );
        if (penBridgeDisposed) unlisten();
        else disposePenBridge = unlisten;
      } catch {
        // Browser/dev without the native bridge: pointer pressure still works.
      }
    })();

    // COMPOSITOR LAYER: exact-fit pointer mapping (no fit margin) + pigment
    // display on transparent (the document fond is the compositor's — v1.0).
    engine.setCompositorLayer(true);

    applyLiveConfig(engine, getLightRef.current, getPaperSeedRef.current, getPaperFondAlignedRef.current, getPaperEmbossRef.current);
    engine.setPigment(pigmentFromHex(colorRef.current));
    // quick 261217-lze: Auto-color pushes the sampled hex synchronously at the
    // press (before the engine's pointerdown completes) so the first dab reads
    // the sampled pigment — never a stale one from a flipped rAF order.
    // quick 261227-ikj: while no stroke is in flight the pushed colour is the
    // press colour — kept as the stroke's base colour for the stop record.
    const unregisterLivePigmentSink = registerAquarelleLivePigmentSink((hex) => {
      if (!painting) pendingPressColor = hex;
      engine.setPigment(pigmentFromHex(hex));
    });
    // quick 270101-fsi (Quick 12): the Studio pushes one stop per processed
    // pointer sample (dense — the record IS the per-sample colour series), so
    // the sink records EVERY push (no same-colour skip). The stop index is
    // the index this coalesced sample WILL take in `__samples`: the count of
    // samples already pushed (the capture seam fires before the engine's own
    // pointermove, so this dispatch's samples are not in yet) plus the
    // sample's position `k` in the coalesced batch. The engine queue suffix
    // is already counted in `__samples.length` — never subtract
    // `pendingSampleCount()`: an undrained queue (a second pointermove
    // dispatch inside one tick) repeated a previous batch's base and broke
    // strict ascent, and the capture guard then refused the script save
    // (`engine.colorStops`). A push on the same index still replaces the
    // previous stop so i stays unique and ascending.
    const unregisterColorStopSink = registerAquarelleColorStopSink((hex, offset = 0) => {
      const samples = (engine as unknown as { __samples?: RawSample[] }).__samples;
      const stopIndex = (samples?.length ?? 0) + offset;
      if (strokeColorStops.length > 0 && strokeColorStops[strokeColorStops.length - 1]!.i === stopIndex) strokeColorStops.pop();
      strokeColorStops.push({ i: stopIndex, color: hex });
    });
    // 261229-fu7: Photo tips — the press seam pushes the photo sampler here;
    // the wrapper flips v to the app sampler's y-down uv and records one
    // strict lowercase #rrggbb per emitted tip in emission order. The
    // recorded colour is returned to the engine too (the null-sample fallback
    // included): live paints exactly the recorded series, so live = replay
    // (a bare null would let the engine keep the running per-sample pigment —
    // continuous Auto-color — while the replay feeds the recorded press base).
    const unregisterPhotoTipSourceSink = registerAquarellePhotoTipSourceSink((source) => {
      if (source === null) {
        engine.setTipColorSource(null);
        return;
      }
      engine.setTipColorSource((u, v) => {
        const hex = source(u, 1 - v);
        const resolved = (hex ?? (strokeBaseColor ?? colorRef.current)).toLowerCase();
        strokeTipColors.push(resolved);
        return resolved;
      });
    });
    // F3: deposit grain follows the Studio paper (R2.3) — never the vendor
    // default. 261027 UAT round 9: the STRENGTH is half of that law; the bake
    // applies it, so the live sheet must too or a re-bake changes the wash.
    let lastPaperId = '';
    let lastPaperStrength = -1;
    const applyPaper = () => {
      const paperId = getPaperIdRef.current();
      const strength = getPaperGrainStrengthRef.current?.();
      const nextStrength =
        typeof strength === 'number' && Number.isFinite(strength)
          ? Math.max(0, Math.min(1, strength))
          : -1;
      if (paperId === lastPaperId && nextStrength === lastPaperStrength) return;
      lastPaperId = paperId;
      lastPaperStrength = nextStrength;
      engine.setPaper(paperPresetForStudioId(paperId));
      if (nextStrength >= 0) engine.paperTexture = nextStrength;
    };
    applyPaper();

    // KEY = CACHE (2026-11-22, artist law): a key OPENS on its committed
    // cache. The live sheet is NEVER rebuilt by replaying recorded strokes —
    // not on a key change, not after a lift, not on Studio open. The only
    // sheet a key can start with is one THIS session captured when the artist
    // left that key; every other key starts on a blank sheet over its cached
    // image (the display underlay), exactly like the app's cache law.
    const SHEET_CACHE_MAX_FRAMES = 3;
    const SHEET_CACHE_MAX_BYTES = 256 * 1024 * 1024;
    interface CachedSheet { signature: number; sheet: SheetSnapshot; bytes: number }
    const sheetCache = new Map<number, CachedSheet>();
    const sheetBytes = (sheet: SheetSnapshot): number => {
      let total = 0;
      for (const layer of Object.values(sheet.whole.layers)) total += layer.byteLength;
      return total;
    };
    // IN-05 (KEY = CACHE): the cache key is the frame's SCRIPT identity — a
    // canonical digest of the WHOLE event list (aquarelleSheetSignature), so
    // a key can only restore a sheet captured under the exact current script.
    // Counts alone are not identity: a moved point or a changed param has to
    // change the key, or the key opens stale pixels.
    const rememberSheet = (frame: number, signature: number, sheet: SheetSnapshot) => {
      const bytes = sheetBytes(sheet);
      // One sheet over half the budget would evict everything else for a
      // single frame — that key simply opens on its cached image.
      if (bytes > SHEET_CACHE_MAX_BYTES / 2) return;
      sheetCache.delete(frame);
      sheetCache.set(frame, { signature, sheet, bytes });
      let total = 0;
      for (const entry of sheetCache.values()) total += entry.bytes;
      while (sheetCache.size > SHEET_CACHE_MAX_FRAMES || total > SHEET_CACHE_MAX_BYTES) {
        const oldest = sheetCache.keys().next();
        if (oldest.done) break;
        const entry = sheetCache.get(oldest.value);
        if (entry) total -= entry.bytes;
        sheetCache.delete(oldest.value);
      }
    };
    const takeSheet = (frame: number, signature: number): SheetSnapshot | null => {
      const entry = sheetCache.get(frame);
      if (!entry) return null;
      if (entry.signature !== signature) {
        // The frame's script changed since the capture — the sheet is stale.
        sheetCache.delete(frame);
        return null;
      }
      sheetCache.delete(frame);
      sheetCache.set(frame, entry);
      return entry.sheet;
    };

    // Apply this session's captured sheet for `frame`, when its script still
    // matches the capture. No replay happens here — either the exact sheet is
    // uploaded or the key opens blank over its cache.
    const restoreCachedSheet = (frame: number, events: unknown): boolean => {
      // IN-02: the ONE emptiness decision, shared with both remember sites —
      // a script this refuses is never parked either.
      if (!hasCacheableScript(events)) return false;
      const cached = takeSheet(frame, aquarelleSheetSignature(events));
      if (!cached || !engine.restoreSheet(cached)) return false;
      aquarelleSheetSeeded.value = true;
      return true;
    };

    // LIVE OVER COMMITTED (2026-11-21): the engine's underlay is the frame's
    // DISPLAYED committed sheet — the same bytes the cached base layer shows.
    // URL changes ride the rAF poll (no effect); the stroke-settings cache eye
    // hides it exactly like the cached base layer's display-only hide. A
    // legacy real-alpha frame is not a transmittance sheet (the cached base
    // draws it raw), so it never becomes an underlay.
    let appliedUnderlayUrl: string | null = null;
    let appliedUnderlayVisible = true;
    let appliedUnderlayFrame: number | null = null;
    let appliedUnderlayRevision = -1;
    let appliedUnderlayPickup = true;
    let underlayApplied = false;
    let underlayToken = 0;
    const syncUnderlay = () => {
      // A RESTORED sheet (this session's capture) CARRIES the committed base
      // in its own ink / cover channels — binding the display underlay over
      // it would multiply the base under its own copy. A blank sheet keeps
      // the key's cached image as the display base (the app's cache law).
      const seeded = aquarelleSheetSeeded.value;
      const url = seeded ? null : underlayUrlRef.current;
      const visible = seeded ? false : frozenCacheVisible.value;
      const frame = getPlayFrameRef.current();
      const revision = aquarelleStrokesRevision.value;
      const bound = url === appliedUnderlayUrl && visible === appliedUnderlayVisible && frame === appliedUnderlayFrame;
      // 261220-f3y follow-up (UAT "NO WORK" 2026-12-20): the frame's script
      // is a gate input too. The underlay URL is content-addressed (the same
      // bake yields the same bytes and the same blob URL), so a photo
      // placement recorded or removed while the URL is unchanged never
      // re-opened the gate and the engine kept a stale pickup flag. The
      // strokes revision bumps on every script mutation (photo record /
      // remove included) and re-derives basePickup without a re-upload when
      // the flag did not move.
      if (bound && revision === appliedUnderlayRevision) return;
      appliedUnderlayUrl = url;
      appliedUnderlayVisible = visible;
      appliedUnderlayFrame = frame;
      appliedUnderlayRevision = revision;
      if (!url || !visible) {
        underlayToken += 1;
        appliedUnderlayPickup = true;
        underlayApplied = false;
        engine.setUnderlay(null);
        return;
      }
      // 261220-f3y: a photo placement is not paint — a frame whose script
      // holds one keeps the underlay as a display base only: basePickup false,
      // no pickup conversion, no wet gate. Painted frames keep the h8y pickup
      // over their committed cache.
      const events = getSeedEventsRef.current?.(frame) ?? null;
      const basePickup = !(events?.some(isAquarellePhotoEvent) ?? false);
      if (bound && basePickup === appliedUnderlayPickup) return;
      appliedUnderlayPickup = basePickup;
      const token = ++underlayToken;
      const image = new Image();
      image.onload = () => {
        if (token !== underlayToken) return;
        const opaque = isFullyOpaqueRaster(image);
        underlayApplied = opaque;
        engine.setUnderlay(opaque ? image : null, basePickup);
      };
      image.onerror = () => {
        if (token !== underlayToken) return;
        underlayApplied = false;
        engine.setUnderlay(null);
      };
      image.src = url;
    };
    // KEY = CACHE: the session starts on the key's cached image (the
    // underlay) with a blank sheet — never on a replay.
    syncUnderlay();
    // quick 261228-fmr + 261228-jgk: the LIVE photo base for the photo-print
    // tool. Bound from the record / the document photo reference, never the
    // committed underlay: the gate is the reveal toggle while authoring OR the
    // frame's recorded photoPrint strokes (a frame whose script holds one keeps
    // the channel bound after leave-reopen or reveal OFF). Reference-first
    // (261228-jgk): the document photo reference at the play frame wins for
    // BOTH gates (resolvePhotoReferencePlacementAt); the recorded placements
    // are the fallback — cumulative in payload order for reveal (the same
    // snapshot the bake's photoBaseBeforeStroke binds per stroke), before the
    // last photoPrint stroke for script. The key carries efxPaintVersion so a
    // reference edit rebinds the base.
    let appliedPhotoBaseKey: string | null = null;
    const syncPhotoBase = () => {
      const frame = getPlayFrameRef.current();
      const reveal = aquarellePhotoRevealEnabled.value;
      // 2026-12-29 orb-2: Photo spray arms the same photo base — Cmd held on
      // the spray brush is a plain photo print (Engine pointerdown) and samples
      // this pair at Photo opacity.
      const spray = !reveal && aquarellePhotoSprayEnabled.value;
      const photoOpacity = aquarellePhotoRevealOpacity.value;
      const revision = aquarelleStrokesRevision.value;
      const version = physicPaintVersion.value;
      const referenceVersion = efxPaintVersion.value;
      const layerId = layerIdRef.current;
      const projectWidth = projectWidthRef.current;
      const width = widthRef.current;
      const height = heightRef.current;
      const printStrokes = getAquarellePhotoPrintStrokesForFrame(frame);
      const gate = reveal ? 'reveal' : spray ? 'spray' : printStrokes.length > 0 ? 'script' : 'off';
      const key =
        gate === 'off'
          ? 'off'
          : frame +
            ':' +
            gate +
            ':' +
            revision +
            ':' +
            version +
            ':' +
            referenceVersion +
            ':' +
            width +
            'x' +
            height +
            ':' +
            (photoOpacity ?? 'follow');
      if (key === appliedPhotoBaseKey) return;
      appliedPhotoBaseKey = key;
      if (gate === 'off') {
        engine.setPhotoBase(null);
        return;
      }
      const reference = layerId ? resolvePhotoReferencePlacementAt(layerId, frame, projectWidth) : null;
      const placements = reference ? [reference] : gate === 'reveal' || gate === 'spray' ? getRecordedAquarellePhotoEvents() : getAquarellePhotoEventsBefore(printStrokes[printStrokes.length - 1]!);
      if (placements.length === 0) {
        engine.setPhotoBase(null);
        return;
      }
      const builder = createAquarellePhotoBaseRaster(
        {
          resolveImage: (sourceRef) => {
            const bytes = physicPaintStore.getReferenceSourceBytes(sourceRef);
            return bytes ? physicPaintStore.getDecodedImage(bytes) : null;
          },
        },
        { width, height },
      );
      // 2026-12-29 (photo opacity = brush opacity): the print source is the
      // FULL-opacity photo (no white matte) and the Photo opacity — the
      // override, else the follow value the Photo opacity row shows — is the
      // print alpha (setPhotoBase's second argument), so the print composites
      // over the paint like a brush at that opacity.
      const photoPercent = photoOpacity ?? photoRevealFollowOpacityPercent(reference, getRecordedAquarellePhotoEvents()) ?? 0;
      engine.setPhotoBase(builder(photoPrintBasePlacements(placements)), photoPercent / 100);
    };
    syncPhotoBase();

    // REFIT (261027 UAT round 4, Bug 3): the engine captures dpr + canvasSize
    // + view at construction (`fitCanvas`) and maps EVERY pointer through
    // them (`toUv`). The canvas CSS box can change later without remounting
    // this element — a Studio window/panel resize, or a DPR change when the
    // window moves across displays — and the stale capture then paints ~200
    // px away from the pen until Studio reopens. Observe both drifts and call
    // the engine's public resize(), which re-captures the live box.
    let lastBoxWidth = 0;
    let lastBoxHeight = 0;
    let lastDpr = 0;
    const refitIfDrifted = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (rect.width === lastBoxWidth && rect.height === lastBoxHeight && dpr === lastDpr) return;
      lastBoxWidth = rect.width;
      lastBoxHeight = rect.height;
      lastDpr = dpr;
      engine.resize();
    };
    const resizeObserver = new ResizeObserver(refitIfDrifted);
    resizeObserver.observe(canvas);
    let dprQuery: MediaQueryList | null = null;
    const onDprChange = () => {
      dprQuery?.removeEventListener('change', onDprChange);
      dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      dprQuery.addEventListener('change', onDprChange);
      refitIfDrifted();
    };
    onDprChange();

    // CACHE WRITE: the composited sheet (transparent background — A5 export
    // law). Resolved later by captureLivePixels (52.1 deferred-copy law).
    const snapshot = () => {
      try {
        return engine.exportCanvas('transparent');
      } catch {
        return null;
      }
    };

    // HOLD-WET (261123-pee): the commit-path settle. Every capture that
    // COMMITS this sheet (frame leave, flush, the Dry timer) settles it first
    // — the committed image is the dry look the re-bake reproduces, never the
    // wet sheet. This is the CONTEXT's "force the normal fix first, then
    // capture" law; it may mutate the sheet because the sheet is being
    // committed and dropped. The settle is NOT a Dry: `settleForCapture`
    // opens no engine history step and writes no hold flag, so the Dry sink's
    // `fix()` stays the only producer of an engine 'dry' step (one ledger
    // entry per step).
    const settleSheetNow = () => {
      if (!engine.hasPaint) return false;
      // An explicit Dry already in flight: drive its own tick law to
      // completion first — a capture during a settle must land the settled
      // canvas, never a mid-settle one.
      for (let i = 0; i < FIX_SETTLE_TICKS && engine.isFixing; i += 1) {
        engine.tick(HOST_TICK_MS / 1000);
      }
      if (!engine.hasStandingWater) return false;
      const capTicks = aquarelleVisibleSettleTicks(aquarelleParams.value.dry);
      if (!engine.settleForCapture()) return false;
      for (let i = 0; i < FIX_SETTLE_TICKS && engine.isFixing; i += 1) {
        engine.tick(HOST_TICK_MS / 1000);
      }
      // Floor the pending stroke's cuisson at the visible cap, so `settleCapped`
      // stays true and the re-bake reproduces this committed dry look.
      stampPendingSettle(capTicks);
      // DRY-ON-LEAVE: the sheet is being committed, so the hold lifts; the rAF
      // tick re-arms it on its next pass, exactly like an explicit Dry.
      engine.setHoldWet(false);
      return true;
    };
    const settledSnapshot = () => { settleSheetNow(); return snapshot(); };

    // SAVE PATH (261123-pee): every durable READ of the live sheet (the Save
    // Script thumbnail and the raster-lift eager sheet) commits the dry look.
    // `exportSettledCanvas` captures the sheet, settles it through the
    // no-step tail, exports, and ALWAYS restores — the artist's live sheet is
    // exactly as wet afterwards and no engine step is opened.
    const settledExport = () => {
      try {
        return engine.exportSettledCanvas();
      } catch {
        return null;
      }
    };

    // HOLD-WET (261123-pee): the Dry settle-capture window invalidation. A
    // subsequent Dry, a stroke start or unmount cancels every pending window
    // (the same Set the cleanup drains).
    const pendingSettleTimers = new Set<number>();
    const cancelPendingDrySettleCaptures = () => {
      for (const timer of pendingSettleTimers) window.clearTimeout(timer);
      pendingSettleTimers.clear();
    };
    // Set by the LIVE Dry sink, read by the capture sink: both `onAquarelleDry`
    // listeners fire on the same event in registration order, so the live sink
    // publishes the pre-Dry wet truth before the capture sink schedules. A dry
    // sheet has nothing to re-capture.
    let drySheetWasWet = false;

    // NAV FLUSH: synchronous pre-leave capture the Studio navigation calls
    // before flushLivePixels. The rAF poll's frame-change capture runs one rAF
    // after scheduleRotoStartFramePropagation — i.e. AFTER the navigation flush
    // has already drained — so without this the capture is queued too late and
    // sits in CAPTURE_PRODUCE_QUIET_MS (the empty-frame-on-return race).
    // A track switch flushes AFTER the document's active track moved: the
    // caller passes the OUTGOING track so its sheet commits to its own key.
    const flushCapture = (captureTrackId?: string) => {
      const hasPaint = engine.hasPaint;
      recordAquarelleRenderSplitEvent('layer-capture', {
        trigger: 'flush',
        playFrame: lastPlayFrameRef.current,
        hasPaint,
        invoked: hasPaint,
      });
      if (!hasPaint) return;
      onCaptureFrameRef.current?.(lastPlayFrameRef.current, settledSnapshot, captureTrackId);
    };
    onFlushCaptureReadyRef.current?.(flushCapture);

    // SAVE PATH (261026-nvq, 261123-pee): register the SETTLED export — the
    // same composited-sheet factory the cache capture resolves, settled for
    // the commit without drying the artist's sheet. A separate `exportCanvas`
    // read would be a second readback and could diverge; the engine is
    // configured above, so this is the first moment the export reflects the
    // live mode + paper.
    onSnapshotReadyRef.current?.(settledExport);

    // D-15: user-initiated Dry is one event with two ends. The record end
    // (aquarelleRecordState) already appended it to the payload timeline;
    // this is the LIVE end — force-dry the wet sheet so the paint stops
    // moving right where the user pressed Dry. No second channel.
    // HOLD-WET (261123-pee): the ledger follows `fix()`'s own return — a step
    // opened or not — never the wet read, so every engine 'dry' step is
    // exactly one entry. A subsequent Dry invalidates the previous Dry's
    // capture window first.
    const offDry = onAquarelleDry(() => {
      cancelPendingDrySettleCaptures();
      // WR-02: an in-flight fix is still a wet sheet for the capture decision —
      // a second Dry inside the 1.2 s window must not drop the first capture.
      drySheetWasWet = engine.hasStandingWater || engine.isFixing;
      const started = engine.fix();
      onDryAppliedRef.current?.(started);
    });

    // STROKE-START CAPTURE GATE: registered on window so it runs BEFORE the
    // engine's own canvas pointerdown. It carries the Lift refusal gate, the
    // per-stroke seed keying and the stale Dry-settle-capture invalidation.
    const reopenSettleOnPaint = (event: PointerEvent) => {
      if (event.target !== canvas || event.button === 1) return;
      // 261028-k03 D3/D2: every Lift refusal (Script OFF with a script, group
      // frame, unknown pre-script base, no displayable paint) must happen at
      // POINTERDOWN — the only place that keeps the gesture out of the engine.
      // A stroke-end check would already have erased the live sheet and left a
      // recorded event behind. A stylus eraser end (`buttons & 32`) is a lift
      // gesture even when the selected tool is brush; the engine resolves it.
      const liftGesture = toolForSelection() === 'lift'
        || (event.pointerType === 'pen' && (event.buttons & 32) === 32);
      const refusal = liftGesture ? getLiftBlockedRef.current?.() ?? null : null;
      if (refusal !== null) {
        event.preventDefault();
        event.stopPropagation();
        onLiftBlockedRef.current?.(refusal);
        return;
      }
      // HOLD-WET (261123-pee): a stroke start renews the wet sheet, so a
      // pending Dry settle capture is stale (it would commit the new stroke's
      // half-settled sheet under the old Dry's window).
      cancelPendingDrySettleCaptures();
      // LIVE-SEED PARITY (post-UAT 2026-11-21): this capture listener runs
      // BEFORE the engine's own canvas pointerdown, so the stream is keyed
      // before the first dab. The Studio draws the id here because stroke end
      // must accept THAT id — a fresh allocation would re-roll every re-bake.
      // `painting` is the palm-rejection guard: a second pointer during a
      // stroke must never re-key the bristles already depositing.
      if (!painting && !disabledRef.current) {
        const mutationId = onStrokeWillStartRef.current?.() ?? null;
        if (mutationId !== null) engine.setRandom(strokeRandomForMutationId(mutationId));
        // quick 261212-p1x (D-03): a Lift gesture never carries a clone — the
        // allocation in onStrokeWillStart is paint-only, and the pen-eraser
        // path reaches here with the Brush tool still selected.
        if (liftGesture) clearAquarelleStrokeClone();
        // quick 261212-p1x: re-apply the live config INSIDE this block so the
        // pending clone (allocated in onStrokeWillStart above) binds on the
        // engine BEFORE its own pointerdown — the per-rAF bind would
        // otherwise win only after the first dab.
        applyLiveConfig(engine, getLightRef.current, getPaperSeedRef.current, getPaperFondAlignedRef.current, getPaperEmbossRef.current);
      }
    };
    window.addEventListener('pointerdown', reopenSettleOnPaint, true);

    // CACHE WRITE (Dry settle): fix() bakes the wet pigment over FIX_DURATION.
    // A second sink keeps the Dry wiring above untouched — this one only
    // schedules the cache commit of the settled sheet. Stamped with the Dry-time
    // frame so a navigation during settle never commits the next frame's sheet.
    // STALE-PROOF (261123-pee): the callback commits only when the frame is
    // unchanged, the engine history revision still matches the schedule-time
    // value (an undo/redo of the Dry — or any stack move — invalidates it) and
    // the sheet is still the post-Dry settled state; a wet state renewed after
    // the Dry is never settled by this timer.
    const offDryCapture = onAquarelleDry(() => {
      const dryPlayFrame = getPlayFrameRef.current();
      if (!drySheetWasWet) {
        recordAquarelleRenderSplitEvent('layer-capture', {
          trigger: 'dry',
          playFrame: dryPlayFrame,
          dryWasWet: false,
          invoked: false,
        });
        return;
      }
      const dryRevision = engine.historyRevision;
      const timer = window.setTimeout(() => {
        pendingSettleTimers.delete(timer);
        const frameChanged = getPlayFrameRef.current() !== dryPlayFrame;
        const hasPaint = engine.hasPaint;
        const revisionChanged = engine.historyRevision !== dryRevision;
        const settled = !engine.isFixing && !engine.hasStandingWater;
        recordAquarelleRenderSplitEvent('layer-capture', {
          trigger: 'dry',
          playFrame: dryPlayFrame,
          hasPaint,
          frameChanged,
          revisionChanged,
          settled,
          invoked: !frameChanged && !revisionChanged && hasPaint,
        });
        // WR-01: never DROP for an unsettled sheet — `settledSnapshot` drives an
        // in-flight fix through its tick law, so a janky or backgrounded rAF
        // still commits the Dry's settled look. `settled` stays telemetry only.
        if (frameChanged || revisionChanged || !hasPaint) return;
        onCaptureFrameRef.current?.(dryPlayFrame, settledSnapshot);
      }, FIX_SETTLE_MS);
      pendingSettleTimers.add(timer);
    });

    // Tool / params / tip / color are Preact signals — poll on rAF while mounted.
    // FRAME SCOPE rides the same poll: a playFrame change wipes the sheet so the
    // preview never leaks the previous edit frame's paint.
    let raf = 0;
    let wasAwake = engine.isAwake;
    // Quick 261019-mj2 Task 3: same-frame reset registration for the Studio's
    // generated-cell self-promotion. Same work as the frame-change branch
    // below EXCEPT the lastPlayFrame update (this is the same frame).
    // quick 261117-tq7 (rev 4, UAT round 4): the reset is registered in two
    // halves so the cover can keep the SESSION bookkeeping synchronous while
    // deferring only the pixel wipe until the committed base is on screen.
    const endSheetSession = () => {
      stampPendingSettle();
      onSheetSessionEndRef.current?.();
    };
    const clearSheetPaint = () => {
      engine.clear();
      painting = false;
      wasAwake = false;
    };
    const resetSheet = () => {
      endSheetSession();
      clearSheetPaint();
      // KEY = CACHE: a reset (Apply, lift, track switch) wipes the sheet. The
      // key continues on its committed cached image (the underlay) — the
      // sheet is never rebuilt from recorded strokes.
      aquarelleSheetSeeded.value = false;
    };
    onResetSheetReadyRef.current?.(resetSheet);
    // 2026-11-23: adopt a re-render's EXACT bake sheet into the LIVE engine.
    // The artist's re-render is the base rebuild; painting on it must blend
    // and pick up like a fresh bake WITHOUT replaying the script and WITHOUT
    // a rebake per stroke. The sheet carries last-touch AGES (the engine
    // re-stamps them on this clock), so wetness survives the engine hop.
    const adoptSheet = (frame: number, sheet: SheetSnapshot): boolean => {
      if (frame !== getPlayFrameRef.current()) return false;
      if (!engine.restoreSheet(sheet)) return false;
      aquarelleSheetSeeded.value = true;
      painting = false;
      wasAwake = false;
      const events = getSeedEventsRef.current?.(frame) ?? null;
      if (hasCacheableScript(events)) rememberSheet(frame, aquarelleSheetSignature(events), sheet);
      return true;
    };
    onAdoptSheetReadyRef.current?.(adoptSheet);
    const tick = () => {
      const playFrame = getPlayFrameRef.current();
      if (lastPlayFrameRef.current !== playFrame) {
        // CACHE WRITE: leaving a frame lands whatever the sheet holds before
        // the wipe — never a blank sheet over existing cache.
        const leavingHasPaint = engine.hasPaint;
        recordAquarelleRenderSplitEvent('layer-capture', {
          trigger: 'frame-leave',
          playFrame: lastPlayFrameRef.current,
          nextPlayFrame: playFrame,
          hasPaint: leavingHasPaint,
          invoked: leavingHasPaint,
        });
        if (leavingHasPaint) {
          onCaptureFrameRef.current?.(lastPlayFrameRef.current, settledSnapshot);
          // SHEET CACHE (no replay): the sheet the artist is leaving is
          // exactly the state they will expect on return — keep it with the
          // script signature it was built from so the return can upload it.
          const leavingFrame = lastPlayFrameRef.current;
          const leavingEvents = getSeedEventsRef.current?.(leavingFrame) ?? null;
          // PARK ONLY A BASE-CARRYING SHEET (2026-11-24): `captureSheet()` is
          // the LIVE sheet alone — the committed base is a display-only
          // underlay that never enters it, so a sheet painted over a
          // blank-underlay start is strokes only. Parking that one made the
          // return restore a base-less sheet, `seeded` hide the underlay, and
          // the capture merge with cachedBase=null: the committed paint was
          // replaced by the new strokes alone until an explicit re-render.
          // A sheet IS base-carrying exactly when it was seeded from one (the
          // re-render adopt path, or a previous base-carrying restore).
          if (aquarelleSheetSeeded.value && hasCacheableScript(leavingEvents)) {
            rememberSheet(leavingFrame, aquarelleSheetSignature(leavingEvents), engine.captureSheet());
          }
        }
        // PLAY FIDELITY: the sheet is about to be wiped — stamp the measured
        // settle window for a stroke whose cooking never reached sleep.
        stampPendingSettle();
        // aquarelle-cache-lost-on-return: the sheet session ends here. The
        // next session's first capture must re-read the CACHE as its multiply
        // base — the base pinned for the old session predates its commit and
        // would drop that paint when the new sheet merges over it.
        onSheetSessionEndRef.current?.();
        lastPlayFrameRef.current = playFrame;
        engine.clear();
        // The new frame starts clean — a settle capture here would write the
        // empty sheet over that frame's cache.
        painting = false;
        wasAwake = false;
        // KEY = CACHE: a key this session already visited uploads its own
        // captured sheet (an upload, never a replay). Every other key opens
        // blank over its committed cached image — the underlay binds below.
        const frameEvents = getSeedEventsRef.current?.(playFrame) ?? null;
        aquarelleSheetSeeded.value = restoreCachedSheet(playFrame, frameEvents);
      }
      // HOLD-WET (261123-pee + 261123-vkb): the live sheet never auto-dries;
      // an explicit Dry or a commit settle lifts the hold and this re-arms
      // it. While held, the awake window after the last wet input is bounded
      // by the visible settle cap and the sim then sleeps — no fix, no decay,
      // no mobile-to-fixed — so the dense wet look freezes until Dry.
      if (!engine.isFixing) engine.setHoldWet(true);
      // PLAY FIDELITY: the sheet slept — the stroke's real diffusion window
      // is now known; record it as its cuisson for the replay. FLOOR AT THE
      // CAP (261123-vkb): this stamp measures from stroke end
      // (`pending.endedAt`), not `lastWet`, so with the shorter held window
      // any last-dab-to-pointerup gap would record a cuisson below the bake's
      // `settleCap`, flip `settleCapped` false and make a dry re-render fall
      // back to the washed 237-tick cook. Same cap floor the commit path
      // already passes at `settleSheetNow`.
      const awake = engine.isAwake;
      if (wasAwake && !awake) stampPendingSettle(aquarelleVisibleSettleTicks(aquarelleParams.value.dry));
      wasAwake = awake;
      if (!disabledRef.current) {
        applyLiveConfig(engine, getLightRef.current, getPaperSeedRef.current, getPaperFondAlignedRef.current, getPaperEmbossRef.current);
        // quick 261227-ikj UAT round 1: an in-flight stroke's pigment is owned
        // by the press/re-sample pushes (the live pigment sink) — the
        // palette-driven re-apply must never clobber a re-sampled colour while
        // the stroke paints. The palette state lands at stroke end and the
        // next tick re-applies it here.
        if (!painting) engine.setPigment(pigmentFromHex(colorRef.current));
        applyPaper();
      }
      // URL / cache-eye changes: compare-then-write, so an unchanged frame
      // costs one string and one signal read per tick.
      syncUnderlay();
      // quick 261228-fmr: the live photo base follows the same compare-then-write
      // cadence (its key embeds the gate, script revision and decoded-image clock).
      syncPhotoBase();
      // EMPTY SHEET GATE: hide the opaque white sheet until it holds paint.
      // Read AFTER the frame-change clear above so a new sheet starts hidden
      // in the same tick (opacity keeps the canvas interactive). A blank key
      // shows its cached image through the underlay.
      const painted = engine.hasPaint;
      if (aquarelleLivePaint.value !== painted) aquarelleLivePaint.value = painted;
      // The live canvas carries the committed sheet itself once the underlay
      // is applied OR the sheet was restored from this session's capture —
      // the cached base must not stack under it (double count).
      const baseCompositedLive = painted && (underlayApplied || aquarelleSheetSeeded.value);
      if (aquarelleBaseCompositedLive.value !== baseCompositedLive) {
        aquarelleBaseCompositedLive.value = baseCompositedLive;
      }
      // WATER GATE (261029-lel): publish the standing-water truth from the ONE
      // place that holds the live engine. The `!painting` guard is the "never
      // flip mid-stroke" law — a stroke in flight is never sampled, and the
      // stroke end publishes on the very next frame (the tick always re-schedules).
      if (!painting) setAquarelleHasWetPaint(engine.hasStandingWater);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    cleanupRef.current = () => {
      // AUTO-COLOR (261217-lze): drop the live-pigment sink with the engine.
      unregisterLivePigmentSink();
      unregisterColorStopSink();
      unregisterPhotoTipSourceSink();
      // Unregister the flush seam: the engine is about to die, and a stale
      // closure accessing it would fail the save/close flush.
      onFlushCaptureReadyRef.current?.(null);
      penBridgeDisposed = true;
      disposePenBridge?.();
      // SAVE PATH (261026-nvq): drop the snapshot seam too — a later Save must
      // never call a closure holding the destroyed engine.
      onSnapshotReadyRef.current?.(null);
      // SHEET ADOPTION: the seam closes over the engine — drop it before the
      // engine dies so a late re-render can never restore into a dead sheet.
      onAdoptSheetReadyRef.current?.(null);
      window.removeEventListener('pointerdown', reopenSettleOnPaint, true);
      resizeObserver.disconnect();
      dprQuery?.removeEventListener('change', onDprChange);
      offDry();
      offDryCapture();
      cancelPendingDrySettleCaptures();
      cancelAnimationFrame(raf);
      // ENGINE PORT: drop the typed surface BEFORE the engine dies so no
      // consumer can call into a destroyed instance.
      onEnginePortReadyRef.current?.(null);
      // A canvas remount mid-stroke destroys the engine without a stroke end;
      // clear the pending clone so it cannot leak into a later vector commit.
      clearAquarelleStrokeClone();
      engine.destroy();
      engineRef.current = null;
      // The next mount starts on a blank sheet — never inherit painted state.
      aquarelleLivePaint.value = false;
      aquarelleBaseCompositedLive.value = false;
      aquarelleSheetSeeded.value = false;
      clearAquarelleWetPaint();
    };
  }, []);

  // CACHE EYE ON A SEEDED SHEET (2026-11-30): the eye must hide the committed
  // sheet on EVERY toggle. A SEEDED sheet carries the committed paint as
  // engine state (syncUnderlay forces the underlay unbound and
  // `aquarelleBaseCompositedLive` steps the cached base aside), so hiding the
  // committed sheet means hiding THIS canvas. Display-only, exactly like the
  // cached-base hide: captures, saves and exports still read the sheet, and
  // the selection/vector overlays are siblings so their curves stay visible.
  const eyeHidesSeededSheet = !frozenCacheVisible.value && aquarelleSheetSeeded.value;
  const style: CSSProperties = {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: props.disabled ? 'none' : 'auto',
    touchAction: 'none',
    // EMPTY SHEET GATE: nothing painted yet → let the cached base / lower
    // tracks show through (an opaque white transmittance sheet would cover
    // them under source-over). Opacity keeps the canvas as the pointer target.
    opacity: aquarelleLivePaint.value ? 1 : 0,
    visibility: eyeHidesSeededSheet ? 'hidden' : undefined,
  };

  return (
    <div
      class="aquarelle-live-layer"
      style={{ position: 'absolute', inset: '0' }}
      onPointerEnter={(event) => {
        // 261028-k03c D6: the footprint is scaled by the DISPLAYED rect height.
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        if (rect.height > 0 && cursorLayerHeight !== rect.height) {
          cursorLayerHeight = rect.height;
          cursorStateVersion.value += 1;
        }
        // 261030-cnq: seed the pointer from the ENTER event too, so the ring /
        // picker visor appears on the first frame over the sheet instead of
        // waiting for the first pointermove.
        // quick 261209-q4m: a fresh hover starts a fresh heading window (the
        // previous hover's travel must not pre-gate this one).
        cursorHeading.angle = Number.NaN;
        cursorHeading.accX = 0;
        cursorHeading.accY = 0;
        cursorX.value = event.clientX - rect.left;
        cursorY.value = event.clientY - rect.top;
        if (!cursorVisible.value) cursorVisible.value = true;
      }}
      onPointerMove={(event) => {
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        // WR-01: compare-then-write — the version bumps ONLY when a footprint
        // input actually changed (a stationary pen tilt/pressure sample).
        let footprintInputsChanged = false;
        if (rect.height > 0 && cursorLayerHeight !== rect.height) {
          cursorLayerHeight = rect.height;
          footprintInputsChanged = true;
        }
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        // Follow-rotation needs a direction: track it from consecutive samples
        // in the DOCUMENT frame (y up), like Engine's stroke.dx/dy. quick
        // 261209-q4m: on a slow hand the raw per-move direction spins, so the
        // angle comes from the SAME stable heading window the stroke tip rides
        // — it holds below the minimum travel and takes a full step to the
        // accumulated net chord, exactly like the painted frame.
        if (lastPointerX !== null && lastPointerY !== null) {
          const dx = x - lastPointerX;
          const dy = y - lastPointerY;
          if (Math.hypot(dx, dy) >= 0.5) {
            const moveAngle = advanceCursorHeading(
              cursorHeading,
              dx,
              dy,
              cursorLayerHeight,
              cursorHeadingRadiusDoc,
            );
            if (moveAngle !== null && moveAngle !== lastPointerMoveAngle) {
              lastPointerMoveAngle = moveAngle;
              footprintInputsChanged = true;
            }
          }
        }
        lastPointerX = x;
        lastPointerY = y;
        if (event.tiltX !== lastPointerTiltX) {
          lastPointerTiltX = event.tiltX;
          footprintInputsChanged = true;
        }
        if (event.tiltY !== lastPointerTiltY) {
          lastPointerTiltY = event.tiltY;
          footprintInputsChanged = true;
        }
        if (event.pointerType !== lastPointerType) {
          lastPointerType = event.pointerType;
          footprintInputsChanged = true;
        }
        if (event.buttons !== lastPointerButtons) {
          lastPointerButtons = event.buttons;
          footprintInputsChanged = true;
        }
        if (event.pressure !== lastPointerPressure) {
          lastPointerPressure = event.pressure;
          footprintInputsChanged = true;
        }
        cursorX.value = x;
        cursorY.value = y;
        if (!cursorVisible.value) cursorVisible.value = true;
        if (footprintInputsChanged) cursorStateVersion.value += 1;
      }}
      onPointerLeave={() => {
        cursorVisible.value = false;
        lastPointerX = null;
        lastPointerY = null;
        // quick 261209-q4m: drop the hover's heading window with its samples.
        cursorHeading.angle = Number.NaN;
        cursorHeading.accX = 0;
        cursorHeading.accY = 0;
      }}
    >
      <canvas
        key={`${props.width}x${props.height}`}
        ref={attachEngine}
        class="aquarelle-live-canvas"
        width={props.width}
        height={props.height}
        style={style}
        aria-label="Water color canvas"
      />
      {/* 261022-pim: select surface ABOVE the vendor canvas (it owns the
          pointer while active, so nothing paints) and BELOW the cursor.
          261130-qyg: `onDuplicateStrokes` is forwarded RAW, never through a
          ref like its siblings — absence IS the capability gate (a wrapper
          would make it always-present and the shipped Alt delete unreachable). */}
      <AquarelleStrokeOverlay
        width={props.width}
        height={props.height}
        getPlayFrame={() => getPlayFrameRef.current()}
        onDeleteStrokes={(mutationIds) => onDeleteStrokesRef.current?.(mutationIds)}
        onMoveStrokes={(mutationIds, dxPx, dyPx) => onMoveStrokesRef.current?.(mutationIds, dxPx, dyPx)}
        onTransformStrokes={(mutationIds, transform) => onTransformStrokesRef.current?.(mutationIds, transform)}
        onDuplicateStrokes={props.onDuplicateStrokes}
      />
      {/* 61-09 (VEC-01 / VEC-07): the vector draw surface, directly above the
          stroke overlay. It owns gesture only — the commit lands on the ONE
          stroke-end seam (handleVectorCommit), never on a record/bake call. */}
      <VectorPathOverlay
        width={props.width}
        height={props.height}
        getPlayFrame={() => getPlayFrameRef.current()}
        getRecordedStrokes={getRecordedAquarelleStrokeEntries}
        onCommitPath={handleVectorCommit}
        onCancelPath={clearVectorDraft}
        onPathEdit={(mutationId, anchors) => onEditVectorPathRef.current?.(mutationId, anchors)}
      />
      {/* 261030-cnq: the brush ring is mounted by the canvas stack — above the
          reference overlay, which used to cover it inside this group. */}
    </div>
  );
}
