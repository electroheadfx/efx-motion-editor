// ============================================================
//  Quick 261217-lze Task 2 — Auto-color preference persistence.
//
//  Load/save round-trip through `app-config.json` (mocked LazyStore
//  backed by a Map), the `2 | 4 | 16` grid clamp and the
//  `canvas | photo` source clamp on load and save, strict-`true`
//  enabled coercion, and the literal key pins.
// ============================================================

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const backing = vi.hoisted(() => new Map<string, unknown>());

vi.mock('@tauri-apps/plugin-store', () => ({
  LazyStore: class {
    async get(key: string) {
      return backing.get(key);
    }
    async set(key: string, value: unknown) {
      backing.set(key, value);
    }
  },
}));

import { loadAutoColorPreferences, normalizeAutoColorResamplePx, saveAutoColorPreferences } from './paintPreferences';

function countOccurrences(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

beforeEach(() => {
  backing.clear();
});

describe('loadAutoColorPreferences / saveAutoColorPreferences', () => {
  it('an empty store resolves to OFF with the 4 px default grid, the canvas source and resample 0', async () => {
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0 });
  });

  it('round-trips enabled + gridPx + source + resamplePx through the four keys', async () => {
    await saveAutoColorPreferences({ enabled: true, gridPx: 16, source: 'photo', resamplePx: 60 });
    expect(backing.get('autoColorEnabled')).toBe(true);
    expect(backing.get('autoColorGridPx')).toBe(16);
    expect(backing.get('autoColorSource')).toBe('photo');
    expect(backing.get('autoColorResamplePx')).toBe(60);
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: true, gridPx: 16, source: 'photo', resamplePx: 60 });

    await saveAutoColorPreferences({ enabled: true, gridPx: 2, source: 'canvas', resamplePx: 0 });
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: true, gridPx: 2, source: 'canvas', resamplePx: 0 });

    await saveAutoColorPreferences({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0 });
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0 });
  });

  it('clamps out-of-range stored grid/source values to defaults and coerces enabled to strict true', async () => {
    for (const badGrid of [3, '16', null, 99, undefined]) {
      backing.clear();
      backing.set('autoColorEnabled', 'yes');
      backing.set('autoColorGridPx', badGrid);
      await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0 });
    }
    for (const badSource of ['paint', 2, null, '', undefined]) {
      backing.clear();
      backing.set('autoColorSource', badSource);
      await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: false, gridPx: 4, source: 'canvas', resamplePx: 0 });
    }
    backing.clear();
    backing.set('autoColorEnabled', true);
    backing.set('autoColorGridPx', 16);
    backing.set('autoColorSource', 'photo');
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: true, gridPx: 16, source: 'photo', resamplePx: 0 });
  });

  it('a missing resamplePx key loads 0', async () => {
    backing.set('autoColorEnabled', true);
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: true, gridPx: 4, source: 'canvas', resamplePx: 0 });
  });

  it('saving an out-of-range grid or source writes the defaults', async () => {
    await saveAutoColorPreferences({ enabled: true, gridPx: 99 as never, source: 'bogus' as never, resamplePx: 0 });
    expect(backing.get('autoColorGridPx')).toBe(4);
    expect(backing.get('autoColorSource')).toBe('canvas');
    expect(backing.get('autoColorEnabled')).toBe(true);
  });

  it('normalizes the re-sample distance into the 0..200 CSS-px integer band', () => {
    expect(normalizeAutoColorResamplePx(undefined)).toBe(0);
    expect(normalizeAutoColorResamplePx('60')).toBe(0);
    expect(normalizeAutoColorResamplePx(Number.NaN)).toBe(0);
    expect(normalizeAutoColorResamplePx(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizeAutoColorResamplePx(-5)).toBe(0);
    expect(normalizeAutoColorResamplePx(999)).toBe(200);
    expect(normalizeAutoColorResamplePx(3.4)).toBe(3);
    expect(normalizeAutoColorResamplePx(60)).toBe(60);
  });

  it('saving an out-of-range resamplePx writes the clamped value', async () => {
    await saveAutoColorPreferences({ enabled: true, gridPx: 4, source: 'canvas', resamplePx: 999 });
    expect(backing.get('autoColorResamplePx')).toBe(200);
    await saveAutoColorPreferences({ enabled: true, gridPx: 4, source: 'canvas', resamplePx: -5 });
    expect(backing.get('autoColorResamplePx')).toBe(0);
  });

  it('the four preference keys are literal, each written once in paintPreferences.ts', () => {
    const source = readFileSync(resolve(__dirname, './paintPreferences.ts'), 'utf8');
    expect(countOccurrences(source, "'autoColorEnabled'")).toBe(1);
    expect(countOccurrences(source, "'autoColorGridPx'")).toBe(1);
    expect(countOccurrences(source, "'autoColorSource'")).toBe(1);
    expect(countOccurrences(source, "'autoColorResamplePx'")).toBe(1);
  });
});
