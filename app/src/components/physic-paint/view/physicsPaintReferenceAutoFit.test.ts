import { describe, expect, it } from 'vitest';
import { computeReferenceAutoFitScale } from './physicsPaintReferenceAutoFit';

describe('computeReferenceAutoFitScale (quick 261218-vgz)', () => {
  it('fits a 4K image into a 1K square canvas by width', () => {
    expect(computeReferenceAutoFitScale(3840, 2160, 1000, 1000)).toBe(1000 / 3840);
  });

  it('fits a 4K image into a tall canvas by width', () => {
    expect(computeReferenceAutoFitScale(3840, 2160, 1000, 2000)).toBe(1000 / 3840);
  });

  it('scales a wide-only oversized image by the width ratio', () => {
    expect(computeReferenceAutoFitScale(2000, 500, 1000, 1000)).toBe(0.5);
  });

  it('scales a tall-only oversized image by the height ratio', () => {
    expect(computeReferenceAutoFitScale(500, 4000, 1000, 1000)).toBe(0.25);
  });

  it('returns null when the image exactly fits the canvas', () => {
    expect(computeReferenceAutoFitScale(1000, 1000, 1000, 1000)).toBeNull();
    expect(computeReferenceAutoFitScale(1000, 500, 1000, 1000)).toBeNull();
  });

  it('returns null when the image is smaller than the canvas', () => {
    expect(computeReferenceAutoFitScale(800, 600, 1000, 1000)).toBeNull();
  });

  it('returns null for zero, negative, NaN or infinite inputs', () => {
    expect(computeReferenceAutoFitScale(0, 100, 100, 100)).toBeNull();
    expect(computeReferenceAutoFitScale(100, 0, 100, 100)).toBeNull();
    expect(computeReferenceAutoFitScale(100, 100, 0, 100)).toBeNull();
    expect(computeReferenceAutoFitScale(100, 100, 100, 0)).toBeNull();
    expect(computeReferenceAutoFitScale(-10, 100, 100, 100)).toBeNull();
    expect(computeReferenceAutoFitScale(100, 100, -1, 100)).toBeNull();
    expect(computeReferenceAutoFitScale(Number.NaN, 100, 100, 100)).toBeNull();
    expect(computeReferenceAutoFitScale(5000, 5000, Number.NaN, 100)).toBeNull();
    expect(computeReferenceAutoFitScale(5000, 5000, 1000, Number.POSITIVE_INFINITY)).toBeNull();
    expect(computeReferenceAutoFitScale(Number.POSITIVE_INFINITY, 100, 100, 100)).toBeNull();
  });
});
