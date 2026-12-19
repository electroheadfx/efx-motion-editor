import type { EfxPaintDocument } from '../../../efx-paint/document/efxPaintDocument';
import { physicPaintStore, type ReferenceSourceFrameVerdict } from '../../../stores/physicPaintStore';
import { resolveReferenceDrawPlacement } from './PhysicsPaintReferenceTransform';
import { drawReferencePlacementGraded } from '../roto/physicsPaintReferenceColorGrade';
import { drawDecalReliefGhostPreview } from './physicsPaintDecalReliefPreview';

/**
 * 50-04 (S3): the reference ghost draw decision. A pure function — no signal
 * reads, no signal writes, no side effects. It answers "should the reference
 * ghost draw for this document at this frame, and with which resolved source
 * frame?".
 *
 * The decision is fail-closed (D-04) and frame-aligned (D-15):
 *   - a null photo/reference track draws nothing (no track, no ghost);
 *   - a hidden overlay (visibleInStudio false, D-11) draws nothing;
 *   - playback (isPlaying, D-14) draws nothing — the ghost is an editing aid,
 *     never a playback/export surface;
 *   - a missing resolved source frame draws nothing (D-04) — never a
 *     placeholder fill, never silent transparency;
 *   - otherwise it draws with the frame-aligned clamped verdict from
 *     `getReferenceSourceFrameVerdict` (frame N → source frame N, clamped at
 *     the sequence end).
 */
export interface ReferenceGhostDrawDecision {
  readonly draw: boolean;
  readonly verdict: ReferenceSourceFrameVerdict | null;
}

export function shouldDrawReferenceGhost(
  document: EfxPaintDocument,
  frame: number,
  isPlaying: boolean,
): ReferenceGhostDrawDecision {
  const track = document.photoReference;
  if (track === null) return { draw: false, verdict: null };
  if (!track.visibleInStudio) return { draw: false, verdict: null };
  if (isPlaying) return { draw: false, verdict: null };
  const verdict = physicPaintStore.getReferenceSourceFrameVerdict(document.parentLayerId, frame);
  if (verdict === null) return { draw: false, verdict: null };
  return { draw: true, verdict };
}

/**
 * 50-04 (S3): draw the reference ghost into a monitor-paint canvas context.
 * Monitor paint only — this function never touches the compositor, the
 * flattened raster, the main preview, or the export path (D-06 HARD LOCK).
 *
 * When the decision says draw, the resolved source image is drawn as a
 * semi-transparent ghost at `track.opacity` (default 0.5), transformed by
 * `track.transform` (position/scale/rotation — D-13), with no tint, no
 * blend-mode change, and no outline (UI-SPEC Color contract). The image is
 * centered on the canvas and scaled by `zoom` (the project→working scale), so
 * the default transform (x:0, y:0, scaleX:1, scaleY:1, rotation:0) draws the
 * reference centered and unscaled.
 *
 * 66-04 (D-11, D-13): the geometry comes from the shared
 * `resolveReferenceDrawPlacement` and the draw goes through the shared
 * prefiltered sampler `drawReferencePlacement` — the same formula and
 * prefiltered mip the Paint stamp uses, so preview and render agree at any
 * zoom and the ghost never re-derives the mapping.
 *
 * G-52-5: the image comes from the shared decode-once cache
 * (`physicPaintStore.getDecodedImage`) — never a per-draw `new Image()`
 * decode. A pending decode draws nothing this tick; the cache's onload bump
 * of physicPaintVersion re-fires the layer effect, which re-invokes and draws
 * (decode storms on the main thread made every mutation and scrub sluggish).
 * The `save`/`restore` pair confines the opacity and transform to this draw
 * so the caller's context state is untouched.
 */
export function drawReferenceGhost(
  ctx: CanvasRenderingContext2D,
  document: EfxPaintDocument,
  frame: number,
  zoom: number,
  isPlaying: boolean,
): void {
  const decision = shouldDrawReferenceGhost(document, frame, isPlaying);
  if (!decision.draw || decision.verdict === null) return;
  const track = document.photoReference;
  if (track === null) return;
  const image = physicPaintStore.getDecodedImage(decision.verdict.bytes);
  if (image === null) return;
  const canvas = ctx.canvas;
  // 67-UAT-2: the track's colour grade (Hue / Saturation / Contrast / Exposure
  // — old documents predate the fields, absent = neutral 0). The ghost
  // previews it and the Paint event records it for the bake.
  const colorGrade = {
    hue: track.hue ?? 0,
    saturation: track.saturation ?? 0,
    contrast: track.contrast ?? 0,
    exposure: track.exposure ?? 0,
  };
  // 67-UAT-2: with a decal set (Height/Normal/AO) and reliefDepth > 0 the
  // ghost previews the BAKED look — the emboss + fold the paint will get —
  // so the relief depth slider reads live before Paint. False while the maps
  // decode (or for a plain image): fall through to the plain ghost.
  if (drawDecalReliefGhostPreview(ctx, {
    sourceRef: decision.verdict.ref,
    image,
    transform: track.transform,
    zoom,
    width: canvas.width,
    height: canvas.height,
    reliefDepth: track.reliefDepth,
    opacity: track.opacity,
    colorGrade,
    light: document.light ?? null,
  })) {
    return;
  }
  const placement = resolveReferenceDrawPlacement(
    track.transform,
    image.width,
    image.height,
    zoom,
    canvas.width,
    canvas.height,
  );
  drawReferencePlacementGraded(ctx, image, placement, track.opacity, colorGrade);
}
