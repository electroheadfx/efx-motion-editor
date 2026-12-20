# Deferred items — quick 261220-gs6

Pre-existing failures discovered while running the Task 3 full app gate
(`pnpm --dir app exec vitest run`). None are caused by this quick task's
changes (the failing source/test paths are untouched between the planner base
`f985e7e28` and HEAD — verified via `git diff f985e7e28 HEAD -- <paths>` =
empty). Out of scope per the scope boundary; NOT fixed here.

## 1. PhysicsPaintReferenceGhost.test.ts — 8 failures (`scratchCtx.getImageData is not a function`)

- **File:** `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`
- **Symptom:** the 8 `drawReferenceGhost` tests fail with
  `TypeError: scratchCtx.getImageData is not a function` at
  `app/src/components/physic-paint/roto/physicsPaintReferenceColorGrade.ts:228`.
- **Cause:** the photo-reference track's new-track defaults from quick
  261219-p9u-01 (`0c4a95363`, 2026-12-19) set `saturation: 0.1` and
  `contrast: 0.1` (`app/src/stores/efxPaintStore.ts:1310-1311`), a non-neutral
  colour grade, so the plain ghost routes through `drawReferencePlacementGraded`
  → scratch canvas → `getImageData`. The test's `FlatRecordingContext` /
  `FlatOffscreenCanvas` stubs define no `getImageData` / `createImageData`.
- **Suggested fix (separate task):** add `getImageData`/`createImageData` to
  the test's flat context stub, or pin a neutral grade in `makeTrackDocument`.

## 2. projectIoFailureDialog.test.ts — 1 failure (autoSave source pin)

- **File:** `app/src/lib/projectIoFailureDialog.test.ts:155`
- **Symptom:** `expect(countCalls(source, 'reportLatchedIoFailure')).toBe(2)`
  receives 1.
- **Cause:** `6e64c966e` (defer Studio autosave while painting) consolidated the
  autoSave save path; the source-pin test was not updated.
- **Suggested fix (separate task):** re-pin the expected call-site count (or the
  latch invariant) to match the deferred-autosave structure.

## 3. physicPaintBridge.test.ts — 1 flaky failure under full-suite load

- **File:** `app/src/lib/physicPaintBridge.test.ts` — `63-05 brush-tip realm
  channels > import round trip through the main realm > answers with the same
  operationId and publishes the catalog before the answer`
- **Symptom:** failed once in the full parallel run (file took 26 s); passes in
  isolation (222 passed, 1 skipped).
- **Suggested fix:** timing-sensitive test; investigate ordering/waits if it
  recurs.
