// ============================================================
//  toothGate.ts — Phase 67 (PROJ-15, D-06) + 261220-gs6: the shared
//  thickness-gated paper-tooth gate law.
//
//  The CPU executable spec for the ONE TOOTH_GATE_GLSL snippet that
//  displaySource interpolates (via toothHelpers), and the TS twin of
//  the display toothVisibility gate. Chosen clauses of Claude's
//  discretion (D-06):
//   - gate curve: 1 − smoothstep(0, 1, above) on the clamped input;
//   - engine quantity: the paint's OWN thickness (the relief field
//     texture(uRelief, uv).x), never the coverage channel.
//
//  The law:
//   toothGate(above) = 1 − smoothstep(0, 1, above)
//   toothVisibility(thickness) = toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
//
//  Full tooth at thickness 0 (bare paper), exactly 0 at and above
//  TOOTH_BURIAL_THICKNESS (thick / stacked impasto shows only its own
//  relief). Non-finite input fails closed: toothGate -> 0 (no tooth),
//  toothVisibility -> 0 (no tooth).
//  No imports (no cycle with decalRelief.ts).
// ============================================================

/** Clamp a value to 0..1. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/** Smoothstep 0..1 curve: t*t*(3 - 2*t) on a clamped t. */
function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

/**
 * The thickness-gated paper-tooth factor: 1 − smoothstep(0, 1, above).
 * Full tooth (1) at above 0, exactly 0 at above 1, clamped outside 0..1;
 * non-finite input fails closed to 0 (no tooth).
 */
export function toothGate(above: number): number {
  if (!Number.isFinite(above)) return 0
  return 1 - smooth(clamp01(above))
}

/**
 * 261220-gs6: the raw relief-field thickness at which the paper tooth is
 * fully buried. Measured on the solid film: median 0.006397 keeps ≈0.10 of
 * the tooth, p90 0.007744 ≈0.004, p99 0.008881 = 0 (fully buried).
 */
export const TOOTH_BURIAL_THICKNESS = 0.008

/**
 * The thickness-gated paper-tooth visibility: toothGate(clamp01(thickness /
 * TOOTH_BURIAL_THICKNESS)). Full tooth at thickness 0 (bare paper), exactly 0
 * at and above TOOTH_BURIAL_THICKNESS; non-finite thickness fails closed to 0.
 */
export function toothVisibility(thickness: number): number {
  if (!Number.isFinite(thickness)) return 0
  return toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
}

// ============================================================
//  261222-fhh — relief grain leveling (Law 1 + Law 2).
//
//  Law 1: MEDIUM_BURIAL_THICKNESS — the frozen per-response table of the
//  raw relief-field thickness at which the Medium surface's own deposited
//  film fully buries the paper tooth (T_bury = clamp(0.28 * peak_p1,
//  0.004, 0.025), measured at p = 1.0). Unknown ids / non-surface brushes
//  fall back to LEGACY_BURIAL_THICKNESS = 0.008 (the gs6 solid-film burial
//  thickness, kept as the neutral/legacy default).
//
//  Law 2: LEVEL_BASE / REPLACE_KEEP_BASE feed evalBase (GLSL twin in
//  TOOTH_GATE_GLSL): a new stroke equalizes the old relief toward the
//  local painted mean (tAvgS) instead of zeroing it, then keeps tAvgS *
//  REPLACE_KEEP_BASE at full replace weight. The per-stroke equalization
//  radius is frozen at pointerdown: clamp(radiusStartPx * LEVEL_RADIUS_FACTOR,
//  LEVEL_RADIUS_MIN_PX, LEVEL_RADIUS_MAX_PX) — the same value feeds the
//  direct unified shader and the layer merge so both paths match.
// ============================================================

/** 261222-fhh Law 1: frozen Medium burial-thickness table (raw relief units). */
export const MEDIUM_BURIAL_THICKNESS: Record<string, number> = {
  'bristle-round': 0.0173,
  'bristle-acrylic': 0.0084,
  'bristle-impasto-soft': 0.025,
  'bristle-impasto-hard': 0.025,
  'bristle-chalk': 0.0172,
  'bristle-fiber-soft': 0.004,
  'bristle-solid': 0.0069,
  'bristle-solid-paint': 0.0068,
}

/** Unknown / non-surface brushes: legacy burial thickness (the gs6 constant). */
export const LEGACY_BURIAL_THICKNESS = 0.008

/** The burial thickness for a brush id: table entry or the legacy default. */
export function burialThickFor(id: string): number {
  return MEDIUM_BURIAL_THICKNESS[id] ?? LEGACY_BURIAL_THICKNESS
}

/** 261222-fhh Law 2: equalization level (fraction of the local mean reached). */
export const LEVEL_BASE = 0.85

/** 261222-fhh Law 2: the local mean kept at full replace weight. */
export const REPLACE_KEEP_BASE = 0.92

/** 261222-fhh Law 2: frozen per-stroke level radius factor (doc px from the start radius). */
export const LEVEL_RADIUS_FACTOR = 0.45
export const LEVEL_RADIUS_MIN_PX = 4
export const LEVEL_RADIUS_MAX_PX = 20

/** GLSL mix(x, y, a) twin: x*(1 - a) + y*a. */
function mix(a: number, b: number, t: number): number {
  return a * (1 - t) + b * t
}

/**
 * TS twin of the evalBase GLSL helper: mix the old relief toward the local
 * painted mean (tAvgS) by level * coverage, then toward tAvgS * keep by
 * replace weight. Identity at cov 0 / repW 0; tAvgS at cov 1 / level 1.
 */
export function evalBase(
  tS: number,
  tAvgS: number,
  cov: number,
  repW: number,
  lvl: number,
  keep: number,
): number {
  const tEq = mix(tS, tAvgS, clamp01(lvl * cov))
  return mix(tEq, tAvgS * keep, clamp01(repW))
}

/** 261222-fhh Law 2: the frozen per-stroke equalization radius in doc px. */
export function levelRadiusPx(radiusStartPx: number): number {
  return Math.min(LEVEL_RADIUS_MAX_PX, Math.max(LEVEL_RADIUS_MIN_PX, radiusStartPx * LEVEL_RADIUS_FACTOR))
}

// ============================================================
//  261222-fhh — TS twins of the GLSL helpers in TOOTH_GATE_GLSL
//  (shaders.ts), for probe/report arithmetic only. Same algebra:
//  GLSL smoothstep(e0, e1, x) clamps t = (x - e0) / (e1 - e0) then
//  applies t*t*(3 - 2*t); visRelief and visColorFn are the Law 1
//  paper-tooth visibility curves at a texel's own thickness T for a
//  burial thickness b; paintedWeight is the sampleOldMean tap weight
//  (a tap only counts when painted).
// ============================================================

/** GLSL smoothstep(e0, e1, x): clamped t*t*(3 - 2*t). */
function glslSmoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0))
  return smooth(t)
}

/** TS twin of visRelief: full tooth at T <= 0.05*b, zero at T >= b. */
export function visRelief(T: number, b: number): number {
  return 1 - glslSmoothstep(0, 1, clamp01((T - 0.05 * b) / Math.max(0.95 * b, 1e-5)))
}

/** TS twin of visColorFn: colour paper-grain visibility, closing at 1.45*b. */
export function visColorFn(T: number, b: number): number {
  return 1 - glslSmoothstep(0, 1, clamp01((T - 0.25 * b) / Math.max(1.2 * b, 1e-5)))
}

/** TS twin of paintedWeight: 9-tap sampleOldMean weight — painted when t > 0.50*b. */
export function paintedWeight(t: number, b: number): number {
  return glslSmoothstep(0, 0.5 * b, t)
}

// ============================================================
//  261222-sdc — the thickness pressure taper: the ONE pressure authority
//  for the relief deposit. A light pen lays no thickness: 0 below
//  RELIEF_TAPER_P_LO 0.25, 0.28 exactly at RELIEF_TAPER_P_HI 0.60 (the
//  T_bury anchor), 1 exactly at full pressure (equal to the old
//  full-press factor). Engine's `reliefPress = reliefTaper(pr)` replaces
//  the old pressure floor at both reliefAmount sites; the SOLID_HEIGHT
//  gather burial ramp shares the 0.25 / 0.60 anchors.
// ============================================================

/** 261222-sdc: the thickness reached at P_HI (the T_bury anchor, p = 0.60). */
export const RELIEF_TAPER_LOW = 0.28

/** 261222-sdc: below this pressure the taper is 0 (a light pen lays no thickness). */
export const RELIEF_TAPER_P_LO = 0.25

/** 261222-sdc: the upper ramp anchor — 0.28 exactly here, 1 at p >= 1. */
export const RELIEF_TAPER_P_HI = 0.60

/** 261222-sdc: the remaining share of the ramp (1 - LOW = 0.72). */
export const RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW

/**
 * 261222-sdc thickness pressure taper: 0 below 0.25, 0.28 exactly at 0.60,
 * 1 exactly at 1. Two smoothstep segments share the 0.25 / 0.60 anchors
 * with the SOLID_HEIGHT gather burial ramp (smoothstep(0.25, 0.60, uPressure)).
 */
export function reliefTaper(p: number): number {
  const q = clamp01(p)
  return (
    RELIEF_TAPER_LOW * glslSmoothstep(RELIEF_TAPER_P_LO, RELIEF_TAPER_P_HI, q) +
    RELIEF_TAPER_HIGH * glslSmoothstep(RELIEF_TAPER_P_HI, 1, q)
  )
}

// ============================================================
//  261222-vo7 — the Medium edge-thickness ridge: a raised impasto lip
//  on the stroke's own contour, asymmetric with pen tilt. The edge term
//  sits ON TOP of the gather's coverage a (never replaces it):
//    edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e
//  (revision 1's pressure curve — see the pressure-split block below)
//  with e = ridgeEdge(across, a, tiltAcross) (shaders.ts RIDGE_GLSL):
//  the tip-aware inward band smoothstep(1 - RIDGE_WIDTH, 1, |across|)
//  scaled by the masked coverage a and the tilt side factor
//  clamp(1 + TILT_ASYMMETRY * uTiltAcross * sign(across), 0, 2).
//  No tilt -> uTiltAcross 0 -> factor 1 both sides. reliefEdge 0
//  multiplies the whole edge term by 0 (identity).
//
//  Tilt twins: the recorded sample tilt (tx, ty) enters the engine as
//  s.azimuth = atan2(-ty, tx), so the tilt direction is (tx, -ty)/m and
//  the across coordinate is the dab's uAxis: tiltAcross = magnitude *
//  dot((tx, -ty)/m, uAxis). Below TILT_THRESHOLD_DEG (12) the pen is
//  treated as vertical (0).
// ============================================================

/**
 * 261222-vo7: edge-term multiplier against uAmount (the edge thickness gain).
 * Revision 2 (artist UAT 2026-12-23 — "the edge have not higher height than
 * the flow"): calibrated 2.0 -> 128.0. The measured response is strongly
 * sub-linear — the surface gather's deposit-burial feedback (261222-fhh Law 1)
 * raises the rim band's threshold as its own thickness grows. Probe row 11
 * ladder l100 edge-vs-interior contrast at p = 1:
 *   gain   2.0 -> 0.265 acrylic / 0.256 impasto-hard
 *         24.0 -> 0.383 / 0.269
 *         64.0 -> 0.495 / 0.274
 *         96.0 -> 0.562 / 0.276
 *        128.0 -> 0.624 / 0.278 (chosen; impasto-hard sits on its plateau —
 *                its interior is 0.083 thick and its rim band is buried)
 * 128 keeps the pressureSplit monotone law intact (p=1 minus p=0.5 contrast
 * rise 0.077 acrylic / 0.028 impasto-hard vs monotoneTol 1e-3; extrapolated
 * crossover ~190) while higher gains barely move the plateau.
 */
export const RIDGE_GAIN = 128.0

/** 261222-vo7: lateral band width in |across| units, inward from 1.0. */
export const RIDGE_WIDTH = 0.18

/** 261222-vo7: the tilt side asymmetry — favored side scale 1 + ASYMMETRY * |uTiltAcross|. */
export const TILT_ASYMMETRY = 0.8

/** 261222-vo7: below hypot(tx, ty) <= this the tilt is treated as 0 (degrees). */
export const TILT_THRESHOLD_DEG = 12

/** 261222-vo7: hypot / this, clamped to 0..1, is the tilt magnitude. */
export const TILT_MAG_REFERENCE = 60

/** 261222-vo7 tilt magnitude: 0 at/below TILT_THRESHOLD_DEG, else min(1, hypot / TILT_MAG_REFERENCE). */
export function tiltMagnitude(tx: number, ty: number): number {
  const m = Math.hypot(tx, ty)
  return m <= TILT_THRESHOLD_DEG ? 0 : Math.min(1, m / TILT_MAG_REFERENCE)
}

/** 261222-vo7 tilt across a dab axis: magnitude * dot((tx, -ty)/hypot, axis). */
export function tiltAcross(tx: number, ty: number, axisX: number, axisY: number): number {
  const m = Math.hypot(tx, ty)
  if (m <= TILT_THRESHOLD_DEG) return 0
  const mag = Math.min(1, m / TILT_MAG_REFERENCE)
  return mag * ((tx / m) * axisX + (-ty / m) * axisY)
}

// ============================================================
//  261222-vo7 revision — the ridge pressure split (artist UAT
//  2026-12-23): pressure must drive the global thickness LESS strongly
//  than the edge thickness. Two cooperating curves:
//   - ridgePress(p): the edge-term pressure curve, clamp01(p) **
//     RIDGE_PRESS_POW — steeper than linear, so the lip's own pressure
//     sensitivity is stronger than the base deposit's. GLSL twin is in
//     RIDGE_GLSL (shaders.ts), multiplied into edgeTerm in place of the
//     plain uPressure factor.
//   - ridgeBasePress(p, reliefEdge): the base deposit's pressure taper.
//     Identity at reliefEdge 0 (returns reliefTaper(p) bit-for-bit) and
//     unchanged at or below RELIEF_TAPER_P_HI (the smoothstep is 0);
//     above the 0.60 anchor the base is damped by RIDGE_BASE_SPLIT *
//     reliefEdge so a full-pressure stroke's interior thins while the
//     lip keeps its own curve (the contrast no longer collapses).
//  Engine.ts feeds reliefAmount (the base deposit, never the smoothRelief
//  dig) from ridgeBasePress.
// ============================================================

/** 261222-vo7 revision: the edge-term pressure curve exponent (edge steeper than base). */
export const RIDGE_PRESS_POW = 2

/** 261222-vo7 revision: the base share removed at full pressure when reliefEdge is 1. */
export const RIDGE_BASE_SPLIT = 0.25

/** TS twin of GLSL ridgePress: clamp01(p) ** RIDGE_PRESS_POW. */
export function ridgePress(p: number): number {
  if (!Number.isFinite(p)) return 0
  return Math.pow(clamp01(p), RIDGE_PRESS_POW)
}

// ============================================================
//  quick 261228-jgk — the pen-pressure print opacity curve (artist UAT
//  2026-12-28): the photo-print alpha reads the AUTHORED stroke pressure
//  (uEdgePress), never the gather's contact uPressure (pinned at 1 by
//  Medium's pressureLink 0). printPress(p) = clamp01(p / PRINT_PRESS_FULL)
//  ** PRINT_PRESS_POW (quick 261228-moi: the full-reach divisor — a firm
//  pen press reaches full print before the hardware ceiling): continuous
//  and monotone — light press prints faint / translucent, repeated passes
//  accumulate toward opaque, a strong press prints 100 %, zero pressure
//  deposits nothing; non-finite input fails closed to 0. The GLSL twin is
//  declared in BRISTLE_PRINT_UNIFORMS (shaders.ts) and is what PRINT_ALPHA
//  multiplies.
// ============================================================

/** quick 261228-jgk: the print-alpha pressure curve exponent. */
export const PRINT_PRESS_POW = 2

/**
 * quick 261228-moi: the pressure at which the print reaches full alpha —
 * the full-reach divisor of printPress. The simulated mouse/touch pressure
 * (simPressure 0.9..1) is >= FULL, so mouse/touch prints at exactly 1; a
 * firm pen press (80 % of the pen range) reaches 1; a light press stays
 * faint (0.4 -> 0.25, 0.2 -> 0.0625).
 */
export const PRINT_PRESS_FULL = 0.8

/** TS twin of GLSL printPress: clamp01(p / PRINT_PRESS_FULL) ** PRINT_PRESS_POW. */
export function printPress(p: number): number {
  if (!Number.isFinite(p)) return 0
  return Math.pow(clamp01(p / PRINT_PRESS_FULL), PRINT_PRESS_POW)
}

/**
 * 261222-vo7 revision: the base deposit pressure taper with the ridge split.
 * reliefEdge 0 returns reliefTaper(p) exactly (the legacy taper, byte-
 * identity); otherwise reliefTaper(p) is damped above RELIEF_TAPER_P_HI by
 * RIDGE_BASE_SPLIT * reliefEdge * smoothstep(P_HI, 1, p).
 */
export function ridgeBasePress(p: number, reliefEdge: number): number {
  const t = reliefTaper(p)
  if (!(reliefEdge > 0)) return t
  const s = clamp01(reliefEdge) * glslSmoothstep(RELIEF_TAPER_P_HI, 1, clamp01(p))
  return t * (1 - RIDGE_BASE_SPLIT * s)
}

// ============================================================
//  261223-nih — the water dilution law: the per-dab multiplicative
//  thickness erode the wet tools lay on their own wet footprint.
//  dilute = clamp(RELIEF_DILUTE_GAIN * wetAmount, 0, RELIEF_DILUTE_MAX);
//  relief <- relief * (1 - dilute * m(x)), drawn through the erode blend
//  (ZERO / ONE_MINUS_SRC_COLOR) AFTER the wet pass inside the same wet
//  stamp rect. wetAmount = the exact amount the dab hands to the wet
//  draw (the Water tool's amp, the watercolor brush's wet); m(x) = the
//  wet stamp's own footprint (same radius, angle, grain, grainThr and
//  round). Engine.ts gates the brush path on brushGroupOf(b) ===
//  'watercolor'; the Water tool case is its own gate. Medium surface
//  responses and Pen 1B (group 'acrylic') pass dilute 0 -> no draw,
//  byte-identical. Starting values — calibrated once on probe row 12 +
//  live UAT, then recorded; never retune them to force a probe pass
//  after the fact.
// ============================================================

/** 261223-nih: per-dab thickness dilution per unit wet amount. */
export const RELIEF_DILUTE_GAIN = 0.25

/** 261223-nih: the per-dab dilution ceiling (relief loses at most this per dab). */
export const RELIEF_DILUTE_MAX = 0.5

/** TS twin of the water dilution law: clamp(GAIN * wetAmount, 0, MAX); non-finite -> 0. */
export function reliefDilute(wetAmount: number): number {
  if (!Number.isFinite(wetAmount)) return 0
  return Math.min(RELIEF_DILUTE_MAX, Math.max(0, RELIEF_DILUTE_GAIN * wetAmount))
}

// ============================================================
//  261225-gdd — the pressure→thickness gain: the ONE curve
//  wrapped around the deposit pressure authority (reliefTaper /
//  ridgeBasePress) at both reliefAmount sites, and around the
//  SOLID_HEIGHT gather burial ramp's own smoothstep (the GLSL
//  twin reads uReliefPressure). t = canonical reliefPressure / 100,
//  r = the effective base press (1 for a pressure-invariant solid
//  response).
//    t <= 0.5: gain = 2t * r
//    t >= 0.5: gain = r + (2t - 1) * (1 - r)
//  Anchors: 0 -> 0 whatever the pressure; 0.25 -> 0.5 * r;
//  0.5 -> r bit-for-bit (the default, today's look); 0.75 ->
//  0.5 + 0.5 * r; 1 -> exactly 1 whatever the pressure.
//  Non-finite t falls back to r. The edge-thickness ridge's
//  ridgePress(uEdgePress) is the ONLY exempt pressure curve.
// ============================================================

/** 261225-gdd: the neutral pressure→thickness gain (canonical 50 / engine 0.5). */
export const RELIEF_PRESSURE_DEFAULT = 0.5

/**
 * 261225-gdd pressure→thickness gain: 2t*r below the midpoint, then the
 * remaining share (1 - r) ramps in above it. At 0.5 bit-exact r; at 1
 * exactly 1; at 0 zero; non-finite t returns r.
 */
export function thicknessGain(t: number, r: number): number {
  if (!Number.isFinite(t)) return r
  const q = clamp01(t)
  return q <= 0.5 ? 2 * q * r : r + (2 * q - 1) * (1 - r)
}
