// ============================================================
//  61-17 (G-6) — the dependency-free vector session latches.
//
//  These signals and their exit actions are lifted out of
//  `vectorPathSession` so the two surface entry choke points
//  (`aquarelleStrokeSelection.setAquarelleSelectMode` and
//  `aquarelleColorPicker.setAquarellePickerLatched`) can release the
//  vector pen and an open path edit WITHOUT importing the session
//  module: the session already imports both, and a reverse import
//  would be an evaluation cycle over module-level signals (T-61-60).
//
//  This module imports ONLY the signals runtime, plus the TYPE-ONLY
//  payload shapes of the pending conversion (erased at compile, so
//  there is still no runtime module edge). It reads no document
//  store and never touches the Studio. `vectorPathSession` re-exports
//  every symbol here, so module identity and every shipped import
//  path are preserved unchanged.
//
//  Preact reactivity: compare-then-write on every writer
//  (`efx-preact-reactivity` rule 3); handlers read with `.peek()`,
//  never a render-body write.
// ============================================================
import { signal, type Signal } from '@preact/signals';
import type { AquarelleCurveMode, VectorAnchor } from '@efxlab/efx-watercolor/payload';

/** The vector pen latch — a HOST tool: latching it never changes `aquarelleActiveTool`. */
export const vectorPenActive = signal(false);

/** The stroke being path-edited, or null while no path edit is open (D-06, distinct from draw). */
export const pathEditMutationId = signal<string | null>(null);

/**
 * quick 261211-gp1: the entry-time conversion that has NOT been written yet.
 * `enterPaintedCurve` fits the painted stroke's samples and stores them here;
 * the overlay draws and edits this skeleton until the first real anchor
 * gesture commits the shipped conversion, which clears the latch. Non-null
 * only while `pathEditMutationId` names that stroke.
 */
export interface PendingPathEditAnchors {
  readonly anchors: readonly VectorAnchor[];
  readonly curveMode: AquarelleCurveMode;
}

/** The pending lazy conversion, or null while no unwritten entry waits (quick 261211-gp1). */
export const pendingPathEditAnchors = signal<PendingPathEditAnchors | null>(null);

/** Store the pending conversion; the identical value notifies zero effects. */
export function setPendingPathEditAnchors(next: PendingPathEditAnchors | null): void {
  writeIfChanged(pendingPathEditAnchors, next);
}

/**
 * 61-10: the open path edit's anchor selection — the ONE selection signal.
 * The overlay writes it through `selectAnchor`; the dialog plan (61-11) reads
 * it. Never a second copy.
 */
export const vectorAnchorSelection = signal<readonly number[]>([]);

/** Deduplicated, ascending selection; unknown indices are dropped. */
function normaliseAnchorSelection(indices: readonly number[]): readonly number[] {
  const kept = new Set<number>();
  for (const index of indices) {
    if (Number.isInteger(index) && index >= 0) kept.add(index);
  }
  return [...kept].sort((a, b) => a - b);
}

function sameAnchorSelection(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) return false;
  }
  return true;
}

/** Write the selection; an identical value notifies zero effects. */
export function setVectorAnchorSelection(indices: readonly number[]): void {
  const next = normaliseAnchorSelection(indices);
  if (sameAnchorSelection(vectorAnchorSelection.peek(), next)) return;
  vectorAnchorSelection.value = next;
}

/** Toggle one anchor in/out of the selection, keeping it ascending. */
export function toggleVectorAnchorSelection(index: number): void {
  if (!Number.isInteger(index) || index < 0) return;
  const current = vectorAnchorSelection.peek();
  const next = current.includes(index)
    ? current.filter((value) => value !== index)
    : [...current, index].sort((a, b) => a - b);
  if (sameAnchorSelection(current, next)) return;
  vectorAnchorSelection.value = next;
}

/** Drop the selection; an already-empty selection notifies nothing. */
export function clearVectorAnchorSelection(): void {
  if (vectorAnchorSelection.peek().length === 0) return;
  vectorAnchorSelection.value = [];
}

/** Compare-then-write: an identical value notifies zero effects (idempotent setters). */
export function writeIfChanged<T>(target: Signal<T>, next: T): boolean {
  if (target.peek() === next) return false;
  target.value = next;
  return true;
}

/** Release the vector pen. Arms nothing and leaves the paint tool and the draft alone. */
export function exitVectorPen(): void {
  writeIfChanged(vectorPenActive, false);
}

/**
 * 62-UAT: the ONE painted-curve entrance slot. The double-click adapter lives
 * in a canvas leaf that cannot reach the Studio's durable-base arm, so the
 * Studio registers its `enterPaintedCurve` action here. A null slot fails
 * closed — the leaf never arms, fits or opens anything by itself.
 */
let paintedCurveEntrance: ((ids: readonly number[]) => boolean | Promise<boolean>) | null = null;

/** Register the ONE painted entrance, or clear it with null. */
export function registerPaintedCurveEntrance(
  entrance: ((ids: readonly number[]) => boolean | Promise<boolean>) | null,
): void {
  paintedCurveEntrance = entrance;
}

/** True while a host has registered the painted entrance. */
export function hasPaintedCurveEntrance(): boolean {
  return paintedCurveEntrance !== null;
}

/**
 * Fire the registered entrance. Returns false when no host is mounted, so the
 * caller can fail closed before it writes any selection. The entrance's own
 * contract publishes refusals; a rejected promise is logged, never left as an
 * unhandled rejection.
 */
export function requestPaintedCurveEntrance(ids: readonly number[]): boolean {
  if (paintedCurveEntrance === null) return false;
  void Promise.resolve(paintedCurveEntrance(ids)).catch((error: unknown) => {
    console.error('[vectorPathLatches] painted curve entrance failed:', error);
  });
  return true;
}

/**
 * Close path edit. Re-arms nothing and drops the anchor selection and any
 * pending lazy conversion with the edit — an open then close writes nothing
 * (quick 261211-gp1). Compare-then-write: a repeated call notifies nobody.
 */
export function exitPathEdit(): void {
  writeIfChanged(pathEditMutationId, null);
  clearVectorAnchorSelection();
  writeIfChanged(pendingPathEditAnchors, null);
}
