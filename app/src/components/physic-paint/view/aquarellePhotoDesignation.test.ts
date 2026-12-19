// ============================================================
//  aquarellePhotoDesignation.test.ts — quick 261217-s2u.
//
//  Per-key designation of which photo placement the Auto-color
//  `photo` source samples (D-05 / D-06): compare-then-write signal
//  map, frame-scoped resolution against the record timeline, and
//  the list rows re-derived from the record revision.
// ============================================================

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import {
  DOCUMENT_PHOTO_DESIGNATION,
  aquarellePhotoDesignation,
  clearAquarellePhotoDesignation,
  designateAquarellePhoto,
  getColourReferencePhotoEvent,
  getDesignatedAquarellePhotoEvent,
  isDocumentPhotoDesignated,
  listPhotoObjectRows,
} from './aquarellePhotoDesignation';
import {
  purgeAquarelleFrameScript,
  recordAquarellePhotoPlacement,
  removeAquarellePhotoPlacement,
  resetAquarelleRecordState,
  type AquarellePhotoPlacementInput,
} from './aquarelleRecordState';

function photoInput(overrides: Partial<AquarellePhotoPlacementInput> = {}): AquarellePhotoPlacementInput {
  return {
    playFrame: 10,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 1,
    projectWidth: 100,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  };
}

beforeEach(() => {
  resetAquarelleRecordState();
  aquarellePhotoDesignation.value = new Map();
});

afterEach(() => {
  resetAquarelleRecordState();
  aquarellePhotoDesignation.value = new Map();
});

describe('designation signal — compare-then-write map (D-05)', () => {
  it('stores the keyId → photoId pair in a fresh Map instance', () => {
    const before = aquarellePhotoDesignation.value;
    designateAquarellePhoto('key-a', 3);
    expect(aquarellePhotoDesignation.value.get('key-a')).toBe(3);
    expect(aquarellePhotoDesignation.value).not.toBe(before);
  });

  it('a repeated identical designation keeps the same Map identity (no new Map)', () => {
    designateAquarellePhoto('key-a', 3);
    const afterFirst = aquarellePhotoDesignation.value;
    designateAquarellePhoto('key-a', 3);
    expect(aquarellePhotoDesignation.value).toBe(afterFirst);
  });

  it('overwriting the designation assigns a new Map', () => {
    designateAquarellePhoto('key-a', 3);
    const afterFirst = aquarellePhotoDesignation.value;
    designateAquarellePhoto('key-a', 4);
    expect(aquarellePhotoDesignation.value).not.toBe(afterFirst);
    expect(aquarellePhotoDesignation.value.get('key-a')).toBe(4);
  });

  it('null clears the entry and a repeated null is a no-op (identity preserved)', () => {
    designateAquarellePhoto('key-a', 3);
    designateAquarellePhoto('key-a', null);
    expect(aquarellePhotoDesignation.value.has('key-a')).toBe(false);
    const afterClear = aquarellePhotoDesignation.value;
    designateAquarellePhoto('key-a', null);
    expect(aquarellePhotoDesignation.value).toBe(afterClear);
  });

  it('null for an undesignated key keeps the Map identity', () => {
    const before = aquarellePhotoDesignation.value;
    designateAquarellePhoto('key-missing', null);
    expect(aquarellePhotoDesignation.value).toBe(before);
  });
});

describe('clearAquarellePhotoDesignation', () => {
  it('removes every keyId entry pointing at that photoId and keeps the others', () => {
    designateAquarellePhoto('key-a', 5);
    designateAquarellePhoto('key-b', 5);
    designateAquarellePhoto('key-c', 6);
    clearAquarellePhotoDesignation(5);
    expect(aquarellePhotoDesignation.value.has('key-a')).toBe(false);
    expect(aquarellePhotoDesignation.value.has('key-b')).toBe(false);
    expect(aquarellePhotoDesignation.value.get('key-c')).toBe(6);
  });

  it('an unmatched photoId is a compare-then-write no-op (Map identity preserved)', () => {
    designateAquarellePhoto('key-a', 5);
    const before = aquarellePhotoDesignation.value;
    clearAquarellePhotoDesignation(99);
    expect(aquarellePhotoDesignation.value).toBe(before);
  });
});

describe('getDesignatedAquarellePhotoEvent — frame-scoped resolution', () => {
  it('returns null when there is no designation', () => {
    const photo = recordAquarellePhotoPlacement(photoInput());
    expect(getDesignatedAquarellePhotoEvent(10)).toBeNull();
    void photo;
  });

  it('returns the event whose photoId equals the designation of its own keyId', () => {
    const first = recordAquarellePhotoPlacement(photoInput());
    const second = recordAquarellePhotoPlacement(photoInput());
    expect(second.photoId).toBe(first.photoId + 1);
    designateAquarellePhoto('key-a', second.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBe(second);
    designateAquarellePhoto('key-a', first.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBe(first);
  });

  it('returns null when the designated photo was deleted (not in the frame events)', () => {
    const photo = recordAquarellePhotoPlacement(photoInput());
    designateAquarellePhoto('key-a', photo.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBe(photo);
    removeAquarellePhotoPlacement(photo.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBeNull();
  });

  it('returns null when the designated photo belongs to another frame', () => {
    const onTen = recordAquarellePhotoPlacement(photoInput({ playFrame: 10, keyId: 'key-a' }));
    recordAquarellePhotoPlacement(photoInput({ playFrame: 11, keyId: 'key-b' }));
    designateAquarellePhoto('key-a', onTen.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBe(onTen);
    expect(getDesignatedAquarellePhotoEvent(11)).toBeNull();
  });

  it('resolves per key — a designation on one key does not match another key’s event', () => {
    const onKeyA = recordAquarellePhotoPlacement(photoInput({ keyId: 'key-a' }));
    const onKeyB = recordAquarellePhotoPlacement(photoInput({ keyId: 'key-b' }));
    // Pointing key-a at key-b's photoId must not match: per-key resolution.
    designateAquarellePhoto('key-a', onKeyB.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBeNull();
    designateAquarellePhoto('key-b', onKeyB.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBe(onKeyB);
    designateAquarellePhoto('key-a', onKeyA.photoId);
    expect(getDesignatedAquarellePhotoEvent(10)).toBe(onKeyA);
  });
});

describe('getColourReferencePhotoEvent — the Auto-color photo source default (UAT round 2)', () => {
  it('a frame with one placement defaults to it with no designation (reload-safe)', () => {
    const photo = recordAquarellePhotoPlacement(photoInput());
    expect(getDesignatedAquarellePhotoEvent(10)).toBeNull();
    expect(getColourReferencePhotoEvent(10)).toBe(photo);
  });

  it('the first placement is the default when several exist', () => {
    const first = recordAquarellePhotoPlacement(photoInput());
    recordAquarellePhotoPlacement(photoInput());
    expect(getColourReferencePhotoEvent(10)).toBe(first);
  });

  it('an explicit placement designation overrides the default', () => {
    recordAquarellePhotoPlacement(photoInput());
    const second = recordAquarellePhotoPlacement(photoInput());
    designateAquarellePhoto('key-a', second.photoId);
    expect(getColourReferencePhotoEvent(10)).toBe(second);
  });

  it('the document-photo sentinel disables the placement default (null → document chain)', () => {
    const photo = recordAquarellePhotoPlacement(photoInput());
    designateAquarellePhoto('key-a', DOCUMENT_PHOTO_DESIGNATION);
    expect(getDesignatedAquarellePhotoEvent(10)).toBeNull();
    expect(isDocumentPhotoDesignated(10)).toBe(true);
    expect(getColourReferencePhotoEvent(10)).toBeNull();
    // The sentinel never matches a real photoId.
    expect(photo.photoId).not.toBe(DOCUMENT_PHOTO_DESIGNATION);
    // Re-designating the placement clears the document choice.
    designateAquarellePhoto('key-a', photo.photoId);
    expect(isDocumentPhotoDesignated(10)).toBe(false);
    expect(getColourReferencePhotoEvent(10)).toBe(photo);
  });

  it('a frame without placements returns null (legacy document-photo chain)', () => {
    recordAquarellePhotoPlacement(photoInput({ playFrame: 11 }));
    expect(getColourReferencePhotoEvent(10)).toBeNull();
  });

  it('a purged frame returns null after the placement is gone', () => {
    recordAquarellePhotoPlacement(photoInput());
    expect(getColourReferencePhotoEvent(10)).not.toBeNull();
    purgeAquarelleFrameScript(10);
    expect(getColourReferencePhotoEvent(10)).toBeNull();
  });
});

describe('listPhotoObjectRows — timeline order rows from the record revision', () => {
  it('maps each photo event to { photoId, label, designated, opacityPercent } in timeline order', () => {
    const first = recordAquarellePhotoPlacement(photoInput({ keyId: 'key-a', opacity: 0.426 }));
    const second = recordAquarellePhotoPlacement(photoInput({ keyId: 'key-b', opacity: 0.8 }));
    designateAquarellePhoto('key-b', second.photoId);
    expect(listPhotoObjectRows(10)).toEqual([
      { photoId: first.photoId, label: `Photo ${first.photoId}`, designated: false, opacityPercent: 43 },
      { photoId: second.photoId, label: `Photo ${second.photoId}`, designated: true, opacityPercent: 80 },
    ]);
  });

  it('returns rows only for the requested frame', () => {
    const onTen = recordAquarellePhotoPlacement(photoInput({ playFrame: 10 }));
    recordAquarellePhotoPlacement(photoInput({ playFrame: 11 }));
    expect(listPhotoObjectRows(10)).toEqual([
      { photoId: onTen.photoId, label: `Photo ${onTen.photoId}`, designated: false, opacityPercent: 100 },
    ]);
    expect(listPhotoObjectRows(12)).toEqual([]);
  });

  it('re-derives after a record and after a delete', () => {
    expect(listPhotoObjectRows(10)).toEqual([]);
    const first = recordAquarellePhotoPlacement(photoInput({ opacity: 0.5 }));
    expect(listPhotoObjectRows(10).map((row) => row.photoId)).toEqual([first.photoId]);
    const second = recordAquarellePhotoPlacement(photoInput({ opacity: 0.25 }));
    expect(listPhotoObjectRows(10).map((row) => row.opacityPercent)).toEqual([50, 25]);
    removeAquarellePhotoPlacement(first.photoId);
    expect(listPhotoObjectRows(10)).toEqual([
      { photoId: second.photoId, label: `Photo ${second.photoId}`, designated: false, opacityPercent: 25 },
    ]);
  });

  it('a rasterized (purged) frame lists no photo row — nothing left to delete', () => {
    const event: AquarellePhotoEvent = recordAquarellePhotoPlacement(photoInput());
    expect(listPhotoObjectRows(10)).toHaveLength(1);
    expect(purgeAquarelleFrameScript(10)).toBeGreaterThanOrEqual(1);
    expect(listPhotoObjectRows(10)).toEqual([]);
    void event;
  });
});
