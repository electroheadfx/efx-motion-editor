import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * 66-03 (D-16, PROJ-12): the no-brush contract. Paint is a pure raster
 * composite — the stamp module, the availability resolver and the Studio
 * reference-paint handler must never reach tip, brush, dab, deposit or
 * watercolor-engine code. The Studio is not mountable in this node suite, so
 * the handler region is read from source with the same contract-pin idiom as
 * the rest of PhysicsPaintStudio.test.ts.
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

  it('runs through the shared pure raster compositor and codec calls only', () => {
    expect(handler).toContain('decodeWebpFrame(');
    expect(handler).toContain('composeStampPixels(');
    expect(handler).toContain('encodeWebpFrame(');
    expect(handler).toContain('upsertCachedFrame(');
  });
});
