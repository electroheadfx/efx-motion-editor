// ============================================================
//  quick 261218-qrc — the canvas-toolbar Auto-color icon button + mini
//  popup.
//
//  Auto-color moved out of the right-sidebar Color tab into the canvas
//  action stack (between the Photo reference button and Dry). The trigger
//  only opens/closes the popup (artist fix 2026-12-28): it never changes
//  the paint colour mode — a click while on Photo reveal keeps the reveal,
//  and a click while Auto-color is ON keeps it ON. The mode is chosen from
//  the accordions or bare R; the icon reads orange while Auto-color is ON
//  (`is-on`). The popup opens vertically centred on the trigger, to the
//  LEFT of the right-edge stack.
//
//  Open-state listener law (PhysicsPaintTextureMenu idiom): while open, a
//  capture-phase pointerdown outside the anchor (and not on the trigger)
//  closes the menu, and a capture-phase Escape closes it with
//  preventDefault/stopPropagation so the key never leaks into Studio
//  shortcuts. Listeners exist only while open (useEffect deps [open]).
//
//  quick 261227-qi8: the trigger also carries the photo-reveal mode cue —
//  `is-photo-reveal` (sky) and a reveal title while `aquarellePhotoRevealEnabled`
//  is ON. 2026-12-28 artist fix: the trigger click only toggles the menu — it
//  no longer turns Auto-color ON / clears the reveal (the Auto color accordion
//  and bare R do).
//
//  261229-srh: the popup is a four-accordion card (Color | Auto color |
//  Photo reveal | Photo spray) in the Photo Reference accordion idiom — one
//  `.physics-paint-auto-color-accordions` group holding four
//  `.physics-paint-auto-color-accordion` roots (`data-accordion`,
//  `data-open`, summary button `aria-expanded`, panel grid 0fr->1fr). All
//  four panels always render (CSS-collapsed). Opening an accordion activates
//  its mode: Color -> `deactivateAquarelleAutoColorForManualPick()` (manual
//  paint — the inline mini palette), Auto color -> `setAquarelleAutoColorEnabled(true)`
//  + `persistAquarelleAutoColor()`, Photo reveal -> `setAquarellePhotoRevealEnabled(true)`
//  (session-only, never persists, stored Auto-color untouched), Photo spray
//  -> `setAquarellePhotoSprayEnabled(true)` (summary natively disabled when
//  unavailable / Lift / null or non-surface tip — `sprayAccordionDisabled`).
//  The active mode's accordion is expanded when the menu opens; clicking
//  the open accordion collapses it (mode stays active) via the transient
//  `aquarelleAutoColorAccordionCollapsed` (reset by
//  `setAquarelleAutoColorMenuOpen(true)`); clicking another summary
//  re-activates and clears the collapse. The Color accordion renders the
//  shared `MiniColorPickerBody` (live picks call `paintStore.setForeground`
//  and `onManualColorChange?.(color)`) with its 14 px foreground dot + hex
//  meta while collapsed; the mode summaries lead with their 14 px aria-hidden
//  icons (Image #f59e0b / ImagePlus #38bdf8 / SprayCan #a78bfa) and a 12 px
//  ChevronDown. Segmented option clicks keep the menu open (signal + persist
//  only). Every SliderStepper (Re-sample, the shared Photo opacity rows and
//  the five spray rows) uses the studioBar variant; the Photo opacity rows
//  carry the full-width 28 px Default reset. Reveal keeps precedence over
//  spray for the trigger cue and the expanded accordion.
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import { ChevronDown, Image, ImagePlus, Palette, SprayCan } from 'lucide-preact';
import { isSurfaceBristleResponseId, PHOTO_TIPS_COUNT_MAX, PHOTO_TIPS_COUNT_MIN } from '@efxlab/efx-watercolor';
import { SliderStepper } from '../../shared/SliderStepper';
import { MiniColorPickerBody } from '../../sidebar/MiniColorPickerPopover';
import { paintStore } from '../../../stores/paintStore';
import {
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_RESAMPLE_PX_MAX,
  AUTO_COLOR_SOURCE_VALUES,
  aquarelleAccordionIdForColorMode,
  aquarelleAutoColorAccordionCollapsed,
  aquarelleAutoColorEnabled,
  aquarelleAutoColorGridPx,
  aquarelleAutoColorMenuOpen,
  aquarelleAutoColorResamplePx,
  aquarelleAutoColorSource,
  aquarelleColorMode,
  aquarellePhotoRevealEnabled,
  aquarellePhotoRevealOpacity,
  aquarellePhotoSprayEnabled,
  deactivateAquarelleAutoColorForManualPick,
  persistAquarelleAutoColor,
  setAquarelleAutoColorAccordionCollapsed,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorMenuOpen,
  setAquarelleAutoColorResamplePx,
  setAquarelleAutoColorSource,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoRevealOpacity,
  setAquarellePhotoSprayEnabled,
  type AutoColorAccordionId,
} from './aquarelleAutoColor';
import {
  aquarelleActiveTool,
  aquarellePhotoTips,
  aquarellePhotoTipsAvailable,
  aquarelleSelectedTipId,
  setAquarellePhotoTips,
} from './aquarelleRecordState';

export function PhysicsPaintAutoColorButton({
  disabled,
  photoSourceAvailable = true,
  photoRevealFollowOpacity = null,
  onManualColorChange,
}: {
  disabled: boolean;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script (no photo placement) — the Photo source greys out and Canvas is
   *  the default. */
  photoSourceAvailable?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Photo
   *  opacity row while following, resolved by the Studio, null when nothing
   *  resolves. */
  photoRevealFollowOpacity?: number | null;
  /** 261229-srh — the Color accordion manual-colour seam: every live pick
   *  routes through the Studio wrapper (deactivate Auto-color + set color). */
  onManualColorChange?: (color: string) => void;
}) {
  // Narrow signal reads (efx-preact-reactivity rule 5): one read per signal
  // per render body, no writes here.
  const enabled = aquarelleAutoColorEnabled.value;
  const reveal = aquarellePhotoRevealEnabled.value;
  const spray = aquarellePhotoSprayEnabled.value;
  const open = aquarelleAutoColorMenuOpen.value;
  const gridPx = aquarelleAutoColorGridPx.value;
  const source = aquarelleAutoColorSource.value;
  const resamplePx = aquarelleAutoColorResamplePx.value;
  const photoRevealOpacity = aquarellePhotoRevealOpacity.value;
  const sprayAvailable = aquarellePhotoTipsAvailable.value;
  const selectedTipId = aquarelleSelectedTipId.value;
  const activeTool = aquarelleActiveTool.value;
  const photoTips = aquarellePhotoTips.value;
  const foreground = paintStore.foregroundColor.value;
  const collapsed = aquarelleAutoColorAccordionCollapsed.value;
  const effectiveSource = photoSourceAvailable ? source : 'canvas';
  // 261229-m9x: reveal keeps precedence over spray for the trigger cue and
  // the expanded accordion (the mode-switch flip law: reveal never changes
  // the stored Auto-color state, and spray never paints while reveal owns the cue).
  const sprayMode = !reveal && spray;
  const sprayAccordionDisabled =
    disabled ||
    !sprayAvailable ||
    activeTool === 'lift' ||
    selectedTipId === null ||
    !isSurfaceBristleResponseId(selectedTipId);
  // 261229-srh: the active mode's accordion is expanded unless the user
  // collapsed it (transient — the mode itself stays active).
  const activeAccordion = aquarelleAccordionIdForColorMode(aquarelleColorMode());
  const expandedAccordion = collapsed === activeAccordion ? null : activeAccordion;
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      // The trigger owns its own toggle — its click must not race this close.
      if (target instanceof Element && target.closest('[data-auto-color-trigger]')) return;
      setAquarelleAutoColorMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setAquarelleAutoColorMenuOpen(false);
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  // 2026-12-28 (artist fix): the trigger only toggles the dropdown — it never
  // changes the paint colour mode (Photo reveal stays ON when the menu opens).
  const onTriggerClick = () => {
    setAquarelleAutoColorMenuOpen(!open);
  };

  // 261229-srh: clicking the active mode's summary collapses it (the mode
  // stays active); clicking any other summary clears the collapse and
  // activates that accordion's colour mode.
  const onAccordionSummaryClick = (id: AutoColorAccordionId) => {
    if (id === activeAccordion) {
      setAquarelleAutoColorAccordionCollapsed(collapsed === id ? null : id);
      return;
    }
    setAquarelleAutoColorAccordionCollapsed(null);
    if (id === 'color') {
      deactivateAquarelleAutoColorForManualPick();
    } else if (id === 'auto') {
      setAquarelleAutoColorEnabled(true);
      persistAquarelleAutoColor();
    } else if (id === 'reveal') {
      setAquarellePhotoRevealEnabled(true);
    } else {
      setAquarellePhotoSprayEnabled(true);
    }
  };

  return (
    <div ref={menuRef} class="physics-paint-auto-color-anchor">
      <button
        type="button"
        class={`physics-paint-icon-button physics-paint-auto-color-button${enabled ? ' is-on' : ''}${reveal ? ' is-photo-reveal' : ''}${sprayMode ? ' is-photo-spray' : ''}`}
        data-auto-color-trigger="true"
        disabled={disabled}
        aria-label="Auto-color"
        title={
          reveal
            ? 'Photo reveal on — press R or pick Auto color to paint again'
            : sprayMode
              ? 'Photo spray on — press R or pick Auto color to paint again'
              : enabled
                ? 'Auto-color on — open options'
                : 'Open Auto-color options'
        }
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onTriggerClick}
      >
        <Palette size={16} aria-hidden="true" />
      </button>
      {open ? (
        <div class="physics-paint-auto-color-menu" role="menu" aria-label="Auto-color options">
          <div class="physics-paint-auto-color-accordions">
            <div
              class="physics-paint-auto-color-accordion"
              data-accordion="color"
              data-open={expandedAccordion === 'color' ? 'true' : 'false'}
            >
              <button
                type="button"
                class="physics-paint-auto-color-accordion-summary"
                aria-expanded={expandedAccordion === 'color'}
                disabled={disabled}
                onClick={() => onAccordionSummaryClick('color')}
              >
                <span class="physics-paint-auto-color-accordion-heading">
                  <span
                    class="physics-paint-auto-color-color-dot"
                    style={{ backgroundColor: foreground }}
                    aria-hidden="true"
                  />
                  <span class="physics-paint-auto-color-accordion-label">Color</span>
                </span>
                <span class="physics-paint-auto-color-accordion-trailing">
                  {expandedAccordion !== 'color' ? (
                    <span class="physics-paint-auto-color-accordion-meta">{foreground}</span>
                  ) : null}
                  <ChevronDown size={12} class="physics-paint-auto-color-accordion-chevron" aria-hidden="true" />
                </span>
              </button>
              <div class="physics-paint-auto-color-accordion-panel">
                <div class="physics-paint-auto-color-accordion-body">
                  <div class="physics-paint-auto-color-accordion-body-inner">
                    <MiniColorPickerBody
                      initialColor={foreground}
                      onColorChange={(color) => {
                        paintStore.setForeground(color);
                        onManualColorChange?.(color);
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div
              class="physics-paint-auto-color-accordion"
              data-accordion="auto"
              data-open={expandedAccordion === 'auto' ? 'true' : 'false'}
            >
              <button
                type="button"
                class="physics-paint-auto-color-accordion-summary"
                aria-expanded={expandedAccordion === 'auto'}
                disabled={disabled}
                onClick={() => onAccordionSummaryClick('auto')}
              >
                <span class="physics-paint-auto-color-accordion-heading">
                  <Image size={14} color="#f59e0b" aria-hidden="true" />
                  <span class="physics-paint-auto-color-accordion-label">Auto color</span>
                </span>
                <span class="physics-paint-auto-color-accordion-trailing">
                  <ChevronDown size={12} class="physics-paint-auto-color-accordion-chevron" aria-hidden="true" />
                </span>
              </button>
              <div class="physics-paint-auto-color-accordion-panel">
                <div class="physics-paint-auto-color-accordion-body">
                  <div class="physics-paint-auto-color-accordion-body-inner">
                    <div class="physics-paint-auto-color-field">
                      <span class="physics-paint-auto-color-caption">Sample size</span>
                      <div class="physics-paint-auto-color-segmented-track" role="group" aria-label="Auto-color sample size">
                        {AUTO_COLOR_GRID_PX_VALUES.map((value) => (
                          <button
                            type="button"
                            key={value}
                            class={`physics-paint-segmented-button${gridPx === value ? ' active' : ''}`}
                            aria-pressed={gridPx === value}
                            disabled={disabled}
                            onClick={() => {
                              setAquarelleAutoColorGridPx(value);
                              persistAquarelleAutoColor();
                            }}
                          >
                            {value} px
                          </button>
                        ))}
                      </div>
                    </div>
                    <div class="physics-paint-auto-color-field">
                      <span class="physics-paint-auto-color-caption">Sample source</span>
                      <div class="physics-paint-auto-color-segmented-track" role="group" aria-label="Auto-color sample source">
                        {AUTO_COLOR_SOURCE_VALUES.map((value) => {
                          const unavailable = value === 'photo' && !photoSourceAvailable;
                          return (
                            <button
                              type="button"
                              key={value}
                              class={`physics-paint-segmented-button${effectiveSource === value ? ' active' : ''}`}
                              aria-pressed={effectiveSource === value}
                              title={value === 'canvas'
                                ? 'Sample the visible canvas (paint included)'
                                : unavailable ? 'No photo script on this key' : 'Sample the photo only'}
                              disabled={disabled || unavailable}
                              onClick={() => {
                                setAquarelleAutoColorSource(value);
                                persistAquarelleAutoColor();
                              }}
                            >
                              {value === 'canvas' ? 'Canvas' : 'Photo'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <SliderStepper
                      label="Re-sample"
                      value={resamplePx}
                      min={0}
                      max={AUTO_COLOR_RESAMPLE_PX_MAX}
                      step={1}
                      precision={0}
                      ariaLabel="Auto-color re-sample distance"
                      disabled={disabled}
                      studioBar
                      onChange={(value) => setAquarelleAutoColorResamplePx(value)}
                      onCommit={() => persistAquarelleAutoColor()}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div
              class="physics-paint-auto-color-accordion"
              data-accordion="reveal"
              data-open={expandedAccordion === 'reveal' ? 'true' : 'false'}
            >
              <button
                type="button"
                class="physics-paint-auto-color-accordion-summary"
                aria-expanded={expandedAccordion === 'reveal'}
                disabled={disabled}
                onClick={() => onAccordionSummaryClick('reveal')}
              >
                <span class="physics-paint-auto-color-accordion-heading">
                  <ImagePlus size={14} color="#38bdf8" aria-hidden="true" />
                  <span class="physics-paint-auto-color-accordion-label">Photo reveal</span>
                </span>
                <span class="physics-paint-auto-color-accordion-trailing">
                  <ChevronDown size={12} class="physics-paint-auto-color-accordion-chevron" aria-hidden="true" />
                </span>
              </button>
              <div class="physics-paint-auto-color-accordion-panel">
                <div class="physics-paint-auto-color-accordion-body">
                  <div class="physics-paint-auto-color-accordion-body-inner">
                    <SliderStepper
                      label="Photo opacity"
                      value={photoRevealOpacity ?? photoRevealFollowOpacity ?? 0}
                      min={0}
                      max={100}
                      step={1}
                      precision={0}
                      ariaLabel="Photo reveal opacity override"
                      disabled={disabled}
                      studioBar
                      onChange={(value) => setAquarellePhotoRevealOpacity(value)}
                      onCommit={() => persistAquarelleAutoColor()}
                    />
                    <button
                      type="button"
                      class="physics-paint-auto-color-photo-opacity-reset"
                      disabled={disabled || photoRevealOpacity === null}
                      title="Follow the compositing opacity"
                      onClick={() => {
                        setAquarellePhotoRevealOpacity(null);
                        persistAquarelleAutoColor();
                      }}
                    >
                      Default
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div
              class="physics-paint-auto-color-accordion"
              data-accordion="spray"
              data-open={expandedAccordion === 'spray' ? 'true' : 'false'}
            >
              <button
                type="button"
                class="physics-paint-auto-color-accordion-summary"
                aria-expanded={expandedAccordion === 'spray'}
                disabled={sprayAccordionDisabled}
                onClick={() => onAccordionSummaryClick('spray')}
              >
                <span class="physics-paint-auto-color-accordion-heading">
                  <SprayCan size={14} color="#a78bfa" aria-hidden="true" />
                  <span class="physics-paint-auto-color-accordion-label">Photo spray</span>
                </span>
                <span class="physics-paint-auto-color-accordion-trailing">
                  <ChevronDown size={12} class="physics-paint-auto-color-accordion-chevron" aria-hidden="true" />
                </span>
              </button>
              <div class="physics-paint-auto-color-accordion-panel">
                <div class="physics-paint-auto-color-accordion-body">
                  <div class="physics-paint-auto-color-accordion-body-inner">
                    <SliderStepper
                      label="Dabs"
                      value={photoTips.count}
                      min={PHOTO_TIPS_COUNT_MIN}
                      max={PHOTO_TIPS_COUNT_MAX}
                      step={1}
                      precision={0}
                      ariaLabel="Photo spray dabs"
                      disabled={disabled || sprayAccordionDisabled}
                      studioBar
                      onChange={(value) => setAquarellePhotoTips({ count: value })}
                    />
                    <SliderStepper
                      label="Spread"
                      value={Math.round(photoTips.spread * 100)}
                      min={0}
                      max={100}
                      step={1}
                      precision={0}
                      ariaLabel="Photo spray spread"
                      disabled={disabled || sprayAccordionDisabled}
                      studioBar
                      onChange={(value) => setAquarellePhotoTips({ spread: value / 100 })}
                    />
                    <SliderStepper
                      label="Size jitter"
                      value={Math.round(photoTips.sizeJitter * 100)}
                      min={0}
                      max={100}
                      step={1}
                      precision={0}
                      ariaLabel="Photo spray size jitter"
                      disabled={disabled || sprayAccordionDisabled}
                      studioBar
                      onChange={(value) => setAquarellePhotoTips({ sizeJitter: value / 100 })}
                    />
                    <SliderStepper
                      label="Rotation jitter"
                      value={Math.round(photoTips.rotationJitter * 100)}
                      min={0}
                      max={100}
                      step={1}
                      precision={0}
                      ariaLabel="Photo spray rotation jitter"
                      disabled={disabled || sprayAccordionDisabled}
                      studioBar
                      onChange={(value) => setAquarellePhotoTips({ rotationJitter: value / 100 })}
                    />
                    <SliderStepper
                      label="Opacity jitter"
                      value={Math.round(photoTips.opacityJitter * 100)}
                      min={0}
                      max={100}
                      step={1}
                      precision={0}
                      ariaLabel="Photo spray opacity jitter"
                      disabled={disabled || sprayAccordionDisabled}
                      studioBar
                      onChange={(value) => setAquarellePhotoTips({ opacityJitter: value / 100 })}
                    />
                    {/* 2026-12-29 orb-2: Cmd + drag on the spray brush is a plain
                        photo print — its Photo opacity is the SAME shared reveal
                        override (aquarellePhotoRevealOpacity), so the row and the
                        Default reset here read and write the Photo reveal value. */}
                    <SliderStepper
                      label="Photo opacity"
                      value={photoRevealOpacity ?? photoRevealFollowOpacity ?? 0}
                      min={0}
                      max={100}
                      step={1}
                      precision={0}
                      ariaLabel="Photo reveal opacity override"
                      disabled={disabled}
                      studioBar
                      onChange={(value) => setAquarellePhotoRevealOpacity(value)}
                      onCommit={() => persistAquarelleAutoColor()}
                    />
                    <button
                      type="button"
                      class="physics-paint-auto-color-photo-opacity-reset"
                      disabled={disabled || photoRevealOpacity === null}
                      title="Follow the compositing opacity"
                      onClick={() => {
                        setAquarellePhotoRevealOpacity(null);
                        persistAquarelleAutoColor();
                      }}
                    >
                      Default
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
