import { describe, expect, it } from 'vitest';
import { SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
import { PAINT_SIZE_MAX_PX, PAINT_SIZE_MIN_PX } from '../physic-paint/engine/aquarelleBrushSize';
import {
  SLIDER_DUAL_BAND_COLORS,
  sliderDualBandLayout,
  sliderDualBandPointerValue,
  type SliderDualBandPointerInput,
} from './sliderStepperBands';

const TRACK_MAX = PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max;

describe('sliderStepperBands — the dual-band track scale (quick 261221-lqu)', () => {
  it('reads the 1012 px display scale from the REAL constants', () => {
    expect(TRACK_MAX).toBe(1012);
    expect(PAINT_SIZE_MAX_PX).toBe(512);
    expect(PAINT_SIZE_MIN_PX).toBe(1);
    expect(SOLID_TUNING_BANDS.pressureSize.min).toBe(0);
    expect(SOLID_TUNING_BANDS.pressureSize.max).toBe(500);
  });
});

describe('sliderStepperBands — sliderDualBandLayout', () => {
  it('splits the track into the blue size band and the orange pressure band', () => {
    const layout = sliderDualBandLayout({ primaryValue: 10, primaryMax: 512, secondaryValue: 50, secondaryMax: 500 });
    expect(layout.trackMax).toBe(1012);
    expect(layout.primaryFraction).toBeCloseTo(10 / 1012, 12);
    expect(layout.secondaryEndFraction).toBeCloseTo(60 / 1012, 12);
    expect(layout.secondaryWidthFraction).toBeCloseTo(50 / 1012, 12);
  });

  it('clamps the orange end at the 1012 px ceiling (size 512 + pressure 500)', () => {
    const layout = sliderDualBandLayout({ primaryValue: 512, primaryMax: 512, secondaryValue: 500, secondaryMax: 500 });
    expect(layout.secondaryEndFraction).toBe(1);
    expect(layout.secondaryWidthFraction).toBeCloseTo(500 / 1012, 12);
  });

  it('a zero Pressure size is a zero-width orange band starting at the blue end', () => {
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
    ).toBeCloseTo(512 / 1012, 12);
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

  it('primary (Size) maps the whole 1012 px track onto 1..512', () => {
    expect(pointer({ active: 'primary', fraction: 0 })).toBe(1);
    expect(pointer({ active: 'primary', fraction: 0.5 })).toBe(506);
    expect(pointer({ active: 'primary', fraction: 1 })).toBe(512);
    expect(pointer({ active: 'primary', fraction: -3 })).toBe(1);
    expect(pointer({ active: 'primary', fraction: 2 })).toBe(512);
    expect(pointer({ active: 'primary', fraction: Number.NaN })).toBe(1);
    expect(pointer({ active: 'primary', fraction: 0.5, step: 10 })).toBe(510);
  });

  it('secondary (Pressure) maps the pointer to Pressure size 0..500 above the primary end', () => {
    expect(pointer({ active: 'secondary', fraction: 0.5 })).toBe(496);
    expect(pointer({ active: 'secondary', fraction: 0.005 })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: 0 })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: Number.NaN })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: 0.4, primaryValue: 512 })).toBe(0);
    expect(pointer({ active: 'secondary', fraction: 1, primaryValue: 512 })).toBe(500);
    expect(pointer({ active: 'secondary', fraction: 0, primaryValue: 10, secondaryMin: 5 })).toBe(5);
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

describe('sliderStepperBands — SLIDER_DUAL_BAND_COLORS', () => {
  it('is the contract blue Size band and orange Pressure band', () => {
    expect(SLIDER_DUAL_BAND_COLORS).toEqual({ primary: '#365ed6', secondary: '#f5a623' });
  });
});
