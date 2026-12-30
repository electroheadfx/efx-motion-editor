// ============================================================
//  261230-7c0 — the Auto-color four-accordion menu (menu-only, renamed from
//  PhysicsPaintAutoColorButton).
//  quick 261230-jsj: a fifth accordion (Dab brush) joins the card.
//
//  The trigger moved to the tools-rail foreground colour thumb
//  (`ForegroundBackgroundSwatch`): its FG button toggles
//  `aquarelleAutoColorMenuOpen` and the menu mounts beside it. This module
//  renders null while closed (hooks run first — no conditional hook call);
//  when open its root is the `.physics-paint-auto-color-menu` positioning
//  wrapper (no own background — the `.physics-paint-auto-color-accordions`
//  card is the single surface) holding the five accordions
//  (Color | Auto color | Photo reveal | Photo spray | Dab brush) in the Photo
//  Reference accordion idiom: one `.physics-paint-auto-color-accordions` group
//  holding five `.physics-paint-auto-color-accordion` roots (`data-accordion`,
//  `data-open`, summary button `aria-expanded`, panel grid 0fr->1fr).
//
//  The mode panels live in the shared PhysicsPaintAutoColorPanels
//  module (the right-sidebar Color tab sub-tabs render the same panels);
//  the Color panel stays inline here with the shared `MiniColorPickerBody`
//  (live picks call `paintStore.setForeground` and
//  `onManualColorChange?.(color)`) plus its 14 px foreground dot + hex meta
//  while collapsed. Summary click on the active accordion toggles the
//  transient `aquarelleAutoColorAccordionCollapsed` (reset by
//  `setAquarelleAutoColorMenuOpen(true)`); a click on any other summary
//  clears the collapse and calls `activateAutoColorMode(id)`. Reveal keeps
//  precedence over spray (and spray over dab) for the expanded accordion.
//
//  Open-state listener law (PhysicsPaintTextureMenu idiom): while open, a
//  capture-phase pointerdown outside the menu (and not on the
//  `data-auto-color-trigger` thumb) closes it, and a capture-phase Escape
//  closes it with preventDefault/stopPropagation so the key never leaks into
//  Studio shortcuts. Listeners exist only while open (useEffect deps [open]).
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import { ChevronDown, Image, ImagePlus, Paintbrush, SprayCan } from 'lucide-preact';
import { MiniColorPickerBody } from '../../sidebar/MiniColorPickerPopover';
import { paintStore } from '../../../stores/paintStore';
import {
  aquarelleAccordionIdForColorMode,
  aquarelleAutoColorAccordionCollapsed,
  aquarelleAutoColorEnabled,
  aquarelleAutoColorMenuOpen,
  aquarelleColorMode,
  aquarelleDabBrushEnabled,
  aquarellePhotoRevealEnabled,
  aquarellePhotoSprayEnabled,
  setAquarelleAutoColorAccordionCollapsed,
  setAquarelleAutoColorMenuOpen,
  type AutoColorAccordionId,
} from './aquarelleAutoColor';
import {
  activateAutoColorMode,
  autoColorDabDisabled,
  autoColorSprayDisabled,
  AutoColorPanel,
  DabBrushPanel,
  PhotoRevealPanel,
  PhotoSprayPanel,
} from './PhysicsPaintAutoColorPanels';

export function PhysicsPaintAutoColorMenu({
  disabled = false,
  photoSourceAvailable = true,
  photoRevealFollowOpacity = null,
  onManualColorChange,
}: {
  disabled?: boolean;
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
  // per render body, no writes here. The four passive void reads keep the
  // menu subscribed to the mode signals (summary cues re-render with them).
  void aquarelleAutoColorEnabled.value;
  void aquarellePhotoRevealEnabled.value;
  void aquarellePhotoSprayEnabled.value;
  void aquarelleDabBrushEnabled.value;
  const open = aquarelleAutoColorMenuOpen.value;
  const foreground = paintStore.foregroundColor.value;
  const collapsed = aquarelleAutoColorAccordionCollapsed.value;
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

  if (!open) return null;

  // 261229-srh: clicking the active mode's summary collapses it (the mode
  // stays active); clicking any other summary clears the collapse and
  // activates that accordion's colour mode.
  const onAccordionSummaryClick = (id: AutoColorAccordionId) => {
    if (id === activeAccordion) {
      setAquarelleAutoColorAccordionCollapsed(collapsed === id ? null : id);
      return;
    }
    setAquarelleAutoColorAccordionCollapsed(null);
    activateAutoColorMode(id);
  };

  return (
    <div ref={menuRef} class="physics-paint-auto-color-menu" role="menu" aria-label="Auto-color options">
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
                <AutoColorPanel
                  disabled={disabled}
                  photoSourceAvailable={photoSourceAvailable}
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
                <PhotoRevealPanel
                  disabled={disabled}
                  photoRevealFollowOpacity={photoRevealFollowOpacity}
                />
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
            disabled={autoColorSprayDisabled(disabled)}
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
                <PhotoSprayPanel
                  disabled={disabled}
                  photoRevealFollowOpacity={photoRevealFollowOpacity}
                />
              </div>
            </div>
          </div>
        </div>
        <div
          class="physics-paint-auto-color-accordion"
          data-accordion="dab"
          data-open={expandedAccordion === 'dab' ? 'true' : 'false'}
        >
          <button
            type="button"
            class="physics-paint-auto-color-accordion-summary"
            aria-expanded={expandedAccordion === 'dab'}
            disabled={autoColorDabDisabled(disabled)}
            onClick={() => onAccordionSummaryClick('dab')}
          >
            <span class="physics-paint-auto-color-accordion-heading">
              <Paintbrush size={14} color="#f472b6" aria-hidden="true" />
              <span class="physics-paint-auto-color-accordion-label">Dab brush</span>
            </span>
            <span class="physics-paint-auto-color-accordion-trailing">
              <ChevronDown size={12} class="physics-paint-auto-color-accordion-chevron" aria-hidden="true" />
            </span>
          </button>
          <div class="physics-paint-auto-color-accordion-panel">
            <div class="physics-paint-auto-color-accordion-body">
              <div class="physics-paint-auto-color-accordion-body-inner">
                <DabBrushPanel disabled={disabled} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
