// ============================================================
//  v2.2.0 vector-rebake-flush-race — the flush gate leaf.
//
//  The Studio's ONE flush seam (flushAquarellePixels) is shared by
//  the Studio close, save/export, the requested flush and the raster
//  path. A vector path edit re-bakes through
//  runAquarelleScriptRebake, and the apply's ONLY pixel write is the
//  publish that ENDS applyAquarelleTimeline. A flush that captures
//  before that publish lands stores the PRE-edit image under the
//  POST-edit script — the artist's empty slot after reopen (the
//  close then destroys the realm mid-apply).
//
//  This leaf waits the shared script-edit latch on its reactive
//  edge, bounded by the same budget as the close script-snapshot
//  save, and reports whether it settled. No Studio import: the
//  leaf is unit-testable without mounting the Studio.
// ============================================================

import { effect } from '@preact/signals';
import {
  aquarelleScriptEditInFlightRevision,
  isAquarelleScriptEditInFlight,
} from './aquarelleStrokeSelection';

/**
 * The pixel publish gets the SAME bound as the close script-snapshot save
 * (quick-261023-l35, STUDIO_SCRIPT_SNAPSHOT_CLOSE_BUDGET_MS): the two close
 * gates agree, and a hung re-bake can never hold the close open forever.
 */
export const AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS = 2000;

/**
 * The bounded, single-line capsule refusal a timed-out wait publishes before
 * it throws. It names the state and points at the remedy (Re-render for the
 * stale cached pixels); it is a capsule message, never a standing banner.
 */
export const AQUARELLE_FLUSH_SETTLING_MESSAGE =
  'The paint is still re-baking — the flush was refused. Try again in a moment, or Re-render the key if it looks stale.';

/**
 * Wait for the in-flight aquarelle script edit (and its re-bake) to settle
 * before a flush captures the sheet.
 *
 * Resolves `true` immediately when no edit is in flight, otherwise on the
 * latch's reactive edge (`aquarelleScriptEditInFlightRevision` bumps while
 * `isAquarelleScriptEditInFlight()` is false). A bounded timer resolves
 * `false` if the latch is still held after `budgetMs`. Settles EXACTLY ONCE:
 * a late latch clear can never flip or re-publish the outcome, so a refused
 * flush can never capture after its refusal.
 */
export function waitForAquarelleScriptEditSettled(
  budgetMs: number = AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS,
): Promise<boolean> {
  if (!isAquarelleScriptEditInFlight()) return Promise.resolve(true);
  return new Promise<boolean>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let dispose: (() => void) | null = null;
    const finish = (didSettle: boolean): void => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      const stop = dispose;
      dispose = null;
      resolve(didSettle);
      stop?.();
    };
    // The reactive edge: the revision is the ONLY wake source besides the
    // budget timer — no polling. The entry check above guarantees the
    // effect's first, synchronous run sees the latch held.
    dispose = effect(() => {
      void aquarelleScriptEditInFlightRevision.value;
      if (!settled && !isAquarelleScriptEditInFlight()) finish(true);
    });
    if (settled) {
      // Fail-safe: the latch cleared between the entry read and the
      // subscription materialising; dispose now that the handle exists.
      const stop = dispose;
      dispose = null;
      stop?.();
      return;
    }
    timer = setTimeout(() => finish(false), budgetMs);
  });
}
