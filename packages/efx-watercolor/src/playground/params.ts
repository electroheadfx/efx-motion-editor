// ============================================================
//  params.ts — the ONE canonical ↔ vendor Params mapping.
//
//  Record stores CANONICAL AQUA-04 globals (size 1..800 px, the
//  other seven 0..100). Live and bake BOTH map through
//  toEngineParams() so the two halves cannot drift (A1/A2).
//  Never store the mapped 0..1 values in the payload.
//
//  64-22: every slider member is 0..100 and maps to 0..1 through
//  this file — EXCEPT `wetSeconds`, the one canonical member in
//  SECONDS (1..30, §3.4/§6), which is forwarded as-is with a
//  one-second floor and must never be divided by 100.
//
//  Quick 261123-hr5: `emboss` is SIGNED — canonical -100..100 onto
//  engine -1..1. The sign IS the law (above 0 deposits thickness,
//  below 0 erodes it), so its clamp keeps the negative half; the
//  clamp lives here and nowhere else.
// ============================================================

import type { Params } from './Engine'

/**
 * The 8 AQUA-04 globals as the UI records them, plus the Lift strength and
 * the Phase 64 medium keys (viscosity, body, emboss, then 64-22's feather,
 * pickup, refill and the seconds-valued wetSeconds, then Spec 10's edgeFade
 * and edgeFalloff, then quick 261128-r9p's edge-blur pair, then quick
 * 261220-owk's progressive Replace amount beside Emboss).
 */
export interface AquarelleCanonicalParams {
  size: number
  water: number
  load: number
  flow: number
  bleed: number
  dry: number
  edge: number
  granulation: number
  /**
   * 261028-k03b: Lift (eraser) strength 0..100. 22 is the pre-strength
   * hardcoded per-dab amount (0.22), so every recorded stroke without the
   * key keeps its exact old erase on replay.
   */
  lift: number
  /**
   * Phase 64 (v2.2.0): how thick the medium is, 0..100. 0 is the neutral
   * default — a project painted before the key existed renders
   * byte-identically. The engine raises water-motion dissipation and
   * lowers its diffusion floor from this one value.
   */
  viscosity: number
  /**
   * Phase 64 (v2.2.0): how much a covering stroke replaces the settled paint
   * under it, 0..100. 0 is neutral (no cover pass) — declared here, consumed
   * by its own plan.
   */
  body: number
  /**
   * Phase 64 (v2.2.0), revised by quick 261123-hr5: how strongly a stroke
   * changes the paint thickness, -100..100. 0 is neutral (flat paint);
   * positive deposits relief, negative SUBTRACTS it (smoothing a dry impasto
   * while keeping the paint). The sign is a per-stroke recorded-bag property;
   * a medium record never carries a negative emboss.
   */
  emboss: number
  /**
   * Quick 261220-owk: the progressive per-stroke Replace amount, 0..100. 0 is
   * the neutral additive deposit; 100 planes the underlayer through the dab's
   * own coverage and leaves the dab's slab; values between level partially.
   * The engine maps it to the 0..1 replace lambda.
   */
  reliefReplace: number
  /**
   * Quick 261222-vo7: the Medium edge-thickness ridge, 0..100. 0 is the neutral
   * deposit (no rim; byte-identical); 50 is the eight Medium presets' default;
   * 100 is the full raised lip. The engine maps it to the 0..1 reliefEdge.
   */
  reliefEdge: number
  /**
   * Quick 261225-gdd: how pen pressure adds paint thickness, 0..100. 0 lays
   * no thickness whatever the pressure; 50 is neutral (today's ramp — the
   * eight Medium presets' default); 100 is max thickness whatever the
   * pressure. The engine maps it to the 0..1 reliefPressure (thicknessGain).
   */
  reliefPressure: number
  /**
   * Quick 261226-qeu (the 2026-12-25 artist ruling): the Blend tool's blend
   * weight, 0..100. 0 = inert stroke (no touch, no snapshot, no draw), 100 =
   * full weight. The engine normalises it to 0..1, runs it through blendWeight
   * and pickupResponse, and feeds the result to the carrier's uPickupRate and
   * the gather's uSmear — the Blend stroke is the pigment-free Medium stroke.
   */
  blendStrength: number
  /**
   * Quick 261226-qeu: the Blend tool's dilution, 0..100. Dilution widens the
   * shared brush footprint: blendSpread(dilution) = 1 + 0.5 x dilution (0
   * keeps the tip footprint 1:1, 100 widens it 1.5x), multiplying the brush
   * radius in radius() case 'blender'. The engine normalises it to 0..1.
   */
  dilution: number
  /**
   * Quick 261227-ctf: the Blend tool's paint-mask option, 0..100, default 100
   * (ON). 100 = ignore the paint mask: the engine maps it to the
   * uBlendIgnoreMask uniform 1 and the three gather-consumer shaders skip the
   * uBlend blank-paper gate, so the carried canvas colour deposits onto blank
   * pixels through the convex lerp (blank far from paint stays blank: carried
   * 0). 0 = OFF: the gate runs (the 261226-qeu masked law, byte-identical).
   * The engine normalises it to 0..1; the shader gate requires
   * uBlendIgnoreMask < 0.5.
   */
  blendIgnoreMask: number
  /**
   * 64-22 (D-22, §6): the gather's coverage-band width, 0..100. Widens the
   * §4.4 softness band on a bristle response; non-bristle responses never
   * read it. 0 is the §6 `paint.softness` band (0.09).
   */
  feather: number
  /**
   * 64-22, revised by 261119-pod (D-A) (§3.1, §3.3, §6): how much paint a
   * bristle picks up from the sheet it crosses, 0..100. 100 is the
   * reference's §6 `mixing.pickup` default, mapped 1:1 onto the engine's 1.0 —
   * ONE knob for the §3.1 carrier pickup and the §3.3 deposit smear.
   */
  pickup: number
  /**
   * 64-22 (§3.1, §6): how fast a bristle refills from the brush's own load,
   * 0..100. 60 is the reference's §6 `mixing.refill` default.
   */
  refill: number
  /**
   * 64-22 (§3.4, §6): the last-touch wetness lifetime in SECONDS (1..30).
   * This is the ONE canonical member that is not normalised — it is
   * forwarded as seconds with a 1-second floor, never divided by 100.
   * 7 is the §6 `mixing.wetSeconds` default. Consumed by 64-24.
   */
  wetSeconds: number
  /**
   * Spec 10: how transparent the mark's border reads, 0..100. Scales the
   * per-stroke layer's LATERAL ALPHA — the stroke's own deposited alpha —
   * from the fade band to the silhouette; the core keeps the layer's full
   * paint. 0 is neutral: every recorded stroke without the key replays
   * byte-identically, and amount 0 bypasses the layer entirely (no target
   * allocated, no merge submitted). Bristle responses only.
   */
  edgeFade: number
  /**
   * Spec 10: where the edge fade sits, 0..100. 50 is linear; 0 reads broad
   * (the fade reaches mid-width) and 100 reads rim (the fade hugs the
   * silhouette). Inert while `edgeFade` is 0.
   */
  edgeFalloff: number
  /**
   * Quick 261128-r9p: how much the stroke's silhouette softens, 0..100 — a
   * SPATIAL redistribution of the deposited film at the rim (never the retired
   * lateral-opacity law). The pair (with `edgeBlurFalloff`) is mass-conserving:
   * what leaves a rim texel lands back on its pair-symmetric neighbour. 0 is
   * neutral by branch — the layer gate stays closed and every recorded stroke
   * without the key replays byte-identically. Bristle responses only; the
   * acrylic record owns the UI rows.
   */
  edgeBlur: number
  /**
   * Quick 261128-r9p: how deep the edge blur reaches in from the silhouette,
   * 0..100. 50 is the neutral band. Inert while `edgeBlur` is 0.
   */
  edgeBlurFalloff: number
  /**
   * Spec 11 (re-indexed 2026-11-27): the Feather-noise break-up slider,
   * 0..100. 0 is a CLEAN edge — the shipped Feather raggedness is scaled to
   * zero; 20 is neutral, the delivered base look (and the default), and the
   * only value that runs the shipped neutral program; 40 / 60 / 100 rise
   * through light, medium and the full three-scale break-up. Above 20 the
   * mark erodes inward and never paints beyond the base silhouette. Bristle
   * responses only.
   */
  featherNoise: number
  /**
   * Spec 11: the shape bias of the feather's opening, 0..100. Reuses the
   * shipped `edgeFalloffExponent` shape; 50 is the shipped opening (the
   * `pow` is skipped, so the shipped bytes survive). Inert at `featherNoise`
   * 0 (the clean edge has no opening to shape); it still shapes the opening
   * at every break-up value.
   */
  featherFalloff: number
  /**
   * 2026-11-28 (the Fibers section): the drawn bristle trellis.
   * `fiberWarp` scales the seeded run-lattice displacement, 0..100 — 100 is
   * the shipped wave, 0 a straight lattice. The three fiber arms overlay the
   * brush's own per-bristle lanes on the deposit: `fiberLine` continuous
   * absorbance lanes (row band 0..70), `fiberCell` the pickup field's 6-px
   * along cells (row band 0..30), `fiberValue` pigment-value lanes. All four
   * are bristle-only and 0/100 defaults keep the shipped mark byte-identical.
   */
  fiberWarp: number
  fiberLine: number
  fiberCell: number
  fiberValue: number
}

export const DEFAULT_CANONICAL_PARAMS: Readonly<AquarelleCanonicalParams> = Object.freeze({
  size: 12,
  water: 50,
  load: 50,
  flow: 50,
  bleed: 50,
  dry: 50,
  edge: 50,
  granulation: 50,
  lift: 22,
  viscosity: 0,
  body: 0,
  emboss: 0,
  reliefReplace: 0,
  reliefEdge: 0,
  reliefPressure: 50,
  // Quick 261226-qeu: the Blend defaults — half blend weight, half dilution.
  blendStrength: 50,
  dilution: 50,
  // Quick 261227-ctf: default ON — ignore the paint mask (skip the blank-paper gate).
  blendIgnoreMask: 100,
  feather: 0,
  pickup: 100,
  refill: 60,
  wetSeconds: 7,
  edgeFade: 0,
  edgeFalloff: 50,
  // quick 261128-r9p: blur 0 keeps the layer gate closed (the neutral
  // record paints the shipped mark byte-identically); falloff 50 is the
  // neutral band.
  edgeBlur: 0,
  edgeBlurFalloff: 50,
  // Spec 11 re-index (artist ruling 2026-11-27k): 20 is the delivered base
  // look — the neutral program — so a fresh session paints the shipped mark.
  featherNoise: 20,
  featherFalloff: 50,
  // 2026-11-28 (Fibers): the shipped displacement at full, the overlay off.
  fiberWarp: 100,
  fiberLine: 0,
  fiberCell: 0,
  fiberValue: 0,
})

function num(v: number | undefined, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback
}

/**
 * Phase 64: the medium keys this milestone adds (viscosity first) are the
 * only clamped ones. A typed canonical value can overshoot its slider
 * track; the engine uniforms must never see an out-of-range number
 * (T-64-01). Clamping lives here, in the ONE mapping, and nowhere else.
 */
function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

/**
 * Quick 261123-hr5 (signed Emboss): the one signed clamp in the ONE mapping.
 * Emboss is -100..100 canonical onto -1..1 engine; a typed value can overshoot
 * either end of its track, but the engine branch must only ever see -1..1.
 */
function clampSignedUnit(v: number): number {
  return v < -1 ? -1 : v > 1 ? 1 : v
}

/**
 * Legacy top-bar domain. Every value at or below 80 keeps the exact
 * pre-400 mapping so recorded strokes render unchanged; the former
 * 33..80 band was already flat at the 1.0 vendor ceiling.
 */
export const LEGACY_SIZE_MAX_PX = 80
/** Largest size the Stroke Settings track shows. */
export const SIZE_MAX_PX = 800
/** Vendor footprint scale at 800 px: ~10x the footprint of an 80 px stroke. */
export const SIZE_SCALE_AT_MAX = 2.04795
/** Typed values may exceed the 800 px track; this safety ceiling keeps the
 *  vendor's exponential footprint finite (≈30k px) for absurd entries. */
const SIZE_SCALE_HARD_MAX = 4

/**
 * Canonical px → vendor footprint scale. Exported for the app's pixel-true
 * size helper (quick 261116-inu), whose inverse must mirror this law exactly.
 *
 * quick 261116-inu / Task 7: the former `Math.max(0, ...)` floor on the
 * sub-32 branch is REMOVED per the locked decision "The engine's size floor is
 * removed" — a negative canonical now maps linearly, so a real 1 px footprint
 * is reachable (Round at 1080 needs canonical ≈ −48.9). No recorded stroke can
 * hold a negative canonical, so every non-negative value maps byte-identically
 * to HEAD; the 32..80 flat band and the 80..800 band are untouched.
 */
export function sizeToEngineScale(sizePx: number): number {
  if (sizePx <= 32) return sizePx / 32
  if (sizePx <= LEGACY_SIZE_MAX_PX) return 1
  const t = (sizePx - LEGACY_SIZE_MAX_PX) / (SIZE_MAX_PX - LEGACY_SIZE_MAX_PX)
  return Math.min(SIZE_SCALE_HARD_MAX, 1 + t * (SIZE_SCALE_AT_MAX - 1))
}

/**
 * The exact inverse of {@link sizeToEngineScale} for the 80..800 band (the
 * 32..80 flat band is many-to-one and reads back as its top). Size-driven
 * laws — the brush supersampling — must gate on the CANONICAL size the
 * artist reads, never on a document-pixel radius, which moves with the
 * sheet resolution.
 */
export function engineScaleToSize(scale: number): number {
  if (!Number.isFinite(scale)) return SIZE_MAX_PX
  if (scale < 1) return Math.max(0, scale * 32)
  const px = LEGACY_SIZE_MAX_PX + ((scale - 1) / (SIZE_SCALE_AT_MAX - 1)) * (SIZE_MAX_PX - LEGACY_SIZE_MAX_PX)
  return Math.min(SIZE_MAX_PX, px)
}

/**
 * Canonical AQUA-04 globals → vendor `Params` (all 0..1, size may
 * exceed 1 above 80 px; `wetSeconds` is the one member carried in
 * seconds). `size` shows 1..800 px on the track; 32 px ≈ 1.0, and the
 * 80..800 band scales linearly (typed values above 800 keep growing to
 * a finite safety ceiling).
 */
export function toEngineParams(
  canonical: Partial<AquarelleCanonicalParams> | Record<string, number> | undefined,
): Partial<Params> {
  const p = (canonical ?? {}) as Partial<AquarelleCanonicalParams>
  const d = DEFAULT_CANONICAL_PARAMS
  return {
    size: sizeToEngineScale(num(p.size, d.size)),
    water: num(p.water, d.water) / 100,
    load: num(p.load, d.load) / 100,
    flow: num(p.flow, d.flow) / 100,
    bleed: num(p.bleed, d.bleed) / 100,
    dry: num(p.dry, d.dry) / 100,
    edge: num(p.edge, d.edge) / 100,
    granulation: num(p.granulation, d.granulation) / 100,
    lift: num(p.lift, d.lift) / 100,
    viscosity: clamp01(num(p.viscosity, d.viscosity) / 100),
    body: clamp01(num(p.body, d.body) / 100),
    // Quick 261123-hr5: SIGNED band — the negative half erodes thickness.
    emboss: clampSignedUnit(num(p.emboss, d.emboss) / 100),
    // Quick 261220-owk: the progressive Replace amount on the same 0..100 → 0..1 table.
    reliefReplace: clamp01(num(p.reliefReplace, d.reliefReplace) / 100),
    // Quick 261222-vo7: the edge-thickness ridge on the same 0..100 → 0..1 table.
    reliefEdge: clamp01(num(p.reliefEdge, d.reliefEdge) / 100),
    // Quick 261225-gdd: the pressure→thickness gain on the same 0..100 → 0..1 table (50 = neutral).
    reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100),
    // Quick 261226-qeu: the Blend tool's blend weight and dilution rows on
    // the same 0..100 → 0..1 table.
    blendStrength: clamp01(num(p.blendStrength, d.blendStrength) / 100),
    dilution: clamp01(num(p.dilution, d.dilution) / 100),
    // Quick 261227-ctf: the Blend paint-mask option on the same 0..100 → 0..1
    // table; absent/non-finite falls back to d.blendIgnoreMask 100 → 1 (ON).
    blendIgnoreMask: clamp01(num(p.blendIgnoreMask, d.blendIgnoreMask) / 100),
    feather: clamp01(num(p.feather, d.feather) / 100),
    pickup: clamp01(num(p.pickup, d.pickup) / 100),
    refill: clamp01(num(p.refill, d.refill) / 100),
    // 64-22 (§3.4): SECONDS, the one non-normalised member. A positive floor
    // keeps the last-touch decay finite; absent/non-finite input falls back
    // to the §6 default so a pre-64-24 stroke replays unchanged.
    wetSeconds: Math.max(1, num(p.wetSeconds, d.wetSeconds)),
    // Spec 10: both edge knobs are canonical 0..100 globals on the same
    // clamp01 table; amount 0 is neutral, falloff 50 is linear.
    edgeFade: clamp01(num(p.edgeFade, d.edgeFade) / 100),
    edgeFalloff: clamp01(num(p.edgeFalloff, d.edgeFalloff) / 100),
    // quick 261128-r9p: the Edge-blur pair rides the same 0..100 → 0..1
    // table; blur 0 is neutral by branch, falloff 50 is the neutral band.
    edgeBlur: clamp01(num(p.edgeBlur, d.edgeBlur) / 100),
    edgeBlurFalloff: clamp01(num(p.edgeBlurFalloff, d.edgeBlurFalloff) / 100),
    // Spec 11: feather noise/falloff ride the same table. Noise 0 is neutral
    // (the shader never takes the second grainHeight sample); falloff 50 is
    // the shipped opening (the shader skips pow) and the linear grain ramp.
    featherNoise: clamp01(num(p.featherNoise, d.featherNoise) / 100),
    featherFalloff: clamp01(num(p.featherFalloff, d.featherFalloff) / 100),
    // 2026-11-28 (Fibers): the same 0..100 → 0..1 table. The row bands
    // (line 0..70, cells 0..30) bound what the UI can store; a recorded
    // stroke is honoured as-is.
    fiberWarp: clamp01(num(p.fiberWarp, d.fiberWarp) / 100),
    fiberLine: clamp01(num(p.fiberLine, d.fiberLine) / 100),
    fiberCell: clamp01(num(p.fiberCell, d.fiberCell) / 100),
    fiberValue: clamp01(num(p.fiberValue, d.fiberValue) / 100),
  }
}
