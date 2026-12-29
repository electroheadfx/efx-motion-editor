// ============================================================
//  quick 261218-qrc — the canvas-toolbar Auto-color icon button + mini
//  dropdown.
//
//  Auto-color moved out of the right-sidebar Color tab into the canvas
//  action stack (between the Photo reference button and Dry). The trigger
//  only opens/closes the dropdown (artist fix 2026-12-28): it never changes
//  the paint colour mode — a click while on Photo reveal keeps the reveal,
//  and a click while Auto-color is ON keeps it ON. The mode is chosen from
//  the two tabs or bare R; the icon reads orange while Auto-color is ON
//  (`is-on`). The dropdown opens vertically centred on the trigger, to the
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
//  no longer turns Auto-color ON / clears the reveal (the Auto color tab and
//  bare R do).
//
//  quick 261228-qv5 + 261229-orb: the dropdown is a tab strip (Auto color |
//  Photo reveal | Photo spray) using the sidebar tab idiom scoped to the
//  260 px menu — one role=tablist row of role=tab buttons (aria-selected,
//  .active), one rendered role=tabpanel body per tab. 261229-orb: each tab
//  leads with its 14 px aria-hidden mode icon (Image #f59e0b / ImagePlus
//  #38bdf8 / SprayCan #a78bfa). Selecting a tab activates its mode:
//  Auto color -> `setAquarelleAutoColorEnabled(true)` + `persistAquarelleAutoColor()`;
//  Photo reveal -> `setAquarellePhotoRevealEnabled(true)` only (session-only,
//  never persists, the stored Auto-color state untouched). The menu stays open
//  on a tab switch; the active tab mirrors `aquarellePhotoRevealEnabled`. Each
//  tab renders only its settings: Auto color -> 2/4/16 px sizes, Canvas/Photo
//  source, Re-sample stepper (gated only by the component `disabled` / source
//  unavailable); Photo reveal -> the Photo opacity override SliderStepper
//  (`aquarellePhotoRevealOpacity`, shows the Studio's photoRevealFollowOpacity
//  while following) + the Default reset (returns to follow, persists).
//
//  261229-m9x: the tablist has THREE tabs — "Photo spray" appended after
//  "Photo reveal". Selecting it arms the session-only Photo spray mode
//  (`setAquarellePhotoSprayEnabled(true)` — clears reveal, turns Auto-color
//  OFF + persists once when it was ON, never persists spray itself). The tab
//  is natively disabled without availability (`aquarellePhotoTipsAvailable`),
//  on the lift tool, or when the selected tip is null / a non-surface
//  response. Its panel carries the five Photo tips SliderSteppers (Dabs
//  2..8, Spread / Size jitter / Rotation jitter / Opacity jitter 0..100 %,
//  no persist in onChange). The trigger reads `is-photo-spray` + a spray
//  title while spray is ON (reveal still wins the cue and the panel).
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import { Image, ImagePlus, Palette, SprayCan } from 'lucide-preact';
import { isSurfaceBristleResponseId, PHOTO_TIPS_COUNT_MAX, PHOTO_TIPS_COUNT_MIN } from '@efxlab/efx-watercolor';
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
  aquarellePhotoRevealOpacity,
  aquarellePhotoSprayEnabled,
  persistAquarelleAutoColor,
  setAquarelleAutoColorEnabled,
  setAquarelleAutoColorGridPx,
  setAquarelleAutoColorMenuOpen,
  setAquarelleAutoColorResamplePx,
  setAquarelleAutoColorSource,
  setAquarellePhotoRevealEnabled,
  setAquarellePhotoRevealOpacity,
  setAquarellePhotoSprayEnabled,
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
  const effectiveSource = photoSourceAvailable ? source : 'canvas';
  // 261229-m9x: reveal keeps precedence over spray for the trigger cue and
  // the rendered panel (the mode-switch flip law: reveal never changes the
  // stored Auto-color state, and spray never paints while reveal owns the cue).
  const sprayMode = !reveal && spray;
  const sprayTabDisabled =
    disabled ||
    !sprayAvailable ||
    activeTool === 'lift' ||
    selectedTipId === null ||
    !isSurfaceBristleResponseId(selectedTipId);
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
          <div
            class="physics-paint-options-tabs physics-paint-auto-color-tabs"
            role="tablist"
            aria-label="Auto-color mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!reveal && !sprayMode}
              class={`physics-paint-options-tab physics-paint-auto-color-tab${!reveal && !sprayMode ? ' active' : ''}`}
              disabled={disabled}
              onClick={() => {
                setAquarelleAutoColorEnabled(true);
                persistAquarelleAutoColor();
              }}
            >
              <Image size={14} color="#f59e0b" aria-hidden="true" />
              Auto color
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={reveal}
              class={`physics-paint-options-tab physics-paint-auto-color-tab${reveal ? ' active' : ''}`}
              disabled={disabled}
              onClick={() => setAquarellePhotoRevealEnabled(true)}
            >
              <ImagePlus size={14} color="#38bdf8" aria-hidden="true" />
              Photo reveal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sprayMode}
              class={`physics-paint-options-tab physics-paint-auto-color-tab${sprayMode ? ' active' : ''}`}
              disabled={sprayTabDisabled}
              onClick={() => setAquarellePhotoSprayEnabled(true)}
            >
              <SprayCan size={14} color="#a78bfa" aria-hidden="true" />
              Photo spray
            </button>
          </div>
          {reveal ? (
            <div
              class="physics-paint-auto-color-tab-panel"
              role="tabpanel"
              aria-label="Photo reveal options"
            >
              <SliderStepper
                label="Photo opacity"
                value={photoRevealOpacity ?? photoRevealFollowOpacity ?? 0}
                min={0}
                max={100}
                step={1}
                precision={0}
                ariaLabel="Photo reveal opacity override"
                disabled={disabled}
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
          ) : sprayMode ? (
            <div
              class="physics-paint-auto-color-tab-panel"
              role="tabpanel"
              aria-label="Photo spray options"
            >
              <SliderStepper
                label="Dabs"
                value={photoTips.count}
                min={PHOTO_TIPS_COUNT_MIN}
                max={PHOTO_TIPS_COUNT_MAX}
                step={1}
                precision={0}
                ariaLabel="Photo spray dabs"
                disabled={disabled || sprayTabDisabled}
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
                disabled={disabled || sprayTabDisabled}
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
                disabled={disabled || sprayTabDisabled}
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
                disabled={disabled || sprayTabDisabled}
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
                disabled={disabled || sprayTabDisabled}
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
          ) : (
            <div
              class="physics-paint-auto-color-tab-panel"
              role="tabpanel"
              aria-label="Auto color options"
            >
              <div class="physics-paint-segmented-row" role="group" aria-label="Auto-color sample size">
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
                      disabled={disabled || unavailable}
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
                disabled={disabled}
                onChange={(value) => setAquarelleAutoColorResamplePx(value)}
                onCommit={() => persistAquarelleAutoColor()}
              />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
