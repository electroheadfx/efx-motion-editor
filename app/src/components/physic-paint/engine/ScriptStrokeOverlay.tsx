// ============================================================
//  ScriptStrokeOverlay — the ONE script-edition gesture surface
//  shared by the Water color select mode and the Brush Move mode
//  (quick 261023-g4p Task 2; moved from AquarelleStrokeOverlay,
//  introduced by 261022-pim / 261022-tv1; multi-select 261024-mz5).
//
//  A narrow leaf: it is the ONLY mouse-facing layer above the
//  engine canvas while its select surface is active, so painting
//  is blocked without touching the engine's pointer handling. It
//  outlines every listed stroke of the current edit frame (a
//  point polyline plus a brush-size-inflated bbox). 261101-mvg:
//  while the Stroke settings "Preview stroke size" switch is on,
//  the outline becomes the stroke's real footprint band instead —
//  the paint band from the module's resolver, the 261029-eur red
//  ribbon for an Eraser; OFF keeps today's thin centerline, owns the
//  selection SET (plain click replaces, Cmd/Ctrl-click toggles,
//  Shift-click adds, empty click clears), hands Alt+click to the
//  caller's batch delete callback, and turns a press-and-drag on
//  a hit stroke into a GHOST preview of the WHOLE selection.
//
//  During the gesture the ONLY write is the shared drag signal —
//  no script mutation and no apply runs before pointerup. The
//  release clears the ghost and hands the captured id array plus
//  the pixel delta to the caller's batch move callback.
//
//  Selection and drag are applied in the pointer handlers —
//  never an effect. The shared select/drag signals are read here
//  and nowhere in a render body that owns the engine
//  (efx-preact-reactivity).
//
//  261130-lxs: an EMPTY press on a port carrying `lassoSelect` arms
//  the freehand lasso. Past the drag threshold the only write is the
//  display-only loop preview signal (the dashed polyline); the ONE
//  selection commit runs on release under the pointerdown-captured
//  modifier (plain replaces, Shift adds, Cmd/Ctrl toggles). A
//  capture-phase Escape listener discards the loop and never writes.
//  Without the port member the shipped empty click is unchanged.
//
//  261130-qyg: on a surface carrying the optional `onDuplicateStrokes`
//  capability, Alt no longer deletes at the press — the press stages
//  the shipped delete target and the RELEASE decides: crossed → the
//  caller duplicates the captured set at the drag delta; sub-threshold
//  → the shipped stroke delete. Alt is sticky (seen at the press, on
//  any move, or only at the drop). Without the capability Alt keeps
//  the shipped press-time delete byte-identically.
// ============================================================

import type { JSX, TargetedMouseEvent, TargetedPointerEvent } from 'preact';
import { useRef } from 'preact/hooks';
import {
  clearScriptStrokeDrag,
  clearScriptStrokeLasso,
  clearScriptStrokeSelection,
  clearScriptStrokeTransform,
  commitScriptStrokeLassoSelection,
  scriptSelectedStrokeIds,
  scriptStrokeDrag,
  scriptStrokeLasso,
  scriptStrokeTransform,
  selectScriptStroke,
  selectScriptStrokeAt,
  setScriptStrokeDrag,
  setScriptStrokeLasso,
  setScriptStrokeSelection,
  setScriptStrokeTransform,
  strokeSizePreview,
  toggleScriptStrokeSelection,
  type CanvasPoint,
  type ScriptStrokeEditionPort,
  type ScriptStrokeLassoMode,
} from '../view/scriptStrokeEdition';
import { LASSO_MIN_LOOP_POINTS } from '../view/scriptStrokeLasso';
import {
  SCRIPT_TRANSFORM_HANDLE_SIZE_PX,
  SCRIPT_TRANSFORM_ROTATE_RADIUS_PX,
  SCRIPT_TRANSFORM_ROTATE_STEM_PX,
  applyScriptStrokeTransform,
  buildScriptStrokeTransform,
  hitTestScriptStrokeTransformHandle,
  isIdentityScriptStrokeTransform,
  scriptStrokeSelectionBox,
  scriptStrokeTransformHandles,
  type ScriptStrokeSelectionBox,
  type ScriptStrokeTransform,
  type ScriptStrokeTransformHandle,
} from '../view/scriptStrokeTransform';
import { getAquarellePhotoEventsForFrame } from '../view/aquarelleRecordState';
import { getDesignatedAquarellePhotoEvent } from '../view/aquarellePhotoDesignation';
import { resolveReferenceDrawPlacement } from '../view/PhysicsPaintReferenceTransform';
import { physicPaintStore, physicPaintVersion } from '../../../stores/physicPaintStore';
import {
  PHOTO_PLACEHOLDER_COLOR,
  PHOTO_PLACEHOLDER_DESIGNATED_COLOR,
  PHOTO_PLACEHOLDER_OUTLINE_DARK,
  photoPlaceholderGeometry,
} from './scriptPhotoPlaceholder';

const SELECTED_STROKE_COLOR = '#38bdf8';
const OUTLINE_DARK = '#111111';
const OUTLINE_LIGHT = '#ffffff';
const TRANSFORM_HANDLE_COLOR = '#f59e0b';
/** 261029-eur: the Eraser ribbon's one red — fill, edge and badge tint. */
const LIFT_RIBBON_COLOR = '#ef4444';
/** 261130-lxs: the in-drag lasso loop — the transform handles' amber. */
const LASSO_PREVIEW_COLOR = '#f59e0b';

/** Canvas pixels the pointer must travel before the press becomes a move. */
const DRAG_THRESHOLD_PX = 3;

interface ScriptDragGesture {
  readonly kind: 'drag';
  readonly pointerId: number;
  /** Captured at pointerdown — a later selection change never retargets. */
  readonly mutationIds: readonly number[];
  readonly startX: number;
  readonly startY: number;
  started: boolean;
  /**
   * 261130-qyg: the press began under Alt on a duplicate-capable surface —
   * a sub-threshold release is the shipped stroke delete.
   */
  readonly altAtPress: boolean;
  /** 261130-qyg: Alt was seen at the press or on any move (sticky). */
  altSeen: boolean;
}

interface ScriptTransformGesture {
  readonly kind: 'transform';
  readonly pointerId: number;
  /** The captured selection this handle gesture transforms. */
  readonly mutationIds: readonly number[];
  /** The handle and box captured at pointerdown — a live box cannot retarget. */
  readonly handle: ScriptStrokeTransformHandle;
  readonly box: ScriptStrokeSelectionBox;
  readonly startX: number;
  readonly startY: number;
  started: boolean;
}

/**
 * 261130-lxs: the empty-press freehand lasso. The loop is collected while the
 * pointer drags (press point, crossed move points, release point); the ONE
 * selection write happens on release under the captured mode.
 */
interface ScriptLassoGesture {
  readonly kind: 'lasso';
  readonly pointerId: number;
  /** Captured at pointerdown — a mid-gesture modifier flip never retargets. */
  readonly mode: ScriptStrokeLassoMode;
  readonly startX: number;
  readonly startY: number;
  /** Mutable: press point, then every crossed move point, then the release. */
  readonly points: CanvasPoint[];
  started: boolean;
  /** The capture-phase window Escape listener armed with this gesture. */
  escListener: ((event: KeyboardEvent) => void) | null;
}

type ScriptOverlayGesture = ScriptDragGesture | ScriptTransformGesture | ScriptLassoGesture;

/**
 * 261130-lxs: the ONE armed lasso's Escape listener. A fresh arm removes any
 * listener a discarded overlay left behind, so a detached handler can never
 * steal a later gesture's Escape.
 */
let armedLassoEscape: ((event: KeyboardEvent) => void) | null = null;

function disarmLassoEscape(listener: ((event: KeyboardEvent) => void) | null): void {
  if (listener === null) return;
  if (armedLassoEscape === listener) armedLassoEscape = null;
  if (typeof window !== 'undefined') window.removeEventListener('keydown', listener, true);
}

function cursorForHandle(id: ScriptStrokeTransformHandle['id']): string {
  // The cursor names the axis pair the drag follows, matching the box's
  // rotation-free geometry (handles are screen-aligned, like the inline editor).
  switch (id) {
    case 'rotate': return 'grab';
    case 't': case 'b': return 'ns-resize';
    case 'l': case 'r': return 'ew-resize';
    case 'tl': case 'br': return 'nwse-resize';
    case 'tr': case 'bl': return 'nesw-resize';
  }
}

export function ScriptStrokeOverlay(props: {
  width: number;
  height: number;
  getPlayFrame: () => number;
  port: ScriptStrokeEditionPort;
  selectMode: boolean;
  moveArmed: boolean;
  onDeleteStrokes: (mutationIds: readonly number[]) => void;
  onMoveStrokes: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;
  /** 261024-mz5 Task 2: when absent, the transform handles never render. */
  onTransformStrokes?: (mutationIds: readonly number[], transform: ScriptStrokeTransform) => void;
  /**
   * 261112-i6d: a double-click on a HIT stroke, same absent-means-no-behaviour
   * law as `onTransformStrokes` — the DOM prop is literally `undefined` without
   * it. The adapter decides what the gesture means (only a vector stroke may
   * open the path edit); this surface only resolves the hit.
   */
  onStrokeDoubleClick?: (mutationId: number) => void;
  /**
   * 261130-qyg: the Alt+drag duplicate capability, same absent-means-no-
   * behaviour law as `onTransformStrokes` — without it Alt keeps the shipped
   * press-time delete. The handler receives the press-captured id array and
   * the pixel delta of the drop; the overlay never rewrites the selection.
   */
  onDuplicateStrokes?: (mutationIds: readonly number[], dxPx: number, dyPx: number) => void;
  testId: string;
  badgeTestId: string;
  ghostTestId: string;
}): JSX.Element | null {
  // Gesture state lives in a ref — no component state, no effect.
  const gestureRef = useRef<ScriptOverlayGesture | null>(null);
  const { selectMode, moveArmed } = props;
  // Narrow reads (this leaf only). They also keep the surface mounted when
  // select mode is exited, or a transform preview is in flight, mid-gesture.
  const drag = scriptStrokeDrag.value;
  const transformPreview = scriptStrokeTransform.value;
  // 261130-lxs: the in-drag lasso loop — the same narrow-leaf subscription
  // pattern as the ghost. Display-only: written by pointermove, read here.
  const lassoPreview = scriptStrokeLasso.value;
  // 261101-mvg: the "Preview stroke size" leaf gate. THIS overlay is the
  // narrow leaf that owns the subscription — the Studio render body never
  // reads it (efx-preact-reactivity rule 5).
  const previewStrokeSize = strokeSizePreview.value;
  if (!selectMode && !moveArmed && drag === null && transformPreview === null) return null;

  // Narrow subscriptions: the port's listing repaints the outlines when the
  // script changes; the selected SET drives the highlights.
  const playFrame = props.getPlayFrame();
  const size = { width: props.width, height: props.height };
  const strokes = props.port.listStrokes(playFrame, size);
  const selectedIds = scriptSelectedStrokeIds.value;
  const selectionBox: ScriptStrokeSelectionBox | null = scriptStrokeSelectionBox(
    strokes.filter((entry) => selectedIds.has(entry.mutationId)),
  );

  // 261112-i6d: widened from the pointer event — a `TargetedPointerEvent` IS a
  // `TargetedMouseEvent`, so every shipped call site compiles unchanged while
  // the double-click (a mouse event, not a pointer event) can share the one
  // coordinate conversion.
  const canvasPointOf = (event: TargetedMouseEvent<HTMLDivElement>): CanvasPoint => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const scaleX = rect.width > 0 ? props.width / rect.width : 1;
    const scaleY = rect.height > 0 ? props.height / rect.height : 1;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  /**
   * 261130-lxs: drop an armed lasso — detach its Escape listener, clear the
   * display-only loop and forget the gesture. NEVER writes the selection:
   * Esc and pointercancel discard the loop exactly as it was drawn.
   */
  const discardLasso = (gesture: ScriptLassoGesture) => {
    if (gestureRef.current === gesture) gestureRef.current = null;
    disarmLassoEscape(gesture.escListener);
    gesture.escListener = null;
    clearScriptStrokeLasso();
  };

  /**
   * 261130-lxs: arm the freehand lasso from an EMPTY press. The mode is
   * captured here — a modifier change mid-gesture never retargets. Nothing is
   * written until the pointer crosses the drag threshold, and the ONE
   * selection commit happens on release.
   */
  const armLasso = (
    event: TargetedPointerEvent<HTMLDivElement>,
    point: CanvasPoint,
    mode: ScriptStrokeLassoMode,
  ) => {
    const gesture: ScriptLassoGesture = {
      kind: 'lasso',
      pointerId: event.pointerId,
      mode,
      startX: point.x,
      startY: point.y,
      // Seeded with the press point: the loop always starts where the press
      // landed, so the same point is both the pointerdown and the first
      // drawn vertex.
      points: [{ x: point.x, y: point.y }],
      started: false,
      escListener: null,
    };
    gestureRef.current = gesture;
    if (typeof window !== 'undefined') {
      // ONE armed lasso at a time: a fresh arm removes any listener a
      // discarded overlay left behind, so an orphan can never steal this
      // gesture's Escape.
      disarmLassoEscape(armedLassoEscape);
      const listener = (keyEvent: KeyboardEvent) => {
        if (keyEvent.key !== 'Escape') return;
        // Live-state check: an unmounted overlay (leaving Select clears the
        // preview) leaves this handler detached — it drops itself and passes
        // the key through instead of swallowing one Escape.
        if (gestureRef.current !== gesture || scriptStrokeLasso.peek() === null) {
          disarmLassoEscape(listener);
          return;
        }
        keyEvent.preventDefault();
        keyEvent.stopImmediatePropagation();
        discardLasso(gesture);
      };
      gesture.escListener = listener;
      armedLassoEscape = listener;
      window.addEventListener('keydown', listener, true);
    }
    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // A detached overlay cannot capture; the element still owns pointerup.
    }
  };

  const handlePointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    // The overlay owns the gesture: no pointer reaches the engine canvas.
    event.preventDefault();
    const point = canvasPointOf(event);
    // Handle hit-testing WINS over stroke hit-testing. Handles exist only when
    // the adapter can commit a transform, so a module without that capability
    // never swallows a stroke click.
    const handleHit = selectionBox !== null && props.onTransformStrokes !== undefined
      ? hitTestScriptStrokeTransformHandle(point, selectionBox)
      : null;
    if (handleHit !== null && selectionBox !== null) {
      gestureRef.current = {
        kind: 'transform',
        pointerId: event.pointerId,
        mutationIds: [...scriptSelectedStrokeIds.peek()],
        handle: handleHit,
        box: selectionBox,
        startX: point.x,
        startY: point.y,
        started: false,
      };
      try {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      } catch {
        // A detached overlay cannot capture; the element still owns pointerup.
      }
      return;
    }
    const toggleModifier = event.metaKey || event.ctrlKey;
    const hit = props.port.hitTestStroke(point, playFrame, size);
    const current = scriptSelectedStrokeIds.peek();
    if (event.altKey && props.onDuplicateStrokes !== undefined) {
      // 261130-qyg: a duplicate-capable surface cannot decide at the press —
      // a drag follows or it does not. Stage the shipped delete target and let
      // the release resolve: crossed → duplicate at the drag delta, otherwise
      // the shipped stroke delete. No script write, no selection write, no
      // delete at the press; an empty Alt press keeps the shipped early return.
      if (hit === null) return;
      gestureRef.current = {
        kind: 'drag',
        pointerId: event.pointerId,
        mutationIds: current.has(hit) ? [...current] : [hit],
        startX: point.x,
        startY: point.y,
        started: false,
        altAtPress: true,
        altSeen: true,
      };
      try {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      } catch {
        // A detached overlay cannot capture; the element still owns pointerup.
      }
      return;
    }
    if (event.altKey) {
      if (hit === null) return;
      // Alt+click deletes the selection when the hit belongs to it, else the
      // hit alone. The edit callbacks prune whatever actually vanished.
      const ids = current.has(hit) ? [...current] : [hit];
      props.onDeleteStrokes(ids);
      return;
    }
    if (toggleModifier) {
      // Cmd/Ctrl toggles membership and never arms a drag; an additive empty
      // press arms the lasso in toggle mode when the module offers it, else
      // the shipped early return keeps the set.
      if (hit === null) {
        if (props.port.lassoSelect !== undefined) armLasso(event, point, 'toggle');
        return;
      }
      toggleScriptStrokeSelection(hit);
      return;
    }
    if (event.shiftKey) {
      // Shift ADDS (never removes) and never arms a drag.
      if (hit === null) {
        if (props.port.lassoSelect !== undefined) armLasso(event, point, 'add');
        return;
      }
      if (!current.has(hit)) setScriptStrokeSelection([...current, hit]);
      return;
    }
    if (hit === null) {
      // 261130-lxs: an empty press arms the freehand lasso when the active
      // module resolves loops; the ONE selection commit happens on release.
      // Without the port member the shipped empty click clears immediately;
      // additive-empty returned above and keeps the set.
      if (props.port.lassoSelect !== undefined) {
        armLasso(event, point, 'replace');
        return;
      }
      selectScriptStrokeAt(point, playFrame, size, props.port);
      return;
    }
    // Plain hit: a stroke already in the selection keeps the WHOLE set (a
    // multi-stroke drag); a fresh hit replaces the selection.
    if (!current.has(hit)) selectScriptStroke(hit);
    const ids = [...scriptSelectedStrokeIds.peek()];
    // Arm the gesture. No drag signal, no script mutation, no apply yet.
    gestureRef.current = {
      kind: 'drag',
      pointerId: event.pointerId,
      mutationIds: ids,
      startX: point.x,
      startY: point.y,
      started: false,
      altAtPress: false,
      altSeen: false,
    };
    // Own the pointer for the whole gesture: a drag that leaves the overlay
    // still streams its moves and ends here exactly once.
    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // A detached overlay cannot capture; the element still owns pointerup.
    }
  };

  const handlePointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture) {
      // Hover cursor: an imperative style write — no state, no signal, no
      // effect. Every scale handle names its axis pair; the rotate handle grabs.
      const point = canvasPointOf(event);
      const hovered = selectionBox !== null && props.onTransformStrokes !== undefined
        ? hitTestScriptStrokeTransformHandle(point, selectionBox)
        : null;
      if (hovered !== null) {
        (event.currentTarget as HTMLElement).style.cursor = cursorForHandle(hovered.id);
        return;
      }
      // A hittable stroke is clickable right now — point at it. Empty canvas
      // keeps the default arrow because a click there only clears.
      const clickable = props.port.hitTestStroke(point, playFrame, size) !== null;
      (event.currentTarget as HTMLElement).style.cursor = clickable ? 'pointer' : 'default';
      return;
    }
    if (gesture.pointerId !== event.pointerId) return;
    const point = canvasPointOf(event);
    const dxPx = point.x - gesture.startX;
    const dyPx = point.y - gesture.startY;
    // 261130-qyg: Alt is STICKY — seen on any move, the release duplicates
    // even if the key is up by the drop. Recorded before the threshold test.
    if (gesture.kind === 'drag' && event.altKey) gesture.altSeen = true;
    if (!gesture.started) {
      if (Math.hypot(dxPx, dyPx) < DRAG_THRESHOLD_PX) return;
      gesture.started = true;
    }
    if (gesture.kind === 'lasso') {
      // Preview only: the loop is display-only until release — no selection
      // write, no script mutation, no engine call.
      gesture.points.push(point);
      setScriptStrokeLasso(gesture.points);
      return;
    }
    if (gesture.kind === 'transform') {
      // Preview only: no script mutation and no apply before release.
      const transform = buildScriptStrokeTransform(
        gesture.handle,
        gesture.box,
        { x: gesture.startX, y: gesture.startY },
        point,
        event.shiftKey,
      );
      setScriptStrokeTransform({ ids: gesture.mutationIds, ...transform });
      return;
    }
    setScriptStrokeDrag({ mutationIds: gesture.mutationIds, dxPx, dyPx });
  };

  const releasePointerCapture = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const target = event.currentTarget as HTMLElement;
    try {
      if (target.hasPointerCapture?.(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Already released / detached — nothing to clean up.
    }
  };

  const handlePointerUp = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const point = canvasPointOf(event);
    const dxPx = point.x - gesture.startX;
    const dyPx = point.y - gesture.startY;
    // A press that never crossed the threshold is a click: selection already
    // happened on pointerdown, so it must not move anything.
    const crossed = gesture.started || Math.hypot(dxPx, dyPx) >= DRAG_THRESHOLD_PX;
    gestureRef.current = null;
    releasePointerCapture(event);
    if (gesture.kind === 'lasso') {
      disarmLassoEscape(gesture.escListener);
      gesture.escListener = null;
      clearScriptStrokeLasso();
      if (!crossed) {
        // A sub-threshold empty press is the shipped empty click: plain
        // clears, Shift/Cmd keeps. No hit-test — the press already
        // established empty and the selection write owns it.
        if (gesture.mode === 'replace') clearScriptStrokeSelection();
        return;
      }
      gesture.points.push(point);
      // Under 3 points no loop exists: commit nothing, touch nothing.
      if (gesture.points.length < LASSO_MIN_LOOP_POINTS) return;
      const lassoSelect = props.port.lassoSelect;
      if (lassoSelect === undefined) return;
      // ONE adapter call, ONE commit, under the captured modifier.
      commitScriptStrokeLassoSelection(
        lassoSelect(gesture.points, playFrame, size),
        gesture.mode,
      );
      return;
    }
    if (gesture.kind === 'transform') {
      const transform = buildScriptStrokeTransform(
        gesture.handle,
        gesture.box,
        { x: gesture.startX, y: gesture.startY },
        point,
        event.shiftKey,
      );
      clearScriptStrokeTransform();
      // A sub-threshold drag or an identity transform commits nothing.
      if (!crossed || isIdentityScriptStrokeTransform(transform)) return;
      props.onTransformStrokes?.(gesture.mutationIds, transform);
      return;
    }
    clearScriptStrokeDrag();
    if (!crossed) {
      // 261130-qyg: a sub-threshold Alt press on a duplicate-capable surface
      // is the shipped stroke DELETE, resolved at the press and fired here —
      // the press had to wait to see whether a drag followed. Any other
      // sub-threshold press is the shipped click (selection ran at the press).
      if (gesture.altAtPress && props.onDuplicateStrokes !== undefined) {
        props.onDeleteStrokes(gesture.mutationIds);
      }
      return;
    }
    // 261130-qyg: Alt makes the drop a DUPLICATE — sticky from the press, any
    // move, or the drop itself. Without the capability the shipped move stands.
    const duplicate = gesture.altSeen || event.altKey;
    if (duplicate && props.onDuplicateStrokes !== undefined) {
      props.onDuplicateStrokes(gesture.mutationIds, dxPx, dyPx);
      return;
    }
    props.onMoveStrokes(gesture.mutationIds, dxPx, dyPx);
  };

  // A cancelled gesture leaves the script untouched: no move, no transform.
  // 261130-lxs: a cancelled lasso discards its loop the same way — listener
  // detached, preview cleared, selection untouched.
  const handlePointerCancel = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (gesture.kind === 'lasso') {
      discardLasso(gesture);
      return;
    }
    gestureRef.current = null;
    clearScriptStrokeDrag();
    clearScriptStrokeTransform();
  };

  // 261112-i6d: the ONE double-click dispatch. The vector overlay above is
  // pointer-null unless the pen or an edit owns it, so THIS z-40 Select surface
  // is the only place the first double-click on a stroke can be seen. The hit
  // test is the same shipped `hitTestStroke` the pointer handlers use; a miss
  // is not a gesture, and the adapter alone decides what a hit means.
  const handleDoubleClick = (event: TargetedMouseEvent<HTMLDivElement>) => {
    const onStrokeDoubleClick = props.onStrokeDoubleClick;
    if (onStrokeDoubleClick === undefined) return;
    const hit = props.port.hitTestStroke(canvasPointOf(event), playFrame, size);
    if (hit === null) return;
    event.preventDefault();
    event.stopPropagation();
    onStrokeDoubleClick(hit);
  };

  // quick 261217-s2u: each resolvable photo placement draws as a wireframe
  // rectangle with a diagonal bar above the stroke outlines. A pending source
  // decode repaints through physicPaintVersion; a missing source skips the
  // placement (D-03), never throws.
  void physicPaintVersion.value;
  const designatedPhoto = getDesignatedAquarellePhotoEvent(playFrame);
  const photoPlaceholders = getAquarellePhotoEventsForFrame(playFrame).flatMap((event) => {
    const bytes = physicPaintStore.getReferenceSourceBytes(event.sourceRef);
    const image = bytes ? physicPaintStore.getDecodedImage(bytes) : null;
    if (image === null || !(image.width > 0) || !(image.height > 0)) return [];
    const zoom = props.width / event.projectWidth;
    if (!Number.isFinite(zoom) || zoom <= 0) return [];
    const placement = resolveReferenceDrawPlacement(
      event.transform,
      image.width,
      image.height,
      zoom,
      props.width,
      props.height,
    );
    const geometry = photoPlaceholderGeometry(
      placement.centerX,
      placement.centerY,
      placement.drawWidth,
      placement.drawHeight,
      placement.rotationDegrees,
    );
    return [{
      photoId: event.photoId,
      designated: designatedPhoto !== null && designatedPhoto.photoId === event.photoId,
      geometry,
    }];
  });

  const svg = (
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${props.width} ${props.height}`}
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: '0',
          display: 'block',
          pointerEvents: 'none',
        }}
      >
        {strokes.map((entry) => {
          // quick 261130-rvr: a hidden stroke has no canvas presence — the
          // modal row is its only handle. The guard runs FIRST so no
          // selection/ghost work happens for a mark that never draws (the
          // modal row can still select it).
          if (entry.hidden === true) return null;
          const isSelected = selectedIds.has(entry.mutationId);
          // Every selected stroke renders as the GHOST during a drag: its
          // polyline and bbox translated by the live drag offset. No engine
          // call, no apply.
          const dragged = drag !== null && drag.mutationIds.includes(entry.mutationId);
          const offsetX = dragged ? drag!.dxPx : 0;
          const offsetY = dragged ? drag!.dyPx : 0;
          // A handle gesture previews the transform on every captured stroke;
          // still no script mutation and no engine call.
          const transformed = transformPreview !== null
            && transformPreview.ids.includes(entry.mutationId);
          // 261101-mvg: the switch-gated footprint band. OFF (the default,
          // Eraser included) resolves nothing and falls through to today's
          // thin centerline; ON draws the area the stroke actually covers
          // (paint), the unchanged 261029-eur ribbon (Eraser), or — 261112-n3f
          // — the vector per-vertex envelope. Every band vertex goes through
          // the same transform and drag offset as its centerline — no geometry
          // translation anywhere else.
          const band = previewStrokeSize && props.port.bandFor !== undefined
            ? props.port.bandFor(entry, size)
            : undefined;
          const bandPx = band?.polygonPx;
          const bandPath = bandPx !== undefined && bandPx.length > 0
            ? `M${bandPx
                .map((p) => {
                  const moved = transformed
                    ? applyScriptStrokeTransform(p, transformPreview!)
                    : p;
                  return `${moved.x + offsetX},${moved.y + offsetY}`;
                })
                .join(' L')} Z`
            : null;
          // 261112-n3f: the ONE edge weight. An SVG stroke straddles the path,
          // and on a masked band the mask hides the half that falls inside the
          // filled band, so the authored width is doubled to keep the VISIBLE
          // edge at the 61-25 band law (3.5 selected / 1.5 unselected).
          const bandEdgeWidthPx = isSelected ? 3.5 : 1.5;
          // The descriptor's edge policy: a vector envelope is masked by its
          // own closed ring, so only its outer silhouette survives and no
          // interior crossing line is painted (no polygon union, no filter).
          // A numeric mutation id needs no sanitising, listed ids are unique,
          // and one overlay mounts per canvas layer — so the id is
          // document-unique and cannot collide with the Edit-path mask family.
          const bandMaskId = band?.maskedEdge === true
            ? `script-stroke-band-mask-${entry.mutationId}`
            : null;
          // The centerline polylines (the OFF outline / no-band fallback) and
          // the bbox stay as-is.
          const points = entry.pointsPx
            .map((p) => {
              const moved = transformed
                ? applyScriptStrokeTransform(p, transformPreview!)
                : p;
              return `${moved.x + offsetX},${moved.y + offsetY}`;
            })
            .join(' ');
          // 261101-mvg: the band colour follows the badge accent law — the
          // Eraser's one red, otherwise the stroke's own recorded colour.
          const bandAccent = entry.kind === 'lift' ? LIFT_RIBBON_COLOR : entry.color;
          // A selected lift badges in the ribbon colour (its own recorded
          // stroke colour may be any paint tint).
          const badgeAccent = entry.kind === 'lift' ? LIFT_RIBBON_COLOR : entry.color;
          const label = `#${entry.serial} · ${entry.stackPosition}/${entry.stackTotal}`;
          const badgeX = Math.max(4, entry.bounds.x + offsetX);
          const badgeY = Math.max(14, entry.bounds.y + offsetY - 7);
          // Monospace advance ≈ 0.6em — accurate enough to size the chip.
          const badgeWidth = label.length * 7.8 + 8;
          return (
            <g
              key={entry.mutationId}
              data-stroke-id={entry.mutationId}
              data-testid={dragged ? props.ghostTestId : undefined}
            >
              {bandPath !== null ? (
                bandMaskId !== null ? (
                  <>
                    {/* 261112-n3f: the mask is built from the SAME polygon the
                        fill paints, so only the outer silhouette survives. The
                        polygon is a closed self-intersecting ring by
                        construction (the vector envelope); its stroke is what
                        painted the crossing straight lines inside the band. */}
                    <defs>
                      <mask
                        id={bandMaskId}
                        maskUnits="userSpaceOnUse"
                        x={0}
                        y={0}
                        width={props.width}
                        height={props.height}
                      >
                        <rect
                          x={0}
                          y={0}
                          width={props.width}
                          height={props.height}
                          fill="white"
                        />
                        <path d={bandPath} fill="black" fillRule="nonzero" />
                      </mask>
                    </defs>
                    {/* The fill is NEVER masked: a black mask path covers the
                        band interior, so masking the fill would erase the wash
                        and leave a hollow contour. */}
                    <path
                      data-testid={entry.kind === 'lift' ? 'stroke-lift-ribbon' : 'stroke-size-band'}
                      d={bandPath}
                      fill={bandAccent}
                      // Unselected stays a quiet reference: a thin edge and a
                      // faint wash. Selecting it brings the full weight back.
                      fillOpacity={isSelected ? 0.14 : 0.07}
                      fillRule="nonzero"
                    />
                    {/* The edge is the ONLY masked node, at the doubled width,
                        so the visible edge keeps its 3.5/1.5 weight. */}
                    <path
                      data-testid="stroke-size-band-edge"
                      d={bandPath}
                      fill="none"
                      stroke={bandAccent}
                      strokeWidth={bandEdgeWidthPx * 2}
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                      mask={`url(#${bandMaskId})`}
                    />
                  </>
                ) : (
                  <path
                    data-testid={entry.kind === 'lift' ? 'stroke-lift-ribbon' : 'stroke-size-band'}
                    d={bandPath}
                    fill={bandAccent}
                    // Unselected stays a quiet reference: a thin edge and a
                    // faint wash. Selecting it brings the full weight back.
                    fillOpacity={isSelected ? 0.14 : 0.07}
                    fillRule="nonzero"
                    stroke={bandAccent}
                    strokeWidth={bandEdgeWidthPx}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                )
              ) : null}
              {/* The band alone stands in for the outline. */}
              {bandPath === null ? (
                isSelected ? (
                  <polyline
                    points={points}
                    fill="none"
                    stroke={SELECTED_STROKE_COLOR}
                    strokeWidth={2}
                    vectorEffect="non-scaling-stroke"
                  />
                ) : (
                  <>
                    <polyline
                      points={points}
                      fill="none"
                      stroke={OUTLINE_DARK}
                      strokeWidth={2}
                      opacity={0.7}
                      vectorEffect="non-scaling-stroke"
                    />
                    <polyline
                      points={points}
                      fill="none"
                      stroke={OUTLINE_LIGHT}
                      strokeWidth={1}
                      opacity={0.9}
                      vectorEffect="non-scaling-stroke"
                    />
                  </>
                )
              ) : null}
              {/* Selected: a solid box in the stroke's own colour. Unselected:
                  the quiet dashed reference frame. A lift has no box — its
                  ribbon is the shape and the bounds only drive the union box. */}
              {entry.kind === 'lift' ? null : (
                <rect
                  x={entry.bounds.x + offsetX}
                  y={entry.bounds.y + offsetY}
                  width={entry.bounds.width}
                  height={entry.bounds.height}
                  fill="none"
                  stroke={isSelected ? entry.color : OUTLINE_DARK}
                  strokeWidth={isSelected ? 2.5 : 1}
                  strokeDasharray={isSelected ? undefined : '4 3'}
                  opacity={isSelected ? 1 : 0.45}
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {/* 261022-ujp: creation-order id · position from the top of the
                  stack. Overlay only — never part of the baked pixels. The chip
                  keeps the text readable over any wash. 61-25 (§6 item 6): the
                  serial badge stays on top of the construction view. */}
              <>
                  <rect
                    x={badgeX - 4}
                    y={badgeY - 13}
                    width={badgeWidth}
                    height={18}
                    rx={3}
                    fill="#ffffff"
                    fillOpacity={0.82}
                    stroke={isSelected ? badgeAccent : '#111827'}
                    strokeOpacity={isSelected ? 1 : 0.22}
                    strokeWidth={isSelected ? 1.25 : 1}
                    opacity={isSelected ? 1 : 0.75}
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    x={badgeX}
                    y={badgeY}
                    data-testid={props.badgeTestId}
                    data-stroke-serial={entry.serial}
                    data-stroke-stack={entry.stackPosition}
                    fontSize={13}
                    fontWeight={isSelected ? 700 : 600}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={isSelected ? badgeAccent : '#111827'}
                    stroke="#ffffff"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    opacity={isSelected ? 1 : 0.8}
                    style={{ paintOrder: 'stroke', userSelect: 'none' }}
                  >
                    {label}
                  </text>
              </>
            </g>
          );
        })}
        {/* 261130-lxs: the in-drag freehand loop. Display-only — the
            release owns the ONE commit; the line never hit-tests, never
            mutates and disappears the moment the gesture ends. */}
        {lassoPreview !== null && lassoPreview.length >= 2 ? (
          <polyline
            data-testid="script-stroke-lasso-preview"
            points={lassoPreview.map((point) => `${point.x},${point.y}`).join(' ')}
            fill="none"
            stroke={LASSO_PREVIEW_COLOR}
            strokeWidth={1.5}
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {/* 261024-mz5 Task 2: the selection union box and its nine handles
            (four uniform corners, four non-uniform edge midpoints, rotate).
            Rendered only when the adapter can commit a transform. */}
        {selectionBox !== null && props.onTransformStrokes !== undefined ? (
          <g>
            <rect
              data-testid="stroke-transform-box"
              x={selectionBox.x}
              y={selectionBox.y}
              width={selectionBox.width}
              height={selectionBox.height}
              fill="none"
              stroke={TRANSFORM_HANDLE_COLOR}
              strokeWidth={1.5}
              strokeDasharray="6 4"
              opacity={0.9}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={selectionBox.x + selectionBox.width / 2}
              y1={selectionBox.y}
              x2={selectionBox.x + selectionBox.width / 2}
              y2={selectionBox.y - SCRIPT_TRANSFORM_ROTATE_STEM_PX}
              stroke={TRANSFORM_HANDLE_COLOR}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
            {scriptStrokeTransformHandles(selectionBox).map((handle) =>
              handle.id === 'rotate' ? (
                <circle
                  key={handle.id}
                  data-testid="stroke-transform-handle-rotate"
                  cx={handle.x}
                  cy={handle.y}
                  r={SCRIPT_TRANSFORM_ROTATE_RADIUS_PX}
                  fill="#ffffff"
                  stroke={TRANSFORM_HANDLE_COLOR}
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                />
              ) : (
                <rect
                  key={handle.id}
                  data-testid={`stroke-transform-handle-scale-${handle.id}`}
                  x={handle.x - SCRIPT_TRANSFORM_HANDLE_SIZE_PX / 2}
                  y={handle.y - SCRIPT_TRANSFORM_HANDLE_SIZE_PX / 2}
                  width={SCRIPT_TRANSFORM_HANDLE_SIZE_PX}
                  height={SCRIPT_TRANSFORM_HANDLE_SIZE_PX}
                  fill="#ffffff"
                  stroke={TRANSFORM_HANDLE_COLOR}
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                />
              ),
            )}
          </g>
        ) : null}
        {photoPlaceholders.map((placeholder) => {
          const { corners, diagonalStart, diagonalEnd } = placeholder.geometry;
          const points = corners.map((corner) => `${corner.x},${corner.y}`).join(' ');
          const color = placeholder.designated
            ? PHOTO_PLACEHOLDER_DESIGNATED_COLOR
            : PHOTO_PLACEHOLDER_COLOR;
          return (
            <g
              key={placeholder.photoId}
              data-photo-id={placeholder.photoId}
              data-testid="photo-placement-placeholder"
              style={{ pointerEvents: 'none' }}
            >
              <polygon
                points={points}
                fill="none"
                stroke={PHOTO_PLACEHOLDER_OUTLINE_DARK}
                strokeWidth={3.5}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <polygon
                points={points}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={diagonalStart.x}
                y1={diagonalStart.y}
                x2={diagonalEnd.x}
                y2={diagonalEnd.y}
                stroke={PHOTO_PLACEHOLDER_OUTLINE_DARK}
                strokeWidth={3.5}
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={diagonalStart.x}
                y1={diagonalStart.y}
                x2={diagonalEnd.x}
                y2={diagonalEnd.y}
                stroke={color}
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
            </g>
          );
        })}
      </svg>
  );

  // 261112-i6d: the double-click prop is bound CONDITIONALLY, so without a
  // callback the root's `onDblClick` is literally `undefined`.
  return (
    <div
      data-testid={props.testId}
      style={{
        position: 'absolute',
        inset: '0',
        zIndex: 40,
        pointerEvents: 'auto',
        cursor: 'default',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onDblClick={props.onStrokeDoubleClick ? handleDoubleClick : undefined}
    >
      {svg}
    </div>
  );
}
