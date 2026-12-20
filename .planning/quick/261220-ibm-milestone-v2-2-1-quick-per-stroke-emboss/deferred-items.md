# Deferred items — quick 261220-ibm

Out-of-scope findings logged per executor scope boundary; not caused by this quick.

| File | Failure | Notes |
| --- | --- | --- |
| `app/src/components/physic-paint/.../projectIoFailureDialog.test.ts` | autoSave wiring pin expects 2 `reportLatchedIoFailure` calls, gets 1 | `autoSave.ts` last touched by unrelated commit `6e64c966e`; pre-existing |
| `app/src/components/physic-paint/.../PhysicsPaintReferenceGhost.test.ts` | 8 tests fail with `scratchCtx.getImageData is not a function` | pre-existing; test-harness scratch context |

The app diff of this quick is a single comment line in `MediumSettingsPanel.tsx`, so neither failure can be caused by this plan.
