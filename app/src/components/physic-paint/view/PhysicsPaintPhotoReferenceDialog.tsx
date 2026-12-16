import { useEffect, useRef } from 'preact/hooks';
import { signal, type Signal } from '@preact/signals';
import { Camera, Eye, EyeOff, Image, ImageUp, Lock, LockOpen, Stamp, Trash2, X } from 'lucide-preact';
import {
  usePhysicsPaintPhotoReferenceController,
  PHOTO_REFERENCE_EMPTY_SOURCE,
  PHOTO_REFERENCE_UNLOCKED_TOOLTIP,
  type PhysicsPaintPhotoReferencePorts,
} from './physicsPaintPhotoReferenceController';
import type { ReferencePaintPresentation } from './referencePaintPresentation';

/**
 * 50-UAT (modal redesign): the floating `Photo Reference` dialog — a MOVABLE
 * dialog opened from the strip camera icon (Play Script dialog pattern: no
 * backdrop, no focus trap — the Studio palette stays interactive while the
 * dialog floats above it). It owns ALL photo reference controls — the old
 * right-panel `Photo Reference` section moved here:
 *   - `Overlay opacity` slider (D-12, release-commit)
 *   - `Lock reference transform` toggle (D-13)
 *   - `Show in studio` toggle (D-11)
 *   - Source facts with the Import/Replace source button (D-03) — the same
 *     full-area reference picker opens behind the dialog
 *   - `Remove` (D-03 remove, only when a source exists)
 *
 * The Phase 50 `Mode` 3-segment control is REMOVED entirely (52-02, D-15 clean
 * break) — the `PhotoReferenceMode` flag no longer exists.
 *
 * 52-05 (G-52-3): the modal is a PURE reference control surface — the reveal
 * creation flow moved to the Create Rail dialog's Reveal Photo Rail tab.
 *
 * The component is a thin render shell: the state machine lives in
 * `usePhysicsPaintPhotoReferenceController` (accepted canonical state only, no
 * optimistic facts). The visual layout matches the user's 50-UAT compact
 * mockup (252px card, short segment labels, custom slider, two-state toggles).
 * Header drag repositions the dialog by a translate() on top of its centered
 * surface (Play Script D-19 treatment); Escape closes; focus returns to the
 * element that opened it.
 *
 * Signals-only state (efx-preact-reactivity): no useState, no render-body
 * signal writes — the opacity draft lives in the controller's signal, the drag
 * offset is local pointer-drag state kept in refs.
 */

export interface PhysicsPaintPhotoReferenceDialogProps {
  /** Dialog visibility (owned by the Studio — set from the strip camera icon). */
  open: boolean;
  /** The launch layer; null means no Studio target (dialog renders nothing). */
  layerId: string | null;
  /** Store ports — production defaults hit the real store. */
  ports?: Partial<PhysicsPaintPhotoReferencePorts>;
  /** Close intent (Escape, header X). */
  onClose: () => void;
  /** Import/Replace source intent — opens the full-area reference picker. */
  onImportSource: () => void;
  /** Paint the placed source into the current real key. */
  onPaint?: () => void;
  /** Studio-resolved Paint availability: native disabled + title reason (66-02 D-04). */
  paintAvailability?: ReferencePaintPresentation;
  /** 66-03 (D-09): the current key carries a script — Paint confirms before clearing it. */
  paintScripted?: boolean;
  /** 66-03 (D-09): the current real key id — a confirmation never carries across keys. */
  paintTargetKeyId?: string | null;
}

export function PhysicsPaintPhotoReferenceDialog({
  open,
  layerId,
  ports,
  onClose,
  onImportSource,
  onPaint,
  paintAvailability,
  paintScripted,
  paintTargetKeyId,
}: PhysicsPaintPhotoReferenceDialogProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ pointerX: number; pointerY: number; baseX: number; baseY: number; rect: { left: number; top: number; width: number } | null } | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const draggingRef = useRef(false);
  const previousActiveElement = useRef<Element | null>(null);
  const previousOpen = useRef(false);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);
  // 66-03 (D-09): one confirmation signal for the lifetime of the dialog —
  // created lazily in a ref (never a fresh signal per render, never useState).
  const confirmationOpenRef = useRef<Signal<boolean> | null>(null);
  if (confirmationOpenRef.current === null) confirmationOpenRef.current = signal(false);
  const confirmationOpenSignal = confirmationOpenRef.current;
  const confirmationOpenTargetRef = useRef<string | null>(null);
  const controller = usePhysicsPaintPhotoReferenceController({ layerId: layerId ?? '', ports });
  const paintDisabled = paintAvailability ? paintAvailability.disabled : (!controller.hasSource || !onPaint);
  const confirmationOpen = confirmationOpenSignal.value
    && paintScripted === true
    && !paintDisabled
    && confirmationOpenTargetRef.current === (paintTargetKeyId ?? null);

  // Focus follows the visible dialog state: on open capture the opening element
  // and focus the dialog; on close restore focus to it (Play Script pattern).
  useEffect(() => {
    if (open) {
      if (!previousOpen.current) previousActiveElement.current = document.activeElement;
      previousOpen.current = true;
      const timer = window.setTimeout(() => surfaceRef.current?.focus?.(), 0);
      return () => window.clearTimeout(timer);
    }
    if (previousOpen.current && previousActiveElement.current instanceof HTMLElement) {
      previousActiveElement.current.focus?.();
    }
    previousOpen.current = false;
    return undefined;
  }, [open]);

  // Cancel is the quiet default (Raster action precedent): focus it whenever
  // the scripted-key confirmation opens.
  useEffect(() => {
    if (!confirmationOpen) return;
    const target = cancelRef.current;
    if (target && typeof target.focus === 'function') target.focus();
  }, [confirmationOpen]);

  // 66-03 (D-09): a confirmation opened for one key never carries over to
  // another key or to a scriptless key — close the latched signal when the
  // script flag or the target key changes, or when the dialog closes.
  useEffect(() => {
    if (!confirmationOpenSignal.peek()) return;
    if (!open || paintScripted !== true || paintDisabled || confirmationOpenTargetRef.current !== (paintTargetKeyId ?? null)) {
      confirmationOpenSignal.value = false;
    }
  }, [open, paintScripted, paintDisabled, paintTargetKeyId]);

  const handleClose = () => {
    confirmationOpenSignal.value = false;
    draggingRef.current = false;
    dragStart.current = null;
    dragOffsetRef.current = { x: 0, y: 0 };
    onClose();
  };

  const onHeaderPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const rect = surfaceRef.current?.getBoundingClientRect?.() ?? null;
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      baseX: dragOffsetRef.current.x,
      baseY: dragOffsetRef.current.y,
      rect: rect ? { left: rect.left, top: rect.top, width: rect.width } : null,
    };
    draggingRef.current = true;
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onHeaderPointerMove = (event: PointerEvent) => {
    const start = dragStart.current;
    if (!start || !draggingRef.current) return;
    let nextX = start.baseX + (event.clientX - start.pointerX);
    let nextY = start.baseY + (event.clientY - start.pointerY);
    // Keep at least 80px visible horizontally and the header reachable vertically.
    if (start.rect && typeof window !== 'undefined') {
      nextX = start.baseX + Math.min(Math.max(nextX - start.baseX, 80 - start.rect.width - start.rect.left), window.innerWidth - 80 - start.rect.left);
      nextY = start.baseY + Math.min(Math.max(nextY - start.baseY, -start.rect.top), window.innerHeight - 48 - start.rect.top);
    }
    dragOffsetRef.current = { x: nextX, y: nextY };
    const surface = surfaceRef.current;
    if (surface) surface.style.transform = `translate(${nextX}px, ${nextY}px)`;
  };

  const endHeaderDrag = () => {
    dragStart.current = null;
    draggingRef.current = false;
  };

  if (!open || !layerId) return null;

  const {
    previewOpacityPercent, transformLocked, visibleInStudio, sourceCount, filenames, hasSource,
    previewOpacity, commitOpacity, toggleTransformLocked, toggleVisible, removeReference,
  } = controller;

  const paintReason = paintDisabled
    ? (paintAvailability?.reason ?? PHOTO_REFERENCE_EMPTY_SOURCE)
    : null;
  const closeConfirmation = () => {
    confirmationOpenSignal.value = false;
  };
  const confirmPaint = () => {
    if (paintDisabled) return;
    confirmationOpenSignal.value = false;
    onPaint?.();
  };
  const openConfirmation = () => {
    confirmationOpenTargetRef.current = paintTargetKeyId ?? null;
    confirmationOpenSignal.value = true;
  };
  const requestPaint = () => {
    if (paintDisabled) return;
    if (paintScripted === true) {
      if (confirmationOpen) return;
      openConfirmation();
      return;
    }
    onPaint?.();
  };

  return (
    <div
      class={`physics-paint-photo-reference-dialog${draggingRef.current ? ' physics-paint-photo-reference-dragging' : ''}`}
      role="dialog"
      aria-labelledby="physics-photo-reference-title"
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          handleClose();
          return;
        }
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !paintDisabled && !confirmationOpen) {
          event.preventDefault();
          event.stopPropagation();
          requestPaint();
        }
      }}
    >
      <div ref={surfaceRef} class="physics-paint-photo-reference-surface" tabIndex={-1}>
        {confirmationOpen ? (
          <div
            class="physics-paint-memory-confirmation physics-paint-photo-reference-confirmation"
            role="dialog"
            aria-modal="true"
            aria-labelledby="physics-photo-reference-confirm-title"
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Escape') {
                event.preventDefault();
                closeConfirmation();
                return;
              }
              if (event.key !== 'Tab') return;
              const cancelButton = cancelRef.current;
              const confirmButton = confirmButtonRef.current;
              if (!cancelButton || !confirmButton) return;
              if (event.shiftKey && document.activeElement === cancelButton) {
                event.preventDefault();
                confirmButton.focus();
              } else if (!event.shiftKey && document.activeElement === confirmButton) {
                event.preventDefault();
                cancelButton.focus();
              }
            }}
          >
            <strong id="physics-photo-reference-confirm-title">Paint over script?</strong>
            <p class="physics-paint-memory-confirm-copy">This key carries a script. Painting will clear the script and stamp the reference into the key image.</p>
            <div class="physics-paint-memory-confirm-actions">
              <button
                ref={cancelRef}
                type="button"
                class="physics-paint-memory-confirm-cancel"
                onClick={closeConfirmation}
              >
                Cancel
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                class="physics-paint-memory-confirm-ok destructive"
                disabled={paintDisabled}
                onClick={confirmPaint}
              >
                Paint key
              </button>
            </div>
          </div>
        ) : null}
        <div
          class="physics-paint-photo-reference-header"
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={endHeaderDrag}
          onPointerCancel={endHeaderDrag}
        >
          <Camera size={15} class="physics-paint-photo-reference-header-icon" aria-hidden="true" />
          <strong id="physics-photo-reference-title">Photo Reference</strong>
          <span class="physics-paint-photo-reference-header-spacer" aria-hidden="true" />
          <button
            type="button"
            class="physics-paint-photo-reference-close"
            aria-label="Close photo reference"
            title="Close"
            // The header is the drag handle: its pointerdown captures the
            // pointer and calls preventDefault, which suppresses this button's
            // click. Stop the press here so Close stays clickable.
            onPointerDown={(event) => event.stopPropagation()}
            onClick={handleClose}
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>
        <div class="physics-paint-photo-reference-content">
          <div class="physics-paint-photo-reference-opacity">
            <div class="physics-paint-photo-reference-opacity-labels">
              <span class="physics-paint-photo-reference-label">Overlay opacity</span>
              <span class="physics-paint-photo-reference-label-spacer" aria-hidden="true" />
              <output>{previewOpacityPercent}%</output>
            </div>
            <div class="physics-paint-photo-reference-slider">
              <div class="physics-paint-photo-reference-slider-rail" aria-hidden="true" />
              <div
                class="physics-paint-photo-reference-slider-fill"
                aria-hidden="true"
                style={{ width: `${previewOpacityPercent}%` }}
              />
              <div
                class="physics-paint-photo-reference-slider-thumb"
                aria-hidden="true"
                style={{ left: `calc(${previewOpacityPercent}% - 6px)` }}
              />
              <input
                id="physics-photo-reference-opacity"
                type="range"
                role="slider"
                aria-label="Overlay opacity"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={previewOpacityPercent}
                min={0}
                max={100}
                step={1}
                value={previewOpacityPercent}
                class="physics-paint-photo-reference-slider-input"
                onInput={(event) => previewOpacity(Number((event.currentTarget as HTMLInputElement).value))}
                onPointerUp={(event) => commitOpacity(Number((event.currentTarget as HTMLInputElement).value))}
                onKeyUp={(event) => commitOpacity(Number((event.currentTarget as HTMLInputElement).value))}
                onBlur={(event) => commitOpacity(Number((event.currentTarget as HTMLInputElement).value))}
              />
            </div>
          </div>

          <div class="physics-paint-photo-reference-toggles">
            <button
              type="button"
              class="physics-paint-photo-reference-toggle physics-paint-transform-lock-toggle"
              aria-label="Lock reference transform"
              aria-pressed={transformLocked}
              title={transformLocked ? undefined : PHOTO_REFERENCE_UNLOCKED_TOOLTIP}
              onClick={toggleTransformLocked}
            >
              {transformLocked ? <Lock size={12} aria-hidden="true" /> : <LockOpen size={12} aria-hidden="true" />}
              <span>{transformLocked ? 'Locked' : 'Unlocked'}</span>
            </button>
            <button
              type="button"
              class="physics-paint-photo-reference-toggle"
              aria-label="Show reference in studio"
              aria-pressed={visibleInStudio}
              title={visibleInStudio ? 'Hide reference' : 'Show reference'}
              onClick={toggleVisible}
            >
              {visibleInStudio ? <Eye size={12} aria-hidden="true" /> : <EyeOff size={12} aria-hidden="true" />}
              <span>{visibleInStudio ? 'Visible' : 'Hidden'}</span>
            </button>
          </div>

          <div class="physics-paint-photo-reference-divider" aria-hidden="true" />

          <div class="physics-paint-photo-reference-source">
            <span class="physics-paint-photo-reference-label">Source</span>
            <span class="physics-paint-photo-reference-label-spacer" aria-hidden="true" />
            {hasSource ? (
              <span class="physics-paint-photo-reference-chip" title={filenames.join('\n')}>
                <Image size={11} class="physics-paint-photo-reference-chip-icon" aria-hidden="true" />
                <span>{sourceCount} image(s)</span>
              </span>
            ) : (
              <span class="physics-paint-photo-reference-empty">{PHOTO_REFERENCE_EMPTY_SOURCE}</span>
            )}
          </div>

          <div class="physics-paint-photo-reference-actions">
            <button type="button" class="physics-paint-photo-reference-import" onClick={onImportSource}>
              <ImageUp size={13} aria-hidden="true" />
              <span>{hasSource ? 'Replace source' : 'Import'}</span>
            </button>
            {hasSource ? (
              <button
                type="button"
                class="physics-paint-photo-reference-remove"
                aria-label="Remove photo reference"
                title="Remove photo reference"
                onClick={removeReference}
              >
                <Trash2 size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            class="physics-paint-photo-reference-paint"
            disabled={paintDisabled}
            title={paintReason ?? undefined}
            onClick={requestPaint}
          >
            <Stamp size={13} aria-hidden="true" />
            <span>Paint</span>
          </button>
        </div>
      </div>
    </div>
  );
}
