---
phase: 261211-gp1
plan: 01
subsystem: studio-paint
tags: [preact, signals, vector-path, path-edit, lazy-conversion, draft-parity, stroke-settings]

# Dependency graph
requires:
  - phase: 62-02
    provides: painted-curve entry/classification and the ONE shipped conversion writer (beginAquarellePathEdit)
  - phase: 61-17
    provides: the dependency-free vector session latch leaf (vectorPathLatches) re-exported by vectorPathSession
provides:
  - pendingPathEditAnchors — the ONE session latch holding the entry-time conversion that has NOT been written
  - write-free enterPaintedCurve (arm -> WR-03 re-read -> fit -> store the pending conversion -> open)
  - record-first overlay resolution with the latch as fallback (spine/anchors/handles/draw, drags, Delete/Backspace)
  - latch clear in exitPathEdit and after the first successful commit
  - the pending Spline in the stroke-settings Curve tab and Curve row
affects: [vector path editing, stroke settings dialog, Draft clean exit, painted-curve entry]

# Actuals (#2632) — pairs with the plan's estimate to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 10651
  tasks: 2
  commits: 4
  plan_head_before: 3509485db41fd3f60bbd5b189c8e4073a84bb912
  plan_head_after: 15d768050fc8599ff0005b8a26cae472fc016a31

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Session-only pending latch: the view entry stores the fitted conversion; the first real write clears it (compare-then-write)"
    - "Record-first edit target: the record's anchors always win; the latch fills only the open target's missing anchors"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/view/vectorPathLatches.ts
    - app/src/components/physic-paint/view/vectorPathLatches.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/engine/VectorPathOverlay.tsx
    - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts

key-decisions:
  - "D-gp1-01 view-only entry: enterPaintedCurve arms the durable base, re-reads the record, fits + simplifies, stores the pending conversion and opens the session — no writer call"
  - "D-gp1-02 ONE latch in the dependency-free leaf: type-only payload import, re-exported by vectorPathSession (byte-identical), every writer compare-then-write"
  - "D-gp1-03 record-first overlay: the pending latch supplies anchors only when the matched target's record anchors are empty; pendingTarget.curveMode drives the drawn Spline"
  - "D-gp1-04 shipped first write: the commit is unchanged apart from clearing the latch after a non-null beginAquarellePathEdit result (a null id keeps it for retry)"
  - "D-gp1-05 pure exit: exitPathEdit drops the latch with the id and the anchor selection — open then close writes nothing"
  - "D-gp1-06 pending display: the Curve tab/row read the SAME latch via pendingCurve + shownCurveMode; record-only Vertex rows stay record-gated and the Bézier press stays the shipped anchorless no-op"

requirements-completed: [261211-gp1]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Opening path edit on an anchorless painted stroke writes nothing (no re-bake, no dirty, no undo entry); the first gesture commits the shipped conversion and closes without a gesture leaves the record anchorless"
    requirement: "261211-gp1"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#quick 261211-gp1 — enters path edit write-free"
      - kind: unit
        ref: "app/src/components/physic-paint/engine/VectorPathOverlay.test.ts#quick 261211-gp1 — the pending lazy conversion"
      - kind: unit
        ref: "app/src/components/physic-paint/view/vectorPathLatches.test.ts#quick 261211-gp1 — the pending lazy conversion"
        status: pass
    verification:
      - kind: manual
        ref: "Artist Studio UAT — approved 2026-12-11"
        status: pass
    human_judgment: true
    rationale: "The write-free entry, the single Live re-bake vs the one Draft deferred dirty, and the Draft clean exit after an untouched open/close are only observable in the running Studio; artist UAT APPROVED (artist) 2026-12-11 — all five rows confirmed."
  - id: D2
    description: "Stroke settings shows the pending Spline in the Curve tab/row for the path-edit stroke while every record-only Vertex row stays hidden and a Bézier press stays inert"
    requirement: "261211-gp1"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts#quick 261211-gp1 — the pending Spline in the Curve tab"
        status: pass
    verification:
      - kind: manual
        ref: "Artist Studio UAT — approved 2026-12-11"
        status: pass
    human_judgment: true
    rationale: "The visual Curve tab/row and the record untouched by a Bézier press needed the artist's live check; artist UAT APPROVED (artist) 2026-12-11 — the pending Spline shows and the Bézier press leaves the record untouched."

# Metrics
duration: 7min
completed: 2026-12-11
status: complete
---

# Quick 261211-gp1: Lazy path-edit conversion Summary

**Opening Edit path on an anchorless painted stroke is now a pure view entry — the fitted Spline waits in one session latch until the first real gesture writes the shipped conversion; open-then-close leaves the record and the Draft clean exit untouched**

## Performance

- **Duration:** 7 min (2026-12-11T11:12:54Z → 2026-12-11T11:19:50Z)
- **Started:** 2026-12-11T11:12:54Z
- **Completed:** 2026-12-11T11:19:50Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments

- `pendingPathEditAnchors` added to the dependency-free latch leaf (type-only payload import; `vectorPathSession` untouched and byte-identical, re-exports by identity); `setPendingPathEditAnchors` is compare-then-write; `exitPathEdit` drops the latch with the id and the anchor selection.
- `enterPaintedCurve` is write-free: arm -> WR-03 re-read -> fit + simplify -> store the pending conversion -> open the session. No `beginAquarellePathEdit`, no re-bake, no `setDraftPixelsDirty`, no undo entry at entry; the two shipped refusals keep their fixed copy.
- `commitAquarelleVectorPathEdit` keeps its guards, converting derivation, Spline mint, ONE `beginPathEditApply`, ONE `runAquarelleScriptRebake` and the two ledger sites; the only addition clears the pending latch after a non-null edit id (a refused commit keeps it for retry).
- The overlay resolves the edit target from the record FIRST and falls back to the latch only when the matched target's record anchors are empty — the spine, anchors, handles, drags and Delete/Backspace read the pending skeleton with its Spline mode, and the shipped no-latch cases are unchanged.
- Stroke settings reads the same latch: the Curve tab and Curve row mount for the pending stroke through a combined `shownCurveMode` reading (record reading wins; the latch supplies Spline only when the record has no vector reading); Vertex size/corner/colour stay record-gated; the single `bundle.applyCurveMode?.` call site is untouched.

## TDD Evidence

**Task 1 RED** (`2107dea7e`, tests only): the tagged filter failed at HEAD on the missing signal (`sessionPendingPathEditAnchors` undefined — the identity test caught a degenerated false green and was fixed with `expect(pendingPathEditAnchors).toBeDefined()`), the missing store/clear pins, the missing overlay fallback literals, and the pending-skeleton render/keys behavior.

**Task 1 GREEN** (`c245485db`, source only): tagged filter green; 4 suites / 581 tests passed; `pnpm --dir app run typecheck` clean; `vectorPathSession.ts`, `aquarelleStrokeSelection.ts`, `aquarelleRecordState.ts` hash-equal to HEAD; the scope gate listed exactly the six Task-1 files.

**Task 2 RED** (`3d59bb454`, tests only): `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts -t "quick 261211-gp1"` — 3 failed / 3 passed: (1) the dialog import lacked `pendingPathEditAnchors`; (2) `curveTabAvailable` lacked the pending case; (3) the rendered sheet had no Curve tab for the pending stroke (`tab curve: expected undefined to be defined`). The three preservation pins (record-only gates, different-id latch, missing latch) passed at HEAD.

**Task 2 GREEN** (`15d768050`, source only): tagged filter green (6 passed / 69 skipped); the full verify ran 8 suites / 1038 tests green, typecheck clean, the three hash gates OK, and `git diff --name-only -- app` listed exactly the two Task-2 files.

## Task Commits

Each task was committed atomically (TDD: test -> feat per task):

1. **Task 1: Lazy conversion core** — `2107dea7e` (test) + `c245485db` (feat)
2. **Task 2: Stroke settings shows the pending Spline** — `3d59bb454` (test) + `15d768050` (feat)

**Plan metadata:** handled by the orchestrator (quick-task docs commit; this SUMMARY is not committed by the executor).

_Measured via the plan ledger: `git rev-list --count 3509485db41fd3f60bbd5b189c8e4073a84bb912..HEAD` = 4._

## Files Created/Modified

- `app/src/components/physic-paint/view/vectorPathLatches.ts` — `PendingPathEditAnchors` interface, `pendingPathEditAnchors` signal, `setPendingPathEditAnchors` (compare-then-write), cleared in `exitPathEdit`; header still zero-runtime-dependency (type-only payload import).
- `app/src/components/physic-paint/view/vectorPathLatches.test.ts` — new describe pinning the identity re-export, compare-then-write, exit clear and null-latch no-notify laws.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `enterPaintedCurve` rewritten to the write-free view entry; one latch clear after the first non-null edit id in the commit; docblocks updated.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — rewritten 62-02 entry pins (write-free order, forbidden writer/bake/dirty literals, unchanged refusals and deps) plus the commit-clear ordering pin.
- `app/src/components/physic-paint/engine/VectorPathOverlay.tsx` — record-first resolution with the latch fallback, `pendingTarget` draw branch (latch anchors + Spline), `handleVectorPathEditKey` latch fallback; header paragraph rewritten.
- `app/src/components/physic-paint/engine/VectorPathOverlay.test.ts` — pinned the source literals and the behavior (render, select-then-move drag, Delete) against a latch + anchorless record; the no-latch cases stay as pinned.
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` — `pendingCurve` derivation, `curveTabAvailable` extension, combined `shownCurveMode` reading for the mount gate / Mixed caption / active option; session import extended.
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts` — updated the four old-reading pins + session import pins; new describe with source pins and a bundle-stub behavior harness (pending Spline lit, Bézier commits once, unmatched/missing latch keeps the tab unavailable).

## Decisions Made

Followed the plan's decision trace D-gp1-01..06 as specified; no additional design decisions were needed during execution. Implementation details that mattered:

- The overlay resolution keeps the shipped record literals in place (record arm first) and adds a sibling latch arm, so every existing pin on the record path stays byte-identical.
- The dialog's combined reading is named `shownCurveMode` so the record reading (`curveModeReading`) and its pins stay untouched; only the mount gate, Mixed caption and active option read the combined value.

## Deviations from Plan

None - plan executed exactly as written for code. Process notes:

- The plan's `<output>` names `261211-gp1-01-SUMMARY.md`; this file is created at `261211-gp1-SUMMARY.md` per the orchestrator's constraint (it reads that path). Content otherwise mirrors the plan's output spec.
- The plan ledger (`gsd-plan-head-before-261211-gp1-01`) was missing on disk when Task 2 committed; it was reconstructed from the verified parent of the Task-1 RED commit (`3509485db…`), so the measured count covers all four plan commits.

## Artist Studio UAT — APPROVED (artist, 2026-12-11)

In the Studio app the user runs:

1. Live: paint a stroke, open Edit path — no re-render, no applying veil, no dirty, no undo entry; the skeleton with anchors and handles appears. Confirmed.
2. Drag one anchor — exactly ONE re-bake and the conversion lands (anchorless painted -> Spline vector); subsequent anchor edits behave as before. Confirmed.
3. Open then close untouched — the record stays anchorless (still a painted stroke), no undo entry. Confirmed.
4. Draft: opening the editor alone leaves the Draft clean exit instant; dragging one anchor arms the deferred dirty and Draft OFF re-bakes as today. Confirmed.
5. While pending, the stroke-settings Curve tab opens and the Curve row shows Spline lit; the vertex rows stay hidden; pressing Bézier changes nothing on the record. Confirmed.

**Status: APPROVED** — all five rows confirmed live by the artist (2026-12-11).

## Issues Encountered

- Task 1 RED: the latch-identity test initially degenerated to a false green (`undefined === undefined`); fixed by asserting `pendingPathEditAnchors` is defined first.
- Task 1 GREEN: the compare-then-write test initially counted one run because the setup store preceded the counting effect; fixed by priming the latch to null before creating the effect.
- Task 2: the behavior harness requires the production ordering `setAquarelleSelectMode(true)` BEFORE `enterPathEdit` + `setPendingPathEditAnchors`, because the Select entry edge clears any open edit (and with it the latch); encoded in the `enterPendingStroke` helper.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All eight affected suites (1038 tests) and `pnpm --dir app run typecheck` are green on `dev`; the three hash gates hold.
- Done: the write-free entry, the lazy conversion on the first gesture, the clean-exit anchorless record and the pending-Spline display are source-pinned and the artist Studio UAT is approved (2026-12-11); quick closed.

---
*Phase: 261211-gp1*
*Completed: 2026-12-11*

## Self-Check: PASSED

- SUMMARY: FOUND (`.planning/quick/261211-gp1-lazy-path-edit-conversion-opening-the-ed/261211-gp1-SUMMARY.md`)
- All 8 modified files: FOUND
- Commits: 2107dea7e, c245485db, 3d59bb454, 15d768050 — all ancestors of HEAD
