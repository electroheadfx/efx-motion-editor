# Deferred items — quick 261221-vac

Out-of-scope findings logged per executor scope boundary; not caused by this quick.

| File | Failure | Notes |
| --- | --- | --- |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` | 8 tests fail with `TypeError: scratchCtx.getImageData is not a function` (PhysicsPaintReferenceGhost.ts:119 / physicsPaintReferenceColorGrade.ts:228) | pre-existing; test-harness `FlatRecordingContext` scratch stub lacks `getImageData` / `createImageData` (logged in 261220-gs6 / 261220-ibm / 261220-f3y deferred-items) |
| `app/src/lib/projectIoFailureDialog.test.ts` | 1 test fails: wiring pin expects 2 `reportLatchedIoFailure` calls in `src/lib/autoSave.ts`, only one exists (line 40) | `autoSave.ts` last touched by unrelated commit `6e64c966e`; pre-existing (logged in 261220-gs6 / 261220-ibm / 261220-f3y deferred-items) |

Both files and their sources are byte-identical between base `feafa2335` and HEAD of this plan (`git diff feafa2335..HEAD` touches neither path), so neither failure can be caused by this quick.
