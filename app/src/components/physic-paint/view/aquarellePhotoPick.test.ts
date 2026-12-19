// ============================================================
//  Quick 261217-lze UAT — createPhotoPickSampler gating.
//
//  The picker law keeps the visible-only gate (`visibleInStudio`); the
//  Auto-color Photo source passes `includeHiddenReference: true` so a
//  hidden Photo Reference (placement aid off, e.g. after the Phase 66
//  Paint stamp) is still sampled as the document's photo.
//
//  Quick 261217-s2u — the chosen photo placement is sampled at its own
//  placement (position, scale, rotation) and at full strength; a point
//  outside it is NO photo (null) — never the document Photo Reference or
//  the Background (UAT round 2, 2026-12-18). The document/Background chain
//  only answers when no placement is chosen (D-06 deletion fallback).
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';

const state = vi.hoisted(() => ({
  document: null as unknown,
  referenceVerdict: null as unknown,
  referenceBytesByRef: new Map<string, unknown>(),
  backgroundSource: null as unknown,
  decodedByBytes: new Map<unknown, unknown>(),
}));

// The decoded-pixel source: every pixel read goes through one shared mutable
// record, so the module-level scratch canvas cached by readImagePixelHex keeps
// working across tests while each test controls WHICH image pixel answers.
const readState = vi.hoisted(() => ({
  pixel: [10, 20, 30, 255] as [number, number, number, number],
  pixelAt: null as null | ((image: unknown, x: number, y: number) => [number, number, number, number]),
  lastDraw: null as null | { image: unknown; x: number; y: number },
}));

vi.mock('../../../stores/efxPaintStore', () => ({
  getDocument: () => state.document,
}));

vi.mock('../../../stores/physicPaintStore', () => ({
  physicPaintStore: {
    getReferenceSourceFrameVerdict: () => state.referenceVerdict,
    getReferenceSourceBytes: (ref: string) => state.referenceBytesByRef.get(ref) ?? null,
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
  backgroundVisible?: boolean;
  backgroundTransform?: Transform;
}) {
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
            transform: options.referenceTransform ?? IDENTITY,
            transformLocked: true,
          },
    background: {
      visible: options.backgroundVisible === true,
      transform: options.backgroundTransform ?? IDENTITY,
    },
  };
}

// One image identity tag per source role, encoded into the red channel so a
// sampled hex names BOTH the image that answered and the sampled pixel
// (green = x, blue = y).
type ImageTag = 'designated' | 'reference' | 'background';
const TAG_RGB: Record<ImageTag, number> = { designated: 100, reference: 150, background: 200 };

function taggedImage(tag: ImageTag, width: number, height: number): ImageBitmap {
  return { width, height, tag } as unknown as ImageBitmap;
}

function encodePixel(image: unknown, x: number, y: number): [number, number, number, number] {
  const tag = (image as { tag?: ImageTag } | null)?.tag;
  return [tag === undefined ? 255 : TAG_RGB[tag], x, y, 255];
}

function hexOf(tag: ImageTag, x: number, y: number): string {
  const [r, g, b] = [TAG_RGB[tag], x, y];
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

function photoEvent(overrides: {
  sourceRef?: string;
  transform?: Transform;
  opacity?: number;
} = {}): AquarellePhotoEvent {
  return {
    kind: 'photo',
    tick: 0,
    recordedOrder: 1,
    photoId: 1,
    playFrame: 0,
    keyId: 'key-1',
    sourceRef: overrides.sourceRef ?? 'ref-designated',
    transform: overrides.transform ?? IDENTITY,
    opacity: overrides.opacity ?? 1,
    projectWidth: 100,
    blendMode: 'normal',
    reliefDepth: 1,
  } as AquarellePhotoEvent;
}

/** Wire a decoded image behind a sourceRef in the store mock. */
function decodeDesignated(image: ImageBitmap, sourceRef = 'ref-designated'): AquarellePhotoEvent {
  const bytes = { tag: 'designated-bytes' };
  state.referenceBytesByRef.set(sourceRef, bytes);
  state.decodedByBytes.set(bytes, image);
  return photoEvent({ sourceRef });
}

/** Wire the document Photo Reference verdict + decoded image. */
function decodeReference(image: ImageBitmap): void {
  const bytes = { tag: 'reference-bytes' };
  state.referenceVerdict = { bytes };
  state.decodedByBytes.set(bytes, image);
}

/** Wire the background source + decoded image. */
function decodeBackground(image: ImageBitmap): void {
  const bytes = { tag: 'background-bytes' };
  state.backgroundSource = { bytes, scale: { x: 100, y: 100 } };
  state.decodedByBytes.set(bytes, image);
}

beforeEach(() => {
  state.document = null;
  state.referenceVerdict = null;
  state.referenceBytesByRef.clear();
  state.backgroundSource = null;
  state.decodedByBytes.clear();
  readState.pixel = [10, 20, 30, 255];
  readState.pixelAt = null;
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
        getImageData: () => {
          const draw = readState.lastDraw;
          const data = readState.pixelAt !== null && draw !== null
            ? readState.pixelAt(draw.image, draw.x, draw.y)
            : readState.pixel;
          return { data: new Uint8ClampedArray(data) };
        },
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

describe('createPhotoPickSampler — designated photo placement (quick 261217-s2u D-05/D-06)', () => {
  it('samples the designated image inside its placement and returns null outside it', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    readState.pixelAt = encodePixel;
    const designated = decodeDesignated(taggedImage('designated', 10, 10));
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: designated });
    expect(typeof sampler).toBe('function');
    // Identity placement over a 100×100 project, 10×10 image: centre → pixel (5,5);
    // u=0.52 → lx=0.02 → x = round((0.2 + 0.5) * 10) = 7.
    expect(sampler?.(0.5, 0.5)).toBe(hexOf('designated', 5, 5));
    expect(sampler?.(0.52, 0.5)).toBe(hexOf('designated', 7, 5));
    // Outside the 0.1-wide placement → null, never a clamped edge pixel.
    expect(sampler?.(0.8, 0.5)).toBeNull();
  });

  it('honours the placement position offset', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    readState.pixelAt = encodePixel;
    decodeDesignated(taggedImage('designated', 10, 10));
    const offsetPhoto = photoEvent({ transform: { ...IDENTITY, x: 20, y: 0 } });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: offsetPhoto });
    // centreU = 0.5 + 20/100 = 0.7 → the placement sits at u 0.65..0.75.
    expect(sampler?.(0.7, 0.5)).toBe(hexOf('designated', 5, 5));
    expect(sampler?.(0.5, 0.5)).toBeNull();
  });

  it('honours the placement scale (inverse divide before the pixel lookup)', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    readState.pixelAt = encodePixel;
    decodeDesignated(taggedImage('designated', 10, 10));
    const scaled = photoEvent({ transform: { ...IDENTITY, scaleX: 2 } });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: scaled });
    // u=0.54 → dx=0.04 → lx = 0.04/2 = 0.02 → x=7 (unscaled would read 9).
    expect(sampler?.(0.54, 0.5)).toBe(hexOf('designated', 7, 5));
  });

  it('honours the placement rotation (rotation 90 maps a point above the centre to the left side)', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    readState.pixelAt = encodePixel;
    decodeDesignated(taggedImage('designated', 10, 10));
    const rotated = photoEvent({ transform: { ...IDENTITY, rotation: 90 } });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: rotated });
    // (0.5, 0.47): dx=0, dy=-0.03 → rotated into the source as lx=-0.03 → x=2, y=5.
    expect(sampler?.(0.5, 0.47)).toBe(hexOf('designated', 2, 5));
  });

  it('returns the full-strength colour regardless of the placement opacity', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    readState.pixelAt = encodePixel;
    decodeDesignated(taggedImage('designated', 10, 10));
    const faint = photoEvent({ opacity: 0.3 });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: faint });
    expect(sampler?.(0.5, 0.5)).toBe(hexOf('designated', 5, 5));
  });

  it('outside the designated placement is no photo — never the document Photo Reference', () => {
    state.document = docWith({ referenceVisible: true });
    readState.pixelAt = encodePixel;
    decodeReference(taggedImage('reference', 10, 10));
    decodeDesignated(taggedImage('designated', 10, 10));
    const offsetPhoto = photoEvent({ transform: { ...IDENTITY, x: 20 } });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: offsetPhoto });
    expect(sampler?.(0.7, 0.5)).toBe(hexOf('designated', 5, 5));
    // u=0.5 is outside the designated placement at 0.65..0.75: the document
    // Photo Reference sits at ANOTHER placement (the artist moved it), so a
    // fall-through sampled a colour from elsewhere — the 2026-12-18 UAT
    // "painting on the white changes colour at every stroke".
    expect(sampler?.(0.5, 0.5)).toBeNull();
  });

  it('outside the designated placement is no photo — never the visible Background', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: true });
    readState.pixelAt = encodePixel;
    decodeBackground(taggedImage('background', 10, 10));
    decodeDesignated(taggedImage('designated', 10, 10));
    const offsetPhoto = photoEvent({ transform: { ...IDENTITY, x: 20 } });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: offsetPhoto });
    expect(sampler?.(0.7, 0.5)).toBe(hexOf('designated', 5, 5));
    expect(sampler?.(0.5, 0.5)).toBeNull();
  });

  it('a designated source that does not resolve fails closed (null), never another placement', () => {
    state.document = docWith({ referenceVisible: true });
    readState.pixelAt = encodePixel;
    decodeReference(taggedImage('reference', 10, 10));
    // sourceRef 'ref-missing' has no bytes in the store map.
    const missing = photoEvent({ sourceRef: 'ref-missing' });
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: missing });
    expect(sampler?.(0.5, 0.5)).toBeNull();
  });

  it('a designated photo with no document photoReference and a hidden Background still yields a sampler', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    readState.pixelAt = encodePixel;
    const designated = decodeDesignated(taggedImage('designated', 10, 10));
    const sampler = createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: designated });
    expect(sampler).not.toBeNull();
    expect(sampler?.(0.5, 0.5)).toBe(hexOf('designated', 5, 5));
  });

  it('no designated photo and nothing visible still returns null', () => {
    state.document = docWith({ referenceVisible: null, backgroundVisible: false });
    expect(createPhotoPickSampler('layer', 0, 100, 100, { designatedPhoto: null })).toBeNull();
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
