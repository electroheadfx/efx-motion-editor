// @vitest-environment node
// ============================================================
//  quick 261130-rvr — the per-stroke visibility marker.
//
//  `hidden` is a RENDER-INPUT marker on the recorded script
//  stroke, exactly like `smoothRelief`/`vectorDrawn`: present
//  must be `true`, absent means visible, and a visible record
//  carries NO key. The visibility edit is marker-only: the
//  stroke is rebuilt by spread with ONLY the marker added or
//  removed at the SAME payloadTimeline index, so points, params,
//  anchors, seeds and colour survive untouched (an unhide must
//  replay the identical paint — no seed re-roll).
//
//  ONE predicate governs every script render seam:
//  `isAquarelleEventRenderVisible`. The recorded timeline, the
//  modal listing, the stack order and the frame truth keep the
//  FULL timeline, so a frame whose only stroke is hidden still
//  counts as painted and nothing is deleted.
// ============================================================

import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  type AquarellePayloadEvent,
  type AquarellePoint,
  type AquarelleStroke,
  isAquarelleDryEvent,
  isAquarellePhotoEvent,
} from '@efxlab/efx-watercolor/payload';
import { aquarelleStrokeFromScriptEvent } from '../roto/physicsPaintRotoDuplicateScript';
import {
  aquarelleStrokesRevision,
  emitAquarelleDry,
  getAquarelleEventsForFrame,
  getRecordedAquarellePayloadTimeline,
  getRecordedAquarelleStroke,
  isAquarelleEventRenderVisible,
  markAquarelleStrokeDeleted,
  recordAquarelleStroke,
  resetAquarelleRecordState,
  restoreAquarelleRecordTimeline,
  updateAquarelleStrokesHiddenInScript,
} from './aquarelleRecordState';
import {
  decodeScriptTimelineBinary,
  encodeScriptTimelineBinary,
} from '../performance/scriptTimelineCodec';

function point(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function stroke(
  mutationId: number,
  options: {
    playFrame?: number;
    size?: number;
  } = {},
): AquarelleStroke {
  return {
    tool: 'brush',
    color: '#103c65',
    params: { size: options.size ?? 12 },
    brushId: 'round',
    points: [point(0.05, 0.05), point(0.95, 0.95)],
    mutationId,
    timestamp: mutationId,
    playFrame: options.playFrame ?? 900,
  };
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

function hasOwnHidden(strokeOrEngine: object): boolean {
  return Object.prototype.hasOwnProperty.call(strokeOrEngine, 'hidden');
}

beforeEach(() => {
  resetAquarelleRecordState();
});

describe('261130-rvr updateAquarelleStrokesHiddenInScript', () => {
  it('hides a stroke in place: marker on the record and the projection, same index, one bump', () => {
    const id = 77001;
    const other = 77002;
    recordAquarelleStroke(id, stroke(id));
    recordAquarelleStroke(other, stroke(other));
    const beforeStroke = getRecordedAquarelleStroke(id)!;
    const beforeEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), id);
    const otherEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), other);
    const beforeIndex = entryIndexOf(getRecordedAquarellePayloadTimeline(), id);
    const revision = aquarelleStrokesRevision.value;

    expect(updateAquarelleStrokesHiddenInScript([id], true)).toBe(1);
    expect(aquarelleStrokesRevision.value).toBe(revision + 1);

    const nextStroke = getRecordedAquarelleStroke(id)!;
    expect(nextStroke).not.toBe(beforeStroke);
    expect(nextStroke.hidden).toBe(true);
    // Marker-only: the paint inputs are the SAME references — an unhide must
    // replay texture-identical paint.
    expect(nextStroke.points).toBe(beforeStroke.points);
    expect(nextStroke.params).toBe(beforeStroke.params);
    expect(nextStroke.color).toBe(beforeStroke.color);
    expect(nextStroke.brushId).toBe(beforeStroke.brushId);
    expect(nextStroke.timestamp).toBe(beforeStroke.timestamp);

    const events = getRecordedAquarellePayloadTimeline();
    expect(entryIndexOf(events, id)).toBe(beforeIndex);
    const nextEntry = strokeEntryAt(events, id);
    expect(nextEntry.engine.hidden).toBe(true);
    // The deterministic seed and the geometry are untouched by the marker.
    expect(nextEntry.traceSeed).toBe(beforeEntry.traceSeed);
    expect(nextEntry.pts).toEqual(beforeEntry.pts);
    expect(nextEntry.cuisson).toBe(beforeEntry.cuisson);
    // The sibling stroke is untouched — no marker, same entry reference.
    expect(strokeEntryAt(events, other)).toBe(otherEntry);
    expect(hasOwnHidden(strokeEntryAt(events, other).engine)).toBe(false);
  });

  it('unhides by REMOVING the key — never an undefined residue', () => {
    const id = 77011;
    recordAquarelleStroke(id, stroke(id));
    const beforeStroke = getRecordedAquarelleStroke(id)!;
    const beforeEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), id);

    expect(updateAquarelleStrokesHiddenInScript([id], true)).toBe(1);
    expect(hasOwnHidden(getRecordedAquarelleStroke(id)!)).toBe(true);
    expect(updateAquarelleStrokesHiddenInScript([id], false)).toBe(1);

    const restored = getRecordedAquarelleStroke(id)!;
    expect(hasOwnHidden(restored)).toBe(false);
    expect(restored.points).toBe(beforeStroke.points);
    expect(restored.params).toBe(beforeStroke.params);
    const restoredEntry = strokeEntryAt(getRecordedAquarellePayloadTimeline(), id);
    expect(hasOwnHidden(restoredEntry.engine)).toBe(false);
    expect(restoredEntry.traceSeed).toBe(beforeEntry.traceSeed);
    expect(restoredEntry.pts).toEqual(beforeEntry.pts);
    expect(restoredEntry.cuisson).toBe(beforeEntry.cuisson);
    expect(restoredEntry.recordedOrder).toBe(beforeEntry.recordedOrder);
  });

  it('zero-change and unknown batches refuse with no revision bump', () => {
    const id = 77021;
    recordAquarelleStroke(id, stroke(id));
    // A deleted stroke is not a target (record it BEFORE the baseline so its
    // own record bump cannot contaminate the refusal check below).
    const deleted = 77022;
    recordAquarelleStroke(deleted, stroke(deleted));
    markAquarelleStrokeDeleted(deleted);
    const revision = aquarelleStrokesRevision.value;

    // Already visible: a hide-less show is a no-op.
    expect(updateAquarelleStrokesHiddenInScript([id], false)).toBe(0);
    expect(updateAquarelleStrokesHiddenInScript([], true)).toBe(0);
    expect(updateAquarelleStrokesHiddenInScript([999999], true)).toBe(0);
    // A non-boolean state refuses the whole batch.
    expect(
      updateAquarelleStrokesHiddenInScript([id], undefined as unknown as boolean),
    ).toBe(0);
    expect(updateAquarelleStrokesHiddenInScript([deleted], true)).toBe(0);
    expect(aquarelleStrokesRevision.value).toBe(revision);

    // Hide once (real edit), then a repeat hide is the zero-change case.
    expect(updateAquarelleStrokesHiddenInScript([id], true)).toBe(1);
    const hiddenRevision = aquarelleStrokesRevision.value;
    expect(updateAquarelleStrokesHiddenInScript([id], true)).toBe(0);
    expect(aquarelleStrokesRevision.value).toBe(hiddenRevision);
  });

  it('one batch hides several targets with ONE bump and skips settled ones', () => {
    const first = 77031;
    const second = 77032;
    recordAquarelleStroke(first, stroke(first));
    recordAquarelleStroke(second, stroke(second));
    // A duplicate id never double-counts.
    expect(updateAquarelleStrokesHiddenInScript([first, second, first], true)).toBe(2);
    expect(getRecordedAquarelleStroke(first)!.hidden).toBe(true);
    expect(getRecordedAquarelleStroke(second)!.hidden).toBe(true);

    // Only the still-visible target counts when the batch is mixed. The third
    // stroke is recorded BEFORE the baseline so its own record bump is out.
    const third = 77033;
    recordAquarelleStroke(third, stroke(third));
    const revision = aquarelleStrokesRevision.value;
    expect(updateAquarelleStrokesHiddenInScript([first, third], true)).toBe(1);
    expect(aquarelleStrokesRevision.value).toBe(revision + 1);
    expect(getRecordedAquarelleStroke(third)!.hidden).toBe(true);
  });
});

describe('261130-rvr isAquarelleEventRenderVisible', () => {
  it('is true for Dry and for marker-less strokes, false only for engine.hidden === true', () => {
    const visible = 77041;
    const hidden = 77042;
    recordAquarelleStroke(visible, stroke(visible));
    recordAquarelleStroke(hidden, stroke(hidden));
    expect(updateAquarelleStrokesHiddenInScript([hidden], true)).toBe(1);
    emitAquarelleDry(77);

    const events = getRecordedAquarellePayloadTimeline();
    for (const event of events) {
      if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) {
        expect(isAquarelleEventRenderVisible(event)).toBe(true);
        continue;
      }
      const mutationId = event.engine.mutationId;
      expect(isAquarelleEventRenderVisible(event)).toBe(mutationId === visible);
    }
    expect(events.some(isAquarelleDryEvent)).toBe(true);
  });

  it('is total: a bare stroke stub with no engine block renders, never crashes', () => {
    // The Apply-bake diagnostic suites feed `{ kind: 'stroke', pts, ... }`
    // stubs with no engine slot through the ONE render seam; no engine means
    // no marker, so the stub renders (fail-open — no paint is dropped).
    const stub = {
      kind: 'stroke',
      pts: [],
      recordedOrder: 0,
      ticks: 1,
    } as unknown as AquarellePayloadEvent;
    expect(isAquarelleEventRenderVisible(stub)).toBe(true);
  });

  it('the frame read keeps the FULL timeline; the predicate scopes rendering', () => {
    const visible = 77051;
    const hidden = 77052;
    recordAquarelleStroke(visible, stroke(visible));
    recordAquarelleStroke(hidden, stroke(hidden));
    expect(updateAquarelleStrokesHiddenInScript([hidden], true)).toBe(1);
    emitAquarelleDry(79);

    // Full-timeline truth: the hidden stroke is still part of the frame's
    // script (listing, stack order, frame truth, copy paths never filter).
    const events = getAquarelleEventsForFrame(900);
    expect(entryIndexOf(events, hidden)).toBeGreaterThanOrEqual(0);
    expect(entryIndexOf(events, visible)).toBeGreaterThanOrEqual(0);
    expect(events.some(isAquarelleDryEvent)).toBe(true);
    expect(getRecordedAquarellePayloadTimeline().some(
      (event) => !isAquarelleDryEvent(event) && !isAquarellePhotoEvent(event) && event.engine.mutationId === hidden,
    )).toBe(true);

    // Render scope: only the visible stroke plus Dry survive the predicate.
    const rendered = events.filter(isAquarelleEventRenderVisible);
    expect(rendered.some(isAquarelleDryEvent)).toBe(true);
    expect(entryIndexOf(rendered, hidden)).toBe(-1);
    expect(entryIndexOf(rendered, visible)).toBeGreaterThanOrEqual(0);
  });
});

describe('261130-rvr persistence round-trip', () => {
  it('a hidden stroke survives AQTL save/decode and the reopen restore still hides it', () => {
    const visible = 77061;
    const hidden = 77062;
    recordAquarelleStroke(visible, stroke(visible));
    recordAquarelleStroke(hidden, stroke(hidden));
    expect(updateAquarelleStrokesHiddenInScript([hidden], true)).toBe(1);

    // Save: the recorded timeline through the AQTL codec.
    const bytes = encodeScriptTimelineBinary(getRecordedAquarellePayloadTimeline());
    const saved = decodeScriptTimelineBinary(bytes);

    // Reopen: the decoded timeline seeds the record state.
    restoreAquarelleRecordTimeline(saved);

    const restoredHidden = getRecordedAquarelleStroke(hidden)!;
    expect(restoredHidden.hidden).toBe(true);
    const restoredVisible = getRecordedAquarelleStroke(visible)!;
    expect(hasOwnHidden(restoredVisible)).toBe(false);

    // The re-projection carries the marker into the payload and the render
    // predicate scopes it; the full timeline still keeps both strokes.
    const events = getRecordedAquarellePayloadTimeline();
    expect(strokeEntryAt(events, hidden).engine.hidden).toBe(true);
    expect(hasOwnHidden(strokeEntryAt(events, visible).engine)).toBe(false);
    expect(entryIndexOf(events, hidden)).toBeGreaterThanOrEqual(0);
    expect(entryIndexOf(events, visible)).toBeGreaterThanOrEqual(0);
    expect(isAquarelleEventRenderVisible(strokeEntryAt(events, hidden))).toBe(false);
    expect(isAquarelleEventRenderVisible(strokeEntryAt(events, visible))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// quick 261203-h8x — the stroke-anchored tip marker rides the same record
// carriers as the visibility marker: the record stroke, the payload timeline
// entry, the AQTL body (v6) and the reopen restore. Absent stays absent.
// ---------------------------------------------------------------------------

describe('quick 261203-h8x stroke-anchored tip marker persistence', () => {
  it('a marker-bearing stroke survives AQTL save/decode and the reopen restore', () => {
    const anchored = 77071;
    const plain = 77072;
    recordAquarelleStroke(anchored, {
      ...stroke(anchored),
      brushId: 'bristle-round',
      textureId: 'probe/tip-ab',
      tipStrokeAnchored: true,
    });
    recordAquarelleStroke(plain, stroke(plain));

    // Save: the recorded timeline through the AQTL codec (now v6).
    const bytes = encodeScriptTimelineBinary(getRecordedAquarellePayloadTimeline());
    const saved = decodeScriptTimelineBinary(bytes);

    // Reopen: the decoded timeline seeds the record state.
    restoreAquarelleRecordTimeline(saved);

    const restored = getRecordedAquarelleStroke(anchored)!;
    expect(restored.tipStrokeAnchored).toBe(true);
    expect(restored.textureId).toBe('probe/tip-ab');
    expect('tipStrokeAnchored' in getRecordedAquarelleStroke(plain)!).toBe(false);

    // The re-projection carries the marker into the payload — the record
    // source every replay and the next save read from.
    const events = getRecordedAquarellePayloadTimeline();
    expect(strokeEntryAt(events, anchored).engine.tipStrokeAnchored).toBe(true);
    expect(strokeEntryAt(events, anchored).engine.textureId).toBe('probe/tip-ab');
    expect('tipStrokeAnchored' in strokeEntryAt(events, plain).engine).toBe(false);
  });

  it('the roto Duplicate script projection copies the marker, plain events gain none', () => {
    const anchored = 77081;
    const plain = 77082;
    recordAquarelleStroke(anchored, {
      ...stroke(anchored),
      brushId: 'bristle-round',
      textureId: 'probe/tip-ab',
      tipStrokeAnchored: true,
    });
    recordAquarelleStroke(plain, stroke(plain));
    const events = getRecordedAquarellePayloadTimeline();

    const anchoredCopy = aquarelleStrokeFromScriptEvent(strokeEntryAt(events, anchored), 42);
    expect(anchoredCopy.tipStrokeAnchored).toBe(true);
    expect(anchoredCopy.textureId).toBe('probe/tip-ab');
    expect(anchoredCopy.playFrame).toBe(42);

    const plainCopy = aquarelleStrokeFromScriptEvent(strokeEntryAt(events, plain), 42);
    expect('tipStrokeAnchored' in plainCopy).toBe(false);
  });

  it('the Play-script engine rebuild copies the marker beside the stored texture', () => {
    // `aquarelleEventsFromScript` is module-private and reachable only through
    // heavy controller ports; pin its engine rebuild structurally (the
    // engineTipIdentity.test.ts idiom) so the stored-marker spread can never
    // be dropped from the replay projection.
    const source = readFileSync(
      new URL('../roto/physicsPaintRotoPlayScriptController.ts', import.meta.url),
      'utf8',
    );
    expect(source).toContain(
      '...(stored?.tipStrokeAnchored === true ? { tipStrokeAnchored: true as const } : {})',
    );
  });
});
