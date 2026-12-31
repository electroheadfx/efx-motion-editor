import { useCallback, useEffect, useRef } from 'preact/hooks';
import { signal, type Signal } from '@preact/signals';
import { memo } from 'preact/compat';
import type { ComponentChildren, CSSProperties, TargetedPointerEvent } from 'preact';
import { CopyPlus, Eye, EyeOff, Image, ListChecks, SlidersHorizontal, Spline, SplinePointer, Trash2, X } from 'lucide-preact';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { SidebarScrollArea } from '../../sidebar/SidebarScrollArea';
import { StrokeColorFilterSelect } from './StrokeColorFilterSelect';
import {
  ALL_STROKES_FILTER_LABEL,
  ALL_TIP_FILTER_LABEL,
  ANCHOR_COLOR_EMPTY_READING,
  ANCHOR_CORNER_COMMIT_REFUSED_MESSAGE,
  ANCHOR_CORNER_EMPTY_READING,
  ANCHOR_CORNER_NO_EDIT_REASON,
  ANCHOR_CORNER_OPTIONS,
  ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE,
  ANCHOR_WIDTH_EMPTY_READING,
  ANCHOR_WIDTH_NO_EDIT_REASON,
  AQUARELLE_ANCHOR_WIDTH_DEFAULT,
  AQUARELLE_ANCHOR_WIDTH_MAX,
  AQUARELLE_ANCHOR_WIDTH_MIN,
  AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX,
  AQUARELLE_ANCHOR_WIDTH_STEP,
  CURVE_MODE_OPTIONS,
  FRESH_STROKE_GEOMETRY_SESSION,
  STROKE_POSITION_RANGE,
  STROKE_ROTATION_RANGE,
  STROKE_SCALE_RANGE,
  anchorWidthEffectivePx,
  anchorWidthPatchValue,
  buildAppearancePatch,
  buildPaintSeedVariationPatch,
  filterStrokeListRows,
  geometryMoveDelta,
  geometryTransform,
  listStrokeColorOptions,
  listStrokeTipOptions,
  listStrokeToolOptions,
  matchesStrokeTypeFilter,
  readAnchorColorReading,
  readAnchorCornerReading,
  readAnchorWidthReading,
  readCurveMode,
  readNumericField,
  readPaintSeedVariation,
  resolveAnchorWidthTarget,
  resolvePathEditGate,
  resolveStrokeColorFilter,
  resolveStrokeListRange,
  resolveStrokeSettingsOpen,
  resolveStrokeTipFilter,
  resolveStrokeTipName,
  resolveStrokeToolFilter,
  shouldExitPathEdit,
  shouldMarkSawEmpty,
  sortStrokesTopmostFirst,
  strokeListSummary,
  strokeRowTypeLabel,
  strokeSettingsFields,
  strokeToolFilterLabel,
  strokeToolImpliedTypeFilter,
  type AnchorWidthReading,
  type CurveModeReading,
  type NumericFieldReading,
  type StrokeGeometryControl,
  type StrokeGeometrySession,
  type StrokeSettingsDialogBundle,
  type StrokeToolFilterValue,
} from './strokeSettingsModel';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';
import {
  draftMode,
  frozenCacheVisible,
  scriptSelectedStrokeIds,
  scriptSelectMode,
  setDraftMode,
  setFrozenCacheVisible,
  setStrokeSizePreview,
  strokeSizePreview,
} from './scriptStrokeEdition';
import { scriptStrokeSelectionBox } from './scriptStrokeTransform';
import { clampStackPosition } from './stackOrder';
import {
  SHEET_ID_STROKE_SETTINGS,
  bringSheetToFront,
  closeSheetIfFront,
  releaseSheet,
  sheetZIndex,
} from './floatingSheetStack';
import {
  aquarelleStrokeSettingsDismissed,
  aquarelleStrokeColorFilter,
  aquarelleStrokeTipFilter,
  aquarelleStrokeToolFilter,
  aquarelleStrokeTypeFilter,
  selectAquarelleStroke,
  setAquarelleStrokeSelection,
  setAquarelleStrokeColorFilter,
  setAquarelleStrokeTipFilter,
  setAquarelleStrokeToolFilter,
  toggleAquarelleStrokeSelection,
  type AquarelleStrokeToolFilter,
} from './aquarelleStrokeSelection';
import { enterPathEdit, exitPathEdit, pathEditMutationId, pendingPathEditAnchors, vectorAnchorSelection } from './vectorPathSession';

/**
 * quick 261024-p5q: the Stroke Settings dialog — a selection-gated, movable
 * editing surface for the selected Studio strokes (Brush Move / Water color
 * Select). Patterned on the Photo Reference dialog: no backdrop, no focus
 * trap — the canvas and its transform handles stay interactive behind it.
 *
 * 261024-p5q UAT revision: the header reuses the Document sound modal's
 * chrome (icon + title + rounded-square close) and the internal scroll uses
 * the app's SidebarScrollArea thumb (never the OS scrollbar). The color is
 * not edited here: a read-only thumb shows the selected strokes' color and
 * the one shared picker in the sidebar Color tab commits the change.
 *
 * 261024-vga UAT revision: ONE pinned tab row, always up. The tabs hold no
 * stroke data — a ref-held signal holds only the active tab key. List |
 * Geometry | Stack | Curve: watercolor defaults to LIST (its filter
 * dropdowns, summary and rows) and Geometry keeps the seed variation,
 * Opacity (brush) and transform rows. Stack and Curve are CONTEXT-GATED — a
 * `reorderStroke` seam, one selected vector stroke — and both fall back to
 * List while unavailable. Brush keeps its Geometry | Stack sheet.
 *
 * quick 261111-vg4: the Paint tab is GONE. Per-stroke size/color/wet editing
 * lives in the sidebar Paint/Brush tabs and the top bar (quick 261111-ucf) —
 * this sheet edits GEOMETRY and VECTOR content, never a duplicate paint
 * surface.
 *
 * Dismissal (exact law): `dismissed` is a signal written ONLY by Escape and
 * the header close button. `sawEmptySinceDismiss` is a plain module flag
 * (NOT a signal) marking "the selection was empty at least once after the
 * dismissal", written idempotently in the render body. Open =
 * surfaceActive && size > 0 && (!dismissed || sawEmptySinceDismiss), so a
 * non-empty -> non-empty change never reopens it while empty -> non-empty
 * does. Escape passes through when a focused input/textarea/contenteditable
 * INSIDE the dialog owns the key.
 *
 * 261112-lq4 tab law (exact): the list↔settings VIEW GATE is gone — no header
 * toggle, no view ref, no invalidation marker. `activeSettingsTab` is
 * a PURE render derivation over `settingsTabAvailable`: a requested tab that is
 * unavailable falls back to the default (List for watercolor, Geometry for
 * brush) with NO write-back, so a requested Curve survives an availability dip
 * and returns when a vector stroke is reselected — the shipped Stack
 * precedent. The tab key is session state and survives a close/reopen.
 *
 * Geometry: every row is a release-commit, free-entry SliderStepper. X/Y type
 * an absolute target and commit `target - live centre` in integer px; Scale /
 * Scale X / Scale Y / Rotation apply the delta from that row's last APPLIED
 * value (a refused commit keeps the previous session value). The session is
 * keyed by the selection Set, so a membership change re-baselines to identity.
 * Transforms anchor at the union-box centre of the selected strokes; nothing
 * persists.
 *
 * Stack (261024-vga): for a single selected stroke whose bundle provides
 * `reorderStroke`, a position row states where the stroke sits in the paint
 * order (1 = topmost, the badge law) and places it exactly there through the
 * bundle. The section owns NO stroke-list state. SliderStepper writes its
 * input's DOM value directly on commit and a re-render with an unchanged
 * `value` prop cannot rewrite it, so a ref-held nonce is the row's Preact key:
 * after every commit the input remounts at the live position (a refused
 * placement must never leave the typed value on screen). A ref-held
 * last-emitted guard collapses SliderStepper's Enter + blur pair into ONE
 * reorder call.
 */

interface DragOffset {
  readonly dxPx: number;
  readonly dyPx: number;
}

/**
 * 261024-vga UAT revision: the dialog's layout lives at module scope so it
 * survives selection changes, dismiss/reopen and module switches for the whole
 * Studio lifecycle. It resets only when this module unloads.
 */
const strokeSettingsDragOffset = signal<DragOffset | null>(null);
const strokeSettingsResizeHeight = signal<number | null>(null);

/**
 * Resets the module-level dialog SESSION state: the movable/resizable layout.
 * There is no production call site — a fresh mount reproduces this state.
 */
export function resetStrokeSettingsDialogLayout(): void {
  strokeSettingsDragOffset.value = null;
  strokeSettingsResizeHeight.value = null;
}

interface DragStart {
  readonly pointerX: number;
  readonly pointerY: number;
  readonly baseX: number;
  readonly baseY: number;
  readonly rect: { left: number; top: number; width: number } | null;
}

type StrokeSettingsTab = 'list' | 'geometry' | 'stack' | 'curve';

const STROKE_SETTINGS_TABS: ReadonlyArray<{ key: StrokeSettingsTab; label: string }> = [
  { key: 'list', label: 'List' },
  { key: 'geometry', label: 'Geometry' },
  { key: 'stack', label: 'Stack' },
  { key: 'curve', label: 'Curve' },
];

export interface PhysicsPaintStrokeSettingsDialogProps {
  /** The view-supplied bundle for the ACTIVE module; absent means no dialog. */
  bundle?: StrokeSettingsDialogBundle | null;
}

let sawEmptySinceDismiss = false;

/**
 * 61-11 (T-61-37): the path-edit exit request marker. A PLAIN (non-signal)
 * module flag of the same kind: the render body only DECIDES that the open
 * path edit no longer matches the selection, and the shipped lifecycle effect
 * performs the ONE session write. A signal write here would break
 * `efx-preact-reactivity` rule 6; a second effect would break the sheet's
 * fixed hook order.
 */
let pathEditExitRequested = false;

/** Distance from the canvas region's top/right edges. */
const SURFACE_INSET_PX = 12;

const SURFACE_STYLE: CSSProperties = {
  position: 'absolute',
  top: `${SURFACE_INSET_PX}px`,
  right: `${SURFACE_INSET_PX}px`,
  width: '320px',
  // A definite height is required: the SidebarScrollArea root is a flex child
  // whose inner scroller is absolutely positioned, so an auto-height surface
  // would collapse its track to zero.
  height: 'min(520px, calc(100% - 24px))',
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  boxSizing: 'border-box',
  padding: '0',
  borderRadius: '10px',
  border: '1px solid rgba(255, 255, 255, 0.09)',
  background: 'rgba(28, 30, 34, 0.9)',
  color: 'var(--sidebar-text-primary, #eceff2)',
  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
  pointerEvents: 'auto',
};

const SCROLL_CONTENT_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  padding: '10px 12px 0',
};

/** One tab's content: 15px rhythm between its rows. */
const SECTION_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '15px',
};

const PAINT_ROW_LABEL_STYLE: CSSProperties = {
  fontSize: '11px',
  fontWeight: 600,
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
};

const SEGMENT_LABEL_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  marginBottom: '4px',
};

/** 261024-p5q UAT: a mixed readout is red, never the quiet gray. */
const MIXED_CAPTION_STYLE: CSSProperties = {
  fontSize: '10px',
  fontStyle: 'italic',
  color: '#ef4444',
};

/** 61-11 (E4 empty): the vertex-size block's quiet caption under the row. */
const ANCHOR_WIDTH_CAPTION_STYLE: CSSProperties = {
  display: 'block',
  marginTop: '4px',
  fontSize: '10px',
  fontWeight: 600,
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
};

/**
 * 61-25 (UI-02): the `→ {n} px` readout rides the BrushResponsePanel
 * multiplier grammar — 10px, 600, secondary text, tabular figures and nothing
 * else. A declared constant keeps the four properties from drifting inline.
 */
const ANCHOR_WIDTH_READOUT_STYLE: CSSProperties = {
  fontSize: '10px',
  fontWeight: 600,
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
  fontVariantNumeric: 'tabular-nums',
};

/** 62-UAT: the read-only vertex-colour row — a swatch beside its hex readout. */
const ANCHOR_COLOR_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
};

const ANCHOR_COLOR_SWATCH_STYLE: CSSProperties = {
  width: '18px',
  height: '18px',
  borderRadius: '3px',
  border: '1px solid rgba(159, 165, 174, 0.55)',
  flex: '0 0 auto',
};

const ANCHOR_COLOR_READOUT_STYLE: CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: '10px',
  fontWeight: 600,
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
};

const SEGMENT_GROUP_STYLE: CSSProperties = {
  display: 'flex',
  gap: '4px',
};

const SEGMENT_STYLE: CSSProperties = {
  flex: '1 1 0',
  height: '20px',
  padding: '0',
  borderRadius: '3px',
  border: '1px solid var(--sidebar-border-unselected, rgba(159, 165, 174, 0.55))',
  background: 'transparent',
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
  fontSize: '10px',
  cursor: 'pointer',
};

const SEGMENT_ACTIVE_STYLE: CSSProperties = {
  background: 'var(--color-accent, #2f67e8)',
  borderColor: 'var(--color-accent, #2f67e8)',
  color: '#ffffff',
};

const FINE_FILTERS_ROW_STYLE: CSSProperties = {
  display: 'flex',
  gap: '6px',
  padding: '0 12px 10px',
};

const LIST_SUMMARY_STYLE: CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: '10px',
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
  fontVariantNumeric: 'tabular-nums',
};

/** The Stack identity row: colour dot, serial, public position. */
const STACK_HEADER_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
};

const STACK_DOT_STYLE: CSSProperties = {
  flex: '0 0 10px',
  width: '10px',
  height: '10px',
  borderRadius: '2px',
  border: '1px solid rgba(255, 255, 255, 0.25)',
};

const STACK_SERIAL_STYLE: CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: '10px',
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
  fontVariantNumeric: 'tabular-nums',
};

const STACK_NEIGHBOURS_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: '10px',
  color: 'var(--sidebar-text-secondary, #9aa5b1)',
  fontVariantNumeric: 'tabular-nums',
};

const RESIZE_HANDLE_STYLE: CSSProperties = {
  flex: '0 0 12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'ns-resize',
  touchAction: 'none',
};

const RESIZE_GRIP_STYLE: CSSProperties = {
  width: '34px',
  height: '3px',
  borderRadius: '2px',
  background: 'rgba(255, 255, 255, 0.22)',
};

// quick 261231-lng — the shared rack chunk law (SPEC §5): a section's visible
// sliders chunk 4 per rack-knob row (2..4 per row = rack-knob cells, exactly 1
// = a full-width LED ladder row), both on the Paint tab and in the modals.
const RACK_ROW_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  gap: '6px',
  alignItems: 'stretch',
};

const RACK_CELL_STYLE: CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
};

const RACK_SPACER_STYLE: CSSProperties = { flex: '1 1 0', minWidth: 0 };

interface StrokeSettingsRackEntry {
  key: string;
  render: (theme: SliderTheme) => ComponentChildren;
}

function renderStrokeSettingsRackRows(
  entries: ReadonlyArray<StrokeSettingsRackEntry>,
): ComponentChildren {
  return rackRows(entries).map((chunk) => {
    const theme = rackRowTheme(chunk.length);
    if (chunk.length === 1) {
      return (
        <div key={chunk[0]!.key} class="physics-paint-stroke-settings-rack-row">
          {chunk[0]!.render(theme)}
        </div>
      );
    }
    return (
      <div key={chunk[0]!.key} class="physics-paint-stroke-settings-rack-row" style={RACK_ROW_STYLE}>
        {chunk.map((entry) => (
          <div key={entry.key} class="aquarelle-param-cell" style={RACK_CELL_STYLE}>
            {entry.render(theme)}
          </div>
        ))}
        {Array.from({ length: rackSpacerCount(chunk.length) }, (_, index) => (
          <div
            key={`spacer-${index}`}
            class="aquarelle-param-spacer"
            style={RACK_SPACER_STYLE}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  });
}

export function PhysicsPaintStrokeSettingsDialog({
  bundle,
}: PhysicsPaintStrokeSettingsDialogProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<DragStart | null>(null);
  const resizeStartRef = useRef<{ pointerY: number; height: number; max: number } | null>(null);
  /**
   * The geometry session, keyed by the selection Set instance. A different
   * selection simply resolves FRESH — no render-body signal write, and a new
   * membership always re-baselines to 100% / 0 degrees.
   */
  const geometrySessionRef = useRef<Signal<{ selection: ReadonlySet<number>; session: StrokeGeometrySession } | null> | null>(null);
  if (!geometrySessionRef.current) geometrySessionRef.current = signal(null);
  /**
   * 261024-vga: the Stack row's remount nonce (ref-held signal, read in the
   * render body). Bumped after every attempted placement so the keyed input
   * remounts and rewrites its DOM value from the live position.
   */
  const stackSyncRef = useRef<Signal<number> | null>(null);
  if (!stackSyncRef.current) stackSyncRef.current = signal(0);
  /** Collapses SliderStepper's Enter + blur pair into ONE reorder call. */
  const lastStackEmitRef = useRef<number | null>(null);
  /**
   * 261024-vga / 261112-lq4: the active tab (ref-held, List default). Written
   * ONLY by the tab row's click handler; the availability fallback is a pure
   * render derivation, never a write.
   */
  const settingsTabRef = useRef<Signal<StrokeSettingsTab> | null>(null);
  if (!settingsTabRef.current) settingsTabRef.current = signal<StrokeSettingsTab>('list');
  /**
   * 261101-jmm: the Shift-range anchor, held as the DISPLAYED row index (the
   * StrokeList law). Set by a plain or Cmd/Ctrl click, never by Shift itself.
   */
  const rowAnchorRef = useRef<number>(-1);
  /** 261101-o2m: the previous render's `open` — the dialog-close exit edge. */
  const wasOpenRef = useRef(false);
  /**
   * quick 261130-rvr (UAT fix): the List's scroll container. The
   * follow-the-selection effect below resolves the selected row through it —
   * a stroke near the bottom of a long list is selectable on the canvas yet
   * sits outside the viewport, so its row was invisible.
   */
  const listRef = useRef<HTMLDivElement | null>(null);
  const selection = scriptSelectedStrokeIds.value;
  const engineModule = bundle?.module ?? 'brush';
  const surfaceActive = bundle !== null && bundle !== undefined
    ? (engineModule === 'watercolor' ? scriptSelectMode.value : bundle.brushMoveActive)
    : false;
  // 261029-eur: the dismissal flag is module-level so the select-mode choke
  // point can re-arm it on a genuine off -> on edge. Watercolor Edit mode
  // keeps the sheet open on an empty selection (filter row + caption).
  const dismissed = aquarelleStrokeSettingsDismissed.value;
  const strokeTypeFilter = aquarelleStrokeTypeFilter.value;
  // 261031-euf: the list's finer filters (display-only). Render-body READS
  // only — the EFFECTIVE values below are derived, never written back, so a
  // stored filter the rows do not offer renders All without a state write.
  const strokeToolFilter = aquarelleStrokeToolFilter.value;
  const strokeTipFilter = aquarelleStrokeTipFilter.value;
  // quick 261130-k7o: the third finer filter — display-only, same contract.
  const strokeColorFilter = aquarelleStrokeColorFilter.value;
  // 261101-mvg: the "Preview stroke size" switch. A session-only VIEW
  // preference (never a document edit, never undoable) read by this header
  // leaf and the overlay leaf — never the Studio render body.
  const previewStrokeSize = strokeSizePreview.value;
  // 261101-o2m: the Move/Edit Draft switch. A session-only VIEW mode (never a
  // document edit, never undoable) read by this strip leaf — never the Studio
  // render body.
  const draftOn = draftMode.value;
  // 261101-o2m (D-02): the cache eye — a display-only VIEW preference read by
  // this strip leaf and the cached-base leaf. It never gates a commit, a
  // capture, a save or an export.
  const cacheVisible = frozenCacheVisible.value;
  const keepOpenOnEmpty = bundle?.keepOpenOnEmpty ?? engineModule === 'watercolor';
  const stackSyncNonce = stackSyncRef.current.value;

  // 61-11 (E2 / T-61-37): the Edit path gate. Computed BEFORE the early return
  // so a CLOSED sheet still observes the gate closing — the
  // `sawEmptySinceDismiss` ordering law. `vectorStrokeCount` is a bundle READ
  // (the Studio owns the record seam); a single non-vector selection resolves 0
  // and the entry point explains why it is disabled. Reading the session id
  // here is what makes `aria-pressed` live.
  const selectedMutationId = selection.size === 1 ? ([...selection][0] ?? null) : null;
  const selectedVectorAnchors = selectedMutationId !== null && engineModule === 'watercolor'
    ? (bundle?.readVectorAnchors?.([selectedMutationId]) ?? null)
    : null;
  // 62-02 (D-10): the SAME single-selection read classifies the curve entry —
  // ONE recorded stroke through the Studio bundle, never a fit and never a
  // signal subscription. A vector stroke reads kind `vector`; an eligible
  // painted stroke reads `painted`; a refusal carries its fixed reason.
  const curveEntry = selectedMutationId !== null && engineModule === 'watercolor'
    ? (bundle?.readCurveEntry?.([selectedMutationId]) ?? null)
    : null;
  // quick 261211-gp1 (D-gp1-06): the pending lazy conversion — while the open
  // path edit targets this anchorless painted stroke, the fitted anchors wait
  // in the ONE session latch and the Curve tab/row show the Spline the first
  // gesture will mint. The record stays the PRIMARY source: the latch is read
  // only for the targeted stroke, and only while the record still classifies
  // as painted (an anchorless curve-mode write stays a safe no-op).
  const pendingCurve = selectedMutationId !== null
    && engineModule === 'watercolor'
    && pathEditMutationId.value === String(selectedMutationId)
    && curveEntry?.kind === 'painted'
    ? pendingPathEditAnchors.value
    : null;
  const pathEditGate = resolvePathEditGate({
    selectionSize: selection.size,
    vectorStrokeCount: selectedVectorAnchors !== null ? 1 : 0,
    selectedMutationId,
    pathEditMutationId: pathEditMutationId.value,
    curveEntry,
  });
  const pathEditGateEnabled = pathEditGate.enabled;

  // Plain (non-signal) render-body flag write — the dismissal edge marker.
  // Inert under keepOpenOnEmpty (shouldMarkSawEmpty returns false there).
  if (
    shouldMarkSawEmpty({
      dismissed,
      surfaceActive,
      selectionSize: selection.size,
      keepOpenOnEmpty,
    })
  ) {
    sawEmptySinceDismiss = true;
  }

  // 61-11 (T-61-37): the path-edit exit guard — a plain marker write, never a
  // session write from the render body. Sits BEFORE the early return so a
  // CLOSED sheet still observes the gate closing, and it covers every route
  // out of the mode: deletion, a re-selection, a filter that empties, and the
  // rail-toggle close. The shipped lifecycle effect performs the write.
  const pathEditActive = pathEditMutationId.value !== null;
  // 61-27 (WR-04): the gate stays ENABLED while any one vector stroke is
  // selected, so a bare "gate closed" exit let an open edit on stroke A
  // survive a click on stroke B. This render-body marker is the dependency
  // that changes when the edit's target and the selection disagree — without
  // it the exit marker below would never reach the ONE lifecycle effect.
  const pathEditTargetMismatch = selectedMutationId === null
    || String(selectedMutationId) !== pathEditMutationId.value;
  if (shouldExitPathEdit({
    pathEditActive,
    gateEnabled: pathEditGateEnabled,
    selectedMutationId,
    pathEditMutationId: pathEditMutationId.value,
  })) {
    pathEditExitRequested = true;
  }

  const open = bundle !== null
    && bundle !== undefined
    && resolveStrokeSettingsOpen({
      surfaceActive,
      selectionSize: selection.size,
      dismissed,
      sawEmptySinceDismiss,
      keepOpenOnEmpty,
    });

  /**
   * 261024-vga UAT: close = LEAVE Move/Select (restore the previous tool) so
   * the next stroke selection re-opens the sheet. The legacy sticky dismissal
   * remains only for a bundle without `closeMoveMode`.
   */
  const closeMoveMode = bundle?.closeMoveMode;
  const closeSurface = useCallback(() => {
    // 61-11 (T-61-37): closing the sheet can never leave an open path edit
    // pointing at a stroke nobody is looking at. Session state only — the
    // anchor selection drops with the edit inside the same action.
    exitPathEdit();
    if (closeMoveMode) {
      closeMoveMode();
      return;
    }
    // EVENT-handler write (never a render body). The ONLY reset site is the
    // setAquarelleSelectMode off -> on choke point.
    aquarelleStrokeSettingsDismissed.value = true;
    sawEmptySinceDismiss = false;
  }, [closeMoveMode]);

  // 261029-hy2 CR-01: this sheet opens from the SELECTION — there is no open
  // handler to raise from — so the open transition itself is the raise seam.
  // A lifecycle effect, never a render body (efx-preact-reactivity rule 6).
  useEffect(() => {
    // 261101-o2m (D-04): the dialog-close recompute exit. X, Escape and the
    // rail-toggle close all land here — the sheet never writes the Draft
    // signal itself, so a dirty Draft is settled, never silently dropped.
    // 261112-n3f UAT: closing the sheet also restores the committed sheet —
    // the cache eye is a view preference of the OPEN surface, so a closed
    // panel must never leave the user painting over an invisible sheet.
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = open;
    if (wasOpen && !open) {
      setFrozenCacheVisible(true);
      void bundle?.settleDraft?.();
    }
    // 61-11 (T-61-37): consume the render body's exit marker. This effect is
    // the ONE performer of the session write; a marker that is already clear
    // writes nothing, and the actions themselves are compare-then-write, so a
    // repeated close notifies no subscriber.
    if (pathEditExitRequested) {
      pathEditExitRequested = false;
      exitPathEdit();
    }
    if (!open) {
      // A closed sheet must leave the order — a stale front id would make the
      // front-only Escape gate inert for every sheet that is still open.
      releaseSheet(SHEET_ID_STROKE_SETTINGS);
      return;
    }
    bringSheetToFront(SHEET_ID_STROKE_SETTINGS);
    // 61-27 (WR-04): `pathEditTargetMismatch` is what re-runs this effect when
    // two SINGLE vector strokes swap — `pathEditGateEnabled` never changes on
    // that edge, which is exactly why the exit never fired.
  }, [open, bundle, pathEditGateEnabled, pathEditTargetMismatch]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const target = event.target as {
        closest?: (selector: string) => unknown;
      } | null;
      const editable = target?.closest?.('input, textarea, [contenteditable="true"]');
      if (editable) {
        const insideDialog = (editable as { closest?: (selector: string) => unknown })
          .closest?.('[data-testid="stroke-settings-dialog"]');
        if (insideDialog) return;
      }
      // 261029-hy2 WR-03: front-only dismissal — a background stroke sheet
      // must not swallow the Escape that belongs to the front sheet.
      if (!closeSheetIfFront(SHEET_ID_STROKE_SETTINGS, closeSurface)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, closeSurface]);

  // quick 261130-rvr (UAT fix): the List follows the selection. The sidebar
  // StrokeList precedent, verbatim: one effect keyed on the selection, the
  // newest id (`ReadonlySet` insertion order) resolved to its row, and
  // `block: 'nearest'` so an already-visible row never moves. The tab read
  // re-runs the effect when the List mounts (the row exists only there) — it
  // is inert on every other tab because no list resolves.
  const scrollTab = settingsTabRef.current.value;
  useEffect(() => {
    if (!open || selection.size === 0) return;
    const selectedIds = [...selection];
    const mutationId = selectedIds[selectedIds.length - 1];
    const row = listRef.current?.querySelector(
      `[data-testid="stroke-settings-row-${mutationId}"]`,
    );
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [open, scrollTab, selection]);

  if (!bundle || !open) return null;

  // 261101-jmm: the bundle's delete path — present on watercolor (the Studio
  // passes the SAME handler as Backspace/Delete). Absent hides both trashes.
  const deleteStrokes = bundle.deleteStrokes;
  const duplicateStrokes = bundle.duplicateStrokes;
  const setStrokesHidden = bundle.setStrokesHidden;
  const requestedSettingsTab = settingsTabRef.current.value;
  const strokes = bundle.listStrokes(bundle.playFrame, bundle.canvasSize);
  // 261031-euf: the Studio lists the WHOLE frame (default 'all'), so the
  // dialog applies the shared type filter itself and shows the rows
  // topmost-first. Pure derivations — no state, no signal writes.
  const typeRows = strokes.filter((stroke) => matchesStrokeTypeFilter(stroke, strokeTypeFilter));
  // 261210-mto: the Tool select is the ONE surviving entry point of the
  // deleted Paint | Eraser | All row. When the bundle can route the scope
  // (`setStrokeTypeFilter`), its options enumerate every category present on
  // the WHOLE frame listing — choosing one applies that type scope in the same
  // gesture, so the dropdown never offers an empty combination. A seam-less
  // bundle keeps the legacy derivation byte-identical: tool options come from
  // the TYPE-filtered rows and tip options from the TOOL-filtered rows
  // (checker advisory), so the dropdowns can never offer zero rows.
  // quick 261217-s2u: the frame's photo placements list above the strokes.
  const photoRows = bundle.listPhotoObjects?.(bundle.playFrame) ?? [];
  // quick 261220-egc: the synthetic leading options Photo (placements only)
  // and Paint (paint-kind rows) ride the same option list.
  const toolOptions = listStrokeToolOptions(bundle.setStrokeTypeFilter === undefined ? typeRows : strokes, { hasPhotos: photoRows.length > 0 });
  // 261220-egc: the dropdown must never lie about the scope. A stored fine
  // filter the current rows do not offer resolves read-only to the active
  // type scope (default paint -> 'paint', lift -> 'lift', scope all -> 'all');
  // NO signal write in the render body.
  const resolvedTool = resolveStrokeToolFilter(strokeToolFilter, toolOptions);
  const effectiveTool: StrokeToolFilterValue = resolvedTool !== 'all'
    ? resolvedTool
    : (strokeTypeFilter !== 'all' && toolOptions.includes(strokeTypeFilter) ? strokeTypeFilter : 'all');
  const toolRows = filterStrokeListRows(typeRows, { tool: effectiveTool, tip: 'all', color: 'all' });
  const tipOptions = listStrokeTipOptions(toolRows);
  const effectiveTip = resolveStrokeTipFilter(
    strokeTipFilter,
    tipOptions.map((option) => option.brushId),
  );
  // quick 261130-k7o: colour options derive from the TIP-filtered rows (one
  // level up only), so the 4-level chain stays acyclic and never offers an
  // empty combination. Each effective value is resolved read-only.
  const tipRows = filterStrokeListRows(typeRows, {
    tool: effectiveTool,
    tip: effectiveTip,
    color: 'all',
  });
  const colorOptions = listStrokeColorOptions(tipRows);
  const effectiveColor = resolveStrokeColorFilter(strokeColorFilter, colorOptions);
  const listRows = sortStrokesTopmostFirst(
    filterStrokeListRows(typeRows, {
      tool: effectiveTool,
      tip: effectiveTip,
      color: effectiveColor,
    }),
  );
  // 261101-jmm: the Shift range walks the DISPLAYED order, so the ids are read
  // from the rendered rows (never from the selection's insertion order).
  const displayedIds = listRows.map((stroke) => stroke.mutationId);
  const listSummary = strokeListSummary(bundle.playFrame, strokes);
  // 261112-lq4: the tab law. List is watercolor-only (brush has no list
  // surface); Stack needs the bundle's `reorderStroke` seam; Curve needs one
  // selected VECTOR stroke — the same `selectedVectorAnchors` read the Edit
  // path gate uses — or (quick 261211-gp1) the open path edit's pending lazy
  // conversion, whose fitted anchors are not in the record yet.
  // `activeSettingsTab` is a PURE render derivation with NO write-back (the
  // shipped Stack precedent): a requested tab that is unavailable falls back
  // to the default for this render and returns as soon as it is available
  // again.
  const stackTabAvailable = Boolean(bundle.reorderStroke);
  const curveTabAvailable = engineModule === 'watercolor'
    && (selectedVectorAnchors !== null || pendingCurve !== null);
  const settingsTabAvailable = (key: StrokeSettingsTab): boolean => {
    if (key === 'list') return engineModule === 'watercolor';
    if (key === 'stack') return stackTabAvailable;
    if (key === 'curve') return curveTabAvailable;
    return true;
  };
  const defaultSettingsTab: StrokeSettingsTab = engineModule === 'watercolor'
    ? 'list'
    : 'geometry';
  const activeSettingsTab: StrokeSettingsTab = settingsTabAvailable(requestedSettingsTab)
    ? requestedSettingsTab
    : defaultSettingsTab;

  const ids = [...selection];
  const appearances = bundle.readAppearance(ids, bundle.playFrame);

  const fields = strokeSettingsFields(engineModule);
  /**
   * Brush only: Opacity is a real composited alpha and leads Geometry.
   * Water color has no global opacity — its canonical Pigment (`load`) is
   * edited from the sidebar Paint tab, so Geometry does not mirror it under
   * the name Opacity.
   */
  const opacityField = engineModule === 'watercolor'
    ? undefined
    : fields.find((field) => field.key === 'opacity');
  const numericFields = fields.filter((field) => field.kind === 'numeric');
  const opacityReading = opacityField ? readNumericField(appearances, ids, opacityField) : null;
  // 261031-cf9: the switch is watercolor-only and derived from the salt each
  // appearance carries — never a second boolean.
  const paintSeedVariationActive = readPaintSeedVariation(appearances);

  // 61-11 (VEC-03 / E4): the per-vertex width control. The anchors are the
  // SAME bundle read the header gate uses, the anchor selection is the
  // overlay's ONE signal, and the px readout multiplies the stroke's REAL Size
  // by the anchor factor — never `scriptScale` (T-61-39). Mounted only for a
  // single vector stroke whose bundle can commit the widths.
  // 61-19 (G-5): the commit targets the OPEN path edit's stroke, so a null
  // target reads as EMPTY — the block is inert and its caption states why. The
  // target branches only on values this render body already reads.
  const anchorWidthTarget = resolveAnchorWidthTarget({
    ids,
    pathEditMutationId: pathEditMutationId.value,
  });
  const anchorWidthReading = anchorWidthTarget === null
    ? ANCHOR_WIDTH_EMPTY_READING
    : readAnchorWidthReading(
      selectedVectorAnchors ?? [],
      vectorAnchorSelection.value,
    );
  const anchorWidthAvailable = engineModule === 'watercolor'
    && selectedVectorAnchors !== null
    && bundle.applyAnchorWidths !== undefined;
  // 61-22 (G-11) / 261112-lq4: the ONE mount gate for the SINGLE Anchor width
  // control, inside the Curve tab. `anchorWidthAvailable` already implies a
  // SINGLE selected vector stroke — `selectedVectorAnchors` is resolved only
  // for `selection.size === 1` — so the mount can never address another
  // stroke's anchors (T-61-68). The Size reading rides the SAME ids as the
  // block, so the px readout cannot disagree with what the block writes.
  const anchorWidthSizeField = numericFields.find((field) => field.key === 'size');
  const anchorWidthSizeReading = anchorWidthSizeField === undefined
    ? null
    : readNumericField(appearances, ids, anchorWidthSizeField);
  // The block is CONTEXT-GATED on a real anchor selection — with no selected
  // vertex the reading is the empty constant, so the block disappears instead
  // of mounting inert with a caption.
  const anchorWidthVisible = anchorWidthAvailable
    && anchorWidthSizeReading !== null
    && anchorWidthReading.count > 0;
  // 62-UAT: the selected vertices' EFFECTIVE colour — explicit anchor colour,
  // else the stroke's own. Read-only: the sidebar colour picker stays the ONE
  // writer, so this row never adds a second commit route in the Curve tab.
  const selectedStrokeColor = selectedMutationId === null
    ? null
    : (appearances.find((appearance) => appearance.mutationId === selectedMutationId)?.color ?? null);
  const anchorColorReading = engineModule === 'watercolor' && selectedVectorAnchors !== null
    ? readAnchorColorReading(
      selectedVectorAnchors,
      vectorAnchorSelection.value,
      selectedStrokeColor,
    )
    : ANCHOR_COLOR_EMPTY_READING;
  const anchorColorVisible = engineModule === 'watercolor'
    && selectedVectorAnchors !== null
    && anchorColorReading.count > 0
    && anchorColorReading.color !== null;

  // 61-31 (G-20) / 261112-lq4: the Curve row reading. Spline is an evaluation
  // mode over the same anchors, so only the VECTOR appearances participate. The
  // row MOUNTS IN the Curve tab, after the one Vertex size mount.
  const curveModeReading = readCurveMode(appearances);
  // quick 261211-gp1 (D-gp1-06): the RECORD reading wins whenever it is
  // available; only the pending lazy conversion (an anchorless painted stroke
  // whose fitted anchors are not written yet) falls back to the latch's mode.
  // A mixed/lit option therefore can never lie about an committed record.
  const shownCurveMode: CurveModeReading = curveModeReading.available
    ? curveModeReading
    : pendingCurve !== null
      ? { available: true, mixed: false, mode: pendingCurve.curveMode }
      : curveModeReading;

  // 261112-i6d: the Corner row reading. It shares the ONE path-edit target and
  // the anchor selection the Vertex size control already resolves, so the row
  // can never describe an anchor the open edit cannot write.
  const cornerReading = anchorWidthTarget === null || selectedVectorAnchors === null
    ? ANCHOR_CORNER_EMPTY_READING
    : readAnchorCornerReading(selectedVectorAnchors, vectorAnchorSelection.value);
  // Same context rule as Vertex size: no selected vertex, no block.
  const cornerAvailable = engineModule === 'watercolor'
    && selectedVectorAnchors !== null
    && cornerReading.count > 0
    && bundle.applyAnchorCorners !== undefined;

  const applied = strokeSettingsDragOffset.value;

  /**
   * Geometry is session-relative: the display states what the strokes LAST
   * received, so a refused commit (watercolor re-bake) never advances it.
   * The union box is computed from the SELECTED strokes of this frame only;
   * every transform anchors at its centre.
   */
  const geometryState = geometrySessionRef.current.value;
  const geometrySession = geometryState && geometryState.selection === selection
    ? geometryState.session
    : FRESH_STROKE_GEOMETRY_SESSION;
  const selectionBox = scriptStrokeSelectionBox(
    strokes.filter((stroke) => selection.has(stroke.mutationId)),
  );
  const liveCenter = selectionBox
    ? { x: selectionBox.x + selectionBox.width / 2, y: selectionBox.y + selectionBox.height / 2 }
    : null;

  /**
   * Stack placement is single-stroke only. Neighbours are derived from the
   * public position (1 = topmost), never from the listing order.
   */
  const stackStroke = selection.size === 1
    ? strokes.find((stroke) => stroke.mutationId === ids[0])
    : undefined;
  const stackAbove = stackStroke
    ? strokes.find((stroke) => stroke.stackPosition === stackStroke.stackPosition - 1)
    : undefined;
  const stackBelow = stackStroke
    ? strokes.find((stroke) => stroke.stackPosition === stackStroke.stackPosition + 1)
    : undefined;

  const commitStackPosition = (positionFromTop: number) => {
    const reorderStroke = bundle.reorderStroke;
    if (!reorderStroke || !stackStroke) return;
    const clamped = clampStackPosition(positionFromTop, stackStroke.stackTotal);
    // The live slot is not a commit — and it must never re-key the input.
    if (clamped === stackStroke.stackPosition) return;
    // Enter commits, then the blur it triggers commits again in the same tick.
    if (lastStackEmitRef.current === clamped) return;
    lastStackEmitRef.current = clamped;
    queueMicrotask(() => {
      if (lastStackEmitRef.current === clamped) lastStackEmitRef.current = null;
    });
    // Remount the position input at the LIVE position, even when the commit
    // was refused and the `value` prop is unchanged.
    stackSyncRef.current!.value += 1;
    void reorderStroke(stackStroke.mutationId, clamped);
  };

  const commitGeometryTransform = (control: StrokeGeometryControl, nextValue: number) => {
    if (!liveCenter) return;
    const result = geometryTransform(control, nextValue, geometrySession, liveCenter);
    if (!result) return;
    // Keyed by the captured selection: a membership change mid-flight leaves
    // the NEW selection on its fresh baseline instead of inheriting this one.
    const commitSelection = selection;
    void Promise.resolve(bundle.transformStrokes([...commitSelection], result.transform))
      .then((ok) => {
        if (!ok) return;
        geometrySessionRef.current!.value = {
          selection: commitSelection,
          session: result.nextSession,
        };
      });
  };

  const commitGeometryMove = (axis: 'x' | 'y', nextValue: number) => {
    if (!liveCenter) return;
    const target = axis === 'x'
      ? { x: nextValue, y: liveCenter.y }
      : { x: liveCenter.x, y: nextValue };
    const delta = geometryMoveDelta(target, liveCenter);
    if (!delta) return;
    void Promise.resolve(bundle.moveStrokes(ids, delta.dxPx, delta.dyPx));
  };

  // quick 261231-lng — the Geometry sliders as rack slot specs (SPEC §5):
  // Opacity (when the stroke has one), X, Y, Scale, Scale X, Scale Y and
  // Rotation chunk through rackRows — [Opacity?, X, Y, Scale] then
  // [Scale X, Scale Y, Rotation]. Each entry keeps its data-testid wrapper
  // and the shipped props/handlers, taking the row theme.
  const geometryEntries: StrokeSettingsRackEntry[] = [];
  if (liveCenter) {
    const center = liveCenter;
    if (opacityField && opacityReading) {
      const field = opacityField;
      const reading = opacityReading;
      geometryEntries.push({
        key: 'opacity',
        render: (theme) => (
          <div key="opacity" data-testid="stroke-settings-geometry-opacity">
            <SliderStepper
              theme={theme}
              label="Opacity"
              ariaLabel="Opacity"
              value={reading.value}
              min={field.min}
              max={field.max}
              step={field.step}
              mixed={reading.mixed}
              commitOnRelease
              allowOutOfRangeEntry
              onChange={(value) => {
                void bundle.applyAppearance(
                  ids,
                  buildAppearancePatch(engineModule, field.key, value),
                );
              }}
            />
          </div>
        ),
      });
    }
    geometryEntries.push(
      {
        key: 'x',
        render: (theme) => (
          <div key="x" data-testid="stroke-settings-geometry-x">
            <SliderStepper
              theme={theme}
              label="X"
              ariaLabel="X"
              value={Math.round(center.x)}
              min={STROKE_POSITION_RANGE.min}
              max={STROKE_POSITION_RANGE.max}
              step={1}
              freeEntry
              commitOnRelease
              allowOutOfRangeEntry
              onChange={(value) => commitGeometryMove('x', value)}
            />
          </div>
        ),
      },
      {
        key: 'y',
        render: (theme) => (
          <div key="y" data-testid="stroke-settings-geometry-y">
            <SliderStepper
              theme={theme}
              label="Y"
              ariaLabel="Y"
              value={Math.round(center.y)}
              min={STROKE_POSITION_RANGE.min}
              max={STROKE_POSITION_RANGE.max}
              step={1}
              freeEntry
              commitOnRelease
              allowOutOfRangeEntry
              onChange={(value) => commitGeometryMove('y', value)}
            />
          </div>
        ),
      },
      {
        key: 'scale',
        render: (theme) => (
          <div key="scale" data-testid="stroke-settings-geometry-scale">
            <SliderStepper
              theme={theme}
              label="Scale"
              ariaLabel="Scale"
              value={geometrySession.uniformPct}
              min={STROKE_SCALE_RANGE.min}
              max={STROKE_SCALE_RANGE.max}
              step={1}
              freeEntry
              commitOnRelease
              allowOutOfRangeEntry
              onChange={(value) => commitGeometryTransform('uniform', value)}
            />
          </div>
        ),
      },
      {
        key: 'scale-x',
        render: (theme) => (
          <div key="scale-x" data-testid="stroke-settings-geometry-scale-x">
            <SliderStepper
              theme={theme}
              label="Scale X"
              ariaLabel="Scale X"
              value={geometrySession.scaleXPct}
              min={STROKE_SCALE_RANGE.min}
              max={STROKE_SCALE_RANGE.max}
              step={1}
              freeEntry
              commitOnRelease
              allowOutOfRangeEntry
              onChange={(value) => commitGeometryTransform('scaleX', value)}
            />
          </div>
        ),
      },
      {
        key: 'scale-y',
        render: (theme) => (
          <div key="scale-y" data-testid="stroke-settings-geometry-scale-y">
            <SliderStepper
              theme={theme}
              label="Scale Y"
              ariaLabel="Scale Y"
              value={geometrySession.scaleYPct}
              min={STROKE_SCALE_RANGE.min}
              max={STROKE_SCALE_RANGE.max}
              step={1}
              freeEntry
              commitOnRelease
              allowOutOfRangeEntry
              onChange={(value) => commitGeometryTransform('scaleY', value)}
            />
          </div>
        ),
      },
      {
        key: 'rotation',
        render: (theme) => (
          <div key="rotation" data-testid="stroke-settings-geometry-rotation">
            <SliderStepper
              theme={theme}
              label="Rotation"
              ariaLabel="Rotation"
              value={geometrySession.rotationDeg}
              min={STROKE_ROTATION_RANGE.min}
              max={STROKE_ROTATION_RANGE.max}
              step={1}
              freeEntry
              commitOnRelease
              allowOutOfRangeEntry
              onChange={(value) => commitGeometryTransform('rotation', value)}
            />
          </div>
        ),
      },
    );
  }

  const onHeaderPointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.() ?? null;
    const base = strokeSettingsDragOffset.value;
    dragStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      baseX: base?.dxPx ?? 0,
      baseY: base?.dyPx ?? 0,
      rect: rect ? { left: rect.left, top: rect.top, width: rect.width } : null,
    };
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onHeaderPointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    let nextX = start.baseX + (event.clientX - start.pointerX);
    let nextY = start.baseY + (event.clientY - start.pointerY);
    // Keep at least 80px visible horizontally and the header reachable.
    if (start.rect && typeof window !== 'undefined') {
      nextX = start.baseX + Math.min(
        Math.max(nextX - start.baseX, 80 - start.rect.width - start.rect.left),
        window.innerWidth - 80 - start.rect.left,
      );
      nextY = start.baseY + Math.min(
        Math.max(nextY - start.baseY, -start.rect.top),
        window.innerHeight - 48 - start.rect.top,
      );
    }
    strokeSettingsDragOffset.value = { dxPx: nextX, dyPx: nextY };
  };

  const endHeaderDrag = () => {
    dragStartRef.current = null;
  };

  const onResizePointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.();
    if (!rect) return;
    // Grow to the APP bottom, not the canvas region's: the sheet overlays the
    // region without being clipped by it.
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : rect.top + rect.height;
    resizeStartRef.current = {
      pointerY: event.clientY,
      height: rect.height,
      max: Math.max(240, viewportHeight - rect.top - SURFACE_INSET_PX),
    };
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onResizePointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const start = resizeStartRef.current;
    if (!start) return;
    const next = Math.min(start.max, Math.max(240, start.height + (event.clientY - start.pointerY)));
    strokeSettingsResizeHeight.value = next;
  };

  const endResize = () => {
    resizeStartRef.current = null;
  };

  const resizedHeight = strokeSettingsResizeHeight.value;

  return (
    <div
      ref={surfaceRef}
      data-testid="stroke-settings-dialog"
      role="dialog"
      aria-label="Stroke settings"
      // Capture phase: the Close button stops pointerdown propagation, and a
      // press on it must still raise the sheet.
      onPointerDownCapture={() => bringSheetToFront(SHEET_ID_STROKE_SETTINGS)}
      style={{
        ...SURFACE_STYLE,
        zIndex: sheetZIndex(SHEET_ID_STROKE_SETTINGS),
        height: resizedHeight === null ? SURFACE_STYLE.height : `${resizedHeight}px`,
        transform: `translate(${applied?.dxPx ?? 0}px, ${applied?.dyPx ?? 0}px)`,
      }}
    >
      <div
        class="physics-paint-photo-reference-header"
        data-testid="stroke-settings-header"
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={endHeaderDrag}
        onPointerCancel={endHeaderDrag}
      >
        <SlidersHorizontal
          size={15}
          class="physics-paint-photo-reference-header-icon"
          aria-hidden="true"
        />
        <strong>Stroke settings</strong>
        <span class="physics-paint-photo-reference-header-spacer" aria-hidden="true" />
        {engineModule === 'watercolor' && duplicateStrokes ? (
          <button
            type="button"
            data-testid="stroke-settings-duplicate-selection"
            class="physics-paint-stroke-settings-header-button"
            aria-label="Duplicate selected strokes"
            title="Duplicate selected strokes"
            // A per-row duplicate owns the single-stroke case.
            disabled={selection.size < 2}
            // The header is the drag handle (see Close below).
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              void duplicateStrokes([...selection]);
            }}
          >
            <CopyPlus size={12} aria-hidden="true" />
          </button>
        ) : null}
        {engineModule === 'watercolor' && deleteStrokes ? (
          <button
            type="button"
            data-testid="stroke-settings-delete-selection"
            class="physics-paint-stroke-settings-header-button"
            aria-label="Delete selected strokes"
            title="Delete selected strokes"
            // A per-row trash owns the single-stroke case.
            disabled={selection.size < 2}
            // The header is the drag handle (see Close below).
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              void deleteStrokes([...selection]);
            }}
          >
            <Trash2 size={12} aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          class="physics-paint-photo-reference-close"
          data-testid="stroke-settings-close"
          aria-label="Close"
          title="Close"
          // The header is the drag handle: its pointerdown captures the
          // pointer and calls preventDefault, which suppresses this button's
          // click. Stop the press here so Close stays clickable.
          onPointerDown={(event) => event.stopPropagation()}
          onClick={closeSurface}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>

      {/* 261101-o2m (D-01): the Draft strip sits below the header icon row and
          ABOVE the tab body, so it is reachable under every tab. The switch's
          OFF click is ROUTED to the bundle's settle — a dirty Draft may only
          leave through its recompute, never a raw signal write. 261112-lq4:
          Edit path and Preview stroke size moved here from the header row; the
          strip carries exactly ONE text label (Draft). */}
      {engineModule === 'watercolor' ? (
        <div
          class="physics-paint-stroke-settings-draft-row"
          data-testid="stroke-settings-draft-row"
        >
          <span class="physics-paint-stroke-settings-draft-row-label">Draft</span>
          <button
            type="button"
            data-testid="stroke-settings-draft-switch"
            role="switch"
            aria-checked={draftOn ? 'true' : 'false'}
            aria-label="Draft"
            title="Draft — suspend the watercolor re-render until you turn it off"
            class={`physics-paint-script-switch${draftOn ? ' is-on' : ''}`}
            // The strip is not a drag handle, but the press guard is kept so a
            // press never starts pointer work above it.
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              // OFF is routed, never written: the settle clears the invariant
              // and then flips the mode (a bundle without one leaves Draft ON).
              if (draftMode.peek()) {
                void bundle.settleDraft?.();
                return;
              }
              // ON awaits the pre-edit base arming; a refused recovery leaves
              // the sheet Live with the Studio's reason surfaced.
              if (!bundle.armDraft) {
                setDraftMode(true);
                return;
              }
              void bundle.armDraft().then((armed) => {
                if (armed) setDraftMode(true);
              });
            }}
          >
            <span class="physics-paint-script-switch-track" aria-hidden="true">
              <span class="physics-paint-script-switch-knob" />
            </span>
          </button>
          <span class="physics-paint-stroke-settings-draft-row-spacer" aria-hidden="true" />
          <button
            type="button"
            data-testid="stroke-settings-spline-pointer"
            class="physics-paint-stroke-settings-header-button physics-paint-stroke-settings-preview-toggle"
            aria-pressed={pathEditGate.pressed}
            aria-label="Edit path"
            title={pathEditGate.title}
            // 61-11 (E2): one vector stroke is the ONLY editable state. The
            // reason lives in `title` so this fixed 22x22 icon never renders
            // text, and a multi-selection states its own reason.
            disabled={!pathEditGate.enabled}
            // The strip is not a drag handle, but the press guard is kept so a
            // press never starts pointer work above it.
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              // Pressed means the session already edits this stroke: the same
              // button leaves. Two distinct session actions, never a signal
              // write from this leaf.
              if (pathEditGate.pressed) {
                exitPathEdit();
                return;
              }
              const target = selectedMutationId;
              if (target === null) return;
              // 62-02 (D-03): an eligible painted stroke enters through the
              // Studio's lazy fit (arm, fit, bracket, latch); the leaf itself
              // fits nothing and writes nothing. A vector stroke keeps the
              // shipped session action — same button, same latch.
              if (curveEntry?.kind === 'painted') {
                // The entrance publishes its own refusals; a rejection here
                // (a throw outside its durable-base arm) must not become an
                // unhandled rejection with no visible error.
                void Promise.resolve(bundle?.enterPaintedCurve?.([target])).catch(
                  (error: unknown) => {
                    console.error('[stroke-settings] painted curve entry failed:', error);
                  },
                );
                return;
              }
              // Session action only: the Studio's overlay owns the record seam.
              enterPathEdit(String(target));
            }}
          >
            <SplinePointer size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="stroke-settings-preview-stroke-size"
            class="physics-paint-stroke-settings-header-button physics-paint-stroke-settings-preview-toggle"
            aria-pressed={previewStrokeSize}
            aria-label="Preview stroke size"
            title="Preview stroke size — draw every stroke as the area it covers"
            // A view preference, never a selection action: the swatch stays
            // clickable on an empty selection (only the surface gate hides it).
            // The strip is not a drag handle, but the press guard is kept so a
            // press never starts pointer work above it.
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => setStrokeSizePreview(!strokeSizePreview.peek())}
          >
            <Spline size={16} aria-hidden="true" />
          </button>
          {/* 261101-o2m (D-02): the cache eye — ALWAYS available (Draft and
              Live, both views, never disabled). Display-only: it hides the
              committed sheet through a CSS modifier, so the decode cache stays
              warm and no capture, save or export ever reads it. */}
          <button
            type="button"
            data-testid="stroke-settings-cache-visibility"
            class="physics-paint-stroke-settings-header-button"
            aria-pressed={cacheVisible}
            aria-label="Show or hide the committed sheet"
            title={cacheVisible
              ? 'Hide the committed sheet'
              : 'Show the committed sheet'}
            // The strip is not a drag handle, but the press guard is kept so a
            // press never starts pointer work above it.
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => setFrozenCacheVisible(!frozenCacheVisible.peek())}
          >
            {cacheVisible
              ? <Eye size={16} aria-hidden="true" />
              : <EyeOff size={16} aria-hidden="true" />}
          </button>
        </div>
      ) : null}

      {/* 261112-lq4: the tab row is ALWAYS up — no view gate. Each tab hides
          only when its context is unavailable (`settingsTabAvailable`), and a
          requested tab that is hidden falls back to the default for this
          render (pure derivation, no write-back). */}
      <div
        class="physics-paint-options-tabs physics-paint-stroke-settings-tabs"
        role="tablist"
        aria-label="Stroke settings sections"
        data-testid="stroke-settings-tabs"
      >
        {STROKE_SETTINGS_TABS.map((tab) => {
          if (!settingsTabAvailable(tab.key)) return null;
          const active = activeSettingsTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              data-testid={`stroke-settings-tab-${tab.key}`}
              aria-selected={active}
              class={`physics-paint-options-tab${active ? ' active' : ''}`}
              onClick={() => {
                settingsTabRef.current!.value = tab.key;
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <SidebarScrollArea class="physics-paint-stroke-settings-scroll" interactive>
        <div style={SCROLL_CONTENT_STYLE}>
          {activeSettingsTab === 'list' ? (
            <div
              ref={listRef}
              data-testid="stroke-settings-list"
              class="physics-paint-stroke-settings-list"
            >
              {/* 261112-lq4: the fine-filter row is the List tab's TOP row —
                  it lives inside the list container now that the segmented
                  type row is gone. */}
              <div data-testid="stroke-settings-fine-filters" style={FINE_FILTERS_ROW_STYLE}>
                {/* 261210-mto: this tool select is the sheet's ONE filter entry
                    point — it replaces the deleted Paint | Eraser | All row.
                    Choosing Eraser routes the lift-only scope, All strokes
                    routes the unfiltered scope, and every paint category (and
                    the explicit Paint option) routes the paint scope — through
                    `bundle.setStrokeTypeFilter`, the ONE selection setter the
                    Studio wires (the selection is pruned to the new scope and
                    the finer filters reset on a real change). quick 261220-egc:
                    Photo is offered only when the frame has placements and is
                    display-only — it routes NO scope write and lists the photo
                    row(s) instead of the strokes. Guardrail — the dialog itself
                    never imports or calls `setAquarelleStrokeTypeFilter`: that
                    setter owns the global filter behind hit-testing, the
                    overlay, Select-All and the top-bar Edit switch, and only
                    the Studio may hand it across the seam. An absent seam keeps
                    the display-only fallback: options derive from the
                    TYPE-filtered rows and the pick only narrows the list.
                    quick 261130-k7o: the Colors select below is display-only
                    too — its options derive from the TIP-filtered rows and its
                    stored value is resolved read-only (a stale colour renders
                    All with no write). Platform note: a native HTML <option>
                    cannot paint a swatch inside a WKWebView menu, so the chip
                    beside the select carries the ACTIVE colour — never
                    replace this select with a custom listbox. The chip mounts
                    only while a colour filters: under All colors it was a
                    hollow outline that read as a stray checkbox (live UAT). */}
                <select
                  class="physics-paint-stroke-settings-select"
                  data-testid="stroke-settings-tool-filter"
                  aria-label="Tool filter"
                  value={effectiveTool}
                  onChange={(event) => {
                    const nextTool = event.currentTarget.value as AquarelleStrokeToolFilter;
                    // 261210-mto (D-mto-05): the ONE gesture, event-path only.
                    // The seam runs FIRST: a REAL scope change prunes the
                    // selection to the new scope and resets the finer filters
                    // (the shipped compare-then-write setter); an idempotent
                    // write keeps them. quick 261220-egc: the implied-scope map
                    // is a closed switch — Photo is display-only and returns
                    // null (NO seam call), Paint routes the paint scope, All
                    // strokes the unfiltered scope, Eraser the lift-only scope.
                    const nextTypeFilter = strokeToolImpliedTypeFilter(nextTool);
                    if (nextTypeFilter !== null) bundle.setStrokeTypeFilter?.(nextTypeFilter);
                    // An absent seam (or a display-only Photo pick) cannot
                    // route the scope: the APPLIED scope stays the displayed
                    // one (display-only narrowing).
                    const appliedTypeFilter = nextTypeFilter === null
                      ? strokeTypeFilter
                      : bundle.setStrokeTypeFilter === undefined
                        ? strokeTypeFilter
                        : nextTypeFilter;
                    // The tip is judged against the NEW scope's rows, so an
                    // orphaned recorded tip falls back to All in the gesture.
                    const nextTipIds = listStrokeTipOptions(
                      filterStrokeListRows(
                        strokes.filter(
                          (stroke) => matchesStrokeTypeFilter(stroke, appliedTypeFilter),
                        ),
                        { tool: nextTool, tip: 'all', color: 'all' },
                      ),
                    ).map((option) => option.brushId);
                    // Read the stored tip FRESH after the seam call: a real
                    // scope change reset it to 'all'; an idempotent write kept
                    // the stored value.
                    setAquarelleStrokeTipFilter(
                      resolveStrokeTipFilter(aquarelleStrokeTipFilter.value, nextTipIds),
                    );
                    setAquarelleStrokeToolFilter(nextTool);
                  }}
                >
                  <option value="all">{ALL_STROKES_FILTER_LABEL}</option>
                  {toolOptions.map((tool) => (
                    <option key={tool} value={tool}>{strokeToolFilterLabel(tool)}</option>
                  ))}
                </select>
                {tipOptions.length > 1 ? (
                  <select
                    class="physics-paint-stroke-settings-select"
                    data-testid="stroke-settings-tip-filter"
                    aria-label="Tip filter"
                    value={effectiveTip}
                    onChange={(event) => setAquarelleStrokeTipFilter(event.currentTarget.value)}
                  >
                    <option value="all">{ALL_TIP_FILTER_LABEL}</option>
                    {tipOptions.map((option) => (
                      <option key={option.brushId} value={option.brushId}>{option.name}</option>
                    ))}
                  </select>
                ) : null}
                {colorOptions.length > 1 ? (
                  <StrokeColorFilterSelect
                    value={effectiveColor}
                    options={colorOptions}
                    onSelect={setAquarelleStrokeColorFilter}
                  />
                ) : null}
                {/* 2026-11-30: select every stroke the fine filters list —
                    exactly the ids (and order) the rows render, so the action
                    always matches what the artist sees. */}
                <button
                  type="button"
                  data-testid="stroke-settings-select-all-filtered"
                  class="physics-paint-stroke-settings-header-button physics-paint-stroke-settings-header-button--labelled"
                  aria-label="Select all filtered strokes"
                  title="Select all filtered strokes"
                  disabled={displayedIds.length === 0}
                  // Not a drag handle, but the press guard is kept so a press
                  // never starts pointer work above it.
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => setAquarelleStrokeSelection(displayedIds)}
                >
                  <ListChecks size={14} aria-hidden="true" />
                  <span>Select all</span>
                </button>
              </div>
              <span data-testid="stroke-settings-list-summary" style={LIST_SUMMARY_STYLE}>
                {listSummary}
              </span>
              {photoRows.map((photo) => (
                <div
                  key={`photo-${photo.photoId}`}
                  data-testid={`stroke-settings-photo-row-${photo.photoId}`}
                  class={`physics-paint-stroke-settings-list-item physics-paint-stroke-settings-photo-row${photo.designated ? ' is-selected' : ''}`}
                >
                  <button
                    type="button"
                    data-testid={`stroke-settings-photo-${photo.photoId}`}
                    class="physics-paint-stroke-settings-list-row"
                    aria-pressed={photo.designated}
                    aria-label={`${photo.label}, opacity ${photo.opacityPercent}%`}
                    style={{ textTransform: 'none' }}
                    onClick={() => bundle.designatePhotoObject?.(
                      photo.designated ? null : photo.photoId,
                    )}
                  >
                    <Image size={13} aria-hidden="true" />
                    <span
                      data-testid="stroke-settings-photo-title"
                      class="physics-paint-stroke-settings-list-title"
                    >
                      {photo.label}
                    </span>
                    <span class="physics-paint-stroke-settings-list-meta">
                      <span
                        data-testid="stroke-settings-photo-opacity"
                        class="physics-paint-stroke-settings-list-position"
                      >
                        {`${photo.opacityPercent}%`}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid={`stroke-settings-photo-delete-${photo.photoId}`}
                    class="physics-paint-stroke-settings-list-row-delete"
                    aria-label="Delete photo placement"
                    title="Delete photo placement"
                    disabled={bundle.deletePhotoObject === undefined}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      bundle.deletePhotoObject?.(photo.photoId);
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {effectiveTool === 'photo' ? null : strokes.length === 0 ? (
                <span data-testid="stroke-settings-list-empty-frame" style={PAINT_ROW_LABEL_STYLE}>
                  No strokes on this frame.
                </span>
              ) : listRows.length === 0 ? (
                <span data-testid="stroke-settings-list-empty-filter" style={PAINT_ROW_LABEL_STYLE}>
                  No strokes match this filter.
                </span>
              ) : listRows.map((stroke, index) => {
                const typeLabel = strokeRowTypeLabel(stroke);
                const tipName = resolveStrokeTipName(stroke.brushId);
                const selected = selection.has(stroke.mutationId);
                // quick 261130-rvr (UAT fix): a row action follows the canvas
                // Alt+click law — when the pressed row belongs to a
                // multi-selection the action covers the WHOLE selection (every
                // handler batches its ids into ONE undo), otherwise it covers
                // only this row. The eye's target state is always the pressed
                // row's: a visible row hides the selection, a hidden row shows
                // it back.
                const actionIds = selected && selection.size > 1
                  ? [...selection]
                  : [stroke.mutationId];
                const actionLabel = actionIds.length > 1
                  ? `${actionIds.length} selected strokes`
                  : `stroke #${stroke.serial}`;
                return (
                  <div
                    key={stroke.mutationId}
                    data-testid={`stroke-settings-row-${stroke.mutationId}`}
                    class={`physics-paint-stroke-settings-list-item${selected ? ' is-selected' : ''}${stroke.hidden === true ? ' is-hidden' : ''}`}
                    onClick={(event) => {
                      // The StrokeList multi-select law, on the ONE shared
                      // selection signal: plain replaces, Cmd/Ctrl toggles,
                      // Shift takes the inclusive displayed range from the
                      // last plain/Cmd click. Shift without an anchor is a
                      // plain click. No move code lives here — the canvas
                      // drag, transform handles and Geometry rows already
                      // operate on the whole selection.
                      //
                      // The CARD owns the press (the StrokeList precedent) so
                      // the serial, which sits outside the button past the
                      // trash, still selects: a button press bubbles up here
                      // and the trash stops its own.
                      if (event.shiftKey && rowAnchorRef.current >= 0) {
                        setAquarelleStrokeSelection(
                          resolveStrokeListRange(displayedIds, rowAnchorRef.current, index),
                        );
                        return;
                      }
                      if (event.metaKey || event.ctrlKey) {
                        toggleAquarelleStrokeSelection(stroke.mutationId);
                        rowAnchorRef.current = index;
                        return;
                      }
                      selectAquarelleStroke(stroke.mutationId);
                      rowAnchorRef.current = index;
                    }}
                  >
                    <button
                      type="button"
                      data-testid={`stroke-settings-stroke-${stroke.mutationId}`}
                      aria-label={`${typeLabel} stroke #${stroke.serial}, ${tipName}, position ${stroke.stackPosition} of ${stroke.stackTotal}`}
                      class="physics-paint-stroke-settings-list-row"
                      style={{ textTransform: 'none' }}
                    >
                      <span
                        data-testid="stroke-settings-stroke-dot"
                        class="physics-paint-stroke-settings-list-dot"
                        style={{ backgroundColor: stroke.color }}
                      />
                      <span
                        data-testid="stroke-settings-stroke-title"
                        class="physics-paint-stroke-settings-list-title"
                      >
                        <span
                          data-testid="stroke-settings-stroke-type"
                          class="physics-paint-stroke-settings-list-type"
                        >
                          {typeLabel}
                        </span>
                        {/* quick 261130-rvr (UAT fix): the serial rides the
                            type's line — as the card's fifth grid child it
                            wrapped onto its own row, grew the card and read as
                            a mystery number in the bottom-left corner. */}
                        <span
                          data-testid="stroke-settings-stroke-serial"
                          class="physics-paint-stroke-settings-list-serial"
                        >
                          {`#${stroke.serial}`}
                        </span>
                      </span>
                      <span class="physics-paint-stroke-settings-list-meta">
                        <span
                          data-testid="stroke-settings-stroke-position"
                          class="physics-paint-stroke-settings-list-position"
                        >
                          {`${stroke.stackPosition}/${stroke.stackTotal}`}
                        </span>
                        <span
                          data-testid="stroke-settings-stroke-tip"
                          class="physics-paint-stroke-settings-list-tip"
                        >
                          {tipName}
                        </span>
                        {stroke.customResponse ? (
                          <span
                            data-testid="stroke-settings-stroke-custom"
                            class="physics-paint-stroke-settings-list-custom"
                          >
                            Custom response
                          </span>
                        ) : null}
                      </span>
                    </button>
                    {setStrokesHidden ? (
                      <button
                        type="button"
                        data-testid={`stroke-settings-row-visibility-${stroke.mutationId}`}
                        class="physics-paint-stroke-settings-row-visibility"
                        aria-pressed={stroke.hidden === true}
                        aria-label={stroke.hidden === true
                          ? `Show ${actionLabel}`
                          : `Hide ${actionLabel}`}
                        title={stroke.hidden === true
                          ? `Show ${actionLabel}`
                          : `Hide ${actionLabel}`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          // Sibling of the row button: never let the press
                          // reach the selectable row, and run NO selection
                          // setter — the visibility path owns the outcome.
                          event.stopPropagation();
                          void setStrokesHidden(actionIds, stroke.hidden !== true);
                        }}
                      >
                        {stroke.hidden === true
                          ? <EyeOff size={15} aria-hidden="true" />
                          : <Eye size={15} aria-hidden="true" />}
                      </button>
                    ) : null}
                    {duplicateStrokes ? (
                      <button
                        type="button"
                        data-testid={`stroke-settings-row-duplicate-${stroke.mutationId}`}
                        class="physics-paint-stroke-settings-list-row-duplicate"
                        aria-label={`Duplicate ${actionLabel}`}
                        title={`Duplicate ${actionLabel}`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          // Sibling of the row button: never let the press
                          // reach the selectable row, and run NO selection
                          // setter — the duplicate handler selects the clones
                          // only on success.
                          event.stopPropagation();
                          void duplicateStrokes(actionIds);
                        }}
                      >
                        <CopyPlus size={15} aria-hidden="true" />
                      </button>
                    ) : null}
                    {deleteStrokes ? (
                      <button
                        type="button"
                        data-testid={`stroke-settings-row-delete-${stroke.mutationId}`}
                        class="physics-paint-stroke-settings-list-row-delete"
                        aria-label={`Delete ${actionLabel}`}
                        title={`Delete ${actionLabel}`}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                          // Sibling of the row button: never let the press
                          // reach the selectable row, and run NO selection
                          // setter — the delete path owns the outcome.
                          event.stopPropagation();
                          void deleteStrokes(actionIds);
                        }}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}

          {activeSettingsTab === 'geometry' ? (
            liveCenter ? (
              <div style={SECTION_STYLE} data-testid="stroke-settings-geometry">
              {engineModule === 'watercolor' ? (
                <div data-testid="stroke-settings-paint-seed-variation">
                  <button
                    type="button"
                    class={`physics-paint-script-switch${paintSeedVariationActive ? ' is-on' : ''}`}
                    role="switch"
                    aria-checked={paintSeedVariationActive ? 'true' : 'false'}
                    title={paintSeedVariationActive
                      ? 'Paint seed variation on — every committed re-bake re-rolls the paint texture'
                      : 'Paint seed variation — re-roll the paint texture on every committed re-bake'}
                    onClick={() => {
                      void bundle.applyAppearance(
                        ids,
                        buildPaintSeedVariationPatch(!paintSeedVariationActive),
                      );
                    }}
                  >
                    <span class="physics-paint-script-switch-track" aria-hidden="true">
                      <span class="physics-paint-script-switch-knob" />
                    </span>
                    <span class="physics-paint-script-switch-label">Paint seed variation</span>
                  </button>
                </div>
              ) : null}
              {renderStrokeSettingsRackRows(geometryEntries)}
              </div>
            ) : (
              <span data-testid="stroke-settings-geometry-empty" style={PAINT_ROW_LABEL_STYLE}>
                No stroke geometry available
              </span>
            )
          ) : null}

          {/* 261112-lq4: the Curve tab — the ONE Vertex size mount plus the
              Curve and Corner rows. Context-gated on one selected VECTOR
              stroke, so no control here can address another stroke's anchors. */}
          {activeSettingsTab === 'curve' ? (
            <div style={SECTION_STYLE} data-testid="stroke-settings-curve">
              {/* 61-22 (G-11): the sheet's ONE Anchor width mount, for exactly
                  one selected vector stroke. The conditional mount leaves no
                  empty node when the gate closes (multi-selection or a stroke
                  without anchors). */}
              {anchorWidthVisible && anchorWidthSizeReading !== null ? (
                <div data-testid="stroke-settings-curve-anchor-width">
                  <AnchorWidthControl
                    bundle={bundle}
                    ids={ids}
                    reading={anchorWidthSizeReading}
                    anchorWidthReading={anchorWidthReading}
                    anchorWidthTarget={anchorWidthTarget}
                  />
                </div>
              ) : null}
              {/* 62-UAT: the selected vertices' colour, read-only. Vertex size
                  is editable here; colour remains the picker's job, so this
                  row only shows what the vertex actually paints with. Same
                  context gate as Vertex size: no selected vertex, no block. */}
              {anchorColorVisible && anchorColorReading.color !== null ? (
                <div data-testid="stroke-settings-anchor-color">
                  <div style={SEGMENT_LABEL_ROW_STYLE}>
                    <span style={PAINT_ROW_LABEL_STYLE}>Vertex colour</span>
                    {anchorColorReading.mixed ? (
                      <span
                        data-testid="stroke-settings-anchor-color-mixed"
                        style={MIXED_CAPTION_STYLE}
                      >
                        Mixed
                      </span>
                    ) : null}
                  </div>
                  <div style={ANCHOR_COLOR_ROW_STYLE}>
                    <span
                      data-testid="stroke-settings-anchor-color-swatch"
                      style={{ ...ANCHOR_COLOR_SWATCH_STYLE, backgroundColor: anchorColorReading.color }}
                    />
                    <span
                      data-testid="stroke-settings-anchor-color-readout"
                      style={ANCHOR_COLOR_READOUT_STYLE}
                    >
                      {anchorColorReading.color.toUpperCase()}
                    </span>
                  </div>
                </div>
              ) : null}
              {/* 61-31 (G-20 / D-01 revised): the curve-evaluation switch.
                  Spline is a read-time view over the SAME anchors, so the row
                  mounts only when the selection holds a VECTOR stroke — or the
                  open path edit's pending lazy conversion (quick 261211-gp1) —
                  and the bundle can commit; a hand-painted-only selection
                  hides it instead of writing an inert key. */}
              {engineModule === 'watercolor' && shownCurveMode.available && bundle.applyCurveMode !== undefined ? (
                <div data-testid="stroke-settings-curve-mode-block">
                  <div style={SEGMENT_LABEL_ROW_STYLE}>
                    <span style={PAINT_ROW_LABEL_STYLE}>Curve</span>
                    {shownCurveMode.mixed ? (
                      <span
                        data-testid="stroke-settings-curve-mode-mixed"
                        style={MIXED_CAPTION_STYLE}
                      >
                        Mixed
                      </span>
                    ) : null}
                  </div>
                  <div
                    role="group"
                    aria-label="Curve"
                    data-testid="stroke-settings-curve-mode"
                    style={SEGMENT_GROUP_STYLE}
                  >
                    {CURVE_MODE_OPTIONS.map((option) => {
                      const active = !shownCurveMode.mixed && shownCurveMode.mode === option.mode;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          data-testid={`stroke-settings-curve-mode-option-${option.id}`}
                          aria-pressed={active}
                          style={active ? { ...SEGMENT_STYLE, ...SEGMENT_ACTIVE_STYLE } : SEGMENT_STYLE}
                          onClick={() => {
                            // Pressing the mode the selection already holds
                            // writes nothing — no edit, no undo entry.
                            if (active) return;
                            void bundle.applyCurveMode?.(ids, option.mode);
                          }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              {/* 261112-i6d: the per-vertex corner switch. It writes the SAME
                  state Alt+click toggles through the SAME commit seam, on the
                  SAME anchor selection the Vertex size control reads — a
                  setter, never a toggle, so pressing the held state writes
                  nothing. Like Vertex size, the block is CONTEXT-GATED on a
                  real anchor selection and disappears when no vertex is
                  selected. */}
              {cornerAvailable ? (
                <div data-testid="stroke-settings-corner-block">
                  <div style={SEGMENT_LABEL_ROW_STYLE}>
                    <span style={PAINT_ROW_LABEL_STYLE}>Corner</span>
                    {cornerReading.mixed ? (
                      <span
                        data-testid="stroke-settings-corner-mixed"
                        style={MIXED_CAPTION_STYLE}
                      >
                        Mixed
                      </span>
                    ) : null}
                  </div>
                  <div
                    role="group"
                    aria-label="Corner"
                    data-testid="stroke-settings-corner"
                    style={SEGMENT_GROUP_STYLE}
                  >
                    {ANCHOR_CORNER_OPTIONS.map((option) => {
                      const active = !cornerReading.mixed && cornerReading.state === option.state;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          data-testid={`stroke-settings-corner-option-${option.id}`}
                          aria-pressed={active}
                          disabled={cornerReading.count === 0}
                          style={active ? { ...SEGMENT_STYLE, ...SEGMENT_ACTIVE_STYLE } : SEGMENT_STYLE}
                          onClick={() => {
                            // Pressing the state the selection already holds
                            // writes nothing — no edit, no undo entry.
                            if (active) return;
                            void Promise.resolve(bundle.applyAnchorCorners?.(ids, option.state))
                              .then((applied) => {
                                if (applied === false) {
                                  bundle.publishRefusal?.(ANCHOR_CORNER_COMMIT_REFUSED_MESSAGE);
                                }
                              });
                          }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  {cornerReading.count === 0 ? (
                    <span
                      data-testid="stroke-settings-corner-caption"
                      style={ANCHOR_WIDTH_CAPTION_STYLE}
                    >
                      {anchorWidthTarget === null
                        ? ANCHOR_CORNER_NO_EDIT_REASON
                        : 'Select vertices on the canvas to set their corner.'}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {activeSettingsTab === 'stack' && bundle.reorderStroke ? (
            <div style={SECTION_STYLE} data-testid="stroke-settings-stack">
              {stackStroke ? (
                <>
                  <div style={STACK_HEADER_ROW_STYLE}>
                    <span
                      data-testid="stroke-settings-stack-dot"
                      style={{ ...STACK_DOT_STYLE, backgroundColor: stackStroke.color }}
                    />
                    <span data-testid="stroke-settings-stack-serial" style={STACK_SERIAL_STYLE}>
                      {`#${stackStroke.serial}`}
                    </span>
                    <span
                      data-testid="stroke-settings-stack-position"
                      style={{ ...STACK_SERIAL_STYLE, marginLeft: 'auto' }}
                    >
                      {`${stackStroke.stackPosition}/${stackStroke.stackTotal}`}
                    </span>
                  </div>
                  <div data-testid="stroke-settings-stack-stepper">
                     <SliderStepper
                      theme="led-ladder"
                      key={`stack-position-${stackSyncNonce}`}
                      label="Position (1 = top)"
                      ariaLabel="Stack position"
                      value={stackStroke.stackPosition}
                      min={1}
                      max={stackStroke.stackTotal}
                      step={1}
                      freeEntry
                      commitOnRelease
                      onChange={(value) => commitStackPosition(value)}
                    />
                  </div>
                  <div style={STACK_NEIGHBOURS_STYLE}>
                    <span data-testid="stroke-settings-stack-above">
                      {stackAbove ? `Above #${stackAbove.serial}` : 'Above —'}
                    </span>
                    <span data-testid="stroke-settings-stack-below">
                      {stackBelow ? `Below #${stackBelow.serial}` : 'Below —'}
                    </span>
                  </div>
                </>
              ) : (
                <span data-testid="stroke-settings-stack-disabled" style={PAINT_ROW_LABEL_STYLE}>
                  Select one stroke to change stack order
                </span>
              )}
              <div style={SEGMENT_GROUP_STYLE}>
                <button
                  type="button"
                  data-testid="stroke-settings-stack-top"
                  aria-label="Move stroke to top"
                  disabled={!stackStroke}
                  style={SEGMENT_STYLE}
                  onClick={() => commitStackPosition(1)}
                >
                  Top
                </button>
                <button
                  type="button"
                  data-testid="stroke-settings-stack-bottom"
                  aria-label="Move stroke to bottom"
                  disabled={!stackStroke}
                  style={SEGMENT_STYLE}
                  onClick={() => {
                    if (!stackStroke) return;
                    commitStackPosition(stackStroke.stackTotal);
                  }}
                >
                  Bottom
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </SidebarScrollArea>

      <div
        data-testid="stroke-settings-resize"
        aria-hidden="true"
        style={RESIZE_HANDLE_STYLE}
        onPointerDown={onResizePointerDown}
        onPointerMove={onResizePointerMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
      >
        <span style={RESIZE_GRIP_STYLE} />
      </div>
    </div>
  );
}

/** 61-22 (G-11): the ONE Vertex size control's inputs. */
interface AnchorWidthControlProps {
  readonly bundle: StrokeSettingsDialogBundle;
  readonly ids: readonly number[];
  readonly reading: NumericFieldReading;
  readonly anchorWidthReading: AnchorWidthReading;
  readonly anchorWidthTarget: number | null;
}

/**
 * 61-22 (G-11): the shipped Vertex size block, extracted so the DEFAULT list
 * view and the Geometry section mount the SAME control. The D-09 law is
 * untouched: the value is a MULTIPLIER of the stroke's Size, the band stays
 * 0.2..20.0, and the commit stays `bundle.applyAnchorWidths`.
 *
 * quick 261112-i6d: `max` is the package storage ceiling while `sliderMax`
 * (×10) is the TRACK only — the drag affordance. Out-of-range entry lets
 * typed commits and ± steps pass the track, and `anchorWidthPatchValue` is
 * the ONE clamp deciding what reaches the document. A stored factor above ×10
 * leaves the `below` readout showing its true product (Size x factor px) with
 * the knob pinned at the track end (SliderStepper clamps the fraction to
 * [0,1]).
 *
 * Declared AFTER the sheet component on purpose: the shipped E4 region pins
 * resolve the FIRST `stroke-settings-anchor-width` occurrence in the file and
 * require it to be the component body, never one of the mount wrappers (which
 * carry their own `stroke-settings-{list,geometry}-anchor-width` testids).
 */
function AnchorWidthControl(props: AnchorWidthControlProps) {
  const { bundle, ids, reading, anchorWidthReading, anchorWidthTarget } = props;
  const anchorWidthEmpty = anchorWidthReading.count === 0;
  return (
    <div data-testid="stroke-settings-anchor-width">
       <SliderStepper
        theme="led-ladder"
        label="Vertex size"
        ariaLabel="Vertex size"
        value={anchorWidthEmpty
          ? AQUARELLE_ANCHOR_WIDTH_DEFAULT
          : anchorWidthReading.value}
        min={AQUARELLE_ANCHOR_WIDTH_MIN}
        max={AQUARELLE_ANCHOR_WIDTH_MAX}
        sliderMax={AQUARELLE_ANCHOR_WIDTH_SLIDER_MAX}
        step={AQUARELLE_ANCHOR_WIDTH_STEP}
        precision={1}
        mixed={anchorWidthReading.mixed}
        disabled={anchorWidthEmpty}
        commitOnRelease
        allowOutOfRangeEntry
        // `→ {n} px` from the REAL per-vertex radius: Size x factor.
        // Empty means there is no vertex to measure — the caption below
        // says what to do instead. 61-25 (UI-02): the readout is a declared
        // span, never a bare string.
        below={anchorWidthEmpty
          ? undefined
          : (
            <span
              data-testid="stroke-settings-anchor-width-readout"
              style={ANCHOR_WIDTH_READOUT_STYLE}
            >
              {`→ ${anchorWidthEffectivePx(reading.value, anchorWidthReading.value)} px`}
            </span>
          )}
        onChange={(value) => {
          // 61-27 (IN-03): the commit's boolean was discarded, so a refusal
          // (wrong target, missing stroke, in-flight lock) looked like a
          // success — the knob snapped back with no explanation. Consume it
          // and publish the ONE refusal line through the bundle's optional
          // port; an absent port keeps the shipped silent fallback.
          void Promise.resolve(bundle.applyAnchorWidths?.(
            ids,
            anchorWidthPatchValue(value),
          )).then((applied) => {
            if (applied === false) bundle.publishRefusal?.(ANCHOR_WIDTH_COMMIT_REFUSED_MESSAGE);
          });
        }}
      />
      {anchorWidthEmpty ? (
        <span
          data-testid="stroke-settings-anchor-width-caption"
          style={ANCHOR_WIDTH_CAPTION_STYLE}
        >
          {anchorWidthTarget === null
            ? ANCHOR_WIDTH_NO_EDIT_REASON
            : 'Select anchors on the canvas to set their size.'}
        </span>
      ) : null}
    </div>
  );
}

export const MemoizedPhysicsPaintStrokeSettingsDialog = memo(PhysicsPaintStrokeSettingsDialog);
