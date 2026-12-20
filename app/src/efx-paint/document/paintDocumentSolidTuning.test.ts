/**
 * quick 261213-tpo (L6) — the paint-layer document's optional `solidTuning`
 * member, mirroring the Phase 64-05 light migration byte for byte.
 *
 * Laws under test:
 * - an ABSENT solidTuning stays absent through parse and re-encode: no
 *   `solidTuning` key is manufactured, so an untouched document saves
 *   byte-identically;
 * - a PRESENT solidTuning is a frozen record of EXACTLY the SolidTuning key
 *   set (derived from `DEFAULT_SOLID_TUNING`), every field a finite number
 *   inside its `SOLID_TUNING_BANDS` range, and round-trips unchanged;
 * - anything else fails closed at parse — an unknown member, a missing
 *   member, a non-finite number, an out-of-band value or `null` throws
 *   (never silently hydrates);
 * - the document revision rotates exactly when the tuning content changes;
 * - `setDocumentSolidTuning` is the ONE writer: band clamps with a finite
 *   fallback to the default's field, canonical-revision idempotence, one
 *   documentRevision bump, one change notification, one descriptor by
 *   reference; a no-op emits nothing and NEVER manufactures a default bag.
 *
 * TDD RED first: the assertions below fail against the pre-plan parser, whose
 * document allowlist rejects `solidTuning` as an unknown member, and against
 * the pre-plan store, which has no writer. Dynamic imports are avoided for
 * the model symbols for the same reason as paintDocumentLight.test.ts.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SOLID_TUNING, SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
import type { SolidTuning } from '@efxlab/efx-watercolor';
import { createEfxPaintDocument } from './efxPaintDocument';
import type { EfxPaintDocument, PaintDocumentSolidTuning } from './efxPaintDocument';
import { parseEfxPaintDocument } from './efxPaintDocumentParsers';
import {
  buildEfxPaintDocumentRevision,
  buildEfxPaintDocumentSyncFingerprint,
} from './efxPaintDocumentRevision';
import {
  efxPaintVersion,
  getDocument,
  registerDocument,
  reset,
} from '../../stores/efxPaintStore';
import type { BackgroundFallbackMutationResult } from '../../stores/efxPaintStore';

/** A clearly non-default bag: Tube 1.4 + a nonzero sampler state. */
const VALID_TUNING: SolidTuning = {
  ...DEFAULT_SOLID_TUNING,
  filmScale: 1.4,
  tipBlur: 200,
  tipSample: 1200,
  tipMotionBlur: 150,
  pressureSize: 260,
};

/** Every SolidTuning key, derived from the package default (never retyped). */
const TUNING_KEYS = Object.keys(DEFAULT_SOLID_TUNING) as ReadonlyArray<keyof SolidTuning>;

/** Structural view of the document once the optional member is admitted. */
interface DocumentWithSolidTuning extends EfxPaintDocument {
  readonly solidTuning?: SolidTuning;
}

function baseDocument(): EfxPaintDocument {
  return createEfxPaintDocument('layer-tuning');
}

/** A factory-produced document JSON carrying exactly the given `solidTuning`. */
function documentJsonWithTuning(solidTuning: unknown): Record<string, unknown> {
  return { ...JSON.parse(JSON.stringify(baseDocument())), solidTuning };
}

/** The thrown message, or a failure when the parser unexpectedly accepted. */
function parseError(value: unknown): string {
  try {
    parseEfxPaintDocument(value);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error('expected parseEfxPaintDocument to throw');
}

describe('paint-layer document solidTuning (L6)', () => {
  it('keeps an absent solidTuning absent through parse and re-encode', () => {
    const document = baseDocument();
    const parsed = parseEfxPaintDocument(
      JSON.parse(JSON.stringify(document)),
    ) as DocumentWithSolidTuning;

    expect('solidTuning' in parsed).toBe(false);
    expect(parsed.solidTuning).toBeUndefined();
    // Byte identity: the untouched document re-encodes to the same JSON and
    // never grows a manufactured `solidTuning` key.
    expect(JSON.stringify(parsed)).toBe(JSON.stringify(document));
    expect(JSON.stringify(parsed)).not.toContain('"solidTuning"');
  });

  it('round-trips a valid tuning unchanged and freezes it', () => {
    const parsed = parseEfxPaintDocument(
      documentJsonWithTuning({ ...VALID_TUNING }),
    ) as DocumentWithSolidTuning;

    expect(parsed.solidTuning).toEqual(VALID_TUNING);
    expect(Object.isFrozen(parsed.solidTuning)).toBe(true);
    expect(JSON.parse(JSON.stringify(parsed)).solidTuning).toEqual(VALID_TUNING);
  });

  it('rejects a tuning carrying an unknown member', () => {
    const message = parseError(documentJsonWithTuning({ ...VALID_TUNING, wave: 1 }));

    expect(message.toLowerCase()).toContain('solidtuning');
    expect(message).toContain('wave');
  });

  it('rejects a legacy tuning bag carrying the removed Body grain member fail-closed', () => {
    // 261220-gs6 clean break: the key set derives from DEFAULT_SOLID_TUNING, so
    // an old document's removed member throws on the unknown-member guard.
    const removed = 'bodyGrain';
    const legacy = { ...VALID_TUNING, [removed]: 0.11 };
    const message = parseError(documentJsonWithTuning(legacy));

    expect(message.toLowerCase()).toContain('solidtuning');
    expect(message.toLowerCase()).toContain('unknown members');
    expect(message).toContain(removed);
  });

  it.each(TUNING_KEYS)('rejects a tuning missing %s', (member) => {
    const tuning: Record<string, number> = { ...VALID_TUNING };
    delete tuning[member];
    const message = parseError(documentJsonWithTuning(tuning));

    expect(message.toLowerCase()).toContain('solidtuning');
    expect(message).toContain(member);
  });

  it.each([
    ['filmScale', Number.NaN],
    ['reliefUnits', Number.POSITIVE_INFINITY],
    ['shadeLift', Number.NEGATIVE_INFINITY],
    ['pressureSize', Number.NaN],
  ])('rejects a non-finite %s', (member, value) => {
    const message = parseError(documentJsonWithTuning({ ...VALID_TUNING, [member]: value }));

    expect(message.toLowerCase()).toContain('solidtuning');
    expect(message).toContain(member);
  });

  it.each([
    ['filmScale', 0.1], // below the 0.2 floor
    ['reliefUnits', 61], // above the 60 ceiling
    ['alongStretch', 10], // below the 20 floor
    ['alphaHi', 0.4], // inside the 0.05..0.5 band — accepted (control row)
    ['tipSample', 10001], // above the 10000 ceiling
    ['pressureSize', 501], // above the 500 ceiling
  ])('checks %s against its band (%s)', (member, value) => {
    const json = documentJsonWithTuning({ ...VALID_TUNING, [member]: value });
    const band = SOLID_TUNING_BANDS[member as keyof SolidTuning];
    const inBand = value >= band.min && value <= band.max;
    if (inBand) {
      const parsed = parseEfxPaintDocument(json) as DocumentWithSolidTuning;
      expect(parsed.solidTuning?.[member as keyof SolidTuning]).toBe(value);
      return;
    }
    const message = parseError(json);
    expect(message.toLowerCase()).toContain('solidtuning');
    expect(message).toContain(member);
  });

  it('rejects a null solidTuning instead of coercing it to absent', () => {
    const message = parseError(documentJsonWithTuning(null));

    expect(message.toLowerCase()).toContain('solidtuning');
  });

  it('accepts the band edges the store writer clamps to', () => {
    const lower = Object.fromEntries(
      TUNING_KEYS.map((key) => [key, SOLID_TUNING_BANDS[key].min]),
    ) as unknown as SolidTuning;
    const upper = Object.fromEntries(
      TUNING_KEYS.map((key) => [key, SOLID_TUNING_BANDS[key].max]),
    ) as unknown as SolidTuning;

    const parsedLower = parseEfxPaintDocument(
      documentJsonWithTuning(lower),
    ) as DocumentWithSolidTuning;
    expect(parsedLower.solidTuning).toEqual(lower);
    const parsedUpper = parseEfxPaintDocument(
      documentJsonWithTuning(upper),
    ) as DocumentWithSolidTuning;
    expect(parsedUpper.solidTuning).toEqual(upper);
  });

  it('single-sources the shape and the default from the engine package', () => {
    // The document tuning type IS the engine's SolidTuning (structural pin).
    const structurallyEngineTuning: PaintDocumentSolidTuning = VALID_TUNING;
    const backToEngine: SolidTuning = structurallyEngineTuning;
    expect(backToEngine).toEqual(VALID_TUNING);

    // The shipped default has exactly thirteen members and is itself a valid
    // persisted tuning (it round-trips through the parser's bands).
    expect(TUNING_KEYS).toHaveLength(13);
    const parsedDefault = parseEfxPaintDocument(
      documentJsonWithTuning({ ...DEFAULT_SOLID_TUNING }),
    ) as DocumentWithSolidTuning;
    expect(parsedDefault.solidTuning).toEqual(DEFAULT_SOLID_TUNING);

    // A fresh document manufactures nothing; the reader's fallback IS the
    // package default — the app never retypes it.
    const fresh = baseDocument() as DocumentWithSolidTuning;
    expect('solidTuning' in fresh).toBe(false);
    expect(fresh.solidTuning ?? DEFAULT_SOLID_TUNING).toEqual(DEFAULT_SOLID_TUNING);
  });
});

// ---------------------------------------------------------------------------
// The revision term and the one tuning mutation
// ---------------------------------------------------------------------------

type TuningPatch = Partial<SolidTuning>;

interface TuningStoreSurface {
  setDocumentSolidTuning?: (
    layerId: string,
    patch: TuningPatch,
  ) => BackgroundFallbackMutationResult;
}

/** The store writer, resolved dynamically so a missing export fails as an assertion. */
async function requireTuningSetter(): Promise<
  (layerId: string, patch: TuningPatch) => BackgroundFallbackMutationResult
> {
  const module = (await import('../../stores/efxPaintStore')) as unknown as TuningStoreSurface;
  expect(typeof module.setDocumentSolidTuning).toBe('function');
  return module.setDocumentSolidTuning as (
    layerId: string,
    patch: TuningPatch,
  ) => BackgroundFallbackMutationResult;
}

function documentWithTuning(layerId: string, solidTuning: SolidTuning): EfxPaintDocument {
  return { ...createEfxPaintDocument(layerId), solidTuning };
}

describe('document solidTuning revision term (L6)', () => {
  const BASE = createEfxPaintDocument('layer-tuning-rev');
  const TUNED: EfxPaintDocument = { ...BASE, solidTuning: { ...VALID_TUNING } };

  it('rotates the document revision when the tuning changes, and only then', () => {
    const sameValue: EfxPaintDocument = { ...BASE, solidTuning: { ...VALID_TUNING } };
    const moved: EfxPaintDocument = {
      ...BASE,
      solidTuning: { ...VALID_TUNING, tipBlur: VALID_TUNING.tipBlur + 1 },
    };

    // A present tuning is part of the document's content identity.
    expect(buildEfxPaintDocumentRevision(TUNED)).not.toBe(buildEfxPaintDocumentRevision(BASE));
    // Equal content yields an equal revision.
    expect(buildEfxPaintDocumentRevision(sameValue)).toBe(buildEfxPaintDocumentRevision(TUNED));
    // Any field change rotates it.
    expect(buildEfxPaintDocumentRevision(moved)).not.toBe(buildEfxPaintDocumentRevision(TUNED));
  });

  it('rotates the sync fingerprint with the revision (no second tuning term)', () => {
    const moved: EfxPaintDocument = {
      ...BASE,
      solidTuning: { ...VALID_TUNING, filmScale: 1.5 },
    };
    expect(buildEfxPaintDocumentSyncFingerprint(moved))
      .not.toBe(buildEfxPaintDocumentSyncFingerprint(TUNED));
  });
});

describe('setDocumentSolidTuning — the one tuning writer (L6)', () => {
  beforeEach(() => {
    reset();
  });

  it('returns one descriptor, one revision bump and one change notification', async () => {
    const setDocumentSolidTuning = await requireTuningSetter();
    const before = createEfxPaintDocument('layer-a');
    registerDocument(before);
    const versionBefore = efxPaintVersion.value;

    const result = setDocumentSolidTuning('layer-a', { tipBlur: 200 });

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('unreachable');
    expect(result.descriptor).not.toBeNull();
    const descriptor = result.descriptor!;
    expect(descriptor.operationKind).toBe('set-document-solid-tuning');
    expect(descriptor.before).toBe(before);
    const after = getDocument('layer-a')!;
    expect(descriptor.after).toBe(after);
    expect(after.documentRevision).toBe(before.documentRevision + 1);
    // The patch resolves over DEFAULT_SOLID_TUNING; only the patched field moves.
    expect(after.solidTuning).toEqual({ ...DEFAULT_SOLID_TUNING, tipBlur: 200 });
    expect(Object.isFrozen(after.solidTuning)).toBe(true);
    expect(efxPaintVersion.value).toBe(versionBefore + 1);

    // The revision rotates, so every cache keyed on it misses.
    expect(buildEfxPaintDocumentRevision(after))
      .not.toBe(buildEfxPaintDocumentRevision(before));
  });

  it('treats a same-value write as a revision-stable no-op with a null descriptor', async () => {
    const setDocumentSolidTuning = await requireTuningSetter();
    const before = documentWithTuning('layer-same', { ...VALID_TUNING });
    registerDocument(before);
    const versionBefore = efxPaintVersion.value;

    const result = setDocumentSolidTuning('layer-same', { tipBlur: VALID_TUNING.tipBlur });

    expect(result).toEqual({ ok: true, descriptor: null });
    expect(getDocument('layer-same')).toBe(before);
    expect(efxPaintVersion.value).toBe(versionBefore);
  });

  it('treats a patch with no declared field as a no-op, even when the tuning is absent', async () => {
    const setDocumentSolidTuning = await requireTuningSetter();
    const before = createEfxPaintDocument('layer-empty-patch');
    registerDocument(before);

    const result = setDocumentSolidTuning('layer-empty-patch', {});

    expect(result).toEqual({ ok: true, descriptor: null });
    // Never inject a default bag into a document that had none.
    expect(getDocument('layer-empty-patch')).toBe(before);
    expect('solidTuning' in getDocument('layer-empty-patch')!).toBe(false);
  });

  it('fails closed on a layer with no document and writes nothing', async () => {
    const setDocumentSolidTuning = await requireTuningSetter();

    const result = setDocumentSolidTuning('layer-absent', { tipBlur: 1 });

    expect(result.ok).toBe(false);
    expect(getDocument('layer-absent')).toBeNull();
  });

  it('never touches a sibling layer document when one layer tuning changes', async () => {
    const setDocumentSolidTuning = await requireTuningSetter();
    const layerA = createEfxPaintDocument('layer-a');
    const layerB = documentWithTuning('layer-b', { ...VALID_TUNING });
    registerDocument(layerA);
    registerDocument(layerB);

    const result = setDocumentSolidTuning('layer-a', { gloss: 0.1 });

    expect(result.ok).toBe(true);
    expect(getDocument('layer-b')).toBe(layerB);
    expect(getDocument('layer-b')!.solidTuning).toEqual(VALID_TUNING);
  });

  it('clamps into the band table and falls back to the default field on a non-finite value', async () => {
    const setDocumentSolidTuning = await requireTuningSetter();
    registerDocument(createEfxPaintDocument('layer-clamp'));

    // Every patched field clamps into its SOLID_TUNING_BANDS [min, max].
    expect(setDocumentSolidTuning('layer-clamp', {
      filmScale: 9,
      reliefUnits: -3,
      tipSample: 99999,
    }).ok).toBe(true);
    expect(getDocument('layer-clamp')!.solidTuning).toEqual({
      ...DEFAULT_SOLID_TUNING,
      filmScale: SOLID_TUNING_BANDS.filmScale.max,
      reliefUnits: SOLID_TUNING_BANDS.reliefUnits.min,
      tipSample: SOLID_TUNING_BANDS.tipSample.max,
    });

    // A non-finite value falls back to the DEFAULT's field, never NaN.
    expect(setDocumentSolidTuning('layer-clamp', {
      filmScale: Number.NaN,
      reliefUnits: Number.POSITIVE_INFINITY,
      tipSample: Number.NEGATIVE_INFINITY,
    }).ok).toBe(true);
    expect(getDocument('layer-clamp')!.solidTuning).toEqual(DEFAULT_SOLID_TUNING);
  });

  it('resolves a partial patch over the current tuning', async () => {
    const setDocumentSolidTuning = await requireTuningSetter();
    registerDocument(documentWithTuning('layer-partial', { ...VALID_TUNING }));

    const result = setDocumentSolidTuning('layer-partial', { paperDepth: 0.9 });

    expect(result.ok).toBe(true);
    expect(getDocument('layer-partial')!.solidTuning).toEqual({
      ...VALID_TUNING,
      paperDepth: 0.9,
    });
  });
});
