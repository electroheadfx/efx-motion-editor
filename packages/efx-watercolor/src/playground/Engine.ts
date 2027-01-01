import { BRUSH_PRESETS, brushGroupOf, brushTipCacheKey, buildBrush, isBristleResponse, isStudyTipTexture, isSurfaceBristleResponse, tipRowsForUpload, type Brush } from './brushes';
import {
  BRISTLE_BIG_FROM_PX,
  BRISTLE_BIG_TO_PX,
  BRISTLE_CAP,
  BRISTLE_CAP_GAIN,
  BRISTLE_DISPLACE_AMP,
  BRISTLE_DISPLACE_CELLS_X,
  BRISTLE_DISPLACE_CELLS_Y,
  BRISTLE_DISPLACE_RIM_INNER,
  BRISTLE_DISPLACE_RIM_OUTER,
  BRISTLE_DISPLACE_SEED_A,
  BRISTLE_DISPLACE_SEED_B,
  BRISTLE_DRY_CAP_FLOOR,
  BRISTLE_DRY_CAP_FULL,
  BRISTLE_DRY_EDGE,
  BRISTLE_END_CAP_FULL_FRAC,
  BRISTLE_END_CAP_TAIL_MAX,
  BRISTLE_FEATHER_CAP,
  BRISTLE_FEATHER_EDGE,
  BRISTLE_FEATHER_MIN,
  BRISTLE_FEATHER_REACH,
  BRISTLE_FEATHER_SHIFT,
  BRISTLE_FILM_BLUR,
  BRISTLE_GRAIN,
  BRISTLE_HAIRS,
  BRISTLE_LANDING,
  BRISTLE_LAYER_EDGE,
  BRISTLE_RIM_CONTACT,
  BRISTLE_SMEAR_CAP,
  BRISTLE_SMEAR_PERIOD_PX,
  BRISTLE_STREAK,
  BRISTLE_STREAK_LENGTH,
  BRISTLE_STREAK_SHARE,
  BRISTLE_TAKEOFF_SHIFT,
  DEFAULT_SOLID_TUNING,
  SOLID_EMBOSS_REFERENCE,
  SOLID_MOTION_REACH_RADII,
  SOLID_RESPONSE_IDS,
  SOLID_TOOTH_HI,
  SOLID_TOOTH_LO,
  SOLID_TUNING_BANDS,
  type SolidTuning,
  bristleContactPressure,
  bristleCount,
  bristleSampleScale,
  featherEdgeClean,
  featherNoiseDrive,
  FEATHER_NOISE_LIFT,
  gatherSoftness,
  TIP_CORNER_FADE_BAND,
  LAST_TOUCH_DRY_SECONDS,
  makeBristles,
  pressureTaperFactor,
  solidPressureRadius,
} from './bristles';
import { f32ToF16, fromHalf } from './half';
// 64-26 (CR-03): the ping-pong carry law and its state machine, proven on the
// CPU in lastTouchCarry.test.ts — the engine only feeds it rects.
import { invalidateCarry, newLastTouchCarry, recordStamp, takeCarry } from './lastTouchCarry';
import { agesToStamps, stampsToAges } from './lastTouchClock';
import { engineScaleToSize } from './params';
// 261222-fhh Law 1: the frozen Medium burial-thickness table (the ONE authority).
import { burialThickFor } from './toothGate';
// 261222-fhh Law 2: the relief grain-leveling constants and the frozen-radius law.
// 261222-sdc: the ONE thickness pressure taper (reliefTaper).
// 261222-vo7: the tilt across-axis twin feeds uTiltAcross from the recorded sample tilt.
// 261222-vo7 revision (UAT 2026-12-23): ridgeBasePress = the base deposit's
// pressure taper with the ridge split (identity at reliefEdge 0).
import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefDilute, reliefTaper, ridgeBasePress, thicknessGain, tiltAcross } from './toothGate';
// 261226-qeu (2026-12-25 artist ruling): the Blend tool law — the Blend
// stroke is the selected Medium surface-bristle stroke with palette pigment
// suppressed; blendWeight is the blend weight, blendSpread the footprint spread.
import { blendSpread, blendWeight } from './blendLaw';
// HOLD-WET (261123-vkb): the ONE visible settle formula (zero-import module)
// bounds the held awake window — never a second copy of the constants here.
import { aquarelleVisibleSettleTicks, SETTLE_TICK_MS } from './settleCap';
import { GL, type DoubleTarget, type Format, type Program, type Rect, type Target } from './gl';
import { History, type StepInfo, type StepKind } from './history';
import { DEFAULT_PAPER, linearRGB, PAPERS, type PaperPreset } from './papers';
import * as S from './shaders';
import { COEFFS, LEVEL_COEFFS, pigmentFromHex, type Pigment } from './spectral';
// 61-04: the published width-factor range lives in the pure spine module —
// one authority for the bound, shared by the profile law and this channel.
import { ANCHOR_WIDTH_MAX, ANCHOR_WIDTH_MIN } from '../vector/spine';
import { WET_THRESHOLD, isSheetWet } from './wetState';
// Phase 64 (D-14): the ONE perceptual Body curve, shared by the cover pass
// here and the scattering deposit — never a second inline curve.
import { bodyCurve, scatteringDeposit } from './scattering';
// quick 261209-q4m: the ONE stable stroke-heading law — the trace's anchored
// tip frame and the Studio cursor ring share it (preview = render).
import { advanceTravelHeading, TIP_CURVATURE_MAX_RADII, tipHeadingMinTravel, type TravelHeadingState } from './tipHeading';

export type Tool = 'brush' | 'water' | 'blender' | 'lift' | 'photoPrint';

/**
 * Phase 64 (v2.2.0) — the Viscosity law, recorded once here and applied at
 * exactly two sites inside `step()`:
 *
 *   VISCOSITY_DISSIPATION_GAIN = 12.0
 *     dissipation = exp(-dt * (3.0 - flow * 2.4 + viscosity * 12.0))
 *     The gain is ADDITIVE inside the exponent: viscosity can only raise the
 *     decay rate, never lower the pre-milestone floor, and never stands in
 *     for `flow` (which still drives deposition).
 *
 *   VISCOSITY_SPREAD_FLOOR = 0.012
 *     spread = 0.12 * (1 - viscosity * 0.9)   → 0.12 at 0, 0.012 at 1
 *     The diffusion floor is scaled, never crossed: a bounded 0..1 value can
 *     never make it negative.
 *
 * `viscosity` is 0..1, normalised by params.ts (the ONE canonical mapping);
 * 0 is neutral, so a project painted before the key existed renders
 * byte-identically. The value is consumed only while stepping fluid — never
 * in a settle or display pass — so a later change cannot re-process
 * already-settled pigment.
 */

/**
 * Phase 64 (v2.2.0) — paint thickness (`relief`):
 *
 * One document-resolution HALF_FLOAT_R target beside `wet` holds how thick the
 * paint lies on the sheet. Each brush dab deposits its own tip footprint scaled
 * by that dab's ink amount times the stroke's `emboss` (MED-14, the deposit law),
 * Lift erodes thickness with the same footprint and the same amount it erodes
 * pigment with, and the cover pass of spec 06 will draw at the same per-dab seam.
 * Thickness never flows: no advect, settle, dry, bleed or fill pass reads or
 * writes this target.
 *
 * Engine-internal state: thickness is rebuilt from the stroke script on replay
 * and is NEVER persisted — do not add a field for it to any project format, any
 * app persistence module or any Rust model.
 *
 * Undo carries it positionally in pool 0: allocateHistory()'s format list,
 * snapshotLayers() and travel()'s layer map list the thickness view as the same
 * entry. Edit all three together; if they disagree the atlas copy writes one
 * layer into another layer's target.
 *
 * 64-24 (D-24) adds the last-touch pair to the same lists as the fifth entry
 * (between the thickness and the coverage, so coverage stays last), and the
 * whole-document carry (captureWhole / uploadWhole / resizeDocument) carries it
 * as EXACT floats — `WholeDoc.layers` is a Uint16Array | Float32Array union.
 * 64-26 (WR-03): inside a WholeDoc the last-touch layer travels as AGES
 * (seconds before the capture), never raw stamps — a record captured on one
 * engine clock must restore correctly on another, and uploadWhole re-stamps
 * the ages on the receiving clock.
 *
 * Quick 261123-hr5 (signed Emboss): the canonical -100..100 band maps onto an
 * engine -1..1. The positive half is the deposit law above; the negative half
 * SUBTRACTS with the Lift blend law (destination minus the relief mask) under
 * the same footprint, so the artist smooths a dry impasto and keeps the paint.
 * The erode is gated ONLY by the recorded emboss sign — paint never auto-erodes
 * the relief under its own coverage (GAP-1). Undo needs no new site: the erode
 * draws after the dab's own ink pass protected the identical rect.
 */

/** All sliders are normalised 0..1 — except `wetSeconds` (SECONDS) and the signed `emboss`. */
export interface Params {
  size: number;
  water: number;       // how much water the brush carries
  load: number;        // pigment concentration on the brush
  flow: number;        // strength of the water's motion
  bleed: number;       // diffusion of pigment through wet paper
  dry: number;         // drying speed
  edge: number;        // tide-line darkening at drying edges
  granulation: number; // pigment settling into the paper grain
  lift: number;        // Lift per-dab erase amount (0..0.9)
  viscosity: number;   // Phase 64: medium thickness — raises dissipation, lowers spread (0..1)
  body: number;        // Phase 64: cover strength — declared here, consumed by its own plan (0..1)
  emboss: number;      // Phase 64: relief — SIGNED (-1..1): above 0 deposits thickness, below 0 erodes it
  reliefReplace: number; // quick 261220-owk: progressive Replace — the share of under-relief a deposit planes away (0..1, 0 additive)
  reliefEdge: number;    // quick 261222-vo7: edge-thickness ridge — raised lip at the stroke border (0..1, 0 = no rim; tilt-asymmetric)
  reliefPressure: number; // quick 261225-gdd: the pressure→thickness gain (0..1, 0.5 = today's ramp; reliefTaper stays the ONE deposit pressure authority)
  blendStrength: number; // 261226-qeu: the Blend stroke's blend weight (0..1, 0.5 default) — blendWeight -> pickupResponse on carrier pickup + gather smear
  dilution: number;      // 261226-qeu: the Blend stroke's dilution (0..1, 0.5 default) — blendSpread multiplies the shared brush radius
  blendIgnoreMask: number; // 261227-ctf: 1 = ignore the Blend blank-paper paint mask (0..1, default 1 = ON); bound to uBlendIgnoreMask in bindGather
  feather: number;     // 64-22: gather coverage-band width — widens §4.4 softness on a bristle response (0..1)
  pickup: number;      // 64-22: §3.1 carrier pickup rate — how much sheet paint a bristle lifts (0..1)
  refill: number;      // 64-22: §3.1 carrier refill rate — how fast a bristle refills from the load (0..1)
  wetSeconds: number;  // 64-22: last-touch wetness lifetime in SECONDS (>= 1) — declared here so the ONE mapping has one destination; consumed by 64-24
  edgeFade: number;    // 2026-11-27: GLOBAL transparency — the stroke layer's uniform alpha scale (0..1, 0 opaque)
  edgeFalloff: number; // RETIRED (2026-11-27): kept in the record set; the global law reads no shape bias
  edgeBlur: number;    // quick 261128-r9p: stroke-layer SPATIAL edge blur amount (0..1, 0 neutral by branch)
  edgeBlurFalloff: number; // quick 261128-r9p: edge-blur reach (0..1, 0.5 neutral band) — inert while edgeBlur is 0
  featherNoise: number;   // Spec 11: Feather noise — the break-up slider (0..1, 0.2 neutral: 0 clean edge, >0.2 erosion)
  featherFalloff: number; // Spec 11: Feather falloff — the opening AND grain body's shape bias (0..1, 0.5 shipped)
  // 2026-11-28 (the Fibers section): the drawn bristle trellis. `fiberWarp`
  // scales the seeded run-lattice displacement (1 = the shipped wave,
  // 0 = straight lattice); the three fiber arms overlay the brush's own
  // per-bristle lanes on the deposit (continuous absorbance, the pickup
  // field's 6-px cells, pigment value). Every arm is inert at its default.
  fiberWarp: number;
  fiberLine: number;
  fiberCell: number;
  fiberValue: number;
}

export const DEFAULT_PARAMS: Params = {
  size: 0.5, water: 0.6, load: 0.5, flow: 0.45, bleed: 0.5, dry: 0.4, edge: 0.5, granulation: 0.45,
  lift: 0.22,
  viscosity: 0,
  body: 0,
  emboss: 0,
  reliefReplace: 0,
  reliefEdge: 0,
  reliefPressure: 0.5,
  // 261226-qeu: the Blend defaults — half blend weight, half dilution.
  blendStrength: 0.5,
  dilution: 0.5,
  // 261227-ctf: ON by default — the 261226-qeu blank-paper gate is skipped
  // unless the artist turns the paint-mask option off.
  blendIgnoreMask: 1,
  feather: 0,
  // 261119-pod (D-A): the reference's §6 `mixing.pickup` default — 100
  // canonical, 1.0 here. ONE knob feeds the §3.1 carrier pickup (clamped
  // 0.75) and the §3.3 deposit smear (capped 0.8).
  pickup: 1.0,
  refill: 0.6,
  wetSeconds: 7,
  // 2026-11-27: amount 0 is the shipped opaque path; the falloff is retired.
  edgeFade: 0,
  edgeFalloff: 0.5,
  // quick 261128-r9p: blur 0 keeps the layer gate closed (neutral by
  // branch); falloff 0.5 is the neutral reach band.
  edgeBlur: 0,
  edgeBlurFalloff: 0.5,
  // Spec 11 (artist re-index 2026-11-27k): 20 canonical (0.2 here) is the
  // delivered base look and runs the NEUTRAL program; 0 is the clean edge;
  // above 20 the three-scale break-up rises. Falloff 50 is the shipped
  // opening (the pow is skipped).
  featherNoise: 0.2,
  featherFalloff: 0.5,
  // 2026-11-28 (Fibers): 1 = the shipped displacement; the three fiber arms
  // default 0 so a fresh session paints the shipped mark.
  fiberWarp: 1,
  fiberLine: 0,
  fiberCell: 0,
  fiberValue: 0,
};

/**
 * Phase 64 (MED-15) — emboss light state. Angles are DEGREES; the engine
 * converts them once at the drawDisplay boundary. Render-only: the light never
 * enters a stroke payload, a params snapshot or the painted pixels (D-08).
 */
export interface LightSettings { azimuth: number; elevation: number; intensity: number }

/**
 * The paint light's default, chosen by the artist (2026-12-19 ruling): azimuth
 * 35, elevation 39, intensity 1 — replacing the 2026-12-06/07/08 125/75/2
 * card. This drives the PAINT's shading response only; the sheet's grain is
 * lit by `paperLightFS`'s baked vector and does not follow the panel. The
 * triple is rounded to whole degrees (2026-11-28 ruling).
 */
export const DEFAULT_LIGHT: LightSettings = { azimuth: 35, elevation: 39, intensity: 1 };

export interface EngineCallbacks {
  /** The undo history changed: every step (oldest first) and how many of them are applied. */
  onHistoryChange?(steps: StepInfo[], index: number): void;
  /** Paper or reference state changed from inside the engine (undo, redo, a project opened). */
  onDocumentChange?(state: DocState): void;
  /** The active tool changed for the current stroke (pencil barrel / finger-as-water). */
  onStrokeTool?(tool: Tool | null): void;
  /** The view was zoomed or panned (`zoom` 1 = one document texel per CSS pixel). */
  onViewChange?(zoom: number, docSize: [number, number]): void;
  /** Studio record seam: one pointer sample entered the stroke (doc uv, y up). */
  onStrokeSample?(sample: { x: number; y: number; p: number; tx: number; ty: number; t: number }): void;
  /**
   * quick 261227-ikj UAT round 2: the per-sample pigment of ONE live pointer
   * sample (a coalesced event). Non-null rides the queued sample (`pig`) and
   * the 261111-wd6 pigFrom/pigTo ramp interpolates consecutive samples'
   * colours; null keeps the base pigment (`this.pigment`).
   */
  onSamplePigment?(event: PointerEvent): Pigment | null;
  /**
   * Studio record seam: the pointer stroke ended. `smoothRelief` (repurposed
   * by 67-02, PROJ-16, D-12..D-15) is true for a Shift-held relief-only
   * erosion stroke — the recorded stroke must replay as the dig, never as
   * paint. 2026-12-28 UAT round 4 + 2026-12-29 orb: `photoFluid` is true for a
   * watercolor photo-print stroke pressed without Cmd (the normal press) —
   * the fluid reveal (the dab pushes wet + velocity so the sim advects the
   * photo wash); Cmd held at the press is the plain print. The stroke object
   * is already nulled when this fires, so the flags ride the arguments.
   */
  onStrokeEnd?(tool: Tool, smoothRelief?: boolean, photoFluid?: boolean): void;
  /**
   * 261028-k03b: one applied Lift dab (doc uv y up, radius in document
   * heights, amount = the effective per-dab erase). The Studio previews it on
   * the cached base so a lift on a cooked frame erases while the user draws.
   * 261028-k03c: `angle` is the tip angle in radians (y up — the same value
   * `brushAngle` resolved and the shader bound as uAxis), so the cached-base
   * preview can reproduce the erased shape.
   */
  onLiftDab?(x: number, y: number, r: number, amount: number, angle: number): void;
}

export type ExportFormat = 'png' | 'jpeg' | 'webp';
/**
 * `pigment` (SPIKE 001) is the LIVE COMPOSITOR view: straight-alpha pigment
 * whose alpha is 1 - min(rgb) — the same law the committed cached base converts
 * to (2026-11-21 live/committed parity; the former coverage term is retired).
 * The established `transparent` stays the OPAQUE transmittance the cache stores
 * and composites with multiply.
 */
export type ExportBackground = 'transparent' | 'paper' | 'white' | 'pigment' | 'coverage' | 'reliefShade';
/** `texture` false exports the paper (or white) as a flat sheet; true uses the on-screen texture strength. */
export interface ExportOptions { format: ExportFormat; background: Exclude<ExportBackground, 'coverage'>; quality?: number; texture?: boolean }

/** Placement of the reference image in document uv (y up): origin and size. */
export interface RefRect { x: number; y: number; w: number; h: number }

export type LayerId = 'inkA' | 'inkB' | 'fixedA' | 'fixedB' | 'wet' | 'relief' | 'cover' | 'lastTouch' | 'marker';

/**
 * The paint layers as half floats (RGBA for ink and fixed, one channel for wet), cropped
 * to `rect`, the texel rect holding everything ever painted (null: a blank sheet).
 * 64-24: `lastTouch` is EXACT float32 — the cleared sentinel is one week old, which a
 * half-float round-trip would clamp at 65504 and every restored sheet would read as
 * touched — so the record's value type is the union.
 */
export interface WholeDoc { w: number; h: number; rect: Rect | null; layers: Record<LayerId, Uint16Array | Float32Array> }

/** LIVE-SEED CACHE (2026-11-22): an exact sheet capture the host can restore. */
export interface SheetSnapshot {
  whole: WholeDoc;
  bristleContent: boolean;
  /** Solid Bristle Q2b (261206-gjh): whether the sheet's per-texel solid-surface
   *  marker holds any nonzero texel — RE-DERIVED from the uploaded bytes, so an
   *  adopted bake sheet keeps the study surface exactly where the marker says
   *  (mirrors `bristleContent`). */
  markerContent: boolean;
  /** 261123-pee: the wet truth rides the sheet so an adopted wet bake sheet
   *  reads wet to the Water gate and stays dryable. Peak standing water (0 on
   *  a dry sheet) and the water AGE (`wetAgo`) — seconds before the capture,
   *  the same clock-free convention as the last-touch record; Infinity when the
   *  sheet was never wet. */
  wetPeak: number;
  wetAgo: number;
}

/** Document-level state that undo tracks besides the paint. */
export interface DocState {
  paperId: string;
  paperStrength: number;
  reference: { image: HTMLCanvasElement | null; rect: RefRect; opacity: number; visible: boolean };
}

/** Everything needed to bring a painting back exactly as it is. */
export interface DocumentSnapshot {
  whole: WholeDoc;
  paper: { id: string; seed: number; origin: [number, number]; scale: number; strength: number };
  wet: { wetAgo: number; wetPeak: number; active: Rect | null; painted: Rect | null };
  reference: DocState['reference'];
  view: { zoom: number; pan: [number, number]; fitted: boolean };
}

/** How the display shader composites: on screen (with the reference) or for an export. */
// `transparent` is the OPAQUE transmittance export/capture (storage format);
// `pigment` is the compositor DISPLAY mode (straight-alpha pigment, round 2).
const MODE = { screen: 0, paper: 1, transparent: 2, white: 3, pigment: 4, reliefShade: 5 } as const;
// Phase 67 (PROJ-14): reliefShade = 5 exports the encoded relief shade/glint channels.
const MAX_REF_SIDE = 4096;
// Phase 64: the emboss gradient is one document texel wide with this fixed
// bump scale — a document-space constant, never a function of zoom (D-13).
//
// Was GATED OFF at 0 on 2026-11-23. At 0 the display normal is flat AND
// `litDelta` is 0 (both terms carry the bump), so `shade` is exactly 1 and the
// emboss is inert — the deposit still records thickness, nothing is displayed.
// The shipped shading is a first-order heightmap term: a one-texel central
// difference over a grain-gated field turns to high-frequency speckle as
// strokes accumulate and `clamp(1 + litDelta, 0.0, 1.5)` drives any steep slope
// to pure black. 261128-fm3: the display now folds a fixed-view Blinn sheen
// (the half-vector is built once per draw in drawDisplay) into the SAME shade,
// so a crest can catch a soft highlight; the term is still a first-order
// heightmap with no new fetch, and its constants live in shaders.ts.
// 2026-11-27 (artist's live ruling): lit again for a low-value test — the
// Emboss row returns at 0..4, so the shade stays subtle and the artist can
// re-judge a light impasto on the Gouache medium. A new renderer spiked
// against a real impasto reference still replaces the display term later.
const RELIEF_BUMP = 1.0;
// Phase 64 post-delivery tuning (UAT): Body must read as a true cover and the
// emboss as a relief the user can see, without touching the delivered colours.
// Three separate multipliers, never a change to the shared curve:
//   COVER_GAIN     lifts the ORDER pass only; the scattering deposit keeps the
//                  un-gained curve, so the delivered colour reconstruction is
//                  bit-for-bit unchanged.
//   RELIEF_GAIN    deepens the thickness a dab deposits.
//   RELIEF_ERODE   the share of that thickness the stronger cover erodes: at
//                  the full cover amount a stroke would erase its own previous
//                  dabs' relief, flattening the emboss it is meant to raise.
//
// Post-UAT (2026-11-17): the emboss follows the stylus. A light touch lays a
// thin film and a hard press the delivered depth; displayFS's gain is lowered
// from 3.0 to 2.3, so even a full press stays under the earlier, too-strong
// look, and existing relief bytes need no repaint.
const COVER_GAIN = 2;
// SPIKE 001: the coverage term's per-dab medium optical density. Coverage is a
// property of the PAINT FILM (Body x the dab's paint volume), never of the
// pigment's absorbance — rev-4 derived it from the pigment, so a near-white
// pigment (layer alpha ~0.06) could never cover. With this constant a
// full-pressure dab at Body 100 covers `1 - exp(-8 * amount)` of the underlayer
// per dab (amount ~0.08 -> ~0.48), and overlapping dabs compose to the union.
const COVER_MEDIUM_DENSITY = 8;
const RELIEF_GAIN = 1.5;
const RELIEF_ERODE = 0.5;
/**
 * Quick 261123-hr5 (signed Emboss): the negative half of the Emboss row
 * subtracts thickness through the Lift blend law. This gain scales the erode
 * mask; calibrated on the probe so one normal pass at -15 at least halves a
 * +15 impasto's band relief on BOTH masks (reliefFS and the bristle gather)
 * while keeping the pigment under it.
 */
const RELIEF_ERODE_NEGATIVE = 20;
/**
 * Post-UAT (GAP-1, 2026-11-19): on the BRISTLE path Body is the paint's
 * OPACITY — the share of the pixel the deposited film takes over — not a
 * separate erode mask. It scales the coverage target the deposit lerps
 * toward, so Body 100 reaches a fully opaque film and Body 0 leaves a
 * half-opaque glaze. The floor is not zero because Body is absent (canonical
 * 0) on every recorded pre-64 stroke and in the committed Body-0 gates: a
 * bristle stroke must still deposit its paint there. The sixth-power
 * `bodyCurve` stays the non-bristle order curve (D-14), untouched.
 */
const BRISTLE_BODY_ALPHA_FLOOR = 0.5;

/** 261226-qeu: the zero pigment coefficient row bound by a Blend dab. */
const ZERO_PIGMENT = [0, 0, 0, 0, 0, 0, 0] as const;

// quick 261203-h8x follow-up (spike 008's thread regime): the tip's along
// stretch. One tip height spans 2·L·half-widths. L=1 is the handoff's
// dash/projector regime (the tip repeats every 2·hw); L≈100–300 gives the
// smooth threads the workbench measured. quick 261207-hnq: the value now
// lives in the engine's tuning bag (DEFAULT_SOLID_TUNING.alongStretch, still
// 150 unless the Medium panel moves it).

// 61-04: `w` is the per-sample width factor (VEC-03). It rides the queued
// sample — never a mutable engine field — so a sample can only ever be
// stamped at its own width, even when the queue drains late. 1 = today's
// footprint, so a stroke with no width profile is byte-identical.
// 261111-wd6: `pig` is the per-sample pigment (per-vertex colour). Absent
// means the stroke's base pigment stays authoritative — today's exact
// deposit — and it rides the same queued-sample law as `w`.
// 261227-ikj UAT round 2: live pointer samples carry `pig` too (the host
// seam's per-sample colour) — the 261111-wd6 ramp is the ONE per-sample
// pigment law, live and scripted alike.
interface Sample { x: number; y: number; p: number; t: number; tx: number; ty: number; w: number; pig?: Pigment }

/**
 * quick 261211 (tip-fan-apex-returns, artist decision 2026-12-11): one dab
 * held by the look-ahead stamp buffer. Every stamp input a later sample can
 * move is snapshotted at queue time, so the delayed stamp is byte-identical
 * to an immediate one except for the tip frame it deliberately adopts at
 * flush time (the one heading law, evaluated a moment later).
 */
interface HeldDab {
  x: number; y: number;
  pr: number;
  vx: number; vy: number;
  widthFactor: number;
  colorFraction: number;
  amountScale: number;
  travelled: number;
  speed: number;
  sizePr: number;
  replaceDrive: number;
  dx: number; dy: number;
  azimuth: number | null;
  // 261222-vo7: the recorded pen tilt (raw sample tx/ty) the edge ridge's
  // across-axis asymmetry reads at stamp time.
  tiltX: number; tiltY: number;
  pigFrom: Pigment | null;
  pigTo: Pigment | null;
  // quick 261211 v3/v6: the ONE heading law's state at queue time — the ANGLE
  // and the CURVATURE this dab would have stamped with in place. A flush with
  // no corner re-applies both, so the delay alone never changes the frame:
  // the v6.1 probe disproved the flush-time curvature read (it spread the
  // apex's turn onto trailing-angle dabs and multiplied the artist's S-wave
  // fan), and the analytic read already foreshortens moderate bends. The
  // CORNER adoption is the one anticipation: at a clamp-saturating crossing
  // the whole held footprint adopts the crossing frame (rewritten in place —
  // see `sealed`).
  frameAngle: number;
  frameK: number;
  // 2026-12-11 resume session: set when a clamp-saturating crossing committed
  // this dab to the crossing frame. Once sealed, a LATER crossing never
  // rewrites it — it stamps exactly as the old one-tick corner burst would
  // have stamped it, just drained at its own age. The commit is what keeps
  // the pipeline fed (no post-corner freeze) without changing the settled
  // per-dab frame assignment.
  sealed?: boolean;
  // The dab's own footprint radius: how far the stroke may travel while this
  // dab waits. Bounds the delay to one footprint (the fan's reach).
  holdArc: number;
}

interface Stroke {
  pointerId: number;
  pointerType: string;
  tool: Tool;
  started: boolean;
  ending: boolean;
  x: number; y: number;       // where the drawn stroke currently ends (uv)
  cx: number; cy: number;     // latest smoothed sample: the curve's control point, drawn up to on the next sample
  pr: number;                 // pressure at (x, y), so pressure ramps along each curve
  t: number;                 // time of last sample (ms)
  speed: number;              // doc heights / second
  simPressure: number;        // pressure stand-in for mice and fingers
  sizePr: number;             // REAL pen pressure for the dynamic-size row (0 = no pen: mouse/touch)
  replaceSpeed: number;       // dedicated ~0.15 s speed EMA for the Replace drive (no-pen pointers)
  replaceDrive: number;       // per-sample lightness drive: 1 - pen pressure (pen) or speedDrive(replaceSpeed) (mouse/touch)
  carry: number;              // distance travelled since the last stamp (doc heights)
  travelled: number;
  moved: boolean;             // received movement this frame
  dx: number; dy: number;     // smoothed direction (aspect-corrected, unit-ish)
  angle: number;              // tip angle of the last dab (radians, doc frame)
  azimuth: number | null;     // pen tilt direction, when the pen is tilted enough to tell
  tiltX: number;              // 261222-vo7: recorded pen tilt X of the latest sample (raw tx)
  tiltY: number;              // 261222-vo7: recorded pen tilt Y of the latest sample (raw ty)
  // 61-04: the width factor of the sample being deposited and the one before
  // it. Dabs interpolate between the pair, so a taper has no step at the
  // sample boundary; both are 1 for a stroke without a width profile.
  widthFrom: number;
  widthTo: number;
  // 261111-wd6: the per-sample pigment pair, mirroring the width pair. Dabs
  // interpolate between them so a per-vertex colour has no step at the
  // sample boundary. Both null = the stroke paints with `this.pigment`.
  pigFrom: Pigment | null;
  pigTo: Pigment | null;
  // 67-02 (PROJ-16, D-12..D-15): Shift held at the press = a relief-ONLY
  // erosion stroke (the dig). Fixed at stroke start from the pointer's
  // shiftKey and never re-read mid-stroke, so a late modifier change cannot
  // switch a painting stroke into an erosion one (or back). Replayed strokes
  // carry it from the recorded script.
  smoothRelief: boolean;
  // 2026-12-28 UAT round 4 + 2026-12-29 orb: a WATERCOLOR photo-print press
  // without Cmd (the normal press) = the FLUID reveal — the dab pushes wet +
  // velocity (and the watercolor relief dilution) so the sim advects and mixes
  // the photo wash. Cmd held at the press is the PLAIN print. Fixed at stroke
  // start like smoothRelief; replayed strokes carry it from the recorded
  // script (photoFluid).
  photoFluid: boolean;
  // quick 261230-suy: pointerdown-only — true ONLY when the pointerdown Cmd
  // override retools a spray press to `photoPrint` (the ONE neutral tip: no
  // scatter, no seeded draws, no tip colours). A brush stroke never carries a
  // bag into print. Fixed at stroke start like smoothRelief; NEVER recorded
  // (replay strokes enter via scriptBegin → false).
  sprayCmdPrint: boolean;
  // 261222-fhh Law 2: the per-stroke equalization radius in doc px, frozen at
  // stroke start from the start radius (clamped 4..20 px); 0 until beginLevel.
  levelRadiusPx: number;
  // 261222-fhh Law 2 (direct path): a Medium burial stroke without an open
  // layer leveling its own gather passes (set by beginLevel-like routing).
  directLevel: boolean;
  // quick 261209-q4m: the stable heading state — the held tip angle and the
  // accumulated net-chord window (see tipHeading.ts). Sample geometry only,
  // so the live stroke, the bake replay and a re-render agree.
  tipHeading: TravelHeadingState;
  tipStableCurvature: number;
  // quick 261211 (tip-fan-apex-returns): the look-ahead stamp buffer — the
  // dabs of each trace's last footprint held back for the next path points,
  // then stamped with the frame the turn brought. Live pointer strokes on the
  // study tip arm only; absent everywhere else (scripted records, replay).
  heldDabs?: HeldDab[];
  /** debug projection-pressure-size: the stamp-mode (tipOffset 0) impression's
   *  origin snapshot, recorded at first contact. Later samples compare their
   *  real pen pressure against `peak`; a strictly higher one reverts the
   *  impression and re-stamps it here at the peak. */
  impression?: ImpressionState;
  /** end-cap-du-brush (2026-12-25, UAT #5): bounded history of each
   *  processed brush sample's footprint radius — the body radius is its
   *  maximum (see recordEndRadius / holdTailSample). */
  endRadii?: number[];
  /** end-cap-du-brush (2026-12-25, UAT #5): END-CAP TAIL samples — raw
   *  queued samples whose footprint fell below BRISTLE_END_CAP_FULL_FRAC of
   *  the body radius and were held back instead of stamped (see
   *  holdTailSample / flushTailSamples). */
  tailSamples?: Sample[];
}

/**
 * debug projection-pressure-size: everything the first-contact stamp read from
 * the live stroke at touch-down, so a re-stamp at a higher pressure reproduces
 * a first-contact impression stamped at that pressure (both pressure levers:
 * the pen pressure and the Render-tab Pressure size row).
 */
interface ImpressionState {
  x: number; y: number;
  widthFactor: number;
  pigFrom: Pigment | null;
  pigTo: Pigment | null;
  dx: number; dy: number;
  azimuth: number | null;
  tiltX: number; tiltY: number;
  /** The tip frame the first-contact stamp used (finite by construction). */
  frameAngle: number; frameK: number;
  tipHeading: TravelHeadingState;
  tipStableCurvature: number;
  /** Pre-stamp water clock, put back before the re-stamp so wetPeak/lastWet
   *  match a fresh impression rather than stacking onto the reverted one. */
  wetPeak: number; lastWet: number;
  /** Highest real pen pressure stamped so far (0..1). */
  peak: number;
}

/** 61-04 / T-61-11: bound a scripted width factor and default a bad one. */
function scriptWidthFactor(value: number): number {
  return Number.isFinite(value) ? clamp(value, ANCHOR_WIDTH_MIN, ANCHOR_WIDTH_MAX) : 1;
}

const DEG = Math.PI / 180;
const SCRIPT_POINTER = -1;

/**
 * Scripted samples keep the live "no pen pressure" sentinel so a replayed
 * mouse/trackpad stroke derives pressure from speed like the pointer path.
 * Clamping the sentinel to the floor made every replayed dab minimum-pressure
 * (pale, thin, under-wet) — the Play-vs-paint mismatch.
 */
function scriptPressure(p: number): number {
  return p < 0 ? -1 : clamp(p, 0.02, 1);
}

interface StepMeta {
  wetAgo: number; wetPeak: number; active: Rect | null; painted: Rect | null;
  doc: DocState;
  /**
   * FIX 2c / Q2b (261206-gjh): the sheet-sticky content flags as they were
   * BEFORE the step. Undo/redo restores them beside the tiles, so undoing a
   * Clear brings back the bristle edge law AND the solid-surface program
   * together with the marker bytes (a flag left stale would render restored
   * bristle-solid paint through the neutral display program).
   */
  bristleContent: boolean;
  markerContent: boolean;
  /** Boundary (resize) steps: the whole sheet as it was, and where its paper sat. */
  whole?: WholeDoc; paperOrigin?: [number, number];
}
const STROKE_LABEL: Record<Tool, string> = { brush: 'Brush stroke', water: 'Water', blender: 'Blend', lift: 'Lift', photoPrint: 'Photo print' };
/**
 * 2026-11-20 (artist): the synthetic (pressureless pointer) speed → pressure
 * map. Speed is in document heights per second and every drawing stroke is
 * several units, so the ported 0.95 slope pinned the WHOLE body to the 0.12
 * floor: with the contact law (FAST 0.42 × pen) that is below every bristle's
 * touchReach (0.27..0.9), so moving dabs printed nothing and only the still
 * start/release reached the SLOW pressure — the artist's empty body with a
 * block at each end. A mouse keeps a print-capable ~0.9 while moving; the
 * speed response rides the contact law's SLOW/FAST ramp instead.
 */
const SIM_PRESSURE_SLOPE = 0.1;
const SIM_PRESSURE_FLOOR = 0.9;
/**
 * 2026-11-20 (artist's release block): the speed EMA's time constant, in
 * 1/seconds. The ported 10/s (100 ms) resolved a normal release deceleration
 * into the SLOW contact pressure within two or three samples, and the start's
 * acceleration likewise — every stroke began and ended with a full-footprint
 * patch the body did not have (the artist's "cap", present with pen and
 * mouse). 0.6/s (~1.7 s window) makes speed a LONG-window quantity: within a
 * normal stroke the contact pressure is steady, so the mark is one consistent
 * band; only a sustained fast or slow motion moves it. Measured on the live
 * pointer path: the caps are gone and the stroke reads uniform.
 */
const SPEED_SMOOTHING = 0.6;

// end-cap-du-brush (2026-12-25, UAT #5): bound on the per-stroke radius
// history (s.endRadii). 192 samples covers a couple of seconds of tablet
// input — ample for the body radius (the history's maximum) to keep the
// full body width across a lift, and for the tail hold to compare against
// it.
const END_CAP_SAMPLE_HISTORY = 192;

// quick 261221-fte: the dedicated ~0.15 s speed EMA the Replace drive reads
// for pressureless pointers — separate from the long-window pressure EMA
// above. Start anchors (doc-heights/s, linear): slow → 0 additive, fast → 1
// replace.
const REPLACE_SPEED_SMOOTHING = 1 / 0.15;
const REPLACE_SPEED_LO = 1.0;
const REPLACE_SPEED_HI = 4.0;

// WebGL2 enum values inlined so this module imports without a WebGL2
// global (tests / SSR). Values are fixed by the WebGL2 spec.
const GL_RG16F = 0x822f, GL_R16F = 0x822d, GL_RGBA16F = 0x881a, GL_RG32F = 0x8230, GL_R32F = 0x822e;
const GL_RG = 0x8227, GL_RED = 0x1903, GL_RGBA = 0x1908, GL_RGBA8 = 0x8058;
const GL_HALF_FLOAT = 0x140b, GL_UNSIGNED_BYTE = 0x1401, GL_FLOAT = 0x1406;
const HALF_FLOAT_RG: Format = { internal: GL_RG16F, format: GL_RG, type: GL_HALF_FLOAT };
const HALF_FLOAT_R: Format = { internal: GL_R16F, format: GL_RED, type: GL_HALF_FLOAT };
const HALF_FLOAT_RGBA: Format = { internal: GL_RGBA16F, format: GL_RGBA, type: GL_HALF_FLOAT };
const RGBA8: Format = { internal: GL_RGBA8, format: GL_RGBA, type: GL_UNSIGNED_BYTE };
const FLOAT_RG: Format = { internal: GL_RG32F, format: GL_RG, type: GL_FLOAT };
// 64-24 (D-24): the last-touch field is EXACT float — its cleared value is a
// one-week sentinel (−604800 s), outside half-float's 65504 range, so an R16F
// target would silently clamp it and every texel would read as freshly touched.
const FLOAT_R: Format = { internal: GL_R32F, format: GL_RED, type: GL_FLOAT };
const FILL_WATER_LEAD = 10;    // px the water runs ahead of the pigment in a bucket fill
const FILL_WIDTH = 24;         // px over which a bucket fill's front ramps up
const FILL_JITTER = 3;         // px the paper grain roughens a bucket fill's front

const SIM_BASE = 256;          // short side of the velocity / pressure grid
const PRESSURE_ITERATIONS = 20;
const SCREEN_DOC_LONG = 2048;   // a "screen" sheet follows the window, within these limits
const SCREEN_DOC_SHORT = 1536;
const MAX_DOC_LONG = 3072;     // pigment / water grid limits (live state: ~56 bytes per texel)
const MAX_DOC_PIXELS = 4_200_000;   // (plus an undo atlas of ~52 bytes per texel)
export const MIN_DOC_SIDE = 256;
export const MIN_ZOOM = 0.02;
export const MAX_ZOOM = 32;
const FIT_PADDING = 24;        // CSS px around the sheet when zoomed to fit
const PAN_KEEP = 48;           // CSS px of the sheet that always stays on screen
const FIX_DURATION = 1.2;
// 64-24 (D-24): `LAST_TOUCH_DRY_SECONDS` — the last-touch field's one-week
// cleared sentinel — is declared in `bristles.ts` with the module's other
// laws and imported above; a second declaration fails the package scan.
const MASK_BLOCK = 16;         // texels per wet-mask cell
const MASK_EVERY = 10;         // frames between wet-mask readbacks that trim the active rect
const MASK_MARGIN = MASK_BLOCK + 8;
const PROTECT_MARGIN = 24;     // texels around a dab / fill band saved for undo, where its water and pigment spread to
// quick 261128-r9p: the Edge-blur calibration — document texels per 0..1 param.
// The radius keeps its declared 16..32 retune band; any in-band retune is
// recorded in the SUMMARY with its measured reason. The exports let the
// probe's region spec and the source pins read the shipped values.
export const EDGE_BLUR_RADIUS_MAX = 24;  // band 16..32: outer-ring radius at blur 100
// quick 261129-fxe (D-06, artist live UAT 2026-11-29): the rim-mask reach is a
// 4..16 RAMP, never 0..40. Measured live: the old 40 ceiling put every reach
// probe OUTSIDE the mark from anywhere on a ~40 px stroke, so the mask
// saturated to 1 across the whole brush and falloff 100 read as a uniform
// blur; a 0 floor put every probe on the point itself, so falloff 0 covered
// only the 1-2 anti-aliased texels and read as no blur at all. The 4-texel
// floor softens the contour at every falloff; the 16-texel cap keeps the band
// a deep EDGE band on a ~48 px stroke (the exact-zero core stays byte-
// identical) while still covering any brush wider than ~32 px.
export const EDGE_BLUR_REACH_MIN = 4;    // rim-mask reach at falloff 0 (the contour floor)
export const EDGE_BLUR_REACH_MAX = 16;   // rim-mask reach at falloff 100 (the band cap)
const DESK = [1, 1, 1];      // the table the sheet lies on (sRGB)
const PAPER_UNITS = 1100;      // paper features are drawn for a sheet this many texels tall

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Replace speed drive: fast → 1 replace, slow → 0 additive.
function speedDrive(speed: number): number {
  return clamp((speed - REPLACE_SPEED_LO) / (REPLACE_SPEED_HI - REPLACE_SPEED_LO), 0, 1);
}

/** A sheet size within the memory limits: the same shape, scaled down if too big. */
export function clampDocSize(w: number, h: number, maxSide = MAX_DOC_LONG): [number, number] {
  w = Math.max(MIN_DOC_SIDE, Math.round(w) || MIN_DOC_SIDE);
  h = Math.max(MIN_DOC_SIDE, Math.round(h) || MIN_DOC_SIDE);
  const s = Math.min(1, Math.min(MAX_DOC_LONG, maxSide) / Math.max(w, h), Math.sqrt(MAX_DOC_PIXELS / (w * h)));
  return [Math.max(MIN_DOC_SIDE, Math.round(w * s)), Math.max(MIN_DOC_SIDE, Math.round(h * s))];
}

const union = (a: Rect | null, b: Rect): Rect =>
  a ? { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) } : { ...b };

/**
 * Per-draw-buffer blend for the stroke layer's two-attachment film write.
 * WebGL2 does NOT expose ES 3.0's `blendFunci` / `blendEquationi` on the
 * context (measured: this Chrome's WebGL2RenderingContext has neither); they
 * live on the OES_draw_buffers_indexed extension under the `…OES` spellings,
 * and a few early WebGL2 builds had them as core. Both shapes are normalised
 * through this interface; when neither exists the caller runs the same law as
 * two single-attachment draws instead (see `layerBlend`).
 */
interface PerBufferBlend {
  blend(buf: number, src: number, dst: number): void;
  equation(buf: number, mode: number): void;
}

export class WatercolorEngine {
  params: Params = { ...DEFAULT_PARAMS };
  tool: Tool = 'brush';
  pigment: Pigment = pigmentFromHex('#2338a8');
  // quick 261124-iq9: the Studio passes an explicit brush; the everyday round
  // is the fallback (the retired dry-stick lookup resolved here too).
  brush: Brush = buildBrush(BRUSH_PRESETS.find((p) => p.id === 'round') ?? BRUSH_PRESETS[0]!);
  /** quick-261115-oh9: the untextured silhouette a lift stroke erases with (see setLiftBrush). */
  private liftBrush: Brush | null = null;
  /** Once an Apple Pencil / stylus is seen, fingers paint with clear water. */
  fingerIsWater = true;
  /** When false, pointers on the paper are ignored (another tool, e.g. text, is driving it). */
  interactive = true;
  /** Footprint scale of the scripted stroke in progress (see scriptBegin). */
  private scriptScale = 1;
  // 261111-wd6: the pigment `configure()` installed for the active scripted
  // stroke. Per-sample colours are swapped in around each stamp and this is
  // restored afterwards, so a sampled colour can never leak into the next
  // stroke, a bucket fill, or the live path.
  private strokeBasePigment: Pigment | null = null;
  /** Reused interpolation target — a per-sample pigment allocates nothing. */
  private readonly scratchPigment: { coeffs: Float32Array } = {
    coeffs: new Float32Array(COEFFS),
  };
  private nav = false;
  /** Deterministic bake seam: seeded RNG (A2). Defaults to Math.random for live. */
  private rng: () => number = Math.random;
  /** Deterministic bake seam: virtual clock in ms. Defaults to performance.now(). */
  private clock: () => number = () => performance.now();
  /** When true, schedule() is a no-op — the host drives tick(dt) (bake). */
  private manual = false;
  /**
   * 2026-11-21 LIVE-SEED: while off, engine changes record NO undo step and
   * no history tiles (beginStep / protect are no-ops). The live sheet is
   * seeded by replaying the committed script THROUGH THIS ENGINE; that replay
   * is the committed base, not an artist action, so it must not push a Dry /
   * Stroke step into the undo memory.
   */
  private stepRecording = true;
  /**
   * 2026-11-20: the last-touch field is float32, and the LIVE clock is
   * performance.now() in seconds (~1.7e6). At that magnitude f32 resolves
   * ~0.25 s, so strokes painted quickly apart stored IDENTICAL stamps and
   * the wetness age was wrong. Every last-touch timestamp is therefore
   * relative to this base: small values, microsecond precision.
   * The bake's virtual clock (0-based) is unchanged behaviourally.
   */
  private timeBaseMs: number | null = null;

  /** Seconds on the engine-relative clock — the ONE time base for last-touch. */
  private nowSec(): number {
    const now = this.clock();
    if (this.timeBaseMs === null) this.timeBaseMs = now;
    return (now - this.timeBaseMs) / 1000;
  }

  private tipTextures = new Map<string, WebGLTexture>();
  private paperPreset: PaperPreset = DEFAULT_PAPER;
  private paperSeed = 0;
  /** 64-21: an explicit sheet seed (null = roll one per sheet, the pre-64-21 law). */
  private paperSeedPin: number | null = null;
  private paperStrength = 1;
  /** 261222-fhh UAT: the DOM fond under the live canvas is this engine's own
   *  paperSheet at texture coefficient 1 — the surface display arms pre-compensate
   *  the live transmittance against it (uPaperFond 1). Off by default: exports and
   *  every non-aligned consumer keep the shipped output exactly. */
  private paperFondAligned = false;
  /** quick 261222-tgt: the paper-level emboss amplitude (uPaperEmboss, 0..2,
   *  default 0.3) — the paper tooth never rides the stroke's Emboss gain. */
  private paperEmboss = 0.3;
  private paperScale = 1;                           // paper units per texel, fixed when the sheet is made
  private paperOrigin: [number, number] = [0, 0];   // where the sheet sits in the paper's field (texels)
  // Phase 64: the emboss light, in degrees (converted at drawDisplay). Render-only.
  private light: LightSettings = { ...DEFAULT_LIGHT };
  // quick 261207-hnq: the Solid Bristle tuning bag — render-only, spread-copied
  // from the shared defaults so a session's tuning can never mutate them.
  private solidTuning: SolidTuning = { ...DEFAULT_SOLID_TUNING };
  // reference image: shown under the paint on screen only, never exported
  private ref: { tex: WebGLTexture; aspect: number; src: HTMLCanvasElement } | null = null;
  private refRect: RefRect = { x: 0, y: 0, w: 1, h: 1 };
  private refOpacity = 0.5;
  private refVisible = true;
  private lastDir: [number, number] = [1, 0];      // direction of the last stroke, for the first dab
  private lastAngle = 0;                            // tip angle shown by the hover cursor
  private tipStrokeAngle = 0;                       // the stroke's own direction (rad), for the anchored tip frame
  private tipCurvature = 0;                         // the stroke's turning rate (1/doc heights), tip-only
  /**
   * v6.4 (2026-12-11, the artist's direction after the v6.3 UAT): the corner
   * tip fade dose — 1 while a dab the corner seal ADOPTED is being stamped
   * (flushHeldDabs sets it per sealed dab and restores 0 in its finally), 0
   * on every other stamp. gatherProgram selects the corner surface
   * permutation on dose > 0; the shader dissolves the chip's hard along-ends
   * under it. A scripted stroke never seals, so the replay/bake/export path
   * can never carry a nonzero dose.
   */
  private tipCornerFade = 0;
  private tipFrameExact = false;                    // the trace supplied the stable frame for this stamp
  // 261229-fu7: the projected-dab tip colour source — the per-tip photo
  // pigment seam. A live stroke installs the app's photo sampler, a replay
  // installs resolveTipColorFeed(tipColors); null = every tip keeps the
  // stroke's base pigment. Only consulted when the brush carries a photoTips
  // bag (a bag-absent stroke never calls it and never draws its rng).
  private tipColorSource: ((u: number, v: number) => string | null) | null = null;
  // 261229-fu7: one-entry pigment memo — the last hex the source returned
  // and its Pigment object, so a colour region shares ONE Pigment across
  // every tip and dab (never one allocation per tip).
  private tipPigmentHex: string | null = null;
  private tipPigment: Pigment | null = null;
  // 261222-vo7: the per-dab recorded tilt the gather's uTiltAcross reads
  // (stamp snapshots it from the stroke sample; held dabs carry their own).
  private dabTiltX = 0;
  private dabTiltY = 0;
  // 261226-qeu: the current dab is a Blend dab (stamp() snapshots the tool).
  private dabBlend = false;
  // quick 261228-fmr: the current dab is a photo-print dab (stamp() snapshots
  // the tool): the photo-base pixel is deposited through the tip shape,
  // pressure-scaled alpha and relief — no wet, no splat, no snapshot.
  private dabPhotoPrint = false;
  // quick 261228-jgk: the current photo-print dab's AUTHORED pressure (the
  // per-sample pr, clamp01'd — non-finite -> 0). bindGather's print branch
  // binds it to uEdgePress, the printPress input of PRINT_ALPHA; the gather's
  // contact uPressure stays untouched (pinned at 1 by Medium's pressureLink 0).
  private dabPhotoPrintPress = 0;
  // quick 261230-jsj: the Cmd-print spray marker — armed by the layer ONLY
  // while Photo spray is live (`setPhotoSprayArmed`). The dab brush carries the
  // SAME photoTips bag with the normal colour and must never become a photo
  // print, so the pointerdown Cmd gate reads THIS flag instead of the bag;
  // fail-closed default false (no layer arm -> no Cmd print).
  private photoSprayArmed = false;

  private g: GL;
  private gl: WebGL2RenderingContext;
  private programs: Record<string, Program>;
  /**
   * Spec 11 (the identity gate): the law-bearing gather programs, compiled on
   * first use. The shipped programs above stay the NEUTRAL (pre-change) text,
   * so a session that never touches the two new sliders runs exactly the old
   * bytes; moving one compiles these once and binds them from then on.
   */
  private gatherLaw: Record<
    'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker',
    Program
  > | null = null;
  /**
   * Solid Bristle Q2 (261206-dui) + quick 261209-fze: the gather programs
   * whose tooth operand reads the sheet's paper.g. Compiled on first use and
   * selected SURFACE-STRICT (`isSurfaceBristleResponse(this.brush)`, never
   * the sheet flag), so every non-surface caller (Pen 1B included) keeps the
   * shipped neutral/extended gather bytes. Q2b adds the marker stamp so the
   * law is written by the SAME gather permutation the deposit ran.
   */
  private gatherSurface: Record<
    'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker',
    Program
  > | null = null;
  /**
   * v6.4 (2026-12-11, tip-fan-apex-returns): the CORNER permutation of the
   * same five surface gather programs — identical text except the non-study
   * tip arm dissolves the chip's hard along-ends under uTipCornerFade.
   * Compiled lazily at its first dose>0 need and PRE-WARMED at the first
   * live surface trace (`warmCornerSurfaceGather`), so the one-time compile
   * lands at stroke start where the shipped surface set already compiles —
   * never mid-stroke. A scripted feed never holds, never seals and never
   * warms, so a bake/replay engine never compiles these programs (bake wall
   * time unchanged) and the corner variant can never render there.
   */
  private gatherSurfaceCorner: Record<
    'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker',
    Program
  > | null = null;
  /**
   * quick 261213-tpo: the TIP OFFSET permutations of the same five surface
   * gather programs — the stamp branch (offset 0) and the period mapping
   * (offsets 2..16) ride one source, corner variant included. Selected ONLY
   * when `brush.tipOffset` is not the shipped 1, so an offset-1 session never
   * compiles them and the shipped surface bytes stay the only programs. The
   * corner variant joins the v6.4 fade exactly like the shipped corner set.
   */
  private gatherSurfaceOffset: Record<
    'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker',
    Program
  > | null = null;
  private gatherSurfaceOffsetCorner: Record<
    'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker',
    Program
  > | null = null;
  /**
   * quick 261228-fmr: the photo-print gather permutations — the surface
   * selection's tip-offset / corner variants over the three print consumers
   * (bristleDeposit / bristleCover / bristleCoverLayer), compiled lazily at
   * their first photo-print dab. No base-pickup flavour (the print never reads
   * the underlay channel). quick 261228-moi adds the fourth consumer — the
   * print marker (bristleMarkerPrint*) so the layer's fallback marker arm
   * reads the print gather.
   */
  private gatherPrint: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;
  private gatherPrintCorner: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;
  private gatherPrintOffset: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;
  private gatherPrintOffsetCorner: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;
  /**
   * quick 261230-suy: the neutral print record for Pen 1B photo reveal — the
   * four `*PrintNeutralFS` programs, lazy. No offset / corner variants
   * (tipOffset 1 and the corner seal are surface-only).
   */
  private gatherPrintNeutral: Record<'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker', Program> | null = null;
  /**
   * 261217-h8y: the base-pickup gather permutations (the same five consumers
   * x the neutral/extended/surface/corner/offset flavors) and the base
   * snapshot — compiled lazily ONLY while a committed base is bound
   * (basePickupActive()), so a session with no underlay compiles none of them
   * and the neutral program bytes stay untouched. The consumer union type is
   * imported from shaders.ts (S.BristleConsumer) — never repeated here.
   */
  private gatherBaseNeutral: Record<S.BristleConsumer, Program> | null = null;
  private gatherBaseLaw: Record<S.BristleConsumer, Program> | null = null;
  private gatherBaseSurface: Record<S.BristleConsumer, Program> | null = null;
  private gatherBaseSurfaceCorner: Record<S.BristleConsumer, Program> | null = null;
  private gatherBaseSurfaceOffset: Record<S.BristleConsumer, Program> | null = null;
  private gatherBaseSurfaceOffsetCorner: Record<S.BristleConsumer, Program> | null = null;
  private bristleCanvasBase: Program | null = null;
  /**
   * Solid Bristle Q2 (261206-dui) + quick 261209-fze: the two study surface
   * display programs, compiled on first use inside drawDisplay and never at
   * construction — a session that never paints a surface bristle response
   * runs the shipped bytes.
   */
  private surfacePrograms: Record<'surface' | 'surfaceLayer', Program> | null = null;
  private canvasSize: [number, number] = [1, 1];
  private dpr = 1;
  private view = { x: 0, y: 0, w: 1, h: 1 };   // document placement in canvas px
  private zoomLevel = 1;                        // 1 = one document texel per CSS px
  /** Compositor-layer mode: exact-fit view + transparent pigment display. */
  private compositorLayer = false;
  /**
   * 2026-11-21 live/committed parity: the committed sheet this session's ink
   * paints over. The live compositor multiplies the two transmittances, so the
   * artist sees the film the capture merge stores instead of a stroke floating
   * over the base. DISPLAY-ONLY: `drawDisplay` binds it only for the live
   * render (no export target), so the stored sheet stays stroke-only.
   */
  private underlayTex: WebGLTexture | null = null;
  /**
   * 261217-h8y: the converted underlay pair — two HALF_FLOAT_RGBA attachments
   * in the sheet's inkA/inkB coefficient layout (A = c0..c3, B.rgb = c4..c6,
   * B.a = the display darkness alpha 1 − min(t)). The pickup canvas source,
   * owned beside underlayTex. NOT a docTargets() entry: clear()/resetSheet()
   * wipe docTargets, and the pair must survive them — the document lifecycle
   * releases or nulls it explicitly and re-converts after allocateTargets.
   */
  private underlayBase: Target | null = null;
  /**
   * 261220-f3y: whether the bound underlay may be converted into the pickup
   * canvas. False on a frame whose script holds a photo placement — a photo
   * placement is not paint and must not feed the pickup canvas / wet gate (the
   * display underlay stays bound). Default true = the h8y base pickup.
   */
  private underlayPickup = true;
  /**
   * quick 261228-fmr: the photo-print source pair — the frame's photo base
   * (placement-only raster, no committed paint) uploaded through setPhotoBase.
   * Mirrors the underlay pair: sRGB texture -> coefficient pair in the sheet's
   * inkA/inkB layout (uPrintA / uPrintB, units 14/15). NOT a docTargets()
   * entry — the document lifecycle releases or nulls it explicitly and
   * re-converts after allocateTargets.
   */
  private photoBaseTex: WebGLTexture | null = null;
  private photoBaseTarget: Target | null = null;
  /**
   * 2026-12-29 (photo opacity = brush opacity): the Photo opacity the print
   * alpha carries — setPhotoBase's second argument, 0..1, default 1 (the
   * shipped full print). The print source pair is the full-opacity photo
   * (no white matte): this is the Medium print gather's uPrintOpacity and
   * the watercolor photoInk / coverageDeposit photo alpha weight, so the
   * print composites like a brush at that opacity:
   * canvas <- canvas * (1 - o*a) + photo * (o*a).
   */
  private photoBaseOpacity = 1;
  private baseCanvasProg: Program | null = null;
  private bristleCarrierBase: Program | null = null;
  private fitPadding = FIT_PADDING;             // CSS px around the sheet when fitted
  private pan: [number, number] = [0, 0];       // sheet centre from canvas centre (canvas px, y up)
  private fitMode = true;                       // keep the sheet fitted as the window changes

  // document state
  private dw = 1; private dh = 1;
  /** 261209-ndg: the host's working height in px (0 = fall back to `dh`). */
  private workingHeight = 0;
  private velocity!: DoubleTarget;
  private pressure!: DoubleTarget;
  private divergence!: Target;
  private curl!: Target;
  private ink!: DoubleTarget;
  private fixed!: Target;
  private wet!: DoubleTarget;
  private relief!: Target;                     // Phase 64: paint thickness, one channel, engine-only
  /**
   * 261222-fhh Law 2: the equalized live relief field (unit 7 while a surface
   * layer stroke is open) — a derived scratch of the open layer, refreshed by
   * bindStrokeLayerRelief, never an undo document layer.
   */
  private liveReliefEq!: Target;
  /**
   * 261222-fhh Law 2 (direct path): the pre-stroke relief snapshot (reliefStart),
   * the per-dab pre-dab relief copy (reliefRead — the direct gather's unit 13),
   * and the direct stroke's film accumulator pair (strokeFilm / strokeFilmRead,
   * RG = cov, repW — the B1 accumulators the unified MRT shader telescopes).
   * All four are document targets (docTargets members): the sheet wipe, resize
   * copy and disposal reach them; beginLevel re-snapshots reliefStart per stroke
   * and zeroes the film over the previous direct stroke's bbox.
   */
  private reliefStart!: Target;
  private reliefRead!: Target;
  private strokeFilm!: Target;
  private strokeFilmRead!: Target;
  /**
   * 261222-fhh Law 2: the Engine-owned MRT framebuffer over
   * [relief.tex[0], strokeFilm.tex[0]] — the unified direct-path shader's two
   * outputs. Not a Target and never in docTargets (it owns no texture): rebuilt
   * at the END of allocateTargets and deleted in destroy().
   */
  private unifiedFBO: WebGLFramebuffer | null = null;
  /**
   * Phase 67 UAT (normal-detail mix): the decal normal-detail target — RG16F
   * on the document grid (LINEAR), RG = the document-frame decal normal xy
   * already weighted by mask · opacity · depth. Lazily created on the first
   * depositDecalNormal (a session without decals never allocates it) — NOT a
   * docTargets() entry: clear()/resetSheet() wipe it explicitly and the
   * document lifecycle (createDocument, restore, resizeDocument, applyWhole,
   * destroy) nulls or copies it beside the relief field.
   */
  private decalNormal: Target | null = null;
  // SPIKE 001: the pigment layer's coverage, one channel. A ping-pong pair from
  // the start: 64-14 advects it with the ink and its undo needs both halves.
  private cover!: DoubleTarget;
  // 64-24 (D-24): the per-texel last-touch time — SECONDS on the virtual clock,
  // one EXACT-float channel, document-sized, ping-pong (the touch pass writes
  // the write half, then swaps). Engine-internal state: rebuilt from the stroke
  // script on replay, never persisted. The delivery law (D-29) admitted this
  // pair as the medium engine's only document-sized addition; Q2b's marker
  // pair below is the second (a half-float law channel of the same sheet-state
  // class).
  private lastTouch!: DoubleTarget;
  /**
   * Solid Bristle Q2b (261206-gjh) + quick 261209-fze: the per-texel
   * surface-law marker — one half-float channel on the document grid, a
   * ping-pong pair following the relief/lastTouch sheet-state pattern
   * (HALF_FLOAT_R, NEAREST: the display reads one texel per texel and the
   * law never interpolates). Written by every surface bristle deposit (the
   * direct stamp, or the layer merge's union pass), so Pen 1B and every
   * non-bristle brush never touch its bytes.
   */
  private marker!: DoubleTarget;
  /**
   * 64-26 (CR-03): the ping-pong's carry — the previous dab's rect, blitted
   * read-to-write before the next scissored stamp. The halves are INDEPENDENT
   * textures (gl.double), so without this copy every dab reverts everything
   * the previous dab stamped. Whole-target writes (clearLastTouch,
   * uploadWhole, the resize copy) leave both halves identical and invalidate
   * it. See lastTouchCarry.ts for the induction that makes one rect-sized
   * copy per dab sufficient.
   */
  private touchCarry = newLastTouchCarry();
  /**
   * 261126 (edge-leg, Law 2): the stroke layer's own ping-pong carry. The
   * layer's deposit reads its previous film (the smear's reference) and writes
   * the other half, so the halves differ inside the last dab's rect and ONE
   * rect-sized copy per dab restores them — the same induction as touchCarry.
   * `openLayer` / `discardLayer` / `forgetLayer` clear both halves and
   * invalidate it.
   */
  private layerInkCarry = newLastTouchCarry();
  /**
   * 64-24 (D-24): the carrier's wetness source — 1 is the shipped timestamp
   * law, 0 is 64-21's `wet * coverage` proxy kept ONLY as the recorded A/B
   * control 64-21 reserved `uWetMode` for. The probe's `--wet-mode` flag is
   * its one caller; the app never calls `setLastTouchMode`.
   */
  private lastTouchMode = 1;
  // 64-21 (SPIKE 002): the per-stroke bristle reservoirs — a FIXED
  // `1 × BRISTLE_CAP` set, three RGBA16F attachments (carried absorbance 0..3,
  // 4..6 + carried alpha, load/across/seed/valueJitter) — plus the static
  // `1 × BRISTLE_CAP` RGBA16F shape texture (radiusScale, touchReach,
  // loadRate, spare). Deliberately document-independent: the delivery law
  // allows no document-sized target for the medium engine. Engine-internal
  // state: rebuilt from the stroke record on replay, never persisted.
  private bristles!: DoubleTarget;
  private bristleShape!: Target;
  /**
   * 261119-pod (§3.3): the pre-dab snapshot — ONE document-sized pair of
   * RGBA16F attachments (16 B/px): attachment 0 = inkA + fixedA, attachment 1
   * = (inkB + fixedB).rgb with the COVER alpha in .a. Copied once per dab
   * BEFORE the deposit draws (WebGL2 cannot sample the attachment it writes),
   * only at Pickup > 0. Engine-internal: never persisted.
   */
  private smearCanvas!: Target;
  /** 64-21: the stroke object whose set is seeded — a NEW stroke always re-seeds. */
  private bristleStroke: Stroke | null = null;
  /**
   * 2026-11-20 (the artist's pen end block): dabs laid by the trailing
   * catch-up have no NEXT dab to cover their trailing half, so they are
   * tentative end impressions — the gather fades both halves. The following
   * movement dabs, laid with the leading-only cap, re-commit any trailing
   * band a mid-stroke catch-up thinned; at a real stop nothing follows and
   * the final impression dissolves into the same specks as the start.
   */
  private bristleEndCap = false;
  private bristleCount = 0;
  /**
   * 261227-ikj UAT round 1: the pigment coefficients the bristle carrier's
   * reservoir was last charged with (a value copy — the app re-applies the
   * palette pigment as a fresh Pigment every frame, so identity never marks a
   * change). A value change mid-stroke is a colour STEP: the carrier pass
   * recharges the carried paint outright (uPigmentStep) instead of riding
   * the refill rate, which is the tank law — the Medium record's Refill 0
   * would otherwise never take a re-sampled colour. Seeded by beginBristles.
   */
  private bristleCarrierCoeffs: number[] | null = null;
  /**
   * FIX 2c — the display's edge-darkening law (`k = gran·(1+0.8·edge)`, up to
   * 1.8× density at ANY gradient) is a pen-work crispener that turns a
   * bristle stroke's soft rim into a dark 1-px outline and pins the fade
   * gauge's core to the boundary. It is OFF for bristle content and stays
   * exactly 0.8 for every non-bristle response, so the eight identity
   * baselines are untouched. Document-level: once a sheet carries bristle
   * paint, no region keeps the law (a mixed sheet pays the crispening cost) —
   * the per-pixel alternative needs a new target channel.
   */
  private bristleContent = false;
  /**
   * Solid Bristle Q2b (261206-gjh) + quick 261209-fze: whether the sheet's
   * per-texel surface marker holds any nonzero texel. Set by every surface
   * bristle deposit (never by Pen 1B or any non-bristle brush), carried on
   * the sheet like `bristleContent`, and re-derived from the uploaded bytes
   * on restore; while set, drawDisplay binds the blended surface variants,
   * whose per-texel weight is the marker itself (the whole-sheet re-light of
   * 261206-dui is retired).
   */
  private markerContent = false;
  private bristlePrev: { x: number; y: number; along: number } | null = null;
  /**
   * quick 261213-tpo (UAT follow-up rev 2): the offset dab SCHEDULE's
   * per-stroke state — the stroke the accumulator belongs to and the travel
   * (px) banked since the last stamped dab. Infinity lets the stroke's first
   * dab through; see `tipOffsetDabAllowed`.
   */
  private tipOffsetStroke: Stroke | null = null;
  private tipOffsetAccumPx = Number.POSITIVE_INFINITY;
  /**
   * 261126-rov: the per-stroke displacement seed. Derived from the recorded
   * bristle set (the first two bristles' seeds) so no extra RNG draw shifts
   * the determinism contract; a re-bake replays the same field.
   */
  private bristleDisplaceSeed: [number, number] = [0, 0];
  /**
   * 261125-kvl (SPIKE 006, Spec 10) — the per-stroke stroke layer.
   *
   * Edge transparency is a LAYER, not a dab law: while the flag is on and the
   * tool is the bristle Brush, every dab also lands on a stroke-sized film
   * (`layerInk` halves + `layerFilm` [cover_L, MIN lateral, Q2b law channel] +
   * `layerRelief`), and the stroke end merges that film into the sheet with the
   * frozen 8-band encoder. Amount 0 never allocates a target and never draws a
   * merge, so the shipped path stays byte-identical.
   *
   * The targets persist for the engine's life so a stroke never pays an
   * allocation. Q2b's law channel adds 2 B/px: 42 B/px over the live formats —
   * 46.7 MiB at 1080², 168 MiB at the 4K clamp (2049²), 672 MiB if 4096² were
   * reachable.
   */
  private layerInk: DoubleTarget | null = null;
  private layerFilm: Target | null = null;
  private layerRelief: Target | null = null;
  private mergeRelief: Target | null = null;
  /** A layer stroke is open: dabs route to the layer, the sheet is untouched. */
  private layerOpen = false;
  /** The stroke the open layer belongs to (identity-checked at merge). */
  private layerStroke: Stroke | null = null;
  /** Document rect the open layer has dabs in — the merge and clear bounds. */
  private layerRect: Rect | null = null;
  /** 261222-fhh Law 2: doc rect of liveReliefEq whose derived bytes are stale
   *  (layer relief deposits since the last refresh) — refreshed before any read. */
  private liveReliefDirty: Rect | null = null;
  /** 261222-fhh Law 2 (direct path): doc rect the open direct stroke's
   *  strokeFilm has dabs in — the bbox beginLevel zeroes at the next direct
   *  stroke's start (null on a fresh sheet). */
  private directStrokeRect: Rect | null = null;
  /** 261208-ize: the motion mirror — the directional blur of this stroke's
   *  layer film. layerDir is the RG16F per-texel travel vector; motionInk is
   *  the normalised blurred ink pair; motionFilm is [coverB, reliefB/coverB,
   *  lawB]. Allocated lazily on the first motion dab, zeroed once per stroke,
   *  disposed with the document through layerTargets(). */
  private layerDir: Target | null = null;
  private motionInk: DoubleTarget | null = null;
  private motionFilm: Target | null = null;
  private motionMirrorStroke: Stroke | null = null;
  private motionMirrorDirty: Rect | null = null;
  private motionMirrorFull = false;
  private motionMirrorFresh = false;
  private motionMirrorReach = -1;
  private mlbStrokeRadius = 0;
  private layerAllocated = false;
  /** Merges drawn since construction (probe counter; one per layer stroke). */
  private mergeDraws = 0;
  /** Cached per-draw-buffer blend resolver (see `layerBlend`). */
  private layerBlendChecked = false;
  private layerBlendExt: PerBufferBlend | null = null;
  private paper!: Target;
  private wetMask!: Target;                    // coarse "is there water here" map, read back to bound the sim
  private maskPixels = new Uint8Array(0);
  private maskCounter = 0;
  private history!: History;
  /** debug projection-pressure-size: the history step the current stroke
   *  opened (-1 when none / not recording). The stamp-mode impression is only
   *  reverted/re-stamped while this step is the top of the stack. */
  private strokeStepId = -1;

  // simulation bookkeeping
  private active: Rect | null = null;          // document texels the sim must process
  private painted: Rect | null = null;         // where mobile pigment may exist (since the last fix)
  private everPainted: Rect | null = null;     // where any pigment, mobile or fixed, may exist
  private dirty: Rect | null = null;           // document texels to redraw
  private dirtyAll = true;
  private lastWet = -Infinity;                 // ms timestamp of the last water added
  private wetPeak = 0;
  private minAwakeUntil = 0;
  private fixTimer = 0;
  /** Studio settle-cap fix: the last step is a fix a new stroke may reopen (cancelAutoFix). */
  private autoFix = false;
  /**
   * HOLD-WET (261123-pee, 261123-vkb): the artist law — the live Studio sheet
   * never auto-dries. While held, water decay and the automatic settle are
   * suppressed AND the awake window is bounded at the visible settle cap
   * (`awakeUntil`), so the sim sleeps at that cap with no fix, no decay and no
   * mobile-to-fixed — the dense wet look freezes. The sim still sleeps
   * through the existing sleep paths (no wake loop), and only an explicit Dry
   * (or the host's dry-on-leave commit) lifts it.
   */
  private holdWet = false;
  private flowSpeed = 0;                       // upper bound on water speed (sim texels / s)
  private growCarry = 0;                       // fractional texels the active rect still has to grow
  private brushNow = { x: 0, y: 0, r: 0 };
  private raf = 0;
  private lastFrame = 0;
  /** LIVE-SEED (2026-11-21): a late async caller (a cancelled seed's handoff)
   *  may still reach setManual(false) after destroy(); never re-schedule the
   *  loop on a dead engine. */
  private destroyed = false;
  private seenEvictions = 0;           // history.evictions as of the last onHistoryChange
  /** Monotonic count of REAL stack moves — `history.entries().index` cannot
   *  detect an undo+redo pair that returns to the same depth (261123-pee). */
  private historyMoves = 0;

  // input
  private stroke: Stroke | null = null;
  private fill: { tex: WebGLTexture; bbox: Rect } | null = null;   // a paint-bucket wash in progress
  private queue: Sample[] = [];
  private pencilSeen = false;
  private hover = { x: 0, y: 0, inside: false, type: 'mouse' };
  private force = { value: 0, t: -Infinity };
  /** Host-injected tablet sample (261027-gh9e) — webviews that report no pen dynamics. */
  private nativePen: { pressure: number; tiltX: number; tiltY: number } | null = null;
  private nativePenAt = -Infinity;
  private disposers: (() => void)[] = [];

  /** `size` is the sheet in texels; omitted, the sheet follows the window ("screen"). */
  constructor(private canvas: HTMLCanvasElement, private cursor: HTMLElement | null, private callbacks: EngineCallbacks = {}, size?: [number, number] | null) {
    const gl = canvas.getContext('webgl2', {
      // alpha: true so the compositor-layer display can show the fond beneath.
      // premultipliedAlpha stays at the WebGL DEFAULT (true) — displayFS
      // writes premultiplied pixels (F1). A straight-alpha write reads as
      // neon + a light fringe on WKWebView even with premultipliedAlpha:false
      // (that flag is not reliably honoured there).
      alpha: true, premultipliedAlpha: true, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
      throw new Error('This GPU cannot render to floating-point textures.');
    this.gl = gl;
    this.g = new GL(gl);
    // Solid Bristle Q2b (261206-gjh): the blended surface display samples the
    // sheet marker at unit 14 and the layer law channel at unit 15 — require
    // headroom past the shipped 0-13 bindings.
    const maxUnits = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) as number;
    if (maxUnits < 16) {
      throw new Error(`This GPU exposes ${maxUnits} texture image units; the solid surface display needs at least 16.`);
    }
    gl.disable(gl.BLEND);
    this.programs = {
      splat: this.g.program(S.splatFS),
      stamp: this.g.program(S.stampFS),
      relief: this.g.program(S.reliefFS),
      fill: this.g.program(S.fillFS),
      advectVelocity: this.g.program(S.advectVelocityFS),
      divergence: this.g.program(S.divergenceFS),
      pressure: this.g.program(S.pressureFS),
      gradient: this.g.program(S.gradientSubtractFS),
      curl: this.g.program(S.curlFS),
      vorticity: this.g.program(S.vorticityFS),
      scale: this.g.program(S.scaleFS),
      advectWet: this.g.program(S.advectWetFS),
      wetMask: this.g.program(S.wetMaskFS),
      advectInk: this.g.program(S.advectInkFS),
      settle: this.g.program(S.settleFS),
      lift: this.g.program(S.liftFS),
      paperField: this.g.program(S.paperFieldFS),
      paperLight: this.g.program(S.paperLightFS),
      paperSwatch: this.g.program(S.paperSwatchFS),
      paperSheet: this.g.program(S.paperSheetFS),
      display: this.g.program(S.displayFS),
      coverDeposit: this.g.program(S.coverDepositFS),
      coverMask: this.g.program(S.coverMaskFS),
    };
    // Phase 64: outside the literal on purpose — scattering.test.ts pins that
    // literal's program count, and `programs` is a Record.
    this.programs.bodyCover = this.g.program(S.bodyCoverFS);
    // quick 261228-moi: the Watercolor reveal's photo deposit twin of
    // coverDeposit — same rule, outside the pinned literal (twenty-three stays).
    this.programs.coverDepositPhoto = this.g.program(S.coverDepositPhotoFS);
    // 64-14: the coverage advect pass, same rule — outside the pinned literal.
    this.programs.advectCover = this.g.program(S.advectCoverFS);
    // 64-20 decision A: the capture-time clearance, same rule — outside the
    // pinned literal. The export boundary runs it for the pigment capture only.
    this.programs.coverClear = this.g.program(S.coverClearFS);
    // 64-21 (SPIKE 002): the per-bristle carrier, same rule — outside the
    // pinned literal (its count stays twenty-three).
    this.programs.bristleCarrier = this.g.program(S.bristleCarrierFS);
    // 64-22 (SPIKE 002, the gather): the ink deposit and the ONE coverage
    // write, same rule — outside the pinned literal (twenty-three stays).
    // Post-UAT 2026-11-19 (GAP-1): D-21's Body-mask program is gone — Body
    // is the film's opacity on the bristle path, not a second film's erode.
    // Spec 11 (the identity gate): the DEFAULT programs are the NEUTRAL gather
    // — literally the pre-change source, so the at-rest bytes never move. The
    // law-bearing variants compile lazily in `gatherProgram`, the first time
    // the driven noise is above 0 or the falloff leaves 50.
    this.programs.bristleDeposit = this.g.program(S.bristleDepositNeutralFS);
    this.programs.bristleCover = this.g.program(S.bristleCoverNeutralFS);
    // Post-UAT (2026-11-21): the bristle thickness deposit, same rule —
    // outside the pinned literal. The gather's coverage IS its mask.
    this.programs.bristleRelief = this.g.program(S.bristleReliefNeutralFS);
    // 261222-fhh Law 2 (direct path): the unified MRT telescoped relief programs,
    // same rule — outside the pinned literal (its count stays twenty-three). The
    // base (bristleReliefUnifiedFS) is exported for source pins only and never
    // registered: the four surface permutations are what reliefUnifiedProgram
    // selects (by tip offset and corner fade, mirroring gatherProgram).
    this.programs.bristleReliefUnified = this.g.program(S.bristleReliefUnifiedSurfaceFS);
    this.programs.bristleReliefUnifiedCorner = this.g.program(S.bristleReliefUnifiedSurfaceCornerFS);
    this.programs.bristleReliefUnifiedOffset = this.g.program(S.bristleReliefUnifiedSurfaceOffsetFS);
    this.programs.bristleReliefUnifiedOffsetCorner = this.g.program(S.bristleReliefUnifiedSurfaceOffsetCornerFS);
    // 64-24 (D-24): the touch refresh, same rule — outside the pinned literal
    // (twenty-three stays). The delivery law's third pass.
    this.programs.bristleTouch = this.g.program(S.bristleTouchFS);
    // 261119-pod (§3.3): the pre-dab snapshot copy, same rule — outside the
    // pinned literal (twenty-three stays). The delivery law's fourth pass,
    // drawing only when Pickup > 0.
    this.programs.bristleCanvas = this.g.program(S.bristleCanvasFS);
    // 261125-kvl (SPIKE 006): the stroke layer's programs, same rule — outside
    // the pinned literal (twenty-three stays). One clear, one three-attachment
    // dab write, and the four merge passes (Q2b adds the law union).
    this.programs.strokeLayerClear = this.g.program(S.strokeLayerClearFS);
    this.programs.bristleCoverLayer = this.g.program(S.bristleCoverLayerNeutralFS);
    this.programs.strokeLayerMerge = this.g.program(S.strokeLayerMergeFS);
    this.programs.strokeLayerCover = this.g.program(S.strokeLayerCoverFS);
    this.programs.strokeLayerRelief = this.g.program(S.strokeLayerReliefFS);
    this.programs.strokeLayerMarker = this.g.program(S.strokeLayerMarkerFS);
    // 261208-ize: the motion mirror — the dir write plus the two blur passes
    // (film first, ink second). Same rule: outside the pinned literal.
    this.programs.strokeLayerDir = this.g.program(S.strokeLayerDirFS);
    this.programs.strokeLayerMotionInk = this.g.program(S.strokeLayerMotionInkFS);
    this.programs.strokeLayerMotionFilm = this.g.program(S.strokeLayerMotionFilmFS);
    // The LIVE compositor variant, same rule (twenty-three stays). Bound by
    // drawDisplay only while a stroke's layer is open; every export binds the
    // shipped `display` program.
    this.programs.displayLayer = this.g.program(S.displayLayerFS);
    // Phase 67 (PROJ-13): the decal relief deposit, same rule — outside the
    // pinned literal (the literal count stays twenty-three).
    this.programs.decalRelief = this.g.program(S.decalReliefFS);
    // Phase 67 UAT (normal-detail mix): the decal normal-detail deposit, same
    // rule — outside the pinned literal (twenty-three stays).
    this.programs.decalNormal = this.g.program(S.decalNormalFS);
    this.fitCanvas();
    this.createDocument(size ?? this.screenSize);
    this.attachInput();
    this.schedule();
  }

  /* ------------------------------------------------------------------ setup */

  private fitCanvas() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width * this.dpr)), h = Math.max(2, Math.round(r.height * this.dpr));
    this.canvas.width = w; this.canvas.height = h;
    this.canvasSize = [w, h];
    if (this.fitMode) this.fitZoom(); else this.updateView();
  }

  /** The zoom that shows the whole sheet with a margin (0 margin in compositor mode). */
  private fitZoom() {
    const [cw, ch] = this.canvasSize;
    const pad = 2 * this.fitPadding * this.dpr;
    const z = Math.min((cw - pad) / this.dw, (ch - pad) / this.dh) / this.dpr;
    this.zoomLevel = clamp(z, MIN_ZOOM, MAX_ZOOM);
    this.pan = [0, 0];
    this.fitMode = true;
    this.updateView();
  }

  /** Place the sheet from zoom and pan; everything that maps pointers goes through `view`. */
  private updateView() {
    const [cw, ch] = this.canvasSize;
    const s = this.zoomLevel * this.dpr, w = this.dw * s, h = this.dh * s;
    // keep a strip of the sheet on screen so it can't be lost off the edge
    const keep = PAN_KEEP * this.dpr;
    const mx = Math.max(0, (cw + w) / 2 - keep), my = Math.max(0, (ch + h) / 2 - keep);
    this.pan = [clamp(this.pan[0], -mx, mx), clamp(this.pan[1], -my, my)];
    this.view = { x: (cw - w) / 2 + this.pan[0], y: (ch - h) / 2 + this.pan[1], w, h };
    this.dirtyAll = true;
    this.updateCursor();
    this.callbacks.onViewChange?.(this.zoomLevel, [this.dw, this.dh]);
  }

  /** A sheet the shape of the window, in device pixels, within the "screen" limits. */
  get screenSize(): [number, number] {
    const [cw, ch] = this.canvasSize;
    const s = Math.min(1, SCREEN_DOC_LONG / Math.max(cw, ch), SCREEN_DOC_SHORT / Math.min(cw, ch));
    return clampDocSize(cw * s, ch * s, this.maxSide);
  }

  /** The longest sheet side this GPU allows. */
  get maxSide() { return Math.min(MAX_DOC_LONG, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number); }

  /** Allocate every document-sized target for a `dw`×`dh` sheet (the old ones are the caller's to free). */
  private allocateTargets() {
    const { gl, g } = this;
    const ar = this.dw / this.dh;
    const sim = ar > 1 ? { w: Math.round(SIM_BASE * ar), h: SIM_BASE } : { w: SIM_BASE, h: Math.round(SIM_BASE / ar) };
    this.velocity = g.double(sim.w, sim.h, [HALF_FLOAT_RG], gl.LINEAR);
    this.pressure = g.double(sim.w, sim.h, [HALF_FLOAT_R], gl.NEAREST);
    this.divergence = g.target(sim.w, sim.h, [HALF_FLOAT_R], gl.NEAREST);
    this.curl = g.target(sim.w, sim.h, [HALF_FLOAT_R], gl.NEAREST);
    this.ink = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);
    this.fixed = g.target(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);
    this.wet = g.double(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    // Phase 64: the thickness field — one channel on the document grid, the same
    // shape `wet` uses. Not a ping-pong pair: nothing advects it.
    this.relief = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    // 261222-fhh Law 2: the equalized live relief field (unit 7 while a
    // surface layer stroke is open) — a derived scratch of the open layer,
    // refreshed by bindStrokeLayerRelief, never an undo document layer.
    this.liveReliefEq = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    this.liveReliefDirty = null;
    // 261222-fhh Law 2 (direct path): the pre-stroke relief snapshot, the
    // per-dab pre-dab relief copy (unit 13 while direct) and the stroke-film
    // accumulator pair (RG = cov, repW, NEAREST — the unified shader reads the
    // exact texel).
    this.reliefStart = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    this.reliefRead = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    this.strokeFilm = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);
    this.strokeFilmRead = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);
    // SPIKE 001: the coverage channel — one channel on the document grid. A
    // ping-pong pair because 64-14 advects it and its undo needs both halves.
    this.cover = g.double(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    // 64-24 (D-24, the delivery law's budget): the last-touch memory — one R32F
    // pair on the document grid, the medium engine's only document-sized
    // addition. Cleared to the one-week sentinel at the END of this method,
    // never to zero (a cleared R32F reads 0 = "touched at t = 0").
    this.lastTouch = g.double(this.dw, this.dh, [FLOAT_R], gl.NEAREST);
    // Solid Bristle Q2b (261206-gjh) + quick 261220-ibm + 261222-fhh: the
    // per-texel surface-law marker — RGBA16F on the document grid (R = union
    // law weight, G = gain-weighted numerator, B = burial-thickness numerator
    // = T_bury · alpha), a NEAREST pair (the display reads one texel per
    // texel; the law never interpolates). The pair exists on every sheet as
    // engine state; only a bristle deposit writes its bytes.
    this.marker = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA], gl.NEAREST);
    // 64-21 (SPIKE 002): the bristle reservoirs are a FIXED 1 × 256 set,
    // independent of the sheet — no document-sized allocation (the delivery
    // law's budget). PATTERNS flags a fixed-size target as novel and suggests
    // keeping it OUT of allocateTargets()/docTargets(); this plan keeps both
    // in docTargets() on purpose so the sheet wipe, a resize and applyWhole's
    // disposal all reach them (no leak), and makes that safe by construction:
    // the shape is re-uploaded at every stroke start and the reservoirs are
    // only ever read inside a seeded stroke (see beginBristles).
    this.bristles = g.double(1, BRISTLE_CAP, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.NEAREST);
    this.bristleShape = g.target(1, BRISTLE_CAP, [HALF_FLOAT_RGBA], gl.NEAREST);
    // 261119-pod (§3.3): the pre-dab snapshot — ONE document-sized RGBA16F
    // pair, cleared here at allocation (g.target clears every attachment) and
    // overwritten in full on every dab that reads it. No size coupling to any
    // other target: NEAREST because the gather reads its exact texel.
    this.smearCanvas = g.target(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.NEAREST);
    this.paper = g.target(this.dw, this.dh, [RGBA8], gl.LINEAR);
    this.wetMask = g.target(Math.ceil(this.dw / MASK_BLOCK), Math.ceil(this.dh / MASK_BLOCK), [RGBA8], gl.NEAREST);
    this.maskPixels = new Uint8Array(this.wetMask.w * this.wetMask.h * 4);
    this.clearLastTouch();
    // 261222-fhh Law 2 (direct path): the Engine-owned MRT framebuffer over
    // [relief.tex[0], strokeFilm.tex[0]] — the unified shader writes both
    // attachments in one no-blend draw. Not a Target, not in docTargets:
    // rebuilt here (createDocument / resize / applyWhole / restore all call
    // allocateTargets) and deleted in destroy().
    if (this.unifiedFBO) gl.deleteFramebuffer(this.unifiedFBO);
    const unified = gl.createFramebuffer();
    if (!unified) throw new Error('Could not create the unified relief framebuffer.');
    gl.bindFramebuffer(gl.FRAMEBUFFER, unified);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.relief.tex[0]!, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.strokeFilm.tex[0]!, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(unified);
      throw new Error(`The unified relief framebuffer is incomplete (0x${status.toString(16)}).`);
    }
    this.unifiedFBO = unified;
    this.directStrokeRect = null;
  }

  /**
   * 64-24 (D-24): write the one-week sentinel into BOTH halves of the last-touch
   * pair. `clearTarget` cannot be reused — it clears to 0, which this field
   * reads as "touched at t = 0". Called at the end of allocateTargets() and
   * immediately after every sheet wipe (clear / resetSheet).
   *
   * 64-26 (WR-03): this method does NOT re-anchor `timeBaseMs`. The base is a
   * per-engine clock anchor, not per-sheet state, so the raw stamps the resize
   * copy carries keep their meaning across `allocateTargets`; only `setClock`,
   * which installs a DIFFERENT clock, may start a new base. The f32 precision
   * bound is recorded in lastTouchClock.ts's header: at a 24-hour session
   * (86400 s) relative f32 seconds resolve ~7.8 ms — far under the wetness
   * law's shortest timescale (`wetSeconds`, whole seconds).
   */
  private clearLastTouch() {
    const { gl } = this;
    for (const t of [this.lastTouch.read, this.lastTouch.write]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.clearColor(LAST_TOUCH_DRY_SECONDS, LAST_TOUCH_DRY_SECONDS, LAST_TOUCH_DRY_SECONDS, LAST_TOUCH_DRY_SECONDS);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.clearColor(0, 0, 0, 0);
    invalidateCarry(this.touchCarry);   // both halves were just written identically
  }

  private allocateHistory() {
    // Pool 0 is positionally paired with snapshotLayers() and travel()'s layer
    // map: mobile pigment (A, B), water, then Phase 64's paint thickness (R16F),
    // 64-24's last-touch memory (R32F) as the FIFTH entry and 64-14's coverage
    // (R16F) as the last; Q2b's surface marker (RGBA16F since 261222-fhh, the
    // B lane carries the burial-thickness numerator) inserts SIXTH, so
    // last-touch stays FIFTH and coverage becomes SEVENTH and last.
    // Grow all three lists together or the atlas copies the wrong layer.
    this.history = new History(this.g, this.dw, this.dh, [
      { formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_RGBA, HALF_FLOAT_R], documents: 2 }, // mobile pigment + water + thickness + last-touch + marker + coverage
      { formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], documents: 1 },                                           // fixed pigment
    ]);
  }

  /** The targets that hold the sheet (not the sim grids, not the history atlases). */
  private docTargets(): Target[] {
    // SPIKE 001: the coverage pair is LAST, after the thickness, so the sheet
    // wipe clears it with every other non-paper document target.
    // 64-24: the last-touch pair sits immediately BEFORE the coverage pair
    // (coverage stays last for its committed pin) so the same wipe and
    // disposal reach the wetness memory. Q2b's marker pair inserts between
    // them (marker SIXTH, coverage still SEVENTH and last).
    // 64-21: the bristle reservoirs and the shape texture are the ONLY
    // document-independent entries here — membership buys disposal reach
    // (resize, applyWhole) and wipe reach, and costs nothing per edition.
    // 261119-pod: the smear snapshot joins document-sized disposal right
    // after the shape (it is rebuilt per dab, so a wipe of zeros is harmless).
    // 261125-kvl: the lazy stroke-layer targets join here (empty until the
    // first Edge stroke), BEFORE the last-touch/cover tail the sheet-wipe
    // order pins (coverage must stay last).
    return [this.velocity.read, this.velocity.write, this.pressure.read, this.pressure.write, this.divergence, this.curl,
      this.ink.read, this.ink.write, this.fixed, this.wet.read, this.wet.write, this.paper, this.wetMask,
      ...this.layerTargets(),
      this.bristles.read, this.bristles.write, this.bristleShape, this.smearCanvas, this.relief, this.liveReliefEq, this.reliefStart, this.reliefRead, this.strokeFilm, this.strokeFilmRead,
      this.lastTouch.read, this.lastTouch.write,
      this.marker.read, this.marker.write,
      this.cover.read, this.cover.write];
  }

  /** The lazy stroke-layer targets, or nothing while unallocated. */
  private layerTargets(): Target[] {
    if (this.layerInk === null || this.layerFilm === null || this.layerRelief === null || this.mergeRelief === null) return [];
    const targets: Target[] = [this.layerInk.read, this.layerInk.write, this.layerFilm, this.layerRelief, this.mergeRelief];
    // 261208-ize: the motion mirror rides the document accounting too (only
    // allocated for a motion stroke; never a null in the list).
    if (this.motionInk !== null) targets.push(this.motionInk.read, this.motionInk.write);
    if (this.motionFilm !== null) targets.push(this.motionFilm);
    if (this.layerDir !== null) targets.push(this.layerDir);
    return targets;
  }

  /** 261208-ize + quick 261209-fze: the Motion blur row's live arm for every
   *  SURFACE bristle response (BRISTLE_RESPONSE_IDS minus Pen 1B — artist
   *  decision 2026-12-09); 0 is off (no layer by motion, no mirror, no dirs:
   *  the bytes are the shipped ones). Read LIVE, never captured at open, so
   *  the row moves the display and the commit together. */
  private motionLayerActive(): boolean {
    return isSurfaceBristleResponse(this.brush) && clamp(this.solidTuning.tipMotionBlur, 0, 1000) > 0;
  }

  /** 261208-ize: the Motion row's reach in document texels each way —
   *  dose(0..1) · SOLID_MOTION_REACH_RADII · the stroke radius captured at the
   *  first dab (doc heights -> texels through dh). Exactly 0 when the motion
   *  arm is off, so every rect and bind stays the shipped one. */
  private mlbReachTexels(): number {
    if (!this.motionLayerActive() || this.mlbStrokeRadius <= 0) return 0;
    return (clamp(this.solidTuning.tipMotionBlur, 0, 1000) / 1000) * SOLID_MOTION_REACH_RADII * this.mlbStrokeRadius * this.dh;
  }

  /** 261208-ize: allocate the motion mirror on demand (it survives strokes;
   *  forgetLayer() nulls, createDocument disposes through docTargets). The
   *  direction is NEAREST — texel-exact travel vectors, never interpolated
   *  across a tangent discontinuity. */
  private ensureMotionMirror() {
    if (this.layerDir !== null && this.motionInk !== null && this.motionFilm !== null) return;
    const { gl, g } = this;
    this.layerDir = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.NEAREST);
    this.motionInk = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);
    // Attachment 0 is RG: cover in .x, the per-dab replace-weight numerator
    // λ·cover in .y (quick 261221-fte: the per-texel weight that suppresses
    // the sheet relief under the stroke, live = committed).
    this.motionFilm = g.target(this.dw, this.dh, [HALF_FLOAT_RG, HALF_FLOAT_R, HALF_FLOAT_R], gl.LINEAR);
  }

  /** 261208-ize: per-stroke mirror preparation. The targets are zeroed ONCE
   *  per stroke — the refresh below only rewrites the stroke's own footprint,
   *  so any texel it has not touched must read cover 0 (a stale mirror would
   *  ghost the previous stroke through the consumers' cover gate). A mid-
   *  stroke Motion 0->>0 start needs the same zeroing, hence the stroke guard
   *  rather than an openLayer-only call site. */
  private beginMotionMirror() {
    this.ensureMotionMirror();
    if (this.motionMirrorStroke === this.layerStroke) return;
    this.motionMirrorStroke = this.layerStroke;
    const { g } = this;
    g.clearTarget(this.layerDir!);
    g.clearTarget(this.motionInk!.read);
    g.clearTarget(this.motionInk!.write);
    g.clearTarget(this.motionFilm!);
    this.motionMirrorDirty = null;
    this.motionMirrorFull = true;
    this.motionMirrorFresh = false;
    this.motionMirrorReach = -1;
  }

  /** 261208-ize: rebuild the motion mirror — the PURE directional convolution
   *  (17 triangle-weighted taps, Σw_used renormalised at the borders) of the
   *  raw layer film along the stored per-texel travel vector. Called by the
   *  live display before its binds and by the commit before its passes; a
   *  clean mirror (fresh at the same reach) is reused, so the cost is at most
   *  one refresh per dirty display frame plus one at the commit. Pass B (film)
   *  runs first; pass A (ink) divides by pass B's blurred cover. */
  private refreshMotionMirror() {
    if (!this.motionLayerActive() || this.layerStroke === null || this.layerRect === null) return;
    this.beginMotionMirror();
    const reach = this.mlbReachTexels();
    if (this.motionMirrorFresh && this.motionMirrorReach === reach) return;
    const { gl, g } = this;
    let region: Rect;
    if (this.motionMirrorFull || this.motionMirrorReach !== reach || this.motionMirrorDirty === null) {
      // The full read footprint: the layer rect grown by the reach (the raw
      // layer is cover 0 everywhere else, so outside this region the mirror
      // value is the begin() zero and every consumer gates it out).
      const grow = Math.ceil(reach) + 1;
      region = {
        x0: Math.max(0, this.layerRect.x0 - grow),
        y0: Math.max(0, this.layerRect.y0 - grow),
        x1: Math.min(this.dw, this.layerRect.x1 + grow),
        y1: Math.min(this.dh, this.layerRect.y1 + grow),
      };
    } else {
      region = this.motionMirrorDirty;
    }
    // Pass B: the film mirror — blurred cover, normalised relief, blurred law.
    const f = this.programs.strokeLayerMotionFilm;
    f.bind();
    gl.disable(gl.BLEND);
    gl.uniform1f(f.u.uMlbOn!, 1);
    gl.uniform1f(f.u.uMlbReach!, reach);
    gl.uniform2f(f.u.uMlbSheet!, this.dw, this.dh);
    gl.uniform1i(f.u.uMlbDir!, g.bindTex(0, this.layerDir!.tex[0]!));
    gl.uniform1i(f.u.uCoverR!, g.bindTex(1, this.layerFilm!.tex[0]!));
    gl.uniform1i(f.u.uReliefR!, g.bindTex(2, this.layerRelief!.tex[0]!));
    gl.uniform1i(f.u.uLawR!, g.bindTex(3, this.layerFilm!.tex[2]!));
    gl.uniform2f(f.u.uOutSize!, this.dw, this.dh);
    g.draw(this.motionFilm!, region);
    // Pass A: the ink pair, normalised by pass B's blurred cover.
    const a = this.programs.strokeLayerMotionInk;
    a.bind();
    gl.disable(gl.BLEND);
    gl.uniform1f(a.u.uMlbOn!, 1);
    gl.uniform1f(a.u.uMlbReach!, reach);
    gl.uniform2f(a.u.uMlbSheet!, this.dw, this.dh);
    gl.uniform1i(a.u.uMlbDir!, g.bindTex(0, this.layerDir!.tex[0]!));
    gl.uniform1i(a.u.uCoverR!, g.bindTex(1, this.layerFilm!.tex[0]!));
    gl.uniform1i(a.u.uCoverB!, g.bindTex(2, this.motionFilm!.tex[0]!));
    gl.uniform1i(a.u.uInkAR!, g.bindTex(3, this.layerInk!.read.tex[0]!));
    gl.uniform1i(a.u.uInkBR!, g.bindTex(4, this.layerInk!.read.tex[1]!));
    gl.uniform2f(a.u.uOutSize!, this.dw, this.dh);
    g.draw(this.motionInk!.read, region);
    this.motionMirrorFresh = true;
    this.motionMirrorFull = false;
    this.motionMirrorDirty = null;
    this.motionMirrorReach = reach;
  }

  /* ------------------------------------------- 261125-kvl: the stroke layer */

  /**
   * The per-stroke gate — the SAME predicate at stroke start, every dab and
   * the merge: Edge amount on, the bristle Brush, a bristle response. Never
   * `bristleContent` (sheet-sticky, and set only on the stroke's FIRST dab —
   * reached after both stroke-creation sites, so a fresh engine's first Edge
   * stroke would open no layer) and never a value captured at open: the law
   * reads `this.params` live, so a mid-stroke amount change moves the display
   * and the merge together. Only the open/closed decision is fixed at start.
   */
  private layerStrokeActive(s: Stroke): boolean {
    // 67-02 (PROJ-16): a Shift-held erosion stroke paints nothing — it must
    // never open (or merge) the Edge stroke layer.
    // quick 261128-r9p: the Edge-blur amount alone also opens the layer (the
    // filter lives inside the layer reads), so the OR is the shipped gate;
    // the pair 0/0 still opens nothing.
    // quick 261208-ize: a live Solid Bristle motion stroke opens the layer too
    // — the directional blur lives in this layer's film, never in the sheet.
    // quick 261228-moi: a photoPrint stroke joins the stroke-layer law so the
    // Opacity parameter (edgeFade, the inverted Opacity row) and Edge blur
    // govern the reveal; the layer merge's aEff = A·cover_L is the ceiling.
    return !s.smoothRelief && (this.params.edgeFade > 0 || this.params.edgeBlur > 0 || this.motionLayerActive())
      && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);
  }

  /** Allocate the lazy layer targets (once per engine life, 42 B/px: the two
   *  RGBA16F ink halves 32, the film 6 (cover + lateral + Q2b law), the two
   *  R16F reliefs 2 + 2). */
  private ensureLayer() {
    if (this.layerAllocated && this.layerInk !== null && this.layerFilm !== null
      && this.layerRelief !== null && this.mergeRelief !== null) return;
    const { gl, g } = this;
    this.layerInk = g.double(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);
    // Attachment 0 is the layer's cover (`cover_L`); attachment 1 is the MIN
    // lateral coordinate `clamp(|across| / uLayerEdge, 0, 1)` (1 at the
    // stroke's visual edge, BRISTLE_LAYER_EDGE). Q2b's attachment 2 is the
    // surface-LAW channel — the RAW gather alpha, never uCoverTarget·g.alpha —
    // so the opacity factor cannot enter the law. NEAREST: the merge reads one
    // texel per texel.
    // Attachment 0 is RG: cover in .x, the per-dab replace-weight numerator
    // λ·cover in .y (quick 261221-fte: the per-texel weight that suppresses
    // the sheet relief under the stroke, live = committed).
    this.layerFilm = g.target(this.dw, this.dh, [HALF_FLOAT_RG, HALF_FLOAT_R, HALF_FLOAT_R], gl.NEAREST);
    this.layerRelief = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    this.mergeRelief = g.target(this.dw, this.dh, [HALF_FLOAT_R], gl.LINEAR);
    this.layerAllocated = true;
  }

  /**
   * Open the stroke layer for `s` (stroke start). Clears the layer: ink and
   * relief to zero, and the film to (cover 0, lateral 1, law 0) — the reset
   * law of `strokeLayerClearFS` (Q2b's law channel zeroed so a stale surface
   * from the previous stroke can never leak into the display). `clearTarget`
   * cannot be reused on the film, because a lateral field of zero would read
   * every texel as "core" before the first dab covers it.
   */
  private openLayer(s: Stroke) {
    if (!this.layerStrokeActive(s)) return;
    this.ensureLayer();
    const { gl, g } = this;
    g.clearTarget(this.layerInk!.read);
    g.clearTarget(this.layerInk!.write);
    invalidateCarry(this.layerInkCarry);
    g.clearTarget(this.layerRelief!);
    const clear = this.programs.strokeLayerClear;
    clear.bind();
    gl.disable(gl.BLEND);
    g.draw(this.layerFilm, { x0: 0, y0: 0, x1: this.dw, y1: this.dh });
    this.layerOpen = true;
    this.layerStroke = s;
    this.layerRect = null;
    this.liveReliefDirty = null;
    // 261208-ize: the first motion dab's beginMotionMirror clears the mirror
    // targets — no open-time clear needed, only the per-stroke resets.
    this.motionMirrorStroke = null;
    this.motionMirrorFresh = false;
    this.mlbStrokeRadius = 0;
  }

  /**
   * Close the layer without committing. Idempotent and safe on an already
   * nulled layer — the recreate sites null the fields first and free the
   * targets, so a later discard in the same call path is a no-op and never
   * clears a freed target. Clears only while a stroke's layer is open.
   */
  private discardLayer() {
    if (this.layerOpen) {
      const { g } = this;
      g.clearTarget(this.layerInk!.read);
      g.clearTarget(this.layerInk!.write);
      invalidateCarry(this.layerInkCarry);
      g.clearTarget(this.layerFilm!);
      g.clearTarget(this.layerRelief!);
    }
    this.layerOpen = false;
    this.layerStroke = null;
    this.layerRect = null;
    this.liveReliefDirty = null;
    // 261208-ize: the motion mirror's stroke binding and reach reset with the
    // layer — a reused engine never blurs a fresh stroke through a stale mirror.
    this.motionMirrorStroke = null;
    this.motionMirrorFresh = false;
    this.mlbStrokeRadius = 0;
  }

  /** Drop every reference to the layer targets (their disposal is the caller's). */
  private forgetLayer() {
    this.layerInk = null;
    this.layerFilm = null;
    this.layerRelief = null;
    this.mergeRelief = null;
    this.layerDir = null;
    this.motionInk = null;
    this.motionFilm = null;
    this.motionMirrorStroke = null;
    this.motionMirrorDirty = null;
    this.liveReliefDirty = null;
    this.motionMirrorFull = false;
    this.motionMirrorFresh = false;
    this.motionMirrorReach = -1;
    this.mlbStrokeRadius = 0;
    invalidateCarry(this.layerInkCarry);
    this.layerOpen = false;
    this.layerStroke = null;
    this.layerRect = null;
    this.layerAllocated = false;
  }

  /**
   * Commit the open layer for `s` at stroke end: ONE merge over the stroke's
   * rect with the frozen encoder, then clear and close. Runs inside the
   * stroke's undo step and after the end-cap dab, BEFORE `this.stroke = null`.
   */
  private commitLayer(s: Stroke) {
    if (!this.layerOpen) return;
    if (this.layerStroke !== s) {
      this.discardLayer();
      return;
    }
    const rect = this.layerRect;
    if (rect) {
      // quick 261128-r9p: the blur reads taps beyond the layer's own
      // footprint, so the commit rect grows by the ceil'd radius plus one
      // (the spill cap) on every side, clamped to the sheet. The tiles are
      // saved for undo BEFORE the merge with wake false: the filter never
      // moves the fluid sim, so one undo still restores the sheet including
      // its spill. Outside the raw footprint aEff is 0 and the merge copies
      // the sheet verbatim, so the extra ring is a verified no-op.
      // 261208-ize: the motion blur reaches further — grow by the larger of
      // the Edge radius and the motion reach (max(layerBlurRadius, 0) is the
      // shipped grow at motion 0 and for every Edge stroke).
      const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;
      const expanded = {
        x0: Math.max(0, rect.x0 - grow),
        y0: Math.max(0, rect.y0 - grow),
        x1: Math.min(this.dw, rect.x1 + grow),
        y1: Math.min(this.dh, rect.y1 + grow),
      };
      this.touch(expanded, false);
      this.mergeStrokeLayer(expanded);
    }
    this.discardLayer();
  }

  /** The ONE layer-alpha uniform every layer shader reads: the global
   *  transparency amount (2026-11-27 — the lateral fade and its falloff are
   *  retired; the whole layer film is uniformly (1 − amount)). */
  private bindLayerAlpha(p: Program) {
    const { gl } = this;
    gl.uniform1f(p.u.uEdgeFade!, clamp(this.params.edgeFade, 0, 1));
  }

  /** The Edge-blur outer-ring radius in document texels at the current
   *  amount — the commit rect grows by this (ceil'd) plus one. */
  private layerBlurRadius(): number {
    return clamp(this.params.edgeBlur, 0, 1) * EDGE_BLUR_RADIUS_MAX;
  }

  /** quick 261128-r9p: the Edge-blur uniforms every layer shader reads — the
   *  ONE filter law, bound to the three merge programs and the live display at
   *  the same values. `uBlurOn` 0 is the neutral branch (every helper returns
   *  its raw sample). Radius and reach are document texels: radius = amount ×
   *  EDGE_BLUR_RADIUS_MAX (the outer ring), reach = the D-06 4..16 ramp
   *  (EDGE_BLUR_REACH_MIN at falloff 0, EDGE_BLUR_REACH_MAX at falloff 100) —
   *  how deep the rim mask works inward. The floor is what makes falloff 0
   *  visibly soften the contour; the cap is what keeps falloff 100 a band
   *  instead of a whole-brush blur. */
  private edgeBlurUniforms(p: Program) {
    const { gl } = this;
    // 261208-ize: a motion stroke supersedes Edge blur while it is live (the
    // mirror IS the blur); motion 0 and every non-motion stroke bind the
    // shipped value.
    gl.uniform1f(p.u.uBlurOn!, this.params.edgeBlur > 0 && !this.motionLayerActive() ? 1 : 0);
    gl.uniform1f(p.u.uBlurRadius!, this.layerBlurRadius());
    gl.uniform1f(
      p.u.uBlurReach!,
      EDGE_BLUR_REACH_MIN + (EDGE_BLUR_REACH_MAX - EDGE_BLUR_REACH_MIN) * clamp(this.params.edgeBlurFalloff, 0, 1),
    );
    gl.uniform2f(p.u.uBlurSheet!, this.dw, this.dh);
  }

  /**
   * Resolve per-draw-buffer blend for the layer film's two attachments, once
   * per engine life. WebGL2 does NOT put ES 3.0's `blendFunci` on the context
   * (measured in this Chrome: absent — the methods live on the
   * OES_draw_buffers_indexed extension as `blendFunciOES`), and a few early
   * WebGL2 builds had the core spellings, so both are accepted. `null` means
   * neither exists and `bristleLayerInk` runs the same law as two
   * single-attachment draws (MIN is a core blend equation).
   */
  private layerBlend(): PerBufferBlend | null {
    if (this.layerBlendChecked) return this.layerBlendExt;
    this.layerBlendChecked = true;
    const gl = this.gl as unknown as {
      blendFunci?: (buf: number, src: number, dst: number) => void;
      blendEquationi?: (buf: number, mode: number) => void;
    };
    if (typeof gl.blendFunci === 'function' && typeof gl.blendEquationi === 'function') {
      this.layerBlendExt = { blend: gl.blendFunci.bind(this.gl), equation: gl.blendEquationi.bind(this.gl) };
      return this.layerBlendExt;
    }
    const ext = this.gl.getExtension('OES_draw_buffers_indexed') as {
      blendFunciOES?: (buf: number, src: number, dst: number) => void;
      blendEquationiOES?: (buf: number, mode: number) => void;
    } | null;
    if (ext && typeof ext.blendFunciOES === 'function' && typeof ext.blendEquationiOES === 'function') {
      this.layerBlendExt = { blend: ext.blendFunciOES.bind(ext), equation: ext.blendEquationiOES.bind(ext) };
    }
    return this.layerBlendExt;
  }

  /** Draw the current program into ONE attachment of `target` (the no-extension
   *  fallback for the layer film: the other attachment's output is discarded). */
  private drawView(target: Target, attachment: number, rect: Rect) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.views[attachment]!);
    gl.viewport(0, 0, target.w, target.h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(rect.x0, rect.y0, Math.max(0, rect.x1 - rect.x0), Math.max(0, rect.y1 - rect.y0));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }

  /**
   * 261222-fhh Law 2: the ONE uniform set for strokeLayerReliefFS — shared by
   * the merge's pass 3 and the live refresh so live = committed.
   */
  private bindStrokeLayerRelief(p: Program, s: Stroke) {
    const { gl, g } = this;
    const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;
    gl.uniform1i(p.u.uReliefS!, g.bindTex(0, this.relief.tex[0]!));
    gl.uniform1i(p.u.uReliefL!, g.bindTex(1, motion ? this.motionFilm!.tex[1]! : this.layerRelief!.tex[0]!));
    gl.uniform1i(p.u.uCoverL!, g.bindTex(2, motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!));
    gl.uniform2f(p.u.uOutSize!, this.dw, this.dh);
    this.bindLayerAlpha(p);
    this.edgeBlurUniforms(p);
    gl.uniform1i(p.u.uMarker!, g.bindTex(3, this.marker.read.tex[0]!));
    gl.uniform1f(p.u.uBurialThick!, burialThickFor(this.brush.id));
    gl.uniform1f(p.u.uLevelBase!, LEVEL_BASE);
    gl.uniform1f(p.u.uKeepBase!, REPLACE_KEEP_BASE);
    gl.uniform1f(p.u.uLevelRadiusPx!, s.levelRadiusPx);
    gl.uniform1f(p.u.uLevelActive!, this.burialOn() ? 1 : 0);
  }

  /**
   * 261222-fhh Law 2: refresh the derived equalized live relief field over
   * `rect` (expanded by the blur/level reach so the spill reads the new
   * bytes), BEFORE any display or gather read binds liveReliefEq.
   */
  private refreshLiveReliefEq(rect: Rect, s: Stroke) {
    const { gl, g } = this;
    const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;
    if (motion) this.refreshMotionMirror();
    const grow = Math.ceil(Math.max(this.layerBlurRadius(), this.mlbReachTexels())) + 1;
    const expanded = {
      x0: Math.max(0, rect.x0 - grow),
      y0: Math.max(0, rect.y0 - grow),
      x1: Math.min(this.dw, rect.x1 + grow),
      y1: Math.min(this.dh, rect.y1 + grow),
    };
    const r = this.programs.strokeLayerRelief;
    r.bind();
    gl.disable(gl.BLEND);
    this.bindStrokeLayerRelief(r, s);
    g.draw(this.liveReliefEq!, expanded);
  }

  /**
   * 261222-fhh Law 2: freeze the per-stroke equalization radius (from the
   * stroke's start radius, clamped 4..20 px) at stroke start. While a layer is
   * open, seed liveReliefEq from the sheet relief — an empty layer's merge is
   * the identity, so the seed equals the uLevelActive-0 union exactly (the
   * surface+layer display reads unit 7 unconditionally on the law weight).
   */
  private beginLevel(s: Stroke) {
    if (this.burialOn()) s.levelRadiusPx = levelRadiusPx(this.radius(s.tool, 0, 0, 1) * this.dh);
    if (this.layerOpen) {
      this.g.blit(this.relief.views[0]!, 0, 0, this.liveReliefEq!.views[0]!, 0, 0, this.dw, this.dh);
      this.liveReliefDirty = null;
    }
    // 261222-fhh Law 2 (direct path): a non-layer surface stroke under burial
    // takes the unified direct path — snapshot the pre-stroke relief into
    // reliefStart (full doc; the telescoping identity needs the whole field)
    // and zero the stroke-film accumulators over the previous direct stroke's
    // bbox, so every direct stroke starts from a blank film and its own
    // snapshot. A layer stroke never takes directLevel.
    if (this.burialOn() && !this.layerOpen) {
      s.directLevel = true;
      this.g.blit(this.relief.views[0]!, 0, 0, this.reliefStart!.views[0]!, 0, 0, this.dw, this.dh);
      if (this.directStrokeRect !== null) {
        this.g.clearTarget(this.strokeFilm!, this.directStrokeRect);
        this.directStrokeRect = null;
      }
    }
  }

  /**
   * THE STROKE-END MERGE — three passes into the WRITE halves, then a copy
   * back over `rect` only. The read halves stay authoritative: a swap would
   * leave the read half stale outside the merge rect (lastAdvectRect minus
   * mergeRect), so it is never done.
   */
  private mergeStrokeLayer(rect: Rect) {
    const { gl, g } = this;
    this.mergeDraws++;
    // 261208-ize: a motion stroke's commit reads the SAME mirror the live
    // display shows — refresh it (incremental; a clean mirror is reused)
    // before the passes bind it. Live = committed by construction.
    const motion = this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;
    if (motion) this.refreshMotionMirror();
    // Pass 1: ONE component-wise coefficient lerp,
    // `film = mix(sheet film, layer film, aEff)`, written back in storage
    // form (`ink = film − fixed`). No band target, no fit, no k division.
    const m = this.programs.strokeLayerMerge;
    m.bind();
    gl.disable(gl.BLEND);
    gl.uniform1i(m.u.uInkA!, g.bindTex(0, this.ink.read.tex[0]!));
    gl.uniform1i(m.u.uInkB!, g.bindTex(1, this.ink.read.tex[1]!));
    gl.uniform1i(m.u.uFixedA!, g.bindTex(2, this.fixed.tex[0]!));
    gl.uniform1i(m.u.uFixedB!, g.bindTex(3, this.fixed.tex[1]!));
    gl.uniform1i(m.u.uLayerA!, g.bindTex(4, motion ? this.motionInk!.read.tex[0]! : this.layerInk!.read.tex[0]!));
    gl.uniform1i(m.u.uLayerB!, g.bindTex(5, motion ? this.motionInk!.read.tex[1]! : this.layerInk!.read.tex[1]!));
    gl.uniform1i(m.u.uCoverL!, g.bindTex(6, motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!));
    gl.uniform2f(m.u.uOutSize!, this.dw, this.dh);
    this.bindLayerAlpha(m);
    this.edgeBlurUniforms(m);
    g.draw(this.ink.write, rect);
    // Pass 2: `cover_out = 1 − (1 − cover_S)·(1 − aEff)`.
    const c = this.programs.strokeLayerCover;
    c.bind();
    gl.disable(gl.BLEND);
    gl.uniform1i(c.u.uCoverS!, g.bindTex(0, this.cover.read.tex[0]!));
    gl.uniform1i(c.u.uCoverL!, g.bindTex(1, motion ? this.motionFilm!.tex[0]! : this.layerFilm!.tex[0]!));
    gl.uniform2f(c.u.uOutSize!, this.dw, this.dh);
    this.bindLayerAlpha(c);
    this.edgeBlurUniforms(c);
    g.draw(this.cover.write, rect);
    // Pass 3: the sheet relief is suppressed per texel under the stroke by
    // `1 − w(uv)` where w = λ(x)·aEff rides the layer film's Y lane (quick
    // 261221-fte) — relief_out = relief_S·(1 − layerReplaceW) + aEff·relief_L;
    // w 0 recovers the additive union.
    const r = this.programs.strokeLayerRelief;
    r.bind();
    gl.disable(gl.BLEND);
    this.bindStrokeLayerRelief(r, this.layerStroke!);
    g.draw(this.mergeRelief!, rect);
    // Pass 4 (Q2b + quick 261209-fze): the surface-LAW union into the sheet
    // marker, `m_out = 1 − (1 − m_S)(1 − law)` — the same union the direct
    // stamp accumulates per dab, now for every SURFACE bristle layer merge
    // (Pen 1B excepted). NO bindLayerAlpha and no lateralWeight: the opacity
    // factor never enters the law. The Edge-blur uniforms are bound so a
    // blur spill is marked exactly as the live display shows it.
    const surfaceStroke = isSurfaceBristleResponse(this.brush);
    if (surfaceStroke) {
      const k = this.programs.strokeLayerMarker;
      k.bind();
      gl.disable(gl.BLEND);
      gl.uniform1i(k.u.uMarkerS!, g.bindTex(0, this.marker.read.tex[0]!));
      gl.uniform1i(k.u.uLayerLaw!, g.bindTex(1, motion ? this.motionFilm!.tex[2]! : this.layerFilm!.tex[2]!));
      gl.uniform1f(k.u.uMarkerGain!, this.surfaceGain());
      gl.uniform1f(k.u.uMarkerBurial!, burialThickFor(this.brush.id));
      gl.uniform2f(k.u.uOutSize!, this.dw, this.dh);
      this.edgeBlurUniforms(k);
      g.draw(this.marker.write, rect);
    }
    // Copy back — the rect only; outside it the halves already agree.
    const w = rect.x1 - rect.x0, h = rect.y1 - rect.y0;
    if (w <= 0 || h <= 0) return;
    // IN-02 (261206-gjh): set the flag only AFTER the empty-rect return — a
    // merge that wrote nothing (zero-width scissor above) must not flip it.
    // The invariant is "the marker texture may be nonzero", never "a solid
    // merge happened".
    if (surfaceStroke) this.markerContent = true;
    for (let i = 0; i < 2; i++) {
      g.blit(this.ink.write.views[i]!, rect.x0, rect.y0, this.ink.read.views[i]!, rect.x0, rect.y0, w, h);
    }
    g.blit(this.cover.write.views[0]!, rect.x0, rect.y0, this.cover.read.views[0]!, rect.x0, rect.y0, w, h);
    g.blit(this.mergeRelief!.views[0]!, rect.x0, rect.y0, this.relief.views[0]!, rect.x0, rect.y0, w, h);
    if (surfaceStroke) g.blit(this.marker.write.views[0]!, rect.x0, rect.y0, this.marker.read.views[0]!, rect.x0, rect.y0, w, h);
    // 261125-kvl (WR-01): a just-merged stroke is STILL WET. The dabs now
    // stamp last-touch like the sheet path (261126), but those stamps sit
    // under the SHEET's cover — where the layer paints over bare paper the
    // weight is 0, so without this stamp the layer's OWN new film would read
    // dry (up to the one-week sentinel) to the next stroke. ONE stamp draw
    // over the merge rect, weighted by the merged cover pass 2 just produced
    // — a texel the layer did not cover keeps its true age. Same carry
    // discipline as bristleTouch: the halves are equal outside the carried
    // rect, blitted read-to-write here, and the scissored draw plus swap
    // leaves this rect as the only difference.
    // Undo is safe: every dab's prologue ran touch(rect) with the last-touch
    // read half in its snapshot (snapshotLayers' fifth entry), and the merge
    // rect is the union of those exact dabs, so the saved tiles revert this
    // stamp together with the merged paint.
    const t = this.programs.bristleTouch!;
    const carry = takeCarry(this.touchCarry);
    if (carry) g.blit(this.lastTouch.read.views[0]!, carry.x0, carry.y0, this.lastTouch.write.views[0]!, carry.x0, carry.y0, carry.x1 - carry.x0, carry.y1 - carry.y0);
    t.bind();
    gl.disable(gl.BLEND);
    gl.uniform1i(t.u.uTimes!, g.bindTex(0, this.lastTouch.read.tex[0]!));
    gl.uniform1i(t.u.uCover!, g.bindTex(1, this.cover.read.tex[0]!));
    gl.uniform1f(t.u.uNow!, this.nowSec());
    g.draw(this.lastTouch.write, rect);
    this.lastTouch.swap();
    recordStamp(this.touchCarry, rect);
  }

  /** (Re)create a blank `w`×`h` sheet. Discards the painting. */
  private createDocument([w, h]: [number, number]) {
    const oldAspect = this.aspect;
    [this.dw, this.dh] = clampDocSize(w, h, this.maxSide);
    // a reference placed on paper of another shape would be stretched; fit it afresh
    if (this.ref && Math.abs(this.aspect - oldAspect) > 1e-3) this.fitReference();
    // 261125-kvl: the layer targets are about to be freed with everything else;
    // a surviving field would make ensureLayer() skip re-allocation.
    this.underlayBase = null;
    this.photoBaseTarget = null;
    this.decalNormal = null;
    this.forgetLayer();
    this.g.disposeTargets();
    this.allocateTargets();
    if (this.underlayTex !== null) this.convertUnderlay();
    if (this.photoBaseTex !== null) this.convertPhotoBase();
    this.allocateHistory();

    // 64-21: a pinned seed makes the sheet a recorded constant across replays;
    // an unpinned engine keeps the pre-64-21 per-sheet roll, byte for byte.
    this.paperSeed = this.paperSeedPin ?? this.rng();
    this.paperScale = PAPER_UNITS / this.dh;
    this.paperOrigin = [0, 0];
    this.drawPaper(this.paper, this.paperOrigin, this.paperScale);

    this.resetPaintState();
    if (this.fitMode) this.fitZoom(); else this.updateView();
    this.notifyHistory();
  }

  private resetPaintState() {
    this.active = null;
    this.painted = null;
    this.everPainted = null;
    this.dirty = null;
    this.dirtyAll = true;
    this.lastWet = -Infinity;
    this.wetPeak = 0;
    this.fixTimer = 0;
    this.autoFix = false;
    this.flowSpeed = 0;
  }

  /**
   * Change the sheet to `w`×`h` texels, keeping the painting at its size and centred:
   * a bigger sheet adds blank paper around it, a smaller one crops it. The paper grain
   * stays registered under the paint. The change is one undo step; the steps before it
   * are forgotten (their undo tiles belong to the old sheet).
   */
  resizeDocument(w: number, h: number) {
    [w, h] = clampDocSize(w, h, this.maxSide);
    const ow = this.dw, oh = this.dh;
    if (w === ow && h === oh) return;
    this.stroke = null;
    this.restoreStrokePigment();
    this.dropFill();
    this.queue = [];
    this.autoFix = false;   // a newer step makes the settle-cap fix permanent
    const { g } = this;
    const ox = Math.round((w - ow) / 2), oy = Math.round((h - oh) / 2);
    const meta: StepMeta = { ...this.currentMeta(), whole: this.captureWhole(), paperOrigin: [...this.paperOrigin] };
    const old = { targets: this.docTargets(), ink: this.ink.read, fixed: this.fixed, wet: this.wet.read, relief: this.relief, cover: this.cover.read, lastTouch: this.lastTouch.read, marker: this.marker.read };
    // Phase 67 UAT: the decal normal-detail target is document-sized and
    // outside docTargets() — carried across the resize beside the relief field.
    const oldDecalNormal = this.decalNormal;
    this.decalNormal = null;
    // 261125-kvl: the old set (layer targets included) is disposed at the end
    // of this method; null the fields BEFORE anything can bind them again.
    // 261217-h8y: the converted base pair is document-sized and outside
    // docTargets() — release it before the size change, re-convert after.
    this.releaseUnderlayBase();
    this.releasePhotoBasePair();
    this.forgetLayer();
    this.dw = w; this.dh = h;
    this.allocateTargets();
    if (this.underlayTex !== null) this.convertUnderlay();
    if (this.photoBaseTex !== null) this.convertPhotoBase();
    this.history.beginBoundary({ kind: 'resize', label: `Resize ${w} × ${h}` }, meta, w, h);

    // the overlap of the old sheet (shifted by ox, oy) and the new one
    const sx = Math.max(0, -ox), sy = Math.max(0, -oy), dx = Math.max(0, ox), dy = Math.max(0, oy);
    const cw = Math.min(ow - sx, w - dx), ch = Math.min(oh - sy, h - dy);
    const copy = (src: Target, dsts: Target[]) => {
      if (cw > 0 && ch > 0) src.views.forEach((v, i) => dsts.forEach(d => g.blit(v, sx, sy, d.views[i], dx, dy, cw, ch)));
    };
    copy(old.ink, [this.ink.read, this.ink.write]);
    copy(old.wet, [this.wet.read, this.wet.write]);
    copy(old.fixed, [this.fixed]);
    copy(old.relief, [this.relief]);   // Phase 64: a resized sheet keeps its relief
    copy(old.cover, [this.cover.read, this.cover.write]);   // SPIKE 001: and its coverage
    copy(old.lastTouch, [this.lastTouch.read, this.lastTouch.write]);   // 64-24: and its last-touch memory
    copy(old.marker, [this.marker.read, this.marker.write]);   // Q2b: and its per-texel surface law
    if (oldDecalNormal !== null) {
      this.decalNormal = g.target(w, h, [HALF_FLOAT_RG], this.gl.LINEAR);
      copy(oldDecalNormal, [this.decalNormal]);   // Phase 67 UAT: and its decal normal detail
      g.disposeTarget(oldDecalNormal);
    }
    invalidateCarry(this.touchCarry);   // both halves were just copied identically; a stale rect may not exist in the new geometry
    old.targets.forEach(t => g.disposeTarget(t));

    this.paperOrigin = [this.paperOrigin[0] - ox, this.paperOrigin[1] - oy];
    this.drawPaper(this.paper, this.paperOrigin, this.paperScale);

    const shift = (r: Rect | null): Rect | null => {
      if (!r) return null;
      const n = { x0: Math.max(0, r.x0 + ox), y0: Math.max(0, r.y0 + oy), x1: Math.min(w, r.x1 + ox), y1: Math.min(h, r.y1 + oy) };
      return n.x1 > n.x0 && n.y1 > n.y0 ? n : null;
    };
    this.active = shift(this.active);
    this.painted = shift(this.painted);
    this.everPainted = shift(this.everPainted);
    this.dirty = null;
    const rr = this.refRect;
    this.refRect = { x: (rr.x * ow + ox) / w, y: (rr.y * oh + oy) / h, w: (rr.w * ow) / w, h: (rr.h * oh) / h };

    if (this.fitMode) this.fitZoom(); else this.updateView();
    this.notifyHistory();
    this.callbacks.onDocumentChange?.(this.docState());
    this.schedule();
  }

  /* ------------------------------------------------- whole-document state */

  /** The paint layers, cropped to where anything was ever painted. */
  private captureWhole(): WholeDoc {
    const r = this.everPainted;
    const { g, dw, dh } = this;
    const read = (fb: WebGLFramebuffer, ch: 1 | 2 | 4) => (r ? g.readHalf(fb, dw, dh, ch, r) : new Uint16Array(0));
    // 64-24 (D-24): the last-touch layer is EXACT f32 — a half-float round-trip
    // would clamp the one-week sentinel and every restored sheet would read as
    // freshly touched.
    // 64-26 (WR-03): the record is the CLOCK-FREE form — ages, not raw stamps —
    // so capture and restore may live on different engine clocks. Upload
    // re-stamps (uploadWhole); nothing else converts.
    const readF = (fb: WebGLFramebuffer) => (r ? g.readFloat(fb, dw, dh, r) : new Float32Array(0));
    return {
      w: dw, h: dh, rect: r ? { ...r } : null,
      layers: {
        inkA: read(this.ink.read.views[0], 4), inkB: read(this.ink.read.views[1], 4),
        fixedA: read(this.fixed.views[0], 4), fixedB: read(this.fixed.views[1], 4),
        wet: read(this.wet.read.views[0], 1),
        relief: read(this.relief.views[0], 1),
        cover: read(this.cover.read.views[0], 1),
        lastTouch: stampsToAges(readF(this.lastTouch.read.views[0]), this.nowSec()),
        marker: read(this.marker.read.views[0], 4),
      },
    };
  }

  /** Put `whole`'s layers into the (blank) current targets; both halves of the ping-pong pairs. */
  private uploadWhole(whole: WholeDoc) {
    const r = whole.rect;
    // Q2b: the marker-content flag is RE-DERIVED from the uploaded bytes; a
    // blank record carries none, so the sheet is blank by construction.
    this.markerContent = false;
    if (!r) return;
    const { gl, g } = this;
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    // 64-24: `WholeDoc.layers` is a union record (the last-touch layer is exact
    // f32); every half-float layer still restores through the same helper, so
    // narrow here — an engine-produced record always carries Uint16Array for
    // these keys.
    const up = (tex: WebGLTexture, format: number, data: Uint16Array | Float32Array) => {
      if (!(data instanceof Uint16Array)) throw new Error('whole-document layer is not half float');
      g.uploadHalf(tex, r.x0, r.y0, w, h, format, data);
    };
    // 64-24: the last-touch memory is EXACT f32 (see captureWhole).
    const upF = (tex: WebGLTexture, data: Float32Array) => g.uploadFloat(tex, r.x0, r.y0, w, h, data);
    for (const t of [this.ink.read, this.ink.write]) { up(t.tex[0], gl.RGBA, whole.layers.inkA); up(t.tex[1], gl.RGBA, whole.layers.inkB); }
    up(this.fixed.tex[0], gl.RGBA, whole.layers.fixedA);
    up(this.fixed.tex[1], gl.RGBA, whole.layers.fixedB);
    for (const t of [this.wet.read, this.wet.write]) up(t.tex[0], gl.RED, whole.layers.wet);
    up(this.relief.tex[0], gl.RED, whole.layers.relief);
    // 64-14: coverage is a document layer — restore it into both halves of its
    // ping-pong pair, exactly like water.
    for (const t of [this.cover.read, this.cover.write]) up(t.tex[0], gl.RED, whole.layers.cover);
    // 64-24: the last-touch memory restores into both halves too — but only
    // when the record actually carries exact floats (the narrowing guard keeps
    // a hypothetical half-float-era record from uploading garbage).
    // 64-26 (WR-03): the record carries AGES; re-stamp them on THIS clock into
    // a NEW array (the record is a cached snapshot restored repeatedly and must
    // never be mutated) and upload the stamps into both halves.
    const lt = whole.layers.lastTouch;
    if (lt instanceof Float32Array) {
      const stamps = agesToStamps(lt, this.nowSec());
      for (const t of [this.lastTouch.read, this.lastTouch.write]) upF(t.tex[0], stamps);
    }
    // Solid Bristle Q2b (261206-gjh): the per-texel surface marker restores
    // into both halves like every document layer, then the content flag is
    // RE-DERIVED from the uploaded bytes (any nonzero half => true) so undo,
    // resize, DocumentSnapshot restore and applyWhole share one truth.
    for (const t of [this.marker.read, this.marker.write]) up(t.tex[0], gl.RGBA, whole.layers.marker);
    const mk = whole.layers.marker;
    if (mk instanceof Uint16Array) {
      for (let i = 0; i < mk.length; i++) {
        if (mk[i] !== 0) { this.markerContent = true; break; }
      }
    }
    invalidateCarry(this.touchCarry);   // both halves were just written identically
    this.everPainted = { ...r };
  }

  /** Replace the sheet with `whole` (another size, usually), keeping the history atlases. */
  private applyWhole(whole: WholeDoc, paperOrigin: [number, number]) {
    const old = this.docTargets();
    // 261125-kvl: same rule as resize — the old layer set is freed below.
    // 261217-h8y: the converted base pair follows the document size.
    this.releaseUnderlayBase();
    this.releasePhotoBasePair();
    this.releaseDecalNormal();
    this.forgetLayer();
    this.dw = whole.w; this.dh = whole.h;
    this.allocateTargets();
    if (this.underlayTex !== null) this.convertUnderlay();
    if (this.photoBaseTex !== null) this.convertPhotoBase();
    old.forEach(t => this.g.disposeTarget(t));
    this.history.resize(this.dw, this.dh);
    this.paperOrigin = [...paperOrigin];
    this.drawPaper(this.paper, this.paperOrigin, this.paperScale);
    this.everPainted = null;
    this.uploadWhole(whole);
    this.dirty = null;
    this.dirtyAll = true;
    if (this.fitMode) this.fitZoom(); else this.updateView();
  }

  private docState(): DocState {
    return {
      paperId: this.paperPreset.id,
      paperStrength: this.paperStrength,
      reference: { image: this.ref?.src ?? null, rect: { ...this.refRect }, opacity: this.refOpacity, visible: this.refVisible },
    };
  }

  /** Paper and reference state as undo tracks it. */
  get documentState(): DocState { return this.docState(); }

  /** Bring paper / reference state back (after undo, redo or a project opened). */
  private applyDocState(d: DocState) {
    const preset = PAPERS.find(p => p.id === d.paperId);
    if (preset && preset !== this.paperPreset) { this.paperPreset = preset; this.drawPaper(this.paper, this.paperOrigin, this.paperScale); }
    this.paperStrength = clamp(d.paperStrength, 0, 1);
    const r = d.reference;
    if (r.image !== (this.ref?.src ?? null)) this.uploadReference(r.image);
    this.refRect = { ...r.rect };
    this.refOpacity = r.opacity;
    this.refVisible = r.visible;
    this.dirtyAll = true;
  }

  /**
   * Record a document-level change that has already been applied (paper, reference) as
   * one undo step; `before` is the state to come back to.
   */
  recordChange(kind: StepKind, label: string, before: DocState) {
    this.dropFill();
    this.autoFix = false;   // a newer step makes the settle-cap fix permanent
    if (!this.stepRecording) return;   // LIVE-SEED: invisible to the undo memory
    this.history.begin({ kind, label }, { ...this.currentMeta(), doc: before } satisfies StepMeta);
    this.notifyHistory();
  }

  /** The painting as it is now, ready to be saved. */
  snapshot(): DocumentSnapshot {
    const m = this.currentMeta();
    return {
      whole: this.captureWhole(),
      paper: { id: this.paperPreset.id, seed: this.paperSeed, origin: [...this.paperOrigin], scale: this.paperScale, strength: this.paperStrength },
      wet: { wetAgo: m.wetAgo, wetPeak: m.wetPeak, active: m.active, painted: m.painted },
      reference: m.doc.reference,
      view: { zoom: this.zoomLevel, pan: [...this.pan], fitted: this.fitMode },
    };
  }

  /**
   * SHEET SNAPSHOT (2026-11-22): the exact sheet layer set, for a host that
   * wants to bring a frame's committed base back WITHOUT replaying its
   * script — the same session's sheet cache AND a re-bake engine handing its
   * exact result to the live engine. This is a SHEET snapshot, not a
   * document one: no paper, no history, no view and no wet bookkeeping.
   *
   * The last-touch layer travels as AGES (seconds before the capture),
   * never absolute stamps: `captureWhole` converts, so the whole-document
   * record is the clock-free form whether a saved document, an undo step or
   * this sheet cache carries it. This seam is PASS-THROUGH — the AGES law
   * lives at one boundary, and a duplicate conversion here would age the
   * values twice.
   */
  captureSheet(): SheetSnapshot {
    const whole = this.captureWhole();
    return { whole, bristleContent: this.bristleContent, markerContent: this.markerContent, wetPeak: this.wetPeak, wetAgo: Number.isFinite(this.lastWet) ? (this.clock() - this.lastWet) / 1000 : Infinity };
  }

  /**
   * Put a captured sheet back on a BLANK sheet of the same size (this method
   * wipes first, so it is always safe). Paper, history, view and the undo
   * memory are untouched. This seam is PASS-THROUGH: `uploadWhole` re-stamps
   * the record's AGES on this engine's clock, so the base blends and picks
   * up exactly as it did when captured. Returns false when the record cannot
   * be applied (size mismatch) — every caller falls back to its committed
   * image.
   */
  restoreSheet(s: SheetSnapshot): boolean {
    const whole = s.whole;
    if (whole.w !== this.dw || whole.h !== this.dh) return false;
    this.resetSheet();
    this.uploadWhole(whole);
    this.bristleContent = s.bristleContent;
    // IN-01 (261206-gjh): `markerContent` is NOT restored from the record —
    // uploadWhole re-derives it from the uploaded bytes, the one truth undo,
    // resize, DocumentSnapshot restore and applyWhole share. The SheetSnapshot
    // field stays as a record field (a host may read the captured state);
    // overwriting the re-derivation here would resurrect a stale flag the day
    // records are persisted.
    // 261123-pee: restore the wet truth beside the layers — an adopted wet
    // bake sheet must read wet to the gate AND be dryable (a Dry is a real
    // step only when `painted` names the mobile pigment).
    this.painted = whole.rect ? { ...whole.rect } : null;
    this.wetPeak = s.wetPeak ?? 0;
    this.lastWet = Number.isFinite(s.wetAgo) ? this.clock() - s.wetAgo * 1000 : -Infinity;
    this.dirty = null;
    this.dirtyAll = true;
    this.notifyHistory();
    this.schedule();
    return true;
  }

  /** Replace the painting with a saved one. History starts afresh. */
  restore(s: DocumentSnapshot) {
    const [w, h] = clampDocSize(s.whole.w, s.whole.h, this.maxSide);
    if (w !== s.whole.w || h !== s.whole.h) throw new Error(`This sheet (${s.whole.w} × ${s.whole.h}) is too large for this GPU.`);
    this.stroke = null;
    this.restoreStrokePigment();
    this.dropFill();
    this.queue = [];
    if (this.ref) { this.gl.deleteTexture(this.ref.tex); this.ref = null; }
    // 261125-kvl: disposeTargets() frees every docTargets() entry, the layer
    // set included — null the fields first (never clear a freed target).
    this.underlayBase = null;
    this.photoBaseTarget = null;
    this.decalNormal = null;
    this.forgetLayer();
    this.g.disposeTargets();
    this.dw = w; this.dh = h;
    this.allocateTargets();
    if (this.underlayTex !== null) this.convertUnderlay();
    if (this.photoBaseTex !== null) this.convertPhotoBase();
    this.allocateHistory();
    this.resetPaintState();

    this.paperPreset = PAPERS.find(p => p.id === s.paper.id) ?? DEFAULT_PAPER;
    this.paperSeed = s.paper.seed;
    this.paperScale = s.paper.scale || PAPER_UNITS / this.dh;
    this.paperOrigin = [...s.paper.origin];
    this.paperStrength = clamp(s.paper.strength, 0, 1);
    this.drawPaper(this.paper, this.paperOrigin, this.paperScale);

    this.uploadWhole(s.whole);
    const now = this.clock();
    this.lastWet = Number.isFinite(s.wet.wetAgo) ? now - s.wet.wetAgo : -Infinity;
    this.wetPeak = s.wet.wetPeak;
    this.active = s.wet.active ? { ...s.wet.active } : null;
    this.painted = s.wet.painted ? { ...s.wet.painted } : null;
    if (this.active) this.minAwakeUntil = now + 250;

    this.uploadReference(s.reference.image);
    this.refRect = { ...s.reference.rect };
    this.refOpacity = clamp(s.reference.opacity, 0, 1);
    this.refVisible = s.reference.visible;

    this.zoomLevel = clamp(s.view.zoom, MIN_ZOOM, MAX_ZOOM);
    this.pan = [...s.view.pan];
    this.fitMode = s.view.fitted;
    if (this.fitMode) this.fitZoom(); else this.updateView();
    this.notifyHistory();
    this.callbacks.onDocumentChange?.(this.docState());
    this.schedule();
  }

  /* ---------------------------------------------------------------- view */

  /** Current zoom: 1 shows one document texel per CSS pixel. */
  get zoom() { return this.zoomLevel; }

  /** True while the sheet is fitted to the window (it stays fitted as the window changes). */
  get fitted() { return this.fitMode; }

  /** While navigating (e.g. Space held) pointers on the paper pan instead of paint. */
  get navigating() { return this.nav; }
  set navigating(v: boolean) { this.nav = v; this.updateCursor(); }

  /** Zoom by `factor` keeping the document point under (clientX, clientY) in place. */
  zoomAt(clientX: number, clientY: number, factor: number) {
    const r = this.canvas.getBoundingClientRect();
    const [cw, ch] = this.canvasSize;
    const z = clamp(this.zoomLevel * factor, MIN_ZOOM, MAX_ZOOM);
    const k = z / this.zoomLevel;
    if (k === 1) return;
    const px = (clientX - r.left) * this.dpr, py = ch - (clientY - r.top) * this.dpr;
    // the sheet centre moves away from the fixed point by the zoom ratio
    const cx = cw / 2 + this.pan[0], cy = ch / 2 + this.pan[1];
    this.pan = [px - (px - cx) * k - cw / 2, py - (py - cy) * k - ch / 2];
    this.zoomLevel = z;
    this.fitMode = false;
    this.updateView();
    this.schedule();
  }

  /** Zoom to `z` about the middle of the window. */
  zoomTo(z: number) {
    const r = this.canvas.getBoundingClientRect();
    this.zoomAt(r.left + r.width / 2, r.top + r.height / 2, z / this.zoomLevel);
  }

  /** Show the whole sheet. */
  zoomToFit() { this.fitZoom(); this.schedule(); }

  /**
   * True while a stroke, fix, or wet diffusion still needs frames. Goes false
   * when the sheet settles — the point where the dry (concentrated) look is
   * what the user sees, and the right moment to capture it. While the Studio
   * holds the sheet, the wet window is the held visible-settle window
   * (`awakeUntil`): the sim sleeps at that cap instead of running the full
   * natural window.
   */
  get isAwake(): boolean {
    const now = this.clock();
    return this.active !== null &&
      (this.stroke !== null || this.fixTimer > 0 || now < this.minAwakeUntil || now < this.awakeUntil());
  }

  /**
   * True while the sheet holds standing water the Water tool can act on — the
   * live UI gate's source of truth. False during the Dry fix bake even though
   * `isAwake` is still true.
   */
  get hasStandingWater(): boolean {
    return isSheetWet({
      wetPeak: this.wetPeak,
      wetUntilMs: this.wetUntil(),
      nowMs: this.clock(),
      fixing: this.fixTimer > 0,
      held: this.holdWet,
    });
  }

  /** True while the explicit Dry fix bake is running (the raw fix-timer read). */
  get isFixing(): boolean { return this.fixTimer > 0; }

  /** True when the sheet holds paint (since the last clear) — never capture blank. */
  get hasPaint(): boolean {
    return this.everPainted !== null;
  }

  /**
   * Compositor-layer mode (Studio integration): the sheet maps 1:1 onto the
   * canvas box (no fit margin — pointer UV is the plain rect fraction) and the
   * display is pigment-on-transparent. The document fond is owned by the
   * compositor, never this surface (v1.0 compositor law).
   */
  setCompositorLayer(on: boolean): void {
    if (this.compositorLayer === on) return;
    this.compositorLayer = on;
    this.fitPadding = on ? 0 : FIT_PADDING;
    if (this.fitMode) this.fitZoom(); else this.updateView();
    this.redraw();
  }

  /**
   * 2026-11-21 live/committed parity: the committed sheet UNDER this session's
   * ink (the frame's cached aquarelle sheet — an OPAQUE MODE.transparent
   * transmittance raster, white = no pigment). The live compositor display
   * multiplies it with the live film in linear light, exactly what the capture
   * merge stores, so the first render and every re-bake agree. Pass null to
   * drop it (no committed paint, legacy real-alpha frame, or the cache hidden).
   *
   * Render-only: exports never sample it. The image is uploaded with the same
   * y-flip as the reference so document uv (y up) matches.
   */
  /**
   * 261217-h8y: true while a committed underlay is bound and converted — the
   * pickup canvas is live. Nullish on purpose (`!= null`, not `!== null`): the
   * prototype-created test harnesses (Object.create(WatercolorEngine.prototype))
   * have undefined fields and must read false, staying on the neutral set.
   * 261227-e2b: the selector is stroke-scoped — a painted underlay
   * (`underlayPickup !== false`) is picked up by every dab as before, while a
   * photo base (`underlayPickup === false`) is picked up by the pigment-free
   * Blend dab only (`dabBlend`); pigment-bearing dabs stay on the non-base
   * programs (261220-f3y byte-identical).
   */
  private basePickupActive(): boolean {
    return this.underlayTex != null && this.underlayBase != null && (this.underlayPickup !== false || this.dabBlend === true);
  }

  /**
   * 261227-e2b: true when the only base present is a photo base
   * (`underlayPickup === false`). It widens the Blend start guard so a Blend
   * runs on an untouched photo frame and binds `uPhotoBase` = 1 for the
   * Ignore-paint-mask-OFF blank-paper gate. On a painted frame or a plain
   * sheet it is false (the guard and the gate are inert).
   */
  private photoBaseBound(): boolean {
    return this.underlayTex != null && this.underlayBase != null && this.underlayPickup === false;
  }

  /**
   * quick 261228-fmr: true when a photo-base pair is converted and bound —
   * the photo-print stroke's source. No photo base, nothing deposited.
   */
  private photoPrintBound(): boolean {
    return this.photoBaseTarget !== null;
  }

  /**
   * 261217-h8y: one full-screen pass converts the uploaded underlay into the
   * coefficient pair (half-float, LINEAR + CLAMP_TO_EDGE). The pass samples the
   * uploaded texture at document uv, exactly like displayFS; the pair is
   * allocated at the current document size and re-converted on every re-upload
   * and document (re)allocation. 261227-e2b: the conversion runs on every
   * frame with an underlay texture, whether the pickup is painted
   * (`underlayPickup` true) or a photo base (false).
   */
  private convertUnderlay(): void {
    if (this.underlayTex === null) return;
    const { gl, g } = this;
    if (this.underlayBase === null) {
      this.underlayBase = this.g.target(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);
    }
    const p = (this.baseCanvasProg ??= this.g.program(S.baseCanvasFS));
    p.bind();
    gl.disable(gl.BLEND);
    gl.uniform1i(p.u.uUnderlay!, g.bindTex(0, this.underlayTex));
    g.draw(this.underlayBase);
  }

  /** 261217-h8y: free the converted underlay pair (dropped underlay / destroy). */
  private releaseUnderlayBase(): void {
    if (this.underlayBase !== null) {
      this.g.disposeTarget(this.underlayBase);
      this.underlayBase = null;
    }
  }

  /**
   * quick 261228-fmr: the photo-print source pair — the same conversion pass
   * as convertUnderlay, fed the setPhotoBase texture. The pair is allocated at
   * the current document size and re-converted on every re-upload and document
   * (re)allocation.
   */
  private convertPhotoBase(): void {
    if (this.photoBaseTex === null) return;
    const { gl, g } = this;
    if (this.photoBaseTarget === null) {
      this.photoBaseTarget = this.g.target(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR);
    }
    const p = (this.baseCanvasProg ??= this.g.program(S.baseCanvasFS));
    p.bind();
    gl.disable(gl.BLEND);
    gl.uniform1i(p.u.uUnderlay!, g.bindTex(0, this.photoBaseTex));
    g.draw(this.photoBaseTarget);
  }

  /** quick 261228-fmr: free the converted photo-base pair (dropped source / destroy). */
  private releasePhotoBasePair(): void {
    if (this.photoBaseTarget !== null) {
      this.g.disposeTarget(this.photoBaseTarget);
      this.photoBaseTarget = null;
    }
  }

  setUnderlay(source: HTMLCanvasElement | HTMLImageElement | null, basePickup = true): void {
    const { gl } = this;
    if (!source) {
      if (this.underlayTex === null) return;
      this.releaseUnderlayBase();
      gl.deleteTexture(this.underlayTex);
      this.underlayTex = null;
      this.redraw();
      return;
    }
    const tex = this.underlayTex ?? gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.underlayTex = tex;
    this.underlayPickup = basePickup;
    this.convertUnderlay();
    this.redraw();
  }

  /**
   * quick 261228-fmr: the frame's photo base (placement-only raster) for the
   * reveal stroke's photo-print law. Same texture upload as setUnderlay, no
   * basePickup flag: the print never reads the underlay channel.
   * 2026-12-29 (photo opacity = brush opacity): `opacity` (0..1, default 1)
   * is the Photo opacity the print alpha carries — the raster is the
   * full-opacity photo (no white matte) and this scalar is the print's
   * source-over weight (uPrintOpacity / the watercolor photo alpha).
   */
  setPhotoBase(source: HTMLCanvasElement | HTMLImageElement | null, opacity = 1): void {
    const { gl } = this;
    if (!source) {
      if (this.photoBaseTex === null) return;
      this.releasePhotoBasePair();
      gl.deleteTexture(this.photoBaseTex);
      this.photoBaseTex = null;
      this.photoBaseOpacity = 1;
      this.redraw();
      return;
    }
    const tex = this.photoBaseTex ?? gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.photoBaseTex = tex;
    this.photoBaseOpacity = Number.isFinite(opacity) ? Math.min(1, Math.max(0, opacity)) : 1;
    this.convertPhotoBase();
    this.redraw();
  }

  /** Move the sheet by (dx, dy) CSS pixels. */
  panBy(dx: number, dy: number) {
    if (!dx && !dy) return;
    this.pan = [this.pan[0] + dx * this.dpr, this.pan[1] - dy * this.dpr];
    this.fitMode = false;
    this.updateView();
    this.schedule();
  }

  /* ------------------------------------------------------------- public API */

  setParams(p: Partial<Params>) { Object.assign(this.params, p); }

  /** Document width / height. Document uv has y up; x spans `aspect` heights. */
  get aspect() { return this.dw / this.dh; }

  /** Client (CSS px) -> document uv. */
  clientToDoc(clientX: number, clientY: number): [number, number] { return this.toUv({ clientX, clientY }); }

  /** Document uv -> client (CSS px). */
  docToClient(x: number, y: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [r.left + (this.view.x + x * this.view.w) / this.dpr, r.top + (this.canvasSize[1] - this.view.y - y * this.view.h) / this.dpr];
  }

  /** Document size in texels. */
  get docSize(): [number, number] { return [this.dw, this.dh]; }

  /* ------------------------------------------------- paint-bucket fills (fill) */

  /** Is a bucket fill in progress? */
  get filling() { return this.fill !== null; }

  /** How far (px) past the farthest field distance a fill must run so its roughened front covers everything. */
  get fillMargin() { return FILL_WIDTH + FILL_JITTER + 1; }

  /**
   * The document as a flat image: pigment on plain paper with no relief, grain, edge
   * darkening or wet tint, so areas of one colour read as one colour. RGBA8, row 0 is
   * document y = 0 (uv is y-up, so no flip is needed to index it by texel).
   */
  readFlat(): Uint8Array { return this.readback(true); }

  /**
   * Start a bucket fill: `field` is RG per document texel (distance from the tap in
   * px, -1 outside the area; distance to the area's edge), `bbox` the half-open texel
   * rect around it. Opens one undo step for the whole wash. False while a stroke is
   * still on the paper.
   */
  fillBegin(field: Float32Array, bbox: Rect, label = 'Fill'): boolean {
    if (this.stroke) return false;
    if (field.length !== this.dw * this.dh * 2) throw new Error('fill field does not match the document');
    this.beginStep('fill', label);   // also drops any previous fill
    const tex = this.g.texture(this.dw, this.dh, FLOAT_RG, field, this.gl.NEAREST);
    this.fill = { tex, bbox: { ...bbox } };
    return true;
  }

  /**
   * Deposit the band `from < distance <= to` of the current fill: pigment (if `paint`)
   * and water, feathered over `soft` px at the area's edge. False once the fill is
   * gone (undo, clear, another action), in which case the caller should stop.
   */
  fillStep(from: number, to: number, o: { strength: number; water: number; soft: number; paint: boolean }): boolean {
    const f = this.fill;
    if (!f) return false;
    const { gl, g } = this;
    const P = this.params;
    this.touch(f.bbox);
    const p = this.programs.fill;
    p.bind();
    gl.uniform1i(p.u.uField, g.bindTex(0, f.tex));
    gl.uniform1i(p.u.uPaper, g.bindTex(1, this.paper.tex[0]));
    gl.uniform1f(p.u.uSoft, Math.max(0, o.soft));
    gl.uniform1f(p.u.uGrainThr, 0.5);
    gl.uniform1f(p.u.uJitter, FILL_JITTER);
    gl.uniform1f(p.u.uWidth, FILL_WIDTH);
    gl.enable(gl.BLEND);
    if (o.paint) {
      // a steady stroke's density (brush case of stamp(), full reservoir, medium pressure)
      const conc = 0.15 * Math.exp(P.load * 2.8) * 0.84;
      const amount = conc * o.strength;
      const c = this.pigment.coeffs;
      gl.uniform1i(p.u.uCumulative, 0);
      gl.uniform1f(p.u.uFrom, from);
      gl.uniform1f(p.u.uTo, to);
      gl.uniform1f(p.u.uGrain, 0.12);
      gl.uniform4f(p.u.uColor0, c[0] * amount, c[1] * amount, c[2] * amount, c[3] * amount);
      gl.uniform4f(p.u.uColor1, c[4] * amount, c[5] * amount, c[6] * amount, scatteringDeposit(P.body, amount));
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      g.draw(this.ink.read, f.bbox);
    }
    // the water runs a little ahead of the pigment, as a real wash does
    const wetAmt = (0.25 + 0.75 * o.water) * 0.9;
    gl.uniform1i(p.u.uCumulative, 1);
    gl.uniform1f(p.u.uTo, to + FILL_WATER_LEAD);
    gl.uniform1f(p.u.uGrain, 0);
    gl.uniform4f(p.u.uColor0, wetAmt, 0, 0, 0);
    gl.uniform4f(p.u.uColor1, 0, 0, 0, 0);
    gl.blendEquation(gl.MAX);
    g.draw(this.wet.read, f.bbox);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
    this.wetPeak = Math.max(this.wetPeak * this.wetDecay(), wetAmt);
    this.lastWet = this.clock();
    this.schedule();
    return true;
  }

  /** Finish (or stop) the current fill; what has been laid down stays. */
  fillEnd() { this.dropFill(); }

  private dropFill() {
    if (!this.fill) return;
    this.gl.deleteTexture(this.fill.tex);
    this.fill = null;
  }

  /* -------------------------------------------------- scripted strokes (text) */

  /** Is a code-driven stroke in progress? */
  get scripting() { return this.stroke?.pointerId === SCRIPT_POINTER; }

  /**
   * Start a stroke driven by code rather than a pointer; it runs through the same
   * pipeline (spacing, speed thinning, dwell, undo). Returns false while another
   * stroke is still on the paper. A string `step` opens an undo step with that label;
   * pass false to group several strokes (the letters of a word) into one. `maxRadius`
   * (document heights) shrinks a footprint that would be wider than that at full
   * pressure, so a big brush still writes small letters legibly.
   *
   * Studio integration: `pressure` keeps the live sentinel — a negative value
   * means "no pen pressure available" (mouse / trackpad), so the stroke derives
   * it from speed exactly like the pointer path. Clamping it to the floor made
   * replayed mouse strokes land at minimum pressure (pale, thin, under-wet).
   * `tiltX`/`tiltY` carry the recorded pen tilt so asymmetric tips keep their
   * azimuth on replay.
   *
   * `widthScale` (61-04) is the per-sample width factor of the vector profile
   * — a footprint multiplier carried on the sample, bounded to the published
   * 0.2..20 range. It is NOT `maxRadius` and is never routed through
   * `scriptScale`: that clamp stays the footprint cap it always was (C-03).
   *
   * `pigment` (261111-wd6) is the per-vertex colour of this sample. Absent
   * keeps the pigment `configure()` installed — today's exact deposit. When
   * present it rides the queued sample and is swapped in only around that
   * sample's stamps, then the base pigment is restored (no leak).
   *
   * `smoothRelief` (repurposed by 67-02, PROJ-16) is the recorded Shift-held
   * relief-only erosion flag — the 11th argument, so every existing caller
   * keeps its behaviour.
   *
   * `photoFluid` (2026-12-28 UAT round 4 + 2026-12-29 orb) is the recorded
   * watercolor photo-print fluid-reveal flag (the normal no-Cmd press; Cmd
   * held at the press is the plain print) — the 12th argument, so every
   * existing caller keeps its behaviour.
   */
  scriptBegin(tool: Tool, x: number, y: number, pressure: number, step: string | false = 'Stroke', maxRadius?: number, tiltX = 0, tiltY = 0, widthScale = 1, pigment?: Pigment, smoothRelief = false, photoFluid = false): boolean {
    if (this.stroke) return false;
    this.strokeStepId = -1;
    if (step !== false) this.beginStep('script', step);
    this.scriptScale = maxRadius ? Math.min(1, maxRadius / this.radius(tool, 1, 0)) : 1;
    // The base pigment is whatever configure() installed. It is captured
    // BEFORE any per-sample swap so it can be restored on every exit path.
    this.strokeBasePigment = this.pigment;
    this.stroke = {
      pointerId: SCRIPT_POINTER, pointerType: 'pen', tool, started: false, ending: false,
      x: 0, y: 0, cx: 0, cy: 0, pr: 0, t: this.clock(), speed: 0, simPressure: 0.45, sizePr: 0, replaceSpeed: 0, replaceDrive: 0, carry: 0, travelled: 0, moved: false,
      dx: this.lastDir[0], dy: this.lastDir[1], angle: this.lastAngle, azimuth: null, tiltX: 0, tiltY: 0,
      widthFrom: 1, widthTo: 1,
      pigFrom: null, pigTo: null,
      smoothRelief,
      photoFluid,
      sprayCmdPrint: false,
      levelRadiusPx: 0, directLevel: false,
      tipHeading: { angle: Number.NaN, accX: 0, accY: 0 },
      tipStableCurvature: 0,
    };
    // 261125-kvl: the per-stroke layer decision, at stroke start.
    this.openLayer(this.stroke);
    this.beginLevel(this.stroke);
    this.queue.push({ x, y, p: scriptPressure(pressure), t: this.clock(), tx: tiltX, ty: tiltY, w: scriptWidthFactor(widthScale), pig: pigment });
    this.schedule();
    return true;
  }

  /** Feed the scripted stroke a sample; `t` is a performance.now() timestamp. False once the stroke is gone (undo, clear). */
  scriptMove(x: number, y: number, pressure: number, t: number, tiltX = 0, tiltY = 0, widthScale = 1, pigment?: Pigment): boolean {
    if (!this.scripting) return false;
    this.queue.push({ x, y, p: scriptPressure(pressure), t, tx: tiltX, ty: tiltY, w: scriptWidthFactor(widthScale), pig: pigment });
    this.schedule();
    return true;
  }

  scriptEnd() {
    if (!this.scripting) return;
    this.stroke!.ending = true;
    this.schedule();
  }

  setPigment(p: Pigment) { this.pigment = p; }

  /**
   * 261229-fu7: install the projected-dab tip colour source (live sampler or
   * resolveTipColorFeed replay). `null` clears it: every tip keeps the
   * stroke's base pigment. Clears the one-entry pigment memo too.
   */
  setTipColorSource(source: ((u: number, v: number) => string | null) | null): void {
    this.tipColorSource = source;
    this.tipPigmentHex = null;
    this.tipPigment = null;
  }

  /**
   * quick 261230-jsj: arm the Cmd-print spray marker. The layer calls this
   * from applyLiveConfig with true ONLY while Photo spray is the live mode
   * (spray gate + photo availability + surface response), false otherwise —
   * a dab-brush stroke carries the same photoTips bag with the normal colour
   * and must never become a photo print. Fail-closed: never armed, no Cmd
   * photo print.
   */
  setPhotoSprayArmed(armed: boolean): void {
    this.photoSprayArmed = armed;
  }

  /** 261229-fu7: one-entry pigment memo — a hex region shares ONE Pigment. */
  private tipPigmentFor(hex: string): Pigment {
    if (hex === this.tipPigmentHex && this.tipPigment !== null) return this.tipPigment;
    const pigment = pigmentFromHex(hex);
    this.tipPigmentHex = hex;
    this.tipPigment = pigment;
    return pigment;
  }

  /**
   * 261227-ikj: the samples queued by scriptBegin / scriptMove and not yet
   * drained by processInput (the queue is a suffix of the recorder's
   * __samples). Quick 12 UAT round 1 (2027-01-01): the dense colorStops sink
   * no longer subtracts it — the stop index is the pushed sample's own index
   * (`__samples.length + offset`); subtracting an undrained queue rewound
   * into the previous batch and broke strict ascent (save refused:
   * `engine.colorStops`). Kept as an observation API + test seam.
   */
  pendingSampleCount(): number { return this.queue.length; }

  /**
   * 261111-wd6: put the stroke's base pigment back when a scripted stroke
   * leaves the paper by any path (end, undo, clear, resize, restore, abort).
   * No-op once restored or for a live stroke.
   */
  private restoreStrokePigment(): void {
    if (this.strokeBasePigment !== null) {
      this.pigment = this.strokeBasePigment;
      this.strokeBasePigment = null;
    }
  }

  /** Deterministic bake: install a seeded RNG (A2). */
  setRandom(fn: () => number) { this.rng = fn; }

  /** Deterministic bake: install a virtual clock in ms (A2). */
  setClock(fn: () => number) { this.clock = fn; this.timeBaseMs = null; }

  /**
   * 64-24 (D-24): the recorded A/B seam — 1 is the shipped timestamp law for
   * the carrier's wetness, 0 is 64-21's proxy. Compare-then-write so a
   * replayed script can never toggle the mode mid-bake. Test/probe only; the
   * app never calls it.
   */
  setLastTouchMode(mode: 0 | 1) {
    if (mode !== this.lastTouchMode) this.lastTouchMode = mode === 0 ? 0 : 1;
  }

  /**
   * 2026-11-21 LIVE-SEED: turn undo-step recording off/on. While off, no
   * beginStep pushes a step, no protect snapshots history tiles and no
   * onHistoryChange fires — the seed replay is invisible to the artist's undo
   * memory. The seeding controller restores it before live input.
   */
  setStepRecording(on: boolean) {
    this.stepRecording = on;
  }

  /** Deterministic bake: stop the rAF loop; the host drives tick(dt). */
  setManual(on: boolean) {
    this.manual = on;
    if (on) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else {
      this.schedule();
    }
  }

  /**
   * One deterministic simulation step (seconds). Runs the same body as the
   * rAF frame with a caller-supplied dt — the bake tick law.
   */
  tick(dt: number) {
    this.brushNow.r = 0;
    this.processInput(dt);
    const now = this.clock();
    const awake = this.active !== null &&
      (this.stroke !== null || this.fixTimer > 0 || now < this.minAwakeUntil || now < this.awakeUntil());
    if (awake) {
      this.flowSpeed *= Math.exp(-dt * (3.0 - this.params.flow * 2.4));
      this.growCarry += 0.4 + Math.min(3, 0.15 * this.flowSpeed * dt * (this.dw / this.velocity.w));
      const grow = Math.floor(this.growCarry);
      if (grow > 0) {
        this.growCarry -= grow;
        const a = this.active!;
        this.touch({ x0: Math.max(0, a.x0 - grow), y0: Math.max(0, a.y0 - grow), x1: Math.min(this.dw, a.x1 + grow), y1: Math.min(this.dh, a.y1 + grow) }, false, false);
      }
      this.step(dt);
      if (this.fixTimer <= 0 && ++this.maskCounter >= MASK_EVERY) { this.maskCounter = 0; this.trimActive(); }
    }
    this.render();
    if (!awake && this.active) this.sleep();
  }

  /**
   * The composited document as an RGBA8 canvas (bottom row first flipped to top).
   *
   * `includeOpenLayer` (default false) keeps the stored/captured sheet
   * stroke-only: an open Edge stroke layer (261125-kvl) is never part of an
   * export. Pass true to read the LIVE-SCREEN composite instead — the open
   * stroke's layer mixed exactly as displayLayerFS shows it. The progressive
   * Play bake captures mid-stroke and needs this: a partially fed stroke
   * still lives in the layer until its scriptEnd merge, so the default
   * readback omits it and progressive frames collapse to whole strokes.
   */
  exportCanvas(background: ExportBackground = 'transparent', texture = true, includeOpenLayer = false): HTMLCanvasElement {
    // 2026-11-21: the coverage sheet is a FIELD readback, not a display mode.
    // The capture merge needs the engine's own per-dab replacement weight:
    // a dab attenuates the settled underneath by (1 - a) and the cover channel
    // accumulates that same a, so the committed base survives by (1 - cover).
    if (background === 'coverage') return this.exportCoverageCanvas();
    const { dw, dh } = this;
    const px = this.readback(false, MODE[background], texture, includeOpenLayer);
    // displayFS writes PREMULTIPLIED alpha (F1). ImageData / WebP want
    // STRAIGHT alpha — un-premultiply here so the cache bytes match the
    // classic export. Opaque modes (a=255) are a no-op.
    // NOTE: MODE.transparent is OPAQUE transmittance (vec4(t, 1.0)) — the
    // cache stores that and is composited with MULTIPLY over the fond
    // (studio-reopen-paper-washout). Never flatten it to source-over alpha.
    for (let i = 0; i < px.length; i += 4) {
      const a = px[i + 3];
      if (a > 0 && a < 255) {
        px[i] = Math.min(255, Math.round((px[i] * 255) / a));
        px[i + 1] = Math.min(255, Math.round((px[i + 1] * 255) / a));
        px[i + 2] = Math.min(255, Math.round((px[i + 2] * 255) / a));
      }
    }
    const c = document.createElement('canvas');
    c.width = dw; c.height = dh;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(dw, dh);
    const row = dw * 4;
    for (let y = 0; y < dh; y++) img.data.set(px.subarray((dh - 1 - y) * row, (dh - y) * row), y * row);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  /**
   * RULING 2026-11-19 — the COVERAGE channel as an RGBA8 canvas (value in
   * both rgb and alpha), for the acceptance's fade instrument. 2026-11-21:
   * the mode-4 pigment export's alpha is darkness-only again, so it no longer
   * carries the coverage claim at all; the instrument still reads `cover`
   * directly through `readHalf`. Probe/acoustic only: no draw, no shader, no
   * document target — the render, the exports and every identity digest are
   * untouched.
   */
  exportCoverageCanvas(): HTMLCanvasElement {
    const { g, dw, dh } = this;
    const half = g.readHalf(this.cover.read.fbo, dw, dh, 1);
    const c = document.createElement('canvas');
    c.width = dw; c.height = dh;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(dw, dh);
    for (let y = 0; y < dh; y++) {
      const src = (dh - 1 - y) * dw;   // readHalf rows are bottom-up
      for (let x = 0; x < dw; x++) {
        const v = clamp(fromHalf(half[src + x]!), 0, 1);
        const i = (y * dw + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(v * 255);
        img.data[i + 3] = Math.round(v * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  /* ------------------------------------------------------------------ paper */

  get paperId() { return this.paperPreset.id; }

  /** How strongly the sheet's relief, fibres and flecks show (0: a flat tint, 1: full), on screen and in textured exports. */
  get paperTexture() { return this.paperStrength; }
  set paperTexture(v: number) {
    v = clamp(v, 0, 1);
    if (v === this.paperStrength) return;
    this.paperStrength = v;
    this.redraw();
  }

  /**
   * Set the emboss light (Phase 64, MED-15). Angles are degrees. Azimuth wraps
   * into 0..360, elevation clamps into 0..90 and intensity into 0..4; a
   * non-finite value falls back to the default, and a field the caller omits is
   * left alone. An unchanged value writes nothing and redraws nothing.
   * Render-only: params, the pigment and the thickness field are never
   * touched, and the sheet is never marked dirty for undo (T-64-10).
   */
  setLight(next: Partial<LightSettings>) {
    const azimuth = next.azimuth === undefined ? this.light.azimuth : Number.isFinite(next.azimuth) ? next.azimuth : DEFAULT_LIGHT.azimuth;
    const elevation = next.elevation === undefined ? this.light.elevation : Number.isFinite(next.elevation) ? next.elevation : DEFAULT_LIGHT.elevation;
    const intensity = next.intensity === undefined ? this.light.intensity : Number.isFinite(next.intensity) ? next.intensity : DEFAULT_LIGHT.intensity;
    const resolved: LightSettings = {
      azimuth: ((azimuth % 360) + 360) % 360,
      elevation: clamp(elevation, 0, 90),
      intensity: clamp(intensity, 0, 4),
    };
    if (resolved.azimuth === this.light.azimuth && resolved.elevation === this.light.elevation && resolved.intensity === this.light.intensity) return;
    this.light = resolved;
    this.redraw();
  }

  /** The current emboss light state (Phase 64). A copy: callers cannot mutate the engine. */
  getLight(): LightSettings { return { ...this.light }; }

  /**
   * quick 261207-hnq (D-6): the Solid Bristle tuning bag. Render-only, like
   * the light: every provided key is finite-guarded and clamped to
   * SOLID_TUNING_BANDS, a field the caller omits is left alone, an unchanged
   * proposal writes nothing, and redraw() (dirtyAll + schedule) fires only
   * when a RENDER key actually changed — the per-frame caller proposing the
   * same bag is free (T-261207-hnq-02). Params, the pigment and the thickness
   * field are never touched, and the shared defaults are never mutated.
   *
   * pressure-size-rerender (2026-12-21): `pressureSize` is a per-stroke
   * recorded brush setting (Brush.solidPressureSize) — it only feeds FUTURE
   * strokes, so a pressureSize-only change stores the clamped value WITHOUT
   * a redraw. The painted canvas is never re-rendered for it; only strokes
   * painted after the change read the new document value (the legacy fallback
   * for a stroke that recorded no per-stroke value).
   */
  setSolidTuning(next: Partial<SolidTuning>) {
    // Compare-then-write with a LAZY copy: the no-op path allocates nothing.
    let resolved: SolidTuning | null = null;
    let renderChanged = false;
    for (const key of Object.keys(SOLID_TUNING_BANDS) as (keyof SolidTuning)[]) {
      const proposal = next[key];
      if (proposal === undefined || !Number.isFinite(proposal)) continue;
      const band = SOLID_TUNING_BANDS[key];
      const clamped = clamp(proposal, band.min, band.max);
      if (clamped === this.solidTuning[key]) continue;
      if (resolved === null) resolved = { ...this.solidTuning };
      resolved[key] = clamped;
      if (key !== 'pressureSize') renderChanged = true;
    }
    if (resolved === null) return;
    this.solidTuning = resolved;
    if (renderChanged) this.redraw();
  }

  /**
   * 261209-ndg (dynamic size): the working height in px — the SAME H the
   * host's px size controls display (`aquarellePaintSizePx`), used to convert
   * the Pressure size row's px into document heights. The host feeds it (the
   * live layer every tick; the bake adapter from its own document height), so
   * live and re-render grow by the same amount. Non-finite or non-positive
   * input is ignored; 0 (unset) falls back to the document height `dh`.
   */
  setWorkingHeight(px: number) {
    if (!Number.isFinite(px) || px <= 0) return;
    this.workingHeight = px;
  }

  /**
   * 64-21: pin the sheet seed (null = roll one per sheet, the pre-64-21 law).
   * The paper grain is render state like the light, but unlike the light it is
   * not reproducible from the document alone — a replay must set it BEFORE the
   * first stroke, and `resetSheet` must never re-roll it, so the seeded grain
   * stays the constant across replays. A non-finite value is treated as absent
   * (clears the pin); an unchanged value writes nothing and redraws nothing; a
   * real change stores the pin, regenerates the sheet and redraws. Params, the
   * pigment and the thickness field are never touched and no target is
   * recreated.
   */
  setPaperSeed(seed: number | null) {
    const pinned = typeof seed === 'number' && Number.isFinite(seed) ? seed : null;
    if (pinned === this.paperSeedPin && (pinned === null || this.paperSeed === pinned)) return;
    this.paperSeedPin = pinned;
    if (pinned === null) return;   // cleared: the sheet in force keeps its seed
    this.paperSeed = pinned;
    this.drawPaper(this.paper, this.paperOrigin, this.paperScale);
    this.redraw();
  }

  /** 64-21: the sheet seed actually in force (the pin, the roll, or a restored snapshot). */
  getPaperSeed(): number { return this.paperSeed; }

  /**
   * 261222-fhh UAT: tell the display whether the DOM fond under the live canvas
   * is this engine's own paperSheet (same paper, grain scale, seed and size, at
   * texture coefficient 1). When true the surface display arms (modes 4 and 2)
   * pre-compensate the transmittance against that fond so the screen multiply
   * reaches the Law 1 gPaper-gated image: screen = fond x lit' = light x
   * paperColour(t = gPaper). An unchanged value writes nothing and redraws
   * nothing.
   */
  setPaperFondAligned(on: boolean): void {
    if (this.paperFondAligned === on) return;
    this.paperFondAligned = on;
    this.redraw();
  }

  /** 261222-fhh UAT: the fond-alignment flag actually in force. */
  getPaperFondAligned(): boolean { return this.paperFondAligned; }

  /**
   * quick 261222-tgt: the paper-level emboss amplitude (uPaperEmboss, 0..2,
   * default 0.3). Finite values clamp to 0..2, non-finite falls back to 0.3.
   * An unchanged value writes nothing and redraws nothing.
   */
  setPaperEmboss(value: number): void {
    const next = Number.isFinite(value) ? Math.min(2, Math.max(0, value)) : 0.3;
    if (this.paperEmboss === next) return;
    this.paperEmboss = next;
    this.redraw();
  }

  /** quick 261222-tgt: the paper-level emboss amplitude actually in force. */
  getPaperEmboss(): number { return this.paperEmboss; }

  /**
   * Swap the sheet under the painting. Only the paper changes: the paint stays, and
   * granulation and dry brush follow the new tooth from here on.
   */
  setPaper(p: PaperPreset) {
    if (p === this.paperPreset) return;
    this.paperPreset = p;
    this.drawPaper(this.paper, this.paperOrigin, this.paperScale);
    this.redraw();
  }

  /**
   * A preview of a paper at the scale it appears on screen: `w`×`h` device pixels of
   * the sheet with a granulating wash across one corner, as an sRGB canvas.
   */
  paperSwatch(p: PaperPreset, w: number, h: number): HTMLCanvasElement {
    const { gl, g } = this;
    const paper = g.target(w, h, [RGBA8], gl.LINEAR);
    const out = g.target(w, h, [RGBA8], gl.NEAREST);
    // one canvas pixel shows dh / view.h document texels
    this.drawPaper(paper, [w * 0.7, h * 1.3], this.paperScale * (this.dh / this.view.h), p);
    const s = this.programs.paperSwatch;
    s.bind();
    gl.uniform1i(s.u.uPaper, g.bindTex(0, paper.tex[0]));
    this.paperUniforms(s, p, 1);
    g.draw(out);
    const px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    g.disposeTarget(paper);
    g.disposeTarget(out);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  /**
   * The sheet alone at `width`×`height` — the fond / thumb source. Same
   * allocation + readPixels tail as `paperSwatch`, but `paperSheetFS`
   * (no ultramarine wash) and the sheet origin + sheet scale law.
   */
  paperSheet(preset: PaperPreset, width: number, height: number, scale = PAPER_UNITS / height): HTMLCanvasElement {
    if (!(width > 0) || !Number.isFinite(width) || !(height > 0) || !Number.isFinite(height)) {
      throw new RangeError(`paperSheet: width and height must be positive and finite (got ${width}×${height})`);
    }
    if (!(scale > 0) || !Number.isFinite(scale)) {
      throw new RangeError(`paperSheet: scale must be positive and finite (got ${scale})`);
    }
    const w = Math.round(width), h = Math.round(height);
    const { gl, g } = this;
    const paper = g.target(w, h, [RGBA8], gl.LINEAR);
    const out = g.target(w, h, [RGBA8], gl.NEAREST);
    this.drawPaper(paper, [0, 0], scale, preset);
    const s = this.programs.paperSheet;
    s.bind();
    gl.uniform1i(s.u.uPaper, g.bindTex(0, paper.tex[0]));
    this.paperUniforms(s, preset, 1);
    g.draw(out);
    const px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    g.disposeTarget(paper);
    g.disposeTarget(out);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  /**
   * The height channel of the packed paper texel (paperLightFS: lit, height,
   * mottle, fleck) as `width * height` floats in 0..1 — the bake tooth's field.
   */
  paperHeight(preset: PaperPreset, width: number, height: number, scale = PAPER_UNITS / height): Float32Array {
    if (!(width > 0) || !Number.isFinite(width) || !(height > 0) || !Number.isFinite(height)) {
      throw new RangeError(`paperHeight: width and height must be positive and finite (got ${width}×${height})`);
    }
    if (!(scale > 0) || !Number.isFinite(scale)) {
      throw new RangeError(`paperHeight: scale must be positive and finite (got ${scale})`);
    }
    const w = Math.round(width), h = Math.round(height);
    const { gl, g } = this;
    const paper = g.target(w, h, [RGBA8], gl.LINEAR);
    this.drawPaper(paper, [0, 0], scale, preset);
    const px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, paper.fbo);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    g.disposeTarget(paper);
    const out = new Float32Array(w * h);
    // y-flip like paperSheet so the height rows sit in canvas order
    for (let y = 0; y < h; y++) {
      const src = (h - 1 - y) * w * 4;
      for (let x = 0; x < w; x++) out[y * w + x] = px[src + x * 4 + 1] / 255;
    }
    return out;
  }

  /**
   * Phase 67 UAT (normal-detail mix): over-deposit one decal placement's
   * document-frame normal-detail raster into `this.decalNormal`. `raster` is
   * the placement's normal map re-oriented into the document frame (canvas
   * order RGBA8: RG = encoded tangent-space normal xy, A = the opacity mask
   * byte); GL texture row 0 is the canvas bottom, so the raster is row-flipped
   * into a fresh copy before upload. The RG16F target is created lazily on
   * first use (cleared to 0 = no slope) and the draw blends SRC_ALPHA /
   * ONE_MINUS_SRC_ALPHA with the shader's alpha = mask · opacity · depth, so
   * out = xy·w + dst·(1 − w): a later placement replaces the detail it covers
   * and leaves the rest. depth 0 (or non-finite / <= 0 depth or opacity) is
   * the exact neutral (D-26), and a raster whose dimensions do not match the
   * document is ignored.
   */
  depositDecalNormal(raster: Uint8ClampedArray, width: number, height: number, depth: number, opacity: number): void {
    if (!Number.isFinite(depth) || depth <= 0) return;
    if (!Number.isFinite(opacity) || opacity <= 0) return;
    if (width !== this.dw || height !== this.dh || raster.length !== width * height * 4) return;
    const { gl, g } = this;
    const row = width * 4;
    const flipped = new Uint8Array(raster.length);
    for (let y = 0; y < height; y += 1) {
      const src = (height - 1 - y) * row;
      flipped.set(raster.subarray(src, src + row), y * row);
    }
    const tex = g.texture(width, height, RGBA8, flipped, gl.LINEAR);
    if (this.decalNormal === null) this.decalNormal = g.target(this.dw, this.dh, [HALF_FLOAT_RG], gl.LINEAR);
    const p = this.programs.decalNormal;
    p.bind();
    gl.uniform1i(p.u.uNormal, g.bindTex(0, tex));
    gl.uniform1f(p.u.uDepth, depth);
    gl.uniform1f(p.u.uOpacity, Math.min(1, Math.max(0, opacity)));
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    g.draw(this.decalNormal);
    gl.disable(gl.BLEND);
    gl.deleteTexture(tex);
  }

  /** Phase 67 UAT: free the decal normal-detail target (document re-creation, destroy). */
  private releaseDecalNormal(): void {
    if (this.decalNormal !== null) {
      this.g.disposeTarget(this.decalNormal);
      this.decalNormal = null;
    }
  }

  /**
   * Phase 67 (PROJ-13, D-04, D-05, D-07, D-09, D-26): additive decal relief
   * deposit — the GPU mirror of 67-04's decalReliefDeposit. `raster` is one
   * placement's document-resolution RGBA placement raster in CANVAS ORDER (top
   * row first, the exportCanvas / paperHeight law): R = the Height byte
   * (linear, no sRGB), A = the opacity mask. GL texture row 0 is the canvas
   * bottom, so the raster is row-flipped into a fresh copy before upload. The
   * deposit draws ONE/ONE into this.relief only (no touch, no pigment, no
   * water). depth 0 (or non-finite / <= 0 depth or opacity) is the exact
   * neutral — returns before any GL work — and a raster whose dimensions do
   * not match the document is ignored.
   */
  depositDecalRelief(raster: Uint8ClampedArray, width: number, height: number, depth: number, opacity: number): void {
    if (!Number.isFinite(depth) || depth <= 0) return;
    if (!Number.isFinite(opacity) || opacity <= 0) return;
    if (width !== this.dw || height !== this.dh || raster.length !== width * height * 4) return;
    const { gl, g } = this;
    const row = width * 4;
    const flipped = new Uint8Array(raster.length);
    for (let y = 0; y < height; y += 1) {
      const src = (height - 1 - y) * row;
      flipped.set(raster.subarray(src, src + row), y * row);
    }
    const tex = g.texture(width, height, RGBA8, flipped, gl.LINEAR);
    const p = this.programs.decalRelief;
    p.bind();
    gl.uniform1i(p.u.uHeight, g.bindTex(0, tex));
    gl.uniform1f(p.u.uDepth, depth);
    gl.uniform1f(p.u.uOpacity, Math.min(1, Math.max(0, opacity)));
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    g.draw(this.relief);
    gl.disable(gl.BLEND);
    gl.deleteTexture(tex);
  }

  /** Generate a paper into `t`: `offset` places it on the sheet (texels), `scale` is paper units per texel. */
  drawPaper(t: Target, offset: [number, number], scale: number, preset = this.paperPreset) {
    const { gl, g } = this;
    const field = g.target(t.w, t.h, [HALF_FLOAT_RGBA], gl.NEAREST);
    const f = this.programs.paperField;
    f.bind();
    gl.uniform2f(f.u.uRes, t.w, t.h);
    gl.uniform2f(f.u.uOffset, offset[0], offset[1]);
    gl.uniform1f(f.u.uScale, scale);
    gl.uniform1f(f.u.uSeed, this.paperSeed);
    gl.uniform1i(f.u.uKind, preset.kind);
    g.draw(field);
    const l = this.programs.paperLight;
    l.bind();
    gl.uniform1i(l.u.uField, g.bindTex(0, field.tex[0]));
    gl.uniform2f(l.u.uTexel, 1 / t.w, 1 / t.h);
    // the relief is drawn in paper units, so its slope per texel shrinks as texels get smaller
    gl.uniform1f(l.u.uBump, (preset.bump * 1.4) / scale);
    g.draw(t);
    g.disposeTarget(field);
  }

  private paperUniforms(p: Program, preset: PaperPreset, texture: number) {
    const { gl } = this;
    gl.uniform3fv(p.u.uPaperTint, linearRGB(preset.tint));
    gl.uniform3fv(p.u.uFleckTint, linearRGB(preset.fleck));
    gl.uniform1f(p.u.uMottle, preset.mottle);
    gl.uniform1f(p.u.uTexture, texture);
  }

  setTool(t: Tool) { this.tool = t; this.updateCursor(); }

  setBrush(b: Brush) {
    this.brush = b;
    this.lastAngle = b.rotation === 'fixed' ? b.angle * DEG : b.rotation === 'follow' ? Math.atan2(this.lastDir[1], this.lastDir[0]) + b.angle * DEG : 0;
    this.updateCursor();
  }

  /**
   * quick-261115-oh9: the silhouette a LIFT stroke erases with. The eraser has
   * no texture, but a pen's eraser end lifts while the Brush tool (and its
   * textured brush) is selected — without this the live erase would wear the
   * brush's texture while the committed punch erases the response's own tip.
   * The host sets the untextured counterpart of the selected response; null
   * falls back to the bound brush (an untextured selection needs no override).
   */
  setLiftBrush(b: Brush | null) {
    this.liftBrush = b;
  }

  /**
   * 261027-gh9e: inject native tablet input for hosts where the webview's
   * PointerEvent carries no pen dynamics (macOS tablets often arrive as
   * pointerType 'mouse' / pressure 0). Mirrors the engine-1 host bridge:
   * the sample is used for a 300 ms window while the pointer reports none.
   */
  updateNativePenInput(input: { pressure: number; tiltX?: number; tiltY?: number }): void {
    const pressure = Math.min(1, Math.max(0, Number(input.pressure)));
    if (!Number.isFinite(pressure)) return;
    this.nativePen = { pressure, tiltX: input.tiltX ?? 0, tiltY: input.tiltY ?? 0 };
    this.nativePenAt = this.clock();
  }

  /* ------------------------------------------------------- reference image */

  get hasReference() { return this.ref !== null; }

  /** Width / height of the reference image, or 0 without one. */
  get referenceAspect() { return this.ref?.aspect ?? 0; }

  /**
   * Show `img` under the paint (or remove it with null), fitted to the paper, as one
   * undo step. It survives clearing the paper and is never part of an export.
   */
  setReference(img: ImageBitmap | HTMLCanvasElement | null) {
    const before = this.docState();
    let src: HTMLCanvasElement | null = null;
    if (img) {
      const max = Math.min(MAX_REF_SIDE, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number);
      // kept on the CPU as well, so the Fill tool can find areas on it (see readReferenceFlat)
      const s = Math.min(1, max / Math.max(img.width, img.height));
      src = document.createElement('canvas');
      src.width = Math.max(1, Math.round(img.width * s)); src.height = Math.max(1, Math.round(img.height * s));
      src.getContext('2d')!.drawImage(img, 0, 0, src.width, src.height);
    }
    this.uploadReference(src);
    if (src) this.fitReference();
    this.recordChange('reference', src ? 'Reference added' : 'Reference removed', before);
    this.redraw();
  }

  /** The reference image as the engine keeps it (downscaled), or null. */
  referenceImage(): HTMLCanvasElement | null { return this.ref?.src ?? null; }

  /** Put `src` on the GPU as the reference (or drop it with null); placement is left alone. */
  private uploadReference(src: HTMLCanvasElement | null) {
    const { gl } = this;
    if (this.ref?.src === src) return;
    if (this.ref) { gl.deleteTexture(this.ref.tex); this.ref = null; }
    if (!src) return;
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.ref = { tex, aspect: src.width / src.height, src };
  }

  /** The reference placed as large as fits, centred on the paper. */
  fitReference() {
    if (!this.ref) return;
    const k = this.ref.aspect / this.aspect;   // the image's width / height in uv units
    const w = k > 1 ? 1 : k, h = k > 1 ? 1 / k : 1;
    this.referenceRect = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
  }

  /**
   * The reference as placed on the paper, at document resolution, over plain white
   * (where it does not cover the paper, and through any transparency). Same layout as
   * readFlat: RGBA8, opaque, row 0 is document y = 0. Null without a reference.
   */
  readReferenceFlat(): Uint8Array | null {
    if (!this.ref) return null;
    const { dw, dh } = this, r = this.refRect;
    const c = document.createElement('canvas');
    c.width = dw; c.height = dh;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, dw, dh);
    // canvas rows run top-down, document uv runs bottom-up
    ctx.drawImage(this.ref.src, r.x * dw, (1 - r.y - r.h) * dh, r.w * dw, r.h * dh);
    const top = ctx.getImageData(0, 0, dw, dh).data;
    const out = new Uint8Array(dw * dh * 4), row = dw * 4;
    for (let y = 0; y < dh; y++) out.set(top.subarray((dh - 1 - y) * row, (dh - y) * row), y * row);
    for (let i = 3; i < out.length; i += 4) out[i] = 255;
    return out;
  }

  get referenceRect(): RefRect { return { ...this.refRect }; }
  set referenceRect(r: RefRect) {
    const c = this.refRect;
    if (r.x === c.x && r.y === c.y && r.w === c.w && r.h === c.h) return;
    this.refRect = { ...r };
    this.redraw();
  }

  get referenceOpacity() { return this.refOpacity; }
  set referenceOpacity(v: number) {
    v = clamp(v, 0, 1);
    if (v === this.refOpacity) return;
    this.refOpacity = v;
    this.redraw();
  }

  /** Does the Fill tool find its areas on the reference (traced) rather than on the paint? */
  referenceForFill = false;

  get referenceVisible() { return this.refVisible; }
  set referenceVisible(v: boolean) { if (v !== this.refVisible) { this.refVisible = v; this.redraw(); } }

  private redraw() { this.dirtyAll = true; this.schedule(); }

  /**
   * Drop every GPU copy of a response's tips — one per texture it can be
   * stamped through (quick-261115-oh9: the cache key is the response id AND the
   * texture, so a response may own several uploaded tips).
   */
  forgetBrush(id: string) {
    const prefix = `${id}|`;
    for (const [key, t] of this.tipTextures) {
      if (key !== id && !key.startsWith(prefix)) continue;
      this.gl.deleteTexture(t);
      this.tipTextures.delete(key);
    }
  }

  /**
   * Drop every uploaded tip (quick-261115-oh9 / WR-02). The mask registry can
   * replace the BYTES under an unchanged id (`registerMask` overwrites,
   * `replaceMaskRegistry` re-seeds on a project open), and this cache keys on
   * the ids alone — so a host that observes a registry change must sweep, or
   * the GPU would keep stamping the pre-change mask while every other cache
   * (chip, footprint) has already repainted.
   */
  clearTipTextures() {
    for (const t of this.tipTextures.values()) this.gl.deleteTexture(t);
    this.tipTextures.clear();
  }

  private tipTexture(b: Brush): WebGLTexture {
    const key = brushTipCacheKey(b);
    let t = this.tipTextures.get(key);
    if (t) return t;
    const { gl } = this;
    t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    // quick 261116-inu: a mask-backed tip is stored top-down (image order, so
    // the library file opens the right way up in any viewer) but the stamp
    // samples t=1 as the TOP of the dab while texImage2D maps the first data
    // row to t=0. Flip the rows for those tips only — procedural tips are
    // generated in engine order and must keep their exact appearance for every
    // already-recorded stroke.
    const tipSource = b.textureId != null ? tipRowsForUpload(b.tipData, b.tipSize) : b.tipData;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, b.tipSize, b.tipSize, 0, gl.RED, gl.UNSIGNED_BYTE, tipSource);
    // quick 261116-inu: a 512 mask is heavily minified at small brush sizes, so
    // the coarse mip levels are what keep the stamp from shimmering while the
    // stroke moves. R8 is color-renderable and filterable in core WebGL2 and
    // 512 is a power of two, so no extension is needed (the context is
    // WebGL2-only). Cost: ~349 KB VRAM per distinct (id, textureId) chain.
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.tipTextures.set(key, t);
    return t;
  }

  /**
   * HOLD-WET (261123-pee): the ONE hold authority — the live sheet never
   * auto-dries while held. The hold suppresses AUTOMATIC drying only: an
   * explicit Dry and the host's dry-on-leave commit clear it (see `fix`), and
   * the live layer re-arms it on its next tick.
   */
  setHoldWet(held: boolean) {
    this.holdWet = held;
  }

  /**
   * HOLD-WET (261123-pee): the shared settle tail — the timer, the wake/touch
   * and the schedule. `save = true` is reserved for the caller that just
   * opened a history step (`fix`): `touch`'s save branch protects pool 0 into
   * the CURRENT step, so a no-step settle must pass `false` or it would
   * overwrite the previous step's before-image.
   */
  private beginSettle(rect: Rect, save: boolean) {
    this.fixTimer = FIX_DURATION;
    this.touch(rect, true, save);
    this.schedule();
  }

  /**
   * Dry everything and bake the mobile pigment into the paper. `auto` marks the
   * Studio settle-cap fix: a later stroke may reopen it with cancelAutoFix() so
   * wet-on-wet painting still blends. An explicit Dry disarms that reopen even
   * when it cannot start (a fix is already running).
   */
  fix(auto = false): boolean {
    // HOLD-WET (261123-pee): the automatic (settle-cap) fix never dries the held
    // live sheet; an explicit Dry lifts the hold (the live layer re-arms it).
    if (auto) { if (this.holdWet) return false; }
    else this.holdWet = false;
    if (!auto) this.autoFix = false;
    if (!this.painted || this.fixTimer > 0) return false;
    this.beginStep('dry', 'Dry');
    // the fixed layer changes here AND at lift() (261028-k03 D1), so both snapshot it
    this.protectHistory(1, this.painted, this.fixed.views);
    this.autoFix = auto;
    // mobile pigment only exists where strokes have been, so only that needs settling
    this.beginSettle(this.painted, true);
    // the pre-dry last-touch pair must land inside the 'dry' step's pool-0 snapshot
    this.clearLastTouch();
    return true;
  }

  /**
   * Reopen a settle-cap fix (Studio): the artist painted again, so the sheet
   * goes back to its wet, blendable state instead of painting over dry paper.
   * No-op unless the last step is an auto fix — an explicit Dry stays permanent.
   */
  cancelAutoFix(): boolean {
    if (!this.autoFix) return false;
    this.autoFix = false;
    if (!this.history.canUndo) return false;
    this.travel('undo');
    return true;
  }

  /**
   * HOLD-WET (261123-pee): the capture-path settle behind every commit capture
   * (frame leave, flush, Dry-timer settles). The same tick law as the explicit
   * Dry — the caller drives `tick` while `isFixing` — but NO history step, NO
   * last-touch clear and no hold write: the caller is committing and dropping
   * this sheet, and an unledgered engine step would make a later engine undo
   * resurrect the wrong pixels. The hold lift lives in the host's wrapper.
   */
  settleForCapture(): boolean {
    // A real in-flight stroke: settling would abort it, so the caller keeps
    // its raw snapshot (the same raw path exportSettledCanvas takes).
    if (this.stroke !== null) return false;
    if (!this.painted || this.fixTimer > 0) return false;
    this.beginSettle(this.painted, false);
    return true;
  }

  /**
   * HOLD-WET (261123-pee): the non-mutating settled export behind every durable
   * read of the live sheet (the Save Script thumbnail and the raster-lift eager
   * sheet). Captures the sheet, settles it through the no-step capture tail,
   * exports, and ALWAYS restores the capture — the artist's live sheet is
   * exactly as wet afterwards and no engine history step is opened.
   */
  exportSettledCanvas(): HTMLCanvasElement | null {
    // An in-flight REAL stroke — never the simulated region: settling would
    // abort the stroke, so this is the one raw export left.
    if (this.stroke !== null) return this.exportCanvas('transparent');
    const maxTicks = Math.ceil(FIX_DURATION * 60) + 1;
    // An explicit Dry already in flight: drive its own tick law to completion —
    // a save during a settle must never commit a mid-settle image.
    if (this.fixTimer > 0) {
      for (let i = 0; i < maxTicks && this.fixTimer > 0; i++) this.tick(1 / 60);
      return this.exportCanvas('transparent');
    }
    if (this.painted === null || !this.hasStandingWater) return this.exportCanvas('transparent');
    const snap = this.captureSheet();
    try {
      // the no-step capture tail: no history step, no last-touch clear, no hold write
      this.beginSettle(this.painted, false);
      for (let i = 0; i < maxTicks && this.fixTimer > 0; i++) this.tick(1 / 60);
      return this.exportCanvas('transparent');
    } finally {
      this.restoreSheet(snap);
    }
  }

  /** Wipe the paint as one undo step. The sheet (and its grain) stays. */
  clear() {
    this.stroke = null;
    this.restoreStrokePigment();
    this.queue = [];
    // 261125-kvl: a dropped stroke never merges — close the layer first, so
    // the blank-sheet early return below cannot leave one open.
    this.discardLayer();
    if (!this.everPainted && !this.fill) return;   // already blank
    this.beginStep('clear', 'Clear');
    if (this.everPainted) {
      this.protectHistory(0, this.everPainted, this.snapshotLayers());
      this.protectHistory(1, this.everPainted, this.fixed.views);
    }
    for (const t of this.docTargets()) if (t !== this.paper) this.g.clearTarget(t);
    // Phase 67 UAT: a wiped sheet carries no decal normal detail either (the
    // relief field it shades was just cleared above).
    if (this.decalNormal !== null) this.g.clearTarget(this.decalNormal);
    // 64-24: a wiped sheet is DRY — clearTarget wrote 0, which the field reads
    // as "touched at t = 0"; restore the one-week sentinel.
    this.clearLastTouch();
    // FIX 2c: a wiped sheet no longer carries bristle content.
    this.bristleContent = false;
    this.markerContent = false;
    this.resetPaintState();
    this.notifyHistory();
    this.schedule();
  }

  /**
   * 261030-v1t: wipe pigment and water while KEEPING the sheet — the replay
   * seam a per-output-frame re-pattern bake needs (the aquarelle sheet is
   * cumulative, so each salted replay must start from the same naked paper).
   *
   * Unlike clear() this is not an undo step: bakes never travel history. It
   * must never re-roll `paperSeed`, redraw the paper or recreate targets — the
   * sheet and its seeded grain are the constant across replays. The caller
   * re-arms the virtual clock and the RNG stream.
   */
  resetSheet() {
    this.stroke = null;
    this.restoreStrokePigment();
    this.queue = [];
    this.dropFill();
    // 261125-kvl: the replay seam drops any in-flight stroke without merging.
    this.discardLayer();
    for (const t of this.docTargets()) if (t !== this.paper) this.g.clearTarget(t);
    // Phase 67 UAT: the replay seam drops the decal normal detail with the
    // relief field it shades (the frame re-deposits both together).
    if (this.decalNormal !== null) this.g.clearTarget(this.decalNormal);
    // 64-24: a wiped sheet is DRY — clearTarget wrote 0, which the field reads
    // as "touched at t = 0"; restore the one-week sentinel.
    this.clearLastTouch();
    // FIX 2c: a wiped sheet no longer carries bristle content.
    this.bristleContent = false;
    this.markerContent = false;
    this.resetPaintState();
    this.notifyHistory();
  }

  /** Take back the stroke in progress as if it never happened (a touch that became a pinch). */
  abortStroke() {
    const s = this.stroke;
    if (!s) return;
    this.stroke = null;
    this.restoreStrokePigment();
    this.queue = [];
    // 261125-kvl: the aborted stroke's layer is discarded, never merged.
    this.discardLayer();
    if (s.pointerId !== SCRIPT_POINTER) this.callbacks.onStrokeTool?.(null);
    if (this.history.canUndo) { this.travel('undo'); this.history.discardRedo(); this.notifyHistory(); }
  }

  undo() { if (this.history.canUndo) this.travel('undo'); }

  redo() { if (this.history.canRedo) this.travel('redo'); }

  /** Undo or redo until `index` steps are applied. */
  jumpTo(index: number) {
    const { index: now, list } = this.history.entries();
    index = clamp(Math.round(index), 0, list.length);
    for (let i = now; i > index && this.history.canUndo; i--) this.travel('undo', false);
    for (let i = now; i < index && this.history.canRedo; i++) this.travel('redo', false);
    this.notifyHistory();
  }

  get canUndo() { return this.history.canUndo; }
  get canRedo() { return this.history.canRedo; }

  /**
   * HOLD-WET (261123-pee): bumps on every REAL stack move (undo, redo, jump,
   * abort, the settle-cap reopen). `history.entries().index` returns to the
   * same depth after an undo+redo pair, so it cannot tell a pending capture
   * that the sheet under it changed; this counter can.
   */
  get historyRevision(): number { return this.historyMoves; }

  /**
   * The step undo/redo would move. The Dry ledger uses it to fail closed when
   * a frame change opened an unledgered 'clear' step under the dry entry
   * (261123-pee CR-01).
   */
  get peekUndoKind(): StepKind | null { return this.history.peekUndo()?.kind ?? null; }
  get peekRedoKind(): StepKind | null { return this.history.peekRedo()?.kind ?? null; }

  /** Step through history in either direction. */
  private travel(dir: 'undo' | 'redo', notify = true) {
    this.autoFix = false;   // the last step is no longer the settle-cap fix
    this.stroke = null;
    this.restoreStrokePigment();
    this.dropFill();
    this.queue = [];
    // 261125-kvl: a history move swaps the sheet targets under any open
    // layer; a surviving film would leak into the next stroke.
    this.discardLayer();
    this.fixTimer = 0;
    const next = dir === 'undo' ? this.history.peekUndo() : this.history.peekRedo();
    const metaNow: StepMeta = this.currentMeta();
    if (next?.boundary) { metaNow.whole = this.captureWhole(); metaNow.paperOrigin = [...this.paperOrigin]; }
    this.sleep();
    const ink = this.ink, wet = this.wet;
    // Pool 0 must mirror allocateHistory()'s formats and snapshotLayers() entry
    // for entry: mobile pigment (A, B), water, then Phase 64's thickness — one
    // framebuffer — 64-24's last-touch pair (the second double-buffered
    // document layer in pool 0), Q2b's marker pair as the SIXTH pool-0 entry,
    // and 64-14's coverage pair SEVENTH and last, since History.swap reads
    // fbs[0] and writes back to each.
    const layers = [
      [[ink.read.views[0], ink.write.views[0]], [ink.read.views[1], ink.write.views[1]], [wet.read.views[0], wet.write.views[0]], [this.relief.views[0]], [this.lastTouch.read.views[0], this.lastTouch.write.views[0]], [this.marker.read.views[0], this.marker.write.views[0]], [this.cover.read.views[0], this.cover.write.views[0]]],
      [[this.fixed.views[0]], [this.fixed.views[1]]],
    ];
    const res = dir === 'undo' ? this.history.undo(layers, metaNow) : this.history.redo(layers, metaNow);
    if (!res) return;
    // HOLD-WET (261123-pee): only a REAL move invalidates a pending capture —
    // the live Dry settle-capture timer compares this counter, so an undone
    // (or redone) Dry can never be settled step-free behind the artist's back.
    this.historyMoves++;
    // Both halves of the last-touch pair were just restored from history, so a
    // pending carry names texels the restored state no longer holds (IN-03).
    invalidateCarry(this.touchCarry);
    const meta = res.meta as StepMeta;
    const now = this.clock();
    if (meta.whole) {
      this.applyWhole(meta.whole, meta.paperOrigin ?? [0, 0]);
      this.painted = meta.painted ? { ...meta.painted } : null;
    }
    if (res.info.kind !== 'paper' && res.info.kind !== 'reference') {
      // the restored water keeps drying from where it was when the step began
      this.lastWet = now - meta.wetAgo;
      this.wetPeak = meta.wetPeak;
      this.active = meta.active ? { ...meta.active } : null;
    }
    if (res.rect) {
      this.dirty = union(this.dirty, res.rect);
      this.painted = union(this.painted, res.rect);
      this.everPainted = union(this.everPainted, res.rect);
    }
    this.applyDocState(meta.doc);
    // CR-01 (261206-gjh): the sheet-sticky content flags ride the step like
    // the wet truth. `clear()` records its step BEFORE wiping, so undoing a
    // Clear restores the marker tiles AND `markerContent` here — drawDisplay's
    // solidPick then selects the blended surface program again instead of
    // silently rendering the restored bristle paint through the neutral
    // one. `bristleContent` (edge darken / film blur) is the same class of
    // flag. Assigned AFTER applyWhole/applyDocState so a boundary step's
    // upload re-derivation is also set to the captured before-state.
    this.bristleContent = meta.bristleContent;
    this.markerContent = meta.markerContent;
    this.callbacks.onDocumentChange?.(this.docState());
    if (notify) this.notifyHistory();
    this.schedule();
  }

  private notifyHistory() {
    this.seenEvictions = this.history.evictions;
    const { list, index } = this.history.entries();
    this.callbacks.onHistoryChange?.(list, index);
  }

  /** debug projection-pressure-size: the stamp-mode predicate — the same law
   *  as trace()'s stampMode gate (a surface-bristle paint stroke at tipOffset
   *  0). Local `b` keeps the closed surface-site count in solidMarker.test.ts. */
  private impressionMode(s: Stroke): boolean {
    const b = this.brush;
    return !!b && (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(b) && isSurfaceBristleResponse(b) && (b.tipOffset ?? 1) === 0;
  }

  /** The sheet targets History.restoreCurrent reverts, positionally matching
   *  the history pools (the same structure as travel()'s layer map). */
  private impressionHistoryLayers(): WebGLFramebuffer[][][] {
    const ink = this.ink, wet = this.wet;
    return [
      [[ink.read.views[0], ink.write.views[0]], [ink.read.views[1], ink.write.views[1]], [wet.read.views[0], wet.write.views[0]], [this.relief.views[0]], [this.lastTouch.read.views[0], this.lastTouch.write.views[0]], [this.marker.read.views[0], this.marker.write.views[0]], [this.cover.read.views[0], this.cover.write.views[0]]],
      [[this.fixed.views[0]], [this.fixed.views[1]]],
    ];
  }

  /** debug projection-pressure-size: snapshot the first-contact impression of a
   *  stamp-mode (tipOffset 0) paint stroke — the ONE dab the stroke carries.
   *  Later samples compare their real pen pressure against `peak`; a strictly
   *  higher one reverts this impression and re-stamps it here at the peak. */
  private recordImpressionOrigin(s: Stroke, q: Sample) {
    if (!this.impressionMode(s)) return;
    const heading = s.tipHeading;
    const finite = !!heading && Number.isFinite(heading.angle);
    const frameAngle = finite ? heading.angle : Math.atan2(s.dy, s.dx);
    const frameK = finite ? (Number.isFinite(s.tipStableCurvature) ? s.tipStableCurvature : 0) : 0;
    s.impression = {
      x: q.x, y: q.y,
      widthFactor: q.w,
      pigFrom: s.pigFrom, pigTo: s.pigTo,
      dx: s.dx, dy: s.dy,
      azimuth: s.azimuth,
      tiltX: s.tiltX, tiltY: s.tiltY,
      frameAngle, frameK,
      tipHeading: { angle: frameAngle, accX: finite ? heading.accX : 0, accY: finite ? heading.accY : 0 },
      tipStableCurvature: frameK,
      wetPeak: this.wetPeak ?? 0,
      lastWet: this.lastWet ?? -Infinity,
      peak: q.p >= 0 ? clamp(q.p, 0, 1) : 0,
    };
  }

  /** debug projection-pressure-size: grow a stamp-mode (tipOffset 0)
   *  impression with REAL pen pressure. Projection is stamp mode: trace()
   *  suppresses every later dab, so the ONLY dab was stamped with the
   *  touch-down pressure — a full-pressure stroke never reached full size.
   *  A strictly higher real pen pressure reverts the previous impression (the
   *  stroke's own top history step only — never another step) and re-stamps it
   *  at the origin at the new peak. Mouse sentinel, Brush/Spray spacing and
   *  any stroke whose step is not on top never re-stamp. */
  private growImpression(s: Stroke, q: Sample) {
    if (!(q.p >= 0)) return;   // no pen pressure (mouse/touch sentinel): nothing to grow with
    const imp = s.impression;
    if (!imp || !this.impressionMode(s)) return;
    const peak = clamp(q.p, 0, 1);
    if (!(peak > imp.peak)) return;   // only a strictly higher pressure grows
    const stepId = this.strokeStepId;
    if (typeof stepId !== 'number' || stepId < 0) return;
    if (!this.history || !this.history.isTop(stepId)) return;
    const restored = this.history.restoreCurrent(this.impressionHistoryLayers());
    if (restored === null) return;
    imp.peak = peak;
    this.restampImpression(s, imp, restored);
  }

  /** debug projection-pressure-size: revert-safe re-stamp of the stamp-mode
   *  impression at the captured origin with `imp.peak` pressure. The stroke's
   *  live state is saved and put back around the re-stamp so the recorded path
   *  (heading, direction, width, pigment, travel) continues untouched; the
   *  stroke-local stamp state (bristle seed, layer, wet clock) is reset so the
   *  new impression matches a first-contact stamp at the peak. */
  private restampImpression(s: Stroke, imp: ImpressionState, restored: Rect) {
    if (this.touchCarry) invalidateCarry(this.touchCarry);
    if (this.layerOpen) this.discardLayer();
    this.bristleStroke = null;   // force a fresh bristle seed at the new radius
    this.bristlePrev = null;
    this.wetPeak = imp.wetPeak;
    this.lastWet = imp.lastWet;
    const levelRadius = s.levelRadiusPx;
    const live = {
      dx: s.dx, dy: s.dy, azimuth: s.azimuth, tiltX: s.tiltX, tiltY: s.tiltY,
      widthFrom: s.widthFrom, widthTo: s.widthTo, pigFrom: s.pigFrom, pigTo: s.pigTo,
      speed: s.speed, travelled: s.travelled, sizePr: s.sizePr, replaceDrive: s.replaceDrive,
      angle: s.angle,
      tipHeading: s.tipHeading,
      tipStableCurvature: s.tipStableCurvature,
      tipStrokeAngle: this.tipStrokeAngle, tipCurvature: this.tipCurvature,
      tipCornerFade: this.tipCornerFade, tipFrameExact: this.tipFrameExact,
      lastAngle: this.lastAngle,
    };
    try {
      this.openLayer(s);
      this.beginLevel(s);
      // Frozen at stroke start from the sizePr-0 radius — never re-derived at live pressure.
      s.levelRadiusPx = levelRadius;
      s.dx = imp.dx; s.dy = imp.dy;
      s.azimuth = imp.azimuth;
      s.tiltX = imp.tiltX; s.tiltY = imp.tiltY;
      s.widthFrom = s.widthTo = imp.widthFactor;
      s.pigFrom = imp.pigFrom; s.pigTo = imp.pigTo;
      s.speed = 0;
      s.travelled = 0;
      s.sizePr = imp.peak;
      s.replaceDrive = 1 - clamp(imp.peak, 0, 1);
      s.tipHeading = { angle: imp.tipHeading.angle, accX: imp.tipHeading.accX, accY: imp.tipHeading.accY };
      s.tipStableCurvature = imp.tipStableCurvature;
      this.tipStrokeAngle = imp.frameAngle;
      this.tipCurvature = imp.frameK;
      this.tipCornerFade = 0;
      this.tipFrameExact = true;
      this.stampScripted(s, imp.x, imp.y, imp.peak, 0, 0, 1, 0, imp.widthFactor, 1);
    } finally {
      s.dx = live.dx; s.dy = live.dy;
      s.azimuth = live.azimuth;
      s.tiltX = live.tiltX; s.tiltY = live.tiltY;
      s.widthFrom = live.widthFrom; s.widthTo = live.widthTo;
      s.pigFrom = live.pigFrom; s.pigTo = live.pigTo;
      s.speed = live.speed;
      s.travelled = live.travelled;
      s.sizePr = live.sizePr;
      s.replaceDrive = live.replaceDrive;
      s.angle = live.angle;
      s.tipHeading = live.tipHeading;
      s.tipStableCurvature = live.tipStableCurvature;
      this.tipStrokeAngle = live.tipStrokeAngle;
      this.tipCurvature = live.tipCurvature;
      this.tipCornerFade = live.tipCornerFade;
      this.tipFrameExact = live.tipFrameExact;
      this.lastAngle = live.lastAngle;
    }
    // The reverted texels must redraw and stay in the sim's active set.
    this.active = union(this.active, restored);
    this.dirty = union(this.dirty, restored);
    this.painted = union(this.painted, restored);
    this.everPainted = union(this.everPainted, restored);
  }

  private currentMeta(): StepMeta {
    return {
      wetAgo: this.clock() - this.lastWet, wetPeak: this.wetPeak,
      active: this.active ? { ...this.active } : null, painted: this.painted ? { ...this.painted } : null,
      bristleContent: this.bristleContent, markerContent: this.markerContent,
      doc: this.docState(),
    };
  }

  /**
   * Render the document at full resolution as an image file. The reference image is
   * never included. JPEG has no alpha, so a transparent JPEG is put on white.
   */
  async exportImage(o: ExportOptions): Promise<Blob> {
    const { dw, dh } = this;
    // 'coverage' is a field readback, never a display mode — image export
    // cannot request it (ExportOptions.background excludes it).
    const bg = o.format === 'jpeg' && o.background === 'transparent' ? 'white' : o.background;
    const px = this.readback(false, MODE[bg], o.texture ?? true);
    const c = document.createElement('canvas');
    c.width = dw; c.height = dh;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(dw, dh);
    const row = dw * 4;
    for (let y = 0; y < dh; y++) img.data.set(px.subarray((dh - 1 - y) * row, (dh - y) * row), y * row);
    ctx.putImageData(img, 0, 0);
    const type = `image/${o.format}`;
    return new Promise((resolve, reject) => c.toBlob(b => {
      if (!b) reject(new Error('export failed'));
      else if (b.type !== type) reject(new Error(`This browser cannot save ${o.format.toUpperCase()}`));
      else resolve(b);
    }, type, o.quality));
  }

  /**
   * 64-20 decision A — the capture-time clearance. A dedicated pass at the
   * export boundary (never the interactive displayFS output): the display's own
   * pigment RGBA is the source, and the shared FILM_PRESENCE snippet zeroes the
   * coverage alpha exactly where the final film reads paper-white on the
   * scan's own 8-bit grid. RGB passes through verbatim; every texel the film
   * does not clear is byte-identical.
   */
  private clearPaperWhiteCoverage(target: Target, source: WebGLTexture) {
    const { gl, g } = this;
    const p = this.programs.coverClear;
    p.bind();
    gl.uniform1i(p.u.uSrc, g.bindTex(0, source));
    gl.uniform1i(p.u.uPaper, g.bindTex(1, this.paper.tex[0]));
    gl.uniform1i(p.u.uInkA, g.bindTex(2, this.ink.read.tex[0]));
    gl.uniform1i(p.u.uInkB, g.bindTex(3, this.ink.read.tex[1]));
    gl.uniform1i(p.u.uFixedA, g.bindTex(4, this.fixed.tex[0]));
    gl.uniform1i(p.u.uFixedB, g.bindTex(5, this.fixed.tex[1]));
    // The coverage scope: the live committed field displayFS samples for
    // mode 4's alpha — a Body-0 export carries cov == 0 and passes through.
    gl.uniform1i(p.u.uCover, g.bindTex(6, this.cover.read.tex[0]));
    gl.uniform1f(p.u.uGranulation, this.params.granulation * 0.55);
    gl.disable(gl.BLEND);
    g.draw(target);
  }

  /** The composited document at full resolution as RGBA8 bytes, bottom row first. */
  private readback(flat: boolean, mode: number = MODE.paper, texture = true, includeOpenLayer = false): Uint8Array {
    const { gl, g, dw, dh } = this;
    const out = g.target(dw, dh, [RGBA8], gl.NEAREST);
    this.drawDisplay(out, { x: 0, y: 0, w: dw, h: dh }, null, flat, mode, texture, includeOpenLayer);
    // 64-20 decision A: the pigment capture is cleared of stale coverage where
    // the final film reads paper-white — a dedicated pass after the display
    // draw, never part of displayFS itself. Every other export mode reads the
    // display's output exactly as before.
    let read = out;
    if (mode === MODE.pigment) {
      read = g.target(dw, dh, [RGBA8], gl.NEAREST);
      this.clearPaperWhiteCoverage(read, out.tex[0]);
    }
    const px = new Uint8Array(dw * dh * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, read.fbo);
    gl.readPixels(0, 0, dw, dh, gl.RGBA, gl.UNSIGNED_BYTE, px);
    g.disposeTarget(out);
    if (read !== out) g.disposeTarget(read);
    return px;
  }

  resize() {
    this.fitCanvas();
    this.schedule();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.dropFill();
    this.disposers.forEach(d => d());
    this.tipTextures.forEach(t => this.gl.deleteTexture(t));
    this.tipTextures.clear();
    if (this.ref) this.gl.deleteTexture(this.ref.tex);
    this.ref = null;
    if (this.underlayTex) this.gl.deleteTexture(this.underlayTex);
    this.underlayTex = null;
    this.releaseUnderlayBase();
    this.releasePhotoBasePair();
    if (this.photoBaseTex) this.gl.deleteTexture(this.photoBaseTex);
    this.photoBaseTex = null;
    this.decalNormal = null;
    this.g.disposeTargets();
    // 261222-fhh Law 2 (direct path): the unified MRT framebuffer owns no
    // texture (its attachments die with disposeTargets) — free the FBO itself.
    if (this.unifiedFBO) {
      this.gl.deleteFramebuffer(this.unifiedFBO);
      this.unifiedFBO = null;
    }
  }

  /* ------------------------------------------------------------------ input */

  private toUv(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    const cx = (e.clientX - r.left) * this.dpr;
    const cy = this.canvasSize[1] - (e.clientY - r.top) * this.dpr;
    return [(cx - this.view.x) / this.view.w, (cy - this.view.y) / this.view.h];
  }

  private attachInput() {
    const c = this.canvas;
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      el.addEventListener(type, fn as EventListener, opts);
      this.disposers.push(() => el.removeEventListener(type, fn as EventListener, opts));
    };

    on(c, 'pointerdown', e => {
      e.preventDefault();
      if (!this.interactive || this.nav || e.button === 1) return;
      if (this.stroke) return;                       // one stroke at a time (palm rejection)
      if (e.pointerType === 'pen') this.pencilSeen = true;
      try { c.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      let tool = this.tool;
      if (e.pointerType === 'touch' && this.pencilSeen && this.fingerIsWater) tool = 'water';
      if (e.pointerType === 'pen' && e.buttons & 32) tool = 'lift';          // eraser end
      else if (e.pointerType === 'pen' && e.buttons & 2) tool = tool === 'water' ? 'brush' : 'water'; // barrel button
      // 2026-12-29 orb-2: Cmd held at the press on a Photo spray brush = a
      // PLAIN photo print — the unified Cmd reveal across Medium and
      // Watercolor (Photo opacity × pen pressure through printPress). quick
      // 261230-jsj: the marker is the SPRAY-ONLY flag the layer arms in
      // applyLiveConfig (setPhotoSprayArmed) — the photoTips bag alone is no
      // longer the marker: the dab brush carries the same bag with the normal
      // colour and must never become a photo print. Fail-closed; the orb-2
      // Photo spray Cmd print keeps working (armed only in spray mode).
      // quick 261230-suy: the sprayCmdPrint flag records the retool itself —
      // computed BEFORE `tool` mutates, so the stamp keeps the spray Cmd
      // print on its ONE neutral tip even when the brush carries the bag.
      const sprayCmdPrint = e.metaKey && tool === 'brush' && this.photoSprayArmed;
      if (e.metaKey && tool === 'brush' && this.photoSprayArmed) tool = 'photoPrint';
      // 67-02 (PROJ-16) + 2026-12-29 orb: Shift held at the press = a
      // RELIEF-ONLY erosion stroke (the dig; brush only — every other tool
      // keeps its shipped path). Shift has no canvas conflict: Shift+Space pan
      // is a capture-phase takeover in PhysicsPaintCanvasZoomViewport and the
      // photo peek refuses modifier-held keys.
      const smoothRelief = e.shiftKey && tool === 'brush';
      // 2026-12-29 orb: a WATERCOLOR photo-print press is the FLUID reveal by
      // default — the dab pushes wet + velocity so the sim advects and mixes
      // the photo wash. Cmd held at the press makes it a PLAIN print (photo
      // pixels without watercolor effects). Watercolor group only: the Medium
      // print is always plain (Cmd = same as normal).
      const photoFluid = !e.metaKey && tool === 'photoPrint' && brushGroupOf(this.brush) === 'watercolor';
      this.stroke = {
        pointerId: e.pointerId, pointerType: e.pointerType, tool, started: false, ending: false,
        x: 0, y: 0, cx: 0, cy: 0, pr: 0, t: e.timeStamp, speed: 0, simPressure: 0.45, sizePr: 0, replaceSpeed: 0, replaceDrive: 0, carry: 0, travelled: 0, moved: false,
        dx: this.lastDir[0], dy: this.lastDir[1], angle: this.lastAngle, azimuth: null, tiltX: 0, tiltY: 0,
        widthFrom: 1, widthTo: 1,
        pigFrom: null, pigTo: null,
        smoothRelief,
        photoFluid,
        sprayCmdPrint,
        levelRadiusPx: 0, directLevel: false,
        tipHeading: { angle: Number.NaN, accX: 0, accY: 0 },
        tipStableCurvature: 0,
      };
      // 261125-kvl: the per-stroke layer decision, at stroke start.
      this.openLayer(this.stroke);
      this.beginLevel(this.stroke);
      if (tool !== this.tool) this.callbacks.onStrokeTool?.(tool);
      this.beginStep('stroke', STROKE_LABEL[tool]);
      this.pushSample(e);
      this.trackHover(e);
      this.schedule();
    });

    on(c, 'pointermove', e => {
      if (e.pointerType === 'pen') this.pencilSeen = true;
      this.trackHover(e);
      if (!this.stroke || e.pointerId !== this.stroke.pointerId) return;
      const events = e.getCoalescedEvents?.() ?? [];
      for (const s of events.length ? events : [e]) {
        // 2026-11-20 (the artist's pen cap): a tablet pen keeps reporting
        // moves after the nib LEAVES the glass — pressure 0, no buttons — and
        // they arrive BEFORE pointerup while the stroke is still open.
        // pushSample's 0 -> 0.5 fallback then painted them, so sweeping the
        // hand away after the intended end stamped an isolated second
        // impression wherever it travelled (the "cap"). No contact means the
        // stroke is over: end it here instead of painting the hover path.
        // The tip button, not pressure, is the contact truth here: WKWebView
        // reports the fixed 0.5 pressure sentinel (and a stale native
        // pressure can linger), but a pen touching the glass always has its
        // tip button held, and a pen in the air never does. This host's
        // tablet events can also arrive as pointerType 'mouse' with native
        // pressure injected (updateNativePenInput), so the guard must cover
        // any tablet input — a pen-only check let the hover path through.
        const tabletInput = s.pointerType === 'pen' || this.pencilSeen
          || (this.nativePenAt > -Infinity && this.clock() - this.nativePenAt < 300);
        if (tabletInput && s.buttons === 0) {
          this.stroke.ending = true;
          break;
        }
        this.pushSample(s);
      }
      this.schedule();
    });

    const end = (e: PointerEvent) => {
      if (!this.stroke || e.pointerId !== this.stroke.pointerId) return;
      this.stroke.ending = true;
      this.schedule();
    };
    on(c, 'pointerup', end);
    on(c, 'pointercancel', end);
    on(c, 'pointerleave', () => { this.hover.inside = false; this.updateCursor(); });
    on(c, 'contextmenu', e => e.preventDefault());
    on(window, 'blur', () => { if (this.stroke) this.stroke.ending = true; });

    // macOS Force Touch trackpads report pressure through a WebKit-only event
    on(c, 'webkitmouseforcechanged' as keyof HTMLElementEventMap, (e: Event) => {
      const f = (e as unknown as { webkitForce?: number }).webkitForce;
      if (typeof f === 'number') this.force = { value: clamp((f - 1) / 1.7, 0.04, 1), t: this.clock() };
    });
  }

  private pushSample(e: PointerEvent) {
    const [x, y] = this.toUv(e);
    let p = -1;
    let tx = e.tiltX || 0;
    let ty = e.tiltY || 0;
    const now = this.clock();
    // 261027-gh9e/gh9f: prefer the host's native tablet sample whenever the
    // PointerEvent reports no real pen pressure. macOS WKWebView sends the
    // fixed 0.5 sentinel (sometimes with a real pointerType 'pen' and tilt), so
    // tilt alone must not disqualify the native sample — the old law kept the
    // constant 0.5 and the pen had almost no dynamic range.
    const nativeActive = this.nativePenAt > -Infinity && now - this.nativePenAt < 300;
    const reportsPenDynamics = e.pointerType === 'pen'
      && e.pressure !== 0.5 && e.pressure !== 0;
    if (nativeActive && this.nativePen && !reportsPenDynamics
      && (e.pointerType !== 'mouse' || e.buttons > 0)) {
      // Raw native pressure: engine-1's law. The old pow(0.8) compressed the
      // low end, which is exactly where the pen's range lives.
      p = this.nativePen.pressure;
      tx = this.nativePen.tiltX;
      ty = this.nativePen.tiltY;
    } else if (e.pointerType === 'pen') {
      p = e.pressure > 0 ? Math.pow(e.pressure, 0.8) : 0.5;
    } else if (e.pointerType === 'mouse' && now - this.force.t < 3000) {
      p = this.force.value;
    }
    // 61-04: pointer strokes carry the neutral factor — the width profile is a
    // recorded-vector channel, and a live hand stroke never has one.
    // 261227-ikj UAT round 2: the host may resolve a per-sample pigment (an
    // Auto-color continuous sample); it rides the queued sample like a
    // scripted pigment and the 261111-wd6 ramp interpolates the pair.
    const pig = this.callbacks.onSamplePigment?.(e) ?? undefined;
    const sample = { x, y, p, t: e.timeStamp, tx, ty, w: 1, ...(pig ? { pig } : {}) };
    this.queue.push(sample);
    this.callbacks.onStrokeSample?.(sample);
  }

  private trackHover(e: PointerEvent) {
    this.hover.x = e.clientX; this.hover.y = e.clientY;
    this.hover.inside = true; this.hover.type = e.pointerType;
    this.updateCursor();
  }

  private updateCursor() {
    const el = this.cursor;
    if (!el) return;
    if (!this.hover.inside || this.hover.type === 'touch' || !this.interactive || this.nav) { el.style.opacity = '0'; return; }
    const tool = this.stroke?.tool ?? this.tool;
    const r = this.radius(tool, this.stroke ? this.pressureOf(this.stroke, -1) : 0.4, 0);
    const shaped = tool === 'brush' || tool === 'water';
    const b = this.brush;
    const d = Math.max(4, (2 * r * this.view.h) / this.dpr);
    const h = shaped ? Math.max(3, d * b.aspect) : d;
    // doc uv has y up, the screen has y down, so the angle flips
    const angle = shaped && b.rotation !== 'random' ? -(this.stroke?.angle ?? this.lastAngle) : 0;
    el.style.opacity = '1';
    el.style.width = `${d}px`;
    el.style.height = `${h}px`;
    el.style.transform = `translate(${this.hover.x - d / 2}px, ${this.hover.y - h / 2}px) rotate(${angle}rad)`;
    el.style.borderRadius = shaped && b.aspect < 0.6 ? `${h * 0.4}px / 50%` : '50%';
    el.dataset.tool = tool;
  }

  /* -------------------------------------------------------------- strokes */

  /**
   * Footprint multiplier. `widthFactor` (61-04) is the vector profile's
   * per-vertex factor, interpolated along the segment — it multiplies the
   * footprint on top of the scripted-stroke clamp, so it can exceed 1.0
   * where `scriptScale` alone could not (C-03). It is never assigned to
   * `scriptScale`. A factor of 1 (every existing call) is exact.
   */
  private sizeMult(widthFactor = 1) { return Math.pow(3, (this.params.size - 0.5) * 2) * (this.scripting ? this.scriptScale : 1) * widthFactor; }

  /**
   * 61-04: the width factor at `fraction` of the segment being deposited,
   * linearly interpolated from the consumed sample's pair (widthFrom →
   * widthTo) and held at the ends. Always finite; never extrapolated.
   */
  private widthFactorAt(s: Stroke, fraction: number): number {
    const u = clamp(fraction, 0, 1);
    return s.widthFrom + (s.widthTo - s.widthFrom) * u;
  }

  /**
   * 261111-wd6: the pigment at `fraction` of the segment being deposited,
   * linearly interpolated from the consumed sample's pair (pigFrom → pigTo)
   * and held at the ends. Null means no per-sample colour: the dab keeps
   * `this.pigment` (the stroke's base pigment). The interpolation targets ONE
   * scratch pigment — this runs per dab, so it never allocates.
   */
  private pigmentAt(s: Stroke, fraction: number): Pigment | null {
    const from = s.pigFrom;
    const to = s.pigTo;
    if (from === null || to === null) return null;
    if (from === to) return to;
    const u = clamp(fraction, 0, 1);
    const coeffs = this.scratchPigment.coeffs;
    for (let k = 0; k < COEFFS; k++) {
      coeffs[k] = from.coeffs[k]! + (to.coeffs[k]! - from.coeffs[k]!) * u;
    }
    return this.scratchPigment;
  }

  /**
   * 261111-wd6: stamp one dab with the segment's per-sample pigment, then put
   * the base pigment back. The swap is synchronous around the stamp, so a
   * sampled colour never outlives its dab — the next stroke, a bucket fill or
   * the live path always sees the pigment `configure()` installed.
   */
  private stampScripted(
    s: Stroke,
    x: number,
    y: number,
    pr: number,
    vx: number,
    vy: number,
    moving: number,
    dt: number,
    widthFactor: number,
    colorFraction: number,
    // 261121-w5n: the dab floor's ink ratio (1 everywhere the floor is inert).
    amountScale = 1,
  ): void {
    const pigment = this.pigmentAt(s, colorFraction);
    if (pigment === null) {
      this.stamp(s, x, y, pr, vx, vy, moving, dt, widthFactor, amountScale);
      return;
    }
    const previous = this.pigment;
    this.pigment = pigment;
    try {
      this.stamp(s, x, y, pr, vx, vy, moving, dt, widthFactor, amountScale);
    } finally {
      this.pigment = previous;
    }
  }

  /** Footprint radius in document heights. */
  private radius(tool: Tool, pr: number, speed: number, widthFactor = 1) {
    const m = this.sizeMult(widthFactor);
    switch (tool) {
      // 261226-qeu: the Blend stroke is the Medium stroke with palette pigment
      // suppressed; dilution widens the shared brush footprint by blendSpread.
      case 'blender': return this.brushRadius(pr, speed, widthFactor) * blendSpread(this.params.dilution);
      // quick 261228-fmr: the photo-print stroke keeps the shipped brush tip
      // footprint — the photo is printed in the Medium tip's own shape.
      case 'photoPrint': return this.brushRadius(pr, speed, widthFactor);
      case 'brush': return this.brushRadius(pr, speed, widthFactor);
      case 'water': return this.brushRadius(pr, speed, widthFactor) * 1.3 * (1 + Math.min(speed, 2.5) * 0.12);
      case 'lift': return (0.012 + 0.03 * pr) * m;
    }
  }

  /** Half the long axis of the current brush's footprint, in document heights. */
  private brushRadius(pr: number, speed: number, widthFactor = 1) {
    const b = this.brush;
    // quick 261224-j3y (artist ruling 2026-12-24): the base is
    // pressure-invariant for the eight Medium surface responses — the SAME
    // pressureTaperFactor law aquarelleFootprint and aquarelleStrokeBand
    // mirror — so the px addition is the ONLY pressure-size term and Max size
    // 0 is exactly the Brush size at every pressure. Every other response
    // keeps its Math.pow(pressure, exponent) taper.
    const t = pressureTaperFactor(b.id, pr, b.pressureSize);
    // preset sizes describe the full footprint; 0.8 keeps a hard-pressed stroke on a desktop screen sane
    // 261209-ndg (artist's dynamic-size decision): the footprint GROWS with
    // real pen pressure — an absolute px addition on top of the Size-set base
    // (10 px base + 200 → 210 px at full pressure). quick 261221-kwj (artist
    // ruling 2026-12-21): the addition serves the eight Medium surface
    // responses (gate = SURFACE_BRISTLE_RESPONSE_IDS inside
    // solidPressureRadius). quick 261224-j3y: because the surface base is
    // now pressure-invariant (t = 1), the addition is the ONLY pressure-size
    // term — diameter(p) = brushPx + maxPx·p, and Max size 0 is exactly the
    // Brush size. Pen 1B, the watercolor responses and a
    // pressure-less pointer add 0, so a mouse paints exactly the base. The px
    // scale is the host-fed working height — the same H the px size controls
    // use (fallback: the document height). pressure-size-rerender
    // (2026-12-21): the amount is the STROKE's recorded per-stroke value
    // first (`Brush.solidPressureSize`), so an already-painted stroke keeps
    // its footprint when the Render-tab row moves afterwards; an absent field
    // is a legacy stroke and falls back to the document bag.
    return (
      (b.size[0] + (b.size[1] - b.size[0]) * t) *
      clamp(1 - speed * b.speedThin, 0.4, 1) *
      this.sizeMult(widthFactor) *
      0.8
    ) + solidPressureRadius(
      b.id,
      b.solidPressureSize ?? this.solidTuning.pressureSize,
      this.stroke?.sizePr ?? 0,
      this.workingHeight > 0 ? this.workingHeight : this.dh,
    );
  }

  /** Tip angle for the next dab, in the document frame. */
  private brushAngle(s: Stroke) {
    const b = this.brush;
    let a: number;
    if (b.rotation === 'random') a = this.rng() * Math.PI * 2;
    else if (b.rotation === 'follow') a = Math.atan2(s.dy, s.dx) + b.angle * DEG;
    else a = s.azimuth ?? b.angle * DEG;
    if (b.angleJitter) a += (this.rng() - 0.5) * 2 * b.angleJitter * DEG;
    s.angle = a;
    if (b.rotation !== 'random') this.lastAngle = a;
    return a;
  }

  private pressureOf(s: Stroke, p: number) { return p >= 0 ? p : s.simPressure; }

  private processInput(dt: number) {
    const s = this.stroke;
    if (!s) return;
    s.moved = false;
    // The tick that starts a stroke already deposits its first dab; a dwell
    // stamp on that same tick is a SECOND impression of the stroke's origin.
    // Live hides it when the first frame drains the pointerdown together with
    // the first moves; the scripted feed (one sample per tick) always exposed
    // it — a texture tip stamped twice at two different radii (quick 261116-rp
    // apply: "the text is doubled"). Resting is a NEXT-tick law.
    const startedThisTick = !s.started;
    const bristleStroke = (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);
    for (const q of this.queue) {
      // a tilted pen tells us which way it leans; a vertical one tells us nothing
      if (Math.hypot(q.tx, q.ty) > 12) s.azimuth = Math.atan2(-q.ty, q.tx);
      // 261222-vo7: the recorded sample tilt feeds the ridge's tilt asymmetry.
      s.tiltX = q.tx;
      s.tiltY = q.ty;
      if (!s.started) {
        s.started = true;
        s.x = s.cx = q.x; s.y = s.cy = q.y; s.t = q.t;
        s.pr = this.pressureOf(s, q.p);
        // 261209-ndg dynamic size: only a REAL pen pressure grows the
        // footprint — the simulated mouse/finger pressure never does.
        s.sizePr = q.p >= 0 ? clamp(q.p, 0, 1) : 0;
        // quick 261221-fte: the per-dab lightness drive. A pen sample starts
        // at its own inverted pressure; the no-pen speed EMA starts at 0 so
        // the landing dab stays additive.
        s.replaceSpeed = 0;
        s.replaceDrive = q.p >= 0 ? 1 - clamp(q.p, 0, 1) : 0;
        // 61-04: a stroke starts at its own sample's width — there is no
        // preceding segment to ramp from. 261111-wd6 mirrors the pair for
        // the pigment, so the first dab carries its own vertex colour.
        s.widthFrom = s.widthTo = q.w;
        s.pigFrom = s.pigTo = q.pig ?? null;
        this.recordImpressionOrigin(s, q);
        this.stampScripted(s, q.x, q.y, s.pr, 0, 0, 1, 0, q.w, 1);
        this.recordEndRadius(s);
        continue;
      }
      // end-cap-du-brush (2026-12-25, UAT #5): an END-CAP TAIL sample — the
      // pen is lifting, its footprint fell below BRISTLE_END_CAP_FULL_FRAC of
      // the body radius — is HELD, not stamped: on recovery it replays as it
      // would have; on the ending tick it replays at the body width. Past
      // BRISTLE_END_CAP_TAIL_MAX the tail is not a lift: the body radius
      // re-baselines to it and the held samples replay as-is.
      if (bristleStroke && this.holdTailSample(s, q)) {
        if (!s.tailSamples) s.tailSamples = [];
        s.tailSamples.push(q);
        if (s.tailSamples.length > BRISTLE_END_CAP_TAIL_MAX) {
          s.endRadii = [];
          this.flushTailSamples(s, false);
        }
        continue;
      }
      // RECOVERY: a full-width sample after a held tail — replay the tail
      // exactly as it would have been processed, then this sample.
      if (s.tailSamples && s.tailSamples.length > 0) this.flushTailSamples(s, false);
      this.advanceSample(s, q);
    }
    this.queue = [];
    // end-cap-du-brush (2026-12-25, UAT #5): a stroke that ENDS holding a
    // tail replays it with the pressure pinned to the body anchor, so the
    // stroke keeps its body width along the recorded tail geometry; the
    // shipped ending block below closes it like the start cap.
    if (s.ending && s.tailSamples && s.tailSamples.length > 0) this.flushTailSamples(s, true);
    // the curve trails half a sample behind; catch up once the pointer rests or lifts
    const caughtUp = s.x === s.cx && s.y === s.cy;
    // 2026-11-26 (the artist's pale cap band — "the cap that was never
    // fixed"): a PAUSE is not an end. The rest catch-up used to stamp the end
    // cap as a tentative impression; when the stroke resumed, that faded dab
    // stayed in the sheet as a pale band across the body — pronounced on big
    // brushes and on the stroke layer (the layer keeps the faded film until
    // the merge). Resting now catches the curve up at FULL weight; the cap is
    // stamped only when the stroke actually ends.
    if (s.started && !s.ending && !s.moved && !caughtUp) {
      // end-cap-du-brush (2026-12-25, UAT #5): a held end-cap tail is not a
      // rest — the catch-up waits until the tail resolves (recovery or the
      // ending flush above).
      if (!s.tailSamples || s.tailSamples.length === 0) {
        this.trace(s, s.cx, s.cy, s.cx, s.cy, s.pr, 0, 0);
        // quick 261211: a REST is not a hold point — the look-ahead buffer
        // flushes so a paused stroke still reaches the pointer, uncapped.
        this.flushHeldDabs(s, 'all');
      }
    }
    // The END completes the BODY first — also when a rest catch-up already
    // caught the curve up here (a bristle stroke that has moved): a pause
    // before the lift must not leave an unpainted wall. A pure tap (s.moved
    // false, caught up) keeps its single press impression, and every
    // non-bristle tool keeps the shipped trailing catch-up exactly.
    //
    // end-cap-du-brush (2026-12-25, UAT #5 — "end cap like the cap start"):
    // a held end-cap tail was replayed above at the body width, so the end
    // completes at the body's own width. The held look-ahead tail of the
    // body flushes PLAIN first (the old ending block raised the flag before
    // the catch-up trace turned holdTail off mid-stroke and flushed the whole
    // held body tail under uEndCap = 1 — the "double cap"), then only the
    // catch-up dabs carry uEndCap = 1. A tap (travelled 0) and the stamp
    // mode (tipOffset 0 — one impression per stroke) keep their single dab.
    if (s.started && s.ending && (!caughtUp || (bristleStroke && s.moved))) {
      // the shipped end: a held look-ahead tail flushes plain, then the
      // catch-up dabs carry the end cap (uEndCap = 1).
      if (s.heldDabs && s.heldDabs.length > 0) this.flushHeldDabs(s, 'all');
      this.bristleEndCap = true;
      try {
        this.trace(s, s.cx, s.cy, s.cx, s.cy, s.pr, 0, 0);
      } finally {
        this.bristleEndCap = false;
      }
    }
    // resting in place: pigment keeps soaking in, water keeps pooling.
    // 2026-11-20 (artist's end cap): a BRISTLE stroke never dwells — the
    // touch pass lerps a full gather dab every tick, and the classic path's
    // `dwell = dt·8` amount never reaches the bristle coverage, so a pointer
    // resting for a few frames before the lift stamped a solid, unbroken
    // full-width patch at the release. Brush marks are movement-driven.
    if (!s.moved && s.started && !s.ending && !startedThisTick && !bristleStroke) {
      this.stampScripted(s, s.x, s.y, this.pressureOf(s, -1), 0, 0, 0, dt, this.widthFactorAt(s, 1), 1);
    }
    if (s.ending) {
      // quick 261211: stamp any held tail before the layer commits — nothing
      // may be left unpainted when the stroke ends (covers the ending path
      // where no end-cap trace ran).
      this.flushHeldDabs(s, 'all');
      // 261125-kvl: commit BEFORE the stroke is dropped — one merge inside the
      // stroke's own undo step, after the end-cap dab above.
      this.commitLayer(s);
      this.stroke = null;
      this.restoreStrokePigment();
      if (s.pointerId !== SCRIPT_POINTER) {
        this.callbacks.onStrokeTool?.(null);
        this.callbacks.onStrokeEnd?.(s.tool, s.smoothRelief, s.photoFluid);
      }
    }
  }

  /** end-cap-du-brush (2026-12-25, UAT #5): consume one non-first sample —
   *  the body's per-sample path, extracted so an END-CAP TAIL sample replayed
   *  at the ending tick (flushTailSamples) runs the exact same steps, in
   *  order, as it would have on its arrival tick. `q` is the raw queued
   *  sample (for a pinned tail replay, its pressure already replaced). */
  private advanceSample(s: Stroke, q: Sample): void {
    const aspect = this.dw / this.dh;
    // a tilted pen tells us which way it leans; a vertical one tells us nothing
    if (Math.hypot(q.tx, q.ty) > 12) s.azimuth = Math.atan2(-q.ty, q.tx);
    // 261222-vo7: the recorded sample tilt feeds the ridge's tilt asymmetry.
    s.tiltX = q.tx;
    s.tiltY = q.ty;
    // 61-04: the consumed sample names the width its segment ramps TO; the
    // previous sample's width is where it starts. The pair lives on the
    // stroke only while its segment deposits — the authoritative factor
    // always rode the queued sample. 261111-wd6 mirrors the pair for the
    // per-sample pigment.
    s.widthFrom = s.widthTo;
    s.widthTo = q.w;
    // 261111-wd6: the ONE per-sample pigment law — live samples carry `pig`
    // too (261227-ikj UAT round 2), so consecutive samples interpolate their
    // colours across the segment (pigFrom = the previous sample's colour).
    s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null;
    const sdt = Math.max(q.t - s.t, 1) / 1000;
    s.t = q.t;
    // light smoothing; mice get a little more than styluses
    const k = s.pointerType === 'mouse' ? 0.5 : 0.65;
    const nx = s.cx + (q.x - s.cx) * k, ny = s.cy + (q.y - s.cy) * k;
    const len = Math.hypot((nx - s.cx) * aspect, ny - s.cy);
    s.speed += (len / sdt - s.speed) * (1 - Math.exp(-sdt * SPEED_SMOOTHING));
    s.replaceSpeed += (len / sdt - s.replaceSpeed) * (1 - Math.exp(-sdt * REPLACE_SPEED_SMOOTHING));
    // 2026-11-20 (artist: "impossible to draw at normal speed"): the ported
    // slope (1.18 - 0.95·speed, floor 0.12) was scaled for different speed
    // units — ANY drawing motion is ~3 document heights per second here, so
    // every moving dab landed at the 12 % floor (a nearly invisible body)
    // and only the still start and release reached full pressure: the faint
    // stroke with a block at each end. Gentle slope, real floor: a fast
    // flick keeps a visible wash, a pause still presses.
    const target = clamp(1.05 - s.speed * SIM_PRESSURE_SLOPE, SIM_PRESSURE_FLOOR, 1);
    s.simPressure += (target - s.simPressure) * (1 - Math.exp(-sdt * 6));
    const pr = this.pressureOf(s, q.p);
    // 261209-ndg dynamic size: the row rides REAL pen pressure only.
    s.sizePr = q.p >= 0 ? clamp(q.p, 0, 1) : 0;
    s.replaceDrive = q.p >= 0 ? 1 - clamp(q.p, 0, 1) : speedDrive(s.replaceSpeed);
    this.growImpression(s, q);
    const vx = (nx - s.cx) / sdt, vy = (ny - s.cy) / sdt;
    if (s.pointerId === SCRIPT_POINTER) {
      // scripted glyphs keep their corners
      this.trace(s, nx, ny, nx, ny, pr, vx, vy);
    } else {
      // a fast mouse reports sparse samples (~8ms apart, often 50px+); curving through
      // their midpoints keeps the stroke round instead of a visible polyline
      this.trace(s, s.cx, s.cy, (s.cx + nx) / 2, (s.cy + ny) / 2, pr, vx, vy);
    }
    s.cx = nx; s.cy = ny;
    if (len > 0) s.moved = true;
    this.recordEndRadius(s);
  }

  /** end-cap-du-brush (2026-12-25, UAT #5): record one processed sample's
   *  footprint radius (brush strokes only, bounded — see
   *  END_CAP_SAMPLE_HISTORY). The body radius is this history's maximum
   *  (holdTailSample). A hand-built engine without the footprint inputs
   *  (params, brush size, tuning — test harnesses) records nothing, so the
   *  hold law stays inert there. */
  private recordEndRadius(s: Stroke): void {
    if (s.tool !== 'brush' && s.tool !== 'blender' && s.tool !== 'photoPrint') return;
    if (!this.params || !this.brush || !this.brush.size || !this.solidTuning) return;
    let radii = s.endRadii;
    if (!radii) {
      radii = [];
      s.endRadii = radii;
    }
    radii.push(this.radius(s.tool, s.pr, s.speed, this.widthFactorAt(s, 1)));
    if (radii.length > END_CAP_SAMPLE_HISTORY) radii.shift();
  }

  /** end-cap-du-brush (2026-12-25, UAT #5): the footprint radius() a queued
   *  sample would stamp with — radius() reads the stroke's sizePr for the
   *  dynamic-size channel, so pin the sample's own (q.p ≥ 0) and restore it.
   *  Pure: the stroke's state is handed back untouched. */
  private tailSampleRadius(s: Stroke, q: Sample): number {
    const sizePr = s.sizePr;
    try {
      // the real-sample gate, same value the queue sites store (kept off the
      // `s.sizePr = q.p >= 0` literal so solidTuning's two-site pin counts only
      // the two queue sites)
      const samplePr = q.p >= 0 ? clamp(q.p, 0, 1) : 0;
      s.sizePr = samplePr;
      return this.radius(s.tool, this.pressureOf(s, q.p), s.speed, q.w);
    } finally {
      s.sizePr = sizePr;
    }
  }

  /** end-cap-du-brush (2026-12-25, UAT #5): is this queued non-first sample
   *  an END-CAP TAIL sample? True when its would-be footprint radius falls
   *  below BRISTLE_END_CAP_FULL_FRAC of the body radius (the maximum of the
   *  processed-radius history s.endRadii). No history or no positive body
   *  radius reads false — the very first sample always passes through. */
  private holdTailSample(s: Stroke, q: Sample): boolean {
    const radii = s.endRadii;
    if (!radii || radii.length === 0) return false;
    let rBody = 0;
    for (const r of radii) if (r > rBody) rBody = r;
    if (!(rBody > 0)) return false;
    return this.tailSampleRadius(s, q) < rBody * BRISTLE_END_CAP_FULL_FRAC;
  }

  /** end-cap-du-brush (2026-12-25, UAT #5): replay the held end-cap tail
   *  through the ordinary per-sample path (advanceSample), in order, each
   *  sample with its own timestamps. `pinToBody` false — recovery or the
   *  tail budget exhausted: the samples replay exactly as they would have
   *  been processed on arrival (own pressures). `pinToBody` true — the
   *  stroke is ENDING: every pen sample's pressure is pinned to the anchor
   *  pressure (s.pr, the last processed body pressure) so the tail paints
   *  at the body's own width along the recorded tail geometry, and the
   *  shipped ending block caps it like the stroke's start. */
  private flushTailSamples(s: Stroke, pinToBody: boolean): void {
    const tail = s.tailSamples;
    if (!tail || tail.length === 0) return;
    s.tailSamples = [];
    const anchorP = s.pr;
    for (const q of tail) {
      const sample = pinToBody && q.p >= 0 ? { ...q, p: clamp(anchorP, 0, 1) } : q;
      this.advanceSample(s, sample);
    }
  }

  /**
   * quick 261209-q4m: the stroke's stable heading state, created on demand so
   * a hand-built stroke (tests, a legacy replay literal) can never dereference
   * undefined — one source, the tip frame and the cursor ring share the law.
   */
  private stableTipHeading(s: Stroke): TravelHeadingState {
    let heading = s.tipHeading;
    if (!heading) {
      heading = { angle: Number.NaN, accX: 0, accY: 0 };
      s.tipHeading = heading;
    }
    if (!Number.isFinite(s.tipStableCurvature)) s.tipStableCurvature = 0;
    return heading;
  }

  /** quick 261211: the stroke's held-dab queue, created on demand (a
   *  hand-built stroke or a scripted literal never allocates one). */
  private heldDabsOf(s: Stroke): HeldDab[] {
    let queue = s.heldDabs;
    if (!queue) {
      queue = [];
      s.heldDabs = queue;
    }
    return queue;
  }

  /** quick 261211: hold one trace-tail dab for the next path points. */
  private queueHeldDab(
    s: Stroke,
    x: number, y: number, pr: number, vx: number, vy: number,
    widthFactor: number, colorFraction: number, amountScale: number,
    holdArc: number,
  ): void {
    // v3/v6: snapshot the FRAME this dab would stamp with in place — the
    // trace just set it (`setTipFrame`); the NaN mirror keeps a hand-built
    // stroke safe the same way `eachDab`'s fallback does. Both the angle and
    // the curvature ride the snapshot (v6.1): a rolled flush re-applies the
    // law's own read at the dab's position, so the delay changes timing only.
    const heading = this.stableTipHeading(s);
    let frameAngle = heading.angle;
    if (!Number.isFinite(frameAngle)) {
      frameAngle = Math.atan2(s.dy, s.dx);
      heading.angle = frameAngle;
      s.tipStableCurvature = 0;
    }
    const frameK = s.tipStableCurvature;
    this.heldDabsOf(s).push({
      x, y, pr, vx, vy, widthFactor, colorFraction, amountScale,
      travelled: s.travelled,
      speed: s.speed,
      sizePr: s.sizePr,
      replaceDrive: s.replaceDrive,
      dx: s.dx,
      dy: s.dy,
      azimuth: s.azimuth,
      tiltX: s.tiltX,
      tiltY: s.tiltY,
      pigFrom: s.pigFrom,
      pigTo: s.pigTo,
      frameAngle,
      frameK,
      holdArc,
    });
  }

  /**
   * quick 261211 (tip-fan-apex-returns, artist decision 2026-12-11): stamp
   * held tail dabs, in held order, from their queue-time snapshots.
   *
   * `'rolled'` (every holding trace start) stamps only the prefix whose own
   * footprint of travel has elapsed. `'all'` (rest, stroke end, the end-cap
   * trace, any non-holding trace) stamps whatever remains. Either way each
   * dab keeps ITS queue-time FRAME — angle and curvature — so a quiet path
   * never snaps its rotation and the delay alone changes nothing the one
   * heading law read at that dab's position (v6.1; the v6 flush-time
   * curvature read was probe-disproven on the artist's S-wave). `'corner'`
   * is the one anticipation, committed IN PLACE (2026-12-11 resume session):
   * it rewrites the whole pending queue to the crossing the law just wrote
   * and seals it, but stamps NOTHING. The committed dabs then drain at the
   * ordinary rolled cadence: exactly the dabs the one-tick burst used to
   * stamp, so the settled assignment is unchanged (probe: pigment
   * byte-identical to the burst over the size matrix, <= 17-texel drift on
   * two configs), while the pipeline never empties — the burst froze the
   * stroke for a footprint of travel after every saturated corner (probe:
   * 65/82 stamp-less ticks with 5-10-tick freeze runs; commit 35/82,
   * priming and end only — the artist's curve slowdown) and stamped the
   * whole swept arc in one tick (3-17 dabs; the commit spreads them over
   * their rolled ages, 2-4 per tick).
   *
   * MITER (2026-12-11, artist UAT v6.2): the crossing is distributed over
   * the sealed queue instead of flattened onto every dab. Each unsealed dab
   * takes its share of the turn by queue position — the oldest pending dab
   * keeps its own queue-time angle (w = 0), the newest takes the crossing
   * angle the law just wrote (w = 1), and every dab between them takes the
   * shortest-arc interpolation — while the curvature is the crossing's own
   * saturated clamp on all of them, so the span law's foreshortening (the
   * fan protection) is exactly the shipped commit's. One crossing frame
   * flattened onto the whole footprint turned the union of
   * identical-orientation chips into a rectangular block at very large
   * brushes (the chip's hard edges exposed along the elbow); the mitered
   * union reads as a swept brush turn (probe: 0 beyond-band ink at sizes
   * 40-250, the block gone at 60-degree bends, cadence and lag identical
   * tick for tick). A sealed dab is never rewritten by a later crossing; it
   * stamps as the FIRST crossing sealed it. The scripted feed never holds.
   */
  private flushHeldDabs(s: Stroke, mode: 'rolled' | 'all' | 'corner' = 'rolled'): void {
    const queue = s.heldDabs;
    if (!queue || queue.length === 0) return;
    if (mode === 'corner') {
      const heading = this.stableTipHeading(s);
      let cornerAngle = heading.angle;
      if (!Number.isFinite(cornerAngle)) {
        cornerAngle = Math.atan2(s.dy, s.dx);
        heading.angle = cornerAngle;
        s.tipStableCurvature = 0;
      }
      const cornerK = s.tipStableCurvature;
      const last = queue.length - 1;
      for (let i = 0; i < queue.length; i++) {
        const dab = queue[i]!;
        if (dab.sealed) continue;
        // MITER: distribute the turn by queue position — the oldest pending
        // dab keeps its own queue-time angle, the newest takes the crossing
        // angle, and every dab between them takes the shortest-arc share.
        // Curvature is the crossing's saturated clamp on all of them, so the
        // span law's fan protection is unchanged.
        let delta = cornerAngle - dab.frameAngle;
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));
        const w = last === 0 ? 1 : i / last;
        dab.frameAngle += delta * w;
        dab.frameK = cornerK;
        dab.sealed = true;
      }
      return;
    }
    let count = queue.length;
    if (mode === 'rolled') {
      count = 0;
      while (count < queue.length && s.travelled - queue[count]!.travelled >= queue[count]!.holdArc) {
        count++;
      }
      if (count === 0) return;
    }
    const batch = queue.splice(0, count);
    const travelled = s.travelled, speed = s.speed, sizePr = s.sizePr, replaceDrive = s.replaceDrive;
    const dx = s.dx, dy = s.dy, azimuth = s.azimuth;
    const tiltX = s.tiltX, tiltY = s.tiltY;
    const pigFrom = s.pigFrom, pigTo = s.pigTo;
    try {
      for (const dab of batch) {
        s.travelled = dab.travelled;
        s.speed = dab.speed;
        s.sizePr = dab.sizePr;
        s.replaceDrive = dab.replaceDrive;
        s.dx = dab.dx;
        s.dy = dab.dy;
        s.azimuth = dab.azimuth;
        s.tiltX = dab.tiltX;
        s.tiltY = dab.tiltY;
        s.pigFrom = dab.pigFrom;
        s.pigTo = dab.pigTo;
        this.tipStrokeAngle = dab.frameAngle;
        // v6.1 (probe-disproven v6): a rolled/rest flush re-applies the law's
        // read at the dab's own position — and a corner-committed dab already
        // carries the crossing frame here (sealed at the crossing), so the
        // delay alone never changes the frame. The v6 flush-time read spread
        // the apex's turn onto trailing-angle dabs and multiplied the
        // artist's S-wave fan (probe s12: beyond-band pixels 52 -> 191).
        this.tipCurvature = dab.frameK;
        // v6.4 (the artist's direction): ONLY the dabs the corner seal
        // adopted carry the tip-fade dose — their chip's hard along-ends
        // dissolve into a noisy taper, aimed exactly at the wedge the seam
        // exposes. A rolled-off dab keeps the shipped surface bytes.
        this.tipCornerFade = dab.sealed ? 1 : 0;
        this.tipFrameExact = true;
        this.stampScripted(s, dab.x, dab.y, dab.pr, dab.vx, dab.vy, 1, 0, dab.widthFactor, dab.colorFraction, dab.amountScale);
      }
    } finally {
      s.travelled = travelled;
      s.speed = speed;
      s.sizePr = sizePr;
      s.replaceDrive = replaceDrive;
      s.dx = dx;
      s.dy = dy;
      s.azimuth = azimuth;
      s.tiltX = tiltX;
      s.tiltY = tiltY;
      s.pigFrom = pigFrom;
      s.pigTo = pigTo;
      const heading = this.stableTipHeading(s);
      if (!Number.isFinite(heading.angle)) {
        heading.angle = Math.atan2(s.dy, s.dx);
        s.tipStableCurvature = 0;
      }
      this.tipStrokeAngle = heading.angle;
      this.tipCurvature = s.tipStableCurvature;
      this.tipCornerFade = 0;
      this.tipFrameExact = false;
    }
  }

  /**
   * Lay dabs along the quadratic from the stroke's end (s.x, s.y) through control (qx, qy)
   * to (ex, ey), every `spacing` of arc length so deposits don't depend on event rate.
   * Pressure ramps from s.pr to `pr`; direction follows the curve's tangent.
   */
  private trace(s: Stroke, qx: number, qy: number, ex: number, ey: number, pr: number, vx: number, vy: number) {
    const aspect = this.dw / this.dh;
    // 261121-w5n: the SAME predicate processInput uses for the no-dwell law —
    // the dab floor below is scoped to it, so no third predicate is invented.
    const bristleStroke = (s.tool === 'brush' || s.tool === 'blender' || s.tool === 'photoPrint') && isBristleResponse(this.brush);
    // quick 261213-tpo: ONE surface consultation for both trace gates — the
    // stamp-mode gate below and the look-ahead hold gate share the routing
    // predicate (the `surfaceStroke` precedent of the gather path), so the
    // closed surface-site count pinned in solidMarker.test.ts stays at seven.
    const surfaceStroke = bristleStroke && isSurfaceBristleResponse(this.brush);
    // quick 261213-tpo: STAMP MODE (tipOffset 0) — the stroke's ONE dab is the
    // first-contact impression processInput already stamped; every later dab
    // is suppressed below while the path (carry, travelled, x/y, heading)
    // advances normally, so the record, the heading law and the replay see the
    // full stroke and a replay stamps exactly once.
    const stampMode = surfaceStroke && (this.brush.tipOffset ?? 1) === 0;
    // quick 261211 (tip-fan-apex-returns): the look-ahead stamp buffer's
    // scope — a LIVE pointer stroke on a surface gather tip. The span law
    // covers BOTH arms of that gather (v6: the recurrence's failing strokes
    // were an imported chip on the non-study arm), so every surface-response
    // brush with a bound chip foreshortens and every one anticipates. Never
    // the scripted feed (recorded replay and the bake stay byte-identical),
    // never the end-cap trace (nothing follows it, so holding there would
    // only risk an unpainted tail). A bare surface response samples no chip
    // and Pen 1B sits outside the surface routing — neither has a span to
    // anticipate, so neither holds. quick 261213-tpo: a stamp-mode stroke
    // never holds either — there is no second dab to anticipate.
    const holdTail = surfaceStroke
      && typeof s.pointerId === 'number'
      && s.pointerId !== SCRIPT_POINTER
      && this.brush.textureId != null
      && !this.bristleEndCap
      // end-cap-du-brush: an ending tick never holds — the held tail flushes
      // plain and the catch-up dabs stamp immediately as body, ahead of the
      // end-cap taper.
      && !s.ending
      && !stampMode;
    // v6.4: only a live surface stroke can ever seal a corner, so only it
    // needs the corner gather permutation. Warming it HERE (trace start,
    // before any dab of this trace) places the one-time compile at stroke
    // start — the same moment the shipped surface set compiles — and keeps
    // the scripted feed from ever compiling or selecting the corner bytes.
    // quick 261213-tpo: an offset stroke warms ITS corner permutation — the
    // shipped corner set can never be selected while the offset is in force.
    if (holdTail) {
      if ((this.brush.tipOffset ?? 1) !== 1) this.warmOffsetCornerSurfaceGather();
      else this.warmCornerSurfaceGather();
    }
    const x0 = s.x, y0 = s.y, pr0 = s.pr;
    const approx = Math.hypot((qx - x0) * aspect, qy - y0) + Math.hypot((ex - qx) * aspect, ey - qy);
    if (approx < 1e-7) return;
    // quick 261209-q4m: the stable heading law (tipHeading.ts). A segment that
    // travelled less than the minimum window is MICRO: it feeds its NET
    // displacement into the accumulator ONCE, and its stamps hold the last
    // stable angle and curvature — in-place tremor adds path but no chord, so
    // the frame cannot fan. A trusted segment (travelled >= the window) keeps
    // the analytic per-stamp frame, so fast and accelerated strokes are
    // unchanged; its tangent norm is floored at half the window and its
    // curvature clamped, so no segment can spike the turning rate.
    const heading = this.stableTipHeading(s);
    const rGate = this.radius(s.tool, Math.max(pr0, pr), s.speed, this.widthFactorAt(s, 1));
    const minTravel = tipHeadingMinTravel(rGate, this.dh);
    const curvatureLimit = TIP_CURVATURE_MAX_RADII / rGate;
    const trusted = minTravel > 0 && approx >= minTravel;
    // quick 261211 v3: the crossing that SATURATES the one law's curvature
    // clamp is the corner the held footprint belongs to — |turned| >=
    // curvatureLimit * chord is exactly the clamp binding, a law-derived
    // condition, never a new tunable. Gentle turns never adopt.
    let cornerCross = false;
    if (!trusted) {
      const previousAngle = heading.angle;
      const chord = advanceTravelHeading(heading, (ex - x0) * aspect, ey - y0, minTravel);
      if (chord > 0) {
        let turned = 0;
        if (Number.isFinite(previousAngle)) {
          turned = heading.angle - previousAngle;
          turned = Math.atan2(Math.sin(turned), Math.cos(turned));
          cornerCross = Math.abs(turned) >= curvatureLimit * chord;
        }
        s.tipStableCurvature = clamp(turned / chord, -curvatureLimit, curvatureLimit);
      }
    } else if (holdTail && s.heldDabs && s.heldDabs.length > 0) {
      // quick 261211 v5: the trusted regime's corner — the SAME gate
      // (|turned| >= clamp * chord, one law, no new tunable) on this trace's
      // NET chord, the fast analogue of the micro window's crossing angle.
      // A trusted stamp's analytic frame is exact for its own trace, which is
      // precisely why a straight-leg dab can never adopt a corner on its own;
      // this trace-level write exists only for the corner flush below.
      const previousAngle = heading.angle;
      const chord = Math.hypot((ex - x0) * aspect, ey - y0);
      if (chord > 0 && Number.isFinite(previousAngle)) {
        const cornerHeading = Math.atan2(ey - y0, (ex - x0) * aspect);
        let turned = cornerHeading - previousAngle;
        turned = Math.atan2(Math.sin(turned), Math.cos(turned));
        if (Math.abs(turned) >= curvatureLimit * chord) {
          cornerCross = true;
          heading.angle = cornerHeading;
          heading.accX = 0;
          heading.accY = 0;
          s.tipStableCurvature = clamp(turned / chord, -curvatureLimit, curvatureLimit);
        }
      }
    }
    // quick 261203-h8x: the exact tip frame for this segment's stamps — the
    // quadratic's analytic tangent and signed curvature (aspect-corrected
    // space). No extra draws: it replaces the lagging finite difference on
    // accelerated curves and keeps the big-brush edge lanes in step.
    const setTipFrame = (u: number) => {
      if (trusted) {
        const ox = qx - x0, oy = qy - y0;
        const ix = ex - qx, iy = ey - qy;
        const dxu = 2 * (1 - u) * ox + 2 * u * ix;
        const dyu = 2 * (1 - u) * oy + 2 * u * iy;
        const X = dxu * aspect, Y = dyu;
        const d2x = 2 * (ix - ox) * aspect, d2y = 2 * (iy - oy);
        const denom = Math.max(Math.pow(X * X + Y * Y, 1.5), Math.pow(minTravel / 2, 3));
        heading.angle = Math.atan2(Y, X);
        const kappa = denom > 1e-12 ? (X * d2y - Y * d2x) / denom : 0;
        s.tipStableCurvature = clamp(kappa, -curvatureLimit, curvatureLimit);
        heading.accX = 0;
        heading.accY = 0;
      } else if (!Number.isFinite(heading.angle)) {
        // The window has not spoken yet: adopt the stroke's smoothed
        // direction (the pre-window frame) rather than an undefined angle.
        heading.angle = Math.atan2(s.dy, s.dx);
        s.tipStableCurvature = 0;
      }
      this.tipStrokeAngle = heading.angle;
      this.tipCurvature = s.tipStableCurvature;
      this.tipFrameExact = true;
    };
    // quick 261211 (tip-fan-apex-returns): settle the previous traces' held
    // tail NOW — after this segment's heading update, before this segment's
    // own dabs. A clamp-saturating crossing COMMITS the whole held footprint
    // to the crossing frame the law just wrote (the anticipation, one heading
    // law, no second curvature source; the committed dabs drain at the
    // rolled cadence, so the stroke never freezes behind the corner);
    // otherwise only the rolled-off prefix stamps — each with its own
    // queue-time frame (quiet identity on straights, the span foreshortening
    // ahead of a bend). A trace that does not hold stamps everything, in
    // order.
    if (s.heldDabs && s.heldDabs.length > 0) {
      if (!holdTail) this.flushHeldDabs(s, 'all');
      else if (cornerCross) this.flushHeldDabs(s, 'corner');
      else this.flushHeldDabs(s);
    }
    // 61-04: the width factor ramps from the previous sample's factor to this
    // one's across the segment; spacing derives from the radius it scales, so
    // a wider stroke keeps the same wash density instead of streaking.
    const fine = this.radius(s.tool, Math.max(pr0, pr), s.speed, this.widthFactorAt(s, 1)) * this.spacingFrac(s.tool);
    const n = clamp(Math.ceil(approx / Math.max(fine, 1e-5)), 1, 48);
    let px = x0, py = y0;
    for (let i = 1; i <= n; i++) {
      const u = i / n, w = 1 - u;
      const cx = w * w * x0 + 2 * w * u * qx + u * u * ex;
      const cy = w * w * y0 + 2 * w * u * qy + u * u * ey;
      const dx = (cx - px) * aspect, dy = cy - py;
      const len = Math.hypot(dx, dy);
      const p = pr0 + (pr - pr0) * u;
      const widthAt = this.widthFactorAt(s, u);
      if (len > 1e-5) {
        // direction smoothing scaled by distance, so a jittery stylus doesn't spin a flat brush
        const kd = 1 - Math.exp(-len / (this.radius(s.tool, p, s.speed, widthAt) * 1.5 + 1e-4));
        s.dx += (dx / len - s.dx) * kd; s.dy += (dy / len - s.dy) * kd;
        const m = Math.hypot(s.dx, s.dy) || 1;
        s.dx /= m; s.dy /= m;
        this.lastDir = [s.dx, s.dy];
      }
      const rDab = this.radius(s.tool, p, s.speed, widthAt);
      const spacing0 = rDab * this.spacingFrac(s.tool);
      // 261121-w5n (the artist: "the acrylic small-brush is very slow below
      // ~30 px"): a bristle response's dab spacing floors at ONE DEVICE PIXEL.
      // The render targets are allocated at exactly `dw x dh`, so the document
      // grid IS the device grid; below this floor a small tip emits several
      // dabs per pixel and every acrylic dab costs ~9 draws. The floored dab's
      // ink is multiplied by the SAME ratio (`amountScale`) — the mirror of
      // the supersampling law above, which divides spacing and amount by the
      // same factor — so the wash per distance is unchanged. Where the floor
      // does not bind, `spacing === spacing0` and `amountScale === 1`: nothing
      // is recomputed and `stamp` skips the multiply, so the output is
      // bit-identical by construction (`Math.max` would give the same float;
      // the branch keeps `amountScale` provably 1 rather than a quotient that
      // happens to equal 1). Scoped to the SAME predicate processInput uses —
      // watercolor, pen, lift and every non-bristle brush keep their law.
      let spacing = spacing0;
      let amountScale = 1;
      if (bristleStroke) {
        const floorPx = 1 / this.dh;
        if (spacing0 > 0 && spacing0 < floorPx) {
          spacing = floorPx;
          amountScale = floorPx / spacing0;
        }
      }
      let pos = 0;
      while (len - pos >= spacing - s.carry) {
        const step = spacing - s.carry;
        if (!(step > 0)) {
          // A pressure/width drop can shrink the spacing under the carried arc
          // length. The shipped loop then steps BACKWARDS and stamps outside
          // the segment, and at a zero spacing it never advances at all — the
          // hang this quick closes. Spend the carry as ONE catch-up dab at
          // this segment's start (bounded: at most one per subdivision, n ≤ 48
          // per trace, so a width drop can never pile ink or spin) and resume
          // from a clean carry. A degenerate (non-positive) spacing has no dab
          // distance at all: end this segment's loop. The negated-positive
          // form also rejects NaN.
          if (!(spacing > 0)) break;
          setTipFrame((i - 1) / n);
          const catchUpWidth = this.widthFactorAt(s, (i - 1) / n);
          const catchUpRadius = this.radius(s.tool, p, s.speed, catchUpWidth);
          if (holdTail && approx * (1 - (i - 1) / n) <= catchUpRadius) {
            this.queueHeldDab(s, px, py, p, vx, vy, catchUpWidth, (i - 1) / n, amountScale, catchUpRadius);
          } else if (!stampMode) {
            this.stampScripted(s, px, py, p, vx, vy, 1, 0, catchUpWidth, (i - 1) / n, amountScale);
          }
          this.tipFrameExact = false;
          s.carry = 0;
          continue;
        }
        pos += step;
        s.carry = 0;
        const t = pos / len;
        const fraction = (i - 1 + t) / n;
        setTipFrame(fraction);
        const dabX = px + (cx - px) * t;
        const dabY = py + (cy - py) * t;
        const dabWidth = this.widthFactorAt(s, fraction);
        // quick 261211: a dab inside the trace's last footprint is held for
        // the next path points — the approaching dabs are the ones the corner
        // fan is composited from, and they stamp once the turn is known. The
        // hold spans BOTH window regimes: a trusted dab's analytic frame is
        // exact for its own trace, but at a corner that exactness is the fan
        // (a straight-leg chip); only a queued dab can adopt the turn. The
        // queue replays its frame unchanged otherwise (quiet identity).
        if (holdTail && approx * (1 - fraction) <= rDab) {
          this.queueHeldDab(s, dabX, dabY, p, vx, vy, dabWidth, fraction, amountScale, rDab);
        } else if (!stampMode) {
          this.stampScripted(s, dabX, dabY, p, vx, vy, 1, 0, dabWidth, fraction, amountScale);
        }
        this.tipFrameExact = false;
      }
      s.carry += len - pos;
      s.travelled += len;
      px = cx; py = cy;
    }
    s.x = ex; s.y = ey; s.pr = pr;
  }

  /**
   * 2026-11-20 (the artist's large-brush steps; "samples should be
   * proportional to the size of the brush, to not slow down normal size
   * brush"): the brush's dab chain is supersampled with its canonical Size —
   * the 3D motion-supersampling law — through the artist's explicit table
   * (BRISTLE_SAMPLE_TABLE: 1x up to Size 50, 2x at 100, 4x at 200, 8x at
   * 240, 16x at 300, 30x at 340, a 50x step above). Sizes ≤50 pay nothing;
   * the per-dab ink divides by the same factor in `stamp`, so the wash per
   * distance is unchanged.
   */
  private samplingScale(): number {
    return bristleSampleScale(engineScaleToSize(this.params.size));
  }

  /** Dab spacing as a fraction of the footprint radius. */
  private spacingFrac(tool: Tool) {
    const b = this.brush;
    // flat tips need tighter spacing: the footprint is thin across one axis
    const frac = tool === 'brush' || tool === 'water' || tool === 'blender' || tool === 'photoPrint' ? b.spacing * Math.sqrt(b.aspect) : 0.5;
    return tool === 'brush' || tool === 'blender' || tool === 'photoPrint' ? frac / this.samplingScale() : frac;
  }

  /** One dab of the current tool. `moving` = 0 with `dt` set means a dwell. */
  private stamp(s: Stroke, x: number, y: number, pr: number, vx: number, vy: number, moving: number, dt = 0, widthFactor = 1, amountScale = 1) {
    const P = this.params;
    // 261222-vo7: the dab's recorded sample tilt feeds the ridge's tilt asymmetry
    // through bindGather's uTiltAcross (snapshotted once per stamped dab).
    this.dabTiltX = s.tiltX;
    this.dabTiltY = s.tiltY;
    // 261226-qeu: the dab's tool snapshot — beginBristles, carrierPass,
    // bindGather, bristleInk and the gather consumers read it.
    this.dabBlend = s.tool === 'blender';
    this.dabPhotoPrint = s.tool === 'photoPrint';
    // quick 261228-jgk: the print alpha's authored-pressure weight (pr is the
    // per-sample pressure: the real pen pressure, or the shipped simPressure
    // for mouse/touch — pressureOf(s, q.p)). Non-finite fails closed to 0.
    this.dabPhotoPrintPress = Number.isFinite(pr) ? Math.min(1, Math.max(0, pr)) : 0;
    let r = this.radius(s.tool, pr, s.speed, widthFactor);
    const dwell = moving ? 1 : dt * 8;
    switch (s.tool) {
      // 261226-qeu: the Blend stroke is the Medium surface-bristle stroke with
      // palette pigment suppressed — the label falls through into the brush case.
      // quick 261228-fmr: the photo-print stroke is the reveal law's Medium
      // stroke — the photo-base pixel through the tip shape, pressure-scaled
      // alpha and relief; the print guard below discards it when no photo base.
      case 'photoPrint':
      case 'blender':
      case 'brush': {
        const blend = s.tool === 'blender';
        // quick 261228-moi: the reveal admits the Watercolor group beside the
        // 8 Medium surface responses; no photo base → nothing for every
        // response. quick 261230-suy: Pen 1B joins — the reveal admits the 9
        // Medium bristle responses (8 surface + Pen 1B) beside the 11
        // watercolor responses; Pen 1B runs the NEUTRAL print gather selected
        // in gatherProgram's non-surface branch (the surface permutations
        // stay the 8 surface responses).
        if (this.dabPhotoPrint && ((!isBristleResponse(this.brush) && brushGroupOf(this.brush) !== 'watercolor') || !this.photoPrintBound())) break;
        // 261226-qeu: a Blend dab only runs for a surface-bristle response with
        // blendStrength > 0 on a woken sheet (hasPaint || wetPeak > 0).
        // 261227-e2b: a bound photo base (the only base present) also wakes
        // the Blend — the photo placement is its pickup canvas.
        if (blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0 || this.photoBaseBound()))) break;
        // 67-02 (PROJ-16, D-12..D-15): a Shift-held stroke DRAWS THE RELIEF
        // DOWN (the negative deposit through reliefFS) and paints nothing.
        // The branch is the case's FIRST statement, so no brush state is read
        // beyond the active brush and no bristle set is seeded.
        if (s.smoothRelief) {
          // The reversed dab: the normal dab chain below, negated through
          // reliefFS. digAmount carries no cap — the subtraction law clamps at
          // c = 0 by construction, and Emboss 0 yields digAmount 0 (inert: no
          // eachDab, no rng, no touch, no draw).
          const b = this.brush;
          const solidDig = SOLID_RESPONSE_IDS.has(b.id);
          const reservoir = 0.25 + 0.75 * Math.exp(-s.travelled / ((1.5 + 3 * P.water) * b.capacity));
          const dryness = clamp(b.grain + (1 - b.grain) * clamp((0.5 - reservoir) * 2.5, 0, 1) * 0.6, 0, 1);
          const grainThr = 0.74 - 0.45 * pr - 0.05 * P.water;
          const conc = 0.15 * Math.exp(P.load * 2.8) * reservoir * (solidDig ? 1 : 0.4 + 0.6 * pr) * b.load;
          const norm = clamp(Math.sqrt(0.5 / b.tipMean), 0.7, 2.2);
          let amount = conc * Math.min(b.spacing, 1) / 1.8 * norm * dwell / this.samplingScale();
          if (amountScale !== 1) amount *= amountScale;
          const reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr));
          const reliefAmount = solidDig
            ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN * reliefPress
            : P.emboss * amount * RELIEF_GAIN * reliefPress;
          const digAmount = Math.abs(reliefAmount);
          if (digAmount > 0) this.eachDab(s, x, y, r, (dx, dy, dr, angle) => this.reliefDig(dx, dy, dr, angle, digAmount, dryness, grainThr));
          break;
        }
        const b = this.brush;
        // 2026-12-28 UAT round 4: the watercolor photo-print fluid-reveal dab
        // (latched by the normal no-Cmd press; Cmd held is the plain print)
        // pushes wet + velocity (and the watercolor relief dilution) so the
        // sim advects and mixes the photo wash. The plain print and every
        // Medium print stay fluid-free.
        const photoFluid = s.photoFluid && this.dabPhotoPrint && brushGroupOf(b) === 'watercolor';
        // 64-21 (D-27): compute the bristle predicate ONCE from the active
        // brush. A new stroke object always re-seeds the set; the same stroke
        // never re-seeds (dwells and later dabs reuse it). Non-bristle
        // responses take the shipping path with no extra draw, no extra
        // uniform bind and no extra RNG draw — the identity proof.
        const bristle = isBristleResponse(b);
        // Solid Bristle corrective (261206-gjh): the solid response's film is
        // deposited at a fixed reference and is pressure-invariant; Emboss is
        // applied once, in the display. Q2b applied the paint-time row AND the
        // display row (surface ∝ emboss²).
        const solidFilm = SOLID_RESPONSE_IDS.has(b.id);
        if (bristle && this.bristleStroke !== s) {
          this.bristleStroke = s;
          this.beginBristles(r);
        }
        // the brush empties as it travels; a dry brush skips the valleys of the paper
        const reservoir = 0.25 + 0.75 * Math.exp(-s.travelled / ((1.5 + 3 * P.water) * b.capacity));
        const dryness = clamp(b.grain + (1 - b.grain) * clamp((0.5 - reservoir) * 2.5, 0, 1) * 0.6, 0, 1);
        const grainThr = 0.74 - 0.45 * pr - 0.05 * P.water;   // pressing harder reaches into the valleys
        // 261027-gh9f: pressure reaches density much harder than before. At the
        // old 0.6..1.0 band the overlapping dabs saturated the deposit and a
        // light pen looked identical to a hard one.
        // Quick 261206-q3u: Solid Bristle has no pressure dynamics (the study
        // paints one motif), so its concentration is gated to the constant 1 —
        // one stroke at any recorded pressure deposits the same per-dab ink.
        // Every other brush keeps the shipped expression byte-identically.
        const conc = 0.15 * Math.exp(P.load * 2.8) * reservoir * (solidFilm ? 1 : 0.4 + 0.6 * pr) * b.load;
        // spacing / profile integral -> ~conc in the stroke, normalised for sparse tips
        const norm = clamp(Math.sqrt(0.5 / b.tipMean), 0.7, 2.2);
        // The supersampling factor divides the per-dab ink: more, smaller
        // dabs for a big tip, the same wash per distance.
        let amount = conc * Math.min(b.spacing, 1) / 1.8 * norm * dwell / this.samplingScale();
        // 261121-w5n: the one-device-pixel floor's compensation — the mirror
        // of the supersampling law above (which divides spacing and amount by
        // the same factor), so the wash per distance is unchanged where the
        // floor binds. `1` skips the multiply entirely: the inert path is
        // bit-identical to HEAD by construction.
        if (amountScale !== 1) amount *= amountScale;
        // Phase 64 (MED-14, the deposit law): thickness is deposited in
        // proportion to the dab's OWN ink amount, scaled by the stroke's emboss.
        // 0 draws nothing at all — no program bind, no blend change, no draw —
        // so the render and the undo history stay untouched at the neutral
        // default (the bit-identity law).
        // 261222-sdc: pressure drives the thickness through the ONE taper twin
        // (toothGate.reliefTaper): 0 below 0.25, 0.28 at 0.60, 1 at full press.
        //
        // Solid Bristle corrective (261206-gjh): the solid film deposits at a
        // FIXED reference (the engine emboss value at the UI row 2) and is
        // pressure-invariant — the study has no pressure dynamics. Since
        // 261206-q3u the dab amount is itself pressure-free (the conc gate),
        // so the reference is applied directly; the removed factor is exactly
        // the one the old arm divided out, so the film value is preserved
        // algebraically. The live Emboss row scales the surface exactly ONCE,
        // in the display: each stroke writes its own gain into the RGBA16F
        // marker's G lane at paint time (quick 261220-ibm) and its burial
        // thickness into the B lane (261222-fhh Law 1).
        // 261222-vo7 revision (artist UAT 2026-12-23): the ridge pressure
        // split — the base deposit's pressure sensitivity is weaker than the
        // edge's (ridgePress in RIDGE_GLSL, fed the authored stroke pressure
        // through uEdgePress: the gather's uPressure is the contact pressure,
        // which Medium's pressureLink 0 pins at 1). ridgeBasePress is the
        // legacy reliefTaper bit-for-bit at reliefEdge 0 and at/below P_HI;
        // above the 0.60 anchor a ridge-active stroke damps the base by
        // RIDGE_BASE_SPLIT * reliefEdge so the rim contrast stops collapsing
        // at full pressure. The smoothRelief dig keeps reliefTaper (above).
        // 261225-gdd: the pressure→thickness gain wraps the effective base
        // press; ridgeAmount is the pre-gain deposit the edge ridge rides
        // (exempt from the gain). At 0.5 reliefPress === basePress bit-for-bit.
        const basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr);
        const reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress);
        const ridgeAmount = solidFilm
          ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN
          : P.emboss * amount * RELIEF_GAIN * basePress;
        const reliefAmount = solidFilm
          ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN * reliefPress
          : P.emboss * amount * RELIEF_GAIN * reliefPress;
        // quick 261221-fte: the per-dab Replace level = the brush's canonical
        // ceiling × the sample's lightness drive (pen: inverted real pressure,
        // light touch replaces; no-pen pointer: the dedicated speed drive, fast
        // replaces). Zero skips the pre-deposit erode draw entirely, so the
        // neutral path is byte-identical.
        const replace = P.reliefReplace * s.replaceDrive;
        // Phase 64 (MED-19..MED-22, spec 06): Body is ORDER. Before a dab
        // deposits, it erodes the settled pigment and the thickness under its
        // own tip. The amount is D-14's one perceptual curve declared in
        // scattering.ts, lifted by COVER_GAIN for the order pass only — the
        // scattering deposit keeps the un-gained curve, so the delivered
        // colours do not move; 0 is inert by construction, so the neutral gate
        // stays byte-identical.
        const coverAmount = Math.min(1, bodyCurve(P.body) * COVER_GAIN);
        // SPIKE 001: the per-dab coverage density is the MEDIUM's, not the
        // pigment's: `1 - exp(-density * mask)` composes across overlapping
        // dabs to the union of the paint film, so a near-white pigment covers
        // as fully as a black one. Body 0 never computes it: the neutral path
        // stays byte-exact.
        const coverDensity = coverAmount > 0 ? COVER_MEDIUM_DENSITY * amount : 0;
        // The thickness keeps the DELIVERED erode law — the un-gained cover
        // amount times RELIEF_ERODE — never the paint opacity. The erode
        // exists to drop the UNDERLAYER's impasto; scaling it with the paint
        // saturates the stroke's own relief away under its overlapping dabs
        // (measured on probe at Body 85: the relief field doubled).
        const coverRelief = coverAmount * RELIEF_ERODE;
        // Post-UAT (GAP-1): on a bristle response Body is NOT an erode at all —
        // it is the paint's opacity, the share of the pixel the deposited film
        // takes over. The deposit lerps the canvas toward the carried colour at
        // the gather's coverage (see bristleInk); this target is what the layer
        // alpha converges to, so it can never run ahead of the paint. Linear on
        // purpose: acrylic (Body 85) must read opaque, and the sixth power stays
        // the non-bristle order curve. The floor keeps Body 0 (the canonical
        // default, and every committed Body-0 gate) depositing paint.
        const bristleBodyAlpha = bristle
          ? BRISTLE_BODY_ALPHA_FLOOR + (1 - BRISTLE_BODY_ALPHA_FLOOR) * clamp(P.body, 0, 1)
          : 0;
        // Spike 004: the bristle carrier and gather read the reference's
        // brush CONTACT pressure (speed- and attack-shaped), not the pointer's
        // — the authored pr still owns the footprint, radius and wet passes.
        // 261121-umu: a response's pressure link decides how much authored
        // pressure reaches the gate; 2026-11-21 its speed link does the same
        // for the hand speed (the acrylic family ignores it: Dry alone owns
        // whether the paint runs out). Absent fields read as the shipped 1.
        const contactPr = bristle
          ? bristleContactPressure(clamp(pr, 0, 1), s.speed, s.travelled * this.dh, this.dh, b.pressureLink ?? 1, b.speedLink ?? 1)
          : pr;
        // 261226-qeu: a Blend stroke adds no water (the wet arms stay gated > 0).
        const wet = blend ? 0 : (0.25 + 0.75 * P.water) * (0.7 + 0.3 * pr) * b.water * (0.4 + 0.6 * reservoir);
        // 261229-fu7: the deposit coefficient rows (c, c0, c1) moved inside the
        // per-tip loop below — each projected tip may carry its own photo pigment.
        if (coverAmount > 0 || bristle) {
          // Ordering hazard (spec 06): the cover pass runs BEFORE brushInk, so
          // the deposit's own touch() comes too late to restore a relief this
          // pass already eroded. These two protections are the ONLY undo
          // coverage the eroded region gets: they are taken ONCE per stamp,
          // before the first cover draw, on a rect that covers every dab
          // eachDab can produce — the dab radius grown by the largest size
          // jitter and the largest scatter displacement, with the extent the
          // cover draw itself uses. A bristle response reaches `fixed` too
          // (the settled half of the canvas lerp in `bristleInk`), so it
          // takes the same protection.
          // 261229-fu7: the projected-dab spread reach joins the protection
          // rect (zero when the bag is absent — the neutral path keeps the
          // exact pre-change rect). quick 261230-jsj: the reach grows for ANY
          // bag-carrying stroke — the non-bristle (watercolor) cover pass runs
          // per tip too.
          const coverRect = this.stampRect(x, y, r * (1 + b.sizeJitter + b.scatter + (b.photoTips !== undefined ? b.photoTips.spread : 0)), this.dw, this.dh, 2);
          this.touch(coverRect);
          // 261028-k03 D1 / MED-22: the settled pool is saved the same way
          // lift() saves it — the cover pass (and the bristle lerp) is the
          // second (and only other) path that reaches dry, settled pigment.
          const m = PROTECT_MARGIN;
          this.protectHistory(1, { x0: Math.max(0, coverRect.x0 - m), y0: Math.max(0, coverRect.y0 - m), x1: Math.min(this.dw, coverRect.x1 + m), y1: Math.min(this.dh, coverRect.y1 + m) }, this.fixed.views);
        }
        this.eachDab(s, x, y, r, (dx, dy, dr, angle) => {
          const { gl, g } = this;
          // 64-21 (SPIKE 002): the carrier samples the canvas under this dab
          // and updates the reservoirs BEFORE the dab deposits, so it never
          // picks up its own output. It writes only the reservoir pair — no
          // document target — so the displayed render is unchanged.
          // 64-23: `bristleTravel` runs ONCE per dab and its cumulative
          // `alongPx` feeds the carrier's contact noise AND the gather's
          // streak/landing uniforms — calling it twice would double-count the
          // path distance.
          // 261229-fu7: the prelude stays ONCE per dab (never per tip) — the
          // tip list below shares this dab's travel record.
          let alongPx = 0;
          let travel = 0;
          let travelPx = 0;
          if (bristle) {
            const t = this.bristleTravel(dx, dy, dr);
            alongPx = t.alongPx;
            travel = t.travel;
            travelPx = t.travelPx;
            // quick 261213-tpo (UAT follow-up rev 3): the offset DAB
            // SCHEDULE — one whole-footprint impression per `tipOffset`
            // document px of travel. A dab inside the dry remainder paints
            // nothing, carrier included (the reservoir must not sample a dab
            // that leaves no mark); the gather itself only stamps the whole
            // tip, so the spacing lives here, not in the shader.
            if (!this.tipOffsetDabAllowed(s, t.travelPx)) return;
          }
          // 261229-fu7: the projected dab — the tip list. A bag-absent brush
          // emits the shipped single tip with ZERO rng draws (the neutral
          // path stays byte-identical); a photo-tips brush scatters `count`
          // full Medium tips inside the ISOTROPIC spread x dr disc around the
          // dab centre (artist ruling 2026-12-29: disc, no fan bias). The
          // full-circle draw is rotation-invariant, so `frame` (pen-tilt
          // azimuth when reported, the stable stroke heading otherwise) is
          // the draw's reference only and never shapes the scatter. Three
          // seeded draws per tip: angle, radius, radius-size — never bigger
          // than dr.
          // 261229-m9x: optional rotation/opacity jitter — the extra seeded
          // values are drawn ONLY when the field is present (presence gate,
          // fixed order rotation then opacity), so a 3-field bag keeps the
          // exact fu7 draw order; a present 0 still consumes its draw.
          // 2026-12-29 orb-2: a Cmd print press on the spray brush is a
          // photoPrint stroke — the print uses the ONE neutral tip (no scatter,
          // no seeded draws), the same path a record without the bag replays.
          // quick 261230-suy: the ONE neutral tip is the spray Cmd print only
          // (s.sprayCmdPrint) — a reveal+dab print stroke scatters like a
          // brush stroke.
          const tips: { x: number; y: number; r: number; angle: number; bodyAlpha: number; depositScale?: number }[] = [];
          if (b.photoTips === undefined || (this.dabPhotoPrint && s.sprayCmdPrint)) {
            tips.push({ x: dx, y: dy, r: dr, angle, bodyAlpha: bristleBodyAlpha });
          } else {
            const photoTips = b.photoTips;
            const frame = s.azimuth ?? this.tipStrokeAngle;
            const aspect = this.dw / this.dh;
            for (let k = 0; k < photoTips.count; k++) {
              const a = frame + this.rng() * Math.PI * 2;
              const m = Math.sqrt(this.rng()) * photoTips.spread * dr;
              const tr = dr * (1 - photoTips.sizeJitter * this.rng());
              const rotU = photoTips.rotationJitter !== undefined ? this.rng() : 0;
              const opU = photoTips.opacityJitter !== undefined ? this.rng() : 0;
              const tipAngle = angle + (rotU - 0.5) * Math.PI * 2 * (photoTips.rotationJitter ?? 0);
              const tipBodyAlpha = bristleBodyAlpha * (1 - (photoTips.opacityJitter ?? 0) * opU);
              // quick 261230-jsj: the non-bristle (watercolor) arm deposit
              // scale — the same per-tip alpha; tipBodyAlpha stays the bristle
              // law, byte-identical.
              const tipDepositScale = 1 - (photoTips.opacityJitter ?? 0) * opU;
              tips.push({ x: dx + (Math.cos(a) * m) / aspect, y: dy + Math.sin(a) * m, r: tr, angle: tipAngle, bodyAlpha: tipBodyAlpha, depositScale: tipDepositScale });
            }
          }
          // 261229-fu7 / 261229-m9x: every tip runs the full Medium dab at its
          // own (x, y, r, angle, bodyAlpha) — rotation and opacity jitter
          // ride the tip record, never the shared dab. The tip pigment swaps
          // around the tip's own carrierPass + bristleInk; the try/finally
          // restores the stroke's base pigment (the stampScripted precedent).
          // A null sample keeps the base pigment (never black).
          const basePigment = this.pigment;
          try {
            for (const tip of tips) {
              this.pigment = basePigment;
              const hex =
                b.photoTips !== undefined && !(this.dabPhotoPrint && s.sprayCmdPrint) && this.tipColorSource !== null
                  ? this.tipColorSource(tip.x, tip.y)
                  : null;
              if (hex !== null) this.pigment = this.tipPigmentFor(hex);
              // quick 261230-jsj: the non-bristle arm scales the tip deposit —
              // pigment coefficients and cover density — by depositScale; the
              // bristle arm keeps tipAmount === amount and its bodyAlpha law;
              // the neutral path (no bag / 3-field bag) has scale 1 so
              // everything is byte-identical.
              const tipScale = tip.depositScale ?? 1;
              const tipAmount = bristle ? amount : amount * tipScale;
              const tipCoverDensity = coverDensity * tipScale;
              const c = this.pigment.coeffs;
              const c0 = [c[0] * tipAmount, c[1] * tipAmount, c[2] * tipAmount, c[3] * tipAmount];
              const c1 = [c[4] * tipAmount, c[5] * tipAmount, c[6] * tipAmount, scatteringDeposit(P.body, tipAmount)];
              // 64-21 (SPIKE 002): the carrier samples the canvas under this
              // tip and updates the reservoirs BEFORE the tip deposits, so it
              // never picks up its own output.
              if (bristle) this.carrierPass(tip.x, tip.y, tip.r, tip.angle, travel, travelPx, alongPx, contactPr);
              // spec 06: the cover pass draws here, before this dab's deposit.
              // Post-UAT (GAP-1): a bristle response has NO erode pass at all —
              // Body is the film's opacity inside the one deposit lerp (below), so
              // nothing may dim the underlayer outside the paint that replaces it.
              // Every other response keeps the shipped footprint mask, untouched.
              if (coverAmount > 0 && !bristle) {
                this.coverPass(tip.x, tip.y, tip.r, tip.angle, coverAmount, tipCoverDensity, coverRelief, dryness, grainThr);
              }
              // 261222-fhh Law 2 (direct path): a direct Level stroke copies the
              // pre-dab relief and stroke film over the dab stamp rect BEFORE the
              // ink pass, so the gather's unit 13 (reliefRead) and the unified
              // shader's uReliefRead / uStrokeFilmRead read the pre-dab bytes —
              // never the bytes the ink pass writes (no same-pass feedback loop).
              const levelActive = reliefAmount >= 0 && this.burialOn();
              const directLevel = s.directLevel && levelActive;
              const dabRect = directLevel ? this.stampRect(tip.x, tip.y, tip.r, this.dw, this.dh, 1.6) : null;
              if (dabRect !== null) {
                this.g.blit(this.relief.views[0]!, dabRect.x0, dabRect.y0, this.reliefRead.views[0]!, dabRect.x0, dabRect.y0, dabRect.x1 - dabRect.x0, dabRect.y1 - dabRect.y0);
                this.g.blit(this.strokeFilm.views[0]!, dabRect.x0, dabRect.y0, this.strokeFilmRead.views[0]!, dabRect.x0, dabRect.y0, dabRect.x1 - dabRect.x0, dabRect.y1 - dabRect.y0);
              }
              // SPIKE 001: source-over inside the pigment layer, replacing "erase
              // the underlayer, then deposit". No snapshot, no full-document pass,
              // no cached-base punch callback. Body 0 keeps the additive brushInk
              // path unchanged, so the neutral gate stays byte-identical.
              // Post-UAT (GAP-1): a bristle response deposits the five nearest
              // bristles' CARRIED coefficients through the shared gather as the
              // reference's ONE lerp — `canvas <- mix(canvas, carried, coverage)`
              // in coefficient space — and its layer alpha is the same lerp's
              // weight times Body's opacity, so the film and its paint can never
              // disagree. Every other response keeps the shipped chain, untouched.
              if (bristle) this.bristleInk(tip.x, tip.y, tip.r, tip.angle, tip.bodyAlpha, contactPr, this.dabPhotoPrint ? 0 : c1[3]!, alongPx, this.bristleEndCap, replace);
              else if (coverAmount > 0) this.coverageDeposit(tip.x, tip.y, tip.r, tip.angle, coverAmount, tipCoverDensity, c, c1[3]!, dryness, grainThr);
              else if (this.dabPhotoPrint) this.photoInk(tip.x, tip.y, tip.r, tip.angle, amount, dryness, grainThr);
              else this.brushInk(tip.x, tip.y, tip.r, tip.angle, c0, c1, dryness, grainThr);
              // 64-24 (D-24): the dab records its own touch AFTER depositing and
              // after its one coverage write — the next dab's carrier reads an
              // honest age of the paint it crosses.
              if (bristle) this.bristleTouch(tip.x, tip.y, tip.r, tip.angle);
              // Post-UAT (2026-11-21): a bristle response's thickness follows the
              // gather's REAL coverage, never the solid base footprint — the
              // footprint's boundary lit as a dark/white seam inside the
              // feathered mark at big sizes. Every other response keeps reliefFS,
              // which already IS its pigment stamp's footprint.
              // Quick 261123-hr5 (signed Emboss): above 0 deposits thickness
              // exactly as before; below 0 SUBTRACTS it under the same footprint,
              // so the artist smooths a dry impasto and keeps the paint. Undo
              // rides the dab's own touch above — no new protection site.
              // 261222-fhh Law 2: a Level-active layer stroke (Medium burial with
              // an open layer) skips the layerRelief erode — the merge equalizes
              // the old sheet relief itself (evalBase), so nothing erodes.
              // 261222-fhh Law 2 (direct path): a direct Level stroke draws ONE
              // no-blend MRT pass instead of the historical erode + additive pass —
              // their algebra lives inside dBase / uAmount * a. It sits OUTSIDE the
              // reliefAmount > 0 arm, so a direct dab with reliefAmount === 0
              // (levelActive = reliefAmount >= 0 && burialOn()) still equalizes old
              // relief through dBase with uAmount = 0. Replay/bake parity: the
              // snapshot (beginLevel from scriptBegin), the per-dab copies and this
              // draw all live in the shared stamp path; reliefAmount and replace are
              // computed only here in the stamp and no bake/replay shortcut bypasses
              // the stamp for surface strokes.
              if (directLevel) {
                const p = this.reliefUnifiedProgram();
                p.bind();
                gl.disable(gl.BLEND);
                this.bindGather(p, tip.x, tip.y, tip.r, tip.angle, contactPr, alongPx, this.bristleEndCap);
                // Rebind the three extra samplers AFTER bindGather on units 5/6/7 —
                // this overwrites the gather's uSnapA/uSnapB/uTimes binds, safe
                // because gatherBristle() samples none of them. Never 12 (uBaseB)
                // or 13 (uReliefRead, bound by bindGather to reliefRead while
                // direct).
                gl.uniform1i(p.u.uStrokeFilmRead!, g.bindTex(5, this.strokeFilmRead.tex[0]!));
                gl.uniform1i(p.u.uReliefStart!, g.bindTex(6, this.reliefStart.tex[0]!));
                gl.uniform1i(p.u.uMarker!, g.bindTex(7, this.marker.read.tex[0]!));
                gl.uniform2f(p.u.uDocSize!, this.dw, this.dh);
                gl.uniform1f(p.u.uAmount!, reliefAmount);
                // 261225-gdd: the ridge rides the pre-gain deposit (exempt from the gain).
                gl.uniform1f(p.u.uRidgeAmount!, ridgeAmount);
                gl.uniform1f(p.u.uReplace!, replace);
                // 261222-vo7: the edge-thickness ridge (0 = identity, no rim).
                gl.uniform1f(p.u.uReliefEdge!, P.reliefEdge);
                // 261222-vo7 revision: the ridge pressure curve rides the AUTHORED
                // stroke pressure (uPressure is the contact pressure — pinned at 1
                // for Medium's pressureLink 0).
                gl.uniform1f(p.u.uEdgePress!, clamp(pr, 0, 1));
                gl.uniform1f(p.u.uCoverTarget!, tip.bodyAlpha);
                gl.uniform1f(p.u.uLevelBase!, LEVEL_BASE);
                gl.uniform1f(p.u.uKeepBase!, REPLACE_KEEP_BASE);
                gl.uniform1f(p.u.uLevelRadiusPx!, s.levelRadiusPx);
                gl.uniform1f(p.u.uBurialThick!, burialThickFor(this.brush.id));
                g.draw({ w: this.dw, h: this.dh, fbo: this.unifiedFBO!, tex: [], views: [] }, dabRect!);
                this.directStrokeRect = this.directStrokeRect === null ? dabRect! : union(this.directStrokeRect, dabRect!);
              } else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {
                // quick 261220-owk (progressive Replace): before the dab deposits
                // its own thickness it suppresses the relief under itself through
                // the same gather/brush coverage — c' = c·(1 − λ·a) + a·reliefAmount.
                // The erode draws after the dab's own ink pass protected this rect,
                // so undo needs no new protection site.
                if (replace > 0) {
                  if (!(levelActive && this.layerOpen)) {
                    if (bristle) this.bristleReliefErode(tip.x, tip.y, tip.r, tip.angle, replace, contactPr, alongPx, this.bristleEndCap);
                    else this.reliefErode(tip.x, tip.y, tip.r, tip.angle, replace, dryness, grainThr);
                  }
                }
                if (bristle) this.bristleReliefPass(tip.x, tip.y, tip.r, tip.angle, reliefAmount, contactPr, alongPx, this.bristleEndCap, P.reliefEdge, clamp(pr, 0, 1), ridgeAmount);
                else this.brushRelief(tip.x, tip.y, tip.r, tip.angle, reliefAmount, dryness, grainThr);
              } else if (reliefAmount < 0) {
                // GAP-1: gated by the recorded emboss SIGN only — the paint's own
                // coverage must never erode the relief under it.
                // 261125-kvl: an open layer stroke ERODES NOTHING on the sheet —
                // the negative emboss is dropped for the stroke (a layer merge is
                // additive thickness only).
                const erodeAmount = Math.min(1, -reliefAmount * RELIEF_ERODE_NEGATIVE);
                if (!this.layerOpen) {
                  if (bristle) this.bristleReliefErode(tip.x, tip.y, tip.r, tip.angle, erodeAmount, contactPr, alongPx, this.bristleEndCap);
                  else this.reliefErode(tip.x, tip.y, tip.r, tip.angle, erodeAmount, dryness, grainThr);
                }
              }
              // soft brushes wet a little beyond the tip; textured ones keep their
              // edges. A waterless brush never wakes the fluid sim at all.
              // quick 261228-fmr: a photo-print dab pushes no fluid.
              // 2026-12-28 UAT round 4: the watercolor fluid reveal (photoFluid —
              // the normal no-Cmd press) pushes wet like its brush so the sim
              // advects the photo wash.
              if (!this.dabPhotoPrint || photoFluid) {
                if (wet > 0) this.brushWet(tip.x, tip.y, tip.r * (1 + 0.12 * b.wetRound), tip.angle, wet, b.wetRound, dryness, grainThr);
              }
              // 261223-nih (water dilution law): a watercolor-group brush dilutes
              // the emboss thickness per dab on the wet stamp's own footprint —
              // T <- T * (1 - dilute * m). Drawn AFTER the wet pass: its touch
              // already snapshotted the thickness for the identical stampRect, so
              // one Cmd+Z restores paint and relief together and no new touch is
              // added. Medium surface responses and Pen 1B (group 'acrylic') fail
              // the gate -> no draw, byte-identical.
              if (wet > 0 && (!this.dabPhotoPrint || photoFluid) && brushGroupOf(b) === 'watercolor') {
                const dilute = reliefDilute(wet);
                if (dilute > 0) this.reliefErode(tip.x, tip.y, tip.r * (1 + 0.12 * b.wetRound), tip.angle, dilute, dryness, grainThr, b.wetRound);
              }
            }
          } finally {
            this.pigment = basePigment;
          }
        });
        // A waterless brush (dry media) imparts no flow: the velocity splat
        // was stirring the sheet under the dry bristle response, making
        // separate strokes blend like a wet medium.
        // 261226-qeu: a Blend stroke pushes no fluid.
        // quick 261228-fmr: a photo-print stroke pushes no fluid either.
        // 2026-12-28 UAT round 4: the watercolor fluid reveal (photoFluid —
        // the normal no-Cmd press) pushes velocity like its brush so the sim
        // advects the photo wash.
        if (!this.dabPhotoPrint || photoFluid) {
          if (moving && b.water > 0 && !blend) this.splatVelocity(x, y, r * 1.2, vx, vy, (15 + P.flow * 95) * 0.25 * b.flow);
        }
        break;
      }
      case 'water': {
        const b = this.brush;
        const reservoir = 0.25 + 0.75 * Math.exp(-s.travelled / ((3 + 4 * P.water) * b.capacity));
        const amp = (0.35 + 0.65 * P.water) * (0.5 + 0.5 * pr) * clamp(b.water, 0.6, 1.5) * (0.7 + 0.3 * reservoir);
        const dryness = b.grain * 0.7;
        const grainThr = 0.55 - 0.3 * pr;
        this.eachDab(s, x, y, r, (dx, dy, dr, angle) => {
          this.brushWet(dx, dy, dr, angle, amp, Math.max(b.wetRound, 0.3), dryness, grainThr);
          // 261223-nih (water dilution law): the Water tool dilutes the emboss
          // thickness per dab on the wet stamp's own footprint — the same
          // radius, angle, grain, grainThr and round as the wet pass above,
          // drawn AFTER it (its touch snapshotted the identical stampRect, so
          // one Cmd+Z restores paint and relief together; no new touch).
          const dilute = reliefDilute(amp);
          if (dilute > 0) this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr, Math.max(b.wetRound, 0.3));
        });
        this.brushNow = { x, y, r };
        if (moving) this.splatVelocity(x, y, r * 1.15, vx, vy, (15 + P.flow * 95) * b.flow);
        else {
          const a = this.rng() * Math.PI * 2, m = (6 + 26 * P.flow) * pr;
          this.splatVelocityRaw(x, y, r * 0.9, Math.cos(a) * m, Math.sin(a) * m);
        }
        break;
      }
      case 'lift': {
        // 261028-k03b: strength is a canonical param (lift/100) recorded per
        // stroke, so the live pass, the bake replay and the cached-raster
        // punch share one number. The 0.22 default keeps old strokes exact.
        // 261028-k03c: the tip angle is the same law the brush stamps use —
        // brushAngle already resolves fixed rotation as the sticky pen-tilt
        // azimuth s.azimuth (set in processInput from atan2(-ty, tx) when
        // hypot(tx, ty) > 12) falling back to b.angle * DEG, so the live erase
        // gains the tilt with no extra logic here. The punch and the cursor
        // mirror this exact law.
        const amount = Math.min(0.9, P.lift * dwell);
        this.lift(x, y, r, this.brushAngle(s), amount);
        break;
      }
    }
  }

  /* --------------------------------------------------------------- splats */

  /** Run `fn` for every dab of a stamp: one for most brushes, a scattered burst for spatter. */
  private eachDab(s: Stroke, x: number, y: number, r: number, fn: (x: number, y: number, r: number, angle: number) => void) {
    const b = this.brush;
    const aspect = this.dw / this.dh;
    // quick 261209-q4m: the anchored tip's frame is the stroke's stable
    // heading window (tipHeading.ts) — the brush-rotated dab angle
    // (follow/fixed angle, pen tilt, jitter) only shapes the footprint and
    // emboss, never the tip lanes. Outside the trace (the stroke's start dab
    // and the dwell stamps) the frame holds the last stable angle and
    // curvature, adopting the smoothed direction only while the window has no
    // finite angle yet; the trace's own stamps carry the frame it just
    // computed (the flag).
    if (!this.tipFrameExact) {
      const heading = this.stableTipHeading(s);
      if (!Number.isFinite(heading.angle)) {
        heading.angle = Math.atan2(s.dy, s.dx);
        s.tipStableCurvature = 0;
      }
      this.tipStrokeAngle = heading.angle;
      this.tipCurvature = s.tipStableCurvature;
    }
    for (let i = 0; i < b.dabs; i++) {
      let dx = x, dy = y, dr = r;
      if (b.scatter > 0) {
        const a = this.rng() * Math.PI * 2, m = Math.sqrt(this.rng()) * b.scatter * r;
        dx += (Math.cos(a) * m) / aspect; dy += Math.sin(a) * m;
      }
      if (b.sizeJitter > 0) dr *= clamp(1 + (this.rng() * 2 - 1) * b.sizeJitter, 0.15, 2);
      fn(dx, dy, dr, this.brushAngle(s));
    }
  }

  /**
   * Phase 64 (MED-14): every footprint uniform a stamp-family program reads,
   * bound from ONE place. drawStamp (pigment / water) and drawRelief (the
   * thickness deposit) share it, so a tip change can never diverge between the
   * two draws. `b` defaults to the active brush; Lift's erosion passes its own
   * brush and disables roughness / jitter so the mask is exactly the one
   * liftFS erodes pigment with.
   */
  private bindFootprint(p: Program, x: number, y: number, r: number, angle: number, round: number, grain: number, grainThr: number, b: Brush = this.brush, rough: number = b.roughness ?? 0, jitter: number = b.stampJitter ?? 0) {
    const { gl, g } = this;
    gl.uniform1i(p.u.uTip, g.bindTex(0, this.tipTexture(b)));
    gl.uniform1i(p.u.uPaper, g.bindTex(1, this.paper.tex[0]));
    gl.uniform1f(p.u.uAspect, this.dw / this.dh);
    gl.uniform2f(p.u.uPoint, x, y);
    gl.uniform1f(p.u.uRadius, r);
    gl.uniform1f(p.u.uTipAspect, b.aspect);
    // quick 261116-inu: the stroke's recorded rotation (integer degrees) is a
    // tip-space sampling uniform — degrees → radians at the ONE GPU boundary.
    gl.uniform1f(p.u.uTipRotation, (b.textureRotation ?? 0) * DEG);
    gl.uniform2f(p.u.uAxis, Math.cos(angle), Math.sin(angle));
    gl.uniform1f(p.u.uRound, round);
    gl.uniform1f(p.u.uGrain, grain);
    gl.uniform1f(p.u.uGrainThr, grainThr);
    gl.uniform1f(p.u.uRough, rough);
    gl.uniform1f(p.u.uJitter, jitter);
  }

  private drawStamp(t: Target, x: number, y: number, r: number, angle: number, c0: number[], c1: number[], round: number, grain: number, grainThr: number) {
    const { gl, g } = this;
    const b = this.brush;
    const p = this.programs.stamp;
    p.bind();
    this.bindFootprint(p, x, y, r, angle, round, grain, grainThr);
    gl.uniform4fv(p.u.uColor0, c0);
    gl.uniform4fv(p.u.uColor1, c1);
    g.draw(t, this.stampRect(x, y, r, t.w, t.h, Math.sqrt(1 + b.aspect * b.aspect) * 1.02));
  }

  /**
   * Phase 64 (MED-14): draw the thickness deposit (or Lift's erosion) into the
   * relief target with the same footprint the pigment stamp uses. `rect`
   * defaults to the ink dab's rect; Lift passes its own rect with 0/0 grain and
   * 0 roughness / jitter, so the eroded mask matches liftFS exactly.
   * 261220-gs6: the deposit is pure thickness — no tooth or coverage bind.
   */
  private drawRelief(amount: number, x: number, y: number, r: number, angle: number, grain: number, grainThr: number, b: Brush = this.brush, rect = this.stampRect(x, y, r, this.dw, this.dh, 1.5), rough: number = b.roughness ?? 0, jitter: number = b.stampJitter ?? 0, round: number = 0) {
    const { gl, g } = this;
    const p = this.programs.relief;
    p.bind();
    this.bindFootprint(p, x, y, r, angle, round, grain, grainThr, b, rough, jitter);
    gl.uniform1f(p.u.uAmount, amount);
    g.draw(this.relief, rect);
  }

  /** Phase 64 (MED-14): additive per-dab thickness deposit. */
  private brushRelief(x: number, y: number, r: number, angle: number, amount: number, grain: number, grainThr: number) {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.drawRelief(amount, x, y, r, angle, grain, grainThr, this.brush);
    gl.disable(gl.BLEND);
  }

  /**
   * Post-UAT (2026-11-21, the artist's emboss-vs-border report): a bristle
   * response deposits thickness through the gather's OWN coverage — the
   * exact weight `bristleInk` moved the paint by — so the lit ramp ends on
   * the real mark (feather, streaks, caps, paper tooth) instead of the solid
   * base footprint's boundary, which sat inside the paint and read as a
   * dark/white seam. Additive, like brushRelief; Emboss 0 still draws
   * nothing at all. Undo/protection is the caller's, exactly as brushRelief.
   */
  private bristleReliefPass(x: number, y: number, r: number, angle: number, amount: number, pr: number, alongPx: number, endCap = false, reliefEdge = 0, edgePress = 0, ridgeAmount = 0): void {
    const { gl, g } = this;
    const p = this.gatherProgram('bristleRelief');
    p.bind();
    this.bindGather(p, x, y, r, angle, pr, alongPx, endCap);
    gl.uniform1f(p.u.uAmount!, amount);
    // 261225-gdd: the ridge rides the pre-gain deposit (exempt from the gain).
    gl.uniform1f(p.u.uRidgeAmount!, ridgeAmount);
    // 261222-vo7: the edge-thickness ridge rides the same gather; 0 = no rim.
    gl.uniform1f(p.u.uReliefEdge!, reliefEdge);
    // 261222-vo7 revision: the ridge pressure curve takes the AUTHORED stroke
    // pressure (pr here is the contact pressure bound to uPressure).
    gl.uniform1f(p.u.uEdgePress!, edgePress);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    // 261125-kvl: an open stroke layer takes the thickness too — the merge's
    // pass 3 unions it into the sheet at stroke end. 261222-fhh Law 2: the
    // dab's rect also marks liveReliefEq dirty (refreshed before any read).
    if (this.layerOpen && this.layerRelief !== null) {
      const rect = this.stampRect(x, y, r, this.dw, this.dh, 1.6);
      g.draw(this.layerRelief, rect);
      this.liveReliefDirty = this.liveReliefDirty === null ? rect : union(this.liveReliefDirty, rect);
    } else g.draw(this.relief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));
    gl.disable(gl.BLEND);
  }

  /**
   * Quick 261123-hr5 (signed Emboss): the negative half SUBTRACTS paint
   * thickness under the dab's footprint — the Lift erode law (destination
   * minus the relief mask) with the deposit's own footprint, so the artist
   * smooths a dry impasto and keeps the pigment under it. The caller owns the
   * sign gate (GAP-1: the recorded emboss sign only) and the undo protection:
   * the dab's own ink pass already protected this rect.
   */
  private reliefErode(x: number, y: number, r: number, angle: number, amount: number, grain: number, grainThr: number, round: number = 0) {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    this.drawRelief(amount, x, y, r, angle, grain, grainThr, this.brush, undefined, undefined, undefined, round);
    gl.disable(gl.BLEND);
  }

  /**
   * Quick 261123-hr5: the signed erode through the gather's REAL coverage, the
   * mirror of bristleReliefPass — a bristle response smooths exactly what it
   * deposited, never the solid base footprint's silhouette. Quick 261220-owk:
   * the progressive Replace pre-deposit erode rides this same primitive, and an
   * open layer stroke erodes ITS OWN layer relief buffer (never the sheet) so
   * the merge's pass 3 applies the same law (c' = c·(1 − λ·a) + a·relief_L).
   */
  private bristleReliefErode(x: number, y: number, r: number, angle: number, amount: number, pr: number, alongPx: number, endCap = false): void {
    const { gl, g } = this;
    const p = this.gatherProgram('bristleRelief');
    p.bind();
    this.bindGather(p, x, y, r, angle, pr, alongPx, endCap);
    gl.uniform1f(p.u.uAmount!, amount);
    // 261222-vo7: an erode never carries the ridge (identity: edgeTerm 0).
    gl.uniform1f(p.u.uReliefEdge!, 0);
    gl.uniform1f(p.u.uEdgePress!, 0);
    gl.uniform1f(p.u.uRidgeAmount!, 0);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));
    else g.draw(this.relief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));
    gl.disable(gl.BLEND);
  }

  /**
   * 67-02 (PROJ-16, D-12..D-15): ONE dug dab — erosion is the NEGATIVE
   * DEPOSIT through reliefFS: drawRelief with a negative uAmount under
   * FUNC_ADD / ONE / ONE leaves c' = c − amount·f, then a MAX-equation pass
   * with drawRelief(0) clamps at c = 0 (dst' = max(c', 0)). Same tip
   * footprint as the deposit; undo rides the wake-free touch
   * taken first (pool 0 snapshots this.relief). Relief only: no pigment, no
   * water, no coverage and no sim wake.
   */
  private reliefDig(x: number, y: number, r: number, angle: number, amount: number, grain: number, grainThr: number): void {
    const { gl } = this;
    this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5), false);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.drawRelief(-amount, x, y, r, angle, grain, grainThr);
    gl.blendEquation(gl.MAX);
    this.drawRelief(0, x, y, r, angle, grain, grainThr);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
  }

  private brushInk(x: number, y: number, r: number, angle: number, c0: number[], c1: number[], grain: number, grainThr: number) {
    const { gl } = this;
    this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5));
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.drawStamp(this.ink.read, x, y, r, angle, c0, c1, 0, grain, grainThr);
    gl.disable(gl.BLEND);
  }

  /**
   * quick 261228-obg: the Watercolor reveal's photo deposit at Body 0 — a
   * source-over composite in absorbance-coefficient space, never the removed
   * additive stamp. The per-dab alpha is the wash's own a = 1 − exp(−amount·m)
   * (amount = this dab's ink amount, m = the footprint mask), drawn in the
   * same two-draw shape coverageDeposit uses:
   *   1) attenuate ink by (1 − a) via bodyCoverFS (uShape 1, uAmount o,
   *      uDensity amount, blend ZERO / ONE_MINUS_SRC_COLOR), then
   *   2) add the photo pair × a via coverDepositPhotoFS (uAmount o,
   *      uDensity amount, blend ONE / ONE, uPrintA / uPrintB on units 14/15,
   *      sampled at vUv behind the presence gate).
   * Across overlapping dabs the accumulated alpha 1 − exp(−Σ amount·m) is
   * bounded at 1 — repeated passes converge to the photo colour and never
   * overshoot to black. No print factor on the watercolor path.
   * 2026-12-29 (photo opacity = brush opacity): uAmount is the Photo opacity
   * o (this.photoBaseOpacity) — the base pair is the full-opacity photo, so
   * a = o · (1 − exp(−amount·m)) and a 33 % Photo opacity leaves the paint
   * beneath at 67 %, exactly a brush at 33 % opacity.
   */
  private photoInk(x: number, y: number, r: number, angle: number, amount: number, grain: number, grainThr: number) {
    const { gl, g } = this;
    this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5));
    const rect = this.stampRect(x, y, r, this.dw, this.dh, 2);
    // 1) attenuate the ink by (1 - a): bodyCoverFS at uShape 1 gives
    // f = o * (1 - exp(-amount * m)) = the per-dab alpha a.
    const c = this.programs.bodyCover;
    c.bind();
    this.bindFootprint(c, x, y, r, angle, 0, grain, grainThr);
    gl.uniform1f(c.u.uAmount, this.photoBaseOpacity);
    gl.uniform1f(c.u.uDensity, amount);
    gl.uniform1f(c.u.uShape, 1);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    g.draw(this.ink.read, rect);
    gl.disable(gl.BLEND);
    // 2) add the photo pair x a on the same rect: the photo textures bind only
    // from the stamp-guarded photoBaseTarget, on units 14/15.
    const d = this.programs.coverDepositPhoto;
    d.bind();
    this.bindFootprint(d, x, y, r, angle, 0, grain, grainThr);
    gl.uniform1i(d.u.uPrintA!, g.bindTex(14, this.photoBaseTarget!.tex[0]!));
    gl.uniform1i(d.u.uPrintB!, g.bindTex(15, this.photoBaseTarget!.tex[1]!));
    gl.uniform1f(d.u.uAmount, this.photoBaseOpacity);
    gl.uniform1f(d.u.uDensity, amount);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    g.draw(this.ink.read, rect);
    gl.disable(gl.BLEND);
  }

  /**
   * Phase 64 (MED-19..MED-22, spec 06): the cover pass — per dab, erode the
   * SETTLED pigment and the paint thickness under the dab's own tip, before
   * the dab deposits. One multiplicative draw, no tissue-water step: Body is
   * order, not water.
   *
   * The erase mask is the deposit's own tip-space footprint (rotation, jitter,
   * paper tooth) with the deposit's LOW cut but a WIDE inward ramp, softened
   * before the tip square's cull, and its strength is the SPIKE 001 coverage
   * term `a = coverAmount * (1 - exp(-density * mask))` — the SAME `a` the
   * coverage composite lets the paint film hide. `fixed` loses exactly what
   * the film gains, so the body replaces the settled underlayer while the
   * tip's alpha rim and the bristle gaps keep a partial underlayer (the
   * old/new mix the edge needs).
   * The Body row sits between Viscosity and Emboss (D-07); spec 08's
   * scattering composes on top through the same curve.
   *
   * ONE extra multiplicative draw per dab into two targets that already
   * exist: no new target, no allocation. Undo is NOT taken here: the caller
   * protects both pools once per stamp, before the first call, because the
   * deposit's own undo protection comes too late to save a relief this draw
   * has already eroded.
   */
  private coverPass(x: number, y: number, r: number, angle: number, amount: number, density: number, reliefAmount: number, grain: number, grainThr: number) {
    const { gl, g } = this;
    const p = this.programs.bodyCover;
    p.bind();
    this.bindFootprint(this.programs.bodyCover, x, y, r, angle, 0, grain, grainThr);
    gl.uniform1f(p.u.uAmount, amount);
    gl.uniform1f(p.u.uDensity, density);
    gl.uniform1f(p.u.uShape, 1);
    const rect = this.stampRect(x, y, r, this.dw, this.dh, 2);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    g.draw(this.fixed, rect);
    // The thickness erodes at the caller's `reliefAmount` — the DELIVERED law,
    // coverAmount x RELIEF_ERODE, LINEAR in the mask (uShape = 0). Scaling it
    // with the paint opacity would erase the stroke's own earlier dabs' relief
    // and flatten the emboss the same Body value is meant to raise.
    gl.uniform1f(p.u.uAmount, reliefAmount);
    gl.uniform1f(p.u.uShape, 0);
    g.draw(this.relief, rect);
    gl.disable(gl.BLEND);
  }

  /**
   * SPIKE 001: the coverage composite — source-over inside the pigment layer,
   * replacing "erase the underlayer, then deposit". Per dab, on one shared
   * footprint rect, three scissored draws:
   *
   *   ink   <- ink * (1 - a) + C * a      (attenuate, then add the masstone)
   *   fixed <- fixed * (1 - a)            (settled underlayer, same a; coverPass)
   *   cover <- cover * (1 - a) + a        (the compositor's layer alpha)
   *
   * `a = amount * (1 - exp(-density * footprintMask))` with `density` the
   * MEDIUM's per-dab density (see COVER_MEDIUM_DENSITY), so coverage is
   * pigment-independent. `C` is this dab's masstone absorbance, so overlapping
   * dabs are idempotent: the colour converges on the chosen pigment instead of
   * summing absorbances (the black drift), and a near-white pigment covers
   * because its coverage does not come from its darkness. No snapshot, no
   * ping-pong, no full-document pass.
   */
  private coverageDeposit(x: number, y: number, r: number, angle: number, amount: number, density: number, coeffs: Float32Array, scatter: number, grain: number, grainThr: number) {
    const { gl, g } = this;
    // Same active/undo/dirty bookkeeping as brushInk: this draw IS the deposit.
    this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5));
    const rect = this.stampRect(x, y, r, this.dw, this.dh, 2);
    // 2026-12-29 (photo opacity = brush opacity): a photo-print dab's coverage
    // alpha carries the Photo opacity — the base pair is the full-opacity
    // photo, so canvas <- canvas * (1 - o*a) + photo * (o*a), a brush at o.
    const dabAmount = this.dabPhotoPrint && this.photoBaseTarget !== null ? amount * this.photoBaseOpacity : amount;
    // 1) mobile ink *= (1 - a) — all seven coefficients and S.
    const c = this.programs.bodyCover;
    c.bind();
    this.bindFootprint(c, x, y, r, angle, 0, grain, grainThr);
    gl.uniform1f(c.u.uAmount, dabAmount);
    gl.uniform1f(c.u.uDensity, density);
    gl.uniform1f(c.u.uShape, 1);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    g.draw(this.ink.read, rect);
    gl.disable(gl.BLEND);
    // 2) + C * a, with the dab's scattering added to the channel's S.
    // quick 261228-moi: a watercolor photoPrint dab deposits the photo colour
    // in place of the pigment through the dab's own coverage alpha.
    const d = this.dabPhotoPrint && this.photoBaseTarget !== null ? this.programs.coverDepositPhoto : this.programs.coverDeposit;
    d.bind();
    this.bindFootprint(d, x, y, r, angle, 0, grain, grainThr);
    if (this.dabPhotoPrint && this.photoBaseTarget !== null) {
      gl.uniform1i(d.u.uPrintA!, g.bindTex(14, this.photoBaseTarget.tex[0]!));
      gl.uniform1i(d.u.uPrintB!, g.bindTex(15, this.photoBaseTarget.tex[1]!));
    }
    gl.uniform4f(d.u.uColor0, coeffs[0]!, coeffs[1]!, coeffs[2]!, coeffs[3]!);
    gl.uniform4f(d.u.uColor1, coeffs[4]!, coeffs[5]!, coeffs[6]!, scatter);
    gl.uniform1f(d.u.uAmount, dabAmount);
    gl.uniform1f(d.u.uDensity, density);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    g.draw(this.ink.read, rect);
    gl.disable(gl.BLEND);
    // 3) coverage <- a + cover * (1 - a): the union across the stroke's dabs.
    // 64-20: the deposit stays UNGATED. The film-coherence law is the transport
    // gate; gating here read the dab's own transient film (the ink it is still
    // laying down, with the fixed layer already eroded) and measured a partial
    // cover as paper-white mid-stroke — white-over-blue Body 60 lost its whole
    // coverage gain. The census is closed at the capture boundary instead, on
    // the final film (see readback / clearPaperWhiteCoverage).
    const m = this.programs.coverMask;
    m.bind();
    this.bindFootprint(m, x, y, r, angle, 0, grain, grainThr);
    gl.uniform1f(m.u.uAmount, dabAmount);
    gl.uniform1f(m.u.uDensity, density);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    g.draw(this.cover.read, rect);
    gl.disable(gl.BLEND);
  }

  private brushWet(x: number, y: number, r: number, angle: number, amount: number, round: number, grain: number, grainThr: number) {
    const { gl } = this;
    this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5));
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    this.drawStamp(this.wet.read, x, y, r, angle, [amount, 0, 0, 0], [0, 0, 0, 0], round, grain, grainThr);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
    this.wetPeak = Math.max(this.wetPeak * this.wetDecay(), amount);
    this.lastWet = this.clock();
  }

  /** Rect (in texels of a w×h grid) covered by a stamp of radius r (doc heights). */
  private stampRect(x: number, y: number, r: number, w: number, h: number, extent: number): Rect {
    const e = Math.ceil(r * extent * h) + 2;
    const cx = Math.round(x * w), cy = Math.round(y * h);
    return { x0: clamp(cx - e, 0, w), y0: clamp(cy - e, 0, h), x1: clamp(cx + e, 0, w), y1: clamp(cy + e, 0, h) };
  }

  /* ------------------------------------------------- SPIKE 002: bristles */

  /**
   * 64-21: stroke-start bristle seeding — the count (§4.1), the tufted set
   * (§4.2) and the initial reservoir upload. The only entropy is `this.rng`
   * (the stroke's `traceSeed`), so the set is a pure function of the stroke
   * record and every later dab of the same stroke reuses it.
   *
   * The initial reservoirs are uploaded into the WRITE half and swapped into
   * READ, so the first carrier pass reads them and writes an all-new set.
   * The shape texture is NOT ping-ponged: it carries per-stroke data
   * (radiusScale, touchReach, loadRate, valueJitter), so it is re-uploaded
   * here BEFORE the first carrierPass. That re-seed is exactly what makes the
   * shape target's presence in `docTargets()` safe: a wipe, `resetSheet`,
   * `applyWhole` or a resize may zero or replace it, and no bristle pass runs
   * between that and the next stroke start.
   */
  private beginBristles(radiusValue: number): void {
    const { gl, g } = this;
    // FIX 2c: the sheet now carries bristle content — the display's
    // edge-darkening crispener steps aside (see drawDisplay). Q2b: no
    // surface flag is set here — the per-texel marker written by every
    // bristle deposit (and re-derived on restore) picks the program.
    this.bristleContent = true;
    // §4.1 half-width in document texels (the radius is in doc heights), floor 1.
    const halfWidthPx = Math.max(1, radiusValue * this.dh);
    const count = bristleCount(halfWidthPx);
    const set = makeBristles(count, this.rng);
    // 261126-rov: the displacement seed reads the recorded bristle set
    // (state.z of bristles 0 and 1) — record-derived, no extra RNG draw,
    // identical on every re-bake of the stroke.
    const seedLo = set.data[4]!;
    const seedHi = set.data[12]!;
    const deriveSeed = (v: number, k: number) => (Number.isFinite(v) ? v * k : 0);
    this.bristleDisplaceSeed = [
      deriveSeed(seedLo, BRISTLE_DISPLACE_SEED_A),
      deriveSeed(seedHi, BRISTLE_DISPLACE_SEED_B),
    ];
    this.bristleCount = count;
    this.bristlePrev = null;
    const n = BRISTLE_CAP;
    const a = new Float32Array(n * 4);
    const b = new Float32Array(n * 4);
    const c = new Float32Array(n * 4);
    const sh = new Float32Array(n * 4);
    const pig = this.pigment.coeffs;
    // 261227-ikj UAT round 1: the carrier's pigment snapshot — the reservoir
    // is seeded with THIS pigment, so the first carrier pass of the stroke is
    // never a step; a value change thereafter (a live setPigment re-sample or
    // a colorStops sample's swap) is.
    this.bristleCarrierCoeffs = [pig[0]!, pig[1]!, pig[2]!, pig[3]!, pig[4]!, pig[5]!, pig[6]!];
    // 261226-qeu: a Blend dab carries no palette pigment — the two pigment
    // rows seed all zeros (the state and shape rows stay the brush's).
    const blendSeed = this.dabBlend;
    for (let i = 0; i < n; i++) {
      // Rows past `count` mirror the last bristle so a stale texel can never
      // carry old per-stroke data into a new one; the draw stops at `count`.
      const base = Math.min(i, count - 1) * 8;
      const vj = set.data[base + 5]!;
      // §4.2's value jitter is a REFLECTANCE multiplier: the reference scales
      // the bristle's linear-light colour (`paint.rgb * _`, app.js:355 with
      // `_` from app.js:380-383), so a low jitter is a DARK fibre. Absorbance
      // is the log of reflectance, so the faithful image is a FLAT band
      // offset `u = -ln(vj)` applied through the basis's level coefficients —
      // NOT a coefficient scale. Measured 2026-11-22 (acrylic pale-line
      // debug): each run of 3–16 bristles shares one multiplier (0.80–0.92 on
      // 18 % of runs), and the raw `· vj` laid a continuous 8–15 px pale lane
      // along every stroke's film (ink 1.75 vs 2.30, dark 0.58 vs 0.70). The
      // offset leaves the cover channel untouched, and unlike a coefficient
      // scale it scales every display band by exactly `vj` (hue holds).
      const level = -Math.log(vj);
      if (blendSeed) {
        // 261226-qeu: zero pigment seed (alpha included) for the Blend dab.
        a.set([0, 0, 0, 0], i * 4);
        b.set([0, 0, 0, 0], i * 4);
      } else {
        a.set([
          pig[0]! + level * LEVEL_COEFFS[0]!, pig[1]! + level * LEVEL_COEFFS[1]!,
          pig[2]! + level * LEVEL_COEFFS[2]!, pig[3]! + level * LEVEL_COEFFS[3]!,
        ], i * 4);
        b.set([
          pig[4]! + level * LEVEL_COEFFS[4]!, pig[5]! + level * LEVEL_COEFFS[5]!,
          pig[6]! + level * LEVEL_COEFFS[6]!, 1,
        ], i * 4);
      }
      // state = (load, across, seed, valueJitter); load starts at this
      // bristle's §4.2 initial charge. Attachment 1's alpha starts at 1 (a
      // fully charged bristle carries the pigment, not the canvas).
      c.set([set.data[base + 6]!, set.data[base]!, set.data[base + 4]!, vj], i * 4);
      // shape = (radiusScale, touchReach, loadRate, spare).
      sh.set([set.data[base + 1]!, set.data[base + 2]!, set.data[base + 3]!, 0], i * 4);
    }
    const a16 = new Uint16Array(n * 4), b16 = new Uint16Array(n * 4);
    const c16 = new Uint16Array(n * 4), sh16 = new Uint16Array(n * 4);
    f32ToF16(a, a16); f32ToF16(b, b16); f32ToF16(c, c16); f32ToF16(sh, sh16);
    g.uploadHalf(this.bristles.write.tex[0]!, 0, 0, 1, n, gl.RGBA, a16);
    g.uploadHalf(this.bristles.write.tex[1]!, 0, 0, 1, n, gl.RGBA, b16);
    g.uploadHalf(this.bristles.write.tex[2]!, 0, 0, 1, n, gl.RGBA, c16);
    g.uploadHalf(this.bristleShape.tex[0]!, 0, 0, 1, n, gl.RGBA, sh16);
    this.bristles.swap();
  }

  /**
   * §3.1 travel: distance since the previous dab, in brush widths AND doc
   * texels. The FIRST dab after a seed is the path's origin — measuring from
   * (0, 0) made its distance its distance from the page corner (hundreds of
   * px): `landed` was 1 on the very first dab and it over-depleted and
   * over-picked-up before it had moved.
   */
  /**
   * quick 261213-tpo (UAT follow-up rev 3): the offset dab schedule. The
   * stroke's first dab always stamps (a click makes one impression) and each
   * stamped dab resets the accumulator; a later dab stamps only after the
   * stroke has travelled `tipOffset` DOCUMENT PIXELS since the last stamp —
   * so the impressions keep their footprint size, the pitch is the artist's
   * number, and paper shows between them. Document px is the unit the artist
   * asked for ("at 1080p the max can be 1920"): the Studio slider's ceiling
   * is the working canvas extent, so 1 ≈ every dab (the shipped stream), a
   * few hundred reads as visible spacing, and the canvas width is one
   * impression per screen. Every shipped path is untouched: offset 1 and
   * every non-surface response return true without reading the accumulator.
   * `travelPx` is this dab's own travel since the previous emitted dab
   * (bristleTravel), so several sub-dabs of one stamp still bank the real
   * distance.
   */
  private tipOffsetDabAllowed(s: Stroke, travelPx: number): boolean {
    const offset = this.brush.tipOffset ?? 1;
    if (offset <= 1 || !isSurfaceBristleResponse(this.brush)) return true;
    if (this.tipOffsetStroke !== s) {
      this.tipOffsetStroke = s;
      this.tipOffsetAccumPx = Number.POSITIVE_INFINITY;
    }
    this.tipOffsetAccumPx += travelPx;
    if (this.tipOffsetAccumPx < offset) return false;
    this.tipOffsetAccumPx = 0;
    return true;
  }

  private bristleTravel(x: number, y: number, r: number): { travel: number; travelPx: number; alongPx: number } {
    const prev = this.bristlePrev;
    if (prev === null) {
      this.bristlePrev = { x, y, along: 0 };
      return { travel: 0, travelPx: 0, alongPx: 0 };
    }
    const aspect = this.dw / this.dh;
    const distDoc = Math.hypot((x - prev.x) * aspect, y - prev.y);
    const alongDoc = prev.along + distDoc;
    this.bristlePrev = { x, y, along: alongDoc };
    const travelPx = distDoc * this.dh;
    return {
      travel: travelPx / Math.max(2 * r * this.dh, 1e-3),
      travelPx,
      alongPx: alongDoc * this.dh,
    };
  }

  /**
   * §3.1 carrier pass: one fragment per bristle over the `1 × count` set,
   * three canvas taps, the pickup/refill equilibrium and the load update.
   * Runs before the dab's deposit and writes ONLY the reservoir pair.
   *
   * Eleven textures: the last-touch field's read half arrives on unit 10
   * (64-24 / D-24) and the fragment's §3.4 wetness is the timestamp law on
   * the VIRTUAL clock (`this.clock()`), gated by coverage — the 64-21 proxy
   * survives only as the recorded A/B mode 0.
   */
  private carrierPass(x: number, y: number, r: number, angle: number, travel: number, travelPx: number, alongPx: number, pr: number): void {
    const { gl, g } = this;
    const p = this.basePickupActive() ? (this.bristleCarrierBase ??= this.g.program(S.bristleCarrierBaseFS)) : this.programs.bristleCarrier!;
    p.bind();
    // The carrier REPLACES all three attachments outright: never blend.
    gl.disable(gl.BLEND);
    gl.uniform1i(p.u.uPaintA!, g.bindTex(0, this.bristles.read.tex[0]!));
    gl.uniform1i(p.u.uPaintB!, g.bindTex(1, this.bristles.read.tex[1]!));
    gl.uniform1i(p.u.uState!, g.bindTex(2, this.bristles.read.tex[2]!));
    gl.uniform1i(p.u.uShape!, g.bindTex(3, this.bristleShape.tex[0]!));
    gl.uniform1i(p.u.uInkA!, g.bindTex(4, this.ink.read.tex[0]!));
    gl.uniform1i(p.u.uInkB!, g.bindTex(5, this.ink.read.tex[1]!));
    gl.uniform1i(p.u.uFixedA!, g.bindTex(6, this.fixed.tex[0]!));
    gl.uniform1i(p.u.uFixedB!, g.bindTex(7, this.fixed.tex[1]!));
    gl.uniform1i(p.u.uWet!, g.bindTex(8, this.wet.read.tex[0]!));
    gl.uniform1i(p.u.uCover!, g.bindTex(9, this.cover.read.tex[0]!));
    gl.uniform2f(p.u.uPoint!, x, y);
    // The comb is laid ACROSS the stroke. `brushAngle` is the tangent (the
    // tip's major axis); the reference's `uAxis` is the NORMAL — app.js:513
    // computes `atan2(dy, dx) + PI/2`. Binding the tangent here laid every
    // bristle along the travel, so profile/presence/body/colour jitter had no
    // cross-width dimension and the mark was a constant-valued bar.
    gl.uniform2f(p.u.uAxis!, -Math.sin(angle), Math.cos(angle));
    gl.uniform1f(p.u.uRadius!, r);
    gl.uniform1f(p.u.uCount!, this.bristleCount);
    gl.uniform1f(p.u.uTravel!, travel);
    gl.uniform1f(p.u.uTravelPx!, travelPx);
    gl.uniform2f(p.u.uSheet!, this.dw, this.dh);
    gl.uniform1f(p.u.uPressure!, clamp(pr, 0, 1));
    // 64-22 (D-06/D-22): the §6 constant defaults now ride the recorded bag
    // — Pickup and Refill are canonical globals through the ONE mapping, and
    // the fragment keeps its own §3.1 clamps (0.75 pickup, 1 refill).
    // The Pickup knob keeps ONE response curve (pickupResponse) across both
    // laws, so the carrier and the smear are always the same user value.
    if (this.dabBlend) {
      // 261226-qeu: the Blend stroke replaces Pickup with its blend weight
      // (blendWeight -> pickupResponse) and refills no pigment.
      gl.uniform1f(p.u.uPickupRate!, this.pickupResponse(blendWeight(this.params.blendStrength)));
      gl.uniform1f(p.u.uRefillRate!, 0);
    } else {
      gl.uniform1f(p.u.uPickupRate!, this.pickupResponse(this.params.pickup));
      gl.uniform1f(p.u.uRefillRate!, this.params.refill);
    }
    // The reference's whole visible structure (broken dashes, fibre body and
    // the paper threshold winning) only switches on as the per-bristle load
    // falls. At 0.25/doc a full brush needed ~4000 px of travel to empty, so a
    // normal stroke never dried and always deposited a solid bar. `Dry` now
    // owns the rate: 0 = stays wet for the whole stroke, 1 = empties in ~250 px.
    const dryRate = clamp(this.params.dry, 0, 1);
    // Dry maps to the EMPTY DISTANCE, not to the rate. Depletion is a rate
    // (load lost per texel), so a linear rate makes the visible fade position
    // hyperbolic in Dry — the artist read the control as "très logarithmique".
    // Dry 0 must not dry AT ALL ("le dry 0 devrait avoir aucune transition"):
    // 3.0 sheet heights is ~3x the probe stroke, so the mark stays uniform end
    // to end. The 0.55 exponent makes the low end bite: Dry 33 already fades
    // well before the stroke's end. 2026-11-20 (the artist's Dry 100 pass:
    // "I want shorter transition"): the top of the range empties in about
    // half the travel — Dry 100 is 0.30 sheet heights (was 0.62) — while
    // Dry 0 is untouched and the acrylic default (70) moves 1.04 -> 0.78.
    const dryDistance = 3.0 - 2.7 * Math.pow(dryRate, 0.55);
    // Load is the paint in the brush: it scales how far that paint lasts.
    // Load 50 is the calibration (factor 1). Below the midpoint the tank is
    // the visible lever (0.3x at Load 0). Above it, the artist wants Load 100
    // to be a FULL tank — no drying inside a normal stroke — while Load 66
    // still dries: a linear or gently curved factor put 66 and 100 almost on
    // top of each other (both outlasted the stroke). The power law widens
    // that gap without moving Load 50, and no density change is involved
    // (fading the pigment with the tank desaturated the low values).
    const loadParam = clamp(this.params.load, 0, 1);
    const loadFactor = loadParam <= 0.5
      ? 0.3 + 1.4 * loadParam
      : 1.0 + 6.0 * Math.pow((loadParam - 0.5) / 0.5, 3);
    // 2026-11-21 (the artist's Dry-0 ruling: no drying at all) — the
    // 3.0-sheet-height tank still emptied over a long stroke / a low Load, so
    // Dry 0 binds ZERO depletion, not a very long one. Every Dry > 0 keeps
    // the untouched curve above.
    const depletion = dryRate <= 0 ? 0 : (1 / (dryDistance * loadFactor)) / Math.min(this.dw, this.dh);
    gl.uniform1f(p.u.uDepletion!, depletion);
    const c = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;
    gl.uniform4f(p.u.uPigmentA!, c[0]!, c[1]!, c[2]!, c[3]!);
    gl.uniform3f(p.u.uPigmentB!, c[4]!, c[5]!, c[6]!);
    // 261227-ikj UAT round 1: the carrier's colour STEP — a pigment value
    // change since the last carrier pass (a live setPigment re-sample, or a
    // colorStops sample's swap around its stamp) recharges the carried paint
    // outright in the shader; the refill rate is the tank law and the Medium
    // record's Refill 0 never refills. Value compare, never identity: the
    // app re-applies the palette pigment as a fresh Pigment every frame.
    let pigmentStep = 0;
    if (!this.dabBlend) {
      const last = this.bristleCarrierCoeffs;
      if (last === null) {
        this.bristleCarrierCoeffs = [c[0]!, c[1]!, c[2]!, c[3]!, c[4]!, c[5]!, c[6]!];
      } else if (last[0] !== c[0] || last[1] !== c[1] || last[2] !== c[2]
        || last[3] !== c[3] || last[4] !== c[4] || last[5] !== c[5] || last[6] !== c[6]) {
        pigmentStep = 1;
        this.bristleCarrierCoeffs = [c[0]!, c[1]!, c[2]!, c[3]!, c[4]!, c[5]!, c[6]!];
      }
    }
    gl.uniform1f(p.u.uPigmentStep!, pigmentStep);
    gl.uniform4f(p.u.uLevelA!, LEVEL_COEFFS[0]!, LEVEL_COEFFS[1]!, LEVEL_COEFFS[2]!, LEVEL_COEFFS[3]!);
    gl.uniform3f(p.u.uLevelB!, LEVEL_COEFFS[4]!, LEVEL_COEFFS[5]!, LEVEL_COEFFS[6]!);
    gl.uniform1f(p.u.uAlongPx!, alongPx);
    // 64-23: the carrier's contact noise reads §5.3's two declared constants
    // — 64-21 hard-coded the spike's numbers here; they now come from
    // `bristles.ts`, so the contact wobble cannot drift from its tested twin.
    gl.uniform1f(p.u.uStreakLen!, BRISTLE_STREAK_LENGTH);
    gl.uniform1f(p.u.uRimContact!, BRISTLE_RIM_CONTACT);
    // 64-24 (D-24): the §3.4 gate — the last-touch field's read half on a
    // free unit, `uNow` on the virtual clock (SECONDS), the recorded tack
    // time, and the A/B mode (1 shipped). No wall clock exists here.
    gl.uniform1i(p.u.uTimes!, g.bindTex(10, this.lastTouch.read.tex[0]!));
    gl.uniform1f(p.u.uNow!, this.nowSec());
    gl.uniform1f(p.u.uWetSeconds!, this.params.wetSeconds);
    gl.uniform1i(p.u.uWetMode!, this.lastTouchMode);
    // 261119-pod FIX 1: the cover gate tops at this floor at Body 0, so the
    // carrier normalises its READ by it — the same ceiling the gather uses.
    gl.uniform1f(p.u.uBodyFloor!, BRISTLE_BODY_ALPHA_FLOOR);
    gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);
    // 261217-h8y: the converted underlay pair feeds the base carrier — the
    // committed cache is the pickup canvas (only while a base is bound).
    if (this.basePickupActive()) {
      gl.uniform1i(p.u.uBaseA!, g.bindTex(11, this.underlayBase!.tex[0]!));
      gl.uniform1i(p.u.uBaseB!, g.bindTex(12, this.underlayBase!.tex[1]!));
    }
    g.draw(this.bristles.write, { x0: 0, y0: 0, x1: 1, y1: this.bristleCount });
    this.bristles.swap();
  }

  /**
   * 64-22 (SPIKE 002), extended by 64-23: the gather's shared binder — the
   * four reservoir textures (the carrier's own pair, shape at unit 3) and the
   * dab-frame uniforms every gather consumer reads.
   *
   * 64-23: the §4.4 paper height is procedural (`grainHeight`), so the paper
   * sampler is gone and `uGrain` is §6's `BRISTLE_GRAIN` (1.2) — NOT the
   * stroke's Brush.grain, which stays bound to the footprint mask and the
   * dab's own `dryness`. Every other §6 constant rides its OWN declaration
   * from `bristles.ts`: no literal is re-typed here. `alongPx` is the dab's
   * cumulative path distance in document texels; it feeds both the noise
   * phase (`uAlongPx`) and the landing ramp (`uStrokeDistPx`).
   */
  /**
   * 2026-11-20 (artist): the Pickup knob's response curve. The knob drives
   * BOTH laws (the carrier's rate and the §3.3 smear) through this ONE map:
   * a linear knob made 100 % only the reference's drag, but the artist's
   * maximum should read as a wet-on-wet PULL. q -> q·(1 + q²): 0 stays 0,
   * 50 % -> 0.63, 100 % -> 2x the reference's weight. The pinned ceilings
   * (0.75 pickup, BRISTLE_SMEAR_CAP) still clamp the result.
   */
  private pickupResponse(p: number): number {
    const q = clamp(p, 0, 1);
    return q * (1 + q * q);
  }

  /**
   * Spec 11 (2026-11-27, re-indexed 2026-11-27k): the gather program for the
   * CURRENT params. The shipped (neutral) programs stay bound at the neutral
   * slider value (20 canonical, drive 0, edge-clean 1) with falloff 50; the
   * law variants compile once, on the first clean-edge or break-up draw —
   * never at construction.
   */
  /**
   * v6.4 (2026-12-11, tip-fan-apex-returns): compile the corner permutation
   * of the five surface gather programs (idempotent). Called from the first
   * live surface trace so the one-time compile lands at stroke start — where
   * the shipped surface set already compiles — instead of mid-stroke at the
   * first sealed corner; also called defensively from gatherProgram on any
   * dose>0 selection so a corner can never draw with a missing program.
   */
  private warmCornerSurfaceGather(): void {
    this.gatherSurfaceCorner ??= {
      bristleDeposit: this.g.program(S.bristleDepositSurfaceCornerFS),
      bristleCover: this.g.program(S.bristleCoverSurfaceCornerFS),
      bristleRelief: this.g.program(S.bristleReliefSurfaceCornerFS),
      bristleCoverLayer: this.g.program(S.bristleCoverLayerSurfaceCornerFS),
      bristleMarker: this.g.program(S.bristleMarkerSurfaceCornerFS),
    };
  }

  /**
   * quick 261213-tpo: compile the offset permutations of the five surface
   * gather programs (idempotent). The base set compiles on the stroke's first
   * stamp; the corner set is pre-warmed at the first live offset trace so a
   * sealed corner can never compile mid-stroke.
   */
  private warmOffsetSurfaceGather(): void {
    this.gatherSurfaceOffset ??= {
      bristleDeposit: this.g.program(S.bristleDepositSurfaceOffsetFS),
      bristleCover: this.g.program(S.bristleCoverSurfaceOffsetFS),
      bristleRelief: this.g.program(S.bristleReliefSurfaceOffsetFS),
      bristleCoverLayer: this.g.program(S.bristleCoverLayerSurfaceOffsetFS),
      bristleMarker: this.g.program(S.bristleMarkerSurfaceOffsetFS),
    };
  }

  private warmOffsetCornerSurfaceGather(): void {
    this.gatherSurfaceOffsetCorner ??= {
      bristleDeposit: this.g.program(S.bristleDepositSurfaceOffsetCornerFS),
      bristleCover: this.g.program(S.bristleCoverSurfaceOffsetCornerFS),
      bristleRelief: this.g.program(S.bristleReliefSurfaceOffsetCornerFS),
      bristleCoverLayer: this.g.program(S.bristleCoverLayerSurfaceOffsetCornerFS),
      bristleMarker: this.g.program(S.bristleMarkerSurfaceOffsetCornerFS),
    };
  }

  /**
   * 261222-fhh Law 2 (direct path): the unified MRT relief program selector —
   * gatherProgram's surface branch minus basePickupActive (the direct path is
   * surface-only through burialOn; the TIP OFFSET and corner-fade permutation
   * choice mirrors the gather's exactly, so the unified draw reads the same
   * gather variant the stroke's deposit ran).
   */
  private reliefUnifiedProgram(): Program {
    if ((this.brush.tipOffset ?? 1) !== 1) {
      return this.tipCornerFade > 0 ? this.programs.bristleReliefUnifiedOffsetCorner! : this.programs.bristleReliefUnifiedOffset!;
    }
    return this.tipCornerFade > 0 ? this.programs.bristleReliefUnifiedCorner! : this.programs.bristleReliefUnified!;
  }

  /**
   * quick 261228-fmr: the photo-print gather selection — the surface
   * permutations' tip-offset / corner order over the three print consumers,
   * compiled lazily at their first photo-print dab. quick 261228-moi: the
   * print marker (bristleMarkerPrint*) rides the print gather too, so the
   * Q2b surface-law channel is honest for a print stroke.
   */
  private printGatherProgram(which: 'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker'): Program {
    if ((this.brush.tipOffset ?? 1) !== 1) {
      if (this.tipCornerFade > 0) {
        this.gatherPrintOffsetCorner ??= {
          bristleDeposit: this.g.program(S.bristleDepositPrintOffsetCornerFS),
          bristleCover: this.g.program(S.bristleCoverPrintOffsetCornerFS),
          bristleCoverLayer: this.g.program(S.bristleCoverLayerPrintOffsetCornerFS),
          bristleMarker: this.g.program(S.bristleMarkerPrintOffsetCornerFS),
        };
        return this.gatherPrintOffsetCorner[which];
      }
      this.gatherPrintOffset ??= {
        bristleDeposit: this.g.program(S.bristleDepositPrintOffsetFS),
        bristleCover: this.g.program(S.bristleCoverPrintOffsetFS),
        bristleCoverLayer: this.g.program(S.bristleCoverLayerPrintOffsetFS),
        bristleMarker: this.g.program(S.bristleMarkerPrintOffsetFS),
      };
      return this.gatherPrintOffset[which];
    }
    if (this.tipCornerFade > 0) {
      this.gatherPrintCorner ??= {
        bristleDeposit: this.g.program(S.bristleDepositPrintCornerFS),
        bristleCover: this.g.program(S.bristleCoverPrintCornerFS),
        bristleCoverLayer: this.g.program(S.bristleCoverLayerPrintCornerFS),
        bristleMarker: this.g.program(S.bristleMarkerPrintCornerFS),
      };
      return this.gatherPrintCorner[which];
    }
    this.gatherPrint ??= {
      bristleDeposit: this.g.program(S.bristleDepositPrintFS),
      bristleCover: this.g.program(S.bristleCoverPrintFS),
      bristleCoverLayer: this.g.program(S.bristleCoverLayerPrintFS),
      bristleMarker: this.g.program(S.bristleMarkerPrintFS),
    };
    return this.gatherPrint[which];
  }

  /**
   * quick 261230-suy: the NEUTRAL print gathers for Pen 1B photo reveal —
   * selected by gatherProgram's non-surface branch (the mirror of the
   * surface print branch above). No offset / corner variants: tipOffset 1
   * and the corner seal are surface-only.
   */
  private printGatherNeutralProgram(which: 'bristleDeposit' | 'bristleCover' | 'bristleCoverLayer' | 'bristleMarker'): Program {
    this.gatherPrintNeutral ??= {
      bristleDeposit: this.g.program(S.bristleDepositPrintNeutralFS),
      bristleCover: this.g.program(S.bristleCoverPrintNeutralFS),
      bristleCoverLayer: this.g.program(S.bristleCoverLayerPrintNeutralFS),
      bristleMarker: this.g.program(S.bristleMarkerPrintNeutralFS),
    };
    return this.gatherPrintNeutral[which];
  }

  private gatherProgram(
    which: 'bristleDeposit' | 'bristleCover' | 'bristleRelief' | 'bristleCoverLayer' | 'bristleMarker',
  ): Program {
    // Solid Bristle Q2 (261206-dui) + quick 261209-fze: the selection stays
    // BRUSH-strict (never the sheet marker), now SURFACE-strict — every
    // surface bristle response runs the surface permutation. Pen 1B answers
    // false (artist decision 2026-12-09: fine-edge identity, measured +40 %
    // bake it does not need) and keeps its pre-share carrier path, so a
    // mixed sheet never changes a non-surface caller's deposit bytes. Lazily
    // compiled once, mirroring gatherLaw. Q2b: the marker stamp rides this
    // same selection, so the law is written by the SAME gather permutation
    // the deposit ran. The feather-law fallback below is retained for
    // non-surface callers (Pen 1B included) and for the permutation source
    // pins; no surface bristle response reaches it.
    if (isSurfaceBristleResponse(this.brush)) {
      if (this.dabPhotoPrint && (which === 'bristleDeposit' || which === 'bristleCover' || which === 'bristleCoverLayer' || which === 'bristleMarker')) return this.printGatherProgram(which);
      if (this.basePickupActive()) return this.baseGatherProgram(which, true);
      // quick 261213-tpo (UAT follow-up rev 2): a stroke whose recorded tip
      // offset is not the shipped 1 draws the OFFSET permutation — the
      // whole-tip dab-frame impression the ENGINE's dab schedule repeats
      // every offset x 2 x hw of travel (offset 0 = the single first-contact
      // dab) — corner variant when a corner-adopted dab carries the seal's
      // dose. An offset-1 brush can never reach these bytes.
      if ((this.brush.tipOffset ?? 1) !== 1) {
        if (this.tipCornerFade > 0) {
          this.warmOffsetCornerSurfaceGather();
          return this.gatherSurfaceOffsetCorner![which];
        }
        this.warmOffsetSurfaceGather();
        return this.gatherSurfaceOffset![which];
      }
      // v6.4: a corner-adopted dab (the seal's dose) draws the corner
      // permutation — the same gather with the tip's hard along-ends
      // dissolved. Every other stamp runs the shipped surface bytes.
      if (this.tipCornerFade > 0) {
        this.warmCornerSurfaceGather();
        return this.gatherSurfaceCorner![which];
      }
      this.gatherSurface ??= {
        bristleDeposit: this.g.program(S.bristleDepositSurfaceFS),
        bristleCover: this.g.program(S.bristleCoverSurfaceFS),
        bristleRelief: this.g.program(S.bristleReliefSurfaceFS),
        bristleCoverLayer: this.g.program(S.bristleCoverLayerSurfaceFS),
        bristleMarker: this.g.program(S.bristleMarkerSurfaceFS),
      };
      return this.gatherSurface[which];
    }
    // quick 261230-suy: the non-surface print branch — the mirror of the
    // surface print branch above. Pen 1B runs the neutral print gather; the
    // layer path's bristleLayerInk gathers through this same branch.
    // bristleRelief is not print-swapped (the pen relief stays the neutral
    // relief gather).
    if (this.dabPhotoPrint && (which === 'bristleDeposit' || which === 'bristleCover' || which === 'bristleCoverLayer' || which === 'bristleMarker')) return this.printGatherNeutralProgram(which);
    if (this.basePickupActive()) return this.baseGatherProgram(which, false);
    if (!this.featherLawActive()) return this.programs[which]!;
    this.gatherLaw ??= {
      bristleDeposit: this.g.program(S.bristleDepositExtendedFS),
      bristleCover: this.g.program(S.bristleCoverExtendedFS),
      bristleRelief: this.g.program(S.bristleReliefExtendedFS),
      bristleCoverLayer: this.g.program(S.bristleCoverLayerExtendedFS),
      bristleMarker: this.g.program(S.bristleMarkerExtendedFS),
    };
    return this.gatherLaw[which];
  }

  /**
   * The permutation switch: the break-up drive above 0, the clean-edge weight
   * below 1 (slider under 20), or falloff off the linear 50. At slider 20 the
   * drive is 0 and the weight exactly 1, so the shipped bytes survive.
   */
  private featherLawActive(): boolean {
    return (
      featherNoiseDrive(this.params.featherNoise) > 0 ||
      featherEdgeClean(this.params.featherNoise) < 1 ||
      this.params.featherFalloff !== 0.5
    );
  }

  /**
   * 261217-h8y: the base-aware gather selection — mirror of gatherProgram's
   * order over the committed-base permutations (the effective canvas and the
   * union cover weight). Takes the surface flag as a parameter so gatherProgram
   * consults isSurfaceBristleResponse exactly once; the consumer union comes
   * from S.BristleConsumer (never repeated here).
   */
  private baseGatherProgram(which: S.BristleConsumer, surface: boolean): Program {
    if (surface) {
      if ((this.brush.tipOffset ?? 1) !== 1) {
        if (this.tipCornerFade > 0) {
          this.gatherBaseSurfaceOffsetCorner ??= {
            bristleDeposit: this.g.program(S.bristleDepositBaseSurfaceOffsetCornerFS),
            bristleCover: this.g.program(S.bristleCoverBaseSurfaceOffsetCornerFS),
            bristleRelief: this.g.program(S.bristleReliefBaseSurfaceOffsetCornerFS),
            bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseSurfaceOffsetCornerFS),
            bristleMarker: this.g.program(S.bristleMarkerBaseSurfaceOffsetCornerFS),
          };
          return this.gatherBaseSurfaceOffsetCorner[which];
        }
        this.gatherBaseSurfaceOffset ??= {
          bristleDeposit: this.g.program(S.bristleDepositBaseSurfaceOffsetFS),
          bristleCover: this.g.program(S.bristleCoverBaseSurfaceOffsetFS),
          bristleRelief: this.g.program(S.bristleReliefBaseSurfaceOffsetFS),
          bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseSurfaceOffsetFS),
          bristleMarker: this.g.program(S.bristleMarkerBaseSurfaceOffsetFS),
        };
        return this.gatherBaseSurfaceOffset[which];
      }
      if (this.tipCornerFade > 0) {
        this.gatherBaseSurfaceCorner ??= {
          bristleDeposit: this.g.program(S.bristleDepositBaseSurfaceCornerFS),
          bristleCover: this.g.program(S.bristleCoverBaseSurfaceCornerFS),
          bristleRelief: this.g.program(S.bristleReliefBaseSurfaceCornerFS),
          bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseSurfaceCornerFS),
          bristleMarker: this.g.program(S.bristleMarkerBaseSurfaceCornerFS),
        };
        return this.gatherBaseSurfaceCorner[which];
      }
      this.gatherBaseSurface ??= {
        bristleDeposit: this.g.program(S.bristleDepositBaseSurfaceFS),
        bristleCover: this.g.program(S.bristleCoverBaseSurfaceFS),
        bristleRelief: this.g.program(S.bristleReliefBaseSurfaceFS),
        bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseSurfaceFS),
        bristleMarker: this.g.program(S.bristleMarkerBaseSurfaceFS),
      };
      return this.gatherBaseSurface[which];
    }
    if (!this.featherLawActive()) {
      this.gatherBaseNeutral ??= {
        bristleDeposit: this.g.program(S.bristleDepositBaseNeutralFS),
        bristleCover: this.g.program(S.bristleCoverBaseNeutralFS),
        bristleRelief: this.g.program(S.bristleReliefBaseNeutralFS),
        bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseNeutralFS),
        bristleMarker: this.g.program(S.bristleMarkerBaseNeutralFS),
      };
      return this.gatherBaseNeutral[which];
    }
    this.gatherBaseLaw ??= {
      bristleDeposit: this.g.program(S.bristleDepositBaseFS),
      bristleCover: this.g.program(S.bristleCoverBaseFS),
      bristleRelief: this.g.program(S.bristleReliefBaseFS),
      bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseFS),
      bristleMarker: this.g.program(S.bristleMarkerBaseFS),
    };
    return this.gatherBaseLaw[which];
  }

  private bindGather(p: Program, x: number, y: number, r: number, angle: number, pr: number, alongPx: number, endCap = false): void {
    const { gl, g } = this;
    gl.uniform1i(p.u.uPaintA!, g.bindTex(0, this.bristles.read.tex[0]!));
    gl.uniform1i(p.u.uPaintB!, g.bindTex(1, this.bristles.read.tex[1]!));
    gl.uniform1i(p.u.uState!, g.bindTex(2, this.bristles.read.tex[2]!));
    gl.uniform1i(p.u.uShape!, g.bindTex(3, this.bristleShape.tex[0]!));
    gl.uniform2f(p.u.uPoint!, x, y);
    // Same law as the carrier: the gather's `across` is the stroke NORMAL
    // (the reference's `normalOf(angle)`), never the tangent.
    gl.uniform2f(p.u.uAxis!, -Math.sin(angle), Math.cos(angle));
    // 261222-vo7: the ridge's tilt asymmetry — the recorded sample tilt projected
    // on the same normal axis the gather lays across the stroke.
    gl.uniform1f(p.u.uTiltAcross!, tiltAcross(this.dabTiltX, this.dabTiltY, -Math.sin(angle), Math.cos(angle)));
    gl.uniform1f(p.u.uRadius!, r);
    gl.uniform1f(p.u.uCount!, this.bristleCount);
    gl.uniform1f(p.u.uSheetAspect!, this.dw / this.dh);
    gl.uniform2f(p.u.uSheet!, this.dw, this.dh);
    gl.uniform1f(p.u.uPressure!, clamp(pr, 0, 1));
    gl.uniform1f(p.u.uGrain!, BRISTLE_GRAIN);
    gl.uniform1f(p.u.uSoftness!, gatherSoftness(this.params.feather));
    // Feather raises the paper-tooth THRESHOLD at the rim, never the film's
    // depth: 0 leaves the coverage alone, 1 opens the outer band into dry
    // specks (the artist's control direction).
    gl.uniform1f(p.u.uFeather!, clamp(this.params.feather, 0, 1));
    gl.uniform1f(p.u.uFeatherReach!, BRISTLE_FEATHER_REACH);
    gl.uniform1f(p.u.uFeatherEdge!, BRISTLE_FEATHER_EDGE);
    gl.uniform1f(p.u.uFeatherCap!, BRISTLE_FEATHER_CAP);
    gl.uniform1f(p.u.uFeatherMin!, BRISTLE_FEATHER_MIN);
    gl.uniform1f(p.u.uFeatherShift!, BRISTLE_FEATHER_SHIFT);
    // 2026-11-27: the stroke layer's GLOBAL transparency amount. Bound
    // unconditionally so every gather consumer receives the same value; the
    // lateral field's anchor is still written by the cover pass (the layer's
    // structure), but no longer shapes the alpha. Inert on any program that
    // does not declare them (missing locations are null).
    gl.uniform1f(p.u.uLayerEdge!, BRISTLE_LAYER_EDGE);
    gl.uniform1f(p.u.uEdgeFade!, clamp(this.params.edgeFade, 0, 1));
    // Spec 11: the feather noise/falloff pair and the front's two constants.
    // Bound unconditionally like Spec 10's pair: the ONE gather binder feeds
    // every consumer, and the neutral program does not declare them (missing
    // locations are null). The constants arrive from bristles.ts.
    gl.uniform1f(p.u.uFeatherFalloff!, clamp(this.params.featherFalloff, 0, 1));
    gl.uniform1f(p.u.uFeatherNoise!, clamp(featherNoiseDrive(this.params.featherNoise), 0, 1));
    // The re-index's clean-edge weight: 0 at slider 0 (no rim raggedness),
    // exactly 1 from slider 20 up (the shipped edge).
    gl.uniform1f(p.u.uFeatherEdgeClean!, clamp(featherEdgeClean(this.params.featherNoise), 0, 1));
    // The break-up shares Edge transparency's lateral span: 1 at the VISUAL edge.
    gl.uniform1f(p.u.uFeatherNoiseAnchor!, BRISTLE_LAYER_EDGE);
    gl.uniform1f(p.u.uFeatherNoiseLift!, FEATHER_NOISE_LIFT);
    // The end's takeoff is the same threshold mechanism on the leading
    // frontier: the last running dab's uncovered band opens into tooth
    // specks instead of ending on a straight wall.
    gl.uniform1f(p.u.uTakeoffShift!, BRISTLE_TAKEOFF_SHIFT);
    gl.uniform1f(p.u.uCapGain!, BRISTLE_CAP_GAIN);
    // Dry owns the end transition's width (the artist's 2026-11-20 re-range):
    // short at Dry 0, full from BRISTLE_DRY_CAP_FULL (the acrylic default).
    gl.uniform1f(p.u.uDrySpeed!, clamp(this.params.dry, 0, 1));
    gl.uniform1f(p.u.uDryCapFloor!, BRISTLE_DRY_CAP_FLOOR);
    gl.uniform1f(p.u.uDryCapFull!, BRISTLE_DRY_CAP_FULL);
    gl.uniform1f(p.u.uAlongPx!, alongPx);
    // quick 261213-tpo (offset dabs — stamp mode AND rev 2's spaced
    // impressions): §5.4's landing ramp staggers every bristle in over the
    // first brush widths of TRAVEL, so at the first contact's zero distance
    // `landed` is 0 for every bristle and the dab deposits nothing (a moving
    // line hides its own first dab under the dabs ahead; a stamp — and a
    // spaced stroke, whose next impression is a full period away — has
    // none). Every offset gather binds a landed distance — 1.35 half-widths
    // clears the 1.184 maximum landing ramp — while `uAlongPx` keeps the
    // true path. The shipped offset 1 binds `alongPx` unchanged.
    const stampDistPx = (this.brush.tipOffset ?? 1) !== 1
      ? Math.max(alongPx, r * this.dh * 1.35)
      : alongPx;
    gl.uniform1f(p.u.uStrokeDistPx!, stampDistPx);
    gl.uniform1f(p.u.uHalfWidthPx!, r * this.dh);
    // A catch-up dab has no following dab to cover its trailing half, so its
    // cap fades BOTH halves (the artist's pen end block); 0 keeps a running
    // dab's leading-only cap and its exact core deposit.
    gl.uniform1f(p.u.uEndCap!, endCap ? 1 : 0);
    gl.uniform1f(p.u.uStreak!, BRISTLE_STREAK);
    gl.uniform1f(p.u.uStreakLen!, BRISTLE_STREAK_LENGTH);
    gl.uniform1f(p.u.uStreakShare!, BRISTLE_STREAK_SHARE);
    gl.uniform1f(p.u.uRimContact!, BRISTLE_RIM_CONTACT);
    gl.uniform1f(p.u.uHairs!, BRISTLE_HAIRS);
    gl.uniform1f(p.u.uDryEdge!, BRISTLE_DRY_EDGE);
    gl.uniform1f(p.u.uLanding!, BRISTLE_LANDING);
    // Post-UAT 2026-11-19 (GAP-4): the texture tip composes with the gather.
    // Unit 4 is free (0–3 are the reservoirs); `uTipMix` is 1 only when the
    // brush carries a mask-backed tip, so an untextured bristle stroke never
    // samples the procedural tip and keeps its exact shipped law.
    gl.uniform1i(p.u.uTip!, g.bindTex(4, this.tipTexture(this.brush)));
    gl.uniform1f(p.u.uTipAspect!, this.brush.aspect);
    gl.uniform1f(p.u.uTipRotation!, (this.brush.textureRotation ?? 0) * DEG);
    gl.uniform1f(p.u.uRough!, this.brush.roughness ?? 0);
    gl.uniform1f(p.u.uJitter!, this.brush.stampJitter ?? 0);
    gl.uniform1f(p.u.uTipMix!, this.brush.textureId != null ? 1 : 0);
    // quick 261203-h8x: the textured-tip law's arm. 1 only on a stroke the
    // record marked AND whose mask resolved (brushBridge drops the flag with
    // the texture), so every existing stroke keeps the shipped dab-space law.
    // Not part of `brushTipCacheKey`: the tip bytes never change.
    gl.uniform1f(p.u.uTipStrokeAnchored!, this.brush.tipStrokeAnchored ? 1 : 0);
    // quick 261213-tpo (UAT follow-up rev 2): the tip offset is an ENGINE
    // dab-schedule law — the offset permutations stamp the whole tip and
    // carry no period uniform; nothing shader-side reads `tipOffset`.
    gl.uniform1f(p.u.uTipAlongStretch!, this.solidTuning.alongStretch);
    // 2026-12-07: the Render tab's live sampler rows. 2026-12-08: Blur
    // PRE-FILTERS the tip mask (mip LOD bias — the artist's definition, not a
    // smear) and Sampling multiplies the chip's along-stroke repetition (never
    // a stretch); both default to 0. quick 261208-ize: Motion blur no longer
    // reaches the gather — the row scales the stroke layer's directional blur
    // reach in the engine; the bind stays for the panel record only.
    // Declared by the surface programs alone.
    gl.uniform1f(p.u.uTipBlur!, this.solidTuning.tipBlur);
    gl.uniform1f(p.u.uTipSample!, this.solidTuning.tipSample);
    gl.uniform1f(p.u.uTipMotionBlur!, this.solidTuning.tipMotionBlur);
    // The anchored tip samples in the STROKE frame, not the brush-rotated dab
    // frame: a follow/fixed angle, pen tilt or angle jitter rotates `uAxis` per
    // dab, which sheared the tip's lanes into a fan on curves. The footprint,
    // emboss and bristle laws keep `uAxis`; only the tip mask reads this.
    gl.uniform2f(p.u.uTipStrokeAxis!, -Math.sin(this.tipStrokeAngle), Math.cos(this.tipStrokeAngle));
    gl.uniform1f(p.u.uTipCurvature!, this.tipCurvature);
    // v6.4 (2026-12-11, the artist's direction): the corner tip fade's dose
    // (1 only while a corner-adopted dab stamps) and its one band constant.
    // Declared by the corner permutation alone — every other program leaves
    // the locations null, which the uniform setters ignore (the engine's
    // established one-binder pattern).
    gl.uniform1f(p.u.uTipCornerFade!, this.tipCornerFade);
    gl.uniform1f(p.u.uTipCornerBand!, TIP_CORNER_FADE_BAND);
    // 261119-pod (§3.3): the smear's three sources on the free units 5/6/7 —
    // the pre-dab snapshot's two attachments and the last-touch field. The
    // gather has ONE wetness law, so no A/B mode rides this program. `uSmear`
    // IS the Pickup global (D-A: one knob, two laws, two ceilings enforced in
    // the fragment); the carrier keeps its own bind above. 261226-qeu: the
    // Blend stroke replaces Pickup with its blend weight (blendWeight ->
    // pickupResponse).

    gl.uniform1i(p.u.uSnapA!, g.bindTex(5, this.smearCanvas.tex[0]!));
    gl.uniform1i(p.u.uSnapB!, g.bindTex(6, this.smearCanvas.tex[1]!));
    gl.uniform1i(p.u.uTimes!, g.bindTex(7, this.lastTouch.read.tex[0]!));
    // 261126 (edge-leg, Law 2): the stroke layer's own previous film on the
    // free units 8/9. The sheet arm never samples them (uSmearSmooth 0); the
    // default bind keeps every gather consumer's sampler set complete.
    gl.uniform1i(p.u.uPrevA!, g.bindTex(8, this.smearCanvas.tex[0]!));
    gl.uniform1i(p.u.uPrevB!, g.bindTex(9, this.smearCanvas.tex[1]!));
    // 261126 (edge-leg, Law 2): the layer's accumulated film opacity on the
    // free unit 10. Only the layer arm samples it (uSmearSmooth 1) — it
    // attenuates the under by the layer's own transmittance, the sheet path's
    // per-dab `fixed <- fixed * (1 - a)`. The default bind keeps every gather
    // consumer's sampler set complete.
    gl.uniform1i(p.u.uPrevCover!, g.bindTex(10, this.smearCanvas.tex[0]!));
    // Solid Bristle Q2 (261206-dui): the surface gather's paper tooth on the
    // free unit 11, and its two calibrations from bristles.ts. Bound
    // unconditionally like every other gather uniform — the neutral/extended
    // programs do not declare them (missing locations are null).
    gl.uniform1i(p.u.uPaper!, g.bindTex(11, this.paper.tex[0]!));
    // 261217-h8y: the committed base's coefficient attachment B on the free
    // unit 12 (base gathers only — the base wetAt reads its .a as the always-
    // wet cover weight and the union gates read it too). Absent from every
    // neutral gather, so the neutral path pays one prototype-safe check.
    if (this.basePickupActive()) gl.uniform1i(p.u.uBaseB!, g.bindTex(12, this.underlayBase!.tex[1]!));
    gl.uniform1f(p.u.uSolidToothLo!, SOLID_TOOTH_LO);
    gl.uniform1f(p.u.uSolidToothHi!, SOLID_TOOTH_HI);
    // 261222-fhh Law 1: the surface gather's deposit-burial inputs. uReliefRead
    // is the previous relief thickness on the free unit 13 (base gathers do not
    // declare these — missing locations are null). uBurialOn is the shared
    // surface + emboss + reliefReplace gate; uSolidBurialThick is this brush's
    // frozen T_bury. 261222-fhh Law 2: while a layer is open and burial is on,
    // unit 13 reads the equalized live relief field (liveReliefEq) so the
    // direct gather sees the same leveled sheet the display shows.
    // 261222-fhh-04a: with burial OFF the sampler is never read at runtime
    // (uBurialOn 0 gates the only fetch), but Chrome's feedback-loop check is
    // still static over the program's active samplers — binding this.relief
    // while bristleReliefPass / bristleReliefErode draw INTO this.relief
    // (emboss > 0 with Replace 0, or negative emboss, non-layer) dropped the
    // draw with INVALID_OPERATION. Non-burial / direct draws therefore read
    // reliefRead (never a draw target): byte-identical (uBurialOn 0) and the
    // non-direct relief path works again.
    if (p.u.uReliefRead) gl.uniform1i(p.u.uReliefRead, g.bindTex(13, this.layerOpen && this.burialOn() ? this.liveReliefEq!.tex[0]! : this.burialOn() && !this.directLevelActive() ? this.relief.tex[0]! : this.reliefRead.tex[0]!));
    gl.uniform1f(p.u.uHasReliefRead!, 1.0);
    gl.uniform1f(p.u.uBurialOn!, this.burialOn() ? 1 : 0);
    gl.uniform1f(p.u.uSolidBurialThick!, burialThickFor(this.brush.id));
    // 261225-gdd: the gather burial ramp gain (surface gather only — missing
    // locations are null on the neutral / extended gathers).
    gl.uniform1f(p.u.uReliefPressure!, clamp(this.params.reliefPressure, 0, 1));
    // Solid Bristle corrective (261206-gjh): the study stamp's contact
    // threshold. Every bundled and imported mask is a full 512² square, so the
    // sampler reads the whole U/V square; no geometry uniform is needed. The
    // surface gather is the only program that declares these; missing
    // locations are null.
    // quick 261207-hnq: the alpha pair now rides the engine's tuning bag; the
    // high value stays guarded above the low so the cutoff can never invert.
    gl.uniform1f(p.u.uTipAlphaLo!, this.solidTuning.alphaLo);
    gl.uniform1f(p.u.uTipAlphaHi!, Math.max(this.solidTuning.alphaHi, this.solidTuning.alphaLo + 1e-3));
    // 2026-12-07 + quick 261209-fze: the surface tip's sampler selector.
    // 1 = the Solid Bristle family's stroke-anchored study crops (keyed by
    // the TEXTURE alone — the arm stays exclusive to the family's own
    // crops); 0 = the shared non-study stroke-anchored arc sampler every
    // other bound tip takes, with the live tip rows applied. The neutral
    // and extended programs do not declare it (location is null).
    gl.uniform1f(p.u.uTipStudyRibbon!, isStudyTipTexture(this.brush.textureId) ? 1 : 0);
    // quick 261228-fmr: a photo-print dab never smears — the photo-base pixel
    // is the deposit, no carried colour is mixed in.
    if (this.dabPhotoPrint) gl.uniform1f(p.u.uSmear!, 0);
    else if (this.dabBlend) {
      // 261226-qeu: the Blend stroke replaces Pickup with its blend weight.
      gl.uniform1f(p.u.uSmear!, this.pickupResponse(blendWeight(this.params.blendStrength)));
    } else {
      gl.uniform1f(p.u.uSmear!, this.pickupResponse(this.params.pickup));
    }
    // quick 261228-jgk: a photo-print dab's print alpha reads the AUTHORED
    // stroke pressure (this.dabPhotoPrintPress), never the gather's contact
    // uPressure (pinned at 1 by Medium's pressureLink 0). Bound only on the
    // print-dab branch; programs that do not declare it ignore the null
    // location (the relief pass re-binds its own uEdgePress afterwards).
    // 2026-12-29 (photo opacity = brush opacity): the print alpha also carries
    // the Photo opacity (this.photoBaseOpacity) — the base pair is the
    // full-opacity photo, so the print composites like a brush at that opacity.
    if (this.dabPhotoPrint) {
      gl.uniform1f(p.u.uEdgePress!, this.dabPhotoPrintPress);
      gl.uniform1f(p.u.uPrintOpacity!, this.photoBaseOpacity);
    }
    gl.uniform1f(p.u.uSmearPeriodPx!, BRISTLE_SMEAR_PERIOD_PX);
    gl.uniform1f(p.u.uSmearCap!, BRISTLE_SMEAR_CAP);
    // 261126 (edge-leg): the hash arm is the law that shipped; the stroke
    // layer turns the smooth arm on after this bind. Default 0 keeps every
    // sheet-path program byte-identical.
    gl.uniform1f(p.u.uSmearSmooth!, 0);
    // 2026-11-26 (the artist's big-brush smoothing): one canonical-Size blend
    // (0 at 200 px, 1 at 300 px) drives both big-brush smoothings — the
    // smear's hash cells (uSmearSmoothBig) and the cap alpha's per-hair
    // stagger (uCapBlurBig). At or below 200 px both binds are exactly 0 and
    // the shipped laws stay verbatim.
    const bigSizePx = engineScaleToSize(this.params.size);
    const bigT = Math.min(1, Math.max(0,
      (bigSizePx - BRISTLE_BIG_FROM_PX) / (BRISTLE_BIG_TO_PX - BRISTLE_BIG_FROM_PX)));
    const bigBrush = bigT * bigT * (3 - 2 * bigT);
    gl.uniform1f(p.u.uSmearSmoothBig!, bigBrush);
    gl.uniform1f(p.u.uCapBlurBig!, bigBrush);
    // 261126-rov: the seeded interior displacement — the body's three-octave
    // fBm on the gather's run lookup. Inert on programs that do not read it
    // (missing locations are null). The seed is per-stroke, recorded in
    // beginBristles.
    gl.uniform1f(p.u.uDisplaceAmp!, BRISTLE_DISPLACE_AMP * this.params.fiberWarp);
    gl.uniform2f(p.u.uDisplaceCells!, BRISTLE_DISPLACE_CELLS_X, BRISTLE_DISPLACE_CELLS_Y);
    gl.uniform2f(p.u.uDisplaceSeed!, this.bristleDisplaceSeed[0], this.bristleDisplaceSeed[1]);
    gl.uniform2f(p.u.uDisplaceRim!, BRISTLE_DISPLACE_RIM_INNER, BRISTLE_DISPLACE_RIM_OUTER);
    // 2026-11-28 (Fibers): the drawn trellis — the three fiber proportions
    // and the flat-band level the value arm shifts by.
    gl.uniform1f(p.u.uFiberLine!, this.params.fiberLine);
    gl.uniform1f(p.u.uFiberCell!, this.params.fiberCell);
    gl.uniform1f(p.u.uFiberValue!, this.params.fiberValue);
    gl.uniform4f(p.u.uLevelA!, LEVEL_COEFFS[0]!, LEVEL_COEFFS[1]!, LEVEL_COEFFS[2]!, LEVEL_COEFFS[3]!);
    gl.uniform3f(p.u.uLevelB!, LEVEL_COEFFS[4]!, LEVEL_COEFFS[5]!, LEVEL_COEFFS[6]!);
    // 2026-11-20: the same-paint gate's reference — the BRUSH's palette, so
    // the drag never weakens as the carried colour drifts toward the canvas.
    // 261226-qeu: a Blend dab binds zero pigment coefficients.
    const pc = this.dabBlend ? ZERO_PIGMENT : this.pigment.coeffs;
    gl.uniform4f(p.u.uPigmentA!, pc[0]!, pc[1]!, pc[2]!, pc[3]!);
    gl.uniform3f(p.u.uPigmentB!, pc[4]!, pc[5]!, pc[6]!);
    // 261119-pod (Lever 1): the smear's wet gate normalises the snapshot's
    // cover alpha by the Body-0 ceiling, restoring the reference's ~1.0
    // interior wetness. The ceiling travels as a uniform so the shader never
    // re-types the floor the Engine already owns.
    gl.uniform1f(p.u.uBodyFloor!, BRISTLE_BODY_ALPHA_FLOOR);
    gl.uniform1f(p.u.uNow!, this.nowSec());
    gl.uniform1f(p.u.uWetSeconds!, this.params.wetSeconds);
    gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);
    // 261227-ctf: 1 = ignore the Blend paint mask (skip the blank-paper gate).
    gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);
    // 261227-e2b: 1 = the only base present is a photo base (the Ignore paint
    // mask OFF blank-paper gate reads the union cover weight).
    gl.uniform1f(p.u.uPhotoBase!, this.photoBaseBound() ? 1 : 0);
    if (this.dabPhotoPrint && this.photoBaseTarget) {
      // quick 261228-fmr: the photo-print source pair on the free units 14/15.
      gl.uniform1i(p.u.uPrintA!, g.bindTex(14, this.photoBaseTarget.tex[0]!));
      gl.uniform1i(p.u.uPrintB!, g.bindTex(15, this.photoBaseTarget.tex[1]!));
    }
  }

  /**
   * Post-UAT 2026-11-19 (GAP-1/GAP-2) — the bristle deposit is the
   * REFERENCE's one compositing operation, in coefficient space:
   *
   *   ink   <- ink · (1 − a) + carried · a        (att, then add)
   *   S     <- S   · (1 − a) + uScatter · a       (the same weight)
   *   cover <- cover · (1 − a) + α · a            (α = Body's film opacity)
   *
   * `a = gatherBristle(vUv).coverage` — the gather's own deposit weight, the
   * reference's `deposit`. Overlapping dabs therefore CONVERGE on the carried
   * colour instead of summing absorbances: the film's transmittance approaches
   * the paint's, the scattering channel cannot run away to white, and the
   * layer alpha is the very weight the paint moved by (times Body's opacity),
   * so it can never outrun the deposited colour. The erode pass is gone from
   * this path (the caller no longer runs `coverPass` for a bristle response):
   * Body is opacity here, not a mask.
   *
   * Four draws on one shared rect: the attenuation (ZERO, ONE_MINUS_SRC_COLOR
   * — the `coverageDeposit` idiom), the SAME attenuation on the settled pool
   * (the engine's canvas is ink + fixed, so the lerp's canvas half needs both),
   * the carried add (ONE, ONE) and the ONE coverage write (ONE,
   * ONE_MINUS_SRC_ALPHA, with the fragment's own coverage as the weight in the
   * alpha channel). The carried values are the ENGINE's seven absorbance
   * coefficients — averaged in coefficient space by the gather, never RGB
   * (D-28). `uScatter` is the ONE curve's `scatteringDeposit`, evaluated by the
   * caller; no fragment re-derives it.
   */
  private bristleInk(x: number, y: number, r: number, angle: number, bodyAlpha: number, pr: number, scatter: number, alongPx: number, endCap = false, replace = 0): void {
    const { gl, g } = this;
    // Same active/undo/dirty bookkeeping as brushInk and coverageDeposit:
    // this draw IS the deposit, so the rect is touched before anything lands.
    const rect = this.stampRect(x, y, r, this.dw, this.dh, 1.6);
    this.touch(rect);
    // 261119-pod (§3.3): copy the PRE-DAB canvas once, AFTER the rect
    // bookkeeping and BEFORE the first deposit draw, only at Pickup > 0 —
    // Pickup 0 skips the draw entirely and the weight is zero besides.
    // 261226-qeu: a Blend dab snapshots at blendStrength > 0 (blendStrength 0
    // never reaches stamp() at all).
    // quick 261228-fmr: a photo-print dab never snapshots (no smear, no pickup).
    if (!this.dabPhotoPrint) {
      if (this.dabBlend ? this.params.blendStrength > 0 : this.params.pickup > 0) this.bristleSnapshot(rect);
    }
    // 261125-kvl: while a stroke layer is open the dab lands on the LAYER —
    // the sheet stays untouched until the stroke-end merge. The guard sits
    // after the shared rect/snapshot bookkeeping so the undo tiles, the active
    // region and the smear all cover the dab exactly as on the shipped path.
    if (this.layerOpen && this.layerInk !== null && this.layerFilm !== null) {
      this.bristleLayerInk(rect, x, y, r, angle, bodyAlpha, pr, scatter, alongPx, endCap, replace);
      return;
    }
    const d = this.gatherProgram('bristleDeposit');
    d.bind();
    this.bindGather(d, x, y, r, angle, pr, alongPx, endCap);
    gl.uniform1f(d.u.uScatter!, scatter);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    // 1) ink *= (1 - a) and S *= (1 - a) — the lerp's first half.
    gl.uniform1i(d.u.uMode!, 1);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    g.draw(this.ink.read, rect);
    // 1b) The SETTLED half of the same lerp. The reference writes
    //     mix(canvas, carried, deposit) to ONE canvas; the engine's canvas
    //     is ink + fixed, so the settled film is displaced by the SAME
    //     weight — otherwise an opaque stroke could never cover dried paint
    //     (the display's transmittance is ink + fixed). Body does not appear
    //     in this draw: it is paint replacing paint, not order. Undo is the
    //     caller's, exactly as the non-bristle cover pass: `fixed` is
    //     protected once per stamp before the first dab.
    // 2026-12-29 orb-2: a photo-print dab COMPOSITES over the settled paint
    // (the watercolor photoInk parity — its ink multiplies the pool beneath
    // at Photo opacity instead of replacing it): the fixed pool is never
    // attenuated by the print.
    if (!this.dabPhotoPrint) g.draw(this.fixed, rect);
    // 2) + carried * a — the lerp's carried half.
    gl.uniform1i(d.u.uMode!, 0);
    gl.blendFunc(gl.ONE, gl.ONE);
    g.draw(this.ink.read, rect);
    gl.disable(gl.BLEND);
    // 3) cover <- cover*(1 - a) + bodyAlpha*g.alpha*a — ONE write per dab,
    //    the SAME weight as the ink, so the layer alpha tracks its paint.
    //    The lerp's AVERAGING over dabs is the ragged fringe itself (the
    //    artist's 2026-11-20 ruling): a MAX was tried and reverted — it
    //    jumped the channel to the strongest dab, every edge went smooth and
    //    hard, and Feather 0 lost its bristle texture along with Feather 100.
    // 2026-12-29 orb-2: a photo-print dab leaves the coverage channel alone
    // (watercolor photoInk parity): the base/paint beneath keeps its share —
    // the live display's underlay branch multiplies the committed base under
    // the print ink at (1 - cover).
    if (!this.dabPhotoPrint) {
      const c = this.gatherProgram('bristleCover');
      c.bind();
      this.bindGather(c, x, y, r, angle, pr, alongPx, endCap);
      gl.uniform1f(c.u.uCoverTarget!, bodyAlpha);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      g.draw(this.cover.read, rect);
      gl.disable(gl.BLEND);
    }
    // Solid Bristle Q2b (261206-gjh) + quick 261209-fze: the per-texel
    // surface law — a dedicated stamp of the RAW gather alpha (never
    // uCoverTarget·g.alpha), unioned into the sheet marker per dab:
    // dst = a + dst·(1 − a). Every SURFACE bristle deposit stamps the surface
    // law (Pen 1B deposits never touch the marker) with the SAME gather
    // permutation it deposited through, so the law can never drift from the
    // deposit.
    if (isSurfaceBristleResponse(this.brush)) {
      const m = this.gatherProgram('bristleMarker');
      m.bind();
      this.bindGather(m, x, y, r, angle, pr, alongPx, endCap);
      gl.uniform1f(m.u.uMarkerGain!, this.surfaceGain());
      gl.uniform1f(m.u.uMarkerBurial!, burialThickFor(this.brush.id));
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      g.draw(this.marker.read, rect);
      gl.disable(gl.BLEND);
      this.markerContent = true;
    }
  }

  /**
   * 261119-pod (§3.3) — the pre-dab snapshot. ONE gather-free copy draw over
   * the dab's rect, writing TWO attachments: 0 = inkA + fixedA (absorbance
   * 0..3), 1 = (inkB + fixedB).rgb with the COVER alpha in .a (the
   * reference's `canvas.a`). Five sources on units 0-4. The gather's smear
   * reads this pair; it is never read at Pickup 0 because the caller skips
   * this draw and the fragment's guard skips the samples.
   */
  private bristleSnapshot(rect: Rect): void {
    const { gl, g } = this;
    const p = this.basePickupActive()
      ? (this.bristleCanvasBase ??= this.g.program(S.bristleCanvasBaseFS))
      : this.programs.bristleCanvas!;
    p.bind();
    gl.disable(gl.BLEND);
    gl.uniform1i(p.u.uInkA!, g.bindTex(0, this.ink.read.tex[0]!));
    gl.uniform1i(p.u.uInkB!, g.bindTex(1, this.ink.read.tex[1]!));
    gl.uniform1i(p.u.uFixedA!, g.bindTex(2, this.fixed.tex[0]!));
    gl.uniform1i(p.u.uFixedB!, g.bindTex(3, this.fixed.tex[1]!));
    gl.uniform1i(p.u.uCover!, g.bindTex(4, this.cover.read.tex[0]!));
    // 261217-h8y: the converted base pair on the free units 5/6 — the base
    // snapshot adds c_base * (1 - cs) to the effective canvas.
    if (this.basePickupActive()) {
      gl.uniform1i(p.u.uBaseA!, g.bindTex(5, this.underlayBase!.tex[0]!));
      gl.uniform1i(p.u.uBaseB!, g.bindTex(6, this.underlayBase!.tex[1]!));
    }
    g.draw(this.smearCanvas, rect);
  }

  /**
   * 64-24 (D-24, §3.4): the touch stamp. One gather-free draw over the dab's
   * rect — the coverage channel this dab just wrote is the weight — mixing
   * the last-touch field toward `uNow` (SECONDS on the virtual clock) in the
   * WRITE half, then swapping the pair. Runs AFTER the deposit and its one
   * coverage write, so the next dab's carrier reads an honest age of the
   * paint it crosses.
   *
   * 64-26 (CR-03): the pair is a PING-PONG of two INDEPENDENT textures, so
   * the fragment's scissored writes leave the halves equal only inside the
   * just-stamped rect. Before this stamp, the engine carries the previous dab's rect
   * read-to-write; only then do texels outside the current dab keep their age.
   * Every whole-target write invalidates the carry.
   */
  private bristleTouch(x: number, y: number, r: number, angle: number): void {
    const { gl, g } = this;
    // 261126 (Spec 10 pickup leg): the layer path stamps EXACTLY like the
    // sheet path — 261125-kvl's early return made the layer's gather read
    // only the PRE-EXISTING wetness, so a stroke crossing settled paint
    // picked up nothing while Edge 0 (self-wetting per dab) dragged the same
    // paint in. The stamp is weighted by the SHEET's cover, i.e. the paint
    // the dab crosses — where the layer strokes over bare paper the weight is
    // 0 and the age is untouched; the stroke-end merge stamp (WR-01) is the
    // one that wets the layer's OWN film. The stamp rect is a dab rect, so
    // the stroke's tile protection reverts it with the paint (see the merge
    // stamp's induction below).
    // `angle` is accepted for signature symmetry with bristleInk: the touch
    // rect is the dab's axis-aligned stamp at the SAME extent (1.6).
    void angle;
    const t = this.programs.bristleTouch!;
    const rect = this.stampRect(x, y, r, this.dw, this.dh, 1.6);
    const carry = takeCarry(this.touchCarry);
    if (carry) g.blit(this.lastTouch.read.views[0]!, carry.x0, carry.y0, this.lastTouch.write.views[0]!, carry.x0, carry.y0, carry.x1 - carry.x0, carry.y1 - carry.y0);
    t.bind();
    gl.disable(gl.BLEND);
    gl.uniform1i(t.u.uTimes!, g.bindTex(0, this.lastTouch.read.tex[0]!));
    gl.uniform1i(t.u.uCover!, g.bindTex(1, this.cover.read.tex[0]!));
    gl.uniform1f(t.u.uNow!, this.nowSec());
    g.draw(this.lastTouch.write, rect);
    this.lastTouch.swap();
    // 64-26 (CR-03): the next dab carries THIS dab's rect, so the scissored
    // draw just made is the only difference between the halves.
    recordStamp(this.touchCarry, rect);
  }

  /**
   * 64-21: the three reservoir attachments, concatenated as half floats
   * (1 × BRISTLE_CAP RGBA each) — the probe's and the tests' window into the
   * per-bristle state. Order matches the reservoir layout documented in
   * `bristleCarrierFS`: carried 0..3, carried 4..6 + alpha, load/across/seed/jitter.
   */
  readBristles(): Uint16Array {
    const a = this.g.readHalf(this.bristles.read.views[0]!, 1, BRISTLE_CAP, 4);
    const b = this.g.readHalf(this.bristles.read.views[1]!, 1, BRISTLE_CAP, 4);
    const c = this.g.readHalf(this.bristles.read.views[2]!, 1, BRISTLE_CAP, 4);
    const out = new Uint16Array(a.length + b.length + c.length);
    out.set(a, 0);
    out.set(b, a.length);
    out.set(c, a.length + b.length);
    return out;
  }

  /**
   * 261125-kvl: the stroke-layer deposit — `bristleInk`'s two ink draws and
   * its ONE coverage write, retargeted at the open layer. The layer has no
   * settled pool, so the `fixed` draw is skipped; the cover write becomes the
   * THREE-attachment `bristleCoverLayerFS` (the shipped cover lerp at location
   * 0, the lateral coordinate `clamp(|across| / uLayerEdge, 0, 1)` kept as
   * a MIN at location 1, and Q2b's law channel — the raw gather alpha — at
   * location 2) with per-attachment blend state.
   *
   * The caller has already run `touch(rect)` and the Pickup snapshot, exactly
   * as on the shipped path (`bristleInk`'s shared prologue), so the undo
   * tiles, the active region and the smear cover this dab identically.
   */
  private bristleLayerInk(rect: Rect, x: number, y: number, r: number, angle: number, bodyAlpha: number, pr: number, scatter: number, alongPx: number, endCap: boolean, replace: number): void {
    const { gl, g } = this;
    // 261222-fhh Law 2: the previous dab's layer relief/film changes marked
    // liveReliefEq dirty — refresh that stale rect BEFORE this dab's writes so
    // every later read (display, gather) sees the committed bytes.
    if (this.liveReliefDirty !== null && this.layerStroke !== null) {
      const dirty = this.liveReliefDirty;
      this.liveReliefDirty = null;
      this.refreshLiveReliefEq(dirty, this.layerStroke);
    }
    // 261126 (edge-leg, Law 2): the deposit PING-PONGS — it samples the
    // layer's previous film (the smear's reference) and writes the other
    // half. Carry the previous dab's rect read-to-write first, so the write
    // half equals the film everywhere before this dab's scissored draws (the
    // touchCarry induction); the swap below restores `.read` as authoritative.
    const carry = takeCarry(this.layerInkCarry);
    if (carry) {
      for (let i = 0; i < 2; i++) {
        g.blit(this.layerInk!.read.views[i]!, carry.x0, carry.y0, this.layerInk!.write.views[i]!, carry.x0, carry.y0, carry.x1 - carry.x0, carry.y1 - carry.y0);
      }
    }
    const layerInk = this.layerInk!.read;   // the previous film (sampled)
    const layerOut = this.layerInk!.write;  // this dab's target (written)
    const d = this.gatherProgram('bristleDeposit');
    d.bind();
    this.bindGather(d, x, y, r, angle, pr, alongPx, endCap);
    // 261126 (edge-leg): the layer re-reads the same untouched sheet every
    // dab, so the sheet's per-bristle hash would freeze into the film as a
    // mosaic. The smooth arm keeps the hash's mean drag (smearWeight).
    gl.uniform1f(d.u.uSmearSmooth!, 1);
    // The smear's layer reference: the read half (the film before this dab),
    // plus the layer's accumulated film opacity — the under's transmittance
    // `1 - cover_L` (the same weight the merge applies to the sheet).
    gl.uniform1i(d.u.uPrevA!, g.bindTex(8, layerInk.tex[0]!));
    gl.uniform1i(d.u.uPrevB!, g.bindTex(9, layerInk.tex[1]!));
    gl.uniform1i(d.u.uPrevCover!, g.bindTex(10, this.layerFilm!.tex[0]!));
    gl.uniform1f(d.u.uScatter!, scatter);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    // 1) ink *= (1 - a) — the lerp's first half.
    gl.uniform1i(d.u.uMode!, 1);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    g.draw(layerOut, rect);
    // 2) + carried * a — the lerp's carried half, the SAME weight.
    gl.uniform1i(d.u.uMode!, 0);
    gl.blendFunc(gl.ONE, gl.ONE);
    g.draw(layerOut, rect);
    // The write half is now the film; make it the read half again. `recordStamp`
    // remembers the only rect the halves differ in, for the next dab's carry.
    this.layerInk!.swap();
    recordStamp(this.layerInkCarry, rect);
    // 3) the film: cover blended (the shipped law), the lateral MIN over the
    //    layer's covering dabs. Per-attachment state — WebGL2 cannot mix
    //    ONE_MINUS_SRC_ALPHA and MIN in one equation.
    const c = this.gatherProgram('bristleCoverLayer');
    c.bind();
    this.bindGather(c, x, y, r, angle, pr, alongPx, endCap);
    // Same smoothing as the deposit draw: the cover's smear target shares
    // the deposit's hash weight, so it must share the arm too.
    gl.uniform1f(c.u.uSmearSmooth!, 1);
    gl.uniform1f(c.u.uCoverTarget!, bodyAlpha);
    gl.uniform1f(c.u.uReplaceW!, replace);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    const blend = this.layerBlend();
    if (blend) {
      blend.blend(0, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      blend.equation(1, gl.MIN);
      // Q2b: attachment 2 is the law channel — the same union blend as the
      // cover (ONE, ONE_MINUS_SRC_ALPHA), never the MIN.
      blend.blend(2, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      g.draw(this.layerFilm!, rect);
      gl.blendEquation(gl.FUNC_ADD);
    } else {
      // WR-01 (261206-gjh): no per-draw-buffer blend anywhere. A view FBO
      // exposes only COLOR_ATTACHMENT0, so the MRT program would land its
      // fragment output 0 (the body/opacity-weighted cover payload) in every
      // view — including the law channel, putting uCoverTarget into the law.
      // Draw the cover through its view, then bind the SINGLE-output
      // bristleMarker program (o0 = the raw gather alpha) for attachment 2.
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.drawView(this.layerFilm!, 0, rect);
      const law = this.gatherProgram('bristleMarker');
      law.bind();
      this.bindGather(law, x, y, r, angle, pr, alongPx, endCap);
      gl.uniform1f(law.u.uMarkerGain!, this.surfaceGain());
      gl.uniform1f(law.u.uMarkerBurial!, burialThickFor(this.brush.id));
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.drawView(this.layerFilm!, 2, rect);
      // Attachment 1 (the lateral MIN field) has had no consumer since the
      // 2026-11-27 lateral retirement — `strokeLayerClearFS` resets it to 1
      // and nothing reads it — so its fallback draw is dropped rather than
      // kept alive for a dead channel.
    }
    gl.disable(gl.BLEND);
    this.layerRect = union(this.layerRect, rect);
    // 261222-fhh Law 2: this dab's film writes feed evalBase (coverage and
    // Replace weight) — mark the equalized live relief stale over its rect.
    this.liveReliefDirty = this.liveReliefDirty === null ? rect : union(this.liveReliefDirty, rect);
    // 261208-ize: the per-texel travel-direction field. Every texel the blur
    // can reach from this dab must carry this dab's LOCAL TANGENT — the same
    // tipStrokeAngle eachDab maintains for the tip frame, NEVER the brush
    // angle the gather rotates by — so the write rect grows by the blur
    // reach. The raw film change also invalidates the mirror over reach +
    // reach around the dab rect (a later refresh rewrites that union only).
    if (this.motionLayerActive()) {
      this.beginMotionMirror();
      if (this.mlbStrokeRadius <= 0) this.mlbStrokeRadius = r;
      const reach = this.mlbReachTexels();
      const grow = Math.ceil(reach) + 1;
      const dirRect = {
        x0: Math.max(0, rect.x0 - grow),
        y0: Math.max(0, rect.y0 - grow),
        x1: Math.min(this.dw, rect.x1 + grow),
        y1: Math.min(this.dh, rect.y1 + grow),
      };
      const q = this.programs.strokeLayerDir;
      q.bind();
      gl.disable(gl.BLEND);
      gl.uniform2f(q.u.uDirVec!, Math.cos(this.tipStrokeAngle), Math.sin(this.tipStrokeAngle));
      g.draw(this.layerDir!, dirRect);
      const spill = grow + Math.ceil(reach);
      const dirty = {
        x0: Math.max(0, rect.x0 - spill),
        y0: Math.max(0, rect.y0 - spill),
        x1: Math.min(this.dw, rect.x1 + spill),
        y1: Math.min(this.dh, rect.y1 + spill),
      };
      this.motionMirrorDirty = this.motionMirrorDirty === null ? dirty : union(this.motionMirrorDirty, dirty);
      this.motionMirrorFresh = false;
    }
  }

  /**
   * Grow the simulated region. With `save`, the tiles around `rect` are saved for undo
   * first: a step restores what its own dabs and fills touched (plus a margin for what
   * spread from them), while the rest of the sheet simply keeps drying. That keeps a
   * step's cost proportional to the stroke, not to everything that happens to be wet.
   */
  private touch(rect: Rect, wake = true, save = true) {
    if (rect.x1 <= rect.x0 || rect.y1 <= rect.y0) return;
    const next = union(this.active, rect);
    if (save) {
      const m = PROTECT_MARGIN;
      this.protectHistory(0, { x0: Math.max(0, rect.x0 - m), y0: Math.max(0, rect.y0 - m), x1: Math.min(this.dw, rect.x1 + m), y1: Math.min(this.dh, rect.y1 + m) }, this.snapshotLayers());
    }
    this.active = next;
    this.painted = union(this.painted, rect);
    this.everPainted = union(this.everPainted, rect);
    this.dirty = union(this.dirty, rect);
    if (wake) this.minAwakeUntil = Math.max(this.minAwakeUntil, this.clock() + 250);
  }

  private snapshotLayers() {
    // Positionally paired with allocateHistory()'s pool-0 formats and travel()'s
    // layer map (64-24's last-touch read half is FIFTH, Q2b's marker read half
    // is SIXTH, and 64-14's coverage is SEVENTH and last). The three lists grow
    // together or the history atlas copies the wrong layer.
    return [this.ink.read.views[0], this.ink.read.views[1], this.wet.read.views[0], this.relief.views[0], this.lastTouch.read.views[0], this.marker.read.views[0], this.cover.read.views[0]];
  }

  private drawSplat(t: Target, x: number, y: number, r: number, c0: number[], c1: number[], hardness: number, extent: number) {
    const { gl, g } = this;
    const p = this.programs.splat;
    p.bind();
    gl.uniform1f(p.u.uAspect, t.w / t.h);
    gl.uniform2f(p.u.uPoint, x, y);
    gl.uniform1f(p.u.uRadius, r);
    gl.uniform1f(p.u.uHardness, hardness);
    gl.uniform4fv(p.u.uColor0, c0);
    gl.uniform4fv(p.u.uColor1, c1);
    g.draw(t, this.stampRect(x, y, r, t.w, t.h, extent));
  }

  private splatInk(x: number, y: number, r: number, c0: number[], c1: number[], hardness: number) {
    const { gl } = this;
    const extent = hardness > 1.4 ? 2.2 : 3.2;
    this.touch(this.stampRect(x, y, r, this.dw, this.dh, extent));
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.drawSplat(this.ink.read, x, y, r, c0, c1, hardness, extent);
    gl.disable(gl.BLEND);
  }

  private splatWet(x: number, y: number, r: number, amount: number, hardness: number) {
    const { gl } = this;
    const extent = hardness > 1.4 ? 2.2 : 3.2;
    this.touch(this.stampRect(x, y, r, this.dw, this.dh, extent));
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    this.drawSplat(this.wet.read, x, y, r, [amount, 0, 0, 0], [0, 0, 0, 0], hardness, extent);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);
    this.wetPeak = Math.max(this.wetPeak * this.wetDecay(), amount);
    this.lastWet = this.clock();
  }

  private splatVelocity(x: number, y: number, r: number, vx: number, vy: number, force: number) {
    let fx = vx * force, fy = vy * force;
    const m = Math.hypot(fx, fy), vmax = 240;
    if (m > vmax) { fx *= vmax / m; fy *= vmax / m; }
    this.flowSpeed = Math.max(this.flowSpeed, Math.min(m, vmax));
    this.splatVelocityRaw(x, y, r, fx, fy);
  }

  private splatVelocityRaw(x: number, y: number, r: number, fx: number, fy: number) {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.drawSplat(this.velocity.read, x, y, r, [fx, fy, 0, 0], [0, 0, 0, 0], 1, 3);
    gl.disable(gl.BLEND);
  }

  private lift(x: number, y: number, r: number, angle: number, amount: number) {
    const { gl, g } = this;
    const b = this.liftBrush ?? this.brush;
    const rect = this.stampRect(x, y, r, this.dw, this.dh, 2);
    this.touch(rect);
    // 261028-k03 D1: Lift is the ONE tool that also reaches fixed pigment, so the
    // fixed pool is saved before the fixed draw (same per-dab margin as the mobile tiles).
    const m = PROTECT_MARGIN;
    this.protectHistory(1, { x0: Math.max(0, rect.x0 - m), y0: Math.max(0, rect.y0 - m), x1: Math.min(this.dw, rect.x1 + m), y1: Math.min(this.dh, rect.y1 + m) }, this.fixed.views);
    const p = this.programs.lift;
    p.bind();
    // 261028-k03c: the tip footprint binds exactly like drawStamp — the same
    // tip texture, aspect and angle the brush stamps use. uRound = 0 shaves
    // the silhouette to the tip's contour (the punch's LIFT_TIP_ROUND mirrors
    // this constant).
    gl.uniform1i(p.u.uTip, g.bindTex(0, this.tipTexture(b)));
    gl.uniform1f(p.u.uAspect, this.dw / this.dh);
    gl.uniform2f(p.u.uPoint, x, y);
    gl.uniform1f(p.u.uRadius, r);
    gl.uniform1f(p.u.uTipAspect, b.aspect);
    // quick 261116-inu: the lift brush falls back to this.brush, so the same
    // expression covers the punch's own tip and a textured brush's eraser end.
    gl.uniform1f(p.u.uTipRotation, (b.textureRotation ?? 0) * DEG);
    gl.uniform2f(p.u.uAxis, Math.cos(angle), Math.sin(angle));
    gl.uniform1f(p.u.uRound, 0);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    gl.uniform1f(p.u.uAmount, amount);
    g.draw(this.ink.read, rect);
    gl.uniform1f(p.u.uAmount, amount * 0.8);   // the tissue soaks up water too
    g.draw(this.wet.read, rect);
    gl.uniform1f(p.u.uAmount, amount);
    g.draw(this.fixed, rect);
    // 64-14: coverage is destroyed by Lift like paint and the thickness. The
    // same rect, the same amount last written above and the same ZERO /
    // ONE_MINUS_SRC_COLOR pair are exactly what liftFS erodes with, and the
    // pool-0 protection taken at the top of lift() is what makes it undoable.
    g.draw(this.cover.read, rect);
    // fixed pigment is dry by definition — no tissue water factor, the full amount.
    // Declared consequence: an explicit Dry is permanent for every tool except Lift.
    // Phase 64 (MED-14): thickness is destroyed by Lift like paint — the same
    // rect and the same amount under the ZERO / ONE_MINUS_SRC_COLOR pair still
    // bound here. Grain, roughness and jitter are off, so the eroded mask is
    // exactly the one liftFS erodes pigment with. Spec 06's cover pass reuses
    // this same draw with its own footprint.
    this.drawRelief(amount, x, y, r, angle, 0, 0, b, rect, 0, 0);
    gl.disable(gl.BLEND);
    // After the draw, so the preview observes exactly the dab the engine applied.
    this.callbacks.onLiftDab?.(x, y, r, amount, angle);
  }

  /* ----------------------------------------------------------- simulation */

  private dryTau() { return this.fixTimer > 0 ? 0.25 : 2 + (1 - this.params.dry) * 16; }

  /** HOLD-WET (261123-pee): a held sheet keeps its water — decay is bypassed
   *  READER-SIDE (a fix still flash-dries, hence the `fixTimer <= 0`). */
  private wetDecay() { return this.holdWet && this.fixTimer <= 0 ? 1 : Math.exp(-(this.clock() - this.lastWet) / 1000 / this.dryTau()); }

  /**
   * HOLD-WET (261123-vkb): the awake window's end. While the sheet is held,
   * the awake window after the LAST WET INPUT is capped at the visible settle
   * window (`aquarelleVisibleSettleTicks`, the same cap the bake and the
   * layer's cuisson use) and the sim then SLEEPS through the existing sleep
   * paths — no fix, no wetness decay, no mobile-to-fixed — so the dense wet
   * look freezes while staying blendable. The strict `Math.min` never extends
   * a natural window (a nearly-dry held sheet keeps its shorter one), and the
   * cap is measured from `lastWet`, never a pointer event. An unheld sheet
   * keeps today's window exactly.
   */
  private awakeUntil() {
    if (!this.holdWet) return this.wetUntil();
    return Math.min(this.wetUntil(), this.lastWet + aquarelleVisibleSettleTicks(this.params.dry * 100) * SETTLE_TICK_MS);
  }

  /** Time (ms) until standing water everywhere has dried below the threshold. */
  private wetUntil() {
    if (this.wetPeak <= WET_THRESHOLD) return this.lastWet;
    return this.lastWet + this.dryTau() * Math.log(this.wetPeak / WET_THRESHOLD) * 1000;
  }

  private beginStep(kind: StepKind, label: string) {
    this.dropFill();   // a new action ends a running fill; its remaining bands never land in this step
    this.autoFix = false;   // any newer action makes the settle-cap fix permanent
    this.strokeStepId = -1;
    if (!this.stepRecording) return;   // LIVE-SEED: the replay is not an artist action
    this.strokeStepId = this.history.begin({ kind, label }, this.currentMeta());
    this.notifyHistory();
  }

  /**
   * 2026-11-21 LIVE-SEED: the guarded form of `history.protect`. While step
   * recording is off there is either no step to save into or — worse — only
   * the step that was on the stack BEFORE the seed (resetSheet's 'clear'),
   * which the seed must not overwrite. Every protect call site goes through
   * here so the suppression cannot be defeated by a single missed site.
   */
  private protectHistory(p: number, rect: Rect, layers: WebGLFramebuffer[]) {
    if (!this.stepRecording) return;
    this.history.protect(p, rect, layers);
  }

  private step(dt: number) {
    const { gl, g, programs: P } = this;
    const fixing = this.fixTimer > 0;
    if (fixing) {
      this.fixTimer -= dt;
      if (this.fixTimer <= 0) {
        // everything has flash-dried: let the sim sleep so the next stroke starts
        // from a small active region (and a small undo snapshot)
        this.wetPeak = 0;
        this.minAwakeUntil = 0;
        this.painted = null;
      }
    }
    const vel = this.velocity;
    const simTexel = [1 / vel.w, 1 / vel.h];
    const texel = [1 / this.dw, 1 / this.dh];
    const flow = this.params.flow;
    const viscosity = this.params.viscosity;
    const rect = this.active!;

    P.advectVelocity.bind();
    gl.uniform1i(P.advectVelocity.u.uVelocity, g.bindTex(0, vel.read.tex[0]));
    gl.uniform1i(P.advectVelocity.u.uWet, g.bindTex(1, this.wet.read.tex[0]));
    gl.uniform2fv(P.advectVelocity.u.uTexel, simTexel);
    gl.uniform1f(P.advectVelocity.u.uDt, dt);
    gl.uniform1f(P.advectVelocity.u.uDissipation, Math.exp(-dt * (3.0 - flow * 2.4 + viscosity * 12.0)) * (fixing ? Math.exp(-dt * 7) : 1));
    g.draw(vel.write); vel.swap();

    P.curl.bind();
    gl.uniform1i(P.curl.u.uVelocity, g.bindTex(0, vel.read.tex[0]));
    gl.uniform2fv(P.curl.u.uTexel, simTexel);
    g.draw(this.curl);

    P.vorticity.bind();
    gl.uniform1i(P.vorticity.u.uVelocity, g.bindTex(0, vel.read.tex[0]));
    gl.uniform1i(P.vorticity.u.uCurl, g.bindTex(1, this.curl.tex[0]));
    gl.uniform2fv(P.vorticity.u.uTexel, simTexel);
    gl.uniform1f(P.vorticity.u.uCurlAmount, 4 + flow * 22);
    gl.uniform1f(P.vorticity.u.uDt, dt);
    g.draw(vel.write); vel.swap();

    P.divergence.bind();
    gl.uniform1i(P.divergence.u.uVelocity, g.bindTex(0, vel.read.tex[0]));
    gl.uniform2fv(P.divergence.u.uTexel, simTexel);
    g.draw(this.divergence);

    P.scale.bind();
    gl.uniform1i(P.scale.u.uTex, g.bindTex(0, this.pressure.read.tex[0]));
    gl.uniform1f(P.scale.u.uValue, 0.8);
    g.draw(this.pressure.write); this.pressure.swap();

    P.pressure.bind();
    gl.uniform1i(P.pressure.u.uDivergence, g.bindTex(1, this.divergence.tex[0]));
    gl.uniform2fv(P.pressure.u.uTexel, simTexel);
    for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(P.pressure.u.uPressure, g.bindTex(0, this.pressure.read.tex[0]));
      g.draw(this.pressure.write); this.pressure.swap();
    }

    P.gradient.bind();
    gl.uniform1i(P.gradient.u.uPressure, g.bindTex(0, this.pressure.read.tex[0]));
    gl.uniform1i(P.gradient.u.uVelocity, g.bindTex(1, vel.read.tex[0]));
    gl.uniform2fv(P.gradient.u.uTexel, simTexel);
    g.draw(vel.write); vel.swap();

    // water: dries on a timescale set by the DRY slider (flash-dries while fixing)
    P.advectWet.bind();
    gl.uniform1i(P.advectWet.u.uVelocity, g.bindTex(0, vel.read.tex[0]));
    gl.uniform1i(P.advectWet.u.uWet, g.bindTex(1, this.wet.read.tex[0]));
    gl.uniform2fv(P.advectWet.u.uSimTexel, simTexel);
    gl.uniform2fv(P.advectWet.u.uTexel, texel);
    gl.uniform1f(P.advectWet.u.uDt, dt);
    gl.uniform1f(P.advectWet.u.uDecay, this.holdWet && !fixing ? 1 : Math.exp(-dt / this.dryTau()));
    gl.uniform1f(P.advectWet.u.uSpread, 0.12 * (1 - viscosity * 0.9));
    g.draw(this.wet.write, rect); this.wet.swap();

    // fixing: mobile pigment (and its scattering) settles into the paper
    const settle = fixing ? 1 - Math.exp(-dt * 5) : 0;
    if (fixing) {
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      P.settle.bind();
      gl.uniform1i(P.settle.u.uInkA, g.bindTex(0, this.ink.read.tex[0]));
      gl.uniform1i(P.settle.u.uInkB, g.bindTex(1, this.ink.read.tex[1]));
      gl.uniform1f(P.settle.u.uSettle, settle);
      g.draw(this.fixed, rect);
      gl.disable(gl.BLEND);
    }

    // pigment: flows, bleeds and gathers at drying edges, only where wet
    const p = P.advectInk;
    p.bind();
    gl.uniform1i(p.u.uVelocity, g.bindTex(0, vel.read.tex[0]));
    gl.uniform1i(p.u.uInkA, g.bindTex(1, this.ink.read.tex[0]));
    gl.uniform1i(p.u.uInkB, g.bindTex(2, this.ink.read.tex[1]));
    gl.uniform1i(p.u.uWet, g.bindTex(3, this.wet.read.tex[0]));
    gl.uniform2fv(p.u.uSimTexel, simTexel);
    gl.uniform2fv(p.u.uTexel, texel);
    gl.uniform1f(p.u.uDt, dt);
    gl.uniform1f(p.u.uBleed, this.params.bleed);
    gl.uniform1f(p.u.uEdge, this.params.edge * 1.4);
    gl.uniform1f(p.u.uAspect, this.dw / this.dh);
    gl.uniform1f(p.u.uKeep, 1 - settle);
    gl.uniform3f(p.u.uBrush, this.brushNow.x, this.brushNow.y, this.brushNow.r);
    g.draw(this.ink.write, rect); this.ink.swap();

    // 64-14: coverage advects with the pigment — the same mobility gate, back-
    // trace and four face fluxes, on its single channel, into the cover pair.
    // No keep factor: settlement must never reduce coverage (a dried white
    // film keeps its opacity). Units 0/1/2 are free here — the ink advect's
    // bindings belonged to its own program.
    //
    // 64-20: units 3-7 carry the combined film the gate reconstructs. The ink
    // leaves are read AFTER its swap, so this is the post-advect mobile layer
    // plus the single fixed target — the exact film displayFS reconstructs —
    // and the paper is read with the display's own granulation literal.
    P.advectCover.bind();
    gl.uniform1i(P.advectCover.u.uVelocity, g.bindTex(0, vel.read.tex[0]));
    gl.uniform1i(P.advectCover.u.uCover, g.bindTex(1, this.cover.read.tex[0]));
    gl.uniform1i(P.advectCover.u.uWet, g.bindTex(2, this.wet.read.tex[0]));
    gl.uniform1i(P.advectCover.u.uInkA, g.bindTex(3, this.ink.read.tex[0]));
    gl.uniform1i(P.advectCover.u.uInkB, g.bindTex(4, this.ink.read.tex[1]));
    gl.uniform1i(P.advectCover.u.uFixedA, g.bindTex(5, this.fixed.tex[0]));
    gl.uniform1i(P.advectCover.u.uFixedB, g.bindTex(6, this.fixed.tex[1]));
    gl.uniform1i(P.advectCover.u.uPaper, g.bindTex(7, this.paper.tex[0]));
    gl.uniform2fv(P.advectCover.u.uSimTexel, simTexel);
    gl.uniform2fv(P.advectCover.u.uTexel, texel);
    gl.uniform1f(P.advectCover.u.uDt, dt);
    gl.uniform1f(P.advectCover.u.uBleed, this.params.bleed);
    gl.uniform1f(P.advectCover.u.uEdge, this.params.edge * 1.4);
    gl.uniform1f(P.advectCover.u.uAspect, this.dw / this.dh);
    gl.uniform1f(P.advectCover.u.uGranulation, this.params.granulation * 0.55);
    gl.uniform3f(P.advectCover.u.uBrush, this.brushNow.x, this.brushNow.y, this.brushNow.r);
    g.draw(this.cover.write, rect); this.cover.swap();

    this.dirty = union(this.dirty, rect);
  }

  /**
   * The active rect grows blindly each frame so the wet front can creep; left alone it
   * would cover the sheet in a minute, and every undo step would have to save all of
   * it. Now and then, find where there is actually water and cut the rect down to that.
   */
  private trimActive() {
    const a = this.active;
    if (!a) return;
    const { gl, g } = this;
    const m = this.wetMask;
    const p = this.programs.wetMask;
    p.bind();
    gl.uniform1i(p.u.uWet, g.bindTex(0, this.wet.read.tex[0]));
    gl.uniform2f(p.u.uBlock, 1 / m.w, 1 / m.h);
    gl.uniform1f(p.u.uThreshold, WET_THRESHOLD);
    g.draw(m);
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
    gl.readPixels(0, 0, m.w, m.h, gl.RGBA, gl.UNSIGNED_BYTE, this.maskPixels);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let x0 = m.w, y0 = m.h, x1 = -1, y1 = -1;
    const px = this.maskPixels;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (!px[(y * m.w + x) * 4]) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    let next: Rect | null = null;
    if (x1 >= 0) {
      const wet = {
        x0: Math.max(0, x0 * MASK_BLOCK - MASK_MARGIN), y0: Math.max(0, y0 * MASK_BLOCK - MASK_MARGIN),
        x1: Math.min(this.dw, (x1 + 1) * MASK_BLOCK + MASK_MARGIN), y1: Math.min(this.dh, (y1 + 1) * MASK_BLOCK + MASK_MARGIN),
      };
      const r = { x0: Math.max(a.x0, wet.x0), y0: Math.max(a.y0, wet.y0), x1: Math.min(a.x1, wet.x1), y1: Math.min(a.y1, wet.y1) };
      if (r.x1 > r.x0 && r.y1 > r.y0) next = r;
    }
    if (next && next.x0 === a.x0 && next.y0 === a.y0 && next.x1 === a.x1 && next.y1 === a.y1) return;
    // the part being dropped was updated into alternating halves: make them agree before it is left alone
    const w = a.x1 - a.x0, h = a.y1 - a.y0;
    for (const d of [this.ink, this.wet])
      d.read.views.forEach((v, i) => g.blit(v, a.x0, a.y0, d.write.views[i], a.x0, a.y0, w, h));
    if (next) this.active = next; else this.sleep();
  }

  /** Make both halves of the ping-pong buffers identical, then stop simulating. */
  private sleep() {
    const rect = this.active;
    if (rect) {
      const { g } = this;
      const w = rect.x1 - rect.x0, h = rect.y1 - rect.y0;
      for (const d of [this.ink, this.wet])
        d.read.views.forEach((v, i) => g.blit(v, rect.x0, rect.y0, d.write.views[i], rect.x0, rect.y0, w, h));
    }
    for (const d of [this.velocity, this.pressure]) { this.g.clearTarget(d.read); this.g.clearTarget(d.write); }
    this.active = null;
    // HOLD-WET (261123-pee, 261123-vkb): a held sheet keeps its peak so the
    // Water gate stays open after the sim sleeps; the water itself was never
    // decayed. While held, `awakeUntil` bounds the awake window at the visible
    // settle cap, so this sleep lands at that cap — the dense wet look freezes
    // with no fix, no decay and no mobile-to-fixed.
    if (!this.holdWet) this.wetPeak = 0;
    this.flowSpeed = 0;
  }

  /* -------------------------------------------------------------- display */

  /**
   * Quick 261220-ibm: the active Emboss row as a per-stroke gain (0..1 over
   * the fixed solid reference, clamped — a negative signed erase-emboss never
   * paints a surface). Same arithmetic the display applied before, now bound
   * at every marker write so the RGBA16F marker carries each stroke's own
   * amplitude (G lane) and burial thickness (B lane, 261222-fhh Law 1).
   */
  private surfaceGain(): number {
    return Math.max(0, Math.min(1, this.params.emboss)) / SOLID_EMBOSS_REFERENCE;
  }

  /**
   * 261222-fhh Law 1: the ONE burial-law gate — a surface brush with both
   * Emboss > 0 and Relief replace > 0. Drives uBurialOn (deposit burial) and
   * (in later plans) the equalization path.
   */
  private burialOn(): boolean {
    return isSurfaceBristleResponse(this.brush) && this.params.emboss > 0 && this.params.reliefReplace > 0;
  }

  /**
   * 261222-fhh Law 2: the direct level path is active for the open stroke —
   * a non-layer surface stroke beginLevel marked directLevel while burial is
   * on. Drives bindGather's unit-13 source (reliefRead — the per-dab pre-dab
   * relief copy — instead of the live sheet relief).
   */
  private directLevelActive(): boolean {
    return this.stroke !== null && this.stroke.directLevel && this.burialOn();
  }

  private drawDisplay(target: Target | null, view: { x: number; y: number; w: number; h: number }, scissor: Rect | null, flat = false, mode: number = MODE.screen, texture = true, includeOpenLayer = false) {
    const { gl, g } = this;
    // 261125-kvl (SPIKE 006): while an Edge stroke's layer is OPEN the live
    // compositor shows the layer's band mix (displayLayerFS). `target === null`
    // is the on-screen render; an export passes its own target and binds the
    // shipped program (stroke-only readback) unless the caller opts into the
    // live-screen composite (`includeOpenLayer` — the Play bake's mid-stroke
    // capture, so a partially fed stroke is visible before its merge).
    const layerLive = (target === null || includeOpenLayer) && this.layerOpen && this.layerInk !== null
      && this.layerFilm !== null && this.layerRelief !== null;
    // Solid Bristle Q2b (261206-gjh) + quick 261209-fze: the blended surface
    // permutation is picked per DRAW by content for every surface bristle
    // stroke (Pen 1B keeps the neutral pick — a pen stroke never sets the
    // marker) — the sheet's per-texel marker, or the live bristle layer
    // before its merge — and its per-texel weight decides which texels read
    // the surface. A marker-empty non-bristle sheet keeps the shipped
    // neutral program by construction.
    const solidPick = this.markerContent || (layerLive && isSurfaceBristleResponse(this.brush));
    // 261222-fhh Law 2: the surface+layer display reads the equalized live
    // relief field (unit 7 override below) — refreshed from the stale dirty
    // rect BEFORE the read so live = committed.
    const surfaceLayerDraw = layerLive && solidPick;
    // 261208-ize: a live bristle motion stroke binds its blur MIRROR
    // instead of the raw layer — the SAME targets the merge commits. The
    // refresh is incremental; a clean mirror is reused.
    const motion = layerLive && this.motionLayerActive() && this.motionInk !== null && this.motionFilm !== null;
    if (motion) this.refreshMotionMirror();
    if (surfaceLayerDraw && this.liveReliefDirty !== null && this.layerStroke !== null) {
      const dirty = this.liveReliefDirty;
      this.liveReliefDirty = null;
      this.refreshLiveReliefEq(dirty, this.layerStroke);
    }
    let p = layerLive ? this.programs.displayLayer : this.programs.display;
    if (solidPick) {
      this.surfacePrograms ??= {
        surface: this.g.program(S.displaySurfaceFS),
        surfaceLayer: this.g.program(S.displaySurfaceLayerFS),
      };
      p = layerLive ? this.surfacePrograms.surfaceLayer : this.surfacePrograms.surface;
    }
    p.bind();
    gl.uniform1i(p.u.uInkA, g.bindTex(0, this.ink.read.tex[0]));
    gl.uniform1i(p.u.uInkB, g.bindTex(1, this.ink.read.tex[1]));
    gl.uniform1i(p.u.uFixedA, g.bindTex(2, this.fixed.tex[0]));
    gl.uniform1i(p.u.uFixedB, g.bindTex(3, this.fixed.tex[1]));
    gl.uniform1i(p.u.uWet, g.bindTex(4, this.wet.read.tex[0]));
    gl.uniform1i(p.u.uPaper, g.bindTex(5, this.paper.tex[0]));
    gl.uniform4f(p.u.uView, view.x, view.y, view.w, view.h);
    gl.uniform2f(p.u.uTexel, 1 / this.dw, 1 / this.dh);
    gl.uniform1f(p.u.uGranulation, this.params.granulation * 0.55);
    // FIX 2c: 0.8 is the pen-work edge crispener. It is baked into the eight
    // identity baselines, all non-bristle, so those keep exactly 0.8; a sheet
    // with bristle content turns it OFF (0), letting a bristle edge read as
    // the real 50 % → 10 % fade the gather's softness band produces.
    gl.uniform1f(p.u.uEdgeDarken, this.bristleContent ? 0 : 0.8);
    // Display polish (261119-pod follow-up): a sheet carrying bristle content
    // softens the PAINT film by one texel of 5-tap average. The gather deposits
    // near-binary coverage, so the rim reads as a stair step; the tap average
    // restores the sub-pixel falloff without touching the paper. Non-bristle
    // sheets keep 0 and stay byte-identical.
    // The polish follows the Feather global: Feather 0 must read as NO feather
    // (a hard edge), so the film softener is off there and reaches its full
    // 0.55 only at Feather 1.
    gl.uniform1f(p.u.uFilmBlur, this.bristleContent ? BRISTLE_FILM_BLUR : 0);
    gl.uniform1f(p.u.uFlat, flat ? 1 : 0);
    gl.uniform3fv(p.u.uDesk, DESK);
    gl.uniform1i(p.u.uMode, mode);
    this.paperUniforms(p, this.paperPreset, texture ? this.paperStrength : 0);
    const ref = mode === MODE.screen && !flat && this.refVisible ? this.ref : null;
    gl.uniform1f(p.u.uRefOpacity, ref ? this.refOpacity : 0);
    // the sampler needs a texture bound either way; the paper stands in when there is none
    gl.uniform1i(p.u.uRef, g.bindTex(6, ref ? ref.tex : this.paper.tex[0]));
    // Phase 64: the paint thickness field takes texture unit 7 (0-6 are taken).
    gl.uniform1i(p.u.uRelief, g.bindTex(7, this.relief.tex[0]));
    if (surfaceLayerDraw) {
      // 261222-fhh Law 2: the surface+layer program reads the EQUALIZED field
      // on unit 7 (the same unit, so the bindTex sequence stays intact).
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, this.liveReliefEq.tex[0]!);
    }
    // SPIKE 001: the pigment layer's composited coverage takes unit 8.
    gl.uniform1i(p.u.uCover, g.bindTex(8, this.cover.read.tex[0]));
    // 2026-11-21: the committed-sheet underlay is a LIVE-COMPOSITOR-ONLY seam.
    // `target === null` is the on-screen render; every export passes its own
    // canvas and must stay stroke-only (the stored/captured sheet format).
    const underlayLive = target === null && mode === MODE.pigment && this.underlayTex !== null;
    gl.uniform1i(p.u.uUnderlay, g.bindTex(9, this.underlayTex ?? this.paper.tex[0]));
    gl.uniform1f(p.u.uUnderlayOn, underlayLive ? 1 : 0);
    // Degrees become radians once, at this boundary — the shader reads radians.
    const lightAz = (this.light.azimuth * Math.PI) / 180;
    const lightEl = (this.light.elevation * Math.PI) / 180;
    gl.uniform1f(p.u.uLightAzimuth, lightAz);
    gl.uniform1f(p.u.uLightElevation, lightEl);
    gl.uniform1f(p.u.uLightIntensity, this.light.intensity);
    gl.uniform1f(p.u.uReliefBump, RELIEF_BUMP);
    // 261128-fm3: the Blinn half-vector H = normalize(L + V), V = (0,0,1) —
    // built once per draw and uploaded as ONE vec3 (the shader never normalizes
    // per fragment). Elevation is clamped 0..90 by setLight, so lz is in [0,1]
    // and hLen is at least 1 — no zero-length guard is needed.
    const lx = Math.cos(lightEl) * Math.cos(lightAz);
    const ly = Math.cos(lightEl) * Math.sin(lightAz);
    const lz = Math.sin(lightEl);
    const hLen = Math.hypot(lx, ly, lz + 1);
    gl.uniform3f(p.u.uSpecHalf, lx / hLen, ly / hLen, (lz + 1) / hLen);
    const r = this.refRect;
    gl.uniform4f(p.u.uRefRect, r.x, r.y, r.w, r.h);
    // the shadow grows with the sheet on screen, within a range that always reads as paper on a desk
    const shadow = mode === MODE.screen && !target ? clamp(Math.min(view.w, view.h) / this.dpr * 0.05, 14, 48) * this.dpr : 0;
    gl.uniform1f(p.u.uShadow, shadow);
    gl.uniform1f(p.u.uDpr, this.dpr);
    if (layerLive) {
      // The open stroke's own film, units 10-13 (0-9 are taken). The global
      // transparency amount rides here too — the shared bindGather push never
      // reaches a display program, and the merge binds it through
      // bindLayerAlpha at the same value, so the display and the commit read
      // ONE law (the shader's shared lateralWeight).
      gl.uniform1i(p.u.uLayerA, g.bindTex(10, motion ? this.motionInk!.read.tex[0] : this.layerInk!.read.tex[0]));
      gl.uniform1i(p.u.uLayerB, g.bindTex(11, motion ? this.motionInk!.read.tex[1] : this.layerInk!.read.tex[1]));
      gl.uniform1i(p.u.uLayerCover, g.bindTex(12, motion ? this.motionFilm!.tex[0] : this.layerFilm!.tex[0]));
      gl.uniform1i(p.u.uLayerRelief, g.bindTex(13, motion ? this.motionFilm!.tex[1] : this.layerRelief!.tex[0]));
      this.bindLayerAlpha(p);
      // quick 261128-r9p: the same Edge-blur uniforms the three merge passes
      // bind, so the live surface and the commit evaluate ONE filter law.
      this.edgeBlurUniforms(p);
    }
    if (solidPick) {
      // Q2b/corrective + quick 261220-ibm: the surface amplitude is PER STROKE
      // — each stroke's gain was written into the RGBA16F marker's G lane at
      // paint time (through surfaceGain), and the display derives solidAmp per
      // texel from the marker itself. Since 261222-fhh the B lane carries the
      // gain-weighted burial thickness numerator (and the live layer arm
      // unions its own open gain + uSolidLiveBurial here). The solid film is
      // deposited at a fixed reference, never at the paint-time row. The live
      // layer arm unions its own open gain here; the committed sheet already
      // carries its numerator.
      gl.uniform1i(p.u.uMarker, g.bindTex(14, this.marker.read.tex[0]));
      // quick 261207-hnq: the Medium panel's tuning bag drives the surface
      // law's live calibration — one bind per row, no shader recompile.
      gl.uniform1f(p.u.uSolidFilmScale!, this.solidTuning.filmScale);
      gl.uniform1f(p.u.uSolidReliefUnits!, this.solidTuning.reliefUnits);
      gl.uniform1f(p.u.uSolidShadeLift!, this.solidTuning.shadeLift);
      gl.uniform1f(p.u.uSolidCavity!, this.solidTuning.cavity);
      gl.uniform1f(p.u.uSolidGloss!, this.solidTuning.gloss);
      gl.uniform1f(p.u.uSolidPaperDepth!, this.solidTuning.paperDepth);
      // 261222-fhh UAT: the fond-alignment flag (DOM paperSheet under the live
      // canvas) — the surface shader pre-compensates modes 4/2 when it is 1.
      gl.uniform1f(p.u.uPaperFond!, this.paperFondAligned ? 1 : 0);
      // quick 261222-tgt: the paper-level emboss amplitude (the paper tooth
      // never rides the stroke's Emboss gain).
      gl.uniform1f(p.u.uPaperEmboss!, this.paperEmboss);
      if (layerLive) gl.uniform1f(p.u.uSolidLive, isSurfaceBristleResponse(this.brush) ? 1 : 0);
      if (layerLive) gl.uniform1f(p.u.uSolidLiveGain, this.surfaceGain());
      // 261222-fhh Law 1: the open layer stroke's own burial thickness T_bury
      // (the live layer arm unions its own gain and its own burial law).
      if (layerLive) gl.uniform1f(p.u.uSolidLiveBurial!, burialThickFor(this.brush.id));
      // The layer surface program reads the law channel even at uSolidLive 0:
      // the bind accompanies the program pick, not the brush id.
      if (layerLive) gl.uniform1i(p.u.uLayerLaw, g.bindTex(15, motion ? this.motionFilm!.tex[2] : this.layerFilm!.tex[2]));
    }
    // Phase 67 UAT (normal-detail mix): the decal normal-detail target. Units
    // 10-13 belong to the open layer's four samplers and 14-15 to the surface
    // pick's marker + law channel; a free unit exists for every draw a decal
    // can appear in (exports never open a layer). The one occupied
    // combination (live layer + surface pick) points the sampler at unit 0
    // (inkA) and switches the detail off — a live engine never carries a
    // decal normal (the deposits are bake-only).
    const decalNormalUnit = !layerLive ? 10 : solidPick ? -1 : 14;
    if (decalNormalUnit >= 0) {
      gl.uniform1i(p.u.uDecalNormal, g.bindTex(decalNormalUnit, this.decalNormal !== null ? this.decalNormal.tex[0] : this.paper.tex[0]));
    } else {
      gl.uniform1i(p.u.uDecalNormal, 0);
    }
    gl.uniform1f(p.u.uDecalNormalOn, this.decalNormal !== null && decalNormalUnit >= 0 ? 1 : 0);
    g.draw(target, scissor, this.canvasSize);
  }

  private render() {
    if (!this.dirtyAll && !this.dirty) return;
    let rect: Rect | null = null;
    if (!this.dirtyAll && this.dirty) {
      const v = this.view, d = this.dirty;
      rect = {
        x0: Math.floor(v.x + (d.x0 / this.dw) * v.w) - 2, y0: Math.floor(v.y + (d.y0 / this.dh) * v.h) - 2,
        x1: Math.ceil(v.x + (d.x1 / this.dw) * v.w) + 2, y1: Math.ceil(v.y + (d.y1 / this.dh) * v.h) + 2,
      };
    }
    // The compositor surface shows the sheet as a real paint layer (pigment
    // alpha); the literal `transparent` mode stays the opaque capture format.
    this.drawDisplay(null, this.view, rect, false, this.compositorLayer ? MODE.pigment : MODE.screen);
    this.dirty = null;
    this.dirtyAll = false;
  }

  /* ------------------------------------------------------------ main loop */

  private schedule() {
    if (this.manual || this.destroyed) return;
    if (!this.raf) {
      // The rAF timestamp is performance.now-based; the ENGINE clock may be a
      // seed clock handed off mid-session (LIVE-SEED 2026-11-21), so the dt
      // base must ride the SAME axis `frame(now)` receives.
      this.lastFrame = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = clamp((now - this.lastFrame) / 1000, 1 / 240, 1 / 30);
    this.lastFrame = now;
    this.brushNow.r = 0;

    this.processInput(dt);

    // The awake window is ENGINE-clock arithmetic (minAwakeUntil / lastWet are
    // clock stamps), so it must be compared on the engine clock — the rAF
    // `now` is performance.now only until a seed clock replaces it
    // (LIVE-SEED 2026-11-21). Under the default clock both readings agree.
    const clockNow = this.clock();
    const awake = this.active !== null &&
      (this.stroke !== null || this.fixTimer > 0 || clockNow < this.minAwakeUntil || clockNow < this.awakeUntil());
    if (awake) {
      // Grow the simulated region as fast as the wet front can move: slow diffusive
      // creep plus a share of the (decaying) flow speed
      this.flowSpeed *= Math.exp(-dt * (3.0 - this.params.flow * 2.4));
      // (velocity is masked to ~0 at the wet front, so the front itself only creeps)
      this.growCarry += 0.4 + Math.min(3, 0.15 * this.flowSpeed * dt * (this.dw / this.velocity.w));
      const grow = Math.floor(this.growCarry);
      if (grow > 0) {
        this.growCarry -= grow;
        const a = this.active!;
        this.touch({ x0: Math.max(0, a.x0 - grow), y0: Math.max(0, a.y0 - grow), x1: Math.min(this.dw, a.x1 + grow), y1: Math.min(this.dh, a.y1 + grow) }, false, false);
      }
      this.step(dt);
      if (this.fixTimer <= 0 && ++this.maskCounter >= MASK_EVERY) { this.maskCounter = 0; this.trimActive(); }
    }
    this.render();
    // a stroke that ran the undo memory dry dropped old steps: the list should say so
    if (this.history.evictions !== this.seenEvictions) this.notifyHistory();
    if (!awake && this.active) this.sleep();
    if (awake || this.stroke) this.schedule();
  };
}
