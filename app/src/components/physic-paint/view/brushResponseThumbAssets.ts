// ============================================================
//  brushResponseThumbAssets — the artist's painted response previews.
//
//  The eight Medium (acrylic) factory responses use the swatches
//  cropped from the artist's reference sheets instead of the
//  procedural stroke renderer (Pen 1B also bundles its preview).
//  Every other id (the Watercolor family, catalog tips, imports)
//  keeps the canvas thumb.
//
//  Pure data: the `.webp` crops are bundled assets, so the mapping
//  is identity-stable and safe to read from any render.
// ============================================================

import gouacheRound from '../../../assets/brush-responses/gouache-round.webp';
import acrylicBrush from '../../../assets/brush-responses/acrylic-brush.webp';
import impastoSoft from '../../../assets/brush-responses/impasto-soft.webp';
import impastoHard from '../../../assets/brush-responses/impasto-hard.webp';
import chalk from '../../../assets/brush-responses/chalk.webp';
import fiberSoft from '../../../assets/brush-responses/fiber-soft.webp';
import solidBristle from '../../../assets/brush-responses/solid-bristle.webp';
import solidPaint from '../../../assets/brush-responses/solid-paint.webp';
import pen1b from '../../../assets/brush-responses/pen-1b.webp';

/** The factory response id → bundled preview asset. */
export const BRUSH_RESPONSE_THUMB_BY_PRESET: Readonly<Record<string, string>> = Object.freeze({
  'bristle-round': gouacheRound,
  'bristle-acrylic': acrylicBrush,
  'bristle-impasto-soft': impastoSoft,
  'bristle-impasto-hard': impastoHard,
  'bristle-chalk': chalk,
  'bristle-fiber-soft': fiberSoft,
  'bristle-solid': solidBristle,
  'bristle-solid-paint': solidPaint,
  pen: pen1b,
});

/** The bundled preview for a response id, or null for the canvas path. */
export function brushResponseThumbImage(presetId: string): string | null {
  return BRUSH_RESPONSE_THUMB_BY_PRESET[presetId] ?? null;
}
