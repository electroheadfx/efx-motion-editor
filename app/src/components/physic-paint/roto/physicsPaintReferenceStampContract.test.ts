import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * 66-03 (D-16, PROJ-12): the no-brush contract. The stamp module, the
 * referencePaintPresentation resolver and the Studio reference-paint handler
 * must never reach tip, brush, dab, deposit or watercolor-engine code. The
 * Studio is not mountable in this node suite, so the handler region is read
 * from source with the same contract-pin idiom as the rest of
 * PhysicsPaintStudio.test.ts.
 *
 * quick 261217-s2u (D-01, D-02, D-04): the Studio handler no longer stamps
 * directly — it APPENDS one photo placement event and re-renders the key from
 * the script. The raster composite now lives in the bake compositor
 * physicsPaintPhotoPlacementBake.ts, which reuses the unchanged Phase-66
 * stamp law (resolveReferenceDrawPlacement + renderReferenceStampPixels +
 * composeStampPixels) and holds the same no-brush import allowlist.
 */

const readSource = (relativeUrl: string): string =>
  readFileSync(fileURLToPath(new URL(relativeUrl, import.meta.url)), 'utf8');

function importSpecifiers(source: string): string[] {
  return Array.from(
    source.matchAll(/^\s*import\s+(?:type\s+)?(?:[^'"]*?\bfrom\s+)?['"]([^'"]+)['"]/gm),
    (match) => match[1],
  );
}

describe('no-brush contract: module import allowlists (66-03 D-16, PROJ-12)', () => {
  it('physicsPaintReferenceStamp.ts imports only the shared placement type', () => {
    const source = readSource('./physicsPaintReferenceStamp.ts');
    const specifiers = importSpecifiers(source);
    expect(specifiers.length).toBeGreaterThan(0);
    expect(specifiers.every((specifier) => specifier === '../view/PhysicsPaintReferenceTransform')).toBe(true);
    expect(source).toContain("import type { ReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';");
    expect(source).not.toMatch(/^\s*import\s+(?!type\b)/m);
  });

  it('referencePaintPresentation.ts imports only from ./rasterKeyPresentation', () => {
    const source = readSource('../view/referencePaintPresentation.ts');
    expect(importSpecifiers(source)).toEqual(['./rasterKeyPresentation']);
  });

  it('physicsPaintReferenceStamp.ts never references the watercolor package path', () => {
    const source = readSource('./physicsPaintReferenceStamp.ts');
    expect(source).not.toMatch(/watercolor/i);
    expect(importSpecifiers(source).some((specifier) => /watercolor/i.test(specifier))).toBe(false);
  });
});

describe('no-brush contract: compositor module import allowlist (261217-s2u)', () => {
  const source = readSource('./physicsPaintPhotoPlacementBake.ts');

  it('imports only the placement geometry, the stamp law and the payload placement types', () => {
    const specifiers = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    expect([...new Set(specifiers)].sort()).toEqual(
      [
        '@efxlab/efx-watercolor/payload',
        '../view/PhysicsPaintReferenceTransform',
        './physicsPaintReferenceStamp',
        // 67-UAT-2: the pure colour-grade math (Hue / Contrast / Exposure).
        './physicsPaintReferenceColorGrade',
      ].sort(),
    );
    // quick 261228-jgk: the compositor accepts the source placement shape
    // (AquarellePhotoSourcePlacement) beside the full event type.
    expect(source).toContain(
      "import type { AquarellePhotoEvent, AquarellePhotoSourcePlacement } from '@efxlab/efx-watercolor/payload'",
    );
  });

  it('contains no engine/brush identifier and no watercolor path outside the payload type import', () => {
    for (const token of ['deriveMask', 'applyDab', 'depositDab', 'brushTip']) {
      expect(source, `Forbidden identifier ${token}`).not.toContain(token);
    }
    const body = source
      .split('\n')
      .filter((line) => !/^\s*import\b/.test(line))
      .join('\n');
    expect(body.toLowerCase()).not.toContain('watercolor');
  });
});

describe('no-brush contract: Studio reference-paint handler region (66-03 D-16, PROJ-12)', () => {
  const studio = readSource('../PhysicsPaintStudio.tsx');
  const startToken = 'referencePaintImplRef.current = async';
  const endToken = 'referencePaintInFlightRef.current = false;';
  const start = studio.indexOf(startToken);
  const end = start === -1 ? -1 : studio.indexOf(endToken, start);
  const handler = start === -1 || end === -1 ? '' : studio.slice(start, end + endToken.length);

  it('contains none of the forbidden tip, brush, dab, deposit or engine identifiers', () => {
    expect(handler, 'Missing reference-paint handler region').not.toBe('');
    for (const forbidden of [
      'deriveMask',
      'tipImport',
      'importTip',
      'watercolor',
      'Watercolor',
      'applyDab',
      'depositDab',
      'brushTip',
    ]) {
      expect(handler, `Forbidden identifier ${forbidden}`).not.toContain(forbidden);
    }
  });

  it('appends one photo placement event and re-renders the key from the script (no direct stamp, no purge, no cache upsert)', () => {
    expect(handler).toContain('recordAquarellePhotoPlacement(');
    expect(handler).toContain('applyAquarelleTimeline(getAquarelleEventsForFrame(frame))');
    expect(handler).toContain('ensureAquarelleDurableBaseRef.current(frame);');
    for (const absent of [
      'decodeWebpFrame(',
      'composeStampPixels(',
      'encodeWebpFrame(',
      'upsertCachedFrame(',
      'purgeAquarelleFrameScript(',
      'persistAfterPurge',
    ]) {
      expect(handler, `Retired direct-stamp token ${absent}`).not.toContain(absent);
    }
  });
});
