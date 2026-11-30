// ============================================================
//  aquarelleSheetSignature — the sheet cache's SCRIPT identity
//  (64-28, IN-05).
//
//  KEY = CACHE: a cached sheet may only be restored under the exact
//  script that produced it. The shipped signature hashes only event
//  count, mutation id and point count, so a script edit with equal
//  counts restored a stale sheet. The identity here is a canonical
//  digest of the WHOLE event list — every field of every event,
//  key-order independent, total on malformed payloads.
// ============================================================

import { describe, expect, it } from 'vitest';
import type { StudioStroke } from '@efxlab/efx-paint-host/animation';
import type {
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarelleStrokePayload,
  AquarelleToolOverrides,
} from '@efxlab/efx-watercolor';
import { aquarelleSheetSignature, hasCacheableScript } from './aquarelleSheetSignature';

type Stroke = StudioStroke<AquarelleStrokePayload>;

/** One valid override bag; `tip` is the member the variants perturb. */
function overrides(tip = 1.2): AquarelleToolOverrides {
  return {
    tip,
    aspect: 1,
    rotation: 1,
    sizeCurve: 1,
    scatter: 1,
    capacity: 1,
    grain: 0.8,
    wetRound: 1,
  };
}

function baseStroke(): Stroke {
  return {
    pts: [
      { x: 0.25, y: 0.5, p: 0.6, tx: 10, ty: -4, tw: 0, tick: 0 },
      { x: 0.3, y: 0.55, p: 0.7, tx: 12, ty: -2, tw: 0.1, tick: 3 },
    ],
    ticks: 3,
    cuisson: 12,
    motion: null,
    brushId: 'bristle-flat',
    toolOverrides: { width: 1.2, flow: 0.8 },
    traceSeed: 0x1234abcd,
    recordedOrder: 1000,
    playFrame: 7,
    color: '#204060',
    engine: {
      tool: 'brush',
      color: '#204060',
      params: { width: 40, flow: 0.7, Body: 100 },
      brushId: 'bristle-flat',
      toolOverrides: overrides(),
      mutationId: 9,
      diffusionFrames: 12,
      timestamp: 1000,
      playFrame: 7,
    },
  };
}

function baseDry(): AquarelleDryEvent {
  return { kind: 'dry', tick: 5, recordedOrder: 1001 };
}

function baseEvents(): AquarellePayloadEvent[] {
  return [baseStroke(), baseDry()];
}

function digestOf(events: readonly AquarellePayloadEvent[]): number {
  return aquarelleSheetSignature(events);
}

function withPoint(field: 'x' | 'y' | 'p' | 'tx' | 'ty' | 'tw' | 'tick', value: number): Stroke {
  const stroke = baseStroke();
  const pts = stroke.pts.map((point, index) =>
    index === 0 ? { ...point, [field]: value } : point,
  );
  return { ...stroke, pts };
}

function withStroke(patch: Partial<Stroke>): Stroke {
  return { ...baseStroke(), ...patch };
}

function withEngine(patch: Partial<AquarelleStrokePayload>): Stroke {
  const stroke = baseStroke();
  return { ...stroke, engine: { ...stroke.engine, ...patch } };
}

describe('64-28 canonical sheet signature (IN-05)', () => {
  it('hashes identical event lists equally', () => {
    expect(digestOf(baseEvents())).toBe(digestOf(baseEvents()));
    expect(digestOf([baseStroke()])).toBe(digestOf([baseStroke()]));
  });

  it('is an unsigned 32-bit digest', () => {
    for (const digest of [digestOf([]), digestOf(baseEvents()), digestOf([baseDry()])]) {
      expect(Number.isInteger(digest)).toBe(true);
      expect(digest).toBeGreaterThanOrEqual(0);
      expect(digest).toBeLessThanOrEqual(0xffffffff);
    }
  });

  it('separates two equal-count scripts whose point payload differs', () => {
    const base = digestOf([baseStroke()]);
    const variants: Array<[string, Stroke]> = [
      ['x', withPoint('x', 0.251)],
      ['y', withPoint('y', 0.501)],
      ['pressure', withPoint('p', 0.61)],
      ['tilt x', withPoint('tx', 11)],
      ['tilt y', withPoint('ty', -3)],
      ['tick', withPoint('tick', 1)],
      ['wetness', withPoint('tw', 0.2)],
    ];
    for (const [field, variant] of variants) {
      expect(digestOf([variant]), `point ${field} did not change the digest`).not.toBe(base);
    }
  });

  it('separates two equal-count scripts whose stroke fields differ', () => {
    const base = digestOf([baseStroke()]);
    const variants: Array<[string, Stroke]> = [
      ['ticks', withStroke({ ticks: 4 })],
      ['cuisson', withStroke({ cuisson: 13 })],
      ['traceSeed', withStroke({ traceSeed: 0x1234abce })],
      ['recordedOrder', withStroke({ recordedOrder: 1001 })],
      ['playFrame', withStroke({ playFrame: 8 })],
      ['color', withStroke({ color: '#204061' })],
      ['brushId', withStroke({ brushId: 'bristle-round' })],
    ];
    for (const [field, variant] of variants) {
      expect(digestOf([variant]), `stroke ${field} did not change the digest`).not.toBe(base);
    }
  });

  it('separates two equal-count scripts whose engine payload differs', () => {
    const base = digestOf([baseStroke()]);
    const variants: Array<[string, Stroke]> = [
      ['tool', withEngine({ tool: 'watercolor' })],
      ['mutationId', withEngine({ mutationId: 10 })],
      ['diffusionFrames', withEngine({ diffusionFrames: 11 })],
      ['textureId', withEngine({ textureId: 'canvas-weave' })],
      ['textureRotation', withEngine({ textureRotation: 45 })],
      ['params value', withEngine({ params: { width: 41, flow: 0.7, Body: 100 } })],
      ['params key set', withEngine({ params: { width: 40, flow: 0.7 } })],
      ['toolOverrides', withEngine({ toolOverrides: overrides(1.3) })],
      [
        'anchors',
        withEngine({
          anchors: [
            { x: 0.2, y: 0.2, kind: 'auto' },
            { x: 0.6, y: 0.4, kind: 'bezier' },
          ],
        }),
      ],
      ['curveMode', withEngine({ curveMode: 'spline' })],
      ['vectorDrawn', withEngine({ vectorDrawn: true })],
      ['engine color', withEngine({ color: '#204061' })],
    ];
    for (const [field, variant] of variants) {
      expect(digestOf([variant]), `engine ${field} did not change the digest`).not.toBe(base);
    }
  });

  it('separates Dry events that differ in tick or recordedOrder', () => {
    const base = digestOf([baseDry()]);
    expect(digestOf([{ ...baseDry(), tick: 6 }])).not.toBe(base);
    expect(digestOf([{ ...baseDry(), recordedOrder: 1002 }])).not.toBe(base);
  });

  it('separates event lists that differ only in order', () => {
    expect(digestOf([baseStroke(), baseDry()])).not.toBe(digestOf([baseDry(), baseStroke()]));
  });

  it('is independent of key insertion order in nested records', () => {
    const ordered = withEngine({
      params: { width: 40, flow: 0.7, Body: 100 },
      toolOverrides: overrides(),
    });
    const reordered: Stroke = {
      ...ordered,
      toolOverrides: { flow: 0.8, width: 1.2 },
      engine: {
        ...ordered.engine,
        params: { Body: 100, flow: 0.7, width: 40 },
        toolOverrides: {
          wetRound: 1,
          grain: 0.8,
          capacity: 1,
          scatter: 1,
          sizeCurve: 1,
          rotation: 1,
          aspect: 1,
          tip: 1.2,
        },
        anchors: [
          { y: 0.2, x: 0.2, kind: 'auto', in: { y: 0.1, x: 0.1 }, out: { y: 0.3, x: 0.3 } },
        ],
      },
    };
    const anchorsOrdered = withEngine({
      anchors: [
        { x: 0.2, y: 0.2, kind: 'auto', in: { x: 0.1, y: 0.1 }, out: { x: 0.3, y: 0.3 } },
      ],
    });
    expect(digestOf([reordered])).toBe(digestOf([anchorsOrdered]));
    expect(digestOf([ordered])).toBe(digestOf([{ ...ordered }]));
  });

  it('is total: absent, null, non-finite and empty values never throw', () => {
    const malformed = [
      { kind: 'dry', tick: Number.NaN, recordedOrder: Number.POSITIVE_INFINITY },
      { kind: 'dry', tick: Number.NEGATIVE_INFINITY, recordedOrder: -0 },
    ] as unknown as AquarellePayloadEvent[];
    expect(() => digestOf([])).not.toThrow();
    expect(() => digestOf(malformed)).not.toThrow();
    expect(digestOf([])).toBeTypeOf('number');
    expect(digestOf(malformed)).toBeTypeOf('number');
    const stroke = baseStroke();
    const sparse = {
      ...stroke,
      color: null,
      playFrame: null,
      engine: { ...stroke.engine, params: {}, toolOverrides: undefined, textureId: undefined },
    };
    expect(digestOf([sparse])).toBeTypeOf('number');
  });

  it('encodes an explicit undefined like an absent key', () => {
    const explicit = {
      ...baseStroke(),
      engine: { ...baseStroke().engine, textureId: undefined },
    } as Stroke;
    expect(digestOf([explicit])).toBe(digestOf([baseStroke()]));
  });
});

// ============================================================
//  64-30 (IN-02) — hasCacheableScript.
//
//  The sheet cache had two definitions of "a script": rememberSheet
//  parked any truthy list (an empty array parked under a valid digest
//  and could never be taken), restoreCachedSheet refused empty and
//  absent. The predicate lives beside the digest so the remember side
//  and the restore side answer the same question.
// ============================================================

// ============================================================
//  dup-hidden-marker-divergence — hide is not delete in the sheet
//  cache's identity.
//
//  getAquarelleSeedEvents feeds this digest. While it filtered the
//  render-hidden predicate, a document with stroke X HIDDEN and a
//  document with X DELETED reduced to the SAME visible event list
//  (and so the SAME digest): a sheet cached for one was restored
//  for the other, although the performances differ — hide keeps
//  X's time slot and suppresses only its deposit, delete removes
//  the slot and re-times the replay. The seed now keeps every
//  event, so the marker is part of the identity and the two
//  documents can never collide.
// ============================================================

describe('dup-hidden-marker-divergence — the sheet identity distinguishes hide from delete', () => {
  const hiddenStroke = (): Stroke => withEngine({ hidden: true });

  it('hashes a hidden-marked script apart from the same document spliced (deleted) without the stroke', () => {
    // The PERFORMANCE the seed must describe: three slots, the middle hidden.
    const hiddenList = [baseStroke(), hiddenStroke(), withEngine({ mutationId: 10 })];
    // Deletion is a SPLICE: two slots, no marker, a re-timed replay.
    const deletedList = [baseStroke(), withEngine({ mutationId: 10 })];
    expect(digestOf(hiddenList)).not.toBe(digestOf(deletedList));
    // Both are real scripts (the cache may hold either sheet), they must just
    // never share one identity.
    expect(hasCacheableScript(hiddenList)).toBe(true);
    expect(hasCacheableScript(deletedList)).toBe(true);
  });

  it('hashes the marker itself — hiding one stroke changes the document identity', () => {
    const visible = [baseStroke(), withEngine({ mutationId: 10 })];
    const hidden = [baseStroke(), withEngine({ mutationId: 10, hidden: true })];
    // Hiding suppresses a deposit but keeps the slot: a different sheet, so a
    // different cache identity.
    expect(digestOf(hidden)).not.toBe(digestOf(visible));
  });

  it('is a deterministic function of the full event list', () => {
    const list = [baseStroke(), hiddenStroke()];
    expect(digestOf(list)).toBe(digestOf([baseStroke(), hiddenStroke()]));
  });
});

describe('64-30 hasCacheableScript — one predicate for both cache sides (IN-02)', () => {
  it('treats an absent value, a non-array and an empty array as no script', () => {
    expect(hasCacheableScript(undefined)).toBe(false);
    expect(hasCacheableScript(null)).toBe(false);
    expect(hasCacheableScript('dry')).toBe(false);
    expect(hasCacheableScript({ length: 1, 0: baseDry() })).toBe(false);
    expect(hasCacheableScript([])).toBe(false);
  });

  it('accepts a script with one event and with many', () => {
    expect(hasCacheableScript([baseDry()])).toBe(true);
    expect(hasCacheableScript([baseStroke()])).toBe(true);
    expect(hasCacheableScript(baseEvents())).toBe(true);
  });

  it('narrows a malformed payload to the payload event array', () => {
    const dry = baseDry();
    const value: unknown = [dry];
    if (!hasCacheableScript(value)) throw new Error('a one-event script must be cacheable');
    const first: AquarellePayloadEvent = value[0];
    expect(first).toBe(dry);
  });
});
