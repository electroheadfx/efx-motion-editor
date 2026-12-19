import type { EngineAdapter } from '@efxlab/efx-paint-host';
import type { AquarellePhotoEvent, AquarelleStrokePayload } from '@efxlab/efx-watercolor/payload';
import type { MceDecalSet } from '../../../types/project';
import type { ReferenceStampSource } from './physicsPaintReferenceStamp';

/**
 * Phase 67 / PROJ-13 (D-04, D-05, D-10, D-11, D-26): production decal relief
 * wiring. STUB seam — implementation lands in the GREEN step.
 */

export function resolveDecalHeightUrl(
  _decalSets: readonly MceDecalSet[],
  _sourceRef: string,
): string | null {
  return null;
}

export function loadDecalHeightBitmap(_url: string): Promise<ReferenceStampSource | null> {
  return Promise.resolve(null);
}

export interface DecalReliefDepositorDeps {
  readonly resolveHeightImage: (sourceRef: string) => Promise<ReferenceStampSource | null>;
  readonly deposit: (
    raster: Uint8ClampedArray,
    width: number,
    height: number,
    depth: number,
    opacity: number,
  ) => void;
  readonly width: number;
  readonly height: number;
}

export function createDecalReliefDepositor(
  _deps: DecalReliefDepositorDeps,
): (placements: readonly AquarellePhotoEvent[]) => Promise<void> {
  return async () => undefined;
}

export function createDecalReliefDepositSeam(
  _adapter: EngineAdapter<AquarelleStrokePayload>,
  _size: { readonly width: number; readonly height: number },
  _decalSets: readonly MceDecalSet[],
): (placements: readonly AquarellePhotoEvent[], frameIndex: number) => Promise<void> {
  return async () => undefined;
}
