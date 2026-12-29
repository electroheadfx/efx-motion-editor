// ============================================================
//  scriptTimelineCodec.photoTips.test.ts — quick 261229-fu7 / 261229-m9x:
//  AQTL v18, the per-stroke Photo spray bag + its paired tipColors series.
//
//  ONE u8 presence byte rides the engine block after photoFluid and BEFORE
//  pointCount: 0 = neither field (one byte, no key invented); 1 = both follow
//  — u8 count, f64 spread, f64 sizeJitter, u8 flags (v18+: bit0 rotationJitter
//  present, bit1 opacityJitter present, bits 2..7 must be 0), optional f64s
//  in rotation-then-opacity order, u16 colour count, then per colour u8 r,
//  u8 g, u8 b. The encoder refuses a one-sided pair, any malformed bag or
//  colour list and non-finite/out-of-range optional jitters BEFORE writing a
//  byte; the decoder refuses out-of-range bags, unknown flag bits,
//  non-finite/out-of-range optional f64s, zero counts, over-cap counts and a
//  colour table that runs past the body; a v17 body (no flags byte) decodes
//  with both optional fields absent and a v16 body with the pair absent —
//  both upgrade to v18 on re-encode.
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

// Minimal one-stroke v18 layout: 24 header + 56 prefix bytes, vector flags 73,
// texture presence 74, rotation presence 75, hidden presence 76, tip-anchored
// presence 77, tipOffset presence 78, solidPressureSize presence 79,
// colorStops presence 80, photoFluid presence 81, photoTips pair presence 82,
// then (when present) u8 count 83, f64 spread 84..91, f64 sizeJitter 92..99,
// u8 flags 100 (v18+), optional f64s 101.., u16 colour count, colours, then
// pointCount and the 16-byte point record. With NO optional jitter (flags 0)
// the colour count sits at 101..102 and the first colour at 103; with BOTH
// optional jitters present (flags 3) rotation occupies 101..108, opacity
// 109..116, the colour count 117..118 and the first colour 119.
const PHOTO_TIPS_PRESENCE = 82;
const PHOTO_TIPS_COUNT = 83;
const PHOTO_TIPS_SPREAD = 84;
const PHOTO_TIPS_SIZE_JITTER = 92;
const PHOTO_TIPS_FLAGS = 100;
const TIP_COLORS_COUNT = 101;
const TIP_COLORS_FIRST = 103;
const PHOTO_TIPS_ROTATION_JITTER = 101;
const PHOTO_TIPS_OPACITY_JITTER = 109;
const BOTH_TIP_COLORS_COUNT = 117;
const BOTH_TIP_COLORS_FIRST = 119;

describe('AQTL v18 photoTips + tipColors (quick 261229-fu7 / 261229-m9x)', () => {
  it('pins the version constant at 18', () => {
    expect(SCRIPT_TIMELINE_BINARY_VERSION).toBe(18);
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

    // The presence byte rides every v18 stroke; the bag adds 20 bytes with no
    // optional jitter (count 1 + spread 8 + sizeJitter 8 + flags 1 + colour
    // count 2) plus 3 per colour; each present optional jitter adds 8 bytes.
    const tippedBytes = encodeScriptTimelineBinary([tipped]);
    expect(MINIMAL_BYTES[PHOTO_TIPS_PRESENCE]).toBe(0);
    expect(tippedBytes[PHOTO_TIPS_PRESENCE]).toBe(1);
    expect(tippedBytes[PHOTO_TIPS_FLAGS]).toBe(0);
    expect(tippedBytes.byteLength).toBe(MINIMAL_BYTES.byteLength + 20 + colors.length * 3);
  });

  it('writes the flags byte per optional-field combination (0/1/2/3) and round-trips each', () => {
    const cases: Array<{
      label: string;
      bag: AquarellePhotoTips;
      flags: number;
      extraBytes: number;
    }> = [
      { label: 'none', bag: { count: 5, spread: 0.5, sizeJitter: 0.4 }, flags: 0, extraBytes: 0 },
      {
        label: 'rotation only',
        bag: { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 0.25 },
        flags: 1,
        extraBytes: 8,
      },
      {
        label: 'opacity only',
        bag: { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: 0.75 },
        flags: 2,
        extraBytes: 8,
      },
      {
        label: 'both',
        bag: { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1, opacityJitter: 0 },
        flags: 3,
        extraBytes: 16,
      },
      {
        label: 'both zero (present 0 stays present)',
        bag: { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 0, opacityJitter: 0 },
        flags: 3,
        extraBytes: 16,
      },
    ];
    for (const testCase of cases) {
      const bytes = encodeScriptTimelineBinary([tippedStroke(testCase.bag, ['#ff0000'])]);
      expect(bytes[PHOTO_TIPS_FLAGS], testCase.label).toBe(testCase.flags);
      expect(bytes.byteLength, testCase.label).toBe(
        MINIMAL_BYTES.byteLength + 20 + testCase.extraBytes + 3,
      );
      const decoded = decodeScriptTimelineBinary(bytes);
      const engine = asStroke(decoded[0]!).engine;
      expect(engine.photoTips, testCase.label).toEqual(testCase.bag);
      expect(engine.photoTips, testCase.label).not.toBe(testCase.bag);
    }
  });

  it('round-trips the optional jitters as fresh copies (5-field bag)', () => {
    const bag: AquarellePhotoTips = {
      count: 4,
      spread: 0.25,
      sizeJitter: 0.5,
      rotationJitter: 0.8,
      opacityJitter: 0.3,
    };
    const colors = ['#0a0b0c', '#ffeedd'];
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary([tippedStroke(bag, colors)]));
    const engine = asStroke(decoded[0]!).engine;
    expect(engine.photoTips).toEqual(bag);
    expect(engine.photoTips).not.toBe(bag);
    expect(engine.tipColors).toEqual(colors);
    expect(engine.tipColors).not.toBe(colors);
  });

  it('writes both optional jitters at the documented offsets (flags 100, rotation 101..108, opacity 109..116, count 117..118, colour 119)', () => {
    const bytes = encodeScriptTimelineBinary([
      tippedStroke(
        { count: 7, spread: 0.25, sizeJitter: 0.75, rotationJitter: 0.5, opacityJitter: 0.125 },
        ['#0a0b0c'],
      ),
    ]);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(bytes[PHOTO_TIPS_COUNT]).toBe(7);
    expect(view.getFloat64(PHOTO_TIPS_SIZE_JITTER, true)).toBe(0.75);
    expect(bytes[PHOTO_TIPS_FLAGS]).toBe(3);
    expect(view.getFloat64(PHOTO_TIPS_ROTATION_JITTER, true)).toBe(0.5);
    expect(view.getFloat64(PHOTO_TIPS_OPACITY_JITTER, true)).toBe(0.125);
    expect(view.getUint16(BOTH_TIP_COLORS_COUNT, true)).toBe(1);
    expect(bytes[BOTH_TIP_COLORS_FIRST]).toBe(0x0a);
    expect(bytes[BOTH_TIP_COLORS_FIRST + 1]).toBe(0x0b);
    expect(bytes[BOTH_TIP_COLORS_FIRST + 2]).toBe(0x0c);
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
      { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: Number.NaN },
      { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: Number.POSITIVE_INFINITY },
      { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: -0.1 },
      { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 1.1 },
      { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: '0.5' },
      { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: Number.NaN },
      { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: Number.POSITIVE_INFINITY },
      { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: -0.1 },
      { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: 1.1 },
      { count: 5, spread: 0.5, sizeJitter: 0.4, opacityJitter: null },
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

  it('refuses unknown flags bits and non-finite/out-of-range optional jitters on decode', () => {
    const bothBytes = encodeScriptTimelineBinary([
      tippedStroke(
        { count: 5, spread: 0.5, sizeJitter: 0.4, rotationJitter: 0.5, opacityJitter: 0.5 },
        ['#ff0000', '#0000ff'],
      ),
    ]);
    expect(bothBytes[PHOTO_TIPS_FLAGS]).toBe(3);

    const unknownBit = bothBytes.slice();
    unknownBit[PHOTO_TIPS_FLAGS] = 4;
    expect(expectedCode(() => decodeScriptTimelineBinary(unknownBit))).toBe('invalid-value');

    const unknownHighBit = bothBytes.slice();
    unknownHighBit[PHOTO_TIPS_FLAGS] = 0x83;
    expect(expectedCode(() => decodeScriptTimelineBinary(unknownHighBit))).toBe('invalid-value');

    const nanRotation = bothBytes.slice();
    new DataView(nanRotation.buffer, nanRotation.byteOffset, nanRotation.byteLength).setFloat64(
      PHOTO_TIPS_ROTATION_JITTER,
      Number.NaN,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(nanRotation))).toBe('invalid-value');

    const negativeRotation = bothBytes.slice();
    new DataView(
      negativeRotation.buffer,
      negativeRotation.byteOffset,
      negativeRotation.byteLength,
    ).setFloat64(PHOTO_TIPS_ROTATION_JITTER, -0.1, true);
    expect(expectedCode(() => decodeScriptTimelineBinary(negativeRotation))).toBe('invalid-value');

    const bigOpacity = bothBytes.slice();
    new DataView(bigOpacity.buffer, bigOpacity.byteOffset, bigOpacity.byteLength).setFloat64(
      PHOTO_TIPS_OPACITY_JITTER,
      1.5,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(bigOpacity))).toBe('invalid-value');

    const infiniteOpacity = bothBytes.slice();
    new DataView(
      infiniteOpacity.buffer,
      infiniteOpacity.byteOffset,
      infiniteOpacity.byteLength,
    ).setFloat64(PHOTO_TIPS_OPACITY_JITTER, Number.POSITIVE_INFINITY, true);
    expect(expectedCode(() => decodeScriptTimelineBinary(infiniteOpacity))).toBe('invalid-value');
  });

  it('reads a v17 body (no flags byte) with the optional fields absent and upgrades it on re-encode', () => {
    const bag: AquarellePhotoTips = { count: 5, spread: 0.5, sizeJitter: 0.4 };
    const colors = ['#ff0000', '#0000ff'];
    const noOptionalBytes = encodeScriptTimelineBinary([tippedStroke(bag, colors)]);
    expect(noOptionalBytes[PHOTO_TIPS_FLAGS]).toBe(0);

    // Drop the flags byte at 100: the remaining bytes are a genuine v17 body.
    const v17 = new Uint8Array(noOptionalBytes.byteLength - 1);
    v17.set(noOptionalBytes.subarray(0, PHOTO_TIPS_FLAGS));
    v17.set(noOptionalBytes.subarray(PHOTO_TIPS_FLAGS + 1), PHOTO_TIPS_FLAGS);
    const view = new DataView(v17.buffer, v17.byteOffset, v17.byteLength);
    view.setUint16(4, 17, true);
    view.setUint32(16, view.getUint32(16, true) - 1, true);

    const decoded = decodeScriptTimelineBinary(v17);
    const engine = asStroke(decoded[0]!).engine;
    expect(engine.photoTips).toEqual(bag);
    expect(Object.prototype.hasOwnProperty.call(engine.photoTips, 'rotationJitter')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(engine.photoTips, 'opacityJitter')).toBe(false);
    expect(engine.tipColors).toEqual(colors);

    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(upgraded.buffer, upgraded.byteOffset, upgraded.byteLength);
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(noOptionalBytes);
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
    expect(upgradedView.getUint16(4, true)).toBe(18);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });

  it('round-trips the pair through the JSON baseline too', () => {
    const tipped = tippedStroke({ count: 5, spread: 0.5, sizeJitter: 0.4 }, ['#ff0000', '#0000ab']);
    expect(decodeScriptTimelineJson(encodeScriptTimelineJson([tipped]))).toEqual([tipped]);
  });
});
