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
 * 67-UAT (normal-detail mix): re-orient a placement's normal-map raster into
 * the document frame.
 *
 * The 67-04 sampler draws the Normal asset through the same placement
 * transform as the Height asset (canvas order RGBA: RGB = the encoded
 * tangent-space normal xy/nz, A = the opacity mask byte), but a 2D draw
 * rotates pixel POSITIONS and leaves the encoded vector components in texture
 * space. The engine's decal-normal deposit reads the document-frame xy, so
 * each texel's (nx, ny) is mirrored by a negative scale and rotated by the
 * placement's rotation (canvas rotation θ clockwise, doc-GL y up):
 *   (mx, my) = (nx · sign(scaleX), ny · sign(scaleY))
 *   doc xy    = (mx·cos θ + my·sin θ, −mx·sin θ + my·cos θ)
 * A texel keeps its nz in B and its mask byte in A. Returns a NEW buffer (a
 * 0° / unmirrored placement is returned as an identity copy); null on
 * non-integer/non-positive dimensions or a length mismatch.
 */
export function reorientDecalNormalRaster(
  raster: Uint8ClampedArray,
  width: number,
  height: number,
  rotationDegrees: number,
  scaleX: number,
  scaleY: number,
): Uint8ClampedArray | null {
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) return null;
  if (raster.length !== width * height * 4) return null;
  const degrees = Number.isFinite(rotationDegrees) ? rotationDegrees : 0;
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const flipX = Number.isFinite(scaleX) && scaleX < 0 ? -1 : 1;
  const flipY = Number.isFinite(scaleY) && scaleY < 0 ? -1 : 1;
  const out = new Uint8ClampedArray(raster.length);
  for (let i = 0; i < raster.length; i += 4) {
    const nx = (raster[i] / 255) * 2 - 1;
    const ny = (raster[i + 1] / 255) * 2 - 1;
    const mx = nx * flipX;
    const my = ny * flipY;
    const dx = mx * cos + my * sin;
    const dy = -mx * sin + my * cos;
    out[i] = (dx * 0.5 + 0.5) * 255;
    out[i + 1] = (dy * 0.5 + 0.5) * 255;
    out[i + 2] = raster[i + 2];
    out[i + 3] = raster[i + 3];
  }
  return out;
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
  placement: Pick<AquarellePhotoEvent, 'transform' | 'projectWidth'>,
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
