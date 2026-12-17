// ============================================================
//  aquarellePhotoDesignation.ts — quick 261217-s2u (D-05, D-06).
//
//  Per-key designation of which photo placement the Auto-color
//  `photo` source samples. The map is in-memory only (keyId →
//  photoId); `null` releases the designation so the sampler falls
//  back to the document Photo Reference, then the visible
//  Background (D-06).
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
