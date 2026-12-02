// @vitest-environment node
// ============================================================
//  quick 261202-m70 — the home-catalog loader (CR-01 regression).
//
//  `brush_responses_scan` answers a BARE row array (the Rust command's
//  `Vec<BrushResponseEntry>`), so the boot loader must consume that
//  exact production wire shape. The old wrapper read `.entries` off
//  it (Array.prototype.entries), the scan threw inside its own catch,
//  and the store silently stayed empty. A source string pin over
//  `brushResponsesHome.ts` could not catch that; these tests mock
//  `invoke` with the real shape and prove the store populates.
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());

vi.mock('@tauri-apps/api/core', () => ({ invoke }));

import { loadBrushResponses, mergeProjectBrushResponses } from './brushResponsesHome';
import {
  resetSavedBrushResponses,
  savedBrushResponses,
  savedBrushResponsesRevision,
} from '../stores/aquarelleBrushResponses';
import type { PhysicPaintSavedBrushResponse } from '../types/physicPaint';

function row(
  id = 'resp-aaaaaaaa-1111',
  overrides: Partial<PhysicPaintSavedBrushResponse> = {},
): PhysicPaintSavedBrushResponse {
  return {
    id,
    tool: 'brush',
    name: 'Gouache Round copy',
    sizePx: 120,
    params: { granulation: 44, load: 60 },
    textureId: null,
    ...overrides,
  };
}

beforeEach(() => {
  invoke.mockReset();
  resetSavedBrushResponses();
});

afterEach(() => {
  resetSavedBrushResponses();
});

describe('loadBrushResponses — production wire shape (quick 261202-m70)', () => {
  it('consumes the bare row array Rust returns and populates the store', async () => {
    const rows = [
      row(),
      row('resp-bbbbbbbb-2222', { tool: 'water', name: 'Water one', sizePx: 90 }),
    ];
    invoke.mockResolvedValueOnce(rows);

    await loadBrushResponses();

    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith('brush_responses_scan', undefined);
    expect(savedBrushResponses.value).toEqual(rows);
    expect(savedBrushResponsesRevision.value).toBe(1);
  });

  it('never rejects when the scan fails at boot (the store starts empty)', async () => {
    invoke.mockRejectedValueOnce(new Error('transport down'));
    await expect(loadBrushResponses()).resolves.toBeUndefined();
    expect(savedBrushResponses.value).toHaveLength(0);
    expect(savedBrushResponsesRevision.value).toBe(0);
  });
});

describe('mergeProjectBrushResponses — production wire shape (quick 261202-m70)', () => {
  it('sends the entries and replaces the store from the merge answer', async () => {
    const incoming = row('resp-ignored-0001', { name: 'From project' });
    const merged = row('resp-cccccccc-3333', { name: 'From project' });
    invoke.mockResolvedValueOnce({ entries: [merged], imported: 1 });

    await expect(mergeProjectBrushResponses([incoming])).resolves.toBe(1);

    expect(invoke).toHaveBeenCalledWith('brush_responses_merge', { entries: [incoming] });
    expect(savedBrushResponses.value).toEqual([merged]);
    expect(savedBrushResponsesRevision.value).toBe(1);
  });

  it('answers 0 and keeps the store unchanged on failure, and never invokes for an empty list', async () => {
    invoke.mockResolvedValueOnce([row()]);
    await loadBrushResponses();

    invoke.mockReset();
    await expect(mergeProjectBrushResponses([])).resolves.toBe(0);
    expect(invoke, 'an empty project list never crosses the boundary').not.toHaveBeenCalled();

    invoke.mockRejectedValueOnce(new Error('transport down'));
    await expect(mergeProjectBrushResponses([row('resp-ignored-0002')])).resolves.toBe(0);
    expect(savedBrushResponses.value).toHaveLength(1);
  });
});
