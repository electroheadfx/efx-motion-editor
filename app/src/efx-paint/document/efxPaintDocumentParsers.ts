/**
 * Fail-closed parser for the v1.0 EFX Physic Paint document (Phase 45-01).
 *
 * Task 1 scope: happy-path reconstruction of a valid factory-produced
 * document using the copied guard primitives. Task 2 extends every record
 * level to full fail-closed behavior (allowed-key sets, version check,
 * duplicate track IDs, dangling activeTrackId, fallback union).
 *
 * The parser never allocates IDs and never normalizes malformed input.
 * Absent `frames`/`loopClips` members on a track are treated as the empty
 * collection (D-29 idiom, mirroring the roto physical model's loopClips
 * handling) so empty additive collections contribute no revision term.
 */

import { DEFAULT_SOLID_TUNING, SOLID_TUNING_BANDS } from '@efxlab/efx-watercolor';
import type { SolidTuning } from '@efxlab/efx-watercolor';
import { parsePhysicPaintRotoPhysicalDocument } from '../../components/physic-paint/roto/physicsPaintRotoPhysicalModel';
import type { PhysicPaintRotoPayloadMode } from '../../components/physic-paint/roto/physicsPaintRotoPhysicalModel';
import {
  EFX_PAINT_DOCUMENT_VERSION,
  type BackgroundFallback,
  type BackgroundTrack,
  type BlendMode,
  type CachedFrameReference,
  type DocumentSoundClip,
  type EfxPaintDocument,
  type FrameLoopClip,
  type FrameLoopClipRepeat,
  type FrameLoopClipScale,
  type InternalPaintTrack,
  normalizeGrainScale,
  normalizePaperEmboss,
  type PaintDocumentLight,
  type PaintDocumentSolidTuning,
  type PaperTexture,
  type PhotoReferenceTrack,
  type PhotoReferenceTransform,
  type SoundFadeCurve,
} from './efxPaintDocument';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>): boolean {
  return Object.keys(value).every((key) => allowed.has(key));
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isFinitePositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

// 52.5 (D-01, T-52.5-01) as retargeted by 261008-ig1: `audios` (the placed-
// clip LIST) joins the allowlist together with the unknown-members message
// below (Pitfall 5 — never one without the other). The retired singular
// `sound` member is gone: an old document carrying it throws — no shim, no
// migration (project law).
const DOCUMENT_KEYS = new Set(['version', 'parentLayerId', 'documentRevision', 'activeTrackId', 'tracks', 'background', 'light', 'paperSeed', 'solidTuning', 'photoReference', 'audios', 'compositeRevision']);
// 261008-ig1 (D-05): the audio CONTAINER allowlist — the document is the
// container, so this set names the only audio-family member a document may
// carry. Defense-in-depth: DOCUMENT_KEYS above is the primary gate; this trip-
// wire fails loudly if the two sets ever diverge.
const AUDIO_LIST_KEYS = new Set(['audios']);
const TRACK_KEYS = new Set(['id', 'name', 'order', 'visible', 'solo', 'opacity', 'blendMode', 'revision', 'frames', 'rotoPhysical', 'loopClips']);
// 260922-rd4: `transform`/`transformLocked` are the ONLY format additions —
// the background display-preference members (package-format touch is confined
// to this set + the two-member validation in parseBackgroundTrack).
const BACKGROUND_KEYS = new Set(['id', 'clips', 'fallback', 'visible', 'revision', 'transform', 'transformLocked']);
const FALLBACK_TRANSPARENT_KEYS = new Set(['mode']);
const FALLBACK_SOLID_KEYS = new Set(['mode', 'color']);
// 260923-bcm: `grainScale` is OPTIONAL on input (normalized to 1 when
// absent/invalid) — the required-members check below owns presence, the
// allowlist owns shape. quick 261222-tgt: `paperEmboss` rides the same
// optional-member idiom (normalized to 1 when absent/invalid).
const FALLBACK_PAPER_KEYS = new Set(['mode', 'texture', 'grainStrength', 'grainScale', 'paperEmboss']);
// Phase 64-05 (MED-17): the document light — OPTIONAL (absent stays absent so
// a pre-milestone project re-encodes byte-identically), present is an
// exact-member, fail-closed record. The bands mirror Engine.setLight's clamps
// (azimuth 0..360, elevation 0..90, intensity 0..4), so a persisted value can
// never disagree with the setter's law.
const LIGHT_KEYS = new Set(['azimuth', 'elevation', 'intensity']);
const LIGHT_AZIMUTH_MAX = 360;
const LIGHT_ELEVATION_MAX = 90;
const LIGHT_INTENSITY_MAX = 4;
// quick 261213-tpo (L6): the document's Solid Bristle tuning bag — OPTIONAL
// (absent stays absent so an untouched project re-encodes byte-identically),
// present is an exact-member, fail-closed record. The key set derives from
// `DEFAULT_SOLID_TUNING` (never retyped), and every field must be finite and
// inside its `SOLID_TUNING_BANDS` range — the same table the store writer and
// the engine setter clamp to, so a persisted value can never disagree with
// them.
const SOLID_TUNING_KEYS = new Set<string>(Object.keys(DEFAULT_SOLID_TUNING));
// 56-05 (PAPER-01): legacy canvas aliases + the 13-paper library ids (`paper/…`).
const PAPER_TEXTURES = new Set(['canvas1', 'canvas2', 'canvas3']);
function isPaperTextureValue(value: unknown): value is PaperTexture {
  return typeof value === 'string' && (PAPER_TEXTURES.has(value) || value.startsWith('paper/'));
}
const LOOP_CLIP_KEYS = new Set(['id', 'startFrame', 'sourceFrameRefs', 'repeat', 'sourceKind', 'revision', 'scale']);
const REPEAT_FINITE_KEYS = new Set(['mode', 'count']);
const REPEAT_INFINITE_KEYS = new Set(['mode']);
const SCALE_KEYS = new Set(['x', 'y']);
const CACHED_FRAME_REF_KEYS = new Set(['cachePath', 'width', 'height']);
const BLEND_MODES = new Set(['normal', 'screen', 'multiply', 'overlay', 'add']);
// 52-02 (D-15): the `mode` member is REMOVED from the allowlist — a legacy
// mode-bearing record throws (unknown member), never normalized or silently
// accepted (T-52-04).
const PHOTO_REFERENCE_KEYS = new Set(['id', 'sourceFrameRefs', 'revision', 'visibleInStudio', 'opacity', 'transform', 'transformLocked', 'blendMode', 'reliefDepth', 'hue', 'saturation', 'contrast', 'exposure']);
const PHOTO_TRANSFORM_KEYS = new Set(['x', 'y', 'scaleX', 'scaleY', 'rotation']);
// 261008-ig1 (D-01): the per-clip allowlist — every field required when an
// entry is present; the `audios` member itself is optional (absent -> []).
const SOUND_KEYS = new Set([
  'id',
  'sourceId',
  'sourcePath',
  'sourceRevision',
  'startFrame',
  'inFrame',
  'outFrame',
  'sourceFrames',
  'slipOffset',
  'gain',
  'fadeInFrames',
  'fadeOutFrames',
  'fadeInCurve',
  'fadeOutCurve',
  'enabled',
]);
const SOUND_FADE_CURVES = new Set<string>(['linear', 'exponential', 'logarithmic']);

function isSoundFadeCurve(value: unknown): value is SoundFadeCurve {
  return typeof value === 'string' && SOUND_FADE_CURVES.has(value);
}

function isBlendMode(value: unknown): value is BlendMode {
  return typeof value === 'string' && BLEND_MODES.has(value);
}

function parseCachedFrameReference(value: unknown): CachedFrameReference {
  if (!isPlainRecord(value)) {
    throw new Error('CachedFrameReference: expected a record.');
  }
  if (!hasOnlyKeys(value, CACHED_FRAME_REF_KEYS)) {
    throw new Error('CachedFrameReference: unknown members; expected exactly cachePath, width, height.');
  }
  if (!isNonEmptyString(value.cachePath)) {
    throw new Error('CachedFrameReference: cachePath must be a non-empty string.');
  }
  if (!isNonNegativeInteger(value.width)) {
    throw new Error('CachedFrameReference: width must be a non-negative integer.');
  }
  if (!isNonNegativeInteger(value.height)) {
    throw new Error('CachedFrameReference: height must be a non-negative integer.');
  }
  return Object.freeze({
    cachePath: value.cachePath,
    width: value.width,
    height: value.height,
  });
}

function parseFrames(value: unknown): Readonly<Record<number, CachedFrameReference>> {
  if (!isPlainRecord(value)) {
    throw new Error('InternalPaintTrack: frames must be a record.');
  }
  const frames: Record<number, CachedFrameReference> = {};
  for (const [key, frameValue] of Object.entries(value)) {
    const frameNumber = Number(key);
    if (!Number.isInteger(frameNumber) || frameNumber < 0) {
      throw new Error(`InternalPaintTrack: invalid frame key "${key}".`);
    }
    frames[frameNumber] = parseCachedFrameReference(frameValue);
  }
  return Object.freeze(frames);
}

function parseFrameLoopClip(value: unknown): FrameLoopClip {
  if (!isPlainRecord(value)) {
    throw new Error('FrameLoopClip: expected a record.');
  }
  if (!hasOnlyKeys(value, LOOP_CLIP_KEYS)) {
    throw new Error('FrameLoopClip: unknown members; expected exactly id, startFrame, sourceFrameRefs, repeat, sourceKind, revision.');
  }
  if (!isNonEmptyString(value.id)) {
    throw new Error('FrameLoopClip: id must be a non-empty string.');
  }
  if (!isNonNegativeInteger(value.startFrame)) {
    throw new Error('FrameLoopClip: startFrame must be a non-negative integer.');
  }
  if (!Array.isArray(value.sourceFrameRefs) || !value.sourceFrameRefs.every(isNonEmptyString)) {
    throw new Error('FrameLoopClip: sourceFrameRefs must be an array of non-empty strings.');
  }
  if (!isPlainRecord(value.repeat)) {
    throw new Error('FrameLoopClip: repeat must be a record.');
  }
  let repeat: FrameLoopClipRepeat;
  if (value.repeat.mode === 'finite') {
    if (!hasOnlyKeys(value.repeat, REPEAT_FINITE_KEYS)) {
      throw new Error('FrameLoopClip: finite repeat must contain exactly mode, count.');
    }
    if (!isNonNegativeInteger(value.repeat.count)) {
      throw new Error('FrameLoopClip: finite repeat requires a non-negative integer count.');
    }
    repeat = Object.freeze({ mode: 'finite' as const, count: value.repeat.count });
  } else if (value.repeat.mode === 'infinite') {
    if (!hasOnlyKeys(value.repeat, REPEAT_INFINITE_KEYS)) {
      throw new Error('FrameLoopClip: infinite repeat must contain exactly mode.');
    }
    repeat = Object.freeze({ mode: 'infinite' as const });
  } else {
    throw new Error('FrameLoopClip: repeat.mode must be finite or infinite.');
  }
  if (value.sourceKind !== 'playscript-hold' && value.sourceKind !== 'imported-background') {
    throw new Error('FrameLoopClip: sourceKind must be playscript-hold or imported-background.');
  }
  if (!isNonNegativeInteger(value.revision)) {
    throw new Error('FrameLoopClip: revision must be a non-negative integer.');
  }
  // 49-06 (UAT round 9): the scale is OPTIONAL — a clip without it (older
  // documents) defaults to 100/100 (contain-fit, no deformation). When present
  // it must be a record with finite positive x/y percentages.
  let scale: FrameLoopClipScale;
  if (value.scale === undefined) {
    scale = Object.freeze({ x: 100, y: 100 });
  } else {
    if (!isPlainRecord(value.scale) || !hasOnlyKeys(value.scale, SCALE_KEYS)) {
      throw new Error('FrameLoopClip: scale must contain exactly x, y.');
    }
    if (!isFinitePositiveNumber(value.scale.x) || !isFinitePositiveNumber(value.scale.y)) {
      throw new Error('FrameLoopClip: scale x/y must be finite positive numbers.');
    }
    scale = Object.freeze({ x: value.scale.x, y: value.scale.y });
  }
  return Object.freeze({
    id: value.id,
    startFrame: value.startFrame,
    sourceFrameRefs: Object.freeze([...value.sourceFrameRefs]),
    repeat,
    sourceKind: value.sourceKind,
    revision: value.revision,
    scale,
  });
}

function parseLoopClips(value: unknown): readonly FrameLoopClip[] {
  if (!Array.isArray(value)) {
    throw new Error('InternalPaintTrack: loopClips must be an array.');
  }
  return Object.freeze(value.map(parseFrameLoopClip));
}

export function parseInternalPaintTrack(
  value: unknown,
  payloadMode: PhysicPaintRotoPayloadMode = 'runtime',
): InternalPaintTrack {
  if (!isPlainRecord(value)) {
    throw new Error('InternalPaintTrack: expected a record.');
  }
  if (!hasOnlyKeys(value, TRACK_KEYS)) {
    throw new Error('InternalPaintTrack: unknown members; expected exactly id, name, order, visible, solo, opacity, blendMode, revision, frames, rotoPhysical, loopClips.');
  }
  if (!isNonEmptyString(value.id)) {
    throw new Error('InternalPaintTrack: id must be a non-empty string.');
  }
  if (!isNonEmptyString(value.name)) {
    throw new Error('InternalPaintTrack: name must be a non-empty string.');
  }
  if (!isNonNegativeInteger(value.order)) {
    throw new Error('InternalPaintTrack: order must be a non-negative integer.');
  }
  if (typeof value.visible !== 'boolean') {
    throw new Error('InternalPaintTrack: visible must be a boolean.');
  }
  if (typeof value.solo !== 'boolean') {
    throw new Error('InternalPaintTrack: solo must be a boolean.');
  }
  if (typeof value.opacity !== 'number' || !Number.isFinite(value.opacity)) {
    throw new Error('InternalPaintTrack: opacity must be a finite number.');
  }
  if (!isBlendMode(value.blendMode)) {
    throw new Error('InternalPaintTrack: blendMode must be one of normal, screen, multiply, overlay, add.');
  }
  if (!isNonNegativeInteger(value.revision)) {
    throw new Error('InternalPaintTrack: revision must be a non-negative integer.');
  }
  // 52.2-02 (D-07, Law 1): the callers that read a PERSISTED layer sub-file off
  // disk select the persisted payload mode, and this branch is the one place it
  // is enforced — a persisted layer carrying an inline raster payload in EITHER
  // roto collection (realKeyRecords or groupOverrideRecords) is refused here.
  // The default mode stays 'runtime': this same entry point validates a LIVE
  // in-memory document on the save, fingerprint and launch paths, which carries
  // bytes until the save funnel projects it onto media references.
  const rotoPhysical = value.rotoPhysical === null
    ? null
    : parsePhysicPaintRotoPhysicalDocument(value.rotoPhysical, payloadMode);
  return Object.freeze({
    id: value.id,
    name: value.name,
    order: value.order,
    visible: value.visible,
    solo: value.solo,
    opacity: value.opacity,
    blendMode: value.blendMode,
    revision: value.revision,
    frames: value.frames === undefined ? Object.freeze({}) : parseFrames(value.frames),
    rotoPhysical,
    loopClips: value.loopClips === undefined ? Object.freeze([]) : parseLoopClips(value.loopClips),
  });
}

function parseBackgroundFallback(value: unknown): BackgroundFallback {
  if (!isPlainRecord(value)) {
    throw new Error('BackgroundTrack: fallback must be a record.');
  }
  if (value.mode === 'transparent') {
    if (!hasOnlyKeys(value, FALLBACK_TRANSPARENT_KEYS)) {
      throw new Error('BackgroundTrack: transparent fallback must contain exactly mode.');
    }
    return Object.freeze({ mode: 'transparent' as const });
  }
  if (value.mode === 'solid') {
    if (!hasOnlyKeys(value, FALLBACK_SOLID_KEYS)) {
      throw new Error('BackgroundTrack: solid fallback must contain exactly mode, color.');
    }
    if (!isNonEmptyString(value.color)) {
      throw new Error('BackgroundTrack: solid fallback requires a color string.');
    }
    return Object.freeze({ mode: 'solid' as const, color: value.color });
  }
  if (value.mode === 'paper') {
    // 260923-bcm: allowlist-only membership (grainScale optional) + explicit
    // required-members presence — no exact-count check any more.
    const required: readonly string[] = ['mode', 'texture', 'grainStrength'];
    if (!hasOnlyKeys(value, FALLBACK_PAPER_KEYS) || required.some((key) => !(key in value))) {
      throw new Error('BackgroundTrack: paper fallback must contain mode, texture, grainStrength (grainScale and paperEmboss optional) and no other members.');
    }
    if (!isPaperTextureValue(value.texture)) {
      throw new Error('BackgroundTrack: paper fallback texture must be canvas1, canvas2, canvas3, or a paper/<id> library texture.');
    }
    if (typeof value.grainStrength !== 'number' || !Number.isFinite(value.grainStrength) || value.grainStrength < 0) {
      throw new Error('BackgroundTrack: paper fallback grainStrength must be a finite non-negative number.');
    }
    return Object.freeze({
      mode: 'paper' as const,
      texture: value.texture as PaperTexture,
      grainStrength: value.grainStrength,
      // T-260923-01: absent/invalid scale normalizes to 1 — never thrown, never NaN.
      grainScale: normalizeGrainScale(value.grainScale),
      // quick 261222-tgt: absent/invalid paper emboss normalizes to 1.
      paperEmboss: normalizePaperEmboss(value.paperEmboss),
    });
  }
  throw new Error('BackgroundTrack: fallback.mode must be transparent, solid, or paper.');
}

function parseBackgroundTrack(value: unknown): BackgroundTrack {
  if (!isPlainRecord(value)) {
    throw new Error('BackgroundTrack: expected a record.');
  }
  if (!hasOnlyKeys(value, BACKGROUND_KEYS)) {
    throw new Error('BackgroundTrack: unknown members; expected exactly id, clips, fallback, visible, revision, transform, transformLocked.');
  }
  if (!isNonEmptyString(value.id)) {
    throw new Error('BackgroundTrack: id must be a non-empty string.');
  }
  if (!Array.isArray(value.clips)) {
    throw new Error('BackgroundTrack: clips must be an array.');
  }
  if (typeof value.visible !== 'boolean') {
    throw new Error('BackgroundTrack: visible must be a boolean.');
  }
  if (!isNonNegativeInteger(value.revision)) {
    throw new Error('BackgroundTrack: revision must be a non-negative integer.');
  }
  // 260922-rd4: the transform REUSES the photo-transform validator (one
  // transform type, one validation idiom — never a second hand-written
  // finite-number check). Absent → identity so documents predating the member
  // normalize (D-29 idiom); present → fail-closed exact-member record.
  const transform = value.transform === undefined
    ? Object.freeze({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 })
    : parsePhotoReferenceTransform(value.transform);
  if (value.transformLocked !== undefined && typeof value.transformLocked !== 'boolean') {
    throw new Error('BackgroundTrack: transformLocked must be a boolean.');
  }
  const transformLocked = value.transformLocked === undefined ? true : value.transformLocked;
  return Object.freeze({
    id: value.id,
    clips: Object.freeze(value.clips.map(parseFrameLoopClip)),
    fallback: parseBackgroundFallback(value.fallback),
    visible: value.visible,
    revision: value.revision,
    transform,
    transformLocked,
  });
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parsePhotoReferenceTransform(value: unknown): PhotoReferenceTransform {
  if (!isPlainRecord(value)) {
    throw new Error('PhotoReferenceTrack: transform must be a record.');
  }
  if (!hasOnlyKeys(value, PHOTO_TRANSFORM_KEYS) || Object.keys(value).length !== PHOTO_TRANSFORM_KEYS.size) {
    throw new Error('PhotoReferenceTrack: transform must contain exactly x, y, scaleX, scaleY, rotation.');
  }
  if (!isFiniteNumber(value.x)) {
    throw new Error('PhotoReferenceTrack: transform.x must be a finite number.');
  }
  if (!isFiniteNumber(value.y)) {
    throw new Error('PhotoReferenceTrack: transform.y must be a finite number.');
  }
  if (!isFiniteNumber(value.scaleX)) {
    throw new Error('PhotoReferenceTrack: transform.scaleX must be a finite number.');
  }
  if (!isFiniteNumber(value.scaleY)) {
    throw new Error('PhotoReferenceTrack: transform.scaleY must be a finite number.');
  }
  if (!isFiniteNumber(value.rotation)) {
    throw new Error('PhotoReferenceTrack: transform.rotation must be a finite number.');
  }
  return Object.freeze({
    x: value.x,
    y: value.y,
    scaleX: value.scaleX,
    scaleY: value.scaleY,
    rotation: value.rotation,
  });
}

function parsePhotoReferenceTrack(value: unknown): PhotoReferenceTrack {
  if (!isPlainRecord(value)) {
    throw new Error('PhotoReferenceTrack: expected a record.');
  }
  if (!hasOnlyKeys(value, PHOTO_REFERENCE_KEYS)) {
    throw new Error('PhotoReferenceTrack: unknown members; expected exactly id, sourceFrameRefs, revision, visibleInStudio, opacity, transform, transformLocked, blendMode, reliefDepth, hue, saturation, contrast, exposure.');
  }
  if (!isNonEmptyString(value.id)) {
    throw new Error('PhotoReferenceTrack: id must be a non-empty string.');
  }
  if (!Array.isArray(value.sourceFrameRefs) || !value.sourceFrameRefs.every(isNonEmptyString)) {
    throw new Error('PhotoReferenceTrack: sourceFrameRefs must be an array of non-empty strings.');
  }
  if (!isNonNegativeInteger(value.revision)) {
    throw new Error('PhotoReferenceTrack: revision must be a non-negative integer.');
  }
  if (typeof value.visibleInStudio !== 'boolean') {
    throw new Error('PhotoReferenceTrack: visibleInStudio must be a boolean.');
  }
  if (typeof value.opacity !== 'number' || !Number.isFinite(value.opacity) || value.opacity < 0 || value.opacity > 1) {
    throw new Error('PhotoReferenceTrack: opacity must be a finite number between 0 and 1.');
  }
  if (typeof value.transformLocked !== 'boolean') {
    throw new Error('PhotoReferenceTrack: transformLocked must be a boolean.');
  }
  // 261218-vgz: missing blendMode (legacy document JSON) defaults to 'normal'.
  const blendMode = value.blendMode === undefined ? 'normal' : value.blendMode;
  if (!isBlendMode(blendMode)) {
    throw new Error('PhotoReferenceTrack: blendMode must be one of normal, screen, multiply, overlay, add.');
  }
  // Phase 67 D-01/D-02: missing reliefDepth (legacy document JSON) defaults to 1.
  const reliefDepth = value.reliefDepth === undefined ? 1 : value.reliefDepth;
  if (typeof reliefDepth !== 'number' || !Number.isFinite(reliefDepth) || reliefDepth < 0 || reliefDepth > 1) {
    throw new Error('PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.');
  }
  // 67-UAT-2 colour grade: missing fields (legacy document JSON) default to the
  // neutral 0.
  const hue = value.hue === undefined ? 0 : value.hue;
  if (typeof hue !== 'number' || !Number.isFinite(hue) || hue < -180 || hue > 180) {
    throw new Error('PhotoReferenceTrack: hue must be a finite number between -180 and 180.');
  }
  const saturation = value.saturation === undefined ? 0 : value.saturation;
  if (typeof saturation !== 'number' || !Number.isFinite(saturation) || saturation < -1 || saturation > 1) {
    throw new Error('PhotoReferenceTrack: saturation must be a finite number between -1 and 1.');
  }
  const contrast = value.contrast === undefined ? 0 : value.contrast;
  if (typeof contrast !== 'number' || !Number.isFinite(contrast) || contrast < -1 || contrast > 1) {
    throw new Error('PhotoReferenceTrack: contrast must be a finite number between -1 and 1.');
  }
  const exposure = value.exposure === undefined ? 0 : value.exposure;
  if (typeof exposure !== 'number' || !Number.isFinite(exposure) || exposure < -2 || exposure > 2) {
    throw new Error('PhotoReferenceTrack: exposure must be a finite number between -2 and 2.');
  }
  return Object.freeze({
    id: value.id,
    sourceFrameRefs: Object.freeze([...value.sourceFrameRefs]),
    revision: value.revision,
    visibleInStudio: value.visibleInStudio,
    opacity: value.opacity,
    transform: parsePhotoReferenceTransform(value.transform),
    transformLocked: value.transformLocked,
    blendMode,
    reliefDepth,
    hue,
    saturation,
    contrast,
    exposure,
  });
}

/**
 * Parse ONE placed sound clip entry (261008-ig1 / 52.5 D-01, T-52.5-01):
 * fail-closed against the SOUND_KEYS allowlist — an unknown member throws,
 * never silently hydrates. `sourcePath` is the absolute on-disk path carried
 * verbatim (261009-ofk disk-reference law) — the parser judges shape; the
 * efxasset read boundary judges what the path may resolve to.
 */
function parseDocumentSound(value: unknown): DocumentSoundClip {
  if (!isPlainRecord(value)) {
    throw new Error('DocumentSoundClip: expected a record.');
  }
  if (!hasOnlyKeys(value, SOUND_KEYS)) {
    throw new Error('DocumentSoundClip: unknown members; expected exactly id, sourceId, sourcePath, sourceRevision, startFrame, inFrame, outFrame, sourceFrames, slipOffset, gain, fadeInFrames, fadeOutFrames, fadeInCurve, fadeOutCurve, enabled.');
  }
  if (!isNonEmptyString(value.id)) {
    throw new Error('DocumentSoundClip: id must be a non-empty string.');
  }
  if (!isNonEmptyString(value.sourceId)) {
    throw new Error('DocumentSoundClip: sourceId must be a non-empty string.');
  }
  if (!isNonEmptyString(value.sourcePath)) {
    throw new Error('DocumentSoundClip: sourcePath must be a non-empty string.');
  }
  if (!isNonNegativeInteger(value.sourceRevision)) {
    throw new Error('DocumentSoundClip: sourceRevision must be a non-negative integer.');
  }
  if (!isNonNegativeInteger(value.startFrame)) {
    throw new Error('DocumentSoundClip: startFrame must be a non-negative integer.');
  }
  if (!isNonNegativeInteger(value.inFrame)) {
    throw new Error('DocumentSoundClip: inFrame must be a non-negative integer.');
  }
  if (!isNonNegativeInteger(value.outFrame)) {
    throw new Error('DocumentSoundClip: outFrame must be a non-negative integer.');
  }
  // Clean break (261010-ht0 F4): sourceFrames is a REQUIRED positive integer —
  // the engine-frame length of the source file. No legacy defaulting on parse.
  if (typeof value.sourceFrames !== 'number' || !Number.isInteger(value.sourceFrames) || value.sourceFrames < 1) {
    throw new Error('DocumentSoundClip: sourceFrames must be a positive integer.');
  }
  // Clean break (261010-en9 R6): slipOffset is a REQUIRED integer — negatives
  // are legal (slip may move either way). No legacy defaulting on parse.
  if (typeof value.slipOffset !== 'number' || !Number.isInteger(value.slipOffset)) {
    throw new Error('DocumentSoundClip: slipOffset must be an integer.');
  }
  if (typeof value.gain !== 'number' || !Number.isInteger(value.gain) || value.gain < -100 || value.gain > 100) {
    throw new Error('DocumentSoundClip: gain must be an integer between -100 and 100.');
  }
  if (!isNonNegativeInteger(value.fadeInFrames)) {
    throw new Error('DocumentSoundClip: fadeInFrames must be a non-negative integer.');
  }
  if (!isNonNegativeInteger(value.fadeOutFrames)) {
    throw new Error('DocumentSoundClip: fadeOutFrames must be a non-negative integer.');
  }
  if (!isSoundFadeCurve(value.fadeInCurve)) {
    throw new Error('DocumentSoundClip: fadeInCurve must be linear, exponential, or logarithmic.');
  }
  if (!isSoundFadeCurve(value.fadeOutCurve)) {
    throw new Error('DocumentSoundClip: fadeOutCurve must be linear, exponential, or logarithmic.');
  }
  if (typeof value.enabled !== 'boolean') {
    throw new Error('DocumentSoundClip: enabled must be a boolean.');
  }
  return Object.freeze({
    id: value.id,
    sourceId: value.sourceId,
    sourcePath: value.sourcePath,
    sourceRevision: value.sourceRevision,
    startFrame: value.startFrame,
    inFrame: value.inFrame,
    outFrame: value.outFrame,
    sourceFrames: value.sourceFrames,
    slipOffset: value.slipOffset,
    gain: value.gain,
    fadeInFrames: value.fadeInFrames,
    fadeOutFrames: value.fadeOutFrames,
    fadeInCurve: value.fadeInCurve,
    fadeOutCurve: value.fadeOutCurve,
    enabled: value.enabled,
  });
}

/**
 * Parse the `audios` container (261008-ig1, D-01): absent -> `[]` (A2, no
 * version bump); any non-array value throws (fail-closed — never coerced,
 * never treated as the retired singleton). Every entry runs the full
 * SOUND_KEYS fail-closed parse above; the frozen output preserves ARRAY ORDER
 * (canonical order for the fingerprint/save tokens).
 */
function parseDocumentAudios(value: unknown): readonly DocumentSoundClip[] {
  if (value === undefined) return Object.freeze([]);
  if (!Array.isArray(value)) {
    throw new Error('EfxPaintDocument: audios must be an array.');
  }
  return Object.freeze(value.map((entry) => parseDocumentSound(entry)));
}

/**
 * Phase 64-05 (MED-17): normalize the OPTIONAL document light. Absent returns
 * `undefined` — never a manufactured default (the reader resolves the engine's
 * `DEFAULT_LIGHT`), so an absent member stays truly absent through parse and
 * re-encode. Present is a fail-closed exact-member record: `null` is NOT
 * absence, an unknown member throws, a missing member throws, and every number
 * must be finite and inside the engine setter's clamp bands. Returns a frozen
 * record.
 */
export function normalizeDocumentLight(value: unknown): PaintDocumentLight | undefined {
  if (value === undefined) return undefined;
  if (!isPlainRecord(value)) {
    throw new Error('EfxPaintDocument: light must be a record of azimuth, elevation and intensity.');
  }
  const unknown = Object.keys(value).filter((key) => !LIGHT_KEYS.has(key));
  if (unknown.length > 0) {
    throw new Error(`EfxPaintDocument: light has unknown members (${unknown.join(', ')}); expected exactly azimuth, elevation, intensity.`);
  }
  for (const key of LIGHT_KEYS) {
    if (!(key in value)) {
      throw new Error(`EfxPaintDocument: light is missing member "${key}".`);
    }
  }
  const { azimuth, elevation, intensity } = value;
  if (typeof azimuth !== 'number' || !Number.isFinite(azimuth)) {
    throw new Error('EfxPaintDocument: light.azimuth must be a finite number.');
  }
  if (typeof elevation !== 'number' || !Number.isFinite(elevation)) {
    throw new Error('EfxPaintDocument: light.elevation must be a finite number.');
  }
  if (typeof intensity !== 'number' || !Number.isFinite(intensity)) {
    throw new Error('EfxPaintDocument: light.intensity must be a finite number.');
  }
  if (azimuth < 0 || azimuth > LIGHT_AZIMUTH_MAX) {
    throw new Error(`EfxPaintDocument: light.azimuth must be within 0..${LIGHT_AZIMUTH_MAX} degrees.`);
  }
  if (elevation < 0 || elevation > LIGHT_ELEVATION_MAX) {
    throw new Error(`EfxPaintDocument: light.elevation must be within 0..${LIGHT_ELEVATION_MAX} degrees.`);
  }
  if (intensity < 0 || intensity > LIGHT_INTENSITY_MAX) {
    throw new Error(`EfxPaintDocument: light.intensity must be within 0..${LIGHT_INTENSITY_MAX}.`);
  }
  return Object.freeze({ azimuth, elevation, intensity });
}

/**
 * Phase 64-21 (MED-02): normalize the OPTIONAL document sheet seed. Absent
 * returns `undefined` — never a manufactured default (the reader resolves
 * `derivePaperSeed(layerId)`), so an absent member stays truly absent through
 * parse and re-encode. Present is fail-closed: `null` is NOT absence, a
 * non-number throws, and the number must be finite and inside the engine's
 * `[0, 1)` seed band. The return is a plain number — nothing to freeze.
 */
export function normalizeDocumentPaperSeed(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('EfxPaintDocument: paperSeed must be a finite number.');
  }
  if (value < 0 || value >= 1) {
    throw new Error('EfxPaintDocument: paperSeed must be within [0, 1).');
  }
  return value;
}

/**
 * quick 261213-tpo (L6): normalize the OPTIONAL document Solid Bristle tuning
 * bag. Absent returns `undefined` — never a manufactured default (the reader
 * resolves the engine's `DEFAULT_SOLID_TUNING`), so an absent member stays
 * truly absent through parse and re-encode. Present is a fail-closed
 * exact-member record: `null` is NOT absence, an unknown member throws, a
 * missing member throws, and every field must be a finite number inside its
 * `SOLID_TUNING_BANDS` range. Returns a frozen record.
 */
export function normalizeDocumentSolidTuning(
  value: unknown,
): PaintDocumentSolidTuning | undefined {
  if (value === undefined) return undefined;
  if (!isPlainRecord(value)) {
    throw new Error('EfxPaintDocument: solidTuning must be a record of the SolidTuning members.');
  }
  const unknown = Object.keys(value).filter((key) => !SOLID_TUNING_KEYS.has(key));
  if (unknown.length > 0) {
    throw new Error(`EfxPaintDocument: solidTuning has unknown members (${unknown.join(', ')}); expected exactly the SolidTuning members.`);
  }
  for (const key of SOLID_TUNING_KEYS) {
    if (!(key in value)) {
      throw new Error(`EfxPaintDocument: solidTuning is missing member "${key}".`);
    }
  }
  const tuning = {} as Record<keyof SolidTuning, number>;
  for (const key of SOLID_TUNING_KEYS) {
    const field = value[key];
    if (typeof field !== 'number' || !Number.isFinite(field)) {
      throw new Error(`EfxPaintDocument: solidTuning.${key} must be a finite number.`);
    }
    const band = SOLID_TUNING_BANDS[key as keyof SolidTuning];
    if (field < band.min || field > band.max) {
      throw new Error(`EfxPaintDocument: solidTuning.${key} must be within ${band.min}..${band.max}.`);
    }
    tuning[key as keyof SolidTuning] = field;
  }
  return Object.freeze(tuning) as PaintDocumentSolidTuning;
}

/**
 * Reconstruct a validated {@link EfxPaintDocument} from untrusted input.
 *
 * Throws a closed validation failure on any invalid input; caller-owned
 * data is never mutated; no ID is ever allocated by this parser.
 *
 * `payloadMode` selects the roto payload reading (52.2-02, D-07): the default
 * `'runtime'` validates a live in-memory document — the shape every save,
 * fingerprint, launch and transport caller holds, whose real-key payloads carry
 * their raster inline. The on-disk READ door (`loadEfxPaintDocuments` in
 * `efxPaintPersistence.ts`) selects `'reference-only'`, which is the phase's
 * Law 1 enforcement: a persisted layer carrying an inline raster payload in
 * either roto collection is refused. No runtime caller passes it.
 */
export function parseEfxPaintDocument(
  value: unknown,
  payloadMode: PhysicPaintRotoPayloadMode = 'runtime',
): EfxPaintDocument {
  if (!isPlainRecord(value)) {
    throw new Error('EfxPaintDocument: expected a record.');
  }
  if (!hasOnlyKeys(value, DOCUMENT_KEYS)) {
    throw new Error('EfxPaintDocument: unknown members; expected exactly version, parentLayerId, documentRevision, activeTrackId, tracks, background, light, paperSeed, solidTuning, photoReference, audios, compositeRevision.');
  }
  // 261008-ig1 (D-05) container tripwire: any audio-family member present must
  // be inside AUDIO_LIST_KEYS. DOCUMENT_KEYS already rejects the retired
  // singular `sound`; this keeps the two sets honest if they ever drift.
  for (const key of ['audios', 'sound']) {
    if (key in value && !AUDIO_LIST_KEYS.has(key)) {
      throw new Error(`EfxPaintDocument: unknown audio container member "${key}"; expected exactly audios.`);
    }
  }
  if (value.version !== EFX_PAINT_DOCUMENT_VERSION) {
    throw new Error(`EfxPaintDocument: unsupported version ${String(value.version)}; expected ${EFX_PAINT_DOCUMENT_VERSION}.`);
  }
  if (!isNonEmptyString(value.parentLayerId)) {
    throw new Error('EfxPaintDocument: parentLayerId must be a non-empty string.');
  }
  if (!isNonNegativeInteger(value.documentRevision)) {
    throw new Error('EfxPaintDocument: documentRevision must be a non-negative integer.');
  }
  if (!isNonNegativeInteger(value.compositeRevision)) {
    throw new Error('EfxPaintDocument: compositeRevision must be a non-negative integer.');
  }
  if (!Array.isArray(value.tracks)) {
    throw new Error('EfxPaintDocument: tracks must be an array.');
  }
  if (!isNonEmptyString(value.activeTrackId)) {
    throw new Error('EfxPaintDocument: activeTrackId must be a non-empty string.');
  }
  const tracks = Object.freeze(value.tracks.map((track) => parseInternalPaintTrack(track, payloadMode)));
  const seenTrackIds = new Set<string>();
  for (const track of tracks) {
    if (seenTrackIds.has(track.id)) {
      throw new Error(`EfxPaintDocument: duplicate track id "${track.id}".`);
    }
    seenTrackIds.add(track.id);
  }
  if (!tracks.some((track) => track.id === value.activeTrackId)) {
    throw new Error(`EfxPaintDocument: activeTrackId "${value.activeTrackId}" does not match any track id.`);
  }
  // Phase 64-05 (MED-17): the OPTIONAL light. The spread keeps an absent
  // member TRULY absent — an explicit `undefined` key would break the
  // byte-identity law for untouched pre-milestone projects.
  const light = normalizeDocumentLight(value.light);
  // Phase 64-21 (MED-02): the OPTIONAL sheet seed — same conditional-spread
  // form, so an absent member stays truly absent through parse and re-encode.
  const paperSeed = normalizeDocumentPaperSeed(value.paperSeed);
  // quick 261213-tpo (L6): the OPTIONAL Solid Bristle tuning bag — same
  // conditional-spread form, so an absent member stays truly absent.
  const solidTuning = normalizeDocumentSolidTuning(value.solidTuning);
  return Object.freeze({
    version: EFX_PAINT_DOCUMENT_VERSION,
    parentLayerId: value.parentLayerId,
    documentRevision: value.documentRevision,
    activeTrackId: value.activeTrackId,
    tracks,
    background: parseBackgroundTrack(value.background),
    ...(light === undefined ? {} : { light }),
    ...(paperSeed === undefined ? {} : { paperSeed }),
    ...(solidTuning === undefined ? {} : { solidTuning }),
    photoReference: value.photoReference === null ? null : parsePhotoReferenceTrack(value.photoReference),
    // 261008-ig1 (D-01, A2): optional member — absent normalizes to []. A
    // non-array (including null) throws — fail-closed, never coerced.
    audios: parseDocumentAudios(value.audios),
    compositeRevision: value.compositeRevision,
  });
}
