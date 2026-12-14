---
phase: 261214-min-milestone-v2-2-0-dependency-bumps-no-beh
plan: 01
subsystem: dependencies
tags: [preact, signals, xstate, effect, pnpm, dependency-bump]
requires: []
provides:
  - "app exact pins preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1"
  - "efx-paint-host exact effect pin 4.2.1 (matches app)"
  - "root pnpm.overrides floors preact ^11.3.0 and @preact/signals ^2.12.0"
  - "pnpm-lock.yaml refreshed; pnpm install --frozen-lockfile green"
  - "REL-01 frozen dependency baseline amended for the intentional bump"
affects: [app, packages/efx-paint-host, phone-free app runtime]

actuals:
  tokens: 3299
  tasks: 3
  commits: 2

key-files:
  modified:
    - app/package.json
    - packages/efx-paint-host/package.json
    - package.json
    - pnpm-lock.yaml
    - app/src/lib/railMotionDependencySurface.test.ts

key-decisions:
  - "Raised root pnpm.overrides floors (preact ^11.3.0, @preact/signals ^2.12.0) so pnpm resolves the new versions while keeping exact pins in both manifests."
  - "Amended the REL-01 frozen app/package.json dependency baseline in the same effort, as its own header mandates for intentional dependency bumps."
  - "Left two pre-existing, bump-unrelated test failures untouched (proven failing on baseline 74c31d7cf with the old deps); logged to deferred-items.md."

requirements-completed: [261214-min]

duration: 4min
completed: 2026-12-14
status: complete
---

# Quick task 261214-min: Milestone v2.2.0 dependency bumps Summary

**Bumped preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12 and effect 4.2.1 via exact pins and refreshed pnpm-lock.yaml with zero source adaptations required**

## Performance

- **Duration:** 4min
- **Started:** 2026-12-14T15:16:22Z
- **Completed:** 2026-12-14T15:19:53Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments

- `app/package.json` now pins exactly: preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1 (no `^`/`~`); `packages/efx-paint-host/package.json` pins effect 4.2.1 identically.
- Root `pnpm.overrides` floors raised to preact `^11.3.0` and `@preact/signals ^2.12.0`; `pnpm install` from repo root refreshed `pnpm-lock.yaml` with no stale old entries; `pnpm install --frozen-lockfile` succeeds.
- All four typechecks pass (app `tsc --noEmit`; efx-paint-host, efx-watercolor, efx-spectral `run check`) with no source changes needed for the XState/Effect/Preact bumps.
- efx-paint-host dist rebuilt from current source; focused pilot/host tests (41 tests) and the full efx-paint-host suite (78 tests) pass.
- `railMotionDependencySurface.test.ts` frozen baseline amended for the intentional bump (as its law requires), turning the suite back from 3 failed files to the 2 pre-existing failures.

## Final installed versions

- preact 11.3.0
- @preact/signals 2.12.0
- xstate 6.0.0-beta.12
- effect 4.2.1 (app and efx-paint-host)

## Task Commits

1. **Task 1: Bump the five exact pins, align the preact/signals override floors, refresh pnpm-lock.yaml** — `ff4c77bad` (chore)
2. **Task 2: Typecheck gate** — no source changes required (all four typechecks green out of the box); no commit
3. **Task 2/3 fix: Amend the REL-01 frozen dependency baseline** — `9f1250342` (test)

## Gate results

- `pnpm --dir app exec tsc --noEmit` — PASS
- `pnpm --dir packages/efx-paint-host run check` — PASS
- `pnpm --dir packages/efx-watercolor run check` — PASS
- `pnpm --dir packages/efx-spectral run check` — PASS
- `pnpm --dir packages/efx-paint-host run build` — PASS
- focused pilot/host tests (finalizationMachine, finalizationQueue, flushPipeline, hostImportGraphContract, bakeHost) — PASS (41 tests)
- `pnpm --dir packages/efx-paint-host exec vitest run` — PASS (9 files, 78 tests)
- `pnpm --dir app exec vitest run` — 490 passed files, 2 failed files / 2 failed tests + 1 failed suite, all pre-existing and unrelated to the bumps (see Deferred Issues)

## Files Created/Modified

- `app/package.json` — exact pins bumped (preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1)
- `packages/efx-paint-host/package.json` — effect pin bumped to 4.2.1
- `package.json` — pnpm.overrides floors raised to preact ^11.3.0, @preact/signals ^2.12.0
- `pnpm-lock.yaml` — refreshed resolution for the four bumped packages
- `app/src/lib/railMotionDependencySurface.test.ts` — frozen dependency baseline + attribution comment updated for the intentional bump

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Amended the REL-01 frozen app/package.json dependency baseline**
- **Found during:** Task 3 (full app vitest run)
- **Issue:** `app/src/lib/railMotionDependencySurface.test.ts` asserts app/package.json dependencies equal a frozen inline baseline; the intentional bump moved four entries.
- **Fix:** Updated the four baseline entries (preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1) and the attribution comment, exactly as the test's own law directs ("An intentional dependency bump amends this baseline in the same commit").
- **Files modified:** app/src/lib/railMotionDependencySurface.test.ts
- **Verification:** `pnpm --dir app exec vitest run src/lib/railMotionDependencySurface.test.ts` — 4 passed.
- **Committed in:** 9f1250342

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Required by the dependency-bump test law; no behavior change, no scope creep.

## Issues Encountered

- Full app vitest run reports 2 pre-existing failing files (3 failing items). Both were reproduced on the pre-bump baseline commit 74c31d7cf in a temporary worktree with the old lockfile installed, so they are not caused by the bumps and were left untouched per scope boundary:
  1. `src/components/physic-paint/roto/physicsPaintRotoRegistryOwnership.test.ts` — suite load error: `Error: [vitest] No "DEFAULT_SOLID_TUNING" export is defined on the "@efxlab/efx-watercolor" mock. Did you forget to return it from "vi.mock"?` (mock at test lines 27-29 predates `DEFAULT_SOLID_TUNING` import in `app/src/efx-paint/document/efxPaintDocumentParsers.ts:100` from quick 261213-tpo L6).
  2. `src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts` — 2 tests in `studioScriptSnapshotController — retired AQTL body (WR-12)` fail because their fixtures still treat AQTL v5 as current (decoder/encoder moved to v7 in quick 261213-tpo):
     - `AQTL_RETIRED: retires inner AQTL versions 1-2 and accepts v3 and the current version`: expected `{ status: 'restored', maxRestoredMutationId: 102 }`, received `{ status: 'refused', maxRestoredMutationId: 0 }`
     - `restores a genuine v3 body and leaves the save path open`: expected `{ status: 'restored', maxRestoredMutationId: 201 }`, received `{ status: 'refused', maxRestoredMutationId: 0 }`
- Logged to `deferred-items.md` in this quick-task directory. No dependency bump caused any typecheck or behavior break; all bump-affected suites pass.

## Threat Flags

None — dependency bump only, no new packages, exact pins retained; threat register mitigations T-261214-min-01/02 applied (override floors moved, lockfile/installed versions asserted, frozen-lockfile install passes, existing suites intact).

## UAT (APPROVED 2026-12-14 — artist's live pass)

| Row | Status |
|---|---|
| Studio runs on the bumped deps (preact 11.3.0, @preact/signals 2.12.0, xstate 6.0.0-beta.12, effect 4.2.1) — project opens, keys and scripts render | APPROVED |
| Studio paint and physical edits (delete key / delete rails) work as before | APPROVED |

Artist approved live UAT 2026-12-14. Note: the first test session ran across the `pnpm install` under a live Vite dev server — Vite re-optimized its dep pre-bundle mid-session and the two Tauri webviews diverged (`Unknown physics paint layer` from the main window → settlement mismatch; keys rendered without scripts). A clean app restart loads both windows on the new deps and everything works; not a bump regression.

## Known Stubs

None.

## Next Phase Readiness

- v2.2.0 dependency bump landed; ready for the milestone release work.
- DONE: artist's live Studio UAT APPROVED 2026-12-14 — Studio runs on the bumped deps with keys, scripts, paint and physical edits working as before.
- Follow-up quick recommended to repair the two pre-existing failure sites from quick 261213-tpo (AQTL v7 fixture refresh + DEFAULT_SOLID_TUNING mock export).

## Self-Check: PASSED

- Created/modified files exist: app/package.json, packages/efx-paint-host/package.json, package.json, pnpm-lock.yaml, app/src/lib/railMotionDependencySurface.test.ts — FOUND
- Commits in history: ff4c77bad, 9f1250342 — FOUND
- `status: complete` present in frontmatter.

---
*Quick task: 261214-min-milestone-v2-2-0-dependency-bumps-no-beh*
*Completed: 2026-12-14*
