// ============================================================
//  physicsPaintPhotoPlacementBake.ts — the photo-under-sheet
//  compositor for the aquarelle bake (quick 261217-s2u).
//
//  D-04: a photo placement resolves its source at bake time and
//  stamps at the key's resolution through the UNCHANGED Phase-66
//  stamp law (resolveReferenceDrawPlacement +
//  renderReferenceStampPixels + composeStampPixels). The photo is
//  composited UNDER the baked sheet in opaque transmittance so a
//  stroke painted over the photo still picks it up (acceptance 8).
//
//  D-03: a missing / unresolvable source skips that placement and
//  still renders the strokes — the compositor never throws into the
//  bake; any failure returns the input frame unchanged.
// ============================================================

import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import { resolveReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';
import {
  composeStampPixels,
  keyPixelsToTransmittance,
  renderReferenceStampPixels,
  type ReferenceStampSource,
} from './physicsPaintReferenceStamp';

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

/**
 * Combine the opaque-transmittance sheet with a white-matted photo stamp:
 * the photo is multiplied UNDER the sheet — identity for a white stamp,
 * equals the stamp when the sheet is white. Per pixel `min` is the sheet's
 * darkest channel; each channel becomes `sheet - min + (min / 255) * stamp`
 * with alpha forced to 255 (the storage law).
 */
export function combinePhotoUnderSheetPixels(
  sheetT: Uint8Array,
  stampT: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError('combinePhotoUnderSheetPixels: width and height must be positive integers.');
  }
  const byteLength = width * height * 4;
  if (sheetT.length !== byteLength || stampT.length !== byteLength) {
    throw new RangeError('combinePhotoUnderSheetPixels: buffer length must equal width x height x 4.');
  }
  const out = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i += 4) {
    const min = Math.min(sheetT[i], sheetT[i + 1], sheetT[i + 2]);
    const weight = min / 255;
    out[i] = clampByte(sheetT[i] - min + weight * stampT[i]);
    out[i + 1] = clampByte(sheetT[i + 1] - min + weight * stampT[i + 1]);
    out[i + 2] = clampByte(sheetT[i + 2] - min + weight * stampT[i + 2]);
    out[i + 3] = 255;
  }
  return out;
}

/** The bake's `compositePhotoPlacements` option shape. */
export type PhotoPlacementCompositor = (
  frame: CanvasImageSource,
  placements: readonly AquarellePhotoEvent[],
  frameIndex: number,
  width: number,
  height: number,
) => Promise<CanvasImageSource>;

export interface AquarellePhotoCompositorDeps {
  resolveImage: (sourceRef: string) => ReferenceStampSource | null;
}

interface ResolvedPlacement {
  readonly placement: AquarellePhotoEvent;
  readonly image: ReferenceStampSource;
  readonly zoom: number;
}

/**
 * Build the per-frame photo compositor. Resolves each placement in timeline
 * order, stamps it through the Phase-66 law at `zoom = width / projectWidth`,
 * composes the stamps over a white-matted transmittance starting point, then
 * combines under the sheet. Never throws: any failure returns the input frame.
 */
export function createAquarellePhotoCompositor(
  deps: AquarellePhotoCompositorDeps,
): PhotoPlacementCompositor {
  return async (frame, placements, _frameIndex, width, height) => {
    if (placements.length === 0) return frame;
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0 ||
      !Number.isInteger(width) ||
      !Number.isInteger(height)
    ) {
      return frame;
    }
    try {
      const resolved: ResolvedPlacement[] = [];
      for (const placement of placements) {
        const image = deps.resolveImage(placement.sourceRef);
        if (!image) continue;
        if (
          !Number.isFinite(image.width) ||
          !Number.isFinite(image.height) ||
          image.width <= 0 ||
          image.height <= 0
        ) {
          continue;
        }
        const zoom = width / placement.projectWidth;
        if (!Number.isFinite(zoom) || zoom <= 0) continue;
        resolved.push({ placement, image, zoom });
      }
      if (resolved.length === 0) return frame;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx === null) return frame;
      ctx.drawImage(frame, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const sheetT = keyPixelsToTransmittance(imageData.data);
      let stampT: Uint8Array = new Uint8Array(width * height * 4).fill(255);
      for (const { placement, image, zoom } of resolved) {
        const placementDraw = resolveReferenceDrawPlacement(
          placement.transform,
          image.width,
          image.height,
          zoom,
          width,
          height,
        );
        const stampPx = renderReferenceStampPixels(image, placementDraw, width, height);
        stampT = composeStampPixels(stampT, stampPx, width, height, placement.opacity);
      }
      const out = combinePhotoUnderSheetPixels(sheetT, stampT, width, height);
      imageData.data.set(out);
      ctx.putImageData(imageData, 0, 0);
      return canvas;
    } catch {
      return frame;
    }
  };
}
