// ============================================================
//  2026-12-07 — the floating Memory sheet.
//
//  The retired right-panel Memory tab (quick 261023-ors) moved
//  here: the read-only script-memory gauge plus the confirmed
//  purge actions. It reuses the Settings sheet's mechanics —
//  top-right inset inside the canvas region, header drag,
//  bottom resize, Escape to close and the shared sheet stack's
//  z-order. Opened from the icon at the bottom of the tool
//  rail; re-clicking that icon toggles it closed.
//
//  The gauge itself stays RightPanelMemoryTab — the content
//  component is unchanged, only its seat moved.
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import type { CSSProperties, TargetedPointerEvent } from 'preact';
import { signal } from '@preact/signals';
import { MemoryStick, X } from 'lucide-preact';
import { SidebarScrollArea } from '../../sidebar/SidebarScrollArea';
import {
  aquarelleMemoryModalOpen,
  setAquarelleMemoryModalOpen,
} from './aquarelleRecordState';
import {
  SHEET_ID_MEMORY,
  bringSheetToFront,
  closeSheetIfFront,
  releaseSheet,
  sheetZIndex,
} from './floatingSheetStack';
import { RightPanelMemoryTab } from './RightPanelMemoryTab';
import type { StudioScriptMemorySection } from '../performance/studioScriptMemoryGauge';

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

/** Survives close/reopen for the Studio session, like the sibling sheets. */
const memoryModalDragOffset = signal<DragOffset | null>(null);
const memoryModalResizeHeight = signal<number | null>(null);

const SURFACE_INSET_PX = 12;

const SURFACE_STYLE: CSSProperties = {
  position: 'absolute',
  // 2026-12-07 (artist's ruling): the Memory sheet opens at the BOTTOM-LEFT of
  // the canvas region, not the top-right seat the other sheets cascade
  // (12/28/44/60/76). Its bottom edge is pinned, so its resize grip rides the
  // TOP edge — the natural seam for a bottom-anchored surface.
  bottom: `${SURFACE_INSET_PX}px`,
  left: `${SURFACE_INSET_PX}px`,
  width: '372px',
  maxWidth: 'calc(100vw - 24px)',
  // A definite height is required: the SidebarScrollArea scroller is
  // absolutely positioned, so an auto-height surface collapses its track.
  height: `min(560px, calc(100% - ${SURFACE_INSET_PX * 2}px))`,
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

const CONTENT_STYLE: CSSProperties = {
  padding: '10px 12px 12px',
};

export function PhysicsPaintMemoryModal({ section }: { section?: StudioScriptMemorySection }) {
  const open = aquarelleMemoryModalOpen.value;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<DragStart | null>(null);
  const resizeStartRef = useRef<{ pointerY: number; height: number; max: number } | null>(null);

  useEffect(() => {
    if (!open) {
      // A closed sheet must leave the order — a stale front id would make the
      // front-only Escape gate inert for every sheet that is still open.
      releaseSheet(SHEET_ID_MEMORY);
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // The inline purge confirmation owns the key: Escape cancels the
      // confirm, never the whole sheet (the Settings editable guard's sibling).
      if (surfaceRef.current?.querySelector('.physics-paint-memory-confirmation')) return;
      // Front-only dismissal — a background sheet must not swallow the Escape
      // that belongs to the front sheet.
      if (!closeSheetIfFront(SHEET_ID_MEMORY, () => setAquarelleMemoryModalOpen(false))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  if (!open) return null;

  const close = () => setAquarelleMemoryModalOpen(false);

  const onHeaderPointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.() ?? null;
    const base = memoryModalDragOffset.value;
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
    memoryModalDragOffset.value = { dxPx: nextX, dyPx: nextY };
  };

  const endHeaderDrag = () => {
    dragStartRef.current = null;
  };

  const onResizePointerDown = (event: TargetedPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.();
    if (!rect) return;
    resizeStartRef.current = {
      pointerY: event.clientY,
      height: rect.height,
      // The bottom edge is pinned at SURFACE_INSET_PX; the sheet may grow until
      // its top edge reaches the same inset from the window top.
      max: Math.max(240, rect.bottom - SURFACE_INSET_PX * 2),
    };
    event.currentTarget?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onResizePointerMove = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const start = resizeStartRef.current;
    if (!start) return;
    // Top-edge grip on a bottom-anchored sheet: dragging UP grows the sheet.
    const next = Math.min(
      start.max,
      Math.max(240, start.height + (start.pointerY - event.clientY)),
    );
    memoryModalResizeHeight.value = next;
  };

  const endResize = () => {
    resizeStartRef.current = null;
  };

  const applied = memoryModalDragOffset.value;
  const resizedHeight = memoryModalResizeHeight.value;

  return (
    <div
      ref={surfaceRef}
      class="physics-paint-brush-modal"
      data-testid="physics-memory-modal"
      role="dialog"
      aria-label="Memory"
      // Capture phase: the Close button stops pointerdown propagation, and a
      // press on it must still raise the sheet.
      onPointerDownCapture={() => bringSheetToFront(SHEET_ID_MEMORY)}
      style={{
        ...SURFACE_STYLE,
        zIndex: sheetZIndex(SHEET_ID_MEMORY),
        height: resizedHeight === null ? SURFACE_STYLE.height : `${resizedHeight}px`,
        transform: `translate(${applied?.dxPx ?? 0}px, ${applied?.dyPx ?? 0}px)`,
      }}
    >
      <div
        data-testid="physics-memory-modal-resize"
        aria-hidden="true"
        style={RESIZE_HANDLE_STYLE}
        onPointerDown={onResizePointerDown}
        onPointerMove={onResizePointerMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
      >
        <span style={RESIZE_GRIP_STYLE} />
      </div>

      <div
        class="physics-paint-photo-reference-header"
        data-testid="physics-memory-modal-header"
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={endHeaderDrag}
        onPointerCancel={endHeaderDrag}
      >
        <MemoryStick
          size={15}
          class="physics-paint-photo-reference-header-icon"
          aria-hidden="true"
        />
        <strong>Memory</strong>
        <span class="physics-paint-photo-reference-header-spacer" aria-hidden="true" />
        <button
          type="button"
          class="physics-paint-photo-reference-close"
          data-testid="physics-memory-modal-close"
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

      <SidebarScrollArea class="physics-paint-brush-modal-scroll" interactive>
        <div style={CONTENT_STYLE}>
          {section ? (
            <RightPanelMemoryTab
              ports={section.ports}
              frame={section.frame}
              railContext={section.railContext}
            />
          ) : null}
        </div>
      </SidebarScrollArea>
    </div>
  );
}
