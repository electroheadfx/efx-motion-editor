import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Camera, ChevronDown, Eye, EyeOff, Image, ImageUp, Lock, LockOpen, Stamp, Trash2, X } from 'lucide-preact';
import {
  usePhysicsPaintPhotoReferenceController,
  PHOTO_REFERENCE_EMPTY_SOURCE,
  PHOTO_REFERENCE_UNLOCKED_TOOLTIP,
  type PhysicsPaintPhotoReferencePorts,
} from './physicsPaintPhotoReferenceController';
import type { ReferencePaintPresentation } from './referencePaintPresentation';
import type { PhotoObjectRow } from './aquarellePhotoDesignation';
import type { BlendMode } from '../../../efx-paint/document/efxPaintDocument';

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

/**
 * The floating card's last dragged offset. Closing/reopening — or unmounting
 * while the source picker steps aside — reopens the card where the user last
 * left it. null = never dragged: the first open seats it on the right inside
 * the canvas (just left of the action stack), not the viewport centre.
 */
let rememberedOffset: { x: number; y: number } | null = null;

/** First-open seat: right inside the canvas region, vertically centred, clear
 *  of the action stack so the camera icon stays clickable. Returns null when
 *  the canvas region cannot be measured (the card stays centre-seated). */
function rightCanvasSeatOffset(surface: HTMLElement): { x: number; y: number } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.querySelector('.physics-paint-canvas-region');
  if (!canvas) return null;
  const surfaceRect = surface.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  if (canvasRect.width === 0 || canvasRect.height === 0) return null;
  const stack = document.querySelector('.physics-paint-canvas-action-stack');
  const stackRect = stack ? stack.getBoundingClientRect() : null;
  const rightEdge = stackRect && stackRect.width > 0 ? stackRect.left - 8 : canvasRect.right - 16;
  return {
    x: rightEdge - surfaceRect.width - surfaceRect.left,
    y: canvasRect.top + (canvasRect.height - surfaceRect.height) / 2 - surfaceRect.top,
  };
}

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
  /** quick 261218-vgz: decoded reference image pixel size; null until decoded. */
  referenceImageSize?: { width: number; height: number } | null;
  /** quick 261217-s2u: the frame whose photo placements list as colour references. */
  photoObjectFrame?: number | null;
  /** quick 261217-s2u: the frame's photo-object rows, in timeline order. */
  photoObjectRows?: readonly PhotoObjectRow[];
  /** quick 261217-s2u (D-05): the designated photo placement id (null = document photo default). */
  designatedPhotoId?: number | null;
  /** quick 261217-s2u (D-05/D-06): select the colour reference photo placement; null = document photo. */
  onDesignatePhotoObject?: (photoId: number | null) => void;
  /** quick 261217-s2u: delete one photo placement from the frame's timeline. */
  onDeletePhotoObject?: (photoId: number) => void;
}

export function PhysicsPaintPhotoReferenceDialog({
  open,
  layerId,
  ports,
  onClose,
  onImportSource,
  onPaint,
  paintAvailability,
  referenceImageSize,
  photoObjectFrame,
  photoObjectRows,
  designatedPhotoId,
  onDesignatePhotoObject,
  onDeletePhotoObject,
}: PhysicsPaintPhotoReferenceDialogProps) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ pointerX: number; pointerY: number; baseX: number; baseY: number; rect: { left: number; top: number; width: number } | null } | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>(rememberedOffset ?? { x: 0, y: 0 });
  const draggingRef = useRef(false);
  const previousActiveElement = useRef<Element | null>(null);
  const previousOpen = useRef(false);
  const controller = usePhysicsPaintPhotoReferenceController({ layerId: layerId ?? '', ports });
  const paintDisabled = paintAvailability ? paintAvailability.disabled : (!controller.hasSource || !onPaint);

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

  // Position before paint: first open seats the card right-inside-canvas (no
  // centre flash); every later open re-applies the remembered drag offset.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const surface = surfaceRef.current;
    if (!surface) return undefined;
    if (rememberedOffset === null) {
      rememberedOffset = rightCanvasSeatOffset(surface);
      if (rememberedOffset) dragOffsetRef.current = rememberedOffset;
    }
    if (rememberedOffset) {
      surface.style.transform = `translate(${dragOffsetRef.current.x}px, ${dragOffsetRef.current.y}px)`;
    }
    return undefined;
  }, [open]);

  const handleClose = () => {
    draggingRef.current = false;
    dragStart.current = null;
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
    rememberedOffset = dragOffsetRef.current;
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
    transform, blendMode, geometryDraft, previewGeometry, commitGeometry, commitBlendMode,
    previewOpacity, commitOpacity, toggleTransformLocked, toggleVisible, removeReference,
  } = controller;

  const paintReason = paintDisabled
    ? (paintAvailability?.reason ?? PHOTO_REFERENCE_EMPTY_SOURCE)
    : null;
  const requestPaint = () => {
    if (paintDisabled) return;
    onPaint?.();
  };

  // quick 261218-vgz: geometry field display values — the live draft text wins
  // while editing, else the live transform scaled by the decoded image size.
  const geometryDraftValue = geometryDraft.value;
  const widthValue = geometryDraftValue && geometryDraftValue.field === 'width'
    ? geometryDraftValue.text
    : referenceImageSize
      ? String(Math.round(Math.abs(transform.scaleX) * referenceImageSize.width))
      : '';
  const heightValue = geometryDraftValue && geometryDraftValue.field === 'height'
    ? geometryDraftValue.text
    : referenceImageSize
      ? String(Math.round(Math.abs(transform.scaleY) * referenceImageSize.height))
      : '';
  const rotationValue = geometryDraftValue && geometryDraftValue.field === 'rotation'
    ? geometryDraftValue.text
    : String(transform.rotation);
  const geometrySizeDisabled = !hasSource || !referenceImageSize;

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
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !paintDisabled) {
          event.preventDefault();
          event.stopPropagation();
          requestPaint();
        }
      }}
    >
      <div
        ref={surfaceRef}
        class="physics-paint-photo-reference-surface"
        style={{ transform: `translate(${dragOffsetRef.current.x}px, ${dragOffsetRef.current.y}px)` }}
        tabIndex={-1}
      >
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
          <div class="physics-paint-photo-reference-toggles">
            <button
              type="button"
              class="physics-paint-photo-reference-toggle physics-paint-transform-lock-toggle"
              aria-label="Toggle Lock"
              aria-pressed={!transformLocked}
              title={transformLocked ? undefined : PHOTO_REFERENCE_UNLOCKED_TOOLTIP}
              onClick={toggleTransformLocked}
            >
              {transformLocked ? <Lock size={12} aria-hidden="true" /> : <LockOpen size={12} aria-hidden="true" />}
              <span>Toggle Lock</span>
            </button>
            <button
              type="button"
              class="physics-paint-photo-reference-toggle"
              aria-label="Toggle Visible"
              aria-pressed={visibleInStudio}
              title={visibleInStudio ? 'Hide reference' : 'Show reference'}
              onClick={toggleVisible}
            >
              {visibleInStudio ? <Eye size={12} aria-hidden="true" /> : <EyeOff size={12} aria-hidden="true" />}
              <span>Toggle Visible</span>
            </button>
          </div>

          <div class="physics-paint-photo-reference-accordions">
            {typeof photoObjectFrame === 'number'
              && photoObjectRows !== undefined
              && photoObjectRows.length > 0 ? (
              <details class="physics-paint-photo-reference-accordion physics-paint-photo-reference-refs">
                <summary>
                  <span class="physics-paint-photo-reference-accordion-label">Colour reference</span>
                  <ChevronDown size={12} class="physics-paint-photo-reference-accordion-chevron" aria-hidden="true" />
                </summary>
                <div class="physics-paint-photo-reference-accordion-body">
                  <div class="physics-paint-photo-reference-refs-list">
                    {photoObjectRows.map((photo) => (
                      <div key={photo.photoId} class="physics-paint-photo-reference-ref-row">
                        <button
                          type="button"
                          data-testid={`photo-reference-ref-${photo.photoId}`}
                          class="physics-paint-photo-reference-ref-select"
                          aria-pressed={photo.photoId === designatedPhotoId}
                          onClick={() => onDesignatePhotoObject?.(photo.photoId)}
                        >
                          <span>{photo.label}</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`photo-reference-ref-delete-${photo.photoId}`}
                          class="physics-paint-photo-reference-ref-delete"
                          aria-label="Delete photo placement"
                          title="Delete photo placement"
                          disabled={onDeletePhotoObject === undefined}
                          onClick={() => onDeletePhotoObject?.(photo.photoId)}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      data-testid="photo-reference-ref-default"
                      class="physics-paint-photo-reference-ref-select"
                      aria-pressed={designatedPhotoId === null}
                      onClick={() => onDesignatePhotoObject?.(null)}
                    >
                      <span>Document photo</span>
                    </button>
                  </div>
                </div>
              </details>
            ) : null}

            <details class="physics-paint-photo-reference-accordion physics-paint-photo-reference-geometry">
              <summary>
                <span class="physics-paint-photo-reference-accordion-label">Geometry</span>
                <ChevronDown size={12} class="physics-paint-photo-reference-accordion-chevron" aria-hidden="true" />
              </summary>
              <div class="physics-paint-photo-reference-accordion-body">
                <div class="physics-paint-photo-reference-geometry">
                  <label class="physics-paint-photo-reference-geometry-field">
                    <span class="physics-paint-photo-reference-geometry-label">Width (px)</span>
                    <input
                      type="number"
                      class="physics-paint-photo-reference-geometry-input"
                      aria-label="Width"
                      value={widthValue}
                      disabled={geometrySizeDisabled}
                      onInput={(event) => previewGeometry('width', (event.currentTarget as HTMLInputElement).value)}
                      onBlur={(event) => commitGeometry('width', (event.currentTarget as HTMLInputElement).value, referenceImageSize)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          commitGeometry('width', (event.currentTarget as HTMLInputElement).value, referenceImageSize);
                        }
                      }}
                    />
                  </label>
                  <label class="physics-paint-photo-reference-geometry-field">
                    <span class="physics-paint-photo-reference-geometry-label">Height (px)</span>
                    <input
                      type="number"
                      class="physics-paint-photo-reference-geometry-input"
                      aria-label="Height"
                      value={heightValue}
                      disabled={geometrySizeDisabled}
                      onInput={(event) => previewGeometry('height', (event.currentTarget as HTMLInputElement).value)}
                      onBlur={(event) => commitGeometry('height', (event.currentTarget as HTMLInputElement).value, referenceImageSize)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          commitGeometry('height', (event.currentTarget as HTMLInputElement).value, referenceImageSize);
                        }
                      }}
                    />
                  </label>
                  <label class="physics-paint-photo-reference-geometry-field">
                    <span class="physics-paint-photo-reference-geometry-label">Rotation (°)</span>
                    <input
                      type="number"
                      class="physics-paint-photo-reference-geometry-input"
                      aria-label="Rotation"
                      value={rotationValue}
                      disabled={!hasSource}
                      onInput={(event) => previewGeometry('rotation', (event.currentTarget as HTMLInputElement).value)}
                      onBlur={(event) => commitGeometry('rotation', (event.currentTarget as HTMLInputElement).value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          commitGeometry('rotation', (event.currentTarget as HTMLInputElement).value);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </details>

            <details class="physics-paint-photo-reference-accordion physics-paint-photo-reference-compositing">
              <summary>
                <span class="physics-paint-photo-reference-accordion-label">Compositing</span>
                <ChevronDown size={12} class="physics-paint-photo-reference-accordion-chevron" aria-hidden="true" />
              </summary>
              <div class="physics-paint-photo-reference-accordion-body">
                <div class="physics-paint-photo-reference-blend-row">
                  <span class="physics-paint-photo-reference-label">Blend mode</span>
                  <select
                    class="physics-paint-photo-reference-blend-select"
                    aria-label="Blend mode"
                    value={blendMode}
                    disabled={!hasSource}
                    onChange={(event) => commitBlendMode((event.currentTarget as HTMLSelectElement).value as BlendMode)}
                  >
                    <option value="normal">Normal</option>
                    <option value="screen">Screen</option>
                    <option value="multiply">Multiply</option>
                    <option value="overlay">Overlay</option>
                    <option value="add">Add</option>
                  </select>
                </div>
                <div class="physics-paint-photo-reference-opacity">
                  <div class="physics-paint-photo-reference-opacity-labels">
                    <span class="physics-paint-photo-reference-label">Opacity</span>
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
                      aria-label="Opacity"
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
              </div>
            </details>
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
        </div>
      </div>
    </div>
  );
}
