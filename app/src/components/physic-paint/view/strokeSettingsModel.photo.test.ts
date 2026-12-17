// ============================================================
//  strokeSettingsModel.photo.test.ts — quick 261217-s2u.
//
//  The Stroke Settings dialog bundle's photo-object seam: the
//  optional listPhotoObjects / designatePhotoObject /
//  deletePhotoObject members and the ONE PhotoObjectRow type
//  re-exported from aquarellePhotoDesignation.
// ============================================================

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import type { PhotoObjectRow, StrokeSettingsDialogBundle } from './strokeSettingsModel';

const modelSource = readFileSync(
  fileURLToPath(new URL('./strokeSettingsModel.ts', import.meta.url)),
  'utf8',
);
const designationSource = readFileSync(
  fileURLToPath(new URL('./aquarellePhotoDesignation.ts', import.meta.url)),
  'utf8',
);

describe('StrokeSettingsDialogBundle photo-object seam (quick 261217-s2u)', () => {
  it('declares the three optional photo members with their exact shapes', () => {
    expect(modelSource).toContain('readonly listPhotoObjects?: (playFrame: number) => readonly PhotoObjectRow[];');
    expect(modelSource).toContain('readonly designatePhotoObject?: (photoId: number | null) => void;');
    expect(modelSource).toContain('readonly deletePhotoObject?: (photoId: number) => void;');
  });

  it('re-exports the ONE PhotoObjectRow declaration from aquarellePhotoDesignation', () => {
    expect(modelSource).toContain("import type { PhotoObjectRow } from './aquarellePhotoDesignation';");
    expect(modelSource).toContain('export type { PhotoObjectRow };');
    // ONE declaration: the interface lives in aquarellePhotoDesignation only.
    expect(designationSource.split('export interface PhotoObjectRow').length - 1).toBe(1);
    expect(modelSource.split('interface PhotoObjectRow').length - 1).toBe(0);
  });

  it('a bundle carrying the photo members type-checks and routes each callback', () => {
    const designated: Array<number | null> = [];
    const deleted: number[] = [];
    const rows: readonly PhotoObjectRow[] = [
      { photoId: 1, label: 'Photo 1', designated: true, opacityPercent: 80 },
      { photoId: 2, label: 'Photo 2', designated: false, opacityPercent: 40 },
    ];
    const bundle: StrokeSettingsDialogBundle = {
      module: 'watercolor',
      brushMoveActive: false,
      playFrame: 3,
      canvasSize: { width: 100, height: 100 },
      listStrokes: () => [],
      readAppearance: () => [],
      applyAppearance: () => true,
      moveStrokes: () => true,
      transformStrokes: () => true,
      listPhotoObjects: vi.fn((_playFrame: number) => rows),
      designatePhotoObject: (photoId) => designated.push(photoId),
      deletePhotoObject: (photoId) => deleted.push(photoId),
    };

    expect(bundle.listPhotoObjects?.(3)).toBe(rows);
    bundle.designatePhotoObject?.(1);
    bundle.designatePhotoObject?.(null);
    bundle.deletePhotoObject?.(2);
    expect(designated).toEqual([1, null]);
    expect(deleted).toEqual([2]);
  });

  it('the photo members are optional — a bundle without them still type-checks', () => {
    const bundle: StrokeSettingsDialogBundle = {
      module: 'watercolor',
      brushMoveActive: false,
      playFrame: 1,
      canvasSize: { width: 100, height: 100 },
      listStrokes: () => [],
      readAppearance: () => [],
      applyAppearance: () => true,
      moveStrokes: () => true,
      transformStrokes: () => true,
    };
    expect(bundle.listPhotoObjects).toBeUndefined();
    expect(bundle.designatePhotoObject).toBeUndefined();
    expect(bundle.deletePhotoObject).toBeUndefined();

    const row: PhotoObjectRow = { photoId: 7, label: 'Photo 7', designated: false, opacityPercent: 100 };
    expect(row).toEqual({ photoId: 7, label: 'Photo 7', designated: false, opacityPercent: 100 });
  });
});
