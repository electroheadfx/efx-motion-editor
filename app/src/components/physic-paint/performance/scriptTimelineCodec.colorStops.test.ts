// ============================================================
//  scriptTimelineCodec.colorStops.test.ts — quick 261227-ikj:
//  AQTL v14, the per-stroke auto-color continuous colour stops.
//
//  The engine block appends one u8 presence byte after solidPressureSize and
//  BEFORE pointCount: presence 0 costs one byte and invents no key; presence 1
//  carries a u16 count + per stop u32 i + u8 r, u8 g, u8 b. The encoder refuses
//  malformed stop lists before writing; the decoder refuses a zero count, a
//  table that runs past the body and non-ascending i values; a v13 body still
//  decodes and upgrades on re-encode.
// ============================================================

import { describe, expect, it } from 'vitest';
import type {
  AquarelleColorStop,
  AquarellePayloadEvent,
  AquarelleStrokePayload,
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

function stoppedStroke(stops: readonly AquarelleColorStop[]): StudioStroke<AquarelleStrokePayload> {
  const base = minimalStroke();
  return { ...base, engine: { ...base.engine, colorStops: stops } };
}

const MINIMAL_EVENTS: AquarellePayloadEvent[] = [minimalStroke()];
const MINIMAL_BYTES = encodeScriptTimelineBinary(MINIMAL_EVENTS);

// Minimal one-stroke v17 layout: 24 header + 56 prefix bytes, vector flags 73,
// texture presence 74, rotation presence 75, hidden presence 76, tip-anchored
// presence 77, tipOffset presence 78, solidPressureSize presence 79,
// colorStops presence 80, photoFluid presence 81, photoTips presence 82,
// pointCount 83..87, one 16-byte point record.
const COLOR_STOPS_PRESENCE = 80;
const COLOR_STOPS_COUNT = 81;
const COLOR_STOPS_FIRST_STOP = 83;
const TWO_STOP_SECOND_I = COLOR_STOPS_FIRST_STOP + 7;

describe('AQTL v14 colorStops (quick 261227-ikj)', () => {
  it('pins the version constant at 17', () => {
    expect(SCRIPT_TIMELINE_BINARY_VERSION).toBe(17);
  });

  it('round-trips stops (i 0 and 8) preserving i and lowercase hex; absent stays absent', () => {
    const stops: AquarelleColorStop[] = [
      { i: 0, color: '#ff0000' },
      { i: 8, color: '#0000ab' },
    ];
    const stopped = stoppedStroke(stops);
    const decoded = decodeScriptTimelineBinary(encodeScriptTimelineBinary([stopped]));
    expect(decoded).toEqual([stopped]);
    expect(asStroke(decoded[0]!).engine.colorStops).toEqual(stops);
    expect(asStroke(decoded[0]!).engine.colorStops![0]).not.toBe(stops[0]);

    // A stop-free stroke keeps no colorStops key on decode.
    const plainDecoded = decodeScriptTimelineBinary(MINIMAL_BYTES);
    expect(plainDecoded).toEqual(MINIMAL_EVENTS);
    expect('colorStops' in asStroke(plainDecoded[0]!).engine).toBe(false);

    // The presence byte rides every v14 stroke; the table adds count + 7/stop.
    const stoppedBytes = encodeScriptTimelineBinary([stopped]);
    expect(MINIMAL_BYTES[COLOR_STOPS_PRESENCE]).toBe(0);
    expect(stoppedBytes[COLOR_STOPS_PRESENCE]).toBe(1);
    expect(stoppedBytes.byteLength).toBe(MINIMAL_BYTES.byteLength + 2 + stops.length * 7);
  });

  it('writes the stop table in the documented byte order', () => {
    const bytes = encodeScriptTimelineBinary([
      stoppedStroke([{ i: 0x01020304, color: '#0a0b0c' }]),
    ]);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint16(COLOR_STOPS_COUNT, true)).toBe(1);
    expect(view.getUint32(COLOR_STOPS_FIRST_STOP, true)).toBe(0x01020304);
    expect(bytes[COLOR_STOPS_FIRST_STOP + 4]).toBe(0x0a);
    expect(bytes[COLOR_STOPS_FIRST_STOP + 5]).toBe(0x0b);
    expect(bytes[COLOR_STOPS_FIRST_STOP + 6]).toBe(0x0c);
  });

  it('refuses malformed stop lists at the encode boundary', () => {
    const badLists: unknown[] = [
      [],
      'stops',
      null,
      [null],
      [{ i: -1, color: '#ff0000' }],
      [{ i: 1.5, color: '#ff0000' }],
      [{ i: '0', color: '#ff0000' }],
      [{ i: 0, color: 'red' }],
      [{ i: 0, color: '#ff000' }],
      [{ i: 0, color: '#12345g' }],
      [{ i: 0, color: '#ff0000' }, { i: 0, color: '#0000ff' }],
      [{ i: 2, color: '#ff0000' }, { i: 1, color: '#0000ff' }],
      [{ i: 0, color: '#ff0000' }, { i: 0x100000000, color: '#0000ff' }],
    ];
    for (const bad of badLists) {
      const stroke = stoppedStroke([{ i: 0, color: '#ff0000' }]);
      (stroke.engine as { colorStops?: unknown }).colorStops = bad;
      expect(
        expectedCode(() => encodeScriptTimelineBinary([stroke])),
        `colorStops ${JSON.stringify(bad)}`,
      ).toBe('invalid-value');
    }
  });

  it('refuses a presence marker that is not 0 or 1 on decode', () => {
    const bytes = MINIMAL_BYTES.slice();
    bytes[COLOR_STOPS_PRESENCE] = 2;
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('refuses a zero count, a truncated table and non-ascending stops on decode', () => {
    const stopped = stoppedStroke([
      { i: 0, color: '#ff0000' },
      { i: 8, color: '#0000ff' },
    ]);
    const validBytes = encodeScriptTimelineBinary([stopped]);

    const zeroCount = validBytes.slice();
    new DataView(zeroCount.buffer, zeroCount.byteOffset, zeroCount.byteLength).setUint16(
      COLOR_STOPS_COUNT,
      0,
      true,
    );
    expect(expectedCode(() => decodeScriptTimelineBinary(zeroCount))).toBe('invalid-value');

    const truncatedTable = validBytes.slice();
    new DataView(
      truncatedTable.buffer,
      truncatedTable.byteOffset,
      truncatedTable.byteLength,
    ).setUint16(COLOR_STOPS_COUNT, 0xffff, true);
    expect(expectedCode(() => decodeScriptTimelineBinary(truncatedTable))).toBe('invalid-count');

    const nonAscending = validBytes.slice();
    new DataView(
      nonAscending.buffer,
      nonAscending.byteOffset,
      nonAscending.byteLength,
    ).setUint32(TWO_STOP_SECOND_I, 0, true);
    expect(expectedCode(() => decodeScriptTimelineBinary(nonAscending))).toBe('invalid-value');
  });

  it('reads a v13 body (no colorStops presence byte) and upgrades it on re-encode', () => {
    // Drop the colorStops presence byte at 80, the photoFluid presence byte
    // at 81 AND the v17 photoTips pair presence byte at 82 (v13 predates all
    // three; no texture, no anchors): the remaining bytes are a genuine v13
    // body.
    const v13 = new Uint8Array(MINIMAL_BYTES.byteLength - 3);
    v13.set(MINIMAL_BYTES.subarray(0, COLOR_STOPS_PRESENCE));
    v13.set(MINIMAL_BYTES.subarray(COLOR_STOPS_PRESENCE + 3), COLOR_STOPS_PRESENCE);
    const view = new DataView(v13.buffer, v13.byteOffset, v13.byteLength);
    view.setUint16(4, 13, true);
    view.setUint32(16, view.getUint32(16, true) - 3, true);

    const decoded = decodeScriptTimelineBinary(v13);
    expect(decoded).toEqual(MINIMAL_EVENTS);
    expect('colorStops' in asStroke(decoded[0]!).engine).toBe(false);
    expect('photoFluid' in asStroke(decoded[0]!).engine).toBe(false);

    const upgraded = encodeScriptTimelineBinary(decoded);
    const upgradedView = new DataView(
      upgraded.buffer,
      upgraded.byteOffset,
      upgraded.byteLength,
    );
    expect(upgradedView.getUint16(4, true)).toBe(17);
    expect(upgraded).toEqual(MINIMAL_BYTES);
  });

  it('round-trips colorStops through the JSON baseline too', () => {
    const stopped = stoppedStroke([
      { i: 0, color: '#ff0000' },
      { i: 8, color: '#0000ab' },
    ]);
    expect(decodeScriptTimelineJson(encodeScriptTimelineJson([stopped]))).toEqual([stopped]);
  });
});
