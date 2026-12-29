// ============================================================
//  261210-fzs — the FG/BG swatch mini color-picker callout.
//
//  A miniature of the Color tab (D-fzs-02): a 160x110 HSV canvas
//  with a saturation/value cursor, a hue strip, and a corner X.
//  No hex input, no palette grid, no persistence — the only seam
//  out is onColorChange, called LIVE on every drag move.
//
//  Close semantics (D-fzs-03): releasing the pointer on the box
//  IS the selection and closes the callout; a hue release never
//  closes; an outside capture-phase pointerdown and the X close
//  it. Colors apply continuously while dragging, so every close
//  path keeps the applied color.
//
//  Signal discipline (D-fzs-05): the HSV draft is a useSignal.
//  useSignal keeps its FIRST value, so the host's target-keyed
//  `key` remount is what re-seeds the values across squares. The
//  outside listener is mounted only while this callout is.
//
//  261229-srh: the picker surface (HSV box + hue strip) is shared
//  as `MiniColorPickerBody` — the popover and the Auto-color Color
//  accordion (PhysicsPaintAutoColorButton) both render it. The
//  accordion passes no onBoxRelease; the popover passes onClose.
// ============================================================

import { useEffect, useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { X } from 'lucide-preact';
import { hexToRgba, hsvToRgb, rgbaToHex, rgbToHsv } from '../../lib/colorUtils';

export type MiniColorPickerTarget = 'fg' | 'bg';

function hsvFromHex(hex: string): { h: number; s: number; v: number } {
  const { r, g, b } = hexToRgba(hex);
  return rgbToHsv(r, g, b);
}

/**
 * 261229-srh — the shared picker surface: the 160x110 HSV box with its
 * saturation/value cursor and the hue strip. It owns the first-value-only
 * HSV draft and emits live `#rrggbb` colors through onColorChange. A box
 * release calls `onBoxRelease?.()` (the popover closes there; the Color
 * accordion passes nothing); a hue release never closes.
 */
export function MiniColorPickerBody({ initialColor, onColorChange, onBoxRelease }: {
  initialColor: string;
  onColorChange: (color: string) => void;
  onBoxRelease?: () => void;
}) {
  // First-value-only on purpose: the host remounts via `key` on target change
  // (the popover); the Color accordion remounts on accordion identity.
  const hsv = useSignal(hsvFromHex(initialColor));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  // The Color-tab drag pattern: booleans guard the move handler, capture
  // keeps the gesture alive outside the surface (T-261210-FZS-01).
  const draggingBox = useRef(false);
  const draggingHue = useRef(false);

  const rgb = hsvToRgb(hsv.value.h, hsv.value.s, hsv.value.v);
  const currentHex = rgbaToHex(rgb.r, rgb.g, rgb.b);

  // Same drawing law as RightPanelColorTab: hue fill, white horizontal
  // saturation ram, black vertical value ram. Only the hue redraws it.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const hueRgb = hsvToRgb(hsv.value.h, 1, 1);
    context.fillStyle = `rgb(${hueRgb.r}, ${hueRgb.g}, ${hueRgb.b})`;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const white = context.createLinearGradient(0, 0, canvas.width, 0);
    white.addColorStop(0, 'rgba(255,255,255,1)');
    white.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = white;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const black = context.createLinearGradient(0, 0, 0, canvas.height);
    black.addColorStop(0, 'rgba(0,0,0,0)');
    black.addColorStop(1, 'rgba(0,0,0,1)');
    context.fillStyle = black;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }, [hsv.value.h]);

  // The ONE emit law: box and hue drags both land here, live, per move.
  const emitHsv = (h: number, s: number, v: number) => {
    const nextRgb = hsvToRgb(h, s, v);
    hsv.value = { h, s, v };
    onColorChange(rgbaToHex(nextRgb.r, nextRgb.g, nextRgb.b));
  };

  const applyBoxPointer = (event: PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const s = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const v = 1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    emitHsv(hsv.value.h, s, v);
  };

  const applyHuePointer = (event: PointerEvent) => {
    const slider = hueRef.current;
    if (!slider) return;
    const rect = slider.getBoundingClientRect();
    const h = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    emitHsv(h, hsv.value.s, hsv.value.v);
  };

  return (
    <>
      <div class="physics-paint-mini-color-box-wrap">
        <canvas
          ref={canvasRef}
          width={160}
          height={110}
          class="physics-paint-mini-color-box"
          onPointerDown={(event) => {
            draggingBox.current = true;
            (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
            applyBoxPointer(event as unknown as PointerEvent);
          }}
          onPointerMove={(event) => draggingBox.current && applyBoxPointer(event as unknown as PointerEvent)}
          onPointerUp={() => {
            if (!draggingBox.current) return;
            draggingBox.current = false;
            // The release IS the selection: live writes already landed, so
            // closing here keeps the picked color (D-fzs-03).
            onBoxRelease?.();
          }}
        />
        <span
          class="physics-paint-color-cursor"
          style={{ left: `${hsv.value.s * 100}%`, top: `${(1 - hsv.value.v) * 100}%`, backgroundColor: currentHex }}
        />
      </div>
      <div
        ref={hueRef}
        class="physics-paint-hue-strip"
        aria-label="Hue"
        onPointerDown={(event) => {
          draggingHue.current = true;
          (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
          applyHuePointer(event as unknown as PointerEvent);
        }}
        onPointerMove={(event) => draggingHue.current && applyHuePointer(event as unknown as PointerEvent)}
        onPointerUp={() => {
          if (!draggingHue.current) return;
          draggingHue.current = false;
          // A hue release NEVER closes — the user may still pick on the box.
        }}
      >
        <span class="physics-paint-hue-cursor" style={{ left: `${hsv.value.h * 100}%` }} />
      </div>
    </>
  );
}

export function MiniColorPickerPopover({ target, initialColor, onColorChange, onClose }: {
  target: MiniColorPickerTarget;
  initialColor: string;
  onColorChange: (color: string) => void;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  // Outside-click dismissal: mounted only while this callout is (the host
  // renders it conditionally). The swatch host is exempt — it owns its own
  // target switch, which must not race this close (D-fzs-05).
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const hit = event.target as Node | null;
      if (hit && rootRef.current?.contains(hit)) return;
      if (hit instanceof Element && hit.closest('[data-fg-bg-swatch-host]')) return;
      onClose();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [onClose]);

  return (
    <div
      ref={rootRef}
      class="physics-paint-mini-color-popover"
      role="dialog"
      aria-label={target === 'fg' ? 'Foreground color picker' : 'Background color picker'}
      data-testid="fg-bg-mini-picker"
    >
      <button
        type="button"
        class="physics-paint-mini-color-close"
        title="Close"
        aria-label="Close"
        onClick={onClose}
      >
        <X size={12} aria-hidden="true" />
      </button>
      <MiniColorPickerBody initialColor={initialColor} onColorChange={onColorChange} onBoxRelease={onClose} />
    </div>
  );
}
