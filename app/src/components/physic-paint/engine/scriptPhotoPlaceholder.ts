// ============================================================
//  scriptPhotoPlaceholder.ts — quick 261217-s2u.
//
//  Pure geometry + colours for the canvas wireframe placeholder
//  of a photo placement event: four rotated corners (clockwise
//  from top-left) and the diagonal endpoints (corner 0 → corner 2).
//  No imports, no DOM.
// ============================================================

export const PHOTO_PLACEHOLDER_COLOR = '#ffffff';
export const PHOTO_PLACEHOLDER_DESIGNATED_COLOR = '#38bdf8';
export const PHOTO_PLACEHOLDER_OUTLINE_DARK = '#111111';

export interface PhotoPlaceholderGeometry {
  readonly corners: readonly [
    { readonly x: number; readonly y: number },
    { readonly x: number; readonly y: number },
    { readonly x: number; readonly y: number },
    { readonly x: number; readonly y: number },
  ];
  readonly diagonalStart: { x: number; y: number };
  readonly diagonalEnd: { x: number; y: number };
}

export function photoPlaceholderGeometry(
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  rotationDeg: number,
): PhotoPlaceholderGeometry {
  const hx = width / 2;
  const hy = height / 2;
  const theta = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const rotate = (dx: number, dy: number) => ({
    x: centerX + dx * cos - dy * sin,
    y: centerY + dx * sin + dy * cos,
  });
  const corners = [
    rotate(-hx, -hy),
    rotate(hx, -hy),
    rotate(hx, hy),
    rotate(-hx, hy),
  ] as const;
  return { corners, diagonalStart: corners[0], diagonalEnd: corners[2] };
}
