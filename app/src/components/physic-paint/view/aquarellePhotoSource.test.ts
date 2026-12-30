// ============================================================
//  aquarellePhotoSource.test.ts — the reveal photo source, reference
//  first (quick 261228-jgk).
//
//  Standing pins:
//    · resolvePhotoReferencePlacementAt is fail-closed: null for a
//      missing document, a null photoReference track, a null frame
//      verdict or an invalid projectWidth (0, negative, non-finite)
//    · the placement is built from the track (transform copied by
//      value, opacity, blendMode, reliefDepth, grade) + verdict.ref
//    · visibleInStudio false still resolves (Visibility never gates)
//    · absent grade fields default to the neutral 0
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  document: null as unknown,
  referenceVerdict: null as unknown,
  verdictCalls: [] as Array<{ layerId: string; frame: number }>,
  photoRows: [] as unknown[],
  photoRowFrames: [] as number[],
}));

vi.mock('../../../stores/efxPaintStore', () => ({
  getDocument: () => state.document,
}));

vi.mock('../../../stores/physicPaintStore', () => ({
  physicPaintStore: {
    getReferenceSourceFrameVerdict: (layerId: string, frame: number) => {
      state.verdictCalls.push({ layerId, frame });
      return state.referenceVerdict;
    },
  },
}));

// quick 261230-rcz: the Auto-color Photo availability mirrors the Photo spray
// availability — a painted placement (listPhotoObjectRows) OR a frame-resolved
// Photo Reference (resolvePhotoReferencePlacementAt).
vi.mock('./aquarellePhotoDesignation', () => ({
  listPhotoObjectRows: (frame: number) => {
    state.photoRowFrames.push(frame);
    return state.photoRows;
  },
}));

import type { PhotoReferenceTrack } from '../../../efx-paint/document/efxPaintDocument';
import type { AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload';
import {
  autoColorPhotoSourceAvailable,
  effectiveAutoColorSource,
  photoPrintBasePlacements,
  photoReferencePlacement,
  photoRevealFollowOpacityPercent,
  resolvePhotoReferencePlacementAt,
} from './aquarellePhotoSource';

function makeTrack(overrides: Partial<PhotoReferenceTrack> = {}): PhotoReferenceTrack {
  return {
    id: 'ref',
    sourceFrameRefs: ['source-1'],
    revision: 0,
    visibleInStudio: true,
    opacity: 0.6,
    transform: { x: 12, y: -8, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
    transformLocked: true,
    blendMode: 'screen',
    reliefDepth: 0.7,
    hue: 12,
    saturation: -0.2,
    contrast: 0.25,
    exposure: -0.5,
    ...overrides,
  };
}

function makeVerdict(ref = 'lib/photo.png') {
  return { ref, bytes: new Uint8Array(4), clamped: false };
}

beforeEach(() => {
  state.document = null;
  state.referenceVerdict = null;
  state.verdictCalls = [];
  state.photoRows = [];
  state.photoRowFrames = [];
});

afterEach(() => {
  state.document = null;
  state.referenceVerdict = null;
  state.verdictCalls = [];
  state.photoRows = [];
  state.photoRowFrames = [];
});

describe('resolvePhotoReferencePlacementAt (quick 261228-jgk)', () => {
  it('fails closed when the document, the photoReference track or the verdict is missing', () => {
    expect(resolvePhotoReferencePlacementAt('layer-1', 3, 1920)).toBeNull();
    state.document = { photoReference: null };
    expect(resolvePhotoReferencePlacementAt('layer-1', 3, 1920)).toBeNull();
    state.document = { photoReference: makeTrack() };
    expect(resolvePhotoReferencePlacementAt('layer-1', 3, 1920)).toBeNull();
    state.referenceVerdict = makeVerdict();
    expect(resolvePhotoReferencePlacementAt('layer-1', 3, 1920)).not.toBeNull();
  });

  it('fails closed on an invalid projectWidth without asking the store', () => {
    state.document = { photoReference: makeTrack() };
    state.referenceVerdict = makeVerdict();
    for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      state.verdictCalls = [];
      expect(resolvePhotoReferencePlacementAt('layer-1', 3, bad), String(bad)).toBeNull();
      expect(state.verdictCalls, String(bad)).toEqual([]);
    }
  });

  it('builds ONE placement from the track and the frame-aligned verdict', () => {
    const track = makeTrack();
    state.document = { photoReference: track };
    state.referenceVerdict = makeVerdict();
    const placement = resolvePhotoReferencePlacementAt('layer-1', 7, 1080);
    expect(placement).toEqual({
      sourceRef: 'lib/photo.png',
      transform: { x: 12, y: -8, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
      opacity: 0.6,
      projectWidth: 1080,
      blendMode: 'screen',
      reliefDepth: 0.7,
      hue: 12,
      saturation: -0.2,
      contrast: 0.25,
      exposure: -0.5,
    });
    expect(placement!.transform).not.toBe(track.transform);
    expect(state.verdictCalls).toEqual([{ layerId: 'layer-1', frame: 7 }]);
  });

  it('resolves with visibleInStudio false — the Visibility switch never gates the source', () => {
    state.document = { photoReference: makeTrack({ visibleInStudio: false }) };
    state.referenceVerdict = makeVerdict();
    const placement = resolvePhotoReferencePlacementAt('layer-1', 0, 1920);
    expect(placement).not.toBeNull();
    expect(placement!.sourceRef).toBe('lib/photo.png');
  });

  it('defaults absent grade fields to the neutral 0', () => {
    const { hue: _hue, saturation: _saturation, contrast: _contrast, exposure: _exposure, ...bare } =
      makeTrack();
    state.document = { photoReference: bare };
    state.referenceVerdict = makeVerdict();
    const placement = resolvePhotoReferencePlacementAt('layer-1', 0, 1920);
    expect(placement).toMatchObject({ hue: 0, saturation: 0, contrast: 0, exposure: 0 });
  });
});

describe('photoReferencePlacement (quick 261228-jgk)', () => {
  it('copies the transform by value and carries the track fields', () => {
    const track = makeTrack();
    const placement = photoReferencePlacement(track, 'ref-a', 800);
    expect(placement.transform).toEqual(track.transform);
    expect(placement.transform).not.toBe(track.transform);
    expect(placement.sourceRef).toBe('ref-a');
    expect(placement.projectWidth).toBe(800);
    expect(placement.opacity).toBe(0.6);
    expect(placement.blendMode).toBe('screen');
    expect(placement.reliefDepth).toBe(0.7);
    expect(placement.hue).toBe(12);
    expect(placement.saturation).toBe(-0.2);
    expect(placement.contrast).toBe(0.25);
    expect(placement.exposure).toBe(-0.5);
  });
});

function makePlacement(overrides: Partial<AquarellePhotoSourcePlacement> = {}): AquarellePhotoSourcePlacement {
  return {
    sourceRef: 'ref-a',
    transform: { x: 1, y: 2, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 0.4,
    projectWidth: 800,
    blendMode: 'normal',
    reliefDepth: 0.5,
    hue: 1,
    saturation: 2,
    contrast: 3,
    exposure: 4,
    ...overrides,
  };
}

describe('photoPrintBasePlacements (2026-12-29 — photo opacity = brush opacity)', () => {
  it('copies every placement (reference AND recorded) at FULL opacity — the print source has no white matte', () => {
    const reference = makePlacement({ sourceRef: 'reference', opacity: 0.4 });
    const recorded = makePlacement({ sourceRef: 'recorded', opacity: 0.25 });
    const base = photoPrintBasePlacements([reference, recorded]);
    expect(base).toHaveLength(2);
    expect(base[0]).toEqual({ ...reference, opacity: 1 });
    expect(base[1]).toEqual({ ...recorded, opacity: 1 });
    expect(base[0]).not.toBe(reference);
    expect(base[1]).not.toBe(recorded);
    // The originals are never mutated — the compositing keeps its own opacity.
    expect(reference.opacity).toBe(0.4);
    expect(recorded.opacity).toBe(0.25);
  });

  it('keeps an empty list empty', () => {
    expect(photoPrintBasePlacements([])).toEqual([]);
  });
});

describe('photoRevealFollowOpacityPercent (quick 261228-qv5)', () => {
  it('the reference placement wins when one resolves', () => {
    expect(
      photoRevealFollowOpacityPercent(
        makePlacement({ sourceRef: 'reference', opacity: 0.4 }),
        [makePlacement({ sourceRef: 'recorded', opacity: 0.9 })],
      ),
    ).toBe(40);
  });

  it('falls back to the last recorded placement, rounded', () => {
    expect(
      photoRevealFollowOpacityPercent(null, [
        makePlacement({ opacity: 0.25 }),
        makePlacement({ opacity: 0.6 }),
      ]),
    ).toBe(60);
    expect(photoRevealFollowOpacityPercent(null, [makePlacement({ opacity: 0.405 })])).toBe(41);
  });

  it('returns null when nothing resolves', () => {
    expect(photoRevealFollowOpacityPercent(null, [])).toBeNull();
  });
});

describe('autoColorPhotoSourceAvailable + effectiveAutoColorSource (quick 261230-rcz)', () => {
  it('true on a painted placement — listPhotoObjectRows is asked for the frame', () => {
    state.photoRows = [{ photoId: 1 }];
    expect(autoColorPhotoSourceAvailable(5, 'layer-1', 1920)).toBe(true);
    expect(state.photoRowFrames).toEqual([5]);
  });

  it('true on a frame-resolved document Photo Reference without any placement', () => {
    state.document = { photoReference: makeTrack() };
    state.referenceVerdict = makeVerdict();
    expect(autoColorPhotoSourceAvailable(5, 'layer-1', 1920)).toBe(true);
    expect(state.verdictCalls).toEqual([{ layerId: 'layer-1', frame: 5 }]);
  });

  it('fails closed: neither placement nor reference', () => {
    expect(autoColorPhotoSourceAvailable(5, 'layer-1', 1920)).toBe(false);
  });

  it('fails closed: a reference without a frame verdict', () => {
    state.document = { photoReference: makeTrack() };
    state.referenceVerdict = null;
    expect(autoColorPhotoSourceAvailable(5, 'layer-1', 1920)).toBe(false);
  });

  it('fails closed: no layerId, or an invalid projectWidth (0, negative, non-finite)', () => {
    state.document = { photoReference: makeTrack() };
    state.referenceVerdict = makeVerdict();
    expect(autoColorPhotoSourceAvailable(5, undefined, 1920)).toBe(false);
    for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(autoColorPhotoSourceAvailable(5, 'layer-1', bad), String(bad)).toBe(false);
    }
  });

  it('a painted placement answers true even with an invalid width and no layer', () => {
    state.photoRows = [{ photoId: 1 }];
    expect(autoColorPhotoSourceAvailable(5, undefined, 0)).toBe(true);
    expect(autoColorPhotoSourceAvailable(5, 'layer-1', Number.NaN)).toBe(true);
  });

  it('effectiveAutoColorSource downgrades photo to canvas only when no photo source exists', () => {
    expect(effectiveAutoColorSource('photo', true)).toBe('photo');
    expect(effectiveAutoColorSource('photo', false)).toBe('canvas');
    expect(effectiveAutoColorSource('canvas', true)).toBe('canvas');
    expect(effectiveAutoColorSource('canvas', false)).toBe('canvas');
  });
});
