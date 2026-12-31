// @vitest-environment node
// ============================================================
//  Quick 261229-fu7 / 261229-m9x — the Photo spray bag: signal +
//  setter, the source-sink twins, the snapshot/payload gate and
//  the record carriers.
//
//  Node-env pins: the locked five-field defaults (5, 0.5, 0.4, 1,
//  1), the normalising compare-then-write setter, register/push
//  last-wins sink, the snapshot gate (Photo spray colour mode +
//  Medium surface response + non-lift tool + photo availability
//  -> fresh five-field photoTips; normal/auto/photo modes, Lift,
//  non-surface responses, or no photo -> absent),
//  buildAquarelleStrokePayload's conditional spread,
//  getRecordedAquarellePayload's fresh pair copies (3-field stays
//  3-field, 5-field keeps its jitters) and
//  restoreAquarelleRecordTimeline's fresh pair copies.
//  quick 261230-llr: the independent session-only Dab brush toggle
//  (normal/auto colour modes only) records the same five-field bag on
//  the Medium surface responses AND the Watercolor responses (no photo /
//  availability requirement), with the `() => null` source resolving to
//  the stroke base colour per emitted tip. The toggle is never a colour
//  mode.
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
  aquarelleDabBrushEnabled,
  aquarellePhotoSprayEnabled,
  setAquarelleAutoColorEnabled,
  setAquarelleDabBrushEnabled,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoSprayEnabled,
  aquarelleColorMode,
} from './aquarelleAutoColor';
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

const DEFAULT_PHOTO_TIPS = {
  count: 5,
  spread: 0.5,
  sizeJitter: 0.4,
  rotationJitter: 1,
  opacityJitter: 1,
};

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
  // 261229-m9x: the spray colour mode (and its two exclusive siblings) reset
  // to the fresh-session baseline (all OFF) — the setter path never persists
  // from an OFF baseline.
  setAquarellePhotoSprayEnabled(false);
  setAquarellePhotoRevealEnabled(false);
  setAquarelleAutoColorEnabled(false);
  setAquarelleDabBrushEnabled(false);
  aquarellePhotoTips.value = { ...DEFAULT_PHOTO_TIPS };
  // 261229-fu7 review WR-01 / 261229-m9x: the effective gate is the spray
  // colour mode AND photo availability — the Studio echoes it from the key's
  // photo rows.
  aquarellePhotoTipsAvailable.value = true;
  aquarelleActiveTool.value = 'brush';
  aquarelleSelectedTextureId.value = null;
  aquarelleSelectedTipId.value = 'bristle-round';
  aquarelleParams.value = { ...DEFAULT_AQUARELLE_PARAMS };
  aquarelleBrushResponseMemory.value = {};
  aquarelleToolSessionMemory.value = {};
});

describe('261229-m9x photoTips signal + setter', () => {
  it('defaults to the CONTEXT locked five-field values (5, 0.5, 0.4, 1, 1)', () => {
    expect(aquarellePhotoTips.value).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
  });

  it('setAquarellePhotoTips is compare-then-write (unchanged commit keeps the same object)', () => {
    const before = aquarellePhotoTips.value;
    setAquarellePhotoTips({});
    expect(aquarellePhotoTips.value).toBe(before);
    setAquarellePhotoTips({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
    expect(aquarellePhotoTips.value).toBe(before);

    setAquarellePhotoTips({ count: 7 });
    expect(aquarellePhotoTips.value).not.toBe(before);
    expect(aquarellePhotoTips.value).toEqual({
      count: 7,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
  });

  it('setAquarellePhotoTips normalises count (round + clamp 2..8) and the four jitter fields (finite-clamp 0..1)', () => {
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

    setAquarellePhotoTips({ spread: -0.1, sizeJitter: 1.1, rotationJitter: -0.2, opacityJitter: 2 });
    expect(aquarellePhotoTips.value.spread).toBe(0);
    expect(aquarellePhotoTips.value.sizeJitter).toBe(1);
    expect(aquarellePhotoTips.value.rotationJitter).toBe(0);
    expect(aquarellePhotoTips.value.opacityJitter).toBe(1);
    setAquarellePhotoTips({
      spread: Number.NaN,
      sizeJitter: Number.POSITIVE_INFINITY,
      rotationJitter: Number.NaN,
      opacityJitter: Number.NEGATIVE_INFINITY,
    });
    expect(aquarellePhotoTips.value.spread).toBe(0);
    expect(aquarellePhotoTips.value.sizeJitter).toBe(1);
    expect(aquarellePhotoTips.value.rotationJitter).toBe(0);
    expect(aquarellePhotoTips.value.opacityJitter).toBe(1);

    // A partial whose normalised values all equal the current bag is an
    // unchanged commit — the same object stays in place.
    const before = aquarellePhotoTips.value;
    setAquarellePhotoTips({ rotationJitter: -2, opacityJitter: 1 });
    expect(aquarellePhotoTips.value).toBe(before);

    setAquarellePhotoTips({ rotationJitter: 0.3, opacityJitter: 0.6 });
    expect(aquarellePhotoTips.value).not.toBe(before);
    expect(aquarellePhotoTips.value.rotationJitter).toBe(0.3);
    expect(aquarellePhotoTips.value.opacityJitter).toBe(0.6);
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

describe('261229-m9x photoTips snapshot gate + payload', () => {
  it('records the five-field bag only in Photo spray mode on a Medium surface response', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    // Normal colour mode (spray OFF): no key at all.
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    setAquarellePhotoSprayEnabled(true);
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });

    setAquarellePhotoTips({
      count: 7,
      spread: 0.25,
      sizeJitter: 0.9,
      rotationJitter: 0.3,
      opacityJitter: 0.6,
    });
    expect(recordedPhotoTips()).toEqual({
      count: 7,
      spread: 0.25,
      sizeJitter: 0.9,
      rotationJitter: 0.3,
      opacityJitter: 0.6,
    });
  });

  it('records nothing on a photo-less key: availability false drops the bag despite spray mode ON', () => {
    // 261229-fu7 review WR-01 / SPEC §3 + acceptance row 7: no photo on the
    // frame -> the bag is absent (the stroke records as a plain Medium
    // stroke, never silent single-colour tips).
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarellePhotoSprayEnabled(true);
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });

    aquarellePhotoTipsAvailable.value = false;
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);
    const payload = buildAquarelleStrokePayload() as unknown as Record<string, unknown>;
    expect('photoTips' in payload).toBe(false);

    aquarellePhotoTipsAvailable.value = true;
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
  });

  it('gate matrix: the spray colour mode is required — normal/auto/photo modes record nothing', () => {
    aquarelleSelectedTipId.value = 'bristle-round';

    // auto mode -> absent
    setAquarellePhotoSprayEnabled(true);
    setAquarelleAutoColorEnabled(true); // Auto-color ON clears spray
    expect(aquarelleColorMode()).toBe('auto');
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    setAquarelleAutoColorEnabled(false);
    setAquarellePhotoSprayEnabled(true);
    expect(aquarelleColorMode()).toBe('spray');
    expect(recordedPhotoTips()).toBeDefined();

    // photo mode -> absent (reveal clears spray)
    setAquarellePhotoRevealEnabled(true);
    expect(aquarelleColorMode()).toBe('photo');
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    // reveal wins over a directly-armed spray signal (precedence)
    aquarellePhotoSprayEnabled.value = true;
    expect(aquarelleColorMode()).toBe('photo');
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);
    aquarellePhotoSprayEnabled.value = false;
    setAquarellePhotoRevealEnabled(false);

    // spray alone -> present; normal mode -> absent
    setAquarellePhotoSprayEnabled(true);
    expect(recordedPhotoTips()).toBeDefined();
    setAquarellePhotoSprayEnabled(false);
    expect(aquarelleColorMode()).toBe('normal');
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);
  });

  it('records the same gate for all eight Medium surface responses', () => {
    setAquarellePhotoSprayEnabled(true);
    for (const tipId of SURFACE_RESPONSES) {
      aquarelleSelectedTipId.value = tipId;
      expect(recordedPhotoTips(), `${tipId} records the bag`).toEqual({
        count: 5,
        spread: 0.5,
        sizeJitter: 0.4,
        rotationJitter: 1,
        opacityJitter: 1,
      });
    }
  });

  it('records nothing under Lift, or for non-bristle responses, even in spray mode; Pen 1B records the bag', () => {
    setAquarellePhotoSprayEnabled(true);
    for (const tipId of ['round', 'flat']) {
      aquarelleSelectedTipId.value = tipId;
      expect('photoTips' in snapshotAquarelleRecord(), tipId).toBe(false);
    }

    // quick 261230-suy: Pen 1B joins the spray gate (the nine bristle
    // responses) — no bag without photo availability, the five-field bag with it.
    aquarelleSelectedTipId.value = 'pen';
    aquarellePhotoTipsAvailable.value = false;
    expect('photoTips' in snapshotAquarelleRecord(), 'pen without availability').toBe(false);
    aquarellePhotoTipsAvailable.value = true;
    expect(recordedPhotoTips(), 'pen spray bag').toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });

    for (const tipId of ['bristle-solid', 'bristle-round']) {
      aquarelleSelectedTipId.value = tipId;
      aquarelleActiveTool.value = 'lift';
      expect('photoTips' in snapshotAquarelleRecord(), `lift ${tipId}`).toBe(false);
    }
  });

  it('buildAquarelleStrokePayload carries the conditional five-field photoTips spread', () => {
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarellePhotoSprayEnabled(true);
    setAquarellePhotoTips({
      count: 6,
      spread: 0.3,
      sizeJitter: 0.7,
      rotationJitter: 0.5,
      opacityJitter: 0.25,
    });
    const payload = buildAquarelleStrokePayload() as ReturnType<typeof buildAquarelleStrokePayload> & {
      photoTips?: AquarellePhotoTips;
    };
    expect(payload.photoTips).toEqual({
      count: 6,
      spread: 0.3,
      sizeJitter: 0.7,
      rotationJitter: 0.5,
      opacityJitter: 0.25,
    });

    aquarelleSelectedTipId.value = 'round';
    const plain = buildAquarelleStrokePayload() as unknown as Record<string, unknown>;
    expect('photoTips' in plain).toBe(false);
  });
});

describe('261229-m9x getRecordedAquarellePayload photoTips pair', () => {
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

  const BAG: AquarellePhotoTips = {
    count: 4,
    spread: 0.25,
    sizeJitter: 0.75,
    rotationJitter: 0.5,
    opacityJitter: 0.25,
  };
  const THREE_FIELD_BAG: AquarellePhotoTips = { count: 3, spread: 0.5, sizeJitter: 0.4 };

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

  it('preserves a 3-field bag as exactly 3 keys and a 5-field bag as 5 keys (both fresh copies)', () => {
    recordAquarelleStroke(95005, bagStroke(95005, THREE_FIELD_BAG));
    const three = getRecordedAquarellePayload(95005)!;
    expect(three.photoTips).toEqual({ count: 3, spread: 0.5, sizeJitter: 0.4 });
    expect(three.photoTips).not.toBe(THREE_FIELD_BAG);
    expect(Object.keys(three.photoTips!).sort()).toEqual(['count', 'sizeJitter', 'spread']);
    expect(Object.prototype.hasOwnProperty.call(three.photoTips, 'rotationJitter')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(three.photoTips, 'opacityJitter')).toBe(false);

    recordAquarelleStroke(95006, bagStroke(95006, BAG));
    const five = getRecordedAquarellePayload(95006)!;
    expect(five.photoTips).toEqual(BAG);
    expect(five.photoTips).not.toBe(BAG);
    expect(Object.keys(five.photoTips!).sort()).toEqual([
      'count',
      'opacityJitter',
      'rotationJitter',
      'sizeJitter',
      'spread',
    ]);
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

describe('261229-m9x restoreAquarelleRecordTimeline carries photoTips + tipColors', () => {
  it('a restored photo-tips stroke keeps fresh copies of the five-field bag and its colours', () => {
    const sourceBag: AquarellePhotoTips = {
      count: 6,
      spread: 0.3,
      sizeJitter: 0.2,
      rotationJitter: 0.8,
      opacityJitter: 0.6,
    };
    const sourceColors: string[] = ['#00ff00', '#0000ff'];
    const event = fixtureStroke(96001, sourceBag, sourceColors);
    restoreAquarelleRecordTimeline([event]);

    const restored = getRecordedAquarelleStroke(96001)!;
    expect(restored.photoTips).toEqual({
      count: 6,
      spread: 0.3,
      sizeJitter: 0.2,
      rotationJitter: 0.8,
      opacityJitter: 0.6,
    });
    expect(restored.photoTips).not.toBe(sourceBag);
    expect(restored.tipColors).toEqual(['#00ff00', '#0000ff']);
    expect(restored.tipColors).not.toBe(sourceColors);

    // Mutating the source event never mutates the restored stroke.
    sourceBag.count = 2;
    sourceColors[0] = '#123456';
    sourceColors.push('#ffffff');
    expect(restored.photoTips).toEqual({
      count: 6,
      spread: 0.3,
      sizeJitter: 0.2,
      rotationJitter: 0.8,
      opacityJitter: 0.6,
    });
    expect(restored.tipColors).toEqual(['#00ff00', '#0000ff']);

    const entry = findStrokeEntry(getRecordedAquarellePayloadTimeline(), 96001);
    expect(entry.engine['photoTips']).toEqual({
      count: 6,
      spread: 0.3,
      sizeJitter: 0.2,
      rotationJitter: 0.8,
      opacityJitter: 0.6,
    });
    expect(entry.engine['tipColors']).toEqual(['#00ff00', '#0000ff']);
  });

  it('a 3-field bag restores as exactly 3 keys (never undefined jitter keys)', () => {
    const sourceBag: AquarellePhotoTips = { count: 3, spread: 0.5, sizeJitter: 0.4 };
    // The pair is all-or-nothing in toStudioStroke — tipColors rides along so
    // the timeline entry carries the bag.
    restoreAquarelleRecordTimeline([fixtureStroke(96003, sourceBag, ['#ff0000'])]);
    const restored = getRecordedAquarelleStroke(96003)!;
    expect(restored.photoTips).toEqual({ count: 3, spread: 0.5, sizeJitter: 0.4 });
    expect(restored.photoTips).not.toBe(sourceBag);
    expect(Object.keys(restored.photoTips!).sort()).toEqual(['count', 'sizeJitter', 'spread']);
    expect(Object.prototype.hasOwnProperty.call(restored.photoTips, 'rotationJitter')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(restored.photoTips, 'opacityJitter')).toBe(false);

    const entry = findStrokeEntry(getRecordedAquarellePayloadTimeline(), 96003);
    expect(entry.engine['photoTips']).toEqual({ count: 3, spread: 0.5, sizeJitter: 0.4 });
    expect(Object.keys(entry.engine['photoTips'] as object).sort()).toEqual([
      'count',
      'sizeJitter',
      'spread',
    ]);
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

// quick 261230-llr — the Dab brush toggle gate: the same five-field bag on
// the Medium surface responses AND the Watercolor responses while the
// independent session-only toggle is ON in normal or auto colour mode, with
// no photo requirement. The toggle never becomes a colour mode.
describe('quick 261230-llr dab brush toggle snapshot gate', () => {
  it('records the five-field bag with the toggle ON in normal mode on a Medium surface response WITHOUT photo availability', () => {
    aquarellePhotoTipsAvailable.value = false;
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    expect(aquarelleColorMode()).toBe('normal');
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
  });

  it('records the bag with the toggle ON in Auto-color mode', () => {
    aquarellePhotoTipsAvailable.value = false;
    setAquarelleAutoColorEnabled(true);
    setAquarelleDabBrushEnabled(true);
    expect(aquarelleColorMode()).toBe('auto');
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'bristle-round';
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
  });

  it('records the bag on the Watercolor tool + a watercolor response with the toggle ON, and follows setAquarellePhotoTips', () => {
    aquarellePhotoTipsAvailable.value = false;
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'round';
    setAquarelleDabBrushEnabled(true);
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });

    setAquarellePhotoTips({ count: 7, spread: 0.2, sizeJitter: 0.8, rotationJitter: 0.5, opacityJitter: 0.3 });
    expect(recordedPhotoTips()).toEqual({
      count: 7,
      spread: 0.2,
      sizeJitter: 0.8,
      rotationJitter: 0.5,
      opacityJitter: 0.3,
    });
  });

  it('drops the bag with the toggle OFF in normal and auto mode', () => {
    aquarellePhotoTipsAvailable.value = false;
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(false);
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    setAquarelleAutoColorEnabled(true);
    expect(aquarelleColorMode()).toBe('auto');
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);
  });

  it('with the toggle ON in Photo reveal mode, the dab scatters the reveal print (quick 261230-suy)', () => {
    aquarellePhotoTipsAvailable.value = false;
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoRevealEnabled(true);
    expect(aquarelleColorMode()).toBe('photo');
    // quick 261230-suy: the dab colour-mode arm admits photo — the reveal+dab
    // scatter records the same five-field bag (no photo availability needed).
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
    // The toggle stays ON through the mode switch (independent toggle).
    expect(aquarelleDabBrushEnabled.peek()).toBe(true);

    // The spec's reveal + dab + Pen 1B row.
    aquarelleSelectedTipId.value = 'pen';
    expect(recordedPhotoTips(), 'reveal + dab + pen').toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });

    // Non-bristle response -> no bag (cross-family).
    aquarelleSelectedTipId.value = 'round';
    expect('photoTips' in snapshotAquarelleRecord(), 'reveal + dab + round').toBe(false);

    // Toggle OFF -> no bag even for a bristle response.
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(false);
    expect('photoTips' in snapshotAquarelleRecord(), 'reveal + dab OFF').toBe(false);
  });

  it('with the toggle ON in Photo spray mode: no bag without photo availability, spray bag with it (Medium family only)', () => {
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'bristle-round';
    setAquarelleDabBrushEnabled(true);
    aquarellePhotoTipsAvailable.value = false;
    setAquarellePhotoSprayEnabled(true);
    expect(aquarelleColorMode()).toBe('spray');
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    aquarellePhotoTipsAvailable.value = true;
    expect(recordedPhotoTips()).toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });

    // Spray mode keeps the Medium-only requirement: watercolor tip -> no bag.
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'round';
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);
  });

  it('drops the bag on cross-family pairs and Lift with the toggle ON; Pen 1B records the bag in normal mode', () => {
    aquarellePhotoTipsAvailable.value = false;
    setAquarelleDabBrushEnabled(true);

    // Cross-family: Medium tool + watercolor response -> absent.
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'round';
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    // Cross-family: Watercolor tool + surface-bristle response -> absent.
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'bristle-round';
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);

    // quick 261230-suy: Pen 1B on the Medium tool records the bag in normal mode.
    aquarelleActiveTool.value = 'brush';
    aquarelleSelectedTipId.value = 'pen';
    expect(recordedPhotoTips(), 'pen on the Medium tool').toEqual({
      count: 5,
      spread: 0.5,
      sizeJitter: 0.4,
      rotationJitter: 1,
      opacityJitter: 1,
    });
    // Pen 1B on the Watercolor tool stays out (watercolor arm is the 11 responses).
    aquarelleActiveTool.value = 'watercolor';
    expect('photoTips' in snapshotAquarelleRecord(), 'pen on the Watercolor tool').toBe(false);

    // Lift tool -> absent even on a valid watercolor pair.
    aquarelleSelectedTipId.value = 'round';
    aquarelleActiveTool.value = 'lift';
    expect('photoTips' in snapshotAquarelleRecord()).toBe(false);
  });

  it('buildAquarelleStrokePayload carries the dab bag (watercolor tool included)', () => {
    aquarellePhotoTipsAvailable.value = false;
    aquarelleActiveTool.value = 'watercolor';
    aquarelleSelectedTipId.value = 'round';
    setAquarelleDabBrushEnabled(true);
    setAquarellePhotoTips({
      count: 6,
      spread: 0.3,
      sizeJitter: 0.7,
      rotationJitter: 0.5,
      opacityJitter: 0.25,
    });
    const payload = buildAquarelleStrokePayload() as ReturnType<typeof buildAquarelleStrokePayload> & {
      photoTips?: AquarellePhotoTips;
    };
    expect(payload.photoTips).toEqual({
      count: 6,
      spread: 0.3,
      sizeJitter: 0.7,
      rotationJitter: 0.5,
      opacityJitter: 0.25,
    });
  });

  it('the () => null tip source resolves to the stroke base colour per emitted tip through the sink twin', () => {
    const sink: Array<(u: number, v: number) => string | null> = [];
    const off = registerAquarellePhotoTipSourceSink((source) => {
      if (source) sink.push(source);
    });
    try {
      pushAquarellePhotoTipSource(() => null);
      expect(sink).toHaveLength(1);
      // The AquarelleCanvasLayer sink wrapper: null sample falls back to the
      // stroke base colour (lower-cased), one colour per emitted tip.
      const strokeBaseColor = '#A1B2C3';
      const strokeTipColors: string[] = [];
      const source = sink[0]!;
      const resolve = (u: number, v: number): string => {
        const hex = source(u, 1 - v);
        const resolved = (hex ?? strokeBaseColor).toLowerCase();
        strokeTipColors.push(resolved);
        return resolved;
      };
      const results = [resolve(0.1, 0.2), resolve(0.2, 0.3), resolve(0.3, 0.4), resolve(0.4, 0.5), resolve(0.5, 0.6)];
      expect(results).toEqual(['#a1b2c3', '#a1b2c3', '#a1b2c3', '#a1b2c3', '#a1b2c3']);
      expect(strokeTipColors).toEqual(['#a1b2c3', '#a1b2c3', '#a1b2c3', '#a1b2c3', '#a1b2c3']);
    } finally {
      off();
    }
  });
});
