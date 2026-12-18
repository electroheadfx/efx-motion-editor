/**
 * quick 261218-vgz: uniform contain-fit scale for an oversized reference image.
 * Returns the scale ratio that fits the image inside the canvas on both axes
 * (aspect preserved) when the image is larger than the canvas on at least one
 * axis; returns null when the image already fits (leave the transform alone) or
 * when any argument is not a finite positive number.
 */
export function computeReferenceAutoFitScale(
  imageWidth: number,
  imageHeight: number,
  canvasWidth: number,
  canvasHeight: number,
): number | null {
  if (
    !Number.isFinite(imageWidth)
    || !Number.isFinite(imageHeight)
    || !Number.isFinite(canvasWidth)
    || !Number.isFinite(canvasHeight)
  ) {
    return null;
  }
  if (imageWidth <= 0 || imageHeight <= 0 || canvasWidth <= 0 || canvasHeight <= 0) {
    return null;
  }
  if (imageWidth <= canvasWidth && imageHeight <= canvasHeight) return null;
  return Math.min(canvasWidth / imageWidth, canvasHeight / imageHeight);
}
