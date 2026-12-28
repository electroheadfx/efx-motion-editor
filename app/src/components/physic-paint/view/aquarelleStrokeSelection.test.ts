// ============================================================
//  261022-pim Task 1 — watercolor stroke select mode.
//
//  Pure-module contract for the selectable recorded strokes:
//  UV → canvas pixel mapping through the ONE bridge, radius
//  hit-testing (newest wins), frame scope, deleted exclusion,
//  inflated bounds, and compare-then-write select mode.
//  No DOM, no Preact components.
// ============================================================

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { effect } from '@preact/signals';
import { hashMutationId, mixStrokeSeed } from '@efxlab/efx-paint-host';
import {
  NEUTRAL_TOOL_OVERRIDES,
  type AquarelleToolOverrides,
} from '@efxlab/efx-watercolor/brushes';
import {
  PAINT_SEED_SALT_PARAM,
  isAquarelleDryEvent,
  isAquarellePhotoEvent,
  paintSeedSaltOf,
  sampleVectorPath,
  type AquarelleAnchor,
  type AquarellePayloadEvent,
  type AquarellePoint,
  type AquarelleStroke,
} from '@efxlab/efx-watercolor/payload';
import { buildBrushForStroke, toEngineParams } from '@efxlab/efx-watercolor';
import { liftEngineSize, liftRadiusDoc } from '../roto/aquarelleLiftErase';
import {
  projectVectorPath,
  resampleVectorPaintPoints,
  vectorSpinePressures,
} from './vectorPathHandles';
import {
  aquarelleSolidTuning,
  aquarelleStrokesRevision,
  bumpAquarellePaintSeedSalts,
  bumpAquarellePaintSeedSaltsForFrame,
  bumpAquarelleStrokesRevision,
  clearAquarelleStrokeDeletion,
  deleteAquarelleStrokesFromScript,
  emitAquarelleDry,
  getAquarelleEventsForFrame,
  getRecordedAquarellePayloadTimeline,
  getRecordedAquarelleStroke,
  hasAquarelleScriptForFrame,
  isAquarelleStrokeDeleted,
  markAquarelleStrokeDeleted,
  recordAquarelleStroke,
  sendAquarelleStrokeBackwardInScript,
  setAquarelleSolidTuning,
  updateAquarelleStrokesHiddenInScript,
  updateAquarelleStrokesInScript,
} from './aquarelleRecordState';
import {
  AQUARELLE_STROKE_FILTER_DEFAULT,
  type AquarelleSelectionEditPort,
  aquarelleScriptStrokeEditionPort,
  aquarelleSelectMode,
  aquarelleSelectedStrokeMutationIds,
  aquarelleSelectionEditActive,
  aquarelleStrokeBoundsPx,
  aquarelleStrokePointsPx,
  aquarelleStrokeColorFilter,
  aquarelleStrokeSettingsDismissed,
  aquarelleStrokeTipFilter,
  aquarelleStrokeToolFilter,
  aquarelleStrokesOnFrame,
  aquarelleStrokeTypeFilter,
  beginAquarelleAppearanceEdit,
  beginAquarelleCurveModeEdit,
  beginAquarelleDeleteEdit,
  beginAquarelleMoveEdit,
  beginAquarellePaintSeedRerollEdit,
  beginAquarellePlaceEdit,
  beginAquarelleReorderEdit,
  beginAquarelleScriptPasteEdit,
  beginAquarelleStrokeUndoEdit,
  beginAquarelleTransformEdit,
  beginAquarelleVisibilityEdit,
  cloneAquarelleStrokeForDuplicate,
  commitAquarelleSelectionAppearance,
  cycleAquarelleStrokeTypeFilter,
  hitTestAquarelleStroke,
  lassoSelectAquarelleStrokes,
  listAquarelleStrokeSelectionIds,
  listSelectableAquarelleStrokes,
  matchesAquarelleStrokeFilter,
  readAquarelleStrokeAppearance,
  reanchorAquarelleEditFromLiveContent,
  reanchorAquarelleEditRevision,
  resetAquarelleStrokeFineFilters,
  resolveAquarelleStrokeBandPx,
  restoreAquarelleEditSnapshot,
  restoreAquarelleSnapshotRaw,
  rollbackAquarelleScriptPasteEdit,
  selectAquarelleStroke,
  type SelectableAquarelleStroke,
  setAquarelleScriptEditInFlight,
  setAquarelleSelectionEditPort,
  setAquarelleSelectMode,
  setAquarelleStrokeColorFilter,
  setAquarelleStrokeTipFilter,
  setAquarelleStrokeToolFilter,
  setAquarelleStrokeTypeFilter,
} from './aquarelleStrokeSelection';
import {
  MIN_STROKE_PAD_PX,
  clearScriptStrokeSelection,
  distanceToSegmentPx,
  draftMode,
  draftPixelsDirty,
  frozenCacheVisible,
  scriptSelectedStrokeIds,
  setDraftMode,
  setDraftPixelsDirty,
  setFrozenCacheVisible,
  setScriptStrokeSelection,
  setStrokeSizePreview,
  strokeSizePreview,
  type CanvasPoint,
} from './scriptStrokeEdition';
import { buildStrokeBand, paintRadiusDocFor } from './aquarelleStrokeBand';
import { resolveStrokeColorFilter, type ScriptStrokeAppearancePatch } from './strokeSettingsModel';
import {
  enterPathEdit,
  enterVectorPen,
  pathEditMutationId,
  resetForStudioOpen,
  setVectorAnchorSelection,
  vectorAnchorSelection,
  vectorPenActive,
} from './vectorPathSession';

const SHEET = { width: 400, height: 200 };

// 261031-euf: the finer list filters are module signals — reset them through
// the production choke point so no case leaks into the next one.
// 261101-mvg: the preview-stroke-size switch is a session signal too.
beforeEach(() => {
  resetAquarelleStrokeFineFilters();
  setStrokeSizePreview(false);
  // 261112-n3f UAT: the committed-sheet eye is a session signal too.
  setFrozenCacheVisible(true);
  // 261101-o2m: clear the invariant before the mode (the leave guard refuses
  // the mode reset while the pixels are dirty).
  setDraftPixelsDirty(false);
  setDraftMode(false);
});

function point(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function stroke(options: {
  points: readonly AquarellePoint[];
  playFrame: number;
  size?: number;
  timestamp?: number;
  diffusionFrames?: number;
  color?: string | null;
  brushId?: string;
  toolOverrides?: AquarelleToolOverrides;
  // 261113-fkm: an anchor-carrying fixture; omitted => the key stays absent.
  anchors?: readonly AquarelleAnchor[];
  // 261130-k7o: the recorded Cmd-held relief marker; omitted => key absent.
  smoothRelief?: true;
  // 261210-qvw: the recorded 60 Hz tick base; omitted => key absent.
  pointTicks?: readonly number[];
}): AquarelleStroke {
  return {
    tool: 'brush',
    color: options.color === undefined ? '#103c65' : options.color,
    params: { size: options.size ?? 12 },
    brushId: options.brushId ?? 'round',
    points: options.points,
    timestamp: options.timestamp ?? 0,
    ...(options.diffusionFrames !== undefined
      ? { diffusionFrames: options.diffusionFrames }
      : {}),
    ...(options.toolOverrides !== undefined
      ? { toolOverrides: options.toolOverrides }
      : {}),
    ...(options.anchors !== undefined ? { anchors: options.anchors } : {}),
    ...(options.smoothRelief === true ? { smoothRelief: true as const } : {}),
    ...(options.pointTicks !== undefined ? { pointTicks: options.pointTicks } : {}),
    playFrame: options.playFrame,
  };
}

/**
 * Distance from a point to a polyline (single point = its own distance).
 * Hoisted to file scope (261101-mvg) so both the 261029-eur ribbon pins and the
 * preview-band pins reuse it instead of keeping a private copy each.
 */
function distanceToPolyline(point: CanvasPoint, polyline: readonly CanvasPoint[]): number {
  if (polyline.length === 1) {
    return Math.hypot(point.x - polyline[0]!.x, point.y - polyline[0]!.y);
  }
  let best = Infinity;
  for (let index = 1; index < polyline.length; index += 1) {
    best = Math.min(
      best,
      distanceToSegmentPx(point.x, point.y, polyline[index - 1]!, polyline[index]!),
    );
  }
  return best;
}

type StrokeEvent = Exclude<AquarellePayloadEvent, { kind: 'dry' } | { kind: 'photo' }>;

function entryIndexOf(events: readonly AquarellePayloadEvent[], mutationId: number): number {
  return events.findIndex(
    (event) => !isAquarelleDryEvent(event) && !isAquarellePhotoEvent(event) && event.engine.mutationId === mutationId,
  );
}

function strokeEntryAt(
  events: readonly AquarellePayloadEvent[],
  mutationId: number,
): StrokeEvent {
  const index = entryIndexOf(events, mutationId);
  expect(index, `timeline entry for ${mutationId}`).toBeGreaterThanOrEqual(0);
  const event = events[index]!;
  expect(isAquarelleDryEvent(event)).toBe(false);
  return event as StrokeEvent;
}

describe('261022-pim aquarelle stroke select mode', () => {
  it('maps UV points to canvas pixels through the one bridge', () => {
    const mapped = aquarelleStrokePointsPx(
      stroke({ points: [point(0.25, 0.75)], playFrame: 201 }),
      SHEET,
    );
    // uv y is UP: 0.75 → (1 - 0.75) * 200 = 50.
    expect(mapped).toEqual([{ x: 100, y: 50 }]);
  });

  it('hits a stroke within its brush radius and misses outside it', () => {
    recordAquarelleStroke(
      9001,
      stroke({ points: [point(0, 0.5), point(1, 0.5)], playFrame: 202, size: 20 }),
    );
    // uv y=0.5 → pixel y=100; radius = max(6, 20/2) = 10.
    expect(hitTestAquarelleStroke({ x: 200, y: 108 }, 202, SHEET)).toBe(9001);
    expect(hitTestAquarelleStroke({ x: 200, y: 140 }, 202, SHEET)).toBeNull();
  });

  it('newest wins when two strokes overlap', () => {
    recordAquarelleStroke(
      9002,
      stroke({ points: [point(0.2, 0.5), point(0.8, 0.5)], playFrame: 203, size: 40 }),
    );
    recordAquarelleStroke(
      9003,
      stroke({ points: [point(0.2, 0.5), point(0.8, 0.5)], playFrame: 203, size: 40 }),
    );
    expect(hitTestAquarelleStroke({ x: 200, y: 100 }, 203, SHEET)).toBe(9003);
  });

  it('deleted strokes are not selectable', () => {
    recordAquarelleStroke(
      9004,
      stroke({ points: [point(0.5, 0.5)], playFrame: 204, size: 40 }),
    );
    markAquarelleStrokeDeleted(9004);
    expect(hitTestAquarelleStroke({ x: 200, y: 100 }, 204, SHEET)).toBeNull();
    expect(
      listSelectableAquarelleStrokes(204, SHEET).some((entry) => entry.mutationId === 9004),
    ).toBe(false);
  });

  it('strokes of another playFrame are not selectable', () => {
    recordAquarelleStroke(
      9005,
      stroke({ points: [point(0.5, 0.5)], playFrame: 205, size: 40 }),
    );
    expect(hitTestAquarelleStroke({ x: 200, y: 100 }, 206, SHEET)).toBeNull();
    expect(
      listSelectableAquarelleStrokes(206, SHEET).some((entry) => entry.mutationId === 9005),
    ).toBe(false);
    // Frame 205 still owns it.
    expect(hitTestAquarelleStroke({ x: 200, y: 100 }, 205, SHEET)).toBe(9005);
  });

  // Phase 62 (CRV-03, D-11): curve mode has exactly ONE entry — the recorded
  // SOURCE frame. The loop-occurrence mapping the store-level CRV-03 plan pins
  // is a 5-frame cycle repeated 5x placed at frame 0, so frames 5..24 are the
  // repeated occurrences of source frames 0..4. No occurrence materializes a
  // stroke row, so no occurrence frame can list a selectable stroke or report
  // a recorded script — curve mode is unreachable there by construction, not
  // by a special-case guard.
  it('lists a painted stroke only on its recorded source frame, never on an occurrence frame', () => {
    recordAquarelleStroke(
      9100,
      stroke({ points: [point(0.5, 0.5)], playFrame: 0, size: 40 }),
    );

    const sourceListing = listSelectableAquarelleStrokes(0, SHEET);
    const sourceRow = sourceListing.find((candidate) => candidate.mutationId === 9100);
    expect(sourceRow).toBeDefined();
    // uv 0.5,0.5 → canvas pixels 200,100; the listing carries serial and points.
    expect(sourceRow!.pointsPx).toEqual([{ x: 200, y: 100 }]);
    expect(sourceRow!.serial).toBeTypeOf('number');
    expect(hasAquarelleScriptForFrame(0)).toBe(true);

    for (let frame = 1; frame <= 24; frame += 1) {
      expect(
        listSelectableAquarelleStrokes(frame, SHEET),
        `frame ${frame} lists no editable occurrence row`,
      ).toEqual([]);
      expect(aquarelleStrokesOnFrame([9100], frame), `frame ${frame} owns no stroke row`).toEqual([]);
      expect(
        hasAquarelleScriptForFrame(frame),
        `frame ${frame} carries no recorded script`,
      ).toBe(false);
    }

    // The source row survives the occurrence walk (no test-order dependency).
    expect(
      listSelectableAquarelleStrokes(0, SHEET).some((entry) => entry.mutationId === 9100),
    ).toBe(true);
  });

  it('bbox is inflated by half the brush size on each side', () => {
    const mapped = aquarelleStrokePointsPx(
      stroke({
        points: [point(0.25, 0.5), point(0.5, 0.25)],
        playFrame: 207,
        size: 20,
      }),
      SHEET,
    );
    // (100,100) and (200,150); pad = max(6, 20/2) = 10.
    expect(aquarelleStrokeBoundsPx(mapped, 20)).toEqual({
      x: 90,
      y: 90,
      width: 120,
      height: 70,
    });
  });

  it('decimates long polylines to at most 96 points', () => {
    const points: AquarellePoint[] = [];
    for (let index = 0; index < 300; index += 1) {
      points.push(point(index / 299, 0.5));
    }
    recordAquarelleStroke(9006, stroke({ points, playFrame: 208, size: 12 }));
    const entry = listSelectableAquarelleStrokes(208, SHEET).find(
      (candidate) => candidate.mutationId === 9006,
    );
    expect(entry).toBeDefined();
    expect(entry!.pointsPx.length).toBe(96);
  });

  it('badges carry a stable creation id and the position from the top', () => {
    recordAquarelleStroke(9301, stroke({ points: [point(0.1, 0.5)], playFrame: 301 }));
    recordAquarelleStroke(9302, stroke({ points: [point(0.2, 0.5)], playFrame: 301 }));

    expect(listSelectableAquarelleStrokes(301, SHEET).map((entry) => (
      [entry.mutationId, entry.serial, entry.stackPosition, entry.stackTotal]
    ))).toEqual([[9301, 1, 2, 2], [9302, 2, 1, 2]]);

    // Restacking changes only the stack position — the id is creation order.
    expect(sendAquarelleStrokeBackwardInScript(9302)).toBe(true);
    expect(listSelectableAquarelleStrokes(301, SHEET).map((entry) => (
      [entry.mutationId, entry.serial, entry.stackPosition, entry.stackTotal]
    ))).toEqual([[9301, 1, 1, 2], [9302, 2, 2, 2]]);

    // Deleting #1 leaves #2 on #2 — a number is a stable handle, never reused.
    markAquarelleStrokeDeleted(9301);
    expect(listSelectableAquarelleStrokes(301, SHEET).map((entry) => (
      [entry.mutationId, entry.serial, entry.stackPosition, entry.stackTotal]
    ))).toEqual([[9302, 2, 1, 1]]);
  });

  // 261024-mz5: one gesture edits the WHOLE selection; every id is filtered
  // to the current edit frame (recorded, non-deleted) before mutating.
  it('aquarelleStrokesOnFrame keeps only recorded, non-deleted strokes of the frame', () => {
    recordAquarelleStroke(9401, stroke({ points: [point(0.1, 0.5)], playFrame: 401 }));
    recordAquarelleStroke(9402, stroke({ points: [point(0.2, 0.5)], playFrame: 402 }));
    recordAquarelleStroke(9403, stroke({ points: [point(0.3, 0.5)], playFrame: 401 }));
    markAquarelleStrokeDeleted(9403);

    expect(aquarelleStrokesOnFrame([9401, 9402, 9403, 999999], 401)).toEqual([9401]);
    expect(aquarelleStrokesOnFrame([9401, 9402], 402)).toEqual([9402]);
    expect(aquarelleStrokesOnFrame([], 401)).toEqual([]);
  });

  // Shift+A: "select all" lists the same stroke set the overlay outlines —
  // current frame, non-deleted, live filter.
  it('listAquarelleStrokeSelectionIds scopes to frame, tombstones and filter', () => {
    recordAquarelleStroke(9411, stroke({ points: [point(0.1, 0.5)], playFrame: 411 }));
    recordAquarelleStroke(9412, stroke({ points: [point(0.2, 0.5)], playFrame: 412 }));
    recordAquarelleStroke(9413, stroke({ points: [point(0.3, 0.5)], playFrame: 411 }));
    markAquarelleStrokeDeleted(9413);

    expect(listAquarelleStrokeSelectionIds(411, 'paint')).toEqual([9411]);
    expect(listAquarelleStrokeSelectionIds(411, 'all')).toEqual([9411]);
    expect(listAquarelleStrokeSelectionIds(411, 'lift')).toEqual([]);
    expect(listAquarelleStrokeSelectionIds(412, 'all')).toEqual([9412]);
    expect(listAquarelleStrokeSelectionIds(413, 'all')).toEqual([]);
  });

  it('the selected set is the shared signal by identity', () => {
    setScriptStrokeSelection([7, 9]);
    expect(aquarelleSelectedStrokeMutationIds).toBe(scriptSelectedStrokeIds);
    expect([...aquarelleSelectedStrokeMutationIds.value].sort()).toEqual([7, 9]);
    clearScriptStrokeSelection();
  });

  it('a batch delete removes the deleted ids from the selection and keeps survivors', () => {
    recordAquarelleStroke(9501, stroke({ points: [point(0.1, 0.5)], playFrame: 501 }));
    recordAquarelleStroke(9502, stroke({ points: [point(0.2, 0.5)], playFrame: 501 }));
    recordAquarelleStroke(9503, stroke({ points: [point(0.3, 0.5)], playFrame: 501 }));
    setScriptStrokeSelection([9501, 9502, 9503]);

    const editId = beginAquarelleDeleteEdit([9501, 9502]);
    expect(editId).not.toBeNull();
    expect([...scriptSelectedStrokeIds.value]).toEqual([9503]);
  });

  // 261024-mz5 Task 3: scale/rotate is ONE edit for the WHOLE selection —
  // undo restores both strokes by reference and the selection is kept.
  it('a multi-id transform edit restores both strokes on undo and keeps the selection', () => {
    recordAquarelleStroke(9601, stroke({ points: [point(0.1, 0.5)], playFrame: 601 }));
    recordAquarelleStroke(9602, stroke({ points: [point(0.2, 0.5)], playFrame: 601 }));
    const firstBefore = getRecordedAquarelleStroke(9601)!;
    const secondBefore = getRecordedAquarelleStroke(9602)!;
    setScriptStrokeSelection([9601, 9602]);

    const editId = beginAquarelleTransformEdit([9601, 9602], {
      kind: 'scale',
      centerUvX: 0.5,
      centerUvY: 0.5,
      anchorUvX: 0.5,
      anchorUvY: 0.5,
      angleRad: 0,
      scaleX: 2,
      scaleY: 2,
    });
    expect(editId).not.toBeNull();
    expect(getRecordedAquarelleStroke(9601)!.points[0]!.x).toBeCloseTo(-0.3, 12);
    // Every stroke still exists — the selection is kept.
    expect([...scriptSelectedStrokeIds.value].sort()).toEqual([9601, 9602]);

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(9601)).toBe(firstBefore);
    expect(getRecordedAquarelleStroke(9602)).toBe(secondBefore);
    expect(getRecordedAquarelleStroke(9601)!.points[0]!.x).toBe(0.1);
    clearScriptStrokeSelection();
  });

  it('setAquarelleSelectMode is compare-then-write', () => {
    let runs = 0;
    const dispose = effect(() => {
      void aquarelleSelectMode.value;
      runs += 1;
    });
    try {
      const before = runs;
      setAquarelleSelectMode(true);
      setAquarelleSelectMode(true);
      expect(runs).toBe(before + 1);
      setAquarelleSelectMode(false);
      expect(runs).toBe(before + 2);
      expect(aquarelleSelectMode.value).toBe(false);
    } finally {
      dispose();
      setAquarelleSelectMode(false);
      selectAquarelleStroke(null);
    }
  });
});

// 261101-o2m (D-07): every dialog open starts Live. The reset rides the
// genuine off -> on edge of the select-mode choke point, EXCEPT while the
// pixels are dirty — then the setter's leave guard turns the reset into a
// silent no-op (a sheet reopened after a refused exit stays Draft ON until the
// next successful settle).
describe('261101-o2m Draft reset on the select-mode edge', () => {
  it('resets Draft on a genuine off -> on entry when the pixels are clean', () => {
    setAquarelleSelectMode(false);
    setDraftMode(true);
    expect(draftMode.value).toBe(true);

    setAquarelleSelectMode(true);
    expect(aquarelleSelectMode.value).toBe(true);
    expect(draftMode.value).toBe(false);
  });

  it('leaves an already-open sheet\'s Draft untouched on a re-entry', () => {
    setAquarelleSelectMode(true);
    setDraftMode(true);
    setDraftPixelsDirty(true);

    // Already ON: no off -> on edge — neither the mode nor the flag moves.
    setAquarelleSelectMode(true);
    expect(draftMode.value).toBe(true);
    expect(draftPixelsDirty.value).toBe(true);
  });

  it('refuses the reset while the pixels are dirty (the recorded D-07 exception)', () => {
    setAquarelleSelectMode(false);
    setDraftMode(true);
    setDraftPixelsDirty(true);

    let runs = 0;
    const dispose = effect(() => {
      void draftMode.value;
      runs += 1;
    });
    try {
      const before = runs;
      setAquarelleSelectMode(true);
      // Draft stays ON — those pixels really are stale — and no false is
      // broadcast to a subscriber.
      expect(draftMode.value).toBe(true);
      expect(runs).toBe(before);
    } finally {
      dispose();
    }
  });
});

// 261112-n3f UAT: the "Hide the committed sheet" eye belongs to the editing
// surface only. Leaving the tool by ANY route (rail toggle, a paint tool,
// Escape, the sheet's own close) must never strand the committed sheet hidden
// — the user would then paint with invisible strokes and no explanation.
describe('261112-n3f the cache eye resets on the Select exit edge', () => {
  afterEach(() => {
    setAquarelleSelectMode(false);
    setFrozenCacheVisible(true);
  });

  it('restores the committed sheet on a genuine on -> off exit', () => {
    setAquarelleSelectMode(true);
    setFrozenCacheVisible(false);
    expect(frozenCacheVisible.peek()).toBe(false);

    setAquarelleSelectMode(false);

    expect(frozenCacheVisible.peek()).toBe(true);
  });

  it('does not broadcast the reset when the sheet was already visible', () => {
    setAquarelleSelectMode(true);
    let runs = 0;
    const dispose = effect(() => {
      void frozenCacheVisible.value;
      runs += 1;
    });
    try {
      const before = runs;
      setAquarelleSelectMode(false);
      expect(frozenCacheVisible.peek()).toBe(true);
      expect(runs).toBe(before);
    } finally {
      dispose();
    }
  });
});

// 61-17 (G-6 / D-16): the Select choke point releases the vector pen and any
// open path edit on the ENTRY edge only — `enterVectorPen` clears Select
// through this same setter, so an exit-edge release would cancel the pen it
// just latched.
describe('61-17 G-6 Select entry releases the vector pen', () => {
  afterEach(() => {
    resetForStudioOpen();
    setAquarelleSelectMode(false);
    setDraftPixelsDirty(false);
    setDraftMode(false);
  });

  it('releases the vector pen on Select entry and keeps Select on', () => {
    setAquarelleSelectMode(false);
    enterVectorPen();
    expect(vectorPenActive.peek()).toBe(true);

    setAquarelleSelectMode(true);

    expect(vectorPenActive.peek()).toBe(false);
    expect(aquarelleSelectMode.peek()).toBe(true);
  });

  it('closes an open path edit and clears its anchor selection on Select entry', () => {
    setAquarelleSelectMode(false);
    enterPathEdit('m17');
    setVectorAnchorSelection([0, 2]);
    expect(pathEditMutationId.peek()).toBe('m17');

    setAquarelleSelectMode(true);

    expect(pathEditMutationId.peek()).toBeNull();
    expect(vectorAnchorSelection.peek()).toEqual([]);
    expect(aquarelleSelectMode.peek()).toBe(true);
  });

  it('never releases the pen on the Select exit edge', () => {
    setAquarelleSelectMode(false);
    enterVectorPen();
    // `enterVectorPen` itself calls setAquarelleSelectMode(false) — the pen it
    // just latched must survive that exit path.
    expect(vectorPenActive.peek()).toBe(true);

    setAquarelleSelectMode(false);

    expect(vectorPenActive.peek()).toBe(true);
  });
});

// ============================================================
//  261024-p5q Task 2 — per-stroke appearance edits.
//
//  The Paint section writes canonical params/color to every
//  selected stroke as ONE in-memory script edit: objects are
//  REPLACED (never mutated), the regenerated timeline entry
//  lands on the SAME index, and the revision bumps once. A
//  failed re-bake restores the snapshot pair exactly.
// ============================================================

describe('261024-p5q watercolor appearance edits', () => {
  it('replaces strokes and timeline entries at the same indexes with one revision bump', () => {
    recordAquarelleStroke(9701, stroke({
      points: [point(0.1, 0.4), point(0.3, 0.6)],
      playFrame: 701,
      size: 12,
      timestamp: 10,
      diffusionFrames: 42,
    }));
    recordAquarelleStroke(9702, stroke({
      points: [point(0.5, 0.5)],
      playFrame: 701,
      size: 20,
      timestamp: 20,
    }));
    recordAquarelleStroke(9703, stroke({
      points: [point(0.7, 0.5)],
      playFrame: 701,
      size: 30,
      timestamp: 30,
    }));

    const eventsBefore = [...getRecordedAquarellePayloadTimeline()];
    const firstIndex = entryIndexOf(eventsBefore, 9701);
    const secondIndex = entryIndexOf(eventsBefore, 9702);
    const firstEntryBefore = strokeEntryAt(eventsBefore, 9701);
    const secondEntryBefore = strokeEntryAt(eventsBefore, 9702);
    const thirdEntryBefore = strokeEntryAt(eventsBefore, 9703);
    const firstPointsBefore = getRecordedAquarelleStroke(9701)!.points;

    const revisionBefore = aquarelleStrokesRevision.value;
    expect(updateAquarelleStrokesInScript([9701, 9702], { params: { load: 70 } })).toBe(2);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    const firstStroke = getRecordedAquarelleStroke(9701)!;
    expect(firstStroke.params).toEqual({ size: 12, load: 70 });
    // Everything else on the stroke survives: points, measured cuisson, order.
    expect(firstStroke.points).toEqual(firstPointsBefore);
    expect(firstStroke.diffusionFrames).toBe(42);
    expect(firstStroke.timestamp).toBe(10);

    const eventsAfter = getRecordedAquarellePayloadTimeline();
    expect(eventsAfter).toHaveLength(eventsBefore.length);
    // The regenerated entry lands on the SAME index (replay order preserved).
    const firstEntryAfter = eventsAfter[firstIndex]!;
    expect(isAquarelleDryEvent(firstEntryAfter)).toBe(false);
    const firstStrokeEntryAfter = firstEntryAfter as StrokeEvent;
    expect(firstStrokeEntryAfter.engine.mutationId).toBe(9701);
    expect(firstStrokeEntryAfter.engine.params).toEqual({ size: 12, load: 70 });
    // cuisson is re-derived from the preserved measured diffusionFrames.
    expect(firstStrokeEntryAfter.cuisson).toBe(42);
    expect(firstStrokeEntryAfter.ticks).toBe(1);
    expect(firstStrokeEntryAfter.recordedOrder).toBe(10);
    expect(firstStrokeEntryAfter.pts).toEqual(firstEntryBefore.pts);

    const secondEntryAfter = eventsAfter[secondIndex]!;
    expect(isAquarelleDryEvent(secondEntryAfter)).toBe(false);
    expect((secondEntryAfter as StrokeEvent).engine.params).toEqual({ size: 20, load: 70 });
    expect((secondEntryAfter as StrokeEvent).ticks).toBe(1);

    // Untouched neighbour stays put by reference (no wholesale rebuild).
    expect(eventsAfter[entryIndexOf(eventsAfter, 9703)]).toBe(thirdEntryBefore);
    expect(secondEntryBefore).not.toBe(secondEntryAfter);
  });

  it('a colour patch writes the stroke and both entry colour slots', () => {
    recordAquarelleStroke(9704, stroke({ points: [point(0.5, 0.5)], playFrame: 702 }));
    expect(updateAquarelleStrokesInScript([9704], { color: '#ff0000' })).toBe(1);

    expect(getRecordedAquarelleStroke(9704)!.color).toBe('#ff0000');
    const entry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9704);
    expect(entry.color).toBe('#ff0000');
    expect(entry.engine.color).toBe('#ff0000');
    // Params are untouched by a colour-only patch.
    expect(entry.engine.params).toEqual({ size: 12 });
  });

  it('unknown, deleted and unchanged targets are refused without a bump', () => {
    recordAquarelleStroke(9705, stroke({ points: [point(0.1, 0.5)], playFrame: 703, size: 12 }));
    recordAquarelleStroke(9706, stroke({ points: [point(0.2, 0.5)], playFrame: 703, size: 12 }));
    markAquarelleStrokeDeleted(9706);
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(updateAquarelleStrokesInScript([999999], { params: { load: 70 } })).toBe(0);
    expect(updateAquarelleStrokesInScript([9706], { params: { load: 70 } })).toBe(0);
    // No-op params, no data at all and malformed data are all refused before mutating.
    expect(updateAquarelleStrokesInScript([9705], { params: { size: 12 } })).toBe(0);
    expect(updateAquarelleStrokesInScript([9705], {})).toBe(0);
    expect(updateAquarelleStrokesInScript([9705], { params: {} })).toBe(0);
    expect(updateAquarelleStrokesInScript([9705], { params: { load: Number.NaN } })).toBe(0);
    expect(updateAquarelleStrokesInScript([9705], { params: { notCanonical: 1 } })).toBe(0);
    expect(updateAquarelleStrokesInScript([9705], { color: '' })).toBe(0);
    expect(updateAquarelleStrokesInScript([], { color: '#00ff00' })).toBe(0);

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(9705)!.params).toEqual({ size: 12 });
  });

  it('one appearance edit is one undo step that restores the pre-edit objects by reference', () => {
    recordAquarelleStroke(9707, stroke({ points: [point(0.1, 0.5)], playFrame: 704, size: 12 }));
    recordAquarelleStroke(9708, stroke({ points: [point(0.2, 0.5)], playFrame: 704, size: 12 }));
    const firstBefore = getRecordedAquarelleStroke(9707)!;
    const secondBefore = getRecordedAquarelleStroke(9708)!;
    const firstEntryBefore = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9707);
    setScriptStrokeSelection([9707, 9708]);

    const editId = beginAquarelleAppearanceEdit([9707, 9708], { params: { load: 70 } });
    expect(editId).not.toBeNull();
    // Object replacement, never in-place mutation.
    expect(getRecordedAquarelleStroke(9707)).not.toBe(firstBefore);
    expect(firstBefore.params).toEqual({ size: 12 });
    expect(getRecordedAquarelleStroke(9707)!.params.load).toBe(70);
    expect(getRecordedAquarelleStroke(9708)!.params.load).toBe(70);
    // Every stroke still exists — the selection is kept.
    expect([...scriptSelectedStrokeIds.value].sort()).toEqual([9707, 9708]);

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(9707)).toBe(firstBefore);
    expect(getRecordedAquarelleStroke(9708)).toBe(secondBefore);
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9707)).toBe(firstEntryBefore);
    clearScriptStrokeSelection();
  });

  it('a same-colour whole-stroke apply clears per-vertex colours as one undoable edit', () => {
    // 261113-fkm (D-01): the stroke already carries the patch colour, so only
    // the anchor clear makes this an edit. The clear rides the SAME batch that
    // `beginAquarelleAppearanceEdit`'s before/after registry snapshot pair
    // wraps, so ONE undo restores the per-vertex colours by reference.
    recordAquarelleStroke(9720, stroke({
      points: [point(0.1, 0.5), point(0.8, 0.5)],
      playFrame: 709,
      color: '#103c65',
      anchors: [
        { x: 0.1, y: 0.5, kind: 'auto', color: '#ff0000' },
        { x: 0.8, y: 0.5, kind: 'auto' },
      ],
    }));
    const beforeStroke = getRecordedAquarelleStroke(9720)!;
    const beforeEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9720);
    const revisionBefore = aquarelleStrokesRevision.value;

    const editId = beginAquarelleAppearanceEdit([9720], { color: '#103c65' });
    expect(editId).not.toBeNull();
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    const afterStroke = getRecordedAquarelleStroke(9720)!;
    // Object replacement, never in-place mutation.
    expect(afterStroke).not.toBe(beforeStroke);
    for (const anchor of afterStroke.anchors!) {
      expect(Object.prototype.hasOwnProperty.call(anchor, 'color')).toBe(false);
    }
    expect(afterStroke.color).toBe('#103c65');
    const afterEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9720);
    expect(afterEntry.color).toBe('#103c65');
    expect(afterEntry.engine.color).toBe('#103c65');

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    // The exact pre-edit objects come back — explicit anchor colours included.
    expect(getRecordedAquarelleStroke(9720)).toBe(beforeStroke);
    expect(beforeStroke.anchors![0]!.color).toBe('#ff0000');
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9720)).toBe(beforeEntry);
  });

  it('a zero-change or empty appearance edit stores no edit', () => {
    recordAquarelleStroke(9709, stroke({ points: [point(0.3, 0.5)], playFrame: 705, size: 12 }));
    const revisionBefore = aquarelleStrokesRevision.value;
    expect(beginAquarelleAppearanceEdit([9709], { params: { size: 12 } })).toBeNull();
    expect(beginAquarelleAppearanceEdit([], { params: { size: 20 } })).toBeNull();
    expect(beginAquarelleAppearanceEdit([9709], {})).toBeNull();
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
  });

  it('readAquarelleStrokeAppearance keeps caller order and drops other-frame/deleted ids', () => {
    recordAquarelleStroke(9710, stroke({ points: [point(0.1, 0.5)], playFrame: 706, color: '#123456' }));
    recordAquarelleStroke(9711, stroke({ points: [point(0.1, 0.5)], playFrame: 707, color: '#abcdef' }));
    recordAquarelleStroke(9712, stroke({ points: [point(0.1, 0.5)], playFrame: 706, color: '#00ff00' }));
    recordAquarelleStroke(9713, stroke({ points: [point(0.1, 0.5)], playFrame: 706, color: null }));
    markAquarelleStrokeDeleted(9712);

    expect(readAquarelleStrokeAppearance([9713, 9710, 9711, 9712, 999999], 706)).toEqual([
      { mutationId: 9713, params: { size: 12 }, color: null },
      { mutationId: 9710, params: { size: 12 }, color: '#123456' },
    ]);
    // Params are copied — a caller can never mutate the registry.
    const [row] = readAquarelleStrokeAppearance([9710], 706);
    expect(row!.params).not.toBe(getRecordedAquarelleStroke(9710)!.params);
  });

  it('readAquarelleStrokeAppearance re-reads on a stroke revision bump', () => {
    recordAquarelleStroke(9714, stroke({ points: [point(0.1, 0.5)], playFrame: 708 }));
    let runs = 0;
    const dispose = effect(() => {
      readAquarelleStrokeAppearance([9714], 708);
      runs += 1;
    });
    try {
      const before = runs;
      bumpAquarelleStrokesRevision();
      expect(runs).toBe(before + 1);
    } finally {
      dispose();
    }
  });
});


// ============================================================
//  261029-eur — the stroke-type filter and the Edit choke point.
//
//  One filter signal narrows the LISTING and the HIT-TEST only
//  (never rendered artwork), the selection is pruned on every
//  filter change, and `setAquarelleSelectMode` is the single
//  entry/exit point that owns the filter reset and the one
//  Stroke Settings dismissal reset.
// ============================================================
describe('261029-eur stroke-type filter + Edit choke point', () => {
  /** A lift (eraser) stroke: the fixture's only difference is `tool`. */
  function liftStroke(options: Parameters<typeof stroke>[0]): AquarelleStroke {
    return { ...stroke(options), tool: 'lift' };
  }

  function listedIds(
    playFrame: number,
    filter?: Parameters<typeof listSelectableAquarelleStrokes>[2],
  ): number[] {
    return listSelectableAquarelleStrokes(playFrame, SHEET, filter).map(
      (entry) => entry.mutationId,
    );
  }

  it('labels every listing entry with its kind', () => {
    recordAquarelleStroke(10001, stroke({ points: [point(0.2, 0.5)], playFrame: 801 }));
    recordAquarelleStroke(10002, liftStroke({ points: [point(0.4, 0.5)], playFrame: 801 }));
    expect(
      listSelectableAquarelleStrokes(801, SHEET).map((entry) => [entry.mutationId, entry.kind]),
    ).toEqual([[10001, 'paint'], [10002, 'lift']]);
  });

  it('matchesAquarelleStrokeFilter is the one predicate (paint = not a lift)', () => {
    const paint = stroke({ points: [], playFrame: 801 });
    const lift = liftStroke({ points: [], playFrame: 801 });
    expect(matchesAquarelleStrokeFilter(paint, 'all')).toBe(true);
    expect(matchesAquarelleStrokeFilter(lift, 'all')).toBe(true);
    expect(matchesAquarelleStrokeFilter(paint, 'paint')).toBe(true);
    expect(matchesAquarelleStrokeFilter(lift, 'paint')).toBe(false);
    expect(matchesAquarelleStrokeFilter(lift, 'lift')).toBe(true);
    expect(matchesAquarelleStrokeFilter(paint, 'lift')).toBe(false);
  });

  it('setAquarelleSelectMode(true, "lift") enters lift filtering and an exit returns to Paint', () => {
    recordAquarelleStroke(10011, stroke({ points: [point(0.2, 0.5)], playFrame: 802 }));
    recordAquarelleStroke(10012, liftStroke({ points: [point(0.4, 0.5)], playFrame: 802 }));
    setAquarelleSelectMode(false);
    try {
      setAquarelleSelectMode(true, 'lift');
      expect(aquarelleSelectMode.value).toBe(true);
      expect(aquarelleStrokeTypeFilter.value).toBe('lift');
      expect(listedIds(802, aquarelleStrokeTypeFilter.value)).toEqual([10012]);

      setAquarelleSelectMode(false);
      expect(aquarelleSelectMode.value).toBe(false);
      expect(aquarelleStrokeTypeFilter.value).toBe('paint');
      expect(listedIds(802, aquarelleStrokeTypeFilter.value)).toEqual([10011]);
    } finally {
      setAquarelleSelectMode(false);
      clearScriptStrokeSelection();
    }
  });

  it('cycleAquarelleStrokeTypeFilter walks Paint → Eraser → All → Paint', () => {
    setAquarelleStrokeTypeFilter('paint');
    try {
      expect(cycleAquarelleStrokeTypeFilter()).toBe('lift');
      expect(aquarelleStrokeTypeFilter.value).toBe('lift');
      expect(cycleAquarelleStrokeTypeFilter()).toBe('all');
      expect(aquarelleStrokeTypeFilter.value).toBe('all');
      expect(cycleAquarelleStrokeTypeFilter()).toBe('paint');
      expect(aquarelleStrokeTypeFilter.value).toBe('paint');
    } finally {
      setAquarelleStrokeTypeFilter('paint');
    }
  });

  it('a plain entry (rail Select / A toggle) starts on the Paint filter', () => {
    recordAquarelleStroke(10013, stroke({ points: [point(0.2, 0.5)], playFrame: 806 }));
    recordAquarelleStroke(10014, liftStroke({ points: [point(0.4, 0.5)], playFrame: 806 }));
    setAquarelleStrokeTypeFilter('all');
    setAquarelleSelectMode(false);
    try {
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeTypeFilter.value).toBe(AQUARELLE_STROKE_FILTER_DEFAULT);
      expect(aquarelleStrokeTypeFilter.value).toBe('paint');
      expect(listedIds(806, aquarelleStrokeTypeFilter.value)).toEqual([10013]);
    } finally {
      setAquarelleSelectMode(false);
      clearScriptStrokeSelection();
      setAquarelleStrokeTypeFilter('all');
    }
  });

  it('the filtered hit-test ignores the other kind under the same pointer', () => {
    // Both strokes share the exact same centerline, so the filter — not the
    // geometry — decides which id a pointer at (200, 100) resolves to.
    recordAquarelleStroke(10021, stroke({
      points: [point(0.2, 0.5), point(0.8, 0.5)],
      playFrame: 803,
      size: 40,
    }));
    recordAquarelleStroke(10022, liftStroke({
      points: [point(0.2, 0.5), point(0.8, 0.5)],
      playFrame: 803,
      size: 40,
    }));
    const probe = { x: 200, y: 100 };
    expect(hitTestAquarelleStroke(probe, 803, SHEET)).toBe(10022);
    expect(hitTestAquarelleStroke(probe, 803, SHEET, 'paint')).toBe(10021);
    expect(hitTestAquarelleStroke(probe, 803, SHEET, 'lift')).toBe(10022);
  });

  it('a re-entry while already ON with no filter resets to Paint and keeps select mode', () => {
    setAquarelleSelectMode(false);
    try {
      setAquarelleSelectMode(true, 'lift');
      expect(aquarelleStrokeTypeFilter.value).toBe('lift');
      // setScriptSelectMode early-returns here — the reset must already
      // have happened BEFORE the delegation, or it would be skipped.
      setAquarelleSelectMode(true);
      expect(aquarelleSelectMode.value).toBe(true);
      expect(aquarelleStrokeTypeFilter.value).toBe('paint');
    } finally {
      setAquarelleSelectMode(false);
      clearScriptStrokeSelection();
    }
  });

  it('a filter change prunes the selection both ways and keeps unjudgeable ids', () => {
    recordAquarelleStroke(10031, stroke({ points: [point(0.1, 0.5)], playFrame: 804 }));
    recordAquarelleStroke(10032, liftStroke({ points: [point(0.2, 0.5)], playFrame: 804 }));
    setAquarelleSelectMode(false);
    try {
      setAquarelleStrokeTypeFilter('all');
      setScriptStrokeSelection([10031, 10032]);
      setAquarelleStrokeTypeFilter('lift');
      expect([...aquarelleSelectedStrokeMutationIds.value]).toEqual([10032]);

      setAquarelleStrokeTypeFilter('paint');
      expect([...aquarelleSelectedStrokeMutationIds.value]).toEqual([]);

      // An id with no recorded entry is kept — nothing to judge here (the
      // delete paths already prune vanished strokes).
      setScriptStrokeSelection([123456]);
      setAquarelleStrokeTypeFilter('lift');
      expect([...aquarelleSelectedStrokeMutationIds.value]).toEqual([123456]);
    } finally {
      clearScriptStrokeSelection();
      setAquarelleStrokeTypeFilter('all');
    }
  });

  it('the filter setter is idempotent — 1000 identical writes notify zero times', () => {
    setAquarelleStrokeTypeFilter('all');
    let runs = 0;
    const dispose = effect(() => {
      void aquarelleStrokeTypeFilter.value;
      runs += 1;
    });
    try {
      const before = runs;
      for (let index = 0; index < 1000; index += 1) setAquarelleStrokeTypeFilter('all');
      expect(runs).toBe(before);
      setAquarelleStrokeTypeFilter('lift');
      expect(runs).toBe(before + 1);
    } finally {
      dispose();
      setAquarelleStrokeTypeFilter('all');
    }
  });

  it('the edition port lists and hits through the LIVE filter', () => {
    recordAquarelleStroke(10041, stroke({
      points: [point(0.2, 0.5), point(0.8, 0.5)],
      playFrame: 805,
      size: 40,
    }));
    recordAquarelleStroke(10042, liftStroke({
      points: [point(0.2, 0.5), point(0.8, 0.5)],
      playFrame: 805,
      size: 40,
    }));
    const probe = { x: 200, y: 100 };
    setAquarelleSelectMode(false);
    setAquarelleStrokeTypeFilter('all');
    try {
      expect(aquarelleScriptStrokeEditionPort.listStrokes(805, SHEET).map((entry) => entry.kind))
        .toEqual(['paint', 'lift']);
      expect(aquarelleScriptStrokeEditionPort.hitTestStroke(probe, 805, SHEET)).toBe(10042);

      setAquarelleStrokeTypeFilter('paint');
      expect(aquarelleScriptStrokeEditionPort.listStrokes(805, SHEET).map((entry) => entry.mutationId))
        .toEqual([10041]);
      expect(aquarelleScriptStrokeEditionPort.hitTestStroke(probe, 805, SHEET)).toBe(10041);
    } finally {
      setAquarelleStrokeTypeFilter('all');
      clearScriptStrokeSelection();
    }
  });

  it('clears the Stroke Settings dismissal flag only on an off -> on select-mode edge', () => {
    setAquarelleSelectMode(false);
    try {
      // A genuine off -> on entry clears it (compare-then-write).
      aquarelleStrokeSettingsDismissed.value = true;
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeSettingsDismissed.value).toBe(false);

      // An already-ON session is NOT an exit/re-enter edge: strict.
      aquarelleStrokeSettingsDismissed.value = true;
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeSettingsDismissed.value).toBe(true);

      // Leaving never clears it either — only the next entry does.
      setAquarelleSelectMode(false);
      expect(aquarelleStrokeSettingsDismissed.value).toBe(true);
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeSettingsDismissed.value).toBe(false);
    } finally {
      aquarelleStrokeSettingsDismissed.value = false;
      setAquarelleSelectMode(false);
      clearScriptStrokeSelection();
    }
  });
});

describe('261029-eur lift ribbon listing (LIFT-RIBBON)', () => {
  /** An aspect-2 (wide) lift: the wide side reaches 2R, past the bare radius. */
  function wideLift(options: Parameters<typeof stroke>[0]): AquarelleStroke {
    return {
      ...stroke(options),
      tool: 'lift',
      toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 },
    };
  }

  it('fills a polygon ribbon, the maximum-support hit radius and polygon bounds on a lift', () => {
    const recorded = wideLift({
      points: [point(0.2, 0.5), point(0.5, 0.5), point(0.8, 0.5)],
      playFrame: 806,
      size: 40,
    });
    recordAquarelleStroke(10051, recorded);
    const entry = listSelectableAquarelleStrokes(806, SHEET).find(
      (candidate) => candidate.mutationId === 10051,
    );
    expect(entry).toBeDefined();
    expect(entry!.kind).toBe('lift');
    expect(entry!.ribbonPx).toBeDefined();
    expect(entry!.ribbonPx!.length).toBeGreaterThan(2);
    expect(entry!.hitRadiusPx).toBeGreaterThanOrEqual(MIN_STROKE_PAD_PX);

    // No drawn vertex escapes the click target: every edge/cap point sits at
    // most `hitRadiusPx` off the centerline (caps included).
    const centerline = aquarelleStrokePointsPx(recorded, SHEET);
    for (const vertex of entry!.ribbonPx!) {
      expect(distanceToPolyline(vertex, centerline)).toBeLessThanOrEqual(
        entry!.hitRadiusPx! + 1e-6,
      );
    }

    // An aspect > 1 tip reaches aspect * R on its wide side.
    const radiusPx = liftRadiusDoc(1, liftEngineSize(recorded.params)) * SHEET.height;
    expect(entry!.hitRadiusPx).toBeCloseTo(radiusPx * 2, 6);

    // Bounds = the polygon's EXACT bbox + the shared 6px grab margin.
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const vertex of entry!.ribbonPx!) {
      minX = Math.min(minX, vertex.x);
      minY = Math.min(minY, vertex.y);
      maxX = Math.max(maxX, vertex.x);
      maxY = Math.max(maxY, vertex.y);
    }
    expect(entry!.bounds.x).toBeCloseTo(minX - MIN_STROKE_PAD_PX, 9);
    expect(entry!.bounds.y).toBeCloseTo(minY - MIN_STROKE_PAD_PX, 9);
    expect(entry!.bounds.width).toBeCloseTo(maxX - minX + MIN_STROKE_PAD_PX * 2, 9);
    expect(entry!.bounds.height).toBeCloseTo(maxY - minY + MIN_STROKE_PAD_PX * 2, 9);
  });

  it('leaves paint entries on the legacy bounds with no ribbon fields', () => {
    const recorded = stroke({
      points: [point(0.2, 0.5), point(0.8, 0.5)],
      playFrame: 807,
      size: 40,
    });
    recordAquarelleStroke(10052, recorded);
    const entry = listSelectableAquarelleStrokes(807, SHEET).find(
      (candidate) => candidate.mutationId === 10052,
    );
    expect(entry).toBeDefined();
    expect(entry!.kind).toBe('paint');
    expect(entry!.ribbonPx).toBeUndefined();
    expect(entry!.hitRadiusPx).toBeUndefined();
    expect(entry!.bounds).toEqual(
      aquarelleStrokeBoundsPx(aquarelleStrokePointsPx(recorded, SHEET), 40),
    );
  });

  it('hit-tests a lift through the band maximum support, not the declared half-size', () => {
    const recorded = wideLift({
      points: [point(0.2, 0.5), point(0.8, 0.5)],
      playFrame: 808,
      size: 40,
    });
    recordAquarelleStroke(10053, recorded);
    const radiusPx = liftRadiusDoc(1, liftEngineSize(recorded.params)) * SHEET.height;
    const declaredHalfSize = 20;
    // 40 px off a 40 px stroke: outside today's paint law, inside the wide side.
    const wideProbe = { x: 200, y: 100 + declaredHalfSize + 20 };
    expect(wideProbe.y - 100).toBeGreaterThan(declaredHalfSize);
    expect(wideProbe.y - 100).toBeLessThan(radiusPx * 2);
    expect(hitTestAquarelleStroke(wideProbe, 808, SHEET, 'lift')).toBe(10053);
    // One pixel past the band's maximum support misses.
    expect(
      hitTestAquarelleStroke({ x: 200, y: 100 + radiusPx * 2 + 1 }, 808, SHEET, 'lift'),
    ).toBeNull();
  });
});

// ============================================================
//  261101-mvg — "Preview stroke size" band resolver.
//
//  The switch is a session-only VIEW preference: OFF resolves no
//  band for either kind, ON resolves the paint footprint band (the
//  bake law) and hands a lift back its unchanged 261029-eur
//  ribbon. The listing itself stays byte-identical across the
//  toggle — the band is never a bounds, hit-test or stack input.
// ============================================================
describe('261101-mvg preview stroke size band', () => {
  const FRAME = 809;
  // 261210-ptw: the Solid Bristle tuning is module state the top-level
  // beforeEach never resets — snapshot and restore it explicitly.
  let tuningSnapshot = aquarelleSolidTuning.value;

  beforeEach(() => {
    tuningSnapshot = aquarelleSolidTuning.value;
  });

  afterEach(() => {
    aquarelleSolidTuning.value = tuningSnapshot;
  });

  /**
   * One paint and one aspect-2 lift on a dedicated frame. They sit on
   * separate rows (canvas y 140 / 60) and separate x spans so a probe
   * cannot reach the wrong stroke through the newest-wins scan.
   */
  function recordBoth(): { paint: AquarelleStroke; lift: AquarelleStroke } {
    const paint = stroke({
      points: [point(0.15, 0.3), point(0.35, 0.3), point(0.55, 0.3)],
      playFrame: FRAME,
      size: 40,
    });
    const lift: AquarelleStroke = {
      ...stroke({
        points: [point(0.65, 0.7), point(0.9, 0.7)],
        playFrame: FRAME,
        size: 40,
        toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 },
      }),
      tool: 'lift',
    };
    recordAquarelleStroke(10061, paint);
    recordAquarelleStroke(10062, lift);
    return { paint, lift };
  }

  function entryOf(mutationId: number): SelectableAquarelleStroke {
    const entry = listSelectableAquarelleStrokes(FRAME, SHEET).find(
      (candidate) => candidate.mutationId === mutationId,
    );
    expect(entry, `listed entry ${mutationId}`).toBeDefined();
    return entry!;
  }

  /**
   * 261112-n3f: a VECTOR stroke — anchors present with ONE explicit width
   * factor, so a per-vertex envelope exists and the paint-band branch must
   * never be taken for it.
   */
  function recordVector(): AquarelleStroke {
    const vector: AquarelleStroke = {
      ...stroke({
        points: [point(0.15, 0.5), point(0.5, 0.5), point(0.85, 0.5)],
        playFrame: FRAME,
        size: 40,
      }),
      anchors: [
        { x: 0.15, y: 0.5, kind: 'auto' },
        { x: 0.5, y: 0.5, kind: 'auto', width: 1.8 },
        { x: 0.85, y: 0.5, kind: 'auto' },
      ],
    };
    recordAquarelleStroke(10063, vector);
    return vector;
  }

  it('resolves no band for either kind while the switch is off', () => {
    recordBoth();
    recordVector();
    expect(strokeSizePreview.value).toBe(false);
    expect(resolveAquarelleStrokeBandPx(entryOf(10061), SHEET)).toBeUndefined();
    expect(resolveAquarelleStrokeBandPx(entryOf(10062), SHEET)).toBeUndefined();
    expect(resolveAquarelleStrokeBandPx(entryOf(10063), SHEET)).toBeUndefined();
  });

  it('resolves a vector stroke to its per-vertex envelope flagged for the masked edge', () => {
    const vector = recordVector();
    setStrokeSizePreview(true);

    const band = resolveAquarelleStrokeBandPx(entryOf(10063), SHEET);
    expect(band).toBeDefined();
    // 261112-n3f: the ONE vector-only edge policy — the closed, self-
    // intersecting ring, so the surface draws an unmasked fill plus a masked
    // edge.
    expect(band!.maskedEdge).toBe(true);
    expect(band!.polygonPx.length).toBeGreaterThan(2);
    // The SAME envelope `VectorPathOverlay` draws: same stored anchors, same
    // evaluation mode (the stroke records none, so Bézier), same base width.
    expect(band!.polygonPx).toEqual(
      projectVectorPath(vector.anchors!, SHEET.width, SHEET.height, {
        curveMode: 'bezier',
      }).envelope,
    );
  });

  it('resolves no band for a uniform-profile vector stroke', () => {
    const uniform: AquarelleStroke = {
      ...stroke({
        points: [point(0.15, 0.5), point(0.5, 0.5), point(0.85, 0.5)],
        playFrame: FRAME,
        size: 40,
      }),
      anchors: [
        { x: 0.15, y: 0.5, kind: 'auto' },
        { x: 0.5, y: 0.5, kind: 'auto' },
        { x: 0.85, y: 0.5, kind: 'auto' },
      ],
    };
    recordAquarelleStroke(10064, uniform);
    setStrokeSizePreview(true);
    // D-10: a uniform profile stores no factor, so no envelope exists and
    // there is nothing to preview.
    expect(resolveAquarelleStrokeBandPx(entryOf(10064), SHEET)).toBeUndefined();
  });

  it('resolves the paint footprint band and the unchanged lift ribbon while on', () => {
    const { paint } = recordBoth();
    setStrokeSizePreview(true);

    const paintEntry = entryOf(10061);
    const paintBand = resolveAquarelleStrokeBandPx(paintEntry, SHEET);
    expect(paintBand).toBeDefined();
    expect(paintBand!.polygonPx.length).toBeGreaterThan(2);
    // 261112-n3f: a hand-painted band carries NO edge policy — it keeps the
    // shipped single-path rendering, unchanged rendered props included.
    expect(Object.prototype.hasOwnProperty.call(paintBand, 'maskedEdge')).toBe(false);

    // Every drawn vertex stays inside the bake footprint: the radius law the
    // band shares with Engine/aquarelleFootprint, at this stroke's pressure.
    const engineSize = toEngineParams(paint.params).size!;
    const radiusPx =
      paintRadiusDocFor(
        'brush',
        buildBrushForStroke('round'),
        engineSize,
        1,
      ) * SHEET.height;
    expect(radiusPx).toBeGreaterThan(MIN_STROKE_PAD_PX);
    const centerline = aquarelleStrokePointsPx(paint, SHEET);
    for (const vertex of paintBand!.polygonPx) {
      expect(distanceToPolyline(vertex, centerline)).toBeLessThanOrEqual(
        radiusPx + 1e-6,
      );
    }

    // A lift keeps the 261029-eur ribbon by identity — no second geometry.
    const liftEntry = entryOf(10062);
    expect(liftEntry.ribbonPx).toBeDefined();
    const liftBand = resolveAquarelleStrokeBandPx(liftEntry, SHEET);
    expect(liftBand).toEqual({ polygonPx: liftEntry.ribbonPx });
    expect(liftBand!.polygonPx).toBe(liftEntry.ribbonPx);
    expect(Object.prototype.hasOwnProperty.call(liftBand, 'maskedEdge')).toBe(false);
  });

  it('leaves the listed entries byte-identical across the toggle', () => {
    recordBoth();
    recordVector();
    const before = listSelectableAquarelleStrokes(FRAME, SHEET);
    setStrokeSizePreview(true);
    const after = listSelectableAquarelleStrokes(FRAME, SHEET);
    expect(after).toEqual(before);

    // 10063 is the vector row: the switch resolves its envelope, yet never
    // changes a single listed byte.
    for (const mutationId of [10061, 10062, 10063]) {
      const beforeEntry = before.find((candidate) => candidate.mutationId === mutationId)!;
      const afterEntry = after.find((candidate) => candidate.mutationId === mutationId)!;
      expect(afterEntry.bounds).toEqual(beforeEntry.bounds);
      expect(afterEntry.pointsPx).toEqual(beforeEntry.pointsPx);
      expect(afterEntry.ribbonPx).toEqual(beforeEntry.ribbonPx);
      expect(afterEntry.hitRadiusPx).toEqual(beforeEntry.hitRadiusPx);
      expect(afterEntry.serial).toBe(beforeEntry.serial);
      expect(afterEntry.stackPosition).toBe(beforeEntry.stackPosition);
      expect(afterEntry.kind).toBe(beforeEntry.kind);
      expect(afterEntry.tool).toBe(beforeEntry.tool);
      expect(afterEntry.brushId).toBe(beforeEntry.brushId);
      expect(afterEntry.customResponse).toBe(beforeEntry.customResponse);
    }
  });

  it('hit-tests the same stroke in both states', () => {
    recordBoth();
    const paintProbe = { x: 140, y: 140 };
    const liftProbe = { x: 300, y: 60 };
    expect(hitTestAquarelleStroke(paintProbe, FRAME, SHEET)).toBe(10061);
    expect(hitTestAquarelleStroke(liftProbe, FRAME, SHEET)).toBe(10062);

    setStrokeSizePreview(true);
    expect(hitTestAquarelleStroke(paintProbe, FRAME, SHEET)).toBe(10061);
    expect(hitTestAquarelleStroke(liftProbe, FRAME, SHEET)).toBe(10062);
  });

  it('never bumps the stroke revision — a view preference is not a document edit', () => {
    recordBoth();
    const revisionBefore = aquarelleStrokesRevision.value;
    setStrokeSizePreview(true);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    setStrokeSizePreview(false);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
  });

  // 261210-ptw: the resolver reads the live Pressure size in this narrow leaf
  // and the cache stamp carries it, so a Solid Bristle band hugs the painted
  // width and re-fits the moment the tuning changes — no stale polygon.
  it('re-fits the resolver band when Pressure size changes', () => {
    const solid = stroke({
      points: [point(0.15, 0.5), point(0.5, 0.5), point(0.85, 0.5)],
      playFrame: FRAME,
      size: 12,
      brushId: 'bristle-solid',
    });
    recordAquarelleStroke(10071, solid);
    setStrokeSizePreview(true);
    setAquarelleSolidTuning({ pressureSize: 200 });

    const tuned = resolveAquarelleStrokeBandPx(entryOf(10071), SHEET);
    expect(tuned).toBeDefined();
    expect(tuned!.polygonPx).toEqual(buildStrokeBand(solid, SHEET, 200).polygonPx);
    // Non-vacuous: the tuning really changes this stroke's band.
    expect(tuned!.polygonPx).not.toEqual(buildStrokeBand(solid, SHEET).polygonPx);

    // 200 → 0: the stamp changes, the resolver re-fits, no stale polygon.
    setAquarelleSolidTuning({ pressureSize: 0 });
    const base = resolveAquarelleStrokeBandPx(entryOf(10071), SHEET);
    expect(base!.polygonPx).toEqual(buildStrokeBand(solid, SHEET).polygonPx);
    expect(base!.polygonPx).not.toBe(tuned!.polygonPx);
  });

  // 261210-qvw: a mouse stroke records the -1 pressure sentinel in every
  // sample; the Select resolver now serves the band module's replayed engine
  // width (driven by the recorded 60 Hz ticks) instead of the minimum
  // sentinel splat. Pinned here at the CALLER surface: the resolver is a
  // pass-through to the ONE band law, and the replayed band is strictly
  // wider than the tick-less twin (exact law values live in
  // aquarelleStrokeBand.test.ts).
  it('resolves the replayed mouse-pressure band through the one band law', () => {
    const sentinel = (x: number, y: number): AquarellePoint => ({
      x,
      y,
      p: -1,
      tx: 0,
      ty: 0,
      tw: 0,
    });
    const points = [sentinel(0.15, 0.3), sentinel(0.35, 0.3), sentinel(0.55, 0.3)];
    const withTicks = stroke({ points, playFrame: FRAME, size: 12, pointTicks: [0, 1, 2] });
    const noTicks = stroke({ points, playFrame: FRAME, size: 12 });
    recordAquarelleStroke(10081, withTicks);
    recordAquarelleStroke(10082, noTicks);
    setStrokeSizePreview(true);

    // PASS-THROUGH: the resolver serves the band module vertex-for-vertex.
    const replayedBand = resolveAquarelleStrokeBandPx(entryOf(10081), SHEET);
    expect(replayedBand).toBeDefined();
    expect(replayedBand!.polygonPx).toEqual(buildStrokeBand(withTicks, SHEET).polygonPx);
    const sentinelBand = resolveAquarelleStrokeBandPx(entryOf(10082), SHEET);
    expect(sentinelBand).toBeDefined();
    expect(sentinelBand!.polygonPx).toEqual(buildStrokeBand(noTicks, SHEET).polygonPx);

    // Non-vacuous: the replay really widens the band — every replayed sample
    // carries a simulated pressure above the sentinel floor, so the ticked
    // band's farthest vertex sits at least 2x farther from the recorded
    // centerline than the sentinel twin's.
    const centerline = aquarelleStrokePointsPx(withTicks, SHEET);
    const maxDistance = (polygon: readonly CanvasPoint[]): number =>
      Math.max(...polygon.map((vertex) => distanceToPolyline(vertex, centerline)));
    expect(maxDistance(replayedBand!.polygonPx)).toBeGreaterThanOrEqual(
      2 * maxDistance(sentinelBand!.polygonPx),
    );
  });
});

// ============================================================
//  261029-lsr — script-authoritative undo/redo of a recorded stroke.
//
//  ONE synthetic edit per stroke: `after` is the live script WITH
//  the stroke, `before` is the same content WITHOUT it (timeline
//  entry removed AND the id tombstoned), both sides at the live
//  revision so the immediate undo passes the authority guard.
//  The same id serves undo/redo forever; a failed re-bake's raw
//  rollback strands the revision, so the attempted side can be
//  re-seated once — and only that side.
// ============================================================
describe('261029-lsr script-authoritative stroke undo edit', () => {
  function mutationIdsOf(events: readonly AquarellePayloadEvent[]): number[] {
    const out: number[] = [];
    for (const event of events) {
      if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
      out.push(event.engine.mutationId ?? -1);
    }
    return out;
  }

  /** Non-dry timeline mutation ids in recording order. */
  function timelineMutationIds(): number[] {
    return mutationIdsOf(getRecordedAquarellePayloadTimeline());
  }

  function frameMutationIds(playFrame: number): number[] {
    return mutationIdsOf(getAquarelleEventsForFrame(playFrame));
  }

  it('builds WITH-after / WITHOUT-before at one revision and installs WITHOUT on undo', () => {
    recordAquarelleStroke(9760, stroke({ points: [point(0.2, 0.5)], playFrame: 901 }));
    const revisionBefore = aquarelleStrokesRevision.value;

    const editId = beginAquarelleStrokeUndoEdit(9760);
    expect(editId).not.toBeNull();
    // Building the edit mutates NOTHING: same revision, stroke still script-owned.
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(9760)).toBeDefined();
    expect(isAquarelleStrokeDeleted(9760)).toBe(false);
    expect(timelineMutationIds()).toContain(9760);

    // The immediate undo passes the authority guard (before.revision == live R).
    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(isAquarelleStrokeDeleted(9760)).toBe(true);
    expect(timelineMutationIds()).not.toContain(9760);
    // The frame's replay list no longer carries the stroke.
    expect(frameMutationIds(901)).not.toContain(9760);
  });

  it('redo reinstalls the same stroke objects and one edit id serves the whole cycle', () => {
    recordAquarelleStroke(9761, stroke({ points: [point(0.3, 0.5)], playFrame: 902, timestamp: 12 }));
    const editId = beginAquarelleStrokeUndoEdit(9761)!;
    const entryBefore = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9761);

    expect(restoreAquarelleEditSnapshot(editId, 'undo')).not.toBeNull();
    expect(isAquarelleStrokeDeleted(9761)).toBe(true);

    expect(restoreAquarelleEditSnapshot(editId, 'redo')).not.toBeNull();
    // Redo reinstalls the SAME timeline entry object and clears the tombstone.
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9761)).toBe(entryBefore);
    expect(isAquarelleStrokeDeleted(9761)).toBe(false);

    // A second undo/redo cycle on that one stroke still uses that one id.
    expect(restoreAquarelleEditSnapshot(editId, 'undo')).not.toBeNull();
    expect(isAquarelleStrokeDeleted(9761)).toBe(true);
    expect(restoreAquarelleEditSnapshot(editId, 'redo')).not.toBeNull();
    expect(isAquarelleStrokeDeleted(9761)).toBe(false);
  });

  it('refuses unknown, non-finite, deleted, de-anchored and in-flight ids without mutating', () => {
    recordAquarelleStroke(9762, stroke({ points: [point(0.4, 0.5)], playFrame: 903 }));
    recordAquarelleStroke(9763, stroke({ points: [point(0.5, 0.5)], playFrame: 903 }));
    recordAquarelleStroke(9764, stroke({ points: [point(0.6, 0.5)], playFrame: 903 }));
    // 9764: the registry still knows it, but the timeline no longer carries
    // its entry (a de-anchored, not-script-owned stroke).
    expect(deleteAquarelleStrokesFromScript([9764])).toBe(1);
    clearAquarelleStrokeDeletion(9764);
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(beginAquarelleStrokeUndoEdit(999999)).toBeNull();
    expect(beginAquarelleStrokeUndoEdit(Number.NaN)).toBeNull();
    expect(beginAquarelleStrokeUndoEdit(Number.POSITIVE_INFINITY)).toBeNull();
    expect(beginAquarelleStrokeUndoEdit(9764)).toBeNull();

    markAquarelleStrokeDeleted(9763);
    expect(beginAquarelleStrokeUndoEdit(9763)).toBeNull();

    setAquarelleScriptEditInFlight(true);
    try {
      expect(beginAquarelleStrokeUndoEdit(9762)).toBeNull();
    } finally {
      setAquarelleScriptEditInFlight(false);
    }

    // Every refusal above was side-effect free.
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(isAquarelleStrokeDeleted(9762)).toBe(false);
  });

  it('builds the replay-owned edit while the shared in-flight gate is held (UAT row 1)', () => {
    recordAquarelleStroke(9767, stroke({ points: [point(0.45, 0.5)], playFrame: 906 }));
    const revisionBefore = aquarelleStrokesRevision.value;
    setAquarelleScriptEditInFlight(true);
    try {
      // A gesture builder still refuses while an edit is in flight.
      expect(beginAquarelleStrokeUndoEdit(9767)).toBeNull();
      // The replay HOLDS that gate, so its own build must succeed. This is the
      // exact composition that made every recorded stroke's Cmd+Z a no-op.
      const editId = beginAquarelleStrokeUndoEdit(9767, true);
      expect(editId).not.toBeNull();
      expect(restoreAquarelleEditSnapshot(editId as number, 'undo')).not.toBeNull();
      expect(isAquarelleStrokeDeleted(9767)).toBe(true);
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
    expect(aquarelleStrokesRevision.value).toBeGreaterThan(revisionBefore);
  });

  it('keeps global Dry events on the synthetic before side', () => {
    const dry = emitAquarelleDry(7);
    recordAquarelleStroke(9765, stroke({ points: [point(0.7, 0.5)], playFrame: 904 }));

    const editId = beginAquarelleStrokeUndoEdit(9765);
    expect(editId).not.toBeNull();
    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    // Dry is a sheet action with no frame anchor: it survives untouched.
    expect(getRecordedAquarellePayloadTimeline()).toContain(dry);
    expect(timelineMutationIds()).not.toContain(9765);
  });

  it('re-anchors only the attempted side after a failed re-bake rollback', () => {
    recordAquarelleStroke(9766, stroke({ points: [point(0.8, 0.5)], playFrame: 905 }));
    const editId = beginAquarelleStrokeUndoEdit(9766)!;

    const revert = restoreAquarelleEditSnapshot(editId, 'undo');
    expect(revert).not.toBeNull();
    // The failed re-bake's raw rollback bumps the revision without writing it
    // back into the edit — the immediate retry is stranded on the guard.
    restoreAquarelleSnapshotRaw(revert!);
    expect(isAquarelleStrokeDeleted(9766)).toBe(false);
    expect(restoreAquarelleEditSnapshot(editId, 'undo')).toBeNull();

    expect(reanchorAquarelleEditRevision(999999, 'undo')).toBe(false);

    const strandedRevision = aquarelleStrokesRevision.value;
    const strandedTimeline = [...getRecordedAquarellePayloadTimeline()];
    expect(reanchorAquarelleEditRevision(editId, 'undo')).toBe(true);
    // No bump, no content install, no prune: only the revision is re-seated.
    expect(aquarelleStrokesRevision.value).toBe(strandedRevision);
    expect(getRecordedAquarellePayloadTimeline()).toEqual(strandedTimeline);
    expect(getRecordedAquarelleStroke(9766)).toBeDefined();

    // The OPPOSITE direction keeps its stale revision: redo stays fail-closed.
    expect(restoreAquarelleEditSnapshot(editId, 'redo')).toBeNull();

    // The attempted direction retries cleanly and installs the WITHOUT side.
    expect(restoreAquarelleEditSnapshot(editId, 'undo')).not.toBeNull();
    expect(isAquarelleStrokeDeleted(9766)).toBe(true);
    expect(timelineMutationIds()).not.toContain(9766);
  });

  // 261029-lsr UAT (stacked stroke edits): only the FIRST move/delete could be
  // undone because every sibling undo bumps the shared revision and strands
  // the next edit's guard. The live CONTENT is still that edit's attempted
  // side, so the re-seat is provable rather than blind.
  it('re-seats a stacked sibling edit only when the live content is identical', () => {
    recordAquarelleStroke(9768, stroke({ points: [point(0.2, 0.5)], playFrame: 906 }));
    recordAquarelleStroke(9769, stroke({ points: [point(0.4, 0.5)], playFrame: 906 }));
    const deleteFirst = beginAquarelleDeleteEdit([9768])!;
    const deleteSecond = beginAquarelleDeleteEdit([9769])!;

    // Cmd+Z #1 undoes the last delete; the live content becomes its BEFORE.
    expect(restoreAquarelleEditSnapshot(deleteSecond, 'undo')).not.toBeNull();
    // Cmd+Z #2 targets the older edit: its attempted side is the live CONTENT,
    // but its revision predates the sibling undo — the strict guard refuses.
    expect(restoreAquarelleEditSnapshot(deleteFirst, 'undo')).toBeNull();
    expect(reanchorAquarelleEditFromLiveContent(deleteFirst, 'undo')).toBe(true);
    expect(restoreAquarelleEditSnapshot(deleteFirst, 'undo')).not.toBeNull();
    expect(isAquarelleStrokeDeleted(9768)).toBe(false);
    expect(isAquarelleStrokeDeleted(9769)).toBe(false);
  });

  it('refuses the content re-seat when a foreign script edit changed the live script', () => {
    recordAquarelleStroke(9770, stroke({ points: [point(0.6, 0.5)], playFrame: 907 }));
    recordAquarelleStroke(9771, stroke({ points: [point(0.8, 0.5)], playFrame: 907 }));
    const deleteFirst = beginAquarelleDeleteEdit([9770])!;
    const deleteSecond = beginAquarelleDeleteEdit([9771])!;
    expect(restoreAquarelleEditSnapshot(deleteSecond, 'undo')).not.toBeNull();

    // A new recorded stroke is a competing edit: the older delete's attempted
    // side no longer describes the live script, so it must fail closed.
    recordAquarelleStroke(9772, stroke({ points: [point(0.9, 0.5)], playFrame: 907 }));
    expect(reanchorAquarelleEditFromLiveContent(deleteFirst, 'undo')).toBe(false);
    expect(restoreAquarelleEditSnapshot(deleteFirst, 'undo')).toBeNull();
  });
});

// ============================================================
//  261031-cf9 — the persisted paint seed salt.
//
//  The salt is stroke state (`engine.params.paintSeedSalt`), so a
//  committed re-bake re-rolls the stochastic texture while points,
//  pressure, brush params and the paper seed stay fixed. OFF carries
//  no key and is byte-identical to today. Every write rides the
//  edit ledger: undo restores the pre-commit salt (and its
//  traceSeed) by reference.
// ============================================================

function saltedStroke(options: {
  points: readonly AquarellePoint[];
  playFrame: number;
  salt: number;
  size?: number;
  timestamp?: number;
}): AquarelleStroke {
  const base = stroke(options);
  return {
    ...base,
    params: { ...base.params, [PAINT_SEED_SALT_PARAM]: options.salt },
  };
}

function entrySeed(mutationId: number): number {
  return strokeEntryAt(getRecordedAquarellePayloadTimeline(), mutationId).traceSeed;
}

function expectedSaltedSeed(mutationId: number, salt: number): number {
  return mixStrokeSeed(hashMutationId(mutationId), salt);
}

describe('261031-cf9 the paint seed variation flag on the script write', () => {
  it('the flag alone writes salt 0 and re-projects the entry at the same index', () => {
    recordAquarelleStroke(9801, stroke({ points: [point(0.1, 0.5)], playFrame: 801 }));
    const before = getRecordedAquarelleStroke(9801)!;
    const beforeEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 9801);
    const beforeIndex = entryIndexOf(getRecordedAquarellePayloadTimeline(), 9801);
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(updateAquarelleStrokesInScript([9801], { paintSeedVariation: true })).toBe(1);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    const after = getRecordedAquarelleStroke(9801)!;
    expect(after).not.toBe(before);
    expect(before.params[PAINT_SEED_SALT_PARAM]).toBeUndefined();
    expect(paintSeedSaltOf(after.params)).toBe(0);
    expect(after.points).toBe(before.points);

    const events = getRecordedAquarellePayloadTimeline();
    expect(entryIndexOf(events, 9801)).toBe(beforeIndex);
    expect(strokeEntryAt(events, 9801)).not.toBe(beforeEntry);
    expect(strokeEntryAt(events, 9801).engine.params[PAINT_SEED_SALT_PARAM]).toBe(0);
    expect(entrySeed(9801)).toBe(expectedSaltedSeed(9801, 0));
  });

  it('skips targets already ON and deletes the key on OFF', () => {
    recordAquarelleStroke(9802, stroke({ points: [point(0.2, 0.5)], playFrame: 802 }));
    expect(updateAquarelleStrokesInScript([9802], { paintSeedVariation: true })).toBe(1);
    const revisionOn = aquarelleStrokesRevision.value;
    expect(updateAquarelleStrokesInScript([9802], { paintSeedVariation: true })).toBe(0);
    expect(aquarelleStrokesRevision.value).toBe(revisionOn);

    expect(updateAquarelleStrokesInScript([9802], { paintSeedVariation: false })).toBe(1);
    expect(getRecordedAquarelleStroke(9802)!.params[PAINT_SEED_SALT_PARAM]).toBeUndefined();
    expect(entrySeed(9802)).toBe(hashMutationId(9802));

    const revisionOff = aquarelleStrokesRevision.value;
    expect(updateAquarelleStrokesInScript([9802], { paintSeedVariation: false })).toBe(0);
    expect(aquarelleStrokesRevision.value).toBe(revisionOff);
  });

  it('refuses a params patch carrying the salt directly and a non-boolean flag', () => {
    recordAquarelleStroke(9803, stroke({ points: [point(0.3, 0.5)], playFrame: 803 }));
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(
      updateAquarelleStrokesInScript([9803], {
        params: { [PAINT_SEED_SALT_PARAM]: 3 },
      }),
    ).toBe(0);
    expect(
      updateAquarelleStrokesInScript([9803], {
        paintSeedVariation: 'yes' as unknown as boolean,
      }),
    ).toBe(0);

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(9803)!.params).toEqual({ size: 12 });
  });
});

describe('261031-cf9 bumpAquarellePaintSeedSalts', () => {
  it('the OFF path is free — no salt, no revision bump, no count', () => {
    recordAquarelleStroke(9810, stroke({ points: [point(0.1, 0.5)], playFrame: 810 }));
    markAquarelleStrokeDeleted(9811);
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(bumpAquarellePaintSeedSalts([9810, 9811, 999999])).toBe(0);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(entrySeed(9810)).toBe(hashMutationId(9810));
  });

  it('increments only salted strokes, once per batch, at the same timeline index', () => {
    recordAquarelleStroke(9812, saltedStroke({ points: [point(0.1, 0.5)], playFrame: 811, salt: 2 }));
    recordAquarelleStroke(9813, stroke({ points: [point(0.2, 0.5)], playFrame: 811 }));
    const before = getRecordedAquarelleStroke(9812)!;
    const offBefore = getRecordedAquarelleStroke(9813)!;
    const index = entryIndexOf(getRecordedAquarellePayloadTimeline(), 9812);
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(bumpAquarellePaintSeedSalts([9812, 9812, 9813])).toBe(1);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    const after = getRecordedAquarelleStroke(9812)!;
    expect(after).not.toBe(before);
    expect(paintSeedSaltOf(after.params)).toBe(3);
    expect(after.points).toBe(before.points);
    expect(entryIndexOf(getRecordedAquarellePayloadTimeline(), 9812)).toBe(index);
    expect(entrySeed(9812)).toBe(expectedSaltedSeed(9812, 3));

    // An OFF stroke in the same batch keeps its object and its exact seed.
    expect(getRecordedAquarelleStroke(9813)).toBe(offBefore);
    expect(entrySeed(9813)).toBe(hashMutationId(9813));
  });

  it('bumpAquarellePaintSeedSaltsForFrame scopes to the frame and skips tombstones', () => {
    recordAquarelleStroke(9814, saltedStroke({ points: [point(0.1, 0.5)], playFrame: 812, salt: 4 }));
    recordAquarelleStroke(9815, saltedStroke({ points: [point(0.2, 0.5)], playFrame: 813, salt: 7 }));
    recordAquarelleStroke(9816, saltedStroke({ points: [point(0.3, 0.5)], playFrame: 812, salt: 9 }));
    markAquarelleStrokeDeleted(9816);

    expect(bumpAquarellePaintSeedSaltsForFrame(812)).toBe(1);
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9814)!.params)).toBe(5);
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9815)!.params)).toBe(7);
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9816)!.params)).toBe(9);
  });
});

describe('261031-cf9 every commit door re-rolls the ON strokes inside its edit', () => {
  it('move', () => {
    recordAquarelleStroke(9820, saltedStroke({ points: [point(0.1, 0.5)], playFrame: 820, salt: 2 }));
    recordAquarelleStroke(9821, stroke({ points: [point(0.5, 0.5)], playFrame: 820 }));
    const onBefore = getRecordedAquarelleStroke(9820)!;
    const offBefore = getRecordedAquarelleStroke(9821)!;

    const editId = beginAquarelleMoveEdit([9820, 9821], 0.1, 0);
    expect(editId).not.toBeNull();
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9820)!.params)).toBe(3);
    expect(entrySeed(9820)).toBe(expectedSaltedSeed(9820, 3));
    expect(getRecordedAquarelleStroke(9821)).not.toBe(offBefore);
    expect(getRecordedAquarelleStroke(9821)!.params[PAINT_SEED_SALT_PARAM]).toBeUndefined();
    expect(entrySeed(9821)).toBe(hashMutationId(9821));

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(9820)).toBe(onBefore);
    expect(entrySeed(9820)).toBe(expectedSaltedSeed(9820, 2));
    expect(entrySeed(9821)).toBe(hashMutationId(9821));
  });

  it('appearance (params commit re-rolls only an ON stroke)', () => {
    recordAquarelleStroke(9822, saltedStroke({ points: [point(0.1, 0.5)], playFrame: 821, salt: 5 }));
    const before = getRecordedAquarelleStroke(9822)!;

    const editId = beginAquarelleAppearanceEdit([9822], { params: { load: 70 } });
    expect(editId).not.toBeNull();
    expect(getRecordedAquarelleStroke(9822)!.params.load).toBe(70);
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9822)!.params)).toBe(6);

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(9822)).toBe(before);
    expect(entrySeed(9822)).toBe(expectedSaltedSeed(9822, 5));
  });

  it('appearance (the switch itself turns an OFF stroke ON inside one edit)', () => {
    recordAquarelleStroke(9823, stroke({ points: [point(0.2, 0.5)], playFrame: 822 }));

    const editId = beginAquarelleAppearanceEdit([9823], { paintSeedVariation: true });
    expect(editId).not.toBeNull();
    // The door's own bump raises the freshly written 0 to the first re-roll.
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9823)!.params)).toBe(1);
    expect(entrySeed(9823)).toBe(expectedSaltedSeed(9823, 1));

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(9823)!.params[PAINT_SEED_SALT_PARAM]).toBeUndefined();
    expect(entrySeed(9823)).toBe(hashMutationId(9823));
  });

  it('transform', () => {
    recordAquarelleStroke(9824, saltedStroke({ points: [point(0.1, 0.5)], playFrame: 823, salt: 1 }));

    const editId = beginAquarelleTransformEdit([9824], {
      kind: 'scale',
      centerUvX: 0.5,
      centerUvY: 0.5,
      anchorUvX: 0.5,
      anchorUvY: 0.5,
      angleRad: 0,
      scaleX: 2,
      scaleY: 2,
    });
    expect(editId).not.toBeNull();
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9824)!.params)).toBe(2);
    expect(entrySeed(9824)).toBe(expectedSaltedSeed(9824, 2));

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(entrySeed(9824)).toBe(expectedSaltedSeed(9824, 1));
  });

  it('stack step re-rolls the stepped stroke only', () => {
    recordAquarelleStroke(9825, stroke({ points: [point(0.1, 0.5)], playFrame: 824 }));
    recordAquarelleStroke(9826, saltedStroke({ points: [point(0.2, 0.5)], playFrame: 824, salt: 8 }));
    const partnerBefore = getRecordedAquarelleStroke(9825)!;

    const editId = beginAquarelleReorderEdit(9826, 'back');
    expect(editId).not.toBeNull();
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9826)!.params)).toBe(9);
    expect(entrySeed(9826)).toBe(expectedSaltedSeed(9826, 9));
    // The swap partner keeps its exact seed (only its recording slot moved).
    expect(entrySeed(9825)).toBe(hashMutationId(9825));
    expect(getRecordedAquarelleStroke(9825)!.params).toEqual(partnerBefore.params);

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(entrySeed(9826)).toBe(expectedSaltedSeed(9826, 8));
  });

  it('stack place re-rolls the placed stroke only', () => {
    recordAquarelleStroke(9827, stroke({ points: [point(0.1, 0.5)], playFrame: 825 }));
    recordAquarelleStroke(9828, saltedStroke({ points: [point(0.2, 0.5)], playFrame: 825, salt: 3 }));

    const editId = beginAquarellePlaceEdit(9828, 2);
    expect(editId).not.toBeNull();
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9828)!.params)).toBe(4);
    expect(entrySeed(9828)).toBe(expectedSaltedSeed(9828, 4));
    expect(entrySeed(9827)).toBe(hashMutationId(9827));

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(entrySeed(9828)).toBe(expectedSaltedSeed(9828, 3));
  });
});

describe('261031-cf9 beginAquarellePaintSeedRerollEdit', () => {
  it('re-rolls only the ON strokes of the edited frame inside one undoable edit', () => {
    recordAquarelleStroke(9830, saltedStroke({ points: [point(0.1, 0.5)], playFrame: 830, salt: 2 }));
    recordAquarelleStroke(9831, saltedStroke({ points: [point(0.2, 0.5)], playFrame: 831, salt: 5 }));
    recordAquarelleStroke(9832, stroke({ points: [point(0.3, 0.5)], playFrame: 830 }));
    const before = getRecordedAquarelleStroke(9830)!;

    const editId = beginAquarellePaintSeedRerollEdit(830);
    expect(editId).not.toBeNull();
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9830)!.params)).toBe(3);
    expect(entrySeed(9830)).toBe(expectedSaltedSeed(9830, 3));
    // Other frames are untouched.
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(9831)!.params)).toBe(5);
    // OFF strokes of the frame keep their exact seed.
    expect(entrySeed(9832)).toBe(hashMutationId(9832));

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(9830)).toBe(before);
    expect(entrySeed(9830)).toBe(expectedSaltedSeed(9830, 2));
  });

  it('refuses an OFF-only frame, and the in-flight gate unless owned', () => {
    recordAquarelleStroke(9833, stroke({ points: [point(0.1, 0.5)], playFrame: 832 }));
    const revisionBefore = aquarelleStrokesRevision.value;
    expect(beginAquarellePaintSeedRerollEdit(832)).toBeNull();
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);

    recordAquarelleStroke(9834, saltedStroke({ points: [point(0.2, 0.5)], playFrame: 833, salt: 0 }));
    setAquarelleScriptEditInFlight(true);
    try {
      expect(beginAquarellePaintSeedRerollEdit(833)).toBeNull();
      const owned = beginAquarellePaintSeedRerollEdit(833, true);
      expect(owned).not.toBeNull();
      expect(paintSeedSaltOf(getRecordedAquarelleStroke(9834)!.params)).toBe(1);
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
  });
});

// ============================================================
//  quick 261031-euf — the additive row metadata on the listing.
//
//  The stroke list shows the recorded tool, the tip name (raw
//  brushId fallback) and a Custom response marker. The producer
//  carries them on BOTH branches (paint and lift) without
//  touching the frame/deleted filtering, ribbon or stack law.
// ============================================================

describe('261031-euf selectable listing metadata', () => {
  it('carries the recorded tool, brushId and custom-response flag on both branches', () => {
    recordAquarelleStroke(10101, stroke({
      points: [point(0.2, 0.5)],
      playFrame: 950,
      brushId: 'wc/round-medium',
    }));
    recordAquarelleStroke(10102, {
      ...stroke({ points: [point(0.4, 0.5)], playFrame: 950, brushId: 'water-mop' }),
      tool: 'water',
      toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 },
    });
    recordAquarelleStroke(10103, {
      ...stroke({ points: [point(0.6, 0.5)], playFrame: 950, brushId: 'round' }),
      tool: 'lift',
      toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES, grain: 1.5 },
    });
    // An all-neutral override bag is NOT a custom response.
    recordAquarelleStroke(10104, stroke({
      points: [point(0.8, 0.5)],
      playFrame: 950,
      brushId: 'wc/flat-dry',
      toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES },
    }));
    // quick 261228-fmr: a recorded photo-print stroke (photo reveal) lists with
    // the brush tool metadata.
    recordAquarelleStroke(10107, {
      ...stroke({ points: [point(0.5, 0.5)], playFrame: 950, brushId: 'wc/round-medium' }),
      tool: 'photoPrint',
    });
    // Deleted and other-frame strokes never appear.
    recordAquarelleStroke(10105, stroke({ points: [point(0.1, 0.5)], playFrame: 951 }));
    recordAquarelleStroke(10106, stroke({ points: [point(0.3, 0.5)], playFrame: 950 }));
    markAquarelleStrokeDeleted(10106);

    expect(
      listSelectableAquarelleStrokes(950, SHEET).map((entry) => [
        entry.mutationId,
        entry.tool,
        entry.brushId,
        entry.customResponse,
      ]),
    ).toEqual([
      [10101, 'brush', 'wc/round-medium', false],
      [10102, 'water', 'water-mop', true],
      [10103, 'lift', 'round', true],
      [10104, 'brush', 'wc/flat-dry', false],
      [10107, 'brush', 'wc/round-medium', false],
    ]);
  });

  // quick 261228-fmr: a recorded photo-print stroke is a paint entry — kind
  // 'paint', matching the paint filter and never the lift filter.
  it('lists a recorded photoPrint stroke as kind paint and matches the paint filter', () => {
    recordAquarelleStroke(10131, {
      ...stroke({ points: [point(0.2, 0.5)], playFrame: 955 }),
      tool: 'photoPrint',
    });
    recordAquarelleStroke(10132, {
      ...stroke({ points: [point(0.4, 0.5)], playFrame: 955 }),
      tool: 'lift',
    });

    const all = listSelectableAquarelleStrokes(955, SHEET);
    expect(all.map((entry) => [entry.mutationId, entry.kind, entry.tool])).toEqual([
      [10131, 'paint', 'brush'],
      [10132, 'lift', 'lift'],
    ]);
    expect(
      listSelectableAquarelleStrokes(955, SHEET, 'paint').map((entry) => entry.mutationId),
    ).toEqual([10131]);
    expect(
      listSelectableAquarelleStrokes(955, SHEET, 'lift').map((entry) => entry.mutationId),
    ).toEqual([10132]);
    expect(matchesAquarelleStrokeFilter({ tool: 'photoPrint' }, 'paint')).toBe(true);
    expect(matchesAquarelleStrokeFilter({ tool: 'photoPrint' }, 'lift')).toBe(false);
  });

  // quick 261228-fmr: Duplicate keeps the recorded photo-print tool.
  it('the Duplicate clone keeps the recorded photoPrint tool', () => {
    const photoPrint: AquarelleStroke = {
      ...stroke({ points: [point(0.3, 0.4)], playFrame: 956 }),
      tool: 'photoPrint',
    };
    const clone = cloneAquarelleStrokeForDuplicate(photoPrint, 1234);
    expect(clone.tool).toBe('photoPrint');
    expect(clone).not.toBe(photoPrint);
  });

  // quick 261130-k7o: the recorded Cmd-held relief marker rides the row as
  // display-only metadata. Absent on a plain stroke (no own key), and the
  // stack/bounds/colour law stays byte-identical on both.
  it('carries the recorded relief marker and leaves it absent on a plain stroke', () => {
    recordAquarelleStroke(10111, stroke({
      points: [point(0.2, 0.5)],
      playFrame: 952,
      smoothRelief: true,
    }));
    recordAquarelleStroke(10112, stroke({ points: [point(0.2, 0.5)], playFrame: 952 }));

    const entries = listSelectableAquarelleStrokes(952, SHEET);
    expect(entries.map((entry) => entry.mutationId)).toEqual([10111, 10112]);
    const relief = entries[0]!;
    const plain = entries[1]!;
    expect(relief.smoothRelief).toBe(true);
    expect('smoothRelief' in plain).toBe(false);
    // Display metadata only: stack, bounds and colour are untouched.
    expect(relief.stackPosition).toBe(2);
    expect(plain.stackPosition).toBe(1);
    expect(relief.stackTotal).toBe(2);
    expect(plain.stackTotal).toBe(2);
    expect(relief.bounds).toEqual(plain.bounds);
    expect(relief.color).toBe(plain.color);
  });

  // quick 261203-h8x: the Duplicate clone copies the stroke-anchored tip
  // marker exactly where it copies smoothRelief — a marker-bearing stroke
  // keeps it (with its texture), a plain stroke gains no key.
  it('the Duplicate clone carries the stroke-anchored tip marker, absent stays absent', () => {
    const anchored: AquarelleStroke = {
      ...stroke({ points: [point(0.3, 0.4)], playFrame: 960 }),
      brushId: 'bristle-round',
      textureId: 'probe/tip-ab',
      tipStrokeAnchored: true,
    };
    const clone = cloneAquarelleStrokeForDuplicate(anchored, 1234);
    expect(clone.tipStrokeAnchored).toBe(true);
    expect(clone.textureId).toBe('probe/tip-ab');
    expect(clone.timestamp).toBe(1234);
    expect(clone).not.toBe(anchored);

    const plain = cloneAquarelleStrokeForDuplicate(
      stroke({ points: [point(0.3, 0.4)], playFrame: 960 }),
      1234,
    );
    expect('tipStrokeAnchored' in plain).toBe(false);
  });

  // quick 261130-rvr: the visibility marker rides the row as display-only
  // metadata on BOTH branches, and a hidden stroke is STILL LISTED — the
  // modal row is its only handle.
  it('carries the visibility marker on both branches and keeps hidden rows listed', () => {
    recordAquarelleStroke(10121, stroke({ points: [point(0.2, 0.5)], playFrame: 953 }));
    recordAquarelleStroke(10122, {
      ...stroke({ points: [point(0.4, 0.5)], playFrame: 953 }),
      tool: 'lift',
    });
    expect(beginAquarelleVisibilityEdit([10121, 10122], true)).not.toBeNull();

    const entries = listSelectableAquarelleStrokes(953, SHEET);
    expect(entries.map((entry) => entry.mutationId)).toEqual([10121, 10122]);
    expect(entries[0]!.hidden).toBe(true);
    expect(entries[1]!.hidden).toBe(true);
    // Stack and bounds are untouched — the marker is display metadata only.
    expect(entries[0]!.stackPosition).toBe(2);
    expect(entries[1]!.stackPosition).toBe(1);

    expect(beginAquarelleVisibilityEdit([10121], false)).not.toBeNull();
    const after = listSelectableAquarelleStrokes(953, SHEET);
    // A visible row carries NO own key (the marker is absent, never false).
    expect('hidden' in after[0]!).toBe(false);
    expect(after[1]!.hidden).toBe(true);
  });
});

// ============================================================
//  261130-lxs — the aquarelle lasso adapter. The candidate SET
//  is the shipped listing (frame / deleted / live type filter),
//  the geometry is EVERY recorded point (the listing's pointsPx
//  is decimated for rendering), and the radius is the visible
//  footprint: paint = recorded size / 2 (never the 6px hit
//  floor), Eraser = the listed ribbon hit radius (MIN floor).
// ============================================================

describe('261130-lxs aquarelle lasso adapter', () => {
  // Canvas-px square loop: x 50..350, y 50..150 on the 400×200 sheet.
  const LOOP: readonly CanvasPoint[] = [
    { x: 50, y: 50 },
    { x: 350, y: 50 },
    { x: 350, y: 150 },
    { x: 50, y: 150 },
  ];

  /** Document uv for a canvas-pixel position on the 400×200 test sheet. */
  function uvFromPx(x: number, y: number): AquarellePoint {
    return point(x / SHEET.width, 1 - y / SHEET.height);
  }

  it('selects a fully-inside paint stroke through the shipped listing', () => {
    recordAquarelleStroke(86101, stroke({
      points: [uvFromPx(100, 100), uvFromPx(300, 100)],
      playFrame: 860,
      size: 12,
    }));
    // Both points sit ≥ 50px from every loop edge; radius = 12 / 2 = 6.
    expect(lassoSelectAquarelleStrokes(LOOP, 860, SHEET, 'paint')).toEqual([86101]);
  });

  it('excludes a stroke that pokes out of the loop', () => {
    recordAquarelleStroke(86102, stroke({
      points: [uvFromPx(300, 100), uvFromPx(380, 100)],
      playFrame: 861,
      size: 12,
    }));
    // 380 > 350: the second point is outside the loop.
    expect(lassoSelectAquarelleStrokes(LOOP, 861, SHEET, 'paint')).toEqual([]);
  });

  it('honours the listing scope: deleted strokes and other frames never join', () => {
    recordAquarelleStroke(86103, stroke({ points: [uvFromPx(200, 100)], playFrame: 862, size: 12 }));
    markAquarelleStrokeDeleted(86103);
    recordAquarelleStroke(86104, stroke({ points: [uvFromPx(200, 100)], playFrame: 863, size: 12 }));
    recordAquarelleStroke(86105, stroke({ points: [uvFromPx(200, 100)], playFrame: 862, size: 12 }));
    // Frame 862 lists only its live stroke; 86104 belongs to frame 863.
    expect(lassoSelectAquarelleStrokes(LOOP, 862, SHEET, 'paint')).toEqual([86105]);
    expect(lassoSelectAquarelleStrokes(LOOP, 863, SHEET, 'paint')).toEqual([86104]);
  });

  it('follows the type filter: lift lists erasers only, all lists both', () => {
    recordAquarelleStroke(86106, stroke({ points: [uvFromPx(100, 100)], playFrame: 864, size: 12 }));
    recordAquarelleStroke(86107, {
      ...stroke({ points: [uvFromPx(200, 100)], playFrame: 864, size: 12 }),
      tool: 'lift',
    });
    expect(lassoSelectAquarelleStrokes(LOOP, 864, SHEET, 'lift')).toEqual([86107]);
    expect(lassoSelectAquarelleStrokes(LOOP, 864, SHEET, 'paint')).toEqual([86106]);
    expect(lassoSelectAquarelleStrokes(LOOP, 864, SHEET, 'all')).toEqual([86106, 86107]);
  });

  it('reads the LIVE type filter when the caller omits one', () => {
    recordAquarelleStroke(86108, stroke({ points: [uvFromPx(100, 100)], playFrame: 865, size: 12 }));
    recordAquarelleStroke(86109, {
      ...stroke({ points: [uvFromPx(200, 100)], playFrame: 865, size: 12 }),
      tool: 'lift',
    });
    setAquarelleStrokeTypeFilter('all');
    try {
      expect(lassoSelectAquarelleStrokes(LOOP, 865, SHEET)).toEqual([86108, 86109]);
    } finally {
      setAquarelleStrokeTypeFilter(AQUARELLE_STROKE_FILTER_DEFAULT);
    }
  });

  it('includes a recorded vector stroke (anchors never exclude it)', () => {
    recordAquarelleStroke(86110, stroke({
      points: [uvFromPx(100, 100), uvFromPx(300, 100)],
      playFrame: 866,
      size: 12,
      anchors: [
        { x: 0.25, y: 0.5, kind: 'auto' },
        { x: 0.75, y: 0.5, kind: 'auto' },
      ],
    }));
    expect(lassoSelectAquarelleStrokes(LOOP, 866, SHEET, 'paint')).toEqual([86110]);
  });

  it('uses the listed lift hit radius, not the paint half-size law', () => {
    // Centre (55,100): 5px from the loop's LEFT edge.
    const centre = uvFromPx(55, 100);
    recordAquarelleStroke(86111, {
      ...stroke({ points: [centre], playFrame: 867, size: 0.2 }),
      tool: 'lift',
    });
    recordAquarelleStroke(86112, stroke({ points: [centre], playFrame: 867, size: 4 }));

    const listedLift = listSelectableAquarelleStrokes(867, SHEET, 'lift')[0]!;
    expect(listedLift.mutationId).toBe(86111);
    // The listed ribbon hit radius is floored at MIN_STROKE_PAD_PX (6), which
    // already exceeds the 5px gap — the lift's footprint pokes out.
    expect(listedLift.hitRadiusPx).toBeGreaterThanOrEqual(MIN_STROKE_PAD_PX);
    expect(lassoSelectAquarelleStrokes(LOOP, 867, SHEET, 'lift')).toEqual([]);
    // The paint's VISIBLE radius is 4 / 2 = 2 — inside at the same centre.
    expect(lassoSelectAquarelleStrokes(LOOP, 867, SHEET, 'paint')).toEqual([86112]);
  });

  it('commits nothing for a loop under three points or far away', () => {
    recordAquarelleStroke(86113, stroke({ points: [uvFromPx(200, 100)], playFrame: 868, size: 12 }));
    expect(
      lassoSelectAquarelleStrokes([{ x: 0, y: 0 }, { x: 10, y: 0 }], 868, SHEET, 'paint'),
    ).toEqual([]);
    const FAR: readonly CanvasPoint[] = [
      { x: 500, y: 500 },
      { x: 600, y: 500 },
      { x: 600, y: 600 },
    ];
    expect(lassoSelectAquarelleStrokes(FAR, 868, SHEET, 'paint')).toEqual([]);
    // Sanity: the containing loop does select the same stroke.
    expect(lassoSelectAquarelleStrokes(LOOP, 868, SHEET, 'paint')).toEqual([86113]);
  });
});

// ============================================================
//  quick 261031-euf Task 2 — the finer list filters. State
//  only: two module signals, their compare-then-write setters
//  and the existing select-mode / type-filter reset choke
//  points. The overlay/hit-test port keeps the type law.
// ============================================================

describe('261031-euf stroke list fine-filter state', () => {
  it('defaults both fine filters to All', () => {
    expect(aquarelleStrokeToolFilter.value).toBe('all');
    expect(aquarelleStrokeTipFilter.value).toBe('all');
    // quick 261130-k7o: the third (colour) filter follows the same law.
    expect(aquarelleStrokeColorFilter.value).toBe('all');
  });

  // quick 261130-k7o: the colour filter mirrors the shipped tool/tip pair —
  // compare-then-write, and reset at the same choke points.
  it('the colour filter compare-then-writes and resets at the same choke points', () => {
    let runs = 0;
    const dispose = effect(() => {
      void aquarelleStrokeColorFilter.value;
      runs += 1;
    });
    try {
      const before = runs;
      for (let index = 0; index < 1000; index += 1) setAquarelleStrokeColorFilter('all');
      expect(runs).toBe(before);

      // Pin the type filter to 'all' first, then prove the reset law.
      setAquarelleStrokeTypeFilter('all');
      setAquarelleStrokeColorFilter('#AA0000');
      expect(runs).toBe(before + 1);
      expect(aquarelleStrokeColorFilter.value).toBe('#AA0000');

      // An idempotent type write keeps it; a real one resets it to All.
      setAquarelleStrokeTypeFilter('all');
      expect(aquarelleStrokeColorFilter.value).toBe('#AA0000');
      setAquarelleStrokeTypeFilter('paint');
      expect(aquarelleStrokeColorFilter.value).toBe('all');

      // The shared reset choke point.
      setAquarelleStrokeColorFilter('#00BB00');
      resetAquarelleStrokeFineFilters();
      expect(aquarelleStrokeColorFilter.value).toBe('all');
    } finally {
      dispose();
      resetAquarelleStrokeFineFilters();
    }
  });

  it('a stored colour the rows no longer offer resolves to All with no signal write', () => {
    setAquarelleStrokeColorFilter('#00FF00');
    try {
      // Read-only resolution: the dialog DERIVES the effective value; the
      // stored signal is never normalized from a render path.
      expect(resolveStrokeColorFilter('#00FF00', ['#FF0000'])).toBe('all');
      expect(aquarelleStrokeColorFilter.value).toBe('#00FF00');
    } finally {
      resetAquarelleStrokeFineFilters();
    }
  });

  it('both setters are compare-then-write — 1000 identical writes notify zero times', () => {
    let runs = 0;
    const dispose = effect(() => {
      void aquarelleStrokeToolFilter.value;
      void aquarelleStrokeTipFilter.value;
      runs += 1;
    });
    try {
      const before = runs;
      for (let index = 0; index < 1000; index += 1) {
        setAquarelleStrokeToolFilter('all');
        setAquarelleStrokeTipFilter('all');
      }
      expect(runs).toBe(before);
      setAquarelleStrokeToolFilter('brush');
      expect(runs).toBe(before + 1);
      setAquarelleStrokeTipFilter('round');
      expect(runs).toBe(before + 2);
      expect(aquarelleStrokeToolFilter.value).toBe('brush');
      expect(aquarelleStrokeTipFilter.value).toBe('round');
    } finally {
      dispose();
      resetAquarelleStrokeFineFilters();
    }
  });

  it('every select-mode call resets both, including a re-entry while ON and an exit', () => {
    setAquarelleSelectMode(false);
    try {
      setAquarelleStrokeToolFilter('lift');
      setAquarelleStrokeTipFilter('round');
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      expect(aquarelleStrokeTipFilter.value).toBe('all');

      // setScriptSelectMode early-returns here — the reset must precede it.
      setAquarelleStrokeToolFilter('water');
      setAquarelleStrokeTipFilter('water-mop');
      setAquarelleSelectMode(true);
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      expect(aquarelleStrokeTipFilter.value).toBe('all');

      setAquarelleStrokeToolFilter('blender');
      setAquarelleStrokeTipFilter('wc/round-medium');
      setAquarelleSelectMode(false);
      expect(aquarelleStrokeToolFilter.value).toBe('all');
      expect(aquarelleStrokeTipFilter.value).toBe('all');
    } finally {
      setAquarelleSelectMode(false);
      clearScriptStrokeSelection();
    }
  });

  it('an actual type-filter change resets both; an idempotent write keeps them', () => {
    setAquarelleStrokeTypeFilter('all');
    setAquarelleStrokeToolFilter('lift');
    setAquarelleStrokeTipFilter('round');
    setAquarelleStrokeTypeFilter('all');
    expect(aquarelleStrokeToolFilter.value).toBe('lift');
    expect(aquarelleStrokeTipFilter.value).toBe('round');
    setAquarelleStrokeTypeFilter('paint');
    expect(aquarelleStrokeToolFilter.value).toBe('all');
    expect(aquarelleStrokeTipFilter.value).toBe('all');
    setAquarelleStrokeTypeFilter('all');
  });

  it('the fine filters never touch the type filter, the selection or the edition port', () => {
    recordAquarelleStroke(10201, stroke({ points: [point(0.2, 0.5)], playFrame: 960 }));
    setAquarelleSelectMode(true);
    try {
      setScriptStrokeSelection([10201]);
      setAquarelleStrokeToolFilter('lift');
      setAquarelleStrokeTipFilter('round');
      expect(aquarelleStrokeTypeFilter.value).toBe('paint');
      expect([...aquarelleSelectedStrokeMutationIds.value]).toEqual([10201]);
      // The overlay/hit-test port keeps the TYPE filter law only.
      expect(
        aquarelleScriptStrokeEditionPort.listStrokes(960, SHEET).map((entry) => entry.mutationId),
      ).toEqual([10201]);
    } finally {
      clearScriptStrokeSelection();
      setAquarelleSelectMode(false);
    }
  });
});

// ============================================================
//  61-31 (G-20) — the curve-mode batch edit. The mode is an
//  EVALUATION MODE over the authored anchors: flipping it
//  re-samples the points from the new evaluation at the stroke's
//  PRESERVED sample count (62-01 D-07/D-08) but never re-rolls the
//  stochastic texture (no seed-salt bump), and the whole selection
//  is ONE history entry.
// ============================================================

/** An authored path with one off-curve bezier anchor, so spline differs from bezier. */
const CURVE_ANCHORS: readonly AquarelleAnchor[] = [
  { x: 0.2, y: 0.5, kind: 'auto' },
  { x: 0.5, y: 0.5, kind: 'bezier', in: { x: 0.4, y: 0.9 }, out: { x: 0.6, y: 0.1 } },
  { x: 0.8, y: 0.5, kind: 'auto' },
];

/** The evaluated spine of one mode: spline reads the derived-auto view. */
function evaluationSpine(
  anchors: readonly AquarelleAnchor[],
  mode: 'bezier' | 'spline',
): readonly { readonly x: number; readonly y: number }[] {
  const source = mode === 'spline'
    ? anchors.map((anchor) => ({
        x: anchor.x,
        y: anchor.y,
        kind: 'auto' as const,
        ...(anchor.width === undefined ? {} : { width: anchor.width }),
      }))
    : anchors;
  return sampleVectorPath(source).points;
}

/** The draw-time sample list of one evaluation mode (the mint, 62-01 untouched). */
function sampledModePoints(
  anchors: readonly AquarelleAnchor[],
  mode: 'bezier' | 'spline',
): readonly AquarellePoint[] {
  const sampled = resampleVectorPaintPoints(evaluationSpine(anchors, mode));
  const pressures = vectorSpinePressures(sampled);
  return sampled.map((p, index) => ({
    ...point(p.x, p.y),
    p: pressures[index]!,
  }));
}

/**
 * The 62-01 D-07/D-08 edit seam: the PRESERVED count, spread evenly by arc
 * length over the mode's spine. Written out here so the pin does not import
 * the law it checks.
 */
function arcStations(
  anchors: readonly AquarelleAnchor[],
  mode: 'bezier' | 'spline',
  count: number,
): readonly AquarellePoint[] {
  const spine = evaluationSpine(anchors, mode);
  const cumulative: number[] = [0];
  for (let index = 1; index < spine.length; index += 1) {
    cumulative.push(
      cumulative[index - 1]! +
        Math.hypot(
          spine[index]!.x - spine[index - 1]!.x,
          spine[index]!.y - spine[index - 1]!.y,
        ),
    );
  }
  const total = cumulative[cumulative.length - 1]!;
  const pointAt = (target: number): { x: number; y: number } => {
    if (!(total > 0) || target <= 0) return { ...spine[0]! };
    if (target >= total) return { ...spine[spine.length - 1]! };
    let low = 0;
    let high = cumulative.length - 1;
    while (low + 1 < high) {
      const middle = (low + high) >> 1;
      if (cumulative[middle]! <= target) low = middle;
      else high = middle;
    }
    const span = cumulative[high]! - cumulative[low]!;
    const t = span > 0 ? (target - cumulative[low]!) / span : 0;
    const from = spine[low]!;
    const to = spine[high]!;
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  };
  return Array.from({ length: count }, (_, index) => ({
    ...pointAt(count === 1 ? 0 : (index / (count - 1)) * total),
    p: -1,
    tx: 0,
    ty: 0,
    tw: 0,
  }));
}

/** A recorded vector stroke; the salt proves a mode flip cannot re-roll the seed. */
function curveStroke(mutationId: number): AquarelleStroke {
  return {
    ...stroke({ points: sampledModePoints(CURVE_ANCHORS, 'bezier'), playFrame: 901 }),
    mutationId,
    anchors: CURVE_ANCHORS,
    params: { size: 12, [PAINT_SEED_SALT_PARAM]: 7 },
  };
}

describe('61-31 curve-mode batch edit (G-20)', () => {
  it('records two strokes in ONE edit, and one undo restores both', () => {
    const control = 63101;
    const first = 63103;
    const second = 63105;
    recordAquarelleStroke(control, curveStroke(control));
    recordAquarelleStroke(first, curveStroke(first));
    recordAquarelleStroke(second, curveStroke(second));
    const firstStroke = getRecordedAquarelleStroke(first)!;
    const secondStroke = getRecordedAquarelleStroke(second)!;
    const firstEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), first);
    const secondEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), second);

    // A one-stroke control edit gives the ledger's current id.
    const controlEditId = beginAquarelleCurveModeEdit([control], 'spline');
    expect(controlEditId).not.toBeNull();

    const batchEditId = beginAquarelleCurveModeEdit([first, second], 'spline');
    expect(batchEditId).not.toBeNull();
    // The id counter advanced by EXACTLY one for the two-stroke batch.
    expect(batchEditId).toBe(controlEditId! + 1);
    expect(getRecordedAquarelleStroke(first)!.curveMode).toBe('spline');
    expect(getRecordedAquarelleStroke(second)!.curveMode).toBe('spline');
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), first).engine.curveMode)
      .toBe('spline');
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), second).engine.curveMode)
      .toBe('spline');

    // ONE undo restores both strokes and both payload entries.
    expect(restoreAquarelleEditSnapshot(batchEditId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(first)).toBe(firstStroke);
    expect(getRecordedAquarelleStroke(second)).toBe(secondStroke);
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), first)).toBe(firstEntry);
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), second)).toBe(secondEntry);
    expect('curveMode' in getRecordedAquarelleStroke(first)!).toBe(false);
  });

  it('a repeat press stores nothing; switching back drops the key and keeps the count', () => {
    const id = 63111;
    const other = 63113;
    recordAquarelleStroke(id, curveStroke(id));
    recordAquarelleStroke(other, curveStroke(other));
    const before = getRecordedAquarelleStroke(id)!;
    const recordedCount = before.points.length;

    const firstEditId = beginAquarelleCurveModeEdit([id], 'spline');
    expect(firstEditId).not.toBeNull();
    // Spline re-samples from the derived evaluation at the PRESERVED count,
    // evenly by arc length (62-01 D-07/D-08); the draw-time mint is untouched.
    expect(getRecordedAquarelleStroke(id)!.points).toHaveLength(recordedCount);
    expect(getRecordedAquarelleStroke(id)!.points)
      .toEqual(arcStations(CURVE_ANCHORS, 'spline', recordedCount));
    expect(getRecordedAquarelleStroke(id)!.points).not.toEqual(before.points);

    // Pressing the mode the stroke already holds returns null and writes nothing.
    const unchanged = getRecordedAquarelleStroke(id)!;
    const unchangedEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), id);
    expect(beginAquarelleCurveModeEdit([id], 'spline')).toBeNull();
    expect(getRecordedAquarelleStroke(id)).toBe(unchanged);
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), id)).toBe(unchangedEntry);
    // No history entry was consumed: the next accepted flip is EXACTLY one id later.
    const nextEditId = beginAquarelleCurveModeEdit([other], 'spline');
    expect(nextEditId).toBe(firstEditId! + 1);

    // Switching back to bezier drops the key and re-derives the authored
    // geometry at the same PRESERVED count (D-08) — the edit seam never
    // restores the draw-time hand-cadence samples, it redistributes them.
    const backEditId = beginAquarelleCurveModeEdit([id], 'bezier');
    expect(backEditId).not.toBeNull();
    const restored = getRecordedAquarelleStroke(id)!;
    expect('curveMode' in restored).toBe(false);
    expect(restored.anchors).toEqual(CURVE_ANCHORS);
    expect(restored.points).toHaveLength(recordedCount);
    expect(restored.points).toEqual(arcStations(CURVE_ANCHORS, 'bezier', recordedCount));
    expect(restored.points).not.toEqual(before.points);
    expect('curveMode' in strokeEntryAt(getRecordedAquarellePayloadTimeline(), id).engine)
      .toBe(false);
  });

  it('never re-rolls the paint: the flip leaves traceSeed and the salt untouched', () => {
    const id = 63121;
    recordAquarelleStroke(id, curveStroke(id));
    const beforeStroke = getRecordedAquarelleStroke(id)!;
    const beforeSeed = entrySeed(id);
    // The 7 salt is folded into the seed, so a re-roll would change this value.
    expect(beforeSeed).toBe(expectedSaltedSeed(id, 7));

    const editId = beginAquarelleCurveModeEdit([id], 'spline');
    expect(editId).not.toBeNull();
    expect(getRecordedAquarelleStroke(id)!.curveMode).toBe('spline');
    expect(entrySeed(id)).toBe(beforeSeed);
    // The params object (and its salt key) is the same reference — never re-seeded.
    expect(getRecordedAquarelleStroke(id)!.params).toBe(beforeStroke.params);
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(id)!.params)).toBe(7);
  });
});

// ============================================================
//  quick 261130-rvr — the per-stroke visibility eye's edit door.
//
//  ONE marker-only snapshot pair = one undo entry. The paint
//  inputs and the seed are never touched: an unhide must replay
//  the identical texture (the curve-mode no-bump precedent).
// ============================================================

describe('quick 261130-rvr visibility edit (Studio eye)', () => {
  it('stores ONE edit and one undo restores the stroke reference-identically', () => {
    const id = 64101;
    recordAquarelleStroke(id, stroke({ points: [point(0.2, 0.5)], playFrame: 940 }));
    const beforeStroke = getRecordedAquarelleStroke(id)!;
    const beforeEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), id);

    const editId = beginAquarelleVisibilityEdit([id], true);
    expect(editId).not.toBeNull();
    expect(getRecordedAquarelleStroke(id)!.hidden).toBe(true);
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), id).engine.hidden).toBe(true);

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(id)).toBe(beforeStroke);
    expect(strokeEntryAt(getRecordedAquarellePayloadTimeline(), id)).toBe(beforeEntry);
    expect('hidden' in getRecordedAquarelleStroke(id)!).toBe(false);
  });

  it('a repeat press stores nothing; a show consumes exactly one next id', () => {
    const id = 64111;
    recordAquarelleStroke(id, stroke({ points: [point(0.2, 0.5)], playFrame: 941 }));
    const firstEditId = beginAquarelleVisibilityEdit([id], true);
    expect(firstEditId).not.toBeNull();
    // Pressing the state the stroke already holds returns null and writes nothing.
    expect(beginAquarelleVisibilityEdit([id], true)).toBeNull();
    expect(getRecordedAquarelleStroke(id)!.hidden).toBe(true);
    // No history entry was consumed: the next accepted flip is EXACTLY one id later.
    const showEditId = beginAquarelleVisibilityEdit([id], false);
    expect(showEditId).toBe(firstEditId! + 1);
    expect('hidden' in getRecordedAquarelleStroke(id)!).toBe(false);
  });

  it('never re-rolls the paint: hide+show leaves traceSeed and params untouched', () => {
    const id = 64121;
    recordAquarelleStroke(id, {
      ...stroke({ points: [point(0.2, 0.5)], playFrame: 942 }),
      params: { size: 12, [PAINT_SEED_SALT_PARAM]: 7 },
    });
    const beforeStroke = getRecordedAquarelleStroke(id)!;
    const beforeSeed = entrySeed(id);
    // The 7 salt is folded into the seed, so a re-roll would change this value.
    expect(beforeSeed).toBe(expectedSaltedSeed(id, 7));

    expect(beginAquarelleVisibilityEdit([id], true)).not.toBeNull();
    expect(entrySeed(id)).toBe(beforeSeed);
    expect(beginAquarelleVisibilityEdit([id], false)).not.toBeNull();

    expect(entrySeed(id)).toBe(beforeSeed);
    // The params object (and its salt key) is the same reference — never re-seeded.
    expect(getRecordedAquarelleStroke(id)!.params).toBe(beforeStroke.params);
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(id)!.params)).toBe(7);
  });

  it('refuses empty batches and an in-flight script edit', () => {
    expect(beginAquarelleVisibilityEdit([], true)).toBeNull();
    const id = 64131;
    recordAquarelleStroke(id, stroke({ points: [point(0.2, 0.5)], playFrame: 943 }));
    setAquarelleScriptEditInFlight(true);
    try {
      expect(beginAquarelleVisibilityEdit([id], true)).toBeNull();
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
    expect('hidden' in getRecordedAquarelleStroke(id)!).toBe(false);
  });
});

// ============================================================
//  quick 261130-rvr — hidden strokes stay off the canvas. The
//  render predicate never reaches these laws: a hidden stroke is
//  not a hit target, not a lasso target, and still a listing row
//  (the modal eye is its only handle).
// ============================================================

describe('quick 261130-rvr hidden strokes are not canvas targets', () => {
  it('the hit-test skips a hidden stroke and hits the visible one underneath', () => {
    const hiddenId = 64201;
    const visibleId = 64202;
    // Same geometry; the hidden stroke is recorded LAST, so it owns the
    // newest-first hit until the eye hides it.
    recordAquarelleStroke(
      visibleId,
      stroke({ points: [point(0.2, 0.5), point(0.8, 0.5)], playFrame: 945, size: 40 }),
    );
    recordAquarelleStroke(
      hiddenId,
      stroke({ points: [point(0.2, 0.5), point(0.8, 0.5)], playFrame: 945, size: 40 }),
    );
    // uv (0.5, 0.5) → canvas px (200, 100) — dead on both ribbons.
    expect(hitTestAquarelleStroke({ x: 200, y: 100 }, 945, SHEET)).toBe(hiddenId);
    expect(updateAquarelleStrokesHiddenInScript([hiddenId], true)).toBe(1);
    expect(hitTestAquarelleStroke({ x: 200, y: 100 }, 945, SHEET)).toBe(visibleId);
  });

  it('keeps the hidden row in the listing with its marker and geometry', () => {
    const id = 64211;
    recordAquarelleStroke(id, stroke({ points: [point(0.5, 0.5)], playFrame: 946, size: 40 }));
    const beforeEntry = listSelectableAquarelleStrokes(946, SHEET).find(
      (entry) => entry.mutationId === id,
    )!;
    expect(beforeEntry.hidden).toBeUndefined();

    expect(updateAquarelleStrokesHiddenInScript([id], true)).toBe(1);
    const listed = listSelectableAquarelleStrokes(946, SHEET).find(
      (entry) => entry.mutationId === id,
    );
    expect(listed).toBeDefined();
    expect(listed!.hidden).toBe(true);
    // The marker never re-stacks or re-geometries the row.
    expect(listed!.serial).toBe(beforeEntry.serial);
    expect(listed!.stackPosition).toBe(beforeEntry.stackPosition);
    expect(listed!.pointsPx).toEqual(beforeEntry.pointsPx);
  });

  it('the lasso never selects a hidden stroke', () => {
    const hiddenId = 64221;
    const visibleId = 64222;
    recordAquarelleStroke(
      hiddenId,
      stroke({ points: [point(0.5, 0.5)], playFrame: 947, size: 12 }),
    );
    recordAquarelleStroke(
      visibleId,
      stroke({ points: [point(0.5, 0.5)], playFrame: 947, size: 12 }),
    );
    // A whole-sheet loop: every listed stroke's footprint lies fully inside.
    const WHOLE: readonly CanvasPoint[] = [
      { x: 2, y: 2 },
      { x: 398, y: 2 },
      { x: 398, y: 198 },
      { x: 2, y: 198 },
    ];
    expect(lassoSelectAquarelleStrokes(WHOLE, 947, SHEET, 'paint')).toEqual([
      hiddenId,
      visibleId,
    ]);
    expect(updateAquarelleStrokesHiddenInScript([hiddenId], true)).toBe(1);
    expect(lassoSelectAquarelleStrokes(WHOLE, 947, SHEET, 'paint')).toEqual([visibleId]);
  });
});

// ============================================================
//  quick 261111-t74 — a selection brush patch is one script
//  edit.
//
//  `brushId` and `toolOverrides` join the appearance patch so a
//  brush pick can commit onto the selection through the SAME
//  one-edit / one-undo door (`beginAquarelleAppearanceEdit`), and
//  a peek-only selection edit port forwards the selected ids to
//  the Studio's shipped appearance handler. No UI consumer is
//  wired in this quick — this is data plumbing.
// ============================================================

describe('quick 261111-t74 — a selection brush patch is one script edit', () => {
  afterEach(() => {
    // The port is a plain module variable: a leaked fake would forward the
    // NEXT case's commit. Clear it before the mode reset.
    setAquarelleSelectionEditPort(null);
    setAquarelleSelectMode(false);
    clearScriptStrokeSelection();
  });

  it('a brush-only patch writes the id on the stroke and both entry slots, one bump', () => {
    recordAquarelleStroke(10301, stroke({
      points: [point(0.1, 0.4), point(0.3, 0.6)],
      playFrame: 731,
      size: 12,
      timestamp: 10,
      diffusionFrames: 42,
      brushId: 'round',
    }));
    const before = getRecordedAquarelleStroke(10301)!;
    const eventsBefore = [...getRecordedAquarellePayloadTimeline()];
    const indexBefore = entryIndexOf(eventsBefore, 10301);
    const entryBefore = strokeEntryAt(eventsBefore, 10301);
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(updateAquarelleStrokesInScript([10301], { brushId: 'bristle-round' })).toBe(1);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    const after = getRecordedAquarelleStroke(10301)!;
    expect(after).not.toBe(before);
    expect(after.brushId).toBe('bristle-round');
    // Appearance data only: points, params, colour and the measured cuisson
    // survive the write untouched.
    expect(after.params).toEqual(before.params);
    expect(after.color).toBe(before.color);
    expect(after.points).toBe(before.points);
    expect(after.diffusionFrames).toBe(42);
    expect(after.timestamp).toBe(10);

    const eventsAfter = getRecordedAquarellePayloadTimeline();
    expect(eventsAfter).toHaveLength(eventsBefore.length);
    // The regenerated entry lands on the SAME index (replay order preserved).
    expect(entryIndexOf(eventsAfter, 10301)).toBe(indexBefore);
    const entryAfter = strokeEntryAt(eventsAfter, 10301);
    expect(entryAfter).not.toBe(entryBefore);
    expect(entryAfter.brushId).toBe('bristle-round');
    expect(entryAfter.engine.brushId).toBe('bristle-round');
    expect(entryAfter.pts).toEqual(entryBefore.pts);
    expect(entryAfter.ticks).toBe(entryBefore.ticks);
    expect(entryAfter.cuisson).toBe(entryBefore.cuisson);
    expect(entryAfter.recordedOrder).toBe(entryBefore.recordedOrder);
  });

  it('accepts a namespaced tip id through the findTip branch', () => {
    recordAquarelleStroke(10306, stroke({
      points: [point(0.2, 0.5)],
      playFrame: 732,
      brushId: 'round',
    }));
    expect(updateAquarelleStrokesInScript([10306], { brushId: 'wc/round-small' })).toBe(1);
    expect(getRecordedAquarelleStroke(10306)!.brushId).toBe('wc/round-small');
    const entry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 10306);
    expect(entry.brushId).toBe('wc/round-small');
    expect(entry.engine.brushId).toBe('wc/round-small');
  });

  it('an unresolvable brush id refuses the WHOLE batch before any write', () => {
    recordAquarelleStroke(10302, stroke({ points: [point(0.3, 0.5)], playFrame: 733 }));
    const before = getRecordedAquarelleStroke(10302)!;
    const revisionBefore = aquarelleStrokesRevision.value;

    // A valid params field never rescues an invalid brush id.
    expect(
      updateAquarelleStrokesInScript([10302], { params: { load: 70 }, brushId: 'not-a-brush' }),
    ).toBe(0);
    expect(updateAquarelleStrokesInScript([10302], { brushId: '' })).toBe(0);
    expect(
      updateAquarelleStrokesInScript([10302], { brushId: 42 as unknown as string }),
    ).toBe(0);

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(10302)).toBe(before);
    expect(getRecordedAquarelleStroke(10302)!.params).toEqual({ size: 12 });
    expect(getRecordedAquarelleStroke(10302)!.brushId).toBe('round');
  });

  it('a brush id the stroke already carries is a no-op — zero, no bump', () => {
    recordAquarelleStroke(10307, stroke({
      points: [point(0.4, 0.5)],
      playFrame: 734,
      brushId: 'round',
    }));
    const before = getRecordedAquarelleStroke(10307)!;
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(updateAquarelleStrokesInScript([10307], { brushId: 'round' })).toBe(0);

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(10307)).toBe(before);
  });

  it('a two-stroke brush change is ONE edit whose undo restores both by reference', () => {
    recordAquarelleStroke(10304, stroke({ points: [point(0.1, 0.5)], playFrame: 735 }));
    recordAquarelleStroke(10305, stroke({ points: [point(0.2, 0.5)], playFrame: 735 }));
    const firstBefore = getRecordedAquarelleStroke(10304)!;
    const secondBefore = getRecordedAquarelleStroke(10305)!;

    const editId = beginAquarelleAppearanceEdit([10304, 10305], { brushId: 'bristle-round' });
    expect(editId).not.toBeNull();
    expect(getRecordedAquarelleStroke(10304)).not.toBe(firstBefore);
    expect(getRecordedAquarelleStroke(10304)!.brushId).toBe('bristle-round');
    expect(getRecordedAquarelleStroke(10305)!.brushId).toBe('bristle-round');

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(10304)).toBe(firstBefore);
    expect(getRecordedAquarelleStroke(10305)).toBe(secondBefore);
  });

  it('the active probe needs Select mode on AND a non-empty selection', () => {
    recordAquarelleStroke(10308, stroke({ points: [point(0.5, 0.5)], playFrame: 736 }));
    setAquarelleSelectMode(false);
    setScriptStrokeSelection([10308]);
    expect(aquarelleSelectionEditActive()).toBe(false);

    setAquarelleSelectMode(true);
    clearScriptStrokeSelection();
    expect(aquarelleSelectionEditActive()).toBe(false);

    setScriptStrokeSelection([10308]);
    expect(aquarelleSelectionEditActive()).toBe(true);
  });

  it('the active probe is peek-only — a selection change never re-runs the effect', () => {
    recordAquarelleStroke(10309, stroke({ points: [point(0.6, 0.5)], playFrame: 737 }));
    setAquarelleSelectMode(true);
    let runs = 0;
    const dispose = effect(() => {
      aquarelleSelectionEditActive();
      runs += 1;
    });
    try {
      expect(runs).toBe(1);
      setScriptStrokeSelection([10309]);
      expect(runs).toBe(1);
    } finally {
      dispose();
    }
  });

  it('returns a no-attempt null when inactive or when no port is registered', () => {
    recordAquarelleStroke(10303, stroke({ points: [point(0.7, 0.5)], playFrame: 738 }));
    setAquarelleSelectionEditPort({
      applyAppearance: () => Promise.resolve(true),
    });

    // Select mode off, non-empty selection.
    setAquarelleSelectMode(false);
    setScriptStrokeSelection([10303]);
    expect(commitAquarelleSelectionAppearance({ brushId: 'bristle-round' })).toBeNull();

    // Select mode on, empty selection.
    setAquarelleSelectMode(true);
    clearScriptStrokeSelection();
    expect(commitAquarelleSelectionAppearance({ brushId: 'bristle-round' })).toBeNull();

    // Live selection, no registered port.
    setScriptStrokeSelection([10303]);
    setAquarelleSelectionEditPort(null);
    expect(commitAquarelleSelectionAppearance({ brushId: 'bristle-round' })).toBeNull();
  });

  it('forwards a snapshotted id list and the same patch to the registered port', () => {
    recordAquarelleStroke(10341, stroke({ points: [point(0.1, 0.5)], playFrame: 739 }));
    recordAquarelleStroke(10342, stroke({ points: [point(0.2, 0.5)], playFrame: 739 }));
    setAquarelleSelectMode(true);
    setScriptStrokeSelection([10341, 10342]);

    const calls: Array<{ ids: readonly number[]; patch: ScriptStrokeAppearancePatch }> = [];
    const result = Promise.resolve(true);
    const port: AquarelleSelectionEditPort = {
      applyAppearance: (ids, patch) => {
        calls.push({ ids, patch });
        return result;
      },
    };
    setAquarelleSelectionEditPort(port);

    const patch: ScriptStrokeAppearancePatch = { brushId: 'bristle-round' };
    expect(commitAquarelleSelectionAppearance(patch)).toBe(result);
    // Clearing the selection AFTER the call cannot change the forwarded ids.
    clearScriptStrokeSelection();

    expect(calls).toHaveLength(1);
    expect(calls[0]!.ids).toEqual([10341, 10342]);
    expect(calls[0]!.patch).toBe(patch);
  });

  it('a partial bag on an absent basis materialises all eight multipliers', () => {
    recordAquarelleStroke(10310, stroke({ points: [point(0.1, 0.5)], playFrame: 740 }));
    const before = getRecordedAquarelleStroke(10310)!;
    expect('toolOverrides' in before).toBe(false);

    expect(updateAquarelleStrokesInScript([10310], { toolOverrides: { aspect: 2 } })).toBe(1);

    const bag = getRecordedAquarelleStroke(10310)!.toolOverrides;
    expect(bag).toEqual({ ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 });
    expect(Object.keys(bag!).sort()).toEqual(Object.keys(NEUTRAL_TOOL_OVERRIDES).sort());
    const entry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), 10310);
    expect(entry.toolOverrides).toEqual({ ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 });
    expect(entry.engine.toolOverrides).toEqual({ ...NEUTRAL_TOOL_OVERRIDES, aspect: 2 });
  });

  it('the merge preserves fields the patch does not name', () => {
    recordAquarelleStroke(10311, stroke({
      points: [point(0.2, 0.5)],
      playFrame: 741,
      toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES, grain: 1.5 },
    }));

    expect(updateAquarelleStrokesInScript([10311], { toolOverrides: { aspect: 2 } })).toBe(1);

    const bag = getRecordedAquarelleStroke(10311)!.toolOverrides!;
    expect(bag.grain).toBe(1.5);
    expect(bag.aspect).toBe(2);
    expect(bag).toEqual({ ...NEUTRAL_TOOL_OVERRIDES, grain: 1.5, aspect: 2 });
  });

  it('a non-finite multiplier refuses the WHOLE batch before any write', () => {
    recordAquarelleStroke(10312, stroke({ points: [point(0.3, 0.5)], playFrame: 742 }));
    const before = getRecordedAquarelleStroke(10312)!;
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(
      updateAquarelleStrokesInScript([10312], {
        params: { load: 70 },
        toolOverrides: { aspect: Number.NaN },
      }),
    ).toBe(0);
    expect(
      updateAquarelleStrokesInScript([10312], {
        toolOverrides: { aspect: Number.POSITIVE_INFINITY },
      }),
    ).toBe(0);

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(10312)).toBe(before);
    expect(getRecordedAquarelleStroke(10312)!.params).toEqual({ size: 12 });
  });

  it('an unknown multiplier name is refused rather than stored', () => {
    recordAquarelleStroke(10313, stroke({ points: [point(0.4, 0.5)], playFrame: 743 }));
    const before = getRecordedAquarelleStroke(10313)!;
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(
      updateAquarelleStrokesInScript([10313], {
        // `roughness` is a real BrushPreset field but not one of the eight.
        toolOverrides: { roughness: 1 } as unknown as Partial<AquarelleToolOverrides>,
      }),
    ).toBe(0);

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(10313)).toBe(before);
    expect('toolOverrides' in getRecordedAquarelleStroke(10313)!).toBe(false);
  });

  it('a neutral or empty multiplier patch is a no-op and materialises no bag', () => {
    recordAquarelleStroke(10314, stroke({ points: [point(0.5, 0.5)], playFrame: 744 }));
    const before = getRecordedAquarelleStroke(10314)!;
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(updateAquarelleStrokesInScript([10314], { toolOverrides: { aspect: 1 } })).toBe(0);
    expect(updateAquarelleStrokesInScript([10314], { toolOverrides: {} })).toBe(0);

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(getRecordedAquarelleStroke(10314)).toBe(before);
    expect('toolOverrides' in getRecordedAquarelleStroke(10314)!).toBe(false);
  });

  it('one call writes brush, multipliers and params with exactly one bump', () => {
    recordAquarelleStroke(10315, stroke({
      points: [point(0.6, 0.5)],
      playFrame: 745,
      brushId: 'round',
    }));
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(
      updateAquarelleStrokesInScript([10315], {
        brushId: 'bristle-round',
        toolOverrides: { aspect: 1.4 },
        params: { load: 70 },
      }),
    ).toBe(1);
    expect(aquarelleStrokesRevision.value).toBe(revisionBefore + 1);

    const after = getRecordedAquarelleStroke(10315)!;
    expect(after.brushId).toBe('bristle-round');
    expect(after.params.load).toBe(70);
    expect(after.toolOverrides).toEqual({ ...NEUTRAL_TOOL_OVERRIDES, aspect: 1.4 });
  });

  it('a brush + multiplier edit restores the pre-edit bag by reference on undo', () => {
    recordAquarelleStroke(10317, stroke({
      points: [point(0.7, 0.5)],
      playFrame: 746,
      toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES, grain: 1.5 },
    }));
    const before = getRecordedAquarelleStroke(10317)!;

    const editId = beginAquarelleAppearanceEdit([10317], {
      brushId: 'bristle-round',
      toolOverrides: { aspect: 1.4 },
    });
    expect(editId).not.toBeNull();
    expect(getRecordedAquarelleStroke(10317)).not.toBe(before);

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(10317)).toBe(before);
    expect(getRecordedAquarelleStroke(10317)!.toolOverrides).toBe(before.toolOverrides);
  });

  it('a brush change re-rolls the paint seed inside the SAME edit, and undo restores it', () => {
    // The salt is seeded on the RECORDED stroke (the local `stroke()` helper
    // writes `params: { size }` alone); `paintSeedVariation` is a patch field
    // only, so the shipped appearance door's re-roll must see this salt.
    recordAquarelleStroke(10320, saltedStroke({
      points: [point(0.1, 0.5)],
      playFrame: 820,
      salt: 0,
    }));
    const before = getRecordedAquarelleStroke(10320)!;
    expect(paintSeedSaltOf(before.params)).toBe(0);

    const editId = beginAquarelleAppearanceEdit([10320], { brushId: 'bristle-round' });
    expect(editId).not.toBeNull();
    const after = getRecordedAquarelleStroke(10320)!;
    expect(after.brushId).toBe('bristle-round');
    // The brush change rides the appearance door's seed re-roll (0 -> 1).
    expect(paintSeedSaltOf(after.params)).toBe(1);

    expect(restoreAquarelleEditSnapshot(editId!, 'undo')).not.toBeNull();
    expect(getRecordedAquarelleStroke(10320)).toBe(before);
    expect(paintSeedSaltOf(getRecordedAquarelleStroke(10320)!.params)).toBe(0);
  });
});

// ============================================================
//  quick 261124-0l5 — Apply pastes the copied script.
//
//  A paste is ONE undoable script mutation: the destination frame's
//  existing strokes are soft-deleted (tombstoned, anchors kept) and
//  the copied strokes are recorded under FRESH ids, both inside one
//  before/after edit. The caller owns the bake; a failed bake rolls
//  the script back unconditionally (a rollback, not an undo). Module
//  state is global — the 6201xx id band and the 970+ frames are
//  exclusive to this describe.
// ============================================================

describe('261124-0l5 paste-as-one-edit', () => {
  function liveFrameStrokeIds(playFrame: number): number[] {
    const ids: number[] = [];
    for (const event of getAquarelleEventsForFrame(playFrame)) {
      if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
      const mutationId = (event.engine as { mutationId?: number }).mutationId;
      if (mutationId !== undefined) ids.push(mutationId);
    }
    return ids;
  }

  it('records the paste as one edit: the replace is tombstoned and undo restores both sides', () => {
    recordAquarelleStroke(620101, stroke({ points: [point(0.1, 0.5)], playFrame: 970 }));
    const oldStroke = getRecordedAquarelleStroke(620101)!;

    const editId = beginAquarelleScriptPasteEdit(() => {
      deleteAquarelleStrokesFromScript([620101]);
      recordAquarelleStroke(620102, stroke({ points: [point(0.9, 0.5)], playFrame: 970 }));
      return 1;
    });

    expect(typeof editId).toBe('number');
    expect(isAquarelleStrokeDeleted(620101)).toBe(true);
    expect(liveFrameStrokeIds(970)).toEqual([620102]);
    // The tombstone keeps the old stroke's registry entry (undo material).
    expect(getRecordedAquarelleStroke(620101)).toBe(oldStroke);

    expect(restoreAquarelleEditSnapshot(editId as number, 'undo')).not.toBeNull();
    expect(isAquarelleStrokeDeleted(620101)).toBe(false);
    expect(liveFrameStrokeIds(970)).toEqual([620101]);
    expect(getRecordedAquarelleStroke(620101)).toBe(oldStroke);
    expect(getRecordedAquarelleStroke(620102)).toBeUndefined();
  });

  it('a write that records nothing restores the pre-paste script (a Dry-only paste never wipes)', () => {
    recordAquarelleStroke(620103, stroke({ points: [point(0.2, 0.5)], playFrame: 971 }));
    const oldStroke = getRecordedAquarelleStroke(620103)!;

    const editId = beginAquarelleScriptPasteEdit(() => {
      deleteAquarelleStrokesFromScript([620103]);
      return 0;
    });

    expect(editId).toBeNull();
    expect(isAquarelleStrokeDeleted(620103)).toBe(false);
    expect(getRecordedAquarelleStroke(620103)).toBe(oldStroke);
    expect(liveFrameStrokeIds(971)).toEqual([620103]);
  });

  it('a write that changes nothing at all refuses without a revision bump', () => {
    recordAquarelleStroke(620104, stroke({ points: [point(0.3, 0.5)], playFrame: 972 }));
    const revisionBefore = aquarelleStrokesRevision.value;

    expect(beginAquarelleScriptPasteEdit(() => 0)).toBeNull();

    expect(aquarelleStrokesRevision.value).toBe(revisionBefore);
    expect(isAquarelleStrokeDeleted(620104)).toBe(false);
    expect(liveFrameStrokeIds(972)).toEqual([620104]);
  });

  it('a throwing write rethrows and restores the pre-paste timeline', () => {
    recordAquarelleStroke(620105, stroke({ points: [point(0.4, 0.5)], playFrame: 973 }));

    expect(() => beginAquarelleScriptPasteEdit(() => {
      deleteAquarelleStrokesFromScript([620105]);
      recordAquarelleStroke(620106, stroke({ points: [point(0.6, 0.5)], playFrame: 973 }));
      throw new Error('bake exploded');
    })).toThrow('bake exploded');

    expect(isAquarelleStrokeDeleted(620105)).toBe(false);
    expect(liveFrameStrokeIds(973)).toEqual([620105]);
    expect(getRecordedAquarelleStroke(620106)).toBeUndefined();
  });

  it('refuses while a script edit is in flight and runs no write', () => {
    recordAquarelleStroke(620107, stroke({ points: [point(0.5, 0.5)], playFrame: 974 }));
    let writeCalls = 0;
    setAquarelleScriptEditInFlight(true);
    try {
      expect(beginAquarelleScriptPasteEdit(() => {
        writeCalls += 1;
        return 1;
      })).toBeNull();
    } finally {
      setAquarelleScriptEditInFlight(false);
    }
    expect(writeCalls).toBe(0);
    expect(liveFrameStrokeIds(974)).toEqual([620107]);
  });

  it('rolls the before side back unconditionally; a plain undo fails closed after a later mutation', () => {
    recordAquarelleStroke(620108, stroke({ points: [point(0.1, 0.25)], playFrame: 975 }));
    const oldStroke = getRecordedAquarelleStroke(620108)!;

    const editId = beginAquarelleScriptPasteEdit(() => {
      deleteAquarelleStrokesFromScript([620108]);
      recordAquarelleStroke(620109, stroke({ points: [point(0.8, 0.25)], playFrame: 975 }));
      return 1;
    }) as number;
    expect(isAquarelleStrokeDeleted(620108)).toBe(true);

    // A LATER script mutation bumps the revision — the authority guard fails
    // closed, so a plain undo can never roll a failed paste back.
    recordAquarelleStroke(620110, stroke({ points: [point(0.7, 0.75)], playFrame: 976 }));
    expect(restoreAquarelleEditSnapshot(editId, 'undo')).toBeNull();

    // The rollback bypasses the authority: the pre-paste script is back,
    // wholesale (the engine is locked for the whole bake, so nothing can have
    // been recorded after the paste).
    expect(rollbackAquarelleScriptPasteEdit(editId)).toBe(true);
    expect(isAquarelleStrokeDeleted(620108)).toBe(false);
    expect(getRecordedAquarelleStroke(620108)).toBe(oldStroke);
    expect(liveFrameStrokeIds(975)).toEqual([620108]);
    expect(getRecordedAquarelleStroke(620109)).toBeUndefined();
    expect(getRecordedAquarelleStroke(620110)).toBeUndefined();

    expect(rollbackAquarelleScriptPasteEdit(999999)).toBe(false);
  });
});
