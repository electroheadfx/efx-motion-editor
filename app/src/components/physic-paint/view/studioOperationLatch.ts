// ============================================================
//  261130-gto Task 3 — the ONE operation-in-flight latch.
//
//  While a script apply, path-edit re-bake, undo/redo replay,
//  script edit, capture settlement or wireframe settle is in
//  flight, the four canvas actions (Re-render / Undo / Redo /
//  Flash-dry) disable with a busy cursor and refuse programmatic
//  re-entry (menu Cmd+Z, Shift+R, F). Re-enable only at the
//  operation's terminal.
//
//  The latch derives from the EXISTING gates only — no timers, no
//  new booleans of state:
//    - input.applying          (rotoScript.applying)
//    - input.capturesInFlight  (aquarelleCapturesInFlightRef, a
//                               plain Set ref — truth stays there)
//    - pathEditRebakeActive    (vectorPathSession signal)
//    - wireframeSettleInFlight (scriptStrokeEdition signal)
//    - isAquarelleScriptEditInFlight() (plain boolean, woken by
//      its revision signal — the shipped reactive-edge idiom)
//
//  Preact reactivity (efx-preact-reactivity): plain refs stay
//  truth; revision signals are reactive edges only. The Studio
//  wraps isStudioOperationInFlight in one useComputed; the stack
//  reads busy.value in its own render body.
// ============================================================

import { signal } from '@preact/signals';
import {
  aquarelleScriptEditInFlightRevision,
  isAquarelleScriptEditInFlight,
} from './aquarelleStrokeSelection';
import { wireframeSettleInFlight } from './scriptStrokeEdition';
import { pathEditRebakeActive } from './vectorPathSession';

/**
 * Bumped on every capture Set transition. The Set itself is a plain
 * ref (capture promises are not reactive state), so the latch needs
 * this one edge to re-evaluate while a capture drains.
 */
export const captureInFlightRevision = signal(0);

export function notifyCaptureInFlightChanged(): void {
  captureInFlightRevision.value += 1;
}

export interface StudioOperationInFlightInput {
  /** rotoScript.applying — a script apply is draining. */
  applying: boolean;
  /** aquarelleCapturesInFlightRef.current.size > 0 — a capture is settling. */
  capturesInFlight: boolean;
}

/**
 * True while ANY Studio operation is in flight. Reads the revision
 * edges first (so a wrapping computed subscribes to the plain-boolean
 * transitions), then ORs the gate values.
 */
export function isStudioOperationInFlight(input: StudioOperationInFlightInput): boolean {
  void aquarelleScriptEditInFlightRevision.value;
  void captureInFlightRevision.value;
  return (
    input.applying
    || input.capturesInFlight
    || pathEditRebakeActive.value
    || wireframeSettleInFlight.value
    || isAquarelleScriptEditInFlight()
  );
}
