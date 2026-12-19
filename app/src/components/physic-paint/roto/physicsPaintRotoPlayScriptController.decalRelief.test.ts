// ============================================================
//  physicsPaintRotoPlayScriptController.decalRelief.test.ts —
//  Phase 67 / PROJ-13 (D-04, D-05, D-26).
//
//  Both bake option literals (the Play bake near `createBake` and the
//  Apply bake near `defaultCreateAquarelleBake`) hand the decal relief
//  deposit seam to the bake right after compositePhotoPlacements, with
//  the document size and imageStore.decalSets.value.
// ============================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(
  fileURLToPath(new URL('./physicsPaintRotoPlayScriptController.ts', import.meta.url)),
  'utf8',
);

describe('bake decal relief deposit wiring (Phase 67 / PROJ-13)', () => {
  it('passes depositPhotoRelief to both bake option literals after compositePhotoPlacements', () => {
    expect(source.match(/depositPhotoRelief: createDecalReliefDepositSeam\(/g)).toHaveLength(2);
    for (const [anchor, line] of [
      [
        'createBake(adapter, {',
        'depositPhotoRelief: createDecalReliefDepositSeam(adapter, size, imageStore.decalSets.value),',
      ],
      [
        'defaultCreateAquarelleBake(adapter, {',
        'depositPhotoRelief: createDecalReliefDepositSeam(adapter, input.size, imageStore.decalSets.value),',
      ],
    ] as const) {
      const start = source.indexOf(anchor);
      expect(start).toBeGreaterThanOrEqual(0);
      const slice = source.slice(start, start + 2000);
      expect(slice).toContain('compositePhotoPlacements: createAquarellePhotoCompositor({');
      expect(slice).toContain(line);
      expect(slice.indexOf('depositPhotoRelief:')).toBeGreaterThan(
        slice.indexOf('compositePhotoPlacements: createAquarellePhotoCompositor({'),
      );
    }
  });

  it('imports the deposit seam and the image store', () => {
    expect(source).toMatch(
      /import \{ createDecalOcclusionImageLoader, createDecalReliefDepositSeam \} from '\.\/physicsPaintDecalReliefBake';/,
    );
    expect(source).toMatch(/import \{ imageStore \} from '\.\.\/\.\.\/\.\.\/stores\/imageStore';/);
  });
});
