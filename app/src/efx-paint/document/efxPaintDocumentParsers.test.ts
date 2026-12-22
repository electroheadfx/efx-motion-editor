import { describe, expect, it } from 'vitest';
import { DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import { createEfxPaintDocument } from './efxPaintDocument';
import { parseEfxPaintDocument } from './efxPaintDocumentParsers';
import { buildEfxPaintDocumentRevision } from './efxPaintDocumentRevision';
import {
  buildPhysicPaintRotoPhysicalRevision,
  buildPhysicPaintRotoProjectEquality,
  parsePhysicPaintRotoPhysicalDocument,
} from '../../components/physic-paint/roto/physicsPaintRotoPhysicalModel';
import { testWebpBytes } from '../../testUtils/testWebpBytes';
import { bytesToBase64 } from '../../lib/webpBytes';

interface MutablePhotoReferenceTrack {
  id: string;
  sourceFrameRefs: string[];
  revision: number;
  visibleInStudio: boolean;
  opacity: number;
  transform: { x: number; y: number; scaleX: number; scaleY: number; rotation: number };
  transformLocked: boolean;
  blendMode?: string;
  reliefDepth?: number;
  [key: string]: unknown;
}

function validPhotoReferenceTrack(): MutablePhotoReferenceTrack {
  return {
    id: 'photo-track-1',
    sourceFrameRefs: ['shot_1', 'shot_2'],
    revision: 0,
    visibleInStudio: true,
    opacity: 0.5,
    transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
    transformLocked: true,
    blendMode: 'normal',
    reliefDepth: 1,
    hue: 0,
    saturation: 0,
    contrast: 0,
    exposure: 0,
  };
}

function documentWithPhotoReference(
  track: MutablePhotoReferenceTrack = validPhotoReferenceTrack(),
): Record<string, unknown> {
  const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc'))) as Record<string, unknown>;
  document.photoReference = track;
  return document;
}

describe('PhotoReferenceTrack round-trip, encoder, and fail-closed parse', () => {
  it('round-trips a valid PhotoReferenceTrack through serialize/parse (REF-05)', () => {
    const document = documentWithPhotoReference();
    const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(document)));
    expect(parsed).toEqual(document);
  });

  it('opacity does not change the canonical revision (D-12)', () => {
    const base = documentWithPhotoReference();

    const opacity05 = JSON.parse(JSON.stringify(base));
    opacity05.photoReference.opacity = 0.5;
    const opacity08 = JSON.parse(JSON.stringify(base));
    opacity08.photoReference.opacity = 0.8;
    expect(buildEfxPaintDocumentRevision(opacity08)).toBe(
      buildEfxPaintDocumentRevision(opacity05),
    );
  });

  it('throws fail-closed on missing sourceFrameRefs and negative revision (ASVS V5)', () => {
    const missingRefs = documentWithPhotoReference();
    const { sourceFrameRefs: _omitRefs, ...trackWithoutRefs } = missingRefs.photoReference as MutablePhotoReferenceTrack;
    missingRefs.photoReference = trackWithoutRefs;
    expect(() => parseEfxPaintDocument(missingRefs)).toThrow(/sourceFrameRefs/);

    expect(() =>
      parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), revision: -1 })),
    ).toThrow(/revision/);
  });
});

describe('PhotoReferenceTrack edge cases', () => {
  it('round-trips boundary opacity and rejects out-of-range/non-finite/non-number (D-12)', () => {
    for (const opacity of [0, 1]) {
      const document = documentWithPhotoReference({ ...validPhotoReferenceTrack(), opacity });
      const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(document)));
      expect(parsed.photoReference?.opacity).toBe(opacity);
    }
    for (const opacity of [-0.1, 1.1]) {
      expect(() =>
        parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), opacity })),
      ).toThrow(/opacity/);
    }
    for (const opacity of [NaN, Infinity]) {
      const document = documentWithPhotoReference();
      (document.photoReference as Record<string, unknown>).opacity = opacity;
      expect(() => parseEfxPaintDocument(document)).toThrow(/opacity/);
    }
    const nonNumber = documentWithPhotoReference();
    (nonNumber.photoReference as Record<string, unknown>).opacity = '0.5';
    expect(() => parseEfxPaintDocument(nonNumber)).toThrow(/opacity/);
  });

  it('round-trips negative scale and rotation, rejects missing rotation and non-finite x (D-13)', () => {
    const document = documentWithPhotoReference({
      ...validPhotoReferenceTrack(),
      transform: { x: 10, y: -5, scaleX: -1, scaleY: 2, rotation: 45 },
    });
    const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(document)));
    expect(parsed.photoReference?.transform).toEqual({ x: 10, y: -5, scaleX: -1, scaleY: 2, rotation: 45 });

    const missingRotation = documentWithPhotoReference();
    (missingRotation.photoReference as Record<string, unknown>).transform = { x: 0, y: 0, scaleX: 1, scaleY: 1 };
    expect(() => parseEfxPaintDocument(missingRotation)).toThrow(/transform/);

    const nonFiniteX = documentWithPhotoReference();
    (nonFiniteX.photoReference as Record<string, unknown>).transform = { x: Infinity, y: 0, scaleX: 1, scaleY: 1, rotation: 0 };
    expect(() => parseEfxPaintDocument(nonFiniteX)).toThrow(/transform/);
  });

  it('revision is stable under field reordering; null photoReference parses to null (D-07)', () => {
    const document = documentWithPhotoReference();
    const canonical = buildEfxPaintDocumentRevision(document);

    const reordered = JSON.parse(JSON.stringify(document));
    const track = reordered.photoReference;
    reordered.photoReference = {
      transformLocked: track.transformLocked,
      transform: track.transform,
      opacity: track.opacity,
      visibleInStudio: track.visibleInStudio,
      revision: track.revision,
      sourceFrameRefs: track.sourceFrameRefs,
      id: track.id,
      blendMode: track.blendMode,
      reliefDepth: track.reliefDepth,
    };
    expect(buildEfxPaintDocumentRevision(reordered)).toBe(canonical);

    const nullDoc = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc')));
    expect(parseEfxPaintDocument(nullDoc).photoReference).toBeNull();
    expect(buildEfxPaintDocumentRevision(nullDoc)).toBe(
      buildEfxPaintDocumentRevision(JSON.parse(JSON.stringify(nullDoc))),
    );
  });

  it('defaults a missing blendMode to normal (legacy document JSON)', () => {
    const legacy = validPhotoReferenceTrack();
    delete legacy.blendMode;
    const parsed = parseEfxPaintDocument(documentWithPhotoReference(legacy));
    expect(parsed.photoReference?.blendMode).toBe('normal');
  });

  it('parses each valid blendMode through (normal/screen/multiply/overlay/add)', () => {
    for (const blendMode of ['normal', 'screen', 'multiply', 'overlay', 'add']) {
      const parsed = parseEfxPaintDocument(
        documentWithPhotoReference({ ...validPhotoReferenceTrack(), blendMode }),
      );
      expect(parsed.photoReference?.blendMode).toBe(blendMode);
    }
  });

  it('rejects an invalid blendMode with the exact message', () => {
    expect(() =>
      parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), blendMode: 'difference' })),
    ).toThrow('PhotoReferenceTrack: blendMode must be one of normal, screen, multiply, overlay, add.');
  });

  it('lists blendMode among the expected keys in the unknown-members error', () => {
    const legacy = { ...validPhotoReferenceTrack(), mode: 'reference-only' };
    expect(() => parseEfxPaintDocument(documentWithPhotoReference(legacy))).toThrow(
      'PhotoReferenceTrack: unknown members; expected exactly id, sourceFrameRefs, revision, visibleInStudio, opacity, transform, transformLocked, blendMode, reliefDepth, hue, saturation, contrast, exposure.',
    );
  });

  it('defaults a missing reliefDepth to 1 (legacy document JSON)', () => {
    const legacy = validPhotoReferenceTrack();
    delete legacy.reliefDepth;
    const parsed = parseEfxPaintDocument(documentWithPhotoReference(legacy));
    expect(parsed.photoReference?.reliefDepth).toBe(1);
  });

  it('parses valid reliefDepth values 0 / 0.5 / 1 through', () => {
    for (const reliefDepth of [0, 0.5, 1]) {
      const parsed = parseEfxPaintDocument(
        documentWithPhotoReference({ ...validPhotoReferenceTrack(), reliefDepth }),
      );
      expect(parsed.photoReference?.reliefDepth).toBe(reliefDepth);
    }
  });

  it('rejects an invalid reliefDepth with the exact message', () => {
    for (const reliefDepth of [-0.1, 1.1]) {
      expect(() =>
        parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), reliefDepth })),
      ).toThrow('PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.');
    }
    const nan = documentWithPhotoReference();
    (nan.photoReference as Record<string, unknown>).reliefDepth = NaN;
    expect(() => parseEfxPaintDocument(nan)).toThrow(
      'PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.',
    );
  });

  it('defaults a missing colour grade to the neutral 0 (legacy document JSON, 67-UAT-2)', () => {
    const legacy = validPhotoReferenceTrack();
    delete legacy.hue;
    delete legacy.saturation;
    delete legacy.contrast;
    delete legacy.exposure;
    const parsed = parseEfxPaintDocument(documentWithPhotoReference(legacy));
    expect(parsed.photoReference?.hue).toBe(0);
    expect(parsed.photoReference?.saturation).toBe(0);
    expect(parsed.photoReference?.contrast).toBe(0);
    expect(parsed.photoReference?.exposure).toBe(0);
  });

  it('parses valid colour-grade values through and rejects out-of-range ones (67-UAT-2)', () => {
    const parsed = parseEfxPaintDocument(
      documentWithPhotoReference({ ...validPhotoReferenceTrack(), hue: -30, saturation: -0.4, contrast: 0.25, exposure: 0.5 }),
    );
    expect(parsed.photoReference?.hue).toBe(-30);
    expect(parsed.photoReference?.saturation).toBe(-0.4);
    expect(parsed.photoReference?.contrast).toBe(0.25);
    expect(parsed.photoReference?.exposure).toBe(0.5);
    expect(() =>
      parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), hue: 181 })),
    ).toThrow('PhotoReferenceTrack: hue must be a finite number between -180 and 180.');
    expect(() =>
      parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), saturation: 1.5 })),
    ).toThrow('PhotoReferenceTrack: saturation must be a finite number between -1 and 1.');
    expect(() =>
      parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), contrast: 1.5 })),
    ).toThrow('PhotoReferenceTrack: contrast must be a finite number between -1 and 1.');
    expect(() =>
      parseEfxPaintDocument(documentWithPhotoReference({ ...validPhotoReferenceTrack(), exposure: -2.5 })),
    ).toThrow('PhotoReferenceTrack: exposure must be a finite number between -2 and 2.');
  });
});

// ---------------------------------------------------------------------------
// 52.2-02 Task 2 (D-06, D-07, Law 1): the persisted-shape parse mode.
//
// The on-disk door selects 'reference-only', so a persisted real-key-shaped
// record — a real key OR a group override, they share one record type and one
// parser — can only exist with a validated `frames/<layerId>/<keyId>.webp`
// media reference. The runtime default is unchanged: a bytes-carrying record,
// the shape every pre-save runtime record still is, keeps parsing.
// ---------------------------------------------------------------------------

const MEDIA_DIGEST_A = 'a'.repeat(64);
const MEDIA_DIGEST_B = 'b'.repeat(64);
const FRAME_MEDIA = Object.freeze({
  relativePath: 'frames/L1/K1.webp',
  digest: MEDIA_DIGEST_A,
  width: 10,
  height: 10,
});

function mediaRealKey(keyId: string, appFrame: number, media: unknown = FRAME_MEDIA) {
  return { kind: 'real-key' as const, keyId, appFrame, payload: { frameIndex: 0, appFrame, media } };
}

function bytesRealKey(keyId: string, appFrame: number) {
  return {
    kind: 'real-key' as const,
    keyId,
    appFrame,
    payload: { frameIndex: 0, appFrame, bytes: testWebpBytes(`persisted-${keyId}`), width: 10, height: 10 },
  };
}

function physicalDocument(realKeyRecords: readonly unknown[], groupOverrideRecords?: readonly unknown[]) {
  const interpolation = { enabled: false, mode: 'duplicate' as const };
  const revision = (() => {
    try {
      return buildPhysicPaintRotoPhysicalRevision(
        realKeyRecords,
        interpolation,
        [],
        [],
        groupOverrideRecords ?? [],
      );
    } catch {
      return 'invalid-fixture-revision';
    }
  })();
  return {
    capacity: 600,
    realKeyRecords,
    ...(groupOverrideRecords !== undefined ? { groupOverrideRecords } : {}),
    interpolation,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: 0,
    revision,
    incomingInterpolationBreakKeyIds: [],
  };
}

/** A finite Group whose single frame override is owned by `ovr1` at frame 5. */
function groupClip() {
  return {
    loopId: 'group-1',
    placementStart: 0,
    sourceKeyIds: ['src1'],
    repeat: 1 as number | 'infinity',
    mode: 'progressive' as const,
    syncState: 'synchronized' as const,
    provenanceState: 'attached' as const,
    phaseOrigin: 0,
    originalEndExclusive: 10,
    visibleRanges: [{ start: 0, endExclusive: 10 }],
    frameOverrides: [{ appFrame: 5, keyId: 'ovr1' }],
  };
}

function groupOverrideDocument(groupOverrideRecords: readonly unknown[]) {
  // The ordinary real keys of a PERSISTED document carry media references too,
  // so the only shape under test in the group-override cases is the override.
  const realKeyRecords = [mediaRealKey('src1', 0)];
  const loopClips = [groupClip()];
  const interpolation = { enabled: false, mode: 'duplicate' as const };
  const revision = (() => {
    try {
      return buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, loopClips, [], groupOverrideRecords);
    } catch {
      return 'invalid-fixture-revision';
    }
  })();
  return {
    capacity: 600,
    realKeyRecords,
    groupOverrideRecords,
    interpolation,
    scriptMotion: { deformation: 0, position: 0 },
    background: null,
    selectedKeyId: null,
    cursorAppFrame: 0,
    revision,
    loopClips,
    incomingInterpolationBreakKeyIds: [],
  };
}

function documentWithTrackRoto(rotoPhysical: unknown): Record<string, unknown> {
  const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc'))) as Record<string, unknown> & {
    tracks: Record<string, unknown>[];
  };
  document.tracks[0].rotoPhysical = rotoPhysical;
  return document;
}

describe('persisted-shape parse mode: media references (52.2-02, D-02 / D-07)', () => {
  it('accepts a real-key record carrying a validated media reference and fabricates no bytes', () => {
    const parsed = parsePhysicPaintRotoPhysicalDocument(
      physicalDocument([mediaRealKey('k1', 0)]),
      'reference-only',
    );
    expect(parsed.realKeyRecords).toHaveLength(1);
    expect(parsed.realKeyRecords[0].payload.media).toEqual(FRAME_MEDIA);
    expect(parsed.realKeyRecords[0].payload).not.toHaveProperty('bytes');
  });

  it('keeps width/height optional on a media reference and requires positive integers when present', () => {
    const referenceOnly = { relativePath: FRAME_MEDIA.relativePath, digest: MEDIA_DIGEST_A };
    expect(() =>
      parsePhysicPaintRotoPhysicalDocument(physicalDocument([mediaRealKey('k1', 0, referenceOnly)]), 'reference-only'),
    ).not.toThrow();
    for (const dimensions of [{ width: 0, height: 10 }, { width: 10, height: -1 }, { width: 2.5, height: 10 }]) {
      expect(() =>
        parsePhysicPaintRotoPhysicalDocument(
          physicalDocument([mediaRealKey('k1', 0, { ...FRAME_MEDIA, ...dimensions })]),
          'reference-only',
        ),
      ).toThrow();
    }
  });

  const REJECTED_MEDIA_REFERENCES: ReadonlyArray<readonly [string, unknown]> = [
    ['a traversal-shaped relativePath', { ...FRAME_MEDIA, sourcePath: '../escape.webp' }],
    ['an absolute relativePath', { ...FRAME_MEDIA, sourcePath: '/abs/escape.webp' }],
    ['a relativePath outside the frames tree', { ...FRAME_MEDIA, relativePath: 'images/a.webp' }],
    ['a digest that is not 64 hex characters', { ...FRAME_MEDIA, digest: 'deadbeef' }],
    ['an upper-case digest', { ...FRAME_MEDIA, digest: MEDIA_DIGEST_A.toUpperCase() }],
    ['an unknown media member', { ...FRAME_MEDIA, encoding: 'webp' }],
    ['a missing digest', { relativePath: FRAME_MEDIA.relativePath }],
    ['a non-record reference', 'frames/L1/K1.webp'],
  ];

  it.each(REJECTED_MEDIA_REFERENCES)('refuses %s in persisted mode', (_label, media) => {
    expect(() =>
      parsePhysicPaintRotoPhysicalDocument(physicalDocument([mediaRealKey('k1', 0, media)]), 'reference-only'),
    ).toThrow();
  });

  it('refuses a record carrying an inline raster payload (Law 1)', () => {
    const document = physicalDocument([bytesRealKey('k1', 0)]);
    expect(() => parsePhysicPaintRotoPhysicalDocument(document)).not.toThrow();
    expect(() => parsePhysicPaintRotoPhysicalDocument(document, 'reference-only')).toThrow();
  });
});

describe('runtime payload mode stays the default (52.2-02, T-52.2-08)', () => {
  it('still accepts a bytes-only record carrying no media', () => {
    const parsed = parsePhysicPaintRotoPhysicalDocument(physicalDocument([bytesRealKey('k1', 0)]));
    expect(parsed.realKeyRecords[0].payload.bytes).toBeInstanceOf(Uint8Array);
    expect(parsed.realKeyRecords[0].payload.media).toBeUndefined();
  });

  it('accepts a media-only record and refuses a record carrying neither or both', () => {
    expect(() => parsePhysicPaintRotoPhysicalDocument(physicalDocument([mediaRealKey('k1', 0)]))).not.toThrow();

    const neither = { kind: 'real-key' as const, keyId: 'k1', appFrame: 0, payload: { frameIndex: 0, appFrame: 0 } };
    expect(() => parsePhysicPaintRotoPhysicalDocument(physicalDocument([neither]))).toThrow();
    expect(() => parsePhysicPaintRotoPhysicalDocument(physicalDocument([neither]), 'reference-only')).toThrow();

    const both = {
      kind: 'real-key' as const,
      keyId: 'k1',
      appFrame: 0,
      payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('both'), media: FRAME_MEDIA },
    };
    expect(() => parsePhysicPaintRotoPhysicalDocument(physicalDocument([both]))).toThrow();
    expect(() => parsePhysicPaintRotoPhysicalDocument(physicalDocument([both]), 'reference-only')).toThrow();
  });

  it('refuses an unknown payload member in both modes', () => {
    const unknownMember = {
      kind: 'real-key' as const,
      keyId: 'k1',
      appFrame: 0,
      payload: { frameIndex: 0, appFrame: 0, media: FRAME_MEDIA, sourceFrame: 0 },
    };
    expect(() => parsePhysicPaintRotoPhysicalDocument(physicalDocument([unknownMember]))).toThrow();
    expect(() => parsePhysicPaintRotoPhysicalDocument(physicalDocument([unknownMember]), 'reference-only')).toThrow();
  });
});

describe('group overrides share the record type, parser and mode (52.2-02, D-06)', () => {
  it('accepts a group override carrying a validated media reference in persisted mode', () => {
    const document = groupOverrideDocument([mediaRealKey('ovr1', 5)]);
    const parsed = parsePhysicPaintRotoPhysicalDocument(document, 'reference-only');
    expect(parsed.groupOverrideRecords).toHaveLength(1);
    expect(parsed.groupOverrideRecords![0].payload.media).toEqual(FRAME_MEDIA);
  });

  it('refuses a group override carrying an inline raster payload in persisted mode (Law 1)', () => {
    const document = groupOverrideDocument([bytesRealKey('ovr1', 5)]);
    expect(() => parsePhysicPaintRotoPhysicalDocument(document)).not.toThrow();
    expect(() => parsePhysicPaintRotoPhysicalDocument(document, 'reference-only')).toThrow();
  });

  it('refuses a group override whose media reference escapes frames/ or whose digest is malformed', () => {
    for (const media of [
      { ...FRAME_MEDIA, sourcePath: '../escape.webp' },
      { ...FRAME_MEDIA, sourcePath: 'images/a.webp' },
      { ...FRAME_MEDIA, digest: 'not-a-digest' },
    ]) {
      expect(() =>
        parsePhysicPaintRotoPhysicalDocument(groupOverrideDocument([mediaRealKey('ovr1', 5, media)]), 'reference-only'),
      ).toThrow();
    }
  });

  it('moves the content revision when only a group override media digest changes', () => {
    const records = [bytesRealKey('src1', 0)];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const loopClips = [groupClip()];
    const revisionA = buildPhysicPaintRotoPhysicalRevision(
      records,
      interpolation,
      loopClips,
      [],
      [mediaRealKey('ovr1', 5, { ...FRAME_MEDIA, digest: MEDIA_DIGEST_A })],
    );
    const revisionB = buildPhysicPaintRotoPhysicalRevision(
      records,
      interpolation,
      loopClips,
      [],
      [mediaRealKey('ovr1', 5, { ...FRAME_MEDIA, digest: MEDIA_DIGEST_B })],
    );
    expect(revisionA).not.toBe(revisionB);
  });
});

describe('the shared content encoding is total over both record shapes (52.2-02)', () => {
  it('revisions and project-equality fingerprints a reference-only record set without reading payload bytes', () => {
    const records = [mediaRealKey('k1', 0)];
    expect(() =>
      buildPhysicPaintRotoPhysicalRevision(records, { enabled: false, mode: 'duplicate' }, []),
    ).not.toThrow();
    expect(() => buildPhysicPaintRotoProjectEquality(physicalDocument(records))).not.toThrow();
  });

  it('keeps the persisted allowlist free of the inline raster key while the runtime allowlist admits it', async () => {
    const model = await import('../../components/physic-paint/roto/physicsPaintRotoPhysicalModel');
    expect([...model.PHYSIC_PAINT_ROTO_PERSISTED_REAL_KEY_PAYLOAD_KEYS].sort()).toEqual([
      'appFrame',
      'frameIndex',
      'height',
      'media',
      'width',
    ]);
    expect(model.PHYSIC_PAINT_ROTO_REAL_KEY_PAYLOAD_KEYS.has('bytes')).toBe(true);
  });
});

describe('the on-disk door selects the persisted mode (52.2-02, plan 09 reads through it)', () => {
  it('accepts a layer file whose real-key records carry media references', () => {
    const parsed = parseEfxPaintDocument(documentWithTrackRoto(physicalDocument([mediaRealKey('k1', 0)])), 'reference-only');
    expect(parsed.tracks[0].rotoPhysical?.realKeyRecords[0].payload.media).toEqual(FRAME_MEDIA);
  });

  it('refuses a layer file carrying an inline raster payload in either collection (Law 1)', () => {
    const payloadBytes = { frameIndex: 0, appFrame: 0, bytes: bytesToBase64(testWebpBytes('door')), width: 10, height: 10 };
    const inlineRecord = { kind: 'real-key' as const, keyId: 'k1', appFrame: 0, payload: payloadBytes };
    expect(() =>
      parseEfxPaintDocument(documentWithTrackRoto(physicalDocument([inlineRecord])), 'reference-only'),
    ).toThrow();

    const overrideWithPayload = {
      kind: 'real-key' as const,
      keyId: 'ovr1',
      appFrame: 5,
      payload: { ...payloadBytes, appFrame: 5 },
    };
    expect(() =>
      parseEfxPaintDocument(documentWithTrackRoto(groupOverrideDocument([overrideWithPayload])), 'reference-only'),
    ).toThrow();
  });

  // The save, fingerprint, launch and transport callers hand this same parser a
  // LIVE in-memory document, whose real-key payloads carry bytes until the save
  // funnel projects them onto media references. The default mode keeps accepting
  // that document, so the on-disk refusal above cannot break a save.
  it('keeps the runtime default for a live in-memory document carrying inline payloads', () => {
    const payloadBytes = { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('live'), width: 10, height: 10 };
    const inlineRecord = { kind: 'real-key' as const, keyId: 'k1', appFrame: 0, payload: payloadBytes };
    const parsed = parseEfxPaintDocument(documentWithTrackRoto(physicalDocument([inlineRecord])));
    expect(parsed.tracks[0].rotoPhysical?.realKeyRecords[0].payload.bytes).toBeInstanceOf(Uint8Array);
  });
});

// ---------------------------------------------------------------------------
// 261008-ig1 Task 1 (D-01, D-05, A2): `audios` replaces the singleton `sound`
// member — a top-level sibling of background/photoReference, fail-closed on
// BOTH levels (DOCUMENT_KEYS container + SOUND_KEYS per entry), optional
// (absent parses to [] with no EFX_PAINT_DOCUMENT_VERSION bump). Two clip
// identities: `id` = placed clip (unique), `sourceId` = imported file (shared
// across alt+drag duplicates).
// ---------------------------------------------------------------------------

function validSoundClip(id = 'sound-clip-1'): Record<string, unknown> {
  return {
    id,
    sourceId: 'asset-audio-1',
    sourcePath: '/Users/test/Music/sound.wav',
    sourceRevision: 3,
    startFrame: 48,
    inFrame: 12,
    outFrame: 108,
    sourceFrames: 240,
    slipOffset: 0,
    gain: -20,
    fadeInFrames: 6,
    fadeOutFrames: 12,
    fadeInCurve: 'exponential',
    fadeOutCurve: 'linear',
    enabled: true,
  };
}

function documentWithAudios(clips: readonly Record<string, unknown>[] = [validSoundClip()]): Record<string, unknown> {
  const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc'))) as Record<string, unknown>;
  document.audios = clips;
  return document;
}

describe('audios list member, fail-closed parse (261008-ig1, D-01, D-05, A2)', () => {
  it('round-trips two clips sharing one sourceId through serialize/parse', () => {
    const second = { ...validSoundClip('sound-clip-2'), startFrame: 200, gain: 15 };
    const document = documentWithAudios([validSoundClip(), second]);
    const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(document)));
    expect(parsed).toEqual(document);
    expect(parsed.audios).toHaveLength(2);
    expect(parsed.audios[0].id).toBe('sound-clip-1');
    expect(parsed.audios[1].id).toBe('sound-clip-2');
    // Two identities, never overloaded: distinct clip ids, one shared file.
    expect(parsed.audios[0].id).not.toBe(parsed.audios[1].id);
    expect(parsed.audios[0].sourceId).toBe(parsed.audios[1].sourceId);
  });

  it('normalizes an absent member to [] and keeps the factory list empty (A2, no version bump)', () => {
    const absent = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc')));
    expect(parseEfxPaintDocument(absent).audios).toEqual([]);
    expect(createEfxPaintDocument('layer-abc').audios).toEqual([]);
    expect(parseEfxPaintDocument(documentWithAudios([])).audios).toEqual([]);
    expect(parseEfxPaintDocument(absent).version).toBe(1);
  });

  it('throws for a non-array audios member', () => {
    const document = documentWithAudios();
    document.audios = validSoundClip();
    expect(() => parseEfxPaintDocument(JSON.parse(JSON.stringify(document)))).toThrow();
  });

  it('rejects the retired singular `sound` member with the document message listing `audios`', () => {
    const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc'))) as Record<string, unknown>;
    document.sound = validSoundClip();
    expect(() => parseEfxPaintDocument(document)).toThrow(
      /EfxPaintDocument: unknown members; expected exactly.*audios/,
    );
  });

  it('lists `audios` in the expected-keys message when an unknown top-level member is present', () => {
    const document = documentWithAudios([]);
    document.bogusMember = 1;
    expect(() => parseEfxPaintDocument(document)).toThrow(
      /EfxPaintDocument: unknown members; expected exactly.*audios/,
    );
  });

  // quick 261213-tpo (L6): the Solid Tuning member joins the exact-member
  // allowlist — a valid bag round-trips, a malformed one fails closed with its
  // own named message (never a silent drop).
  it('round-trips a valid solidTuning bag and lists it among the exact members', () => {
    const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc'))) as Record<string, unknown>;
    document.solidTuning = { ...DEFAULT_SOLID_TUNING, tipBlur: 220 };
    const parsed = parseEfxPaintDocument(document);
    expect(parsed.solidTuning).toEqual({ ...DEFAULT_SOLID_TUNING, tipBlur: 220 });

    const missingMember = JSON.parse(JSON.stringify(document)) as Record<string, unknown>;
    delete (missingMember.solidTuning as Record<string, unknown>).gloss;
    expect(() => parseEfxPaintDocument(missingMember)).toThrow(
      /solidTuning is missing member "gloss"/,
    );
    const unknownMember = JSON.parse(JSON.stringify(document)) as Record<string, unknown>;
    (unknownMember.solidTuning as Record<string, unknown>).wave = 1;
    expect(() => parseEfxPaintDocument(unknownMember)).toThrow(
      /solidTuning has unknown members \(wave\)/,
    );
  });

  it('throws the SOUND_KEYS message for a clip entry carrying one extra unknown key', () => {
    const document = documentWithAudios();
    (document.audios as Record<string, unknown>[])[0].bogusClipKey = true;
    expect(() => parseEfxPaintDocument(JSON.parse(JSON.stringify(document)))).toThrow(
      /DocumentSoundClip: unknown members/,
    );
  });

  it('(261009-ofk) round-trips sourcePath byte-identical — an absolute on-disk path survives serialize/parse', () => {
    const clip = { ...validSoundClip(), sourcePath: '/Users/test/Music/take.wav' };
    const document = documentWithAudios([clip]);
    const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(document)));
    expect(parsed.audios[0].sourcePath).toBe('/Users/test/Music/take.wav');
  });

  it('(261009-ofk) a clip record carrying the retired package-relative key throws (fail-closed, no shim)', () => {
    const clip = validSoundClip();
    delete (clip as Record<string, unknown>).sourcePath;
    (clip as Record<string, unknown>).relativePath = 'audio/sound.wav';
    const document = documentWithAudios([clip]);
    expect(() => parseEfxPaintDocument(JSON.parse(JSON.stringify(document)))).toThrow(
      /DocumentSoundClip: unknown members; expected exactly id, sourceId, sourcePath/,
    );
  });

  it('slipOffset joins the SOUND_KEYS allowlist as a required integer (261010-en9 R6 clean break)', () => {
    // Present + integer (negative legal) round-trips.
    const slipped = { ...validSoundClip(), slipOffset: -12 };
    const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(documentWithAudios([slipped]))));
    expect(parsed.audios[0].slipOffset).toBe(-12);

    // Absent member fails parse — no legacy default (required-integer check fires).
    const bare = validSoundClip();
    delete (bare as Record<string, unknown>).slipOffset;
    expect(() => parseEfxPaintDocument(JSON.parse(JSON.stringify(documentWithAudios([bare]))))).toThrow(
      /DocumentSoundClip: slipOffset must be an integer/,
    );

    // Non-integer throws.
    for (const bad of [1.5, '0', null]) {
      const clip = { ...validSoundClip(), slipOffset: bad };
      expect(() => parseEfxPaintDocument(JSON.parse(JSON.stringify(documentWithAudios([clip]))))).toThrow(
        /DocumentSoundClip: slipOffset must be an integer/,
      );
    }
  });

  it('sourceFrames joins the SOUND_KEYS allowlist as a required positive integer (261010-ht0 F4 clean break)', () => {
    // Present + positive integer round-trips.
    const sized = { ...validSoundClip(), sourceFrames: 1944 };
    const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(documentWithAudios([sized]))));
    expect(parsed.audios[0].sourceFrames).toBe(1944);

    // Absent member fails parse — no legacy default.
    const bare = validSoundClip();
    delete (bare as Record<string, unknown>).sourceFrames;
    expect(() => parseEfxPaintDocument(JSON.parse(JSON.stringify(documentWithAudios([bare]))))).toThrow(
      /DocumentSoundClip: sourceFrames must be a positive integer/,
    );

    // Non-integer, zero, and negative throw.
    for (const bad of [1.5, '240', null, 0, -1]) {
      const clip = { ...validSoundClip(), sourceFrames: bad };
      expect(() => parseEfxPaintDocument(JSON.parse(JSON.stringify(documentWithAudios([clip]))))).toThrow(
        /DocumentSoundClip: sourceFrames must be a positive integer/,
      );
    }
  });
});

describe('BackgroundFallback paper emboss parsing (quick 261222-tgt)', () => {
  function documentWithPaperFallback(fallback: Record<string, unknown>): Record<string, unknown> {
    const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-emboss'))) as Record<string, unknown>;
    (document.background as Record<string, unknown>).fallback = fallback;
    return document;
  }

  it('normalizes an absent or invalid paperEmboss to 0.3 and keeps in-range values', () => {
    const base = { mode: 'paper', texture: 'canvas1', grainStrength: 0.4 };
    expect(parseEfxPaintDocument(documentWithPaperFallback(base)).background.fallback)
      .toMatchObject({ paperEmboss: 0.3 });
    for (const kept of [0, 1.5, 2]) {
      expect(parseEfxPaintDocument(documentWithPaperFallback({ ...base, paperEmboss: kept })).background.fallback)
        .toMatchObject({ paperEmboss: kept });
    }
    for (const bad of [-1, 2.5, 6, '0.5']) {
      expect(parseEfxPaintDocument(documentWithPaperFallback({ ...base, paperEmboss: bad })).background.fallback)
        .toMatchObject({ paperEmboss: 0.3 });
    }
  });

  it('rejects an unknown paper fallback member fail-closed', () => {
    const unknown = { mode: 'paper', texture: 'canvas1', grainStrength: 0.4, paperEmboss: 2, extra: 1 };
    expect(() => parseEfxPaintDocument(documentWithPaperFallback(unknown))).toThrow(/paper fallback must contain/);
  });
});
