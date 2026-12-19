// ============================================================
//  studioScriptSnapshotController.photo.test.ts —
//  quick 261217-s2u (D-01, D-04, D-05).
//
//  A photo placement is a timeline event keyed by its own
//  photoId, anchored to the key at its playFrame. The snapshot
//  save/restore seam treats it as neither a stroke mutation (no
//  key anchor, no backfill) nor a Dry (never global): it survives
//  prune-to-live-keys exactly when its keyId is the live key at
//  its playFrame, and the session/retained union keys photos by
//  photoId — session copy wins, a dead-key retained photo
//  survives, a live-key retained photo absent from the session
//  was deleted in the session and is dropped.
// ============================================================

import { describe, expect, it } from 'vitest';
import type {
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarellePhotoEvent,
  AquarellePhotoEventInput,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import { createPhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation';
import {
  backfillSessionWatercolorAnchors,
  mergeStudioScriptSnapshotContent,
  pruneWatercolorEventsToLiveKeys,
  type StudioScriptSnapshotContent,
} from './studioScriptSnapshotController';

function fixturePoint(index: number): StudioPoint {
  return { x: 0.1 + index * 0.1, y: 0.2 + index * 0.1, p: 0.5, tx: 0, ty: 0, tw: 0, tick: index };
}

function fixtureStroke(playFrame: number, mutationId: number): StudioStroke<AquarelleStrokePayload> {
  return {
    pts: [fixturePoint(0), fixturePoint(1)],
    ticks: 1,
    cuisson: 2,
    motion: null,
    brushId: 'round',
    toolOverrides: {},
    traceSeed: 7,
    recordedOrder: 1,
    playFrame,
    color: '#000000',
    engine: {
      tool: 'brush',
      color: '#000000',
      params: { size: 10 },
      brushId: 'round',
      mutationId,
      diffusionFrames: 2,
      timestamp: 1,
      playFrame,
    },
  };
}

function fixtureDry(): AquarelleDryEvent {
  return { kind: 'dry', tick: 4, recordedOrder: 2 };
}

function fixturePhoto(overrides: Partial<AquarellePhotoEventInput> = {}): AquarellePhotoEvent {
  return createPhotoEvent({
    tick: 5,
    recordedOrder: 10,
    photoId: 1,
    playFrame: 7,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 1, y: 2, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 0.5,
    projectWidth: 1920,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  });
}

function retainedContent(events: AquarellePayloadEvent[]): StudioScriptSnapshotContent {
  return { watercolorEvents: events, watercolorKeyAnchors: [], durableBases: [] };
}

function isPhotoEvent(event: AquarellePayloadEvent): event is AquarellePhotoEvent {
  return 'kind' in event && event.kind === 'photo';
}

describe('quick 261217-s2u eventMutationId(photo) is undefined', () => {
  it('never emits a stroke key anchor for a photo, even when an anchor shares its id', () => {
    const photo = fixturePhoto({ photoId: 55, playFrame: 7, keyId: 'key-a' });
    const result = pruneWatercolorEventsToLiveKeys(
      [photo],
      new Set([7]),
      new Map([[7, 'key-a']]),
      [{ mutationId: 55, keyId: 'key-a' }],
    );
    expect(result.events).toEqual([photo]);
    expect(result.keyAnchors).toEqual([]);
  });

  it('the null-liveKeyIds branch also leaves the key-anchor list free of photos', () => {
    const photo = fixturePhoto({ photoId: 56, playFrame: 7, keyId: 'key-a' });
    const result = pruneWatercolorEventsToLiveKeys(
      [photo],
      new Set([7]),
      null,
      [{ mutationId: 56, keyId: 'key-a' }],
    );
    expect(result.events).toEqual([photo]);
    expect(result.keyAnchors).toEqual([]);
  });
});

describe('quick 261217-s2u pruneWatercolorEventsToLiveKeys photo rules', () => {
  it('keeps a photo whose keyId equals the live key at its playFrame and drops mismatched or dead-frame photos', () => {
    const matching = fixturePhoto({ photoId: 1, playFrame: 7, keyId: 'key-a' });
    const reassigned = fixturePhoto({ photoId: 2, playFrame: 7, keyId: 'key-old' });
    const deadFrame = fixturePhoto({ photoId: 3, playFrame: 99, keyId: 'key-a' });
    const result = pruneWatercolorEventsToLiveKeys(
      [matching, reassigned, deadFrame],
      new Set([7]),
      new Map([[7, 'key-a']]),
      [],
    );
    expect(result.events).toEqual([matching]);
    expect(result.keyAnchors).toEqual([]);
  });

  it('drops a photo whose frame has no live key even when other frames hold keys', () => {
    const photo = fixturePhoto({ photoId: 4, playFrame: 7, keyId: 'key-a' });
    const result = pruneWatercolorEventsToLiveKeys(
      [photo],
      new Set([7]),
      new Map([[8, 'key-b']]),
      [],
    );
    expect(result.events).toEqual([]);
    expect(result.keyAnchors).toEqual([]);
  });

  it('the null-liveKeyIds branch keeps the photo for a live frame and drops it for a dead frame', () => {
    const live = fixturePhoto({ photoId: 5, playFrame: 7, keyId: 'key-a' });
    const dead = fixturePhoto({ photoId: 6, playFrame: 99, keyId: 'key-a' });
    const result = pruneWatercolorEventsToLiveKeys(
      [live, dead],
      new Set([7]),
      null,
      [],
    );
    expect(result.events).toEqual([live]);
    expect(result.keyAnchors).toEqual([]);
  });
});

describe('quick 261217-s2u session/retained union photo rules', () => {
  it('a session photo with photoId 1 survives the merge beside retained content', () => {
    const dry = fixtureDry();
    const sessionPhoto = fixturePhoto({ photoId: 1, playFrame: 9, keyId: 'key-live' });
    const result = mergeStudioScriptSnapshotContent(retainedContent([dry]), [sessionPhoto]);
    expect(result.watercolorEvents).toEqual([dry, sessionPhoto]);
    expect(result.watercolorEvents).toContain(sessionPhoto);
  });

  it('a retained photo on a dead key survives, a retained photo on the live key absent from the session is dropped', () => {
    const deadKeyPhoto = fixturePhoto({ photoId: 7, playFrame: 12, keyId: 'key-dead' });
    const liveKeyPhoto = fixturePhoto({ photoId: 8, playFrame: 12, keyId: 'key-live' });
    const result = mergeStudioScriptSnapshotContent(
      retainedContent([deadKeyPhoto, liveKeyPhoto]),
      [],
      null,
      null,
      new Map([[12, 'key-live']]),
    );
    expect(result.watercolorEvents).toEqual([deadKeyPhoto]);
    expect(result.watercolorKeyAnchors).toEqual([]);
  });

  it('a retained photo whose key was reassigned (live key at its frame differs) survives', () => {
    const photo = fixturePhoto({ photoId: 9, playFrame: 12, keyId: 'key-old' });
    const result = mergeStudioScriptSnapshotContent(
      retainedContent([photo]),
      [],
      null,
      null,
      new Map([[12, 'key-new']]),
    );
    expect(result.watercolorEvents).toEqual([photo]);
  });

  it('when both sides carry the same photoId the session copy wins with one event in the output', () => {
    const retainedPhoto = fixturePhoto({ photoId: 9, playFrame: 5, keyId: 'key-a', sourceRef: 'retained-ref' });
    const sessionPhoto = fixturePhoto({ photoId: 9, playFrame: 5, keyId: 'key-a', sourceRef: 'session-ref' });
    const result = mergeStudioScriptSnapshotContent(retainedContent([retainedPhoto]), [sessionPhoto]);
    const photos = result.watercolorEvents.filter(isPhotoEvent);
    expect(photos).toHaveLength(1);
    expect(photos[0]).toBe(sessionPhoto);
    expect(photos[0]!.sourceRef).toBe('session-ref');
  });

  it('a session photo with a new photoId joins a retained dead-key photo without collapsing', () => {
    const retainedPhoto = fixturePhoto({ photoId: 10, playFrame: 12, keyId: 'key-dead' });
    const sessionPhoto = fixturePhoto({ photoId: 11, playFrame: 13, keyId: 'key-live' });
    const result = mergeStudioScriptSnapshotContent(
      retainedContent([retainedPhoto]),
      [sessionPhoto],
      null,
      null,
      new Map([[13, 'key-live']]),
    );
    expect(result.watercolorEvents).toEqual([retainedPhoto, sessionPhoto]);
  });
});

describe('quick 261217-s2u backfillSessionWatercolorAnchors skips photos', () => {
  it('skips a photo without reading .engine (no throw) and backfills only the stroke', () => {
    const photo = fixturePhoto({ photoId: 12, playFrame: 7, keyId: 'key-a' });
    // A poisoned engine getter would throw if the walk read `.engine` on a photo.
    Object.defineProperty(photo, 'engine', {
      enumerable: false,
      configurable: true,
      get() {
        throw new Error('photo.engine must not be read');
      },
    });
    const stroke = fixtureStroke(7, 101);
    const backfilled = backfillSessionWatercolorAnchors(
      [photo, stroke],
      new Map(),
      new Map([[7, 'key-a']]),
    );
    expect(backfilled?.get(101)).toBe('key-a');
    expect(backfilled?.has(photo.photoId)).toBe(false);
    expect(backfilled?.size).toBe(1);
  });

  it('a photo alone backfills nothing', () => {
    const photo = fixturePhoto({ photoId: 13, playFrame: 7, keyId: 'key-a' });
    const backfilled = backfillSessionWatercolorAnchors([photo], null, new Map([[7, 'key-a']]));
    expect(backfilled).toBeNull();
  });
});
