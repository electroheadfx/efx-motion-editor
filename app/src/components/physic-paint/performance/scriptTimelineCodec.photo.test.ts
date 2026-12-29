// ============================================================
//  scriptTimelineCodec.photo.test.ts — quick 261217-s2u, 261218-vgz,
//  phase 67 (D-01), 67-UAT-2 colour grade.
//
//  AQTL v13 carries the photo placement event kind: u8 tag 3
//  (1 = stroke, 2 = dry, 3 = photo) with the photo body:
//  u32 tick, f64 recordedOrder, u32 photoId, u32 playFrame,
//  u16-length UTF-8 keyId, u16-length UTF-8 sourceRef, f64 x,
//  f64 y, f64 scaleX, f64 scaleY, f64 rotation, f64 opacity,
//  f64 projectWidth, u8 blend code (0 normal, 1 screen, 2 multiply,
//  3 overlay, 4 add; quick 261218-vgz), f64 reliefDepth (phase 67,
//  D-01), f64 hue, f64 contrast, f64 exposure, f64 saturation
//  (67-UAT-2 colour grade). v11 photo buffers (no saturation f64)
//  decode as saturation 0; v10 photo buffers (no grade f64s) decode
//  as 0 / 0 / 0 / 0;
//  v9 photo buffers (no reliefDepth f64) decode as reliefDepth 1;
//  v8 photo buffers (no blend byte) decode as blendMode normal and
//  reliefDepth 1; v7 buffers (no photo kind) stay readable; every
//  malformed photo field fails closed with a typed code.
// ============================================================

import { describe, expect, it } from 'vitest';
import type {
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarellePhotoEvent,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import { createPhotoEvent } from '@efxlab/efx-watercolor/payload';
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

function photoEvent(overrides: Partial<AquarellePhotoEvent> = {}): AquarellePhotoEvent {
  return createPhotoEvent({
    tick: 12,
    recordedOrder: 345.5,
    photoId: 7,
    playFrame: 3,
    keyId: 'k',
    sourceRef: 's',
    transform: { x: 1.25, y: -2.5, scaleX: 1.5, scaleY: 0.75, rotation: 33 },
    opacity: 0.5,
    projectWidth: 1920,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
    ...overrides,
  });
}

function expectedCode(run: () => unknown): ScriptTimelineCodecErrorCode | 'no-throw' {
  try {
    run();
    return 'no-throw';
  } catch (error) {
    expect(error).toBeInstanceOf(ScriptTimelineCodecError);
    return (error as ScriptTimelineCodecError).code;
  }
}

// Photo-body byte layout in the one-photo fixture (header 24, kind 1, then
// the fixed-order body with keyId 'k' and sourceRef 's'):
//   24 kind | 25 tick | 29 recordedOrder | 37 photoId | 41 playFrame
//   | 45 keyId len | 47 keyId | 48 sourceRef len | 50 sourceRef
//   | 51 x | 59 y | 67 scaleX | 75 scaleY | 83 rotation | 91 opacity
//   | 99 projectWidth | 107 blend code | 108 reliefDepth | 116 hue
//   | 124 contrast | 132 exposure | 140 saturation (ends at 148)
const PHOTO_KIND_OFFSET = 24;
const PHOTO_TRANSFORM_X_OFFSET = 51;
const PHOTO_SCALE_X_OFFSET = 67;
const PHOTO_OPACITY_OFFSET = 91;
const PHOTO_PROJECT_WIDTH_OFFSET = 99;
const PHOTO_BLEND_OFFSET = 107;
const PHOTO_RELIEF_DEPTH_OFFSET = 108;
const PHOTO_HUE_OFFSET = 116;
const PHOTO_CONTRAST_OFFSET = 124;
const PHOTO_EXPOSURE_OFFSET = 132;
const PHOTO_SATURATION_OFFSET = 140;
const ONE_PHOTO_BYTE_LENGTH = 148;
// The trailing grade block: hue + contrast + exposure + saturation f64s.
const PHOTO_GRADE_BYTE_LENGTH = 32;

function encodeOnePhoto(): Uint8Array {
  return encodeScriptTimelineBinary([photoEvent()]);
}

function corruptPhoto(mutate: (bytes: Uint8Array, view: DataView) => void): Uint8Array {
  const bytes = encodeOnePhoto().slice();
  mutate(bytes, new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  return bytes;
}

describe('AQTL v13 photo event kind', () => {
  it('encodes at header version 14 and round-trips [stroke, photo, dry] in order', () => {
    const stroke = minimalStroke();
    const photo = photoEvent();
    const dry: AquarelleDryEvent = { kind: 'dry', tick: 2, recordedOrder: 3 };
    const bytes = encodeScriptTimelineBinary([stroke, photo, dry]);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint16(4, true)).toBe(17);
    expect(SCRIPT_TIMELINE_BINARY_VERSION).toBe(17);

    const decoded = decodeScriptTimelineBinary(bytes);
    expect(decoded).toEqual([stroke, photo, dry]);
    expect((decoded[1] as AquarellePhotoEvent).transform).not.toBe(photo.transform);
  });

  it('pins the one-photo fixture layout including the trailing blend code, reliefDepth and grade', () => {
    const bytes = encodeOnePhoto();
    expect(bytes.byteLength).toBe(ONE_PHOTO_BYTE_LENGTH);
    expect(bytes[PHOTO_KIND_OFFSET]).toBe(3);
    expect(bytes[PHOTO_BLEND_OFFSET]).toBe(0);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getFloat64(PHOTO_TRANSFORM_X_OFFSET, true)).toBe(1.25);
    expect(view.getFloat64(PHOTO_SCALE_X_OFFSET, true)).toBe(1.5);
    expect(view.getFloat64(PHOTO_OPACITY_OFFSET, true)).toBe(0.5);
    expect(view.getFloat64(PHOTO_PROJECT_WIDTH_OFFSET, true)).toBe(1920);
    expect(view.getFloat64(PHOTO_RELIEF_DEPTH_OFFSET, true)).toBe(1);
    expect(view.getFloat64(PHOTO_HUE_OFFSET, true)).toBe(0);
    expect(view.getFloat64(PHOTO_CONTRAST_OFFSET, true)).toBe(0);
    expect(view.getFloat64(PHOTO_EXPOSURE_OFFSET, true)).toBe(0);
    expect(view.getFloat64(PHOTO_SATURATION_OFFSET, true)).toBe(0);
  });

  it('round-trips colour-grade values through the trailing f64s (67-UAT-2)', () => {
    for (const grade of [
      { hue: 0, saturation: 0, contrast: 0, exposure: 0 },
      { hue: 30, saturation: -0.4, contrast: 0.25, exposure: -0.5 },
      { hue: -180, saturation: 1, contrast: -1, exposure: 2 },
    ] as const) {
      const photo = photoEvent(grade);
      const bytes = encodeScriptTimelineBinary([photo]);
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      expect(view.getFloat64(PHOTO_HUE_OFFSET, true)).toBe(grade.hue);
      expect(view.getFloat64(PHOTO_CONTRAST_OFFSET, true)).toBe(grade.contrast);
      expect(view.getFloat64(PHOTO_EXPOSURE_OFFSET, true)).toBe(grade.exposure);
      expect(view.getFloat64(PHOTO_SATURATION_OFFSET, true)).toBe(grade.saturation);
      expect(decodeScriptTimelineBinary(bytes)).toEqual([photo]);
    }
  });

  it('round-trips reliefDepth values 0, 0.5 and 1 through the trailing f64', () => {
    for (const reliefDepth of [0, 0.5, 1] as const) {
      const photo = photoEvent({ reliefDepth });
      const bytes = encodeScriptTimelineBinary([photo]);
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      expect(view.getFloat64(PHOTO_RELIEF_DEPTH_OFFSET, true), `reliefDepth ${reliefDepth}`).toBe(
        reliefDepth,
      );
      expect(decodeScriptTimelineBinary(bytes)).toEqual([photo]);
    }
  });

  it('round-trips each of the five blend modes through the trailing blend byte', () => {
    const cases = [
      [0, 'normal'],
      [1, 'screen'],
      [2, 'multiply'],
      [3, 'overlay'],
      [4, 'add'],
    ] as const;
    for (const [code, blendMode] of cases) {
      const photo = photoEvent({ blendMode });
      const bytes = encodeScriptTimelineBinary([photo]);
      expect(bytes[PHOTO_BLEND_OFFSET], blendMode).toBe(code);
      expect(decodeScriptTimelineBinary(bytes)).toEqual([photo]);
    }
  });

  it('keeps reading a v7 and a v8 buffer (no blend byte on stroke/dry)', () => {
    const stroke = minimalStroke();
    const dry: AquarelleDryEvent = { kind: 'dry', tick: 2, recordedOrder: 3 };
    const encoded = encodeScriptTimelineBinary([stroke, dry]);
    const currentView = new DataView(encoded.buffer, encoded.byteOffset, encoded.byteLength);
    expect(currentView.getUint16(4, true)).toBe(17);
    expect(SCRIPT_TIMELINE_BINARY_VERSION).toBe(17);
    expect(decodeScriptTimelineBinary(encoded)).toEqual([stroke, dry]);

    // v7..v12 stroke bodies predate the v13 solidPressureSize presence byte,
    // the v14 colorStops presence byte, the v16 photoFluid presence byte and
    // the v17 photoTips pair marker (offsets 79, 80, 81 and 82 in the minimal
    // fixture): drop all four so the body really is the older shape the
    // version claims.
    for (const version of [7, 8, 9, 10, 11, 12]) {
      const older = new Uint8Array(encoded.byteLength - 4);
      older.set(encoded.subarray(0, 79));
      older.set(encoded.subarray(83), 79);
      const view = new DataView(older.buffer, older.byteOffset, older.byteLength);
      view.setUint32(16, older.byteLength - 24, true);
      view.setUint16(4, version, true);
      expect(decodeScriptTimelineBinary(older), `version ${version}`).toEqual([stroke, dry]);
    }
  });

  it('reads a genuine v11 photo buffer (trimmed saturation) as the encoded grade with saturation 0', () => {
    const full = encodeScriptTimelineBinary([
      photoEvent({ reliefDepth: 0.5, blendMode: 'screen', hue: 30, saturation: -0.4, contrast: 0.25, exposure: 0.5 }),
    ]);
    const v11 = full.slice(0, full.length - 8);
    const view = new DataView(v11.buffer, v11.byteOffset, v11.byteLength);
    view.setUint32(16, v11.byteLength - 24, true);
    view.setUint16(4, 11, true);
    const decoded = decodeScriptTimelineBinary(v11);
    expect(decoded).toEqual([
      photoEvent({ reliefDepth: 0.5, blendMode: 'screen', hue: 30, contrast: 0.25, exposure: 0.5 }),
    ]);
    expect((decoded[0] as AquarellePhotoEvent).hue).toBe(30);
    expect((decoded[0] as AquarellePhotoEvent).contrast).toBe(0.25);
    expect((decoded[0] as AquarellePhotoEvent).exposure).toBe(0.5);
    expect((decoded[0] as AquarellePhotoEvent).saturation).toBe(0);
  });

  it('reads a genuine v8 photo buffer (trimmed blend byte, reliefDepth and grade) as normal / depth 1 / neutral', () => {
    const full = encodeScriptTimelineBinary([
      photoEvent({ reliefDepth: 0.5, blendMode: 'screen', hue: 30, saturation: -0.4, contrast: 0.25, exposure: 0.5 }),
    ]);
    const v8 = full.slice(0, full.length - (1 + 8 + PHOTO_GRADE_BYTE_LENGTH));
    const view = new DataView(v8.buffer, v8.byteOffset, v8.byteLength);
    view.setUint32(16, v8.byteLength - 24, true);
    view.setUint16(4, 8, true);
    const decoded = decodeScriptTimelineBinary(v8);
    expect(decoded).toEqual([photoEvent({ reliefDepth: 1, blendMode: 'normal' })]);
    expect((decoded[0] as AquarellePhotoEvent).reliefDepth).toBe(1);
    expect((decoded[0] as AquarellePhotoEvent).blendMode).toBe('normal');
    expect((decoded[0] as AquarellePhotoEvent).hue).toBe(0);
    expect((decoded[0] as AquarellePhotoEvent).saturation).toBe(0);
  });

  it('reads a genuine v9 photo buffer (trimmed reliefDepth and grade) as the encoded blend mode, depth 1 and neutral grade', () => {
    const full = encodeScriptTimelineBinary([
      photoEvent({ reliefDepth: 0.5, blendMode: 'screen', hue: 30, saturation: -0.4, contrast: 0.25, exposure: 0.5 }),
    ]);
    const v9 = full.slice(0, full.length - (8 + PHOTO_GRADE_BYTE_LENGTH));
    const view = new DataView(v9.buffer, v9.byteOffset, v9.byteLength);
    view.setUint32(16, v9.byteLength - 24, true);
    view.setUint16(4, 9, true);
    const decoded = decodeScriptTimelineBinary(v9);
    expect(decoded).toEqual([photoEvent({ reliefDepth: 1, blendMode: 'screen' })]);
    expect((decoded[0] as AquarellePhotoEvent).reliefDepth).toBe(1);
    expect((decoded[0] as AquarellePhotoEvent).blendMode).toBe('screen');
    expect((decoded[0] as AquarellePhotoEvent).exposure).toBe(0);
    expect((decoded[0] as AquarellePhotoEvent).saturation).toBe(0);
  });

  it('reads a genuine v10 photo buffer (trimmed grade) as the neutral 0 / 0 / 0 / 0 grade', () => {
    const full = encodeScriptTimelineBinary([
      photoEvent({ reliefDepth: 0.5, blendMode: 'screen', hue: 30, saturation: -0.4, contrast: 0.25, exposure: 0.5 }),
    ]);
    const v10 = full.slice(0, full.length - PHOTO_GRADE_BYTE_LENGTH);
    const view = new DataView(v10.buffer, v10.byteOffset, v10.byteLength);
    view.setUint32(16, v10.byteLength - 24, true);
    view.setUint16(4, 10, true);
    const decoded = decodeScriptTimelineBinary(v10);
    expect(decoded).toEqual([photoEvent({ reliefDepth: 0.5, blendMode: 'screen' })]);
    expect((decoded[0] as AquarellePhotoEvent).hue).toBe(0);
    expect((decoded[0] as AquarellePhotoEvent).saturation).toBe(0);
    expect((decoded[0] as AquarellePhotoEvent).contrast).toBe(0);
    expect((decoded[0] as AquarellePhotoEvent).exposure).toBe(0);
  });

  it('reads a genuine v10 photo body without reading past its trimmed grade', () => {
    // v10 bytes exist WITHOUT hue/contrast/exposure/saturation; the v10 reader
    // must stop after reliefDepth, never touching the next event's bytes.
    const full = encodeScriptTimelineBinary([
      photoEvent({ reliefDepth: 0.5, blendMode: 'screen' }),
      { kind: 'dry', tick: 2, recordedOrder: 3 } as AquarelleDryEvent,
    ]);
    const photoV10End = ONE_PHOTO_BYTE_LENGTH - PHOTO_GRADE_BYTE_LENGTH;
    const dryBytes = full.slice(ONE_PHOTO_BYTE_LENGTH);
    const trimmed = new Uint8Array(photoV10End + dryBytes.length);
    trimmed.set(full.slice(0, photoV10End));
    trimmed.set(dryBytes, photoV10End);
    const view = new DataView(trimmed.buffer, trimmed.byteOffset, trimmed.byteLength);
    view.setUint32(16, trimmed.byteLength - 24, true);
    view.setUint16(4, 10, true);
    const decoded = decodeScriptTimelineBinary(trimmed);
    expect(decoded).toHaveLength(2);
    expect((decoded[0] as AquarellePhotoEvent).reliefDepth).toBe(0.5);
    expect((decoded[0] as AquarellePhotoEvent).blendMode).toBe('screen');
    expect(decoded[1]).toEqual({ kind: 'dry', tick: 2, recordedOrder: 3 });
  });

  it('fails invalid-value on an unknown blend code in a v10 photo body', () => {
    const bytes = corruptPhoto((raw) => {
      raw[PHOTO_BLEND_OFFSET] = 9;
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails invalid-tag on an unknown event kind byte (9)', () => {
    const unknownKind = encodeOnePhoto().slice();
    unknownKind[PHOTO_KIND_OFFSET] = 9;
    expect(expectedCode(() => decodeScriptTimelineBinary(unknownKind))).toBe('invalid-tag');
  });

  it('fails truncated when the photo body stops mid-field', () => {
    const full = encodeOnePhoto();
    const cut = full.slice(0, full.length - 4);
    const view = new DataView(cut.buffer, cut.byteOffset, cut.byteLength);
    // Declare the body honestly so the reader hits the end mid-reliefDepth.
    view.setUint32(16, cut.byteLength - 24, true);
    expect(expectedCode(() => decodeScriptTimelineBinary(cut))).toBe('truncated');
  });

  it('fails trailing-bytes when the buffer is longer than the declared body', () => {
    const full = encodeOnePhoto();
    const withTrailing = new Uint8Array(full.byteLength + 1);
    withTrailing.set(full);
    expect(expectedCode(() => decodeScriptTimelineBinary(withTrailing))).toBe('trailing-bytes');
  });

  it('fails invalid-value on a tag-3 body with zero scaleX', () => {
    const bytes = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_SCALE_X_OFFSET, 0, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails invalid-value on a tag-3 body with opacity 1.5', () => {
    const bytes = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_OPACITY_OFFSET, 1.5, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails invalid-value on a tag-3 body with projectWidth 0', () => {
    const bytes = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_PROJECT_WIDTH_OFFSET, 0, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails invalid-value on a tag-3 body with a non-finite number', () => {
    const bytes = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_TRANSFORM_X_OFFSET, Number.NaN, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails invalid-value on a tag-3 body with reliefDepth 1.5', () => {
    const bytes = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_RELIEF_DEPTH_OFFSET, 1.5, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails invalid-value on a tag-3 body with a NaN reliefDepth', () => {
    const bytes = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_RELIEF_DEPTH_OFFSET, Number.NaN, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(bytes))).toBe('invalid-value');
  });

  it('fails invalid-value on out-of-range colour-grade f64s (67-UAT-2)', () => {
    const badHue = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_HUE_OFFSET, 200, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(badHue))).toBe('invalid-value');
    const badSaturation = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_SATURATION_OFFSET, 2, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(badSaturation))).toBe('invalid-value');
    const badContrast = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_CONTRAST_OFFSET, Number.NaN, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(badContrast))).toBe('invalid-value');
    const badExposure = corruptPhoto((_bytes, view) => {
      view.setFloat64(PHOTO_EXPOSURE_OFFSET, 3, true);
    });
    expect(expectedCode(() => decodeScriptTimelineBinary(badExposure))).toBe('invalid-value');
  });

  it('rejects an invalid photo at encode time with invalid-value', () => {
    // createPhotoEvent refuses malformed fields; a hand-built event still
    // hits the encoder's own closed validation.
    const badOpacity = { ...photoEvent(), opacity: 1.5 } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badOpacity]))).toBe('invalid-value');
    const badScale = {
      ...photoEvent(),
      transform: { ...photoEvent().transform, scaleX: 0 },
    } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badScale]))).toBe('invalid-value');
    const badWidth = { ...photoEvent(), projectWidth: 0 } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badWidth]))).toBe('invalid-value');
    const badBlend = { ...photoEvent(), blendMode: 'difference' } as unknown as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badBlend]))).toBe('invalid-value');
    const badRelief = { ...photoEvent(), reliefDepth: 1.5 } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badRelief]))).toBe('invalid-value');
    const nanRelief = { ...photoEvent(), reliefDepth: Number.NaN } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([nanRelief]))).toBe('invalid-value');
    // 67-UAT-2: the colour grade is validated at encode time too.
    const badHue = { ...photoEvent(), hue: 181 } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badHue]))).toBe('invalid-value');
    const badSaturation = { ...photoEvent(), saturation: -1.5 } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badSaturation]))).toBe('invalid-value');
    const badContrast = { ...photoEvent(), contrast: -1.5 } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badContrast]))).toBe('invalid-value');
    const badExposure = { ...photoEvent(), exposure: 2.5 } as AquarellePhotoEvent;
    expect(expectedCode(() => encodeScriptTimelineBinary([badExposure]))).toBe('invalid-value');
  });
});

describe('script timeline JSON baseline — photo event', () => {
  it('round-trips a photo through encodeScriptTimelineJson / decodeScriptTimelineJson', () => {
    const photo = photoEvent();
    const decoded = decodeScriptTimelineJson(encodeScriptTimelineJson([photo]));
    expect(decoded).toEqual([photo]);
    expect(decoded[0]).not.toBe(photo);
    expect((decoded[0] as AquarellePhotoEvent).transform).not.toBe(photo.transform);
  });

  it('fails json-invalid on a photo object with a bad field', () => {
    const bad = { ...photoEvent(), opacity: 1.5 };
    const badOpacity = new TextEncoder().encode(JSON.stringify([bad]));
    expect(expectedCode(() => decodeScriptTimelineJson(badOpacity))).toBe('json-invalid');

    const badScale = {
      ...photoEvent(),
      transform: { ...photoEvent().transform, scaleX: 0 },
    };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([badScale]))),
      ),
    ).toBe('json-invalid');

    const badTick = { ...photoEvent(), tick: 1.5 };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([badTick]))),
      ),
    ).toBe('json-invalid');

    const badKey = { ...photoEvent(), keyId: '' };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([badKey]))),
      ),
    ).toBe('json-invalid');
  });

  it('fails json-invalid on a photo with a missing or invalid blendMode (no JSON default)', () => {
    const base = photoEvent() as unknown as Record<string, unknown>;
    const missing = { ...base };
    delete missing.blendMode;
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([missing]))),
      ),
    ).toBe('json-invalid');

    const invalid = { ...photoEvent(), blendMode: 'difference' };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([invalid]))),
      ),
    ).toBe('json-invalid');
  });

  it('fails json-invalid on a photo with a missing or invalid reliefDepth (no JSON default)', () => {
    const base = photoEvent() as unknown as Record<string, unknown>;
    const missing = { ...base };
    delete missing.reliefDepth;
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([missing]))),
      ),
    ).toBe('json-invalid');

    const invalid = { ...photoEvent(), reliefDepth: 1.5 };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([invalid]))),
      ),
    ).toBe('json-invalid');
  });

  it('fails json-invalid on a photo with a missing or invalid colour grade (no JSON default)', () => {
    const base = photoEvent() as unknown as Record<string, unknown>;
    const missing = { ...base };
    delete missing.hue;
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([missing]))),
      ),
    ).toBe('json-invalid');

    const invalidHue = { ...photoEvent(), hue: -181 };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([invalidHue]))),
      ),
    ).toBe('json-invalid');
    const missingSaturation = { ...base };
    delete missingSaturation.saturation;
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([missingSaturation]))),
      ),
    ).toBe('json-invalid');
    const invalidSaturation = { ...photoEvent(), saturation: 1.5 };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([invalidSaturation]))),
      ),
    ).toBe('json-invalid');
    const invalidContrast = { ...photoEvent(), contrast: 1.5 };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([invalidContrast]))),
      ),
    ).toBe('json-invalid');
    const invalidExposure = { ...photoEvent(), exposure: 2.5 };
    expect(
      expectedCode(() =>
        decodeScriptTimelineJson(new TextEncoder().encode(JSON.stringify([invalidExposure]))),
      ),
    ).toBe('json-invalid');
  });

  it('fails an unknown kind gamma with a typed json-invalid, never a raw crash', () => {
    const bytes = new TextEncoder().encode(JSON.stringify([{ kind: 'gamma' }]));
    expect(expectedCode(() => decodeScriptTimelineJson(bytes))).toBe('json-invalid');
  });

  it('keeps a mixed stroke/photo JSON timeline ordered as encoded', () => {
    const stroke = minimalStroke();
    const photo = photoEvent();
    const events: AquarellePayloadEvent[] = [stroke, photo];
    const decoded = decodeScriptTimelineJson(encodeScriptTimelineJson(events));
    expect(decoded).toEqual(events);
    expect((decoded[1] as AquarellePhotoEvent).kind).toBe('photo');
  });
});
