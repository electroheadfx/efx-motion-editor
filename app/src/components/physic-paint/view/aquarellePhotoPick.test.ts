// ============================================================
//  Quick 261217-lze UAT — createPhotoPickSampler gating.
//
//  The picker law keeps the visible-only gate (`visibleInStudio`); the
//  Auto-color Photo source passes `includeHiddenReference: true` so a
//  hidden Photo Reference (placement aid off, e.g. after the Phase 66
//  Paint stamp) is still sampled as the document's photo.
//
//  67-UAT-2: a PAINTED photo placement is canvas content — the Auto-color
//  Photo source samples the visible composite (the painted image, decal fold
//  included), never the pre-bake source, so no photo sampler answers for it.
//  This sampler covers the document Photo Reference (ghost) and the
//  Background clip only; the document reference pixel goes through the
//  track's colour grade.
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  document: null as unknown,
  referenceVerdict: null as unknown,
  backgroundSource: null as unknown,
  decodedByBytes: new Map<unknown, unknown>(),
}));

// The decoded-pixel source: every pixel read goes through one shared mutable
// record, so the module-level scratch canvas cached by readImagePixelHex keeps
// working across tests while each test controls WHICH image pixel answers.
const readState = vi.hoisted(() => ({
  pixel: [10, 20, 30, 255] as [number, number, number, number],
  lastDraw: null as null | { image: unknown; x: number; y: number },
}));

vi.mock('../../../stores/efxPaintStore', () => ({
  getDocument: () => state.document,
}));

vi.mock('../../../stores/physicPaintStore', () => ({
  physicPaintStore: {
    getReferenceSourceFrameVerdict: () => state.referenceVerdict,
    getDecodedImage: (bytes: unknown) => state.decodedByBytes.get(bytes) ?? null,
    getBackgroundSourceAt: () => state.backgroundSource,
  },
}));

import { createPhotoPickSampler, placementFromTransform, readImagePixelHex } from './aquarellePhotoPick';

type Transform = { x: number; y: number; scaleX: number; scaleY: number; rotation: number };
const IDENTITY: Transform = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 };

function docWith(options: {
  referenceVisible?: boolean | null;
  referenceTransform?: Transform;
  referenceGrade?: { hue?: number; saturation?: number; contrast?: number; exposure?: number };
  backgroundVisible?: boolean;
  backgroundTransform?: Transform;
}) {
  const referenceVisible = options.referenceVisible ?? null;
  const grade = options.referenceGrade ?? {};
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
            transform: options.referenceTransform ?? IDENTITY,
            transformLocked: true,
            blendMode: 'normal',
            reliefDepth: 1,
            hue: grade.hue ?? 0,
            saturation: grade.saturation ?? 0,
            contrast: grade.contrast ?? 0,
            exposure: grade.exposure ?? 0,
          },
    background: {
      visible: options.backgroundVisible === true,
      transform: options.backgroundTransform ?? IDENTITY,
    },
  };
}

/** Wire the document Photo Reference verdict + decoded image. */
function decodeReference(image: ImageBitmap): void {
  const bytes = { tag: 'reference-bytes' };
  state.referenceVerdict = { bytes };
  state.decodedByBytes.set(bytes, image);
}

function referenceImage(width = 10, height = 10): ImageBitmap {
  return { width, height } as unknown as ImageBitmap;
}

beforeEach(() => {
  state.document = null;
  state.referenceVerdict = null;
  state.backgroundSource = null;
  state.decodedByBytes.clear();
  readState.pixel = [10, 20, 30, 255];
  readState.lastDraw = null;
  vi.stubGlobal('document', {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        clearRect: () => {},
        drawImage: (image: unknown, x: number, y: number) => {
          readState.lastDraw = { image, x, y };
        },
        getImageData: () => ({ data: new Uint8ClampedArray(readState.pixel) }),
      }),
    }),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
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

describe('placementFromTransform — the shared normalized placement', () => {
  it('maps position offsets and image extents onto normalized project space', () => {
    expect(placementFromTransform(
      { x: 20, y: -10, scaleX: 1.5, scaleY: 0.5, rotation: 30 },
      200,
      100,
      1000,
      500,
    )).toEqual({
      imageWidth: 200,
      imageHeight: 100,
      centerU: 0.52,
      centerV: 0.48,
      widthU: 0.2,
      heightV: 0.2,
      rotationDeg: 30,
      scaleX: 1.5,
      scaleY: 0.5,
    });
  });
});

describe('createPhotoPickSampler — document Photo Reference (the ghost source)', () => {
  it('samples the reference image inside its placement and returns null outside it', () => {
    state.document = docWith({ referenceVisible: true });
    readState.pixel = [255, 0, 0, 255];
    decodeReference(referenceImage(10, 10));
    const sampler = createPhotoPickSampler('layer', 0, 100, 100);
    // Identity placement over a 100×100 project, 10×10 image (0.1 wide):
    // the centre is inside the photo.
    expect(sampler?.(0.5, 0.5)).toBe('#ff0000');
    // Moving the reference to +20 px (0.2 u) shifts the rect to u 0.65..0.75.
    state.document = docWith({ referenceVisible: true, referenceTransform: { ...IDENTITY, x: 20, y: 0 } });
    const moved = createPhotoPickSampler('layer', 0, 100, 100);
    expect(moved?.(0.7, 0.5)).toBe('#ff0000');
    expect(moved?.(0.5, 0.5)).toBeNull();
  });
});

describe('createPhotoPickSampler — document Photo Reference colour grade (67-UAT-2)', () => {
  it('applies the track colour grade to the sampled reference pixel', () => {
    state.document = docWith({ referenceVisible: true, referenceGrade: { saturation: -1 } });
    // A saturated red source pixel: saturation −1 maps it onto its luma
    // (0.213 × 255 = 54 = 0x36 → #363636).
    readState.pixel = [255, 0, 0, 255];
    decodeReference(referenceImage());
    const sampler = createPhotoPickSampler('layer', 0, 100, 100);
    expect(sampler?.(0.5, 0.5)).toBe('#363636');
  });

  it('a neutral (or absent) track grade returns the raw source pixel', () => {
    state.document = docWith({ referenceVisible: true });
    readState.pixel = [255, 0, 0, 255];
    decodeReference(referenceImage());
    const sampler = createPhotoPickSampler('layer', 0, 100, 100);
    expect(sampler?.(0.5, 0.5)).toBe('#ff0000');
  });
});

describe('readImagePixelHex — source transparency', () => {
  const image = { width: 1, height: 1 } as unknown as ImageBitmap;

  it('an opaque source pixel reads its colour at full strength', () => {
    readState.pixel = [10, 20, 30, 255];
    expect(readImagePixelHex(image, 0, 0)).toBe('#0a141e');
  });

  it('a transparent source pixel is no photo pixel → null, never #000000', () => {
    readState.pixel = [0, 0, 0, 0];
    expect(readImagePixelHex(image, 0, 0)).toBeNull();
  });

  it('a near-transparent pixel under the visibility floor is null', () => {
    readState.pixel = [0, 0, 0, 3];
    expect(readImagePixelHex(image, 0, 0)).toBeNull();
  });
});
