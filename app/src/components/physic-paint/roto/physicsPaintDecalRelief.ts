import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { ReferenceStampSource } from './physicsPaintReferenceStamp';

/**
 * Phase 67 (PROJ-13, D-04, D-05, D-10, D-11, D-24, D-26): the placement-height
 * raster and the memoized Height image loader. STUB seam — implementation
 * lands in the GREEN step.
 */

export interface DecalHeightImageLoaderDeps {
  readonly resolveHeightUrl: (sourceRef: string) => string | null;
  readonly loadImage: (url: string) => Promise<ReferenceStampSource | null>;
}

export function decalReliefDepthActive(_placement: { readonly reliefDepth?: number }): boolean {
  return false;
}

export function rasterizeDecalReliefPlacement(
  _placement: AquarellePhotoEvent,
  _heightImage: ReferenceStampSource,
  _width: number,
  _height: number,
): Uint8ClampedArray | null {
  return null;
}

export function createDecalHeightImageLoader(
  _deps: DecalHeightImageLoaderDeps,
): (sourceRef: string) => Promise<ReferenceStampSource | null> {
  return () => Promise.resolve(null);
}
