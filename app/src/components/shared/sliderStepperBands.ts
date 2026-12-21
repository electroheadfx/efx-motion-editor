// ============================================================
//  sliderStepperBands — pure band math for the dual-band SliderStepper
//  (quick 261221-lqu; direct-drag revision, artist ruling 2026-12-21).
//
//  The Studio top-bar Brush size control (the eight Medium surface responses)
//  draws two values on ONE track whose display scale is primaryMax +
//  secondaryMax = 512 + 500 = 1012 px:
//    - blue thumb = Brush size px (1..512);
//    - yellow thumb = the Pressure size reach — drawn at primaryValue +
//      secondaryValue (Pressure size px, 0..500), clamped at the track max —
//      so Pressure size 0 puts both thumbs together and the blue thumb never
//      exceeds the yellow one.
//  Direct drag: the blue thumb edits the brush size, the yellow thumb edits
//  Pressure size — `sliderDualBandGrab` hit-tests which thumb a pointer grabs
//  and `sliderDualBandPointerValue` maps the pointer fraction to THAT band's
//  value. One gesture = one value = one store.
//
//  Pure module: no framework imports, no DOM. Every input passes a
//  finite-or-zero guard and the result is always a finite number inside band.
// ============================================================

export type SliderBand = 'primary' | 'secondary';

/** The two draggable thumb colors: blue Brush size, yellow Pressure size reach. */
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
  /** The yellow thumb — the Brush size + Pressure size end. */
  secondaryEndFraction: number;
  /** The reach the yellow thumb adds past the blue one (0 when Pressure size is 0). */
  secondaryWidthFraction: number;
}

export interface SliderDualBandGrabInput {
  /** Pointer position along the whole track, 0..1. */
  fraction: number;
  primaryFraction: number;
  secondaryEndFraction: number;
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
 * The band split on the primaryMax + secondaryMax display scale:
 * primaryFraction is the blue thumb; the yellow thumb sits at
 * secondaryEndFraction (clamped at 1), so secondaryWidthFraction is its reach.
 */
export function sliderDualBandLayout(input: SliderDualBandLayoutInput): SliderDualBandLayout {
  const primaryMax = Math.max(0, finiteOrZero(input.primaryMax));
  const secondaryMax = Math.max(0, finiteOrZero(input.secondaryMax));
  const trackMax = primaryMax + secondaryMax;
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
 * yellow (secondary end) thumbs. When the thumbs coincide (Pressure size 0) the
 * pointer side decides — left of the shared end grabs the brush size, right of
 * it grabs the pressure reach. Never returns NaN.
 */
export function sliderDualBandGrab(input: SliderDualBandGrabInput): SliderBand {
  const fraction = clamp(finiteOrZero(input.fraction), 0, 1);
  const primaryFraction = clamp(finiteOrZero(input.primaryFraction), 0, 1);
  const secondaryEndFraction = clamp(finiteOrZero(input.secondaryEndFraction), 0, 1);
  const primaryDistance = Math.abs(fraction - primaryFraction);
  const secondaryDistance = Math.abs(fraction - secondaryEndFraction);
  if (primaryDistance < secondaryDistance) return 'primary';
  if (secondaryDistance < primaryDistance) return 'secondary';
  return fraction > primaryFraction ? 'secondary' : 'primary';
}

/**
 * Map a pointer fraction along the whole track to the DRAGGED band's value
 * (direct drag: `active` is the thumb the pointer grabbed).
 * Primary: the fraction maps straight through the 0..trackMax grid, snapped
 * to the step and clamped to the primary band. Secondary: the pointer's
 * track position minus the current primary end is the Pressure size, snapped
 * and clamped to the secondary band. Never returns NaN.
 */
export function sliderDualBandPointerValue(input: SliderDualBandPointerInput): number {
  const step = input.step !== undefined && Number.isFinite(input.step) && input.step > 0 ? input.step : 1;
  const snap = (value: number): number => Math.round(value / step) * step;
  const fraction = clamp(finiteOrZero(input.fraction), 0, 1);
  const primaryMax = Math.max(0, finiteOrZero(input.primaryMax));
  const secondaryMax = Math.max(0, finiteOrZero(input.secondaryMax));
  const trackMax = primaryMax + secondaryMax;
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
