// ============================================================
//  aquarellePhotoSource.ts — the reveal photo source, reference first
//  (quick 261228-jgk).
//
//  A `photoPrint` stroke's photo base is the document `photoReference`
//  track when a frame-aligned source resolves at the play frame:
//  `physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame)`
//  gives the library asset ref and `photoReferencePlacement` builds the
//  ONE `AquarellePhotoSourcePlacement` shared by the live photo base
//  (`AquarelleCanvasLayer.syncPhotoBase`), the H hold-to-peek overlay
//  (`PhysicsPaintPhotoPeekLayer`) and every bake path
//  (`photoBaseReference` in `aquarelleBake.ts`).
//
//  The reference only feeds the photo-base channel — no photo event is
//  recorded or synthesized, the payload timeline and the photo
//  compositor stay untouched. `visibleInStudio` NEVER gates the source
//  (the Visibility switch is display-only). Fail-closed: a missing
//  document, a null `photoReference` track, an unresolved frame verdict
//  or a non-finite / non-positive projectWidth yields null and the
//  shipped recorded-placement law stands.
// ============================================================

import type { AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload';
import type { PhotoReferenceTrack } from '../../../efx-paint/document/efxPaintDocument';
import { getDocument } from '../../../stores/efxPaintStore';
import { physicPaintStore } from '../../../stores/physicPaintStore';

/**
 * The ONE pure placement builder shared by live base, peek and bake.
 * The transform is copied by value; absent grade fields default to the
 * neutral 0.
 */
export function photoReferencePlacement(
  track: PhotoReferenceTrack,
  sourceRef: string,
  projectWidth: number,
): AquarellePhotoSourcePlacement {
  return {
    sourceRef,
    transform: {
      x: track.transform.x,
      y: track.transform.y,
      scaleX: track.transform.scaleX,
      scaleY: track.transform.scaleY,
      rotation: track.transform.rotation,
    },
    opacity: track.opacity,
    projectWidth,
    blendMode: track.blendMode,
    reliefDepth: track.reliefDepth,
    hue: track.hue ?? 0,
    saturation: track.saturation ?? 0,
    contrast: track.contrast ?? 0,
    exposure: track.exposure ?? 0,
  };
}

/**
 * Resolve the document photo reference as a photo-base placement at the
 * play frame. Fail-closed: null when projectWidth is not finite or
 * positive, when the document or its `photoReference` track is missing,
 * or when `getReferenceSourceFrameVerdict` resolves no frame-aligned
 * source. `visibleInStudio` is never read.
 */
export function resolvePhotoReferencePlacementAt(
  layerId: string,
  frame: number,
  projectWidth: number,
): AquarellePhotoSourcePlacement | null {
  if (!Number.isFinite(projectWidth) || projectWidth <= 0) return null;
  const document = getDocument(layerId);
  const track = document?.photoReference ?? null;
  if (track === null) return null;
  const verdict = physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame);
  if (verdict === null) return null;
  return photoReferencePlacement(track, verdict.ref, projectWidth);
}
