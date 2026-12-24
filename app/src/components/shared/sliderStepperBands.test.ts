import { describe, expect, it } from 'vitest';
import { SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
import { PAINT_SIZE_MAX_PX, PAINT_SIZE_MIN_PX } from '../physic-paint/engine/aquarelleBrushSize';
import {
  SLIDER_DUAL_BAND_COLORS,
  sliderDualBandGrab,
  sliderDualBandLayout,
  sliderDualBandPointerValue,
  type SliderDualBandPointerInput,
} from './sliderStepperBands';

// quick 261224-j3y: the dual-band control runs on ONE 512 px track
// (trackMax = primaryMax = Brush size max) — the yellow Max size thumb is
// drawn at (Brush size + Max size)/512 and pinned at the track end when the
// sum exceeds 512.
const TRACK_MAX = PAINT_SIZE_MAX_PX;

describe('sliderStepperBands — the dual-band track scale (quick 261221-lqu, 512 px since 261224-j3y)', () => {
  it('reads the 512 px display scale from the REAL constants', () => {
    expect(TRACK_MAX).toBe(512);
    expect(PAINT_SIZE_MAX_PX).toBe(512);
    expect(PAINT_SIZE_MIN_PX).toBe(1);
    expect(SOLID_TUNING_BANDS.pressureSize.min).toBe(0);
    expect(SOLID_TUNING_BANDS.pressureSize.max).toBe(500);
  });
});

describe('sliderStepperBands — sliderDualBandLayout', () => {
  it('splits the 512 px track into the blue size band and the yellow Max size reach', () => {
    const layout = sliderDualBandLayout({ primaryValue: 10, primaryMax: 512, secondaryValue: 50, secondaryMax: 500 });
    expect(layout.trackMax).toBe(512);
    expect(layout.primaryFraction).toBeCloseTo(10 / 512, 12);
    expect(layout.secondaryEndFraction).toBeCloseTo(60 / 512, 12);
    expect(layout.secondaryWidthFraction).toBeCloseTo(50 / 512, 12);
  });

  it('pins the yellow thumb at the track end when Brush size + Max size passes 512', () => {
    const layout = sliderDualBandLayout({ primaryValue: 400, primaryMax: 512, secondaryValue: 300, secondaryMax: 500 });
    expect(layout.trackMax).toBe(512);
    expect(layout.primaryFraction).toBeCloseTo(400 / 512, 12);
    expect(layout.secondaryEndFraction).toBe(1);
    expect(layout.secondaryWidthFraction).toBeCloseTo(112 / 512, 12);
    expect(layout.secondaryWidthFraction).toBeCloseTo(0.21875, 12);
  });

  it('merges both thumbs at the track end at 512 (size 512 + Max size 500)', () => {
    const layout = sliderDualBandLayout({ primaryValue: 512, primaryMax: 512, secondaryValue: 500, secondaryMax: 500 });
    expect(layout.primaryFraction).toBe(1);
    expect(layout.secondaryEndFraction).toBe(1);
    expect(layout.secondaryWidthFraction).toBe(0);
  });

  it('a zero Max size is a zero-width yellow band starting at the blue end', () => {
    const layout = sliderDualBandLayout({ primaryValue: 50, primaryMax: 512, secondaryValue: 0, secondaryMax: 500 });
    expect(layout.secondaryWidthFraction).toBe(0);
    expect(layout.secondaryEndFraction).toBe(layout.primaryFraction);
  });

  it('clamps out-of-band and NaN inputs — never NaN', () => {
    expect(
      sliderDualBandLayout({ primaryValue: 0, primaryMax: 512, secondaryValue: 0, secondaryMax: 500 }).primaryFraction,
    ).toBe(0);
    expect(
      sliderDualBandLayout({ primaryValue: -5, primaryMax: 512, secondaryValue: 0, secondaryMax: 500 }).primaryFraction,
    ).toBe(0);
    expect(
      sliderDualBandLayout({ primaryValue: 9999, primaryMax: 512, secondaryValue: 0, secondaryMax: 500 }).primaryFraction,
    ).toBe(1);
    expect(
      sliderDualBandLayout({ primaryValue: 10, primaryMax: 512, secondaryValue: Number.NaN, secondaryMax: 500 })
        .secondaryWidthFraction,
    ).toBe(0);

    const allNaN = sliderDualBandLayout({
      primaryValue: Number.NaN,
      primaryMax: Number.NaN,
      secondaryValue: Number.NaN,
      secondaryMax: Number.NaN,
    });
    expect(allNaN).toEqual({ trackMax: 0, primaryFraction: 0, secondaryEndFraction: 0, secondaryWidthFraction: 0 });
    const zeroMax = sliderDualBandLayout({ primaryValue: 10, primaryMax: 0, secondaryValue: 50, secondaryMax: 0 });
    expect(zeroMax).toEqual({ trackMax: 0, primaryFraction: 0, secondaryEndFraction: 0, secondaryWidthFraction: 0 });
    const negativeMax = sliderDualBandLayout({ primaryValue: 10, primaryMax: -5, secondaryValue: 50, secondaryMax: -50 });
    expect(negativeMax).toEqual({ trackMax: 0, primaryFraction: 0, secondaryEndFraction: 0, secondaryWidthFraction: 0 });
    for (const layout of [allNaN, zeroMax, negativeMax]) {
      for (const value of Object.values(layout)) expect(Number.isFinite(value)).toBe(true);
    }
  });
});

describe('sliderStepperBands — sliderDualBandPointerValue', () => {
  const base: Omit<SliderDualBandPointerInput, 'fraction' | 'active'> = {
    primaryValue: 10,
    primaryMin: 1,
    primaryMax: 512,
    secondaryMin: 0,
    secondaryMax: 500,
    step: 1,
  };
  const pointer = (overrides: Partial<SliderDualBandPointerInput>): number =>
    sliderDualBandPointerValue({ ...base, fraction: 0, active: 'primary', ...overrides });

  it('primary (Brush size) maps the whole 512 px track onto 1..512', () => {
    expect(pointer({ active: 'primary', fraction: 0 })).toBe(1);
    expect(pointer({ active: 'primary', fraction: 0.5 })).toBe(256);
    expect(pointer({ active: 'primary', fraction: 1 })).toBe(512);
    expect(pointer({ active: 'primary', fraction: -3 })).toBe(1);
    expect(pointer({ active: 'primary', fraction: 2 })).toBe(512);
    expect(pointer({ active: 'primary', fraction: Number.NaN })).toBe(1);
    expect(pointer({ active: 'primary', fraction: 0.5, step: 10 })).toBe(260);
  });

  it('secondary (Max size) maps the pointer to Max size 0..500 above the primary end', () => {
    expect(pointer({ active: 'secondary', fraction: 0.5 })).toBe(246);
    expect(pointer({ active: 'secondary', fraction: 0.005 })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: 0 })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: Number.NaN })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: 0.4, primaryValue: 512 })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: 1, primaryValue: 512 })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: 1 })).toBe(500);
    expect(pointer({ active: 'secondary', fraction: 0, primaryValue: 10, secondaryMin: 5 })).toBe(5);
    // A pinned yellow thumb dragged at the track end: 512 − primary 400 = 112.
    expect(pointer({ active: 'secondary', fraction: 1, primaryValue: 400 })).toBe(112);
  });

  it('never returns NaN and honours a degenerate track', () => {
    const degenerate = sliderDualBandPointerValue({
      fraction: Number.NaN,
      active: 'primary',
      primaryValue: Number.NaN,
      primaryMin: Number.NaN,
      primaryMax: 0,
      secondaryMin: Number.NaN,
      secondaryMax: 0,
    });
    expect(degenerate).toBe(0);
    expect(Number.isFinite(degenerate)).toBe(true);
    const degenerateSecondary = sliderDualBandPointerValue({
      fraction: Number.NaN,
      active: 'secondary',
      primaryValue: Number.NaN,
      primaryMin: Number.NaN,
      primaryMax: 0,
      secondaryMin: Number.NaN,
      secondaryMax: 0,
    });
    expect(degenerateSecondary).toBe(0);
    expect(Number.isFinite(degenerateSecondary)).toBe(true);
  });
});

describe('sliderStepperBands — sliderDualBandGrab (direct-drag hit test)', () => {
  it('grabs the nearest thumb — blue at the primary end, yellow at the secondary end', () => {
    // Primary at 10/512, secondary end at 60/512.
    const grab = (fraction: number) =>
      sliderDualBandGrab({ fraction, primaryFraction: 10 / 512, secondaryEndFraction: 60 / 512 });
    expect(grab(0)).toBe('primary');
    expect(grab(10 / 512)).toBe('primary');
    expect(grab(30 / 512)).toBe('primary');
    expect(grab(40 / 512)).toBe('secondary');
    expect(grab(60 / 512)).toBe('secondary');
    expect(grab(0.9)).toBe('secondary');
  });

  it('coincident thumbs (Max size 0): left of the shared end grabs size, right grabs Max size', () => {
    const grab = (fraction: number) =>
      sliderDualBandGrab({ fraction, primaryFraction: 50 / 512, secondaryEndFraction: 50 / 512 });
    expect(grab(0)).toBe('primary');
    expect(grab(50 / 512)).toBe('primary');
    expect(grab(51 / 512)).toBe('secondary');
    expect(grab(1)).toBe('secondary');
  });

  it('coincident thumbs (Max size 0): the active band owns the drag from either side of the shared end', () => {
    const grab = (fraction: number, active: 'primary' | 'secondary') =>
      sliderDualBandGrab({ fraction, primaryFraction: 50 / 512, secondaryEndFraction: 50 / 512, active });
    expect(grab(0, 'primary')).toBe('primary');
    expect(grab(50 / 512, 'primary')).toBe('primary');
    expect(grab(1, 'primary')).toBe('primary');
    expect(grab(0, 'secondary')).toBe('secondary');
    expect(grab(50 / 512, 'secondary')).toBe('secondary');
    expect(grab(1, 'secondary')).toBe('secondary');
  });

  it('separated thumbs: the active band never overrides the nearest thumb', () => {
    const grab = (fraction: number, active: 'primary' | 'secondary') =>
      sliderDualBandGrab({ fraction, primaryFraction: 10 / 512, secondaryEndFraction: 60 / 512, active });
    expect(grab(30 / 512, 'secondary')).toBe('primary');
    expect(grab(40 / 512, 'primary')).toBe('secondary');
  });

  it('clamps out-of-band and NaN inputs — never NaN', () => {
    expect(sliderDualBandGrab({ fraction: Number.NaN, primaryFraction: 0.1, secondaryEndFraction: 0.5 })).toBe('primary');
    expect(sliderDualBandGrab({ fraction: -5, primaryFraction: 0.1, secondaryEndFraction: 0.5 })).toBe('primary');
    expect(sliderDualBandGrab({ fraction: 9, primaryFraction: 0.1, secondaryEndFraction: 0.5 })).toBe('secondary');
    expect(
      sliderDualBandGrab({ fraction: 0.5, primaryFraction: Number.NaN, secondaryEndFraction: Number.NaN }),
    ).toBe('secondary');
  });
});

describe('sliderStepperBands — SLIDER_DUAL_BAND_COLORS', () => {
  it('is the artist mockup pair — blue Brush size thumb, yellow Max size thumb', () => {
    expect(SLIDER_DUAL_BAND_COLORS).toEqual({ primary: '#3289cc', secondary: '#fbbf24' });
  });
});
