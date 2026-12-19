// ============================================================
//  physicsPaintReferenceColorGrade.test.ts — 67-UAT-2: the
//  reference photo's Hue / Saturation / Contrast / Exposure grade.
// ============================================================

import { describe, expect, it } from 'vitest';
import {
  applyReferenceColorGrade,
  clampReferenceColorGrade,
  isNeutralReferenceColorGrade,
  NEUTRAL_REFERENCE_COLOR_GRADE,
  REFERENCE_CONTRAST_MAX,
  REFERENCE_EXPOSURE_MAX,
  REFERENCE_HUE_MAX,
  REFERENCE_SATURATION_MAX,
} from './physicsPaintReferenceColorGrade';

function pixel(r: number, g: number, b: number, a = 255): Uint8ClampedArray {
  return new Uint8ClampedArray([r, g, b, a]);
}

describe('clampReferenceColorGrade / isNeutralReferenceColorGrade', () => {
  it('nulls non-finite fields to neutral and clamps the ranges', () => {
    expect(clampReferenceColorGrade(null)).toEqual(NEUTRAL_REFERENCE_COLOR_GRADE);
    expect(clampReferenceColorGrade({ hue: Number.NaN, contrast: undefined as never, exposure: 1 })).toEqual({
      hue: 0,
      saturation: 0,
      contrast: 0,
      exposure: 1,
    });
    expect(clampReferenceColorGrade({ hue: 999, saturation: 9, contrast: 9, exposure: -9 })).toEqual({
      hue: REFERENCE_HUE_MAX,
      saturation: REFERENCE_SATURATION_MAX,
      contrast: REFERENCE_CONTRAST_MAX,
      exposure: -REFERENCE_EXPOSURE_MAX,
    });
  });

  it('reports neutrality exactly', () => {
    expect(isNeutralReferenceColorGrade(NEUTRAL_REFERENCE_COLOR_GRADE)).toBe(true);
    expect(isNeutralReferenceColorGrade(null)).toBe(true);
    expect(isNeutralReferenceColorGrade({ hue: 1, saturation: 0, contrast: 0, exposure: 0 })).toBe(false);
    expect(isNeutralReferenceColorGrade({ hue: 0, saturation: 0.1, contrast: 0, exposure: 0 })).toBe(false);
    expect(isNeutralReferenceColorGrade({ hue: 0, saturation: 0, contrast: 0.1, exposure: 0 })).toBe(false);
    expect(isNeutralReferenceColorGrade({ hue: 0, saturation: 0, contrast: 0, exposure: 0.1 })).toBe(false);
  });
});

describe('applyReferenceColorGrade', () => {
  it('returns a copy unchanged for a neutral grade and never mutates the input', () => {
    const input = new Uint8ClampedArray([10, 20, 30, 40, 200, 150, 100, 255]);
    const original = input.slice();
    const out = applyReferenceColorGrade(input, NEUTRAL_REFERENCE_COLOR_GRADE);
    expect(out).not.toBe(input);
    expect(Array.from(out)).toEqual(Array.from(original));
    expect(Array.from(input)).toEqual(Array.from(original));
    // A non-finite grade falls to neutral too.
    const fallback = applyReferenceColorGrade(input, { hue: Number.NaN, contrast: 0, exposure: 0 });
    expect(Array.from(fallback)).toEqual(Array.from(original));
  });

  it('keeps alpha byte-exact under every grade', () => {
    const input = new Uint8ClampedArray([120, 90, 60, 77, 10, 200, 30, 0]);
    const out = applyReferenceColorGrade(input, { hue: 40, saturation: 0.5, contrast: 0.5, exposure: 1 });
    expect(out[3]).toBe(77);
    expect(out[7]).toBe(0);
  });

  it('exposure +1 EV brightens in linear light and −1 EV darkens', () => {
    const mid = pixel(128, 128, 128);
    const up = applyReferenceColorGrade(mid, { hue: 0, saturation: 0, contrast: 0, exposure: 1 });
    const down = applyReferenceColorGrade(mid, { hue: 0, saturation: 0, contrast: 0, exposure: -1 });
    // 0.502 sRGB → 0.218 linear → ×2 → 0.436 linear → ~0.69 sRGB (177).
    expect(up[0]).toBeGreaterThan(165);
    expect(up[0]).toBeLessThan(190);
    expect(down[0]).toBeLessThan(100);
  });

  it('contrast +1 stretches around mid-grey and −1 flattens to grey', () => {
    const dark = applyReferenceColorGrade(pixel(64, 64, 64), { hue: 0, saturation: 0, contrast: 1, exposure: 0 });
    const light = applyReferenceColorGrade(pixel(192, 192, 192), { hue: 0, saturation: 0, contrast: 1, exposure: 0 });
    expect(dark[0]).toBeLessThan(10);
    expect(light[0]).toBeGreaterThan(245);
    const flat = applyReferenceColorGrade(pixel(20, 200, 40), { hue: 0, saturation: 0, contrast: -1, exposure: 0 });
    // Multiplier 0 → everything lands on mid-grey.
    expect(flat[0]).toBe(128);
    expect(flat[1]).toBe(128);
    expect(flat[2]).toBe(128);
  });

  it('saturation −1 greys a colour, +1 doubles its chroma, and grey stays grey', () => {
    const grey = applyReferenceColorGrade(pixel(20, 200, 40), { hue: 0, saturation: -1, contrast: 0, exposure: 0 });
    expect(grey[0]).toBe(grey[1]);
    expect(grey[1]).toBe(grey[2]);
    // The luma constant is the Filter Effects 0.213/0.715/0.072 sum.
    expect(grey[1]!).toBeGreaterThan(140);
    expect(grey[1]!).toBeLessThan(165);
    const boosted = applyReferenceColorGrade(pixel(120, 150, 130), { hue: 0, saturation: 1, contrast: 0, exposure: 0 });
    expect(boosted[1]! - boosted[0]!).toBeGreaterThan(150 - 120);
    const neutralGrey = applyReferenceColorGrade(pixel(128, 128, 128), { hue: 0, saturation: 1, contrast: 0, exposure: 0 });
    expect(Array.from(neutralGrey)).toEqual(Array.from(pixel(128, 128, 128)));
  });

  it('hue rotates red toward green at +120° and toward cyan at 180°', () => {
    const red = pixel(255, 0, 0);
    const toGreen = applyReferenceColorGrade(red, { hue: 120, saturation: 0, contrast: 0, exposure: 0 });
    expect(toGreen[1]).toBeGreaterThan(80);
    expect(toGreen[1]).toBeGreaterThan(toGreen[0]!);
    expect(toGreen[1]).toBeGreaterThan(toGreen[2]!);
    const toCyan = applyReferenceColorGrade(red, { hue: 180, saturation: 0, contrast: 0, exposure: 0 });
    expect(toCyan[0]).toBeLessThan(10);
    expect(toCyan[1]).toBeGreaterThan(80);
    expect(toCyan[2]).toBeGreaterThan(80);
  });

  it('clamps out-of-range grade values instead of overshooting', () => {
    const out = applyReferenceColorGrade(pixel(128, 128, 128), { hue: 720, saturation: 5, contrast: 4, exposure: 9 });
    expect(Array.from(out)).toEqual(Array.from(pixel(255, 255, 255)));
    expect(out[3]).toBe(255);
  });
});
