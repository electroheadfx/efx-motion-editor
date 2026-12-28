/**
 * aquarelleBrushResponses — the saved user brush-response store
 * (quick 261202-m70).
 *
 * WHAT THIS OWNS
 *   · `savedBrushResponses`        — the saved entries in display order.
 *   · `savedBrushResponsesRevision` — a monotonic counter bumped once per REAL
 *                                    change; the cross-realm payload's staleness
 *                                    key (the `aquarelleBrushCatalog` precedent).
 *   · the mutation port            — the Studio child sends save/rename/delete
 *                                    through it; the main realm answers (the
 *                                    Rust home catalog lands in Task 3).
 *
 * TRUTH SOURCE
 *   The Rust home catalog is the machine truth; this store is the renderer's
 *   mirror. Replace-only by construction — nothing here appends.
 *
 * The capture half lives HERE: `saveBrushResponse` reads the live record state
 * and sends the visible Brush size as an INTEGER in 1..512 (the derived
 * `aquarellePaintSizePx()` readout is a float), the fixed Grain row plus every
 * Paint-tab row the active tool rendered, and the bound texture id. A custom
 * (`wc/custom-*`) texture is refused before any port call — a saved response
 * may bind only a tip every machine ships.
 *
 * Preact signals only (no `useState`); every setter compares before writing and
 * is idempotent — a repeated payload application bumps nothing.
 */

import { batch, signal, type ReadonlySignal } from '@preact/signals';
import { BRUSH_PRESETS } from '@efxlab/efx-watercolor';
import type { AquarelleTool } from '@efxlab/efx-watercolor/payload';
import {
  SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS,
  type PhysicPaintBrushResponseDraft,
  type PhysicPaintSavedBrushResponse,
} from '../types/physicPaint';
import {
  PAINT_SIZE_MAX_PX,
  PAINT_SIZE_MIN_PX,
} from '../components/physic-paint/engine/aquarelleBrushSize';
import {
  activeSavedResponseId,
  aquarelleActiveTool,
  aquarelleParams,
  aquarelleSelectedMediumId,
  aquarelleSelectedTextureId,
  aquarelleSelectedTipId,
  aquarellePaintSizePx,
} from '../components/physic-paint/view/aquarelleRecordState';
import { visibleAquarelleParamRows } from '../components/physic-paint/view/aquarelleParamVisibility';
import { isBundledBrushTipId } from './builtinBrushTips';

/** The shared wire bounds the Rust validator states (design law 11). */
const ID_PATTERN = /^resp-[a-z0-9-]{8,56}$/;
const BASE_PRESET_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const PARAMS_MAX_KEYS = 40;
/** The longest bundled texture id the wire accepts. */
const TEXTURE_ID_MAX_CHARS = 128;
const RESPONSE_TOOLS: readonly PhysicPaintSavedBrushResponse['tool'][] = Object.freeze([
  'brush',
  'watercolor',
  'water',
]);

/** Names count CODE POINTS — the same unit as Rust's `chars().count()` (WR-02). */
function nameCharCount(value: string): number {
  return [...value].length;
}

const savedBrushResponsesSignal = signal<readonly PhysicPaintSavedBrushResponse[]>([]);
const savedBrushResponsesRevisionSignal = signal(0);

/** The saved entries, read-only (mutate via the setters). */
export const savedBrushResponses: ReadonlySignal<readonly PhysicPaintSavedBrushResponse[]> =
  savedBrushResponsesSignal;

/** How many real saved-response changes this realm has recorded. */
export const savedBrushResponsesRevision: ReadonlySignal<number> =
  savedBrushResponsesRevisionSignal;

/**
 * The main realm's installed transport: every real change pushes the snapshot
 * a Studio needs (the `_setBrushCatalogPublisher` precedent). Default no-op —
 * unit tests and the Studio opt in.
 */
export type BrushResponsesPublisher = () => void;
let brushResponsesPublisher: BrushResponsesPublisher = () => {};

/** Install the one publisher every real change calls; returns the previous one. */
export function _setBrushResponsesPublisher(
  publisher: BrushResponsesPublisher,
): BrushResponsesPublisher {
  const previous = brushResponsesPublisher;
  brushResponsesPublisher = publisher;
  return previous;
}

export type BrushResponseMutationVerdict = { ok: boolean; reason?: string };

export type BrushResponseMutation =
  | { operation: 'save'; entry: PhysicPaintBrushResponseDraft }
  | { operation: 'rename'; id: string; name: string }
  | { operation: 'delete'; id: string };

export type BrushResponseMutationPort = (
  mutation: BrushResponseMutation,
) => Promise<BrushResponseMutationVerdict>;

let brushResponseMutationPort: BrushResponseMutationPort | null = null;

/** Install the one mutation port (Task 3's bridge); returns the previous one. */
export function _setBrushResponsesMutationPort(
  port: BrushResponseMutationPort | null,
): BrushResponseMutationPort | null {
  const previous = brushResponseMutationPort;
  brushResponseMutationPort = port;
  return previous;
}

/** The saved entries the active tool lists (never the Eraser). */
export function savedBrushResponsesForTool(
  tool: AquarelleTool,
): PhysicPaintSavedBrushResponse[] {
  if (tool === 'lift') return [];
  return savedBrushResponsesSignal.value.filter((entry) => entry.tool === tool);
}

function sameSavedEntry(
  a: PhysicPaintSavedBrushResponse,
  b: PhysicPaintSavedBrushResponse,
): boolean {
  if (a === b) return true;
  if (
    a.id !== b.id
    || a.tool !== b.tool
    || a.name !== b.name
    || a.sizePx !== b.sizePx
    || a.textureId !== b.textureId
    || a.basePresetId !== b.basePresetId
  ) {
    return false;
  }
  const aKeys = Object.keys(a.params);
  const bKeys = Object.keys(b.params);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (a.params[key] !== b.params[key]) return false;
  }
  return true;
}

function listsEqual(
  next: readonly PhysicPaintSavedBrushResponse[],
  current: readonly PhysicPaintSavedBrushResponse[],
): boolean {
  return (
    next.length === current.length
    && next.every((entry, index) => sameSavedEntry(entry, current[index]!))
  );
}

/**
 * Write a replacement list and bump the revision once, WITHOUT publishing.
 * Returns whether anything changed. The apply path and the public replace both
 * funnel through here so the counter and the publisher cannot drift.
 */
function writeSavedBrushResponses(
  entries: readonly PhysicPaintSavedBrushResponse[],
): boolean {
  if (listsEqual(entries, savedBrushResponsesSignal.value)) return false;
  batch(() => {
    savedBrushResponsesSignal.value = [...entries];
    savedBrushResponsesRevisionSignal.value += 1;
  });
  return true;
}

/**
 * Replace the whole saved set (boot scan / cross-realm payload). Never appends:
 * a structural no-op keeps the stored references and writes nothing, so a
 * repeated payload publishes nothing. One real replacement = one bump + one
 * publish.
 */
export function replaceSavedBrushResponses(
  entries: readonly PhysicPaintSavedBrushResponse[],
): void {
  if (writeSavedBrushResponses(entries)) brushResponsesPublisher();
}

/** One cross-realm snapshot; the revision is the staleness key. */
export interface BrushResponsesPayload {
  revision: number;
  entries: PhysicPaintSavedBrushResponse[];
}

/** Project the store onto the wire payload (fresh objects, detached from the store). */
export function buildBrushResponsesPayload(): BrushResponsesPayload {
  return {
    revision: savedBrushResponsesRevisionSignal.value,
    entries: savedBrushResponsesSignal.value.map((entry) => ({
      ...entry,
      params: { ...entry.params },
    })),
  };
}

function validSavedEntry(raw: unknown): PhysicPaintSavedBrushResponse | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const id = record.id;
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) return null;
  const tool = record.tool;
  if (
    typeof tool !== 'string'
    || !(RESPONSE_TOOLS as readonly string[]).includes(tool)
  ) {
    return null;
  }
  const name = record.name;
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  if (
    trimmed.length === 0
    || nameCharCount(trimmed) > SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS
  ) {
    return null;
  }
  const sizePx = record.sizePx;
  if (
    typeof sizePx !== 'number'
    || !Number.isInteger(sizePx)
    || sizePx < PAINT_SIZE_MIN_PX
    || sizePx > PAINT_SIZE_MAX_PX
  ) {
    return null;
  }
  const rawParams = record.params;
  if (rawParams === null || typeof rawParams !== 'object' || Array.isArray(rawParams)) {
    return null;
  }
  const keys = Object.keys(rawParams);
  if (keys.length > PARAMS_MAX_KEYS) return null;
  const params: Record<string, number> = {};
  for (const key of keys) {
    const value = (rawParams as Record<string, unknown>)[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    params[key] = value;
  }
  const textureId = record.textureId;
  if (textureId !== null) {
    if (typeof textureId !== 'string') return null;
    if (textureId.length > TEXTURE_ID_MAX_CHARS) return null;
    if (!isBundledBrushTipId(textureId)) return null;
  }
  const basePresetId = record.basePresetId;
  if (
    basePresetId !== undefined
    && (typeof basePresetId !== 'string' || !BASE_PRESET_ID_PATTERN.test(basePresetId))
  ) {
    return null;
  }
  return {
    id,
    tool: tool as PhysicPaintSavedBrushResponse['tool'],
    name: trimmed,
    sizePx,
    params,
    textureId,
    ...(basePresetId !== undefined ? { basePresetId } : {}),
  };
}

function isBrushResponsesPayload(payload: unknown): payload is BrushResponsesPayload {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return false;
  }
  const record = payload as Record<string, unknown>;
  const revision = record.revision;
  if (
    typeof revision !== 'number'
    || !Number.isInteger(revision)
    || revision < 0
  ) {
    return false;
  }
  return Array.isArray(record.entries);
}

/**
 * The STUDIO realm's application path: drop a stale revision, adopt the
 * payload revision, and NEVER publish — the owner publishes.
 *
 * Layering: the production caller (`usePhysicsPaintParentBridge`) runs the
 * strict `isPhysicPaintBrushResponsesPayload` guard FIRST, so a payload with
 * any malformed entry is already refused whole there and never reaches this
 * function. The per-entry filtering below only matters for direct/defensive
 * callers; it cannot widen what the strict guard admits.
 */
export function applyBrushResponsesPayload(payload: unknown): void {
  if (!isBrushResponsesPayload(payload)) return;
  if (payload.revision < savedBrushResponsesRevisionSignal.value) return;
  const entries: PhysicPaintSavedBrushResponse[] = [];
  for (const raw of payload.entries) {
    const entry = validSavedEntry(raw);
    if (entry !== null) entries.push(entry);
  }
  batch(() => {
    writeSavedBrushResponses(entries);
    // Adopt the owner's count: a local bump above is superseded here.
    if (savedBrushResponsesRevisionSignal.value !== payload.revision) {
      savedBrushResponsesRevisionSignal.value = payload.revision;
    }
  });
}

/** Reset every saved-response signal to empty (tests and explicit rebuilds). */
export function resetSavedBrushResponses(): void {
  if (savedBrushResponsesSignal.value.length === 0) {
    if (savedBrushResponsesRevisionSignal.value !== 0) {
      savedBrushResponsesRevisionSignal.value = 0;
    }
    return;
  }
  batch(() => {
    savedBrushResponsesSignal.value = [];
    savedBrushResponsesRevisionSignal.value = 0;
  });
}

/**
 * Capture the active tool's visible settings (design law 7): the fixed Grain
 * row plus every row the Paint tab renders for the tool at save time, deduped,
 * values = the canonical stored values.
 */
function captureVisibleParamValues(tool: AquarelleTool): Record<string, number> {
  const live = aquarelleParams.value;
  const params: Record<string, number> = { granulation: live.granulation };
  for (const row of visibleAquarelleParamRows(tool, aquarelleSelectedMediumId.value)) {
    if (row.key === 'granulation') continue;
    params[row.key] = live[row.key];
  }
  return params;
}

/**
 * Save the active tool's full visible settings under `name`. Resolves false
 * without a port, for the Eraser, for the Blender (quick 261225-hvk: no
 * save surface), for an empty or overlong name and for a custom texture — no
 * mutation is sent in any refusal, so an overlong name never round-trips to
 * a generic `invalid-request`. The cap counts CODE POINTS, matching Rust
 * (WR-02). `sizePx` is the VISIBLE Brush size as an integer in 1..512 (the
 * derived readout is a float; never store it raw).
 */
export async function saveBrushResponse(name: string): Promise<boolean> {
  const tool = aquarelleActiveTool.value;
  // quick 261228-fmr: the photo-print tool is a recorded routing identity with
  // no save surface — the active tool's save family stays the three tools.
  if (tool === 'lift' || tool === 'blender' || tool === 'photoPrint') return false;
  const trimmed = name.trim();
  if (
    trimmed.length === 0
    || nameCharCount(trimmed) > SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS
  ) {
    return false;
  }
  const textureId = aquarelleSelectedTextureId.value;
  if (textureId !== null && !isBundledBrushTipId(textureId)) return false;
  const port = brushResponseMutationPort;
  if (port === null) return false;
  const sizePx = Math.min(
    PAINT_SIZE_MAX_PX,
    Math.max(PAINT_SIZE_MIN_PX, Math.round(aquarellePaintSizePx())),
  );
  const verdict = await port({
    operation: 'save',
    entry: {
      tool,
      name: trimmed,
      sizePx,
      params: captureVisibleParamValues(tool),
      textureId,
      basePresetId: captureBasePresetId(),
    },
  });
  return verdict.ok;
}

/**
 * The factory response a save is based on — the shared preview's identity.
 * A save of a landed user response inherits that response's base; otherwise
 * the active preset when it is a factory response, else the family's landing
 * brush. The fallback keeps every save previewable.
 */
function captureBasePresetId(): string {
  const savedId = activeSavedResponseId.peek();
  if (savedId !== null) {
    const saved = savedBrushResponsesSignal.peek().find((entry) => entry.id === savedId);
    if (saved?.basePresetId !== undefined) return saved.basePresetId;
  }
  const tip = aquarelleSelectedTipId.peek();
  if (tip !== null && BRUSH_PRESETS.some((preset) => preset.id === tip)) return tip;
  return 'bristle-round';
}

/** Rename one saved response; an empty or overlong name never reaches the port. */
export async function renameSavedBrushResponse(id: string, name: string): Promise<boolean> {
  const trimmed = name.trim();
  if (
    trimmed.length === 0
    || nameCharCount(trimmed) > SAVED_BRUSH_RESPONSE_NAME_MAX_CHARS
  ) {
    return false;
  }
  const port = brushResponseMutationPort;
  if (port === null) return false;
  const verdict = await port({ operation: 'rename', id, name: trimmed });
  return verdict.ok;
}

/** Delete one saved response by id. */
export async function deleteSavedBrushResponse(id: string): Promise<boolean> {
  const port = brushResponseMutationPort;
  if (port === null) return false;
  const verdict = await port({ operation: 'delete', id });
  return verdict.ok;
}
