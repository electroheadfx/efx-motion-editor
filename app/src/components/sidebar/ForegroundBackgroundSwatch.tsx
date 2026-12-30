import {useCallback} from 'preact/hooks';
import {useSignal} from '@preact/signals';
import {Image, ImagePlus, Paintbrush, SprayCan} from 'lucide-preact';
import {paintStore} from '../../stores/paintStore';
import {
  aquarelleAutoColorEnabled,
  aquarelleAutoColorMenuOpen,
  aquarelleAutoColorSource,
  aquarelleDabBrushEnabled,
  aquarellePhotoRevealEnabled,
  aquarellePhotoSprayEnabled,
  setAquarelleAutoColorMenuOpen,
} from '../physic-paint/view/aquarelleAutoColor';
import {MiniColorPickerPopover} from './MiniColorPickerPopover';
import {PhysicsPaintAutoColorMenu} from '../physic-paint/view/PhysicsPaintAutoColorMenu';

/**
 * Photoshop-style foreground/background swatch (quick-261004-hwa).
 *
 * Two overlapping squares: back (background) offset down-right behind,
 * front (foreground) on top offset up-left. Session-only colors — no
 * persistence.
 *
 * 261210-fzs: clicking the background square opens the mini color-picker
 * callout (MiniColorPickerPopover) anchored beside the swatch. Picks apply
 * LIVE; a box release selects and closes.
 *
 * 261228-fmr + 261229-orb: the foreground square doubles as the colour-source
 * thumb. `data-color-source` carries `manual | canvas | photo | reveal | spray`
 * (precedence reveal > spray > auto > manual, mirroring `aquarelleColorMode()`;
 * the source value `photo` → photo, anything else → canvas). Manual shows the
 * FG colour and the shipped title; the icon states paint a `#1f2937` chip with
 * one Lucide glyph — `Image` (#f59e0b) for both Auto-color sources (canvas and
 * photo), `ImagePlus` (#38bdf8) for Photo reveal, `SprayCan` (#a78bfa) for
 * Photo spray — and a mode-naming title. quick 261230-jsj: `dab` joins the
 * set (`Paintbrush` #f472b6) between spray and auto in precedence: reveal >
 * spray > dab > auto.
 *
 * 261230-7c0: the foreground square is the Auto-color menu trigger — it
 * toggles `aquarelleAutoColorMenuOpen` (`data-auto-color-trigger`,
 * `aria-haspopup="menu"`, `aria-expanded`) and never opens the mini picker;
 * the host mounts `PhysicsPaintAutoColorMenu` beside the swatch. The
 * background square, its title and the mini picker mount are unchanged.
 */
export function ForegroundBackgroundSwatch({
  onManualColorChange,
  photoSourceAvailable = true,
  photoRevealFollowOpacity = null,
  disabled = false,
}: {
  /** 261229-srh — the Color accordion manual-colour seam: every live pick
   *  routes through the Studio wrapper (deactivate Auto-color + set color). */
  onManualColorChange?: (color: string) => void;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script (no photo placement) — the Photo source greys out and Canvas is
   *  the default. */
  photoSourceAvailable?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Photo
   *  opacity row while following, resolved by the Studio, null when nothing
   *  resolves. */
  photoRevealFollowOpacity?: number | null;
  /** 261230-7c0 — native disabled gate from the tools rail (rail disabled or
   *  an operation in flight). */
  disabled?: boolean;
} = {}) {
  const fg = paintStore.foregroundColor.value;
  const bg = paintStore.backgroundColorSwatch.value;
  // 261228-fmr + 261229-orb: narrow signal reads (efx-preact-reactivity rule
  // 5) — the colour-source thumb follows the Auto-color, reveal and spray
  // signals.
  const autoColorOn = aquarelleAutoColorEnabled.value;
  const autoColorSource = aquarelleAutoColorSource.value;
  const photoReveal = aquarellePhotoRevealEnabled.value;
  const photoSpray = aquarellePhotoSprayEnabled.value;
  const dabBrush = aquarelleDabBrushEnabled.value;
  const menuOpen = aquarelleAutoColorMenuOpen.value;
  const colorSource: 'manual' | 'canvas' | 'photo' | 'reveal' | 'spray' | 'dab' = photoReveal
    ? 'reveal'
    : photoSpray
      ? 'spray'
      : dabBrush
        ? 'dab'
        : autoColorOn
          ? autoColorSource === 'photo'
            ? 'photo'
            : 'canvas'
          : 'manual';
  // 261210-fzs (D-fzs-05): which square owns the open mini picker (null = closed).
  const pickerTarget = useSignal<'bg' | null>(null);

  // useCallback-stable so the popover's outside-click effect dep never re-fires.
  const closePicker = useCallback(() => {
    pickerTarget.value = null;
  }, [pickerTarget]);

  const handlePickerColor = useCallback((color: string) => {
    // D-fzs-04: a BG pick writes ONLY the back swatch — brush color,
    // settings.color, and the foreground square never move.
    paintStore.setBackground(color);
  }, []);

  const squareBase: Record<string, string> = {
    width: '24px',
    height: '24px',
    padding: '0',
    borderRadius: '3px',
    cursor: 'pointer',
  };

  // 261228-fmr + 261229-orb: the colour-source glyph — one Lucide icon in the
  // icon states (Image for both Auto-color sources, ImagePlus for reveal,
  // SprayCan for spray), nothing in manual (the FG colour square itself is the
  // readout).
  const sourceIcon =
    colorSource === 'canvas' || colorSource === 'photo'
      ? <Image size={16} color="#f59e0b" aria-hidden="true" />
      : colorSource === 'reveal'
        ? <ImagePlus size={16} color="#38bdf8" aria-hidden="true" />
        : colorSource === 'spray'
          ? <SprayCan size={16} color="#a78bfa" aria-hidden="true" />
          : colorSource === 'dab'
            ? <Paintbrush size={16} color="#f472b6" aria-hidden="true" />
            : null;

  return (
    <div
      class="relative shrink-0"
      style={{width: '34px', height: '34px'}}
      data-fg-bg-swatch-host
    >
      {/* Background slot — behind, offset down-right so it peeks out at the corner */}
      <button
        type="button"
        class="absolute"
        style={{
          ...squareBase,
          backgroundColor: bg,
          right: '0',
          bottom: '0',
          border: '1px solid #aaa',
          zIndex: 1,
        }}
        title="Background color — click to open the mini color picker; press X to swap, D to reset"
        onClick={() => {
          pickerTarget.value = 'bg';
        }}
      />
      {/* Foreground slot — on top, offset up-left; white border marks it as the
          colour-source thumb and the Auto-color menu trigger */}
      <button
        type="button"
        class="absolute"
        data-color-source={colorSource}
        data-auto-color-trigger="true"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        disabled={disabled}
        style={{
          ...squareBase,
          ...(colorSource === 'manual'
            ? { backgroundColor: fg }
            : {
                backgroundColor: '#1f2937',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }),
          left: '0',
          top: '0',
          border: '2px solid #fff',
          zIndex: 2,
        }}
        title={
          colorSource === 'manual'
            ? 'Foreground color — click to open the Auto-color menu; press X to swap, D to reset'
            : colorSource === 'canvas'
              ? 'Auto-color (canvas) — click to open the Auto-color menu'
              : colorSource === 'photo'
                ? 'Auto-color (photo) — click to open the Auto-color menu'
                : colorSource === 'reveal'
                  ? 'Photo reveal — press R to return to paint'
                  : colorSource === 'dab'
                    ? 'Dab brush — press R to return to paint'
                    : 'Photo spray — press R to return to paint'
        }
        onClick={() => {
          setAquarelleAutoColorMenuOpen(!menuOpen);
        }}
      >
        {sourceIcon}
      </button>
      {/* 261210-fzs: one callout for the background square. */}
      {pickerTarget.value !== null && (
        <MiniColorPickerPopover
          key={pickerTarget.value}
          target={pickerTarget.value}
          initialColor={bg}
          onColorChange={handlePickerColor}
          onClose={closePicker}
        />
      )}
      {/* 261230-7c0: the five-accordion Auto-color menu mounts beside the swatch. */}
      <PhysicsPaintAutoColorMenu
        disabled={disabled}
        photoSourceAvailable={photoSourceAvailable}
        photoRevealFollowOpacity={photoRevealFollowOpacity}
        onManualColorChange={onManualColorChange}
      />
    </div>
  );
}
