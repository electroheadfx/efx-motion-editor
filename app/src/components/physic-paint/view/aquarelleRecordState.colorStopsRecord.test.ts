// @vitest-environment node
// ============================================================
//  Quick 261227-ikj — the color-stop sink twins + the recorded colorStops.
//
//  Node-env pins: the sink twins (register/push, last registration wins,
//  unregister clears only its own sink), getRecordedAquarellePayload's
//  fresh colorStops copy (and the no-key absence), the layer source pins
//  (the stop index = drained sample count formula, the record spread, the
//  base-colour literal, the cleanup), the restore round-trip
//  (restoreAquarelleRecordTimeline carries fresh stops into the recorded
//  stroke and the projected timeline entry) and the record-state source
//  pins.
// ============================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  type AquarelleColorStop,
  type AquarellePayloadEvent,
  type AquarellePoint,
  type AquarelleStroke,
  type AquarelleStrokePayload,
  isAquarelleDryEvent,
  isAquarellePhotoEvent,
} from '@efxlab/efx-watercolor/payload';
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation';
import {
  getAquarelleLiveSampleColor,
  getRecordedAquarellePayload,
  getRecordedAquarellePayloadTimeline,
  getRecordedAquarelleStroke,
  pushAquarelleColorStop,
  recordAquarelleStroke,
  registerAquarelleColorStopSink,
  resetAquarelleRecordState,
  restoreAquarelleRecordTimeline,
  setAquarelleLiveSampleColor,
} from './aquarelleRecordState';

function countOccurrences(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

function point(x: number, y: number): AquarellePoint {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function fixturePoint(index: number): StudioPoint {
  return { x: 0.1 + index * 0.1, y: 0.2 + index * 0.1, p: 0.5, tx: 0, ty: 0, tw: 0, tick: index };
}

function fixtureStroke(
  mutationId: number,
  colorStops?: readonly AquarelleColorStop[],
): StudioStroke<AquarelleStrokePayload> {
  return {
    pts: [fixturePoint(0), fixturePoint(1)],
    ticks: 1,
    cuisson: 2,
    motion: null,
    brushId: 'round',
    toolOverrides: {},
    traceSeed: 7,
    recordedOrder: 1,
    playFrame: 7,
    color: '#000000',
    engine: {
      tool: 'brush',
      color: '#000000',
      params: { size: 10 },
      brushId: 'round',
      mutationId,
      diffusionFrames: 2,
      timestamp: 1,
      playFrame: 7,
      ...(colorStops !== undefined ? { colorStops } : {}),
    },
  };
}

function findStrokeEntry(
  events: readonly AquarellePayloadEvent[],
  mutationId: number,
): { engine: Record<string, unknown> } {
  const entry = events.find(
    (event) =>
      !isAquarelleDryEvent(event)
      && !isAquarellePhotoEvent(event)
      && event.engine.mutationId === mutationId,
  );
  expect(entry, `timeline entry for ${mutationId}`).toBeDefined();
  return entry as unknown as { engine: Record<string, unknown> };
}

beforeEach(() => {
  resetAquarelleRecordState();
});

describe('quick 261227-ikj color-stop sink twins', () => {
  it('register/push forwards, the last registration wins and unregister clears only its own sink', () => {
    const seen: string[] = [];
    const offFirst = registerAquarelleColorStopSink((hex) => seen.push(`first:${hex}`));
    pushAquarelleColorStop('#ff0000');
    expect(seen).toEqual(['first:#ff0000']);

    const offSecond = registerAquarelleColorStopSink((hex) => seen.push(`second:${hex}`));
    pushAquarelleColorStop('#00ff00');
    expect(seen).toEqual(['first:#ff0000', 'second:#00ff00']);

    // Unregistering the older sink never clears the one that replaced it.
    offFirst();
    pushAquarelleColorStop('#0000ff');
    expect(seen).toEqual(['first:#ff0000', 'second:#00ff00', 'second:#0000ff']);

    offSecond();
    pushAquarelleColorStop('#ffffff');
    expect(seen).toHaveLength(3);
  });

  it('push with no registered sink is a no-op', () => {
    expect(() => pushAquarelleColorStop('#123456')).not.toThrow();
  });
});

describe('quick 261227-ikj getRecordedAquarellePayload colorStops', () => {
  function stoppedStroke(mutationId: number, colorStops?: readonly AquarelleColorStop[]): AquarelleStroke {
    return {
      tool: 'brush',
      color: '#ff0000',
      params: { size: 12 },
      brushId: 'round',
      points: [point(0.1, 0.1), point(0.9, 0.9)],
      mutationId,
      timestamp: mutationId,
      playFrame: 0,
      ...(colorStops !== undefined ? { colorStops } : {}),
    };
  }

  it('carries a fresh colorStops copy when the stroke has stops', () => {
    const stops: readonly AquarelleColorStop[] = [
      { i: 0, color: '#ff0000' },
      { i: 8, color: '#0000ff' },
    ];
    recordAquarelleStroke(93001, stoppedStroke(93001, stops));
    const payload = getRecordedAquarellePayload(93001)!;
    expect(payload.colorStops).toEqual(stops);
    expect(payload.colorStops).not.toBe(stops);
    expect(payload.colorStops![0]).not.toBe(stops[0]);
    expect(payload.colorStops![1]).not.toBe(stops[1]);

    // Fresh copy: mutating the payload never mutates the record.
    (payload.colorStops as { i: number; color: string }[])[0]!.color = '#123456';
    expect(getRecordedAquarelleStroke(93001)!.colorStops![0]!.color).toBe('#ff0000');
  });

  it('a stop-free or empty-stop stroke gains no colorStops key', () => {
    recordAquarelleStroke(93002, stoppedStroke(93002));
    expect(Object.prototype.hasOwnProperty.call(getRecordedAquarellePayload(93002)!, 'colorStops')).toBe(false);

    recordAquarelleStroke(93003, stoppedStroke(93003, []));
    expect(Object.prototype.hasOwnProperty.call(getRecordedAquarellePayload(93003)!, 'colorStops')).toBe(false);
  });
});

const LAYER_SOURCE = readFileSync(resolve(__dirname, '..', 'engine', 'AquarelleCanvasLayer.tsx'), 'utf8');
const RECORD_STATE_SOURCE = readFileSync(resolve(__dirname, 'aquarelleRecordState.ts'), 'utf8');

describe('quick 261227-ikj layer source pins', () => {
  it('the layer registers the color-stop sink once and computes the stop index from the pushed sample count', () => {
    expect(countOccurrences(LAYER_SOURCE, 'registerAquarelleColorStopSink(')).toBe(1);
    // quick 270101-fsi UAT round 1: the dense stop index is the sample's own
    // index (samples.length + offset) — the pendingSampleCount subtraction
    // rewound into a previous batch when the queue was not drained and broke
    // the strictly-ascending rule (save refused: engine.colorStops).
    expect(countOccurrences(LAYER_SOURCE, 'engine.pendingSampleCount()')).toBe(0);
    expect(LAYER_SOURCE).toContain('const stopIndex = (samples?.length ?? 0) + offset;');
    expect(countOccurrences(LAYER_SOURCE, '...(stops.length > 0 ? { colorStops: stops } : {})')).toBe(1);
    expect(
      countOccurrences(
        LAYER_SOURCE,
        'color: stops.length > 0 && baseColor !== null ? baseColor : colorRef.current,',
      ),
    ).toBe(1);
    expect(countOccurrences(LAYER_SOURCE, 'unregisterColorStopSink();')).toBe(1);
    // Quick 12 (270101-fsi): the sink records EVERY pushed stop — the
    // same-colour skip is gone (dense stops: one per processed sample).
    expect(LAYER_SOURCE).not.toContain('currentColour');
  });
});

describe('quick 261227-ikj restoreAquarelleRecordTimeline carries colorStops', () => {
  it('a restored stopped stroke keeps a fresh copy of its stops and projects them', () => {
    const sourceStops: AquarelleColorStop[] = [{ i: 1, color: '#00ff00' }];
    const event = fixtureStroke(94001, sourceStops);
    restoreAquarelleRecordTimeline([event]);

    const restored = getRecordedAquarelleStroke(94001)!;
    expect(restored.colorStops).toEqual([{ i: 1, color: '#00ff00' }]);
    expect(restored.colorStops).not.toBe(sourceStops);
    expect(restored.colorStops![0]).not.toBe(sourceStops[0]);

    // Mutating the source event never mutates the restored stroke.
    sourceStops[0]!.color = '#ff00ff';
    sourceStops.push({ i: 2, color: '#ffffff' });
    expect(restored.colorStops).toEqual([{ i: 1, color: '#00ff00' }]);

    const entry = findStrokeEntry(getRecordedAquarellePayloadTimeline(), 94001);
    expect(entry.engine['colorStops']).toEqual([{ i: 1, color: '#00ff00' }]);
  });

  it('an event without stops restores with no colorStops key', () => {
    restoreAquarelleRecordTimeline([fixtureStroke(94002)]);
    const restored = getRecordedAquarelleStroke(94002)!;
    expect(Object.prototype.hasOwnProperty.call(restored, 'colorStops')).toBe(false);
    const entry = findStrokeEntry(getRecordedAquarellePayloadTimeline(), 94002);
    expect(Object.prototype.hasOwnProperty.call(entry.engine, 'colorStops')).toBe(false);
  });
});

describe('quick 261227-ikj record-state source pins', () => {
  it('the restore spreads colorStops conditionally and maps a fresh copy', () => {
    expect(countOccurrences(RECORD_STATE_SOURCE, '...(colorStops !== undefined ? { colorStops } : {}),')).toBe(1);
    expect(
      countOccurrences(
        RECORD_STATE_SOURCE,
        'const colorStops = engine.colorStops !== undefined && engine.colorStops.length > 0 ? engine.colorStops.map((stop) => ({ i: stop.i, color: stop.color })) : undefined;',
      ),
    ).toBe(1);
  });
});

describe('quick 261227-ikj UAT round 2 — the per-sample colour door', () => {
  it('setAquarelleLiveSampleColor / getAquarelleLiveSampleColor round-trip by event identity', () => {
    const a = {} as PointerEvent;
    const b = {} as PointerEvent;
    expect(getAquarelleLiveSampleColor(a)).toBeNull();
    setAquarelleLiveSampleColor(a, '#112233');
    expect(getAquarelleLiveSampleColor(a)).toBe('#112233');
    expect(getAquarelleLiveSampleColor(b)).toBeNull();
  });

  it('pushAquarelleColorStop forwards the coalesced batch offset (default 0)', () => {
    const seen: Array<[string, number | undefined]> = [];
    const off = registerAquarelleColorStopSink((hex, offset) => seen.push([hex, offset]));
    pushAquarelleColorStop('#ff0000');
    pushAquarelleColorStop('#00ff00', 3);
    off();
    expect(seen).toEqual([
      ['#ff0000', 0],
      ['#00ff00', 3],
    ]);
  });

  it('the layer wires the per-sample pigment callback and the offset stop index', () => {
    expect(countOccurrences(LAYER_SOURCE, 'onSamplePigment(event)')).toBe(1);
    expect(countOccurrences(LAYER_SOURCE, 'getAquarelleLiveSampleColor(event)')).toBe(1);
    expect(LAYER_SOURCE).toContain('const stopIndex = (samples?.length ?? 0) + offset;');
    expect(countOccurrences(LAYER_SOURCE, 'registerAquarelleColorStopSink((hex, offset = 0) =>')).toBe(1);
  });
});
