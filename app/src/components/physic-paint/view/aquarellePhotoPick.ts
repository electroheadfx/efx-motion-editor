// ============================================================
//  261030-cnq UAT round 3 — the color picker's photo law.
//
//  A photo layer (the Photo Reference overlay, then the Background
//  clip) is sampled from its SOURCE IMAGE, never from the composited
//  canvas: the picked color is the photo's own full-strength pixel at
//  the pointer, independent of the overlay opacity and of any paint
//  under or over it. Compositing the photo at its display alpha is
//  what made the pick return "transparency mixed with paint".
//
//  The placement math mirrors the two draw paths exactly:
//    - reference ghost  → PhysicsPaintReferenceGhost.drawReferenceGhost
//    - background clip  → efxPaintCompositor's content draw
//  Both work in the same normalized canvas space the picker samples in
//  (u/v over the sheet), so no working-size/zoom term is needed.
//
//  67-UAT-2: a PAINTED photo placement is canvas content — its colour is the
//  baked decal (colour grade + the decal fold: light, AO, saturation, glint,
//  blend, opacity), so the Auto-color Photo source samples the visible
//  composite (the 1×1 picker's own law), never the pre-bake source. The
//  document Photo Reference path (the ghost source) applies the track's
//  colour grade (Hue / Saturation / Contrast / Exposure) so the pick reads
//  the corrected colour the artist sees. The Background clip has no grade.
//
//  261227-ikj UAT round 2 — this amends 67-UAT-2 on the PICK PATH ONLY: the
//  bake stores the photo in the sheet's transmittance (white = no pigment),
//  so a painted placement's whites have NO pigment in the sheet and the
//  composite falls through to the paper fond. `createPlacementPickSampler`
//  reads the placement's SOURCE photo pixel (through the placement transform,
//  with its grade) wherever the sheet has no pigment — paint on top still
//  wins, and the Auto-color Photo source reads the placement source where
//  the placement has a pixel. The createPhotoPickSampler law (source pixel,
//  full strength, colour grade) applied to an AquarellePhotoEvent.
// ============================================================

import { computeEfxPaintBackgroundBaseDrawSize } from '../../../efx-paint/compositor/efxPaintCompositor';
import type { EfxPaintDocument } from '../../../efx-paint/document/efxPaintDocument';
import type { AquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import { getDocument } from '../../../stores/efxPaintStore';
import { physicPaintStore } from '../../../stores/physicPaintStore';
import { PICK_MIN_ALPHA, rgbaToHex } from './aquarelleColorPicker';
import {
  applyReferenceColorGrade,
  isNeutralReferenceColorGrade,
  type ReferenceColorGrade,
} from '../roto/physicsPaintReferenceColorGrade';

/** One photo's draw placement in normalized sheet space. */
export interface PhotoPickPlacement {
  readonly imageWidth: number;
  readonly imageHeight: number;
  /** Draw-rect center in u/v (0..1) — already includes the transform offset. */
  readonly centerU: number;
  readonly centerV: number;
  /** Draw-rect extents in u/v. */
  readonly widthU: number;
  readonly heightV: number;
  readonly rotationDeg: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

function finite(value: number): boolean {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Inverse-map one normalized point through the photo's placement. Returns the
 * image pixel it lands on, or null when the point is outside the photo.
 * Canvas composition order is translate(center) → rotate → scale, so the
 * inverse is un-translate → rotate(-θ) → divide by scale.
 */
export function photoPixelAt(
  placement: PhotoPickPlacement,
  u: number,
  v: number,
): { x: number; y: number } | null {
  const { imageWidth, imageHeight, widthU, heightV, scaleX, scaleY } = placement;
  if (!(imageWidth > 0) || !(imageHeight > 0) || !(widthU > 0) || !(heightV > 0)) return null;
  if (!finite(scaleX) || !finite(scaleY) || scaleX === 0 || scaleY === 0) return null;
  const dx = u - placement.centerU;
  const dy = v - placement.centerV;
  const theta = ((-placement.rotationDeg * Math.PI) / 180) as number;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const lx = (dx * cos - dy * sin) / scaleX;
  const ly = (dx * sin + dy * cos) / scaleY;
  if (Math.abs(lx) > widthU / 2 || Math.abs(ly) > heightV / 2) return null;
  // Nearest pixel (round, not floor): a float wobble at an exact rect boundary
  // must not shift the sample one pixel off the intended one.
  const x = Math.min(imageWidth - 1, Math.max(0, Math.round((lx / widthU + 0.5) * imageWidth)));
  const y = Math.min(imageHeight - 1, Math.max(0, Math.round((ly / heightV + 0.5) * imageHeight)));
  return { x, y };
}

let scratchCanvas: HTMLCanvasElement | null = null;

/**
 * Read one opaque pixel from a decoded photo. The source pixel's OWN alpha is
 * content transparency (a PNG cut-out's margin): below the picker's visibility
 * floor there is no photo pixel at all → null, never #000000. An opaque pixel
 * forces alpha to 1: the pick is the photo's full color, never its display
 * opacity. A colour grade (67-UAT-2) is applied to the pixel so the pick is
 * the corrected colour, not the raw source. Any unreadable source yields null
 * (fail closed, never logged).
 */
export function readImagePixelHex(
  image: CanvasImageSource & { width: number; height: number },
  x: number,
  y: number,
  colorGrade?: Partial<ReferenceColorGrade> | null,
): string | null {
  try {
    if (scratchCanvas === null) {
      scratchCanvas = document.createElement('canvas');
      scratchCanvas.width = 1;
      scratchCanvas.height = 1;
    }
    const context = scratchCanvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.clearRect(0, 0, 1, 1);
    context.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
    const data = context.getImageData(0, 0, 1, 1).data;
    if ((data[3] ?? 0) / 255 < PICK_MIN_ALPHA) return null;
    let r = data[0] ?? 0;
    let g = data[1] ?? 0;
    let b = data[2] ?? 0;
    if (colorGrade !== undefined && colorGrade !== null && !isNeutralReferenceColorGrade(colorGrade)) {
      const graded = applyReferenceColorGrade(data, colorGrade);
      r = graded[0] ?? 0;
      g = graded[1] ?? 0;
      b = graded[2] ?? 0;
    }
    return rgbaToHex({ r, g, b, a: 1 });
  } catch {
    return null;
  }
}

/**
 * Build a placement from one transform (the payload placement shape, the
 * document Photo Reference transform or the Background transform) in
 * normalized sheet space. Position is a project-pixel offset from the
 * centre; extents are the image's own pixel size over the project size.
 */
export function placementFromTransform(
  transform: { readonly x: number; readonly y: number; readonly scaleX: number; readonly scaleY: number; readonly rotation: number },
  imageWidth: number,
  imageHeight: number,
  projectWidth: number,
  projectHeight: number,
): PhotoPickPlacement {
  return {
    imageWidth,
    imageHeight,
    centerU: 0.5 + transform.x / projectWidth,
    centerV: 0.5 + transform.y / projectHeight,
    widthU: imageWidth / projectWidth,
    heightV: imageHeight / projectHeight,
    rotationDeg: transform.rotation,
    scaleX: transform.scaleX,
    scaleY: transform.scaleY,
  };
}

/**
 * quick 261227-ikj UAT round 2: the normalized pick placement of ONE painted
 * photo placement event. The bake draws at zoom = frameWidth /
 * event.projectWidth (resolveReferenceDrawPlacement), which in sheet-
 * normalized u/v is invariant to the current project size: the centre offset
 * and the extents are measured against the event's own projectWidth, and the
 * matching height follows the current project's aspect.
 */
export function placementFromPhotoEvent(
  event: Pick<AquarellePhotoEvent, 'transform' | 'projectWidth'>,
  imageWidth: number,
  imageHeight: number,
  projectWidth: number,
  projectHeight: number,
): PhotoPickPlacement {
  const eventProjectHeight = event.projectWidth * (projectHeight / projectWidth);
  return placementFromTransform(event.transform, imageWidth, imageHeight, event.projectWidth, eventProjectHeight);
}

/**
 * quick 261227-ikj UAT round 2 — the painted photo placement pick law (the
 * 67-UAT-2 amendment on the pick path only): the placement's SOURCE photo
 * pixel, through the placement transform, with the placement's own colour
 * grade — the createPhotoPickSampler law. `events` are the frame's photo
 * placements in script order; the first placement that has a pixel at (u, v)
 * answers. A transparent source pixel (alpha < PICK_MIN_ALPHA) or a point
 * outside the placement's rect is no photo pixel — fail closed, never
 * #000000. The caller decides WHEN this answers: the picker and the
 * Auto-color canvas source only where the sheet has no pigment (paint on top
 * still wins); the Auto-color Photo source wherever the placement has a
 * pixel.
 */
export function createPlacementPickSampler(
  events: readonly AquarellePhotoEvent[],
  projectWidth: number,
  projectHeight: number,
): ((u: number, v: number) => string | null) | null {
  if (events.length === 0) return null;
  if (!(projectWidth > 0) || !(projectHeight > 0)) return null;
  return (u: number, v: number): string | null => {
    for (const event of events) {
      const bytes = physicPaintStore.getReferenceSourceBytes(event.sourceRef);
      const image = bytes ? physicPaintStore.getDecodedImage(bytes) : null;
      if (!image || !(image.width > 0) || !(image.height > 0)) continue;
      const pixel = photoPixelAt(
        placementFromPhotoEvent(event, image.width, image.height, projectWidth, projectHeight),
        u,
        v,
      );
      if (pixel === null) continue;
      const grade: ReferenceColorGrade = {
        hue: event.hue ?? 0,
        saturation: event.saturation ?? 0,
        contrast: event.contrast ?? 0,
        exposure: event.exposure ?? 0,
      };
      const hex = readImagePixelHex(image, pixel.x, pixel.y, grade);
      if (hex !== null) return hex;
    }
    return null;
  };
}

function referencePlacement(
  imageWidth: number,
  imageHeight: number,
  document: EfxPaintDocument,
  projectWidth: number,
  projectHeight: number,
): PhotoPickPlacement {
  const transform = document.photoReference?.transform ?? { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 };
  return placementFromTransform(transform, imageWidth, imageHeight, projectWidth, projectHeight);
}

function backgroundPlacement(
  imageWidth: number,
  imageHeight: number,
  document: EfxPaintDocument,
  clipScale: { readonly x: number; readonly y: number },
  projectWidth: number,
  projectHeight: number,
): PhotoPickPlacement {
  const base = computeEfxPaintBackgroundBaseDrawSize(
    imageWidth,
    imageHeight,
    { width: projectWidth, height: projectHeight },
    clipScale,
  );
  const transform = document.background.transform;
  return {
    ...placementFromTransform(transform, imageWidth, imageHeight, projectWidth, projectHeight),
    widthU: base.width / projectWidth,
    heightV: base.height / projectHeight,
  };
}

/**
 * Build the pick's photo sampler for one frame, or null when no photo layer
 * is visible. Order is the visible stacking order: the Photo Reference overlay
 * sits ABOVE the composite, the Background clip underneath it — either one
 * wins over the paint.
 *
 * `options.includeHiddenReference` (Auto-color Photo source, 261217-lze UAT):
 * the ghost's `visibleInStudio` is a placement-aid toggle — with it OFF the
 * placed Photo Reference source is still the document's photo (a stamped key
 * has no other photo source), so the explicit Photo source reads it anyway.
 *
 * A PAINTED photo placement (an AquarellePhotoEvent) is canvas content, not a
 * source: its colour is the baked decal (grade + the decal fold + blend +
 * opacity). The Auto-color Photo source samples the visible composite for it
 * (the caller passes no photo sampler), so the pick is the painted image the
 * artist sees — the same law as the 1×1 picker. This sampler only answers for
 * the document Photo Reference (ghost) and the Background clip.
 */
export function createPhotoPickSampler(
  layerId: string,
  frame: number,
  projectWidth: number,
  projectHeight: number,
  options?: {
    readonly includeHiddenReference?: boolean;
  },
): ((u: number, v: number) => string | null) | null {
  const document = getDocument(layerId);
  if (!document) return null;
  if (!(projectWidth > 0) || !(projectHeight > 0)) return null;
  const includeHiddenReference = options?.includeHiddenReference === true;
  const referenceSampled =
    document.photoReference !== null
    && (document.photoReference.visibleInStudio || includeHiddenReference);
  const backgroundVisible = document.background.visible === true;
  if (!referenceSampled && !backgroundVisible) return null;
  return (u: number, v: number): string | null => {
    if (referenceSampled) {
      const verdict = physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame);
      const image = verdict ? physicPaintStore.getDecodedImage(verdict.bytes) : null;
      if (image) {
        const pixel = photoPixelAt(referencePlacement(image.width, image.height, document, projectWidth, projectHeight), u, v);
        if (pixel) {
          // 67-UAT-2: the document Photo Reference's own grade (old documents
          // predate the fields — absent reads as neutral 0).
          const track = document.photoReference;
          const grade: ReferenceColorGrade = {
            hue: track?.hue ?? 0,
            saturation: track?.saturation ?? 0,
            contrast: track?.contrast ?? 0,
            exposure: track?.exposure ?? 0,
          };
          const hex = readImagePixelHex(image, pixel.x, pixel.y, grade);
          if (hex !== null) return hex;
        }
      }
    }
    if (backgroundVisible) {
      const source = physicPaintStore.getBackgroundSourceAt(layerId, frame);
      const image = source ? physicPaintStore.getDecodedImage(source.bytes) : null;
      if (source && image) {
        const pixel = photoPixelAt(
          backgroundPlacement(image.width, image.height, document, source.scale, projectWidth, projectHeight),
          u,
          v,
        );
        if (pixel) {
          const hex = readImagePixelHex(image, pixel.x, pixel.y);
          if (hex !== null) return hex;
        }
      }
    }
    return null;
  };
}
