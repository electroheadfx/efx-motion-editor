/**
 * 61-17 Task 1 (G-6) — the dependency-free vector latches.
 *
 * Laws pinned here:
 *   - one pen latch, one path-edit latch and one anchor selection exist in the
 *     codebase: the session module RE-EXPORTS the leaf's signals (identity,
 *     not equality), so no second copy can drift
 *   - `exitVectorPen` / `exitPathEdit` are compare-then-write — 1000 identical
 *     calls notify once (`efx-preact-reactivity` rule 3)
 *   - `exitPathEdit` drops the anchor selection with the edit
 *   - quick 261116-qhm: the path-edit exit hook is gone — `exitPathEdit` only
 *     writes the latch and the selection
 */
import { describe, expect, it } from 'vitest';
import { effect } from '@preact/signals';
import type { VectorAnchor } from '@efxlab/efx-watercolor/payload';
import {
  exitPathEdit,
  exitVectorPen,
  pathEditMutationId,
  pendingPathEditAnchors,
  setPendingPathEditAnchors,
  vectorAnchorSelection,
  vectorPenActive,
} from './vectorPathLatches';
import * as vectorPathLatchesSurface from './vectorPathLatches';
import {
  pathEditMutationId as sessionPathEditMutationId,
  pendingPathEditAnchors as sessionPendingPathEditAnchors,
  vectorAnchorSelection as sessionVectorAnchorSelection,
  vectorPenActive as sessionVectorPenActive,
} from './vectorPathSession';

/** Count how many times a read runs — an `effect()` re-runs only on a REAL write. */
function countRuns(read: () => unknown): { runs: () => number; dispose: () => void } {
  let runs = 0;
  const dispose = effect(() => {
    void read();
    runs += 1;
  });
  return { runs: () => runs, dispose };
}

function anchor(x: number, y: number): VectorAnchor {
  return { x, y, kind: 'auto' };
}

describe('vectorPathLatches — one copy of each latch (61-17)', () => {
  it('the session module re-exports the SAME signal objects, not copies', () => {
    expect(sessionVectorPenActive).toBe(vectorPenActive);
    expect(sessionPathEditMutationId).toBe(pathEditMutationId);
    expect(sessionVectorAnchorSelection).toBe(vectorAnchorSelection);
  });

  it('exitVectorPen and exitPathEdit are compare-then-write: 1000 calls notify once', () => {
    vectorPenActive.value = true;
    const penRuns = countRuns(() => vectorPenActive.value);
    try {
      for (let call = 0; call < 1000; call += 1) exitVectorPen();
      // One initial run + exactly one real write.
      expect(penRuns.runs()).toBe(2);
      expect(vectorPenActive.peek()).toBe(false);
    } finally {
      penRuns.dispose();
    }

    pathEditMutationId.value = 'm17';
    const editRuns = countRuns(() => pathEditMutationId.value);
    try {
      for (let call = 0; call < 1000; call += 1) exitPathEdit();
      expect(editRuns.runs()).toBe(2);
      expect(pathEditMutationId.peek()).toBeNull();
    } finally {
      editRuns.dispose();
      exitVectorPen();
      exitPathEdit();
    }
  });

  it('exposes no path-edit exit hook (removed with the held fit and the ghost)', () => {
    expect(
      (vectorPathLatchesSurface as Record<string, unknown>)['registerPathEditExitHook'],
    ).toBeUndefined();
  });

  it('exitPathEdit drops the anchor selection with the edit', () => {
    pathEditMutationId.value = 'm17';
    vectorAnchorSelection.value = [0, 2];

    exitPathEdit();

    expect(pathEditMutationId.peek()).toBeNull();
    expect(vectorAnchorSelection.peek()).toEqual([]);
  });
});

// ============================================================
//  quick 261211-gp1 — the pending lazy conversion.
//
//  Entering path edit on an anchorless painted stroke is a VIEW
//  entry: the fitted anchors wait in ONE session latch and the
//  shipped conversion runs only on the first real gesture. The
//  latch lives in this dependency-free leaf, is re-exported by
//  the session module (identity, not a copy), is compare-then-
//  write, and is dropped with the edit.
// ============================================================
describe('quick 261211-gp1 — the pending lazy conversion', () => {
  it('the session module re-exports the SAME pending-anchor signal object, not a copy', () => {
    expect(pendingPathEditAnchors).toBeDefined();
    expect(sessionPendingPathEditAnchors).toBe(pendingPathEditAnchors);
  });

  it('setPendingPathEditAnchors is compare-then-write: 1000 identical stores notify once', () => {
    const value = { anchors: [anchor(0.2, 0.5), anchor(0.8, 0.5)], curveMode: 'spline' as const };
    setPendingPathEditAnchors(null);
    const runs = countRuns(() => pendingPathEditAnchors.value);
    try {
      for (let call = 0; call < 1000; call += 1) setPendingPathEditAnchors(value);
      // One initial run + exactly one real write.
      expect(runs.runs()).toBe(2);
      // A DIFFERENT object is a real write: the latch stores one conversion.
      setPendingPathEditAnchors({ anchors: value.anchors, curveMode: 'bezier' });
      expect(runs.runs()).toBe(3);
    } finally {
      runs.dispose();
      setPendingPathEditAnchors(null);
    }
  });

  it('exitPathEdit drops the pending latch with the edit and the anchor selection', () => {
    pathEditMutationId.value = 'm-gp1';
    vectorAnchorSelection.value = [0, 2];
    setPendingPathEditAnchors({ anchors: [anchor(0.2, 0.5), anchor(0.8, 0.5)], curveMode: 'spline' });

    exitPathEdit();

    expect(pathEditMutationId.peek()).toBeNull();
    expect(vectorAnchorSelection.peek()).toEqual([]);
    expect(pendingPathEditAnchors.peek()).toBeNull();
  });

  it('clearing an already-null latch notifies nobody', () => {
    setPendingPathEditAnchors(null);
    const runs = countRuns(() => pendingPathEditAnchors.value);
    try {
      for (let call = 0; call < 1000; call += 1) setPendingPathEditAnchors(null);
      expect(runs.runs()).toBe(1);
    } finally {
      runs.dispose();
    }
  });
});
