// ============================================================
//  toStudioStroke — the single engine-2 → StudioStroke<P>
//  projection (HOST-02 / D-19). This is the ONLY place engine-2
//  field names meet host field names. After it, host schedules
//  see only StudioStroke<P> shared fields — the host never
//  reads P (R2.2). Engine-1 parameter names are prohibited
//  from P (mirror engine-1 projection discipline; never leak
//  engine-1 param names into P).
//
//  FIELD-MAPPING CONTRACT (identical words to engine-1's
//  toStudioStroke — one law in two places; keep them in lockstep):
//    pts[].tick   ← the recorded 60 Hz tick offset when `pointTicks` is
//                   present (raw pointer timing: repeats and gaps kept),
//                   else the sample index i (legacy index law)
//    ticks        ← max(1, last pts[].tick)
//    cuisson      ← diffusionFrames when > 0, else 0 (capped at 600)
//    motion       ← null
//    brushId      ← the selected RESPONSE id (stable brush-pack key)
//    textureId    ← the selected texture (mask) id, written only when
//                  one was chosen (quick-261115-oh9) — the texture
//                  replaces the footprint, never the response
//    toolOverrides ← the tip's 8 numeric multipliers snapshotted
//                  at record time (R1.7 / D-08) — {} when absent
//    traceSeed    ← hashMutationId(mutationId)   (D-20 / D-25),
//                   mixed with `paintSeedSalt` when recorded
//    recordedOrder ← timestamp (ordering key, never a playback clock)
//    playFrame    ← playFrame ?? null
//    engine       ← opaque engine-2 private fields
//
//  261031-cf9 — `paintSeedSalt` is a RESERVED HOST KEY inside the open
//  canonical `engine.params` bag (the persistence carrier, carried by
//  AQTL's open param record). Engine-2 never reads it: toEngineParams()
//  is a fixed projection of the canonical keys. `traceSeed` is its only
//  consumer — a finite, non-negative salt re-keys the per-stroke RNG so a
//  committed re-bake redraws the stochastic paint texture while points,
//  pressure, brush params, tool overrides and the paper seed stay fixed.
//  Absent (or malformed) keeps today's exact seed, byte for byte.
//
//  The ONE payload union (D-16) also carries Dry events — see
//  dryEvent.ts. This module owns the stroke projection; the union
//  type is re-exported here so callers meet both members at the
//  payload boundary.
// ============================================================

import { hashMutationId, mixStrokeSeed } from '@efxlab/efx-paint-host'
import type { StudioPoint, StudioStroke } from '@efxlab/efx-paint-host/animation'
import type { AquarelleToolOverrides } from '../brushes/tips'
import { projectVectorPath } from './vectorPath'
import type { AquarelleAnchor, AquarelleCurveMode } from './vectorPath'

// The one payload union accepts Dry events alongside strokes (D-16).
export type { AquarelleDryEvent, AquarellePayloadEvent } from './dryEvent'

/**
 * The PAYLOAD tool union — six members (261121-mtu, quick 261225-hvk, quick
 * 261228-fmr).
 *
 * The ENGINE union (`Engine.Tool`, `engine/deposit.ts`'s local
 * `ENGINE_TOOLS`) carries five (brush | water | blender | lift | photoPrint).
 * `'watercolor'` is a PAYLOAD-ONLY paint tool: it adds no deposit law and
 * maps to the engine's `brush` at the adapter seam. The distinction it
 * carries is the brush/medium family the tool exposes (the watercolor group
 * and its medium), not an extra engine mode. Dry is a recorded timeline
 * event, not a paint tool (D-15).
 *
 * Quick 261225-hvk (Quick Prompt 03): the rail's once-pen slot now carries
 * the Blender — a real engine mode, not a payload alias — so the fourth
 * payload member is `blender`, not a renamed `pen`.
 *
 * Quick 261228-fmr: `photoPrint` is the reveal stroke's photo-print tool —
 * a real engine mode of its own (the photo-base pixel deposited through the
 * tip shape, pressure-scaled alpha and relief).
 */
export type AquarelleTool = 'brush' | 'watercolor' | 'water' | 'blender' | 'lift' | 'photoPrint'

/** Exhaustive payload tool list, in tool-row order (`'watercolor'` appended). */
export const AQUARELLE_TOOLS: readonly AquarelleTool[] = Object.freeze([
  'brush',
  'watercolor',
  'water',
  'blender',
  'lift',
  'photoPrint',
] as const)

/**
 * 261121-mtu: the ONE shared paint-tool predicate. A paint tool deposits
 * pigment under the active medium; the Water tool only wets/pushes and the
 * Lift tool only erases. Callers (the auto-promotion gate, the
 * generated-frame paint guard) use this instead of duplicating the list.
 */
export function isAquarellePaintTool(tool: AquarelleTool): boolean {
  return tool === 'brush' || tool === 'watercolor'
}

/**
 * 261227-ikj: one colour STOP of a multi-colour (auto-color continuous)
 * stroke. `i` = the 0-based sample index into `points` where the colour
 * begins; `color` = strict `#rrggbb`. Stops are strictly ascending by `i`
 * and non-empty when present. ABSENT on a press-only stroke — the record
 * stays byte-identical to before.
 */
export interface AquarelleColorStop {
  i: number
  color: string
}

/**
 * 261229-fu7: the per-stroke Photo tips bag — a rendering INPUT beside
 * tipOffset / solidPressureSize on the 8 Medium surface responses. Each dab
 * of a photo-tips stroke projects `count` full Medium tips scattered in a
 * disc of radius `spread x r` around the dab centre; each tip's radius is
 * `r x (1 - sizeJitter x u)` (never bigger than the brush). ABSENT means a
 * single-tip stroke — every existing record stays byte-identical.
 */
export interface AquarellePhotoTips {
  count: number
  spread: number
  sizeJitter: number
  /**
   * 261229-m9x: optional per-tip rotation jitter (0..1) — each tip's angle is
   * the dab angle ± `rotationJitter` full turns. ABSENT = no rotation jitter;
   * present 0 still consumes the seeded draw (the fu7 draw order stays
   * byte-identical for a 3-field bag).
   */
  rotationJitter?: number
  /**
   * 261229-m9x: optional per-tip opacity jitter (0..1) — each tip's body
   * alpha is scaled by `1 - opacityJitter x u`. ABSENT = no opacity jitter.
   */
  opacityJitter?: number
}

/** The recorded Photo tips count band (integer, tips per dab) and series cap. */
export const PHOTO_TIPS_COUNT_MIN = 2
export const PHOTO_TIPS_COUNT_MAX = 8
export const PHOTO_TIPS_MAX_COLORS = 4096

/**
 * 261229-m9x: the internal Built-in tip mask a chip-less Photo spray stroke
 * stamps as its default dab image (the Oil Large 1_LARGE bundle). Resolved
 * through `resolveMask` by brushBridge; an unregistered mask falls back to
 * the procedural tip (no crash).
 */
export const PHOTO_SPRAY_DEFAULT_TEXTURE_ID = 'wc/default-oil-large'

/**
 * 261229-m9x: fresh copy of a Photo tips bag — never an alias. The optional
 * jitter members are copied ONLY when defined, so a 3-field bag stays exactly
 * three keys (never an undefined-valued key, never an absent coerced to 0).
 */
export function copyPhotoTips(bag: AquarellePhotoTips): AquarellePhotoTips {
  return {
    count: bag.count,
    spread: bag.spread,
    sizeJitter: bag.sizeJitter,
    ...(bag.rotationJitter !== undefined ? { rotationJitter: bag.rotationJitter } : {}),
    ...(bag.opacityJitter !== undefined ? { opacityJitter: bag.opacityJitter } : {}),
  }
}

/** Engine-2 private fields carried in the opaque `engine: P` slot. */
export interface AquarelleStrokePayload {
  tool: AquarelleTool
  color: string | null
  params: Record<string, number>
  brushId: string
  toolOverrides?: AquarelleToolOverrides
  /**
   * quick-261115-oh9: the texture (mask) id that replaces the footprint.
   * ABSENT means the response's own tip; `brushId` is never a texture id.
   */
  textureId?: string
  /**
   * quick 261116-inu: the projected-texture orientation in integer DEGREES
   * (-180..180). Present only when a texture supplied the tip. The ONE
   * hundredths boundary is the AQTL byte body; every JSON carrier stays in
   * degrees.
   */
  textureRotation?: number
  /**
   * quick 261203-h8x: true only on a stroke whose textured BRISTLE tip rides
   * the stroke-anchored along axis (spike 008's anti-step law) instead of the
   * shipped dab-space mask. A rendering-INPUT marker: ABSENT means the shipped
   * tip. Only meaningful with `textureId` — brushBridge drops it when no mask
   * resolved, so it can never outlive its texture.
   */
  tipStrokeAnchored?: true
  /**
   * quick 261213-tpo: the tip offset period in chip half-widths — 0 = stamp
   * mode (one impression per stroke), ABSENT = the shipped 1, 2..16 = spaced
   * periods over a dry remainder. A rendering INPUT recorded only for surface
   * bristle responses and only when not 1; brushBridge owns the normalisation.
   */
  tipOffset?: number
  /**
   * pressure-size-rerender (2026-12-21): the per-stroke Pressure size — extra
   * footprint DIAMETER in px at full pen pressure, recorded when the stroke
   * was painted. Rendering INPUT only, written for the Solid family responses
   * and NEVER on a lift; ABSENT means a legacy stroke (the engine falls back
   * to the document tuning bag). Integer 0..500 (SOLID_PRESSURE_SIZE_MAX).
   */
  solidPressureSize?: number
  /**
   * 261227-ikj: the recorded colour STOPS of an auto-color continuous
   * stroke — a rendering INPUT written only when a re-sample changed the
   * colour. The base `color` stays the press-sampled colour and the stops
   * override from their index on. ABSENT on a press-only stroke.
   */
  colorStops?: readonly AquarelleColorStop[]
  mutationId?: number
  diffusionFrames?: number
  timestamp: number
  playFrame?: number
  /**
   * 61-03: the vector path, in document uv. ABSENT means a hand-painted
   * stroke; a non-empty list is the only vector-ness signal (D-01/D-12).
   */
  anchors?: readonly AquarelleAnchor[]
  /**
   * 61-30 (G-20): explicit curve-evaluation discriminator. ABSENT means
   * `bezier`, so a stroke written before this phase evaluates exactly as
   * it did. An evaluation mode, never a third anchor kind.
   */
  curveMode?: AquarelleCurveMode
  /**
   * 62-UAT: true only for a stroke CREATED by the vector pen. Absent on a
   * hand-painted stroke and on a painted stroke later converted to a path,
   * so the stroke list can name "Vector" apart from "<Tool>-Vector". An
   * optional boolean keeps schemaVersion 1 (the anchors/curveMode precedent).
   */
  vectorDrawn?: true
  /**
   * quick 261128-pfd: true only for a Shift-held RELIEF-ONLY erosion stroke —
   * the relief-only dig with no pigment, no water and no sim wake. Absent on
   * every paint stroke. A rendering-INPUT marker like vectorDrawn: it never
   * carries a .mce field of its own.
   */
  smoothRelief?: true
  /**
   * quick 261130-rvr: true only for a stroke the artist HID from the Studio
   * stroke-settings eye. A rendering-INPUT marker like smoothRelief: absent
   * means visible, and a visible stroke never carries the key. The record
   * still exists — hide is a render filter, never a deletion.
   */
  hidden?: true
  /**
   * 2026-12-28 UAT round 4 + 2026-12-29 orb: true only for a watercolor
   * photo-print stroke pressed without Cmd (the normal press) — the fluid
   * reveal (the dab pushes wet + velocity so the sim advects and mixes the
   * photo wash); Cmd held at the press is the plain print. A rendering-INPUT
   * marker like smoothRelief: absent on every ordinary stroke, written only
   * as `true`.
   */
  photoFluid?: true
  /**
   * 261229-fu7: the Photo tips bag (a rendering INPUT beside tipOffset /
   * solidPressureSize) — present only on a stroke painted with Photo tips
   * enabled on a Medium surface response; ABSENT = single-tip stroke.
   * Paired with `tipColors` (present iff).
   */
  photoTips?: AquarellePhotoTips
  /**
   * 261229-fu7: the recorded per-tip photo colours of a Photo tips stroke —
   * one strict `#rrggbb` per emitted tip in emission order, 1..4096 entries
   * (PHOTO_TIPS_MAX_COLORS). Present iff `photoTips` is present.
   */
  tipColors?: readonly string[]
}

/** Host cap policy (55 D-20 / D-19) — engine-owned, script-visible. */
export const DIFFUSION_CAP = 600

/**
 * 261031-cf9: reserved host param key carrying the persisted paint seed
 * salt. It lives inside `engine.params` (open canonical bag) and is the
 * ONLY seed input beyond `mutationId` — never add it to
 * AQUARELLE_GLOBAL_KEYS (sliders must not write it).
 */
export const PAINT_SEED_SALT_PARAM = 'paintSeedSalt'

/**
 * Read the persisted paint seed salt. Total and fail-closed: only a finite
 * number is accepted (truncated to its integer part); absent, NaN,
 * Infinity, a string or a negative value all yield null — the stroke then
 * keeps today's exact `hashMutationId` seed. 0 is a valid salt.
 */
export function paintSeedSaltOf(
  params: Readonly<Record<string, unknown>> | undefined,
): number | null {
  const raw = params?.[PAINT_SEED_SALT_PARAM]
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
  const salt = Math.trunc(raw)
  return salt < 0 ? null : salt
}

/** Raw stylus sample as the engine records it. */
export interface AquarellePoint {
  x: number
  y: number
  p: number
  tx: number
  ty: number
  tw: number
}

/** Runtime stroke shape the engine records (pre-projection). */
export interface AquarelleStroke {
  tool: AquarelleTool
  color: string | null
  params: Record<string, number>
  brushId: string
  points: readonly AquarellePoint[]
  /**
   * Real 60 Hz tick offsets for `points`, when the recorder captured the raw
   * pointer timing. ABSENT means the points sit on consecutive ticks (the
   * legacy index law). Samples may share a tick (a fast pointer reports
   * several per tick) and may skip ticks (a slow one rests); both are the
   * deposit the live sheet actually made, so replay must keep them.
   */
  pointTicks?: readonly number[]
  toolOverrides?: AquarelleToolOverrides
  /** quick-261115-oh9: texture (mask) id; absent keeps the response tip. */
  textureId?: string
  /** quick 261116-inu: projected-texture orientation, integer DEGREES. */
  textureRotation?: number
  /**
   * quick 261203-h8x: the textured-bristle tip rides the stroke-anchored
   * along axis (absent = the shipped dab-space mask). Only meaningful with a
   * `textureId` — a marked stroke always carries one.
   */
  tipStrokeAnchored?: true
  /**
   * quick 261213-tpo: the tip offset period in chip half-widths (0 = stamp
   * mode; absent = the shipped 1). Only meaningful on a surface bristle
   * response — written only when not 1, never as an undefined residue.
   */
  tipOffset?: number
  /**
   * pressure-size-rerender (2026-12-21): the per-stroke Pressure size (px at
   * full pen pressure). Only meaningful on the Solid family responses —
   * written only when recorded, never as an undefined residue, never on a
   * lift.
   */
  solidPressureSize?: number
  /**
   * 261227-ikj: the recorded colour STOPS of an auto-color continuous
   * stroke (absent = press-only, single-colour). Carried into the opaque
   * engine slot by the projection below.
   */
  colorStops?: readonly AquarelleColorStop[]
  mutationId?: number
  diffusionFrames?: number
  timestamp: number
  playFrame?: number
  /** 61-03: the vector path in document uv (absent = hand-painted stroke). */
  anchors?: readonly AquarelleAnchor[]
  /** 61-30 (G-20): explicit curve-evaluation mode (absent = Bézier). */
  curveMode?: AquarelleCurveMode
  /**
   * 62-UAT: true only for a stroke CREATED by the vector pen (absent on a
   * hand-painted stroke and on a converted path).
   */
  vectorDrawn?: true
  /**
   * quick 261128-pfd: true only for a Shift-held relief-only erosion stroke
   * (absent on every paint stroke). A rendering-input marker — never a .mce
   * field of its own.
   */
  smoothRelief?: true
  /** quick 261130-rvr: the Studio eye hid this stroke (absent = visible). */
  hidden?: true
  /**
   * 2026-12-28 UAT round 4 + 2026-12-29 orb: the watercolor fluid-reveal
   * marker — latched by the normal no-Cmd photo-print press (absent = the
   * plain print / an ordinary paint stroke).
   */
  photoFluid?: true
  /**
   * 261229-fu7: the per-stroke Photo tips bag (absent = single-tip stroke).
   * Only meaningful on the 8 Medium surface responses — never on a lift.
   */
  photoTips?: AquarellePhotoTips
  /**
   * 261229-fu7: the recorded per-tip photo colours (one strict `#rrggbb` per
   * emitted tip, emission order). Present iff `photoTips` is present.
   */
  tipColors?: readonly string[]
}

/**
 * Project an engine-2 runtime stroke onto the host `StudioStroke<P>`
 * contract. The single engine-boundary projection (D-19).
 */
export function toStudioStroke(
  s: Readonly<AquarelleStroke>,
): StudioStroke<AquarelleStrokePayload> {
  const baseSeed = hashMutationId(s.mutationId)
  const salt = paintSeedSaltOf(s.params)
  const pointTicks = s.pointTicks
  const pts: StudioPoint[] = s.points.map((p, i) => ({
    x: p.x,
    y: p.y,
    p: p.p,
    tx: p.tx,
    ty: p.ty,
    tw: p.tw,
    // quick 261116-rp: a raw-timed stroke keeps its REAL tick offsets. They
    // are nondecreasing but may repeat or skip — the deposit the live sheet
    // made. Absent/ill-sized timings fall back to the index law.
    tick: pointTicks !== undefined && pointTicks.length === s.points.length
      ? Math.max(0, Math.trunc(pointTicks[i] ?? i))
      : i,
  }))
  // The bake's window walk scans ticks forward and stops at the first one
  // outside the window, so a corrupt trace must never go backwards.
  let previousTick = 0
  for (const point of pts) {
    point.tick = Math.max(previousTick, point.tick)
    previousTick = point.tick
  }
  const lastTick = pts.length > 0 ? pts[pts.length - 1]!.tick : 0
  // 261229-fu7: the Photo tips pair is all-or-nothing — both keys ride
  // together (fresh copies) only when both are present, non-empty, and the
  // stroke is not a lift (the eraser has no tips).
  const photoTipsBag =
    s.photoTips !== undefined &&
    s.tipColors !== undefined &&
    s.tipColors.length > 0 &&
    s.tool !== 'lift'
      ? copyPhotoTips(s.photoTips)
      : undefined
  const tipColours =
    photoTipsBag !== undefined && s.tipColors !== undefined ? [...s.tipColors] : undefined
  return {
    pts,
    ticks: Math.max(1, lastTick),
    cuisson:
      s.diffusionFrames !== undefined && s.diffusionFrames > 0
        ? Math.min(DIFFUSION_CAP, Math.trunc(s.diffusionFrames))
        : 0,
    motion: null,
    brushId: s.brushId,
    toolOverrides: s.toolOverrides ? { ...s.toolOverrides } : {},
    traceSeed: salt === null ? baseSeed : mixStrokeSeed(baseSeed, salt),
    recordedOrder: s.timestamp,
    playFrame: s.playFrame ?? null,
    color: s.color,
    engine: {
      tool: s.tool,
      color: s.color,
      params: { ...s.params } as Record<string, number>,
      brushId: s.brushId,
      toolOverrides: s.toolOverrides ? { ...s.toolOverrides } : undefined,
      // quick-261115-oh9: written ONLY when a texture was chosen, so an
      // untextured stroke keeps its exact pre-texture key set. A LIFT never
      // carries one — the eraser has no texture, and the one projection is
      // where that law is enforced for every producer (record, restore,
      // duplicate, script copy).
      ...(s.textureId !== undefined && s.tool !== 'lift' ? { textureId: s.textureId } : {}),
      // quick 261116-inu: the rotation is a texture-side property — written
      // only when the stroke carries one, never as a `textureRotation:
      // undefined` residue (the textureId precedent above).
      ...(s.textureRotation !== undefined && s.tool !== 'lift'
        ? { textureRotation: s.textureRotation }
        : {}),
      mutationId: s.mutationId,
      diffusionFrames: s.diffusionFrames,
      timestamp: s.timestamp,
      playFrame: s.playFrame,
      // 61-03: conditional canonical terms — each vector field is written
      // ONLY when present, so a hand-painted stroke keeps its exact
      // pre-vector key set and a mode-only stroke gains that key alone.
      ...(s.anchors !== undefined ? { anchors: projectVectorPath(s.anchors) } : {}),
      ...(s.curveMode !== undefined ? { curveMode: s.curveMode } : {}),
      ...(s.vectorDrawn === true ? { vectorDrawn: true as const } : {}),
      // quick 261128-pfd: the relief-smoothing marker is written LAST and
      // ONLY as `true`, so every pre-existing key position is unchanged and
      // a paint stroke keeps its exact pre-change key set.
      ...(s.smoothRelief === true ? { smoothRelief: true as const } : {}),
      // quick 261203-h8x: the stroke-anchored tip marker follows the same
      // law — written ONLY as `true`, so an unmarked stroke keeps its exact
      // pre-change key set. The textureId projection above is unchanged: the
      // marker rides beside its texture, never replaces it.
      ...(s.tipStrokeAnchored === true ? { tipStrokeAnchored: true as const } : {}),
      // quick 261213-tpo: the tip offset follows the same conditional law —
      // written only when the stroke carries one (the record gate already
      // limits it to surface bristle responses, value !== 1), never as an
      // undefined residue, and never on a lift (the eraser has no tip).
      ...(s.tipOffset !== undefined && s.tool !== 'lift' ? { tipOffset: s.tipOffset } : {}),
      // pressure-size-rerender (2026-12-21): the per-stroke Pressure size
      // follows the same conditional law — written only when the stroke
      // carries one (the record gate limits it to the Solid family), never as
      // an undefined residue, and never on a lift.
      ...(s.solidPressureSize !== undefined && s.tool !== 'lift'
        ? { solidPressureSize: s.solidPressureSize }
        : {}),
      // 261227-ikj: the multi-colour rendering input follows the same
      // conditional law — written only when a re-sample landed (non-empty),
      // as a fresh mapped copy, never as an undefined residue.
      ...(s.colorStops !== undefined && s.colorStops.length > 0
        ? { colorStops: s.colorStops.map((stop) => ({ i: stop.i, color: stop.color })) }
        : {}),
      // quick 261130-rvr: the visibility marker follows the same law — LAST,
      // ONLY as `true`, so a visible stroke keeps the exact pre-change key
      // set and every earlier key position stays put.
      ...(s.hidden === true ? { hidden: true as const } : {}),
      // 2026-12-28 UAT round 4 + 2026-12-29 orb: the watercolor fluid-reveal
      // marker follows the same conditional law — LAST, ONLY as `true`, so
      // every existing stroke keeps its exact pre-change key set.
      ...(s.photoFluid === true ? { photoFluid: true as const } : {}),
      // 261229-fu7: the Photo tips pair follows the same conditional law —
      // written LAST as fresh copies, only when both halves are present (the
      // record gate already limits it to the 8 Medium surface responses),
      // never as an undefined residue, never on a lift.
      ...(photoTipsBag !== undefined ? { photoTips: photoTipsBag } : {}),
      ...(tipColours !== undefined ? { tipColors: tipColours } : {}),
    },
  }
}
