// ============================================================
//  scriptTimelineCodec.test.ts — RED-first suite for the
//  watercolor timeline codec prototype (quick 261023-f9c).
//
//  Two formats over the SAME in-memory timeline:
//    - JSON baseline: exact JSON.stringify / JSON.parse round-trip.
//    - AQTL v6 packed binary (61-05; textureId in 63-15; textureRotation in
//      quick 261116-inu; the hidden marker in quick 261130-rvr; the
//      stroke-anchored tip marker in quick 261203-h8x): versioned header,
//      packed stroke metadata, quantized point records (documented
//      tolerances), the vector path inside the engine block — anchor block
//      plus the optional render-mode byte — and the presence-prefixed
//      textureId, its i16 hundredths rotation slot, the u8 hidden presence
//      byte and the u8 tip-anchored presence byte after the vector block.
//  Every corrupt-input case must fail closed with a typed
//  ScriptTimelineCodecError — never a raw RangeError. Versions 1 and 2 are
//  REFUSED outright (no upgrade path, per the project's clean-break law);
//  v3, v4 and v5 are READ: v3 predates the rotation byte (quick 261116-inu),
//  v4 the hidden presence byte (quick 261130-rvr) and v5 the tip-anchored
//  presence byte (quick 261203-h8x), and snapshots written before each
//  still carry them.
// ============================================================

import { describe, expect, it } from 'vitest';
import type {
  AquarelleAnchor,
  AquarellePayloadEvent,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation';
import {
  POINT_DEGREE_STEP,
  POINT_UV_STEP,
  SCRIPT_TIMELINE_BINARY_MAGIC,
  SCRIPT_TIMELINE_BINARY_VERSION,
  ScriptTimelineCodecError,
  decodeScriptTimelineBinary,
  decodeScriptTimelineJson,
  encodeScriptTimelineBinary,
  encodeScriptTimelineJson,
  type ScriptTimelineCodecErrorCode,
} from './scriptTimelineCodec';

// ---------------------------------------------------------------------------
// Representative fixture: 3 play frames, 5 strokes (3/17/64/100/1 points),
// one Dry event, varied tools/params/overrides, one null playFrame.
// ---------------------------------------------------------------------------

const FULL_OVERRIDES = {
  tip: 1.2,
  aspect: 0.8,
  rotation: 15,
  sizeCurve: 2,
  scatter: 0.5,
  capacity: 0.75,
  grain: 3,
  wetRound: 1,
};

const PARTIAL_OVERRIDES = { tip: 1.25, grain: 0.5 };

function fixturePoint(index: number, total: number): StudioPoint {
  const t = total <= 1 ? 0 : index / (total - 1);
  return {
    x: 0.05 + 0.8 * t,
    y: 0.15 + 0.7 * (((index * 7) % 11) / 10),
    p: 0.2 + 0.7 * (((index * 3) % 9) / 8),
    tx: -20 + (index % 5) * 10,
    ty: 15 - (index % 4) * 5,
    tw: (index % 7) * 3,
    tick: index,
  };
}

interface StrokeSpec {
  playFrame: number | null;
  ticks: number;
  cuisson: number;
  brushId: string;
  toolOverrides: Record<string, number>;
  traceSeed: number;
  recordedOrder: number;
  color: string | null;
  // quick 261121-mtu: the payload union grew to five; the codec appends
  // `watercolor` at code 4 and keeps the legacy 0-3 values frozen.
  // quick 261225-hvk: the rail Pen left the studio — code 2 is reused by the
  // Blender (clean break: a legacy rail-pen snapshot decodes as blender).
  // quick 261228-fmr: `photoPrint` appends at code 5.
  tool: 'brush' | 'watercolor' | 'water' | 'blender' | 'lift' | 'photoPrint';
  params: Record<string, number>;
  mutationId?: number;
  diffusionFrames?: number;
  timestamp: number;
  enginePlayFrame?: number;
  engineOverrides?: Record<string, number>;
}

function makeStroke(spec: StrokeSpec, pointCount: number): StudioStroke<AquarelleStrokePayload> {
  const pts = Array.from({ length: pointCount }, (_, index) => fixturePoint(index, pointCount));
  return {
    pts,
    ticks: spec.ticks,
    cuisson: spec.cuisson,
    motion: null,
    brushId: spec.brushId,
    toolOverrides: spec.toolOverrides,
    traceSeed: spec.traceSeed,
    recordedOrder: spec.recordedOrder,
    playFrame: spec.playFrame,
    color: spec.color,
    engine: {
      tool: spec.tool,
      color: spec.color,
      params: spec.params,
      brushId: spec.brushId,
      toolOverrides: spec.engineOverrides as unknown as AquarelleStrokePayload['toolOverrides'],
      mutationId: spec.mutationId,
      diffusionFrames: spec.diffusionFrames,
      timestamp: spec.timestamp,
      playFrame: spec.enginePlayFrame,
    },
  };
}

const STROKE_A: StrokeSpec = {
  playFrame: 0,
  ticks: 2,
  cuisson: 0,
  brushId: 'round-soft',
  toolOverrides: {},
  traceSeed: 111,
  recordedOrder: 1.5,
  color: '#112233',
  tool: 'brush',
  params: { size: 12, water: 50 },
  mutationId: 101,
  timestamp: 1000,
  enginePlayFrame: 0,
};

const STROKE_B: StrokeSpec = {
  playFrame: 0,
  ticks: 16,
  cuisson: 3,
  brushId: 'flat-wet',
  toolOverrides: FULL_OVERRIDES,
  traceSeed: 222,
  recordedOrder: 2.25,
  color: '#445566',
  tool: 'water',
  params: { size: 24, flow: 30, water: 60 },
  mutationId: 102,
  diffusionFrames: 3,
  timestamp: 1001.25,
  enginePlayFrame: 0,
  engineOverrides: FULL_OVERRIDES,
};

const STROKE_C: StrokeSpec = {
  playFrame: 7,
  ticks: 63,
  cuisson: 0,
  brushId: 'ink',
  toolOverrides: PARTIAL_OVERRIDES,
  traceSeed: 333,
  recordedOrder: 2.75,
  color: null,
  tool: 'blender',
  params: {},
  timestamp: 1002.5,
  enginePlayFrame: 7,
};

const STROKE_D: StrokeSpec = {
  playFrame: 7,
  ticks: 99,
  cuisson: 12,
  brushId: 'lift-broad',
  toolOverrides: {},
  traceSeed: 444,
  recordedOrder: 3.5,
  color: '#778899',
  tool: 'lift',
  params: { size: 40 },
  mutationId: 104,
  diffusionFrames: 12,
  timestamp: 1003.75,
  enginePlayFrame: 7,
};

const STROKE_E: StrokeSpec = {
  playFrame: null,
  ticks: 1,
  cuisson: 0,
  brushId: 'dot',
  toolOverrides: { sizeCurve: 2, capacity: 0.75 },
  traceSeed: 555,
  recordedOrder: 4.125,
  color: '#aabbcc',
  tool: 'brush',
  params: { size: 2, dry: 10 },
  mutationId: 105,
  timestamp: 1004,
};

const FIXTURE: AquarellePayloadEvent[] = [
  makeStroke(STROKE_A, 3),
  makeStroke(STROKE_B, 17),
  { kind: 'dry', tick: 42, recordedOrder: 2.0 },
  makeStroke(STROKE_C, 64),
  makeStroke(STROKE_D, 100),
  makeStroke(STROKE_E, 1),
];

const TOTAL_POINTS = 3 + 17 + 64 + 100 + 1;

// Pinned after the first measured run — never guessed.
// 61-05: the watercolor binary grew by one vector-flags byte per stroke
// (5 strokes in FIXTURE): the measured v1 length was 3737.
// 63-15: AQTL v3 adds one textureId presence byte per stroke (5 in FIXTURE).
// quick 261116-inu: AQTL v4 adds one textureRotation presence byte per stroke
// (5 in FIXTURE): 3747 + 5 = 3752.
// quick 261130-rvr: AQTL v5 adds one hidden presence byte per stroke
// (5 in FIXTURE): 3752 + 5 = 3757.
// quick 261203-h8x: AQTL v6 adds one tip-anchored presence byte per stroke
// (5 in FIXTURE): 3757 + 5 = 3762; quick 261213-tpo's tipOffset presence
// byte adds one per stroke (5 in FIXTURE): 3762 + 5 = 3767;
// pressure-size-rerender: AQTL v13 adds one solidPressureSize presence byte
// per stroke (5 in FIXTURE): 3767 + 5 = 3772.
// quick 261225-hvk: STROKE_C's rail-pen fixture became the blender (clean
// break) — the JSON grows 4 bytes ('pen' → 'blender'): 18068 + 4 = 18072;
// the binary tool slot is unchanged.
// quick 261227-ikj: AQTL v14 adds one colorStops presence byte per stroke
// (5 in FIXTURE): 3772 + 5 = 3777.
// quick 261228-fmr: AQTL v15 appends tool code 5 only — no wire-layout
// change, so the binary length stays 3777; the JSON baseline is unchanged.
// 2026-12-28 UAT round 4: AQTL v16 adds one photoFluid presence byte per
// stroke (5 in FIXTURE): 3777 + 5 = 3782.
// quick 261229-fu7: AQTL v17 adds one photoTips pair presence byte per
// stroke (5 in FIXTURE): 3782 + 5 = 3787.
const JSON_BYTE_LENGTH = 18072;
const BINARY_BYTE_LENGTH = 3787;
// quick 261229-fu7: the v17 presence byte per stroke moves 18072 / 3787 from
// 4.78 to 4.77.
const MEASURED_RATIO = 4.77;

const asStroke = (event: AquarellePayloadEvent): StudioStroke<AquarelleStrokePayload> =>
  event as StudioStroke<AquarelleStrokePayload>;

const isDry = (event: AquarellePayloadEvent): boolean =>
  (event as { kind?: string }).kind === 'dry';

function expectedCode(run: () => unknown): ScriptTimelineCodecErrorCode | 'no-throw' {
  try {
    run();
    return 'no-throw';
  } catch (error) {
    expect(error).toBeInstanceOf(ScriptTimelineCodecError);
    return (error as ScriptTimelineCodecError).code;
  }
}

// ---------------------------------------------------------------------------
// Minimal one-stroke buffer: a documented fixed layout so corrupt-byte tests
// can address exact fields. Header 24 bytes, then (AQTL v17):
//   24 kind | 25 mutation presence | 26 play presence | 27 ticks | 31 cuisson
//   35 traceSeed | 39 recordedOrder(f64) | 47 brushId len | 49 brushId
//   50 color presence | 51 overrides mask | 52 engine tool
//   53 engine color presence | 54 engine brushId len | 56 engine brushId
//   57 params count | 61 engine overrides mask | 62 engine mutation presence
//   63 engine diffusion presence | 64 timestamp(f64) | 72 engine play presence
//   73 vectorFlags | 74 texture presence | 75 rotation presence
//   76 hidden presence | 77 tip-anchored presence | 78 tipOffset presence
//   | 79 solidPressureSize presence | 80 colorStops presence
//   | 81 photoFluid presence | 82 photoTips presence | 83 pointCount
//   | 87 point record
// ---------------------------------------------------------------------------

const MINIMAL_RECORDED_ORDER_OFFSET = 39;
const MINIMAL_BRUSH_ID_LENGTH_OFFSET = 47;
const MINIMAL_TOOL_OFFSET = 52;
// 63-15: the texture presence byte sits between the vector block and the
// point count; quick 261116-inu adds the rotation presence byte beside it,
// quick 261130-rvr adds the hidden presence byte, quick 261203-h8x the
// tip-anchored presence byte, quick 261213-tpo the tipOffset presence
// (+ value) marker, pressure-size-rerender the solidPressureSize presence
// (+ value) marker, quick 261227-ikj the colorStops presence byte,
// 2026-12-28 UAT round 4 the photoFluid presence byte and quick 261229-fu7
// the photoTips pair presence byte, so pointCount now starts at 83.
const MINIMAL_POINT_COUNT_OFFSET = 83;
// 61-30: when a curve mode is present it is written AFTER the render-mode byte
// (which is itself absent here), so the code byte sits directly after the
// vectorFlags byte at 73; the texture, rotation, hidden and tip-anchored
// presence bytes follow it and pointCount shifts four bytes later.
const MINIMAL_CURVE_MODE_OFFSET = 74;

// ---------------------------------------------------------------------------
// Vector-stroke layout (61-05): same prefix, then the anchor block.
//   73 vectorFlags (bit 0 anchors, bit 1 render mode) | 74 anchorCount(u16)
//   per anchor: x(f32) y(f32) kind(u8) handleFlags(u8)
//               [in.xy(f32 pair)] [out.xy(f32 pair)] widthPresent(u8) [width(f32)]
//   118 texture presence | 119 rotation presence | 120 hidden presence
//   | 121 tip-anchored presence | 122 tipOffset presence | 123
//   solidPressureSize presence | 124 colorStops presence | 125 photoFluid presence
//   | 126 photoTips presence | 127 pointCount | 131 point
// The presence bytes are written after the WHOLE vector block, so every
// offset inside the anchor block above is unchanged.
// Anchor scalars are f32 on the wire, so every value below is exactly
// representable in binary32 — including the 1.8 factor, stored through
// Math.fround so the whole-stroke deep equality is exact rather than a
// tolerance check. The sparse profile keeps exactly ONE width key.
// ---------------------------------------------------------------------------

const VECTOR_WIDTH_1_8 = Math.fround(1.8);
const VECTOR_ANCHOR_COUNT_OFFSET = 74;

const VECTOR_ANCHORS: readonly AquarelleAnchor[] = [
  { x: 0.25, y: 0.5, kind: 'auto', width: VECTOR_WIDTH_1_8 },
  { x: 0.75, y: 0.125, kind: 'bezier', in: { x: 0.5, y: 0.5 }, out: { x: 1, y: 0 } },
];

/** The minimal one-stroke timeline carrying the two-anchor vector path. */
function vectorStroke(): StudioStroke<AquarelleStrokePayload> {
  const base = minimalStroke();
  return { ...base, engine: { ...base.engine, anchors: VECTOR_ANCHORS } };
}

/** A hand-painted stroke that carries an explicit curve-evaluation mode. */
function handPaintedWithCurveMode(
  mode: 'bezier' | 'spline',
): StudioStroke<AquarelleStrokePayload> {
  const base = minimalStroke();
  return { ...base, engine: { ...base.engine, curveMode: mode } };
}

/** The same path with NO width keys: every anchor uses the default factor. */
function uniformVectorStroke(): StudioStroke<AquarelleStrokePayload> {
  const base = minimalStroke();
  return {
    ...base,
    engine: {
      ...base.engine,
      anchors: [
        { x: 0.25, y: 0.5, kind: 'auto' },
        { x: 0.75, y: 0.125, kind: 'bezier', in: { x: 0.5, y: 0.5 }, out: { x: 1, y: 0 } },
      ],
    },
  };
}

function minimalStroke(): StudioStroke<AquarelleStrokePayload> {
  return {
    // Quantization-exact values (0 and 1 survive round(u16 / 65535)).
    // p = -1 is the live no-pressure sentinel; it survives the AQTL wire.
    pts: [{ x: 1, y: 0, p: -1, tx: 0, ty: 0, tw: 0, tick: 0 }],
    ticks: 1,
    cuisson: 0,
    motion: null,
    brushId: 'b',
    toolOverrides: {},
    traceSeed: 7,
    recordedOrder: 1,
    playFrame: null,
    color: null,
    engine: {
      tool: 'brush',
      color: null,
      params: {},
      brushId: 'b',
      toolOverrides: undefined,
      mutationId: undefined,
      diffusionFrames: undefined,
      timestamp: 1,
      playFrame: undefined,
    },
  };
}

const MINIMAL_EVENTS: AquarellePayloadEvent[] = [minimalStroke()];
const MINIMAL_BYTES = encodeScriptTimelineBinary(MINIMAL_EVENTS);

function corruptMinimal(mutate: (bytes: Uint8Array, view: DataView) => void): Uint8Array {
  const bytes = MINIMAL_BYTES.slice();
  mutate(bytes, new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  return bytes;
}

// ---------------------------------------------------------------------------
// Payload tool codes (quick 261121-mtu: Watercolor appended at code 4)
// ---------------------------------------------------------------------------

describe('payload tool codes (quick 261121-mtu)', () => {
  it('round-trips a watercolor stroke through both codecs', () => {
    const stroke = makeStroke({ ...STROKE_A, tool: 'watercolor' }, 2);
    const [fromJson] = decodeScriptTimelineJson(encodeScriptTimelineJson([stroke]));
    expect(asStroke(fromJson!).engine.tool).toBe('watercolor');
    const [fromBinary] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([stroke]));
    expect(asStroke(fromBinary!).engine.tool).toBe('watercolor');
  });

  // quick 261225-hvk: the Blender takes code 2 (the rail Pen's slot reused,
  // clean break) — both codecs round-trip it with its own tool id.
  it('round-trips a blender stroke through both codecs', () => {
    const stroke = makeStroke({ ...STROKE_A, tool: 'blender' }, 2);
    const [fromJson] = decodeScriptTimelineJson(encodeScriptTimelineJson([stroke]));
    expect(asStroke(fromJson!).engine.tool).toBe('blender');
    const [fromBinary] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([stroke]));
    expect(asStroke(fromBinary!).engine.tool).toBe('blender');
  });

  // quick 261228-fmr: the photo-print reveal tool appends at code 5.
  it('round-trips a photoPrint stroke through both codecs', () => {
    const stroke = makeStroke({ ...STROKE_A, tool: 'photoPrint' }, 2);
    const [fromJson] = decodeScriptTimelineJson(encodeScriptTimelineJson([stroke]));
    expect(asStroke(fromJson!).engine.tool).toBe('photoPrint');
    const [fromBinary] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([stroke]));
    expect(asStroke(fromBinary!).engine.tool).toBe('photoPrint');
  });

  it('keeps the four legacy codes 0-3 and appends watercolor at 4 then photoPrint at 5', () => {
    // Appending (never inserting) is the stored-project contract: every code
    // a shipped script already carries keeps its numeric value. quick
    // 261225-hvk reuses code 2 for the Blender (the rail Pen's slot); quick
    // 261228-fmr appends photoPrint at code 5.
    const codes = (['brush', 'water', 'blender', 'lift', 'watercolor', 'photoPrint'] as const).map((tool) => {
      const base = minimalStroke();
      const stroke = { ...base, engine: { ...base.engine, tool } };
      return [tool, encodeScriptTimelineBinary([stroke])[MINIMAL_TOOL_OFFSET]];
    });
    expect(codes).toEqual([
      ['brush', 0],
      ['water', 1],
      ['blender', 2],
      ['lift', 3],
      ['watercolor', 4],
      ['photoPrint', 5],
    ]);
  });
});

// ---------------------------------------------------------------------------
// JSON baseline
// ---------------------------------------------------------------------------

describe('JSON baseline codec', () => {
  it('round-trips the fixture exactly', () => {
    const decoded = decodeScriptTimelineJson(encodeScriptTimelineJson(FIXTURE));
    expect(decoded).toEqual(FIXTURE);
  });

  it('encodes an empty timeline as "[]" (2 bytes)', () => {
    const encoded = encodeScriptTimelineJson([]);
    expect(encoded.byteLength).toBe(2);
    expect(new TextDecoder().decode(encoded)).toBe('[]');
    expect(decodeScriptTimelineJson(encoded)).toEqual([]);
  });

  it('rejects malformed JSON with a typed error', () => {
    const encoder = new TextEncoder();
    expect(expectedCode(() => decodeScriptTimelineJson(encoder.encode('not json')))).toBe('json-invalid');
    expect(expectedCode(() => decodeScriptTimelineJson(encoder.encode('{"nope":true}')))).toBe('json-invalid');
    expect(expectedCode(() => decodeScriptTimelineJson(new Uint8Array([0xff, 0xfe])))).toBe('json-invalid');
  });

  it('rejects structurally invalid parsed events', () => {
    const encoder = new TextEncoder();
    expect(expectedCode(() => decodeScriptTimelineJson(encoder.encode('[{"kind":"dry","tick":1}]')))).toBe('json-invalid');
    expect(expectedCode(() => decodeScriptTimelineJson(encoder.encode('[{"kind":"dry","tick":1,"recordedOrder":1e999}]')))).toBe('json-invalid');
  });
});

// ---------------------------------------------------------------------------
// Binary round-trip
// ---------------------------------------------------------------------------

describe('AQTL packed binary codec', () => {
  it('pins the magic/version constants', () => {
    expect(SCRIPT_TIMELINE_BINARY_MAGIC).toBe('AQTL');
    // quick 261229-m9x: AQTL v18 is the one encoded version (adds the optional
    // rotationJitter/opacityJitter flags byte inside the per-stroke photoTips
    // pair after sizeJitter); v17 (jitter-less pair, quick 261229-fu7), v16
    // (photo-tips-less, with the photoFluid presence byte), v15
    // (photo-fluid-less, with tool code 5), v14 (tool-code-5-less), v13
    // (color-stops-less), v12 (pressure-size-less), v11 (saturation-less),
    // v10 (grade-less), v9 (relief-depth-less), v8 (blend-mode-less), v7
    // (photo-less), v6 (offset-less), v5 (tip-marker-less), v4 (hidden-less)
    // and v3 (rotation-less) are read, and v1/v2 are refused below.
    expect(SCRIPT_TIMELINE_BINARY_VERSION).toBe(18);
    expect(POINT_UV_STEP).toBeCloseTo(1 / 65535, 12);
    expect(POINT_DEGREE_STEP).toBeCloseTo(0.02, 12);
  });

  it('round-trips a raw-timed trace with repeated and skipped ticks (quick 261116-rp)', () => {
    const base = minimalStroke();
    const point = base.pts[0]!;
    const raw: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      ticks: 9,
      pts: [
        { ...point, tick: 0 },
        { ...point, tick: 0 },
        { ...point, tick: 3 },
        { ...point, tick: 9 },
      ],
    };
    const [decoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([raw]));
    expect(asStroke(decoded!).pts.map((sample) => sample.tick)).toEqual([0, 0, 3, 9]);
    expect(asStroke(decoded!).ticks).toBe(9);
  });

  it('round-trips every metadata field exactly and points within tolerance', () => {
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary(FIXTURE));

    expect(decoded).toHaveLength(FIXTURE.length);
    const decodedPointTotal = decoded.reduce(
      (sum, event) => sum + (isDry(event) ? 0 : asStroke(event).pts.length),
      0,
    );
    expect(decodedPointTotal).toBe(TOTAL_POINTS);
    expect(decoded.map((event) => (isDry(event) ? 'dry' : 'stroke'))).toEqual([
      'stroke',
      'stroke',
      'dry',
      'stroke',
      'stroke',
      'stroke',
    ]);

    for (let index = 0; index < FIXTURE.length; index += 1) {
      const original = FIXTURE[index];
      const roundTripped = decoded[index];

      if (isDry(original)) {
        expect(roundTripped).toEqual(original);
        continue;
      }

      const originalStroke = asStroke(original);
      const decodedStroke = asStroke(roundTripped);

      // Every scalar/string/record/engine field is f64/u32/UTF-8 exact.
      expect({ ...decodedStroke, pts: [] }).toEqual({ ...originalStroke, pts: [] });
      expect(decodedStroke.pts).toHaveLength(originalStroke.pts.length);

      for (let pointIndex = 0; pointIndex < originalStroke.pts.length; pointIndex += 1) {
        const expected = originalStroke.pts[pointIndex];
        const actual = decodedStroke.pts[pointIndex];
        expect(Math.abs(actual.x - expected.x)).toBeLessThanOrEqual(POINT_UV_STEP / 2 + 1e-12);
        expect(Math.abs(actual.y - expected.y)).toBeLessThanOrEqual(POINT_UV_STEP / 2 + 1e-12);
        expect(Math.abs(actual.p - expected.p)).toBeLessThanOrEqual(POINT_UV_STEP / 2 + 1e-12);
        expect(Math.abs(actual.tx - expected.tx)).toBeLessThanOrEqual(POINT_DEGREE_STEP / 2 + 1e-12);
        expect(Math.abs(actual.ty - expected.ty)).toBeLessThanOrEqual(POINT_DEGREE_STEP / 2 + 1e-12);
        expect(Math.abs(actual.tw - expected.tw)).toBeLessThanOrEqual(POINT_DEGREE_STEP / 2 + 1e-12);
        expect(actual.tick).toBe(expected.tick);
      }
    }
  });

  it('preserves playFrame 0 versus null', () => {
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary(FIXTURE));
    expect(asStroke(decoded[0]).playFrame).toBe(0);
    expect(asStroke(decoded[5]).playFrame).toBeNull();
  });

  it('decodes an empty timeline from the 24-byte header', () => {
    const encoded = encodeScriptTimelineBinary([]);
    expect(encoded.byteLength).toBe(24);
    expect(decodeScriptTimelineBinary(encoded)).toEqual([]);
  });

  it('is byte-deterministic and reports real encoded sizes', () => {
    const firstBinary = encodeScriptTimelineBinary(FIXTURE);
    const secondBinary = encodeScriptTimelineBinary(FIXTURE);
    expect(firstBinary).toEqual(secondBinary);

    const json = encodeScriptTimelineJson(FIXTURE);
    const binary = encodeScriptTimelineBinary(FIXTURE);

    expect(json.byteLength).toBe(JSON_BYTE_LENGTH);
    expect(binary.byteLength).toBe(BINARY_BYTE_LENGTH);
    expect(binary.byteLength).toBeLessThan(json.byteLength);
    expect(Number((json.byteLength / binary.byteLength).toFixed(2))).toBe(MEASURED_RATIO);
  });

  it('clamps out-of-range point fields on decode (documented lossy policy)', () => {
    const wild: AquarellePayloadEvent = {
      ...minimalStroke(),
      pts: [{ x: 1.5, y: -0.5, p: 2, tx: 900, ty: -900, tw: 655.5, tick: 3 }],
    };
    const [decoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([wild]));
    const point = asStroke(decoded).pts[0];

    expect(point.x).toBe(1);
    expect(point.y).toBe(0);
    expect(point.p).toBe(1);
    expect(point.tx).toBeCloseTo(655.34, 6);
    expect(point.ty).toBeCloseTo(-655.34, 6);
    expect(point.tw).toBeCloseTo(655.34, 6);
    expect(point.tick).toBe(3);
  });

  it('keeps the live no-pressure sentinel -1 across the wire (261027 UAT round 10)', () => {
    // The live mouse path records p = -1 and the engine derives pressure from
    // speed. Clamping it to 0 on save made every post-restore re-bake paint at
    // minimum pressure — the Move/Apply "lost stroke properties" thinning.
    const stroke = minimalStroke();
    const mixed: AquarellePayloadEvent = {
      ...stroke,
      pts: [
        { x: 0.5, y: 0.5, p: -1, tx: 0, ty: 0, tw: 0, tick: 0 },
        { x: 0.5, y: 0.6, p: 0.6, tx: 0, ty: 0, tw: 0, tick: 1 },
      ],
    };
    const [decoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([mixed]));
    const points = asStroke(decoded).pts;
    expect(points[0]!.p).toBe(-1);
    expect(points[1]!.p).toBeCloseTo(0.6, 4);
  });
});

// ---------------------------------------------------------------------------
// 61-05 — the vector fields in AQTL v2
// ---------------------------------------------------------------------------

describe('AQTL v2 vector payload (61-05)', () => {
  it('round-trips a two-anchor vector stroke deep-equal, order preserved', () => {
    const original = vectorStroke();
    const [decoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([original]));

    // Whole-stroke deep equality, not a field spot-check: metadata, points and
    // the engine block all survive, anchors included.
    expect(decoded).toEqual(original);

    const anchors = asStroke(decoded).engine.anchors!;
    expect(anchors.map((anchor) => anchor.kind)).toEqual(['auto', 'bezier']);

    // Sparse width: exactly the one authored factor, at the first anchor.
    const widths = anchors.filter((anchor) => anchor.width !== undefined);
    expect(widths).toHaveLength(1);
    expect(anchors[0]!.width).toBe(VECTOR_WIDTH_1_8);
    expect(Math.abs(anchors[0]!.width! - 1.8)).toBeLessThan(1e-6);

    // Both anchor kinds survive with their exact shape: an auto anchor stores
    // no handle keys, a bezier anchor round-trips its stored pair.
    expect(Object.keys(anchors[0]!).sort()).toEqual(['kind', 'width', 'x', 'y']);
    expect(anchors[1]!.in).toEqual({ x: 0.5, y: 0.5 });
    expect(anchors[1]!.out).toEqual({ x: 1, y: 0 });
  });

  it('skips the legacy optional byte and decodes the same stroke', () => {
    // Files written while the removed render mode existed carry flag bit 1 and
    // one byte after the anchors. The decoder must read and ignore it.
    const plain = encodeScriptTimelineBinary([vectorStroke()]);
    const LEGACY_FLAG_OFFSET = VECTOR_ANCHOR_COUNT_OFFSET - 1;
    const POINT_COUNT_OFFSET = VECTOR_ANCHOR_COUNT_OFFSET + 43;
    const legacy = new Uint8Array(plain.byteLength + 1);
    legacy.set(plain.subarray(0, POINT_COUNT_OFFSET), 0);
    legacy[POINT_COUNT_OFFSET] = 0; // legacy mode byte
    legacy.set(plain.subarray(POINT_COUNT_OFFSET), POINT_COUNT_OFFSET + 1);
    const view = new DataView(legacy.buffer);
    view.setUint8(LEGACY_FLAG_OFFSET, view.getUint8(LEGACY_FLAG_OFFSET) | 0x02);
    view.setUint32(16, legacy.byteLength - 24, true);

    const [decoded] = decodeScriptTimelineBinary(legacy);
    expect(decoded).toEqual(decodeScriptTimelineBinary(plain)[0]);
  });

  it('costs a hand-painted stroke one vector-flags byte', () => {
    // The version field keeps its u16 width, so bumping it costs nothing. A
    // v2 hand-painted stroke pays the vector-flags byte alone; v3 adds the
    // textureId presence byte (63-15), v4 the textureRotation presence byte
    // (quick 261116-inu), v5 the hidden presence byte (quick 261130-rvr),
    // v6 the tip-anchored presence byte (quick 261203-h8x), v7 the
    // tipOffset presence byte (quick 261213-tpo), v13 the solidPressureSize
    // presence byte (pressure-size-rerender), v14 the colorStops presence
    // byte (quick 261227-ikj), v16 the photoFluid presence byte
    // (2026-12-28 UAT round 4) and v17 the photoTips pair presence byte
    // (quick 261229-fu7) on EVERY stroke.
    const V1_MINIMAL_BYTE_LENGTH = 93;
    const V2_MINIMAL_BYTE_LENGTH = V1_MINIMAL_BYTE_LENGTH + 1;
    const handPainted = minimalStroke();
    expect(encodeScriptTimelineBinary([handPainted]).byteLength).toBe(
      V2_MINIMAL_BYTE_LENGTH + 5 + 2 + 1 + 1,
    );
  });

  it('decodes the same bytes twice to deep-equal objects (idempotence)', () => {
    const bytes = encodeScriptTimelineBinary([vectorStroke()]);
    const first = decodeScriptTimelineBinary(bytes);
    const second = decodeScriptTimelineBinary(bytes);
    expect(second).toEqual(first);
    expect(decodeScriptTimelineBinary(bytes.slice())).toEqual(first);
  });

  it('fails closed when the stream is cut inside the anchor block', () => {
    const bytes = encodeScriptTimelineBinary([vectorStroke()]);
    // Cut inside the second anchor's handle block. The header is patched to the
    // new body length, so this is a genuine anchor-block truncation and not a
    // header length mismatch.
    const cut = bytes.slice(0, 100);
    new DataView(cut.buffer, cut.byteOffset, cut.byteLength).setUint32(
      16,
      cut.byteLength - 24,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(cut))).toBe('truncated');
  });

  it('rejects a hostile anchor count before reading any anchor', () => {
    const bytes = encodeScriptTimelineBinary([vectorStroke()]);
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint16(
      VECTOR_ANCHOR_COUNT_OFFSET,
      0xffff,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-count');
  });
});

// ---------------------------------------------------------------------------
// 61-30 — curve mode in AQTL v2 (G-20)
//
//  A new flag bit and a code byte written LAST in the vector block. A body
//  written without a mode keeps today's exact bytes: no flag bit, no byte.
// ---------------------------------------------------------------------------

describe('AQTL v2 curve mode (61-30 G-20)', () => {
  it("round-trips curveMode 'spline' and leaves an absent mode absent", () => {
    const withMode = handPaintedWithCurveMode('spline');
    const [decoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([withMode]));
    expect(asStroke(decoded).engine.curveMode).toBe('spline');
    expect(decoded).toEqual(withMode);

    const [without] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([minimalStroke()]));
    expect('curveMode' in asStroke(without).engine).toBe(false);
  });

  it('costs exactly one byte for a curve mode and nothing when absent', () => {
    const absent = encodeScriptTimelineBinary([minimalStroke()]);
    const spline = encodeScriptTimelineBinary([handPaintedWithCurveMode('spline')]);
    expect(spline.byteLength).toBe(absent.byteLength + 1);
  });

  it('refuses an unmapped curve-mode code (fail closed, never defaults)', () => {
    const bytes = encodeScriptTimelineBinary([handPaintedWithCurveMode('spline')]);
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint8(
      MINIMAL_CURVE_MODE_OFFSET,
      7,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });
});

// ---------------------------------------------------------------------------
// 261111-wd6 — the per-vertex colour block in AQTL v2.
//
//  A new vector flag bit (1 << 3) and, per anchor, a presence byte plus the
//  verbatim colour string written LAST inside that anchor (after the width).
//  A path with no anchor colour never sets the bit and never writes a block
//  byte, so every pre-existing byte stays put. The reader validates the
//  presence marker and the u16 length before reading, exactly like every
//  other string on this wire.
// ---------------------------------------------------------------------------

describe('AQTL v2 per-vertex colour (261111-wd6)', () => {
  // Same prefix as every one-stroke fixture: the vector-flags byte sits just
  // before the anchor count.
  const VECTOR_FLAG_OFFSET = 73;
  const VECTOR_FLAG_ANCHOR_COLOR = 1 << 3;

  /** Two `auto` anchors, no widths, no handles; the first may carry a colour. */
  function coloredVectorStroke(color?: string): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return {
      ...base,
      engine: {
        ...base.engine,
        anchors: [
          { x: 0.25, y: 0.5, kind: 'auto', ...(color === undefined ? {} : { color }) },
          { x: 0.75, y: 0.125, kind: 'auto' },
        ],
      },
    };
  }

  it('leaves an anchor-colourless path byte-identical (bit 3 clear)', () => {
    const plain = encodeScriptTimelineBinary([minimalStroke()]);
    expect(plain.byteLength).toBe(103);
    expect(plain[VECTOR_FLAG_OFFSET]).toBe(0);

    const colourless = encodeScriptTimelineBinary([coloredVectorStroke()]);
    expect(colourless[VECTOR_FLAG_OFFSET] & VECTOR_FLAG_ANCHOR_COLOR).toBe(0);
    // No colour block at all: the colourless path pays only the v3 texture
    // presence byte, the v4 rotation presence byte, the v5 hidden presence
    // byte, the v6 tip-anchored presence byte, the v7 tipOffset presence byte,
    // the v13 solidPressureSize presence byte, the v14 colorStops presence
    // byte, the v16 photoFluid presence byte and the v17 photoTips pair
    // presence byte over the v2 118 bytes.
    expect(colourless.byteLength).toBe(127);
  });

  it('costs one presence byte per anchor plus 1 + 2 + UTF-8 bytes for a colour', () => {
    const colourless = encodeScriptTimelineBinary([coloredVectorStroke()]);
    const coloured = encodeScriptTimelineBinary([coloredVectorStroke('#ff0000')]);
    // Coloured anchor: presence + u16 length + 7 UTF-8 bytes for `#ff0000`.
    // The colourless anchor inside the same path: its presence byte alone.
    expect(coloured.byteLength).toBe(colourless.byteLength + 1 + 2 + 7 + 1);

    const short = encodeScriptTimelineBinary([coloredVectorStroke('#0f0')]);
    expect(short.byteLength).toBe(colourless.byteLength + 1 + 2 + 4 + 1);

    expect(coloured[VECTOR_FLAG_OFFSET] & VECTOR_FLAG_ANCHOR_COLOR).not.toBe(0);
  });

  it('round-trips the colour verbatim and materialises no key on a colourless anchor', () => {
    const stroke = coloredVectorStroke('#ff0000');
    const [decoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([stroke]));
    expect(decoded).toEqual(stroke);
    const anchors = asStroke(decoded).engine.anchors!;
    expect(anchors[0]!.color).toBe('#ff0000');
    expect('color' in anchors[1]!).toBe(false);

    // The wire is verbatim: this layer never canonicalises a colour.
    const upper = coloredVectorStroke('#FF0000');
    const [upperDecoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([upper]));
    expect(asStroke(upperDecoded).engine.anchors![0]!.color).toBe('#FF0000');
  });

  it('is byte-identical when a decoded coloured stroke is re-encoded', () => {
    const first = encodeScriptTimelineBinary([coloredVectorStroke('#103c65')]);
    const decoded = decodeScriptTimelineBinary(first);
    expect(encodeScriptTimelineBinary(decoded)).toEqual(first);
  });

  it('fails closed when the stream is cut inside the colour string', () => {
    // One anchor only, so the anchor-count lower bound cannot fire first and
    // the cut really lands inside the UTF-8 string.
    const base = minimalStroke();
    const single: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: {
        ...base.engine,
        anchors: [{ x: 0.25, y: 0.5, kind: 'auto', color: '#ff0000' }],
      },
    };
    const bytes = encodeScriptTimelineBinary([single]);
    // From the anchor start (76): x/y/kind/handleFlags/widthPresence (11
    // bytes), then colour presence (87), u16 length (88), UTF-8 (90..96).
    // Cutting at 94 leaves 4 of the 7 string bytes.
    const cut = bytes.slice(0, 94);
    new DataView(cut.buffer, cut.byteOffset, cut.byteLength).setUint32(
      16,
      cut.byteLength - 24,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(cut))).toBe('truncated');
  });

  it('refuses a colour presence marker that is not 0 or 1', () => {
    const bytes = encodeScriptTimelineBinary([coloredVectorStroke('#ff0000')]);
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint8(87, 2);
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('refuses a non-string anchor colour at encode (fail closed)', () => {
    const stroke = coloredVectorStroke();
    (asStroke(stroke).engine.anchors![0] as unknown as { color?: unknown }).color = 42;
    expect(expectedCode(() => encodeScriptTimelineBinary([stroke]))).toBe('invalid-value');
  });

  it('accepts bit 7 (the 261128-pfd smoothing marker) instead of refusing it', () => {
    const bytes = encodeScriptTimelineBinary([coloredVectorStroke()]);
    // 0x10 is the 62-UAT drawn marker; bits 5 and 6 (0x20/0x40) are the
    // documented LEGACY relief markers (quick 261124-1d7); bit 7 (0x80) is
    // the relief-smoothing marker (quick 261128-pfd). Every bit of the u8
    // flags byte now has a meaning, so the next reserved bit is 0x100 —
    // not expressible here; a ninth marker must bump the format.
    const flags = bytes[VECTOR_FLAG_OFFSET]!;
    expect(flags).toBe(0x01); // the anchors bit — this fixture is a path
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint8(
      VECTOR_FLAG_OFFSET,
      flags | 0x80,
    );
    const decoded = decodeScriptTimelineBinary(bytes);
    expect(decoded).toHaveLength(1);
    expect(asStroke(decoded[0]!).engine.smoothRelief).toBe(true);
  });

  it('round-trips the drawn provenance bit with no extra payload byte (62-UAT)', () => {
    const plain = coloredVectorStroke();
    const drawn: StudioStroke<AquarelleStrokePayload> = {
      ...plain,
      engine: { ...plain.engine, vectorDrawn: true },
    };
    const plainBytes = encodeScriptTimelineBinary([plain]);
    const drawnBytes = encodeScriptTimelineBinary([drawn]);
    // The bit IS the whole marker: the encoded size never changes.
    expect(drawnBytes.byteLength).toBe(plainBytes.byteLength);
    expect(drawnBytes[VECTOR_FLAG_OFFSET] & 0x10).toBe(0x10);

    const decoded = decodeScriptTimelineBinary(drawnBytes);
    expect(decoded).toHaveLength(1);
    expect((decoded[0] as StudioStroke<AquarelleStrokePayload>).engine.vectorDrawn).toBe(true);

    // Absence stays absent — a hand-painted or converted stroke gains no key.
    const decodedPlain = decodeScriptTimelineBinary(plainBytes);
    expect('vectorDrawn' in (decodedPlain[0] as StudioStroke<AquarelleStrokePayload>).engine)
      .toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 63-15 (G-63-5) — the texture axis rides the wire.
//
//  `engine.textureId` is a presence-prefixed, u16-length UTF-8 id written
//  AFTER the whole vector block and BEFORE pointCount. Absence stays absent:
//  the decoder never materialises a `textureId: undefined` key, and the
//  codec enforces presence + a non-empty string only — no registry lookup,
//  no lift policy (that is `toStudioStroke`'s single projection).
// ---------------------------------------------------------------------------

describe('AQTL v3 textureId (63-15 G-63-5)', () => {
  function texturedStroke(textureId: string): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, textureId } };
  }

  it('round-trips a textured stroke deep-equal and re-encodes byte-identically', () => {
    const textured = texturedStroke('wc/custom-abc');

    const first = encodeScriptTimelineBinary([textured]);
    const decoded = decodeScriptTimelineBinary(first);

    expect(decoded).toEqual([textured]);
    expect(encodeScriptTimelineBinary(decoded)).toEqual(first);
  });

  it('round-trips a machine-library id and re-encodes byte-identically', () => {
    const textured = texturedStroke('wc/custom-chalk');

    const first = encodeScriptTimelineBinary([textured]);
    const decoded = decodeScriptTimelineBinary(first);

    expect(decoded).toEqual([textured]);
    expect(encodeScriptTimelineBinary(decoded)).toEqual(first);
  });

  it('costs one presence byte for absence and 1 + 2 + UTF-8 bytes for an id', () => {
    // No anchors: flags at 73, texture presence at 74. Every stroke pays the
    // presence byte (0 for absence, 1 for a carried id); a present id adds
    // the u16 length plus the UTF-8 bytes on top of the same stroke.
    const plain = encodeScriptTimelineBinary([minimalStroke()]);
    expect(plain[74]).toBe(0);

    const id = 'wc/custom-chalk';
    const bytes = encodeScriptTimelineBinary([texturedStroke(id)]);
    expect(bytes[74]).toBe(1);
    expect(bytes.byteLength).toBe(
      plain.byteLength + 2 + new TextEncoder().encode(id).byteLength,
    );
  });

  it('refuses an empty or non-string textureId at encode (fail closed)', () => {
    expect(expectedCode(() => encodeScriptTimelineBinary([texturedStroke('')]))).toBe(
      'invalid-string',
    );

    const nonString = texturedStroke('wc/custom-chalk');
    (asStroke(nonString).engine as { textureId?: unknown }).textureId = 42;
    expect(expectedCode(() => encodeScriptTimelineBinary([nonString]))).toBe('invalid-string');
  });

  it('refuses a texture presence marker that is not 0 or 1', () => {
    const bytes = encodeScriptTimelineBinary([texturedStroke('wc/custom-chalk')]);
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint8(74, 2);
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails closed when the texture id length runs past the body', () => {
    const bytes = encodeScriptTimelineBinary([texturedStroke('wc/custom-chalk')]);
    // No anchors: flags at 73, presence at 74, u16 length at 75.
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint16(75, 0xffff, true);
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('truncated');
  });

  it('writes one presence byte for a textureless lift stroke and invents no key', () => {
    const base = minimalStroke();
    const lift: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: { ...base.engine, tool: 'lift' },
    };

    const bytes = encodeScriptTimelineBinary([lift]);
    // Same size as any textureless stroke: the presence bytes are the only
    // additions.
    expect(bytes.byteLength).toBe(MINIMAL_BYTES.byteLength);

    const [decoded] = decodeScriptTimelineBinary(bytes);
    expect('textureId' in asStroke(decoded).engine).toBe(false);
    expect('textureRotation' in asStroke(decoded).engine).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// quick 261116-inu — the texture rotation axis.
//
//  ONE unit crosses every carrier and it is integer DEGREES. The only
//  hundredths boundary in the feature is this byte body: the encoder writes
//  `presence + i16(Math.round(degrees * 100))` right after the textureId block
//  and the decoder divides by 100 exactly once. The anti-mixup test pins both
//  halves: the raw slot reads 3700 while the decoded field is exactly 37.
// ---------------------------------------------------------------------------

describe('AQTL v4 textureRotation (quick 261116-inu)', () => {
  function rotatedStroke(
    textureId: string | undefined,
    textureRotation: number,
  ): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return {
      ...base,
      engine: {
        ...base.engine,
        ...(textureId !== undefined ? { textureId } : {}),
        textureRotation,
      },
    };
  }

  const ROTATION_ID = 'wc/custom-rot';
  // No anchors: flags 73, texture presence 74, u16 length 75-76, id bytes,
  // rotation presence, i16 hundredths.
  const ROTATION_PRESENCE_OFFSET = 75 + 2 + new TextEncoder().encode(ROTATION_ID).byteLength;
  const ROTATION_HUNDREDTHS_OFFSET = ROTATION_PRESENCE_OFFSET + 1;

  it('round-trips a rotated stroke deep-equal and re-encodes byte-identically', () => {
    const rotated = rotatedStroke(ROTATION_ID, 37);

    const first = encodeScriptTimelineBinary([rotated]);
    const decoded = decodeScriptTimelineBinary(first);

    expect(decoded).toEqual([rotated]);
    expect(encodeScriptTimelineBinary(decoded)).toEqual(first);
  });

  it('leaves an absent rotation absent and pays the one presence byte', () => {
    const plain = encodeScriptTimelineBinary([minimalStroke()]);
    expect(plain[75]).toBe(0);

    const [decoded] = decodeScriptTimelineBinary(plain);
    expect('textureRotation' in asStroke(decoded).engine).toBe(false);
  });

  it('costs one presence byte every stroke plus 2 bytes when a rotation is carried', () => {
    const rotated = encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, 0)]);
    const absent = encodeScriptTimelineBinary([
      {
        ...minimalStroke(),
        engine: { ...minimalStroke().engine, textureId: ROTATION_ID },
      },
    ]);
    // The rotation presence byte is paid by every stroke (0 in `absent`); a
    // carried rotation flips that marker to 1 and adds the i16 hundredths
    // slot — so the incremental cost is exactly 2 bytes.
    expect(rotated[ROTATION_PRESENCE_OFFSET]).toBe(1);
    expect(rotated.byteLength).toBe(absent.byteLength + 2);
  });

  it('anti-mixup: the i16 slot holds 3700 while the decoded field is exactly 37', () => {
    // One unit everywhere in memory and in every JSON carrier — degrees. The
    // ONLY thousand-fold representation lives inside these two wire bytes, so
    // a future degree/hundredths mix-up on either side breaks here.
    const bytes = encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, 37)]);
    expect(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getInt16(
      ROTATION_HUNDREDTHS_OFFSET,
      true,
    )).toBe(3700);

    const [decoded] = decodeScriptTimelineBinary(bytes);
    expect(asStroke(decoded).engine.textureRotation).toBe(37);
    expect(asStroke(decoded).engine.textureRotation).not.toBe(3700);
    expect(asStroke(decoded).engine.textureRotation).not.toBe(0.37);
  });

  it('round-trips the range boundaries -180 and 180', () => {
    for (const degrees of [-180, 180]) {
      const [decoded] = decodeScriptTimelineBinary(
        encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, degrees)]),
      );
      expect(asStroke(decoded).engine.textureRotation, `degrees ${degrees}`).toBe(degrees);
    }
  });

  it('refuses a non-integer or out-of-range rotation at encode (fail closed)', () => {
    for (const bad of [37.5, 181, -181, 3700, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        expectedCode(() => encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, bad)])),
        `rotation ${bad}`,
      ).toBe('invalid-value');
    }
  });

  it('refuses a rotation presence marker that is not 0 or 1', () => {
    const bytes = encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, 37)]);
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint8(
      ROTATION_PRESENCE_OFFSET,
      2,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('rejects decoded hundredths outside -18000..18000', () => {
    const tooFar = encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, 37)]);
    new DataView(tooFar.buffer, tooFar.byteOffset, tooFar.byteLength).setInt16(
      ROTATION_HUNDREDTHS_OFFSET,
      18001,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(tooFar))).toBe('invalid-value');

    const tooNegative = encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, 37)]);
    new DataView(tooNegative.buffer, tooNegative.byteOffset, tooNegative.byteLength).setInt16(
      ROTATION_HUNDREDTHS_OFFSET,
      -18001,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(tooNegative))).toBe('invalid-value');
  });

  it('decodes negative hundredths back to negative degrees', () => {
    const [decoded] = decodeScriptTimelineBinary(
      encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, -120)]),
    );
    expect(asStroke(decoded).engine.textureRotation).toBe(-120);
  });

  it('rejects hundredths that are not a whole degree instead of decoding a fraction', () => {
    // 4550 hundredths would decode to 45.5 degrees. The unit law keeps DEGREES
    // integral in memory, so a fractional value would make the encoder refuse
    // every later save of this timeline — refuse it at the boundary instead.
    const fractional = encodeScriptTimelineBinary([rotatedStroke(ROTATION_ID, 37)]);
    new DataView(fractional.buffer, fractional.byteOffset, fractional.byteLength).setInt16(
      ROTATION_HUNDREDTHS_OFFSET,
      4550,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(fractional))).toBe('invalid-value');
  });
});

// ---------------------------------------------------------------------------
// 61-05 task 3 — the codec-level determinism the reopen path relies on.
// ---------------------------------------------------------------------------

describe('AQTL v2 encode/decode fixed point (61-05)', () => {
  it('is byte-identical when a decoded vector stroke is re-encoded', () => {
    const stroke = vectorStroke();
    const first = encodeScriptTimelineBinary([stroke]);
    const decoded = decodeScriptTimelineBinary(first);

    const second = encodeScriptTimelineBinary(decoded);
    expect(second).toEqual(first);
    expect(decodeScriptTimelineBinary(second)).toEqual(decoded);
  });

  it('leaves no width residue on a uniform path', () => {
    const first = encodeScriptTimelineBinary([uniformVectorStroke()]);
    const decoded = decodeScriptTimelineBinary(first);

    // The decoder must not materialise a default `width` key the encoder
    // would then have to write — that residue would grow every reopen.
    const anchors = asStroke(decoded[0]!).engine.anchors!;
    expect(anchors.every((anchor) => !('width' in anchor))).toBe(true);

    const second = encodeScriptTimelineBinary(decoded);
    expect(second.byteLength).toBe(first.byteLength);
    expect(second).toEqual(first);
  });

  it('is byte-stable across three passes and decodes idempotently', () => {
    const first = encodeScriptTimelineBinary([vectorStroke()]);
    let bytes = first;
    for (let pass = 0; pass < 3; pass += 1) {
      bytes = encodeScriptTimelineBinary(decodeScriptTimelineBinary(bytes));
      expect(bytes).toEqual(first);
    }
    expect(decodeScriptTimelineBinary(first)).toEqual(decodeScriptTimelineBinary(first));
  });
});

// ---------------------------------------------------------------------------
// Fail-closed decode / encode
// ---------------------------------------------------------------------------

describe('AQTL fail-closed validation', () => {
  it('pins the minimal one-stroke layout used by the corrupt-byte helpers', () => {
    // v1 measured 93 bytes; v2 adds the one vector-flags byte (the version
    // field keeps its u16 width, so its bump costs nothing); v3 adds the
    // textureId presence byte (63-15); v4 adds the textureRotation presence
    // byte (quick 261116-inu); v5 adds the hidden presence byte
    // (quick 261130-rvr); v6 adds the tip-anchored presence byte
    // (quick 261203-h8x); v7 adds the tipOffset presence byte
    // (quick 261213-tpo): 98 + 1 = 99; v13 adds the solidPressureSize
    // presence byte (pressure-size-rerender): 99 + 1 = 100; v14 adds the
    // colorStops presence byte (quick 261227-ikj): 100 + 1 = 101; v16 adds
    // the photoFluid presence byte (2026-12-28 UAT round 4): 101 + 1 = 102;
    // v17 adds the photoTips pair presence byte (quick 261229-fu7):
    // 102 + 1 = 103.
    expect(MINIMAL_BYTES.byteLength).toBe(103);
    expect(decodeScriptTimelineBinary(MINIMAL_BYTES)).toEqual(MINIMAL_EVENTS);
  });

  it('reads a v3 body (no rotation, hidden or tip markers) and upgrades it on re-encode', () => {
    // quick 261116-inu / quick 261130-rvr / quick 261203-h8x / quick
    // 261213-tpo / pressure-size-rerender / quick 261227-ikj / 2026-12-28
    // UAT round 4 / quick 261229-fu7: v3 is the rotation-less, hidden-less AND
    // tip-marker-less predecessor. The minimal fixture's rotation presence
    // byte sits at offset 75, the hidden presence byte at 76, the
    // tip-anchored presence byte at 77, the tipOffset presence byte at 78,
    // the solidPressureSize presence byte at 79, the colorStops presence
    // byte at 80, the photoFluid presence byte at 81 and the photoTips pair
    // presence byte at 82 (no texture, no anchors), so dropping all eight
    // yields a genuine v3 body.
    const v3 = new Uint8Array(MINIMAL_BYTES.byteLength - 8);
    v3.set(MINIMAL_BYTES.subarray(0, 75));
    v3.set(MINIMAL_BYTES.subarray(83), 75);
    const view = new DataView(v3.buffer, v3.byteOffset, v3.byteLength);
    view.setUint16(4, 3, true);
    view.setUint32(16, view.getUint32(16, true) - 8, true);

    const decoded = decodeScriptTimelineBinary(v3);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect(asStroke(decoded[0]!).engine).not.toHaveProperty('textureRotation');
    expect('hidden' in asStroke(decoded[0]!).engine).toBe(false);
    expect('tipStrokeAnchored' in asStroke(decoded[0]!).engine).toBe(false);
    expect('tipOffset' in asStroke(decoded[0]!).engine).toBe(false);
    expect('solidPressureSize' in asStroke(decoded[0]!).engine).toBe(false);
    expect('colorStops' in asStroke(decoded[0]!).engine).toBe(false);
    expect('photoFluid' in asStroke(decoded[0]!).engine).toBe(false);

    // The encoder writes v16: the next save upgrades the body, and a
    // rotation-less, visible stroke lands byte-identical to its v3 content
    // plus the seven presence bytes.
    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });

  it('validates the header before allocating', () => {
    const badMagic = corruptMinimal((bytes) => {
      bytes[0] = 0x00;
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(badMagic))).toBe('magic-mismatch');

    // 63-15 / quick 261116-inu: versions 1 and 2 are refused outright — there
    // is no upgrade path for payloads that predate the texture format. v3 is
    // NOT refused: it differs from v4 by exactly the absent rotation byte.
    for (const version of [1, 2] as const) {
      const retired = corruptMinimal((_bytes, view) => {
        view.setUint16(4, version, true);
      });
      expect(
        expectedCode(() => decodeScriptTimelineBinary(retired)),
        `version ${version}`,
      ).toBe('unsupported-version');
    }

    expect(expectedCode(() => decodeScriptTimelineBinary(MINIMAL_BYTES.slice(0, 12)))).toBe('truncated');

    const badBodyLength = corruptMinimal((_bytes, view) => {
      view.setUint32(16, view.getUint32(16, true) + 1, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(badBodyLength))).toBe('invalid-length');

    const tooManyEvents = corruptMinimal((_bytes, view) => {
      view.setUint32(8, 0xffffffff, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(tooManyEvents))).toBe('invalid-count');
  });

  it('rejects trailing bytes', () => {
    const withTrailing = new Uint8Array(MINIMAL_BYTES.byteLength + 1);
    withTrailing.set(MINIMAL_BYTES);
    expect(expectedCode(() => decodeScriptTimelineBinary(withTrailing))).toBe('trailing-bytes');
  });

  it('fails closed on truncated strings', () => {
    const truncatedString = corruptMinimal((_bytes, view) => {
      view.setUint16(MINIMAL_BRUSH_ID_LENGTH_OFFSET, 0xffff, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(truncatedString))).toBe('truncated');
  });

  it('rejects a point count that cannot fit before reading points', () => {
    const tooManyPoints = corruptMinimal((_bytes, view) => {
      view.setUint32(MINIMAL_POINT_COUNT_OFFSET, 2, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(tooManyPoints))).toBe('invalid-count');
  });

  it('rejects a totalPointCount that disagrees with the event bodies', () => {
    const mismatched = corruptMinimal((_bytes, view) => {
      view.setUint32(12, 0, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(mismatched))).toBe('invalid-count');
  });

  it('rejects unknown tags and non-finite metadata', () => {
    const unknownKind = corruptMinimal((bytes) => {
      bytes[24] = 9;
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(unknownKind))).toBe('invalid-tag');

    const unknownTool = corruptMinimal((bytes) => {
      bytes[MINIMAL_TOOL_OFFSET] = 9;
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(unknownTool))).toBe('invalid-tag');

    const nonFinite = corruptMinimal((_bytes, view) => {
      view.setFloat64(MINIMAL_RECORDED_ORDER_OFFSET, Number.NaN, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(nonFinite))).toBe('invalid-value');
  });

  it('refuses unsupported motion, unknown tools, and bad override entries on encode', () => {
    const withMotion: AquarellePayloadEvent = {
      ...minimalStroke(),
      motion: { strokeDeformation: 10, strokePosition: 5 },
    };
    expect(expectedCode(() => encodeScriptTimelineBinary([withMotion]))).toBe('unsupported-motion');

    const unknownTool = minimalStroke();
    (unknownTool.engine as unknown as { tool: string }).tool = 'crayon';
    expect(expectedCode(() => encodeScriptTimelineBinary([unknownTool]))).toBe('invalid-tag');

    const unknownOverride = {
      ...minimalStroke(),
      toolOverrides: { bogus: 1 },
    } as unknown as StudioStroke<AquarelleStrokePayload>;
    expect(expectedCode(() => encodeScriptTimelineBinary([unknownOverride]))).toBe('invalid-tag');

    const nonNumericOverride = {
      ...minimalStroke(),
      toolOverrides: { tip: 'x' },
    } as unknown as StudioStroke<AquarelleStrokePayload>;
    expect(expectedCode(() => encodeScriptTimelineBinary([nonNumericOverride]))).toBe('invalid-value');
  });

  it('refuses non-finite numeric state and oversized strings on encode', () => {
    const nonFiniteOrder = { ...minimalStroke(), recordedOrder: Number.POSITIVE_INFINITY };
    expect(expectedCode(() => encodeScriptTimelineBinary([nonFiniteOrder]))).toBe('invalid-value');

    const nonFinitePoint = {
      ...minimalStroke(),
      pts: [{ x: Number.NaN, y: 0, p: 0, tx: 0, ty: 0, tw: 0, tick: 0 }],
    };
    expect(expectedCode(() => encodeScriptTimelineBinary([nonFinitePoint]))).toBe('invalid-value');

    const longBrush = { ...minimalStroke(), brushId: 'x'.repeat(70000) };
    expect(expectedCode(() => encodeScriptTimelineBinary([longBrush]))).toBe('invalid-string');
  });
});

// ---------------------------------------------------------------------------
// quick 261130-rvr — AQTL v5: the per-stroke visibility presence byte.
//
//  `hidden` is a RENDER-INPUT marker (absent = visible, present must be
//  `true`). v4 is the hidden-less predecessor, so v5 writes one u8 presence
//  byte per stroke AFTER the textureRotation presence byte and BEFORE
//  pointCount, and reads v3, v4 and v5 bodies.
// ---------------------------------------------------------------------------

describe('AQTL v5 hidden-stroke marker (quick 261130-rvr)', () => {
  function hiddenMinimalStroke(): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, hidden: true } };
  }

  it('round-trips one hidden and one visible stroke: marker preserved, absent key absent', () => {
    const visible = minimalStroke();
    const hidden = hiddenMinimalStroke();
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary([visible, hidden]));

    expect(decoded).toEqual([visible, hidden]);
    expect('hidden' in asStroke(decoded[0]!).engine).toBe(false);
    expect(asStroke(decoded[1]!).engine.hidden).toBe(true);

    // The presence byte rides EVERY v5 stroke, so the marker adds no bytes —
    // only the marker value at the documented offset (76 precedes pointCount).
    const visibleBytes = encodeScriptTimelineBinary([visible]);
    const hiddenBytes = encodeScriptTimelineBinary([hidden]);
    expect(hiddenBytes.byteLength).toBe(visibleBytes.byteLength);
    expect(visibleBytes[76]).toBe(0);
    expect(hiddenBytes[76]).toBe(1);
  });

  it('reads a v4 body (no hidden or tip markers) and upgrades it on re-encode', () => {
    // quick 261130-rvr / quick 261203-h8x / quick 261213-tpo /
    // pressure-size-rerender / quick 261227-ikj / 2026-12-28 UAT round 4 /
    // quick 261229-fu7: v4 is the hidden-less AND tip-marker-less
    // predecessor. The minimal fixture's hidden presence byte sits at offset
    // 76, the tip-anchored presence byte at 77, the tipOffset presence byte
    // at 78, the solidPressureSize presence byte at 79, the colorStops
    // presence byte at 80, the photoFluid presence byte at 81 and the
    // photoTips pair presence byte at 82 (no texture, no anchors), so
    // dropping all seven yields a genuine v4 body.
    const v4 = new Uint8Array(MINIMAL_BYTES.byteLength - 7);
    v4.set(MINIMAL_BYTES.subarray(0, 76));
    v4.set(MINIMAL_BYTES.subarray(83), 76);
    const view = new DataView(v4.buffer, v4.byteOffset, v4.byteLength);
    view.setUint16(4, 4, true);
    view.setUint32(16, view.getUint32(16, true) - 7, true);

    const decoded = decodeScriptTimelineBinary(v4);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect('hidden' in asStroke(decoded[0]!).engine).toBe(false);
    expect('tipStrokeAnchored' in asStroke(decoded[0]!).engine).toBe(false);
    expect('tipOffset' in asStroke(decoded[0]!).engine).toBe(false);
    expect('solidPressureSize' in asStroke(decoded[0]!).engine).toBe(false);
    expect('colorStops' in asStroke(decoded[0]!).engine).toBe(false);
    expect('photoFluid' in asStroke(decoded[0]!).engine).toBe(false);

    // The encoder writes v16: the next save upgrades the body, and an
    // unmarked stroke lands byte-identical to its v4 content plus the six
    // presence bytes.
    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });

  it('refuses a hidden presence marker that is not 0 or 1', () => {
    const bytes = corruptMinimal((_bytes, view) => {
      view.setUint8(76, 2);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('refuses a present non-true engine.hidden on encode', () => {
    for (const bad of [false, 0, 'true'] as const) {
      const stroke = minimalStroke();
      (stroke.engine as { hidden?: unknown }).hidden = bad;
      expect(
        expectedCode(() => encodeScriptTimelineBinary([stroke])),
        `hidden ${String(bad)}`,
      ).toBe('invalid-value');
    }
  });
});

// ---------------------------------------------------------------------------
// quick 261203-h8x — AQTL v6: the stroke-anchored tip marker.
//
//  `tipStrokeAnchored` is a RENDER-INPUT marker (absent = the shipped
//  dab-frame tip law, present must be `true`) minted by the record seam for a
//  textured bristle stroke, exactly like `smoothRelief`/`hidden`. v5 is the
//  marker-less predecessor, so v6 writes one u8 presence byte per stroke
//  AFTER the hidden presence byte and BEFORE pointCount, and reads v3-v6
//  bodies.
// ---------------------------------------------------------------------------

describe('AQTL v6 tipStrokeAnchored marker (quick 261203-h8x)', () => {
  const TIP_TEXTURE = 'probe/tip-ab';
  // No anchors: flags 73, texture presence 74, u16 length 75-76, id bytes,
  // rotation presence, hidden presence, tip-anchored presence.
  const TIP_MARKER_OFFSET =
    74 + 1 + 2 + new TextEncoder().encode(TIP_TEXTURE).byteLength + 1 + 1;

  function textureOnlyStroke(): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, textureId: TIP_TEXTURE } };
  }

  function anchoredStroke(): StudioStroke<AquarelleStrokePayload> {
    const base = textureOnlyStroke();
    return { ...base, engine: { ...base.engine, tipStrokeAnchored: true } };
  }

  it('round-trips the marker true and leaves an unmarked stroke absent', () => {
    const plain = textureOnlyStroke();
    const anchored = anchoredStroke();
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary([plain, anchored]));

    expect(decoded).toEqual([plain, anchored]);
    expect('tipStrokeAnchored' in asStroke(decoded[0]!).engine).toBe(false);
    expect(asStroke(decoded[1]!).engine.tipStrokeAnchored).toBe(true);

    // The presence byte rides EVERY v6 stroke; the marker adds no extra
    // bytes — only its value differs at the documented offset.
    const plainBytes = encodeScriptTimelineBinary([plain]);
    const anchoredBytes = encodeScriptTimelineBinary([anchored]);
    expect(anchoredBytes.byteLength).toBe(plainBytes.byteLength);
    expect(plainBytes[TIP_MARKER_OFFSET]).toBe(0);
    expect(anchoredBytes[TIP_MARKER_OFFSET]).toBe(1);

    // A save after a load is faithful byte-for-byte.
    expect(encodeScriptTimelineBinary(decoded)).toEqual(
      encodeScriptTimelineBinary([plain, anchored]),
    );
  });

  it('refuses a present non-true tipStrokeAnchored on encode', () => {
    for (const bad of [false, 0, 'true', 1] as const) {
      const stroke = anchoredStroke();
      (stroke.engine as { tipStrokeAnchored?: unknown }).tipStrokeAnchored = bad;
      expect(
        expectedCode(() => encodeScriptTimelineBinary([stroke])),
        `tipStrokeAnchored ${String(bad)}`,
      ).toBe('invalid-value');
    }
  });

  it('reads a v5 body (no tip markers) and upgrades it on re-encode', () => {
    // quick 261203-h8x / quick 261213-tpo / pressure-size-rerender / quick
    // 261227-ikj / 2026-12-28 UAT round 4 / quick 261229-fu7: v5 is the
    // tip-marker-less predecessor. The minimal fixture's tip-anchored
    // presence byte sits at offset 77, the tipOffset presence byte at 78,
    // the solidPressureSize presence byte at 79, the colorStops presence
    // byte at 80, the photoFluid presence byte at 81 and the photoTips pair
    // presence byte at 82 (no texture, no anchors), so dropping all six
    // yields a genuine v5 body.
    const v5 = new Uint8Array(MINIMAL_BYTES.byteLength - 6);
    v5.set(MINIMAL_BYTES.subarray(0, 77));
    v5.set(MINIMAL_BYTES.subarray(83), 77);
    const view = new DataView(v5.buffer, v5.byteOffset, v5.byteLength);
    view.setUint16(4, 5, true);
    view.setUint32(16, view.getUint32(16, true) - 6, true);

    const decoded = decodeScriptTimelineBinary(v5);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect('tipStrokeAnchored' in asStroke(decoded[0]!).engine).toBe(false);
    expect('tipOffset' in asStroke(decoded[0]!).engine).toBe(false);
    expect('solidPressureSize' in asStroke(decoded[0]!).engine).toBe(false);
    expect('colorStops' in asStroke(decoded[0]!).engine).toBe(false);
    expect('photoFluid' in asStroke(decoded[0]!).engine).toBe(false);

    // The encoder writes v16: the next save upgrades the body, and an
    // unmarked stroke lands byte-identical to its v5 content plus the five
    // presence bytes.
    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });

  it('refuses a tip-anchored presence marker that is not 0 or 1', () => {
    const bytes = corruptMinimal((_bytes, view) => {
      view.setUint8(77, 2);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('reads a v6 body (no tipOffset marker) and upgrades it on re-encode', () => {
    // quick 261213-tpo / pressure-size-rerender / quick 261227-ikj /
    // 2026-12-28 UAT round 4 / quick 261229-fu7: v6 is the offset-less
    // predecessor. The minimal fixture's tipOffset presence byte sits at
    // offset 78, the solidPressureSize presence byte at 79, the colorStops
    // presence byte at 80, the photoFluid presence byte at 81 and the
    // photoTips pair presence byte at 82 (no texture, no anchors), so
    // dropping all five yields a genuine v6 body.
    const v6 = new Uint8Array(MINIMAL_BYTES.byteLength - 5);
    v6.set(MINIMAL_BYTES.subarray(0, 78));
    v6.set(MINIMAL_BYTES.subarray(83), 78);
    const view = new DataView(v6.buffer, v6.byteOffset, v6.byteLength);
    view.setUint16(4, 6, true);
    view.setUint32(16, view.getUint32(16, true) - 5, true);

    const decoded = decodeScriptTimelineBinary(v6);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect('tipOffset' in asStroke(decoded[0]!).engine).toBe(false);
    expect('solidPressureSize' in asStroke(decoded[0]!).engine).toBe(false);
    expect('colorStops' in asStroke(decoded[0]!).engine).toBe(false);
    expect('photoFluid' in asStroke(decoded[0]!).engine).toBe(false);

    // The encoder writes v16: the next save upgrades the body, and an
    // absent-offset stroke lands byte-identical to its v6 content plus the
    // four 0 presence bytes.
    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });
});

// ---------------------------------------------------------------------------
// pressure-size-rerender — AQTL v13: the per-stroke solidPressureSize marker.
//
//  `solidPressureSize` is a BRUSH-SETTING value recorded per stroke for the
//  Solid family (integer 0..SOLID_PRESSURE_SIZE_MAX). v7..v12 are the
//  marker-less predecessors, so v13 writes one u8 presence byte plus one u16
//  value per marked stroke AFTER the tipOffset marker and BEFORE pointCount.
// ---------------------------------------------------------------------------

describe('AQTL v13 solidPressureSize marker (pressure-size-rerender)', () => {
  it('reads a v7 body (no solidPressureSize marker) and upgrades it on re-encode', () => {
    // The minimal fixture's solidPressureSize presence byte sits at offset 79,
    // the colorStops presence byte at 80, the photoFluid presence byte at 81
    // and the photoTips pair presence byte at 82 (no texture, no anchors; the
    // tipOffset presence byte at 78 is 0), so dropping all four yields a
    // genuine v7 body.
    const v7 = new Uint8Array(MINIMAL_BYTES.byteLength - 4);
    v7.set(MINIMAL_BYTES.subarray(0, 79));
    v7.set(MINIMAL_BYTES.subarray(83), 79);
    const view = new DataView(v7.buffer, v7.byteOffset, v7.byteLength);
    view.setUint16(4, 7, true);
    view.setUint32(16, view.getUint32(16, true) - 4, true);

    const decoded = decodeScriptTimelineBinary(v7);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect('solidPressureSize' in asStroke(decoded[0]!).engine).toBe(false);
    expect('colorStops' in asStroke(decoded[0]!).engine).toBe(false);
    expect('photoFluid' in asStroke(decoded[0]!).engine).toBe(false);

    // The encoder writes v16: the next save upgrades the body, and an
    // unmarked stroke lands byte-identical to its v7 content plus the three
    // presence bytes.
    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });
});

// ---------------------------------------------------------------------------
// quick 261213-tpo — AQTL v7: the tipOffset marker.
//
//  `tipOffset` is a RENDER-INPUT value (absent = the shipped 1, present must
//  be an integer 0..TIP_OFFSET_MAX) recorded for surface bristle responses at
//  a value other than 1. v6 is the marker-less predecessor, so v7 writes one
//  u8 presence byte plus one u16 value per marked stroke AFTER the
//  tip-anchored presence byte and BEFORE pointCount, and reads v3-v7 bodies.
//  (UAT follow-up: the value widened from u8 to u16 so the Studio row can
//  scale the offset with the canvas — 1080p reads as 0..1920.)
// ---------------------------------------------------------------------------

describe('AQTL v7 tipOffset marker (quick 261213-tpo)', () => {
  // No anchors, no texture: hidden 76, tip-anchored 77, tipOffset presence
  // 78, value 79..80 (u16 LE); pointCount then starts at 81.
  const TIP_OFFSET_PRESENCE = 78;
  const TIP_OFFSET_VALUE = 79;

  function offsetMinimalStroke(value: number): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, tipOffset: value } };
  }

  it('round-trips a recorded tipOffset and leaves a default stroke absent', () => {
    const plain = minimalStroke();
    const stamped = offsetMinimalStroke(0);
    const tiled = offsetMinimalStroke(4);
    const decoded = decodeScriptTimelineBinary(
      encodeScriptTimelineBinary([plain, stamped, tiled]),
    );

    expect(decoded).toEqual([plain, stamped, tiled]);
    expect('tipOffset' in asStroke(decoded[0]!).engine).toBe(false);
    expect(asStroke(decoded[1]!).engine.tipOffset).toBe(0);
    expect(asStroke(decoded[2]!).engine.tipOffset).toBe(4);

    // Absent costs the one presence byte; present costs presence + u16 value.
    const plainBytes = encodeScriptTimelineBinary([plain]);
    const stampedBytes = encodeScriptTimelineBinary([stamped]);
    expect(plainBytes[TIP_OFFSET_PRESENCE]).toBe(0);
    expect(stampedBytes[TIP_OFFSET_PRESENCE]).toBe(1);
    expect(stampedBytes[TIP_OFFSET_VALUE]).toBe(0);
    expect(stampedBytes[TIP_OFFSET_VALUE + 1]).toBe(0);
    // The absent stroke already pays the one presence byte; the marked one
    // adds the u16 value on top of it (+2).
    expect(stampedBytes.byteLength).toBe(plainBytes.byteLength + 2);

    // A save after a load is faithful byte-for-byte.
    expect(encodeScriptTimelineBinary(decoded)).toEqual(
      encodeScriptTimelineBinary([plain, stamped, tiled]),
    );
  });

  it('refuses a non-integer or out-of-range tipOffset on encode', () => {
    for (const bad of [1.5, -1, 0x10000, '2', Number.NaN] as const) {
      const stroke = minimalStroke();
      (stroke.engine as { tipOffset?: unknown }).tipOffset = bad;
      expect(
        expectedCode(() => encodeScriptTimelineBinary([stroke])),
        `tipOffset ${String(bad)}`,
      ).toBe('invalid-value');
    }
  });

  it('refuses a tipOffset presence marker that is not 0 or 1', () => {
    const bytes = corruptMinimal((_bytes, view) => {
      view.setUint8(TIP_OFFSET_PRESENCE, 2);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('round-trips a canvas-scale value in the u16 slot', () => {
    // 1920 = the 1080p canvas width, the Studio row's ceiling there.
    const bytes = encodeScriptTimelineBinary([offsetMinimalStroke(1920)]);
    expect(bytes[TIP_OFFSET_VALUE]).toBe(1920 & 0xff);
    expect(bytes[TIP_OFFSET_VALUE + 1]).toBe(1920 >> 8);
    const [decoded] = decodeScriptTimelineBinary(bytes);
    expect(asStroke(decoded!).engine.tipOffset).toBe(1920);
    // The top of the recorded domain is representable too.
    const [top] = decodeScriptTimelineBinary(
      encodeScriptTimelineBinary([offsetMinimalStroke(0xffff)]),
    );
    expect(asStroke(top!).engine.tipOffset).toBe(0xffff);
  });
});

// ---------------------------------------------------------------------------
// quick 261124-1d7 — the AQTL v4 reader accepts the two LEGACY relief markers.
//
//  The reverted 261123-jak/kpy build wrote vectorFlags bit 5 (erode) and bit 6
//  (deposit) into real snapshots between 2026-11-23 15:36 and 17:08. Both are
//  bit-only markers with NO payload byte: accepting them consumes nothing, so
//  the stream cannot desync. They are accepted and DISCARDED — the engine
//  gains neither `reliefOnly` nor `relief`, and the encoder never writes them,
//  so the next save drops them from the file. Bit 7 and above stay refused.
// ---------------------------------------------------------------------------

describe('261124-1d7 legacy relief markers (bit 5/6)', () => {
  // Same prefix as every one-stroke fixture: the vector-flags byte sits just
  // before the texture presence byte (see the documented minimal layout in
  // the "Minimal one-stroke buffer" banner above). Scoped to this describe —
  // the identically named constant next door belongs to its own fixture.
  const VECTOR_FLAG_OFFSET = 73;

  /** The minimal stroke carrying the drawn-by-the-vector-pen provenance. */
  function drawnMinimalStroke(): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, vectorDrawn: true } };
  }

  it('decodes a body carrying bits 5/6 as the drawn stroke and re-encodes to the original bytes', () => {
    const plainBytes = encodeScriptTimelineBinary([minimalStroke()]);
    const drawnBytes = encodeScriptTimelineBinary([drawnMinimalStroke()]);

    // The drawn bit is the whole marker: same size, one differing byte.
    expect(drawnBytes.byteLength).toBe(plainBytes.byteLength);
    const differingOffsets: number[] = [];
    for (let offset = 0; offset < drawnBytes.byteLength; offset += 1) {
      if (plainBytes[offset] !== drawnBytes[offset]) differingOffsets.push(offset);
    }
    expect(differingOffsets).toEqual([VECTOR_FLAG_OFFSET]);
    expect(plainBytes[VECTOR_FLAG_OFFSET]).toBe(0x00);
    expect(drawnBytes[VECTOR_FLAG_OFFSET]).toBe(0x10);

    // The window's real shape: 0x10 | 0x20 | 0x40.
    const legacy = drawnBytes.slice();
    legacy[VECTOR_FLAG_OFFSET] = 0x70;

    const decoded = decodeScriptTimelineBinary(legacy);
    expect(decoded).toHaveLength(1);
    expect(decoded).toEqual([drawnMinimalStroke()]);
    const engine = asStroke(decoded[0]!).engine;
    expect(engine.vectorDrawn).toBe(true);
    expect('reliefOnly' in engine).toBe(false);
    expect('relief' in engine).toBe(false);

    // Convergent repair: the encoder writes no bit 5/6, so the next save
    // reproduces the plain drawn bytes and the file is cleaned.
    expect(encodeScriptTimelineBinary(decoded)).toEqual(drawnBytes);
  });

  it('no longer treats bit 7 as reserved (smoothing marker, quick 261128-pfd)', () => {
    // quick 261128-pfd claimed bit 7 for the Cmd-held relief-smoothing
    // marker. With every bit of the u8 flags byte now defined, the reserved
    // bit is 0x100 — beyond this byte; a ninth marker must bump the format.
    const smooth = encodeScriptTimelineBinary([
      { ...minimalStroke(), engine: { ...minimalStroke().engine, smoothRelief: true } },
    ]);
    expect(smooth[VECTOR_FLAG_OFFSET]).toBe(0x80);
    const decoded = decodeScriptTimelineBinary(smooth);
    expect(decoded).toHaveLength(1);
    expect(asStroke(decoded[0]!).engine.smoothRelief).toBe(true);
  });

  it('never writes bits 5/6: the maximal marker stroke encodes 0x1d', () => {
    const base = minimalStroke();
    const maximal: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: {
        ...base.engine,
        anchors: [
          { x: 0.25, y: 0.5, kind: 'auto', color: '#ff0000' },
          { x: 0.75, y: 0.125, kind: 'auto' },
        ],
        curveMode: 'spline',
        vectorDrawn: true,
      },
    };
    const bytes = encodeScriptTimelineBinary([maximal]);
    // Only the flags byte is asserted — payload bytes elsewhere in the buffer
    // legitimately carry 0x20/0x40 patterns.
    const flags = bytes[VECTOR_FLAG_OFFSET]!;
    expect(flags).toBe(0x1d);
    expect(flags & 0x60).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// quick 261128-pfd — the relief-smoothing marker rides vectorFlags bit 7.
//
//  Bit-only, exactly like the 62-UAT drawn marker: NO payload byte follows,
//  so the encoded size is identical to the flagless stroke and only the
//  flags byte differs. A clear bit decodes to an ABSENT key (never
//  `smoothRelief: undefined`), and a save is faithful byte-for-byte.
// ---------------------------------------------------------------------------

describe('quick 261128-pfd relief-smoothing marker (bit 7)', () => {
  const VECTOR_FLAG_OFFSET = 73;
  const VECTOR_FLAG_SMOOTH_RELIEF = 1 << 7;

  function smoothMinimalStroke(): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, smoothRelief: true } };
  }

  it('round-trips smoothRelief as the flag bit alone, with no extra payload byte', () => {
    const plainBytes = encodeScriptTimelineBinary([minimalStroke()]);
    const smoothBytes = encodeScriptTimelineBinary([smoothMinimalStroke()]);

    // The bit IS the whole marker: the encoded size never changes.
    expect(smoothBytes.byteLength).toBe(plainBytes.byteLength);
    const differingOffsets: number[] = [];
    for (let offset = 0; offset < smoothBytes.byteLength; offset += 1) {
      if (plainBytes[offset] !== smoothBytes[offset]) differingOffsets.push(offset);
    }
    expect(differingOffsets).toEqual([VECTOR_FLAG_OFFSET]);
    expect(plainBytes[VECTOR_FLAG_OFFSET]).toBe(0x00);
    expect(smoothBytes[VECTOR_FLAG_OFFSET]).toBe(VECTOR_FLAG_SMOOTH_RELIEF);

    const decoded = decodeScriptTimelineBinary(smoothBytes);
    expect(decoded).toHaveLength(1);
    expect((decoded[0] as StudioStroke<AquarelleStrokePayload>).engine.smoothRelief).toBe(true);

    // Absence stays absent — an ordinary stroke gains no key.
    const decodedPlain = decodeScriptTimelineBinary(plainBytes);
    expect('smoothRelief' in (decodedPlain[0] as StudioStroke<AquarelleStrokePayload>).engine)
      .toBe(false);

    // A save after a load is faithful byte-for-byte.
    expect(encodeScriptTimelineBinary(decoded)).toEqual(smoothBytes);
  });

  it('keeps bits 5/6 accepted-and-discarded alongside bit 7', () => {
    const smoothBytes = encodeScriptTimelineBinary([smoothMinimalStroke()]);
    const legacy = smoothBytes.slice();
    legacy[VECTOR_FLAG_OFFSET] = 0x80 | 0x20 | 0x40;

    const decoded = decodeScriptTimelineBinary(legacy);
    expect(decoded).toEqual([smoothMinimalStroke()]);
    const engine = asStroke(decoded[0]!).engine;
    expect(engine.smoothRelief).toBe(true);
    expect('reliefOnly' in engine).toBe(false);
    expect('relief' in engine).toBe(false);
    // The legacy bits drop on the next save.
    expect(encodeScriptTimelineBinary(decoded)).toEqual(smoothBytes);
  });

  it('encodes 0x80 for the marker alone and 0x90 beside the drawn marker', () => {
    const smooth = encodeScriptTimelineBinary([smoothMinimalStroke()]);
    expect(smooth[VECTOR_FLAG_OFFSET]).toBe(0x80);

    const base = minimalStroke();
    const double: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: { ...base.engine, vectorDrawn: true, smoothRelief: true },
    };
    const both = encodeScriptTimelineBinary([double]);
    expect(both[VECTOR_FLAG_OFFSET]).toBe(0x90);
    expect(decodeScriptTimelineBinary(both)).toEqual([double]);
  });
});

// ---------------------------------------------------------------------------
// 2026-12-28 UAT round 4 — AQTL v16: the per-stroke photoFluid presence byte.
//
//  The fluid-reveal marker (a Cmd-held watercolor photo-print stroke) is a
//  u8 presence byte written AFTER colorStops and BEFORE pointCount — the
//  fourteenth engine marker. The flags byte is full (bits 0..7), so by the
//  version law the marker bumps the format (v15 → v16) instead of claiming a
//  value. Absent writes 0 and invents no key; present must be `true`.
// ---------------------------------------------------------------------------

describe('2026-12-28 UAT round 4 photoFluid marker (v16)', () => {
  const PHOTO_FLUID_PRESENCE_OFFSET = 81;
  const VECTOR_FLAG_OFFSET = 73;

  function fluidMinimalStroke(): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, photoFluid: true } };
  }

  it('round-trips photoFluid as the presence byte, invents no key when absent, and keeps the size', () => {
    const plainBytes = encodeScriptTimelineBinary([minimalStroke()]);
    const fluidBytes = encodeScriptTimelineBinary([fluidMinimalStroke()]);

    // Presence 0 vs 1: one byte, same size as the flagless stroke.
    expect(plainBytes[PHOTO_FLUID_PRESENCE_OFFSET]).toBe(0);
    expect(fluidBytes[PHOTO_FLUID_PRESENCE_OFFSET]).toBe(1);
    expect(fluidBytes.byteLength).toBe(plainBytes.byteLength);

    const decodedFluid = decodeScriptTimelineBinary(fluidBytes);
    expect(decodedFluid).toHaveLength(1);
    expect((decodedFluid[0] as StudioStroke<AquarelleStrokePayload>).engine.photoFluid).toBe(true);

    // Absence stays absent — a plain stroke gains no key.
    const decodedPlain = decodeScriptTimelineBinary(plainBytes);
    expect('photoFluid' in (decodedPlain[0] as StudioStroke<AquarelleStrokePayload>).engine)
      .toBe(false);

    // A save after a load is faithful byte-for-byte.
    expect(encodeScriptTimelineBinary(decodedFluid)).toEqual(fluidBytes);
    // The vector flags byte is untouched by the marker (bit-free).
    expect(fluidBytes[VECTOR_FLAG_OFFSET]).toBe(0);
  });

  it('refuses a photoFluid presence byte that is not 0 or 1 on decode', () => {
    const bytes = MINIMAL_BYTES.slice();
    bytes[PHOTO_FLUID_PRESENCE_OFFSET] = 2;
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('refuses a non-true photoFluid value at the encode boundary', () => {
    const stroke: StudioStroke<AquarelleStrokePayload> = {
      ...minimalStroke(),
      engine: { ...minimalStroke().engine, photoFluid: 'true' as unknown as true },
    };
    expect(expectedCode(() => encodeScriptTimelineBinary([stroke]))).toBe('invalid-value');
  });

  it('reads a v15 body (no photoFluid presence byte) and upgrades it on re-encode', () => {
    // Drop the photoFluid presence byte at 81 and the photoTips pair presence
    // byte at 82 (no texture, no anchors): the remaining bytes are a genuine
    // v15 body.
    const v15 = new Uint8Array(MINIMAL_BYTES.byteLength - 2);
    v15.set(MINIMAL_BYTES.subarray(0, PHOTO_FLUID_PRESENCE_OFFSET));
    v15.set(MINIMAL_BYTES.subarray(PHOTO_FLUID_PRESENCE_OFFSET + 2), PHOTO_FLUID_PRESENCE_OFFSET);
    const view = new DataView(v15.buffer, v15.byteOffset, v15.byteLength);
    view.setUint16(4, 15, true);
    view.setUint32(16, view.getUint32(16, true) - 2, true);

    const decoded = decodeScriptTimelineBinary(v15);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect('photoFluid' in asStroke(decoded[0]!).engine).toBe(false);

    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });
});
