// ============================================================
//  67-UAT-2: the reference ghost's pre-paint bump preview.
//
//  The Photo Reference dialog's relief depth slider writes
//  track.reliefDepth; before Paint records the placement the ghost
//  (PhysicsPaintReferenceGhost) draws the placement on the studio
//  canvas. This module turns that draw into the SHADED preview —
//  the bake's own emboss + fold (renderDecalReliefPreviewPixels)
//  over the manifest Height/Normal/AO maps of the decal set —
//  cached by (source, transform, size, depth, opacity, light).
//
//  The maps decode asynchronously: the first call kicks the
//  memoized map loader and returns null (the ghost draws the plain
//  image); the resolve bumps `decalReliefPreviewVersion`, which the
//  ghost layer reads in its effect deps, and the next draw renders
//  the preview. Any missing map fails soft to the plain ghost.
// ============================================================

import { signal } from '@preact/signals';
import { DEFAULT_LIGHT } from '@efxlab/efx-watercolor';
import type { PhotoReferenceTransform } from '../../../efx-paint/document/efxPaintDocument';
import { imageStore } from '../../../stores/imageStore';
import {
  loadDecalHeightBitmap,
  resolveDecalAoUrl,
  resolveDecalHeightUrl,
  resolveDecalNormalUrl,
} from '../roto/physicsPaintDecalReliefBake';
import {
  createDecalReliefPreviewMapLoader,
  DECAL_PREVIEW_MAX_EDGE,
  renderDecalReliefPreviewPixels,
  type DecalReliefPreviewLight,
  type DecalReliefPreviewMaps,
} from '../roto/physicsPaintDecalReliefPreview';
import type { ReferenceStampSource } from '../roto/physicsPaintReferenceStamp';
import type { ReferenceColorGrade } from '../roto/physicsPaintReferenceColorGrade';

/** Bumped when a preview map decode lands — the ghost layer effect dep. */
export const decalReliefPreviewVersion = signal(0);

const mapLoader = createDecalReliefPreviewMapLoader({
  resolveHeightUrl: (sourceRef) => resolveDecalHeightUrl(imageStore.decalSets.value, sourceRef),
  resolveNormalUrl: (sourceRef) => resolveDecalNormalUrl(imageStore.decalSets.value, sourceRef),
  resolveAoUrl: (sourceRef) => resolveDecalAoUrl(imageStore.decalSets.value, sourceRef),
  loadImage: loadDecalHeightBitmap,
});

const loadedMaps = new Map<string, DecalReliefPreviewMaps | null>();
let lastKey = '';
let lastCanvas: HTMLCanvasElement | null = null;

export interface DecalReliefGhostPreviewInput {
  readonly sourceRef: string;
  readonly image: ReferenceStampSource;
  readonly transform: PhotoReferenceTransform;
  readonly zoom: number;
  readonly width: number;
  readonly height: number;
  readonly reliefDepth: number;
  readonly opacity: number;
  /** 67-UAT-2: the reference's colour grade (Hue / Saturation / Contrast / Exposure). */
  readonly colorGrade?: Partial<ReferenceColorGrade> | null;
  readonly light?: DecalReliefPreviewLight | null;
}

/**
 * The shaded preview canvas for the current ghost placement, or null when
 * the preview does not apply (depth 0, plain image without maps, maps still
 * decoding, any failure) — the caller then draws the plain ghost image.
 */
export function getDecalReliefPreviewCanvas(
  input: DecalReliefGhostPreviewInput,
): HTMLCanvasElement | null {
  if (!Number.isFinite(input.reliefDepth) || input.reliefDepth <= 0) return null;
  if (
    !Number.isFinite(input.width) ||
    !Number.isFinite(input.height) ||
    input.width <= 0 ||
    input.height <= 0 ||
    !Number.isFinite(input.zoom) ||
    input.zoom <= 0
  ) {
    return null;
  }
  const sourceRef = input.sourceRef;
  if (sourceRef.length === 0) return null;
  const maps = loadedMaps.get(sourceRef);
  if (maps === undefined) {
    void mapLoader(sourceRef).then((loaded) => {
      if (loadedMaps.has(sourceRef)) return;
      loadedMaps.set(sourceRef, loaded);
      decalReliefPreviewVersion.value += 1;
    });
    return null;
  }
  if (maps === null) return null;
  const scale = Math.min(1, DECAL_PREVIEW_MAX_EDGE / Math.max(input.width, input.height));
  const pw = Math.max(1, Math.round(input.width * scale));
  const ph = Math.max(1, Math.round(input.height * scale));
  const stride = Math.max(1, Math.round(2 * scale));
  const light = input.light ?? DEFAULT_LIGHT;
  const grade = input.colorGrade ?? null;
  const key = [
    sourceRef,
    input.transform.x,
    input.transform.y,
    input.transform.scaleX,
    input.transform.scaleY,
    input.transform.rotation,
    input.zoom,
    pw,
    ph,
    input.reliefDepth,
    input.opacity,
    grade?.hue ?? 0,
    grade?.saturation ?? 0,
    grade?.contrast ?? 0,
    grade?.exposure ?? 0,
    light.azimuth,
    light.elevation,
    light.intensity,
  ].join('|');
  if (key === lastKey && lastCanvas !== null && lastCanvas.width === pw && lastCanvas.height === ph) {
    return lastCanvas;
  }
  const rendered = renderDecalReliefPreviewPixels({
    image: input.image,
    heightImage: maps.height,
    normalImage: maps.normal,
    aoImage: maps.ao,
    transform: input.transform,
    projectWidth: input.width / input.zoom,
    width: pw,
    height: ph,
    reliefDepth: input.reliefDepth,
    opacity: input.opacity,
    colorGrade: input.colorGrade ?? null,
    light,
    stride,
  });
  if (rendered === null) return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = pw;
    canvas.height = ph;
    const ctx = canvas.getContext('2d');
    if (ctx === null) return null;
    const imageData = ctx.createImageData(pw, ph);
    imageData.data.set(rendered.pixels);
    ctx.putImageData(imageData, 0, 0);
    lastKey = key;
    lastCanvas = canvas;
    return canvas;
  } catch {
    return null;
  }
}

/**
 * Draw the shaded preview into the ghost canvas (stretched to the canvas
 * size when the preview raster was capped). Returns true when it drew; the
 * caller then skips the plain ghost draw.
 */
export function drawDecalReliefGhostPreview(
  ctx: CanvasRenderingContext2D,
  input: DecalReliefGhostPreviewInput,
): boolean {
  const canvas = getDecalReliefPreviewCanvas(input);
  if (canvas === null) return false;
  ctx.drawImage(canvas, 0, 0, input.width, input.height);
  return true;
}
