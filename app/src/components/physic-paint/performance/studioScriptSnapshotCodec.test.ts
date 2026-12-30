// ============================================================
//  studioScriptSnapshotCodec.test.ts — the SNAP v5 container
//  (quick 261023-l35; v5 = quick 261027-klx).
//
//  The container carries the AQTL watercolor timeline plus the
//  key-anchor and durable-base sections under one
//  project/layer/track key. v5 is the watercolor-only clean break:
//  retired versions 1-4 raise `snap-v4-retired` and seed nothing.
//  Every corrupt-input case must fail closed with a typed
//  StudioScriptSnapshotCodecError — never a raw RangeError.
// ============================================================

import { describe, expect, it } from 'vitest';
import type {
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarellePhotoTips,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation';
import {
  STUDIO_SCRIPT_SNAPSHOT_MAGIC,
  STUDIO_SCRIPT_SNAPSHOT_VERSION,
  StudioScriptSnapshotCodecError,
  decodeStudioScriptSnapshot,
  encodeStudioScriptSnapshot,
  type StudioScriptSnapshotDecodeResult,
  type StudioScriptSnapshotIdentity,
} from './studioScriptSnapshotCodec';
import { encodeScriptTimelineBinary } from './scriptTimelineCodec';

const IDENTITY: StudioScriptSnapshotIdentity = {
  projectId: 'project-1',
  layerId: 'layer-1',
  trackId: 'track-1',
};

function fixturePoint(index: number): StudioPoint {
  return {
    x: 0.1 + index * 0.05,
    y: 0.2 + index * 0.04,
    p: 0.25 + index * 0.1,
    tx: -10 + index,
    ty: 5 - index,
    tw: index * 2,
    tick: index,
  };
}

const FIXTURE_OVERRIDES = {
  tip: 1.2,
  aspect: 1,
  rotation: 0,
  sizeCurve: 1,
  scatter: 0.5,
  capacity: 1,
  grain: 0.5,
  wetRound: 1,
} as const;

function fixtureStroke(): StudioStroke<AquarelleStrokePayload> {
  return {
    pts: [fixturePoint(0), fixturePoint(1), fixturePoint(2)],
    ticks: 2,
    cuisson: 4,
    motion: null,
    brushId: 'round-soft',
    toolOverrides: FIXTURE_OVERRIDES,
    traceSeed: 4242,
    recordedOrder: 1.5,
    playFrame: 7,
    color: '#112233',
    engine: {
      tool: 'brush',
      color: '#112233',
      params: { size: 12, water: 50 },
      brushId: 'round-soft',
      toolOverrides: FIXTURE_OVERRIDES,
      mutationId: 101,
      diffusionFrames: 4,
      timestamp: 1.5,
      playFrame: 7,
    },
  };
}

function fixtureDry(): AquarelleDryEvent {
  return { kind: 'dry', tick: 9, recordedOrder: 2.5 };
}

function fixtureEvents(): AquarellePayloadEvent[] {
  return [fixtureStroke(), fixtureDry()];
}

function encodeFixture(
  overrides: Partial<{ identity: StudioScriptSnapshotIdentity; events: AquarellePayloadEvent[] }> = {},
): Uint8Array {
  const identity = overrides.identity ?? IDENTITY;
  return encodeStudioScriptSnapshot({
    ...identity,
    watercolorEvents: overrides.events ?? fixtureEvents(),
  });
}

function codeOf(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(StudioScriptSnapshotCodecError);
    return (error as StudioScriptSnapshotCodecError).code;
  }
  throw new Error('expected a StudioScriptSnapshotCodecError');
}

function errorOf(fn: () => unknown): StudioScriptSnapshotCodecError {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(StudioScriptSnapshotCodecError);
    return error as StudioScriptSnapshotCodecError;
  }
  throw new Error('expected a StudioScriptSnapshotCodecError');
}

function withByte(bytes: Uint8Array, index: number, value: number): Uint8Array {
  const copy = bytes.slice();
  copy[index] = value;
  return copy;
}

/** Rewrite only the container version word — enough for a version gate. */
function asVersion(bytes: Uint8Array, version: number): Uint8Array {
  const copy = bytes.slice();
  new DataView(copy.buffer, copy.byteOffset, copy.byteLength).setUint16(4, version, true);
  return copy;
}

/**
 * v5 layout offsets. Header: magic(4) + version(2) + flags(2) +
 * railCleanup(1) = 9, then three u16-prefixed identities.
 */
function sectionsOffset(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 9;
  for (let index = 0; index < 3; index += 1) {
    const length = view.getUint16(offset, true);
    offset += 2 + length;
  }
  return offset;
}

/** Start of the anchor BODY (after its u32 length word). */
function anchorBodyOffset(container: Uint8Array): number {
  const view = new DataView(container.buffer, container.byteOffset, container.byteLength);
  const offset = sectionsOffset(container);
  const watercolorLength = view.getUint32(offset, true);
  return offset + 4 + watercolorLength + 4;
}

/** Start of the durable-base BODY (after its u32 length word). */
function durableBaseBodyOffset(container: Uint8Array): number {
  const view = new DataView(container.buffer, container.byteOffset, container.byteLength);
  const anchorLength = view.getUint32(anchorBodyOffset(container) - 4, true);
  return anchorBodyOffset(container) + anchorLength + 4;
}

function replaceSectionBody(container: Uint8Array, bodyOffset: number, body: Uint8Array): Uint8Array {
  const view = new DataView(container.buffer, container.byteOffset, container.byteLength);
  const oldLength = view.getUint32(bodyOffset - 4, true);
  const head = container.subarray(0, bodyOffset - 4);
  const tail = container.subarray(bodyOffset + oldLength);
  const out = new Uint8Array(head.byteLength + 4 + body.byteLength + tail.byteLength);
  out.set(head, 0);
  new DataView(out.buffer).setUint32(head.byteLength, body.byteLength, true);
  out.set(body, head.byteLength + 4);
  out.set(tail, head.byteLength + 4 + body.byteLength);
  return out;
}

function replaceAnchorBody(container: Uint8Array, anchorBody: Uint8Array): Uint8Array {
  return replaceSectionBody(container, anchorBodyOffset(container), anchorBody);
}

function replaceDurableBaseBody(container: Uint8Array, durableBody: Uint8Array): Uint8Array {
  return replaceSectionBody(container, durableBaseBodyOffset(container), durableBody);
}

function anchorBody(entries: readonly { mutationId: number; keyId: string }[]): Uint8Array {
  const encoder = new TextEncoder();
  const records = entries.map((entry) => ({
    mutationId: entry.mutationId,
    keyId: encoder.encode(entry.keyId),
  }));
  const length = 8 + records.reduce((sum, entry) => sum + 4 + 2 + entry.keyId.byteLength, 0);
  const body = new Uint8Array(length);
  const view = new DataView(body.buffer);
  let offset = 0;
  view.setUint16(offset, 1, true); offset += 2; // anchor version
  view.setUint16(offset, 0, true); offset += 2; // reserved
  view.setUint32(offset, records.length, true); offset += 4;
  for (const record of records) {
    view.setUint32(offset, record.mutationId, true); offset += 4;
    view.setUint16(offset, record.keyId.byteLength, true); offset += 2;
    body.set(record.keyId, offset); offset += record.keyId.byteLength;
  }
  return body;
}

function durableBaseBody(
  entries: readonly { keyId: string; bytes: Uint8Array | null }[],
): Uint8Array {
  const encoder = new TextEncoder();
  const records = entries.map((entry) => ({
    keyId: encoder.encode(entry.keyId),
    bytes: entry.bytes,
  }));
  const length = 8 + records.reduce(
    (sum, record) =>
      sum + 1 + 2 + record.keyId.byteLength + (record.bytes ? 4 + record.bytes.byteLength : 0),
    0,
  );
  const body = new Uint8Array(length);
  const view = new DataView(body.buffer);
  let offset = 0;
  view.setUint16(offset, 1, true); offset += 2; // durable-base version
  view.setUint16(offset, 0, true); offset += 2; // reserved
  view.setUint32(offset, records.length, true); offset += 4;
  for (const record of records) {
    body[offset] = record.bytes ? 1 : 0; offset += 1;
    view.setUint16(offset, record.keyId.byteLength, true); offset += 2;
    body.set(record.keyId, offset); offset += record.keyId.byteLength;
    if (record.bytes) {
      view.setUint32(offset, record.bytes.byteLength, true); offset += 4;
      body.set(record.bytes, offset); offset += record.bytes.byteLength;
    }
  }
  return body;
}

function durableContainer(
  bases: readonly { keyId: string; bytes: Uint8Array | null }[],
): Uint8Array {
  return encodeStudioScriptSnapshot({
    ...IDENTITY,
    watercolorEvents: fixtureEvents(),
    durableBases: bases,
  });
}

describe('studioScriptSnapshotCodec', () => {
  it('round-trips a watercolor stroke and a Dry event by value', () => {
    const bytes = encodeFixture();
    // Magic + version live at the documented offsets.
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe(STUDIO_SCRIPT_SNAPSHOT_MAGIC);
    expect(new DataView(bytes.buffer, bytes.byteOffset).getUint16(4, true)).toBe(
      STUDIO_SCRIPT_SNAPSHOT_VERSION,
    );
    expect(STUDIO_SCRIPT_SNAPSHOT_VERSION).toBe(5);

    const decoded = decodeStudioScriptSnapshot(bytes, IDENTITY);
    expect(decoded.watercolorEvents).toHaveLength(2);

    const stroke = decoded.watercolorEvents[0] as StudioStroke<AquarelleStrokePayload>;
    const dry = decoded.watercolorEvents[1] as AquarelleDryEvent;
    expect(stroke.brushId).toBe('round-soft');
    expect(stroke.toolOverrides).toEqual(FIXTURE_OVERRIDES);
    expect(stroke.engine.toolOverrides).toEqual(FIXTURE_OVERRIDES);
    expect(stroke.playFrame).toBe(7);
    expect(stroke.color).toBe('#112233');
    expect(stroke.engine.tool).toBe('brush');
    expect(stroke.engine.params).toEqual({ size: 12, water: 50 });
    expect(stroke.engine.mutationId).toBe(101);
    expect(stroke.engine.diffusionFrames).toBe(4);
    expect(stroke.cuisson).toBe(4);
    expect(dry).toEqual(fixtureDry());

    // Re-encoding the decoded timeline is byte-stable — the whole container.
    expect(
      encodeStudioScriptSnapshot({ ...IDENTITY, watercolorEvents: decoded.watercolorEvents }),
    ).toEqual(bytes);
  });

  it('round-trips the hidden-stroke marker (261130-rvr) and keeps the container at v5', () => {
    const visible = fixtureStroke();
    const base = fixtureStroke();
    const hidden: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: { ...base.engine, hidden: true },
    };
    const bytes = encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: [visible, hidden],
    });
    // The SNAP contract is unchanged: the marker rides the inner AQTL v5
    // body, never a container-version bump.
    expect(new DataView(bytes.buffer, bytes.byteOffset).getUint16(4, true)).toBe(
      STUDIO_SCRIPT_SNAPSHOT_VERSION,
    );
    expect(STUDIO_SCRIPT_SNAPSHOT_VERSION).toBe(5);

    const decoded = decodeStudioScriptSnapshot(bytes, IDENTITY);
    const decodedVisible = decoded.watercolorEvents[0] as StudioStroke<AquarelleStrokePayload>;
    const decodedHidden = decoded.watercolorEvents[1] as StudioStroke<AquarelleStrokePayload>;
    expect('hidden' in decodedVisible.engine).toBe(false);
    expect(decodedHidden.engine.hidden).toBe(true);

    // Re-encoding the decoded timeline is byte-stable — the whole container.
    expect(
      encodeStudioScriptSnapshot({ ...IDENTITY, watercolorEvents: decoded.watercolorEvents }),
    ).toEqual(bytes);
  });

  it('round-trips the tipOffset marker (261213-tpo) through the embedded AQTL v7 body', () => {
    const plain = fixtureStroke();
    const base = fixtureStroke();
    const stamped: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: { ...base.engine, tipOffset: 0 },
    };
    const tiled: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: { ...base.engine, tipOffset: 4 },
    };
    const bytes = encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: [plain, stamped, tiled],
    });
    // The SNAP contract is unchanged: the marker rides the inner AQTL v7
    // body, never a container-version bump.
    expect(new DataView(bytes.buffer, bytes.byteOffset).getUint16(4, true)).toBe(
      STUDIO_SCRIPT_SNAPSHOT_VERSION,
    );
    expect(STUDIO_SCRIPT_SNAPSHOT_VERSION).toBe(5);

    const decoded = decodeStudioScriptSnapshot(bytes, IDENTITY);
    const decodedPlain = decoded.watercolorEvents[0] as StudioStroke<AquarelleStrokePayload>;
    const decodedStamped = decoded.watercolorEvents[1] as StudioStroke<AquarelleStrokePayload>;
    const decodedTiled = decoded.watercolorEvents[2] as StudioStroke<AquarelleStrokePayload>;
    expect('tipOffset' in decodedPlain.engine).toBe(false);
    expect(decodedStamped.engine.tipOffset).toBe(0);
    expect(decodedTiled.engine.tipOffset).toBe(4);

    // Re-encoding the decoded timeline is byte-stable — the whole container.
    expect(
      encodeStudioScriptSnapshot({ ...IDENTITY, watercolorEvents: decoded.watercolorEvents }),
    ).toEqual(bytes);
  });

  it('round-trips the photoTips + tipColors pair (quick 261230-mz4) and keeps an absent pair absent', () => {
    const bag: AquarellePhotoTips = {
      count: 7,
      spread: 0.25,
      sizeJitter: 0.6,
      rotationJitter: 0.3,
      opacityJitter: 0.8,
    };
    const colors = ['#123456', '#234567', '#345678', '#456789', '#56789a', '#6789ab', '#789abc'];
    const plain = fixtureStroke();
    const base = fixtureStroke();
    const tipped: StudioStroke<AquarelleStrokePayload> = {
      ...base,
      engine: { ...base.engine, photoTips: bag, tipColors: colors },
    };
    const bytes = encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: [plain, tipped],
    });
    expect(new DataView(bytes.buffer, bytes.byteOffset).getUint16(4, true)).toBe(
      STUDIO_SCRIPT_SNAPSHOT_VERSION,
    );

    const decoded = decodeStudioScriptSnapshot(bytes, IDENTITY);
    const decodedPlain = decoded.watercolorEvents[0] as StudioStroke<AquarelleStrokePayload>;
    const decodedTipped = decoded.watercolorEvents[1] as StudioStroke<AquarelleStrokePayload>;
    expect('photoTips' in decodedPlain.engine).toBe(false);
    expect('tipColors' in decodedPlain.engine).toBe(false);
    expect(decodedTipped.engine.photoTips).toEqual(bag);
    expect(decodedTipped.engine.photoTips).not.toBe(bag);
    expect(decodedTipped.engine.tipColors).toEqual(colors);
    expect(decodedTipped.engine.tipColors).not.toBe(colors);

    // Re-encoding the decoded timeline is byte-stable — the whole container.
    expect(
      encodeStudioScriptSnapshot({ ...IDENTITY, watercolorEvents: decoded.watercolorEvents }),
    ).toEqual(bytes);
  });

  it('carries no brush body: the decoded result is exactly the watercolor container', () => {
    const decoded: StudioScriptSnapshotDecodeResult = decodeStudioScriptSnapshot(
      encodeFixture(),
      IDENTITY,
    );
    // The v1-v4 brush section is gone from the type AND the wire: a decode
    // can only ever produce these four members.
    expect(Object.keys(decoded).sort()).toEqual([
      'durableBases',
      'railCleanupDone',
      'watercolorEvents',
      'watercolorKeyAnchors',
    ]);
  });

  it('rejects a magic mismatch with the magic code', () => {
    expect(codeOf(() => decodeStudioScriptSnapshot(withByte(encodeFixture(), 0, 0x58), IDENTITY))).toBe(
      'magic',
    );
  });

  it('round-trips the rail-cleanup marker', () => {
    const notDone = encodeStudioScriptSnapshot({ ...IDENTITY, watercolorEvents: fixtureEvents() });
    expect(decodeStudioScriptSnapshot(notDone, IDENTITY).railCleanupDone).toBe(false);
    const done = encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: fixtureEvents(),
      railCleanupDone: true,
    });
    expect(decodeStudioScriptSnapshot(done, IDENTITY).railCleanupDone).toBe(true);
  });

  it('rejects an unknown container version with the version code', () => {
    expect(codeOf(() => decodeStudioScriptSnapshot(asVersion(encodeFixture(), 0), IDENTITY))).toBe(
      'version',
    );
    expect(codeOf(() => decodeStudioScriptSnapshot(asVersion(encodeFixture(), 6), IDENTITY))).toBe(
      'version',
    );
  });

  it('names the clean break for every retired container version (1-4)', () => {
    // The retired versions carried (or implied) a brush body. They must raise
    // the dedicated code — NOT the generic `version` code — so the controller
    // can show the pinned notice.
    const bytes = encodeFixture();
    for (const version of [1, 2, 3, 4] as const) {
      const error = errorOf(() => decodeStudioScriptSnapshot(asVersion(bytes, version), IDENTITY));
      expect(error.code, `version ${version}`).toBe('snap-v4-retired');
      expect(error.message).toBe('SNAP predates the watercolor-only format');
      expect(error.offset).toBe(4);
    }
  });

  it('rejects a non-zero flags word', () => {
    expect(codeOf(() => decodeStudioScriptSnapshot(withByte(encodeFixture(), 6, 1), IDENTITY))).toBe(
      'flags',
    );
  });

  it('rejects a rail-cleanup byte outside 0/1', () => {
    expect(codeOf(() => decodeStudioScriptSnapshot(withByte(encodeFixture(), 8, 2), IDENTITY))).toBe(
      'flags',
    );
  });

  it('rejects an identity mismatch on any of project, layer or track', () => {
    const bytes = encodeFixture();
    for (const identity of [
      { ...IDENTITY, projectId: 'project-2' },
      { ...IDENTITY, layerId: 'layer-2' },
      { ...IDENTITY, trackId: 'track-2' },
    ]) {
      expect(codeOf(() => decodeStudioScriptSnapshot(bytes, identity))).toBe('identity');
    }
  });

  it('rejects a buffer shorter than the container header as truncated', () => {
    expect(codeOf(() => decodeStudioScriptSnapshot(encodeFixture().subarray(0, 4), IDENTITY))).toBe(
      'truncated',
    );
  });

  it('rejects a section that claims more bytes than remain', () => {
    const bytes = encodeFixture();
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes.subarray(0, bytes.byteLength - 5), IDENTITY))).toBe(
      'length',
    );
  });

  it('rejects trailing bytes after the declared sections', () => {
    const bytes = encodeFixture();
    const padded = new Uint8Array(bytes.byteLength + 1);
    padded.set(bytes);
    expect(codeOf(() => decodeStudioScriptSnapshot(padded, IDENTITY))).toBe('trailing');
  });

  it('tags a corrupt watercolor section instead of leaking a raw RangeError', () => {
    const bytes = encodeFixture();
    // Header is 9 bytes (magic + version + flags + rail-cleanup marker)
    // plus three u16-prefixed identities; corrupt the AQTL magic that starts
    // the watercolor body.
    const watercolorStart = sectionsOffset(bytes) + 4;
    const corrupted = withByte(bytes, watercolorStart, 0x00);
    expect(codeOf(() => decodeStudioScriptSnapshot(corrupted, IDENTITY))).toBe('watercolor');
  });

  it('names a retired AQTL body instead of reporting watercolor corruption (WR-12)', () => {
    // An AQTL body older than the texture format is RETIRED — it must raise
    // its own code with the pinned message, NOT `watercolor`, which tells the
    // user their script is corrupt when the frame pixels are intact. v3 is NOT
    // retired: the codec reads it (see scriptTimelineCodec tests), so only
    // v1/v2 remain retirements.
    const bytes = encodeFixture();
    // The watercolor section's u32 length word sits at `sectionsOffset`; the
    // body starts four bytes later with the AQTL magic, so its u16 version
    // word lands at `sectionsOffset + 8`.
    const versionOffset = sectionsOffset(bytes) + 8;
    const writeVersion = (version: number): Uint8Array => {
      const copy = bytes.slice();
      new DataView(copy.buffer, copy.byteOffset, copy.byteLength).setUint16(
        versionOffset,
        version,
        true,
      );
      return copy;
    };

    const retired = errorOf(() => decodeStudioScriptSnapshot(writeVersion(2), IDENTITY));
    expect(retired.code).toBe('aqtl-retired');
    expect(retired.message).toBe('AQTL body predates the texture format');
    expect(
      codeOf(() => decodeStudioScriptSnapshot(writeVersion(1), IDENTITY)),
      'version 1',
    ).toBe('aqtl-retired');
    // v3 is read, so it must NOT be labelled a retirement. This fixture's body
    // is v5-shaped (it carries the rotation and hidden presence bytes), so
    // relabelling it v3 is genuine corruption, not a retired payload.
    expect(
      codeOf(() => decodeStudioScriptSnapshot(writeVersion(3), IDENTITY)),
      'version 3',
    ).toBe('watercolor');

    // The CURRENT v18 body is not retired: the unpatched fixture decodes
    // normally, and patching it to its own version 18 is a no-op.
    const current = decodeStudioScriptSnapshot(bytes, IDENTITY);
    expect(current.watercolorEvents).toHaveLength(2);
    expect(
      decodeStudioScriptSnapshot(writeVersion(18), IDENTITY).watercolorEvents,
      'version 18',
    ).toHaveLength(2);
    // The v15 predecessor is the photoFluid-less body: v16 appends one
    // photoFluid presence byte per stroke BEFORE pointCount and v17 appends
    // the photoTips pair presence byte right after it, so drop both from the
    // inner body and relabel. v14 shares the same wire layout as v15 (its own
    // change was tool code 5 only).
    const plainInner = encodeScriptTimelineBinary([fixtureStroke()]);
    const sizedStroke = fixtureStroke();
    sizedStroke.engine.solidPressureSize = 200;
    const sizedInner = encodeScriptTimelineBinary([sizedStroke]);
    let solidPresenceAt = 24;
    while (
      solidPresenceAt < plainInner.length
      && plainInner[solidPresenceAt] === sizedInner[solidPresenceAt]
    ) {
      solidPresenceAt += 1;
    }
    expect(solidPresenceAt, 'the v13 solidPressureSize presence byte exists').toBeLessThan(
      plainInner.length,
    );
    // The engine block reads solidPressureSize (solidPresenceAt), then
    // colorStops (+1), photoFluid (+2) and photoTips (+3); the fixture sets no
    // colorStops, no photoFluid and no photoTips, so all presence bytes are 0.
    const innerBody = encodeScriptTimelineBinary(fixtureEvents());
    const photoFluidAt = solidPresenceAt + 2;
    const dropBytes = (source: Uint8Array, at: number, count: number, version: number): Uint8Array => {
      const body = new Uint8Array(source.byteLength - count);
      body.set(source.subarray(0, at));
      body.set(source.subarray(at + count), at);
      const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
      view.setUint32(16, body.byteLength - 24, true);
      view.setUint16(4, version, true);
      return body;
    };
    const watercolorBodyOffset = sectionsOffset(bytes) + 4;
    // v15 and the same-layout v14: drop the photoFluid and photoTips presence
    // bytes together.
    for (const version of [14, 15]) {
      const body = dropBytes(innerBody, photoFluidAt, 2, version);
      expect(
        decodeStudioScriptSnapshot(replaceSectionBody(bytes, watercolorBodyOffset, body), IDENTITY)
          .watercolorEvents,
        `version ${version}`,
      ).toHaveLength(2);
    }
    // v7..v12 are still read (the older readable predecessors — the fixture
    // has no photo events). Their stroke bodies predate the v13
    // solidPressureSize presence byte, the v14 colorStops presence byte, the
    // v16 photoFluid presence byte AND the v17 photoTips pair presence byte,
    // so drop all four from the inner AQTL body before relabelling it.
    for (const version of [7, 8, 9, 10, 11, 12]) {
      const body = dropBytes(innerBody, solidPresenceAt, 4, version);
      expect(
        decodeStudioScriptSnapshot(replaceSectionBody(bytes, watercolorBodyOffset, body), IDENTITY)
          .watercolorEvents,
        `version ${version}`,
      ).toHaveLength(2);
    }
    // A genuine v13 body (the v14 colorStops, v16 photoFluid and v17 photoTips
    // presence bytes dropped) is still read.
    {
      const v13Body = dropBytes(innerBody, solidPresenceAt + 1, 3, 13);
      expect(
        decodeStudioScriptSnapshot(replaceSectionBody(bytes, watercolorBodyOffset, v13Body), IDENTITY)
          .watercolorEvents,
        'version 13',
      ).toHaveLength(2);
    }

    // WR-01: retirement is versions 1 and 2 ONLY. The inner codec raises
    // `unsupported-version` for every version it does not read (v1, v2 and
    // anything above v18), so a wholesale mapping would mislabel a future body,
    // a pre-format body and a bit-flipped version word as a deliberate
    // retirement — and "predates the texture format" is factually backwards for
    // a v18 body, while "the frame pixels are unchanged" steers the user away
    // from genuine corruption.
    expect(codeOf(() => decodeStudioScriptSnapshot(writeVersion(0), IDENTITY))).toBe('watercolor');
    // Reading the v18 body as an older READABLE version is corruption, not a
    // retirement: v5/v6 stop before the v7 tipOffset marker, v12 stops before
    // the v13 solidPressureSize marker, and v13 stops before the v14
    // colorStops marker, so each misreads the point header.
    expect(codeOf(() => decodeStudioScriptSnapshot(writeVersion(5), IDENTITY))).toBe('watercolor');
    expect(codeOf(() => decodeStudioScriptSnapshot(writeVersion(6), IDENTITY))).toBe('watercolor');
    expect(codeOf(() => decodeStudioScriptSnapshot(writeVersion(12), IDENTITY))).toBe('watercolor');
    expect(codeOf(() => decodeStudioScriptSnapshot(writeVersion(13), IDENTITY))).toBe('watercolor');
    expect(codeOf(() => decodeStudioScriptSnapshot(writeVersion(19), IDENTITY))).toBe('watercolor');

    // A genuinely corrupt body keeps the watercolor tag, and the container
    // retirement stays distinct from the body retirement.
    expect(
      codeOf(() => decodeStudioScriptSnapshot(withByte(bytes, sectionsOffset(bytes) + 4, 0x00), IDENTITY)),
    ).toBe('watercolor');
    expect(codeOf(() => decodeStudioScriptSnapshot(asVersion(bytes, 4), IDENTITY))).toBe(
      'snap-v4-retired',
    );
  });
});

// ------------------------------------------------------------
//  261027 UAT round 2 — the watercolor key-anchor section.
//  AQTL events carry no key identity, so SNAP v5 binds every
//  stroke mutationId to the physical KEY it was captured on.
//  Without it a deleted key's strokes re-seed into the key that
//  later arrives at the same frame number.
// ------------------------------------------------------------

describe('studioScriptSnapshotCodec — watercolor key anchors (261027)', () => {
  function anchoredContainer(
    anchors: readonly { mutationId: number; keyId: string }[],
  ): Uint8Array {
    return encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: fixtureEvents(),
      watercolorKeyAnchors: anchors,
    });
  }

  it('round-trips the anchors and stays byte-stable', () => {
    const anchors = [
      { mutationId: 101, keyId: 'key-101' },
      { mutationId: 202, keyId: 'key with spaces/é' },
    ];
    const bytes = anchoredContainer(anchors);
    const decoded = decodeStudioScriptSnapshot(bytes, IDENTITY);

    expect(decoded.watercolorKeyAnchors).toEqual(anchors);
    expect(
      encodeStudioScriptSnapshot({
        ...IDENTITY,
        watercolorEvents: decoded.watercolorEvents,
        watercolorKeyAnchors: decoded.watercolorKeyAnchors,
      }),
    ).toEqual(bytes);
  });

  it('decodes an empty anchor section as unanchored', () => {
    const decoded = decodeStudioScriptSnapshot(encodeFixture(), IDENTITY);
    expect(decoded.watercolorEvents).toHaveLength(2);
    expect(decoded.watercolorKeyAnchors).toEqual([]);
  });

  it('refuses two anchors for the same stroke', () => {
    const bytes = replaceAnchorBody(
      anchoredContainer([]),
      anchorBody([
        { mutationId: 7, keyId: 'key-a' },
        { mutationId: 7, keyId: 'key-b' },
      ]),
    );
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('anchor');
  });

  it('refuses an empty anchor key id', () => {
    const bytes = replaceAnchorBody(
      anchoredContainer([]),
      anchorBody([{ mutationId: 7, keyId: '' }]),
    );
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('anchor');
  });

  it('refuses an over-declared anchor count before allocating', () => {
    const body = anchorBody([]);
    new DataView(body.buffer, body.byteOffset, body.byteLength).setUint32(4, 0xffffff, true);
    expect(
      codeOf(() => decodeStudioScriptSnapshot(
        replaceAnchorBody(anchoredContainer([]), body),
        IDENTITY,
      )),
    ).toBe('count');
  });

  it('refuses trailing bytes inside the anchor section', () => {
    const body = anchorBody([{ mutationId: 7, keyId: 'key-a' }]);
    const padded = new Uint8Array(body.byteLength + 1);
    padded.set(body);
    const bytes = replaceAnchorBody(anchoredContainer([]), padded);
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('trailing');
  });
});

// ------------------------------------------------------------
//  261027 UAT round 4 — the durable-base section.
//
//  A scripted aquarelle key is a multiply composite over its
//  PRE-SCRIPT base. Move after a Studio reopen needs that base
//  again, but the key record holds the flattened composite, not
//  the base. SNAP persists the per-key base (bytes = known base,
//  null = known-empty) so a restore can seed the launch map
//  without ever reconstructing it from the committed sheet.
// ------------------------------------------------------------

describe('studioScriptSnapshotCodec — durable bases (261027 UAT round 4)', () => {
  const BASE_BYTES = Uint8Array.of(1, 2, 3, 4);

  it('round-trips durable base bytes and known-empty entries, byte-stable', () => {
    const bytes = durableContainer([
      { keyId: 'key-b', bytes: BASE_BYTES },
      { keyId: 'key-a', bytes: null },
    ]);
    const decoded = decodeStudioScriptSnapshot(bytes, IDENTITY);
    // Sorted by keyId on write so the file is deterministic.
    expect(decoded.durableBases).toEqual([
      { keyId: 'key-a', bytes: null },
      { keyId: 'key-b', bytes: BASE_BYTES },
    ]);
    expect(
      encodeStudioScriptSnapshot({
        ...IDENTITY,
        watercolorEvents: decoded.watercolorEvents,
        durableBases: decoded.durableBases,
      }),
    ).toEqual(bytes);
  });

  it('k03i: a version-1 byte base is PROVISIONAL — dropped on decode, empty kept', () => {
    // v1 was written by k03c–k03h, whose inversion could forge a "base" out of
    // the script's own wash fringe. Those bytes must never be trusted again;
    // the known-empty marker stays sound.
    const v1Body = durableBaseBody([
      { keyId: 'key-empty', bytes: null },
      { keyId: 'key-forged', bytes: BASE_BYTES },
    ]);
    const bytes = replaceDurableBaseBody(durableContainer([]), v1Body);
    const decoded = decodeStudioScriptSnapshot(bytes, IDENTITY);
    expect(decoded.durableBases).toEqual([{ keyId: 'key-empty', bytes: null }]);
    expect(decoded.watercolorEvents).toHaveLength(2);
  });

  it('sorts durable bases by key id regardless of input order', () => {
    const forward = durableContainer([
      { keyId: 'key-a', bytes: null },
      { keyId: 'key-b', bytes: BASE_BYTES },
    ]);
    const reversed = durableContainer([
      { keyId: 'key-b', bytes: BASE_BYTES },
      { keyId: 'key-a', bytes: null },
    ]);
    expect(reversed).toEqual(forward);
  });

  it('returns durable base bytes as copies, not views into the source buffer', () => {
    const container = durableContainer([{ keyId: 'key-a', bytes: BASE_BYTES }]);
    const decoded = decodeStudioScriptSnapshot(container, IDENTITY);
    container.fill(0, 40);
    expect(decoded.durableBases[0]!.bytes).toEqual(BASE_BYTES);
  });

  it('decodes an empty durable-base section as carrying no bases', () => {
    const decoded = decodeStudioScriptSnapshot(encodeFixture(), IDENTITY);
    expect(decoded.durableBases).toEqual([]);
  });

  it('refuses two durable bases for the same key', () => {
    const bytes = replaceDurableBaseBody(
      durableContainer([]),
      durableBaseBody([
        { keyId: 'key-a', bytes: BASE_BYTES },
        { keyId: 'key-a', bytes: null },
      ]),
    );
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('durableBase');
  });

  it('refuses an empty durable-base key id', () => {
    const bytes = replaceDurableBaseBody(
      durableContainer([]),
      durableBaseBody([{ keyId: '', bytes: BASE_BYTES }]),
    );
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('durableBase');
  });

  it('refuses a durable base entry with zero bytes', () => {
    const bytes = replaceDurableBaseBody(
      durableContainer([]),
      durableBaseBody([{ keyId: 'key-a', bytes: new Uint8Array(0) }]),
    );
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('durableBase');
  });

  it('refuses an unknown durable-base state byte', () => {
    const body = durableBaseBody([{ keyId: 'key-a', bytes: null }]);
    body[8] = 2; // first record state (8-byte header)
    const bytes = replaceDurableBaseBody(durableContainer([]), body);
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('durableBase');
  });

  it('refuses an over-declared durable-base count before allocating', () => {
    const body = durableBaseBody([]);
    new DataView(body.buffer, body.byteOffset, body.byteLength).setUint32(4, 0xffffff, true);
    const bytes = replaceDurableBaseBody(durableContainer([]), body);
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('count');
  });

  it('refuses trailing bytes inside the durable-base section', () => {
    const body = durableBaseBody([{ keyId: 'key-a', bytes: null }]);
    const padded = new Uint8Array(body.byteLength + 1);
    padded.set(body);
    const bytes = replaceDurableBaseBody(durableContainer([]), padded);
    expect(codeOf(() => decodeStudioScriptSnapshot(bytes, IDENTITY))).toBe('trailing');
  });

  it('refuses a duplicate, empty or zero-byte entry at encode time', () => {
    expect(codeOf(() => encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: [],
      durableBases: [
        { keyId: 'key-a', bytes: null },
        { keyId: 'key-a', bytes: null },
      ],
    }))).toBe('durableBase');
    expect(codeOf(() => encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: [],
      durableBases: [{ keyId: '', bytes: null }],
    }))).toBe('durableBase');
    expect(codeOf(() => encodeStudioScriptSnapshot({
      ...IDENTITY,
      watercolorEvents: [],
      durableBases: [{ keyId: 'key-a', bytes: new Uint8Array(0) }],
    }))).toBe('durableBase');
  });
});
