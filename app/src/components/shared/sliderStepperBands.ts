// ============================================================
//  sliderStepperBands — pure band math for the dual-band SliderStepper
//  (quick 261221-lqu).
//
//  The Studio top-bar Brush size control (Solid response context only) draws
//  two value bands on ONE track whose display scale is primaryMax +
//  secondaryMax = 512 + 500 = 1012 px:
//    - blue (primary) end = Brush size px (1..512);
//    - orange (secondary) band spans from the blue end to primaryValue +
//      secondaryValue (Pressure size px, 0..500), clamped at the track max —
//      so Pressure size 0 is a zero-width orange band and the blue end never
//      exceeds the orange end.
//  The Size / Pressure switcher defines the drag target (pinned option b):
//  `sliderDualBandPointerValue` maps a pointer fraction along the WHOLE track
//  to the active band's value — one gesture = one value = one store.
//
//  Pure module: no framework imports, no DOM. Every input passes a
//  finite-or-zero guard and the result is always a finite number inside band.
// ============================================================

export type SliderBand = 'primary' | 'secondary';

/** Contract §1 — blue Size band / orange Pressure band. */
export const SLIDER_DUAL_BAND_COLORS = { primary: '#365ed6', secondary: '#f5a623' } as const;

export interface SliderDualBandLayoutInput {
  primaryValue: number;
  primaryMax: number;
  secondaryValue: number;
  secondaryMax: number;
}

export interface SliderDualBandLayout {
  trackMax: number;
  primaryFraction: number;
  secondaryEndFraction: number;
  secondaryWidthFraction: number;
}

export interface SliderDualBandPointerInput {
  /** Pointer position along the whole track, 0..1. */
  fraction: number;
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
 * primaryFraction is the blue end; the orange band runs from the blue end to
 * secondaryEndFraction (clamped at 1), so secondaryWidthFraction is its width.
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
 * Map a pointer fraction along the whole track to the ACTIVE band's value
 * (pinned semantics option b: the switcher defines the drag target).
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
