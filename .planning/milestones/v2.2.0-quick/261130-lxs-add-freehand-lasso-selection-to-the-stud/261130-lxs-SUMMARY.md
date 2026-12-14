---
phase: 261130-lxs
plan: 01
subsystem: ui
tags: [studio, select-mode, lasso, freehand-selection, point-in-polygon, signals, preact, quick]

requires:
  - phase: quick-261024-mz5
    provides: the shared ScriptStrokeOverlay select surface (click/Cmd/Shift selection set, drag-move ghost, transform handles, batch callbacks)
  - phase: quick-261023-g4p
    provides: the ONE shared script-edition overlay leaf and its port contract
  - phase: quick-261029-eur
    provides: the Eraser lift ribbon's listed hit radius the lasso reuses as its inflation radius

provides:
  - Pure freehand-lasso containment law (`strokeFootprintInsideLoop`) — reused even-odd `pointInPolygon` plus half-brush-size inflation, closing edge included, 3-point minimum
  - "`lassoSelect` optional edition-port member, the `scriptStrokeLasso` preview signal with its compare-then-write setter, and the ONE `commitScriptStrokeLassoSelection` commit helper"
  - The aquarelle lasso adapter over the shipped listing (frame/deleted/type-filter scope; paint = size/2, lift = listed ribbon radius; vector strokes included)
  - The empty-press lasso gesture in `ScriptStrokeOverlay` with a dashed preview polyline, pointerdown-captured modifiers, 3px click fallback, and a capture-phase Escape that consumes only a live lasso drag

affects: [studio-select-surface, aquarelle-stroke-selection, script-stroke-edition, stroke-settings-band]

actuals:
  tokens: 18839
  tasks: 3
  commits: 3
  plan_head_before: bf604a4777c9ef1910ed02c2b943d689ed0d48dd
  plan_head_after: ae0864d3aef6c9fb339c9bee2503d6f9c14c9b13

tech-stack:
  added: []
  patterns:
    - "Lasso preview is a display-only module signal written only by pointermove and read only by the overlay leaf — the shipped drag/transform ghost pattern, never an effect"
    - "The ONE armed-lasso Escape listener lives in a module slot; a fresh arm removes any listener a discarded overlay left behind, and the handler validates live lasso state (the preview signal) before consuming a key"
    - "Capability-gated gesture: `port.lassoSelect === undefined` leaves the shipped empty-press byte-identical, so every existing port and test stub keeps its behaviour"

key-files:
  created:
    - app/src/components/physic-paint/view/scriptStrokeLasso.ts
    - app/src/components/physic-paint/view/scriptStrokeLasso.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts
  modified:
    - app/src/components/canvas/transformHandles.ts
    - app/src/components/physic-paint/view/scriptStrokeEdition.ts
    - app/src/components/physic-paint/view/scriptStrokeEdition.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx

key-decisions:
  - "Containment is the REUSED `pointInPolygon` (one readonly widening, verdicts unchanged) plus the shipped `distanceToSegmentPx` inflation test — no second polygon or distance law; the closing edge is tested like every other edge"
  - "Inflation is the visible half-footprint: paint = recorded size / 2 (absent/size 0 => perimeter law only, never 'everything outside'); Eraser/lift = the listed `hitRadiusPx` floored at `MIN_STROKE_PAD_PX`, reusing the ribbon law rather than inventing a radius"
  - "The overlay asks the module for inside ids (`lassoSelect`) and never lists or resolves stroke geometry itself; the aquarelle adapter runs the SAME listing/hit scope (frame, non-deleted, active type filter) and includes vector strokes"
  - "The gesture mode is captured at pointerdown from the THREE empty branches (Cmd/Ctrl => toggle, Shift => add, else replace); the additive stroke-hit early returns and Alt branches stay byte-identical"
  - "Sub-threshold releases apply the shipped click law directly (`clearScriptStrokeSelection` for replace, keep for additive) with no re-hit-test — the press already established empty"
  - "Esc consumes only a LIVE lasso drag (the preview signal is the live state): key check first, then gesture identity + preview; a detached handler drops itself and passes the key through instead of swallowing one Escape; a fresh arm replaces any stale listener before registering"
  - "A crossed release under `LASSO_MIN_LOOP_POINTS` (3) returns before calling the adapter, so an empty loop can never clear a replace selection"

requirements-completed: [261130-lxs]

duration: 21min
completed: 2026-11-30
status: complete
uat: pending
---

# Quick 261130-lxs: Freehand lasso selection on the Studio Move/Edit Select surface

**Press empty, draw a dashed amber loop, release — every stroke of the current edit frame whose whole visible footprint lies inside the loop joins the selection under the shipped click modifiers (plain replaces, Shift adds, Cmd/Ctrl toggles).**

## Performance

- **Duration:** ~21 min (15:54:38 → 16:15 CET)
- **Tasks:** 3/3
- **Commits:** 3 source commits (measured `git rev-list --count bf604a477..HEAD` = 3)
- **Files modified:** 9 (6 modified, 3 created)

## Commits

| Commit | Message |
|--------|---------|
| 09aaefad7 | feat(261130-lxs-01): add the pure lasso containment law |
| cef1d596f | feat(261130-lxs-02): add the shared lasso preview/commit seam and the aquarelle adapter |
| ae0864d3a | feat(261130-lxs-03): arm the freehand lasso from the empty-press overlay gesture |

## Accomplishments

### Task 1 — The pure lasso containment law (TDD)

- `transformHandles.ts`: ONE signature widening — `pointInPolygon(point, polygon: readonly Point[])`; the ray-casting body is untouched and every verdict unchanged (the lasso passes its readonly loop).
- New `scriptStrokeLasso.ts`: `strokeFootprintInsideLoop(pointsPx, radiusPx, loopPx)` — every stroke point must be inside the even-odd polygon AND at least `radiusPx` from every loop edge (closing edge included; `distanceToSegmentPx` reused from the edition module). Degenerate input never selects: < 3 loop points, empty stroke, or a non-finite coordinate => false. Radius 0/absent/non-finite = centerline law only.
- New `scriptStrokeLasso.test.ts`: 15 cases — convex/concave/bow-tie even-odd verdicts (hand-computed), one-point-outside rejection, inflation (`(5,50)` excluded at radius 10, included at radius 3; `(50,95)` excluded at 10), degenerate loops/strokes/NaN, `LASSO_MIN_LOOP_POINTS === 3`, and the readonly-polygon signature pin.

### Task 2 — The shared preview/commit seam and the aquarelle lasso adapter (TDD)

- `scriptStrokeEdition.ts`: `ScriptStrokeLassoMode = 'replace' | 'add' | 'toggle'`; `scriptStrokeLasso` signal + `setScriptStrokeLasso` (elementwise compare-then-write, copy-on-write) + `clearScriptStrokeLasso`; `commitScriptStrokeLassoSelection(ids, mode)` (finite ids deduped into a Set FIRST, then replace/union/symmetric-difference with `sameSelection` compare-then-write — one flip per enclosed id however many times listed); `setScriptSelectMode(false)` now also clears the preview; optional `lassoSelect?(loopPx, playFrame, size)` port member documented as capability-gated.
- `aquarelleStrokeSelection.ts`: `lassoSelectAquarelleStrokes(loopPx, playFrame, size, filter = live)` maps the SHIPPED listing through `strokeFootprintInsideLoop` — paint radius = recorded `size` / 2, lift radius = listed `hitRadiusPx` (always ≥ `MIN_STROKE_PAD_PX`); the port spread carries `lassoSelect`, so Studio/watercolor call sites needed ZERO edits.
- Pins: 22 new cases across the two suites — preview seed-then-subscribe 1000 identical writes notify zero, changed point notifies once, idempotent clear, copy-on-write, leaving select clears; replace/add/toggle commit laws incl. toggle `{7,9}` + `[9,11]` => `{7,11}`, one notification per real commit, the optional port member compiles/callable; adapter inside/out, inflation, deleted/other-frame scope, type filter (lift/paint/all), live-filter default, vector stroke included, lift-vs-paint radius law, < 3-point and far-away loops.

### Task 3 — The empty-press lasso gesture, its dashed preview and the Esc discard (TDD)

- `ScriptStrokeOverlay.tsx`: `ScriptLassoGesture` joins the union (captured mode, start, mutable points seeded with the press point, `started`, Esc listener ref); the preview signal is read beside the drag/transform reads (narrow leaf; the mount-condition line is byte-identical). Empty presses arm the lasso from all THREE empty branches (Cmd/Ctrl => toggle, Shift => add, plain => replace) only when `port.lassoSelect` exists. Pointermove past the 3px threshold pushes the point and writes ONLY the preview; pointerup disarms, clears the preview, applies the click law under the threshold, else pushes the release point, requires 3 points, calls `lassoSelect` ONCE and commits once. `pointercancel` discards the same way. A capture-phase window `keydown` listener consumes Escape only while its own gesture is current AND the preview is live, then discards; a detached handler self-removes and passes the key through; a module slot guarantees one armed listener. The dashed polyline (`script-stroke-lasso-preview`, `#f59e0b`, 1.5, `6 4`, non-scaling, no fill) renders from 2 points.
- New `ScriptStrokeOverlay.lasso.test.ts`: 17 cases — arm writes nothing, sub-threshold nothing/click law (plain clears; Shift/Cmd/Ctrl keep), preview-only writes + polyline props, ONE adapter call with press+drawn+release, replace/add/toggle and pointerdown-modifier capture, < 3-point crossed release commits nothing, Esc consume/clear/no-commit, non-Escape pass-through keeping the gesture live, sub-threshold Escape self-disarm, orphan-after-leaving-Select self-removal + pass-through, fresh arm replaces a stale listener (stale Escape cannot clear a live preview), pointercancel discard, stroke-press drag-move intact, Cmd/Shift/Alt stroke branches intact, Alt+empty early return, port-without-`lassoSelect` byte-identical click, and source pins (one preview testid, mount line, capture calls, no hooks, no listing/geometry import).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The RED harness needed `style: {}` on the pointer `currentTarget`**
- **Found during:** Task 3 RED run
- **Issue:** Every move dispatched after a gesture was discarded (or with no gesture at all) reaches the shipped hover-cursor branch, which writes `(event.currentTarget).style.cursor`; the copied VectorPathOverlay harness stub had no `style`, so the throw masked the real assertions.
- **Fix:** Added `style: {}` to the `pointerEvent` currentTarget stub (the shipped overlay legitimately writes the cursor when no gesture owns the pointer).
- **Files modified:** app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts
- **Commit:** ae0864d3a

**2. [Test correction] The orphan-Esc test over-asserted a stale release commit**
- **Found during:** Task 3 GREEN run
- **Issue:** The case dispatched a pointerup through the stale handler after leaving Select and expected no adapter call. In the app the overlay has unmounted, so the element is detached and cannot receive that release; the gesture's real fate is the unmount's (the shipped disarm already cleared the preview and selection). Also, leaving Select clears the selection by the shipped disarm law, so the expected `[5]` was wrong.
- **Fix:** The case now pins the advisory's actual law — the detached handler removes itself, passes Escape through untouched, and writes nothing (preview stays null, selection stays as the disarm left it). No production code changed.
- **Files modified:** app/src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts
- **Commit:** ae0864d3a

### Design notes (advisory-driven, no scope change)

- Checker advisory 2 is implemented as: (a) the Esc handler validates LIVE lasso state (`scriptStrokeLasso.peek() !== null`) plus gesture identity before consuming; (b) a module-level "one armed listener" slot makes a fresh arm remove any listener a discarded overlay left behind, so an orphan can never swallow or steal a later gesture's Escape. This is slightly stronger than the plan's one-line "remove itself" wording — it also closes the cross-arm stale-listener window.
- Consequence, pinned: a sub-threshold armed press passes Escape through and disarms itself (the plan consumes Escape "during the drag", i.e. once the loop is live). The release then still applies the shipped click law.

---

**Total deviations:** 2 (1 blocking harness fix, 1 test correction). No production-code deviation from the plan's laws.

## Gate Results (verbatim, final tree)

1. **File scope:** `git diff --name-only bf604a477..HEAD` → exactly the 9 declared files; `git status --short` shows only this SUMMARY (docs left uncommitted for the orchestrator).
2. **Typecheck:** `pnpm --dir app run typecheck` → `tsc --noEmit` exits 0.
3. **Task 3 gate:** `vitest run ScriptStrokeOverlay.lasso.test.ts VectorPathOverlay.test.ts PhysicsPaintStudio.test.ts` → `Test Files 3 passed (3) — Tests 581 passed (581)`.
4. **Targeted six suites:** `Test Files 6 passed (6) — Tests 753 passed (753)` (lasso 15, edition 38, overlay lasso 17, aquarelle selection 119, VectorPathOverlay 103, Studio 461).
5. **Full app suite:** `Test Files 1 failed | 472 passed | 2 skipped (475)` / `Tests 1 failed | 10032 passed | 1 skipped | 96 todo (10130)`. The ONLY failure is `src/lib/physicPaintBridge.test.ts > 63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` — the file is untouched by this plan and the suite passes in isolation (186 passed | 1 skipped), so it is a pre-existing full-parallel flake; recorded, not fixed (per the plan's instruction).
6. **Grep baselines (final tree):** `polygon: readonly Point[]` in transformHandles.ts = 1 [EXPECT 1]; `pointInPolygon(` in scriptStrokeLasso.ts = 1 [EXPECT 1]; `lassoSelect?(` in scriptStrokeEdition.ts = 1 [EXPECT 1]; `lassoSelect:` in aquarelleStrokeSelection.ts = 1 [EXPECT 1]; `data-testid="script-stroke-lasso-preview"` in ScriptStrokeOverlay.tsx = 1 [EXPECT 1]; `listSelectableAquarelleStrokes` in the overlay = 0 [EXPECT 0]; `useEffect|useSignal|useState` in the overlay = 0 [EXPECT 0].
7. **Discipline:** no dev server started; `vitest run` only, never watch; no engine/record/mutation module imported by the overlay; selection-only (no script mutation, no AQTL/cache/stack/hit-test change, no undo entry).

## Live UAT Rows (PENDING — the artist runs these)

1. Enter Select (A) on a frame with several painted strokes; press on empty canvas and drag a loop around some of them: a dashed amber loop follows the pointer and, on release, exactly the fully-enclosed strokes are selected.
2. A stroke poking out of the loop is NOT selected; a thin stroke hugging the inside of the loop edge is NOT selected (half-brush-size inflation law); a stroke comfortably inside is selected.
3. Shift-drag adds the enclosed strokes to the existing selection; Cmd/Ctrl-drag toggles each enclosed stroke (selected ones drop out).
4. A press-and-release under 3px on empty canvas still clears (plain), and with Shift/Cmd still keeps the selection.
5. Esc during the drag discards the loop and leaves the selection untouched; the next pointer release commits nothing. Releasing outside the canvas (pointercancel) behaves the same.
6. A drag that starts ON a stroke still moves the selection (the shipped ghost); a handle drag still transforms; Alt+click on a stroke still deletes.
7. With the Eraser (lift) filter active on a frame with eraser strokes, a loop selects only fully-enclosed eraser ribbons (the listed ribbon radius law); with a vector stroke inside a loop, the vector stroke joins the selection.
8. Nothing else changes: painting, hit-testing, the stroke list, stack positions, undo history (a lasso adds NO undo entry) and the rendered artwork.

## Known Stubs

None.

## Threat Flags

None — the lasso is selection-only. T-261130-lxs-01: the commit path is the same compare-then-write selection signal the clicks use, pinned to never call the move/delete callbacks; T-261130-lxs-02: containment runs once per released gesture with per-point early exits; T-261130-lxs-03: non-finite stroke points fail containment, loops under 3 points commit nothing, and ids are filtered finite + deduped before the one write. No new input parsing, network, filesystem, persistence, dependency, or data flow.

## Issues Encountered

- Pre-existing full-suite flake recorded above (`physicPaintBridge.test.ts`, untouched by this plan; passes in isolation).
- The harness `useRef` mock returns a fresh `{ current }` per render, so every gesture case dispatches down/move/up through the SAME rendered tree and re-renders only for DOM assertions — a deliberate harness discipline, documented inline.

## Self-Check

- SUMMARY.md exists with `status: complete` (UAT `pending`).
- All 3 task commits exist on `dev` (`git merge-base --is-ancestor` verified: 09aaefad7, cef1d596f, ae0864d3a).
- All 9 declared files exist; the diff is exactly those 9 files.
- Self-Check: PASSED

## Next Phase Readiness

The Studio Select surface now offers loop selection end-to-end: a pure containment module, one optional port member with the aquarelle adapter, and one gesture path in the shared overlay. The eight live UAT rows are handed to the artist as PENDING (project rule: no done before UAT). Nothing else is blocked.

---
*Quick: 261130-lxs*
*Completed: 2026-11-30 (automated gates green; live UAT pending)*
