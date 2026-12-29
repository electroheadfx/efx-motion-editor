// ============================================================
//  physicsPaintRotoPlayScriptController.photoBake.test.ts —
//  quick 261217-s2u (D-04).
//
//  Both bake option literals (the Play bake near `createBake` and
//  the Apply bake near `defaultCreateAquarelleBake`) hand the photo
//  compositor to the bake right after encodeWebp, resolving each
//  placement's source bytes through the store and decoding the
//  image through the shared decode cache.
// ============================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(
  fileURLToPath(new URL('./physicsPaintRotoPlayScriptController.ts', import.meta.url)),
  'utf8',
);

describe('bake photo compositor wiring', () => {
  it('passes the photo compositor to both bake option literals after encodeWebp', () => {
    expect(source.match(/compositePhotoPlacements: createAquarellePhotoCompositor\(\{/g)).toHaveLength(2);
    for (const anchor of ['createBake(adapter, {', 'defaultCreateAquarelleBake(adapter, {']) {
      const start = source.indexOf(anchor);
      expect(start).toBeGreaterThanOrEqual(0);
      const slice = source.slice(start, start + 2000);
      expect(slice).toContain('encodeWebp: encodeAquarelleWebpFrame,');
      expect(slice).toContain('compositePhotoPlacements: createAquarellePhotoCompositor({');
      expect(slice.indexOf('compositePhotoPlacements:')).toBeGreaterThan(
        slice.indexOf('encodeWebp: encodeAquarelleWebpFrame,'),
      );
    }
  });

  it('imports the compositor and resolves sources through the store decoded image', () => {
    // quick 261227-e2b: the same import now also carries the photo-base
    // raster builder (the bake's photoBaseRaster option).
    expect(source).toMatch(
      /import \{ createAquarellePhotoBaseRaster, createAquarellePhotoCompositor \} from '\.\/physicsPaintPhotoPlacementBake';/,
    );
    expect(source).toMatch(
      /import \{ physicPaintStore \} from '\.\.\/\.\.\/\.\.\/stores\/physicPaintStore';/,
    );
    expect(source.match(/physicPaintStore\.getReferenceSourceBytes\(sourceRef\)/g)).toHaveLength(2);
    expect(source.match(/physicPaintStore\.getDecodedImage\(bytes\)/g)).toHaveLength(2);
    // quick 261227-e2b: the source resolver is one shared closure per bake —
    // compositePhotoPlacements and the photoBaseRaster option both read it.
    expect(source.match(/const resolvePhotoImage = \(sourceRef: string\) => \{/g)).toHaveLength(2);
    expect(source.match(/resolveImage: resolvePhotoImage/g)).toHaveLength(4);
  });

  it('2026-12-29 (photo opacity = brush opacity): both bake option literals build the FULL-opacity print raster, pass photoBaseOpacity, and keep the pickup raster on the compositing opacity', () => {
    expect(source).toMatch(
      /import \{ photoPrintBasePlacements, photoRevealFollowOpacityPercent, resolvePhotoReferencePlacementAt \} from '\.\.\/view\/aquarellePhotoSource';/,
    );
    expect(source).toMatch(/import \{ aquarellePhotoRevealOpacity \} from '\.\.\/view\/aquarelleAutoColor';/);
    expect(source.split('photoBaseRasterBuilder(photoPrintBasePlacements(placements))').length - 1).toBe(2);
    expect(source.match(/photoBaseOpacity,/g)).toHaveLength(2);
    expect(source.match(/photoBasePickupRaster:/g)).toHaveLength(2);
    expect(source.match(/photoBaseRasterBuilder\(placements\)/g)).toHaveLength(2);
    expect(source.match(/const override = aquarellePhotoRevealOpacity\.peek\(\);/g)).toHaveLength(2);
    expect(source.match(/photoRevealFollowOpacityPercent\(null, placements\)/g)).toHaveLength(2);
    expect(source.includes('applyPhotoRevealOpacity')).toBe(false);
  });
});
