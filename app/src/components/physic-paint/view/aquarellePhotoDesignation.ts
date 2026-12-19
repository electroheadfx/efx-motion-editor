// ============================================================
//  aquarellePhotoDesignation.ts — quick 261217-s2u (D-05, D-06).
//
//  Per-key designation of which photo placement is the Auto-color
//  `photo` source's colour reference. The map is in-memory only
//  (keyId → photoId); `null` releases the designation so the
//  source falls back to the document Photo Reference, then the
//  visible Background (D-06). 67-UAT-2: a painted placement is
//  canvas content — a non-null colour reference makes the Photo
//  source sample the painted image on the canvas (the visible
//  composite); only an explicit "Document photo" row (null) reads
//  the document Photo Reference source.
// ============================================================

import { signal } from '@preact/signals';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import {
  aquarelleStrokesRevision,
  getAquarellePhotoEventsForFrame,
} from './aquarelleRecordState';

export interface PhotoObjectRow {
  readonly photoId: number;
  readonly label: string;
  readonly designated: boolean;
  readonly opacityPercent: number;
}

export const aquarellePhotoDesignation = signal<ReadonlyMap<string, number>>(new Map());

/**
 * Sentinel designation value (quick 261217-s2u UAT round 2): the modal's
 * "Document photo" row designates the DOCUMENT Photo Reference explicitly.
 * Real photoIds start at 1 (module-monotonic), so 0 can never name a
 * placement.
 */
export const DOCUMENT_PHOTO_DESIGNATION = 0;

export function designateAquarellePhoto(keyId: string, photoId: number | null): void {
  const current = aquarellePhotoDesignation.value;
  const existing = current.get(keyId);
  if (photoId === null && existing === undefined) return;
  if (existing === photoId) return;
  const next = new Map(current);
  if (photoId === null) next.delete(keyId);
  else next.set(keyId, photoId);
  aquarellePhotoDesignation.value = next;
}

export function clearAquarellePhotoDesignation(photoId: number): void {
  const current = aquarellePhotoDesignation.value;
  const next = new Map(current);
  let removed = false;
  for (const [keyId, designatedId] of current) {
    if (designatedId === photoId) {
      next.delete(keyId);
      removed = true;
    }
  }
  if (!removed) return;
  aquarellePhotoDesignation.value = next;
}

export function getDesignatedAquarellePhotoEvent(playFrame: number): AquarellePhotoEvent | null {
  const designation = aquarellePhotoDesignation.value;
  for (const event of getAquarellePhotoEventsForFrame(playFrame)) {
    if (designation.get(event.keyId) === event.photoId) return event;
  }
  return null;
}

/** True when the "Document photo" row is the explicit colour reference. */
export function isDocumentPhotoDesignated(playFrame: number): boolean {
  const designation = aquarellePhotoDesignation.value;
  return getAquarellePhotoEventsForFrame(playFrame).some(
    (event) => designation.get(event.keyId) === DOCUMENT_PHOTO_DESIGNATION,
  );
}

/**
 * The photo placement the Auto-color `photo` source treats as its colour
 * reference on this frame (quick 261217-s2u UAT round 2): the explicit
 * designation when one exists — otherwise the frame's FIRST placement, the
 * photo object the artist sees. The designation is session-only; without this
 * default a reload dropped it and the sampler fell back to the document Photo
 * Reference at its own (moved) transform. An explicit "Document photo" row
 * returns null (the legacy document-photo chain), and a frame without
 * placements returns null. 67-UAT-2: a non-null result means a PAINTED
 * placement owns the photo source — Auto-color samples the painted image on
 * the canvas (the visible composite), never the pre-bake source.
 */
export function getColourReferencePhotoEvent(playFrame: number): AquarellePhotoEvent | null {
  const designated = getDesignatedAquarellePhotoEvent(playFrame);
  if (designated !== null) return designated;
  if (isDocumentPhotoDesignated(playFrame)) return null;
  return getAquarellePhotoEventsForFrame(playFrame)[0] ?? null;
}

export function listPhotoObjectRows(playFrame: number): PhotoObjectRow[] {
  void aquarelleStrokesRevision.value;
  const designation = aquarellePhotoDesignation.value;
  return getAquarellePhotoEventsForFrame(playFrame).map((event) => ({
    photoId: event.photoId,
    label: `Photo ${event.photoId}`,
    designated: designation.get(event.keyId) === event.photoId,
    opacityPercent: Math.round(event.opacity * 100),
  }));
}
