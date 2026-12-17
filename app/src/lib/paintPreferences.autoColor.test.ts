// ============================================================
//  Quick 261217-lze Task 2 — Auto-color preference persistence.
//
//  Load/save round-trip through `app-config.json` (mocked LazyStore
//  backed by a Map), the `2 | 4 | 16` grid clamp on load and save,
//  strict-`true` enabled coercion, and the two literal key pins.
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

import { loadAutoColorPreferences, saveAutoColorPreferences } from './paintPreferences';

function countOccurrences(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

beforeEach(() => {
  backing.clear();
});

describe('loadAutoColorPreferences / saveAutoColorPreferences', () => {
  it('an empty store resolves to OFF with the 4 px default grid', async () => {
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: false, gridPx: 4 });
  });

  it('round-trips enabled + gridPx through autoColorEnabled / autoColorGridPx', async () => {
    await saveAutoColorPreferences({ enabled: true, gridPx: 16 });
    expect(backing.get('autoColorEnabled')).toBe(true);
    expect(backing.get('autoColorGridPx')).toBe(16);
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: true, gridPx: 16 });

    await saveAutoColorPreferences({ enabled: true, gridPx: 2 });
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: true, gridPx: 2 });

    await saveAutoColorPreferences({ enabled: false, gridPx: 4 });
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: false, gridPx: 4 });
  });

  it('clamps out-of-range stored grid values to 4 and coerces enabled to strict true', async () => {
    for (const badGrid of [3, '16', null, 99, undefined]) {
      backing.clear();
      backing.set('autoColorEnabled', 'yes');
      backing.set('autoColorGridPx', badGrid);
      await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: false, gridPx: 4 });
    }
    backing.clear();
    backing.set('autoColorEnabled', true);
    backing.set('autoColorGridPx', 16);
    await expect(loadAutoColorPreferences()).resolves.toEqual({ enabled: true, gridPx: 16 });
  });

  it('saving an out-of-range grid writes the 4 px clamp', async () => {
    await saveAutoColorPreferences({ enabled: true, gridPx: 99 as never });
    expect(backing.get('autoColorGridPx')).toBe(4);
    expect(backing.get('autoColorEnabled')).toBe(true);
  });

  it('the two preference keys are literal, each written once in paintPreferences.ts', () => {
    const source = readFileSync(resolve(__dirname, './paintPreferences.ts'), 'utf8');
    expect(countOccurrences(source, "'autoColorEnabled'")).toBe(1);
    expect(countOccurrences(source, "'autoColorGridPx'")).toBe(1);
  });
});
