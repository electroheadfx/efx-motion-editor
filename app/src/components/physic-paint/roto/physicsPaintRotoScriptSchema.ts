import type { PaintStroke } from '../types/paintCore';
import type { BrushPackSnapshot, HostScriptRefusal, StudioPoint, StudioScriptEnvelope, StudioStroke } from '@efxlab/efx-paint-host';
import { classifyEnvelopeParseFailure } from '@efxlab/efx-paint-host';
import type {
  AquarelleDryEvent,
  AquarellePayloadEvent,
  AquarellePhotoEvent,
  AquarelleStrokePayload,
} from '@efxlab/efx-watercolor/payload';
import { AQUARELLE_TOOLS, isAquarelleDryEvent, isAquarellePhotoEvent } from '@efxlab/efx-watercolor/payload';
import { buildBrushPackSnapshot, parseBrushPackSnapshot, PHOTO_TIPS_COUNT_MAX, PHOTO_TIPS_COUNT_MIN, PHOTO_TIPS_MAX_COLORS, SOLID_PRESSURE_SIZE_MAX, TIP_OFFSET_MAX, type AquarelleTip } from '@efxlab/efx-watercolor';
import type { PhysicPaintRotoBackgroundMetadata } from '../../../types/physicPaint';
import { isGrainScaleValue, isPaperEmbossValue } from '../../../efx-paint/document/efxPaintDocument';
import { aquarelleUvToEnginePixel } from '../engine/aquarelleStrokeBridge';
import type { RecordedStrokeGroup, RotoPaintScript } from './physicsPaintRotoScriptClipboard';

/** On-disk envelope kind (host law). The legacy kind is refused, never produced. */
export const ROTO_SCRIPT_KIND = 'efx-studio-paint-script' as const;
/**
 * The retired Brush engine identity. After engine-1 removal it is kept ONLY to
 * CLASSIFY an old envelope as refused — it never builds or accepts a document.
 */
export const ROTO_SCRIPT_LEGACY_ENGINE_ID = 'efx-physic-paint' as const;
/** The ONE produced on-disk engine identity. */
export const ROTO_SCRIPT_ENGINE_ID_AQUARELLE = 'efx-watercolor' as const;
export const ROTO_SCRIPT_SCHEMA_VERSION = 1 as const;
export const ROTO_SCRIPT_EXTENSION = '.efx-roto-script.json' as const;
export const ROTO_SCRIPT_LIMITS = {
  fileBytes: 16 * 1024 * 1024,
  nameCharacters: 120,
  metadataCharacters: 256,
  brushes: 2_000,
  continuationsPerBrush: 600,
  pointsPerBrush: 50_000,
  totalPoints: 250_000,
  thumbnailBytes: 512 * 1024,
  thumbnailWidth: 96,
  thumbnailHeight: 64,
} as const;

/** Watercolor diffusion cap policy (D-20) — stays in the codec, never in host time/. */
const DIFFUSION_CAP = 600;

export interface PersistedRotoScriptThumbnailV1 {
  mimeType: 'image/webp';
  width: number;
  height: number;
  quality: number;
  dataUrl: string;
}

export interface PersistedRotoScriptSourceV1 {
  projectName: string;
  layerId: string;
  layerName: string;
  sourceFrame: number;
  displayFrame: number;
  width: number;
  height: number;
  background: PhysicPaintRotoBackgroundMetadata;
}

/**
 * THE saved script shape (D-13): StudioScriptEnvelope + engineId. The engine
 * slot is `AquarelleStrokePayload` for paint strokes, `AquarelleDryEvent`
 * for the distinguished Dry markers (D-16), and `AquarellePhotoEvent` for
 * the distinguished Photo placement markers (quick 261217-s2u).
 */
export type PersistedRotoScriptAquarelleV1 = Omit<
  StudioScriptEnvelope<AquarelleStrokePayload | AquarelleDryEvent | AquarellePhotoEvent>,
  'source' | 'engineId'
> & {
  engineId: typeof ROTO_SCRIPT_ENGINE_ID_AQUARELLE;
  source: PersistedRotoScriptSourceV1;
};

/**
 * Compatibility alias for the one surviving envelope — `lib/ipc.ts` and
 * `types/physicPaint.ts` still name the historical types. Both now resolve to
 * the watercolor document; there is no second engine shape to union with.
 */
export type PersistedRotoScriptV1 = PersistedRotoScriptAquarelleV1;
export type PersistedRotoScriptAnyV1 = PersistedRotoScriptAquarelleV1;

export interface RotoScriptLibraryRow {
  id: string;
  revision: string;
  /** SHA-256 of the exact managed file bytes retained by durable Action transactions. */
  integritySha256: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  source: PersistedRotoScriptSourceV1;
  thumbnail: PersistedRotoScriptThumbnailV1;
  brushCount: number;
  /**
   * D-16: present when this row is a clean-break / unreadable refused row.
   * The row stays listed so the user can delete it explicitly — never dropped.
   */
  readonly refusal?: HostScriptRefusal['code'];
}

export type RotoScriptParseResult =
  | { ok: true; document: PersistedRotoScriptAquarelleV1 }
  | { ok: false; refusal: HostScriptRefusal };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/**
 * The ONE inline image carrier of a script (D-14): the thumbnail. A custom
 * tip travels as METADATA only (quick 261116-inu) — its mask lives in the
 * machine brush library, never in the script file.
 */
export const ROTO_SCRIPT_WEBP_PREFIX = 'data:image/webp;base64,';

export function isCanonicalRotoScriptId(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

export function managedRotoScriptFilename(id: string): string {
  if (!isCanonicalRotoScriptId(id)) throw new Error('Invalid Roto script ID');
  return `${id}${ROTO_SCRIPT_EXTENSION}`;
}

export function normalizeRotoScriptName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.normalize('NFC').trim();
  if (!normalized || Array.from(normalized).length > ROTO_SCRIPT_LIMITS.nameCharacters || /[\x00-\x1f\x7f]/u.test(normalized)) return null;
  return normalized;
}

/** D-16: refused rows stay listed; load is blocked, delete remains the user's action. */
export function isRefusedRotoScriptRow(row: Pick<RotoScriptLibraryRow, 'refusal'>): boolean {
  return row.refusal !== undefined;
}

/**
 * Serialize the aquarelle payload timeline into the ONE envelope. Each stroke
 * event rides the vendor projection (UV pts + engine payload) with the envelope
 * brushId stamped to the aquarelle engine id and cuisson forced 0 —
 * diffusionFrames lives only in `engine.diffusionFrames`. Dry events persist as
 * distinguished stroke entries (D-16).
 */
export function serializeAquarelleRotoScript(input: {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  source: PersistedRotoScriptSourceV1;
  thumbnail: PersistedRotoScriptThumbnailV1;
  events: readonly AquarellePayloadEvent[];
  /**
   * The script carrier's brush entries (63-08 / TIP-14 / quick 261116-inu):
   * each CUSTOM tip the script references, as METADATA only (id, name,
   * multipliers) — no mask bytes, no `asset` ref. The library owns the
   * textures; a missing one falls back to the response tip at replay. The
   * pack law validates the entry shape.
   */
  brushEntries?: readonly AquarelleTip[];
}): PersistedRotoScriptAquarelleV1 {
  const strokes: StudioStroke<AquarelleStrokePayload | AquarelleDryEvent | AquarellePhotoEvent>[] = [];
  for (const event of input.events) {
    if (isAquarelleDryEvent(event)) {
      strokes.push({
        pts: [],
        ticks: 0,
        cuisson: 0,
        motion: null,
        brushId: ROTO_SCRIPT_ENGINE_ID_AQUARELLE,
        toolOverrides: {},
        traceSeed: 0,
        recordedOrder: event.recordedOrder,
        playFrame: null,
        color: null,
        engine: { kind: 'dry', tick: event.tick, recordedOrder: event.recordedOrder },
      });
      continue;
    }
    if (isAquarellePhotoEvent(event)) {
      strokes.push({
        pts: [],
        ticks: 0,
        cuisson: 0,
        motion: null,
        brushId: ROTO_SCRIPT_ENGINE_ID_AQUARELLE,
        toolOverrides: {},
        traceSeed: 0,
        recordedOrder: event.recordedOrder,
        playFrame: null,
        color: null,
        engine: {
          kind: 'photo',
          tick: event.tick,
          recordedOrder: event.recordedOrder,
          photoId: event.photoId,
          playFrame: event.playFrame,
          keyId: event.keyId,
          sourceRef: event.sourceRef,
          transform: { ...event.transform },
          opacity: event.opacity,
          projectWidth: event.projectWidth,
          blendMode: event.blendMode,
          reliefDepth: event.reliefDepth,
          hue: event.hue,
          saturation: event.saturation,
          contrast: event.contrast,
          exposure: event.exposure,
        },
      });
      continue;
    }
    strokes.push({
      pts: event.pts.map(normalizeCapturedPoint),
      ticks: event.ticks,
      cuisson: 0,
      motion: null,
      brushId: ROTO_SCRIPT_ENGINE_ID_AQUARELLE,
      toolOverrides: { ...event.toolOverrides },
      traceSeed: event.traceSeed,
      recordedOrder: event.recordedOrder,
      playFrame: event.playFrame,
      color: event.color,
      engine: { ...event.engine },
    });
  }
  const brushPack = buildBrushPackSnapshot(input.brushEntries ?? []);
  if (brushPack === null) throw new Error('Captured Roto script brush entries are not persistable');
  const document: PersistedRotoScriptAquarelleV1 = {
    kind: ROTO_SCRIPT_KIND,
    schemaVersion: ROTO_SCRIPT_SCHEMA_VERSION,
    engineId: ROTO_SCRIPT_ENGINE_ID_AQUARELLE,
    id: input.id,
    name: input.name,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
    source: structuredClone(input.source),
    thumbnail: { ...input.thumbnail },
    brushPack,
    strokes,
  };
  const refusal = describePersistedRotoScriptRefusal(document);
  if (refusal !== null) throw new Error(`Captured Roto script is not persistable (${refusal})`);
  return document;
}

/**
 * Parse a raw on-disk document. Accepts ONLY the watercolor envelope.
 *
 * A legacy-kind document yields the clean-break refusal (D-13/D-14) and an
 * old Brush envelope yields `engine-mismatch` with the package-id pair so the
 * Studio names both engines (D-15). Neither ever produces a script: there is
 * no second reader.
 */
export function parseRotoScript(raw: unknown): RotoScriptParseResult {
  const classified = classifyEnvelopeParseFailure(raw);
  if (classified !== null) return { ok: false, refusal: { code: classified } };
  // 55-06 (D-11): a known engine that is not this reader's codec is an
  // engine-mismatch, not a malformed payload. The envelope parsed cleanly —
  // it is simply for a different paint module.
  const engineId = isRecord(raw) && typeof raw.engineId === 'string' ? raw.engineId : null;
  if (engineId === ROTO_SCRIPT_LEGACY_ENGINE_ID) {
    return { ok: false, refusal: { code: 'engine-mismatch', detail: `${ROTO_SCRIPT_LEGACY_ENGINE_ID}:${ROTO_SCRIPT_ENGINE_ID_AQUARELLE}` } };
  }
  if (engineId !== null && engineId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) {
    return { ok: false, refusal: { code: 'engine-mismatch', detail: `${engineId}:${ROTO_SCRIPT_ENGINE_ID_AQUARELLE}` } };
  }
  if (!isPersistedRotoScriptAquarelleV1(raw)) return { ok: false, refusal: { code: 'malformed-engine-payload' } };
  return { ok: true, document: raw };
}

export function persistedRotoScriptToRuntime(document: PersistedRotoScriptAnyV1): RotoPaintScript {
  const parsed = parseRotoScript(document);
  if (!parsed.ok) throw new Error('Invalid persisted Roto script');
  return aquarellePersistedToRuntime(parsed.document);
}

/**
 * Rebuild the watercolor runtime snapshot from the persisted envelope.
 * `aquarelleEvents` walks the strokes[] in order (Dry markers reconstruct to
 * `AquarelleDryEvent`; paint entries rebuild
 * `StudioStroke<AquarelleStrokePayload>`). `brushes` carries pixel-space
 * PaintStrokes so the clipboard's group list stays usable.
 */
function aquarellePersistedToRuntime(document: PersistedRotoScriptAquarelleV1): RotoPaintScript {
  const events: AquarellePayloadEvent[] = [];
  const brushes: RecordedStrokeGroup[] = [];
  const size = { width: document.source.width, height: document.source.height };
  for (const stroke of document.strokes) {
    if (isAquarelleDryMarker(stroke.engine)) {
      events.push({ kind: 'dry', tick: stroke.engine.tick, recordedOrder: stroke.engine.recordedOrder });
      continue;
    }
    if (isAquarellePhotoMarker(stroke)) {
      // Fail closed: a malformed photo marker never becomes a photo event.
      if (!isEnginePayloadAquarellePhoto(stroke.engine)) continue;
      const photo = stroke.engine;
      events.push({
        kind: 'photo',
        tick: photo.tick,
        recordedOrder: photo.recordedOrder,
        photoId: photo.photoId,
        playFrame: photo.playFrame,
        keyId: photo.keyId,
        sourceRef: photo.sourceRef,
        transform: {
          x: photo.transform.x,
          y: photo.transform.y,
          scaleX: photo.transform.scaleX,
          scaleY: photo.transform.scaleY,
          rotation: photo.transform.rotation,
        },
        opacity: photo.opacity,
        projectWidth: photo.projectWidth,
        blendMode: photo.blendMode,
        reliefDepth: photo.reliefDepth,
        hue: photo.hue,
        saturation: photo.saturation,
        contrast: photo.contrast,
        exposure: photo.exposure,
      });
      continue;
    }
    const engine = stroke.engine as AquarelleStrokePayload;
    // Project the bake window from engine.diffusionFrames (the toStudioStroke
    // law). Hardcoding cuisson:0 made the bake skip stepTick entirely — the
    // fluid sim never bled/granulated and the replay drew only the deposit line.
    const cuisson = typeof engine.diffusionFrames === 'number' && engine.diffusionFrames > 0
      ? Math.min(600, Math.trunc(engine.diffusionFrames))
      : 0;
    const projected: StudioStroke<AquarelleStrokePayload> = {
      pts: stroke.pts.map((point) => ({ ...point })),
      ticks: stroke.ticks,
      cuisson,
      motion: null,
      brushId: engine.brushId,
      toolOverrides: { ...stroke.toolOverrides },
      traceSeed: stroke.traceSeed,
      recordedOrder: stroke.recordedOrder,
      playFrame: stroke.playFrame,
      color: stroke.color,
      engine: { ...engine },
    };
    events.push(projected);
    brushes.push({
      primary: aquarelleEnvelopeToPaintStroke(stroke, engine, size),
      continuations: [],
    });
  }
  return {
    provenance: { sessionId: `persisted:${document.id}`, layerId: document.source.layerId, sourceFrame: document.source.sourceFrame },
    sourceFrame: document.source.sourceFrame,
    sourceDisplayFrame: document.source.displayFrame,
    sourceRevision: 0,
    engineId: document.engineId,
    aquarelleEvents: events,
    brushes,
  };
}

/** Project one aquarelle envelope stroke into a pixel-space PaintStroke. */
function aquarelleEnvelopeToPaintStroke(
  stroke: StudioStroke<AquarelleStrokePayload | AquarelleDryEvent | AquarellePhotoEvent>,
  engine: AquarelleStrokePayload,
  size: { width: number; height: number },
): PaintStroke {
  return {
    tool: 'paint',
    points: stroke.pts.map((point) => {
      const pixel = aquarelleUvToEnginePixel({ x: point.x, y: point.y }, size);
      return { x: pixel.x, y: pixel.y, p: point.p, tx: point.tx, ty: point.ty, tw: point.tw, spd: 0 };
    }),
    color: stroke.color,
    params: {
      size: Number(engine.params['size']) || 12,
      opacity: Number(engine.params['load']) || 50,
      pressure: 50,
      waterAmount: Number(engine.params['water']) || 50,
      dryAmount: Number(engine.params['dry']) || 50,
      edgeDetail: Number(engine.params['edge']) || 50,
      pickup: 50,
      eraseStrength: 50,
      antiAlias: 1,
    },
    timestamp: engine.timestamp,
    ...(engine.mutationId !== undefined ? { mutationId: engine.mutationId } : {}),
    // engine.diffusionFrames is the watercolor cuisson window — never copy it
    // here. On a PaintStroke, `diffusionFrames` marks a continuation
    // (zero-point diffusion record); leaking it onto a primary makes the
    // ledger reject the stroke as "cannot be a continuation".
    ...(stroke.playFrame !== null ? { playFrame: stroke.playFrame } : {}),
  };
}

export function rotoScriptLibraryRow(document: PersistedRotoScriptAnyV1, revision: string, integritySha256: string): RotoScriptLibraryRow {
  return {
    id: document.id,
    revision,
    integritySha256,
    name: document.name,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    source: structuredClone(document.source),
    thumbnail: { ...document.thumbnail },
    brushCount: document.strokes.filter((stroke) => !isAquarelleDryMarker(stroke.engine) && !isAquarellePhotoMarker(stroke)).length,
  };
}

/** Build a D-16 refused row for a clean-break / unreadable managed script. */
export function rotoScriptRefusedLibraryRow(input: {
  id: string;
  revision: string;
  integritySha256: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  source: PersistedRotoScriptSourceV1;
  thumbnail: PersistedRotoScriptThumbnailV1;
  refusal: HostScriptRefusal['code'];
}): RotoScriptLibraryRow {
  return {
    id: input.id,
    revision: input.revision,
    integritySha256: input.integritySha256,
    name: input.name,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
    source: structuredClone(input.source),
    thumbnail: { ...input.thumbnail },
    brushCount: 0,
    refusal: input.refusal,
  };
}

/**
 * Document guard — the watercolor law. A legacy Brush envelope is never a
 * valid document (the legacy id is classification-only).
 */
export function isPersistedRotoScriptV1(value: unknown): value is PersistedRotoScriptAquarelleV1 {
  return isPersistedRotoScriptAquarelleV1(value);
}

/**
 * Aquarelle document guard. The engine slot dispatches to the aquarelle stroke
 * or Dry guard. Dry markers are legal with empty pts and do not count as
 * brushes or continuations.
 */
export function isPersistedRotoScriptAquarelleV1(value: unknown): value is PersistedRotoScriptAquarelleV1 {
  return describePersistedRotoScriptRefusal(value) === null;
}

/**
 * WHY a captured document is refused — null when it is persistable.
 *
 * `serializeAquarelleRotoScript` runs this on its own output, so a refusal here
 * is a bug in the capture path, never bad user data. "Not persistable" alone
 * made that bug unreportable: the artist saw a dead Save button and the log said
 * nothing about which field offended. Name the field, and for a paint stroke
 * name the engine-slot member (this is where a recorder change lands).
 */
export function describePersistedRotoScriptRefusal(value: unknown): string | null {
  if (!isRecord(value)) return 'document is not an object';
  if (value.kind !== ROTO_SCRIPT_KIND) return 'kind';
  if (value.schemaVersion !== ROTO_SCRIPT_SCHEMA_VERSION) return 'schemaVersion';
  if (value.engineId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) return 'engineId';
  if (!isCanonicalRotoScriptId(value.id)) return 'id';
  if (!normalizeRotoScriptName(value.name)) return 'name';
  if (!isIsoDate(value.createdAt)) return 'createdAt';
  if (!isIsoDate(value.updatedAt)) return 'updatedAt';
  if (Date.parse(value.updatedAt) < Date.parse(value.createdAt)) return 'updatedAt precedes createdAt';
  if (!isSource(value.source)) return 'source';
  if (!isThumbnail(value.thumbnail)) return 'thumbnail';
  if (!isBrushPack(value.brushPack)) return 'brushPack';
  if (!Array.isArray(value.strokes)) return 'strokes';
  if (value.strokes.length < 1) return 'strokes is empty';
  if (value.strokes.length > ROTO_SCRIPT_LIMITS.brushes + ROTO_SCRIPT_LIMITS.brushes * ROTO_SCRIPT_LIMITS.continuationsPerBrush) return 'stroke count over the limit';
  let totalPoints = 0;
  let brushes = 0;
  for (let index = 0; index < value.strokes.length; index++) {
    const stroke: unknown = value.strokes[index];
    if (!isEnvelopeStrokeAquarelle(stroke)) return `stroke ${index}: ${describeStrokeRefusal(stroke)}`;
    if (isAquarelleDryMarker(stroke.engine)) continue;
    if (isAquarellePhotoMarker(stroke)) continue;
    brushes += 1;
    if (brushes > ROTO_SCRIPT_LIMITS.brushes) return 'brush count over the limit';
    totalPoints += stroke.pts.length;
    if (totalPoints > ROTO_SCRIPT_LIMITS.totalPoints) return 'total point count over the limit';
  }
  return null;
}

/** The envelope member a stroke refusal came from (same order as the guard). */
function describeStrokeRefusal(value: unknown): string {
  if (!isRecord(value)) return 'not an object';
  if (!Array.isArray(value.pts)) return 'pts';
  if (isAquarelleDryMarker(value.engine)) {
    if (value.pts.length !== 0) return 'dry pts';
    if (value.ticks !== 0) return 'dry ticks';
    if (value.cuisson !== 0) return 'dry cuisson';
    if (value.motion !== null) return 'dry motion';
    if (value.brushId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) return 'dry brushId';
    if (!isRecord(value.toolOverrides) || Object.keys(value.toolOverrides).length !== 0) return 'dry toolOverrides';
    if (value.traceSeed !== 0) return 'dry traceSeed';
    if (!safeInteger(value.recordedOrder)) return 'dry recordedOrder';
    if (value.playFrame !== null) return 'dry playFrame';
    if (value.color !== null) return 'dry color';
    return 'dry engine';
  }
  if (isAquarellePhotoMarker(value)) {
    if (value.ticks !== 0) return 'photo ticks';
    if (value.cuisson !== 0) return 'photo cuisson';
    if (value.motion !== null) return 'photo motion';
    if (value.brushId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) return 'photo brushId';
    if (!isRecord(value.toolOverrides) || Object.keys(value.toolOverrides).length !== 0) return 'photo toolOverrides';
    if (value.traceSeed !== 0) return 'photo traceSeed';
    if (!safeInteger(value.recordedOrder)) return 'photo recordedOrder';
    if (value.playFrame !== null) return 'photo playFrame';
    if (value.color !== null) return 'photo color';
    return 'photo engine';
  }
  if (value.pts.length < 1 || value.pts.length > ROTO_SCRIPT_LIMITS.pointsPerBrush) return 'pts count';
  for (let index = 0; index < value.pts.length; index++) {
    const pointRefusal = describePointRefusal(value.pts[index]);
    if (pointRefusal !== null) return `pts[${index}].${pointRefusal}`;
  }
  if (!nonNegativeInteger(value.ticks)) return 'ticks';
  const tickRegression = firstTickRegression(value.pts);
  if (tickRegression !== null) return `pts[${tickRegression}].tick order`;
  // quick 261116-rp: `ticks` is the stroke's SPAN — the last point's 60 Hz
  // tick, floored at 1. The raw-path recorder keeps real pointer timing, so
  // points may share a tick (fast pointer) or skip ticks (slow one) and the
  // point COUNT is no longer the span. A one-point stroke keeps the old
  // unconstrained span so every file the previous guard accepted still loads.
  if (value.pts.length > 1 && value.ticks !== Math.max(1, value.pts[value.pts.length - 1].tick)) return 'ticks vs pts';
  if (value.cuisson !== 0) return 'cuisson';
  if (value.motion !== null) return 'motion';
  if (value.brushId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) return 'brushId';
  if (!isRecord(value.toolOverrides)) return 'toolOverrides';
  if (typeof value.traceSeed !== 'number' || !Number.isFinite(value.traceSeed)) return 'traceSeed';
  if (!safeInteger(value.recordedOrder)) return 'recordedOrder';
  if (value.playFrame !== null && !nonNegativeInteger(value.playFrame)) return 'playFrame';
  if (value.color !== null && (typeof value.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value.color))) return 'color';
  return describeEngineRefusal(value.engine);
}

/**
 * Clamp the CAPTURED hint channels into the envelope's legal range.
 *
 * A live sample can carry a pressure the device reports raw (some tablets send
 * more than 1) or a tilt/twist the pointer layer did not bound — the AQTL codec
 * deliberately admits tilt up to ±655.34°, five times what this envelope
 * accepts. None of those channels is load-bearing enough to lose an artist's
 * entire script over one stray sample, and the strict guard below exists to
 * bound an untrusted FILE, not to police live capture.
 *
 * `x`, `y` and `tick` stay strict: those are geometry, and a bad value there is
 * a real defect the named refusal must surface.
 */
function normalizeCapturedPoint(point: StudioPoint): StudioPoint {
  const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(max, Math.max(min, value))
      : fallback;
  return {
    ...point,
    // -1 is the live "no pen pressure" sentinel; keep it as-is.
    p: point.p === -1 ? -1 : clamp(point.p, 0, 1, 0.5),
    tx: clamp(point.tx, -90, 90, 0),
    ty: clamp(point.ty, -90, 90, 0),
    tw: clamp(point.tw, -360, 360, 0),
  };
}

/** The point member a refusal came from — mirrors `isEnvelopePointAquarelle`. */
function describePointRefusal(value: unknown): string | null {
  if (!isRecord(value)) return 'shape';
  if (!finiteRange(value.x, -1_000_000, 1_000_000)) return 'x';
  if (!finiteRange(value.y, -1_000_000, 1_000_000)) return 'y';
  if (!(finiteRange(value.p, 0, 1) || value.p === -1)) return 'p';
  if (!finiteRange(value.tx, -90, 90)) return 'tx';
  if (!finiteRange(value.ty, -90, 90)) return 'ty';
  if (!finiteRange(value.tw, -360, 360)) return 'tw';
  if (!nonNegativeInteger(value.tick)) return 'tick';
  return null;
}

/**
 * Index of the first point whose tick goes BACKWARDS, or null. The bake walks
 * points forward through time, so a raw trace must never step back. Runs after
 * the per-point guards, so every `tick` here is a validated integer.
 */
function firstTickRegression(pts: readonly StudioPoint[]): number | null {
  for (let index = 1; index < pts.length; index++) {
    if (pts[index]!.tick < pts[index - 1]!.tick) return index;
  }
  return null;
}

/** The engine-slot member a paint-stroke refusal came from. */
function describeEngineRefusal(value: unknown): string {
  if (!isRecord(value)) return 'engine';
  if (typeof value.tool !== 'string' || !(AQUARELLE_TOOLS as readonly string[]).includes(value.tool)) return 'engine.tool';
  if (value.color !== null && (typeof value.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value.color))) return 'engine.color';
  if (!isRecord(value.params)) return 'engine.params';
  for (const [key, param] of Object.entries(value.params)) {
    if (typeof param !== 'number' || !Number.isFinite(param)) return `engine.params.${key}`;
  }
  if (typeof value.brushId !== 'string' || value.brushId.length === 0) return 'engine.brushId';
  if (!safeInteger(value.timestamp)) return 'engine.timestamp';
  if (value.toolOverrides !== undefined && !isRecord(value.toolOverrides)) return 'engine.toolOverrides';
  if (value.mutationId !== undefined && !nonNegativeInteger(value.mutationId)) return 'engine.mutationId';
  if (value.playFrame !== undefined && !nonNegativeInteger(value.playFrame)) return 'engine.playFrame';
  if (value.diffusionFrames !== undefined && !positiveInteger(value.diffusionFrames, DIFFUSION_CAP)) return 'engine.diffusionFrames';
  if (value.textureId !== undefined && (typeof value.textureId !== 'string' || value.textureId.length === 0)) return 'engine.textureId';
  // quick 261116-inu: the projected-texture orientation is integer DEGREES in
  // -180..180 — the same rule as the parse guard (isEnginePayloadAquarelleStroke).
  // The capture guard must accept what the parse guard accepts and the payload
  // codec writes (a capture that refuses a legal stroke field blocks the whole
  // script save: "Captured Roto script is not persistable (stroke N:
  // engine.textureRotation)").
  if (
    value.textureRotation !== undefined
    && (typeof value.textureRotation !== 'number'
      || !Number.isInteger(value.textureRotation)
      || value.textureRotation < -180
      || value.textureRotation > 180)
  ) return 'engine.textureRotation';
  // quick 261213-tpo: the tip offset present-rule, named like its siblings
  // (integer 0..TIP_OFFSET_MAX — the u16 recorded domain).
  if (
    value.tipOffset !== undefined
    && (typeof value.tipOffset !== 'number'
      || !Number.isInteger(value.tipOffset)
      || value.tipOffset < 0
      || value.tipOffset > TIP_OFFSET_MAX)
  ) return 'engine.tipOffset';
  // pressure-size-rerender: the per-stroke Pressure size present-rule, named
  // like its siblings (integer 0..SOLID_PRESSURE_SIZE_MAX — the u16 recorded
  // domain).
  if (
    value.solidPressureSize !== undefined
    && (typeof value.solidPressureSize !== 'number'
      || !Number.isInteger(value.solidPressureSize)
      || value.solidPressureSize < 0
      || value.solidPressureSize > SOLID_PRESSURE_SIZE_MAX)
  ) return 'engine.solidPressureSize';
  // quick 261227-ikj: the colour-stops present-rule — a non-empty array of
  // strictly ascending { i, color } stops; absent is valid.
  if (value.colorStops !== undefined && !isValidColorStops(value.colorStops)) return 'engine.colorStops';
  // 261229-fu7: the Photo tips pair present-rule — photoTips must be a valid
  // bag { count integer 2..8, spread/sizeJitter finite 0..1 }, tipColors a
  // non-empty array of strict #rrggbb up to PHOTO_TIPS_MAX_COLORS, and the
  // pair is present-iff; absent is valid.
  if (value.photoTips !== undefined && !isValidPhotoTips(value.photoTips)) return 'engine.photoTips';
  if (value.tipColors !== undefined && !isValidTipColors(value.tipColors)) return 'engine.tipColors';
  if ((value.photoTips !== undefined) !== (value.tipColors !== undefined)) return 'engine.tipColors';
  return 'engine';
}

/**
 * The script carrier's pack law (63-08 / T-63-07; quick 261116-inu removes the
 * mask carrier). The package's single-carrier parser is the shape authority —
 * kind, entry fields, the retired `mask` member and any `asset` ref refused.
 * Entries are metadata only: a mask the script does not carry can never make
 * it unreadable, and a referenced texture missing on this machine falls back
 * to the response tip at replay.
 */
function isBrushPack(value: unknown): value is BrushPackSnapshot {
  return parseBrushPackSnapshot(value) !== null;
}

/** Distinguish the Dry marker engine slot from a paint payload. */
function isAquarelleDryMarker(value: unknown): value is AquarelleDryEvent {
  return isRecord(value) && value.kind === 'dry';
}

/**
 * Distinguish a persisted Photo placement marker from a paint stroke: a
 * zero-point stroke whose engine slot carries `kind: 'photo'` (quick
 * 261217-s2u). A normal stroke, a Dry marker, a raw engine and a runtime
 * photo event are all false.
 */
export function isAquarellePhotoMarker(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (!Array.isArray(value.pts) || value.pts.length !== 0) return false;
  if (!isRecord(value.engine)) return false;
  return value.engine.kind === 'photo';
}

/**
 * Aquarelle envelope stroke. Empty pts is legal only for a Dry marker; a
 * non-Dry primary still needs >= 1 point. cuisson is 0 for every aquarelle
 * entry (diffusionFrames lives in the engine slot, never the continuation
 * grouping). brushId is the aquarelle engine id.
 */
function isEnvelopeStrokeAquarelle(value: unknown): value is StudioStroke<AquarelleStrokePayload | AquarelleDryEvent | AquarellePhotoEvent> {
  if (!isRecord(value)) return false;
  if (!Array.isArray(value.pts)) return false;
  const dry = isAquarelleDryMarker(value.engine);
  if (dry) {
    if (value.pts.length !== 0) return false;
    if (value.ticks !== 0) return false;
    if (value.cuisson !== 0) return false;
    if (value.motion !== null) return false;
    if (value.brushId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) return false;
    if (!isRecord(value.toolOverrides) || Object.keys(value.toolOverrides).length !== 0) return false;
    if (value.traceSeed !== 0) return false;
    if (!safeInteger(value.recordedOrder)) return false;
    if (value.playFrame !== null) return false;
    if (value.color !== null) return false;
    return isEnginePayloadAquarelleDry(value.engine);
  }
  if (isAquarellePhotoMarker(value)) {
    if (value.ticks !== 0) return false;
    if (value.cuisson !== 0) return false;
    if (value.motion !== null) return false;
    if (value.brushId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) return false;
    if (!isRecord(value.toolOverrides) || Object.keys(value.toolOverrides).length !== 0) return false;
    if (value.traceSeed !== 0) return false;
    if (!safeInteger(value.recordedOrder)) return false;
    if (value.playFrame !== null) return false;
    if (value.color !== null) return false;
    return isEnginePayloadAquarellePhoto(value.engine);
  }
  if (value.pts.length < 1 || value.pts.length > ROTO_SCRIPT_LIMITS.pointsPerBrush) return false;
  if (!value.pts.every(isEnvelopePointAquarelle)) return false;
  if (!nonNegativeInteger(value.ticks)) return false;
  if (firstTickRegression(value.pts) !== null) return false;
  // Same span law as describeStrokeRefusal: the LAST point's tick, floored at
  // 1; a one-point stroke keeps any non-negative span (legacy files load).
  if (value.pts.length > 1 && value.ticks !== Math.max(1, value.pts[value.pts.length - 1].tick)) return false;
  if (value.cuisson !== 0) return false;
  if (value.motion !== null) return false;
  if (value.brushId !== ROTO_SCRIPT_ENGINE_ID_AQUARELLE) return false;
  if (!isRecord(value.toolOverrides)) return false;
  if (typeof value.traceSeed !== 'number' || !Number.isFinite(value.traceSeed)) return false;
  if (!safeInteger(value.recordedOrder)) return false;
  if (value.playFrame !== null && !nonNegativeInteger(value.playFrame)) return false;
  if (value.color !== null && (typeof value.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value.color))) return false;
  return isEnginePayloadAquarelleStroke(value.engine);
}

/** Aquarelle stroke engine-slot guard. */
function isEnginePayloadAquarelleStroke(value: unknown): value is AquarelleStrokePayload {
  if (!isRecord(value)) return false;
  if (typeof value.tool !== 'string' || !(AQUARELLE_TOOLS as readonly string[]).includes(value.tool)) return false;
  if (value.color !== null && (typeof value.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value.color))) return false;
  if (!isRecord(value.params) || !Object.values(value.params).every((v) => typeof v === 'number' && Number.isFinite(v))) return false;
  if (typeof value.brushId !== 'string' || value.brushId.length === 0) return false;
  if (!safeInteger(value.timestamp)) return false;
  if (value.toolOverrides !== undefined && !isRecord(value.toolOverrides)) return false;
  if (value.mutationId !== undefined && !nonNegativeInteger(value.mutationId)) return false;
  if (value.playFrame !== undefined && !nonNegativeInteger(value.playFrame)) return false;
  if (value.diffusionFrames !== undefined && !positiveInteger(value.diffusionFrames, DIFFUSION_CAP)) return false;
  // quick-261115-oh9: the texture axis. Same rule as the payload codec
  // (`isStrokeShape`): absent is valid, present must be a non-empty string.
  // Duplicated deliberately — a saved Roto script can reach this guard
  // without ever calling the codec.
  if (value.textureId !== undefined && (typeof value.textureId !== 'string' || value.textureId.length === 0)) return false;
  // quick 261116-inu: the projected-texture orientation is integer DEGREES in
  // -180..180 on the JSON carrier. Hundredths (e.g. 3700) exist ONLY inside
  // the AQTL byte body and are refused here as out of range.
  if (
    value.textureRotation !== undefined
    && (typeof value.textureRotation !== 'number'
      || !Number.isInteger(value.textureRotation)
      || value.textureRotation < -180
      || value.textureRotation > 180)
  ) return false;
  // quick 261128-pfd: the relief-smoothing marker. Same rule as the payload
  // codec's `isStrokeShape` — present must be `true`. Duplicated deliberately:
  // a saved Roto script can reach this guard without ever calling the codec.
  if (value.smoothRelief !== undefined && value.smoothRelief !== true) return false;
  // 2026-12-28 UAT round 4: the fluid-reveal marker. Same present-must-be-true
  // rule as the payload codec's `isStrokeShape`.
  if (value.photoFluid !== undefined && value.photoFluid !== true) return false;
  // quick 261130-rvr: the visibility marker rides the same present-must-be-
  // true rule; absent means visible and stays absent.
  if (value.hidden !== undefined && value.hidden !== true) return false;
  // quick 261203-h8x: the stroke-anchored tip marker rides the same present-
  // must-be-true rule; absent means the shipped bag and stays absent.
  if (value.tipStrokeAnchored !== undefined && value.tipStrokeAnchored !== true) return false;
  // quick 261213-tpo: the tip offset. Same rule as the payload codec's
  // `isStrokeShape` — absent is valid, present must be an integer
  // 0..TIP_OFFSET_MAX. Duplicated deliberately: a saved Roto script can
  // reach this guard without ever calling the codec.
  if (
    value.tipOffset !== undefined
    && (typeof value.tipOffset !== 'number'
      || !Number.isInteger(value.tipOffset)
      || value.tipOffset < 0
      || value.tipOffset > TIP_OFFSET_MAX)
  ) return false;
  // pressure-size-rerender: the per-stroke Pressure size. Same rule as the
  // payload codec's `isStrokeShape` — absent is valid, present must be an
  // integer 0..SOLID_PRESSURE_SIZE_MAX. Duplicated deliberately: a saved Roto
  // script can reach this guard without ever calling the codec.
  if (
    value.solidPressureSize !== undefined
    && (typeof value.solidPressureSize !== 'number'
      || !Number.isInteger(value.solidPressureSize)
      || value.solidPressureSize < 0
      || value.solidPressureSize > SOLID_PRESSURE_SIZE_MAX)
  ) return false;
  // quick 261227-ikj: the colour-stops rule, same as the payload codec's
  // `isStrokeShape` — absent is valid, present must be a non-empty array of
  // strictly ascending { i, color } stops. Duplicated deliberately: a saved
  // Roto script can reach this guard without ever calling the codec.
  if (value.colorStops !== undefined && !isValidColorStops(value.colorStops)) return false;
  // 261229-fu7: the Photo tips pair rule, same as the payload codec's
  // `isStrokeShape` — absent is valid, present must be a valid bag + colours
  // with the pair present-iff. Duplicated deliberately: a saved Roto script
  // can reach this guard without ever calling the codec.
  if (value.photoTips !== undefined && !isValidPhotoTips(value.photoTips)) return false;
  if (value.tipColors !== undefined && !isValidTipColors(value.tipColors)) return false;
  if ((value.photoTips !== undefined) !== (value.tipColors !== undefined)) return false;
  return true;
}

/** Aquarelle Dry-marker engine-slot guard. */
function isEnginePayloadAquarelleDry(value: unknown): value is AquarelleDryEvent {
  if (!isRecord(value)) return false;
  if (value.kind !== 'dry') return false;
  if (!nonNegativeInteger(value.tick)) return false;
  return typeof value.recordedOrder === 'number' && Number.isFinite(value.recordedOrder);
}

/**
 * Aquarelle Photo-marker engine-slot guard (quick 261217-s2u). Full field
 * validation mirroring `isAquarellePhotoEvent`: non-finite numbers, zero/NaN
 * scales, empty keyId/sourceRef, opacity outside 0..1, reliefDepth outside 0..1,
 * projectWidth <= 0, non-integer tick/photoId/playFrame, missing transform and
 * stroke-family keys are all refused.
 */
export function isEnginePayloadAquarellePhoto(value: unknown): value is AquarellePhotoEvent {
  if (!isRecord(value)) return false;
  if (value.kind !== 'photo') return false;
  if (!nonNegativeInteger(value.tick)) return false;
  if (typeof value.recordedOrder !== 'number' || !Number.isFinite(value.recordedOrder)) return false;
  if (!nonNegativeInteger(value.photoId)) return false;
  if (!nonNegativeInteger(value.playFrame)) return false;
  if (typeof value.keyId !== 'string' || value.keyId.length === 0) return false;
  if (typeof value.sourceRef !== 'string' || value.sourceRef.length === 0) return false;
  if (!isRecord(value.transform)) return false;
  const transform = value.transform;
  if (typeof transform.x !== 'number' || !Number.isFinite(transform.x)) return false;
  if (typeof transform.y !== 'number' || !Number.isFinite(transform.y)) return false;
  if (typeof transform.rotation !== 'number' || !Number.isFinite(transform.rotation)) return false;
  if (typeof transform.scaleX !== 'number' || !Number.isFinite(transform.scaleX) || transform.scaleX === 0) return false;
  if (typeof transform.scaleY !== 'number' || !Number.isFinite(transform.scaleY) || transform.scaleY === 0) return false;
  if (typeof value.opacity !== 'number' || !Number.isFinite(value.opacity) || value.opacity < 0 || value.opacity > 1) return false;
  if (typeof value.projectWidth !== 'number' || !Number.isFinite(value.projectWidth) || value.projectWidth <= 0) return false;
  const blendMode = value.blendMode;
  if (
    blendMode !== 'normal' &&
    blendMode !== 'screen' &&
    blendMode !== 'multiply' &&
    blendMode !== 'overlay' &&
    blendMode !== 'add'
  ) return false;
  if (typeof value.reliefDepth !== 'number' || !Number.isFinite(value.reliefDepth) || value.reliefDepth < 0 || value.reliefDepth > 1) return false;
  if (typeof value.hue !== 'number' || !Number.isFinite(value.hue) || value.hue < -180 || value.hue > 180) return false;
  if (typeof value.saturation !== 'number' || !Number.isFinite(value.saturation) || value.saturation < -1 || value.saturation > 1) return false;
  if (typeof value.contrast !== 'number' || !Number.isFinite(value.contrast) || value.contrast < -1 || value.contrast > 1) return false;
  if (typeof value.exposure !== 'number' || !Number.isFinite(value.exposure) || value.exposure < -2 || value.exposure > 2) return false;
  // No stroke-family keys on the photo marker (same discipline as the payload guard).
  if ('pts' in value || 'brushId' in value || 'brush' in value || 'tool' in value) return false;
  return true;
}

/**
 * 261018-odm fix: aquarelle envelope points accept p: -1 (the engine's mouse
 * sentinel — pushSample reports -1 when no pen pressure is available). The
 * engine's bake path resolves it internally via simPressure.
 */
function isEnvelopePointAquarelle(value: unknown): value is StudioPoint {
  if (!isRecord(value)) return false;
  return finiteRange(value.x, -1_000_000, 1_000_000) && finiteRange(value.y, -1_000_000, 1_000_000)
    && (finiteRange(value.p, 0, 1) || value.p === -1)
    && finiteRange(value.tx, -90, 90) && finiteRange(value.ty, -90, 90)
    && finiteRange(value.tw, -360, 360) && nonNegativeInteger(value.tick);
}

function isSource(value: unknown): value is PersistedRotoScriptSourceV1 {
  if (!isRecord(value)) return false;
  return boundedString(value.projectName) && boundedString(value.layerId) && boundedString(value.layerName)
    && nonNegativeInteger(value.sourceFrame) && nonNegativeInteger(value.displayFrame)
    && positiveInteger(value.width, 16_384) && positiveInteger(value.height, 16_384)
    && isRotoBackground(value.background);
}

function isThumbnail(value: unknown): value is PersistedRotoScriptThumbnailV1 {
  if (!isRecord(value) || value.mimeType !== 'image/webp') return false;
  if (!positiveInteger(value.width, ROTO_SCRIPT_LIMITS.thumbnailWidth) || !positiveInteger(value.height, ROTO_SCRIPT_LIMITS.thumbnailHeight)) return false;
  if (typeof value.quality !== 'number' || !Number.isFinite(value.quality) || value.quality < 0.75 || value.quality > 0.85) return false;
  if (typeof value.dataUrl !== 'string' || !value.dataUrl.startsWith(ROTO_SCRIPT_WEBP_PREFIX)) return false;
  try {
    const bytes = decodeBase64(value.dataUrl.slice(ROTO_SCRIPT_WEBP_PREFIX.length));
    const dimensions = parseWebpDimensions(bytes);
    return bytes.length <= ROTO_SCRIPT_LIMITS.thumbnailBytes
      && dimensions?.width === value.width && dimensions.height === value.height;
  } catch {
    return false;
  }
}

export function isRotoBackground(value: unknown): value is PhysicPaintRotoBackgroundMetadata {
  // 261018-lqv: keep in lockstep with `isPhysicPaintRotoBackgroundMetadata`
  // (types/physicPaint.ts) — 56-05 / PAPER-01 migrated the apply-payload
  // validator and the type union to `paper/<id>`, not this save-path guard.
  // The parity pin (`physicsPaintRotoBackgroundValidatorParity.test.ts`) is the
  // anti-divergence mechanism.
  return isRecord(value)
    && (value.background === 'transparent' || value.background === 'white' || value.background === 'canvas1' || value.background === 'canvas2' || value.background === 'canvas3'
      || (typeof value.background === 'string' && value.background.startsWith('paper/')))
    && finiteRange(value.grainStrength, 0, 1)
    && (value.color === undefined || typeof value.color === 'string')
    && (value.grainScale === undefined || isGrainScaleValue(value.grainScale))
    && (value.paperEmboss === undefined || isPaperEmbossValue(value.paperEmboss));
}

function decodeBase64(value: string): Uint8Array {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) throw new Error('Invalid Base64');
  let bytes: Uint8Array;
  if (typeof atob === 'function') bytes = Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  else {
    const bufferCtor = (globalThis as typeof globalThis & { Buffer?: { from: (input: string, encoding: string) => Uint8Array } }).Buffer;
    if (!bufferCtor) throw new Error('Base64 decoder unavailable');
    bytes = Uint8Array.from(bufferCtor.from(value, 'base64'));
  }
  if (encodeBase64(bytes) !== value) throw new Error('Non-canonical Base64');
  return bytes;
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  if (typeof btoa === 'function') return btoa(binary);
  const bufferCtor = (globalThis as typeof globalThis & { Buffer?: { from: (input: Uint8Array) => { toString: (encoding: string) => string } } }).Buffer;
  if (!bufferCtor) throw new Error('Base64 encoder unavailable');
  return bufferCtor.from(bytes).toString('base64');
}

function parseWebpDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 20 || ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 12) !== 'WEBP') return null;
  if (readUint32LE(bytes, 4) + 8 !== bytes.length) return null;
  let offset = 12;
  let dimensions: { width: number; height: number } | null = null;
  let imageChunks = 0;
  while (offset < bytes.length) {
    if (bytes.length - offset < 8) return null;
    const chunk = ascii(bytes, offset, offset + 4);
    const chunkSize = readUint32LE(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkSize;
    const paddedEnd = dataEnd + (chunkSize & 1);
    if (!Number.isSafeInteger(dataEnd) || paddedEnd > bytes.length || (chunkSize & 1) === 1 && bytes[dataEnd] !== 0) return null;
    if (chunk === 'VP8X') {
      if (chunkSize !== 10 || dimensions) return null;
      dimensions = { width: 1 + readUint24LE(bytes, dataStart + 4), height: 1 + readUint24LE(bytes, dataStart + 7) };
    } else if (chunk === 'VP8L') {
      imageChunks += 1;
      if (chunkSize < 5 || bytes[dataStart] !== 0x2f) return null;
      const parsed = { width: 1 + bytes[dataStart + 1] + ((bytes[dataStart + 2] & 0x3f) << 8), height: 1 + ((bytes[dataStart + 2] >> 6) | (bytes[dataStart + 3] << 2) | ((bytes[dataStart + 4] & 0x0f) << 10)) };
      if (dimensions && (dimensions.width !== parsed.width || dimensions.height !== parsed.height)) return null;
      dimensions ??= parsed;
    } else if (chunk === 'VP8 ') {
      imageChunks += 1;
      if (chunkSize < 10 || bytes[dataStart + 3] !== 0x9d || bytes[dataStart + 4] !== 0x01 || bytes[dataStart + 5] !== 0x2a) return null;
      const parsed = { width: readUint16LE(bytes, dataStart + 6) & 0x3fff, height: readUint16LE(bytes, dataStart + 8) & 0x3fff };
      if (dimensions && (dimensions.width !== parsed.width || dimensions.height !== parsed.height)) return null;
      dimensions ??= parsed;
    }
    offset = paddedEnd;
  }
  return offset === bytes.length && imageChunks === 1 ? dimensions : null;
}

function readUint16LE(bytes: Uint8Array, offset: number): number { return bytes[offset] | (bytes[offset + 1] << 8); }
function readUint24LE(bytes: Uint8Array, offset: number): number { return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16); }
function readUint32LE(bytes: Uint8Array, offset: number): number { return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0; }
function ascii(bytes: Uint8Array, start: number, end: number): string { return String.fromCharCode(...bytes.slice(start, end)); }
function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const timestamp = Date.parse(value);
  return Number.isSafeInteger(timestamp) && timestamp >= 0;
}
function boundedString(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0 && Array.from(value).length <= ROTO_SCRIPT_LIMITS.metadataCharacters && !/[\x00-\x1f\x7f]/u.test(value); }
function nonNegativeInteger(value: unknown): value is number { return Number.isSafeInteger(value) && (value as number) >= 0; }
function positiveInteger(value: unknown, max: number): value is number { return Number.isSafeInteger(value) && (value as number) > 0 && (value as number) <= max; }
function safeInteger(value: unknown): value is number { return Number.isSafeInteger(value) && (value as number) >= 0; }
function finiteRange(value: unknown, min: number, max: number): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max; }
function isRecord(value: unknown): value is Record<string, any> { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }
// quick 261227-ikj: the colorStops shape rule — a non-empty array of
// { i, color } stops with a safe-integer i >= 0, a strict #rrggbb colour and
// strictly ascending i values.
const COLOR_STOP_HEX = /^#[0-9a-fA-F]{6}$/;
function isValidColorStops(value: unknown): boolean {
  if (!Array.isArray(value) || value.length < 1 || value.length > 0xffff) return false;
  let previous = -1;
  for (const entry of value) {
    if (!isRecord(entry)) return false;
    const i = entry.i;
    const color = entry.color;
    if (!nonNegativeInteger(i)) return false;
    if (typeof color !== 'string' || !COLOR_STOP_HEX.test(color)) return false;
    if (i <= previous) return false;
    previous = i;
  }
  return true;
}
// 261229-fu7: the Photo tips pair rules — photoTips is a record with a
// safe-integer count in PHOTO_TIPS_COUNT_MIN..PHOTO_TIPS_COUNT_MAX and finite
// spread / sizeJitter in 0..1; tipColors is a non-empty array of
// 1..PHOTO_TIPS_MAX_COLORS strict #rrggbb strings. Mirrors the payload codec.
function isValidPhotoTips(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const count = value.count;
  const spread = value.spread;
  const sizeJitter = value.sizeJitter;
  if (typeof count !== 'number' || !Number.isSafeInteger(count)) return false;
  if (count < PHOTO_TIPS_COUNT_MIN || count > PHOTO_TIPS_COUNT_MAX) return false;
  if (typeof spread !== 'number' || !Number.isFinite(spread) || spread < 0 || spread > 1) return false;
  if (typeof sizeJitter !== 'number' || !Number.isFinite(sizeJitter) || sizeJitter < 0 || sizeJitter > 1) return false;
  // 261229-m9x: the optional rotation/opacity jitters — undefined is valid,
  // otherwise a finite number within 0..1 (absent stays absent).
  for (const optional of [value.rotationJitter, value.opacityJitter]) {
    if (optional === undefined) continue;
    if (typeof optional !== 'number' || !Number.isFinite(optional) || optional < 0 || optional > 1) return false;
  }
  return true;
}
function isValidTipColors(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  if (value.length < 1 || value.length > PHOTO_TIPS_MAX_COLORS) return false;
  for (const color of value) {
    if (typeof color !== 'string' || !COLOR_STOP_HEX.test(color)) return false;
  }
  return true;
}
