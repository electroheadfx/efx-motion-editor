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
//
//  quick 261228-qv5 — the paint-only photo-reveal opacity override:
//  `applyPhotoRevealOpacity` maps the reveal photo-base placements'
//  opacity (reference AND recorded) to the override percent; the
//  compositing keeps its own opacity (ghost, placement compositor/bake,
//  H peek, Photo Reference dialog Opacity stay untouched).
//  `photoRevealFollowOpacityPercent` resolves the compositing value the
//  Photo opacity row shows while following.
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

/**
 * quick 261228-qv5 — the ONE shared pure override rule for the reveal
 * photo base. `null` returns the placements unchanged (the same array, so
 * the shipped law stays byte-identical); a set value copies every
 * placement (reference or recorded) with opacity = clamp(override / 100,
 * 0, 1), all other fields preserved, originals never mutated.
 */
export function applyPhotoRevealOpacity(
  placements: readonly AquarellePhotoSourcePlacement[],
  overridePercent: number | null,
): readonly AquarellePhotoSourcePlacement[] {
  if (overridePercent === null) return placements;
  const opacity = Math.min(1, Math.max(0, overridePercent / 100));
  return placements.map((placement) => ({ ...placement, opacity }));
}

/**
 * quick 261228-qv5 — the compositing opacity percent the Photo opacity row
 * shows while following: the reference placement's opacity percent rounded
 * when one resolves, else the last recorded placement's, else null.
 */
export function photoRevealFollowOpacityPercent(
  reference: AquarellePhotoSourcePlacement | null,
  recorded: readonly AquarellePhotoSourcePlacement[],
): number | null {
  if (reference !== null) return Math.round(reference.opacity * 100);
  const last = recorded[recorded.length - 1];
  if (last === undefined) return null;
  return Math.round(last.opacity * 100);
}
