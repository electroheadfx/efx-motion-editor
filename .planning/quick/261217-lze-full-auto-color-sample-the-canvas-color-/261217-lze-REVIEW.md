---
phase: 261217-lze-full-auto-color-sample-the-canvas-color-
reviewed: 2026-12-17T15:32:54Z
depth: quick
files_reviewed: 13
files_reviewed_list:
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
  - app/src/components/physic-paint/view/RightPanelColorTab.tsx
  - app/src/components/physic-paint/view/aquarelleAutoColor.ts
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarelleColorPicker.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/lib/paintPreferences.autoColor.test.ts
  - app/src/lib/paintPreferences.ts
findings:
  critical: 0
  warning: 1
  info: 2
  total: 3
status: issues_found
---

# Phase 261217-lze: Code Review Report

**Reviewed:** 2026-12-17T15:32:54Z
**Depth:** quick
**Files Reviewed:** 13
**Status:** issues_found

## Summary

Reviewed quick task 261217-lze (commits `027ad0277`, `1b1acb1d6`, `05bb88920`, base `add0b07c3`; 743 insertions across the 13 submitted files): the press-time grid sampler (`sampleAquarelleStackColorGrid`), the shared pick-source extraction, the synchronous live-pigment sink (`registerAquarelleLivePigmentSink` / `pushAquarelleLivePigment` and its `AquarelleCanvasLayer` registration/cleanup), the capture-phase non-consuming wiring in `PhysicsPaintStudioView`, the persistable Auto-color signals, and the palette UI in `RightPanelColorTab`.

No Critical (correctness-breaking or security) issues found. Verified: the auto-color handler's first statement is the `aquarelleAutoColorEnabled.peek()` early return, so the OFF path does no DOM read, no `exportCanvas`, and no color write (the `handleAquarelleColorPick` refactor keeps the same closure dependencies and behavior); the grid sampler mirrors the 1x1 pick layer order (photo per-cell outright, then beneath, cached base, live transmittance converted with `transmittancePixelToPigment`, ghost) and does one bounding-box `getImageData` per layer with all reads in try/catch; the alpha-weighted mean is premultiplied before division so transparent cells do not darken the result; malformed photo hex is regex-rejected; the sampler returns null under `PICK_MIN_ALPHA` (never `#000000`); the live sink unregisters in the engine cleanup path; the capture seam order is picker -> block gate -> auto-color -> intent and never calls preventDefault/stopPropagation; no secrets, dangerous functions, debug artifacts, empty catches, or commented-out code were introduced. The OFF path's `AquarelleCanvasLayer` change is one additional no-op sink registration.

Validation: the four affected test suites pass (`aquarelleColorPicker.test.ts`, `paintPreferences.autoColor.test.ts`, `PhysicsPaintPalette.test.ts`, `PhysicsPaintRightPanel.test.ts`: 124 tests), and `tsc --noEmit` in `app/` is clean.

One Warning (auto-color preference hydration is owned by the Color tab's mount effect, so every remount re-reads the store and can overwrite an in-flight user toggle) and two Info items (duplicated grid-size normalization; unbounded `gridPx` accepted by the exported sampler) are recorded below.

## Narrative Findings (AI reviewer)

## Critical Issues

None.

## Warnings

### WR-01: Auto-color preferences hydrate on every RightPanelColorTab mount, racing in-flight saves and showing stale defaults before the async load resolves

**File:** `app/src/components/physic-paint/view/RightPanelColorTab.tsx:74-79` (mount-effect load), `app/src/components/physic-paint/view/RightPanelColorTab.tsx:271-281` (fire-and-forget saves), `app/src/components/physic-paint/view/aquarelleAutoColor.ts:24-26` (module defaults)
**Severity:** WARNING

**Issue:** The persisted Auto-color toggle/grid is loaded into the module-level signals only from `RightPanelColorTab`'s mount effect. That component has two mount points (`PhysicsPaintRightPanel.tsx:496`, `PhysicsPaintDetachedTabModal.tsx:338`) and is conditionally rendered: switching the top-pane tab to Brush/Paper/Light unmounts it (`PhysicsPaintRightPanel.tsx:459-503`), collapsing the right panel unmounts it (`PhysicsPaintRightPanelRegion.tsx:18-31`), and detaching the tab mounts a fresh instance in the modal. Each remount fires `loadAutoColorPreferences()` again and unconditionally calls `setAquarelleAutoColorEnabled(prefs.enabled)` / `setAquarelleAutoColorGridPx(prefs.gridPx)`. Two concrete consequences:

1. Race with saves. `handleAutoColorToggle` / `handleAutoColorGridChange` set the signal synchronously and then start `saveAutoColorPreferences` (two sequential awaited `store.set` calls, un-awaited/un-serialized). Any remount while a save is in flight starts a load that can read the pre-save `app-config.json` values, then writes them back into the signals — the checkbox flips back to the old state (or the grid segment jumps back) while the store ultimately holds the new state. The Studio capture handler reads the reverted signal, so Auto-color silently behaves as the old value until the next remount/restart.
2. Stale-default window. Until the first async load resolves, the signals hold the module defaults (`false` / `4`), so the checkbox renders unchecked and the Studio's `aquarelleAutoColorEnabled.peek()` returns false. A press in that window skips sampling although the persisted pref is ON, and a toggle in that window persists the stale `gridPx: 4` over a saved 16 px grid (`handleAutoColorToggle` reads `aquarelleAutoColorGridPx.peek()`).

**Fix:** Hydrate once (module one-shot) rather than per component mount, and serialize saves so a later write cannot be overtaken:

```ts
// aquarelleAutoColor.ts
import { loadAutoColorPreferences, saveAutoColorPreferences } from '../../../lib/paintPreferences';

let hydration: Promise<void> | null = null;
export function hydrateAquarelleAutoColorOnce(): Promise<void> {
  hydration ??= loadAutoColorPreferences().then((prefs) => {
    setAquarelleAutoColorEnabled(prefs.enabled);
    setAquarelleAutoColorGridPx(prefs.gridPx);
  });
  return hydration;
}

let saveQueue: Promise<void> = Promise.resolve();
export function persistAquarelleAutoColor(): void {
  const prefs = { enabled: aquarelleAutoColorEnabled.peek(), gridPx: aquarelleAutoColorGridPx.peek() };
  saveQueue = saveQueue
    .then(() => saveAutoColorPreferences(prefs))
    .catch((saveError) => console.error('Failed to save auto-color preferences', saveError));
}
```

Call `void hydrateAquarelleAutoColorOnce()` once from Studio startup (and keep the idempotent call in the Color tab if the tab can be the first mount), and call `persistAquarelleAutoColor()` from both handlers instead of ad-hoc `saveAutoColorPreferences` calls. Alternatively add a `hydrated` guard so a mount-triggered load never runs after the first hydration.

## Info

### IN-01: Grid-size union and normalization are duplicated between paintPreferences.ts and aquarelleAutoColor.ts

**File:** `app/src/lib/paintPreferences.ts:57-67` and `app/src/components/physic-paint/view/aquarelleAutoColor.ts:12-21`
**Severity:** INFO

**Issue:** Both files independently declare the `2 | 4 | 16` union and a `normalizeAutoColorGridPx(value): 2 | 4 | 16` function (identical logic, different type alias). A future change to the allowed grid sizes (the plan documents them as a locked union with threat T-261217-lze-03 relying on the loader clamp) would require updating both copies or the persisted loader would clamp values the runtime accepts. The plan itself specified both copies; it is still a maintainability footgun.

**Fix:** Define `AutoColorGridPx`, `AUTO_COLOR_GRID_PX_VALUES`, and `normalizeAutoColorGridPx` once (e.g. in `paintPreferences.ts` or a dependency-free leaf module under `lib/`) and import them from `aquarelleAutoColor.ts` and `RightPanelColorTab.tsx`; keep `aquarelleAutoColor.ts` for signals/setters only.

### IN-02: Exported grid sampler lower-bounds gridPx but does not upper-bound it

**File:** `app/src/components/physic-paint/view/aquarelleColorPicker.ts:404` (and `gridCells` at `303-320`)
**Severity:** INFO

**Issue:** `const n = Number.isFinite(input.gridPx) ? Math.max(1, Math.floor(input.gridPx)) : 1;` accepts any positive number. `gridCells` then allocates `n * n` cells and `readCanvasGridAtUvs` reads an `n * n` bounding box per layer. Today the only caller passes `aquarelleAutoColorGridPx.peek()`, which is typed/loaded as `2 | 4 | 16`, so this is not currently reachable from persisted data — but the plan's T-261217-lze-04 mitigation states the grid size is bounded by the union, and the exported function itself does not enforce it; a future caller passing a large value would hang the press handler or throw inside `getImageData`.

**Fix:** Bound it locally at the function boundary (keep the module's two-import one-way edge pinned by `aquarelleColorPicker.test.ts:436-446`):

```ts
const n = Math.min(16, Math.max(1, Math.floor(Number.isFinite(input.gridPx) ? input.gridPx : 1)));
```

or validate against the literal allowlist `input.gridPx === 2 || input.gridPx === 4 || input.gridPx === 16 ? input.gridPx : 4` without adding an import.

---

_Reviewed: 2026-12-17T15:32:54Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
