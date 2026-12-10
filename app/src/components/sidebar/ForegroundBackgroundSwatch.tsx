import {useCallback} from 'preact/hooks';
import {useSignal} from '@preact/signals';
import {paintStore} from '../../stores/paintStore';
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
 */
export function ForegroundBackgroundSwatch({ onActiveColorChanged }: {
  /** Called with the new foreground hex after a foreground picker move so the engine's brush color can follow. */
  onActiveColorChanged?: (color: string) => void;
} = {}) {
  const fg = paintStore.foregroundColor.value;
  const bg = paintStore.backgroundColorSwatch.value;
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
        style={{
          ...squareBase,
          backgroundColor: fg,
          left: '0',
          top: '0',
          border: '2px solid #fff',
          zIndex: 2,
        }}
        title="Foreground color — click to open the mini color picker; press X to swap, D to reset"
        onClick={() => {
          pickerTarget.value = 'fg';
        }}
      />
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
