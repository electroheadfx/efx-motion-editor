# Deferred items — quick 261220-f3y (Photo not wet-paint pickup)

## Pre-existing failures discovered during Task 2 (out of scope, NOT fixed)

### 1. `src/lib/projectIoFailureDialog.test.ts` — autoSave wiring pin counts 1 `reportLatchedIoFailure` call instead of 2

- **Kind:** pre-existing defect (base HEAD `b4b1dada6`)
- **Error:** `AssertionError: expected 1 to be 2` at `src/lib/projectIoFailureDialog.test.ts:155:58` —
  `countCalls(source, 'reportLatchedIoFailure')` on `src/lib/autoSave.ts` is 1, the test expects 2.
- **Baseline evidence:** `app/src/lib/autoSave.ts` and the test file are unchanged between base
  `b4b1dada6` and HEAD (`git diff b4b1dada6..HEAD` touches neither; `git status` clean for both).
  `app/src/lib/autoSave.ts` last changed by `6e64c966e fix: defer Studio autosave while painting
  (studio-paint-1s-stall)` (ancestor of base) and now has a single call site
  (`reportLatchedIoFailure('save', error)` at line 40). Fails in isolation:
  1 failed | 14 passed (15).
- **Scope decision:** no file in 261220-f3y's diff imports autoSave.ts or is imported by it —
  pre-existing, logged, not fixed (deviation-rule scope boundary).
- **Follow-up suggestion:** reconcile the second save-path report site in `autoSave.ts` (or update
  the wiring pin) in a dedicated quick.

### 2. `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` — 8 tests fail: `scratchCtx.getImageData is not a function`

- **Kind:** pre-existing defect (base HEAD `b4b1dada6`)
- **Error:** `TypeError: scratchCtx.getImageData is not a function` at
  `src/components/physic-paint/roto/physicsPaintReferenceColorGrade.ts:228:28`
  (`drawReferencePlacementGraded`), reached from `drawReferenceGhost`
  (`PhysicsPaintReferenceGhost.ts:119`). The test's `FlatRecordingContext` stub (test file ~line 200)
  has no `getImageData` / `createImageData`. Fails in isolation: 8 failed | 9 passed (17).
- **Baseline evidence:** the test file and `physicsPaintReferenceColorGrade.ts` /
  `PhysicsPaintReferenceGhost.ts` are unchanged between base `b4b1dada6` and HEAD; their last
  commits (`c2a155646 feat(67): decal relief normal detail, lighting fold, AO and ghost preview`,
  `d7efdb478 feat(67): photo reference colour grade and painted-image auto-color`) are ancestors of
  base. `git show b4b1dada6:app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts
  | grep -c getImageData` = 0 (the stub lacks the method at base too) while the base color-grade
  module calls it. Neither file imports `@efxlab/efx-watercolor` (the dist rebuild cannot affect it).
- **Scope decision:** neither file is in 261220-f3y's diff — pre-existing, logged, not fixed.
- **Follow-up suggestion:** add `getImageData` / `createImageData` to the test's
  `FlatRecordingContext` stub (or gate the graded path) in a dedicated quick.

### 3. Non-reproducible app-suite flake (first run only)

- The first `pnpm --dir app exec vitest run` in Task 2 reported 3 failed files | 10 failed tests
  (520 passed | 2 skipped files); the rerun (`/tmp/f3y-app-suite.log`) and the isolated runs show
  only the 2 pre-existing files above (9 failed). The extra run-1 failure did not reproduce and was
  not captured — noted as an observed flake, not investigated further.
