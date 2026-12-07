// ============================================================
//  261207-h1u — the right-panel tab detach store.
//
//  Dragging a right-sidebar tab button past
//  TAB_DETACH_THRESHOLD_PX detaches that tab's content into the
//  floating-sheet family. ONE detached tab at a time: a new
//  detach REPLACES the previous descriptor (D-h1u-03). Restore
//  is a single write back to null; the sidebar's stored
//  selections are never rewritten by detach (D-h1u-04).
//
//  Idempotence (efx-preact-reactivity rule 3): the setters
//  compare-then-write, so a no-op keeps the SAME signal
//  reference and bumps 0 subscribers.
// ============================================================

import { afterEach, describe, expect, it } from 'vitest';
import {
  TAB_DETACH_THRESHOLD_PX,
  detachRightPanelTab,
  detachedRightPanelTab,
  exceedsTabDetachThreshold,
  restoreDetachedRightPanelTab,
} from './rightPanelTabDetach';

afterEach(() => {
  restoreDetachedRightPanelTab();
});

describe('261207-h1u right-panel tab detach store', () => {
  it('starts null, detaches a descriptor, and restores to null', () => {
    expect(detachedRightPanelTab.value).toBeNull();
    detachRightPanelTab({ group: 'top', tab: 'color' });
    expect(detachedRightPanelTab.value).toEqual({ group: 'top', tab: 'color' });
    restoreDetachedRightPanelTab();
    expect(detachedRightPanelTab.value).toBeNull();
  });

  it('compare-then-write: no-op setters keep the SAME signal reference (write count 0)', () => {
    // Restore when already null: no write.
    const before = detachedRightPanelTab.value;
    restoreDetachedRightPanelTab();
    expect(detachedRightPanelTab.value, 'restore-when-null writes nothing').toBe(before);

    // Detach the SAME descriptor twice: the second call keeps the reference.
    detachRightPanelTab({ group: 'top', tab: 'brush' });
    const detached = detachedRightPanelTab.value;
    detachRightPanelTab({ group: 'top', tab: 'brush' });
    expect(detachedRightPanelTab.value, 'a same-descriptor detach writes nothing').toBe(detached);

    // A different descriptor is exactly ONE write.
    detachRightPanelTab({ group: 'top', tab: 'paper' });
    expect(detachedRightPanelTab.value).not.toBe(detached);
    expect(detachedRightPanelTab.value).toEqual({ group: 'top', tab: 'paper' });
  });

  it('holds ONE detached tab: a new detach replaces the previous descriptor (D-h1u-03)', () => {
    detachRightPanelTab({ group: 'top', tab: 'color' });
    detachRightPanelTab({ group: 'tool', tab: 'track' });
    expect(detachedRightPanelTab.value).toEqual({ group: 'tool', tab: 'track' });
  });

  it('computes the drag threshold in Euclidean pixels (D-h1u-01)', () => {
    // 5 px of travel (3-4-5) is still a click; 6 px and 4.3/4.3 (~6.08) detach.
    expect(TAB_DETACH_THRESHOLD_PX).toBe(6);
    expect(exceedsTabDetachThreshold(3, 4)).toBe(false);
    expect(exceedsTabDetachThreshold(0, 6)).toBe(true);
    expect(exceedsTabDetachThreshold(4.3, 4.3)).toBe(true);
    // The helper is pure: same inputs, same verdict, no state touched.
    expect(exceedsTabDetachThreshold(3, 4)).toBe(false);
    expect(detachedRightPanelTab.value).toBeNull();
  });
});
