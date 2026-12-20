# Deferred items — quick 261220-owk

Out-of-scope findings logged per executor scope boundary; not caused by this quick.

| File | Failure | Notes |
| --- | --- | --- |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` | 8 tests fail with `TypeError: scratchCtx.getImageData is not a function` (PhysicsPaintReferenceGhost.ts:119 / line 230 in drawReferenceGhost) | pre-existing; test-harness scratch context |
| `app/src/lib/projectIoFailureDialog.test.ts` | 1 test fails: wiring pin expects 2 `reportLatchedIoFailure` calls in `src/lib/autoSave.ts`, only one call site exists (line 40) | `autoSave.ts` last touched by unrelated pre-existing commit `6e64c966e` ("fix: defer Studio autosave while painting (studio-paint-1s-stall)"); pre-existing |

Both files and their sources are byte-identical between base `a1ca9bf34` and HEAD of this plan (verified with `git diff`), so neither failure can be caused by this quick.
