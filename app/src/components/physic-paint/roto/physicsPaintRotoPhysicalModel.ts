/**
 * Canonical physical Roto model — stable key identity plus direct physical frame.
 *
 * This module is intentionally INACTIVE after Plan 01. It defines the closed
 * physical identity, real-key payload, generated-cell, canonical
 * interpolation, separate Script Motion, aggregate durable successor state,
 * ID creation, and (in Task 2) fail-closed validation interfaces that later
 * plans adopt directly. The current shared live timing contract in
 * `physicPaint.ts`, `rotoSourceDisplayModel.ts`, and related modules remains
 * the sole active production timing authority until owning consumer plans
 * (36.14-02 through 36.14-10) perform coherent cutovers; destructive
 * shared-contract removal is owned by Plan 11 after its production
 * reachability audit proves zero live consumers.
 *
 * Locked decisions honored:
 * - D-01: every durable real Roto key has one stable `keyId` and one physical
 *   `appFrame`. Source, stored, displayed, selected, cached, reopened,
 *   previewed, and exported position are the same coordinate; every
 *   key-owned payload moves with the identity.
 * - D-02: automatic interpolation persists `enabled` plus canonical render
 *   `mode` and derives exactly `max(0, rightFrame - leftFrame - 1)` interior
 *   frames at runtime. Generated cells are runtime-only derived values and
 *   never durable records.
 * - D-04: Script Motion `deformation` and `position` are a separate sibling
 *   Script Motion settings contract, never members of interpolation timing
 *   state.
 * - D-03/D-11/D-12: this plan introduces no adapter, alias, fallback,
 *   dual-write, synchronization path, or alternate publication route. It
 *   changes no regression file and invokes neither Vitest nor an application
 *   server.
 *
 * This module is dependency-light: it imports a type from the existing
 * rendered-frame contract for payload composition, the canonical encoder, and
 * the package format contract (`lib/efxPaintPackage.ts`, which imports nothing
 * itself, so no cycle exists). It does not import the current source/display
 * model, store, persistence, bridge, project schema, Studio, or any Script
 * controller.
 */

import type {
  PhysicPaintRenderedFrame,
  PhysicPaintRotoBackgroundMetadata,
} from '../../../types/physicPaint';
import {
  base64ToWebpBytes,
  buildFrameBytesToken,
  isWebpBytes,
} from '../../../lib/webpBytes';
import {
  encodeCanonicalNumber,
  encodeCanonicalOptionalNumber,
  encodeCanonicalString,
  hashCanonicalPhysicalValue,
  validatedBoolean,
} from '../../../efx-paint/document/efxPaintCanonicalEncoder';
import { isGrainScaleValue, isPaperEmbossValue } from '../../../efx-paint/document/efxPaintDocument';
import {
  parseFrameMediaReference,
  type FrameMediaReference,
} from '../../../lib/efxPaintPackage';
import {
  PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
  parsePhysicPaintRotoRailMotions,
  type PhysicPaintRotoRailMotionRecord,
} from './railMotionModel';

/**
 * Stable durable real-key identity.
 *
 * - `keyId`: stable unique identifier allocated only at an explicit new
 *   real-key creation seam via {@link createPhysicPaintRotoKeyId}. Once
 *   created, the ID remains attached to its durable real-key payload across
 *   physical moves, cache publication, save/reopen, rollback, Undo, and Redo.
 * - `appFrame`: direct nonnegative integer physical frame. There is no
 *   source/display projection; this single coordinate is the sole authority.
 *
 * Both fields are required and bounded; validators reject unknown,
 * partial, malformed, duplicate, or out-of-range identity.
 */
export interface PhysicPaintRotoKeyIdentity {
  readonly keyId: string;
  readonly appFrame: number;
}

/**
 * Allowlisted immutable rendered payload composed from the existing
 * rendered-frame contract.
 *
 * The payload is intentionally a strict subset of {@link PhysicPaintRenderedFrame}:
 * it carries the rendered PNG data and its frame index/dimensions only. It
 * omits `source` (the record discriminator owns "real-key") and
 * `nearestRealKeyFrame` (a generated-cell concept). This keeps a generated
 * descriptor from satisfying a real-key record and prevents old timing
 * metadata from surviving inside the durable payload.
 *
 * All fields are readonly; validators reconstruct a fresh immutable record
 * rather than passing through caller-owned data.
 */
export interface PhysicPaintRotoRealKeyPayload {
  /** Generated sequence-local frame index; 0 for still real-key applies. */
  readonly frameIndex: number;
  /** Direct editor timeline frame that receives this rendered output. */
  readonly appFrame: number;
  /**
   * Rendered WebP-lossless output only (compact bytes, D-05/D-18). Editable
   * stroke/engine state is never transported here.
   *
   * 52.2-02 (D-07): a payload carries EXACTLY ONE raster carrier. A runtime
   * (pre-save) record carries `bytes`; a persisted record carries `media`
   * instead, so no image payload is ever written to a package.
   */
  readonly bytes?: Uint8Array;
  /**
   * Package-relative `frames/<layerId>/<keyId>.webp` reference plus its
   * SHA-256 (52.2 D-02/D-07). Present on a persisted record; a runtime record
   * carries `bytes` instead.
   */
  readonly media?: FrameMediaReference;
  readonly width?: number;
  readonly height?: number;
}

/**
 * Durable real-key record: stable identity plus an explicit real-key
 * discriminator and an allowlisted immutable rendered payload.
 *
 * The `kind: 'real-key'` discriminator keeps this structurally distinct from
 * {@link PhysicPaintRotoGeneratedCell}; a generated descriptor cannot
 * satisfy the real-key record interface. Payload follows identity: when a
 * real key moves, its `keyId` is preserved and only `appFrame` changes.
 */
export interface PhysicPaintRotoRealKeyRecord extends PhysicPaintRotoKeyIdentity {
  readonly kind: 'real-key';
  readonly payload: PhysicPaintRotoRealKeyPayload;
}

/**
 * Runtime-only generated interpolation cell.
 *
 * Generated cells carry only runtime derivation metadata: direct
 * `appFrame`, plus the stable key IDs of the adjacent real keys that bound
 * the strict interior gap. They carry no durable payload, no `keyId`, and
 * cannot satisfy the real-key record interface.
 *
 * Per D-02, generated cells are derived exactly as
 * `max(0, rightFrame - leftFrame - 1)` interiors between adjacent ordered
 * real keys. None exist before the first or after the last real key. They
 * are excluded from durable serialization, bridge mapping authority,
 * history identity sets, persisted metadata, and cache ownership.
 */
export interface PhysicPaintRotoGeneratedCell {
  readonly kind: 'generated-interpolation';
  readonly appFrame: number;
  readonly leftKeyId: string;
  readonly rightKeyId: string;
}

/**
 * Identity/revision-aware runtime render source shared by Studio, preview, and
 * export.
 *
 * Phase 43 (D-26/D-27): linked Loop Clip occurrences resolve through the SAME
 * 'real' variant as their source key — `keyId` is the source keyId and the
 * cache revision is source-scoped through
 * {@link buildRotoRealCacheRevision}(contentRevision, sourceKeyId), so one
 * source cache entry serves every occurrence and one source edit invalidates
 * them all. A frame inside an unresolvable loop range surfaces the
 * 'loop-placeholder' variant (43-09, D-28) carrying the full 43-02 typed
 * 'linked-unresolved' contract payload (loopId, placementStart, source keyIds,
 * missing source keyIds) — enough for the capsule error state, the
 * destination-frame placeholder, the missing-source tooltip, the export
 * preflight, and the repair/relink actions. It carries no rendered payload and
 * is NEVER Paint content: preview renders it as a marked placeholder frame,
 * export blocks the range before the first frame renders, and renderable-only
 * consumers narrow it away via {@link PhysicPaintRotoPhysicalRenderableSource}.
 */
export type PhysicPaintRotoPhysicalRenderSource =
  | {
      readonly kind: 'real';
      readonly layerId: string;
      readonly appFrame: number;
      readonly keyId: string;
      readonly contentRevision: string;
      readonly cacheRevision: string;
      readonly renderedFrame: PhysicPaintRotoRealKeyPayload;
    }
  | {
      readonly kind: 'generated';
      readonly layerId: string;
      readonly appFrame: number;
      readonly leftKeyId: string;
      readonly rightKeyId: string;
      readonly interpolationMode: PhysicPaintRotoInterpolationMode;
      /** Present only for a generated frame projected from a linked source cycle. */
      readonly sourceCycleId?: string;
      /** Present only for a generated frame projected from a linked source cycle. */
      readonly cycleOffset?: number;
      readonly contentRevision: string;
      readonly cacheRevision: string;
      readonly renderedFrame: PhysicPaintRotoRealKeyPayload;
    }
  | {
      readonly kind: 'loop-placeholder';
      readonly layerId: string;
      readonly appFrame: number;
      readonly loopId: string;
      readonly placementStart: number;
      readonly sourceKeyIds: readonly string[];
      readonly missingSourceKeyIds: readonly string[];
    };

/** The renderable subset of {@link PhysicPaintRotoPhysicalRenderSource} (carries a payload). */
export type PhysicPaintRotoPhysicalRenderableSource = Exclude<
  PhysicPaintRotoPhysicalRenderSource,
  { readonly kind: 'loop-placeholder' }
>;

/** Canonical render behavior for runtime-derived interpolation cells. */
export type PhysicPaintRotoInterpolationMode = 'duplicate' | 'blend';

/**
 * Canonical physical interpolation state.
 *
 * Interiors are runtime-derived from adjacent physical real keys. The durable
 * state controls whether those interiors exist and how they render; it carries
 * no count, Motion values, or spacing override. Changing either field cannot
 * move real keys.
 */
export interface PhysicPaintRotoInterpolationState {
  readonly enabled: boolean;
  readonly mode: PhysicPaintRotoInterpolationMode;
}

/**
 * Separate Script Motion settings contract.
 *
 * Per D-04, Script Motion `deformation` and `position` are sibling
 * bounded integer percentages (0-100). They are NOT members of
 * {@link PhysicPaintRotoInterpolationState}; they move into this separate
 * contract so the physical interpolation contract can collapse to
 * focused on render behavior without losing the approved held-pose behavior.
 */
export interface PhysicPaintRotoScriptMotionSettings {
  readonly deformation: number;
  readonly position: number;
  /**
   * 261030-ey9: bounded integer percentages 0-100 (absent reads as 0). They
   * join the canonical fingerprint ONLY when nonzero, so every pre-existing
   * record and both golden fixtures keep their exact revision.
   */
  readonly rotation?: number;
  readonly scale?: number;
}

/**
 * Aggregate durable successor schema: real-key records, canonical
 * interpolation, and separate Script Motion.
 *
 * There is no generated-cell member (generated cells are runtime-derived
 * only) and no source/display member. This is the closed shape that owning
 * consumer plans (36.14-03 through 36.14-10) adopt directly for store,
 * persistence, hydration, selection, session, Studio, and Script consumer
 * reconstruction.
 */
export interface PhysicPaintRotoPhysicalState {
  readonly realKeyRecords: readonly PhysicPaintRotoRealKeyRecord[];
  readonly interpolation: PhysicPaintRotoInterpolationState;
  readonly scriptMotion: PhysicPaintRotoScriptMotionSettings;
}

/**
 * Durable linked Loop Clip record (Phase 43, D-29/D-30/D-31).
 *
 * - `loopId`: stable Loop Clip identity, allocated like a keyId at an
 *   explicit creation seam.
 * - `placementStart`: first frame of THIS Loop Clip's presentation on the
 *   destination timeline — the first source-cycle key frame for an original
 *   loop, the chosen destination frame for a duplicated loop. Placement and
 *   physical source location are two independent persisted identities; the
 *   source location is derived separately from `sourceKeyIds`. Parsers never
 *   derive or validate placement from source key frames.
 * - `sourceKeyIds`: ordered stable source-cycle keyId references; the
 *   collection length IS the cycle length. Dangling references are legal at
 *   parse time and are preserved verbatim (D-31) — never dropped, normalized,
 *   or rewritten at load.
 * - `repeat`: finite positive integer or the explicit `'infinity'` state.
 * - `mode`: source-cycle provenance for presentation (`'progressive'` or
 *   `'static'`).
 * - `scriptId` / `motion` / `overrideColor` (43-06, optional): source-cycle
 *   provenance required by the approved UI (D-29) — the S3 source-edit prefill
 *   reloads the script snapshot and restores the Motion/color options, and the
 *   S4 Link/Create matching compares them (D-05). All-or-nothing: when any
 *   provenance key is present, all three must be present and valid
 *   (`overrideColor` may be an explicit `null` for Original colors). Records
 *   created before the 43-06 provenance seam (in-phase fixtures) carry none
 *   and never participate in matching or source-edit.
 *
 * Derived loop state (effective duration, next-clip boundary, repeat-instance
 * mappings, resolved destination frames) is NEVER persisted (D-30).
 */
export interface PhysicPaintRotoGroupVisibleRange {
  readonly start: number;
  readonly endExclusive: number;
}

export interface PhysicPaintRotoGroupFrameOverride {
  readonly appFrame: number;
  readonly keyId: string;
}

export interface PhysicPaintRotoLoopClip {
  readonly loopId: string;
  readonly placementStart: number;
  readonly sourceKeyIds: readonly string[];
  readonly repeat: number | 'infinity';
  readonly mode: 'progressive' | 'static';
  /**
   * Rail-kind discriminator (Phase 52, D-03/D-26): the reveal rail is a NEW
   * member of the existing Loop Clip record family. Absent means `'playscript'`
   * (existing records — no migration, no default serialization change);
   * `'reveal'` marks a reveal rail whose baked keys are the source cycle.
   */
  readonly railKind?: 'playscript' | 'reveal';
  readonly scriptId?: string;
  readonly motion?: PhysicPaintRotoScriptMotionSettings;
  readonly overrideColor?: string | null;
  /**
   * 261029-vbp: reveal colorize settings. Persisted both-or-neither and ONLY
   * when enabled, so a rail without the pair is byte-identical to a
   * pre-261029-vbp rail; absent means off (today's reveal).
   */
  readonly colorize?: boolean;
  readonly colorizeMix?: number;
  /**
   * 261030-ey9: the Reveal "Photo wiggle" flag. Written ONLY when true (the
   * colorize precedent), so a rail created with it off is byte-identical to a
   * pre-quick rail; absent means off (today's reveal). Deliberately EXCLUDED
   * from the canonical fingerprint — the baked key bytes already distinguish
   * the rails, exactly like the colorize pair (research A5).
   */
  readonly photoWiggle?: boolean;
  /**
   * The Create Rail "Save script on each key" opt-in. Written ONLY when true
   * (the photoWiggle precedent), so a rail created with it off is
   * byte-identical to a pre-quick rail; absent means off. Deliberately
   * EXCLUDED from the canonical fingerprint — every write accompanies a
   * re-bake that changes the key bytes, exactly like `colorize`/`photoWiggle`.
   */
  readonly keyScriptEdits?: boolean;
  /**
   * 261030-v1t: the per-frame paint-seed variation opt-in ("Same strokes, new
   * brush texture each frame"). Written ONLY when true (the photoWiggle
   * precedent), so a rail created with it off is byte-identical to a
   * pre-quick rail; absent means off. Deliberately EXCLUDED from the canonical
   * fingerprint — every write accompanies a re-bake that changes the key bytes,
   * exactly like `colorize`/`photoWiggle`/`keyScriptEdits`.
   */
  readonly paintSeedVariation?: boolean;
  /** Durable Group lifecycle facts. Canonical finite Groups always carry all six members. */
  readonly syncState?: 'synchronized' | 'modified';
  readonly provenanceState?: 'attached' | 'detached';
  readonly phaseOrigin?: number;
  readonly originalEndExclusive?: number;
  readonly visibleRanges?: readonly PhysicPaintRotoGroupVisibleRange[];
  readonly frameOverrides?: readonly PhysicPaintRotoGroupFrameOverride[];
}

/** Immutable empty Loop Clip collection shared by every absent-means-empty read. */
export const PHYSIC_PAINT_ROTO_LOOP_CLIPS_EMPTY: readonly PhysicPaintRotoLoopClip[] = Object.freeze([]);

/** Immutable empty stable-key-owned incoming interpolation break collection. */
export const PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY: readonly string[] = Object.freeze([]);

/**
 * Complete durable physical layer document used by project persistence and
 * standalone launch reconstruction. Generated interpolation cells and runtime
 * cache objects are deliberately absent.
 */
export interface PhysicPaintRotoPhysicalDocument extends PhysicPaintRotoPhysicalState {
  readonly capacity: number;
  readonly groupOverrideRecords?: readonly PhysicPaintRotoRealKeyRecord[];
  readonly background: PhysicPaintRotoBackgroundMetadata | null;
  readonly selectedKeyId: string | null;
  readonly cursorAppFrame: number;
  readonly revision: string;
  /**
   * Additive linked Loop Clip collection (Phase 43, D-29). Always present on
   * the reconstructed document; a persisted document without the member loads
   * as the empty collection with no migration.
   */
  readonly loopClips: readonly PhysicPaintRotoLoopClip[];
  /**
   * Additive rail motion collection (Phase 59, MOTN-12).
   *
   * Optional in the TYPE for the same reason `groupOverrideRecords` is (a
   * document literal built outside the parser may predate the member), but
   * ALWAYS present on a reconstructed document: the parser emits the frozen
   * empty collection when the persisted member is absent, so every read path
   * sees an array. The empty collection contributes NO canonical term (the
   * D-29 idiom), so every pre-Phase-59 document keeps its exact revision.
   */
  readonly railMotions?: readonly PhysicPaintRotoRailMotionRecord[];
  /** Stable real-key IDs whose incoming interpolation span is intentionally broken. */
  readonly incomingInterpolationBreakKeyIds: readonly string[];
}

/** Immutable disabled interpolation default. */
export const PHYSIC_PAINT_ROTO_INTERPOLATION_DISABLED: PhysicPaintRotoInterpolationState = Object.freeze({
  enabled: false,
  mode: 'duplicate',
});

/**
 * Immutable zero Script Motion default.
 *
 * Per D-04: separate sibling contract, bounded integer percentages.
 */
export const PHYSIC_PAINT_ROTO_SCRIPT_MOTION_ZERO: PhysicPaintRotoScriptMotionSettings = Object.freeze({
  deformation: 0,
  position: 0,
});

/**
 * 261030-ey9: compact a runtime motion object for PERSISTENCE. A zero
 * rotation/scale never lands on a Loop Clip record, so the conditional
 * canonical terms stay byte-identical to every pre-existing document.
 * Never call this on a bake input — the renderer wants plain numbers.
 */
export function compactPhysicPaintRotoMotion(
  motion: Readonly<PhysicPaintRotoScriptMotionSettings>,
): PhysicPaintRotoScriptMotionSettings {
  const rotation = motion.rotation ?? 0;
  const scale = motion.scale ?? 0;
  return {
    deformation: motion.deformation,
    position: motion.position,
    ...(rotation !== 0 ? { rotation } : {}),
    ...(scale !== 0 ? { scale } : {}),
  };
}

/**
 * Allocate a fresh stable `keyId` for a new durable real key.
 *
 * Uses the supported runtime's native `crypto.randomUUID()` only. Per D-01,
 * ID allocation happens only at an explicit new-real-key creation seam.
 * Validators, decoders, persistence hydration, launch hydration, reopen, and
 * generated-cell construction must never allocate or repair identities.
 *
 * If the production target lacks `crypto.randomUUID()`, callers should stop
 * and record the assumption delta rather than substituting a fallback
 * identifier (per Plan 01 assumptions).
 */
export function createPhysicPaintRotoKeyId(): string {
  return crypto.randomUUID();
}

// ---------------------------------------------------------------------------
// Fail-closed validators and reconstructing parsers (Task 2).
//
// Every guard below uses an exact allowlist: it rejects unknown members and
// removed timing/projection members (`inBetweenCount`, `mode`, `deform`,
// `position` outside the separate Motion contract, `sourceFrame`,
// `displayFrame`, `segmentSpacingOverrides`, etc.). It requires bounded
// non-empty IDs and nonnegative integer frames, valid rendered payload/data
// dimensions under the existing limits, and finite in-range Motion values.
//
// Reconstructing parsers (`parsePhysicPaintRotoRealKeyRecordCollection`,
// `parsePhysicPaintRotoPhysicalState`) construct fresh immutable records from
// allowlisted fields only. They never delete unknown properties, normalize an
// old shape, allocate an ID, or mutate caller-owned data. Invalid input throws
// a closed validation failure and leaves caller-owned data untouched.
//
// These validators are pure and inactive in Plan 01: they perform no project,
// bridge, persistence, store, launch, Script schema, Clipboard, Play Script,
// or Studio wiring. Owning consumer plans (36.14-02 through 36.14-10) call
// this exact module when they replace their complete consumer slice.
// ---------------------------------------------------------------------------

const PHYSIC_PAINT_ROTO_KEY_ID_MAX_LENGTH = 256;
const PHYSIC_PAINT_ROTO_REVISION_MAX_LENGTH = 256;

const PHYSIC_PAINT_ROTO_KEY_IDENTITY_KEYS = new Set(['keyId', 'appFrame']);
/**
 * Runtime payload allowlist (52.2-02): still admits the inline raster key —
 * this guard is NOT the persisted-shape rule and must keep accepting the
 * bytes-carrying record every pre-save runtime record is.
 */
export const PHYSIC_PAINT_ROTO_REAL_KEY_PAYLOAD_KEYS = new Set(['frameIndex', 'appFrame', 'bytes', 'media', 'width', 'height']);
/**
 * Persisted payload allowlist (52.2-02, Law 1 / D-07): carries `media` and
 * NEVER the inline raster key, so a record with payload bytes cannot satisfy
 * the persisted-shape validator.
 */
export const PHYSIC_PAINT_ROTO_PERSISTED_REAL_KEY_PAYLOAD_KEYS = new Set(['frameIndex', 'appFrame', 'media', 'width', 'height']);
const PHYSIC_PAINT_ROTO_REAL_KEY_RECORD_KEYS = new Set(['kind', 'keyId', 'appFrame', 'payload']);
const PHYSIC_PAINT_ROTO_GENERATED_CELL_KEYS = new Set(['kind', 'appFrame', 'leftKeyId', 'rightKeyId']);
const PHYSIC_PAINT_ROTO_INTERPOLATION_STATE_KEYS = new Set(['enabled', 'mode']);
const PHYSIC_PAINT_ROTO_SCRIPT_MOTION_KEYS = new Set(['deformation', 'position', 'rotation', 'scale']);
const PHYSIC_PAINT_ROTO_PHYSICAL_STATE_KEYS = new Set(['realKeyRecords', 'interpolation', 'scriptMotion']);
const PHYSIC_PAINT_ROTO_LEGACY_LOOP_CLIP_KEYS = new Set([
  'loopId',
  'placementStart',
  'sourceKeyIds',
  'repeat',
  'mode',
]);
const PHYSIC_PAINT_ROTO_LOOP_CLIP_KEYS = new Set([
  ...PHYSIC_PAINT_ROTO_LEGACY_LOOP_CLIP_KEYS,
  'railKind',
  'scriptId',
  'motion',
  'overrideColor',
  // 261029-vbp: the reveal colorize pair — fail-closed allowlist entries.
  'colorize',
  'colorizeMix',
  // 261030-ey9: the reveal Photo wiggle flag — fail-closed allowlist entry.
  'photoWiggle',
  // The per-key script-edit opt-in.
  'keyScriptEdits',
  // 261030-v1t: the per-frame paint-seed variation flag — fail-closed entry.
  'paintSeedVariation',
  'syncState',
  'provenanceState',
  'phaseOrigin',
  'originalEndExclusive',
  'visibleRanges',
  'frameOverrides',
]);
const PHYSIC_PAINT_ROTO_GROUP_VISIBLE_RANGE_KEYS = new Set(['start', 'endExclusive']);
const PHYSIC_PAINT_ROTO_GROUP_FRAME_OVERRIDE_KEYS = new Set(['appFrame', 'keyId']);
const PHYSIC_PAINT_ROTO_GROUP_LIFECYCLE_KEYS = [
  'syncState',
  'provenanceState',
  'phaseOrigin',
  'originalEndExclusive',
  'visibleRanges',
  'frameOverrides',
] as const;
const PHYSIC_PAINT_ROTO_PHYSICAL_DOCUMENT_KEYS = new Set([
  'capacity',
  'realKeyRecords',
  'groupOverrideRecords',
  'interpolation',
  'scriptMotion',
  'background',
  'selectedKeyId',
  'cursorAppFrame',
  'revision',
  'loopClips',
  // Phase 59 (MOTN-12): the additive rail motion collection — optional in the
  // persisted shape (absent means the empty collection), always present on the
  // reconstructed document.
  'railMotions',
  'incomingInterpolationBreakKeyIds',
]);
// 260923-bcm: `grainScale` joins the optional background members (finite
// in-range acceptance below; parse normalizes a missing member to 1).
// quick 261222-tgt: `paperEmboss` joins the optional background members (the
// paper-level emboss amplitude, 0..5, normalized to 1 when absent).
const PHYSIC_PAINT_ROTO_BACKGROUND_KEYS = new Set(['background', 'grainStrength', 'color', 'grainScale', 'paperEmboss']);

function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isBoundedKeyId(value: unknown): value is string {
  return isNonEmptyString(value) && value.length <= PHYSIC_PAINT_ROTO_KEY_ID_MAX_LENGTH;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPercentInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100;
}

function isRenderedWebpBytes(value: unknown): value is Uint8Array {
  return isWebpBytes(value);
}

/**
 * 52.1 (D-05): the canonical JSON form carries bytes as base64 (see
 * `canonicalPhysicalEditPayload` in types/physicPaint.ts). The validator
 * accepts the canonical base64 form alongside the live Uint8Array form.
 */
function isCanonicalBase64WebpBytes(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return isWebpBytes(bytes);
  } catch {
    return false;
  }
}

function optionalDimension(value: unknown): boolean {
  return value === undefined || (typeof value === 'number' && Number.isInteger(value) && value > 0);
}

function isPhysicPaintRotoBackground(value: unknown): value is PhysicPaintRotoBackgroundMetadata {
  if (!isRecord(value) || !hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_BACKGROUND_KEYS)) return false;
  // 261017-dc2: keep in lockstep with `isPhysicPaintRotoBackgroundMetadata`
  // (types/physicPaint.ts) — 56-05 / PAPER-01 migrated the apply-payload
  // validator and the type union to `paper/<id>`, not this parser guard. The
  // parity pin (`physicsPaintRotoBackgroundValidatorParity.test.ts`) is the
  // anti-divergence mechanism; do not export this predicate for tests.
  const backgroundOk =
    value.background === 'transparent'
    || value.background === 'white'
    || value.background === 'canvas1'
    || value.background === 'canvas2'
    || value.background === 'canvas3'
    || (typeof value.background === 'string' && value.background.startsWith('paper/'));
  if (!backgroundOk) return false;
  if (typeof value.grainStrength !== 'number' || !Number.isFinite(value.grainStrength) || value.grainStrength < 0 || value.grainStrength > 1) return false;
  if (value.color !== undefined && typeof value.color !== 'string') return false;
  // 260923-bcm / T-260923-01: optional grain scale — absent OK, present must be
  // finite and in range (fail-closed like grainStrength).
  // quick 261222-tgt: optional paper emboss — absent OK, present must be
  // finite and in 0..5 (fail-closed like grainScale).
  return (value.grainScale === undefined || isGrainScaleValue(value.grainScale))
    && (value.paperEmboss === undefined || isPaperEmbossValue(value.paperEmboss));
}

function hasOnlyAllowedKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>): boolean {
  return Object.keys(value).every((key) => allowed.has(key));
}

/**
 * Strict guard for {@link PhysicPaintRotoKeyIdentity}.
 *
 * Rejects non-records, unknown members, empty/oversized `keyId`, and
 * non-integer or negative `appFrame`.
 */
export function isPhysicPaintRotoKeyIdentity(value: unknown): value is PhysicPaintRotoKeyIdentity {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_KEY_IDENTITY_KEYS)) return false;
  return isBoundedKeyId(value.keyId) && isNonNegativeInteger(value.appFrame);
}

/**
 * Which payload shape a parse admits (52.2-02, D-07).
 *
 * - `'runtime'` (the default every existing caller keeps): the runtime guard,
 *   which admits the bytes-carrying record every pre-save runtime record is.
 * - `'reference-only'`: the persisted-shape guard, selected only by the
 *   on-disk door, which requires a media reference and refuses any inline
 *   raster payload.
 */
export type PhysicPaintRotoPayloadMode = 'runtime' | 'reference-only';

function isFrameMediaReference(value: unknown): value is FrameMediaReference {
  try {
    parseFrameMediaReference(value, 'payload.media');
    return true;
  } catch {
    return false;
  }
}

/**
 * Strict guard for {@link PhysicPaintRotoRealKeyPayload} — the RUNTIME shape.
 *
 * Rejects unknown members, non-integer or negative frame indices/frames,
 * non-finite width/height, and a payload carrying neither or both raster
 * carriers. `bytes` may be the live Uint8Array or the canonical base64 JSON
 * form; `media` must be a validated package media reference.
 *
 * This guard is deliberately NOT the persisted-shape rule (52.2-02, D-07): it
 * gates the bridge apply and edit-intent payloads, the resolver (where a
 * rejected node THROWS), the revision path and the runtime producers, all of
 * which hold bytes before the save funnel projects a media reference.
 */
export function isPhysicPaintRotoRealKeyPayload(value: unknown): value is PhysicPaintRotoRealKeyPayload {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_REAL_KEY_PAYLOAD_KEYS)) return false;
  if (!isNonNegativeInteger(value.frameIndex)) return false;
  if (!isNonNegativeInteger(value.appFrame)) return false;
  if (!optionalDimension(value.width) || !optionalDimension(value.height)) return false;
  if ((value.width === undefined) !== (value.height === undefined)) return false;
  const hasBytes = value.bytes !== undefined;
  const hasMedia = value.media !== undefined;
  if (hasBytes === hasMedia) return false;
  if (hasMedia) return isFrameMediaReference(value.media);
  return isRenderedWebpBytes(value.bytes) || isCanonicalBase64WebpBytes(value.bytes);
}

/**
 * Strict guard for {@link PhysicPaintRotoRealKeyPayload} — the PERSISTED shape.
 *
 * Validated against {@link PHYSIC_PAINT_ROTO_PERSISTED_REAL_KEY_PAYLOAD_KEYS},
 * whose allowlist has no `bytes` member: a record carrying an inline raster
 * payload is refused (Law 1, D-07). It is reached only through the payload
 * mode, and only the on-disk door selects it — it is deliberately not wired
 * into the runtime guard.
 */
export function isPhysicPaintRotoPersistedRealKeyPayload(
  value: unknown,
): value is PhysicPaintRotoRealKeyPayload {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_PERSISTED_REAL_KEY_PAYLOAD_KEYS)) return false;
  if (!isNonNegativeInteger(value.frameIndex)) return false;
  if (!isNonNegativeInteger(value.appFrame)) return false;
  if (!optionalDimension(value.width) || !optionalDimension(value.height)) return false;
  if ((value.width === undefined) !== (value.height === undefined)) return false;
  return isFrameMediaReference(value.media);
}

function isPhysicPaintRotoRealKeyRecordForMode(
  value: unknown,
  payloadMode: PhysicPaintRotoPayloadMode,
): value is PhysicPaintRotoRealKeyRecord {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_REAL_KEY_RECORD_KEYS)) return false;
  if (value.kind !== 'real-key') return false;
  if (!isBoundedKeyId(value.keyId)) return false;
  if (!isNonNegativeInteger(value.appFrame)) return false;
  return payloadMode === 'reference-only'
    ? isPhysicPaintRotoPersistedRealKeyPayload(value.payload)
    : isPhysicPaintRotoRealKeyPayload(value.payload);
}

/**
 * Strict guard for {@link PhysicPaintRotoRealKeyRecord}.
 *
 * Rejects non-records, unknown members, wrong `kind`, partial identity, and
 * malformed payloads. A generated descriptor (`kind: 'generated-interpolation'`)
 * cannot satisfy this guard, keeping the two interfaces structurally distinct.
 * This is the runtime-shape reading; the persisted reading is selected through
 * the payload mode by {@link parsePhysicPaintRotoPhysicalDocument}.
 */
export function isPhysicPaintRotoRealKeyRecord(value: unknown): value is PhysicPaintRotoRealKeyRecord {
  return isPhysicPaintRotoRealKeyRecordForMode(value, 'runtime');
}

/**
 * The content token of a payload's raster (52.2-02, D-07), total over both
 * shapes: the byte content token for a runtime record, the media digest for a
 * reference-only one — both name the identity of the same pixels, so callers
 * that compare or de-duplicate by content keep working across a reopen.
 *
 * The byte branch is byte-for-byte `buildFrameBytesToken`, so no runtime token
 * value moves. A payload carrying neither carrier (refused by every guard)
 * yields `'absent;'`, which no byte token or digest can collide with.
 */
export function buildPhysicPaintRotoPayloadContentToken(payload: PhysicPaintRotoRealKeyPayload): string {
  const media = payload.media;
  if (media !== undefined) return `media:${media.digest}`;
  const bytes = payload.bytes;
  return bytes === undefined ? 'absent;' : buildFrameBytesToken(bytes);
}

/**
 * The inline raster carrier of a payload (52.2-02, D-07), asserted.
 *
 * `bytes` is optional on {@link PhysicPaintRotoRealKeyPayload} because a
 * PERSISTED record carries a media reference instead of pixels. Every record
 * the runtime module graph holds was created in memory or parsed through the
 * default `'runtime'` mode, so it carries `bytes` by construction; a
 * reference-only payload only ever exists behind the on-disk door in
 * `efxPaintDocumentParsers.ts`. A runtime projection that meets one is a
 * contract violation, so this refuses loudly rather than handing the
 * compositor a frame with no pixels — an empty buffer would fail the byte
 * check and be silent corruption (Law 1).
 */
export function requirePhysicPaintRotoInlineBytes(payload: PhysicPaintRotoRealKeyPayload): Uint8Array {
  const bytes = payload.bytes;
  if (bytes === undefined) {
    throw new Error('Roto physical real-key payload carries no inline raster bytes (reference-only record on a runtime path).');
  }
  return bytes;
}

/**
 * Strict guard for {@link PhysicPaintRotoGeneratedCell}.
 *
 * Rejects non-records, unknown members, wrong `kind`, non-integer or negative
 * `appFrame`, and invalid adjacent key IDs. A generated cell carries no
 * durable payload or identity and cannot satisfy the real-key record guard.
 */
export function isPhysicPaintRotoGeneratedCell(value: unknown): value is PhysicPaintRotoGeneratedCell {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_GENERATED_CELL_KEYS)) return false;
  if (value.kind !== 'generated-interpolation') return false;
  if (!isNonNegativeInteger(value.appFrame)) return false;
  return isBoundedKeyId(value.leftKeyId) && isBoundedKeyId(value.rightKeyId);
}

/**
 * Strict guard for {@link PhysicPaintRotoInterpolationState}.
 *
 * Rejects non-records, unknown members, missing fields, removed timing/Motion
 * fields, non-boolean `enabled`, and unknown render modes.
 */
export function isPhysicPaintRotoInterpolationState(value: unknown): value is PhysicPaintRotoInterpolationState {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_INTERPOLATION_STATE_KEYS)) return false;
  return typeof value.enabled === 'boolean'
    && (value.mode === 'duplicate' || value.mode === 'blend');
}

/**
 * Strict guard for {@link PhysicPaintRotoScriptMotionSettings}.
 *
 * Rejects non-records, unknown members, and Motion values that are not bounded
 * integer percentages (0-100). Motion lives in this separate sibling contract,
 * never inside interpolation timing state (D-04).
 */
export function isPhysicPaintRotoScriptMotionSettings(value: unknown): value is PhysicPaintRotoScriptMotionSettings {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_SCRIPT_MOTION_KEYS)) return false;
  return isPercentInteger(value.deformation) && isPercentInteger(value.position)
    && (value.rotation === undefined || isPercentInteger(value.rotation))
    && (value.scale === undefined || isPercentInteger(value.scale));
}

function hasValidPhysicPaintRotoGroupLifecycle(value: Record<string, unknown>): boolean {
  const lifecycleCount = PHYSIC_PAINT_ROTO_GROUP_LIFECYCLE_KEYS.reduce(
    (count, key) => count + (value[key] !== undefined ? 1 : 0),
    0,
  );
  if (lifecycleCount === 0) return true;
  if (lifecycleCount !== PHYSIC_PAINT_ROTO_GROUP_LIFECYCLE_KEYS.length) return false;
  if (value.syncState !== 'synchronized' && value.syncState !== 'modified') return false;
  if (value.provenanceState !== 'attached' && value.provenanceState !== 'detached') return false;
  if (!isNonNegativeInteger(value.phaseOrigin) || !isNonNegativeInteger(value.originalEndExclusive)) return false;
  const phaseOrigin = value.phaseOrigin as number;
  const originalEndExclusive = value.originalEndExclusive as number;
  if (originalEndExclusive <= phaseOrigin) return false;
  if (!Array.isArray(value.visibleRanges) || value.visibleRanges.length === 0) return false;
  let previousEndExclusive = -1;
  for (const range of value.visibleRanges) {
    if (!isRecord(range) || !hasOnlyAllowedKeys(range, PHYSIC_PAINT_ROTO_GROUP_VISIBLE_RANGE_KEYS)) return false;
    if (!isNonNegativeInteger(range.start) || !isNonNegativeInteger(range.endExclusive)) return false;
    if (range.start < phaseOrigin || range.endExclusive > originalEndExclusive || range.endExclusive <= range.start) return false;
    if (range.start <= previousEndExclusive) return false;
    previousEndExclusive = range.endExclusive;
  }
  if (!Array.isArray(value.frameOverrides)) return false;
  const overrideFrames = new Set<number>();
  const overrideKeyIds = new Set<string>();
  for (const override of value.frameOverrides) {
    if (!isRecord(override) || !hasOnlyAllowedKeys(override, PHYSIC_PAINT_ROTO_GROUP_FRAME_OVERRIDE_KEYS)) return false;
    if (!isNonNegativeInteger(override.appFrame)) return false;
    const overrideAppFrame = override.appFrame;
    if (overrideAppFrame < phaseOrigin
      || overrideAppFrame >= originalEndExclusive
      || !value.visibleRanges.some((range) => (
        isRecord(range)
        && typeof range.start === 'number'
        && typeof range.endExclusive === 'number'
        && overrideAppFrame >= range.start
        && overrideAppFrame < range.endExclusive
      ))
      || !isBoundedKeyId(override.keyId)
      || overrideFrames.has(overrideAppFrame)
      || overrideKeyIds.has(override.keyId)) return false;
    overrideFrames.add(overrideAppFrame);
    overrideKeyIds.add(override.keyId);
  }
  return true;
}

/**
 * Strict guard for {@link PhysicPaintRotoLoopClip}.
 *
 * Rejects non-records, unknown members (including the superseded overloaded
 * `canonicalStart` field name — there is no compatibility alias), missing
 * fields, empty or malformed `sourceKeyIds`, non-positive/non-integer finite
 * `repeat` values, any `repeat` other than a positive safe integer or the
 * explicit string `'infinity'`, and unknown modes. Source keyIds are NOT
 * validated against existing keys — dangling references are legal and
 * preserved verbatim (D-31). `placementStart` is NOT derived from or checked
 * against source key frames — placement and source location are independent
 * identities.
 */
export function isPhysicPaintRotoLoopClip(value: unknown): value is PhysicPaintRotoLoopClip {
  if (!isRecord(value)) return false;
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_LOOP_CLIP_KEYS)) return false;
  if (!isBoundedKeyId(value.loopId)) return false;
  if (!isNonNegativeInteger(value.placementStart)) return false;
  if (!Array.isArray(value.sourceKeyIds) || value.sourceKeyIds.length === 0) return false;
  if (!value.sourceKeyIds.every(isBoundedKeyId)) return false;
  // The per-key script-edit opt-in is fail-closed: a non-boolean is a
  // malformed record, never repaired.
  if (value.keyScriptEdits !== undefined && typeof value.keyScriptEdits !== 'boolean') return false;
  if (value.repeat !== 'infinity') {
    if (typeof value.repeat !== 'number' || !Number.isSafeInteger(value.repeat) || value.repeat < 1) return false;
  }
  if (value.mode !== 'progressive' && value.mode !== 'static') return false;
  // 52-01 (D-03): railKind is a fail-closed allowlist — absent means
  // 'playscript' (existing records), unknown values are rejected.
  if (value.railKind !== undefined && value.railKind !== 'playscript' && value.railKind !== 'reveal') return false;
  // 43-06 provenance: all-or-nothing — any provenance key requires all three.
  const hasProvenance = value.scriptId !== undefined || value.motion !== undefined || value.overrideColor !== undefined;
  if (hasProvenance) {
    if (!isBoundedKeyId(value.scriptId)) return false;
    if (!isPhysicPaintRotoScriptMotionSettings(value.motion)) return false;
    if (value.overrideColor !== null
      && !(typeof value.overrideColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.overrideColor))) return false;
  }
  // 261029-vbp: the reveal colorize pair is both-or-neither — a lone half is a
  // malformed record, never repaired — and when present it must be a boolean
  // flag plus an integer percent in [0, 100] (T-quick-261029-vbp-01).
  const hasColorize = value.colorize !== undefined;
  const hasColorizeMix = value.colorizeMix !== undefined;
  if (hasColorize !== hasColorizeMix) return false;
  if (hasColorize) {
    if (typeof value.colorize !== 'boolean') return false;
    if (!isPercentInteger(value.colorizeMix)) return false;
  }
  // 261030-ey9: the Photo wiggle flag accepts only a boolean when present; a
  // non-boolean is rejected, never coerced (T-quick-261030-ey9-01).
  if (value.photoWiggle !== undefined && typeof value.photoWiggle !== 'boolean') return false;
  // 261030-v1t: the per-frame paint-seed variation flag accepts only a boolean
  // when present; a non-boolean is rejected, never coerced.
  if (value.paintSeedVariation !== undefined && typeof value.paintSeedVariation !== 'boolean') return false;
  return hasValidPhysicPaintRotoGroupLifecycle(value);
}

function buildDefaultPhysicPaintRotoGroupLifecycle(
  entry: PhysicPaintRotoLoopClip,
): Pick<PhysicPaintRotoLoopClip, 'syncState' | 'provenanceState' | 'phaseOrigin' | 'originalEndExclusive' | 'visibleRanges' | 'frameOverrides'> | null {
  if (entry.repeat === 'infinity') return null;
  const originalEndExclusive = entry.placementStart + entry.sourceKeyIds.length * entry.repeat;
  if (!Number.isSafeInteger(originalEndExclusive) || originalEndExclusive <= entry.placementStart) {
    throw new Error(`PhysicPaintRotoLoopClips: Group "${entry.loopId}" default extent is invalid.`);
  }
  return {
    syncState: 'synchronized',
    provenanceState: 'attached',
    phaseOrigin: entry.placementStart,
    originalEndExclusive,
    visibleRanges: Object.freeze([Object.freeze({
      start: entry.placementStart,
      endExclusive: originalEndExclusive,
    })]),
    frameOverrides: Object.freeze([]),
  };
}

/**
 * The resolved Group lifecycle a Loop Clip presents to every canonical consumer.
 * Canonical finite Groups always carry all six members.
 */
export interface PhysicPaintRotoLoopClipLifecycle {
  readonly syncState: 'synchronized' | 'modified';
  readonly provenanceState: 'attached' | 'detached';
  readonly phaseOrigin: number;
  readonly originalEndExclusive: number;
  readonly visibleRanges: readonly PhysicPaintRotoGroupVisibleRange[];
  readonly frameOverrides: readonly PhysicPaintRotoGroupFrameOverride[];
}

/**
 * 260921-c7x: the single Loop Clip lifecycle authority.
 *
 * `buildDefaultPhysicPaintRotoGroupLifecycle` deliberately refuses to hydrate an
 * Infinity clip — parse must not invent a lifecycle for a persisted record — so
 * a v1.0-created Infinity clip stays lifecycle-less in the store while the
 * bridge payload normalizer synthesizes one for the wire. That gave ONE clip
 * collection TWO canonical encodings (raw `physical-N-*` vs wire
 * `physical-M-*`), which is the physical-edit settlement mismatch root: the
 * coordinator stages the collection it read, the parent re-verifies the
 * collection it holds, and the two never agree.
 *
 * Resolving the lifecycle here — one formula, one place — makes the canonical
 * encoder, the bridge's structural comparisons and the wire normalizer
 * (`normalizeLoopClipForPayload`) agree by construction: a lifecycle-less clip
 * and its lifecycle-complete counterpart are recognised as the same clip.
 * Infinity resolves to one cycle, which the resolver extends to capacity, so
 * this is render-neutral (46 UAT R5).
 */
export function resolvePhysicPaintRotoLoopClipLifecycle(
  clip: PhysicPaintRotoLoopClip,
): PhysicPaintRotoLoopClipLifecycle {
  if (clip.syncState !== undefined) {
    return {
      syncState: clip.syncState,
      provenanceState: clip.provenanceState!,
      phaseOrigin: clip.phaseOrigin!,
      originalEndExclusive: clip.originalEndExclusive!,
      visibleRanges: clip.visibleRanges!,
      frameOverrides: clip.frameOverrides!,
    };
  }
  const originalEndExclusive = clip.placementStart
    + clip.sourceKeyIds.length * (clip.repeat === 'infinity' ? 1 : clip.repeat);
  return {
    syncState: 'synchronized',
    provenanceState: 'attached',
    phaseOrigin: clip.placementStart,
    originalEndExclusive,
    visibleRanges: [{ start: clip.placementStart, endExclusive: originalEndExclusive }],
    frameOverrides: [],
  };
}

/**
 * 58-09 (G-01): the source-derived extent of a finite lifecycle Loop Clip.
 *
 * The stored `originalEndExclusive` is a snapshot taken when the clip was
 * created or last rebuilt; deleting real keys outside the source cycle does
 * not shrink it. The clip can therefore keep claiming — and painting — frames
 * whose source keys no longer exist. This helper re-derives the bound from the
 * CURRENT ordered source positions:
 * `phaseOrigin + (last - first + 1) * repeat`, clamped to capacity.
 *
 * Returns null (HEAD behavior) for any clip that does not carry the complete
 * six-field lifecycle — parsed clips carry all six or none, so a lifecycle-less
 * in-memory clip must keep its stored end instead of inventing a lifecycle —
 * for an Infinity/non-positive repeat, and for a source list whose identities
 * are missing or not strictly increasing.
 *
 * A Reveal rail is exempt: its extent is the REQUESTED span, including the
 * empty frames a stretch adds (WR-01 / D-07). The stretch law owns that end;
 * G-01's surviving-source bound applies to converted Standard/Paint cycles.
 */
export function resolvePhysicPaintRotoLoopSourceExtent(
  clip: PhysicPaintRotoLoopClip,
  identities: readonly PhysicPaintRotoKeyIdentity[],
  capacity: number,
): { readonly endExclusive: number; readonly cycleLength: number } | null {
  if (PHYSIC_PAINT_ROTO_GROUP_LIFECYCLE_KEYS.some((key) => clip[key] === undefined)) return null;
  if (clip.railKind === 'reveal') return null;
  if (typeof clip.repeat !== 'number' || !Number.isSafeInteger(clip.repeat) || clip.repeat <= 0) return null;
  if (!isNonNegativeInteger(capacity)) return null;
  const frameByKeyId = new Map<string, number>();
  for (const identity of identities) frameByKeyId.set(identity.keyId, identity.appFrame);
  let firstFrame = -1;
  let lastFrame = -1;
  let index = 0;
  for (const keyId of clip.sourceKeyIds) {
    const appFrame = frameByKeyId.get(keyId);
    if (!isNonNegativeInteger(appFrame)) return null;
    if (index > 0 && appFrame <= lastFrame) return null;
    if (index === 0) firstFrame = appFrame;
    lastFrame = appFrame;
    index += 1;
  }
  if (index === 0) return null;
  const cycleLength = lastFrame - firstFrame + 1;
  return Object.freeze({
    endExclusive: Math.min(clip.phaseOrigin! + cycleLength * clip.repeat, capacity),
    cycleLength,
  });
}

export interface PhysicPaintRotoGroupFrameReconcileInput {
  readonly loopClips: readonly PhysicPaintRotoLoopClip[];
  readonly identities: readonly PhysicPaintRotoKeyIdentity[];
  readonly groupOverrideRecords: readonly PhysicPaintRotoRealKeyRecord[];
  readonly capacity: number;
}

export interface PhysicPaintRotoGroupFrameReconcileResult {
  readonly loopClips: readonly PhysicPaintRotoLoopClip[];
  readonly groupOverrideRecords: readonly PhysicPaintRotoRealKeyRecord[];
  readonly changed: boolean;
}

/**
 * 58-09 (G-01): bound every finite lifecycle clip to its source-derived
 * extent and prune the paint sheets that backed the removed frames.
 *
 * A clip is reconciled only when its stored end exceeds the surviving source
 * extent. The trimmed `visibleRanges` are clamped to `[phaseOrigin, end)`;
 * overrides outside the bounded end or outside every trimmed range are
 * dropped. A clip whose ranges would trim to nothing is left unchanged — the
 * parser rejects an empty lifecycle, and the caller has no authority to
 * invent a visible range. Override records remain only while some clip still
 * references them.
 *
 * Pure: never mutates inputs. Returns the input array references with
 * `changed: false` when nothing needed trimming, so canonical documents pass
 * through byte-identically.
 */
export function reconcilePhysicPaintRotoGroupFrames(
  input: PhysicPaintRotoGroupFrameReconcileInput,
): PhysicPaintRotoGroupFrameReconcileResult {
  let changed = false;
  const reconciledClips = input.loopClips.map((clip) => {
    const extent = resolvePhysicPaintRotoLoopSourceExtent(clip, input.identities, input.capacity);
    if (extent === null) return clip;
    const storedEnd = clip.originalEndExclusive;
    if (storedEnd === undefined || storedEnd <= extent.endExclusive) return clip;
    const phaseOrigin = clip.phaseOrigin!;
    const boundedEnd = extent.endExclusive;
    const trimmedRanges = clip.visibleRanges!
      .map((range) => ({
        start: Math.max(range.start, phaseOrigin),
        endExclusive: Math.min(range.endExclusive, boundedEnd),
      }))
      .filter((range) => range.endExclusive > range.start);
    if (trimmedRanges.length === 0) return clip;
    const keptOverrides = (clip.frameOverrides ?? []).filter((override) => (
      override.appFrame < boundedEnd
      && trimmedRanges.some((range) => (
        override.appFrame >= range.start && override.appFrame < range.endExclusive
      ))
    ));
    changed = true;
    return Object.freeze({
      ...clip,
      originalEndExclusive: boundedEnd,
      visibleRanges: Object.freeze(trimmedRanges.map((range) => Object.freeze(range))),
      frameOverrides: Object.freeze(keptOverrides.map((override) => Object.freeze({ ...override }))),
    }) as PhysicPaintRotoLoopClip;
  });
  if (!changed) {
    return Object.freeze({
      loopClips: input.loopClips,
      groupOverrideRecords: input.groupOverrideRecords,
      changed: false as const,
    });
  }
  const referencedOverrideKeyIds = new Set<string>();
  for (const clip of reconciledClips) {
    for (const override of clip.frameOverrides ?? []) referencedOverrideKeyIds.add(override.keyId);
  }
  return Object.freeze({
    loopClips: Object.freeze(reconciledClips),
    groupOverrideRecords: Object.freeze(
      input.groupOverrideRecords.filter((record) => referencedOverrideKeyIds.has(record.keyId)),
    ),
    changed: true as const,
  });
}

/**
 * Project a Loop Clip onto its resolved canonical shape. Used by every
 * structural comparison that pits a store-derived collection against a
 * wire-derived one, so the two shapes compare equal by construction.
 */
export function canonicalizePhysicPaintRotoLoopClip(
  clip: PhysicPaintRotoLoopClip,
): PhysicPaintRotoLoopClip {
  return { ...clip, ...resolvePhysicPaintRotoLoopClipLifecycle(clip) };
}

/** Project a whole Loop Clip collection onto its resolved canonical shape. */
export function canonicalizePhysicPaintRotoLoopClips(
  loopClips: readonly PhysicPaintRotoLoopClip[],
): readonly PhysicPaintRotoLoopClip[] {
  return loopClips.map(canonicalizePhysicPaintRotoLoopClip);
}

/**
 * Reconstruct a fresh, deeply immutable Loop Clip collection from untrusted
 * input. Preserves the persisted order and every source keyId reference
 * verbatim (D-31); rejects duplicate `loopId` identities. Finite pre-lifecycle
 * records hydrate to one synchronized, attached, contiguous Group so every
 * canonical consumer observes the complete lifecycle shape. Throws a closed
 * validation failure on any structurally malformed input.
 */
export function parsePhysicPaintRotoLoopClips(value: unknown): readonly PhysicPaintRotoLoopClip[] {
  if (!Array.isArray(value)) {
    throw new Error('PhysicPaintRotoLoopClips: expected an array of Loop Clip records.');
  }
  const clips: PhysicPaintRotoLoopClip[] = [];
  const seenLoopIds = new Set<string>();
  for (const entry of value) {
    if (!isPhysicPaintRotoLoopClip(entry)) {
      throw new Error('PhysicPaintRotoLoopClips: malformed Loop Clip record.');
    }
    if (seenLoopIds.has(entry.loopId)) {
      throw new Error(`PhysicPaintRotoLoopClips: duplicate loopId "${entry.loopId}".`);
    }
    seenLoopIds.add(entry.loopId);
    const defaultLifecycle = entry.syncState === undefined
      ? buildDefaultPhysicPaintRotoGroupLifecycle(entry)
      : null;
    clips.push(Object.freeze({
      loopId: entry.loopId,
      placementStart: entry.placementStart,
      sourceKeyIds: Object.freeze([...entry.sourceKeyIds]),
      repeat: entry.repeat,
      mode: entry.mode,
      ...(entry.railKind !== undefined ? { railKind: entry.railKind } : {}),
      ...(entry.scriptId !== undefined
        ? {
            scriptId: entry.scriptId,
            // 261030-ey9: the rigid channels copy verbatim (both freeze sites
            // must carry them or the parse-time revision equality throws).
            motion: Object.freeze({
              deformation: entry.motion!.deformation,
              position: entry.motion!.position,
              ...(entry.motion!.rotation !== undefined ? { rotation: entry.motion!.rotation } : {}),
              ...(entry.motion!.scale !== undefined ? { scale: entry.motion!.scale } : {}),
            }),
            overrideColor: entry.overrideColor ?? null,
          }
        : {}),
      // 261029-vbp: the reveal colorize pair copies verbatim (both-or-neither,
      // already validated above) — never derived from any other member.
      ...(entry.colorize !== undefined ? { colorize: entry.colorize, colorizeMix: entry.colorizeMix! } : {}),
      // 261030-ey9: the Photo wiggle flag copies verbatim (written only when
      // true) — never derived from any other member.
      ...(entry.photoWiggle !== undefined ? { photoWiggle: entry.photoWiggle } : {}),
      // The per-key opt-in flag copies verbatim (written only when in effect)
      // — never derived from any other member.
      ...(entry.keyScriptEdits !== undefined ? { keyScriptEdits: entry.keyScriptEdits } : {}),
      // 261030-v1t: the per-frame paint-seed variation flag copies verbatim
      // (written only when true) — never derived from any other member.
      ...(entry.paintSeedVariation !== undefined ? { paintSeedVariation: entry.paintSeedVariation } : {}),
      ...(entry.syncState !== undefined
        ? {
            syncState: entry.syncState,
            provenanceState: entry.provenanceState!,
            phaseOrigin: entry.phaseOrigin!,
            originalEndExclusive: entry.originalEndExclusive!,
            visibleRanges: Object.freeze(entry.visibleRanges!.map((range) => Object.freeze({
              start: range.start,
              endExclusive: range.endExclusive,
            }))),
            frameOverrides: Object.freeze(entry.frameOverrides!.map((override) => Object.freeze({
              appFrame: override.appFrame,
              keyId: override.keyId,
            }))),
          }
        : defaultLifecycle ?? {}),
    }) as PhysicPaintRotoLoopClip);
  }
  return Object.freeze(clips);
}

/**
 * Reconstruct the complete incoming interpolation break owner collection.
 * Owners are stable real-key IDs, unique, referentially valid, and immutable.
 */
export function parsePhysicPaintRotoIncomingInterpolationBreakKeyIds(
  value: unknown,
  records: readonly PhysicPaintRotoRealKeyRecord[],
): readonly string[] {
  if (!Array.isArray(value)) {
    throw new Error('PhysicPaintRotoIncomingInterpolationBreakKeyIds: expected an array of key IDs.');
  }
  const recordKeyIds = new Set(records.map((record) => record.keyId));
  const seen = new Set<string>();
  const owners: string[] = [];
  for (const entry of value) {
    if (!isBoundedKeyId(entry)) {
      throw new Error('PhysicPaintRotoIncomingInterpolationBreakKeyIds: malformed key ID.');
    }
    if (seen.has(entry)) {
      throw new Error(`PhysicPaintRotoIncomingInterpolationBreakKeyIds: duplicate keyId "${entry}".`);
    }
    if (!recordKeyIds.has(entry)) {
      throw new Error(`PhysicPaintRotoIncomingInterpolationBreakKeyIds: orphan keyId "${entry}".`);
    }
    seen.add(entry);
    owners.push(entry);
  }
  return Object.freeze(owners);
}

/**
 * Reconstruct a fresh, deterministically sorted, deeply immutable real-key
 * record collection from untrusted input.
 *
 * Rejects:
 * - non-array input;
 * - malformed real-key records (including generated descriptors, which fail
 *   the `kind: 'real-key'` check);
 * - duplicate `keyId`;
 * - duplicate `appFrame`;
 * - partial identity (caught by the record guard);
 * - out-of-capacity `appFrame` when `capacity` is supplied.
 *
 * Only after full validation does it construct a fresh array of fresh frozen
 * records, sorted deterministically by `appFrame`. Caller-owned input is
 * never mutated; unknown properties are never deleted or normalized; no ID is
 * ever allocated by this parser.
 *
 * `payloadMode` selects which payload shape is admitted: `'runtime'` (the
 * default every existing caller keeps) admits the bytes-carrying runtime
 * record, `'reference-only'` requires a validated media reference and refuses
 * an inline raster payload (52.2-02, D-07). This parser serves BOTH persisted
 * roto collections — `realKeyRecords` and `groupOverrideRecords` share one
 * record type — so one mode parameter covers both.
 *
 * Throws a closed validation failure on any invalid input.
 */
export function parsePhysicPaintRotoRealKeyRecordCollection(
  value: unknown,
  capacity?: number,
  payloadMode: PhysicPaintRotoPayloadMode = 'runtime',
): readonly PhysicPaintRotoRealKeyRecord[] {
  if (!Array.isArray(value)) {
    throw new Error('PhysicPaintRotoRealKeyRecordCollection: expected an array of real-key records.');
  }
  if (capacity !== undefined && (!Number.isInteger(capacity) || capacity < 0)) {
    throw new Error('PhysicPaintRotoRealKeyRecordCollection: capacity must be a nonnegative integer.');
  }

  const records: PhysicPaintRotoRealKeyRecord[] = [];
  const seenKeyIds = new Set<string>();
  const seenAppFrames = new Set<number>();

  for (const entry of value) {
    if (!isPhysicPaintRotoRealKeyRecordForMode(entry, payloadMode)) {
      throw new Error('PhysicPaintRotoRealKeyRecordCollection: malformed real-key record.');
    }
    if (entry.payload.appFrame !== entry.appFrame) {
      throw new Error(`PhysicPaintRotoRealKeyRecordCollection: payload appFrame ${entry.payload.appFrame} does not match record appFrame ${entry.appFrame}.`);
    }
    if (seenKeyIds.has(entry.keyId)) {
      throw new Error(`PhysicPaintRotoRealKeyRecordCollection: duplicate keyId "${entry.keyId}".`);
    }
    if (seenAppFrames.has(entry.appFrame)) {
      throw new Error(`PhysicPaintRotoRealKeyRecordCollection: duplicate appFrame ${entry.appFrame}.`);
    }
    if (capacity !== undefined && entry.appFrame >= capacity) {
      throw new Error(`PhysicPaintRotoRealKeyRecordCollection: appFrame ${entry.appFrame} exceeds capacity ${capacity}.`);
    }
    seenKeyIds.add(entry.keyId);
    seenAppFrames.add(entry.appFrame);
    records.push(cloneAndFreezeRealKeyRecord(entry));
  }

  records.sort((a, b) => a.appFrame - b.appFrame);
  return Object.freeze(records);
}

/**
 * Reconstruct the aggregate {@link PhysicPaintRotoPhysicalState} successor
 * schema from untrusted input.
 *
 * Rejects:
 * - non-records;
 * - unknown or legacy siblings (`sourceFrame`, `displayFrame`, generated
 *   cells, count, overrides, etc.);
 * - invalid real-key records (delegates to
 *   {@link parsePhysicPaintRotoRealKeyRecordCollection});
 * - invalid canonical interpolation state;
 * - invalid separate Script Motion settings.
 *
 * Reconstructs exactly the validated real-key collection, canonical
 * interpolation, and separate Motion state. No generated records or legacy
 * siblings survive. Caller-owned input is never mutated; unknown properties
 * are never deleted or normalized; no ID is ever allocated by this parser.
 *
 * Throws a closed validation failure on any invalid input.
 */
export function parsePhysicPaintRotoPhysicalState(
  value: unknown,
  capacity?: number,
  payloadMode: PhysicPaintRotoPayloadMode = 'runtime',
): PhysicPaintRotoPhysicalState {
  if (!isRecord(value)) {
    throw new Error('PhysicPaintRotoPhysicalState: expected a record.');
  }
  if (!hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_PHYSICAL_STATE_KEYS)) {
    throw new Error('PhysicPaintRotoPhysicalState: unknown members; expected exactly realKeyRecords, interpolation, scriptMotion.');
  }
  if (!isPhysicPaintRotoInterpolationState(value.interpolation)) {
    throw new Error('PhysicPaintRotoPhysicalState: invalid canonical interpolation state.');
  }
  if (!isPhysicPaintRotoScriptMotionSettings(value.scriptMotion)) {
    throw new Error('PhysicPaintRotoPhysicalState: invalid Script Motion settings.');
  }
  if (!Array.isArray(value.realKeyRecords)) {
    throw new Error('PhysicPaintRotoPhysicalState: realKeyRecords must be an array.');
  }

  const realKeyRecords = parsePhysicPaintRotoRealKeyRecordCollection(value.realKeyRecords, capacity, payloadMode);
  const interpolation = Object.freeze<PhysicPaintRotoInterpolationState>({
    enabled: value.interpolation.enabled,
    mode: value.interpolation.mode,
  });
  const scriptMotion = Object.freeze<PhysicPaintRotoScriptMotionSettings>({
    deformation: value.scriptMotion.deformation,
    position: value.scriptMotion.position,
    ...(value.scriptMotion.rotation !== undefined ? { rotation: value.scriptMotion.rotation } : {}),
    ...(value.scriptMotion.scale !== undefined ? { scale: value.scriptMotion.scale } : {}),
  });

  return Object.freeze<PhysicPaintRotoPhysicalState>({
    realKeyRecords,
    interpolation,
    scriptMotion,
  });
}

function cloneAndFreezeRealKeyPayload(payload: PhysicPaintRotoRealKeyPayload): PhysicPaintRotoRealKeyPayload {
  const dimensions = {
    ...(payload.width !== undefined ? { width: payload.width } : {}),
    ...(payload.height !== undefined ? { height: payload.height } : {}),
  };
  // 52.2-02 (D-07): preserve EXACTLY the shape the record carries and never
  // fabricate the other carrier. A media-only record must not gain an empty
  // byte buffer (an empty buffer fails the byte check and would read as silent
  // corruption) and a bytes-only record must not gain placeholder media.
  const media = payload.media as unknown;
  if (media !== undefined) {
    return Object.freeze({
      frameIndex: payload.frameIndex,
      appFrame: payload.appFrame,
      media: parseFrameMediaReference(media, 'payload.media'),
      ...dimensions,
    }) as PhysicPaintRotoRealKeyPayload;
  }
  // 52.1 (D-05): the durable JSON form carries `bytes` as base64 (the canonical
  // form accepted by isCanonicalBase64WebpBytes). Normalize it back to a
  // Uint8Array here so buildFrameBytesToken (revision) and every downstream
  // consumer see the live in-memory shape, never a base64 string.
  const rawBytes = payload.bytes as unknown;
  const bytes = typeof rawBytes === 'string'
    ? base64ToWebpBytes(rawBytes) ?? new Uint8Array(0)
    : rawBytes as Uint8Array;
  return Object.freeze({
    frameIndex: payload.frameIndex,
    appFrame: payload.appFrame,
    bytes,
    ...dimensions,
  }) as PhysicPaintRotoRealKeyPayload;
}

function cloneAndFreezeRealKeyRecord(record: PhysicPaintRotoRealKeyRecord): PhysicPaintRotoRealKeyRecord {
  return Object.freeze({
    kind: 'real-key',
    keyId: record.keyId,
    appFrame: record.appFrame,
    payload: cloneAndFreezeRealKeyPayload(record.payload),
  }) as PhysicPaintRotoRealKeyRecord;
}

// ---------------------------------------------------------------------------
// Deterministic physical content revision (Plan 36.14-04 Task 1).
//
// Per D-09: the parent and child agree on expected/staged/accepted physical
// revisions before acceptance. The revision is a deterministic fingerprint of
// the validated authoritative real-key records plus canonical interpolation
// state; it is distinct from `physicPaintVersion`, which
// remains a monotonic visual invalidation signal.
//
// The revision is computed only from a validated immutable real-key
// collection plus canonical interpolation state. Canonicalization is
// performed in stable `keyId` order so equal content produces equal
// revisions regardless of input order. The fingerprint covers every durable
// payload field and the direct `appFrame`. Malformed, duplicate, generated,
// or removed-shape input is rejected via the existing validators rather than
// normalized.
// ---------------------------------------------------------------------------

/**
 * Compute the deterministic physical content revision for a validated
 * immutable real-key collection plus canonical interpolation state plus the
 * durable Loop Clip collection (Phase 43, Q1: loops join the single canonical
 * fingerprint — a loop-only edit is revision-visible).
 *
 * Per D-09: this revision is the canonical expected/staged/accepted
 * fingerprint used by the generic acknowledged physical-edit transaction. It
 * is independent from `physicPaintVersion` (a monotonic visual invalidation
 * signal) and contains no source/display, generated-cell, or timing-override
 * metadata.
 *
 * Canonicalization:
 * - records are sorted by stable `keyId` so equal content produces equal
 *   revisions regardless of input order;
 * - every durable payload field (`frameIndex`, `appFrame`, `dataUrl`,
 *   `width`, `height`) and the direct `appFrame` contribute to the
 *   fingerprint;
 * - interpolation `enabled` and `mode` both contribute.
 *
 * Rejection:
 * - non-array input;
 * - duplicate `keyId`;
 * - malformed real-key records (including generated descriptors, which fail
 *   the `kind: 'real-key'` check);
 * - invalid canonical interpolation state.
 *
 * Throws a closed validation failure on any invalid input; caller-owned data
 * is never mutated.
 */
export function buildPhysicPaintRotoPhysicalRevision(
  records: unknown,
  interpolation: unknown,
  loopClips: unknown,
  incomingInterpolationBreakKeyIds: unknown = PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
  groupOverrideRecords: unknown = [],
  railMotions: unknown = PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
): string {
  const source = encodePhysicPaintRotoPhysicalContent(records, interpolation, loopClips, incomingInterpolationBreakKeyIds, groupOverrideRecords, railMotions);
  return `physical-${hashCanonicalPhysicalValue(source)}`;
}

/**
 * Phase 59 (REL-03 / MOTN-07): the RASTER revision — pixel identity only.
 *
 * The canonical revision above is PERSISTENCE identity and includes the
 * rail-motion collection. Frame cache keys are PIXEL identity: animating a rail
 * moves nothing that is painted, so a motion edit must never rotate a single
 * per-frame cache entry or trigger a content re-render.
 *
 * The two strings are derived from the same encoder on purpose — this helper
 * delegates to the canonical builder with the shared frozen empty collection
 * (59-02's zero-byte representation) rather than re-implementing the encoding,
 * so the two can never drift in formatting.
 */
export function buildPhysicPaintRotoPhysicalRasterRevision(
  records: unknown,
  interpolation: unknown,
  loopClips: unknown,
  incomingInterpolationBreakKeyIds: unknown,
  groupOverrideRecords: unknown,
): string {
  return buildPhysicPaintRotoPhysicalRevision(
    records,
    interpolation,
    loopClips,
    incomingInterpolationBreakKeyIds,
    groupOverrideRecords,
    PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
  );
}

/**
 * Phase 62 (CRV-03, D-11): the ONE source-scoped real cache identity builder.
 *
 * The identity is SOURCE-scoped: every real render source, every ownership
 * remap and every persistence projection builds its cache revision here, and
 * on a Loop Clip occurrence `keyId` is the SOURCE key, never the occurrence
 * frame. One cache entry therefore serves every occurrence, and a single
 * source re-bake invalidates all of them in the same transition.
 *
 * `suffix` is appended verbatim after the key with no separator and no
 * normalization (the persistence projections pass their paper term through
 * this slot), and it defaults to the empty string so the shipped strings are
 * byte-identical to the hand-built literals this builder replaced.
 *
 * Do not state the identity shape anywhere else in production.
 */
export function buildRotoRealCacheRevision(contentRevision: string, keyId: string, suffix = ''): string {
  return `${contentRevision}:real:${keyId}${suffix}`;
}

/**
 * Canonical allowlisted encoding shared by content revision and persisted
 * project equality. Strings are length-prefixed, so payload text cannot create
 * delimiter collisions. Records are ordered by stable identity, not input or
 * presentation order. Loop Clips join the fingerprint (Phase 43, Q1): any
 * loop record change produces a different canonical revision.
 */
export function encodePhysicPaintRotoPhysicalContent(
  records: unknown,
  interpolation: unknown,
  loopClips: unknown,
  incomingInterpolationBreakKeyIds: unknown = PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY,
  groupOverrideRecords: unknown = [],
  railMotions: unknown = PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
): string {
  const validated = parsePhysicPaintRotoRealKeyRecordCollection(records);
  const validatedGroupOverrides = parsePhysicPaintRotoRealKeyRecordCollection(groupOverrideRecords);
  if (!isPhysicPaintRotoInterpolationState(interpolation)) {
    throw new Error('PhysicPaintRotoPhysicalRevision: invalid canonical interpolation state.');
  }
  const validatedLoopClips = parsePhysicPaintRotoLoopClips(loopClips);
  // Phase 59: the collection is untrusted input on every door (persisted
  // document, store read, direct revision call); the fail-closed parser is the
  // only shape authority and the empty collection is a shared constant.
  const validatedRailMotions = parsePhysicPaintRotoRailMotions(railMotions);
  const validatedIncomingBreaks = parsePhysicPaintRotoIncomingInterpolationBreakKeyIds(incomingInterpolationBreakKeyIds, validated);
  return encodeValidatedPhysicPaintRotoPhysicalContent(
    validated,
    interpolation,
    validatedLoopClips,
    validatedIncomingBreaks,
    validatedGroupOverrides,
    validatedRailMotions,
  );
}

/**
 * G-52-6: fingerprint a raster payload by a content TOKEN, never the full
 * bytes. Reveal-baked keys carry multi-MB WebP payloads and this fingerprint
 * is recomputed at every parse, mutation commit, bridge payload sync + parent
 * canonical re-verification, and per undo/redo live-authority check —
 * concatenating the payload cost ~10s per reveal rail at open. Head+tail+length
 * is O(1) and change-safe for same-encoder WebP output: deflate streams have no
 * resync points, so any content change cascades to the tail (mirrors the
 * bytes-token idiom of previewRenderer.ts:114 /
 * physicPaintStore._trackContentRevision).
 */
function encodeCanonicalBytesPayload(bytes: Uint8Array): string {
  return `d${buildFrameBytesToken(bytes)};`;
}

function encodeCanonicalRecordPayloadTerm(
  payload: PhysicPaintRotoRealKeyPayload,
  encodePayloadBytes: (bytes: Uint8Array) => string,
): string {
  /**
   * 52.2-02 (D-07): one raster-carrier term per record — the media reference
   * (`relativePath` + `digest`) for a persisted record, the byte content token
   * for a runtime one. Keeping the byte branch byte-for-byte as it was means
   * no existing revision value moves.
   */
  const media = payload.media;
  if (media !== undefined) {
    return `m${encodeCanonicalString(media.relativePath)}${encodeCanonicalString(media.digest)};`;
  }
  const bytes = payload.bytes;
  return bytes === undefined ? 'u;' : encodePayloadBytes(bytes);
}

/**
 * 59-24 (WR-05): the ONE canonical ordering law for every sorted collection.
 *
 * UTF-16 code-unit order. The accepted rail/key ids are ASCII, and for ASCII
 * UTF-16 code-unit order is identical to UTF-8 byte order — exactly the
 * comparison Rust's `str::cmp` performs in
 * `app/src-tauri/src/services/script_library.rs`. A collation-based order
 * (case folding, punctuation weighting) would give the same document two
 * revisions and therefore two persistence identities.
 */
function compareCanonicalIds(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function encodeCanonicalRealKeyRecordsTerm(
  source: readonly PhysicPaintRotoRealKeyRecord[],
  encodePayloadBytes: (bytes: Uint8Array) => string,
): string {
  const ordered = [...source].sort((a, b) => compareCanonicalIds(a.keyId, b.keyId));
  const encoded = ordered.map((record) => [
    encodeCanonicalString(record.keyId),
    encodeCanonicalNumber(record.appFrame),
    encodeCanonicalNumber(record.payload.frameIndex),
    encodeCanonicalNumber(record.payload.appFrame),
    encodeCanonicalRecordPayloadTerm(record.payload, encodePayloadBytes),
    encodeCanonicalOptionalNumber(record.payload.width),
    encodeCanonicalOptionalNumber(record.payload.height),
  ].join('')).join('');
  return `${ordered.length}:${encoded}`;
}

/**
 * 59-01 (REL-02): canonical project-equality term order. ADDITIVE ONLY —
 * every term is appended in this exact sequence in both languages, and the
 * shared golden fixture (`app/src/lib/__fixtures__/railMotionCanonical.golden.json`)
 * pins the two encodings term-for-term:
 *
 *   records
 *   group-overrides     (non-empty only)
 *   interpolation
 *   mode
 *   loops               (non-empty only)
 *   rail-motions        (non-empty only — Phase 59 motion collection)
 *   incoming-breaks     (non-empty only)
 *   capacity
 *   motion
 *   background
 *   selection
 *   cursor
 *
 * This function emits the content half; `buildPhysicPaintRotoProjectEqualitySource`
 * appends the document half (capacity … cursor). The Rust mirror is
 * `canonical_physical_source` in app/src-tauri/src/services/script_library.rs.
 */
function encodeValidatedPhysicPaintRotoPhysicalContent(
  records: readonly PhysicPaintRotoRealKeyRecord[],
  interpolation: PhysicPaintRotoInterpolationState,
  loopClips: readonly PhysicPaintRotoLoopClip[],
  incomingInterpolationBreakKeyIds: readonly string[],
  groupOverrideRecords: readonly PhysicPaintRotoRealKeyRecord[] = [],
  railMotions: readonly PhysicPaintRotoRailMotionRecord[] = PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY,
  encodePayloadBytes: (bytes: Uint8Array) => string = encodeCanonicalBytesPayload,
): string {
  const encodeRecords = (source: readonly PhysicPaintRotoRealKeyRecord[]) =>
    encodeCanonicalRealKeyRecordsTerm(source, encodePayloadBytes);
  return [
    `records:${encodeRecords(records)}`,
    ...(groupOverrideRecords.length > 0 ? [`group-overrides:${encodeRecords(groupOverrideRecords)}`] : []),
    `interpolation:${validatedBoolean(interpolation.enabled)}`,
    `mode:${encodeCanonicalString(interpolation.mode)}`,
    // D-29 compatibility: the empty Loop Clip collection is semantically
    // identical to a pre-Phase-43 document with no loopClips member, so it
    // contributes NO term — v0.8.1 documents keep their legacy revision and
    // load with no migration. Any non-empty collection joins the fingerprint.
    ...(loopClips.length > 0 ? [`loops:${encodeCanonicalLoopClips(loopClips)}`] : []),
    // 59-03 (MOTN-12): the rail-motion collection occupies the ordinal reserved
    // between `loops:` and `incoming-breaks:` in 59-01. Same D-29 idiom as
    // Loop Clips: the empty collection is semantically identical to a
    // pre-Phase-59 document with no railMotions member, so it contributes NO
    // term and every existing project value keeps its exact revision.
    ...(railMotions.length > 0 ? [`rail-motions:${encodeCanonicalRailMotions(railMotions)}`] : []),
    ...(incomingInterpolationBreakKeyIds.length > 0
      ? [`incoming-breaks:${encodeCanonicalIncomingInterpolationBreakKeyIds(incomingInterpolationBreakKeyIds)}`]
      : []),
  ].join('');
}

/**
 * 59-01 (REL-02): the canonical project-equality SOURCE (pre-fingerprint).
 *
 * The cross-language golden fixture freezes this string so the Rust mirror can
 * report a term-level diff instead of an opaque hash mismatch, and the parity
 * tests compare it byte-for-byte. `buildPhysicPaintRotoProjectEquality` is the
 * fingerprint of exactly this string; the extraction is pure.
 */
export function buildPhysicPaintRotoProjectEqualitySource(value: unknown): string {
  const document = parsePhysicPaintRotoPhysicalDocument(value);
  return [
    // The content encoding already covers the Loop Clip collection (Q1), so
    // two documents differing only in loops never share a save-cache key.
    encodePhysicPaintRotoPhysicalContent(
      document.realKeyRecords,
      document.interpolation,
      document.loopClips,
      document.incomingInterpolationBreakKeyIds,
      document.groupOverrideRecords,
      document.railMotions,
    ),
    `capacity:${encodeCanonicalNumber(document.capacity)}`,
    `motion:${encodeCanonicalNumber(document.scriptMotion.deformation)}${encodeCanonicalNumber(document.scriptMotion.position)}${document.scriptMotion.rotation ? encodeCanonicalNumber(document.scriptMotion.rotation) : ''}${document.scriptMotion.scale ? encodeCanonicalNumber(document.scriptMotion.scale) : ''}`,
    `background:${encodeCanonicalBackground(document.background)}`,
    `selection:${document.selectedKeyId === null ? 'null;' : encodeCanonicalString(document.selectedKeyId)}`,
    `cursor:${encodeCanonicalNumber(document.cursorAppFrame)}`,
  ].join('');
}

/** Build the broader persisted equality fingerprint for one complete layer. */
export function buildPhysicPaintRotoProjectEquality(value: unknown): string {
  return `project-${hashCanonicalPhysicalValue(buildPhysicPaintRotoProjectEqualitySource(value))}`;
}

/**
 * Canonical Loop Clip encoding shared by persisted project equality and (in
 * Plan 43-01 Task 2) the content revision fingerprint. Clips are ordered by
 * stable `loopId`; `sourceKeyIds` encode in persisted order (order is the
 * cycle definition, not a sort key).
 */
function encodeCanonicalIncomingInterpolationBreakKeyIds(keyIds: readonly string[]): string {
  const ordered = [...keyIds].sort(compareCanonicalIds);
  return `${ordered.length}:${ordered.map(encodeCanonicalString).join('')}`;
}

/**
 * Canonical rail-motion collection encoding (Phase 59, MOTN-12).
 *
 * Deterministic by construction: records are sorted by `railId`, channels keep
 * their stored canonical order (the model's fixed channel order), and each
 * channel's keys are already frame-ascending from the canonicalizing parser.
 * Input array order therefore never changes the revision.
 *
 * The collection is length-prefixed like every other canonical collection, and
 * the caller emits the whole term ONLY when the collection is non-empty (D-29
 * idiom), so a pre-Phase-59 document keeps its exact revision.
 */
function encodeCanonicalRailMotions(records: readonly PhysicPaintRotoRailMotionRecord[]): string {
  const ordered = [...records].sort((left, right) => compareCanonicalIds(left.railId, right.railId));
  const encoded = ordered.map((record) => [
    encodeCanonicalString(record.railId),
    encodeCanonicalString(record.anchorKeyId),
    `${record.channels.length}:`,
    ...record.channels.flatMap((channel) => [
      // 261108-gh0: ONE byte order on both sides: channel id, wiggle number,
      // wiggleGlobal boolean, key count, keys. Rust's canonical_rail_motions
      // emits the same four leading terms or the prepare gate rejects a save.
      encodeCanonicalString(channel.id),
      encodeCanonicalNumber(channel.wiggle),
      validatedBoolean(channel.wiggleGlobal),
      `${channel.keys.length}:`,
      ...channel.keys.flatMap((key) => [
        encodeCanonicalNumber(key.frame),
        encodeCanonicalNumber(key.value),
        encodeCanonicalString(key.easing),
        encodeCanonicalNumber(key.wiggle),
      ]),
    ]),
  ].join('')).join('');
  return `${ordered.length}:${encoded}`;
}

function encodeCanonicalLoopClips(loopClips: readonly PhysicPaintRotoLoopClip[]): string {
  const ordered = [...loopClips].sort((a, b) => compareCanonicalIds(a.loopId, b.loopId));
  const encoded = ordered.map((clip) => {
    // 260921-c7x: the lifecycle block is emitted UNCONDITIONALLY, resolved
    // through the single lifecycle authority. Emitting it only when the stored
    // record carried one made a lifecycle-less clip and its normalized
    // counterpart encode as two different documents — one collection, two
    // revisions (the physical-edit settlement mismatch root).
    const lifecycle = resolvePhysicPaintRotoLoopClipLifecycle(clip);
    return [
      encodeCanonicalString(clip.loopId),
      encodeCanonicalNumber(clip.placementStart),
      `ids:${clip.sourceKeyIds.length}:`,
      ...clip.sourceKeyIds.map(encodeCanonicalString),
      clip.repeat === 'infinity' ? encodeCanonicalString('infinity') : encodeCanonicalNumber(clip.repeat),
      encodeCanonicalString(clip.mode),
      // 52-01 (D-03): the rail-kind discriminator joins the fingerprint when
      // present — a reveal rail and a playscript rail with identical cycles are
      // distinct content.
      ...(clip.railKind !== undefined ? [encodeCanonicalString(clip.railKind)] : []),
      // 43-06 provenance joins the fingerprint when present (all-or-nothing).
      ...(clip.scriptId !== undefined
        ? [
            encodeCanonicalString(clip.scriptId),
            encodeCanonicalNumber(clip.motion!.deformation),
            encodeCanonicalNumber(clip.motion!.position),
            // 261030-ey9: conditional terms — the Rust encoder appends the
            // identical pair at the identical ordinal, gated on nonzero.
            ...(clip.motion!.rotation ? [encodeCanonicalNumber(clip.motion!.rotation)] : []),
            ...(clip.motion!.scale ? [encodeCanonicalNumber(clip.motion!.scale)] : []),
            encodeCanonicalString(clip.overrideColor ?? ''),
          ]
        : []),
      // 261030-ey9: photoWiggle is deliberately NOT a canonical term (colorize
      // precedent) — the baked key bytes already distinguish the rails, and the
      // flag is creation-only. A future toggle-on-existing-rail edit must add
      // the term here AND at the identical ordinal in the Rust encoder.
      //
      // `keyScriptEdits` is deliberately EXCLUDED too, for the same reason:
      // every write accompanies a re-bake that changes the key bytes, so the
      // payload content token already moves the revision. Adding a term here
      // would force an identical-ordinal Rust mirror in
      // app/src-tauri/src/services/script_library.rs and move every existing
      // rail's revision.
      //
      // 261030-v1t: `paintSeedVariation` is deliberately EXCLUDED for the same
      // creation-only reason — every write accompanies a re-bake that moves the
      // key bytes.
      encodeCanonicalString(lifecycle.syncState),
      encodeCanonicalString(lifecycle.provenanceState),
      encodeCanonicalNumber(lifecycle.phaseOrigin),
      encodeCanonicalNumber(lifecycle.originalEndExclusive),
      `ranges:${lifecycle.visibleRanges.length}:`,
      ...lifecycle.visibleRanges.flatMap((range) => [
        encodeCanonicalNumber(range.start),
        encodeCanonicalNumber(range.endExclusive),
      ]),
      `overrides:${lifecycle.frameOverrides.length}:`,
      ...lifecycle.frameOverrides.flatMap((override) => [
        encodeCanonicalNumber(override.appFrame),
        encodeCanonicalString(override.keyId),
      ]),
    ].join('');
  }).join('');
  return `${ordered.length}:${encoded}`;
}

function validatePhysicPaintRotoGroupReferences(
  loopClips: readonly PhysicPaintRotoLoopClip[],
  records: readonly PhysicPaintRotoRealKeyRecord[],
  groupOverrideRecords: readonly PhysicPaintRotoRealKeyRecord[],
  capacity: number,
): void {
  const ordinaryKeyIds = new Set(records.map((record) => record.keyId));
  const recordsById = new Map(groupOverrideRecords.map((record) => [record.keyId, record]));
  const referencedOverrideKeyIds = new Set(loopClips.flatMap((clip) => clip.frameOverrides?.map((override) => override.keyId) ?? []));
  for (const record of groupOverrideRecords) {
    if (ordinaryKeyIds.has(record.keyId)) {
      throw new Error(`PhysicPaintRotoPhysicalDocument: Group override reuses ordinary keyId "${record.keyId}".`);
    }
    if (!referencedOverrideKeyIds.has(record.keyId)) {
      throw new Error(`PhysicPaintRotoPhysicalDocument: unreferenced Group override "${record.keyId}".`);
    }
  }
  for (const clip of loopClips) {
    if (clip.syncState === undefined) continue;
    if (clip.originalEndExclusive! > capacity) {
      throw new Error(`PhysicPaintRotoPhysicalDocument: Group "${clip.loopId}" exceeds capacity.`);
    }
    for (const override of clip.frameOverrides!) {
      const record = recordsById.get(override.keyId);
      if (!record || record.appFrame !== override.appFrame) {
        throw new Error(`PhysicPaintRotoPhysicalDocument: Group "${clip.loopId}" override reference mismatch.`);
      }
      if (clip.sourceKeyIds.includes(override.keyId)) {
        throw new Error(`PhysicPaintRotoPhysicalDocument: Group "${clip.loopId}" override reuses source identity.`);
      }
    }
  }

  for (let leftIndex = 0; leftIndex < loopClips.length; leftIndex += 1) {
    const left = loopClips[leftIndex];
    const leftIds = new Set(left.sourceKeyIds);
    for (let rightIndex = leftIndex + 1; rightIndex < loopClips.length; rightIndex += 1) {
      const right = loopClips[rightIndex];
      const overlaps = right.sourceKeyIds.some((keyId) => leftIds.has(keyId));
      if (!overlaps) continue;
      const identicalOrderedCycle = left.sourceKeyIds.length === right.sourceKeyIds.length
        && left.sourceKeyIds.every((keyId, index) => right.sourceKeyIds[index] === keyId);
      if (!identicalOrderedCycle) {
        throw new Error('PhysicPaintRotoPhysicalDocument: ambiguous source sharing between Groups.');
      }
    }
  }
}

/**
 * Reconstruct and freeze one complete physical layer document. The persisted
 * revision is checked against canonical content before any caller can publish
 * the candidate.
 *
 * `payloadMode` (52.2-02, D-07) selects the payload shape for BOTH persisted
 * roto collections: the default `'runtime'` keeps every existing caller
 * parsing bytes-carrying in-memory records, while the on-disk door selects
 * `'reference-only'` so a layer sub-file carrying an inline raster payload in
 * either collection is refused. There is no separate group-override validator:
 * a group override is the same record type parsed by the same collection
 * parser, which is what makes the dual-collection coverage structural.
 */
export function parsePhysicPaintRotoPhysicalDocument(
  value: unknown,
  payloadMode: PhysicPaintRotoPayloadMode = 'runtime',
): PhysicPaintRotoPhysicalDocument {
  if (!isRecord(value) || !hasOnlyAllowedKeys(value, PHYSIC_PAINT_ROTO_PHYSICAL_DOCUMENT_KEYS)) {
    throw new Error('PhysicPaintRotoPhysicalDocument: unknown or missing document members.');
  }
  if (!Number.isInteger(value.capacity) || (value.capacity as number) < 1) {
    throw new Error('PhysicPaintRotoPhysicalDocument: capacity must be a positive integer.');
  }
  const capacity = value.capacity as number;
  const state = parsePhysicPaintRotoPhysicalState({
    realKeyRecords: value.realKeyRecords,
    interpolation: value.interpolation,
    scriptMotion: value.scriptMotion,
  }, capacity, payloadMode);
  if (value.background !== null && !isPhysicPaintRotoBackground(value.background)) {
    throw new Error('PhysicPaintRotoPhysicalDocument: invalid background metadata.');
  }
  if (value.selectedKeyId !== null && !isBoundedKeyId(value.selectedKeyId)) {
    throw new Error('PhysicPaintRotoPhysicalDocument: selectedKeyId must be null or a bounded identity.');
  }
  if (!isNonNegativeInteger(value.cursorAppFrame) || value.cursorAppFrame >= capacity) {
    throw new Error('PhysicPaintRotoPhysicalDocument: cursorAppFrame is outside physical capacity.');
  }
  if (!isNonEmptyString(value.revision) || value.revision.length > PHYSIC_PAINT_ROTO_REVISION_MAX_LENGTH) {
    throw new Error('PhysicPaintRotoPhysicalDocument: revision must be a bounded non-empty string.');
  }
  const selectedRecord = value.selectedKeyId === null
    ? null
    : state.realKeyRecords.find((record) => record.keyId === value.selectedKeyId) ?? null;
  if (value.selectedKeyId !== null && selectedRecord === null) {
    throw new Error('PhysicPaintRotoPhysicalDocument: selectedKeyId does not exist in realKeyRecords.');
  }
  if (selectedRecord && selectedRecord.appFrame !== value.cursorAppFrame) {
    throw new Error('PhysicPaintRotoPhysicalDocument: selected identity and cursorAppFrame disagree.');
  }
  // loopClips is the first genuinely optional document member (D-29): absent
  // means the empty collection (v0.8.1-shaped documents load with no
  // migration); present means parsed fail-closed.
  const loopClips = value.loopClips === undefined
    ? PHYSIC_PAINT_ROTO_LOOP_CLIPS_EMPTY
    : parsePhysicPaintRotoLoopClips(value.loopClips);
  // railMotions joins loopClips as an optional persisted member (Phase 59,
  // MOTN-12): absent means the shared frozen empty collection, so every
  // pre-Phase-59 document loads with no migration; present means parsed
  // fail-closed by the model's single shape authority.
  const rawRailMotions = value['railMotions'];
  const railMotions = rawRailMotions === undefined
    ? PHYSIC_PAINT_ROTO_RAIL_MOTIONS_EMPTY
    : parsePhysicPaintRotoRailMotions(rawRailMotions);
  const groupOverrideRecords = value.groupOverrideRecords === undefined
    ? Object.freeze([] as PhysicPaintRotoRealKeyRecord[])
    : parsePhysicPaintRotoRealKeyRecordCollection(value.groupOverrideRecords, capacity, payloadMode);
  validatePhysicPaintRotoGroupReferences(loopClips, state.realKeyRecords, groupOverrideRecords, capacity);
  const incomingInterpolationBreakKeyIds = value.incomingInterpolationBreakKeyIds === undefined
    ? PHYSIC_PAINT_ROTO_INCOMING_INTERPOLATION_BREAK_KEY_IDS_EMPTY
    : parsePhysicPaintRotoIncomingInterpolationBreakKeyIds(
        value.incomingInterpolationBreakKeyIds,
        state.realKeyRecords,
      );
  const revision = buildPhysicPaintRotoPhysicalRevision(
    state.realKeyRecords,
    state.interpolation,
    loopClips,
    incomingInterpolationBreakKeyIds,
    groupOverrideRecords,
    railMotions,
  );
  if (value.revision !== revision) {
    // 52.1 clean break (D-01/D-06 one-way): the pre-bytes dataUrl revision
    // shapes are unsupported — no legacy acceptance, no migration.
    throw new Error('PhysicPaintRotoPhysicalDocument: canonical revision mismatch.');
  }
  // 260923-bcm: ALWAYS emit the normalized grain scale (the guard above
  // already refused an out-of-range member, so only absence reaches ?? 1).
  // quick 261222-tgt: the paper emboss follows the same normalization (?? 0.3).
  const background = value.background === null
    ? null
    : Object.freeze({
        ...value.background,
        grainScale: (value.background as { grainScale?: number }).grainScale ?? 1,
        paperEmboss: (value.background as { paperEmboss?: number }).paperEmboss ?? 0.3,
      }) as PhysicPaintRotoBackgroundMetadata;
  return Object.freeze({
    capacity,
    realKeyRecords: state.realKeyRecords,
    groupOverrideRecords,
    interpolation: state.interpolation,
    scriptMotion: state.scriptMotion,
    background,
    selectedKeyId: value.selectedKeyId,
    cursorAppFrame: value.cursorAppFrame,
    revision,
    loopClips,
    railMotions,
    incomingInterpolationBreakKeyIds,
  });
}

function encodeCanonicalBackground(value: PhysicPaintRotoBackgroundMetadata | null): string {
  if (value === null) return 'null;';
  return [
    encodeCanonicalString(value.background),
    encodeCanonicalNumber(value.grainStrength),
    value.color === undefined ? 'u;' : encodeCanonicalString(value.color),
    // 260923-bcm: the scale is part of the persisted equality fingerprint.
    encodeCanonicalNumber(value.grainScale ?? 1),
    // quick 261222-tgt: the paper emboss is part of the persisted equality
    // fingerprint (absent reads as default 0.3).
    encodeCanonicalNumber(value.paperEmboss ?? 0.3),
  ].join('');
}