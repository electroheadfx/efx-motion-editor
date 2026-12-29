// ============================================================
//  quick 261227-qi8 / 261228-jgk — the hold-to-peek photo overlay state
//  and the pure draw-plan helpers.
//
//  Holding bare H (hooks/useAquarellePhotoPeek.ts) arms
//  aquarellePhotoPeekHeld; while held (and not playing, and the frame
//  has a photo source) PhysicsPaintPhotoPeekLayer draws above the
//  composite in the .physics-paint-photo-peek seat beside the reference
//  ghost.
//
//  261228-jgk: the peek shows the SAME photo source the reveal print uses
//  — the document photo reference first (resolvePhotoReferencePlacementAt,
//  regardless of the Visibility switch), the recorded placements
//  cumulatively otherwise. The helpers take the shared source shape
//  (AquarellePhotoSourcePlacement), never event identity fields.
//
//  DISPLAY-ONLY (D-06): the peek is a painting aid — it never enters
//  the sheet, capture, export or the flattened raster.
//
//  261229-orb: the peek always shows the photo at FULL opacity (100%)
//  regardless of the placement's compositing opacity, so the artist judges
//  the whole photo rather than the compositing mix. The grade stays the
//  placement's own (`photoPeekColorGrade`).
// ============================================================

import { signal } from '@preact/signals';
import type { AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload';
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
  event: Pick<AquarellePhotoSourcePlacement, 'hue' | 'saturation' | 'contrast' | 'exposure'>,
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
  event: Pick<AquarellePhotoSourcePlacement, 'transform' | 'projectWidth'>,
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
 * Plan the peek draws for one frame's photo placements in script order. Every
 * op is drawn at FULL opacity (261229-orb: `opacity: 1`, not the placement's
 * compositing opacity) with the placement's own grade. A pending decode
 * (`resolveImage` returning null) draws nothing — the store's
 * physicPaintVersion bump re-fires the layer effect when the decode settles.
 */
export function planPhotoPeekDraws(
  events: readonly AquarellePhotoSourcePlacement[],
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
      opacity: 1,
      colorGrade: photoPeekColorGrade(event),
    });
  }
  return ops;
}
