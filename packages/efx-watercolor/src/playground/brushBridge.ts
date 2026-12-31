// ============================================================
//  brushBridge — the ONE live/bake mapping between a stored stroke
//  and a vendor Brush, under the two-axis law (quick-261115-oh9).
//
//  A stroke carries TWO independent ids:
//    - `brushId`   the RESPONSE: a preset id that owns every Brush
//                  field — physics, size, spacing, rotation, grain…
//    - `textureId` the TEXTURE: an optional mask id that replaces the
//                  footprint (`tip`) and nothing else.
//
//  The law (supersedes the 63-01 TIP-05 "mask wins" rule):
//    base  = presetFor(brushId)
//    tip   = textureId ? resolveMask(textureId) ?? base.tip : base.tip
//    brush = buildBrush({ ...base, tip }, seed)
//
//  A texture therefore can never turn a fixed-rotation response into
//  a follow tip, and never changes a response scalar. `CUSTOM_BASE`
//  is no longer reachable from any texture path.
//
//  Silent fallback: an unknown, unregistered or dropped texture id
//  paints the response's own procedural tip — never throws, never
//  blanks. `strokeTipData` shares this ONE resolution, so a chip can
//  only ever show what the engine actually stamps.
//
//  quick 261212-p1x: a `${baseId}#vN` clone id resolves to its own
//  registered mask, else to its BASE's registered mask (D-02: same
//  tip, no variation — never a different tip), carrying the base id
//  so the GPU tip cache key stays byte-true (D-06).
//
//  Accepted loss (declared, no migration, no recovery): a phase-63
//  project stroke whose `brushId` IS a texture id replays through
//  `presetFor` → `round`. The texture id used to be the carrier; the
//  new law reads `textureId`, which such a stroke does not have.
// ============================================================

import {
  BRUSH_PRESETS,
  buildBrush,
  isBristleResponse,
  isSurfaceBristleResponse,
  isWatercolorResponse,
  type Brush,
  type BrushPreset,
} from './brushes'
import { SOLID_PRESSURE_SIZE_MAX } from './bristles'
import {
  copyPhotoTips,
  PHOTO_SPRAY_DEFAULT_TEXTURE_ID,
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
  type AquarellePhotoTips,
} from '../payload/toStudioStroke'
import { baseIdForCloneId } from '../brushes/cloneIds'
import { resolveMask } from '../brushes/maskRegistry'

/**
 * Response id → vendor preset id. Unknown ids fall back to 'round'.
 * quick 261124-iq9: the four entries whose targets (`dry`, `stipple`) were
 * retired are deleted; `presetFor`'s unknown-id fallback is the ONE
 * retirement path, so those ids now resolve to 'round' exactly like any
 * other unknown response.
 */
const TIP_TO_PRESET: Record<string, string> = {
  'wc/round-small': 'round',
  'wc/round-medium': 'round',
  'wc/round-large': 'round',
  'wc/round-detail': 'detail',
  'wc/flat-wash': 'flat',
  'wc/flat-angle': 'dagger',
  'wc/texture-sponge': 'sponge',
  'wc/texture-salt': 'spatter',
  'wc/experimental-bloom': 'mop',
  'wc/experimental-bleed': 'mop',
}

/** D-08 multiplier bag (neutral = all 1). */
export interface BrushMultiplierOverrides {
  tip?: number
  aspect?: number
  rotation?: number
  sizeCurve?: number
  scatter?: number
  capacity?: number
  grain?: number
  wetRound?: number
}

/** Options for {@link buildBrushForStroke} — omit for the plain response brush. */
export interface BrushStrokeOptions {
  /** Mask id replacing the footprint; absent/null keeps the response tip. */
  textureId?: string | null
  /**
   * quick 261116-inu: projected-texture orientation in integer DEGREES
   * (-180..180). The STROKE snapshot is the authority at replay; absent means
   * the library row's default. Ignored when no mask supplied the bytes.
   */
  textureRotation?: number | null
  /** D-08 multiplier bag snapshot at record time. */
  overrides?: BrushMultiplierOverrides | null
  /** Tip-noise seed; the bake path must pass the same seed as the live path. */
  seed?: number
  /**
   * quick 261203-h8x: the stroke-anchored along axis (spike 008's anti-step
   * law). Honoured ONLY when a texture mask supplied the tip — the flag can
   * never outlive its texture (the textureId/textureRotation law).
   */
  tipStrokeAnchored?: boolean
  /**
   * quick 261213-tpo rev 3: the tip offset — the impression pitch in
   * DOCUMENT PIXELS. Absent = 1 (the shipped tip stream); 0 = stamp mode
   * (ONE dab per stroke); > 1 stamps one whole-footprint impression per
   * `N` px of stroke travel (the engine's dab schedule). Integer
   * 0..TIP_OFFSET_MAX; anything else normalises to 1.
   */
  tipOffset?: number
  /**
   * pressure-size-rerender (2026-12-21): the per-stroke Pressure size — extra
   * footprint DIAMETER in px at full pen pressure, recorded when the stroke
   * was painted. Honoured ONLY for the Solid response ids ('bristle-solid',
   * 'bristle-solid-paint'); absent = the legacy document-tuning fallback.
   */
  solidPressureSize?: number
  /**
   * 261229-fu7: the per-stroke Photo tips bag — a projected dab of `count`
   * full Medium tips. Honoured ONLY for the eight Medium surface responses;
   * absent/null = the shipped single-tip dab.
   */
  photoTips?: AquarellePhotoTips | null
}

/**
 * quick 261213-tpo (UAT follow-up): the recorded tip-offset domain is the u16
 * range — the AQTL value byte grew from u8 to u16 so an offset can scale with
 * the canvas (the Studio row caps its slider at the working canvas extent;
 * 1080p reads as 0..1920). Anything outside this domain still means the
 * shipped 1, exactly like the pre-widening normaliser.
 */
export const TIP_OFFSET_MAX = 0xffff

/** Sanitise a tip offset: integer 0..TIP_OFFSET_MAX, everything else means the shipped 1. */
export function normalizeTipOffset(v: number | null | undefined): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 1
  const n = Math.trunc(v)
  return n < 0 || n > TIP_OFFSET_MAX ? 1 : n
}

/**
 * pressure-size-rerender (2026-12-21): sanitise a recorded Pressure size —
 * integer 0..SOLID_PRESSURE_SIZE_MAX (truncated); non-finite means ABSENT
 * (the legacy document-tuning fallback), never 0.
 */
export function normalizeSolidPressureSize(
  v: number | null | undefined,
): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined
  const n = Math.trunc(v)
  return n < 0 ? 0 : n > SOLID_PRESSURE_SIZE_MAX ? SOLID_PRESSURE_SIZE_MAX : n
}

/**
 * 261229-fu7: sanitise a Photo tips bag — count rounded to the
 * PHOTO_TIPS_COUNT_MIN..PHOTO_TIPS_COUNT_MAX band, spread / sizeJitter
 * clamped 0..1. A null/undefined bag or a non-finite member means ABSENT
 * (the single-tip dab), never a partial bag.
 * 261229-m9x: the optional rotationJitter / opacityJitter members are
 * validated only when defined (a present non-finite member means the WHOLE
 * bag is absent), clamped 0..1, and copied only when present — an absent
 * optional never gets an invented key.
 */
export function normalizePhotoTips(
  v: AquarellePhotoTips | null | undefined,
): AquarellePhotoTips | undefined {
  if (v === null || v === undefined) return undefined
  const { count, spread, sizeJitter, rotationJitter, opacityJitter } = v
  if (typeof count !== 'number' || !Number.isFinite(count)) return undefined
  if (typeof spread !== 'number' || !Number.isFinite(spread)) return undefined
  if (typeof sizeJitter !== 'number' || !Number.isFinite(sizeJitter)) return undefined
  if (
    rotationJitter !== undefined &&
    (typeof rotationJitter !== 'number' || !Number.isFinite(rotationJitter))
  ) {
    return undefined
  }
  if (
    opacityJitter !== undefined &&
    (typeof opacityJitter !== 'number' || !Number.isFinite(opacityJitter))
  ) {
    return undefined
  }
  return {
    count: Math.min(PHOTO_TIPS_COUNT_MAX, Math.max(PHOTO_TIPS_COUNT_MIN, Math.round(count))),
    spread: Math.min(1, Math.max(0, spread)),
    sizeJitter: Math.min(1, Math.max(0, sizeJitter)),
    ...(rotationJitter !== undefined
      ? { rotationJitter: Math.min(1, Math.max(0, rotationJitter)) }
      : {}),
    ...(opacityJitter !== undefined
      ? { opacityJitter: Math.min(1, Math.max(0, opacityJitter)) }
      : {}),
  }
}

function mult(v: number | undefined, fallback = 1): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback
}

function presetFor(brushId: string): BrushPreset {
  const presetId = TIP_TO_PRESET[brushId] ?? (BRUSH_PRESETS.some((b) => b.id === brushId) ? brushId : 'round')
  return BRUSH_PRESETS.find((b) => b.id === presetId) ?? BRUSH_PRESETS[0]!
}

/**
 * The ONE texture resolution: the requested id when its mask is registered,
 * else — for a `${baseId}#vN` clone id — its BASE id when that base's mask is
 * registered (D-02: same tip, no variation; never a different tip). The
 * returned `resolvedId` is the id the brush carries, so the GPU tip cache key
 * stays byte-true (D-06).
 */
function resolveTextureMask(
  textureId: string | null,
): { mask: Uint8Array; resolvedId: string } | null {
  if (textureId === null || textureId === '') return null
  const mask = resolveMask(textureId)
  if (mask !== null) return { mask, resolvedId: textureId }
  const baseId = baseIdForCloneId(textureId)
  if (baseId === null) return null
  const baseMask = resolveMask(baseId)
  return baseMask === null ? null : { mask: baseMask, resolvedId: baseId }
}

/**
 * The ONE resolution both public readers share: response preset base,
 * texture mask as the footprint when it resolves, `buildBrush` seed.
 */
function resolveStrokeBrush(
  brushId: string,
  textureId: string | null,
  seed: number,
  textureRotation: number | null = null,
  tipStrokeAnchored = false,
  tipOffset = 1,
  solidPressureSize: number | undefined = undefined,
  photoTips: AquarellePhotoTips | undefined = undefined,
): Brush {
  const base = presetFor(brushId)
  // 261229-m9x / quick 261230-suy: the surface-bristle predicate is read ONCE
  // and reused by the two surface-only attach gates (Pressure size, Photo
  // spray default dab image) — Pen 1B / watercolor excluded. The photo tips
  // attach gate below reads the wider nine-bristle predicate (`isBristleResponse`).
  const photoSurface = isSurfaceBristleResponse(base)
  const resolved = resolveTextureMask(textureId)
  // 261229-m9x: a chip-less Photo spray stroke (bag present, surface response,
  // no texture selected) falls back to the internal oil-large Built-in mask as
  // its dab image. An explicit chip wins; an unregistered default mask leaves
  // the procedural tip (no crash).
  const sprayDefaultMask =
    photoTips !== undefined && photoSurface && (textureId === null || textureId === '')
      ? resolveMask(PHOTO_SPRAY_DEFAULT_TEXTURE_ID)
      : null
  const mask = resolved?.mask ?? sprayDefaultMask ?? null
  // `textureId` rides the brush ONLY when the mask supplied the bytes: the
  // engine's GPU tip cache keys on (id, textureId), so an unknown texture must
  // resolve to the same key as no texture at all. A missing clone resolves to
  // its base id — the key of the bytes it actually stamps (quick 261212-p1x).
  // For the Photo spray default the resolved id is the internal oil-large id so
  // the GPU tip flip and uTipMix run exactly like a picked chip (261229-m9x).
  return {
    ...buildBrush({ ...base, tip: mask ?? base.tip }, seed),
    textureId:
      resolved?.resolvedId ??
      (sprayDefaultMask !== null ? PHOTO_SPRAY_DEFAULT_TEXTURE_ID : null),
    // quick 261116-inu: same law for the rotation — it only means something
    // on a textured tip. A textured rotationless stroke carries 0 degrees
    // (the library default); an untextured/unknown one carries null.
    textureRotation: mask ? textureRotation ?? 0 : null,
    // quick 261203-h8x: the same law for the anchored-tip flag — it can
    // never outlive its texture. An untextured stroke stays undefined, so
    // its brush object and every shader input keep the exact pre-change
    // shape.
    tipStrokeAnchored: mask !== null && tipStrokeAnchored === true ? true : undefined,
    // quick 261213-tpo: shipped offset 1 stays ABSENT — the brush object and
    // every shader input keep the exact pre-change shape, and the engine
    // never compiles the offset permutation at 1.
    ...(tipOffset !== 1 ? { tipOffset } : {}),
    // pressure-size-rerender (2026-12-21) / quick 261221-kwj: the per-stroke
    // Pressure size rides ONLY the eight Medium surface responses — the SAME
    // surface-bristle predicate as the record gate (`isSurfaceBristleResponse`,
    // Pen 1B / watercolor excluded); absent keeps the pre-change brush shape
    // and the engine's document-tuning fallback.
    ...(solidPressureSize !== undefined && photoSurface
      ? { solidPressureSize }
      : {}),
    // 261229-fu7 / 261229-m9x / quick 261230-suy: the Photo tips bag rides the
    // NINE Medium bristle responses (the eight surface responses + Pen 1B,
    // `isBristleResponse`) AND — quick 261230-jsj, the Dab brush — the eleven
    // watercolor-group responses; absent keeps the pre-change brush shape.
    // Optional jitter members ride only when present (copyPhotoTips). The
    // Photo spray default dab image (sprayDefaultMask above) and
    // solidPressureSize stay surface-only (photoSurface unchanged).
    ...(photoTips !== undefined && (isBristleResponse(base) || isWatercolorResponse(base))
      ? { photoTips: copyPhotoTips(photoTips) }
      : {}),
  }
}

/**
 * quick 261203-h8x: would this stroke's tip be a TEXTURED BRISTLE gather? The
 * record-marking predicate for the stroke-anchored law: true only when the
 * texture id is non-empty, its mask registered, and the response resolves to
 * a bristle preset (the only path that reads `uTipStrokeAnchored`). Non-bristle
 * responses and unknown/dropped masks never gain the marker.
 */
export function isTexturedBristleResponse(
  brushId: string,
  textureId: string | null | undefined,
): boolean {
  if (textureId === null || textureId === undefined || textureId === '') return false
  // The same one resolution as the brush: a missing clone whose base is
  // registered still supplies a mask, so it keeps the anchored law.
  if (resolveTextureMask(textureId) === null) return false
  return isBristleResponse(presetFor(brushId))
}

/**
 * quick 261213-tpo: does this response id paint through the surface gather
 * (the only sampler that reads `tipOffset`)? Derived from the SAME response
 * resolution the brush takes, so the record gate and the record cannot
 * disagree. The app records the tip offset ONLY for these responses.
 * quick 261221-kwj: the SAME brushId form is the Pressure size record gate
 * (the eight Medium surface responses; Pen 1B and watercolor excluded).
 */
export function isSurfaceBristleResponseId(brushId: string): boolean {
  return isSurfaceBristleResponse(presetFor(brushId))
}

/**
 * quick 261230-suy: the nine Medium bristle responses — the eight surface
 * responses + Pen 1B. The shared predicate of the photoTips attach gate, the
 * three spray gates and the dab-brush gate; the surface-only features
 * (tipOffset, solidPressureSize, burial, marker) stay
 * `isSurfaceBristleResponseId`.
 */
export function isBristleResponseId(brushId: string): boolean {
  return isBristleResponse(presetFor(brushId))
}

/**
 * quick 261230-jsj: the Watercolor-tool sibling of `isSurfaceBristleResponseId`
 * — true for the eleven watercolor-group responses. Reads the SAME presetFor
 * resolution the brush builds; a missing id falls back to 'round' (a watercolor
 * preset) exactly like the brush — the documented accepted loss.
 */
export function isWatercolorResponseId(brushId: string): boolean {
  return isWatercolorResponse(presetFor(brushId))
}

/**
 * quick 261230-jsj / quick 261230-suy: the Dab brush response gate — Medium
 * tool (tool 'brush') + the nine Medium bristle responses (the eight surface
 * + Pen 1B, `isBristleResponseId`), OR Watercolor tool (tool 'watercolor') +
 * the eleven watercolor responses. `tool` is the plain app tool id string;
 * every other tool (blender / water / lift / photoPrint / '') fails closed.
 * Pen 1B is out of the watercolor family.
 */
export function isDabBrushResponseId(brushId: string, tool: string): boolean {
  if (tool === 'brush') return isBristleResponseId(brushId)
  if (tool === 'watercolor') return isWatercolorResponseId(brushId)
  return false
}

/**
 * Build the vendor Brush for a recorded stroke. `brushId` is the
 * RESPONSE id; `textureId` only replaces the tip; `overrides` are the
 * D-08 multipliers from the same snapshot. Same call on the live path
 * and the bake path.
 */
export function buildBrushForStroke(brushId: string, options?: BrushStrokeOptions | null): Brush {
  const base = resolveStrokeBrush(
    brushId,
    options?.textureId ?? null,
    options?.seed ?? 7,
    options?.textureRotation ?? null,
    options?.tipStrokeAnchored === true,
    normalizeTipOffset(options?.tipOffset),
    normalizeSolidPressureSize(options?.solidPressureSize),
    normalizePhotoTips(options?.photoTips),
  )
  const overrides = options?.overrides
  if (!overrides) return base
  return {
    ...base,
    aspect: base.aspect * mult(overrides.aspect),
    angle: base.angle * mult(overrides.rotation),
    pressureSize: base.pressureSize * mult(overrides.sizeCurve),
    spacing: base.spacing / mult(overrides.tip),
    scatter: base.scatter * mult(overrides.scatter),
    capacity: base.capacity * mult(overrides.capacity),
    grain: base.grain * mult(overrides.grain),
    wetRound: base.wetRound * mult(overrides.wetRound),
  }
}

/**
 * The exact tip bytes {@link buildBrushForStroke} would stamp for the
 * same response + texture + seed. Catalog chips render these, so a
 * chip can never show a footprint the engine would not stamp.
 */
export function strokeTipData(brushId: string, textureId: string | null = null, seed = 7): Uint8Array {
  return resolveStrokeBrush(brushId, textureId, seed).tipData
}
