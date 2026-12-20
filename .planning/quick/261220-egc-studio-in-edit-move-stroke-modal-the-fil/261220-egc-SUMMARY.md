---
phase: 261220-egc
plan: 01
subsystem: studio-paint
tags: [preact, signals, vitest, studio-paint, stroke-settings-dialog, tool-filter, photo-placement, select-all]

# Dependency graph
requires: []
provides:
  - ALL_STROKES_FILTER_LABEL ('All strokes'), PAINT_FILTER_LABEL ('Paint'), PHOTO_FILTER_LABEL ('Photo'); StrokeToolFilterOption = ScriptStrokeFilterValue | 'paint' | 'photo'; StrokeToolFilterValue = StrokeToolFilterOption | 'all'
  - listStrokeToolOptions(strokes, { hasPhotos }) — Photo (only when placements exist), then Paint (only when a paint-kind row exists), then the present canonical categories in STROKE_FILTER_ORDER
  - filterStrokeListRows tool predicate — 'paint' matches kind === 'paint', 'photo' matches no stroke row, 'all' is unfiltered
  - strokeToolFilterLabel / strokeToolImpliedTypeFilter on the widened filter — 'photo' implies NO scope write (null), 'all' → 'all', 'lift' → 'lift', every paint-family value → 'paint'
  - Dialog Tool filter display is scope-truthful (default paint scope reads Paint, Eraser scope reads Eraser, scope all reads All strokes); picking Photo keeps the photo row(s), hides stroke rows and both stroke empty states, and natively disables Select all
  - Visible labelled Select all button (--labelled chrome + mixed-case "Select all" span after the ListChecks icon) selecting exactly the listed stroke ids; button-target Backspace/Delete deletes the selection
  - .claude/skills/efx-paint-photo-placement/SKILL.md sync — filter options, always-visible photo row, Select all exclusion
affects: [studio-paint, stroke-settings-dialog, photo-placement, keyboard-shortcuts, aquarelle-stroke-selection]

# Actuals (#2632) — pairs with the plan's estimate (tokens 26000, tasks 2).
# Same estimateTokens scale (chars/4 over the realized diff).
actuals:
  tokens: 10719
  tasks: 2
  commits: 2
plan_head_before: 7409857a1aa7900152b4adfbd9100a3dff122af8
plan_head_after: cd5ee200394b98368d9bd28a46ce6bbca3047e04

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "List tab tool filter widened to 'all' | 'paint' | 'photo' + ScriptStrokeFilterValue; scope writes stay through the optional bundle.setStrokeTypeFilter seam, display-only photo implies no scope write"
    - "Scope-truthful effectiveTool: resolved stored filter first, then the scope-matching option, then 'all' — seam-less bundles honestly show the active type scope (Eraser/Paint)"
    - "Labelled header button reuses the existing --labelled modifier class (PhysicsPaintRailMotionModal precedent) — no CSS edit"
    - "Synthetic Photo/Paint options ride the same option list; Photo gates both stroke empty states off while the photo row keeps rendering unconditionally above the rows"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/view/strokeSettingsModel.test.ts
    - app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
    - .claude/skills/efx-paint-photo-placement/SKILL.md

key-decisions:
  - "listStrokeToolOptions takes { hasPhotos } so the Photo option exists only when the frame lists photo placements; Paint appears only when a paint-kind stroke row exists; then the present canonical categories"
  - "Photo is display-only: strokeToolImpliedTypeFilter returns null so picking Photo writes NO stroke scope; the dropdown keeps showing Photo while the scope stays where it was"
  - "effectiveTool resolves stored tool filter first, then the scope-matching option (strokeTypeFilter when it is an option), then 'all' — seam-less bundles show the active scope truthfully instead of a lying 'all'"
  - "Photo mode hides stroke rows and both stroke empty-state messages but leaves the photo row rendering unconditionally above the rows; Select all is natively disabled (displayedIds empty)"
  - "Select all button reuses the existing physics-paint-stroke-settings-header-button--labelled modifier (no CSS edit) with a mixed-case 'Select all' span after the ListChecks icon; testid, aria-label, title, pointer guard and onClick remain byte-identical"

requirements-completed: [egc-01, egc-02, egc-03]

coverage:
  - id: D1
    description: "Tool filter offers Photo only when the frame has photo placements; picking Photo keeps the photo row(s) visible, hides the stroke rows and both stroke empty-state messages, and natively disables Select all (no scope write)"
    requirement: egc-01
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/strokeSettingsModel.test.ts#quick 261220-egc — Photo / Paint / All strokes filters: 'offers Photo only when the frame has photo placements', 'picking Photo keeps the photo row, hides the strokes and disables Select all without a scope write', 'lists Photo (when placements exist), then Paint (when a paint-kind row exists), then the categories'"
        status: pass
    human_judgment: true
    rationale: "Photo option visibility and the live Photo-filtered dialog state are verified in the Studio by the user."
  - id: D2
    description: "All strokes lists every stroke of the frame (paint + erasers); the dropdown never lies — default paint scope reads Paint, Eraser scope reads Eraser, scope all reads All strokes; 'paint' and every paint-family value route 'paint', 'lift' routes 'lift', 'all' routes 'all', 'photo' routes no scope write"
    requirement: egc-02
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/strokeSettingsModel.test.ts#quick 261220-egc: 'the default paint entry displays Paint and lists the two paint strokes', 'picking All strokes through the routed seam flips the scope to all and lists every stroke', 'picking Paint from the lift scope flips back to the paint scope and rows', 'the seam-less bundle displays the active lift scope truthfully as Eraser', 'maps Paint to the paint scope and Photo to no scope write'"
        status: pass
    human_judgment: true
    rationale: "The live dropdown labels per Edit switch and the All strokes listing are verified in the Studio by the user."
  - id: D3
    description: "Select all is a visible mixed-case labelled button ('Select all' beside the ListChecks icon, --labelled chrome) selecting exactly the listed stroke rows (never the photo); Backspace/Delete from a button focus target deletes the selection"
    requirement: egc-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/strokeSettingsModel.test.ts#the Select all control is a visible labelled button with the --labelled chrome; #All strokes + Select all selects every listed stroke id (never the photo); Photo disables it; app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts#routes Backspace/Delete to the stroke delete with focus on a button target + keeps a Backspace/Delete event on a select target excluded"
        status: pass
    human_judgment: true
    rationale: "The visible labelled chrome and the real Backspace deletion after clicking Select all are live Studio UAT."
  - id: D4
    description: "Photo rows still render above the stroke rows under every filter; default type filter, selection prune law and overlay/hit-test scope untouched; skill doc synced"
    requirement: egc-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/strokeSettingsModel.test.ts (photo-row order pins, 406 tests passed) + app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts (82 source-pin tests passed) + typecheck clean"
        status: pass
    human_judgment: false

duration: 19min
completed: 2026-12-20
status: complete
---

# Quick 261220-egc: Studio Move/Edit stroke settings dialog — Photo filter, All strokes, truthful display, labelled Select all — Summary

**Tool filter gains All strokes ('all'), Paint ('paint') and Photo ('photo', placements only) with scope-truthful display and no scope write for Photo; the Select all control is a visible labelled button selecting exactly the listed stroke rows so Backspace/Delete deletes them**

## Performance

- **Duration:** 19min
- **Started:** 2026-12-20T09:22:47Z
- **Completed:** 2026-12-20T09:42:00Z
- **Tasks:** 2
- **Files modified:** 7 (0 created, 7 modified)

## Accomplishments

- **Task 1 (tracer, TDD) — Photo / Paint / All strokes filters with scope-truthful display:**
  - `strokeSettingsModel.ts`: constants ALL_STROKES_FILTER_LABEL ('All strokes'), PAINT_FILTER_LABEL ('Paint'), PHOTO_FILTER_LABEL ('Photo'); `StrokeToolFilterOption = ScriptStrokeFilterValue | 'paint' | 'photo'`, `StrokeToolFilterValue = StrokeToolFilterOption | 'all'`; `listStrokeToolOptions(strokes, { hasPhotos })` pushes Photo (placements only), then Paint (paint-kind rows only), then present canonical categories; `filterStrokeListRows` tool predicate ('paint' → kind === 'paint', 'photo' → no stroke row, 'all' → unfiltered); `strokeToolFilterLabel` + `strokeToolImpliedTypeFilter` ('photo' → null no scope write, 'all' → 'all', 'lift' → 'lift', paint-family → 'paint').
  - `aquarelleStrokeSelection.ts`: `AquarelleStrokeToolFilter` aliased to the widened `StrokeToolFilterValue`; signal/setter/default untouched.
  - `PhysicsPaintStrokeSettingsDialog.tsx`: `photoRows` computed before `toolOptions` (line stays byte-identical); `listStrokeToolOptions(bundle.setStrokeTypeFilter === undefined ? typeRows : strokes, { hasPhotos: photoRows.length > 0 })`; `effectiveTool` resolves stored filter → scope-matching option → 'all'; onChange writes the scope only through `bundle.setStrokeTypeFilter?.(...)` and preserves the applied type filter when the seam is absent or the pick is photo; option list leads with All strokes; Photo gates both stroke empty states off while the photo row keeps rendering unconditionally.
  - `strokeSettingsModel.test.ts`: new describe `quick 261220-egc — Photo / Paint / All strokes filters` with 13 tests; existing option-list pins updated to the new leading entries (`['paint', ...]` → `['all', 'paint', ...]` etc. across the six-row, lift-only, emboss and vector fixtures).
- **Task 2 (TDD) — Visible labelled Select all button + keyboard proof:**
  - `PhysicsPaintStrokeSettingsDialog.tsx`: select-all button class becomes `physics-paint-stroke-settings-header-button physics-paint-stroke-settings-header-button--labelled` (existing CSS modifier, no CSS edit) with `<span>Select all</span>` after the `<ListChecks size={14} aria-hidden="true" />` icon; type, data-testid, aria-label, title, disabled gate, onPointerDown guard and onClick byte-identical.
  - `strokeSettingsModel.test.ts`: tests for the labelled chrome and for All strokes + Select all selecting `new Set([9, 7, 8])` (paint + eraser, never the photo) with Photo disabling the button.
  - `physicsPaintStudioKeyboard.test.ts`: `it.each(['Backspace', 'Delete'])` proving a button event target routes to `deleteSelectedAquarelleStroke` (preventDefault once, deleteRotoKey not called) while a select target stays excluded.
  - `.claude/skills/efx-paint-photo-placement/SKILL.md`: Strokes list bullet now documents the Tool filter options, the always-visible photo row, its exclusion from Select all and the labelled Select all button.
- **TDD RED evidence:** the labelled-button test failed before the implementation (`expected class to contain ...--labelled; received ...header-button`), 405 passed / 1 failed; after implementation 406 passed, typecheck clean, dialog source-pin file 82 passed.

## Task Commits

Each task was committed atomically:

1. **Task 1: Photo / Paint / All strokes filters with scope-truthful display** - `3c6a55ca1` (feat)
2. **Task 2: Visible labelled Select all button + button-target Backspace/Delete** - `cd5ee2003` (feat)

**Plan metadata:** not committed by executor — orchestrator handles the docs commit in Step 8

_Note: TDD tasks were committed as RED+GREEN in one feat commit each (test edits and implementation in the same atomic task commit after RED was observed locally)._

## Files Created/Modified

- `app/src/components/physic-paint/view/strokeSettingsModel.ts` - widened tool filter type, Photo/Paint options, list filter, labels, implied type filter
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` - `AquarelleStrokeToolFilter` alias to `StrokeToolFilterValue`
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` - Photo/Paint options, truthful effectiveTool, scope-write routing, labelled Select all button
- `app/src/components/physic-paint/view/strokeSettingsModel.test.ts` - 15 new tests in the egc describe + option-list pin updates
- `app/src/components/physic-paint/view/physicsPaintStudioKeyboard.test.ts` - button-target Backspace/Delete tests
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts` - source-pin import marker updated (deviation 1)
- `.claude/skills/efx-paint-photo-placement/SKILL.md` - Strokes list bullet sync

## Decisions Made

- `listStrokeToolOptions` receives `{ hasPhotos }` so Photo exists only when the frame has photo placements; Paint only when a paint-kind row exists; then the present canonical categories in order.
- Photo is display-only: picking Photo writes no scope (`strokeToolImpliedTypeFilter` → null); the dropdown reads Photo while the underlying scope stays where it was.
- `effectiveTool` resolves stored tool filter → scope-matching option → 'all', so seam-less bundles show the active type scope truthfully (Eraser/Paint) instead of a lying option.
- Photo hides stroke rows and both stroke empty states; the photo row keeps rendering unconditionally above the rows; Select all is natively disabled (`displayedIds.length === 0`).
- Select all reuses the existing `--labelled` header-button modifier and shows a mixed-case `Select all` span after the icon; no CSS edit, no useState, no render-body signal write.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stale source-pin import marker in PhysicsPaintStrokeSettingsDialog.test.ts**
- **Found during:** Task 1 (final test sweep)
- **Issue:** `regionOf(dialogSource, 'import {\n  ALL_TIP_FILTER_LABEL,', "} from './strokeSettingsModel';")` failed after the constant rename `ALL_TOOL_FILTER_LABEL` → `ALL_STROKES_FILTER_LABEL` changed the first line of the model import block.
- **Fix:** Updated the start marker to `'import {\n  ALL_STROKES_FILTER_LABEL,'`.
- **Files modified:** app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
- **Verification:** the file's 82 source-pin tests pass.
- **Committed in:** `3c6a55ca1` (Task 1 commit)

### Plan-ambiguity resolutions (test expectations, no code deviation)

- Lift-only fixture + `{ hasPhotos: true }`: plan said `['photo']`, actual options are `['photo', 'lift']` — 'lift' is a present canonical category and the acceptance criteria say "then the present categories in canonical order".
- Default-entry dialog test with the seam-less bundle: options are `['all', 'paint', 'brush']` (labels `['All strokes', 'Paint', 'Medium']`) because the seam-less bundle derives options from the paint-scoped `typeRows`; the routed-bundle option list `['all', 'paint', 'brush', 'lift']` is asserted in the All-strokes routed test and the updated 3453 pin.

---

**Total deviations:** 1 auto-fixed (1 bug) + 2 test-expectation clarifications
**Impact on plan:** No scope creep — the pin fix was directly caused by the plan's import rename; clarifications keep assertions consistent with the plan's own acceptance criteria.

## Issues Encountered

- None beyond the stale source-pin marker above.

## User Setup Required

None - no external service configuration required.

## Live UAT (user, Studio)

- Open Studio → Move/Edit dropdown → stroke settings dialog on a frame with a photo placement plus paint and eraser strokes.
  - Tool filter opens reading **Paint** (default paint scope); options: All strokes, Photo, Paint, Medium, Eraser.
  - Pick **Photo** → only the photo row shows; no stroke rows; no "No strokes…" empty message; Select all is greyed.
  - Pick **All strokes** → every stroke row including erasers; the Select all button shows the icon + mixed-case "Select all" text, enabled; click it then Backspace/Delete → all listed strokes deleted, the photo placement survives.
  - Reopen the dialog → filter reads **Paint**. Toggle the Eraser Edit switch → filter reads **Eraser**.
  - Frame with no photo placements → no Photo option in the dropdown.

## Next Phase Readiness

- Task 1 and Task 2 complete and committed; tests and typecheck green.
- Live UAT pending on the user side (project convention: live UAT is the user's).

---
*Quick: 261220-egc*
*Completed: 2026-12-20*

## Self-Check: PASSED

- All 7 modified files and SUMMARY.md exist on disk.
- Commits 3c6a55ca1 and cd5ee2003 are ancestors of HEAD; ledger count = 2.
- Working tree carries only the untracked .planning/quick/261220-egc.../ folder (left for the orchestrator docs commit).
