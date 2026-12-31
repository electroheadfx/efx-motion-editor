// ============================================================
//  aquarelleRecordState — the ONE aquarelle record-path commit
//  seam (56-07). Live param bag + selected tip multipliers +
//  active tool; snapshot at record time, never at play time
//  (AQUA-04 / D-08 / R1.7).
//
//  Setters are compare-then-write (efx-preact-reactivity rule 3)
//  so a same-value commit is a no-op (no undo record, no revision
//  bump). The snapshot is the sole params channel — never a
//  second bag.
// ============================================================

import { signal, type Signal } from '@preact/signals';
import {
  DEFAULT_AQUARELLE_CURVE_MODE,
  DIFFUSION_CAP,
  PAINT_SEED_SALT_PARAM,
  anchorsEqual,
  createDryEvent,
  createPhotoEvent,
  evaluateAquarellePath,
  isAquarelleCurveMode,
  isAquarelleDryEvent,
  isAquarellePhotoEvent,
  normaliseAquarelleAnchors,
  paintSeedSaltOf,
  projectVectorPath,
  resolveAquarelleCurveMode,
  toStudioStroke,
  type AquarelleAnchor,
  type AquarelleCurveMode,
  type AquarelleDryEvent,
  type AquarellePayloadEvent,
  type AquarellePhotoBlendMode,
  type AquarellePhotoEvent,
  type AquarellePhotoTips,
  type AquarellePhotoTransform,
  type AquarellePoint,
  type AquarelleStroke,
  type AquarelleStrokePayload,
  type AquarelleTool,
} from '@efxlab/efx-watercolor/payload';
import {
  NEUTRAL_TOOL_OVERRIDES,
  TOOL_OVERRIDE_FIELDS,
  findTip,
  toolOverridesFromTip,
  type AquarelleToolOverrides,
} from '@efxlab/efx-watercolor/brushes';
import {
  BRUSH_PRESETS,
  DEFAULT_MEDIUM_ID,
  DEFAULT_SOLID_TUNING,
  SOLID_TUNING_BANDS,
  baseIdForCloneId,
  brushGroupOf,
  copyPhotoTips,
  isBristleResponseId,
  isDabBrushResponseId,
  isSurfaceBristleResponseId,
  isTexturedBristleResponse,
  listRegisteredMaskIds,
  mediumById,
  PHOTO_TIPS_COUNT_MAX,
  PHOTO_TIPS_COUNT_MIN,
  resolveMask,
  TIP_OFFSET_MAX,
  type MediumId,
  type MediumParamKey,
  type SolidTuning,
} from '@efxlab/efx-watercolor';
import type { PhysicPaintSavedBrushResponse } from '../../../types/physicPaint';
import { libraryRowFor, resolveCatalogTip } from '../../../stores/aquarelleBrushCatalog';
import { canonicalFromDiameter, diameterFromCanonical } from '../engine/aquarelleBrushSize';
import { aquarelleFullPressureSizeFor } from '../engine/aquarelleFootprint';
import {
  buildKeyIdentityFrameMap,
  type KeyIdentityFrameRecord,
} from '../roto/keyIdentityFrameMap';
import {
  aquarelleColorMode,
  aquarelleDabBrushEnabled,
  aquarellePhotoRevealEnabled,
  setAquarelleDabBrushEnabled,
} from './aquarelleAutoColor';
import { disarmAquarellePicker } from './aquarelleColorPicker';
import { exitRailMotionEditing } from './railMotionEditingMode';
import { reorderForStackPosition, targetIndexForStackPosition } from './stackOrder';
import {
  VECTOR_STROKE_BASE_PRESSURE,
  resampleVectorSpineWithPressureLaw,
} from './vectorPathHandles';

/** The 8 AQUA-04 globals. `size` maps to the shared Size slider (D-05). */
export interface AquarelleGlobalParams {
  size: number;
  water: number;
  load: number;
  flow: number;
  bleed: number;
  dry: number;
  edge: number;
  granulation: number;
  /**
   * 261028-k03b: Lift (eraser) strength 0..100, recorded with the stroke so
   * the live pass, the bake and the cached-raster punch erase alike. 22 is
   * the pre-strength hardcoded amount; strokes without the key keep it.
   */
  lift: number;
  /**
   * Phase 64 (v2.2.0): the medium keys. 0 is neutral for viscosity, body and
   * emboss — a pre-milestone recorded bag without them replays
   * byte-identically. They ride the one key list below, so the record loop
   * and the selection write allowlist both carry them; the engine mapping
   * clamps their projection (wetSeconds excepted — seconds).
   * Quick 261123-hr5: emboss is SIGNED — its recorded bag carries -100..100
   * (negative subtracts thickness) and the mapping clamps it to -1..1; the
   * medium records below keep 0..100 and never carry a negative emboss.
   */
  viscosity: number;
  body: number;
  emboss: number;
  /**
   * Quick 261220-owk: the progressive Replace amount, 0..100 (default 0).
   * The engine maps it to λ = value/100 clamped 0..1: a depositing dab planes
   * away its share of the underlayer's relief before adding its own slab.
   */
  reliefReplace: number;
  /**
   * Quick 261222-vo7: the Medium edge-thickness ridge, 0..100 (default 0).
   * 0 = no edge thickness (identity — the neutral deposit, no rim), 100 =
   * very high. The engine maps it to the shader's uReliefEdge (0..1) and the
   * edge term is strictly multiplicative in it; the eight Medium surface
   * preset bags carry 50 and Pen 1B carries 0.
   */
  reliefEdge: number;
  /**
   * Quick 261225-gdd: how pen pressure adds paint thickness, 0..100 (default
   * 50). 50 is neutral — today's ramp; 0 lays no thickness whatever the
   * pressure (the edge-thickness ridge still draws); 100 is max thickness
   * whatever the pressure. The engine maps it to the 0..1 reliefPressure the
   * thickness gain reads.
   */
  reliefPressure: number;
  /**
   * Quick 261226-qeu (the 2026-12-25 artist ruling): the Blend tool's two
   * canonical keys, 0..100 (default 50). The Blend stroke is the pigment-free
   * Medium stroke — no water, no push. `blendStrength` is the blend weight:
   * the engine runs blendWeight -> pickupResponse on the carrier pickup and
   * the gather smear (0 = inert stroke, 100 = full weight); `dilution` widens
   * the shared brush footprint spread (blendSpread = 1 + 0.5 * dilution:
   * 0 = 1x, 100 = 1.5x). Both ride the record loop and the selection write
   * allowlist; the blender context alone renders them.
   */
  blendStrength: number;
  dilution: number;
  /**
   * Quick 261227-ctf: the Blend tool's paint-mask option, 0..100, default 100
   * (ON). 100 = ignore the paint mask (the engine skips the blank-paper gate
   * so the Blend can brush its stroke border out on blank paper; blank far
   * from paint stays blank); 0 = the 261226-qeu masked law (the Blend is
   * clipped to the painted area). Rides the record loop and the selection
   * write allowlist; the blender context alone renders it as the "Ignore
   * paint mask" switch row.
   */
  blendIgnoreMask: number;
  /**
   * 64-22 (D-22, §6): the gather's coverage-band width, 0..100. 0 is the §6
   * `paint.softness` band — a pre-milestone bag replays unchanged.
   */
  feather: number;
  /**
   * 64-22, revised by 261119-pod (D-A) (§3.1, §3.3, §6): the §3.1 carrier
   * pickup rate, 0..100 (default 100). ONE knob: it also drives the §3.3
   * deposit smear, and both ceilings live in the shader.
   */
  pickup: number;
  /** 64-22 (§3.1, §6): §3.1 carrier refill rate, 0..100 (default 60). */
  refill: number;
  /**
   * 64-22 (§3.4, §6): the last-touch lifetime in SECONDS (>= 1, default 7).
   * It rides the recorded bag for replay determinism — and `applyAquarelleMedium`
   * therefore writes it like any other medium key — but it owns NO UI row: it
   * is seconds, not a 0..100 slider, and the panel's ×100 reset law would
   * corrupt it.
   */
  wetSeconds: number;
  /**
   * 2026-11-27 (artist's live ruling): `edgeFade` is now ONE GLOBAL
   * transparency for the per-stroke translucent layer, 0..100 — 0 is the
   * shipped opaque path (the layer is bypassed), 100 is fully transparent.
   * The lateral fade and its `edgeFalloff` shape bias are retired; the key
   * remains in the record loop and the selection write allowlist so the
   * schema and Reset keep their shape.
   */
  edgeFade: number;
  edgeFalloff: number;
  /**
   * Quick 261128-r9p: the Edge-blur pair, 0..100. `edgeBlur` softens the
   * stroke's silhouette by a mass-conserving SPATIAL redistribution of the
   * deposited film (never the retired lateral-opacity law); `edgeBlurFalloff`
   * sets the reach, 50 the neutral band. Both ride the record loop and the
   * selection write allowlist. Blur 0 is neutral by branch — the engine's
   * layer gate stays closed and a pre-milestone bag replays byte-identically.
   */
  edgeBlur: number;
  edgeBlurFalloff: number;
  /**
   * Spec 11 (Feather noise / Feather falloff): the break-up pair, 0..100.
   * `featherNoise` is the artist's scale — 0 is a clean edge, 20 the
   * delivered base look (the neutral program and the default), then light at
   * 40, medium at 60 and the full three-scale break-up at 100.
   * `featherFalloff` shapes the opening with the shipped exponent map (0
   * broad / 50 linear / 100 rim). Both ride the record loop and the selection
   * write allowlist; the engine switches to the law program at any value but
   * 20, or when the falloff leaves 50.
   */
  featherNoise: number;
  featherFalloff: number;
  /**
   * 2026-11-28 (the Fibers section): the drawn bristle trellis.
   * `fiberWarp` scales the seeded run-lattice displacement (100 = shipped,
   * 0 = straight lattice); `fiberLine` (row band 0..70) / `fiberCell` (row
   * band 0..30) / `fiberValue` overlay the brush's own per-bristle lanes on
   * the deposit (continuous absorbance, the pickup field's 6-px cells,
   * pigment value). Bristle rows only; the 100/0/0/0 defaults keep the
   * shipped mark byte-identical.
   */
  fiberWarp: number;
  fiberLine: number;
  fiberCell: number;
  fiberValue: number;
}

export type AquarelleGlobalKey = keyof AquarelleGlobalParams;

export const AQUARELLE_GLOBAL_KEYS: readonly AquarelleGlobalKey[] = Object.freeze([
  'size',
  'water',
  'load',
  'flow',
  'bleed',
  'dry',
  'edge',
  'granulation',
  'lift',
  'viscosity',
  'body',
  'emboss',
  'reliefReplace',
  'reliefEdge',
  'reliefPressure',
  'blendStrength',
  'dilution',
  'blendIgnoreMask',
  'feather',
  'pickup',
  'refill',
  'wetSeconds',
  'edgeFade',
  'edgeFalloff',
  'edgeBlur',
  'edgeBlurFalloff',
  'featherNoise',
  'featherFalloff',
  'fiberWarp',
  'fiberLine',
  'fiberCell',
  'fiberValue',
] as const);

export const DEFAULT_AQUARELLE_PARAMS: Readonly<AquarelleGlobalParams> = Object.freeze({
  size: 12,
  water: 50,
  load: 50,
  flow: 50,
  bleed: 50,
  dry: 50,
  edge: 50,
  granulation: 50,
  lift: 22,
  viscosity: 0,
  body: 0,
  emboss: 0,
  reliefReplace: 0,
  reliefEdge: 0,
  reliefPressure: 50,
  // quick 261225-hvk: the Blender context's pair — 50 is the neutral default.
  blendStrength: 50,
  dilution: 50,
  // quick 261227-ctf: the Blend paint-mask option defaults ON (ignore the mask).
  blendIgnoreMask: 100,
  feather: 0,
  pickup: 100,
  refill: 60,
  wetSeconds: 7,
  // Spec 10: the shipped edge — no transparency, the linear falloff shape.
  edgeFade: 0,
  edgeFalloff: 50,
  // quick 261128-r9p: blur 0 is the neutral gate, falloff 50 the neutral band.
  edgeBlur: 0,
  edgeBlurFalloff: 50,
  // Spec 11 re-index (2026-11-27k): 20 is the delivered base look (neutral
  // program); falloff 50 is the linear opening shape.
  featherNoise: 20,
  featherFalloff: 50,
  // 2026-11-28 (Fibers): the shipped displacement at full, the overlay off.
  fiberWarp: 100,
  fiberLine: 0,
  fiberCell: 0,
  fiberValue: 0,
});

/** D-08 multiplier band. */
export const MULTIPLIER_MIN = 0.5;
export const MULTIPLIER_MAX = 2.0;
export const MULTIPLIER_DEFAULT = 1.0;

/**
 * 2026-11-22 (artist): a fresh Studio opens on the ACRYLIC family — the
 * Gouache response (`bristle-round`) selected, the Brush tool (derived from
 * the tip's group, never hardcoded) and the acrylic medium record (displayed
 * as Gouache, quick 261124-iq9) loaded into the bag, so the Paint panel, the
 * response grid and the live params all describe the same medium.
 * Existing recorded strokes keep the brushId and params they carry — this
 * only describes a fresh session's first stroke.
 */
const DEFAULT_TIP_ID = 'bristle-round';
const INITIAL_MEDIUM_ID: MediumId = 'acrylic';
/**
 * quick 261122-gys (artist decision 2026-11-22): the Acrylic family's landing
 * brush. The acrylic group now holds exactly one preset, `bristle-round`
 * (quick 261124-iq9 deleted its flat sibling), which is also
 * `ACRYLIC_DEFAULT_TIP_ID`; the stated default and its special case are kept
 * as the family's identity.
 */
const ACRYLIC_DEFAULT_TIP_ID = 'bristle-round';

export const aquarelleParams = signal<AquarelleGlobalParams>({
  ...DEFAULT_AQUARELLE_PARAMS,
  ...mediumById(INITIAL_MEDIUM_ID)!.params,
});
/**
 * quick 261121-mtu (rev 3): the fresh Studio's tool follows the DEFAULT BRUSH's
 * family — `bristle-round` is an acrylic preset (displayed as Gouache), so the
 * opening tool is Brush. Derived, never hardcoded: changing the default brush
 * moves the opening tool with it.
 */
export const aquarelleActiveTool = signal<AquarelleTool>(paintToolForTip(DEFAULT_TIP_ID));
export const aquarelleSelectedTipId = signal<string | null>(DEFAULT_TIP_ID);
export const aquarelleToolOverrides = signal<AquarelleToolOverrides>({
  ...NEUTRAL_TOOL_OVERRIDES,
});
/**
 * 261028-k03c D1: the Lift (eraser) tool owns a SEPARATE tip selection. A Lift
 * shape pick never flips the active tool to Brush and never mutates the Brush
 * selection or its multiplier bag — the two surfaces are independent, and the
 * Lift stroke records its tip in the same `brushId` field so live, bake and
 * punch share one number.
 */
export const aquarelleLiftTipId = signal<string | null>('filbert');
/**
 * quick-261115-oh9: the texture axis. A texture (a mask id registered in the
 * engine) is a SETTING of the active brush RESPONSE — it replaces the
 * footprint and nothing else. Studio-realm selection only; the recorded
 * stroke carries it on `engine.textureId`. The eraser never reads it.
 */
export const aquarelleSelectedTextureId = signal<string | null>(null);
/**
 * Phase 64 (D-01/D-03): the selected built-in medium. It is a LABEL over the
 * live bag, never a second parameter store — a manual global tweak leaves it
 * selected (no "edited" marker), and re-picking re-applies the full record.
 * Compare-then-write, like every other selection signal.
 */
export const aquarelleSelectedMediumId = signal<MediumId | null>(INITIAL_MEDIUM_ID);

/**
 * quick 261207-hnq (D-5): the Solid Bristle tuning — session memory exactly
 * like the watercolor multipliers. Initialised from a COPY of
 * DEFAULT_SOLID_TUNING; no brush or tool switch (selectAquarelleTip /
 * selectAquarellePaintTool / the response restore) ever writes it, so a tuned
 * value survives crossings, and the shared defaults bag stays recoverable for
 * a later bake (this quick is live-only, D-7).
 */
export const aquarelleSolidTuning = signal<SolidTuning>({ ...DEFAULT_SOLID_TUNING });

/**
 * quick 261221-lqu (direct-drag revision): which band of the Studio top-bar
 * dual-band Brush size control is ACTIVE — the band the ± steppers step. A
 * thumb drag or a readout focus/click activates that band. Session-only UI
 * state — never recorded, never persisted; `'size'` default starts with the
 * Brush size thumb active. Compare-then-write like every other selection
 * signal; no brush or tool switch ever writes it.
 */
export type AquarelleBrushSizeBand = 'size' | 'pressure';
export const aquarelleBrushSizeBand = signal<AquarelleBrushSizeBand>('size');
export function setAquarelleBrushSizeBand(band: AquarelleBrushSizeBand): void {
  if (aquarelleBrushSizeBand.value === band) return;
  aquarelleBrushSizeBand.value = band;
}

/**
 * quick 261213-tpo rev 3: the tip offset — a SETTING of the active brush
 * RESPONSE (like `aquarelleSelectedTextureId`), session-only. 0 stamps once
 * (the whole stroke is one impression), 1 is the shipped tip stream, and
 * N > 1 stamps one whole-footprint impression per N DOCUMENT PIXELS of
 * travel (the Studio slider's ceiling is the working canvas extent). The
 * record gate writes it only for surface bristle responses at value !== 1.
 */
export const aquarelleTipOffset = signal<number>(1);

/**
 * 261229-fu7 / 261229-m9x / quick 261230-llr: the Photo spray / Dab brush
 * paint-control state — a session-only setting of the active Medium surface
 * response (like `aquarelleTipOffset`). The record gate writes the bag for
 * the 8 Medium surface responses in the Photo spray colour mode
 * (`aquarelleColorMode() === 'spray'`) under a non-lift tool when the key has
 * photo availability, AND through the separate session-only Dab brush toggle
 * (`aquarelleDabBrushEnabled`, normal/auto colour modes only, no photo
 * requirement) on the Medium and Watercolor responses. The dab toggle is not
 * a colour mode. The defaults are the CONTEXT locked ones: Dabs 5, Spread
 * 50 %, Size jitter 40 %, Rotation jitter 100 %, Opacity jitter 100 %.
 *
 * quick 261230-mz4: the bag is PER RESPONSE since mz4 — it rides the response
 * session memory (captured/restored with the response switch, beside the
 * dab toggle) and the same five defaults land on a first visit and on the
 * Paint-tab Reset (`AQUARELLE_PHOTO_TIPS_DEFAULTS`).
 */
export interface AquarellePhotoTipsState {
  count: number;
  spread: number;
  sizeJitter: number;
  rotationJitter: number;
  opacityJitter: number;
}

/**
 * quick 261230-mz4 — the CONTEXT-locked five-field defaults: the signal
 * initializer, the first-visit reset and the Paint-tab Reset all land exactly
 * these numbers (Dabs 5, Spread 50 %, Size jitter 40 %, Rotation jitter 100 %,
 * Opacity jitter 100 %).
 */
export const AQUARELLE_PHOTO_TIPS_DEFAULTS: Readonly<AquarellePhotoTipsState> = {
  count: 5,
  spread: 0.5,
  sizeJitter: 0.4,
  rotationJitter: 1,
  opacityJitter: 1,
};

export const aquarellePhotoTips = signal<AquarellePhotoTipsState>({
  ...AQUARELLE_PHOTO_TIPS_DEFAULTS,
});

/**
 * 261229-fu7 / 261229-m9x: whether the current key carries a paint photo
 * source — a painted photo placement OR a frame-resolved Photo Reference
 * placement. Set by PhysicsPaintStudio's rightPanel memo (guarded echo). The
 * EFFECTIVE Photo spray gate beside the colour mode: without a photo the bag,
 * the live brush binding and the tip source all drop to the neutral
 * single-tip path — no silent single-colour tips (spec §3, acceptance row 7).
 */
export const aquarellePhotoTipsAvailable = signal(false);

/**
 * The ONE Photo spray setter: count rounds and clamps to PHOTO_TIPS_COUNT_MIN..
 * PHOTO_TIPS_COUNT_MAX; spread / sizeJitter / rotationJitter / opacityJitter
 * are finite-guarded and clamped 0..1 (non-finite keeps the current value).
 * Compare-then-write on all five fields — an unchanged commit never wakes
 * subscribers or allocates.
 */
export function setAquarellePhotoTips(partial: Partial<AquarellePhotoTipsState>): void {
  const current = aquarellePhotoTips.peek();
  const count =
    typeof partial.count === 'number' && Number.isFinite(partial.count)
      ? Math.min(PHOTO_TIPS_COUNT_MAX, Math.max(PHOTO_TIPS_COUNT_MIN, Math.round(partial.count)))
      : current.count;
  const spread =
    typeof partial.spread === 'number' && Number.isFinite(partial.spread)
      ? Math.min(1, Math.max(0, partial.spread))
      : current.spread;
  const sizeJitter =
    typeof partial.sizeJitter === 'number' && Number.isFinite(partial.sizeJitter)
      ? Math.min(1, Math.max(0, partial.sizeJitter))
      : current.sizeJitter;
  const rotationJitter =
    typeof partial.rotationJitter === 'number' && Number.isFinite(partial.rotationJitter)
      ? Math.min(1, Math.max(0, partial.rotationJitter))
      : current.rotationJitter;
  const opacityJitter =
    typeof partial.opacityJitter === 'number' && Number.isFinite(partial.opacityJitter)
      ? Math.min(1, Math.max(0, partial.opacityJitter))
      : current.opacityJitter;
  if (
    count === current.count &&
    spread === current.spread &&
    sizeJitter === current.sizeJitter &&
    rotationJitter === current.rotationJitter &&
    opacityJitter === current.opacityJitter
  ) {
    return;
  }
  aquarellePhotoTips.value = { count, spread, sizeJitter, rotationJitter, opacityJitter };
}

/**
 * quick 261213-tpo rev 5 (artist's UI ruling): the three tip-spacing MODES
 * the Paint tab's first row exposes — Projection (0: one impression per
 * stroke), Brush (1: the shipped tip stream Sampling works on, the default
 * until the response says otherwise) and Spray (a stepped pitch). The mode is
 * a session-only, per-response label beside `aquarelleTipOffset`; the
 * RECORDED value stays the ONE number (`0 / 1 / step`), so records, replay
 * and the bake never see the mode.
 */
export type AquarelleTipOffsetMode = 'projection' | 'brush' | 'spray';
export const aquarelleTipOffsetMode = signal<AquarelleTipOffsetMode>('brush');
/** The Spray mode's pitch in document px (min 1, per response). */
export const aquarelleTipOffsetStep = signal<number>(1);

/** The effective recorded value the mode projections write. */
function effectiveTipOffset(): number {
  const mode = aquarelleTipOffsetMode.value;
  if (mode === 'projection') return 0;
  if (mode === 'brush') return 1;
  return aquarelleTipOffsetStep.value;
}

/** The Paint tab's mode picker: Projection writes 0, Brush 1, Spray its step. */
export function setAquarelleTipOffsetMode(mode: AquarelleTipOffsetMode): void {
  if (aquarelleTipOffsetMode.value !== mode) aquarelleTipOffsetMode.value = mode;
  setAquarelleTipOffset(effectiveTipOffset());
}

/** The Spray slider: integer 1..TIP_OFFSET_MAX, compare-then-write. */
export function setAquarelleTipOffsetStep(value: number): void {
  const resolved = !Number.isFinite(value)
    ? 1
    : Math.max(1, Math.min(TIP_OFFSET_MAX, Math.trunc(value)));
  if (aquarelleTipOffsetStep.value !== resolved) aquarelleTipOffsetStep.value = resolved;
  if (aquarelleTipOffsetMode.value === 'spray') setAquarelleTipOffset(resolved);
}

/** The ONE tip-offset setter: integer 0..TIP_OFFSET_MAX (trunc; non-finite → 1), compare-then-write. */
export function setAquarelleTipOffset(value: number): void {
  const resolved = !Number.isFinite(value)
    ? 1
    : Math.max(0, Math.min(TIP_OFFSET_MAX, Math.trunc(value)));
  if (aquarelleTipOffset.value === resolved) return;
  aquarelleTipOffset.value = resolved;
}

/** Restore a remembered (mode, step, value) triple in one compare-then-write. */
function restoreTipOffsetState(
  tipOffset: number,
  tipMode: AquarelleTipOffsetMode,
  tipStep: number,
): void {
  if (aquarelleTipOffsetMode.value !== tipMode) aquarelleTipOffsetMode.value = tipMode;
  if (aquarelleTipOffsetStep.value !== tipStep) aquarelleTipOffsetStep.value = tipStep;
  setAquarelleTipOffset(tipOffset);
}

/**
 * quick 261207-hnq (D-4/T-01): the ONE app-side tuning setter. Every provided
 * key is finite-guarded and clamped to SOLID_TUNING_BANDS, and the signal is
 * reassigned only when a value actually changed (compare-then-write, lazy
 * copy — an unchanged commit never wakes subscribers or allocates).
 */
export function setAquarelleSolidTuning(partial: Partial<SolidTuning>): void {
  const current = aquarelleSolidTuning.peek();
  let resolved: SolidTuning | null = null;
  for (const key of Object.keys(SOLID_TUNING_BANDS) as (keyof SolidTuning)[]) {
    const proposal = partial[key];
    if (proposal === undefined || !Number.isFinite(proposal)) continue;
    const band = SOLID_TUNING_BANDS[key];
    const clamped = Math.max(band.min, Math.min(band.max, proposal));
    if (clamped === current[key]) continue;
    if (resolved === null) resolved = { ...current };
    resolved[key] = clamped;
  }
  if (resolved === null) return;
  aquarelleSolidTuning.value = resolved;
}

/**
 * Phase 64 (D-04): apply a whole medium record to the live bag in ONE spread
 * write, with the id written in the same handler. Never a per-key setter
 * cascade, never the stroke-selection edit path, never `size` or `lift` —
 * the record typeset is exactly the sixteen medium keys (64-22 grew it
 * with feather, pickup, refill and wetSeconds; Spec 10 added edgeFade and
 * edgeFalloff).
 *
 * D-03: re-picking the selected medium re-applies its record (the "get back
 * to pure acrylic" path), so the id write is independent of the bag write:
 * an unchanged id stays compare-then-write, while drifted params still land.
 * An unknown id is a total no-op.
 */
export function applyAquarelleMedium(id: string): void {
  const record = mediumById(id);
  if (record === null) return;
  const current = aquarelleParams.value;
  const params = record.params;
  const differs = (Object.keys(params) as MediumParamKey[]).some(
    (key) => current[key] !== params[key],
  );
  if (differs) {
    aquarelleParams.value = { ...current, ...params };
  }
  if (aquarelleSelectedMediumId.value !== record.id) {
    aquarelleSelectedMediumId.value = record.id;
  }
}

/**
 * quick 261124-tje — the per-response LANDING BAG seam. A pick of a preset that
 * carries a `defaults` bag overwrites the live paint-control values with the
 * table's numbers; a pick of any other preset is a TOTAL no-op (no signal
 * write, no sink call). The bag is compile-time table data — no serializer, no
 * `.mce` field, no Rust mirror, no migration; a stroke persists its response
 * id alone.
 *
 * ORDERING LAW: the medium RECORD lands first and this bag LAST, so the bag's
 * keys win over a disagreeing record (the acrylic record's dry 70 becomes the
 * Gouache bag's 30, while its feather 85 stays — no bag names feather).
 * `size` is the visible Brush size in px on the table, converted through the
 * ACTIVE response so the landed value matches the visible slider by
 * construction. ONE compare-then-write spread over the six bag groups; `lift`
 * and every key the bag does not name are never touched. A colour, when the
 * bag names one, lands through the Studio's registered colour sink.
 *
 * TEXTURE PRESENCE LAW (quick 261202-m70): `bag.textureId` binds through the
 * compare-then-write texture setter only when the KEY IS PRESENT — a string
 * binds that bundled tip, null clears to procedural, and an absent key
 * leaves the current texture untouched (the Pen bag names none).
 */
export function applyAquarelleBrushDefaults(presetId: string | null): void {
  if (presetId === null) return;
  // quick 261202-m70: MEMORY-FIRST. A response this session has already left
  // restores its EDITED full settings (params, multipliers, texture) and never
  // re-lands the shipped bag — a first visit is the only bag landing.
  const remembered = aquarelleBrushResponseMemory.value[presetId];
  if (remembered !== undefined) {
    restoreAquarelleResponseMemoryEntry(remembered);
    return;
  }
  // quick 261230-mz4: a memory miss is a FIRST VISIT — the dab toggle + the
  // five photoTips values land the defaults here (BEFORE the bag early
  // return), so a bagless preset and the cleared-memory pickAquarelleMedium
  // path reset the dab state too. Both setters are compare-then-write.
  resetAquarelleDabBrushDefaults();
  const preset = BRUSH_PRESETS.find((candidate) => candidate.id === presetId);
  const bag = preset?.defaults;
  if (!bag) return;
  const partial: Partial<AquarelleGlobalParams> = {};
  if (bag.sizePx !== undefined) partial.size = aquarellePaintCanonicalFromPx(bag.sizePx);
  if (bag.grain !== undefined) partial.granulation = bag.grain;
  if (bag.load !== undefined) partial.load = bag.load;
  if (bag.pickup !== undefined) partial.pickup = bag.pickup;
  // The Opacity row shows 100 = opaque; its stored key (`edgeFade`) is the
  // transparency, so the bag's displayed value lands inverted.
  if (bag.opacity !== undefined) partial.edgeFade = 100 - bag.opacity;
  if (bag.dry !== undefined) partial.dry = bag.dry;
  if (bag.feather !== undefined) partial.feather = bag.feather;
  if (bag.featherNoise !== undefined) partial.featherNoise = bag.featherNoise;
  if (bag.featherFalloff !== undefined) partial.featherFalloff = bag.featherFalloff;
  if (bag.edgeBlur !== undefined) partial.edgeBlur = bag.edgeBlur;
  if (bag.edgeBlurFalloff !== undefined) partial.edgeBlurFalloff = bag.edgeBlurFalloff;
  if (bag.fiberWarp !== undefined) partial.fiberWarp = bag.fiberWarp;
  if (bag.fiberLine !== undefined) partial.fiberLine = bag.fiberLine;
  if (bag.fiberCell !== undefined) partial.fiberCell = bag.fiberCell;
  if (bag.fiberValue !== undefined) partial.fiberValue = bag.fiberValue;
  if (bag.emboss !== undefined) partial.emboss = bag.emboss;
  if (bag.reliefReplace !== undefined) partial.reliefReplace = bag.reliefReplace;
  if (bag.reliefEdge !== undefined) partial.reliefEdge = bag.reliefEdge;
  if (bag.reliefPressure !== undefined) partial.reliefPressure = bag.reliefPressure;
  const current = aquarelleParams.value;
  const keys = Object.keys(partial) as (keyof AquarelleGlobalParams)[];
  if (keys.some((key) => current[key] !== partial[key])) {
    aquarelleParams.value = { ...current, ...partial };
  }
  if (bag.textureId !== undefined) setAquarelleSelectedTextureId(bag.textureId);
  // quick 261214: every bag lands its Tip-spacing default (Brush / step 1
  // unless the response says otherwise). Mode first, then step, so a Spray
  // bag writes its pitch as the recorded offset.
  setAquarelleTipOffsetMode(bag.tipMode ?? 'brush');
  setAquarelleTipOffsetStep(bag.tipStep ?? 1);
  if (bag.color !== undefined) brushDefaultsColorSink?.(bag.color);
}

/**
 * quick 261124-tje — the ONE colour door for a bag that names a colour (the
 * Pen's pigment). Mirrors `registerAquarelleLiftPreviewSink`: last registration
 * wins, and the returned unregister clears only if it is still the registered
 * sink — a remount can never leave a stale component receiving colours.
 */
export type AquarelleBrushDefaultsColorSink = (color: string) => void;

let brushDefaultsColorSink: AquarelleBrushDefaultsColorSink | null = null;

export function registerAquarelleBrushDefaultsColorSink(
  sink: AquarelleBrushDefaultsColorSink,
): () => void {
  brushDefaultsColorSink = sink;
  return () => {
    if (brushDefaultsColorSink === sink) brushDefaultsColorSink = null;
  };
}

/**
 * quick 261217-lze — the ONE synchronous live-pigment door for Auto-color.
 * The press handler samples the canvas and pushes the hex here BEFORE the
 * engine's own pointerdown completes, so the first dab reads the sampled
 * pigment with no rAF-order race. Mirrors the sink idiom above: last
 * registration wins, and unregister clears only if still the registered sink.
 */
export type AquarelleLivePigmentSink = (hex: string) => void;

let livePigmentSink: AquarelleLivePigmentSink | null = null;

export function registerAquarelleLivePigmentSink(sink: AquarelleLivePigmentSink): () => void {
  livePigmentSink = sink;
  return () => {
    if (livePigmentSink === sink) livePigmentSink = null;
  };
}

export function pushAquarelleLivePigment(hex: string): void {
  livePigmentSink?.(hex);
}

/**
 * 261229-fu7 — the Photo tips source twin of the live-pigment door. The press
 * handler builds the photo sampler and pushes it here BEFORE the engine's own
 * pointerdown completes; the canvas layer's sink installs it as the engine's
 * per-tip colour source (wrapped to record `tipColors`). `null` clears the
 * source (toggle off / lift / photo-less frame). Same sink idiom: last
 * registration wins, and unregister clears only if still the registered sink.
 */
export type AquarellePhotoTipSourceSink = (
  source: ((u: number, v: number) => string | null) | null,
) => void;

let photoTipSourceSink: AquarellePhotoTipSourceSink | null = null;

export function registerAquarellePhotoTipSourceSink(
  sink: AquarellePhotoTipSourceSink,
): () => void {
  photoTipSourceSink = sink;
  return () => {
    if (photoTipSourceSink === sink) photoTipSourceSink = null;
  };
}

export function pushAquarellePhotoTipSource(
  source: ((u: number, v: number) => string | null) | null,
): void {
  photoTipSourceSink?.(source);
}

/**
 * quick 261227-ikj — the color-stop twin of the live-pigment door. A
 * continuous Auto-color re-sample pushes the new hex here right beside the
 * pigment swap; the canvas layer's sink records the stop index from the
 * drained sample count. Same sink idiom: last registration wins, and
 * unregister clears only if still the registered sink.
 *
 * UAT round 2: `offset` is the coalesced sample's index in the pointermove
 * batch (the seam reads getCoalescedEvents()) — the stop index is the drained
 * sample count PLUS that index, so each coalesced sample records its own
 * colour change (ascending i).
 */
export type AquarelleColorStopSink = (hex: string, offset?: number) => void;

let colorStopSink: AquarelleColorStopSink | null = null;

export function registerAquarelleColorStopSink(sink: AquarelleColorStopSink): () => void {
  colorStopSink = sink;
  return () => {
    if (colorStopSink === sink) colorStopSink = null;
  };
}

export function pushAquarelleColorStop(hex: string, offset = 0): void {
  colorStopSink?.(hex, offset);
}

/**
 * quick 261227-ikj UAT round 2 — the per-sample live colour door. The move
 * seam reads the coalesced pointer events (the same idiom as the engine's
 * pointermove loop) and pushes ONE colour per sample: the blended Auto-color
 * colour that sample paints in. The canvas layer's engine callback
 * (`onSamplePigment`) reads it by the sample's own PointerEvent, so the
 * queued sample carries its `pig` and the 261111-wd6 ramp interpolates
 * consecutive samples' colours. A WeakMap keyed by the coalesced event —
 * the capture seam and the engine loop iterate the SAME events.
 */
const liveSampleColors = new WeakMap<PointerEvent, string>();

export function setAquarelleLiveSampleColor(event: PointerEvent, hex: string): void {
  liveSampleColors.set(event, hex);
}

export function getAquarelleLiveSampleColor(event: PointerEvent): string | null {
  return liveSampleColors.get(event) ?? null;
}

/**
 * quick 261122-gys — the session family memory, studio-only, NEVER persisted.
 * `aquarelleLastTipByGroup` remembers the last preset picked in each medium
 * group; `aquarelleLastBrushFamilyTipId` remembers the Brush family's last
 * pick (every non-watercolor group). A Studio launch starts empty, so the
 * family defaults are the acrylic landing brush.
 */
export const aquarelleLastTipByGroup = signal<Readonly<Partial<Record<MediumId, string>>>>({});
export const aquarelleLastBrushFamilyTipId = signal<string>(ACRYLIC_DEFAULT_TIP_ID);

/**
 * The group of a preset id, resolved from the ONE preset table (64-11's
 * `brushGroupOf`). Catalog / TIPS / unknown ids have no entry and therefore no
 * group — they never invent one.
 */
function presetGroupOfId(presetId: string | null): MediumId | null {
  if (presetId === null) return null;
  const preset = BRUSH_PRESETS.find((candidate) => candidate.id === presetId);
  return preset ? brushGroupOf(preset) : null;
}

/**
 * The landing tip of a group with no remembered pick: its first table entry,
 * except acrylic — which lands on the stated `ACRYLIC_DEFAULT_TIP_ID`
 * (`bristle-round`, displayed as Gouache; the only member since quick
 * 261124-iq9).
 */
function firstTipIdInGroup(group: MediumId): string | null {
  if (group === 'acrylic') {
    const preferred = BRUSH_PRESETS.find((entry) => entry.id === ACRYLIC_DEFAULT_TIP_ID);
    if (preferred && brushGroupOf(preferred) === 'acrylic') return preferred.id;
  }
  const first = BRUSH_PRESETS.find((entry) => brushGroupOf(entry) === group);
  return first ? first.id : null;
}

/**
 * A group's remembered pick, validated back into that group; a stale or
 * cross-group id falls back to the group's landing preset.
 */
function lastTipIdInGroup(group: MediumId): string | null {
  const remembered = aquarelleLastTipByGroup.value[group] ?? null;
  return presetGroupOfId(remembered) === group ? remembered : firstTipIdInGroup(group);
}

/**
 * The Brush family's remembered pick, validated as a non-watercolor preset.
 * The fallback chain is the acrylic landing brush (Gouache, id
 * `bristle-round`), then the first non-watercolor table entry.
 */
function lastBrushFamilyTipId(): string | null {
  const remembered = aquarelleLastBrushFamilyTipId.value;
  const group = presetGroupOfId(remembered);
  if (group !== null && group !== 'watercolor') return remembered;
  return (
    firstTipIdInGroup('acrylic') ??
    (BRUSH_PRESETS.find((entry) => brushGroupOf(entry) !== 'watercolor')?.id ?? null)
  );
}

/**
 * Remember a picked preset: its group slot always, and the Brush family slot
 * for every non-watercolor group. Compare-then-write so an unchanged pick
 * wakes no subscriber (efx-preact-reactivity rule 3); a no-group id records
 * nothing.
 */
function rememberAquarelleTipPick(presetId: string): void {
  const group = presetGroupOfId(presetId);
  if (group === null) return;
  const byGroup = aquarelleLastTipByGroup.value;
  if (byGroup[group] !== presetId) {
    aquarelleLastTipByGroup.value = { ...byGroup, [group]: presetId };
  }
  if (group !== 'watercolor' && aquarelleLastBrushFamilyTipId.value !== presetId) {
    aquarelleLastBrushFamilyTipId.value = presetId;
  }
}

/**
 * 2026-11-27 (artist's live ruling): the Paint tab carries TWO popovers — the
 * TOOL dropdown (Medium · Watercolor · Water · Pen · Eraser) and, under it,
 * the BRUSH RESPONSE dropdown. Studio UI state only, never persisted: the
 * tool stays on aquarelleActiveTool and the response on aquarelleSelectedTipId.
 * `anchor` is the trigger row's viewport rect corner; the menu renders
 * viewport-fixed under it.
 */
interface PopoverState {
  readonly open: Signal<boolean>;
  readonly anchor: Signal<{ left: number; top: number } | null>;
  set: (open: boolean, anchor?: { left: number; top: number }) => void;
}

/**
 * Compare-then-write (efx-preact-reactivity rule 3). The anchor is only
 * meaningful while opening, and a plain close never rewrites it — the mirror
 * of setAquarelleTextureMenuOpen. Event handlers only, never a render body.
 */
function createPopoverState(): PopoverState {
  const open = signal(false);
  const anchor = signal<{ left: number; top: number } | null>(null);
  const set = (next: boolean, at?: { left: number; top: number }): void => {
    if (next && at) {
      const current = anchor.value;
      if (!current || current.left !== at.left || current.top !== at.top) {
        anchor.value = { ...at };
      }
    }
    if (open.value === next) return;
    open.value = next;
  };
  return { open, anchor, set };
}

const toolPopover = createPopoverState();
const responsePopover = createPopoverState();

export const aquarelleToolMenuOpen = toolPopover.open;
export const aquarelleToolMenuAnchor = toolPopover.anchor;
export const setAquarelleToolMenuOpen = toolPopover.set;

export const aquarelleResponseMenuOpen = responsePopover.open;
export const aquarelleResponseMenuAnchor = responsePopover.anchor;
export const setAquarelleResponseMenuOpen = responsePopover.set;

/**
 * quick 261116-inu / Task 8: TWO sizes, one law, no shared state. The PAINT
 * size is `aquarelleParams.size` — the canonical the Brush paints with, shown
 * in px by every paint-size control. The LIFT size is the eraser's own
 * canonical (1..80, the unit the retired shared slider wrote); an eraser stroke
 * records THIS value, so live, bake and replay erase at one footprint. A paint
 * control never writes the lift size and the lift control never writes the
 * paint size.
 */
export const aquarelleLiftSize = signal<number>(12);

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleLiftSize(value: number): void {
  if (!Number.isFinite(value)) return;
  if (aquarelleLiftSize.value === value) return;
  aquarelleLiftSize.value = value;
}

/**
 * quick 261116-inu / Task 8: the engine's working render height — the same
 * number `Engine.dh` uses, so the px size law and the painted footprint cannot
 * disagree. `PhysicsPaintStudio` reports the real one; 1080 keeps the derived
 * readouts sane before the canvas has a size.
 */
export const aquarelleWorkingHeight = signal<number>(1080);

/** Compare-then-write; a non-positive height is never a valid sheet. */
export function setAquarelleWorkingHeight(value: number): void {
  if (!Number.isFinite(value) || value <= 0) return;
  if (aquarelleWorkingHeight.value === value) return;
  aquarelleWorkingHeight.value = value;
}

/**
 * quick 261213-tpo (UAT follow-up): the working render WIDTH beside the
 * height — the Paint tab's Tip offset row caps its slider at the canvas
 * extent, so an offset can span the sheet (1080p reads as 0..1920). 1920
 * keeps the default row sensible before the canvas has a size; the Studio
 * reports the real one from the same working-size calculation as the height.
 */
export const aquarelleWorkingWidth = signal<number>(1920);

/** Compare-then-write; a non-positive width is never a valid sheet. */
export function setAquarelleWorkingWidth(value: number): void {
  if (!Number.isFinite(value) || value <= 0) return;
  if (aquarelleWorkingWidth.value === value) return;
  aquarelleWorkingWidth.value = value;
}

/**
 * quick 261116-inu / Task 8: THE shared selector — the canonical the ACTIVE
 * tool paints or erases with. Every consumer (`applyLiveConfig`, the cursor
 * ring, `snapshotAquarelleRecord`) reads this one function; no caller
 * re-derives the ternary.
 */
export function aquarelleActiveCanonicalSize(): number {
  return aquarelleActiveTool.value === 'lift'
    ? aquarelleLiftSize.value
    : aquarelleParams.value.size;
}

/**
 * quick 261228-fmr — photo-reveal photo-print routing (the photo-print law).
 * While `aquarellePhotoRevealEnabled` is ON the active Medium stroke is the
 * photo-print tool `'photoPrint'`: the recorded stroke keeps the live parameter
 * bag unchanged — the photo-print dab reads the photo base, not a param
 * override. Live engine and record snapshot read these two helpers so they can
 * never disagree. Lift is never converted; reveal OFF returns the active tool
 * and the live params reference byte-identically.
 */

/** quick 261228-fmr — the recorded/live tool: 'photoPrint' under reveal, else the active tool. */
export function aquarelleStrokeTool(): AquarelleTool {
  return aquarellePhotoRevealEnabled.peek() && aquarelleActiveTool.value !== 'lift'
    ? 'photoPrint'
    : aquarelleActiveTool.value;
}

/** quick 261228-fmr — the live params bag in every state (photo-print reads the photo base, no overlay). */
export function aquarelleStrokeParams(): AquarelleGlobalParams {
  return aquarelleParams.value;
}

/**
 * 261027-gh9g: the top-bar brush dropdown (open state + the trigger's viewport
 * anchor) and the floating full-catalog modal. Both are Studio UI state; the
 * picked brush still rides `aquarelleSelectedTipId` (the ONE selection seam).
 */
export const aquarelleBrushMenuOpen = signal(false);
export const aquarelleBrushMenuAnchor = signal<{ left: number; top: number } | null>(null);
/**
 * 261029-hy2: which tool's dropdown the shared top-bar popover shows. Captured
 * at OPEN time (the trigger passes its own tool), so a tool change underneath
 * can never swap the menu's content mid-session.
 */
export const aquarelleBrushMenuTarget = signal<'brush' | 'lift'>('brush');
export const aquarelleBrushModalOpen = signal(false);
/**
 * 261029-hy2: the floating Settings sheet (the retired Settings tab's content)
 * opened from the top of the right sidebar's Brush tab. Studio UI state only —
 * never persisted.
 */
export const aquarelleSettingsModalOpen = signal(false);
/**
 * 2026-12-07: the floating Memory sheet (the retired right-panel Memory tab),
 * opened from the icon at the bottom of the tool rail. Re-clicking that icon
 * toggles it closed; the sheet's own X and Escape close it too. Studio UI
 * state only — never persisted.
 */
export const aquarelleMemoryModalOpen = signal(false);

/**
 * 261027-k6j — the top-bar "Script" session switch. On (default) = the
 * stroke-end path records the stroke into the current key's watercolor script.
 * Off = the stroke still paints pixels and enqueues its engine mutation, but no
 * script entry is written and an existing script is left untouched. Session
 * scoped: never persisted in the project document, reset to On at every Studio
 * launch.
 */
export const aquarelleScriptRecordingEnabled = signal(true);

/**
 * Compare-then-write. The anchor is only meaningful while opening, and the
 * target is written ONLY on an opening call that supplies one — a plain close
 * never rewrites which tool's dropdown was last shown.
 */
export function setAquarelleBrushMenuOpen(
  open: boolean,
  anchor?: { left: number; top: number },
  target?: 'brush' | 'lift',
): void {
  if (open && anchor) {
    const current = aquarelleBrushMenuAnchor.value;
    if (!current || current.left !== anchor.left || current.top !== anchor.top) {
      aquarelleBrushMenuAnchor.value = { ...anchor };
    }
  }
  if (open && target && aquarelleBrushMenuTarget.value !== target) {
    aquarelleBrushMenuTarget.value = target;
  }
  if (aquarelleBrushMenuOpen.value === open) return;
  aquarelleBrushMenuOpen.value = open;
}

export function setAquarelleBrushModalOpen(open: boolean): void {
  if (aquarelleBrushModalOpen.value === open) return;
  aquarelleBrushModalOpen.value = open;
}

/**
 * quick 261116-gcn — the Studio's Textures axis surfaces. Studio UI state only,
 * never persisted: the texture SELECTION itself stays on
 * aquarelleSelectedTextureId. `menuOpen`/`menuAnchor` describe the second
 * top-bar popover (anchored under its trigger); `modalOpen` is the floating
 * Textures sheet.
 */
export const aquarelleTextureMenuOpen = signal(false);
export const aquarelleTextureMenuAnchor = signal<{ left: number; top: number } | null>(null);
export const aquarelleTextureModalOpen = signal(false);

/**
 * Compare-then-write (efx-preact-reactivity rule 3). The anchor is only
 * meaningful while opening, and a plain close never rewrites it — the mirror
 * of setAquarelleBrushMenuOpen minus the tool target. Event handlers only,
 * never a render body.
 */
export function setAquarelleTextureMenuOpen(
  open: boolean,
  anchor?: { left: number; top: number },
): void {
  if (open && anchor) {
    const current = aquarelleTextureMenuAnchor.value;
    if (!current || current.left !== anchor.left || current.top !== anchor.top) {
      aquarelleTextureMenuAnchor.value = { ...anchor };
    }
  }
  if (aquarelleTextureMenuOpen.value === open) return;
  aquarelleTextureMenuOpen.value = open;
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleTextureModalOpen(open: boolean): void {
  if (aquarelleTextureModalOpen.value === open) return;
  aquarelleTextureModalOpen.value = open;
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleSettingsModalOpen(open: boolean): void {
  if (aquarelleSettingsModalOpen.value === open) return;
  aquarelleSettingsModalOpen.value = open;
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleMemoryModalOpen(open: boolean): void {
  if (aquarelleMemoryModalOpen.value === open) return;
  aquarelleMemoryModalOpen.value = open;
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleScriptRecordingEnabled(enabled: boolean): void {
  if (aquarelleScriptRecordingEnabled.value === enabled) return;
  aquarelleScriptRecordingEnabled.value = enabled;
}

/**
 * 261027-k6j — the Script switch is session state: every Studio launch starts
 * On. Deliberately NOT folded into resetAquarelleRecordState, which also fires
 * on every track switch.
 */
export function resetAquarelleScriptRecording(): void {
  setAquarelleScriptRecordingEnabled(true);
}

/**
 * One response's remembered FULL live settings (quick 261202-m70, widening
 * I-11's multiplier-only memory): the params bag, the multiplier bag and the
 * texture at the moment the session left that response. Never the shipped
 * bag — a switch captures what the artist EDITED.
 */
export interface AquarelleResponseMemoryEntry {
  readonly params: Readonly<AquarelleGlobalParams>;
  readonly toolOverrides: AquarelleToolOverrides;
  readonly textureId: string | null;
  /** quick 261213-tpo: the response's own tip offset (1 = shipped default). */
  readonly tipOffset: number;
  /** quick 261213-tpo rev 4: the mode picker and the Offset pitch ride the
   *  same per-response memory, so a mode round-trip never loses the step. */
  readonly tipMode: AquarelleTipOffsetMode;
  readonly tipStep: number;
  /** quick 261230-mz4: per-response dab memory — the independent Dab brush
   *  toggle + its five photoTips slider values ride the RESPONSE session
   *  memory (never the tool memory, `AquarelleToolMemoryEntry` unchanged). */
  readonly dabBrushEnabled: boolean;
  readonly photoTips: AquarellePhotoTipsState;
}

/**
 * One tool's remembered response slot + full settings (quick 261202-m70):
 * captured on every tool switch, restored LAST on the way back. `tipId` lets
 * a paint tool re-select its remembered response; Water and Pen never write
 * the shared tip, and the Eraser restores its OWN `liftTipId` / `liftSize`.
 */
export interface AquarelleToolMemoryEntry {
  readonly tipId: string | null;
  readonly liftTipId: string | null;
  readonly liftSize: number;
  readonly params: Readonly<AquarelleGlobalParams>;
  readonly toolOverrides: AquarelleToolOverrides;
  readonly textureId: string | null;
  /** quick 261213-tpo: the tool's own tip offset (1 = shipped default). */
  readonly tipOffset: number;
  /** quick 261213-tpo rev 4: the mode picker + Offset pitch state. */
  readonly tipMode: AquarelleTipOffsetMode;
  readonly tipStep: number;
}

/**
 * Per-response session memory (I-11 / D; quick 261202-m70 widened it). The
 * active bag above is the one consumer contract; this store keeps each
 * response's edited full settings keyed by response id so switching responses
 * restores them wholesale (memory-first in `applyAquarelleBrushDefaults`).
 * Session-only, never persisted.
 */
export const aquarelleBrushResponseMemory = signal<
  Readonly<Record<string, AquarelleResponseMemoryEntry>>
>({});

/**
 * Per-tool session memory (quick 261202-m70). Session-only, never persisted;
 * `resetAquarelleRecordState` (the track switch) deliberately leaves it
 * intact.
 */
export const aquarelleToolSessionMemory = signal<
  Readonly<Partial<Record<AquarelleTool, AquarelleToolMemoryEntry>>>
>({});

/**
 * The landed saved-response slot (quick 261202-m70). `selectAquarelleTip`
 * normalizes a minted `resp-<uuid>` id to null, so a saved pick can never
 * occupy `aquarelleSelectedTipId`; the Paint-tab Reset resolves its default
 * through THIS signal plus the store list. Set by `landAquarelleSavedResponse`
 * (compare-then-write), cleared by a tip pick, a tool switch, a medium pick and
 * Reset itself.
 */
export const activeSavedResponseId = signal<string | null>(null);

function aquarelleParamsEqual(
  a: Readonly<AquarelleGlobalParams>,
  b: Readonly<AquarelleGlobalParams>,
): boolean {
  for (const key of AQUARELLE_GLOBAL_KEYS) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

/** Compare-then-write ONE full params restore (efx-preact-reactivity rule 3). */
function restoreAquarelleParams(params: Readonly<AquarelleGlobalParams>): void {
  if (aquarelleParamsEqual(aquarelleParams.value, params)) return;
  aquarelleParams.value = { ...params };
}

/** Compare-then-write ONE full multiplier restore. */
function restoreAquarelleToolOverrides(overrides: AquarelleToolOverrides): void {
  if (overridesEqual(aquarelleToolOverrides.value, overrides)) return;
  aquarelleToolOverrides.value = { ...overrides };
}

/** The texture leg of a restore goes through the ONE compare-then-write setter. */
function restoreAquarelleTextureId(textureId: string | null): void {
  setAquarelleSelectedTextureId(textureId);
}

function captureAquarelleResponseEntry(): AquarelleResponseMemoryEntry {
  return {
    params: { ...aquarelleParams.value },
    toolOverrides: { ...aquarelleToolOverrides.value },
    textureId: aquarelleSelectedTextureId.value,
    tipOffset: aquarelleTipOffset.value,
    tipMode: aquarelleTipOffsetMode.value,
    tipStep: aquarelleTipOffsetStep.value,
    // quick 261230-mz4: the stored bag is a fresh copy, never the live signal
    // object (an in-place edit can never touch the captured entry).
    dabBrushEnabled: aquarelleDabBrushEnabled.value,
    photoTips: { ...aquarellePhotoTips.value },
  };
}

/** quick 261230-mz4: the five-field photoTips bag comparison (all fields). */
function aquarellePhotoTipsEqual(
  a: AquarellePhotoTipsState,
  b: AquarellePhotoTipsState,
): boolean {
  return (
    a.count === b.count
    && a.spread === b.spread
    && a.sizeJitter === b.sizeJitter
    && a.rotationJitter === b.rotationJitter
    && a.opacityJitter === b.opacityJitter
  );
}

function aquarelleResponseEntryEqual(
  existing: AquarelleResponseMemoryEntry | undefined,
  next: AquarelleResponseMemoryEntry,
): boolean {
  return (
    existing !== undefined
    && aquarelleParamsEqual(existing.params, next.params)
    && overridesEqual(existing.toolOverrides, next.toolOverrides)
    && existing.textureId === next.textureId
    && existing.tipOffset === next.tipOffset
    && existing.tipMode === next.tipMode
    && existing.tipStep === next.tipStep
    && existing.dabBrushEnabled === next.dabBrushEnabled
    && aquarellePhotoTipsEqual(existing.photoTips, next.photoTips)
  );
}

/** Capture the outgoing response's full settings (only when they changed). */
function captureAquarelleResponseMemory(tipId: string): void {
  const entry = captureAquarelleResponseEntry();
  const memory = aquarelleBrushResponseMemory.value;
  if (aquarelleResponseEntryEqual(memory[tipId], entry)) return;
  aquarelleBrushResponseMemory.value = { ...memory, [tipId]: entry };
}

function restoreAquarelleResponseMemoryEntry(entry: AquarelleResponseMemoryEntry): void {
  restoreAquarelleParams(entry.params);
  restoreAquarelleToolOverrides(entry.toolOverrides);
  restoreAquarelleTextureId(entry.textureId);
  restoreTipOffsetState(entry.tipOffset, entry.tipMode, entry.tipStep);
  // quick 261230-mz4: the per-response dab state returns through the
  // compare-then-write setters (a fresh object lands, never the entry's bag).
  setAquarelleDabBrushEnabled(entry.dabBrushEnabled);
  setAquarellePhotoTips(entry.photoTips);
}

function clearActiveSavedResponse(): void {
  if (activeSavedResponseId.value === null) return;
  activeSavedResponseId.value = null;
}

function clearAquarelleBrushResponseMemory(tipId: string | null): void {
  if (tipId === null) return;
  const memory = aquarelleBrushResponseMemory.value;
  if (!(tipId in memory)) return;
  const next = { ...memory };
  delete next[tipId];
  aquarelleBrushResponseMemory.value = next;
}

/**
 * quick 261230-mz4 — the ONE dab defaults reset: the dab toggle (session-only,
 * independent, never a colour mode) turns OFF and the five-field photoTips bag
 * returns to `AQUARELLE_PHOTO_TIPS_DEFAULTS`. The dab toggle + bag are
 * per-response session state: a first visit (selectAquarelleTip's
 * remembered-miss branch, applyAquarelleBrushDefaults' memory-miss path) and
 * the Paint-tab Reset land these defaults. Both setters are compare-then-write,
 * so the call is idempotent (no allocation, no subscriber wake at defaults).
 */
function resetAquarelleDabBrushDefaults(): void {
  setAquarelleDabBrushEnabled(false);
  setAquarellePhotoTips(AQUARELLE_PHOTO_TIPS_DEFAULTS);
}

function clearAquarelleToolSessionMemory(tool: AquarelleTool): void {
  const memory = aquarelleToolSessionMemory.value;
  if (!(tool in memory)) return;
  const next = { ...memory };
  delete next[tool];
  aquarelleToolSessionMemory.value = next;
}

function aquarelleToolMemoryEqual(
  existing: AquarelleToolMemoryEntry | undefined,
  next: AquarelleToolMemoryEntry,
): boolean {
  return (
    existing !== undefined
    && existing.tipId === next.tipId
    && existing.liftTipId === next.liftTipId
    && existing.liftSize === next.liftSize
    && aquarelleParamsEqual(existing.params, next.params)
    && overridesEqual(existing.toolOverrides, next.toolOverrides)
    && existing.textureId === next.textureId
    && existing.tipOffset === next.tipOffset
    && existing.tipMode === next.tipMode
    && existing.tipStep === next.tipStep
  );
}

/** Capture the outgoing tool's full settings (only when they changed). */
function captureAquarelleToolMemory(tool: AquarelleTool): void {
  const entry: AquarelleToolMemoryEntry = {
    tipId: aquarelleSelectedTipId.value,
    liftTipId: aquarelleLiftTipId.value,
    liftSize: aquarelleLiftSize.value,
    params: { ...aquarelleParams.value },
    toolOverrides: { ...aquarelleToolOverrides.value },
    textureId: aquarelleSelectedTextureId.value,
    tipOffset: aquarelleTipOffset.value,
    tipMode: aquarelleTipOffsetMode.value,
    tipStep: aquarelleTipOffsetStep.value,
  };
  const memory = aquarelleToolSessionMemory.value;
  if (aquarelleToolMemoryEqual(memory[tool], entry)) return;
  aquarelleToolSessionMemory.value = { ...memory, [tool]: entry };
}

/**
 * Restore a tool's remembered settings (quick 261202-m70, design law 5). Runs
 * LAST in `selectAquarellePaintTool`, after the family/record/bag logic:
 * paint tools re-select their remembered response, the Eraser restores its own
 * shape/size, Water and Pen only restore settings (the shared tip is theirs to
 * leave alone). A FIRST Water visit of the session lands the 150 px default
 * and nothing else.
 */
function restoreAquarelleToolMemory(tool: AquarelleTool): void {
  const entry = aquarelleToolSessionMemory.value[tool];
  if (entry === undefined) {
    if (tool === 'water') {
      setAquarelleParam('size', aquarellePaintCanonicalFromPx(150));
    }
    return;
  }
  if (tool === 'lift') {
    setAquarelleLiftTipId(entry.liftTipId);
    setAquarelleLiftSize(entry.liftSize);
  } else if (tool === 'brush' || tool === 'watercolor') {
    if (entry.tipId !== null && aquarelleSelectedTipId.value !== entry.tipId) {
      selectAquarelleTip(entry.tipId);
    }
  }
  restoreAquarelleParams(entry.params);
  restoreAquarelleToolOverrides(entry.toolOverrides);
  restoreAquarelleTextureId(entry.textureId);
  restoreTipOffsetState(entry.tipOffset, entry.tipMode, entry.tipStep);
}

/**
 * Land ONE saved user response (quick 261202-m70): its Brush size through the
 * ONE px law, its stored params, its texture binding, and the saved-response
 * slot Reset resolves. NEVER a selection commit/undo entry — a pick is a live
 * setting, not a recorded-stroke edit. The medium label binds so Reset reads
 * the matching record (a watercolor snapshot rides the watercolor record, any
 * other tool the acrylic one).
 */
export function landAquarelleSavedResponse(entry: PhysicPaintSavedBrushResponse): void {
  setAquarelleParam('size', aquarellePaintCanonicalFromPx(entry.sizePx));
  for (const [key, value] of Object.entries(entry.params)) {
    if (key === 'size' || key === 'lift') continue;
    if (!(AQUARELLE_GLOBAL_KEYS as readonly string[]).includes(key)) continue;
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    setAquarelleParam(key as AquarelleGlobalKey, value);
  }
  setAquarelleSelectedTextureId(entry.textureId);
  const mediumId: MediumId = entry.tool === 'watercolor' ? 'watercolor' : 'acrylic';
  if (aquarelleSelectedMediumId.value !== mediumId) {
    aquarelleSelectedMediumId.value = mediumId;
  }
  if (activeSavedResponseId.value !== entry.id) {
    activeSavedResponseId.value = entry.id;
  }
}

/**
 * The Paint-tab Reset batch (quick 261202-m70). PURE apart from clearing the
 * session memory it resets: no signal write to params/overrides/texture — the
 * panel writes the returned batch through `setAquarelleParam` + the texture
 * setter and commits it once. quick 261230-mz4: the dab toggle + the five
 * photoTips values are per-response session state and reset here too — after
 * Reset the response is a first visit (toggle OFF + the five defaults).
 *
 * Batch law: the active medium record keys, then the four fiber defaults, then
 * the active response bag's mapped keys (opacity inverted; `size` included
 * through the px law). The four fiber keys are NEVER mapped from the bag here
 * — they always ride as the declared defaults. When `activeSavedResponse` is
 * non-null its snapshot IS its defaults: record + fibers + the snapshot's
 * params, `size` from `sizePx`, and the snapshot's texture. `textureId` follows
 * the presence law: `null` clears, a string binds, an absent bag key omits the
 * property (the texture stays untouched — Pen). quick 261214: the bag branch
 * also returns its Tip-spacing default (`tipMode` / `tipStep`, Brush / 1
 * unless the response names otherwise) for the panel to land.
 */
export function resetAquarellePaintSettings(
  activeSavedResponse?: PhysicPaintSavedBrushResponse | null,
): {
  params: Record<string, number>;
  textureId?: string | null;
  tipMode?: AquarelleTipOffsetMode;
  tipStep?: number;
} {
  clearAquarelleBrushResponseMemory(aquarelleSelectedTipId.value);
  clearAquarelleToolSessionMemory(aquarelleActiveTool.value);
  clearActiveSavedResponse();
  // quick 261230-mz4: the dab toggle + the five photoTips values are
  // per-response session state and reset here too — after Reset the response
  // is a first visit (toggle OFF + AQUARELLE_PHOTO_TIPS_DEFAULTS).
  resetAquarelleDabBrushDefaults();

  const record =
    mediumById(aquarelleSelectedMediumId.value ?? DEFAULT_MEDIUM_ID)
    ?? mediumById(DEFAULT_MEDIUM_ID)!;
  const params: Record<string, number> = { ...record.params };
  params.fiberWarp = DEFAULT_AQUARELLE_PARAMS.fiberWarp;
  params.fiberLine = DEFAULT_AQUARELLE_PARAMS.fiberLine;
  params.fiberCell = DEFAULT_AQUARELLE_PARAMS.fiberCell;
  params.fiberValue = DEFAULT_AQUARELLE_PARAMS.fiberValue;

  if (activeSavedResponse) {
    params.size = aquarellePaintCanonicalFromPx(activeSavedResponse.sizePx);
    for (const [key, value] of Object.entries(activeSavedResponse.params)) {
      if (key === 'size' || key === 'lift') continue;
      if (!(AQUARELLE_GLOBAL_KEYS as readonly string[]).includes(key)) continue;
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      params[key] = value;
    }
    return { params, textureId: activeSavedResponse.textureId };
  }

  const bag = BRUSH_PRESETS.find(
    (preset) => preset.id === aquarelleSelectedTipId.value,
  )?.defaults;
  if (!bag) return { params };
  if (bag.sizePx !== undefined) params.size = aquarellePaintCanonicalFromPx(bag.sizePx);
  if (bag.grain !== undefined) params.granulation = bag.grain;
  if (bag.load !== undefined) params.load = bag.load;
  if (bag.pickup !== undefined) params.pickup = bag.pickup;
  if (bag.opacity !== undefined) params.edgeFade = 100 - bag.opacity;
  if (bag.dry !== undefined) params.dry = bag.dry;
  if (bag.feather !== undefined) params.feather = bag.feather;
  if (bag.featherNoise !== undefined) params.featherNoise = bag.featherNoise;
  if (bag.featherFalloff !== undefined) params.featherFalloff = bag.featherFalloff;
  if (bag.edgeBlur !== undefined) params.edgeBlur = bag.edgeBlur;
  if (bag.edgeBlurFalloff !== undefined) params.edgeBlurFalloff = bag.edgeBlurFalloff;
  if (bag.emboss !== undefined) params.emboss = bag.emboss;
  if (bag.reliefReplace !== undefined) params.reliefReplace = bag.reliefReplace;
  if (bag.reliefEdge !== undefined) params.reliefEdge = bag.reliefEdge;
  if (bag.reliefPressure !== undefined) params.reliefPressure = bag.reliefPressure;
  return {
    params,
    ...(bag.textureId !== undefined ? { textureId: bag.textureId } : {}),
    tipMode: bag.tipMode ?? 'brush',
    tipStep: bag.tipStep ?? 1,
  };
}

/** Compare-then-write (efx-preact-reactivity rule 3). */
export function setAquarelleParam(key: AquarelleGlobalKey, value: number): void {
  if (!Number.isFinite(value)) return;
  const current = aquarelleParams.value;
  if (current[key] === value) return;
  aquarelleParams.value = { ...current, [key]: value };
}

/**
 * 261030-cnq: picking a paint tool leaves the color picker — the disarm runs
 * BEFORE the equality early-return, so a pick of the already-active tool still
 * leaves the picker (re-arming the same brush must not stay in sampling mode).
 * The active-tool write itself stays compare-then-write.
 */
export function setAquarelleTool(tool: AquarelleTool): void {
  disarmAquarellePicker();
  // 261107 UAT: picking a paint tool (click or B/W/E/P) leaves ANIMATE MODE so
  // the brush is never blocked by the rail-motion boundary. The motion lane
  // stays deployed — only the selected property is retired.
  exitRailMotionEditing();
  if (aquarelleActiveTool.value === tool) return;
  aquarelleActiveTool.value = tool;
}

/**
 * quick-261115-oh9: compare-then-write (efx-preact-reactivity rule 3). A
 * re-pick of the current texture writes nothing, so narrow readers never
 * re-render on an unchanged value.
 */
export function setAquarelleSelectedTextureId(textureId: string | null): void {
  if (aquarelleSelectedTextureId.value === textureId) return;
  aquarelleSelectedTextureId.value = textureId;
}

/**
 * quick 261116-inu / Task 6: the post-delete selection law. After an accepted
 * texture delete, the selection falls back to Default when it pointed at the
 * deleted row. The caller passes the id this realm knew for the deleted digest
 * BEFORE the catalog pull (after the pull the row — and its id — are gone).
 * Compare-then-write: deleting some other texture never rewrites the
 * selection, and a null argument (the row was already gone) changes nothing.
 */
export function clearAquarelleTextureSelectionIfDeleted(deletedTipId: string | null): void {
  if (deletedTipId === null) return;
  if (aquarelleSelectedTextureId.value !== deletedTipId) return;
  aquarelleSelectedTextureId.value = null;
}

/**
 * quick 261121-mtu: the brush pick's family law. The paint tool follows the
 * picked brush's GROUP — a watercolor-group preset returns the Watercolor
 * tool; every other group (acrylic, displayed as Gouache) and every pick
 * with no `BRUSH_PRESETS` entry (a catalog `wc/custom-*`, an unknown id or
 * null) returns the Brush tool — today's fallback, unchanged.
 */
export function paintToolForTip(tipId: string | null): AquarelleTool {
  if (tipId === null) return 'brush';
  const preset = BRUSH_PRESETS.find((entry) => entry.id === tipId);
  if (preset && brushGroupOf(preset) === 'watercolor') return 'watercolor';
  return 'brush';
}

/**
 * quick 261122-gys — the ONE tool-pick seam for every tool surface (the live
 * rail, the test-only tool row, the Studio's `selectAquarelleTool`).
 *
 * ONE invariant, superseding quick 261121-mtu's "a Brush press changes neither
 * tip nor medium" (which once produced an acrylic brush label carrying
 * watercolor params): the selected medium equals the selected preset's group.
 *
 * - `'watercolor'`: binds the Watercolor family. A watercolor tip is kept and
 *   remembered; any other tip crosses to the family's last picked tip
 *   (`round` on a fresh session) through `selectAquarelleTip`. The Watercolor
 *   record is then applied unconditionally — a tool press IS a medium apply —
 *   and the tool is set.
 * - `'brush'`: binds the Brush family. A non-watercolor preset tip is kept
 *   and remembered, and its group's record repairs a disagreeing label (a
 *   staying press whose label already agrees never wipes manual globals —
 *   MED-13). A watercolor tip (or none) crosses to the family's last picked
 *   tip (`bristle-round` / acrylic by default) and applies the landing
 *   group's record by law. A no-group tip (catalog / TIPS / unknown) keeps
 *   both the tip and the medium: it has no group to apply.
 * - `'blender'`: quick 261226-qeu — the Blend tool is the pigment-free Medium
 *   stroke, so its press lands exactly like the Brush crossing: a watercolor
 *   tip (or none) crosses to the family's last picked Medium tip and applies
 *   the landing group's record and bag by law; a staying Medium tip keeps its
 *   record (MED-13). The tool is then set to `'blender'`.
 * - Everything else: a plain tool write (the Water dry-sheet gate lives in
 *   the surfaces, not here).
 *
 * Idempotent: every write below is compare-then-write, and all of them run
 * in the click handler — never a render body.
 */
export function selectAquarellePaintTool(tool: AquarelleTool): void {
  const outgoingTool = aquarelleActiveTool.value;
  // quick 261202-m70: capture the OUTGOING tool's full settings before any
  // branch write (a same-tool press captures nothing — MED-13 keeps manual
  // globals), and a tool press supersedes a landed saved response.
  if (outgoingTool !== tool) captureAquarelleToolMemory(outgoingTool);
  clearActiveSavedResponse();
  if (tool === 'watercolor') {
    const current = aquarelleSelectedTipId.value;
    if (presetGroupOfId(current) === 'watercolor') {
      rememberAquarelleTipPick(current!);
    } else {
      const landing = lastTipIdInGroup('watercolor');
      if (landing !== null) selectAquarelleTip(landing);
    }
    applyAquarelleMedium('watercolor');
    setAquarelleTool('watercolor');
  } else if (tool === 'brush') {
    const current = aquarelleSelectedTipId.value;
    const currentGroup = presetGroupOfId(current);
    const crossing = current === null || currentGroup === 'watercolor';
    if (crossing) {
      const landing = lastBrushFamilyTipId();
      if (landing !== null) selectAquarelleTip(landing);
    } else if (currentGroup !== null) {
      rememberAquarelleTipPick(current!);
    }
    const group = crossing ? presetGroupOfId(aquarelleSelectedTipId.value) : currentGroup;
    // A crossing press applies the landing record by law; a staying press
    // only repairs a disagreeing label (MED-13 keeps same-group tweaks).
    if (
      group !== null &&
      group !== 'watercolor' &&
      (crossing || aquarelleSelectedMediumId.value !== group)
    ) {
      applyAquarelleMedium(group);
      // quick 261124-tje: the bag lands LAST, gated by the SAME condition as
      // the record repair — a staying press whose label agrees writes nothing.
      applyAquarelleBrushDefaults(aquarelleSelectedTipId.value);
    }
    setAquarelleTool('brush');
  } else if (tool === 'blender') {
    // quick 261226-qeu: Blend is the pigment-free Medium stroke — mirror the
    // Brush crossing: a watercolor (or null) tip crosses to the Medium
    // family's last picked tip and applies that group's record + bag; a
    // staying Medium tip keeps its record (MED-13).
    const current = aquarelleSelectedTipId.value;
    const currentGroup = presetGroupOfId(current);
    const crossing = current === null || currentGroup === 'watercolor';
    if (crossing) {
      const landing = lastBrushFamilyTipId();
      if (landing !== null) selectAquarelleTip(landing);
    } else if (currentGroup !== null) {
      rememberAquarelleTipPick(current!);
    }
    const group = crossing ? presetGroupOfId(aquarelleSelectedTipId.value) : currentGroup;
    if (
      group !== null &&
      group !== 'watercolor' &&
      (crossing || aquarelleSelectedMediumId.value !== group)
    ) {
      applyAquarelleMedium(group);
      applyAquarelleBrushDefaults(aquarelleSelectedTipId.value);
    }
    setAquarelleTool('blender');
  } else {
    setAquarelleTool(tool);
  }
  // quick 261202-m70: the incoming tool's remembered settings land LAST, after
  // the family/record/bag logic above (which may itself have selected a tip).
  // A first visit writes nothing here except Water's 150 px size.
  if (outgoingTool !== tool) restoreAquarelleToolMemory(tool);
}

/**
 * quick 261122-gys — the Medium dropdown's ONE handler. A pick binds a preset
 * of the picked group so the label, the rows and the brush can never
 * disagree: the current in-group tip is kept, else the group's last picked
 * tip lands, else the group's first preset (acrylic → `bristle-round`,
 * displayed as Gouache; its only member). The
 * record is then applied — unconditionally, so a re-pick of a drifted record
 * restores it (D-03). A medium pick edits no recorded stroke (D-03/D-04), so
 * there is no selection commit here. An unknown id is a total no-op.
 */
export function pickAquarelleMedium(id: string): void {
  const record = mediumById(id);
  if (record === null) return;
  if (presetGroupOfId(aquarelleSelectedTipId.value) !== record.id) {
    const landing = lastTipIdInGroup(record.id);
    if (landing !== null) selectAquarelleTip(landing);
  }
  // quick 261202-m70: the D-03 "pure record" gesture clears the session memory
  // it is about to supersede, so the record + bag land as a FIRST visit and a
  // later tool round-trip cannot restore the pre-pick edits.
  clearAquarelleBrushResponseMemory(aquarelleSelectedTipId.value);
  clearAquarelleToolSessionMemory(aquarelleActiveTool.value);
  clearActiveSavedResponse();
  applyAquarelleMedium(record.id);
  // quick 261124-tje: the bound brush's bag lands LAST, after its record.
  applyAquarelleBrushDefaults(aquarelleSelectedTipId.value);
}

/**
 * Select a tip and load its per-brush multipliers into the Brush
 * response surface (D-07 / R1.7). A null id clears the selection
 * and resets multipliers to neutral.
 *
 * 261017-xa0 I-03: a pick may also be a bare playground `BRUSH_PRESETS`
 * id (`round`, `flat`, …). Presets carry their own shape via
 * `buildBrush`, so a preset hit loads the neutral multiplier bag and
 * keeps the id. Any successful non-null pick also returns the surface to
 * a PAINT tool: quick 261121-mtu replaced the blanket `brush` flip with
 * the picked brush's GROUP — watercolor presets select the Watercolor
 * tool, every other group (and every catalog/unknown id) selects Brush.
 *
 * 63-06 D-03 / G-5: a mask-backed CATALOG tip (a machine-library import,
 * `wc/custom-*`) is a valid pick too. It resolves LAST, after the
 * `findTip(TIPS)` and `BRUSH_PRESETS` lookups, so those id spaces keep
 * winning. Only this selection path is extended — `setAquarelleLiftTipId`
 * below stays preset-only by design (D-04).
 *
 * quick 261122-gys: a successful pick records the session family memory
 * (`rememberAquarelleTipPick`) before the same-id early return, so a re-pick
 * and every tool switch land on the artist's last brush. A no-group id
 * records nothing, and this function never writes the medium — the medium
 * seams stay `pickAquarelleBrush`, `pickAquarelleMedium` and the tool switch.
 */
export function selectAquarelleTip(tipId: string | null): void {
  const tip = tipId ? findTip(tipId) : undefined;
  const preset = !tip && tipId
    ? BRUSH_PRESETS.find((b) => b.id === tipId)
    : undefined;
  const catalogTip = !tip && !preset && tipId ? resolveCatalogTip(tipId) : null;
  const nextId = tip ? tip.id : preset ? preset.id : catalogTip ? catalogTip.id : null;
  // quick 261202-m70: a tip pick supersedes a landed saved response — the
  // Reset default follows the response slot again.
  clearActiveSavedResponse();
  // A successful pick is a paint-tool variant pick — set the tool first so a
  // re-pick of the already-selected id still returns to its family. quick
  // 261121-mtu: the tool follows the picked brush's GROUP (watercolor →
  // Watercolor, any other group or no preset → Brush); the old blanket
  // `brush` flip is gone, so an acrylic pick still returns to Brush.
  // quick 261226-qeu: a Medium-family pick in the Blend context keeps the
  // Blend tool; a watercolor pick still flips to Watercolor.
  if (nextId !== null) {
    const picked = paintToolForTip(nextId);
    const keepBlend = aquarelleActiveTool.value === 'blender' && picked === 'brush';
    setAquarelleTool(keepBlend ? 'blender' : picked);
  }
  // quick 261122-gys: record the pick for the family memory — before the
  // same-id early return, like the tool write above, so a re-pick still
  // records. A no-group id records nothing.
  if (nextId !== null) rememberAquarelleTipPick(nextId);
  const currentId = aquarelleSelectedTipId.value;
  // I-11 widened (quick 261202-m70): remember the outgoing response's FULL
  // settings — still BEFORE the same-id early return, so a re-pick after edits
  // records them for the memory-first landing.
  if (currentId !== null) captureAquarelleResponseMemory(currentId);
  if (currentId === nextId) return;

  aquarelleSelectedTipId.value = nextId;
  const remembered = nextId ? aquarelleBrushResponseMemory.value[nextId] : undefined;
  if (remembered !== undefined) {
    // A remembered response restores its edited full settings wholesale.
    restoreAquarelleResponseMemoryEntry(remembered);
    return;
  }
  // First visit: a catalog tip carries its own eight multipliers (63-04 stores
  // the import's response profile in the entry); a preset hit keeps the
  // neutral bag. Params and texture are left as they are. quick 261230-mz4:
  // a first visit also lands the dab defaults (toggle OFF + the five photoTips
  // values) — the dab state rides the per-response memory.
  resetAquarelleDabBrushDefaults();
  const picked = tip ?? catalogTip ?? null;
  restoreAquarelleToolOverrides(
    picked ? toolOverridesFromTip(picked) : { ...NEUTRAL_TOOL_OVERRIDES },
  );
}

/**
 * 261028-k03c D1: the Lift shape pick. Compare-then-write (efx-preact-reactivity
 * rule 3) and deliberately NOT a tool pick: it never calls setAquarelleTool and
 * never touches aquarelleSelectedTipId, aquarelleToolOverrides or
 * aquarelleBrushResponseMemory. An unknown id normalizes to null through the
 * same findTip / BRUSH_PRESETS lookup selectAquarelleTip uses.
 */
export function setAquarelleLiftTipId(tipId: string | null): void {
  const tip = tipId ? findTip(tipId) : undefined;
  const preset = !tip && tipId
    ? BRUSH_PRESETS.find((b) => b.id === tipId)
    : undefined;
  const nextId = tip ? tip.id : preset ? preset.id : null;
  if (aquarelleLiftTipId.value === nextId) return;
  aquarelleLiftTipId.value = nextId;
}

/**
 * 261028-k03c D1: the tip the ACTIVE tool paints (or erases) with. Lift has its
 * own selection and falls back to the Filbert default; every other tool reads
 * the shared Brush selection.
 */
export function aquarelleActiveTipId(): string | null {
  return aquarelleActiveTool.value === 'lift'
    ? (aquarelleLiftTipId.value ?? 'filbert')
    : aquarelleSelectedTipId.value;
}

/**
 * 261028-k03c D1 — the ONE live/record binding law. The recorded brush is the
 * tip the engine had bound, so the live erase (applyLiveConfig), the recorded
 * brushId and the bake can never disagree. Lift paints with its own tip and a
 * NEUTRAL override bag (an eraser has no brush-response multipliers).
 */
export function aquarelleBrushForActiveTool(): {
  brushId: string;
  textureId: string | null;
  /** quick 261117-tq7 (rev 4, UAT round 3): integer DEGREES from the selected
   *  library row — the default the record stores and the live engine brush
   *  binds, so the cover preview resolves the same orientation. Absent on a
   *  procedural tip (no library row to read). */
  textureRotation?: number;
  toolOverrides: AquarelleToolOverrides;
} {
  if (aquarelleActiveTool.value === 'lift') {
    // quick-261115-oh9: the eraser never carries a texture (hard exclusion).
    return {
      brushId: aquarelleLiftTipId.value ?? 'filbert',
      textureId: null,
      toolOverrides: { ...NEUTRAL_TOOL_OVERRIDES },
    };
  }
  const paint = aquarellePaintResponse();
  return {
    brushId: paint.brushId,
    textureId: paint.textureId,
    ...(paint.textureId !== null
      ? { textureRotation: libraryRowFor(paint.textureId)?.textureRotation ?? 0 }
      : {}),
    toolOverrides: { ...paint.toolOverrides },
  };
}

/**
 * quick 261212-p1x (D-03, D-07): the clone allocated for the stroke about to
 * start. Plain module state — it is read once at pointerdown through the
 * selection law and once at stroke end through the record snapshot; it is
 * never rendered, so no signal. Allocation is paint-pointerdown-only and
 * one-shot per stroke: the next paint pointerdown replaces it and stroke end
 * clears it, so nothing is ever retroactive.
 */
let pendingStrokeCloneId: string | null = null;

/**
 * quick 261212-p1x (D-03, D-07): allocate ONE registered clone of the selected
 * BASE texture for the stroke about to start. `random` is the APP-side draw
 * (Math.random by default) — never the engine RNG, whose per-mutation stream
 * must not shift (T-261212-p1x-06). Candidates are the registered
 * `${baseId}#vN` masks of the selected base, sorted for a stable pick.
 * Returns null (and stores nothing) under the Lift tool, with no selected
 * texture, or when the base has no registered clones. A second call RE-ROLLS.
 */
export function allocateAquarelleStrokeClone(
  random: () => number = Math.random,
): string | null {
  pendingStrokeCloneId = null;
  if (aquarelleActiveTool.value === 'lift') return null;
  const selected = aquarelleSelectedTextureId.value;
  if (selected === null) return null;
  const baseId = baseIdForCloneId(selected) ?? selected;
  const clones = listRegisteredMaskIds()
    .filter((id) => baseIdForCloneId(id) === baseId)
    .sort();
  if (clones.length === 0) return null;
  const draw = random();
  const index = Math.min(
    clones.length - 1,
    Math.max(0, Math.floor((Number.isFinite(draw) ? draw : 0) * clones.length)),
  );
  pendingStrokeCloneId = clones[index]!;
  return pendingStrokeCloneId;
}

/** quick 261212-p1x: drop the pending clone (stroke end, session reset). */
export function clearAquarelleStrokeClone(): void {
  pendingStrokeCloneId = null;
}

/** quick 261212-p1x: the clone the next record reads, or null. */
export function peekAquarelleStrokeCloneId(): string | null {
  return pendingStrokeCloneId;
}

/**
 * quick 261116-inu / Task 8: the PAINT response — never the lift shape. The
 * paint canonical belongs to the Brush response, so the px readout the paint
 * controls show must not jump when the Eraser takes over the top bar.
 */
function aquarellePaintResponse(): {
  brushId: string;
  textureId: string | null;
  toolOverrides: AquarelleToolOverrides;
} {
  const selectedTextureId = aquarelleSelectedTextureId.value;
  // quick 261212-p1x (D-03): the pending per-stroke clone wins while its mask
  // still resolves — a clone that left the registry mid-stroke (delete,
  // project swap) degrades to the selected BASE, never another tip.
  const textureId =
    pendingStrokeCloneId !== null && resolveMask(pendingStrokeCloneId) !== null
      ? pendingStrokeCloneId
      : selectedTextureId;
  return {
    brushId: aquarelleSelectedTipId.value ?? '',
    // quick-261115-oh9 / WR-01: never bind — or record — a texture the mask
    // registry cannot resolve. A project close or a different project's open
    // replaces the registry wholesale, so a `wc/custom-*` pick from the closed
    // project would otherwise paint the fallback while every later stroke
    // stored a dead id (and a script save then refused by that name).
    textureId: textureId !== null && resolveMask(textureId) !== null ? textureId : null,
    toolOverrides: aquarelleToolOverrides.value,
  };
}

/**
 * quick 261116-inu / Task 8: the paint response's full-pressure radius factor —
 * the engine's own number, through the footprint module's shared brush cache.
 */
export function aquarellePaintFullPressureSize(): number {
  const paint = aquarellePaintResponse();
  return aquarelleFullPressureSizeFor(paint.brushId, paint.textureId, paint.toolOverrides);
}

/**
 * The px every paint-size control displays — DERIVED, never stored. Switching
 * response recomputes it for the next stroke; the canonical stays the state.
 */
export function aquarellePaintSizePx(): number {
  return diameterFromCanonical(
    aquarelleParams.value.size,
    aquarellePaintFullPressureSize(),
    aquarelleWorkingHeight.value,
  );
}

/**
 * A px value from a paint-size control → the canonical to STORE. Unclamped (a
 * hairline below the old floor, a fat response above the 800 track).
 */
export function aquarellePaintCanonicalFromPx(diameterPx: number): number {
  return canonicalFromDiameter(
    diameterPx,
    aquarellePaintFullPressureSize(),
    aquarelleWorkingHeight.value,
  );
}

function overridesEqual(
  a: AquarelleToolOverrides,
  b: AquarelleToolOverrides,
): boolean {
  return (
    a.tip === b.tip &&
    a.aspect === b.aspect &&
    a.rotation === b.rotation &&
    a.sizeCurve === b.sizeCurve &&
    a.scatter === b.scatter &&
    a.capacity === b.capacity &&
    a.grain === b.grain &&
    a.wetRound === b.wetRound
  );
}

export function setAquarelleMultiplier(
  field: keyof AquarelleToolOverrides,
  value: number,
): void {
  if (!Number.isFinite(value)) return;
  const clamped = Math.max(MULTIPLIER_MIN, Math.min(MULTIPLIER_MAX, value));
  const current = aquarelleToolOverrides.value;
  if (current[field] === clamped) return;
  aquarelleToolOverrides.value = { ...current, [field]: clamped };
}

/**
 * D-08 effective-value readout: global × multiplier.
 * Pure so the panel and the pin share one formula.
 */
export function effectiveMultiplierValue(global: number, multiplier: number): number {
  return global * multiplier;
}

/**
 * Related global for each multiplier's effective readout.
 * `null` = no global pairing (readout uses neutral base 1).
 */
export const MULTIPLIER_BASE_KEYS: Readonly<
  Record<keyof AquarelleToolOverrides, AquarelleGlobalKey | null>
> = Object.freeze({
  tip: 'size',
  aspect: 'size',
  rotation: null,
  sizeCurve: 'size',
  scatter: 'size',
  capacity: 'load',
  grain: 'granulation',
  wetRound: 'water',
});

/** Human-readable multiplier row labels (toolOverride field names). */
export const MULTIPLIER_LABELS: Readonly<Record<keyof AquarelleToolOverrides, string>> =
  Object.freeze({
    tip: 'Tip',
    aspect: 'Aspect',
    rotation: 'Rotation',
    sizeCurve: 'SizeCurve',
    scatter: 'Scatter',
    capacity: 'Capacity',
    grain: 'Grain',
    wetRound: 'Wet round',
  });

/** Record-time snapshot of the live bag (AQUA-04 / R1.7). */
export function snapshotAquarelleRecord(): {
  params: Record<string, number>;
  toolOverrides: AquarelleToolOverrides;
  brushId: string;
  textureId: string | null;
  /** quick 261116-inu: integer DEGREES from the selected library row. */
  textureRotation?: number;
  /** quick 261213-tpo: the recorded tip offset (surface bristle responses, !== 1). */
  tipOffset?: number;
  /**
   * pressure-size-rerender (2026-12-21) / quick 261221-kwj: the per-stroke
   * recorded Pressure size (px at full pen pressure) for a Medium surface
   * response — the value the stroke is painted with, frozen at record time so
   * later tuning edits fill FUTURE strokes only.
   */
  solidPressureSize?: number;
  /**
   * 261229-fu7: the per-stroke Photo tips bag — recorded only when the
   * toggle is enabled on a Medium surface response under a non-lift tool.
   */
  photoTips?: AquarellePhotoTips;
  tool: AquarelleTool;
} {
  const live = aquarelleStrokeParams();
  const params: Record<string, number> = {};
  for (const key of AQUARELLE_GLOBAL_KEYS) {
    params[key] = live[key];
  }
  // quick 261116-inu / Task 8: the recorded size is the ACTIVE tool's canonical
  // — a lift stroke carries the lift size, a paint stroke the paint size — so
  // live, bake and replay all erase/paint at the footprint the stroke carries.
  params.size = aquarelleActiveCanonicalSize();
  // 261028-k03c D1: ONE law — the recorded brush is the tip the engine bound.
  const selection = aquarelleBrushForActiveTool();
  // quick 261116-inu: the library row's rotation is only the default for the
  // NEXT stroke; it is recorded HERE, in DEGREES. A procedural tip records
  // nothing (absent means 0 everywhere downstream).
  const textureRotation =
    selection.textureId !== null
      ? libraryRowFor(selection.textureId)?.textureRotation ?? 0
      : undefined;
  // quick 261213-tpo (L3): the tip offset is recorded ONLY for a surface
  // bristle response at a value other than the shipped 1 — the record gate,
  // never a medium check. `isSurfaceBristleResponseId` is the brushId-form
  // predicate Task 1 exports from the package root.
  const tipOffset =
    isSurfaceBristleResponseId(selection.brushId) && aquarelleTipOffset.value !== 1
      ? aquarelleTipOffset.value
      : undefined;
  // pressure-size-rerender (2026-12-21) / quick 261221-kwj: the per-stroke
  // Pressure size is recorded for the eight Medium surface responses ONLY
  // (the surface-bristle predicate; Pen 1B and the watercolor responses keep
  // none) and never under Lift — both 0 and the shipped 50 are recorded: the
  // presence is the law, not a diff-from-default. The stroke keeps the
  // footprint it was painted with, so a later Render-tab Pressure size change
  // fills FUTURE strokes only.
  const solidPressureSize =
    aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId)
      ? aquarelleSolidTuning.value.pressureSize
      : undefined;
  // 261229-fu7 / 261229-m9x / quick 261230-suy: the Photo spray bag is recorded
  // on the nine Medium bristle responses (the eight surface responses + Pen
  // 1B, `isBristleResponseId`, never under Lift) plus the Photo spray colour
  // mode AND the key's photo availability — a photo-less key records the plain
  // stroke (no silent single-colour tips, spec §3 / row 7). The bag carries
  // all five fields fresh from the state.
  // quick 261230-llr / quick 261230-suy: the independent session-only Dab
  // brush toggle records the same five-field bag through its own gate
  // (normal/auto/photo colour modes — reveal+dab scatters the reveal print;
  // the spray branch owns the bag in spray — on the Medium bristle responses
  // + Watercolor responses, never under Lift) with NO photo availability
  // requirement — the tip colours resolve from the stroke base colour.
  const colorMode = aquarelleColorMode();
  const photoTips =
    aquarelleActiveTool.value !== 'lift' &&
    ((colorMode === 'spray' &&
      isBristleResponseId(selection.brushId) &&
      aquarellePhotoTipsAvailable.value) ||
      (aquarelleDabBrushEnabled.value &&
        (colorMode === 'normal' || colorMode === 'auto' || colorMode === 'photo') &&
        isDabBrushResponseId(selection.brushId, aquarelleActiveTool.value)))
      ? {
          count: aquarellePhotoTips.value.count,
          spread: aquarellePhotoTips.value.spread,
          sizeJitter: aquarellePhotoTips.value.sizeJitter,
          rotationJitter: aquarellePhotoTips.value.rotationJitter,
          opacityJitter: aquarellePhotoTips.value.opacityJitter,
        }
      : undefined;
  return {
    params,
    toolOverrides: selection.toolOverrides,
    brushId: selection.brushId,
    textureId: selection.textureId,
    ...(textureRotation !== undefined ? { textureRotation } : {}),
    ...(tipOffset !== undefined ? { tipOffset } : {}),
    ...(solidPressureSize !== undefined ? { solidPressureSize } : {}),
    ...(photoTips !== undefined ? { photoTips } : {}),
    tool: aquarelleStrokeTool(),
  };
}

/** Build an AquarelleStrokePayload from the live bag (record-time snapshot). */
export function buildAquarelleStrokePayload(
  extra?: Partial<AquarelleStrokePayload>,
): AquarelleStrokePayload {
  const snap = snapshotAquarelleRecord();
  return {
    tool: snap.tool,
    color: null,
    params: snap.params,
    brushId: snap.brushId,
    toolOverrides: snap.toolOverrides,
    // quick-261115-oh9: written ONLY when a texture is selected, so an
    // untextured stroke keeps its exact pre-texture payload shape.
    ...(snap.textureId !== null ? { textureId: snap.textureId } : {}),
    // quick 261116-inu: same conditional law for the recorded rotation.
    ...(snap.textureRotation !== undefined
      ? { textureRotation: snap.textureRotation }
      : {}),
    // quick 261203-h8x: the record-time snapshot carries the tip-law marker
    // whenever the selected textured bristle response anchors its tip.
    ...(snap.textureId !== null && isTexturedBristleResponse(snap.brushId, snap.textureId)
      ? { tipStrokeAnchored: true as const }
      : {}),
    // quick 261213-tpo: same conditional law — the offset rides the payload
    // only when the record gate passed, so a default stroke keeps its shape.
    ...(snap.tipOffset !== undefined ? { tipOffset: snap.tipOffset } : {}),
    // pressure-size-rerender (2026-12-21) / quick 261221-kwj: the recorded
    // Pressure size rides the same conditional spread — Medium surface
    // responses only.
    ...(snap.solidPressureSize !== undefined
      ? { solidPressureSize: snap.solidPressureSize }
      : {}),
    // 261229-fu7: the recorded Photo tips bag rides the same conditional
    // spread — absent stays absent (every existing record byte-identical).
    ...(snap.photoTips !== undefined ? { photoTips: snap.photoTips } : {}),
    timestamp: 0,
    ...extra,
  };
}

/**
 * Stroke-end record store (56-11 supersedes the params-only seam).
 * The live aquarelle surface calls `recordAquarelleStroke` at stroke
 * end with the full AquarelleStroke (points + ticks + params). The
 * PlayScript bake projection reads it back so the aquarelle engine
 * replays the exact marks the user painted.
 *
 * FRAME-ANCHOR LAW (quick-261024-m20): every recorded stroke and its projected
 * timeline entry are anchored to their edit frame's KEY IDENTITY, not to the
 * number. An accepted physical replace (force-spacing, ripple, deletion)
 * remaps `playFrame` onto the surviving key's next appFrame through the shared
 * `buildKeyIdentityFrameMap` — registry, projected entries and the payload
 * timeline stay in lockstep. A key that disappeared drops its script from the
 * SESSION only: the snapshot retained union keeps the file content and an
 * explicit purge remains the only destructive path. A malformed layout fails
 * closed (null, nothing mutated). Dry events carry no frame anchor and are
 * never touched.
 */
const recordedStrokes = new Map<number, AquarelleStroke>();
/** The projected timeline entry per stroke, so a measured cuisson can patch it. */
const recordedStrokeEntries = new Map<number, ReturnType<typeof toStudioStroke>>();

/**
 * 261027 (studio-strokes-lost-redraw UAT round 2): the physical KEY every
 * recorded watercolor stroke belongs to. AQTL events carry no key identity,
 * so without this anchor a restore cannot tell a deleted key's stroke from
 * the new key's stroke that later occupies the same frame number — the
 * deleted strokes re-seeded as phantom guides (six after ONE new stroke).
 *
 * The anchor follows the stroke IDENTITY, not the frame: it survives a
 * key-identity remap (the same key moved frames) and a soft delete (undo),
 * and it is dropped only when the stroke or its key leaves the session.
 * A stroke recorded with no known key has NO anchor — an unprovable
 * identity must never seed a live key.
 */
const aquarelleStrokeKeyIds = new Map<number, string>();

/** Snapshot-save port: the live mutationId → keyId anchors for this session. */
export function getAquarelleStrokeKeyAnchors(): ReadonlyMap<number, string> {
  return aquarelleStrokeKeyIds;
}

/**
 * 261027 UAT round 7 (on-disk evidence: 83 strokes saved, 2 anchored):
 * strokes painted on a frame whose key is created LATER — an auto-promoted
 * fresh frame — were recorded with no anchor and could never restore. Once
 * the promotion lands the key, every UNANCHORED stroke of that frame belongs
 * to it, so bind them now. Strokes that already carry an anchor are never
 * retargeted. Returns the number of anchors added; bumps once.
 */
export function anchorUnownedAquarelleStrokesForFrame(
  playFrame: number,
  keyId: string,
): number {
  if (typeof keyId !== 'string' || keyId.length === 0) return 0;
  let anchored = 0;
  for (const event of payloadTimeline) {
    if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
    if (event.playFrame !== playFrame) continue;
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    if (mutationId === undefined) continue;
    if (aquarelleStrokeKeyIds.has(mutationId)) continue;
    aquarelleStrokeKeyIds.set(mutationId, keyId);
    anchored += 1;
  }
  if (anchored === 0) return 0;
  bumpAquarelleStrokesRevision();
  return anchored;
}

/**
 * 261022-pim: the recorded-stroke revision. Bumps whenever the stroke SET or
 * its frame anchors change (record, delete, restore, key-identity remap) —
 * the narrow select overlay leaf reads it so it re-lists outlines without the
 * Studio body subscribing to the map.
 */
export const aquarelleStrokesRevision = signal(0);

/** Compare-free internal bump — every caller already changed the stroke set. */
export function bumpAquarelleStrokesRevision(): void {
  aquarelleStrokesRevision.value += 1;
}

/**
 * 261022-ujp: creation-order serials for the stack badges. Per edit frame and
 * never reused — a deleted stroke keeps its number, so the survivors never
 * renumber and the id is a stable handle on a stroke (restacking does not
 * touch it). Assigned at record time; a loaded script assigns on first listing
 * in registry order, which is the recorded order the load preserved.
 */
const aquarelleStrokeSerials = new Map<number, number>();
const aquarelleFrameSerialCounters = new Map<number, number>();

export function aquarelleStrokeSerial(mutationId: number, playFrame: number): number {
  const existing = aquarelleStrokeSerials.get(mutationId);
  if (existing !== undefined) return existing;
  const frame = Number.isFinite(playFrame) ? playFrame : 0;
  const next = (aquarelleFrameSerialCounters.get(frame) ?? 0) + 1;
  aquarelleFrameSerialCounters.set(frame, next);
  aquarelleStrokeSerials.set(mutationId, next);
  return next;
}

/**
 * 261022-pim: mutationIds removed from the SCRIPT. The engine-1 guide stroke
 * stays in the engine's ledger (capture order and paint barriers remain
 * stable); the markers are what the select surface, the capture projection,
 * and the script-playback fallback honor.
 */
const deletedAquarelleStrokeIds = new Set<number>();

export function markAquarelleStrokeDeleted(mutationId: number): void {
  deletedAquarelleStrokeIds.add(mutationId);
}

export function isAquarelleStrokeDeleted(mutationId: number): boolean {
  return deletedAquarelleStrokeIds.has(mutationId);
}

export function clearAquarelleStrokeDeletion(mutationId: number): void {
  deletedAquarelleStrokeIds.delete(mutationId);
}

/**
 * Read-only view of the recorded stroke registry, in recording order.
 * Select/hit-test/outline all walk this — never a second registry.
 */
export function getRecordedAquarelleStrokeEntries(): ReadonlyMap<number, AquarelleStroke> {
  return recordedStrokes;
}

/**
 * 261022-tv1: one captured registry pair — the LIVE stroke object and the
 * LIVE timeline-entry object. Snapshots hold these references on purpose: a
 * move replaces objects (never mutates them), so restoring a snapshot puts
 * the exact pre-move objects back.
 */
export type AquarelleStrokeRegistryPair = readonly [
  mutationId: number,
  stroke: AquarelleStroke,
  entry: ReturnType<typeof toStudioStroke>,
];

export interface AquarelleStrokeRegistrySnapshot {
  readonly pairs: readonly AquarelleStrokeRegistryPair[];
}

/**
 * Capture the recorded-stroke registry in Map insertion order (the hit-test
 * walks it newest-last). The timeline entry is the SAME object pushed onto
 * `payloadTimeline`, so capturing it keeps the two stores in lockstep.
 */
export function captureAquarelleStrokeRegistry(): AquarelleStrokeRegistrySnapshot {
  const pairs: AquarelleStrokeRegistryPair[] = [];
  for (const [mutationId, stroke] of recordedStrokes) {
    const entry = recordedStrokeEntries.get(mutationId);
    if (!entry) continue;
    pairs.push([mutationId, stroke, entry]);
  }
  return { pairs };
}

/**
 * Restore the captured registry exactly: both maps are cleared and re-set in
 * the captured order (`Map.set` on a fresh map keeps insertion order, so
 * newest-first hit-testing stays stable).
 */
export function restoreAquarelleStrokeRegistry(
  snapshot: AquarelleStrokeRegistrySnapshot,
): void {
  recordedStrokes.clear();
  recordedStrokeEntries.clear();
  for (const [mutationId, stroke, entry] of snapshot.pairs) {
    recordedStrokes.set(mutationId, stroke);
    recordedStrokeEntries.set(mutationId, entry);
  }
}

/**
 * 61-10 (VEC-02 / T-61-34): the ONE anchor map a whole-stroke move shares with
 * its points. An absent list stays absent (a hand-painted stroke gains no
 * `anchors` key), `kind`, `width` and the explicit `color` (261111-wd6) are
 * carried verbatim — all three are paint properties, never geometry — and only
 * the handles the anchor STORED are mapped, so an auto anchor gains no
 * invented `in`/`out` key.
 */
function mapAnchorList(
  anchors: readonly AquarelleAnchor[] | undefined,
  mapPoint: (x: number, y: number) => { x: number; y: number },
): readonly AquarelleAnchor[] | undefined {
  if (anchors === undefined) return undefined;
  return anchors.map((anchor) => {
    const mapped = mapPoint(anchor.x, anchor.y);
    return {
      x: mapped.x,
      y: mapped.y,
      kind: anchor.kind,
      ...(anchor.in !== undefined ? { in: mapPoint(anchor.in.x, anchor.in.y) } : {}),
      ...(anchor.out !== undefined ? { out: mapPoint(anchor.out.x, anchor.out.y) } : {}),
      ...(anchor.width !== undefined ? { width: anchor.width } : {}),
      ...(anchor.color !== undefined ? { color: anchor.color } : {}),
    };
  });
}

/**
 * 261022-tv1 / 261024-mz5: translate one recorded stroke OR the whole
 * selection (and its payload-timeline entry) by a document-UV delta.
 * Everything else — ticks, recordedOrder, cuisson, traceSeed, playFrame,
 * params, the record clock — is untouched. Returns the number of changed
 * strokes; unknown/deleted ids are ignored and an empty batch bumps nothing.
 *
 * 61-10: the stroke's vector anchors (and every stored handle endpoint) move
 * through the SAME delta as the points, and the entry's opaque
 * `engine.anchors` is rebuilt from the same mapped list — a stale copy would
 * make the payload disagree with the stroke (T-61-34).
 *
 * Objects are REPLACED, never mutated in place: an aquarelle script snapshot
 * keeps the live event references (that is what lets a measured cuisson patch
 * survive a swap), so an in-place translate would also translate the captured
 * `before` side and undo could never restore the origin. The new entry is
 * written at the SAME index so replay order is preserved.
 */
export function translateAquarelleStrokesInScript(
  mutationIds: readonly number[],
  dxUv: number,
  dyUv: number,
): number {
  if (!Number.isFinite(dxUv) || !Number.isFinite(dyUv)) return 0;
  if (dxUv === 0 && dyUv === 0) return 0;

  // Resolve every target BEFORE mutating: an unknown/deleted/out-of-timeline
  // id is ignored, and an all-unknown batch touches nothing.
  const targets: Array<{
    mutationId: number;
    stroke: AquarelleStroke;
    entry: ReturnType<typeof toStudioStroke>;
    index: number;
  }> = [];
  for (const mutationId of mutationIds) {
    const stroke = recordedStrokes.get(mutationId);
    const entry = recordedStrokeEntries.get(mutationId);
    if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) continue;
    const index = payloadTimeline.indexOf(entry);
    if (index < 0) continue;
    if (targets.some((target) => target.mutationId === mutationId)) continue;
    targets.push({ mutationId, stroke, entry, index });
  }
  if (targets.length === 0) return 0;

  for (const { mutationId, stroke, entry, index } of targets) {
    const nextAnchors = mapAnchorList(stroke.anchors, (x, y) => ({ x: x + dxUv, y: y + dyUv }));
    const movedStroke: AquarelleStroke = {
      ...stroke,
      points: stroke.points.map((strokePoint) => ({
        x: strokePoint.x + dxUv,
        y: strokePoint.y + dyUv,
        p: strokePoint.p,
        tx: strokePoint.tx,
        ty: strokePoint.ty,
        tw: strokePoint.tw,
      })),
      ...(nextAnchors === undefined ? {} : { anchors: nextAnchors }),
    };
    const movedEntry: ReturnType<typeof toStudioStroke> = {
      ...entry,
      pts: entry.pts.map((strokePoint) => ({
        ...strokePoint,
        x: strokePoint.x + dxUv,
        y: strokePoint.y + dyUv,
      })),
      ...(nextAnchors === undefined ? {} : { engine: { ...entry.engine, anchors: nextAnchors } }),
    };

    recordedStrokes.set(mutationId, movedStroke);
    recordedStrokeEntries.set(mutationId, movedEntry);
    // SAME index — replay order is preserved (no splice, only a replace).
    payloadTimeline[index] = movedEntry;
  }
  bumpAquarelleStrokesRevision();
  return targets.length;
}

/** Single-stroke wrapper — one stroke of the batch path. */
export function translateAquarelleStrokeInScript(
  mutationId: number,
  dxUv: number,
  dyUv: number,
): boolean {
  return translateAquarelleStrokesInScript([mutationId], dxUv, dyUv) > 0;
}

/** The canonical-unit appearance write (quick 261024-p5q). */
export interface AquarelleStrokeAppearancePatch {
  readonly params?: Readonly<Record<string, number>>;
  readonly color?: string;
  /**
   * 261031-cf9: the Paint seed variation switch. ON seeds the reserved
   * `paintSeedSalt` key at 0 (the door's own bump then performs the first
   * re-roll); OFF deletes it. The key is never writable through `params` —
   * `AQUARELLE_GLOBAL_KEYS` (the slider set) does not contain it.
   */
  readonly paintSeedVariation?: boolean;
  /**
   * quick 261111-t74: the recorded brush/tip id. Validated against `findTip`
   * or a `BRUSH_PRESETS` id BEFORE any target is resolved — an unknown, empty
   * or non-string id refuses the WHOLE batch. A preset is not a tip, so the
   * two resolution branches stay explicit.
   */
  readonly brushId?: string;
  /**
   * quick 261111-t74: a PARTIAL bag of the eight multipliers. Merged onto a
   * COMPLETE base (neutral + the stroke's stored bag) before the write, so a
   * hole can never reach `toStudioStroke` or the engine; an unknown key or a
   * non-finite value refuses the WHOLE batch before any target is resolved.
   */
  readonly toolOverrides?: Partial<AquarelleToolOverrides>;
}

/**
 * 261113-fkm: the inheriting form of one anchor — every paint property except
 * the explicit per-vertex `color` (261111-wd6). A whole-stroke colour apply
 * OWNS the stroke colour, so an explicit anchor colour is superseded and
 * dropped in the SAME write. Only an anchor that carried a colour may reach
 * this function; a colourless anchor is kept by reference so the sparse
 * profile stays byte-identical.
 */
function withoutAnchorColor(anchor: AquarelleAnchor): AquarelleAnchor {
  const { color: _color, ...rest } = anchor;
  return rest;
}

/**
 * quick 261024-p5q: set canonical params and/or the colour on one recorded
 * stroke OR the whole selection. The Paint section of the Stroke Settings
 * dialog is the only caller; the payload never sees engine 0..1 units.
 *
 * The translate/transform law applies unchanged: validate and resolve every
 * target BEFORE mutating, REPLACE the stroke and its entry (never mutate in
 * place — snapshots hold the live event references), regenerate the entry
 * with `toStudioStroke` so the new params/colour travel in `engine`, and
 * write it at the SAME timeline index. `cuisson` is re-derived from the
 * stroke's preserved measured `diffusionFrames`. Targets whose appearance is
 * already equal are skipped; one revision bump per effective batch. Unknown
 * keys, non-finite values, an empty colour, unknown/deleted ids and a no-op
 * patch are refused with 0 and bump nothing.
 *
 * 261031-cf9: `paintSeedVariation` is the one flag door for the reserved
 * `paintSeedSalt` key. ON writes 0 only when the stroke does not already
 * carry a finite non-negative salt (already-ON targets are skipped); OFF
 * deletes the key. The key still may not arrive through `params` — the
 * unknown-key guard above refuses it, which keeps the sliders out of it.
 *
 * 261113-fkm (D-01): a patch carrying `color` is a WHOLE-STROKE colour — it
 * supersedes every explicit per-anchor colour (261111-wd6) in the SAME write,
 * and therefore in the same undo entry. Only the `color` key is removed from
 * an anchor: geometry, order, `kind`, handles and the `width` factor survive
 * untouched, and the anchor list (or any never-coloured anchor) keeps its
 * exact reference so nothing is rewritten needlessly. The colour is never
 * written INTO an anchor, so no canonicalisation or validation surface is
 * added, and a same-colour apply is still an edit because the clear changes
 * the stored bytes. D-02: a patch without a colour — Size/params, brush id,
 * the paint-seed flag or the tool multipliers — never touches the anchor
 * list; Size is a multiplier channel, not a colour channel.
 */
export function updateAquarelleStrokesInScript(
  mutationIds: readonly number[],
  patch: AquarelleStrokeAppearancePatch,
): number {
  const params = patch.params;
  const paramEntries = params ? Object.entries(params) : [];
  const hasColor = patch.color !== undefined;
  const hasFlag = patch.paintSeedVariation !== undefined;
  const hasBrush = patch.brushId !== undefined;
  const hasOverrides = patch.toolOverrides !== undefined;
  // Validate the WHOLE patch first: one unknown key or non-finite value
  // refuses the batch before anything is drained or touched.
  for (const [key, value] of paramEntries) {
    if (!AQUARELLE_GLOBAL_KEYS.includes(key as AquarelleGlobalKey)) return 0;
    if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  }
  if (hasColor && (typeof patch.color !== 'string' || patch.color.length === 0)) return 0;
  if (hasFlag && typeof patch.paintSeedVariation !== 'boolean') return 0;
  // quick 261111-t74: the brush id is resolved up front through the shipped
  // findTip-then-preset idiom (a preset is NOT a tip). Nothing is coerced or
  // defaulted — an id neither lookup resolves refuses the WHOLE batch, so an
  // unknown brush can never silently repaint the stroke.
  let nextBrushId: string | null = null;
  if (hasBrush) {
    const value = patch.brushId;
    if (typeof value !== 'string' || value.length === 0) return 0;
    const tip = findTip(value);
    if (tip) {
      nextBrushId = tip.id;
    } else {
      const preset = BRUSH_PRESETS.find((entry) => entry.id === value);
      if (!preset) return 0;
      nextBrushId = preset.id;
    }
  }
  // quick 261111-t74: the multiplier bag is validated entry by entry — a
  // ninth key or a non-finite value refuses the WHOLE batch, exactly like the
  // params guard. Nothing is clamped or normalised beyond the finite check.
  let overrideEntries: ReadonlyArray<readonly [keyof AquarelleToolOverrides, number]> = [];
  if (hasOverrides) {
    const bag = patch.toolOverrides;
    if (typeof bag !== 'object' || bag === null || Array.isArray(bag)) return 0;
    const entries = Object.entries(bag);
    for (const [key, value] of entries) {
      if (!TOOL_OVERRIDE_FIELDS.includes(key as keyof AquarelleToolOverrides)) return 0;
      if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
    }
    overrideEntries = entries as Array<[keyof AquarelleToolOverrides, number]>;
  }
  if (paramEntries.length === 0 && !hasColor && !hasFlag && !hasBrush && !hasOverrides) return 0;
  const seedVariation = patch.paintSeedVariation;

  const targets: Array<{
    mutationId: number;
    stroke: AquarelleStroke;
    index: number;
    nextParams: Record<string, number>;
    nextColor: string | null;
    nextBrushId: string;
    nextOverrides: AquarelleToolOverrides | null;
    nextAnchors: readonly AquarelleAnchor[] | undefined;
  }> = [];
  const seen = new Set<number>();
  for (const mutationId of mutationIds) {
    if (seen.has(mutationId)) continue;
    seen.add(mutationId);
    const stroke = recordedStrokes.get(mutationId);
    const entry = recordedStrokeEntries.get(mutationId);
    if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) continue;
    const index = payloadTimeline.indexOf(entry);
    if (index < 0) continue;

    let changed = false;
    const nextParams: Record<string, number> = { ...stroke.params };
    for (const [key, value] of paramEntries) {
      if (nextParams[key] !== value) changed = true;
      nextParams[key] = value;
    }
    const nextColor: string | null = hasColor ? (patch.color as string) : stroke.color;
    if (hasColor && nextColor !== stroke.color) changed = true;
    // 261113-fkm (D-01): a colour patch is a WHOLE-STROKE colour — every
    // explicit per-vertex colour is superseded in this same write. Only an
    // anchor that carried a colour is rebuilt; the sparse no-colour anchors
    // are kept by reference, and an already-colourless list is left
    // reference-identical (no needless rewrite). A non-colour patch never
    // enters this block (D-02).
    let nextAnchors = stroke.anchors;
    if (hasColor && nextAnchors !== undefined) {
      let cleared = false;
      const rebuilt = nextAnchors.map((anchor) => {
        if (anchor.color === undefined) return anchor;
        cleared = true;
        return withoutAnchorColor(anchor);
      });
      if (cleared) {
        nextAnchors = rebuilt;
        // The colour term alone misses the same-colour case; the clear is the
        // edit that makes it a real target.
        changed = true;
      }
    }
    const targetBrushId = nextBrushId ?? stroke.brushId;
    if (hasBrush && targetBrushId !== stroke.brushId) changed = true;
    let nextOverrides: AquarelleToolOverrides | null = null;
    if (hasOverrides) {
      // Materialise the COMPLETE eight-multiplier bag: the stroke's stored bag
      // (absent = neutral) is the base and the patch's entries replace it. A
      // fresh object per target — the stored bag, the neutral constant and the
      // patch are never mutated, and no hole can reach the engine.
      const base: AquarelleToolOverrides = {
        ...NEUTRAL_TOOL_OVERRIDES,
        ...stroke.toolOverrides,
      };
      const merged: AquarelleToolOverrides = { ...base };
      for (const [key, value] of overrideEntries) merged[key] = value;
      nextOverrides = merged;
      // A neutral patch is a no-op and never materialises a bag.
      for (const key of TOOL_OVERRIDE_FIELDS) {
        if (base[key] !== merged[key]) {
          changed = true;
          break;
        }
      }
    }
    if (seedVariation === true && paintSeedSaltOf(nextParams) === null) {
      nextParams[PAINT_SEED_SALT_PARAM] = 0;
      changed = true;
    } else if (seedVariation === false && PAINT_SEED_SALT_PARAM in nextParams) {
      delete nextParams[PAINT_SEED_SALT_PARAM];
      changed = true;
    }
    if (!changed) continue;
    targets.push({
      mutationId,
      stroke,
      index,
      nextParams,
      nextColor,
      nextBrushId: targetBrushId,
      nextOverrides,
      nextAnchors,
    });
  }
  if (targets.length === 0) return 0;

  for (const {
    mutationId,
    stroke,
    index,
    nextParams,
    nextColor,
    nextBrushId: targetBrushId,
    nextOverrides,
    nextAnchors,
  } of targets) {
    // `brushId` is required on the stroke record, so the resolved value is
    // always the validated patch id or the stroke's own — never undefined.
    // `toStudioStroke` re-projects it into BOTH entry slots.
    const nextStroke: AquarelleStroke = {
      ...stroke,
      params: nextParams,
      color: nextColor,
      brushId: targetBrushId,
      // Only a patch that carried multipliers writes a bag: every other path
      // preserves the stroke's exact key set through the spread above.
      ...(nextOverrides === null ? {} : { toolOverrides: nextOverrides }),
      // 261113-fkm: identity is the signal — an untouched (or absent) anchor
      // list is neither rewritten nor cloned, so a hand-painted stroke never
      // gains the key and a colourless profile keeps its exact bytes.
      ...(nextAnchors === stroke.anchors ? {} : { anchors: nextAnchors }),
    };
    // Regenerate through the ONE projection so the engine payload carries the
    // new canonical params/colour; pts/cuisson/recordedOrder re-derive from
    // the preserved points and diffusionFrames.
    const nextEntry = toStudioStroke(nextStroke);
    recordedStrokes.set(mutationId, nextStroke);
    recordedStrokeEntries.set(mutationId, nextEntry);
    // SAME index — replay order is preserved (replace only, never splice).
    payloadTimeline[index] = nextEntry;
  }
  bumpAquarelleStrokesRevision();
  return targets.length;
}

/**
 * quick 261130-rvr: set or clear the `hidden` RENDER-INPUT marker on every
 * target stroke (the Studio stroke-settings eye).
 *
 * Mirrors the batch law above: validate `hidden` (a non-boolean refuses the
 * whole batch), de-duplicate, resolve every target BEFORE mutating (unknown /
 * deleted / timeline-missing ids are skipped), and skip targets already in
 * the requested state so a same-state batch is a no-op with no bump. The
 * record is REPLACED, never mutated in place (snapshots hold the live
 * references), and the entry is regenerated through `toStudioStroke` at the
 * SAME timeline index — a hidden stroke keeps its `traceSeed`, `pts` and
 * params, so showing it again repaints the identical bytes. ONE revision
 * bump per effective batch. Returns the number of strokes actually changed.
 */
export function updateAquarelleStrokesHiddenInScript(
  mutationIds: readonly number[],
  hidden: boolean,
): number {
  if (typeof hidden !== 'boolean') return 0;
  const targets: Array<{ mutationId: number; stroke: AquarelleStroke; index: number }> = [];
  const seen = new Set<number>();
  for (const mutationId of mutationIds) {
    if (seen.has(mutationId)) continue;
    seen.add(mutationId);
    const stroke = recordedStrokes.get(mutationId);
    const entry = recordedStrokeEntries.get(mutationId);
    if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) continue;
    const index = payloadTimeline.indexOf(entry);
    if (index < 0) continue;
    if ((stroke.hidden === true) === hidden) continue;
    targets.push({ mutationId, stroke, index });
  }
  if (targets.length === 0) return 0;

  for (const { mutationId, stroke, index } of targets) {
    const nextStroke: AquarelleStroke = { ...stroke };
    if (hidden) {
      nextStroke.hidden = true;
    } else {
      // Absent, not `undefined` — a visible stroke carries no key at all.
      delete nextStroke.hidden;
    }
    // Reproject through the ONE projection: `hidden` rides the engine block
    // LAST while every other field (seed, pts, params) re-derives identically.
    const nextEntry = toStudioStroke(nextStroke);
    recordedStrokes.set(mutationId, nextStroke);
    recordedStrokeEntries.set(mutationId, nextEntry);
    // SAME index — replay order is preserved (replace only, never splice).
    payloadTimeline[index] = nextEntry;
  }
  bumpAquarelleStrokesRevision();
  return targets.length;
}

/**
 * 61-30 (G-20 / T-61-89): switch the curve-evaluation mode on every target
 * stroke and re-sample its points from the new evaluation in the SAME write.
 *
 * Mirrors `updateAquarelleStrokesInScript`'s batch law: validate the mode
 * against the closed union BEFORE resolving any target (an unknown mode
 * refuses the whole batch, never a silent Bézier fall back), de-duplicate the
 * ids, then resolve every target — skipping missing, deleted, out-of-timeline,
 * already-matching and ANCHORLESS strokes (a hand-painted stroke has no path
 * to evaluate, so the mode would be inert data).
 *
 * The stored path is never rewritten: only the mode and the derived points
 * change. Switching back to the default DROPS the key rather than storing
 * `bezier`, so an untouched document keeps its exact bytes (REL-02). One
 * revision bump and one history entry cover the whole selection.
 */
export function updateAquarelleCurveModeInScript(
  mutationIds: readonly number[],
  mode: AquarelleCurveMode,
): number {
  if (!isAquarelleCurveMode(mode)) return 0;

  const targets: Array<{
    mutationId: number;
    stroke: AquarelleStroke;
    index: number;
    nextPoints: readonly AquarellePoint[];
  }> = [];
  const seen = new Set<number>();
  for (const mutationId of mutationIds) {
    if (!Number.isFinite(mutationId)) continue;
    if (seen.has(mutationId)) continue;
    seen.add(mutationId);
    const stroke = recordedStrokes.get(mutationId);
    const entry = recordedStrokeEntries.get(mutationId);
    if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) continue;
    const index = payloadTimeline.indexOf(entry);
    if (index < 0) continue;
    // An absent mode IS Bézier, so an already-matching stroke is a no-op.
    if (resolveAquarelleCurveMode(stroke.curveMode) === mode) continue;
    // Anchorless = hand-painted: there is no path to evaluate, so nothing to write.
    const anchors = normaliseAquarelleAnchors(stroke.anchors);
    if (anchors === undefined) continue;
    const nextAnchors = projectVectorPath(anchors);
    const { points: sampledSpine } = evaluateAquarellePath(nextAnchors, mode);
    // 62-01 (D-07/D-08): an edit preserves the recorded sample count — the
    // count IS the wet lifetime — and remaps the recorded pressure along the
    // ORIGINAL polyline's arc length. The draw-time mint is untouched.
    const { points: editSpine, pressures } = resampleVectorSpineWithPressureLaw(
      sampledSpine,
      stroke.points,
    );
    targets.push({
      mutationId,
      stroke,
      index,
      // The re-derived points carry `buildVectorStroke`'s exact shape.
      nextPoints: editSpine.map((point, sampleIndex) => ({
        x: point.x,
        y: point.y,
        p: pressures[sampleIndex] ?? VECTOR_STROKE_BASE_PRESSURE,
        tx: 0,
        ty: 0,
        tw: 0,
      })),
    });
  }
  if (targets.length === 0) return 0;

  for (const { mutationId, stroke, index, nextPoints } of targets) {
    // A re-sampled path has its own point count; the raw trace's ticks no
    // longer describe it. Dropping them restores the index law (quick
    // 261116-rp) instead of leaving an ill-sized stale array behind.
    const nextStroke: AquarelleStroke = { ...stroke, points: nextPoints, pointTicks: undefined };
    // The default mode is expressed by the ABSENT key: switching back must
    // drop the previous mode, never store `curveMode: 'bezier'`.
    delete nextStroke.curveMode;
    if (mode !== DEFAULT_AQUARELLE_CURVE_MODE) nextStroke.curveMode = mode;
    const nextEntry = toStudioStroke(nextStroke);
    recordedStrokes.set(mutationId, nextStroke);
    recordedStrokeEntries.set(mutationId, nextEntry);
    // SAME index — replay order is preserved (replace only, never splice).
    payloadTimeline[index] = nextEntry;
  }
  bumpAquarelleStrokesRevision();
  return targets.length;
}

/**
 * 61-10 (VEC-02 / VEC-07): replace the path of one recorded stroke and its
 * payload-timeline entry.
 *
 * The translate/update law applies unchanged: validate the id and resolve the
 * target BEFORE mutating, normalise the incoming list (`normaliseAquarelleAnchors`
 * refuses a malformed list — T-61-32), REPLACE the stroke and regenerate its
 * entry through the ONE projection, and write it at the SAME timeline index.
 *
 * 61-29 (G-17): the anchor write RE-DERIVES the sampled spine from the anchors
 * it just stored. `toStudioStroke` projects `points` into the payload's `pts` —
 * the geometry every replay deposits — so carrying the old `points` through the
 * spread left the entry's two halves disagreeing and made a forced replay
 * (Shift+R) reproduce the PRE-edit curve. The re-derived points carry
 * `buildVectorStroke`'s exact shape (no tilt) at the stroke's PRESERVED sample
 * count, so a replayed edit is indistinguishable from a freshly drawn stroke.
 * Params, diffusionFrames, timestamp and playFrame still survive the path
 * write.
 *
 * 61-30 (G-20): the re-sample goes through the stroke's CURVE MODE — a spline
 * stroke stays spline across an anchor edit, and its points are the spline
 * evaluation of the new path (the mode key rides the spread unchanged).
 *
 * Idempotent: an unchanged anchor list stores nothing, bumps nothing and
 * returns 0. The persisted form drops a width factor equal to 1 (D-10), so a
 * drag can never leave width residue behind.
 *
 * 62-01 (D-01, D-02, D-12): the write MAY carry a requested curve mode. This
 * is the ONE seam the painted-stroke conversion rides: storing the anchors,
 * the requested mode and the re-derived points together is a single write with
 * a single revision bump, so one undo restores the exact hand samples and
 * removes both keys. The default mode is expressed by the ABSENT key (never
 * `curveMode: 'bezier'`). An invalid requested mode is refused whole — nothing
 * is written and 0 is returned.
 */
export interface AquarellePathWriteOptions {
  /** The evaluation mode to store with the new path; absent keeps the stroke's. */
  readonly curveMode?: AquarelleCurveMode;
}

export function updateAquarellePathInScript(
  mutationId: number,
  anchors: readonly AquarelleAnchor[],
  options?: AquarellePathWriteOptions,
): number {
  if (!Number.isFinite(mutationId)) return 0;
  const stroke = recordedStrokes.get(mutationId);
  const entry = recordedStrokeEntries.get(mutationId);
  if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) return 0;
  const index = payloadTimeline.indexOf(entry);
  if (index < 0) return 0;
  const requestedMode = options?.curveMode;
  if (requestedMode !== undefined && !isAquarelleCurveMode(requestedMode)) return 0;
  const normalised = normaliseAquarelleAnchors(anchors);
  if (normalised === undefined) return 0;
  const nextAnchors = projectVectorPath(normalised);
  const effectiveMode = resolveAquarelleCurveMode(requestedMode ?? stroke.curveMode);
  if (
    anchorsEqual(stroke.anchors ?? [], nextAnchors)
    && resolveAquarelleCurveMode(stroke.curveMode) === effectiveMode
  ) {
    return 0;
  }
  // 61-29 (G-17): re-derive the replay spine from the anchors just stored.
  // `toStudioStroke` projects these points into the payload's `pts`, and they
  // are stamped with the exact six-field shape `buildVectorStroke` writes.
  // 61-30 (G-20): the evaluation honours the effective curve mode — the
  // stroke's own when the write carries none, the requested one otherwise.
  const { points: sampledSpine } = evaluateAquarellePath(nextAnchors, effectiveMode);
  // 62-01 (D-07/D-08): keep the stroke's recorded sample count (it IS the wet
  // lifetime) and remap the recorded pressure along the source polyline's arc
  // length, both ends pinned. A conversion therefore mints no new lifetime.
  const { points: editSpine, pressures } = resampleVectorSpineWithPressureLaw(
    sampledSpine,
    stroke.points,
  );
  const nextPoints = editSpine.map((point, sampleIndex) => ({
    x: point.x,
    y: point.y,
    p: pressures[sampleIndex] ?? VECTOR_STROKE_BASE_PRESSURE,
    tx: 0,
    ty: 0,
    tw: 0,
  }));
  const nextStroke: AquarelleStroke = {
    ...stroke,
    points: nextPoints,
    anchors: nextAnchors,
    // The re-sampled spine has its own count; the raw trace ticks no longer
    // describe it (quick 261116-rp).
    pointTicks: undefined,
  };
  // The default mode is expressed by the ABSENT key (D-02): a write back to
  // Bézier must drop a previously stored mode, never keep it stale.
  delete nextStroke.curveMode;
  if (effectiveMode !== DEFAULT_AQUARELLE_CURVE_MODE) nextStroke.curveMode = effectiveMode;
  // Regenerate through the ONE projection so the payload's opaque engine block
  // carries the same anchors the stroke holds (T-61-34).
  const nextEntry = toStudioStroke(nextStroke);
  recordedStrokes.set(mutationId, nextStroke);
  recordedStrokeEntries.set(mutationId, nextEntry);
  // SAME index — replay order is preserved (replace only, never splice).
  payloadTimeline[index] = nextEntry;
  bumpAquarelleStrokesRevision();
  return 1;
}

/**
 * 261031-cf9: advance the persisted paint-seed salt of every stroke that
 * carries one. This is the re-roll half of the Paint seed variation switch:
 * the salt is folded into `traceSeed` by the ONE projection, so a committed
 * re-bake redraws the stochastic texture while points, pressure, brush params,
 * tool overrides and the paper seed stay fixed.
 *
 * The translate/transform law applies: validate and resolve every target
 * BEFORE mutating, REPLACE the stroke and its entry (never mutate in place —
 * snapshots hold the live objects), regenerate the entry with `toStudioStroke`
 * and write it at the SAME timeline index. OFF strokes (no finite salt),
 * unknown/deleted/out-of-timeline ids and duplicate ids are skipped; the
 * revision bumps ONCE and only when at least one salt changed. Returns the
 * number of re-rolled strokes — 0 means the OFF path, which must stay free.
 */
export function bumpAquarellePaintSeedSalts(mutationIds: readonly number[]): number {
  const targets: Array<{
    mutationId: number;
    stroke: AquarelleStroke;
    index: number;
    nextParams: Record<string, number>;
  }> = [];
  const seen = new Set<number>();
  for (const mutationId of mutationIds) {
    if (seen.has(mutationId)) continue;
    seen.add(mutationId);
    const stroke = recordedStrokes.get(mutationId);
    const entry = recordedStrokeEntries.get(mutationId);
    if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) continue;
    const index = payloadTimeline.indexOf(entry);
    if (index < 0) continue;
    const salt = paintSeedSaltOf(stroke.params);
    if (salt === null) continue;
    targets.push({
      mutationId,
      stroke,
      index,
      nextParams: { ...stroke.params, [PAINT_SEED_SALT_PARAM]: (salt + 1) >>> 0 },
    });
  }
  if (targets.length === 0) return 0;

  for (const { mutationId, stroke, index, nextParams } of targets) {
    const nextStroke: AquarelleStroke = { ...stroke, params: nextParams };
    const nextEntry = toStudioStroke(nextStroke);
    recordedStrokes.set(mutationId, nextStroke);
    recordedStrokeEntries.set(mutationId, nextEntry);
    // SAME index — replay order is preserved (replace only, never splice).
    payloadTimeline[index] = nextEntry;
  }
  bumpAquarelleStrokesRevision();
  return targets.length;
}

/**
 * 261031-cf9: re-roll every live ON stroke anchored to one edit frame. The
 * Rebake action and nothing else calls this; the frame scope keeps the re-bake
 * deterministic (the same frame re-rolls the same strokes). Tombstoned strokes
 * are excluded before delegating, so an undo stack never re-rolls a removed
 * stroke.
 */
export function bumpAquarellePaintSeedSaltsForFrame(playFrame: number): number {
  const ids: number[] = [];
  for (let index = 0; index < payloadTimeline.length; index += 1) {
    const event = payloadTimeline[index]!;
    if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
    if (event.playFrame !== playFrame) continue;
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    if (mutationId === undefined || deletedAquarelleStrokeIds.has(mutationId)) continue;
    ids.push(mutationId);
  }
  return bumpAquarellePaintSeedSalts(ids);
}

/**
 * 261024-mz5: the document-UV transform a watercolor selection commit carries.
 * Structurally the shared `ScriptStrokeTransform` with a UV centre — the Studio
 * converts the canvas-pixel centre AND anchor through `aquarelleEnginePixelToUv`
 * and NEGATES the screen angle (uv y points up) before calling. Uniform corner
 * scale uses anchor == centre; edge resize anchors at the opposite edge.
 */
export interface AquarelleStrokeTransform {
  readonly kind: 'rotate' | 'scale';
  readonly centerUvX: number;
  readonly centerUvY: number;
  readonly anchorUvX: number;
  readonly anchorUvY: number;
  readonly angleRad: number;
  readonly scaleX: number;
  readonly scaleY: number;
}

/** Identity tolerances — same law as the shared transform builders. */
const TRANSFORM_IDENTITY_ANGLE_EPSILON = 1e-6;
const TRANSFORM_IDENTITY_FACTOR_EPSILON = 0.01;

/**
 * 261024-mz5: scale + rotate one recorded stroke OR the whole selection (and
 * its payload-timeline entry) about a document-UV centre. POINTS ONLY: every
 * point's p/tx/ty/tw and the stroke's whole `params` bag are carried across
 * byte-identical — brush size is never scaled (D-06).
 *
 * Objects are REPLACED, never mutated in place, and the new entry is written at
 * the SAME timeline index — the snapshot law from translate applies unchanged.
 * One revision bump per effective batch. Non-finite geometry, a non-positive
 * scale, an identity transform, and unknown/deleted/out-of-timeline ids are
 * refused with 0 and bump nothing.
 */
export function transformAquarelleStrokesInScript(
  mutationIds: readonly number[],
  transform: AquarelleStrokeTransform,
): number {
  const { centerUvX, centerUvY, anchorUvX, anchorUvY, angleRad, scaleX, scaleY } = transform;
  if (
    !Number.isFinite(centerUvX)
    || !Number.isFinite(centerUvY)
    || !Number.isFinite(anchorUvX)
    || !Number.isFinite(anchorUvY)
    || !Number.isFinite(angleRad)
    || !Number.isFinite(scaleX)
    || !Number.isFinite(scaleY)
    || scaleX <= 0
    || scaleY <= 0
  ) {
    return 0;
  }
  if (
    Math.abs(angleRad) < TRANSFORM_IDENTITY_ANGLE_EPSILON
    && Math.abs(scaleX - 1) < TRANSFORM_IDENTITY_FACTOR_EPSILON
    && Math.abs(scaleY - 1) < TRANSFORM_IDENTITY_FACTOR_EPSILON
  ) {
    return 0;
  }

  // Resolve every target BEFORE mutating — an all-unknown batch touches
  // nothing and bumps nothing.
  const targets: Array<{
    mutationId: number;
    stroke: AquarelleStroke;
    entry: ReturnType<typeof toStudioStroke>;
    index: number;
  }> = [];
  for (const mutationId of mutationIds) {
    const stroke = recordedStrokes.get(mutationId);
    const entry = recordedStrokeEntries.get(mutationId);
    if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) continue;
    const index = payloadTimeline.indexOf(entry);
    if (index < 0) continue;
    if (targets.some((target) => target.mutationId === mutationId)) continue;
    targets.push({ mutationId, stroke, entry, index });
  }
  if (targets.length === 0) return 0;

  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const mapPoint = (x: number, y: number): { x: number; y: number } => {
    // Scale FIRST about the UV anchor, then rotate about the centre (the
    // shared law). A uniform corner scale uses anchor == centre.
    const scaledX = anchorUvX + (x - anchorUvX) * scaleX;
    const scaledY = anchorUvY + (y - anchorUvY) * scaleY;
    const dx = scaledX - centerUvX;
    const dy = scaledY - centerUvY;
    return {
      x: centerUvX + dx * cos - dy * sin,
      y: centerUvY + dx * sin + dy * cos,
    };
  };

  for (const { mutationId, stroke, entry, index } of targets) {
    // 61-10: anchors and handles go through the SAME map as the points; the
    // width factor is scale-invariant and `kind` never changes.
    const nextAnchors = mapAnchorList(stroke.anchors, mapPoint);
    const transformedStroke: AquarelleStroke = {
      ...stroke,
      points: stroke.points.map((strokePoint) => {
        const mapped = mapPoint(strokePoint.x, strokePoint.y);
        return {
          x: mapped.x,
          y: mapped.y,
          // Coordinates only — the sample fields survive untouched.
          p: strokePoint.p,
          tx: strokePoint.tx,
          ty: strokePoint.ty,
          tw: strokePoint.tw,
        };
      }),
      ...(nextAnchors === undefined ? {} : { anchors: nextAnchors }),
    };
    const transformedEntry: ReturnType<typeof toStudioStroke> = {
      ...entry,
      pts: entry.pts.map((strokePoint) => {
        const mapped = mapPoint(strokePoint.x, strokePoint.y);
        return { ...strokePoint, x: mapped.x, y: mapped.y };
      }),
      ...(nextAnchors === undefined ? {} : { engine: { ...entry.engine, anchors: nextAnchors } }),
    };

    recordedStrokes.set(mutationId, transformedStroke);
    recordedStrokeEntries.set(mutationId, transformedEntry);
    // SAME index — replay order is preserved (a replace, never a splice).
    payloadTimeline[index] = transformedEntry;
  }
  bumpAquarelleStrokesRevision();
  return targets.length;
}

/** Stack-step direction: `back` = one step behind, `forward` = one step in front. */
export type AquarelleStackStepDirection = 'back' | 'forward';

/**
 * 261022-ujp: step one recorded stroke through the payload timeline — swap it
 * with the nearest non-deleted stroke of the same edit frame in the requested
 * direction.
 *
 * The payload timeline IS the watercolor paint order, so the two entries trade
 * places. The RECORDING SLOT (`recordedOrder` / `timestamp`) trades places with
 * them: the bake derives each stroke's start tick from that clock and clamps it
 * so strokes never overlap, so a moved stroke left carrying a timestamp that
 * disagrees with its new neighbour collapses the settle gap — it is then
 * replayed into a still-wet puddle and the water absorbs it (2-stroke repro:
 * send the blue underpainting behind the pink stroke and the blue vanishes).
 * Everything else on the stroke (points, ticks, playFrame, cuisson) is
 * untouched.
 *
 * Entries and strokes are REPLACED, never mutated in place: an aquarelle script
 * snapshot holds the live object references, so a mutation would also rewrite
 * the captured `before` side and undo could never restore it.
 *
 * Dry events are sheet actions with no frame anchor (D-15), so they keep their
 * absolute timeline index and are simply walked past. The registry Map
 * insertion order is never reordered — hit-testing walks it newest-last.
 *
 * Refuses unknown, deleted, out-of-timeline, and already-at-that-end ids
 * without touching the revision.
 */
export function stepAquarelleStrokeInScript(
  mutationId: number,
  direction: AquarelleStackStepDirection,
): boolean {
  const entry = recordedStrokeEntries.get(mutationId);
  if (!entry || deletedAquarelleStrokeIds.has(mutationId)) return false;
  const index = payloadTimeline.indexOf(entry);
  if (index < 0) return false;

  const step = direction === 'back' ? -1 : 1;
  let partnerIndex = -1;
  let partnerId: number | undefined;
  for (let candidate = index + step; candidate >= 0 && candidate < payloadTimeline.length; candidate += step) {
    const event = payloadTimeline[candidate]!;
    // Dry is a sheet action with no frame anchor (D-15): never a swap partner.
    // quick 261217-s2u: a photo placement is never a swap partner either.
    if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
    if (event.playFrame !== entry.playFrame) continue;
    const candidateId = (event.engine as AquarelleStrokePayload).mutationId;
    if (candidateId === undefined || deletedAquarelleStrokeIds.has(candidateId)) continue;
    partnerIndex = candidate;
    partnerId = candidateId;
    break;
  }
  if (partnerIndex < 0 || partnerId === undefined) return false;

  const partnerEntry = payloadTimeline[partnerIndex]!;
  if (isAquarelleDryEvent(partnerEntry) || isAquarellePhotoEvent(partnerEntry)) return false;
  const movedSlot = entry.recordedOrder;
  const partnerSlot = partnerEntry.recordedOrder;

  const movedReplacement = withRecordedSlot(entry, partnerSlot);
  const partnerReplacement = withRecordedSlot(partnerEntry, movedSlot);
  payloadTimeline[index] = partnerReplacement;
  payloadTimeline[partnerIndex] = movedReplacement;

  const movedStroke = recordedStrokes.get(mutationId);
  if (movedStroke) recordedStrokes.set(mutationId, { ...movedStroke, timestamp: partnerSlot });
  const partnerStroke = recordedStrokes.get(partnerId);
  if (partnerStroke) recordedStrokes.set(partnerId, { ...partnerStroke, timestamp: movedSlot });

  recordedStrokeEntries.set(mutationId, movedReplacement);
  recordedStrokeEntries.set(partnerId, partnerReplacement);

  bumpAquarelleStrokesRevision();
  return true;
}

/** One timeline entry re-stamped into another recording slot (new object). */
function withRecordedSlot(
  entry: ReturnType<typeof toStudioStroke>,
  recordedOrder: number,
): ReturnType<typeof toStudioStroke> {
  return {
    ...entry,
    recordedOrder,
    engine: { ...entry.engine, timestamp: recordedOrder },
  };
}

/** 261022-ujp: one step behind (toward the bottom of the paint stack). */
export function sendAquarelleStrokeBackwardInScript(mutationId: number): boolean {
  return stepAquarelleStrokeInScript(mutationId, 'back');
}

/** 261022-ujp: one step in front (toward the top of the paint stack). */
export function sendAquarelleStrokeForwardInScript(mutationId: number): boolean {
  return stepAquarelleStrokeInScript(mutationId, 'forward');
}

/**
 * 261024-vga: place one recorded stroke at an exact public stack position
 * (1 = TOPMOST, `total` = bottom) in ONE script mutation.
 *
 * The frame's non-Dry strokes are collected in payload order and reordered
 * through the ONE shared law (`reorderForStackPosition`). Only the window the
 * stroke travels across is re-stamped: its recording slots (ascending by
 * position) are re-assigned to the new order, so the bake's monotonic settle
 * clock stays intact. Dry events and other frames keep their absolute timeline
 * index and object identity; registry insertion order never changes.
 *
 * Refuses unknown, deleted, out-of-timeline and same-position ids without
 * touching the revision.
 */
export function placeAquarelleStrokeInScript(
  mutationId: number,
  positionFromTop: number,
): boolean {
  const entry = recordedStrokeEntries.get(mutationId);
  if (!entry || deletedAquarelleStrokeIds.has(mutationId)) return false;
  if (payloadTimeline.indexOf(entry) < 0) return false;

  const frame = entry.playFrame;
  const collectedIndices: number[] = [];
  const collected: Array<ReturnType<typeof toStudioStroke>> = [];
  for (let index = 0; index < payloadTimeline.length; index += 1) {
    const event = payloadTimeline[index]!;
    if (isAquarelleDryEvent(event) || isAquarellePhotoEvent(event)) continue;
    const candidate = event as ReturnType<typeof toStudioStroke>;
    if (candidate.playFrame !== frame) continue;
    const candidateId = (candidate.engine as AquarelleStrokePayload).mutationId;
    if (candidateId === undefined || deletedAquarelleStrokeIds.has(candidateId)) continue;
    collectedIndices.push(index);
    collected.push(candidate);
  }

  const fromIndex = collected.indexOf(entry);
  if (fromIndex < 0) return false;
  const { items: reordered, changed } = reorderForStackPosition(
    collected,
    fromIndex,
    positionFromTop,
  );
  if (!changed) return false;

  const targetIndex = targetIndexForStackPosition(positionFromTop, collected.length);
  const low = Math.min(fromIndex, targetIndex);
  const high = Math.max(fromIndex, targetIndex);
  const slots = collected
    .slice(low, high + 1)
    .map((slotEntry) => slotEntry.recordedOrder)
    .sort((left, right) => left - right);

  for (let offset = 0; offset < slots.length; offset += 1) {
    const next = withRecordedSlot(reordered[low + offset]!, slots[offset]!);
    const nextId = (next.engine as AquarelleStrokePayload).mutationId;
    payloadTimeline[collectedIndices[low + offset]!] = next;
    if (nextId === undefined) continue;
    recordedStrokeEntries.set(nextId, next);
    const stroke = recordedStrokes.get(nextId);
    if (stroke) recordedStrokes.set(nextId, { ...stroke, timestamp: next.recordedOrder });
  }

  bumpAquarelleStrokesRevision();
  return true;
}

/**
 * Remove one recorded stroke OR the whole selection from the SCRIPT
 * (261022-pim / 261024-mz5). The engine-1 guide strokes stay in the engine's
 * ledger (capture order + paint barriers remain stable); the markers plus the
 * timeline splices are the script mutation the capture and every replay path
 * honor. Returns the number of removed strokes; unknown/already-deleted ids
 * are ignored and bump nothing.
 */
export function deleteAquarelleStrokesFromScript(
  mutationIds: readonly number[],
): number {
  const removed: number[] = [];
  for (const mutationId of mutationIds) {
    if (removed.includes(mutationId)) continue;
    const stroke = recordedStrokes.get(mutationId);
    const entry = recordedStrokeEntries.get(mutationId);
    if (!stroke || !entry || deletedAquarelleStrokeIds.has(mutationId)) continue;
    markAquarelleStrokeDeleted(mutationId);
    const index = payloadTimeline.indexOf(entry);
    if (index >= 0) payloadTimeline.splice(index, 1);
    removed.push(mutationId);
  }
  if (removed.length === 0) return 0;
  bumpAquarelleStrokesRevision();
  return removed.length;
}

/** Single-stroke wrapper — one stroke of the batch path (a second click is a no-op). */
export function deleteAquarelleStrokeFromScript(mutationId: number): boolean {
  return deleteAquarelleStrokesFromScript([mutationId]) > 0;
}

/**
 * quick-261023-ors: purge ONE key's aquarelle script (the confirmed per-key
 * purge on the Memory tab). Every non-Dry timeline event whose `playFrame`
 * equals `frame` leaves the timeline together with its registry entry,
 * projected entry, deletion marker and creation serial; the frame's serial
 * counter is dropped only when no same-frame non-Dry event survives
 * (66-08 WR-01) — surviving other-key strokes keep their serials and the
 * next stroke continues above the surviving counter, never reusing or
 * undercutting a survivor's serial (aquarelleStrokeSerial's never-reused
 * contract). Dry is a sheet action with no frame anchor (D-15), so it
 * keeps its place — and the record clock is NOT reset, so later strokes keep
 * the tick cursor the session already reached.
 *
 * The engine's guide strokes are untouched, exactly like
 * `deleteAquarelleStrokeFromScript`: the script (record state) is what the
 * purge removes, never the painted pixels.
 *
 * 66-05 (CR-02, D-08): the optional `keyId` scopes the purge to ONE key's
 * script. An event anchored (aquarelleStrokeKeyIds) to a DIFFERENT keyId
 * stays in the timeline with its registry entries untouched; same-key
 * anchored events and unanchored events still match by frame. Without
 * `keyId` the purge removes every non-Dry same-frame event (unchanged).
 *
 * Walks the timeline backwards so each splice is stable. Returns the number
 * of events removed and bumps the revision ONCE, only when something left.
 */
export function purgeAquarelleFrameScript(frame: number, keyId?: string): number {
  let removed = 0;
  for (let index = payloadTimeline.length - 1; index >= 0; index -= 1) {
    const event = payloadTimeline[index]!;
    if (isAquarelleDryEvent(event)) continue;
    if (isAquarellePhotoEvent(event)) {
      // quick 261217-s2u: a photo placement follows the same frame + key scope.
      if (event.playFrame !== frame) continue;
      if (keyId !== undefined && event.keyId !== keyId) continue;
      payloadTimeline.splice(index, 1);
      removed += 1;
      continue;
    }
    if (event.playFrame !== frame) continue;
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    if (keyId !== undefined && mutationId !== undefined) {
      const anchor = aquarelleStrokeKeyIds.get(mutationId);
      if (anchor !== undefined && anchor !== keyId) continue;
    }
    payloadTimeline.splice(index, 1);
    if (mutationId !== undefined) {
      recordedStrokes.delete(mutationId);
      recordedStrokeEntries.delete(mutationId);
      deletedAquarelleStrokeIds.delete(mutationId);
      aquarelleStrokeSerials.delete(mutationId);
      aquarelleStrokeKeyIds.delete(mutationId);
    }
    removed += 1;
  }
  if (removed === 0) return 0;
  // 66-08 WR-01: keep the frame serial counter while any same-frame non-Dry
  // event survives (a key-scoped purge can keep another key's strokes), so
  // survivors never renumber and the next stroke continues above them.
  const hasSameFrameSurvivors = payloadTimeline.some(
    (event) => !isAquarelleDryEvent(event) && event.playFrame === frame,
  );
  if (!hasSameFrameSurvivors) aquarelleFrameSerialCounters.delete(frame);
  bumpAquarelleStrokesRevision();
  return removed;
}

/**
 * quick-261023-ors: purge the ACTIVE RAIL's aquarelle script (the confirmed
 * clear-all). Removes every stroke identity — timeline events AND registry
 * entries, including already-deleted tombstones and orphaned entries that no
 * timeline event references — while every Dry event stays (sheet actions are
 * not per-rail script). All per-frame serial counters clear; the record clock
 * is not reset.
 *
 * Returns the number of distinct stroke identities removed and bumps the
 * revision ONCE, only when something left.
 */
export function purgeAllAquarelleKeyScripts(): number {
  const removedIds = new Set<number>(recordedStrokes.keys());
  let removedPhotos = 0;
  for (let index = payloadTimeline.length - 1; index >= 0; index -= 1) {
    const event = payloadTimeline[index]!;
    if (isAquarelleDryEvent(event)) continue;
    if (isAquarellePhotoEvent(event)) {
      payloadTimeline.splice(index, 1);
      removedPhotos += 1;
      continue;
    }
    payloadTimeline.splice(index, 1);
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    if (mutationId !== undefined) removedIds.add(mutationId);
  }
  recordedStrokes.clear();
  recordedStrokeEntries.clear();
  deletedAquarelleStrokeIds.clear();
  aquarelleStrokeSerials.clear();
  aquarelleFrameSerialCounters.clear();
  aquarelleStrokeKeyIds.clear();
  if (removedIds.size === 0 && removedPhotos === 0) return 0;
  bumpAquarelleStrokesRevision();
  return removedIds.size + removedPhotos;
}

/**
 * Undo half of a delete (261022-pim): unmark the stroke and reinsert its
 * timeline entry at the recorded index. Bumps the revision.
 */
export function restoreAquarelleStrokeInScript(
  mutationId: number,
  atIndex: number,
): boolean {
  const entry = recordedStrokeEntries.get(mutationId);
  if (!entry || !deletedAquarelleStrokeIds.has(mutationId)) return false;
  clearAquarelleStrokeDeletion(mutationId);
  const clamped = Math.max(
    0,
    Math.min(payloadTimeline.length, Math.trunc(atIndex)),
  );
  if (!payloadTimeline.includes(entry)) payloadTimeline.splice(clamped, 0, entry);
  bumpAquarelleStrokesRevision();
  return true;
}

export function recordAquarelleStroke(
  mutationId: number,
  stroke: AquarelleStroke,
  keyId?: string | null,
): void {
  // The payload projection reads the id from the stroke itself, so the registry
  // entry must carry it — a stroke recorded without an id would fall out of
  // every `engine.mutationId` walk (stack position, capture, replay filters).
  const recorded = stroke.mutationId === mutationId ? stroke : { ...stroke, mutationId };
  // 261027: bind the stroke to the physical key it was painted on. A caller
  // with no known key records an UNANCHORED stroke (never a guessed identity).
  if (typeof keyId === 'string' && keyId.length > 0) {
    aquarelleStrokeKeyIds.set(mutationId, keyId);
  } else {
    aquarelleStrokeKeyIds.delete(mutationId);
  }
  recordedStrokes.set(mutationId, recorded);
  // Creation-order serial FIRST so the badge number can never reshuffle.
  aquarelleStrokeSerial(mutationId, recorded.playFrame ?? 0);
  // The record clock advances by the stroke's own tick span so the next Dry
  // lands after it on the host grid.
  const entry = toStudioStroke(recorded);
  // quick 261116-rp: advance by the stroke's REAL span (the last raw tick),
  // not its sample count — a sub-60 Hz trace has fewer samples than ticks.
  advanceRecordClock(Math.max(1, entry.ticks));
  recordedStrokeEntries.set(mutationId, entry);
  payloadTimeline.push(entry);
  bumpAquarelleStrokesRevision();
}

/**
 * 261027-k6j — the ONLY stroke→script write behind the Script switch. The
 * caller passes one peeked read per stroke so a stroke's pin decision and its
 * write decision can never disagree. The enabled flag is an argument (not a
 * hidden signal read) so the gate is unit-testable without mounting the Studio.
 */
export function recordAquarelleStrokeWhenEnabled(
  enabled: boolean,
  mutationId: number,
  stroke: AquarelleStroke,
  keyId?: string | null,
): boolean {
  if (!enabled) return false;
  recordAquarelleStroke(mutationId, stroke, keyId);
  return true;
}

/**
 * quick-261023-l35: seed the whole record state from a decoded snapshot.
 *
 * This is a SESSION SEED, not a capture: the timeline is replaced wholesale
 * (strokes, registry, deletion markers, serials), then every decoded event is
 * rebuilt into the exact live shapes the record path produces — the raw
 * `AquarelleStroke` from its engine payload plus `pts`, and its timeline entry
 * from the SAME `toStudioStroke` projection. The projected entry object is the
 * one pushed onto the timeline, so the `payloadTimeline.indexOf(entry)`
 * invariant used by translate/stack-step survives a restore.
 *
 * The record clock is advanced exactly as the recording session did: by each
 * stroke's tick span, and to every Dry event's absolute tick. Dry sinks are
 * left attached (they are live listeners, not content).
 *
 * Returns the highest restored `mutationId` (0 when none) so the caller can
 * reserve the engine's mutation clock past every restored identity.
 */
export function restoreAquarelleRecordTimeline(
  events: readonly AquarellePayloadEvent[],
  keyAnchors?: ReadonlyMap<number, string> | null,
): number {
  recordedStrokes.clear();
  recordedStrokeEntries.clear();
  deletedAquarelleStrokeIds.clear();
  aquarelleStrokeSerials.clear();
  aquarelleFrameSerialCounters.clear();
  aquarelleStrokeKeyIds.clear();
  payloadTimeline.length = 0;
  recordClockTick = 0;

  let maxMutationId = 0;
  for (const event of events) {
    if (isAquarelleDryEvent(event)) {
      payloadTimeline.push(event);
      recordClockTick = Math.max(recordClockTick, Math.max(0, Math.trunc(event.tick)));
      continue;
    }
    if (isAquarellePhotoEvent(event)) {
      // quick 261217-s2u: a restored photo placement stays verbatim, advances
      // the record clock to its tick and reserves its photoId.
      payloadTimeline.push(event);
      recordClockTick = Math.max(recordClockTick, Math.max(0, Math.trunc(event.tick)));
      nextPhotoId = Math.max(nextPhotoId, event.photoId + 1);
      continue;
    }
    const engine = event.engine as AquarelleStrokePayload;
    // 61-05: seed the vector path beside `playFrame`, so a reopened vector
    // stroke stays editable as a path. The key is written ONLY when the
    // payload carried it — a hand-painted stroke keeps its exact pre-vector
    // shape. A present-but-malformed anchor list is omitted here on purpose:
    // the refusal surfaces at path edit and export, never by dropping the
    // event or aborting the restore.
    const anchors =
      engine.anchors !== undefined ? normaliseAquarelleAnchors(engine.anchors) : undefined;
    // 61-30 (G-20): the curve mode rides the same conditional-spread law — a
    // stroke saved as spline must reopen as spline, or every later replay and
    // edit would silently fall back to Bézier.
    const curveMode =
      engine.curveMode !== undefined ? resolveAquarelleCurveMode(engine.curveMode) : undefined;
    // 62-UAT: the drawn-by-the-vector-pen marker rides the same conditional-
    // spread law, so a reopened drawn path still lists as "Vector".
    const vectorDrawn = engine.vectorDrawn === true ? true : undefined;
    // quick 261128-pfd: the relief-erosion marker rides the same law — a
    // reopened Shift-held dig stroke must still replay as the dig, not as paint.
    const smoothRelief = engine.smoothRelief === true ? true : undefined;
    // 2026-12-28 UAT round 4 + 2026-12-29 orb: the watercolor fluid-reveal
    // marker (the normal no-Cmd photo-print press; Cmd held is the plain print)
    // rides the same law — a reopened fluid stroke must replay with its wet
    // push, not as the plain print.
    const photoFluid = engine.photoFluid === true ? true : undefined;
    // quick-261115-oh9: the texture axis. Absent stays absent; a present id
    // rides the stroke so a reopen replays the footprint the user painted.
    const textureId = engine.textureId;
    // quick 261116-inu: the rotation rides the same conditional law, in
    // integer DEGREES — the AQTL body already divided its hundredths.
    const textureRotation = engine.textureRotation;
    // quick 261130-rvr: the visibility marker rides the same conditional law,
    // so a reopened hidden stroke stays hidden — and an unhidden one never
    // gains a stray key. The marker is render input only; the geometry,
    // seeds and colour below are untouched by it.
    const hidden = engine.hidden === true ? true : undefined;
    // quick 261203-h8x: the stroke-anchored tip marker rides the same
    // conditional law, so a reopened textured stroke replays the tip motif
    // and a plain stroke never gains the key. Render input only.
    const tipStrokeAnchored = engine.tipStrokeAnchored === true ? true : undefined;
    // quick 261213-tpo: the tip offset rides the same conditional law — a
    // reopened offset stroke replays its spacing, a plain stroke never gains
    // the key. Render input only.
    const tipOffset = engine.tipOffset;
    // pressure-size-rerender (2026-12-21): the per-stroke Pressure size rides
    // the same conditional law — a reopened Solid stroke replays the exact
    // footprint it was painted with.
    const solidPressureSize = engine.solidPressureSize;
    // 261229-fu7 / 261229-m9x: the Photo spray pair rides the same conditional
    // law — a reopened Photo spray stroke replays its bag and its per-tip
    // colours as fresh copies (all-or-nothing; a 3-field bag stays 3-field, a
    // 5-field bag keeps its jitter keys; a lift never carries the bag).
    const photoTips = engine.photoTips !== undefined && engine.tool !== 'lift' ? copyPhotoTips(engine.photoTips) : undefined;
    const tipColors = photoTips !== undefined && engine.tipColors !== undefined && engine.tipColors.length > 0 ? [...engine.tipColors] : undefined;
    // quick 261227-ikj: a reopened auto-color continuous stroke replays its
    // colour segments; absent stays absent.
    const colorStops = engine.colorStops !== undefined && engine.colorStops.length > 0 ? engine.colorStops.map((stop) => ({ i: stop.i, color: stop.color })) : undefined;
    const stroke: AquarelleStroke = {
      tool: engine.tool,
      color: engine.color,
      params: { ...engine.params },
      brushId: engine.brushId,
      points: event.pts.map((point) => ({
        x: point.x,
        y: point.y,
        p: point.p,
        tx: point.tx,
        ty: point.ty,
        tw: point.tw,
      })),
      // quick 261116-rp: a reopened stroke keeps its REAL raw-trace ticks. The
      // projection would otherwise regenerate the index law and flatten the
      // path again on every reopen.
      pointTicks: event.pts.map((point) => point.tick),
      toolOverrides: engine.toolOverrides ? { ...engine.toolOverrides } : undefined,
      mutationId: engine.mutationId,
      diffusionFrames: engine.diffusionFrames,
      timestamp: engine.timestamp,
      playFrame: engine.playFrame,
      ...(anchors !== undefined ? { anchors } : {}),
      ...(curveMode !== undefined ? { curveMode } : {}),
      ...(vectorDrawn !== undefined ? { vectorDrawn } : {}),
      ...(smoothRelief !== undefined ? { smoothRelief } : {}),
      ...(photoFluid !== undefined ? { photoFluid } : {}),
      ...(textureId !== undefined ? { textureId } : {}),
      ...(textureRotation !== undefined ? { textureRotation } : {}),
      ...(hidden !== undefined ? { hidden } : {}),
      ...(tipStrokeAnchored !== undefined ? { tipStrokeAnchored } : {}),
      ...(tipOffset !== undefined ? { tipOffset } : {}),
      ...(solidPressureSize !== undefined ? { solidPressureSize } : {}),
      ...(colorStops !== undefined ? { colorStops } : {}),
      ...(photoTips !== undefined ? { photoTips } : {}),
      ...(tipColors !== undefined ? { tipColors } : {}),
    };
    const entry = toStudioStroke(stroke);
    payloadTimeline.push(entry);
    const mutationId = engine.mutationId;
    if (mutationId !== undefined) {
      recordedStrokes.set(mutationId, stroke.mutationId === mutationId ? stroke : { ...stroke, mutationId });
      recordedStrokeEntries.set(mutationId, entry);
      aquarelleStrokeSerial(mutationId, entry.playFrame ?? 0);
      maxMutationId = Math.max(maxMutationId, mutationId);
    }
    advanceRecordClock(Math.max(1, entry.ticks));
  }
  // 261027: seed the key anchors for events that actually entered the session.
  // An anchor with no matching stroke is meaningless (Dry events, pruned
  // events) and must never be carried forward.
  if (keyAnchors) {
    for (const [mutationId, keyId] of keyAnchors) {
      if (!recordedStrokes.has(mutationId)) continue;
      if (typeof keyId !== 'string' || keyId.length === 0) continue;
      aquarelleStrokeKeyIds.set(mutationId, keyId);
    }
  }
  bumpAquarelleStrokesRevision();
  return maxMutationId;
}

/**
 * quick-261023-l35: clear the record state to empty (track switch / Studio
 * disposal). The record clock restarts at 0. The revision bumps once, and only
 * when something was actually cleared — a reset on an already-empty store is a
 * no-op (efx-preact-reactivity rule 3). Dry sinks stay attached.
 */
export interface AquarelleRecordRemapResult {
  /** Recorded strokes whose playFrame anchor changed. */
  moved: number;
  /** Recorded strokes whose key disappeared (or whose frame is unowned). */
  dropped: number;
}

/**
 * quick-261024-m20: move the whole watercolor record state onto the next
 * physical key layout by KEY IDENTITY (key-spacing-script-loss). Force-spacing
 * rewrites appFrames but keeps key IDs, so every recorded stroke, its projected
 * timeline entry and its playFrame anchors move with the surviving key.
 *
 * SESSION-ONLY: a key that disappeared drops its entries from this store; the
 * snapshot controller's retained union keeps them in the authoritative file
 * (no purge is called here and no file is written).
 *
 * Objects are REPLACED, never mutated in place: an aquarelle script snapshot
 * holds the live references, so the pre-remap side must stay intact for undo.
 * The same projected-entry object serves both the registry and the timeline
 * (`payloadTimeline.indexOf(entry)` survives). Dry events carry no frame anchor
 * (D-15) and are pushed through verbatim, preserving identity and order.
 *
 * Returns null for a malformed layout (duplicate keyId or appFrame on either
 * side) without mutating anything. A no-op layout mutates nothing and does not
 * bump the revision; an effective remap bumps it exactly once.
 */
export function remapAquarelleScriptsForRecords(
  before: readonly KeyIdentityFrameRecord[],
  after: readonly KeyIdentityFrameRecord[],
): AquarelleRecordRemapResult | null {
  const frameRemap = buildKeyIdentityFrameMap(before, after);
  if (frameRemap === null) return null;

  const nextStrokes = new Map<number, AquarelleStroke>();
  const nextEntries = new Map<number, ReturnType<typeof toStudioStroke>>();
  const droppedIds = new Set<number>();
  let moved = 0;
  let dropped = 0;
  let entryReplaced = 0;

  for (const [mutationId, stroke] of recordedStrokes) {
    const anchor = stroke.playFrame ?? 0;
    const nextFrame = frameRemap.get(anchor);
    if (nextFrame === undefined) {
      dropped += 1;
      droppedIds.add(mutationId);
      continue;
    }
    if (nextFrame !== anchor) {
      moved += 1;
      nextStrokes.set(mutationId, { ...stroke, playFrame: nextFrame });
    } else {
      nextStrokes.set(mutationId, stroke);
    }
    const entry = recordedStrokeEntries.get(mutationId);
    if (!entry) continue;
    if ((entry.playFrame ?? 0) === nextFrame) {
      nextEntries.set(mutationId, entry);
      continue;
    }
    entryReplaced += 1;
    nextEntries.set(mutationId, {
      ...entry,
      playFrame: nextFrame,
      engine: { ...entry.engine, playFrame: nextFrame },
    });
  }

  const nextTimeline: AquarellePayloadEvent[] = [];
  let timelineChanged = false;
  for (const event of payloadTimeline) {
    if (isAquarelleDryEvent(event)) {
      nextTimeline.push(event);
      continue;
    }
    if (isAquarellePhotoEvent(event)) {
      // quick 261217-s2u: a photo placement follows its frame's key identity;
      // an unmapped frame drops it, a moved frame carries a copied transform.
      const nextFrame = frameRemap.get(event.playFrame);
      if (nextFrame === undefined) {
        timelineChanged = true;
        continue;
      }
      if (nextFrame === event.playFrame) {
        nextTimeline.push(event);
        continue;
      }
      timelineChanged = true;
      nextTimeline.push({
        ...event,
        playFrame: nextFrame,
        transform: { ...event.transform },
      });
      continue;
    }
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    if (mutationId !== undefined) {
      if (droppedIds.has(mutationId)) {
        timelineChanged = true;
        continue;
      }
      const entry = nextEntries.get(mutationId);
      if (!entry) {
        // An identity with no projected entry cannot stay in lockstep.
        timelineChanged = true;
        continue;
      }
      if (entry !== event) timelineChanged = true;
      nextTimeline.push(entry);
      continue;
    }
    // A timeline-only stroke (no identity) follows its own anchor or leaves.
    const anchor = event.playFrame ?? 0;
    const nextFrame = frameRemap.get(anchor);
    if (nextFrame === undefined) {
      timelineChanged = true;
      continue;
    }
    if (nextFrame === anchor) {
      nextTimeline.push(event);
      continue;
    }
    timelineChanged = true;
    nextTimeline.push({
      ...event,
      playFrame: nextFrame,
      engine: { ...event.engine, playFrame: nextFrame },
    });
  }

  const nextCounters = new Map<number, number>();
  for (const [frame, serial] of aquarelleFrameSerialCounters) {
    const nextFrame = frameRemap.get(frame);
    if (nextFrame === undefined) continue;
    nextCounters.set(nextFrame, serial);
  }
  const countersUnchanged = nextCounters.size === aquarelleFrameSerialCounters.size
    && [...nextCounters].every(
      ([frame, serial]) => aquarelleFrameSerialCounters.get(frame) === serial,
    );
  const timelineUnchanged = !timelineChanged
    && nextTimeline.length === payloadTimeline.length
    && nextTimeline.every((event, index) => event === payloadTimeline[index]);

  if (
    moved === 0
    && dropped === 0
    && entryReplaced === 0
    && timelineUnchanged
    && countersUnchanged
  ) {
    return { moved, dropped };
  }

  recordedStrokes.clear();
  for (const [mutationId, stroke] of nextStrokes) recordedStrokes.set(mutationId, stroke);
  recordedStrokeEntries.clear();
  for (const [mutationId, entry] of nextEntries) recordedStrokeEntries.set(mutationId, entry);
  for (const mutationId of droppedIds) {
    deletedAquarelleStrokeIds.delete(mutationId);
    aquarelleStrokeSerials.delete(mutationId);
    // The key vanished: its stroke identity (and anchor) leave the session.
    aquarelleStrokeKeyIds.delete(mutationId);
  }
  aquarelleFrameSerialCounters.clear();
  for (const [frame, serial] of nextCounters) aquarelleFrameSerialCounters.set(frame, serial);
  payloadTimeline.length = 0;
  for (const event of nextTimeline) payloadTimeline.push(event);
  bumpAquarelleStrokesRevision();
  return { moved, dropped };
}

export function resetAquarelleRecordState(): void {
  const hadContent =
    payloadTimeline.length > 0 ||
    recordedStrokes.size > 0 ||
    recordedStrokeEntries.size > 0 ||
    deletedAquarelleStrokeIds.size > 0 ||
    aquarelleStrokeKeyIds.size > 0 ||
    recordClockTick !== 0;
  recordedStrokes.clear();
  recordedStrokeEntries.clear();
  deletedAquarelleStrokeIds.clear();
  aquarelleStrokeSerials.clear();
  aquarelleFrameSerialCounters.clear();
  aquarelleStrokeKeyIds.clear();
  // quick 261212-p1x: a session reset drops any pending clone — the next
  // stroke re-rolls from the new session's registry.
  pendingStrokeCloneId = null;
  payloadTimeline.length = 0;
  recordClockTick = 0;
  if (hadContent) bumpAquarelleStrokesRevision();
}

/**
 * Play-vs-paint fidelity: replace the launch cuisson heuristic with the
 * engine's MEASURED awake window (ticks the live sheet actually diffused
 * after the stroke ended). Replays then cook each stroke for as long as the
 * real paint did instead of stopping at 2.75 s — the under-bloomed look.
 */
export function setAquarelleStrokeDiffusionFrames(
  mutationId: number,
  frames: number,
): void {
  const stroke = recordedStrokes.get(mutationId);
  if (!stroke) return;
  const capped = Math.max(0, Math.min(DIFFUSION_CAP, Math.trunc(frames)));
  stroke.diffusionFrames = capped;
  const entry = recordedStrokeEntries.get(mutationId);
  if (entry) {
    entry.cuisson = capped;
    (entry.engine as AquarelleStrokePayload).diffusionFrames = capped;
  }
}

export function getRecordedAquarelleStroke(
  mutationId: number,
): AquarelleStroke | undefined {
  return recordedStrokes.get(mutationId);
}

/** Params-only view of a recorded stroke (PlayScript fallback seam). */
export function getRecordedAquarellePayload(
  mutationId: number,
): AquarelleStrokePayload | undefined {
  const stroke = recordedStrokes.get(mutationId);
  if (!stroke) return undefined;
  // 261229-fu7 / 261229-m9x: the Photo spray pair — fresh bag + fresh colours,
  // all-or-nothing, absent stays absent; a 3-field bag stays 3-field and a
  // 5-field bag keeps its jitter keys.
  const photoTips = stroke.photoTips !== undefined && stroke.tool !== 'lift' ? copyPhotoTips(stroke.photoTips) : undefined;
  const tipColors = photoTips !== undefined && stroke.tipColors !== undefined && stroke.tipColors.length > 0 ? [...stroke.tipColors] : undefined;
  return {
    tool: stroke.tool,
    color: stroke.color,
    params: { ...stroke.params },
    brushId: stroke.brushId,
    toolOverrides: stroke.toolOverrides ? { ...stroke.toolOverrides } : undefined,
    // quick-261115-oh9: conditional — a stroke recorded without a texture
    // keeps its exact pre-texture key set.
    ...(stroke.textureId !== undefined ? { textureId: stroke.textureId } : {}),
    ...(stroke.textureRotation !== undefined
      ? { textureRotation: stroke.textureRotation }
      : {}),
    // quick 261203-h8x: the PlayScript fallback seam carries the recorded tip
    // marker beside the texture, so a bake replays the motif the user painted.
    ...(stroke.tipStrokeAnchored === true ? { tipStrokeAnchored: true as const } : {}),
    // quick 261213-tpo: the fallback seam carries the recorded offset too, so
    // a bake replays the spacing the user painted.
    ...(stroke.tipOffset !== undefined ? { tipOffset: stroke.tipOffset } : {}),
    // pressure-size-rerender (2026-12-21): the fallback seam carries the
    // recorded Pressure size too, so a bake replays the footprint the user
    // painted.
    ...(stroke.solidPressureSize !== undefined
      ? { solidPressureSize: stroke.solidPressureSize }
      : {}),
    // quick 261227-ikj: a stop-free stroke gains no key; a stopped stroke
    // carries a fresh copy.
    ...(stroke.colorStops !== undefined && stroke.colorStops.length > 0
      ? { colorStops: stroke.colorStops.map((stop) => ({ i: stop.i, color: stop.color })) }
      : {}),
    // 261229-fu7: same conditional law for the Photo tips pair.
    ...(photoTips !== undefined ? { photoTips } : {}),
    ...(tipColors !== undefined ? { tipColors } : {}),
    mutationId: stroke.mutationId,
    diffusionFrames: stroke.diffusionFrames,
    timestamp: stroke.timestamp,
    playFrame: stroke.playFrame,
  };
}

export type AquarelleDrySink = (event: AquarelleDryEvent) => void;
const drySinks = new Set<AquarelleDrySink>();

export function onAquarelleDry(sink: AquarelleDrySink): () => void {
  drySinks.add(sink);
  return () => {
    drySinks.delete(sink);
  };
}

/**
 * Studio record clock (DATA-03 / D-15). One monotonic integer host-grid
 * tick cursor for the whole recording session: every recorded stroke
 * advances it by its own tick span, so a Dry lands at the position the
 * user actually pressed it — never a hardcoded 0.
 *
 * This is the "Studio record clock" 56-07 deferred: it owns the Dry
 * `tick`, and `recordedOrder` stays Date.now() for the (tick,
 * recordedOrder) tiebreak until the clock owns that too.
 */
let recordClockTick = 0;

/** Current host-grid tick of the Studio record clock. */
export function aquarelleRecordClock(): number {
  return recordClockTick;
}

/** Advance the record clock by one recorded stroke's tick span. */
function advanceRecordClock(ticks: number): void {
  recordClockTick += Math.max(0, Math.trunc(ticks));
}

/**
 * The ONE payload timeline (D-16): strokes and Dry events interleaved in
 * recording order. Replay walks this list and re-applies every Dry
 * between strokes (AQUA-06) — no second events array, no flag on the
 * next stroke.
 */
const payloadTimeline: AquarellePayloadEvent[] = [];

/** quick 261217-s2u (D-01, D-05): module-monotonic photo identity. */
let nextPhotoId = 1;

/** Recorded Dry events on the payload timeline, in recording order. */
export function getRecordedAquarelleDryEvents(): readonly AquarelleDryEvent[] {
  return payloadTimeline.filter(
    (event): event is AquarelleDryEvent => isAquarelleDryEvent(event),
  );
}

/** Input for one recorded photo placement (D-04). */
export interface AquarellePhotoPlacementInput {
  playFrame: number
  keyId: string
  sourceRef: string
  transform: AquarellePhotoTransform
  opacity: number
  projectWidth: number
  blendMode: AquarellePhotoBlendMode
  /** Per-placement relief depth, 0..1, 1 = 100%, 0 = exact neutral (phase 67 D-01). */
  reliefDepth: number
  /** 67-UAT-2 colour grade — hue rotation in degrees, −180..180 (0 = neutral). */
  hue: number
  /** 67-UAT-2 colour grade — saturation −1..1 (0 = neutral). */
  saturation: number
  /** 67-UAT-2 colour grade — contrast −1..1 (0 = neutral). */
  contrast: number
  /** 67-UAT-2 colour grade — exposure in stops, −2..2 (0 = neutral). */
  exposure: number
}

/**
 * quick 261217-s2u (D-01 / D-04): record one photo placement on the ONE
 * payload timeline. The event joins existing strokes by tick order (append,
 * no purge — D-02) and bumps the strokes revision once.
 */
export function recordAquarellePhotoPlacement(
  input: AquarellePhotoPlacementInput,
): AquarellePhotoEvent {
  const tick = Math.max(0, Math.trunc(aquarelleRecordClock()));
  const recordedOrder = Date.now();
  const event = createPhotoEvent({
    tick,
    recordedOrder,
    photoId: nextPhotoId,
    playFrame: input.playFrame,
    keyId: input.keyId,
    sourceRef: input.sourceRef,
    transform: input.transform,
    opacity: input.opacity,
    projectWidth: input.projectWidth,
    blendMode: input.blendMode,
    reliefDepth: input.reliefDepth,
    hue: input.hue,
    saturation: input.saturation,
    contrast: input.contrast,
    exposure: input.exposure,
  });
  nextPhotoId += 1;
  payloadTimeline.push(event);
  bumpAquarelleStrokesRevision();
  return event;
}

/** Recorded photo placements on the payload timeline, in recording order. */
export function getRecordedAquarellePhotoEvents(): readonly AquarellePhotoEvent[] {
  return payloadTimeline.filter(
    (event): event is AquarellePhotoEvent => isAquarellePhotoEvent(event),
  );
}

/** Photo placements anchored to one timeline frame, in timeline order. */
export function getAquarellePhotoEventsForFrame(
  playFrame: number,
): readonly AquarellePhotoEvent[] {
  return payloadTimeline.filter(
    (event): event is AquarellePhotoEvent =>
      isAquarellePhotoEvent(event) && event.playFrame === playFrame,
  );
}

/**
 * quick 261228-fmr — the recorded photo placements PRECEDING one payload
 * event, in payload order. Cumulative, never frame-anchored: a placement
 * recorded on any frame stays in effect for every later stroke until the next
 * placement supersedes it, and a placement recorded after the event is
 * excluded. No argument returns every recorded placement. `indexOf` works
 * because `getAquarelleEventsForFrame` returns the same payloadTimeline entry
 * objects. (`getAquarellePhotoEventsForFrame` stays for the peek overlay /
 * Apply path.)
 */
export function getAquarellePhotoEventsBefore(
  event?: AquarellePayloadEvent,
): readonly AquarellePhotoEvent[] {
  if (event === undefined) return getRecordedAquarellePhotoEvents();
  const index = payloadTimeline.indexOf(event);
  if (index <= 0) return [];
  return payloadTimeline.slice(0, index).filter(isAquarellePhotoEvent);
}

/**
 * quick 261228-fmr — the frame's recorded photo-print strokes, in payload
 * order. The frame's script gate for the live photo-base sync: Dry, photo and
 * non-photoPrint strokes are excluded. Cumulative payload-order selector, not
 * frame-anchored (its placements come from `getAquarellePhotoEventsBefore` of
 * the frame's last photoPrint stroke).
 */
export function getAquarellePhotoPrintStrokesForFrame(
  playFrame: number,
): readonly AquarellePayloadEvent[] {
  return getAquarelleEventsForFrame(playFrame).filter(
    (event) =>
      !isAquarelleDryEvent(event) &&
      !isAquarellePhotoEvent(event) &&
      (event.engine as AquarelleStrokePayload).tool === 'photoPrint',
  );
}

/**
 * Remove one photo placement by identity (undoable). Returns the removed
 * event and its timeline index, or null when no such placement exists.
 */
export function removeAquarellePhotoPlacement(
  photoId: number,
): { event: AquarellePhotoEvent; index: number } | null {
  const index = payloadTimeline.findIndex(
    (event) => isAquarellePhotoEvent(event) && event.photoId === photoId,
  );
  if (index < 0) return null;
  const event = payloadTimeline[index] as AquarellePhotoEvent;
  payloadTimeline.splice(index, 1);
  bumpAquarelleStrokesRevision();
  return { event, index };
}

/**
 * Reinsert a removed photo placement at its recorded index. Returns false when
 * a placement with the same photoId is already present (already restored).
 */
export function restoreAquarellePhotoPlacement(removed: {
  event: AquarellePhotoEvent
  index: number
}): boolean {
  const already = payloadTimeline.some(
    (event) => isAquarellePhotoEvent(event) && event.photoId === removed.event.photoId,
  );
  if (already) return false;
  const at = Math.max(0, Math.min(payloadTimeline.length, Math.trunc(removed.index)));
  payloadTimeline.splice(at, 0, removed.event);
  bumpAquarelleStrokesRevision();
  return true;
}

/**
 * The whole recorded payload timeline in recording order (D-16 one
 * union) — replay reads this so it can re-apply every Dry between
 * strokes exactly where the user fired it (AQUA-06).
 */
export function getRecordedAquarellePayloadTimeline(): readonly AquarellePayloadEvent[] {
  return payloadTimeline;
}

/**
 * The replay list for ONE edit frame (261022-pim): the frame's recorded
 * strokes in recording order plus every Dry event. Dry is a sheet action
 * with no frame anchor (D-15), so it stays global — the same shape the
 * engine-capture path produced. Deleted strokes are already spliced out of
 * the timeline; the marker is honored too so a stale read can never
 * resurrect one.
 *
 * This is the delete/replay source of truth: the live engine's guide
 * strokes may be gone after an Apply refresh, but the recorded timeline is
 * the script.
 */
export function getAquarelleEventsForFrame(
  playFrame: number,
): readonly AquarellePayloadEvent[] {
  return payloadTimeline.filter((event) => {
    if (isAquarelleDryEvent(event)) return true;
    if (isAquarellePhotoEvent(event)) return event.playFrame === playFrame;
    if (event.playFrame !== playFrame) return false;
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    return mutationId === undefined || !deletedAquarelleStrokeIds.has(mutationId);
  });
}

/**
 * quick 261130-rvr: the render-visibility predicate. Dry is a sheet action
 * (D-15) and always renders; a stroke renders unless its engine block
 * carries the `hidden: true` marker minted by
 * `updateAquarelleStrokesHiddenInScript` above.
 *
 * This predicate DEFINES "renders" — it is NOT a composition filter. The
 * duplicate-marker debug (dup-hidden-marker-divergence) proved every consumer
 * that filtered a script with it re-timed the stateful replay (the window
 * table derives from the event list alone): the clipboard apply seam, the
 * offscreen bake and the reveal tail now keep every event at its recorded
 * slot, and the live seed (getAquarelleSeedEvents) likewise keeps the full
 * performance so the sheet-cache digest (aquarelleSheetSignature, which
 * hashes the marker itself) separates hide from delete. The hidden stroke's
 * contribution is suppressed at the engine adapter's feed seam instead — it
 * spends its ticks, it never wets the paper. Record, listing, truth and copy
 * paths keep the FULL timeline so a hidden stroke stays selectable, undoable
 * and reapplicable. Read-only.
 */
export function isAquarelleEventRenderVisible(event: AquarellePayloadEvent): boolean {
  if (isAquarelleDryEvent(event)) return true;
  if (isAquarellePhotoEvent(event)) return true;
  // Total by design: the bake/diagnostic suites feed bare stroke stubs with no
  // engine block (the payload type guarantees one, the fixtures cast), and a
  // stub with no engine carries no marker — it renders rather than crashing
  // the render seam (fail-open is safe here: no paint is ever dropped).
  return (event as { engine?: AquarelleStrokePayload }).engine?.hidden !== true;
}

/**
 * quick-261025-awl (D-01): true when the frame holds at least one recorded,
 * non-deleted aquarelle stroke. Dry is a global sheet action (D-15) and never
 * owns a frame; the tombstone marker keeps a stale read from resurrecting a
 * deleted stroke. Read-only — never bumps the revision.
 */
export function hasAquarelleScriptForFrame(playFrame: number): boolean {
  return payloadTimeline.some((event) => {
    if (isAquarelleDryEvent(event)) return false;
    if (isAquarellePhotoEvent(event)) return event.playFrame === playFrame;
    if (event.playFrame !== playFrame) return false;
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    return mutationId === undefined || !deletedAquarelleStrokeIds.has(mutationId);
  });
}

/**
 * 66-08 (WR-01): key-aware script presence. True when the frame holds a
 * non-Dry, non-deleted aquarelle stroke that belongs to `keyId` — an event
 * anchored (aquarelleStrokeKeyIds) to `keyId`, or an unanchored legacy event
 * (and any mutationId-less event) that belongs to whichever real key occupies
 * the frame. A stroke anchored to another key never owns this key's cell.
 * Dry/deleted semantics mirror hasAquarelleScriptForFrame exactly. Read-only —
 * never bumps the revision.
 */
export function hasAquarelleScriptForKey(playFrame: number, keyId: string): boolean {
  if (typeof keyId !== 'string' || keyId.length === 0) return false;
  return payloadTimeline.some((event) => {
    if (isAquarelleDryEvent(event)) return false;
    if (isAquarellePhotoEvent(event)) {
      return event.playFrame === playFrame && event.keyId === keyId;
    }
    if (event.playFrame !== playFrame) return false;
    const mutationId = (event.engine as AquarelleStrokePayload).mutationId;
    if (mutationId === undefined) return true;
    if (deletedAquarelleStrokeIds.has(mutationId)) return false;
    const anchor = aquarelleStrokeKeyIds.get(mutationId);
    return anchor === undefined || anchor === keyId;
  });
}

/**
 * 261028-k03f: true when the frame's script can actually PAINT it — at least
 * one recorded, non-deleted stroke whose tool is not `lift`. A lift-only
 * timeline carries an erase but no source paint, so its bake is a blank
 * sheet; treating such a frame as script-authoritative made the next bake
 * publish that blank over real raster pixels (UAT: the paint cache was wiped
 * one second after a raster Lift). Only this helper may gate script ownership
 * of a Lift — `hasAquarelleScriptForFrame` still means "has any script" for
 * the UI and capture surfaces.
 */
export function hasAquarellePaintScriptForFrame(playFrame: number): boolean {
  return payloadTimeline.some((event) => {
    if (isAquarelleDryEvent(event)) return false;
    if (isAquarellePhotoEvent(event)) return event.playFrame === playFrame;
    if (event.playFrame !== playFrame) return false;
    const payload = event.engine as AquarelleStrokePayload;
    if (payload.mutationId !== undefined && deletedAquarelleStrokeIds.has(payload.mutationId)) {
      return false;
    }
    return payload.tool !== 'lift';
  });
}

/**
 * Fire a recorded Dry event (D-15) onto the record path.
 * `tick` is the host-grid tick from the Studio record clock;
 * recordedOrder is the shared ordering key (Date.now() until the
 * Studio record clock owns it too).
 *
 * Both halves of the one event leave here: the sinks reach the live
 * vendor engine (force-dry) and the event is appended to the payload
 * timeline so replay re-applies it (AQUA-06).
 */
export function emitAquarelleDry(tick: number = aquarelleRecordClock()): AquarelleDryEvent {
  const event = createDryEvent(Math.max(0, Math.trunc(tick)), Date.now());
  payloadTimeline.push(event);
  for (const sink of drySinks) sink(event);
  return event;
}
