// ============================================================
//  261130-frh — the editor top bar carries the EFX Motion mark
//  before New, and the Export action wears the theme accent.
//
//  Source-scan pin (the Toolbar.noModuleSwitcher.test.ts idiom) —
//  fails if either affordance regresses:
//  - the 30×30 mark the Studio top bar renders (PhysicsPaintTopBar.tsx)
//    disappears from the editor Toolbar or drifts after New,
//  - the Export button regains a warm-orange literal instead of the
//    accent / accent-hover token pair.
// ============================================================

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const toolbarPath = resolve(here, 'Toolbar.tsx');

/** Strip block + line comments so negative scans never trip on docs. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

describe('261130-frh editor Toolbar brand mark', () => {
  it('renders the 30×30 EFX Motion mark before the New button', () => {
    const body = stripComments(readFileSync(toolbarPath, 'utf8'));
    expect(body).toContain('src="/img/efx-logo.png"');
    expect(body).toContain('alt="EFX Motion"');
    expect(body).toContain('width={30}');
    expect(body).toContain('height={30}');

    const logoIdx = body.indexOf('/img/efx-logo.png');
    const newIdx = body.indexOf('title="New (Cmd+N)"');
    expect(logoIdx).toBeGreaterThanOrEqual(0);
    expect(newIdx).toBeGreaterThan(logoIdx);
  });
});

describe('261130-frh export button accent recolor', () => {
  it('wears the accent / accent-hover token pair and keeps its icon, title and handler', () => {
    const body = stripComments(readFileSync(toolbarPath, 'utf8'));
    expect(body).not.toContain('F97316');

    const exportIdx = body.indexOf('title="Export (Cmd+Shift+E)"');
    expect(exportIdx).toBeGreaterThan(0);
    const exportBlock = body.slice(exportIdx - 400, exportIdx);
    expect(exportBlock).toContain('bg-(--color-accent)');
    expect(exportBlock).toContain('hover:bg-(--color-accent-hover)');

    expect(body).toContain('Download size={16}');
  });
});
