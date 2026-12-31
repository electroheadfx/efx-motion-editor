// ============================================================
//  quick 261116-gcn — the floating Textures sheet.
//
//  Opened from the Tips popover's "Open modal" action. It reuses the
//  brush catalog's mechanics: header drag, bottom-edge vertical
//  resize, left- and right-edge horizontal width resize (UAT), window-
//  bounded positioning, and the shared rounded-square close chrome.
//
//  D-1 law: the Size control is the SAME shared brush Size as the
//  top bar (aquarelleParams.size, shown in px 1..512 through the one
//  mapping in engine/aquarelleBrushSize.ts — quick 261116-inu / Task
//  8), never a texture-pattern scale. A release commits one `size`
//  patch to the selected paint strokes through
//  commitAquarelleSelectionParam — engine, masks and unselected
//  strokes stay untouched.
//
//  quick 261116-inu / Task 6: THIS sheet owns texture deletion.
//  Delete/Backspace on the sheet's own container (focusable) or on a
//  chip button opens ONE confirmation naming the consequence; only
//  Confirm asks the main realm — which owns the machine library —
//  through the bridge's mutation pair, and only an accepted delete
//  resets a now-dangling selection to Default. The handler is
//  container-scoped: never a window listener, never the global paint
//  shortcut dispatcher, and inert while a text field owns the key.
//
//  quick 261116-inu / Task 10: the Rotation row (integer DEGREES,
//  -180..180) sits UNDER Brush size. It renders only from a machine-
//  library row — Default and a script-registered external tip carry no
//  persisted rotation — previews the gesture locally while the child
//  realm (which never writes the catalog) waits for the ONE
//  set-rotation request on release, and shows the committed value from
//  the row once the request's catalog pull lands.
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren, CSSProperties, TargetedPointerEvent } from 'preact';
import { signal } from '@preact/signals';
import { Grid2x2, X } from 'lucide-preact';
import { SidebarScrollArea } from '../../sidebar/SidebarScrollArea';
import { SliderStepper, type SliderTheme } from '../../shared/SliderStepper';
import { rackRows, rackRowTheme, rackSpacerCount } from './aquarelleParamRack';
import {
  aquarellePaintCanonicalFromPx,
  aquarellePaintSizePx,
  aquarelleSelectedTextureId,
  aquarelleTextureModalOpen,
  clearAquarelleTextureSelectionIfDeleted,
  setAquarelleTextureModalOpen,
} from './aquarelleRecordState';
import { PAINT_SIZE_MAX_PX, PAINT_SIZE_MIN_PX } from '../engine/aquarelleBrushSize';
import { customBrushTips, libraryRowFor } from '../../../stores/aquarelleBrushCatalog';
import { requestPhysicPaintBrushTextureMutation } from '../../../lib/physicPaintBridge';
import { commitAquarelleSelectionParam } from './aquarellePaintControls';
import {
  SHEET_ID_TEXTURES,
  bringSheetToFront,
  closeSheetIfFront,
  isFrontSheet,
  releaseSheet,
  sheetZIndex,
} from './floatingSheetStack';
import { WatercolorTextureStrip } from './WatercolorTextureStrip';
import { WatercolorTextureImport } from './WatercolorBrushLibrary';

interface DragOffset {
  readonly dxPx: number;
  readonly dyPx: number;
}

interface DragStart {
  readonly pointerX: number;
  readonly pointerY: number;
  readonly baseX: number;
  readonly baseY: number;
  readonly rect: { left: number; top: number; width: number } | null;
}

/** Survives close/reopen for the Studio session, like the brush catalog. */
const textureModalDragOffset = signal<DragOffset | null>(null);
const textureModalResizeHeight = signal<number | null>(null);
/** Horizontal width, UAT: the right edge is anchored, so the LEFT edge moves. */
const textureModalResizeWidth = signal<number | null>(null);

export function resetTextureModalLayout(): void {
  textureModalDragOffset.value = null;
  textureModalResizeHeight.value = null;
  textureModalResizeWidth.value = null;
}

/**
 * quick 261116-inu / Task 6: the ONE delete confirmation on screen, or null.
 * Module scope — the surface handler, the Escape law and the dialog agree
 * without a render-body write; closing the sheet clears it. `tipId` is the id
 * this realm knew for the digest BEFORE the request: after the mutation and
 * its catalog pull the row is gone, and only that captured id can be the
 * selection that must fall back to Default.
 */
interface PendingTextureDelete {
  readonly digest: string;
  readonly tipId: string;
  readonly name: string;
}
const pendingTextureDelete = signal<PendingTextureDelete | null>(null);
/** One delete in flight at a time; the dialog's buttons guard on it. */
const textureDeleteInFlight = signal(false);

/** Clear the delete surface (close, cancel, settle) — compare-then-write. */
function clearPendingTextureDelete(): void {
  if (pendingTextureDelete.value !== null) pendingTextureDelete.value = null;
}

/** Reset both delete signals (sheet close and test hygiene). */
export function resetTextureDeleteState(): void {
  if (pendingTextureDelete.value !== null) pendingTextureDelete.value = null;
  if (textureDeleteInFlight.value) textureDeleteInFlight.value = false;
}

/**
 * quick 261116-inu / Task 10: the rotation row's live gesture PREVIEW. The
 * child realm never writes the machine catalog — the committed value lives in
 * the main realm and in `catalog.json` — so a drag renders through this local
 * signal until the mutation's catalog pull arrives. Keyed by tip id, so a
 * selection change discards a stale preview by construction.
 */
interface TextureRotationPreview {
  readonly tipId: string;
  readonly degrees: number;
}
const textureRotationPreview = signal<TextureRotationPreview | null>(null);
/** One set-rotation request in flight at a time; the row disables meanwhile. */
const textureRotationInFlight = signal(false);

/** Clear the rotation preview and in-flight latch (sheet close / test hygiene). */
export function resetTextureRotationState(): void {
  if (textureRotationPreview.value !== null) textureRotationPreview.value = null;
  if (textureRotationInFlight.value) textureRotationInFlight.value = false;
}

const SURFACE_INSET_PX = 12;
/**
 * quick 261116-gcn: the Textures sheet is the FIFTH seat of the 12 / 28 / 44 /
 * 60 sixteen-pixel cascade (stroke-settings, brushes, settings, rail-motion),
 * because it is appended last in the shared sheet order. 76 continues the
 * cascade so a covered sheet keeps a clickable header strip.
 */
const SURFACE_TOP_INSET_PX = 76;

/**
 * UAT: the sheet defaults to exactly four 88px chip tracks (the shipped
 * spacing). The scroll area inside reserves a 10px right gutter for the width
 * grip and the content's right padding drops to 2px, so the 378px surface
 * yields a 352px grid: 4×88px. The grid is auto-fill, so widening the sheet
 * adds columns instead of stretching the four.
 */
const TEXTURE_MODAL_DEFAULT_WIDTH_PX = 378;
/** The horizontal-resize floor. */
const TEXTURE_MODAL_MIN_WIDTH_PX = 352;
/** Right gutter reserved for the width grip (keeps the scrollbar clear). */
const WIDTH_GRIP_GUTTER_PX = 10;

const SURFACE_STYLE: CSSProperties = {
  position: 'absolute',
  top: `${SURFACE_TOP_INSET_PX}px`,
  right: `${SURFACE_INSET_PX}px`,
  width: `${TEXTURE_MODAL_DEFAULT_WIDTH_PX}px`,
  maxWidth: 'calc(100vw - 24px)',
  // A definite height is required: the SidebarScrollArea scroller is
  // absolutely positioned, so an auto-height surface collapses its track.
  // The bottom inset stays SURFACE_INSET_PX whatever the top seat.
  height: `min(480px, calc(100% - ${SURFACE_TOP_INSET_PX + SURFACE_INSET_PX}px))`,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  boxSizing: 'border-box',
  padding: '0',
  borderRadius: '10px',
  border: '1px solid rgba(255, 255, 255, 0.09)',
  // Same deliberately transparent glass panel as the brush catalog — the
  // canvas paint must read through the texture chips.
  background: 'rgba(28, 30, 34, 0.55)',
  color: 'var(--sidebar-text-primary, #eceff2)',
  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
  pointerEvents: 'auto',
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

/** UAT: the left edge resizes width, mirroring the bottom-edge grip. */
const RESIZE_SIDE_HANDLE_STYLE: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  bottom: 0,
  width: '12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'ew-resize',
  touchAction: 'none',
};

const RESIZE_SIDE_GRIP_STYLE: CSSProperties = {
  width: '3px',
  height: '34px',
  borderRadius: '2px',
  background: 'rgba(255, 255, 255, 0.22)',
};

/** UAT: the RIGHT-edge grip resizes width from the scroll gutter (below the
 *  header, above the bottom grip), so the scrollbar and Close stay clickable. */
const RESIZE_RIGHT_HANDLE_STYLE: CSSProperties = {
  position: 'absolute',
  right: 0,
  top: 0,
  bottom: 0,
  width: `${WIDTH_GRIP_GUTTER_PX}px`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'ew-resize',
  touchAction: 'none',
};

const CONTENT_STYLE: CSSProperties = {
  // Right 2 + the 10px scroll gutter = the shipped 12px right margin.
  padding: '10px 2px 12px 12px',
};

// quick 261231-lng — the shared rack chunk law (SPEC §5): 2..4 sliders per row
// sit as rack-knob cells with the leftover slots as invisible spacers; a lone
// slider takes the full-width LED ladder row.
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

interface TextureRackEntry {
  key: string;
  render: (theme: SliderTheme) => ComponentChildren;
}

function renderTextureRackRows(entries: ReadonlyArray<TextureRackEntry>): ComponentChildren {
  return rackRows(entries).map((chunk) => {
    const theme = rackRowTheme(chunk.length);
    if (chunk.length === 1) {
      return (
        <div key={chunk[0]!.key} class="physics-paint-texture-rack-row">
          {chunk[0]!.render(theme)}
        </div>
      );
    }
    return (
      <div key={chunk[0]!.key} class="physics-paint-texture-rack-row" style={RACK_ROW_STYLE}>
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

/**
 * D-1: the shared brush Size. ONE narrow read of the live aquarelle size; the
 * continuous path forwards straight to the top bar's handler (which writes the
 * live signal), while the release commits exactly one `size` patch to the
 * selected paint strokes. No signal write happens in this component.
 */
export function TextureSizeControl(props: {
  onBrushSizeChange: (value: number) => void;
  disabled?: boolean;
  /** quick 261231-lng: the row theme handed down by the rack chunk law. */
  theme?: SliderTheme;
}) {
  // quick 261116-inu / Task 8: the SAME px mapping as the top bar — one
  // handler, one law. This sheet is a surface, not a state owner.
  return (
    <div
      class="physics-paint-texture-size"
      data-testid="watercolor-texture-modal-size"
      title="Brush size — the same shared value as the top bar's Brush size"
    >
       <SliderStepper theme={props.theme}
        id="physics-texture-size"
        label="Brush size"
        value={aquarellePaintSizePx()}
        onChange={(value) => props.onBrushSizeChange(aquarellePaintCanonicalFromPx(value))}
        onCommit={(value) => {
          void commitAquarelleSelectionParam('size', aquarellePaintCanonicalFromPx(value));
        }}
        step={1}
        min={PAINT_SIZE_MIN_PX}
        max={PAINT_SIZE_MAX_PX}
        disabled={props.disabled}
        ariaLabel="Brush size — textures"
      />
    </div>
  );
}

/**
 * quick 261116-inu / Task 10: the projected-texture Rotation row — integer
 * DEGREES in -180..180, the ONE unit law's non-byte end (hundredths exist only
 * inside the AQTL byte body). Rendered ONLY from a machine-library row the
 * child realm actually received a digest for: the Default chip and a
 * script-registered external tip have no persisted rotation to edit, so the
 * row is absent rather than a dead control.
 *
 * The child never mutates the library itself and never writes the catalog row:
 * `onChange` previews the gesture locally, and the release `onCommit` sends
 * exactly ONE `set-rotation` through the main realm's mutation pair. The
 * main realm mutates, publishes and answers; the request's post-answer pull
 * then re-renders this row from the committed degrees.
 */
export function TextureRotationControl(props: { disabled?: boolean; theme?: SliderTheme }) {
  const selectedId = aquarelleSelectedTextureId.value;
  const row = selectedId === null ? null : libraryRowFor(selectedId);
  if (selectedId === null || row === null) return null;
  const preview = textureRotationPreview.value;
  const degrees = preview !== null && preview.tipId === selectedId
    ? preview.degrees
    : row.textureRotation;
  const inFlight = textureRotationInFlight.value;

  const commit = (next: number) => {
    if (textureRotationInFlight.value) return;
    // A gesture that lands on the committed value asks for nothing: the
    // native rewrite would be a no-op and the preview is already spent.
    if (next === row.textureRotation) {
      if (textureRotationPreview.value?.tipId === selectedId) {
        textureRotationPreview.value = null;
      }
      return;
    }
    textureRotationInFlight.value = true;
    void (async () => {
      try {
        const result = await requestPhysicPaintBrushTextureMutation({
          operation: 'set-rotation',
          digest: row.digest,
          textureRotation: next,
        });
        if (!result.ok) {
          console.warn('[PhysicsPaintTextureModal] texture rotation refused', result.reason);
        }
      } catch (error) {
        console.warn('[PhysicsPaintTextureModal] texture rotation request failed', error);
      } finally {
        textureRotationInFlight.value = false;
        // The gesture ends with the request: the row (or the pull the request
        // awaited) owns the displayed value from here on.
        if (textureRotationPreview.value?.tipId === selectedId) {
          textureRotationPreview.value = null;
        }
      }
    })();
  };

  return (
    <div
      class="physics-paint-texture-rotation"
      data-testid="watercolor-texture-modal-rotation"
      title="Rotation — saved with this texture on this machine"
    >
       <SliderStepper theme={props.theme}
        id="physics-texture-rotation"
        label="Rotation"
        value={degrees}
        onChange={(next) => {
          if (textureRotationInFlight.value) return;
          textureRotationPreview.value = { tipId: selectedId, degrees: next };
        }}
        onCommit={commit}
        step={1}
        min={-180}
        max={180}
        disabled={props.disabled === true || inFlight}
        ariaLabel="Rotation — textures"
      />
    </div>
  );
}

export function PhysicsPaintTextureModal(props: {
  onBrushSizeChange: (value: number) => void;
  disabled?: boolean;
}) {
  const open = aquarelleTextureModalOpen.value;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<DragStart | null>(null);
  const resizeStartRef = useRef<{ pointerY: number; height: number; max: number } | null>(null);
  const resizeWidthStartRef = useRef<{ pointerX: number; width: number; max: number } | null>(null);
  const resizeWidthRightStartRef = useRef<{
    pointerX: number;
    width: number;
    dx: number;
    dy: number;
    max: number;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      // A closed sheet must leave the order — a stale front id would make the
      // front-only Escape gate inert for every sheet that is still open.
      releaseSheet(SHEET_ID_TEXTURES);
      // A confirmation never outlives its sheet; a preview neither.
      resetTextureDeleteState();
      resetTextureRotationState();
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Only the FRONT sheet consumes Escape. Closing stops its siblings with
      // stopImmediatePropagation (never stopPropagation). A pending delete
      // confirmation dismisses FIRST — one Escape never destroys the sheet and
      // the pending confirmation together, and the sheet keeps its seat.
      if (!isFrontSheet(SHEET_ID_TEXTURES)) return;
      if (pendingTextureDelete.value !== null) {
        clearPendingTextureDelete();
      } else {
        closeSheetIfFront(SHEET_ID_TEXTURES, () => setAquarelleTextureModalOpen(false));
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  if (!open) return null;

  const close = () => {
    resetTextureDeleteState();
    resetTextureRotationState();
    setAquarelleTextureModalOpen(false);
  };

  const onHeaderPointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.() ?? null;
    const base = textureModalDragOffset.value;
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
    textureModalDragOffset.value = { dxPx: nextX, dyPx: nextY };
  };

  const endHeaderDrag = () => {
    dragStartRef.current = null;
  };

  const onResizePointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.();
    if (!rect) return;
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
    textureModalResizeHeight.value = next;
  };

  const endResize = () => {
    resizeStartRef.current = null;
  };

  /**
   * UAT: horizontal width resize from the LEFT edge. The sheet is anchored on
   * the right, so dragging the left edge leftward widens it. The width signal
   * is the whole state; the start width reads it (or the default) so the drag
   * keeps working after a close/reopen, and the max keeps the sheet inside the
   * viewport.
   */
  const onWidthResizePointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const width = textureModalResizeWidth.value ?? TEXTURE_MODAL_DEFAULT_WIDTH_PX;
    resizeWidthStartRef.current = {
      pointerX: event.clientX,
      width,
      // Mirrors SURFACE_STYLE.maxWidth (100vw - 2×12px) so the stored width
      // never exceeds the width the sheet can actually paint.
      max: typeof window !== 'undefined'
        ? Math.max(width, window.innerWidth - SURFACE_INSET_PX * 2)
        : width,
    };
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onWidthResizePointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const start = resizeWidthStartRef.current;
    if (!start) return;
    const next = Math.min(
      start.max,
      Math.max(TEXTURE_MODAL_MIN_WIDTH_PX, start.width + (start.pointerX - event.clientX)),
    );
    textureModalResizeWidth.value = next;
  };

  const endWidthResize = () => {
    resizeWidthStartRef.current = null;
  };

  /**
   * UAT: RIGHT-edge width resize. The right edge follows the pointer and the
   * LEFT edge stays put, so growth moves the sheet rightward by exactly the
   * width it gained (the drag offset carries it) and shrink moves it left. A
   * new width is capped by the viewport edge; without a live window (unit
   * harness) growth is unavailable and only shrinking applies.
   */
  const onRightWidthResizePointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const width = textureModalResizeWidth.value ?? TEXTURE_MODAL_DEFAULT_WIDTH_PX;
    const offset = textureModalDragOffset.value;
    const dx = offset?.dxPx ?? 0;
    resizeWidthRightStartRef.current = {
      pointerX: event.clientX,
      width,
      dx,
      dy: offset?.dyPx ?? 0,
      max: typeof window !== 'undefined'
        ? width + Math.max(0, (SURFACE_INSET_PX - 8) - dx)
        : width,
    };
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onRightWidthResizePointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const start = resizeWidthRightStartRef.current;
    if (!start) return;
    const delta = event.clientX - start.pointerX;
    const next = Math.min(start.max, Math.max(TEXTURE_MODAL_MIN_WIDTH_PX, start.width + delta));
    const accepted = next - start.width;
    if (textureModalResizeWidth.value !== next) textureModalResizeWidth.value = next;
    if (accepted !== 0) {
      textureModalDragOffset.value = { dxPx: start.dx + accepted, dyPx: start.dy };
    }
  };

  const endRightWidthResize = () => {
    resizeWidthRightStartRef.current = null;
  };

  /**
   * Delete/Backspace on this sheet's OWN subtree (the container is focusable,
   * and a chip button receives the key after a click). Acts only when the
   * target is the sheet or a texture chip; a text field — the Size row's free
   * entry — keeps the key. The gesture never leaves the surface: no window
   * listener, never the global paint dispatcher.
   *
   * The subject is the FOCUSED chip when the key came from one, and the
   * selection only when the sheet container itself has focus. Chips are Tab
   * stops, so taking the selection as the subject would delete texture A after
   * tabbing to B — the key must act on what the user is looking at.
   */
  const onSurfaceKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Delete' && event.key !== 'Backspace') return;
    const target = event.target as (HTMLElement & { closest?: (selector: string) => Element | null }) | null;
    if (target && (
      target.tagName === 'INPUT'
      || target.tagName === 'TEXTAREA'
      || target.tagName === 'SELECT'
      || target.isContentEditable
    )) return;
    const sheet = surfaceRef.current;
    const chip = target?.closest?.('.watercolor-texture-chip') ?? null;
    if (target !== sheet && chip === null) return;
    if (pendingTextureDelete.value !== null) return;
    // A chip carries its own id; the Default chip carries '' and is never deletable.
    const chipId = chip === null ? null : (chip.getAttribute('data-texture-id') || null);
    const subjectId = chip === null ? aquarelleSelectedTextureId.value : chipId;
    if (subjectId === null) return;
    const row = libraryRowFor(subjectId);
    if (row === null) return;
    const name = customBrushTips.value.find((tip) => tip.id === subjectId)?.name ?? subjectId;
    event.preventDefault();
    event.stopPropagation();
    pendingTextureDelete.value = { digest: row.digest, tipId: subjectId, name };
  };

  const cancelTextureDelete = () => {
    if (textureDeleteInFlight.value) return;
    clearPendingTextureDelete();
  };

  const confirmTextureDelete = () => {
    const pending = pendingTextureDelete.value;
    if (pending === null || textureDeleteInFlight.value) return;
    textureDeleteInFlight.value = true;
    void (async () => {
      let accepted = false;
      try {
        const result = await requestPhysicPaintBrushTextureMutation({
          operation: 'delete',
          digest: pending.digest,
        });
        accepted = result.ok;
      } catch (error) {
        console.warn('[PhysicsPaintTextureModal] texture delete request failed', error);
      } finally {
        textureDeleteInFlight.value = false;
        if (pendingTextureDelete.value === pending) pendingTextureDelete.value = null;
      }
      // Default fallback uses the id captured BEFORE the request: after the
      // mutation and its catalog pull the row — and its id — are gone.
      if (accepted) clearAquarelleTextureSelectionIfDeleted(pending.tipId);
    })();
  };

  const applied = textureModalDragOffset.value;
  const resizedHeight = textureModalResizeHeight.value;
  const resizedWidth = textureModalResizeWidth.value;
  const pendingDelete = pendingTextureDelete.value;
  const deleteInFlight = textureDeleteInFlight.value;

  // quick 261231-lng — the visible slider list: Brush size always, Rotation
  // only from a machine-library row (the same predicate TextureRotationControl
  // applies). The rack chunk law gives the pair one row of two rack-knob
  // cells; a lone Brush size takes the full-width LED ladder row.
  const selectedTextureId = aquarelleSelectedTextureId.value;
  const hasRotationRow =
    selectedTextureId !== null && libraryRowFor(selectedTextureId) !== null;
  const textureEntries: TextureRackEntry[] = [
    {
      key: 'size',
      render: (theme) => (
        <TextureSizeControl
          onBrushSizeChange={props.onBrushSizeChange}
          disabled={props.disabled}
          theme={theme}
        />
      ),
    },
  ];
  if (hasRotationRow) {
    textureEntries.push({
      key: 'rotation',
      render: (theme) => <TextureRotationControl disabled={props.disabled} theme={theme} />,
    });
  }

  return (
    <div
      ref={surfaceRef}
      class="physics-paint-texture-modal"
      data-testid="watercolor-texture-modal"
      role="dialog"
      aria-label="Tips"
      // quick 261116-inu: focusable so the container itself can own the
      // Delete/Backspace gesture; -1 keeps it out of the Tab order (chips and
      // the Size row stay the tab stops).
      tabIndex={-1}
      onKeyDown={onSurfaceKeyDown}
      // Capture phase: the Close button stops pointerdown propagation, and a
      // press on it must still raise the sheet.
      onPointerDownCapture={() => bringSheetToFront(SHEET_ID_TEXTURES)}
      style={{
        ...SURFACE_STYLE,
        zIndex: sheetZIndex(SHEET_ID_TEXTURES),
        width: resizedWidth === null ? SURFACE_STYLE.width : `${resizedWidth}px`,
        height: resizedHeight === null ? SURFACE_STYLE.height : `${resizedHeight}px`,
        transform: `translate(${applied?.dxPx ?? 0}px, ${applied?.dyPx ?? 0}px)`,
      }}
    >
      <div
        class="physics-paint-photo-reference-header"
        data-testid="watercolor-texture-modal-header"
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={endHeaderDrag}
        onPointerCancel={endHeaderDrag}
      >
        <Grid2x2
          size={15}
          class="physics-paint-photo-reference-header-icon"
          aria-hidden="true"
        />
        <strong>Tips</strong>
        <span class="physics-paint-photo-reference-header-spacer" aria-hidden="true" />
        <button
          type="button"
          class="physics-paint-photo-reference-close"
          data-testid="watercolor-texture-modal-close"
          aria-label="Close"
          title="Close"
          // The header is the drag handle: its pointerdown captures the
          // pointer and calls preventDefault, which suppresses this button's
          // click. Stop the press here so Close stays clickable.
          onPointerDown={(event) => event.stopPropagation()}
          onClick={close}
        >
          <X size={12} aria-hidden="true" />
        </button>
      </div>

      {/* UAT: the 10px right gutter seats the width grip beside the scroll
          area — the custom scrollbar and the Close chrome stay clickable. */}
      <div
        class="physics-paint-texture-modal-scroll-gutter"
        style={{
          position: 'relative',
          flex: '1 1 auto',
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          paddingRight: `${WIDTH_GRIP_GUTTER_PX}px`,
        }}
      >
        <SidebarScrollArea class="physics-paint-texture-modal-scroll" interactive>
          <div style={CONTENT_STYLE}>
            {/* quick 261231-lng — Brush size and Rotation render through the
                shared rack chunk law (SPEC §5): 2 visible -> one rack row of
                two rack-knob cells; Rotation absent (Default / external tip)
                -> the lone Brush size takes the full-width LED ladder row. */}
            {renderTextureRackRows(textureEntries)}
            {/* quick 261116-gcn: the SAME import control the brush catalog uses
                (one decode/register path), seated ABOVE the strip with breathing
                room on both sides. Its own testid prefix keeps the two mounted
                surfaces addressable. */}
            <div style={{ margin: '8px 0 12px' }}>
              <WatercolorTextureImport testIdPrefix="watercolor-texture-import" />
            </div>
            <WatercolorTextureStrip />
          </div>
        </SidebarScrollArea>
        <div
          data-testid="watercolor-texture-modal-resize-width-right"
          aria-hidden="true"
          style={RESIZE_RIGHT_HANDLE_STYLE}
          onPointerDown={onRightWidthResizePointerDown}
          onPointerMove={onRightWidthResizePointerMove}
          onPointerUp={endRightWidthResize}
          onPointerCancel={endRightWidthResize}
        >
          <span style={RESIZE_SIDE_GRIP_STYLE} />
        </div>
      </div>

      {pendingDelete !== null ? (
        <div
          class="physics-paint-texture-modal-confirm"
          data-testid="watercolor-texture-delete-confirm"
          role="alertdialog"
          aria-label="Remove texture"
        >
          <div class="physics-paint-texture-modal-confirm-copy">
            Remove “{pendingDelete.name}” from this machine? Projects and scripts
            that use this texture fall back to the response tip.
          </div>
          <div class="physics-paint-texture-modal-confirm-actions">
            <button
              type="button"
              class="physics-paint-texture-modal-confirm-button"
              data-testid="watercolor-texture-delete-cancel"
              disabled={deleteInFlight}
              onClick={cancelTextureDelete}
            >
              Cancel
            </button>
            <button
              type="button"
              class="physics-paint-texture-modal-confirm-button physics-paint-texture-modal-confirm-remove"
              data-testid="watercolor-texture-delete-confirm-button"
              disabled={deleteInFlight}
              onClick={confirmTextureDelete}
            >
              {deleteInFlight ? 'Removing…' : 'Remove'}
            </button>
          </div>
        </div>
      ) : null}

      <div
        data-testid="watercolor-texture-modal-resize-width"
        aria-hidden="true"
        style={RESIZE_SIDE_HANDLE_STYLE}
        onPointerDown={onWidthResizePointerDown}
        onPointerMove={onWidthResizePointerMove}
        onPointerUp={endWidthResize}
        onPointerCancel={endWidthResize}
      >
        <span style={RESIZE_SIDE_GRIP_STYLE} />
      </div>

      <div
        data-testid="watercolor-texture-modal-resize"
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
