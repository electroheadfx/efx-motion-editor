# Deferred items — quick 261214-min

Discovered during Task 3 (`pnpm --dir app exec vitest run`). Both were verified to fail identically on the pre-bump baseline commit `74c31d7cf` (old lockfile / old deps) in a temporary worktree, so neither is caused by the dependency bumps and neither was fixed here (scope boundary: pre-existing failures in unrelated files).

## 1. `app/src/components/physic-paint/roto/physicsPaintRotoRegistryOwnership.test.ts` — suite fails to load

Verbatim error:

```
Error: [vitest] No "DEFAULT_SOLID_TUNING" export is defined on the "@efxlab/efx-watercolor" mock. Did you forget to return it from "vi.mock"?
```

Origin: `app/src/efx-paint/document/efxPaintDocumentParsers.ts:100` (imports `DEFAULT_SOLID_TUNING` from `@efxlab/efx-watercolor`) reached via `app/src/types/physicPaint.ts:2:31`; the test's `vi.mock('@efxlab/efx-watercolor', ...)` (lines 27-29) only exposes `createAquarelleEngineAdapter`. Likely introduced with quick 261213-tpo L6 (`faf9e0dbb`, document-persisted Solid Tuning).

Suggested fix (follow-up): add `DEFAULT_SOLID_TUNING` to the mock (or use `importOriginal` spread).

## 2. `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts` — 2 failing tests in "retired AQTL body (WR-12)"

Verbatim failures:

```
FAIL src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts > studioScriptSnapshotController — retired AQTL body (WR-12) > AQTL_RETIRED: retires inner AQTL versions 1-2 and accepts v3 and the current version
AssertionError: expected { status: 'refused', …(1) } to deeply equal { status: 'restored', …(1) }
- Expected: { status: 'restored', maxRestoredMutationId: 102 }
+ Received: { status: 'refused', maxRestoredMutationId: 0 }
```

```
FAIL src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts > studioScriptSnapshotController — retired AQTL body (WR-12) > restores a genuine v3 body and leaves the save path open
AssertionError: expected { status: 'refused', …(1) } to deeply equal { status: 'restored', …(1) }
- Expected: { status: 'restored', maxRestoredMutationId: 201 }
+ Received: { status: 'refused', maxRestoredMutationId: 0 }
```

Cause: fixtures still assume AQTL v5 is the current version (`retiredAqtlContainer(5)` and the byte-offset arithmetic in `v3AqtlContainer` from the v5 era), while `scriptTimelineCodec.ts` now encodes v7 and reads v3..v7 after quick 261213-tpo (`ac911b1d5`, AQTL v7 tip offset). The test file was not updated by that quick.

Suggested fix (follow-up): refresh the "current version" fixture to the encoder's v7 version and recompute the v3 offset stripping for the v7 body (or build the v3 fixture from the documented v3 layout).
