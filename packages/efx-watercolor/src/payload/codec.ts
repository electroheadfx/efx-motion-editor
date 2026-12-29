// ============================================================
//  codec.ts — aquarelle script payload codec (AQUA-05 / AQUA-06).
//
//  One codec for the one payload union (D-16): strokes, Dry and
//  Photo placement events (quick 261217-s2u). serialize/parse are
//  total and fail-closed (null on
//  any malformed input, null on unknown schemaVersion — never
//  throw). Order is preserved exactly (no sort, no dedupe).
//
//  Wire form is { schemaVersion, event } — unknown or missing
//  schemaVersion refuses (P5 / DATA-01). parse(serialize(x))
//  deep-equals x. Ticks are integer host-grid values (DATA-03).
//  No unseeded RNG (D-20). No second events array (D-16).
//
//  schemaVersion stays 1 because `anchors`, `curveMode` and `textureId`
//  are optional additions whose ABSENCE is the documented state, not a
//  legacy path. A legacy `renderMode` key, if an older payload still
//  carries one, is an ignored extra field: no mode is read or written
//  anywhere.
// ============================================================

import type { StudioStroke, StudioPoint } from '@efxlab/efx-paint-host/animation'
import type { HostScriptRefusalCode } from '@efxlab/efx-paint-host'
import {
  isAquarelleDryEvent,
  type AquarelleDryEvent,
  type AquarellePayloadEvent,
} from './dryEvent'
import {
  clonePhotoEvent,
  isAquarellePhotoEvent,
  type AquarellePhotoEvent,
} from './photoEvent'
import {
  AQUARELLE_TOOLS,
  copyPhotoTips,
  DIFFUSION_CAP,
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
  PHOTO_TIPS_MAX_COLORS,
  type AquarelleColorStop,
  type AquarellePhotoTips,
  type AquarelleStrokePayload,
} from './toStudioStroke'
import { isAquarelleCurveMode, normaliseAquarelleAnchors } from './vectorPath'
// quick 261213-tpo (UAT follow-up): the ONE recorded domain of the tip offset.
import { TIP_OFFSET_MAX } from '../playground/brushBridge'
// pressure-size-rerender (2026-12-21): the recorded Pressure size domain.
import { SOLID_PRESSURE_SIZE_MAX } from '../playground/bristles'

/** Script payload schema version (P5 / DATA-01 — unknown refuses). */
export const AQUARELLE_SCHEMA_VERSION = 1

/** Wire envelope carrying one payload event. */
export interface AquarelleWireEvent {
  schemaVersion: number
  event: AquarellePayloadEvent
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isIntegerTick(value: unknown): value is number {
  return isFiniteNumber(value) && Number.isInteger(value) && value >= 0
}

const TOOL_OVERRIDE_KEYS = [
  'tip',
  'aspect',
  'rotation',
  'sizeCurve',
  'scatter',
  'capacity',
  'grain',
  'wetRound',
] as const

function isToolOverrides(value: unknown): value is Record<string, number> {
  if (!isRecord(value)) return false
  for (const key of TOOL_OVERRIDE_KEYS) {
    const v = value[key]
    if (v !== undefined && !isFiniteNumber(v)) return false
  }
  return true
}

function isStudioPoint(value: unknown): value is StudioPoint {
  if (!isRecord(value)) return false
  return (
    isFiniteNumber(value['x']) &&
    isFiniteNumber(value['y']) &&
    isFiniteNumber(value['p']) &&
    isFiniteNumber(value['tx']) &&
    isFiniteNumber(value['ty']) &&
    isFiniteNumber(value['tw']) &&
    isIntegerTick(value['tick'])
  )
}

// 261227-ikj: the multi-colour stroke record — fail closed, the tipOffset /
// solidPressureSize present-rule precedent. A present value must be a
// NON-EMPTY array of { i, color } stops with a safe integer i >= 0, a strict
// #rrggbb colour and a strictly ascending i. Absent is valid. The saved-Roto-
// script schema runs the same rule at its own boundary.
const COLOR_STOP_HEX = /^#[0-9a-fA-F]{6}$/

function isValidColorStops(value: unknown): value is readonly AquarelleColorStop[] {
  if (!Array.isArray(value)) return false
  if (value.length < 1 || value.length > 0xffff) return false
  let previous = -1
  for (const entry of value) {
    if (!isRecord(entry)) return false
    const i = entry['i']
    const color = entry['color']
    if (typeof i !== 'number' || !Number.isSafeInteger(i) || i < 0) return false
    if (typeof color !== 'string' || !COLOR_STOP_HEX.test(color)) return false
    if (i <= previous) return false
    previous = i
  }
  return true
}

// 261229-fu7: the Photo tips bag + its paired tipColors series — fail closed,
// the colorStops present-rule precedent. A present bag is a record with a
// safe-integer count in PHOTO_TIPS_COUNT_MIN..PHOTO_TIPS_COUNT_MAX and finite
// spread / sizeJitter in 0..1; a present series is a non-empty array of
// 1..PHOTO_TIPS_MAX_COLORS strict #rrggbb entries; the pair is present-iff.
function isValidPhotoTips(value: unknown): value is AquarellePhotoTips {
  if (!isRecord(value)) return false
  const count = value['count']
  const spread = value['spread']
  const sizeJitter = value['sizeJitter']
  if (
    typeof count !== 'number' ||
    !Number.isSafeInteger(count) ||
    count < PHOTO_TIPS_COUNT_MIN ||
    count > PHOTO_TIPS_COUNT_MAX
  ) {
    return false
  }
  if (typeof spread !== 'number' || !Number.isFinite(spread) || spread < 0 || spread > 1) {
    return false
  }
  if (
    typeof sizeJitter !== 'number' ||
    !Number.isFinite(sizeJitter) ||
    sizeJitter < 0 ||
    sizeJitter > 1
  ) {
    return false
  }
  // 261229-m9x: the optional jitter members — absent is valid, a present
  // value must be a finite number in 0..1 (fail closed, the bag precedent).
  for (const key of ['rotationJitter', 'opacityJitter'] as const) {
    const member = value[key]
    if (member === undefined) continue
    if (typeof member !== 'number' || !Number.isFinite(member) || member < 0 || member > 1) {
      return false
    }
  }
  return true
}

function isValidTipColors(value: unknown): value is readonly string[] {
  if (!Array.isArray(value)) return false
  if (value.length < 1 || value.length > PHOTO_TIPS_MAX_COLORS) return false
  for (const entry of value) {
    if (typeof entry !== 'string' || !COLOR_STOP_HEX.test(entry)) return false
  }
  return true
}

function isDryEventShape(value: unknown): value is AquarelleDryEvent {
  if (!isRecord(value)) return false
  if (value['kind'] !== 'dry') return false
  if (!isIntegerTick(value['tick'])) return false
  if (!isFiniteNumber(value['recordedOrder'])) return false
  // D-16: no pts, no brush fields on a Dry event.
  if ('pts' in value || 'brushId' in value || 'brush' in value || 'tool' in value) {
    return false
  }
  return true
}

function isStrokeShape(value: unknown): value is StudioStroke<AquarelleStrokePayload> {
  if (!isRecord(value)) return false
  if (!Array.isArray(value['pts'])) return false
  if (!value['pts'].every(isStudioPoint)) return false
  if (!isFiniteNumber(value['ticks']) || value['ticks'] < 1) return false
  if (!isFiniteNumber(value['cuisson']) || value['cuisson'] < 0) return false
  if (!('motion' in value)) return false
  if (typeof value['brushId'] !== 'string') return false
  if (!isToolOverrides(value['toolOverrides'])) return false
  if (!isFiniteNumber(value['traceSeed'])) return false
  if (!isFiniteNumber(value['recordedOrder'])) return false
  if (!('playFrame' in value)) return false
  if (!('color' in value)) return false
  const engine = value['engine']
  if (!isRecord(engine)) return false
  if (typeof engine['tool'] !== 'string') return false
  if (!(AQUARELLE_TOOLS as readonly string[]).includes(engine['tool'])) return false
  if (typeof engine['brushId'] !== 'string') return false
  if (!isRecord(engine['params'])) return false
  if (!isFiniteNumber(engine['timestamp'])) return false
  // 61-03 / 61-30 (T-61-08): the two optional vector fields are VALIDATED,
  // never passed through blind. Absent is valid and means "not a vector
  // stroke" / "Bézier"; a malformed list or an unknown mode refuses the event.
  const anchors = engine['anchors']
  if (anchors !== undefined && normaliseAquarelleAnchors(anchors) === undefined) return false
  const curveMode = engine['curveMode']
  if (curveMode !== undefined && !isAquarelleCurveMode(curveMode)) return false
  // 62-UAT: drawn provenance is optional and, when present, must be `true`.
  const vectorDrawn = engine['vectorDrawn']
  if (vectorDrawn !== undefined && vectorDrawn !== true) return false
  // quick 261128-pfd: the relief-smoothing marker follows the same
  // present-must-be-true rule (fail closed, the vectorDrawn precedent).
  const smoothRelief = engine['smoothRelief']
  if (smoothRelief !== undefined && smoothRelief !== true) return false
  // quick 261130-rvr: the visibility marker is a render input, present must
  // be `true` (absent means visible). Anything else refuses the event.
  const hidden = engine['hidden']
  if (hidden !== undefined && hidden !== true) return false
  // 2026-12-28 UAT round 4: the fluid-reveal marker follows the same
  // present-must-be-true rule (fail closed).
  const photoFluid = engine['photoFluid']
  if (photoFluid !== undefined && photoFluid !== true) return false
  // quick 261203-h8x: the stroke-anchored tip marker is a render input;
  // present must be `true` (absent means the shipped dab-space tip).
  const tipStrokeAnchored = engine['tipStrokeAnchored']
  if (tipStrokeAnchored !== undefined && tipStrokeAnchored !== true) return false
  // quick 261213-tpo: the tip offset is a render input; absent means the
  // shipped 1, a present value must be an integer 0..TIP_OFFSET_MAX (the
  // brushBridge normaliser's domain; u16 since the UAT follow-up that lets
  // the row scale with the canvas). The saved-Roto-script schema runs the
  // same present-rule at its own boundary.
  const tipOffset = engine['tipOffset']
  if (
    tipOffset !== undefined &&
    (typeof tipOffset !== 'number' || !Number.isInteger(tipOffset) || tipOffset < 0 || tipOffset > TIP_OFFSET_MAX)
  ) {
    return false
  }
  // pressure-size-rerender (2026-12-21): the per-stroke Pressure size is a
  // render input; absent means a legacy stroke (document-tuning fallback), a
  // present value must be an integer 0..SOLID_PRESSURE_SIZE_MAX. The saved-
  // Roto-script schema runs the same present-rule at its own boundary.
  const solidPressureSize = engine['solidPressureSize']
  if (
    solidPressureSize !== undefined &&
    (typeof solidPressureSize !== 'number' ||
      !Number.isInteger(solidPressureSize) ||
      solidPressureSize < 0 ||
      solidPressureSize > SOLID_PRESSURE_SIZE_MAX)
  ) {
    return false
  }
  // 261227-ikj: the multi-colour stop record is a render input; absent is
  // valid (a press-only stroke), a present value must pass the fail-closed
  // stop rule (non-empty, safe integer i >= 0, strict #rrggbb, strictly
  // ascending). The saved-Roto-script schema runs the same rule at its own
  // boundary.
  const colorStops = engine['colorStops']
  if (colorStops !== undefined && !isValidColorStops(colorStops)) return false
  // 261229-fu7: the Photo tips pair is a render input; absent is valid (a
  // single-tip stroke), a present value must pass the fail-closed bag /
  // series rule and the pair is present-iff. The saved-Roto-script schema
  // runs the same rule at its own boundary.
  const photoTips = engine['photoTips']
  const tipColors = engine['tipColors']
  if ((photoTips !== undefined) !== (tipColors !== undefined)) return false
  if (photoTips !== undefined && (!isValidPhotoTips(photoTips) || !isValidTipColors(tipColors))) {
    return false
  }
  // quick-261115-oh9: the texture axis. Absent is valid (no texture); a
  // present value must be a non-empty string. The Roto script schema runs
  // the same rule at its own boundary — a script can meet that guard
  // without ever passing through this codec.
  const textureId = engine['textureId']
  if (textureId !== undefined && (typeof textureId !== 'string' || textureId.length === 0)) {
    return false
  }
  return true
}

function clampDiffusion(value: number | undefined): number | undefined {
  if (value === undefined) return undefined
  if (!isFiniteNumber(value) || value <= 0) return 0
  return Math.min(DIFFUSION_CAP, Math.trunc(value))
}

function cloneStrokeForWire(
  stroke: StudioStroke<AquarelleStrokePayload>,
): StudioStroke<AquarelleStrokePayload> {
  const cuisson = Math.min(DIFFUSION_CAP, Math.max(0, Math.trunc(stroke.cuisson)))
  const diffusionFrames = clampDiffusion(stroke.engine.diffusionFrames)
  // 61-03: pass a validated anchor list through the fail-closed validator so
  // the parsed event carries a canonical, frozen copy — never an alias to
  // the untrusted wire object. Absent stays absent (no key is invented).
  const anchors =
    stroke.engine.anchors === undefined
      ? undefined
      : normaliseAquarelleAnchors(stroke.engine.anchors)
  return {
    pts: stroke.pts.map((p) => ({ ...p })),
    ticks: stroke.ticks,
    cuisson,
    motion: stroke.motion ? { ...stroke.motion } : null,
    brushId: stroke.brushId,
    toolOverrides: { ...stroke.toolOverrides },
    traceSeed: stroke.traceSeed,
    recordedOrder: stroke.recordedOrder,
    playFrame: stroke.playFrame,
    color: stroke.color,
    engine: {
      ...stroke.engine,
      params: { ...stroke.engine.params },
      toolOverrides: stroke.engine.toolOverrides
        ? { ...stroke.engine.toolOverrides }
        : undefined,
      diffusionFrames,
      ...(anchors !== undefined ? { anchors } : {}),
      // 261227-ikj: a canonical fresh copy of the stop table — never an
      // alias to the untrusted wire object. Absent stays absent.
      ...(stroke.engine.colorStops !== undefined
        ? {
            colorStops: stroke.engine.colorStops.map((stop) => ({
              i: stop.i,
              color: stop.color,
            })),
          }
        : {}),
      // 261229-fu7 / 261229-m9x: canonical fresh copies of the Photo tips pair
      // — never an alias to the untrusted wire object. Absent stays absent;
      // the optional jitter members ride only when defined (copyPhotoTips).
      ...(stroke.engine.photoTips !== undefined
        ? { photoTips: copyPhotoTips(stroke.engine.photoTips) }
        : {}),
      ...(stroke.engine.tipColors !== undefined ? { tipColors: [...stroke.engine.tipColors] } : {}),
    },
  }
}

function cloneDryForWire(dry: AquarelleDryEvent): AquarelleDryEvent {
  return { kind: 'dry', tick: dry.tick, recordedOrder: dry.recordedOrder }
}

function isPhotoEventShape(value: unknown): value is AquarellePhotoEvent {
  // quick 261217-s2u (D-01): the photo arm runs the same total field
  // validation as the guard — no pts, no brush fields, finite transform.
  return isAquarellePhotoEvent(value)
}

function clonePhotoForWire(photo: AquarellePhotoEvent): AquarellePhotoEvent {
  return clonePhotoEvent(photo)
}

/**
 * Serialize one payload event to the wire form (schemaVersion
 * stamped). Accepts strokes, Dry and Photo placement events. Clamps
 * `diffusionFrames` / `cuisson` to DIFFUSION_CAP (D-19). Total:
 * throws only on a non-event input (caller bug).
 */
export function serialize(event: AquarellePayloadEvent): AquarelleWireEvent {
  if (isAquarelleDryEvent(event)) {
    return {
      schemaVersion: AQUARELLE_SCHEMA_VERSION,
      event: cloneDryForWire(event),
    }
  }
  if (isAquarellePhotoEvent(event)) {
    return {
      schemaVersion: AQUARELLE_SCHEMA_VERSION,
      event: clonePhotoForWire(event),
    }
  }
  if (!isStrokeShape(event)) {
    throw new TypeError('payloadCodec.serialize: expected an AquarellePayloadEvent')
  }
  return {
    schemaVersion: AQUARELLE_SCHEMA_VERSION,
    event: cloneStrokeForWire(event),
  }
}

/**
 * Parse a raw wire event. Total and fail-closed: returns null on
 * any malformed input or unknown schemaVersion, never throws.
 * Order is not applied here — callers sort with
 * comparePayloadEvents when a total order is required.
 */
export function parse(raw: unknown): AquarellePayloadEvent | null {
  if (!isRecord(raw)) return null
  if (raw['schemaVersion'] !== AQUARELLE_SCHEMA_VERSION) return null
  const event = raw['event']
  if (isDryEventShape(event)) return cloneDryForWire(event)
  if (isPhotoEventShape(event)) return clonePhotoForWire(event)
  if (isStrokeShape(event)) return cloneStrokeForWire(event)
  return null
}

/**
 * EngineAdapter.payloadCodec shape for the one payload union.
 * The host never reads `P` — this codec is engine-owned.
 */
export const payloadCodec = {
  serialize,
  parse,
}

// ---------------------------------------------------------------------------
// Fail-closed refusal codes (MOD-05 / D-25 / DATA-02).
//
// Host yields CODES; the Studio names them on the owned-refusal surface
// (55-06 D-09..D-11). These two helpers are the codec-side door: a null parse
// is a named refusal, never a silent drop, never a half-apply. Cross-engine
// discrimination is the envelope's engineId job — this codec only owns the
// payload-shape arm.
// ---------------------------------------------------------------------------

/**
 * Map a failed aquarelle payload parse to the host refusal code. Returns
 * `malformed-engine-payload` when the wire form is unreadable (bad shape /
 * unknown schemaVersion), `null` when it parses. Never throws.
 */
export function classifyAquarellePayloadFailure(raw: unknown): HostScriptRefusalCode | null {
  return parse(raw) === null ? 'malformed-engine-payload' : null
}

/**
 * Build the engine-mismatch refusal for a foreign-engine script offered to an
 * aquarelle target (or the reverse). `detail` carries the package-id pair
 * `"<scriptEngineId>:<targetEngineId>"` so the Studio mapper can name both
 * engines via ENGINE_DISPLAY_NAMES (D-15). Total; never throws.
 */
export function buildEngineMismatchRefusal(
  scriptEngineId: string,
  targetEngineId: string,
): { code: 'engine-mismatch'; detail: string } {
  return { code: 'engine-mismatch', detail: `${scriptEngineId}:${targetEngineId}` }
}
