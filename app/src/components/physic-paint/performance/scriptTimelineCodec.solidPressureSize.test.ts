// ============================================================
//  pressure-size-rerender (2026-12-21) — the AQTL v13
//  solidPressureSize marker.
//
//  Pressure size is a PER-STROKE brush setting: a Solid-family stroke
//  records the Pressure size it was painted with on
//  `engine.solidPressureSize` (integer 0..500), so a later Render-tab
//  change never reshapes an already-painted stroke at replay. The codec
//  appends ONE marker after the tipOffset marker and BEFORE pointCount:
//  u8 presence, then a u16 value when present. The marker bumps the
//  format to v13; absent costs the one presence byte and stays absent on
//  decode (no `solidPressureSize: undefined` residue).
// ============================================================

import { describe, expect, it } from 'vitest';
import type { AquarellePayloadEvent, AquarelleStrokePayload } from '@efxlab/efx-watercolor/payload';
import type { StudioStroke } from '@efxlab/efx-paint-host/animation';
import {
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

function solidPressureSizeOf(stroke: StudioStroke<AquarelleStrokePayload>): number | undefined {
  return (stroke.engine as { solidPressureSize?: number }).solidPressureSize;
}

describe('AQTL v13 solidPressureSize marker (pressure-size-rerender)', () => {
  // No anchors, no texture, no tipOffset: the presence byte sits at 79, the
  // u16 value at 80..81 (LE); pointCount then starts at 82.
  const SOLID_PRESSURE_PRESENCE = 79;
  const SOLID_PRESSURE_VALUE = 80;

  function sizedMinimalStroke(value: number): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return {
      ...base,
      engine: { ...base.engine, solidPressureSize: value } as AquarelleStrokePayload,
    };
  }

  function tipOffsetMinimalStroke(value: number): StudioStroke<AquarelleStrokePayload> {
    const base = minimalStroke();
    return { ...base, engine: { ...base.engine, tipOffset: value } };
  }

  it('round-trips a recorded solidPressureSize and leaves a plain stroke absent', () => {
    const plain = minimalStroke();
    const sized = sizedMinimalStroke(200);
    const zero = sizedMinimalStroke(0);
    const decoded = decodeScriptTimelineBinary(
      encodeScriptTimelineBinary([plain, sized, zero]),
    );

    expect(decoded).toEqual([plain, sized, zero]);
    expect('solidPressureSize' in asStroke(decoded[0]!).engine).toBe(false);
    expect(solidPressureSizeOf(asStroke(decoded[1]!))).toBe(200);
    expect(solidPressureSizeOf(asStroke(decoded[2]!))).toBe(0);

    // Absent costs the one presence byte; present costs presence + u16 value.
    const plainBytes = encodeScriptTimelineBinary([plain]);
    const sizedBytes = encodeScriptTimelineBinary([sized]);
    expect(plainBytes[SOLID_PRESSURE_PRESENCE]).toBe(0);
    expect(sizedBytes[SOLID_PRESSURE_PRESENCE]).toBe(1);
    expect(sizedBytes[SOLID_PRESSURE_VALUE]).toBe(200 & 0xff);
    expect(sizedBytes[SOLID_PRESSURE_VALUE + 1]).toBe(200 >> 8);
    expect(sizedBytes.byteLength).toBe(plainBytes.byteLength + 2);

    // A save after a load is faithful byte-for-byte.
    expect(encodeScriptTimelineBinary(decoded)).toEqual(
      encodeScriptTimelineBinary([plain, sized, zero]),
    );
  });

  it('round-trips through the JSON baseline too', () => {
    const sized = sizedMinimalStroke(200);
    const decoded = decodeScriptTimelineJson(encodeScriptTimelineJson([sized]));
    expect(decoded).toEqual([sized]);
    expect(solidPressureSizeOf(asStroke(decoded[0]!))).toBe(200);
  });

  it('accepts the full domain: 0, the shipped 50 and the 500 ceiling', () => {
    for (const value of [0, 50, 500]) {
      const [decoded] = decodeScriptTimelineBinary(encodeScriptTimelineBinary([sizedMinimalStroke(value)]));
      expect(solidPressureSizeOf(asStroke(decoded!)), `solidPressureSize ${value}`).toBe(value);
    }
  });

  it('refuses a non-integer or out-of-range solidPressureSize on encode', () => {
    for (const bad of [1.5, -1, 501, '2', Number.NaN] as const) {
      const stroke = minimalStroke();
      (stroke.engine as { solidPressureSize?: unknown }).solidPressureSize = bad;
      expect(
        expectedCode(() => encodeScriptTimelineBinary([stroke])),
        `solidPressureSize ${String(bad)}`,
      ).toBe('invalid-value');
    }
  });

  it('refuses a solidPressureSize presence marker that is not 0 or 1', () => {
    const bytes = corruptMinimal((_bytes, view) => {
      view.setUint8(SOLID_PRESSURE_PRESENCE, 2);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('sits right after the tipOffset marker (78 presence, 79..80 value, 81 presence, 82..83 value)', () => {
    const base = minimalStroke();
    const both: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: { ...base.engine, tipOffset: 4, solidPressureSize: 200 } as AquarelleStrokePayload,
    };
    const bytes = encodeScriptTimelineBinary([both]);
    expect(bytes[78]).toBe(1);
    expect(bytes[79]).toBe(4);
    expect(bytes[80]).toBe(0);
    expect(bytes[81]).toBe(1);
    expect(bytes[82]).toBe(200 & 0xff);
    expect(bytes[83]).toBe(200 >> 8);
    const [decoded] = decodeScriptTimelineBinary(bytes);
    expect(decoded).toEqual(both);

    // tipOffset-only: same 78/79..80 slots, the Solid marker presence at 81 is 0.
    const offsetOnly = encodeScriptTimelineBinary([tipOffsetMinimalStroke(4)]);
    expect(offsetOnly[78]).toBe(1);
    expect(offsetOnly[79]).toBe(4);
    expect(offsetOnly[80]).toBe(0);
    expect(offsetOnly[81]).toBe(0);
  });
});
