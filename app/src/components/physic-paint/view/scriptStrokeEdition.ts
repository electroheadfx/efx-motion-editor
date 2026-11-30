// ============================================================
//  scriptStrokeEdition — the ONE script-edition seam shared by
//  the Water color select surface and the Brush Move surface
//  (quick 261023-g4p Task 2).
//
//  One selection signal, one drag signal, one geometry law, and
//  one keyboard consume law serve both modules. The watercolor
//  module re-exports the same signal objects by identity, so an
//  existing consumer can never diverge from the shared state.
//
//  SIGNAL DISCIPLINE (efx-preact-reactivity):
//    - every setter is compare-then-write;
//    - the keyboard helpers read `.peek()` only — they never
//      subscribe a render body;
//    - the signals are read by narrow leaves (the overlays and the
//      rail), never the Studio render body.
//
//  The port is a plain module variable (render-body ref-style
//  write), never a signal. The Studio registers the port for the
//  active module; a port that reports inactive refuses every key.
// ============================================================

import { computed, signal } from '@preact/signals';
import type { ScriptStrokeTransform } from './scriptStrokeTransform';

/** The shared transform type — adapters import it from here, never redeclare it. */
export type { ScriptStrokeTransform } from './scriptStrokeTransform';

/** Long polylines are decimated for rendering only (bounds use every point). */
export const MAX_POLYLINE_POINTS = 96;

/** Minimum hit/bounds pad — below this the outline of a thin pen is unclickable. */
export const MIN_STROKE_PAD_PX = 6;

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface ScriptStrokeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Canvas size the stroke point space is measured in (Studio working pixels). */
export interface ScriptStrokeSize {
  width: number;
  height: number;
}

/**
 * quick 261031-euf: the recorded paint tools. Display metadata only — the
 * filter, hit-test and geometry laws stay on `kind`. quick 261121-mtu added
 * the fifth payload tool (`watercolor`); it is additive, so every stored
 * brush/water/pen/lift row keeps its category.
 */
export type ScriptStrokeTool = 'brush' | 'watercolor' | 'water' | 'pen' | 'lift';

/**
 * 62-UAT: the stroke list's filter categories. The tool values are
 * hand-painted/ordinary rows; `vector` is a stroke CREATED by the vector pen
 * and `<tool>-vector` is a painted stroke later converted to a path. quick
 * 261121-mtu: `watercolor-vector` is its own category — mapping a converted
 * watercolor stroke onto `brush-vector` would conflate two brush families.
 * quick 261130-k7o: `emboss` is the relief family (a Cmd-painted Medium
 * stroke carrying the recorded `smoothRelief` marker). No `emboss-vector`
 * variant: a converted relief path keeps its vector identity.
 */
export type ScriptStrokeFilterValue =
  | ScriptStrokeTool
  | 'vector'
  | 'brush-vector'
  | 'watercolor-vector'
  | 'water-vector'
  | 'pen-vector'
  | 'emboss';

export interface SelectableScriptStroke {
  mutationId: number;
  pointsPx: CanvasPoint[];
  bounds: ScriptStrokeBounds;
  /** 261022-ujp: creation-order id, stable across restack/delete. */
  serial: number;
  /** 261022-ujp: 1-based position from the TOP of the paint stack. */
  stackPosition: number;
  /** 261022-ujp: number of strokes in this frame's stack. */
  stackTotal: number;
  /** 261022-ujp: the stroke's own colour — the selected box and badge wear it. */
  color: string;
  /**
   * 261029-eur: which STROKE KIND this entry is. 'lift' is the eraser stroke
   * (UI name "Eraser"); every other recorded tool is 'paint'. The kind drives
   * the filter, the drawn ribbon and the hit radius.
   */
  readonly kind: 'paint' | 'lift';
  /**
   * quick 261031-euf: the recorded paint tool — the stroke-list row's type
   * label and the finer tool filter. Display metadata only: no hit-test,
   * bounds or selection behavior reads it.
   */
  readonly tool: ScriptStrokeTool;
  /**
   * 62-UAT: true when the stroke carries a vector path (readable anchors).
   * Display metadata only — the row label and the fine filter read it; no
   * hit-test, bounds or selection behaviour does.
   */
  readonly vector: boolean;
  /**
   * 62-UAT: true only for a stroke CREATED by the vector pen. A converted
   * painted path is `vector` but not `vectorDrawn`.
   */
  readonly vectorDrawn: boolean;
  /**
   * quick 261031-euf: the recorded tip/brush id (lift strokes record their tip
   * in this same field). Shown through the tip-name resolution with a raw-id
   * fallback. Display metadata only.
   */
  readonly brushId: string;
  /**
   * quick 261031-euf: true only when a `toolOverrides` multiplier differs from
   * `NEUTRAL_TOOL_OVERRIDES` — the row's "Custom response" marker. Display
   * metadata only.
   */
  readonly customResponse: boolean;
  /**
   * quick 261130-k7o: true only for a recorded Cmd-held relief stroke (the
   * `smoothRelief` marker, Medium only); absent on ordinary strokes. Display
   * metadata only — the row's Emboss label and fine filter read it; no
   * hit-test, bounds or selection behaviour does.
   */
  readonly smoothRelief?: boolean;
  /**
   * quick 261130-rvr: true when the recorded `hidden` marker is set — the
   * stroke is filtered out of every render seam but stays listed, selectable
   * and undoable. Absent on a visible stroke. Display metadata only.
   */
  readonly hidden?: boolean;
  /**
   * 261029-eur: lift only — the drawn ribbon polygon in canvas px (closed by
   * the renderer with Z). Absent on paint entries.
   */
  readonly ribbonPx?: CanvasPoint[];
  /**
   * 261029-eur: lift only — the click/hit radius in canvas px, equal to the
   * band's maximum support (never the bare footprint radius). Absent on paint.
   */
  readonly hitRadiusPx?: number;
}

/** Rail Move/Select toggle. Compare-then-write. */
export const scriptSelectMode = signal(false);

/**
 * 261101-mvg: the Move/Edit "Preview stroke size" VIEW preference. Session/UI
 * state only — never written to the document, never part of the undo stack,
 * never persisted. OFF (the default, Eraser included) draws every stroke as
 * its thin centerline. Read by the Stroke settings header leaf and the
 * overlay leaf; NEVER the Studio render body (rule 5). Written by every
 * genuine Draft transition (Preview -> Draft, 2026-11-30).
 */
export const strokeSizePreview = signal(false);

/** Compare-then-write — 1000 identical calls notify zero times (rule 3). */
export function setStrokeSizePreview(on: boolean): void {
  if (strokeSizePreview.value === on) return;
  strokeSizePreview.value = on;
}

/**
 * 261101-o2m: the Move/Edit **Draft** VIEW mode. ON suspends ONLY the
 * watercolor engine re-render: every edit still commits to the script exactly
 * as today (and stays undoable), while the committed sheet keeps its last
 * rendered pixels. Session/UI state only — never written to the document,
 * never part of the undo stack, never persisted. Read by the Stroke settings
 * strip leaf (render), the cached-base leaf and the Studio event handlers
 * (`.peek()` only); NEVER the Studio render body (rule 5).
 */
export const draftMode = signal(false);

/**
 * 261101-o2m: the Draft CORRECTNESS invariant. True from the first committed
 * Draft divergence until a successful recompute lands; it is the reason Draft
 * may not be left (T-261101-o2m-08). Read only by the setter guard, the
 * settle seam and the cross-realm publisher effect — never by a leaf.
 */
export const draftPixelsDirty = signal(false);

/** Compare-then-write — 1000 identical calls notify zero times (rule 3). */
export function setDraftPixelsDirty(on: boolean): void {
  if (draftPixelsDirty.value === on) return;
  draftPixelsDirty.value = on;
}

/**
 * Entering Draft is a compare-then-write. LEAVING it is refused while
 * `draftPixelsDirty` is set: the settle is the only path that clears dirty and
 * then flips this switch, so no caller — the strip, an exit, the D-07 open
 * reset — can reach Draft OFF over stale pixels.
 *
 * 61-18 (D-16, T-61-61): leaving is ALSO refused while the `wireframeMode`
 * latch is on. Wireframe GENERALISES Draft — never a second engine-suppression
 * path — and it only holds while Draft holds: the capture gate opens on Draft
 * OFF, so a leave behind the construction view would let the sheet be
 * captured, reset and re-baked. The OFF transition clears the latch FIRST and
 * then settles Draft, which is why the intended exit still completes.
 *
 * A refused leave is a silent no-op (nothing is written, nobody is notified).
 *
 * 2026-11-30 (artist): Draft OWNS the two Watercolor view preferences. Every
 * GENUINE transition drives them as Preview = Draft and the cache eye =
 * !Draft: Draft ON hides the committed sheet (so the draft edits read on
 * their own), Draft OFF shows it again. The forcing is one-shot: both
 * controls stay clickable, and a REFUSED leave writes nothing, so it forces
 * nothing either.
 */
export function setDraftMode(on: boolean): void {
  if (!on && (draftPixelsDirty.value || wireframeMode.peek())) return;
  if (draftMode.value === on) return;
  draftMode.value = on;
  setStrokeSizePreview(on);
  setFrozenCacheVisible(!on);
}

/**
 * 61-13 (D-16): the **wireframe** VIEW latch. ON draws every recorded vector
 * stroke's spine and width envelope (plus a width rung at every stored width
 * factor) while the watercolor bake is suspended. It is a GENERALISATION of
 * Draft, never a second engine-suppression path: ON forces Draft through the
 * one `setDraftMode` setter, and OFF clears only this latch and hands the
 * re-bake to the Studio's ONE `settleDraftScript`.
 *
 * Session/UI state only — never written to the document, never part of the
 * undo stack, never persisted, never part of a cache key or an export (D-16).
 * Read by the rail leaf, the two overlays and the Studio event handlers
 * (`.peek()` only); NEVER the Studio render body (rule 5).
 */
export const wireframeMode = signal(false);

/**
 * 61-18: the ONE fixed settle refusal while the wireframe view is up. The
 * settle is the only route that can clear `draftPixelsDirty` and leave Draft,
 * and it must never reset or re-bake the sheet behind the construction view —
 * so it refuses with this line instead of a silent no-op. Never interpolated
 * (UI-SPEC copy contract).
 */
export const WIREFRAME_SETTLE_REFUSED_MESSAGE = 'Draft recompute refused — wireframe is on. Turn wireframe off to re-render.';

/**
 * 61-27 (IN-02): the ONE fixed busy-settle refusal — the combined physical /
 * applying / mutation-locked / script-edit-in-flight gate refused the settle
 * while another edit is running. Same contract as the wireframe line: one
 * bounded terminal state, resolve false, never reject, never interpolated
 * (UI-SPEC copy contract). Without it a track switch aborted in silence.
 */
export const DRAFT_SETTLE_BUSY_MESSAGE = 'Another edit is settling — try again.';

/**
 * ON: arm Draft FIRST, then flip the latch — a subscriber that sees the latch
 * on must already observe Draft on, and the OFF settle needs Draft to exist.
 * OFF: clear this latch ONLY; the Studio's settle owns the Draft exit (clear
 * dirty, flip Draft, re-render). Compare-then-write: a repeated call notifies
 * nobody and writes nothing (rule 3).
 */
export function setWireframeMode(on: boolean): void {
  if (wireframeMode.value === on) return;
  if (on) setDraftMode(true);
  wireframeMode.value = on;
}

/**
 * 61-13 (E6 backstop): true from the moment an OFF transition starts its
 * re-bake until that settle lands. Read by the rail leaf to disable every rail
 * control during the window; never the Studio render body.
 */
export const wireframeSettleInFlight = signal(false);

/** Compare-then-write — 1000 identical calls notify zero times (rule 3). */
export function setWireframeSettleInFlight(on: boolean): void {
  if (wireframeSettleInFlight.value === on) return;
  wireframeSettleInFlight.value = on;
}

let wireframeSettlePromise: Promise<boolean> | null = null;

/**
 * The single-flight OFF transition. Two clicks racing each other join the SAME
 * settle promise; the latch clears FIRST so the overlay stops drawing before
 * the re-bake begins (E7 loading), and the window closes when the run settles
 * so a later click can start a fresh transition. The settle is the Studio's
 * ONE `settleDraftScript` — this module never re-implements it.
 */
export function runWireframeOffTransition(settle: () => Promise<boolean>): Promise<boolean> {
  if (wireframeSettlePromise !== null) return wireframeSettlePromise;
  if (wireframeMode.peek()) setWireframeMode(false);
  setWireframeSettleInFlight(true);
  const run = (async () => {
    try {
      return await settle();
    } finally {
      setWireframeSettleInFlight(false);
      wireframeSettlePromise = null;
    }
  })();
  wireframeSettlePromise = run;
  return run;
}

/**
 * 261101-o2m (D-02): the Stroke settings **cache eye** VIEW preference — hides
 * the committed (frozen) sheet so the edited script's overlay is readable on
 * its own. Session/UI state only, default visible, never persisted, never
 * undoable, and DISPLAY-only: no commit, capture, save or export ever consults
 * it (T-261101-o2m-04). Read by the strip leaf and the cached-base leaf only;
 * never the Studio render body (rule 5). Driven by every genuine Draft
 * transition as !Draft — hidden on ON, visible on OFF (2026-11-30); a manual
 * change under Draft still wins.
 */
export const frozenCacheVisible = signal(true);

/** Compare-then-write — 1000 identical calls notify zero times (rule 3). */
export function setFrozenCacheVisible(on: boolean): void {
  if (frozenCacheVisible.value === on) return;
  frozenCacheVisible.value = on;
}

/**
 * The highlighted strokes (261024-mz5: one SET, not a single id).
 * Compare-then-write on membership — an identical membership never
 * allocates a new Set nor notifies a subscriber.
 */
export const scriptSelectedStrokeIds = signal<ReadonlySet<number>>(new Set());

/**
 * The single-id view of the selection: the id when exactly ONE stroke is
 * selected, else null. Existing single-stroke consumers (badges, the
 * watercolor alias) read this computed instead of a raw signal, so they
 * keep the original notify-only-on-change law.
 */
export const scriptSelectedStrokeId = computed<number | null>(() => {
  const ids = scriptSelectedStrokeIds.value;
  if (ids.size !== 1) return null;
  return ids.values().next().value ?? null;
});

function sameSelection(a: ReadonlySet<number>, b: ReadonlySet<number>): boolean {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const id of b) {
    if (!a.has(id)) return false;
  }
  return true;
}

/** Replace the selection with any iterable of ids. Compare-then-write. */
export function setScriptStrokeSelection(ids: Iterable<number>): void {
  const next = new Set<number>();
  for (const id of ids) {
    if (Number.isFinite(id)) next.add(id);
  }
  if (sameSelection(scriptSelectedStrokeIds.value, next)) return;
  scriptSelectedStrokeIds.value = next;
}

/** Replace the selection with one stroke (or clear it). Compare-then-write. */
export function selectScriptStroke(mutationId: number | null): void {
  setScriptStrokeSelection(mutationId === null ? [] : [mutationId]);
}

/** Add the id when absent, remove it when present. Compare-then-write. */
export function toggleScriptStrokeSelection(mutationId: number): void {
  const current = scriptSelectedStrokeIds.value;
  const next = new Set(current);
  if (next.has(mutationId)) next.delete(mutationId);
  else next.add(mutationId);
  if (sameSelection(current, next)) return;
  scriptSelectedStrokeIds.value = next;
}

/** Idempotent clear — an empty selection never notifies. */
export function clearScriptStrokeSelection(): void {
  if (scriptSelectedStrokeIds.value.size === 0) return;
  scriptSelectedStrokeIds.value = new Set();
}

/**
 * 261130-lxs: how a released lasso loop joins the selection — captured at
 * POINTERDOWN, mirroring the shipped click law exactly (a later modifier
 * change never retargets an in-flight gesture).
 */
export type ScriptStrokeLassoMode = 'replace' | 'add' | 'toggle';

/**
 * 261130-lxs: the live freehand-lasso loop preview (canvas px). Written in
 * the overlay's pointer handlers, read ONLY by that overlay leaf — the
 * display-only dashed polyline. No Studio or layer render body subscribes
 * to it, and no selection write happens while the loop is being drawn.
 */
export const scriptStrokeLasso = signal<readonly CanvasPoint[] | null>(null);

function sameLassoPoints(
  a: readonly CanvasPoint[] | null,
  b: readonly CanvasPoint[] | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index]!.x !== b[index]!.x || a[index]!.y !== b[index]!.y) return false;
  }
  return true;
}

/** Compare-then-write over the point list; copies on write (rule 3). */
export function setScriptStrokeLasso(next: readonly CanvasPoint[] | null): void {
  if (sameLassoPoints(scriptStrokeLasso.value, next)) return;
  scriptStrokeLasso.value = next === null
    ? null
    : next.map((point) => ({ x: point.x, y: point.y }));
}

/** Idempotent clear — a release/cancel with no loop armed is a no-op. */
export function clearScriptStrokeLasso(): void {
  setScriptStrokeLasso(null);
}

/**
 * 261130-lxs: THE one selection write of a released lasso. The shipped
 * selection-set law behind a single commit: the finite DEDUPED ids
 * ('replace' sets exactly them — empty clears; 'add' unions; 'toggle' is
 * their symmetric difference, so each enclosed stroke flips membership ONCE
 * however many ways the caller listed it). Goes through `sameSelection`, so
 * an unchanged result never notifies — ONE write per commit, never one per id.
 */
export function commitScriptStrokeLassoSelection(
  ids: Iterable<number>,
  mode: ScriptStrokeLassoMode,
): void {
  const incoming = new Set<number>();
  for (const id of ids) {
    if (Number.isFinite(id)) incoming.add(id);
  }
  const current = scriptSelectedStrokeIds.value;
  const next = mode === 'replace' ? new Set<number>() : new Set(current);
  for (const id of incoming) {
    if (mode === 'toggle' && next.has(id)) next.delete(id);
    else next.add(id);
  }
  if (sameSelection(current, next)) return;
  scriptSelectedStrokeIds.value = next;
}

export function setScriptSelectMode(on: boolean): void {
  if (scriptSelectMode.value === on) return;
  scriptSelectMode.value = on;
  // Leaving select mode drops the selection and any in-flight ghost/preview
  // so a later re-arm starts clean (compare-then-write clear).
  if (!on) {
    clearScriptStrokeSelection();
    clearScriptStrokeDrag();
    clearScriptStrokeTransform();
    clearScriptStrokeLasso();
  }
}

/**
 * The live drag preview. Written in the overlay's pointer handlers, read
 * ONLY by that overlay leaf (the ghost). No Studio or layer render body
 * subscribes to it — no script mutation or apply happens while a drag is
 * in progress.
 */
export interface ScriptStrokeDrag {
  /** Every stroke the gesture moves (one id for a single-stroke drag). */
  readonly mutationIds: readonly number[];
  readonly dxPx: number;
  readonly dyPx: number;
}

export const scriptStrokeDrag = signal<ScriptStrokeDrag | null>(null);

function sameIdList(a: readonly number[], b: readonly number[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) return false;
  }
  return true;
}

/** Compare-then-write on the id list and the delta (rule 3). */
export function setScriptStrokeDrag(next: ScriptStrokeDrag | null): void {
  const current = scriptStrokeDrag.value;
  if (next === null) {
    if (current === null) return;
    scriptStrokeDrag.value = null;
    return;
  }
  if (
    current !== null
    && sameIdList(current.mutationIds, next.mutationIds)
    && current.dxPx === next.dxPx
    && current.dyPx === next.dyPx
  ) {
    return;
  }
  scriptStrokeDrag.value = {
    mutationIds: [...next.mutationIds],
    dxPx: next.dxPx,
    dyPx: next.dyPx,
  };
}

/** Idempotent clear — a pointer-up/cancel with no drag armed is a no-op. */
export function clearScriptStrokeDrag(): void {
  setScriptStrokeDrag(null);
}

/**
 * The live handle-gesture preview (261024-mz5). Written ONLY by the
 * overlay's pointer handlers and read ONLY by that overlay leaf — no
 * script mutation and no commit runs while a handle is being dragged.
 */
export interface ScriptStrokeTransformPreview extends ScriptStrokeTransform {
  /** The captured selection the gesture transforms. */
  readonly ids: readonly number[];
}

export const scriptStrokeTransform = signal<ScriptStrokeTransformPreview | null>(null);

/** Compare-then-write over the id list and every geometry field (rule 3). */
export function setScriptStrokeTransform(next: ScriptStrokeTransformPreview | null): void {
  const current = scriptStrokeTransform.value;
  if (next === null) {
    if (current === null) return;
    scriptStrokeTransform.value = null;
    return;
  }
  if (
    current !== null
    && sameIdList(current.ids, next.ids)
    && current.kind === next.kind
    && current.centerX === next.centerX
    && current.centerY === next.centerY
    && current.anchorX === next.anchorX
    && current.anchorY === next.anchorY
    && current.angleRad === next.angleRad
    && current.scaleX === next.scaleX
    && current.scaleY === next.scaleY
  ) {
    return;
  }
  scriptStrokeTransform.value = {
    ids: [...next.ids],
    kind: next.kind,
    centerX: next.centerX,
    centerY: next.centerY,
    anchorX: next.anchorX,
    anchorY: next.anchorY,
    angleRad: next.angleRad,
    scaleX: next.scaleX,
    scaleY: next.scaleY,
  };
}

/** Idempotent clear — a release/cancel with no preview armed is a no-op. */
export function clearScriptStrokeTransform(): void {
  setScriptStrokeTransform(null);
}

export function distanceToSegmentPx(
  px: number,
  py: number,
  a: CanvasPoint,
  b: CanvasPoint,
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return Math.hypot(px - a.x, py - a.y);
  const t = Math.max(
    0,
    Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lengthSq),
  );
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

/** The shared hit law: segment distance, single-point radius, empty = false. */
export function hitsScriptStroke(
  pointPx: CanvasPoint,
  pointsPx: readonly CanvasPoint[],
  radius: number,
): boolean {
  if (pointsPx.length === 0) return false;
  if (pointsPx.length === 1) {
    return Math.hypot(pointPx.x - pointsPx[0]!.x, pointPx.y - pointsPx[0]!.y) <= radius;
  }
  for (let index = 1; index < pointsPx.length; index += 1) {
    if (
      distanceToSegmentPx(
        pointPx.x,
        pointPx.y,
        pointsPx[index - 1]!,
        pointsPx[index]!,
      ) <= radius
    ) {
      return true;
    }
  }
  return false;
}

/** Bounding box inflated by half the brush size on every side. */
export function scriptStrokeBoundsPx(
  points: readonly CanvasPoint[],
  brushSize: number,
): ScriptStrokeBounds {
  if (points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const pad =
    Number.isFinite(brushSize) && brushSize > 0
      ? Math.max(MIN_STROKE_PAD_PX, brushSize / 2)
      : MIN_STROKE_PAD_PX;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    if (point.x < minX) minX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.x > maxX) maxX = point.x;
    if (point.y > maxY) maxY = point.y;
  }
  return {
    x: minX - pad,
    y: minY - pad,
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2,
  };
}

/** Evenly decimate a polyline for rendering (bounds keep every point). */
export function decimateScriptPoints(points: readonly CanvasPoint[]): CanvasPoint[] {
  if (points.length <= MAX_POLYLINE_POINTS) return [...points];
  const out: CanvasPoint[] = [];
  for (let index = 0; index < MAX_POLYLINE_POINTS; index += 1) {
    const sourceIndex = Math.round(
      (index * (points.length - 1)) / (MAX_POLYLINE_POINTS - 1),
    );
    out.push(points[sourceIndex]!);
  }
  return out;
}

/**
 * 261112-n3f: the display-only band descriptor a port returns for one listed
 * entry. `maskedEdge: true` declares a polygon whose outline is its own
 * closed, self-intersecting ring (the vector per-vertex envelope), so the
 * drawing surface renders it as an unmasked fill PLUS a masked edge — the
 * wash survives and no interior crossing line is painted. An absent flag
 * (paint footprint, lift ribbon) keeps the shipped single path with unchanged
 * rendered props.
 */
export interface ScriptStrokeBand {
  /** Display-only geometry — never mutated, never a hit-test or bounds input. */
  readonly polygonPx: readonly CanvasPoint[];
  readonly maskedEdge?: boolean;
}

/**
 * The per-module edition contract. Watercolor wires the list/hit functions
 * from its selection module; the brush wires the engine-backed port. The
 * Studio injects the delete/move/step callbacks.
 */
export interface ScriptStrokeEditionPort {
  /** True while this module's select surface owns the keyboard. */
  isActive(): boolean;
  listStrokes(playFrame: number, size: ScriptStrokeSize): SelectableScriptStroke[];
  hitTestStroke(pointPx: CanvasPoint, playFrame: number, size: ScriptStrokeSize): number | null;
  /**
   * 261101-mvg: the display-only footprint band the overlay draws while the
   * "Preview stroke size" switch is on. Absent means the module has no band
   * geometry and the overlay keeps its centerline. NEVER a hit-test, bounds,
   * stack or script input.
   *
   * 261112-n3f: the band travels as a descriptor so the drawing surface can
   * honour an edge policy (`maskedEdge`) without knowing which module
   * produced the polygon.
   */
  bandFor?(entry: SelectableScriptStroke, size: ScriptStrokeSize): ScriptStrokeBand | undefined;
  /**
   * 261130-lxs: the active module's inside ids for a RELEASED freehand lasso
   * loop (canvas px). Absent means the overlay arms no lasso and the empty
   * press keeps the shipped click law byte-identically. The module resolves
   * frame/deleted/filter scoping and stroke geometry through its own listing;
   * the overlay asks for ids and never lists or resolves geometry itself.
   */
  lassoSelect?(
    loopPx: readonly CanvasPoint[],
    playFrame: number,
    size: ScriptStrokeSize,
  ): readonly number[];
  /** 261024-mz5: the WHOLE selection in one batch edit. */
  deleteStrokes(ids: readonly number[]): void;
  moveStrokes(ids: readonly number[], dxPx: number, dyPx: number): void;
  /** 261024-mz5 Task 2: uniform scale + rotation in ONE commit. */
  transformStrokes(ids: readonly number[], transform: ScriptStrokeTransform): void;
  stepStroke(id: number, direction: 'back' | 'forward'): void;
}

/**
 * The registered ports (plain module variable — render-body ref-style write,
 * no signal, no subscription). The Studio registers both module ports; the
 * resolver picks the one whose surface is currently active.
 */
interface ScriptStrokeEditionPorts {
  watercolor: ScriptStrokeEditionPort | null;
  brush: ScriptStrokeEditionPort | null;
}

let scriptStrokeEditionPorts: ScriptStrokeEditionPorts = { watercolor: null, brush: null };

/** Legacy single-port registration (watercolor slot) — kept for one-port callers. */
export function setScriptStrokeEditionPort(port: ScriptStrokeEditionPort | null): void {
  scriptStrokeEditionPorts = { watercolor: port, brush: null };
}

export function setScriptStrokeEditionPorts(
  ports: { watercolor?: ScriptStrokeEditionPort | null; brush?: ScriptStrokeEditionPort | null } | null,
): void {
  scriptStrokeEditionPorts = {
    watercolor: ports?.watercolor ?? null,
    brush: ports?.brush ?? null,
  };
}

/**
 * Active port wins. Both ports gate their own `isActive()` on their module
 * AND their selection state, so at most one can be active; the watercolor
 * slot is the deterministic fallback when neither is (the consume law then
 * refuses the key — no module surface owns it).
 */
export function resolveScriptStrokeEditionPort(): ScriptStrokeEditionPort | null {
  const { watercolor, brush } = scriptStrokeEditionPorts;
  if (watercolor?.isActive()) return watercolor;
  if (brush?.isActive()) return brush;
  return watercolor ?? brush;
}

/**
 * Hit-test through the port, then update the selection under the modifier
 * law: a plain hit REPLACES, an additive hit TOGGLES, a plain empty hit
 * CLEARS and an additive empty hit KEEPS the current selection.
 */
export function selectScriptStrokeAt(
  pointPx: CanvasPoint,
  playFrame: number,
  size: ScriptStrokeSize,
  port: ScriptStrokeEditionPort,
  additive = false,
): number | null {
  const hit = port.hitTestStroke(pointPx, playFrame, size);
  if (hit === null) {
    if (!additive) clearScriptStrokeSelection();
  } else if (additive) {
    toggleScriptStrokeSelection(hit);
  } else {
    selectScriptStroke(hit);
  }
  return hit;
}

/**
 * Delete the WHOLE selection in one batch call. CONSUME LAW: once a port
 * reports active and the set is non-empty, the key is consumed even when the
 * port's own operation refuses internally (physical lock, missing strokes).
 * Peek-only reads — the keyboard helper never subscribes a render body.
 */
export function deleteSelectedScriptStroke(): boolean {
  const port = resolveScriptStrokeEditionPort();
  if (!port) return false;
  if (!port.isActive()) return false;
  if (scriptSelectedStrokeIds.peek().size === 0) return false;
  const ids = [...scriptSelectedStrokeIds.peek()];
  port.deleteStrokes(ids);
  return true;
}

