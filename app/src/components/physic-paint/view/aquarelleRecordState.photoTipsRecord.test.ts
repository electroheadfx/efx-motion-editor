// @vitest-environment node
// ============================================================
//  Quick 261229-fu7 — the Photo tips bag: signal + setter, the
//  source-sink twins, the snapshot/payload gate and the record
//  carriers.
//
//  Node-env pins: the locked defaults (off, 5, 0.5, 0.4), the
//  normalising compare-then-write setter, register/push last-wins
//  sink, the snapshot gate (enabled + Medium surface response +
//  non-lift tool -> fresh photoTips; disabled / lift / watercolor
//  response -> absent), buildAquarelleStrokePayload's conditional
//  spread, getRecordedAquarellePayload's fresh pair copies and
//  restoreAquarelleRecordTimeline's fresh pair copies.
// ============================================================

import { beforeEach, describe, expect, it } from 'vitest';
import {
  type AquarellePayloadEvent,
  type AquarellePhotoTips,
  type AquarelleStroke,
  type AquarelleStrokePayload,
  isAquarelleDryEvent,
  isAquarellePhotoEvent,
} from '@efxlab/efx-watercolor/payload';
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation';
import {
  DEFAULT_AQUARELLE_PARAMS,
  aquarelleActiveTool,
  aquarelleBrushResponseMemory,
  aquarelleParams,
  aquarellePhotoTips,
  aquarellePhotoTipsAvailable,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarelleToolSessionMemory,
  buildAquarelleStrokePayload,
  getRecordedAquarellePayload,
  getRecordedAquarellePayloadTimeline,
  getRecordedAquarelleStroke,
  pushAquarellePhotoTipSource,
  recordAquarelleStroke,
  registerAquarellePhotoTipSourceSink,
  resetAquarelleRecordState,
  restoreAquarelleRecordTimeline,
  setAquarellePhotoTips,
  snapshotAquarelleRecord,
} from './aquarelleRecordState';

const DEFAULT_PHOTO_TIPS = { enabled: false, count: 5, spread: 0.5, sizeJitter: 0.4 };

const SURFACE_RESPONSES = [
  'bristle-round',
  'bristle-acrylic',
  'bristle-impasto-soft',
  'bristle-impasto-hard',
  'bristle-chalk',
  'bristle-fiber-soft',
  'bristle-solid',
  'bristle-solid-paint',
] as const;

function recordedPhotoTips(): AquarellePhotoTips | undefined {
  const snapshot = snapshotAquarelleRecord() as ReturnType<typeof snapshotAquarelleRecord> & {
    photoTips?: AquarellePhotoTips;
  };
  return 'photoTips' in snapshot ? snapshot.photoTips : undefined;
}

function point(x: number, y: number): AquarelleStroke['points'][number] {
  return { x, y, p: 1, tx: 0, ty: 0, tw: 0 };
}

function fixturePoint(index: number): StudioPoint {
  return { x: 0.1 + index * 0.1, y: 0.2 + index * 0.1, p: 0.5, tx: 0, ty: 0, tw: 0, tick: index };
}

function fixtureStroke(
  mutationId: number,
  photoTips?: AquarellePhotoTips,
  tipColors?: readonly string[],
): StudioStroke<AquarelleStrokePayload> {
  return {
    pts: [fixturePoint(0), fixturePoint(1)],
    ticks: 1,
    cuisson: 2,
    motion: null,
    brushId: 'bristle-round',
    toolOverrides: {},
    traceSeed: 7,
    recordedOrder: 1,
    playFrame: 7,
    color: '#000000',
    engine: {
      tool: 'brush',
      color: '#000000',
      params: { size: 10 },
      brushId: 'bristle-round',
      mutationId,
      diffusionFrames: 2,
      timestamp: 1,
      playFrame: 7,
      ...(photoTips !== undefined ? { photoTips } : {}),
      ...(tipColors !== undefined ? { tipColors } : {}),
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
  aquarellePhotoTips.value = { ...DEFAULT_PHOTO_TIPS };
  // 261229-fu7 review WR-01: the effective gate is enabled AND photo
  // availability — the Studio echoes it from the key's photo rows.
  aquarellePhotoTipsAvailable.value = true;
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTextureId.value = null;
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleBrushResponseMemory.value = {};
  aquarelleToolSessionMemory.value = {};
});

describe('quick 261229-fu7 photoTips signal + setter', () => {
  it('defaults to the CONTEXT locked values (off, 5, 0.5, 0.4)', () => {
    expect(aquarellePhotoTips.value).toEqual({ enabled: false, count: 5, spread: 0.5, sizeJitter: 0.4 });
  });

  it('setAquarellePhotoTips is compare-then-write (unchanged commit keeps the same object)', () => {
    const before = aquarellePhotoTips.value;
    setAquarellePhotoTips({});
    expect(aquarellePhotoTips.value).toBe(before);
    setAquarellePhotoTips({ enabled: false, count: 5, spread: 0.5, sizeJitter: 0.4 });
    expect(aquarellePhotoTips.value).toBe(before);

    setAquarellePhotoTips({ count: 7 });
    expect(aquarellePhotoTips.value).not.toBe(before);
    expect(aquarellePhotoTips.value).toEqual({ enabled: false, count: 7, spread: 0.5, sizeJitter: 0.4 });
  });

  it('setAquarellePhotoTips normalises count (round + clamp 2..8) and spread/sizeJitter (finite-clamp 0..1)', () => {
    setAquarellePhotoTips({ count: 1 });
    expect(aquarellePhotoTips.value.count).toBe(2);
    setAquarellePhotoTips({ count: 9 });
    expect(aquarellePhotoTips.value.count).toBe(8);
    setAquarellePhotoTips({ count: 2.4 });
    expect(aquarellePhotoTips.value.count).toBe(2);
    setAquarellePhotoTips({ count: 2.6 });
    expect(aquarellePhotoTips.value.count).toBe(3);
    setAquarellePhotoTips({ count: Number.NaN });
    expect(aquarellePhotoTips.value.count).toBe(3);

    setAquarellePhotoTips({ spread: -0.1, sizeJitter: 1.1 });
    expect(aquarellePhotoTips.value.spread).toBe(0);
    expect(aquarellePhotoTips.value.sizeJitter).toBe(1);
    setAquarellePhotoTips({ spread: Number.NaN, sizeJitter: Number.POSITIVE_INFINITY });
    expect(aquarellePhotoTips.value.spread).toBe(0);
    expect(aquarellePhotoTips.value.sizeJitter).toBe(1);

    setAquarellePhotoTips({ enabled: true });
    expect(aquarellePhotoTips.value.enabled).toBe(true);
  });
});

describe('quick 261229-fu7 photo-tip source sink twins', () => {
  it('register/push forwards, the last registration wins and unregister clears only its own sink', () => {
    const sourceA = (u: number, _v: number) => (u < 0.5 ? '#ff0000' : '#0000ff');
    const seen: Array<((u: number, v: number) => string | null) | null> = [];
    const offFirst = registerAquarellePhotoTipSourceSink((source) => seen.push(source));
    pushAquarellePhotoTipSource(sourceA);
    expect(seen).toEqual([sourceA]);

    const offSecond = registerAquarellePhotoTipSourceSink((source) => seen.push(source));
    pushAquarellePhotoTipSource(null);
    expect(seen).toEqual([sourceA, null]);

    // Unregistering the older sink never clears the one that replaced it.
    offFirst();
    pushAquarellePhotoTipSource(sourceA);
    expect(seen).toEqual([sourceA, null, sourceA]);

    offSecond();
    pushAquarellePhotoTipSource(sourceA);
    expect(seen).toHaveLength(3);
  });

  it('push with no registered sink is a no-op', () => {
    expect(() => pushAquarellePhotoTipSource(null)).not.toThrow();
    expect(() => pushAquarellePhotoTipSource(() => '#ffffff')).not.toThrow();
  });
});

describe('quick 261229-fu7 snapshot gate + payload', () => {
  it('records the photoTips bag only when the toggle is enabled on a Medium surface response', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    // Default toggle is OFF: no key at all.
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    setAquarellePhotoTips({ enabled: true });
    expect(recordedPhotoTips()).toEqual({ count: 5, spread: 0.5, sizeJitter: 0.4 });

    setAquarellePhotoTips({ count: 7, spread: 0.25, sizeJitter: 0.9 });
    expect(recordedPhotoTips()).toEqual({ count: 7, spread: 0.25, sizeJitter: 0.9 });
  });

  it('records nothing on a photo-less key: availability false drops the bag despite a stale enabled toggle', () => {
    // 261229-fu7 review WR-01 / SPEC §3 + acceptance row 7: no photo on the
    // frame -> the bag is absent (the stroke records as a plain Medium
    // stroke, never silent single-colour tips).
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarellePhotoTips({ enabled: true });
    expect(recordedPhotoTips()).toEqual({ count: 5, spread: 0.5, sizeJitter: 0.4 });

    aquarellePhotoTipsAvailable.value = false;
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);
    const payload = buildAquarelleStrokePayload() as unknown as Record<string, unknown>;
    expect('photoTips' in payload).toBe(false);

    aquarellePhotoTipsAvailable.value = true;
    expect(recordedPhotoTips()).toEqual({ count: 5, spread: 0.5, sizeJitter: 0.4 });
  });

  it('records the same gate for all eight Medium surface responses', () => {
    setAquarellePhotoTips({ enabled: true });
    for (const tipId of SURFACE_RESPONSES) {
      aquarelleSelectedTipId.value = tipId;
      expect(recordedPhotoTips(), `${tipId} records the bag`).toEqual({
        count: 5,
        spread: 0.5,
        sizeJitter: 0.4,
      });
    }
  });

  it('records nothing when the toggle is off, under Lift, or for non-surface responses', () => {
    setAquarellePhotoTips({ enabled: true });
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarellePhotoTips({ enabled: false });
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    setAquarellePhotoTips({ enabled: true });
    for (const tipId of ['round', 'pen', 'flat']) {
      aquarelleSelectedTipId.value = tipId;
      expect('photoTips' in snapshotAquarelleRecord(), tipId).toBe(false);
    }

    for (const tipId of ['bristle-solid', 'bristle-round']) {
      aquarelleSelectedTipId.value = tipId;
      aquarelleActiveTool.value = 'lift';
      expect('photoTips' in snapshotAquarelleRecord(), `lift ${tipId}`).toBe(false);
    }
  });

  it('buildAquarelleStrokePayload carries the conditional photoTips spread', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarellePhotoTips({ enabled: true, count: 6, spread: 0.3, sizeJitter: 0.7 });
    const payload = buildAquarelleStrokePayload() as ReturnType<typeof buildAquarelleStrokePayload> & {
      photoTips?: AquarellePhotoTips;
    };
    expect(payload.photoTips).toEqual({ count: 6, spread: 0.3, sizeJitter: 0.7 });

    aquarelleSelectedTipId.value = 'round';
    const plain = buildAquarelleStrokePayload() as unknown as Record<string, unknown>;
    expect('photoTips' in plain).toBe(false);
  });
});

describe('quick 261229-fu7 getRecordedAquarellePayload photoTips pair', () => {
  function bagStroke(
    mutationId: number,
    photoTips?: AquarellePhotoTips,
    tipColors?: readonly string[],
    tool: AquarelleStroke['tool'] = 'brush',
  ): AquarelleStroke {
    return {
      tool,
      color: '#ff0000',
      params: { size: 12 },
      brushId: 'bristle-round',
      points: [point(0.1, 0.1), point(0.9, 0.9)],
      mutationId,
      timestamp: mutationId,
      playFrame: 0,
      ...(photoTips !== undefined ? { photoTips } : {}),
      ...(tipColors !== undefined ? { tipColors } : {}),
    };
  }

  const BAG: AquarellePhotoTips = { count: 4, spread: 0.25, sizeJitter: 0.75 };

  it('carries fresh photoTips + tipColors copies when the stroke has the pair', () => {
    const colors: string[] = ['#ff0000', '#0000ff'];
    recordAquarelleStroke(95001, bagStroke(95001, BAG, colors));
    const payload = getRecordedAquarellePayload(95001)!;
    expect(payload.photoTips).toEqual(BAG);
    expect(payload.photoTips).not.toBe(BAG);
    expect(payload.tipColors).toEqual(['#ff0000', '#0000ff']);
    expect(payload.tipColors).not.toBe(colors);

    // Fresh copy: mutating the payload never mutates the record.
    (payload.tipColors as string[])[0] = '#123456';
    expect(getRecordedAquarelleStroke(95001)!.tipColors![0]).toBe('#ff0000');
  });

  it('a photoTips-free stroke gains no photoTips / tipColors keys', () => {
    recordAquarelleStroke(95002, bagStroke(95002));
    const payload = getRecordedAquarellePayload(95002)!;
    expect(Object.prototype.hasOwnProperty.call(payload, 'photoTips')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(payload, 'tipColors')).toBe(false);
  });

  it('an empty tipColors series gains no tipColors key and Lift drops the bag', () => {
    recordAquarelleStroke(95003, bagStroke(95003, BAG, []));
    const payload = getRecordedAquarellePayload(95003)!;
    expect(Object.prototype.hasOwnProperty.call(payload, 'tipColors')).toBe(false);

    recordAquarelleStroke(95004, bagStroke(95004, BAG, ['#ff0000'], 'lift'));
    const lifted = getRecordedAquarellePayload(95004)!;
    expect(Object.prototype.hasOwnProperty.call(lifted, 'photoTips')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(lifted, 'tipColors')).toBe(false);
  });
});

describe('quick 261229-fu7 restoreAquarelleRecordTimeline carries photoTips + tipColors', () => {
  it('a restored photo-tips stroke keeps fresh copies of the bag and its colours', () => {
    const sourceBag: AquarellePhotoTips = { count: 6, spread: 0.3, sizeJitter: 0.2 };
    const sourceColors: string[] = ['#00ff00', '#0000ff'];
    const event = fixtureStroke(96001, sourceBag, sourceColors);
    restoreAquarelleRecordTimeline([event]);

    const restored = getRecordedAquarelleStroke(96001)!;
    expect(restored.photoTips).toEqual({ count: 6, spread: 0.3, sizeJitter: 0.2 });
    expect(restored.photoTips).not.toBe(sourceBag);
    expect(restored.tipColors).toEqual(['#00ff00', '#0000ff']);
    expect(restored.tipColors).not.toBe(sourceColors);

    // Mutating the source event never mutates the restored stroke.
    sourceBag.count = 2;
    sourceColors[0] = '#123456';
    sourceColors.push('#ffffff');
    expect(restored.photoTips).toEqual({ count: 6, spread: 0.3, sizeJitter: 0.2 });
    expect(restored.tipColors).toEqual(['#00ff00', '#0000ff']);

    const entry = findStrokeEntry(getRecordedAquarellePayloadTimeline(), 96001);
    expect(entry.engine['photoTips']).toEqual({ count: 6, spread: 0.3, sizeJitter: 0.2 });
    expect(entry.engine['tipColors']).toEqual(['#00ff00', '#0000ff']);
  });

  it('an event without the pair restores with no photoTips / tipColors keys', () => {
    restoreAquarelleRecordTimeline([fixtureStroke(96002)]);
    const restored = getRecordedAquarelleStroke(96002)!;
    expect(Object.prototype.hasOwnProperty.call(restored, 'photoTips')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(restored, 'tipColors')).toBe(false);
    const entry = findStrokeEntry(getRecordedAquarellePayloadTimeline(), 96002);
    expect(Object.prototype.hasOwnProperty.call(entry.engine, 'photoTips')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(entry.engine, 'tipColors')).toBe(false);
  });
});
