// ============================================================
//  Quick 261217-lze UAT — createPhotoPickSampler gating.
//
//  The picker law keeps the visible-only gate (`visibleInStudio`); the
//  Auto-color Photo source passes `includeHiddenReference: true` so a
//  hidden Photo Reference (placement aid off, e.g. after the Phase 66
//  Paint stamp) is still sampled as the document's photo.
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  document: null as unknown,
}));

vi.mock('../../../stores/efxPaintStore', () => ({
  getDocument: () => state.document,
}));

vi.mock('../../../stores/physicPaintStore', () => ({
  physicPaintStore: {
    getReferenceSourceFrameVerdict: () => null,
    getDecodedImage: () => null,
    getBackgroundSourceAt: () => null,
  },
}));

import { createPhotoPickSampler, readImagePixelHex } from './aquarellePhotoPick';

function docWith(options: { referenceVisible?: boolean | null; backgroundVisible?: boolean }) {
  const referenceVisible = options.referenceVisible ?? null;
  return {
    photoReference:
      referenceVisible === null
        ? null
        : {
            id: 'ref',
            sourceFrameRefs: ['source-1'],
            revision: 0,
            visibleInStudio: referenceVisible,
            opacity: 0.5,
            transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
            transformLocked: true,
          },
    background: { visible: options.backgroundVisible === true },
  };
}

beforeEach(() => {
  state.document = null;
});

describe('createPhotoPickSampler — hidden-reference gate (Auto-color Photo source)', () => {
  it('a hidden Photo Reference yields no sampler for the visible-only law', () => {
    state.document = docWith({ referenceVisible: false });
    expect(createPhotoPickSampler('layer', 0, 100, 100)).toBeNull();
  });

  it('includeHiddenReference samples the placed source even when the ghost is hidden', () => {
    state.document = docWith({ referenceVisible: false });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { includeHiddenReference: true });
    expect(typeof sampler).toBe('function');
    // No resolved verdict in this harness — the call returns null, never throws.
    expect(sampler?.(0.5, 0.5)).toBeNull();
  });

  it('a visible Photo Reference works in both laws', () => {
    state.document = docWith({ referenceVisible: true });
    expect(typeof createPhotoPickSampler('layer', 0, 100, 100)).toBe('function');
    expect(typeof createPhotoPickSampler('layer', 0, 100, 100, { includeHiddenReference: true })).toBe('function');
  });

  it('no photo at all (no reference, hidden background) stays null in both laws', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    expect(createPhotoPickSampler('layer', 0, 100, 100)).toBeNull();
    expect(createPhotoPickSampler('layer', 0, 100, 100, { includeHiddenReference: true })).toBeNull();
  });

  it('a visible Background still yields a sampler with no reference', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: true });
    expect(typeof createPhotoPickSampler('layer', 0, 100, 100, { includeHiddenReference: true })).toBe('function');
  });
});

describe('readImagePixelHex — source transparency', () => {
  let pixel: [number, number, number, number] = [10, 20, 30, 255];

  beforeEach(() => {
    pixel = [10, 20, 30, 255];
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          clearRect: () => {},
          drawImage: () => {},
          getImageData: () => ({ data: new Uint8ClampedArray(pixel) }),
        }),
      }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const image = { width: 1, height: 1 } as unknown as ImageBitmap;

  it('an opaque source pixel reads its colour at full strength', () => {
    expect(readImagePixelHex(image, 0, 0)).toBe('#0a141e');
  });

  it('a transparent source pixel is no photo pixel → null, never #000000', () => {
    pixel = [0, 0, 0, 0];
    expect(readImagePixelHex(image, 0, 0)).toBeNull();
  });

  it('a near-transparent pixel under the visibility floor is null', () => {
    pixel = [0, 0, 0, 3];
    expect(readImagePixelHex(image, 0, 0)).toBeNull();
  });
});
