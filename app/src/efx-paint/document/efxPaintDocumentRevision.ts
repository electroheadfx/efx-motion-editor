/**
 * Deterministic document/track/composite revision builders (Phase 45-01
 * Task 3).
 *
 * Mirrors the canonical encoding of `buildPhysicPaintRotoPhysicalRevision`:
 * validate-then-hash; records sorted by stable identity (track id
 * localeCompare); strings length-prefixed to prevent delimiter collisions;
 * empty additive collections (frames, loopClips, background clips)
 * contribute NO term (D-29 idiom). The fingerprint is a non-cryptographic
 * change-detection lease, not a security boundary.
 */

import {
  buildPhysicPaintRotoPhysicalRevision,
} from '../../components/physic-paint/roto/physicsPaintRotoPhysicalModel';
import {
  encodeCanonicalNumber,
  encodeCanonicalString,
  hashCanonicalPhysicalValue,
  validatedBoolean,
} from './efxPaintCanonicalEncoder';
import type {
  BackgroundFallback,
  BackgroundTrack,
  DocumentSoundClip,
  EfxPaintDocument,
  FrameLoopClip,
  InternalPaintTrack,
  PaintDocumentSolidTuning,
  PhotoReferenceTrack,
  PhotoReferenceTransform,
} from './efxPaintDocument';
import { DEFAULT_SOLID_TUNING } from '@efxlab/efx-watercolor';
import { parseEfxPaintDocument, parseInternalPaintTrack } from './efxPaintDocumentParsers';

/**
 * Canonical per-mode fallback term (49-03): the single source of truth for the
 * fallback's content encoding, shared by the document/composite revisions AND
 * the flattened cache key's dedicated `fallback:` term — no second hand-written
 * switch that can drift (T-49-03-02).
 */
export function encodeCanonicalBackgroundFallback(fallback: BackgroundFallback): string {
  if (fallback.mode === 'transparent') return 'transparent;';
  if (fallback.mode === 'solid') return `solid:${encodeCanonicalString(fallback.color)}`;
  return `paper:${encodeCanonicalString(fallback.texture)}:${encodeCanonicalNumber(fallback.grainStrength)}:${encodeCanonicalNumber(fallback.grainScale ?? 1)}:${encodeCanonicalNumber(fallback.paperEmboss ?? 0.3)}`;
}

function encodeCanonicalLoopClips(clips: readonly FrameLoopClip[]): string {
  const ordered = [...clips].sort((a, b) => a.id.localeCompare(b.id));
  return `${ordered.length}:${ordered.map((clip) => [
    encodeCanonicalString(clip.id),
    encodeCanonicalNumber(clip.startFrame),
    `${clip.sourceFrameRefs.length}:${clip.sourceFrameRefs.map(encodeCanonicalString).join('')}`,
    clip.repeat.mode === 'finite'
      ? `finite:${encodeCanonicalNumber(clip.repeat.count)}`
      : 'infinite;',
    encodeCanonicalString(clip.sourceKind),
    encodeCanonicalNumber(clip.revision),
    // 49-06 (UAT round 9): the scale is part of the clip content — a scale
    // change must rotate the document revision (and thus the flattened cache
    // key) so the composite re-renders with the new draw size.
    `scale:${encodeCanonicalNumber((clip.scale ?? { x: 100, y: 100 }).x)}:${encodeCanonicalNumber((clip.scale ?? { x: 100, y: 100 }).y)}`,
  ].join('')).join('')}`;
}

function encodeValidatedEfxPaintTrackContent(track: InternalPaintTrack): string {
  const frameNumbers = Object.keys(track.frames).map(Number).sort((a, b) => a - b);
  const framesTerm = frameNumbers.length > 0
    ? `frames:${frameNumbers.length}:${frameNumbers.map((frame) => {
        const ref = track.frames[frame];
        return [
          encodeCanonicalNumber(frame),
          encodeCanonicalString(ref.cachePath),
          encodeCanonicalNumber(ref.width),
          encodeCanonicalNumber(ref.height),
        ].join('');
      }).join('')}`
    : '';
  const loopsTerm = track.loopClips.length > 0
    ? `loops:${encodeCanonicalLoopClips(track.loopClips)}`
    : '';
  const rotoTerm = track.rotoPhysical === null
    ? 'roto:null;'
    : `roto:${buildPhysicPaintRotoPhysicalRevision(
        track.rotoPhysical.realKeyRecords,
        track.rotoPhysical.interpolation,
        track.rotoPhysical.loopClips,
        track.rotoPhysical.incomingInterpolationBreakKeyIds,
        track.rotoPhysical.groupOverrideRecords,
        // Phase 59 (MOTN-12): the rail-motion carrier. Omitting this argument
        // would break the document-revision chain while every model-level test
        // still passes — it is load-bearing.
        track.rotoPhysical.railMotions,
      )}`;
  return [
    `id:${encodeCanonicalString(track.id)}`,
    `name:${encodeCanonicalString(track.name)}`,
    `order:${encodeCanonicalNumber(track.order)}`,
    `visible:${validatedBoolean(track.visible)}`,
    `solo:${validatedBoolean(track.solo)}`,
    `opacity:${encodeCanonicalNumber(track.opacity)}`,
    `blend:${encodeCanonicalString(track.blendMode)}`,
    `revision:${encodeCanonicalNumber(track.revision)}`,
    framesTerm,
    loopsTerm,
    rotoTerm,
  ].join('');
}

/**
 * Canonical photo/reference term (50-01): covers the document-mutation fields
 * (`id`, ordered `sourceFrameRefs`, `revision`) and EXCLUDES the
 * display-preference fields (`visibleInStudio`, `opacity`, `transform`,
 * `transformLocked`) so a display-preference change never bumps the document
 * revision (D-07 vs D-11/D-12/D-13 split). The Phase 50 `mode` term is REMOVED
 * (52-02, D-15 clean break). A null track contributes an empty term (D-29
 * idiom).
 */
function encodeCanonicalPhotoReference(track: PhotoReferenceTrack | null): string {
  if (track === null) return '';
  return [
    encodeCanonicalString(track.id),
    `${track.sourceFrameRefs.length}:${track.sourceFrameRefs.map(encodeCanonicalString).join('')}`,
    encodeCanonicalNumber(track.revision),
  ].join('');
}

/**
 * Canonical display-preference term of the photo/reference track (D-11/D-12/
 * D-13): `visibleInStudio`, `opacity`, `transform`, `transformLocked`,
 * `blendMode`, `reliefDepth` (Phase 67 D-01), and the 67-UAT-2 colour grade
 * (`hue`, `saturation`, `contrast`, `exposure` — old documents predate the
 * fields, absent reads as neutral 0). The
 * canonical document revision EXCLUDES these fields by design — they are
 * display preferences, never content — so the change-detection CARRIERS append
 * this term instead of widening the revision itself. This is now the SINGLE
 * photo-display encoder (261012-c9a): the sync fingerprint's `|photoDisplay:`
 * term, the save fingerprint's `|photoDisplay:` term and the layer change
 * token's `|photoDisplay:` term (the authoritative `layers/<layerId>.json`
 * write gate, PKG-06) all call it — never a second hand-written display
 * encoding. A null track contributes an empty term (D-29 idiom).
 */
export function encodeCanonicalPhotoReferenceDisplay(track: PhotoReferenceTrack | null): string {
  if (track === null) return '';
  const transform = track.transform;
  return [
    `visible:${validatedBoolean(track.visibleInStudio)}`,
    `opacity:${encodeCanonicalNumber(track.opacity)}`,
    `locked:${validatedBoolean(track.transformLocked)}`,
    `x:${encodeCanonicalNumber(transform.x)}`,
    `y:${encodeCanonicalNumber(transform.y)}`,
    `scaleX:${encodeCanonicalNumber(transform.scaleX)}`,
    `scaleY:${encodeCanonicalNumber(transform.scaleY)}`,
    `rotation:${encodeCanonicalNumber(transform.rotation)}`,
    `blendMode:${encodeCanonicalString(track.blendMode)}`,
    `reliefDepth:${encodeCanonicalNumber(track.reliefDepth)}`,
    `hue:${encodeCanonicalNumber(track.hue ?? 0)}`,
    `saturation:${encodeCanonicalNumber(track.saturation ?? 0)}`,
    `contrast:${encodeCanonicalNumber(track.contrast ?? 0)}`,
    `exposure:${encodeCanonicalNumber(track.exposure ?? 0)}`,
  ].join('');
}

/**
 * Canonical background display-transform term (260922-rd4): x, y, scaleX,
 * scaleY, rotation (DEGREES — the one photo-handles/bounds/compositor unit).
 *
 * The LOCK is deliberately excluded from THIS encoder because it also feeds the
 * flattened cache key's `bgtransform:` term (efxPaintCompositeCache.ts:153) and
 * a lock flip is a display preference that must never rebake the flattened
 * composite (T-261012-C9A-02). The three display carriers — the sync
 * fingerprint (`|bgDisplay:`), the layer change token (`|bgT:`) and the save
 * fingerprint (`|bgT:`) — call `encodeCanonicalBackgroundDisplay` instead, which
 * delegates to this encoder and appends the lock. THIS stays the single
 * transform encoder (T-49-03-02): never a second hand-written transform
 * encoding anywhere.
 */
export function encodeCanonicalBackgroundTransform(transform: PhotoReferenceTransform): string {
  return [
    encodeCanonicalNumber(transform.x),
    encodeCanonicalNumber(transform.y),
    encodeCanonicalNumber(transform.scaleX),
    encodeCanonicalNumber(transform.scaleY),
    encodeCanonicalNumber(transform.rotation),
  ].join('');
}

/**
 * Canonical background DISPLAY composition (261012-c9a): the bare transform
 * encoding (delegated — single-encoder law T-49-03-02, never re-encoded) plus
 * a fixed delimiter plus the `transformLocked` boolean. The lock is a display
 * preference the document revisions exclude (D-07 vs D-11/D-12/D-13), so the
 * three display carriers (sync fingerprint, layer change token, save
 * fingerprint) would otherwise never see a lock-only flip and save/reopen
 * would silently revert it (BKG-09). The bare encoder above keeps feeding
 * `bgtransform:` ONLY — a lock flip must not rebake the composite.
 */
export function encodeCanonicalBackgroundDisplay(background: BackgroundTrack): string {
  return `${encodeCanonicalBackgroundTransform(background.transform)}|${validatedBoolean(background.transformLocked)}`;
}

/**
 * Canonical encoding of ONE placed clip — the FULL DocumentSoundClip field set
 * in one fixed order, so equal records encode identically regardless of member
 * insertion order and ANY field change (gain, in/out, fades, toggles, source
 * identity) rotates the output.
 */
function encodeCanonicalSoundClip(sound: DocumentSoundClip): string {
  return [
    `id:${encodeCanonicalString(sound.id)}`,
    `src:${encodeCanonicalString(sound.sourceId)}`,
    `path:${encodeCanonicalString(sound.sourcePath)}`,
    `srcRev:${encodeCanonicalNumber(sound.sourceRevision)}`,
    `start:${encodeCanonicalNumber(sound.startFrame)}`,
    `in:${encodeCanonicalNumber(sound.inFrame)}`,
    `out:${encodeCanonicalNumber(sound.outFrame)}`,
    `sourceFrames:${encodeCanonicalNumber(sound.sourceFrames)}`,
    `slip:${encodeCanonicalNumber(sound.slipOffset)}`,
    `gain:${encodeCanonicalNumber(sound.gain)}`,
    `fadeIn:${encodeCanonicalNumber(sound.fadeInFrames)}`,
    `fadeOut:${encodeCanonicalNumber(sound.fadeOutFrames)}`,
    `fadeInCurve:${encodeCanonicalString(sound.fadeInCurve)}`,
    `fadeOutCurve:${encodeCanonicalString(sound.fadeOutCurve)}`,
    `enabled:${validatedBoolean(sound.enabled)}`,
  ].join('');
}

/**
 * Canonical document `audios` term (261008-ig1, SYNC-01 / PERSIST-01): the
 * list length prefix plus each clip's full-field encoding, in ARRAY ORDER —
 * swapping two clips rotates the output, and ANY field change on ANY clip
 * rotates it too (an empty list contributes an empty term, photoDisplay
 * idiom).
 *
 * The audios member is deliberately EXCLUDED from
 * `encodeValidatedEfxPaintDocumentContent` (clip edits must never rotate the
 * document revision or the flattened cache keys — 52.5-CONTEXT D-05/D-11
 * class), so this encoder feeds the two change-detection carriers instead:
 * the sync fingerprint's `|audios:` term and the savePackage layer
 * change-token's `|audios:` term (the authoritative layer write gate —
 * without it a clip-only edit dedupes as a no-op save and save/reopen drops
 * the clips).
 */
export function encodeCanonicalAudios(audios: readonly DocumentSoundClip[]): string {
  if (audios.length === 0) return '';
  return `${audios.length}:${audios.map((clip) => encodeCanonicalSoundClip(clip)).join('')}`;
}

function encodeValidatedEfxPaintDocumentContent(document: EfxPaintDocument): string {
  const orderedTracks = [...document.tracks].sort((a, b) => a.id.localeCompare(b.id));
  const tracksTerm = `tracks:${orderedTracks.length}:${orderedTracks.map(encodeValidatedEfxPaintTrackContent).join('')}`;
  const clipsTerm = document.background.clips.length > 0
    ? `clips:${encodeCanonicalLoopClips(document.background.clips)}`
    : '';
  // Phase 64-05 (MED-17): the document light is a render setting that belongs
  // to the content identity — a light change must rotate the revision (and
  // every cache key derived from it). Absent contributes NO term (D-29
  // empty-additive idiom), so a document without a light encodes exactly as it
  // did before the member existed. The sync fingerprint includes this revision,
  // so it inherits the rotation with no second hand-written light term.
  const lightTerm = document.light === undefined
    ? ''
    : `light:${encodeCanonicalNumber(document.light.azimuth)}:${encodeCanonicalNumber(document.light.elevation)}:${encodeCanonicalNumber(document.light.intensity)}`;
  // quick 261213-tpo (L6): the Solid Bristle tuning bag is a render setting
  // that belongs to the content identity — a tuning change must rotate the
  // revision (and every cache key derived from it). Absent contributes NO term
  // (D-29 empty-additive idiom), so a document without a tuning encodes exactly
  // as it did before the member existed. The field order is the canonical
  // `DEFAULT_SOLID_TUNING` key order (never retyped here), so equal bags encode
  // identically regardless of member insertion order.
  const tuning = document.solidTuning;
  const tuningTerm = tuning === undefined
    ? ''
    : `solidTuning:${(Object.keys(DEFAULT_SOLID_TUNING) as ReadonlyArray<keyof PaintDocumentSolidTuning>)
        .map((key) => encodeCanonicalNumber(tuning[key]))
        .join(':')}`;
  return [
    `version:${encodeCanonicalNumber(document.version)}`,
    `parent:${encodeCanonicalString(document.parentLayerId)}`,
    `docrev:${encodeCanonicalNumber(document.documentRevision)}`,
    `active:${encodeCanonicalString(document.activeTrackId)}`,
    tracksTerm,
    `bg:${encodeCanonicalString(document.background.id)}`,
    clipsTerm,
    `fallback:${encodeCanonicalBackgroundFallback(document.background.fallback)}`,
    `bgvisible:${validatedBoolean(document.background.visible)}`,
    `bgrevision:${encodeCanonicalNumber(document.background.revision)}`,
    lightTerm,
    tuningTerm,
    `photo:${encodeCanonicalPhotoReference(document.photoReference)}`,
    `composite:${encodeCanonicalNumber(document.compositeRevision)}`,
  ].join('');
}

function computeDocumentRevision(document: EfxPaintDocument): string {
  return `efxdoc-${hashCanonicalPhysicalValue(encodeValidatedEfxPaintDocumentContent(document))}`;
}

/**
 * Compute the deterministic document revision for a validated
 * {@link EfxPaintDocument}. Equal content yields equal revisions regardless
 * of JSON member insertion order; empty additive collections contribute no
 * term. Throws a closed validation failure on any invalid input.
 */
export function buildEfxPaintDocumentRevision(value: unknown): string {
  return computeDocumentRevision(parseEfxPaintDocument(value));
}

/**
 * Change-detection fingerprint of the child→main document sync channel: the
 * canonical document revision PLUS the photo/reference display-preference term
 * the revision deliberately excludes PLUS the background display term
 * (260922-rd4 transform, 261012-c9a now INCLUDING the `transformLocked` lock
 * via `encodeCanonicalBackgroundDisplay`) PLUS the document `audios` term
 * (261008-ig1, LAST term — the audios member is excluded from the revision by
 * design so clip edits ship through the sync guards, never through the pixel
 * revision; T-52.5-02). Display preferences persist in the package but never
 * bump the revision (D-07 vs D-11/D-12/D-13), so the channel's two
 * change-detection points — the child's push guard and the parent's register
 * guard — compare THIS fingerprint; comparing the bare revision silently drops
 * every display-only (and clip-only) change from the sync. Term order is
 * pinned: audios stays LAST.
 */
export function buildEfxPaintDocumentSyncFingerprint(value: unknown): string {
  const document = parseEfxPaintDocument(value);
  return `${computeDocumentRevision(document)}|photoDisplay:${encodeCanonicalPhotoReferenceDisplay(document.photoReference)}|bgDisplay:${encodeCanonicalBackgroundDisplay(document.background)}|audios:${encodeCanonicalAudios(document.audios)}`;
}

/**
 * Compute the deterministic revision of one internal Paint track. Equal
 * track content yields equal revisions regardless of member order.
 */
export function buildEfxPaintTrackRevision(value: unknown): string {
  const track = parseInternalPaintTrack(value);
  const source = encodeValidatedEfxPaintTrackContent(track);
  return `track-${hashCanonicalPhysicalValue(source)}`;
}

/**
 * Compute the deterministic composite revision of a document: the
 * compositor-relevant configuration (track order, visibility, solo, opacity,
 * blend mode, background visibility and fallback). Equal configuration
 * yields equal revisions regardless of member order.
 */
export function buildEfxPaintCompositeRevision(value: unknown): string {
  const document = parseEfxPaintDocument(value);
  const orderedTracks = [...document.tracks].sort((a, b) => a.id.localeCompare(b.id));
  const tracksTerm = orderedTracks.map((track) => [
    encodeCanonicalString(track.id),
    encodeCanonicalNumber(track.order),
    validatedBoolean(track.visible),
    validatedBoolean(track.solo),
    encodeCanonicalNumber(track.opacity),
    encodeCanonicalString(track.blendMode),
  ].join('')).join('');
  const backgroundTerm = [
    encodeCanonicalString(document.background.id),
    validatedBoolean(document.background.visible),
    encodeCanonicalBackgroundFallback(document.background.fallback),
  ].join('');
  const source = `tracks:${orderedTracks.length}:${tracksTerm}bg:${backgroundTerm}`;
  return `composite-${hashCanonicalPhysicalValue(source)}`;
}
