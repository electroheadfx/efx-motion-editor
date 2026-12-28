// ============================================================
//  quick 261218-qrc — the canvas-toolbar Auto-color icon button + mini
//  dropdown.
//
//  Auto-color moved out of the right-sidebar Color tab into the canvas
//  action stack (between the Photo reference button and Dry). The trigger
//  is a true toggle coupled to the dropdown (quick 261219-p9u, artist ruling
//  2026-12-19): a click while closed turns Auto-color ON and opens the
//  options; a click while open closes the dropdown and turns Auto-color OFF —
//  both persist through `persistAquarelleAutoColor`. Any menu toggle or
//  selection persists and CLOSES the dropdown; the icon reads orange while
//  Auto-color is ON (`is-on`). The dropdown opens vertically centred on the
//  trigger, to the LEFT of the right-edge stack.
//
//  Open-state listener law (PhysicsPaintTextureMenu idiom): while open, a
//  capture-phase pointerdown outside the anchor (and not on the trigger)
//  closes the menu, and a capture-phase Escape closes it with
//  preventDefault/stopPropagation so the key never leaks into Studio
//  shortcuts. Listeners exist only while open (useEffect deps [open]).
//
//  quick 261227-qi8: the trigger also carries the photo-reveal mode cue —
//  `is-photo-reveal` (sky) and a reveal title while `aquarellePhotoRevealEnabled`
//  is ON; a click while reveal is ON turns Auto-color ON and clears the reveal
//  (setAquarelleAutoColorEnabled does the clearing).
//
//  quick 261228-fmr: the dropdown gains a Photo reveal toggle row directly
//  under the Auto-color checkbox row — checked while `aquarellePhotoRevealEnabled`
//  is ON; onChange calls `toggleAquarellePhotoReveal` (never persists, never
//  closes the menu). While reveal is ON the Auto-color checkbox, the grid px
//  row, the source row and the Re-sample stepper render disabled
//  (`disabled || reveal`) and the stored Auto-color state is preserved; the
//  reveal checkbox is disabled only by the button's own `disabled` prop.
//
//  quick 261228-jgk: the two rows are switch toggles — `role="switch"`,
//  `aria-checked`, track + knob reusing the Photo Reference dialog switch CSS
//  (`.physics-paint-photo-reference-switch` / `-switch-track` / `-switch-knob`
//  / `-switch-label`; self-contained, no CSS edit). Same behaviour as the fmr
//  rows: the Auto-color switch flips enabled, persists and closes the menu;
//  the Photo reveal switch calls `toggleAquarellePhotoReveal` (never persists,
//  never closes). The disabled law is unchanged — the Auto-color switch, grid
//  px row, source row and Re-sample stepper render `disabled || reveal`; the
//  reveal switch is disabled only by the button's own `disabled` prop.
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import { Palette } from 'lucide-preact';
import { SliderStepper } from '../../shared/SliderStepper';
import {
  AUTO_COLOR_GRID_PX_VALUES,
  AUTO_COLOR_RESAMPLE_PX_MAX,
  AUTO_COLOR_SOURCE_VALUES,
  aquarelleAutoColorEnabled,
  aquarelleAutoColorGridPx,
  aquarelleAutoColorMenuOpen,
  aquarelleAutoColorResamplePx,
  aquarelleAutoColorSource,
  aquarellePhotoRevealEnabled,
  persistAquarelleAutoColor,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorMenuOpen,
  setAquarelleAutoColorResamplePx,
  setAquarelleAutoColorSource,
  toggleAquarellePhotoReveal,
} from './aquarelleAutoColor';

export function PhysicsPaintAutoColorButton({
  disabled,
  photoSourceAvailable = true,
}: {
  disabled: boolean;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script (no photo placement) — the Photo source greys out and Canvas is
   *  the default. */
  photoSourceAvailable?: boolean;
}) {
  // Narrow signal reads (efx-preact-reactivity rule 5): one read per signal
  // per render body, no writes here.
  const enabled = aquarelleAutoColorEnabled.value;
  const reveal = aquarellePhotoRevealEnabled.value;
  const open = aquarelleAutoColorMenuOpen.value;
  const gridPx = aquarelleAutoColorGridPx.value;
  const source = aquarelleAutoColorSource.value;
  const resamplePx = aquarelleAutoColorResamplePx.value;
  const effectiveSource = photoSourceAvailable ? source : 'canvas';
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

  // quick 261219-p9u (artist ruling 2026-12-19): the trigger is a true toggle —
  // click 1 = ON + menu open, click 2 = menu closed + OFF; both persist.
  const onTriggerClick = () => {
    if (!open) {
      setAquarelleAutoColorMenuOpen(true);
      setAquarelleAutoColorEnabled(true);
      persistAquarelleAutoColor();
      return;
    }
    setAquarelleAutoColorMenuOpen(false);
    setAquarelleAutoColorEnabled(false);
    persistAquarelleAutoColor();
  };

  return (
    <div ref={menuRef} class="physics-paint-auto-color-anchor">
      <button
        type="button"
        class={`physics-paint-icon-button physics-paint-auto-color-button${enabled ? ' is-on' : ''}${reveal ? ' is-photo-reveal' : ''}`}
        data-auto-color-trigger="true"
        disabled={disabled}
        aria-label="Auto-color"
        title={
          reveal
            ? 'Photo reveal on — press R or turn Auto-color on to paint again'
            : enabled
              ? 'Turn off Auto-color and close options'
              : 'Turn on Auto-color and open options'
        }
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onTriggerClick}
      >
        <Palette size={16} aria-hidden="true" />
      </button>
      {open ? (
        <div class="physics-paint-auto-color-menu" role="menu" aria-label="Auto-color options">
          <button
            type="button"
            role="switch"
            aria-checked={enabled ? 'true' : 'false'}
            disabled={disabled || reveal}
            class={`physics-paint-photo-reference-switch physics-paint-auto-color-switch${enabled ? ' is-on' : ''}`}
            onClick={() => {
              const next = !enabled;
              setAquarelleAutoColorEnabled(next);
              persistAquarelleAutoColor();
              setAquarelleAutoColorMenuOpen(false);
            }}
          >
            <span class="physics-paint-photo-reference-switch-track" aria-hidden="true">
              <span class="physics-paint-photo-reference-switch-knob" />
            </span>
            <span class="physics-paint-photo-reference-switch-label">Auto-color</span>
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={reveal ? 'true' : 'false'}
            disabled={disabled}
            class={`physics-paint-photo-reference-switch physics-paint-auto-color-switch${reveal ? ' is-on' : ''}`}
            onClick={() => {
              toggleAquarellePhotoReveal();
            }}
          >
            <span class="physics-paint-photo-reference-switch-track" aria-hidden="true">
              <span class="physics-paint-photo-reference-switch-knob" />
            </span>
            <span class="physics-paint-photo-reference-switch-label">Photo reveal</span>
          </button>
          <div class="physics-paint-segmented-row" role="group" aria-label="Auto-color sample size">
            {AUTO_COLOR_GRID_PX_VALUES.map((value) => (
              <button
                type="button"
                key={value}
                class={`physics-paint-segmented-button${gridPx === value ? ' active' : ''}`}
                aria-pressed={gridPx === value}
                disabled={disabled || reveal}
                onClick={() => {
                  setAquarelleAutoColorGridPx(value);
                  persistAquarelleAutoColor();
                  setAquarelleAutoColorMenuOpen(false);
                }}
              >
                {value} px
              </button>
            ))}
          </div>
          <div class="physics-paint-segmented-row" role="group" aria-label="Auto-color sample source">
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
                  disabled={disabled || reveal || unavailable}
                  onClick={() => {
                    setAquarelleAutoColorSource(value);
                    persistAquarelleAutoColor();
                    setAquarelleAutoColorMenuOpen(false);
                  }}
                >
                  {value === 'canvas' ? 'Canvas' : 'Photo'}
                </button>
              );
            })}
          </div>
          <SliderStepper
            label="Re-sample"
            value={resamplePx}
            min={0}
            max={AUTO_COLOR_RESAMPLE_PX_MAX}
            step={1}
            precision={0}
            ariaLabel="Auto-color re-sample distance"
            disabled={disabled || reveal}
            onChange={(value) => setAquarelleAutoColorResamplePx(value)}
            onCommit={() => persistAquarelleAutoColor()}
          />
        </div>
      ) : null}
    </div>
  );
}
