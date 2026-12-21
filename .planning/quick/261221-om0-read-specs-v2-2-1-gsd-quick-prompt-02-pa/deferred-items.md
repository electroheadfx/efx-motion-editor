# Deferred items — quick 261221-om0

Out-of-scope failures discovered while running the Task 3 full gate matrix
(`pnpm --dir app exec vitest run`). None touch code modified by this quick
(our diff is entirely `packages/efx-watercolor/**` + `.claude/skills/**`).
Not fixed here per the executor scope boundary.

## Pre-existing app test failures

1. `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`
   (8 of 17 tests fail, deterministic in isolation) —
   `TypeError: scratchCtx.getImageData is not a function` at
   `app/src/components/physic-paint/roto/physicsPaintReferenceColorGrade.ts:228`
   (`drawReferencePlacementGraded`, graded scratch-canvas path added by
   `d7efdb478 feat(67): photo reference colour grade and painted-image auto-color`).
   The test's `FlatRecordingContext` / `FlatOffscreenCanvas` stub (installed via
   `vi.stubGlobal('document', ...)`) has no `getImageData` / `createImageData`,
   so every call that reaches the non-neutral colour-grade branch throws.
   Fix direction: teach the fake 2D context `getImageData` / `createImageData` /
   `putImageData` (or make the test grade neutral) — app test-side only.

2. `app/src/lib/projectIoFailureDialog.test.ts` (1 of 15 tests fails) —
   `wiring pin: no save/open failure path is console-only > autoSave.ts
   reports a latched failure at BOTH save call sites and clears the latch on a
   recorded save` — `expected 1 to be 2` for `countCalls(source,
   'reportLatchedIoFailure')` in `app/src/lib/autoSave.ts`.
   `autoSave.ts` was last touched by `6e64c966e fix: defer Studio autosave while
   painting (studio-paint-1s-stall)`; the source-pin count was not updated with
   that change. Fix direction: reconcile the pin with the current two-site
   call shape (or restore the second report site) — app test/source only.

## Flake observed

- The first full `pnpm --dir app exec vitest run` reported 3 failed files /
  10 failed tests; the second run reported 2 failed files / 9 failed tests
  (the two above). The extra failure was not reproduced (the production
  `viteBuild.test.ts` passed on the second run). No action taken.

## Gate result impact

`pnpm --dir app exec vitest run`: 11251 passed, 9 failed (the two pre-existing
files above), 1 skipped, 96 todo. Everything else in the matrix is green
(package build/check, package vitest 1658 passed, app tsc --noEmit, tooth-burial
probe assertions OK, neutral-identity compare PASS, 8-response calibration
confirmed).
