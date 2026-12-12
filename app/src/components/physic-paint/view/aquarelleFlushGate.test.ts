// ============================================================
//  v2.2.0 vector-rebake-flush-race — the flush gate leaf.
//
//  The Studio's ONE flush seam (flushAquarellePixels) is shared by
//  the Studio close, save/export, the requested flush and the raster
//  path. A vector path edit re-bakes through
//  runAquarelleScriptRebake, and the apply's ONLY pixel write is the
//  publish that ENDS applyAquarelleTimeline. A flush that captures
//  before that publish lands stores the pre-edit image under the
//  post-edit script — the artist's empty slot after reopen. This
//  leaf waits the shared latch on its reactive edge, bounded, and
//  reports whether it settled.
//
//  The ONE call site is pinned in PhysicsPaintStudio.test.ts; these
//  tests pin the leaf's behaviour.
// ============================================================

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS,
  AQUARELLE_FLUSH_SETTLING_MESSAGE,
  waitForAquarelleScriptEditSettled,
} from './aquarelleFlushGate';
import {
  isAquarelleScriptEditInFlight,
  setAquarelleScriptEditInFlight,
} from './aquarelleStrokeSelection';

describe('v2.2.0 vector-rebake-flush-race — waitForAquarelleScriptEditSettled', () => {
  beforeEach(() => {
    setAquarelleScriptEditInFlight(false);
    vi.useFakeTimers();
  });

  afterEach(() => {
    setAquarelleScriptEditInFlight(false);
    vi.useRealTimers();
  });

  it('resolves true without waiting when no script edit is in flight', async () => {
    expect(isAquarelleScriptEditInFlight()).toBe(false);
    await expect(waitForAquarelleScriptEditSettled()).resolves.toBe(true);
  });

  it('blocks while the rebake latch is held and resolves true when it clears', async () => {
    setAquarelleScriptEditInFlight(true);
    const gate = waitForAquarelleScriptEditSettled();
    let outcome: boolean | null = null;
    void gate.then((value) => {
      outcome = value;
    });
    await Promise.resolve();
    // Still pending: the latch is the ONLY wake edge.
    expect(outcome).toBeNull();
    setAquarelleScriptEditInFlight(false);
    await expect(gate).resolves.toBe(true);
    expect(outcome).toBe(true);
  });

  it('resolves false once the bounded budget elapses with the latch still held', async () => {
    setAquarelleScriptEditInFlight(true);
    const gate = waitForAquarelleScriptEditSettled();
    await vi.advanceTimersByTimeAsync(AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS);
    await expect(gate).resolves.toBe(false);
  });

  it('settles exactly once — a late latch clear cannot flip or re-publish the outcome', async () => {
    setAquarelleScriptEditInFlight(true);
    const gate = waitForAquarelleScriptEditSettled();
    let resolutions = 0;
    void gate.then(() => {
      resolutions += 1;
    });
    await vi.advanceTimersByTimeAsync(AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS);
    await expect(gate).resolves.toBe(false);
    setAquarelleScriptEditInFlight(false);
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS);
    expect(resolutions).toBe(1);
  });

  it('mirrors the shipped close-snapshot budget — no new numeric tuning', () => {
    // quick-261023-l35 bounded the close script-snapshot save at 2000 ms;
    // the pixel publish gets the SAME bound so the two close gates agree.
    expect(AQUARELLE_FLUSH_SCRIPT_SETTLE_BUDGET_MS).toBe(2000);
  });

  it('publishes a bounded, single-line refusal copy that points at Re-render', () => {
    // The Required Indication: the owning capsule states the refusal and the
    // remedy (try again / Re-render for the stale key); never a standing
    // banner, never a multi-line block.
    expect(AQUARELLE_FLUSH_SETTLING_MESSAGE.length).toBeGreaterThan(0);
    expect(AQUARELLE_FLUSH_SETTLING_MESSAGE).not.toContain('\n');
    expect(AQUARELLE_FLUSH_SETTLING_MESSAGE.length).toBeLessThanOrEqual(160);
    expect(AQUARELLE_FLUSH_SETTLING_MESSAGE).toContain('Re-render');
  });
});
