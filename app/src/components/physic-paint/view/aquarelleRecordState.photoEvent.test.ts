// ============================================================
//  aquarelleRecordState.photoEvent.test.ts — quick 261217-s2u.
//
//  The photo placement is a timeline event on the ONE payload
//  union (D-01): recorded by append, anchored to its playFrame
//  and keyId, purgeable by scope, undoable by identity, and
//  restored verbatim with its clock tick and photoId reserved.
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import type { AquarellePoint, AquarelleStroke } from '@efxlab/efx-watercolor/payload';
import { createPhotoEvent } from '@efxlab/efx-watercolor/payload';
import {
  aquarelleRecordClock,
  aquarelleStrokesRevision,
  aquarelleStrokeSerial,
  emitAquarelleDry,
  getAquarelleEventsForFrame,
  getAquarellePhotoEventsForFrame,
  getRecordedAquarellePayloadTimeline,
  getRecordedAquarellePhotoEvents,
  getRecordedAquarelleStroke,
  hasAquarellePaintScriptForFrame,
  hasAquarelleScriptForFrame,
  hasAquarelleScriptForKey,
  isAquarelleEventRenderVisible,
  purgeAllAquarelleKeyScripts,
  purgeAquarelleFrameScript,
  recordAquarellePhotoPlacement,
  recordAquarelleStroke,
  remapAquarelleScriptsForRecords,
  removeAquarellePhotoPlacement,
  resetAquarelleRecordState,
  restoreAquarellePhotoPlacement,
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

describe('recordAquarellePhotoPlacement', () => {
  it('appends one photo event with the clock tick, finite order, increasing photoId, copied transform and a revision bump', () => {
    const revisionBefore = aquarelleStrokesRevision.value;
    const clockBefore = Math.max(0, Math.trunc(aquarelleRecordClock()));
    const input = photoInput();
    const first = recordAquarellePhotoPlacement(input);

    expect(first.kind).toBe('photo');
    expect(first.tick).toBe(clockBefore);
    expect(Number.isFinite(first.recordedOrder)).toBe(true);
    expect(first.photoId).toBeGreaterThanOrEqual(1);
    expect(first.playFrame).toBe(10);
    expect(first.keyId).toBe('key-a');
    expect(first.sourceRef).toBe('ref-a');
    expect(first.opacity).toBe(0.8);
    expect(first.projectWidth).toBe(200);
    expect(first.blendMode).toBe('normal');
    expect(first.reliefDepth).toBe(1);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    // The producer's transform object was copied, never aliased.
    input.transform.x = 777;
    expect(first.transform.x).toBe(5);
    expect(first.transform).not.toBe(input.transform);

    const second = recordAquarellePhotoPlacement(photoInput({ playFrame: 11 }));
    expect(second.photoId).toBe(first.photoId + 1);
    expect(getRecordedAquarellePayloadTimeline()).toContain(first);
    expect(getRecordedAquarellePayloadTimeline()).toContain(second);
  });

  it('forwards the input blendMode into the recorded photo event', () => {
    const screen = recordAquarellePhotoPlacement(photoInput({ blendMode: 'screen' }));
    const multiply = recordAquarellePhotoPlacement(photoInput({ blendMode: 'multiply' }));
    expect(screen.blendMode).toBe('screen');
    expect(multiply.blendMode).toBe('multiply');
  });

  it('forwards the input reliefDepth verbatim into the recorded photo event', () => {
    const quarter = recordAquarellePhotoPlacement(photoInput({ reliefDepth: 0.25 }));
    const zero = recordAquarellePhotoPlacement(photoInput({ reliefDepth: 0 }));
    expect(quarter.reliefDepth).toBe(0.25);
    expect(zero.reliefDepth).toBe(0);
  });

  it('forwards the colour grade verbatim into the recorded photo event (67-UAT-2)', () => {
    const graded = recordAquarellePhotoPlacement(photoInput({ hue: -30, saturation: -0.3, contrast: 0.4, exposure: 0.75 }));
    expect(graded.hue).toBe(-30);
    expect(graded.saturation).toBe(-0.3);
    expect(graded.contrast).toBe(0.4);
    expect(graded.exposure).toBe(0.75);
    const neutral = recordAquarellePhotoPlacement(photoInput());
    expect(neutral.hue).toBe(0);
    expect(neutral.saturation).toBe(0);
    expect(neutral.contrast).toBe(0);
    expect(neutral.exposure).toBe(0);
  });

  it('returns only photos in timeline order from getRecordedAquarellePhotoEvents and only that frame from getAquarellePhotoEventsForFrame', () => {
    const a = recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    const b = recordAquarellePhotoPlacement(photoInput({ playFrame: 11 }));
    const c = recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    emitAquarelleDry(3);

    expect(Array.from(getRecordedAquarellePhotoEvents())).toEqual([a, b, c]);
    expect(Array.from(getAquarellePhotoEventsForFrame(10))).toEqual([a, c]);
    expect(Array.from(getAquarellePhotoEventsForFrame(11))).toEqual([b]);
    expect(Array.from(getAquarellePhotoEventsForFrame(12))).toEqual([]);
  });
});

describe('photo events across the frame getters', () => {
  it('includes photos for their own playFrame only in getAquarelleEventsForFrame', () => {
    const photo = recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    expect(getAquarelleEventsForFrame(10)).toContain(photo);
    expect(getAquarelleEventsForFrame(11)).not.toContain(photo);
  });

  it('treats a photo as render-visible', () => {
    const photo = recordAquarellePhotoPlacement(photoInput());
    expect(isAquarelleEventRenderVisible(photo)).toBe(true);
  });

  it('marks a photo-only frame as scripted and paint-scripted', () => {
    recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    expect(hasAquarelleScriptForFrame(10)).toBe(true);
    expect(hasAquarellePaintScriptForFrame(10)).toBe(true);
    expect(hasAquarelleScriptForFrame(11)).toBe(false);
    expect(hasAquarellePaintScriptForFrame(11)).toBe(false);
  });

  it('hasAquarelleScriptForKey matches only the photo keyId on its frame', () => {
    recordAquarellePhotoPlacement(photoInput({ playFrame: 10, keyId: 'key-a' }));
    expect(hasAquarelleScriptForKey(10, 'key-a')).toBe(true);
    expect(hasAquarelleScriptForKey(10, 'key-b')).toBe(false);
    expect(hasAquarelleScriptForKey(11, 'key-a')).toBe(false);
  });
});

describe('removeAquarellePhotoPlacement / restoreAquarellePhotoPlacement', () => {
  it('splices the photo out, returns its event and index, and restores it at the same index', () => {
    const first = recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    const second = recordAquarellePhotoPlacement(photoInput({ playFrame: 11 }));
    const before = [...getRecordedAquarellePayloadTimeline()];

    const revisionBefore = aquarelleStrokesRevision.value;
    const removed = removeAquarellePhotoPlacement(first.photoId);
    expect(removed).not.toBeNull();
    expect(removed!.event).toBe(first);
    expect(removed!.index).toBe(0);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);
    expect(getRecordedAquarellePayloadTimeline()).toEqual([second]);

    const revisionAfterRemove = aquarelleStrokesRevision.value;
    expect(restoreAquarellePhotoPlacement(removed!)).toBe(true);
    expect(aquarelleStrokesRevision.value).toBe(revisionAfterRemove + 1);
    expect(getRecordedAquarellePayloadTimeline()).toEqual(before);
  });

  it('returns null for a missing photo id and never bumps', () => {
    recordAquarellePhotoPlacement(photoInput());
    const revisionBefore = aquarelleStrokesRevision.value;
    expect(removeAquarellePhotoPlacement(123456789)).toBeNull();
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
  });

  it('restore returns false when the photo id is already present', () => {
    const first = recordAquarellePhotoPlacement(photoInput());
    const revisionBefore = aquarelleStrokesRevision.value;
    expect(
      restoreAquarellePhotoPlacement({ event: first, index: 0 }),
    ).toBe(false);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarellePhotoEvents()).toHaveLength(1);
  });
});

describe('photo events across purge', () => {
  it('unscoped purge removes the frame photo with the strokes and keeps Dry and other frames', () => {
    recordAquarelleStroke(101, stroke(101, 10));
    const gone = recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    const kept = recordAquarellePhotoPlacement(photoInput({ playFrame: 11 }));
    emitAquarelleDry(5);

    const revisionBefore = aquarelleStrokesRevision.value;
    expect(purgeAquarelleFrameScript(10)).toBe(2);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    const timeline = getRecordedAquarellePayloadTimeline();
    expect(timeline).toContain(kept);
    expect(timeline).not.toContain(gone);
    expect(Array.from(getRecordedAquarellePhotoEvents())).toEqual([kept]);
    expect(timeline.some((event) => 'kind' in event && event.kind === 'dry')).toBe(true);
  });

  it('key-scoped purge splits photos by key and frame', () => {
    recordAquarelleStroke(1, stroke(1, 10), 'key-a');
    const stillKeyA = recordAquarellePhotoPlacement(photoInput({ playFrame: 11, keyId: 'key-a' }));
    const keyB = recordAquarellePhotoPlacement(photoInput({ playFrame: 10, keyId: 'key-b' }));
    const keyA = recordAquarellePhotoPlacement(photoInput({ playFrame: 10, keyId: 'key-a' }));

    expect(purgeAquarelleFrameScript(10, 'key-a')).toBe(2);

    const timeline = getRecordedAquarellePayloadTimeline();
    expect(timeline).not.toContain(keyA);
    expect(timeline).toContain(keyB);
    expect(timeline).toContain(stillKeyA);
    expect(getRecordedAquarelleStroke(1)).toBeUndefined();
  });

  it('keeps the frame serial counter while a photo is a same-frame survivor (WR-01)', () => {
    recordAquarelleStroke(2, stroke(2, 10), 'key-a');
    expect(aquarelleStrokeSerial(2, 10)).toBe(1);
    recordAquarellePhotoPlacement(photoInput({ playFrame: 10, keyId: 'key-b' }));

    expect(purgeAquarelleFrameScript(10, 'key-a')).toBe(1);
    expect(getRecordedAquarelleStroke(2)).toBeUndefined();

    recordAquarelleStroke(3, stroke(3, 10), 'key-b');
    expect(aquarelleStrokeSerial(3, 10)).toBe(2);
  });

  it('purgeAll removes and counts photos while keeping Dry events', () => {
    recordAquarelleStroke(1, stroke(1, 10));
    recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    recordAquarellePhotoPlacement(photoInput({ playFrame: 11 }));
    emitAquarelleDry(9);

    const revisionBefore = aquarelleStrokesRevision.value;
    expect(purgeAllAquarelleKeyScripts()).toBe(3);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);
    expect(getRecordedAquarellePhotoEvents()).toHaveLength(0);
    const timeline = getRecordedAquarellePayloadTimeline();
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({ kind: 'dry', tick: 9 });

    // Only Dry remains: a second call is a no-op.
    const revisionAfter = aquarelleStrokesRevision.value;
    expect(purgeAllAquarelleKeyScripts()).toBe(0);
    expect(aquarelleStrokesRevision.value).toBe(revisionAfter);
  });
});

describe('photo events across restore and remap', () => {
  it('restores a photo verbatim, advances the clock to its tick and reserves the next photoId above it', () => {
    const photo = restoredPhoto({ photoId: 900001, tick: 42 });
    restoreAquarelleRecordTimeline([photo]);
    expect(getRecordedAquarellePayloadTimeline()[0]).toBe(photo);
    expect(aquarelleRecordClock()).toBe(42);

    const next = recordAquarellePhotoPlacement(photoInput());
    expect(next.photoId).toBe(900002);
    expect(next.tick).toBe(42);
  });

  it('remaps a mapped photo playFrame with a copied transform and drops an unmapped one', () => {
    const mapped = restoredPhoto({ photoId: 900011, playFrame: 10 });
    const dropped = restoredPhoto({ photoId: 900012, playFrame: 14 });
    restoreAquarelleRecordTimeline([mapped, dropped]);

    const result = remapAquarelleScriptsForRecords(
      [
        { keyId: 'a', appFrame: 10 },
        { keyId: 'b', appFrame: 14 },
      ],
      [{ keyId: 'a', appFrame: 4 }],
    );

    expect(result).toEqual({ moved: 0, dropped: 0 });
    const photos = getRecordedAquarellePhotoEvents();
    expect(photos).toHaveLength(1);
    expect(photos[0]!.photoId).toBe(900011);
    expect(photos[0]!.playFrame).toBe(4);
    expect(photos[0]!.transform).not.toBe(mapped.transform);
    expect(photos[0]!.transform).toEqual(mapped.transform);
    expect(getAquarellePhotoEventsForFrame(14)).toHaveLength(0);
  });

  it('never reads .engine on a photo across all consumers', () => {
    recordAquarellePhotoPlacement(photoInput({ playFrame: 10, keyId: 'key-a' }));
    expect(() => {
      getAquarelleEventsForFrame(10);
      isAquarelleEventRenderVisible(getRecordedAquarellePhotoEvents()[0]!);
      hasAquarelleScriptForFrame(10);
      hasAquarelleScriptForKey(10, 'key-a');
      hasAquarellePaintScriptForFrame(10);
      remapAquarelleScriptsForRecords(
        [{ keyId: 'a', appFrame: 10 }],
        [{ keyId: 'a', appFrame: 10 }],
      );
      purgeAquarelleFrameScript(10, 'key-a');
      purgeAllAquarelleKeyScripts();
    }).not.toThrow();
  });
});
