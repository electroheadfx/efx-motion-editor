// ============================================================
//  scriptTimelineCodec — watercolor timeline codec prototype
//  (quick 261023-f9c). Pure TS: no DOM, no IPC, no file output.
//
//  Two formats over the SAME projected timeline
//  (`AquarellePayloadEvent[]`: StudioStroke<AquarelleStrokePayload> |
//  AquarelleDryEvent | AquarellePhotoEvent):
//
//  1. JSON baseline — JSON.stringify / JSON.parse, UTF-8.
//     Exact and simple; repeats keys and writes decimal numbers.
//
//  2. AQTL v18 packed binary (61-05; textureId in 63-15; textureRotation in
//     quick 261116-inu; the hidden-stroke marker in quick 261130-rvr; the
//     stroke-anchored tip marker in quick 261203-h8x; the photo placement
//     event kind in quick 261217-s2u; the photo blend byte in quick
//     261218-vgz; the photo reliefDepth f64 in phase 67; the photo colour
//     grade (hue, contrast, exposure f64s) in 67-UAT-2; the photo saturation
//     f64 in 67-UAT-2; the per-stroke solid Pressure size in
//     pressure-size-rerender; the per-stroke colorStops in quick 261227-ikj;
//     the per-stroke photoFluid marker in 2026-12-28 UAT round 4; the
//     per-stroke photoTips + tipColors pair in quick 261229-fu7; the
//     optional rotationJitter/opacityJitter flags byte in quick 261229-m9x) —
//     little-endian, 24-byte fixed header, packed stroke metadata, quantized
//     point records, the vector path block, the texture axis, the
//     visibility marker and the tip-law marker.
//
//  HEADER (24 bytes):
//    magic 'AQTL' (4) | u16 version=6 | u16 flags=0 | u32 eventCount |
//    u32 totalPointCount | u32 bodyByteLength | u32 reserved=0
//  bodyByteLength counts the bytes AFTER the header, so
//  bodyByteLength + 24 must equal the buffer length (no trailing bytes).
//
//  EVENT: u8 kind (1 = stroke, 2 = dry, 3 = photo).
//    Dry body: u32 tick, f64 recordedOrder.
//    Photo body: u32 tick, f64 recordedOrder, u32 photoId, u32 playFrame,
//      u16-length UTF-8 keyId, u16-length UTF-8 sourceRef, f64 x, f64 y,
//      f64 scaleX, f64 scaleY, f64 rotation, f64 opacity, f64 projectWidth,
//      u8 blend code (0 normal, 1 screen, 2 multiply, 3 overlay, 4 add;
//      v9+ only — a v8 photo body has no blend byte and decodes as normal),
//      f64 reliefDepth (phase 67, D-01; v10+ only — a v9 photo body has no
//      reliefDepth and decodes as 1, a v8 photo body as normal / 1),
//      f64 hue, f64 contrast, f64 exposure (67-UAT-2 colour grade; v11+
//      only — a v10 photo body has no grade and decodes as 0 / 0 / 0),
//      f64 saturation (67-UAT-2 colour grade; v12+ only — a v11 photo body
//      has no saturation and decodes as 0).
//    Stroke body: u8 mutationId presence + u32 id; u8 playFrame presence
//      + i32 frame (absence means null); u32 ticks; u32 cuisson;
//      u32 traceSeed; f64 recordedOrder; u16-length UTF-8 brushId;
//      u8 color presence + u16-length UTF-8 color; u8 toolOverrides
//      mask (bit order tip, aspect, rotation, sizeCurve, scatter,
//      capacity, grain, wetRound) + one f64 per set bit; engine block;
//      u32 pointCount; point records.
//    Engine block: u8 tool (brush=0, water=1, blender=2, lift=3, watercolor=4, photoPrint=5); u8 color
//      presence + string; brushId string; u32 params count + (u16 key,
//      f64 value) in sorted key order; u8 toolOverrides mask + f64
//      values; u8 mutationId presence + u32; u8 diffusionFrames
//      presence + u32; f64 timestamp; u8 playFrame presence + i32; and —
//      written AFTER the vector block and BEFORE pointCount — u8 textureId
//      presence + u16-length UTF-8 textureId (63-15), then u8 textureRotation
//      presence + i16 hundredths of a degree (quick 261116-inu), then u8
//      hidden presence (quick 261130-rvr; present must be `true`, absent
//      means visible), then u8 tipStrokeAnchored presence (quick
//      261203-h8x; present must be `true`, absent means the shipped bag),
//      then u8 tipOffset presence + u16 tipOffset value when present
//      (quick 261213-tpo; integer 0..TIP_OFFSET_MAX, absent means the
//      shipped 1, and the record gate never writes 1; the value widened
//      from u8 to u16 with the canvas-scaled row so an offset can span
//      the sheet), then u8 solidPressureSize presence + u16
//      solidPressureSize value when present (pressure-size-rerender;
//      integer 0..SOLID_PRESSURE_SIZE_MAX, the per-stroke Pressure size a
//      Solid-family stroke was painted with — absent means a legacy stroke
//      whose engine falls back to the live tuning mirror), then u8
//      colorStops presence + u16 count + per stop u32 i + u8 r, u8 g, u8 b
//      when present (quick 261227-ikj; non-empty, strictly ascending i,
//      lowercase-hex round-trip), then u8 photoFluid presence (2026-12-28
//      UAT round 4; present must be `true`, absent means the flat reveal),
//      then the photoTips pair marker (quick 261229-fu7; ONE presence byte
//      for the pair — 1 = photoTips + tipColors present together, 0 =
//      neither; absent writes one 0 byte and nothing else): u8 count, f64
//      spread, f64 sizeJitter, u8 flags (quick 261229-m9x, v18+ — bit0 =
//      rotationJitter present, bit1 = opacityJitter present, bits 2..7 must
//      be 0; a v17 body has no flags byte and decodes with both optional
//      fields absent), then the optional f64s in rotation-then-opacity
//      order, then u16 colour count, then per colour u8 r, u8 g, u8 b. A
//      v16 body decodes with both fields absent.
//      The AQTL body
//      is the ONE hundredths boundary in the feature: `Math.round(degrees*100)`
//      here, `value/100` on read; every JSON carrier stays in integer DEGREES.
//    Vector block (61-05 / 61-30 / 261111-wd6 / 62-UAT / 261124-1d7), AFTER
//      the engine block's playFrame presence and BEFORE the texture presence
//      byte and pointCount: u8 vectorFlags
//      (bit 0 = a non-empty anchor list follows, bit 1 = LEGACY optional
//      byte, never written, bit 2 = a curve-mode byte follows, bit 3 = every
//      anchor carries a colour-presence byte, bit 4 = the stroke was drawn by
//      the vector pen — the bit IS the whole marker, NO payload byte follows,
//      bit 5 and bit 6 = LEGACY relief markers written by the reverted
//      261123-jak/kpy build during the 2026-11-23 window — each is the whole
//      marker too, NO payload byte follows, accepted and discarded, never
//      written here, bit 7 = the Shift-held relief-only erosion marker
//      (quick 261128-pfd) — bit-only, NO payload byte follows),
//      then when bit 0 is set u16
//      anchorCount + per anchor u8-order: f32 x, f32 y, u8 kindCode
//      (auto=0, bezier=1), u8 handleFlags (bit 0 in-present, bit 1
//      out-present), the conditional f32 handle pairs, u8 widthPresent +
//      conditional f32 width, and — only when bit 3 is set — u8
//      colorPresent + conditional u16-length UTF-8 colour, written LAST
//      inside the anchor so every pre-existing anchor offset stays stable;
//      then when bit 1 is set ONE byte is read and ignored (files written
//      while the removed render mode existed); then when bit 2 is set u8
//      curveModeCode (bezier=0, spline=1) — WRITTEN LAST so every
//      pre-existing offset in the block stays stable. The block sits
//      inside the engine slot because that slot is the opaque carrier:
//      appending there leaves every pre-existing field's offset stable. A
//      hand-painted stroke with no mode pays exactly one flags byte, a path
//      with no anchor colour sets no bit 3 and writes no colour byte, and a
//      converted painted path sets no bit 4. An older reader refuses bit 3
//      and bit 4 (reserved-flags check): fail closed, exactly like every
//      other unknown vector flag. Bits 5 and 6 are the documented LEGACY
//      exception (261124-1d7) — accepted and discarded so snapshots from the
//      reverted relief window restore, and dropped by the next save. Bit 7
//      is the 261128-pfd smoothing marker, so every bit of this u8 is now
//      allocated; the next reserved bit is 0x100, which the byte cannot
//      express — a ninth marker must bump the format, not claim a value.
//      The ninth marker (the hidden presence byte, quick 261130-rvr) did
//      exactly that: it bumped the format to v5 and lives in its own byte
//      AFTER textureRotation, never in this flags byte. The tenth marker
//      (the tipStrokeAnchored presence byte, quick 261203-h8x) bumped the
//      format to v6 and sits in its own byte right after hidden. The
//      eleventh marker (the tipOffset presence byte + its u16 value, quick
//      261213-tpo) bumped the format to v7 and sits right after
//      tipStrokeAnchored — same law, an 11th marker bumps the format, not
//      claims a value. The twelfth marker (the solidPressureSize presence
//      byte + its u16 value, pressure-size-rerender) bumped the format to
//      v13 and sits right after tipOffset — same law. The thirteenth marker
//      (the colorStops presence byte + its stop table, quick 261227-ikj)
//      bumped the format to v14 and sits right after solidPressureSize. The
//      fourteenth marker (the photoFluid presence byte, 2026-12-28 UAT
//      round 4) bumped the format to v16 and sits right after colorStops.
//      The fifteenth marker (the photoTips + tipColors pair, quick
//      261229-fu7) bumped the format to v17 and sits right after photoFluid.
//      The sixteenth change (the optional rotationJitter/opacityJitter flags
//      byte inside the pair, quick 261229-m9x) bumped the format to v18 and
//      sits right after sizeJitter inside the pair block.
//    Point record (16 bytes): u16 x, u16 y, u16 p, i16 tx, i16 ty,
//      i16 tw, u32 tick.
//
//  QUANTIZATION (points only; every metadata scalar is f64/u32 exact):
//    x/y: clamp [0,1], round(v * 65535) -> u16.
//           Half-step error = 1/65535/2 ≈ 7.6e-6.
//    p: the live sentinel (-1 = no device pressure, the engine derives it
//       from speed) rides the wire as 0 and decodes back to -1. Real
//       pressures clamp [0,1], round(v * 65535) -> u16. A real 0 cannot
//       occur (a pressureless pen records 0.5, a mouse -1), so 0 is ours.
//    tx/ty/tw: clamp ±655.34, round(v * 50) -> i16.
//           Half-step error = 0.02/2 = 0.01 degrees.
//
//  The decoder validates magic, version, flags, exact body length,
//  eventCount <= bodyByteLength, totalPointCount * 16 <= bodyByteLength,
//  per-stroke pointCount * 16 <= remaining, the anchor count against the
//  remaining bytes, string lengths <= remaining, and no trailing bytes
//  BEFORE allocating or reading. Every failure is a typed
//  ScriptTimelineCodecError — never a raw RangeError.
//
//  VERSION LAW: v18 is the ONE encoded version (quick 261229-m9x: the
//  photoTips pair gains a u8 flags byte after sizeJitter — bit0 =
//  rotationJitter present, bit1 = opacityJitter present, bits 2..7 must be 0
//  — then the optional f64s in rotation-then-opacity order; vice versa v17
//  was quick 261229-fu7: the engine block appends the per-stroke photoTips +
//  tipColors pair marker after `photoFluid`; v16 was 2026-12-28 UAT round 4:
//  the engine block appends the per-stroke `engine.photoFluid` presence byte
//  after `colorStops`; v15 was quick 261228-fmr: tool code 5 for
//  photoPrint, no wire-layout change — the body is v14's; v14 was quick
//  261227-ikj: the engine block appends the per-stroke `colorStops` marker
//  after solidPressureSize). The decoder reads v3..v18:
//  v17 is the jitter-less predecessor whose only wire difference is the
//  absent flags byte after sizeJitter (a v17 stroke decodes with both
//  optional fields absent); v16 is the photo-tips-less predecessor whose
//  only wire difference is the absent `engine.photoTips` + `engine.tipColors`
//  pair marker; v15 is the
//  photo-fluid-less predecessor whose only wire difference is the
//  absent `engine.photoFluid` presence byte; v14 is the tool-code-5-less
//  predecessor whose only difference is the
//  tool-code table (photoPrint code 5 never present — same wire layout);
//  v13 is the
//  color-stops-less predecessor whose only wire difference is the absent
//  `engine.colorStops` presence byte; v12 is the pressure-size-less
//  predecessor whose only wire difference is the absent
//  `engine.solidPressureSize` presence byte; v11 is the saturation-less
//  predecessor whose only wire difference
//  is the absent photo saturation f64 after exposure — a v11 photo decodes as
//  saturation 0; v10 is the grade-less
//  predecessor whose only wire difference is the absent photo grade f64s
//  after reliefDepth — a v10 photo decodes as hue 0 / saturation 0 / contrast
//  0 / exposure 0; v9 is the relief-depth-less predecessor whose only wire
//  difference is the absent photo reliefDepth f64 after the blend byte — a
//  v9 photo decodes as reliefDepth 1; v8 is the blend-less predecessor whose
//  only wire difference is the absent photo blend byte after projectWidth —
//  a v8 photo decodes as blendMode normal and reliefDepth 1 (quick
//  261218-vgz); v7 is the photo-less predecessor (same stroke/dry bodies, no
//  kind-3 events; quick 261217-s2u); v6 is the
//  tip-offset-less predecessor whose only wire difference is the absent
//  `engine.tipOffset` presence byte (quick 261213-tpo); v5 lacks the
//  `engine.tipStrokeAnchored` presence byte too (quick 261203-h8x); v4 is
//  the hidden-less predecessor whose only wire difference is the absent
//  `engine.hidden` presence byte (quick 261130-rvr); v3 lacks both that byte
//  and the `engine.textureRotation` presence byte (quick 261116-inu).
//  Snapshots saved before those quicks still carry the older bodies. Reading
//  v3..v17 is not a migration — the next save re-encodes as v18.
//  Versions 1 and 2 remain refused with `unsupported-version`: they predate
//  the texture format and have no reader (project law: no backward
//  compatibility for retired payloads).
//
//  NOTE on the point-record size: the field list above (three u16 +
//  three i16 + one u32) is 16 bytes; the plan's 14-byte lower bound in
//  its validation prose is subsumed by this exact 16-byte check.
// ============================================================

import type {
  AquarelleAnchor,
  AquarelleAnchorKind,
  AquarelleCurveMode,
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarellePhotoBlendMode,
  AquarellePhotoEvent,
  AquarellePhotoTips,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation';
// quick 261213-tpo (UAT follow-up): the ONE recorded tip-offset domain (u16).
// pressure-size-rerender: the ONE recorded per-stroke Pressure size domain.
// quick 261229-fu7: the recorded photoTips bag domain and tipColors cap.
import {
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
  PHOTO_TIPS_MAX_COLORS,
  SOLID_PRESSURE_SIZE_MAX,
  TIP_OFFSET_MAX,
} from '@efxlab/efx-watercolor';

/** ASCII magic carried by every AQTL buffer. */
export const SCRIPT_TIMELINE_BINARY_MAGIC = 'AQTL';

/** The binary version this module always encodes (quick 261229-m9x: v18). */
export const SCRIPT_TIMELINE_BINARY_VERSION = 18;

/**
 * Versions this decoder reads. v17 differs from v18 by the absent flags byte
 * after sizeJitter (a v17 photoTips bag has no rotationJitter / opacityJitter
 * and both stay absent), v16 differs from v17 by the absent per-stroke
 * photoTips + tipColors pair marker (a v16 stroke has no `photoTips` /
 * `tipColors` and stays absent), v15 differs from v16 by the absent per-stroke
 * `engine.photoFluid` presence byte (a v15 stroke has no `photoFluid` and
 * stays absent), v14 differs from v15 by the tool-code table
 * only (same wire layout — a v14 stroke never carries the photoPrint code 5),
 * v13 differs from v14 by the absent per-stroke
 * colorStops marker (a v13 stroke has no `colorStops` and stays absent), v12
 * differs from v13 by the absent per-stroke
 * solid Pressure size marker (a v12 stroke has no `solidPressureSize` and
 * stays absent), v11 differs from v12 by the absent photo
 * saturation f64 (a v11 photo decodes as saturation 0), v10 differs from v11
 * by the absent photo colour-grade f64s (a v10 photo decodes as hue 0 /
 * saturation 0 / contrast 0 / exposure 0),
 * v9 differs from v10 by the absent photo
 * reliefDepth f64 (a v9 photo decodes as reliefDepth 1), v8 differs from v9
 * by the absent photo blend byte (a v8 photo decodes as blendMode normal and
 * reliefDepth 1), v7 differs from v8 by the absent photo event kind (kind
 * 3), v6 by the absent tip-offset marker, v5 by the absent tip-anchored
 * presence byte too, v4 by the absent hidden presence byte and v3 by the
 * absent rotation byte as well, so version-aware branches read them; the
 * encoder still writes v18, upgrading the body on the next save.
 */
const SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);

/** Photo blend mode wire codes (v9+ trailing u8, before the v10 reliefDepth f64): 0 normal .. 4 add. */
const PHOTO_BLEND_CODES: Record<AquarellePhotoBlendMode, number> = {
  normal: 0,
  screen: 1,
  multiply: 2,
  overlay: 3,
  add: 4,
};

function isPhotoBlendMode(value: unknown): value is AquarellePhotoBlendMode {
  return (
    value === 'normal' ||
    value === 'screen' ||
    value === 'multiply' ||
    value === 'overlay' ||
    value === 'add'
  );
}

function photoBlendCodeFromMode(mode: unknown): number {
  if (!isPhotoBlendMode(mode)) {
    fail('invalid-value', 'photo.blendMode must be one of normal, screen, multiply, overlay, add');
  }
  return PHOTO_BLEND_CODES[mode];
}

function photoBlendModeFromCode(code: number): AquarellePhotoBlendMode {
  switch (code) {
    case 0:
      return 'normal';
    case 1:
      return 'screen';
    case 2:
      return 'multiply';
    case 3:
      return 'overlay';
    case 4:
      return 'add';
    default:
      fail('invalid-value', `photo.blendMode code ${code} is unknown`);
  }
}

/** Rotation hundredths: the AQTL body's ONLY degree→wire conversion. */
const ROTATION_HUNDREDTHS_MAX = 18000;

/** UV/pressure quantization step (u16 over [0,1]). */
export const POINT_UV_STEP = 1 / 65535;

/** Degree quantization step (i16 at 50 ticks per degree). */
export const POINT_DEGREE_STEP = 0.02;

export type ScriptTimelineCodecErrorCode =
  | 'magic-mismatch'
  | 'unsupported-version'
  | 'truncated'
  | 'invalid-length'
  | 'invalid-count'
  | 'invalid-tag'
  | 'invalid-string'
  | 'invalid-value'
  | 'unsupported-motion'
  | 'trailing-bytes'
  | 'json-invalid';

/** Every codec failure is this typed error. */
export class ScriptTimelineCodecError extends Error {
  readonly code: ScriptTimelineCodecErrorCode;
  readonly offset?: number;

  constructor(code: ScriptTimelineCodecErrorCode, message?: string, offset?: number) {
    super(message ?? code);
    this.name = 'ScriptTimelineCodecError';
    this.code = code;
    this.offset = offset;
  }
}

const HEADER_BYTE_LENGTH = 24;
const POINT_RECORD_BYTE_LENGTH = 16;
const UV_MAX = 65535;
const TILT_LIMIT = 655.34;
const TILT_SCALE = 50;

/** Bit order of the shared tool-override mask (one f64 per set bit). */
const OVERRIDE_KEYS = [
  'tip',
  'aspect',
  'rotation',
  'sizeCurve',
  'scatter',
  'capacity',
  'grain',
  'wetRound',
] as const;

// quick 261121-mtu: 'watercolor' APPENDS at code 4 — never inserted in the
// middle. The decoder indexes this table by position, so a middle insert
// would corrupt every existing snapshot's tool codes.
// quick 261225-hvk: slot 2 is reused by the Blender (clean break — a legacy
// rail-pen snapshot decodes as the blender; brush 0, water 1, lift 3 and
// watercolor 4 are unchanged).
// quick 261228-fmr: 'photoPrint' APPENDS at position 5 — never inserted in
// the middle (the photo-print reveal tool).
const TOOL_NAMES = ['brush', 'water', 'blender', 'lift', 'watercolor', 'photoPrint'] as const;

const TOOL_CODE_BY_NAME: Readonly<Record<string, number>> = {
  brush: 0,
  water: 1,
  blender: 2,
  lift: 3,
  watercolor: 4,
  photoPrint: 5,
};

// 61-05 vector block codes (D-01: exactly two anchor kinds; D-12: exactly
// two render modes). The NAME tables are the decode authority; the CODE maps
// are the encode authority — an unknown value fails closed on both sides.
const VECTOR_KIND_NAMES: readonly AquarelleAnchorKind[] = ['auto', 'bezier'];

const VECTOR_KIND_CODE: Readonly<Record<string, number>> = {
  auto: 0,
  bezier: 1,
};

// 61-30 (G-20): curve evaluation is a per-stroke mode over the SAME anchor
// kinds, so it earns its own flag bit and code byte — never a third kind.
const VECTOR_CURVE_MODE_NAMES: readonly AquarelleCurveMode[] = ['bezier', 'spline'];

const VECTOR_CURVE_MODE_CODE: Readonly<Record<string, number>> = {
  bezier: 0,
  spline: 1,
};

const VECTOR_FLAG_ANCHORS = 1 << 0;
// Removed mode's bit: never written, still read so pre-removal files open.
const VECTOR_FLAG_LEGACY_BYTE = 1 << 1;
const VECTOR_FLAG_CURVE_MODE = 1 << 2;
// 261111-wd6: per-anchor colour block (presence byte + verbatim string).
const VECTOR_FLAG_ANCHOR_COLOR = 1 << 3;
// 62-UAT: drawn-by-the-vector-pen provenance (the bit IS the whole marker).
const VECTOR_FLAG_DRAWN = 1 << 4;
// quick 261124-1d7: the two relief-modifier markers the reverted 261123-jak/kpy
// build wrote between 2026-11-23 15:36 and 17:08. Bit-only — NO payload byte
// follows. Accepted and discarded so a snapshot from that window still
// restores; the encoder never writes them, so the next save drops them from
// the file. Never exported.
const VECTOR_FLAG_LEGACY_RELIEF_ERODE = 1 << 5;
const VECTOR_FLAG_LEGACY_RELIEF_DEPOSIT = 1 << 6;
// quick 261128-pfd: the Shift-held relief-only erosion marker. Bit-only —
// NO payload byte follows, exactly like DRAWN: the bit IS the whole marker.
const VECTOR_FLAG_SMOOTH_RELIEF = 1 << 7;
const VECTOR_FLAGS_MASK =
  VECTOR_FLAG_ANCHORS
  | VECTOR_FLAG_LEGACY_BYTE
  | VECTOR_FLAG_CURVE_MODE
  | VECTOR_FLAG_ANCHOR_COLOR
  | VECTOR_FLAG_DRAWN
  | VECTOR_FLAG_LEGACY_RELIEF_ERODE
  | VECTOR_FLAG_LEGACY_RELIEF_DEPOSIT
  | VECTOR_FLAG_SMOOTH_RELIEF;
const ANCHOR_HANDLE_IN = 1 << 0;
const ANCHOR_HANDLE_OUT = 1 << 1;
const ANCHOR_HANDLE_MASK = ANCHOR_HANDLE_IN | ANCHOR_HANDLE_OUT;

/**
 * x + y (two f32) + kind + handleFlags + widthPresent. A colour block is
 * optional (bit 3), so this stays a safe lower bound for the hostile-count
 * check.
 */
const MIN_ANCHOR_BYTE_LENGTH = 4 + 4 + 1 + 1 + 1;

const UTF8_ENCODER = new TextEncoder();
const UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });

function isDryEvent(event: AquarellePayloadEvent): event is AquarelleDryEvent {
  return (event as { kind?: unknown }).kind === 'dry';
}

function isPhotoEvent(event: AquarellePayloadEvent): event is AquarellePhotoEvent {
  return (event as { kind?: unknown }).kind === 'photo';
}

function fail(
  code: ScriptTimelineCodecErrorCode,
  message: string,
  offset?: number,
): never {
  throw new ScriptTimelineCodecError(code, message, offset);
}

function assertFinite(value: unknown, what: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail('invalid-value', `${what} must be a finite number`);
  }
  return value;
}

function assertUint(value: unknown, what: string): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 0xffffffff
  ) {
    fail('invalid-value', `${what} must be an unsigned 32-bit integer`);
  }
  return value;
}

function assertInt32(value: unknown, what: string): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < -0x80000000 ||
    value > 0x7fffffff
  ) {
    fail('invalid-value', `${what} must be a signed 32-bit integer`);
  }
  return value;
}

// ---------------------------------------------------------------------------
// Writer
// ---------------------------------------------------------------------------

class BinaryWriter {
  private bytes = new Uint8Array(256);
  private view = new DataView(this.bytes.buffer);
  private cursor = 0;

  get length(): number {
    return this.cursor;
  }

  private ensure(extra: number): void {
    const needed = this.cursor + extra;
    if (needed <= this.bytes.byteLength) return;
    let capacity = this.bytes.byteLength;
    while (capacity < needed) capacity *= 2;
    const grown = new Uint8Array(capacity);
    grown.set(this.bytes.subarray(0, this.cursor));
    this.bytes = grown;
    this.view = new DataView(grown.buffer);
  }

  u8(value: number): void {
    this.ensure(1);
    this.view.setUint8(this.cursor, value & 0xff);
    this.cursor += 1;
  }

  u16(value: number): void {
    this.ensure(2);
    this.view.setUint16(this.cursor, value, true);
    this.cursor += 2;
  }

  u32(value: number): void {
    this.ensure(4);
    this.view.setUint32(this.cursor, value, true);
    this.cursor += 4;
  }

  i32(value: number): void {
    this.ensure(4);
    this.view.setInt32(this.cursor, value, true);
    this.cursor += 4;
  }

  i16(value: number): void {
    this.ensure(2);
    this.view.setInt16(this.cursor, value, true);
    this.cursor += 2;
  }

  /** Anchor scalars are f32 (61-05): uv precision far finer than u16 points. */
  f32(value: number): void {
    this.ensure(4);
    this.view.setFloat32(this.cursor, value, true);
    this.cursor += 4;
  }

  f64(value: number): void {
    this.ensure(8);
    this.view.setFloat64(this.cursor, value, true);
    this.cursor += 8;
  }

  string(value: string, what: string): void {
    const encoded = UTF8_ENCODER.encode(value);
    if (encoded.byteLength > 0xffff) {
      fail('invalid-string', `${what} exceeds 65535 UTF-8 bytes`);
    }
    this.u16(encoded.byteLength);
    this.ensure(encoded.byteLength);
    this.bytes.set(encoded, this.cursor);
    this.cursor += encoded.byteLength;
  }

  patchU32(offset: number, value: number): void {
    this.view.setUint32(offset, value, true);
  }

  finish(): Uint8Array {
    return this.bytes.slice(0, this.cursor);
  }
}

// ---------------------------------------------------------------------------
// Reader
// ---------------------------------------------------------------------------

class BinaryReader {
  private readonly view: DataView;
  private cursor: number;
  private readonly end: number;

  constructor(
    private readonly bytes: Uint8Array,
    start: number,
    end: number,
  ) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.cursor = start;
    this.end = end;
  }

  get offset(): number {
    return this.cursor;
  }

  get remaining(): number {
    return this.end - this.cursor;
  }

  atEnd(): boolean {
    return this.cursor === this.end;
  }

  private need(count: number): void {
    if (count < 0 || this.cursor + count > this.end) {
      fail('truncated', 'read past the declared body end', this.cursor);
    }
  }

  u8(): number {
    this.need(1);
    const value = this.view.getUint8(this.cursor);
    this.cursor += 1;
    return value;
  }

  u16(): number {
    this.need(2);
    const value = this.view.getUint16(this.cursor, true);
    this.cursor += 2;
    return value;
  }

  u32(): number {
    this.need(4);
    const value = this.view.getUint32(this.cursor, true);
    this.cursor += 4;
    return value;
  }

  i32(): number {
    this.need(4);
    const value = this.view.getInt32(this.cursor, true);
    this.cursor += 4;
    return value;
  }

  i16(): number {
    this.need(2);
    const value = this.view.getInt16(this.cursor, true);
    this.cursor += 2;
    return value;
  }

  f32(): number {
    this.need(4);
    const value = this.view.getFloat32(this.cursor, true);
    this.cursor += 4;
    return value;
  }

  f64(): number {
    this.need(8);
    const value = this.view.getFloat64(this.cursor, true);
    this.cursor += 8;
    return value;
  }

  presence(what: string): boolean {
    const marker = this.u8();
    if (marker !== 0 && marker !== 1) {
      fail('invalid-value', `${what} presence marker must be 0 or 1`, this.cursor - 1);
    }
    return marker === 1;
  }

  string(what: string): string {
    const byteLength = this.u16();
    this.need(byteLength);
    const slice = this.bytes.subarray(this.cursor, this.cursor + byteLength);
    const offset = this.cursor;
    this.cursor += byteLength;
    try {
      return UTF8_DECODER.decode(slice);
    } catch {
      fail('invalid-string', `${what} is not valid UTF-8`, offset);
    }
  }
}

// ---------------------------------------------------------------------------
// Shared encode helpers
// ---------------------------------------------------------------------------

function encodeOverrideMask(writer: BinaryWriter, rawOverrides: unknown, what: string): void {
  if (rawOverrides !== undefined && (typeof rawOverrides !== 'object' || rawOverrides === null)) {
    fail('invalid-value', `${what} must be an object`);
  }

  const overrides = rawOverrides as Readonly<Record<string, unknown>> | undefined;
  const values = new Array<number>(OVERRIDE_KEYS.length).fill(0);
  let mask = 0;
  if (overrides !== undefined) {
    for (const [key, rawValue] of Object.entries(overrides)) {
      const index = (OVERRIDE_KEYS as readonly string[]).indexOf(key);
      if (index < 0) fail('invalid-tag', `${what} has unknown override key "${key}"`);
      if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
        fail('invalid-value', `${what}.${key} must be a finite number`);
      }
      mask |= 1 << index;
      values[index] = rawValue;
    }
  }

  writer.u8(mask);
  for (let index = 0; index < OVERRIDE_KEYS.length; index += 1) {
    if (mask & (1 << index)) writer.f64(values[index]);
  }
}

function quantizeUv(value: unknown, what: string): number {
  const finite = assertFinite(value, what);
  return Math.round(Math.min(1, Math.max(0, finite)) * UV_MAX);
}

/**
 * 261027 UAT round 10: the live pointer path records p = -1 when the device
 * reports no usable pressure (mouse / trackpad) and the engine then derives
 * pressure from speed. Clamping that sentinel to 0 stored a REAL minimum
 * pressure, so every snapshot round-trip re-baked mouse strokes as thin,
 * pale dabs — a Move after a restore shrank the text wash to a third of its
 * painted density. Wire value 0 IS the sentinel; a real 0 cannot occur
 * (a pressureless pen maps to 0.5, a mouse to -1).
 */
function quantizePressure(value: unknown): number {
  const finite = assertFinite(value, 'point.p');
  if (finite < 0) return 0;
  return Math.round(Math.min(1, Math.max(0, finite)) * UV_MAX);
}

function quantizeTilt(value: unknown, what: string): number {
  const finite = assertFinite(value, what);
  return Math.round(Math.min(TILT_LIMIT, Math.max(-TILT_LIMIT, finite)) * TILT_SCALE);
}

// ---------------------------------------------------------------------------
// Binary encode
// ---------------------------------------------------------------------------

function writeVec2(writer: BinaryWriter, value: unknown, what: string): void {
  if (typeof value !== 'object' || value === null) {
    fail('invalid-value', `${what} must be a { x, y } point`);
  }
  const point = value as { readonly x?: unknown; readonly y?: unknown };
  writer.f32(assertFinite(point.x, `${what}.x`));
  writer.f32(assertFinite(point.y, `${what}.y`));
}

function encodeAnchor(
  writer: BinaryWriter,
  raw: unknown,
  index: number,
  colorBlock: boolean,
): void {
  const what = `engine.anchors[${index}]`;
  if (typeof raw !== 'object' || raw === null) {
    fail('invalid-value', `${what} must be an anchor object`);
  }
  const anchor = raw as unknown as Readonly<Record<string, unknown>>;
  writer.f32(assertFinite(anchor['x'], `${what}.x`));
  writer.f32(assertFinite(anchor['y'], `${what}.y`));
  const kindCode = VECTOR_KIND_CODE[anchor['kind'] as string];
  if (kindCode === undefined) {
    fail('invalid-value', `${what} has unknown kind "${String(anchor['kind'])}"`);
  }
  writer.u8(kindCode);

  const handleIn = anchor['in'];
  const handleOut = anchor['out'];
  let handleFlags = 0;
  if (handleIn !== undefined) handleFlags |= ANCHOR_HANDLE_IN;
  if (handleOut !== undefined) handleFlags |= ANCHOR_HANDLE_OUT;
  writer.u8(handleFlags);
  if (handleIn !== undefined) writeVec2(writer, handleIn, `${what}.in`);
  if (handleOut !== undefined) writeVec2(writer, handleOut, `${what}.out`);

  const width = anchor['width'];
  writer.u8(width === undefined ? 0 : 1);
  if (width !== undefined) writer.f32(assertFinite(width, `${what}.width`));

  // 261111-wd6: the colour block closes the anchor so every pre-existing
  // anchor offset keeps its position. The string is written VERBATIM — the
  // package normaliser owns canonicalisation; this layer only refuses a
  // non-string, never repairs one.
  if (colorBlock) {
    const color = anchor['color'];
    if (color === undefined) {
      writer.u8(0);
    } else {
      if (typeof color !== 'string') {
        fail('invalid-value', `${what}.color must be a string`);
      }
      writer.u8(1);
      writer.string(color, `${what}.color`);
    }
  }
}

/**
 * 61-05 vector block: the two optional engine fields, each written only when
 * present. A hand-painted stroke therefore pays a single flags byte and
 * nothing else. An empty anchor list is not a path (61-03 refuses it too),
 * so it fails closed instead of silently encoding as hand-painted.
 */
function encodeVectorBlock(
  writer: BinaryWriter,
  engine: AquarelleStrokePayload,
): void {
  const rawAnchors: unknown = engine.anchors;
  let anchors: readonly unknown[] | undefined;
  if (rawAnchors !== undefined) {
    if (!Array.isArray(rawAnchors) || rawAnchors.length === 0) {
      fail('invalid-value', 'engine.anchors must be a non-empty array');
    }
    anchors = rawAnchors as readonly unknown[];
  }

  const curveMode: unknown = engine.curveMode;
  if (
    curveMode !== undefined &&
    VECTOR_CURVE_MODE_CODE[curveMode as string] === undefined
  ) {
    fail('invalid-value', `unknown engine.curveMode "${String(curveMode)}"`);
  }

  // 261111-wd6: the colour block is all-or-nothing per path — one anchor
  // naming a colour turns on the bit that makes every anchor write its
  // presence byte, so a colourless path gains nothing.
  let hasAnchorColor = false;
  if (anchors !== undefined) {
    for (const raw of anchors) {
      if (
        typeof raw === 'object' &&
        raw !== null &&
        (raw as Readonly<Record<string, unknown>>)['color'] !== undefined
      ) {
        hasAnchorColor = true;
        break;
      }
    }
  }

  let flags = 0;
  if (anchors !== undefined) flags |= VECTOR_FLAG_ANCHORS;
  if (curveMode !== undefined) flags |= VECTOR_FLAG_CURVE_MODE;
  if (hasAnchorColor) flags |= VECTOR_FLAG_ANCHOR_COLOR;
  if (engine.vectorDrawn === true) flags |= VECTOR_FLAG_DRAWN;
  if (engine.smoothRelief === true) flags |= VECTOR_FLAG_SMOOTH_RELIEF;
  writer.u8(flags);

  if (anchors !== undefined) {
    if (anchors.length > 0xffff) {
      fail('invalid-count', 'engine.anchors count exceeds 65535');
    }
    writer.u16(anchors.length);
    for (let index = 0; index < anchors.length; index += 1) {
      encodeAnchor(writer, anchors[index], index, hasAnchorColor);
    }
  }

  // 61-30: written LAST so every pre-existing offset in the block keeps
  // its position. The removed mode's bit and byte are never written.
  if (curveMode !== undefined) {
    writer.u8(VECTOR_CURVE_MODE_CODE[curveMode as string]!);
  }
}

function encodeStroke(writer: BinaryWriter, stroke: StudioStroke<AquarelleStrokePayload>): number {
  if (stroke.motion !== null && stroke.motion !== undefined) {
    fail('unsupported-motion', 'motion schedules are not encodable in AQTL');
  }

  const engine = stroke.engine;
  if (engine === null || typeof engine !== 'object') {
    fail('invalid-value', 'stroke.engine must be an AquarelleStrokePayload');
  }
  const toolCode = TOOL_CODE_BY_NAME[engine.tool];
  if (toolCode === undefined) fail('invalid-tag', `unknown tool "${String(engine.tool)}"`);

  if (typeof stroke.brushId !== 'string') fail('invalid-string', 'stroke.brushId must be a string');
  if (stroke.color !== null && typeof stroke.color !== 'string') {
    fail('invalid-string', 'stroke.color must be a string or null');
  }
  const ticks = assertUint(stroke.ticks, 'stroke.ticks');
  const cuisson = assertUint(stroke.cuisson, 'stroke.cuisson');
  const traceSeed = assertUint(stroke.traceSeed, 'stroke.traceSeed');
  const recordedOrder = assertFinite(stroke.recordedOrder, 'stroke.recordedOrder');

  const mutationId = engine.mutationId;
  writer.u8(mutationId === undefined ? 0 : 1);
  if (mutationId !== undefined) writer.u32(assertUint(mutationId, 'engine.mutationId'));

  const playFrame = stroke.playFrame;
  writer.u8(playFrame === null ? 0 : 1);
  if (playFrame !== null) writer.i32(assertInt32(playFrame, 'stroke.playFrame'));

  writer.u32(ticks);
  writer.u32(cuisson);
  writer.u32(traceSeed);
  writer.f64(recordedOrder);

  writer.string(stroke.brushId, 'stroke.brushId');

  if (stroke.color === null) {
    writer.u8(0);
  } else {
    writer.u8(1);
    writer.string(stroke.color, 'stroke.color');
  }

  encodeOverrideMask(writer, stroke.toolOverrides, 'stroke.toolOverrides');

  // Engine block.
  writer.u8(toolCode);
  if (engine.color === null) {
    writer.u8(0);
  } else {
    if (typeof engine.color !== 'string') fail('invalid-string', 'engine.color must be a string or null');
    writer.u8(1);
    writer.string(engine.color, 'engine.color');
  }

  if (typeof engine.brushId !== 'string') fail('invalid-string', 'engine.brushId must be a string');
  writer.string(engine.brushId, 'engine.brushId');

  const params = engine.params;
  if (params === null || typeof params !== 'object') {
    fail('invalid-value', 'engine.params must be an object');
  }
  const paramKeys = Object.keys(params).sort();
  writer.u32(assertUint(paramKeys.length, 'engine.params count'));
  for (const key of paramKeys) {
    writer.string(key, 'engine.params key');
    writer.f64(assertFinite(params[key], `engine.params.${key}`));
  }

  encodeOverrideMask(writer, engine.toolOverrides, 'engine.toolOverrides');

  const engineMutationId = engine.mutationId;
  writer.u8(engineMutationId === undefined ? 0 : 1);
  if (engineMutationId !== undefined) {
    writer.u32(assertUint(engineMutationId, 'engine.mutationId'));
  }

  const diffusionFrames = engine.diffusionFrames;
  writer.u8(diffusionFrames === undefined ? 0 : 1);
  if (diffusionFrames !== undefined) {
    writer.u32(assertUint(diffusionFrames, 'engine.diffusionFrames'));
  }

  writer.f64(assertFinite(engine.timestamp, 'engine.timestamp'));

  const enginePlayFrame = engine.playFrame;
  writer.u8(enginePlayFrame === undefined ? 0 : 1);
  if (enginePlayFrame !== undefined) {
    writer.i32(assertInt32(enginePlayFrame, 'engine.playFrame'));
  }

  encodeVectorBlock(writer, engine);

  // 63-15 (G-63-5): the texture axis. `textureId` is only ever a mask-registry
  // map key — the codec validates presence and a non-empty string, and
  // resolves, canonicalises or filters nothing (the lift law lives in
  // `toStudioStroke`, the single projection). Written AFTER the whole vector
  // block and BEFORE pointCount so every pre-existing offset stays stable.
  const textureId = engine.textureId;
  if (textureId === undefined) {
    writer.u8(0);
  } else {
    if (typeof textureId !== 'string' || textureId.length === 0) {
      fail('invalid-string', 'engine.textureId must be a non-empty string');
    }
    writer.u8(1);
    writer.string(textureId, 'engine.textureId');
  }

  // quick 261116-inu: the projected-texture orientation. Integer DEGREES in
  // memory and in every JSON carrier; this i16 of hundredths is the ONE
  // conversion boundary in the feature. Refused before any `* 100` when the
  // value is not an integer in -180..180.
  const textureRotation = engine.textureRotation;
  if (textureRotation === undefined) {
    writer.u8(0);
  } else {
    if (
      typeof textureRotation !== 'number' ||
      !Number.isInteger(textureRotation) ||
      textureRotation < -180 ||
      textureRotation > 180
    ) {
      fail('invalid-value', 'engine.textureRotation must be an integer in -180..180');
    }
    const hundredths = textureRotation * 100;
    if (
      !Number.isInteger(hundredths) ||
      hundredths < -ROTATION_HUNDREDTHS_MAX ||
      hundredths > ROTATION_HUNDREDTHS_MAX
    ) {
      fail('invalid-value', 'engine.textureRotation hundredths out of -18000..18000');
    }
    writer.u8(1);
    writer.i16(hundredths);
  }

  // quick 261130-rvr: the hidden-stroke marker. Present must be `true` (the
  // vectorDrawn/smoothRelief present-must-be-true law, refused before any
  // byte is written) so a tampered value never encodes a truthy-but-not-true
  // state; absent means visible and writes the 0 marker.
  const hidden = engine.hidden;
  if (hidden === undefined) {
    writer.u8(0);
  } else if (hidden !== true) {
    fail('invalid-value', 'engine.hidden must be true when present');
  } else {
    writer.u8(1);
  }

  // quick 261203-h8x: the stroke-anchored tip marker rides the same
  // present-must-be-true law as hidden: absent stays absent (0 marker), a
  // non-true value is refused before any byte so a tampered body never
  // encodes a truthy-but-not-true state.
  const tipStrokeAnchored = engine.tipStrokeAnchored;
  if (tipStrokeAnchored === undefined) {
    writer.u8(0);
  } else if (tipStrokeAnchored !== true) {
    fail('invalid-value', 'engine.tipStrokeAnchored must be true when present');
  } else {
    writer.u8(1);
  }

  // quick 261213-tpo: the eleventh marker — u8 presence, then a u16 value
  // when present (the value widened with the canvas-scaled row). The record
  // gate only writes values 0 and 2..TIP_OFFSET_MAX (1 equals the shipped
  // default), but the codec validates the whole 0..TIP_OFFSET_MAX integer
  // domain; a non-integer or out-of-range value is refused before any byte.
  const tipOffset = engine.tipOffset;
  if (tipOffset === undefined) {
    writer.u8(0);
  } else {
    if (
      typeof tipOffset !== 'number' ||
      !Number.isInteger(tipOffset) ||
      tipOffset < 0 ||
      tipOffset > TIP_OFFSET_MAX
    ) {
      fail('invalid-value', `engine.tipOffset must be an integer in 0..${TIP_OFFSET_MAX}`);
    }
    writer.u8(1);
    writer.u16(tipOffset);
  }

  // pressure-size-rerender (2026-12-21): the twelfth marker — u8 presence,
  // then a u16 value when present. The record gate writes the field for the
  // Solid family only (0 and the shipped 50 included); the codec validates the
  // whole 0..SOLID_PRESSURE_SIZE_MAX integer domain and refuses a
  // non-integer or out-of-range value before any byte.
  const solidPressureSize = engine.solidPressureSize;
  if (solidPressureSize === undefined) {
    writer.u8(0);
  } else {
    if (
      typeof solidPressureSize !== 'number' ||
      !Number.isInteger(solidPressureSize) ||
      solidPressureSize < 0 ||
      solidPressureSize > SOLID_PRESSURE_SIZE_MAX
    ) {
      fail(
        'invalid-value',
        `engine.solidPressureSize must be an integer in 0..${SOLID_PRESSURE_SIZE_MAX}`,
      );
    }
    writer.u8(1);
    writer.u16(solidPressureSize);
  }

  // quick 261227-ikj: the thirteenth marker — u8 presence, then a u16 count
  // and per stop u32 i + u8 r, u8 g, u8 b when present. The whole field is
  // validated fail-closed before any byte is written.
  const colorStops = engine.colorStops;
  if (colorStops === undefined) {
    writer.u8(0);
  } else {
    if (!Array.isArray(colorStops) || colorStops.length < 1 || colorStops.length > 0xffff) {
      fail('invalid-value', 'engine.colorStops must be a non-empty array of at most 65535 stops');
    }
    let previousStop = -1;
    for (const stop of colorStops) {
      if (stop === null || typeof stop !== 'object') {
        fail('invalid-value', 'engine.colorStops entries must be { i, color } stops');
      }
      const i = stop.i;
      const color = stop.color;
      if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i > 0xffffffff) {
        fail('invalid-value', 'engine.colorStops i must be an unsigned 32-bit integer');
      }
      if (typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color)) {
        fail('invalid-value', 'engine.colorStops color must be #rrggbb');
      }
      if (i <= previousStop) {
        fail('invalid-value', 'engine.colorStops i must be strictly ascending');
      }
      previousStop = i;
    }
    writer.u8(1);
    writer.u16(colorStops.length);
    for (const stop of colorStops) {
      writer.u32(stop.i);
      writer.u8(parseInt(stop.color.slice(1, 3), 16));
      writer.u8(parseInt(stop.color.slice(3, 5), 16));
      writer.u8(parseInt(stop.color.slice(5, 7), 16));
    }
  }

  // 2026-12-28 UAT round 4: the fourteenth marker — the fluid-reveal presence
  // byte. Present must be `true` (the hidden/smoothRelief present-must-be-true
  // law, refused before any byte is written); absent writes the 0 marker.
  const photoFluid = engine.photoFluid;
  if (photoFluid === undefined) {
    writer.u8(0);
  } else if (photoFluid !== true) {
    fail('invalid-value', 'engine.photoFluid must be true when present');
  } else {
    writer.u8(1);
  }

  // 261229-fu7: the fifteenth marker — ONE u8 presence byte for the Photo
  // tips pair (photoTips + tipColors are present-iff): 1 = both follow (u8
  // count, f64 spread, f64 sizeJitter, u16 colour count, then per colour u8
  // r, u8 g, u8 b), 0 = neither. The whole pair is validated fail-closed
  // BEFORE any byte is written.
  const photoTips = engine.photoTips;
  const tipColors = engine.tipColors;
  if (photoTips === undefined && tipColors === undefined) {
    writer.u8(0);
  } else if (photoTips === undefined || tipColors === undefined) {
    fail('invalid-value', 'engine.photoTips and engine.tipColors must be present together');
  } else {
    if (photoTips === null || typeof photoTips !== 'object' || Array.isArray(photoTips)) {
      fail('invalid-value', 'engine.photoTips must be a { count, spread, sizeJitter } record');
    }
    const count = photoTips.count;
    const spread = photoTips.spread;
    const sizeJitter = photoTips.sizeJitter;
    if (
      typeof count !== 'number' ||
      !Number.isSafeInteger(count) ||
      count < PHOTO_TIPS_COUNT_MIN ||
      count > PHOTO_TIPS_COUNT_MAX
    ) {
      fail(
        'invalid-value',
        `engine.photoTips.count must be an integer in ${PHOTO_TIPS_COUNT_MIN}..${PHOTO_TIPS_COUNT_MAX}`,
      );
    }
    if (typeof spread !== 'number' || !Number.isFinite(spread) || spread < 0 || spread > 1) {
      fail('invalid-value', 'engine.photoTips.spread must be a finite number within 0..1');
    }
    if (typeof sizeJitter !== 'number' || !Number.isFinite(sizeJitter) || sizeJitter < 0 || sizeJitter > 1) {
      fail('invalid-value', 'engine.photoTips.sizeJitter must be a finite number within 0..1');
    }
    // 261229-m9x (v18): the optional rotation/opacity jitters validate
    // fail-closed BEFORE any byte is written — undefined is valid; otherwise a
    // finite number within 0..1.
    const rotationJitter = photoTips.rotationJitter;
    const opacityJitter = photoTips.opacityJitter;
    if (
      rotationJitter !== undefined &&
      (typeof rotationJitter !== 'number' ||
        !Number.isFinite(rotationJitter) ||
        rotationJitter < 0 ||
        rotationJitter > 1)
    ) {
      fail('invalid-value', 'engine.photoTips.rotationJitter must be a finite number within 0..1');
    }
    if (
      opacityJitter !== undefined &&
      (typeof opacityJitter !== 'number' ||
        !Number.isFinite(opacityJitter) ||
        opacityJitter < 0 ||
        opacityJitter > 1)
    ) {
      fail('invalid-value', 'engine.photoTips.opacityJitter must be a finite number within 0..1');
    }
    if (!Array.isArray(tipColors) || tipColors.length < 1 || tipColors.length > PHOTO_TIPS_MAX_COLORS) {
      fail(
        'invalid-value',
        `engine.tipColors must be a non-empty array of at most ${PHOTO_TIPS_MAX_COLORS} colours`,
      );
    }
    for (const colour of tipColors) {
      if (typeof colour !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(colour)) {
        fail('invalid-value', 'engine.tipColors entries must be #rrggbb');
      }
    }
    writer.u8(1);
    writer.u8(count);
    writer.f64(spread);
    writer.f64(sizeJitter);
    // 261229-m9x (v18): the flags byte after sizeJitter — bit0 rotationJitter
    // present, bit1 opacityJitter present, bits 2..7 zero — then the optional
    // f64s in rotation-then-opacity order, then the colour table.
    const flags = (rotationJitter !== undefined ? 1 : 0) | (opacityJitter !== undefined ? 2 : 0);
    writer.u8(flags);
    if (rotationJitter !== undefined) writer.f64(rotationJitter);
    if (opacityJitter !== undefined) writer.f64(opacityJitter);
    writer.u16(tipColors.length);
    for (const colour of tipColors) {
      writer.u8(parseInt(colour.slice(1, 3), 16));
      writer.u8(parseInt(colour.slice(3, 5), 16));
      writer.u8(parseInt(colour.slice(5, 7), 16));
    }
  }

  const pts = stroke.pts;
  if (!Array.isArray(pts)) fail('invalid-value', 'stroke.pts must be an array');
  writer.u32(assertUint(pts.length, 'stroke.pts length'));

  for (const point of pts) {
    writer.u16(quantizeUv(point.x, 'point.x'));
    writer.u16(quantizeUv(point.y, 'point.y'));
    writer.u16(quantizePressure(point.p));
    writer.i16(quantizeTilt(point.tx, 'point.tx'));
    writer.i16(quantizeTilt(point.ty, 'point.ty'));
    writer.i16(quantizeTilt(point.tw, 'point.tw'));
    writer.u32(assertUint(point.tick, 'point.tick'));
  }

  return pts.length;
}

function encodeDry(writer: BinaryWriter, event: AquarelleDryEvent): void {
  writer.u32(assertUint(event.tick, 'dry.tick'));
  writer.f64(assertFinite(event.recordedOrder, 'dry.recordedOrder'));
}

function encodePhoto(writer: BinaryWriter, event: AquarellePhotoEvent): void {
  if (typeof event.keyId !== 'string' || event.keyId.length === 0) {
    fail('invalid-value', 'photo.keyId must be a non-empty string');
  }
  if (typeof event.sourceRef !== 'string' || event.sourceRef.length === 0) {
    fail('invalid-value', 'photo.sourceRef must be a non-empty string');
  }
  if (
    typeof event.opacity !== 'number' ||
    !Number.isFinite(event.opacity) ||
    event.opacity < 0 ||
    event.opacity > 1
  ) {
    fail('invalid-value', 'photo.opacity must be a finite number within 0..1');
  }
  if (
    typeof event.projectWidth !== 'number' ||
    !Number.isFinite(event.projectWidth) ||
    event.projectWidth <= 0
  ) {
    fail('invalid-value', 'photo.projectWidth must be a finite positive number');
  }
  if (
    typeof event.reliefDepth !== 'number' ||
    !Number.isFinite(event.reliefDepth) ||
    event.reliefDepth < 0 ||
    event.reliefDepth > 1
  ) {
    fail('invalid-value', 'photo.reliefDepth must be a finite number within 0..1');
  }
  if (typeof event.hue !== 'number' || !Number.isFinite(event.hue) || event.hue < -180 || event.hue > 180) {
    fail('invalid-value', 'photo.hue must be a finite number within -180..180');
  }
  if (typeof event.contrast !== 'number' || !Number.isFinite(event.contrast) || event.contrast < -1 || event.contrast > 1) {
    fail('invalid-value', 'photo.contrast must be a finite number within -1..1');
  }
  if (typeof event.exposure !== 'number' || !Number.isFinite(event.exposure) || event.exposure < -2 || event.exposure > 2) {
    fail('invalid-value', 'photo.exposure must be a finite number within -2..2');
  }
  if (typeof event.saturation !== 'number' || !Number.isFinite(event.saturation) || event.saturation < -1 || event.saturation > 1) {
    fail('invalid-value', 'photo.saturation must be a finite number within -1..1');
  }
  const blendCode = photoBlendCodeFromMode(event.blendMode);
  const transform = event.transform as unknown;
  if (typeof transform !== 'object' || transform === null || Array.isArray(transform)) {
    fail('invalid-value', 'photo.transform must be an object');
  }
  const t = transform as Record<string, unknown>;
  const x = assertFinite(t['x'], 'photo.transform.x');
  const y = assertFinite(t['y'], 'photo.transform.y');
  const scaleX = assertFinite(t['scaleX'], 'photo.transform.scaleX');
  const scaleY = assertFinite(t['scaleY'], 'photo.transform.scaleY');
  const rotation = assertFinite(t['rotation'], 'photo.transform.rotation');
  if (scaleX === 0 || scaleY === 0) {
    fail('invalid-value', 'photo.transform scale must be non-zero');
  }
  writer.u32(assertUint(event.tick, 'photo.tick'));
  writer.f64(assertFinite(event.recordedOrder, 'photo.recordedOrder'));
  writer.u32(assertUint(event.photoId, 'photo.photoId'));
  writer.u32(assertUint(event.playFrame, 'photo.playFrame'));
  writer.string(event.keyId, 'photo.keyId');
  writer.string(event.sourceRef, 'photo.sourceRef');
  writer.f64(x);
  writer.f64(y);
  writer.f64(scaleX);
  writer.f64(scaleY);
  writer.f64(rotation);
  writer.f64(event.opacity);
  writer.f64(event.projectWidth);
  writer.u8(blendCode);
  writer.f64(assertFinite(event.reliefDepth, 'photo.reliefDepth'));
  // 67-UAT-2: the colour grade rides after reliefDepth (v11+); saturation is
  // appended after exposure (v12+).
  writer.f64(assertFinite(event.hue, 'photo.hue'));
  writer.f64(assertFinite(event.contrast, 'photo.contrast'));
  writer.f64(assertFinite(event.exposure, 'photo.exposure'));
  writer.f64(assertFinite(event.saturation, 'photo.saturation'));
}

export function encodeScriptTimelineBinary(
  events: readonly AquarellePayloadEvent[],
): Uint8Array {
  if (!Array.isArray(events)) fail('invalid-value', 'events must be an array');
  if (events.length > 0xffffffff) fail('invalid-count', 'too many events');

  const writer = new BinaryWriter();

  // Fixed header (eventCount / totalPointCount / bodyByteLength patched below).
  for (let index = 0; index < SCRIPT_TIMELINE_BINARY_MAGIC.length; index += 1) {
    writer.u8(SCRIPT_TIMELINE_BINARY_MAGIC.charCodeAt(index));
  }
  writer.u16(SCRIPT_TIMELINE_BINARY_VERSION);
  writer.u16(0); // flags
  writer.u32(0); // eventCount
  writer.u32(0); // totalPointCount
  writer.u32(0); // bodyByteLength
  writer.u32(0); // reserved
  const bodyStart = writer.length;

  let totalPoints = 0;
  for (const event of events) {
    if (isPhotoEvent(event)) {
      writer.u8(3);
      encodePhoto(writer, event);
      continue;
    }
    if (isDryEvent(event)) {
      writer.u8(2);
      encodeDry(writer, event);
      continue;
    }
    writer.u8(1);
    totalPoints += encodeStroke(writer, event);
    if (totalPoints > 0xffffffff) fail('invalid-count', 'too many points');
  }

  const bodyByteLength = writer.length - bodyStart;
  writer.patchU32(8, events.length);
  writer.patchU32(12, totalPoints);
  writer.patchU32(16, bodyByteLength);
  return writer.finish();
}

// ---------------------------------------------------------------------------
// Binary decode
// ---------------------------------------------------------------------------

function decodeOverrideMask(
  reader: BinaryReader,
  what: string,
): Record<string, number> {
  const mask = reader.u8();
  const overrides: Record<string, number> = {};
  for (let index = 0; index < OVERRIDE_KEYS.length; index += 1) {
    if (!(mask & (1 << index))) continue;
    overrides[OVERRIDE_KEYS[index]] = assertFinite(reader.f64(), `${what}.${OVERRIDE_KEYS[index]}`);
  }
  return overrides;
}

function decodePoint(reader: BinaryReader): StudioPoint {
  const x = reader.u16() / UV_MAX;
  const y = reader.u16() / UV_MAX;
  const pRaw = reader.u16();
  // 0 is the live -1 sentinel (quantizePressure). Files written before the
  // sentinel existed stored clamped -1 as 0 too, so their mouse strokes also
  // regain speed-derived pressure on the next restore.
  const p = pRaw === 0 ? -1 : pRaw / UV_MAX;
  const tx = reader.i16() / TILT_SCALE;
  const ty = reader.i16() / TILT_SCALE;
  const tw = reader.i16() / TILT_SCALE;
  const tick = reader.u32();
  return { x, y, p, tx, ty, tw, tick };
}

function decodeVec2(
  reader: BinaryReader,
  what: string,
): { readonly x: number; readonly y: number } {
  return {
    x: assertFinite(reader.f32(), `${what}.x`),
    y: assertFinite(reader.f32(), `${what}.y`),
  };
}

function decodeAnchor(reader: BinaryReader, index: number, colorBlock: boolean): AquarelleAnchor {
  const what = `engine.anchors[${index}]`;
  const x = assertFinite(reader.f32(), `${what}.x`);
  const y = assertFinite(reader.f32(), `${what}.y`);
  const kindCode = reader.u8();
  const kind = VECTOR_KIND_NAMES[kindCode];
  if (kind === undefined) {
    fail('invalid-tag', `unknown anchor kind code ${kindCode}`, reader.offset - 1);
  }
  const handleFlags = reader.u8();
  if ((handleFlags & ~ANCHOR_HANDLE_MASK) !== 0) {
    fail('invalid-value', `${what} has reserved handle flags set`, reader.offset - 1);
  }
  const handleIn =
    (handleFlags & ANCHOR_HANDLE_IN) !== 0 ? decodeVec2(reader, `${what}.in`) : undefined;
  const handleOut =
    (handleFlags & ANCHOR_HANDLE_OUT) !== 0 ? decodeVec2(reader, `${what}.out`) : undefined;
  const hasWidth = reader.presence(`${what}.width`);
  const width = hasWidth ? assertFinite(reader.f32(), `${what}.width`) : undefined;
  // 261111-wd6: the colour block closes the anchor, mirroring the encoder.
  // Verbatim on the wire — never canonicalised here.
  const color =
    colorBlock && reader.presence(`${what}.color`)
      ? reader.string(`${what}.color`)
      : undefined;
  // Optional members are materialised only when their flag carried them, so a
  // projected uniform stroke round-trips without width or colour keys.
  return {
    x,
    y,
    kind,
    ...(handleIn !== undefined ? { in: handleIn } : {}),
    ...(handleOut !== undefined ? { out: handleOut } : {}),
    ...(width !== undefined ? { width } : {}),
    ...(color !== undefined ? { color } : {}),
  };
}

function decodeVectorBlock(reader: BinaryReader): {
  anchors?: readonly AquarelleAnchor[];
  curveMode?: AquarelleCurveMode;
  vectorDrawn?: true;
  smoothRelief?: true;
} {
  const flags = reader.u8();
  if ((flags & ~VECTOR_FLAGS_MASK) !== 0) {
    fail('invalid-value', 'vector block has reserved flags set', reader.offset - 1);
  }
  const result: {
    anchors?: readonly AquarelleAnchor[];
    curveMode?: AquarelleCurveMode;
    vectorDrawn?: true;
    smoothRelief?: true;
  } = {};
  if ((flags & VECTOR_FLAG_ANCHORS) !== 0) {
    const anchorCount = reader.u16();
    if (anchorCount === 0) {
      fail(
        'invalid-count',
        'anchor count must be positive when the anchors flag is set',
        reader.offset - 2,
      );
    }
    // Every anchor costs at least x + y + kind + handleFlags + widthPresent.
    // Rejecting hostile counts before the loop keeps allocation bounded.
    if (anchorCount * MIN_ANCHOR_BYTE_LENGTH > reader.remaining) {
      fail('invalid-count', 'anchor count exceeds the remaining body bytes', reader.offset);
    }
    const anchors: AquarelleAnchor[] = [];
    const colorBlock = (flags & VECTOR_FLAG_ANCHOR_COLOR) !== 0;
    for (let index = 0; index < anchorCount; index += 1) {
      anchors.push(decodeAnchor(reader, index, colorBlock));
    }
    result.anchors = anchors;
  }
  // Legacy optional byte: files written while the removed render mode
  // existed still carry it. Read and discard — no mode is reconstructed.
  if ((flags & VECTOR_FLAG_LEGACY_BYTE) !== 0) {
    reader.u8();
  }
  // 61-30: the curve-mode byte is read LAST, mirroring the encoder. An
  // unmapped code is refused — never defaulted to Bézier.
  if ((flags & VECTOR_FLAG_CURVE_MODE) !== 0) {
    const modeCode = reader.u8();
    const curveMode = VECTOR_CURVE_MODE_NAMES[modeCode];
    if (curveMode === undefined) {
      fail('invalid-value', `unknown curve mode code ${modeCode}`, reader.offset - 1);
    }
    result.curveMode = curveMode;
  }
  // 62-UAT: the drawn marker is the flag bit alone — no byte follows.
  if ((flags & VECTOR_FLAG_DRAWN) !== 0) result.vectorDrawn = true;
  // quick 261128-pfd: the relief-smoothing marker is the flag bit alone too.
  if ((flags & VECTOR_FLAG_SMOOTH_RELIEF) !== 0) result.smoothRelief = true;
  return result;
}

function decodeStroke(reader: BinaryReader, version: number): {
  stroke: StudioStroke<AquarelleStrokePayload>;
  pointCount: number;
} {
  // The top-level mutationId is carried for layout symmetry with the engine
  // block; the engine payload member is the reconstructed source.
  if (reader.presence('stroke.mutationId')) reader.u32();

  const hasPlayFrame = reader.presence('stroke.playFrame');
  const playFrame = hasPlayFrame ? reader.i32() : null;

  const ticks = reader.u32();
  const cuisson = reader.u32();
  const traceSeed = reader.u32();
  const recordedOrder = assertFinite(reader.f64(), 'stroke.recordedOrder');

  const brushId = reader.string('stroke.brushId');

  const hasColor = reader.presence('stroke.color');
  const color = hasColor ? reader.string('stroke.color') : null;

  const toolOverrides = decodeOverrideMask(reader, 'stroke.toolOverrides');

  const toolCode = reader.u8();
  const tool = TOOL_NAMES[toolCode];
  if (tool === undefined) fail('invalid-tag', `unknown tool code ${toolCode}`, reader.offset - 1);

  const hasEngineColor = reader.presence('engine.color');
  const engineColor = hasEngineColor ? reader.string('engine.color') : null;
  const engineBrushId = reader.string('engine.brushId');

  const paramCount = reader.u32();
  // Each param is at least a 2-byte key length plus an 8-byte value.
  if (paramCount * 10 > reader.remaining) {
    fail('invalid-count', 'params count exceeds the remaining body bytes', reader.offset);
  }
  const params: Record<string, number> = {};
  for (let index = 0; index < paramCount; index += 1) {
    const key = reader.string('engine.params key');
    params[key] = assertFinite(reader.f64(), `engine.params.${key}`);
  }

  const engineMask = reader.u8();
  const engineOverrides: Record<string, number> = {};
  for (let index = 0; index < OVERRIDE_KEYS.length; index += 1) {
    if (!(engineMask & (1 << index))) continue;
    engineOverrides[OVERRIDE_KEYS[index]] = assertFinite(
      reader.f64(),
      `engine.toolOverrides.${OVERRIDE_KEYS[index]}`,
    );
  }

  const hasEngineMutationId = reader.presence('engine.mutationId');
  const engineMutationId = hasEngineMutationId ? reader.u32() : undefined;

  const hasDiffusionFrames = reader.presence('engine.diffusionFrames');
  const diffusionFrames = hasDiffusionFrames ? reader.u32() : undefined;

  const timestamp = assertFinite(reader.f64(), 'engine.timestamp');

  const hasEnginePlayFrame = reader.presence('engine.playFrame');
  const enginePlayFrame = hasEnginePlayFrame ? reader.i32() : undefined;

  const vector = decodeVectorBlock(reader);

  // 63-15 (G-63-5): mirror of the encoder. Absence stays absent — the engine
  // rebuild adds the key only when the presence marker carried it, so a
  // textureless stroke never gains a `textureId: undefined` residue.
  const hasTextureId = reader.presence('engine.textureId');
  let textureId: string | undefined;
  if (hasTextureId) {
    textureId = reader.string('engine.textureId');
    if (textureId.length === 0) {
      fail('invalid-string', 'engine.textureId must be a non-empty string', reader.offset);
    }
  }

  // quick 261116-inu: mirror of the encoder. The ONE hundredths→degrees
  // division in the feature; the value re-enters memory as degrees and the
  // rebuild adds the key only when the presence marker carried it. v3 bodies
  // predate the field entirely — no presence byte, no rotation.
  let textureRotation: number | undefined;
  if (version >= 4) {
    const hasTextureRotation = reader.presence('engine.textureRotation');
    if (hasTextureRotation) {
      const hundredths = reader.i16();
      if (
        hundredths < -ROTATION_HUNDREDTHS_MAX ||
        hundredths > ROTATION_HUNDREDTHS_MAX
      ) {
        fail(
          'invalid-value',
          'engine.textureRotation hundredths out of -18000..18000',
          reader.offset,
        );
      }
      // The unit law keeps DEGREES integral in memory. A body whose hundredths
      // are not a whole degree (e.g. 4550) would decode to 45.5, which the
      // encoder then refuses — bricking every later save of that timeline.
      // Refuse it at the boundary instead, as invalid rather than silently
      // rounded.
      if (hundredths % 100 !== 0) {
        fail(
          'invalid-value',
          'engine.textureRotation hundredths must be a whole degree',
          reader.offset,
        );
      }
      textureRotation = hundredths / 100;
    }
  }

  // quick 261130-rvr: mirror of the encoder. v4 bodies predate the field
  // entirely — no presence byte, a visible stroke. Absence stays absent so a
  // visible stroke never gains a `hidden: undefined` residue.
  let hidden = false;
  if (version >= 5) {
    hidden = reader.presence('engine.hidden');
  }

  // quick 261203-h8x: the stroke-anchored tip marker. v5 bodies predate the
  // field — no presence byte, an unmarked stroke. Absence stays absent so a
  // plain stroke never gains a `tipStrokeAnchored: undefined` residue.
  let tipStrokeAnchored = false;
  if (version >= 6) {
    tipStrokeAnchored = reader.presence('engine.tipStrokeAnchored');
  }

  // quick 261213-tpo: the tip offset marker. v6 bodies predate the field —
  // no presence byte, the shipped default 1. Absence stays absent so a
  // plain stroke never gains a `tipOffset: undefined` residue; the value is
  // the u16 slot, so every representable reading is in domain.
  let tipOffset: number | undefined;
  if (version >= 7) {
    const hasTipOffset = reader.presence('engine.tipOffset');
    if (hasTipOffset) {
      tipOffset = reader.u16();
    }
  }

  // pressure-size-rerender (2026-12-21): the per-stroke Pressure size marker.
  // v12 bodies predate the field — no presence byte; absence stays absent so
  // a plain stroke never gains a `solidPressureSize: undefined` residue. The
  // u16 wire widens past SOLID_PRESSURE_SIZE_MAX, so the decoder fails closed
  // on an out-of-domain reading, exactly like the encoder's domain check.
  let solidPressureSize: number | undefined;
  if (version >= 13) {
    const hasSolidPressureSize = reader.presence('engine.solidPressureSize');
    if (hasSolidPressureSize) {
      solidPressureSize = reader.u16();
      if (solidPressureSize > SOLID_PRESSURE_SIZE_MAX) {
        fail(
          'invalid-value',
          `engine.solidPressureSize must be an integer in 0..${SOLID_PRESSURE_SIZE_MAX}`,
          reader.offset,
        );
      }
    }
  }

  // quick 261227-ikj: the colour-stops marker (v14+). v13 bodies predate the
  // field — no presence byte; absence stays absent so a plain stroke never
  // gains a `colorStops: undefined` residue.
  let colorStops: { i: number; color: string }[] | undefined;
  if (version >= 14) {
    const hasColorStops = reader.presence('engine.colorStops');
    if (hasColorStops) {
      const count = reader.u16();
      if (count === 0) {
        fail('invalid-value', 'engine.colorStops must be a non-empty array', reader.offset);
      }
      if (count * 7 > reader.remaining) {
        fail('invalid-count', 'engine.colorStops table exceeds the remaining body bytes', reader.offset);
      }
      colorStops = [];
      let previousStop = -1;
      for (let index = 0; index < count; index += 1) {
        const i = reader.u32();
        const r = reader.u8();
        const g = reader.u8();
        const b = reader.u8();
        if (i <= previousStop) {
          fail('invalid-value', 'engine.colorStops i must be strictly ascending', reader.offset);
        }
        previousStop = i;
        const color = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
        colorStops.push({ i, color });
      }
    }
  }

  // 2026-12-28 UAT round 4: the fluid-reveal marker (v16+). v15 bodies predate
  // the field — no presence byte; absence stays absent so a plain stroke never
  // gains a `photoFluid: undefined` residue.
  let photoFluid = false;
  if (version >= 16) {
    photoFluid = reader.presence('engine.photoFluid');
  }

  // 261229-fu7 / 261229-m9x: the Photo tips pair marker (v17+; v18+ adds the
  // optional rotation/opacity jitter flags byte). v16 bodies predate the
  // field — no presence byte; absence stays absent so a plain stroke never
  // gains a `photoTips: undefined` residue. ONE presence byte covers the
  // present-iff pair. A v17 body has no flags byte and decodes with both
  // optional fields absent.
  let photoTips: AquarellePhotoTips | undefined;
  let tipColors: string[] | undefined;
  if (version >= 17) {
    const present = reader.presence('engine.photoTips');
    if (present) {
      const count = reader.u8();
      const spread = reader.f64();
      const sizeJitter = reader.f64();
      if (
        count < PHOTO_TIPS_COUNT_MIN ||
        count > PHOTO_TIPS_COUNT_MAX ||
        !Number.isFinite(spread) ||
        spread < 0 ||
        spread > 1 ||
        !Number.isFinite(sizeJitter) ||
        sizeJitter < 0 ||
        sizeJitter > 1
      ) {
        fail('invalid-value', 'engine.photoTips out of range', reader.offset);
      }
      let rotationJitter: number | undefined;
      let opacityJitter: number | undefined;
      if (version >= 18) {
        const flags = reader.u8();
        if ((flags & ~3) !== 0) {
          fail('invalid-value', 'engine.photoTips flags carry unknown bits', reader.offset);
        }
        if (flags & 1) rotationJitter = reader.f64();
        if (flags & 2) opacityJitter = reader.f64();
        if (
          (rotationJitter !== undefined &&
            (!Number.isFinite(rotationJitter) || rotationJitter < 0 || rotationJitter > 1)) ||
          (opacityJitter !== undefined &&
            (!Number.isFinite(opacityJitter) || opacityJitter < 0 || opacityJitter > 1))
        ) {
          fail('invalid-value', 'engine.photoTips out of range', reader.offset);
        }
      }
      const colourCount = reader.u16();
      if (colourCount < 1 || colourCount > PHOTO_TIPS_MAX_COLORS) {
        fail('invalid-count', 'engine.tipColors count out of range', reader.offset);
      }
      if (colourCount * 3 > reader.remaining) {
        fail('invalid-count', 'engine.tipColors exceeds the remaining body bytes', reader.offset);
      }
      tipColors = [];
      for (let index = 0; index < colourCount; index += 1) {
        const r = reader.u8();
        const g = reader.u8();
        const b = reader.u8();
        tipColors.push(
          `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`,
        );
      }
      photoTips = {
        count,
        spread,
        sizeJitter,
        ...(rotationJitter !== undefined ? { rotationJitter } : {}),
        ...(opacityJitter !== undefined ? { opacityJitter } : {}),
      };
    }
  }

  const pointCount = reader.u32();
  if (pointCount * POINT_RECORD_BYTE_LENGTH > reader.remaining) {
    fail('invalid-count', 'point count exceeds the remaining body bytes', reader.offset);
  }
  const pts: StudioPoint[] = [];
  for (let index = 0; index < pointCount; index += 1) {
    pts.push(decodePoint(reader));
  }

  const engine: AquarelleStrokePayload = {
    tool,
    color: engineColor,
    params,
    brushId: engineBrushId,
    toolOverrides:
      engineMask === 0
        ? undefined
        : (engineOverrides as unknown as AquarelleStrokePayload['toolOverrides']),
    mutationId: engineMutationId,
    diffusionFrames,
    timestamp,
    playFrame: enginePlayFrame,
    ...(textureId !== undefined ? { textureId } : {}),
    ...(textureRotation !== undefined ? { textureRotation } : {}),
    ...(vector.anchors !== undefined ? { anchors: vector.anchors } : {}),
    ...(vector.curveMode !== undefined ? { curveMode: vector.curveMode } : {}),
    ...(vector.vectorDrawn === true ? { vectorDrawn: true as const } : {}),
    ...(vector.smoothRelief === true ? { smoothRelief: true as const } : {}),
    ...(hidden ? { hidden: true as const } : {}),
    ...(tipStrokeAnchored ? { tipStrokeAnchored: true as const } : {}),
    ...(tipOffset !== undefined ? { tipOffset } : {}),
    ...(solidPressureSize !== undefined ? { solidPressureSize } : {}),
    ...(colorStops !== undefined ? { colorStops } : {}),
    ...(photoFluid ? { photoFluid: true as const } : {}),
    ...(photoTips !== undefined ? { photoTips } : {}),
    ...(tipColors !== undefined ? { tipColors } : {}),
  };

  return {
    stroke: {
      pts,
      ticks,
      cuisson,
      motion: null,
      brushId,
      toolOverrides,
      traceSeed,
      recordedOrder,
      playFrame,
      color,
      engine,
    },
    pointCount,
  };
}

function decodeDry(reader: BinaryReader): AquarelleDryEvent {
  const tick = reader.u32();
  const recordedOrder = assertFinite(reader.f64(), 'dry.recordedOrder');
  return { kind: 'dry', tick, recordedOrder };
}

function decodePhoto(reader: BinaryReader, version: number): AquarellePhotoEvent {
  const tick = reader.u32();
  const recordedOrder = assertFinite(reader.f64(), 'photo.recordedOrder');
  const photoId = reader.u32();
  const playFrame = reader.u32();
  const keyId = reader.string('photo.keyId');
  const sourceRef = reader.string('photo.sourceRef');
  const x = assertFinite(reader.f64(), 'photo.transform.x');
  const y = assertFinite(reader.f64(), 'photo.transform.y');
  const scaleX = assertFinite(reader.f64(), 'photo.transform.scaleX');
  const scaleY = assertFinite(reader.f64(), 'photo.transform.scaleY');
  const rotation = assertFinite(reader.f64(), 'photo.transform.rotation');
  const opacity = assertFinite(reader.f64(), 'photo.opacity');
  const projectWidth = assertFinite(reader.f64(), 'photo.projectWidth');
  const blendMode: AquarellePhotoBlendMode =
    version >= 9 ? photoBlendModeFromCode(reader.u8()) : 'normal';
  const reliefDepth = version >= 10 ? assertFinite(reader.f64(), 'photo.reliefDepth') : 1;
  // 67-UAT-2 colour grade — v11+ only; an older photo decodes as neutral.
  const hue = version >= 11 ? assertFinite(reader.f64(), 'photo.hue') : 0;
  const contrast = version >= 11 ? assertFinite(reader.f64(), 'photo.contrast') : 0;
  const exposure = version >= 11 ? assertFinite(reader.f64(), 'photo.exposure') : 0;
  const saturation = version >= 12 ? assertFinite(reader.f64(), 'photo.saturation') : 0;
  if (keyId.length === 0) {
    fail('invalid-value', 'photo.keyId must be a non-empty string');
  }
  if (sourceRef.length === 0) {
    fail('invalid-value', 'photo.sourceRef must be a non-empty string');
  }
  if (scaleX === 0 || scaleY === 0) {
    fail('invalid-value', 'photo.transform scale must be non-zero');
  }
  if (opacity < 0 || opacity > 1) {
    fail('invalid-value', 'photo.opacity must be within 0..1');
  }
  if (projectWidth <= 0) {
    fail('invalid-value', 'photo.projectWidth must be positive');
  }
  if (reliefDepth < 0 || reliefDepth > 1) {
    fail('invalid-value', 'photo.reliefDepth must be within 0..1');
  }
  if (hue < -180 || hue > 180) {
    fail('invalid-value', 'photo.hue must be within -180..180');
  }
  if (contrast < -1 || contrast > 1) {
    fail('invalid-value', 'photo.contrast must be within -1..1');
  }
  if (exposure < -2 || exposure > 2) {
    fail('invalid-value', 'photo.exposure must be within -2..2');
  }
  if (saturation < -1 || saturation > 1) {
    fail('invalid-value', 'photo.saturation must be within -1..1');
  }
  return {
    kind: 'photo',
    tick,
    recordedOrder,
    photoId,
    playFrame,
    keyId,
    sourceRef,
    transform: { x, y, scaleX, scaleY, rotation },
    opacity,
    projectWidth,
    blendMode,
    reliefDepth,
    hue,
    saturation,
    contrast,
    exposure,
  };
}

export function decodeScriptTimelineBinary(input: Uint8Array): AquarellePayloadEvent[] {
  if (!(input instanceof Uint8Array)) {
    fail('truncated', 'input must be a Uint8Array');
  }
  if (input.byteLength < HEADER_BYTE_LENGTH) {
    fail('truncated', 'buffer is shorter than the 24-byte header', 0);
  }

  for (let index = 0; index < SCRIPT_TIMELINE_BINARY_MAGIC.length; index += 1) {
    if (input[index] !== SCRIPT_TIMELINE_BINARY_MAGIC.charCodeAt(index)) {
      fail('magic-mismatch', 'AQTL magic not found', 0);
    }
  }

  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const version = view.getUint16(4, true);
  if (!SCRIPT_TIMELINE_BINARY_READ_VERSIONS.has(version)) {
    fail('unsupported-version', `unsupported AQTL version ${version}`, 4);
  }
  const flags = view.getUint16(6, true);
  if (flags !== 0) fail('invalid-value', `unsupported flags ${flags}`, 6);

  const eventCount = view.getUint32(8, true);
  const totalPointCount = view.getUint32(12, true);
  const bodyByteLength = view.getUint32(16, true);
  const reserved = view.getUint32(20, true);
  if (reserved !== 0) fail('invalid-value', 'reserved header word must be 0', 20);

  const actualBodyByteLength = input.byteLength - HEADER_BYTE_LENGTH;
  if (bodyByteLength > actualBodyByteLength) {
    fail('invalid-length', 'declared body length exceeds the buffer', 16);
  }
  if (bodyByteLength < actualBodyByteLength) {
    fail(
      'trailing-bytes',
      'buffer is longer than the declared body length',
      HEADER_BYTE_LENGTH + bodyByteLength,
    );
  }

  // Validate counts BEFORE allocating or reading anything.
  if (eventCount > bodyByteLength) {
    fail('invalid-count', 'event count exceeds the body bytes', 8);
  }
  if (totalPointCount * POINT_RECORD_BYTE_LENGTH > bodyByteLength) {
    fail('invalid-count', 'total point count cannot fit in the body', 12);
  }

  const reader = new BinaryReader(input, HEADER_BYTE_LENGTH, HEADER_BYTE_LENGTH + bodyByteLength);
  const events: AquarellePayloadEvent[] = [];
  let summedPointCount = 0;

  for (let index = 0; index < eventCount; index += 1) {
    const kindOffset = reader.offset;
    const kind = reader.u8();
    if (kind === 1) {
      const decoded = decodeStroke(reader, version);
      summedPointCount += decoded.pointCount;
      events.push(decoded.stroke);
      continue;
    }
    if (kind === 2) {
      events.push(decodeDry(reader));
      continue;
    }
    if (kind === 3) {
      events.push(decodePhoto(reader, version));
      continue;
    }
    fail('invalid-tag', `unknown event kind ${kind}`, kindOffset);
  }

  if (!reader.atEnd()) {
    fail('trailing-bytes', 'unread bytes remain inside the declared body', reader.offset);
  }
  if (summedPointCount !== totalPointCount) {
    fail(
      'invalid-count',
      `totalPointCount ${totalPointCount} != summed ${summedPointCount}`,
      12,
    );
  }

  return events;
}

// ---------------------------------------------------------------------------
// JSON baseline
// ---------------------------------------------------------------------------

export function encodeScriptTimelineJson(events: readonly AquarellePayloadEvent[]): Uint8Array {
  let json: string;
  try {
    json = JSON.stringify(events);
  } catch {
    fail('json-invalid', 'timeline is not JSON-serializable');
  }
  if (typeof json !== 'string') fail('json-invalid', 'timeline is not JSON-serializable');
  return UTF8_ENCODER.encode(json);
}

function validateJsonOverrides(value: unknown, what: string): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail('json-invalid', `${what} must be an object`);
  }
  for (const [key, raw] of Object.entries(value)) {
    if (!(OVERRIDE_KEYS as readonly string[]).includes(key)) {
      fail('invalid-tag', `${what} has unknown override key "${key}"`);
    }
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      fail('invalid-value', `${what}.${key} must be a finite number`);
    }
  }
}

function validateJsonEvent(value: unknown): void {
  if (typeof value !== 'object' || value === null) {
    fail('json-invalid', 'every timeline event must be an object');
  }
  const event = value as Record<string, unknown>;

  if (event['kind'] === 'dry') {
    const tick = event['tick'];
    if (typeof tick !== 'number' || !Number.isInteger(tick) || tick < 0) {
      fail('json-invalid', 'dry.tick must be a non-negative integer');
    }
    if (typeof event['recordedOrder'] !== 'number' || !Number.isFinite(event['recordedOrder'])) {
      fail('json-invalid', 'dry.recordedOrder must be finite');
    }
    return;
  }

  if (event['kind'] === 'photo') {
    const tick = event['tick'];
    if (typeof tick !== 'number' || !Number.isInteger(tick) || tick < 0) {
      fail('json-invalid', 'photo.tick must be a non-negative integer');
    }
    if (typeof event['recordedOrder'] !== 'number' || !Number.isFinite(event['recordedOrder'])) {
      fail('json-invalid', 'photo.recordedOrder must be finite');
    }
    for (const field of ['photoId', 'playFrame']) {
      const value = event[field];
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
        fail('json-invalid', `photo.${field} must be a non-negative integer`);
      }
    }
    for (const field of ['keyId', 'sourceRef']) {
      const value = event[field];
      if (typeof value !== 'string' || value.length === 0) {
        fail('json-invalid', `photo.${field} must be a non-empty string`);
      }
    }
    const transform = event['transform'];
    if (typeof transform !== 'object' || transform === null || Array.isArray(transform)) {
      fail('json-invalid', 'photo.transform must be an object');
    }
    const t = transform as Record<string, unknown>;
    for (const field of ['x', 'y', 'rotation']) {
      if (typeof t[field] !== 'number' || !Number.isFinite(t[field])) {
        fail('json-invalid', `photo.transform.${field} must be finite`);
      }
    }
    for (const field of ['scaleX', 'scaleY']) {
      if (typeof t[field] !== 'number' || !Number.isFinite(t[field]) || t[field] === 0) {
        fail('json-invalid', `photo.transform.${field} must be a non-zero finite number`);
      }
    }
    const opacity = event['opacity'];
    if (
      typeof opacity !== 'number' ||
      !Number.isFinite(opacity) ||
      opacity < 0 ||
      opacity > 1
    ) {
      fail('json-invalid', 'photo.opacity must be a finite number within 0..1');
    }
    const projectWidth = event['projectWidth'];
    if (
      typeof projectWidth !== 'number' ||
      !Number.isFinite(projectWidth) ||
      projectWidth <= 0
    ) {
      fail('json-invalid', 'photo.projectWidth must be a finite positive number');
    }
    if (!isPhotoBlendMode(event['blendMode'])) {
      fail('json-invalid', 'photo.blendMode must be one of normal, screen, multiply, overlay, add');
    }
    const reliefDepth = event['reliefDepth'];
    if (
      typeof reliefDepth !== 'number' ||
      !Number.isFinite(reliefDepth) ||
      reliefDepth < 0 ||
      reliefDepth > 1
    ) {
      fail('json-invalid', 'photo.reliefDepth must be a finite number within 0..1');
    }
    const hue = event['hue'];
    if (typeof hue !== 'number' || !Number.isFinite(hue) || hue < -180 || hue > 180) {
      fail('json-invalid', 'photo.hue must be a finite number within -180..180');
    }
    const contrast = event['contrast'];
    if (typeof contrast !== 'number' || !Number.isFinite(contrast) || contrast < -1 || contrast > 1) {
      fail('json-invalid', 'photo.contrast must be a finite number within -1..1');
    }
    const exposure = event['exposure'];
    if (typeof exposure !== 'number' || !Number.isFinite(exposure) || exposure < -2 || exposure > 2) {
      fail('json-invalid', 'photo.exposure must be a finite number within -2..2');
    }
    const saturation = event['saturation'];
    if (typeof saturation !== 'number' || !Number.isFinite(saturation) || saturation < -1 || saturation > 1) {
      fail('json-invalid', 'photo.saturation must be a finite number within -1..1');
    }
    return;
  }

  if (!Array.isArray(event['pts'])) fail('json-invalid', 'stroke.pts must be an array');
  for (const field of ['ticks', 'cuisson', 'traceSeed', 'recordedOrder']) {
    if (typeof event[field] !== 'number' || !Number.isFinite(event[field])) {
      fail('json-invalid', `stroke.${field} must be finite`);
    }
  }
  if (event['motion'] !== null && event['motion'] !== undefined) {
    fail('unsupported-motion', 'motion schedules are not supported by this codec');
  }
  if (typeof event['brushId'] !== 'string') fail('json-invalid', 'stroke.brushId must be a string');
  if (event['color'] !== null && typeof event['color'] !== 'string') {
    fail('json-invalid', 'stroke.color must be a string or null');
  }
  if (event['playFrame'] !== null && !Number.isInteger(event['playFrame'])) {
    fail('json-invalid', 'stroke.playFrame must be an integer or null');
  }
  validateJsonOverrides(event['toolOverrides'], 'stroke.toolOverrides');

  for (const point of event['pts']) {
    if (typeof point !== 'object' || point === null) fail('json-invalid', 'point must be an object');
    const fields = point as Record<string, unknown>;
    for (const field of ['x', 'y', 'p', 'tx', 'ty', 'tw']) {
      if (typeof fields[field] !== 'number' || !Number.isFinite(fields[field])) {
        fail('json-invalid', `point.${field} must be finite`);
      }
    }
    if (typeof fields['tick'] !== 'number' || !Number.isInteger(fields['tick'])) {
      fail('json-invalid', 'point.tick must be an integer');
    }
  }

  const engine = event['engine'];
  if (typeof engine !== 'object' || engine === null || Array.isArray(engine)) {
    fail('json-invalid', 'stroke.engine must be an object');
  }
  const payload = engine as Record<string, unknown>;
  if (
    typeof payload['tool'] !== 'string' ||
    !(TOOL_NAMES as readonly string[]).includes(payload['tool'])
  ) {
    fail('invalid-tag', `unknown tool "${String(payload['tool'])}"`);
  }
  if (payload['color'] !== null && typeof payload['color'] !== 'string') {
    fail('json-invalid', 'engine.color must be a string or null');
  }
  if (typeof payload['brushId'] !== 'string') {
    fail('json-invalid', 'engine.brushId must be a string');
  }
  if (
    typeof payload['params'] !== 'object' ||
    payload['params'] === null ||
    Array.isArray(payload['params'])
  ) {
    fail('json-invalid', 'engine.params must be an object');
  }
  for (const [key, raw] of Object.entries(payload['params'])) {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      fail('json-invalid', `engine.params.${key} must be finite`);
    }
  }
  if (typeof payload['timestamp'] !== 'number' || !Number.isFinite(payload['timestamp'])) {
    fail('json-invalid', 'engine.timestamp must be finite');
  }
  if (payload['toolOverrides'] !== undefined) {
    validateJsonOverrides(payload['toolOverrides'], 'engine.toolOverrides');
  }
  for (const field of ['mutationId', 'diffusionFrames']) {
    const raw = payload[field];
    if (raw !== undefined && (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0)) {
      fail('json-invalid', `engine.${field} must be a non-negative integer`);
    }
  }
  if (
    payload['playFrame'] !== undefined &&
    payload['playFrame'] !== null &&
    !Number.isInteger(payload['playFrame'])
  ) {
    fail('json-invalid', 'engine.playFrame must be an integer');
  }
}

export function decodeScriptTimelineJson(bytes: Uint8Array): AquarellePayloadEvent[] {
  let text: string;
  try {
    text = UTF8_DECODER.decode(bytes);
  } catch {
    fail('json-invalid', 'buffer is not valid UTF-8', 0);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    fail('json-invalid', 'buffer is not valid JSON', 0);
  }
  if (!Array.isArray(parsed)) fail('json-invalid', 'timeline JSON must be an array');

  for (const event of parsed) validateJsonEvent(event);
  return parsed as AquarellePayloadEvent[];
}
