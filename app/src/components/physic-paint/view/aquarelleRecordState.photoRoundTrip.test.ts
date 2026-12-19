// ============================================================
//  aquarelleRecordState.photoRoundTrip.test.ts —
//  quick 261217-s2u (D-01, D-04).
//
//  The save/reopen round-trip keeps a photo placement: restore
//  pushes the photo verbatim, advances the record clock to its
//  tick and reserves its photoId (the next placement gets a
//  higher one); the key-identity remap moves a mapped photo's
//  playFrame (copied transform, key unchanged) and drops an
//  unmapped photo; a reopen simulation keeps the photo with every
//  field intact.
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import type {
  AquarellePoint,
  AquarelleStroke,
} from '@efxlab/efx-watercolor/payload';
import { createPhotoEvent } from '@efxlab/efx-watercolor/payload';
import {
  aquarelleRecordClock,
  getAquarelleEventsForFrame,
  getAquarellePhotoEventsForFrame,
  getRecordedAquarellePayloadTimeline,
  getRecordedAquarellePhotoEvents,
  getRecordedAquarelleStroke,
  recordAquarellePhotoPlacement,
  recordAquarelleStroke,
  remapAquarelleScriptsForRecords,
  resetAquarelleRecordState,
  restoreAquarelleRecordTimeline,
  type AquarellePhotoPlacementInput,
} from './aquarelleRecordState';

function point(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function stroke(mutationId: number, playFrame: number): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#103c65',
    params: { size: 12 },
    brushId: 'round',
    points: [point(0.1, 0.5), point(0.2, 0.5)],
    mutationId,
    timestamp: mutationId,
    playFrame,
  };
}

function photoInput(
  overrides: Partial<AquarellePhotoPlacementInput> = {},
): AquarellePhotoPlacementInput {
  return {
    playFrame: 10,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 5, y: -3, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 0.8,
    projectWidth: 200,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  };
}

function restoredPhoto(overrides: {
  photoId?: number;
  tick?: number;
  playFrame?: number;
  keyId?: string;
} = {}) {
  return createPhotoEvent({
    tick: overrides.tick ?? 42,
    recordedOrder: 123,
    photoId: overrides.photoId ?? 900001,
    playFrame: overrides.playFrame ?? 7,
    keyId: overrides.keyId ?? 'key-a',
    sourceRef: 'ref-restored',
    transform: { x: 1, y: 2, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
    opacity: 0.5,
    projectWidth: 1920,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
  });
}

beforeEach(() => {
  resetAquarelleRecordState();
});

describe('quick 261217-s2u restoreAquarelleRecordTimeline photo round-trip', () => {
  it('keeps a photo verbatim, advances the clock to its tick and reserves its photoId', () => {
    const restored = restoredPhoto();
    const changed = restoreAquarelleRecordTimeline([restored]);
    expect(changed).toBe(0);
    expect(getRecordedAquarellePayloadTimeline()).toHaveLength(1);
    expect(getRecordedAquarellePayloadTimeline()[0]).toBe(restored);
    expect(getAquarellePhotoEventsForFrame(7)).toEqual([restored]);
    expect(getAquarellePhotoEventsForFrame(7)[0]!.reliefDepth).toBe(1);
    expect(aquarelleRecordClock()).toBeGreaterThanOrEqual(42);

    const next = recordAquarellePhotoPlacement(photoInput({ playFrame: 8 }));
    expect(next.photoId).toBeGreaterThan(restored.photoId);
    expect(next.photoId).toBe(restored.photoId + 1);
  });

  it('restores several photos in timeline order', () => {
    const first = restoredPhoto({ photoId: 900002, playFrame: 7 });
    const second = restoredPhoto({ photoId: 900003, playFrame: 8 });
    restoreAquarelleRecordTimeline([first, second]);
    expect(getRecordedAquarellePhotoEvents().map((event) => event.photoId)).toEqual([900002, 900003]);
    expect(getAquarellePhotoEventsForFrame(7)).toEqual([first]);
    expect(getAquarellePhotoEventsForFrame(8)).toEqual([second]);
  });
});

describe('quick 261217-s2u remapAquarelleScriptsForRecords photo rules', () => {
  it('moves a mapped photo (copied transform, key unchanged) and drops an unmapped photo', () => {
    const movedPhoto = createPhotoEvent({
      tick: 10,
      recordedOrder: 100,
      photoId: 11,
      playFrame: 10,
      keyId: 'key-a',
      sourceRef: 'ref-moved',
      transform: { x: 1, y: 2, scaleX: 1.5, scaleY: 0.75, rotation: 30 },
      opacity: 0.5,
      projectWidth: 1920,
      blendMode: 'overlay',
      reliefDepth: 1,
      hue: 0,
      saturation: 0,
      contrast: 0,
      exposure: 0,
    });
    const droppedPhoto = createPhotoEvent({
      tick: 11,
      recordedOrder: 101,
      photoId: 12,
      playFrame: 14,
      keyId: 'key-b',
      sourceRef: 'ref-dropped',
      transform: { x: 3, y: 4, scaleX: 1, scaleY: 1, rotation: 0 },
      opacity: 0.6,
      projectWidth: 1920,
      blendMode: 'normal',
      reliefDepth: 1,
      hue: 0,
      saturation: 0,
      contrast: 0,
      exposure: 0,
    });
    restoreAquarelleRecordTimeline([movedPhoto, droppedPhoto]);

    const result = remapAquarelleScriptsForRecords(
      [
        { keyId: 'key-a', appFrame: 10 },
        { keyId: 'key-b', appFrame: 14 },
      ],
      [{ keyId: 'key-a', appFrame: 4 }],
    );
    expect(result).not.toBeNull();

    const moved = getAquarellePhotoEventsForFrame(4);
    expect(moved).toHaveLength(1);
    expect(moved[0]).not.toBe(movedPhoto);
    expect(moved[0]!.photoId).toBe(11);
    expect(moved[0]!.playFrame).toBe(4);
    expect(moved[0]!.keyId).toBe('key-a');
    expect(moved[0]!.tick).toBe(10);
    expect(moved[0]!.recordedOrder).toBe(100);
    expect(moved[0]!.sourceRef).toBe('ref-moved');
    expect(moved[0]!.blendMode).toBe('overlay');
    expect(moved[0]!.reliefDepth).toBe(1);
    expect(moved[0]!.transform).toEqual(movedPhoto.transform);
    expect(moved[0]!.transform).not.toBe(movedPhoto.transform);

    expect(getAquarellePhotoEventsForFrame(10)).toEqual([]);
    expect(getAquarellePhotoEventsForFrame(14)).toEqual([]);
    expect(getRecordedAquarellePhotoEvents().map((event) => event.photoId)).toEqual([11]);
  });
});

describe('quick 261217-s2u reopen simulation', () => {
  it('records a stroke + a photo, restores the saved frame timeline and keeps the photo fields', () => {
    const frame = 21;
    recordAquarelleStroke(900, stroke(900, frame), 'key-a');
    const photo = recordAquarellePhotoPlacement(
      photoInput({
        playFrame: frame,
        keyId: 'key-a',
        sourceRef: 'ref-reopen',
        transform: { x: 7, y: -2, scaleX: 2, scaleY: 1.25, rotation: 15 },
        opacity: 0.42,
        projectWidth: 1600,
        blendMode: 'multiply',
      }),
    );
    const saved = getAquarelleEventsForFrame(frame);
    expect(saved).toHaveLength(2);
    expect(saved.some((event) => 'kind' in event && event.kind === 'photo')).toBe(true);

    // Close the session, then reopen from the saved timeline.
    resetAquarelleRecordState();
    expect(getRecordedAquarellePayloadTimeline()).toHaveLength(0);
    restoreAquarelleRecordTimeline(saved);

    const reopened = getAquarellePhotoEventsForFrame(frame);
    expect(reopened).toHaveLength(1);
    expect(reopened[0]).toBe(photo);
    expect(reopened[0]).toEqual(photo);
    expect(reopened[0]!.sourceRef).toBe('ref-reopen');
    expect(reopened[0]!.transform).toEqual({
      x: 7,
      y: -2,
      scaleX: 2,
      scaleY: 1.25,
      rotation: 15,
    });
    expect(reopened[0]!.opacity).toBe(0.42);
    expect(reopened[0]!.projectWidth).toBe(1600);
    expect(reopened[0]!.blendMode).toBe('multiply');
    expect(reopened[0]!.reliefDepth).toBe(1);
    expect(reopened[0]!.keyId).toBe('key-a');
    expect(getRecordedAquarelleStroke(900)).toBeDefined();
    expect(getAquarelleEventsForFrame(frame)).toHaveLength(2);
  });
});
