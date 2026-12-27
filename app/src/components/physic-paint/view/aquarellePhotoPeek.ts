// ============================================================
//  quick 261227-qi8 — the hold-to-peek photo overlay state and the
//  pure draw-plan helpers.
//
//  Holding bare H (hooks/useAquarellePhotoPeek.ts) arms
//  aquarellePhotoPeekHeld; while held (and not playing, and the frame
//  has placements) PhysicsPaintPhotoPeekLayer draws the frame's photo
//  placements above the composite in the .physics-paint-photo-peek
//  seat beside the reference ghost.
//
//  DISPLAY-ONLY (D-06): the peek is a painting aid — it never enters
//  the sheet, capture, export or the flattened raster.
// ============================================================

import { signal } from '@preact/signals';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { ReferenceColorGrade } from '../roto/physicsPaintReferenceColorGrade';
import type { ReferenceStampSource } from '../roto/physicsPaintReferenceStamp';
import {
  resolveReferenceDrawPlacement,
  type ReferenceDrawPlacement,
} from './PhysicsPaintReferenceTransform';

/** quick 261227-qi8 — true while bare H is held (session-only). */
export const aquarellePhotoPeekHeld = signal(false);

export function setAquarellePhotoPeekHeld(next: boolean): void {
  if (aquarellePhotoPeekHeld.peek() === next) return;
  aquarellePhotoPeekHeld.value = next;
}

/** The peek draws only while held, outside playback, with at least one placement. */
export function shouldDrawPhotoPeek(held: boolean, isPlaying: boolean, eventCount: number): boolean {
  return held && !isPlaying && eventCount > 0;
}

/** The bake's `resolvePlacements` default law — a missing grade field is neutral 0. */
export function photoPeekColorGrade(
  event: Pick<AquarellePhotoEvent, 'hue' | 'saturation' | 'contrast' | 'exposure'>,
): ReferenceColorGrade {
  return {
    hue: event.hue ?? 0,
    saturation: event.saturation ?? 0,
    contrast: event.contrast ?? 0,
    exposure: event.exposure ?? 0,
  };
}

export interface PhotoPeekDrawOp {
  readonly image: ReferenceStampSource;
  readonly placement: ReferenceDrawPlacement;
  readonly opacity: number;
  readonly colorGrade: ReferenceColorGrade;
}

/**
 * The placement's draw placement in working-canvas coordinates — the bake's
 * own `resolvePlacements` formula (`zoom = width / projectWidth`). Returns
 * null for any non-finite or non-positive dimension.
 */
export function resolvePhotoPeekPlacement(
  event: Pick<AquarellePhotoEvent, 'transform' | 'projectWidth'>,
  imageWidth: number,
  imageHeight: number,
  width: number,
  height: number,
): ReferenceDrawPlacement | null {
  if (
    !Number.isFinite(event.projectWidth) || event.projectWidth <= 0
    || !Number.isFinite(imageWidth) || imageWidth <= 0
    || !Number.isFinite(imageHeight) || imageHeight <= 0
    || !Number.isFinite(width) || width <= 0
    || !Number.isFinite(height) || height <= 0
  ) {
    return null;
  }
  const zoom = width / event.projectWidth;
  if (!Number.isFinite(zoom) || zoom <= 0) return null;
  return resolveReferenceDrawPlacement(event.transform, imageWidth, imageHeight, zoom, width, height);
}

/**
 * Plan the peek draws for one frame's photo events in script order. A pending
 * decode (`resolveImage` returning null) draws nothing — the store's
 * physicPaintVersion bump re-fires the layer effect when the decode settles.
 */
export function planPhotoPeekDraws(
  events: readonly AquarellePhotoEvent[],
  width: number,
  height: number,
  resolveImage: (sourceRef: string) => ReferenceStampSource | null,
): PhotoPeekDrawOp[] {
  const ops: PhotoPeekDrawOp[] = [];
  for (const event of events) {
    const image = resolveImage(event.sourceRef);
    if (image === null || !(image.width > 0) || !(image.height > 0)) continue;
    const placement = resolvePhotoPeekPlacement(event, image.width, image.height, width, height);
    if (placement === null) continue;
    ops.push({
      image,
      placement,
      opacity: event.opacity,
      colorGrade: photoPeekColorGrade(event),
    });
  }
  return ops;
}
