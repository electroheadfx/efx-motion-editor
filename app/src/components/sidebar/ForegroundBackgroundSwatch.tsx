import {useCallback} from 'preact/hooks';
import {useSignal} from '@preact/signals';
import {Image, ImagePlus, SprayCan} from 'lucide-preact';
import {paintStore} from '../../stores/paintStore';
import {
  aquarelleAutoColorEnabled,
  aquarelleAutoColorSource,
  aquarellePhotoRevealEnabled,
  aquarellePhotoSprayEnabled,
} from '../physic-paint/view/aquarelleAutoColor';
import {MiniColorPickerPopover, type MiniColorPickerTarget} from './MiniColorPickerPopover';

/**
 * Photoshop-style foreground/background swatch (quick-261004-hwa).
 *
 * Two overlapping squares: back (background) offset down-right behind,
 * front (foreground) on top offset up-left. Front is the active picker target.
 * Session-only colors — no persistence, no second picker.
 *
 * 261210-fzs: clicking either square opens the mini color-picker callout
 * (MiniColorPickerPopover) anchored beside the swatch — a miniature of the
 * Color tab targeting that square. Picks apply LIVE; a box release selects
 * and closes. The background click no longer promotes to the foreground.
 *
 * 261228-fmr + 261229-orb: the foreground square doubles as the colour-source
 * thumb. `data-color-source` carries `manual | canvas | photo | reveal | spray`
 * (precedence reveal > spray > auto > manual, mirroring `aquarelleColorMode()`;
 * the source value `photo` → photo, anything else → canvas). Manual shows the
 * FG colour and the shipped title; the icon states paint a `#1f2937` chip with
 * one Lucide glyph — `Image` (#f59e0b) for both Auto-color sources (canvas and
 * photo), `ImagePlus` (#38bdf8) for Photo reveal, `SprayCan` (#a78bfa) for
 * Photo spray — and a mode-naming title. The background square, its title and
 * the mini picker mount are unchanged.
 */
export function ForegroundBackgroundSwatch({ onActiveColorChanged }: {
  /** Called with the new foreground hex after a foreground picker move so the engine's brush color can follow. */
  onActiveColorChanged?: (color: string) => void;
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
  const colorSource: 'manual' | 'canvas' | 'photo' | 'reveal' | 'spray' = photoReveal
    ? 'reveal'
    : photoSpray
      ? 'spray'
      : autoColorOn
        ? autoColorSource === 'photo'
          ? 'photo'
          : 'canvas'
        : 'manual';
  // 261210-fzs (D-fzs-05): which square owns the open mini picker (null = closed).
  const pickerTarget = useSignal<MiniColorPickerTarget | null>(null);

  // useCallback-stable so the popover's outside-click effect dep never re-fires.
  const closePicker = useCallback(() => {
    pickerTarget.value = null;
  }, [pickerTarget]);

  const handlePickerColor = useCallback((color: string) => {
    if (pickerTarget.peek() === 'fg') {
      // FG rides the Color-tab seam: swatch + engine brush color follow.
      paintStore.setForeground(color);
      onActiveColorChanged?.(color);
    } else if (pickerTarget.peek() === 'bg') {
      // D-fzs-04: a BG pick writes ONLY the back swatch — brush color,
      // settings.color, and the foreground square never move.
      paintStore.setBackground(color);
    }
  }, [pickerTarget, onActiveColorChanged]);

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
      {/* Foreground slot — on top, offset up-left; white border marks it as the active/picker target */}
      <button
        type="button"
        class="absolute"
        data-color-source={colorSource}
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
            ? 'Foreground color — click to open the mini color picker; press X to swap, D to reset'
            : colorSource === 'canvas'
              ? 'Auto-color (canvas) — click to open the mini color picker; pick a color to return to manual color'
              : colorSource === 'photo'
                ? 'Auto-color (photo) — click to open the mini color picker; pick a color to return to manual color'
                : colorSource === 'reveal'
                  ? 'Photo reveal — press R to return to paint'
                  : 'Photo spray — press R to return to paint'
        }
        onClick={() => {
          pickerTarget.value = 'fg';
        }}
      >
        {sourceIcon}
      </button>
      {/* 261210-fzs: one callout, re-seeded per target via the keyed remount. */}
      {pickerTarget.value !== null && (
        <MiniColorPickerPopover
          key={pickerTarget.value}
          target={pickerTarget.value}
          initialColor={pickerTarget.value === 'fg' ? fg : bg}
          onColorChange={handlePickerColor}
          onClose={closePicker}
        />
      )}
    </div>
  );
}
