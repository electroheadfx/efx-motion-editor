// ============================================================
//  scriptStrokeEdition.test.ts — the shared script-edition seam
//  (quick 261023-g4p Task 2; multi-select 261024-mz5 Task 1).
//
//  One selection SET, one drag state and one gesture geometry
//  serve both the watercolor module and the brush Move surface.
//  The watercolor module aliases these signals by identity so
//  its existing consumers can never diverge from the shared
//  state.
//
//  The keyboard consume law: Delete is consumed once a registered
//  port reports active AND the selection is non-empty — the whole
//  set goes to the port in ONE batch call. '<' / '>' stay
//  single-stroke: a multi-selection consumes the key but never
//  steps anything.
// ============================================================

import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { effect } from '@preact/signals';
import {
  aquarelleSelectMode,
  aquarelleSelectedStrokeMutationId,
  aquarelleStrokeDrag,
} from './aquarelleStrokeSelection';
import {
  clearScriptStrokeDrag,
  clearScriptStrokeLasso,
  clearScriptStrokeSelection,
  clearScriptStrokeTransform,
  commitScriptStrokeLassoSelection,
  deleteSelectedScriptStroke,
  draftMode,
  draftPixelsDirty,
  frozenCacheVisible,
  hitsScriptStroke,
  runWireframeOffTransition,
  scriptSelectedStrokeId,
  scriptSelectedStrokeIds,
  scriptSelectMode,
  scriptStrokeBoundsPx,
  scriptStrokeDrag,
  scriptStrokeLasso,
  scriptStrokeTransform,
  selectScriptStroke,
  selectScriptStrokeAt,
  setDraftMode,
  setDraftPixelsDirty,
  setFrozenCacheVisible,
  setScriptSelectMode,
  setScriptStrokeDrag,
  setScriptStrokeEditionPort,
  setScriptStrokeEditionPorts,
  setScriptStrokeLasso,
  setScriptStrokeSelection,
  setScriptStrokeTransform,
  setStrokeSizePreview,
  setWireframeMode,
  strokeSizePreview,
  toggleScriptStrokeSelection,
  type CanvasPoint,
  type ScriptStrokeEditionPort,
  type SelectableScriptStroke,
  wireframeMode,
} from './scriptStrokeEdition';
import type { ScriptStrokeTransform } from './scriptStrokeTransform';

const SIZE = { width: 400, height: 200 };

function point(x: number, y: number): CanvasPoint {
  return { x, y };
}

interface PortCalls {
  deleted: number[][];
  transformed: Array<{ ids: number[]; transform: ScriptStrokeTransform }>;
  stepped: Array<{ id: number; direction: 'back' | 'forward' }>;
}

function fakePort(options: {
  active?: boolean;
  calls: PortCalls;
}): ScriptStrokeEditionPort {
  return {
    isActive: () => options.active ?? true,
    listStrokes: (): SelectableScriptStroke[] => [],
    hitTestStroke: () => null,
    deleteStrokes: (ids) => {
      options.calls.deleted.push([...ids]);
    },
    moveStrokes: () => {},
    transformStrokes: (ids, transform) => {
      options.calls.transformed.push({ ids: [...ids], transform });
    },
    stepStroke: (id, direction) => {
      options.calls.stepped.push({ id, direction });
    },
  };
}

function calls(): PortCalls {
  return { deleted: [], transformed: [], stepped: [] };
}

function selected(): number[] {
  return [...scriptSelectedStrokeIds.value].sort((a, b) => a - b);
}

afterEach(() => {
  setScriptStrokeEditionPort(null);
  setScriptStrokeEditionPorts(null);
  clearScriptStrokeSelection();
  clearScriptStrokeTransform();
  clearScriptStrokeLasso();
  setScriptSelectMode(false);
  // 61-18: the wireframe latch must clear BEFORE the Draft reset — while it is
  // on, the leave guard makes that reset a silent no-op.
  setWireframeMode(false);
  // 261101-o2m: the Draft session signals are module-level too — clear the
  // invariant FIRST (the leave guard would refuse the mode reset otherwise).
  setDraftPixelsDirty(false);
  setDraftMode(false);
  setFrozenCacheVisible(true);
});

describe('scriptStrokeEdition — shared signals', () => {
  it('aliases the watercolor signals by identity', () => {
    expect(aquarelleSelectMode).toBe(scriptSelectMode);
    expect(aquarelleSelectedStrokeMutationId).toBe(scriptSelectedStrokeId);
    expect(aquarelleStrokeDrag).toBe(scriptStrokeDrag);
  });

  it('is compare-then-write on the select mode', () => {
    let runs = 0;
    const dispose = effect(() => {
      void scriptSelectMode.value;
      runs += 1;
    });
    try {
      const before = runs;
      setScriptSelectMode(true);
      setScriptSelectMode(true);
      expect(runs).toBe(before + 1);
      setScriptSelectMode(false);
      setScriptSelectMode(false);
      expect(runs).toBe(before + 2);
    } finally {
      dispose();
    }
  });

  it('is compare-then-write on the stroke-size preview and survives the select-mode teardown', () => {
    // 261101-mvg: a session VIEW preference — the select-mode exit clears the
    // selection/drag/transform but must never touch it.
    setStrokeSizePreview(false);
    let runs = 0;
    const dispose = effect(() => {
      void strokeSizePreview.value;
      runs += 1;
    });
    try {
      expect(strokeSizePreview.value).toBe(false);
      const before = runs;
      setStrokeSizePreview(true);
      expect(strokeSizePreview.value).toBe(true);
      expect(runs).toBe(before + 1);
      // A repeated write of the SAME value notifies nobody.
      setStrokeSizePreview(true);
      expect(runs).toBe(before + 1);

      setScriptSelectMode(true);
      setScriptSelectMode(false);
      expect(strokeSizePreview.value).toBe(true);
      expect(runs).toBe(before + 1);
    } finally {
      dispose();
      setStrokeSizePreview(false);
    }
  });

  it('is compare-then-write on the drag over every field', () => {
    let runs = 0;
    const dispose = effect(() => {
      void scriptStrokeDrag.value;
      runs += 1;
    });
    try {
      const before = runs;
      setScriptStrokeDrag({ mutationIds: [3], dxPx: 2, dyPx: 4 });
      setScriptStrokeDrag({ mutationIds: [3], dxPx: 2, dyPx: 4 });
      expect(runs).toBe(before + 1);
      setScriptStrokeDrag({ mutationIds: [3, 7], dxPx: 2, dyPx: 4 });
      setScriptStrokeDrag({ mutationIds: [3, 7], dxPx: 2, dyPx: 5 });
      setScriptStrokeDrag({ mutationIds: [3], dxPx: 2, dyPx: 5 });
      expect(runs).toBe(before + 4);
      // A stale clear (no drag armed) is a no-op.
      clearScriptStrokeDrag();
      clearScriptStrokeDrag();
      expect(runs).toBe(before + 5);
    } finally {
      dispose();
    }
  });

  it('turning select mode off clears the selection, the drag and the transform preview', () => {
    setScriptSelectMode(true);
    selectScriptStroke(11);
    setScriptStrokeDrag({ mutationIds: [11], dxPx: 5, dyPx: 6 });
    setScriptStrokeTransform({
      ids: [11],
      kind: 'rotate',
      centerX: 10,
      centerY: 20,
      anchorX: 10,
      anchorY: 20,
      angleRad: 0.4,
      scaleX: 1,
      scaleY: 1,
    });

    setScriptSelectMode(false);

    expect(scriptSelectedStrokeIds.value.size).toBe(0);
    expect(scriptSelectedStrokeId.value).toBeNull();
    expect(scriptStrokeDrag.value).toBeNull();
    expect(scriptStrokeTransform.value).toBeNull();
  });

  it('is compare-then-write on the transform preview over every field', () => {
    let runs = 0;
    const dispose = effect(() => {
      void scriptStrokeTransform.value;
      runs += 1;
    });
    const preview = {
      ids: [3, 7],
      kind: 'rotate' as const,
      centerX: 10,
      centerY: 20,
      anchorX: 10,
      anchorY: 20,
      angleRad: 0.4,
      scaleX: 1,
      scaleY: 1,
    };
    try {
      const before = runs;
      setScriptStrokeTransform(preview);
      // A different array carrying THE SAME values is not a change.
      setScriptStrokeTransform({ ...preview, ids: [3, 7] });
      expect(runs).toBe(before + 1);
      // The id list is compared member by member.
      setScriptStrokeTransform({ ...preview, ids: [3] });
      expect(runs).toBe(before + 2);
      setScriptStrokeTransform({ ...preview, ids: [3], angleRad: 0.5 });
      setScriptStrokeTransform({ ...preview, ids: [3], angleRad: 0.5, scaleX: 1.2 });
      setScriptStrokeTransform({
        ...preview, ids: [3], angleRad: 0.5, scaleX: 1.2, centerX: 11,
      });
      expect(runs).toBe(before + 5);
      // A stale clear is a no-op.
      clearScriptStrokeTransform();
      clearScriptStrokeTransform();
      expect(runs).toBe(before + 6);
    } finally {
      dispose();
    }
  });
});

describe('scriptStrokeEdition — selection set law', () => {
  it('plain select replaces, toggle flips, any iterable is accepted, clear empties', () => {
    selectScriptStroke(7);
    expect(selected()).toEqual([7]);
    selectScriptStroke(9);
    expect(selected()).toEqual([9]);

    toggleScriptStrokeSelection(7);
    expect(selected()).toEqual([7, 9]);
    toggleScriptStrokeSelection(7);
    expect(selected()).toEqual([9]);

    setScriptStrokeSelection(new Set([7, 9]));
    expect(selected()).toEqual([7, 9]);
    setScriptStrokeSelection([9]);
    expect(selected()).toEqual([9]);

    clearScriptStrokeSelection();
    expect(scriptSelectedStrokeIds.value.size).toBe(0);
  });

  it('is compare-then-write: one notification per effective membership change', () => {
    let runs = 0;
    const dispose = effect(() => {
      void scriptSelectedStrokeIds.value;
      runs += 1;
    });
    try {
      const before = runs;
      selectScriptStroke(7);
      selectScriptStroke(7);
      expect(runs).toBe(before + 1);
      toggleScriptStrokeSelection(7);
      expect(runs).toBe(before + 2);
      toggleScriptStrokeSelection(7);
      expect(runs).toBe(before + 3);
      // Identical membership: no new Set, no notification.
      setScriptStrokeSelection([7]);
      expect(runs).toBe(before + 3);
      clearScriptStrokeSelection();
      clearScriptStrokeSelection();
      expect(runs).toBe(before + 4);
    } finally {
      dispose();
    }
  });

  it('the single-id computed alias notifies exactly when its value changes', () => {
    let runs = 0;
    const dispose = effect(() => {
      void scriptSelectedStrokeId.value;
      runs += 1;
    });
    try {
      const before = runs;
      selectScriptStroke(7);
      expect(scriptSelectedStrokeId.value).toBe(7);
      expect(runs).toBe(before + 1);
      // {7} -> {7,9}: the singleton value becomes null.
      toggleScriptStrokeSelection(9);
      expect(scriptSelectedStrokeId.value).toBeNull();
      expect(runs).toBe(before + 2);
      // {7,9} -> {7}: back to the singleton.
      toggleScriptStrokeSelection(9);
      expect(scriptSelectedStrokeId.value).toBe(7);
      expect(runs).toBe(before + 3);
      // {7} -> {}: null.
      toggleScriptStrokeSelection(7);
      expect(scriptSelectedStrokeId.value).toBeNull();
      expect(runs).toBe(before + 4);
      // null -> null with a different multi-set: no notification.
      setScriptStrokeSelection([7, 9]);
      expect(scriptSelectedStrokeId.value).toBeNull();
      expect(runs).toBe(before + 4);
    } finally {
      dispose();
    }
  });
});

// 261130-lxs: the Studio lasso's shared seam. The loop preview is the drag
// signal's shape (compare-then-write, read ONLY by the overlay leaf); the
// commit is the shipped selection-set law behind ONE write.
describe('scriptStrokeEdition — lasso preview signal', () => {
  it('starts null and is compare-then-write on the point list', () => {
    expect(scriptStrokeLasso.value).toBeNull();
    // Seed the preview, THEN subscribe: the identical-write law starts here.
    setScriptStrokeLasso([point(0, 0), point(10, 10)]);
    let runs = 0;
    const dispose = effect(() => {
      void scriptStrokeLasso.value;
      runs += 1;
    });
    try {
      const before = runs;
      // 1000 identical writes (fresh arrays, same values) notify zero times.
      for (let index = 0; index < 1000; index += 1) {
        setScriptStrokeLasso([point(0, 0), point(10, 10)]);
      }
      expect(runs).toBe(before);
      // A changed point is a change.
      setScriptStrokeLasso([point(0, 0), point(11, 10)]);
      expect(runs).toBe(before + 1);
      setScriptStrokeLasso([point(0, 0), point(11, 10)]);
      expect(runs).toBe(before + 1);
      // Idempotent clear.
      clearScriptStrokeLasso();
      clearScriptStrokeLasso();
      expect(scriptStrokeLasso.value).toBeNull();
      expect(runs).toBe(before + 2);
    } finally {
      dispose();
    }
  });

  it('copies on write — the signal never aliases the caller array', () => {
    const live = [point(0, 0), point(10, 10), point(20, 5)];
    setScriptStrokeLasso(live);
    live[0]!.x = 999;
    expect(scriptStrokeLasso.value).toEqual([point(0, 0), point(10, 10), point(20, 5)]);
    setScriptStrokeLasso(null);
    expect(scriptStrokeLasso.value).toBeNull();
  });

  it('leaving select mode clears the loop preview; a repeated OFF notifies nobody', () => {
    setScriptSelectMode(true);
    setScriptStrokeLasso([point(0, 0), point(10, 0), point(10, 10)]);
    setScriptSelectMode(false);
    expect(scriptStrokeLasso.value).toBeNull();

    let runs = 0;
    const dispose = effect(() => {
      void scriptStrokeLasso.value;
      runs += 1;
    });
    try {
      const before = runs;
      setScriptSelectMode(false);
      setScriptSelectMode(false);
      expect(runs).toBe(before);
      expect(scriptStrokeLasso.value).toBeNull();
    } finally {
      dispose();
    }
  });
});

describe('scriptStrokeEdition — lasso selection commit', () => {
  it('replace sets exactly the finite deduped ids and an empty list clears', () => {
    setScriptStrokeSelection([3, 5, 7]);
    commitScriptStrokeLassoSelection([9, 9, Number.NaN, 11], 'replace');
    expect(selected()).toEqual([9, 11]);
    commitScriptStrokeLassoSelection([], 'replace');
    expect(scriptSelectedStrokeIds.value.size).toBe(0);
  });

  it('add unions and toggle flips each enclosed id exactly once', () => {
    setScriptStrokeSelection([7]);
    // The duplicate 9 is deduped by the union.
    commitScriptStrokeLassoSelection([7, 9, 9], 'add');
    expect(selected()).toEqual([7, 9]);
    // Toggle: the enclosed 9 was selected => it drops out; 11 joins; the
    // un-enclosed 7 is untouched (the shipped Cmd/Ctrl click law, batched).
    commitScriptStrokeLassoSelection([9, 11], 'toggle');
    expect(selected()).toEqual([7, 11]);
  });

  it('is compare-then-write: an unchanged result never notifies, a real change notifies exactly ONCE per commit', () => {
    let runs = 0;
    const dispose = effect(() => {
      void scriptSelectedStrokeIds.value;
      runs += 1;
    });
    try {
      const before = runs;
      commitScriptStrokeLassoSelection([7, 9], 'replace');
      expect(runs).toBe(before + 1);
      // Equal membership in a different order: no notification.
      commitScriptStrokeLassoSelection([9, 7], 'replace');
      expect(runs).toBe(before + 1);
      // A multi-id toggle is ONE write.
      commitScriptStrokeLassoSelection([7, 11], 'toggle');
      expect(runs).toBe(before + 2);
      // An additive commit that changes nothing notifies nobody.
      commitScriptStrokeLassoSelection([], 'add');
      expect(runs).toBe(before + 2);
    } finally {
      dispose();
    }
  });

  it('the port accepts an optional lassoSelect member (fakePort compiles unchanged)', () => {
    const port: ScriptStrokeEditionPort = {
      ...fakePort({ calls: calls() }),
      lassoSelect: (loopPx, playFrame, size) => {
        expect(loopPx).toEqual([point(0, 0), point(1, 0), point(1, 1)]);
        expect(playFrame).toBe(3);
        expect(size).toEqual(SIZE);
        return [42];
      },
    };
    expect(
      port.lassoSelect?.([point(0, 0), point(1, 0), point(1, 1)], 3, SIZE),
    ).toEqual([42]);
  });
});

// 261101-o2m: the Move/Edit Draft mode is a SESSION view preference plus its
// correctness invariant. Draft ON suspends only the watercolor re-render; the
// dirty flag says the pixels now lag the script, and the setter refuses to
// leave Draft while it is set (the settle is the only exit).
describe('scriptStrokeEdition — Draft mode session law', () => {
  it('is compare-then-write on the Draft mode and starts OFF', () => {
    expect(draftMode.value).toBe(false);
    let runs = 0;
    const dispose = effect(() => {
      void draftMode.value;
      runs += 1;
    });
    try {
      const before = runs;
      setDraftMode(true);
      expect(draftMode.value).toBe(true);
      expect(runs).toBe(before + 1);
      // A repeated write of the SAME value notifies nobody (rule 3).
      setDraftMode(true);
      expect(runs).toBe(before + 1);
      setDraftMode(false);
      expect(runs).toBe(before + 2);
    } finally {
      dispose();
    }
  });

  it('is compare-then-write on the pixels-dirty invariant', () => {
    expect(draftPixelsDirty.value).toBe(false);
    let runs = 0;
    const dispose = effect(() => {
      void draftPixelsDirty.value;
      runs += 1;
    });
    try {
      const before = runs;
      setDraftPixelsDirty(true);
      expect(draftPixelsDirty.value).toBe(true);
      expect(runs).toBe(before + 1);
      setDraftPixelsDirty(true);
      expect(runs).toBe(before + 1);
      setDraftPixelsDirty(false);
      expect(runs).toBe(before + 2);
    } finally {
      dispose();
    }
  });

  it('refuses to leave Draft while the pixels are dirty', () => {
    setDraftMode(true);
    setDraftPixelsDirty(true);
    let runs = 0;
    const dispose = effect(() => {
      void draftMode.value;
      runs += 1;
    });
    try {
      const before = runs;
      // The leave guard: a silent no-op — no write, no notification.
      setDraftMode(false);
      expect(draftMode.value).toBe(true);
      expect(runs).toBe(before);

      // The settle's exact order: clear the invariant, THEN leave Draft.
      setDraftPixelsDirty(false);
      setDraftMode(false);
      expect(draftMode.value).toBe(false);
      expect(runs).toBe(before + 1);
    } finally {
      dispose();
    }
  });

  it('drives the cache eye as !Draft and the stroke-size preview as Draft on every genuine transition', () => {
    // 2026-11-30 (artist): supersedes D-08 — Draft OWNS both view
    // preferences. Draft ON hides the committed sheet (so the draft edits read
    // on their own) and turns Preview stroke ON; Draft OFF shows the sheet and
    // turns Preview stroke OFF.
    setFrozenCacheVisible(true);
    setStrokeSizePreview(false);
    setDraftMode(true);
    expect(draftMode.value).toBe(true);
    expect(strokeSizePreview.value).toBe(true);
    expect(frozenCacheVisible.value).toBe(false);

    // Forcing happens ONCE per transition: both controls stay clickable.
    setStrokeSizePreview(false);
    setFrozenCacheVisible(true);
    expect(strokeSizePreview.value).toBe(false);
    expect(frozenCacheVisible.value).toBe(true);

    // A repeated same-value write is not a transition: it forces nothing.
    setDraftMode(true);
    expect(strokeSizePreview.value).toBe(false);
    expect(frozenCacheVisible.value).toBe(true);

    // A genuine leave shows the sheet again and turns Preview off.
    setDraftMode(false);
    expect(draftMode.value).toBe(false);
    expect(strokeSizePreview.value).toBe(false);
    expect(frozenCacheVisible.value).toBe(true);
  });

  it('never blocks entering Draft on a dirty flag and never forces on a refused leave', () => {
    setFrozenCacheVisible(true);
    setDraftPixelsDirty(true);
    setDraftMode(true);
    expect(draftMode.value).toBe(true);
    expect(frozenCacheVisible.value).toBe(false);

    // Manual changes win until a genuine transition.
    setStrokeSizePreview(false);
    setFrozenCacheVisible(true);
    // The leave guard refuses: no transition, so neither control is forced.
    setDraftMode(false);
    expect(draftMode.value).toBe(true);
    expect(strokeSizePreview.value).toBe(false);
    expect(frozenCacheVisible.value).toBe(true);

    // The settle's exact order: clear the invariant, THEN leave Draft.
    setDraftPixelsDirty(false);
    setDraftMode(false);
    expect(draftMode.value).toBe(false);
    expect(strokeSizePreview.value).toBe(false);
    expect(frozenCacheVisible.value).toBe(true);
  });

  it('survives the generic select-mode teardown (the reset lives at the aquarelle choke point)', () => {
    setDraftMode(true);
    setScriptSelectMode(true);
    setScriptSelectMode(false);
    expect(draftMode.value).toBe(true);
  });
});

// 61-18 (D-16): the wireframe view GENERALISES Draft — it is never a second
// engine-suppression path. While the latch is on, Draft can never leave (the
// capture gate must stay closed), and the OFF transition still clears the
// latch FIRST so the settle it hands to the Studio can leave Draft in one pass.
describe('scriptStrokeEdition — wireframe holds Draft (61-18)', () => {
  it('refuses to leave Draft while the wireframe view is on', () => {
    setWireframeMode(true);
    expect(wireframeMode.value).toBe(true);
    expect(draftMode.value).toBe(true);

    let runs = 0;
    const dispose = effect(() => {
      void draftMode.value;
      runs += 1;
    });
    try {
      const before = runs;
      // The leave guard: a silent no-op — no write, no notification, and the
      // latch still holds the capture gate closed.
      setDraftMode(false);
      expect(draftMode.value).toBe(true);
      expect(wireframeMode.value).toBe(true);
      expect(runs).toBe(before);
    } finally {
      dispose();
    }
  });

  it('never refuses the ON edge while the wireframe view is on', () => {
    setWireframeMode(true);
    // Force the raw signal OFF behind the setter to prove the ON edge re-enters.
    draftMode.value = false;
    let runs = 0;
    const dispose = effect(() => {
      void draftMode.value;
      runs += 1;
    });
    try {
      const before = runs;
      setDraftMode(true);
      expect(draftMode.value).toBe(true);
      expect(runs).toBe(before + 1);
    } finally {
      dispose();
    }
  });

  it('clears the wireframe latch before the OFF settle runs, so the settle can leave Draft', async () => {
    setWireframeMode(true);
    const latchAtSettle: boolean[] = [];
    const settled = await runWireframeOffTransition(async () => {
      latchAtSettle.push(wireframeMode.value);
      // The settle's real order (clear the invariant, then leave Draft) must
      // be able to complete — the latch was already cleared before this ran.
      setDraftPixelsDirty(false);
      setDraftMode(false);
      return true;
    });
    expect(settled).toBe(true);
    expect(latchAtSettle).toEqual([false]);
  });

  it('completes the OFF transition with the latch and Draft both off', async () => {
    setWireframeMode(true);
    setDraftPixelsDirty(true);
    const settled = await runWireframeOffTransition(async () => {
      setDraftPixelsDirty(false);
      setDraftMode(false);
      return true;
    });
    expect(settled).toBe(true);
    expect(wireframeMode.value).toBe(false);
    expect(draftMode.value).toBe(false);
    expect(draftPixelsDirty.value).toBe(false);
  });

  it('ships the settle refusal as one fixed, non-interpolated string', () => {
    const source = readFileSync(resolve(__dirname, './scriptStrokeEdition.ts'), 'utf8');
    const DECLARATION =
      "export const WIREFRAME_SETTLE_REFUSED_MESSAGE = 'Draft recompute refused — wireframe is on. Turn wireframe off to re-render.';";
    expect(source).toContain(DECLARATION);
    // One declaration, one fixed single-quoted string: no template literal and
    // no interpolation anywhere in the constant's declaration.
    expect(source.split('export const WIREFRAME_SETTLE_REFUSED_MESSAGE =').length - 1).toBe(1);
  });
});

// 61-27 (IN-02): the busy-settle refusal. The physical-lock / applying /
// mutation-locked / script-edit-in-flight gate used to resolve false with no
// message, so a track switch aborted silently. This line is the ONE reason the
// busy branch publishes — fixed, never interpolated, like its wireframe sibling.
describe('61-27 IN-02 — the busy settle refusal copy', () => {
  it('ships the busy refusal as one fixed, non-interpolated string', () => {
    const source = readFileSync(resolve(__dirname, './scriptStrokeEdition.ts'), 'utf8');
    const DECLARATION =
      "export const DRAFT_SETTLE_BUSY_MESSAGE = 'Another edit is settling — try again.';";
    expect(source).toContain(DECLARATION);
    // One declaration, one fixed single-quoted string: no template literal and
    // no interpolation anywhere in the constant's declaration.
    expect(source.split('export const DRAFT_SETTLE_BUSY_MESSAGE =').length - 1).toBe(1);
  });
});

// 261101-o2m (D-02): the cache eye is a DISPLAY-ONLY session preference. It
// hides the committed sheet; it never gates a commit, a capture, a save or an
// export, and it is independent of every other session view preference.
describe('scriptStrokeEdition — cache eye session law', () => {
  it('starts visible and is compare-then-write both ways', () => {
    expect(frozenCacheVisible.value).toBe(true);
    let runs = 0;
    const dispose = effect(() => {
      void frozenCacheVisible.value;
      runs += 1;
    });
    try {
      const before = runs;
      // A repeated write of the SAME value notifies nobody (rule 3).
      setFrozenCacheVisible(true);
      expect(runs).toBe(before);
      setFrozenCacheVisible(false);
      expect(frozenCacheVisible.value).toBe(false);
      expect(runs).toBe(before + 1);
      setFrozenCacheVisible(false);
      expect(runs).toBe(before + 1);
      setFrozenCacheVisible(true);
      expect(frozenCacheVisible.value).toBe(true);
      expect(runs).toBe(before + 2);
    } finally {
      dispose();
    }
  });

  it('is driven by a genuine Draft transition and left alone otherwise', () => {
    // 2026-11-30 (artist): Draft ON hides the committed sheet; Draft OFF shows
    // it. The other session setters never touch the eye; a REFUSED Draft
    // leave writes nothing, so it forces nothing either.
    setFrozenCacheVisible(true);
    setStrokeSizePreview(false);
    expect(frozenCacheVisible.value).toBe(true);
    setScriptSelectMode(true);
    setScriptSelectMode(false);
    expect(frozenCacheVisible.value).toBe(true);

    setDraftPixelsDirty(true);
    setDraftMode(true);
    expect(draftMode.value).toBe(true);
    expect(strokeSizePreview.value).toBe(true);
    expect(frozenCacheVisible.value).toBe(false);

    // Manual changes stay clickable under Draft...
    setFrozenCacheVisible(true);
    // ...and a repeated same-value ON is not a transition: it forces nothing.
    setDraftMode(true);
    expect(frozenCacheVisible.value).toBe(true);

    // The leave is refused while dirty: no transition, no forcing.
    setDraftMode(false);
    expect(draftMode.value).toBe(true);
    expect(frozenCacheVisible.value).toBe(true);

    // The settle's route leaves Draft: Preview off, sheet visible.
    setDraftPixelsDirty(false);
    setDraftMode(false);
    expect(strokeSizePreview.value).toBe(false);
    expect(frozenCacheVisible.value).toBe(true);
  });
});

describe('scriptStrokeEdition — shared geometry', () => {
  it('hits a segment within the radius and misses outside it', () => {
    const segment = [point(0, 0), point(100, 0)];
    expect(hitsScriptStroke(point(50, 5), segment, 6)).toBe(true);
    expect(hitsScriptStroke(point(50, 7), segment, 6)).toBe(false);
    // Clamped to the segment ends: beyond (100,0) the distance grows.
    expect(hitsScriptStroke(point(103, 0), segment, 6)).toBe(true);
    expect(hitsScriptStroke(point(107, 0), segment, 6)).toBe(false);
  });

  it('hits a single point within the radius', () => {
    const single = [point(20, 30)];
    expect(hitsScriptStroke(point(23, 34), single, 6)).toBe(true);
    expect(hitsScriptStroke(point(30, 30), single, 6)).toBe(false);
  });

  it('never hits an empty polyline', () => {
    expect(hitsScriptStroke(point(0, 0), [], 6)).toBe(false);
  });

  it('pads bounds by max(6, size / 2)', () => {
    const points = [point(100, 100), point(200, 150)];
    expect(scriptStrokeBoundsPx(points, 20)).toEqual({
      x: 90,
      y: 90,
      width: 120,
      height: 70,
    });
    expect(scriptStrokeBoundsPx(points, 4)).toEqual({
      x: 94,
      y: 94,
      width: 112,
      height: 62,
    });
    expect(scriptStrokeBoundsPx([], 20)).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });
});

describe('scriptStrokeEdition — keyboard consume law', () => {
  it('deleteSelectedScriptStroke refuses with no port, an inactive port, or no selection', () => {
    expect(deleteSelectedScriptStroke()).toBe(false);

    const inactive = calls();
    setScriptStrokeEditionPort(fakePort({ active: false, calls: inactive }));
    selectScriptStroke(5);
    expect(deleteSelectedScriptStroke()).toBe(false);
    expect(inactive.deleted).toEqual([]);

    const active = calls();
    setScriptStrokeEditionPort(fakePort({ active: true, calls: active }));
    clearScriptStrokeSelection();
    expect(deleteSelectedScriptStroke()).toBe(false);
    expect(active.deleted).toEqual([]);
  });

  it('deleteSelectedScriptStroke passes the WHOLE selection in one batch call', () => {
    const portCalls = calls();
    setScriptStrokeEditionPort(fakePort({ calls: portCalls }));
    setScriptStrokeSelection([7, 9]);

    expect(deleteSelectedScriptStroke()).toBe(true);
    expect(portCalls.deleted).toEqual([[7, 9]]);
    // Consumed even if the port's own operation refused internally.
    expect(deleteSelectedScriptStroke()).toBe(true);
    expect(portCalls.deleted).toEqual([[7, 9], [7, 9]]);
  });

  it('resolves the ACTIVE module port when both are registered', () => {
    const watercolorCalls = calls();
    const brushCalls = calls();
    setScriptStrokeEditionPorts({
      watercolor: fakePort({ active: false, calls: watercolorCalls }),
      brush: fakePort({ active: true, calls: brushCalls }),
    });
    setScriptStrokeSelection([7]);

    expect(deleteSelectedScriptStroke()).toBe(true);
    expect(brushCalls.deleted).toEqual([[7]]);
    expect(watercolorCalls.deleted).toEqual([]);

    // Neither surface active: the key is not consumed.
    setScriptStrokeEditionPorts({
      watercolor: fakePort({ active: false, calls: watercolorCalls }),
      brush: fakePort({ active: false, calls: brushCalls }),
    });
    expect(deleteSelectedScriptStroke()).toBe(false);

    // Both reporting active (defensive): watercolor is the deterministic winner.
    setScriptStrokeEditionPorts({
      watercolor: fakePort({ active: true, calls: watercolorCalls }),
      brush: fakePort({ active: true, calls: brushCalls }),
    });
    expect(deleteSelectedScriptStroke()).toBe(true);
    expect(watercolorCalls.deleted).toEqual([[7]]);
    expect(brushCalls.deleted).toEqual([[7]]);
  });
});

describe('scriptStrokeEdition — selectScriptStrokeAt modifiers', () => {
  it('replaces on a plain hit, toggles on an additive hit, and keeps on additive-empty', () => {
    let hit: number | null = 42;
    const port: ScriptStrokeEditionPort = {
      ...fakePort({ calls: calls() }),
      hitTestStroke: () => hit,
    };

    selectScriptStroke(7);
    expect(selectScriptStrokeAt(point(1, 1), 3, SIZE, port)).toBe(42);
    expect(selected()).toEqual([42]);

    hit = 9;
    expect(selectScriptStrokeAt(point(1, 1), 3, SIZE, port, true)).toBe(9);
    expect(selected()).toEqual([9, 42]);
    // Additive on an already-selected stroke toggles it off.
    expect(selectScriptStrokeAt(point(1, 1), 3, SIZE, port, true)).toBe(9);
    expect(selected()).toEqual([42]);

    // Plain-empty clears; additive-empty keeps.
    hit = null;
    expect(selectScriptStrokeAt(point(1, 1), 3, SIZE, port)).toBeNull();
    expect(selected()).toEqual([]);

    selectScriptStroke(7);
    expect(selectScriptStrokeAt(point(1, 1), 3, SIZE, port, true)).toBeNull();
    expect(selected()).toEqual([7]);
  });

  it('hit-tests through the port with the exact point, frame and size', () => {
    const port: ScriptStrokeEditionPort = {
      ...fakePort({ calls: calls() }),
      hitTestStroke: (pointPx, playFrame, size) => {
        expect(pointPx).toEqual(point(10, 20));
        expect(playFrame).toBe(3);
        expect(size).toEqual(SIZE);
        return 42;
      },
    };
    expect(selectScriptStrokeAt(point(10, 20), 3, SIZE, port)).toBe(42);
    expect(scriptSelectedStrokeId.value).toBe(42);
  });
});
