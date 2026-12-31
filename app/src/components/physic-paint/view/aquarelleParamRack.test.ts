import { describe, expect, it } from 'vitest';
import { SURFACE_BRISTLE_RESPONSE_IDS } from '@efxlab/efx-watercolor';
import { rackRowTheme, rackRows, rackSpacerCount, surfaceBrushContextFor } from './aquarelleParamRack';

const items = (count: number) => Array.from({ length: count }, (_, index) => index);

describe('rackRows (quick 261231-lng — the ONE chunk law)', () => {
  it('chunks by 4 with a leftover last row', () => {
    expect(rackRows(items(5))).toEqual([
      [0, 1, 2, 3],
      [4],
    ]);
    expect(rackRows(items(8))).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ]);
  });

  it('keeps small lists in one row and returns [] for empty', () => {
    expect(rackRows(items(4))).toEqual([[0, 1, 2, 3]]);
    expect(rackRows(items(3))).toEqual([[0, 1, 2]]);
    expect(rackRows(items(2))).toEqual([[0, 1]]);
    expect(rackRows(items(1))).toEqual([[0]]);
    expect(rackRows([])).toEqual([]);
  });
});

describe('rackRowTheme / rackSpacerCount', () => {
  it('a lone item is a full-width LED ladder row; 2..4 are rack-knob cells', () => {
    expect(rackRowTheme(1)).toBe('led-ladder');
    expect(rackRowTheme(2)).toBe('rack-knob');
    expect(rackRowTheme(3)).toBe('rack-knob');
    expect(rackRowTheme(4)).toBe('rack-knob');
  });

  it('pads a short rack row with spacers to 4 slots — a 3-cell row justifies full width', () => {
    expect(rackSpacerCount(4)).toBe(0);
    expect(rackSpacerCount(3)).toBe(0);
    expect(rackSpacerCount(2)).toBe(2);
    expect(rackSpacerCount(1)).toBe(3);
  });
});

describe('surfaceBrushContextFor', () => {
  it('is true for every surface bristle response on the brush tool', () => {
    for (const id of SURFACE_BRISTLE_RESPONSE_IDS) {
      expect(surfaceBrushContextFor('brush', id)).toBe(true);
    }
  });

  it('is false for non-surface tips (Pen 1B, table, null)', () => {
    expect(surfaceBrushContextFor('brush', 'pen')).toBe(false);
    expect(surfaceBrushContextFor('brush', 'table')).toBe(false);
    expect(surfaceBrushContextFor('brush', null)).toBe(false);
  });

  it('is false outside the brush tool even with a surface tip', () => {
    const surfaceTip = [...SURFACE_BRISTLE_RESPONSE_IDS][0];
    for (const tool of ['watercolor', 'water', 'blender', 'lift']) {
      expect(surfaceBrushContextFor(tool, surfaceTip)).toBe(false);
    }
  });
});
