import { describe, expect, it } from 'vitest';
import { createEfxPaintDocument } from './efxPaintDocument';
import { parseEfxPaintDocument } from './efxPaintDocumentParsers';
import {
  buildPhysicPaintRotoPhysicalRevision,
  parsePhysicPaintRotoPhysicalDocument,
} from '../../components/physic-paint/roto/physicsPaintRotoPhysicalModel';
import { testWebpBytes } from '../../testUtils/testWebpBytes';

/**
 * 52-02 (D-15 / RVL-06): the mode-free PhotoReferenceTrack round-trip. The
 * `PhotoReferenceMode` flag is removed entirely (clean break, Phase 45
 * no-compat) — a mode-free track parses and round-trips byte-identically, a
 * legacy mode-bearing record is rejected fail-closed (unknown member throws,
 * never normalized), and the reveal rail record (railKind 'reveal') round-trips
 * through the physical-level parser without loss.
 */

/** A mode-free PhotoReferenceTrack (D-15): the v1.0 schema carries no mode field. */
function modeFreePhotoReferenceTrack(): Record<string, unknown> {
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

function documentWithPhotoReference(track: unknown): Record<string, unknown> {
  const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc'))) as Record<string, unknown>;
  document.photoReference = track;
  return document;
}

describe('mode-free PhotoReferenceTrack round-trip (52-02, D-15 / RVL-06)', () => {
  it('parses a mode-free PhotoReferenceTrack and round-trips byte-identically (RVL-06)', () => {
    const document = documentWithPhotoReference(modeFreePhotoReferenceTrack());
    const parsed = parseEfxPaintDocument(JSON.parse(JSON.stringify(document)));
    expect(parsed).toEqual(document);
    expect(parsed.photoReference).not.toHaveProperty('mode');
  });

  it('rejects a legacy mode-bearing PhotoReferenceTrack fail-closed (unknown member throws)', () => {
    for (const mode of ['reference-only', 'reveal-source', 'masked-transform-source']) {
      const legacy = { ...modeFreePhotoReferenceTrack(), mode };
      expect(() => parseEfxPaintDocument(documentWithPhotoReference(legacy))).toThrow(/unknown members/);
    }
  });
});

describe('reveal rail record round-trip through the physical-level parser (52-02)', () => {
  const realKey = (keyId: string, appFrame: number) => ({
    kind: 'real-key' as const,
    keyId,
    appFrame,
    payload: { frameIndex: 0, appFrame, bytes: testWebpBytes(`payload-${keyId}`), width: 10, height: 10 },
  });

  const SOURCE_KEY_IDS = ['k1', 'k2', 'k3', 'k4', 'k5'];
  const sourceRecords = () => [0, 3, 6, 9, 12].map((appFrame, index) => realKey(SOURCE_KEY_IDS[index], appFrame));

  /** A reveal rail Loop Clip record (52-01, D-03): railKind 'reveal' + script provenance. */
  const revealRail = () => ({
    loopId: 'reveal-1',
    placementStart: 10,
    sourceKeyIds: [...SOURCE_KEY_IDS],
    repeat: 1 as number | 'infinity',
    mode: 'progressive' as const,
    railKind: 'reveal' as const,
    scriptId: 'script-1',
    motion: { deformation: 0, position: 0 },
    overrideColor: null,
  });

  const baseDocument = (loopClips?: unknown) => {
    const realKeyRecords = sourceRecords();
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    // The canonical fingerprint covers loopClips. Malformed fixtures get a
    // placeholder revision: the document parser rejects the malformed member
    // before the revision check runs.
    const revision = (() => {
      try {
        return buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, Array.isArray(loopClips) ? loopClips : []);
      } catch {
        return 'invalid-fixture-revision';
      }
    })();
    return {
      capacity: 600,
      realKeyRecords,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision,
      incomingInterpolationBreakKeyIds: [],
      ...(loopClips !== undefined ? { loopClips } : {}),
    };
  };

  it('round-trips a railKind reveal Loop Clip through the physical-level parser without loss', () => {
    const document = baseDocument([revealRail()]);
    const parsed = parsePhysicPaintRotoPhysicalDocument(document);
    expect(parsed.loopClips).toHaveLength(1);
    expect(parsed.loopClips[0].railKind).toBe('reveal');
    expect(parsed.loopClips[0].mode).toBe('progressive');
    expect(parsed.loopClips[0].scriptId).toBe('script-1');
    expect(parsed.loopClips[0].placementStart).toBe(10);
    expect(parsed.loopClips[0].sourceKeyIds).toEqual(SOURCE_KEY_IDS);
    expect(parsed.loopClips[0].overrideColor).toBeNull();
  });

  it('rejects an unknown railKind fail-closed (allowlist)', () => {
    const document = baseDocument([{ ...revealRail(), railKind: 'mask' }]);
    expect(() => parsePhysicPaintRotoPhysicalDocument(document)).toThrow();
  });

  it('261029-vbp: a colorized reveal clip round-trips its pair through save/load', () => {
    const colorized = { ...revealRail(), colorize: true, colorizeMix: 40 };
    // The canonical fingerprint is a fixed term list that excludes the pair, so
    // a colorized rail's saved revision is byte-identical to the plain one.
    expect(buildPhysicPaintRotoPhysicalRevision(sourceRecords(), { enabled: false, mode: 'duplicate' }, [colorized]))
      .toBe(buildPhysicPaintRotoPhysicalRevision(sourceRecords(), { enabled: false, mode: 'duplicate' }, [revealRail()]));
    const parsed = parsePhysicPaintRotoPhysicalDocument(baseDocument([colorized]));
    expect(parsed.loopClips[0].railKind).toBe('reveal');
    expect(parsed.loopClips[0].colorize).toBe(true);
    expect(parsed.loopClips[0].colorizeMix).toBe(40);
  });

  it('261029-vbp: a reveal clip without the pair loads unchanged and gains no keys', () => {
    const parsed = parsePhysicPaintRotoPhysicalDocument(baseDocument([revealRail()]));
    expect('colorize' in parsed.loopClips[0]).toBe(false);
    expect('colorizeMix' in parsed.loopClips[0]).toBe(false);
  });
});

describe('reveal-baked key through the persisted door (52.2-02, D-01 / D-07)', () => {
  const MEDIA_DIGEST = 'c'.repeat(64);

  /**
   * A reveal-BAKED real key (Phase 52 D-01): the reveal rail produced it by
   * baking the reference into a real key, so it is an ORDINARY real key and its
   * payload is an ordinary persisted media reference — no reveal-specific
   * branch, no special case.
   */
  const bakedKey = (keyId: string, appFrame: number) => ({
    kind: 'real-key' as const,
    keyId,
    appFrame,
    payload: {
      frameIndex: 0,
      appFrame,
      media: { relativePath: `frames/layer-abc/${keyId}.webp`, digest: MEDIA_DIGEST, width: 10, height: 10 },
    },
  });

  function persistedRotoDocument() {
    const realKeyRecords = [bakedKey('k1', 0), bakedKey('k2', 3)];
    const interpolation = { enabled: false, mode: 'duplicate' as const };
    const revision = buildPhysicPaintRotoPhysicalRevision(realKeyRecords, interpolation, []);
    return {
      capacity: 600,
      realKeyRecords,
      interpolation,
      scriptMotion: { deformation: 0, position: 0 },
      background: null,
      selectedKeyId: null,
      cursorAppFrame: 0,
      revision,
      incomingInterpolationBreakKeyIds: [],
    };
  }

  function documentWithRoto(rotoPhysical: unknown): Record<string, unknown> {
    const document = JSON.parse(JSON.stringify(createEfxPaintDocument('layer-abc'))) as Record<string, unknown> & {
      tracks: Record<string, unknown>[];
    };
    document.tracks[0].rotoPhysical = rotoPhysical;
    return document;
  }

  it('parses a baked key through the same media-reference path as any other real key', () => {
    const parsed = parseEfxPaintDocument(documentWithRoto(persistedRotoDocument()), 'reference-only');
    const records = parsed.tracks[0].rotoPhysical!.realKeyRecords;
    expect(records).toHaveLength(2);
    expect(records[0].payload.media).toEqual({
      relativePath: 'frames/layer-abc/k1.webp',
      digest: MEDIA_DIGEST,
      width: 10,
      height: 10,
    });
    expect(records[0].payload).not.toHaveProperty('bytes');
    expect(records[1].appFrame).toBe(3);
  });

  it('refuses a baked key that still carries an inline raster payload in persisted mode (Law 1)', () => {
    const leaked = { ...persistedRotoDocument(), realKeyRecords: [
      { ...bakedKey('k1', 0), payload: { frameIndex: 0, appFrame: 0, bytes: testWebpBytes('baked'), width: 10, height: 10 } },
    ] };
    expect(() => parseEfxPaintDocument(documentWithRoto(leaked), 'reference-only')).toThrow(/malformed real-key record/);
  });
});
