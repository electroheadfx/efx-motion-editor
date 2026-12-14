---
status: complete
phase: 261207-h1u
plan: "01"
subsystem: efx-physics-paint-studio / right-panel tab rows + floating sheet family
tags: [detach, tab-drag, floating-sheet, sheet-stack, preact, signals, tdd]
requires:
  - "floatingSheetStack.ts six-seat order (261029-hy2) and the Memory-sheet mechanics (2026-12-07)"
provides:
  - "rightPanelTabDetach.ts — 6 px drag threshold, compare-then-write detach store, replace semantics"
  - "PhysicsPaintDetachedTabModal — the sheet family's seventh seat with full content routing for all 11 tabs"
  - "Drag-detach wiring on all three sidebar tab rows with selection-preserving fallbacks"
affects:
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
  - app/src/components/physic-paint/view/floatingSheetStack.ts
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
tech-stack:
  added: []
  patterns:
    - "Compare-then-write detach store — same-descriptor and restore-when-null writes are no-ops (efx-preact-reactivity rule 3)"
    - "Render-body signal read through the memo wrapper — the 38-11 signal-bypasses-memo pattern, rare gesture-driven bumps only"
    - "Selection-preserving masking — stored selections (topPaneTab, optionsTab, Studio-owned toolTab) are never rewritten; rows render a computed effective fallback"
key-files:
  created:
    - app/src/components/physic-paint/view/rightPanelTabDetach.ts
    - app/src/components/physic-paint/view/rightPanelTabDetach.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/physic-paint/view/floatingSheetStack.ts
    - app/src/components/physic-paint/view/floatingSheetStack.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintBrushPicker.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintTextureModal.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintScriptsPanel.test.ts
decisions:
  - "D-h1u-01: 6 px Euclidean threshold (TAB_DETACH_THRESHOLD_PX); a below-threshold press still fires the normal tab click"
  - "D-h1u-02: all three rows participate (top / tool / nav); Scripts detaches as its whole panel"
  - "D-h1u-03: one detached tab at a time; a new detach replaces the current descriptor (never accumulates)"
  - "D-h1u-04: stored selections are never rewritten on detach/restore; the rows mask the detached tab with computed fallbacks"
  - "D-h1u-05: the Background option tab hides while detached and returns at close only while a Bg clip is still selected"
  - "D-h1u-06: seventh stack seat 'detached-tab' appended last (base z 56); the six shipped base z-indexes 50–55 stay byte-identical"
  - "D-h1u-07: idempotent store, render-body read, all existing source pins intact (3 tablists, 8 role=tab, 3 pane scroll areas, module-gate slice, paper single home)"
metrics:
  duration: "~7m"
  completed: "2026-12-07"
actuals:
  tokens: 14717
  tasks: 2
  commits: 3
  plan_head_before: 0c86911453a4bd17fe5f3834d7716f277961ea01
  plan_head_after: 1e240fc6aaedec50f82b17f72be030a904251485
---

# Quick 261207-h1u: Drag any right-sidebar tab into a floating sheet and back

Dragging any right-panel tab button past 6 px detaches its content into a Memory-family floating sheet and removes the button from its row; closing the sheet (X or front-only Escape) restores the button at its original index with content back in the pane, while a plain click below the threshold still switches tabs.

## Performance

- **Duration:** ~7m (start 2026-12-07T11:21:46Z)
- **Tasks:** 2 (Task 1 tracer with TDD RED → GREEN; Task 2 expansion)
- **Commits:** 3 (measured from ledger `0c8691145..1e240fc6a`)
- **Gate results:**
  - Task 1 chain: 6 files / 89 tests — green
  - Task 2 chain: 7 files / 94 tests — green (re-run post-fix, still green)
  - Fix commit: BrushPicker + TextureModal + ScriptsPanel — 3 files / 101 tests green
  - Full `view` sweep: 138 files / 3190 tests — 3189 passed, 1 pre-existing unrelated failure (`brushGroupMedium.test.ts`, deferred — see deferred-items.md)
  - `pnpm -C app typecheck` — clean (exit 0)
  - `role="tab"` source count stays 8 (expected 8)

## What was built

1. **Detach store** (`rightPanelTabDetach.ts`) — `RightPanelTabGroup` ('top' | 'tool' | 'nav'), `RightPanelTabId` (11 ids), `DetachedRightPanelTab`, `TAB_DETACH_THRESHOLD_PX = 6`, pure `exceedsTabDetachThreshold(dx, dy)` (Euclidean), and the `detachedRightPanelTab` signal with compare-then-write `detachRightPanelTab` / `restoreDetachedRightPanelTab` (same-descriptor and null-restore are zero-write no-ops). Session-only; nothing persisted.
2. **Seventh sheet seat** (`floatingSheetStack.ts`) — `SHEET_ID_DETACHED_TAB = 'detached-tab'` appended LAST in `INITIAL_ORDER`; shipped seats keep z 50–55 exactly, the new seat starts at base 56.
3. **The sheet** (`PhysicsPaintDetachedTabModal.tsx`) — the Memory mechanics under its own module signals: bottom-left 12 px seat, 372 px wide, `min(560px, calc(100% - 24px))` tall, top-edge resize grip, header drag (80 px / header-reachable clamps), capture-phase raise, front-only Escape (`closeSheetIfFront` + `stopImmediatePropagation`), `releaseSheet` on close, `bringSheetToFront` on open. Full content routing mirrors the sidebar's in-tree mounts unchanged: Color (with `aquarelleParams.value.load` opacity), Brush, Paper, Light, Paint (the same SliderStepper size law), Track, Audio, Background option (keyed by clip id), Scripts (own internal scrolling, no nested wrapper), Onion, Motion.
4. **Panel wiring** (`PhysicsPaintRightPanel.tsx`) — render-body `detachedRightPanelTab.value` read (commented 38-11 bypass), per-row visible-tab filtering, effective fallbacks (`effectiveTopPaneTab`, `effectiveToolTab`, `effectiveOptionsTab`), `tabDetachHandlers(group, tab)` spread (pointerdown capture without `preventDefault`, pointerId-matched move, threshold detach, one-shot `onClickCapture` suppression after a detach drag). No new `useState`; one drag `useRef`.
5. **Studio mount** (`PhysicsPaintStudioView.tsx`) — `{!pickerOpen ? <PhysicsPaintDetachedTabModal panel={rightPanel} /> : null}` immediately after the Memory modal in the canvas region; the step-aside test counts the new sheet in both gate helpers.

## Files created / modified

Created: `rightPanelTabDetach.ts`, `rightPanelTabDetach.test.ts`, `PhysicsPaintDetachedTabModal.tsx`.
Modified: `PhysicsPaintRightPanel.tsx`, `floatingSheetStack.ts`, `floatingSheetStack.test.ts`, `PhysicsPaintStudioView.tsx`, `PhysicsPaintStudioView.test.ts`, plus three sibling pin suites re-anchored (BrushPicker, TextureModal, ScriptsPanel).
Not touched: every `RightPanel*Tab` content component, all paint-engine/shader files (UI layering only, per efx-studio-paint review).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Plan paths off by the `view/` segment**
- **Found during:** Task 1 file loading
- **Issue:** The plan lists `app/src/components/physic-paint/PhysicsPaintStudioView.tsx` and references `MemoizedPhysicsPaintRightPanel.tsx`; the real files are under `view/` and the wrapper is `.ts`.
- **Fix:** Located the actual files via `find`; no behavioral impact.

**2. [Rule 3 - Blocking] Sibling sheet z-level and source pins re-anchored**
- **Found during:** post-Task-2 full view sweep (4 failing files / 6 failing tests)
- **Issue:** Five hardcoded top-level z pins assumed the six-seat stack (`55`), and one source pin assumed the pre-masking `optionsTab === 'scripts'` string — all directly caused by this task's seventh seat and the `effectiveOptionsTab` rename.
- **Fix:** `PhysicsPaintBrushPicker.test.ts` 4 pins 55→56 (with updated comments); `PhysicsPaintTextureModal.test.ts` capture raise 55→56 and the push-back level 54→55; `PhysicsPaintScriptsPanel.test.ts` now pins `effectiveOptionsTab === 'scripts'`.
- **Files modified:** the three suites above
- **Commit:** 1e240fc6a

**3. [Rule 2 - Intent-preserving refinement] Tool-row fallback also masks the stale-'background' base**
- **Found during:** Task 2 tool-row wiring
- **Issue:** The plan formula derived `toolTabBase = toolTab === 'background' ? 'track' : toolTab` but then returned `'track'` unconditionally, so a detached Track could still render in the pane while its sheet is open.
- **Fix:** The fallback checks the detached descriptor against the base too — a detached Track falls back to the first remaining tool tab (Paint). Stored `toolTab` is still never rewritten.

**4. [Rule 2 - Missing critical behavior] Raise the sheet on open**
- **Found during:** Task 1 modal build
- **Issue:** The plan specified release-on-close and capture-phase raise, but not an open-time raise; with another sheet already front, the new sheet would mount behind it and front-only Escape would be inert until first click.
- **Fix:** The `[open]` effect calls `bringSheetToFront(SHEET_ID_DETACHED_TAB)` when the descriptor appears (the Textures/Memory precedent).

### Deferred

- **Pre-existing failure:** `brushGroupMedium.test.ts > a cross-group pick of Pen lands the acrylic record then the Pen bag` (float mismatch, imports none of the changed modules, last touched 8f80b3723). Logged in `deferred-items.md`; not fixed.

## Auth gates

None.

## Known stubs

None — every routing arm renders the real component; no TODO/FIXME/placeholder left in the changed files.

## Threat flags

None beyond the plan's threat model; no new network, auth, file-access, or schema surface.

## User UAT (APPROVED 2026-12-07 — user-side, live)

Validated live by the user on 2026-12-07 — approved across all four checks:
1. Drag Color / Brush / Paper / Light — each leaves the top row, floats in the sheet, restores on X and on Escape (front-only with another sheet open).
2. Drag Paint / Track / Audio and a selected Background option tab — Background hides while detached and returns at close only while a Bg clip is still selected.
3. Drag Scripts / Onion / Motion — Scripts floats as its whole panel; Onion/Motion route correctly.
4. Plain click below 6 px still switches tabs; a second drag replaces the open sheet; the picker step-aside still hides the sheet.

## Self-Check: PASSED

- [x] Created files exist: `rightPanelTabDetach.ts`, `rightPanelTabDetach.test.ts`, `PhysicsPaintDetachedTabModal.tsx`
- [x] Commits are ancestors of HEAD: 77e772f13, d8028e92a, 1e240fc6a
- [x] Scoped gates green (7 files / 94 tests), typecheck clean, source pins intact
- [x] UAT APPROVED live 2026-12-07 (user)
