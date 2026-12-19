// ============================================================
//  physicsPaintDecalReliefBake.ts — production decal relief wiring
//  (Phase 67 / PROJ-13, D-04, D-05, D-10, D-11, D-26).
//
//  Connects the manifest Height map (Phase 65 decal sets), the 67-04
//  placement raster and the 67-05 adapter deposit seam to the bake:
//    resolveDecalHeightUrl — the manifest decal set's Height path as
//      an efxasset URL (null on a missing set or empty path).
//    loadDecalHeightBitmap — fetch + createImageBitmap(premultiply),
//      fail-soft to null on any failure, never rejects.
//    createDecalReliefDepositor — per placement: depth > 0, Height
//      image, document-resolution raster, then
//      deposit(raster, width, height, reliefDepth, opacity).
//    createDecalReliefDepositSeam — composes the memoized 67-04
//      loader with the depositor and forwards to the adapter's
//      optional depositDecalRelief extension seam (67-05).
// ============================================================

import type { EngineAdapter } from '@efxlab/efx-paint-host';
import type { AquarellePhotoEvent, AquarelleStrokePayload } from '@efxlab/efx-watercolor/payload';
import type { MceDecalSet } from '../../../types/project';
import { assetUrl } from '../../../lib/ipc';
import {
  createDecalHeightImageLoader,
  decalReliefDepthActive,
  rasterizeDecalReliefPlacement,
} from './physicsPaintDecalRelief';
import type { ReferenceStampSource } from './physicsPaintReferenceStamp';

/**
 * Resolve a placement sourceRef to its manifest Height map asset URL. The
 * path comes ONLY from the persisted decal set (never constructed or
 * guessed); a missing set or an empty/non-string path returns null.
 */
export function resolveDecalHeightUrl(
  decalSets: readonly MceDecalSet[],
  sourceRef: string,
): string | null {
  const set = decalSets.find((candidate) => candidate.id === sourceRef);
  const path = set?.maps.height.path;
  if (typeof path !== 'string' || path.length === 0) return null;
  return assetUrl(path);
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/**
 * Fetch and decode one decal Height image. Fail-soft: an unavailable
 * fetch/createImageBitmap, a rejected fetch, a non-ok response, a decode
 * rejection, or a bitmap with non-positive/non-finite dimensions all resolve
 * null — the promise never rejects and never retries (T-67-16). A bitmap
 * failing the dimension guard is closed before resolving null.
 */
export async function loadDecalHeightBitmap(url: string): Promise<ReferenceStampSource | null> {
  if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function') return null;
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    return null;
  }
  if (!response.ok) return null;
  let bitmap: ImageBitmap;
  try {
    const blob = await response.blob();
    bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'premultiply' });
  } catch {
    return null;
  }
  if (!isPositiveFinite(bitmap.width) || !isPositiveFinite(bitmap.height)) {
    bitmap.close?.();
    return null;
  }
  return bitmap;
}

export interface DecalReliefDepositorDeps {
  /** Resolve one placement sourceRef to its decoded Height image (67-04 loader). */
  readonly resolveHeightImage: (sourceRef: string) => Promise<ReferenceStampSource | null>;
  /** Forward one placement's document-resolution raster to the engine seam. */
  readonly deposit: (
    raster: Uint8ClampedArray,
    width: number,
    height: number,
    depth: number,
    opacity: number,
  ) => void;
  /** Document width the raster is sampled at. */
  readonly width: number;
  /** Document height the raster is sampled at. */
  readonly height: number;
}

/**
 * Build the per-frame placements depositor. For each placement in order:
 * skip when reliefDepth is not active (depth 0 = exact neutral, D-26); resolve
 * the Height image (null -> skip, the no-height-map field-unchanged law);
 * rasterize at document resolution through 67-04 (null -> skip); then
 * deposit(raster, width, height, placement.reliefDepth, placement.opacity).
 * A throw from deposit propagates (fail-loud engine error).
 */
export function createDecalReliefDepositor(
  deps: DecalReliefDepositorDeps,
): (placements: readonly AquarellePhotoEvent[]) => Promise<void> {
  const { resolveHeightImage, deposit, width, height } = deps;
  return async (placements: readonly AquarellePhotoEvent[]): Promise<void> => {
    for (const placement of placements) {
      if (!decalReliefDepthActive(placement)) continue;
      const image = await resolveHeightImage(placement.sourceRef);
      if (image === null) continue;
      const raster = rasterizeDecalReliefPlacement(placement, image, width, height);
      if (raster === null) continue;
      deposit(raster, width, height, placement.reliefDepth, placement.opacity);
    }
  };
}

/**
 * Compose the production decal relief deposit seam: manifest Height URL ->
 * memoized bitmap loader (one decode per URL per seam) -> 67-04 raster ->
 * adapter.depositDecalRelief (67-05 optional extension seam). A missing
 * adapter seam is a no-op, never a throw (T-67-17).
 */
export function createDecalReliefDepositSeam(
  adapter: EngineAdapter<AquarelleStrokePayload>,
  size: { readonly width: number; readonly height: number },
  decalSets: readonly MceDecalSet[],
): (placements: readonly AquarellePhotoEvent[], frameIndex: number) => Promise<void> {
  const seam = adapter as EngineAdapter<AquarelleStrokePayload> & {
    depositDecalRelief?: (
      raster: Uint8ClampedArray,
      width: number,
      height: number,
      depth: number,
      opacity: number,
    ) => void;
  };
  const loader = createDecalHeightImageLoader({
    resolveHeightUrl: (sourceRef) => resolveDecalHeightUrl(decalSets, sourceRef),
    loadImage: loadDecalHeightBitmap,
  });
  return createDecalReliefDepositor({
    resolveHeightImage: loader,
    deposit: (raster, width, height, depth, opacity) => {
      seam.depositDecalRelief?.(raster, width, height, depth, opacity);
    },
    width: size.width,
    height: size.height,
  });
}
