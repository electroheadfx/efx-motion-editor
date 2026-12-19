import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Camera, ChevronDown, Image, ImageUp, Stamp, Trash2, X } from 'lucide-preact';
import { SliderStepper } from '../../shared/SliderStepper';
import {
  usePhysicsPaintPhotoReferenceController,
  PHOTO_REFERENCE_EMPTY_SOURCE,
  PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE,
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

/** First-open seat padding inside the canvas region (top). */
const CANVAS_SEAT_PADDING_PX = 8;

/** First-open seat: right inside the canvas region, its top edge a padding
 *  gap below the canvas top — clear of the action stack so the camera icon
 *  stays clickable. Returns ABSOLUTE viewport coordinates (the card is
 *  anchored at the dialog layer's 0,0 and translated from there), so a height
 *  change — an accordion opening — grows the card downward and its top edge
 *  never moves. Returns null when the canvas region cannot be measured (the
 *  card stays at its origin). */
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
    x: rightEdge - surfaceRect.width,
    y: canvasRect.top + CANVAS_SEAT_PADDING_PX,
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
  /** Phase 67 PROJ-13 (D-02): true when the reference source is a decal with a Height map. */
  reliefDepthAvailable?: boolean;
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
  reliefDepthAvailable,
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
    // Absolute position: keep at least 80px visible horizontally and the
    // header reachable vertically.
    if (start.rect && typeof window !== 'undefined') {
      nextX = Math.min(Math.max(nextX, 80 - start.rect.width), window.innerWidth - 80);
      nextY = Math.min(Math.max(nextY, 0), window.innerHeight - 48);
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
    opacityPercent, reliefDepthPercent, hueDegrees, saturationPercent, contrastPercent, exposureEv,
    transformLocked, visibleInStudio, sourceCount, filenames, hasSource,
    transform, blendMode, openAccordion, toggleAccordion,
    scaleProportional, toggleScaleProportional, resetGeometry,
    commitGeometry, commitBlendMode, commitOpacity, commitReliefDepth,
    commitHue, commitSaturation, commitContrast, commitExposure,
    toggleTransformLocked, toggleVisible, removeReference,
  } = controller;
  const reliefDepthDisabled = !hasSource || reliefDepthAvailable === false;
  const reliefDepthTitle = !hasSource
    ? PHOTO_REFERENCE_EMPTY_SOURCE
    : (reliefDepthAvailable === false ? PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE : undefined);

  const paintReason = paintDisabled
    ? (paintAvailability?.reason ?? PHOTO_REFERENCE_EMPTY_SOURCE)
    : null;
  const requestPaint = () => {
    if (paintDisabled) return;
    onPaint?.();
  };

  // quick 261218-vgz: geometry field values — the live transform scaled by the
  // decoded image size (px), rounded to the integer the stepper displays.
  const widthValue = referenceImageSize
    ? Math.round(Math.abs(transform.scaleX) * referenceImageSize.width)
    : 0;
  const heightValue = referenceImageSize
    ? Math.round(Math.abs(transform.scaleY) * referenceImageSize.height)
    : 0;
  const rotationValue = Math.round(transform.rotation);
  const geometrySizeDisabled = !hasSource || !referenceImageSize;
  // The stepper track's display ceiling: double the natural size (the commit
  // clamp stays open — typed values past the track ceiling are still honoured).
  const widthSliderMax = referenceImageSize
    ? Math.max(widthValue, Math.round(referenceImageSize.width * 2))
    : 1;
  const heightSliderMax = referenceImageSize
    ? Math.max(heightValue, Math.round(referenceImageSize.height * 2))
    : 1;
  const geometryIsDefault = transform.x === 0 && transform.y === 0
    && transform.scaleX === 1 && transform.scaleY === 1 && transform.rotation === 0;
  const geometryResetDisabled = !hasSource || geometryIsDefault;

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
              class={`physics-paint-photo-reference-mode-switch${transformLocked ? ' is-on' : ''}`}
              role="switch"
              aria-checked={transformLocked ? 'true' : 'false'}
              title={transformLocked ? undefined : PHOTO_REFERENCE_UNLOCKED_TOOLTIP}
              onClick={toggleTransformLocked}
            >
              <span class="physics-paint-photo-reference-mode-switch-label">
                {transformLocked ? 'Paint mode' : 'Geometry mode'}
              </span>
              <span class="physics-paint-photo-reference-mode-switch-knob" aria-hidden="true" />
            </button>
            <button
              type="button"
              class={`physics-paint-photo-reference-switch physics-paint-photo-reference-visible-switch${visibleInStudio ? ' is-on' : ''}`}
              role="switch"
              aria-checked={visibleInStudio ? 'true' : 'false'}
              title={visibleInStudio ? 'Hide reference' : 'Show reference'}
              onClick={toggleVisible}
            >
              <span class="physics-paint-photo-reference-switch-track" aria-hidden="true">
                <span class="physics-paint-photo-reference-switch-knob" />
              </span>
              <span class="physics-paint-photo-reference-switch-label">Visibility</span>
            </button>
          </div>

          <div class="physics-paint-photo-reference-accordions">
            {typeof photoObjectFrame === 'number'
              && photoObjectRows !== undefined
              && photoObjectRows.length > 0 ? (
              <div
                class="physics-paint-photo-reference-accordion physics-paint-photo-reference-refs"
                data-open={openAccordion.value.colour ? 'true' : 'false'}
              >
                <button
                  type="button"
                  class="physics-paint-photo-reference-accordion-summary"
                  aria-expanded={openAccordion.value.colour}
                  onClick={() => toggleAccordion('colour')}
                >
                  <span class="physics-paint-photo-reference-accordion-label">Colour reference</span>
                  <ChevronDown size={12} class="physics-paint-photo-reference-accordion-chevron" aria-hidden="true" />
                </button>
                <div class="physics-paint-photo-reference-accordion-panel">
                  <div class="physics-paint-photo-reference-accordion-body">
                    <div class="physics-paint-photo-reference-accordion-body-inner">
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
                  </div>
                </div>
              </div>
            ) : null}

            <div
              class="physics-paint-photo-reference-accordion physics-paint-photo-reference-geometry"
              data-open={openAccordion.value.geometry ? 'true' : 'false'}
            >
              <button
                type="button"
                class="physics-paint-photo-reference-accordion-summary"
                aria-expanded={openAccordion.value.geometry}
                onClick={() => toggleAccordion('geometry')}
              >
                <span class="physics-paint-photo-reference-accordion-label">Geometry</span>
                <ChevronDown size={12} class="physics-paint-photo-reference-accordion-chevron" aria-hidden="true" />
              </button>
              <div class="physics-paint-photo-reference-accordion-panel">
                <div class="physics-paint-photo-reference-accordion-body">
                  <div class="physics-paint-photo-reference-accordion-body-inner">
                    <div class="physics-paint-photo-reference-geometry-tools">
                      <button
                        type="button"
                        class={`physics-paint-photo-reference-switch physics-paint-photo-reference-scale-switch${scaleProportional ? ' is-on' : ''}`}
                        role="switch"
                        aria-checked={scaleProportional ? 'true' : 'false'}
                        onClick={toggleScaleProportional}
                      >
                        <span class="physics-paint-photo-reference-switch-track" aria-hidden="true">
                          <span class="physics-paint-photo-reference-switch-knob" />
                        </span>
                        <span class="physics-paint-photo-reference-switch-label">Scale proportionally</span>
                      </button>
                      <button
                        type="button"
                        class="physics-paint-photo-reference-geometry-reset"
                        disabled={geometryResetDisabled}
                        title="Reset geometry"
                        onClick={resetGeometry}
                      >
                        Reset
                      </button>
                    </div>
                    <div class="physics-paint-photo-reference-geometry">
                      <div class="physics-paint-photo-reference-geometry-field">
                        <SliderStepper
                          studioBar
                          label="Width (px)"
                          ariaLabel="Width"
                          value={widthValue}
                          sliderMin={1}
                          sliderMax={widthSliderMax}
                          step={1}
                          precision={0}
                          disabled={geometrySizeDisabled}
                          onChange={(value) => commitGeometry('width', String(value), referenceImageSize)}
                          onCommit={(value) => commitGeometry('width', String(value), referenceImageSize)}
                        />
                      </div>
                      <div class="physics-paint-photo-reference-geometry-field">
                        <SliderStepper
                          studioBar
                          label="Height (px)"
                          ariaLabel="Height"
                          value={heightValue}
                          sliderMin={1}
                          sliderMax={heightSliderMax}
                          step={1}
                          precision={0}
                          disabled={geometrySizeDisabled}
                          onChange={(value) => commitGeometry('height', String(value), referenceImageSize)}
                          onCommit={(value) => commitGeometry('height', String(value), referenceImageSize)}
                        />
                      </div>
                      <div class="physics-paint-photo-reference-geometry-field">
                        <SliderStepper
                          studioBar
                          label="Rotation (°)"
                          ariaLabel="Rotation"
                          value={rotationValue}
                          sliderMin={-180}
                          sliderMax={180}
                          step={1}
                          precision={0}
                          disabled={!hasSource}
                          onChange={(value) => commitGeometry('rotation', String(value))}
                          onCommit={(value) => commitGeometry('rotation', String(value))}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              class="physics-paint-photo-reference-accordion physics-paint-photo-reference-compositing"
              data-open={openAccordion.value.compositing ? 'true' : 'false'}
            >
              <button
                type="button"
                class="physics-paint-photo-reference-accordion-summary"
                aria-expanded={openAccordion.value.compositing}
                onClick={() => toggleAccordion('compositing')}
              >
                <span class="physics-paint-photo-reference-accordion-label">Compositing</span>
                <ChevronDown size={12} class="physics-paint-photo-reference-accordion-chevron" aria-hidden="true" />
              </button>
              <div class="physics-paint-photo-reference-accordion-panel">
                <div class="physics-paint-photo-reference-accordion-body">
                  <div class="physics-paint-photo-reference-accordion-body-inner">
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
                        <output>{opacityPercent}%</output>
                      </div>
                      <div class="physics-paint-photo-reference-slider">
                        <div class="physics-paint-photo-reference-slider-rail" aria-hidden="true" />
                        <div
                          class="physics-paint-photo-reference-slider-fill"
                          aria-hidden="true"
                          style={{ width: `${opacityPercent}%` }}
                        />
                        <div
                          class="physics-paint-photo-reference-slider-thumb"
                          aria-hidden="true"
                          style={{ left: `calc(${opacityPercent}% - 6px)` }}
                        />
                        <input
                          id="physics-photo-reference-opacity"
                          type="range"
                          role="slider"
                          aria-label="Opacity"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={opacityPercent}
                          min={0}
                          max={100}
                          step={1}
                          value={opacityPercent}
                          class="physics-paint-photo-reference-slider-input"
                          onInput={(event) => commitOpacity(Number((event.currentTarget as HTMLInputElement).value))}
                        />
                      </div>
                    </div>
                    {/* 67-UAT-2 colour grade — bipolar sliders, 0 = neutral. */}
                    <BipolarSlider
                      id="physics-photo-reference-hue"
                      label="Hue"
                      className="physics-paint-photo-reference-hue"
                      min={-180}
                      max={180}
                      step={1}
                      value={hueDegrees}
                      valueText={`${hueDegrees > 0 ? '+' : ''}${hueDegrees}°`}
                      disabled={!hasSource}
                      onInput={commitHue}
                    />
                    <BipolarSlider
                      id="physics-photo-reference-saturation"
                      label="Saturation"
                      className="physics-paint-photo-reference-saturation"
                      min={-100}
                      max={100}
                      step={1}
                      value={saturationPercent}
                      valueText={`${saturationPercent > 0 ? '+' : ''}${saturationPercent}%`}
                      disabled={!hasSource}
                      onInput={commitSaturation}
                    />
                    <BipolarSlider
                      id="physics-photo-reference-contrast"
                      label="Contrast"
                      className="physics-paint-photo-reference-contrast"
                      min={-100}
                      max={100}
                      step={1}
                      value={contrastPercent}
                      valueText={`${contrastPercent > 0 ? '+' : ''}${contrastPercent}%`}
                      disabled={!hasSource}
                      onInput={commitContrast}
                    />
                    <BipolarSlider
                      id="physics-photo-reference-exposure"
                      label="Exposure"
                      className="physics-paint-photo-reference-exposure"
                      min={-2}
                      max={2}
                      step={0.1}
                      value={exposureEv}
                      valueText={`${exposureEv > 0 ? '+' : ''}${exposureEv.toFixed(1)} EV`}
                      disabled={!hasSource}
                      onInput={commitExposure}
                    />
                    <div class="physics-paint-photo-reference-relief">
                      <div class="physics-paint-photo-reference-relief-labels">
                        <span class="physics-paint-photo-reference-label">Relief depth</span>
                        <span class="physics-paint-photo-reference-label-spacer" aria-hidden="true" />
                        <output>{reliefDepthPercent}%</output>
                      </div>
                      <div class="physics-paint-photo-reference-slider">
                        <div class="physics-paint-photo-reference-slider-rail" aria-hidden="true" />
                        <div
                          class="physics-paint-photo-reference-slider-fill"
                          aria-hidden="true"
                          style={{ width: `${reliefDepthPercent}%` }}
                        />
                        <div
                          class="physics-paint-photo-reference-slider-thumb"
                          aria-hidden="true"
                          style={{ left: `calc(${reliefDepthPercent}% - 6px)` }}
                        />
                        <input
                          id="physics-photo-reference-relief-depth"
                          type="range"
                          role="slider"
                          aria-label="Relief depth"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={reliefDepthPercent}
                          min={0}
                          max={100}
                          step={1}
                          value={reliefDepthPercent}
                          class="physics-paint-photo-reference-slider-input"
                          disabled={reliefDepthDisabled}
                          title={reliefDepthTitle}
                          onInput={(event) => commitReliefDepth(Number((event.currentTarget as HTMLInputElement).value))}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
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

/**
 * 67-UAT-2: the colour-grade slider row — a bipolar variant of the dialog's
 * opacity/relief slider (the fill grows from the centre so 0 reads as the
 * neutral middle, not an empty track). Same proxy-rail idiom: the transparent
 * native input owns the gestures and the aria state.
 */
function BipolarSlider(props: {
  id: string;
  label: string;
  className: string;
  min: number;
  max: number;
  step: number;
  value: number;
  valueText: string;
  disabled: boolean;
  onInput: (value: number) => void;
}) {
  const percent = ((props.value - props.min) / (props.max - props.min)) * 100;
  const fillLeft = Math.min(percent, 50);
  const fillWidth = Math.abs(percent - 50);
  return (
    <div class={`physics-paint-photo-reference-color ${props.className}`}>
      <div class="physics-paint-photo-reference-color-labels">
        <span class="physics-paint-photo-reference-label">{props.label}</span>
        <span class="physics-paint-photo-reference-label-spacer" aria-hidden="true" />
        <output>{props.valueText}</output>
      </div>
      <div class="physics-paint-photo-reference-slider">
        <div class="physics-paint-photo-reference-slider-rail" aria-hidden="true" />
        <div
          class="physics-paint-photo-reference-slider-fill"
          aria-hidden="true"
          style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
        />
        <div
          class="physics-paint-photo-reference-slider-thumb"
          aria-hidden="true"
          style={{ left: `calc(${percent}% - 6px)` }}
        />
        <input
          id={props.id}
          type="range"
          role="slider"
          aria-label={props.label}
          aria-valuemin={props.min}
          aria-valuemax={props.max}
          aria-valuenow={props.value}
          aria-valuetext={props.valueText}
          min={props.min}
          max={props.max}
          step={props.step}
          value={props.value}
          class="physics-paint-photo-reference-slider-input"
          disabled={props.disabled}
          onInput={(event) => props.onInput(Number((event.currentTarget as HTMLInputElement).value))}
        />
      </div>
    </div>
  );
}
