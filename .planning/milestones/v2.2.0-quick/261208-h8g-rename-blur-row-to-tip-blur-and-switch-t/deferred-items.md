# Deferred items — quick 261208-h8g

## Pre-existing full-app-suite failures (out of scope, proven pre-quick)

Measured with `pnpm --dir app exec vitest run` on this quick's commits and re-proven
at the quick base `045acbc49` (temporary worktree, same failures). All are documented
by quick 261207-hnq's deferred-items.md and untouched by this quick.

| File | Failing test | Cause | Provenance |
|---|---|---|---|
| `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts` | "names a retired AQTL body instead of reporting watercolor corruption (WR-12)" | the codec rejects its own fixture ("point count exceeds the remaining body bytes") | failing pin introduced by `236a5583e` (AQTL v5 hidden marker); app-only module graph |
| `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts` | 2 WR-12 AQTL cases ("retires inner AQTL versions 1-2…", "restores a genuine v3 body…") | same AQTL fixture drift | same |
| `app/src/components/physic-paint/view/brushGroupMedium.test.ts` | "a cross-group pick of Pen lands the acrylic record then the Pen bag" | Pen record `sizePx` 10 → 12 in `b528e6f5db`; the test still expects `aquarellePaintCanonicalFromPx(10)` | `b528e6f5db` |
| `app/src/lib/physicPaintBridge.test.ts` | "answers with the same operationId and publishes the catalog before the answer" | 20 s timeout under full-suite CPU contention (the test's own comment names the load); passes in isolation (191 pass / 1 skip) | known load flake, noted by quick 261207-hnq |

The previous quick also listed `aquarelleBrushCatalog` (manifest 24 vs 23 since
`222a973c1`); it is green at this quick's base and at this quick's HEAD.

Everything this quick touches is green: the focused app pair (24 tests), the
package `solidTuning.test.ts` (25 tests), `MediumSettingsPanel.test.tsx` (10 tests),
the full package suite (1345 passed / 8 skipped), app typecheck and the package
check/build.
