# Deferred items — quick 261209-ndg

## Pre-existing full-app-suite failures (out of scope, proven pre-quick)

Measured with `pnpm --dir app exec vitest run` on this quick's commits: 4 failed /
10258 passed (the 4 below). All are pre-existing and documented by quick
261208-h8g's deferred-items.md, which re-proved them at its own base
`045acbc49` (temporary worktree, same failures) and traced their provenance.
Nothing this quick touches appears among them.

| File | Failing test | Cause | Provenance |
|---|---|---|---|
| `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts` | "names a retired AQTL body instead of reporting watercolor corruption (WR-12)" | the codec rejects its own fixture ("point count exceeds the remaining body bytes") | failing pin introduced by `236a5583e` (AQTL v5 hidden marker); app-only module graph |
| `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts` | 2 WR-12 AQTL cases ("retires inner AQTL versions 1-2…", "restores a genuine v3 body…") | same AQTL fixture drift | same |
| `app/src/components/physic-paint/view/brushGroupMedium.test.ts` | "a cross-group pick of Pen lands the acrylic record then the Pen bag" | Pen record `sizePx` 10 → 12 in `b528e6f5db`; the test still expects `aquarellePaintCanonicalFromPx(10)` | `b528e6f5db` |

The `physicPaintBridge.test.ts` load flake listed by h8g did not fire in this
quick's full run. Everything this quick touches is green: the focused app
suites (28 + 35 tests), the focused package suites (51 tests), the full
package suite (1366 passed / 8 skipped), app typecheck and the package
check/build.
