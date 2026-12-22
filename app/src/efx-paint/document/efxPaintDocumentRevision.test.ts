/**
 * 261008-ig1 Task 1 RED — audios-list fingerprint rotation with stable revision.
 *
 * Legs:
 * - (t1) an audios-member edit rotates buildEfxPaintDocumentSyncFingerprint while
 *   buildEfxPaintDocumentRevision stays byte-identical (SYNC-01, T-52.5-02:
 *   clip edits ship through the sync guards, never through the pixel revision).
 * - (t2) an EMPTY audios list appends an EMPTY `|audios:` term (photoDisplay
 *   idiom).
 * - (t3) encodeCanonicalAudios serializes the list canonically: length-prefixed,
 *   per-clip full-field encoding, same output for equal lists regardless of
 *   member insertion order inside a clip, distinct output when ANY field of ANY
 *   clip changes, and array ORDER is canonical (swap two clips -> rotate).
 * - (t4) [Rule 2 — PERSIST-01, signature widened by 261012-c9a] an
 *   audios-only edit rotates the savePackage layer change-token value: the
 *   authoritative layer write gate is
 *   `${documentRevision}+${compositeRevision}`, both of which stay put for a
 *   display-class clip edit, so without an audios term the layers/<id>.json
 *   write is skipped and save/reopen silently drops the clips. The builder now
 *   takes the PARSED DOCUMENT (third parameter), so it can also carry the
 *   background-display and photo-display terms c9a appended after `|audios:`.
 *
 * TDD RED first: these assertions fail against the singleton-era surface
 * (fingerprint has a `sound:` term, not `audios:`; encodeCanonicalAudios and
 * the audios-aware layer change-token builder do not exist yet). Dynamic
 * `await import()` inside the test bodies keeps each failing test's own name
 * in the TAP report (01a pattern) — no collection-level load failure.
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import { createEfxPaintDocument } from './efxPaintDocument';
import type { DocumentSoundClip, EfxPaintDocument } from './efxPaintDocument';

/** Baseline clip — every field populated (full-field-set contract). */
const CLIP: DocumentSoundClip = {
  id: 'snd-clip-1',
  sourceId: 'asset-1',
  sourcePath: '/Users/test/Music/scene-one.wav',
  sourceRevision: 3,
  startFrame: 12,
  inFrame: 0,
  outFrame: 48,
  sourceFrames: 240,
  slipOffset: 0,
  gain: 0,
  fadeInFrames: 0,
  fadeOutFrames: 0,
  fadeInCurve: 'linear',
  fadeOutCurve: 'linear',
  enabled: true,
};

/** Second clip sharing CLIP.sourceId — the alt+drag duplicate identity law. */
const CLIP_B: DocumentSoundClip = { ...CLIP, id: 'snd-clip-2', startFrame: 120 };

/**
 * One shared factory call for the WHOLE test run: two factory calls would mint
 * fresh background/track UUIDs and make every A/B comparison vacuously
 * unequal (260922-rd4 lesson). The document with EXACTLY the given audios
 * member, everything else identical.
 */
const BASE_DOC = createEfxPaintDocument('layer-snd-rev');

function docWithAudios(audios: readonly DocumentSoundClip[]): EfxPaintDocument {
  return { ...BASE_DOC, audios };
}

/** The same record with one field overridden (canonical-A/B pair builder). */
function clipWith(patch: Partial<DocumentSoundClip>): DocumentSoundClip {
  return { ...CLIP, ...patch };
}

/** An encoder duck-type: absent until GREEN defines the real export. */
interface RevisionModuleWithAudios {
  buildEfxPaintDocumentRevision: (value: unknown) => string;
  buildEfxPaintDocumentSyncFingerprint: (value: unknown) => string;
  buildEfxPaintCompositeRevision: (value: unknown) => string;
  encodeCanonicalAudios?: (audios: readonly DocumentSoundClip[]) => string;
}

describe('audios sync-fingerprint rotation with stable revision (261008-ig1 Task 1 RED)', () => {
  it('(t1) an audios edit rotates buildEfxPaintDocumentSyncFingerprint while the document revision stays put', async () => {
    const module = (await import('./efxPaintDocumentRevision')) as RevisionModuleWithAudios;
    const quiet = docWithAudios([clipWith({ gain: 0 })]);
    const loud = docWithAudios([clipWith({ gain: 42 })]);

    // Root-cause precondition: the audios member is EXCLUDED from the canonical
    // document revision (clip edits must never rotate pixel/cache keys) —
    // asserted so a future revision widening fails loudly here instead of
    // silently re-scoping t1.
    expect(module.buildEfxPaintDocumentRevision(loud))
      .toBe(module.buildEfxPaintDocumentRevision(quiet));

    // THE RED: today the sync fingerprint ends with a `sound:` term (or none),
    // so an audios-only edit is dropped and the two fingerprints match.
    expect(module.buildEfxPaintDocumentSyncFingerprint(loud))
      .not.toBe(module.buildEfxPaintDocumentSyncFingerprint(quiet));
  });

  it('(t2) an empty audios list appends an empty |audios: term as the LAST fingerprint term', async () => {
    const module = (await import('./efxPaintDocumentRevision')) as RevisionModuleWithAudios;
    const emptyDoc = docWithAudios([]);

    // THE RED: the fingerprint carries no audios term at all, so it cannot end
    // with the empty `|audios:` suffix (photoDisplay idiom: empty -> '').
    expect(module.buildEfxPaintDocumentSyncFingerprint(emptyDoc).endsWith('|audios:')).toBe(true);
  });

  it('(t3) encodeCanonicalAudios serializes the list canonically, order-sensitive', async () => {
    const module = (await import('./efxPaintDocumentRevision')) as RevisionModuleWithAudios;
    const encode = module.encodeCanonicalAudios;

    // THE RED: the encoder does not exist yet.
    expect(typeof encode).toBe('function');

    const encoded = encode!([CLIP]);

    // Canonical: member insertion order inside a clip never changes the output.
    const reordered = Object.fromEntries(Object.entries(CLIP).reverse()) as DocumentSoundClip;
    expect(encode!([reordered])).toBe(encoded);

    // Empty list -> empty term (photoDisplay idiom).
    expect(encode!([])).toBe('');

    // Array ORDER is canonical: swapping two distinct clips rotates the output.
    expect(encode!([CLIP, CLIP_B])).not.toBe(encode!([CLIP_B, CLIP]));

    // A second clip is not a no-op: the list shape carries every entry.
    expect(encode!([CLIP, CLIP_B])).not.toBe(encoded);

    // FULL field set: every single field change must rotate the output —
    // a field dropped from the encoding is a fingerprint hole.
    const distinctPatches: readonly Partial<DocumentSoundClip>[] = [
      { id: 'snd-clip-2' },
      { sourceId: 'asset-2' },
      { sourcePath: '/Users/test/Music/scene-two.wav' },
      { sourceRevision: 4 },
      { startFrame: 13 },
      { inFrame: 1 },
      { outFrame: 49 },
      { sourceFrames: 241 },
      { slipOffset: -6 },
      { gain: 42 },
      { fadeInFrames: 5 },
      { fadeOutFrames: 7 },
      { fadeInCurve: 'exponential' },
      { fadeOutCurve: 'logarithmic' },
      { enabled: false },
    ];
    for (const patch of distinctPatches) {
      expect(encode!([clipWith(patch)])).not.toBe(encoded);
    }
  });

  it('(261009-ofk) encodeCanonicalAudios rotates when sourcePath changes and is stable when it does not', async () => {
    const module = (await import('./efxPaintDocumentRevision')) as RevisionModuleWithAudios;
    const encode = module.encodeCanonicalAudios;
    const encoded = encode!([CLIP]);
    const rotated = encode!([{ ...CLIP, sourcePath: '/Users/test/Music/other-take.wav' }]);
    expect(rotated).not.toBe(encoded);
    // Same sourcePath value -> identical output (stable fingerprint).
    expect(encode!([{ ...CLIP, sourcePath: CLIP.sourcePath }])).toBe(encoded);
  });
});

describe('save layer change token — audios-only edit rotation (261008-ig1 Rule 2, PERSIST-01)', () => {
  it('(t4) an audios-only edit rotates the layer change-token value while both revision legs stay put', async () => {
    const revision = (await import('./efxPaintDocumentRevision')) as RevisionModuleWithAudios;
    const persistence = (await import('../../lib/efxPaintPersistence')) as {
      buildEfxPaintLayerChangeTokenValue?: (
        documentRevision: string,
        compositeRevision: string,
        document: EfxPaintDocument,
      ) => string;
    };
    const build = persistence.buildEfxPaintLayerChangeTokenValue;

    // THE RED (261008-ig1): the authoritative save gate composes
    // `${documentRevision}+${compositeRevision}` inline — the singleton-era
    // builder takes `sound: DocumentSoundClip | null`, so an audios list cannot
    // rotate it and a clip-only edit dedupes as a no-op save (the layer
    // sub-file never reaches the package; save/reopen would drop the clips).
    expect(typeof build).toBe('function');

    const withoutAudio = docWithAudios([]);
    const withAudio = docWithAudios([CLIP]);
    // The third document: the SAME single clip with a changed gain — equal
    // revisions, distinct content, proving the token reads the DOCUMENT's
    // clips rather than some external carrier.
    const withLouderAudio = docWithAudios([clipWith({ gain: 42 })]);

    // Both revision legs stay put across the audios edit (the whole reason the
    // token needs its own term).
    expect(revision.buildEfxPaintDocumentRevision(withAudio))
      .toBe(revision.buildEfxPaintDocumentRevision(withoutAudio));
    expect(revision.buildEfxPaintCompositeRevision(withAudio))
      .toBe(revision.buildEfxPaintCompositeRevision(withoutAudio));

    const tokenWithout = build!(
      revision.buildEfxPaintDocumentRevision(withoutAudio),
      revision.buildEfxPaintCompositeRevision(withoutAudio),
      withoutAudio,
    );
    const tokenWith = build!(
      revision.buildEfxPaintDocumentRevision(withAudio),
      revision.buildEfxPaintCompositeRevision(withAudio),
      withAudio,
    );
    expect(tokenWith).not.toBe(tokenWithout);

    // The token reads the DOCUMENT's clip content: a gain change at the SAME
    // revisions rotates it too.
    const tokenLouder = build!(
      revision.buildEfxPaintDocumentRevision(withLouderAudio),
      revision.buildEfxPaintCompositeRevision(withLouderAudio),
      withLouderAudio,
    );
    expect(tokenLouder).not.toBe(tokenWith);

    // Idempotence: the same clips at the same revisions yield the same token,
    // so an identical re-save still dedupes to a no-op (D-11 preserved).
    const tokenWithAgain = build!(
      revision.buildEfxPaintDocumentRevision(withAudio),
      revision.buildEfxPaintCompositeRevision(withAudio),
      docWithAudios([clipWith({ gain: 0 })]),
    );
    expect(tokenWithAgain).toBe(tokenWith);
  });
});

// quick 261213-tpo (L6): the Solid Tuning bag is a render setting inside the
// content identity (the light term's exact sibling) — a tuning change rotates
// the document revision and the sync fingerprint, and equal bags encode
// identically in the canonical DEFAULT key order regardless of insertion order.
describe('quick 261213-tpo — the Solid Tuning revision term (L6)', () => {
  it('rotates the document revision and the sync fingerprint on a tuning change', async () => {
    const revision = await import('./efxPaintDocumentRevision');
    const tuned = { ...BASE_DOC, solidTuning: { ...DEFAULT_SOLID_TUNING, tipBlur: 220 } };
    const other = { ...BASE_DOC, solidTuning: { ...DEFAULT_SOLID_TUNING, tipBlur: 40 } };
    expect(revision.buildEfxPaintDocumentRevision(tuned))
      .not.toBe(revision.buildEfxPaintDocumentRevision(other));
    // The member's PRESENCE is a real term: adding a bag rotates the revision
    // (the light term's exact law — absent contributes no term).
    expect(revision.buildEfxPaintDocumentRevision(tuned))
      .not.toBe(revision.buildEfxPaintDocumentRevision(BASE_DOC));
    expect(revision.buildEfxPaintDocumentSyncFingerprint(tuned))
      .not.toBe(revision.buildEfxPaintDocumentSyncFingerprint(other));
  });

  it('is canonical: equal bags with different insertion orders encode identically', async () => {
    const revision = await import('./efxPaintDocumentRevision');
    const bag = { ...DEFAULT_SOLID_TUNING, tipBlur: 220 };
    const reordered = Object.fromEntries(Object.entries(bag).reverse()) as typeof bag;
    expect(revision.buildEfxPaintDocumentRevision({ ...BASE_DOC, solidTuning: bag }))
      .toBe(revision.buildEfxPaintDocumentRevision({ ...BASE_DOC, solidTuning: reordered }));
  });
});

// quick 261222-tgt: the paper emboss rides the paper-fallback revision term.
// A paperEmboss change rotates the document revision; an absent member reads
// as the default 0.3 (byte-identical to an explicit 0.3).
describe('quick 261222-tgt — the paper fallback emboss revision term', () => {
  const withPaperEmboss = (paperEmboss?: number): EfxPaintDocument => ({
    ...BASE_DOC,
    background: {
      ...BASE_DOC.background,
      fallback: {
        mode: 'paper',
        texture: 'canvas1',
        grainStrength: 0.5,
        ...(paperEmboss === undefined ? {} : { paperEmboss }),
      },
    },
  });

  it('rotates the document revision when paperEmboss changes', async () => {
    const revision = await import('./efxPaintDocumentRevision');
    const base = revision.buildEfxPaintDocumentRevision(withPaperEmboss(0.3));
    expect(revision.buildEfxPaintDocumentRevision(withPaperEmboss(2))).not.toBe(base);
    expect(revision.buildEfxPaintDocumentRevision(withPaperEmboss(1))).not.toBe(base);
  });

  it('keeps the default revision unchanged when paperEmboss is omitted', async () => {
    const revision = await import('./efxPaintDocumentRevision');
    expect(revision.buildEfxPaintDocumentRevision(withPaperEmboss()))
      .toBe(revision.buildEfxPaintDocumentRevision(withPaperEmboss(0.3)));
  });
});
