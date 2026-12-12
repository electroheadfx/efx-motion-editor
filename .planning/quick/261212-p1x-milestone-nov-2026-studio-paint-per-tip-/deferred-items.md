# Deferred items — quick 261212-p1x

## Pre-existing full-app-suite failures (out of scope, proven pre-existing)

Measured with `pnpm --dir app exec vitest run` at this quick's HEAD (4 failed | 10324
passed). All are already documented by quick 261208-h8g's deferred-items.md and
untouched by this quick (their files carry no diff from this quick's base).

| File | Failing test | Cause | Provenance |
|---|---|---|---|
| `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts` | "names a retired AQTL body instead of reporting watercolor corruption (WR-12)" | the codec rejects its own fixture | failing pin introduced by `236a5583e` (AQTL v5 hidden marker) |
| `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts` | 2 WR-12 AQTL cases | same AQTL fixture drift | same |
| `app/src/components/physic-paint/view/brushGroupMedium.test.ts` | "a cross-group pick of Pen lands the acrylic record then the Pen bag" | the Pen 1B bag lands `sizePx: 12` since `9aafda1d4`; the test still expects `aquarellePaintCanonicalFromPx(10)` | `9aafda1d4` |
| `app/src/lib/physicPaintBridge.test.ts` | "answers with the same operationId and publishes the catalog before the answer" | ~20 s timeout under full-suite CPU contention; passed in isolation twice at this HEAD (192 passed / 1 skipped) | known load flake |

Today's full-run failure set matches exactly; no failure touches a file this quick changed.

## Noted, not fixed

- `scripts/gen-tip-clones.mjs` `parseArgs`: the `--amplitude` UsageError message template
  references the helper function (`next`) instead of the parsed value, so the "got" part
  always prints the same token. Cosmetic (dev-only script); the `--self-test` is green.

Everything this quick touches is green: focused Task 1 package suite and Task 2/3 app
suites, the script self-test, the package suite (1441 passed / 8 skipped), package
type-check + dist build, app typecheck, Rust `brush_library` suite (32 passed).
