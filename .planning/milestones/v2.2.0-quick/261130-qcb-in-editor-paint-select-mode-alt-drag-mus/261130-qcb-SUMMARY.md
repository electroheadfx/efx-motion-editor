---
phase: 261130-qcb
plan: 01
subsystem: ui
tags: [editor, paint, select-tool, alt-drag, duplicate, undo, contract-test, quick]

requires:
  - phase: 23
    provides: the shipped press-time Alt+drag duplicate law (D-01/D-02/D-03/D-09) — Alt at pointerdown clones the selection, the clones drag, one undo removes them
  - phase: quick-261130-qcb
    provides: nothing (self-contained)

provides:
  - "`beginDuplicateGesture` — the shipped press-time Alt block extracted verbatim as a nested helper (same side effects, same order; setPointerCapture stays in the caller)"
  - "`promoteSelectDragToDuplicate` — live in-flight promotion: the current dragged geometry becomes the clones, originals are restored from the press-time snapshot, the selection follows the clones; no history write, no drag re-arm"
  - "`hasDragged` gate plus promotion call sites in the select-drag pointermove branch and the select pointerup finalize, so Alt is honored at press, mid-drag and drop"

affects: [paint-select-tool, paint-overlay, alt-drag-duplicate]

actuals:
  tokens: 3635
  tasks: 2
  commits: 2
  plan_head_before: 391c5cdc6b1cfddf2ba8cbe5e46cadf9f39a8887
  plan_head_after: af512dda98c3b5d332fd573c73f3a88edea674b9

tech-stack:
  added: []
  patterns:
    - "Promotion swaps the selection, then lets the SAME pointermove event's delta move the clones — live feedback instead of a drop-time-only decision"
    - "One undo entry by reachability: promotion precedes the isDuplicating finalize, so the move branch is unreachable after a promoted gesture"
    - "Source-contract suite (.test.ts, readFileSync + region/helperBody slices) — no DOM mount, no component import, same style as paintVersionDisciplineContract.test.ts"

key-files:
  created:
    - app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts
  modified:
    - app/src/components/canvas/PaintOverlay.tsx

key-decisions:
  - "The press-time Alt path is a pure extraction into beginDuplicateGesture with identical side effects and order — the shipped Phase 23 behavior is unchanged"
  - "Promotion order is capture the current dragged geometry -> restore originals from the press-time snapshot -> clone with fresh crypto.randomUUID() ids -> switch selection -> re-snapshot the clones; the helper writes no history and re-arms no drag, so the drop finalize owns the single 'Duplicate N element(s)' entry"
  - "hasDragged is set on the first non-zero delta and reset on a selected press; both new sites gate on e.altKey && !isDuplicating.current && hasDragged.current, so a click never promotes and promotion happens once per gesture"
  - "Move-site promotion runs BEFORE the selected-set read so this event's delta moves the freshly selected clones; drop-site promotion runs BEFORE the isDuplicating finalize so the duplicate branch owns the drop"
  - "A missing press-time snapshot (transformSnapshot null) makes the promotion a no-op and the gesture keeps its plain-move undo — originals are never stranded (T-01)"

requirements-completed: [261130-qcb]

duration: 5min
completed: 2026-11-30
status: complete
uat: pending
---

# Quick 261130-qcb: Alt+drag duplicate at any point in the Editor paint Select gesture

**Alt is now honored at press (shipped), mid-drag and drop: an in-flight move converts live into a duplicate — originals snap back to their press-time positions, clones carry the dragged geometry, and one 'Duplicate N element(s)' undo removes them.**

## Performance

- **Duration:** ~5 min (19:07 → 19:12 CET)
- **Tasks:** 2/2
- **Commits:** 2 source commits (measured `git rev-list --count 391c5cdc6..HEAD` = 2)
- **Files modified:** 2 (1 created, 1 modified)

## Commits

| Commit | Message |
|--------|---------|
| b96e2e5d2 | test(261130-qcb-01): pin Alt+drag duplicate promotion contract in PaintOverlay |
| af512dda9 | feat(261130-qcb-02): promote Alt+drag to a duplicate at any point in the gesture |

## Accomplishments

### Task 1 — RED source-contract suite (TDD)

- New `PaintOverlay.altDragDuplicate.test.ts` (`.test.ts` — vitest collects only that pattern): a `region(startMarker, endMarker)` slicer (asserts both markers exist) and a `helperBody(name)` slicer (from `function <name>(` to the next `\n  function `). 10 cases pinning:
  - press-time path: the `handleSelectPointerDown` region keeps `if (e.altKey)`, calls `beginDuplicateGesture(`, and resets `hasDragged.current = false`; the helper body clones with `crypto.randomUUID()`, sets `duplicateCloneIds.current = cloneIds` and switches `paintStore.selectedStrokeIds.value = new Set(cloneIds)`;
  - mid-drag site: the move-branch region contains `e.altKey`, `!isDuplicating.current`, `hasDragged.current`, `promoteSelectDragToDuplicate(`, and the promotion call precedes the `const selected = paintStore.selectedStrokeIds.peek();` read;
  - drop site: the finalize region contains the same tokens and promotes before `if (isDuplicating.current)`;
  - helper law: `if (!transformSnapshot.current) return;`, `captureElementSnapshot(` < `restoreElementSnapshot(` < first `crypto.randomUUID()`, the selection/isDuplicating/cloneIds writes, the dirty + `paintVersion.value++` + FX-invalidate + `requestPreview()` tail, and scoped absence of `isDragging.current = true` and `pushAction(`;
  - the `Duplicate ${cloneIds.length} element(s)` description survives.
- RED run at HEAD: 9/10 failed for exactly the expected reasons (helpers absent, guard tokens absent); the single-undo-description pin passes by design (it pins a surviving law). No assertion was weakened.

### Task 2 — GREEN implementation

- `hasDragged` ref beside `isDuplicating`/`duplicateCloneIds`: true once the current select-drag has committed a non-zero delta.
- `beginDuplicateGesture(pointX, pointY, frameData, selected, layerId, frame)` placed immediately above `handleSelectPointerDown`, followed by `promoteSelectDragToDuplicate(layerId, frame)` — a pure extraction of the shipped press-time block (same order: clone loop, push clones, selection switch, isDuplicating/duplicateCloneIds, snapshot clones, transform layer/frame, drag start, dirty + preview). The caller keeps the `frameData` null guard and `setPointerCapture`.
- `promoteSelectDragToDuplicate`: snapshot guard -> frame fetch/null guard -> selection read/empty guard -> capture current dragged geometry -> restore originals from the press-time snapshot -> clone from the captured map with fresh UUIDs -> push -> selection switch -> isDuplicating/duplicateCloneIds -> re-snapshot clones -> transform layer/frame -> dirty + `paintVersion++` + FX invalidate + `requestPreview()`. No history write, no drag re-arm.
- Move branch (`handlePointerMove`): after the layer/frame null guard and before the selected-set read, set `hasDragged` on a non-zero delta and promote when `e.altKey && !isDuplicating.current && hasDragged.current` — this event's delta then moves the clones.
- Select finalize (`handlePointerUp`): the same gate (with `e.altKey`) after `dragLayerId`/`dragFrame`, before the `isDuplicating` finalize, so the drop takes the single duplicate undo branch.
- Truth-table rows hold by construction: press-time duplicate unchanged; mid-drag conversion live and once-per-gesture; drop-time conversion; plain move keeps 'Transform elements'; exactly one `Duplicate N element(s)` entry; zero-movement click never promotes.

## Deviations from Plan

No production-code deviations; the plan executed as written.

**Test-authoring correction (Task 1, no production code):** the promotion-helper body slice was first computed at describe-registration time, so RED surfaced as a single suite-collection error instead of per-law failures. The slice was moved into each `it` so every assertion fails independently with its own expected-reason message — closer to the plan's "all cases FAIL against HEAD". No assertion changed.

## Gate Results (verbatim, final tree)

1. **File scope:** `git diff --name-only 391c5cdc6..HEAD` → exactly `app/src/components/canvas/PaintOverlay.tsx` and `app/src/components/canvas/PaintOverlay.altDragDuplicate.test.ts`.
2. **Targeted suites:** `vitest run PaintOverlay.altDragDuplicate.test.ts paintVersionDisciplineContract.test.ts` → `Test Files 2 passed (2)` / `Tests 15 passed (15)`.
3. **Typecheck:** `pnpm -C app run typecheck` (`tsc --noEmit`) → exit 0.
4. **Full app suite (run mode):** `Test Files 474 passed | 2 skipped (476)` / `Tests 10048 passed | 1 skipped | 96 todo (10145)` → exit 0. No failures; no pre-existing failures to record.
5. **Grep gates (final tree, comment lines filtered):** `function beginDuplicateGesture` = 1 [EXPECT 1]; `function promoteSelectDragToDuplicate` = 1 [EXPECT 1]; `hasDragged` = 5 [EXPECT >= 5]; `e.altKey` = 4 [EXPECT 4]; `eyedropper` = 2 [EXPECT 2].
6. **Discipline:** no dev server or Tauri app started; `vitest run` only, never watch; no new imports; no brush/eraser/pen/shape/transform/colour-pick changes; diff confined to the two declared files.

## Live UAT Rows (PENDING — the artist runs these)

1. Select tool on a frame with a stroke selected; hold Alt and drag → duplicate drags, originals stay (shipped path, regression row).
2. Start a plain drag (no Alt), press Alt mid-drag → the clone detaches at that instant: originals snap back to where they were at press, the clone continues under the pointer. Release → exactly one Undo step named "Duplicate N element(s)" removes the clones.
3. Start a plain drag (no Alt), release the mouse WITH Alt held → same duplicate outcome at drop, one undo entry.
4. Plain drag with no Alt at any point → moves as today, Undo is "Transform elements".
5. Click a selected stroke without moving, with Alt pressed only at release → no duplicate (plain click behavior, no Duplicate entry).
6. Alt-click a selected stroke without moving → still duplicate-and-keep (shipped press-time behavior).

## Known Stubs

None.

## Threat Flags

None — threat register dispositions applied: T-261130-qcb-01 snapshot guard (promotion no-ops without the press-time snapshot, gesture keeps its plain-move undo); T-261130-qcb-02 `!isDuplicating.current` + `hasDragged.current` (once per gesture, never on a click); T-261130-qcb-03 promotion ordered before the `isDuplicating` finalize (single undo entry; move branch unreachable). No new input parsing, network, filesystem, persistence, dependency, or data flow.

## Issues Encountered

None. The full suite was fully green (the pre-existing `physicPaintBridge.test.ts` full-parallel flake recorded by 261130-lxs did not reproduce).

## Self-Check

- SUMMARY.md exists with `status: complete` (UAT `pending`).
- Both task commits exist on `dev` (`git merge-base --is-ancestor` verified: b96e2e5d2, af512dda9).
- Both declared files exist; the code diff is exactly those two files.
- Self-Check: PASSED

## Next Phase Readiness

The Editor paint Select tool now honors Alt at press, mid-drag and drop with live feedback and one undo entry. The six live UAT rows are handed to the artist as PENDING (project rule: no done before UAT). Nothing else is blocked.

---
*Quick: 261130-qcb*
*Completed: 2026-11-30 (automated gates green; live UAT pending)*
