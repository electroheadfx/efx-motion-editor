// ============================================================
//  physicsPaintRotoPlayScriptController.photoMerge.test.ts —
//  quick 261217-s2u (D-01).
//
//  The fallback projection (a script without persisted
//  aquarelleEvents) merges three ascending-by-recordedOrder
//  streams — strokes, Dry sheet actions and photo placements — so
//  each Dry and each photo lands exactly where the user pressed
//  it between the strokes around it. On an equal recordedOrder the
//  order is stroke, then Dry, then photo. Within-stream order is
//  preserved; empty streams are allowed; the merge never throws.
// ============================================================

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {
  AquarelleDryEvent,
  AquarellePhotoEvent,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import { createDryEvent, createPhotoEvent } from '@efxlab/efx-watercolor/payload';
import type { StudioStroke } from '@efxlab/efx-paint-host';
import { mergeAquarelleEventsByRecordedOrder } from './physicsPaintRotoPlayScriptController';

function stroke(recordedOrder: number, mutationId: number): StudioStroke<AquarelleStrokePayload> {
  return {
    pts: [{ x: 0.1, y: 0.2, p: 0.5, tx: 0, ty: 0, tw: 0, tick: 0 }],
    ticks: 1,
    cuisson: 0,
    motion: null,
    brushId: 'wc/round-medium',
    toolOverrides: {},
    traceSeed: 1,
    recordedOrder,
    playFrame: 1,
    color: '#000000',
    engine: {
      tool: 'brush',
      color: '#000000',
      params: { size: 10 },
      brushId: 'wc/round-medium',
      mutationId,
      timestamp: recordedOrder,
    },
  };
}

function dry(recordedOrder: number, tick = 1): AquarelleDryEvent {
  return createDryEvent(tick, recordedOrder);
}

function photo(recordedOrder: number, photoId: number): AquarellePhotoEvent {
  return createPhotoEvent({
    tick: 1,
    recordedOrder,
    photoId,
    playFrame: 2,
    keyId: 'key-a',
    sourceRef: 'ref-a',
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    opacity: 0.5,
    projectWidth: 100,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
  });
}

describe('quick 261217-s2u mergeAquarelleEventsByRecordedOrder', () => {
  it('merges the three sorted streams by recordedOrder', () => {
    const s1 = stroke(10, 1);
    const s2 = stroke(30, 2);
    const d1 = dry(20);
    const d2 = dry(50);
    const p1 = photo(15, 1);
    const p2 = photo(40, 2);
    const merged = mergeAquarelleEventsByRecordedOrder([s1, s2], [d1, d2], [p1, p2]);
    expect(merged).toEqual([s1, p1, d1, s2, p2, d2]);
    expect(merged.map((event) => event.recordedOrder)).toEqual([10, 15, 20, 30, 40, 50]);
  });

  it('on an equal recordedOrder the order is stroke, then dry, then photo', () => {
    const s = stroke(5, 1);
    const d = dry(5);
    const p = photo(5, 1);
    expect(mergeAquarelleEventsByRecordedOrder([s], [d], [p])).toEqual([s, d, p]);
    expect(mergeAquarelleEventsByRecordedOrder([s], [], [p])).toEqual([s, p]);
    expect(mergeAquarelleEventsByRecordedOrder([], [d], [p])).toEqual([d, p]);
  });

  it('handles empty streams and single-stream inputs', () => {
    expect(mergeAquarelleEventsByRecordedOrder([], [], [])).toEqual([]);
    const s = stroke(1, 1);
    const d = dry(2);
    const p = photo(3, 1);
    expect(mergeAquarelleEventsByRecordedOrder([s], [], [])).toEqual([s]);
    expect(mergeAquarelleEventsByRecordedOrder([], [d], [])).toEqual([d]);
    expect(mergeAquarelleEventsByRecordedOrder([], [], [p])).toEqual([p]);
    expect(mergeAquarelleEventsByRecordedOrder([s], [], [p])).toEqual([s, p]);
    expect(mergeAquarelleEventsByRecordedOrder([], [d], [p])).toEqual([d, p]);
  });

  it('preserves within-stream order on equal recordedOrder', () => {
    const s1 = stroke(7, 1);
    const s2 = stroke(7, 2);
    expect(mergeAquarelleEventsByRecordedOrder([s1, s2], [], [])).toEqual([s1, s2]);
    const p1 = photo(7, 1);
    const p2 = photo(7, 2);
    expect(mergeAquarelleEventsByRecordedOrder([], [], [p1, p2])).toEqual([p1, p2]);
    const d1 = dry(7, 1);
    const d2 = dry(7, 2);
    expect(mergeAquarelleEventsByRecordedOrder([], [d1, d2], [])).toEqual([d1, d2]);
  });

  it('never throws and returns every input event exactly once', () => {
    const strokes = [stroke(1, 1), stroke(4, 2), stroke(9, 3)];
    const drys = [dry(2), dry(5)];
    const photos = [photo(3, 1), photo(6, 2), photo(10, 3)];
    const merged = mergeAquarelleEventsByRecordedOrder(strokes, drys, photos);
    expect(merged).toHaveLength(strokes.length + drys.length + photos.length);
    expect(new Set(merged).size).toBe(merged.length);
    expect(merged.map((event) => event.recordedOrder)).toEqual([1, 2, 3, 4, 5, 6, 9, 10]);
  });
});

describe('quick 261217-s2u aquarelleEventsFromScript passes the recorded photos into the merge', () => {
  const source = readFileSync(
    fileURLToPath(new URL('./physicsPaintRotoPlayScriptController.ts', import.meta.url)),
    'utf8',
  );

  it('calls getRecordedAquarellePhotoEvents and mergeAquarelleEventsByRecordedOrder exactly once', () => {
    const start = source.indexOf('function aquarelleEventsFromScript(');
    const end = source.indexOf('\nfunction parseCount(', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const body = source.slice(start, end);
    expect(body.match(/getRecordedAquarellePhotoEvents\(\)/g)).toHaveLength(1);
    expect(body.match(/mergeAquarelleEventsByRecordedOrder\(/g)).toHaveLength(1);
  });

  it('keeps the persisted aquarelleEvents source ahead of the fallback merge', () => {
    const start = source.indexOf('function aquarelleEventsFromScript(');
    const end = source.indexOf('\nfunction parseCount(', start);
    const body = source.slice(start, end);
    const persisted = body.indexOf('script.aquarelleEvents && script.aquarelleEvents.length > 0');
    const merge = body.indexOf('mergeAquarelleEventsByRecordedOrder(');
    expect(persisted).toBeGreaterThanOrEqual(0);
    expect(persisted).toBeLessThan(merge);
  });
});
