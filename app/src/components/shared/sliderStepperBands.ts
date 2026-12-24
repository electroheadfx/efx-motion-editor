// ============================================================
//  sliderStepperBands — pure band math for the dual-band SliderStepper
//  (quick 261221-lqu; direct-drag revision, artist ruling 2026-12-21;
//  ONE 512 px track — quick 261224-j3y, artist ruling 2026-12-24).
//
//  The Studio top-bar Brush size control (the eight Medium surface responses)
//  draws two values on ONE track whose display scale is primaryMax — the
//  Brush size max (512 px):
//    - blue thumb = Brush size px (1..512);
//    - yellow thumb = the Max size reach — drawn at primaryValue +
//      secondaryValue (Max size px, 0..500), capped at the track end: when
//      Brush size + Max size exceeds 512 the yellow thumb pins at 1 while the
//      blue thumb still reaches its own 512 max, and both thumbs merge at 512
//      when the sum reaches the end. Max size 0 puts both thumbs together and
//      the blue thumb never exceeds the yellow one.
//  Direct drag: the blue thumb edits the brush size, the yellow thumb edits
//  Max size — `sliderDualBandGrab` hit-tests which thumb a pointer grabs
//  and `sliderDualBandPointerValue` maps the pointer fraction to THAT band's
//  value on the 512 grid. One gesture = one value = one store.
//
//  Pure module: no framework imports, no DOM. Every input passes a
//  finite-or-zero guard and the result is always a finite number inside band.
// ============================================================

export type SliderBand = 'primary' | 'secondary';

/** The two draggable thumb colors: blue Brush size, yellow Max size reach. */
export const SLIDER_DUAL_BAND_COLORS = { primary: '#3289cc', secondary: '#fbbf24' } as const;

export interface SliderDualBandLayoutInput {
  primaryValue: number;
  primaryMax: number;
  secondaryValue: number;
  secondaryMax: number;
}

export interface SliderDualBandLayout {
  trackMax: number;
  /** The blue thumb — the Brush size end. */
  primaryFraction: number;
  /** The yellow thumb — the Brush size + Max size end. */
  secondaryEndFraction: number;
  /** The reach the yellow thumb adds past the blue one (0 when Max size is 0). */
  secondaryWidthFraction: number;
}

export interface SliderDualBandGrabInput {
  /** Pointer position along the whole track, 0..1. */
  fraction: number;
  primaryFraction: number;
  secondaryEndFraction: number;
  /** The label-selected band — grabbed first when the thumbs coincide. */
  active?: SliderBand;
}

export interface SliderDualBandPointerInput {
  /** Pointer position along the whole track, 0..1. */
  fraction: number;
  /** The dragged band (from `sliderDualBandGrab`). */
  active: SliderBand;
  primaryValue: number;
  primaryMin: number;
  primaryMax: number;
  secondaryMin: number;
  secondaryMax: number;
  step?: number;
}

const finiteOrZero = (value: number): number => (Number.isFinite(value) ? value : 0);

const clamp = (value: number, lo: number, hi: number): number => Math.min(Math.max(value, lo), hi);

/**
 * The band split on ONE track scaled to primaryMax (the Brush size max, 512 px):
 * primaryFraction is the blue thumb; the yellow thumb sits at
 * secondaryEndFraction = min(1, (primary + secondary) / primaryMax) — pinned at
 * the track end when the sum passes the max — so secondaryWidthFraction is its
 * reach past the blue thumb.
 */
export function sliderDualBandLayout(input: SliderDualBandLayoutInput): SliderDualBandLayout {
  const primaryMax = Math.max(0, finiteOrZero(input.primaryMax));
  const secondaryMax = Math.max(0, finiteOrZero(input.secondaryMax));
  const trackMax = primaryMax;
  if (trackMax <= 0) {
    return { trackMax: 0, primaryFraction: 0, secondaryEndFraction: 0, secondaryWidthFraction: 0 };
  }
  const primary = clamp(finiteOrZero(input.primaryValue), 0, primaryMax);
  const secondary = clamp(finiteOrZero(input.secondaryValue), 0, secondaryMax);
  const primaryFraction = primary / trackMax;
  const secondaryEndFraction = Math.min(1, (primary + secondary) / trackMax);
  const secondaryWidthFraction = Math.max(0, secondaryEndFraction - primaryFraction);
  return { trackMax, primaryFraction, secondaryEndFraction, secondaryWidthFraction };
}

/**
 * Hit-test which thumb a pointer grabs: the nearest of the blue (primary) and
 * yellow (secondary end) thumbs. When the thumbs coincide (Max size 0) the
 * label-selected `active` band owns the track — it is the one on top and
 * draggable from either side of the shared end; without an `active` band the
 * pointer side decides (left grabs brush size, right grabs Max size). Never
 * returns NaN.
 */
export function sliderDualBandGrab(input: SliderDualBandGrabInput): SliderBand {
  const fraction = clamp(finiteOrZero(input.fraction), 0, 1);
  const primaryFraction = clamp(finiteOrZero(input.primaryFraction), 0, 1);
  const secondaryEndFraction = clamp(finiteOrZero(input.secondaryEndFraction), 0, 1);
  const coincident = Math.abs(primaryFraction - secondaryEndFraction) <= 1e-9;
  if (coincident && input.active) return input.active;
  const primaryDistance = Math.abs(fraction - primaryFraction);
  const secondaryDistance = Math.abs(fraction - secondaryEndFraction);
  if (primaryDistance < secondaryDistance) return 'primary';
  if (secondaryDistance < primaryDistance) return 'secondary';
  return input.active ?? (fraction > primaryFraction ? 'secondary' : 'primary');
}

/**
 * Map a pointer fraction along the whole track to the DRAGGED band's value
 * (direct drag: `active` is the thumb the pointer grabbed) on the 512 px grid
 * (trackMax = primaryMax).
 * Primary: the fraction maps straight through the 0..trackMax grid, snapped
 * to the step and clamped to the primary band. Secondary: the pointer's
 * track position minus the current primary end is the Max size, snapped and
 * clamped to the secondary band — at the track end this is the pinned reach
 * (512 − primary). Never returns NaN.
 */
export function sliderDualBandPointerValue(input: SliderDualBandPointerInput): number {
  const step = input.step !== undefined && Number.isFinite(input.step) && input.step > 0 ? input.step : 1;
  const snap = (value: number): number => Math.round(value / step) * step;
  const fraction = clamp(finiteOrZero(input.fraction), 0, 1);
  const primaryMax = Math.max(0, finiteOrZero(input.primaryMax));
  const secondaryMax = Math.max(0, finiteOrZero(input.secondaryMax));
  const trackMax = primaryMax;
  if (input.active === 'primary') {
    const lo = finiteOrZero(input.primaryMin);
    const hi = Math.max(lo, primaryMax);
    if (trackMax <= 0) return lo;
    return clamp(snap(fraction * trackMax), lo, hi);
  }
  const lo = finiteOrZero(input.secondaryMin);
  const hi = Math.max(lo, secondaryMax);
  if (trackMax <= 0) return lo;
  const primaryClamped = clamp(finiteOrZero(input.primaryValue), 0, primaryMax);
  const end = snap(fraction * trackMax);
  const delta = snap(end - primaryClamped);
  return clamp(delta, lo, hi);
}
