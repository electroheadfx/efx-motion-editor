// ============================================================
//  scriptTimelineCodec.photoTips.test.ts — quick 261229-fu7:
//  AQTL v17, the per-stroke Photo tips bag + its paired tipColors series.
//
//  ONE u8 presence byte rides the engine block after photoFluid and BEFORE
//  pointCount: 0 = neither field (one byte, no key invented); 1 = both follow
//  — u8 count, f64 spread, f64 sizeJitter, u16 colour count, then per colour
//  u8 r, u8 g, u8 b. The encoder refuses a one-sided pair and any malformed
//  bag or colour list BEFORE writing a byte; the decoder refuses out-of-range
//  bags, zero counts, over-cap counts and a colour table that runs past the
//  body; a v16 body still decodes with both fields absent and upgrades on
//  re-encode.
// ============================================================

import { describe, expect, it } from 'vitest';
import {
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
  PHOTO_TIPS_MAX_COLORS,
  type AquarellePayloadEvent,
  type AquarellePhotoTips,
  type AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import type { StudioStroke } from '@efxlab/efx-paint-host/animation';
import {
  SCRIPT_TIMELINE_BINARY_VERSION,
  ScriptTimelineCodecError,
  decodeScriptTimelineBinary,
  decodeScriptTimelineJson,
  encodeScriptTimelineBinary,
  encodeScriptTimelineJson,
  type ScriptTimelineCodecErrorCode,
} from './scriptTimelineCodec';

const asStroke = (event: AquarellePayloadEvent): StudioStroke<AquarelleStrokePayload> =>
  event as StudioStroke<AquarelleStrokePayload>;

function expectedCode(run: () => unknown): ScriptTimelineCodecErrorCode | 'no-throw' {
  try {
    run();
    return 'no-throw';
  } catch (error) {
    expect(error).toBeInstanceOf(ScriptTimelineCodecError);
    return (error as ScriptTimelineCodecError).code;
  }
}

function minimalStroke(): StudioStroke<AquarelleStrokePayload> {
  return {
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

function tippedStroke(
  photoTips: AquarellePhotoTips,
  tipColors: readonly string[],
): StudioStroke<AquarelleStrokePayload> {
  const base = minimalStroke();
  return { ...base, engine: { ...base.engine, photoTips, tipColors } };
}

const MINIMAL_EVENTS: AquarellePayloadEvent[] = [minimalStroke()];
const MINIMAL_BYTES = encodeScriptTimelineBinary(MINIMAL_EVENTS);

// Minimal one-stroke v17 layout: 24 header + 56 prefix bytes, vector flags 73,
// texture presence 74, rotation presence 75, hidden presence 76, tip-anchored
// presence 77, tipOffset presence 78, solidPressureSize presence 79,
// colorStops presence 80, photoFluid presence 81, photoTips pair presence 82,
// then (when present) u8 count 83, f64 spread 84..91, f64 sizeJitter 92..99,
// u16 colour count 100..101, colours from 102, then pointCount and the
// 16-byte point record.
const PHOTO_TIPS_PRESENCE = 82;
const PHOTO_TIPS_COUNT = 83;
const PHOTO_TIPS_SPREAD = 84;
const PHOTO_TIPS_SIZE_JITTER = 92;
const TIP_COLORS_COUNT = 100;
const TIP_COLORS_FIRST = 102;

describe('AQTL v17 photoTips + tipColors (quick 261229-fu7)', () => {
  it('pins the version constant at 17', () => {
    expect(SCRIPT_TIMELINE_BINARY_VERSION).toBe(17);
  });

  it('round-trips the pair preserving the bag and lowercase hex; absent stays absent', () => {
    const bag: AquarellePhotoTips = { count: 3, spread: 0.25, sizeJitter: 0.125 };
    const colors = ['#0a0b0c', '#ffeedd'];
    const tipped = tippedStroke(bag, colors);
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary([tipped]));
    expect(decoded).toEqual([tipped]);
    const engine = asStroke(decoded[0]!).engine;
    expect(engine.photoTips).toEqual(bag);
    expect(engine.tipColors).toEqual(colors);
    expect(engine.photoTips).not.toBe(bag);
    expect(engine.tipColors).not.toBe(colors);

    // A tip-free stroke keeps no photoTips / tipColors key on decode.
    const plainDecoded = decodeScriptTimelineBinary(MINIMAL_BYTES);
    expect(plainDecoded).toEqual(MINIMAL_EVENTS);
    expect('photoTips' in asStroke(plainDecoded[0]!).engine).toBe(false);
    expect('tipColors' in asStroke(plainDecoded[0]!).engine).toBe(false);

    // The presence byte rides every v17 stroke; the bag adds 19 bytes
    // (count 1 + spread 8 + sizeJitter 8 + colour count 2) plus 3 per colour.
    const tippedBytes = encodeScriptTimelineBinary([tipped]);
    expect(MINIMAL_BYTES[PHOTO_TIPS_PRESENCE]).toBe(0);
    expect(tippedBytes[PHOTO_TIPS_PRESENCE]).toBe(1);
    expect(tippedBytes.byteLength).toBe(MINIMAL_BYTES.byteLength + 19 + colors.length * 3);
  });

  it('writes the bag and colour table in the documented byte order', () => {
    const bytes = encodeScriptTimelineBinary([
      tippedStroke({ count: 5, spread: 0.5, sizeJitter: 0.25 }, ['#0a0b0c', '#f0e0d0']),
    ]);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(bytes[PHOTO_TIPS_COUNT]).toBe(5);
    expect(view.getFloat64(PHOTO_TIPS_SPREAD, true)).toBe(0.5);
    expect(view.getFloat64(PHOTO_TIPS_SIZE_JITTER, true)).toBe(0.25);
    expect(view.getUint16(TIP_COLORS_COUNT, true)).toBe(2);
    expect(bytes[TIP_COLORS_FIRST]).toBe(0x0a);
    expect(bytes[TIP_COLORS_FIRST + 1]).toBe(0x0b);
    expect(bytes[TIP_COLORS_FIRST + 2]).toBe(0x0c);
    expect(bytes[TIP_COLORS_FIRST + 3]).toBe(0xf0);
    expect(bytes[TIP_COLORS_FIRST + 4]).toBe(0xe0);
    expect(bytes[TIP_COLORS_FIRST + 5]).toBe(0xd0);
  });

  it('refuses invalid bags and malformed colour lists at the encode boundary', () => {
    const goodBag: AquarellePhotoTips = { count: 5, spread: 0.5, sizeJitter: 0.4 };
    const goodColors = ['#ff0000'];
    const badBags: unknown[] = [
      null,
      'bag',
      [],
      { count: 1, spread: 0.5, sizeJitter: 0.4 },
      { count: PHOTO_TIPS_COUNT_MAX + 1, spread: 0.5, sizeJitter: 0.4 },
      { count: 2.5, spread: 0.5, sizeJitter: 0.4 },
      { count: '5', spread: 0.5, sizeJitter: 0.4 },
      { count: 5, spread: Number.NaN, sizeJitter: 0.4 },
      { count: 5, spread: 1.1, sizeJitter: 0.4 },
      { count: 5, spread: -0.1, sizeJitter: 0.4 },
      { count: 5, spread: 0.5, sizeJitter: -0.1 },
      { count: 5, spread: 0.5, sizeJitter: Number.POSITIVE_INFINITY },
      { count: 5, spread: 0.5 },
    ];
    for (const bad of badBags) {
      const stroke = tippedStroke(goodBag, goodColors);
      (stroke.engine as { photoTips?: unknown }).photoTips = bad;
      expect(
        expectedCode(() => encodeScriptTimelineBinary([stroke])),
        `photoTips ${JSON.stringify(bad)}`,
      ).toBe('invalid-value');
    }
    const badColorLists: unknown[] = [
      [],
      'colors',
      [null],
      [123],
      ['red'],
      ['#ff000'],
      ['#12345g'],
      Array.from({ length: PHOTO_TIPS_MAX_COLORS + 1 }, () => '#ff0000'),
    ];
    for (const bad of badColorLists) {
      const stroke = tippedStroke(goodBag, goodColors);
      (stroke.engine as { tipColors?: unknown }).tipColors = bad;
      expect(
        expectedCode(() => encodeScriptTimelineBinary([stroke])),
        `tipColors ${Array.isArray(bad) ? bad.length : String(bad)}`,
      ).toBe('invalid-value');
    }
  });

  it('refuses a one-sided pair at the encode boundary', () => {
    const bag: AquarellePhotoTips = { count: 5, spread: 0.5, sizeJitter: 0.4 };
    const photoOnly = minimalStroke();
    (photoOnly.engine as { photoTips?: unknown }).photoTips = bag;
    expect(expectedCode(() => encodeScriptTimelineBinary([photoOnly]))).toBe('invalid-value');

    const colorsOnly = minimalStroke();
    (colorsOnly.engine as { tipColors?: unknown }).tipColors = ['#ff0000'];
    expect(expectedCode(() => encodeScriptTimelineBinary([colorsOnly]))).toBe('invalid-value');
  });

  it('refuses a presence marker that is not 0 or 1 on decode', () => {
    const bytes = MINIMAL_BYTES.slice();
    bytes[PHOTO_TIPS_PRESENCE] = 2;
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('refuses an out-of-range bag, a zero count, an over-cap count and a truncated colour table on decode', () => {
    const bag: AquarellePhotoTips = { count: 5, spread: 0.5, sizeJitter: 0.4 };
    const validBytes = encodeScriptTimelineBinary([tippedStroke(bag, ['#ff0000', '#0000ff'])]);

    const badCount = validBytes.slice();
    badCount[PHOTO_TIPS_COUNT] = PHOTO_TIPS_COUNT_MAX + 1;
    expect(expectedCode(() => decodeScriptTimelineBinary(badCount))).toBe('invalid-value');

    const badSpread = validBytes.slice();
    new DataView(badSpread.buffer, badSpread.byteOffset, badSpread.byteLength).setFloat64(
      PHOTO_TIPS_SPREAD,
      1.5,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(badSpread))).toBe('invalid-value');

    const badJitter = validBytes.slice();
    new DataView(badJitter.buffer, badJitter.byteOffset, badJitter.byteLength).setFloat64(
      PHOTO_TIPS_SIZE_JITTER,
      -0.1,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(badJitter))).toBe('invalid-value');

    const zeroCount = validBytes.slice();
    new DataView(zeroCount.buffer, zeroCount.byteOffset, zeroCount.byteLength).setUint16(
      TIP_COLORS_COUNT,
      0,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(zeroCount))).toBe('invalid-count');

    const truncatedTable = validBytes.slice();
    new DataView(
      truncatedTable.buffer,
      truncatedTable.byteOffset,
      truncatedTable.byteLength,
    ).setUint16(TIP_COLORS_COUNT, PHOTO_TIPS_MAX_COLORS, true);
    expect(expectedCode(() => decodeScriptTimelineBinary(truncatedTable))).toBe('invalid-count');

    const overCap = validBytes.slice();
    new DataView(overCap.buffer, overCap.byteOffset, overCap.byteLength).setUint16(
      TIP_COLORS_COUNT,
      PHOTO_TIPS_MAX_COLORS + 1,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(overCap))).toBe('invalid-count');
  });

  it('accepts the 4096-colour cap boundary', () => {
    const colors = Array.from({ length: PHOTO_TIPS_MAX_COLORS }, (_, index) => {
      const channel = (index % 256).toString(16).padStart(2, '0');
      return `#${channel}${channel}${channel}`;
    });
    const tipped = tippedStroke({ count: PHOTO_TIPS_COUNT_MIN, spread: 0, sizeJitter: 0 }, colors);
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary([tipped]));
    expect(asStroke(decoded[0]!).engine.tipColors).toEqual(colors);
    expect(asStroke(decoded[0]!).engine.photoTips).toEqual({
      count: PHOTO_TIPS_COUNT_MIN,
      spread: 0,
      sizeJitter: 0,
    });
  });

  it('reads a v16 body (no photoTips pair presence byte) and upgrades it on re-encode', () => {
    // Drop the photoTips pair presence byte at 82 (no texture, no anchors):
    // the remaining bytes are a genuine v16 body.
    const v16 = new Uint8Array(MINIMAL_BYTES.byteLength - 1);
    v16.set(MINIMAL_BYTES.subarray(0, PHOTO_TIPS_PRESENCE));
    v16.set(MINIMAL_BYTES.subarray(PHOTO_TIPS_PRESENCE + 1), PHOTO_TIPS_PRESENCE);
    const view = new DataView(v16.buffer, v16.byteOffset, v16.byteLength);
    view.setUint16(4, 16, true);
    view.setUint32(16, view.getUint32(16, true) - 1, true);

    const decoded = decodeScriptTimelineBinary(v16);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect('photoTips' in asStroke(decoded[0]!).engine).toBe(false);
    expect('tipColors' in asStroke(decoded[0]!).engine).toBe(false);

    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(17);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });

  it('round-trips the pair through the JSON baseline too', () => {
    const tipped = tippedStroke({ count: 5, spread: 0.5, sizeJitter: 0.4 }, ['#ff0000', '#0000ab']);
    expect(decodeScriptTimelineJson(encodeScriptTimelineJson([tipped]))).toEqual([tipped]);
  });
});
