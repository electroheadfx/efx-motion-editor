import type { ReadonlySignal } from '@preact/signals';
import { AudioWaveform, Camera } from 'lucide-preact';
import type { PaintHistoryAvailability } from '../types/paintCore';
import { PhysicsPaintAutoColorButton } from './PhysicsPaintAutoColorButton';
import {
  PhysicsPaintHistoryGroup,
  TopBarDryButton,
  TopBarRebakeButton,
} from './PhysicsPaintTopBar';

/**
 * 261130-gto: the canvas action stack — Re-render (Shift+R), Undo | Redo and
 * Flash-dry (F) as ONE vertical floating group at the canvas RIGHT-MIDDLE
 * (quick 261218-qrc moved it off the bottom-left), wearing the zoom pill's
 * glass chrome and hover-reveal (physicsPaintStudio.css
 * `.physics-paint-canvas-action-stack`).
 *
 * quick 261218-qrc: the stack also seats the Photo reference button (camera,
 * third child — after the history group) and the Auto-color mini dropdown
 * (before Dry), so the canvas owns every editing action. The camera button
 * replaced the retired track-strip camera; the Auto-color controls left the
 * right-sidebar Color tab.
 *
 * quick 261218-vgz UAT round 6: the Document sound button (AudioWaveform,
 * fourth child — right under Photo reference) replaced the timeline strip's
 * launcher; it toggles the Document sound modal.
 *
 * The quartet used to lead the top-bar settings cluster; the canvas owns its
 * chrome now. Every leaf is the shipped one — testids, aria-labels, titles and
 * shortcuts ride along untouched. The stack only adds the shared seat and the
 * operation latch:
 *
 *   - `disabled` mirrors the Studio lock (the top bar's retired contract).
 *   - `busy` is the optional operation latch (studioOperationLatch.ts) —
 *     while an operation is in flight the quartet is disabled and the
 *     container stamps `data-busy` for the progress cursor.
 *
 * Narrow reads live here (one signal read in this leaf's render body); the
 * Studio passes the computed by identity. No effects, no signal writes.
 */
export interface PhysicsPaintCanvasActionStackProps {
  disabled: boolean;
  /** The operation-in-flight latch — absent means "never busy". */
  busy?: ReadonlySignal<boolean>;
  rebakeAvailable: ReadonlySignal<boolean>;
  onRebakeScript: () => void;
  historyAvailability: ReadonlySignal<PaintHistoryAvailability>;
  onUndo: () => void;
  onRedo: () => void;
  /** quick 261218-qrc: the Photo reference button — tinted when the track
   *  carries a reference source; the opener flips the reference dialog. */
  hasReference?: boolean;
  /** The reference dialog is open — orange icon, click closes it (toggle). */
  referenceOpen?: boolean;
  onOpenReference?: () => void;
  /** quick 261218-vgz UAT round 6: the Document sound button (moved from the
   *  timeline strip) — tinted when the document carries a sound clip; the
   *  opener toggles the Document sound modal. */
  hasSound?: boolean;
  /** The Document sound modal is open — orange icon, click closes it (toggle). */
  soundOpen?: boolean;
  onOpenSound?: () => void;
  /** quick 261218-vgz UAT round 7: false when the current key carries no photo
   *  script — the Auto-color menu greys its Photo source to Canvas default. */
  photoSourceAvailable?: boolean;
  /** quick 261228-qv5 — the compositing opacity percent shown by the Auto-color
   *  Photo opacity row while following, resolved by the Studio. */
  photoRevealFollowOpacity?: number | null;
  /** 261229-srh — the Auto-color Color accordion's manual-colour seam: live
   *  picks route through the Studio wrapper (deactivate Auto-color + set color). */
  onManualColorChange?: (color: string) => void;
}

export function PhysicsPaintCanvasActionStack({
  disabled,
  busy,
  rebakeAvailable,
  onRebakeScript,
  historyAvailability,
  onUndo,
  onRedo,
  hasReference,
  referenceOpen,
  onOpenReference,
  hasSound,
  soundOpen,
  onOpenSound,
  photoSourceAvailable,
  photoRevealFollowOpacity,
  onManualColorChange,
}: PhysicsPaintCanvasActionStackProps) {
  const busyNow = busy?.value === true;
  const gated = disabled || busyNow;
  return (
    <div
      class="physics-paint-canvas-action-stack"
      data-testid="physics-topbar-actions"
      role="group"
      aria-label="Canvas actions"
      data-busy={busyNow ? 'true' : undefined}
    >
      <TopBarRebakeButton
        disabled={gated}
        rebakeAvailable={rebakeAvailable}
        onRebakeScript={onRebakeScript}
      />
      <PhysicsPaintHistoryGroup
        historyAvailability={historyAvailability}
        disabled={gated}
        onUndo={onUndo}
        onRedo={onRedo}
      />
      <button
        type="button"
        class={`physics-paint-icon-button physics-paint-canvas-photo-reference-button${hasReference ? ' has-reference' : ''}${referenceOpen ? ' is-open' : ''}`}
        disabled={gated}
        aria-label="Photo reference settings"
        title="Photo reference settings"
        aria-pressed={referenceOpen === true}
        onClick={() => onOpenReference?.()}
      >
        <Camera size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        class={`physics-paint-icon-button physics-paint-canvas-sound-button${hasSound ? ' has-sound' : ''}${soundOpen ? ' is-open' : ''}`}
        disabled={gated}
        aria-label="Document sound"
        title="Document sound"
        aria-pressed={soundOpen === true}
        onClick={() => onOpenSound?.()}
      >
        <AudioWaveform size={16} aria-hidden="true" />
      </button>
      <PhysicsPaintAutoColorButton disabled={gated} photoSourceAvailable={photoSourceAvailable} photoRevealFollowOpacity={photoRevealFollowOpacity} onManualColorChange={onManualColorChange} />
      <TopBarDryButton disabled={gated} />
    </div>
  );
}
