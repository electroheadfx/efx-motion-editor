import type { ReadonlySignal } from '@preact/signals';
import type { PaintHistoryAvailability } from '../types/paintCore';
import {
  PhysicsPaintHistoryGroup,
  TopBarDryButton,
  TopBarRebakeButton,
} from './PhysicsPaintTopBar';

/**
 * 261130-gto: the canvas action stack — Re-render (Shift+R), Undo | Redo and
 * Flash-dry (F) as ONE vertical floating group at the canvas BOTTOM-LEFT,
 * wearing the zoom pill's glass chrome and hover-reveal
 * (physicsPaintStudio.css `.physics-paint-canvas-action-stack`).
 *
 * The quartet used to lead the top-bar settings cluster; the canvas owns its
 * chrome now. Every leaf is the shipped one — testids, aria-labels, titles,
 * shortcuts and the leaves' own wireframe gates ride along untouched. The
 * stack only adds the shared seat and the operation latch:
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
}

export function PhysicsPaintCanvasActionStack({
  disabled,
  busy,
  rebakeAvailable,
  onRebakeScript,
  historyAvailability,
  onUndo,
  onRedo,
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
      <TopBarDryButton disabled={gated} />
    </div>
  );
}
