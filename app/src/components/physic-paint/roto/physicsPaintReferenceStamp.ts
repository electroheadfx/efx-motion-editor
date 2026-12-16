import type { ReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';

/**
 * 66-01 (D-11, D-12, D-13): shared reference placement sampler + straight-alpha
 * stamp compositor. STUB seam — implementation lands in the GREEN step.
 */

export interface ReferencePrefilterSize {
  readonly width: number;
  readonly height: number;
}

export interface ReferenceStampSource {
  readonly width: number;
  readonly height: number;
}

export function selectReferencePrefilterSize(
  _sourceWidth: number,
  _sourceHeight: number,
  _drawWidth: number,
  _drawHeight: number,
): ReferencePrefilterSize {
  return { width: 0, height: 0 };
}

export function composeStampPixels(
  _target: Uint8ClampedArray,
  _source: Uint8ClampedArray,
  _width: number,
  _height: number,
  _opacity: number,
): Uint8ClampedArray {
  return new Uint8ClampedArray(0);
}

export function drawReferencePlacement(
  _ctx: CanvasRenderingContext2D,
  _source: ReferenceStampSource,
  _placement: ReferenceDrawPlacement,
  _opacity: number,
): void {
  // Stub — no draw yet.
}

export function renderReferenceStampPixels(
  _source: ReferenceStampSource,
  _placement: ReferenceDrawPlacement,
  _targetWidth: number,
  _targetHeight: number,
): Uint8ClampedArray {
  return new Uint8ClampedArray(0);
}
