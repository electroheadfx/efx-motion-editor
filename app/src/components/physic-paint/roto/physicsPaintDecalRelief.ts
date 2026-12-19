import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import { resolveReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';
import {
  renderReferenceStampPixels,
  type ReferenceStampSource,
} from './physicsPaintReferenceStamp';

/**
 * Phase 67 (PROJ-13, D-04, D-05, D-10, D-11, D-24, D-26): the placement-height
 * raster and the memoized Height image loader.
 *
 * The raster samples the converted Height asset (R = the 0.5-centred combined
 * height byte, A = the opacity mask) at document resolution through the ONE
 * shared Phase-66 placement mapping (D-24 carries): zoom = width /
 * placement.projectWidth, resolveReferenceDrawPlacement then
 * renderReferenceStampPixels (prefiltered downscale, bilinear rotation, clip
 * to the key bounds). Paper height, depth and opacity are NOT baked into the
 * raster — the tooth term is a document-uv GPU sample of the engine's own
 * uPaper texture and depth/opacity stay per-placement uniforms (D-04, D-26).
 *
 * The loader resolves a sourceRef to a decoded Height image through injected
 * ports (resolveHeightUrl + loadImage) so the module stays store-free and
 * testable; the production URL resolver and bitmap loader ports arrive with
 * the 67-06 wiring.
 */

export interface DecalHeightImageLoaderDeps {
  readonly resolveHeightUrl: (sourceRef: string) => string | null;
  readonly loadImage: (url: string) => Promise<ReferenceStampSource | null>;
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

/**
 * True iff placement.reliefDepth is a finite number > 0 — reliefDepth 0 is
 * the exact neutral switch (D-03, D-26).
 */
export function decalReliefDepthActive(placement: { readonly reliefDepth?: number }): boolean {
  const depth = placement.reliefDepth;
  return typeof depth === 'number' && Number.isFinite(depth) && depth > 0;
}

/**
 * Rasterize the placed Height asset at document resolution (D-10, D-11).
 *
 * Returns null (never throws) unless width and height are positive integers,
 * heightImage.width/height are positive finite numbers and
 * placement.projectWidth is positive finite. Any failure inside the sampler
 * (including a missing canvas document) fails soft to null (T-67-11).
 */
export function rasterizeDecalReliefPlacement(
  placement: AquarellePhotoEvent,
  heightImage: ReferenceStampSource,
  width: number,
  height: number,
): Uint8ClampedArray | null {
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) return null;
  if (!isPositiveFinite(heightImage.width) || !isPositiveFinite(heightImage.height)) return null;
  if (!isPositiveFinite(placement.projectWidth)) return null;
  try {
    const zoom = width / placement.projectWidth;
    const placementDraw = resolveReferenceDrawPlacement(
      placement.transform,
      heightImage.width,
      heightImage.height,
      zoom,
      width,
      height,
    );
    return renderReferenceStampPixels(heightImage, placementDraw, width, height);
  } catch {
    return null;
  }
}

/**
 * Build a sourceRef -> decoded Height image loader over injected ports.
 *
 * One decode per URL per loader instance: the promise is memoized by URL, so
 * later calls (same sourceRef, or another sourceRef resolving to the same
 * URL) return the exact same promise. A null/empty URL resolves null without
 * calling loadImage; a rejection, a null result or an image with
 * non-positive/non-finite dimensions resolves null. The returned function
 * never rejects and never retries (T-67-12).
 */
export function createDecalHeightImageLoader(
  deps: DecalHeightImageLoaderDeps,
): (sourceRef: string) => Promise<ReferenceStampSource | null> {
  const cache = new Map<string, Promise<ReferenceStampSource | null>>();
  return (sourceRef: string): Promise<ReferenceStampSource | null> => {
    let url: string | null;
    try {
      url = deps.resolveHeightUrl(sourceRef);
    } catch {
      return Promise.resolve(null);
    }
    if (typeof url !== 'string' || url.length === 0) return Promise.resolve(null);
    const cached = cache.get(url);
    if (cached !== undefined) return cached;
    const promise = Promise.resolve()
      .then(() => deps.loadImage(url))
      .then((image): ReferenceStampSource | null => {
        if (image === null || image === undefined) return null;
        if (!isPositiveFinite(image.width) || !isPositiveFinite(image.height)) return null;
        return image;
      })
      .catch(() => null);
    cache.set(url, promise);
    return promise;
  };
}
