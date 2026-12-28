// ============================================================
//  photoEvent.ts — the Photo placement timeline event kind
//  (quick 261217-s2u, D-01 / D-04).
//
//  A photo placement is a USER action (Reference Paint), recorded
//  in the script as a distinguished payload event — same shape
//  family as Dry, never a stroke flag, never a second events array.
//  One payload union, one ordering law, one codec.
//
//  The payload carries the source ref (library asset id), the
//  Phase-66 placement transform, the opacity, the record-time
//  project width, the blend mode (quick 261218-vgz), the relief
//  depth (phase 67, D-01/D-03) and the colour grade (hue −180..180°,
//  saturation −1..1, contrast −1..1, exposure −2..+2 EV — 67-UAT-2).
//  The source itself is resolved at bake time and stamped at the
//  key's resolution.
// ============================================================

/** The Phase-66 placement transform (`PhotoReferenceTransform` shape). */
export interface AquarellePhotoTransform {
  x: number
  y: number
  scaleX: number
  scaleY: number
  rotation: number
}

/** Blend modes a photo placement may use against the sheet (quick 261218-vgz). */
export type AquarellePhotoBlendMode = 'normal' | 'screen' | 'multiply' | 'overlay' | 'add'

const PHOTO_BLEND_MODES: readonly AquarellePhotoBlendMode[] = [
  'normal',
  'screen',
  'multiply',
  'overlay',
  'add',
]

function isPhotoBlendMode(value: unknown): value is AquarellePhotoBlendMode {
  return typeof value === 'string' && (PHOTO_BLEND_MODES as readonly string[]).includes(value)
}

/**
 * The Photo placement timeline event. Carries NO pts and NO brush
 * fields — the photo source is a reference resolved at bake time.
 */
export interface AquarellePhotoEvent {
  kind: 'photo'
  /** Integer host-grid tick (recorded at the record clock). */
  tick: number
  /** Recording-order key (same role as StudioStroke.recordedOrder). */
  recordedOrder: number
  /** Per-script photo identity (designation, delete, restore). */
  photoId: number
  /** Timeline frame the placement was painted on. */
  playFrame: number
  /** Key / script the placement belongs to. */
  keyId: string
  /** Library asset id of the source frame (`verdict.ref`). */
  sourceRef: string
  transform: AquarellePhotoTransform
  /** Placement opacity, 0..1. */
  opacity: number
  /** Project width at record time — bake derives zoom = width / projectWidth. */
  projectWidth: number
  /** Blend mode of the placement against the sheet. */
  blendMode: AquarellePhotoBlendMode
  /** Per-placement relief depth, 0..1 (D-01/D-03): 1 = 100%, 0 = exact neutral. */
  reliefDepth: number
  /** Colour grade — hue rotation in degrees, −180..180 (0 = neutral). */
  hue: number
  /** Colour grade — saturation −1..1 (0 = neutral; chroma multiplier 1 + saturation). */
  saturation: number
  /** Colour grade — contrast −1..1 (0 = neutral; multiplies around mid-grey by 1 + contrast). */
  contrast: number
  /** Colour grade — exposure in stops, −2..2 (0 = neutral; linear light × 2^exposure). */
  exposure: number
}

/** Constructor input: everything but the `kind` discriminant. */
export type AquarellePhotoEventInput = Omit<AquarellePhotoEvent, 'kind'>

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) && value >= 0
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function isPhotoTransformShape(value: unknown): value is AquarellePhotoTransform {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const t = value as Record<string, unknown>
  return (
    isFiniteNumber(t['x']) &&
    isFiniteNumber(t['y']) &&
    isFiniteNumber(t['rotation']) &&
    isFiniteNumber(t['scaleX']) &&
    t['scaleX'] !== 0 &&
    isFiniteNumber(t['scaleY']) &&
    t['scaleY'] !== 0
  )
}

/** Narrowing guard for the Photo placement union member (total). */
export function isAquarellePhotoEvent(value: unknown): value is AquarellePhotoEvent {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const v = value as Record<string, unknown>
  if (v['kind'] !== 'photo') return false
  if (!isNonNegativeInteger(v['tick'])) return false
  if (!isFiniteNumber(v['recordedOrder'])) return false
  if (!isNonNegativeInteger(v['photoId'])) return false
  if (!isNonNegativeInteger(v['playFrame'])) return false
  if (!isNonEmptyString(v['keyId'])) return false
  if (!isNonEmptyString(v['sourceRef'])) return false
  if (!isPhotoTransformShape(v['transform'])) return false
  const opacity = v['opacity']
  if (!isFiniteNumber(opacity) || opacity < 0 || opacity > 1) return false
  const reliefDepth = v['reliefDepth']
  if (!isFiniteNumber(reliefDepth) || reliefDepth < 0 || reliefDepth > 1) return false
  const hue = v['hue']
  if (!isFiniteNumber(hue) || hue < -180 || hue > 180) return false
  const saturation = v['saturation']
  if (!isFiniteNumber(saturation) || saturation < -1 || saturation > 1) return false
  const contrast = v['contrast']
  if (!isFiniteNumber(contrast) || contrast < -1 || contrast > 1) return false
  const exposure = v['exposure']
  if (!isFiniteNumber(exposure) || exposure < -2 || exposure > 2) return false
  const projectWidth = v['projectWidth']
  if (!isFiniteNumber(projectWidth) || projectWidth <= 0) return false
  if (!isPhotoBlendMode(v['blendMode'])) return false
  // D-16: no pts, no brush fields on a photo placement event.
  if ('pts' in v || 'brushId' in v || 'brush' in v || 'tool' in v) {
    return false
  }
  return true
}

/**
 * Build a Photo placement event. Every invalid field is rejected by
 * a named RangeError (domain doors); the transform is copied.
 */
export function createPhotoEvent(input: AquarellePhotoEventInput): AquarellePhotoEvent {
  if (!isNonNegativeInteger(input.tick)) {
    throw new RangeError('createPhotoEvent: tick must be a non-negative integer')
  }
  if (!isFiniteNumber(input.recordedOrder)) {
    throw new RangeError('createPhotoEvent: recordedOrder must be a finite number')
  }
  if (!isNonNegativeInteger(input.photoId)) {
    throw new RangeError('createPhotoEvent: photoId must be a non-negative integer')
  }
  if (!isNonNegativeInteger(input.playFrame)) {
    throw new RangeError('createPhotoEvent: playFrame must be a non-negative integer')
  }
  if (!isNonEmptyString(input.keyId)) {
    throw new RangeError('createPhotoEvent: keyId must be a non-empty string')
  }
  if (!isNonEmptyString(input.sourceRef)) {
    throw new RangeError('createPhotoEvent: sourceRef must be a non-empty string')
  }
  const transform = input.transform as Partial<AquarellePhotoTransform> | null | undefined
  if (typeof transform !== 'object' || transform === null) {
    throw new RangeError('createPhotoEvent: transform must be an object')
  }
  if (!isFiniteNumber(transform.x)) {
    throw new RangeError('createPhotoEvent: transform.x must be a finite number')
  }
  if (!isFiniteNumber(transform.y)) {
    throw new RangeError('createPhotoEvent: transform.y must be a finite number')
  }
  if (!isFiniteNumber(transform.rotation)) {
    throw new RangeError('createPhotoEvent: transform.rotation must be a finite number')
  }
  if (!isFiniteNumber(transform.scaleX) || transform.scaleX === 0) {
    throw new RangeError('createPhotoEvent: transform.scaleX must be a non-zero finite number')
  }
  if (!isFiniteNumber(transform.scaleY) || transform.scaleY === 0) {
    throw new RangeError('createPhotoEvent: transform.scaleY must be a non-zero finite number')
  }
  const opacity = input.opacity
  if (!isFiniteNumber(opacity) || opacity < 0 || opacity > 1) {
    throw new RangeError('createPhotoEvent: opacity must be a finite number within 0..1')
  }
  const projectWidth = input.projectWidth
  if (!isFiniteNumber(projectWidth) || projectWidth <= 0) {
    throw new RangeError('createPhotoEvent: projectWidth must be a finite positive number')
  }
  if (!isPhotoBlendMode(input.blendMode)) {
    throw new RangeError(
      'createPhotoEvent: blendMode must be one of normal, screen, multiply, overlay, add',
    )
  }
  const reliefDepth = input.reliefDepth
  if (!isFiniteNumber(reliefDepth) || reliefDepth < 0 || reliefDepth > 1) {
    throw new RangeError('createPhotoEvent: reliefDepth must be a finite number within 0..1')
  }
  const hue = input.hue
  if (!isFiniteNumber(hue) || hue < -180 || hue > 180) {
    throw new RangeError('createPhotoEvent: hue must be a finite number within -180..180')
  }
  const saturation = input.saturation
  if (!isFiniteNumber(saturation) || saturation < -1 || saturation > 1) {
    throw new RangeError('createPhotoEvent: saturation must be a finite number within -1..1')
  }
  const contrast = input.contrast
  if (!isFiniteNumber(contrast) || contrast < -1 || contrast > 1) {
    throw new RangeError('createPhotoEvent: contrast must be a finite number within -1..1')
  }
  const exposure = input.exposure
  if (!isFiniteNumber(exposure) || exposure < -2 || exposure > 2) {
    throw new RangeError('createPhotoEvent: exposure must be a finite number within -2..2')
  }
  return {
    kind: 'photo',
    tick: input.tick,
    recordedOrder: input.recordedOrder,
    photoId: input.photoId,
    playFrame: input.playFrame,
    keyId: input.keyId,
    sourceRef: input.sourceRef,
    transform: {
      x: transform.x,
      y: transform.y,
      scaleX: transform.scaleX,
      scaleY: transform.scaleY,
      rotation: transform.rotation,
    },
    opacity,
    projectWidth,
    blendMode: input.blendMode,
    reliefDepth,
    hue,
    saturation,
    contrast,
    exposure,
  }
}

/**
 * quick 261228-jgk — the source shape of a photo placement: everything the
 * photo-base raster needs (source ref, transform, opacity, project width,
 * blend mode, relief depth, colour grade) without the timeline event identity
 * fields (`kind`, `tick`, `recordedOrder`, `photoId`, `playFrame`, `keyId`).
 * An `AquarellePhotoEvent` is structurally assignable; the document photo
 * reference resolves to this shape via `aquarellePhotoSource.ts`.
 */
export type AquarellePhotoSourcePlacement = Pick<
  AquarellePhotoEvent,
  | 'sourceRef'
  | 'transform'
  | 'opacity'
  | 'projectWidth'
  | 'blendMode'
  | 'reliefDepth'
  | 'hue'
  | 'saturation'
  | 'contrast'
  | 'exposure'
>

/**
 * Deterministic content signature over every source field (joined by '|').
 * The bake compares signatures — content-driven re-bind, never a bare count.
 */
export function photoSourcePlacementSignature(placement: AquarellePhotoSourcePlacement): string {
  return [
    placement.sourceRef,
    placement.transform.x,
    placement.transform.y,
    placement.transform.scaleX,
    placement.transform.scaleY,
    placement.transform.rotation,
    placement.opacity,
    placement.projectWidth,
    placement.blendMode,
    placement.reliefDepth,
    placement.hue,
    placement.saturation,
    placement.contrast,
    placement.exposure,
  ].join('|')
}

/** Copy a Photo placement event, deep-copying the transform. */
export function clonePhotoEvent(event: AquarellePhotoEvent): AquarellePhotoEvent {
  return {
    kind: 'photo',
    tick: event.tick,
    recordedOrder: event.recordedOrder,
    photoId: event.photoId,
    playFrame: event.playFrame,
    keyId: event.keyId,
    sourceRef: event.sourceRef,
    transform: {
      x: event.transform.x,
      y: event.transform.y,
      scaleX: event.transform.scaleX,
      scaleY: event.transform.scaleY,
      rotation: event.transform.rotation,
    },
    opacity: event.opacity,
    projectWidth: event.projectWidth,
    blendMode: event.blendMode,
    reliefDepth: event.reliefDepth,
    hue: event.hue,
    saturation: event.saturation,
    contrast: event.contrast,
    exposure: event.exposure,
  }
}
