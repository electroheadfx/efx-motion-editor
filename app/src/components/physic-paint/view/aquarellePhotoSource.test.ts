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

import type { PhotoReferenceTrack } from '../../../efx-paint/document/efxPaintDocument';
import type { AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload';
import {
  applyPhotoRevealOpacity,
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
});

afterEach(() => {
  state.document = null;
  state.referenceVerdict = null;
  state.verdictCalls = [];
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

describe('applyPhotoRevealOpacity (quick 261228-qv5)', () => {
  it('null returns the very same placements array (the shipped law stays byte-identical)', () => {
    const placements: readonly AquarellePhotoSourcePlacement[] = [
      makePlacement({ sourceRef: 'reference' }),
      makePlacement({ sourceRef: 'recorded', opacity: 0.25 }),
    ];
    expect(applyPhotoRevealOpacity(placements, null)).toBe(placements);
  });

  it('an override copies every placement (reference AND recorded) with clamp(override / 100) opacity, preserving every other field', () => {
    const reference = makePlacement({ sourceRef: 'reference', opacity: 0.4 });
    const recorded = makePlacement({ sourceRef: 'recorded', opacity: 0.25 });
    const overridden = applyPhotoRevealOpacity([reference, recorded], 60);
    expect(overridden).toHaveLength(2);
    expect(overridden[0]).toEqual({ ...reference, opacity: 0.6 });
    expect(overridden[1]).toEqual({ ...recorded, opacity: 0.6 });
    expect(overridden[0]).not.toBe(reference);
    expect(overridden[1]).not.toBe(recorded);
    // The originals are never mutated.
    expect(reference.opacity).toBe(0.4);
    expect(recorded.opacity).toBe(0.25);
  });

  it('clamps the ratio into 0..1 and keeps an empty list empty', () => {
    const placement = makePlacement({ opacity: 0.5 });
    expect(applyPhotoRevealOpacity([placement], 0)[0]!.opacity).toBe(0);
    expect(applyPhotoRevealOpacity([placement], 100)[0]!.opacity).toBe(1);
    expect(applyPhotoRevealOpacity([placement], -20)[0]!.opacity).toBe(0);
    expect(applyPhotoRevealOpacity([placement], 150)[0]!.opacity).toBe(1);
    expect(applyPhotoRevealOpacity([], 60)).toEqual([]);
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
